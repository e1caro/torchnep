# python arreglos_hojas.py dir out.jpg n cols width ch,ch  [t|s]   sheet of talk shots (t) or scripted (s), n at most from each chapter
import json,subprocess,sys
d,out,n,c,w,chs=sys.argv[1:7]; kind=sys.argv[7] if len(sys.argv)>7 else 't'; F=[]
for f in chs.split(','):
    T=[f'{d}/'+x['id']+'.jpg' for x in json.load(open(f'{d}/{f}.json')) if not x.get('none') and bool(x.get('talk'))==(kind=='t')]
    n_=int(n); F+=[T[int(i*len(T)/n_)] for i in range(n_)] if len(T)>n_ else T
subprocess.run(['python','arreglos_sheet.py',out,c,w,*F])
