# bash bots.sh NAME "ch.. ch.." low|high     the automatic player over the chapters of a creature, one page at a time
export BASE=http://127.0.0.1:8811; cd /c/Users/javic/Apps/llavise-tools
for c in $2; do for q in $3; do
  for t in 1 2 3 4; do if [ $q = low ]; then r=$(TOUCH=1 timeout 420 bash turno.sh 3 node bot.mjs $c out/bots/$1 low 8 1 5 2>&1 | tail -1); else r=$(timeout 700 bash turno.sh 7 node bot.mjs $c out/bots/$1_h high 8 1 9 2>&1 | grep 'DONE\|FINISHED\|not started' | tail -1); fi; case "$r" in *"not started"*) sleep 60;; *) break;; esac; done
  echo "$q $r" | cut -c1-400
done; done; echo FIN
