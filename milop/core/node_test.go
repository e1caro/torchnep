package core

import (
	"context"
	"fmt"
	"math/rand"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"sync"
	"testing"
	"time"
)

var testNow = time.Date(2026, 12, 24, 10, 15, 0, 0, time.UTC)

func newTestNode(t *testing.T, name, kind string) *Node {
	t.Helper()
	n, err := Open(Options{Dir: t.TempDir(), Key: randomBytes(32), Name: name, Kind: kind, AlexaPort: -1, Loc: madrid(t), Quiet: true,
		Platform: Platform{Addrs: func() []string { return nil }}})
	if err != nil {
		t.Fatal(err)
	}
	n.urls.ollama = "http://127.0.0.1:1"
	t.Cleanup(n.Close)
	return n
}

func (n *Node) loopback() string { return "127.0.0.1:" + n.lanPort() }

func pair(t *testing.T, host, guest *Node) {
	t.Helper()
	code, err := host.StartPairing()
	if err != nil {
		t.Fatal(err)
	}
	if _, err := guest.Join(context.Background(), host.loopback(), strings.ToLower(code[:4]+"-"+code[4:8]+" "+code[8:])); err != nil {
		t.Fatal(err)
	}
	host.peer(guest.ID).good = guest.loopback()
}

func same(t *testing.T, a, b *Node) {
	t.Helper()
	for _, c := range append(a.S.Collections(), b.S.Collections()...) {
		if strings.HasPrefix(c, "_") {
			continue
		}
		if x, y := a.S.List(c, nil), b.S.List(c, nil); !reflect.DeepEqual(x, y) {
			t.Fatalf("%s differs:\n%v\n%v", c, x, y)
		}
	}
}

func TestStoreSurvivesRestartAndCut(t *testing.T) {
	dir, key := t.TempDir(), randomBytes(32)
	s, err := OpenStore(dir, key, "aa")
	if err != nil {
		t.Fatal(err)
	}
	for i := range 20 {
		if _, err := s.Put("notes", fmt.Sprint(i), Doc{"text": fmt.Sprintf("nota %d", i)}); err != nil {
			t.Fatal(err)
		}
	}
	_ = s.Delete("notes", "3")
	s.Close()
	path := filepath.Join(dir, "milop.dat")
	raw, _ := os.ReadFile(path)
	if strings.Contains(string(raw), "nota") {
		t.Fatal("the file on disk can be read without the key")
	}
	// Half a line at the end, as a power cut leaves it.
	_ = os.WriteFile(path, append(raw, raw[len(raw)-60:len(raw)-20]...), 0o600)
	if s, err = OpenStore(dir, key, "aa"); err != nil {
		t.Fatal(err)
	}
	if l := s.List("notes", nil); len(l) != 19 || s.Get("notes", "3") != nil || s.Get("notes", "7").Str("text") != "nota 7" {
		t.Fatalf("came back wrong: %d", len(l))
	}
	s.Close()
	if _, err := OpenStore(dir, randomBytes(32), "aa"); err == nil {
		t.Fatal("opened with a wrong key")
	}
	if s, err = OpenStore(dir, key, "aa"); err != nil || len(s.List("notes", nil)) != 19 {
		t.Fatal("a try with the wrong key spoiled the data")
	}
	s.Close()
}

// Three devices write at random, meeting now and then: in the end all hold the same.
func TestDevicesConverge(t *testing.T) {
	a, b, c := newTestNode(t, "Torre", "pc"), newTestNode(t, "Portátil", "pc"), newTestNode(t, "Móvil", "movil")
	_, _ = a.S.Put("tasks", "x", Doc{"text": "de la torre", "done": false})
	_, _ = c.S.Put("tasks", "y", Doc{"text": "del móvil", "done": false})
	pair(t, a, b)
	pair(t, a, c)
	nodes := []*Node{a, b, c}
	ctx := context.Background()
	r := rand.New(rand.NewSource(7))
	for i := range 1500 {
		n := nodes[r.Intn(3)]
		id := fmt.Sprint("t", r.Intn(60))
		switch r.Intn(10) {
		case 0:
			_ = n.S.Delete("tasks", id)
		case 1:
			if r.Intn(4) == 0 {
				_ = a.SyncWith(ctx, nodes[1+r.Intn(2)].ID)
			}
		default:
			_, _ = n.S.Put("tasks", id, Doc{[]string{"text", "date", "done"}[r.Intn(3)]: i})
		}
	}
	for range 2 {
		for _, x := range []*Node{b, c} {
			if err := a.SyncWith(ctx, x.ID); err != nil {
				t.Fatal(err)
			}
		}
	}
	same(t, a, b)
	same(t, a, c)
	if a.S.Get("tasks", "y") == nil || c.S.Get("tasks", "x") == nil {
		t.Fatal("what each had before pairing was lost")
	}
	// Different fields of one record, changed apart: both changes stay.
	_, _ = a.S.Put("tasks", "x", Doc{"done": true})
	_, _ = c.S.Put("tasks", "x", Doc{"text": "cambiado"})
	_ = a.SyncWith(ctx, c.ID)
	for _, n := range []*Node{a, c} {
		if d := n.S.Get("tasks", "x"); !d.Bool("done") || d.Str("text") != "cambiado" {
			t.Fatalf("lost a change: %v", d)
		}
	}
	// Nothing new: no more records change hands.
	_ = a.SyncWith(ctx, c.ID) // what came from c goes back to it once
	cur := a.cursorOf(c.ID)
	_ = a.SyncWith(ctx, c.ID)
	if a.cursorOf(c.ID) != cur {
		t.Fatal("the cursor moves with nothing to tell")
	}
}

func TestStrangersAreKeptOut(t *testing.T) {
	a, b := newTestNode(t, "Torre", "pc"), newTestNode(t, "Intruso", "pc")
	ctx := context.Background()
	if err := b.callAt(ctx, a.loopback(), "ping", Doc{}, nil); err == nil {
		t.Fatal("answered a device that is not of the family")
	}
	if _, err := b.Join(ctx, a.loopback(), "ABCDEFGHJKMN"); err == nil {
		t.Fatal("joined with no invitation")
	}
	code, _ := a.StartPairing()
	for range 5 {
		if _, err := b.Join(ctx, a.loopback(), "ABCDEFGHJKMN"); err == nil {
			t.Fatal("joined with a wrong code")
		}
	}
	if _, err := b.Join(ctx, a.loopback(), code); err == nil {
		t.Fatal("the invitation outlives five wrong guesses")
	}
	pair(t, a, b)
	if err := b.callAt(ctx, a.loopback(), "ping", Doc{}, nil); err != nil {
		t.Fatal(err)
	}
	// Shut out again.
	if _, err := a.RemoveDevice(ctx, b.ID); err != nil {
		t.Fatal(err)
	}
	if err := b.callAt(ctx, a.loopback(), "ping", Doc{}, nil); err == nil {
		t.Fatal("a removed device still gets answers")
	}
}

func TestInterfaceNeedsItsKey(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	_, _ = n.S.Put("accounts", "a", Doc{"addr": "a@b.es", "pass": "secreto"})
	do := func(method, path, host string, h map[string]string) (int, string) {
		req, _ := http.NewRequest(method, "http://"+n.UIAddr+path, strings.NewReader(`{"col":"notes","fields":{"text":"x"}}`))
		if host != "" {
			req.Host = host
		}
		for k, v := range h {
			req.Header.Set(k, v)
		}
		res, err := (&http.Transport{}).RoundTrip(req)
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		b := make([]byte, 1<<16)
		k, _ := res.Body.Read(b)
		return res.StatusCode, string(b[:k])
	}
	good := map[string]string{"Cookie": "milop=" + n.Token, "X-Milop": "1"}
	if c, _ := do("GET", "/api/all", "", nil); c != 403 {
		t.Error("open without a key:", c)
	}
	if c, _ := do("GET", "/api/all", "evil.example", good); c != 403 {
		t.Error("answers under another name:", c)
	}
	if c, _ := do("POST", "/api/put", "", map[string]string{"Cookie": good["Cookie"]}); c != 403 {
		t.Error("takes a form from another site:", c)
	}
	if c, _ := do("POST", "/api/put", "", good); c != 200 {
		t.Error("does not take a good request:", c)
	}
	c, body := do("GET", "/api/all", "", good)
	if c != 200 || strings.Contains(body, "secreto") || !strings.Contains(body, "a@b.es") {
		t.Error("the mail password is shown to the interface, or the account is not")
	}
}

func TestOrders(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	at := testNow
	n.now = func() time.Time { at = at.Add(time.Millisecond * 5); return at }
	ctx := context.Background()
	_, _ = n.S.Add("msgs", Doc{"kind": "chat", "app": "whatsapp", "chat": "Ana García", "from": "Ana García", "text": "¿Vienes?", "ts": testNow.UnixMilli(), "key": "k1", "read": false})
	_, _ = n.AddTask("Llamar al dentista", When{})
	for _, c := range []struct{ in, want string }{
		{"Añade leche, pan y huevos a la lista de la compra", "En la lista de la compra: Leche, Pan y Huevos."},
		{"milop, pon papel de cocina en la compra por favor", "En la lista de la compra: Papel de cocina."},
		{"hay que comprar pilas", "En la lista de la compra: Pilas."},
		{"¿Qué hay en la lista de la compra?", "En la lista de la compra: Leche, Pan, Huevos, Papel de cocina y Pilas."},
		{"quita el pan de la lista", "Tachado de la lista: Pan."},
		{"Recuérdame mañana a las 9 sacar la basura", "Te lo recuerdo mañana a las 9:00: Sacar la basura."},
		{"Tengo que llevar el coche al taller el 3 de marzo a las diez, no dejes que se me pase", "Te lo recuerdo el miércoles 3 de marzo de 2027 a las 10:00: Llevar el coche al taller."},
		{"recuérdame que en 10 minutos apague el horno", "Te lo recuerdo hoy a las 11:25: Apague el horno."},
		{"Añade una tarea: preparar la reunión para el lunes", "Tarea para el lunes: Preparar la reunión."},
		{"tengo que renovar el DNI", "Tarea apuntada: Renovar el DNI."},
		{"Crea una reunión con Pablo el viernes de 10 a 11 en la oficina", "En la agenda: Reunión con Pablo, mañana a las 10:00 en la oficina."},
		{"pon en la agenda dentista el 7 de enero a las 5 de la tarde", "En la agenda: Dentista, el jueves 7 de enero de 2027 a las 17:00."},
		{"apunta cena con Marta el sábado a las 9 de la noche", "En la agenda: Cena con Marta, el sábado a las 21:00."},
		{"¿Qué tengo mañana?", "Mañana:\n- 10:00 Reunión con Pablo (la oficina)\n- Tarea: Sacar la basura a las 9:00"},
		{"qué tengo el domingo", "No tienes nada apuntado para el domingo."},
		{"ya he llamado al dentista", "Hecho: Llamar al dentista."},
		{"recuérdame regar las plantas", "Tarea apuntada: Regar las plantas."},
		{"he hecho lo de regar las plantas", "Hecho: Regar las plantas."},
		{"Apunta que el wifi del trabajo es verde", "Apuntado: El wifi del trabajo es verde."},
		{"He gastado 12,50 euros en gasolina", "Apuntado: 12,50 € en Gasolina."},
		{"cuánto he gastado este mes", "Este mes llevas gastados 12,50 €: Transporte 12,50 €."},
		{"pon un temporizador de 10 minutos", "Temporizador de 10 minutos en marcha."},
		{"temporizador de media hora para la lasaña", "Temporizador de 30 minutos en marcha."},
		{"¿tengo mensajes?", "Ana García (WhatsApp):\n- ¿Vienes?"},
		{"qué me ha escrito Ana", "Ana García (WhatsApp):\n- ¿Vienes?"},
		{"responde a Ana que llego en 10 minutos", "Mensaje para Ana García: «Llego en 10 minutos». ¿Lo envío?"},
		{"Manda un whatsapp a mamá diciendo que ya he llegado", "Mensaje para Mamá: «Ya he llegado». ¿Lo envío?"},
		{"cancela la reunión con Pablo", "¿Borro «Reunión con Pablo», mañana a las 10:00?"},
		{"Compra pilas en Amazon", "Te lo dejo preparado. Ábrelo y termina tú el pago."},
		{"apaga el pc", "¿Apagar Torre?"},
		{"¿tengo correos?", "Todavía no hay ninguna cuenta de correo. Añádela en Ajustes, Correo."},
		{"qué hora es", "Son las 11:15."},
		{"¿cuánto es 18 por 23?", "414"},
		{"cuánto es el 21% de 1.350", "283,5"},
		{"calcula 12,5 más 7,5 entre 2", "16,25"},
		{"144 dividido entre 12", "12"},
		{"escríbeme un poema sobre el mar", ""},
		{"¿cuál es la capital de Australia?", ""},
	} {
		r, err := n.byRules(ctx, askIn{Text: c.in})
		got := ""
		if err != nil {
			got = "error: " + err.Error()
		} else if r != nil {
			got = r.Text
		}
		if got != c.want {
			t.Errorf("%q\n got %q\nwant %q", c.in, got, c.want)
		}
	}
}

func TestRepeatingTask(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	n.now = func() time.Time { return testNow }
	d, _ := n.AddTask("pastilla", When{Date: "2026-12-20", Time: "08:00", Repeat: "dia"})
	if err := n.SetTask(d.ID(), true); err != nil {
		t.Fatal(err)
	}
	open := n.S.List("tasks", func(d Doc) bool { return !d.Bool("done") })
	if len(open) != 1 || open[0].Str("date") != "2026-12-25" {
		t.Fatalf("next: %v", open)
	}
	_ = n.SetTask(d.ID(), false)
	if open = n.S.List("tasks", func(d Doc) bool { return !d.Bool("done") }); len(open) != 1 || open[0].ID() != d.ID() {
		t.Fatalf("undone: %v", open)
	}
}

func TestReminders(t *testing.T) {
	n := newTestNode(t, "Móvil", "movil")
	now := testNow
	n.now = func() time.Time { return now }
	var told []Notice
	n.opt.Platform.Notify = func(x Notice) { told = append(told, x) }
	_, _ = n.AddTask("llamar", When{Date: "2026-12-24", Time: "12:00"}) // 11:15 in Madrid now
	_, _ = n.AddEvent("comida", When{Date: "2026-12-24", Time: "14:00"}, "casa")
	_, _ = n.AddTimer(5*time.Minute, "huevos")
	if w := n.NextWake().Sub(n.clock()); w != 5*time.Minute {
		t.Fatal("next wake in", w)
	}
	for range 200 {
		n.Tick()
		now = now.Add(time.Minute)
	}
	var got []string
	for _, x := range told {
		got = append(got, x.Title)
	}
	if strings.Join(got, ",") != "Huevos,Llamar,Comida" {
		t.Fatal(got)
	}
}

func TestMessageGoesThroughThePhone(t *testing.T) {
	pc, ph := newTestNode(t, "Torre", "pc"), newTestNode(t, "Móvil", "movil")
	var mu sync.Mutex
	var sent []string
	ph.opt.Platform.Control = func(a string, d Doc) (string, error) {
		mu.Lock()
		defer mu.Unlock()
		sent = append(sent, a+" "+d.Str("chat")+": "+d.Str("text"))
		return "Enviado a " + d.Str("chat") + ".", nil
	}
	pair(t, pc, ph)
	ctx := context.Background()
	r, err := pc.byRules(ctx, askIn{Text: "dile a Ana que ya voy"})
	if err != nil || len(r.Props) != 1 {
		t.Fatal(r, err)
	}
	if len(sent) != 0 {
		t.Fatal("sent without asking")
	}
	go func() {
		for range 20 {
			time.Sleep(100 * time.Millisecond)
			_ = pc.SyncWith(ctx, ph.ID)
		}
	}()
	msg, err := pc.Confirm(ctx, r.Props[0], true, Doc{"text": "Ya voy, 5 min"})
	if err != nil || msg != "Enviado a Ana." {
		t.Fatal(msg, err)
	}
	mu.Lock()
	defer mu.Unlock()
	if len(sent) != 1 || sent[0] != "job:message Ana: Ya voy, 5 min" {
		t.Fatal(sent)
	}
	if _, err := pc.Confirm(ctx, r.Props[0], true, nil); err == nil {
		t.Fatal("the same yes sends it twice")
	}
}

func TestCart(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	l := n.Cart([]Doc{
		{"text": "Pilas", "qty": 2.0, "link": "https://www.amazon.es/Pilas-AA/dp/B00LH3DMUO/ref=sr_1_1?x=1"},
		{"text": "Pienso", "qty": 1.0, "link": "https://www.amazon.es/gp/product/B07ABCDEF1"},
		{"text": "Ratón", "link": "https://www.pccomponentes.com/raton"},
		{"text": "Leche entera", "shop": "Mercadona"},
	}, "")
	if len(l) != 3 || l[0].URL != "https://www.amazon.es/gp/aws/cart/add.html?ASIN.1=B00LH3DMUO&ASIN.2=B07ABCDEF1&Quantity.1=2&Quantity.2=1" ||
		l[1].URL != "https://www.pccomponentes.com/raton" || l[2].URL != "https://tienda.mercadona.es/search-results?query=Leche+entera" {
		t.Fatalf("%+v", l)
	}
	if asin("https://evil.example/dp/B00LH3DMUO") != "" {
		t.Fatal("takes a product number from any site")
	}
}

func TestICS(t *testing.T) {
	loc := madrid(t)
	text := "BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:1\r\nDTSTART;TZID=Europe/Madrid:20261020T090000\r\nDTEND;TZID=Europe/Madrid:20261020T100000\r\nRRULE:FREQ=WEEKLY;COUNT=4\r\nEXDATE;TZID=Europe/Madrid:20261103T090000\r\nSUMMARY:Clase\\, grupo A\r\nBEGIN:VALARM\r\nSUMMARY:aviso\r\nEND:VALARM\r\nEND:VEVENT\r\n" +
		"BEGIN:VEVENT\r\nUID:1\r\nRECURRENCE-ID;TZID=Europe/Madrid:20261027T090000\r\nDTSTART;TZID=Europe/Madrid:20261027T120000\r\nDTEND;TZID=Europe/Madrid:20261027T130000\r\nSUMMARY:Clase movida\r\nEND:VEVENT\r\n" +
		"BEGIN:VEVENT\r\nUID:2\r\nDTSTART;VALUE=DATE:20261224\r\nDTEND;VALUE=DATE:20261227\r\nSUMMARY:Vaca\r\n ciones\r\nEND:VEVENT\r\n" +
		"BEGIN:VEVENT\r\nUID:3\r\nDTSTART:20261224T230000Z\r\nDURATION:PT30M\r\nSUMMARY:Llamada\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n"
	var got []string
	for _, d := range parseICS(text, loc, time.Date(2026, 10, 1, 0, 0, 0, 0, loc), time.Date(2027, 1, 1, 0, 0, 0, 0, loc)) {
		got = append(got, strings.TrimSpace(d.Str("date")+" "+d.Str("start")+" "+d.Str("title")+" "+d.Str("endDate")))
	}
	want := []string{"2026-10-20 09:00 Clase, grupo A", "2026-10-27 12:00 Clase movida", "2026-11-10 09:00 Clase, grupo A", "2026-12-24  Vacaciones 2026-12-26", "2026-12-25 00:00 Llamada"}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got  %q\nwant %q", got, want)
	}
}

func TestCalculate(t *testing.T) {
	for in, want := range map[string]int{"apunta cinta en la compra y dime qué tengo mañana": 2, "compra pan y leche": 1, "dile a Ana que venga y recuérdame que llame": 1, "añade leche a la compra, pon un temporizador de 5 minutos y luego apaga el pc": 3, "apunta que Ana y Luis crean cosas": 1} {
		if got := splitOrders(in); len(got) != want {
			t.Errorf("splitOrders(%q) = %q", in, got)
		}
	}
	for in, want := range map[string]float64{"2+3*4": 14, "(2+3)*4": 20, "2^10": 1024, "-3+5": 2, "12,5*2": 25, "200*15%": 30, "10/4": 2.5} {
		if v, err := calculate(in); err != nil || v != want {
			t.Errorf("%s = %v %v", in, v, err)
		}
	}
	for _, in := range []string{"", "2+", "1/0", "rm -rf", "(2"} {
		if v, err := calculate(in); err == nil {
			t.Errorf("%q = %v", in, v)
		}
	}
}

func TestWeather(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	n.now = func() time.Time { return testNow }
	calls := 0
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls++
		if strings.HasPrefix(r.URL.Path, "/v1/search") {
			fmt.Fprint(w, `{"results":[{"name":"Sevilla","admin1":"Andalucía","country":"España","latitude":37.38,"longitude":-5.97}]}`)
			return
		}
		fmt.Fprint(w, `{"current":{"temperature_2m":14.2,"weather_code":0,"wind_speed_10m":5,"is_day":1},"hourly":{"time":["2026-12-24T00:00"],"temperature_2m":[9],"weather_code":[0],"precipitation_probability":[0]},"daily":{"time":["2026-12-24","2026-12-25"],"weather_code":[0,61],"temperature_2m_max":[17,15],"temperature_2m_min":[6,8],"precipitation_probability_max":[0,80],"sunrise":["2026-12-24T08:36","2026-12-25T08:36"],"sunset":["2026-12-24T18:10","2026-12-25T18:11"]}}`)
	}))
	defer srv.Close()
	n.urls.weather, n.urls.geocode = srv.URL, srv.URL
	r, err := n.byRules(context.Background(), askIn{Text: "¿Qué tiempo hace mañana en Sevilla?"})
	if err != nil || r.Text != "Mañana en Sevilla: lluvia, entre 8 y 15 grados, 80 % de probabilidad de lluvia." {
		t.Fatal(r, err)
	}
	_, _ = n.S.Put("settings", "place", Doc{"name": "Sevilla", "lat": 37.38, "lon": -5.97})
	if s := n.Briefing(context.Background()); !strings.Contains(s, "En Sevilla, despejado, entre 6 y 17 grados.") {
		t.Fatal(s)
	}
	if calls != 2 {
		t.Fatal("asked the service", calls, "times")
	}
}
