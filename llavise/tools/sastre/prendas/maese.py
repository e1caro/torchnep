"""Maese Perez, the old blind organist: a black suit many years old, gone brown, without a single trimming, one button missing; a small plain collar, wool stockings. No cape: it would get under his feet at the organ"""
import numpy as np, siglo17

E = {**siglo17.BASE, 'n': 'maese', 'con_capa': False, 'pano': ('lana', '25201e'), 'manga': ('lana', '211d1c'), 'boton': ('cuero', '15110f'), 'media': ('punto', '35302e'), 'lino': ('lino', 'd6cbb2'), 'rico': False, 'encaje': False, 'botones': 12, 'faltan': (8,), 'r_boton': .0075, 'lado': 0,
     'falda': 1.18, 'vuelo': .72, 'valona': .072, 'vuelta': .042, 'tela_ropa': 'gastado', 'tela_manga': 'gastado_m'}


def medias(C): return siglo17.medias(C, E)
def calzon(C): return siglo17.calzon(C, E)
def ropilla(C): return siglo17.ropilla(C, E)
def vueltas(C): return siglo17.vueltas(C, E)
def valona(C): return siglo17.valona(C, E)
def maese(C): return siglo17.persona(C, E, siglo17.medias, siglo17.calzon, siglo17.ropilla, siglo17.vueltas, siglo17.valona)


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
