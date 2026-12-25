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
		pull.Only("encoder.int8.onnx", "decoder.int8.onnx", "joiner.int8.onnx", "tokens.txt", "bpe.vocab")), "a2bc508667e1016024d4a335627c1f3d866a0b9e70a2279fed299b18e756e3d1").Or(pull.Folder(
		loose("encoder.int8.onnx", "75746d7d8c3c386eb12e4a853f97bc821c577f2635aba078777ed3466c5dfd2f", 653312901),
		loose("decoder.int8.onnx", "0222a86147299d4dee90edf95b6d13827edb42ad8b7c9cf0b2582f030937c0b5", 11845274),
		loose("joiner.int8.onnx", "cbd02f3696e9944970111fb439d9c3fd365a80374565f13f2b9c7007d253fc98", 6355277),
		loose("tokens.txt", "d58544679ea4bc6ac563d1f545eb7d474bd6cfa467f0a6e2c1dc1c7d37e3c35d", 93939),
		loose("bpe.vocab", "41d5e71b3591642eff088151efd7acd4e750124cc0054c8ba9fa3245187a4804", 117408))),
	"ligera": pull.New("Lo que entiende el español", models+"asr-models/sherpa-onnx-nemo-fast-conformer-transducer-es-1424-int8.tar.bz2", "d6d29ffd560c366da1b177b71e79d8733a9a9910dd1ace282d9bfae94e056210", 107246685, "ligera",
		pull.Only("encoder.int8.onnx", "decoder.int8.onnx", "joiner.int8.onnx", "tokens.txt")),
}

// loose is one of the same files where they cannot change: the authors' own repository, as it was on one day. They come
// without being packed, so it is the second choice.
func loose(name, sum string, size int64) pull.Part {
	return pull.New("", "https://huggingface.co/csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/resolve/1b9656b62082e659d631466eedad15e7fa75b2e0/"+name, sum, size, name, nil)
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
		vad,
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

var vad = pull.New("Lo que distingue la voz", models+"asr-models/silero_vad.onnx", "9e2449e1087496d8d4caba907f23e0bd3f78d91fa552479bb9c23ac09cbb1fd6", 643854, "silero_vad.onnx", nil)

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
