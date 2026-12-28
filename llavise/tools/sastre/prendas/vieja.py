"""The old woman of the lamp, witness of King Pedro's night, 1350s: gown of brown-black wool cut straight and long, worn grey at the folds; over it a mountain of black wool: a long shawl to the hip and a shorter one on top, with a fringe. The headcloth is part of her head in the game"""
import siglo17, mujeres

E = dict(n='vieja', saya=('estameña', '2b2523'), manton=('punto', '2a2526'), panuelo=('punto', '3a3030'), _manton=(.045, .04, .042), _panuelo=(.07, .055, .055)); E['saya'] = ('lana', '2b2523')


def brial(C): return mujeres.brial(C, E)
def manton(C): return mujeres.manton(C, E, 'manton', ['vieja_brial'], (.60, .52, .46, .56), orden=2)
def panuelo(C): return mujeres.manton(C, E, 'panuelo', ['vieja_brial', 'vieja_manton'], (.40, .33, .30, .35), alza=.050, flecos=True, orden=3)


def vieja(C):
    from remata import une
    return une('vieja', [brial(C)])


def lana(C):
    from remata import une
    return une('vieja_manton', [manton(C)])


def encima(C):
    from remata import une
    return une('vieja_panuelo', [panuelo(C)])


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
