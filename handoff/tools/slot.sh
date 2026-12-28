#!/bin/bash
# Runs a command while holding one of three browser slots, so the helpers do not all render at once: slot.sh node run.mjs ...
# It also waits while the machine has under 2.5 GB free: browsers are the first thing killed when memory runs out.
D=/tmp/claude-0/s/125024575263/scratchpad/tools/slots; mkdir -p "$D"
while true; do
  if [ "$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)" -gt 2500 ]; then
    for i in 1 2 3; do exec {fd}>"$D/$i.lock"; if flock -n "$fd"; then "$@"; exit $?; fi; exec {fd}>&-; done
  fi
  sleep 4
done
