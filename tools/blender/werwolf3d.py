"""Werwolf-Koch in 3D: Greybox -> Animation -> fertiger Render (Blender/Cycles als Python-Modul).

  python werwolf3d.py grey  <ordner> [--frames 0,55 | --step 1] [--part 0/2]
  python werwolf3d.py final <ordner> ...
  python werwolf3d.py check                          Bewegung rechnerisch pruefen
  python werwolf3d.py final . --frames - --save werwolf.blend   Blender-Datei mit Skelett und Keyframes
Beide Stufen benutzen dieselbe Kamera, dieselben Knochen und dieselbe Bewegung.
"""
import argparse, math, os, random, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector, Quaternion
from skimage.measure import marching_cubes

ap = argparse.ArgumentParser()
ap.add_argument('mode', choices=['grey', 'final', 'check']); ap.add_argument('out', nargs='?', default='.')
ap.add_argument('--frames'); ap.add_argument('--step', type=int, default=1); ap.add_argument('--part', default='0/1')
ap.add_argument('--samples', type=int); ap.add_argument('--size', default='960x640'); ap.add_argument('--save'); ap.add_argument('--crop')  # x0,x1,y0,y1 (0..1) fuer Nahaufnahmen
A = ap.parse_args()
GREY = A.mode == 'grey'
N, DUR = 110, 4.6  # Bilder und Sekunden einer Schleife (24 fps)
random.seed(4); rng = np.random.default_rng(4)
V = Vector
sin, cos, pi = math.sin, math.cos, math.pi

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
col = sc.collection

# ---------------------------------------------------------------- Material
def mat(name, rgb, rough=0.6, metal=0.0, noise=None, bump=0.0, emit=0.0, sss=0.0, coat=0.0, glow=False):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    if GREY and not name.startswith('fl'):
        g = 0.18 + 0.5 * (0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2]) ** 0.5
        b.inputs['Base Color'].default_value = (g, g, g * 1.02, 1); b.inputs['Roughness'].default_value = 0.8
        return m
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (0.08, 0.04, 0.03)
    if emit:
        b.inputs['Emission Color'].default_value = (*rgb, 1); b.inputs['Emission Strength'].default_value = emit
    if glow: b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Specular IOR Level'].default_value = 0
    if noise:
        dark, scale, stretch = noise
        co = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch
        tx = nt.nodes.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = scale; tx.inputs['Detail'].default_value = 4
        ri = nt.nodes.new('ShaderNodeObjectInfo')
        add = nt.nodes.new('ShaderNodeVectorMath'); add.operation = 'ADD'
        nt.links.new(co.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], add.inputs[0]); nt.links.new(ri.outputs['Random'], add.inputs[1])
        nt.links.new(add.outputs[0], tx.inputs['Vector'])
        rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position = 0.36; rp.color_ramp.elements[1].position = 0.64
        rp.color_ramp.elements[0].color = (*dark, 1); rp.color_ramp.elements[1].color = (*rgb, 1)
        nt.links.new(tx.outputs['Fac'], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs['Base Color'])
        if bump:
            bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = bump; bu.inputs['Distance'].default_value = 0.02
            nt.links.new(tx.outputs['Fac'], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
    return m

WOOD = lambda: mat('wood', (0.30, 0.125, 0.05), 0.55, noise=((0.12, 0.045, 0.022), 5, (1, 1, 9)), bump=0.5)
PLANK = lambda: mat('plank', (0.27, 0.11, 0.055), 0.45, noise=((0.12, 0.042, 0.03), 5, (7, 0.7, 7)), bump=0.4)
PLASTER = lambda: mat('plaster', (0.20, 0.125, 0.16), 0.9, noise=((0.105, 0.065, 0.10), 1.6, (1, 1, 1)), bump=0.6)
STONE = lambda: mat('stone', (0.15, 0.115, 0.165), 0.85, noise=((0.075, 0.055, 0.09), 6, (1, 1, 1)), bump=0.7)
IRON = lambda: mat('iron', (0.055, 0.055, 0.075), 0.42, 0.75, noise=((0.025, 0.024, 0.034), 9, (1, 1, 1)), bump=0.35)
DARK, TAN = (0.085, 0.036, 0.022), (0.42, 0.225, 0.13)

# ---------------------------------------------------------------- Grundformen
def link(o, m=None, smooth=False, parent=None):
    if o.name not in col.objects: col.objects.link(o)
    if m: o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    if parent: o.parent = parent
    return o

def bm_obj(name, fn, m, smooth=True, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), bevel=0):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); fn(bm); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); link(o, m, smooth, parent)
    o.location = loc; o.rotation_euler = rot; o.scale = scale
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 1 if GREY else 3
    return o

def box(name, size, loc, m, rot=(0, 0, 0), bevel=0.02, parent=None):
    return bm_obj(name, lambda b: (bmesh.ops.create_cube(b, size=1), bmesh.ops.scale(b, vec=size, verts=b.verts)), m, False, parent, loc, rot, bevel=bevel)

def ball(name, r, loc, m, parent=None, rot=(0, 0, 0)):
    r = (r, r, r) if isinstance(r, (int, float)) else r
    return bm_obj(name, lambda b: bmesh.ops.create_uvsphere(b, u_segments=32, v_segments=20, radius=1), m, True, parent, loc, rot, r)

def rod(name, p, q, r1, r2, m, parent=None, seg=20):
    p, q = V(p), V(q); d = q - p
    o = bm_obj(name, lambda b: bmesh.ops.create_cone(b, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=d.length), m, True, parent, (p + q) / 2, bevel=min(r1, r2 or r1) * 0.25)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = V((0, 0, 1)).rotation_difference(d)
    return o

def lathe(name, prof, m, loc=(0, 0, 0), seg=48, parent=None):
    def f(bm):
        rings = [[bm.verts.new((r * cos(2 * pi * i / seg), r * sin(2 * pi * i / seg), z)) for i in range(seg)] for r, z in prof]
        for a, b in zip(rings, rings[1:]):
            for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm_obj(name, f, m, True, parent, loc)

def torus(name, R, r, loc, m, rot=(0, 0, 0), parent=None):
    prof = [(R + r * cos(a), r * sin(a)) for a in np.linspace(0, 2 * pi, 17)]
    o = lathe(name, prof, m, loc, 40, parent); o.rotation_euler = rot; return o

def tube(name, pts, r, m, parent=None):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; c.use_fill_caps = True
    s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 3
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = 1 if 0 < i < len(pts) - 1 else 0.45
    o = bpy.data.objects.new(name, c); link(o, m, False, parent); return o

# ---------------------------------------------------------------- SDF-Modellierung (weich verschmolzene Koerper)
def ell(P, c, r):
    r = np.array(r); q = P - np.array(c); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cap(P, a, b, r1, r2):
    a, b = np.array(a, float), np.array(b, float); d = b - a
    t = np.clip(((P - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (r1 + (r2 - r1) * t)
def smin(ds, k):
    ds = np.stack(ds); return -k * np.log(np.exp(-np.clip(ds / k, -60, 60)).sum(0))
def sdf_mesh(name, f, lo, hi, h, m, parent=None):
    ax = [np.arange(l, u + h, h) for l, u in zip(lo, hi)]
    P = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
    v, fa, _, _ = marching_cubes(f(P), 0, spacing=(h, h, h)); v = v + np.array(lo)
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], fa.tolist()); me.update()
    o = bpy.data.objects.new(name, me); link(o, m, True, parent)
    return o, v

# ---------------------------------------------------------------- Skelett: Masse und Bewegung
BASE, TURN = V((0.80, 0.06, 0)), math.radians(-33)
POT = V((-0.56, -0.28, 0.0)); STEW_Z = 0.855
LU, LF = 0.47, 0.47
REST = {  # Ruhepose, lokal (Blick nach -y, z oben)
    'sR': V((-0.40, 0, 1.12)), 'eR': V((-0.40 - LU * 0.72, 0, 1.12 - LU * 0.694)), 'sL': V((0.40, 0, 1.12)), 'eL': V((0.40 + LU * 0.72, 0, 1.12 - LU * 0.694)),
}
REST['hR'] = REST['eR'] + V((-0.72, 0, -0.694)) * LF; REST['hL'] = REST['eL'] + V((0.72, 0, -0.694)) * LF
TAIL = [V((0.14, 0.34, 0.50)), V((0.44, 0.60, 0.50)), V((0.72, 0.68, 0.76)), V((0.80, 0.66, 1.20))]
NECK = V((0, -0.02, 1.20))

def smooth(a, b, x):
    t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def ik(s, h, pole):
    d = h - s; L = min(LU + LF - 0.01, max(0.15, d.length)); n = d.normalized()
    al = (LU * LU + L * L - LF * LF) / (2 * L); side = (pole - n * pole.dot(n)).normalized()
    return s + n * al + side * math.sqrt(max(0, LU * LU - al * al)), s + n * L
def frame_pose(f):
    """Weltmatrizen und Gelenke fuer Bild f: 2,3 s Ruehren, dann Loeffel heben, probieren, schlecken, zurueck."""
    t = (f % N) / N * DUR; a = 2 * pi * t / 2.3; u = t
    lift = smooth(1.05, 1.6, u) * (1 - smooth(4.05, 4.58, u)); turn = smooth(1.44, 2.40, u) * (1 - smooth(3.28, 4.22, u))
    yum = smooth(2.5, 2.7, u) * (1 - smooth(3.15, 3.35, u)); stir = 1 - lift
    hop = 0.035 * yum * abs(sin(2 * pi * 2.2 * (t - 2.5)))
    lean = 0.10 * stir + 0.02; side = 0.05 * stir * cos(a)
    body = Matrix.Translation(BASE + V((0, 0, hop * 0.5))) @ Matrix.Rotation(TURN, 4, 'Z') @ Matrix.Translation((0, 0, 0.4)) \
        @ Matrix.Rotation(lean, 4, 'X') @ Matrix.Rotation(side - 0.05 * stir, 4, 'Y') @ Matrix.Diagonal((1, 1, 1 + 0.012 * sin(2 * a) + hop, 1)) @ Matrix.Translation((0, 0, -0.4))
    nod = 0.10 * stir - 0.05 * turn + 0.07 * yum * sin(2 * pi * 2.2 * t)
    head = body @ Matrix.Translation(NECK) @ Matrix.Rotation(nod - lean * 0.6, 4, 'X') @ Matrix.Rotation(-0.20 * stir + 0.05 * sin(a) * stir, 4, 'Z') \
        @ Matrix.Rotation(-0.06 * stir * cos(a) + 0.06 * yum * sin(2 * pi * 1.1 * t), 4, 'Y')
    P = POT + V((0, 0, STEW_Z))
    bowl0 = P + V((0.24 * cos(a), 0.17 * sin(a), -0.20)); hand0 = P + V((0.24 + 0.085 * cos(a + 0.35), 0.0 + 0.08 * sin(a + 0.35), 0.35))
    d0 = (bowl0 - hand0).normalized()
    hand1 = P + V((0.29, 0.0, 0.635)); d1 = V((0.05, 0, -1)).normalized()
    mouth = head @ V((-0.02, -0.80, 0.17)); d2 = V((0.42, 0.42, 0.80)).normalized()
    hand2 = mouth - d2 * 0.52 + V((-0.05, -0.05, -0.17)) * yum
    hand = hand0.lerp(hand1, lift).lerp(hand2, smooth(1.62, 2.40, u) * (1 - smooth(3.28, 4.06, u))); d = d0.lerp(d1, lift).normalized()
    dm = V((-0.55, -0.80, 0.05)).normalized(); d = d.slerp(dm, min(1, 2 * turn)).slerp(d2, max(0, 2 * turn - 1))  # Loeffel im Bogen vor dem Koerper herumschwenken
    sR, sL = body @ (REST['sR'] + V((0, -0.03 * stir * sin(a), 0.012 * sin(a) * stir))), body @ REST['sL']
    eR, hR = ik(sR, hand, V((-0.35, 0.25, -1))); hl = body @ V((0.46, -0.16, 0.74))
    out = body.to_3x3() @ V((1, 0.25, -0.35)); eL, hL = ik(sL, hl, out)
    blink = 1.0 if any(abs(t - b) < 0.07 for b in (0.8, 4.3)) else 0
    return dict(t=t, a=a, body=body, head=head, sR=sR, eR=eR, hR=hR, sL=sL, eL=eL, hL=hL, spoon=(hR, d), yum=yum, lid=max(blink, yum),
                jaw=max(0.0, smooth(1.75, 2.05, u) * (1 - smooth(2.35, 2.55, u))), wag=0.10 * sin(a) + 0.32 * yum * sin(2 * pi * 2.2 * t), hat=0.05 * sin(a - 0.8) * stir + 0.08 * yum * sin(2 * pi * 2.2 * t - 0.8))

def check():
    """Bewegung pruefen: Ellbogen unter der Schulter, Hand erreicht ihr Ziel, Kelle in der Suppe, keine Spruenge (auch am Schleifenende)."""
    P = [frame_pose(f) for f in range(N)]
    if '-v' in A.out:
        for f in range(0, N, 5): p = P[f]; print(f, *(tuple(round(c, 2) for c in p[k]) for k in ('sR', 'eR', 'hR')), 'Kelle', tuple(round(c, 2) for c in p['spoon'][0] + p['spoon'][1] * 0.54))
    bad = []; vmax = {}
    for f, p in enumerate(P):
        hand, d = p['spoon']; tip = hand + d * 0.54; r = (tip - POT).to_2d().length
        hoch = hand.z > p['sR'].z + 0.06  # Loeffel wird aus dem Topf gehoben: Ellbogen darf kurz mitgehen, bleibt aber unter der Hand
        if p['eR'].z > (min(p['sR'].z + 0.12, hand.z - 0.05) if hoch else p['sR'].z - 0.01): bad.append((f, 'Ellbogen ueber Schulter'))
        if abs((p['hR'] - p['eR']).length - LF) > 0.01: bad.append((f, 'Unterarm gedehnt'))
        if tip.z < STEW_Z and r > 0.42: bad.append((f, f'Kelle durch den Topf r={r:.2f}'))
        if tip.z < 0.95 and r > 0.42 and r < 0.62: bad.append((f, 'Kelle durch den Rand'))
        if (p['body'].inverted() @ hand).y > -0.22: bad.append((f, 'Hand im Koerper'))
        q = P[(f + 1) % N]
        for k in ('hR', 'eR', 'hL', 'eL'): vmax[k] = max(vmax.get(k, 0), (q[k] - p[k]).length)
        vmax['kelle'] = max(vmax.get('kelle', 0), (q['spoon'][0] + q['spoon'][1] * 0.54 - tip).length)
    bad += [(k, f'Sprung {v:.3f}') for k, v in vmax.items() if v > (0.2 if k == 'kelle' else 0.12)]
    print('groesste Schritte je Bild:', {k: round(v, 3) for k, v in vmax.items()}); print('Alles in Ordnung' if not bad else bad[:40]); return not bad
if A.mode == 'check': sys.exit(0 if check() else 1)

BONES = ['torso', 'root', 'uR', 'fR', 'uL', 'fL', 'tail0', 'tail1', 'tail2']
def seg_matrix(p, q, ref):
    y = (q - p).normalized(); z = (ref - y * ref.dot(y)).normalized(); x = y.cross(z)
    return Matrix.Translation(p) @ Matrix((x, y, z)).transposed().to_4x4()
def rest_mats():
    f = V((0, -1, 0)); R = REST
    return {'torso': Matrix.Identity(4), 'root': Matrix.Identity(4), 'uR': seg_matrix(R['sR'], R['eR'], f), 'fR': seg_matrix(R['eR'], R['hR'], f),
            'uL': seg_matrix(R['sL'], R['eL'], f), 'fL': seg_matrix(R['eL'], R['hL'], f), **{f'tail{i}': seg_matrix(TAIL[i], TAIL[i + 1], f) for i in range(3)}}
def pose_mats(p):
    b = p['body']; f = b.to_3x3() @ V((0, -1, 0)); m = {'torso': b, 'root': Matrix.Translation(BASE) @ Matrix.Rotation(TURN, 4, 'Z')}
    m['uR'] = seg_matrix(p['sR'], p['eR'], f); m['fR'] = seg_matrix(p['eR'], p['hR'], f)
    m['uL'] = seg_matrix(p['sL'], p['eL'], f); m['fL'] = seg_matrix(p['eL'], p['hL'], f)
    pts = [TAIL[0]]; acc = 0
    for i in range(3):
        acc += p['wag'] * (0.6 + 0.35 * i) ; pts.append(pts[-1] + Matrix.Rotation(acc, 3, 'Y') @ (TAIL[i + 1] - TAIL[i]))
    for i in range(3): m[f'tail{i}'] = seg_matrix(b @ pts[i], b @ pts[i + 1], f)
    return m
RM = rest_mats()

def empty(name, parent=None):
    o = bpy.data.objects.new(name, None); o.rotation_mode = 'QUATERNION'; col.objects.link(o); o.parent = parent; return o
HEAD, HAT, JAW, SPOON, FISTR, FISTL = empty('HEAD'), None, None, empty('SPOON'), empty('FIST_R'), empty('FIST_L')
HAT, JAW, LID = empty('HAT', HEAD), empty('JAW', HEAD), [empty('LID_R', HEAD), empty('LID_L', HEAD)]

# ---------------------------------------------------------------- Kueche
def kitchen():
    box('floor_base', (12, 6, 0.1), (0, 0.6, -0.09), WOOD(), bevel=0)
    x = -5
    while x < 5:
        w = random.uniform(0.32, 0.46); y = -2.6 - random.random()
        while y < 2.4:
            l = random.uniform(1.6, 2.6)
            box('plank', (w - 0.015, l - 0.015, 0.06), (x + w / 2, y + l / 2, -0.03 + random.uniform(-0.006, 0.006)), PLANK(), bevel=0.012); y += l
        x += w
    box('wall', (12, 0.2, 5), (0, 2.45, 2.2), PLASTER(), bevel=0)
    for _ in range(26):
        s = (random.uniform(0.22, 0.46), 0.14, random.uniform(0.16, 0.28)); px = random.uniform(-3.4, 3.4); pz = random.uniform(0.4, 3.2)
        box('stone', s, (px, 2.33, pz), STONE(), (0, random.uniform(-0.06, 0.06), 0), 0.045)
    box('skirt', (12, 0.12, 0.22), (0, 2.3, 0.1), WOOD())
    for px in (-3.05, 3.15): box('post', (0.26, 0.26, 4.4), (px, 1.9, 2), WOOD(), bevel=0.04)
    for px in (-1.6, 0.35, 2.2): box('joist', (0.24, 4.5, 0.26), (px, 0.6, 3.42), WOOD(), bevel=0.04)
    box('beam', (9, 0.26, 0.28), (0, 2.1, 3.15), WOOD(), bevel=0.04)
    # rechts: Regale mit Flaschen und ein Schrank
    glass = [((0.03, 0.30, 0.05), 0.9), ((0.62, 0.16, 0.02), 0.5), ((0.05, 0.16, 0.20), 0), ((0.30, 0.06, 0.20), 0)]
    def bottle(px, py, pz, i, k=1.0):
        rgb, e = glass[i % 4]; b = random.uniform(0.075, 0.10) * k; h = random.uniform(0.2, 0.32) * k
        lathe('bottle', [(0, 0), (b, 0), (b * 1.05, 0.02), (b, h * 0.62), (b * 0.42, h * 0.8), (b * 0.40, h), (b * 0.52, h), (b * 0.5, h + 0.02), (0, h + 0.02)], mat(f'glass{i % 4}', rgb, 0.12, coat=1, emit=e), (px, py, pz), 24)
        rod('cork', (px, py, pz + h), (px, py, pz + h + 0.06 * k), b * 0.38, b * 0.42, mat('cork', (0.35, 0.18, 0.08)))
    for z, x0, x1 in ((2.32, 1.65, 3.2), (1.72, 1.75, 3.2)):
        box('shelf', (x1 - x0, 0.36, 0.07), ((x0 + x1) / 2, 2.12, z), WOOD())
        for px in (x0 + 0.2, x1 - 0.35): box('bracket', (0.07, 0.26, 0.2), (px, 2.16, z - 0.13), WOOD())
        px = x0 + 0.18; i = int(z * 3)
        while px < x1 - 0.1: bottle(px, 2.08, z + 0.035, i, 1.15); px += random.uniform(0.2, 0.27); i += 1
    box('cab', (1.35, 0.6, 0.95), (2.45, 1.95, 0.47), WOOD(), bevel=0.03); box('cabtop', (1.5, 0.72, 0.09), (2.45, 1.92, 0.98), WOOD())
    for px in (2.13, 2.77):
        box('door', (0.58, 0.05, 0.72), (px, 1.63, 0.46), WOOD(), bevel=0.03); torus('ring', 0.05, 0.012, (px + (0.2 if px < 2.4 else -0.2), 1.58, 0.5), IRON(), (pi / 2, 0, 0))
    for i, px in enumerate((1.95, 2.25, 2.6, 2.95)): bottle(px, 1.85, 1.03, i + 1, 1.25)
    # links: Tisch, Fass, haengende Pfannen, Kraeuter
    box('table', (1.35, 0.75, 0.1), (-2.55, 1.6, 0.95), WOOD(), bevel=0.03)
    for px, py in ((-3.1, 1.35), (-2.0, 1.35), (-3.1, 1.85), (-2.0, 1.85)): box('leg', (0.11, 0.11, 0.9), (px, py, 0.45), WOOD())
    box('tshelf', (1.2, 0.6, 0.06), (-2.55, 1.6, 0.4), WOOD())
    lathe('crock', [(0, 0), (0.16, 0), (0.19, 0.12), (0.17, 0.27), (0.19, 0.3), (0.16, 0.3), (0.14, 0.1), (0, 0.1)], mat('clay', (0.33, 0.11, 0.05), 0.5), (-2.8, 1.5, 1.0))
    for i in range(5): rod('utensil', (-2.8 + 0.03 * i - 0.06, 1.5, 1.1), (-2.8 + 0.09 * (i - 2), 1.48, 1.5 + 0.04 * (i % 3)), 0.018, 0.035, WOOD())
    for i, px in enumerate((-2.42, -2.15)): bottle(px, 1.5, 1.0, i, 1.3)
    for i in range(6): ball('apple', 0.085, (-2.95 + 0.16 * i, 1.45 + 0.05 * (i % 2), 0.51), mat('apple', (0.42, 0.045, 0.025), 0.3, coat=0.5))
    lathe('barrel', [(0, 0), (0.27, 0), (0.33, 0.2), (0.345, 0.38), (0.33, 0.56), (0.28, 0.75), (0.25, 0.75), (0.25, 0.7), (0, 0.7)], WOOD(), (-2.95, 0.75, 0))
    for z, r in ((0.12, 0.315), (0.62, 0.325)): torus('hoop', r, 0.018, (-2.95, 0.75, z), IRON())
    rod('rail', (-2.15, 2.1, 2.62), (-0.85, 2.1, 2.62), 0.025, 0.025, IRON())
    for px, r in ((-1.98, 0.17), (-1.55, 0.22), (-1.12, 0.17)):
        rod('panh', (px, 2.08, 2.6), (px, 2.12, 2.6 - 0.42), 0.02, 0.028, IRON())
        lathe('pan', [(0, 0.0), (r * 0.85, 0), (r, 0.07), (r * 0.95, 0.07), (r * 0.8, 0.02), (0, 0.02)], IRON(), (px, 2.2, 2.6 - 0.42 - r)).rotation_euler = (pi / 2, 0, 0)
    leaf = mat('leaf', (0.09, 0.16, 0.035), 0.7); garlic = mat('garlic', (0.62, 0.50, 0.42), 0.5, sss=0.3)
    for i in range(34):
        z = random.uniform(0, 0.62); w = 0.05 + 0.12 * (1 - abs(z - 0.3) / 0.35); ball('leaf', (0.05, 0.022, 0.12), (-2.78 + random.uniform(-w, w), 1.95 + random.uniform(-0.08, 0.08), 2.85 - z), leaf, rot=(0, random.uniform(-0.6, 0.6), random.random() * 3))
    for i in range(6): ball('garlic', (0.085, 0.085, 0.08), (-2.40 + 0.06 * (-1) ** i, 1.98, 2.72 - 0.1 * i), garlic)
    for i in range(16):
        z = random.uniform(0, 0.4); ball('leaf', (0.05, 0.022, 0.11), (1.62 + random.uniform(-0.09, 0.09), 1.9, 2.9 - z), leaf, rot=(0, random.uniform(-0.6, 0.6), random.random() * 3))
    for px, pz in ((-0.62, 2.0), (1.32, 1.95)):
        rod('plate', (px, 2.12, pz), (px, 2.12, pz + 0.04), 0.13, 0.15, IRON()); rod('arm', (px, 2.35, pz - 0.12), (px, 2.12, pz), 0.025, 0.025, IRON())
        rod('candle', (px, 2.12, pz + 0.04), (px, 2.12, pz + 0.25), 0.07, 0.062, mat('wax', (0.75, 0.52, 0.30), 0.5, sss=0.5, emit=0 if GREY else 0.5))
        flame(px, 2.12, pz + 0.26, 0.17, 'candleflame')
        if not GREY: lamp((px, 1.92, pz + 0.38), 26, (1, 0.50, 0.16), 0.06)

FLAMES = []
def flame(x, y, z, h, name='flame', wide=0.30):
    for k, rgb, e in ((1, (1, 0.20, 0.0), 0.85), (0.62, (1, 0.50, 0.0), 1.5)):
        w = h * wide * k; H = h * k
        o = lathe(name, [(0, 0), (w * 0.75, H * 0.1), (w, H * 0.27), (w * 0.72, H * 0.52), (w * 0.3, H * 0.78), (0, H)], mat(f'fl{k}', rgb, emit=1 if GREY else e, glow=True), (x, y - (0.22 if k < 1 else 0) * h, z), 20)
        if GREY: o.data.materials.clear(); o.data.materials.append(mat('flgrey', (0.8, 0.8, 0.8)))
        FLAMES.append((o, random.random() * 6))
def lamp(loc, power, rgb, r=0.1, kind='POINT'):
    l = bpy.data.lights.new('l', kind); l.energy = power; l.color = rgb
    if kind == 'AREA': l.size = r
    else: l.shadow_soft_size = r
    o = bpy.data.objects.new('l', l); o.location = loc; col.objects.link(o); return o
def aim(o, target): o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (V(target) - V(o.location)).to_track_quat('-Z', 'Y')

BUBBLES = []; FIRE = None; SPARK = []
def cauldron():
    global FIRE
    x, y, _ = POT
    if GREY:
        rod('potgrey', (x, y, 0.2), (x, y, 0.84), 0.5, 0.56, IRON(), seg=24); rod('stewgrey', (x, y, 0.80), (x, y, 0.85), 0.48, 0.48, mat('s', (0.7, 0.6, 0.5)))
        for i in range(3): box('log', (0.5, 0.12, 0.12), (x, y, 0.07), WOOD(), (0, 0, i * 1.05))
        return
    lathe('pot', [(0, 0.17), (0.28, 0.19), (0.47, 0.30), (0.575, 0.47), (0.58, 0.60), (0.53, 0.74), (0.50, 0.80), (0.56, 0.83), (0.585, 0.87), (0.56, 0.91), (0.49, 0.91), (0.475, 0.88), (0.47, 0.70), (0, 0.66)], IRON(), (x, y, 0), 72)
    for s in (-1, 1):
        ball('lug', (0.05, 0.07, 0.07), (x + s * 0.575, y - 0.06, 0.74), IRON()); torus('handle', 0.115, 0.024, (x + s * 0.615, y - 0.09, 0.64), IRON(), (pi / 2, 0, s * 0.5))
    for a in (0.6, 2.54, 4.71): rod('foot', (x + 0.36 * cos(a), y - 0.36 * sin(a), 0.30), (x + 0.44 * cos(a), y - 0.44 * sin(a), 0.0), 0.085, 0.055, IRON())
    stew = mat('stew', (0.62, 0.15, 0.004), 0.16, noise=((0.40, 0.07, 0.002), 4, (1, 1, 1)), bump=0.4, coat=1, emit=0)
    b = stew.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, 0.25, 0.0, 1); b.inputs['Emission Strength'].default_value = 0.22
    lathe('stew', [(0, STEW_Z), (0.3, STEW_Z), (0.475, STEW_Z + 0.004)], stew, (x, y, 0), 48)
    veg = [mat('carrot', (0.80, 0.16, 0.01), 0.35, coat=0.6), mat('potato', (0.75, 0.42, 0.12), 0.4, coat=0.6), leaf_m()]
    for i in range(15):
        a = random.random() * 6.28; r = 0.40 * math.sqrt(random.random()); box('veg', (0.075, 0.06, 0.05), (x + r * cos(a), y + r * sin(a), STEW_Z + 0.004), veg[i % 3], (random.random(), random.random(), a), 0.014)
    for i in range(12): BUBBLES.append((ball('bubble', 1, (x, y, STEW_Z), stew), i))
    logm = mat('log', (0.16, 0.065, 0.03), 0.8, noise=((0.05, 0.02, 0.012), 8, (1, 1, 6)), bump=0.8); end = mat('logend', (0.55, 0.30, 0.13), 0.7)
    for i, (a, l) in enumerate(((0.25, 0.95), (-0.35, 0.95), (1.5, 0.8), (0.95, 0.8))):
        d = V((cos(a), sin(a), 0)); c = V((x, y - 0.12, 0.075 + 0.035 * i)); rod('log', c - d * l / 2, c + d * l / 2, 0.075, 0.068, logm); rod('end', c - d * (l / 2 + 0.004), c + d * (l / 2 + 0.004), 0.06, 0.055, end)
    for i in range(11):
        a = pi + pi * i / 10; flame(x + 0.40 * cos(a), y + 0.34 * sin(a), 0.08, random.uniform(0.17, 0.30))
    for i in range(6): flame(x + random.uniform(-0.3, 0.3), y + random.uniform(-0.1, 0.25), 0.08, 0.26)
    FIRE = [lamp((x + 0.1, y - 0.62, 0.22), 30, (1, 0.34, 0.07), 0.16), lamp((x, y + 0.1, 1.18), 4, (1, 0.50, 0.16), 0.25), lamp((x + 0.62, y - 0.25, 0.25), 13, (1, 0.34, 0.07), 0.12)]
def leaf_m(): return mat('leaf', (0.09, 0.16, 0.035), 0.7)

# ---------------------------------------------------------------- Figur
def limb_prims(P):
    R = REST
    return {
        'torso': smin([ell(P, (0, -0.03, 0.70), (0.49, 0.41, 0.42)), ell(P, (0, 0, 1.02), (0.40, 0.31, 0.27)), ell(P, (0, 0, 1.22), (0.27, 0.25, 0.2))], 0.06),
        'uR': cap(P, R['sR'], R['eR'], 0.155, 0.14), 'fR': cap(P, R['eR'], R['hR'], 0.145, 0.125),
        'uL': cap(P, R['sL'], R['eL'], 0.155, 0.14), 'fL': cap(P, R['eL'], R['hL'], 0.145, 0.125),
        'root': np.minimum(cap(P, (-0.23, 0, 0.40), (-0.25, 0.0, 0.14), 0.19, 0.15), cap(P, (0.23, 0, 0.40), (0.25, 0.0, 0.14), 0.19, 0.15)),
        'tail0': cap(P, TAIL[0], TAIL[1], 0.09, 0.17), 'tail1': cap(P, TAIL[1], TAIL[2], 0.17, 0.20), 'tail2': cap(P, TAIL[2], TAIL[3], 0.20, 0.03),
    }
def armature():
    ad = bpy.data.armatures.new('Skelett'); ob = bpy.data.objects.new('Skelett', ad); col.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode='EDIT')
    ends = {'torso': (V((0, 0, 0.4)), NECK), 'root': (V((0, 0, 0)), V((0, 0, 0.3)))}
    for n in BONES:
        b = ad.edit_bones.new(n)
        if n in ends: b.head, b.tail = ends[n]
        else: m = RM[n]; b.head = m.translation; b.tail = m.translation + m.col[1].to_3d() * 0.4
    bpy.ops.object.mode_set(mode='OBJECT')
    for p in ob.pose.bones: p.rotation_mode = 'QUATERNION'
    return ob
def skin(o, v, rig):
    d = limb_prims(v[:, None, :]); W = np.stack([np.exp(-np.maximum(d[n][:, 0], -0.02) / 0.028) for n in BONES], 1); W /= W.sum(1, keepdims=True)
    for i, n in enumerate(BONES):
        g = o.vertex_groups.new(name=n); idx = np.nonzero(W[:, i] > 0.01)[0]
        for k in idx: g.add([int(k)], float(W[k, i]), 'REPLACE')
    md = o.modifiers.new('rig', 'ARMATURE'); md.object = rig
def group(o, name, w):
    g = o.vertex_groups.new(name=name)
    for k in np.nonzero(w > 0.01)[0]: g.add([int(k)], float(min(1, w[k])), 'REPLACE')
def fur_mat(name, rgb, tip):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); h = nt.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'
    hi = nt.nodes.new('ShaderNodeHairInfo'); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
    mx.inputs[6].default_value = (*rgb, 1); mx.inputs[7].default_value = (*tip, 1)
    nt.links.new(hi.outputs['Intercept'], mx.inputs['Factor']); nt.links.new(mx.outputs[2], h.inputs['Color'])
    h.inputs['Roughness'].default_value = 0.42; h.inputs['Radial Roughness'].default_value = 0.55
    nt.links.new(h.outputs[0], out.inputs[0]); return m
def fur(o, name, vg, length, count, m, flow, child=26, clump=0.55, rad=0.0035, lvg=None):
    if GREY: return
    if m.name not in o.data.materials: o.data.materials.append(m)
    md = o.modifiers.new(name, 'PARTICLE_SYSTEM'); ps = md.particle_system; s = ps.settings; s.name = name
    s.type = 'HAIR'; s.use_advanced_hair = True; s.count = count; s.hair_step = 4; ps.seed = 3
    n = V((0, 0, 1)); s.hair_length = length; s.normal_factor = length / 4 * 0.75; s.object_align_factor = V(flow) * length / 4; s.factor_random = length / 4 * 0.22
    s.emit_from = 'FACE'; s.use_modifier_stack = False; s.distribution = 'RAND'; s.use_emit_random = True
    ps.vertex_group_density = vg
    if lvg: ps.vertex_group_length = lvg
    s.child_type = 'INTERPOLATED'; s.rendered_child_count = child; s.child_percent = 2; s.clump_factor = clump; s.clump_shape = 0.2
    s.roughness_1 = 0.012; s.roughness_1_size = 0.4; s.roughness_endpoint = 0.012; s.child_length = 1
    s.root_radius = 1.0; s.tip_radius = 0.12; s.radius_scale = rad; s.render_step = 4; s.display_step = 2
    s.material = list(o.data.materials).index(m) + 1

def character():
    dark = mat('skin_dark', DARK, 0.9); tan = mat('skin_tan', TAN, 0.8); black = mat('black', (0.008, 0.006, 0.010), 0.18, coat=1)
    white = mat('eyewhite', (0.86, 0.83, 0.78), 0.12, coat=1); cloth = mat('cloth', (0.72, 0.66, 0.60), 0.85, sss=0.1, noise=((0.62, 0.55, 0.50), 3, (1, 1, 1)), bump=0.12)
    pad = mat('pad', (0.27, 0.135, 0.085), 0.55, sss=0.15); claw = mat('claw', (0.03, 0.02, 0.025), 0.25, coat=1); pink = mat('pink', (0.55, 0.12, 0.12), 0.6, sss=0.3)
    rig = armature()
    fd = None if GREY else fur_mat('fur_dark', (0.030, 0.011, 0.008), (0.17, 0.066, 0.034)); ft = None if GREY else fur_mat('fur_tan', (0.33, 0.15, 0.075), (0.74, 0.43, 0.24))
    if GREY:  # Kloetze je Knochen
        g = {}
        for n in BONES:
            e = empty('G_' + n); g[n] = e
        box('g', (0.86, 0.68, 0.72), (0, 0, 0.72), dark, bevel=0.08, parent=g['torso']); box('g', (0.72, 0.5, 0.3), (0, 0, 1.08), dark, bevel=0.06, parent=g['torso'])
        box('apron', (0.62, 0.06, 0.62), (0, -0.37, 0.72), cloth, bevel=0.02, parent=g['torso'])
        for n, w in (('uR', 0.24), ('uL', 0.24), ('fR', 0.21), ('fL', 0.21)): box('g', (w, 0.45, w), (0, 0.23, 0), dark, bevel=0.03, parent=g[n])
        for i, w in enumerate((0.18, 0.30, 0.22)): box('g', (w, 0.42, w), (0, 0.2, 0), dark, bevel=0.04, parent=g[f'tail{i}'])
        for s in (-1, 1): box('g', (0.26, 0.26, 0.34), (s * 0.24, 0, 0.26), dark, bevel=0.03, parent=g['root']); box('g', (0.30, 0.5, 0.16), (s * 0.25, -0.12, 0.08), tan, bevel=0.03, parent=g['root'])
        box('g', (0.95, 0.75, 0.72), (0, 0.02, 0.38), dark, bevel=0.1, parent=HEAD); box('g', (0.46, 0.42, 0.24), (0, -0.48, 0.28), tan, bevel=0.05, parent=HEAD); box('g', (0.18, 0.1, 0.11), (0, -0.72, 0.37), black, bevel=0.03, parent=HEAD)
        JAW.location = (0, -0.18, 0.18); box('g', (0.38, 0.38, 0.09), (0, -0.22, -0.05), tan, bevel=0.02, parent=JAW)
        for s, l in ((-1, LID[0]), (1, LID[1])):
            ball('eye', 0.13, (s * 0.19, -0.36, 0.52), white, HEAD); ball('pup', 0.05, (s * 0.19 - 0.035, -0.475, 0.51), black, HEAD); l.location = (s * 0.19, -0.36, 0.52); lid(l, dark)
            o = rod('ear', (s * 0.34, 0.05, 0.66), (s * 0.44, 0.06, 1.06), 0.17, 0.02, dark, HEAD, 4)
        HAT.location = (0, 0.02, 0.74); rod('g', (0, 0, 0), (0, 0, 0.26), 0.30, 0.32, cloth, HAT, 16); rod('g', (0, 0, 0.26), (0, 0, 0.6), 0.44, 0.38, cloth, HAT, 16)
        for e in (FISTR, FISTL): box('g', (0.24, 0.24, 0.22), (0, 0, 0), tan, bevel=0.03, parent=e)
        spoon(); return rig, g
    # --- Koerper
    def body(P): d = limb_prims(P); return smin([d[n] for n in BONES], 0.045)
    o, v = sdf_mesh('Koerper', body, (-1.35, -0.62, 0.0), (1.35, 1.05, 1.55), 0.02, dark); skin(o, v, rig)
    d = limb_prims(v[:, None, :]); near = min; T = d['torso'][:, 0]; arms = np.minimum.reduce([d[n][:, 0] for n in ('uR', 'uL', 'fR', 'fL')])
    fore = np.minimum(d['fR'][:, 0], d['fL'][:, 0]); wrist = np.minimum(np.linalg.norm(v - np.array(REST['hR']), axis=1), np.linalg.norm(v - np.array(REST['hL']), axis=1))
    x, y, z = v.T
    apr = (T < 0.03) & (y < 0.12) & (z > 0.30) & (z < 1.06) & (np.abs(x) < apron_w(z) - 0.03) & (arms > 0.03)
    tail2 = (d['tail2'][:, 0] < 0.03) & (z > 0.93)
    group(o, 'dark', (~apr & ~tail2 & (z > 0.10) & (wrist > 0.15)).astype(float)); group(o, 'tan', tail2.astype(float))
    group(o, 'len', np.where(np.minimum.reduce([d['tail0'][:, 0], d['tail1'][:, 0], d['tail2'][:, 0]]) < 0.03, 1.0, np.where(fore < 0.03, 0.26, np.where(arms < 0.02, 0.42, np.where(z > 1.1, 0.7, 0.5)))))
    fur(o, 'fell', 'dark', 0.17, 9500, fd, (0, 0.10, -0.95), lvg='len'); fur(o, 'spitze', 'tan', 0.17, 1500, ft, (0, 0.1, 0.8), lvg='len')
    # --- Schuerze: Schale um den Torso
    def shell(P, off, th, region): return np.maximum(np.abs(limb_prims(P)['torso'] - off) - th, region)
    def apron(P):
        X, Y, Z = P[..., 0], P[..., 1], P[..., 2]
        r1 = np.maximum.reduce([np.abs(X) - apron_w(Z), 0.30 - Z, Z - 1.02, Y - 0.12])
        r2 = np.maximum.reduce([np.abs(np.abs(X) - 0.21) - 0.045, 0.98 - Z, Z - 1.35, Y - 0.10]); r3 = np.abs(Z - 0.80) - 0.035
        return np.minimum.reduce([shell(P, 0.055, 0.010, np.minimum(r1, r2)), shell(P, 0.062, 0.012, r3)])
    ap_, va = sdf_mesh('Schuerze', apron, (-0.7, -0.6, 0.25), (0.7, 0.6, 1.45), 0.0125, cloth); skin_rigid(ap_, 'torso', rig)
    def pocket(P):
        X, Y, Z = P[..., 0], P[..., 1], P[..., 2]; q = np.hypot(np.maximum(np.abs(X) - 0.15, 0), np.maximum(np.abs(Z - 0.60) - 0.07, 0)) - 0.05
        return shell(P, 0.074, 0.008, np.maximum(q, Y))
    pk, _ = sdf_mesh('Tasche', pocket, (-0.3, -0.62, 0.4), (0.3, 0.0, 0.8), 0.01, cloth); skin_rigid(pk, 'torso', rig)
    for k in (ap_, pk):
        sm = k.modifiers.new('s', 'SMOOTH'); sm.iterations = 6; sm.factor = 0.5
    # --- Fuesse
    root = empty('ROOT')
    for s in (-1, 1):
        ff, vf = sdf_mesh('Fuss', lambda P: smin([ell(P, (s * 0.26, -0.10, 0.095), (0.165, 0.24, 0.10))] + [ell(P, (s * 0.26 + dx, -0.30, 0.085), (0.075, 0.12, 0.08)) for dx in (-0.11, 0, 0.11)], 0.018), (s * 0.26 - 0.3, -0.5, -0.02), (s * 0.26 + 0.3, 0.25, 0.3), 0.0125, pad, root)
        group(ff, 'tan', (vf[:, 2] > 0.05).astype(float)); fur(ff, 'fuss', 'tan', 0.035, 1500, ft, (0, -0.5, -0.3), 14, 0.3, 0.003)
        for dx in (-0.11, 0, 0.11): rod('Kralle', (s * 0.26 + dx, -0.39, 0.10), (s * 0.26 + dx, -0.49, 0.04), 0.030, 0.004, claw, root, 12)
    # --- Kopf (Ursprung am Hals)
    def hprims(P): return [ell(P, (0, 0.03, 0.43), (0.49, 0.42, 0.40)), ell(P, (-0.33, -0.05, 0.27), (0.22, 0.25, 0.23)), ell(P, (0.33, -0.05, 0.27), (0.22, 0.25, 0.23)), ell(P, (0, -0.42, 0.29), (0.25, 0.27, 0.135)), ell(P, (0, -0.52, 0.33), (0.13, 0.17, 0.09))]
    sock = lambda P: np.minimum(ell(P, (-0.19, -0.37, 0.52), (0.135,) * 3), ell(P, (0.19, -0.37, 0.52), (0.135,) * 3))
    hd, vh = sdf_mesh('Kopf', lambda P: np.maximum(smin(hprims(P), 0.05), -sock(P)), (-0.7, -0.85, -0.05), (0.7, 0.6, 0.95), 0.016, dark, HEAD)
    x, y, z = vh.T; s0 = sock(vh[:, None, :])[:, 0]
    muz = (hprims(vh[:, None, :])[3][:, 0] < 0.035) | (hprims(vh[:, None, :])[4][:, 0] < 0.03)
    tanm = (s0 > 0.012) & (muz | ((y < -0.12) & (z < 0.36 + 0.10 * np.abs(x))))
    sm_ = np.array([(0, -0.70, 0.262), (0.12, -0.645, 0.205), (0.23, -0.50, 0.225), (0.285, -0.36, 0.295)]); ax_ = np.stack([np.abs(x), y, z], 1)
    mouth_ = np.min([cap(ax_, sm_[i], sm_[i + 1], 0, 0) for i in range(3)], 0) < 0.030; tanm &= ~mouth_
    long_ = (np.abs(x) > 0.30) & (z < 0.52) & (y > -0.22); dk = ~tanm & ~mouth_ & (s0 > 0.012)
    group(hd, 'dark', dk.astype(float)); group(hd, 'tan', tanm.astype(float))
    group(hd, 'len', np.where(long_, 1.0, np.where(muz, 0.10, np.where(s0 < 0.09, 0.2, np.where(y < -0.2, 0.36, 0.6)))))
    fur(hd, 'kopf', 'dark', 0.20, 5200, fd, (0, 0.85, -0.45), 28, lvg='len'); fur(hd, 'gesicht', 'tan', 0.20, 4200, ft, (0, 0.55, -0.6), 24, 0.45, 0.003, lvg='len')
    ball('Nase', (0.105, 0.075, 0.075), (0, -0.70, 0.385), black, HEAD); ball('NaseGlanz', (0.03, 0.012, 0.014), (-0.03, -0.765, 0.42), white, HEAD)
    iris = mat('iris', (0.45, 0.20, 0.03), 0.15, coat=1)
    for s, l in ((-1, LID[0]), (1, LID[1])):
        c = V((s * 0.19, -0.37, 0.52)); ball('Auge', 0.128, c, white, HEAD); look = V((-0.30, -1, -0.12)).normalized()
        q = V((0, 0, 1)).rotation_difference(look)
        for r, off, m in ((0.070, 0.114, iris), (0.046, 0.1205, black)):
            k = ball('Pupille', (r, r, 0.016), c + look * off, m, HEAD); k.rotation_mode = 'QUATERNION'; k.rotation_quaternion = q
        SPARK.append(ball('Glanz', 0.014, c + (look + V((0.18, 0, 0.26))).normalized() * 0.130, mat('spark', (1, 1, 1), emit=2.5), HEAD))
        l.location = c; lid(l, mat('lid', (0.13, 0.058, 0.036), 0.75))
        br, vb = sdf_mesh('Braue', lambda P: cap(P, (s * 0.10, -0.42, 0.735), (s * 0.29, -0.34, 0.70), 0.034, 0.02), (s * 0.19 - 0.2, -0.55, 0.6), (s * 0.19 + 0.2, -0.25, 0.8), 0.012, black, HEAD)
        group(br, 'all', np.ones(len(vb))); fur(br, 'braue', 'all', 0.05, 500, fur_mat(f'fur_brow{s}', (0.006, 0.004, 0.005), (0.03, 0.018, 0.016)), (s * 1.0, 0.2, 0.1), 16, 0.3, 0.003)
        # Ohren
        ear, ve = sdf_mesh('Ohr', lambda P: np.maximum(smin([cap(P, (s * 0.33, 0.06, 0.70), (s * 0.45, 0.07, 1.10), 0.155, 0.015)], 0.02), -cap(P, (s * 0.33, -0.10, 0.74), (s * 0.43, -0.04, 1.02), 0.105, 0.02)), (s * 0.4 - 0.32, -0.2, 0.5), (s * 0.4 + 0.32, 0.3, 1.2), 0.014, dark, HEAD)
        inner = cap(ve[:, None, :], (s * 0.33, -0.10, 0.74), (s * 0.43, -0.04, 1.02), 0.105, 0.02)[:, 0] < 0.004
        ear.data.materials.append(pink)
        for p in ear.data.polygons:
            if all(inner[i] for i in p.vertices): p.material_index = 1
        group(ear, 'out', (~inner).astype(float)); fur(ear, 'ohr', 'out', 0.06, 1100, fd, (0, 0.2, 0.8), 18, 0.4, 0.003)
        tube('Laecheln', [(s * 0.02, -0.690, 0.262), (s * 0.12, -0.645, 0.205), (s * 0.23, -0.50, 0.225), (s * 0.285, -0.36, 0.295)], 0.015, black, HEAD)
        rod('Zahn', (s * 0.155, -0.625, 0.225), (s * 0.15, -0.64, 0.135), 0.030, 0.004, mat('tooth', (0.85, 0.78, 0.65), 0.25, coat=1), HEAD, 14)
    tube('Nasenrinne', [(0, -0.735, 0.33), (0, -0.715, 0.265)], 0.008, black, HEAD)
    JAW.location = (0, -0.16, 0.20)
    jw, vj = sdf_mesh('Kiefer', lambda P: smin([ell(P, (0, -0.24, -0.02), (0.205, 0.27, 0.085)), ell(P, (0, -0.02, -0.02), (0.24, 0.2, 0.1))], 0.04), (-0.32, -0.6, -0.2), (0.32, 0.25, 0.15), 0.013, mat('mouth', (0.10, 0.008, 0.016), 0.4), JAW)
    group(jw, 'low', (vj[:, 2] < 0.012).astype(float)); fur(jw, 'kiefer', 'low', 0.045, 1700, ft, (0, 0.5, -0.6), 20, 0.4, 0.003)
    ton = ball('Zunge', (0.115, 0.20, 0.035), (0, -0.24, 0.055), mat('tongue', (0.62, 0.10, 0.11), 0.3, sss=0.3, coat=0.5), JAW); ton.name = 'Zunge'
    lick = ball('Schleck', (0.07, 0.035, 0.105), (-0.16, -0.665, 0.265), mat('tongue', (0.62, 0.10, 0.11)), HEAD, (0.1, 0.5, 0.2)); lick.name = 'Schleck'
    # --- Muetze
    HAT.location = (0, 0.03, 0.77); HAT.rotation_mode = 'XYZ'
    def hat(P):
        puffs = [ell(P, (0.27 * cos(a), 0.27 * sin(a), 0.46 + 0.02 * sin(3 * a)), (0.215, 0.215, 0.20)) for a in np.arange(7) * 2 * pi / 7 + 0.3]
        return smin(puffs + [ell(P, (0, 0, 0.56), (0.27, 0.27, 0.22)), cap(P, (0, 0, 0.1), (0, 0, 0.36), 0.265, 0.29)], 0.022)
    h_, _ = sdf_mesh('Muetze', hat, (-0.6, -0.6, -0.2), (0.6, 0.6, 0.9), 0.016, cloth, HAT); sm = h_.modifiers.new('s', 'SMOOTH'); sm.iterations = 3
    lathe('Band', [(0.0, 0.0), (0.285, 0), (0.30, 0.01), (0.31, 0.20), (0.30, 0.215), (0.0, 0.215)], cloth, (0, 0, -0.03), 64, HAT)
    # --- Faeuste: Finger greifen um die z-Achse, Handgelenk liegt auf +x
    for e in (FISTR, FISTL):
        fs, vf = sdf_mesh('Faust', lambda P: smin([ell(P, (0.035, 0, 0), (0.115, 0.105, 0.125))] + [cap(P, (0.02, -0.095, dz), (-0.095, -0.05, dz), 0.040, 0.036) for dz in (-0.085, -0.028, 0.028, 0.085)] + [cap(P, (0.03, 0.09, 0.06), (-0.08, 0.055, 0.07), 0.042, 0.036)], 0.012), (-0.2, -0.2, -0.2), (0.22, 0.2, 0.2), 0.0085, pad, e)
        group(fs, 'back', (vf[:, 0] > 0.03).astype(float)); fur(fs, 'faust', 'back', 0.022, 700, fd, (-0.7, 0, 0), 18, 0.4, 0.003)
    spoon(); return rig, {'root': root}

def apron_w(z): return np.where(z < 0.80, 0.40, 0.40 - (np.clip(z, 0.80, 1.1) - 0.80) * 0.62)
def skin_rigid(o, bone, rig):
    g = o.vertex_groups.new(name=bone); g.add(list(range(len(o.data.vertices))), 1, 'REPLACE'); md = o.modifiers.new('rig', 'ARMATURE'); md.object = rig
def lid(parent, m):
    def f(b):
        bmesh.ops.create_uvsphere(b, u_segments=32, v_segments=20, radius=0.147); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z < -0.002], context='VERTS')
    bm_obj('Lid', f, m, True, parent)
    if not GREY: torus('Lidrand', 0.145, 0.008, (0, 0, 0), mat('black', (0.008, 0.006, 0.010), 0.18, coat=1), parent=parent)
def spoon():
    w = mat('spoonwood', (0.36, 0.16, 0.06), 0.5, noise=((0.20, 0.08, 0.035), 6, (6, 6, 1)), bump=0.3)
    rod('Stiel', (0, 0, -0.17), (0, 0, 0.44), 0.030, 0.021, w, SPOON)
    if GREY: ball('Kelle', (0.10, 0.045, 0.13), (0, 0, 0.53), w, SPOON); return
    sdf_mesh('Kelle', lambda P: np.maximum(ell(P, (0, 0, 0.54), (0.098, 0.052, 0.135)), -ell(P, (0, -0.045, 0.545), (0.080, 0.050, 0.112))), (-0.15, -0.12, 0.35), (0.15, 0.12, 0.72), 0.007, w, SPOON)
    s = ball('Sauce', (0.074, 0.022, 0.10), (0, -0.018, 0.54), mat('sauce', (0.85, 0.22, 0.02), 0.12, coat=1, emit=0.25), SPOON); s.name = 'Sauce'

# ---------------------------------------------------------------- Bewegung setzen
def key(o, M, f):
    l, q, s = M.decompose(); o.rotation_mode = 'QUATERNION'; o.location, o.rotation_quaternion, o.scale = l, q, s
def grip(p, d, toward):
    """Greifrahmen: z = Loeffelachse, x zeigt zum Unterarm."""
    z = d.normalized(); x = (toward - z * toward.dot(z)).normalized(); return Matrix.Translation(p) @ Matrix((x, z.cross(x), z)).transposed().to_4x4()
def apply(f, rig, parts):
    p = frame_pose(f); M = pose_mats(p)
    for n in BONES:
        D = M[n] @ RM[n].inverted(); b = rig.pose.bones[n]; b.matrix_basis = b.bone.matrix_local.inverted() @ D @ b.bone.matrix_local
        if GREY: key(parts[n], M[n], f)
    if not GREY: key(parts['root'], M['root'], f)
    key(HEAD, p['head'], f); hp, d = p['spoon']
    key(FISTR, grip(hp, d, p['eR'] - hp), f)
    # Kelle oeffnet sich zur Kamera
    z = d; x = V((0, -1, 0.25)); y = (x - z * x.dot(z)).normalized(); key(SPOON, Matrix.Translation(hp) @ Matrix(((-y).cross(z), -y, z)).transposed().to_4x4(), f)
    fl = p['hL'] - p['eL']; key(FISTL, grip(p['hL'], p['body'].to_3x3() @ V((0.2, -1, 0.25)), -fl), f)
    JAW.rotation_mode = 'XYZ'; JAW.rotation_euler = (0.52 * p['jaw'], 0, 0)
    HAT.rotation_mode = 'XYZ'; HAT.rotation_euler = (-0.06, p['hat'], 0)
    for l in LID: l.rotation_mode = 'XYZ'; l.rotation_euler = (math.radians(-52 + 150 * p['lid']), 0, 0)
    for o in SPARK: o.hide_render = p['lid'] > 0.3
    o = bpy.data.objects.get('Schleck')
    if o: k = p['yum']; o.hide_render = k < 0.1; o.scale = (0.07, 0.035, 0.105 * max(k, 0.05)); o.location.x = -0.16 - 0.05 * sin(2 * pi * 1.1 * p['t'])
    t = f / N * 2 * pi
    for i, (o, ph) in enumerate(FLAMES): o.scale = (1 + 0.10 * sin(5 * t + ph), 1, 0.92 + 0.22 * sin(9 * t + ph * 3)); o.rotation_euler = (0, 0.12 * sin(7 * t + ph * 2), 0)
    for o, i in BUBBLES:
        c = (3 + i % 3) * f / N + i * 0.37; u = c % 1; n = int(c) % (3 + i % 3); a = n * 2.4 + i * 1.9; r = 0.38 * math.sqrt(((n * 7 + i * 5) % 11 + 1) / 12)
        q = (0.025 + 0.012 * (i % 4)) * min(1, u * 1.5) * (0 if u > 0.93 else 1) + 1e-4
        o.location = (POT.x + r * cos(a), POT.y + r * sin(a), STEW_Z); o.scale = (q, q, q * 0.85)
    if FIRE:
        k = 1 + 0.10 * sin(9 * t) + 0.06 * sin(17 * t + 1); FIRE[0].data.energy = 30 * k; FIRE[2].data.energy = 13 * k

# ---------------------------------------------------------------- Aufbau
kitchen(); cauldron(); rig, parts = character()
cam = bpy.data.cameras.new('cam'); cam.lens = 55; co = bpy.data.objects.new('cam', cam); col.objects.link(co); sc.camera = co
co.location = (0.12, -7.95, 2.25); aim(co, (0.02, 0, 1.27))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
if GREY:
    bg.inputs[0].default_value = (0.55, 0.60, 0.70, 1); bg.inputs[1].default_value = 0.55
    k = lamp((-3.5, -5, 5), 700, (1, 0.96, 0.9), 2.5, 'AREA'); aim(k, (0, 0, 1))
else:
    bg.inputs[0].default_value = (0.10, 0.07, 0.20, 1); bg.inputs[1].default_value = 0.35
    k = lamp((-2.8, -4.2, 3.3), 150, (1, 0.70, 0.42), 1.6, 'AREA'); aim(k, (0.6, 0, 1.3))      # warmes Hauptlicht
    r = lamp((3.4, 1.3, 3.0), 130, (0.42, 0.40, 1.0), 1.0, 'AREA'); aim(r, (0.9, 0, 1.4))      # kuehle Kante
    e = lamp((-1.4, 1.5, 2.4), 60, (1, 0.45, 0.16), 0.8, 'AREA'); aim(e, (0.8, 0, 1.5))         # warme Kante
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = A.samples or (12 if GREY else 40)
cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'
cy.max_bounces = 5; cy.diffuse_bounces = 2; cy.glossy_bounces = 2; cy.transmission_bounces = 4; cy.transparent_max_bounces = 4; cy.sample_clamp_indirect = 3; cy.caustics_reflective = cy.caustics_refractive = False
sc.cycles_curves.shape = 'RIBBONS'
sc.view_settings.view_transform = 'Standard' if GREY else 'AgX'
if not GREY: sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = 0.55
W, H = map(int, A.size.split('x')); sc.render.resolution_x, sc.render.resolution_y = W, H
sc.render.image_settings.file_format = 'PNG'; sc.render.use_persistent_data = False
if A.crop:
    R = sc.render; R.use_border = R.use_crop_to_border = True; R.border_min_x, R.border_max_x, R.border_min_y, R.border_max_y = map(float, A.crop.split(','))
frames = [] if A.frames == '-' else [int(x) for x in A.frames.split(',')] if A.frames else list(range(0, N, 2)) + list(range(1, N, 2)) if A.step == 1 else list(range(0, N, A.step))
i, n = map(int, A.part.split('/')); frames = frames[i::n]
os.makedirs(A.out, exist_ok=True)
for f in frames:
    fp = os.path.join(A.out, f'{f:04d}.png')
    if not A.frames and os.path.exists(fp): continue
    apply(f, rig, parts); bpy.context.view_layer.update(); sc.render.filepath = fp; bpy.ops.render.render(write_still=True)
if A.save:  # ganze Bewegung als Keyframes einbacken, damit die Datei in Blender normal abspielbar ist
    obs = [HEAD, HAT, JAW, SPOON, FISTR, FISTL, *LID, *parts.values()] + [o for o, _ in FLAMES + BUBBLES]
    hid = SPARK + [o for o in [bpy.data.objects.get('Schleck')] if o]
    sc.frame_start, sc.frame_end, sc.render.fps = 1, N, 24
    for f in range(N + 1):
        apply(f, rig, parts)
        for o in obs + hid:
            for ch in ('location', 'rotation_quaternion' if o.rotation_mode == 'QUATERNION' else 'rotation_euler', 'scale'): o.keyframe_insert(ch, frame=f + 1)
        for o in hid: o.keyframe_insert('hide_render', frame=f + 1)
        for b in rig.pose.bones:
            for ch in ('location', 'rotation_quaternion', 'scale'): b.keyframe_insert(ch, frame=f + 1)
    sc.render.filepath = '//render/'; sc.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A.save), compress=True)
