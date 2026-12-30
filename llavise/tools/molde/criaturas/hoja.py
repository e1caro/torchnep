# python hoja.py out.jpg cols width a.png b.png ...    pictures side by side on grey (alpha is laid on grey); a file may end in @x0,y0,x1,y1 (fractions) for a cut
import sys, cv2, numpy as np
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); R = []
for f in sys.argv[4:]:
    f, _, c = f.partition('@'); im = cv2.imread(f, cv2.IMREAD_UNCHANGED)
    if im is None: print('no', f); im = np.zeros((64, 64, 3), np.uint8)
    if im.dtype == np.uint16: im = (im >> 8).astype(np.uint8)
    if im.ndim == 2: im = cv2.cvtColor(im, cv2.COLOR_GRAY2BGR)
    if im.shape[2] == 4: a = im[..., 3:].astype(float) / 255; im = (im[..., :3] * a + 180 * (1 - a)).astype(np.uint8)
    if c: h0, w0 = im.shape[:2]; x0, y0, x1, y1 = [float(v) for v in c.split(',')]; im = im[int(y0 * h0):int(y1 * h0), int(x0 * w0):int(x1 * w0)]
    R.append(cv2.resize(im, (w, int(im.shape[0] * w / im.shape[1])), interpolation=cv2.INTER_AREA))
rows = []
for i in range(0, len(R), cols):
    r = R[i:i + cols]; h = max(x.shape[0] for x in r); r = [cv2.copyMakeBorder(x, 0, h - x.shape[0], 0, 0, cv2.BORDER_CONSTANT) for x in r]; r += [np.zeros((h, w, 3), np.uint8)] * (cols - len(r)); rows.append(np.hstack(r))
cv2.imwrite(out, np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 88])
