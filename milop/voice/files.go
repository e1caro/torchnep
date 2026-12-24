package voice

import (
	"os"
	"runtime"
	"strings"

	"github.com/e1caro/torchnep/milop/pull"
)

// What is downloaded, once, when the voice is turned on. Each file is pinned by its hash: neither a change at its
// origin nor one on the way can get in.
//
//   - the library: sherpa-onnx, Apache-2.0. 1.13.8 is the last version that can read Spanish aloud by itself.
//   - silero VAD, MIT: tells speech from noise.
//   - what writes down: NVIDIA Parakeet TDT 0.6B v3, or for small computers the Spanish FastConformer; both CC BY 4.0.
//   - what speaks: Piper's voice «sharvard», a man and a woman, CC BY 3.0, with espeak-ng (GPLv3) for the pronunciation.
const models = "https://github.com/k2-fsa/sherpa-onnx/releases/download/"

var ears = map[string]pull.Part{
	"buena": again(pull.New("Lo que entiende el español", models+"asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8.tar.bz2", "daf34ca320386195087cf4a8fe1080b50cc3da2a5648a6a06291f69be5ca18e8", 488343609, "buena",
		pull.Only("encoder.int8.onnx", "decoder.int8.onnx", "joiner.int8.onnx", "tokens.txt", "bpe.vocab")), "a2bc508667e1016024d4a335627c1f3d866a0b9e70a2279fed299b18e756e3d1"),
	"ligera": pull.New("Lo que entiende el español", models+"asr-models/sherpa-onnx-nemo-fast-conformer-transducer-es-1424-int8.tar.bz2", "d6d29ffd560c366da1b177b71e79d8733a9a9910dd1ace282d9bfae94e056210", 107246685, "ligera",
		pull.Only("encoder.int8.onnx", "decoder.int8.onnx", "joiner.int8.onnx", "tokens.txt")),
}

// again is a file that its authors have made anew, the same but for the last decimals: whoever has the one before keeps it.
func again(p pull.Part, was ...string) pull.Part {
	p.Was = was
	return p
}

func parts(kind string) []pull.Part { return append(common(), ears[kind]) }

var common = func() []pull.Part {
	lib := pull.New("El motor de la voz", "https://files.pythonhosted.org/packages/b6/ca/e27c1fb5c54b181d4a5450f3d5c789d9da02eb42dc9b20cfdab5dda4c864/sherpa_onnx_core-1.13.8-py3-none-manylinux2014_x86_64.whl", "4da90acf435373d7b2ba9cc0be806e7e274d28f63f5780880b5dea6721626e36", 10642497, "motor",
		pull.Only("libonnxruntime.so", "libsherpa-onnx-c-api.so"))
	if runtime.GOOS == "windows" {
		lib = pull.New(lib.Name, "https://files.pythonhosted.org/packages/94/38/64356ad97f68fffcf01fe7545407ad18a2ea86c1ffae5b0950f7fac73638/sherpa_onnx_core-1.13.8-py3-none-win_amd64.whl", "5579e80196d516e6dae23c8f629292ce3142ab8869925d32b94612fd86f93733", 16903581, "motor",
			pull.Only("onnxruntime.dll", "sherpa-onnx-c-api.dll"))
	}
	return []pull.Part{lib,
		pull.New("Lo que distingue la voz", models+"asr-models/silero_vad.onnx", "9e2449e1087496d8d4caba907f23e0bd3f78d91fa552479bb9c23ac09cbb1fd6", 643854, "silero_vad.onnx", nil),
		pull.New("Su voz", models+"tts-models/vits-piper-es_ES-sharvard-medium.tar.bz2", "b30a7a83df0518f0ee1c7039506648cade99f1f9b498fc49ed2ced2e2536bb5a", 80318184, "habla", func(n string) string {
			if i := strings.Index(n, "espeak-ng-data/"); i >= 0 {
				return n[i:]
			}
			if strings.HasSuffix(n, ".onnx") {
				return "voz.onnx"
			}
			return pull.Only("tokens.txt", "MODEL_CARD")(n)
		})}
}

func exists(p string) bool { _, err := os.Stat(p); return err == nil }

// missing is what has to come yet, and how much; begun: some of it has come already.
func missing(dir, kind string) (l []pull.Part, size int64, begun bool) {
	for _, p := range parts(kind) {
		if !p.Have(dir) {
			l = append(l, p)
			size += p.Left(dir)
			begun = begun || p.Begun(dir)
		}
	}
	return l, size, begun
}
