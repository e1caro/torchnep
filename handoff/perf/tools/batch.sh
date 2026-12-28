#!/bin/bash
# batch.sh <file with lines: ENV... | label | query | waitMs | png> : runs bd.mjs for each line inside ONE slot
cd /tmp/claude-0/s/125024575263/scratchpad/perf; export NODE_PATH=$(npm root -g)
while IFS='|' read -r envs label q wait png; do [ -z "$label" ] && continue; env $envs timeout 400 node bd.mjs "$label" "$q" "$wait" $png 2>&1; done < "$1"
