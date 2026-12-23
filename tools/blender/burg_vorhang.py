"""Vorhaenge, Morgenhimmel und Lichtstrahl fuer Burg Dracula.

  python burg_vorhang.py fertig.png zu.png nummern.png ../../assets/burg
vorhang/<raum>.webp: der geschlossene Vorhang, ausgeschnitten aus dem Bild mit --vorhang zu.
morgen.webp: rosa Morgenhimmel, nur dort, wo im Haus Himmel ist (Schritt haus-0). strahl.webp: Sonnenstrahl, wird im Spiel gestreckt.
Danach stil_varianten.py ../../assets/burg burg: faerbt auch die Vorhaenge.
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from skimage.morphology import remove_small_objects
from burg_raster import BURG, FENSTER
auf, zu, nummern, ziel = sys.argv[1:5]; os.makedirs(f'{ziel}/vorhang', exist_ok=True)
A, Z = Image.open(auf).convert('RGB'), Image.open(zu).convert('RGB')
def pix(x, z, y=0.95): f = 24 / (25 + y); return 540 + x * 122.29 * f, 1112 - ((9.4 - 8.123) + (z - 9.4) * f) * 122.29
d = np.abs(np.asarray(A).astype(int) - np.asarray(Z)).max(2); zeilen = []
for n, (fx, fz, fw, fh) in FENSTER.items():
    z0 = BURG[n][2]; w = fw / 2 + 0.52
    x0, y0 = pix(fx - w, z0 + fz + fh + 0.62); x1, y1 = pix(fx + w, z0 + 0.02); r = [round(v) for v in (x0, y0, x1, y1)]
    m = remove_small_objects(d[r[1]:r[3], r[0]:r[2]] > 9, 120); k = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    bx = k.getbbox(); box = (r[0] + bx[0], r[1] + bx[1], r[0] + bx[2], r[1] + bx[3])
    t = Z.crop(box).convert('RGBA'); t.putalpha(k.crop(bx)); t.save(f'{ziel}/vorhang/{n}.webp', quality=82, method=6, alpha_quality=85)
    fx0, fy0 = pix(fx - fw / 2, z0 + fz + fh); fx1, fy1 = pix(fx + fw / 2, z0 + fz)
    zeilen.append(f"  {n}: {{ src: require('./vorhang/{n}.webp'), b: require('./vorhang/{n}-b.webp'), c: require('./vorhang/{n}-c.webp'), box: [{', '.join(map(str, box))}], glas: [{round(fx0)}, {round(fy0)}, {round(fx1)}, {round(fy1)}] }},")
nr = np.asarray(Image.open(nummern).convert('RGB')).astype(int); himmel = (np.rint(nr[..., 0] / 22) == 1) & (np.rint(nr[..., 1] / 60) == 1)
m = Image.fromarray((himmel * 255).astype('uint8')).resize((540, 1112), Image.BOX)
y, x = np.mgrid[0:1112, 0:540] / np.array([1112, 540]).reshape(2, 1, 1); stops = np.array([0, .16, .34, .5, .75, 1]); far = np.array([(96, 108, 196), (214, 128, 190), (255, 150, 140), (255, 196, 118), (255, 222, 150), (255, 232, 180)])
rgb = np.stack([np.interp(y, stops, far[:, i]) for i in range(3)], -1); s = np.exp(-(((x - .04) / .34) ** 2 + ((y - .47) / .15) ** 2)); rgb = rgb + (np.array([255, 246, 205]) - rgb) * s[..., None] * .9
t = Image.fromarray(rgb.clip(0, 255).astype('uint8')).convert('RGBA'); t.putalpha(m); t.crop((0, 0, 540, 1022)).save(f'{ziel}/morgen.webp', quality=78, method=6)
yy, xx = np.mgrid[0:256, 0:256] / 255; mitte = .22 + .42 * yy; breit = .15 + .17 * yy; al = np.clip(1 - np.abs(xx - mitte) / breit, 0, 1) ** .55 * (1 - yy) ** .45 * (.78 + .22 * np.sin(xx * 38 - yy * 16)); st = np.zeros((256, 256, 4)); st[..., :3] = (255, 226, 140); st[..., 3] = al * 235
Image.fromarray(st.astype('uint8')).save(f'{ziel}/strahl.webp', quality=80, method=6)
open(f'{ziel}/vorhang.js', 'w').write("/** Vorhaenge je Zimmer, erzeugt von tools/blender/burg_vorhang.py. box = geschlossener Vorhang, glas = Scheibe, im Hausbild. */\nexport const VORHANG = {\n" + '\n'.join(zeilen) + "\n};\nexport const MORGEN = { src: require('./morgen.webp'), box: [0, 0, 1080, 2044] };\nexport const STRAHL = require('./strahl.webp');\n")
print('\n'.join(zeilen))
