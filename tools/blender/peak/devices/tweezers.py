"""Fine tweezers, points up: two spring-steel legs joined at the foot."""

from ..bench import *


def build():
    g, P = group("tweezers"), {}
    X, W = pchip([0, 2, 5, 9, 12.4, 13], [.05, .24, .62, .50, .10, .08]), pchip([0, 1.6, 4, 8, 13], [.07, .22, .62, .82, .78])

    def leg(s):
        def build_(bm):
            rings = []
            for i in range(41):
                u = 13 * i / 40
                x, w = s * X(u), W(u) / 2
                t = .05 + .05 * min(1, u / 3)
                rings.append([Vector((x + s * a, b, -u)) for a, b in ((-t, -w + .03), (-t + .03, -w), (t - .03, -w), (t, -w + .03), (t, w - .03), (t - .03, w), (-t + .03, w), (-t, w - .03))])
            skin(bm, rings)
        return build_
    for s, n in ((-1, "l"), (1, "r")):
        P[f"clamp_{n}"] = part(g, f"clamp_{n}", leg(s), (s * 2, 0, 0), (.1, .5 + .2 * s))
        for i in range(9):
            u = 5.4 + i * .26
            line(f"clamp_{n}", "seam", [(s * (X(u) + .104), -.33, -u), (s * (X(u) + .104), .33, -u)])
            line(f"clamp_{n}", "seam", [(s * (X(u) - .09), -W(u) / 2 - .004, -u), (s * (X(u) + .09), -W(u) / 2 - .004, -u)])
    P["bolts"] = part(g, "bolts", lambda bm: (box(bm, (.30, .80, 1.2), (0, 0, -12.5)), sweep(bm, [(-.24, 0, -12.2), (.24, 0, -12.2)], .14, 14)), (0, 0, -2), (.6, 1.0))
    emit(P)
    return g
