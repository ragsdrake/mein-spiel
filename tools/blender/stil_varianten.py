"""Farbvarianten der ersten beiden Schritte je Raum (Waende, Bett/Moebel) sowie von Dach und Fassade.

  python stil_varianten.py ../../assets/haus            (Burg Dracula: ../../assets/burg burg)
Schreibt schritte/<bereich>-<schritt>-<b|c>.webp; die Farben werden im HSV-Raum gedreht, Licht und Schatten bleiben.
"""
import os, sys
import numpy as np
from PIL import Image
from skimage.color import rgb2hsv, hsv2rgb
Z = sys.argv[1]
# Bereich-Schritt: {Variante: (Drehung in Grad, Saettigung, Helligkeit)}
V = {
    'gruft1-0': {'b': (-85, .95, 1.0), 'c': (70, 1.0, 1.0)}, 'gruft1-1': {'b': (-60, 1.05, 1.0), 'c': (110, .9, 1.05)},
    'gruft2-0': {'b': (75, 1.0, 1.0), 'c': (175, .95, 1.0)}, 'gruft2-1': {'b': (95, 1.0, 1.0), 'c': (195, 1.0, 1.05)},
    'mondschein-0': {'b': (55, 1.0, 1.0), 'c': (-70, .95, 1.0)}, 'mondschein-1': {'b': (110, 1.0, 1.0), 'c': (-75, .95, 1.0)},
    'spinnweben-0': {'b': (-80, .95, 1.0), 'c': (125, .85, .95)}, 'spinnweben-1': {'b': (-80, 1.0, 1.0), 'c': (130, 1.0, 1.0)},
    'turm-0': {'b': (80, 1.1, 1.0), 'c': (-90, 1.1, 1.0)}, 'turm-1': {'b': (100, 1.0, 1.0), 'c': (-110, 1.0, 1.0)},
    'koenigsgruft-0': {'b': (90, 1.0, 1.0), 'c': (-120, 1.0, 1.0)}, 'koenigsgruft-1': {'b': (120, .95, 1.0), 'c': (-60, .95, 1.0)},
    'bibliothek-0': {'b': (110, 1.0, 1.0), 'c': (-120, .9, 1.0)}, 'bibliothek-1': {'b': (-90, 1.0, 1.0), 'c': (120, 1.0, 1.0)},
    'nebelbad-0': {'b': (-150, .9, 1.0), 'c': (55, .95, 1.0)}, 'nebelbad-1': {'b': (120, 1.0, 1.0), 'c': (-120, 1.0, 1.0)},
    'empfang-0': {'b': (-100, .85, 1.0), 'c': (120, .8, .95)}, 'bar-0': {'b': (100, .95, 1.0), 'c': (-110, .95, 1.0)},
    'haus-2': {'b': (-75, 1.0, 1.0), 'c': (95, 1.0, 1.0)},
}
if 'burg' in sys.argv[2:]: V = {
    'kerker-0': {'b': (-95, 1.7, 1.0), 'c': (60, 1.7, 1.0)}, 'kerker-1': {'b': (-90, 1.1, 1.0), 'c': (135, 1.1, 1.05)},
    'rot-0': {'b': (-85, .9, 1.0), 'c': (165, .8, .95)}, 'rot-1': {'b': (-80, 1.0, 1.0), 'c': (45, 1.0, 1.0)},
    'ahnen-0': {'b': (75, 1.0, 1.05), 'c': (-120, .9, 1.0)}, 'ahnen-1': {'b': (85, 1.0, 1.0), 'c': (-150, .95, 1.0)},
    'loft-0': {'b': (-75, 1.0, 1.0), 'c': (95, .95, 1.0)}, 'loft-1': {'b': (-95, 1.0, 1.0), 'c': (75, 1.1, 1.05)},
    'turmgemach-0': {'b': (75, .95, 1.0), 'c': (-70, .85, 1.0)}, 'turmgemach-1': {'b': (90, 1.0, 1.0), 'c': (-140, 1.0, 1.0)},
    'suite-0': {'b': (-75, 1.05, 1.0), 'c': (48, 1.0, 1.0)}, 'suite-1': {'b': (-75, 1.0, 1.0), 'c': (42, 1.0, 1.05)},
    'blutmond-0': {'b': (-65, 1.0, 1.0), 'c': (75, 1.0, 1.0)}, 'blutmond-1': {'b': (-90, 1.0, 1.0), 'c': (110, 1.0, 1.0)},
    'nachtfluegel-0': {'b': (120, .9, 1.0), 'c': (-60, 1.0, 1.0)}, 'nachtfluegel-1': {'b': (-120, .95, 1.0), 'c': (140, 1.0, 1.0)},
    'empfang-0': {'b': (-120, .9, 1.0), 'c': (30, .9, 1.0)}, 'bar-0': {'b': (-60, .85, 1.0), 'c': (110, .7, 1.0)},
    'haus-2': {'b': (-70, .95, 1.0), 'c': (170, .85, 1.0)},
}
farben = {}
for k, vs in V.items():
    im = np.asarray(Image.open(f'{Z}/schritte/{k}.webp').convert('RGBA')).astype(float) / 255
    a, h = im[..., 3], rgb2hsv(im[..., :3])
    def chip(x):  # typische kraeftige Farbe fuer den Auswahlknopf
        g = rgb2hsv(x); m = (a > .8) & (g[..., 1] > .35) & (g[..., 2] > .3)
        c = np.median(x[m], 0) if m.sum() > 50 else np.median(x[a > .8], 0)
        c = c / max(c.max(), .01) * .85; return '#%02x%02x%02x' % tuple(int(v * 255) for v in c)
    farben[k] = [chip(im[..., :3])]
    for n, (dreh, satt, hell) in vs.items():
        g = h.copy(); g[..., 0] = (g[..., 0] + dreh / 360) % 1; g[..., 1] = np.clip(g[..., 1] * satt, 0, 1); g[..., 2] = np.clip(g[..., 2] * hell, 0, 1)
        r = hsv2rgb(g); farben[k].append(chip(r))
        Image.fromarray((np.dstack([r, a]) * 255).round().astype('uint8')).save(f'{Z}/schritte/{k}-{n}.webp', quality=80, method=6, alpha_quality=85)
        # der geschlossene Vorhang der Burg gehoert zur Wandfarbe
        vh = f'{Z}/vorhang/{k[:-2]}'
        if k.endswith('-0') and os.path.exists(vh + '.webp'):
            v = np.asarray(Image.open(vh + '.webp').convert('RGBA')).astype(float) / 255; g = rgb2hsv(v[..., :3]); g[..., 0] = (g[..., 0] + dreh / 360) % 1; g[..., 1] = np.clip(g[..., 1] * satt, 0, 1); g[..., 2] = np.clip(g[..., 2] * hell, 0, 1)
            Image.fromarray((np.dstack([hsv2rgb(g), v[..., 3]]) * 255).round().astype('uint8')).save(f'{vh}-{n}.webp', quality=80, method=6, alpha_quality=85)
z = [f"  '{k}': {{ farben: {c}, b: require('./schritte/{k}-b.webp'), c: require('./schritte/{k}-c.webp') }}," for k, c in farben.items()]
open(f'{Z}/stile.js', 'w').write('/** Waehlbare Farben, erzeugt von tools/blender/stil_varianten.py. farben = [Original, b, c] */\nexport const STILE = {\n' + '\n'.join(z).replace('"', "'") + '\n};\n')
