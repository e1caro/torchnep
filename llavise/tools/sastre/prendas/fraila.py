"""The friar's habit on a woman's body: the same cloth and the same cut, laid on her"""
import siglo17, fraile
from madeja import a_mujer

E = {**fraile.E, 'n': 'fraila', 'pliegues': True, 'a': a_mujer, 'cuerda': 1.04, 'largo_capa': .235}


def habito(C): return fraile.habito(C, E)
def esclavina(C): return fraile.esclavina(C, E)
def capucha(C): return fraile.capucha(C, E)


def fraila(C):
    from remata import une
    return une('fraila', [habito(C)])


def capa(C):
    from remata import une
    return une('fraila_capa', [esclavina(C), capucha(C)], manda=0)


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
