"""Pictures of a built device, for looking at while modelling.

render(grp, out_dir) writes four PNGs: the device assembled, and pulled apart
along its mounts (every part moved out by its own `ex`), each from the front
quarter and from the rear quarter. They are quick Workbench renders: white
solids with a dark outline, the line objects drawn as thin tubes (black seams,
grey panel lines and fastener rows, blue signal lanes). The site draws the
same geometry more finely; these are for checking shape, proportion, detail
and which way each part goes on.
"""

import math
import os

import bpy
from mathutils import Vector

VIEWS = {"front": Vector((1.0, -1.35, 0.8)), "rear": Vector((-1.0, 1.35, 0.7))}
LINE_COLOUR = {"seam": (0.02, 0.02, 0.02, 1), "panel": (0.45, 0.45, 0.45, 1), "rivet": (0.3, 0.3, 0.3, 1),
               "lane": (0.1, 0.35, 1.0, 1), "led": (0.1, 0.35, 1.0, 1)}
LINE_WEIGHT = {"seam": 1.0, "panel": 0.6, "rivet": 0.7, "lane": 0.9, "led": 0.9}


def _corners(objs):
    pts = []
    for o in objs:
        pts += [o.matrix_world @ Vector(c) for c in o.bound_box]
    return pts


def _tubes(ob, radius, colour, coll):
    """A curve object that draws an edges-only mesh as thin tubes."""
    cu = bpy.data.curves.new(ob.name + "_tubes", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 0
    for e in ob.data.edges:
        sp = cu.splines.new("POLY")
        sp.points.add(1)
        for k, vi in enumerate(e.vertices):
            sp.points[k].co = (*ob.data.vertices[vi].co, 1.0)
    tube = bpy.data.objects.new(cu.name, cu)
    coll.objects.link(tube)
    tube.parent = ob
    tube.color = colour
    return tube


def render(grp, out_dir, size=(1500, 1050), apart=1.0):
    os.makedirs(out_dir, exist_ok=True)
    sc = bpy.context.scene
    coll = sc.collection
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("white")
    world.color = (1, 1, 1)
    sc.world = world
    sh = sc.display.shading
    sh.light = "STUDIO"
    sh.color_type = "OBJECT"
    sh.show_object_outline = True
    sh.object_outline_color = (0, 0, 0)
    sh.show_cavity = True
    sh.cavity_type = "BOTH"
    sc.display.render_aa = "8"

    kids = list(grp.children)
    solids = [o for o in kids if "__" not in o.name]
    bpy.context.view_layer.update()
    span = max((max(c[i] for c in _corners(solids)) - min(c[i] for c in _corners(solids))) for i in range(3))
    for o in kids:
        kind = o.name.split("__")[1] if "__" in o.name else ""
        if kind.startswith("dark"):
            o.color = (0.08, 0.08, 0.08, 1)
        elif kind.startswith("detail"):
            o.color = (0.9, 0.9, 0.9, 1)
        elif kind:
            key = next((k for k in LINE_COLOUR if kind.startswith(k)), "panel")
            _tubes(o, span * 0.0009 * LINE_WEIGHT[key], LINE_COLOUR[key], coll)
        else:
            o.color = (1, 1, 1, 1)

    cam = bpy.data.objects.new("preview_cam", bpy.data.cameras.new("preview_cam"))
    coll.objects.link(cam)
    sc.camera = cam
    cam.data.type = "ORTHO"
    cam.data.clip_start, cam.data.clip_end = 0.01, span * 40

    def shoot(tag):
        bpy.context.view_layer.update()
        pts = _corners(solids)
        centre = sum(pts, Vector()) / len(pts)
        for name, direction in VIEWS.items():
            d = direction.normalized()
            cam.location = centre + d * span * 12
            cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
            bpy.context.view_layer.update()
            inv = cam.matrix_world.inverted()
            local = [inv @ p for p in pts]
            wide = max(abs(p.x) for p in local) * 2
            tall = max(abs(p.y) for p in local) * 2
            cam.data.ortho_scale = max(wide, tall * size[0] / size[1]) * 1.08
            sc.render.filepath = os.path.join(out_dir, f"{grp.name}_{tag}_{name}.png")
            bpy.ops.render.render(write_still=True)
            print("PREVIEW", sc.render.filepath)

    shoot("assembled")
    moved = []
    for o in solids:
        ex = Vector(o.get("ex", (0, 0, 0))) * apart
        if ex.length_squared == 0:
            continue
        for k in kids:
            if k is o or k.name.startswith(o.name + "__"):
                k.location += ex
                moved.append((k, ex))
    shoot("apart")
    for k, ex in moved:
        k.location -= ex
