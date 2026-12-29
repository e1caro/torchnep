"""Don Juan: wine velvet with sleeves of satin, silk stockings, covered buttons of gold silk down the front and on the breeches, cords on every edge, linen with lace, a short cape off one shoulder"""
import numpy as np, siglo17

E = {**siglo17.BASE, 'n': 'donjuan'}


def medias(C): return siglo17.medias(C, E)
def calzon(C): return siglo17.calzon(C, E)
def ropilla(C): return siglo17.ropilla(C, E)
def vueltas(C): return siglo17.vueltas(C, E)
def valona(C): return siglo17.valona(C, E)
def ferreruelo(C): return siglo17.ferreruelo(C, E)
def capa(C): return siglo17.capa(C, E)
def donjuan(C): return siglo17.persona(C, E, siglo17.medias, siglo17.calzon, siglo17.ropilla, siglo17.vueltas, siglo17.valona)


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
