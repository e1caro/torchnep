package main

import (
	"context"
	"math"
	"os/exec"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/shirou/gopsutil/v4/cpu"
	"github.com/shirou/gopsutil/v4/disk"
	"github.com/shirou/gopsutil/v4/mem"

	"github.com/e1caro/torchnep/milop/core"
)

var (
	statMu sync.Mutex
	statAt time.Time
	stat   core.Doc
	noGPU  bool
)

// stats looks at the computer, at most every two seconds however many windows and phones are asking.
func stats() core.Doc {
	statMu.Lock()
	defer statMu.Unlock()
	if stat == nil || time.Since(statAt) > 2*time.Second {
		stat, statAt = measure(), time.Now()
	}
	d := core.Doc{}
	for k, v := range stat {
		d[k] = v
	}
	d["dark"] = isDark()
	return d
}

func measure() core.Doc {
	const mb = 1 << 20
	d := core.Doc{}
	wait := time.Duration(0) // since the last look
	if stat == nil {
		wait = 200 * time.Millisecond
	}
	if p, err := cpu.Percent(wait, false); err == nil && len(p) == 1 && !math.IsNaN(p[0]) {
		d["cpu"] = p[0]
	}
	if m, err := mem.VirtualMemory(); err == nil {
		d["memTotal"], d["memUsed"] = float64(m.Total/mb), float64((m.Total-m.Available)/mb)
	}
	if u, err := disk.Usage(home()); err == nil {
		d["diskTotal"], d["diskFree"] = float64(u.Total/mb), float64(u.Free/mb)
	}
	for k, v := range graphics() {
		d[k] = v
	}
	return d
}

// graphics asks NVIDIA's own tool, which comes with the driver. With several cards it speaks of the busiest one.
func graphics() core.Doc {
	if noGPU {
		return nil
	}
	ctx, stop := context.WithTimeout(context.Background(), 3*time.Second)
	defer stop()
	c := exec.CommandContext(ctx, "nvidia-smi", "--query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total", "--format=csv,noheader,nounits")
	quiet(c)
	out, err := c.Output()
	if err != nil {
		if _, lost := exec.LookPath("nvidia-smi"); lost != nil {
			noGPU = true
		}
		return nil
	}
	return readGPU(string(out))
}

func readGPU(out string) core.Doc {
	var top core.Doc
	n := 0
	for _, line := range strings.Split(strings.TrimSpace(out), "\n") {
		f := strings.Split(line, ",")
		if len(f) != 5 {
			continue
		}
		num := func(i int) float64 { v, _ := strconv.ParseFloat(strings.TrimSpace(f[i]), 64); return v }
		n++
		if top == nil || num(1) > top.Num("gpuUse") {
			top = core.Doc{"gpu": strings.TrimSpace(f[0]), "gpuUse": num(1), "gpuTemp": num(2), "vramUsed": num(3), "vramTotal": num(4)}
		}
	}
	if n > 1 {
		top["gpus"] = float64(n)
	}
	return top
}
