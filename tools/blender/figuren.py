"""Bewohner des Spukhotels Nachtruh: Gespenster (Gaeste), Knochenbert, Kessel-Kathi und Zombie Modrine."""
from kit import *

def M_(name, rgb, rough=0.6, metal=0.0, **k): return mat("fig_" + name, rgb, rough, metal, **k)
black = lambda: M_('schwarz', (0.008, 0.007, 0.014), 0.12, coat=1)
white = lambda: M_('weiss', (0.86, 0.83, 0.78), 0.12, coat=1)
spark = lambda: mat('fl_glanz', (1, 1, 1), emit=1.5)
gold = lambda: mat('gold', (0.83, 0.47, 0.11), 0.28, 1.0)
def cl(name, rgb): return M_('st_' + name, rgb, 0.85, noise=(tuple(c * 0.72 for c in rgb), 6, (1, 1, 1)), bump=0.12)
def root(name, loc, rot=(0, 0, 0), s=1.0):
    e = empty(name); e.rotation_mode = 'XYZ'; e.location = loc; e.rotation_euler = rot; e.scale = (s, s, s); return e
def star_pts(r, n=5, k=0.45): return [(r * (1 if i % 2 == 0 else k) * sin(i * pi / n), r * (1 if i % 2 == 0 else k) * cos(i * pi / n)) for i in range(2 * n)]
def suitcase(g, x, y, z, rgb, s=1.0):
    n = 'koffer%.2f' % rgb[0]; box('Koffer', (0.40 * s, 0.17 * s, 0.30 * s), (x, y, z + 0.15 * s), M_(n, rgb, 0.45), bevel=0.03, parent=g)
    for dx in (-0.12, 0.12): box('Riemen', (0.035 * s, 0.185 * s, 0.31 * s), (x + dx * s, y, z + 0.15 * s), gold(), bevel=0.006, parent=g)
    tube('Griff', [(x - 0.07 * s, y, z + 0.30 * s), (x, y, z + 0.40 * s), (x + 0.07 * s, y, z + 0.30 * s)], 0.014, black(), g)

# ---------------------------------------------------------------- Gespenst
def ghost(loc, rot=(0, 0, 0), s=1.0, rgb=(0.66, 0.80, 0.95), mood='froh', arms='runter', hat=None, case=None, look=0.0, blush=True):
    g = root('Gespenst', loc, rot, s); body = M_('geist%.2f%.2f%.2f' % rgb, rgb, 0.35, coat=0.35, sss=0.35)
    if not GREY: b = body.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*rgb, 1); b.inputs['Emission Strength'].default_value = 0.16
    A = {'runter': ((0.50, -0.14, 0.52),) * 2, 'hoch': ((0.56, -0.12, 0.98),) * 2, 'winken': ((0.50, -0.14, 0.50), (0.56, -0.16, 1.04)), 'vorn': ((0.24, -0.46, 0.66),) * 2}[arms]
    def f(P):
        X, Y, Z = P[..., 0], P[..., 1], P[..., 2]; th = np.arctan2(Y, X)
        d = smin([ell(P, (0, 0, 0.92), (0.37, 0.34, 0.38)), cap(P, (0, 0, 0.75), (0, 0.03, 0.30), 0.33, 0.40)] + [cap(P, (sd * 0.27, -0.04, 0.70), (sd * a[0], a[1], a[2]), 0.10, 0.065) for sd, a in zip((-1, 1), A)], 0.05)
        return np.maximum(d, 0.17 + 0.075 * np.sin(6 * th + 0.6) - Z)
    o, _ = sdf_mesh('Geist', f, (-0.75, -0.62, 0.0), (0.75, 0.55, 1.42), 0.026, body, g); sm = o.modifiers.new('s', 'SMOOTH'); sm.iterations = 3
    B = black(); lx = 0.05 * look
    for sd in (-1, 1):
        if mood in ('schlaf', 'genuss'): k = -1 if mood == 'schlaf' else 1; tube('Auge', [(sd * 0.13 - 0.06 + lx, -0.315, 0.99), (sd * 0.13 + lx, -0.340, 0.99 + 0.045 * k), (sd * 0.13 + 0.06 + lx, -0.315, 0.99)], 0.016, B, g)
        else:
            ball('Auge', (0.066, 0.035, 0.098), (sd * 0.135 + lx, -0.314, 0.99), B, g); ball('Glanz', (0.019, 0.010, 0.024), (sd * 0.135 + lx + 0.02, -0.343, 1.025), spark(), g); ball('Glanz2', (0.010, 0.006, 0.012), (sd * 0.135 + lx - 0.02, -0.342, 0.955), spark(), g)
        if mood == 'muede': ball('Lid', (0.088, 0.050, 0.075), (sd * 0.135 + lx, -0.318, 1.062), body, g, (0, sd * 0.32, 0)); tube('Lidrand', [(sd * 0.055 + lx, -0.352, 1.028), (sd * 0.135 + lx, -0.366, 1.012), (sd * 0.215 + lx, -0.340, 0.990)], 0.010, B, g)
        if blush: ball('Wange', (0.055, 0.015, 0.034), (sd * 0.232 + lx, -0.290, 0.875), M_('wange', (0.95, 0.42, 0.50), 0.7), g, (0, 0, sd * 0.6))
    if mood == 'froh': ball('Mund', (0.078, 0.03, 0.062), (lx, -0.350, 0.845), M_('mund', (0.16, 0.01, 0.04), 0.4), g); ball('Zunge', (0.048, 0.02, 0.026), (lx, -0.368, 0.815), M_('zunge', (0.80, 0.18, 0.22), 0.35), g)
    elif mood == 'muede': tube('Mund', [(lx - 0.055, -0.330, 0.825), (lx, -0.345, 0.855), (lx + 0.055, -0.330, 0.825)], 0.013, B, g)
    elif mood == 'buh': ball('Mund', (0.095, 0.03, 0.115), (lx, -0.345, 0.80), M_('mund', (0.16, 0.01, 0.04), 0.4), g); ball('Zunge', (0.058, 0.02, 0.040), (lx, -0.366, 0.735), M_('zunge', (0.80, 0.18, 0.22), 0.35), g)
    elif mood == 'staunen': ball('Mund', (0.042, 0.03, 0.056), (lx, -0.350, 0.84), M_('mund', (0.16, 0.01, 0.04), 0.4), g)
    else: tube('Mund', [(lx - 0.055, -0.330, 0.868), (lx, -0.345, 0.835), (lx + 0.055, -0.330, 0.868)], 0.013, B, g)
    if hat: HATS[hat](g, 1.24)
    if case: suitcase(g, 0.50, -0.14, 0.13, case)
    return g
def h_crown(g, z):
    m = gold(); torus('Krone', 0.17, 0.028, (0, 0, z), m, parent=g)
    for i in range(7): a = 2 * pi * i / 7 - pi / 2; rod('Zacke', (0.17 * cos(a), 0.17 * sin(a), z), (0.19 * cos(a), 0.19 * sin(a), z + 0.17), 0.045, 0.006, m, g, 8); ball('Perle', 0.022, (0.19 * cos(a), 0.19 * sin(a), z + 0.18), M_('rubin', (0.75, 0.03, 0.08), 0.1, coat=1), g)
def h_top(g, z):
    m = cl('zyl', (0.10, 0.05, 0.17)); lathe('Zylinder', [(0, 0), (0.30, 0), (0.31, 0.025), (0.19, 0.04), (0.175, 0.30), (0.20, 0.33), (0, 0.33)], m, (0, 0, z - 0.02), 36, g); lathe('Band', [(0.196, 0.04), (0.192, 0.11)], cl('rot', (0.42, 0.04, 0.06)), (0, 0, z - 0.015), 36, g)
def h_cap(g, z):
    m = cl('nacht', (0.10, 0.17, 0.50)); o, _ = sdf_mesh('Schlafmuetze', lambda P: smin([cap(P, (0, 0, z - 0.02), (0.10, 0.02, z + 0.22), 0.25, 0.15), cap(P, (0.10, 0.02, z + 0.22), (0.36, 0, z + 0.14), 0.14, 0.05)], 0.03), (-0.4, -0.4, z - 0.35), (0.6, 0.4, z + 0.5), 0.022, m, g); torus('Bund', 0.262, 0.045, (0, 0, z - 0.10), cl('weiss', (0.8, 0.76, 0.74)), parent=g); ball('Bommel', 0.075, (0.42, -0.01, z + 0.10), cl('weiss', (0.8, 0.76, 0.74)), g)
def h_fez(g, z):
    m = cl('fez', (0.60, 0.05, 0.05)); lathe('Fez', [(0, 0), (0.19, 0), (0.20, 0.01), (0.165, 0.20), (0.15, 0.215), (0, 0.215)], m, (0, 0, z - 0.02), 36, g); lathe('FezBand', [(0.203, 0.0), (0.197, 0.055)], gold(), (0, 0, z - 0.015), 36, g); tube('Quaste', [(0, 0, z + 0.20), (0.12, -0.05, z + 0.21), (0.17, -0.08, z + 0.08)], 0.012, gold(), g); ball('Quastenende', (0.028, 0.028, 0.05), (0.17, -0.08, z + 0.05), gold(), g)
def h_bow(g, z):
    m = cl('pink', (0.80, 0.20, 0.42)); [ball('Schleife', (0.11, 0.05, 0.075), (0.16 + sd * 0.09, -0.10, z - 0.01), m, g, (0, sd * 0.35 + 0.4, 0)) for sd in (-1, 1)]; ball('Knoten', 0.042, (0.16, -0.13, z - 0.01), m, g)
def h_helm(g, z):
    m = M_('stahl', (0.42, 0.46, 0.56), 0.3, 0.9); lathe('Helm', [(0.405, 0.0), (0.41, 0.03), (0.395, 0.12), (0.34, 0.22), (0.22, 0.30), (0, 0.335)], m, (0, 0, z - 0.17), 40, g); torus('Helmrand', 0.40, 0.024, (0, 0, z - 0.16), gold(), parent=g)
    box('Nasenschutz', (0.06, 0.03, 0.20), (0, -0.375, z - 0.22), m, bevel=0.012, parent=g); [ball('Feder', (0.045, 0.10 + 0.02 * i, 0.09), (0, 0.02 + 0.08 * i, z + 0.24 - 0.03 * i * i), cl('rot', (0.42, 0.04, 0.06)), g) for i in range(4)]
HATS = {'helm': h_helm, 'krone': h_crown, 'zylinder': h_top, 'schlaf': h_cap, 'fez': h_fez, 'schleife': h_bow}

def big_eyes(g, y, z, dx, r, iris, lidm=None, lid=0.0, look=(0, 0), rr=(1, 1)):
    for sd, k in zip((-1, 1), rr):
        c = V((sd * dx, y, z)); q = r * k; ball('Auge', q, c, white(), g); lk = V((look[0], -1, look[1])).normalized(); rot = V((0, 0, 1)).rotation_difference(lk)
        for rad, off, m in ((0.56, 0.86, M_('iris%.2f' % iris[0], iris, 0.15, coat=1)), (0.34, 0.93, black())): p = ball('Pupille', (rad * q, rad * q, 0.14 * q), c + lk * off * q, m, g); p.rotation_mode = 'QUATERNION'; p.rotation_quaternion = rot
        ball('Glanz', q * 0.13, c + (lk + V((0.25, 0, 0.32))).normalized() * q * 1.02, spark(), g)
        if lidm:
            def f(b): bmesh.ops.create_uvsphere(b, u_segments=28, v_segments=18, radius=q * 1.09); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z < -0.001], context='VERTS')
            bm_obj('Lid', f, lidm, True, g, c, (lid, 0, 0))

# ---------------------------------------------------------------- Skelett Knochenbert (Empfang)
def skeleton(loc, rot=(0, 0, 0), s=1.0):
    g = root('Knochenbert', loc, rot, s); b = M_('bein', (0.80, 0.70, 0.54), 0.45, sss=0.2, noise=((0.66, 0.54, 0.38), 5, (1, 1, 1)), bump=0.1); dk = M_('tief', (0.03, 0.015, 0.03), 0.9); red = cl('livree', (0.50, 0.05, 0.07))
    f = lambda P: np.maximum(smin([ell(P, (0, 0.02, 1.62), (0.33, 0.31, 0.29)), ell(P, (0, -0.10, 1.44), (0.21, 0.20, 0.14))], 0.05), -np.minimum(np.minimum(ell(P, (-0.135, -0.29, 1.60), (0.100, 0.12, 0.115)), ell(P, (0.135, -0.29, 1.60), (0.100, 0.12, 0.115))), ell(P, (0, -0.31, 1.475), (0.032, 0.06, 0.040))))
    sdf_mesh('Schaedel', f, (-0.45, -0.45, 1.2), (0.45, 0.45, 2.0), 0.018, b, g)
    for sd in (-1, 1): ball('Hoehle', (0.088, 0.06, 0.10), (sd * 0.135, -0.21, 1.60), dk, g); ball('Funke', 0.034, (sd * 0.135 - 0.01, -0.275, 1.60), mat('fl_funke', (1, 0.62, 0.12), emit=2.0), g)
    for i in range(6): box('Zahn', (0.046, 0.04, 0.058), (-0.128 + 0.051 * i, -0.285 + 0.028 * abs(i - 2.5) ** 1.3 * 0.5, 1.375), b, bevel=0.012, parent=g)
    j, _ = sdf_mesh('Kiefer', lambda P: smin([ell(P, (0, -0.12, 1.27), (0.185, 0.18, 0.065))], 0.03), (-0.3, -0.4, 1.12), (0.3, 0.2, 1.42), 0.016, b, g)
    HATS['fez'](g, 1.90)
    o, _ = sdf_mesh('Livree', lambda P: np.maximum(smin([ell(P, (0, 0.0, 0.95), (0.27, 0.19, 0.27)), ell(P, (0, 0, 0.72), (0.23, 0.17, 0.2))], 0.05), -(np.abs(P[..., 0]) * 1.0 - 0.10 * np.clip((1.22 - P[..., 2]) * 1.6 + 0.15, 0, 1) + 0 * P[..., 0]) * 0 - 1), (-0.4, -0.4, 0.45), (0.4, 0.4, 1.3), 0.02, red, g)
    for z in (0.78, 0.90, 1.02): [ball('Knopf', 0.022, (sd * 0.075, -0.185 + 0.03 * abs(z - 0.92), z), gold(), g) for sd in (-1, 1)]
    for sd in (-1, 1): ball('Epaulette', (0.115, 0.10, 0.045), (sd * 0.27, 0, 1.115), gold(), g); ball('Fliege', (0.085, 0.03, 0.052), (sd * 0.075, -0.20, 1.165), black(), g, (0, sd * 0.25, 0))
    ball('Fliegenknoten', 0.032, (0, -0.215, 1.165), black(), g); rod('Hals', (0, 0.02, 1.1), (0, 0, 1.3), 0.05, 0.05, b, g)
    for sd, el, ha in ((-1, (-0.42, -0.10, 0.82), (-0.30, -0.36, 0.98)), (1, (0.52, -0.06, 0.98), (0.60, -0.16, 1.32))):
        sh = (sd * 0.27, 0, 1.07); rod('Aermel', sh, el, 0.085, 0.075, red, g); rod('Aufschlag', V(el) * 0.9 + V(sh) * 0.1, V(el) * 1.02 - V(sh) * 0.02, 0.09, 0.09, gold(), g); rod('Unterarm', el, ha, 0.036, 0.030, b, g); ball('Gelenk', 0.05, el, b, g); ball('Hand', (0.062, 0.04, 0.062), ha, b, g)
        for i in range(4): a = -0.55 + 0.36 * i; h = V(ha); d = V((sin(a), -0.25, cos(a))) if sd > 0 else V((0.6 * sin(a), -0.9, -0.15)); rod('Finger', h, h + d.normalized() * 0.135, 0.020, 0.014, b, g, 10)
    return g

# ---------------------------------------------------------------- Hexe Kessel-Kathi (Bar)
def witch(loc, rot=(0, 0, 0), s=1.0):
    g = root('Kathi', loc, rot, s); sk = M_('hexenhaut', (0.30, 0.56, 0.17), 0.5, sss=0.25); dr = cl('kleid', (0.27, 0.08, 0.38)); ha = M_('haar', (0.80, 0.24, 0.03), 0.5, noise=((0.52, 0.12, 0.01), 7, (3, 3, 0.8)), bump=0.4); h = cl('hut', (0.17, 0.06, 0.27)); ap = cl('schuerze', (0.10, 0.36, 0.33))
    sdf_mesh('Kopf', lambda P: smin([ell(P, (0, 0, 1.40), (0.33, 0.30, 0.29)), ell(P, (-0.17, -0.10, 1.30), (0.15, 0.15, 0.12)), ell(P, (0.17, -0.10, 1.30), (0.15, 0.15, 0.12)), ell(P, (0, -0.10, 1.20), (0.13, 0.12, 0.09)), cap(P, (0, -0.28, 1.36), (0, -0.40, 1.325), 0.055, 0.045)], 0.035), (-0.5, -0.55, 1.0), (0.5, 0.45, 1.8), 0.018, sk, g)
    big_eyes(g, -0.235, 1.45, 0.135, 0.092, (0.35, 0.10, 0.45), sk, -0.75, (0.25, -0.15))
    tube('Laecheln', [(-0.13, -0.275, 1.245), (-0.02, -0.315, 1.205), (0.12, -0.28, 1.255)], 0.013, black(), g); box('Zahn', (0.034, 0.02, 0.042), (0.035, -0.308, 1.198), white(), bevel=0.006, parent=g); ball('Warze', 0.018, (0.045, -0.395, 1.36), sk, g)
    for sd in (-1, 1): ball('Wange', (0.055, 0.02, 0.036), (sd * 0.235, -0.215, 1.31), M_('wange2', (0.78, 0.34, 0.18), 0.7), g, (0, 0, sd * 0.7)); tube('Braue', [(sd * 0.05, -0.30, 1.565), (sd * 0.13, -0.31, 1.595), (sd * 0.22, -0.26, 1.565)], 0.017, ha, g)
    for sd in (-1, 1):
        for i in range(6): a = 0.25 * i; r = 0.075 - 0.006 * i; ball('Locke', (r * 1.15, r * 1.1, r * 1.2), (sd * (0.315 + 0.035 * sin(i * 1.7)), -0.02 + 0.03 * cos(i * 2), 1.44 - 0.105 * i), ha, g)
    [ball('Pony', (0.085, 0.05, 0.06), (0.085 * (i - 2), -0.255 + 0.018 * abs(i - 2) ** 1.5, 1.655), ha, g) for i in range(5)]
    lathe('Krempe', [(0.20, 0.05), (0.40, 0.0), (0.54, 0.03), (0.545, 0.045), (0.40, 0.03), (0.24, 0.09)], h, (0, 0, 1.63), 48, g).rotation_euler = (0.08, -0.06, 0)
    sdf_mesh('Hut', lambda P: smin([cap(P, (0, 0, 1.68), (0.02, 0.02, 1.95), 0.27, 0.17), cap(P, (0.02, 0.02, 1.95), (0.10, 0.04, 2.14), 0.165, 0.09), cap(P, (0.10, 0.04, 2.14), (0.29, 0.02, 2.20), 0.085, 0.022)], 0.025), (-0.4, -0.4, 1.66), (0.5, 0.4, 2.4), 0.02, h, g)
    lathe('Hutband', [(0.285, 0.0), (0.262, 0.09)], cl('orange', (0.85, 0.28, 0.04)), (0, 0, 1.70), 40, g); box('Schnalle', (0.12, 0.03, 0.11), (0, -0.285, 1.745), gold(), (0.25, 0, 0), 0.012, g)
    sdf_mesh('Kleid', lambda P: smin([ell(P, (0, 0, 0.96), (0.24, 0.19, 0.22)), cap(P, (0, 0, 0.80), (0, 0, 0.20), 0.20, 0.36)], 0.06), (-0.6, -0.6, 0.0), (0.6, 0.6, 1.3), 0.024, dr, g); sdf_mesh('Schuerze', lambda P: np.maximum(smin([ell(P, (0, -0.02, 0.96), (0.245, 0.195, 0.2)), cap(P, (0, -0.02, 0.80), (0, -0.02, 0.24), 0.21, 0.37)], 0.06), np.maximum(np.abs(P[..., 0]) - 0.20, P[..., 1] + 0.03)), (-0.35, -0.6, 0.2), (0.35, 0.1, 1.2), 0.02, ap, g)
    torus('Kragen', 0.15, 0.035, (0, -0.01, 1.13), ap, parent=g)
    for sd, el, hn in ((-1, (-0.40, -0.12, 0.90), (-0.26, -0.36, 1.00)), (1, (0.44, -0.12, 0.98), (0.55, -0.36, 1.20))):
        rod('Aermel', (sd * 0.20, 0, 1.06), el, 0.08, 0.105, dr, g); rod('Unterarm', el, hn, 0.052, 0.045, sk, g); ball('Hand', (0.068, 0.06, 0.068), hn, sk, g)
    rod('Kellenstiel', (0.53, -0.36, 1.12), (0.72, -0.50, 1.46), 0.016, 0.016, gold(), g); ball('Kelle', (0.075, 0.075, 0.055), (0.75, -0.52, 1.49), gold(), g)
    return g

# ---------------------------------------------------------------- Zombie Modrine (Reinigung)
def zombie(loc, rot=(0, 0, 0), s=1.0):
    g = root('Modrine', loc, rot, s); sk = M_('zombiehaut', (0.36, 0.55, 0.48), 0.6, sss=0.2, noise=((0.25, 0.43, 0.38), 3, (1, 1, 1)), bump=0.12); lz = cl('latz', (0.12, 0.17, 0.36)); hm = cl('hemd', (0.75, 0.42, 0.10)); ha = M_('zhaar', (0.17, 0.08, 0.16), 0.6); bk = black(); th = cl('tuch', (0.70, 0.10, 0.12))
    sdf_mesh('Kopf', lambda P: smin([ell(P, (0, 0, 1.32), (0.31, 0.28, 0.31)), ell(P, (0, -0.07, 1.14), (0.25, 0.22, 0.14)), ell(P, (0, -0.29, 1.27), (0.05, 0.05, 0.045)), ell(P, (-0.32, 0.02, 1.28), (0.06, 0.05, 0.08)), ell(P, (0.32, 0.02, 1.28), (0.06, 0.05, 0.08))], 0.03), (-0.5, -0.45, 0.9), (0.5, 0.45, 1.75), 0.018, sk, g)
    big_eyes(g, -0.215, 1.375, 0.13, 0.105, (0.75, 0.62, 0.10), sk, -0.42, (-0.1, -0.35), (1.15, 0.85))
    tube('Mund', [(-0.14, -0.262, 1.135), (0.0, -0.292, 1.115), (0.14, -0.262, 1.155)], 0.015, bk, g); [box('Zahn', (0.040, 0.02, 0.042), (x, -0.288, 1.137), white(), bevel=0.006, parent=g) for x in (-0.06, 0.05)]
    tube('Narbe', [(0.12, -0.245, 1.53), (0.19, -0.215, 1.50), (0.26, -0.155, 1.45)], 0.010, bk, g); [rod('Stich', (0.14 + 0.045 * i, -0.250 + 0.028 * i, 1.55 - 0.022 * i), (0.13 + 0.045 * i, -0.243 + 0.028 * i, 1.49 - 0.022 * i), 0.008, 0.008, bk, g, 8) for i in range(3)]
    sdf_mesh('Kopftuch', lambda P: np.maximum(ell(P, (0, 0.01, 1.335), (0.335, 0.305, 0.335)), 1.50 - P[..., 2] - 0.25 * P[..., 1]), (-0.45, -0.45, 1.3), (0.45, 0.45, 1.8), 0.018, th, g); ball('Tuchknoten', (0.055, 0.05, 0.05), (0.05, -0.23, 1.62), th, g); [ball('Tuchzipfel', (0.075, 0.025, 0.045), (0.05 + sd * 0.08, -0.24, 1.665), th, g, (0, -sd * 0.7, 0)) for sd in (-1, 1)]
    [tube('Straehne', [(sd * 0.27, -0.10, 1.50), (sd * 0.35, -0.12, 1.36), (sd * 0.33, -0.12, 1.18)], 0.045, ha, g) for sd in (-1, 1)]
    sdf_mesh('Hemd', lambda P: smin([ell(P, (0, 0, 0.86), (0.27, 0.20, 0.20)), ell(P, (0, 0, 0.66), (0.26, 0.2, 0.2))], 0.05), (-0.4, -0.4, 0.4), (0.4, 0.4, 1.15), 0.022, hm, g)
    sdf_mesh('Latzhose', lambda P: np.minimum(np.maximum(smin([ell(P, (0, 0, 0.60), (0.285, 0.225, 0.25)), cap(P, (-0.13, 0, 0.45), (-0.15, 0, 0.14), 0.125, 0.115), cap(P, (0.13, 0, 0.45), (0.15, 0, 0.14), 0.125, 0.115)], 0.03), P[..., 2] - 0.70), np.maximum(ell(P, (0, 0, 0.78), (0.285, 0.235, 0.30)), np.maximum(np.abs(P[..., 0]) - 0.15, np.maximum(P[..., 1] + 0.05, P[..., 2] - 0.95)))), (-0.45, -0.4, 0.0), (0.45, 0.4, 1.1), 0.02, lz, g)
    for sd in (-1, 1): tube('Traeger', [(sd * 0.12, -0.215, 0.90), (sd * 0.16, -0.13, 1.06), (sd * 0.16, 0.05, 1.06)], 0.03, lz, g); ball('Knopf', 0.026, (sd * 0.115, -0.232, 0.90), gold(), g); ball('Schuh', (0.12, 0.18, 0.085), (sd * 0.15, -0.07, 0.08), M_('schuh', (0.13, 0.06, 0.04), 0.4), g)
    sh, hd = V((0.27, 0, 0.93)), V((0.46, -0.32, 0.86)); el = V((0.50, -0.06, 0.74)); sh2, hd2 = V((-0.27, 0, 0.93)), V((0.30, -0.36, 0.62)); el2 = V((-0.18, -0.30, 0.66))
    for a, b, c in ((sh, el, hd), (sh2, el2, hd2)): rod('Aermel', a, b, 0.085, 0.085, hm, g); rod('Unterarm', b, c, 0.058, 0.05, sk, g); ball('Hand', (0.075, 0.07, 0.07), c, sk, g); ball('Ellbogen', 0.082, b, hm, g)
    d = (hd - hd2).normalized(); e = hd2 - d * 0.62; rod('Mopstiel', e, hd + d * 0.42, 0.022, 0.022, M_('mopstiel', (0.45, 0.23, 0.09), 0.5), g)
    for i in range(16): a = 2 * pi * i / 16; tube('Mopfranse', [tuple(e), (e.x + 0.10 * cos(a), e.y + 0.09 * sin(a), e.z - 0.02), (e.x + 0.20 * cos(a), e.y + 0.15 * sin(a), 0.03)], 0.026, cl('mop', (0.72, 0.68, 0.62)), g)
    return g

# ---------------------------------------------------------------- Herr Sonnenschein (Sonnenschein Resorts)
def sunny(loc, rot=(0, 0, 0), s=1.0, scared=False):
    g = root('Sonnenschein', loc, rot, s); sk = M_('sonne', (0.98, 0.62, 0.06), 0.45, sss=0.2, coat=0.3); ray = M_('strahl', (0.95, 0.36, 0.03), 0.5); sh = cl('polo', (0.90, 0.88, 0.84)); tu = cl('tuerkis', (0.05, 0.50, 0.52)); B = black()
    ball('Kopf', (0.40, 0.34, 0.40), (0, 0, 1.42), sk, g)
    for i in range(12): a = 2 * pi * i / 12; c = V((sin(a), 0, cos(a))); rod('Strahl', V((0, 0.03, 1.42)) + c * 0.36, V((0, 0.03, 1.42)) + c * (0.60 if i % 2 else 0.54), 0.085, 0.012, ray, g, 12)
    if scared:
        big_eyes(g, -0.27, 1.50, 0.14, 0.115, (0.10, 0.35, 0.55), None, 0, (0, 0.1)); ball('Mund', (0.10, 0.04, 0.12), (0, -0.32, 1.25), M_('mund', (0.16, 0.01, 0.04), 0.4), g)
    else:
        for sd in (-1, 1): ball('Brille', (0.135, 0.05, 0.095), (sd * 0.15, -0.315, 1.50), B, g); ball('Brillenglanz', (0.03, 0.01, 0.018), (sd * 0.15 - 0.04, -0.365, 1.535), spark(), g)
        rod('Steg', (-0.06, -0.345, 1.52), (0.06, -0.345, 1.52), 0.02, 0.02, B, g); ball('Grinsen', (0.17, 0.05, 0.065), (0, -0.315, 1.30), white(), g); tube('Zahnlinie', [(-0.15, -0.35, 1.30), (0, -0.372, 1.295), (0.15, -0.35, 1.30)], 0.006, B, g)
    sdf_mesh('Hemd', lambda P: smin([ell(P, (0, 0, 0.84), (0.27, 0.20, 0.24)), ell(P, (0, 0, 0.62), (0.25, 0.19, 0.18))], 0.05), (-0.4, -0.4, 0.35), (0.4, 0.4, 1.15), 0.022, sh, g)
    ball('Krawatte', (0.05, 0.03, 0.17), (0, -0.215, 0.82), ray, g); sdf_mesh('Hose', lambda P: smin([ell(P, (0, 0, 0.52), (0.255, 0.195, 0.12)), cap(P, (-0.12, 0, 0.45), (-0.14, 0, 0.16), 0.115, 0.10), cap(P, (0.12, 0, 0.45), (0.14, 0, 0.16), 0.115, 0.10)], 0.03), (-0.45, -0.4, 0.0), (0.45, 0.4, 0.8), 0.02, tu, g)
    for sd in (-1, 1): ball('Schuh', (0.10, 0.17, 0.07), (sd * 0.14, -0.06, 0.07), M_('schuh', (0.13, 0.06, 0.04), 0.4), g)
    arms = ((-1, (-0.52, -0.05, 1.05), (-0.56, -0.12, 1.36)), (1, (0.52, -0.05, 1.05), (0.56, -0.12, 1.36))) if scared else ((-1, (-0.42, -0.12, 0.76), (-0.20, -0.36, 0.84)), (1, (0.46, -0.08, 0.86), (0.60, -0.22, 1.10)))
    for sd, el, ha in arms: rod('Aermel', (sd * 0.22, 0, 0.96), el, 0.08, 0.075, sh, g); rod('Unterarm', el, ha, 0.05, 0.045, sk, g); ball('Hand', 0.07, ha, sk, g)
    if not scared: box('Klemmbrett', (0.28, 0.03, 0.36), (-0.12, -0.42, 0.90), M_('brett', (0.45, 0.23, 0.09), 0.5), (0.25, 0, 0.1), 0.01, g); box('Papier', (0.23, 0.01, 0.29), (-0.12, -0.443, 0.89), white(), (0.25, 0, 0.1), 0, g)
    return g

# ---------------------------------------------------------------- Menschen aus dem Hotel Sonnenschein
MENSCHEN = {  # Haut, Haar, Oberteil, Hose, Zubehoer
    'tourist':  ((0.86, 0.50, 0.34), (0.26, 0.12, 0.04), (0.92, 0.28, 0.05), (0.62, 0.50, 0.30), 'kamera'),
    'dame':     ((0.70, 0.40, 0.25), (0.06, 0.03, 0.03), (0.04, 0.48, 0.50), (0.04, 0.48, 0.50), 'sonnenhut'),
    'chef':     ((0.90, 0.60, 0.46), (0.40, 0.38, 0.36), (0.10, 0.14, 0.26), (0.08, 0.10, 0.18), 'krawatte'),
    'sportler': ((0.38, 0.19, 0.10), (0.02, 0.015, 0.015), (0.65, 0.80, 0.05), (0.10, 0.10, 0.14), 'stirnband')}
def mensch(art, loc=(0, 0, 0), rot=(0, 0, 0), s=1.0, angst=False):
    haut, haar, ober, hose, extra = MENSCHEN[art]; g = root('Mensch', loc, rot, s); B = black(); frau = art == 'dame'
    sk = M_('haut_' + art, haut, 0.5, sss=0.25); ha = M_('haar_' + art, haar, 0.6, noise=(tuple(c * 0.6 for c in haar), 7, (3, 3, 0.8)), bump=0.4); ob = cl('ober_' + art, ober); ho = cl('hose_' + art, hose)
    sdf_mesh('Kopf', lambda P: smin([ell(P, (0, 0, 1.36), (0.31, 0.29, 0.31)), ell(P, (0, -0.05, 1.20), (0.25, 0.23, 0.17)), ell(P, (0, -0.30, 1.32), (0.05, 0.06, 0.05)), ell(P, (-0.31, 0.02, 1.33), (0.05, 0.05, 0.08)), ell(P, (0.31, 0.02, 1.33), (0.05, 0.05, 0.08))], 0.03), (-0.5, -0.45, 0.9), (0.5, 0.45, 1.8), 0.018, sk, g)
    iris = (0.10, 0.28, 0.45) if art in ('tourist', 'chef') else (0.24, 0.10, 0.03)
    if angst:
        big_eyes(g, -0.225, 1.43, 0.13, 0.125, iris, None, 0, (0, 0.12)); ball('Mund', (0.10, 0.05, 0.13), (0, -0.265, 1.15), M_('mund', (0.16, 0.01, 0.04), 0.4), g); ball('Zunge', (0.06, 0.03, 0.04), (0, -0.30, 1.075), M_('zunge', (0.80, 0.18, 0.22), 0.35), g)
    else:
        big_eyes(g, -0.225, 1.41, 0.125, 0.092, iris, sk, -0.55, (0, -0.05)); tube('Laecheln', [(-0.12, -0.265, 1.165), (0, -0.30, 1.115), (0.12, -0.265, 1.165)], 0.015, B, g)
    for sd in (-1, 1):
        z = 1.62 if angst else 1.55; tube('Braue', [(sd * 0.06, -0.29, z + (0.05 if angst else 0)), (sd * 0.13, -0.285, z + 0.03), (sd * 0.21, -0.24, z - (0.03 if angst else 0.01))], 0.019, ha, g); ball('Wange', (0.05, 0.02, 0.033), (sd * 0.21, -0.215, 1.23), M_('wange', (0.95, 0.42, 0.50), 0.7), g, (0, 0, sd * 0.7))
    sdf_mesh('Haar', lambda P: np.maximum(ell(P, (0, 0.02, 1.385), (0.345, 0.325, 0.335)), np.minimum(1.56 - P[..., 2] - 0.35 * P[..., 1], 0.25 - P[..., 1] * 1.0) if not frau else np.minimum(1.55 - P[..., 2], 0.16 - P[..., 1])), (-0.5, -0.45, 0.9), (0.5, 0.5, 1.85), 0.018, ha, g)
    if frau: [sdf_mesh('Zopf', lambda P, q=sd: cap(P, (q * 0.30, 0.04, 1.40), (q * 0.36, -0.04, 0.98), 0.12, 0.075), (-0.6, -0.3, 0.8), (0.6, 0.3, 1.6), 0.022, ha, g) for sd in (-1, 1)]
    if angst:  # Haare stehen zu Berge
        for i in range(9): a = -1.25 + 2.5 * i / 8; rod('Straehne', (0.27 * sin(a), 0, 1.40 + 0.27 * cos(a)), (0.47 * sin(a), 0, 1.40 + (0.52 + 0.05 * (i % 2)) * cos(a)), 0.065, 0.008, ha, g, 10)
    if frau: sdf_mesh('Kleid', lambda P: smin([ell(P, (0, 0, 0.86), (0.24, 0.18, 0.20)), cap(P, (0, 0, 0.72), (0, 0, 0.34), 0.18, 0.31)], 0.06), (-0.5, -0.45, 0.02), (0.5, 0.45, 1.15), 0.022, ob, g)
    else:
        sdf_mesh('Hemd', lambda P: smin([ell(P, (0, 0, 0.84), (0.27, 0.20, 0.23)), ell(P, (0, 0, 0.62), (0.25, 0.19, 0.16))], 0.05), (-0.4, -0.4, 0.35), (0.4, 0.4, 1.15), 0.022, ob, g)
        sdf_mesh('Hose', lambda P: smin([ell(P, (0, 0, 0.52), (0.255, 0.195, 0.12)), cap(P, (-0.12, 0, 0.45), (-0.14, 0, 0.16), 0.115, 0.10), cap(P, (0.12, 0, 0.45), (0.14, 0, 0.16), 0.115, 0.10)], 0.03), (-0.45, -0.4, 0.0), (0.45, 0.4, 0.8), 0.02, ho, g)
    for sd in (-1, 1): frau and rod('Bein', (sd * 0.11, 0, 0.12), (sd * 0.11, 0, 0.40), 0.05, 0.06, sk, g); ball('Schuh', (0.10, 0.17, 0.07), (sd * 0.14, -0.06, 0.07), M_('schuh_' + art, {'tourist': (0.13, 0.06, 0.04), 'dame': (0.88, 0.30, 0.10), 'chef': (0.02, 0.02, 0.02), 'sportler': (0.85, 0.85, 0.82)}[art], 0.4), g)
    arme = ((-1, (-0.52, -0.06, 1.02), (-0.50, -0.14, 1.36)), (1, (0.52, -0.06, 1.02), (0.50, -0.14, 1.36))) if angst else ((-1, (-0.40, -0.05, 0.74), (-0.36, -0.20, 0.55)), (1, (0.44, -0.08, 0.82), (0.55, -0.22, 1.08)))
    kurz = art in ('tourist', 'sportler', 'dame')
    for sd, el, hd in arme: rod('Aermel', (sd * 0.22, 0, 0.98), (V((sd * 0.22, 0, 0.98)) + (V(el) - V((sd * 0.22, 0, 0.98))) * (0.65 if kurz else 1)), 0.082, 0.085, ob, g); rod('Oberarm', (sd * 0.22, 0, 0.98), el, 0.055, 0.052, sk if kurz else ob, g); ball('Ellbogen', 0.053, el, sk if kurz else ob, g); rod('Unterarm', el, hd, 0.052, 0.045, sk if kurz else ob, g); ball('Hand', 0.066, hd, sk, g)
    if extra == 'kamera':
        rod('Kappe', (0, 0.02, 1.55), (0, 0.03, 1.70), 0.32, 0.20, cl('kappe', (0.04, 0.45, 0.70)), g); ball('Kappenkuppel', (0.32, 0.30, 0.17), (0, 0.02, 1.58), cl('kappe', (0.04, 0.45, 0.70)), g); ball('Schirm', (0.24, 0.20, 0.025), (0, -0.33, 1.575), cl('kappe', (0.04, 0.45, 0.70)), g, (0.15, 0, 0))
        [tube('Gurt', [(sd * 0.14, -0.10, 1.05), (sd * 0.13, -0.21, 0.90), (sd * 0.07, -0.24, 0.76)], 0.016, B, g) for sd in (-1, 1)]; box('Kamera', (0.24, 0.12, 0.16), (0, -0.27, 0.72), B, bevel=0.03, parent=g); rod('Objektiv', (0, -0.33, 0.72), (0, -0.40, 0.72), 0.055, 0.06, M_('stahl', (0.42, 0.46, 0.56), 0.3, 0.9), g)
    if extra == 'sonnenhut' and not angst: h = M_('stroh', (0.85, 0.60, 0.25), 0.8); lathe('Hutkrempe', [(0.24, 0.05), (0.48, -0.02), (0.60, 0.0), (0.60, 0.02), (0.44, 0.02), (0.26, 0.10)], h, (0, 0, 1.58), 40, g); ball('Hutkuppel', (0.29, 0.28, 0.20), (0, 0, 1.66), h, g); torus('Hutband', 0.285, 0.026, (0, 0, 1.655), cl('band', (0.90, 0.20, 0.10)), parent=g)
    if extra == 'krawatte': shape_tie = cl('schlips', (0.75, 0.08, 0.08)); ball('Hemdbrust', (0.10, 0.05, 0.17), (0, -0.175, 0.92), white(), g); ball('Schlips', (0.042, 0.03, 0.17), (0, -0.222, 0.84), shape_tie, g); ball('Knoten', (0.05, 0.035, 0.035), (0, -0.215, 1.01), shape_tie, g); [torus('Brille', 0.105, 0.012, (sd * 0.125, -0.325, 1.41), B, (pi / 2, 0, 0), g) for sd in (-1, 1)]
    if extra == 'stirnband': torus('Stirnband', 0.315, 0.035, (0, 0.01, 1.555), cl('stirn', (0.90, 0.25, 0.05)), parent=g).scale = (1, 0.95, 1.5); torus('Handtuch', 0.17, 0.055, (0, 0.0, 1.05), cl('mop', (0.72, 0.68, 0.62)), parent=g)
    return g

# ---------------------------------------------------------------- Langfinger, der Dieb
def dieb(loc=(0, 0, 0), rot=(0, 0, 0), s=1.0):
    g = root('Dieb', loc, rot, s); sk = M_('koboldhaut', (0.42, 0.52, 0.12), 0.5, sss=0.25); B = black(); st = cl('streif1', (0.72, 0.68, 0.62)); sw = cl('streif2', (0.05, 0.05, 0.08)); sack = cl('sack', (0.42, 0.26, 0.12))
    ohr = lambda P, q: cap(P, (q * 0.26, 0, 1.16), (q * 0.66, 0.05, 1.32), 0.10, 0.015)
    sdf_mesh('Kopf', lambda P: smin([ell(P, (0, 0, 1.12), (0.33, 0.29, 0.27)), ell(P, (0, -0.08, 0.98), (0.24, 0.20, 0.12)), cap(P, (0, -0.28, 1.08), (0.02, -0.46, 1.02), 0.075, 0.05), ohr(P, -1), ohr(P, 1)], 0.035), (-0.75, -0.6, 0.7), (0.75, 0.45, 1.6), 0.02, sk, g)
    sdf_mesh('Maske', lambda P: np.maximum(ell(P, (0, 0, 1.12), (0.345, 0.305, 0.285)), np.abs(P[..., 2] - 1.17) - 0.085), (-0.45, -0.45, 0.95), (0.45, 0.45, 1.4), 0.016, sw, g); big_eyes(g, -0.235, 1.175, 0.12, 0.085, (0.85, 0.55, 0.02), None, 0, (0.45, 0.05)); [tube('Maskenzipfel', [(0.05, 0.30, 1.17), (0.12, 0.40, 1.17 + 0.05 * sd), (0.20, 0.46, 1.10 + 0.08 * sd)], 0.03, sw, g) for sd in (-1, 1)]
    ball('Muetze', (0.29, 0.27, 0.17), (0, 0.03, 1.34), sw, g); torus('Muetzenbund', 0.275, 0.035, (0, 0.02, 1.32), sw, parent=g); tube('Grinsen', [(-0.17, -0.235, 0.985), (0, -0.29, 0.915), (0.19, -0.225, 1.0)], 0.017, B, g); [box('Zahn', (0.04, 0.02, 0.05), (x, -0.275, 0.925), white(), bevel=0.006, parent=g) for x in (-0.05, 0.08)]
    for i in range(6): z = 0.36 + 0.095 * i; r = (0.24, 0.27, 0.275, 0.255, 0.22, 0.17)[i]; rod('Ringel', (0, 0, z), (0, 0, z + 0.096), r, (0.27, 0.275, 0.255, 0.22, 0.17, 0.12)[i], sw if i % 2 else st, g, 32)
    for sd, kn, fu in ((-1, (-0.22, -0.16, 0.27), (-0.30, 0.06, 0.07)), (1, (0.20, -0.24, 0.30), (0.34, -0.26, 0.10))): rod('Bein', (sd * 0.12, 0, 0.42), kn, 0.10, 0.075, sw, g); ball('Knie', 0.075, kn, sw, g); rod('Wade', kn, fu, 0.072, 0.055, sw, g); ball('Schuh', (0.10, 0.17, 0.065), (fu[0], fu[1] - 0.06, fu[2]), M_('schuh', (0.13, 0.06, 0.04), 0.4), g)
    sdf_mesh('Sack', lambda P: smin([ell(P, (-0.34, 0.24, 0.92), (0.34, 0.28, 0.36)), cap(P, (-0.28, 0.10, 1.16), (-0.18, -0.10, 1.10), 0.10, 0.055)], 0.08), (-0.8, -0.3, 0.4), (0.2, 0.65, 1.5), 0.025, sack, g); [rod('Beute', (-0.40 + 0.14 * i, 0.20, 1.18), (-0.42 + 0.16 * i, 0.20, 1.44 - 0.05 * i), 0.035, 0.05, gold(), g) for i in range(2)]; ball('Flicken', (0.10, 0.03, 0.10), (-0.42, -0.02, 0.84), cl('flicken', (0.55, 0.12, 0.10)), g)
    for a, b, c in (((-0.18, 0, 0.86), (-0.38, -0.20, 0.86), (-0.20, -0.16, 1.08)), ((0.18, 0, 0.86), (0.42, -0.16, 0.80), (0.56, -0.30, 1.00))): rod('Aermel', a, b, 0.065, 0.06, st, g); ball('Ellbogen', 0.06, b, st, g); rod('Unterarm', b, c, 0.055, 0.045, sw, g); ball('Hand', 0.065, c, sk, g)
    return g

def bucket(x, y, z):
    lathe('Eimer', [(0, 0), (0.11, 0), (0.15, 0.25), (0.165, 0.26), (0.14, 0.26), (0.13, 0.18), (0, 0.18)], M_('eimer', (0.30, 0.33, 0.42), 0.35, 0.8), (x, y, z), 28); tube('Henkel', [(x - 0.15, y, z + 0.25), (x, y - 0.10, z + 0.12), (x + 0.15, y, z + 0.25)], 0.010, black()); [ball('Schaum', R_, (x + dx, y + dy, z + 0.22), white()) for dx, dy, R_ in ((-0.05, 0, 0.06), (0.05, -0.02, 0.05), (0, 0.05, 0.055), (0.02, -0.06, 0.04))]

GEIST, GRUEN, BLAU, LILA, GELB, ROSA = (0.66, 0.80, 0.95), (0.42, 0.86, 0.55), (0.45, 0.58, 0.98), (0.72, 0.52, 0.95), (0.98, 0.80, 0.45), (0.98, 0.62, 0.72)
def populate(ROOMS):
    Z = {k: v[2] for k, v in ROOMS.items()}; z = Z['empfang']
    skeleton((-0.45, 0.22, z - 0.02), (0, 0, -0.18), 1.04); ghost((-1.55, -0.62, z + 0.04), (0, 0, 0.75), 0.98, GEIST, 'froh', 'vorn', case=None); g = root('Gepaeck', (-1.92, -0.72, z)); suitcase(g, 0, 0, 0, (0.38, 0.13, 0.05), 1.1)
    witch((2.30, 0.12, z), (0, 0, 0.12), 0.98)
    # Schlange auf der Treppe
    ghost((-2.72, -1.42, 0.58), (0, 0, -0.30), 0.98, LILA, 'froh', 'winken', 'zylinder', (0.10, 0.24, 0.22)); ghost((-2.12, -2.35, 0.10), (0, 0, 0.30), 0.98, ROSA, 'staunen', 'runter', 'schleife', (0.42, 0.10, 0.30)); ghost((-3.05, -2.95, 0.08), (0, 0, -0.35), 0.86, GRUEN, 'froh', 'hoch')
    # Zimmer
    z = Z['gruft1']; ghost((-1.86, 0.06, z + 0.74), (0.34, -1.40, 0), 0.80, GEIST, 'schlaf', 'runter', 'schlaf')
    z = Z['gruft2']; zombie((0.95, -0.28, z), (0, 0, 0.25), 0.98); bucket(0.36, -0.55, z); ghost((1.80, 0.02, z + 0.64), (0.34, 1.40, 0), 0.80, GRUEN, 'genuss', 'runter')
    z = Z['mondschein']; ghost((-1.32, -0.12, z + 0.74), (0, 0.10, 0.12), 0.86, BLAU, 'staunen', 'hoch')
    z = Z['spinnweben']; ghost((2.36, -0.06, z + 0.52), (0.12, 0.42, 0), 0.82, LILA, 'froh', 'hoch')
    z = Z['koenigsgruft']; ghost((-1.60, 0.08, z + 0.52), (0.05, -0.30, 0), 0.92, GELB, 'genuss', 'winken', 'krone')
    z = Z['turm']; ghost((2.52, -0.05, z + 0.60), (0, -0.12, 0.1), 0.82, ROSA, 'froh', 'vorn', 'schlaf')
    z = Z['bibliothek']; ghost((-2.10, -0.10, z + 0.72), (0.10, -0.25, 0), 0.84, GRUEN, 'staunen', 'vorn')
    z = Z['nebelbad']; ghost((2.10, -0.04, z + 0.62), (0, -0.10, 0.10), 0.86, LILA, 'genuss', 'hoch'); z = Z['turm']
    g = root('Lesebuch', (2.54, -0.52, z + 1.10), (0.5, 0, 0.1)); [box('Buch', (0.20, 0.03, 0.26), (sd * 0.10, 0, 0), M_('buchrot', (0.45, 0.06, 0.08), 0.6), (0, 0, sd * 0.28), 0.01, g) for sd in (-1, 1)]
    ghost((-0.62, -0.50, 13.50), (0, 0, -0.45), 0.84, BLAU, 'froh', 'hoch', 'zylinder')
