"""The people of Below, women: see gente.py"""
import sys, siglo17, gente
from madeja import a_mujer
E = dict(n='gentef', a=a_mujer, k=.962)
def _f(n): return lambda C: getattr(gente, n)(C, E)
sayo, capa, faldeta, listas, guardapolvo, casaca, manton, cuadros, florida, sago, picos, toquilla, saya, frac, chandal = (_f(n) for n in ('sayo', 'capa', 'faldeta', 'listas', 'guardapolvo', 'casaca', 'manton', 'cuadros', 'florida', 'sago', 'picos', 'toquilla', 'saya', 'frac', 'chandal'))
if __name__ == '__main__': siglo17.dibujo(globals(), *sys.argv[1:])
