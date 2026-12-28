"""La Remedios, widow since the fifties: black wool dress buttoned to the waist, small turned-down collar, long sleeves gathered into cuffs, skirt gathered to a waistband, to the middle of the calf; over it a wool shawl with fringe. Body type: remedios."""
import numpy as np; from patron import *; from bloques import *

NEGRO = (.020, .019, .021)


def vestido(C):
    G = Prenda('remedios_vestido'); y = 1.075; al = .032; W = C.talle(y) + .035
    tronco(G, C, 'lana', bajo=y + al / 2, pecho=C.talle(1.21) + .13, cadera=W + .10, y_cintura=y, hombro=.112, caida=.030, holgura=.022, sisa=1.282)
    manga(G, C, 'lana', ancho=.415, boca=.30, largo_=.605, puno=.222, alto=.052)
    cuello_bebe(G, C, ancho=.058, vuelo=.80)
    falda(G, C, 'lana', y - al / 2, .335, W * 1.42, 2.15, 4)
    pretina(G, C, 'cuello', y, al, W, ['del_i.bajo', 'esp_i.bajo', 'esp_d.bajo', 'del_d.bajo'], [f'f{i}.alto' for i in range(4)])
    G.meta = dict(capas=[], color=NEGRO, dobladillo=[], clase='falda', orden=0); return G
