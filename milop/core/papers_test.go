package core

import (
	"archive/zip"
	"bytes"
	"encoding/base64"
	"fmt"
	"strings"
	"testing"
)

func TestDocuments(t *testing.T) {
	var b bytes.Buffer
	z := zip.NewWriter(&b)
	f, _ := z.Create("word/document.xml")
	_, _ = f.Write([]byte(`<w:document xmlns:w="x"><w:body><w:p><w:r><w:t>Contrato de </w:t></w:r><w:r><w:t>alquiler</w:t></w:r></w:p><w:p><w:pPr><w:pStyle w:val="Texto"/></w:pPr><w:r><w:t>La fianza es de 900 €.</w:t></w:r></w:p>
	<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Renta</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>850</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>`))
	_ = z.Close()
	data := func(raw []byte) string { return base64.StdEncoding.EncodeToString(raw) }
	l, err := takePapers([]any{map[string]any{"name": `C:\casa\contrato.docx`, "data": data(b.Bytes())}, map[string]any{"name": "lista.txt", "data": data([]byte("ni\xf1o"))}})
	if err != nil {
		t.Fatal(err)
	}
	if l[0].Name != "contrato.docx" || l[0].Text != "Contrato de alquiler\nLa fianza es de 900 €.\nRenta | 850 |" || l[1].Text != "niño" {
		t.Errorf("%q %q", l[0], l[1].Text)
	}
	for name, raw := range map[string][]byte{"x.exe": []byte("MZ\x00\x01"), "vacio.txt": nil} {
		if _, err := takePapers([]any{map[string]any{"name": name, "data": data(raw)}}); err == nil {
			t.Errorf("%s is taken", name)
		}
	}
	if _, err := takePapers([]any{map[string]any{"name": "foto.jpg", "images": []any{data([]byte("no es una foto"))}}}); err == nil {
		t.Error("something that is not a picture is taken")
	}
}

func TestExcerpt(t *testing.T) {
	var b strings.Builder
	for i := range 200 {
		fmt.Fprintf(&b, "Cláusula %d. Texto de relleno que no dice nada de interés para nadie, y que ocupa su sitio en la página.\n", i)
		if i == 150 {
			b.WriteString("La penalización por cancelar es de 75 euros.\n")
		}
	}
	got, cut := excerpt(b.String(), "¿Cuál es la penalización por cancelar?", 5000)
	if !cut || !strings.Contains(got, "75 euros") || !strings.HasPrefix(got, "Cláusula 0.") || len([]rune(got)) > 5100 {
		t.Errorf("%d %v\n%s", len(got), cut, got)
	}
	if got, _ := excerpt(b.String(), "Resume este documento", 5000); !strings.Contains(got, "Cláusula 100.") {
		t.Errorf("of the middle there is nothing:\n%s", got)
	}
	if got, cut := excerpt("corto", "¿qué?", 5000); cut || got != "corto" {
		t.Error("what fits goes whole")
	}
}

func TestOnlyWords(t *testing.T) {
	photo := []paper{{Name: "tique.jpg", Images: []string{"x"}}}
	for _, c := range []struct {
		text  string
		files []paper
		want  bool
	}{
		{"Escribe una frase corta para felicitar la Navidad a mi tía.", nil, true},
		{"¿Cómo se dice «gracias» en japonés?", nil, true},
		{"Oye, explícame qué es una hipoteca inversa", nil, true},
		{"Escribe un correo a Ana diciendo que llego tarde", nil, false},
		{"Resume los mensajes de hoy", nil, false},
		{"¿Qué tengo mañana?", nil, false},
		{"Cuéntame las noticias", nil, false},
		{"¿A qué hora cierra Casa Lola?", nil, false},
		{"¿Cuánto es el total?", photo, true},
		{"¿Con cuánto tiempo tengo que avisar si me voy?", photo, true},
		{"Apunta este gasto", photo, false},
		{"Ponme una cita con lo que dice aquí", photo, false},
	} {
		if got := onlyWords(askIn{Text: c.text, Files: c.files}); got != c.want {
			t.Errorf("%q: %v", c.text, got)
		}
	}
	past := []turn{{Role: "user", Text: "¿cuánto es?", Files: photo}, {Role: "assistant", Text: "8,50"}}
	if !onlyWords(askIn{Text: "¿Y cuántos cafés hay?", Past: past}) || onlyWords(askIn{Text: "¿Qué citas hay?", Past: past}) {
		t.Error("what follows about the same photo")
	}
}

// Without a graphics card, only what has to do with the question: none to talk of the capital of Italy.
func TestFewTools(t *testing.T) {
	n := newTestNode(t, "Movil", "movil")
	names := func(text string, past ...turn) string {
		var l []string
		for _, d := range n.brain.tools(about(askIn{Text: text, Past: past})) {
			l = append(l, d["function"].(Doc).Str("name"))
		}
		return strings.Join(l, " ")
	}
	for text, want := range map[string]string{
		"cual es la capital de Italia":                     "",
		"¿quién pintó Las Meninas?":                        "",
		"¿qué me pongo para una boda en enero?":            "",
		"búscame una mesa para cenar en Casa Lola":         "encargo buscar buscar_internet leer_pagina",
		"¿cómo se llama el sitio aquel de sushi de Cádiz?": "buscar_internet buscar_sitio llamar",
		"mi hermana es alérgica a las nueces":              "recordar",
	} {
		if got := names(text); got != want {
			t.Errorf("%s: %q", text, got)
		}
	}
	if got := names("¿y para dos?", turn{Role: "user", Text: "reserva mesa en Casa Lola"}, turn{Role: "assistant", Text: "¿Para cuántos?"}); got != "encargo" {
		t.Errorf("what goes on from before: %q", got)
	}
	for _, s := range toolSpecs {
		if name := s["function"].(Doc).Str("name"); topics[name] == nil {
			t.Errorf("%s has no words", name)
		}
	}
}
