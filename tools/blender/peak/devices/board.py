"""Embedded board (single-board computer). A spare: not in the site's sequence at present.
"""

from ..lib import *


def build():
    g = group("board")
    P = {}

    def add(name, build, ex=(0, 0, 0), order=0, **kw):
        P[name] = part(g, name, build, ex, seq_of(order, 6), **kw)

    add("pcb", lambda bm: box(bm, (3.4, 2.4, .06)))

    def soc(bm):
        box(bm, (.7, .7, .08), (-.1, 0, .07))
        box(bm, (.42, .42, .03), (-.1, 0, .125))
    add("soc", soc, (0, 0, 0.6), 2)

    def heatsink(bm):
        box(bm, (.76, .76, .04), (-.1, 0, .17))
        for i in range(9):
            box(bm, (.76, .028, .3), (-.1, -.34 + i * .085, .34))
    add("heatsink", heatsink, (0, 0, 1.4), 5)

    add("ram_a", lambda bm: box(bm, (.52, .3, .05), (.66, .36, .055)), (0, 0, 0.6), 2)
    add("ram_b", lambda bm: box(bm, (.52, .3, .05), (.66, -.36, .055)), (0, 0, 0.6), 2)

    def eth(bm):
        box(bm, (.62, .56, .46), (1.45, .70, .26))
        box(bm, (.04, .36, .26), (1.77, .70, .26))
    add("ethernet", eth, (1.0, 0, 0.4), 3)

    def usb(bm):
        box(bm, (.52, .5, .18), (1.5, -.05, .12))
        box(bm, (.52, .5, .18), (1.5, -.05, .32))
    add("usb", usb, (1.0, 0, 0.4), 3)

    def header(bm):
        box(bm, (1.66, .2, .08), (-.55, 1.02, .07))
        for i in range(10):
            for y in (.97, 1.07):
                box(bm, (.025, .025, .24), (-1.3 + i * .166, y, .19))
    add("gpio_header", header, (0, 0.5, 0.7), 4)

    def fingers(bm):
        box(bm, (1.5, .26, .06), (-.6, -1.33, 0))
        for i in range(20):
            box(bm, (.045, .2, .008), (-1.28 + i * .072, -1.34, .034))
    add("pcie_edge", fingers, (0, -0.8, 0), 1)

    def caps(bm):
        for x, y in ((-.7, .45), (-.55, .45), (-.7, -.45), (.25, .62), (.25, -.62), (.95, .02), (-1.2, .2), (-1.2, .35)):
            cyl(bm, .05, .14, (x, y, .1), "Z", 16)
    add("capacitors", caps, (0, 0, 1.0), 4)

    def small_ics(bm):
        box(bm, (.18, .09, .05), (-.62, .0, .055))
        box(bm, (.26, .26, .04), (.3, .0, .05))
        box(bm, (.2, .14, .04), (-1.0, .62, .05))
    add("small_ics", small_ics, (0, 0, 0.45), 2)

    add("pmic", lambda bm: box(bm, (.3, .3, .05), (-.95, -.42, .055)), (0, 0, 0.6), 2)
    add("sd_slot", lambda bm: box(bm, (.46, .42, .06), (-1.32, -.72, .06)), (-0.8, 0, 0.35), 3)

    CORNERS = [(x, y) for x in (-1.55, 1.55) for y in (-1.05, 1.05)]

    def standoffs(bm):
        for x, y in CORNERS:
            cyl(bm, .075, .3, (x, y, -.18), "Z", 6)
    add("standoffs", standoffs, (0, 0, -0.7), 1)

    def screws(bm):                                                              # the board is screwed down last
        for x, y in CORNERS:
            hexbolt(bm, Vector((x, y, .03)), Vector((0, 0, 1)), .06, .04, .03, .2)
    add("screws", screws, (0, 0, 1.3), 6, spin=1.5, w=0.55)

    # copper: bundles of tracks between the parts, mounting holes and a row of vias round the edge
    ZT = .0318

    def tracks(pts, n, gap=.034):
        for k in range(n):
            off = (k - (n - 1) / 2) * gap
            path = []
            for i, (x, y) in enumerate(pts):
                ax, ay = pts[max(i - 1, 0)]
                bx, by = pts[min(i + 1, len(pts) - 1)]
                ln = math.hypot(bx - ax, by - ay) or 1.0
                path.append(Vector((x - (by - ay) / ln * off, y + (bx - ax) / ln * off, ZT)))
            line("pcb", "panel", path)

    tracks([(.25, .15), (.32, .36), (.40, .36)], 5)                               # SoC to memory
    tracks([(.25, -.15), (.32, -.36), (.40, -.36)], 5)
    tracks([(-.1, .35), (-.1, .52), (.16, .74), (1.14, .74)], 4)                  # to Ethernet
    tracks([(.25, 0), (.45, 0), (.55, -.08), (1.24, -.08)], 3)                    # to USB
    tracks([(-.3, .35), (-.3, .6), (-.55, .85), (-.55, .92)], 5)                  # to the pin header
    tracks([(-.25, -.35), (-.25, -.7), (-.6, -1.05), (-.6, -1.2)], 6)             # to the edge connector
    tracks([(-.45, -.1), (-.62, -.1), (-.8, -.28)], 2)                            # power
    tracks([(-1.09, -.72), (-.75, -.72), (-.45, -.42), (-.45, -.32)], 3)          # SD card
    rect = lambda cx, cy, w, h: [Vector((cx + sx * w / 2, cy + sy * h / 2, ZT)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for cx, cy, w, h in ((-.1, 0, .8, .8), (.66, .36, .6, .38), (.66, -.36, .6, .38), (-.95, -.42, .38, .38),
                         (-1.32, -.72, .54, .5), (1.45, .70, .7, .64), (1.5, -.05, .6, .58), (-.55, 1.02, 1.74, .28)):
        line("pcb", "panel", rect(cx, cy, w, h), closed=True)                    # component outlines
    for x, y in CORNERS:
        line("pcb", "seam", [Vector((x + .1 * math.cos(D(30 * k)), y + .1 * math.sin(D(30 * k)), ZT)) for k in range(12)], closed=True)
    line("pcb", "rivet", rect(0, 0, 3.24, 2.24), closed=True)
    line("soc", "panel", [Vector((-.1 + sx * .17, sy * .17, .1415)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], closed=True)
    line("ethernet", "panel", [Vector((1.793, .70 + sy * .14, .26 + sz * .09)) for sy, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))], closed=True)
    # small parts soldered to the board, pin rows and test points
    d = det("pcb")
    smd = [(-.62, .25), (-.5, .25), (-.38, .52), (-.2, .52), (.12, .5), (.34, .58), (.5, .12), (.5, -.12), (.34, -.58), (.1, -.5),
           (-.22, -.52), (-.4, -.52), (-.58, -.25), (-.62, -.12), (-.86, .1), (-.78, .1), (-.86, -.1), (-1.05, -.15), (-1.3, -.3),
           (-1.42, -.3), (1.0, .3), (1.0, .42), (1.12, .3), (.9, -.5), (1.0, -.5), (.62, .7), (.74, .7), (.86, .7), (-.2, .78),
           (-.08, .78), (.04, .78), (-1.45, .85), (-1.3, .85), (-1.45, .7), (.2, -.92), (.32, -.92), (.44, -.92)]
    for i, (x, y) in enumerate(smd):
        box(d, (.07, .04, .028) if i % 3 else (.04, .07, .028), (x, y, .044))
    cyl(d, .16, .05, (1.02, -.82, .055), "Z", 20)                                # coin cell
    sweep(d, [Vector((-.86, .42, .06)), Vector((-.7, .42, .06))], .035, 10)      # crystal
    box(d, (.3, .12, .09), (.5, 1.0, .075))                                      # debug header
    for x, y in ((-.1, .39), (-.1, -.39)):                                       # pin rows round the SoC and the memory
        line("pcb", "rivet", [Vector((x - .36, y, ZT)), Vector((x + .36, y, ZT))])
    for x in (-.49, .29):
        line("pcb", "rivet", [Vector((x, -.36, ZT)), Vector((x, .36, ZT))])
    for cy in (.36, -.36):
        for dy in (-.17, .17):
            line("pcb", "rivet", [Vector((.42, cy + dy, ZT)), Vector((.9, cy + dy, ZT))])
    line("pcb", "rivet", [Vector((-1.5, -1.0, ZT)), Vector((-.9, -1.0, ZT))])   # test points
    line("pcb", "rivet", [Vector((.2, 1.08, ZT)), Vector((1.0, 1.08, ZT))])
    line("pcb", "seam", [Vector((1.02 + .2 * math.cos(D(30 * k)), -.82 + .2 * math.sin(D(30 * k)), ZT)) for k in range(12)], closed=True)
    d = det("heatsink")
    for x, y in ((-.42, -.32), (.22, -.32), (-.42, .32), (.22, .32)):
        hexbolt(d, Vector((x, y, .19)), Vector((0, 0, 1)), .03, .025, .014, .05)
    d = det("usb")
    for z in (.12, .32):
        box(d, (.02, .36, .06), (1.765, -.05, z))
    emit(P)
    return g
