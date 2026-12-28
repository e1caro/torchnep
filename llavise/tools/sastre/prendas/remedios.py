"""La Remedios, widow since the fifties: black wool dress buttoned to the waist, small turned-down collar, long sleeves gathered into cuffs, skirt gathered to a waistband, to the middle of the calf; over it a wool shawl with fringe. Body type: remedios."""
import numpy as np; from patron import *; from bloques import *; from hace import pesos_falda

NEGRO = (.020, .019, .021)
DOBLE = dict(peso=.5, ku=1800, kv=2000, ks=300, b=(1.6e-4, 2.0e-4), mu=.4, g=.0022)   # wool, lining and wool


def vestido(C):
    G = Prenda('remedios_vestido'); y = 1.075; al = .032; W = C.talle(y) + .035; q = .26
    tronco(G, C, 'lana', bajo=y + al / 2, pecho=C.talle(1.21) + .13, cadera=W + .10, y_cintura=y, hombro=.112, caida=.030, holgura=.022, sisa=1.282)
    manga(G, C, 'lana', ancho=.44, boca=.30, facil=1.035, largo_=.605, puno=.236, alto=.052)
    cuello_bebe(G, C, DOBLE, ancho=.062, vuelo=.86)
    ab = falda(G, C, 'lana', y - al / 2, .335, W * 1.42, 2.20, lado=q)
    pretina(G, C, 'cuello', y, al, W, ['del_i.bajo', 'esp_i.bajo', 'esp_d.bajo', 'del_d.bajo'], ab, reparto=[q, .5 - q, .5 - q, q])
    G.meta = dict(capas=[], color=NEGRO, dobladillo=['bajo'] if 0 else [], propio0=True, tope0=.009, cae=200, etapas=[dict(h=.016), dict(h=.010), dict(h=.007)], clase='falda', orden=0, telas=[dict(tela='lana', color='16151a')], pesos=pesos_falda(y - .03, y - .16), suelto=suelta(y - al / 2, y - .22)); return G
