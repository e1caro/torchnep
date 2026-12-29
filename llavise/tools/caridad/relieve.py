# Brings the altarpiece into the game: its two pictures as WebP and, for med and high, how far each point stands out (111 x 147 bytes).
#   python relieve.py <folder with dia.png, luz.png, hondo.png>
import sys, os
import numpy as np
from PIL import Image
from scipy.ndimage import maximum_filter, median_filter, gaussian_filter
I = sys.argv[1]; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'caridad')
Image.open(I + '/dia.png').convert('RGB').resize((1160, 1536), 3).save(O + '/retablo.webp', quality=82, method=6)
Image.open(I + '/luz.png').convert('RGB').resize((580, 768), 3).save(O + '/retablo_luz.webp', quality=78, method=6)
z = np.asarray(Image.open(I + '/hondo.png'), float); z = z / z.max(); h, w = z.shape
z = median_filter(z[::4, ::4], 5); z = maximum_filter(z, 5)                    # what stands out a little wider than it is: the stretched skin then falls on the shadow beside it
yy, xx = np.linspace(0, z.shape[0] - 1, 147).round().astype(int), np.linspace(0, z.shape[1] - 1, 111).round().astype(int)
g = gaussian_filter(z, .8)[yy][:, xx]; (g * 255).round().astype(np.uint8).tofile(O + '/retablo.bin'); print(g.min(), g.max(), os.path.getsize(O + '/retablo.webp'), os.path.getsize(O + '/retablo_luz.webp'))
