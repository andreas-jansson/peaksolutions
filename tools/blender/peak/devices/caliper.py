"""A digital caliper, jaws to the left: `beam` is the fixed half, `slider` and what sits on it is the one that moves (down)."""

from ..bench import *

FACE = -2.2                                                      # where the two jaws meet


def build():
    g, P = group("caliper"), {}

    def add(n, shape, ex, t, **kw):
        P[n] = part(g, n, shape, ex, (max(0, t - .2), t), **kw)

    beam = [(.8, .25), (-1.3, .25), (-2.5, -.15), (-5.9, -1.72), (-5.9, FACE + .02), (-.8, FACE + .02), (-.8, -28), (.8, -28), (.8, FACE + .02), (3.1, FACE + .02), (3.1, FACE + .22), (1.7, -.9), (.8, -.55)]
    add("beam", lambda bm: slab(bm, beam, .40, .07), (0, 0, 0), .2)
    jaw = [(-.9, FACE - .02), (-5.9, FACE - .02), (-5.9, FACE - .5), (-2.9, -4.3), (-1.55, -4.75), (-1.55, -11.1), (-1.25, -11.4), (1.25, -11.4), (1.55, -11.1), (1.55, -4.6), (1.2, -4.2), (1.7, -3.6), (3.1, FACE - .22), (3.1, FACE - .02), (.9, FACE - .02)]
    add("slider", lambda bm: slab(bm, round_poly(jaw, .10, 2), 1.15, .10, -.21), (0, 0, -1), 1.0)
    add("cover", lambda bm: slab(bm, rrect(2.7, 6.1, .30, 0, -8.05), .5, .10, -.95), (0, 0, -1), 1.0)
    add("knob", lambda bm: (turned_x(bm, .46, .5, (1.72, -.50, -10.5)),), (0, 0, -1), 1.0)
    add("lock", lambda bm: (turned_x(bm, .26, .8, (1.9, -.25, -6.0)),), (0, 0, -1), 1.0)
    # the scale: millimetres, every fifth and every tenth longer
    for i in range(0, 231):
        z = -4.4 - i * .1
        line("beam", "panel", [(-.74, -.204, z), (-.74 + (.62 if i % 10 == 0 else .42 if i % 5 == 0 else .25), -.204, z)])
    line("beam", "panel", [(-.5, -.204, -.1), (.5, -.204, -.1), (.5, -.204, -1.9), (-.5, -.204, -1.9)], closed=True)
    # the display, and three buttons
    line("cover", "seam", [(x, -1.203, z) for x, z in rrect(2.14, 1.62, .1, 0, -6.55)], closed=True)
    f = drk("cover"); f.faces.new([f.verts.new((x, -1.202, z)) for x, z in rrect(2.14, 1.62, .1, 0, -6.55)])
    for x in (-.78, 0, .78):
        slab(det("cover"), rrect(.5, .5, .24, x, -8.35), .16, .05, -1.24)
    for z in (-9.3, -9.55, -9.8, -10.05):
        line("cover", "panel", [(-1.0, -1.203, z), (1.0, -1.203, z)])
    for x, z in ((-1.12, -5.3), (1.12, -5.3), (-1.12, -10.8), (1.12, -10.8)):
        line("cover", "panel", [(x + .1 * math.cos(a), -1.203, z + .1 * math.sin(a)) for a in [2 * math.pi * j / 10 for j in range(10)]], closed=True)
    emit(P)
    return g


def turned_x(bm, r, w, c, n=28):
    """A knurled wheel with its axle along x."""
    skin(bm, [[Vector((c[0] + x, c[1] + q * r * (1 + .025 * (k % 2)) * math.cos(2 * math.pi * k / n), c[2] + q * r * (1 + .025 * (k % 2)) * math.sin(2 * math.pi * k / n))) for k in range(n)]
              for x, q in ((-w / 2, .86), (-w / 2 + .05, 1), (w / 2 - .05, 1), (w / 2, .86))])
