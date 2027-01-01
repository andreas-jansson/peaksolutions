"""A handheld oscilloscope, upright: a rubber-edged body, a deep screen, keys, a round pad, and a probe on its lead (to the left).

The screen is the face y = SCREEN[0], x and z from SCREEN[1:]; the page draws the signal there."""

from ..bench import *

W, H, T = 9.4, 19.0, 3.0
SCREEN = (-1.42, -3.75, 3.75, 1.55, 7.35)


def build():
    g, P = group("scope"), {}

    def add(n, shape, ex, t, **kw):
        P[n] = part(g, n, shape, ex, (max(0, t - .2), t), **kw)

    F = -T / 2                                                   # the front
    outline = round_poly([(-W / 2, H / 2 - .5), (-W / 2 + .5, H / 2), (W / 2 - .5, H / 2), (W / 2, H / 2 - .5), (W / 2, 1.0), (W / 2 - .7, -.4), (W / 2 - .7, -H / 2 + .9), (W / 2 - 1.4, -H / 2), (-W / 2 + 1.4, -H / 2), (-W / 2 + .7, -H / 2 + .9), (-W / 2 + .7, -.4), (-W / 2, 1.0)], .45, 4)
    add("body", lambda bm: slab(bm, outline, T - .3, .30, .1, 4), (0, 0, 0), .2)
    # a frame round the screen: an outer and an inner edge, with a slope down to the glass
    sx0, sx1, sz0, sz1 = SCREEN[1:]
    cx, cz, sw, sh = (sx0 + sx1) / 2, (sz0 + sz1) / 2, sx1 - sx0, sz1 - sz0

    def frame(bm):
        R = lambda w, h, r, y: [Vector((x, y, z)) for x, z in rrect(w, h, r, cx, cz)]
        skin(bm, [R(sw + 1.1, sh + 1.1, .5, F + .12), R(sw + 1.1, sh + 1.1, .5, F - .06), R(sw + 1.0, sh + 1.0, .47, F - .12), R(sw + .34, sh + .34, .2, F - .12), R(sw + .26, sh + .26, .16, F - .08), R(sw, sh, .06, F + .10)], False, False)
    add("gasket", frame, (0, -2, 0), .4)
    add("display", lambda bm: box(bm, (sw + .1, .04, sh + .1), (cx, SCREEN[0] + .05, cz)), (0, -3, 0), .5)
    add("connector", lambda bm: [turned(bm, soft([(H / 2 - .1, .62), (H / 2 + .25, .62), (H / 2 + .3, .44), (H / 2 + 1.25, .44), (H / 2 + 1.3, .30)], .05), 24, (x, .15)) for x in (-2.7, 0, 2.7)], (0, 0, 2), .6)

    def keys(bm):
        for i in range(4):
            slab(bm, rrect(1.45, .52, .2, -2.85 + i * 1.9, .28), .3, .08, F - .05)
        for x in (-2.85, 2.85):
            for z in (-2.2, -3.5, -4.8):
                slab(bm, rrect(1.3, .72, .3, x, z), .34, .1, F - .06)
        for i in range(3):
            slab(bm, rrect(1.5, .62, .26, -2.1 + i * 2.1, -7.55), .34, .1, F - .06)
        sweep(bm, [(0, F + .1, -3.6), (0, F - .2, -3.6)], 1.42, 40)
        sweep(bm, [(0, F - .2, -3.6), (0, F - .32, -3.6)], lambda t: 1.36 - .1 * t, 40)
    add("control_keys", keys, (0, -2, 0), .7)
    line("control_keys", "seam", [(.52 * math.cos(a), F - .324, -3.6 + .52 * math.sin(a)) for a in [2 * math.pi * j / 28 for j in range(28)]], closed=True)
    for a in (0, 90, 180, 270):
        q = Matrix.Rotation(D(a), 3, "Y")
        line("control_keys", "panel", [Vector((0, F - .324, -3.6)) + q @ Vector(p) for p in ((-.16, 0, .82), (0, 0, 1.04), (.16, 0, .82))])
    for s in (-1, 1):
        for i in range(7):
            z = -1.6 - i * .8
            line("body", "panel", [(s * (W / 2 - .7 - .02), F + .9, z), (s * (W / 2 - .7 + .01), .2, z), (s * (W / 2 - .7 - .02), T / 2 - .5, z)])
    line("body", "panel", [(-3.4, F - .003 + .1, -6.55), (3.4, F - .003 + .1, -6.55)])
    line("body", "panel", [(-3.4, F - .003 + .1, -1.15), (3.4, F - .003 + .1, -1.15)])
    # the plug, the lead and the probe
    top = H / 2 + 1.0
    lead = [Vector(p) for p in ((-2.7, .15, top + .9), (-2.7, .15, top + 2.0), (-3.6, 0, top + 3.1), (-5.6, -.3, top + 2.9), (-7.3, -.6, top + .6), (-7.9, -.8, top - 3.6), (-7.5, -1.0, top - 7.4), (-7.0, -1.1, top - 9.6))]
    add("cable", lambda bm: sweep(bm, fillet(lead, 2.2, 7), .15, 10), (-2, 0, 2), .8)
    add("port", lambda bm: turned(bm, soft([(top - .7, .52), (top + .3, .56), (top + .4, .44), (top + .9, .34), (top + 1.0, .2)], .05), 20, (-2.7, .15)), (0, 0, 3), .75)
    e, d = Vector(lead[-1]), (Vector(lead[-1]) - Vector(lead[-2])).normalized()
    d = Vector((-.16, -.05, -1)).normalized()

    def probe(bm):
        prof = [(-.5, .16), (-.3, .26), (.9, .30), (1.0, .42), (1.3, .46), (4.2, .40), (4.4, .52), (4.7, .52), (4.9, .34), (6.4, .20), (6.5, .09), (7.3, .05)]
        x = d.cross(Vector((0, 1, 0))).normalized(); y = d.cross(x)
        skin(bm, [[e + d * t + (x * math.cos(2 * math.pi * k / 24) + y * math.sin(2 * math.pi * k / 24)) * r for k in range(24)] for t, r in soft(prof, .05)])
    add("antenna", probe, (-3, 0, -3), 1.0)
    emit(P)
    return g
