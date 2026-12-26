// Package core is Milop itself: the same program runs on every device (as Milop.exe on a PC, inside the app on the
// phone), each with all the data, and they keep each other up to date directly. There is no server in between.
package core

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io/fs"
	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"time"
	_ "time/tzdata" // the phone and Windows do not have the zone names where Go looks for them
)

var Version = "1.0" // set by build.sh

const (
	DefaultUIPort  = 47800 // the interface: this device only
	DefaultLANPort = 47801 // the other devices of the family (everything sealed with the family key)
	DefaultAlexa   = 47802 // what a tunnel for Alexa points at: this device only, answers nothing but Alexa
)

// Platform is what the device Milop runs on can do. Any of them may be nil.
type Platform struct {
	Notify  func(Notice)                                  // show a notification
	Control func(action string, args Doc) (string, error) // lock, sleep, volume, open...
	Stats   func() Doc                                    // processor, memory, graphics card
	Addrs   func() []string                               // IPv4 addresses, where Go cannot list them itself
	MAC     func() string
	Quit    func()
	Browser func(ctx context.Context) (Browser, error) // the window for the errands on the web
}

// Notice is something to tell the person.
type Notice struct {
	ID    string `json:"id"`
	Title string `json:"title"`
	Body  string `json:"body"`
	View  string `json:"view"` // where in Milop a tap leads
	Ring  bool   `json:"ring"` // it sounds until it is stopped
}

type Options struct {
	Dir       string
	Key       []byte // protects the data file on this device
	Name      string
	Kind      string // "pc" or "movil"
	OS        string
	UIPort    int // 0: any free one
	LANPort   int
	AlexaPort int // -1: none
	UI        fs.FS
	Platform  Platform
	Loc       *time.Location
	Quiet     bool   // no discovery and no timed work (tests)
	Ollama    string // where Ollama listens, if not in its usual place
	Finder    string // the page of results the errands begin with, if not the usual one
}

type Node struct {
	said   atomic.Int64 // when the last thing was said
	opt    Options
	ID     string
	S      *Store
	Token  string // what the interface must show to be let in
	UIAddr string
	loc    *time.Location
	now    func() time.Time

	ctx    context.Context
	cancel context.CancelFunc
	wg     sync.WaitGroup

	mu      sync.Mutex
	family  *box
	famKey  []byte
	peers   map[string]*peer
	pairing *pairing
	seenReq map[string]int64
	lanAddr string
	hot     string // the keys that open the window from any program
	voice   Voice
	engine  Engine
	told    map[string]float64 // what each errand has already been heard to say here
	asked   string             // what was last proposed aloud and waits for a yes
	found   map[string]foundHost

	undoMu sync.Mutex
	undone *undo // how to take back the last thing done

	kick    chan struct{}
	events  *hub
	brain   *brain
	errands errands
	mail    *mailer
	http    *http.Client
	web     *http.Client // for pages somebody else chose
	urls    endpoints
}

// endpoints are the outside services Milop may talk to; tests point them elsewhere.
type endpoints struct {
	ollama   string
	weather  string
	geocode  string
	certHost string
	search   string // a page of results for the window
	find     string // the same without pictures nor programs, to be read here
	find2    string
	wiki     string
	news     string
	rates    string
	places   string
}

type identity struct {
	Device string `json:"device"`
}

// Open starts Milop on this device.
func Open(opt Options) (*Node, error) {
	if err := os.MkdirAll(opt.Dir, 0o700); err != nil {
		return nil, err
	}
	var id identity
	idPath := filepath.Join(opt.Dir, "device.json")
	if raw, err := os.ReadFile(idPath); err == nil {
		_ = json.Unmarshal(raw, &id)
	}
	if id.Device == "" {
		id.Device = NewID(8)
		raw, _ := json.Marshal(id)
		if err := os.WriteFile(idPath, raw, 0o600); err != nil {
			return nil, err
		}
	}
	st, err := OpenStore(opt.Dir, opt.Key, id.Device)
	if err != nil {
		return nil, err
	}
	n := &Node{opt: opt, ID: id.Device, S: st, Token: NewID(32), loc: opt.Loc, now: time.Now,
		peers: map[string]*peer{}, seenReq: map[string]int64{}, found: map[string]foundHost{}, told: map[string]float64{},
		kick: make(chan struct{}, 1), events: newHub(),
		http: &http.Client{Timeout: 25 * time.Second}, web: newWeb(false),
		urls: endpoints{ollama: "http://127.0.0.1:11434", weather: "https://api.open-meteo.com", geocode: "https://geocoding-api.open-meteo.com", certHost: "s3.amazonaws.com", search: "https://duckduckgo.com/?kl=es-es&q=",
			find: "https://html.duckduckgo.com/html/?kl=es-es&q=", find2: "https://www.mojeek.com/search?q=", wiki: "https://es.wikipedia.org", news: "https://news.google.com/rss", rates: "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml", places: "https://nominatim.openstreetmap.org"}}
	if opt.Ollama != "" {
		n.urls.ollama = opt.Ollama
	}
	if opt.Finder != "" {
		n.urls.search = opt.Finder
		if u, err := url.Parse(opt.Finder); err == nil {
			n.lookIn(u.Scheme + "://" + u.Host + "/fuera")
		}
	}
	if n.loc == nil {
		n.loc = time.Local
	}
	n.ctx, n.cancel = context.WithCancel(context.Background())
	if err := n.loadFamily(); err != nil {
		st.Close()
		return nil, err
	}
	n.brain = newBrain(n)
	n.mail = newMailer(n)
	st.Listen(n.onChange)
	n.describe()
	if err := n.serveUI(); err != nil {
		n.Close()
		return nil, err
	}
	if err := n.serveLAN(); err != nil {
		log.Println("milop: other devices cannot reach this one:", err)
	}
	if opt.AlexaPort >= 0 {
		if err := n.serveAlexa(); err != nil {
			log.Println("milop: no door for Alexa:", err)
		}
	}
	if !opt.Quiet {
		n.run(n.discover)
		n.run(n.syncLoop)
		n.run(n.mail.loop)
		n.run(n.calendarLoop)
		n.run(n.reminderLoop)
		n.run(n.brain.watch)
		n.run(n.housekeeping)
	}
	return n, nil
}

func (n *Node) run(fn func()) {
	n.wg.Add(1)
	go func() {
		defer n.wg.Done()
		fn()
	}()
}

func (n *Node) Close() {
	n.cancel()
	done := make(chan struct{})
	go func() { n.wg.Wait(); close(done) }()
	select {
	case <-done:
	case <-time.After(5 * time.Second):
	}
	n.S.Close()
}

// wait sleeps, and answers false when Milop is closing.
func (n *Node) wait(d time.Duration) bool {
	t := time.NewTimer(d)
	defer t.Stop()
	select {
	case <-n.ctx.Done():
		return false
	case <-t.C:
		return true
	}
}

func (n *Node) loadFamily() error {
	var key []byte
	if d := n.S.Get("_local", "family"); d != nil {
		key, _ = base64.StdEncoding.DecodeString(d.Str("key"))
	}
	if len(key) != 32 {
		key = randomBytes(32)
	}
	return n.setFamily(key)
}

func (n *Node) setFamily(key []byte) error {
	b, err := newBox(key)
	if err != nil {
		return err
	}
	if _, err := n.S.Put("_local", "family", Doc{"key": base64.StdEncoding.EncodeToString(key)}); err != nil {
		return err
	}
	n.mu.Lock()
	n.family, n.famKey = b, key
	n.mu.Unlock()
	return nil
}

func (n *Node) familyBox() *box {
	n.mu.Lock()
	defer n.mu.Unlock()
	return n.family
}

// describe keeps this device's entry in the list of devices right.
func (n *Node) describe() {
	d := Doc{"kind": n.opt.Kind, "os": n.opt.OS, "version": Version, "addrs": n.addrs(), "web": n.opt.Platform.Browser != nil}
	if have := n.S.Get("devices", n.ID); have == nil || have.Str("name") == "" {
		d["name"] = n.opt.Name
	}
	if n.opt.Platform.MAC != nil {
		if m := n.opt.Platform.MAC(); m != "" {
			d["mac"] = m
		}
	}
	_, _ = n.S.Put("devices", n.ID, d)
}

// addrs lists where other devices may find this one: home network and Tailscale, not the internet at large.
func (n *Node) addrs() []string {
	port := n.lanPort()
	out := []string{}
	for _, ip := range n.ips() {
		out = append(out, net.JoinHostPort(ip, port))
	}
	return out
}

func (n *Node) lanPort() string {
	n.mu.Lock()
	defer n.mu.Unlock()
	if _, p, err := net.SplitHostPort(n.lanAddr); err == nil {
		return p
	}
	return "47801"
}

var tailnet = net.IPNet{IP: net.IPv4(100, 64, 0, 0).To4(), Mask: net.CIDRMask(10, 32)}

func (n *Node) ips() []string {
	var ips []string
	if n.opt.Platform.Addrs != nil {
		ips = n.opt.Platform.Addrs()
	} else {
		ifs, _ := net.Interfaces()
		for _, i := range ifs {
			if i.Flags&net.FlagUp == 0 || i.Flags&net.FlagLoopback != 0 {
				continue
			}
			// Virtual switches (WSL, Hyper-V, Docker) lead nowhere for the phone.
			low := strings.ToLower(i.Name)
			if strings.HasPrefix(low, "vethernet") || strings.HasPrefix(low, "docker") || strings.HasPrefix(low, "br-") || strings.HasPrefix(low, "veth") {
				continue
			}
			as, _ := i.Addrs()
			for _, a := range as {
				if in, ok := a.(*net.IPNet); ok {
					ips = append(ips, in.IP.String())
				}
			}
		}
	}
	out := []string{}
	for _, s := range ips {
		ip := net.ParseIP(s)
		if ip == nil || ip.To4() == nil || ip.IsLoopback() || ip.IsLinkLocalUnicast() {
			continue
		}
		if ip.IsPrivate() || tailnet.Contains(ip.To4()) {
			out = append(out, ip.String())
		}
	}
	return out
}

func (n *Node) onChange(ch []Change) {
	local := false
	var show []Change
	for _, c := range ch {
		if strings.HasPrefix(c.Col, "_") {
			continue
		}
		if !c.Remote {
			local = true
		}
		show = append(show, public(c))
	}
	if len(show) > 0 {
		n.events.send("changes", show)
	}
	if local {
		n.Kick()
	}
	if n.opt.Kind == "pc" {
		go n.tellChats(ch)
	}
	n.handleJobs(ch)
	n.errandNews(ch)
}

// tellChats shows on a computer the messages that have just reached the phone.
func (n *Node) tellChats(ch []Change) {
	for _, c := range ch {
		d := c.Doc
		if !c.Remote || c.Col != "msgs" || d == nil || d.Str("kind") != "chat" || d.Bool("out") || d.Bool("read") || float64(n.now().UnixMilli())-d.Num("ts") > 4*60e3 || n.Setting("notices")["chat"] == false || n.S.Get("_told", c.ID) != nil {
			continue
		}
		_, _ = n.S.Put("_told", c.ID, Doc{"ts": n.now().UnixMilli()})
		title := d.Str("chat")
		if f := d.Str("from"); f != "" && f != title {
			title = f + " (" + title + ")"
		}
		n.notify(Notice{ID: "m-" + shortHash(d.Str("app"), d.Str("chat")), Title: title, Body: clip(d.Str("text"), 240), View: "bandeja"})
	}
}

// Kick asks for a round with the other devices soon.
func (n *Node) Kick() {
	select {
	case n.kick <- struct{}{}:
	default:
	}
}

// public takes out what the interface has no business seeing.
func public(c Change) Change {
	if c.Col == "settings" && c.Doc != nil && c.Doc.ID() == "house" {
		d := Doc{}
		for k, v := range c.Doc {
			if k != "token" {
				d[k] = v
			}
		}
		c.Doc = d
	}
	if c.Col == "accounts" && c.Doc != nil {
		d := Doc{}
		for k, v := range c.Doc {
			if k != "pass" {
				d[k] = v
			}
		}
		c.Doc = d
	}
	return c
}

func (n *Node) notify(x Notice) {
	n.events.send("notice", x)
	if n.opt.Platform.Notify != nil {
		n.opt.Platform.Notify(x)
	}
}

// Show takes the open windows to a part of Milop.
func (n *Node) Show(view, arg string) { n.events.send("show", Doc{"view": view, "arg": arg}) }

// SetKeys says which keys open the window from any program, for the interface to tell.
func (n *Node) SetKeys(s string) {
	n.mu.Lock()
	defer n.mu.Unlock()
	n.hot = s
}

func (n *Node) keys() string {
	n.mu.Lock()
	defer n.mu.Unlock()
	return n.hot
}

// Setting reads one of the settings shared by all devices.
func (n *Node) Setting(id string) Doc {
	if d := n.S.Get("settings", id); d != nil {
		return d
	}
	return Doc{}
}

// housekeeping drops what has gone old, once a day.
func (n *Node) housekeeping() {
	for {
		n.tidy()
		if !n.wait(12 * time.Hour) {
			return
		}
	}
}

func (n *Node) tidy() {
	n.mendChats()
	n.siftAll("")
	day := float64(24 * 3600 * 1000)
	now := float64(n.now().UnixMilli())
	n.S.Forget("msgs", func(d Doc) bool { return now-d.Num("ts") > 45*day })
	n.S.Forget("chat", func(d Doc) bool { return now-d.Num("ts") > 180*day })
	n.S.Forget("jobs", func(d Doc) bool { return now-d.Num("created") > 7*day })
	n.S.Forget("props", func(d Doc) bool { return now-d.Num("created") > 30*day })
	n.S.Forget("clips", func(d Doc) bool { return now-d.Num("ts") > 7*day })
	old := n.now().AddDate(0, 0, -60).Format("2006-01-02")
	n.S.Forget("events", func(d Doc) bool {
		last := d.Str("endDate")
		if last == "" {
			last = d.Str("date")
		}
		return d.Str("src") != "milop" && last < old
	})
}

var errOffline = errors.New("ese dispositivo no está conectado ahora")
var errGone = errors.New("eso ya no está")
