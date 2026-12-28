"""Fabric scans -> small tiles for the game.   python telas.py <folder of scans> <assets/ropa/telas>
Each scan (Poly Haven, CC0, 2048 px over about 270 mm) is cut to a piece, its edges are blended so that it repeats, broad lumps are taken out so that the repeat does not show, and
it is packed in one picture: R, G = normal (OpenGL, x to the right, y up), B = height. Roughness is NOT tied to height in these scans (r2 0.00 to 0.11), so it goes apart: one number
where it hardly changes inside the cloth (spread under 0.05 seen at 0.5 mm per point, about what a pixel covers near the camera; finer than that it averages out), a grey picture
<name>_r.webp of 256 px where it does.
"""
import json, os, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
T = dict( # name in the game: scan, real width and height in mm, how much of it (mm)
    pano=('caban', 274, 274, 130), lana=('terlenka', 266, 266, 100), espiga=('poly_wool_herringbone', 270, 270, 130), lino=('rough_linen', 271, 271, 100), terciopelo=('velour_velvet', 284, 273, 120), saten=('crepe_satin', 263, 268, 80),
    vaquero=('denim_fabric_05', 270, 270, 90), sarga=('denim_fabric_04', 273, 273, 90), punto=('cotton_jersey', 264, 264, 80), canale=('jogging_melange', 273, 273, 90), cuero=('brown_leather', 400, 400, 200), lona=('stretch_poplin', 291, 281, 90), brocado=('floral_jacquard', 253, 384, None))


def lee(d, n, k):
    p = [f for f in os.listdir(f'{d}/{n}') if k.lower() in f.lower()]
    if not p: return None
    a = np.asarray(Image.open(f'{d}/{n}/{p[0]}')).astype(np.float32); return a / (65535. if a.max() > 256 else 255.)


def periodo(h, L, eje):
    """the length near L (px) at which the weave agrees best with itself, and how well (1 = repeats exactly; most of these cloths stay under 0.25, so the blend does the work)"""
    a = h - h.mean(); n = a.shape[eje]; F = np.fft.rfft(a, axis=eje); c = np.fft.irfft((np.abs(F) ** 2).mean(1 - eje), n); c /= c[0]; r = np.arange(int(L * .88), int(L * 1.12)); return int(r[c[r].argmax()]), float(c[r].max())


def repite(a, w, h, m):
    """w x h tile: the last m px of each side are blended with what comes before the other side"""
    y0, x0 = (a.shape[0] - h - m) // 2, (a.shape[1] - w - m) // 2; b = a[y0:y0 + h + m, x0:x0 + w + m].copy(); t = np.linspace(0, 1, m, endpoint=False); t = (t * t * (3 - 2 * t)).astype(np.float32); s = np.sqrt(t ** 2 + (1 - t) ** 2)
    mu = b.reshape(-1, b.shape[-1]).mean(0); z = (t / s)[None, :, None], ((1 - t) / s)[None, :, None]; c = b[:, :w].copy(); c[:, :m] = mu + (b[:, :m] - mu) * z[0] + (b[:, w:w + m] - mu) * z[1]; d = c[:h].copy(); d[:m] = mu + (c[:m] - mu) * z[0].transpose(1, 0, 2) + (c[h:h + m] - mu) * z[1].transpose(1, 0, 2); return d


def hazlo(src, out, px=512):
    J = {}
    for k, (n, mx, my, trozo) in T.items():
        N, R, H = lee(src, n, 'nor_gl'), lee(src, n, 'rough'), lee(src, n, 'disp'); g = lambda a: a if a.ndim == 2 else a[..., 0]; R, H = g(R), g(H); a_, b_ = min(N.shape[0], R.shape[0], H.shape[0]), min(N.shape[1], R.shape[1], H.shape[1]); N, R, H = N[:a_, :b_], R[:a_, :b_], H[:a_, :b_]; H = (H - H.mean()) / (4 * H.std() + 1e-6) + .5; S = np.dstack([N[..., 0], N[..., 1], np.clip(H, 0, 1), R]); W = S.shape[1]
        if trozo is None: w, h, m, c = W, S.shape[0], 0, (1, 1); D = S
        else: (w, cx), (h, cy) = periodo(H, trozo / mx * W, 1), periodo(H, trozo / my * S.shape[0], 0); m = 48; c = (cx, cy); D = repite(S, w, h, m)
        D = np.dstack([np.asarray(Image.fromarray(D[..., i]).resize((px, px), Image.LANCZOS)) for i in range(4)])
        if trozo: L = gaussian_filter(D[..., :3], (px / 14, px / 14, 0), mode='wrap'); D[..., :3] += L.reshape(-1, 3).mean(0) - L
        xy = D[..., :2] * 2 - 1; xy -= xy.reshape(-1, 2).mean(0); hh = np.clip(D[..., 2], 0, 1); ru = D[..., 3]; ve = np.asarray(Image.fromarray(ru).resize(tuple(max(8, int(round(z / 5e-4))) for z in (w / W * mx / 1000, h / S.shape[0] * my / 1000)), Image.BOX)).std(); I = np.clip(np.dstack([xy[..., 0] * .5 + .5, xy[..., 1] * .5 + .5, hh]), 0, 1); f = f'{out}/{k}.webp'; Image.fromarray((I * 255 + .5).astype(np.uint8)).save(f, quality=88, method=6, use_sharp_yuv=True)
        q = np.asarray(Image.open(f).convert('RGB')).astype(float) / 127.5 - 1; v = lambda z: np.dstack([z[..., 0], z[..., 1], np.sqrt(np.clip(1 - z[..., 0] ** 2 - z[..., 1] ** 2, 0, 1))]); e = np.degrees(np.arccos(np.clip((v(xy) * v(q)).sum(-1), -1, 1))); sz = os.path.getsize(f) / 1024
        J[k] = dict(mide=[round(w / W * mx / 1000, 4), round(h / S.shape[0] * my / 1000, 4)], rugosa=round(float(ru.mean()), 3), varia=round(float(ve), 3), mapa_r=bool(ve >= .05), de=n); r = f'{out}/{k}_r.webp'
        if J[k]['mapa_r']: Image.fromarray((np.clip(np.asarray(Image.fromarray(ru).resize((px // 2, px // 2), Image.BOX)), 0, 1) * 255 + .5).astype(np.uint8)).save(r, quality=80, method=6); sz += os.path.getsize(r) / 1024
        elif os.path.exists(r): os.remove(r)
        print(f"{k:11s} {n:24s} {J[k]['mide'][0] * 1000:5.0f} x {J[k]['mide'][1] * 1000:4.0f} mm  agrees {c[0]:.2f}/{c[1]:.2f}  slope {np.degrees(np.arctan(np.hypot(xy[..., 0], xy[..., 1]).mean())):4.1f} deg  packing error {np.median(e):.1f} deg  rough {ru.mean():.2f} +- {ve:.3f} {'picture' if J[k]['mapa_r'] else 'number'}  {sz:.0f} KB")
    guia(J, out); return J


USO = dict(pano='sotana y manteo de Ortiz', lana='lana fina, trajes', espiga='abrigos de espiga', lino='camisas y lienzo', terciopelo='terciopelo', saten='seda: faja de Ortiz, forros', vaquero='vaqueros', sarga='pantalón de trabajo de Espe', punto='camiseta de Espe', canale='puños y cintura de punto, calcetines', cuero='cuero', lona='chaqueta amarilla de Espe', brocado='brocado')
def guia(J, out):
    L = """# Telas

Baldosas de 512 px que se repiten, hechas con `tools/sastre/telas.py` a partir de escaneos de Poly Haven (CC0). Los números están también en `telas.json`.

- `<tela>.webp`: R, G = normal (OpenGL: x a la derecha, y hacia arriba, 128 = plano), B = altura (128 = media).
- `<tela>_r.webp`: rugosidad en gris, 256 px. Solo la tienen las telas en las que cambia de verdad (columna "mapa"). En las demás basta el número.
- La rugosidad no se puede sacar de la altura: en estos escaneos no van juntas (r2 de 0,00 a 0,11).
- Repetir según UV1, que está en metros sobre el patrón (x = trama, y = hilo): `uv = uv1 / mide`.
- Los canales son datos: leer sin sRGB (`NoColorSpace`), con mipmaps y anisotropía. No llevan color.
- La normal pierde algo al comprimir (mediana de 2 a 4 grados). De lejos la baldosa se aplana en los mipmaps: compensar subiendo la rugosidad.

"Varía" es la desviación de la rugosidad vista a 0,5 mm por punto.

| índice (vértice b × 16) | tela | mide (m) | rugosidad | varía | mapa | escaneo | para |
|---|---|---|---|---|---|---|---|
"""
    for i, (k, v) in enumerate(J.items()): v['i'] = i; L += f"| {i} | {k} | {v['mide'][0]:.3f} × {v['mide'][1]:.3f} | {v['rugosa']:.2f} | {v['varia']:.3f} | {'sí' if v['mapa_r'] else 'no'} | [{v['de']}](https://polyhaven.com/a/{v['de']}) | {USO[k]} |\n"
    L += """
Avisos: `pano` y `terciopelo` tienen poco relieve (3 grados de media); su aspecto depende sobre todo del brillo rasante (sheen). `canale` es un punto jaspeado: el canalé grueso va en la normal cocida de la prenda, no aquí.
"""
    json.dump(J, open(f'{out}/telas.json', 'w'), indent=1); open(f'{out}/LEEME.md', 'w', encoding='utf8').write(L)


if __name__ == '__main__': hazlo(*sys.argv[1:3])
