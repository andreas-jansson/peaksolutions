"""The miniature world of styles/10-small-world: every device at home in its own
place, seen from one corner. Writes the picture and where each place is in it."""
import json
import math
import os
import random

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

import studio as st
from studio import Device, area, camera, mat, put, shoot, world

rnd = random.Random(7)


def build(out, draft):
    st.reset(40 if draft else 150, film=False, view="Standard", look="None", exposure=-0.12)
    s = bpy.context.scene
    M = {
        "sea": mat("sea", "a9cdee", 0, 0.5, bevel=0), "grass": mat("grass", "bfe0c8", 0, 0.8), "grass2": mat("grass2", "a5d1b4", 0, 0.8), "white": mat("white", "fbfcff", 0, 0.5), "snow": mat("snow", "ffffff", 0, 0.7),
        "rock": mat("rock", "8b9ac0", 0, 0.75), "rock2": mat("rock2", "7484b0", 0, 0.75), "road": mat("road", "4a5373", 0, 0.7), "blue": mat("blue", "2f49ff", 0, 0.4), "ink": mat("ink", "1b2140", 0, 0.45), "pink": mat("pink", "ff9dc0", 0, 0.5),
        "lilac": mat("lilac", "c4b8ff", 0, 0.5), "sky": mat("sky", "dcebfb", 0, 0.5), "tree": mat("tree", "2f8f78", 0, 0.8), "tree2": mat("tree2", "55b093", 0, 0.8), "trunk": mat("trunk", "6b5a74", 0, 0.8), "steel": mat("steel", "c6cde0", 0.6, 0.35),
        "glass": mat("glass", "8fd0ff", 0, 0.1, coat=1), "lit": mat("lit", "fff3b0", 0, 0.5, emit="fff0a0", power=1.2, bevel=0),
    }

    OFF = [0, 0]                                                       # shifts everything placed from here on

    def done(o, m, bev=0.0):
        o.location.x += OFF[0]
        o.location.y += OFF[1]
        put(o, M[m])
        if bev:
            b = o.modifiers.new("b", "BEVEL")
            b.width, b.segments = bev, 3
        return o

    def box(x, y, z, w, d, h, m, bev=0.05, rz=0.0):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=(0, 0, rz))
        o = bpy.context.object
        o.scale = (w, d, h)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        return done(o, m, min(bev, w / 2.1, d / 2.1, h / 2.1))

    def cyl(x, y, z, r, h, m, bev=0.03, n=48, r2=None):
        if r2 is None:
            bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=n, location=(x, y, z + h / 2))
        else:
            bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, vertices=n, location=(x, y, z + h / 2))
        o = bpy.context.object
        st.smooth([o])
        return done(o, m, bev)

    def tree(x, y, z=0.5, k=1.0):
        k *= rnd.uniform(0.8, 1.25)
        cyl(x, y, z, 0.05 * k, 0.22 * k, "trunk", 0, 8)
        m = rnd.choice(["tree", "tree", "tree2"])
        for i in range(3):
            cyl(x, y, z + (0.16 + 0.26 * i) * k, (0.34 - 0.08 * i) * k, 0.42 * k, m, 0, 9, 0.0)

    def island(x, y, w, d, top="grass", r=0.9):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, 0))
        for zz, hh, mm, grow in ((-0.55, 0.62, "white", 0.0), (0.07, 0.43, top, -0.08)):
            bpy.ops.mesh.primitive_plane_add(size=1, location=(x, y, zz))
            o = bpy.context.object
            o.scale = (w + grow, d + grow, 1)
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
            v = o.modifiers.new("v", "BEVEL")
            v.affect, v.width, v.segments = "VERTICES", r, 12
            e = o.modifiers.new("s", "SOLIDIFY")
            e.thickness, e.offset = hh, 1
            b = o.modifiers.new("b", "BEVEL")
            b.width, b.segments, b.limit_method, b.angle_limit = 0.06, 3, "ANGLE", 1.0
            o.location.x += OFF[0]
            o.location.y += OFF[1]
            put(o, M[mm])
        bpy.data.objects.remove(next(o for o in bpy.data.objects if o.name.startswith("Cube") and o.dimensions.length < 1.8 and not o.data.materials))

    def path(pts, w=0.62):
        """A causeway between islands with a cable down the middle."""
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            L, a = math.hypot(x1 - x0, y1 - y0), math.atan2(y1 - y0, x1 - x0)
            box((x0 + x1) / 2, (y0 + y1) / 2, 0.2, L + w, w, 0.22, "white", 0.06, a)
            box((x0 + x1) / 2, (y0 + y1) / 2, 0.42, L + 0.1, 0.09, 0.05, "blue", 0.02, a)
        for x, y in pts:
            cyl(x, y, 0.3, 0.2, 0.2, "white")
            cyl(x, y, 0.48, 0.09, 0.05, "blue")

    PLACES = {}

    def place(name, x, y, z=0.8):
        PLACES[name] = Vector((x + OFF[0], y + OFF[1], z))

    LOOK = {k: M[v] for k, v in {"skin": "white", "dark": "ink", "glass": "glass", "steel": "steel", "gold": "lilac", "chip": "ink", "pcb": "blue", "rubber": "ink", "white": "white", "accent": "blue", "component": "steel"}.items()}

    def device(name, x, y, k, rz, z=0.5, lift=0.0, x_rot=0.0, look=None):
        from shoot_kinds import dress
        d = Device(name, lines=0.0014 if name != "car" else 0.001)
        d.glow = 1.2
        dress(d, {**LOOK, "line": mat("wl", "b7bfd6", 0, 0.8, bevel=0), "darkline": M["ink"], **(look or {})})
        d.turn(rz, x=x_rot, scale=k)
        low = d.low()
        d.turn(rz, x=x_rot, scale=k, at=(x + OFF[0], y + OFF[1], z - low + lift))
        return d

    # the sea
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.55))
    put(bpy.context.object, M["sea"])

    # cables between the places
    path([(-8.5, 6), (-8.5, 1), (0, 1), (0, 8.5)]); path([(0, 1), (8.5, 1), (8.5, 6)]); path([(-8.5, 1), (-8.5, -5)]); path([(8.5, 1), (8.5, -5)]); path([(0, 1), (0, -8.5)]); path([(-3.4, -8.5), (0, -8.5), (3.4, -8.5)])

    # the mountain, with the mark at its foot
    island(0, 1, 6.6, 6.0)
    n = 90
    verts, faces = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            u, v = i / n * 2 - 1, j / n * 2 - 1
            r = max(abs(u), abs(v)) * 0.35 + math.hypot(u, v) * 0.65
            a = math.atan2(v, u)
            ridge = 0.12 * math.cos(3 * a + 0.8) + 0.07 * math.cos(7 * a + 2) + 0.05 * math.cos(13 * a)
            h = max(0, 1 - r * (1.12 + ridge)) ** 1.18 * 5.2
            h2 = max(0, 1 - math.hypot(u - 0.42, v + 0.3) * 2.3) ** 1.1 * 2.4
            verts.append((u * 2.7, v * 2.5 + 1.25, 0.46 + max(h, h2) + (0.09 * rnd.random() if max(h, h2) > 0.1 else 0)))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    me = bpy.data.meshes.new("mountain")
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new("mountain", me)
    bpy.context.scene.collection.objects.link(o)
    for m in ("grass", "rock", "rock2", "snow"):
        me.materials.append(M[m])
    for p in me.polygons:
        z = p.center.z
        p.material_index = 3 if z > 3.3 + 0.5 * math.sin(p.center.x * 5) + 0.3 * math.sin(p.center.y * 7) else 0 if z < 0.7 else 1 if p.index % 3 else 2
    dec = o.modifiers.new("d", "DECIMATE")
    dec.ratio = 0.09
    mk = Device("mark", lines=0)
    mk.paint(lambda p: M["white"] if p == "plinth" else M["ink"])
    mk.turn(24, scale=0.95)
    mk.turn(24, scale=0.95, at=(1.9, -1.2, 0.5 - mk.low()))
    for k, (x, y, z) in enumerate([(-1.75, -0.35, 1.25), (-0.95, 0.15, 2.45), (-0.2, 0.75, 3.75)]):   # the three assignments, up the mountain
        cyl(x, y, z - 0.5, 0.035, 1.6, "ink", 0, 10)
        box(x + 0.3, y - 0.0, z + 0.72, 0.56, 0.03, 0.34, "blue", 0.0, -0.2)
    place("record", -0.95, 0.15, 2.9); place("peak", 1.9, -1.2, 1.2)

    # the airfield
    island(-8.5, 6, 8.2, 6.4)
    box(-8.5, 5.1, 0.5, 7.4, 2.5, 0.04, "road", 0.02)
    for i in range(7):
        box(-11.4 + i * 0.95, 5.1, 0.54, 0.5, 0.09, 0.012, "white", 0)
    for i in range(6):
        box(-11.95, 4.15 + i * 0.38, 0.54, 0.45, 0.16, 0.012, "white", 0)
    for i in range(3):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.95, depth=1.7, vertices=40, location=(-11.1 + i * 2.05, 8.0, 0.5), rotation=(math.pi / 2, 0, 0))
        done(bpy.context.object, "white", 0.03)
        cyl(-11.1 + i * 2.05, 7.13, 0.5, 0.0, 0.01, "ink", 0)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.76, depth=0.06, vertices=40, location=(-11.1 + i * 2.05, 7.14, 0.5), rotation=(math.pi / 2, 0, 0))
        done(bpy.context.object, "lilac")
    cyl(-5.4, 7.9, 0.5, 0.32, 2.1, "white"); cyl(-5.4, 7.9, 2.6, 0.42, 0.55, "glass", 0.03, 8, 0.6); cyl(-5.4, 7.9, 3.15, 0.66, 0.12, "white")
    device("jet", -8.2, 5.15, 2.25, 8, z=0.62)
    place("jet", -8.2, 5.15, 1.1)

    # the flying field
    island(0, 8.6, 6.4, 5.0)
    cyl(0, 8.4, 0.5, 1.55, 0.08, "white"); cyl(0, 8.4, 0.58, 1.3, 0.01, "blue", 0); cyl(0, 8.4, 0.585, 1.18, 0.01, "white", 0)
    device("drone", 0, 8.4, 1.5, 30, z=0.6, lift=1.15)
    for x, y, r in ((-2.4, 9.4, 0.4), (2.35, 7.4, -0.5), (2.3, 10.1, 0.9)):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.55, minor_radius=0.075, location=(x, y, 1.5), rotation=(math.pi / 2, 0, r))
        st.smooth([bpy.context.object]); done(bpy.context.object, "pink")
        cyl(x, y, 0.5, 0.05, 0.45, "ink", 0)
    place("drone", 0, 8.4, 2.1)

    # the radio hill
    island(8.5, 6, 6.4, 6.0)
    cyl(8.7, 6.2, 0.45, 1.9, 0.5, "grass2", 0.2, 64, 1.2)
    for a in (0.8, 2.9, 5.0):
        x0, y0 = 8.7 + 0.95 * math.cos(a), 6.2 + 0.95 * math.sin(a)
        for k in range(1):
            p0, p1 = Vector((x0, y0, 0.8)), Vector((8.7 + 0.16 * math.cos(a), 6.2 + 0.16 * math.sin(a), 4.4))
            bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=(p1 - p0).length, location=(p0 + p1) / 2, rotation=(p1 - p0).to_track_quat("Z", "Y").to_euler())
            done(bpy.context.object, "white")
    for zz, rr in ((1.7, 0.75), (2.6, 0.54), (3.5, 0.34)):
        bpy.ops.mesh.primitive_torus_add(major_radius=rr, minor_radius=0.035, location=(8.7, 6.2, zz), major_segments=3, rotation=(0, 0, 0.8))
        done(bpy.context.object, "blue")
    device("radio", 8.7, 6.2, 1.75, 8, z=3.35)
    box(6.5, 4.2, 0.5, 1.1, 0.8, 0.7, "white"); box(6.5, 4.2, 1.2, 1.25, 0.95, 0.12, "blue")
    place("radio", 8.7, 6.2, 5.2)

    OFF[:] = [-1.1, 0]
    # the car park
    island(-8.5, -5, 7.4, 6.2)
    box(-8.5, -5, 0.5, 6.4, 4.8, 0.04, "road", 0.02)
    for i in range(5):
        box(-11.2 + i * 1.75, -3.75, 0.54, 0.07, 2.0, 0.012, "white", 0)
    device("car", -7.8, -5.6, 1.75, 12, z=0.54, look={"skin": M["white"], "dark": M["lilac"]})
    for x, y in ((-10.35, -3.8), (-8.6, -3.8), (-5.1, -3.8)):
        m = rnd.choice(["pink", "sky", "white", "lilac"])
        box(x, y, 0.62, 0.95, 1.75, 0.38, m, 0.14); box(x, y + 0.08, 0.95, 0.82, 1.0, 0.36, "glass", 0.14)
        for sx in (-0.46, 0.46):
            for sy in (-0.55, 0.55):
                bpy.ops.mesh.primitive_cylinder_add(radius=0.19, depth=0.12, location=(x + sx, y + sy, 0.73), rotation=(0, math.pi / 2, 0)); done(bpy.context.object, "ink")
    place("car", -7.8, -5.6, 1.4)

    OFF[:] = [1.1, 0]
    # the plaza
    island(8.5, -5, 7.0, 6.2, "white")
    for i, r in enumerate((2.7, 2.25, 1.8)):
        cyl(8.5, -4.8, 0.5 + i * 0.14, r, 0.14, ("lilac", "sky", "white")[i], 0.03, 80)
    device("speaker", 8.5, -4.8, 1.75, 6, z=0.94)
    for x, y in ((6.0, -7.2), (7.4, -7.6), (11.2, -7.0)):
        box(x, y, 0.5, 0.9, 0.28, 0.24, "blue")
    place("speaker", 8.5, -4.8, 1.8)

    OFF[:] = [0, -1.1]
    # the workshop: four halls (services), and the line the work goes along (process)
    island(-3.4, -7.8, 5.2, 5.0)
    for i in range(4):
        x, y = -4.75 + (i % 2) * 2.35, -6.75 - (i // 2) * 1.75
        h = (1.25, 0.95, 0.8, 1.1)[i]
        box(x, y, 0.5, 1.95, 1.15, h, ("white", "sky", "lilac", "white")[i], 0.07)
        box(x, y, 0.5 + h, 2.05, 1.25, 0.1, ("blue", "ink", "blue", "pink")[i], 0.04)
        for k in range(4):
            box(x - 0.68 + k * 0.45, y - 0.585, 0.78, 0.24, 0.03, 0.3, "lit", 0)
        cyl(x + 0.55, y + 0.25, 0.6 + h, 0.12, 0.5, "white")
    place("services", -3.5, -7.4, 1.6)
    for i in range(4):
        cyl(-5.3 + i * 1.25, -9.75, 0.5, 0.36, 0.16 + i * 0.16, "white"); cyl(-5.3 + i * 1.25, -9.75, 0.66 + i * 0.16, 0.24, 0.04, "blue")
    place("process", -3.4, -9.75, 0.9)

    # the house: come in
    island(3.4, -7.8, 4.4, 4.4)
    box(3.4, -7.4, 0.5, 1.9, 1.5, 1.1, "white", 0.04)
    me = bpy.data.meshes.new("roof")
    w, dd, hh = 1.15, 0.95, 0.85
    me.from_pydata([(-w, -dd, 0), (w, -dd, 0), (w, dd, 0), (-w, dd, 0), (-w, 0, hh), (w, 0, hh)], [], [(0, 1, 5, 4), (3, 4, 5, 2), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)])
    o = bpy.data.objects.new("roof", me); o.location = (3.4, -7.4, 1.6); s.collection.objects.link(o); done(o, "ink", 0.03)
    box(3.4, -8.17, 0.5, 0.42, 0.04, 0.78, "blue", 0.01)
    for x in (2.8, 4.0):
        box(x, -8.17, 0.92, 0.4, 0.04, 0.38, "lit", 0)
    box(4.37, -7.4, 0.95, 0.04, 0.6, 0.38, "lit", 0)
    cyl(4.9, -9.1, 0.5, 0.045, 0.62, "ink", 0, 10); box(4.9, -9.1, 1.1, 0.26, 0.42, 0.28, "blue", 0.08)
    box(3.4, -9.0, 0.5, 0.5, 1.5, 0.03, "white", 0)
    place("contact", 3.4, -7.6, 1.5)

    OFF[:] = [0, 0]
    for cx, cy, w, dd, k in ((-8.5, 6, 3.8, 2.9, 9), (0, 8.6, 2.9, 2.2, 7), (8.5, 6, 2.9, 2.7, 13), (-9.6, -5, 3.4, 2.8, 7), (9.6, -5, 3.2, 2.8, 5), (-3.4, -8.9, 2.3, 2.2, 5), (3.4, -8.9, 1.9, 1.9, 7), (0, 1, 3.0, 2.7, 13)):
        for _ in range(k):                                              # along the edges, where nothing stands
            if rnd.random() < 0.5:
                x, y = cx + rnd.choice((-1, 1)) * w * rnd.uniform(0.92, 1), cy + rnd.uniform(-1, 1) * dd * 0.9
            else:
                x, y = cx + rnd.uniform(-1, 1) * w * 0.9, cy + rnd.choice((-1, 1)) * dd * rnd.uniform(0.92, 1)
            if min(math.hypot(x - 1.9, y + 1.2), math.hypot(x - 3.4, y + 10.2)) > 1.25:
                tree(x, y, 0.48, 0.95)
    world("cfe3ff", 0.62)
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy, sun.angle, sun.color = 3.1, 0.06, (1, 0.97, 0.93)
    so = bpy.data.objects.new("sun", sun); so.rotation_euler = (math.radians(48), 0, math.radians(18)); s.collection.objects.link(so)
    d = 80
    el, az = math.radians(35.26), math.radians(-62)
    at = Vector((0, 0.6, 1.2))
    camera(tuple(at + Vector((d * math.cos(el) * math.cos(az), d * math.cos(el) * math.sin(az), d * math.sin(el)))), to=tuple(at), ortho=31)
    w, h = (1200, 750) if draft else (4800, 3000)
    s.render.resolution_x, s.render.resolution_y = w, h
    bpy.context.view_layer.update()
    pos = {k: [round(q.x, 4), round(1 - q.y, 4)] for k, v in PLACES.items() for q in [world_to_camera_view(s, s.camera, v)]}
    os.makedirs(f"{out}/10-small-world/img", exist_ok=True)
    open(f"{out}/10-small-world/img/places.json", "w").write(json.dumps(pos))
    print("PLACES", json.dumps(pos))
    shoot(f"{out}/10-small-world/img/world.webp", w, h, quality=84)
