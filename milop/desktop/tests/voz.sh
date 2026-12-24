#!/bin/bash
# The voice, for real: voz.sh <program> <folder for what is downloaded> <buena|ligera>
t="$(dirname "$0")/voz.mjs"; l=$(mktemp -d)
node "$t" "$1" "$2" "$3" bajar || exit 1
node "$t" "$1" "$2" "$3" nombre > "$l/nombre" 2>&1 & a=$!
node "$t" "$1" "$2" "$3" boton > "$l/boton" 2>&1 & b=$!
wait $a; x=$?; wait $b; y=$?
cat "$l/nombre" "$l/boton"; rm -r "$l"
exit $((x + y))
