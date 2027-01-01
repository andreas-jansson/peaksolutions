"""A temperature-controlled soldering iron, tip up: made to be seen apart along its axis.

Tip, ceramic heater, barrel, nut, collar, a ribbed sleeve, the two halves of the handle, the control board between them,
the strain relief and the cable. pen.py builds the same iron, short and without a cable.
"""

from ..bench import *


def make(name, cable=True):
    g, P = group(name), {}
    k = 1.0 if cable else .88                                   # how long the handle is

    def add(n, shape, ex, t, **kw):
        P[n] = part(g, n, shape, ex, (max(0, t - .15), t), **kw)

    def handle(front):
        prof = [(-10.1, .74), (-15.6, .74), (-15.8, .96), (-17.4, 1.02), (-19.6, .98), (-21.4, .84), (-22.0, .70)]
        s, n = -1 if front else 1, 18

        def build(bm):
            out, inn = [], []
            for z, r in soft(prof, .12):
                out.append([Vector((r * math.cos(math.pi * i / n), s * r * math.sin(math.pi * i / n), z * k)) for i in range(n + 1)])
                inn.append([Vector(((r - .13) * math.cos(math.pi * i / n), s * (r - .13) * math.sin(math.pi * i / n), z * k)) for i in range(n + 1)])
            skin(bm, [a + b[::-1] for a, b in zip(out, inn)])
        return build
    ZK = lambda z: z * k

    add("board", lambda bm: slab(bm, rrect(1.14, 9.2 * k, .12, 0, ZK(-15.6)), .12, .02), (0, 0, 0), .10)
    add("heater", lambda bm: (turned(bm, soft([(-2.3, .10), (-2.4, .19), (-8.6, .19), (-8.65, .42), (-9.3, .42), (-9.35, .26), (-10.6, .26)], .03)),), (0, 0, 9), .22)
    add("handle_back", handle(False), (0, 6, 0), .34)
    add("handle_front", handle(True), (0, -6, 0), .44)
    add("sleeve", lambda bm: turned(bm, soft([(ZK(-10.2), .84), (ZK(-10.5), .98), (ZK(-11.6), .95), (ZK(-13.4), .90), (ZK(-15.0), .99), (ZK(-15.55), 1.03), (ZK(-15.62), .76)], .07)), (0, 0, 4), .54)
    add("collar", lambda bm: turned(bm, soft([(-9.1, .50), (-9.15, .80), (-9.5, 1.16), (-9.72, 1.16), (-10.1, .86), (-10.2, .78)], .06)), (0, 0, 7), .62)
    add("barrel", lambda bm: turned(bm, soft([(-2.0, .31), (-2.05, .39), (-8.2, .41), (-8.25, .62), (-8.5, .62), (-8.55, .50)], .04)), (0, 0, 12), .74)
    add("nut", lambda bm: turned(bm, soft([(-7.9, .44), (-7.95, .66), (-8.1, .74), (-9.1, .74), (-9.25, .66), (-9.3, .52)], .05), 12), (0, 0, 10), .84, spin=3)
    add("tip", lambda bm: turned(bm, soft([(0, .035), (-.12, .07), (-1.35, .255), (-1.6, .30), (-2.6, .30), (-2.65, .25), (-4.6, .25)], .03)), (0, 0, 16), .94)
    if cable:
        add("boot", lambda bm: turned(bm, soft([(-21.8, .60), (-22.0, .72), (-22.5, .74)] + [q for i in range(7) for q in ((-22.55 - i * .42, .70 - i * .055), (-22.62 - i * .42, .56 - i * .045), (-22.82 - i * .42, .56 - i * .045), (-22.89 - i * .42, .68 - i * .055))] + [(-25.7, .28)], .03), 24), (0, 0, -3), .97)
        path = [Vector(p) for p in ((0, 0, -25.2), (0, 0, -26.4), (-.25, 0, -28.2), (-1.0, .1, -30.2), (-1.5, .2, -32.4), (-1.1, .2, -34.8), (-.2, .1, -37.0), (.1, 0, -39.5))]
        add("cable", lambda bm: sweep(bm, fillet(path, 2.0, 6), .20, 12), (0, 0, -5), 1.0)
    else:
        add("boot", lambda bm: (turned(bm, soft([(ZK(-21.9), .62), (ZK(-22.0), .80), (ZK(-23.2), .80), (ZK(-23.4), .66)], .08)),), (0, 0, -3), 1.0)
    # the board: chips, a coil, pads and a small display, and the lines between them
    b = det("board")
    for x, z, w, h, d in ((0, -14.2, .62, .62, .12), (-.22, -15.6, .34, .5, .1), (.26, -15.5, .26, .36, .1), (0, -17.0, .76, 1.0, .16), (-.3, -18.6, .22, .3, .12), (.06, -18.6, .22, .3, .12), (.36, -18.6, .16, .3, .12), (0, -12.6, .5, .3, .14), (-.28, -19.5, .3, .3, .2), (.28, -19.5, .3, .3, .2)):
        box(b, (w, d, h * k), (x, -.06 - d / 2, ZK(z)))
    for x in (-.38, -.13, .13, .38):
        line("board", "panel", [(x, -.066, ZK(-11.1)), (x, -.066, ZK(-12.2)), (x * .6, -.066, ZK(-12.5)), (x * .6, -.066, ZK(-13.8))])
        line("board", "panel", [(x, -.066, ZK(-14.6)), (x, -.066, ZK(-16.4))])
        line("board", "panel", [(x, -.066, ZK(-17.6)), (x, -.066, ZK(-19.9))])
    # the winding of the heater, the vents of the barrel, the ribs of the sleeve, the knurl of the nut
    line("heater", "seam", [Vector((.20 * math.cos(a), .20 * math.sin(a), -2.7 - a / 62.8 * 5.4)) for a in [i * .42 for i in range(150)]])
    for z in (-2.9, -3.5, -4.1):
        for i in range(8):
            a = math.pi / 4 * i + (z == -3.5) * math.pi / 8
            d, c = Vector((math.cos(a), math.sin(a), 0)), Vector((math.cos(a) * .402, math.sin(a) * .402, z))
            t = Vector((-d.y, d.x, 0))
            f = drk("barrel"); f.faces.new([f.verts.new(c + t * .085 * math.cos(q) + Vector((0, 0, .15 * math.sin(q)))) for q in [math.pi / 5 * j for j in range(10)]])
    for i in range(11):
        z = ZK(-10.95 - i * .4)
        turned(det("sleeve"), [(z + .1, .93), (z + .07, 1.02), (z - .07, 1.02), (z - .1, .93)], 28)
    for i in range(24):
        a = 2 * math.pi * i / 24
        line("nut", "panel", [(.745 * math.cos(a), .745 * math.sin(a), -8.15), (.745 * math.cos(a), .745 * math.sin(a), -9.05)])
    # a dial and a window in the front half of the handle
    win = rrect(.62, 1.5 * k, .12, 0, ZK(-17.6))
    line("handle_front", "seam", [(x, -math.sqrt(max(0, 1.03 ** 2 - x * x)), z) for x, z in win], closed=True)
    f = drk("handle_front"); f.faces.new([f.verts.new((x, -math.sqrt(max(0, 1.03 ** 2 - x * x)), z)) for x, z in win])
    for z in (-19.1, -19.8):
        line("handle_front", "panel", [(.16 * math.cos(a), -1.0, ZK(z) + .16 * math.sin(a)) for a in [2 * math.pi * j / 14 for j in range(14)]], closed=True)
    emit(P)
    return g


def build():
    return make("iron")
