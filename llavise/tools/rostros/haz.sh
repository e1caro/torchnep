#!/bin/bash
# From shape to game: haz.sh name,name... [first step: pinta | relieve | vuelca | empaca]      two heads at a time (each takes some 3 GB), or A=3.  TURNO=<script>: each one first waits there for free memory
cd "$(dirname "$0")"; F=${2:-pinta}; IFS=, read -ra N <<< "$1"
S=0; [ -n "$TURNO" ] && S=12; one() { local r=75; while [ $r = 75 ]; do ${TURNO:+bash $TURNO 3} python -B $1 $2; r=$?; done; }
two() { local i A=${A:-2}; for ((i = 0; i < ${#N[@]}; i += A)); do for n in ${N[@]:i:A}; do one $1 $n & sleep $S; done; wait; done; }
case $F in pinta) two pintura.py;& relieve) two relieve.py;& vuelca) two vuelca.py;& empaca) node empaca.mjs $1;; esac 2>&1 | grep -vE "prune|Warn|q = dense"
case $F in pinta|relieve|vuelca|empaca) python -B tono.py ../../assets/people > /dev/null;; esac      # the tone of the hair, for the roots painted on the skin
