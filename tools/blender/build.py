"""Build the Peak Solutions blueprint models in Blender, one GLB per device.

Run headless (tools/build-models.sh does this and regenerates js/models/*.js):
    blender --background --python tools/blender/build.py -- <out_dir> [device ...] [--preview <dir>] [--blend]

With no device named, every device in peak/devices is built. Each device is
built in an empty scene and written to <out_dir>/<device>.glb.
    --preview <dir>   also render pictures of each device built: assembled and
                      pulled apart along its mounts, from two sides
    --blend           also save <out_dir>/<device>.blend, to look at in Blender
                      (the Python modules stay the source: edits to a .blend
                      are not read back)
"""

import importlib
import os
import sys

sys.dont_write_bytecode = True                                 # no __pycache__ folders in the repo
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy                                                     # noqa: E402
from peak import lib, preview                                  # noqa: E402
from peak.devices import ALL, BENCH                         # noqa: E402

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
shots = None
if "--preview" in args:
    i = args.index("--preview")
    shots = args[i + 1]
    del args[i:i + 2]
blend = "--blend" in args
args = [a for a in args if a != "--blend"]
out = args[0] if args else os.getcwd()
names = args[1:] or [n for n in ALL if n not in BENCH and os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "peak", "devices", n + ".py"))]
unknown = [n for n in names if n not in ALL]
if unknown:
    sys.exit(f"Unknown device(s): {', '.join(unknown)}. Known: {', '.join(ALL)}")
os.makedirs(out, exist_ok=True)
bpy.context.preferences.filepaths.save_version = 0             # no .blend1 backup files

for name in names:
    lib.reset()
    grp = importlib.import_module(f"peak.devices.{name}").build()
    if grp.name != name:
        sys.exit(f"peak/devices/{name}.py must name its group '{name}', not '{grp.name}'")
    print(f"PARTS {name}: {lib.stats(grp)}")
    size = lib.export(os.path.join(out, f"{name}.glb"))
    print(f"EXPORTED {os.path.join(out, name + '.glb')} {size} bytes")
    if blend:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(os.path.join(out, f"{name}.blend")))
    if shots:
        preview.render(grp, shots)
