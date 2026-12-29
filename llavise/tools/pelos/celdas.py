# Where each lock is on the picture of strands, in eighths of its side: left, top, right, bottom. The root is above.
CELLS = dict(grueso=(0,0,1,8), ondas=(1,0,2,8), punta=(2,0,3,8), medio=(3,0,4,8), claro=(4,0,5,6), pelos=(5,0,6,6), vello=(4,6,6,8), trenza=(6,0,7,8), mata=(7,0,8,2), mata2=(7,2,8,4), corto=(7,4,8,6), raiz=(7,6,8,8))
# The same for the picture of heads of hair (haces.py).
HACES = dict(denso=(0,0,1,8), denso2=(1,0,2,8), mechon=(2,0,3,8), mechon2=(3,0,4,8), ralo=(4,0,5,8), punta=(5,0,6,8), sueltos=(6,0,7,4), sueltos2=(6,4,7,8), corto=(7,0,8,2), rapado=(7,2,8,4), casco=(7,4,8,8))
# And for curls (haces.py <out> <size> rizos). One eighth is some fifteen millimetres both ways.
RIZOS = dict(muelle=(0,0,1.5,8), muelle2=(1.5,0,3,8), onda=(3,0,4.5,8), espuma=(4.5,0,6,8), sueltos=(6,0,6.6,8), cinta=(6.6,0,7,8), anillo=(7,0,8,2), anillo2=(7,2,8,4), rizado=(7,4,8,8))      # cinta: a straight strand, to be wound in three dimensions; rizado: a coat of curls that goes on where it ends
