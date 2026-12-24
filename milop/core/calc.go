package core

import (
	"errors"
	"math"
	"strconv"
)

type calc struct {
	s     string
	i     int
	depth int
}

func (p *calc) peek() byte {
	if p.i < len(p.s) {
		return p.s[p.i]
	}
	return 0
}

func (p *calc) sum() (float64, error) {
	a, err := p.product()
	for err == nil && (p.peek() == '+' || p.peek() == '-') {
		op := p.s[p.i]
		p.i++
		var b float64
		if b, err = p.product(); op == '+' {
			a += b
		} else {
			a -= b
		}
	}
	return a, err
}

func (p *calc) product() (float64, error) {
	a, err := p.power()
	for err == nil && (p.peek() == '*' || p.peek() == '/') {
		op := p.s[p.i]
		p.i++
		var b float64
		if b, err = p.power(); op == '*' {
			a *= b
		} else {
			a /= b
		}
	}
	return a, err
}

func (p *calc) power() (float64, error) {
	if p.peek() == '-' {
		p.i++
		a, err := p.power()
		return -a, err
	}
	a, err := p.value()
	if err == nil && p.peek() == '^' {
		p.i++
		var b float64
		b, err = p.power()
		a = math.Pow(a, b)
	}
	for err == nil && p.peek() == '%' {
		p.i++
		a /= 100
	}
	return a, err
}

func (p *calc) value() (float64, error) {
	if p.peek() == '(' {
		if p.depth++; p.depth > 50 {
			return 0, errors.New("demasiados paréntesis")
		}
		p.i++
		v, err := p.sum()
		if err != nil {
			return 0, err
		}
		if p.peek() != ')' {
			return 0, errors.New("falta un paréntesis")
		}
		p.i++
		return v, nil
	}
	from := p.i
	for c := p.peek(); c >= '0' && c <= '9' || c == '.'; c = p.peek() {
		p.i++
	}
	v, err := strconv.ParseFloat(p.s[from:p.i], 64)
	if err != nil {
		return 0, errors.New("no entiendo la operación")
	}
	return v, nil
}
