#!/usr/bin/env python3
"""Builds Llavisé for Windows: one .exe holding the game (../llavise).

    python3 build.py              assemble frontend/ and cross-compile dist/Llavise.exe (needs Go)
    python3 build.py --frontend   only assemble frontend/ (what tests/browser.mjs opens in a browser)

frontend/ is generated: the game is copied in as it is, without its tests, tools and notes, and overlay/ is added to
it: store.js and desk.js keep a copy of the save in a file and add full screen and a way to quit."""
import hashlib
import os
import pathlib
import shutil
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
GAME = HERE.parent / 'llavise'
OUT = HERE / 'frontend'
SKIP_DIRS = {'tests', 'tools'}
SKIP_FILES = {'DESIGN.md', 'ENGINE.md', 'STORY.md'}


def frontend():
    if OUT.exists():
        shutil.rmtree(OUT)
    n = size = 0
    for src in sorted(GAME.rglob('*')):
        rel = src.relative_to(GAME)
        if not src.is_file() or rel.parts[0] in SKIP_DIRS or (len(rel.parts) == 1 and rel.name in SKIP_FILES):
            continue
        dst = OUT / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dst)
        n += 1
        size += src.stat().st_size
    for name in ('store.js', 'desk.js'):
        shutil.copyfile(HERE / 'overlay' / name, OUT / name)
    page = (OUT / 'index.html').read_text(encoding='utf-8').replace('\r\n', '\n')
    mark = '<link rel="stylesheet" href="css/ui.css">\n'
    assert page.count(mark) == 1, 'index.html has changed: the place for the desktop layer was not found'
    page = page.replace(mark, mark + '<script src="store.js"></script>\n<script src="desk.js"></script>\n')
    assert 'https://' not in page and 'http://' not in page, 'the page reads from the network'
    (OUT / 'index.html').write_bytes(page.encode('utf-8'))
    print('frontend: %d files, %.1f MB' % (n + 2, size / 1e6))


def exe():
    env = dict(os.environ, GOOS='windows', GOARCH='amd64', CGO_ENABLED='0', GOFLAGS='-mod=readonly')

    def run(*cmd, **kw):
        subprocess.run(cmd, cwd=HERE, check=True, **kw)

    # the icon and the manifest (DPI awareness), as a resource object the Go linker picks up
    run('go', 'run', 'github.com/tc-hib/go-winres@v0.3.3', 'make', '--in', 'winres/winres.json', '--arch', 'amd64',
        env=dict(os.environ, GOFLAGS='-mod=mod'))
    (HERE / 'dist').mkdir(exist_ok=True)
    run('go', 'build', '-trimpath', '-buildvcs=false', '-tags', 'desktop,production', '-ldflags', '-s -w -H windowsgui',
        '-o', 'dist/Llavise.exe', '.', env=env)
    out = HERE / 'dist' / 'Llavise.exe'
    print('dist/Llavise.exe: %.1f MB, sha256 %s' % (out.stat().st_size / 1e6, hashlib.sha256(out.read_bytes()).hexdigest()))


if __name__ == '__main__':
    frontend()
    if '--frontend' not in sys.argv:
        exe()
