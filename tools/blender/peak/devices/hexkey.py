"""A hex key with its short arm at the foot."""

from ..bench import *


def build():
    g, P = group("hexkey"), {}
    path = fillet([Vector(p) for p in ((0, 0, 0), (0, 0, -9.2), (2.6, 0, -9.2))], .9, 7)
    P["bracket"] = part(g, "bracket", lambda bm: sweep(bm, path, lambda t: .21 if 0 < t < 1 else .18, 6), (0, 0, 0), (0, 1))
    emit(P)
    return g
