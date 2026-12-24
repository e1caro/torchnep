package core

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"sync"
	"time"
)

// peer is another device of the family as this one sees it right now.
type peer struct {
	id     string
	good   string // the address that answered last
	heard  string // the address its last beacon came from
	online bool
	last   time.Time
	busy   sync.Mutex // one round of synchronising at a time
}

func (n *Node) peer(id string) *peer {
	n.mu.Lock()
	defer n.mu.Unlock()
	p := n.peers[id]
	if p == nil {
		p = &peer{id: id}
		n.peers[id] = p
	}
	return p
}

type request struct {
	From string          `json:"from"`
	T    int64           `json:"t"`
	N    string          `json:"n"`
	Op   string          `json:"op"`
	Body json.RawMessage `json:"body"`
}

type response struct {
	Err  string          `json:"err,omitempty"`
	Body json.RawMessage `json:"body,omitempty"`
}

const maxSkew = 10 * time.Minute

func (n *Node) serveLAN() error {
	l, err := net.Listen("tcp4", fmt.Sprintf(":%d", n.opt.LANPort))
	if err != nil {
		if n.opt.LANPort == 0 {
			return err
		}
		// The usual port is taken: any other will do, the device list tells the rest which one it is.
		if l, err = net.Listen("tcp4", ":0"); err != nil {
			return err
		}
	}
	n.mu.Lock()
	n.lanAddr = l.Addr().String()
	n.mu.Unlock()
	n.describe()
	mux := http.NewServeMux()
	mux.HandleFunc("POST /n", n.handlePeer)
	mux.HandleFunc("GET /n/hello", n.handleHello)
	mux.HandleFunc("POST /n/join", n.handleJoin)
	mux.HandleFunc("GET /p", servePairPage)
	n.serve(l, mux, 3*time.Minute)
	return nil
}

func (n *Node) serve(l net.Listener, h http.Handler, write time.Duration) {
	srv := &http.Server{Handler: h, ReadHeaderTimeout: 10 * time.Second, ReadTimeout: time.Minute, WriteTimeout: write, IdleTimeout: 2 * time.Minute, MaxHeaderBytes: 1 << 15}
	n.run(func() { _ = srv.Serve(l) })
	n.run(func() {
		<-n.ctx.Done()
		_ = srv.Close()
	})
}

// handlePeer answers another device. Whoever does not hold the family key cannot even ask: the request does not open.
func (n *Node) handlePeer(w http.ResponseWriter, r *http.Request) {
	raw, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 48<<20))
	if err != nil {
		http.Error(w, "too big", http.StatusRequestEntityTooLarge)
		return
	}
	fam := n.familyBox()
	plain, err := fam.open(raw, "req")
	if err != nil {
		http.Error(w, "unknown device", http.StatusForbidden)
		return
	}
	var q request
	if json.Unmarshal(plain, &q) != nil || q.From == "" || q.N == "" {
		http.Error(w, "bad request", http.StatusBadRequest)
		return
	}
	var a response
	now := n.now().UnixMilli()
	if d := now - q.T; d > maxSkew.Milliseconds() || d < -maxSkew.Milliseconds() {
		a.Err = "el reloj de los dos dispositivos no coincide: pon la hora automática en ambos"
	} else if !n.fresh(q.N, now) {
		http.Error(w, "repeated", http.StatusConflict)
		return
	} else {
		host, _, _ := net.SplitHostPort(r.RemoteAddr)
		body, err := n.answer(r.Context(), q, host)
		if err != nil {
			a.Err = err.Error()
		} else {
			a.Body, _ = json.Marshal(body)
		}
	}
	out, _ := json.Marshal(a)
	w.Header().Set("Content-Type", "application/octet-stream")
	_, _ = w.Write(fam.seal(out, "res"+q.N))
}

// fresh answers whether a request has not been seen before, so a recorded one cannot be played again.
func (n *Node) fresh(nonce string, now int64) bool {
	n.mu.Lock()
	defer n.mu.Unlock()
	if _, again := n.seenReq[nonce]; again {
		return false
	}
	if len(n.seenReq) > 5000 {
		for k, t := range n.seenReq {
			if now-t > 2*maxSkew.Milliseconds() {
				delete(n.seenReq, k)
			}
		}
	}
	n.seenReq[nonce] = now
	return true
}

func (n *Node) answer(ctx context.Context, q request, host string) (any, error) {
	p := n.peer(q.From)
	n.mu.Lock()
	p.online, p.last = true, time.Now()
	n.mu.Unlock()
	switch q.Op {
	case "ping":
		return Doc{"id": n.ID, "model": n.brain.ready()}, nil
	case "sync":
		var in syncIn
		if err := json.Unmarshal(q.Body, &in); err != nil {
			return nil, err
		}
		if in.Port != "" && host != "" {
			n.mu.Lock()
			p.heard = net.JoinHostPort(host, in.Port)
			n.mu.Unlock()
		}
		return n.syncAnswer(q.From, in)
	case "ask":
		var in askIn
		if err := json.Unmarshal(q.Body, &in); err != nil {
			return nil, err
		}
		in.Device = q.From
		return n.brain.ask(ctx, in, false)
	case "house":
		var in Doc
		if err := json.Unmarshal(q.Body, &in); err != nil {
			return nil, err
		}
		said, ok, err := n.house(ctx, in.Str("text"), false)
		return Doc{"text": said, "ok": ok}, err
	case "status":
		return n.status(), nil
	case "control":
		var in Doc
		if err := json.Unmarshal(q.Body, &in); err != nil {
			return nil, err
		}
		msg, err := n.controlHere(in.Str("action"), in)
		return Doc{"text": msg}, err
	case "errand":
		var in Doc
		if err := json.Unmarshal(q.Body, &in); err != nil {
			return nil, err
		}
		if in.Str("do") == "start" {
			return n.errandHere(in.Str("text"), in.Str("url"), in.Str("by"), in.Bool("voice"))
		}
		msg, err := n.AnswerErrand(ctx, in.Str("id"), in.Str("do"), in.Str("text"))
		return Doc{"text": msg}, err
	case "step":
		var in stepIn
		if err := json.Unmarshal(q.Body, &in); err != nil || in.View == nil {
			return nil, errors.New("petición mal formada")
		}
		return n.brain.step(ctx, in)
	case "rekey":
		var in struct{ Key []byte }
		if err := json.Unmarshal(q.Body, &in); err != nil || len(in.Key) != 32 {
			return nil, errors.New("bad key")
		}
		time.AfterFunc(300*time.Millisecond, func() { _ = n.setFamily(in.Key); n.Kick() })
		return Doc{}, nil
	}
	return nil, fmt.Errorf("unknown request %q", q.Op)
}

// call asks something of another device, over whichever of its addresses answers.
func (n *Node) call(ctx context.Context, id, op string, body, out any) error {
	p := n.peer(id)
	addr, err := n.reach(ctx, p)
	if err != nil {
		return err
	}
	return n.callAt(ctx, addr, op, body, out)
}

func (n *Node) callAt(ctx context.Context, addr, op string, body, out any) error {
	raw, err := json.Marshal(body)
	if err != nil {
		return err
	}
	q := request{From: n.ID, T: n.now().UnixMilli(), N: NewID(20), Op: op, Body: raw}
	plain, _ := json.Marshal(q)
	fam := n.familyBox()
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "http://"+addr+"/n", bytes.NewReader(fam.seal(plain, "req")))
	if err != nil {
		return err
	}
	res, err := lanClient.Do(req)
	if err != nil {
		return errOffline
	}
	defer res.Body.Close()
	sealed, err := io.ReadAll(io.LimitReader(res.Body, 64<<20))
	if err != nil {
		return err
	}
	if res.StatusCode != http.StatusOK {
		return fmt.Errorf("el otro dispositivo no reconoce a este (%d): hay que emparejarlos otra vez", res.StatusCode)
	}
	text, err := fam.open(sealed, "res"+q.N)
	if err != nil {
		return errors.New("la respuesta no viene de un dispositivo emparejado")
	}
	var a response
	if err := json.Unmarshal(text, &a); err != nil {
		return err
	}
	if a.Err != "" {
		return errors.New(a.Err)
	}
	if out != nil {
		return json.Unmarshal(a.Body, out)
	}
	return nil
}

// lanClient never goes through a proxy: the other devices are on this network.
var lanClient = &http.Client{Transport: &http.Transport{
	DialContext:         (&net.Dialer{Timeout: 3 * time.Second}).DialContext,
	MaxIdleConnsPerHost: 2, IdleConnTimeout: 30 * time.Second}}

// reach finds an address where the device answers now, trying the likely ones at the same time.
func (n *Node) reach(ctx context.Context, p *peer) (string, error) {
	n.mu.Lock()
	tries := []string{p.good, p.heard}
	n.mu.Unlock()
	if d := n.S.Get("devices", p.id); d != nil {
		if as, ok := d["addrs"].([]any); ok {
			for _, a := range as {
				if s, ok := a.(string); ok {
					tries = append(tries, s)
				}
			}
		}
	}
	ctx, stop := context.WithTimeout(ctx, 4*time.Second)
	defer stop()
	ok := make(chan string, len(tries))
	var wg sync.WaitGroup
	seen := map[string]bool{"": true}
	for _, a := range tries {
		if seen[a] {
			continue
		}
		seen[a] = true
		wg.Add(1)
		go func() {
			defer wg.Done()
			var who struct{ ID string }
			if n.callAt(ctx, a, "ping", Doc{}, &who) == nil && who.ID == p.id {
				ok <- a
			}
		}()
	}
	go func() { wg.Wait(); close(ok) }()
	a, found := <-ok
	n.mu.Lock()
	was := p.online
	p.online = found
	if found {
		p.good, p.last = a, time.Now()
	}
	n.mu.Unlock()
	if was != found {
		n.events.send("devices", n.Devices())
	}
	if !found {
		return "", errOffline
	}
	return a, nil
}

// Devices lists the family with who is reachable.
func (n *Node) Devices() []Doc {
	list := n.S.List("devices", nil)
	n.mu.Lock()
	defer n.mu.Unlock()
	for _, d := range list {
		if d.ID() == n.ID {
			d["here"], d["online"] = true, true
		} else if p := n.peers[d.ID()]; p != nil {
			d["online"] = p.online
			if !p.last.IsZero() {
				d["seen"] = p.last.UnixMilli()
			}
		}
	}
	return list
}

func (n *Node) others() []string {
	var ids []string
	for _, d := range n.S.List("devices", nil) {
		if d.ID() != n.ID {
			ids = append(ids, d.ID())
		}
	}
	return ids
}

// ---- keeping up to date ----

type syncIn struct {
	Epoch  string   `json:"epoch"`  // of the sender's store
	Recs   []Record `json:"recs"`   // what the sender has that the other may lack
	Upto   uint64   `json:"upto"`   // how far into the sender's store that goes
	Want   uint64   `json:"want"`   // how far into the other's store the sender has read
	WantOf string   `json:"wantOf"` // ...and of which epoch
	Port   string   `json:"port"`
}

type syncOut struct {
	Epoch string   `json:"epoch"`
	Recs  []Record `json:"recs"`
	Upto  uint64   `json:"upto"`
	More  bool     `json:"more"`
	Taken uint64   `json:"taken"` // the sender's records are in, up to here
}

const syncBatch = 400

// cursor is how far this device and another have told each other everything.
type cursor struct {
	Epoch string `json:"epoch"` // of the other's store
	Read  uint64 `json:"read"`  // read from the other
	Sent  uint64 `json:"sent"`  // sent to the other
}

func (n *Node) cursorOf(id string) cursor {
	var c cursor
	if d := n.S.Get("_sync", id); d != nil {
		c = cursor{d.Str("epoch"), uint64(d.Num("read")), uint64(d.Num("sent"))}
		if d.Str("mine") != n.S.Epoch || d.Num("run") != float64(n.bootIdx()) {
			c.Sent = 0
		}
	}
	return c
}

// bootIdx: arrival numbers are given anew each time the store is read from disk, so what was sent in an earlier
// run is counted from the start again. Sending something twice is harmless; missing something would not be.
func (n *Node) bootIdx() int64 { return bootID }

var bootID = time.Now().UnixMilli()

func (n *Node) keepCursor(id string, c cursor) {
	_, _ = n.S.Put("_sync", id, Doc{"epoch": c.Epoch, "read": c.Read, "sent": c.Sent, "mine": n.S.Epoch, "run": n.bootIdx()})
}

// storeEpoch names this run's numbering of the records.
func (n *Node) storeEpoch() string { return fmt.Sprintf("%s-%x", n.S.Epoch, n.bootIdx()) }

func (n *Node) syncAnswer(from string, in syncIn) (*syncOut, error) {
	if _, err := n.S.Merge(in.Recs); err != nil {
		return nil, err
	}
	want := in.Want
	if in.WantOf != n.storeEpoch() {
		want = 0
	}
	out := &syncOut{Epoch: n.storeEpoch(), Taken: in.Upto}
	out.Recs, out.Upto, out.More = n.S.Since(want, syncBatch)
	return out, nil
}

// SyncWith brings this device and another up to date with each other.
func (n *Node) SyncWith(ctx context.Context, id string) error {
	p := n.peer(id)
	p.busy.Lock()
	defer p.busy.Unlock()
	addr, err := n.reach(ctx, p)
	if err != nil {
		return err
	}
	for range 10000 {
		c := n.cursorOf(id)
		recs, upto, more := n.S.Since(c.Sent, syncBatch)
		in := syncIn{Epoch: n.storeEpoch(), Recs: recs, Upto: upto, Want: c.Read, WantOf: c.Epoch, Port: n.lanPort()}
		var out syncOut
		if err := n.callAt(ctx, addr, "sync", in, &out); err != nil {
			return err
		}
		if _, err := n.S.Merge(out.Recs); err != nil {
			return err
		}
		next := cursor{Epoch: out.Epoch, Read: out.Upto, Sent: out.Taken}
		if next != c {
			n.keepCursor(id, next)
		}
		if !more && !out.More {
			return nil
		}
	}
	return errors.New("no end to the changes")
}

// SyncAll does a round with every other device and answers how many were reached.
func (n *Node) SyncAll(ctx context.Context) int {
	var wg sync.WaitGroup
	var mu sync.Mutex
	ok := 0
	for _, id := range n.others() {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if n.SyncWith(ctx, id) == nil {
				mu.Lock()
				ok++
				mu.Unlock()
			}
		}()
	}
	wg.Wait()
	return ok
}

func (n *Node) syncLoop() {
	for {
		ctx, stop := context.WithTimeout(n.ctx, 2*time.Minute)
		n.SyncAll(ctx)
		stop()
		t := time.NewTimer(45 * time.Second)
		select {
		case <-n.ctx.Done():
			t.Stop()
			return
		case <-t.C:
		case <-n.kick:
			t.Stop()
			if !n.wait(250 * time.Millisecond) { // gather a burst of changes into one round
				return
			}
		}
	}
}

// ---- finding each other on the home network ----

type beacon struct {
	Milop int    `json:"milop"`
	ID    string `json:"id"`
	Port  string `json:"port"`
	Name  string `json:"name,omitempty"` // only while pairing
	Pair  bool   `json:"pair,omitempty"`
	H     string `json:"h"`
}

type foundHost struct {
	Addr string
	Name string
	At   time.Time
}

func (n *Node) beaconMAC(id string, t time.Time) string {
	n.mu.Lock()
	key := n.famKey
	n.mu.Unlock()
	m := hmac.New(sha256.New, key)
	fmt.Fprintf(m, "beacon %s %d", id, t.Unix()/3600)
	return hex.EncodeToString(m.Sum(nil))[:24]
}

func (n *Node) discover() {
	conn, err := net.ListenPacket("udp4", fmt.Sprintf(":%d", DefaultLANPort))
	if err != nil {
		conn, err = net.ListenPacket("udp4", ":0") // can still call out, only not hear
		if err != nil {
			return
		}
	}
	n.run(func() {
		<-n.ctx.Done()
		conn.Close()
	})
	n.run(func() {
		for {
			n.sendBeacon(conn)
			pause := 20 * time.Second
			if n.pairingOpen() {
				pause = 2 * time.Second
			}
			if !n.wait(pause) {
				return
			}
		}
	})
	buf := make([]byte, 2048)
	for {
		k, from, err := conn.ReadFrom(buf)
		if err != nil {
			if n.ctx.Err() != nil {
				return
			}
			if !n.wait(time.Second) {
				return
			}
			continue
		}
		n.heard(buf[:k], from)
	}
}

func (n *Node) sendBeacon(conn net.PacketConn) {
	b := beacon{Milop: 1, ID: n.ID, Port: n.lanPort(), H: n.beaconMAC(n.ID, n.now())}
	if n.pairingOpen() {
		b.Pair, b.Name = true, n.Name()
	}
	raw, _ := json.Marshal(b)
	to := map[string]bool{"255.255.255.255": true}
	for _, ip := range n.ips() {
		v4 := net.ParseIP(ip).To4()
		if v4 != nil && !tailnet.Contains(v4) {
			to[net.IPv4(v4[0], v4[1], v4[2], 255).String()] = true
		}
	}
	for ip := range to {
		_, _ = conn.WriteTo(raw, &net.UDPAddr{IP: net.ParseIP(ip), Port: DefaultLANPort})
	}
}

func (n *Node) heard(raw []byte, from net.Addr) {
	var b beacon
	if json.Unmarshal(raw, &b) != nil || b.Milop != 1 || b.ID == n.ID || b.ID == "" {
		return
	}
	host, _, err := net.SplitHostPort(from.String())
	if err != nil {
		return
	}
	addr := net.JoinHostPort(host, b.Port)
	if b.Pair {
		n.mu.Lock()
		n.found[b.ID] = foundHost{addr, b.Name, time.Now()}
		n.mu.Unlock()
	}
	now := n.now()
	if !hmac.Equal([]byte(b.H), []byte(n.beaconMAC(b.ID, now))) && !hmac.Equal([]byte(b.H), []byte(n.beaconMAC(b.ID, now.Add(-time.Hour)))) && !hmac.Equal([]byte(b.H), []byte(n.beaconMAC(b.ID, now.Add(time.Hour)))) {
		return
	}
	p := n.peer(b.ID)
	n.mu.Lock()
	news := p.heard != addr || !p.online
	p.heard = addr
	n.mu.Unlock()
	if news {
		n.Kick()
	}
}

func (n *Node) Name() string {
	if d := n.S.Get("devices", n.ID); d != nil && d.Str("name") != "" {
		return d.Str("name")
	}
	return n.opt.Name
}

// ---- pairing ----

// pairing is an open invitation. The code is shown on one device and typed (or scanned) on the other; it opens the
// envelope that carries the family key, works once, and lasts ten minutes.
type pairing struct {
	code  string
	salt  []byte
	key   *box
	until time.Time
	tries int
}

const pairAlphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"

func pairCode() string {
	out := make([]byte, 0, 12)
	for len(out) < 12 {
		b := randomBytes(1)[0]
		if int(b) < 256/len(pairAlphabet)*len(pairAlphabet) {
			out = append(out, pairAlphabet[int(b)%len(pairAlphabet)])
		}
	}
	return string(out)
}

func cleanCode(s string) string {
	var out []rune
	for _, r := range s {
		if r >= 'a' && r <= 'z' {
			r -= 32
		}
		if (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') {
			out = append(out, r)
		}
	}
	return string(out)
}

// StartPairing opens the door for one new device and answers the code to show.
func (n *Node) StartPairing() (string, error) {
	code, salt := pairCode(), randomBytes(16)
	key, err := keyFromCode(code, salt)
	if err != nil {
		return "", err
	}
	b, err := newBox(key)
	if err != nil {
		return "", err
	}
	n.mu.Lock()
	n.pairing = &pairing{code: code, salt: salt, key: b, until: time.Now().Add(10 * time.Minute)}
	n.mu.Unlock()
	return code, nil
}

func (n *Node) StopPairing() {
	n.mu.Lock()
	n.pairing = nil
	n.mu.Unlock()
}

func (n *Node) pairingOpen() bool {
	n.mu.Lock()
	defer n.mu.Unlock()
	return n.pairing != nil && time.Now().Before(n.pairing.until)
}

func (n *Node) handleHello(w http.ResponseWriter, _ *http.Request) {
	n.mu.Lock()
	p := n.pairing
	n.mu.Unlock()
	if p == nil || time.Now().After(p.until) {
		http.Error(w, "not pairing", http.StatusNotFound)
		return
	}
	writeJSON(w, Doc{"salt": base64.StdEncoding.EncodeToString(p.salt)})
}

type joinIn struct {
	Device string `json:"device"`
	Name   string `json:"name"`
	Kind   string `json:"kind"`
	N      string `json:"n"`
}

type joinOut struct {
	Family []byte   `json:"family"`
	Device string   `json:"device"`
	Addrs  []string `json:"addrs"`
	Name   string   `json:"name"`
}

func (n *Node) handleJoin(w http.ResponseWriter, r *http.Request) {
	raw, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 1<<16))
	if err != nil {
		http.Error(w, "too big", http.StatusRequestEntityTooLarge)
		return
	}
	n.mu.Lock()
	p := n.pairing
	if p == nil || time.Now().After(p.until) {
		n.mu.Unlock()
		http.Error(w, "not pairing", http.StatusNotFound)
		return
	}
	plain, err := p.key.open(raw, "join")
	if err != nil {
		p.tries++
		if p.tries >= 5 {
			n.pairing = nil
		}
		n.mu.Unlock()
		http.Error(w, "wrong code", http.StatusForbidden)
		return
	}
	var in joinIn
	if json.Unmarshal(plain, &in) != nil || in.Device == "" {
		n.mu.Unlock()
		http.Error(w, "bad request", http.StatusBadRequest)
		return
	}
	n.pairing = nil
	family := n.famKey
	n.mu.Unlock()
	out, _ := json.Marshal(joinOut{Family: family, Device: n.ID, Addrs: n.addrs(), Name: n.Name()})
	_, _ = n.S.Put("devices", in.Device, Doc{"name": in.Name, "kind": in.Kind})
	n.events.send("paired", Doc{"name": in.Name})
	_, _ = w.Write(p.key.seal(out, "family"+in.N))
	time.AfterFunc(time.Second, n.Kick)
}

// Join enters the family of the device that shows the code. addr may be empty: then the devices heard pairing on
// this network are tried. The data of both sides is put together.
func (n *Node) Join(ctx context.Context, addr, code string) (string, error) {
	code = cleanCode(code)
	if len(code) != 12 {
		return "", errors.New("el código tiene 12 letras y números")
	}
	var tries []string
	if addr != "" {
		if _, _, err := net.SplitHostPort(addr); err != nil {
			addr = net.JoinHostPort(addr, "47801")
		}
		tries = []string{addr}
	} else {
		n.mu.Lock()
		for _, f := range n.found {
			if time.Since(f.At) < 30*time.Second {
				tries = append(tries, f.Addr)
			}
		}
		n.mu.Unlock()
		if len(tries) == 0 {
			return "", errors.New("no encuentro el otro dispositivo en esta red: comprueba que ambos usan el mismo wifi, o escribe también la dirección que sale junto al código")
		}
	}
	var last error
	for _, a := range tries {
		name, err := n.joinAt(ctx, a, code)
		if err == nil {
			return name, nil
		}
		last = err
	}
	return "", last
}

func (n *Node) joinAt(ctx context.Context, addr, code string) (string, error) {
	ctx, stop := context.WithTimeout(ctx, 20*time.Second)
	defer stop()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, "http://"+addr+"/n/hello", nil)
	if err != nil {
		return "", errors.New("esa dirección no es válida")
	}
	res, err := lanClient.Do(req)
	if err != nil {
		return "", errors.New("no responde nadie en " + addr + ": mira que los dos estén en la misma red y que el cortafuegos de Windows deje pasar a Milop")
	}
	var hello struct{ Salt []byte }
	err = json.NewDecoder(io.LimitReader(res.Body, 4096)).Decode(&hello)
	res.Body.Close()
	if res.StatusCode != http.StatusOK || err != nil {
		return "", errors.New("el código ha caducado: pide otro en el primer dispositivo")
	}
	key, err := keyFromCode(code, hello.Salt)
	if err != nil {
		return "", err
	}
	b, err := newBox(key)
	if err != nil {
		return "", err
	}
	in := joinIn{Device: n.ID, Name: n.Name(), Kind: n.opt.Kind, N: NewID(16)}
	plain, _ := json.Marshal(in)
	req, _ = http.NewRequestWithContext(ctx, http.MethodPost, "http://"+addr+"/n/join", bytes.NewReader(b.seal(plain, "join")))
	res, err = lanClient.Do(req)
	if err != nil {
		return "", errOffline
	}
	defer res.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(res.Body, 1<<16))
	if err != nil {
		return "", err
	}
	if res.StatusCode != http.StatusOK {
		return "", errors.New("ese código no es correcto")
	}
	text, err := b.open(raw, "family"+in.N)
	if err != nil {
		return "", errors.New("ese código no es correcto")
	}
	var out joinOut
	if err := json.Unmarshal(text, &out); err != nil {
		return "", err
	}
	if err := n.setFamily(out.Family); err != nil {
		return "", err
	}
	n.mu.Lock()
	n.peers = map[string]*peer{out.Device: {id: out.Device, good: addr}}
	n.mu.Unlock()
	_, _ = n.S.Put("devices", out.Device, Doc{"name": out.Name, "addrs": out.Addrs})
	n.describe()
	if err := n.SyncWith(ctx, out.Device); err != nil {
		return out.Name, nil // paired all the same; the next round will do
	}
	return out.Name, nil
}

// RemoveDevice shuts a device out: the family gets a new key and the ones that can be reached are told it. It answers
// the names of those that could not, which have to be paired again.
func (n *Node) RemoveDevice(ctx context.Context, id string) ([]string, error) {
	if id == n.ID {
		return nil, errors.New("no puedes quitar el dispositivo que estás usando")
	}
	key := randomBytes(32)
	var missed []string
	for _, o := range n.others() {
		if o == id {
			continue
		}
		if err := n.call(ctx, o, "rekey", struct{ Key []byte }{key}, nil); err != nil {
			missed = append(missed, n.S.Get("devices", o).Str("name"))
		}
	}
	if err := n.setFamily(key); err != nil {
		return nil, err
	}
	n.mu.Lock()
	delete(n.peers, id)
	n.mu.Unlock()
	return missed, n.S.Delete("devices", id)
}
