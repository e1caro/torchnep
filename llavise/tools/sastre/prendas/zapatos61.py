"""The shoes of a first communion of 1961: white leather gone yellow, a strap with a small plated buckle, and the white ribbed socks that the short trousers leave to be seen. The shapes are those of zapatos75.py, with a round toe and no tongue.
  python zapatos61.py <folder of drapes> <garment already made for the same body>      writes <folder>/nino_zapatos"""
import sys, inspect, numpy as np, zapatos as z, zapatos75 as q

z.L = .270; z.ancho = lambda x: np.interp(x, [0, .02, .06, .12, .22, .36, .50, .62, .72, .82, .89, .94, .975, .993, 1], [.004, .0145, .0240, .0305, .0335, .0325, .0360, .0430, .0460, .0455, .0410, .0335, .0230, .0125, .0045])


def partes(nv=0, lazo=''): return [p for p in q.partes(nv, lazo) if p[5] != 'tongue']


if __name__ == '__main__':
    z.partes, z.pesa = partes, q.pesa; exec(inspect.getsource(z.fichero).replace('por = {0: 0, 1: 1, 3: 2}', 'por = {0: 0, 1: 1, 3: 2, 4: 3}'), z.__dict__)
    z.fichero('nino_zapatos', sys.argv[1], '', [dict(tela='cuero', color='cdc4b0', relieve=.35, brillo=.42), dict(tela='canale', color='cfc7b4'), dict(tela='cuero', color='5a4430', relieve=.5), dict(tela='cuero', color='b9b6ad', relieve=.05, metal=.9, brillo=.32)], sys.argv[2])
