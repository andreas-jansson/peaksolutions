"""Shared modelling library for the Peak Solutions blueprint models.

Every device on the site is one module in peak/devices/. It builds its parts
with the primitives below and registers them with part(); extra geometry that
travels with a part is registered with line(), det() and drk(). Read
tools/blender/README.md for the conventions a device has to follow.

What a device ends up as (and what the site reads from its GLB):

One empty named after the device, with one child object per part, named
<device>_<part>, its origin at the part's own centre. Every part carries
custom properties:
    ex    [x, y, z]  the last stretch of its way in: it arrives along this line,
                     from this far out, whatever direction it flew in from
    seq   [t0, t1]   when it flies in and seats, as fractions of the build
    spin  turns about its own approach axis on the way in (bolts)
    w     outline weight (1 = normal, smaller for fine hardware)
Extra objects named <device>_<part>__<kind> travel with that part:
    __seam    black lines: where it passes through its neighbours, drawn structure
    __panel   grey panel lines on its skin
    __rivet   fastener rows (drawn dotted)
    __detail  small hardware: pipes, fittings, connectors (drawn with a finer outline)
    __dark    dark linings of openings: intakes, nozzles, bays, sockets
    __lane_*  one trace of a signal lane, and __led_* the outline of a link lamp
              (see devices/radio.py)

Blender is Z-up; the glTF exporter converts to Y-up.
"""

import bisect
import math
import os
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree

COLL = None
D = math.radians


def reset():
    """Empty the Blender scene, ready for the next device."""
    global COLL
    bpy.ops.wm.read_factory_settings(use_empty=True)
    COLL = bpy.context.scene.collection
    LINES.clear(); DETAIL.clear(); DARK.clear()


# --------------------------------------------------------------------------
# generic primitives, written into a bmesh so several can make up one part
# --------------------------------------------------------------------------

def _m(loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    return (Matrix.Translation(Vector(loc))
            @ Euler(rot).to_matrix().to_4x4()
            @ Matrix.Diagonal((*scale, 1.0)))


def box(bm, size, loc=(0, 0, 0), rot=(0, 0, 0)):
    bmesh.ops.create_cube(bm, size=1.0, matrix=_m(loc, rot, size))


AXIS_ROT = {"X": (0, math.pi / 2, 0), "Y": (math.pi / 2, 0, 0), "Z": (0, 0, 0)}


def cyl(bm, r, depth, loc=(0, 0, 0), axis="Z", segs=20, r2=None):
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs,
                          radius1=r, radius2=r if r2 is None else r2, depth=depth,
                          matrix=_m(loc, AXIS_ROT[axis]))


def prism(bm, pts, thickness, plane="XY", offset=0.0):
    """Extrude a 2D outline. XY: outline in x/y, thickness along z from `offset`.
    XZ: outline in x/z, thickness along y, centred on `offset`."""
    if plane == "XY":
        lo = [bm.verts.new((x, y, offset)) for x, y in pts]
        hi = [bm.verts.new((x, y, offset + thickness)) for x, y in pts]
    else:
        y0 = offset - thickness / 2
        lo = [bm.verts.new((x, y0, z)) for x, z in pts]
        hi = [bm.verts.new((x, y0 + thickness, z)) for x, z in pts]
    n = len(pts)
    bm.faces.new(list(reversed(lo)))
    bm.faces.new(hi)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((lo[i], lo[j], hi[j], hi[i]))


def skin(bm, rings, cap_start=True, cap_end=True, loop=False):
    """Join a sequence of closed rings (same point count) into one surface.
    loop=True also joins the last ring back to the first (a thick-walled tube)."""
    vr = [[bm.verts.new(p) for p in ring] for ring in rings]
    n = len(vr[0])
    pairs = list(zip(vr, vr[1:])) + ([(vr[-1], vr[0])] if loop else [])
    for a, b in pairs:
        for k in range(n):
            j = (k + 1) % n
            bm.faces.new((a[k], a[j], b[j], b[k]))
    if cap_start and not loop:
        bm.faces.new(list(reversed(vr[0])))
    if cap_end and not loop:
        bm.faces.new(vr[-1])


def sweep(bm, pts, r, n=8):
    """A tube of radius r (or r(t), t = 0…1) along a polyline, capped at both ends."""
    pts = [Vector(p) for p in pts]
    last = len(pts) - 1
    tan = [(pts[min(i + 1, last)] - pts[max(i - 1, 0)]).normalized() for i in range(len(pts))]
    ref = Vector((0, 0, 1)) if abs(tan[0].z) < 0.9 else Vector((1, 0, 0))
    nrm = tan[0].cross(ref).normalized()
    rings = []
    for i, p in enumerate(pts):
        nrm = (nrm - tan[i] * nrm.dot(tan[i])).normalized()       # carry the frame along without twisting
        bi = tan[i].cross(nrm)
        rr = r(i / max(last, 1)) if callable(r) else r
        rings.append([p + (nrm * math.cos(2 * math.pi * k / n) + bi * math.sin(2 * math.pi * k / n)) * rr
                      for k in range(n)])
    skin(bm, rings)


def fillet(pts, rad, steps=4):
    """Round the corners of a polyline."""
    pts = [Vector(p) for p in pts]
    out = [pts[0]]
    for a, b, c in zip(pts, pts[1:], pts[2:]):
        p1 = b + (a - b).normalized() * min(rad, (b - a).length * 0.45)
        p2 = b + (c - b).normalized() * min(rad, (c - b).length * 0.45)
        for s in range(steps + 1):
            t = s / steps
            out.append(p1.lerp(b, t).lerp(b.lerp(p2, t), t))
    out.append(pts[-1])
    return out


def hexbolt(bm, p, d, head, tall, shank, depth):
    """A hex bolt on a washer at p, pointing along unit vector d: the head stands `tall` proud, the shank goes `depth` in."""
    sweep(bm, [p, p + d * tall * 0.22], head * 1.4, 12)
    sweep(bm, [p + d * tall * 0.22, p + d * tall], head, 6)
    sweep(bm, [p - d * depth, p], shank, 6)


def wheel(bm, c, r, w, n=20):
    """A wheel and tyre with its axle along y."""
    prof = ((-0.5, 0.78), (-0.42, 0.93), (-0.26, 1.0), (0.26, 1.0), (0.42, 0.93), (0.5, 0.78))
    skin(bm, [[Vector((c.x + r * f * math.cos(2 * math.pi * k / n), c.y + w * t, c.z + r * f * math.sin(2 * math.pi * k / n)))
               for k in range(n)] for t, f in prof])


def sgnpow(v, p):
    return math.copysign(abs(v) ** p, v)


def clamp(v, a=0.0, b=1.0):
    return min(b, max(a, v))


def pchip(xs, ys):
    """Monotone cubic interpolation through (xs, ys); xs ascending."""
    n = len(xs)
    h = [xs[i + 1] - xs[i] for i in range(n - 1)]
    d = [(ys[i + 1] - ys[i]) / h[i] for i in range(n - 1)]
    m = [0.0] * n
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, n - 1):
        if d[i - 1] * d[i] > 0:
            w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])

    def f(x):
        if x <= xs[0]:
            return ys[0]
        if x >= xs[-1]:
            return ys[-1]
        i = bisect.bisect_right(xs, x) - 1
        t = (x - xs[i]) / h[i]
        return ((1 + 2 * t) * (1 - t) ** 2 * ys[i] + t * (1 - t) ** 2 * h[i] * m[i]
                + t * t * (3 - 2 * t) * ys[i + 1] + t * t * (t - 1) * h[i] * m[i + 1])
    return f


def stations(x0, x1, step, extra=()):
    n = max(1, round(abs(x1 - x0) / step))
    xs = {x0 + (x1 - x0) * i / n for i in range(n + 1)}
    xs |= {e for e in extra if min(x0, x1) < e < max(x0, x1)}
    return sorted(xs)


def circle_ring(x, yc, zc, r, n=20, phase=0.0):
    return [Vector((x, yc + r * math.cos(phase + 2 * math.pi * k / n),
                    zc + r * math.sin(phase + 2 * math.pi * k / n))) for k in range(n)]


def super_ring(x, yc, zc, hw, hh, e, n=24, f=1.0):
    """Rounded-rectangle (superellipse) section in the YZ plane."""
    return [Vector((x, yc + hw * f * sgnpow(math.cos(2 * math.pi * k / n), 2 / e),
                    zc + hh * f * sgnpow(math.sin(2 * math.pi * k / n), 2 / e))) for k in range(n)]


def scale_ring(ring, f):
    c = sum(ring, Vector()) / len(ring)
    return [Vector((p.x, c.y + (p.y - c.y) * f, c.z + (p.z - c.z) * f)) for p in ring]


def at_x(ring, x):
    return [Vector((x, p.y, p.z)) for p in ring]


def naca(xi, tc):
    """Half thickness of a symmetric section, as a fraction of chord."""
    xi = clamp(xi)
    return 5 * tc * (0.2969 * math.sqrt(xi) - 0.1260 * xi - 0.3516 * xi ** 2
                     + 0.2843 * xi ** 3 - 0.1036 * xi ** 4)


def surface(bm, sts, cut_a=None, cut_b=None, orient="wing", side=1, base=0.0, m=12):
    """A closed slab of a lifting surface between two chordwise cuts.

    sts: stations (span, x_le, x_te, offset, t/c), metres. cut_a / cut_b map a
    span position to the x of the cut nearer the leading / trailing edge; None
    means the piece runs all the way to that edge. orient "wing": span along y
    (times `side`), thickness along z about `base`. orient "fin": span along z,
    thickness along y."""
    rings = []
    for sp, xle, xte, off, tc in sts:
        c = xle - xte
        xa = xle if cut_a is None else min(cut_a(sp), xle)
        xb = xte if cut_b is None else max(cut_b(sp), xte)
        xi_a, xi_b = (xle - xa) / c, (xle - xb) / c
        top, bot = [], []
        for i in range(m):
            u = i / (m - 1)
            if cut_a is None:
                u = 1 - math.cos(u * math.pi / 2)          # cluster points at the nose
            xi = xi_a + (xi_b - xi_a) * u
            t = naca(xi, tc) * c
            top.append((xle - xi * c, t))
            bot.append((xle - xi * c, -t))
        pts = top + bot[::-1]
        if cut_b is None:
            del pts[m]                                      # shared trailing-edge point
        if cut_a is None:
            pts.pop()                                       # shared leading-edge point
        if orient == "wing":
            rings.append([Vector((x, side * sp, base + off + t)) for x, t in pts])
        else:
            rings.append([Vector((x, t, sp)) for x, t in pts])
    skin(bm, rings)


# --------------------------------------------------------------------------
# objects
# --------------------------------------------------------------------------

def group(name):
    e = bpy.data.objects.new(name, None)
    e.empty_display_type = "PLAIN_AXES"
    COLL.objects.link(e)
    return e


def part(grp, name, build, ex=(0, 0, 0), seq=(0.0, 1.0), spin=0.0, w=1.0):
    bm = bmesh.new()
    build(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    xs = [v.co.x for v in bm.verts]; ys = [v.co.y for v in bm.verts]; zs = [v.co.z for v in bm.verts]
    c = Vector(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, (min(zs) + max(zs)) / 2))
    for v in bm.verts:
        v.co -= c
    me = bpy.data.meshes.new(f"{grp.name}_{name}")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(f"{grp.name}_{name}", me)
    COLL.objects.link(ob)
    ob.parent = grp
    ob.location = c
    ob["ex"] = [float(v) for v in ex]
    ob["seq"] = [float(seq[0]), float(seq[1])]
    ob["spin"] = float(spin)
    ob["w"] = float(w)
    return ob


# Extra geometry that travels with a part, collected by part name and written
# out by emit() once the parts exist.
LINES, DETAIL, DARK = {}, {}, {}


def line(owner, kind, pts, closed=False):
    segs = LINES.setdefault((owner, kind), [])
    pts = [Vector(p) for p in pts]
    segs.extend(zip(pts, pts[1:]))
    if closed and len(pts) > 2:
        segs.append((pts[-1], pts[0]))


def det(owner):
    return DETAIL.setdefault(owner, bmesh.new())


def drk(owner):
    return DARK.setdefault(owner, bmesh.new())


def _tris(ob):
    me = ob.data
    me.calc_loop_triangles()
    off = ob.location
    return [v.co + off for v in me.vertices], [tuple(t.vertices) for t in me.loop_triangles]


def _tri_tri(a, b, eps=1e-9):
    """Segment where two triangles cross, or None."""
    n2 = (b[1] - b[0]).cross(b[2] - b[0])
    n1 = (a[1] - a[0]).cross(a[2] - a[0])
    if n1.length_squared < 1e-20 or n2.length_squared < 1e-20:
        return None
    da = [n2.dot(p - b[0]) for p in a]
    if all(v > eps for v in da) or all(v < -eps for v in da):
        return None
    db = [n1.dot(p - a[0]) for p in b]
    if all(v > eps for v in db) or all(v < -eps for v in db):
        return None
    d = n1.cross(n2)
    if d.length_squared < 1e-12 * n1.length_squared * n2.length_squared:
        return None                                         # parallel or coplanar
    d.normalize()

    def cut(tri, dist):
        pts = []
        for i in range(3):
            j = (i + 1) % 3
            if (dist[i] > 0) != (dist[j] > 0):
                pts.append(tri[i] + (tri[j] - tri[i]) * (dist[i] / (dist[i] - dist[j])))
        return pts if len(pts) == 2 else None

    pa, pb = cut(a, da), cut(b, db)
    if not pa or not pb:
        return None
    ta = sorted(d.dot(p) for p in pa)
    tb = sorted(d.dot(p) for p in pb)
    lo, hi = max(ta[0], tb[0]), min(ta[1], tb[1])
    if hi - lo < 1e-6:
        return None
    o = pa[0] - d * d.dot(pa[0])
    return o + d * lo, o + d * hi


def seam(P, child, hosts):
    """Lines where part `child` passes through the `hosts`, stored with the child."""
    va, ta = _tris(P[child])
    tree_a = BVHTree.FromPolygons(va, ta)
    segs = LINES.setdefault((child, "seam"), [])
    for h in hosts:
        vb, tb = _tris(P[h])
        tree_b = BVHTree.FromPolygons(vb, tb)
        for i, j in tree_a.overlap(tree_b):
            s = _tri_tri([va[k] for k in ta[i]], [vb[k] for k in tb[j]])
            if s:
                segs.append(s)


def emit(P):
    """Write the collected lines, details and dark linings as objects beside their parts."""
    def beside(owner, me):
        ob = bpy.data.objects.new(me.name, me)
        COLL.objects.link(ob)
        ob.parent = owner.parent
        ob.location = owner.location

    for (name, kind), segs in LINES.items():
        if not segs:
            continue
        owner = P[name]
        verts, edges = [], []
        for a, b in segs:
            verts += [a - owner.location, b - owner.location]
            edges.append((len(verts) - 2, len(verts) - 1))
        me = bpy.data.meshes.new(f"{owner.name}__{kind}")
        me.from_pydata(verts, edges, [])
        beside(owner, me)
    for reg, kind in ((DETAIL, "detail"), (DARK, "dark")):
        for name, bm in reg.items():
            owner = P[name]
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            for v in bm.verts:
                v.co -= owner.location
            me = bpy.data.meshes.new(f"{owner.name}__{kind}")
            bm.to_mesh(me)
            bm.free()
            beside(owner, me)
    LINES.clear(); DETAIL.clear(); DARK.clear()


# --------------------------------------------------------------------------
# paths in a plane (board traces, wiring), and build order
# --------------------------------------------------------------------------

def seq_of(order, top):
    """Build order -> time window."""
    return (0.5 * order / top, 0.5 * order / top + 0.5)


def round2(path, rad=0.012, steps=3):
    """Round the corners of a path given as (x, z) points."""
    return [(p.x, p.z) for p in fillet([Vector((x, 0, z)) for x, z in path], rad, steps)]


def offset2(path, d):
    """A path of (x, z) points moved d to the left of its direction of travel."""
    out = []
    for i, (x, z) in enumerate(path):
        ax, az = path[max(i - 1, 0)]
        bx, bz = path[min(i + 1, len(path) - 1)]
        tx, tz = bx - ax, bz - az
        ln = math.hypot(tx, tz) or 1.0
        out.append((x - tz / ln * d, z + tx / ln * d))
    return out


def wiggle(p0, p1, amp, n):
    """The points of a serpentine with n bends between p0 and p1, for matching trace lengths."""
    (x0, z0), (x1, z1) = p0, p1
    dx, dz = (x1 - x0) / max(n, 1), (z1 - z0) / max(n, 1)
    ln = math.hypot(dx, dz) or 1.0
    nx, nz = -dz / ln * amp, dx / ln * amp
    pts = [p0]
    for k in range(n):
        bx, bz = x0 + dx * k, z0 + dz * k
        pts += [(bx + dx * .25 + nx, bz + dz * .25 + nz), (bx + dx * .5 + nx, bz + dz * .5 + nz),
                (bx + dx * .75, bz + dz * .75), (bx + dx, bz + dz)]
    return pts


# --------------------------------------------------------------------------
# counting and writing out
# --------------------------------------------------------------------------

def stats(grp):
    """One line about a built device: parts, triangles, line segments."""
    solid = [c for c in grp.children if "__" not in c.name]
    extra = [c for c in grp.children if "__" in c.name]
    tris = 0
    for c in solid + [e for e in extra if e.name.endswith(("__detail", "__dark"))]:
        c.data.calc_loop_triangles()
        tris += len(c.data.loop_triangles)
    segs = sum(len(e.data.edges) for e in extra if not e.name.endswith(("__detail", "__dark")))
    return f"{len(solid)} parts, {tris} triangles, {segs} line segments, {len(extra)} extra objects"


def export(path):
    """Write everything in the scene as one GLB; returns its size in bytes."""
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        export_materials="NONE",
        export_normals=False,       # the site derives shading normals from the crease angle
        export_extras=True,         # ex / seq / spin / w custom properties
        use_mesh_edges=True,        # line objects
    )
    return os.path.getsize(path)
