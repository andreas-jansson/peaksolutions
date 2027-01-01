"""Flush cutters: two steel jaws on a pin, a leaf spring, and two long grips."""

from ..bench import *


def build():
    g, P = group("cutters"), {}

    def add(n, shape, ex, t, **kw):
        P[n] = part(g, n, shape, ex, (max(0, t - .2), t), **kw)

    head = [(.02, 0), (.20, -.10), (.72, -1.0), (1.10, -2.3), (1.12, -3.9), (.95, -4.9), (1.12, -5.9), (.62, -6.1), (.34, -5.2), (.02, -4.9)]
    grip = [(.86, -5.3), (1.32, -6.6), (1.66, -8.2), (1.80, -10.2), (1.70, -12.4), (1.42, -14.6), (1.34, -15.0)]
    for s, n in ((-1, "l"), (1, "r")):
        h = round_poly([(s * x, z) for x, z in head], .10, 3)
        add(f"clamp_{n}", lambda bm, h=h, s=s: slab(bm, h, .86, .13, .05 * s), (s * 2, 0, 1), .3 + .1 * s)
        pts = fillet([Vector((s * x, 0, z)) for x, z in grip], 1.0, 5)
        add(f"grip_{n}", lambda bm, p=pts: sweep(bm, p, lambda t: .56 * min(1, math.sqrt(max(.02, min(t / .035, (1 - t) / .05)))) * (1 + .10 * math.sin(t * 9)), 20), (s * 3, 0, -2), .7 + .05 * s)
        for i in range(5):
            p = pts[int(len(pts) * (.30 + i * .07))]
            line(f"grip_{n}", "panel", [p + Vector((.585 * math.cos(a) * 1.0, .585 * math.sin(a), 0)) for a in [2 * math.pi * j / 20 for j in range(20)]], closed=True)
        line(f"clamp_{n}", "seam", [(s * .05, -.36, -.3), (s * .42, -.37, -1.2), (s * .52, -.38, -2.4)])
    add("bolts", lambda bm: (sweep(bm, [(0, -.62, -3.5), (0, .62, -3.5)], .46, 28), sweep(bm, [(0, -.70, -3.5), (0, .70, -3.5)], .30, 20)), (0, -3, 0), .9)
    line("bolts", "seam", [(-.2, -.705, -3.5), (.2, -.705, -3.5)])
    add("spring", lambda bm: sweep(bm, fillet([Vector(p) for p in ((-.5, 0, -6.2), (-.66, 0, -7.6), (-.2, 0, -8.6), (.2, 0, -8.6), (.66, 0, -7.6), (.5, 0, -6.2))], .7, 5), .09, 8), (0, 0, -3), 1.0)
    emit(P)
    return g
