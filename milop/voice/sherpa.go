package voice

import (
	"errors"
	"path/filepath"
	"runtime"
	"strings"
	"unsafe"

	"github.com/ebitengine/purego"
)

// The library that hears and speaks is sherpa-onnx (Apache-2.0, https://github.com/k2-fsa/sherpa-onnx). It is loaded
// from the folder it was downloaded to, through its C interface, so that Milop is built without a C compiler. These
// are the structures of c-api.h of the version pinned in files.go, field by field.

type cs = *byte

type (
	one   struct{ model cs }
	two   struct{ a, b cs }
	three struct{ a, b, c cs }

	whisper struct {
		encoder, decoder, language, task cs
		tail, tokens, segments           int32
	}
	senseVoice struct {
		model, language cs
		itn             int32
	}
	moonshine struct{ a, b, c, d, e cs }
	canary    struct {
		encoder, decoder, from, to cs
		pnc                        int32
	}
	funASR struct {
		adaptor, llm, embedding, tokenizer, system, user cs
		max                                              int32
		temperature, topP                                float32
		seed                                             int32
		language                                         cs
		itn                                              int32
		hotwords                                         cs
	}
	qwen3 struct {
		conv, encoder, decoder, tokenizer cs
		total, max                        int32
		temperature, topP                 float32
		seed                              int32
		hotwords                          cs
	}
	cohere struct {
		encoder, decoder, language cs
		punct, itn                 int32
	}

	offlineModel struct {
		transducer                                          three
		paraformer, nemoCTC                                 one
		whisper                                             whisper
		tdnn                                                one
		tokens                                              cs
		threads, debug                                      int32
		provider, modelType, modelingUnit, bpeVocab, telesp cs
		senseVoice                                          senseVoice
		moonshine                                           moonshine
		fireRed                                             two
		dolphin, zipformerCTC                               one
		canary                                              canary
		wenetCTC, omnilingual, medASR                       one
		funASR                                              funASR
		fireRedCTC                                          one
		qwen3                                               qwen3
		cohere                                              cohere
	}
	recognizerConfig struct {
		rate, dim     int32
		model         offlineModel
		lm            cs
		lmScale       float32
		decoding      cs
		paths         int32
		hotwords      cs
		hotwordsScore float32
		fsts, fars    cs
		blank         float32
		replacer      three
	}

	vitsConfig struct {
		model, lexicon, tokens, data cs
		noise, noiseW, length        float32
		dict                         cs
	}
	ttsModel struct {
		vits           vitsConfig
		threads, debug int32
		provider       cs
		matcha         struct {
			a, b, c, d, e cs
			noise, length float32
			dict          cs
		}
		kokoro struct {
			a, b, c, d          cs
			length              float32
			dict, lexicon, lang cs
		}
		kitten struct {
			a, b, c, d cs
			length     float32
		}
		zipvoice struct {
			a, b, c, d, e, f       cs
			feat, shift, rms, guid float32
		}
		pocket struct {
			a, b, c, d, e, f, g cs
			cache               int32
		}
		supertonic struct{ a, b, c, d, e, f, g cs }
	}
	ttsConfig struct {
		model     ttsModel
		fsts      cs
		sentences int32
		fars      cs
		silence   float32
	}

	vadModel struct {
		model                           cs
		threshold, minSilence, minSpeak float32
		window                          int32
		maxSpeak                        float32
	}
	vadConfig struct {
		silero        vadModel
		rate, threads int32
		provider      cs
		debug         int32
		ten           vadModel
	}

	generated struct {
		samples *float32
		n, rate int32
	}
	generation struct {
		silence, speed  float32
		sid             int32
		reference       *float32
		refLen, refRate int32
		refText         cs
		steps           int32
		extra           cs
	}
)

type sherpa struct {
	createRecognizer  func(*recognizerConfig) uintptr
	destroyRecognizer func(uintptr)
	createStream      func(uintptr) uintptr
	createStreamWords func(uintptr, string) uintptr
	destroyStream     func(uintptr)
	accept            func(uintptr, int32, *float32, int32)
	decode            func(uintptr, uintptr)
	result            func(uintptr) *cs // the text is the first field of the result
	destroyResult     func(*cs)

	createVAD  func(*vadConfig, float32) uintptr
	destroyVAD func(uintptr)
	vadAccept  func(uintptr, *float32, int32)
	vadHears   func(uintptr) int32
	vadClear   func(uintptr)
	vadReset   func(uintptr)

	createTTS    func(*ttsConfig) uintptr
	generate     func(uintptr, string, *generation, uintptr, uintptr) *generated
	destroyAudio func(*generated)

	keep []any
}

func load(dir string) (s *sherpa, err error) {
	defer func() { // a library that lacks one of these is the wrong one
		if e := recover(); e != nil {
			s, err = nil, errors.New("lo descargado no vale para esta versión de Milop")
		}
	}()
	h, err := openLibrary(dir)
	if err != nil {
		return nil, err
	}
	s = &sherpa{}
	for name, fn := range map[string]any{
		"CreateOfflineRecognizer": &s.createRecognizer, "DestroyOfflineRecognizer": &s.destroyRecognizer, "DestroyVoiceActivityDetector": &s.destroyVAD,
		"CreateOfflineStream": &s.createStream, "CreateOfflineStreamWithHotwords": &s.createStreamWords,
		"DestroyOfflineStream": &s.destroyStream, "AcceptWaveformOffline": &s.accept, "DecodeOfflineStream": &s.decode,
		"GetOfflineStreamResult": &s.result, "DestroyOfflineRecognizerResult": &s.destroyResult,
		"CreateVoiceActivityDetector": &s.createVAD, "VoiceActivityDetectorAcceptWaveform": &s.vadAccept, "VoiceActivityDetectorDetected": &s.vadHears,
		"VoiceActivityDetectorClear": &s.vadClear, "VoiceActivityDetectorReset": &s.vadReset,
		"CreateOfflineTts": &s.createTTS, "OfflineTtsGenerateWithConfig": &s.generate, "DestroyOfflineTtsGeneratedAudio": &s.destroyAudio,
	} {
		purego.RegisterLibFunc(fn, h, "SherpaOnnx"+name)
	}
	return s, nil
}

// str is a C string that stays where it is for as long as Milop runs.
func (s *sherpa) str(t string) cs {
	b := append([]byte(t), 0)
	s.keep = append(s.keep, b)
	return &b[0]
}

func goString(p cs) string {
	if p == nil {
		return ""
	}
	n := 0
	for *(*byte)(unsafe.Add(unsafe.Pointer(p), n)) != 0 {
		n++
	}
	return strings.Clone(unsafe.String(p, n))
}

func threads() int32 { return int32(min(4, max(1, runtime.NumCPU()/2))) }

// ear turns speech into text.
type ear struct {
	s     *sherpa
	h     uintptr
	words bool // it can be told which words to expect
}

func (s *sherpa) ear(dir string) (*ear, error) {
	c := &recognizerConfig{rate: rate, dim: 80, paths: 4, decoding: s.str("greedy_search")}
	in := func(name string) cs { return s.str(filepath.Join(dir, name)) }
	c.model.transducer = three{in("encoder.int8.onnx"), in("decoder.int8.onnx"), in("joiner.int8.onnx")}
	c.model.tokens, c.model.threads, c.model.provider, c.model.modelType = in("tokens.txt"), threads(), s.str("cpu"), s.str("nemo_transducer")
	vocab := filepath.Join(dir, "bpe.vocab")
	words := exists(vocab)
	if words {
		c.decoding, c.hotwordsScore = s.str("modified_beam_search"), 2
		c.model.modelingUnit, c.model.bpeVocab = s.str("bpe"), s.str(vocab)
	}
	s.keep = append(s.keep, c)
	h := s.createRecognizer(c)
	if h == 0 {
		return nil, errors.New("no se ha podido abrir lo que entiende la voz")
	}
	return &ear{s, h, words}, nil
}

func (e *ear) text(x []float32, words string) string {
	if len(x) == 0 {
		return ""
	}
	var st uintptr
	if e.words && words != "" {
		st = e.s.createStreamWords(e.h, words)
	} else {
		st = e.s.createStream(e.h)
	}
	if st == 0 {
		return ""
	}
	defer e.s.destroyStream(st)
	e.s.accept(st, rate, &x[0], int32(len(x)))
	runtime.KeepAlive(x)
	e.s.decode(e.h, st)
	r := e.s.result(st)
	if r == nil {
		return ""
	}
	defer e.s.destroyResult(r)
	return strings.TrimSpace(goString(*r))
}

// gate tells speech from everything else.
type gate struct {
	s *sherpa
	h uintptr
}

func (s *sherpa) gate(file string) (*gate, error) {
	c := &vadConfig{rate: rate, threads: 1, provider: s.str("cpu")}
	c.silero = vadModel{model: s.str(file), threshold: .5, minSilence: .65, minSpeak: .1, window: frame, maxSpeak: 30}
	s.keep = append(s.keep, c)
	h := s.createVAD(c, 40)
	if h == 0 {
		return nil, errors.New("no se ha podido abrir lo que distingue la voz")
	}
	return &gate{s, h}, nil
}

func (g *gate) hears(x []float32) bool {
	g.s.vadAccept(g.h, &x[0], int32(len(x)))
	runtime.KeepAlive(x)
	on := g.s.vadHears(g.h) != 0
	if !on {
		g.s.vadClear(g.h) // the audio is kept here, not there
	}
	return on
}

func (g *gate) reset() { g.s.vadReset(g.h); g.s.vadClear(g.h) }

// mouth turns text into speech.
type mouth struct {
	s *sherpa
	h uintptr
}

func (s *sherpa) mouth(dir string) (*mouth, error) {
	c := &ttsConfig{sentences: 1, silence: .2}
	c.model.vits = vitsConfig{model: s.str(filepath.Join(dir, "voz.onnx")), tokens: s.str(filepath.Join(dir, "tokens.txt")), data: s.str(filepath.Join(dir, "espeak-ng-data")), noise: .667, noiseW: .8, length: 1}
	c.model.threads, c.model.provider = threads(), s.str("cpu")
	s.keep = append(s.keep, c)
	h := s.createTTS(c)
	if h == 0 {
		return nil, errors.New("no se ha podido abrir la voz")
	}
	return &mouth{s, h}, nil
}

func (m *mouth) say(text string, sid int) ([]float32, int) {
	g := &generation{silence: .2, speed: 1, sid: int32(sid)}
	a := m.s.generate(m.h, text, g, 0, 0)
	runtime.KeepAlive(g)
	if a == nil {
		return nil, 0
	}
	defer m.s.destroyAudio(a)
	if a.n <= 0 || a.samples == nil {
		return nil, 0
	}
	return append([]float32(nil), unsafe.Slice(a.samples, a.n)...), int(a.rate)
}
