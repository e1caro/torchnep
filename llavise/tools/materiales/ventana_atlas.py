# python ventana_atlas.py dir outDir    ->  ventanas.webp: 4 x 2 cells, the lit rooms above, the same by day below
import sys, os; from PIL import Image
d, out = sys.argv[1:3]; I = [Image.open(f'{d}/ventana_{i}.png') for i in range(8)]; w, h = I[0].size; A = Image.new('RGB', (4 * w, 2 * h)); [A.paste(m, (i % 4 * w, i // 4 * h)) for i, m in enumerate(I)]; A.save(f'{out}/ventanas.webp', quality=80, method=6, use_sharp_yuv=True); A.resize((1024, 1024)).save(f'{d}/ver.jpg', quality=88); print(os.path.getsize(f'{out}/ventanas.webp') // 1024, 'KB')
