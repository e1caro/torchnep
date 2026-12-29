"""The sereno, night watchman of Seville about 1890: long greatcoat of grey felt with a shoulder cape bound in a darker cloth, standing collar and turned cuffs of the same dark cloth, brass buttons, belt; dark blue wool trousers"""
import siglo19

E = dict(n='sereno', tapado=.84, muslo=(.098, .52, .66), pano=('pano', '6b6d70'), vivo=('pano', '4a4c50'), boton=('saten', 'b8913f'), pant=('sarga', '23283a'), pierna=.026, bajo=.335, vuelo_capa=4.5, largo_capa=.40)


def pantalon(C): return siglo19.pantalon(C, E)
def capote(C):
    G = siglo19.capote(C, E); f = []
    def oculta(k, X):     # what is always under the shoulder cape would only come through it
        if not f: from remata import bajo; f.append(bajo('sereno_esclavina', .20, cuello=(1.42, .025), junta=.035))
        return f[0](X)
    G.meta['oculta'] = oculta; return G
def esclavina(C): return siglo19.esclavina(C, E)


def une_(n, *p):
    from remata import une
    return une(n, list(p))


def sereno(C): return une_('sereno', pantalon(C))
def abrigo(C): return une_('sereno_abrigo', capote(C))
def capa(C): return une_('sereno_capa', esclavina(C))


if __name__ == '__main__': import sys, siglo17; siglo17.dibujo(globals(), *sys.argv[1:])
