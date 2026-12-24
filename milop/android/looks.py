#!/usr/bin/env python3
"""The looks of the interface (ui/themes.js, ui/app.css) for the phone's own screens and widgets, which cannot use CSS:
looks.py <folder> writes there a colour list and the shapes of each look as Android resources. build.sh runs it."""
import os, sys

NAMES = 'ink soft faint line main mainInk accent gold goldInk late ok page solid fill'.split()  # the order Look.java reads them in
LOOKS = {
    'laguna': dict(ink='#ffffff', soft='#c6dfe7', faint='#8fb3c0', line='#33d6f4fa', main='#ffffff', mainInk='#0b3a55', accent='#8fe6c6', gold='#ffd27a', goldInk='#2b2106', late='#ffb8a2', ok='#8fe6c6',
                   page='#0b2c46', solid='#0b3148', fill='#26ffffff', card=('#b0092e45', '#c0051e31'), edge='#40ffffff', back=('#12506a', '#062034'), r=24, r2=14, day=20, pill=24, root=30),
    'aurora': dict(ink='#ffffff', soft='#cfcbf2', faint='#9a95cf', line='#33cec4ff', main='#ff9acb', main2='#c08bff', mainInk='#1d0f3d', accent='#b58cff', gold='#ff9acb', goldInk='#33082a', late='#ff9fb8', ok='#7df0cb',
                   page='#0d0c30', solid='#1f1b58', fill='#33beaaff', card=('#c0261e62', '#d0110f3a'), edge='#59a08cff', back=('#1a1a4e', '#0a0a28'), r=18, r2=11, day=11, pill=12, root=24),
    'mercurio': dict(ink='#f2f5f8', soft='#a9b3bf', faint='#717c89', line='#2ec8d7e6', main='#e4ebf3', mainInk='#111418', accent='#aebdcd', gold='#e4ebf3', goldInk='#12161a', late='#ff8f7e', ok='#d5dfe9',
                     page='#0f1114', solid='#171b20', fill='#1fc8d7e6', card=('#e014171c', '#e014171c'), edge='#33c8d7e6', back=('#15181c', '#0f1114'), r=8, r2=5, day=5, pill=6, root=16),
    'nube': dict(ink='#14284a', soft='#4a6187', faint='#7288ab', line='#2428508c', main='#2563d9', mainInk='#ffffff', accent='#4b86ea', gold='#ff7d5c', goldInk='#3a0d02', late='#c23b2a', ok='#1f9d78',
                 page='#dbe9fb', solid='#f3f8ff', fill='#bfffffff', card=('#b8ffffff', '#b8ffffff'), edge='#ccffffff', back=('#eef4fc', '#a9cdf4'), r=26, r2=16, day=20, pill=24, root=34, light=1),
    'brasa': dict(ink='#fff6ea', soft='#eac7b2', faint='#b98a78', line='#33ffceaa', main='#ffb44d', mainInk='#3a1108', accent='#ff8a4d', gold='#ffb44d', goldInk='#3a1108', late='#ff9d86', ok='#ffd27a',
                  page='#220d13', solid='#451820', fill='#33ffbe8c', card=('#d1521a1c', '#e0280d14'), edge='#59ff9650', back=('#5d1c22', '#1a0b10'), r=(24, 24, 24, 7), r2=(14, 14, 14, 4), day=(14, 14, 14, 4), pill=(18, 18, 18, 5), root=28),
    'tinta': dict(ink='#0c1030', soft='#4b5069', faint='#7d8298', line='#260c1030', main='#0c1030', mainInk='#ffffff', accent='#25317c', gold='#0c1030', goldInk='#ffffff', late='#b3261e', ok='#0c1030',
                  page='#eff0f3', solid='#f3f4f6', fill='#ffffffff', card=('#00ffffff', '#00ffffff'), edge='#00ffffff', back=('#fafafa', '#e2e5ea'), r=0, r2=3, day=3, pill=4, root=14, light=1),
}


def corners(r):
    if isinstance(r, tuple):  # top left, top right, bottom right, bottom left
        return '<corners android:topLeftRadius="%ddp" android:topRightRadius="%ddp" android:bottomRightRadius="%ddp" android:bottomLeftRadius="%ddp"/>' % r
    return f'<corners android:radius="{r}dp"/>'


def shape(fill, r, edge=None, width=1):
    if isinstance(fill, tuple) and fill[0] != fill[1]:
        inside = f'<gradient android:angle="{fill[2] if len(fill) > 2 else 270}" android:startColor="{fill[0]}" android:endColor="{fill[1]}"/>'
    else:
        inside = f'<solid android:color="{fill[0] if isinstance(fill, tuple) else fill}"/>'
    line = f'<stroke android:width="{width}dp" android:color="{edge}"/>' if edge else ''
    return f'<shape xmlns:android="http://schemas.android.com/apk/res/android">{inside}{line}{corners(r)}</shape>\n'


def main(out):
    os.makedirs(out + '/drawable', exist_ok=True)
    os.makedirs(out + '/values', exist_ok=True)
    with open(out + '/values/looks.xml', 'w') as f:
        f.write('<resources>\n')
        for k, x in LOOKS.items():
            f.write(f'<array name="look_{k}">' + ''.join(f'<item>{x[n]}</item>' for n in NAMES) + '</array>\n')
        f.write('</resources>\n')
    for k, x in LOOKS.items():
        main_fill = (x['main'], x['main2'], 0) if 'main2' in x else x['main']
        for name, s in {
            'root': shape(x['back'], x['root']),
            'card': shape(x['card'], x['r'], x['edge']),
            'fill': shape(x['fill'], x['pill'], x['line'] if k == 'tinta' else None),
            'main': shape(main_fill, x['pill']),
            'sel': shape(main_fill, x['day']),
            'today': shape('#00000000', x['day'], x['accent'], 1.5),
            'now': shape(x['fill'], x['r2']),
            'tab': shape(x['accent'], 2),
            'count': shape(x['gold'], 9 if x['day'] == 20 else x['r2']),
            'chip': shape('#ffffff', 5 if x['day'] == 20 else 3),
            'sheet': shape(x['solid'], tuple(max(v, 0) for v in (x['root'], x['root'], 0, 0))),
        }.items():
            with open(f'{out}/drawable/{name}_{k}.xml', 'w') as f:
                f.write(s)


if __name__ == '__main__':
    main(sys.argv[1])
