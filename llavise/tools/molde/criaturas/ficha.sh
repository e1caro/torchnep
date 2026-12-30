# bash ficha.sh NAME ch:beat "az:up:dist:height[:fov],…" "h1,h2 for the four distances" step     sheets of a creature: antes|low|high|lejos|hoja      antes: the old one on low (antes/NAME_low_*); hoja: before and after together
N=$1 S=$2 V=$3 H=$4; G=$([ "$5" = high ] && echo 7 || echo 3); export W=${W:-720} HH=1; T="timeout 170 bash ../../turno.sh $G node escena.mjs $S $N"
case $5 in
 antes) QS='&criaturas=0' $T antes/${N}_low low "$V";;
 low|high) rm -f v_f_${N}_$5_*; $T v_f_${N}_$5 $5 "$V";;
 lejos) rm -f v_l_${N}_*; L=""; for d in 3 5 8 14; do for a in 0 90 180 270; do L="$L,$a:4:$d:$H:32"; done; done; NEAR=${NEAR:-0} $T v_l_${N} low "${L#,}"; /c/Users/javic/Apps/llavise-taller/pixal/py/Scripts/python.exe hoja.py despues/${N}_distancias_low.jpg 8 320 $(for i in $(seq 0 15); do echo v_l_${N}_$i.png; done);;
 hoja) n=$(ls antes/${N}_high_*.png | wc -l); F=""; for p in antes/${N}_high v_f_${N}_high antes/${N}_low v_f_${N}_low; do for i in $(seq 0 $((n-1))); do F="$F ${p}_$i.png"; done; done; /c/Users/javic/Apps/llavise-taller/pixal/py/Scripts/python.exe hoja.py despues/${N}_antes_despues.jpg $n 480 $F;;
esac
