"""Miguel Manara, brother of the Holy Charity: austere black, golilla, the long cape of a knight with the red cross of Calatrava on it and on the breast"""
import numpy as np, siglo17

E = {**siglo17.BASE, 'n': 'manara', 'pano': ('pano', '17161a'), 'manga': ('pano', '151418'), 'boton': ('saten', '1f1d22'), 'media': ('punto', '18171a'), 'lino': ('lino', 'ece7da'), 'capa': ('pano', '141317'), 'rico': False, 'encaje': False, 'botones': 15, 'r_boton': .0060, 'lado': 0, 'cruz': ('saten', 'a81822'),
     'vuelo': .85, 'valona': .088, 'vuelta': .034, 'capa_de': .52, 'capa_a': 2 * np.pi - .52, 'capa_l': 1.27, 'capa_corte': 3.9, 'tela_capa': 'capa_pano'}


def medias(C): return siglo17.medias(C, E)
def calzon(C): return siglo17.calzon(C, E)
def ropilla(C): return siglo17.ropilla(C, E)
def vueltas(C): return siglo17.vueltas(C, E)
def golilla(C): return siglo17.golilla(C, E)
def ferreruelo(C): return siglo17.ferreruelo(C, E)
def capa(C): return siglo17.capa(C, E)
def manara(C): return siglo17.persona(C, E, siglo17.medias, siglo17.calzon, siglo17.ropilla, siglo17.vueltas, siglo17.golilla)


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
