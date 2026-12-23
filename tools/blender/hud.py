"""Bauteile der Anzeige, je Haus ein Satz: Kopfleiste, Fussleiste, Spuk-Ring, Raetsel-Kachel, runder Knopfrahmen.

  python hud.py <nachtruh|dracula> <zielordner> [samples] [teil ...]
Masse: 1 Einheit = 100 Bildpunkte des fertigen Bildes, Blick von vorn (x rechts, z oben), Hintergrund durchsichtig.
Kopf- und Fussleiste sind 1080 breit; das Spiel laesst die Ecken stehen und dehnt nur die Mitte (Leiste in HausHud.js).
"""
import os, sys
haus, ziel = sys.argv[1], sys.argv[2]; samples = int(sys.argv[3]) if len(sys.argv) > 3 else 64; nur = sys.argv[4:]
sys.argv = ['nachtruh.py', 'final', 'x.png']
# Werkstoffe und Kleinteile aus nachtruh.py, ohne das Haus zu bauen
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nachtruh.py')).read().split('\ndef room(')[0])
BURG = haus == 'dracula'

lila = lambda: tint('hudholz', (0.115, 0.055, 0.19), dark=0.5, scale=3, stretch=(0.5, 3, 5), rough=0.5, bump=0.5)
lilad = lambda: tint('hudholzd', (0.05, 0.024, 0.09), dark=0.5, scale=3, stretch=(0.5, 3, 5), rough=0.6)
schleim = lambda: slime('hud', (0.12, 0.62, 0.035), 0.06)
fels = lambda: tint('hudfels', (0.17, 0.17, 0.25), scale=3, rough=0.8, bump=0.7)
samt = lambda: cloth('hudsamt', (0.30, 0.012, 0.030))
samtd = lambda: cloth('hudsamtd', (0.13, 0.008, 0.022))

def bat(x, y, z, s, m):
    h = [(0, .02), (.05, .16), (.10, .24), (.13, .13), (.22, .10), (.42, .26), (.66, .30), (.90, .12), (1.0, -.16), (.82, -.05), (.66, -.20), (.52, -.08), (.36, -.24), (.20, -.10), (.08, -.26), (0, -.36)]
    shape('Bat', [(a * s, b * s) for a, b in h] + [(-a * s, b * s) for a, b in h[-2:0:-1]], 0.12, (x, y, z), m, bevel=0.02)
def nagel(x, y, z, r, m): ball('Nagel', (r, r * 0.6, r), (x, y, z), m)
def tropfen(x0, x1, z, y, tief, seed):
    """Schleim, der ueber eine Kante laeuft: Wulst plus Tropfen."""
    rr = random.Random(seed); m = schleim(); n = max(3, int((x1 - x0) / 0.20)); q = []
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n; k = sin(pi * i / n); q.append((x, y, z + 0.02 * rr.random()))
        if 0 < i < n:
            l = tief * (0.25 + 0.75 * rr.random()) * (0.4 + 0.6 * k); r = 0.055 + 0.03 * rr.random()
            rod('Tropfen', (x, y, z), (x, y, z - l), r * 1.25, r * 0.8, m); ball('Tropfen', (r * 1.12, r, r * 1.35), (x, y, z - l), m)
    tube('Wulst', q, 0.085, m)
def licht(breit, hoch):
    for loc, e, rgb, r in (((-breit * 0.25, -5, hoch * 1.5 + 2), 900, (1, 0.93, 0.85), 2.0), ((breit * 0.35, -3.5, -2.5), 160, (0.55, 0.4, 1) if not BURG else (1, 0.45, 0.3), 1.5), ((0, 1.5, hoch + 3), 350, (0.75, 0.6, 1) if not BURG else (1, 0.8, 0.55), 1.0)):
        lamp(loc, e, rgb, r)

def leiste():
    """1080 x 260: unten 184 Bildpunkte Flaeche, darueber 76 fuer Schmuck."""
    if BURG:
        box('Flaeche', (11.2, 0.3, 1.9), (0, 0.15, 0.93), samtd(), bevel=0.02)
        for i in range(12): x = -5.5 + i; shape('Raute', [(-0.13, 0), (0, 0.17), (0.13, 0), (0, -0.17)], 0.03, (x, -0.01, 0.92), samt(), bevel=0.01)
        many('Steine', [((0.86, 0.5, 0.34), (-5.0 + i * 0.9, -0.05, 1.84), 0) for i in range(12)], fels(), 0.05)
        rod('Gold', (-5.6, -0.33, 1.64), (5.6, -0.33, 1.64), 0.045, 0.045, gold()); rod('Gold', (-5.6, -0.30, 2.03), (5.6, -0.30, 2.03), 0.035, 0.035, gold()); rod('Gold', (-5.6, -0.1, 0.06), (5.6, -0.1, 0.06), 0.04, 0.04, gold())
        many('Zinnen', [((0.38, 0.45, 0.30), (s * x, -0.02, 2.13), 0) for s in (-1, 1) for x in (5.15, 4.45, 3.75)], fels(), 0.05)
        for s in (-1, 1): bat(s * 4.10, -0.42, 1.84, 0.34, gold())
    else:
        box('Hinten', (11.2, 0.2, 1.9), (0, 0.25, 0.93), lilad(), bevel=0.02)
        for k, z in enumerate((0.30, 0.90, 1.50)): box('Brett', (11.2, 0.24, 0.57), (0, 0.05 + 0.02 * (k % 2), z), lila(), (0, 0.003 * (k - 1), 0), bevel=0.045)
        rod('Ast', (-5.7, -0.16, 1.82), (5.7, -0.16, 1.80), 0.13, 0.12, lila())
        for s in (-1, 1):
            box('Band', (0.26, 0.10, 1.80), (s * 5.13, -0.12, 0.92), iron(), bevel=0.03)
            for z in (0.35, 0.95, 1.5): nagel(s * 5.13, -0.19, z, 0.065, gold())
            skull_deco(s * 5.02, -0.22, 2.10, 0.24)
        web(-4.86, 1.70, 0.95, -0.05, -1.45, y=-0.14, n=5); tropfen(2.0, 4.4, 1.83, -0.28, 0.62, 3); tropfen(-4.1, -2.9, 1.83, -0.28, 0.42, 8)
        for x, h in ((-4.45, 0.42), (-4.24, 0.27), (4.58, 0.34)): rod('Kerze', (x, -0.12, 1.88), (x, -0.12, 1.88 + h), 0.075, 0.07, wax()); flame(x, -0.12, 1.90 + h, 0.24)
    return 1080, 260, (0, 1.30)

def kopf():
    """1080 x 220: oben 150 Flaeche, darunter haengt der Schmuck."""
    if BURG:
        box('Flaeche', (11.2, 0.3, 1.36), (0, 0.15, 1.58), samtd(), bevel=0.02)
        many('Steine', [((0.86, 0.5, 0.20), (-5.0 + i * 0.9, -0.05, 0.86), 0) for i in range(12)], fels(), 0.04)
        rod('Gold', (-5.6, -0.33, 0.99), (5.6, -0.33, 0.99), 0.035, 0.035, gold()); rod('Gold', (-5.6, -0.30, 0.74), (5.6, -0.30, 0.74), 0.04, 0.04, gold())
        for i in range(10):
            x = -4.86 + i * 1.08; g = i in (0, 9)
            shape('Wimpel', [(-0.40, 0), (0.40, 0), (0.40, -0.22), (0, -0.60 if g else -0.42), (-0.40, -0.22)], 0.06, (x, -0.16, 0.74), samt(), bevel=0.015)
            tube('Borte', [(x - 0.40, -0.20, 0.52), (x, -0.20, 0.14 if g else 0.32), (x + 0.40, -0.20, 0.52)], 0.022, gold())
    else:
        for k, z in enumerate((1.93, 1.30)): box('Brett', (11.2, 0.24, 0.62), (0, 0.05 + 0.02 * k, z), lila(), (0, 0.003 * (k * 2 - 1), 0), bevel=0.045)
        rod('Ast', (-5.7, -0.12, 0.94), (5.7, -0.12, 0.92), 0.10, 0.11, lila())
        for s in (-1, 1):
            box('Band', (0.20, 0.10, 1.4), (s * 5.24, -0.12, 1.60), iron(), bevel=0.03)
            for z in (1.25, 1.95): nagel(s * 5.24, -0.19, z, 0.055, gold())
        tropfen(-4.9, -2.7, 0.93, -0.22, 0.62, 5); tropfen(1.4, 2.6, 0.93, -0.22, 0.40, 11); tropfen(4.2, 5.2, 0.93, -0.22, 0.55, 2)
        web(5.10, 0.86, 0.85, -pi * 0.52, -pi * 0.98, y=-0.10, n=5)
    return 1080, 220, (0, 1.10)

def spuk():
    """420 x 340: Ring mit freier Mitte (Radius 110), das Spiel fuellt sie mit Energie."""
    if BURG:
        torus('Ring', 1.24, 0.15, (0, 0, 0), gold(), (pi / 2, 0, 0)); torus('Ring', 1.40, 0.07, (0, 0.05, 0), fels(), (pi / 2, 0, 0))
        for s in (-1, 1): shape('Fluegel', [(s * a, b) for a, b in ((1.15, 0.45), (1.45, 1.20), (2.02, 0.98), (1.98, 0.20), (1.80, 0.42), (1.66, -0.12), (1.50, 0.16), (1.30, -0.35))][::s], 0.10, (0, 0.12, 0), samt(), bevel=0.02); tube('Knochen', [(s * 1.2, 0.02, 0.5), (s * 1.45, 0.02, 1.18), (s * 2.0, 0.02, 0.96)], 0.045, gold())
        for i in range(8): a = pi / 8 + i * pi / 4; ball('Rubin', (0.10, 0.08, 0.10), (1.24 * cos(a), -0.14, 1.24 * sin(a)), slime('rubin', (0.62, 0.008, 0.03), 0.05))
        shape('Krone', [(-0.42, 0), (-0.52, 0.42), (-0.24, 0.20), (0, 0.50), (0.24, 0.20), (0.52, 0.42), (0.42, 0)], 0.16, (0, -0.02, 1.16), gold(), bevel=0.03)
    else:
        for k in range(3):
            pts = [((1.27 + 0.085 * cos(7 * a / 2 + k * 2 * pi / 3)) * cos(a), -0.11 * sin(7 * a / 2 + k * 2 * pi / 3), (1.27 + 0.085 * cos(7 * a / 2 + k * 2 * pi / 3)) * sin(a)) for a in np.linspace(0, 4 * pi, 121)]
            tube('Wurzel', pts, 0.10, lila())
        for i in range(10):
            a = i * pi / 5 + 0.3; rod('Dorn', (1.35 * cos(a), -0.02, 1.35 * sin(a)), (1.62 * cos(a + 0.12), -0.05, 1.62 * sin(a + 0.12)), 0.075, 0.006, bone())
        tropfen(-0.85, 0.85, 1.22, -0.22, 0.34, 4)
        for s in (-1, 1): rod('Kerze', (s * 1.42, 0, 0.62), (s * 1.42, 0, 1.02), 0.10, 0.09, wax()); flame(s * 1.42, 0, 1.05, 0.34); ball('Teller', (0.24, 0.20, 0.06), (s * 1.42, 0, 0.60), iron())
    return 420, 340, (0, -0.02)

def kachel():
    """260 x 260: Flaeche fuer das Raetsel."""
    if BURG:
        box('Samt', (2.2, 0.2, 2.2), (0, 0.10, 0), samt(), bevel=0.18); many('Rahmen', [((2.4, 0.28, 0.17), (0, 0, s * 1.10), 0) for s in (-1, 1)] + [((0.17, 0.28, 2.4), (s * 1.10, 0, 0), 0) for s in (-1, 1)], gold(), 0.06)
        for a in (-1, 1):
            for b in (-1, 1): ball('Ecke', (0.17, 0.16, 0.17), (a * 1.09, -0.10, b * 1.09), slime('rubin', (0.62, 0.008, 0.03), 0.05)); torus('Fassung', 0.17, 0.045, (a * 1.09, -0.10, b * 1.09), gold(), (pi / 2, 0, 0))
    else:
        g = tint('hudkuerbis', (0.85, 0.24, 0.02), dark=0.62, scale=2, rough=0.4)
        for i in range(5): x = (i - 2) * 0.44; ball('Rippe', (0.36, 0.30, 1.10 - 0.05 * abs(i - 2) ** 1.6), (x, 0.12 + 0.05 * abs(i - 2), -0.02), g)
        tube('Stiel', [(0, 0.05, 1.0), (0.05, 0, 1.15), (0.20, -0.04, 1.26)], 0.11, lila())
        for s in (-1, 1): tube('Ranke', [(s * 0.10, -0.05, 1.05), (s * 0.55, -0.16, 1.12), (s * 0.95, -0.10, 0.88), (s * 1.10, -0.05, 0.55)], 0.05, green())
        for x, z, r in ((-0.72, 0.98, 0.5), (0.70, 1.0, -0.5)): ball('Blatt', (0.26, 0.05, 0.15), (x, -0.20, z), green(), rot=(0, r, 0))
    return 260, 270, (0, 0.03)

def rund():
    """170 x 170: Rahmen der runden Knoepfe, Mitte frei (Radius 60)."""
    if BURG:
        torus('Ring', 0.68, 0.10, (0, 0, 0), gold(), (pi / 2, 0, 0))
        for i in range(4): a = i * pi / 2; ball('Stein', (0.10, 0.09, 0.10), (0.70 * cos(a), -0.08, 0.70 * sin(a)), slime('rubin', (0.62, 0.008, 0.03), 0.05))
    else:
        torus('Ring', 0.68, 0.11, (0, 0, 0), lila(), (pi / 2, 0, 0))
        for i in range(8): a = i * pi / 4 + pi / 8; nagel(0.69 * cos(a), -0.10, 0.69 * sin(a), 0.045, bone())
        tropfen(-0.42, 0.42, 0.66, -0.12, 0.20, 6)
    return 170, 170, (0, 0)

cam = bpy.data.cameras.new('K'); co = bpy.data.objects.new('K', cam); col.objects.link(co); sc.camera = co; cam.type = 'ORTHO'; fest = {co}
render_setup(samples); sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.render.resolution_percentage = 100
sc.world = bpy.data.worlds.new('Welt'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.35, 0.30, 0.45, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.5
for teil in (leiste, kopf, spuk, kachel, rund):
    if nur and teil.__name__ not in nur: continue
    for o in set(bpy.data.objects) - fest: bpy.data.objects.remove(o, do_unlink=True)
    b, h, (mx, mz) = teil(); licht(b / 100, h / 100)
    cam.ortho_scale = max(b, h) / 100; co.location = (mx, -12, mz + 1.2); aim(co, (mx, 0, mz))
    sc.render.resolution_x, sc.render.resolution_y = b, h; sc.render.filepath = os.path.join(ziel, teil.__name__ + '.png'); bpy.ops.render.render(write_still=True)
