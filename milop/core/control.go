package core

import (
	"context"
	"encoding/hex"
	"errors"
	"fmt"
	"net"
	"strings"
	"sync"
	"time"
)

var actionNames = map[string]string{"lock": "Bloquear", "sleep": "Suspender", "shutdown": "Apagar", "restart": "Reiniciar", "wake": "Encender", "volup": "Subir el volumen de", "voldown": "Bajar el volumen de", "mute": "Silenciar", "play": "Reproducir o pausar en", "abort": "Cancelar el apagado de", "shot": "Hacer una captura de", "dark": "Apagar las pantallas y luces de", "bright": "Encender las pantallas y luces de"}

// pc finds a computer by what it was called; with no name, this one, or the only one there is.
func (n *Node) pc(name string) (Doc, error) {
	var pcs []Doc
	for _, d := range n.Devices() {
		if d.Str("kind") == "pc" {
			pcs = append(pcs, d)
		}
	}
	if len(pcs) == 0 {
		return nil, errors.New("no hay ningún ordenador emparejado")
	}
	name = strings.TrimSpace(name)
	if name != "" {
		if d := best(pcs, "name", strings.TrimPrefix(plain(name), "de ")); d != nil {
			return d, nil
		}
		return nil, fmt.Errorf("no conozco ningún ordenador llamado %s", name)
	}
	for _, d := range pcs {
		if d.ID() == n.ID {
			return d, nil
		}
	}
	if len(pcs) == 1 {
		return pcs[0], nil
	}
	var on []Doc
	var names []string
	for _, d := range pcs {
		names = append(names, d.Str("name"))
		if d.Bool("online") {
			on = append(on, d)
		}
	}
	if len(on) == 1 {
		return on[0], nil
	}
	return nil, errors.New("dime cuál: " + strings.Join(names, " o "))
}

func (n *Node) controlRule(ctx context.Context, action, name string) (*reply, error) {
	d, err := n.pc(name)
	if err != nil {
		return nil, err
	}
	switch action {
	case "shutdown", "restart":
		p, err := n.propose("control", actionNames[action]+" "+d.Str("name"), "Tendrás un minuto para cancelarlo en el propio ordenador.", Doc{"device": d.ID(), "action": action})
		if err != nil {
			return nil, err
		}
		return &reply{Text: "¿" + actionNames[action] + " " + d.Str("name") + "?", Props: []string{p.ID()}, View: "equipo", By: "milop"}, nil
	}
	msg, err := n.Control(ctx, d.ID(), action, Doc{})
	if err != nil {
		return nil, err
	}
	return say("equipo", "%s", msg)
}

// Control does something on a device: this one or another.
func (n *Node) Control(ctx context.Context, device, action string, args Doc) (string, error) {
	if actionNames[action] == "" && !strings.Contains(" open clip ring ollama call contact torch app music next prev stop go where silent sound volume ", " "+action+" ") {
		return "", errors.New("no conozco esa acción")
	}
	if device == Every && (action == "dark" || action == "bright") {
		return n.screens(ctx, action)
	}
	d := n.S.Get("devices", device)
	if d == nil {
		return "", errors.New("ese dispositivo ya no está")
	}
	if action == "ollama" && device != n.ID {
		return "", errors.New("eso se hace en el propio ordenador")
	}
	if action == "wake" {
		return n.wake(ctx, d)
	}
	if device == n.ID {
		return n.controlHere(action, args)
	}
	args["action"] = action
	var out struct{ Text string }
	if err := n.call(ctx, device, "control", args, &out); err != nil {
		return "", fmt.Errorf("%s: %w", d.Str("name"), err)
	}
	return out.Text, nil
}

func (n *Node) controlHere(action string, args Doc) (string, error) {
	if n.opt.Platform.Control == nil {
		return "", errors.New("este dispositivo no puede hacerlo")
	}
	if action == "open" && !strings.HasPrefix(args.Str("url"), "https://") && !strings.HasPrefix(args.Str("url"), "http://") {
		return "", errors.New("solo se pueden abrir páginas web")
	}
	if strings.HasPrefix(action, "job:") {
		return "", errors.New("no conozco esa acción")
	}
	return n.opt.Platform.Control(action, args)
}

// wake sends the packet that turns on a sleeping computer, from this device and from every other that is on.
func (n *Node) wake(ctx context.Context, d Doc) (string, error) {
	mac := strings.NewReplacer(":", "", "-", "").Replace(d.Str("mac"))
	raw, err := hex.DecodeString(mac)
	if err != nil || len(raw) != 6 {
		return "", errors.New("no conozco la tarjeta de red de " + d.Str("name"))
	}
	pkt := []byte{255, 255, 255, 255, 255, 255}
	for range 16 {
		pkt = append(pkt, raw...)
	}
	to := map[string]bool{"255.255.255.255": true}
	for _, ip := range n.ips() {
		if v4 := net.ParseIP(ip).To4(); v4 != nil {
			to[net.IPv4(v4[0], v4[1], v4[2], 255).String()] = true
		}
	}
	sent := false
	for ip := range to {
		c, err := net.Dial("udp4", ip+":9")
		if err != nil {
			continue
		}
		if _, err := c.Write(pkt); err == nil {
			sent = true
		}
		c.Close()
	}
	if !sent {
		return "", errors.New("no hay red para despertarlo")
	}
	return "He mandado la señal para encender " + d.Str("name") + ". Tarda un poco, y solo funciona si estás en la misma red y el ordenador lo tiene permitido.", nil
}

// status is how this device is doing.
func (n *Node) status() Doc {
	d := Doc{}
	if n.opt.Platform.Stats != nil {
		d = n.opt.Platform.Stats()
	}
	d["id"], d["name"], d["kind"], d["model"] = n.ID, n.Name(), n.opt.Kind, n.brain.ready()
	return d
}

// StatusAll asks every device how it is doing.
func (n *Node) StatusAll(ctx context.Context) []Doc {
	ctx, stop := context.WithTimeout(ctx, 6*time.Second)
	defer stop()
	out := []Doc{n.status()}
	var mu sync.Mutex
	var wg sync.WaitGroup
	for _, id := range n.others() {
		wg.Add(1)
		go func() {
			defer wg.Done()
			var d Doc
			if n.call(ctx, id, "status", Doc{}, &d) == nil && d != nil {
				mu.Lock()
				out = append(out, d)
				mu.Unlock()
			}
		}()
	}
	wg.Wait()
	return out
}

func (n *Node) sayStatus(ctx context.Context) string {
	var lines []string
	for _, d := range n.StatusAll(ctx) {
		if d.Str("kind") != "pc" {
			continue
		}
		s := d.Str("name") + ": "
		var p []string
		if _, ok := d["cpu"]; ok {
			p = append(p, fmt.Sprintf("procesador al %.0f %%", d.Num("cpu")))
		}
		if d.Num("memTotal") > 0 {
			p = append(p, fmt.Sprintf("memoria al %.0f %%", 100*d.Num("memUsed")/d.Num("memTotal")))
		}
		if d.Str("gpu") != "" {
			p = append(p, fmt.Sprintf("gráfica al %.0f %% y a %.0f grados", d.Num("gpuUse"), d.Num("gpuTemp")))
		}
		if d.Num("diskTotal") > 0 {
			p = append(p, fmt.Sprintf("%.0f GB libres en el disco", d.Num("diskFree")/1024))
		}
		lines = append(lines, s+joinY(p)+".")
	}
	if len(lines) == 0 {
		return "No hay ningún ordenador encendido ahora mismo."
	}
	return strings.Join(lines, "\n")
}
