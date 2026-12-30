"""The people of Below, men: see gente.py"""
import sys, siglo17, gente
E = dict(n='gentem', a=None, k=1.)
def _f(n): return lambda C: getattr(gente, n)(C, E)
sayo, capa, faldeta, listas, guardapolvo, casaca = (_f(n) for n in ('sayo', 'capa', 'faldeta', 'listas', 'guardapolvo', 'casaca'))
if __name__ == '__main__': siglo17.dibujo(globals(), *sys.argv[1:])
