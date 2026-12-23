"""Burg Dracula: zweites Haus fuer dieselbe Kamera wie nachtruh.py, mit eigenem Raster und eigener Silhouette.

  python nachtruh.py final burg.png --no-chars --hotel burg            fertige Burg
  ... --vorhang zu        alle Fenstervorhaenge geschlossen (fuer die Sonnenaufgang-Regel)
  ... --ruine voll        nach hundert Jahren Leerstand
S(n) in jeder Bau-Funktion ordnet alles seit dem letzten Aufruf dem Herricht-Schritt n zu (siehe schritte.py).
"""
from kit import *

from burg_raster import BURG, FENSTER, TUEREN
HEIL = 'kerker'
EIN = (2.56, 1.00, 1.95)
VON = [set()]
def S(n):
    for o in set(bpy.data.objects) - VON[0]: o['schritt'] = n
    VON[0] = set(bpy.data.objects)

EIGEN = set()
def bauen(H, zu):
    g = globals(); g.update({k: v for k, v in H.items() if not k.startswith('__') and k not in EIGEN})
    H['ROOMS'].clear(); H['ROOMS'].update(BURG); globals()['ROOMS'] = H['ROOMS']; globals()['ZU'] = zu
    H.update(TUEREN=TUEREN, HEIL=HEIL, FAHNEN=[(1.7, 3.1, 0.6, 0.8, (0.33, 0.06, 0.10)), (-2.3, 8.1, 0.6, 0.8, (0.08, 0.22, 0.16)), (2.2, 5.6, 0.55, 0.7, (0.36, 0.05, 0.08))], DACHSCHADEN=dachschaden)
    for bau in (house, reception, bar, kerker, rot, ahnen, loft, turmgemach, suite, garden):
        VON[0] = vorher = set(bpy.data.objects); bau()
        for o in set(bpy.data.objects) - vorher: o['bereich'] = bau.__name__
    import stock5
    stock5.bauen({**H, **{k: g[k] for k in ('bhell', 'lack', 'samt', 'damast', 'fenster', 'leuchter', 'minibat', 'fledermaus', 'FENSTER', 'TUEREN', 'ZU')}}, ('blutmond', 'nachtfluegel'))

# ================================================================ Material und Bauteile
bstein = lambda: tint('burgstein', (0.155, 0.165, 0.235), scale=5, rough=0.85, bump=0.6)
bhell = lambda: tint('burghell', (0.27, 0.27, 0.36), scale=4, rough=0.8, bump=0.5, amt=0.14)
samt = lambda: cloth('samt', (0.50, 0.025, 0.05))
lack = lambda: tint('lack', (0.045, 0.028, 0.05), scale=5, stretch=(1, 5, 5), rough=0.22, bump=0.1, coat=0.6)
def fledermaus(x, y, z, s, m, parent=None):
    """Wappentier: flacher Umriss."""
    h = [(0, .02), (.05, .16), (.10, .24), (.13, .13), (.22, .10), (.42, .26), (.66, .30), (.90, .12), (1.0, -.16), (.82, -.05), (.66, -.20), (.52, -.08), (.36, -.24), (.20, -.10), (.08, -.26), (0, -.36)]
    pts = [(a * s, b * s) for a, b in h] + [(-a * s, b * s) for a, b in h[-2:0:-1]]
    return shape('Wappen', pts, 0.04, (x, y, z), m, bevel=0.006, parent=parent)
def fenster(raum, rgb=(0.20, 0.14, 0.62), e=0.55, stoff=None):
    """Spitzbogenfenster mit Nachthimmel, Stange und Vorhang: zur Seite gerafft oder geschlossen."""
    x, dz, w, h = FENSTER[raum]; z = ROOMS[raum][2] + dz; m = stoff or samt()
    window(x, z, w, h, rgb, e, 0.5, frame=bhell())
    rod('Stange', (x - w * 0.86, BACK - 0.24, z + h + 0.10), (x + w * 0.86, BACK - 0.24, z + h + 0.10), 0.022, 0.022, gold()); [ball('Knauf', 0.045, (x + s * w * 0.88, BACK - 0.24, z + h + 0.10), gold()) for s in (-1, 1)]
    if ZU:
        for s in (-1, 1): curtain(x - s * w * 0.40, z - 0.16, z + h + 0.09, w * 0.86, m, BACK - 0.23, s, 5)
    else:
        for s in (-1, 1): curtain(x + s * w * 0.68, z - 0.16, z + h + 0.09, 0.24, m, BACK - 0.23, -s, 3)
        light((x, 0.45, z + h * 0.5), 14, (0.72, 0.55, 1.0), 0.25)
def fackel(x, y, z, e=11):
    rod('Fackel', (x, y, z), (x, y - 0.10, z + 0.34), 0.028, 0.05, wood()); torus('Fackelring', 0.052, 0.014, (x, y - 0.09, z + 0.30), iron()); flame(x, y - 0.11, z + 0.36, 0.20); light((x, y - 0.24, z + 0.50), e, (1, 0.48, 0.16), 0.06)
def leuchter(x, y, z, h=0.85, e=9, n=3):
    lathe('Leuchter', [(0, 0), (0.13, 0), (0.13, 0.04), (0.03, 0.08), (0.03, h - 0.06), (0.05, h), (0, h)], gold(), (x, y, z), 20)
    for i in range(n):
        d = (i - (n - 1) / 2) * 0.15
        if d: tube('Leuchterarm', [(x, y, z + h - 0.12), (x + d * 0.6, y, z + h - 0.16), (x + d, y, z + h - 0.02)], 0.016, gold())
        candle(x + d, y, z + h - (0.02 if d else 0), 0.14 if d else 0.18, 0.028, e if not d else 0)
def damast(x0, x1, z0, z1, m, s=0.13):
    """Tapete mit versetzten Rauten."""
    if GREY: return
    it = []; r = 0
    for z in np.arange(z0 + 0.12, z1 - 0.08, 0.25):
        for x in np.arange(x0 + 0.14 + (0.16 if r % 2 else 0), x1 - 0.08, 0.32): it.append(((s, 0.012, s), (x, BACK - 0.004, z), pi / 4))
        r += 1
    many('Tapete', it, m, 0.004)
def rahmenbild(x, z, w, h, art, m=None):
    """Ahnenbild: Vampir im Schattenriss, jeder mit anderem Haar."""
    g = m or gold(); many('Rahmen', [((w + 0.12, 0.06, 0.06), (x, BACK - 0.05, z + s * h / 2), 0) for s in (-1, 1)] + [((0.06, 0.06, h + 0.12), (x + s * w / 2, BACK - 0.05, z), 0) for s in (-1, 1)], g, 0.014)
    box('Bild', (w, 0.02, h), (x, BACK - 0.03, z), mat('bild%d' % art, ((0.30, 0.13, 0.07), (0.09, 0.20, 0.17), (0.22, 0.08, 0.24), (0.30, 0.22, 0.08))[art % 4], 0.7), bevel=0)
    ha = mat('ahnhaut', (0.55, 0.56, 0.66), 0.6); d = mat('schwarz', (0.01, 0.01, 0.015), 0.3); r = min(w, h) * 0.21; y = BACK - 0.05
    shape('Ahne', [(-r * 1.9, -h / 2 + 0.03), (r * 1.9, -h / 2 + 0.03), (r * 1.5, -h * 0.16), (r * 2.0, h * 0.10), (0, -h * 0.12), (-r * 2.0, h * 0.10), (-r * 1.5, -h * 0.16)], 0.02, (x, y, z), d, bevel=0.004)
    ball('Ahnkopf', (r * 0.92, 0.03, r * 1.08), (x, y - 0.01, z + h * 0.09), ha)
    if art % 4 == 0: shape('Haar', [(-r, h * 0.10), (-r * 1.02, h * 0.27), (0, h * 0.33), (r * 1.02, h * 0.27), (r, h * 0.10), (r * 0.5, h * 0.22), (0, h * 0.13), (-r * 0.5, h * 0.22)], 0.02, (x, y - 0.045, z), d, bevel=0.003)
    if art % 4 == 1: ball('Haar', (r * 0.95, 0.03, r * 1.3), (x, y - 0.0, z + h * 0.27), mat('weisshaar', (0.7, 0.68, 0.72), 0.6)); many('Straehne', [((r * 0.28, 0.02, r * 2.0), (x + r * 0.35, y - 0.04, z + h * 0.30), 0.12)], d, 0.004)
    if art % 4 == 2: many('Bart', [((r * 1.3, 0.02, r * 0.28), (x, y - 0.05, z + h * 0.03), 0)], d, 0.01); ball('Hut', (r * 1.5, 0.03, r * 0.25), (x, y - 0.04, z + h * 0.21), d); box('Zylinder', (r * 1.5, 0.03, r * 1.2), (x, y - 0.04, z + h * 0.31), d)
    if art % 4 == 3: [ball('Haar', (r * 0.5, 0.03, r * 0.9), (x + s * r * 0.95, y, z + h * 0.10), mat('rothaar', (0.45, 0.10, 0.03), 0.6)) for s in (-1, 1)]; ball('Haar', (r, 0.03, r * 0.5), (x, y - 0.03, z + h * 0.23), mat('rothaar', (0.45, 0.10, 0.03), 0.6))
    for s in (-1, 1): ball('Ahnauge', r * 0.17, (x + s * r * 0.36, y - 0.04, z + h * 0.11), glow('ahnauge', (1, 0.55, 0.12), 0.9))

# ================================================================ Haus
def zinnen(x0, x1, z, y, m, w=0.34, h=0.34, lu=0.24):
    n = max(1, round((x1 - x0 + lu) / (w + lu))); k = (x1 - x0 + lu) / n
    many('Zinne', [((k - lu, 0.34, h), (x0 + (k - lu) / 2 + i * k, y, z + h / 2), 0) for i in range(n)], m, 0.03); many('Zinnendeckel', [((k - lu + 0.08, 0.42, 0.07), (x0 + (k - lu) / 2 + i * k, y, z + h + 0.03), 0) for i in range(n)], bhell(), 0.02)
def kegel(x, z, r, h, m, name='Turm', y=0.0):
    """Spitzes, leicht geschwungenes Kegeldach aus einzelnen Ziegeln."""
    prof = [(r * a, h * b) for a, b in ((1.0, 0.0), (0.80, 0.10), (0.60, 0.27), (0.38, 0.52), (0.18, 0.78), (0.03, 1.0))]; lathe(name + 'dach', [(max(p - 0.05, 0.01), q) for p, q in prof] + [(0, h * 0.99)], m, (x, y, z), 32)
    if not GREY:
        P, Q = [p[1] for p in prof], [p[0] for p in prof]
        def f(bm):
            for k, hh in enumerate(np.arange(0.0, h * 0.95, 0.18)):
                rr, r2 = np.interp(hh, P, Q), np.interp(hh + 0.2, P, Q); n = max(7, int(2 * pi * rr / 0.27)); tilt = math.atan2(rr - r2, 0.2)
                for i in range(n): a = 2 * pi * (i + 0.5 * (k % 2)) / n; bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((rr, 0, hh + 0.09)) @ Matrix.Rotation(-tilt + 0.10, 4, 'Y') @ Matrix.Diagonal((0.05, 2 * pi * rr / n * 0.95, 0.27, 1)))
        bm_obj(name + 'ziegel', f, m, False, None, (x, y, z), bevel=0.016)
    rod(name + 'spitze', (x, y, z + h - 0.06), (x, y, z + h + 0.5), 0.045, 0.006, iron()); ball(name + 'kugel', 0.075, (x, y, z + h + 0.12), gold())
def wasserspeier(x, y, z, s, k=1.0):
    m = bhell(); ball('SpeierKoerper', (0.19 * k, 0.20 * k, 0.24 * k), (x, y, z + 0.22 * k), m); ball('SpeierKopf', (0.17 * k, 0.17 * k, 0.16 * k), (x + s * 0.05, y - 0.08, z + 0.52 * k), m)
    for d in (-1, 1): shape('SpeierOhr', [(-0.05 * k, 0), (0.05 * k, 0), (d * 0.05 * k, 0.17 * k)], 0.05, (x + s * 0.05 + d * 0.11 * k, y - 0.08, z + 0.62 * k), m); shape('SpeierFluegel', [(0, 0), (d * 0.42 * k, 0.30 * k), (d * 0.40 * k, 0.02), (d * 0.28 * k, -0.06 * k), (d * 0.20 * k, -0.16 * k), (0, -0.10 * k)], 0.05, (x + d * 0.10 * k, y + 0.12, z + 0.30 * k), m); ball('SpeierAuge', 0.032 * k, (x + s * 0.05 + d * 0.065 * k, y - 0.235 * k, z + 0.54 * k), glow('speierauge', (1, 0.35, 0.08), 1.2)); ball('SpeierFuss', (0.08 * k, 0.12 * k, 0.05 * k), (x + d * 0.11 * k, y - 0.14, z + 0.04), m)
def house():
    st, he, go = bstein(), bhell(), gold()
    for s in (-1, 1):
        top = 13.48
        box('Aussenmauer', (0.28, 2.1, top - 0.1), (s * 3.56, 0.02, top / 2), st, bevel=0)
        if not GREY:
            it = []; z = 0.1; r = 0
            while z < top - 0.1: h = 0.34; it.append(((0.31 + 0.10 * (r % 2), 0.24, h - 0.025), (s * 3.55, FRONT - 0.03, z + h / 2), R(-0.012, 0.012))); z += h; r += 1
            many('Ecksteine', it, st, 0.04)
        # schmale Strebepfeiler
        shape('Strebepfeiler', [(0, 0), (s * 0.42, 0), (s * 0.34, 2.2), (s * 0.26, 2.3), (s * 0.20, 4.4), (0, 4.9)] if s > 0 else [(0, 0), (0, 4.9), (-0.20, 4.4), (-0.26, 2.3), (-0.34, 2.2), (-0.42, 0)], 0.7, (s * 3.70, FRONT + 0.25, 0.1), st, bevel=0.03)
    for z in (3.53, 5.98, 8.40, 10.88, 13.44):
        box('Gesims', (7.36, 0.30, 0.17), (0, FRONT - 0.05, z), he, (0, 0, 0), 0.04); box('Geschossdecke', (7.2, 1.98, 0.14), (0, 0.05, z - 0.01), st, bevel=0)
        if not GREY: many('Zahnfries', [((0.14, 0.10, 0.11), (x, FRONT - 0.16, z - 0.12), 0) for x in np.arange(-3.5, 3.55, 0.28)], st, 0.018)
    for x, z, h in ((-0.54, 0.62, 2.82), (-0.64, 3.64, 2.26), (0.86, 6.06, 2.26), (0.02, 8.48, 2.32), (-1.10, 10.96, 2.40)):
        lathe('Pfeiler', [(0, 0), (0.15, 0), (0.15, 0.10), (0.10, 0.16), (0.095, h - 0.26), (0.16, h - 0.12), (0.16, h), (0, h)], he, (x, FRONT + 0.02, z), 8 if GREY else 24); box('Trennwand', (0.10, 1.9, h), (x, 0.02, z + h / 2), st, bevel=0); torus('Pfeilerring', 0.105, 0.02, (x, FRONT + 0.02, z + 0.42), go)
    # gemauerte Bogenzwickel in den oberen Ecken
    for x0, x1, z0, h in ROOMS.values():
        for s, x in ((1, x0), (-1, x1)):
            c = [(0, 0)] + [(s * 0.50 * (1 - sin(a)), -0.50 * (1 - cos(a))) for a in np.linspace(0, pi / 2, 8)]; c = [(0, 0), (s * 0.50, 0)] + [(s * 0.50 * (1 - sin(a)), -0.50 * (1 - cos(a))) for a in np.linspace(0, pi / 2, 9)][1:]
            shape('Zwickelstein', c if s < 0 else c[::-1], 0.12, (x, FRONT - 0.08, z0 + h + 0.03), he, bevel=0.012)
    box('Sockel', (7.5, 2.4, 0.56), (0, 0, 0.30), st, bevel=0.03)
    if not GREY: bricks(-3.72, 3.72, 0.02, 0.56, FRONT - 0.20, st, 0.62, 0.27, d=0.12)
    S(1); dach(); S(2)
def dach():
    st, he, go = bstein(), bhell(), gold(); z0 = 13.53; ro = tint('ziegel_b', (0.40, 0.03, 0.05), dark=0.45, scale=3, rough=0.5, amt=0.35)
    # grosser Westturm
    tx = -2.40; lathe('Turmkranz', [(0, 0), (1.36, 0), (1.36, 0.06), (1.62, 0.26), (1.62, 0.40), (0, 0.40)], he, (tx, 0, z0 - 0.06), 40); kegel(tx, z0 + 0.32, 1.72, 3.05, ro)
    if not GREY: many('Kragstein', [((0.12, 0.2, 0.20), (tx + 1.42 * sin(a), -1.42 * cos(a), z0 + 0.10), 0) for a in np.linspace(-1.2, 1.2, 11)], st, 0.02)
    # Wehrgang mit Mittelgiebel und Rosenfenster
    box('Wehrmauer', (4.0, 0.5, 0.52), (1.05, FRONT + 0.45, z0 + 0.24), st, bevel=0.02)
    if not GREY: bricks(-0.90, 3.0, z0 + 0.0, z0 + 0.50, FRONT + 0.19, st, 0.46, 0.25, 1.0, 0.06)
    zinnen(-0.72, -0.18, z0 + 0.50, FRONT + 0.40, st, 0.5); zinnen(1.98, 2.46, z0 + 0.50, FRONT + 0.40, st, 0.5)
    gx, gy = 0.95, FRONT + 0.10; g = [(-0.98, 0), (0.98, 0), (0.98, 0.72), (0.80, 0.72), (0.80, 1.02), (0.60, 1.02), (0.60, 1.40), (0.40, 1.40), (0.40, 1.80), (0.20, 1.80), (0.20, 2.14), (-0.20, 2.14), (-0.20, 1.80), (-0.40, 1.80), (-0.40, 1.40), (-0.60, 1.40), (-0.60, 1.02), (-0.80, 1.02), (-0.80, 0.72), (-0.98, 0.72)]
    shape('Giebel', g, 0.35, (gx, gy, z0), st, bevel=0.02); many('Giebelstufe', [((0.30, 0.50, 0.08), (gx + s * x, gy + 0.16, z0 + z), 0) for s in (-1, 1) for x, z in ((0.90, 0.74), (0.72, 1.04), (0.52, 1.42), (0.32, 1.82))] + [((0.52, 0.52, 0.09), (gx, gy + 0.16, z0 + 2.16), 0)], he, 0.02)
    if not GREY:
        for z, w in ((0.03, 0.9), (0.28, 0.9), (0.53, 0.88)): bricks(gx - w, gx - 0.56, z0 + z, z0 + z + 0.24, gy - 0.01, st, 0.3, 0.24, 1, 0.05); bricks(gx + 0.56, gx + w, z0 + z, z0 + z + 0.24, gy - 0.01, st, 0.3, 0.24, 1, 0.05)
    rz = z0 + 0.86; rod('Rosenglas', (gx, gy - 0.01, rz), (gx, gy - 0.03, rz), 0.46, 0.46, glow('rose_g', (1, 0.16, 0.10), 1.15), seg=48); torus('Rosenring', 0.49, 0.06, (gx, gy - 0.05, rz), he, (pi / 2, 0, 0)); torus('Rosenring', 0.16, 0.025, (gx, gy - 0.05, rz), go, (pi / 2, 0, 0))
    for i in range(8): a = 2 * pi * i / 8; rod('Rosenstab', (gx + 0.16 * cos(a), gy - 0.05, rz + 0.16 * sin(a)), (gx + 0.46 * cos(a), gy - 0.05, rz + 0.46 * sin(a)), 0.02, 0.02, he); b = a + pi / 8; ball('Rosenblatt', (0.075, 0.02, 0.075), (gx + 0.33 * cos(b), gy - 0.03, rz + 0.33 * sin(b)), glow('rose_o', (1, 0.55, 0.12), 1.0))
    fledermaus(gx, gy - 0.05, z0 + 1.68, 0.26, go); rod('Giebelspitze', (gx, gy + 0.15, z0 + 2.2), (gx, gy + 0.15, z0 + 2.75), 0.035, 0.005, iron()); ball('Giebelkugel', 0.07, (gx, gy + 0.15, z0 + 2.32), go); light((gx, gy - 0.7, rz), 20, (1, 0.25, 0.15), 0.3)
    wasserspeier(-0.44, FRONT + 0.30, z0 + 0.88, 1, 1.0); wasserspeier(2.22, FRONT + 0.30, z0 + 0.88, -1, 1.0)
    # kleiner Ostturm
    ox = 3.05; lathe('Osttrommel', [(0, 0), (0.58, 0), (0.58, 1.30), (0.72, 1.46), (0.72, 1.56), (0, 1.56)], st, (ox, FRONT + 0.75, z0 - 0.02), 32)
    if not GREY: many('Trommelstein', [((0.26, 0.05, 0.16), (ox + 0.585 * sin(a), FRONT + 0.75 - 0.585 * cos(a), z0 + z), 0) for a, z in ((-0.8, 0.2), (-0.3, 0.55), (0.6, 0.3), (0.3, 1.15), (-0.7, 1.0), (0.9, 0.9))], he, 0.02)
    shape('Schlitz', arch(0.20, 0.52, 10, 0.5), 0.04, (ox, FRONT + 0.14, z0 + 0.50), glow('schlitz', (1, 0.55, 0.16), 1.1), bevel=0); arch_frame(0.20, 0.52, 0.06, 0.06, (ox, FRONT + 0.11, z0 + 0.50), he, 0.5); kegel(ox, z0 + 1.52, 0.84, 1.75, ro, 'Ost', FRONT + 0.75)
    light((tx, -2.6, z0 + 1.0), 16, (0.75, 0.55, 1.0), 0.3)
def dachschaden(H, brett, nagel, loch, alt, U, many, shape, haufen, ziegel):
    def dachloch(x, z, w, h, y, kipp=-0.35, n=11):
        p = [(w / 2 * cos(a) * q, h / 2 * sin(a) * q) for a, q in ((2 * pi * i / n, U(0.72, 1.15)) for i in range(n))]
        shape('Dachloch', p, 0.05, (x, y, z), loch, (kipp, 0, 0), bevel=0); many('Sparren', [((0.06, 0.05, h * 1.05), (x + w * k, y - 0.06, z), 0.12) for k in (-0.25, 0.05, 0.33)] + [((w * 1.05, 0.04, 0.05), (x, y - 0.09, z + h * k), 0.06) for k in (-0.2, 0.18)], alt, 0.01)
    dachloch(-2.75, 14.43, 0.85, 0.80, -1.32); dachloch(-2.05, 15.08, 0.45, 0.50, -0.95); dachloch(3.05, 15.43, 0.34, 0.40, -0.80)
    for z, a, l in ((14.28, 0.35, 1.25), (14.50, -0.42, 1.25)): brett(0.95, FRONT - 0.10, z, l, a, 0.17, 0.06); nagel(0.95 - l * 0.4 * cos(a), FRONT - 0.15, z + l * 0.4 * sin(a)); nagel(0.95 + l * 0.4 * cos(a), FRONT - 0.15, z - l * 0.4 * sin(a))
    many('Ziegelbruch', [((U(0.16, 0.30), 0.2, 0.05), (U(-3.7, 2.4), -1.16, 13.58 + U(0, 0.08)), U(-0.6, 0.6)) for i in range(30)], ziegel, 0.012)
    brett(-2.9, FRONT - 0.30, 5.92, 1.5, 0.22, 0.2, 0.07); brett(2.6, FRONT - 0.30, 8.32, 1.4, -0.18, 0.2, 0.07); brett(-1.3, FRONT - 0.30, 3.45, 1.7, 0.12, 0.2, 0.07)

# ================================================================ Raeume
def reception():
    x0, x1, z, h = room('empfang', tint('wand_h', (0.13, 0.10, 0.17), scale=1.5, bump=0.3, amt=0), tint('dielen_h', (0.20, 0.17, 0.22), scale=3, stretch=(1, 1, 1), rough=0.22), EIN)
    if not GREY:
        bricks(x0, EIN[0] - 0.62, z + 0.8, z + h, BACK - 0.02, tint('stein_h', (0.19, 0.16, 0.25), rough=0.85), 0.58, 0.32, 1.0, 0.07)
        many('Fliese', [((0.46, 0.46, 0.02), (x0 + 0.24 + 0.48 * i, -0.76 + 0.48 * j, z + 0.006), 0) for i in range(8) for j in range(4) if (i + j) % 2], tint('fliese', (0.30, 0.06, 0.09), scale=3, rough=0.2, amt=0.1), 0.004)
    panels(x0, x1, z, 0.80, tint('taefel_h', (0.13, 0.05, 0.05), scale=5, stretch=(5, 5, 1), rough=0.4), EIN)
    door(EIN[0], z, wood(), EIN[1], EIN[2], open_=True, plaque=False, frame=bhell()); fledermaus(EIN[0], BACK - 0.22, z + EIN[2] + 0.30, 0.34, gold())
    for s in (-1, 1): lathe('Portalsaeule', [(0, 0), (0.13, 0), (0.13, 0.10), (0.08, 0.15), (0.075, 1.72), (0.14, 1.84), (0.14, 1.92), (0, 1.92)], bhell(), (EIN[0] + s * 0.74, 0.76, z), 24)
    S(0)
    # Empfangstresen aus Stein mit Fledermaus
    dx = 0.62; many('Tresen', [((1.80, 0.54, 0.10), (dx, -0.32, z + 0.90), 0)], lack(), 0.03); box('TresenKorpus', (1.50, 0.38, 0.86), (dx, -0.26, z + 0.43), bstein(), bevel=0.03); many('TresenEcke', [((0.16, 0.46, 0.86), (dx + s * 0.72, -0.28, z + 0.43), 0) for s in (-1, 1)], bhell(), 0.03); fledermaus(dx, -0.50, z + 0.50, 0.50, gold())
    lathe('Glocke', [(0.10, 0), (0.095, 0.03), (0.06, 0.08), (0.015, 0.10), (0.012, 0.13), (0, 0.135)], gold(), (dx + 0.55, -0.42, z + 0.95), 24); box('Buch', (0.36, 0.26, 0.06), (dx - 0.50, -0.40, z + 0.98), mat('b1', (0.35, 0.05, 0.05), 0.6), (0, 0, 0.12))
    S(1)
    leuchter(1.72, 0.30, z, 1.05, 12); fackel(-0.24, 0.72, z + 1.45, 13); fackel(1.72, BACK - 0.10, z + 1.62, 9); chandelier(0.75, -0.15, z + 2.22, 0.40, 8, z + h, 7); light((1.4, -0.75, z + 2.3), 44, (1, 0.60, 0.42), 0.25)
    S(2)
    # Schluesselbrett in Sargform, Wandteppich, roter Laeufer
    kx, kz = 0.66, z + 1.02; pts = [(-0.34, 0), (0.34, 0), (0.52, 0.86), (0.30, 1.22), (-0.30, 1.22), (-0.52, 0.86)]; shape('Schluesselbrett', pts, 0.07, (kx, BACK - 0.14, kz), lack(), bevel=0.02); shape('Brettfutter', [(a * 0.86, 0.06 + b * 0.90) for a, b in pts], 0.02, (kx, BACK - 0.16, kz), samt(), bevel=0.004)
    if not GREY:
        for j, n in enumerate((2, 3, 3)):
            for i in range(n): kk, zz = kx + (i - (n - 1) / 2) * 0.25, kz + 0.40 + 0.31 * j; torus('Schluessel', 0.036, 0.011, (kk, BACK - 0.20, zz), gold(), (pi / 2, 0, 0)); box('Bart', (0.018, 0.018, 0.14), (kk, BACK - 0.20, zz - 0.10), gold(), bevel=0.003); box('Zahn', (0.045, 0.018, 0.02), (kk + 0.02, BACK - 0.20, zz - 0.15), gold(), bevel=0.003)
    box('Teppich', (1.05, 1.9, 0.025), (EIN[0], -0.05, z + 0.02), samt(), bevel=0.01); many('Teppichrand', [((0.06, 1.9, 0.03), (EIN[0] + s * 0.48, -0.05, z + 0.022), 0) for s in (-1, 1)], gold(), 0.005)
    # Ritterruestung mit Umhang
    ax, ay = 3.16, -0.25; sm = mat('ruestung', (0.34, 0.36, 0.44), 0.25, 1.0); [rod('Rbein', (ax + s * 0.08, ay, z), (ax + s * 0.08, ay, z + 0.55), 0.06, 0.075, sm) for s in (-1, 1)]; ball('Rbrust', (0.19, 0.14, 0.26), (ax, ay, z + 0.82), sm); [ball('Rschulter', 0.10, (ax + s * 0.20, ay, z + 0.98), sm) for s in (-1, 1)]; ball('Rhelm', (0.13, 0.13, 0.17), (ax, ay, z + 1.22), sm); box('Rvisier', (0.19, 0.03, 0.025), (ax, ay - 0.125, z + 1.23), mat('dunkel', (0.01, 0.008, 0.015), 0.9)); ball('Rfeder', (0.05, 0.12, 0.13), (ax, ay + 0.04, z + 1.44), samt())
    rod('Rlanze', (ax - 0.24, ay - 0.1, z), (ax - 0.24, ay - 0.1, z + 1.75), 0.018, 0.018, wood()); rod('Rspitze', (ax - 0.24, ay - 0.1, z + 1.75), (ax - 0.24, ay - 0.1, z + 1.98), 0.05, 0.002, sm)
    S(3)
def fass(x, y, z, r, l, zapf=True):
    m = tint('fass', (0.30, 0.13, 0.055), scale=5, stretch=(5, 1, 5), rough=0.45); g = empty('Fass'); g.location = (x, y, z); g.rotation_euler = (pi / 2, 0, 0)
    lathe('Fassbauch', [(0, -l / 2 + 0.04), (r * 0.80, -l / 2 + 0.04), (r * 0.84, -l / 2), (r, -l * 0.12), (r, l * 0.12), (r * 0.84, l / 2), (r * 0.80, l / 2 - 0.04), (0, l / 2 - 0.04)], m, (0, 0, 0), 32, g)
    for zz, rr in ((-l * 0.40, 0.90), (-l * 0.17, 0.995), (l * 0.17, 0.995), (l * 0.40, 0.90)): torus('Fassreif', r * rr, 0.022, (0, 0, zz), iron(), (0, 0, 0), g)
    if zapf: rod('Zapfhahn', (x, y - l / 2, z - r * 0.35), (x, y - l / 2 - 0.16, z - r * 0.35), 0.028, 0.028, gold()); rod('Zapfgriff', (x, y - l / 2 - 0.12, z - r * 0.35), (x, y - l / 2 - 0.12, z - r * 0.35 + 0.12), 0.016, 0.022, gold())
def bar():
    x0, x1, z, h = room('bar', tint('wand_kl', (0.17, 0.075, 0.07), scale=1.6, bump=0.4, amt=0), tint('dielen_kl', (0.17, 0.12, 0.13), scale=3, rough=0.5))
    if not GREY: bricks(x0, x1, z + 0.1, z + h, BACK - 0.01, tint('stein_kl', (0.30, 0.12, 0.10), rough=0.8), 0.40, 0.20, 0.92, 0.07)
    door(TUEREN[0][0], z, tint('tuer_kl', (0.26, 0.10, 0.06), scale=5, stretch=(6, 1, 1)), 0.62, 1.50, frame=bhell()); arch_frame(1.70, 2.38, 0.16, 0.10, (-2.42, BACK - 0.12, z), bhell(), 0.1)
    S(0)
    cx = -2.42; many('Bar', [((1.74, 0.50, 0.10), (cx, -0.42, z + 0.88), 0)], lack(), 0.03); [box('BarFuss', (0.10, 0.4, 0.84), (cx + s * 0.80, -0.40, z + 0.42), beam()) for s in (-1, 1)]; [fass(cx + d, -0.38, z + 0.42, 0.37, 0.50, False) for d in (-0.38, 0.38)]; [fledermaus(cx + d, -0.68, z + 0.44, 0.22, gold()) for d in (-0.38, 0.38)]
    for x in (-2.95, -2.35): lathe('Hocker', [(0, 0.46), (0.17, 0.46), (0.19, 0.50), (0.16, 0.55), (0, 0.56)], samt(), (x, -0.86, z), 28); rod('HockerStange', (x, -0.86, z), (x, -0.86, z + 0.47), 0.035, 0.03, iron()); torus('Fussring', 0.12, 0.014, (x, -0.86, z + 0.18), iron())
    S(1)
    # leuchtende Karaffe als Herz des Kellers
    t = slime('blutwein', (0.85, 0.03, 0.10), 1.1); lathe('Karaffe', [(0, 0), (0.15, 0), (0.20, 0.10), (0.18, 0.22), (0.07, 0.34), (0.06, 0.44), (0.09, 0.48), (0, 0.44)], t, (-3.05, -0.42, z + 0.93), 32); light((-3.05, -0.68, z + 1.25), 14, (1, 0.12, 0.16), 0.12)
    lantern(-1.52, -0.1, z + 2.02, 1.0, 12, hang=0.42); fackel(-3.24, 0.55, z + 1.55, 12); light((-2.1, -0.8, z + 2.25), 34, (1, 0.62, 0.45), 0.25)
    S(2)
    # Weinregal und Faesser im Bogen
    for d, zz in ((-0.44, 0.34), (0.42, 0.34), (0.0, 0.98)): fass(cx + d, 0.52, z + zz + 0.04, 0.38, 0.66)
    wein = [((0.30, 0.02, 0.05), 0.12), ((0.42, 0.03, 0.08), 0.2), ((0.20, 0.03, 0.14), 0.1)]
    box('Regal', (1.36, 0.26, 0.05), (cx, BACK - 0.20, z + 1.60), woodx())
    if not GREY: [bottle(cx - 0.58 + 0.165 * i, BACK - 0.20, z + 1.625, 1.35, *wein[i % 3]) for i in range(8)]
    for x in (-1.95, -1.72): lathe('Kelch', [(0, 0), (0.06, 0), (0.05, 0.015), (0.012, 0.03), (0.012, 0.09), (0.06, 0.13), (0.07, 0.20), (0.055, 0.20), (0, 0.14)], gold(), (x, -0.48, z + 0.93), 24); ball('KelchSaft', (0.052, 0.052, 0.01), (x, -0.48, z + 1.12), t)
    S(3)
def kerker():
    x0, x1, z, h = room('kerker', tint('wand_ke', (0.11, 0.14, 0.20), scale=1.6, amt=0), tint('dielen_ke', (0.16, 0.18, 0.24), scale=3, rough=0.7))
    if not GREY: bricks(x0, x1, z + 0.08, z + h, BACK - 0.02, tint('stein_ke', (0.17, 0.22, 0.32), rough=0.85), 0.62, 0.36, 1.0, 0.09)
    d = TUEREN[1][0]; door(d, z, tint('tuer_ke', (0.20, 0.13, 0.10), scale=5, stretch=(6, 1, 1)), 0.62, 1.42, frame=bhell()); many('Tuergitter', [((0.02, 0.03, 0.22), (d + 0.06 * i, BACK - 0.12, z + 1.12), 0) for i in (-1, 0, 1)] + [((0.24, 0.03, 0.03), (d, BACK - 0.12, z + 1.12 + s * 0.11), 0) for s in (-1, 1)], iron(), 0.004); fenster('kerker', (0.12, 0.20, 0.72), stoff=cloth('kerkerblau', (0.12, 0.17, 0.42)))
    S(0)
    bx = -2.52; many('Podest', [((1.62, 0.90, 0.24), (bx, 0.12, z + 0.12), 0)], bhell(), 0.03); coffin(bx, 0.18, z + 0.30, tint('sarg_ke', (0.20, 0.15, 0.13), scale=5, stretch=(1, 5, 5)), cloth('kerkerblau', (0.12, 0.17, 0.42)), 1.56, 0.84)
    S(1)
    fackel(-3.22, 0.60, z + 1.30, 14); lathe('Stumpen', [(0, 0), (0.15, 0), (0.15, 0.05), (0.10, 0.09), (0.09, 0.40), (0.15, 0.45), (0.15, 0.49), (0, 0.49)], bhell(), (-1.50, -0.45, z), 24); [candle(-1.50 + a, -0.45 + a * 0.6, z + 0.49, b, 0.035, 9) for a, b in ((-0.06, 0.18), (0.05, 0.11), (0.0, 0.25))]; light((-2.1, -0.75, z + 1.9), 32, (0.80, 0.80, 1.0), 0.25)
    S(2)
    # Ketten mit Kuschelhase, Strichliste, Vorhaengeschloss
    for x, l in ((-2.95, 0.42), (-2.55, 0.34)):
        for i in range(int(l / 0.07)): torus('Kettenglied', 0.036, 0.011, (x, BACK - 0.13, z + 1.88 - 0.062 * i), iron(), (pi / 2 if i % 2 else 0, 0, pi / 2 if i % 2 else 0))
        torus('Schelle', 0.075, 0.018, (x, BACK - 0.14, z + 1.82 - l), iron(), (pi / 2, 0, 0))
    if not GREY: many('Strichliste', [((0.018, 0.01, 0.15), (-2.36 + 0.05 * i, BACK - 0.13, z + 1.62), 0.05) for i in range(4)] + [((0.26, 0.01, 0.018), (-2.285, BACK - 0.135, z + 1.62), 0.5)], bone(), 0.003)
    box('Matte', (1.0, 0.46, 0.02), (-2.4, -0.66, z + 0.012), cloth('stroh', (0.42, 0.30, 0.12)), bevel=0.01); ra = mat('ratte', (0.24, 0.22, 0.28), 0.8); ball('Ratte', (0.12, 0.08, 0.075), (-3.10, -0.72, z + 0.09), ra); ball('Rattenkopf', (0.06, 0.055, 0.055), (-2.97, -0.76, z + 0.12), ra); [ball('Rattenohr', 0.028, (-2.98 + d_, -0.75, z + 0.18), mat('rosa', (0.55, 0.25, 0.28), 0.6)) for d_ in (-0.03, 0.03)]; ball('Rattenauge', 0.012, (-2.94, -0.81, z + 0.135), mat('schwarz', (0.01, 0.01, 0.015), 0.3)); tube('Rattenschwanz', [(-3.20, -0.70, z + 0.05), (-3.30, -0.74, z + 0.03), (-3.34, -0.66, z + 0.05)], 0.012, mat('rosa', (0.55, 0.25, 0.28), 0.6))
    S(3)
def rot():
    x0, x1, z, h = room('rot', tint('wand_r', (0.33, 0.025, 0.045), scale=1.5, amt=0), tint('dielen_r', (0.14, 0.055, 0.05), scale=5, stretch=(6, 0.7, 6), rough=0.28))
    damast(x0, x1, z + 0.70, z + h, tint('tapete_r', (0.48, 0.05, 0.07), amt=0.08)); panels(x0, x1, z, 0.66, tint('taefel_r', (0.10, 0.03, 0.035), scale=5, stretch=(5, 5, 1), rough=0.35))
    door(TUEREN[2][0], z, tint('tuer_r', (0.24, 0.035, 0.04), scale=5, stretch=(6, 1, 1)), 0.68, 1.45, frame=bhell()); fenster('rot', (0.26, 0.12, 0.60))
    S(0)
    bx = 2.32; many('Podest', [((2.02, 1.0, 0.16), (bx, 0.12, z + 0.08), 0), ((1.86, 0.86, 0.12), (bx, 0.18, z + 0.22), 0)], lack(), 0.03); coffin(bx, 0.24, z + 0.36, lack(), samt(), 1.82, 0.90); [ball('Sarggriff', 0.045, (bx + d, -0.36, z + 0.42), gold()) for d in (-0.5, 0.0, 0.5)]
    S(1)
    leuchter(3.20, -0.50, z, 0.95, 12); lantern(0.30, -0.2, z + 1.66, 0.95, 11, hang=0.24, rgb=(1, 0.38, 0.16)); light((1.7, -0.75, z + 1.9), 34, (1, 0.60, 0.52), 0.25); candle(1.36, -0.55, z + 0.62, 0.16, e=8)
    S(2)
    # Grammofon, Spiegel ohne Spiegelbild, Rosen
    gx = 0.92; many('Tisch', [((0.72, 0.42, 0.06), (gx + 0.18, -0.50, z + 0.60), 0)] + [((0.06, 0.06, 0.58), (gx + 0.18 + s * 0.28, -0.50, z + 0.30), 0) for s in (-1, 1)], wood(), 0.015); box('Grammofon', (0.34, 0.30, 0.14), (gx, -0.50, z + 0.70), wood(), bevel=0.02); rod('Platte', (gx, -0.50, z + 0.775), (gx, -0.50, z + 0.79), 0.13, 0.13, mat('schwarz', (0.01, 0.01, 0.015), 0.3), seg=32)
    hg = empty('Trichter'); hg.location = (gx - 0.02, -0.44, z + 0.90); hg.rotation_euler = (0.9, 0.5, 0); lathe('Horn', [(0.02, 0), (0.035, 0.12), (0.08, 0.24), (0.20, 0.34), (0.215, 0.35), (0.07, 0.24), (0.0, 0.10)], gold(), (0, 0, 0), 28, hg)
    many('Spiegelrahmen', [((0.70, 0.06, 0.07), (bx, BACK - 0.06, z + 1.62 + s * 0.36), 0) for s in (-1, 1)] + [((0.07, 0.06, 0.78), (bx + s * 0.35, BACK - 0.06, z + 1.62), 0) for s in (-1, 1)], gold(), 0.02); box('Spiegel', (0.68, 0.02, 0.70), (bx, BACK - 0.04, z + 1.62), mat('spiegel', (0.55, 0.60, 0.72), 0.06, 1.0), bevel=0); fledermaus(bx, BACK - 0.10, z + 2.05, 0.22, gold())
    for i, (dx, dz) in enumerate(((0, 0.42), (-0.09, 0.36), (0.09, 0.37), (0.03, 0.30))): ball('Rose', 0.062, (1.22 + dx, -0.38, z + 0.63 + dz), cloth('rose', (0.60, 0.02, 0.05))); rod('Rosenstiel', (1.22, -0.38, z + 0.70), (1.22 + dx, -0.38, z + 0.60 + dz), 0.012, 0.012, green())
    lathe('Vase', [(0, 0), (0.06, 0), (0.09, 0.10), (0.04, 0.20), (0.055, 0.23), (0, 0.23)], lack(), (1.22, -0.38, z + 0.63), 24); box('Teppich', (1.6, 0.46, 0.02), (bx - 0.1, -0.70, z + 0.012), samt(), bevel=0.01)
    S(3)
def ahnen():
    x0, x1, z, h = room('ahnen', tint('wand_a', (0.035, 0.16, 0.12), scale=1.5, amt=0), tint('dielen_a', (0.25, 0.13, 0.07), scale=5, stretch=(6, 0.7, 6), rough=0.25))
    if not GREY: stripes(x0, x1, z + 0.62, z + h, tint('tapete_a', (0.055, 0.22, 0.165), amt=0.06), 0.28)
    panels(x0, x1, z, 0.58, tint('taefel_a', (0.17, 0.08, 0.045), scale=5, stretch=(5, 5, 1), rough=0.35)); door(TUEREN[3][0], z, tint('tuer_a', (0.06, 0.20, 0.15), scale=5, stretch=(6, 1, 1)), 0.68, 1.45, frame=bhell()); fenster('ahnen', (0.14, 0.20, 0.70), stoff=cloth('gold_s', (0.55, 0.30, 0.05)))
    S(0)
    # Recamiere in Smaragd mit goldenen Fuessen
    bx = -2.24; sm = cloth('smaragd', (0.03, 0.34, 0.22)); fu = gold(); blanket((bx, 0.08, z + 0.46), (2.02, 0.86, 0.30), sm); box('Liegerahmen', (2.02, 0.82, 0.10), (bx, 0.08, z + 0.28), wood(), bevel=0.03); [lathe('Liegefuss', [(0, 0), (0.05, 0), (0.07, 0.10), (0.04, 0.24), (0, 0.24)], fu, (bx + a * 0.90, 0.08 + b * 0.32, z), 16) for a in (-1, 1) for b in (-1, 1)]
    shape('Rueckenlehne', [(-1.02, 0), (0.86, 0), (0.80, 0.16), (0.30, 0.30), (-0.30, 0.52), (-0.80, 0.72), (-1.02, 0.62)], 0.18, (bx, 0.44, z + 0.50), sm, bevel=0.06); rod('Nackenrolle', (bx - 0.86, -0.28, z + 0.70), (bx - 0.86, 0.44, z + 0.70), 0.13, 0.13, sm); ball('Kissen', (0.26, 0.13, 0.17), (bx - 0.58, 0.18, z + 0.74), cloth('gold_s', (0.55, 0.30, 0.05)), rot=(0.35, 0, 0)); blanket((bx + 0.36, 0.0, z + 0.62), (1.05, 0.84, 0.13), cloth('gold_s', (0.55, 0.30, 0.05)))
    S(1)
    chandelier(-1.75, -0.20, z + 1.86, 0.32, 6, z + h, 6); [fackel(x, BACK - 0.08, z + 1.10, 7) for x in (-1.06,)]; leuchter(-0.10, 0.20, z, 0.90, 9); light((-1.7, -0.75, z + 1.95), 34, (0.95, 0.90, 0.70), 0.25)
    S(2)
    for i, (x, zz, w, hh) in enumerate(((-3.02, 1.62, 0.46, 0.66), (-2.36, 1.72, 0.52, 0.72), (-1.68, 1.62, 0.46, 0.66))): rahmenbild(x, z + zz, w, hh, i)
    lathe('Bueste_Saeule', [(0, 0), (0.15, 0), (0.15, 0.05), (0.10, 0.09), (0.09, 0.56), (0.15, 0.62), (0.15, 0.66), (0, 0.66)], bhell(), (-0.86, -0.42, z), 24); ma = mat('marmor', (0.72, 0.70, 0.74), 0.35); ball('Bueste', (0.13, 0.08, 0.09), (-0.86, -0.42, z + 0.72), ma); ball('BuesteKopf', (0.085, 0.09, 0.11), (-0.86, -0.43, z + 0.90), ma); [shape('BuesteOhr', [(-0.02, 0), (0.02, 0), (s * 0.03, 0.07)], 0.02, (-0.86 + s * 0.085, -0.43, z + 0.90), ma) for s in (-1, 1)]
    box('Teppich', (1.9, 0.46, 0.02), (-2.2, -0.70, z + 0.012), cloth('smaragd', (0.03, 0.34, 0.22)), bevel=0.01); many('Teppichrand', [((0.05, 0.46, 0.025), (-2.2 + s * 0.90, -0.70, z + 0.013), 0) for s in (-1, 1)], gold(), 0.004)
    S(3)
def minibat(x, y, z, s, m, wach=False):
    ball('Bat', (0.10 * s, 0.085 * s, 0.14 * s), (x, y, z - 0.20 * s), m); ball('BatKopf', (0.085 * s, 0.08 * s, 0.08 * s), (x, y - 0.02, z - 0.38 * s), m)
    for d in (-1, 1): shape('BatOhr', [(-0.03 * s, 0), (0.03 * s, 0), (d * 0.02 * s, -0.09 * s)], 0.02, (x + d * 0.055 * s, y - 0.02, z - 0.43 * s), m); shape('BatFluegel', [(0, 0), (d * 0.13 * s, -0.04 * s), (d * 0.11 * s, -0.26 * s), (0, -0.34 * s)], 0.03, (x + d * 0.03 * s, y - 0.075 * s, z - 0.05 * s), mat('batfluegel', (0.16, 0.07, 0.17), 0.7)); rod('BatBein', (x + d * 0.03 * s, y, z), (x + d * 0.03 * s, y, z - 0.10 * s), 0.012 * s, 0.012 * s, m); ball('BatAuge', (0.020 * s if wach else 0.024 * s, 0.01, 0.020 * s if wach else 0.005 * s), (x + d * 0.035 * s, y - 0.10 * s, z - 0.375 * s), mat('weiss', (0.86, 0.83, 0.78), 0.12, coat=1) if wach else mat('schwarz', (0.01, 0.01, 0.015), 0.3))
def loft():
    x0, x1, z, h = room('loft', tint('wand_l', (0.20, 0.10, 0.22), scale=4, stretch=(5, 1, 0.8), amt=0), tint('dielen_l', (0.27, 0.14, 0.08), scale=5, stretch=(6, 0.7, 6)))
    if not GREY: n = 11; w = (x1 - x0) / n; many('Tapete', [((w - 0.014, 0.05, h), (x0 + w * (i + 0.5), BACK - 0.01, z + h / 2), 0) for i in range(n)], tint('bretter_l', (0.24, 0.12, 0.25), scale=5, stretch=(5, 5, 0.8), rough=0.7), 0.01)
    door(TUEREN[4][0], z, tint('tuer_l', (0.25, 0.12, 0.28), scale=5, stretch=(6, 1, 1)), 0.62, 1.42, frame=bhell()); fenster('loft', (0.36, 0.10, 0.52), stoff=cloth('pflaume', (0.30, 0.07, 0.34)))
    S(0)
    # Schlafkiste mit Heu und Fluegeldecke
    bx = 2.66; many('Kiste', [((1.32, 0.05, 0.13), (bx, -0.38, z + 0.10 + 0.15 * i), 0) for i in range(3)] + [((1.32, 0.05, 0.13), (bx, 0.50, z + 0.10 + 0.15 * i), 0) for i in range(4)] + [((0.09, 0.96, 0.50), (bx + s * 0.66, 0.06, z + 0.25), 0) for s in (-1, 1)], wood(), 0.015); blanket((bx, 0.06, z + 0.42), (1.24, 0.86, 0.22), cloth('heu', (0.55, 0.38, 0.10)))
    if not GREY: [rod('Halm', (bx + R(-0.62, 0.62), R(-0.42, 0.3), z + 0.50), (bx + R(-0.70, 0.70), R(-0.5, 0.3), z + 0.50 + R(0.02, 0.14)), 0.008, 0.005, cloth('heu', (0.55, 0.38, 0.10)), seg=5) for _ in range(46)]
    blanket((bx + 0.18, 0.0, z + 0.55), (0.84, 0.82, 0.14), cloth('pflaume', (0.30, 0.07, 0.34))); ball('Kissen', (0.17, 0.25, 0.12), (bx - 0.44, 0.08, z + 0.60), cloth('kissen', (0.72, 0.66, 0.70)))
    S(1)
    lantern(1.72, -0.25, z + 1.66, 0.95, 12, hang=0.26, rgb=(0.72, 1, 0.25)); light((2.1, -0.78, z + 1.95), 32, (0.92, 0.78, 1.0), 0.25); lathe('PilzStiel', [(0, 0), (0.05, 0), (0.04, 0.24), (0, 0.24)], bone(), (1.72, -0.55, z), 20); lathe('Pilzlampe', [(0.20, 0.0), (0.17, 0.09), (0.08, 0.16), (0, 0.18)], slime('pilz_l', (0.75, 0.25, 0.95), 1.6), (1.72, -0.55, z + 0.22), 28); light((1.72, -0.75, z + 0.45), 12, (0.85, 0.35, 1), 0.1)
    S(2)
    # Haengestange mit schlafenden Fledermaeusen, eine schaut
    rod('Haengestange', (2.02, 0.30, z + 2.06), (3.38, 0.30, z + 2.06), 0.03, 0.03, wood()); m = mat('fmaus', (0.26, 0.15, 0.24), 0.8); [minibat(x, 0.26, z + 2.05, s, m, w_) for x, s, w_ in ((2.62, 1.05, False), (2.94, 1.15, True), (3.24, 0.95, False))]
    box('Koffer', (0.42, 0.24, 0.28), (1.24, -0.62, z + 0.14), mat('k3', (0.33, 0.10, 0.28), 0.5), bevel=0.04); box('Riemen', (0.05, 0.26, 0.29), (1.24, -0.62, z + 0.14), gold(), bevel=0.01); web(x1 - 0.02, z + h - 0.02, 0.6, pi, pi * 1.5)
    S(3)
def turmgemach():
    x0, x1, z, h = room('turmgemach', tint('wand_t', (0.05, 0.17, 0.24), scale=1.4, bump=0.2, amt=0), tint('dielen_t', (0.20, 0.13, 0.13), scale=5, stretch=(6, 0.7, 6)))
    if not GREY: bricks(x0, x1, z + 0.08, z + h, BACK - 0.02, tint('stein_t', (0.075, 0.24, 0.33), rough=0.85), 0.50, 0.28, 1.0, 0.08)
    door(TUEREN[5][0], z, tint('tuer_t', (0.07, 0.22, 0.30), scale=5, stretch=(6, 1, 1)), 0.62, 1.45, frame=bhell()); fenster('turmgemach', (0.10, 0.17, 0.66), stoff=cloth('petrol_t', (0.03, 0.30, 0.36)))
    x, dz, w, hh = FENSTER['turmgemach']
    if not ZU: ball('Mond', (0.22, 0.02, 0.22), (x + 0.04, BACK - 0.065, z + dz + hh * 0.52), glow('mond_t', (1, 0.72, 0.42), 0.9))
    S(0)
    # Nestbett in einer Mondsichel
    bx = -2.74; go = mat('mondgold', (0.75, 0.52, 0.20), 0.35, 0.8); a = np.linspace(pi * 1.02, pi * 1.98, 15); out = [(0.74 * cos(t), 0.60 * sin(t)) for t in a]; inn = [(0.70 * cos(t), 0.30 * sin(t)) for t in a][::-1]; shape('Mondsichel', out + inn, 0.86, (bx, -0.36, z + 0.72), go, bevel=0.04); [rod('Bettfuss', (bx + s * 0.42, y, z), (bx + s * 0.34, y, z + 0.26), 0.035, 0.05, go) for s in (-1, 1) for y in (-0.28, 0.42)]
    blanket((bx, 0.06, z + 0.60), (1.26, 0.82, 0.26), cloth('silber', (0.62, 0.64, 0.80))); blanket((bx + 0.18, 0.0, z + 0.67), (0.84, 0.84, 0.18), cloth('petrol_t', (0.03, 0.30, 0.36))); ball('Kissen', (0.17, 0.26, 0.13), (bx - 0.46, 0.10, z + 0.78), cloth('kissen', (0.72, 0.66, 0.70)))
    S(1)
    lantern(-2.02, -0.25, z + 1.78, 0.95, 12, hang=0.34); box('Nachttisch', (0.30, 0.30, 0.44), (-1.52, -0.58, z + 0.22), wood()); candle(-1.52, -0.58, z + 0.44, 0.18, e=10); light((-2.3, -0.8, z + 2.1), 30, (0.82, 0.88, 1.0), 0.25)
    S(2)
    # Vogelkaefig mit Fledermaus, Sternkarte, Buecher
    m = gold(); kx, ky, kz = -3.22, -0.10, z + 1.46; [torus('Kaefigring', 0.17, 0.012, (kx, ky, kz + d), m) for d in (0, 0.34)]; [tube('Kaefigstab', [(kx + 0.17 * cos(t), ky + 0.17 * sin(t), kz), (kx + 0.17 * cos(t), ky + 0.17 * sin(t), kz + 0.34), (kx, ky, kz + 0.52)], 0.007, m) for t in np.linspace(0, 2 * pi, 11)[:-1]]; rod('Kaefigkette', (kx, ky, kz + 0.52), (kx, ky, z + h), 0.01, 0.01, iron()); minibat(kx, ky, kz + 0.42, 0.72, mat('fmaus', (0.26, 0.15, 0.24), 0.8), True)
    zz = z
    for i in range(5): t = R(0.05, 0.085); box('Buch', (R(0.28, 0.36), 0.26, t), (-3.28 + R(-0.03, 0.03), -0.62, zz + t / 2), mat(*[('b1', (0.35, 0.05, 0.05)), ('b2', (0.07, 0.17, 0.16)), ('b3', (0.24, 0.09, 0.28)), ('b4', (0.45, 0.25, 0.07))][i % 4], 0.6), (0, 0, R(-0.3, 0.3)), 0.01); zz += t
    rod('Sternkarte', (-1.98, BACK - 0.05, z + 1.12), (-1.98, BACK - 0.09, z + 1.12), 0.0, 0.0, m) if False else None
    S(3)
def suite():
    x0, x1, z, h = room('suite', tint('wand_su', (0.075, 0.045, 0.10), scale=1.5, amt=0), tint('dielen_su', (0.10, 0.05, 0.06), scale=5, stretch=(6, 0.7, 6), rough=0.2))
    damast(x0, x1, z + 0.62, z + h, mat('tapete_su', (0.42, 0.22, 0.05), 0.4, 0.6), 0.075); panels(x0, x1, z, 0.58, lack())
    door(TUEREN[6][0], z, tint('tuer_su', (0.40, 0.03, 0.05), scale=5, stretch=(6, 1, 1)), 0.72, 1.55, frame=bhell()); fenster('suite', (0.42, 0.07, 0.38))
    for x in (0.98, 3.20): lathe('Suitesaeule', [(0, 0), (0.17, 0), (0.17, 0.10), (0.11, 0.16), (0.10, h - 0.35), (0.17, h - 0.20), (0.17, h - 0.1), (0, h - 0.1)], tint('saeule_su', (0.30, 0.27, 0.38), amt=0), (x, 0.76, z), 28); torus('Goldring', 0.115, 0.02, (x, 0.76, z + 0.45), gold()); torus('Goldring', 0.115, 0.02, (x, 0.76, z + h - 0.50), gold())
    S(0)
    # Prunksarg unter Fledermausfluegeln
    bx = 2.10; go = gold(); many('Stufen', [((2.36, 1.25, 0.13), (bx, 0.16, z + 0.065), 0), ((2.08, 1.05, 0.13), (bx, 0.24, z + 0.195), 0)], tint('saeule_su', (0.30, 0.27, 0.38), amt=0), 0.03); coffin(bx, 0.28, z + 0.36, lack(), samt(), 1.92, 0.94); [ball('Sarggriff', 0.05, (bx + d, -0.33, z + 0.42), go) for d in (-0.55, 0.0, 0.55)]
    fl = [(0, 0.10), (0.16, 0.44), (0.30, 0.50), (0.60, 0.92), (0.98, 1.10), (0.92, 0.72), (0.98, 0.42), (0.76, 0.46), (0.62, 0.20), (0.44, 0.30), (0.26, 0.02)]
    for s in (-1, 1): shape('Fluegel', [(s * a, b) for a, b in (fl if s > 0 else fl[::-1])], 0.07, (bx, BACK - 0.30, z + 0.82), samt(), bevel=0.02); [tube('Fluegelrippe', [(bx + s * 0.10, BACK - 0.34, z + 0.98), (bx + s * q[0] * 0.55, BACK - 0.35, z + 0.82 + q[1] * 0.62 + 0.05), (bx + s * q[0], BACK - 0.34, z + 0.82 + q[1])], 0.022, go) for q in (fl[4], fl[6], fl[8])]
    ball('Kopfschild', (0.20, 0.07, 0.26), (bx, BACK - 0.32, z + 1.12), go); ball('Rubin', (0.09, 0.05, 0.12), (bx, BACK - 0.39, z + 1.12), slime('rubin', (0.7, 0.02, 0.06), 0.9))
    S(1)
    leuchter(1.02, -0.52, z, 0.95, 11); leuchter(3.14, -0.55, z, 0.95, 11); chandelier(1.35, -0.25, z + 1.98, 0.30, 6, z + h, 6); light((1.4, -0.78, z + 2.05), 36, (1, 0.72, 0.66), 0.25)
    S(2)
    # Krone, Umhangstaender, Laeufer
    ux, uy = 0.42, 0.30; rod('Staender', (ux, uy, z), (ux, uy, z + 0.72), 0.03, 0.025, go) if False else None
    cz = z + 2.06; torus('Kronreif', 0.17, 0.028, (bx, BACK - 0.34, cz), go); [shape('Zacke', [(-0.045, 0), (0.045, 0), (0, 0.16)], 0.025, (bx + 0.17 * cos(a), BACK - 0.35 + 0.08 * sin(a), cz + 0.01), go, bevel=0.004) for a in np.linspace(pi, 2 * pi, 5)]
    box('Laeufer', (1.5, 0.40, 0.02), (bx, -0.76, z + 0.012), samt(), bevel=0.01); many('Teppichrand', [((0.05, 0.40, 0.025), (bx + s * 0.70, -0.76, z + 0.013), 0) for s in (-1, 1)], go, 0.004)
    hx = 0.40; box('Truhe', (0.62, 0.36, 0.30), (hx, 0.10, z + 0.15), wood()); box('Beschlag', (0.64, 0.38, 0.04), (hx, 0.10, z + 0.20), go, bevel=0.005); ball('Totenkopf', (0.085, 0.08, 0.09), (hx - 0.15, 0.02, z + 0.38), bone()); [ball('Tkauge', 0.02, (hx - 0.15 + s * 0.035, -0.055, z + 0.385), mat('dunkel', (0.01, 0.008, 0.015), 0.9)) for s in (-1, 1)]; lathe('Kelch', [(0, 0), (0.06, 0), (0.05, 0.015), (0.012, 0.03), (0.012, 0.09), (0.06, 0.13), (0.07, 0.20), (0.055, 0.20), (0, 0.14)], go, (hx + 0.16, 0.04, z + 0.30), 24)
    S(3)

# ================================================================ Garten und Himmel
def rosenbusch(x, y, w, h, n, seed=1):
    rr = random.Random(seed); gr = tint('rosenlaub', (0.045, 0.10, 0.07), scale=8, amt=0.3); [ball('Busch', (w * rr.uniform(0.22, 0.34), 0.22, h * rr.uniform(0.38, 0.52)), (x + w * (i / 5 - 0.5) * 0.9, y + rr.uniform(-0.08, 0.08), h * 0.45), gr) for i in range(6)]
    for i in range(n):
        px, pz = x + rr.uniform(-0.55, 0.55) * w, h * rr.uniform(0.30, 0.98); c = rr.random(); m = cloth('rose', (0.60, 0.02, 0.05)) if c < 0.7 else cloth('roseschwarz', (0.05, 0.015, 0.05)); ball('Rose', (0.075, 0.06, 0.07), (px, y - 0.24 - rr.uniform(0, 0.05), pz), m); torus('Rosenrand', 0.042, 0.022, (px, y - 0.29, pz), m, (pi / 2, 0, 0))
def garden():
    st, he = bstein(), bhell(); g = tint('erde_b', (0.105, 0.10, 0.15), scale=1.2, bump=0.8, amt=0)
    if not GREY:
        def sky(name, zlo, zhi, lo, hi, e):
            m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = e
            g_ = nt.nodes.new('ShaderNodeNewGeometry'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = zlo; mr.inputs['From Max'].default_value = zhi; rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (*lo, 1); rp.color_ramp.elements[1].color = (*hi, 1)
            nt.links.new(g_.outputs['Position'], sx.inputs[0]); nt.links.new(sx.outputs[2], mr.inputs['Value']); nt.links.new(mr.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], o.inputs[0]); return m
        box('Himmel', (60, 0.1, 60), (0, 22, 6), sky('himmel', -6.5, 19.5, (0.30, 0.045, 0.10), (0.030, 0.012, 0.075), 1.0), bevel=0)
        mx, mz = 0.2, 18.3; rod('Vollmond', (mx, 20, mz), (mx, 20.05, mz), 3.7, 3.7, sky('vollmond', 13.1, 21.1, (0.62, 0.012, 0.012), (0.95, 0.10, 0.030), 0.95), seg=96); cr = glow('krater_b', (0.62, 0.10, 0.09), 0.5)
        for dx, dz, r in ((-1.5, 1.4, 0.55), (1.2, 2.1, 0.42), (2.2, 0.3, 0.5), (-2.5, 0.1, 0.4), (0.3, 2.8, 0.3)): rod('Krater', (mx + dx, 19.9, mz + dz), (mx + dx, 19.95, mz + dz), r, r, cr, seg=40)
        # Berge und Tannen
        for k, (y, c, pts) in enumerate(((17, (0.105, 0.030, 0.105), [(-14, 1.5), (-10, 7.0), (-8, 4.6), (-6.2, 8.4), (-4, 4.0), (4.5, 3.6), (6.6, 7.6), (8.4, 4.8), (10.5, 7.2), (14, 1.5)]), (13, (0.045, 0.022, 0.075), [(-14, 2), (-9, 3.6), (-5, 2.2), (0, 1.6), (5, 2.4), (9, 3.8), (14, 2)]))): shape('Huegel', [(-16, -14), (16, -14)] + pts[::-1], 0.1, (0, y, 0), glow(f'huegel_b{k}', c, 1.0), bevel=0)
        ta = glow('tanne', (0.022, 0.016, 0.050), 1.0); rr = random.Random(4)
        for i in range(26):
            x = rr.uniform(4.2, 9.5) * (1 if i % 2 else -1); s = rr.uniform(0.7, 1.5); shape('Tanne', [(-0.5 * s, 0), (0.5 * s, 0), (0.24 * s, 0.8 * s), (0.42 * s, 0.8 * s), (0.18 * s, 1.6 * s), (0.30 * s, 1.6 * s), (0, 2.8 * s), (-0.30 * s, 1.6 * s), (-0.18 * s, 1.6 * s), (-0.42 * s, 0.8 * s), (-0.24 * s, 0.8 * s)], 0.05, (x, 11.5 + 0.01 * i, rr.uniform(-0.8, 0.9)), ta, bevel=0)
        fm = glow('flugmaus', (0.012, 0.008, 0.022), 1.0)
        for x, z, s in ((-3.2, 18.6, 0.55), (-1.4, 19.7, 0.38), (2.9, 19.3, 0.62), (4.3, 17.3, 0.42), (3.7, 20.3, 0.34), (-4.6, 16.6, 0.4), (-5.0, 19.6, 0.3)): o = fledermaus(x, 15.5, z, s, fm); o.name = 'Flugmaus'; o.rotation_euler[1] = 0.25 * (1 if x < 0 else -1)
        ss = glow('himmelstern_b', (1.0, 0.80, 0.85), 0.8)
        for _ in range(50): x_, z_, q = rr.uniform(-9, 9), rr.uniform(9, 23), rr.uniform(0.02, 0.05); shape('Himmelsstern', [(q * (1 if k % 2 == 0 else 0.35) * sin(k * pi / 4), q * (1 if k % 2 == 0 else 0.35) * cos(k * pi / 4)) for k in range(8)], 0.01, (x_, 21, z_), ss, bevel=0)
    S(0)
    sdf_mesh('Boden', lambda P: P[..., 2] - 0.02 - 0.05 * np.sin(P[..., 0] * 1.3) * np.cos(P[..., 1] * 1.1), (-9, -4.6, -0.25), (9, 6, 0.25), 0.16, g)
    px = EIN[0] - 0.02
    for i in range(3): box('Stufe', (1.70 + 0.26 * i, 0.36, 0.20), (px - 0.05 * i, FRONT - 0.42 - 0.34 * i, 0.46 - 0.19 * i), he, bevel=0.03)
    if not GREY:
        it = [((R(0.40, 0.52), R(0.28, 0.36), 0.08), (px + 0.52 * (c - 1.5) + (0.26 if r % 2 else 0) - 0.13, -2.45 - 0.36 * r, 0.05), 0) for r in range(7) for c in range(4)]; many('Pflaster', it, st, 0.03)
        it = [((R(0.42, 0.55), R(0.28, 0.36), 0.08), (x + (0.27 if r % 2 else 0), -3.45 - 0.36 * r, 0.045), 0) for r in range(4) for x in np.arange(-4.6, 1.2, 0.56)]; many('Pflaster', it, st, 0.03)
    for s in (-1, 1):
        x = px + s * 1.24; box('Torpfeiler', (0.36, 0.36, 0.86), (x, -2.55, 0.43), st, bevel=0.03); box('Pfeilerkopf', (0.46, 0.46, 0.09), (x, -2.55, 0.90), he, bevel=0.03)
        if s < 0: wasserspeier(x, -2.55, 0.94, 1, 0.92)
    lantern(px + 1.24, -2.55, 0.97, 1.5, 22, rgb=(1, 0.38, 0.14))
    # schwarzer Rosengarten hinter dem Eisenzaun
    rosenbusch(-2.95, -1.95, 1.7, 0.78, 20, 3); rosenbusch(-1.35, -2.05, 1.5, 0.66, 17, 5); rosenbusch(0.18, -1.95, 1.3, 0.74, 15, 8); m = iron()
    for x in np.arange(-4.6, 0.95, 0.23): h = 0.42 + 0.05 * abs(sin(x * 2.4)); rod('Stab', (x, -2.95, 0), (x, -2.95, h), 0.018, 0.018, m, seg=8); rod('Speer', (x, -2.95, h), (x, -2.95, h + 0.13), 0.038, 0.002, m, seg=8)
    for z in (0.12, 0.38): box('Querstab', (5.5, 0.03, 0.03), (-1.85, -2.95, z), m, bevel=0.005)
    # Blutmond-Altar in der Mitte der Rosen
    ax, ay = -2.15, -2.30; lathe('Altar', [(0, 0), (0.42, 0), (0.42, 0.10), (0.24, 0.18), (0.20, 0.62), (0.40, 0.76), (0.40, 0.86), (0, 0.86)], he, (ax, ay, 0), 32); go = gold(); a = np.linspace(-pi * 0.70, pi * 0.70, 16); sich = [(0.30 * cos(t + pi / 2), 0.30 * sin(t + pi / 2)) for t in a]; inn = [(0.24 * cos(t * 0.86 + pi / 2), 0.09 + 0.23 * sin(t * 0.86 + pi / 2)) for t in a][::-1]
    ball('Altarkugel', 0.20, (ax, ay, 1.10), slime('altar', (0.90, 0.05, 0.10), 1.5)); torus('Altarring', 0.27, 0.028, (ax, ay, 1.10), go, (pi / 2, 0.4, 0)); light((ax, ay - 0.4, 1.12), 16, (1, 0.16, 0.16), 0.2)
    for x, y, z, r in ((-3.3, -2.6, 1.25, 0.05), (-1.2, -2.7, 1.42, 0.06), (0.2, -2.5, 1.18, 0.05), (-0.4, -2.8, 0.95, 0.045)): ball('Irrlicht', r, (x, y, z), glow('irrlicht_b', (1, 0.42, 0.22), 1.3)); light((x, y - 0.05, z), 3, (1, 0.45, 0.25), 0.05)
    for x, y, s in ((-4.35, -1.4, 0.55), (4.25, -1.3, 0.5)): shape('Grab', arch(s * 0.9, s * 1.3), 0.14, (x, y, 0), st, (0, R(-0.12, 0.12), 0), 0.03)
    S(3)

EIGEN = {k for k in globals() if k not in ('EIGEN',)}
