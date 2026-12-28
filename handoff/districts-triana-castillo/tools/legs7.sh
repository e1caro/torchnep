cd /tmp/claude-0/s/125024575263/scratchpad; DUMP=map/triana/dump.json node --import ./map/triana/hook.mjs map/triana/sim.mjs ${1:-triana} x ${2:-start} 2>&1 | cut -c1-4000
