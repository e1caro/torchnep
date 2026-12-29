"""The papers of Monipodio's house, on one sheet of 3 x 2 cells of 448 x 624:  python papel.py <out folder> [preview.png]
  row 1: pages of newspaper 1, 2, 3     row 2: page 4, the print of the Virgin (a cheap woodcut), the notice of the house
All of it is written and drawn here. The pages come from every year there has been: the city below reads what the one above throws away."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter as G

out = sys.argv[1]
W, H, S = 448, 624, 3
w, h = W * S, H * S
R = np.random.default_rng(1605)
F = 'C:/Windows/Fonts/'
font = lambda n, s: ImageFont.truetype(F + n, int(s * S))


def noise(b, s, lo=1, shape=(h, w)):
    r = np.random.default_rng(s)
    f = np.hypot(np.fft.fftfreq(shape[0])[:, None] * shape[0], np.fft.rfftfreq(shape[1])[None] * shape[1])
    f[0, 0] = 1
    x = np.fft.irfft2(f ** (-b / 2) * (f >= lo) * np.exp(2j * np.pi * r.random(f.shape)), s=shape)
    return x / x.std()


def wrap(d, x, y, W_, text, f, lh, fill, just=True, maxy=1e9):
    """Text in a column, set flush on both sides; returns where the next line goes."""
    ws, line = text.split(), []
    while ws or line:
        if ws and (not line or d.textlength(' '.join(line + [ws[0]]), font=f) <= W_):
            line.append(ws.pop(0))
            continue
        if y + lh > maxy:
            return y
        if just and ws and len(line) > 1:
            gap, X = (W_ - sum(d.textlength(t, font=f) for t in line)) / (len(line) - 1), x
            for t in line:
                d.text((X, y), t, font=f, fill=fill)
                X += d.textlength(t, font=f) + gap
        else:
            d.text((x, y), ' '.join(line), font=f, fill=fill)
        y += lh
        line = []
    return y


def paper(im, base, s, stain=(150, 110, 60), k=.35):
    """Ink on old paper: it yellows from the edges and it was folded in four."""
    a = G(np.asarray(im.convert('L'), float) / 255, .8)
    n, o = noise(2.2, s, 2), np.zeros((h, w))
    xs, ys = np.arange(w)[None] + o, np.arange(h)[:, None] + o
    e = np.minimum.reduce([xs, w - xs, ys, h - ys]) / S
    p = np.array(base, float)[None, None] * (1 + .035 * n + .02 * noise(.8, s + 1, 20))[..., None]
    y = np.clip(.5 * np.exp(-e / 22) + .22 * noise(3, s + 2, 1) - .1, 0, 1)[..., None] * k
    p = p * (1 - y) + np.array(stain, float) * y
    fold = np.exp(-((xs - w / 2) / 2.5) ** 2) + np.exp(-((ys - h / 2) / 2.5) ** 2)
    p *= (1 - .16 * fold)[..., None]
    ink = (1 - a) * (.86 + .1 * noise(1.2, s + 3, 30)).clip(.45, 1)
    p = p * (1 - ink[..., None]) + np.array([34, 30, 30]) * ink[..., None]
    return Image.fromarray(np.clip(p, 0, 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)


LOREM = ['Según fuentes que estaban allí mismo sentadas, la cosa viene de antiguo y no tiene arreglo, pero tampoco prisa.',
         'Preguntado un vecino por lo ocurrido, contestó que él no había visto nada y que, además, era por la tarde.',
         'La autoridad ruega a quien lo encuentre que lo deje donde estaba, que ya se había hecho todo el mundo.',
         'Se dieron palmas. Luego se discutió por qué se habían dado. Se acordó dar otras.',
         'El acto terminó cuando se acabó el vino, que es como terminan aquí los actos.',
         'No hubo heridos. Hubo un ofendido, que se marchó a su casa y volvió porque se había dejado el sombrero.',
         'La lluvia respetó la salida, el recorrido y la entrada, y cayó entera sobre el señor que lo está escribiendo.',
         'Queda abierto el plazo. Nadie recuerda de qué.']


def page(name, date, heads, ads, face, pic=None):
    im = Image.new('L', (w, h), 255)
    d = ImageDraw.Draw(im)
    m, y, heads, ads = 20 * S, 14 * S, list(heads), list(ads)
    size = 30
    while d.textlength(name, font=font(face[0], size)) > w - 2 * m:
        size -= 1
    d.text((w / 2, y), name, font=font(face[0], size), fill=10, anchor='ma')
    y += 40 * S
    d.line((m, y, w - m, y), fill=20, width=2 * S)
    d.text((w / 2, y + 4 * S), date, font=font(face[1], 8), fill=30, anchor='ma')
    y += 18 * S
    d.line((m, y, w - m, y), fill=20, width=S)
    y += 8 * S
    t, s0 = heads.pop(0)
    y = wrap(d, m, y, w - 2 * m, t, font(face[0], s0), s0 * 1.12 * S, 8, just=False) + 8 * S
    cw = (w - 2 * m - 18 * S) / 3
    bf, cols = font(face[1], 6.6), [y, y, y]
    if pic is not None:
        pw = int(cw * 2 + 9 * S)
        q = pic((pw, int(pw * .62)))
        im.paste(q, (int(m), int(y)))
        d.rectangle((m, y, m + pw, y + q.size[1]), outline=20, width=S)
        cols[0] = cols[1] = y + q.size[1] + 6 * S
    for c in range(3):
        x, yy = m + c * (cw + 9 * S), cols[c]
        if c:
            d.line((x - 4.5 * S, yy, x - 4.5 * S, h - 24 * S), fill=120, width=1)
        while yy < h - 40 * S:
            if heads and R.random() < .75:
                t, s_ = heads.pop(0)
                yy = wrap(d, x, yy, cw, t, font(face[0], s_), s_ * 1.1 * S, 10, just=False, maxy=h - 24 * S) + 3 * S
            elif ads and R.random() < .6:
                y0 = yy
                yy = wrap(d, x + 5 * S, yy + 5 * S, cw - 10 * S, ads.pop(0), font(face[0], 9.5), 11 * S, 10, just=False, maxy=h - 26 * S) + 4 * S
                d.rectangle((x, y0, x + cw, yy), outline=20, width=S)
                yy += 6 * S
            for _ in range(R.integers(2, 4)):
                yy = wrap(d, x, yy, cw, LOREM[R.integers(len(LOREM))], bf, 7.7 * S, 45, maxy=h - 22 * S)
            yy += 5 * S
    return im


def puente(sz):
    """The bridge and the tower, as a photograph printed in dots."""
    a, b = sz
    X, Y = np.meshgrid(np.linspace(0, 1, a), np.linspace(0, 1, b))
    L = .78 - .3 * Y + .06 * noise(2.6, 5, 2, (b, a))
    L = np.where(Y > .66, .42 + .1 * np.sin(Y * 260 + 3 * np.sin(X * 14)), L)
    deck = (Y > .37) & (Y < .66) & (X > .02) & (X < .95)
    for i in range(3):
        deck &= ~((np.hypot((X - .22 - i * .28) / .125, (Y - .66) / .26) < 1) & (Y < .66))
    L = np.where(deck, .22, L)
    L = np.where((abs(X - .84) < .035) & (Y > .08) & (Y < .4), .15, L)
    L = np.where((abs(X - .84) < .018) & (Y > .02) & (Y < .1), .12, L)
    i, j = np.meshgrid(np.arange(a), np.arange(b))
    q = np.sin((i + j) * .62) * np.sin((i - j) * .62) * .5 + .5
    return Image.fromarray(((L > q * .9 + .05) * 255).astype(np.uint8))


GEO, TIM, PAL = ('georgiab.ttf', 'georgia.ttf'), ('timesbd.ttf', 'times.ttf'), ('palab.ttf', 'pala.ttf')
P1 = page('El Eco de Abajo', 'Triana, un martes  ·  Año de los que quedan  ·  Cinco céntimos o una historia',
          [('SIGUE SIN LLOVER HACIA ARRIBA', 27), ('El río no se pronuncia', 13), ('Se busca cerrajera con chaqueta', 12), ('Multan a un gato por estar', 12), ('Cartas al que las lea', 11)],
          ['SE ALQUILA casa de una difunta. Con encanto. Sin difunta.', 'PIPAS. Con sal. Sin sal. No fiamos.', 'SE AFILAN lenguas y tijeras'], GEO, puente)
P2 = page('LA VOZ DEL MUELLE', '14 de agosto  ·  Edición de la tarde  ·  La de la mañana no salió',
          [('Todo fregado', 58), ('El patio más limpio de Triana cumple otro año sin que nadie lo pise', 15), ('Un barco llega con cuatro siglos de retraso y pide perdón', 13), ('Crucigrama: hoy no', 12), ('Empate, como siempre que se acuerda uno', 11)],
          ['CLASES de latín a domicilio. El latín lo pone usted.', 'PERDIDO paraguas. Tiene valor.', 'SILLA de enea busca a la otra'], TIM)
P3 = page('El Porvenir de Ayer', 'Fundado en 1848, hundido varias veces  ·  Diez céntimos',
          [('LAS PUERTAS QUE FALTAN: SIETE HIPÓTESIS Y UN PRIMO', 25), ('El tiempo: el de siempre', 13), ('Aparece una llave. No se sabe de qué. Da igual, abre', 13), ('Ecos de sociedad: no los hubo', 11), ('Esquelas', 16)],
          ['SOMBREROS. También sin cabeza.', 'AMA de llaves con doce. Informes.', 'LOTERÍA. El de mañana, hoy.'], PAL)
P4 = page('EL CORREO DE LA ORILLA', 'Página cuatro de una sola  ·  Se agradece no doblar',
          [('Condenado a cadena perpetua un candado', 24), ('La señora del tercero dice que ella ya lo dijo', 13), ('Sube el pan. Baja el que lo trae', 13), ('Receta: gazpacho sin discutir', 12)],
          ['SE TRASPASA esquina. Buena sombra.', 'MONEDAS de cinco céntimos se guardan', 'DORMIR: tres reales la noche entera'], GEO, puente)

# ---- the print: light and shade of a dressed Virgin, then cut as lines
X, Y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1.393, 1.393, h))
L = np.ones((h, w))


def st(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


ov = lambda x, y, rx, ry: np.hypot((X - x) / rx, (Y - y) / ry)
ang, r0 = np.arctan2(X, -(Y + .1)), np.hypot(X / .82, (Y + .1) / 1.12)
rays = (np.sin(ang * 46) > .25 - .5 * (np.sin(ang * 23) > 0)) & (r0 > .80) & (r0 < 1.0 + .06 * np.sin(ang * 23))
L = np.where(rays, .12, L)
# mantle and skirt
t = np.clip((Y + .62) / 1.52, 0, 1)
mw = .13 + .47 * t ** .82 + .035 * np.sin(t * 3.1)
man = (abs(X) < mw) & (Y > -.62) & (Y < .90 + .05 * np.cos(X * 5))
u = X / np.maximum(mw, 1e-3)
fold = .5 + .5 * np.sin(u * 17 + 1.5 * np.sin(t * 5 + u * 3))
L = np.where(man, .20 + .42 * fold * (1 - abs(u) ** 3) + .12 * (u < 0), L)
wf = .055 + .20 * t
br = np.sin(X * 46) * np.sin(Y * 34 + 2 * np.sin(X * 23))
L = np.where((abs(X) < wf) & (Y > -.52) & (Y < .88), .86 - .5 * (br > .45) - .25 * (abs(X) / wf) ** 4, L)
L = np.where(man & ((abs(abs(X) - wf) < .012) | (abs(abs(X) - mw) < .02)), .05, L)
L = np.where(man & (abs(u) > .83) & (abs(u) < .95) & (np.sin(Y * 60) > 0), .85, L)
L = np.where((ov(0, -.70, .155, .20) < 1) & (Y < -.50), .30 + .3 * (np.sin(np.arctan2(X, Y + .7) * 14) > 0), L)


def cara(cx, cy, s, L):
    f = ov(cx, cy, .088 * s, .118 * s)
    L = np.where(f < 1, .97 - .42 * st(.55, 1, f) * (X > cx) - .18 * st(.7, 1, f), L)
    for e in (-1, 1):
        q = np.hypot(X - cx - e * .036 * s, Y - cy + .012 * s)
        L = np.where((abs(q - .021 * s) < .0052 * s) & (Y > cy - .008 * s), .02, L)      # lids down
        L = np.where((abs(q - .034 * s) < .004 * s) & (Y < cy - .026 * s), .1, L)
    for a, b, c, d_, v in ((.006, .022, .0035, .026, .15), (0, .066, .020, .0052, .05), (0, .080, .010, .003, .3)):
        L = np.where((abs(X - cx - a * s) < c * s) & (abs(Y - cy - b * s) < d_ * s), v, L)
    return L


L = cara(0, -.70, 1, L)
kid = (abs(X - .20) < .045 + .085 * np.clip((Y + .28) / .5, 0, 1)) & (Y > -.28) & (Y < .20)
L = np.where(kid, .80 - .5 * (np.sin(X * 60 + Y * 9) > .3), L)
L = np.where(ov(.20, .19, .14, .02) < 1, .05, L)
L = np.where(ov(.20, -.33, .082, .098) < 1, .35, L)
L = cara(.20, -.33, .72, L)
hand = ov(.055, -.02, .06, .026)
L = np.where(hand < 1, .95, L)
L = np.where(abs(hand - 1) < .1, .05, L)
for cx, cy, s in ((0, -.86, 1), (.20, -.425, .62)):      # crowns
    a_, yy = (X - cx) / (.15 * s), (cy - Y) / s
    cr = (abs(a_) < 1 + .25 * yy / .15) & (yy > 0) & (yy < .075 + .075 * np.abs(np.cos(a_ * np.pi * 1.5)) ** .7)
    L = np.where(cr, .92 - .8 * (np.hypot(np.mod(a_ * 2.5, 1) - .5, (yy - .035) / .06) < .22), L)
    L = np.where((abs(a_) < 1.02) & (abs(yy) < .012), .05, L)
    for k in range(-2, 3):
        L = np.where(ov(cx + k * .068 * s, cy - (.165 if k % 2 == 0 else .12) * s, .013 * s, .013 * s) < 1, .05, L)
# the moon under her feet, clouds, and a jar of lilies on each side
o1 = ov(0, .82, .52, .24)
lun = (o1 < 1) & (ov(0, .70, .50, .20) > 1) & (Y > .74)
L = np.where(lun, .82 - .4 * st(0, .5, X), L)
L = np.where(lun & (o1 > .95), .05, L)
for cx, cy, s in ((-.52, .98, 1.), (.52, .98, 1.), (-.2, 1.03, .8), (.2, 1.03, .8), (0, 1.0, .9)):
    c = ov(cx, cy, .20 * s, .10 * s)
    L = np.where(c < 1, .95 - .4 * st(.5, 1, c) * (Y > cy), L)
    L = np.where(abs(c - 1) < .05, .05, L)
for sx in (-1, 1):
    j = ov(sx * .70, .86, .09, .13)
    L = np.where(j < 1, .85 - .5 * st(-.2, 1, (X - sx * .70) / .09), L)
    L = np.where(abs(j - 1) < .07, .05, L)
    for k in range(3):
        bx, by = sx * .70 + (k - 1) * .10, .46 - .10 * (k == 1)
        stem = sx * .70 + (bx - sx * .70) * np.clip((.75 - Y) / .27, 0, 1)
        L = np.where((abs(X - stem) < .006) & (Y > by) & (Y < .75), .05, L)
        q = np.hypot(X - bx, Y - by) / (.055 * (1 + .45 * np.cos(np.arctan2(X - bx, Y - by) * 5)))
        L = np.where(q < 1, .97, L)
        L = np.where(abs(q - 1) < .13, .05, L)
cut = .5 + .5 * np.sin((Y + .16 * X + .012 * np.sin(X * 6)) * 175 + .5 * noise(2.6, 40, 2))
g = G(L, 1.2)
ed = np.abs(np.gradient(g, axis=0)) + np.abs(np.gradient(g, axis=1))
blk = (((cut > L * 1.12 - .06) | (ed > .09)) & (L < .955)) | (L < .13)
im = Image.fromarray(np.where(blk, 0, 255).astype(np.uint8))
d = ImageDraw.Draw(im)
for q, t_ in ((8, 5), (17, 2)):
    d.rectangle((q * S, q * S, w - q * S, h - q * S), outline=0, width=t_ * S)
for i in range(38):
    a = 12.5 * S + i * (w - 25 * S) / 37
    for b in (10.6 * S, h - 10.6 * S):
        d.ellipse((a - 1.6 * S, b - 1.6 * S, a + 1.6 * S, b + 1.6 * S), fill=255)
bx = (46 * S, h - 74 * S, w - 46 * S, h - 27 * S)
d.rectangle(bx, fill=255, outline=0, width=2 * S)
d.text((w / 2, bx[1] + 6 * S), 'N.ª S.ª DE LA ORILLA', font=font('palab.ttf', 21), fill=0, anchor='ma')
d.text((w / 2, bx[1] + 29 * S), 'rvega por los qve no entran', font=font('palai.ttf', 11), fill=0, anchor='ma')
a = np.asarray(im, float)
im = Image.fromarray(np.where((noise(1.6, 60, 12) > 1.9) & (a < 128), 215, a).astype(np.uint8))      # where the block did not take the ink
e = np.asarray(paper(im, (226, 205, 160), 70, (142, 92, 48), .55), float)
Yy, Xx = np.mgrid[0:H, 0:W]
half = .13 + .47 * np.clip((Yy / H * 2.786 - 1.393 + .62) / 1.52, 0, 1) ** .82
m1 = G(((abs((Xx - W / 2) / (W / 2)) < half) & (Yy > .28 * H) & (Yy < .82 * H)).astype(float), 5)
e = e * (np.roll(m1, 4, 1)[..., None] * .5 * (np.array([110, 140, 200.]) / 255 - 1) + 1)      # coloured by hand, in a hurry, a little off
Est = Image.fromarray(np.clip(e, 0, 255).astype(np.uint8))

# ---- the notice, written by hand
im = Image.new('L', (w, h), 255)
d = ImageDraw.Draw(im)
y = 60 * S
for t_, s in (('POR LA', 62), ('ORILLA', 72)):
    d.text((w / 2, y), t_, font=font('segoescb.ttf', s), fill=20, anchor='ma')
    y += (s + 22) * S
d.line((70 * S, y + 14 * S, w - 74 * S, y + 6 * S), fill=30, width=4 * S)
y += 40 * S
for t_ in ('Pisando los papeles.', 'Esto va por todos.', 'También por el que', 'lo ha mandado escribir.'):
    d.text((w / 2, y), t_, font=font('segoesc.ttf', 25), fill=40, anchor='ma')
    y += 40 * S
Av = paper(im, (222, 208, 176), 90, (150, 110, 60), .4)

A = Image.new('RGB', (W * 3, H * 2))
for i, p in enumerate([paper(P1, (222, 214, 190), 10), paper(P2, (228, 222, 204), 20), paper(P3, (208, 194, 158), 30), paper(P4, (224, 216, 194), 40), Est, Av]):
    A.paste(p, (i % 3 * W, i // 3 * H))
A.save(f'{out}/papel.webp', quality=80, method=6)
if len(sys.argv) > 2:
    A.save(sys.argv[2])
