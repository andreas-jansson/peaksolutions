"""A tool tray of black foam, seen from above: a slab with a recess for each tool, cut to its outline.

PLACE says where the point of each tool lies, [x, z, turned (degrees), size]; options/tools.js has the same numbers."""

from ..bench import *

W, H, T, DEEP = 12.0, 31.0, 1.7, 1.25
PLACE = {"pen": (-3.85, 13.6, 0, .98), "driver": (-.55, 13.4, 0, 1), "cutters": (3.25, 13.4, 0, 1), "tweezers": (-.55, -3.2, 0, .88), "hexkey": (2.0, -4.2, 0, 1)}


def build():
    g = group("tray")

    def solid(pts, y0, y1, bm):
        a, b = [bm.verts.new((x, y0, z)) for x, z in pts], [bm.verts.new((x, y1, z)) for x, z in pts]
        n = len(pts)
        bm.faces.new(a); bm.faces.new(b[::-1])
        for i in range(n):
            bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))

    def ob(name, fill):
        bm = bmesh.new(); fill(bm)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        return o

    def holes(bm):
        m = .22
        for k, (x, z, _, s) in PLACE.items():
            if k == "hexkey":
                q = .21 + m
                pts = [(-q, q), (-q, -9.2 - q), (2.6 + q, -9.2 - q), (2.6 + q, -9.2 + q), (q, -9.2 + q), (q, q)]
            else:
                o = [(zz, w + m) for zz, w in OUTLINE[k]]
                o = [(o[0][0] + m, o[0][1])] + o[1:-1] + [(o[-1][0] - m, o[-1][1])]
                pts = [(w, zz) for zz, w in o] + [(-w, zz) for zz, w in o[::-1]]
            solid([(x + px * s, z + pz * s) for px, pz in round_poly(pts, .32, 4)], -T / 2 - 1, -T / 2 + DEEP, bm)
        for i in range(4):                                       # spare bits
            solid([(-5.0 + i * .78 + .24 * math.cos(a), -11.4 + .24 * math.sin(a)) for a in [2 * math.pi * j / 20 for j in range(20)]], -T / 2 - 1, -T / 2 + .9, bm)
        solid(rrect(3.3, 1.5, .3, -3.85, -13.3), -T / 2 - 1, -T / 2 + .8, bm)

    base = ob("base", lambda bm: solid(rrect(W, H, .9, 0, 0, 8), -T / 2, T / 2, bm))
    cut = ob("cut", holes)
    b = base.modifiers.new("cut", "BOOLEAN"); b.operation, b.object, b.solver = "DIFFERENCE", cut, "EXACT"
    v = base.modifiers.new("edge", "BEVEL"); v.width, v.segments, v.limit_method, v.angle_limit = .10, 3, "ANGLE", D(50)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(base.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    P = {"frame": part(g, "frame", lambda bm: bm.from_mesh(me), (0, 0, 0), (0, .5))}
    for o in (base, cut):
        bpy.data.objects.remove(o)
    P["bolts"] = part(g, "bolts", lambda bm: [turned(bm, [(0, .10), (-.02, .12), (-.5, .12)], 6) for _ in (0,)], (0, 0, 1), (.5, 1))
    emit(P)
    return g
