"""
Renders the pop-art comic intro: each panel scene (app/export.js ?comic=N)
is rendered in Blender with Freestyle ink outlines, then turned into a
comic print with flattened colours and Ben-Day halftone dots. The sound
effects ("BRRRUMM!", "KLING!") are lettered as separate transparent images
so the game can pop them in.

Usage: python comic.py <glbDir> <outDir> [--samples N]
Output: <outDir>/panel-<n>.webp, sfx-<name>.webp
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont  # noqa: E402

import blender_common as bc  # noqa: E402

W, H = 900, 1100
FONT = os.path.join(os.path.dirname(__file__), '../../node_modules/@expo-google-fonts/lilita-one/400Regular/LilitaOne_400Regular.ttf')

# camera (three.js coords): position, target, lens (mm)
PANELS = {
    1: ((21.0, 2.6, 25.5), (10.0, 1.6, 13.0), 30),
    2: ((15.6, 1.5, 17.2), (12.9, 1.05, 13.6), 34),
    3: ((13.2, 2.2, 13.4), (10.0, 1.1, 9.6), 28),
    4: ((25.0, 15.0, 27.0), (7.0, 0.0, 6.5), 30),
}
SFX = {
    'brumm': ('BRRRUMM!', '#ffe14a', '#ff5a3a'),
    'kling': ('KLING!', '#fff27a', '#ffa21a'),
    'huii': ('HUIII!', '#c8f4ff', '#7a8aff'),
    'tadaa': ('TADAAA!', '#ffe14a', '#ff4a8a'),
}


def three_to_blender(p):
    return Vector((p[0], -p[2], p[1]))


def setup_panel(n):
    pos, target, lens = PANELS[n]
    sc = bpy.context.scene
    data = bpy.data.cameras.new('ComicCam')
    data.lens = lens
    data.clip_end = 300
    cam = bpy.data.objects.new('ComicCam', data)
    sc.collection.objects.link(cam)
    cam.location = three_to_blender(pos)
    d = three_to_blender(target) - cam.location
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    sc.render.resolution_x = W
    sc.render.resolution_y = H


def setup_ink():
    sc = bpy.context.scene
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = 'ABSOLUTE'
    sc.render.line_thickness = 2.6
    vl = bpy.context.view_layer
    vl.use_freestyle = True
    fs = vl.freestyle_settings
    ls = fs.linesets[0] if fs.linesets else fs.linesets.new('Ink')
    ls.select_by_visibility = True
    ls.select_by_edge_types = True
    ls.select_silhouette = True
    ls.select_border = True
    ls.select_crease = True
    ls.select_external_contour = True
    fs.crease_angle = math.radians(130)
    if ls.linestyle is None:
        ls.linestyle = bpy.data.linestyles.new('Ink')
    ls.linestyle.color = (0.04, 0.02, 0.08)
    ls.linestyle.thickness = 2.6


def pop_art(src, dst):
    """Flatten colours, boost saturation and print Ben-Day dots in the shadows."""
    img = Image.open(src).convert('RGB')
    img = ImageEnhance.Color(img).enhance(1.45)
    img = ImageEnhance.Contrast(img).enhance(1.12)
    flat = img.filter(ImageFilter.MedianFilter(3)).quantize(colors=28, method=Image.Quantize.MEDIANCUT).convert('RGB')
    lum = flat.convert('L')
    dots = Image.new('RGBA', flat.size, (0, 0, 0, 0))
    dr = ImageDraw.Draw(dots)
    step = 9
    px = flat.load()
    lp = lum.load()
    for yy in range(0, H, step):
        off = (yy // step) % 2 * step / 2
        for xx in range(int(off), W, step):
            l = lp[xx, yy] / 255
            if l > 0.62:
                continue
            r = (0.62 - l) / 0.62 * step * 0.55
            c = px[xx, yy]
            dark = tuple(int(v * 0.45) for v in c) + (200,)
            dr.ellipse((xx - r, yy - r, xx + r, yy + r), fill=dark)
    out = flat.convert('RGBA')
    out.alpha_composite(dots)
    # thick black panel border
    ImageDraw.Draw(out).rectangle((0, 0, W - 1, H - 1), outline=(10, 6, 20, 255), width=10)
    out.convert('RGB').save(dst, quality=86, method=6)


def letter_sfx(key, dst):
    text, fill_a, fill_b = SFX[key]
    font = ImageFont.truetype(FONT, 150)
    pad = 60
    l, t, r, b = font.getbbox(text)
    tw, th = r - l, b - t
    w, h = tw + pad * 2 + 80, th + pad * 2 + 80
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # starburst behind the word
    cx, cy = w / 2, h / 2
    pts = []
    for i in range(28):
        a = i / 28 * math.tau
        rad = (0.52 if i % 2 else 0.36) * (w if abs(math.cos(a)) > 0.5 else h) * 0.95
        pts.append((cx + math.cos(a) * rad * (w / max(w, h)) * 1.0, cy + math.sin(a) * rad * 0.62))
    d.polygon(pts, fill=fill_b, outline=(10, 6, 20), width=8)
    # gradient lettering with a fat ink outline and a drop shadow
    d.text((cx + 8, cy + 10), text, font=font, anchor='mm', fill=(10, 6, 20), stroke_width=14, stroke_fill=(10, 6, 20))
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).text((cx, cy), text, font=font, anchor='mm', fill=255)
    grad = Image.new('RGBA', (w, h))
    gd = ImageDraw.Draw(grad)
    ca = tuple(int(fill_a[i:i + 2], 16) for i in (1, 3, 5))
    cb = (255, 255, 255)
    for yy in range(h):
        k = yy / h
        gd.line((0, yy, w, yy), fill=tuple(int(cb[i] * (1 - k) * 0.35 + ca[i] * (0.65 + k * 0.35)) for i in range(3)) + (255,))
    d.text((cx, cy), text, font=font, anchor='mm', fill=(10, 6, 20), stroke_width=12, stroke_fill=(10, 6, 20))
    img.paste(grad, (0, 0), mask)
    img = img.rotate(-6, resample=Image.BICUBIC, expand=True)
    img.save(dst, quality=90, method=6)


def main():
    a = sys.argv[1:]
    samples = 40
    if '--samples' in a:
        i = a.index('--samples')
        samples = int(a[i + 1])
        a = a[:i] + a[i + 2:]
    glb_dir, out = a
    os.makedirs(out, exist_ok=True)
    for key in SFX:
        letter_sfx(key, os.path.join(out, f'sfx-{key}.webp'))
    for n in PANELS:
        bc.reset()
        objs = bc.import_model(os.path.join(glb_dir, f'comic-{n}.glb'))
        bc.soften(objs, bevel=0.015)
        bc.setup_render(samples, transparent=False)
        bc.setup_lights({'key': '#e0d8ff', 'sky': '#6a58b0', 'sky_strength': 1.5, 'moon_energy': 2.8, 'angle': 18})
        setup_panel(n)
        setup_ink()
        raw = os.path.join(out, f'raw-{n}.png')
        bpy.context.scene.render.filepath = raw
        bpy.ops.render.render(write_still=True)
        pop_art(raw, os.path.join(out, f'panel-{n}.webp'))
        os.remove(raw)
        print(f'[panel {n}] done')


if __name__ == '__main__':
    main()
