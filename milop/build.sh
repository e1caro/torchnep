#!/bin/bash
# Builds the programs for the computers into dist/: Milop.exe (Windows) and milop (Linux). Needs Go, nothing else.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p dist
V=${VERSION:-dev}
FLAGS="-s -w -X github.com/e1caro/torchnep/milop/core.Version=$V"
# The version that Windows shows is only numbers.
[[ $V =~ ^[0-9]+(\.[0-9]+){1,3}$ ]] && N=$V || N=0.0
(cd desktop && GOFLAGS=-mod=mod go run github.com/tc-hib/go-winres@v0.3.3 make --in winres/winres.json --arch amd64 --file-version "$N" --product-version "$N")
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -buildvcs=false -tags desktop,production -ldflags "$FLAGS -H windowsgui" -o dist/Milop.exe ./desktop &
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -buildvcs=false -ldflags "$FLAGS" -o dist/milop-linux ./desktop &
wait %1 && wait %2
rm -f desktop/*.syso
ls -la dist
