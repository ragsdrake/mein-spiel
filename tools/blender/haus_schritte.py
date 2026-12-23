"""Schneidet aus dem fertigen leeren Haus die Teilbilder, die beim Herrichten nacheinander Farbe bringen.

  python nachtruh.py final fertig.png --size 1080x2224 --no-chars
  python nachtruh.py final nummern.png --size 2160x4448 --no-chars --gruppen
  python haus_schritte.py fertig.png nummern.png ../../assets/haus/schritte
Burg Dracula: beide Bilder mit --hotel burg, dann hier als viertes Wort 'burg' und Ziel ../../assets/burg/schritte
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
BURG = 'burg' in sys.argv[4:]
BEREICHE = ['haus', 'empfang', 'bar', 'kerker', 'turmgemach', 'rot', 'loft', 'ahnen', 'suite', 'blutmond', 'nachtfluegel'] if BURG else ['haus', 'empfang', 'bar', 'gruft1', 'gruft2', 'mondschein', 'spinnweben', 'turm', 'koenigsgruft', 'bibliothek', 'nebelbad']

fertig, nummern, ziel = sys.argv[1:4]; os.makedirs(ziel, exist_ok=True)
bild = Image.open(fertig).convert('RGB'); nr = np.asarray(Image.open(nummern).convert('RGB')).astype(int)
a, s = np.rint(nr[..., 0] / 22).astype(int) - 1, np.rint(nr[..., 1] / 60).astype(int) - 1
zeilen = []
# Vorschau fuer die Liste: quadratischer Ausschnitt (Mitte x, Mitte y, Kante) des fertigen Hauses
VORSCHAU = {'haus-0': (690, 230, 460), 'haus-1': (120, 1394, 420), 'haus-2': (380, 330, 560), 'haus-3': (700, 2104, 420)}
if BURG: VORSCHAU = {'haus-0': (590, 230, 460), 'haus-1': (120, 1394, 420), 'haus-2': (560, 260, 520), 'haus-3': (330, 2084, 420)}
vor = os.path.join(ziel, '..', 'vorschau'); os.makedirs(vor, exist_ok=True)
def vorschau(name, box):
    x0, y0, x1, y1 = box; cx, cy, k = VORSCHAU.get(name, ((x0 + x1) / 2, (y0 + y1) / 2, min(max(150, x1 - x0, y1 - y0) * 1.15, 330)))
    x, y = min(max(cx - k / 2, 0), bild.width - k), min(max(cy - k / 2, 0), bild.height - k)
    bild.resize((144, 144), Image.LANCZOS, box=(x, y, x + k, y + k)).save(f'{vor}/{name}.webp', quality=80, method=6)
for i, b in enumerate(BEREICHE):
    for k in range(4):
        # ein Pixel Ueberstand, damit zwischen zwei Teilen kein grauer Saum bleibt
        m = Image.fromarray(((a == i) & (s == k)).astype('uint8') * 255).filter(ImageFilter.MaxFilter(3)).resize(bild.size, Image.BOX)
        box = m.getbbox()
        if not box: print('leer:', b, k); continue
        t = bild.crop(box).convert('RGBA'); t.putalpha(m.crop(box)); t.save(f'{ziel}/{b}-{k}.webp', quality=82, method=6, alpha_quality=80)
        vorschau(f'{b}-{k}', box)
        zeilen.append(f"  '{b}-{k}': {{ src: require('./schritte/{b}-{k}.webp'), bild: require('./vorschau/{b}-{k}.webp'), box: [{', '.join(map(str, box))}] }},")
kopf = '/** Farbige Teilbilder des Hauses, erzeugt von tools/blender/haus_schritte.py. box = [x0, y0, x1, y1] im Hausbild. */\nexport const SCHRITTE = {\n'
open(os.path.join(ziel, '..', 'schritte.js'), 'w').write(kopf + '\n'.join(zeilen) + '\n};\n')
print(len(zeilen), 'Teile,', sum(os.path.getsize(f'{ziel}/{f}') for f in os.listdir(ziel)) // 1024, 'KB')
