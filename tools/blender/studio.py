"""A photo studio for the Peak Solutions models: path-traced pictures of the
devices in different materials, for the pages in styles/.

This module is the kit (loading a device, taking it apart, materials, lights,
camera, output); tools/blender/shoot.py holds the pictures themselves.
"""
import math
import os
import sys

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LANES = {"c": ["2b5bff", "1f74f5", "1489e6", "0a96d6"], "p": ["7a3ff2", "9a3fe8"], "j": ["00968a", "009b77", "0a9d62", "1f9e4e"]}


def lin(h):
    """'#rrggbb' as the linear colour Blender works in."""
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


def reset(samples=64, film=True, view="AgX", look="AgX - Medium High Contrast", exposure=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    p = bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type = "METAL"
    p.get_devices()
    for d in p.devices:
        d.use = d.type == "METAL"
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "GPU"
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.03
    s.cycles.use_denoising = True
    s.cycles.denoiser = "OPENIMAGEDENOISE"
    s.cycles.max_bounces = 12
    s.cycles.transparent_max_bounces = 24
    s.cycles.transmission_bounces = 12
    s.render.film_transparent = film
    s.render.use_persistent_data = True
    s.view_settings.view_transform = view
    try:
        s.view_settings.look = look
    except TypeError:
        pass
    s.view_settings.exposure = exposure
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    return s


def world(color="ffffff", strength=0.3):
    bg = bpy.context.scene.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = lin(color)
    bg.inputs[1].default_value = strength


# ---------- materials ----------
_mats = {}


def mat(name, color="cccccc", metal=0.0, rough=0.5, bevel=0.006, emit=None, power=0.0, glass=0.0, ior=1.45, coat=0.0, alpha=1.0, noise=0.0, sheen=0.0, thin=False):
    key = (name, color, metal, rough, emit, power, glass, coat, alpha, bevel)
    m = _mats.get(key)
    try:
        if m:
            m.name
            return m
    except ReferenceError:
        pass
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(color)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["IOR"].default_value = ior
    b.inputs["Transmission Weight"].default_value = glass
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.08
    b.inputs["Sheen Weight"].default_value = sheen
    b.inputs["Alpha"].default_value = alpha
    if emit:
        b.inputs["Emission Color"].default_value = lin(emit)
        b.inputs["Emission Strength"].default_value = power
    if bevel and not glass:
        n = nt.nodes.new("ShaderNodeBevel")
        n.samples = 4
        n.inputs["Radius"].default_value = bevel
        nt.links.new(n.outputs[0], b.inputs["Normal"])
    if noise:
        t = nt.nodes.new("ShaderNodeTexNoise")
        t.inputs["Scale"].default_value = 180
        r = nt.nodes.new("ShaderNodeMapRange")
        r.inputs[3].default_value = max(0.02, rough - noise)
        r.inputs[4].default_value = rough + noise
        nt.links.new(t.outputs[0], r.inputs[0])
        nt.links.new(r.outputs[0], b.inputs["Roughness"])
    _mats[key] = m
    return m


# ---------- a device ----------
class Device:
    """One model, scaled so that it fits in a sphere of radius 1 round the origin."""

    def __init__(self, name, lines=0.0011, lanes=True):
        self.name = name
        self.glow = 6.0                                                # how bright the SERDES lanes are
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "assets/models", name + ".glb"))
        objs = [o for o in bpy.data.objects if o not in before]
        solids = [o for o in objs if o.type == "MESH" and "__" not in o.name]
        extra = [o for o in objs if o.type == "MESH" and "__" in o.name]
        bpy.context.view_layer.update()
        worldm = {o: o.matrix_world.copy() for o in objs}
        pts = [worldm[o] @ v.co for o in solids for v in o.data.vertices]
        lo = Vector([min(p[i] for p in pts) for i in range(3)])
        hi = Vector([max(p[i] for p in pts) for i in range(3)])
        c = (lo + hi) / 2
        self.s = 1 / max((p - c).length for p in pts)
        norm = Matrix.Scale(self.s, 4) @ Matrix.Translation(-c)
        self.root = bpy.data.objects.new(name + "_root", None)
        bpy.context.scene.collection.objects.link(self.root)
        self.parts, self.lines, self.details, self.darks, self.lanes = {}, [], [], [], []
        for o in solids:
            short = o.name.split("_", 1)[1]
            o.parent = self.root
            o.matrix_parent_inverse = Matrix()
            o.matrix_world = norm @ worldm[o]
            self.parts[short] = o
        bpy.context.view_layer.update()
        for o in extra:
            owner, kind = o.name.split("_", 1)[1].split("__", 1)
            p = self.parts.get(owner)
            if not p:
                bpy.data.objects.remove(o)
                continue
            m = norm @ worldm[o]
            if kind.startswith("rivet") or (not lanes and kind.startswith("lane")):
                bpy.data.objects.remove(o)
                continue
            o.parent = p
            o.matrix_parent_inverse = Matrix()
            o.matrix_world = m
            if kind.startswith("dark"):
                self.darks.append(o)
            elif kind.startswith("detail"):
                self.details.append((owner, o))
            elif kind.startswith(("seam", "panel", "led", "lane")):
                r = lines if kind.startswith(("seam", "panel")) else 0.0021
                if r <= 0:
                    bpy.data.objects.remove(o)
                    continue
                cu = self.to_curve(o, r / (m.to_scale().x or 1))
                (self.lanes if kind.startswith(("lane", "led")) else self.lines).append((kind, cu, owner))
        for o in objs:
            try:
                if o.type == "EMPTY" and not o.children:
                    bpy.data.objects.remove(o)
            except ReferenceError:
                pass
        bpy.context.view_layer.update()
        self.home, self.ex, self.seq, self.mid = {}, {}, {}, {}
        for n, o in self.parts.items():
            for poly in o.data.polygons:
                poly.use_smooth = True
            self.home[n] = o.matrix_world.copy()
            e = o.get("ex")
            self.ex[n] = Vector(list(e) if e is not None else (0, 0, 0)) * self.s
            q = o.get("seq")
            self.seq[n] = tuple(q) if q is not None else (0, 1)
            vs = [o.matrix_world @ Vector(b) for b in o.bound_box]
            self.mid[n] = sum(vs, Vector()) / 8
        smooth([*self.parts.values(), *[o for _, o in self.details]])

    @staticmethod
    def to_curve(o, r):
        me = o.data
        cu = bpy.data.curves.new(o.name, "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = r
        cu.bevel_resolution = 1
        adj = {}
        for e in me.edges:
            a, b = e.vertices
            adj.setdefault(a, []).append(b)
            adj.setdefault(b, []).append(a)
        used = set()
        starts = [v for v, n in adj.items() if len(n) != 2] + list(adj)
        for s0 in starts:
            for nxt in adj[s0]:
                if (min(s0, nxt), max(s0, nxt)) in used:
                    continue
                chain, a, b = [s0], s0, nxt
                while True:
                    used.add((min(a, b), max(a, b)))
                    chain.append(b)
                    step = [k for k in adj[b] if (min(b, k), max(b, k)) not in used]
                    if len(adj[b]) != 2 or not step:
                        break
                    a, b = b, step[0]
                sp = cu.splines.new("POLY")
                sp.points.add(len(chain) - 1)
                for i, v in enumerate(chain):
                    sp.points[i].co = (*me.vertices[v].co, 1)
        n = bpy.data.objects.new(o.name + "_c", cu)
        bpy.context.scene.collection.objects.link(n)
        n.parent = o.parent
        n.matrix_parent_inverse = Matrix()
        bpy.context.view_layer.update()
        n.matrix_world = o.matrix_world
        bpy.data.objects.remove(o)
        return n

    def paint(self, pick, detail=None, line=None, dark=None, lane=None):
        """pick(part name) -> material. The rest follow their part unless given."""
        for n, o in self.parts.items():
            put(o, pick(n))
        for n, o in self.details:
            put(o, (detail(n) if callable(detail) else detail) or pick(n))
        for _, o, n in self.lines:
            put(o, (line(n) if callable(line) else line) or mat("line", "0b0b0c", rough=0.7, bevel=0))
        for o in self.darks:
            put(o, dark or mat("dark", "050506", rough=0.8, bevel=0))
        for k, o, _ in self.lanes:
            put(o, lane(k) if lane else lane_glow(k, self.glow))

    def pose(self, t=0.0, reach=1.0, radial=0.0, spin=None):
        """Takes the device apart: t 0 = assembled, 1 = apart (a number, or t(name))."""
        for n, o in self.parts.items():
            k = t(n) if callable(t) else t
            off = self.ex[n] * reach * k + self.mid[n] * radial * k
            o.matrix_world = self.root.matrix_world @ Matrix.Translation(off) @ self.home[n]
        bpy.context.view_layer.update()

    def turn(self, z=0.0, x=0.0, y=0.0, scale=1.0, at=(0, 0, 0)):
        self.root.matrix_world = Matrix.Translation(at) @ Euler((math.radians(x), math.radians(y), math.radians(z))).to_matrix().to_4x4() @ Matrix.Scale(scale, 4)
        bpy.context.view_layer.update()

    def low(self):
        dg = bpy.context.evaluated_depsgraph_get()
        return min((o.matrix_world @ Vector(b)).z for o in self.parts.values() for b in o.bound_box)


def smooth(objs, deg=32):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg))
    bpy.ops.object.select_all(action="DESELECT")


def put(o, m):
    o.data.materials.clear()
    o.data.materials.append(m)


def lane_hex(kind):
    if kind.startswith("led"):
        return LANES["c"][int(kind.split("_")[1][0])]
    g, k = kind[5], int(kind[6])
    return LANES["c" if g == "f" else g][k]


def lane_glow(kind, power=6.0):
    h = lane_hex(kind)
    return mat("lane" + h, h, emit=h, power=power, rough=0.4, bevel=0)


# ---------- lights, camera ----------
def area(at, size, power, color="ffffff", to=(0, 0, 0), size_y=None, spread=180):
    li = bpy.data.lights.new("a", "AREA")
    li.energy = power
    li.color = lin(color)[:3]
    li.size = size
    if size_y:
        li.shape = "RECTANGLE"
        li.size_y = size_y
    li.spread = math.radians(spread)
    o = bpy.data.objects.new("a", li)
    o.location = at
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o


def camera(at, to=(0, 0, 0), lens=70, ortho=None, fstop=None, focus=None, shift=(0, 0), up=None):
    c = bpy.data.cameras.new("c")
    c.lens = lens
    c.shift_x, c.shift_y = shift
    if ortho:
        c.type = "ORTHO"
        c.ortho_scale = ortho
    if fstop:
        c.dof.use_dof = True
        c.dof.aperture_fstop = fstop
        c.dof.focus_distance = (Vector(focus or to) - Vector(at)).length
    o = bpy.data.objects.new("c", c)
    o.location = at
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", up or "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o
    return o


def orbit(az, el, dist):
    a, e = math.radians(az), math.radians(el)
    return (dist * math.cos(e) * math.cos(a), dist * math.cos(e) * math.sin(a), dist * math.sin(e))


def ground(z, m=None, size=60, catch=False):
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, z))
    o = bpy.context.object
    if m:
        put(o, m)
    o.is_shadow_catcher = catch
    return o


def shoot(path, w, h, quality=86, alpha=True):
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.render.image_settings.file_format = "PNG" if path.endswith(".png") else "WEBP"
    s.render.image_settings.color_mode = "RGBA" if s.render.film_transparent and alpha else "RGB"
    if not path.endswith(".png"):
        s.render.image_settings.quality = quality
    s.render.filepath = path
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.render.render(write_still=True)
    print("SHOT", path, os.path.getsize(path) // 1024, "KB")
    sys.stdout.flush()
