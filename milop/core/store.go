package core

import (
	"bufio"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
)

// Everything Milop knows is a record in a collection ("tasks", "events", "msgs"...). A record is a set of fields and
// each field remembers when it was written, so two devices that changed different fields of the same record while
// apart both keep their change, and for the same field the later write wins.
//
// Collections whose name starts with "_" stay on this device; all others are shared with the paired devices.

type Field struct {
	V json.RawMessage `json:"v"`
	T string          `json:"t"`
}

type Record struct {
	Col string           `json:"c"`
	ID  string           `json:"i"`
	F   map[string]Field `json:"f"`
	idx uint64           // order of arrival on this device, what peers page through
}

const deletedField = "_del"

func (r *Record) deleted() bool {
	f, ok := r.F[deletedField]
	return ok && string(f.V) == "true"
}

func (r *Record) lastWrite() string {
	last := ""
	for _, f := range r.F {
		if f.T > last {
			last = f.T
		}
	}
	return last
}

func (r *Record) clone() Record {
	c := Record{Col: r.Col, ID: r.ID, F: make(map[string]Field, len(r.F)), idx: r.idx}
	for k, v := range r.F {
		c.F[k] = v
	}
	return c
}

// Doc is a record as the rest of the program and the interface see it.
type Doc map[string]any

func (d Doc) Str(k string) string {
	s, _ := d[k].(string)
	return s
}

func (d Doc) Num(k string) float64 {
	n, _ := d[k].(float64)
	return n
}

func (d Doc) Bool(k string) bool {
	b, _ := d[k].(bool)
	return b
}

func (d Doc) ID() string { return d.Str("id") }

func (r *Record) doc() Doc {
	d := Doc{"id": r.ID}
	for k, f := range r.F {
		if k == deletedField {
			continue
		}
		var v any
		if json.Unmarshal(f.V, &v) == nil && v != nil {
			d[k] = v
		}
	}
	return d
}

// Change is what a listener hears: Doc is nil when the record was deleted.
type Change struct {
	Col    string `json:"col"`
	ID     string `json:"id"`
	Doc    Doc    `json:"doc"`
	Remote bool   `json:"-"`
}

type Store struct {
	mu     sync.RWMutex
	cols   map[string]map[string]*Record
	idx    uint64
	Epoch  string
	clk    *clock
	path   string
	file   *os.File
	lines  int
	seal   *box
	lmu    sync.Mutex
	listen map[int]func([]Change)
	lnext  int
}

// OpenStore reads the data file in dir (encrypted with key) or starts an empty one.
func OpenStore(dir string, key []byte, device string) (*Store, error) {
	b, err := newBox(key)
	if err != nil {
		return nil, err
	}
	s := &Store{cols: map[string]map[string]*Record{}, clk: newClock(device), path: filepath.Join(dir, "milop.dat"), seal: b, listen: map[int]func([]Change){}}
	if err := s.load(); err != nil {
		return nil, err
	}
	if s.Epoch == "" {
		s.Epoch = NewID(12)
	}
	if err := s.compact(); err != nil {
		return nil, err
	}
	return s, nil
}

type headLine struct {
	Epoch string `json:"epoch"`
}

func (s *Store) load() error {
	f, err := os.Open(s.path)
	if errors.Is(err, os.ErrNotExist) {
		// A crash between the two renames of compact leaves only the finished new file.
		f, err = os.Open(s.path + ".new")
		if errors.Is(err, os.ErrNotExist) {
			return nil
		}
	}
	if err != nil {
		return err
	}
	defer f.Close()
	in := bufio.NewScanner(f)
	in.Buffer(make([]byte, 1<<20), 64<<20)
	n, bad := 0, 0
	for in.Scan() {
		n++
		plain, err := s.seal.openText(in.Text(), "disk")
		if err != nil {
			bad++
			continue
		}
		if s.Epoch == "" {
			var h headLine
			if json.Unmarshal(plain, &h) == nil && h.Epoch != "" {
				s.Epoch = h.Epoch
				continue
			}
		}
		var r Record
		if json.Unmarshal(plain, &r) != nil || r.Col == "" || r.ID == "" {
			bad++
			continue
		}
		s.idx++
		r.idx = s.idx
		s.col(r.Col)[r.ID] = &r
		s.clk.seen(r.lastWrite())
	}
	if err := in.Err(); err != nil {
		return err
	}
	// The last line may be cut short by a power cut. Nothing readable at all means a wrong key: never overwrite that.
	if n > 0 && bad == n {
		return fmt.Errorf("the data in %s cannot be read with this device's key", s.path)
	}
	return nil
}

func (s *Store) col(name string) map[string]*Record {
	c := s.cols[name]
	if c == nil {
		c = map[string]*Record{}
		s.cols[name] = c
	}
	return c
}

const keepDeleted = 120 * 24 * time.Hour

// compact writes the current records to a fresh file. Called with no other user of the store, or with mu held.
func (s *Store) compact() error {
	tmp := s.path + ".new"
	f, err := os.OpenFile(tmp, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	w := bufio.NewWriter(f)
	head, _ := json.Marshal(headLine{s.Epoch})
	fmt.Fprintln(w, s.seal.sealText(head, "disk"))
	all := s.sorted()
	old := time.Now().Add(-keepDeleted).UnixMilli()
	lines := 0
	for _, r := range all {
		if r.deleted() {
			if ms, _, ok := parseStamp(r.lastWrite()); ok && ms < old {
				delete(s.cols[r.Col], r.ID)
				continue
			}
		}
		text, err := json.Marshal(r)
		if err != nil {
			f.Close()
			return err
		}
		fmt.Fprintln(w, s.seal.sealText(text, "disk"))
		lines++
	}
	if err := w.Flush(); err != nil {
		f.Close()
		return err
	}
	if err := f.Sync(); err != nil {
		f.Close()
		return err
	}
	if err := f.Close(); err != nil {
		return err
	}
	if s.file != nil {
		s.file.Close()
		s.file = nil
	}
	if err := os.Rename(tmp, s.path); err != nil {
		return err
	}
	s.file, err = os.OpenFile(s.path, os.O_APPEND|os.O_WRONLY, 0o600)
	s.lines = lines
	return err
}

func (s *Store) sorted() []*Record {
	var all []*Record
	for _, c := range s.cols {
		for _, r := range c {
			all = append(all, r)
		}
	}
	sort.Slice(all, func(i, j int) bool { return all[i].idx < all[j].idx })
	return all
}

func (s *Store) Close() {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.file != nil {
		_ = s.file.Sync()
		_ = s.file.Close()
		s.file = nil
	}
}

func (s *Store) count() int {
	n := 0
	for _, c := range s.cols {
		n += len(c)
	}
	return n
}

// write appends records to the file. mu is held.
func (s *Store) write(recs []*Record) error {
	if s.file == nil {
		return errors.New("the store is closed")
	}
	var b strings.Builder
	for _, r := range recs {
		text, err := json.Marshal(r)
		if err != nil {
			return err
		}
		b.WriteString(s.seal.sealText(text, "disk"))
		b.WriteByte('\n')
	}
	if _, err := s.file.WriteString(b.String()); err != nil {
		return err
	}
	s.lines += len(recs)
	if s.lines > 4000 && s.lines > 4*s.count() {
		return s.compact()
	}
	return nil
}

// Put changes fields of a record, creating it if needed. A nil value clears the field. Fields that already hold
// the value are left alone, so writing the same thing twice is not a change.
func (s *Store) Put(col, id string, fields Doc) (Doc, error) {
	return s.put(col, id, fields, false)
}

func (s *Store) put(col, id string, fields Doc, del bool) (Doc, error) {
	if col == "" || id == "" {
		return nil, errors.New("a record needs a collection and an id")
	}
	s.mu.Lock()
	c := s.col(col)
	old := c[id]
	var r Record
	if old != nil {
		r = old.clone()
	} else {
		if del {
			s.mu.Unlock()
			return nil, nil
		}
		r = Record{Col: col, ID: id, F: map[string]Field{}}
	}
	stamp := s.clk.next()
	changed := false
	set := func(k string, raw []byte) {
		if have, ok := r.F[k]; ok && string(have.V) == string(raw) {
			return
		}
		r.F[k] = Field{V: raw, T: stamp}
		changed = true
	}
	for k, v := range fields {
		if k == "id" || k == deletedField {
			continue
		}
		raw, err := json.Marshal(v)
		if err != nil {
			s.mu.Unlock()
			return nil, err
		}
		if _, have := r.F[k]; !have && string(raw) == "null" {
			continue
		}
		set(k, raw)
	}
	if del {
		set(deletedField, []byte("true"))
	} else if r.deleted() {
		set(deletedField, []byte("false"))
	}
	if !changed && old != nil {
		s.mu.Unlock()
		return r.doc(), nil
	}
	s.idx++
	r.idx = s.idx
	c[id] = &r
	err := s.write([]*Record{&r})
	s.mu.Unlock()
	if err != nil {
		return nil, err
	}
	ch := Change{Col: col, ID: id}
	if !del {
		ch.Doc = r.doc()
	}
	s.tell([]Change{ch})
	return ch.Doc, nil
}

// Add creates a record with a new id.
func (s *Store) Add(col string, fields Doc) (Doc, error) { return s.Put(col, NewID(12), fields) }

func (s *Store) Delete(col, id string) error {
	_, err := s.put(col, id, nil, true)
	return err
}

func (s *Store) Get(col, id string) Doc {
	s.mu.RLock()
	defer s.mu.RUnlock()
	r := s.cols[col][id]
	if r == nil || r.deleted() {
		return nil
	}
	return r.doc()
}

// List answers the records of a collection that keep accepts (all of them when keep is nil).
func (s *Store) List(col string, keep func(Doc) bool) []Doc {
	s.mu.RLock()
	defer s.mu.RUnlock()
	var out []Doc
	for _, r := range s.cols[col] {
		if r.deleted() {
			continue
		}
		d := r.doc()
		if keep == nil || keep(d) {
			out = append(out, d)
		}
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ID() < out[j].ID() })
	return out
}

func (s *Store) Collections() []string {
	s.mu.RLock()
	defer s.mu.RUnlock()
	var out []string
	for name := range s.cols {
		out = append(out, name)
	}
	sort.Strings(out)
	return out
}

// Since answers shared records that arrived on this device after idx, at most limit of them, and the idx to go on from.
func (s *Store) Since(idx uint64, limit int) (recs []Record, next uint64, more bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	next = idx
	var all []*Record
	for name, c := range s.cols {
		if strings.HasPrefix(name, "_") {
			continue
		}
		for _, r := range c {
			if r.idx > idx {
				all = append(all, r)
			}
		}
	}
	sort.Slice(all, func(i, j int) bool { return all[i].idx < all[j].idx })
	for _, r := range all {
		if len(recs) == limit {
			return recs, next, true
		}
		recs = append(recs, r.clone())
		next = r.idx
	}
	return recs, next, false
}

// Merge takes in records from another device and answers how many of them brought something new.
func (s *Store) Merge(recs []Record) (int, error) {
	s.mu.Lock()
	var changed []*Record
	var out []Change
	for _, in := range recs {
		if in.Col == "" || in.ID == "" || strings.HasPrefix(in.Col, "_") {
			continue
		}
		c := s.col(in.Col)
		var r Record
		if have := c[in.ID]; have != nil {
			r = have.clone()
		} else {
			r = Record{Col: in.Col, ID: in.ID, F: map[string]Field{}}
		}
		news := false
		for k, f := range in.F {
			if _, _, ok := parseStamp(f.T); !ok || !json.Valid(f.V) {
				continue
			}
			if have, ok := r.F[k]; !ok || f.T > have.T {
				r.F[k] = f
				news = true
				s.clk.seen(f.T)
			}
		}
		if !news {
			continue
		}
		s.idx++
		r.idx = s.idx
		rec := r
		c[in.ID] = &rec
		changed = append(changed, &rec)
		ch := Change{Col: in.Col, ID: in.ID, Remote: true}
		if !rec.deleted() {
			ch.Doc = rec.doc()
		}
		out = append(out, ch)
	}
	var err error
	if len(changed) > 0 {
		err = s.write(changed)
	}
	s.mu.Unlock()
	if err != nil {
		return 0, err
	}
	s.tell(out)
	return len(changed), nil
}

// Forget drops records from this device only, without telling the others (old messages and mail).
func (s *Store) Forget(col string, drop func(Doc) bool) int {
	s.mu.Lock()
	defer s.mu.Unlock()
	n := 0
	for id, r := range s.cols[col] {
		if !r.deleted() && drop(r.doc()) {
			delete(s.cols[col], id)
			n++
		}
	}
	if n > 0 {
		_ = s.compact()
	}
	return n
}

// Listen calls fn after every change, in the order they were made. The answer stops it.
func (s *Store) Listen(fn func([]Change)) func() {
	s.lmu.Lock()
	defer s.lmu.Unlock()
	id := s.lnext
	s.lnext++
	s.listen[id] = fn
	return func() {
		s.lmu.Lock()
		defer s.lmu.Unlock()
		delete(s.listen, id)
	}
}

func (s *Store) tell(ch []Change) {
	if len(ch) == 0 {
		return
	}
	s.lmu.Lock()
	fns := make([]func([]Change), 0, len(s.listen))
	for i := 0; i < s.lnext; i++ {
		if fn, ok := s.listen[i]; ok {
			fns = append(fns, fn)
		}
	}
	s.lmu.Unlock()
	for _, fn := range fns {
		fn(ch)
	}
}
