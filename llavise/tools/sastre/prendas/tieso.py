"""El Tieso, of the 1880s and never replaced: tail coat gone green with age, worn open, with notched lapels; black waistcoat with a deep opening; shirt front; dark trousers. The collar cut from a cardboard box, the bow and the knocker are trimmings of the game"""
import siglo17, siglo19

E = dict(n='tieso', sobre='frac', pano=('pano', '26332b'), cuello=('pano', '202b25'), boton=('cuero', '1a1a17'), chaleco=('sarga', '201f22'), boton_ch=('cuero', '8f8878'), pant=('sarga', '2c2a2b'), lino=('lino', 'cfc6ad'), pierna=.020, aparte=.021, abierto=(.098, (.058, 1.17)), corte=dict(pico=1.035, lado=1.070, atras=1.090, hombro=.196, axila=1.300), faldon=.55, solapa=.078, muesca=.55, escote_chaleco=1.29, bot_chaleco=5, corbatin=.036, pechera=1.13)


def pantalon(C): return siglo19.pantalon(C, E)
def pechera(C): return siglo19.pechera(C, E)
def chaleco(C): return siglo19.chaleco(C, E)
def frac(C): return siglo19.frac(C, E)
def solapas(C): return siglo19.solapas(C, E)


def tieso(C):
    from remata import une
    return une('tieso', [pantalon(C), pechera(C), chaleco(C)])


def abrigo(C):
    from remata import une
    return une('tieso_abrigo', [frac(C), solapas(C)], manda=0)


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
