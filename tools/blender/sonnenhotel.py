"""Hotel Sonnenschein, das Menschenhotel gegenueber: gleicher Zuschnitt wie Nachtruh, aber hell und modern.

  python nachtruh.py final tag.png  --no-chars --hotel tag     bei Sonnenschein, fest in Menschenhand
  python nachtruh.py final nacht.png --no-chars --hotel nacht  jedes Zimmer von den Geistern uebernommen
Beide Bilder haben dieselbe Geometrie; das Spiel blendet Zimmer fuer Zimmer von Tag zu Nacht.
"""
from kit import *

def bauen(H, NACHT):
    box, many, shape, arch, web, cloth, slime, tint, glow, light, candle, pumpkin, skull_deco, curtain, blanket, plant, bottle, gold, wax, ROOMS, FRONT, BACK = (H[k] for k in 'box many shape arch web cloth slime tint glow light candle pumpkin skull_deco curtain blanket plant bottle gold wax ROOMS FRONT BACK'.split()); R = random.uniform
    w = lambda tag, nacht: nacht if NACHT else tag
    def fa(name, tag, nacht, rough=0.5, **k): return mat('s_' + name, w(tag, nacht), rough, **k)
    weiss = fa('weiss', (0.74, 0.70, 0.62), (0.30, 0.24, 0.42), 0.6); orange = fa('orange', (0.88, 0.30, 0.03), (0.40, 0.10, 0.45), 0.45); tuerkis = fa('tuerkis', (0.04, 0.50, 0.50), (0.10, 0.30, 0.22), 0.45)
    holz = tint('s_holz', w((0.60, 0.36, 0.17), (0.20, 0.10, 0.09)), scale=5, stretch=(0.8, 5, 5), rough=0.45, amt=0.12); chrom = mat('s_chrom', w((0.7, 0.7, 0.72), (0.12, 0.11, 0.15)), 0.25, 0.9); glas = fa('glas', (0.45, 0.72, 0.80), (0.12, 0.30, 0.25), 0.1, coat=1)
    lein = cloth('s_lein', w((0.80, 0.78, 0.74), (0.34, 0.28, 0.46))); dunkel = mat('dunkel', (0.01, 0.008, 0.015), 0.9)
    def zimmer(name, wand, boden, akzent):
        x0, x1, z, h = ROOMS[name]; b = x1 - x0; xc = (x0 + x1) / 2; wand = wand if NACHT else tuple(c ** 1.9 for c in wand); wm = tint('sw_' + name, wand, scale=1.4, dark=w(0.94, 0.55), bump=0.1, amt=0)
        box('Rueckwand', (b + 0.1, 0.12, h + 0.1), (xc, BACK + 0.06, z + h / 2), wm, bevel=0)
        for x in (x0 - 0.02, x1 + 0.02): box('Seitenwand', (0.04, 2, h + 0.04), (x, 0, z + h / 2), wm, bevel=0)
        n = round(b / 0.42); many('Fliesen', [((b / n - 0.012, 2.04, 0.05), (x0 + b * (i + 0.5) / n, 0, z - 0.025), 0) for i in range(n)], tint('sb_' + name, boden, dark=0.8, scale=4, stretch=(4, 0.7, 4), rough=0.3, amt=0.08), 0.006)
        box('Decke', (b, 2, 0.05), (xc, 0, z + h + 0.02), weiss, bevel=0); box('Leiste', (b, 0.05, 0.10), (xc, BACK - 0.02, z + 0.05), weiss, bevel=0.01); box('Wandstreifen', (b, 0.03, 0.16), (xc, BACK - 0.01, z + 1.02), fa('ak_' + name, akzent, tuple(c * 0.35 for c in akzent)), bevel=0.01)
        # Deckenleuchte
        k = w((1, 0.90, 0.72), (0.35, 1, 0.45) if name in ('gruft2', 'mondschein', 'bar') else (1, 0.45, 0.15) if name in ('empfang', 'gruft1', 'koenigsgruft') else (0.62, 0.35, 1))
        for x in (x0 + b * 0.3, x0 + b * 0.72): rod('Leuchte', (x, -0.2, z + h - 0.10), (x, -0.2, z + h), 0.17, 0.17, glow('leuchte%.2f' % k[0], k, w(1.0, 0.8))); light((x, -0.75, z + h - 0.35), w(15, 20), k, 0.22)
        if NACHT:
            web(x0 + 0.02, z + h - 0.02, 0.85, -pi / 2, 0, n=6); web(x1 - 0.02, z + h - 0.02, 0.6, pi, pi * 1.5)
            s = slime('gruen', (0.20, 0.85, 0.12), 0.8)
            for i in range(5): x = x0 + b * R(0.1, 0.9); l = R(0.12, 0.42); tube('Schleimfaden', [(x, BACK - 0.05, z + h), (x, BACK - 0.08, z + h - l * 0.6), (x, BACK - 0.08, z + h - l)], 0.03, s); ball('Tropfen', (0.045, 0.045, 0.06), (x, BACK - 0.08, z + h - l), s)
            candle(x0 + 0.18, -0.72, z, 0.22, 0.04, 6); candle(x0 + 0.29, -0.66, z, 0.13, 0.035, 0)
        return x0, x1, z, h
    def tuer(x, z, m=None):
        box('Rahmen', (0.86, 0.10, 1.62), (x, BACK - 0.04, z + 0.81), weiss); box('Tuerblatt', (0.72, 0.06, 1.54), (x, BACK - 0.09, z + 0.77), m or holz); ball('Knauf', 0.045, (x + 0.27, BACK - 0.15, z + 0.76), chrom)
        if NACHT: skull_deco(x, BACK - 0.14, z + 1.18, 0.14)
        else: shape('Sonne', [((0.15 if i % 2 else 0.10) * cos(pi * i / 8), (0.15 if i % 2 else 0.10) * sin(pi * i / 8)) for i in range(16)], 0.02, (x, BACK - 0.14, z + 1.2), orange, bevel=0.004)
    def fenster(x, z, b, h):
        shape('Scheibe', [(-b / 2, 0), (b / 2, 0), (b / 2, h), (-b / 2, h)], 0.02, (x, BACK - 0.04, z), glow('sfenster', w((0.40, 0.76, 1.0), (0.30, 0.16, 0.62)), w(0.95, 0.6)), bevel=0)
        many('Fensterrahmen', [((b + 0.12, 0.08, 0.07), (x, BACK - 0.07, z + k), 0) for k in (0, h)] + [((0.07, 0.08, h), (x + s * b / 2, BACK - 0.07, z + h / 2), 0) for s in (-1, 0, 1)], weiss, 0.01)
        if NACHT: many('Bretter', [((b + 0.3, 0.05, 0.14), (x, BACK - 0.14, z + h * k), a) for k, a in ((0.3, 0.2), (0.7, -0.16))], holz, 0.012)
    def bett(x, z, b, farbe, kissen=2):
        box('Bettkasten', (b, 1.2, 0.26), (x, 0.24, z + 0.24), holz, bevel=0.03); box('Kopfteil', (b + 0.1, 0.10, 0.95), (x, 0.88, z + 0.62), fa('kopf%.2f' % farbe[0], farbe, tuple(c * 0.35 for c in farbe)), bevel=0.05); blanket((x, 0.2, z + 0.44), (b - 0.06, 1.14, 0.24), lein); blanket((x, 0.0, z + 0.52), (b - 0.02, 0.86, 0.20), cloth('sd%.2f' % farbe[0], w(farbe, tuple(c * 0.4 for c in farbe))))
        for i in range(kissen): ball('Kissen', (0.28, 0.15, 0.16), (x + (i - (kissen - 1) / 2) * 0.64, 0.62, z + 0.70), lein, rot=(0.5, 0, 0))
    def bild(x, z, b=0.62, h=0.44, c=(0.95, 0.62, 0.10)):
        box('Bildrahmen', (b + 0.08, 0.04, h + 0.08), (x, BACK - 0.04, z), weiss, (0, w(0, R(-0.3, 0.3)), 0)); box('Bild', (b, 0.02, h), (x, BACK - 0.07, z), fa('bild%.2f' % c[2], c, (0.20, 0.05, 0.10)), (0, 0, 0), bevel=0); ball('Bildsonne', (0.11, 0.02, 0.11), (x, BACK - 0.085, z), w(orange, gold()))
    def palme(x, y, z, s=1.0): plant(x, y, z, s, w((0.05, 0.26, 0.05), (0.10, 0.07, 0.10)))

    # ---- Empfang
    x0, x1, z, h = zimmer('empfang', (0.86, 0.74, 0.56) if not NACHT else (0.30, 0.13, 0.16), w((0.62, 0.52, 0.40), (0.18, 0.10, 0.12)), (0.88, 0.30, 0.03)); tuer(-2.75, z, glas)
    shape('GrosseSonne', [((0.52 if i % 2 else 0.36) * cos(pi * i / 12), (0.52 if i % 2 else 0.36) * sin(pi * i / 12)) for i in range(24)], 0.05, (-0.75, BACK - 0.09, z + 1.72), w(orange, tuerkis), bevel=0.01); ball('Sonnengesicht', (0.30, 0.05, 0.30), (-0.75, BACK - 0.12, z + 1.72), fa('sonnig', (0.98, 0.62, 0.06), (0.30, 0.85, 0.20), 0.4))
    for s in (-1, 1): ball('Sonnenauge', (0.035, 0.02, 0.06), (-0.75 + s * 0.11, BACK - 0.18, z + 1.78), dunkel)
    tube('Sonnenmund', [(-0.90, BACK - 0.175, z + w(1.66, 1.58)), (-0.75, BACK - 0.185, z + w(1.58, 1.68)), (-0.60, BACK - 0.175, z + w(1.66, 1.58))], 0.018, dunkel)
    box('Theke', (1.75, 0.50, 0.86), (-0.75, -0.12, z + 0.43), weiss, bevel=0.06); box('Thekenplatte', (1.9, 0.62, 0.07), (-0.75, -0.14, z + 0.90), holz, bevel=0.03); box('Thekenband', (1.76, 0.02, 0.16), (-0.75, -0.38, z + 0.40), orange, bevel=0.005); box('Bildschirm', (0.42, 0.04, 0.28), (-0.35, -0.1, z + 1.12), dunkel, (0, 0, 0.2)); palme(0.30, 0.45, z, 1.35); palme(-3.1, 0.35, z, 1.1)
    box('Sofa', (0.95, 0.5, 0.26), (-2.0, 0.50, z + 0.20), tuerkis, bevel=0.08); box('Sofalehne', (0.95, 0.16, 0.42), (-2.0, 0.76, z + 0.44), tuerkis, bevel=0.07)
    # ---- Saftbar
    x0, x1, z, h = zimmer('bar', w((0.60, 0.80, 0.52), (0.10, 0.22, 0.20)), w((0.75, 0.70, 0.60), (0.16, 0.12, 0.14)), (0.90, 0.16, 0.28)); box('Theke', (1.9, 0.46, 0.84), (2.35, -0.25, z + 0.42), fa('beere', (0.86, 0.20, 0.30), (0.25, 0.06, 0.25)), bevel=0.06); box('Thekenplatte', (2.05, 0.58, 0.07), (2.35, -0.27, z + 0.88), weiss, bevel=0.03)
    for i, c in enumerate(((0.95, 0.45, 0.03), (0.85, 0.08, 0.15), (0.35, 0.70, 0.06), (0.95, 0.72, 0.08))):
        x = 1.65 + 0.36 * i; lathe('Glas', [(0, 0), (0.055, 0), (0.085, 0.26), (0.075, 0.26), (0, 0.24)], slime('saft%d' % i, w(c, (0.10, 0.85, 0.40)), w(0.15, 0.7)), (x, -0.30, z + 0.915), 24); rod('Halm', (x, -0.30, z + 1.1), (x + 0.06, -0.34, z + 1.30), 0.012, 0.012, w(orange, dunkel), seg=8)
    for zz in (1.35, 1.80): box('Regal', (1.7, 0.26, 0.05), (2.5, BACK - 0.16, z + zz), weiss)
    for i in range(9): c = ((0.95, 0.40, 0.02), (0.75, 0.05, 0.05), (0.40, 0.65, 0.06))[i % 3]; ball('Obst', 0.085, (1.80 + 0.17 * i, BACK - 0.18, z + 1.455), fa('obst%d' % (i % 3), c, (0.35, 0.15, 0.02), 0.35)); bottle(1.80 + 0.17 * i, BACK - 0.18, z + 1.825, 1.0, w(c, (0.06, 0.42, 0.12)), w(0.05, 0.5))
    tuer(1.22, z); [(lathe('Hocker', [(0, 0.44), (0.16, 0.44), (0.18, 0.50), (0, 0.53)], orange, (x, -0.80, z), 24), rod('Stange', (x, -0.8, z), (x, -0.8, z + 0.45), 0.03, 0.03, chrom)) for x in (1.95, 2.75)]
    # ---- Doppelzimmer
    x0, x1, z, h = zimmer('gruft1', w((0.52, 0.76, 0.78), (0.16, 0.12, 0.28)), w((0.66, 0.46, 0.26), (0.16, 0.09, 0.10)), (0.04, 0.50, 0.50)); bett(-2.35, z, 1.45, (0.90, 0.42, 0.05)); tuer(-0.75, z); bild(-2.35, z + 1.72); box('Nachttisch', (0.34, 0.34, 0.42), (-1.38, 0.62, z + 0.21), weiss); lathe('Lampenschirm', [(0.17, 0), (0.10, 0.22)], glow('schirm', w((1, 0.85, 0.55), (0.45, 1, 0.3)), 0.9), (-1.38, 0.62, z + 0.62), 24); rod('Lampenfuss', (-1.38, 0.62, z + 0.42), (-1.38, 0.62, z + 0.64), 0.03, 0.03, chrom); box('Rollkoffer', (0.36, 0.22, 0.50), (-3.15, -0.35, z + 0.28), orange, bevel=0.05)
    # ---- Yogaraum
    x0, x1, z, h = zimmer('gruft2', w((0.88, 0.80, 0.86), (0.12, 0.22, 0.14)), w((0.70, 0.50, 0.30), (0.14, 0.10, 0.09)), (0.55, 0.25, 0.60)); tuer(0.42, z); fenster(2.15, z + 0.85, 1.5, 1.05)
    for x, c in ((1.45, (0.60, 0.20, 0.60)), (2.65, (0.05, 0.55, 0.50))): box('Matte', (0.85, 0.5, 0.04), (x, -0.35, z + 0.02), fa('matte%.2f' % x, c, tuple(q * 0.4 for q in c)), bevel=0.015)
    ball('Gymnastikball', 0.36, (3.0, 0.45, z + 0.36), w(orange, tuerkis)); [box('Klotz', (0.24, 0.16, 0.12), (1.15, 0.6, z + 0.06 + 0.125 * i), tuerkis, (0, 0, R(-0.2, 0.2))) for i in range(3)]; palme(1.05 + 0.32, 0.72, z, 0.0001)
    # ---- Wellness
    x0, x1, z, h = zimmer('mondschein', w((0.60, 0.82, 0.88), (0.10, 0.16, 0.24)), w((0.80, 0.82, 0.80), (0.14, 0.15, 0.20)), (0.10, 0.45, 0.85)); fenster(-2.6, z + 1.12, 0.95, 0.85); tuer(-0.05, z)
    lathe('Wanne', [(0, 0), (1.02, 0), (1.10, 0.10), (1.10, 0.62), (0.94, 0.62), (0.92, 0.45), (0, 0.45)], weiss, (-1.72, 0.05, z), 48).scale = (1, 0.72, 1); lathe('Wasser', [(0, 0.54), (0.93, 0.54)], slime('pool', w((0.10, 0.62, 0.85), (0.20, 0.85, 0.12)), w(0.2, 0.7)), (-1.72, 0.05, z), 40).scale = (1, 0.72, 1)
    for i in range(14): a = 2.4 * i; ball('Schaum', R(0.06, 0.13), (-1.72 + 0.17 * i ** 0.5 * 1.1 * cos(a), 0.05 + 0.12 * i ** 0.5 * sin(a), z + 0.58), w(weiss, slime('blase', (0.3, 1, 0.2), 0.8)))
    ball('Ente', (0.12, 0.10, 0.09), (-1.25, -0.25, z + 0.66), fa('ente', (0.95, 0.68, 0.03), (0.85, 0.30, 0.02))); ball('Entenkopf', 0.07, (-1.18, -0.28, z + 0.78), fa('ente', (0.95, 0.68, 0.03), (0.85, 0.30, 0.02))); [box('Handtuch', (0.42, 0.3, 0.09), (-3.12, -0.35, z + 0.05 + 0.095 * i), (orange, lein, tuerkis)[i % 3], bevel=0.035) for i in range(5)]
    # ---- Buero
    x0, x1, z, h = zimmer('spinnweben', w((0.82, 0.80, 0.74), (0.26, 0.09, 0.16)), w((0.48, 0.50, 0.55), (0.12, 0.10, 0.13)), (0.20, 0.30, 0.55)); tuer(1.22, z); box('Schreibtisch', (1.35, 0.55, 0.06), (2.55, 0.05, z + 0.68), holz); [box('Bein', (0.06, 0.5, 0.66), (2.55 + s * 0.6, 0.05, z + 0.33), chrom) for s in (-1, 1)]; box('Laptop', (0.42, 0.28, 0.03), (2.5, -0.02, z + 0.73), chrom); box('Laptopschirm', (0.42, 0.03, 0.30), (2.5, 0.14, z + 0.88), glow('laptop', w((0.35, 0.65, 1), (0.3, 1, 0.3)), 0.8), (-0.2, 0, 0)); [box('Akten', (0.28, 0.2, 0.05), (3.0, 0.05, z + 0.735 + 0.055 * i), (weiss, orange, lein)[i % 3], (0, 0, R(-0.3, 0.3))) for i in range(6)]
    box('Tafel', (1.15, 0.05, 0.75), (2.45, BACK - 0.05, z + 1.62), weiss); many('Balken', [((0.14, 0.02, 0.12 + 0.11 * i), (2.08 + 0.22 * i, BACK - 0.085, z + 1.36 + 0.055 * i), 0) for i in range(4)], orange, 0.004)
    # ---- Suite
    x0, x1, z, h = zimmer('koenigsgruft', w((0.90, 0.78, 0.66), (0.28, 0.10, 0.12)), w((0.58, 0.36, 0.20), (0.17, 0.09, 0.08)), (0.80, 0.55, 0.10)); bett(-1.75, z, 1.9, (0.75, 0.10, 0.22)); tuer(0.28, z); fenster(-3.0, z + 1.0, 0.55, 1.05); bild(-1.75, z + 1.78, 1.1, 0.5, (0.20, 0.60, 0.80)); lathe('Eiskuebel', [(0, 0), (0.12, 0), (0.17, 0.24), (0.14, 0.24), (0, 0.2)], chrom, (-0.42, 0.15, z + 0.55), 24); rod('Tischbein', (-0.42, 0.15, z), (-0.42, 0.15, z + 0.52), 0.03, 0.03, chrom); rod('Tisch', (-0.42, 0.15, z + 0.50), (-0.42, 0.15, z + 0.55), 0.26, 0.26, holz); bottle(-0.42, 0.15, z + 0.66, 1.4, (0.06, 0.30, 0.10)); box('Teppich', (2.4, 0.5, 0.02), (-1.75, -0.66, z + 0.012), lein, bevel=0.01)
    # ---- Kinderzimmer
    x0, x1, z, h = zimmer('turm', w((0.98, 0.84, 0.52), (0.14, 0.16, 0.26)), w((0.55, 0.70, 0.50), (0.12, 0.10, 0.12)), (0.25, 0.60, 0.25)); tuer(1.62, z)
    for zz in (0.30, 1.25): box('Etagenbett', (1.35, 0.85, 0.10), (2.72, 0.35, z + zz), holz); blanket((2.72, 0.33, z + zz + 0.12), (1.25, 0.8, 0.18), cloth('kind%.1f' % zz, w((0.90, 0.30, 0.10) if zz < 1 else (0.10, 0.50, 0.80), (0.25, 0.12, 0.35)))); ball('Kissen', (0.18, 0.2, 0.09), (2.24, 0.3, z + zz + 0.25), lein)
    many('Etagenpfosten', [((0.08, 0.08, 1.75), (2.72 + s * 0.70, 0.35 + y, z + 0.88), 0) for s in (-1, 1) for y in (-0.42, 0.42)] + [((0.30, 0.05, 0.05), (2.25, -0.10, z + 0.55 + 0.2 * i), 0) for i in range(4)], holz, 0.015)
    tb = fa('teddy', (0.45, 0.22, 0.08), (0.20, 0.10, 0.22), 0.9); ball('Teddy', (0.17, 0.14, 0.19), (1.72, -0.62, z + 0.19), tb); ball('Teddykopf', 0.145, (1.72, -0.64, z + 0.47), tb); [ball('Teddyohr', 0.05, (1.72 + s * 0.11, -0.62, z + 0.59), tb) for s in (-1, 1)]; [ball('Teddyauge', 0.02, (1.72 + s * 0.05, -0.78, z + 0.50), w(dunkel, glow('rotauge', (1, 0.1, 0.05), 1.4))) for s in (-1, 1)]
    # ---- Aussenhaut
    ho = w((0.80, 0.76, 0.68), (0.26, 0.21, 0.38)); putz = tint('s_putz', ho, dark=0.92, scale=1.4, rough=0.7, bump=0.15, amt=0)
    for s in (-1, 1): box('Aussenmauer', (0.34, 2.2, 10.9), (s * 3.62, 0.0, 5.5), putz, bevel=0.03); many('Balkonband', [((0.40, 0.10, 0.22), (s * 3.62, FRONT - 0.10, z), 0) for z in (3.32, 5.80, 8.28)], orange, 0.02)
    for z in (3.32, 5.80, 8.28, 10.98): box('Geschossdecke', (7.4, 2.2, 0.20), (0, 0, z), putz, bevel=0.03); box('Zierband', (7.42, 0.05, 0.07), (0, FRONT - 0.13, z), orange, bevel=0.01)
    for x, z, hh in ((0.70, 0.62, 2.62), (-0.12, 3.40, 2.32), (0.63, 5.88, 2.32), (1.01, 8.36, 2.6)): box('Pfosten', (0.18, 2.0, hh), (x, 0, z + hh / 2), putz, bevel=0.03)
    box('Sockel', (7.6, 2.4, 0.56), (0, 0, 0.30), fa('sockel', (0.62, 0.36, 0.22), (0.20, 0.13, 0.22)), bevel=0.04); box('Attika', (7.7, 2.3, 0.30), (0, 0, 11.20), putz, bevel=0.05)
    # Dachschild mit grosser Sonne
    def schrift(t, g, x, y, z, m, d=0.05):
        c = bpy.data.curves.new('Schrift', 'FONT'); c.body = t; c.size = g; c.align_x = 'CENTER'; c.extrude = d; c.offset = 0.012; o = bpy.data.objects.new('Schrift', c); o.location = (x, y, z); o.rotation_euler = (pi / 2, 0, 0); link(o, m); return o
    lt = glow('leuchtschrift', w((1.0, 0.42, 0.05), (0.45, 1.0, 0.30)), w(1.0, 1.35)); schrift('HOTEL', 0.40, 0, -1.0, 12.16, lt); schrift(w('SONNENSCHEIN', 'SCHAUERSCHEIN'), 0.74, 0, -1.0, 11.45, lt)
    many('Schildgestell', [((0.07, 0.07, 1.5), (x, -0.7, 12.0), 0) for x in np.arange(-2.7, 2.8, 0.9)] + [((5.6, 0.06, 0.06), (0, -0.7, zz), 0) for zz in (11.5, 12.6)], chrom, 0.01)
    sm = fa('dachsonne', (0.98, 0.55, 0.03), (0.32, 0.20, 0.46), 0.35); shape('Dachsonne', [((1.15 if i % 2 else 0.80) * cos(pi * i / 14), (1.15 if i % 2 else 0.80) * sin(pi * i / 14)) for i in range(28)], 0.14, (0, -0.55, 13.45), sm, bevel=0.03); ball('Dachgesicht', (0.72, 0.20, 0.72), (0, -0.60, 13.45), fa('dachgesicht', (1.0, 0.66, 0.08), (0.55, 0.52, 0.72), 0.3))
    for s in (-1, 1): ball('Brille', (0.24, 0.08, 0.17), (s * 0.27, -0.80, 13.57), dunkel); NACHT and ball('Glutauge', 0.07, (s * 0.27, -0.88, 13.57), glow('glutauge', (1, 0.15, 0.05), 1.6))
    tube('Grinsen', [(-0.34, -0.80, 13.25), (0, -0.84, 13.06), (0.34, -0.80, 13.25)], 0.045, w(weiss, dunkel)); [box('Zahn', (0.09, 0.04, 0.10), (x, -0.85, 13.13 + abs(x) * 0.5), weiss, bevel=0.01) for x in (-0.2, 0.0, 0.2) if NACHT]
    # ---- Garten und Himmel
    g = tint('rasen', w((0.16, 0.42, 0.08), (0.07, 0.13, 0.10)), scale=1.6, dark=0.7, bump=0.5, amt=0); sdf_mesh('Boden', lambda P: P[..., 2] - 0.02 - 0.05 * np.sin(P[..., 0] * 1.3) * np.cos(P[..., 1] * 1.1), (-9, -4.6, -0.25), (9, 6, 0.25), 0.16, g)
    for i in range(3): box('Stufe', (2.0 + 0.3 * i, 0.36, 0.20), (-2.6, FRONT - 0.42 - 0.34 * i, 0.46 - 0.19 * i), putz, bevel=0.03)
    many('Weg', [((0.62, 0.5, 0.07), (-2.95 + 0.68 * (i % 2), -2.5 - 0.29 * i, 0.05), 0) for i in range(8)], fa('platte', (0.80, 0.72, 0.60), (0.24, 0.20, 0.32)), 0.05)
    lathe('Poolrand', [(0, 0), (1.35, 0), (1.35, 0.20), (1.15, 0.20), (1.12, 0.1), (0, 0.1)], putz, (1.55, -2.45, 0), 48).scale = (1, 0.55, 1); lathe('Poolwasser', [(0, 0.15), (1.14, 0.15)], slime('pool', w((0.10, 0.62, 0.85), (0.20, 0.85, 0.12)), w(0.2, 0.7)), (1.55, -2.45, 0), 40).scale = (1, 0.55, 1)
    rod('Schirmstange', (3.35, -2.2, 0), (3.35, -2.2, 1.6), 0.03, 0.03, weiss); [lathe('Schirm', [(0.02, 0.42), (0.55, 0.22), (0.95, 0.0)], m, (3.35, -2.2, 1.35), 10) for m in (orange,)]; box('Liege', (1.0, 0.42, 0.10), (3.1, -2.75, 0.26), tuerkis, (0, -0.12, 0), 0.03)
    for x in (-4.3, -0.55, 0.05, 4.4): ball('Busch', (0.42, 0.36, 0.42), (x, -1.75, 0.30), fa('busch', (0.08, 0.32, 0.05), (0.08, 0.07, 0.12), 0.8))
    if NACHT: pumpkin(-0.25, -2.6, 0.03, 0.30); pumpkin(0.15, -3.05, 0.03, 0.22); pumpkin(-3.75, -2.6, 0.03, 0.26)
    def himmel(name, lo, hi, y):
        m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); ge = nt.nodes.new('ShaderNodeNewGeometry'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -6; mr.inputs['From Max'].default_value = 16; rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (*lo, 1); rp.color_ramp.elements[1].color = (*hi, 1)
        for a, b in ((ge.outputs['Position'], sx.inputs[0]), (sx.outputs[2], mr.inputs['Value']), (mr.outputs[0], rp.inputs[0]), (rp.outputs[0], em.inputs[0]), (em.outputs[0], o.inputs[0])): nt.links.new(a, b)
        box('Himmel', (60, 0.1, 60), (0, y, 6), m, bevel=0)
    himmel('taghimmel', *w(((0.62, 0.86, 0.92), (0.10, 0.42, 0.85)), ((0.055, 0.20, 0.27), (0.022, 0.020, 0.10))), 22)
    if NACHT: rod('Vollmond', (-3.4, 20, 15.0), (-3.4, 20.05, 15.0), 2.1, 2.1, glow('vollmond2', (1, 0.55, 0.10), 1.0), seg=96)
    wo = glow('wolke', w((0.92, 0.95, 1.0), (0.10, 0.12, 0.22)), 1.0); [ball('Wolke', (R(0.7, 1.3), 0.1, R(0.45, 0.8)), (cx + R(-1.4, 1.4), 18, cz + R(-0.3, 0.3)), wo) for cx, cz in ((-5.2, 13.0), (5.4, 14.6), (5.6, 8.4), (-6.0, 7.2)) for _ in range(6)]
    hu = glow('shuegel', w((0.20, 0.55, 0.22), (0.02, 0.05, 0.09)), 0.9); shape('Huegel', [(-22, -14), (22, -14)] + [(x, 0.6 + 0.9 * sin(x * 0.4 + 1)) for x in np.linspace(22, -22, 50)], 0.1, (0, 14, 0), hu, bevel=0)
