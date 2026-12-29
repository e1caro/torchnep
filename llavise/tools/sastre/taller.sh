#!/bin/bash
# The tailor's commands, in WSL, from whatever copy of the repository this file is in.
#   bash taller.sh drapea <m|f>         <file>.<garment> [mm between points, 7]     cuts, sews and lets it fall   -> $SALE/<garment>.npz
#   bash taller.sh hace   <m|f>         <file>.<garment> [picture size, 2048]       light mesh and pictures       -> $SALE/<garment>/
#   bash taller.sh mira   <garment> ...                                            did it go well? numbers
#   bash taller.sh instala                                                         the environment, once per PC
# m: Ortiz's bare body, f: Espe's; instead of m or f, another body: a name (jobs/sastre/cuerpos/c_<name>.npz) or a path to its .npz
# SALE: where drapes go; by default jobs/<name of this copy>/sale, so that two tailors do not write over each other.
A=$(cd "$(dirname "$0")" && pwd); V=~/llavise-taller/tela/.venv; J=/mnt/c/Users/javic/Apps/llavise-tools/jobs; C=$J/sastre/cuerpos; N=$(basename "$(cd "$A/../../.." && pwd)"); SALE=${SALE:-$J/${N#torchnep-llv-}/sale}; q=$1; shift; case $1 in m) b=ortiz;; f) b=espe;; *) b=$1;; esac; case $b in */*) B=$b;; *) B=$C/c_$b.npz;; esac; turno() { exec 9>/tmp/taller.turno; flock 9; }   # one tailor at a time on each card
P() { (cd "$A" && $V/bin/python "$@" 2>&1 | grep -v -E '^Warp|CUDA Toolkit|Devices:|"cpu"|"cuda:0"|Kernel cache|\.cache/warp|load on device'; exit ${PIPESTATUS[0]}); }
case $q in
  instala) uv venv --python 3.12 $V && uv pip install --python $V/bin/python warp-lang==1.20.1 numpy==2.6.0 scipy==1.18.1 pillow==13.0.0;;
  drapea) turno; mkdir -p $SALE; P drapea.py $B $2 $SALE ${3:-7};;
  hace) turno; P hace.py $B $2 $SALE $SALE ${3:-2048};;
  mira) for g in "$@"; do P mira.py $SALE/$g.npz; done;;
  *) sed -n 2,8p "$0";;
esac
