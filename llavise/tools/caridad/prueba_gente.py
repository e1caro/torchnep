import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gente import *
A = sys.argv[sys.argv.index('--') + 1:]
N = sorted(json.load(open(HERE + '/figuras.json')))
start(210 * ((len(N) + 1) // 2), 900, 32)
world((.5, .55, .6), .8)
light('SUN', (-3, 5, 6), (0, 0, 0), 3, (1, .95, .9), .05)
for i, n in enumerate(N):
    h = (len(N) + 1) // 2
    person(n, ((i % h) * 1.0, 2.05 * (1 - i // h), 0), 15, robe=(.5, .42, .3), mantle=(.10, .12, .35))
camera(((len(N) + 1) // 2 / 2 - .5, 1.95, 10), ((len(N) + 1) // 2 / 2 - .5, 1.95, 0), ortho=1.0 * ((len(N) + 1) // 2))
render(A[0])
