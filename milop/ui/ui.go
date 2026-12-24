// Package ui is the interface: the same pages in the window of the computers and in the app of the phone.
package ui

import "embed"

//go:embed index.html app.css icon.png *.js fonts pdf
var FS embed.FS
