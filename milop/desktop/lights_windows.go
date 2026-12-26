package main

import (
	"errors"
	"fmt"
	"strings"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

var (
	hid        = windows.NewLazySystemDLL("hid.dll")
	hidDevices = windows.GUID{Data1: 0x4d1e55b2, Data2: 0xf16f, Data3: 0x11cf, Data4: [8]byte{0x88, 0xcb, 0x00, 0x11, 0x11, 0x00, 0x00, 0x30}} // GUID_DEVINTERFACE_HID
)

// lights are the devices with lights that this computer has and that Milop knows how to speak to.
func lights() []found {
	paths, err := windows.CM_Get_Device_Interface_List("", &hidDevices, windows.CM_GET_DEVICE_INTERFACE_LIST_PRESENT)
	if err != nil {
		report(fmt.Errorf("the devices: %w", err))
		return nil
	}
	var out []found
	for _, l := range allowed() {
		id := fmt.Sprintf("vid_%04x&pid_%04x", l.vid, l.pid)
		for _, path := range paths {
			if strings.Contains(strings.ToLower(path), id) && l.isFace(path) {
				out = append(out, found{l, func() (port, error) { return openHID(path, windows.GENERIC_READ|windows.GENERIC_WRITE) }})
				break
			}
		}
	}
	return out
}

// isFace tells the part of a device that is about its lights from the others it shows.
func (l lamp) isFace(path string) bool {
	p, err := openHID(path, 0)
	if err != nil {
		return false
	}
	defer p.close()
	var data uintptr
	if r, _, _ := hid.NewProc("HidD_GetPreparsedData").Call(uintptr(p.h), uintptr(unsafe.Pointer(&data))); r == 0 {
		return false
	}
	defer func() { _, _, _ = hid.NewProc("HidD_FreePreparsedData").Call(data) }()
	var caps [64]uint16 // HIDP_CAPS: usage, page, and the sizes of the input, output and feature reports
	const good = 0x00110000
	if r, _, _ := hid.NewProc("HidP_GetCaps").Call(data, uintptr(unsafe.Pointer(&caps[0]))); r != good {
		return false
	}
	return caps[0] == l.usage && caps[1] == l.page && int(caps[3]) == l.out && int(caps[4]) == l.feat
}

type hidPort struct{ h windows.Handle }

func openHID(path string, access uint32) (*hidPort, error) {
	h, err := windows.CreateFile(text16(path), access, windows.FILE_SHARE_READ|windows.FILE_SHARE_WRITE, nil, windows.OPEN_EXISTING, windows.FILE_FLAG_OVERLAPPED, 0)
	if err != nil {
		return nil, err
	}
	return &hidPort{h}, nil
}

func (p *hidPort) close() { _ = windows.CloseHandle(p.h) }

// move writes or reads one report, and gives up when it takes too long.
func (p *hidPort) move(b []byte, wait time.Duration, do func(windows.Handle, []byte, *uint32, *windows.Overlapped) error) (int, error) {
	ev, err := windows.CreateEvent(nil, 1, 0, nil)
	if err != nil {
		return 0, err
	}
	defer func() { _ = windows.CloseHandle(ev) }()
	o, n := &windows.Overlapped{HEvent: ev}, uint32(0)
	if err := do(p.h, b, nil, o); err != nil && !errors.Is(err, windows.ERROR_IO_PENDING) {
		return 0, err
	}
	if r, _ := windows.WaitForSingleObject(ev, uint32(wait.Milliseconds())); r != windows.WAIT_OBJECT_0 {
		_ = windows.CancelIoEx(p.h, o)
		_ = windows.GetOverlappedResult(p.h, o, &n, true) // until then b is still Windows'
		return 0, errors.New("no answer")
	}
	err = windows.GetOverlappedResult(p.h, o, &n, false)
	return int(n), err
}

func (p *hidPort) write(b []byte) error {
	_, err := p.move(b, 2*time.Second, windows.WriteFile)
	return err
}

func (p *hidPort) read(wait time.Duration) ([]byte, error) {
	b := make([]byte, 65)
	n, err := p.move(b, wait, windows.ReadFile)
	return b[:n], err
}

func (p *hidPort) feature(id byte, size int) ([]byte, error) {
	b := make([]byte, size)
	b[0] = id
	if r, _, err := hid.NewProc("HidD_GetFeature").Call(uintptr(p.h), uintptr(unsafe.Pointer(&b[0])), uintptr(size)); byte(r) == 0 {
		return nil, err
	}
	return b, nil
}

func (p *hidPort) setFeature(b []byte) error {
	if r, _, err := hid.NewProc("HidD_SetFeature").Call(uintptr(p.h), uintptr(unsafe.Pointer(&b[0])), uintptr(len(b))); byte(r) == 0 {
		return err
	}
	return nil
}
