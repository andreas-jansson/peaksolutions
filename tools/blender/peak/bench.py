"""What the tools of the Lab share. A tool stands along +Z with its point up, its front towards -Y; the unit is a centimetre."""

from .lib import *


def turned(bm, prof, n=36, c=(0, 0)):
    """A body turned on a lathe: prof is [(z, radius)], from one end to the other."""
    skin(bm, [[Vector((c[0] + r * math.cos(2 * math.pi * k / n), c[1] + r * math.sin(2 * math.pi * k / n), z)) for k in range(n)] for z, r in prof])


def soft(prof, b=.06, steps=3):
    """The same profile with its corners rounded off, so that they catch the light."""
    return [(p.z, p.x) for p in fillet([Vector((r, 0, z)) for z, r in prof], b, steps)]


def inset(pts, d):
    """A closed outline moved inwards by d."""
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))
    s, out, n = 1 if area > 0 else -1, [], len(pts)
    for i in range(n):
        a, p, b = Vector(pts[i - 1]), Vector(pts[i]), Vector(pts[(i + 1) % n])
        u, v = (p - a).normalized(), (b - p).normalized()
        nu, nv = Vector((-u.y, u.x)) * s, Vector((-v.y, v.x)) * s
        m = nu + nv
        m = m / max(.35, m.dot(nu)) if m.length > 1e-6 else nu
        out.append((p.x + m.x * d, p.y + m.y * d))
    return out


def slab(bm, pts, thick, b=.08, y=0.0, steps=3):
    """An outline in x/z as a plate across y, with rounded edges."""
    rings = []
    for side in (-1, 1):
        part_ = []
        for k in range(steps + 1):
            a = math.pi / 2 * k / steps
            part_.append([Vector((x, y + side * (thick / 2 - b + b * math.cos(a)), z)) for x, z in inset(pts, b * (1 - math.sin(a)))])
        rings += part_ if side < 0 else part_[::-1]
    skin(bm, rings)


def rrect(w, h, r, cx=0.0, cz=0.0, n=5):
    out = []
    for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for k in range(n + 1):
            a = D(a0 + 90 * k / n)
            out.append((cx + sx * (w / 2 - r) + r * math.cos(a), cz + sz * (h / 2 - r) + r * math.sin(a)))
    return out


def round_poly(pts, r, steps=4):
    """A closed outline with its corners rounded."""
    n, out = len(pts), []
    for i in range(n):
        a, p, b = Vector(pts[i - 1]), Vector(pts[i]), Vector(pts[(i + 1) % n])
        p1, p2 = p + (a - p).normalized() * min(r, (a - p).length * .45), p + (b - p).normalized() * min(r, (b - p).length * .45)
        for k in range(steps + 1):
            t = k / steps
            q = p1.lerp(p, t).lerp(p.lerp(p2, t), t)
            out.append((q.x, q.y))
    return out


def hoop(owner, kind, z, r, n=36, c=(0, 0)):
    line(owner, kind, [Vector((c[0] + r * math.cos(2 * math.pi * k / n), c[1] + r * math.sin(2 * math.pi * k / n), z)) for k in range(n)], closed=True)


# the outlines of the tools that lie in the tray, as [(z, half the width)] from the point down
OUTLINE = {
    "pen": [(0.1, .10), (-2.0, .36), (-7.3, .50), (-7.5, .92), (-9.0, 1.05), (-20.3, 1.05), (-20.9, .8)],
    "driver": [(0.1, .16), (-4.9, .18), (-5.1, .46), (-6.0, .62), (-12.9, .62), (-14.3, .66)],
    "tweezers": [(0.1, .12), (-2.2, .42), (-5.0, .76), (-9.0, .66), (-12.9, .30), (-13.1, .24)],
    "cutters": [(0.1, .14), (-1.0, .78), (-2.6, 1.20), (-4.0, 1.20), (-5.2, 1.25), (-7.2, 2.1), (-10.2, 2.38), (-14.6, 2.0), (-15.3, 1.7)],
}
