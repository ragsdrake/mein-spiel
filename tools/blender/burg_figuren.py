"""Bewohner von Burg Dracula: sechs Gaeste mit vier Stimmungen, Diener Igor, Ghul Schrubbel, Sommelier Vlad und der Vampirjaeger Van Hering."""
from figuren import *

FAHL, GRAU, ROSIG = (0.62, 0.64, 0.80), (0.60, 0.68, 0.60), (0.80, 0.66, 0.74)
MOODS = ('muede', 'schlaf', 'froh', 'buh')
#              linker/rechter Arm: Ellbogen, Hand
ARME = {'muede': (((-0.38, -0.04, 0.72), (-0.36, -0.14, 0.50)), ((0.38, -0.04, 0.72), (0.36, -0.14, 0.50))),
        'schlaf': (((-0.36, -0.16, 0.76), (0.10, -0.34, 0.94)), ((0.36, -0.16, 0.76), (-0.10, -0.36, 0.90))),
        'froh': (((-0.38, -0.08, 0.74), (-0.24, -0.30, 0.66)), ((0.50, -0.06, 1.00), (0.60, -0.16, 1.36))),
        'buh': (((-0.52, -0.08, 1.06), (-0.60, -0.26, 1.42)), ((0.52, -0.08, 1.06), (0.60, -0.26, 1.42)))}

def lachen(g, y, z, w):
    """Offener lachender Mund: oben gerade bis leicht geschwungen, Mundwinkel nach oben."""
    ob = lambda P: z + 0.022 + 1.6 * P[..., 0] ** 2
    sdf_mesh('Mund', lambda P: np.maximum(ell(P, (0, y - 0.005, z + 0.045), (w * 1.22, 0.055, 0.135)), P[..., 2] - ob(P)), (-0.24, y - 0.12, z - 0.14), (0.24, y + 0.10, z + 0.10), 0.010, M_('mund', (0.16, 0.01, 0.04), 0.4), g); ball('Zunge', (w * 0.62, 0.03, 0.034), (0, y - 0.034, z - 0.052), M_('zunge', (0.80, 0.18, 0.22), 0.35), g)
def gesicht(g, mood, y, z, dx, r, iris, lid, brauen=None, mund=None, reiss=0.05, breit=1.0):
    """Augen, Brauen, Mund mit Eckzaehnen. y = Vorderseite des Gesichts, z = Augenhoehe, mund = Hoehe des Munds."""
    B = black(); mz = mund or z - 0.25
    if mood == 'schlaf': [tube('Auge', [(s * dx - r * 0.85, y - 0.045, z), (s * dx, y - 0.075, z - 0.045), (s * dx + r * 0.85, y - 0.035, z)], 0.016, B, g) for s in (-1, 1)]
    else: big_eyes(g, y + 0.055, z, dx, r * (1.16 if mood == 'buh' else 1), iris, lid, {'muede': -0.22, 'froh': -0.62, 'buh': -1.25}[mood], {'muede': (0.05, -0.30), 'froh': (0.12, 0.02), 'buh': (0, 0.05)}[mood])
    if brauen:
        for s in (-1, 1):
            hz = z + r * 1.45 + {'muede': 0.0, 'schlaf': -0.02, 'froh': 0.045, 'buh': 0.05}[mood]; k = {'muede': 0.045, 'schlaf': 0.0, 'froh': -0.012, 'buh': -0.05}[mood]
            tube('Braue', [(s * (dx - r * 0.95), y - 0.03, hz + k), (s * dx, y - 0.045, hz + 0.028), (s * (dx + r * 1.0), y + 0.02, hz - k * 0.6 - 0.005)], 0.020, brauen, g)
    w = 0.12 * breit
    def zahn(x, zz, l=0.062): rod('Zahn', (x, y - 0.055, zz), (x * 0.95, y - 0.065, zz - l), 0.019, 0.002, white(), g, 10)
    if mood == 'buh':
        ball('Mund', (w * 0.95, 0.05, 0.115), (0, y - 0.005, mz - 0.03), M_('mund', (0.16, 0.01, 0.04), 0.4), g); ball('Zunge', (w * 0.6, 0.03, 0.04), (0, y - 0.04, mz - 0.095), M_('zunge', (0.80, 0.18, 0.22), 0.35), g); [zahn(s * w * 0.55, mz + 0.052, 0.08) for s in (-1, 1)]
    elif mood == 'froh':
        lachen(g, y, mz, w); [zahn(s * w * 0.62, mz + 0.040, 0.055) for s in (-1, 1)]
    elif mood == 'muede': tube('Mund', [(-w * 0.8, y - 0.02, mz - 0.020), (0, y - 0.045, mz + 0.012), (w * 0.8, y - 0.02, mz - 0.020)], 0.014, B, g); zahn(w * 0.45, mz - 0.002, 0.045)
    else: tube('Mund', [(-w * 0.6, y - 0.03, mz + 0.010), (0, y - 0.045, mz - 0.016), (w * 0.6, y - 0.03, mz + 0.010)], 0.013, B, g); zahn(w * 0.40, mz - 0.006, 0.045)
def arme(g, mood, m, haut, z=0.98, dx=0.23, dick=0.078, krallen=None, tab=None):
    for sd, (el, ha) in zip((-1, 1), (tab or ARME)[mood]):
        sh = (sd * dx, 0, z); rod('Aermel', sh, el, dick, dick * 0.95, m, g); ball('Ellbogen', dick * 0.96, el, m, g); rod('Unterarm', el, V(el) + (V(ha) - V(el)) * 0.80, dick * 0.95, dick * 0.90, m, g); ball('Hand', (0.068, 0.062, 0.068), ha, haut, g)
        d = (V(ha) - V(el)).normalized()
        for i in range(3): q = V(((i - 1) * 0.040, -0.02, 0)); rod('Finger', V(ha) + q, V(ha) + q * 1.5 + d * 0.10, 0.024, 0.006 if krallen else 0.018, krallen or haut, g, 10)
def beine(g, hose, schuh, b=0.13):
    sdf_mesh('Hose', lambda P: smin([ell(P, (0, 0, 0.52), (0.25, 0.19, 0.12)), cap(P, (-b, 0, 0.45), (-b - 0.02, 0, 0.14), 0.11, 0.092), cap(P, (b, 0, 0.45), (b + 0.02, 0, 0.14), 0.11, 0.092)], 0.03), (-0.45, -0.4, 0.0), (0.45, 0.4, 0.8), 0.022, hose, g); [ball('Schuh', (0.095, 0.175, 0.068), (s * (b + 0.02), -0.07, 0.068), schuh, g) for s in (-1, 1)]
def rumpf(g, m, weit=1.0): sdf_mesh('Rock', lambda P: smin([ell(P, (0, 0, 0.86), (0.26 * weit, 0.19, 0.23)), ell(P, (0, 0, 0.62), (0.245 * weit, 0.185, 0.17))], 0.05), (-0.45, -0.4, 0.35), (0.45, 0.4, 1.15), 0.022, m, g)
def umhang(g, mood, aussen, innen, unten=0.10, weit=1.0):
    """Umhang hinter dem Koerper; bei 'buh' ausgebreitet wie Fluegel."""
    if mood == 'buh':
        z = [(0.10, 1.08), (0.60, 1.52), (0.92, 1.34), (0.98, 0.88), (0.86, 0.62), (0.76, 0.72), (0.66, 0.38), (0.52, 0.52), (0.38, 0.14), (0.0, 0.22)]; pts = [(a * weit * 0.80, b) for a, b in z] + [(-a * weit * 0.80, b) for a, b in z[-2::-1]]
        for m, y, k in ((innen, 0.10, 1.0), (aussen, 0.145, 1.03)):
            def f(bm, k=k):
                fa = bm.faces.new([bm.verts.new((x * k, 0, 0.8 + (zz - 0.8) * k)) for x, zz in pts]); q = bmesh.ops.extrude_face_region(bm, geom=[fa]); bmesh.ops.translate(bm, vec=(0, 0.035, 0), verts=[v for v in q['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm_obj('Umhang', f, m, False, g, (0, y, 0), bevel=0.012)
    else:
        def f(P):
            q = np.sqrt((P[..., 0] / weit) ** 2 + (P[..., 1] * 1.12) ** 2); a = np.arctan2(P[..., 1], P[..., 0]); r = 0.27 + 0.17 * np.clip((1.10 - P[..., 2]) / 0.95, 0, 1) + 0.014 * np.sin(a * 13)
            return np.maximum(np.maximum(np.abs(q - r) - 0.018, P[..., 2] - 1.10), np.maximum(unten - P[..., 2], -(P[..., 1] + 0.10 - 0.02 * np.abs(P[..., 0]))))
        sdf_mesh('Umhang', f, (-0.62, -0.25, 0.02), (0.62, 0.56, 1.16), 0.020, aussen, g); sdf_mesh('Futter', lambda P: f(P * np.array([1.05, 1.05, 1.0])), (-0.60, -0.22, 0.02), (0.60, 0.50, 1.14), 0.022, innen, g)
def kragen(g, aussen, innen, h=0.34, z=1.02):
    for m, k in ((innen, 1.0), (aussen, 1.05)):
        def f(bm, k=k):
            A = np.linspace(-0.42, pi + 0.42, 25); r0, r1 = 0.20 * k, 0.40 * k; q = [[bm.verts.new((r * cos(a), r * sin(a) * 0.80 + 0.02, zz + dz * abs(cos(a)) ** 1.5)) for a in A] for r, zz, dz in ((r0, z, 0), ((r0 + r1) / 2, z + h * 0.45, 0.05), (r1, z + h * 0.72, h * 0.42))]
            for a, b in zip(q, q[1:]):
                for i in range(len(A) - 1): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        o = bm_obj('Kragen', f, m, True, g); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = 0.022
def spitzohr(P, s, z, l=0.17): return cap(P, (s * 0.28, 0.02, z), (s * (0.30 + l * 0.75), 0.05, z + l), 0.075, 0.012)
def kopf(g, sk, z=1.38, r=(0.31, 0.29, 0.31), ohr=0.15, kinn=0.17, nase=0.05):
    sdf_mesh('Kopf', lambda P: smin([ell(P, (0, 0, z), r), ell(P, (0, -0.05, z - 0.17), (r[0] * 0.76, 0.22, kinn)), ell(P, (0, -r[1] - 0.01, z - 0.05), (nase, 0.055, nase)), spitzohr(P, -1, z - 0.02, ohr), spitzohr(P, 1, z - 0.02, ohr)], 0.03), (-0.62, -0.48, z - 0.45), (0.62, 0.45, z + 0.45), 0.018, sk, g)
def wangen(g, z, y=-0.225, c=(0.95, 0.42, 0.50)): [ball('Wange', (0.052, 0.02, 0.034), (s * 0.215, y, z), M_('wange%.2f' % c[1], c, 0.7), g, (0, 0, s * 0.7)) for s in (-1, 1)]
def fliege(g, m, z=1.05): [ball('Fliege', (0.085, 0.03, 0.055), (s * 0.075, -0.205, z), m, g, (0, s * 0.25, 0)) for s in (-1, 1)]; ball('Fliegenknoten', 0.032, (0, -0.22, z), m, g)

# ================================================================ Gaeste
def fledermaus(mood='froh', loc=(0, 0, 0), rot=(0, 0, 0), s=1.0):
    """Fred Flatter: kugelrunder Tourist mit Fliegerhaube, Kamera und Hawaiihemd."""
    g = root('Fledermaus', loc, rot, s); fell = M_('flederfell', (0.34, 0.20, 0.42), 0.75, noise=((0.24, 0.13, 0.31), 9, (1, 1, 1)), bump=0.35, sss=0.1); hell = M_('flederbauch', (0.62, 0.46, 0.60), 0.8, bump=0.2); haut = M_('flederhaut', (0.50, 0.22, 0.40), 0.55, sss=0.3); hemd = cl('hawaii', (0.95, 0.42, 0.05)); B = black()
    ohr = lambda P, q: cap(P, (q * 0.20, 0.02, 1.24), (q * 0.36, 0.03, 1.60), 0.13, 0.035)
    sdf_mesh('Leib', lambda P: smin([ell(P, (0, 0, 1.02), (0.40, 0.35, 0.37)), ell(P, (0, 0, 0.60), (0.36, 0.31, 0.33)), ohr(P, -1), ohr(P, 1)], 0.06), (-0.62, -0.5, 0.2), (0.62, 0.5, 1.72), 0.022, fell, g)
    for q in (-1, 1): ball('Ohrinnen', (0.065, 0.03, 0.15), (q * 0.295, -0.075, 1.44), haut, g, (0, q * 0.42, 0))
    sdf_mesh('Hemd', lambda P: np.maximum(ell(P, (0, 0, 0.60), (0.385, 0.335, 0.33)), np.maximum(P[..., 2] - 0.80, 0.40 - P[..., 2])), (-0.45, -0.42, 0.34), (0.45, 0.42, 0.86), 0.020, hemd, g)
    for i, (a, z) in enumerate(((-0.75, 0.68), (-0.15, 0.50), (0.45, 0.70), (0.95, 0.52), (-1.15, 0.50))): c = V((0.385 * sin(a), -0.335 * cos(a), z)); [ball('Bluete', 0.032, c + V((0.036 * cos(k * 1.2566), -0.008, 0.036 * sin(k * 1.2566))), white(), g) for k in range(5)]; ball('Bluetenmitte', 0.022, c + V((0, -0.022, 0)), M_('gelb', (0.95, 0.70, 0.05)), g)
    gesicht(g, mood, -0.330, 1.10, 0.145, 0.108, (0.75, 0.42, 0.05), fell, None, 0.86, breit=1.05); ball('Schnauze', (0.075, 0.05, 0.05), (0, -0.365, 0.965), haut, g); [ball('Nasenloch', 0.014, (q * 0.026, -0.412, 0.965), B, g) for q in (-1, 1)]; wangen(g, 0.95, -0.300)
    # Fliegerbrille auf der Stirn
    if mood != 'buh': [torus('Brillenring', 0.085, 0.024, (q * 0.098, -0.300, 1.300), gold(), (pi / 2 - 0.35, 0, 0), g) for q in (-1, 1)]; [ball('Brillenglas', (0.075, 0.02, 0.075), (q * 0.098, -0.300, 1.300), M_('glas', (0.10, 0.45, 0.60), 0.08, coat=1), g, (-0.35, 0, 0)) for q in (-1, 1)]; torus('Brillenband', 0.365, 0.024, (0, 0.02, 1.285), M_('leder', (0.22, 0.09, 0.04), 0.5), parent=g).scale = (1, 0.90, 1)
    fw = {'muede': [(0.32, 0.92), (0.56, 0.86), (0.60, 0.40), (0.50, 0.48), (0.46, 0.26), (0.38, 0.42), (0.30, 0.30)], 'froh': [(0.30, 0.90), (0.62, 1.30), (0.94, 1.18), (0.96, 0.78), (0.80, 0.86), (0.70, 0.62), (0.54, 0.76), (0.34, 0.54)], 'buh': [(0.28, 0.92), (0.58, 1.46), (0.96, 1.46), (0.99, 0.94), (0.84, 1.02), (0.76, 0.66), (0.56, 0.82), (0.34, 0.50)]}; fw['schlaf'] = [(0.34, 0.86), (0.50, 0.80), (0.30, 0.30), (0.10, 0.34), (0.04, 0.56), (0.20, 0.66)]
    for q in (-1, 1):
        pts = fw[mood if not (mood == 'froh' and q < 0) else 'muede']
        def f(bm):
            fa = bm.faces.new([bm.verts.new((q * x, 0, z)) for x, z in pts]); e = bmesh.ops.extrude_face_region(bm, geom=[fa]); bmesh.ops.translate(bm, vec=(0, 0.035, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        y = -0.37 if mood == 'schlaf' else -0.02; bm_obj('Fluegel', f, haut, False, g, (0, y, 0), bevel=0.012); tube('Fluegelarm', [(q * pts[0][0], y, pts[0][1]), (q * pts[1][0], y - 0.01, pts[1][1]), (q * pts[2][0], y - 0.01, pts[2][1])], 0.030, fell, g)
    [ball('Fuss', (0.12, 0.16, 0.07), (q * 0.15, -0.10, 0.20), haut, g) for q in (-1, 1)]; [rod('Zehe', (q * 0.15 + d, -0.22, 0.19), (q * 0.15 + d * 1.5, -0.30, 0.15), 0.028, 0.012, haut, g, 10) for q in (-1, 1) for d in (-0.05, 0.05)]
    if mood in ('muede', 'froh'): [tube('Gurt', [(q * 0.26, -0.24, 0.84), (q * 0.20, -0.33, 0.68), (q * 0.09, -0.36, 0.54)], 0.014, B, g) for q in (-1, 1)]; box('Kamera', (0.22, 0.10, 0.14), (0, -0.375, 0.50), B, bevel=0.03, parent=g); rod('Objektiv', (0, -0.42, 0.50), (0, -0.49, 0.50), 0.050, 0.055, M_('stahl', (0.42, 0.46, 0.56), 0.3, 0.9), g)
    if mood == 'muede': suitcase(g, 0.62, -0.10, 0.12, (0.10, 0.42, 0.45), 1.05)
    return g
def lehrling(mood='froh', loc=(0, 0, 0), rot=(0, 0, 0), s=0.86):
    """Vinzenz: der juengste Vampir, viel zu grosser Umhang, Zahnspange."""
    g = root('Lehrling', loc, rot, s); sk = M_('lehrhaut', (0.70, 0.74, 0.88), 0.5, sss=0.25); ha = M_('lehrhaar', (0.05, 0.035, 0.075), 0.45, coat=0.3); um, fu = cl('lehrumhang', (0.05, 0.06, 0.16)), cl('lehrfutter', (0.10, 0.45, 0.62)); we = cl('lehrweste', (0.12, 0.50, 0.55))
    beine(g, cl('lehrhose', (0.10, 0.10, 0.17)), M_('turnschuh', (0.80, 0.12, 0.10), 0.5)); rumpf(g, we, 0.95); umhang(g, mood, um, fu, 0.02, 1.12); kopf(g, sk, 1.40, (0.35, 0.32, 0.34), 0.14, 0.17); ball('Hemdbrust', (0.10, 0.05, 0.15), (0, -0.165, 0.92), white(), g); kragen(g, um, fu, 0.30)
    gesicht(g, mood, -0.300, 1.45, 0.148, 0.112, (0.10, 0.50, 0.62), sk, ha, 1.17); wangen(g, 1.27, -0.255); fliege(g, cl('lehrfliege', (0.90, 0.55, 0.08)))
    sdf_mesh('Haar', lambda P: np.maximum(ell(P, (0, 0.02, 1.42), (0.378, 0.352, 0.365)), np.minimum(1.62 - P[..., 2] - 0.42 * P[..., 1] + 0.12 * np.abs(P[..., 0]), 0.22 - P[..., 1])), (-0.5, -0.45, 1.0), (0.5, 0.5, 1.95), 0.018, ha, g)
    for a, l in ((-0.75, 0.13), (-0.3, 0.20), (0.15, 0.25), (0.6, 0.17)): rod('Wirbel', (0.26 * sin(a), 0.02, 1.70), (0.30 * sin(a + 0.35), -0.02, 1.72 + l), 0.10, 0.010, ha, g, 12)
    rod('Strohhalmlocke', (0.02, -0.26, 1.72), (0.10, -0.36, 1.60), 0.05, 0.01, ha, g, 12); arme(g, mood, cl('lehrhemd', (0.80, 0.80, 0.84)), sk)
    if mood == 'muede': box('Schulbuch', (0.26, 0.07, 0.34), (-0.40, -0.26, 0.55), M_('buchrot', (0.45, 0.06, 0.08), 0.6), (0.1, 0, 0.2), 0.015, g); box('Seiten', (0.23, 0.05, 0.345), (-0.392, -0.255, 0.55), white(), (0.1, 0, 0.2), 0.005, g)
    return g
def werwolf(mood='froh', loc=(0, 0, 0), rot=(0, 0, 0), s=1.0):
    """Wolfgang: Holzfaellerhemd, Latschen, riesiger Schwanz."""
    g = root('Werwolf', loc, rot, s); fe = M_('wolfsfell', (0.40, 0.27, 0.19), 0.8, noise=((0.27, 0.17, 0.12), 8, (1, 1, 0.45)), bump=0.55); he = M_('wolfsbauch', (0.72, 0.56, 0.40), 0.85, noise=((0.60, 0.44, 0.30), 9, (1, 1, 0.5)), bump=0.4); hemd = cl('holz', (0.62, 0.07, 0.05)); B = black(); ho = cl('wolfshose', (0.10, 0.17, 0.32))
    ohr = lambda P, q: cap(P, (q * 0.20, 0.03, 1.60), (q * 0.30, 0.04, 1.86), 0.105, 0.018)
    zz = lambda P: 0.016 * np.sin(P[..., 0] * 38) * np.sin(P[..., 2] * 27)
    sdf_mesh('Kopf', lambda P: smin([ell(P, (0, 0, 1.42), (0.34, 0.30, 0.31)), ohr(P, -1), ohr(P, 1), cap(P, (-0.27, 0, 1.36), (-0.44, 0.02, 1.20), 0.12, 0.03), cap(P, (0.27, 0, 1.36), (0.44, 0.02, 1.20), 0.12, 0.03), cap(P, (-0.24, 0.0, 1.26), (-0.32, -0.02, 1.06), 0.12, 0.03), cap(P, (0.24, 0.0, 1.26), (0.32, -0.02, 1.06), 0.12, 0.03)], 0.04) + zz(P), (-0.62, -0.45, 0.9), (0.62, 0.45, 2.0), 0.020, fe, g)
    sdf_mesh('Schnauze', lambda P: smin([ell(P, (0, -0.22, 1.27), (0.20, 0.17, 0.13)), ell(P, (0, -0.36, 1.29), (0.12, 0.12, 0.09))], 0.05), (-0.3, -0.55, 1.05), (0.3, 0.1, 1.5), 0.018, he, g); ball('Nase', (0.068, 0.05, 0.05), (0, -0.475, 1.345), B, g); [ball('Ohrinnen', (0.045, 0.02, 0.09), (q * 0.25, -0.062, 1.72), M_('ohrrosa', (0.62, 0.30, 0.28), 0.7), g, (0, q * 0.35, 0)) for q in (-1, 1)]
    if mood == 'schlaf': [tube('Auge', [(q * 0.14 - 0.075, -0.285, 1.50), (q * 0.14, -0.315, 1.460), (q * 0.14 + 0.075, -0.275, 1.50)], 0.016, B, g) for q in (-1, 1)]
    else: big_eyes(g, -0.225, 1.50, 0.140, 0.100 * (1.15 if mood == 'buh' else 1), (0.85, 0.52, 0.04), fe, {'muede': -0.22, 'froh': -0.85, 'buh': -1.2}[mood], (0.08, -0.12 if mood == 'muede' else 0))
    for q in (-1, 1): k = {'muede': 0.05, 'schlaf': 0, 'froh': 0.0, 'buh': -0.06}[mood]; tube('Braue', [(q * 0.05, -0.29, 1.65 + k), (q * 0.14, -0.30, 1.68), (q * 0.24, -0.22, 1.645 - k * 0.6)], 0.030, M_('wolfdunkel', (0.17, 0.10, 0.07), 0.8), g)
    zahn = lambda x, z, l, d=-1: rod('Zahn', (x, -0.415, z), (x, -0.425, z + d * l), 0.020, 0.002, white(), g, 10)
    if mood == 'buh': ball('Maul', (0.15, 0.13, 0.13), (0, -0.30, 1.145), M_('mund', (0.16, 0.01, 0.04), 0.4), g); ball('Zunge', (0.09, 0.09, 0.03), (0, -0.37, 1.06), M_('zunge', (0.80, 0.18, 0.22), 0.35), g); ball('Unterkiefer', (0.16, 0.13, 0.05), (0, -0.27, 1.03), he, g); [zahn(q * 0.085, 1.215, 0.085) for q in (-1, 1)]; [zahn(q * 0.075, 1.055, 0.06, 1) for q in (-1, 1)]
    elif mood == 'froh': lachen(g, -0.355, 1.165, 0.135); [zahn(q * 0.085, 1.215, 0.055) for q in (-1, 1)]
    else: tube('Mund', [(-0.13, -0.345, 1.19 - (0.02 if mood == 'muede' else -0.02)), (0, -0.455, 1.215), (0.13, -0.345, 1.19 - (0.02 if mood == 'muede' else -0.02))], 0.013, B, g); zahn(0.07, 1.205, 0.05)
    beine(g, ho, fe, 0.14); [ball('Pfote', (0.115, 0.19, 0.075), (q * 0.16, -0.08, 0.075), fe, g) for q in (-1, 1)]; [rod('Kralle', (q * 0.16 + d, -0.25, 0.06), (q * 0.16 + d, -0.31, 0.03), 0.022, 0.003, B, g, 8) for q in (-1, 1) for d in (-0.055, 0, 0.055)]
    rumpf(g, hemd, 1.12); [torus('Karo', (0.292, 0.300, 0.283)[i], 0.013, (0, 0, z), cl('karo', (0.08, 0.03, 0.04)), parent=g).__setattr__('scale', (1, 0.72, 1)) for i, z in enumerate((0.70, 0.84, 0.97))]; [tube('Karo2', [(x, -0.150 + abs(x) * 0.24, 1.05), (x * 1.15, -0.210 + abs(x) * 0.24, 0.86), (x * 1.1, -0.200 + abs(x) * 0.24, 0.62)], 0.012, cl('karo', (0.08, 0.03, 0.04)), g) for x in (-0.15, 0.0, 0.15)]
    ball('Brusthaar', (0.11, 0.06, 0.10), (0, -0.165, 1.03), he, g); arme(g, mood, hemd, fe, 0.99, 0.26, 0.095, B)
    sdf_mesh('Schwanz', lambda P: smin([cap(P, (0.10, 0.16, 0.50), (0.44, 0.24, 0.42), 0.07, 0.13), cap(P, (0.44, 0.24, 0.42), (0.66, 0.18, 0.80), 0.14, 0.05)], 0.05) + zz(P), (0, -0.1, 0.2), (0.95, 0.5, 1.05), 0.022, fe, g)
    return g
def graefin(mood='froh', loc=(0, 0, 0), rot=(0, 0, 0), s=1.0):
    """Graefin Karmesina: Turmfrisur mit weisser Straehne, weinrotes Kleid, Faecher."""
    g = root('Graefin', loc, rot, s); sk = M_('graefinhaut', (0.80, 0.72, 0.84), 0.45, sss=0.3); ha = M_('graefinhaar', (0.10, 0.02, 0.07), 0.5, coat=0.15, noise=((0.05, 0.01, 0.035), 6, (3, 3, 0.8)), bump=0.3); kl = cl('graefinkleid', (0.52, 0.03, 0.14)); sp = cl('spitze', (0.09, 0.03, 0.09)); go = gold()
    sdf_mesh('Kleid', lambda P: smin([ell(P, (0, 0, 0.90), (0.215, 0.165, 0.21)), cap(P, (0, 0, 0.66), (0, 0, 0.16), 0.17, 0.44)], 0.06) + 0.012 * np.sin(np.arctan2(P[..., 1], P[..., 0]) * 12) * np.clip(0.7 - P[..., 2], 0, 0.5) * 2, (-0.65, -0.6, 0.0), (0.65, 0.6, 1.2), 0.022, kl, g); torus('Saum', 0.455, 0.030, (0, 0, 0.13), sp, parent=g); torus('Guertel', 0.195, 0.024, (0, 0, 0.70), go, parent=g).scale = (1, 0.88, 1)
    [ball('Volant', (0.05, 0.03, 0.05), (0.445 * sin(a), -0.445 * cos(a), 0.30), sp, g) for a in np.linspace(-1.4, 1.4, 13)]; umhang(g, mood, sp, kl, 0.12, 1.18); kopf(g, sk, 1.36, (0.275, 0.265, 0.295), 0.13, 0.16, 0.036); kragen(g, sp, kl, 0.36, 1.00)
    gesicht(g, mood, -0.245, 1.40, 0.122, 0.092, (0.62, 0.05, 0.12), M_('lidschatten', (0.42, 0.16, 0.42), 0.5), ha, 1.165, breit=0.85); wangen(g, 1.245, -0.215); [tube('Wimper', [(q * 0.20, -0.255, 1.425), (q * 0.245, -0.250, 1.455)], 0.011, black(), g) for q in (-1, 1)]
    if mood in ('muede', 'schlaf'): ball('Lippen', (0.050, 0.02, 0.022), (0, -0.275, 1.140), M_('lippen', (0.70, 0.02, 0.08), 0.25, coat=1), g)
    sdf_mesh('Frisur', lambda P: np.maximum(smin([ell(P, (0, 0.03, 1.40), (0.315, 0.300, 0.325)), cap(P, (0, 0.05, 1.66), (0.02, 0.05, 1.96), 0.265, 0.185), cap(P, (-0.27, 0.05, 1.44), (-0.33, 0.04, 1.10), 0.09, 0.05), cap(P, (0.27, 0.05, 1.44), (0.33, 0.04, 1.10), 0.09, 0.05)], 0.05), np.minimum(np.minimum(1.58 - P[..., 2] - 0.3 * P[..., 1], 0.10 - P[..., 1]), 0.33 - np.abs(P[..., 0]) - 0.0)) + 0.022 * np.sin(np.arctan2(P[..., 1] - 0.05, P[..., 0]) * 3 + P[..., 2] * 26) * np.clip((P[..., 2] - 1.56) * 8, 0, 1), (-0.55, -0.4, 0.95), (0.55, 0.5, 2.30), 0.016, ha, g); [ball('Dutt', (0.075, 0.075, 0.085), (q * 0.27, -0.02, 1.62 + 0.0), ha, g) for q in (-1, 1)]
    w = M_('straehneweiss', (0.82, 0.80, 0.86), 0.4); tube('Straehne', [(0.17, -0.235, 1.60), (0.24, -0.120, 1.72), (0.10, -0.205, 1.86), (-0.10, -0.150, 1.96), (-0.06, -0.05, 2.08)], 0.030, w, g); tube('Diadem', [(-0.20, -0.215, 1.615), (0, -0.300, 1.665), (0.20, -0.215, 1.615)], 0.017, go, g); [rod('Diademzacke', (x, -0.295 + abs(x) * 0.35, 1.655 - abs(x) * 0.2), (x * 1.1, -0.295 + abs(x) * 0.35, 1.74 - abs(x) * 0.45), 0.022, 0.006, go, g, 8) for x in (-0.12, 0, 0.12)]; ball('Rubin', (0.030, 0.025, 0.036), (0, -0.315, 1.675), M_('rubin', (0.75, 0.03, 0.08), 0.1, coat=1), g)
    [ball('Ohrring', 0.030, (q * 0.31, -0.03, 1.215), M_('rubin', (0.75, 0.03, 0.08), 0.1, coat=1), g) for q in (-1, 1)]; ball('Brosche', (0.045, 0.03, 0.055), (0, -0.165, 1.05), go, g); arme(g, mood, kl, sk, 1.00, 0.19, 0.058)
    if mood in ('muede', 'froh'):
        hx, hz = (-0.24, 0.66) if mood == 'froh' else (-0.36, 0.50)
        for i in range(7): a = -0.9 + 0.3 * i; rod('Faecher', (hx, -0.36, hz), (hx + 0.27 * sin(a), -0.38, hz + 0.27 * cos(a)), 0.012, 0.050, kl if i % 2 else sp, g, 8)
    return g
def nosferatu(mood='froh', loc=(0, 0, 0), rot=(0, 0, 0), s=1.0):
    """Onkel Nosfi: glatzkoepfig, lange Finger, Schlafrock mit Karomuster und Pantoffeln."""
    g = root('Nosferatu', loc, rot, s); sk = M_('nosfihaut', (0.66, 0.74, 0.62), 0.5, sss=0.25); ro = cl('nosfirock', (0.16, 0.12, 0.26)); re = cl('nosfirevers', (0.42, 0.30, 0.58)); hu = black()
    sdf_mesh('Rock', lambda P: smin([ell(P, (0, 0, 0.94), (0.235, 0.18, 0.21)), cap(P, (0, 0, 0.80), (0, 0, 0.16), 0.20, 0.285)], 0.05), (-0.5, -0.45, 0.04), (0.5, 0.45, 1.2), 0.022, ro, g); [tube('Revers', [(q * 0.10, -0.135, 1.13), (q * 0.055, -0.205, 0.95), (0.03, -0.235, 0.74), (0.05, -0.275, 0.40), (0.05, -0.300, 0.14)], 0.032, re, g) for q in (-1, 1)]; torus('Kordel', 0.232, 0.022, (0, 0, 0.72), gold(), parent=g).scale = (1, 0.88, 1); [ball('Quaste', (0.03, 0.03, 0.055), (0.05 + d, -0.270, 0.58 - d), gold(), g) for d in (0, 0.07)]
    [ball('Pantoffel', (0.105, 0.19, 0.075), (q * 0.14, -0.14, 0.075), cl('pantoffel', (0.50, 0.10, 0.14)), g) for q in (-1, 1)]; [ball('Pantoffelbommel', 0.042, (q * 0.14, -0.27, 0.145), white(), g) for q in (-1, 1)]
    sdf_mesh('Kopf', lambda P: smin([ell(P, (0, 0.02, 1.50), (0.265, 0.27, 0.36)), ell(P, (0, -0.06, 1.27), (0.20, 0.20, 0.15)), cap(P, (0, -0.25, 1.42), (0, -0.37, 1.30), 0.045, 0.040), cap(P, (-0.24, 0.02, 1.42), (-0.50, 0.06, 1.66), 0.095, 0.015), cap(P, (0.24, 0.02, 1.42), (0.50, 0.06, 1.66), 0.095, 0.015)], 0.03), (-0.65, -0.5, 1.0), (0.65, 0.45, 2.0), 0.018, sk, g); [ball('Ohrinnen', (0.040, 0.02, 0.085), (q * 0.355, -0.038, 1.53), M_('ohrgrau', (0.48, 0.38, 0.42), 0.7), g, (0, q * 0.82, 0)) for q in (-1, 1)]
    gesicht(g, mood, -0.245, 1.52, 0.118, 0.100, (0.60, 0.42, 0.04), M_('nosfilid', (0.42, 0.40, 0.50), 0.5), hu, 1.215, breit=0.9); [rod('Mittelzahn', (q * 0.022, -0.290, 1.215), (q * 0.022, -0.300, 1.140), 0.019, 0.004, white(), g, 10) for q in (-1, 1)]; [tube('Falte', [(q * 0.09, -0.262 + 0.02, 1.73 + 0.05 * i), (0, -0.262 + 0.045 * i, 1.745 + 0.05 * i), (-q * 0.09, -0.262 + 0.02, 1.73 + 0.05 * i)], 0.007, M_('nosfilid', (0.42, 0.40, 0.50), 0.5), g) for i in range(2) for q in (1,)]
    arme(g, mood, ro, sk, 1.02, 0.21, 0.066, M_('nagel', (0.30, 0.28, 0.32), 0.3))
    if mood == 'schlaf': h_cap(g, 1.80)
    if mood == 'muede': lathe('Waermflasche', [(0, 0), (0.10, 0), (0.12, 0.04), (0.12, 0.22), (0.05, 0.27), (0.05, 0.33), (0, 0.33)], cl('waerm', (0.72, 0.12, 0.10)), (0.40, -0.26, 0.28), 24, g)
    return g
def dracula(mood='froh', loc=(0, 0, 0), rot=(0, 0, 0), s=1.06):
    """Graf Dracula: der Hausherr, mit hohem Kragen, Orden und Schnurrbart."""
    g = root('Dracula', loc, rot, s); sk = M_('drachaut', FAHL, 0.45, sss=0.25); ha = M_('drachaar', (0.012, 0.010, 0.022), 0.25, coat=0.8); um, fu = cl('dracumhang', (0.035, 0.022, 0.05)), cl('dracfutter', (0.62, 0.02, 0.05)); fr = cl('frack', (0.06, 0.05, 0.10)); go = gold()
    beine(g, cl('drachose', (0.05, 0.045, 0.08)), black()); rumpf(g, fr, 1.02); umhang(g, mood, um, fu, 0.04, 1.14); kopf(g, sk, 1.37, (0.30, 0.285, 0.31), 0.17, 0.17, 0.048); ball('Hemdbrust', (0.115, 0.05, 0.19), (0, -0.172, 0.90), white(), g); [ball('Knopf', 0.017, (0, -0.222, z), go, g) for z in (0.80, 0.89)]; kragen(g, um, fu, 0.40, 1.00)
    gesicht(g, mood, -0.268, 1.41, 0.130, 0.100, (0.72, 0.04, 0.03), sk, ha, 1.135, breit=1.05); fliege(g, cl('dracfliege', (0.70, 0.02, 0.05)), 1.03)
    for q in (-1, 1): tube('Schnurrbart', [(q * 0.015, -0.315, 1.225), (q * 0.10, -0.300, 1.210), (q * 0.185, -0.250, 1.250)], 0.022, ha, g)
    sdf_mesh('Haar', lambda P: np.maximum(ell(P, (0, 0.02, 1.39), (0.328, 0.312, 0.335)), np.minimum(1.53 - P[..., 2] - 0.30 * P[..., 1] + 0.62 * np.abs(P[..., 0]) - 0.0 + np.where(np.abs(P[..., 0]) < 0.05, 0, 0) - 0.02 * 0, 0.20 - P[..., 1])), (-0.45, -0.45, 0.95), (0.45, 0.45, 1.9), 0.016, ha, g); [tube('Schlaefe', [(q * 0.27, -0.14, 1.52), (q * 0.305, -0.02, 1.54), (q * 0.30, 0.12, 1.55)], 0.020, M_('straehneweiss', (0.82, 0.80, 0.86), 0.4), g) for q in (-1, 1)]
    torus('Medaillonkette', 0.155, 0.010, (0, -0.045, 1.02), go, (0.55, 0, 0), g); ball('Medaillon', (0.055, 0.02, 0.055), (0, -0.232, 0.965), go, g); ball('Rubin', (0.030, 0.02, 0.030), (0, -0.252, 0.965), M_('rubin', (0.75, 0.03, 0.08), 0.1, coat=1), g); arme(g, mood, fr, white(), 0.99, 0.23, 0.076)
    return g

# ================================================================ Personal und Gegenspieler
def igor(loc=(0, 0, 0), rot=(0, 0, 0), s=1.0):
    """Diener Igor: ein Auge gross, eins klein, Buckel, Schluesselbund."""
    g = root('Igor', loc, rot, s); sk = M_('igorhaut', (0.62, 0.70, 0.48), 0.55, sss=0.2); ha = M_('igorhaar', (0.42, 0.40, 0.44), 0.6); we = cl('igorweste', (0.10, 0.30, 0.24)); he = cl('igorhemd', (0.72, 0.68, 0.60)); ho = cl('igorhose', (0.17, 0.12, 0.13)); go = gold()
    sdf_mesh('Hemd', lambda P: smin([ell(P, (0, 0, 0.90), (0.29, 0.21, 0.23)), ell(P, (0, 0, 0.64), (0.26, 0.2, 0.18)), ell(P, (0.20, 0.16, 1.16), (0.24, 0.22, 0.20))], 0.07), (-0.5, -0.4, 0.35), (0.6, 0.6, 1.45), 0.022, he, g); sdf_mesh('Weste', lambda P: np.maximum(smin([ell(P, (0, 0, 0.88), (0.305, 0.225, 0.24)), ell(P, (0, 0, 0.64), (0.275, 0.215, 0.185))], 0.07), 0.055 + 0.20 * np.clip(P[..., 2] - 0.78, 0, 1) - np.abs(P[..., 0]) - 9 * np.clip(P[..., 1], 0, 1)), (-0.45, -0.4, 0.4), (0.45, 0.4, 1.12), 0.018, we, g)
    beine(g, ho, black()); sdf_mesh('Kopf', lambda P: smin([ell(P, (-0.04, -0.04, 1.40), (0.32, 0.29, 0.29)), ell(P, (-0.04, -0.10, 1.22), (0.27, 0.24, 0.15)), ell(P, (-0.04, -0.36, 1.32), (0.075, 0.075, 0.065)), ell(P, (-0.38, 0, 1.36), (0.07, 0.05, 0.10)), ell(P, (0.30, 0, 1.36), (0.07, 0.05, 0.10))], 0.03), (-0.6, -0.55, 0.95), (0.5, 0.45, 1.85), 0.018, sk, g)
    for x, r, l in ((-0.18, 0.125, -0.95), (0.10, 0.085, -0.45)): h = root('Augentraeger', (x, 0, 0)); h.parent = g; big_eyes(h, -0.275, 1.45, 0.0001, r, (0.20, 0.42, 0.12), sk, l, (0.12, -0.03), (1, 0.01))
    B = black(); tube('Mund', [(-0.19, -0.305, 1.165), (-0.04, -0.355, 1.115), (0.12, -0.305, 1.175)], 0.017, B, g); [box('Zahn', (0.044, 0.02, 0.05), (x, -0.340, z), white(), bevel=0.008, parent=g) for x, z in ((-0.11, 1.160), (0.03, 1.150))]
    for x, z in ((-0.18, 1.625), (0.10, 1.565)): tube('Braue', [(x - 0.09, -0.29, z - 0.015), (x, -0.31, z + 0.015), (x + 0.09, -0.27, z - 0.015)], 0.026, ha, g)
    [tube('Haarkranz', [(-0.04 + q * 0.27, 0.0, 1.52), (-0.04 + q * 0.37, -0.02, 1.50 + 0.07 * i), (-0.04 + q * (0.45 + 0.03 * i), 0.0, 1.42 + 0.10 * i)], 0.036, ha, g) for q in (-1, 1) for i in range(3)]; [tube('Glatzenhaar', [(-0.04 + 0.03 * i, -0.05, 1.68), (-0.04 + 0.08 * i, -0.05, 1.78), (-0.04 + 0.15 * i, -0.06, 1.82)], 0.010, ha, g) for i in (-1, 0, 1)]
    fliege(g, cl('igorfliege', (0.60, 0.05, 0.06)), 1.06); arme(g, 'froh', he, sk, 1.00, 0.27, 0.085)
    kx, kz = 0.60, 1.50; torus('Schluesselring', 0.10, 0.012, (kx, -0.20, kz + 0.03), go, (pi / 2, 0.2, 0), g)
    for a in (-0.7, -0.1, 0.5): d = V((sin(a), 0, -cos(a))); p = V((kx, -0.20, kz + 0.03)) + d * 0.10; rod('Schluessel', p, p + d * 0.17, 0.013, 0.013, go, g, 8); box('Schluesselbart', (0.05, 0.02, 0.03), p + d * 0.16 + V((0.02, 0, 0)), go, bevel=0.004, parent=g)
    return g
def ghul(loc=(0, 0, 0), rot=(0, 0, 0), s=1.0):
    """Ghul Schrubbel: lang, duenn, gruenlich, mit Staubwedel, Eimer auf dem Kopf."""
    g = root('Ghul', loc, rot, s); sk = M_('ghulhaut', (0.44, 0.62, 0.62), 0.55, sss=0.25, noise=((0.32, 0.48, 0.50), 3, (1, 1, 1)), bump=0.1); la = cl('lumpen', (0.36, 0.22, 0.36)); sch = cl('ghulschuerze', (0.78, 0.74, 0.68)); st = M_('eimer', (0.30, 0.33, 0.42), 0.35, 0.8)
    sdf_mesh('Lumpen', lambda P: np.maximum(smin([ell(P, (0, 0, 0.88), (0.23, 0.17, 0.22)), cap(P, (0, 0, 0.72), (0, 0, 0.36), 0.19, 0.28)], 0.05), 0.30 + 0.05 * np.sin(np.arctan2(P[..., 1], P[..., 0]) * 7) - P[..., 2]), (-0.45, -0.4, 0.2), (0.45, 0.4, 1.15), 0.020, la, g); sdf_mesh('Schuerze', lambda P: np.maximum(smin([ell(P, (0, -0.02, 0.88), (0.235, 0.175, 0.2)), cap(P, (0, -0.02, 0.72), (0, -0.02, 0.40), 0.20, 0.285)], 0.05), np.maximum(np.abs(P[..., 0]) - 0.16, P[..., 1] + 0.03)), (-0.35, -0.5, 0.3), (0.35, 0.1, 1.1), 0.020, sch, g)
    [rod('Bein', (q * 0.11, 0, 0.42), (q * 0.13, 0, 0.10), 0.055, 0.045, sk, g) for q in (-1, 1)]; [ball('Fuss', (0.10, 0.19, 0.06), (q * 0.14, -0.09, 0.06), sk, g) for q in (-1, 1)]
    sdf_mesh('Kopf', lambda P: smin([ell(P, (0, 0, 1.34), (0.28, 0.26, 0.27)), ell(P, (0, -0.07, 1.16), (0.23, 0.21, 0.14)), spitzohr(P, -1, 1.30, 0.24), spitzohr(P, 1, 1.30, 0.24)], 0.03), (-0.62, -0.48, 0.92), (0.62, 0.45, 1.75), 0.018, sk, g); big_eyes(g, -0.200, 1.375, 0.122, 0.108, (0.90, 0.72, 0.10), sk, -0.60, (-0.15, -0.15)); B = black()
    ball('Mund', (0.13, 0.04, 0.045), (0, -0.265, 1.125), M_('mund', (0.16, 0.01, 0.04), 0.4), g); [box('Zahn', (0.030, 0.02, 0.035), (-0.075 + 0.05 * i, -0.300, 1.150), white(), bevel=0.006, parent=g) for i in range(4)]; [ball('Nasenloch', 0.015, (q * 0.03, -0.272, 1.245), B, g) for q in (-1, 1)]
    e = root('Eimerhut', (0.02, 0.02, 1.52), (0.06, 0.16, 0)); e.parent = g; lathe('Eimer', [(0.262, 0.0), (0.270, 0.012), (0.225, 0.30), (0, 0.31)], st, (0, 0, 0), 32, e); torus('Eimerrand', 0.266, 0.016, (0, 0, 0.005), st, parent=e); tube('Henkel', [(-0.26, 0, 0.03), (0, -0.30, -0.02), (0.26, 0, 0.03)], 0.012, B, e)
    sh, el, hd = V((0.20, 0, 0.98)), V((0.48, -0.06, 0.92)), V((0.54, -0.22, 1.18)); sh2, el2, hd2 = V((-0.20, 0, 0.98)), V((-0.42, -0.06, 0.74)), V((-0.44, -0.20, 0.54))
    for a, b, c in ((sh, el, hd), (sh2, el2, hd2)): rod('Oberarm', a, b, 0.062, 0.055, la, g); ball('Ellbogen', 0.052, b, sk, g); rod('Unterarm', b, c, 0.048, 0.042, sk, g); ball('Hand', 0.066, c, sk, g)
    rod('Wedelstiel', hd - V((0.03, 0, 0.16)), hd + V((0.05, -0.02, 0.24)), 0.018, 0.018, M_('mopstiel', (0.45, 0.23, 0.09), 0.5), g); w = cl('wedel', (0.62, 0.20, 0.62)); c = hd + V((0.075, -0.03, 0.40)); [ball('Feder', (0.050, 0.050, 0.13), c + V((0.085 * cos(k * 2.4), 0.06 * sin(k * 2.4), 0.03 * (k % 3) - 0.03)), w, g, (0.3 * sin(k * 2.4), 0.4 * cos(k * 2.4), 0)) for k in range(9)]
    lathe('Seifeneimer', [(0, 0), (0.09, 0), (0.125, 0.21), (0.135, 0.215), (0.11, 0.215), (0, 0.17)], st, (hd2.x, hd2.y, hd2.z - 0.34), 24, g); [ball('Schaum', r, (hd2.x + x, hd2.y + y, hd2.z - 0.13), white(), g) for x, y, r in ((-0.05, 0, 0.055), (0.05, -0.02, 0.05), (0, -0.06, 0.045))]; tube('Seifenhenkel', [(hd2.x - 0.12, hd2.y, hd2.z - 0.14), (hd2.x, hd2.y, hd2.z), (hd2.x + 0.12, hd2.y, hd2.z - 0.14)], 0.010, B, g)
    return g
def vlad(loc=(0, 0, 0), rot=(0, 0, 0), s=1.0):
    """Sommelier Vlad: rund, Schuerze, Kinnbart, schwenkt einen Kelch."""
    g = root('Vlad', loc, rot, s); sk = M_('vladhaut', (0.76, 0.70, 0.84), 0.5, sss=0.25); ha = M_('vladhaar', (0.32, 0.06, 0.05), 0.5); he = cl('vladhemd', (0.80, 0.78, 0.80)); we = cl('vladweste', (0.30, 0.04, 0.10)); sch = cl('vladschuerze', (0.08, 0.05, 0.09)); go = gold()
    beine(g, cl('drachose', (0.05, 0.045, 0.08)), black()); sdf_mesh('Bauch', lambda P: smin([ell(P, (0, -0.02, 0.80), (0.34, 0.29, 0.30)), ell(P, (0, 0, 1.0), (0.26, 0.20, 0.16))], 0.06), (-0.5, -0.45, 0.4), (0.5, 0.45, 1.25), 0.022, we, g); sdf_mesh('Schuerze', lambda P: np.maximum(ell(P, (0, -0.02, 0.66), (0.36, 0.31, 0.34)), np.maximum(P[..., 2] - 0.72, P[..., 1] - 0.05)), (-0.5, -0.45, 0.28), (0.5, 0.2, 0.8), 0.022, sch, g); [ball('Knopf', 0.022, (q * 0.07, -0.292, z), go, g) for q in (-1, 1) for z in (0.82, 0.93)]
    kopf(g, sk, 1.38, (0.31, 0.29, 0.29), 0.15, 0.18); gesicht(g, 'froh', -0.270, 1.43, 0.130, 0.098, (0.50, 0.10, 0.08), sk, ha, 1.155); wangen(g, 1.27, -0.232, (0.92, 0.30, 0.38)); fliege(g, cl('dracfliege', (0.70, 0.02, 0.05)), 1.055)
    sdf_mesh('Haar', lambda P: np.maximum(ell(P, (0, 0.03, 1.40), (0.342, 0.322, 0.320)), np.minimum(1.60 - P[..., 2] - 0.40 * P[..., 1], 0.16 - P[..., 1])), (-0.45, -0.45, 0.95), (0.45, 0.45, 1.9), 0.018, ha, g); ball('Tolle', (0.16, 0.11, 0.10), (0.05, -0.20, 1.69), ha, g, (0, 0.3, 0)); [tube('Schnurrbart', [(q * 0.01, -0.325, 1.235), (q * 0.11, -0.315, 1.225), (q * 0.18, -0.265, 1.29), (q * 0.15, -0.28, 1.33)], 0.020, ha, g) for q in (-1, 1)]; ball('Kinnbart', (0.045, 0.035, 0.07), (0, -0.245, 1.01), ha, g)
    arme(g, 'froh', he, sk, 1.00, 0.26, 0.085); kx, kz = 0.62, 1.47; lathe('Kelch', [(0, 0), (0.070, 0), (0.055, 0.015), (0.014, 0.035), (0.014, 0.12), (0.075, 0.17), (0.092, 0.27), (0.080, 0.27), (0, 0.18)], go, (kx, -0.20, kz - 0.06), 28, g); ball('Kelchsaft', (0.078, 0.078, 0.014), (kx, -0.20, kz + 0.19), M_('saft', (0.80, 0.02, 0.08), 0.1, coat=1), g); tu = cl('tuch_w', (0.86, 0.84, 0.86)); box('Serviette', (0.13, 0.05, 0.26), (-0.34, -0.22, 0.60), tu, (0, 0.15, 0), 0.02, g)
    return g
def hering(loc=(0, 0, 0), rot=(0, 0, 0), s=1.0, angst=False):
    """Professor Van Hering: Vampirjaeger mit Knoblauchkette, Riesenhut und Moehre statt Pflock."""
    g = root('Hering', loc, rot, s); sk = M_('haut_hering', (0.92, 0.60, 0.44), 0.5, sss=0.25); ha = M_('haar_hering', (0.75, 0.38, 0.08), 0.6, noise=((0.50, 0.22, 0.03), 7, (3, 3, 0.8)), bump=0.4); ma = cl('jaegermantel', (0.36, 0.22, 0.10)); hu = cl('jaegerhut', (0.24, 0.13, 0.06)); B = black(); kn = M_('knoblauch', (0.88, 0.84, 0.74), 0.4, sss=0.2)
    beine(g, cl('hose_hering', (0.20, 0.17, 0.13)), M_('schuh', (0.13, 0.06, 0.04), 0.4)); sdf_mesh('Mantel', lambda P: smin([ell(P, (0, 0, 0.90), (0.27, 0.20, 0.23)), cap(P, (0, 0, 0.76), (0, 0, 0.34), 0.23, 0.33)], 0.06), (-0.5, -0.45, 0.02), (0.5, 0.45, 1.2), 0.022, ma, g); tube('Knopfleiste', [(0, -0.215, 1.02), (0, -0.265, 0.72), (0, -0.325, 0.30)], 0.014, hu, g); torus('Guertel', 0.262, 0.030, (0, 0, 0.70), hu, parent=g).scale = (1, 0.92, 1); box('Schnalle', (0.10, 0.03, 0.09), (0, -0.262, 0.70), gold(), bevel=0.012, parent=g)
    sdf_mesh('Kopf', lambda P: smin([ell(P, (0, 0, 1.36), (0.29, 0.27, 0.30)), ell(P, (0, -0.05, 1.20), (0.23, 0.22, 0.16)), cap(P, (0, -0.26, 1.33), (0, -0.40, 1.28), 0.055, 0.050)], 0.03), (-0.5, -0.5, 0.9), (0.5, 0.45, 1.8), 0.018, sk, g)
    if angst: big_eyes(g, -0.205, 1.42, 0.125, 0.125, (0.10, 0.28, 0.45), None, 0, (0, 0.12)); ball('Mund', (0.09, 0.05, 0.12), (0, -0.245, 1.115), M_('mund', (0.16, 0.01, 0.04), 0.4), g)
    else: big_eyes(g, -0.205, 1.41, 0.120, 0.090, (0.10, 0.28, 0.45), sk, -0.50, (0.15, 0)); torus('Monokel', 0.108, 0.014, (0.12, -0.305, 1.41), gold(), (pi / 2, 0, 0), g); tube('Monokelkette', [(0.22, -0.29, 1.37), (0.27, -0.24, 1.20), (0.20, -0.20, 1.05)], 0.008, gold(), g)
    [tube('Schnauzer', [(q * 0.01, -0.325, 1.200), (q * 0.13, -0.310, 1.175), (q * 0.27, -0.230, 1.25 if not angst else 1.12)], 0.036, ha, g) for q in (-1, 1)]; [tube('Braue', [(q * 0.05, -0.27, 1.55), (q * 0.13, -0.275, 1.585), (q * 0.21, -0.225, 1.555)], 0.024, ha, g) for q in (-1, 1)]; [ball('Kotelette', (0.06, 0.09, 0.13), (q * 0.275, -0.04, 1.30), ha, g) for q in (-1, 1)]
    hz = 1.62 if not angst else 1.80; lathe('Hutkrempe', [(0.22, 0.05), (0.42, -0.01), (0.56, 0.05), (0.565, 0.065), (0.42, 0.02), (0.24, 0.10)], hu, (0, 0, hz - 0.03), 44, g).rotation_euler = (0.06, 0.05 if not angst else -0.2, 0); lathe('Hutkopf', [(0.285, 0.0), (0.270, 0.10), (0.235, 0.27), (0.15, 0.31), (0, 0.27)], hu, (0, 0.01, hz), 40, g); lathe('Hutband', [(0.292, 0.02), (0.280, 0.09)], cl('hutrot', (0.62, 0.08, 0.05)), (0, 0.01, hz), 40, g)
    for i in range(9): a = -1.35 + 2.7 * i / 8; c = V((0.30 * sin(a), -0.235 * cos(a) - 0.03, 0.965 - 0.10 * cos(a))); ball('Knolle', (0.062, 0.055, 0.058), c, kn, g); rod('Knollenspitze', c + V((0, 0, 0.04)), c + V((0, 0, 0.10)), 0.022, 0.006, kn, g, 8)
    arme(g, 'buh' if angst else 'froh', ma, sk, 0.99, 0.24, 0.085)
    if not angst: hd = V((0.60, -0.18, 1.42)); mo = M_('moehre', (0.95, 0.35, 0.03), 0.5); rod('Moehre', hd + V((-0.02, 0, -0.10)), hd + V((0.06, -0.04, 0.36)), 0.060, 0.008, mo, g, 14); [tube('Kraut', [tuple(hd + V((-0.02, 0, -0.10))), tuple(hd + V((-0.06 + 0.05 * i, 0, -0.20))), tuple(hd + V((-0.12 + 0.10 * i, 0, -0.27)))], 0.016, M_('kraut', (0.12, 0.45, 0.08), 0.6), g) for i in range(3)]
    return g
def schwarmmaus(k=0):
    """Kleine Fledermaus fuer den Schwarm, zwei Fluegelstellungen."""
    g = root('Schwarmmaus', (0, 0, 0.45)); fe = M_('flederfell', (0.34, 0.20, 0.42), 0.75, noise=((0.24, 0.13, 0.31), 9, (1, 1, 1)), bump=0.35, sss=0.1); ht = M_('flederhaut', (0.50, 0.22, 0.40), 0.55, sss=0.3); B = black()
    sdf_mesh('Leib', lambda P: smin([ell(P, (0, 0, 0.72), (0.30, 0.27, 0.28)), cap(P, (-0.15, 0, 0.90), (-0.24, 0.02, 1.14), 0.09, 0.02), cap(P, (0.15, 0, 0.90), (0.24, 0.02, 1.14), 0.09, 0.02)], 0.04), (-0.5, -0.4, 0.3), (0.5, 0.4, 1.25), 0.02, fe, g); big_eyes(g, -0.19, 0.77, 0.115, 0.098, (0.95, 0.55, 0.05), fe, -0.75, (0, 0)); [rod('Zahn', (q * 0.05, -0.262, 0.610), (q * 0.05, -0.268, 0.545), 0.018, 0.002, white(), g, 8) for q in (-1, 1)]; tube('Mund', [(-0.10, -0.235, 0.63), (0, -0.268, 0.605), (0.10, -0.235, 0.63)], 0.013, B, g)
    pts = [(0.20, 0.80), (0.55, 1.18), (0.95, 1.06), (0.92, 0.70), (0.76, 0.84), (0.62, 0.56), (0.44, 0.72), (0.24, 0.56)] if not k else [(0.20, 0.82), (0.58, 0.78), (0.94, 0.42), (0.84, 0.22), (0.72, 0.40), (0.54, 0.22), (0.44, 0.48), (0.24, 0.52)]
    for q in (-1, 1):
        def f(bm):
            fa = bm.faces.new([bm.verts.new((q * x, 0, z)) for x, z in pts]); e = bmesh.ops.extrude_face_region(bm, geom=[fa]); bmesh.ops.translate(bm, vec=(0, 0.035, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm_obj('Fluegel', f, ht, False, g, bevel=0.012); tube('Fluegelarm', [(q * pts[0][0], -0.01, pts[0][1]), (q * pts[1][0], -0.01, pts[1][1]), (q * pts[2][0], -0.01, pts[2][1])], 0.026, fe, g)
    return g

GAESTE = {'fledermaus': fledermaus, 'lehrling': lehrling, 'werwolf': werwolf, 'graefin': graefin, 'nosferatu': nosferatu, 'dracula': dracula}
BILDER = {f'{n}-{m}': (lambda f=f, m=m: f(m, rot={'muede': (0.05, 0, 0), 'schlaf': (0, 0, 0), 'froh': (0, 0, 0.12), 'buh': (0.04, 0, 0)}[m])) for n, f in GAESTE.items() for m in MOODS}
BILDER |= {'igor': lambda: igor(rot=(0, 0, -0.10)), 'schrubbel': lambda: ghul(rot=(0, 0, 0.18)), 'vlad': lambda: vlad(rot=(0, 0, -0.10)), 'hering': lambda: hering(rot=(0, 0, -0.30)), 'hering-angst': lambda: hering(rot=(0, 0, 0.25), angst=True), 'schwarm-0': lambda: schwarmmaus(0), 'schwarm-1': lambda: schwarmmaus(1)}
