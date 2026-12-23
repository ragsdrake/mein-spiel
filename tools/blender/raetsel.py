"""Raetselsteine, Sondersteine, Hindernisse und Irrlicht fuer das Spukhotel.

  python raetsel.py final <ordner> [--only kuerbis,geist] [--samples 40]
Jedes Bild zeigt 2.4 x 2.4 Einheiten von vorn auf 200 x 200 Pixeln, der Stein sitzt in der Mitte.
"""
import argparse, os
from kit import *
import figuren as F

ap = argparse.ArgumentParser(); ap.add_argument('mode'); ap.add_argument('out'); ap.add_argument('--only'); ap.add_argument('--samples', type=int, default=40)
A = ap.parse_args(); os.makedirs(A.out, exist_ok=True)
def P(name, rgb, rough=0.28, **k): return mat('r_' + name, rgb, rough, coat=k.pop('coat', 0.6), **k)
def leucht(name, rgb, e):
    m = mat('r_' + name, rgb, 0.25, coat=0.5); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*rgb, 1); b.inputs['Emission Strength'].default_value = e; return m
weiss, schwarz = lambda: P('weiss', (0.9, 0.9, 0.92), 0.15), lambda: P('schwarz', (0.012, 0.010, 0.02), 0.15)
def platte(name, pts, d, m, loc=(0, 0, 0), bevel=0.08, rot=(0, 0, 0)):
    """Umriss in x/z mit dicken runden Kanten."""
    def f(bm):
        fa = bm.faces.new([bm.verts.new((x, 0, z)) for x, z in pts]); g = bmesh.ops.extrude_face_region(bm, geom=[fa]); bmesh.ops.translate(bm, vec=(0, d, 0), verts=[v for v in g['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = bm_obj(name, f, m, True, None, (loc[0], loc[1] - d / 2, loc[2]), rot, bevel=bevel); o.modifiers['b'].segments = 5; return o
def weich(o, n=2): m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = n; return o
def augen(y, z, dx, r, blick=0.0):
    for s in (-1, 1): ball('Auge', (r, r * 0.5, r * 1.15), (s * dx, y, z), schwarz()); ball('Glanz', r * 0.32, (s * dx + r * 0.25, y - r * 0.45, z + r * 0.42), leucht('glanz', (1, 1, 1), 1.5))

def kuerbis():
    m = P('kuerbis', (0.95, 0.24, 0.01), 0.3); n = 8; r = 1.0
    def f(bm):
        rows = []
        for j in range(33):
            t = pi * j / 32; rows.append([bm.verts.new((r * sin(t) ** 0.7 * cos(a) * (0.93 + 0.10 * abs(cos(n * a / 2)) ** 0.6), r * 0.8 * sin(t) ** 0.7 * sin(a) * (0.93 + 0.10 * abs(cos(n * a / 2)) ** 0.6), 0.82 * r * cos(t))) for a in np.linspace(0, 2 * pi, 96, endpoint=False)])
        for p, q in zip(rows, rows[1:]):
            for i in range(96): bm.faces.new((p[i], q[i], q[(i + 1) % 96], p[(i + 1) % 96]))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm_obj('K', f, m, True, None, (0, 0, -0.10)); tube('Stiel', [(0, 0, 0.62), (0.02, 0, 0.88), (0.22, -0.05, 1.02)], 0.12, P('stiel', (0.12, 0.30, 0.05)))
    g = leucht('gesicht', (1, 0.62, 0.05), 2.2)
    for s in (-1, 1): platte('A', [(-0.20, 0), (0.20, 0), (0.04 * s, 0.30)], 0.3, g, (s * 0.38, -0.76, 0.02), 0.03)
    platte('M', [(-0.58, -0.02), (-0.30, -0.14), (-0.18, -0.02), (0, -0.16), (0.18, -0.02), (0.30, -0.14), (0.58, -0.02), (0.36, -0.36), (0, -0.46), (-0.36, -0.36)], 0.3, g, (0, -0.74, -0.18), 0.03)
def geist():
    m = P('geist', (0.26, 0.56, 1.0), 0.25, sss=0.3)
    def f(X):
        k = ell(X, (0, 0, 0.18), (0.82, 0.62, 0.84)); u = cap(X, (0, 0, 0.1), (0, 0, -0.45), 0.80, 0.84); fuss = [ell(X, (x, 0, -0.78), (0.32, 0.45, 0.30)) for x in (-0.55, 0, 0.55)]
        arme = [cap(X, (s * 0.6, -0.1, 0.0), (s * 1.02, -0.25, 0.25), 0.22, 0.15) for s in (-1, 1)]; return np.maximum(smin([k, u] + fuss + arme, 0.10), np.maximum(np.abs(X[..., 1]) - 0.80, -1.0 - X[..., 2]))
    sdf_mesh('G', f, (-1.3, -0.9, -1.15), (1.3, 0.9, 1.15), 0.035, m); augen(-0.80, 0.22, 0.28, 0.15); ball('Mund', (0.10, 0.07, 0.13), (0, -0.84, -0.10), schwarz())
    for s in (-1, 1): ball('Wange', (0.12, 0.03, 0.07), (s * 0.48, -0.76, -0.02), P('wange', (1, 0.42, 0.55)))
def trank():
    gl = leucht('trank', (0.04, 0.62, 0.08), 0.15); weich(lathe('Flasche', [(0, -1.0), (0.55, -1.0), (0.86, -0.72), (0.92, -0.35), (0.70, 0.08), (0.34, 0.36), (0.30, 0.62), (0.42, 0.66), (0.42, 0.78), (0, 0.78)], gl, (0, 0, 0), 32))
    lathe('Hals', [(0.30, 0.40), (0.37, 0.44), (0.37, 0.54), (0.30, 0.58)], P('gold', (0.95, 0.55, 0.08), 0.2, metal=1.0), (0, 0, 0), 48); rod('Korken', (0, 0, 0.74), (0, 0, 1.06), 0.27, 0.32, P('kork', (0.55, 0.28, 0.12), 0.6))
    b = leucht('blase', (0.65, 1.0, 0.45), 1.0)
    for x, z, r in ((-0.38, -0.25, 0.14), (0.30, -0.52, 0.17), (0.12, -0.05, 0.10), (-0.12, -0.66, 0.10)): ball('B', r, (x, -0.80, z), b)
    ball('Glanz', (0.09, 0.03, 0.26), (-0.60, -0.62, -0.30), leucht('glanz', (1, 1, 1), 1.5), rot=(0, 0.35, 0))
def mond():
    a = np.linspace(-2.25, 2.25, 40); b = np.linspace(1.72, -1.72, 34)
    pts = [(-0.05 - 1.0 * cos(t), 1.0 * sin(t)) for t in a] + [(0.40 - 0.80 * cos(t), 0.80 * sin(t)) for t in b]
    platte('Mond', [(x + 0.12, z) for x, z in pts], 0.5, leucht('mond', (1.0, 0.50, 0.01), 0.10), (0, 0, 0), 0.16)
    ball('Auge', (0.09, 0.06, 0.12), (-0.56, -0.30, 0.18), schwarz()); ball('Wange', (0.10, 0.03, 0.07), (-0.44, -0.29, -0.10), P('mwange', (1, 0.35, 0.2)))
    st = [(0.42 * (1 if k % 2 == 0 else 0.48) * sin(k * pi / 5), 0.42 * (1 if k % 2 == 0 else 0.48) * cos(k * pi / 5)) for k in range(10)]; platte('Stern', st, 0.26, leucht('stern', (1, 0.88, 0.30), 0.7), (0.52, -0.05, 0.12), 0.07)
def fledermaus():
    m, d = P('maus', (0.40, 0.09, 0.80), 0.3), P('mausd', (0.25, 0.04, 0.55), 0.3)
    fl = [(0.30, 0.30), (0.62, 0.72), (1.12, 0.55), (1.16, -0.10), (0.98, -0.42), (0.86, -0.12), (0.66, -0.52), (0.52, -0.18), (0.30, -0.48)]
    for s in (-1, 1): platte('Fluegel', [(s * x, z) for x, z in fl], 0.18, d, (0, 0.12, 0), 0.06); platte('Ohr', [(s * 0.14, 0.40), (s * 0.60, 0.40), (s * 0.52, 0.98)], 0.26, m, (0, 0, 0), 0.08)
    ball('Koerper', (0.68, 0.55, 0.68), (0, -0.1, -0.05), m); augen(-0.60, 0.06, 0.25, 0.16)
    for s in (-1, 1): platte('Zahn', [(s * 0.05, 0), (s * 0.21, 0), (s * 0.13, -0.20)], 0.08, weiss(), (0, -0.62, -0.26), 0.02)
    tube('Mund', [(-0.24, -0.60, -0.24), (0, -0.64, -0.30), (0.24, -0.60, -0.24)], 0.03, schwarz())
def pilz():
    lathe('Stiel', [(0, -1.0), (0.42, -1.0), (0.50, -0.80), (0.38, -0.35), (0.42, 0.0), (0, 0.0)], P('pstiel', (0.95, 0.82, 0.66), 0.4), (0, 0, 0), 48)
    weich(lathe('Hut', [(0, -0.12), (0.62, -0.14), (0.98, -0.10), (1.04, 0.05), (0.92, 0.42), (0.62, 0.76), (0.28, 0.93), (0, 0.97)], P('hut', (0.90, 0.02, 0.035), 0.2), (0, 0, 0), 32))
    for x, z, r in ((0, 0.42, 0.24), (-0.58, 0.18, 0.17), (0.60, 0.22, 0.18), (-0.30, 0.76, 0.13), (0.36, 0.74, 0.12)): y = -math.sqrt(max(0.02, 1 - (x / 1.02) ** 2 - ((z + 0.05) / 1.02) ** 2)) * 0.98; ball('Punkt', (r, 0.10, r * 0.92), (x, y, z), weiss())
    augen(-0.40, -0.45, 0.17, 0.09)
def besen():  # raeumt eine Reihe
    platte('Schein', [(1.12 * cos(a), 1.12 * sin(a)) for a in np.linspace(0, 2 * pi, 48, endpoint=False)], 0.12, leucht('schein', (0.16, 0.05, 0.42), 0.25), (0, 0.35, 0), 0.05)
    rod('Stiel', (-1.05, 0, 0), (0.25, 0, 0), 0.10, 0.10, P('holz', (0.62, 0.28, 0.08), 0.4)); st = P('stroh', (1.0, 0.62, 0.10), 0.5)
    for k in range(15): a = (k - 7) / 7; tube('Halm', [(0.18, -0.05 * cos(3 * a), 0.05 * a), (0.55, -0.14 * cos(2 * a), 0.36 * a), (1.08, -0.05, 0.46 * a + 0.03 * sin(5 * k))], 0.075, st)
    torus('Band', 0.17, 0.06, (0.30, 0, 0), P('band', (0.95, 0.05, 0.35)), (0, pi / 2, 0)); torus('Band', 0.24, 0.05, (0.45, 0, 0), P('band', (0.95, 0.05, 0.35)), (0, pi / 2, 0))
def kessel():  # sprengt den Umkreis
    lathe('Kessel', [(0, -0.92), (0.45, -0.88), (0.82, -0.55), (0.92, -0.15), (0.74, 0.28), (0.90, 0.38), (0.90, 0.52), (0.68, 0.52), (0.62, 0.36), (0, 0.36)], P('eisen', (0.09, 0.08, 0.16), 0.25, metal=0.5), (0, 0, 0), 64); s = leucht('sud', (1.0, 0.30, 0.02), 1.6)
    ball('Sud', (0.66, 0.66, 0.12), (0, 0, 0.44), s)
    for x, z, r in ((-0.36, 0.60, 0.21), (0.04, 0.72, 0.28), (0.42, 0.60, 0.19), (0.22, 1.00, 0.10), (-0.24, 0.96, 0.08)): ball('B', r, (x, -0.35, z), s)
    for x in (-0.5, 0.5): rod('Fuss', (x, -0.2, -0.75), (x * 1.25, -0.25, -1.02), 0.12, 0.08, P('eisen', (0.09, 0.08, 0.16), 0.25, metal=0.5))
    platte('Mal', [(0.34 * (1 if k % 2 == 0 else 0.45) * sin(k * pi / 5), 0.34 * (1 if k % 2 == 0 else 0.45) * cos(k * pi / 5)) for k in range(10)], 0.12, s, (0, -0.90, -0.20), 0.02)
def kugel():  # sammelt eine ganze Farbe
    lathe('Fuss', [(0, -1.05), (0.70, -1.05), (0.74, -0.92), (0.46, -0.78), (0.40, -0.62), (0, -0.62)], P('gold', (0.95, 0.55, 0.08), 0.2, metal=1.0), (0, 0, 0), 64); ball('Kugel', 0.84, (0, 0, 0.14), leucht('kugel', (0.10, 0.03, 0.38), 0.15))
    for i, c in enumerate(((1, 0.25, 0.02), (1, 0.75, 0.05), (0.1, 0.9, 0.2), (0.1, 0.6, 1), (0.95, 0.05, 0.3), (0.8, 0.3, 1))): a = 2 * pi * i / 6; ball('Funke', 0.15, (0.48 * cos(a), -0.72, 0.14 + 0.48 * sin(a)), leucht(f'f{i}', c, 0.7))
    ball('Kern', 0.20, (0, -0.86, 0.14), leucht('kern', (1, 0.95, 0.8), 2.5)); ball('Glanz', (0.20, 0.05, 0.10), (-0.36, -0.68, 0.66), leucht('glanz', (1, 1, 1), 1.5), rot=(0, 0.6, 0))
def kiste(bruch=False):
    h, d = P('kiste', (0.42, 0.18, 0.06), 0.5), P('kisted', (0.26, 0.10, 0.04), 0.5)
    box('Kern', (1.9, 0.9, 1.9), (0, 0.1, 0), d, bevel=0.05)
    for i in range(4): box('Brett', (0.44, 0.10, 1.96), (-0.72 + 0.48 * i, -0.42, 0), h, (0, 0.05 * (i % 2) if bruch else 0, 0), 0.04)
    for z in (-0.82, 0.82): box('Leiste', (2.1, 0.14, 0.34), (0, -0.52, z), h, (0, 0.10 if bruch and z > 0 else 0, 0), 0.05)
    n = P('nagel', (0.7, 0.7, 0.78), 0.3, metal=1.0); [ball('Nagel', 0.07, (x, -0.61, z), n) for x in (-0.85, 0.85) for z in (-0.82, 0.82)]
    if bruch:
        for pts in ([(-0.5, 0.55), (-0.1, 0.15), (-0.28, 0.05), (0.18, -0.55), (0.02, -0.02), (0.22, 0.10)], ): platte('Riss', pts, 0.06, schwarz(), (0, -0.50, 0), 0.005)
    else: platte('Kreuz', [(-0.18, -0.4), (0.18, -0.4), (0.18, 0.4), (-0.18, 0.4)], 0.08, P('schloss', (0.95, 0.55, 0.08), 0.2, metal=1.0), (0, -0.55, 0), 0.05); ball('Loch', 0.09, (0, -0.60, 0.05), schwarz())
def spinnwebe():
    m = P('netz', (0.92, 0.92, 1.0), 0.5); N = 8
    for k in range(N): a = 2 * pi * k / N + 0.2; tube('F', [(0, 0, 0), (0.6 * cos(a), -0.02, 0.6 * sin(a)), (1.25 * cos(a), 0, 1.25 * sin(a))], 0.045, m)
    for r in (0.34, 0.66, 1.0):
        for k in range(N): a, b = 2 * pi * k / N + 0.2, 2 * pi * (k + 1) / N + 0.2; c = (a + b) / 2; tube('F', [(r * cos(a), 0, r * sin(a)), (r * 0.80 * cos(c), 0, r * 0.80 * sin(c)), (r * cos(b), 0, r * sin(b))], 0.038, m)
def irrlicht():
    m = leucht('irr', (0.10, 0.95, 0.72), 1.1)
    def f(X): return smin([ell(X, (0, 0, -0.30), (0.62, 0.55, 0.62)), cap(X, (0.0, 0, 0.0), (0.12, 0, 0.55), 0.42, 0.20), cap(X, (0.12, 0, 0.55), (-0.08, 0, 1.0), 0.18, 0.04), cap(X, (-0.35, 0, 0), (-0.55, 0, 0.42), 0.20, 0.05), cap(X, (0.40, 0, 0), (0.62, 0, 0.36), 0.18, 0.05)], 0.08)
    sdf_mesh('I', f, (-1.0, -0.8, -1.1), (1.0, 0.8, 1.1), 0.03, m); ball('Kern', (0.40, 0.2, 0.40), (0, -0.46, -0.34), leucht('kern2', (0.75, 1, 0.9), 1.8)); augen(-0.66, -0.26, 0.16, 0.09)
def mopp():
    rod('Stiel', (0.75, 0, 1.0), (-0.25, 0, -0.30), 0.08, 0.08, P('holz', (0.62, 0.28, 0.08), 0.4)); box('Kopf', (0.75, 0.3, 0.2), (-0.32, 0, -0.38), P('mrot', (0.90, 0.05, 0.20)), (0, 0.4, 0), 0.06)
    for k in range(13): u = (k - 6) / 6; tube('Faden', [(-0.32 + 0.34 * u, -0.1 * (k % 2), -0.42 - 0.14 * u), (-0.42 + 0.60 * u, -0.15, -0.72), (-0.45 + 0.85 * u, -0.05, -1.02 + 0.04 * (k % 3))], 0.10, P('fransen', (0.85, 0.92, 1.0), 0.6))

def rohr(arme):  # Kupferrohr fuer den Rohrbruch; arme: 0 oben, 1 rechts, 2 unten, 3 links. Fuellt das Feld bis zum Rand
    k, r = P('kupfer', (0.85, 0.30, 0.10), 0.22, metal=0.85), P('messing', (0.95, 0.60, 0.12), 0.2, metal=1.0)
    ri = [(0, 1), (1, 0), (0, -1), (-1, 0)]
    if len(arme) == 2 and (arme[0] + arme[1]) % 2:
        a, b = ri[arme[0]], ri[arme[1]]; tube('Bogen', [(a[0] * 1.22, 0, a[1] * 1.22), (a[0] * 0.62, 0, a[1] * 0.62), ((a[0] + b[0]) * 0.18, 0, (a[1] + b[1]) * 0.18), (b[0] * 0.62, 0, b[1] * 0.62), (b[0] * 1.22, 0, b[1] * 1.22)], 0.36, k)
    elif len(arme) == 2: rod('Rohr', (0, 0, 1.22), (0, 0, -1.22), 0.36, 0.36, k)
    else:
        for i in arme: x, z = ri[i]; rod('Rohr', (0, 0, 0), (x * 1.22, 0, z * 1.22), 0.36, 0.36, k)
        if len(arme) != 2: ball('Mitte', 0.47, (0, 0, 0), r)
    for i in arme:
        x, z = ri[i]; rod('Muffe', (x * 0.86, 0, z * 0.86), (x * 1.10, 0, z * 1.10), 0.48, 0.48, r)
def hahn():  # Anfang und Ende der Leitung
    rohr([1]); torus('Rad', 0.52, 0.11, (0, -0.55, 0), P('rad', (0.90, 0.03, 0.05), 0.25), (pi / 2, 0, 0))
    for a in (0, pi / 2): rod('Speiche', (-0.5 * cos(a), -0.55, -0.5 * sin(a)), (0.5 * cos(a), -0.55, 0.5 * sin(a)), 0.07, 0.07, P('rad', (0.90, 0.03, 0.05), 0.25))
def kerze(an=True):
    w = leucht('wachs', (1.0, 0.72, 0.38), 0.55) if an else P('wachs2', (0.42, 0.38, 0.46), 0.5)
    lathe('Teller', [(0, -1.0), (0.80, -1.0), (0.95, -0.84), (0.86, -0.80), (0.70, -0.90), (0, -0.90)], P('gold', (0.95, 0.55, 0.08), 0.2, metal=1.0), (0, 0, 0), 64); torus('Griff', 0.24, 0.07, (1.0, 0, -0.72), P('gold', (0.95, 0.55, 0.08), 0.2, metal=1.0), (pi / 2, 0, 0))
    rod('Wachs', (0, 0, -0.92), (0, 0, 0.16), 0.40, 0.37, w)
    for a, l in ((-0.9, 0.5), (-1.6, 0.75), (-2.3, 0.35)): rod('Tropfen', (0.36 * cos(a), 0.36 * sin(a), 0.14), (0.38 * cos(a), 0.38 * sin(a), 0.14 - l), 0.10, 0.08, w)
    rod('Docht', (0, 0, 0.14), (0.02, 0, 0.34), 0.035, 0.03, schwarz())
    if an: lathe('Flamme', [(0, 0.24), (0.20, 0.40), (0.24, 0.55), (0.14, 0.82), (0, 1.10)], leucht('flamme', (1.0, 0.36, 0.02), 2.4), (0, 0, 0), 32); ball('Kern', (0.11, 0.05, 0.18), (0, -0.24, 0.50), leucht('fkern', (1, 0.95, 0.6), 3))
    else: tube('Rauch', [(0.02, 0, 0.38), (-0.10, 0, 0.60), (0.10, 0, 0.82), (-0.02, 0, 1.05)], 0.05, P('rauch', (0.55, 0.52, 0.66), 0.8))
def knoblauch():  # stinkt vor sich hin und breitet sich aus (Burg Dracula)
    schale, rosa = P('knolle', (0.93, 0.88, 0.80), 0.35), P('knolle2', (0.80, 0.50, 0.70), 0.4); n = 7
    def f(bm):
        rows = []
        for j in range(41):
            t = pi * j / 40; h = -0.74 * cos(t); q = sin(t) ** 0.75; hals = max(0, (h - 0.30) / 0.44); rr = 0.98 * q * (1 - 0.45 * hals); zz = h + 0.42 * hals ** 1.6
            rows.append([bm.verts.new((rr * cos(a) * (0.86 + 0.17 * abs(cos(n * a / 2)) ** 0.5), rr * 0.8 * sin(a) * (0.86 + 0.17 * abs(cos(n * a / 2)) ** 0.5), zz - 0.18)) for a in np.linspace(0, 2 * pi, 112, endpoint=False)])
        for u, v in zip(rows, rows[1:]): [bm.faces.new((u[i], u[(i + 1) % 112], v[(i + 1) % 112], v[i])) for i in range(112)]
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm_obj('Knolle', f, schale, True)
    tube('Hals', [(0, 0, 0.50), (0.04, 0, 0.82), (0.20, 0, 1.08)], 0.13, P('stiel', (0.55, 0.75, 0.30), 0.5)); [tube('Ader', [(0.62 * s, -0.56, -0.62), (0.80 * s, -0.52, -0.15), (0.44 * s, -0.42, 0.36), (0.10 * s, -0.12, 0.62)], 0.022, rosa) for s in (-1, 1)]
    for s in (-1, 1): ball('Auge', (0.17, 0.09, 0.15), (s * 0.30, -0.80, -0.08), weiss()); ball('Pupille', 0.075, (s * 0.26, -0.88, -0.10), schwarz()); rod('Braue', (s * 0.50, -0.86, 0.20), (s * 0.12, -0.90, 0.06), 0.05, 0.05, schwarz())
    tube('Mund', [(-0.24, -0.84, -0.42), (-0.10, -0.88, -0.34), (0.06, -0.88, -0.42), (0.22, -0.84, -0.34)], 0.042, schwarz())
    for x, z, k in ((-1.0, 0.55, 1), (0.98, 0.42, -1)): tube('Dunst', [(x, 0, z), (x + 0.10 * k, 0, z + 0.18), (x - 0.08 * k, 0, z + 0.34), (x + 0.06 * k, 0, z + 0.52)], 0.055, leucht('dunst', (0.45, 0.85, 0.10), 0.6))

cam = bpy.data.cameras.new('K'); co = bpy.data.objects.new('K', cam); col.objects.link(co); sc.camera = co; cam.type = 'ORTHO'; cam.ortho_scale = 2.4; co.location = (0, -10, 0.9); aim(co, (0, 0, 0))
w = bpy.data.worlds.new('Welt'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.55, 0.55, 0.75, 1); bg.inputs[1].default_value = 0.9
for loc, e, c, s in (((-3, -5, 5), 520, (1, 0.96, 0.9), 2.5), ((4, -4, -1), 120, (0.8, 0.7, 1), 2), ((1, 4, 5), 300, (0.8, 0.7, 1), 2)): aim(lamp(loc, e, c, s, 'AREA'), (0, 0, 0))
render_setup(A.samples); sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0; sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.render.resolution_x = sc.render.resolution_y = 200
keep = set(bpy.data.objects)
jobs = {f.__name__: f for f in (kuerbis, geist, trank, mond, fledermaus, pilz, besen, kessel, kugel, kiste, spinnwebe, irrlicht, mopp)}; jobs['kiste-bruch'] = lambda: kiste(True)
jobs.update({'rohr-i': lambda: rohr([0, 2]), 'rohr-l': lambda: rohr([0, 1]), 'rohr-t': lambda: rohr([0, 1, 3]), 'hahn': hahn, 'kerze': kerze, 'kerze-aus': lambda: kerze(False), 'knoblauch': knoblauch})
for name, make in jobs.items():
    if A.only and name not in A.only.split(','): continue
    make(); sc.render.filepath = os.path.abspath(f'{A.out}/{name}.png'); bpy.ops.render.render(write_still=True)
    for o in set(bpy.data.objects) - keep: bpy.data.objects.remove(o, do_unlink=True)
