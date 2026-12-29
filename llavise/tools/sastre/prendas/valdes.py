"""Valdes Leal, painter: black wool that has seen the workshop, golilla gone yellow, cape to the knee"""
import numpy as np, siglo17

E = {**siglo17.BASE, 'n': 'valdes', 'pano': ('lana', '211d1d'), 'manga': ('lana', '1d1a1b'), 'boton': ('cuero', '2c2624'), 'media': ('punto', '2a2523'), 'lino': ('lino', 'd8d0bc'), 'capa': ('lana', '1b1819'), 'rico': False, 'encaje': False, 'botones': 12, 'r_boton': .0072, 'lado': 0,
     'falda': 1.06, 'vuelo': .95, 'valona': .080, 'vuelta': .040, 'capa_de': .46, 'capa_a': 2 * np.pi - .46, 'capa_l': .98, 'capa_corte': 3.6, 'tela_capa': 'capa_pano'}


def medias(C): return siglo17.medias(C, E)
def calzon(C): return siglo17.calzon(C, E)
def ropilla(C): return siglo17.ropilla(C, E)
def vueltas(C): return siglo17.vueltas(C, E)
def golilla(C): return siglo17.golilla(C, E)
def ferreruelo(C): return siglo17.ferreruelo(C, E)
def capa(C): return siglo17.capa(C, E)
def valdes(C): return siglo17.persona(C, E, siglo17.medias, siglo17.calzon, siglo17.ropilla, siglo17.vueltas, siglo17.golilla)


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
