package llama

import (
	"os"
	"path"
	"path/filepath"
	"runtime"
	"strings"

	"github.com/e1caro/torchnep/milop/pull"
)

// The version of llama.cpp (MIT). On the computers it is the one its authors publish, with Vulkan: it uses the graphics
// card of any brand, and the processor when there is none. The phone carries its own, built by android.sh.
const version = "b13683"

func motor() pull.Part {
	const at = "https://github.com/ggml-org/llama.cpp/releases/download/" + version + "/llama-" + version + "-bin-"
	take := func(n string) string {
		b := path.Base(n)
		switch {
		case b == "llama-server" || b == "llama-server.exe" || b == "libllama-server-impl.so" || b == "llama-server-impl.dll" || strings.HasPrefix(b, "LICENSE"):
			return b
		case strings.Contains(b, "-impl.") || strings.Contains(b, "ggml-rpc"):
			return ""
		case strings.HasSuffix(b, ".dll") || strings.Contains(b, ".so"):
			return b
		}
		return ""
	}
	if runtime.GOOS == "windows" {
		return pull.New("El motor de la IA", at+"win-vulkan-x64.zip", "1ead5466700663b7229ec90b5634e68352a88eb206726462352778610ce95f3a", 31161518, "motor-"+version, take)
	}
	return pull.New("El motor de la IA", at+"ubuntu-vulkan-x64.tar.gz", "73d78f3a5e5808b915a7e66f33e19a928196e54f0a74067049f5a9d4e27aaacc", 29504928, "motor-"+version, take)
}

// Kind is a size of the model to choose from. All of them are Qwen3.5 (Apache 2.0), made smaller by Unsloth.
type Kind struct {
	ID, Name, Why string
	Card, Memory  float64 // from how much memory it runs well, in GB: of the graphics card, or else of the device
	brain, eyes   pull.Part
}

func gguf(repo, commit, file string) string {
	return "https://huggingface.co/unsloth/" + repo + "/resolve/" + commit + "/" + file
}

// Kinds go from the best to the lightest.
var Kinds = []Kind{
	{"grande", "Qwen3.5 9B", "La que mejor entiende y escribe. Para una tarjeta gráfica de 8 GB o más.", 7.5, 40,
		pull.New("La IA", gguf("Qwen3.5-9B-GGUF", "3885219b6810b007914f3a7950a8d1b469d598a5", "Qwen3.5-9B-Q4_K_M.gguf"), "03b74727a860a56338e042c4420bb3f04b2fec5734175f4cb9fa853daf52b7e8", 5680522464, "grande.gguf", nil),
		pull.New("Su vista", gguf("Qwen3.5-9B-GGUF", "3885219b6810b007914f3a7950a8d1b469d598a5", "mmproj-F16.gguf"), "f70dc3509053962b0d0d3ee8a7eacebf5d60aa560cad78254ae8698516ae029f", 918166080, "grande-vista.gguf", nil)},
	{"media", "Qwen3.5 4B", "Buena y rápida. Para una tarjeta gráfica de 4 GB, o un ordenador con 16 GB de memoria.", 3.6, 11.5,
		pull.New("La IA", gguf("Qwen3.5-4B-GGUF", "e87f176479d0855a907a41277aca2f8ee7a09523", "Qwen3.5-4B-Q4_K_M.gguf"), "00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4", 2740937888, "media.gguf", nil),
		pull.New("Su vista", gguf("Qwen3.5-4B-GGUF", "e87f176479d0855a907a41277aca2f8ee7a09523", "mmproj-F16.gguf"), "cd88edcf8d031894960bb0c9c5b9b7e1fea6ebee02b9f7ce925a00d12891f864", 672423616, "media-vista.gguf", nil)},
	{"ligera", "Qwen3.5 2B", "Para móviles y ordenadores sencillos. Entiende lo que pides, pero se equivoca más.", 1.8, 5.2,
		pull.New("La IA", gguf("Qwen3.5-2B-GGUF", "f6d5376be1edb4d416d56da11e5397a961aca8ae", "Qwen3.5-2B-Q4_K_M.gguf"), "aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223", 1280835840, "ligera.gguf", nil),
		pull.New("Su vista", gguf("Qwen3.5-2B-GGUF", "f6d5376be1edb4d416d56da11e5397a961aca8ae", "mmproj-F16.gguf"), "7035e9cb8d7c6a9681d07eef9a364783e86ea4cd73faab2eabb4f43a101830c7", 668227264, "ligera-vista.gguf", nil)},
}

// tiny is only for the tests that download a model for real.
var tiny = Kind{"prueba", "Qwen3.5 0.8B", "Solo para las pruebas.", 0, 0,
	pull.New("La IA", gguf("Qwen3.5-0.8B-GGUF", "6ab461498e2023f6e3c1baea90a8f0fe38ab64d0", "Qwen3.5-0.8B-Q4_K_M.gguf"), "bd258782e35f7f458f8aced1adc053e6e92e89bc735ba3be89d38a06121dc517", 532517120, "prueba.gguf", nil),
	pull.New("Su vista", gguf("Qwen3.5-0.8B-GGUF", "6ab461498e2023f6e3c1baea90a8f0fe38ab64d0", "mmproj-F16.gguf"), "56e4c6cfe73b0c82e3e82bc518d7591997e61d81f723fc41a586f4fa69ea2453", 204987232, "prueba-vista.gguf", nil)}

func kindOf(id string) *Kind {
	for i := range Kinds {
		if Kinds[i].ID == id {
			return &Kinds[i]
		}
	}
	if id == tiny.ID && os.Getenv("MILOP_PRUEBA_IA") != "" {
		return &tiny
	}
	return nil
}

// Suits is the best that runs well here, "" if none does. card and memory in bytes.
func Suits(card, memory float64) string {
	for _, k := range Kinds {
		if card >= k.Card*(1<<30) || memory >= k.Memory*(1<<30) {
			return k.ID
		}
	}
	return ""
}

// suits is the same for this device. A phone has no card of its own, and with the bigger ones it takes too long to answer.
func (e *Engine) suits() string {
	best := Suits(e.opt.Card, e.opt.Memory)
	if e.opt.Phone && best != "" {
		return "ligera"
	}
	return best
}

func (e *Engine) parts(k *Kind, eyes bool) []pull.Part {
	var l []pull.Part
	if e.opt.Program == "" {
		l = append(l, motor())
	}
	l = append(l, k.brain)
	if eyes {
		l = append(l, k.eyes)
	}
	return l
}

// missing is what has to come yet, and how much; begun: some of it has come already.
func (e *Engine) missing(k *Kind, eyes bool) (l []pull.Part, size int64, begun bool) {
	for _, p := range e.parts(k, eyes) {
		if !p.Have(e.opt.Dir) {
			l = append(l, p)
			size += p.Left(e.opt.Dir)
			begun = begun || p.Begun(e.opt.Dir)
		}
	}
	return l, size, begun
}

func (e *Engine) program() string {
	if e.opt.Program != "" {
		return e.opt.Program
	}
	name := "llama-server"
	if runtime.GOOS == "windows" {
		name += ".exe"
	}
	return filepath.Join(e.opt.Dir, motor().To, name)
}
