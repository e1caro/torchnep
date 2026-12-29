# blender -b --factory-startup -P prueba_huesos.py -- out.png : a look at the bones in clay
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from huesos import *
from escena import *
A = sys.argv[sys.argv.index('--') + 1:]
start(900, 1000, 48)
C = Frame(V(0, 1.34, 0)); P = Frame(V(0, .93, 0))
neck = V(0, 1.545, -.030)
M = [trunk(C, P, .003, neck), put(skull(.0022), V(0, 1.625, .045)),
     limb('leg', P(.106, -.044, .008), V(.10, .49, .03), V(.09, .085, 0), 1, (0, 0, 1), .003, to=(.1, 0, 1), down=(0, -1, 0)),
     limb('leg', P(-.106, -.044, .008), V(-.10, .49, .03), V(-.09, .085, 0), -1, (0, 0, 1), .003, to=(-.1, 0, 1), down=(0, -1, 0)),
     limb('arm', C(.182, .112, -.026), V(.25, 1.16, -.05), V(.28, .92, .05), 1, (0, 0, 1), .003, to=(.05, -1, .1), palm=(-1, 0, 0)),
     limb('arm', C(-.182, .112, -.026), V(-.34, 1.30, .05), V(-.42, 1.52, .15), -1, (0, 0, 1), .003, to=(-.1, 1, .2), palm=(0, 0, 1))]
bone = mat('hueso', (.62, .52, .36), .6)
for m in M:
    mesh('m', *m, bone)
world((.10, .12, .16), .8)
light('AREA', (-2, 3, 3), (0, 1.2, 0), 160, (1, .85, .65), 1)
light('AREA', (3, 2, -2), (0, 1.2, 0), 60, (.6, .7, 1), 1)
for i, (o, t, s) in enumerate((((-.5, 1.1, 4), (0, .92, 0), 1.9), ((2.5, 1.7, 3.2), (0, 1.38, 0), .85))):
    camera(o, t, ortho=s)
    render(f'{A[0]}_{i}.png')
