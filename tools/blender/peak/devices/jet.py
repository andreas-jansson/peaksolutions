"""JAS 39 Gripen (single-seat, C-model proportions).

Its dimensions were measured from a public three-view drawing (see
assets/models/CREDITS.md) and are written below in that drawing's units: 93
units per metre, x growing towards the nose, plan-view y growing to starboard,
side-view y growing down. Everything under the skin (engine, radar, plumbing,
frames) is schematic. The nose points along +X.
"""

from ..lib import *


# --------------------------------------------------------------------------
# 1. JAS 39 Gripen — reference geometry
# --------------------------------------------------------------------------

S = 93.0                                    # drawing units per metre


def X(px):                                  # drawing x -> metres, nose forward
    return (px - 1100.0) / S


def Y(py):                                  # plan-view y -> metres, port positive
    return (829.0 - py) / S


def Z(py):                                  # side-view y -> metres, up positive
    return (253.0 - py) / S


def L(v):                                   # a length in drawing units -> metres
    return v / S


# Fuselage sections: x, half width, top, bottom, height of the widest point,
# roundness of the upper and lower halves (2 = ellipse, higher = boxier).
BODY = [
    (540, 47, 207.5, 298.5, 253, 2.0, 2.0),
    (572, 59, 206.5, 302, 254.5, 2.0, 2.1),
    (608, 68, 205.5, 306.5, 257, 1.95, 2.3),
    (668, 78, 204, 311.5, 261, 1.85, 2.6),
    (740, 87, 202, 315.5, 264, 1.75, 2.9),
    (800, 93, 199.5, 318, 265.5, 1.7, 3.1),
    (900, 97, 197, 319.5, 266, 1.65, 3.3),
    (1000, 95, 197, 320, 266.5, 1.65, 3.3),
    (1050, 89, 196.8, 320.3, 267, 1.65, 3.2),
    (1100, 78, 196.5, 320.5, 268, 1.7, 3.0),
    (1150, 64, 195.8, 320.8, 269.5, 1.75, 2.8),
    (1200, 53, 193.5, 321, 271, 1.85, 2.7),
    (1250, 47, 190.5, 321, 272.5, 1.95, 2.6),
    (1256, 46.5, 190, 321, 272.7, 2.0, 2.6),
    (1262, 46, 210, 321, 273, 2.5, 2.6),       # step down to the cockpit sill
    (1300, 45.5, 214, 320.8, 274, 2.5, 2.6),
    (1352, 45, 219, 320, 274.5, 2.5, 2.6),
    (1400, 45, 223, 318.5, 275, 2.5, 2.5),
    (1440, 44.8, 223.5, 318.2, 275, 2.5, 2.5),
    (1480, 44.5, 229.5, 318, 275.5, 2.4, 2.4),
    (1508, 43.5, 232.5, 318, 276, 2.3, 2.3),
    (1520, 43, 235, 317.5, 277, 2.2, 2.2),
    (1550, 41, 243, 316.5, 280, 2.0, 2.0),      # radome joint
    (1568, 38.5, 247, 315, 281, 2.0, 2.0),
    (1592, 35, 254, 313, 283.5, 2.0, 2.0),
    (1616, 30, 261, 310.5, 286, 2.0, 2.0),
    (1640, 25, 269, 307, 288, 2.0, 2.0),
    (1664, 18, 277.5, 303.5, 290.5, 2.0, 2.0),
    (1688, 11, 286.5, 300, 293.3, 2.0, 2.0),
    (1700, 7, 290.5, 298.5, 294.5, 2.0, 2.0),
]
_BX = [r[0] for r in BODY]
_BF = [pchip(_BX, [r[i] for r in BODY]) for i in range(1, 7)]

ZN = Z(252.8)                               # engine and nozzle axis
TUNNEL = 43.0                               # radius of the engine bay


def body(xp):
    return tuple(f(xp) for f in _BF)


def body_point(xp, a, lift=0.0):
    """Point on the fuselage skin at station xp and section angle a (0 = port
    side, 90 deg = top), optionally lifted off the skin by `lift` drawing units."""
    w, top, bot, waist, et, eb = body(xp)
    c, s = math.cos(a), math.sin(a)
    e = et if s >= 0 else eb
    y = L(w) * sgnpow(c, 2 / e)
    if s >= 0:
        z = Z(waist) + (Z(top) - Z(waist)) * abs(s) ** (2 / et)
    else:
        z = Z(waist) - (Z(waist) - Z(bot)) * abs(s) ** (2 / eb)
    p = Vector((X(xp), y, z))
    if lift:
        d = Vector((0, y, z - Z(waist)))
        if d.length > 1e-9:
            p += d.normalized() * L(lift)
    return p


def body_ring(xp, n=44, lift=0.0):
    return [body_point(xp, 2 * math.pi * k / n, lift) for k in range(n)]


def arc_line(xp, a0, a1, lift=0.6):
    k = max(2, round(abs(a1 - a0) / D(8)))
    return [body_point(xp, a0 + (a1 - a0) * i / k, lift) for i in range(k + 1)]


def long_line(a, x0, x1, step=12, lift=0.6):
    return [body_point(x, a, lift) for x in stations(x0, x1, step)]


def skin_rect(x0, x1, a0, a1, lift=0.6):
    """Closed outline of a panel on the fuselage skin."""
    return (long_line(a0, x0, x1, 12, lift) + arc_line(x1, a0, a1, lift)[1:]
            + long_line(a1, x0, x1, 12, lift)[::-1][1:] + arc_line(x0, a1, a0, lift)[1:-1])


# Intake trunks (port): x, centre y, half width, top, bottom.
NACELLE = [
    (900, 778, 8, 262, 294), (930, 775, 12, 258, 298), (980, 771, 18, 252, 303),
    (1040, 768, 22, 247, 306), (1100, 765, 25, 244, 307), (1200, 764, 25.5, 243, 307),
    (1300, 764, 25.5, 243, 306.5), (1348, 764, 25.5, 244, 306),
]
_NF = [pchip([r[0] for r in NACELLE], [r[i] for r in NACELLE]) for i in range(1, 5)]


def nacelle_point(xp, side, a, f=1.0, lift=0.0):
    yc, hw, top, bot = (fn(xp) for fn in _NF)
    zc, hh = (Z(top) + Z(bot)) / 2, (Z(top) - Z(bot)) / 2
    k = clamp((xp - 1296) / 52)             # the lip is raked: top and inboard edges lead
    dy = L(hw) * f * sgnpow(math.cos(a), 2 / 4.5)
    dz = hh * f * sgnpow(math.sin(a), 2 / 4.5)
    dx = k * (L(4) * dz / hh - L(6) * dy / L(hw))
    p = Vector((X(xp) + dx, side * (Y(yc) + dy), zc + dz))
    if lift:
        p += Vector((0, side * dy, dz)).normalized() * L(lift)
    return p


def nacelle_ring(xp, side, f=1.0, n=32, lift=0.0):
    return [nacelle_point(xp, side, 2 * math.pi * i / n, f, lift) for i in range(n)]


# Wing planform (port), drawing units.
ZW = Z(262.0)


def le_in(py):                               # leading edge inboard of the dogtooth
    return 900.0 + (py - 561.0) * 1.175


def le_out(py):                              # leading edge outboard of the dogtooth
    return 796.0 + (py - 470.0) * (122.0 / 89.0)


def te(py):
    return 683.0 - (py - 458.0) * 0.0577


def hinge_e(py):                             # elevon hinge line
    return 713.0 + (py - 458.0) * 0.0538


def hinge_f(py):                             # leading-edge flap hinge line
    return 765.0 + (py - 464.0) * 1.0465


def wing_tc(py):
    return 0.040 + 0.006 * (py - 460.0) / 300.0


def wst(py, le):
    return (Y(py), X(le(py)), X(te(py)), 0.0, wing_tc(py))


def cut_e(sp):
    return X(hinge_e(829.0 - sp * S))


def cut_f(sp):
    return X(hinge_f(829.0 - sp * S))


def wing_pt(py, xp, side=1, upper=True, lift=0.8):
    """Point on the wing skin at plan position (py, xp)."""
    xle, xte = le_in(py), te(py)
    t = L(naca((xle - xp) / (xle - xte), wing_tc(py)) * (xle - xte) + lift)
    return Vector((X(xp), side * Y(py), ZW + (t if upper else -t)))


def wing_path(pts, side, upper=True, lift=0.8, n=6):
    """A line across the wing skin through plan points (py, x)."""
    out = []
    for (pa, xa), (pb, xb) in zip(pts, pts[1:]):
        out += [wing_pt(pa + (pb - pa) * i / n, xa + (xb - xa) * i / n, side, upper, lift) for i in range(n)]
    out.append(wing_pt(pts[-1][0], pts[-1][1], side, upper, lift))
    return out


# Canard planform (port).
def can_le(py):
    return 1133.0 + (py - 623.0) * 1.614


def can_te(py):
    return 1145.0 if py >= 718.0 else 1093.0 + (py - 623.0) * (52.0 / 95.0)


CANARD_Z, CANARD_DIHEDRAL = 0.09, math.radians(8.0)


def cst(py):
    return (Y(py), X(can_le(py)), X(can_te(py)), (Y(py) - Y(740.0)) * math.tan(CANARD_DIHEDRAL), 0.045)


def can_pt(py, f, side, upper=True, lift=0.7):
    xle, xte = can_le(py), can_te(py)
    z = CANARD_Z + (Y(py) - Y(740.0)) * math.tan(CANARD_DIHEDRAL)
    t = L(naca(f, 0.045) * (xle - xte) + lift)
    return Vector((X(xle - f * (xle - xte)), side * Y(py), z + (t if upper else -t)))


# Fin (side view).
def fin_le(py):
    return 605.0 + (py - 15.0) * 1.196


def fin_te(py):
    return 553.0 - (py - 84.0) * (12.0 / 114.0) if py >= 84.0 else 552.5


def fin_hinge(py):
    return 592.0 + (py - 84.0) * (7.0 / 114.0)


def fst(py):
    return (Z(py), X(fin_le(py)), X(fin_te(py)), 0.0, 0.055)


def cut_r(sp):
    return X(fin_hinge(253.0 - sp * S))


def fin_hf(py):                              # chord fraction of the rudder hinge
    return (fin_le(py) - fin_hinge(py)) / (fin_le(py) - fin_te(py))


def fin_pt(py, f, side, lift=0.7):
    xle, xte = fin_le(py), fin_te(py)
    return Vector((X(xle - f * (xle - xte)), side * L(naca(f, 0.055) * (xle - xte) + lift), Z(py)))


def dome_ring(u, k, hw, top, base, n=18, e=2.3, sink=6.0):
    """Canopy section: half a superellipse on a flat bottom. k leans the section
    forward with height, which gives the raked bow between canopy and windscreen."""
    pts = []
    for i in range(n + 1):
        a = math.pi * i / n
        zpx = (base + sink) - (base + sink - top) * abs(math.sin(a)) ** (2 / e)
        x = u + k * (232.0 - zpx) * (20.0 / 43.0)
        pts.append(Vector((X(x), L(hw) * sgnpow(math.cos(a), 2 / e), Z(zpx))))
    return pts


CANOPY = [(1258, 0, 30, 190.5, 218), (1262, 0, 30.5, 189.8, 218.4), (1280, 0, 31.5, 187, 220),
          (1310, 0.06, 32, 183, 223), (1340, 0.25, 32, 179.5, 226), (1370, 0.6, 32, 176.3, 229),
          (1400, 1.0, 31, 188, 232)]
WINDSCREEN = [(1400, 1.0, 31, 188, 232), (1430, 0.62, 25.5, 198, 232.3), (1460, 0.32, 18.5, 211, 232.5),
              (1490, 0.1, 10, 224.5, 232.7), (1507, 0, 2.5, 231.5, 233)]


def dome_at(table, s, a, lift=0.6):
    """Point on the canopy or windscreen: s runs along its sections, a across."""
    i = min(int(s), len(table) - 2)
    f = s - i
    u, k, hw, top, base = (table[i][j] + (table[i + 1][j] - table[i][j]) * f for j in range(5))
    zpx = (base + 6.0) - (base + 6.0 - top) * abs(math.sin(a)) ** (2 / 2.3)
    x = u + k * (232.0 - zpx) * (20.0 / 43.0)
    p = Vector((X(x), L(hw) * sgnpow(math.cos(a), 2 / 2.3), Z(zpx)))
    return p + (p - Vector((X(x), 0, Z(base + 6.0)))).normalized() * L(lift)


def eng_pt(xp, deg, r):
    """Point at radius r around the engine axis."""
    return Vector((X(xp), L(r) * math.cos(D(deg)), ZN + L(r) * math.sin(D(deg))))


# Engine casing, front to back: x, radius. The short steps are bolted flanges.
ENGINE = [(912, 37.5), (908, 39.5), (906, 41), (903, 41), (901, 39.5), (874, 39), (872, 40.8), (869, 40.8),
          (867, 36), (836, 32.5), (804, 31.5), (802, 35.2), (799, 35.2), (797, 33.5), (742, 34.5), (740, 37.8),
          (737, 37.8), (735, 36), (702, 36.5), (700, 39.4), (697, 39.4), (695, 37.5), (560, 39.5), (552, 39.5),
          (550, 42), (546, 42)]


# --------------------------------------------------------------------------
# 1. JAS 39 Gripen — parts
# --------------------------------------------------------------------------

def eng_r(xp):
    """Casing radius at station xp, between the flanges."""
    for (xa, ra), (xb, rb) in zip(ENGINE, ENGINE[1:]):
        if xb <= xp <= xa and xa != xb:
            return ra + (rb - ra) * (xa - xp) / (xa - xb)
    return ENGINE[-1][1]


def build():
    g = group("jet")
    P = {}

    def add(name, build, ex=(0, 0, 0), seq=(0.0, 1.0), spin=0.0, w=1.0):
        P[name] = part(g, name, build, ex, seq, spin, w)

    def V(x, dy, py):
        """A point in drawing units: station x, offset to port dy, side-view height py."""
        return Vector((X(x), L(dy), Z(py)))

    def blade(bm, pts, y=0.0, t=2.2):
        prism(bm, [(X(a), Z(b)) for a, b in pts], L(t), "XZ", y)

    def frames(owner, xs, a0=None, a1=None):
        """Frame lines round the fuselage, each with a fastener row either side."""
        for x in xs:
            for dx, kind in ((0, "panel"), (3.2, "rivet"), (-3.2, "rivet")):
                if a0 is None:
                    line(owner, kind, body_ring(x + dx, 44, 0.6), closed=True)
                else:
                    line(owner, kind, arc_line(x + dx, D(a0), D(a1)))

    def rivet_rings(owner, xs):
        for x in xs:
            line(owner, "rivet", body_ring(x, 44, 0.6), closed=True)

    def longerons(owner, angles, x0, x1):
        for a in angles:
            line(owner, "panel", long_line(D(a), x0, x1))
            line(owner, "rivet", long_line(D(a + 1.6), x0, x1))

    def hatch(owner, x0, x1, a0, a1, mirror=True):
        """An access panel outline, with its fasteners just inside it."""
        for b0, b1 in (((a0, a1), (180 - a0, 180 - a1)) if mirror else ((a0, a1),)):
            line(owner, "panel", skin_rect(x0, x1, D(b0), D(b1)), closed=True)
            if x1 - x0 > 9 and abs(b1 - b0) > 5:
                i = 1.6 if b1 > b0 else -1.6
                line(owner, "rivet", skin_rect(x0 + 2.5, x1 - 2.5, D(b0 + i), D(b1 - i)), closed=True)

    def plate(owner, x0, x1, a0, a1, thick=0.7, mirror=True):
        """A doubler plate standing proud of the skin."""
        for b0, b1 in (((a0, a1), (180 - a1, 180 - a0)) if mirror else ((a0, a1),)):
            skin_panel(det(owner), x0, x1, b0, b1, 0.0, thick, 4)

    def latches(owner, xs, angles, size=(5, 1.5, 1.8)):
        for x in xs:
            for a in angles:
                box(det(owner), tuple(L(v) for v in size), body_point(x, D(a), 0.5))

    def louvres(owner, x0, a, n=5, half=5, pitch=3.5, mirror=True):
        for b in ((a, 180 - a) if mirror else (a,)):
            for i in range(n):
                line(owner, "panel", arc_line(x0 + i * pitch, D(b - half), D(b + half)))

    def nut(bm, p, d, head=1.0, tall=1.0):
        sweep(bm, [p, p + d * L(tall)], L(head), 6)

    def port(owner, xp, a, r=2.4, mirror=True, kind="panel"):
        """A small circle on the skin: filler cap, static port, light."""
        for aa in ((a, 180 - a) if mirror else (a,)):
            c = body_point(xp, D(aa), 0.6)
            t = (body_point(xp, D(aa + 3), 0.6) - c).normalized()
            line(owner, kind, [c + (Vector((1, 0, 0)) * math.cos(D(30 * k)) + t * math.sin(D(30 * k))) * L(r)
                               for k in range(12)], closed=True)

    def vent(owner, x0, x1, a0, a1, mirror=True):
        for m in ((False, True) if mirror else (False,)):
            bm = drk(owner)
            b0, b1 = (180 - a0, 180 - a1) if m else (a0, a1)
            top = [bm.verts.new(body_point(x0 + (x1 - x0) * i / 3, D(b0), 0.35)) for i in range(4)]
            bot = [bm.verts.new(body_point(x0 + (x1 - x0) * i / 3, D(b1), 0.35)) for i in range(4)]
            for i in range(3):
                bm.faces.new((top[i], top[i + 1], bot[i + 1], bot[i]))

    def stub(owner, x0, x1, dy, py, r):
        """A pipe sticking out of a bulkhead, with a union nut at its root and a fitting at its tip."""
        d, s = det(owner), (1 if x1 > x0 else -1)
        sweep(d, [V(x0, dy, py), V(x1, dy, py)], L(r), 8)
        sweep(d, [V(x0 + 8 * s, dy, py), V(x0 + 13 * s, dy, py)], L(r + 1.7), 6)
        sweep(d, [V(x1 - 9 * s, dy, py), V(x1 - 4 * s, dy, py)], L(r + 1.2), 6)

    def socket(owner, xp, dy, py, r, n=10):
        bm = drk(owner)
        bm.faces.new([bm.verts.new(p) for p in circle_ring(X(xp), L(dy), Z(py), L(r), n)])

    def bolt(bm, p, d, head=1.7, shank=0.9, depth=6.0, tall=2.6):
        hexbolt(bm, p, d, L(head), L(tall), L(shank), L(depth))

    def skin_panel(bm, x0, x1, a0, a1, lift=0.35, thick=1.4, n=6):
        """A door or cover that follows the fuselage skin."""
        rings = []
        for x in stations(x0, x1, 12):
            outer = [body_point(x, D(a0 + (a1 - a0) * i / n), lift + thick) for i in range(n + 1)]
            inner = [body_point(x, D(a0 + (a1 - a0) * i / n), lift) for i in range(n + 1)]
            rings.append(outer + inner[::-1])
        skin(bm, rings)

    def web(owner, xp, f, x_face):
        """Stiffeners drawn across a bulkhead."""
        ring = at_x(scale_ring(body_ring(xp, 44), f), X(x_face))
        for k in (3, 7):
            line(owner, "seam", [ring[k], ring[22 - k]])
            line(owner, "seam", [ring[44 - k], ring[22 + k]])
        for k in (5, 9, 13, 17):
            line(owner, "seam", [ring[k], ring[44 - k]])

    def ticks(owner, xp, r0, r1, n=24):
        """Stringer ends round the rim of the engine bay."""
        for k in range(n):
            line(owner, "seam", [eng_pt(xp, 360 * k / n, r0), eng_pt(xp, 360 * k / n, r1)])

    def knuckles(d, pts, axis, r=1.5, ln=5.0):
        """Hinge knuckles at the given points, lying along `axis`."""
        for p in pts:
            sweep(d, [p - axis * L(ln / 2), p + axis * L(ln / 2)], L(r), 8)

    def wheel_lines(owner, c, r, w):
        for s in (1, -1):
            y = c.y + s * w * 0.52
            line(owner, "seam", [Vector((c.x + r * 0.5 * math.cos(D(20 * k)), y, c.z + r * 0.5 * math.sin(D(20 * k)))) for k in range(18)], closed=True)
            line(owner, "rivet", [Vector((c.x + r * 0.32 * math.cos(D(20 * k)), y, c.z + r * 0.32 * math.sin(D(20 * k)))) for k in range(18)], closed=True)
        line(owner, "panel", [Vector((c.x + r * 1.01 * math.cos(D(15 * k)), c.y, c.z + r * 1.01 * math.sin(D(15 * k)))) for k in range(24)], closed=True)

    # ================================================================ fuselage
    def fuselage_mid(bm):
        rings = [scale_ring(body_ring(1244), 0.88), scale_ring(body_ring(1250), 0.90)]     # frame at the front
        rings += [body_ring(x) for x in stations(840, 1250, 12)[::-1]]
        rings += [circle_ring(X(840), 0, ZN, L(TUNNEL), 44), circle_ring(X(912), 0, ZN, L(TUNNEL), 44)]   # engine bay
        skin(bm, rings)
        blade(bm, [(1103, 200), (1087, 200), (1072, 162), (1087, 162)])       # large blade aerial
        blade(bm, [(1027, 200), (1013, 200), (1011, 188), (1018, 188)])
        blade(bm, [(886, 201), (872, 201), (870, 190), (877, 190)])
        blade(bm, [(1008, 318), (992, 318), (988, 331), (997, 331)])          # belly aerial
    add("fuselage_mid", fuselage_mid, (-0.6, 0, 0), (0.00, 0.14))
    skin(drk("fuselage_mid"), [circle_ring(X(841), 0, ZN, L(TUNNEL - 0.7), 24), circle_ring(X(911), 0, ZN, L(TUNNEL - 0.7), 24)],
         cap_start=False)
    FRONT_PIPES = ((-22, 236, 3.0), (22, 236, 3.0), (0, 262, 4.6), (-24, 292, 2.2), (24, 292, 2.2), (0, 306, 3.2))
    REAR_PIPES = ((-64, 238, 3.0), (64, 238, 3.0), (-72, 268, 2.4), (72, 268, 2.4), (-58, 296, 3.2), (58, 296, 3.2))
    for dy, py, r in FRONT_PIPES:
        stub("fuselage_mid", 1243, 1292, dy, py, r)
    for dy, py, r in REAR_PIPES:
        stub("fuselage_mid", 842, 800, dy, py, r)
    d = det("fuselage_mid")
    for dy in (-13, 13):                                                        # cable connectors on the front frame
        sweep(d, [V(1243, dy, 278), V(1252, dy, 278)], L(3.3), 10)
        sweep(d, [V(1246, dy, 278), V(1249, dy, 278)], L(4.4), 6)
        line("fuselage_mid", "seam", circle_ring(X(1252.3), L(dy), Z(278), L(2.2), 10), closed=True)
    sweep(d, [body_point(956, D(90), 0), body_point(956, D(90), 3.6)], L(2.6), 10)        # anti-collision light
    sweep(d, [body_point(1088, D(270), 0), body_point(1084, D(270), 7)], L(0.8), 6)       # drain mast
    web("fuselage_mid", 1244, 0.86, 1244.4)
    for dy, py, r in ((0, 214, 5.5), (-31, 262, 3.4), (31, 262, 3.4), (0, 287, 2.8)):       # lightening holes
        socket("fuselage_mid", 1244.5, dy, py, r)
    ticks("fuselage_mid", 839.6, 44.5, 50)
    frames("fuselage_mid", (880, 930, 980, 1030, 1080, 1130, 1180, 1220))
    rivet_rings("fuselage_mid", (846, 1244))
    longerons("fuselage_mid", (32, 148, 248, 292, 12, 168), 846, 1244)
    hatch("fuselage_mid", 900, 1000, 78, 102, mirror=False)                    # spine panels
    hatch("fuselage_mid", 1012, 1058, 80, 100, mirror=False)
    hatch("fuselage_mid", 1146, 1240, 62, 118, mirror=False)                   # avionics bay
    hatch("fuselage_mid", 858, 876, 38, 58)
    hatch("fuselage_mid", 1104, 1126, 18, 30)
    hatch("fuselage_mid", 866, 900, 264, 276, mirror=False)
    port("fuselage_mid", 942, 22)
    port("fuselage_mid", 1002, 56)
    port("fuselage_mid", 960, 90, 3.2, mirror=False)                           # fuel filler
    port("fuselage_mid", 1040, 270, 1.8, mirror=False)
    vent("fuselage_mid", 905, 930, -14, -6)
    vent("fuselage_mid", 1160, 1178, 40, 52)
    vent("fuselage_mid", 880, 898, 232, 240)
    rivet_rings("fuselage_mid", (852, 1238))
    longerons("fuselage_mid", (60, 120, 200, 340, 270), 846, 1244)
    plate("fuselage_mid", 1092, 1120, 262, 278, 0.7, mirror=False)             # belly aerial base
    plate("fuselage_mid", 938, 972, 84, 96, 0.6, mirror=False)                 # refuelling panel on the spine
    hatch("fuselage_mid", 1060, 1090, 30, 52)
    hatch("fuselage_mid", 1150, 1200, 12, 36)
    hatch("fuselage_mid", 940, 990, 230, 252)
    hatch("fuselage_mid", 1010, 1050, 236, 256)
    latches("fuselage_mid", (1150, 1195, 1238), (62, 118))                     # on the avionics bay cover
    louvres("fuselage_mid", 1104, 30, 6, 6, 3.6)
    port("fuselage_mid", 1070, 64, 1.5)
    port("fuselage_mid", 890, 20, 1.5)
    port("fuselage_mid", 1210, 200, 2.0)
    for x in (930, 1150):                                                       # drain masts
        q = body_point(x, D(270), 0)
        sweep(det("fuselage_mid"), [q, q + Vector((-L(3), 0, -L(6)))], L(0.8), 6)

    def fuselage_fwd(bm):
        rings = [body_ring(x) for x in stations(1250, 1550, 12, extra=(1256, 1259, 1262, 1508))]
        # equipment bay open to the front, behind the radar bulkhead
        skin(bm, rings + [scale_ring(body_ring(1550), 0.855), scale_ring(body_ring(1511), 0.80)])
    add("fuselage_fwd", fuselage_fwd, (1.0, 0, 0), (0.05, 0.19))
    skin(drk("fuselage_fwd"), [scale_ring(body_ring(1512), 0.775), scale_ring(body_ring(1549), 0.835)], cap_end=False)
    for dy, py, r in FRONT_PIPES:
        socket("fuselage_fwd", 1249.5, dy, py, r + 0.8)
    web("fuselage_fwd", 1250, 0.9, 1249.6)
    RIM = scale_ring(body_ring(1552, 14), 0.895)                                # bolt circle of the radar bulkhead: well inside the skin
    for p in RIM:
        socket("fuselage_fwd", 1550.4, S * p.y, 253.0 - S * p.z, 1.4, 8)
    d = det("fuselage_fwd")
    for s in (1, -1):                                                           # air-data probes and vanes
        p = body_point(1486, D(-8 if s > 0 else 188))
        sweep(d, [p, p + Vector((L(2), s * L(4), 0)), p + Vector((L(16), s * L(4), 0))], L(1.0), 6)
        q = body_point(1462, D(-22 if s > 0 else 202))
        sweep(d, [q, q + Vector((0, s * L(5), -L(1.5)))], L(0.9), 6)
        box(d, (L(6), L(0.8), L(3.2)), q + Vector((-L(1), s * L(5.6), -L(1.6))))
    q = body_point(1425, D(270))
    sweep(d, [q, q + Vector((0, 0, -L(6))), q + Vector((L(6), 0, -L(6)))], L(0.9), 6)     # temperature probe
    q = body_point(1349, D(-49), 1.2)                                           # gun muzzle fairing
    sweep(d, [q - Vector((L(13), 0, 0)), q + Vector((L(9), 0, 0))], lambda t: L(2.6) * (0.45 + 0.55 * math.sin(math.pi * min(t * 1.5, 1) / 2)), 8)
    vent("fuselage_fwd", 1357, 1363, -52, -46, mirror=False)
    frames("fuselage_fwd", (1290, 1335, 1380, 1430, 1470), 130, 410)             # the canopy covers the top
    frames("fuselage_fwd", (1522,))
    rivet_rings("fuselage_fwd", (1256, 1544))
    longerons("fuselage_fwd", (-25, 205, -58, 238), 1264, 1545)
    hatch("fuselage_fwd", 1440, 1500, -14, 20)                                   # avionics bay doors
    hatch("fuselage_fwd", 1384, 1424, -30, -24)                                  # formation light strips
    hatch("fuselage_fwd", 1528, 1544, -40, -18)                                  # radar access
    hatch("fuselage_fwd", 1270, 1292, -42, -24)
    hatch("fuselage_fwd", 1452, 1476, 222, 240, mirror=False)
    port("fuselage_fwd", 1500, -4, 1.6)                                          # static ports
    port("fuselage_fwd", 1508, 9, 1.6)
    port("fuselage_fwd", 1470, 270, 2.2, mirror=False)
    # the nose is what the close-up shows: doublers, latches, louvres and more fasteners
    plate("fuselage_fwd", 1384, 1424, -31, -23.5, 0.6)                           # formation light strips
    plate("fuselage_fwd", 1336, 1362, -57, -41, 0.7, mirror=False)               # blast plate round the gun muzzle
    plate("fuselage_fwd", 1500, 1546, 262, 278, 0.6, mirror=False)               # radar altimeter aerial
    plate("fuselage_fwd", 1440, 1462, 246, 258, 0.6)                             # flush aerials under the nose
    latches("fuselage_fwd", (1448, 1470, 1492), (-14, 194))                      # avionics bay doors
    latches("fuselage_fwd", (1274, 1288), (-42, 222), (4, 1.4, 1.6))
    latches("fuselage_fwd", (1532, 1540), (-18, 198), (3.5, 1.3, 1.5))
    louvres("fuselage_fwd", 1300, -40)
    rivet_rings("fuselage_fwd", (1262, 1538))
    longerons("fuselage_fwd", (-8, 188, -40, 220, -75, 255, 270), 1264, 1545)
    hatch("fuselage_fwd", 1296, 1330, -22, -6)
    hatch("fuselage_fwd", 1340, 1376, -20, 2)
    hatch("fuselage_fwd", 1392, 1432, -18, 12)
    hatch("fuselage_fwd", 1480, 1516, 246, 262)
    hatch("fuselage_fwd", 1392, 1430, 250, 266)
    port("fuselage_fwd", 1310, -30, 1.4)
    port("fuselage_fwd", 1352, 8, 1.2)
    port("fuselage_fwd", 1420, -40, 2.0)
    port("fuselage_fwd", 1536, 30, 1.4)
    port("fuselage_fwd", 1530, 250, 1.8)
    vent("fuselage_fwd", 1318, 1326, -36, -30)
    vent("fuselage_fwd", 1508, 1516, 236, 244, mirror=False)
    q = body_point(1456, D(270), 0)
    sweep(det("fuselage_fwd"), [q, q - Vector((0, 0, L(3)))], L(1.6), 8)         # ground socket

    def fuselage_aft(bm):
        rings = [body_ring(x) for x in stations(540, 840, 12)]
        rings += [circle_ring(X(840), 0, ZN, L(TUNNEL), 44), circle_ring(X(540), 0, ZN, L(TUNNEL), 44)]
        skin(bm, rings, loop=True)                                              # a tube: the engine slides in from behind
        blade(bm, [(652, 306), (630, 306), (628, 327), (640, 327)])
    add("fuselage_aft", fuselage_aft, (-0.9, 0, 0), (0.07, 0.21))
    skin(drk("fuselage_aft"), [circle_ring(X(541), 0, ZN, L(TUNNEL - 0.7), 24), circle_ring(X(839), 0, ZN, L(TUNNEL - 0.7), 24)],
         cap_start=False, cap_end=False)
    for dy, py, r in REAR_PIPES:
        socket("fuselage_aft", 840.5, dy, py, r + 0.8)
    ticks("fuselage_aft", 840.4, 44.5, 50)
    ticks("fuselage_aft", 539.6, 43.6, 45.6, 18)
    frames("fuselage_aft", (580, 620, 660, 700, 740, 780))
    rivet_rings("fuselage_aft", (546, 834))
    longerons("fuselage_aft", (35, 145, 215, 325, 72, 108), 546, 834)
    hatch("fuselage_aft", 600, 800, 242, 268)                                    # engine bay doors
    hatch("fuselage_aft", 690, 712, 50, 64)
    hatch("fuselage_aft", 752, 790, 150, 164)
    port("fuselage_aft", 600, 300, 2.0)
    port("fuselage_aft", 820, 58, 2.0)
    vent("fuselage_aft", 700, 722, 20, 30)
    vent("fuselage_aft", 640, 656, 250, 258)
    rivet_rings("fuselage_aft", (552, 828))
    longerons("fuselage_aft", (0, 180, 250, 290, 55, 125), 546, 834)
    plate("fuselage_aft", 600, 640, 262, 278, 0.7, mirror=False)                 # tie-down plate
    plate("fuselage_aft", 566, 590, 196, 212, 0.7)                               # countermeasure dispensers
    for a in (199, 204, 209, -19, -24, -29):
        line("fuselage_aft", "rivet", long_line(D(a), 568, 588, 4, 1.6))
    hatch("fuselage_aft", 660, 700, 300, 322)
    hatch("fuselage_aft", 720, 760, 36, 52)
    port("fuselage_aft", 776, 218, 5.0, mirror=False)                            # auxiliary power exhaust
    vent("fuselage_aft", 770, 782, 214, 222, mirror=False)
    louvres("fuselage_aft", 800, 30, 5, 5, 3.5)
    latches("fuselage_aft", (620, 700, 780), (242, 298), (5, 1.5, 1.8))          # engine bay doors
    for x in (690, 760):                                                         # drain masts
        q = body_point(x, D(270), 0)
        sweep(det("fuselage_aft"), [q, q + Vector((-L(3), 0, -L(6)))], L(0.8), 6)
    d = det("fuselage_aft")
    sweep(d, [body_point(556, D(90), 0), body_point(552, D(90), 4)], L(1.8), 8)             # tail light

    # joint bands: a strap of bolts that closes each fuselage joint
    def band(xp, n=18):
        def b(bm):
            lo, hi = xp - 2.6, xp + 2.6
            skin(bm, [at_x(body_ring(xp, 44, 1.5), X(lo)), at_x(body_ring(xp, 44, 1.5), X(hi)),
                      at_x(body_ring(xp, 44, 0.25), X(hi)), at_x(body_ring(xp, 44, 0.25), X(lo))], loop=True)
            for k in range(n):
                a = 2 * math.pi * (k + 0.5) / n
                sweep(bm, [body_point(xp, a, 1.4), body_point(xp, a, 3.6)], L(1.5), 6)
        return b
    add("band_fwd", band(1250), (1.2, 0, 0), (0.22, 0.32), spin=0.125, w=0.6)
    add("band_aft", band(840), (-1.2, 0, 0), (0.24, 0.34), spin=-0.125, w=0.6)

    # ================================================================ engine and nozzle
    def engine(bm):
        skin(bm, [circle_ring(X(x), 0, ZN, L(r), 32) for x, r in ENGINE])
        skin(bm, [circle_ring(X(x), 0, ZN, L(r), 16) for x, r in ((911, 13), (918, 10), (924, 5.5), (927.5, 1.2))])   # spinner
        box(bm, (L(44), L(26), L(8)), (X(838), 0, ZN - L(37.5)))                 # accessory gearbox
    add("engine", engine, (-3.2, 0, 0), (0.20, 0.36))
    for k in range(22):                                                         # fan blades
        line("engine", "seam", [eng_pt(912.5, 360 * k / 22, 13.5), eng_pt(912.5, 360 * k / 22 + 16, 36)])
    for x, r in ((904.5, 41.4), (870.5, 41.2), (800.5, 35.6), (738.5, 38.2), (698.5, 39.8), (548, 42.4)):
        line("engine", "rivet", [eng_pt(x, 360 * k / 40, r) for k in range(40)], closed=True)
    for x in list(range(860, 806, -9)) + list(range(790, 746, -11)) + list(range(684, 564, -15)):     # casing ribs
        line("engine", "panel", [eng_pt(x, 360 * k / 36, eng_r(x) + 0.45) for k in range(36)], closed=True)
    for k in range(8):                                                          # flame holder, seen from behind
        line("engine", "seam", [eng_pt(545.6, 45 * k, 6), eng_pt(545.6, 45 * k, 38)])
    for r in (14, 27):
        line("engine", "seam", [eng_pt(545.6, 15 * k, r) for k in range(24)], closed=True)
    d = det("engine")
    for x, r, rr in ((770, 37.2, 1.3), (688, 40.0, 1.2), (720, 38.6, 1.0), (853, 38.4, 0.9), (822, 35.6, 0.9)):   # manifolds and actuator rings
        sweep(d, [eng_pt(x, 360 * k / 28, r) for k in range(29)], L(rr), 6)
    for x, r0, r1 in ((853, 35.2, 38.4), (822, 32.6, 35.6)):                      # links from the actuator rings to the vanes
        for k in range(10):
            sweep(d, [eng_pt(x - 2, 36 * k + 8, r0), eng_pt(x, 36 * k + 8, r1)], L(0.7), 5)
    pipes = (                                                                    # (x, angle, radius) runs along the casing
        ([(858, 62, 41.0), (806, 62, 37.4), (772, 62, 38.6), (742, 62, 39.6), (700, 62, 41.0), (600, 62, 41.3)], 1.3),
        ([(858, 118, 41.0), (830, 118, 37.0), (806, 104, 36.8), (772, 104, 38.4)], 1.1),
        ([(862, 150, 41.0), (800, 150, 37.0), (760, 168, 37.4), (720, 168, 39.0), (640, 168, 41.2), (575, 168, 41.2)], 1.2),
        ([(860, 28, 41.0), (804, 28, 37.2), (770, 20, 38.4), (690, 20, 41.0)], 1.0),
        ([(850, 300, 40.8), (805, 300, 37.0), (770, 320, 38.4)], 1.2),
        ([(850, 240, 40.8), (805, 240, 37.0), (740, 222, 39.4), (688, 222, 41.2)], 1.1),
        ([(690, 90, 41.2), (640, 96, 41.3), (580, 96, 41.3)], 0.9),
        ([(864, 84, 41.2), (812, 84, 36.6), (790, 78, 37.6), (744, 78, 39.4), (706, 84, 41.0), (610, 84, 41.4)], 0.8),
        ([(868, 200, 41.0), (806, 196, 37.0), (772, 196, 38.4), (742, 190, 39.4)], 1.0),
        ([(770, 140, 38.4), (742, 132, 39.6), (704, 132, 41.0), (630, 126, 41.4), (566, 126, 41.2)], 0.8),
        ([(688, 300, 41.2), (640, 292, 41.4), (590, 292, 41.3)], 1.0),
        ([(846, 340, 40.6), (804, 340, 37.0), (772, 352, 38.4), (744, 352, 39.4), (700, 346, 41.0), (650, 346, 41.3)], 0.9),
    )
    for pts, rr in pipes:
        sweep(d, fillet([eng_pt(*p) for p in pts], L(9), 3), L(rr), 6)
    for x, a in ((772, 62), (772, 104), (770, 20), (770, 320), (688, 222), (690, 20), (690, 90), (772, 196), (770, 140),
                 (688, 300), (772, 352), (790, 78)):                             # unions
        sweep(d, [eng_pt(x - 2.5, a, 39.2), eng_pt(x + 2.5, a, 39.2)], L(2.4), 6)
    for a in (40, 140):                                                         # igniters
        sweep(d, [eng_pt(760, a, 34), eng_pt(760, a, 41.5)], L(1.6), 6)
    for dx in (-14, 0, 14):                                                     # pumps on the gearbox
        sweep(d, [Vector((X(838 + dx), 0, ZN - L(36))), Vector((X(838 + dx), 0, ZN - L(42.4)))], L(4.4), 10)
    sweep(d, [eng_pt(806, 215, 38.6), eng_pt(776, 215, 39.4)], L(3.3), 10)       # oil tank
    for a in (0, 180):                                                          # mounting trunnions
        sweep(d, [eng_pt(735, a, 36), eng_pt(735, a, 42.6)], L(2.6), 10)
    for x in (640, 600):                                                        # pipe clips
        for a in (62, 84, 96, 126, 168, 292, 346):
            box(d, (L(3), L(2.2), L(2.2)), eng_pt(x, a, 40.6))

    def nozzle(bm):
        skin(bm, [circle_ring(X(540), 0, ZN, L(46.5), 48), circle_ring(X(511), 0, ZN, L(42.5), 48)])
        ph = math.pi / 12
        skin(bm, [circle_ring(X(x), 0, ZN, L(r), 12, ph) for x, r in
                  ((513, 41.5), (457, 33), (457, 30), (499, 35.5))])            # twelve petals, hollow
    add("nozzle", nozzle, (-0.8, 0, 0), (0.32, 0.44))
    skin(drk("nozzle"), [circle_ring(X(x), 0, ZN, L(r), 12, math.pi / 12) for x, r in ((498, 34.6), (458, 29.2))],
         cap_end=False)
    d = det("nozzle")
    for k in range(12):                                                         # petal actuators
        a = 30 * k
        sweep(d, [eng_pt(524, a, 45.4), eng_pt(488, a, 39.6)], L(0.9), 6)
        sweep(d, [eng_pt(527, a, 45.6), eng_pt(521, a, 45.0)], L(1.9), 6)
        line("nozzle", "panel", [eng_pt(509, a + 6, 40.2), eng_pt(460, a + 6, 32.6)])
        line("nozzle", "panel", [eng_pt(509, a - 6, 40.2), eng_pt(460, a - 6, 32.6)])
    line("nozzle", "rivet", [eng_pt(533, 360 * k / 48, 46.2) for k in range(48)], closed=True)
    line("nozzle", "rivet", [eng_pt(519, 360 * k / 48, 44.1) for k in range(48)], closed=True)

    def airbrake(side):
        def b(bm):
            rings = []
            for x in stations(552, 640, 11):
                waist = Z(body(x)[3])
                outer, inner = [], []
                for k in range(9):
                    p = body_point(x, D(-26 + 52 * k / 8))
                    dd = Vector((0, p.y, p.z - waist)).normalized()
                    outer.append(p + dd * L(4.2))
                    inner.append(p + dd * L(0.6))
                rings.append([Vector((q.x, side * q.y, q.z)) for q in outer + inner[::-1]])
            skin(bm, rings)
        return b
    for nm, sd in (("airbrake_l", 1), ("airbrake_r", -1)):
        add(nm, airbrake(sd), (0, sd * 0.9, 0), (0.44, 0.56))
        base = 0 if sd > 0 else 180
        for da in (-20, -10, 0, 10, 20):
            line(nm, "rivet", [body_point(x, D(base + sd * da), 5.0) for x in stations(556, 636, 10)])
        for x in (578, 612):
            line(nm, "panel", [body_point(x, D(base + sd * a), 5.0) for a in range(-24, 25, 6)])
        dd = det(nm)
        knuckles(dd, [body_point(641, D(base + sd * da), 3.0) for da in (-18, 0, 18)], Vector((1, 0, 0)), 2.0, 6)
        for x in (566, 590, 614, 630):                                           # ribs on the inside
            line(nm, "panel", [body_point(x, D(base + sd * a), 0.4) for a in range(-22, 23, 4)])
        for da in (-12, 12):
            line(nm, "panel", [body_point(x, D(base + sd * da), 0.4) for x in stations(556, 636, 10)])
        sweep(dd, [body_point(598, D(base), 0.6), body_point(630, D(base), -7)], L(1.4), 8)       # actuator
        sweep(dd, [body_point(596, D(base), 0.8), body_point(604, D(base), -1.2)], L(2.4), 6)     # its eye

    # ================================================================ intakes
    def intake(side):
        def b(bm):
            xs = stations(900, 1348, 15)[::-1]
            skin(bm, [nacelle_ring(1304, side, 0.76), nacelle_ring(1348, side, 0.85)]
                 + [nacelle_ring(x, side) for x in xs])
            # splitter plate between intake and fuselage, leading the lip
            box(bm, (L(48), L(2.4), L(54)), (X(1349), side * Y(783.5), Z(275)))
        return b
    for nm, sd, sq in (("intake_l", 1, (0.18, 0.31)), ("intake_r", -1, (0.19, 0.32))):
        add(nm, intake(sd), (0.5, sd * 1.0, 0), sq)
        skin(drk(nm), [nacelle_ring(1305, sd, 0.735), nacelle_ring(1347, sd, 0.82)], cap_end=False)
        line(nm, "rivet", nacelle_ring(1337, sd, 1.0, 32, 0.6), closed=True)
        line(nm, "rivet", nacelle_ring(1322, sd, 1.0, 32, 0.6), closed=True)
        for x in (1270, 1190, 1110, 1040):
            line(nm, "panel", nacelle_ring(x, sd, 1.0, 32, 0.6), closed=True)
            line(nm, "rivet", nacelle_ring(x + 3, sd, 1.0, 32, 0.6), closed=True)
        for a in (0, 90, 270, 35, -35):
            line(nm, "panel", [nacelle_point(x, sd, D(a), 1.0, 0.6) for x in stations(1010, 1332, 14)])
        line(nm, "panel", [nacelle_point(x, sd, D(a), 1.0, 0.6) for x, a in
                           ((1212, -22), (1250, -22), (1250, 22), (1212, 22))], closed=True)      # access door
        line(nm, "panel", [nacelle_point(x, sd, D(a), 1.0, 0.6) for x, a in
                           ((1140, -80), (1190, -80), (1190, -50), (1140, -50))], closed=True)    # auxiliary door underneath
        line(nm, "rivet", [nacelle_point(x, sd, D(a), 1.0, 0.6) for x, a in
                           ((1144, -77), (1186, -77), (1186, -53), (1144, -53))], closed=True)
        line(nm, "rivet", [nacelle_point(x, sd, D(a), 1.0, 0.6) for x, a in
                           ((1216, -19), (1246, -19), (1246, 19), (1216, 19))], closed=True)
        for a in (60, -60, 120):
            line(nm, "rivet", [nacelle_point(x, sd, D(a), 1.0, 0.6) for x in stations(1010, 1332, 14)])
        bm = drk(nm)                                                            # boundary-layer bleed slots
        for a0 in (-24, -6, 12):
            top = [bm.verts.new(nacelle_point(x, sd, D(a0), 1.0, 0.35)) for x in (1288, 1298, 1308)]
            bot = [bm.verts.new(nacelle_point(x, sd, D(a0 + 8), 1.0, 0.35)) for x in (1288, 1298, 1308)]
            for i in range(2):
                bm.faces.new((top[i], top[i + 1], bot[i + 1], bot[i]))
        dd = det(nm)                                                            # bleed-air scoop on the shoulder
        p = nacelle_point(1150, sd, D(90), 1.0, 0.0)
        prism(dd, [(p.x - L(16), p.z), (p.x + L(10), p.z), (p.x + L(10), p.z + L(4.5)), (p.x - L(6), p.z + L(4.5))],
              L(10), "XZ", p.y)

    # ================================================================ landing gear (retracted) and doors
    def gear_nose(bm):
        for s in (1, -1):
            wheel(bm, V(1322, s * 6.3, 306), L(10.5), L(4.6))
        sweep(bm, [V(1322, -10, 306), V(1322, 10, 306)], L(1.7), 10)             # axle
        sweep(bm, [V(1322, 0, 306), V(1368, 0, 303.5)], L(2.6), 12)              # sliding tube
        sweep(bm, [V(1362, 0, 303.8), V(1412, 0, 301)], L(3.7), 12)              # oleo cylinder
        box(bm, (L(9), L(15), L(7)), V(1412, 0, 301))                            # pivot block
    add("gear_nose", gear_nose, (0, 0, -1.1), (0.24, 0.36))
    for s in (1, -1):
        wheel_lines("gear_nose", V(1322, s * 6.3, 306), L(10.5), L(4.6))
    d = det("gear_nose")
    for s in (1, -1):
        for k in range(6):                                                       # hub bolts
            c = V(1322, s * 6.3, 306) + Vector((L(3.4) * math.cos(D(60 * k)), s * L(2.2), L(3.4) * math.sin(D(60 * k))))
            nut(d, c, Vector((0, s, 0)), 0.8, 0.9)
    sweep(d, [V(1322, -1.2, 306), V(1322, 1.2, 306)], L(4.2), 12)                # hub between the wheels
    sweep(d, [V(1340, 0, 300.6), V(1352, 0, 297), V(1364, 0, 300.4)], L(1.0), 6)        # torque links
    sweep(d, [V(1372, 0, 303), V(1392, 0, 294), V(1412, 0, 296)], L(1.3), 6)            # drag brace
    sweep(d, [V(1396, 5, 300), V(1410, 5, 298.5)], L(1.9), 8)                            # steering actuator
    sweep(d, [V(1370, -4.6, 301.5), V(1373, -4.6, 301.5)], L(2.3), 10)                   # taxi light
    for x in (1366, 1380, 1398):
        line("gear_nose", "panel", circle_ring(X(x), 0, Z(303.7 - (x - 1362) * 0.056), L(4.1), 12), closed=True)

    def gear_main(side):
        def b(bm):
            wheel(bm, V(985, side * 45, 297), L(15.5), L(8))
            sweep(bm, [V(985, side * 36, 297), V(985, side * 52, 297)], L(2.2), 10)          # axle
            sweep(bm, [V(985, side * 52, 297), V(1030, side * 52.5, 293.5)], L(3.0), 12)     # sliding tube
            sweep(bm, [V(1024, side * 52.4, 294), V(1078, side * 53, 290)], L(4.3), 12)      # oleo cylinder
            box(bm, (L(10), L(9), L(9)), V(1078, side * 53, 290))                             # pivot block
            sweep(bm, [V(985, side * 38.6, 297), V(985, side * 40.6, 297)], L(9), 16)         # brake
        return b
    for nm, sd, sq in (("gear_main_l", 1, (0.26, 0.38)), ("gear_main_r", -1, (0.27, 0.39))):
        add(nm, gear_main(sd), (0, sd * 0.3, -1.1), sq)
        wheel_lines(nm, V(985, sd * 45, 297), L(15.5), L(8))
        dd = det(nm)
        for k in range(8):                                                       # hub bolts, outer face
            c = V(985, sd * 45, 297) + Vector((L(4.8) * math.cos(D(45 * k)), sd * L(4.0), L(4.8) * math.sin(D(45 * k))))
            nut(dd, c, Vector((0, sd, 0)), 1.0, 1.0)
        sweep(dd, [V(985, sd * 49, 297), V(985, sd * 50.6, 297)], L(2.6), 10)    # hub cap
        sweep(dd, [V(1004, sd * 52, 291), V(1016, sd * 52, 286.5), V(1030, sd * 52.4, 289.6)], L(1.1), 6)     # torque links
        sweep(dd, [V(1040, sd * 53, 292.6), V(1060, sd * 62, 284), V(1080, sd * 62, 284)], L(1.5), 6)          # side brace
        sweep(dd, [V(1050, sd * 46, 290), V(1076, sd * 46, 287)], L(2.4), 8)                                    # retraction actuator
        sweep(dd, [V(1000, sd * 49, 300), V(1026, sd * 49.4, 297.5)], L(0.7), 5)                                # brake line
        for x in (1034, 1052, 1068):
            line(nm, "panel", circle_ring(X(x), L(sd * 52.6), Z(293.3 - (x - 1024) * 0.074), L(4.7), 12), closed=True)

    def doors_nose(bm):
        skin_panel(bm, 1300, 1430, 255.3, 269.6)
        skin_panel(bm, 1300, 1430, 270.4, 284.7)
    add("doors_nose", doors_nose, (0, 0, -0.6), (0.36, 0.46))
    def door_fittings(nm, x0, x1, a0, a1, hinge):
        """Stiffeners on the inside of a door and the arms it hinges on (`hinge` is the angle of its hinged edge)."""
        n = max(2, round((x1 - x0) / 40))
        for i in range(n + 1):
            line(nm, "panel", arc_line(x0 + 6 + (x1 - x0 - 12) * i / n, D(a0 + 1), D(a1 - 1), 0.2))
        for a in (a0 + (a1 - a0) / 3, a0 + (a1 - a0) * 2 / 3):
            line(nm, "panel", long_line(D(a), x0 + 6, x1 - 6, 12, 0.2))
        for x in (x0 + 18, x1 - 18):
            q = body_point(x, D(hinge), 0.3)
            out = Vector((0, 1 if q.y > 0 else -1, 0))
            sweep(det(nm), fillet([q, q + Vector((0, 0, L(5))), q + Vector((0, 0, L(8))) + out * L(5)], L(2), 2), L(0.9), 6)
            sweep(det(nm), [q + Vector((-L(2.5), 0, L(0.8))), q + Vector((L(2.5), 0, L(0.8)))], L(1.5), 6)

    for a0, a1, hinge in ((256.3, 268.6, 255.3), (271.4, 283.7, 284.7)):
        line("doors_nose", "rivet", skin_rect(1304, 1426, D(a0), D(a1), 2.2), closed=True)
        door_fittings("doors_nose", 1300, 1430, a0 - 1, a1 + 1, hinge)
    for nm, sd, sq, a0, a1 in (("doors_main_l", 1, (0.38, 0.48), 277, 302), ("doors_main_r", -1, (0.39, 0.49), 238, 263)):
        add(nm, (lambda a0, a1: lambda bm: skin_panel(bm, 950, 1100, a0, a1))(a0, a1), (0, sd * 0.3, -0.6), sq)
        line(nm, "rivet", skin_rect(954, 1096, D(a0 + 1), D(a1 - 1), 2.2), closed=True)
        line(nm, "panel", long_line(D((a0 + a1) / 2), 950, 1100, 12, 2.2))
        door_fittings(nm, 950, 1100, a0, a1, a1 if sd > 0 else a0)

    # ================================================================ gun and avionics
    def gun(bm):
        cyl(bm, L(1.9), L(86), V(1297, 30, 300), "X", 12)                        # barrel
        cyl(bm, L(3.3), L(16), V(1263, 30, 300), "X", 12)                        # barrel jacket
        box(bm, (L(26), L(11), L(13)), V(1243, 30, 299))                         # breech
        box(bm, (L(30), L(18), L(20)), V(1211, 27, 296))                         # ammunition box
    add("gun", gun, (0.3, 0.5, -0.7), (0.16, 0.28))
    d = det("gun")
    sweep(d, fillet([V(1211, 27, 285.6), V(1211, 27, 281), V(1236, 30, 281), V(1243, 30, 292.2)], L(4), 3), L(2.4), 8)   # feed chute
    sweep(d, [V(1258, 30, 296.4), V(1322, 30, 296.4)], L(0.8), 6)                # gas tube
    for x in (1272, 1300, 1326):
        sweep(d, [V(x - 1.5, 30, 300), V(x + 1.5, 30, 300)], L(2.7), 8)          # barrel clamps
    for x in (1232, 1254):
        bolt(d, V(x, 36, 299), Vector((0, 1, 0)), 1.4, 0.8, 3, 1.6)
    for x in (1257, 1261, 1265, 1269):
        line("gun", "panel", circle_ring(X(x), L(30), Z(300), L(3.7), 12), closed=True)
    line("gun", "panel", [V(1198, 36.3, 288), V(1224, 36.3, 288), V(1224, 36.3, 304), V(1198, 36.3, 304)], closed=True)

    def avionics(bm):
        box(bm, (L(94), L(44), L(2.5)), V(1193, 0, 246.5))                       # shelf
        for x, w_, h, y in AVIONICS:
            box(bm, (L(w_), L(18), L(h)), Vector((X(x), L(y), Z(245) + L(h) / 2)))
    AVIONICS = ((1158, 20, 26, -11), (1158, 20, 20, 11), (1184, 26, 30, -11), (1184, 26, 22, 11),
                (1212, 22, 28, -11), (1212, 22, 24, 11), (1232, 12, 22, -11), (1232, 12, 22, 11))
    add("avionics", avionics, (0, 0, 1.2), (0.14, 0.26))
    d = det("avionics")
    tops = []
    for x, w_, h, y in AVIONICS:
        t = Vector((X(x), L(y), Z(245) + L(h)))
        tops.append(t)
        sweep(d, [t + Vector((-L(w_ * 0.25), 0, 0)), t + Vector((-L(w_ * 0.25), 0, L(2.6)))], L(2.0), 8)          # connector
        sweep(d, fillet([t + Vector((L(w_ * 0.2), -L(5), 0)), t + Vector((L(w_ * 0.2), -L(5), L(2.6))),
                         t + Vector((L(w_ * 0.2), L(5), L(2.6))), t + Vector((L(w_ * 0.2), L(5), 0))], L(1.2), 2), L(0.7), 5)   # handle
        line("avionics", "panel", [Vector((X(x + sx * w_ * 0.42), L(y + sy * 7.4), Z(245) + L(h) + L(0.3)))
                                   for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], closed=True)
        for i in range(1, 4):                                                   # cooling fins on the outer face
            fy = L(y + (9.3 if y > 0 else -9.3))
            line("avionics", "panel", [Vector((X(x - w_ / 2 + w_ * i / 4), fy, Z(245) + L(2))), Vector((X(x - w_ / 2 + w_ * i / 4), fy, Z(245) + L(h - 2)))])
    for a, b in ((0, 2), (2, 4), (4, 6), (1, 3), (3, 5), (5, 7)):                # harness between the boxes
        pa = tops[a] + Vector((-L(AVIONICS[a][1] * 0.25), 0, L(2.6)))
        pb = tops[b] + Vector((-L(AVIONICS[b][1] * 0.25), 0, L(2.6)))
        sweep(d, fillet([pa, pa + Vector((0, 0, L(4))), pb + Vector((0, 0, L(4))), pb], L(2.5), 3), L(0.9), 6)

    # ================================================================ radar (schematic)
    ZR = Z(281.5)
    PLATE = scale_ring(body_ring(1552), 0.95)

    def radar(bm):
        skin(bm, [at_x(PLATE, X(1551)), at_x(PLATE, X(1554))])                   # bulkhead plate
        cyl(bm, L(6.5), L(22), (X(1565), 0, ZR), "X", 16)                        # gimbal
        box(bm, (L(7), L(48), L(9)), (X(1571.5), 0, ZR))                         # yoke
        cyl(bm, L(29), L(2.5), (X(1576.2), 0, ZR), "X", 40)                      # backing ring
        cyl(bm, L(27), L(3.5), (X(1579.2), 0, ZR), "X", 40)                      # planar antenna
        cyl(bm, L(17), L(1.2), (X(1581.4), 0, ZR), "X", 32)                      # raised centre panel
    add("radar", radar, (1.6, 0, 0), (0.68, 0.77))
    face = lambda dy, dz, x=1582.3: Vector((X(x), L(dy), ZR + L(dz)))
    for k in range(-5, 6):                                                      # radiating rows
        half = math.sqrt(26 ** 2 - (k * 4.6) ** 2)
        line("radar", "panel", [face(-half, k * 4.6), face(half, k * 4.6)])
    for k in (-2, -1, 0, 1, 2):
        half = math.sqrt(26 ** 2 - (k * 9.2) ** 2)
        line("radar", "panel", [face(k * 9.2, -half), face(k * 9.2, half)])
    line("radar", "rivet", [face(25.4 * math.cos(D(9 * k)), 25.4 * math.sin(D(9 * k))) for k in range(40)], closed=True)
    line("radar", "rivet", at_x(scale_ring(body_ring(1552), 0.895), X(1554.4)), closed=True)
    for k in range(8):                                                          # stiffeners on the back of the bulkhead
        a = D(22.5 + 45 * k)
        line("radar", "seam", [Vector((X(1550.7), L(9 * math.cos(a)), Z(280) + L(9 * math.sin(a)))),
                               Vector((X(1550.7), L(30 * math.cos(a)), Z(280) + L(30 * math.sin(a))))])
    d = det("radar")
    for a in (45, 135, 225, 315):                                               # antenna drive struts
        sweep(d, [Vector((X(1554), L(21 * math.cos(D(a))), ZR + L(21 * math.sin(D(a))))),
                  Vector((X(1575), L(25 * math.cos(D(a))), ZR + L(25 * math.sin(D(a)))))], L(1.2), 8)
    for sgn in (1, -1):                                                         # waveguides
        sweep(d, fillet([Vector((X(1575), sgn * L(7), ZR + L(9))), Vector((X(1566), sgn * L(7), ZR + L(9))),
                         Vector((X(1561), sgn * L(15), ZR + L(19))), Vector((X(1554), sgn * L(15), ZR + L(19)))], L(4), 3),
              L(1.7), 8)
        box(d, (L(1.3), L(1.6), L(10)), face(sgn * 22.5, 0, 1581.6))            # identification aerials on the antenna
        box(d, (L(1.3), L(10), L(1.6)), face(0, sgn * 22.5, 1581.6))
    PLUGS = (-12, 0, 12)                                                        # connectors on the back of the plate
    for dy in PLUGS:
        sweep(d, [V(1551, dy, 252), V(1546.6, dy, 252)], L(2.7), 10)
        sweep(d, [V(1551.4, dy, 252), V(1549.6, dy, 252)], L(3.7), 6)
    sweep(d, [V(1558, 0, 281.5 + 12), V(1564, 0, 281.5 + 12)], L(3.2), 10)       # elevation motor
    sweep(d, [V(1568, 22, 281.5), V(1575, 22, 281.5)], L(2.6), 10)               # azimuth motor
    box(d, (L(4), L(11), L(8)), V(1556, -19, 293))                               # junction boxes on the bulkhead
    box(d, (L(4), L(9), L(7)), V(1556, 18, 296))
    sweep(d, fillet([V(1558, -19, 288.5), V(1561, -12, 285), V(1563, -6.5, 282.5)], L(2), 2), L(0.8), 6)      # and their cables
    sweep(d, fillet([V(1558, 18, 292), V(1561, 12, 287), V(1563, 6.5, 283)], L(2), 2), L(0.8), 6)
    for k in range(6):                                                           # bolts round the gimbal's foot
        nut(d, Vector((X(1554.2), L(9.4 * math.cos(D(60 * k + 30))), ZR + L(9.4 * math.sin(D(60 * k + 30))))), Vector((1, 0, 0)), 1.1, 1.2)
    for k in range(12):                                                          # and round the antenna's rim
        nut(d, Vector((X(1577.5), L(28 * math.cos(D(30 * k))), ZR + L(28 * math.sin(D(30 * k))))), Vector((1, 0, 0)), 0.8, 0.9)
    line("radar", "seam", at_x(scale_ring(body_ring(1552), 0.8), X(1554.4)), closed=True)                     # stiffening ring
    line("radar", "seam", [Vector((X(1554.4), L(13 * math.cos(D(20 * k))), ZR + L(13 * math.sin(D(20 * k))))) for k in range(18)], closed=True)
    for k in range(-5, 5):                                                       # radiating slots between the rows
        zz = (k + 0.5) * 4.6
        half = math.sqrt(25 ** 2 - zz ** 2) - 1.5
        for j in range(int(2 * half // 4.6) + 1):
            yy = -half + 0.5 * (2 * half % 4.6) + j * 4.6
            tilt = 0.8 if (j + k) % 2 else -0.8
            line("radar", "panel", [face(yy - 1.0, zz - tilt), face(yy + 1.0, zz + tilt)])

    def radar_bolts(bm):
        for p in RIM:
            bolt(bm, Vector((X(1554.3), p.y, p.z)), Vector((1, 0, 0)), 1.35, 0.9, 6.0, 1.8)
    add("radar_bolts", radar_bolts, (0.6, 0, 0), (0.74, 0.81), spin=0.5, w=0.55)

    def radar_unit(bm):
        zc = Z(278)
        box(bm, (L(30), L(52), L(3)), (X(1529), 0, zc - L(20)))                  # tray
        for k in (-1, 0, 1):
            box(bm, (L(28), L(15), L(36)), (X(1530), k * L(17), zc))             # three processor units
    add("radar_unit", radar_unit, (0.95, 0, 0), (0.62, 0.71))
    d = det("radar_unit")
    for k, dy in zip((-1, 0, 1), PLUGS):
        y = k * L(17)
        sweep(d, fillet([Vector((X(1543.5), y - L(4), Z(268))), Vector((X(1547), y - L(4), Z(268))),
                         Vector((X(1547), y + L(4), Z(268))), Vector((X(1543.5), y + L(4), Z(268)))], L(1.5), 2), L(0.8), 6)   # handle
        for py in (284, 291):
            sweep(d, [Vector((X(1543.8), y, Z(py))), Vector((X(1546.6), y, Z(py)))], L(1.9), 8)                   # test connectors
        cable = [Vector((X(1524), y, Z(260.5))), Vector((X(1524), y, Z(253.5))), V(1531, dy, 252), V(1541, dy, 252)]
        sweep(d, fillet(cable, L(3.5), 3), L(1.25), 6)                           # cable up to the radar bulkhead
        sweep(d, [V(1540.5, dy, 252), V(1546.2, dy, 252)], L(2.4), 8)            # its plug
        sweep(d, [Vector((X(1524), y, Z(261))), Vector((X(1524), y, Z(258.6)))], L(2.3), 6)                       # gland nut
        sweep(d, [Vector((X(1515.6), y, Z(272))), Vector((X(1512.6), y, Z(272)))], L(2.2), 8)                     # rear connector
        top = lambda x, yy: Vector((X(x), y + L(yy), Z(259.6)))
        line("radar_unit", "panel", [top(1530, -5), top(1541, -5), top(1541, 5), top(1530, 5)], closed=True)       # label plate
        for py in (266, 274, 282, 290):                                         # vents on the front faces
            line("radar_unit", "panel", [Vector((X(1544.3), y - L(5.5), Z(py))), Vector((X(1544.3), y - L(1.5), Z(py)))])
    for sy in (-1, 1):
        for x in (1520, 1526, 1532, 1538):                                      # cooling fins on the outer faces
            line("radar_unit", "panel", [V(x, sy * 24.8, 262), V(x, sy * 24.8, 294)])
        for x in (1517, 1541):                                                  # tray screws
            bolt(d, V(x, sy * 23.6, 296.4), Vector((0, 0, 1)), 1.2, 0.7, 2.5, 1.2)
    line("radar_unit", "rivet", [V(1544.3, -24, 296.5), V(1544.3, 24, 296.5)])
    for k in (-1, 0, 1):
        y = k * L(17)
        for dy, py in ((-5.8, 262.5), (5.8, 262.5), (-5.8, 293.5), (5.8, 293.5)):  # front panel screws
            nut(d, Vector((X(1544.1), y + L(dy), Z(py))), Vector((1, 0, 0)), 0.8, 0.8)
        for i in range(3):                                                       # status lamps
            c = Vector((X(1544.3), y + L(2.2 + i * 1.6), Z(278)))
            line("radar_unit", "panel", [c + Vector((0, L(0.6) * math.cos(D(60 * j)), L(0.6) * math.sin(D(60 * j)))) for j in range(6)], closed=True)
        for dy in (-5, -2.5, 0, 2.5, 5):                                         # cooling fins on top, behind the label
            line("radar_unit", "panel", [Vector((X(1517), y + L(dy), Z(259.6))), Vector((X(1527.5), y + L(dy), Z(259.6)))])
    line("radar_unit", "rivet", [V(1516, -24, 297.6), V(1543, -24, 297.6)])      # tray edge
    line("radar_unit", "rivet", [V(1516, 24, 297.6), V(1543, 24, 297.6)])

    def radome(bm):
        rings = [body_ring(x) for x in stations(1550, 1700, 8)]
        # hollow at the back, so the radar sits inside it
        skin(bm, [scale_ring(body_ring(1588), 0.82), scale_ring(body_ring(1550), 0.855)] + rings)
        skin(bm, [circle_ring(X(x), 0, Z(z), L(r), 12) for x, z, r in
                  ((1690, 294, 6.5), (1703, 295.3, 4.2), (1712, 296.2, 2.4), (1778, 301.5, 1.1))])    # pitot boom
    add("radome", radome, (2.4, 0, 0), (0.78, 0.88))
    skin(drk("radome"), [scale_ring(body_ring(1587), 0.79), scale_ring(body_ring(1551), 0.835)], cap_end=False)
    for k in range(6):                                                          # lightning diverter strips
        line("radome", "panel", long_line(D(30 + 60 * k), 1562, 1688, 9))
    line("radome", "rivet", body_ring(1556, 44, 0.6), closed=True)
    line("radome", "panel", body_ring(1564, 44, 0.6), closed=True)
    line("radome", "panel", circle_ring(X(1716), 0, Z(296.6), L(2.6), 10), closed=True)
    line("radome", "rivet", body_ring(1570, 44, 0.6), closed=True)
    line("radome", "panel", body_ring(1672, 44, 0.6), closed=True)               # erosion cap
    for x, zz, r in ((1732, 297.8, 2.3), (1752, 299.4, 1.9)):                    # static ports on the boom
        line("radome", "panel", circle_ring(X(x), 0, Z(zz), L(r), 10), closed=True)
    for x, f in ((1558, 0.82), (1574, 0.80)):                                   # frames inside the skirt
        line("radome", "seam", at_x(scale_ring(body_ring(x), f), X(x)), closed=True)
    for p in RIM:                                                                # bolt holes in its rim
        socket("radome", 1549.6, S * p.y, 253.0 - S * p.z, 1.2, 8)

    # ================================================================ cockpit
    def cockpit(bm):
        for s in (1, -1):
            box(bm, (L(92), L(7), L(7)), V(1345, s * 19, 221))                   # side consoles
            box(bm, (L(5), L(7), L(9)), V(1380, s * 7, 224), (0, D(-30), 0))     # rudder pedals
        box(bm, (L(5), L(40), L(20)), V(1394, 0, 214))                           # instrument panel
        prism(bm, [(X(a), Z(b)) for a, b in ((1390, 204.5), (1442, 219.5), (1442, 224), (1390, 224))],
              L(42), "XZ", 0)                                                     # coaming
        box(bm, (L(2), L(15), L(14)), V(1403, 0, 197), (0, D(-25), 0))           # head-up display
    add("cockpit", cockpit, (0, 0, 0.9), (0.12, 0.24))
    d = det("cockpit")
    sweep(d, [V(1352, 0, 224), V(1349, 0, 210), V(1351.5, 0, 206.5)], L(1.2), 6)             # stick
    sweep(d, [V(1340, 19, 217.2), V(1346, 19, 212.5)], L(1.5), 6)                             # throttle
    for s in (1, -1):
        sweep(d, [V(1401, s * 8.5, 206), V(1405, s * 8.5, 190)], L(0.7), 5)                   # head-up display posts
    scr = lambda yy, zz: Vector((X(1391.2), L(yy), Z(zz)))
    for y0, y1 in ((-18, -7), (-5, 5), (7, 18)):                                 # three displays
        line("cockpit", "panel", [scr(y0, 207), scr(y1, 207), scr(y1, 220), scr(y0, 220)], closed=True)
    for yy in (-15, -9, 9, 15):                                                  # standby instruments
        line("cockpit", "panel", [scr(yy + 2 * math.cos(D(45 * k)), 223 + 2 * math.sin(D(45 * k))) for k in range(8)], closed=True)
    for s in (1, -1):
        line("cockpit", "rivet", [V(1302, s * 17.5, 217.3), V(1388, s * 17.5, 217.3)])        # switch rows
        line("cockpit", "rivet", [V(1302, s * 20.5, 217.3), V(1388, s * 20.5, 217.3)])
        line("cockpit", "panel", [V(1312, s * 16, 217.3), V(1332, s * 16, 217.3), V(1332, s * 22, 217.3), V(1312, s * 22, 217.3)], closed=True)

    def seat(bm):
        box(bm, (L(11), L(25), L(38)), V(1296, 0, 209), (0, D(-12), 0))          # back
        box(bm, (L(11), L(16), L(11)), V(1290, 0, 194.5))                        # headrest
        box(bm, (L(28), L(25), L(6)), V(1315, 0, 221.5))                         # pan
        for s in (1, -1):
            box(bm, (L(30), L(3), L(9)), V(1314, s * 13.6, 218.5))               # thigh guards
    add("seat", seat, (0, 0, 1.2), (0.18, 0.30))
    d = det("seat")
    for s in (1, -1):
        sweep(d, [V(1289.5, s * 9, 188.6), V(1300, s * 10, 226)], L(1.1), 6)                  # rails
        sweep(d, [V(1290, s * 8.6, 190.5), V(1296, s * 8.6, 190.5)], L(1.3), 6)               # firing handles
        line("seat", "panel", [V(1301.6, s * 2, 195), V(1302.6, s * 9, 212), V(1303.8, s * 4, 219)])          # harness
    sweep(d, fillet([V(1322, -4, 218.5), V(1322, -4, 213.5), V(1322, 4, 213.5), V(1322, 4, 218.5)], L(1.5), 2), L(0.8), 6)   # ejection handle
    line("seat", "panel", [V(1284.4, -6.5, 190.5), V(1284.4, 6.5, 190.5), V(1284.4, 6.5, 198.5), V(1284.4, -6.5, 198.5)], closed=True)

    add("canopy", lambda bm: skin(bm, [dome_ring(*r) for r in CANOPY]), (0, 0, 1.4), (0.30, 0.42))
    add("windscreen", lambda bm: skin(bm, [dome_ring(*r) for r in WINDSCREEN]), (0.4, 0, 1.0), (0.24, 0.35))
    arc = lambda table, s, lift=0.6, a0=0.16, a1=math.pi - 0.16: [dome_at(table, s, a0 + (a1 - a0) * i / 14, lift) for i in range(15)]
    line("canopy", "panel", arc(CANOPY, 1.6))
    line("canopy", "panel", arc(CANOPY, 5.7))
    line("canopy", "panel", [dome_at(CANOPY, 1.8 + 3.6 * i / 14, math.pi / 2 + (0.2 if i % 2 else -0.2)) for i in range(15)])   # detonation cord
    line("windscreen", "panel", arc(WINDSCREEN, 0.35))
    line("windscreen", "panel", [dome_at(WINDSCREEN, s, math.pi / 2) for s in (0.4, 1, 2, 3, 3.6)])
    d = det("canopy")                                                           # frame: hoops and sill rails
    sweep(d, arc(CANOPY, 0.5, 0.9), L(1.2), 6)
    sweep(d, arc(CANOPY, 5.9, 0.9), L(1.2), 6)
    for a in (0.17, math.pi - 0.17):
        sweep(d, [dome_at(CANOPY, 0.5 + 5.4 * i / 8, a, 0.9) for i in range(9)], L(1.1), 6)
    for a in (0.5, math.pi - 0.5):                                              # hinges
        box(d, (L(6), L(4), L(3.4)), dome_at(CANOPY, 0.2, a, 1.0))
    d = det("windscreen")
    sweep(d, arc(WINDSCREEN, 0.12, 0.9), L(1.2), 6)
    for a in (0.2, math.pi - 0.2):
        sweep(d, [dome_at(WINDSCREEN, 0.12 + 3.5 * i / 6, a, 0.9) for i in range(7)], L(1.0), 6)

    # ================================================================ canards
    def canard(side):
        def b(bm):
            surface(bm, [cst(752), cst(718), cst(623)], side=side, base=CANARD_Z, m=16)
            cyl(bm, L(5), L(30), (X(1230), side * (Y(752) - L(13)), CANARD_Z - 0.02), "Y", 16)   # pivot
        return b
    for nm, sd, sq in (("canard_l", 1, (0.34, 0.47)), ("canard_r", -1, (0.35, 0.48))):
        add(nm, canard(sd), (0, sd * 0.9, 0.5), sq)
        for up in (True, False):
            for f in (0.18, 0.3, 0.46, 0.62, 0.8):
                line(nm, "panel", [can_pt(py, f, sd, up) for py in (738, 700, 660, 628)])
            for py in (730, 716, 700, 686, 670, 656, 640):
                line(nm, "panel", [can_pt(py, 0.03 + 0.94 * i / 8, sd, up) for i in range(9)])
            line(nm, "rivet", [can_pt(py, 0.08, sd, up) for py in (738, 700, 660, 628)])
            line(nm, "rivet", [can_pt(py, 0.9, sd, up) for py in (738, 700, 660, 628)])
        dd = det(nm)
        py0 = Y(752) - L(28)
        sweep(dd, [Vector((X(1230), sd * (py0 + L(2)), CANARD_Z - 0.02)), Vector((X(1230), sd * (py0 + L(4.5)), CANARD_Z - 0.02))], L(8.6), 14)   # pivot flange
        box(dd, (L(20), L(2.4), L(3.4)), (X(1221), sd * (py0 + L(0.6)), CANARD_Z - 0.02))          # actuator lever on the pivot
        sweep(dd, [Vector((X(1212), sd * (py0 + L(0.6)), CANARD_Z - 0.02)), Vector((X(1196), sd * (py0 + L(0.6)), CANARD_Z - 0.035))], L(1.0), 6)
        for k in range(8):                                                       # flange bolts
            nut(dd, Vector((X(1230) + L(6.8) * math.cos(D(45 * k)), sd * (py0 + L(4.5)), CANARD_Z - 0.02 + L(6.8) * math.sin(D(45 * k)))), Vector((0, sd, 0)), 0.8, 0.8)
        line(nm, "rivet", [Vector((X(1230) + L(6.8) * math.cos(D(30 * k)), sd * (py0 + L(4.7)), CANARD_Z - 0.02 + L(6.8) * math.sin(D(30 * k)))) for k in range(12)], closed=True)

    # ================================================================ wings
    def bullet(bm, x0, x1, yc, zc, r):
        skin(bm, [super_ring(X(x), yc, zc, L(r) * f, L(r) * f, 3.0, 12) for x, f in
                  ((x0, 0.8), (x0 + 6, 1), (x1 - 16, 1), (x1 - 6, 0.72), (x1, 0.25))])

    def wing(side):
        def b(bm):
            surface(bm, [wst(760, le_in), wst(560, le_in), wst(460, le_in)],
                    cut_a=cut_f, cut_b=cut_e, side=side, base=ZW, m=12)           # wing box
            surface(bm, [wst(760, le_in), wst(701, le_in)], cut_b=cut_f, side=side, base=ZW, m=9)
            # fairing from the trailing-edge root back onto the fuselage
            prism(bm, [(X(a), side * Y(c)) for a, c in ((727, 719), (668, 719), (645, 752), (727, 752))],
                  L(11), "XY", ZW - L(5.5))
            for x in (1000, 880, 745):                                            # attachment lugs at the root
                box(bm, (L(20), L(16), L(9)), (X(x), side * (Y(760) - L(7)), ZW))
        return b

    def pylon(side, py, x0, x1):
        def b(bm):
            prism(bm, [(X(a), ZW + dz) for a, dz in ((x0 + 22, 0.0), (x1 - 26, 0.0), (x1 - 40, -0.27), (x0 + 30, -0.27))],
                  L(4.5), "XZ", side * Y(py))
            bullet(bm, x0, x1, side * Y(py), ZW - 0.31, 3.6)
        return b

    def flap(side):                          # leading-edge flap; its outer half carries the dogtooth
        return lambda bm: surface(bm, [wst(699, le_in), wst(561, le_in), wst(559, le_out), wst(460, le_out)],
                                  cut_b=cut_f, side=side, base=ZW, m=9)

    def elevon(side, a, b_):
        return lambda bm: surface(bm, [wst(a, le_in), wst(b_, le_in)], cut_a=cut_e, side=side, base=ZW, m=7)

    def rail(side):
        return lambda bm: skin(bm, [super_ring(X(x), side * Y(452.5), ZW, L(7.5) * f, L(7) * f, 4.0, 16) for x, f in
                                    ((622, 0.7), (629, 1), (898, 1), (912, 0.78), (919, 0.45), (922.5, 0.14))])

    def missile(side):
        def b(bm):
            yc, zc, r = side * Y(452.5), ZW - L(14.5), L(6)
            nose = [(897 + 26 * math.sin(t), math.cos(t)) for t in (0.0, 0.35, 0.7, 1.0, 1.25, 1.45)]
            skin(bm, [circle_ring(X(640), yc, zc, r * 0.86, 16), circle_ring(X(646), yc, zc, r, 16)]
                 + [circle_ring(X(x), yc, zc, r * f, 16) for x, f in nose])
            for k in range(4):
                a = math.pi / 4 + k * math.pi / 2
                for xc, ln, sp in ((654, 26, 15), (866, 14, 9)):              # tail and nose fins
                    dd = r + L(sp) / 2 - L(1)
                    box(bm, (L(ln), L(1.1), L(sp)), (X(xc), yc - math.sin(a) * dd, zc + math.cos(a) * dd), (a, 0, 0))
            for x in (720, 820):                                                # hangers
                box(bm, (L(8), L(3), L(4)), (X(x), yc, zc + r + L(1)))
        return b

    def wing_bolts(side):
        def b(bm):
            for x in (1035, 975, 915, 855, 795, 742):
                bolt(bm, wing_pt(728, x, side, True, 0.2), Vector((0, 0, 1)), head=2.6, shank=1.3, depth=9.0, tall=2.2)
        return b

    for sfx, sd in (("l", 1), ("r", -1)):
        wn, o = f"wing_{sfx}", (0.0 if sd > 0 else 0.01)
        add(wn, wing(sd), (0, sd * 1.3, 0), (0.26 + o, 0.41 + o))
        add(f"flap_{sfx}", flap(sd), (0.8, sd * 0.5, 0), (0.38 + o, 0.50 + o))
        add(f"elevon_in_{sfx}", elevon(sd, 752, 599), (-0.9, 0, 0), (0.40 + o, 0.52 + o))
        add(f"elevon_out_{sfx}", elevon(sd, 597, 460), (-0.9, sd * 0.65, 0), (0.42 + o, 0.54 + o))
        add(f"pylon_in_{sfx}", pylon(sd, 655, 880, 1023), (0, 0, -0.7), (0.42 + o, 0.53 + o))
        add(f"pylon_out_{sfx}", pylon(sd, 567, 800, 953), (0, 0, -0.7), (0.43 + o, 0.54 + o))
        add(f"rail_{sfx}", rail(sd), (0, sd * 0.9, 0), (0.46 + o, 0.57 + o))
        add(f"wing_bolts_{sfx}", wing_bolts(sd), (0, 0, 0.8), (0.50 + o, 0.60 + o), spin=1.0, w=0.55)
        add(f"missile_{sfx}", missile(sd), (0.3, 0, -0.75), (0.52 + o, 0.63 + o))

        between = lambda py, f: hinge_f(py) + (hinge_e(py) - hinge_f(py)) * f
        for up in (True, False):
            line(wn, "panel", wing_path([(745, hinge_f(745) - 16), (468, hinge_f(468) - 7)], sd, up))      # spars
            line(wn, "panel", wing_path([(745, hinge_e(745) + 16), (468, hinge_e(468) + 9)], sd, up))
            for f in (0.22, 0.36, 0.5, 0.64, 0.78):                               # stringers
                line(wn, "panel", wing_path([(745, between(745, f)), (468, between(468, f))], sd, up))
            for py in (728, 705, 680, 655, 630, 605, 575, 545, 520, 495, 475):    # ribs
                line(wn, "panel", wing_path([(py, hinge_f(py) - 1.5), (py, hinge_e(py) + 1.5)], sd, up, n=10))
            line(wn, "rivet", wing_path([(745, hinge_f(745) - 6), (468, hinge_f(468) - 3.5)], sd, up))
            line(wn, "rivet", wing_path([(745, hinge_e(745) + 6), (468, hinge_e(468) + 4)], sd, up))
            line(wn, "rivet", wing_path([(745, between(745, 0.5) + 3), (468, between(468, 0.5) + 2)], sd, up))
            for py in (716, 667, 617, 560, 507):                                  # and beside every other rib
                line(wn, "rivet", wing_path([(py, hinge_f(py) - 3), (py, hinge_e(py) + 3)], sd, up, n=10))
        for py, x, r in ((668, 850, 3.4), (540, 770, 2.8)):                       # fuel fillers
            line(wn, "panel", [wing_pt(py + r * math.sin(D(30 * k)), x + r * math.cos(D(30 * k)), sd) for k in range(12)], closed=True)
        for py0, py1, x0, x1 in ((690, 642, 880, 940), (568, 522, 790, 812), (700, 660, 760, 800), (610, 580, 740, 770)):   # access panels
            line(wn, "panel", wing_path([(py0, x0), (py0, x1), (py1, x1), (py1, x0), (py0, x0)], sd, n=3))
        for x in (1040, 930, 800, 700):                                           # structure seen at the root
            line(wn, "seam", [wing_pt(760, x, sd, True, 0) - Vector((0, sd * L(0.3), 0)), wing_pt(760, x, sd, False, 0) - Vector((0, sd * L(0.3), 0))])
        dd = det(wn)
        for py in (690, 540):                                                     # elevon actuator fairings under the wing
            p = wing_pt(py, hinge_e(py) + 10, sd, False, 0.0)
            bullet(dd, hinge_e(py) - 14, hinge_e(py) + 34, p.y, p.z - L(2.4), 3.0)
        for py in (735, 700, 650, 580, 520, 480):                                 # hinge brackets, trailing edge
            box(dd, (L(8), L(2.6), L(4.6)), (X(hinge_e(py) - 3), sd * Y(py), ZW))
            sweep(dd, [Vector((X(hinge_e(py) - 6), sd * (Y(py) - L(2.4)), ZW)), Vector((X(hinge_e(py) - 6), sd * (Y(py) + L(2.4)), ZW))], L(1.3), 8)
        for py in (680, 620, 540, 490):                                           # and leading edge
            box(dd, (L(7), L(2.4), L(3.6)), (X(hinge_f(py) + 2.5), sd * Y(py), ZW))
        for x, r in ((960, 2.6), (820, 2.0)):                                     # fuel pipes at the root
            base_y = Y(760)
            sweep(dd, [Vector((X(x), sd * base_y, ZW)), Vector((X(x), sd * (base_y - L(15)), ZW))], L(r), 8)
            sweep(dd, [Vector((X(x), sd * (base_y - L(4)), ZW)), Vector((X(x), sd * (base_y - L(8)), ZW))], L(r + 1.5), 6)
        p = wing_pt(466, le_in(466) - 4, sd, True, 0)                             # navigation light
        sweep(dd, [p + Vector((-L(5), 0, 0)), p + Vector((L(3), 0, 0))], L(1.6), 8)

        fl = f"flap_{sfx}"
        for up in (True, False):
            line(fl, "panel", wing_path([(696, 0.5 * (hinge_f(696) + le_in(696))), (563, 0.5 * (hinge_f(563) + le_in(563)))],
                                        sd, up, 1.6))
            line(fl, "panel", wing_path([(557, 0.5 * (hinge_f(557) + le_out(557))), (463, 0.5 * (hinge_f(463) + le_out(463)))],
                                        sd, up, 1.6))
            for py, le in ((670, le_in), (630, le_in), (590, le_in), (535, le_out), (505, le_out), (478, le_out)):
                line(fl, "panel", wing_path([(py, hinge_f(py) + 1), (py, le(py) - 3)], sd, up, 1.6, 4))
            line(fl, "rivet", wing_path([(696, hinge_f(696) + 3.5), (563, hinge_f(563) + 3.5)], sd, up, 1.6))
            line(fl, "rivet", wing_path([(557, hinge_f(557) + 3.5), (463, hinge_f(463) + 3.5)], sd, up, 1.6))
        knuckles(det(fl), [Vector((X(hinge_f(py)), sd * Y(py), ZW)) for py in (680, 620, 540, 490)], Vector((0, 1, 0)), 1.5, 6)
        for py in (650, 515):                                                     # drive lugs and rods, inside the wing when seated
            box(det(fl), (L(7), L(2.2), L(3)), (X(hinge_f(py) - 3), sd * Y(py), ZW))
            sweep(det(fl), [Vector((X(hinge_f(py) - 2), sd * Y(py), ZW)), Vector((X(hinge_f(py) - 17), sd * Y(py), ZW))], L(0.9), 6)

        for nm, pys, kp in ((f"elevon_in_{sfx}", (735, 705, 678, 650, 622), (735, 700, 650)),
                            (f"elevon_out_{sfx}", (585, 560, 532, 505, 478), (580, 520, 480))):
            for up in (True, False):
                for py in pys:
                    line(nm, "panel", wing_path([(py, hinge_e(py) - 1), (py, te(py) + 2)], sd, up))
                a, b_ = (748, 602) if "in" in nm else (594, 463)
                line(nm, "rivet", wing_path([(a, hinge_e(a) - 4), (b_, hinge_e(b_) - 4)], sd, up))
                line(nm, "panel", wing_path([(a, 0.5 * (hinge_e(a) + te(a))), (b_, 0.5 * (hinge_e(b_) + te(b_)))], sd, up))
            dd = det(nm)
            knuckles(dd, [Vector((X(hinge_e(py)), sd * Y(py), ZW)) for py in kp], Vector((0, 1, 0)), 1.5, 6)
            for py in (kp[0] - 18, kp[-1] + 14):                                  # drive lugs and rods, inside the wing when seated
                box(dd, (L(8), L(2.4), L(3.2)), (X(hinge_e(py) + 3.5), sd * Y(py), ZW))
                sweep(dd, [Vector((X(hinge_e(py) + 2), sd * Y(py), ZW)), Vector((X(hinge_e(py) + 20), sd * Y(py), ZW))], L(1.0), 6)
                sweep(dd, [Vector((X(hinge_e(py) + 18), sd * Y(py), ZW)), Vector((X(hinge_e(py) + 23), sd * Y(py), ZW))], L(1.7), 6)
            for py in pys[1::2]:                                                  # static dischargers
                sweep(dd, [Vector((X(te(py) + 1), sd * Y(py), ZW)), Vector((X(te(py) - 9), sd * Y(py), ZW))], L(0.45), 4)

        rl = f"rail_{sfx}"
        for x in (660, 700, 760, 800, 860):
            line(rl, "panel", super_ring(X(x), sd * Y(452.5), ZW, L(8.1), L(7.6), 4.0, 16), closed=True)
        line(rl, "rivet", [Vector((X(x), sd * Y(452.5), ZW + L(7.6))) for x in (634, 894)])
        line(rl, "rivet", [Vector((X(x), sd * (Y(452.5) + L(8.1)), ZW)) for x in (634, 894)])
        line(rl, "rivet", [Vector((X(x), sd * (Y(452.5) - L(8.1)), ZW)) for x in (634, 894)])
        line(rl, "panel", [Vector((X(x), sd * Y(452.5) + L(5.6), ZW + L(5.3))) for x in (640, 890)])
        line(rl, "panel", [Vector((X(x), sd * Y(452.5) - L(5.6), ZW + L(5.3))) for x in (640, 890)])
        dd = det(rl)
        for x in (720, 820):                                                      # launch shoes under the rail
            box(dd, (L(12), L(4.4), L(2.2)), (X(x), sd * Y(452.5), ZW - L(7.7)))
        box(dd, (L(16), L(5), L(2.6)), (X(770), sd * Y(452.5), ZW + L(7.6)))      # latch box on top
        sweep(dd, [Vector((X(652), sd * Y(452.5), ZW - L(7))), Vector((X(652), sd * Y(452.5), ZW - L(10)))], L(1.6), 8)   # umbilical
        ms = f"missile_{sfx}"
        yc, zc = sd * Y(452.5), ZW - L(14.5)
        for x in (664, 700, 780, 850, 880):
            line(ms, "panel", circle_ring(X(x), yc, zc, L(6.5), 16), closed=True)
        for x in (740, 815):
            line(ms, "rivet", circle_ring(X(x), yc, zc, L(6.5), 16), closed=True)
        bm = drk(ms)                                                              # motor nozzle
        bm.faces.new([bm.verts.new(q) for q in circle_ring(X(639.6), yc, zc, L(3.6), 12)])
        line(ms, "seam", circle_ring(X(639.5), yc, zc, L(4.4), 12), closed=True)
        skin(drk(ms), [circle_ring(X(897 + 26 * math.sin(t)), yc, zc, L(6.15) * math.cos(t), 12) for t in (1.0, 1.25, 1.45)])   # seeker window
        for nm in (f"pylon_in_{sfx}", f"pylon_out_{sfx}"):
            py, x0, x1 = (655, 880, 1023) if "in" in nm else (567, 800, 953)
            dd = det(nm)
            for x in (x0 + 40, x1 - 50):                                          # sway braces
                for s2 in (1, -1):
                    sweep(dd, [Vector((X(x), sd * Y(py) + s2 * L(2.2), ZW - 0.29)), Vector((X(x), sd * Y(py) + s2 * L(5.5), ZW - 0.36))], L(1.0), 6)
            line(nm, "panel", [Vector((X(x), sd * Y(py) + L(2.4), ZW + dz)) for x, dz in ((x0 + 34, -0.05), (x1 - 34, -0.05), (x1 - 42, -0.22), (x0 + 38, -0.22))], closed=True)
            line(nm, "rivet", [Vector((X(x), sd * Y(py) + L(2.4), ZW - 0.02)) for x in (x0 + 26, x1 - 30)])
            line(nm, "rivet", [Vector((X(x), sd * Y(py) - L(2.4), ZW - 0.02)) for x in (x0 + 26, x1 - 30)])
            line(nm, "panel", [Vector((X(x), sd * Y(py) - L(2.4), ZW + dz)) for x, dz in ((x0 + 34, -0.05), (x1 - 34, -0.05), (x1 - 42, -0.22), (x0 + 38, -0.22))], closed=True)
            for x in (x0 + 48, x1 - 58):                                           # attachment lugs, inside the wing when seated
                box(dd, (L(10), L(3), L(7)), (X(x), sd * Y(py), ZW + L(2.5)))
                sweep(dd, [Vector((X(x), sd * Y(py) - L(2.6), ZW + L(4))), Vector((X(x), sd * Y(py) + L(2.6), ZW + L(4)))], L(1.2), 6)
            sweep(dd, [Vector((X((x0 + x1) / 2), sd * Y(py), ZW)), Vector((X((x0 + x1) / 2), sd * Y(py), ZW + L(4.5)))], L(2.2), 8)   # connector

    # ================================================================ fin
    def fin(bm):
        surface(bm, [fst(209), fst(84)], cut_b=cut_r, orient="fin", m=12)
        surface(bm, [fst(84), fst(15)], orient="fin", m=14)
        box(bm, (L(62), L(9), L(12)), (X(571), 0, Z(203.5)))                     # fairing under the rudder
        zp = Z(65)                                                               # fairing at the tip
        skin(bm, [circle_ring(X(x), 0, zp, L(r), 16) for x, r in
                  ((551, 7.4), (559, 8.3), (690, 8.3), (700, 7.6), (707, 5.6), (711.5, 2.6))])
        cyl(bm, L(3.6), L(22), (X(744), 0, Z(130.5)), "X", 12)                   # probe on the leading edge
        cyl(bm, L(1.5), L(70), (X(770), 0, Z(130.5)), "X", 8)
        for x in (640, 700, 760):                                               # attachment lugs at the root
            box(bm, (L(16), L(7), L(9)), (X(x), 0, Z(213)))
    add("fin", fin, (0, 0, 1.6), (0.30, 0.44))
    add("rudder", lambda bm: surface(bm, [fst(197), fst(86)], cut_a=cut_r, orient="fin", m=7), (-1.1, 0, 0), (0.40, 0.52))
    for sd in (1, -1):
        for f in (0.12, 0.22, 0.34, 0.45, 0.56):
            line("fin", "panel", [fin_pt(py, f, sd) for py in (198, 160, 120, 86)])
        line("fin", "panel", [fin_pt(py, fin_hf(py) - 0.06, sd) for py in (198, 160, 120, 88)])
        for py in (185, 170, 155, 140, 125, 110, 96):
            line("fin", "panel", [fin_pt(py, 0.04 + (fin_hf(py) - 0.07) * i / 8, sd) for i in range(9)])
        for py in (50, 34):
            line("fin", "panel", [fin_pt(py, 0.04 + 0.92 * i / 8, sd) for i in range(9)])
        line("fin", "rivet", [fin_pt(py, 0.06, sd) for py in (198, 150, 100, 60, 22)])
        line("fin", "rivet", [fin_pt(py, fin_hf(py) - 0.03, sd) for py in (198, 160, 120, 88)])
        line("fin", "panel", [fin_pt(py, f, sd) for py, f in ((150, 0.26), (150, 0.42), (128, 0.42), (128, 0.26))], closed=True)   # aerial panel
        for py in (185, 170, 155, 140, 125, 110, 96):
            line("rudder", "panel", [fin_pt(py, fin_hf(py) + 0.03 + (0.96 - fin_hf(py)) * i / 4, sd) for i in range(5)])
        line("rudder", "rivet", [fin_pt(py, fin_hf(py) + 0.035, sd) for py in (194, 150, 110, 90)])
        for py in (178, 148, 118):                                                # fasteners beside the ribs
            line("fin", "rivet", [fin_pt(py, 0.04 + (fin_hf(py) - 0.07) * i / 8, sd) for i in range(9)])
        line("fin", "rivet", [fin_pt(py, f, sd) for py, f in ((148, 0.275), (148, 0.405), (130, 0.405), (130, 0.275))], closed=True)
        line("rudder", "rivet", [fin_pt(py, 0.93, sd) for py in (194, 150, 110, 90)])
    for x in (600, 640, 672):
        line("fin", "panel", circle_ring(X(x), 0, Z(65), L(8.9), 16), closed=True)
    line("fin", "rivet", circle_ring(X(686), 0, Z(65), L(8.9), 16), closed=True)
    d = det("fin")
    sweep(d, [Vector((X(553), 0, Z(40))), Vector((X(548.5), 0, Z(40)))], L(1.5), 8)          # tail navigation light
    knuckles(d, [Vector((X(fin_hinge(py)), 0, Z(py))) for py in (180, 150, 120, 95)], Vector((0, 0, 1)), 1.4, 6)
    d = det("rudder")
    knuckles(d, [Vector((X(fin_hinge(py)), 0, Z(py))) for py in (165, 135, 105)], Vector((0, 0, 1)), 1.4, 6)
    for py in (150, 120):                                                         # drive lugs and rods, inside the fin when seated
        box(d, (L(8), L(2.2), L(3)), (X(fin_hinge(py) + 3.5), 0, Z(py)))
        sweep(d, [Vector((X(fin_hinge(py) + 2), 0, Z(py))), Vector((X(fin_hinge(py) + 19), 0, Z(py)))], L(0.9), 6)
    for py in (170, 120):                                                       # static dischargers
        sweep(d, [Vector((X(fin_te(py) + 1), 0, Z(py))), Vector((X(fin_te(py) - 9), 0, Z(py)))], L(0.45), 4)

    # ================================================================ where parts pass through one another
    seam(P, "canopy", ["fuselage_fwd"])
    seam(P, "windscreen", ["fuselage_fwd"])
    seam(P, "fin", ["fuselage_aft"])
    for s in ("l", "r"):
        seam(P, f"intake_{s}", ["fuselage_fwd", "fuselage_mid"])
        seam(P, f"canard_{s}", [f"intake_{s}"])
        seam(P, f"wing_{s}", ["fuselage_mid", "fuselage_aft", f"intake_{s}"])
        seam(P, f"elevon_in_{s}", ["fuselage_aft"])
        seam(P, f"rail_{s}", [f"wing_{s}", f"flap_{s}", f"elevon_out_{s}"])
        seam(P, f"pylon_in_{s}", [f"wing_{s}"])
        seam(P, f"pylon_out_{s}", [f"wing_{s}", f"flap_{s}"])
    emit(P)
    return g
