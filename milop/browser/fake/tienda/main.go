// tienda serves the shop, the restaurant and the stand-in for the model, to try Milop from outside:
//
//	tienda [address of the sites] [address of the model]
package main

import (
	"log"
	"net/http"
	"os"

	"github.com/e1caro/torchnep/milop/browser/fake"
)

func main() {
	at, model := "127.0.0.1:48090", "127.0.0.1:11434"
	if len(os.Args) > 1 {
		at = os.Args[1]
	}
	if len(os.Args) > 2 {
		model = os.Args[2]
	}
	go func() { log.Fatal(http.ListenAndServe(model, fake.Model(func(s string) { log.Println(s) }))) }()
	log.Fatal(http.ListenAndServe(at, fake.New()))
}
