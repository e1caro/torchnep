"""From the WAV files of the band to the game: MP3 in assets/music, and the breaths of each piece in js/marks.js.

    python instala.py <folder with name.wav and name.json> <piece ...>        ffmpeg on the PATH, or its path in FFMPEG
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
GAME = os.environ.get('LLAVISE_JUEGO', os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))); FF = os.environ.get('FFMPEG', 'ffmpeg')
src, names = sys.argv[1], sys.argv[2:]


def mp3(n): subprocess.run([FF, '-v', 'error', '-y', '-i', f'{src}/{n}.wav', '-map_metadata', '-1', '-codec:a', 'libmp3lame', '-abr', '1', '-b:a', '104k', '-joint_stereo', '1', f'{GAME}/assets/music/{n}.mp3'], check=True); return n, os.path.getsize(f'{GAME}/assets/music/{n}.mp3')


with ThreadPoolExecutor(6) as ex:
    for n, k in ex.map(mp3, names): print(f'{n}: {k / 1e6:.2f} MB')
path = f'{GAME}/js/marks.js'; rows = dict(re.findall(r'^  (\w+): (\[.*\]),$', open(path, encoding='utf-8').read(), re.M))
for n in names: rows[n] = '[' + ', '.join(f'{m:g}' for m in sorted(set(json.load(open(f'{src}/{n}.json'))))) + ']'
with open(path, 'w', encoding='utf-8', newline='\n') as f: f.write('// Where each piece of music takes a breath, in seconds: the ends of its phrases. Written by tools/music/instala.py and make_music.py; not to be edited.\nexport const MARKS = {\n' + ''.join(f'  {k}: {rows[k]},\n' for k in sorted(rows)) + '};\n')
