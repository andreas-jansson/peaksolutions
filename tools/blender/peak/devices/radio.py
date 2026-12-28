"""5G radio unit on a mast.

A die-cast housing open at the front, a board inside it, and the antenna
panel that closes it. Everything is schematic. The board carries the part the
site is about: SERDES lanes, drawn as differential pairs. They are exported
as lines named <part>__lane_<group><n>_<dir><polarity>, one object per trace,
so the site can route them, train them and run data along them:
    c0…c3  four lanes from the ASIC to the SFP cages (dir t = transmit pair,
           r = receive pair; polarity p / n)
    p0, p1 two lanes from the ASIC to the host processor
    j0…j3  one lane from the ASIC to each transceiver
    f0…f3  the two fibres of each SFP module (dir only)
and <part>__led_<n>, the outline of the link lamp of port n.

The mast is along Z; the antenna panel faces -Y.
"""

from ..lib import *


def build(name="radio", links=False):
    """links: the board for the site's radio (radio5g.py), laid out round its links: a wide PCIe bus to a second SoC
    (p0…p3), Ethernet through a PHY to its own port (e0, e1), and an I2C bus from that SoC to the SFP cages (i0)."""
    g = group(name)
    P = {}

    def add(name, build, ex=(0, 0, 0), seq=(0.0, 1.0), **kw):
        P[name] = part(g, name, build, ex, seq, **kw)

    RIM = -0.25                                   # the front edge of the housing
    BY = 0.09                                     # the component side of the board
    XS = (0.02, 0.16, 0.30, 0.44)                 # SFP cages along the bottom edge
    XT = (-0.36, -0.12, 0.12, 0.36)               # transceivers along the top
    AX, AZ, AW = 0.10, -0.08, 0.36                # the ASIC: centre and size
    SX, SZ, SW, SH = -0.34, -0.06, 0.18, 0.18     # the host processor
    if links:
        AX, SX, SW, SH = 0.16, -0.38, 0.16, 0.28
    TZ, TW = 0.60, 0.15                           # the transceivers: height on the board and size
    HOLES = ((-.49, -.91), (-.49, 0), (-.49, .91), (.49, .91), (.49, .30), (-.12, -.90))
    SCREWS = [(x, z) for x in (-.6, .6) for z in (-.8, -.25, .35, .95)]

    def B(x, z, lift=0.0022):
        """A point on the component side of the board."""
        return Vector((x, BY - lift, z))

    def chip(bm, x, z, w, h, t=0.02):
        box(bm, (w, t, h), (x, BY - t / 2, z))

    def octo(hw, hh, c, y):
        """A rectangle with cut corners, facing forward at depth y."""
        return [Vector((x, y, z)) for x, z in ((hw - c, hh), (hw, hh - c), (hw, c - hh), (hw - c, -hh),
                                               (c - hw, -hh), (-hw, c - hh), (-hw, hh - c), (c - hw, hh))]

    def hexhead(bm, p, d, r, tall):
        sweep(bm, [p, p + Vector(d) * tall], r, 6)

    def outline(owner, x, z, w, h, lift=0.0022, kind="panel"):
        line(owner, kind, [B(x - w / 2, z - h / 2, lift), B(x + w / 2, z - h / 2, lift),
                           B(x + w / 2, z + h / 2, lift), B(x - w / 2, z + h / 2, lift)], closed=True)

    def ring(owner, kind, c, r, axis="Y", n=12):
        a, b = {"Y": (Vector((1, 0, 0)), Vector((0, 0, 1))), "Z": (Vector((1, 0, 0)), Vector((0, 1, 0))),
                "X": (Vector((0, 1, 0)), Vector((0, 0, 1)))}[axis]
        line(owner, kind, [Vector(c) + (a * math.cos(2 * math.pi * k / n) + b * math.sin(2 * math.pi * k / n)) * r
                           for k in range(n)], closed=True)

    # ================================================================ housing
    def body(bm):
        skin(bm, [octo(.70, 1.10, .05, .25), octo(.70, 1.10, .05, RIM), octo(.645, 1.04, .03, RIM), octo(.645, 1.04, .03, .19)])
        for sx in (1, -1):                                                      # ribs down the sides
            for z in (-.75, -.45, -.15, .15, .45, .75):
                box(bm, (.03, .34, .035), (sx * .712, .02, z))
        for x, z in SCREWS:                                                     # lugs for the cover screws, cast into the wall
            box(bm, (.1, .1, .1), (.6 if x > 0 else -.6, RIM + .05, z))
        for x, z in HOLES:                                                      # standoffs for the board
            cyl(bm, .028, .08, (x, .15, z), "Y", 10)
        box(bm, (.5, .03, .7), (AX, .175, AZ + .1))                             # thermal pedestal behind the ASIC
    add("body", body, (0, 0, 0), (0.00, 0.12))
    for x, z in SCREWS:                                                         # threaded holes in the bosses
        bm = drk("body")
        bm.faces.new([bm.verts.new(Vector((x + .02 * math.cos(D(45 * k)), RIM - .001, z + .02 * math.sin(D(45 * k))))) for k in range(8)])
    line("body", "panel", octo(.672, 1.07, .04, RIM - .0015), closed=True)      # gasket groove
    line("body", "rivet", octo(.686, 1.085, .045, RIM - .0015), closed=True)
    for x, z in HOLES:
        ring("body", "panel", (x, .109, z), .016)
    for sx in (1, -1):
        side = lambda y, z: Vector((sx * .7015, y, z))
        line("body", "panel", [side(-.17, -.99), side(.17, -.99), side(.17, -.84), side(-.17, -.84)], closed=True)   # rating plate
        line("body", "rivet", [side(-.14, -.96), side(.14, -.96)])
        for y in (-.215, .215):
            line("body", "rivet", [side(y, -1.04), side(y, 1.04)])
    top = lambda x, y: Vector((x, y, 1.1015))
    line("body", "panel", [top(-.55, -.14), top(.55, -.14), top(.55, .14), top(-.55, .14)], closed=True)
    line("body", "rivet", [top(-.64, -.2), top(.64, -.2), top(.64, .2), top(-.64, .2)], closed=True)
    d = det("body")
    hexbolt(d, Vector((-.7, .12, -.9)), Vector((-1, 0, 0)), .03, .03, .014, .04)    # earthing stud
    sweep(d, [Vector((-.73, .12, -.9)), Vector((-.78, .12, -.9))], .012, 6)
    cyl(d, .04, .03, (.715, .1, .9), "X", 12)                                    # pressure vent
    ring("body", "panel", (.7315, .1, .9), .022, "X")
    for z in (-.6, .6):                                                          # lifting lugs
        box(d, (.02, .1, .08), (.705, -.12, z))
    floor = lambda x, z: Vector((x, .1885, z))                                   # ribs cast into the floor
    for z in (-.7, -.35, .35, .7):
        line("body", "panel", [floor(-.62, z), floor(.62, z)])
    for x in (-.35, .35):
        line("body", "panel", [floor(x, -1.0), floor(x, 1.0)])

    def heatsink(bm):
        box(bm, (1.3, .03, 2.0), (0, .265, 0))
        for i in range(18):
            box(bm, (.016, .24, 2.0), (-.62 + i * .07294, .4, 0))
    add("heatsink", heatsink, (0, 0.6, 0), (0.03, 0.15))
    d = det("heatsink")
    for x in (-.55, .55):
        for z in (-.85, 0, .85):
            hexbolt(d, Vector((x, .282, z)), Vector((0, 1, 0)), .026, .02, .012, .04)
    for z in (-.6, .6):                                                          # tie bars across the fins
        box(d, (1.26, .016, .03), (0, .512, z))

    def port_panel(bm):
        box(bm, (1.2, .4, .12), (0, 0, -1.16))
    add("port_panel", port_panel, (0, 0, -0.55), (0.05, 0.16))
    under = lambda x, y: Vector((x, y, -1.2212))
    bm = drk("port_panel")                                                       # the openings the modules go in by
    for x in XS:
        bm.faces.new([bm.verts.new(under(x + sx * .052, .055 + sy * .034)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    face = lambda x, z: Vector((x, -.2015, z))
    line("port_panel", "panel", [face(-.56, -1.205), face(.56, -1.205), face(.56, -1.115), face(-.56, -1.115)], closed=True)
    line("port_panel", "rivet", [face(-.57, -1.105), face(.57, -1.105)])
    for k, x in enumerate(XS):                                                   # a link lamp over each port
        line("port_panel", f"led_{k}", [face(x - .02, -1.175), face(x + .02, -1.175), face(x + .02, -1.145), face(x - .02, -1.145)], closed=True)
        line("port_panel", "panel", [face(x - .045, -1.195), face(x + .045, -1.195)])
    d = det("port_panel")
    hexbolt(d, Vector((.56, -.2, -1.16)), Vector((0, -1, 0)), .022, .02, .01, .03)
    hexbolt(d, Vector((-.56, -.2, -1.16)), Vector((0, -1, 0)), .022, .02, .01, .03)

    def handle(bm):
        box(bm, (.62, .07, .06), (0, 0, 1.28))
        for x in (-.28, .28):
            box(bm, (.06, .07, .12), (x, 0, 1.19))
    add("handle", handle, (0, 0, 0.6), (0.07, 0.17))
    d = det("handle")
    for x in (-.28, .28):
        hexbolt(d, Vector((x, -.036, 1.17)), Vector((0, -1, 0)), .02, .016, .01, .03)

    def bracket(bm):
        box(bm, (.5, .06, 1.3), (0, .62, 0))
        for z in (-.45, .45):
            for x in (-.17, .17):
                box(bm, (.05, .14, .1), (x, .55, z))
    add("bracket", bracket, (0, 0.6, 0), (0.08, 0.19))
    d = det("bracket")
    for z in (-.55, .55):
        for x in (-.18, .18):
            hexbolt(d, Vector((x, .65, z)), Vector((0, 1, 0)), .028, .025, .014, .05)
    for z in (-.2, .2):                                                          # tilt slots
        line("bracket", "panel", [Vector((x, .6505, z + dz)) for x, dz in ((-.12, -.03), (.12, -.03), (.12, .03), (-.12, .03))], closed=True)

    def clamp_(bm):
        for z in (-.45, .45):
            cyl(bm, .13, .1, (0, .8, z), "Z", 20)
            box(bm, (.36, .05, .06), (0, .8, z))
    add("clamp", clamp_, (0, 0.8, 0), (0.11, 0.21))
    d = det("clamp")
    for z in (-.45, .45):
        for x in (-.15, .15):
            hexbolt(d, Vector((x, .775, z)), Vector((0, -1, 0)), .03, .03, .014, .06)
        sweep(d, [Vector((.15 * math.cos(a), .8 + .15 * math.sin(a), z + .07)) for a in (D(-20 + 22 * k) for k in range(11))], .012, 6)   # U-bolt
    add("mast", lambda bm: cyl(bm, .085, 3.4, (0, .8, -.2), "Z", 20), (0, 1.0, 0), (0.13, 0.24))
    for z in (-1.2, .2, 1.2):
        ring("mast", "panel", (0, .8, z), .087, "Z", 20)

    def connectors(bm):                                                          # power and alarm
        for x in (-.42, -.24):
            cyl(bm, .055, .18, (x, -.04, -1.31), "Z", 16)
            cyl(bm, .08, .05, (x, -.04, -1.245), "Z", 6)
    add("rf_connectors", connectors, (0, 0, -0.6), (0.15, 0.25))
    d = det("rf_connectors")
    for x in (-.42, -.24):
        sweep(d, fillet([Vector((x, -.04, -1.4)), Vector((x, -.04, -1.62)), Vector((x - .08, -.04, -1.76)), Vector((x - .08, -.04, -2.0))], .06, 3), .024, 8)
        cyl(d, .062, .04, (x, -.04, -1.38), "Z", 12)                             # cable gland
        for z in (-1.3, -1.33):
            ring("rf_connectors", "panel", (x, -.04, z), .057, "Z", 16)

    # ================================================================ the board
    def asic_board(bm):
        box(bm, (1.06, .02, 1.9), (0, BY + .01, 0))
    add("asic_board", asic_board, (0, -1.0, 0), (0.18, 0.31))
    d = det("asic_board")
    for x, z in HOLES:                                                           # screws through the board
        hexhead(d, Vector((x, BY, z)), (0, -1, 0), .02, .014)
        ring("asic_board", "panel", (x, BY - .0022, z), .03)
    chip(d, SX, SZ, SW, SH, .022)                                                # host processor
    outline("asic_board", SX, SZ, SW * .7, SH * .7, .0245)
    for z in (.16, .28):                                                         # its memory
        chip(d, SX - .03, z, .15, .09, .014)
    chip(d, SX + .1, .22, .06, .07, .012)                                        # flash
    for i in range(9):                                                           # memory bus
        x = SX - .09 + i * .015
        line("asic_board", "panel", [B(x, SZ + SH / 2), B(x, .115)])
    for j, x in enumerate(XT):                                                   # transceivers and what follows them
        chip(d, x, TZ, TW, TW, .02)
        outline("asic_board", x, TZ, TW * .62, TW * .62, .0225)
        for sx in (-1, 1):
            chip(d, x + sx * .05, .75, .05, .04, .014)                           # amplifier
            cyl(d, .022, .05, (x + sx * .05, BY - .025, .87), "Y", 10)           # blind-mate jack to the filter
            ring("asic_board", "panel", (x + sx * .05, BY - .0022, .87), .034)
            line("asic_board", "panel", [B(px, pz) for px, pz in round2([(x + sx * .03, TZ + TW / 2), (x + sx * .03, .705), (x + sx * .05, .73)], .01, 2)])
            line("asic_board", "panel", [B(x + sx * .05, .77), B(x + sx * .05, .845)])
            chip(d, x + sx * .095, TZ + .03, .012, .022, .01)                    # decoupling
    if links:
        for z in (-.42, -.54, -.66):                                             # power stage, in a column beside the lanes
            chip(d, -.2, z, .09, .09, .06)
            outline("asic_board", -.2, z, .05, .05, .0625)
            chip(d, -.12, z, .045, .06, .012)
        for i in range(6):
            cyl(d, .026, .06, (-.068, BY - .03, -.42 - i * .064), "Y", 10)
        box(d, (.13, .07, .09), (-.23, BY - .035, -.87))                         # power inlet
        chip(d, -.40, -.47, .11, .11, .018)                                      # Ethernet PHY…
        outline("asic_board", -.40, -.47, .07, .07, .0205)
        box(d, (.17, .1, .15), (-.385, BY - .05, -.86))                          # …and its port
        outline("asic_board", -.385, -.86, .12, .1, .1025)
    else:
        for x, z in ((-.42, -.62), (-.30, -.62), (-.18, -.62)):                      # power stage: inductors…
            chip(d, x, z, .09, .09, .06)
            outline("asic_board", x, z, .05, .05, .0625)
        for i in range(6):                                                           # …bulk capacitors…
            cyl(d, .028, .06, (-.45 + i * .068, BY - .03, -.49), "Y", 10)
        for x in (-.42, -.30, -.18):                                                 # …and their controllers
            chip(d, x, -.74, .06, .06, .012)
            for sx in (-1, 1):
                chip(d, x + sx * .045, -.74, .016, .03, .01)
        box(d, (.2, .07, .09), (-.33, BY - .035, -.87))                              # power inlet
        for i in range(4):
            line("asic_board", "panel", [B(-.39 + i * .04, -.915, .0725), B(-.39 + i * .04, -.825, .0725)])
    chip(d, -.485, .42, .06, .08, .03)                                           # oscillator can
    chip(d, -.485, .60, .06, .07, .014)                                          # clock generator
    line("asic_board", "panel", [B(-.485, .46), B(-.485, .565)])                 # clock lines
    line("asic_board", "panel", [B(-.455, .60), B(XT[0] - TW / 2, .60)])
    for x, z in ((.44, -.2), (.44, -.3), (.44, -.4), (.45, .2), (.45, .13), (-.44, -.3), (-.36, -.3), (.2, .38), (.28, .38),
                 (-.44, .7), (-.44, .8), (.46, .05), (-.2, -.3), (-.2, -.38), (-.22, .05), (-.15, .05)):
        if links and x < -.1 and -.5 < z < .1:
            continue
        chip(d, x, z, .03, .016, .01)                                            # small parts
    line("asic_board", "rivet", [B(.5, -.3), B(.5, -.08)])                       # test points
    line("asic_board", "rivet", [B(.5, .45), B(.5, .75)])
    line("asic_board", "rivet", [B(-.5, .68), B(-.5, .84)])
    for x, z in ((-.5, -.75), (.5, -.55), (0, .92)):                             # fiducials
        ring("asic_board", "panel", (x, BY - .0022, z), .012, "Y", 8)
    # the ASIC's footprint: a grid of lands, seen until the chip lands on it
    for i in range(11):
        zz = AZ - AW * .43 + i * AW * .086
        line("asic_board", "rivet", [B(AX - AW * .44, zz), B(AX + AW * .44, zz)])
    outline("asic_board", AX, AZ, AW + .016, AW + .016)
    line("asic_board", "panel", [B(AX - AW / 2 - .008, AZ + AW / 2 - .03), B(AX - AW / 2 + .022, AZ + AW / 2 + .008)])   # pin 1
    # SFP cages: open frames, so the modules show as they slide in
    for x in XS:
        for sx in (-1, 1):
            box(d, (.006, .07, .2), (x + sx * .052, BY - .035, -.84))
        box(d, (.11, .07, .006), (x, BY - .035, -.74))
        for z in (-.79, -.9):
            box(d, (.11, .004, .012), (x, BY - .07, z))
        box(d, (.08, .035, .028), (x, BY - .018, -.757))                         # host connector
        line("asic_board", "rivet", [B(x - .04, -.722), B(x + .04, -.722)])

    # ---------------------------------------------------------------- SERDES lanes
    GAP = 0.006                                                                  # half the spacing of a pair

    def lane(owner, name, centre):
        """A differential pair along a centre path: two traces, exported one object each."""
        centre = round2(centre, .014, 3)
        for pol, side in (("p", GAP), ("n", -GAP)):
            line(owner, f"lane_{name}{pol}", [B(x, z) for x, z in offset2(centre, side)])
        return centre

    def caps(centre, at):
        """A coupling capacitor in each trace of a pair, `at` of the way along."""
        i = int(len(centre) * at)
        (x, z), (bx, bz) = centre[i], centre[min(i + 1, len(centre) - 1)]
        along = abs(bx - x) > abs(bz - z)
        for s in (GAP, -GAP):
            cx, cz = (x, z + s) if along else (x + s, z)
            chip(d, cx, cz, .016 if along else .009, .009 if along else .016, .008)

    zs = AZ - AW / 2 - .04                                                       # where the bus turns
    for i in range(8):                                                           # ASIC to the four cages
        k, sub = divmod(i, 2)
        xa, xb = AX - .14 + .04 * i, XS[k] + (-.025 if sub == 0 else .025)
        dx = xb - xa
        z1 = zs - abs(dx) - .06
        n = max(0, int((z1 + .585) / .07))
        path = [(xa, AZ - AW / 2), (xa, zs), (xb, zs - abs(dx))]
        path += wiggle((xb, z1), (xb, z1 - n * .07), .014, n) if n else []
        path += [(xb, -.725)]
        caps(lane("asic_board", f"c{k}_{'tr'[sub]}", path), .86)
    for i in range(8 if links else 4):                                           # ASIC to the host processor
        k, sub = divmod(i, 2)
        if links:
            z, n = SZ - .1225 + .035 * i, 2 + sub
            path = [(AX - AW / 2, z)] + wiggle((AX - AW / 2 - .04, z), (AX - AW / 2 - .04 - .05 * n, z), .009, n) + [(SX + SW / 2, z)]
            caps(lane("asic_board", f"p{k}_{'tr'[sub]}", path), .9)
            continue
        z = SZ - .06 + .04 * i
        path = [(AX - AW / 2, z)] + wiggle((AX - AW / 2 - .03, z), (AX - AW / 2 - .03 - .06 * (1 + sub), z), .012, 1 + sub) + [(SX + SW / 2, z)]
        caps(lane("asic_board", f"p{k}_{'tr'[sub]}", path), .82)
    zs = AZ + AW / 2 + .04
    for i in range(8):                                                           # ASIC to the four transceivers
        k, sub = divmod(i, 2)
        xa, xb = AX - .14 + .04 * i, XT[k] + (-.03 if sub == 0 else .03)
        dx = xb - xa
        z1 = zs + abs(dx) + .04
        n = max(0, int((.5 - z1) / .07))
        path = [(xa, AZ + AW / 2), (xa, zs), (xb, zs + abs(dx))]
        path += wiggle((xb, z1), (xb, z1 + n * .07), -.012, n) if n else []
        path += [(xb, TZ - TW / 2)]
        lane("asic_board", f"j{k}_{'tr'[sub]}", path)
    if links:
        for sub, dx in ((0, -.022), (1, .022)):                                  # Ethernet: SoC to PHY, PHY to port
            x = -.40 + dx
            lane("asic_board", f"e0_{'tr'[sub]}", [(x, SZ - SH / 2)] + wiggle((x, -.24), (x, -.36), .009 if sub else -.009, 2) + [(x, -.415)])
            lane("asic_board", f"e1_{'tr'[sub]}", [(x, -.525)] + wiggle((x, -.56), (x, -.74), .009 if sub else -.009, 3) + [(x, -.785)])
        lane("asic_board", "i0_t", [(-.32, SZ - SH / 2), (-.32, -.36), (-.285, -.395), (-.285, -.70), (.47, -.70)])   # I2C, past every cage
    # via fences beside the lane bundles
    line("asic_board", "rivet", [B(AX - .175, -.31), B(AX - .175, -.6)])
    line("asic_board", "rivet", [B(.5, -.5), B(.5, -.72)])

    # ---------------------------------------------------------------- the ASIC itself
    def asic(bm):
        box(bm, (AW, .018, AW), (AX, BY - .009, AZ))                             # substrate
        box(bm, (AW * .74, .03, AW * .74), (AX, BY - .033, AZ))                  # lid
    add("asic", asic, (0, -0.55, 0), (0.34, 0.45))
    top = lambda x, z: Vector((AX + x, BY - .0502, AZ + z))
    h = AW * .31
    line("asic", "panel", [top(-h, -h), top(h, -h), top(h, h), top(-h, h)], closed=True)
    line("asic", "panel", [top(-h, h - .04), top(-h + .04, h)])                  # pin 1
    sub = lambda x, z: Vector((AX + x, BY - .0202, AZ + z))
    h = AW * .46
    line("asic", "rivet", [sub(-h, -h), sub(h, -h), sub(h, h), sub(-h, h)], closed=True)   # capacitors round the lid
    d = det("asic")
    for sx, sz in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        chip(d, AX + sx * AW * .43, AZ + sz * AW * .2, .014, .03, .026)

    # ---------------------------------------------------------------- SFP modules and their fibres
    def sfp(bm):
        for x in XS:
            box(bm, (.09, .055, .425), (x, BY - .035, -.9875))                   # module, up inside its cage
            box(bm, (.1, .062, .06), (x, BY - .035, -1.23))                      # its head, below the panel
            for sx in (-1, 1):
                box(bm, (.032, .045, .09), (x + sx * .022, BY - .035, -1.305))   # fibre plugs
    add("cpri_sfp", sfp, (0, 0, -0.7), (0.42, 0.53))
    d = det("cpri_sfp")
    for k, x in enumerate(XS):
        y = BY - .035
        sweep(d, fillet([Vector((x - .054, y - .034, -1.215)), Vector((x - .054, y - .034, -1.3)),
                         Vector((x + .054, y - .034, -1.3)), Vector((x + .054, y - .034, -1.215))], .02, 3), .006, 6)   # bail latch
        for sx, way in ((-1, "t"), (1, "r")):
            xm = .24 + (k - 1.5) * .034 + sx * .008
            run = fillet([Vector((x + sx * .022, y, -1.35)), Vector((x + sx * .022, y, -1.5)),
                          Vector((xm, y, -1.72)), Vector((xm, y, -2.05))], .09, 4)
            sweep(d, run, .008, 6)
            cyl(d, .013, .05, (x + sx * .022, y, -1.372), "Z", 8)                # strain relief
            line("cpri_sfp", f"lane_f{k}_{way}", [p + Vector((0, -.0095, 0)) for p in run])
        for z in (-.8, -.86, -.92):                                              # label and vents on the module
            line("cpri_sfp", "panel", [Vector((x - .03, y - .0282, z)), Vector((x + .03, y - .0282, z))])
    sweep(d, [Vector((.17, BY - .035, -1.82)), Vector((.31, BY - .035, -1.82))], .012, 6)   # tie round the bundle

    # ================================================================ closing it up
    def shield(bm):                                                              # can over the transceivers
        y0 = BY - .058
        box(bm, (.9, .004, .25), (0, y0, TZ))
        for z in (TZ - .125, TZ + .125):
            box(bm, (.9, .058, .004), (0, BY - .029, z))
        for x in (-.45, .45):
            box(bm, (.004, .058, .25), (x, BY - .029, TZ))
    add("shield", shield, (0, -0.5, 0), (0.80, 0.87))
    lid = lambda x, z: Vector((x, BY - .0625, z))
    for z in (TZ - .08, TZ - .04, TZ, TZ + .04, TZ + .08):
        line("shield", "rivet", [lid(-.42, z), lid(.42, z)])
    line("shield", "panel", [lid(-.435, TZ - .11), lid(.435, TZ - .11), lid(.435, TZ + .11), lid(-.435, TZ + .11)], closed=True)

    def filter_(bm):                                                             # cavity filters between board and antenna
        box(bm, (1.0, .13, .2), (0, -.125, .83))
        box(bm, (1.0, .13, .5), (0, -.125, .47))
    add("filter", filter_, (0, -0.9, 0), (0.82, 0.90))
    d = det("filter")
    ff = lambda x, z: Vector((x, -.1905, z))
    for r in range(3):                                                           # tuning screws with their lock nuts
        for c in range(8):
            p = ff(-.42 + c * .12, .3 + r * .14)
            hexhead(d, p, (0, -1, 0), .02, .012)
            sweep(d, [p, p + Vector((0, -.034, 0))], .007, 6)
    for x in XT:                                                                 # ports to the antenna panel
        for sx in (-1, 1):
            cyl(d, .024, .05, (x + sx * .05, -.21, .86), "Y", 10)
    for x in (-.48, -.24, 0, .24, .48):                                          # lid screws
        for z in (.235, .705, .92):
            hexhead(d, ff(x, z), (0, -1, 0), .012, .008)
    for x in (-.36, -.12, .12, .36):
        line("filter", "panel", [ff(x - .12, .225), ff(x - .12, .715)])
    line("filter", "rivet", [ff(-.49, .225), ff(.49, .225)])

    def gasket(bm):
        skin(bm, [octo(.69, 1.09, .05, RIM), octo(.69, 1.09, .05, RIM - .012), octo(.655, 1.05, .03, RIM - .012), octo(.655, 1.05, .03, RIM)], loop=True)
    add("gasket", gasket, (0, -0.6, 0), (0.86, 0.92), w=0.7)

    add("radome", lambda bm: skin(bm, [octo(.68, 1.08, .05, RIM - .012), octo(.68, 1.08, .05, -.33)]), (0, -0.8, 0), (0.88, 0.95))   # antenna panel
    front = lambda x, z: Vector((x, -.3315, z))
    line("radome", "rivet", octo(.64, 1.04, .04, -.3315), closed=True)
    line("radome", "panel", octo(.56, .9, .03, -.3315), closed=True)
    bm = drk("radome")                                                           # holes for the cover screws
    for x, z in SCREWS:
        bm.faces.new([bm.verts.new(front(x + .024 * math.cos(D(45 * k)), z + .024 * math.sin(D(45 * k)))) for k in range(8)])

    def array(bm):
        for c in range(4):
            for r in range(6):
                x, z = -.45 + c * .3, -.7 + r * .28 + .05
                box(bm, (.16, .012, .16), (x, -.352, z))                         # patch, standing off the panel
                box(bm, (.2, .012, .02), (x, -.364, z))
                box(bm, (.02, .012, .2), (x, -.364, z))
                for sx, sz in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
                    box(bm, (.014, .018, .014), (x + sx * .06, -.339, z + sz * .06))
    add("array", array, (0, -1.0, 0), (0.91, 0.975))
    for c in range(4):                                                           # feed lines up each column
        x = -.45 + c * .3
        line("array", "panel", [front(x + .1, -.74), front(x + .1, .84)])
        for r in range(6):
            z = -.65 + r * .28
            line("array", "panel", [front(x + .1, z), front(x + .082, z)])

    def screws(bm):                                                              # the panel is screwed down last
        for x, z in SCREWS:
            hexbolt(bm, Vector((x, -.332, z)), Vector((0, -1, 0)), .038, .03, .018, .12)
    add("screws", screws, (0, -0.5, 0), (0.94, 1.0), spin=1.0, w=0.55)

    emit(P)
    return g
