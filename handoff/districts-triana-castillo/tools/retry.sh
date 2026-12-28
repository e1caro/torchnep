#!/bin/bash
# retry.sh <log> cmd... : again when the browser was killed for memory
L=$1; shift; for i in 1 2 3 4 5; do "$@" > "$L" 2>&1; grep -q "Target crashed\|Target page\|ERR_\|Timeout" "$L" || break; echo "again" >> "$L.tries"; sleep 20; done; echo finished >> "$L"
