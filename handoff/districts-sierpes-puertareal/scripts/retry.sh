#!/bin/bash
# retry.sh <dir> <query> <prefix> <views> : shots.mjs, again when the machine kills it
export NODE_PATH=$(npm root -g); cd /tmp/claude-0/s/125024575263/scratchpad/map/$1
for i in 1 2 3 4; do W=640 H=360 ../../tools/slot.sh node ../shots.mjs "$2" $3 $4 > $3.log 2>&1 && { echo "DONE" >> $3.log; exit 0; }; sleep 5; done; echo FAILED >> $3.log
