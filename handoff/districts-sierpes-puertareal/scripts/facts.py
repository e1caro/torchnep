import json,sys,math
m=json.load(open(sys.argv[1])); 
for r in m['floor']: print(len(r), [[round(a,1),round(b,1)] for a,b in r])
print(sum(1 for f in m['fronts'] if f[0]=='house'),[f for f in m['fronts'] if f[0]!='house'])
