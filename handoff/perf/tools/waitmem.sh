#!/bin/bash
# waitmem.sh <batchfile> <outfile>: waits until the machine has 4.5 GB to spare, then runs the batch inside one slot
cd /tmp/claude-0/s/125024575263/scratchpad/perf
for i in $(seq 1 400); do a=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo); [ "$a" -gt 4500 ] && break; sleep 6; done
echo "start with $a MB available after $((i*6)) s" > "$2"; /tmp/claude-0/s/125024575263/scratchpad/tools/slot.sh ./batch.sh "$1" >> "$2" 2>&1
