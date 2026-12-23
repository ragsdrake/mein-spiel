"""Das fuenfte Stockwerk: zwei weitere Zimmer je Haus, eingeschoben unter dem obersten Geschoss.

nachtruh.py und burg.py rufen bauen() mit ihren eigenen Bauteilen auf. S(n) ordnet wie in burg.py alles seit dem
letzten Aufruf dem Herricht-Schritt n zu (0 Waende, 1 Bett, 2 Licht, 3 Schmuck).
"""
from kit import *

EIGEN, VON = set(), [set()]
def S(n):
    for o in set(bpy.data.objects) - VON[0]: o['schritt'] = n
    VON[0] = set(bpy.data.objects)
def bauen(H, zimmer):
    globals().update({k: v for k, v in H.items() if not k.startswith('__') and k not in EIGEN})
    for name in zimmer:
        VON[0] = vorher = set(bpy.data.objects); globals()[name]()
        for o in set(bpy.data.objects) - vorher: o['bereich'] = name

BUCH = [('bb1', (0.42, 0.05, 0.05)), ('bb2', (0.05, 0.24, 0.24)), ('bb3', (0.28, 0.09, 0.36)), ('bb4', (0.55, 0.30, 0.06)), ('bb5', (0.09, 0.16, 0.42)), ('bb6', (0.58, 0.48, 0.34))]
def buch_mat(i): return mat(*BUCH[i % len(BUCH)], 0.6)
def grundriss(name, pts, z0, z1, m, parent=None, bevel=0.02):
    """Umriss in x/y, nach oben ausgezogen."""
    def f(bm):
        fa = bm.faces.new([bm.verts.new((x, y, z0)) for x, y in pts]); g = bmesh.ops.extrude_face_region(bm, geom=[fa])
        bmesh.ops.translate(bm, vec=(0, 0, z1 - z0), verts=[v for v in g['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm_obj(name, f, m, False, parent, bevel=bevel)

# ================================================================ Nachtruh: Fluester-Bibliothek
def bibliothek():
    x0, x1, z, h = room('bibliothek', tint('wand_bi', (0.045, 0.14, 0.135), scale=1.5, amt=0), tint('dielen_bi', (0.30, 0.15, 0.07), scale=5, stretch=(6, 0.7, 6), rough=0.3))
    wd, go = wood(), gold(); door(-0.98, z, tint('tuer_bi', (0.06, 0.22, 0.21), scale=5, stretch=(6, 1, 1)), 0.64, 1.42)
    # Regalwand, noch leer
    a, b = -3.36, -1.52; many('Regalwand', [((b - a, 0.34, 0.05), ((a + b) / 2, BACK - 0.20, z + k), 0) for k in (0.06, 0.52, 0.96, 1.40, 1.84)] + [((0.06, 0.36, 1.90), (x, BACK - 0.20, z + 0.95), 0) for x in (a, a + 0.62, b - 0.60, b)], woodx(), 0.012)
    box('Regalkranz', (b - a + 0.16, 0.42, 0.10), ((a + b) / 2, BACK - 0.22, z + 1.93), wd, bevel=0.03)
    S(0)
    # Das Bett ist ein riesiges aufgeschlagenes Buch
    g = empty('Buchbett'); g.rotation_mode = 'XYZ'; g.location = (-2.22, -0.02, z + 0.36); g.rotation_euler = (0.46, 0, 0)
    ein, seite = tint('einband', (0.46, 0.05, 0.07), scale=5, rough=0.45, amt=0), mat('papier', (0.80, 0.68, 0.48), 0.85); T = 0.98
    for s in (-1, 1):
        d = [(0, 0), (1.06, 0.13), (1.06, 0.18), (0, 0.05)]; shape('Einband', [(s * x, y) for x, y in d][::s], T, (0, -T / 2, 0), ein, bevel=0.012, parent=g)
        p = [(0, 0.05), (1.0, 0.18), (1.0, 0.30), (0.72, 0.33), (0.40, 0.30), (0.14, 0.21), (0, 0.10)]; shape('Seiten', [(s * x, y) for x, y in p][::s], T - 0.09, (0, -T / 2 + 0.045, 0), seite, bevel=0.012, parent=g)
        for i in range(5): box('Zeile', (0.50 - 0.09 * (i % 3 == 2), 0.028, 0.012), (s * 0.66, 0.32 - 0.13 * i, 0.335), mat('tinte', (0.16, 0.09, 0.06), 0.8), (0, 0, 0), 0.002, g)
        ball('Ecke', (0.075, 0.075, 0.03), (s * 1.02, -T / 2 + 0.05, 0.17), go, g); ball('Ecke', (0.075, 0.075, 0.03), (s * 1.02, T / 2 - 0.05, 0.17), go, g)
    decke = cloth('flaschengruen', (0.03, 0.30, 0.24)); blanket((0.30, -0.06, 0.36), (0.98, 0.84, 0.17), decke, g); ball('Kissen', (0.22, 0.28, 0.11), (-0.60, 0.0, 0.42), cloth('kissen', (0.72, 0.66, 0.70)), g)
    shape('Lesezeichen', [(-0.05, 0), (0.05, 0), (0.05, -0.36), (0, -0.29), (-0.05, -0.36)], 0.02, (0.02, -T / 2 - 0.02, 0.10), cloth('gold_l', (0.62, 0.34, 0.05)), bevel=0.004, parent=g)
    many('Buchstuetze', [((0.16, 0.70, 0.34), (-2.22 + s * 0.62, 0.05, z + 0.17), 0) for s in (-1, 1)], wd, 0.03)
    S(1)
    # Leselampe mit gruenem Schirm, Laterne, Kerzen
    tx = -0.92; box('Tischplatte', (0.46, 0.40, 0.05), (tx, -0.50, z + 0.52), woodx(), bevel=0.015); lathe('Tischfuss', [(0, 0), (0.15, 0), (0.12, 0.05), (0.04, 0.10), (0.035, 0.40), (0.10, 0.50), (0, 0.50)], wd, (tx, -0.50, z), 20)
    rod('Lampenfuss', (tx, -0.46, z + 0.55), (tx, -0.46, z + 0.86), 0.05, 0.018, go); o = ball('Schirm', (0.22, 0.12, 0.10), (tx, -0.50, z + 0.90), slime('bank', (0.05, 0.55, 0.25), 1.1)); light((tx, -0.64, z + 0.74), 14, (0.75, 1.0, 0.55), 0.1)
    chandelier(-1.95, -0.25, z + 1.92, 0.30, 6, z + h, 6); lantern(-3.16, -0.45, z + 1.62, 0.9, 10, hang=0.36); light((-1.9, -0.78, z + 1.95), 34, (1, 0.86, 0.62), 0.25)
    S(2)
    # Buecher im Regal, fliegende Buecher, Leiter, Globus
    rr = random.Random(5); it = {}
    for k in (0.085, 0.545, 0.985, 1.425):
        for l, r in ((a + 0.05, a + 0.58), (a + 0.67, b - 0.65), (b - 0.55, b - 0.05)):
            x = l
            while x < r - 0.04:
                w, hh = rr.uniform(0.045, 0.085), rr.uniform(0.24, 0.35)
                if rr.random() < 0.90: it.setdefault(rr.randrange(6), []).append(((w, 0.20, hh), (x + w / 2, BACK - 0.27, z + k + hh / 2), 0.14 if rr.random() < 0.08 else 0))
                x += w + 0.008
    for i, q in it.items(): many('Buecher', q, buch_mat(i), 0.008)
    for x, y, zz, s, kipp, i in ((-1.32, -0.35, 1.58, 0.9, 0.25, 0), (-0.62, -0.20, 1.86, 0.75, -0.3, 4), (-2.62, -0.55, 1.38, 0.8, -0.2, 2)):
        f = empty('Flugbuch'); f.rotation_mode = 'XYZ'; f.location = (x, y, z + zz); f.rotation_euler = (0.5, kipp, 0); f.scale = (s, s, s)
        for d in (-1, 1): shape('Deckel', [(d * u, v) for u, v in ((0, 0), (0.24, 0.13), (0.24, 0.155), (0, 0.03))][::d], 0.28, (0, 0, 0), buch_mat(i), bevel=0.004, parent=f); shape('Blatt', [(d * u, v) for u, v in ((0, 0.03), (0.22, 0.15), (0.20, 0.20), (0.10, 0.17), (0, 0.06))][::d], 0.25, (0, 0.015, 0), seite, bevel=0.003, parent=f)
    many('Leiter', [((0.05, 0.05, 1.92), (-1.60 + s * 0.17, 0.42, z + 0.95), 0) for s in (-1, 1)] + [((0.34, 0.04, 0.045), (-1.60, 0.42, z + 0.22 + 0.27 * i), 0) for i in range(7)], tint('leiter', (0.42, 0.22, 0.09), scale=5, rough=0.5), 0.01)
    box('Teppich', (1.9, 0.44, 0.02), (-2.2, -0.74, z + 0.012), decke, bevel=0.01); many('Teppichrand', [((0.05, 0.44, 0.025), (-2.2 + s * 0.90, -0.74, z + 0.013), 0) for s in (-1, 1)], go, 0.004)
    zz = z
    for i in range(4): t = 0.06 + 0.012 * (i % 3); box('Buch', (0.32 - 0.03 * (i % 2), 0.26, t), (-3.18, -0.66, zz + t / 2), buch_mat(i + 1), (0, 0, 0.3 * (i % 2) - 0.1), 0.01); zz += t
    web(x1 - 0.02, z + h - 0.02, 0.5, pi, pi * 1.5)
    S(3)

# ================================================================ Nachtruh: Nebelbad
def nebelbad():
    x0, x1, z, h = room('nebelbad', tint('wand_nb', (0.30, 0.10, 0.17), scale=1.5, amt=0), tint('dielen_nb', (0.10, 0.09, 0.13), rough=0.2)); go = gold()
    # Kachelwand, Schachbrettboden, Bullauge mit Mond
    if not GREY:
        kach, dk = tint('kachel', (0.52, 0.20, 0.29), scale=3, rough=0.16, bump=0.05, amt=0.13, coat=0.6), tint('kachel_d', (0.05, 0.05, 0.09), rough=0.15, bump=0.05, amt=0.2, coat=0.6); n = 17; w = (x1 - x0) / n
        many('Kacheln', [((w - 0.012, 0.05, w - 0.012), (x0 + w * (i + 0.5), BACK - 0.02, z + 0.12 + w * (k + 0.5)), 0) for i in range(n) for k in range(6)], kach, 0.012)
        many('Kachelband', [((w - 0.012, 0.06, 0.09), (x0 + w * (i + 0.5), BACK - 0.025, z + 0.17 + w * 6), 0) for i in range(n)], dk, 0.012)
        stripes(x0, x1, z + 0.24 + w * 6, z + h, tint('tapete_nb', (0.38, 0.13, 0.21), amt=0.05), 0.22); hell = tint('boden_h', (0.62, 0.52, 0.54), rough=0.15, bump=0.03, amt=0.1, coat=0.6)
        m_ = 14; w = (x1 - x0) / m_; many('Fliesen', [((w - 0.01, 0.245, 0.02), (x0 + w * (i + 0.5), -0.88 + 0.25 * k, z + 0.004), 0) for i in range(m_) for k in range(8) if (i + k) % 2], hell, 0.004)
    door(0.16, z, tint('tuer_nb', (0.42, 0.13, 0.22), scale=5, stretch=(6, 1, 1)), 0.62, 1.42)
    mx, mz, rr = 1.12, z + 1.42, 0.40; rod('Mondscheibe', (mx, BACK - 0.05, mz), (mx, BACK - 0.03, mz), rr, rr, glow('nacht', (0.08, 0.15, 0.62), 0.5), seg=48); ball('Mond', (0.21, 0.03, 0.21), (mx - 0.06, BACK - 0.07, mz + 0.04), glow('mond', (1, 0.78, 0.40), 0.85)); torus('Fensterring', rr + 0.03, 0.055, (mx, BACK - 0.10, mz), go, (pi / 2, 0, 0)); light((mx, 0.5, mz), 14, (0.55, 0.68, 1), 0.25)
    S(0)
    # Badewanne auf Loewenfuessen, voller Schaum
    bx, by = 2.30, -0.02; email = mat('email', (0.78, 0.74, 0.72), 0.12, coat=0.8); aussen = mat('wanne', (0.05, 0.34, 0.36), 0.2, coat=0.8)
    def ring(k, zz, hoch=0.0): return [((0.98 * k) * cos(t), 0.46 * k * sin(t), zz + hoch * abs(cos(t)) ** 3 * (1.0 if cos(t) > 0 else 0.55)) for t in np.linspace(0, 2 * pi, 48, endpoint=False)]
    def wanne(rs):
        def f(bm):
            q = [[bm.verts.new(p) for p in r] for r in rs]
            for a, b in zip(q, q[1:]):
                for i in range(48): bm.faces.new((a[i], a[(i + 1) % 48], b[(i + 1) % 48], b[i]))
            bm.faces.new(q[0][::-1]); bm.faces.new(q[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return f
    bm_obj('Wanne', wanne([ring(0.62, 0.16), ring(0.84, 0.24), ring(0.95, 0.42), ring(0.98, 0.62, 0.16)]), aussen, True, None, (bx, by, z)); bm_obj('WanneInnen', wanne([ring(0.98, 0.62, 0.16), ring(1.05, 0.655, 0.17), ring(1.0, 0.68, 0.17), ring(0.92, 0.63, 0.14), ring(0.88, 0.50)]), email, True, None, (bx, by, z))
    for sx in (-1, 1):
        for sy in (-1, 1): ball('Tatze', (0.09, 0.08, 0.06), (bx + sx * 0.66, by + sy * 0.26 - 0.04, z + 0.06), go); rod('Tatzenbein', (bx + sx * 0.66, by + sy * 0.26, z + 0.06), (bx + sx * 0.58, by + sy * 0.22, z + 0.26), 0.05, 0.07, go)
    ball('Wasser', (0.86, 0.40, 0.03), (bx, by, z + 0.58), slime('bad', (0.10, 0.72, 0.68), 0.55)); sch = mat('schaum', (0.86, 0.84, 0.90), 0.5, sss=0.2, emit=0.04); q = random.Random(3)
    for i in range(46 if not GREY else 8): t = 2.4 * i; r_ = 0.12 * i ** 0.5; s_ = q.uniform(0.06, 0.14); ball('Schaum', s_, (bx + 0.10 + min(0.72, r_) * cos(t), by - 0.03 + 0.34 * min(1, r_) * sin(t), z + 0.61 + 0.05 * q.random()), sch)
    ball('Kissen', (0.17, 0.27, 0.12), (bx - 0.74, by, z + 0.80), cloth('rosa', (0.62, 0.22, 0.34)), rot=(0, 0.6, 0))
    S(1)
    # Kugellampen, Kerzen am Wannenrand
    kl = glow('kugel_nb', (1.0, 0.62, 0.42), 1.0)
    for x, zz in ((1.86, 1.86), (2.72, 1.86)): rod('Lampenarm', (x, BACK - 0.03, z + zz - 0.10), (x, BACK - 0.20, z + zz - 0.04), 0.02, 0.02, go); ball('Lampenkugel', 0.095, (x, BACK - 0.22, z + zz + 0.06), kl); light((x, BACK - 0.42, z + zz + 0.04), 10, (1, 0.70, 0.52), 0.1)
    lathe('Waschhocker', [(0, 0), (0.15, 0), (0.12, 0.05), (0.05, 0.10), (0.05, 0.34), (0.16, 0.42), (0.16, 0.46), (0, 0.46)], go, (0.92, -0.52, z), 24); candle(0.88, -0.52, z + 0.46, 0.20, 0.045, 10); candle(0.98, -0.48, z + 0.46, 0.12, 0.04, 0)
    lantern(0.72, -0.2, z + 1.66, 0.95, 11, hang=0.32, rgb=(1, 0.55, 0.30)); light((2.0, -0.78, z + 1.98), 36, (1, 0.80, 0.82), 0.25)
    S(2)
    # Spiegel, Duschkopf mit Ring, Handtuch, Fledermaus-Ente, Seifenblasen
    many('Spiegelrahmen', [((0.70, 0.05, 0.06), (2.29, BACK - 0.06, z + 1.62 + s * 0.30), 0) for s in (-1, 1)] + [((0.06, 0.05, 0.66), (2.29 + s * 0.34, BACK - 0.06, z + 1.62), 0) for s in (-1, 1)], go, 0.02); box('Spiegel', (0.64, 0.02, 0.56), (2.29, BACK - 0.045, z + 1.62), mat('spiegel', (0.55, 0.60, 0.72), 0.06, 1.0), bevel=0)
    tube('Rohr', [(3.24, 0.10, z + 0.55), (3.30, 0.10, z + 1.30), (3.28, 0.06, z + 1.92), (3.06, 0.0, z + 1.98), (2.96, -0.02, z + 1.86)], 0.028, go); lathe('Brause', [(0, 0.10), (0.04, 0.10), (0.05, 0.05), (0.13, 0.0), (0, 0.0)], go, (2.96, -0.02, z + 1.74), 24)
    gelb = mat('ente', (0.85, 0.50, 0.04), 0.3, coat=0.6); ex, ey, ez = 2.62, -0.24, z + 0.74; ball('Ente', (0.115, 0.09, 0.08), (ex, ey, ez), gelb); ball('EnteKopf', 0.07, (ex - 0.07, ey - 0.01, ez + 0.11), gelb); ball('Schnabel', (0.045, 0.03, 0.015), (ex - 0.145, ey - 0.02, ez + 0.10), mat('schnabel', (0.80, 0.16, 0.02), 0.4)); [ball('EnteAuge', 0.013, (ex - 0.10, ey - 0.07, ez + 0.125), mat('schwarz', (0.01, 0.01, 0.015), 0.3))]
    for s in (-1, 1): shape('EnteFluegel', [(0, 0), (0.13, 0.09), (0.11, 0.0), (0.05, -0.03)], 0.015, (ex + 0.02, ey + s * 0.08, ez + 0.02), mat('schwarz', (0.01, 0.01, 0.015), 0.3), (0, 0, s * 0.4), 0.003)
    many('Handtuchstange', [((0.46, 0.03, 0.03), (0.66, BACK - 0.12, z + 1.06), 0)], go, 0.006); box('Handtuch', (0.34, 0.05, 0.56), (0.66, BACK - 0.15, z + 0.80), cloth('hand', (0.10, 0.46, 0.46)), bevel=0.02); many('Handtuchstreifen', [((0.345, 0.055, 0.04), (0.66, BACK - 0.15, z + 0.62 + 0.07 * i), 0) for i in range(2)], cloth('weiss_h', (0.75, 0.72, 0.74)), 0.004)
    bl = mat('blase', (0.55, 0.75, 0.90), 0.05, coat=1, emit=0.10)
    for x, y, zz, r in ((1.62, -0.3, 1.02, 0.06), (1.78, -0.42, 1.30, 0.04), (2.96, -0.5, 1.20, 0.055), (2.46, -0.45, 1.46, 0.035), (1.46, -0.2, 1.56, 0.045), (2.08, -0.5, 1.12, 0.045), (3.12, -0.4, 0.98, 0.035)): ball('Blase', r, (x, y, z + zz), bl)
    box('Badematte', (1.3, 0.36, 0.03), (bx, -0.78, z + 0.022), cloth('hand', (0.10, 0.46, 0.46)), bevel=0.015)
    S(3)

# ================================================================ Burg: Blutmond-Kammer
def blutmond():
    x0, x1, z, h = room('blutmond', tint('wand_bm', (0.055, 0.055, 0.20), scale=1.4, bump=0.2, amt=0), tint('dielen_bm', (0.13, 0.08, 0.12), scale=5, stretch=(6, 0.7, 6), rough=0.25)); go = gold()
    panels(x0, x1, z, 0.56, tint('taefel_bm', (0.075, 0.06, 0.17), scale=5, stretch=(5, 5, 1), rough=0.35))
    if not GREY:  # Sternbilder: goldene Naegel mit Faeden
        st = glow('sternnagel', (1, 0.72, 0.34), 1.1); rr = random.Random(8)
        for pts in (((-3.22, 1.98), (-3.02, 1.72), (-2.82, 1.86), (-2.66, 1.62), (-2.42, 1.70)), ((-2.30, 2.10), (-2.08, 1.96), (-1.90, 2.08))):
            for p, q in zip(pts, pts[1:]): rod('Sternfaden', (p[0], BACK - 0.02, z + p[1]), (q[0], BACK - 0.02, z + q[1]), 0.006, 0.006, go, seg=6)
            for p in pts: shape('Sternnagel', [(0.045 * (1 if k % 2 == 0 else 0.4) * sin(k * pi / 4), 0.045 * (1 if k % 2 == 0 else 0.4) * cos(k * pi / 4)) for k in range(8)], 0.02, (p[0], BACK - 0.04, z + p[1]), st, bevel=0)
        for _ in range(26): shape('Sternnagel', [(q_ * (1 if k % 2 == 0 else 0.4) * sin(k * pi / 4), q_ * (1 if k % 2 == 0 else 0.4) * cos(k * pi / 4)) for k in range(8)] if (q_ := rr.uniform(0.012, 0.024)) else [], 0.01, (rr.uniform(x0 + 0.1, x1 - 0.1), BACK - 0.02, z + rr.uniform(0.75, h - 0.1)), st, bevel=0)
    door(TUEREN[7][0], z, tint('tuer_bm', (0.10, 0.09, 0.30), scale=5, stretch=(6, 1, 1)), 0.64, 1.45, frame=bhell()); fenster('blutmond', (0.30, 0.03, 0.10), 0.6, stoff=cloth('mondstoff', (0.26, 0.20, 0.52)))
    x, dz, w, hh = FENSTER['blutmond']
    if not ZU: ball('Mond', (0.27, 0.02, 0.27), (x, BACK - 0.065, z + dz + hh * 0.52), glow('blutmond_f', (1, 0.20, 0.06), 1.1)); light((x, 0.4, z + dz + 0.6), 18, (1, 0.25, 0.15), 0.25)
    S(0)
    # Rundbett vor der Mondscheibe
    bx = -2.42; sil, blau = cloth('silber', (0.62, 0.64, 0.80)), cloth('mitternacht', (0.12, 0.10, 0.46)); rot = cloth('blutrot', (0.52, 0.03, 0.05))
    o = lathe('Rundbett', [(0, 0.06), (0.90, 0.06), (0.95, 0.12), (0.95, 0.34), (0.90, 0.40), (0, 0.40)], blau, (0, 0, 0), 48); o.location = (bx, 0.06, z); o.scale = (1, 0.72, 1); many('Bettknopf', [((0.05, 0.03, 0.05), (bx + 0.94 * sin(t), 0.06 - 0.70 * cos(t), z + 0.23), 0) for t in np.linspace(-1.2, 1.2, 11)], go, 0.01)
    o = lathe('Matratze', [(0, 0.40), (0.84, 0.40), (0.88, 0.46), (0.84, 0.54), (0, 0.56)], sil, (0, 0, 0), 48); o.location = (bx, 0.06, z); o.scale = (1, 0.72, 1); blanket((bx + 0.24, 0.0, z + 0.60), (1.02, 1.02, 0.17), rot); ball('Kissen', (0.25, 0.20, 0.14), (bx - 0.50, 0.18, z + 0.68), sil, rot=(0.4, -0.2, 0)); ball('Kissen', (0.18, 0.16, 0.12), (bx - 0.32, -0.12, z + 0.66), rot, rot=(0.4, -0.2, 0))
    rod('Mondlehne', (bx, 0.72, z + 0.92), (bx, 0.80, z + 0.92), 0.66, 0.66, mat('mondsilber', (0.62, 0.52, 0.50), 0.4, 0.5), seg=64); torus('Lehnenring', 0.67, 0.045, (bx, 0.72, z + 0.92), go, (pi / 2, 0, 0)); [ball('Lehnenkrater', (r, 0.02, r), (bx + dx, 0.715, z + 0.92 + dz_), mat('kratersilber', (0.42, 0.32, 0.34), 0.6)) for dx, dz_, r in ((-0.26, 0.26, 0.13), (0.22, 0.34, 0.09), (0.36, 0.02, 0.12), (0.0, 0.46, 0.06))]
    S(1)
    # Planetenlampe
    px, pz = -1.62, z + 1.70; rod('Planetenstange', (px, -0.25, pz), (px, -0.25, z + h), 0.012, 0.012, go); ball('Sonnenkugel', 0.13, (px, -0.25, pz), glow('sonnenkugel', (1, 0.58, 0.18), 1.15)); light((px, -0.55, pz), 22, (1, 0.62, 0.30), 0.12)
    for r, a_, s_, c in ((0.27, 0.6, 0.045, (0.10, 0.42, 0.62)), (0.40, 2.7, 0.06, (0.62, 0.16, 0.10)), (0.40, 5.5, 0.04, (0.30, 0.55, 0.20)), (0.27, 3.9, 0.035, (0.60, 0.50, 0.30))):
        o = torus('Umlaufbahn', r, 0.008, (px, -0.25, pz), go); o.rotation_euler = (0.32, 0.12, 0); ball('Planet', s_, (px + r * cos(a_), -0.25 + 0.3 * r * sin(a_), pz + 0.32 * r * sin(a_)), mat('planet%.2f' % c[0], c, 0.35, coat=0.5))
    lantern(-3.20, -0.35, z + 1.52, 0.95, 11, hang=0.44, rgb=(1, 0.38, 0.16)); light((-1.9, -0.78, z + 1.95), 34, (0.86, 0.78, 1.0), 0.25); leuchter(-0.28, -0.55, z, 0.90, 9)
    S(2)
    # Grosses Messingteleskop, Mondkalender, Teppich
    tx = -0.92; [rod('Dreibein', (tx, -0.42, z + 0.66), (tx + 0.27 * cos(t), -0.42 + 0.2 * sin(t), z), 0.024, 0.018, wood()) for t in (0.3, 2.4, 4.5)]; rod('Fernrohr', (tx + 0.24, -0.50, z + 0.50), (tx - 0.20, -0.32, z + 1.02), 0.055, 0.10, go); rod('Fernrohr2', (tx + 0.33, -0.54, z + 0.40), (tx + 0.22, -0.49, z + 0.53), 0.035, 0.045, go); torus('Rohrring', 0.105, 0.018, (tx - 0.20, -0.32, z + 1.02), iron(), (0.0, -0.70, 0))
    for i in range(5): ball('Mondphase', (0.07, 0.03, 0.07), (-3.10 + 0.24 * i, BACK - 0.05, z + 1.40 + 0.03 * sin(i * pi / 4)), mat('phase', (0.75, 0.22, 0.12), 0.5, emit=0.15)) if i not in (0, 1, 2, 3) else None
    box('Teppich', (1.9, 0.44, 0.02), (bx, -0.75, z + 0.012), blau, bevel=0.01); many('Teppichrand', [((0.05, 0.44, 0.025), (bx + s * 0.90, -0.75, z + 0.013), 0) for s in (-1, 1)], go, 0.004)
    m = mat('fmaus', (0.26, 0.15, 0.24), 0.8); minibat(-0.40, 0.10, z + h - 0.06, 0.95, m, True); web(x0 + 0.02, z + h - 0.02, 0.5, -pi / 2, 0)
    S(3)

# ================================================================ Burg: Nachtfluegel-Suite (im Konzertfluegel schlaeft es sich am besten)
def nachtfluegel():
    x0, x1, z, h = room('nachtfluegel', tint('wand_nf', (0.36, 0.25, 0.17), scale=1.5, amt=0), tint('dielen_nf', (0.16, 0.075, 0.05), scale=5, stretch=(6, 0.7, 6), rough=0.2)); go = gold(); sw, el = lack(), mat('elfenbein', (0.74, 0.66, 0.54), 0.25, coat=0.6)
    damast(x0, x1, z + 0.66, z + h, tint('tapete_nf', (0.50, 0.36, 0.22), amt=0.06), 0.12)
    # Sockel aus Klaviertasten
    n = 22; w = (x1 - x0) / n; many('Tastensockel', [((w - 0.010, 0.07, 0.58), (x0 + w * (i + 0.5), BACK - 0.03, z + 0.31), 0) for i in range(n)], el, 0.008); many('Schwarztasten', [((w * 0.56, 0.09, 0.34), (x0 + w * (i + 1), BACK - 0.05, z + 0.43), 0) for i in range(n - 1) if i % 7 not in (2, 6)], sw, 0.008); many('Sockelleiste', [((x1 - x0, 0.10, 0.06), ((x0 + x1) / 2, BACK - 0.05, z + 0.63), 0)], go, 0.012)
    door(TUEREN[8][0], z, tint('tuer_nf', (0.30, 0.11, 0.05), scale=5, stretch=(6, 1, 1)), 0.66, 1.45, frame=bhell()); fenster('nachtfluegel', (0.18, 0.12, 0.62), stoff=cloth('champagner', (0.60, 0.40, 0.16)))
    S(0)
    # Konzertfluegel als Bett: Deckel offen, Matratze drin
    bx = 2.38; g = empty('Fluegelbett'); g.rotation_mode = 'XYZ'; g.location = (bx, 0.10, z + 0.50); g.rotation_euler = (0.36, 0, 0)
    um = [(-0.98, -0.46), (0.40, -0.46), (0.74, -0.40), (0.94, -0.20), (0.96, 0.05), (0.80, 0.22), (0.52, 0.28), (0.26, 0.36), (0.02, 0.50), (-0.30, 0.56), (-0.98, 0.56)]; grundriss('Korpus', um, 0, 0.30, sw, g, 0.03)
    inn = [(x * 0.93 + 0.0, y * 0.88 + 0.004) for x, y in um]; grundriss('Zarge', inn, 0.27, 0.315, go, g, 0.004); grundriss('Matratze', [(x * 0.88 + 0.01, y * 0.80) for x, y in um], 0.27, 0.40, cloth('kissen', (0.72, 0.66, 0.70)), g, 0.05)
    blanket((0.22, -0.08, 0.42), (0.98, 0.66, 0.16), samt(), g); ball('Kissen', (0.20, 0.27, 0.10), (-0.62, 0.04, 0.46), cloth('champagner', (0.60, 0.40, 0.16)), g)
    many('Fluegelbein', [((0.11, 0.11, 0.46), (bx + x, y, z + 0.23), 0) for x, y in ((-0.82, -0.22), (0.58, -0.22), (-0.72, 0.52))], sw, 0.03); [ball('Rolle', 0.05, (bx + x, y, z + 0.05), go) for x, y in ((-0.82, -0.22), (0.58, -0.22), (-0.72, 0.52))]
    # Tastatur an der Vorderkante, Deckel nach hinten hochgestellt
    k = many('Klaviatur', [((0.062, 0.15, 0.035), (-0.90 + 0.069 * i, -0.52, 0.215), 0) for i in range(20)], el, 0.006); k.parent = g; k = many('Obertasten', [((0.034, 0.09, 0.045), (-0.866 + 0.069 * i, -0.50, 0.245), 0) for i in range(19) if i % 7 not in (2, 6)], sw, 0.005); k.parent = g; k = many('Klaviaturboden', [((1.44, 0.17, 0.06), (-0.24, -0.52, 0.17), 0)], sw, 0.01); k.parent = g
    shape('Fluegeldeckel', [(-0.98, 0), (0.96, 0), (0.94, 0.22), (0.80, 0.42), (0.48, 0.52), (0.20, 0.66), (-0.05, 0.86), (-0.34, 0.95), (-0.98, 0.95)], 0.05, (bx, 0.66, z + 0.94), sw, (-0.16, 0, 0), 0.02); shape('Deckelrand', [(-0.90, 0.06), (0.86, 0.06), (0.83, 0.22), (0.72, 0.35), (0.44, 0.44), (0.15, 0.58), (-0.09, 0.77), (-0.36, 0.86), (-0.90, 0.86)], 0.02, (bx, 0.645, z + 0.94), mat('deckelgold', (0.40, 0.21, 0.06), 0.3, 0.8), (-0.16, 0, 0), 0.006)
    S(1)
    leuchter(3.24, -0.62, z, 0.95, 11); chandelier(1.70, -0.25, z + 1.90, 0.30, 6, z + h, 6); lantern(0.98, -0.30, z + 1.56, 0.9, 9, hang=0.40, rgb=(1, 0.45, 0.16)); light((1.9, -0.78, z + 1.98), 34, (1, 0.80, 0.60), 0.25)
    S(2)
    # Hocker, Metronom, Geige, schwebende Noten
    lathe('Klavierhocker', [(0, 0), (0.17, 0), (0.13, 0.05), (0.04, 0.10), (0.04, 0.30), (0.17, 0.36), (0.19, 0.42), (0.15, 0.47), (0, 0.48)], sw, (1.12, -0.60, z), 28); lathe('Hockerpolster', [(0, 0.44), (0.16, 0.44), (0.18, 0.49), (0.14, 0.54), (0, 0.55)], samt(), (1.12, -0.60, z), 28)
    vx, vz = 0.94, z + 1.62; ge = tint('geige', (0.50, 0.17, 0.035), rough=0.2, amt=0, coat=0.7); [ball('Geige', (r, 0.05, r * 0.88), (3.18, BACK - 0.09, z + 1.42 + d), ge) for r, d in ((0.155, 0.0), (0.12, 0.21))]; box('Geigenhals', (0.04, 0.04, 0.36), (3.18, BACK - 0.13, z + 1.80), sw, bevel=0.01); ball('Schnecke', 0.035, (3.18, BACK - 0.13, z + 2.0), sw); many('Saiten', [((0.004, 0.004, 0.62), (3.165 + 0.01 * i, BACK - 0.155, z + 1.66), 0) for i in range(4)], el, 0)
    no = glow('note', (1, 0.70, 0.24), 1.1)
    for x, y, zz, s, d in ((1.56, -0.55, 1.34, 1.0, False), (2.06, -0.62, 1.62, 0.85, True), (2.78, -0.60, 1.92, 0.8, False), (3.02, -0.62, 1.30, 0.7, True)):
        for q in ((0, 0.17) if d else (0,)): ball('Note', (0.055 * s, 0.02, 0.042 * s), (x + q * s, y, z + zz), no, rot=(0, -0.35, 0)); box('Notenhals', (0.014 * s, 0.014, 0.24 * s), (x + q * s + 0.046 * s, y, z + zz + 0.12 * s), no, bevel=0)
        box('Notenbalken', (0.19 * s, 0.014, 0.045 * s) if d else (0.08 * s, 0.014, 0.05 * s), (x + (0.13 if d else 0.08) * s, y, z + zz + 0.225 * s), no, (0, 0 if d else 0.5, 0), 0)
    box('Teppich', (1.8, 0.42, 0.02), (bx, -0.76, z + 0.012), samt(), bevel=0.01); many('Teppichrand', [((0.05, 0.42, 0.025), (bx + s * 0.85, -0.76, z + 0.013), 0) for s in (-1, 1)], go, 0.004)
    S(3)
EIGEN = {k for k in globals()} - {'EIGEN'}
