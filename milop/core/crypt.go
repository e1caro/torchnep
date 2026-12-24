package core

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/base64"
	"errors"

	"golang.org/x/crypto/scrypt"
)

// box seals and opens text with one 32-byte key (AES-256-GCM). The label says what the text is for, so something
// sealed for one purpose cannot be passed off as another.
type box struct{ aead cipher.AEAD }

func newBox(key []byte) (*box, error) {
	if len(key) != 32 {
		return nil, errors.New("a key is 32 bytes")
	}
	b, err := aes.NewCipher(key)
	if err != nil {
		return nil, err
	}
	g, err := cipher.NewGCM(b)
	if err != nil {
		return nil, err
	}
	return &box{g}, nil
}

func randomBytes(n int) []byte {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return b
}

func (b *box) seal(plain []byte, label string) []byte {
	nonce := randomBytes(b.aead.NonceSize())
	return b.aead.Seal(nonce, nonce, plain, []byte(label))
}

func (b *box) open(sealed []byte, label string) ([]byte, error) {
	n := b.aead.NonceSize()
	if len(sealed) < n {
		return nil, errors.New("too short")
	}
	return b.aead.Open(nil, sealed[:n], sealed[n:], []byte(label))
}

func (b *box) sealText(plain []byte, label string) string {
	return base64.RawStdEncoding.EncodeToString(b.seal(plain, label))
}

func (b *box) openText(text, label string) ([]byte, error) {
	raw, err := base64.RawStdEncoding.DecodeString(text)
	if err != nil {
		return nil, err
	}
	return b.open(raw, label)
}

// keyFromCode turns a pairing code into a key, slowly on purpose.
func keyFromCode(code string, salt []byte) ([]byte, error) {
	return scrypt.Key([]byte(code), salt, 1<<15, 8, 1, 32)
}
