"""Helikopter 14 (the Swedish NH90, with the tall cabin), built round its radar
warning system.

The hull is a set of thick shells with facetted sides, the way the real one
is; inside are the cockpit, the engines and gearbox, and the parts this device
is about: four warning antennas looking out to the corners (rwr_fl, rwr_fr,
rwr_rl, rwr_rr), the computer they lead to (rwr_computer), the data bus
between them (bus) and the crew's display (rwr_display). The search radar sits
where the maritime version has it: in a flat round radome under the front of
the fuselage (radome, with the antenna, radar, inside). Proportions follow
the published outside dimensions; what is inside, and where, is schematic.

Metres. The nose is along +X, left is +Y, up is +Z, the ground is z = 0 and
the rotor mast stands at x = y = 0. The site turns blade_*, rotor_hub about
the mast and tail_rotor about its own shaft.
"""

from ..lib import *


def build():
    g = group("heli")
    P = {}
    ORDER = ("cabin", "floor", "cockpit", "tailcone", "boom", "fin", "gearbox", "engine_l", "engine_r", "bus", "rwr_computer",
             "rwr_display", "seat_l", "seat_r", "rwr_fl", "rwr_fr", "rwr_rl", "rwr_rr", "radar", "radome", "gear_nose", "gear_l", "gear_r",
             "sponson_l", "sponson_r", "stabiliser", "nose", "windscreen", "cowl", "exhaust_l", "exhaust_r", "door_l", "door_r",
             "tail_rotor", "rotor_hub", "blade_1", "blade_2", "blade_3", "blade_4", "hub_bolts")

    def add(name, shape, ex=(0, 0, 0), **kw):
        i = ORDER.index(name)
        t1 = 0.12 + 0.88 * i / (len(ORDER) - 1)
        P[name] = part(g, name, shape, ex, (max(0.0, t1 - 0.13) if i else 0.0, t1), **kw)

    # ------------------------------------------------------------ the hull's sections
    # x: bottom, widest and top height; half width at each
    HULL = ((5.20, 1.02, 1.24, 1.44, .10, .20, .10), (4.95, .86, 1.22, 1.60, .32, .50, .26), (4.55, .72, 1.22, 1.86, .52, .78, .44),
            (4.10, .62, 1.26, 2.14, .68, .98, .56), (3.40, .55, 1.36, 2.66, .82, 1.16, .66), (2.80, .52, 1.44, 2.94, .90, 1.25, .78),
            (2.00, .50, 1.50, 3.02, .96, 1.30, .92), (-2.40, .50, 1.50, 3.02, .96, 1.30, .92), (-3.30, .70, 1.62, 3.02, .88, 1.22, .84),
            (-4.40, 1.22, 1.98, 2.98, .60, .94, .62), (-5.60, 1.76, 2.32, 2.94, .32, .60, .38), (-7.40, 2.14, 2.56, 3.02, .20, .36, .22),
            (-9.60, 2.36, 2.74, 3.14, .14, .24, .14))
    XS = [s[0] for s in HULL][::-1]
    F = [pchip(XS, [s[k] for s in HULL][::-1]) for k in range(1, 7)]

    def facet(x, zb, zm, zt, wb, wm, wt, r=.22, steps=3):
        """A six-sided section with rounded edges, anticlockwise from the lower left: 6 * (steps + 1) points."""
        c = [Vector((x, wb, zb)), Vector((x, wm, zm)), Vector((x, wt, zt)), Vector((x, -wt, zt)), Vector((x, -wm, zm)), Vector((x, -wb, zb))]
        out = []
        for i, b in enumerate(c):
            a, d = c[i - 1], c[(i + 1) % 6]
            p1 = b + (a - b).normalized() * min(r, (a - b).length * .42)
            p2 = b + (d - b).normalized() * min(r, (d - b).length * .42)
            for s in range(steps + 1):
                t = s / steps
                out.append(p1.lerp(b, t).lerp(b.lerp(p2, t), t))
        return out

    def hull(x, grow=0.0):
        zb, zm, zt, wb, wm, wt = (f(x) for f in F)
        return facet(x, zb - grow, zm, zt + grow, max(.02, wb + grow * .7), max(.03, wm + grow), max(.02, wt + grow * .7))

    N = 24                                                         # 0-3 lower left edge, 4-7 left, 8-11 upper left, 12-15 upper right, 16-19 right, 20-23 lower right

    def tube(bm, xs, t=.05):
        """A length of hull with a wall."""
        skin(bm, [hull(x) for x in xs] + [hull(x, -t) for x in reversed(xs)], loop=True)

    def patch(bm, xs, i0, i1, out=.012, t=.05):
        """Part of the hull's skin, from point i0 to i1 round the section."""
        skin(bm, [hull(x, out)[i0:i1 + 1] + hull(x, out - t)[i0:i1 + 1][::-1] for x in xs])

    def frame(owner, x, kind="panel", grow=.004, i0=0, i1=None):
        r = hull(x, grow)
        line(owner, kind, r if i1 is None else r[i0:i1 + 1], closed=i1 is None)

    def along(owner, i, xs, kind="panel", grow=.004):
        line(owner, kind, [hull(x, grow)[i % N] for x in xs])

    def side(x, z, s, grow=.008):
        """The point on the hull's side at height z."""
        zb, zm, zt, wb, wm, wt = (f(x) for f in F)
        w = wb + (wm - wb) * clamp((z - zb) / (zm - zb)) if z < zm else wm + (wt - wm) * clamp((z - zm) / (zt - zm))
        return Vector((x, s * (w + grow), z))

    def pane(owner, pts, s, grow=.016):
        bm = drk(owner)
        bm.faces.new([bm.verts.new(side(x, z, s, grow)) for x, z in pts])
        line(owner, "seam", [side(x, z, s, grow + .004) for x, z in pts], closed=True)

    def rr(cx, cz, w, h, c=.08):
        return [(cx - w / 2 + c, cz - h / 2), (cx + w / 2 - c, cz - h / 2), (cx + w / 2, cz - h / 2 + c), (cx + w / 2, cz + h / 2 - c),
                (cx + w / 2 - c, cz + h / 2), (cx - w / 2 + c, cz + h / 2), (cx - w / 2, cz + h / 2 - c), (cx - w / 2, cz - h / 2 + c)]

    # ------------------------------------------------------------ hull
    CAB = stations(-3.0, 2.2, .65)
    add("cabin", lambda bm: tube(bm, CAB))
    for x in (-2.6, -1.9, 1.3, 1.9):
        frame("cabin", x)
    for x in (-2.95, 2.15):
        frame("cabin", x, "seam")
    for i in (1, 5, 9, 14, 18, 22):
        along("cabin", i, CAB)
        along("cabin", i, CAB, "rivet", .006)
    for s in (1, -1):
        for x in (-2.2,):
            pane("cabin", rr(x, 2.12, .46, .5), s)
    d = det("cabin")
    for x, y in ((1.5, .3), (-2.5, -.25)):                         # aerials on the back
        prism(d, [(x - .16, 3.0), (x + .12, 3.0), (x - .02, 3.32), (x - .12, 3.32)], .03, "XZ", y)
    cyl(d, .09, .1, (-1.2, 0, .47), "Z", 14)                       # cargo hook
    box(d, (.5, .5, .05), (.4, 0, .48))                            # Doppler panel

    add("floor", lambda bm: box(bm, (5.0, 1.7, .05), (-.3, 0, .82)), (0, 0, -1.6))
    for y in (-.6, -.2, .2, .6):
        line("floor", "panel", [Vector((-2.7, y, .848)), Vector((2.1, y, .848))])
    d = det("floor")
    for s in (1, -1):                                              # troop seats along the sides
        for k in range(5):
            box(d, (.44, .38, .05), (-2.4 + k * .56, s * .72, 1.2))
            box(d, (.44, .05, .6), (-2.4 + k * .56, s * .9, 1.52))

    # cockpit: the lower skin; the glass above it is its own part
    NOSE_X, GLASS = 4.55, (stations(2.25, 4.55, .38), 6, 17)
    def cockpit(bm):
        xs = stations(2.2, NOSE_X, .39)
        skin(bm, [hull(x)[17:] + hull(x)[:7] + (hull(x, -.05)[17:] + hull(x, -.05)[:7])[::-1] for x in xs])
        box(bm, (.12, 1.7, .5), (3.55, 0, 1.62), (0, D(-14), 0))    # instrument panel
        box(bm, (.9, .34, .4), (3.1, 0, 1.05))                      # console between the seats
    add("cockpit", cockpit, (2.0, 0, 0))
    xs = stations(2.25, 4.5, .4)
    for i in (1, 22, 4, 19):
        along("cockpit", i, xs)
    for x in (2.6, 3.3, 4.0):
        r = hull(x, .004)
        line("cockpit", "panel", r[17:] + r[:7])
    for s in (1, -1):                                              # chin windows and cockpit doors
        pane("cockpit", [(3.75, .92), (4.25, .98), (4.2, 1.2), (3.75, 1.2)], s)
        line("cockpit", "seam", [side(x, z, s, .012) for x, z in ((2.55, .8), (3.45, .8), (3.45, 1.5), (2.55, 1.6))])
    add("windscreen", lambda bm: patch(bm, GLASS[0], GLASS[1], GLASS[2], .0, .035), (.9, 0, 1.3))
    for x in (2.9, 3.6):
        frame("windscreen", x, "seam", .012, 6, 17)
    for i in (9, 11, 12, 14):
        along("windscreen", i, GLASS[0], "seam", .012)
    add("nose", lambda bm: skin(bm, [hull(x) for x in (5.2, 5.08, 4.95, 4.75, 4.57)]), (2.6, 0, 0))    # weather radar inside
    frame("nose", 4.8); frame("nose", 4.6, "seam")

    TC = stations(-5.6, -3.0, .52)
    add("tailcone", lambda bm: tube(bm, TC), (-1.6, 0, -.2))
    for x in (-3.05, -5.55):
        frame("tailcone", x, "seam")
    for x in (-3.7, -4.4, -5.0):
        frame("tailcone", x)
    line("tailcone", "seam", [hull(x, .01)[0] for x in TC]); line("tailcone", "seam", [hull(x, .01)[23] for x in TC])      # the ramp
    for i in (5, 9, 14, 18):
        along("tailcone", i, TC, "rivet")
    BM = stations(-9.6, -5.6, .8)
    add("boom", lambda bm: tube(bm, BM, .04), (-2.8, 0, 0))
    for x in BM[1:-1]:
        frame("boom", x)
    frame("boom", -5.65, "seam")
    for i in (5, 9, 14, 18):
        along("boom", i, BM, "rivet")
    d = det("boom")
    sweep(d, fillet([Vector((-5.9, 0, 3.02)), Vector((-7.6, 0, 3.12)), Vector((-9.3, 0, 3.24))], .3, 4), .07, 10)          # drive shaft cover

    # ------------------------------------------------------------ tail
    ROT = Vector((-10.15, .46, 4.02))                               # the tail rotor's middle
    FINS = [(2.42, -9.15, -10.55, 0, .20), (3.1, -9.35, -10.75, 0, .17), (3.9, -9.75, -10.85, 0, .15), (4.55, -10.1, -10.95, 0, .13)]
    add("fin", lambda bm: surface(bm, FINS, orient="fin"), (-3.4, 0, 1.2))
    fin = lambda x, z, s: Vector((x, s * .1, z))
    for s in (1, -1):
        line("fin", "panel", [fin(-9.6, 2.7, s), fin(-10.5, 2.7, s)]); line("fin", "panel", [fin(-9.75, 3.3, s), fin(-10.7, 3.3, s)])
        line("fin", "rivet", [fin(-10.45, 2.6, s), fin(-10.75, 4.3, s)])
    d = det("fin")
    cyl(d, .2, .4, (ROT.x, .2, ROT.z), "Y", 16)                     # tail gearbox
    add("stabiliser", lambda bm: surface(bm, [(.08, -9.75, -10.7, 0, .13), (1.1, -9.85, -10.7, .02, .12), (2.05, -9.98, -10.65, .04, .1)], side=-1, base=3.62), (0, -2.0, 0))
    line("stabiliser", "panel", [Vector((-10.45, -.2, 3.7)), Vector((-10.45, -1.95, 3.71))])

    def tail_rotor(bm):
        cyl(bm, .17, .16, ROT, "Y", 16)
        for k in range(4):
            a = D(20 + 90 * k); u, v = Vector((math.cos(a), 0, math.sin(a))), Vector((-math.sin(a), 0, math.cos(a)))
            pts = [(.12, .06), (.4, .16), (1.5, .16), (1.6, .10), (1.6, -.10), (1.5, -.13), (.4, -.13), (.12, -.06)]
            lo = [bm.verts.new(ROT + u * p + v * q + Vector((0, -.018, 0))) for p, q in pts]; hi = [bm.verts.new(ROT + u * p + v * q + Vector((0, .018, 0))) for p, q in pts]
            bm.faces.new(lo); bm.faces.new(hi[::-1])
            for i in range(8):
                j = (i + 1) % 8; bm.faces.new((lo[i], hi[i], hi[j], lo[j]))
    add("tail_rotor", tail_rotor, (0, 2.0, 0))

    # ------------------------------------------------------------ engines, gearbox, rotor
    def cowl(bm):
        T = ((2.05, 3.06, 3.12, .55, .40), (1.5, 3.12, 3.42, .92, .62), (.7, 3.16, 3.78, 1.06, .74), (-.6, 3.16, 3.86, 1.08, .76), (-1.9, 3.14, 3.74, 1.02, .70), (-3.1, 3.08, 3.42, .80, .46), (-4.0, 3.04, 3.12, .40, .2))
        R = [facet(x, 2.98, zm - .02, zt, wm * .97, wm, wt, .16) for x, zm, zt, wm, wt in T]
        skin(bm, R + [[Vector((p.x, p.y * .94, 2.98 + (p.z - 2.98) * .93)) for p in r] for r in reversed(R)], loop=True)
        cyl(bm, .5, .12, (0, 0, 3.88), "Z", 24, .4)
    add("cowl", cowl, (0, 0, 2.6))
    for x, w, z in ((.7, 1.07, 3.17), (-.6, 1.09, 3.17), (-1.9, 1.03, 3.15)):
        for s in (1, -1):
            line("cowl", "panel", [Vector((x, s * w, z)), Vector((x, s * w * .7, z + .6))])
    for s in (1, -1):                                              # air intakes, and grilles over the gearbox
        bm = drk("cowl"); bm.faces.new([bm.verts.new(Vector(p)) for p in ((1.62, s * .30, 3.16), (1.62, s * .84, 3.16), (1.36, s * .78, 3.44), (1.36, s * .34, 3.52))])
        for k in range(5):
            line("cowl", "panel", [Vector((-.2 - k * .12, s * .96, 3.44)), Vector((-.2 - k * .12, s * .86, 3.66))])

    for s, n in ((1, "l"), (-1, "r")):
        def engine(bm, s=s):
            y = s * .60
            for x0, x1, r0, r1 in ((.75, .45, .2, .25), (.45, -.3, .25, .25), (-.3, -.42, .31, .31), (-.42, -1.2, .27, .29), (-1.2, -1.3, .33, .33), (-1.3, -1.9, .25, .2)):
                sweep(bm, [Vector((x0, y, 3.4)), Vector((x1, y, 3.4))], lambda t, a=r0, b=r1: a + (b - a) * t, 20)
        add(f"engine_{n}", engine, (0, s * 1.7, 1.5))
        d = det(f"engine_{n}")
        for k in range(4):
            a = D(40 + 80 * k); o = Vector((0, math.cos(a), math.sin(a)))
            sweep(d, fillet([Vector((.3, s * .6, 3.4)) + o * .29, Vector((-.2, s * .6, 3.4)) + o * .36, Vector((-1.15, s * .6, 3.4)) + o * .33], .1, 3), .018, 6)
        box(d, (.3, .16, .14), (.05, s * .6, 3.1))
        add(f"exhaust_{n}", lambda bm, s=s: skin(bm, [circle_ring(x, y * s, z, r, 18) for x, y, z, r in ((-1.95, .62, 3.4, .22), (-2.5, .72, 3.4, .24), (-3.1, .92, 3.44, .27), (-3.1, .92, 3.44, .22), (-2.5, .72, 3.4, .19), (-1.95, .62, 3.4, .17))], loop=True), (-1.0, s * 1.8, .9))
        bm = drk(f"exhaust_{n}"); bm.faces.new([bm.verts.new(p) for p in circle_ring(-3.0, s * .9, 3.43, .21, 14)])

    def gearbox(bm):
        cyl(bm, .46, .5, (0, 0, 3.2), "Z", 24); cyl(bm, .46, .3, (0, 0, 3.6), "Z", 24, .24); cyl(bm, .13, .75, (0, 0, 4.0), "Z", 16)
        cyl(bm, .3, .06, (0, 0, 4.0), "Z", 24)                      # swashplate
        cyl(bm, .08, 1.5, (-1.0, 0, 3.32), "X", 12)
    add("gearbox", gearbox, (0, 0, 1.3))
    d = det("gearbox")
    for k in range(12):
        a = D(30 * k); hexbolt(d, Vector((.4 * math.cos(a), .4 * math.sin(a), 3.45)), Vector((0, 0, 1)), .03, .04, .012, .05)
    HZ = 4.32
    ANG = [38, 128, 218, 308]
    def rotor_hub(bm):
        cyl(bm, .3, .2, (0, 0, HZ), "Z", 24); cyl(bm, .34, .05, (0, 0, HZ + .12), "Z", 24); cyl(bm, .2, .1, (0, 0, HZ + .19), "Z", 20, .08)
        for a in ANG:
            box(bm, (.72, .2, .14), (.62 * math.cos(D(a)), .62 * math.sin(D(a)), HZ), (0, 0, D(a)))
    add("rotor_hub", rotor_hub, (0, 0, 1.8))
    d = det("rotor_hub")
    for a in ANG:                                                  # pitch links and dampers
        q = lambda r, t, z: Vector((r * math.cos(D(a)) - t * math.sin(D(a)), r * math.sin(D(a)) + t * math.cos(D(a)), z))
        sweep(d, [q(.29, .2, 4.0), q(.52, .2, HZ - .02)], .024, 8); sweep(d, [q(.34, -.17, HZ), q(.86, -.17, HZ)], .04, 10)
    for k, a in enumerate(ANG):
        c, s = math.cos(D(a)), math.sin(D(a))
        def blade(bm, c=c, s=s):
            plan = [(.86, .10), (1.35, .12), (1.7, .30), (7.35, .30), (7.95, .12), (8.15, -.12), (8.1, -.32), (7.5, -.36), (1.7, -.34), (1.35, -.12), (.86, -.10)]
            prism(bm, [(r * c - t * s, r * s + t * c) for r, t in plan], .055, "XY", HZ - .03)
        add(f"blade_{k + 1}", blade, (1.7 * c, 1.7 * s, .9))
        q = lambda r, t: Vector((r * c - t * s, r * s + t * c, HZ + .028))
        line(f"blade_{k + 1}", "panel", [q(1.7, .19), q(7.3, .19)]); line(f"blade_{k + 1}", "panel", [q(7.3, .30), q(7.3, -.35)])
    def hub_bolts(bm):
        for a in ANG:
            for r, t in ((.8, .06), (.8, -.06), (.95, .06), (.95, -.06)):
                hexbolt(bm, Vector((r * math.cos(D(a)) - t * math.sin(D(a)), r * math.sin(D(a)) + t * math.cos(D(a)), HZ + .07)), Vector((0, 0, 1)), .034, .05, .016, .16)
    add("hub_bolts", hub_bolts, (0, 0, 1.0), spin=1.0, w=.55)

    # ------------------------------------------------------------ gear, sponsons, doors, seats
    def gear_nose(bm):
        for y in (.17, -.17):
            wheel(bm, Vector((3.75, y, .27)), .27, .18)
        cyl(bm, .05, .34, (3.75, 0, .27), "Y", 10); sweep(bm, [Vector((3.75, 0, .27)), Vector((3.7, 0, .95))], .06, 10)
    add("gear_nose", gear_nose, (0, 0, -1.4))
    for s, n in ((1, "l"), (-1, "r")):
        def gear(bm, s=s):
            wheel(bm, Vector((-2.05, s * 1.62, .34)), .34, .28); sweep(bm, [Vector((-2.05, s * 1.62, .34)), Vector((-1.35, s * 1.5, .74))], .075, 10); sweep(bm, [Vector((-1.95, s * 1.55, .45)), Vector((-1.9, s * 1.4, .95))], .05, 10)
        add(f"gear_{n}", gear, (0, s * .7, -1.3))
        add(f"sponson_{n}", lambda bm, s=s: skin(bm, [super_ring(x, s * y, z, hw, hh, 3.2) for x, y, z, hw, hh in ((-.1, 1.2, .82, .1, .12), (-.5, 1.32, .84, .32, .26), (-1.4, 1.4, .86, .42, .32), (-2.4, 1.4, .92, .4, .3), (-3.1, 1.24, 1.0, .16, .16))]), (0, s * 1.9, -.3))
        line(f"sponson_{n}", "panel", super_ring(-1.0, s * 1.37, .85, .4, .302, 3.2), closed=True); line(f"sponson_{n}", "panel", super_ring(-2.0, s * 1.4, .895, .418, .316, 3.2), closed=True)
        a, b = (3, 9) if s > 0 else (14, 20)
        add(f"door_{n}", lambda bm, a=a, b=b: patch(bm, stations(-1.3, .75, .5), a, b, .03, .05), (0, s * 1.7, 0))
        for x in (-1.27, .72):
            frame(f"door_{n}", x, "seam", .036, a, b)
        for x in (-.72, .18):
            pane(f"door_{n}", rr(x, 2.1, .52, .56), s, .05)
        def seat(bm, s=s):
            box(bm, (.5, .48, .1), (2.75, s * .52, 1.22)); box(bm, (.12, .48, .85), (2.48, s * .52, 1.66), (0, D(-8), 0)); box(bm, (.1, .28, .24), (2.42, s * .52, 2.2)); box(bm, (.36, .3, .3), (2.72, s * .52, 1.02))
        add(f"seat_{n}", seat, (.2, s * .5, 1.2))

    # ------------------------------------------------------------ the search radar, under the belly behind the nose wheel
    RX, RR = 2.42, .80
    def radome(bm):
        prof = [(.56, RR * .93), (.49, RR * .985), (.36, RR), (.23, RR * .985), (.15, RR * .93), (.105, RR * .80), (.09, RR * .5)]
        skin(bm, [circle_ring_z(RX, z, q) for z, q in prof] + [circle_ring_z(RX, z + .03, q - .03) for z, q in reversed(prof)], loop=True)
        cyl(bm, RR * .52, .03, (RX, 0, .105), "Z", 40)
    circle_ring_z = lambda x, z, q, n=48: [Vector((x + q * math.cos(2 * math.pi * k / n), q * math.sin(2 * math.pi * k / n), z)) for k in range(n)]
    add("radome", radome, (1.75, 0, -1.5))
    line("radome", "seam", circle_ring_z(RX, .50, RR * .985 + .005), closed=True); line("radome", "panel", circle_ring_z(RX, .23, RR * .975 + .004), closed=True)
    def radar(bm):
        cyl(bm, .16, .06, (RX, 0, .51), "Z", 24); cyl(bm, .07, .14, (RX, 0, .40), "Z", 16)
        box(bm, (.10, 1.2, .22), (RX + .05, 0, .30)); box(bm, (.12, .34, .10), (RX - .06, 0, .30))      # the flat antenna, and what drives it
    add("radar", radar, (1.6, 0, -1.2))
    for k in range(-5, 6):
        line("radar", "panel", [Vector((RX + .102, k * .1, .20)), Vector((RX + .102, k * .1, .40))])

    # ------------------------------------------------------------ the radar warning system
    CORNER = {"fl": (4.30, 1, 40), "fr": (4.30, -1, 40), "rl": (-4.55, 1, 140), "rr": (-4.55, -1, 140)}
    PCS = Vector((1.55, -.42, 1.12))                               # the computer
    spots = {}
    for n, (x, s, yaw) in CORNER.items():
        z = 1.42 if x > 0 else 2.1
        d_ = Vector((math.cos(D(yaw)), s * math.sin(D(yaw)), 0)); c = side(x, z, s, .0)
        spots[n] = c
        def antenna(bm, c=c, d_=d_):
            sweep(bm, [c - d_ * .30, c - d_ * .02], .20, 24); sweep(bm, [c - d_ * .02, c + d_ * .05], .25, 24); sweep(bm, [c + d_ * .05, c + d_ * .10, c + d_ * .13], lambda t: .215 - .1 * t * t, 24)
        add(f"rwr_{n}", antenna, (d_.x * 1.5, d_.y * 1.5, 0))
        u = Vector((0, 0, 1)); v = d_.cross(u)
        for half in (0, math.pi):                                  # the two arms of the spiral
            line(f"rwr_{n}", "seam", [c + d_ * .136 + (u * math.cos(half + t * .42) + v * math.sin(half + t * .42)) * (.008 + .0032 * t) for t in range(0, 34)])
        det_ = det(f"rwr_{n}")
        for k in range(8):
            a = D(45 * k); hexbolt(det_, c + d_ * .05 + (u * math.cos(a) + v * math.sin(a)) * .232, d_, .013, .014, .006, .03)
        sweep(det_, [c - d_ * .30, c - d_ * .38], .03, 8)

    def computer(bm):
        box(bm, (.62, .42, .34), PCS)
        for k in range(9):
            box(bm, (.012, .40, .05), PCS + Vector((-.24 + k * .06, 0, .19)))
    add("rwr_computer", computer, (.2, -.9, 1.5))
    fx = PCS.x + .312
    d = det("rwr_computer")
    for k, y in enumerate((-.13, -.04, .05, .14)):                 # one connector for each antenna, and two for the bus
        cyl(d, .034, .05, (fx + .02, PCS.y + y, PCS.z + .08), "X", 12)
    for y in (-.08, .08):
        cyl(d, .026, .05, (fx + .02, PCS.y + y, PCS.z - .05), "X", 12)
    line("rwr_computer", "seam", [Vector((fx, PCS.y - .2, PCS.z - .16)), Vector((fx, PCS.y + .2, PCS.z - .16)), Vector((fx, PCS.y + .2, PCS.z + .16)), Vector((fx, PCS.y - .2, PCS.z + .16))], closed=True)
    line("rwr_computer", "panel", [Vector((fx + .002, PCS.y - .17, PCS.z - .12)), Vector((fx + .002, PCS.y + .17, PCS.z - .12))])

    DSP = Vector((3.46, -.42, 1.76))
    def display(bm):
        box(bm, (.08, .36, .36), DSP, (0, D(-14), 0)); cyl(bm, .15, .03, DSP - Vector((.05, 0, 0)), "X", 28)
    add("rwr_display", display, (-.1, -.4, 1.5))
    face = lambda r, a: DSP + Vector((-.068, r * math.cos(a), r * math.sin(a)))
    for r in (.05, .10, .14):
        line("rwr_display", "panel", [face(r, 2 * math.pi * k / 24) for k in range(24)], closed=True)
    line("rwr_display", "panel", [face(.14, 0), face(.14, math.pi)]); line("rwr_display", "panel", [face(.14, math.pi / 2), face(.14, -math.pi / 2)])

    def bus(bm):
        z = 1.0
        runs = [[PCS + Vector((.36, 0, -.05)), Vector((2.2, -.42, z)), Vector((3.2, -.3, z)), Vector((3.35, -.42, 1.55)), DSP + Vector((.06, 0, 0))]]
        for n, c in spots.items():
            s = 1 if c.y > 0 else -1
            if c.x > 0:
                runs.append([PCS + Vector((.36, .05 * s, .08)), Vector((2.35, .3 * s, z)), Vector((3.7, .5 * s, z)), c - Vector((.3, .25 * s, 0))])
            else:
                runs.append([PCS + Vector((-.32, .05 * s, .04)), Vector((.6, .62 * s, z)), Vector((-2.8, .62 * s, z)), Vector((-3.7, .5 * s, 1.75)), c - Vector((-.3, .25 * s, 0))])
        for r in runs:
            sweep(bm, fillet(r, .25, 4), .022, 7)
        for x in (.2, -1.2, -2.4):                                 # couplers on the bus
            box(bm, (.16, .1, .07), (x, .62, z)); box(bm, (.16, .1, .07), (x, -.62, z))
    add("bus", bus, (0, 0, -.9))

    emit(P)
    return g
