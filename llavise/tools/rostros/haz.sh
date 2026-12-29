#!/bin/bash
# From shape to game: haz.sh name,name... [first step: pinta | relieve | vuelca | empaca]      two heads at a time (each takes some 3 GB), or A=3
cd "$(dirname "$0")"; F=${2:-pinta}; IFS=, read -ra N <<< "$1"
two() { local i A=${A:-2}; for ((i = 0; i < ${#N[@]}; i += A)); do for n in ${N[@]:i:A}; do python -B $1 $n & done; wait; done; }
case $F in pinta) two pintura.py;& relieve) two relieve.py;& vuelca) two vuelca.py;& empaca) node empaca.mjs $1;; esac 2>&1 | grep -vE "prune|Warn|q = dense"
