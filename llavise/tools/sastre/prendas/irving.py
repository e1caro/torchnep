"""Washington Irving in Seville, 1828 and 1829: dark blue frock coat with the waist seam that had just come in, full skirt above the knee, long tight sleeves puffed at the shoulder, one-piece curved collar of dark velvet, two rows of gilt buttons; white shirt with a high neckcloth wound twice; long straight trousers of grey wool"""
import siglo17, siglo19

E = dict(n='irving', tapado=.99, pano=('pano', '1c2440'), cuello=('terciopelo', '474b66'), boton=('saten', 'b8913f'), pant=('sarga', '4a4a50'), lino=('lino', 'efe9da'), pierna=.018, escote=1.335, faldon=.50, aparte=.015, corte=dict(pico=1.075, lado=1.095, atras=1.100, hombro=.192, axila=1.300))


def pantalon(C): return siglo19.pantalon(C, E)
def pechera(C): return siglo19.pechera(C, E)
def levita(C): return siglo19.levita(C, E)
def solapas(C): return siglo19.solapas(C, E)


def irving(C):
    from remata import une
    return une('irving', [pantalon(C), pechera(C)])


def abrigo(C):
    from remata import une
    return une('irving_abrigo', [levita(C), solapas(C)], manda=0)


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
