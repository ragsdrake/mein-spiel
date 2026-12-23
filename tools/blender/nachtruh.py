"""Spukhotel Nachtruh als aufgeschnittenes Haus (Greybox und fertiger Render).

  python nachtruh.py grey  <bild.png> [--size 540x960] [--samples 16] [--crop x0,x1,y0,y1]
  python nachtruh.py final <bild.png> ...        --save haus.blend speichert zusaetzlich die Blender-Datei
Masse: 1 Einheit = etwa 1 m. x nach rechts, y nach hinten, z nach oben. Vorderkante des Hauses y = -1, Rueckwand y = 1.
"""
import argparse, os
from kit import *

ap = argparse.ArgumentParser()
ap.add_argument('mode', choices=['grey', 'final']); ap.add_argument('out'); ap.add_argument('--size', default='540x960')
ap.add_argument('--samples', type=int); ap.add_argument('--crop'); ap.add_argument('--save'); ap.add_argument('--no-chars', action='store_true')
ap.add_argument('--gruppen', action='store_true', help='statt des Bildes: Farbnummern je Raum und Herricht-Schritt (siehe schritte.py)')
ap.add_argument('--ruine', choices=['basis', 'voll'], help='Haus nach der Sturmnacht, ohne oder mit Truemmern (siehe ruine.py)')
ap.add_argument('--hotel', choices=['tag', 'nacht', 'burg'], help='statt Nachtruh das Menschenhotel Sonnenschein (siehe sonnenhotel.py) oder Burg Dracula (siehe burg.py)')
ap.add_argument('--vorhang', choices=['auf', 'zu'], default='auf', help='nur Burg: Fenstervorhaenge')
A = ap.parse_args()
random.seed(7); R = random.uniform
FRONT, BACK = -1.0, 1.0

# ================================================================ Material
def vary(m, amt=0.25):
    """Jedes Brett / jeder Stein bekommt eine eigene Helligkeit."""
    if GREY or m.get('vary'): return m
    m['vary'] = 1; nt = m.node_tree; b = nt.nodes['Principled BSDF']; inp = b.inputs['Base Color']
    ge = nt.nodes.new('ShaderNodeNewGeometry'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 1 - amt; mr.inputs['To Max'].default_value = 1 + amt
    hs = nt.nodes.new('ShaderNodeHueSaturation'); nt.links.new(ge.outputs['Random Per Island'], mr.inputs['Value']); nt.links.new(mr.outputs[0], hs.inputs['Value'])
    if inp.links: nt.links.new(inp.links[0].from_socket, hs.inputs['Color'])
    else: hs.inputs['Color'].default_value = inp.default_value
    nt.links.new(hs.outputs[0], inp); return m
def tint(name, rgb, dark=0.45, scale=4, stretch=(1, 1, 1), rough=0.7, bump=0.4, amt=0.22, **k):
    return vary(mat(name, rgb, rough, noise=(tuple(c * dark for c in rgb), scale, stretch), bump=bump, **k), amt)
wood = lambda: tint('holz', (0.27, 0.115, 0.05), scale=5, stretch=(1, 1, 7), rough=0.5)
woodx = lambda: tint('holzquer', (0.27, 0.115, 0.05), scale=5, stretch=(7 * 0 + 0.8, 5, 5), rough=0.5)
beam = lambda: tint('balken', (0.17, 0.085, 0.075), scale=4, stretch=(0.7, 3, 3), rough=0.6)
beamv = lambda: tint('balkenv', (0.17, 0.085, 0.075), scale=4, stretch=(3, 3, 0.7), rough=0.6)
stone = lambda: tint('mauer', (0.20, 0.165, 0.25), scale=5, rough=0.85, bump=0.6)
iron = lambda: mat('eisen', (0.035, 0.032, 0.05), 0.4, 0.7)
gold = lambda: mat('gold', (0.83, 0.47, 0.11), 0.28, 1.0)
bone = lambda: mat('knochen', (0.72, 0.62, 0.47), 0.5, sss=0.15)
wax = lambda: mat('wachs', (0.80, 0.62, 0.42), 0.5, sss=0.4)
green = lambda: mat('blatt', (0.08, 0.17, 0.05), 0.6)
def cloth(name, rgb): return mat('stoff_' + name, rgb, 0.85, noise=(tuple(c * 0.75 for c in rgb), 6, (1, 1, 1)), bump=0.12)
def glow(name, rgb, e):
    c = rgb if GREY else tuple(v ** 2.1 for v in rgb)  # AgX bleicht aus, deshalb kraeftiger ansetzen
    return mat('fl_' + name, c, emit=(0.5 if GREY else e * 0.95), glow=not GREY)
def slime(name, rgb, e=0.5):
    m = mat('schleim_' + name, rgb, 0.12, coat=1, sss=0.3)
    if not GREY: b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*rgb, 1); b.inputs['Emission Strength'].default_value = e
    return m

# ================================================================ Bauteile
def many(name, items, m, bevel=0.015):
    """Viele Quader (Groesse, Ort, Drehung um y) als ein Objekt."""
    def f(bm):
        for size, loc, rot in items:
            M = Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, 'Y') @ Matrix.Diagonal((*size, 1)); bmesh.ops.create_cube(bm, size=1, matrix=M)
    return bm_obj(name, f, m, False, bevel=bevel)
def shape(name, pts, depth, loc, m, rot=(0, 0, 0), bevel=0.02, parent=None):
    """Umriss in x/z, nach hinten (+y) ausgezogen."""
    def f(bm):
        fa = bm.faces.new([bm.verts.new((x, 0, z)) for x, z in pts]); g = bmesh.ops.extrude_face_region(bm, geom=[fa])
        bmesh.ops.translate(bm, vec=(0, depth, 0), verts=[v for v in g['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm_obj(name, f, m, False, parent, loc, rot, bevel=bevel)
def arch(w, h, n=14, point=0.0):
    r = w / 2; s = h - r * (1 + point); return [(-r, 0), (r, 0)] + [(r * cos(a), s + r * sin(a) * (1 + point)) for a in np.linspace(0, pi, n)]
def arch_frame(w, h, t, depth, loc, m, point=0.0):
    """Bogenrahmen aus einzelnen Steinen."""
    o, i = arch(w + 2 * t, h + t, 14, point), arch(w, h, 14, point); O, I = [o[0]] + o[:1:-1] + [o[1]], [i[0]] + i[:1:-1] + [i[1]]
    def f(bm):
        for k in range(len(O) - 1):
            if (V(O[k]) - V(O[k + 1])).length < 1e-4: continue
            q = [bm.verts.new((x, y, z)) for y in (0, depth) for x, z in (O[k], O[k + 1], I[k + 1], I[k])]
            for idx in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)): bm.faces.new([q[j] for j in idx])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm_obj('Bogen', f, m, False, None, loc, bevel=0.018)
def bricks(x0, x1, z0, z1, y, m, bw=0.46, bh=0.25, keep=1.0, d=0.10):
    it = []; z = z0; r = 0
    while z < z1 - 0.03:
        h = min(bh, z1 - z); x = x0 - (r % 2) * bw * 0.5
        while x < x1:
            w = bw * R(0.8, 1.2); a, b = max(x, x0), min(x + w, x1); x += w
            if b - a > 0.06 and random.random() < keep: it.append(((b - a - 0.018, d + R(-0.03, 0.03), h - 0.018), ((a + b) / 2, y, z + h / 2), R(-0.012, 0.012)))
        z += h; r += 1
    if it: many('Mauerwerk', it, m, 0.022)
def door(x, z, m, w=0.72, h=1.45, light=(1, 0.55, 0.2), open_=False, plaque=True, frame=None):
    arch_frame(w, h, 0.13, 0.16, (x, BACK - 0.16, z), frame or stone(), 0.15)
    if not open_: shape('Durchgang', arch(w, h, 14, 0.15), 0.02, (x, BACK - 0.02, z), mat('dunkel', (0.01, 0.008, 0.015), 0.9), bevel=0)
    if not open_:
        shape('Tuerblatt', arch(w - 0.03, h - 0.02, 14, 0.15), 0.05, (x, BACK - 0.09, z), m, bevel=0.012)
        for dz in (0.28, 0.98): box('Band', (w * 0.8, 0.03, 0.055), (x, BACK - 0.10, z + dz), iron(), bevel=0.008)
        torus('Tuerring', 0.055, 0.013, (x + w * 0.27, BACK - 0.13, z + 0.66), gold(), (pi / 2, 0, 0))
    if plaque: shape('Schild', arch(0.24, 0.24, 10), 0.03, (x, BACK - 0.19, z + h + 0.03), gold(), bevel=0.008)
def window(x, z, w, h, rgb, e, point=0.3, y=BACK - 0.05, frame=None):
    shape('Scheibe', arch(w, h, 14, point), 0.02, (x, y, z), glow('fenster%.2f%.2f%.2f' % rgb, rgb, e), bevel=0)
    arch_frame(w, h, 0.09, 0.12, (x, y - 0.10, z), frame or beamv(), point)
    many('Sprossen', [((0.035, 0.04, h - 0.04), (x, y - 0.03, z + h / 2), 0)] + [((w, 0.04, 0.035), (x, y - 0.03, z + h * k), 0) for k in (0.33, 0.62)], beamv(), 0.008)
LAMPS = []
def light(loc, e, rgb=(1, 0.55, 0.22), r=0.08):
    if not GREY: LAMPS.append(lamp(loc, e * (1.9 if r >= 0.2 else 1.15), rgb, r))
def candle(x, y, z, h=0.16, r=0.035, e=5, rgb=(1, 0.52, 0.18)):
    rod('Kerze', (x, y, z), (x, y, z + h), r, r * 0.9, wax()); flame(x, y, z + h + 0.005, h * 0.62 + 0.03); light((x, y - 0.10, z + h + 0.12), e, rgb, 0.04)
def lantern(x, y, z, s=1.0, e=9, hang=0.0, rgb=(1, 0.52, 0.16)):
    m = iron(); b = 0.085 * s
    if hang: rod('Kette', (x, y, z + 0.34 * s), (x, y, z + 0.34 * s + hang), 0.010, 0.010, m)
    box('LampeUnten', (b * 2.4, b * 2.4, 0.035 * s), (x, y, z), m, bevel=0.008); box('LampeOben', (b * 2.4, b * 2.4, 0.03 * s), (x, y, z + 0.25 * s), m, bevel=0.008)
    rod('LampeHut', (x, y, z + 0.26 * s), (x, y, z + 0.36 * s), b * 1.3, b * 0.2, m, seg=4)
    many('LampeStab', [((0.014 * s, 0.014 * s, 0.24 * s), (x + i * b, y + j * b, z + 0.125 * s), 0) for i in (-1, 1) for j in (-1, 1)], m, 0.002)
    box('LampeGlas', (b * 1.7, b * 1.7, 0.21 * s), (x, y, z + 0.125 * s), glow('laterne%.2f' % rgb[0], rgb, 0.95), bevel=0.01); light((x, y - 0.16 * s, z + 0.12 * s), e, rgb, 0.06)
def bottle(x, y, z, k, rgb, e=0.0):
    b = 0.06 * k; h = R(0.17, 0.27) * k
    lathe('Flasche', [(0, 0), (b, 0), (b * 1.05, 0.02), (b, h * 0.6), (b * 0.42, h * 0.8), (b * 0.42, h), (b * 0.55, h), (0, h + 0.015)], slime('g%.2f%.2f%.2f' % rgb, rgb, e), (x, y, z), 20)
    rod('Korken', (x, y, z + h), (x, y, z + h + 0.05 * k), b * 0.36, b * 0.42, mat('korken', (0.35, 0.18, 0.08)))
GLAS = [((0.06, 0.42, 0.12), 0.5), ((0.75, 0.22, 0.03), 0.35), ((0.08, 0.25, 0.40), 0.1), ((0.40, 0.08, 0.32), 0.1), ((0.05, 0.45, 0.42), 0.4)]
def shelf(x0, x1, z, y=BACK - 0.22, k=1.0, what='flaschen'):
    box('Regal', (x1 - x0, 0.30, 0.05), ((x0 + x1) / 2, y, z), woodx())
    for x in (x0 + 0.12, x1 - 0.12): box('Winkel', (0.05, 0.22, 0.14), (x, y + 0.03, z - 0.09), wood(), bevel=0.01)
    if GREY: many('RegalDinge', [((0.10, 0.12, 0.2), (x, y, z + 0.13), 0) for x in np.arange(x0 + 0.12, x1 - 0.05, 0.2)], bone()); return
    x = x0 + 0.10
    while x < x1 - 0.06:
        if what == 'flaschen': c = random.choice(GLAS); bottle(x, y, z + 0.025, k, *c); x += R(0.14, 0.19) * k
        else:
            w, h = R(0.05, 0.085), R(0.2, 0.3); box('Buch', (w, 0.17, h), (x, y, z + 0.025 + h / 2), mat(*random.choice([('b1', (0.35, 0.05, 0.05)), ('b2', (0.07, 0.17, 0.16)), ('b3', (0.24, 0.09, 0.28)), ('b4', (0.45, 0.25, 0.07))]), 0.6), (0, R(-0.05, 0.05), 0), 0.008); x += w + 0.006
def picture(x, z, w, h, rgb, skull=True):
    box('Rahmen', (w + 0.1, 0.05, h + 0.1), (x, BACK - 0.05, z), gold(), (0, R(-0.05, 0.05), 0)); box('Bild', (w, 0.02, h), (x, BACK - 0.08, z), mat('bild%.2f' % rgb[0], rgb, 0.7), bevel=0)
    if skull: skull_deco(x, BACK - 0.10, z, w * 0.30)
def skull_deco(x, y, z, r, m=None):
    b = m or bone(); ball('Schaedel', (r, r * 0.5, r * 0.88), (x, y, z + r * 0.15), b); box('Kiefer', (r * 1.0, r * 0.5, r * 0.55), (x, y - 0.005, z - r * 0.7), b, bevel=r * 0.12)
    for s in (-1, 1): ball('Hoehle', (r * 0.27, r * 0.2, r * 0.30), (x + s * r * 0.40, y - r * 0.42, z + r * 0.05), mat('dunkel', (0.01, 0.008, 0.015), 0.9))
def web(x, z, r, a0, a1, y=BACK - 0.06, n=5):
    if GREY: return
    m = mat('spinnweb', (0.75, 0.75, 0.85), 0.6, emit=0.05); ang = np.linspace(a0, a1, n)
    for a in ang: tube('Faden', [(x, y, z), (x + r * 0.5 * cos(a), y - 0.01, z + r * 0.5 * sin(a)), (x + r * cos(a), y, z + r * sin(a))], 0.005, m)
    for k in (0.35, 0.6, 0.85):
        for a, b in zip(ang, ang[1:]): c = (a + b) / 2; tube('Faden', [(x + r * k * cos(a), y, z + r * k * sin(a)), (x + r * k * 0.86 * cos(c), y, z + r * k * 0.86 * sin(c)), (x + r * k * cos(b), y, z + r * k * sin(b))], 0.004, m)
def curtain(x, z0, z1, w, m, y=BACK - 0.14, side=1, folds=5):
    def f(bm):
        N_, M_ = 8 * folds, 14; g = []
        for j in range(M_ + 1):
            v = j / M_; pinch = 1 - 0.45 * math.exp(-((v - 0.38) / 0.16) ** 2); g.append([bm.verts.new(((-side * w / 2) + side * w * pinch * i / N_, 0.045 * sin(2 * pi * folds * i / N_) - 0.02 * sin(3 * v), z0 + (z1 - z0) * v)) for i in range(N_ + 1)])
        for j in range(M_):
            for i in range(N_): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    o = bm_obj('Vorhang', f, m, True, None, (x, y, 0)); sm = o.modifiers.new('s', 'SOLIDIFY'); sm.thickness = 0.02; return o
def chandelier(x, y, z, r, n, top, e=6):
    m = iron(); rod('Kette', (x, y, z), (x, y, top), 0.014, 0.014, m); torus('Reif', r, 0.022, (x, y, z), m)
    for i in range(n): a = 2 * pi * (i + 0.5) / n; rod('Arm', (x, y, z + 0.22), (x + r * cos(a), y + r * sin(a), z), 0.012, 0.012, m); candle(x + r * cos(a), y + r * sin(a) * 1.0, z, 0.10, 0.028, e if i % 2 == 0 else 0)
def plant(x, y, z, s=1.0, rgb=(0.08, 0.17, 0.05)):
    lathe('Topf', [(0, 0), (0.11 * s, 0), (0.15 * s, 0.22 * s), (0.17 * s, 0.24 * s), (0.13 * s, 0.24 * s), (0, 0.2 * s)], mat('ton', (0.33, 0.12, 0.07), 0.6), (x, y, z), 24)
    for i in range(12 if not GREY else 4): a = 2.4 * i; l = R(0.25, 0.42) * s; tube('Halm', [(x, y, z + 0.2 * s), (x + 0.5 * l * cos(a), y + 0.3 * l * sin(a), z + 0.2 * s + l * 0.9), (x + l * cos(a), y + 0.6 * l * sin(a), z + 0.2 * s + l * R(0.5, 0.95))], 0.022 * s, mat('pfl%.2f' % rgb[0], rgb, 0.6))
def pumpkin(x, y, z, r, face=True, squash=0.78, lit=1.0):
    m = mat('kuerbis', (0.78, 0.22, 0.02), 0.42, noise=((0.52, 0.11, 0.01), 3, (1, 1, 0.4)), bump=0.15, coat=0.3, sss=0.1); n = 10
    def f(bm):
        U, W_ = 80, 24; rows = []
        for j in range(W_ + 1):
            t = pi * j / W_; rows.append([bm.verts.new((r * sin(t) ** 0.8 * cos(a) * (1 + 0.075 * abs(cos(n * a / 2)) ** 0.7), r * sin(t) ** 0.8 * sin(a) * (1 + 0.075 * abs(cos(n * a / 2)) ** 0.7), r * squash * (cos(t) - 0.16 * math.exp(-(t / 0.35) ** 2)))) for a in np.linspace(0, 2 * pi, U, endpoint=False)])
        for p, q in zip(rows, rows[1:]):
            for i in range(U): bm.faces.new((p[i], q[i], q[(i + 1) % U], p[(i + 1) % U]))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm_obj('Kuerbis', f, m, True, None, (x, y, z + r * squash)); tube('Stiel', [(x, y, z + r * squash * 1.7), (x + 0.02, y, z + r * squash * 2.0), (x + r * 0.16, y - 0.02, z + r * squash * 2.18)], r * 0.09, green())
    if face:
        g = glow('kuerbisgesicht', (1, 0.42, 0.0), 1.25); Y = y - r * 1.10; c = z + r * squash
        for s in (-1, 1): shape('Auge', [(-0.17 * r, 0), (0.17 * r, 0), (0.03 * r * s, 0.27 * r)], 0.25 * r, (x + s * 0.36 * r, Y + 0.02 * r, c + 0.12 * r), g, bevel=0)
        shape('Nase', [(-0.07 * r, 0), (0.07 * r, 0), (0, 0.13 * r)], 0.2 * r, (x, Y - 0.01 * r, c - 0.03 * r), g, bevel=0)
        up = [(-0.62, 0.02), (-0.42, -0.10), (-0.36, -0.20), (-0.28, -0.13), (0.0, -0.17), (0.28, -0.13), (0.36, -0.20), (0.42, -0.10), (0.62, 0.02)]; lo = [(0.42, -0.30), (0.18, -0.42), (0.12, -0.32), (0.02, -0.44), (-0.18, -0.42), (-0.42, -0.30)]
        shape('Mund', [(px * r, pz * r) for px, pz in up + lo], 0.42 * r, (x, Y + 0.03 * r, c - 0.10 * r), g, bevel=0); light((x, Y - 0.55, c + 0.1), 6 * lit * (r / 0.3), (1, 0.45, 0.08), 0.1)
def blanket(loc, size, m, parent=None):
    b = box('Decke', size, loc, m, bevel=min(size) * 0.45, parent=parent); b.modifiers['b'].segments = 6; [setattr(p, 'use_smooth', True) for p in b.data.polygons]; return b

# ================================================================ Haus
#          Name            x0    x1    z0    Hoehe
ROOMS = {'empfang':      (-3.40, 0.62, 0.62, 2.62), 'bar':     (0.78, 3.40, 0.62, 2.62),
         'gruft1':       (-3.40, -0.20, 3.40, 2.32), 'gruft2':  (-0.04, 3.40, 3.40, 2.32),
         'mondschein':   (-3.40, 0.55, 5.88, 2.32), 'spinnweben': (0.71, 3.40, 5.88, 2.32),
         'bibliothek':   (-3.40, -0.50, 8.36, 2.32), 'nebelbad': (-0.34, 3.40, 8.36, 2.32),
         'koenigsgruft': (-3.40, 0.86, 10.84, 2.40), 'turm':    (1.16, 3.52, 10.84, 2.66)}
def room(name, wall, floor, hole=None):
    x0, x1, z0, h = ROOMS[name]; w = x1 - x0; xc = (x0 + x1) / 2
    if not hole: box('Rueckwand', (w + 0.1, 0.12, h + 0.1), (xc, BACK + 0.06, z0 + h / 2), wall, bevel=0)
    else:
        hx, hw, hh = hole; a, b = x0 - 0.05, x1 + 0.05
        for p, q, zl, zh in ((a, hx - hw / 2, 0, h + 0.05), (hx + hw / 2, b, 0, h + 0.05), (hx - hw / 2, hx + hw / 2, hh, h + 0.05)): box('Rueckwand', (q - p, 0.12, zh - zl), ((p + q) / 2, BACK + 0.06, z0 + (zl + zh) / 2), wall, bevel=0)
        ar = arch(hw, hh, 14, 0.15)[2:]
        for part, cx in ((ar[:7], hw / 2), (ar[7:], -hw / 2)): shape('Zwickel', part + ([(0, hh), (cx, hh)] if cx > 0 else [(cx, hh), (0, hh)][::1]), 0.12, (hx, BACK, z0), wall, bevel=0)
        # Treppe nach oben mit warmem Licht
        for s in (-1, 1): box('Flurwand', (0.06, 2.4, h + 1.2), (hx + s * (hw / 2 + 0.05), BACK + 1.3, z0 + h / 2 + 0.6), tint('flurwand', (0.42, 0.20, 0.10), scale=2, amt=0), bevel=0)
        box('Flurende', (hw + 0.2, 0.06, h + 1.2), (hx, BACK + 2.45, z0 + h / 2 + 0.6), tint('flurwand', (0.42, 0.20, 0.10), scale=2, amt=0), bevel=0)
        many('Treppe', [((hw, 0.24, 0.17), (hx, BACK + 0.30 + 0.22 * i, z0 + 0.08 + 0.17 * i), 0) for i in range(9)], tint('treppe', (0.34, 0.15, 0.07), scale=5, stretch=(1, 5, 5)), 0.015); many('Laeufer', [((hw * 0.55, 0.245, 0.175), (hx, BACK + 0.295 + 0.22 * i, z0 + 0.083 + 0.17 * i), 0) for i in range(9)], cloth('rot', (0.42, 0.04, 0.06)), 0.012)
        light((hx, BACK + 0.45, z0 + 1.55), 24, (1, 0.60, 0.25), 0.12)
    for x in (x0 - 0.02, x1 + 0.02): box('Seitenwand', (0.04, 2.0, h + 0.04), (x, 0, z0 + h / 2), wall, bevel=0)
    n = max(4, round(w / 0.27)); many('Dielen', [((w / n - 0.012, 2.04, 0.05), (x0 + w * (i + 0.5) / n, 0, z0 - 0.025), 0) for i in range(n)], floor, 0.008)
    box('Decke', (w, 2.0, 0.05), (xc, 0, z0 + h + 0.02), wood(), bevel=0)
    many('Deckenbalken', [((0.11, 1.95, 0.12), (x0 + w * k, 0.02, z0 + h - 0.05), 0) for k in np.linspace(0.12, 0.88, max(3, round(w / 0.9)))], wood(), 0.015)
    many('Leiste', [((q - p, 0.05, 0.13), ((p + q) / 2, BACK - 0.02, z0 + 0.065), 0) for p, q in ([(x0, x1)] if not hole else [(x0, hole[0] - hole[1] / 2), (hole[0] + hole[1] / 2, x1)])], woodx(), 0.012)
    return x0, x1, z0, h
def panels(x0, x1, z0, h, m, hole=None):
    if hole: panels(x0, hole[0] - hole[1] / 2 - 0.05, z0, h, m); panels(hole[0] + hole[1] / 2 + 0.05, x1, z0, h, m); return
    n = max(3, round((x1 - x0) / 0.24)); d = (x1 - x0) / n
    many('Taefelung', [((d - 0.014, 0.05, h), (x0 + d * (i + 0.5), BACK - 0.01, z0 + h / 2), 0) for i in range(n)], m, 0.01); box('Taefelleiste', (x1 - x0, 0.09, 0.06), ((x0 + x1) / 2, BACK - 0.03, z0 + h + 0.02), woodx(), bevel=0.012)
def stripes(x0, x1, z0, z1, m, w=0.20):
    many('Tapete', [((w * 0.5, 0.012, z1 - z0), (x, BACK - 0.004, (z0 + z1) / 2), 0) for x in np.arange(x0 + w / 2, x1, w)], m, 0)

def house():
    st, bm_, bv = stone(), beam(), beamv()
    # Aussenmauern, Geschossbalken, Pfosten zwischen den Raeumen
    for s in (-1, 1):
        top = 13.28 if s < 0 else 10.68
        box('Aussenmauer', (0.28, 2.1, top - 0.1), (s * 3.56, 0.02, top / 2), st, bevel=0)
        if not GREY:
            it = []; z = 0.1; r = 0
            while z < top - 0.1: h = 0.27; it.append(((0.33 + 0.07 * (r % 2), 0.22, h - 0.02), (s * 3.55, FRONT - 0.03, z + h / 2), R(-0.015, 0.015))); z += h; r += 1
            many('Ecksteine', it, st, 0.03)
    for z, a, b in ((3.32, -3.62, 3.62), (5.80, -3.62, 3.62), (8.28, -3.62, 3.62), (10.76, -3.62, 3.70), (13.34, -3.72, 1.00)):
        box('Geschossbalken', (b - a + 0.12, 0.26, 0.20), ((a + b) / 2, FRONT - 0.03, z), bm_, (0, R(-0.004, 0.004), 0), 0.035); box('Geschossdecke', (b - a, 1.98, 0.14), ((a + b) / 2, 0.05, z - 0.01), bm_, bevel=0)
        if not GREY: many('Balkenkoepfe', [((0.15, 0.10, 0.15), (x, FRONT - 0.17, z - 0.01), 0) for x in np.arange(a + 0.3, b - 0.1, 0.62)], bv, 0.02)
    for x, z, h in ((0.70, 0.62, 2.62), (-0.12, 3.40, 2.32), (0.63, 5.88, 2.32), (-0.42, 8.36, 2.32), (1.01, 10.84, 2.42)):
        box('Pfosten', (0.20, 0.24, h), (x, FRONT - 0.01, z + h / 2), bv, bevel=0.03); box('Trennwand', (0.10, 1.9, h), (x, 0.02, z + h / 2), bv, bevel=0)
        for s in (-1, 1): shape('Strebe', [(0, 0), (0.34, 0.34), (0.24, 0.34), (0, 0.10)] if s > 0 else [(0, 0), (0, 0.10), (-0.24, 0.34), (-0.34, 0.34)], 0.10, (x + s * 0.09, FRONT - 0.06, z + h - 0.36), bv, bevel=0.012)
    box('Sockel', (7.5, 2.4, 0.56), (0, 0, 0.30), st, bevel=0.03)
    if not GREY: bricks(-3.72, 3.72, 0.02, 0.56, FRONT - 0.20, st, 0.5, 0.27, d=0.12)
    roof()
def roof():
    tile = tint('ziegel', (0.27, 0.085, 0.30), dark=0.5, scale=3, rough=0.55, amt=0.35); bv = beamv()
    # Giebel mit offenem Dachboden: Spuk-Orgel
    L, Rr, zb, apex = -3.95, 1.22, 13.38, (-1.37, 16.10)
    def slope(x0, z0, x1, z1):
        P, Q = V((x0, 0, z0)), V((x1, 0, z1)); d = Q - P; ang = -math.atan2(d.z, d.x); n = 11; it = []
        sag = lambda t: -0.20 * sin(pi * t)
        for i in range(n):
            t = (i + 0.35) / n; c = P + d * t + V((0, 0, sag(t))); slope_ = d + V((0, 0, -0.20 * pi * cos(pi * t))); a = -math.atan2(slope_.z, slope_.x)
            for j in range(7 if not GREY else 1):
                yy = (-1.25 + 0.38 * j + (0.19 if i % 2 else 0)) if not GREY else 0.05; it.append(((d.length / n * 1.5, 0.365 if not GREY else 2.6, 0.055), (c.x + R(-0.01, 0.01), yy, c.z + R(0, 0.02) + 0.05), a + (0.07 if x1 > x0 else -0.07) * 1))
        many('Dachziegel', it, tile, 0.018)
        it = []
        for i in range(n): t = (i + 0.5) / n; c = P + d * t + V((0, 0, sag(t))); s_ = d + V((0, 0, -0.2 * pi * cos(pi * t))); it.append(((d.length / n * 1.12, 0.16, 0.19), (c.x, FRONT - 0.20, c.z - 0.07), -math.atan2(s_.z, s_.x)))
        many('Ortgang', it, beam(), 0.02)
    slope(L, zb, *apex); slope(Rr, zb, *apex)
    pts = [(L - 0.02, 0), (Rr + 0.02, 0), (apex[0] + 1.42, 1.13), (apex[0] + 0.70, 2.00), (apex[0], 2.80), (apex[0] - 0.70, 2.00), (apex[0] - 1.42, 1.13)]
    shape('Giebelwand', pts, 0.08, (0, BACK - 0.02, zb), tint('giebelwand', (0.22, 0.11, 0.13), scale=5, stretch=(4, 1, 0.8)), bevel=0)
    rod('Spitze', (apex[0], FRONT - 0.15, apex[1] - 0.05), (apex[0], FRONT - 0.15, apex[1] + 0.55), 0.05, 0.008, iron()); ball('Kugel', 0.08, (apex[0], FRONT - 0.15, apex[1] + 0.16), gold())
    # Orgel
    ox, oz = apex[0], zb + 0.06; w = wood()
    box('Orgelkasten', (1.35, 0.5, 0.62), (ox, 0.45, oz + 0.31), w, bevel=0.03); box('Tastatur', (0.95, 0.26, 0.06), (ox, 0.12, oz + 0.55), bone(), bevel=0.01); box('Pult', (0.95, 0.30, 0.05), (ox, 0.14, oz + 0.49), w)
    if not GREY: many('Tasten', [((0.026, 0.13, 0.03), (ox - 0.42 + 0.07 * i, 0.10, oz + 0.595), 0) for i in range(13) if i % 7 not in (2, 6)], mat('schwarz', (0.01, 0.01, 0.015), 0.3), 0.004)
    for i in range(9): h = 1.55 - 0.20 * abs(i - 4); x = ox - 0.56 + 0.14 * i; rod('Pfeife', (x, 0.5, oz + 0.62), (x, 0.5, oz + 0.40 + h), 0.055, 0.055, gold()); box('Labium', (0.05, 0.02, 0.05), (x, 0.44, oz + 0.80), mat('dunkel', (0.01, 0.008, 0.015), 0.9), bevel=0)
    box('Hocker', (0.5, 0.26, 0.07), (ox, -0.30, oz + 0.32), cloth('rot', (0.42, 0.04, 0.06))); [rod('Bein', (ox + s * 0.2, -0.3, oz), (ox + s * 0.17, -0.3, oz + 0.3), 0.025, 0.03, w) for s in (-1, 1)]
    for s in (-1, 1): candle(ox + s * 0.55, 0.30, oz + 0.62, 0.15, e=7)
    for x, s, h in ((-2.9, 0.42, 0.34), (0.15, 0.5, 0.36), (-2.45, 0.32, 0.26)): box('Truhe', (s, 0.4, h), (x, 0.4, zb + h / 2 + 0.03), w); box('Beschlag', (s + 0.02, 0.42, 0.04), (x, 0.4, zb + h * 0.66), gold(), bevel=0.005)
    web(-0.62, zb + 1.32, 0.55, -pi * 0.98, -pi * 0.42, 0.8); light((ox, -0.55, zb + 1.35), 26, (0.55, 0.42, 1.0), 0.2)
    # Turm: runder Erker mit Spitzdach
    tx, tz = 2.34, ROOMS['turm'][2]; top = tz + 2.72
    for s, x in ((1, 3.68),): box('Turmwand', (0.20, 2.1, 2.72), (x, 0.02, tz + 1.36), stone(), bevel=0)
    if not GREY:
        for x in (3.68,): many('Turmsteine', [((0.25 + 0.06 * (i % 2), 0.22, 0.25), (x, FRONT - 0.02, tz + 0.135 + 0.27 * i), R(-0.015, 0.015)) for i in range(10)], stone(), 0.03)
    box('Turmkranz', (2.86, 2.3, 0.18), (tx + 0.01, 0, top + 0.05), beam(), bevel=0.04)
    prof = [(1.72, 0.0), (1.42, 0.30), (1.10, 0.85), (0.72, 1.62), (0.36, 2.45), (0.06, 3.15)]
    if GREY: lathe('Turmdach', prof + [(0, 3.2)], tile, (tx, 0, top + 0.1), 12)
    else:
        lathe('Turmdach', [(r - 0.05, z) for r, z in prof] + [(0, 3.1)], tile, (tx, 0, top + 0.1), 32)
        def tiles(bm):
            H = np.linspace(0.0, 2.95, 17)
            for k, h in enumerate(H):
                r = np.interp(h, [p[1] for p in prof], [p[0] for p in prof]); r2 = np.interp(h + 0.2, [p[1] for p in prof], [p[0] for p in prof]); n = max(7, int(2 * pi * r / 0.30)); tilt = math.atan2(r - r2, 0.2)
                for i in range(n): a = 2 * pi * (i + 0.5 * (k % 2)) / n; M = Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((r, 0, h + 0.09)) @ Matrix.Rotation(-tilt * 1.0 + 0.10, 4, 'Y') @ Matrix.Diagonal((0.05, 2 * pi * r / n * 0.95, 0.27, 1)); bmesh.ops.create_cube(bm, size=1, matrix=M)
        bm_obj('Turmziegel', tiles, tile, False, None, (tx, 0, top + 0.1), bevel=0.016)
    rod('Turmspitze', (tx, 0, top + 3.1), (tx, 0, top + 3.85), 0.045, 0.006, iron()); ball('Turmkugel', 0.085, (tx, 0, top + 3.32), gold())

# ================================================================ Raeume
def coffin_pts(L, W): return [(-L / 2, -W * 0.30), (-L * 0.22, -W / 2), (L / 2, -W * 0.27), (L / 2, W * 0.27), (-L * 0.22, W / 2), (-L / 2, W * 0.30)]
def coffin(x, y, z, m, lining, L=1.75, W=0.86, tilt=0.42, flip=1, deck=True):
    """Sargbett: liegt quer, Kopf links (flip=1) und ist zum Betrachter gekippt, damit man hineinsieht."""
    g = empty('Sarg'); g.rotation_mode = 'XYZ'; g.location = (x, y, z); g.rotation_euler = (tilt, 0, 0); g.scale = (flip, 1, 1); H = 0.40
    pts = coffin_pts(L, W); ins = coffin_pts(L - 0.16, W - 0.15)
    def ring(bm):
        q = [[bm.verts.new((px, py, zz)) for px, py in P] for P, zz in ((pts, 0), (pts, H), (ins, H), (ins, 0.10))]
        for a, b in zip(q, q[1:]):
            for i in range(6): bm.faces.new((a[i], a[(i + 1) % 6], b[(i + 1) % 6], b[i]))
        bm.faces.new(q[0][::-1]); bm.faces.new(q[3]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm_obj('Sargkasten', ring, m, False, g, bevel=0.018)
    def pad(bm):
        q = [[bm.verts.new((px * k, py * k, zz)) for px, py in ins] for k, zz in ((0.99, H - 0.02), (0.90, 0.24), (0.7, 0.2))]
        for a, b in zip(q, q[1:]):
            for i in range(6): bm.faces.new((a[i], a[(i + 1) % 6], b[(i + 1) % 6], b[i]))
        bm.faces.new(q[2])
    o = bm_obj('Polster', pad, lining, True, g); s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 2
    k = ball('Kissen', (0.24, 0.27, 0.10), (-L * 0.31, 0, 0.33), cloth('kissen', (0.72, 0.66, 0.70)), g)
    if deck: blanket((L * 0.17, -0.01, 0.40), (L * 0.56, W * 0.66, 0.24), lining, g)
    return g
def lid(x, y, z, m, L=1.7, W=0.8, lean=0.0, cross=None):
    pts = [(b, a) for a, b in coffin_pts(L, W)]; pts = [(px, L / 2 - pz) for px, pz in pts]; shape('Sargdeckel', pts, 0.10, (x, y, z), m, (-0.10, lean, 0), 0.03)
    c = cross or gold(); many('Kreuz', [((0.06, 0.03, 0.55), (x + lean * 1.0, y - 0.02 + 0.10 * 0, z + L * 0.58), lean), ((0.32, 0.03, 0.06), (x + lean * 1.1, y - 0.02, z + L * 0.66), lean)], c, 0.008)

EIN = (-2.62, 0.92, 1.75)  # Durchgang zum Treppenhaus: Mitte, Breite, Hoehe
def reception():
    x0, x1, z, h = room('empfang', tint('wand_e', (0.30, 0.15, 0.17), scale=1.5, bump=0.3, amt=0), tint('dielen_e', (0.33, 0.15, 0.07), scale=5, stretch=(6, 0.7, 6), rough=0.35), EIN)
    if not GREY: stripes(EIN[0] + 0.55, x1, z + 0.75, z + h, tint('tapete_e', (0.36, 0.10, 0.13), amt=0), 0.22)
    panels(x0, x1, z, 0.75, wood(), EIN)
    door(-2.62, z, wood(), 0.92, 1.75, open_=True, plaque=False); skull_deco(-2.62, BACK - 0.24, z + 1.98, 0.13)
    # Schluesselbrett
    kx = -0.55; box('Schluesselbrett', (1.5, 0.08, 1.05), (kx, BACK - 0.06, z + 1.62), wood(), bevel=0.03); many('BrettRahmen', [((1.6, 0.11, 0.07), (kx, BACK - 0.07, z + 1.62 + s * 0.54), 0) for s in (-1, 1)] + [((0.07, 0.11, 1.1), (kx + s * 0.77, BACK - 0.07, z + 1.62), 0) for s in (-1, 1)], beamv())
    if not GREY:
        for i in range(6):
            for j in range(3): kxx, kz = kx - 0.60 + 0.24 * i, z + 1.98 - 0.32 * j; torus('Schluessel', 0.036, 0.011, (kxx, BACK - 0.13, kz), gold(), (pi / 2, 0, 0)); box('Bart', (0.018, 0.018, 0.14), (kxx, BACK - 0.13, kz - 0.10), gold(), bevel=0.003); box('Zahn', (0.045, 0.018, 0.02), (kxx + 0.02, BACK - 0.13, kz - 0.15), gold(), bevel=0.003)
    # Kuerbistresen
    many('Tresen', [((1.55, 0.52, 0.09), (-0.45, -0.30, z + 0.88), 0)], woodx(), 0.03); box('TresenKorpus', (1.25, 0.36, 0.84), (-0.45, -0.24, z + 0.42), wood(), bevel=0.02); pumpkin(-0.45, -0.34, z + 0.0, 0.50, squash=0.82)
    lathe('Glocke', [(0.10, 0), (0.095, 0.03), (0.06, 0.08), (0.015, 0.10), (0.012, 0.13), (0, 0.135)], gold(), (0.06, -0.38, z + 0.925), 24); box('Buch', (0.34, 0.24, 0.05), (-0.92, -0.36, z + 0.95), mat('b1', (0.35, 0.05, 0.05), 0.6), (0, 0, 0.12))
    box('Teppich', (1.15, 1.9, 0.025), (-2.55, -0.05, z + 0.012), cloth('rot', (0.42, 0.04, 0.06)), bevel=0.01); many('Teppichrand', [((0.06, 1.9, 0.03), (-2.55 + s * 0.52, -0.05, z + 0.014), 0) for s in (-1, 1)], gold(), 0.005)
    lantern(-3.18, 0.45, z + 1.35, 1.1, 14); lantern(-1.72, 0.80, z + 1.50, 1.1, 14); lantern(0.40, 0.55, z + 1.45, 1.0, 10); plant(0.40, 0.55, z, 1.1); chandelier(-1.45, -0.15, z + 2.02, 0.34, 6, z + h, 6)
    for i, (w, hh, c) in enumerate(((0.55, 0.30, 'k1'), (0.46, 0.26, 'k2'), (0.36, 0.22, 'k3'))): zz = z + (0.15, 0.43, 0.67)[i]; box('Koffer', (w, 0.26, hh - 0.01), (-1.62 + 0.03 * i, 0.55, zz), mat(c, ((0.36, 0.13, 0.06), (0.10, 0.22, 0.20), (0.33, 0.10, 0.28))[i], 0.5), bevel=0.04); box('Riemen', (0.05, 0.28, hh + 0.005), (-1.62 + 0.03 * i, 0.55, zz), gold(), bevel=0.01)
    light((-1.3, -0.75, z + 2.2), 42, (1, 0.62, 0.32), 0.25)
def bar():
    x0, x1, z, h = room('bar', tint('wand_b', (0.10, 0.22, 0.22), scale=1.6, bump=0.4, amt=0), tint('dielen_b', (0.22, 0.12, 0.09), scale=5, stretch=(6, 0.7, 6), rough=0.4))
    if not GREY: bricks(x0, x1, z + 0.1, z + h, BACK - 0.01, tint('stein_b', (0.13, 0.25, 0.26), rough=0.8), 0.42, 0.22, 0.42, 0.07)
    door(1.24, z, tint('tuer_b', (0.10, 0.27, 0.24), scale=5, stretch=(6, 1, 1)), 0.64, 1.42); shelf(1.75, 3.30, z + 1.92, k=1.15); shelf(1.75, 3.30, z + 1.42, k=1.2); shelf(1.95, 3.30, z + 0.95, k=1.1)
    many('Bar', [((1.75, 0.46, 0.09), (2.42, -0.42, z + 0.86), 0)], woodx(), 0.03); panels_ = np.arange(1.63, 3.3, 0.225); many('BarFront', [((0.21, 0.06, 0.80), (x, -0.56, z + 0.42), 0) for x in panels_], wood(), 0.012); box('BarFuss', (1.75, 0.12, 0.1), (2.42, -0.6, z + 0.05), beam())
    skull_deco(2.42, -0.62, z + 0.48, 0.13)
    # Nebelkessel auf dem Tresen
    lathe('Kessel', [(0, 0.03), (0.15, 0.04), (0.24, 0.13), (0.25, 0.22), (0.21, 0.32), (0.25, 0.36), (0.25, 0.39), (0.19, 0.39), (0.18, 0.34), (0, 0.34)], iron(), (2.98, -0.42, z + 0.90), 40); t = slime('tee', (0.10, 0.85, 0.65), 1.3); ball('Tee', (0.19, 0.19, 0.05), (2.98, -0.42, z + 1.25), t)
    for i in range(9): a = 2.4 * i; ball('Blase', R(0.025, 0.055), (2.98 + 0.12 * cos(a), -0.42 + 0.1 * sin(a), z + 1.29 + R(0, 0.03) + (0.05 * i if i > 5 else 0)), t)
    light((2.98, -0.62, z + 1.50), 16, (0.2, 1, 0.75), 0.12)
    for x in (1.72, 2.05): lathe('Tasse', [(0, 0), (0.06, 0), (0.075, 0.12), (0.062, 0.12), (0.05, 0.03), (0, 0.03)], bone(), (x, -0.46, z + 0.905), 24); ball('TasseTee', (0.06, 0.06, 0.012), (x, -0.46, z + 0.995), t)
    for x in (1.78, 2.42): lathe('Hocker', [(0, 0.46), (0.17, 0.46), (0.19, 0.50), (0.16, 0.55), (0, 0.56)], cloth('lila', (0.25, 0.08, 0.33)), (x, -0.84, z), 28); rod('Stange', (x, -0.84, z), (x, -0.84, z + 0.47), 0.035, 0.03, iron()); torus('Fussring', 0.12, 0.014, (x, -0.84, z + 0.18), iron())
    lantern(1.70, -0.1, z + 1.98, 1.0, 11, hang=0.3); light((2.2, -0.8, z + 2.15), 32, (0.75, 0.95, 0.75), 0.25); web(x0 + 0.02, z + h - 0.02, 0.6, -pi / 2, 0)
def gruft1():
    x0, x1, z, h = room('gruft1', tint('wand_g1', (0.16, 0.14, 0.24), scale=1.6, amt=0), tint('dielen_g1', (0.22, 0.12, 0.10), scale=5, stretch=(6, 0.7, 6)))
    if not GREY: bricks(x0, x1, z + 0.1, z + h, BACK - 0.02, tint('stein_g1', (0.21, 0.18, 0.31), rough=0.85), 0.5, 0.27, 0.9, 0.08)
    door(-0.72, z, wood()); window(-1.72, z + 1.02, 0.52, 0.85, (0.30, 0.44, 1.0), 0.45)
    many('Podest', [((1.95, 0.95, 0.20), (-2.25, 0.10, z + 0.10), 0), ((1.75, 0.80, 0.14), (-2.25, 0.18, z + 0.26), 0)], stone(), 0.03); coffin(-2.25, 0.22, z + 0.42, wood(), cloth('violett', (0.36, 0.13, 0.52)))
    lid(-2.95, BACK - 0.20, z + 0.30, wood(), 1.65, 0.75, 0.05); picture(-2.25, z + 1.75, 0.32, 0.40, (0.10, 0.16, 0.22))
    lathe('Saeule', [(0, 0), (0.17, 0), (0.17, 0.05), (0.11, 0.09), (0.10, 0.50), (0.16, 0.55), (0.16, 0.60), (0, 0.60)], stone(), (-1.18, -0.35, z), 24)
    for dx, hh in ((-0.06, 0.18), (0.05, 0.11), (0.0, 0.25)): candle(-1.18 + dx, -0.35 + dx * 0.6, z + 0.60, hh, 0.035, 9)
    box('Teppich', (1.3, 0.55, 0.02), (-2.2, -0.62, z + 0.012), cloth('violett', (0.36, 0.13, 0.52)), bevel=0.01); lantern(-1.30, -0.2, z + 1.72, 0.95, 12, hang=0.28); light((-2.0, -0.75, z + 1.95), 30, (0.85, 0.66, 1.0), 0.25)
def gruft2():
    x0, x1, z, h = room('gruft2', tint('wand_g2', (0.10, 0.17, 0.11), scale=1.6, amt=0), tint('dielen_g2', (0.17, 0.13, 0.08), scale=5, stretch=(6, 0.7, 6)))
    if not GREY: stripes(x0, x1, z + 0.62, z + h, tint('tapete_g2', (0.14, 0.27, 0.14), amt=0.1), 0.3)
    panels(x0, x1, z, 0.62, tint('taefel_g2', (0.16, 0.12, 0.08), scale=5, stretch=(5, 5, 1))); door(0.46, z, tint('tuer_g2', (0.15, 0.30, 0.13), scale=5, stretch=(6, 1, 1)))
    # Grabstein als Kopfteil, Sarg andersherum
    shape('Grabstein', arch(0.86, 1.28), 0.18, (2.86, BACK - 0.30, z), stone(), (0, 0.04, 0), 0.04); skull_deco(2.86, BACK - 0.34, z + 0.90, 0.14)
    many('Podest', [((2.0, 0.92, 0.22), (2.18, 0.10, z + 0.11), 0)], stone(), 0.03); coffin(2.18, 0.16, z + 0.32, tint('sarg2', (0.12, 0.20, 0.13), scale=5, stretch=(1, 5, 5)), cloth('gruen', (0.28, 0.52, 0.20)), flip=-1)
    shelf(1.02, 1.92, z + 1.62, what='buecher'); shelf(1.02, 1.92, z + 1.18, k=1.0); s = slime('gruen', (0.20, 0.85, 0.12), 0.8)
    for i, x in enumerate((2.30, 2.42, 2.55, 2.70)): l = (0.34, 0.6, 0.42, 0.25)[i]; tube('Schleimfaden', [(x, BACK - 0.06, z + h), (x, BACK - 0.08, z + h - l * 0.6), (x, BACK - 0.08, z + h - l)], 0.045, s); ball('Tropfen', (0.055, 0.05, 0.075), (x, BACK - 0.08, z + h - l), s)
    for px, py, r in ((0.98, -0.62, 0.30), (1.25, -0.50, 0.16), (0.72, -0.45, 0.12)): ball('Pfuetze', (r, r * 0.55, 0.02), (px, py, z + 0.01), s)
    lathe('PilzStiel', [(0, 0), (0.05, 0), (0.04, 0.24), (0, 0.24)], bone(), (3.18, -0.45, z), 20); lathe('Pilzlampe', [(0.20, 0.0), (0.17, 0.09), (0.08, 0.16), (0, 0.18)], slime('pilz', (0.25, 0.95, 0.30), 1.6), (3.18, -0.45, z + 0.22), 28); light((3.12, -0.62, z + 0.42), 14, (0.35, 1, 0.3), 0.1)
    lantern(1.45, -0.2, z + 1.78, 0.95, 9, hang=0.22, rgb=(0.75, 1, 0.3)); light((1.8, -0.75, z + 1.95), 32, (0.78, 1.0, 0.62), 0.25)
def mondschein():
    x0, x1, z, h = room('mondschein', tint('wand_m', (0.09, 0.12, 0.33), scale=1.4, bump=0.2, amt=0), tint('dielen_m', (0.24, 0.15, 0.15), scale=5, stretch=(6, 0.7, 6), rough=0.35))
    if not GREY:
        st = glow('stern', (1, 0.80, 0.40), 1.3)
        for _ in range(26): sx, sz, r = R(x0 + 0.1, x1 - 0.1), R(z + 0.8, z + h - 0.1), R(0.016, 0.034); shape('Stern', [(r * (1 if k % 2 == 0 else 0.42) * sin(k * pi / 5), r * (1 if k % 2 == 0 else 0.42) * cos(k * pi / 5)) for k in range(10)], 0.012, (sx, BACK - 0.02, sz), st, bevel=0)
    panels(x0, x1, z, 0.55, tint('taefel_m', (0.17, 0.13, 0.30), scale=5, stretch=(5, 5, 1))); door(-0.02, z, tint('tuer_m', (0.16, 0.18, 0.42), scale=5, stretch=(6, 1, 1)))
    # grosses Mondfenster
    mx, mz = -2.72, z + 1.32; rr = 0.58; rod('Mondscheibe', (mx, BACK - 0.03, mz), (mx, BACK, mz), rr, rr, glow('nacht', (0.08, 0.15, 0.62), 0.5), seg=48); ball('Mond', (0.34, 0.03, 0.34), (mx + 0.08, BACK - 0.05, mz + 0.05), glow('mond', (1, 0.78, 0.40), 0.85)); torus('Fensterring', rr + 0.03, 0.055, (mx, BACK - 0.08, mz), beamv(), (pi / 2, 0, 0)); many('Sprossen', [((0.035, 0.04, rr * 2), (mx, BACK - 0.09, mz), 0), ((rr * 2, 0.04, 0.035), (mx, BACK - 0.09, mz), 0)], beamv(), 0.008); light((mx + 0.2, 0.55, mz), 24, (0.55, 0.68, 1), 0.3)
    # Himmelbett
    bx, w2 = -1.35, 0.92; wd = tint('bett_m', (0.20, 0.13, 0.33), scale=5, stretch=(5, 5, 1)); bl = cloth('nacht', (0.10, 0.17, 0.50)); sil = cloth('silber', (0.62, 0.64, 0.80))
    for sx in (-1, 1):
        for y in (-0.42, 0.86): lathe('Bettpfosten', [(0, 0), (0.055, 0), (0.055, 0.5), (0.035, 0.58), (0.045, 1.0), (0.035, 1.5), (0.045, 1.95), (0, 1.95)], wd, (bx + sx * w2, y, z), 16)
    box('Himmel', (w2 * 2 + 0.2, 1.42, 0.08), (bx, 0.22, z + 1.98), wd); many('Volant', [((0.155, 0.03, 0.18), (bx - w2 + 0.08 + 0.167 * i, -0.50, z + 1.87), 0) for i in range(12)], bl, 0.03)
    for s in (-1, 1): curtain(bx + s * (w2 - 0.17), z + 0.25, z + 1.90, 0.42, bl, -0.46, -s, 4)
    box('Bettkasten', (w2 * 2, 1.25, 0.30), (bx, 0.22, z + 0.27), wd, bevel=0.03); blanket((bx, 0.20, z + 0.50), (w2 * 2 - 0.12, 1.2, 0.24), sil); blanket((bx, 0.0, z + 0.58), (w2 * 2 - 0.08, 0.92, 0.20), bl); box('Kopfteil', (w2 * 2, 0.08, 0.95), (bx, 0.90, z + 0.75), wd, bevel=0.03)
    for s in (-1, 1): ball('Kissen', (0.32, 0.16, 0.17), (bx + s * 0.40, 0.62, z + 0.74), sil, rot=(0.5, 0, 0))
    # Teleskop
    tx = -3.02; [rod('Dreibein', (tx, -0.35, z + 0.68), (tx + 0.24 * cos(a), -0.35 + 0.2 * sin(a), z), 0.022, 0.016, wood()) for a in (0.3, 2.4, 4.5)]; rod('Fernrohr', (tx + 0.20, -0.42, z + 0.60), (tx - 0.10, -0.28, z + 1.00), 0.05, 0.075, gold()); rod('Fernrohr2', (tx + 0.28, -0.46, z + 0.50), (tx + 0.18, -0.41, z + 0.63), 0.035, 0.04, gold())
    box('Teppich', (1.5, 0.45, 0.02), (bx, -0.72, z + 0.012), bl, bevel=0.01); lantern(-0.22 - 0.02, -0.2, z + 1.72, 0.9, 10, hang=0.28); light((-1.4, -0.8, z + 1.75), 26, (0.72, 0.76, 1), 0.25); picture(0.38 - 0.0, z + 1.35, 0.01, 0.01, (0.1, 0.1, 0.3), False) if False else None
def spinnweben():
    x0, x1, z, h = room('spinnweben', tint('wand_s', (0.24, 0.07, 0.13), scale=1.5, amt=0), tint('dielen_s', (0.19, 0.10, 0.09), scale=5, stretch=(6, 0.7, 6)))
    if not GREY: stripes(x0, x1, z + 0.1, z + h, tint('tapete_s', (0.32, 0.09, 0.17), amt=0.1), 0.26)
    door(1.16, z, tint('tuer_s', (0.33, 0.10, 0.12), scale=5, stretch=(6, 1, 1)), 0.66)
    # Netzbett zwischen zwei Pfosten
    wd = wood()
    for x in (1.72, 3.24): rod('Netzpfosten', (x, 0.10, z), (x, 0.10, z + 1.45), 0.06, 0.045, wd); ball('Knauf', 0.075, (x, 0.10, z + 1.48), gold())
    net = mat('netz', (0.78, 0.76, 0.86), 0.7, emit=0.06)
    P = lambda u, v: (1.74 + 1.48 * u, -0.42 + 1.05 * v, z + 1.25 - 0.78 * sin(pi * u) ** 0.8 + 0.22 * abs(2 * v - 1) ** 2 * sin(pi * u))
    for i in range(9): v = i / 8; tube('Netz', [P(u, 0.5 + (v - 0.5) * (0.12 + 0.88 * sin(pi * u) ** 0.6)) for u in np.linspace(0, 1, 13)], 0.010, net)
    for u in np.linspace(0.08, 0.92, 13): tube('Netz', [P(u, 0.5 + (v - 0.5) * (0.12 + 0.88 * sin(pi * u) ** 0.6)) for v in np.linspace(0, 1, 7)], 0.008, net)
    blanket((2.48, 0.08, z + 0.60), (0.80, 0.62, 0.16), cloth('rot', (0.42, 0.04, 0.06))); ball('Kissen', (0.20, 0.24, 0.11), (2.98, 0.12, z + 0.86), cloth('kissen', (0.72, 0.66, 0.70)), rot=(0, -0.5, 0))
    web(x1 - 0.02, z + h - 0.02, 1.05, pi, pi * 1.5, n=6); web(x0 + 0.02, z + h - 0.02, 0.55, -pi / 2, 0)
    # Haus-Spinne Berta
    sx, sy, sz = 2.18, -0.25, z + 1.58; bk = mat('spinne', (0.07, 0.04, 0.10), 0.5, coat=0.4); rod('Spinnfaden', (sx, sy, sz + 0.1), (sx, sy, z + h), 0.006, 0.006, net); ball('Spinne', (0.17, 0.16, 0.15), (sx, sy + 0.04, sz), bk)
    for s in (-1, 1):
        ball('Auge', 0.055, (sx + s * 0.06, sy - 0.12, sz + 0.02), mat('weiss', (0.86, 0.83, 0.78), 0.12, coat=1)); ball('Pupille', 0.026, (sx + s * 0.055, sy - 0.165, sz + 0.02), mat('schwarz', (0.01, 0.01, 0.015), 0.3))
        for k in range(4): b = 0.55 - 0.42 * k; tube('Bein', [(sx + s * 0.12, sy, sz), (sx + s * 0.30, sy - 0.02, sz + 0.20 * b + 0.08), (sx + s * (0.36 - 0.03 * k), sy - 0.03, sz - 0.12 + 0.28 * b - 0.06)], 0.018, bk)
    window(2.52, z + 1.15, 0.42, 0.72, (1.0, 0.26, 0.12), 0.5); box('Nachttisch', (0.32, 0.32, 0.42), (3.12, -0.62, z + 0.21), wd); candle(3.12, -0.62, z + 0.42, 0.18, e=10); lathe('Vase', [(0, 0), (0.08, 0), (0.12, 0.12), (0.05, 0.24), (0.07, 0.28), (0, 0.28)], mat('ton', (0.33, 0.12, 0.07), 0.6), (1.72, 0.72, z), 24)
    light((2.0, -0.8, z + 1.95), 30, (1, 0.70, 0.62), 0.25)
def koenigsgruft():
    x0, x1, z, h = room('koenigsgruft', tint('wand_k', (0.30, 0.20, 0.13), scale=1.5, amt=0), tint('dielen_k', (0.36, 0.19, 0.09), scale=4, stretch=(6, 0.7, 6), rough=0.3))
    if not GREY: bricks(x0, x1, z + 0.1, z + h, BACK - 0.02, tint('stein_k', (0.40, 0.27, 0.17), rough=0.75), 0.62, 0.34, 1.0, 0.08)
    red = cloth('rot', (0.42, 0.04, 0.06)); gd = gold(); door(0.30, z, tint('tuer_k', (0.40, 0.07, 0.08), scale=5, stretch=(6, 1, 1)), 0.74, 1.5)
    for x in (-3.12, -0.42): lathe('Koenigssaeule', [(0, 0), (0.20, 0), (0.20, 0.10), (0.13, 0.16), (0.12, h - 0.35), (0.20, h - 0.20), (0.20, h - 0.1), (0, h - 0.1)], tint('saeule', (0.45, 0.33, 0.24), amt=0), (x, 0.72, z), 28); torus('Goldring', 0.135, 0.022, (x, 0.72, z + 0.45), gd); torus('Goldring', 0.135, 0.022, (x, 0.72, z + h - 0.50), gd)
    bx = -1.78; curtain(bx - 0.78, z + 0.5, z + h - 0.08, 0.60, red, BACK - 0.16, 1, 5); curtain(bx + 0.78, z + 0.5, z + h - 0.08, 0.60, red, BACK - 0.16, -1, 5); box('Schabracke', (2.25, 0.12, 0.20), (bx, BACK - 0.20, z + h - 0.16), gd, bevel=0.03)
    # Krone ueber dem Bett
    cz = z + 1.98; torus('Kronreif', 0.24, 0.035, (bx, BACK - 0.30, cz), gd); [shape('Zacke', [(-0.055, 0), (0.055, 0), (0, 0.20)], 0.025, (bx + 0.24 * cos(a), BACK - 0.31 + 0.10 * sin(a), cz + 0.01), gd, bevel=0.004) for a in np.linspace(pi, 2 * pi, 6)]; [ball('Juwel', 0.032, (bx + 0.24 * cos(a), BACK - 0.33 + 0.18 * sin(a), cz), slime('rubin', (0.7, 0.02, 0.06), 0.4)) for a in np.linspace(pi * 1.1, pi * 1.9, 5)]
    many('Stufen', [((2.5, 1.35, 0.14), (bx, 0.18, z + 0.07), 0), ((2.2, 1.15, 0.14), (bx, 0.26, z + 0.21), 0)], tint('saeule', (0.45, 0.33, 0.24), amt=0), 0.03); g = coffin(bx, 0.30, z + 0.38, mat('goldsarg', (0.70, 0.36, 0.08), 0.32, 0.9), red, 2.0, 0.95, 0.42, deck=False)
    for s in (-1, 1): lathe('Leuchter', [(0, 0), (0.14, 0), (0.14, 0.04), (0.03, 0.08), (0.03, 0.75), (0.10, 0.80), (0.10, 0.83), (0, 0.83)], gd, (bx + s * 1.30, -0.48, z), 20); candle(bx + s * 1.30, -0.48, z + 0.83, 0.17, 0.04, 11)
    # Schatztruhe
    box('Schatztruhe', (0.52, 0.36, 0.28), (-0.52, -0.52, z + 0.14), wood()); 
    for i in range(24 if not GREY else 5): a = 2.4 * i; r = 0.021 * i ** 0.75; rod('Muenze', (-0.52 + r * 1.6 * cos(a), -0.52 + r * sin(a), z + 0.29 + 0.03 * R(0, 1.5)), (-0.52 + r * 1.6 * cos(a) + 0.004, -0.52 + r * sin(a), z + 0.305 + 0.03 * R(0, 1.5)), 0.045, 0.045, gd, seg=14)
    chandelier(-0.85, -0.3, z + 1.88, 0.26, 6, z + h, 5); box('Laeufer', (1.0, 0.42, 0.02), (bx, -0.74, z + 0.012), red, bevel=0.01); light((-1.5, -0.8, z + 2.0), 44, (1, 0.74, 0.42), 0.25)
def turm():
    x0, x1, z, h = room('turm', tint('wand_t', (0.14, 0.16, 0.24), scale=1.6, amt=0), tint('dielen_t', (0.24, 0.13, 0.08), scale=5, stretch=(6, 0.7, 6)))
    if not GREY: bricks(x0, x1, z + 0.1, z + h, BACK - 0.02, tint('stein_t', (0.19, 0.22, 0.32), rough=0.85), 0.42, 0.25, 0.95, 0.08)
    door(1.58, z, wood(), 0.62, 1.4); window(2.72, z + 1.20, 0.62, 1.15, (0.26, 0.42, 1.0), 0.5, 0.6); light((2.7, 0.5, z + 1.7), 16, (0.5, 0.65, 1), 0.25)
    # Haengebett an Ketten, Buecherturm
    wd = wood(); tl = cloth('petrol', (0.05, 0.30, 0.36)); bx = 2.72; box('Bettrahmen', (1.42, 0.92, 0.16), (bx, 0.12, z + 0.46), wd, bevel=0.03); blanket((bx, 0.10, z + 0.60), (1.32, 0.86, 0.20), cloth('kissen', (0.72, 0.66, 0.70))); blanket((bx + 0.16, 0.06, z + 0.66), (0.98, 0.88, 0.20), tl); ball('Kissen', (0.17, 0.30, 0.13), (bx - 0.50, 0.12, z + 0.76), cloth('silber', (0.62, 0.64, 0.80)))
    for sx in (-1, 1):
        for y in (-0.30, 0.54): rod('Kette', (bx + sx * 0.68, y, z + 0.5), (bx + sx * 0.60, y, z + h), 0.016, 0.016, iron())
    zz = z
    for i in range(7): t = R(0.05, 0.085); box('Buch', (R(0.30, 0.40), 0.26, t), (1.42 + R(-0.03, 0.03), -0.45, zz + t / 2), mat(*[('b1', (0.35, 0.05, 0.05)), ('b2', (0.07, 0.17, 0.16)), ('b3', (0.24, 0.09, 0.28)), ('b4', (0.45, 0.25, 0.07))][i % 4], 0.6), (0, 0, R(-0.3, 0.3)), 0.01); zz += t
    candle(1.42, -0.45, zz, 0.15, e=11); lantern(1.95, -0.25, z + 1.95, 0.95, 11, hang=0.35); light((2.3, -0.8, z + 2.15), 30, (0.95, 0.82, 0.75), 0.25)

# ================================================================ Vorgarten und Himmel
def garden():
    g = tint('erde', (0.10, 0.16, 0.12), scale=1.2, bump=0.8, amt=0); st = stone()
    sdf_mesh('Boden', lambda P: P[..., 2] - 0.02 - 0.05 * np.sin(P[..., 0] * 1.3) * np.cos(P[..., 1] * 1.1), (-9, -4.6, -0.25), (9, 6, 0.25), 0.16, g)
    # Freitreppe und Weg zum Empfang
    for i in range(3): box('Stufe', (1.75 + 0.30 * i, 0.36, 0.20), (-2.52 + 0.02 * i, FRONT - 0.42 - 0.34 * i, 0.46 - 0.19 * i), st, bevel=0.03)
    if not GREY:
        it = []
        for r in range(7):
            for c in range(4): it.append(((R(0.40, 0.52), R(0.28, 0.36), 0.08), (-2.50 + 0.52 * (c - 1.5) + (0.26 if r % 2 else 0) - 0.13 + 0.05 * r * 0, -2.45 - 0.36 * r, 0.05), 0))
        many('Pflaster', it, st, 0.03)
    else: box('Weg', (2.1, 2.5, 0.06), (-2.5, -3.4, 0.05), st)
    for s in (-1, 1):
        x = -2.50 + s * 1.36; box('Torpfeiler', (0.34, 0.34, 0.80), (x, -2.55, 0.40), st, bevel=0.03); box('Pfeilerkopf', (0.44, 0.44, 0.09), (x, -2.55, 0.84), st, bevel=0.03); lantern(x, -2.55, 0.91, 1.5, 22)
    # Zaun
    m = iron()
    for x0, x1 in ((-4.6, -4.05), (-0.95, 4.6)):
        for x in np.arange(x0, x1, 0.21): h = 0.44 + 0.04 * sin(x * 3); rod('Stab', (x, -3.05, 0), (x, -3.05, h), 0.018, 0.018, m, seg=8); rod('Speer', (x, -3.05, h), (x, -3.05, h + 0.13), 0.038, 0.002, m, seg=8)
        for z in (0.12, 0.38): box('Querstab', (x1 - x0, 0.03, 0.03), ((x0 + x1) / 2, -3.05, z), m, bevel=0.005)
    # Kuerbisbeet
    for x, y, r, f in ((-0.35, -2.15, 0.30, True), (0.22, -1.85, 0.22, False), (0.50, -2.35, 0.25, True), (-0.10, -2.60, 0.16, False), (0.92, -1.95, 0.17, False)): pumpkin(x, y, 0.03, r, f, lit=0.8)
    for i in range(16 if not GREY else 0): a = 2.4 * i; ball('Rankenblatt', (0.12, 0.10, 0.02), (0.25 + 0.72 * cos(a) * R(0.6, 1), -2.2 + 0.42 * sin(a), 0.08), green(), rot=(R(-0.4, 0.4), R(-0.4, 0.4), a))
    # Irrlicht-Brunnen
    fx, fy = 2.45, -2.15; w = slime('wasser', (0.10, 0.75, 0.85), 0.22); lathe('Becken', [(0, 0), (0.80, 0), (0.86, 0.08), (0.80, 0.14), (0.78, 0.36), (0.88, 0.42), (0.88, 0.48), (0.72, 0.48), (0.70, 0.36), (0, 0.36)], st, (fx, fy, 0), 48); lathe('Wasser', [(0, 0.42), (0.71, 0.42)], w, (fx, fy, 0), 40)
    lathe('Brunnensaeule', [(0, 0.3), (0.14, 0.3), (0.10, 0.5), (0.09, 0.82), (0.36, 0.94), (0.40, 1.01), (0.32, 1.01), (0, 0.97)], st, (fx, fy, 0), 36); lathe('Wasser2', [(0, 0.99), (0.32, 0.99)], w, (fx, fy, 0), 32); skull_deco(fx, fy - 0.05, 1.16, 0.15)
    for i in range(7): a = 2 * pi * i / 7 + 0.2; tube('Strahl', [(fx + 0.36 * cos(a), fy + 0.36 * sin(a), 1.0), (fx + 0.50 * cos(a), fy + 0.50 * sin(a), 0.92), (fx + 0.56 * cos(a), fy + 0.56 * sin(a), 0.45)], 0.022, w)
    for x, y, z, r in ((1.75, -2.4, 1.05, 0.07), (3.15, -2.3, 1.35, 0.06), (2.75, -2.7, 0.86, 0.045), (2.05, -2.2, 1.55, 0.05), (3.42, -2.6, 0.8, 0.05)): ball('Irrlicht', r, (x, y, z), glow('irrlicht', (0.20, 1, 0.70), 1.3)); light((x, y - 0.05, z), 3, (0.35, 1, 0.8), 0.05)
    light((fx, fy - 0.3, 1.0), 16, (0.25, 0.95, 0.95), 0.3)
    # tote Baeume, Grabsteine
    bk = tint('rinde', (0.09, 0.06, 0.09), scale=5, stretch=(4, 4, 0.7), amt=0)
    def tree(x, y, s, lean, seed):
        rr = random.Random(seed)
        def br(p, d, l, r, n):
            q = p + d * l; mid = (p + q) / 2 + V((rr.uniform(-.1, .1) * l, 0, rr.uniform(-.1, .1) * l)); c = bpy.data.curves.new('Ast', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = 2; sp = c.splines.new('NURBS'); sp.points.add(2); sp.use_endpoint_u = True; sp.order_u = 3
            for i, (pt, w_) in enumerate(((p, r), (mid, r * 0.85), (q, r * 0.6))): sp.points[i].co = (*pt, 1); sp.points[i].radius = w_
            if min(abs(p.x), abs(q.x)) > 3.85 or max(p.z, q.z) < 0.4: link(bpy.data.objects.new('Ast', c), bk)  # nichts waechst durch die Hauswand
            if n: [br(q, (d + V((rr.uniform(-.95, .95), rr.uniform(-.3, .3), rr.uniform(-.15, .6)))).normalized(), l * rr.uniform(0.6, 0.8), r * 0.6, n - 1) for _ in range(3 if n > 2 else 2)]
        br(V((x, y, -0.1)), V((lean, 0, 1)).normalized(), 1.7 * s, 0.17 * s, 4)
    tree(-4.75, 1.2, 1.5, 0.10, 3); tree(4.75, 0.9, 1.25, -0.12, 8); tree(-6.0, 4, 1.9, 0.1, 5); tree(6.3, 4, 2.0, -0.1, 6)
    for x, y, s in ((-4.1, -1.5, 0.5), (4.15, -1.3, 0.55), (3.95, -2.5, 0.4)): shape('Grab', arch(s * 0.9, s * 1.3), 0.14, (x, y, 0), st, (0, R(-0.12, 0.12), 0), 0.03)
    # Hintergrund: Verlauf, Mond, Huegel mit Schloss
    if GREY: return
    def sky(name, zlo, zhi, lo, hi, y, e):
        m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = e
        g_ = nt.nodes.new('ShaderNodeNewGeometry'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = zlo; mr.inputs['From Max'].default_value = zhi; rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (*lo, 1); rp.color_ramp.elements[1].color = (*hi, 1)
        nt.links.new(g_.outputs['Position'], sx.inputs[0]); nt.links.new(sx.outputs[2], mr.inputs['Value']); nt.links.new(mr.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], o.inputs[0]); return m
    box('Himmel', (60, 0.1, 60), (0, 22, 6), sky('himmel', -8.6, 17.3, (0.055, 0.20, 0.27), (0.022, 0.020, 0.10), 22, 1.0), bevel=0)
    mo = sky('vollmond', 9.1, 18.1, (0.98, 0.28, 0.01), (1.0, 0.58, 0.07), 20, 1.05); rod('Vollmond', (0.4, 20, 17.7), (0.4, 20.05, 17.7), 4.0, 4.0, mo, seg=96); cr = glow('krater', (0.90, 0.58, 0.20), 0.62)
    for dx, dz, r in ((-1.5, 1.6, 0.62), (1.2, 2.2, 0.42), (2.3, 0.4, 0.55), (-2.6, 0.2, 0.4), (0.3, 3.0, 0.3)): rod('Krater', (0.4 + dx, 19.9, 17.7 + dz), (0.4 + dx, 19.95, 17.7 + dz), r, r, cr, seg=40)
    for k, (y, c, amp, base) in enumerate(((17, (0.030, 0.050, 0.14), 1.2, 1.2), (12, (0.020, 0.050, 0.09), 0.8, -0.4))):
        shape('Huegel', [(-22, -14), (22, -14)] + [(x, base + amp * sin(x * 0.35 + k * 2) + 0.35 * sin(x * 1.1 + k)) for x in np.linspace(22, -22, 60)], 0.1, (0, y, 0), glow(f'huegel{k}', c, 1.0), bevel=0)
    st_ = glow('himmelstern', (0.85, 0.88, 1.0), 0.9); rr = random.Random(2)
    for _ in range(84): x_, z_, q_ = rr.uniform(-9, 9), rr.uniform(5, 23), rr.uniform(0.02, 0.055); shape('Himmelsstern', [(q_ * (1 if k % 2 == 0 else 0.35) * sin(k * pi / 4), q_ * (1 if k % 2 == 0 else 0.35) * cos(k * pi / 4)) for k in range(8)], 0.01, (x_, 21, z_), st_, bevel=0)
    cs = glow('schloss', (0.030, 0.045, 0.13), 1.0); wn = glow('schlossfenster', (1, 0.55, 0.15), 1.2)
    for x, w_, h_ in ((-6.4, 0.9, 3.2), (-5.7, 0.6, 4.4), (-7.1, 0.6, 3.6), (6.9, 0.8, 3.4), (7.6, 0.55, 4.6)): box('Schloss', (w_, 0.1, h_), (x, 16.5, 1.4 + h_ / 2), cs, bevel=0); shape('Schlossdach', [(-w_ * 0.7, 0), (w_ * 0.7, 0), (0, 1.2)], 0.1, (x, 16.45, 1.4 + h_), cs, bevel=0); box('Fenster', (0.13, 0.05, 0.24), (x, 16.4, 0.9 + h_), wn, bevel=0)

# ================================================================ Aufbau
if A.hotel == 'burg':
    import burg
    burg.bauen(globals(), A.vorhang == 'zu')
elif A.hotel:
    import sonnenhotel
    sonnenhotel.bauen(globals(), A.hotel == 'nacht')
OBEN = A.hotel in (None, 'burg')  # diese Haeuser haben das fuenfte Stockwerk
for bau in () if A.hotel else (house, reception, bar, gruft1, gruft2, mondschein, spinnweben, koenigsgruft, turm, garden):
    vorher = set(bpy.data.objects); bau()
    for o in set(bpy.data.objects) - vorher: o['bereich'] = bau.__name__
if not A.hotel:
    import stock5
    stock5.bauen(globals(), ('bibliothek', 'nebelbad'))
if not A.no_chars:
    from figuren import populate
    populate(ROOMS)
cam = bpy.data.cameras.new('Kamera'); co = bpy.data.objects.new('Kamera', cam); col.objects.link(co); sc.camera = co
if OBEN and A.size == '1080x1920': A.size = '1080x2224'
if OBEN and A.size == '540x960': A.size = '540x1112'
DIST, VH, MID, CZ = (24.0, 15.7 * 2224 / 1920, 6.88 + 15.7 * 152 / 1920, 9.4) if OBEN else (24.0, 15.7, 6.88, 8.8)  # Abstand zur Schnittebene, sichtbare Hoehe, Bildmitte, Augenhoehe
co.location = (0, FRONT - DIST, CZ); co.rotation_euler = (pi / 2, 0, 0); cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36; cam.lens = 36 * DIST / VH; cam.shift_y = (MID - CZ) / VH; cam.clip_end = 200
w = bpy.data.worlds.new('Welt'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
if GREY:
    bg.inputs[0].default_value = (0.62, 0.66, 0.75, 1); bg.inputs[1].default_value = 0.75; k = lamp((-7, -14, 17), 5200, (1, 0.96, 0.9), 5, 'AREA'); aim(k, (0, 0, 6))
else:
    bg.inputs[0].default_value = (0.09, 0.11, 0.30, 1); bg.inputs[1].default_value = 0.55
    hoch = 2.4 if OBEN else 0; k = lamp((-8, -13, 15 + hoch), 1100 + 110 * hoch, (0.62, 0.66, 1.0), 4, 'AREA'); aim(k, (0, 0, 6 + hoch * 0.6)); v = lamp((1, -11, 3.2), 260, (0.80, 0.72, 1.0), 4, 'AREA'); aim(v, (0, 0, 1.5)); r = lamp((10, 14, 17 + hoch), 420, (0.55, 0.42, 1.0), 3, 'AREA'); aim(r, (0, 0, 9 + hoch))
if A.hotel == 'tag':
    bg.inputs[0].default_value = (0.55, 0.75, 1.0, 1); bg.inputs[1].default_value = 0.42; k.data.energy = 1500; k.data.color = (1, 0.88, 0.68); v.data.energy = 330; v.data.color = (1, 0.96, 0.9)
if A.ruine:
    import ruine
    ruine.verfallen(globals()); k.data.energy = 2500; v.data.energy = 620; bg.inputs[1].default_value = 0.95
    if A.ruine == 'voll': ruine.truemmer(globals())
render_setup(A.samples or (16 if GREY else 64)); sc.cycles.max_bounces = 4
if not GREY: sc.view_settings.exposure = 0.30 if A.hotel == 'tag' else 0.62
W, H = map(int, A.size.split('x')); sc.render.resolution_x, sc.render.resolution_y = W, H
if A.crop: r_ = sc.render; r_.use_border = r_.use_crop_to_border = True; r_.border_min_x, r_.border_max_x, r_.border_min_y, r_.border_max_y = map(float, A.crop.split(','))
if A.save: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A.save), compress=True)
if A.gruppen:
    from schritte import nummern
    nummern(A.hotel == 'burg')
sc.render.filepath = os.path.abspath(A.out); bpy.ops.render.render(write_still=True)
