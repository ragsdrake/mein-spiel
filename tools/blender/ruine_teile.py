"""Macht aus den beiden Ruinen-Bildern das Grundbild und je Bereich ein Truemmer-Teilbild.

  python ruine_teile.py basis.png voll.png nummern.png ../../assets/haus          (Burg Dracula: Ziel ../../assets/burg und dahinter das Wort burg)
Truemmer eines Zimmers verschwinden mit Schritt 1, die am Dach mit 'Dach und Orgel', die im Garten mit 'Vorgarten'.
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from skimage.morphology import remove_small_objects
BEREICHE = ['haus', 'empfang', 'bar', 'gruft1', 'gruft2', 'mondschein', 'spinnweben', 'turm', 'koenigsgruft']
# Rechtecke im Hausbild (1080 x 2224); "haus" ist in Dach, Fassade und Garten geteilt
X, Y = lambda x: round(540 + x * 122.29), lambda z: round(1112 - (z - 8.123) * 122.29)
if 'burg' in sys.argv[5:]:
    from burg_raster import BURG
    RECHT = {n: (X(x0) - 6, Y(z + h) - 4, X(x1) + 6, Y(z) + 6) for n, (x0, x1, z, h) in BURG.items() if n != 'kerker'} | {'dach': (20, 0, 1060, Y(13.46)), 'garten': (0, Y(0.52), 1080, 2224)}
else:
    RECHT = {'empfang': (118, 1708, 620, 2040), 'bar': (634, 1708, 962, 2040), 'gruft2': (536, 1404, 962, 1692), 'mondschein': (118, 1100, 610, 1388), 'spinnweben': (626, 1100, 962, 1388),
             'bibliothek': (X(-3.40) - 6, Y(10.70) - 4, X(-0.42), Y(8.36) + 6), 'nebelbad': (X(-0.42), Y(10.70) - 4, X(3.40) + 6, Y(8.36) + 6),
             'turm': (676, 452, 978, 780), 'koenigsgruft': (118, 480, 654, 780), 'dach': (30, 0, 1040, 478), 'garten': (0, 2041, 1080, 2224)}
basis, voll, _, ziel = sys.argv[1:5]; os.makedirs(f'{ziel}/truemmer', exist_ok=True)
a, b = Image.open(basis).convert('RGB'), Image.open(voll).convert('RGB')
d = np.abs(np.asarray(a).astype(int) - np.asarray(b)).max(2); m = remove_small_objects(d > 13, 60)
m = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.6))
b.save(f'{ziel}/ruine.webp', quality=80, method=6); a.save(f'{ziel}/haus-basis.webp', quality=82, method=6)
z = []
for n, r in RECHT.items():
    mm = m.crop(r); bx = mm.getbbox(); box = (r[0] + bx[0], r[1] + bx[1], r[0] + bx[2], r[1] + bx[3])
    t = b.crop(box).convert('RGBA'); t.putalpha(m.crop(box)); t.save(f'{ziel}/truemmer/{n}.webp', quality=80, method=6, alpha_quality=80)
    z.append(f"  {n}: {{ src: require('./truemmer/{n}.webp'), box: [{', '.join(map(str, box))}] }},")
open(f'{ziel}/truemmer.js', 'w').write('/** Truemmer der Sturmnacht je Bereich, erzeugt von tools/blender/ruine_teile.py. box = [x0, y0, x1, y1] im Hausbild. */\nexport const TRUEMMER = {\n' + '\n'.join(z) + '\n};\n')
print(sum(os.path.getsize(f'{ziel}/truemmer/{f}') for f in os.listdir(f'{ziel}/truemmer')) // 1024, 'KB Truemmer', os.path.getsize(f'{ziel}/ruine.webp') // 1024, os.path.getsize(f'{ziel}/haus-basis.webp') // 1024)
