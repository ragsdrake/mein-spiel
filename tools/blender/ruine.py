"""Das Haus nach der Sturmnacht: Farbe weg, Staub drauf, Lichter aus, und (Stufe 'voll') Truemmer in jedem Bereich.

  python nachtruh.py final basis.png --no-chars --ruine basis
  python nachtruh.py final voll.png  --no-chars --ruine voll
Beide Bilder haben dieselbe Geometrie. Der Unterschied sind nur die Truemmer; ruine_teile.py schneidet sie einzeln aus.
"""
from kit import *

def _staub(m):
    """Grundfarbe entsaettigen, abdunkeln und mit fleckigem Staub mischen."""
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    if not b: return
    b.inputs['Emission Strength'].default_value = 0; b.inputs['Coat Weight'].default_value = 0; b.inputs['Metallic'].default_value *= 0.35; b.inputs['Subsurface Weight'].default_value = 0
    if not b.inputs['Roughness'].links: b.inputs['Roughness'].default_value = 0.92
    inp = b.inputs['Base Color']; hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = 0.42; hs.inputs['Value'].default_value = 0.62
    if inp.links: nt.links.new(inp.links[0].from_socket, hs.inputs['Color'])
    else: hs.inputs['Color'].default_value = inp.default_value
    co = nt.nodes.new('ShaderNodeNewGeometry'); tx = nt.nodes.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = 2.6; tx.inputs['Detail'].default_value = 6; nt.links.new(co.outputs['Position'], tx.inputs['Vector'])
    up = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(co.outputs['Normal'], up.inputs[0])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0.42; mr.inputs['From Max'].default_value = 0.70; mr.inputs['To Max'].default_value = 0.42; nt.links.new(tx.outputs['Fac'], mr.inputs['Value'])
    ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.use_clamp = True; ad.inputs[1].default_value = 0.40; nt.links.new(up.outputs[2], ad.inputs[0]); nt.links.new(mr.outputs[0], ad.inputs[2])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; nt.links.new(ad.outputs[0], mx.inputs['Factor']); nt.links.new(hs.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (0.150, 0.150, 0.175, 1); nt.links.new(mx.outputs[2], inp)

def verfallen(H):
    weg = ('Vollmond', 'Krater', 'Himmelsstern', 'flame', 'Irrlicht', 'Strahl', 'Fenster', 'Flugmaus')
    for o in list(bpy.data.objects):
        n = o.name.split('.')[0]
        if n in weg: bpy.data.objects.remove(o, do_unlink=True)
    for l in H['LAMPS']: bpy.data.objects.remove(l, do_unlink=True)
    for m in list(bpy.data.materials):
        if m.name.startswith(('fl_huegel', 'fl_tanne')) or m.name == 'fl_schloss': continue
        if m.name.startswith('fl_') and m.use_nodes:  # erloschenes Glas
            b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Strength'].default_value = 0; b.inputs['Base Color'].default_value = (0.035, 0.045, 0.075, 1); b.inputs['Roughness'].default_value = 0.35; b.inputs['Specular IOR Level'].default_value = 0.5; continue
        if m.name in ('himmel', 'vollmond'): continue
        if m.use_nodes: _staub(m)
    # Gewitterhimmel mit ziehenden Wolken
    m = bpy.data.materials['himmel']; nt = m.node_tree; em = next(n for n in nt.nodes if n.type == 'EMISSION'); alt = em.inputs[0].links[0].from_socket
    ge = nt.nodes.new('ShaderNodeNewGeometry'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (0.11, 1, 0.24); mp.inputs['Rotation'].default_value = (0, 0.16, 0); nt.links.new(ge.outputs['Position'], mp.inputs[0])
    tx = nt.nodes.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = 1.5; tx.inputs['Detail'].default_value = 7; tx.inputs['Distortion'].default_value = 0.7; nt.links.new(mp.outputs[0], tx.inputs['Vector'])
    rp = nt.nodes.new('ShaderNodeValToRGB'); e = rp.color_ramp.elements; e[0].position = 0.38; e[0].color = (0.010, 0.012, 0.030, 1); e[1].position = 0.70; e[1].color = (0.085, 0.105, 0.175, 1); k = e.new(0.54); k.color = (0.030, 0.038, 0.080, 1)
    nt.links.new(tx.outputs['Fac'], rp.inputs[0]); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs['Factor'].default_value = 0.85; nt.links.new(alt, mx.inputs[6]); nt.links.new(rp.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], em.inputs[0]); em.inputs['Strength'].default_value = 1.35

def truemmer(H):
    """Truemmer je Bereich. Alles liegt vor der Einrichtung und innerhalb des eigenen Raums."""
    box, many, shape, web, FRONT, BACK = (H[k] for k in ('box', 'many', 'shape', 'web', 'FRONT', 'BACK')); rr = random.Random(11); U = rr.uniform
    alt = H['tint']('altholz', (0.30, 0.205, 0.145), scale=5, stretch=(0.8, 5, 5), rough=0.9, amt=0.35); putz = H['tint']('putz', (0.40, 0.37, 0.38), scale=4, rough=0.95, amt=0.25)
    stein = H['tint']('schutt', (0.27, 0.22, 0.25), scale=4, rough=0.95, amt=0.35); loch = mat('loch', (0.004, 0.004, 0.010), 1.0); eisen = H['iron']()
    def brett(x, y, z, l, rot, w=0.17, d=0.05): return box('Brett', (l, d, w), (x, y, z), alt, (0, rot, 0), bevel=0.012)
    def nagel(x, y, z): ball('Nagel', 0.022, (x, y, z), eisen)
    def haufen(x, z, w, h, n, y=-0.62):
        it = []
        for _ in range(n):
            u = U(-1, 1); s = U(0.09, 0.24); hh = h * (1 - abs(u) ** 1.4) * U(0.0, 1); it.append(((s * U(0.9, 1.6), s * U(0.8, 1.2), s), (x + u * w / 2, y + U(-0.18, 0.18), z + s * 0.4 + hh), U(-0.7, 0.7)))
        many('Schutt', it, stein, 0.03); many('Putzbrocken', [((U(0.08, 0.2), 0.12, U(0.05, 0.1)), (x + U(-0.62, 0.62) * w, y - 0.16 + U(-0.08, 0.1), z + 0.04), U(-0.4, 0.4)) for _ in range(n // 2)], putz, 0.02)
    def zacken(x, z, w, h, n=13):
        """Unregelmaessiges Loch mit heller Putzkante, durch das es dunkel ist."""
        p = [(w / 2 * cos(a) * q, h / 2 * sin(a) * q) for a, q in ((2 * pi * i / n, U(0.66, 1.12)) for i in range(n))]
        shape('Putzkante', [(a * 1.16, b * 1.16) for a, b in p], 0.03, (x, BACK - 0.16, z), putz, bevel=0.01); shape('Loch', p, 0.03, (x, BACK - 0.185, z), loch, bevel=0)
        many('Latten', [((w * 0.98, 0.03, 0.045), (x, BACK - 0.20, z + h * k), U(-0.1, 0.1)) for k in (-0.22, 0.02, 0.26)], alt, 0.008)
    def riss(x, z, l, a):
        pts = [(x, z)]
        for i in range(6): a += U(-0.7, 0.7); pts.append((pts[-1][0] + l / 6 * cos(a), pts[-1][1] + l / 6 * sin(a)))
        for i, (p, q) in enumerate(zip(pts, pts[1:])): c = ((p[0] + q[0]) / 2, BACK - 0.15, (p[1] + q[1]) / 2); box('Riss', (l / 6 * 1.15, 0.01, 0.05 - 0.006 * i), c, loch, (0, -math.atan2(q[1] - p[1], q[0] - p[0]), 0), bevel=0)
    def fahne(x, z, w, h, rgb):
        """Abgeloeste Tapete, haengt nach vorn."""
        shape('Tapetenfetzen', [(-w / 2, 0), (w / 2, 0), (w * 0.42, -h * 0.8), (w * 0.12, -h), (-w * 0.2, -h * 0.72), (-w * 0.46, -h * 0.9)], 0.02, (x, BACK - 0.22, z), H['cloth']('fetzen%.2f' % rgb[0], rgb), (0.16, U(-0.1, 0.1), 0), bevel=0.005)
    def teil(name): return set(bpy.data.objects), name
    def ende(t):
        for o in set(bpy.data.objects) - t[0]: o['bereich'] = 'schutt'
    for name, (x0, x1, z, h) in H['ROOMS'].items():
        w = x1 - x0; m = (x0 + x1) / 2; s = 1 if rr.random() < 0.5 else -1
        if name == H.get('HEIL', 'gruft1'): continue  # das eine heile Zimmer
        # abgestuerzter Deckenbalken quer durch den Raum
        a = 0.50 + 0.10 * rr.random(); L = min(w * 0.92, (h - 0.25) / sin(a)); box('Balken', (L, 0.20, 0.20), (m + s * w * 0.03, -0.72, z + 0.14 + L * sin(a) / 2), alt, (0, s * a, 0), 0.035)
        for k in (0.2, 0.62): box('Balkenband', (0.09, 0.22, 0.22), (m + s * w * 0.03 - L * (k - 0.5) * cos(a) * s, -0.72, z + 0.14 + L * sin(a) / 2 - L * (0.5 - k) * sin(a)), eisen, (0, s * a, 0), 0.01)
        haufen(m - s * w * 0.30, z, w * 0.40, 0.36, 26); haufen(m + s * w * 0.32, z, w * 0.24, 0.16, 10, -0.75)
        for i in range(3): brett(m + s * w * (0.12 + 0.10 * i), -0.80 - 0.03 * i, z + 0.05 + 0.045 * i, U(0.8, 1.25), U(-0.10, 0.10), 0.05, 0.17)
        brett(m - s * w * 0.40, -0.55, z + 0.55, 1.2, s * 1.18)
        zacken(m + s * w * 0.20, z + h * 0.66, 0.78, 0.60); riss(m - s * w * 0.12, z + h * 0.88, 1.0, -1.4); riss(m + s * w * 0.40, z + h * 0.60, 0.7, -1.7)
        for c, (a0, a1) in ((x0 + 0.02, (-pi / 2, 0)), (x1 - 0.02, (pi, pi * 1.5))): web(c, z + h - 0.02, U(0.6, 0.95), a0, a1, -0.80, 6)
        many('Deckenrest', [((0.07, 0.10, U(0.18, 0.5)), (m + s * w * k, -0.5, z + h - 0.14), U(-0.25, 0.25)) for k in (-0.10, 0.02, 0.10, 0.17)], alt, 0.01)
    for f in H.get('FAHNEN', [(-0.4, 3.0, 0.55, 0.8, (0.33, 0.10, 0.12)), (1.9, 7.9, 0.6, 0.9, (0.30, 0.09, 0.16)), (1.35, 5.5, 0.5, 0.7, (0.14, 0.25, 0.14))]): fahne(*f)
    # verriegelte Tueren: gekreuzte Bretter
    for dx, dz in H['TUEREN'][:1] + H['TUEREN'][2:] if 'HEIL' in H else ((0.46, 3.40), (-0.02, 5.88), (1.16, 5.88), (0.30, 10.84), (1.58, 10.84), (1.24, 0.62), (-0.98, 8.36), (0.16, 8.36)):
        for s in (-1, 1): brett(dx, BACK - 0.24 - 0.03 * s, dz + 0.72, 1.12, s * 0.55, 0.15)
        for s in (-1, 1): nagel(dx + s * 0.42, BACK - 0.31, dz + 0.72 + s * 0.26); nagel(dx + s * 0.42, BACK - 0.31, dz + 0.72 - s * 0.26)
    if 'DACHSCHADEN' in H:
        H['DACHSCHADEN'](H, brett, nagel, loch, alt, U, many, shape, haufen, H['tint']('ziegelbruch', (0.24, 0.05, 0.06), scale=3, rough=0.8, amt=0.35))
        haufen(-0.9, 0.02, 2.2, 0.55, 40, -3.0); haufen(-3.4, 0.02, 1.4, 0.5, 26, -3.0); haufen(3.0, 0.02, 1.2, 0.34, 16, -3.0)
        for x, y, l, a in ((-0.4, -3.25, 1.7, 0.42), (-1.5, -3.2, 1.3, -0.62), (-3.2, -3.35, 1.5, 0.5)): brett(x, y, 0.42, l, a, 0.16, 0.06)
        weiss = mat('schild_weiss', (0.70, 0.68, 0.62), 0.6); rot = mat('schild_rot', (0.50, 0.05, 0.03), 0.6); sx = 0.75
        [box('Schildpfosten', (0.09, 0.07, 1.25), (sx + s * 0.62, -3.35, 0.62), alt) for s in (-1, 1)]; box('Schildtafel', (1.62, 0.06, 0.66), (sx, -3.41, 1.06), alt, (0, -0.06, 0), 0.02); box('Schildflaeche', (1.50, 0.02, 0.54), (sx, -3.445, 1.06), weiss, (0, -0.06, 0), 0.01)
        for text, gr, zz, d in (('0 GÄSTE', 0.31, 1.06, 0.007), ('seit 100 Jahren', 0.135, 0.87, 0.003)):
            c = bpy.data.curves.new('Schrift', 'FONT'); c.body = text; c.size = gr; c.align_x = 'CENTER'; c.extrude = 0.012; c.offset = d; o = bpy.data.objects.new('Schrift', c); o.location = (sx, -3.46, zz); o.rotation_euler = (pi / 2, -0.06, 0); link(o, rot)
        return
    # Dach: Loecher, blanke Sparren, Bretter vor dem Dachboden
    def dachloch(x, z, w, h, y, kipp=0.0, n=11):
        p = [(w / 2 * cos(a) * q, h / 2 * sin(a) * q) for a, q in ((2 * pi * i / n, U(0.72, 1.15)) for i in range(n))]
        shape('Dachloch', p, 0.05, (x, y, z), loch, (kipp, 0, 0), bevel=0); many('Sparren', [((0.07, 0.05, h * 1.05), (x + w * k, y - 0.05 + kipp * 0, z), 0.12) for k in (-0.25, 0.05, 0.33)] + [((w * 1.05, 0.04, 0.05), (x, y - 0.08, z + h * k), 0.06) for k in (-0.2, 0.18)], alt, 0.01)
    dachloch(2.02, 14.53, 0.95, 0.95, -1.42, -0.5); dachloch(2.85, 15.23, 0.42, 0.50, -1.05, -0.5); dachloch(2.62, 15.83, 0.30, 0.36, -0.62, -0.5)
    for x, z, l, a in ((-1.9, 13.83, 2.3, 0.10), (-0.75, 14.23, 1.9, -0.16), (-1.45, 14.78, 1.5, 0.22)): brett(x, FRONT - 0.30, z, l, a, 0.20, 0.06); nagel(x - l * 0.42 * cos(a), FRONT - 0.34, z + l * 0.42 * sin(a)); nagel(x + l * 0.42 * cos(a), FRONT - 0.34, z - l * 0.42 * sin(a))
    ziegel = H['tint']('ziegelbruch', (0.21, 0.09, 0.22), scale=3, rough=0.8, amt=0.35)
    many('Ziegelbruch', [((U(0.16, 0.30), 0.2, 0.05), (U(1.1, 3.5), -1.18, 13.71 + 0.03 * i % 0.12), U(-0.6, 0.6)) for i in range(16)], ziegel, 0.012); many('Ziegelbruch', [((U(0.16, 0.30), 0.2, 0.05), (U(-3.6, 0.8), -1.1, 13.50 + U(0, 0.1)), U(-0.6, 0.6)) for i in range(18)], ziegel, 0.012)
    # Fassade: Bretter ueber den Geschossen, ein Balken haengt
    brett(-2.9, FRONT - 0.28, 3.25, 1.5, 0.22, 0.2, 0.07); brett(2.6, FRONT - 0.28, 5.72, 1.4, -0.18, 0.2, 0.07); brett(-1.3, FRONT - 0.28, 8.22, 1.7, 0.12, 0.2, 0.07); brett(1.7, FRONT - 0.28, 10.70, 1.5, -0.14, 0.2, 0.07)
    # Vorgarten: Schutt, Abrissschild, Warnschranke
    haufen(-0.05, 0.02, 1.9, 0.62, 46, -2.55); haufen(2.45, 0.02, 1.8, 0.5, 34, -3.0); haufen(-3.75, 0.02, 0.8, 0.45, 18, -2.4)
    for x, y, l, a in ((0.4, -2.95, 1.7, 0.42), (-0.5, -2.9, 1.3, -0.62), (2.9, -3.35, 1.5, 0.5), (2.0, -3.3, 1.2, -0.75)): brett(x, y, 0.42, l, a, 0.16, 0.06)
    schild = mat('schild_gelb', (0.72, 0.40, 0.03), 0.6); weiss = mat('schild_weiss', (0.70, 0.68, 0.62), 0.6); rot = mat('schild_rot', (0.50, 0.05, 0.03), 0.6)
    sx = 1.12; [box('Schildpfosten', (0.09, 0.07, 1.25), (sx + s * 0.52, -3.30, 0.62), alt) for s in (-1, 1)]; box('Schildtafel', (1.42, 0.06, 0.66), (sx, -3.36, 1.06), schild, (0, 0.05, 0), 0.02); box('Schildflaeche', (1.30, 0.02, 0.54), (sx, -3.395, 1.06), weiss, (0, 0.05, 0), 0.01)
    c = bpy.data.curves.new('Schrift', 'FONT'); c.body = 'ABRISS'; c.size = 0.36; c.align_x = 'CENTER'; c.extrude = 0.012; c.offset = 0.008; o = bpy.data.objects.new('Schrift', c); o.location = (sx, -3.41, 1.05); o.rotation_euler = (pi / 2, 0.05, 0); link(o, rot)
    c = bpy.data.curves.new('Schrift2', 'FONT'); c.body = 'Sonnenschein Resorts'; c.size = 0.115; c.align_x = 'CENTER'; c.extrude = 0.004; o = bpy.data.objects.new('Schrift2', c); o.location = (sx, -3.41, 0.88); o.rotation_euler = (pi / 2, 0.05, 0); link(o, rot)
