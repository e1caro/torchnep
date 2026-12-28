#!/bin/bash
# mem.sh <quality>: open the game's title screen at that quality and report the browser's memory once it is ready
cd /tmp/claude-0/s/125024575263/scratchpad/tools; export NODE_PATH=$(npm root -g)
( timeout 200 node probe.mjs "http://localhost:8801/?q=$1" 45000 "({ready: !!window.__ready})" > /tmp/claude-0/s/125024575263/scratchpad/mem_$1.log 2>&1 & )
best=0; for i in $(seq 1 60); do sleep 3; r=$(ps -eo rss,args | grep -i "chrom" | grep -v grep | awk '{s+=$1} END {print int(s/1024)}'); [ "${r:-0}" -gt "$best" ] && best=$r; pgrep -f "probe.mjs" >/dev/null || break; last=$r; done
echo "$1 peak=${best}MB last=${last}MB"
