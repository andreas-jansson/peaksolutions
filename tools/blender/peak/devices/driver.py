"""A precision screwdriver: a hexagonal bit, a knurled handle and a cap that turns."""

from ..bench import *


def build():
    g, P = group("driver"), {}

    def add(n, shape, ex, t, **kw):
        P[n] = part(g, n, shape, ex, (max(0, t - .2), t), **kw)

    add("handle", lambda bm: turned(bm, soft([(-5.0, .24), (-5.1, .36), (-5.9, .52), (-7.0, .52), (-7.2, .44), (-7.9, .44), (-8.1, .52), (-12.4, .52), (-12.7, .40), (-12.95, .40)], .07)), (0, 0, 0), .2)
    add("bolts", lambda bm: (turned(bm, soft([(-1.2, .11), (-1.3, .15), (-5.1, .15)], .03), 20), turned(bm, [(0, .075), (-.05, .10), (-1.3, .10)], 6)), (0, 0, 6), .6)
    add("knob", lambda bm: turned(bm, soft([(-13.0, .40), (-13.05, .58), (-13.9, .60), (-14.2, .46), (-14.25, .30)], .07)), (0, 0, -3), 1.0)
    for i in range(20):
        a = 2 * math.pi * i / 20
        c, s = math.cos(a), math.sin(a)
        box(det("handle"), (.05, .05, 3.6), (.525 * c, .525 * s, -10.25), (0, 0, a))
        line("knob", "panel", [(.60 * c, .60 * s, -13.2), (.605 * c, .605 * s, -13.8)])
    for z in (-7.35, -7.55, -7.75):
        hoop("handle", "panel", z, .445)
    emit(P)
    return g
