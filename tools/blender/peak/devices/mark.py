"""The A mark (geometry from the logo specification) on a plinth.
"""

from ..lib import *


def build():
    g = group("mark")

    def add(name, build, ex=(0, 0, 0), order=0):
        part(g, name, build, ex, seq_of(order, 2))

    def xz(pts):                              # logo units (y down, 240 x 210) -> centred
        return [((x - 120) / 100, (105 - y) / 100) for x, y in pts]

    cap = xz([(100.8, 0), (139.2, 0), (162.24, 48), (128.96, 48), (120, 29.33), (111.04, 48), (77.76, 48)])
    leg_l = xz([(71.52, 61), (104.8, 61), (33.28, 210), (0, 210)])
    leg_r = xz([(135.2, 61), (168.48, 61), (240, 210), (206.72, 210)])
    add("plinth", lambda bm: box(bm, (3.0, .9, .1), (0, 0, -1.15)), (0, 0, -0.6), 0)
    add("cap", lambda bm: prism(bm, list(reversed(cap)), .3, "XZ", 0), (0, 0, 0.75), 2)
    add("leg_l", lambda bm: prism(bm, list(reversed(leg_l)), .3, "XZ", 0), (-0.75, 0, 0), 1)
    add("leg_r", lambda bm: prism(bm, list(reversed(leg_r)), .3, "XZ", 0), (0.75, 0, 0), 1)
    return g
