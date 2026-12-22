"""Gemeinsamer Baukasten fuer alle Blender-Szenen: Material, Grundformen, weiche SDF-Koerper, Fell, Licht, Render."""
import math, random, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector, Quaternion
from skimage.measure import marching_cubes

GREY = len(sys.argv) > 1 and sys.argv[1] == 'grey'  # Greybox-Stufe: alles in Graustufen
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

def empty(name, parent=None):
    o = bpy.data.objects.new(name, None); o.rotation_mode = 'QUATERNION'; col.objects.link(o); o.parent = parent; return o

# ---------------------------------------------------------------- Feuer und Licht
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


# ---------------------------------------------------------------- Fell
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


def render_setup(samples):
    sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = samples
    cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'
    cy.max_bounces = 5; cy.diffuse_bounces = 2; cy.glossy_bounces = 2; cy.transmission_bounces = 4; cy.transparent_max_bounces = 4; cy.sample_clamp_indirect = 3; cy.caustics_reflective = cy.caustics_refractive = False
    sc.cycles_curves.shape = 'RIBBONS'
    sc.view_settings.view_transform = 'Standard' if GREY else 'AgX'
    if not GREY: sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = 0.55
