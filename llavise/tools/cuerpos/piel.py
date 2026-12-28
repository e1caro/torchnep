# python piel.py <light arrays> <rigs.json>: the colour of the skin of every face and of the hands of every body (linear light), written in rigs.json as "skin".
# The game multiplies the hands of each person by the difference, so that a tanned face does not end in pink hands. The fourth number of a body: 1 if its forearms are bare.
import sys, re, json, os
from malla import *
from PIL import Image
lin = lambda c: (c / 255) ** 2.2

def at(d, key, uv):
    im = np.asarray(Image.open(f'{d}/{key}_c.png').convert('RGB')).astype(float); h, w = im.shape[:2]
    return lin(im[np.clip((uv[:, 1] % 1 * h).astype(int), 0, h - 1), np.clip((uv[:, 0] % 1 * w).astype(int), 0, w - 1)])

def face(d):
    p = load(d, 'head'); u, v = p.uv.T; c = np.median(at(d, 'head', p.uv[(abs(u - .49) < .11) & (v > .17) & (v < .36)]), 0)
    c = c * .9 + .1 * (c @ [.3, .59, .11]) * np.array([1.06, .99, .95]); c[1:] = .2 * c[1:] + .8 * np.maximum(c[1:], c[0] * np.array([.47, .28])); return c  # what the shader of the heads does to it

def hands(d, R):
    p = load(d, 'body'); share = lambda pat: (np.isin(p.J, [i for n, i in R.id.items() if re.search(pat, n)]) * p.W).sum(1); skin = lambda c: (c[:, 0] - c[:, 2] > .09) & (c[:, 2] * 1.02 < c[:, 1]) & (c[:, 1] < c[:, 0] * .72)
    c = at(d, 'body', p.uv[share(r'(Hand|Finger\d+)$') > .9]); m = skin(c)
    if m.mean() < .4: return None  # gloves
    q = np.median(c[m], 0); a = at(d, 'body', p.uv[share(r'Forearm$') > .9]); near = skin(a) & (abs(a / a.sum(1, keepdims=True) - q / q.sum()).sum(1) < .10); return [*q, float(near.mean() > .5)] if len(a) else [*q, 0.]

if __name__ == '__main__':
    A, F = sys.argv[1:3]; J = json.load(open(F)); S = {}; R = {s: Rig(s) for s in 'fm'}; js = open(os.path.join(os.path.dirname(F), '../../js/people.js'), encoding='utf8').read(); sex = {b: s for s, b in re.findall(r"s: '(\w)', head: .*?body: '(\w+)'", js)}
    for n in sorted(os.listdir(A)):
        if not os.path.exists(os.path.join(os.path.dirname(F), n + '.glb')): continue
        if n[:2] == 'h_': v = face(f'{A}/{n}')
        elif n[:2] == 'b_': v = hands(f'{A}/{n}', R[n[2] if re.match(r'b_[fm]\d', n) else sex.get(n[2:], 'm')])
        else: continue
        if v is not None: S[n] = [round(float(x), 3) for x in v]
        print(n, S.get(n, 'gloves'))
    J['skin'] = S; json.dump(J, open(F, 'w', newline='\n'), separators=(',', ':'))
