package core

import (
	"crypto/rand"
	"encoding/base32"
	"fmt"
	"strconv"
	"strings"
	"sync"
	"time"
)

// clock hands out hybrid logical timestamps: wall time in milliseconds, a counter, and the device that wrote.
// As strings they sort in the order the writes happened, on every device alike, so two devices that merge the
// same writes always end up with the same winner.
type clock struct {
	mu     sync.Mutex
	ms     int64
	n      int
	device string
	now    func() time.Time
}

func newClock(device string) *clock { return &clock{device: device, now: time.Now} }

func (c *clock) next() string {
	c.mu.Lock()
	defer c.mu.Unlock()
	ms := c.now().UnixMilli()
	if ms > c.ms {
		c.ms, c.n = ms, 0
	} else {
		c.n++
	}
	return fmt.Sprintf("%012x.%05x.%s", c.ms, c.n, c.device)
}

// seen moves the clock past a timestamp that came from elsewhere.
func (c *clock) seen(stamp string) {
	ms, n, ok := parseStamp(stamp)
	if !ok {
		return
	}
	c.mu.Lock()
	defer c.mu.Unlock()
	if ms > c.ms || (ms == c.ms && n > c.n) {
		c.ms, c.n = ms, n
	}
}

func parseStamp(s string) (ms int64, n int, ok bool) {
	p := strings.SplitN(s, ".", 3)
	if len(p) != 3 || len(p[0]) != 12 || len(p[1]) != 5 {
		return 0, 0, false
	}
	ms, err := strconv.ParseInt(p[0], 16, 64)
	if err != nil {
		return 0, 0, false
	}
	n64, err := strconv.ParseInt(p[1], 16, 32)
	return ms, int(n64), err == nil
}

var b32 = base32.NewEncoding("abcdefghjkmnpqrstuvwxyz234567890").WithPadding(base32.NoPadding)

// NewID makes a random id of n characters.
func NewID(n int) string {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return b32.EncodeToString(b)[:n]
}
