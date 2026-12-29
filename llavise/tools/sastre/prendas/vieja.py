"""The old woman of the lamp, witness of King Pedro's night, 1350s: gown of brown-black wool cut straight and long, worn grey at the folds; over it a mountain of black wool: a long shawl to the hip and a shorter one on top, with a fringe. The headcloth is part of her head in the game"""
import siglo17, mujeres
import numpy as np

E = dict(n='vieja', saya=('estameña', '2b2523'), manton=('punto', '322b2b'), panuelo=('punto', '4a3f3c'), tapa='vieja_manton', encima='vieja_panuelo', _manton=(.045, .04, .042), _panuelo=(.07, .055, .055)); E['saya'] = ('lana', '2b2523')


def brial(C):     # what the shawls always cover is left out; more is kept of the sleeves and near the edges, that fly
    G = mujeres.brial(C, E); G.meta['oculta'] = lambda k, X: np.maximum(mujeres.tapado(E, X, 'tapa', .10, .14), np.where(X[:, 1] > 1.36, mujeres.tapado(E, X, 'encima', .06, .14), -1.)); return G
def manton(C):     # under the other one it is cut away, and sewn to it
    G = mujeres.manton(C, E, 'manton', ['vieja_brial'], (.60, .52, .46, .56), orden=2); G.meta.update(cosido='vieja_panuelo', oculta=lambda k, X: mujeres.tapado(E, X, 'encima', .045, .18)); return G
def panuelo(C): return mujeres.manton(C, E, 'panuelo', ['vieja_brial', 'vieja_manton'], (.40, .33, .30, .35), alza=.050, flecos=True, orden=3)


def vieja(C):
    from remata import une
    return une('vieja', [brial(C)])


def lana(C):
    from remata import une
    return une('vieja_lana', [manton(C), panuelo(C)], manda=0, con=(1,))     # both on one set of knots, or they would swing through each other


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
