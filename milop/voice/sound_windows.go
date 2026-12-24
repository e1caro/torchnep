package voice

import (
	"context"
	"errors"
	"fmt"
	"runtime"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

// On Windows the sound goes through winmm, which every version has.

var (
	winmm           = windows.NewLazySystemDLL("winmm.dll")
	inDevices       = winmm.NewProc("waveInGetNumDevs")
	inCaps          = winmm.NewProc("waveInGetDevCapsW")
	inOpen          = winmm.NewProc("waveInOpen")
	inPrepare       = winmm.NewProc("waveInPrepareHeader")
	inUnprepare     = winmm.NewProc("waveInUnprepareHeader")
	inAdd           = winmm.NewProc("waveInAddBuffer")
	inStart         = winmm.NewProc("waveInStart")
	inReset         = winmm.NewProc("waveInReset")
	inClose         = winmm.NewProc("waveInClose")
	outOpen         = winmm.NewProc("waveOutOpen")
	outPrepare      = winmm.NewProc("waveOutPrepareHeader")
	outUnprepare    = winmm.NewProc("waveOutUnprepareHeader")
	outWrite        = winmm.NewProc("waveOutWrite")
	outReset        = winmm.NewProc("waveOutReset")
	outClose        = winmm.NewProc("waveOutClose")
	callbackByEvent = uintptr(0x50000)
)

const done = 1 // WHDR_DONE

type waveFormat struct {
	tag, channels     uint16
	rate, bytesPerSec uint32
	align, bits, size uint16
}

type waveHeader struct {
	data          *byte
	length, taken uint32
	user          uintptr
	flags, loops  uint32
	next          *waveHeader
	reserved      uintptr
}

func format(rate int) *waveFormat {
	return &waveFormat{tag: 1, channels: 1, rate: uint32(rate), bytesPerSec: uint32(2 * rate), align: 2, bits: 16}
}

const headerSize = unsafe.Sizeof(waveHeader{})

func hasSound() bool { return true }

func microphones() [][2]string {
	n, _, _ := inDevices.Call()
	out := [][2]string{{"", "El que tenga puesto Windows"}}
	for i := range n {
		if name := micName(i); name != "" {
			out = append(out, [2]string{name, name})
		}
	}
	return out
}

func micName(i uintptr) string {
	var c struct {
		maker, product uint16
		version        uint32
		name           [32]uint16
		formats        uint32
		channels, _    uint16
	}
	if r, _, _ := inCaps.Call(i, uintptr(unsafe.Pointer(&c)), unsafe.Sizeof(c)); r != 0 {
		return ""
	}
	return windows.UTF16ToString(c.name[:])
}

func why(code uintptr) error {
	switch code {
	case 2, 6:
		return errors.New("no hay ninguno conectado")
	case 4:
		return errors.New("lo tiene ocupado otro programa")
	case 1:
		return errors.New("Windows no deja. Mira en Configuración, Privacidad y seguridad, Micrófono")
	}
	return fmt.Errorf("fallo %d de Windows", code)
}

func capture(ctx context.Context, name string, give func([]float32)) error {
	if fakeMic != "" {
		return fakeCapture(ctx, give)
	}
	device := uintptr(0xFFFFFFFF) // the one chosen in Windows
	if n, _, _ := inDevices.Call(); name != "" {
		for i := range n {
			if micName(i) == name {
				device = i
			}
		}
	}
	event, err := windows.CreateEvent(nil, 0, 0, nil)
	if err != nil {
		return err
	}
	defer func() { _ = windows.CloseHandle(event) }()
	var h uintptr
	f := format(rate)
	if r, _, _ := inOpen.Call(uintptr(unsafe.Pointer(&h)), device, uintptr(unsafe.Pointer(f)), uintptr(event), 0, callbackByEvent); r != 0 {
		return why(r)
	}
	var pin runtime.Pinner
	defer pin.Unpin()
	const many = 12
	heads := make([]waveHeader, many)
	pin.Pin(&heads[0])
	for i := range heads {
		b := make([]byte, 2*frame)
		pin.Pin(&b[0])
		heads[i] = waveHeader{data: &b[0], length: 2 * frame}
		p := uintptr(unsafe.Pointer(&heads[i]))
		_, _, _ = inPrepare.Call(h, p, headerSize)
		if r, _, _ := inAdd.Call(h, p, headerSize); r != 0 {
			_, _, _ = inReset.Call(h)
			_, _, _ = inClose.Call(h)
			return why(r)
		}
	}
	defer func() {
		_, _, _ = inReset.Call(h)
		for i := range heads {
			_, _, _ = inUnprepare.Call(h, uintptr(unsafe.Pointer(&heads[i])), headerSize)
		}
		_, _, _ = inClose.Call(h)
	}()
	if r, _, _ := inStart.Call(h); r != 0 {
		return why(r)
	}
	quiet := time.Now()
	for i := 0; ; {
		if ctx.Err() != nil {
			return nil
		}
		_, _ = windows.WaitForSingleObject(event, 200)
		for flags(&heads[i])&done != 0 {
			w := &heads[i]
			raw := make([]byte, w.taken)
			copy(raw, unsafe.Slice(w.data, w.length))
			if r, _, _ := inAdd.Call(h, uintptr(unsafe.Pointer(w)), headerSize); r != 0 {
				return why(r)
			}
			if len(raw) == 2*frame {
				give(floats(raw))
			}
			i = (i + 1) % many
			quiet = time.Now()
		}
		if time.Since(quiet) > 5*time.Second {
			return errors.New("ha dejado de dar sonido")
		}
	}
}

//go:noinline
func flags(w *waveHeader) uint32 { return w.flags } // Windows changes it: it is to be read each time

type waveOut struct {
	h     uintptr
	event windows.Handle
	left  []*waveHeader
	pin   runtime.Pinner
}

func play(rate int) (speaker, error) {
	if fakeSpeaker != "" {
		return fakePlay()
	}
	event, err := windows.CreateEvent(nil, 0, 0, nil)
	if err != nil {
		return nil, err
	}
	o := &waveOut{event: event}
	f := format(rate)
	if r, _, _ := outOpen.Call(uintptr(unsafe.Pointer(&o.h)), 0xFFFFFFFF, uintptr(unsafe.Pointer(f)), uintptr(event), 0, callbackByEvent); r != 0 {
		_ = windows.CloseHandle(event)
		if r == 2 || r == 6 {
			return nil, errors.New("no hay altavoces")
		}
		return nil, why(r)
	}
	return o, nil
}

func (o *waveOut) write(x []int16) error {
	if len(x) == 0 {
		return nil
	}
	w := &waveHeader{data: (*byte)(unsafe.Pointer(&x[0])), length: uint32(2 * len(x))}
	o.pin.Pin(&x[0])
	o.pin.Pin(w)
	o.left = append(o.left, w)
	_, _, _ = outPrepare.Call(o.h, uintptr(unsafe.Pointer(w)), headerSize)
	if r, _, _ := outWrite.Call(o.h, uintptr(unsafe.Pointer(w)), headerSize); r != 0 {
		return why(r)
	}
	return nil
}

func (o *waveOut) close(now bool) {
	if now {
		_, _, _ = outReset.Call(o.h)
	}
	for end := time.Now().Add(3 * time.Second); len(o.left) > 0 && time.Now().Before(end) && flags(o.left[len(o.left)-1])&done == 0; {
		_, _ = windows.WaitForSingleObject(o.event, 100)
	}
	_, _, _ = outReset.Call(o.h)
	for _, w := range o.left {
		_, _, _ = outUnprepare.Call(o.h, uintptr(unsafe.Pointer(w)), headerSize)
	}
	_, _, _ = outClose.Call(o.h)
	_ = windows.CloseHandle(o.event)
	o.pin.Unpin()
}
