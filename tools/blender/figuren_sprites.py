"""Freigestellte Spielfiguren aus denselben Modellen wie im Hotelbild.

  python figuren_sprites.py final <ordner> [--part i/n] [--only name,name] [--samples 20]
Alle Figuren haben denselben Massstab: 320x400 Pixel = 2.0 x 2.5 Einheiten, Fuesse 12 Pixel ueber dem unteren Rand.
"""
import argparse, os
from kit import *
import figuren as F

ap = argparse.ArgumentParser(); ap.add_argument('mode'); ap.add_argument('out'); ap.add_argument('--part', default='0/1'); ap.add_argument('--only'); ap.add_argument('--samples', type=int, default=20)
A = ap.parse_args(); os.makedirs(A.out, exist_ok=True)
GUESTS = {'gespenst': (F.GEIST, None), 'poltergeist': (F.GRUEN, 'schlaf'), 'banshee': (F.ROSA, 'schleife'), 'graf': (F.LILA, 'zylinder'), 'ritter': (F.BLAU, 'helm'), 'koenigin': (F.GELB, 'krone')}
POSES = {'muede': ('muede', 'runter', (0.06, 0, 0)), 'schlaf': ('schlaf', 'runter', (0, 0.10, 0)), 'froh': ('froh', 'winken', (0, 0, 0.12)), 'buh': ('buh', 'hoch', (0.05, 0, 0))}
jobs = {f'{g}-{p}': (lambda c=c, h=h, q=q: F.ghost((0, 0, 0), q[2], 1.0, c, q[0], q[1], h)) for g, (c, h) in GUESTS.items() for p, q in POSES.items()}
jobs |= {'knochenbert': lambda: F.skeleton((0, 0, 0), (0, 0, -0.12)), 'kathi': lambda: F.witch((0, 0, 0), (0, 0, 0.12)), 'modrine': lambda: F.zombie((0, 0, 0), (0, 0, 0.2)), 'sonnenschein': lambda: F.sunny((0, 0, 0), (0, 0, -0.35)), 'sonnenschein-angst': lambda: F.sunny((0, 0, 0), (0, 0, 0.3), scared=True)}
jobs |= {f'{k}{"-angst" if a else ""}': (lambda k=k, a=a: F.mensch(k, rot=(0, 0, 0.12), angst=a)) for k in F.MENSCHEN for a in (False, True)}
jobs |= {'dieb': lambda: F.dieb((0, 0, 0), (0, 0, 0.35)), 'poltergeist-wild': lambda: F.ghost((0, 0, 0), (0, 0.12, 0.1), 1.0, F.GRUEN, 'buh', 'winken', 'schlaf')}
from burg_figuren import BILDER
jobs |= BILDER  # Bewohner von Burg Dracula

cam = bpy.data.cameras.new('Kamera'); co = bpy.data.objects.new('Kamera', cam); col.objects.link(co); sc.camera = co
cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36; cam.lens = 36 * 24 / 2.5; co.location = (0, -24, 1.6); co.rotation_euler = (pi / 2, 0, 0); cam.shift_y = (1.25 - 0.075 - 1.6) / 2.5
w = bpy.data.worlds.new('Welt'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.42, 0.44, 0.62, 1); bg.inputs[1].default_value = 0.75
for loc, e, c, s in (((-3, -5, 5), 330, (1, 0.93, 0.84), 2), ((4, -4, 2), 110, (0.75, 0.72, 1), 2), ((2, 5, 4), 260, (0.6, 0.5, 1), 1.5)): l = lamp(loc, e, c, s, 'AREA'); aim(l, (0, 0, 0.9))
render_setup(A.samples); sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.render.resolution_x, sc.render.resolution_y = 320, 400
keep = set(bpy.data.objects); i, n = map(int, A.part.split('/')); only = list(BILDER) if A.only == 'burg' else A.only and A.only.split(',')
for k, (name, make) in enumerate((k, v) for k, v in jobs.items() if not only or k in only):
    if k % n != i: continue
    make(); sc.render.filepath = os.path.abspath(f'{A.out}/{name}.png'); bpy.ops.render.render(write_still=True)
    for o in set(bpy.data.objects) - keep: bpy.data.objects.remove(o, do_unlink=True)
