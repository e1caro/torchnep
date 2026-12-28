"""Don Amolao, knife grinder, 1900: the black three-piece suit of a country reformer: waistcoat buttoned high (the scissors and razors hang from it), straight sack coat worn open over it, narrow trousers; shirt front. The celluloid collar, the bow, the spats and the hat are trimmings of the game"""
import siglo17, siglo19

E = dict(n='amolao', sobre='chaqueta', pano=('sarga', '1b1b1f'), cuello=('sarga', '1b1b1f'), boton=('cuero', '0f0f11'), chaleco=('sarga', '1e1d22'), pant=('sarga', '1c1c20'), lino=('lino', 'ded9cb'), pierna=.016, aparte=.021, corte=dict(pico=1.05, lado=1.08, atras=1.09), solapa=.066, muesca=.55, escote_chaleco=1.375, bot_chaleco=6, corbatin=.036, pechera=1.20)
E['cuello_de'] = siglo19.cuello_chaqueta(E, 1.27)


def pantalon(C): return siglo19.pantalon(C, E)
def pechera(C): return siglo19.pechera(C, E)
def chaleco(C): return siglo19.chaleco(C, E)
def chaqueta(C): return siglo19.chaqueta(C, E)
def solapas(C): return siglo19.solapas(C, {**E, 'escote': 1.3})


def amolao(C):
    from remata import une
    return une('amolao', [pantalon(C), pechera(C), chaleco(C)])


def abrigo(C):
    from remata import une
    return une('amolao_chaqueta', [chaqueta(C), solapas(C)], manda=0)


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
