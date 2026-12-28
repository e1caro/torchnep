"""python junta.py <body.npz or -> <folder> <out.npz> garment[:part,part] ...   puts draped garments in one file for foto.py"""
import sys, numpy as np; from cuerpo import Cuerpo
c, d, out = sys.argv[1:4]; o = {}
if c != '-': C = Cuerpo(c, 'reposo'); o = dict(cuerpo_X=C.X, cuerpo_T=C.F, cuerpo_c=[.55, .42, .34], cuerpo_r=.55)
for n in sys.argv[4:]: q = np.load(f'{d}/{n}.npz'); o[n + '_X'] = q['X']; o[n + '_T'] = q['T']; o[n + '_c'] = q['color']
np.savez(out, **o)
