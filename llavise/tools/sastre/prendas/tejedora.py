"""Weaver woman of the silk and wool looms, about 1650: shirt of raw linen with sleeves gathered at the wrist, laced bodice and gathered skirt of madder-red wool, linen apron, short green wool shawl crossed on the chest. The headcloth is part of her head in the game"""
import siglo17, mujeres

E = dict(n='tejedora', lino=('lino', 'd2c8ac'), saya=('lana', '7a3b2e'), delantal=('lino', 'cdc3a6'), manton=('lana', '2f3a2a'), _manton=(.18, .23, .16), manga_bajo=.085)


def camisa(C): return mujeres.camisa(C, E)
def corpino(C): return mujeres.corpino(C, E)
def saya(C): return mujeres.saya(C, E)
def delantal(C): return mujeres.delantal(C, E)
def manton(C): return mujeres.manton(C, E, 'manton', ['tejedora_camisa', 'tejedora_corpino'], (.33, .27, .25, .30))


def tejedora(C):
    from remata import une
    return une('tejedora', [camisa(C), corpino(C)])


def falda(C):
    from remata import une
    return une('tejedora_falda', [saya(C)])


def mandil(C):
    from remata import une
    return une('tejedora_mandil', [delantal(C)])


def panuelo(C):
    from remata import une
    return une('tejedora_panuelo', [manton(C)])


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
