"""
Preview render of a whole exported hotel (look development).
Usage: python preview.py <model.glb> <out.png> [size] [samples]
"""
import sys
import os

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402
import blender_common as bc  # noqa: E402

model, out = sys.argv[1], sys.argv[2]
size = int(sys.argv[3]) if len(sys.argv) > 3 else 1200
samples = int(sys.argv[4]) if len(sys.argv) > 4 else 64

bc.reset()
objs = bc.import_model(model)
bc.soften(objs)
bc.setup_render(samples, transparent=True)
from render_hotel import LIGHTS  # noqa: E402
bc.setup_lights(LIGHTS[os.environ.get('HOTEL', 'nachtruh')])
# glTF (x, y, z) -> Blender (x, -z, y): hotel centre around x 9, z 9
bc.make_camera((7.5, -9.0, 0.0), float(os.environ.get('SCALE', 30)))
sc = bpy.context.scene
sc.render.resolution_x = size
sc.render.resolution_y = size
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
print('rendered', out)
