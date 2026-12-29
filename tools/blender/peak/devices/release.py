"""A software release as a device: six plates on top of each other, from what is asked for at the bottom to the
signed-off release on top. AI writes the second one; the four above it are what makes it safe to use.

Plates lie flat, up is +Z. Each one carries, in relief, a picture of what it stands for, and four feet at its corners
that rest on the plate below. The pictures are low enough to stay clear of the plate above.
What has a colour or a gloss of its own is a part of its own, with the mount and the build time of its plate:
ai_code (coloured on the site), release_mark (the logo, white on black).
"""

from ..lib import *

W, R, T, GAP = 2.2, .24, .085, .085                       # width of a plate, its corner radius, its thickness, and the room above it
PLATES = ("requirement", "draft", "review", "tests", "target", "release_top")


def rounded(w, r, n=7):
    h = w / 2 - r
    return [(sx * h + r * math.cos(D(a + 90 * k / n)), sy * h + r * math.sin(D(a + 90 * k / n)))
            for sx, sy, a in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for k in range(n + 1)]


def build():
    g = group("release")
    P = {}
    base = lambda i: (i - 2.5) * (T + GAP) - T / 2        # underside of plate i
    face = lambda i: base(i) + T                          # its upper face
    ex = lambda i: (0, 0, (i - 2.5) * .5)

    def add(name, shape, i):
        P[name] = part(g, name, shape, ex(i), seq_of(i, len(PLATES) - 1))

    for i, name in enumerate(PLATES):
        def plate(bm, i=i):
            e = .016                                      # a small bevel, so that the edge catches the light
            skin(bm, [[Vector((x, y, z)) for x, y in rounded(W - 2 * d, R - d)] for d, z in
                      ((e, base(i)), (0, base(i) + e), (0, face(i) - e), (e, face(i)))])
        add(name, plate, i)
        if i:
            d = det(name)
            for sx in (-1, 1):
                for sy in (-1, 1):
                    cyl(d, .055, GAP, (sx * (W / 2 - .17), sy * (W / 2 - .17), base(i) - GAP / 2), "Z", 16)

    def bar(bm, i, x0, x1, y, w=.07, h=.022):
        box(bm, (x1 - x0, w, h), ((x0 + x1) / 2, y, face(i) + h / 2))

    # the requirement: a short text
    for k, (x0, x1) in enumerate(((-.72, .10), (-.72, .72), (-.72, .56), (-.72, .66), (-.72, .24))):
        bar(drk("requirement"), 0, x0, x1, .52 - k * .26, .085 if k else .13)

    # the draft: code as rows of long and short pulses
    def code(bm):
        n, step = 11, .158
        for r in range(n):
            x, k = -.84 + .158 * ((r * 5) % 3 if 0 < r < n - 1 else 0), 0
            while x < .80 - .158 * ((r * 7) % 4):
                ln = (.10, .26, .16, .40, .10, .20)[(r * 3 + k * 5) % 6]
                x1 = min(x + ln, .86)
                h = .018 + .030 * ((r * 7 + k * 3) % 5) / 4
                box(bm, (x1 - x, .092, h), ((x + x1) / 2, (n - 1) / 2 * step - r * step, face(1) + h / 2))
                x, k = x1 + .060, k + 1
    add("ai_code", code, 1)

    # the review: the same rows, some of them put right, and a tick
    d = drk("review")
    for r, (x0, x1) in enumerate(((-.80, .50), (-.64, .78), (-.64, .20), (-.80, .62), (-.64, .06), (-.80, -.10))):
        bar(d, 2, x0, x1, .74 - r * .25, .05)
    prism(d, [(.14, -.46), (.26, -.34), (.42, -.50), (.76, -.10), (.88, -.21), (.43, -.74)], .034, "XY", face(2))

    # the tests: one tile for each
    d = drk("tests")
    for r in range(6):
        for c in range(6):
            x, y = (c - 2.5) * .29, (r - 2.5) * .29
            box(d, (.205, .205, .026), (x, y, face(3) + .013))

    # the hardware: a chip and its tracks
    d = drk("target")
    box(d, (.74, .74, .050), (0, 0, face(4) + .025))
    for k in range(7):
        o = (k - 3) * .098
        for s in (-1, 1):
            box(d, (.09, .040, .020), (s * .415, o, face(4) + .010))
            box(d, (.040, .09, .020), (o, s * .415, face(4) + .010))
            f = 1.75
            line("target", "seam", [Vector((s * .46, o, face(4) + .004)), Vector((s * .60, o, face(4) + .004)), Vector((s * .74, o * f, face(4) + .004)), Vector((s * .92, o * f, face(4) + .004))])
            line("target", "seam", [Vector((o, s * .46, face(4) + .004)), Vector((o, s * .60, face(4) + .004)), Vector((o * f, s * .74, face(4) + .004)), Vector((o * f, s * .92, face(4) + .004))])

    # the release: the logo (geometry from the logo specification)
    def logo(bm):
        k = .0056
        for pts in ([(100.8, 0), (139.2, 0), (162.24, 48), (128.96, 48), (120, 29.33), (111.04, 48), (77.76, 48)],
                    [(71.52, 61), (104.8, 61), (33.28, 210), (0, 210)], [(135.2, 61), (168.48, 61), (240, 210), (206.72, 210)]):
            prism(bm, [((x - 120) * k, (105 - y) * k) for x, y in reversed(pts)], .030, "XY", face(5))
    add("release_mark", logo, 5)
    emit(P)
    return g
