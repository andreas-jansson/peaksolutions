"""A car's CAN bus and a home-made reverse parking camera, seen through the body.

The subject is the electronics, not the car. The bus runs front to back as a
twisted pair along the tunnel, with a stub to every control unit and a
resistor at each end. A single-board computer in the boot listens to it
through a CAN board on its pin header and, when the gear selector reports
reverse, puts the picture from the camera at the top of the tailgate on the
screen in the dash. The car is a generic five-door hatchback and only a
phantom: a platform to build on, and a bodyshell drawn in wire so everything
inside it stays visible. Everything is schematic. The control units and the
boards are drawn 1.5 to 3 times too large, so that they read at this scale.

Metres. The front of the car points along +X, Y is the car's left (it is
left-hand drive) and Z is up; the ground is at Z = 0.

Where to adjust things:
    ORDER    the build order; every part's time window follows from it
    SHELL    the shape of the body: the body's lines and rails and the tailgate
             are all computed from these few curves
    build()  starts with the named dimensions of the platform and of where
             each unit sits
"""

from ..lib import *


# --------------------------------------------------------------------------
# 1. Build order
# --------------------------------------------------------------------------

ORDER = ("floor", "wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr", "wheel_nuts", "battery", "ecu_engine", "ecu_abs",
         "dashboard", "cluster", "steering", "ecu_body", "gateway", "gear_selector", "seat_l", "seat_r", "harness",
         "terminators", "display", "tailgate", "camera", "camera_cable", "sbc", "can_hat", "video_cable", "body")
T_FIRST, T_LAST = 0.12, 1.0                   # when the floor and the body are seated
WINDOW = 0.14                                 # how long a part is on its way


def seq(name):
    """A part's time window: the parts seat one after the other, evenly spread, and their windows overlap."""
    t1 = T_FIRST + (T_LAST - T_FIRST) * ORDER.index(name) / (len(ORDER) - 1)
    return (round(max(0.0, t1 - WINDOW), 4), round(t1, 4))


# --------------------------------------------------------------------------
# 2. The bodyshell
# --------------------------------------------------------------------------

XF, XR = 2.15, -2.05                          # nose and tail
AXF, AXR = 1.30, -1.30                        # front and rear axle
TRK = 0.77                                    # half the track
WR, WW = 0.32, 0.205                          # wheel radius and tyre width
ARCH = 0.385                                  # radius of the wheel arches

# Curves along the length of the car, as (x, value). "top": the centre line
# over bonnet, screen, roof and tailgate. "drop": how far below it the cant
# rail is (the edge where bonnet, screen or roof meets the side). "belt": the
# shoulder of the side, under the windows and along the wings. "low": the
# lower edge. "half" and "cant": half the width at the belt and at the cant rail.
SHELL = {
    "top": [(-2.05, .50), (-2.035, .62), (-1.99, .80), (-1.93, .98), (-1.74, 1.19), (-1.55, 1.37), (-1.20, 1.42),
            (-.70, 1.445), (-.25, 1.45), (.15, 1.435), (.42, 1.40), (.75, 1.19), (1.02, 1.00), (1.10, .965),
            (1.40, .91), (1.75, .83), (2.00, .73), (2.09, .66), (2.135, .55), (2.15, .46)],
    "drop": [(-2.05, 0), (-1.99, .01), (-1.93, .045), (-1.74, .085), (-1.55, .05), (-1.0, .045), (.42, .045),
             (.75, .07), (1.02, .045), (1.10, .03), (1.40, .02), (2.00, .018), (2.15, 0)],
    "belt": [(-2.05, .50), (-2.035, .61), (-1.99, .78), (-1.93, .925), (-1.80, .975), (-1.30, .985), (-.50, .975),
             (.30, .96), (.95, .945), (1.10, .93), (1.40, .88), (1.75, .80), (2.00, .705), (2.09, .64), (2.135, .54),
             (2.15, .46)],
    "low": [(-2.05, .40), (-2.0, .31), (-1.85, .25), (-1.60, .20), (0, .19), (1.60, .20), (1.95, .23), (2.10, .29),
            (2.15, .36)],
    "half": [(-2.05, .56), (-2.02, .69), (-1.93, .80), (-1.75, .86), (-1.30, .895), (-.50, .90), (.50, .90),
             (1.30, .89), (1.75, .845), (1.98, .75), (2.10, .60), (2.15, .46)],
    "cant": [(-2.05, .50), (-2.02, .63), (-1.93, .74), (-1.74, .69), (-1.55, .635), (-1.0, .65), (0, .66), (.42, .65),
             (.75, .745), (1.02, .835), (1.10, .82), (1.40, .78), (1.75, .73), (2.00, .64), (2.10, .52), (2.15, .40)],
}
_F = {k: pchip([p[0] for p in v], [p[1] for p in v]) for k, v in SHELL.items()}


def ZT(x):                                    # centre line
    return _F["top"](x)


def ZC(x):                                    # cant rail
    return _F["top"](x) - _F["drop"](x)


def ZB(x):                                    # belt
    return min(_F["belt"](x), ZC(x) - 0.004)


def ZL(x):                                    # lower edge
    return _F["low"](x)


def HW(x):                                    # half width at the belt
    return _F["half"](x)


def RW(x):                                    # half width at the cant rail
    return min(_F["cant"](x), HW(x) - 0.02)


def shell(x, t, s=1):
    """A point on the bodyshell at station x: t = 0 on the lower edge, 1 on the
    belt, 2 on the cant rail and 3 on the centre line. s = 1 is the left side."""
    zl, zb, zc, zt, hw, rw = ZL(x), ZB(x), ZC(x), ZT(x), HW(x), RW(x)
    if t <= 1:                                                  # the side: fullest half way up
        y, z = hw - 0.04 * abs(2 * t - 1) ** 2.2, zl + (zb - zl) * t
    elif t <= 2:                                                # the glass: leans in, a little bowed
        u = t - 1
        y = hw - 0.04 + (rw - hw + 0.04) * u + 0.015 * math.sin(math.pi * u) * clamp((zc - zb) / 0.3)
        z = zb + (zc - zb) * u
    else:                                                       # the top: a quarter ellipse to the centre line
        a = (t - 2) * math.pi / 2
        y, z = rw * math.cos(a), zc + (zt - zc) * math.sin(a)
    return Vector((x, s * y, z))


def side(x, z, s=1):
    """The point on the side of the shell at station x and height z."""
    zl, zb, zc = ZL(x), ZB(x), ZC(x)
    t = (z - zl) / max(zb - zl, 1e-6) if z <= zb else 1 + (z - zb) / max(zc - zb, 1e-6)
    return shell(x, clamp(t, 0, 2), s)


def top(x, y):
    """The point on the top of the shell (bonnet, screen, roof, tailgate) at station x, y off the centre line."""
    c = clamp(abs(y) / RW(x))
    return Vector((x, y, ZC(x) + (ZT(x) - ZC(x)) * math.sqrt(1 - c * c)))


def _width(x, z):
    """Half the width of the shell at station x and height z (0 where it does not reach)."""
    zc, zt = ZC(x), ZT(x)
    if z < ZL(x) or z > zt:
        return 0.0
    if z <= zc:
        return abs(side(x, z).y)
    return RW(x) * math.sqrt(max(0.0, 1 - ((z - zc) / max(zt - zc, 1e-6)) ** 2))


def _end(y, z, inner, outer):
    """The station, between `inner` and the end of the car at `outer`, where the shell is 2|y| wide at height z."""
    if _width(outer, z) >= abs(y):
        return outer
    for _ in range(26):
        mid = (inner + outer) / 2
        if _width(mid, z) >= abs(y):
            inner = mid
        else:
            outer = mid
    return inner


def nose(y, z):
    """The point on the front of the shell at offset y and height z."""
    return Vector((_end(y, z, 1.45, XF), y, z))


def tail(y, z):
    """The point on the back of the shell at offset y and height z."""
    return Vector((_end(y, z, -1.45, XR), y, z))


def rear_x(z):
    """The station at which the centre line of the tail is at height z."""
    lo, hi = XR, -1.55
    for _ in range(30):
        mid = (lo + hi) / 2
        if ZT(mid) < z:
            lo = mid
        else:
            hi = mid
    return lo


def xs(x0, x1, step=0.1):
    """Stations from x0 to x1, closer together at the nose and the tail, where the shell turns under."""
    out = set(stations(x0, x1, step))
    for a, b in ((XR, XR + 0.14), (XF - 0.2, XF)):
        lo, hi = max(a, min(x0, x1)), min(b, max(x0, x1))
        if hi > lo:
            out |= set(stations(lo, hi, 0.02))
    return sorted(out, reverse=x1 < x0)


# --------------------------------------------------------------------------
# 3. The model
# --------------------------------------------------------------------------

def build():
    g = group("car")
    P = {}
    V = Vector
    X_, Y_, Z_ = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))

    def add(name, shape, ex=(0, 0, 0), **kw):
        P[name] = part(g, name, shape, ex, seq(name), **kw)

    # ---------------------------------------------------------------- the platform
    ZP = 0.20                                    # top of the floor plate
    TUN, TA, TB = 0.33, 0.15, 0.19               # the tunnel: its top, half the width of its top and of its foot
    DECK = 0.46                                  # the boot floor
    HEEL, STEP = -0.80, -1.20                    # where the floor steps up to the rear seat pan, and to the boot floor
    WELL, WELL_Y = 0.40, 0.60                    # the wheel wells: half their length, and their inner edge
    SILL_Y, SILL_Z = 0.88, 0.30                  # the sills: outer edge and top
    RAIL_Y, RAIL_Z = 0.44, 0.45                  # the front rails: centre line and top
    TOE, TOE_T = ((0.97, 0.18), (1.08, 0.60)), 0.035   # the toe board (lower bulkhead): foot and top of its cabin face; thickness
    PILLAR = V((0.98, 0.84, 0.94))               # the hinge pillars: where the top of the left one is…
    PILLAR_FOOT = 0.85                           # …and where its foot is: they lean forward, clear of the wheels
    PANEL_X, PANEL_Z = -2.0025, 0.62             # the rear panel: its middle, and its top, where the tailgate shuts
    # ---------------------------------------------------------------- where things sit
    DRV = 0.40                                   # the driver's centre line: steering wheel, cluster, seat (left-hand drive)
    BUS_Y = -0.12                                # the backbone runs along the right-hand shoulder of the tunnel
    BAT = V((1.56, RAIL_Y, RAIL_Z + 0.015))      # battery: the middle of its foot, on its tray on the left rail
    ECU = V((1.28, -0.35, 0.62))                 # engine ECU: the middle of its foot, on its shelf off the bulkhead
    TRAY = ECU.z                                 # the wiring tray through the engine bay is level with that shelf
    ABS = V((1.80, -RAIL_Y - 0.005, RAIL_Z + 0.015))   # ABS unit: the middle of its foot, on its bracket on the right rail
    BEAM = V((0.88, 0, 0.82))                    # the cross-car beam behind the dash
    BCM = V((0.78, -0.66, 0.58))                 # body control module: its middle, under the dash on the passenger's side
    GW = V((0.76, 0.60, 0.632))                  # gateway: its middle, under the dash on the driver's side
    CON_HW = 0.08                                # half the width of the centre console and of the centre stack
    LEVER = V((0.20, 0, 0.455))                  # the foot of the gear lever, on the console
    SEAT_Y = 0.40                                # the front seats' centre lines
    K = 0.003                                    # the boards in the boot are three times life size: metres to one of their millimetres
    SBC0 = V((-1.383, 0.437, DECK + 0.035))      # single-board computer: the corner its measurements are from (front, outboard, underside)
    BT = 0.006                                   # thickness of a board
    HAT_Z = BT + 11.5 * K                        # underside of the CAN board above the underside of the computer
    # ---------------------------------------------------------------- the bus
    PAIR_R, PITCH = 0.011, 0.30                  # radius of one wire of the twisted pair, and the length of one twist
    PAIR_Z = 2 * PAIR_R + 0.002                  # height of the middle of the pair above what it lies on
    STUB_R = 0.012                               # radius of a stub (a sheathed pair)
    TEES = {"ecu_abs": 1.80, "ecu_engine": 1.56, "ecu_body": 0.89, "cluster": 0.82, "gateway": 0.74,
            "gear_selector": 0.33, "sbc": -1.27}                       # where each unit's stub leaves the backbone
    ENDS = (1.90, -1.88)                         # the two ends of the backbone, where the terminators are
    LIFT = 0.002                                 # how far lines stand off the surface they are drawn on…
    DARK = 0.0012                                # …and dark linings, which lines may be drawn over

    # ---------------------------------------------------------------- helpers
    def circ(c, u, v, r, n=12, a0=None, a1=None):
        """The points of a circle about c in the plane of the unit vectors u and v, or of an arc from a0 to a1."""
        c, u, v = V(c), V(u), V(v)
        if a0 is None:
            return [c + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * r for k in range(n)]
        return [c + (u * math.cos(a0 + (a1 - a0) * k / n) + v * math.sin(a0 + (a1 - a0) * k / n)) * r for k in range(n + 1)]

    def ring(owner, kind, c, r, axis="Y", n=12):
        u, v = {"Y": (X_, Z_), "Z": (X_, Y_), "X": (Y_, Z_)}[axis]
        line(owner, kind, circ(c, u, v, r, n), closed=True)

    def rect(c, u, v, w, h):
        """The corners of a w by h rectangle about c in the plane of the unit vectors u and v."""
        c, u, v = V(c), V(u) * (w / 2), V(v) * (h / 2)
        return [c - u - v, c + u - v, c + u + v, c - u + v]

    def dark(owner, pts):
        """A dark lining: one flat face."""
        bm = drk(owner)
        bm.faces.new([bm.verts.new(V(p)) for p in pts])

    def hexhead(bm, p, d, r, tall):
        sweep(bm, [V(p), V(p) + V(d) * tall], r, 6)

    def bar(bm, pts, w, h, up=(0, 0, 1), about=None):
        """A rectangular bar along a path, w wide and h thick. Its thickness lies along `up` (one vector, or one
        for each point); or give `about`, the axis the path bends round, and its width lies along that."""
        pts = [V(p) for p in pts]
        last = len(pts) - 1
        tan = [(pts[min(i + 1, last)] - pts[max(i - 1, 0)]).normalized() for i in range(len(pts))]
        if about is not None:
            ups = [t.cross(V(about)) for t in tan]
        else:
            ups = [V(u) for u in up] if isinstance(up[0], (tuple, list, Vector)) else [V(up)] * len(pts)
        rings = []
        for p, t, u in zip(pts, tan, ups):
            n = (u - t * u.dot(t)).normalized()
            b = t.cross(n)
            rings.append([p + b * (w / 2) + n * (h / 2), p - b * (w / 2) + n * (h / 2),
                          p - b * (w / 2) - n * (h / 2), p + b * (w / 2) - n * (h / 2)])
        skin(bm, rings)

    def slab(c, u, v, hw, hh, ch):
        """A rectangle with cut corners about c: half sizes hw and hh along the unit vectors u and v."""
        c, u, v = V(c), V(u), V(v)
        return [c + u * x + v * y for x, y in ((hw - ch, hh), (hw, hh - ch), (hw, ch - hh), (hw - ch, -hh),
                                               (ch - hw, -hh), (-hw, ch - hh), (-hw, hh - ch), (ch - hw, hh))]

    def bolstered(c, u, v, hw, hh, ch, bol, bw=0.06):
        """A seat section about c: as slab(), with a bolster `bol` high along both edges of its +v face."""
        c, u, v = V(c), V(u), V(v)
        top_ = hh + bol
        return [c + u * x + v * y for x, y in ((hw - ch, top_), (hw, top_ - ch), (hw, ch - hh), (hw - ch, -hh), (ch - hw, -hh), (-hw, ch - hh),
                                               (-hw, top_ - ch), (ch - hw, top_), (bw - hw, top_), (bw + bol - hw, hh), (hw - bw - bol, hh), (hw - bw, top_))]

    def torus(bm, R, r, nR=20, nr=8):
        """A ring of radius R and tube radius r, lying in the XY plane."""
        skin(bm, [[V(((R + r * math.cos(2 * math.pi * j / nr)) * math.cos(2 * math.pi * i / nR),
                      (R + r * math.cos(2 * math.pi * j / nr)) * math.sin(2 * math.pi * i / nR),
                      r * math.sin(2 * math.pi * j / nr))) for j in range(nr)] for i in range(nR)], loop=True)

    def placed(bm, M, shape):
        """Build `shape` in its own frame and move it into the car by the matrix M."""
        old, old_faces = set(bm.verts), set(bm.faces)                      # (new geometry is not always last: bmesh reuses freed slots)
        shape(bm)
        for v in bm.verts:
            if v not in old:
                v.co = M @ v.co
        for f in bm.faces:                                                 # stale normals would mislead recalc_face_normals later
            if f not in old_faces:
                f.normal_update()

    def frame(o, lx, ly, lz):
        """The matrix from a frame (origin and unit axes) to the car."""
        M = Matrix.Identity(4)
        for c, a in enumerate((V(lx), V(ly), V(lz), V(o))):
            M[0][c], M[1][c], M[2][c] = a.x, a.y, a.z
        return M

    def facing(o, n, up=(0, 0, 1)):
        """A frame at o whose z axis is n; its y axis is as near `up` as it can be."""
        n = V(n).normalized()
        lx = V(up).cross(n).normalized()
        return frame(o, lx, n.cross(lx), n)

    def socket(owner, o, n, w, h, up=(0, 0, 1), rows=2, deep=0.02):
        """A connector on a unit: a shroud standing `deep` proud with its mouth at o, facing along n, with a
        dark lining and rows of pins."""
        M = facing(o, n, up)
        placed(det(owner), M, lambda b: box(b, (w + 0.014, h + 0.014, deep), (0, 0, -deep / 2)))
        dark(owner, [M @ p for p in rect((0, 0, DARK), X_, Y_, w, h)])
        for r in range(rows):
            y = (r - (rows - 1) / 2) * h * 0.42
            line(owner, "rivet", [M @ V((-w / 2 + 0.008, y, LIFT)), M @ V((w / 2 - 0.008, y, LIFT))])

    def plug(bm, o, n, w, h, up=(0, 0, 1), ln=0.045):
        """The plug of a stub, seated in the socket at o: body and latch. Returns where its cable leaves it."""
        M = facing(o, n, up)

        def shape(b):
            box(b, (w + 0.006, h + 0.006, ln), (0, 0, 0.002 + ln / 2))
            box(b, (w * 0.4, 0.008, ln * 0.5), (0, h / 2 + 0.007, 0.002 + ln * 0.4))
        placed(bm, M, shape)
        return M @ V((0, 0, 0.002 + ln))

    def resample(pts, step):
        """Points every `step` along a path."""
        pts = [V(p) for p in pts]
        out, d = [pts[0]], step
        for a, b in zip(pts, pts[1:]):
            seg = (b - a).length
            while d < seg:
                out.append(a.lerp(b, d / seg))
                d += step
            d -= seg
        if (out[-1] - pts[-1]).length > step * 0.4:
            out.append(pts[-1])
        else:
            out[-1] = pts[-1]
        return out

    def twisted(bm, path, r, pitch, n=8, turn=6):
        """A twisted pair along a path: two wires of radius r, wound round each other once every `pitch`."""
        pts = resample(path, pitch / turn)
        last = len(pts) - 1
        tan = [(pts[min(i + 1, last)] - pts[max(i - 1, 0)]).normalized() for i in range(len(pts))]
        nrm = tan[0].cross(Z_ if abs(tan[0].z) < 0.9 else X_).normalized()
        wires = ([], [])
        for i, p in enumerate(pts):
            nrm = (nrm - tan[i] * nrm.dot(tan[i])).normalized()           # carry the frame along the path
            off = (nrm * math.cos(2 * math.pi * i / turn) + tan[i].cross(nrm) * math.sin(2 * math.pi * i / turn)) * r
            wires[0].append(p + off)
            wires[1].append(p - off)
        for w in wires:
            sweep(bm, w, r, n)

    def pillar_x(z):
        """The middle of a hinge pillar at height z."""
        return PILLAR_FOOT + (PILLAR.x - PILLAR_FOOT) * (z - ZP + 0.03) / (PILLAR.z - ZP + 0.03)

    def toe_x(z, front=False):
        """The cabin face (or the front face) of the toe board at height z."""
        (x0, z0), (x1, z1) = TOE
        return x0 + (x1 - x0) * (z - z0) / (z1 - z0) + (TOE_T if front else 0.0)

    def mirror(half):
        """A plan outline from its left half (front to back, starting and ending on the centre line or not)."""
        return half + [(x, -y) for x, y in reversed(half) if y > 1e-9]

    # ================================================================ floor
    # The platform everything is built on: floor plate with tunnel, sills and seat cross-members; the rear
    # floor stepping up over the axle to the boot floor, with the spare wheel well under it; the lower
    # bulkhead with the hinge pillars and the cowl bar; the front rails; brackets for what stands on them.
    STEP_FACE = STEP + 0.03                      # the face of the step up to the boot floor
    TRAY_X = (1.215, 1.96)                       # the wiring tray: from, to
    SEAT_XS = (0.10, -0.36)                      # the two seat cross-members

    def floor(bm):
        plate = [(2.06, 0.0), (2.05, 0.30), (2.01, 0.52), (1.93, 0.68), (1.80, 0.77), (AXF + WELL, 0.78),
                 (AXF + WELL, WELL_Y), (AXF - WELL, WELL_Y), (AXF - WELL, SILL_Y), (AXR + WELL, SILL_Y), (AXR + WELL, 0.0)]
        prism(bm, mirror(plate), 0.03, "XY", ZP - 0.03)                                                    # floor plate
        skin(bm, [[V((x, -TB, ZP - 0.02)), V((x, -TA, TUN)), V((x, TA, TUN)), V((x, TB, ZP - 0.02))] for x in (1.0, HEEL)])   # tunnel
        prism(bm, mirror([(HEEL, 0.76), (AXR + WELL, 0.76), (AXR + WELL, WELL_Y), (STEP, WELL_Y)]), TUN - ZP + 0.03, "XY", ZP - 0.03)   # rear seat pan
        box(bm, (0.03, 2 * WELL_Y, DECK - TUN), (STEP + 0.015, 0, (DECK + TUN) / 2 - 0.01))                # the step up to the boot
        deck = [(STEP, WELL_Y), (AXR - WELL, WELL_Y), (AXR - WELL, 0.80), (-1.88, 0.78), (-1.97, 0.70), (-2.00, 0.50)]
        prism(bm, mirror(deck), 0.03, "XY", DECK - 0.03)                                                   # boot floor
        cyl(bm, 0.33, 0.19, (-1.60, 0, DECK - 0.125), "Z", 20)                                             # spare wheel well
        box(bm, (0.035, 1.34, PANEL_Z - DECK + 0.03), (PANEL_X, 0, (PANEL_Z + DECK - 0.03) / 2))           # rear panel, under the tailgate
        prism(bm, [TOE[0], (TOE[0][0] + TOE_T, TOE[0][1]), (TOE[1][0] + TOE_T, TOE[1][1]), TOE[1]], 2 * WELL_Y, "XZ", 0.0)   # toe board
        box(bm, (0.06, 2 * SILL_Y, 0.045), (1.06, 0, 0.9225))                                              # cowl bar, pillar to pillar
        box(bm, (0.05, 2 * RAIL_Y + 0.09, 0.05), (1.975, 0, ZP + 0.025))                                   # front cross-member
        for s in (1, -1):
            box(bm, (2 * (AXF - WELL), 0.12, SILL_Z - ZP + 0.03), (0, s * (SILL_Y - 0.06), (SILL_Z + ZP - 0.03) / 2))   # sills
            for x in SEAT_XS:                                                                              # seat cross-members
                box(bm, (0.07, 0.54, 0.05), (x, s * 0.50, ZP + 0.025))
            prism(bm, [(PILLAR_FOOT - 0.05, ZP - 0.03), (PILLAR_FOOT + 0.05, ZP - 0.03), (PILLAR.x + 0.05, PILLAR.z), (PILLAR.x - 0.05, PILLAR.z)], 0.08, "XZ", s * PILLAR.y)   # hinge pillars
            box(bm, (2.00 - 1.04, 0.09, 0.10), (1.52, s * RAIL_Y, RAIL_Z - 0.05))                          # front rails
            box(bm, (0.05, 0.09, RAIL_Z - 0.08 - ZP), (1.975, s * RAIL_Y, (RAIL_Z - 0.08 + ZP) / 2))       # …on their uprights
            box(bm, (0.14, 0.07, 0.17), (AXF, s * (WELL_Y - 0.035), ZP + 0.075))                           # front knuckles
            box(bm, (STEP + 2.02, 0.07, 0.10), ((STEP - 2.02) / 2, s * 0.52, DECK - 0.08))                 # rear longitudinals
            box(bm, (0.20, 0.06, 0.12), (AXR + 0.03, s * (WELL_Y - 0.025), 0.34))                          # rear knuckles
            for ax in (AXF, AXR):                                                                          # stub axles
                cyl(bm, 0.032, 0.035, (ax, s * (WELL_Y + 0.0125), WR), "Y", 10)
        box(bm, (0.37, 0.365, 0.02), (ECU.x + 0.005, ECU.y + 0.0025, ECU.z - 0.01))                        # shelf for the engine ECU, off the bulkhead
        box(bm, (TRAY_X[1] - TRAY_X[0], 0.096, 0.02), ((TRAY_X[0] + TRAY_X[1]) / 2, BUS_Y, TRAY - 0.01))   # wiring tray, from that shelf forward
        for s in (1, -1):
            box(bm, (TRAY_X[1] - TRAY_X[0], 0.006, 0.012), ((TRAY_X[0] + TRAY_X[1]) / 2, BUS_Y + s * 0.045, TRAY + 0.006))
        box(bm, (0.03, 0.06, TRAY - 0.02 - ZP), (TRAY_X[1] - 0.02, BUS_Y, (TRAY - 0.02 + ZP) / 2))         # …on a post at its front end
        box(bm, (0.03, 0.09, ECU.z - RAIL_Z - 0.02), (1.44, -RAIL_Y, (ECU.z - 0.02 + RAIL_Z) / 2))         # …and its leg on the rail
        box(bm, (0.36, 0.25, 0.015), (BAT.x, BAT.y, BAT.z - 0.0075))                                       # battery tray
        for sx in (-1, 1):
            box(bm, (0.012, 0.25, 0.03), (BAT.x + sx * 0.174, BAT.y, BAT.z + 0.015))                       # …and its lips
        box(bm, (0.24, 0.20, 0.015), (ABS.x, ABS.y, ABS.z - 0.0075))                                       # bracket for the ABS unit
    add("floor", floor)

    zf, zs, zd = ZP + LIFT, TUN + LIFT, DECK + LIFT
    for s in (1, -1):
        for y in (0.27, 0.37, 0.47, 0.57, 0.67):                                                           # ribs pressed into the floor
            for x0, x1 in ((0.16, 0.92), (-0.30, 0.04), (-0.76, -0.42)):
                line("floor", "panel", [V((x0, s * y, zf)), V((x1, s * y, zf))])
        for x in (0.55, -0.59):                                                                            # drain plugs
            ring("floor", "panel", (x, s * 0.42, zf), 0.026, "Z", 10)
        for x0, x1 in ((HEEL + 0.02, SEAT_XS[1] - 0.045), (SEAT_XS[1] + 0.045, SEAT_XS[0] - 0.045), (SEAT_XS[0] + 0.045, 0.90)):
            line("floor", "rivet", [V((x0, s * 0.745, zf)), V((x1, s * 0.745, zf))])                       # spot welds along the sill…
        line("floor", "rivet", [V((HEEL + 0.03, s * (TB + 0.02), zf)), V((0.94, s * (TB + 0.02), zf))])    # …and along the tunnel
        line("floor", "rivet", [V((HEEL + 0.03, s * (TA + 0.0215), 0.2554)), V((0.98, s * (TA + 0.0215), 0.2554))])
        line("floor", "rivet", [V((-0.88, s * (SILL_Y - 0.06), SILL_Z + LIFT)), V((0.78, s * (SILL_Y - 0.06), SILL_Z + LIFT))])
        line("floor", "panel", [V((-0.89, s * (SILL_Y + LIFT), 0.245)), V((0.89, s * (SILL_Y + LIFT), 0.245))])     # sill pressing
        for x in (-0.72, 0.72):                                                                            # jacking points
            line("floor", "seam", rect((x, s * (SILL_Y + LIFT), 0.195), X_, Z_, 0.09, 0.035), closed=True)
        for y in (0.28, 0.42, 0.56):                                                                       # ribs across the seat pan…
            line("floor", "panel", [V((HEEL - 0.04, s * y, zs)), V((STEP + 0.05, s * y, zs))])
        for y in (0.40, 0.48, 0.56):                                                                       # …and along the boot floor
            line("floor", "panel", [V((STEP - 0.05, s * y, zd)), V((-1.93, s * y, zd))])
        line("floor", "rivet", [V((x, s * (y - 0.025), zd)) for x, y in ((STEP - 0.02, WELL_Y), (AXR - WELL - 0.025, WELL_Y),
                                                                          (AXR - WELL - 0.025, 0.80), (-1.87, 0.78), (-1.95, 0.70), (-1.975, 0.50), (-1.975, 0.0))])
        for kind, dx in (("rivet", -0.035), ("panel", 0.0), ("rivet", 0.035)):                             # hinge pillars: flanges
            line("floor", kind, [V((pillar_x(z) + dx, s * (PILLAR.y + 0.04 + LIFT), z)) for z in (0.24, 0.90)])
        for z in (0.40, 0.76):                                                                             # …and where the door hinges bolt on
            line("floor", "seam", rect((pillar_x(z), s * (PILLAR.y + 0.04 + LIFT), z), X_, Z_, 0.06, 0.09), closed=True)
        for y in (RAIL_Y - 0.03, RAIL_Y + 0.03):                                                           # front rails: weld flanges
            line("floor", "rivet", [V((1.10, s * y, RAIL_Z + LIFT)), V((1.96, s * y, RAIL_Z + LIFT))])
        for x in (1.18, 1.36, 1.86):                                                                       # …and holes in their webs
            line("floor", "panel", circ((x, s * (RAIL_Y - 0.045 - LIFT), RAIL_Z - 0.05), X_, Z_, 0.026, 8), closed=True)
            line("floor", "panel", circ((x, s * (RAIL_Y + 0.045 + LIFT), RAIL_Z - 0.05), X_, Z_, 0.026, 8), closed=True)
        for y, z0 in ((0.14, 0.36), (0.33, 0.24), (0.52, 0.24)):                                           # toe board: pressed ribs, both faces
            for front in (False, True):
                o = LIFT if front else -LIFT
                line("floor", "panel", [V((toe_x(z0, front) + o, s * y, z0)), V((toe_x(0.56, front) + o, s * y, 0.56))])
    for x in (1.20, 1.35, 1.50, 1.65, 1.80):                                                               # ribs across the plate under the engine bay
        line("floor", "panel", [V((x, -RAIL_Y + 0.07, zf)), V((x, RAIL_Y - 0.07, zf))])
    line("floor", "rivet", [V((1.93, -RAIL_Y + 0.07, zf)), V((1.93, RAIL_Y - 0.07, zf))])
    line("floor", "seam", circ((-1.60, 0, zd), X_, Y_, 0.33, 28), closed=True)                             # the lid over the spare wheel
    line("floor", "rivet", circ((-1.60, 0, zd), X_, Y_, 0.295, 28), closed=True)
    line("floor", "panel", circ((-1.60, 0, zd), X_, Y_, 0.05, 10), closed=True)
    line("floor", "rivet", [V((HEEL - 0.025, -0.72, zs)), V((HEEL - 0.025, 0.72, zs))])                    # heel board
    line("floor", "rivet", [V((STEP - 0.02, -0.56, zd)), V((STEP - 0.02, 0.56, zd))])
    for front in (False, True):                                                                            # toe board: its top flange
        o, od = (LIFT, DARK) if front else (-LIFT, -DARK)
        line("floor", "rivet", [V((toe_x(0.575, front) + o, -0.58, 0.575)), V((toe_x(0.575, front) + o, 0.58, 0.575))])
        gz = TUN + PAIR_Z                                                                                   # …and the hole the bus goes through
        dark("floor", [V((toe_x(gz + 0.032 * math.sin(D(45 * k)), front) + od, BUS_Y + 0.032 * math.cos(D(45 * k)), gz + 0.032 * math.sin(D(45 * k)))) for k in range(8)])
    line("floor", "rivet", [V((1.06, -0.86, 0.945 + LIFT)), V((1.06, 0.86, 0.945 + LIFT))])                # cowl bar
    line("floor", "panel", [V((1.03 - LIFT, -0.78, 0.9225)), V((1.03 - LIFT, 0.78, 0.9225))])
    xp = PANEL_X - 0.0175 - LIFT                                                                           # rear panel: weld flanges, pressings, lamp wiring holes
    for z in (DECK - 0.012, PANEL_Z - 0.02):
        line("floor", "rivet", [V((xp, -0.65, z)), V((xp, 0.65, z))])
    for s in (1, -1):
        line("floor", "panel", circ((xp, s * 0.57, 0.535), Y_, Z_, 0.028, 8), closed=True)
        line("floor", "seam", rect((xp, s * 0.36, 0.515), Y_, Z_, 0.14, 0.085), closed=True)               # where the bumper beam bolts on
        line("floor", "rivet", [V((xp, s * 0.31, 0.515)), V((xp, s * 0.41, 0.515))])
        for y in (0.08, 0.16, 0.24):
            line("floor", "panel", [V((xp, s * y, DECK + 0.01)), V((xp, s * y, PANEL_Z - 0.045))])
        line("floor", "rivet", [V((-1.25, s * (0.555 + LIFT), DECK - 0.08)), V((-1.66, s * (0.555 + LIFT), DECK - 0.08))])   # longitudinals under the boot floor
    line("floor", "panel", [V((-1.60 + (0.33 + LIFT) * math.cos(D(a)), (0.33 + LIFT) * math.sin(D(a)), DECK - 0.12)) for a in range(108, 253, 18)])   # the swage round the spare wheel well
    line("floor", "panel", rect((ECU.x + 0.005, ECU.y, ECU.z + LIFT), X_, Y_, 0.33, 0.32), closed=True)    # shelf: its turned-up edge
    line("floor", "rivet", [V((TRAY_X[0] + 0.02, BUS_Y, TRAY + LIFT)), V((TRAY_X[1] - 0.05, BUS_Y, TRAY + LIFT))])   # tray: slots for cable ties
    line("floor", "rivet", [V((1.12, ECU.y - 0.17, ECU.z + LIFT)), V((1.12, ECU.y + 0.17, ECU.z + LIFT))])           # shelf: its fixings to the bulkhead
    for x in (BAT.x - 0.09, BAT.x, BAT.x + 0.09):                                                          # battery tray: drain ribs
        line("floor", "panel", [V((x, BAT.y - 0.11, BAT.z + LIFT)), V((x, BAT.y + 0.11, BAT.z + LIFT))])
    d = det("floor")
    for s in (1, -1):
        for x in SEAT_XS:                                                                                  # seat mounting points, drilled and tapped
            for y in (SEAT_Y - 0.15, SEAT_Y + 0.15):
                cyl(d, 0.024, 0.014, (x, s * y, ZP + 0.057), "Z", 6)
                dark("floor", circ((x, s * y, ZP + 0.064 + DARK), X_, Y_, 0.01, 8))
        for x in (-1.30, -1.86):                                                                           # lashing eyes in the boot
            sweep(d, [V((x - 0.025, s * 0.52, DECK)), V((x - 0.025, s * 0.52, DECK + 0.02)), V((x + 0.025, s * 0.52, DECK + 0.02)), V((x + 0.025, s * 0.52, DECK))], 0.005, 4)
        cyl(d, 0.012, 0.02, (1.06, s * 0.36, 0.955), "Z", 6)                                               # wiper spindles on the cowl
    sweep(d, [V((PANEL_X - 0.01, -0.03, PANEL_Z)), V((PANEL_X - 0.01, -0.03, PANEL_Z + 0.022)), V((PANEL_X - 0.01, 0.03, PANEL_Z + 0.022)), V((PANEL_X - 0.01, 0.03, PANEL_Z))], 0.005, 4)   # striker for the tailgate latch
    box(d, (0.05, 0.08, 0.06), (1.09, DRV, 0.63))                                                          # bearing for the steering column, on the bulkhead

    # ================================================================ wheels
    # One closed solid each: the tyre, with a flat wheel face let into it. The five spokes are what is left
    # between dark windows. Brake disc, caliper and hub are behind it, towards the car.
    FACE = 0.076                                 # how far out from the middle of the wheel its face is
    TYRE = ((FACE, 0.192), (0.1025, 0.204), (0.099, 0.270), (0.078, 0.308), (0.050, 0.320),                # (offset along the axle, radius), outer face first
            (-0.050, 0.320), (-0.078, 0.308), (-0.099, 0.270), (-0.094, 0.200))
    NW = 22                                      # sides of a wheel
    PCD = 0.056                                  # radius of the circle the wheel nuts are on
    HUB = 0.086                                  # how far out from the middle of the wheel the nuts sit

    def wheel_at(name, ax, s):
        c = V((ax, s * TRK, WR))

        def on(r, a, t):                                                                                   # a point of the wheel: radius, angle, offset outwards
            return V((c.x + r * math.cos(a), c.y + s * t, c.z + r * math.sin(a)))

        def round_(r, t, n):
            return [on(r, 2 * math.pi * k / n, t) for k in range(n)]

        add(name, lambda bm: skin(bm, [round_(r, t, NW) for t, r in TYRE]), (0, s * 0.9, 0))
        d = det(name)
        skin(d, [round_(r, t, 12) for t, r in ((FACE, 0.082), (HUB, 0.074), (HUB, 0.030), (0.100, 0.026))])    # hub and its cap
        skin(d, [round_(0.150, t, 16) for t in (-0.108, -0.130)])                                          # brake disc
        skin(d, [round_(0.062, t, 10) for t in (-0.094, -0.1575)])                                         # hub, in to the stub axle
        placed(d, Matrix.Translation(on(0.135, D(140), -0.119)) @ Matrix.Rotation(D(-50), 4, "Y"),
               lambda b: box(b, (0.075, 0.062, 0.12)))                                                     # caliper
        sweep(d, [on(0.196, D(250), 0.084), on(0.196, D(250), 0.108)], 0.006, 6)                           # valve
        for k in range(5):                                                                                 # the windows between the spokes
            a0, a1 = D(90 + 72 * k + 13), D(90 + 72 * k + 59)
            dark(name, [on(0.100, a0 + (a1 - a0) * i / 3, FACE + DARK) for i in range(4)] + [on(0.176, a1 + (a0 - a1) * i / 5, FACE + DARK) for i in range(6)])
        line(name, "panel", round_(0.186, FACE + LIFT, NW), closed=True)                                   # rim well
        line(name, "panel", round_(0.245, 0.1002 + LIFT, NW), closed=True)                                 # sidewall
        for t in (-0.022, 0.022):                                                                          # tread grooves
            line(name, "panel", round_(0.320 + LIFT, t, NW), closed=True)
        line(name, "panel", round_(0.095, -0.130 - LIFT, 16), closed=True)                                 # disc: the edge of its bell…
        line(name, "rivet", round_(0.122, -0.130 - LIFT, 16), closed=True)                                 # …and its vent holes

    for name, ax, s in (("wheel_fl", AXF, 1), ("wheel_fr", AXF, -1), ("wheel_rl", AXR, 1), ("wheel_rr", AXR, -1)):
        wheel_at(name, ax, s)

    def wheel_nuts(bm):                                                                                    # five to a wheel, all twenty in one part
        for ax in (AXF, AXR):
            for s in (1, -1):
                for k in range(5):
                    a = D(90 + 72 * k)
                    hexhead(bm, V((ax + PCD * math.cos(a), s * (TRK + HUB), WR + PCD * math.sin(a))), (0, s, 0), 0.0125, 0.016)
    add("wheel_nuts", wheel_nuts, (0, -1.7, 0), spin=1.0, w=0.55)

    # ================================================================ battery
    # The 12 V battery on its tray: posts and clamps, the feed to the main fuse on the rail, the earth strap.
    def battery(bm):
        box(bm, (0.31, 0.19, 0.17), BAT + V((0, 0, 0.085)))                                                # case
        box(bm, (0.32, 0.20, 0.032), BAT + V((0, 0, 0.186)))                                               # lid
        box(bm, (0.11, 0.03, 0.035), BAT + V((0, -0.108, 0.0175)))                                         # hold-down clamp at its foot
        box(bm, (0.09, 0.06, 0.04), (1.13, 0.425, RAIL_Z + 0.02))                                          # main fuse, on the rail by the bulkhead
    add("battery", battery, (0, 0, 0.9))
    lid = BAT.z + 0.202
    pos, neg = BAT + V((-0.118, -0.058, 0.213)), BAT + V((0.118, -0.058, 0.213))
    d = det("battery")
    for p in (pos, neg):                                                                                   # posts and clamps, with their pinch bolts
        cyl(d, 0.016, 0.03, p + V((0, 0, 0.004)), "Z", 8)
        box(d, (0.056, 0.04, 0.014), p)
        hexhead(d, p + V((0, 0.02, 0)), Y_, 0.008, 0.012)
    sweep(d, fillet([pos + V((-0.028, 0, 0)), pos + V((-0.11, 0, 0)), V((pos.x - 0.11, pos.y, RAIL_Z + 0.06)),
                     V((1.26, 0.425, RAIL_Z + 0.022)), V((1.175, 0.425, RAIL_Z + 0.022))], 0.04, 2), 0.011, 8)   # feed to the main fuse
    sweep(d, fillet([neg + V((0.028, 0, 0)), neg + V((0.10, 0, 0)), V((neg.x + 0.10, 0.43, RAIL_Z + 0.05)), V((neg.x + 0.14, 0.44, RAIL_Z + 0.012))], 0.035, 2), 0.009, 8)   # earth strap
    cyl(d, 0.018, 0.006, (neg.x + 0.15, 0.44, RAIL_Z + 0.003), "Z", 10)                                    # its lug, bolted to the rail
    hexhead(d, V((neg.x + 0.15, 0.44, RAIL_Z + 0.006)), Z_, 0.009, 0.008)
    hexhead(d, BAT + V((0, -0.108, 0.035)), Z_, 0.009, 0.008)                                              # hold-down bolt
    sweep(d, [V((1.085, 0.425, RAIL_Z + 0.022)), V((toe_x(RAIL_Z + 0.022, True) - 0.004, 0.425, RAIL_Z + 0.022))], 0.016, 8)   # grommet into the cabin
    for i in range(6):                                                                                     # cell plugs
        ring("battery", "panel", (BAT.x - 0.10 + 0.04 * i, BAT.y + 0.04, lid + LIFT), 0.012, "Z", 8)
    line("battery", "panel", rect((BAT.x, BAT.y + 0.04, lid + LIFT), X_, Y_, 0.26, 0.05), closed=True)
    line("battery", "panel", rect((BAT.x, BAT.y - 0.058, lid + LIFT), X_, Y_, 0.13, 0.04), closed=True)    # carrying handle, folded flat
    for z in (0.055, 0.115):                                                                               # ribs round the case
        line("battery", "panel", rect((BAT.x, BAT.y, BAT.z + z), X_, Y_, 0.31 + 2 * LIFT, 0.19 + 2 * LIFT), closed=True)
    line("battery", "panel", rect((BAT.x, BAT.y - 0.095 - LIFT, BAT.z + 0.085), X_, Z_, 0.17, 0.045), closed=True)    # rating plate
    line("battery", "rivet", [V((BAT.x - 0.07, BAT.y - 0.095 - LIFT, BAT.z + 0.085)), V((BAT.x + 0.07, BAT.y - 0.095 - LIFT, BAT.z + 0.085))])
    line("battery", "panel", rect((1.13, 0.425, RAIL_Z + 0.04 + LIFT), X_, Y_, 0.07, 0.04), closed=True)   # lid of the main fuse
    line("battery", "rivet", [V((1.105, 0.425, RAIL_Z + 0.04 + LIFT)), V((1.155, 0.425, RAIL_Z + 0.04 + LIFT))])

    # ================================================================ ecu_engine
    # Engine control unit: a finned die-cast box on its shelf, two large connectors facing forward.
    ECU_SOCKETS = (ECU + V((0.185, 0.062, 0.036)), ECU + V((0.185, -0.062, 0.036)))                        # the inboard one takes the bus

    def ecu_engine(bm):
        box(bm, (0.30, 0.30, 0.012), ECU + V((0, 0, 0.006)))                                               # mounting flange
        box(bm, (0.30, 0.25, 0.05), ECU + V((0, 0, 0.037)))                                                # case
        for i in range(8):                                                                                 # fins
            box(bm, (0.27, 0.009, 0.02), ECU + V((-0.01, -0.105 + i * 0.03, 0.072)))
    add("ecu_engine", ecu_engine, (0.25, 0, 0.9))
    for o in ECU_SOCKETS:
        socket("ecu_engine", o, X_, 0.09, 0.026, rows=3, deep=0.035)
    d = det("ecu_engine")
    for sx in (-1, 1):
        for sy in (-1, 1):
            hexhead(d, ECU + V((sx * 0.13, sy * 0.137, 0.012)), Z_, 0.009, 0.007)                          # fixings
    cyl(d, 0.014, 0.012, ECU + V((-0.156, 0.05, 0.036)), "X", 8)                                           # breather
    for sy in (-1, 1):
        line("ecu_engine", "rivet", [ECU + V((-0.10, sy * 0.137, 0.012 + LIFT)), ECU + V((0.10, sy * 0.137, 0.012 + LIFT))])
        line("ecu_engine", "panel", [ECU + V((-0.15, sy * (0.125 + LIFT), 0.036)), ECU + V((0.15, sy * (0.125 + LIFT), 0.036))])   # joint of case and lid
    line("ecu_engine", "panel", [ECU + V((-0.15 - LIFT, -0.125, 0.036)), ECU + V((-0.15 - LIFT, 0.125, 0.036))])
    line("ecu_engine", "panel", rect(ECU + V((-0.15 - LIFT, -0.05, 0.036)), Y_, Z_, 0.09, 0.03), closed=True)       # rating plate

    # ================================================================ ecu_abs
    # ABS / ESP unit: valve block with the pump motor on its outboard side and brake pipes off its top;
    # its control unit, with the connector, is bolted to the inboard side.
    ABS_SOCKET = ABS + V((0, 0.14, 0.085))

    def ecu_abs(bm):
        box(bm, (0.17, 0.13, 0.14), ABS + V((0, 0, 0.08)))                                                 # valve block
        box(bm, (0.19, 0.055, 0.16), ABS + V((0, 0.0925, 0.085)))                                          # control unit
        skin(bm, [circ(ABS + V((0, y, 0.08)), X_, Z_, r, 16) for y, r in ((-0.065, 0.05), (-0.165, 0.05), (-0.165, 0.036), (-0.185, 0.036))])   # pump motor
        for sx in (-1, 1):
            box(bm, (0.04, 0.04, 0.014), ABS + V((sx * 0.06, 0, 0.005)))                                   # rubber mounts
        box(bm, (0.05, 0.085, 0.03), (1.49, -RAIL_Y, RAIL_Z + 0.015))                                      # pipe block on the rail, to the rear brakes
        box(bm, (0.14, 0.04, 0.03), (ABS.x, -0.70, ZP + 0.015))                                            # …and one on the floor, to the front brakes
    add("ecu_abs", ecu_abs, (0, -0.35, 0.95))
    socket("ecu_abs", ABS_SOCKET, Y_, 0.10, 0.03, rows=3)
    d = det("ecu_abs")
    top_ = ABS.z + 0.15
    for i, x in enumerate((-0.05, 0.0, 0.05)):
        for y in (-0.035, 0.03):                                                                           # pipe unions
            hexhead(d, V((ABS.x + x, ABS.y + y, top_)), Z_, 0.011, 0.014)
        back = V((ABS.x + x, ABS.y + 0.03, top_ + 0.014))                                                  # pipes to the block on the rail…
        yb = -RAIL_Y - 0.025 + 0.025 * i
        sweep(d, fillet([back, back + V((0, 0, 0.03 + 0.012 * i)), V((1.62 - 0.02 * i, yb, top_ + 0.044 + 0.012 * i)), V((1.56 - 0.02 * i, yb, RAIL_Z + 0.022)),
                         V((1.515, yb, RAIL_Z + 0.022))], 0.02, 1), 0.005, 4)
        out = V((ABS.x + x, ABS.y - 0.035, top_ + 0.014))                                                  # …and over the motor to the one on the floor
        sweep(d, fillet([out, out + V((0, 0, 0.03 + 0.012 * i)), V((ABS.x + x, -0.70 - 0.012 * i + 0.012, top_ + 0.044 + 0.012 * i)),
                         V((ABS.x + x, -0.70 - 0.012 * i + 0.012, ZP + 0.03))], 0.02, 1), 0.005, 4)
    for sx in (-1, 1):
        hexhead(d, ABS + V((sx * 0.06, 0.0, 0.012)), -Z_, 0.009, 0.022)
    line("ecu_abs", "panel", rect(ABS + V((0, 0.12 + LIFT, 0.045)), X_, Z_, 0.12, 0.03), closed=True)      # label
    line("ecu_abs", "rivet", rect(ABS + V((0, 0.12 + LIFT, 0.085)), X_, Z_, 0.17, 0.14), closed=True)      # control unit screws
    line("ecu_abs", "panel", circ(ABS + V((0, -0.185 - LIFT, 0.08)), X_, Z_, 0.024, 10), closed=True)      # motor end cap
    line("ecu_abs", "rivet", circ(ABS + V((0, -0.165 - LIFT, 0.08)), X_, Z_, 0.043, 12), closed=True)
    for sx in (-1, 1):                                                                                     # plugs of the valve bores
        line("ecu_abs", "panel", circ(ABS + V((sx * (0.085 + LIFT), -0.02, 0.05)), Y_, Z_, 0.014, 8), closed=True)
        line("ecu_abs", "panel", circ(ABS + V((sx * (0.085 + LIFT), -0.02, 0.105)), Y_, Z_, 0.014, 8), closed=True)

    # ================================================================ dashboard
    # The dash: a cross-car beam bolted between the hinge pillars, one pressing for brow and face carried on
    # it by brackets, the instrument hood on the driver's side and the centre stack down to the tunnel. Its
    # top is left open back to the screen, so what is behind it shows.
    DASH = [(.745, .978), (.68, .985), (.595, .955), (.575, .73), (.615, .725), (.64, .92), (.70, .95), (.745, .951)]   # section: brow and face (the top is left open)
    DASH_HW = 0.785
    STACK = [(.50, TUN), (.50, .42), (.568, .74), (.70, .74), (.70, TUN)]                                  # section of the centre stack
    HOOD = [(.535, 1.097), (.535, 1.112), (.73, 1.057), (.73, 1.042)]                                      # section of the hood's top
    CHEEK = [(.60, .957), (.55, 1.0), (.55, 1.098), (.72, 1.05), (.72, .975), (.68, .986)]                 # …and of its cheeks
    face_n = V((-(DASH[2][1] - DASH[3][1]), 0, DASH[2][0] - DASH[3][0])).normalized()                      # out of the dash face
    stack_n = V((-(STACK[2][1] - STACK[1][1]), 0, STACK[2][0] - STACK[1][0])).normalized()                 # out of the face of the centre stack

    def dash_face(y, f, lift=LIFT):
        """A point on the face of the dash: f = 0 at its lower edge, 1 at the brow."""
        return V((DASH[3][0] + (DASH[2][0] - DASH[3][0]) * f, y, DASH[3][1] + (DASH[2][1] - DASH[3][1]) * f)) + face_n * lift

    def dash_top(x, y, lift=LIFT):
        """A point on the top pad."""
        return V((x, y, DASH[1][1] + (DASH[0][1] - DASH[1][1]) * (x - DASH[1][0]) / (DASH[0][0] - DASH[1][0]) + lift))

    def dashboard(bm):
        prism(bm, DASH, 2 * DASH_HW, "XZ", 0.0)
        cyl(bm, 0.03, 1.60, BEAM, "Y", 16)                                                                 # cross-car beam
        for s in (1, -1):
            box(bm, (0.13, 0.012, 0.11), (BEAM.x + 0.035, s * 0.794, BEAM.z))                              # its end plates
            prism(bm, CHEEK, 0.018, "XZ", DRV + s * 0.221)
        prism(bm, HOOD, 0.46, "XZ", DRV)
        prism(bm, STACK, 2 * CON_HW, "XZ", 0.0)
    add("dashboard", dashboard, (-0.5, 0, 1.0))
    d = det("dashboard")
    for y, f, w in ((-0.655, 0.70, 0.15), (0.655, 0.70, 0.15), (-0.095, 0.56, 0.13), (0.095, 0.56, 0.13)):     # air vents
        M = facing(dash_face(y, f, 0), face_n)
        placed(d, M, lambda b: box(b, (w + 0.018, 0.068, 0.012), (0, 0, 0.001)))
        dark("dashboard", [M @ p for p in rect((0, 0, 0.007 + DARK), X_, Y_, w, 0.05)])
        for k in (-1, 0, 1):
            line("dashboard", "panel", [M @ V((-w / 2, k * 0.014, 0.007 + LIFT)), M @ V((w / 2, k * 0.014, 0.007 + LIFT))])
        line("dashboard", "seam", [M @ V((0, -0.025, 0.007 + LIFT)), M @ V((0, 0.025, 0.007 + LIFT))])
    line("dashboard", "panel", [dash_face(-0.72, 0.08), dash_face(-0.26, 0.08), dash_face(-0.26, 0.50), dash_face(-0.72, 0.50)], closed=True)   # glovebox
    placed(d, facing(dash_face(-0.49, 0.43, 0), face_n), lambda b: box(b, (0.07, 0.018, 0.01), (0, 0, 0.003)))                # its latch
    line("dashboard", "panel", [dash_top(x, y) for x, y in ((0.685, -0.64), (0.732, -0.64), (0.732, -0.26), (0.685, -0.26))], closed=True)        # passenger airbag
    for y in (-0.70, -0.52, -0.17, 0.11, 0.69):                                                            # brackets carrying the pressing on the beam
        bar(d, [V((BEAM.x - 0.022, y, BEAM.z + 0.016)), V((0.775, y, 0.925)), V((0.74, y, 0.947))], 0.03, 0.008)
    for s in (1, -1):
        hexhead(d, V((BEAM.x + 0.07, s * 0.788, BEAM.z + 0.03)), (0, -s, 0), 0.01, 0.008)                  # bolts into the hinge pillars
        hexhead(d, V((BEAM.x + 0.07, s * 0.788, BEAM.z - 0.03)), (0, -s, 0), 0.01, 0.008)
        line("dashboard", "rivet", [V((BEAM.x - 0.03 - LIFT, s * 0.10, BEAM.z)), V((BEAM.x - 0.03 - LIFT, s * 0.74, BEAM.z))])   # weld seam along the beam
    dark("dashboard", circ(dash_face(DRV, 0.50, DARK), Y_, V((face_n.z, 0, -face_n.x)), 0.05, 10))       # where the steering column comes through
    line("dashboard", "panel", circ(dash_face(DRV, 0.50), Y_, V((face_n.z, 0, -face_n.x)), 0.062, 12), closed=True)
    placed(d, facing(dash_face(0.70, 0.36, 0), face_n), lambda b: cyl(b, 0.022, 0.02, (0, 0, 0.01), "Z", 8))     # light switch
    placed(d, facing(dash_face(0.17, 0.42, 0), face_n), lambda b: cyl(b, 0.016, 0.012, (0, 0, 0.006), "Z", 8))   # starter button
    MST = facing(V(((STACK[1][0] + STACK[2][0]) / 2, 0, (STACK[1][1] + STACK[2][1]) / 2)), stack_n)        # the face of the centre stack
    for x in (-0.048, 0.0, 0.048):                                                                         # heater controls
        placed(d, MST, lambda b: cyl(b, 0.019, 0.02, (x, 0.085, 0.01), "Z", 8))
        line("dashboard", "panel", [MST @ V((x, 0.085, 0.02 + LIFT)), MST @ V((x, 0.103, 0.02 + LIFT))])
    for i in range(4):                                                                                     # a row of switches
        placed(d, MST, lambda b: box(b, (0.026, 0.016, 0.008), (-0.051 + 0.034 * i, 0.025, 0.004)))
    line("dashboard", "panel", [MST @ p for p in rect((0, 0.062, LIFT), X_, Y_, 0.146, 0.115)], closed=True)
    dark("dashboard", [MST @ p for p in rect((0, -0.06, DARK), X_, Y_, 0.12, 0.05)])                     # cubby
    line("dashboard", "panel", [MST @ p for p in rect((0, -0.06, LIFT), X_, Y_, 0.135, 0.065)], closed=True)
    for z in (0.36, 0.40):                                                                                 # fixings to the tunnel
        for s in (1, -1):
            line("dashboard", "rivet", [V((0.52, s * (CON_HW + LIFT), z)), V((0.68, s * (CON_HW + LIFT), z))])
    line("dashboard", "rivet", [dash_top(0.735, -0.76), dash_top(0.735, DRV - 0.26)])                      # the stitching along the brow
    line("dashboard", "rivet", [dash_top(0.735, DRV + 0.26), dash_top(0.735, 0.76)])

    # ================================================================ cluster
    # Instrument cluster: sits on the dash under the hood, tilted up at the driver; two dials, a small
    # display between them, the connector at the back.
    CL_TILT = D(15)
    cl_n = V((-math.cos(CL_TILT), 0, math.sin(CL_TILT)))                                                   # out of its face, at the driver
    MC = frame((0.62, DRV, 1.022), -Y_, (math.sin(CL_TILT), 0, math.cos(CL_TILT)), cl_n)
    CL_SOCKET = MC @ V((0, 0.014, -0.096))

    def cluster(bm):
        def shape(b):
            box(b, (0.36, 0.10, 0.016), (0, 0, -0.008))                                                    # bezel
            box(b, (0.34, 0.085, 0.06), (0, 0, -0.046))                                                    # case
            for sx in (-1, 1):
                box(b, (0.03, 0.03, 0.008), (sx * 0.183, -0.02, -0.05))                                    # mounting ears
        placed(bm, MC, shape)
    add("cluster", cluster, (-0.75, 0, 0.45))
    socket("cluster", CL_SOCKET, -cl_n, 0.09, 0.03, up=(0, 0, 1))
    cf = lambda x, y: MC @ V((x, y, LIFT))
    line("cluster", "seam", [cf(x, y) for x, y in ((-0.17, -0.04), (0.17, -0.04), (0.17, 0.04), (-0.17, 0.04))], closed=True)
    for sx, a in ((-1, 140), (1, 55)):
        c = V((sx * 0.095, 0, LIFT))
        line("cluster", "seam", [MC @ p for p in circ(c, X_, Y_, 0.036, 16)], closed=True)                 # dial
        line("cluster", "rivet", [MC @ p for p in circ(c, X_, Y_, 0.028, 12, D(-45), D(225))])             # its scale
        line("cluster", "seam", [MC @ c, MC @ (c + V((0.03 * math.cos(D(a)), 0.03 * math.sin(D(a)), 0)))]) # its needle
        line("cluster", "panel", [MC @ p for p in circ(c, X_, Y_, 0.006, 6)], closed=True)
        line("cluster", "panel", [MC @ p for p in circ(V((sx * 0.15, -0.022, LIFT)), X_, Y_, 0.012, 8, D(20), D(160))])   # small gauge
    line("cluster", "panel", [cf(x, y) for x, y in ((-0.032, -0.03), (0.032, -0.03), (0.032, 0.03), (-0.032, 0.03))], closed=True)   # display
    line("cluster", "rivet", [cf(-0.022, 0.012), cf(0.022, 0.012)])
    line("cluster", "rivet", [cf(-0.022, -0.012), cf(0.022, -0.012)])

    # ================================================================ steering
    # Steering wheel and column: rim, three spokes and the pad on a column that runs down through the dash to
    # a joint at the bulkhead; shroud with the two stalks; a bracket up to the cross-car beam.
    ST_TILT = D(25)
    st_n = V((-math.cos(ST_TILT), 0, math.sin(ST_TILT)))                                                   # out of the wheel, at the driver
    MS = frame((0.40, DRV, 0.93), -Y_, (math.sin(ST_TILT), 0, math.cos(ST_TILT)), st_n)
    RIM = 0.185

    def steering(bm):
        def shape(b):
            cyl(b, 0.022, 0.62, (0, 0, -0.35), "Z", 16)                                                    # column
            cyl(b, 0.05, 0.05, (0, 0, -0.037), "Z", 16)                                                    # hub
            box(b, (0.12, 0.09, 0.03), (0, -0.005, -0.003))                                                # pad
            for sx in (-1, 1):
                box(b, (RIM - 0.05, 0.032, 0.012), (sx * (0.06 + (RIM - 0.06) / 2), 0.0, -0.01))           # spokes
            box(b, (0.03, RIM - 0.045, 0.012), (0, -(0.05 + (RIM - 0.05) / 2), -0.01))
            box(b, (0.095, 0.09, 0.13), (0, -0.002, -0.13))                                                # shroud
        placed(bm, MS, shape)
        zc = MS @ V((0, 0, -(BEAM.x - 0.40) / math.cos(ST_TILT)))                                          # where the column passes under the beam
        box(bm, (0.05, 0.11, BEAM.z - zc.z), (BEAM.x, DRV, (BEAM.z + zc.z) / 2))                           # bracket up to the beam
    add("steering", steering, tuple(st_n * 1.15))
    d = det("steering")
    placed(d, MS, lambda b: torus(b, RIM, 0.015, 20, 8))                                                   # rim
    for sx in (-1, 1):
        placed(d, MS, lambda b: box(b, (0.13, 0.014, 0.022), (sx * 0.108, 0.022, -0.09)))                  # stalks
        placed(d, MS, lambda b: box(b, (0.03, 0.02, 0.026), (sx * 0.168, 0.022, -0.09)))
    placed(d, MS, lambda b: cyl(b, 0.028, 0.08, (0, 0, -0.695), "Z", 10))                                  # joint at the bulkhead
    placed(d, MS, lambda b: box(b, (0.065, 0.02, 0.04), (0, 0, -0.66)))
    sf = lambda x, y: MS @ V((x, y, 0.012 + LIFT))
    line("steering", "panel", [sf(x, y) for x, y in ((-0.045, -0.035), (0.045, -0.035), (0.045, 0.025), (-0.045, 0.025))], closed=True)   # airbag cover
    for sx in (-1, 1):
        line("steering", "rivet", [MS @ V((sx * 0.08, 0.0, -0.004 + LIFT)), MS @ V((sx * 0.15, 0.0, -0.004 + LIFT))])                     # buttons on the spokes
    for z in (-0.10, -0.16):
        line("steering", "panel", [MS @ V((-0.0475 - LIFT, -0.045, z)), MS @ V((-0.0475 - LIFT, 0.04, z))])

    # ================================================================ ecu_body
    # Body control module with the fuse box: on edge at the end of the dash, fuses and relays facing the
    # passenger's door, connectors on its inboard side. Hung from the beam and bracketed to the hinge pillar.
    BCM_SOCKET = V((TEES["ecu_body"], BCM.y + 0.06, BCM.z - 0.06))

    def ecu_body(bm):
        box(bm, (0.30, 0.08, 0.24), BCM)                                                                   # case
        box(bm, (0.31, 0.012, 0.25), BCM + V((0, -0.046, 0)))                                              # fuse plate
        for i in range(4):
            box(bm, (0.046, 0.034, 0.05), BCM + V((-0.105 + 0.07 * i, -0.069, -0.078)))                    # relays
        for i in range(8):
            box(bm, (0.02, 0.014, 0.03), BCM + V((-0.119 + 0.034 * i, -0.059, 0.085)))                     # large fuses
        for z in (0.035, -0.005):
            box(bm, (0.26, 0.012, 0.022), BCM + V((0, -0.058, z)))                                         # two rows of small fuses
        box(bm, (0.015, 0.18, 0.07), (BCM.x + 0.1425, BCM.y - 0.05, BCM.z + 0.04))                         # bracket to the hinge pillar
        box(bm, (0.03, 0.012, BEAM.z - 0.02 - BCM.z - 0.12), (BEAM.x, BCM.y, (BEAM.z - 0.02 + BCM.z + 0.12) / 2))   # hanger from the beam
    add("ecu_body", ecu_body, (-0.25, -1.0, 0))
    socket("ecu_body", BCM_SOCKET, Y_, 0.05, 0.026)
    socket("ecu_body", BCM + V((-0.06, 0.06, 0.05)), Y_, 0.13, 0.04, rows=3)
    socket("ecu_body", BCM + V((-0.085, 0.06, -0.06)), Y_, 0.08, 0.03)
    fy = BCM.y - 0.064 - LIFT
    for z in (0.035, -0.005):                                                                              # the small fuses, one by one
        for i in range(13):
            line("ecu_body", "panel", [V((BCM.x - 0.12 + 0.02 * i, fy, BCM.z + z - 0.011)), V((BCM.x - 0.12 + 0.02 * i, fy, BCM.z + z + 0.011))])
    for i in range(4):
        line("ecu_body", "panel", rect(BCM + V((-0.105 + 0.07 * i, -0.086 - LIFT, -0.078)), X_, Z_, 0.03, 0.034), closed=True)
    fp = BCM.y - 0.052 - LIFT
    line("ecu_body", "rivet", [V((BCM.x - 0.14, fp, BCM.z - 0.112)), V((BCM.x + 0.14, fp, BCM.z - 0.112))])  # spare fuses
    line("ecu_body", "rivet", [V((BCM.x - 0.15, fp, BCM.z + 0.115)), V((BCM.x + 0.15, fp, BCM.z + 0.115))])
    line("ecu_body", "panel", rect(BCM + V((0.085, 0.04 + LIFT, 0.05)), X_, Z_, 0.10, 0.08), closed=True)     # label, inboard
    line("ecu_body", "rivet", [V((BCM.x + 0.135 - LIFT, BCM.y - 0.125, BCM.z + z)) for z in (0.015, 0.065)])

    # ================================================================ gateway
    # Gateway: joins the car's buses, and carries the diagnostic socket on a plate at its back edge, under
    # the dash by the driver's knees. Hung from the beam.
    GW_SOCKET = V((TEES["gateway"], GW.y - 0.14, GW.z))
    OBD = V((GW.x - 0.106, GW.y, GW.z - 0.035))                                                            # middle of the diagnostic socket's plate
    OBD_SHAPE = ((-0.060, 0.022), (0.060, 0.022), (0.060, 0.004), (0.050, -0.022), (-0.050, -0.022), (-0.060, 0.004))   # 16-pin D shape

    def obd(x, f=1.0):
        return [V((x, OBD.y - y * f, OBD.z + z * f)) for y, z in OBD_SHAPE]

    def gateway(bm):
        box(bm, (0.20, 0.24, 0.065), GW)                                                                   # case
        box(bm, (0.012, 0.17, 0.085), OBD)                                                                 # plate for the diagnostic socket
        skin(bm, [obd(OBD.x - 0.006), obd(OBD.x - 0.034), obd(OBD.x - 0.034, 0.84), obd(OBD.x - 0.006, 0.84)], loop=True)   # its shroud
        box(bm, (0.03, 0.03, BEAM.z - 0.02 - GW.z - 0.0325), (BEAM.x - 0.015, GW.y + 0.10, (BEAM.z - 0.02 + GW.z + 0.0325) / 2))   # hanger from the beam
    add("gateway", gateway, (-0.25, 1.0, -0.1))
    socket("gateway", GW_SOCKET, -Y_, 0.05, 0.026)
    socket("gateway", GW + V((0.12, 0.02, 0)), X_, 0.13, 0.03, rows=2)
    dark("gateway", obd(OBD.x - 0.012, 0.84))
    for z in (0.009, -0.009):                                                                              # two rows of eight pins
        w = 0.042 if z > 0 else 0.036
        line("gateway", "rivet", [V((OBD.x - 0.0135, OBD.y - w, OBD.z + z)), V((OBD.x - 0.0135, OBD.y + w, OBD.z + z))])
    d = det("gateway")
    box(d, (0.02, 0.09, 0.006), (OBD.x - 0.022, OBD.y, OBD.z))                                             # the tongue between them
    for s in (1, -1):
        hexhead(d, V((OBD.x - 0.006, OBD.y + s * 0.074, OBD.z + 0.02)), -X_, 0.007, 0.005)
        for sx in (1, -1):
            hexhead(d, GW + V((sx * 0.085, s * 0.105, 0.0325)), Z_, 0.008, 0.005)
    line("gateway", "panel", rect(GW + V((-0.01, 0, 0.0325 + LIFT)), X_, Y_, 0.12, 0.15), closed=True)     # label
    line("gateway", "rivet", [GW + V((-0.06, -0.06, 0.0325 + LIFT)), GW + V((0.04, -0.06, 0.0325 + LIFT))])
    for y in (-0.08, -0.04, 0.0, 0.04, 0.08):                                                              # ribs underneath
        line("gateway", "panel", [GW + V((-0.08, y, -0.0325 - LIFT)), GW + V((0.08, y, -0.0325 - LIFT))])

    # ================================================================ gear_selector
    # Centre console with the gear lever, where "reverse" comes from: lever in its gaiter, the shift
    # pattern beside it, cup holders and the handbrake.
    CONSOLE = [(0.44, TUN), (0.44, 0.40), (0.37, LEVER.z), (-0.28, LEVER.z), (-0.28, TUN)]
    GEAR_SOCKET = V((LEVER.x, -CON_HW - 0.02, 0.415))

    def gear_selector(bm):
        prism(bm, CONSOLE, 2 * CON_HW, "XZ", 0.0)
        cyl(bm, 0.052, 0.012, LEVER + V((0, 0, 0.006)), "Z", 16)                                           # collar
        cyl(bm, 0.042, 0.07, LEVER + V((0, 0, 0.047)), "Z", 12, r2=0.014)                                  # gaiter
    add("gear_selector", gear_selector, (0, 0, 0.7))
    socket("gear_selector", GEAR_SOCKET, -Y_, 0.05, 0.026)
    d = det("gear_selector")
    tip = LEVER + V((-0.014, 0, 0.17))
    sweep(d, [LEVER + V((0, 0, 0.075)), tip], 0.008, 8)                                                    # lever
    skin(d, [circ(tip + V((0, 0, h)), X_, Y_, r, 10) for h, r in ((-0.012, 0.012), (0.0, 0.024), (0.022, 0.027), (0.04, 0.019))])   # knob
    ct = LEVER.z + LIFT
    for y in (-0.024, 0.0, 0.024):                                                                         # the shift pattern, reverse out on its own
        line("gear_selector", "seam", [V((0.29, y, ct)), V((0.345, y, ct))])
    line("gear_selector", "seam", [V((0.3175, -0.024, ct)), V((0.3175, 0.046, ct)), V((0.29, 0.046, ct))])
    for i in range(3):                                                                                     # mode buttons
        box(d, (0.03, 0.034, 0.006), (0.105, -0.04 + 0.04 * i, LEVER.z + 0.003))
    for x in (0.045, -0.045):                                                                              # cup holders
        dark("gear_selector", circ((x, 0, LEVER.z + DARK), X_, Y_, 0.036, 12))
        ring("gear_selector", "seam", (x, 0, ct), 0.041, "Z", 12)
    dark("gear_selector", rect((-0.20, 0, LEVER.z + DARK), X_, Y_, 0.13, 0.036))                         # handbrake, in its slot
    bar(d, [V((-0.265, 0, LEVER.z - 0.005)), V((-0.215, 0, LEVER.z + 0.022)), V((-0.18, 0, LEVER.z + 0.036))], 0.022, 0.016)
    sweep(d, [V((-0.185, 0, LEVER.z + 0.034)), V((-0.10, 0, LEVER.z + 0.062))], 0.017, 8)
    for s in (1, -1):
        line("gear_selector", "panel", [V((0.43, s * (CON_HW + LIFT), 0.395)), V((-0.27, s * (CON_HW + LIFT), 0.395))])
        line("gear_selector", "rivet", [V((0.40, s * (CON_HW + LIFT), TUN + 0.02)), V((-0.25, s * (CON_HW + LIFT), TUN + 0.02))])
    line("gear_selector", "panel", rect((0.20, 0, ct), X_, Y_, 0.13, 0.125), closed=True)                  # trim round the lever

    # ================================================================ seats
    # Front seats: cushion, backrest and headrest with cut edges, on runners bolted to the cross-members.
    RECLINE = D(20)
    seat_t = V((-math.sin(RECLINE), 0, math.cos(RECLINE)))                                                 # up the backrest
    seat_f = V((math.cos(RECLINE), 0, math.sin(RECLINE)))                                                  # out of its front

    def seat(name, s):
        yc = s * SEAT_Y
        hip = V((-0.335, yc, 0.47))

        def shape(bm):
            skin(bm, [bolstered((x, yc, z), Y_, Z_, hw, hh, ch, bol) for x, z, hw, hh, ch, bol in
                      ((0.17, 0.452, 0.21, 0.035, 0.02, 0.012), (0.12, 0.450, 0.235, 0.055, 0.025, 0.03), (-0.22, 0.432, 0.24, 0.055, 0.025, 0.03),
                       (-0.37, 0.428, 0.235, 0.045, 0.02, 0.02))])                                           # cushion, bolstered along its edges
            skin(bm, [bolstered(hip + seat_t * a, Y_, seat_f, hw, hh, 0.022, bol) for a, hw, hh, bol in
                      ((0.0, 0.235, 0.05, 0.03), (0.20, 0.25, 0.055, 0.042), (0.45, 0.24, 0.05, 0.036), (0.60, 0.20, 0.038, 0.014), (0.64, 0.17, 0.03, 0.006))])   # backrest
            skin(bm, [slab(hip + seat_t * a + seat_f * 0.02, Y_, seat_f, hw, hh, 0.018) for a, hw, hh in
                      ((0.71, 0.09, 0.028), (0.745, 0.112, 0.042), (0.84, 0.112, 0.042), (0.875, 0.09, 0.028))])   # headrest
            for sy in (-1, 1):
                box(bm, (0.50, 0.03, 0.02), (-0.13, yc + sy * 0.15, ZP + 0.074))                           # runners
                for x in (0.07, -0.32):
                    box(bm, (0.04, 0.03, 0.115), (x, yc + sy * 0.15, ZP + 0.1415))                         # risers
            box(bm, (0.42, 0.014, 0.07), (-0.12, yc + s * 0.247, 0.375))                                   # side trim
        add(name, shape, (0, s * 1.3, 0.25))
        d = det(name)
        for sy in (-1, 1):
            sweep(d, [hip + seat_t * 0.62 + Y_ * (sy * 0.06), hip + seat_t * 0.72 + Y_ * (sy * 0.06) + seat_f * 0.02], 0.006, 6)   # headrest posts
            line(name, "rivet", [V((-0.29, yc + sy * 0.15, ZP + 0.084 + LIFT)), V((0.04, yc + sy * 0.15, ZP + 0.084 + LIFT))])   # runner: its teeth
        cyl(d, 0.036, 0.016, (-0.33, yc + s * 0.257, 0.455), "Y", 10)                                      # recliner
        box(d, (0.10, 0.012, 0.02), (0.0, yc + s * 0.258, 0.385))                                          # height lever
        for sy in (-1, 1):                                                                                 # seams
            line(name, "panel", [V((0.115, yc + sy * 0.075, 0.5065)), V((-0.215, yc + sy * 0.075, 0.4885))])
            line(name, "panel", [hip + seat_t * a + seat_f * (hh + LIFT) + Y_ * (sy * 0.075) for a, hh in ((0.03, 0.0507), (0.20, 0.055), (0.45, 0.05), (0.57, 0.04))])
        line(name, "panel", [V((-0.05, yc - 0.14, 0.4975)), V((-0.05, yc + 0.14, 0.4975))])
        line(name, "panel", [hip + seat_t * 0.32 + seat_f * (0.0527 + LIFT) + Y_ * sy for sy in (-0.15, 0.15)])
        line(name, "rivet", [V((0.10, yc + s * (0.254 + LIFT), 0.375)), V((-0.30, yc + s * (0.254 + LIFT), 0.375))])

    seat("seat_l", 1)
    seat("seat_r", -1)

    # ================================================================ harness
    # The CAN bus, the point of the model: a twisted pair along the wiring tray in the engine bay, down the
    # bulkhead and through it, along the shoulder of the tunnel and up onto the boot floor, with a T-piece
    # wherever a unit's stub leaves it. Each stub is a sheathed pair that ends in a plug.
    def ground(x):
        """The height of what the backbone lies on at station x."""
        return TRAY if x > 1.2 else TUN if x > STEP else DECK

    gz = TUN + PAIR_Z                                                                                      # the height at which it goes through the bulkhead
    spine = fillet([V((ENDS[0], BUS_Y, TRAY + PAIR_Z)), V((TRAY_X[0] - 0.03, BUS_Y, TRAY + PAIR_Z)), V((toe_x(0.44, True) + 0.022, BUS_Y, 0.44)),
                    V((toe_x(gz, True) + 0.012, BUS_Y, gz)), V((STEP_FACE + PAIR_Z, BUS_Y, gz)), V((STEP_FACE + PAIR_Z, BUS_Y, DECK + PAIR_Z)),
                    V((ENDS[1], BUS_Y, DECK + PAIR_Z))], 0.05, 4)
    CSI = SBC0 + V((-45 * K, -11.5 * K, BT + 5.5 * K))                                                     # the top of the computer's camera connector
    TERMINAL = SBC0 + V((-0.5 * K, -36 * K, HAT_Z + BT + 3.5 * K))                                         # the mouth of the CAN board's screw terminal
    stubs = []                                                                                             # the path of each stub, T-piece to plug

    def harness(bm):
        for name, x in TEES.items():                                                                       # T-pieces
            box(bm, (0.07, 0.07, 0.048), (x, BUS_Y, ground(x) + 0.024))
        for x in ENDS:                                                                                     # end blocks, which take the terminators
            box(bm, (0.10, 0.07, 0.05), (x, BUS_Y, ground(x) + 0.025))
        for x in (1.36, 0.55, 0.08, -0.22, -0.52, -0.95, -1.58):                                           # clips holding the backbone down
            box(bm, (0.018, 0.064, 0.05), (x, BUS_Y, ground(x) + 0.025))
        zt, zd, zy = TUN + 0.024, ZP + 0.024, TRAY + 0.026
        a = plug(bm, ABS_SOCKET, Y_, 0.10, 0.03)
        stubs.append([V((TEES["ecu_abs"], BUS_Y - 0.035, zy)), V((a.x, -0.212, zy)), V((a.x, -0.212, a.z)), a])
        a = plug(bm, ECU_SOCKETS[0], X_, 0.09, 0.026)
        stubs.append([V((TEES["ecu_engine"], BUS_Y - 0.035, zy)), V((TEES["ecu_engine"], a.y, a.z)), a])
        a = plug(bm, BCM_SOCKET, Y_, 0.05, 0.026)
        stubs.append([V((a.x, BUS_Y - 0.035, zt)), V((a.x, -TB - 0.025, zd - 0.009)), V((a.x, -0.47, zd - 0.009)), V((a.x, -0.47, a.z)), a])
        a = plug(bm, CL_SOCKET, -cl_n, 0.09, 0.03)
        x = TEES["cluster"]
        stubs.append([V((x, BUS_Y, TUN + 0.048)), V((x, BUS_Y, 0.84)), V((x, DRV, 0.84)), V((x, DRV, 0.93)), a - cl_n * 0.045, a])
        a = plug(bm, GW_SOCKET, -Y_, 0.05, 0.026)
        stubs.append([V((a.x, BUS_Y + 0.035, zt)), V((a.x, TA + 0.005, zt)), V((a.x, TB + 0.025, zd - 0.009)), V((a.x, 0.36, zd - 0.009)), V((a.x, 0.36, a.z)), a])
        a = plug(bm, GEAR_SOCKET, -Y_, 0.05, 0.026)
        x = TEES["gear_selector"]
        stubs.append([V((x, BUS_Y, TUN + 0.048)), V((x, -0.19, a.z)), V((a.x, -0.205, a.z)), a])
        x = TEES["sbc"]                                                                                    # the stub to the computer ends in a connector
        box(bm, (0.045, 0.04, 0.026), (x - 0.0525, TERMINAL.y, TERMINAL.z))                                # and two bare wires for the screw terminal
        stubs.append([V((x, BUS_Y + 0.035, DECK + 0.024)), V((x, TERMINAL.y - 0.09, DECK + 0.024)), V((x, TERMINAL.y, TERMINAL.z)), V((x - 0.03, TERMINAL.y, TERMINAL.z))])
    add("harness", harness, (0, 0, 0.95))
    d = det("harness")
    twisted(d, spine, PAIR_R, PITCH)
    for path in stubs:
        sweep(d, fillet(path, 0.035, 1), STUB_R, 8)
    for dy in (-2.5 * K, 2.5 * K):                                                                         # CAN high and CAN low
        sweep(d, [V((TEES["sbc"] - 0.075, TERMINAL.y + dy, TERMINAL.z)), V((TERMINAL.x - 0.004, TERMINAL.y + dy, TERMINAL.z))], 0.0045, 6)
    sweep(d, [V((toe_x(gz) - 0.012, BUS_Y, gz)), V((toe_x(gz, True) + 0.012, BUS_Y, gz))], 0.036, 8)       # grommet through the bulkhead
    for x in ENDS:                                                                                         # the sockets for the terminators
        dark("harness", rect((x, BUS_Y, ground(x) + 0.05 + DARK), X_, Y_, 0.066, 0.03))
        line("harness", "rivet", [V((x - 0.02, BUS_Y, ground(x) + 0.05 + LIFT)), V((x + 0.02, BUS_Y, ground(x) + 0.05 + LIFT))])
    for name, x in TEES.items():                                                                           # the T-pieces: lid and its screws
        z = ground(x) + 0.048 + LIFT
        line("harness", "panel", rect((x, BUS_Y, z), X_, Y_, 0.052, 0.052), closed=True)
        line("harness", "rivet", [V((x - 0.02, BUS_Y - 0.02, z)), V((x + 0.02, BUS_Y + 0.02, z))])

    # ================================================================ terminators
    # The two 120 ohm resistors that end the bus, each on a plug pushed into its end block.
    def terminators(bm):
        for x in ENDS:
            z = ground(x) + 0.05
            box(bm, (0.086, 0.044, 0.03), (x, BUS_Y, z + 0.017))                                           # plug
            cyl(bm, 0.015, 0.056, (x, BUS_Y, z + 0.06), "X", 16)                                           # resistor
    add("terminators", terminators, (0, 0, 1.45))
    d = det("terminators")
    for x in ENDS:
        z = ground(x) + 0.05
        for sx in (-1, 1):                                                                                 # its leads
            sweep(d, fillet([V((x + sx * 0.028, BUS_Y, z + 0.06)), V((x + sx * 0.037, BUS_Y, z + 0.06)), V((x + sx * 0.037, BUS_Y, z + 0.03))], 0.006, 1), 0.0035, 4)
        for dx in (-0.019, -0.011, -0.003, 0.016):                                                         # and its bands
            ring("terminators", "seam", (x + dx, BUS_Y, z + 0.06), 0.0158, "X", 8)
        line("terminators", "panel", rect((x, BUS_Y, z + 0.032 + LIFT), X_, Y_, 0.058, 0.03), closed=True)

    # ================================================================ display
    # The screen in the middle of the dash, showing what the camera sees: two guide lines running together
    # towards the horizon, with three distance bars across them.
    DS_TILT = D(10)
    ds_n = V((-math.cos(DS_TILT), 0, math.sin(DS_TILT)))                                                   # out of the screen
    MD = frame((0.578, 0, 1.0), -Y_, (math.sin(DS_TILT), 0, math.cos(DS_TILT)), ds_n)
    DS_W, DS_H = 0.34, 0.205
    DS_SOCKET = MD @ V((-0.05, 0.02, -0.034))

    def display(bm):
        def shape(b):
            box(b, (DS_W, DS_H, 0.022), (0, 0, -0.011))                                                    # the screen
            box(b, (0.12, 0.06, 0.035), (0, -0.045, -0.0375))                                              # its foot, on the brow of the dash
        placed(bm, MD, shape)
    add("display", display, (-0.75, 0, 0.5))
    scr = lambda x, y: MD @ V((x, y, LIFT))
    line("display", "seam", [scr(x, y) for x, y in ((-0.155, -0.0875), (0.155, -0.0875), (0.155, 0.0875), (-0.155, 0.0875))], closed=True)   # the picture's edge
    line("display", "panel", [scr(-0.155, 0.032), scr(0.155, 0.032)])                                     # horizon
    guide = lambda y: 0.115 - (y + 0.08) / 0.10 * 0.075                                                    # half the gap between the guide lines at height y
    for sx in (-1, 1):
        line("display", "seam", [scr(sx * guide(-0.08), -0.08), scr(sx * guide(0.02), 0.02)])              # guide lines
        line("display", "panel", [scr(sx * 0.155, -0.06), scr(sx * 0.135, -0.0875)])                       # the corners of the bumper
    for y in (-0.058, -0.025, 0.003):                                                                      # distance bars
        line("display", "seam", [scr(-guide(y), y), scr(guide(y), y)])
    line("display", "rivet", [scr(0, -0.08), scr(0, 0.02)])                                                # centre line
    socket("display", DS_SOCKET, -ds_n, 0.05, 0.016, rows=1, deep=0.012)
    back = lambda x, y: MD @ V((x, y, -0.022 - LIFT))
    for y in (0.055, 0.07, 0.085):                                                                         # vents in its back
        line("display", "panel", [back(-0.12, y), back(0.12, y)])
    line("display", "rivet", [back(-0.15, -0.085), back(0.15, -0.085)])
    line("display", "panel", [back(x, y) for x, y in ((0.03, -0.01), (0.14, -0.01), (0.14, 0.04), (0.03, 0.04))], closed=True)

    # ================================================================ tailgate
    # The tailgate, as a frame: a lower panel with a channel across it for the (blank) number plate and the
    # handle, and bars round the rear window. The rear panel of the floor is what it shuts on.
    TG_HW = 0.675                                # half its width at the bottom
    TG_IN = 0.085                                # its bars are this far inside the cant rails
    TG_X = -1.585                                # its top bar
    slope = (ZT(TG_X + 0.05) - ZT(TG_X - 0.05)) / 0.1
    tg_up = V((1, 0, slope)).normalized()                                                                  # up the rear window
    tg_n = V((-slope, 0, 1)).normalized()                                                                  # out of it
    TG_PROFILE = ((PANEL_Z + 0.005, 0), (0.70, 0), (0.705, 0.016), (0.83, 0.016), (0.835, 0), (0.90, 0), (0.975, 0),
                  (0.975, 0.04), (PANEL_Z + 0.005, 0.04))                                                  # section of the lower panel: (height, depth)

    def tg(y, z, depth=0.0):
        """A point on the tailgate's lower panel (it is bowed in plan), `depth` in from its outside."""
        return V((rear_x(z) + 0.022 * (abs(y) / TG_HW) ** 3 + depth, y, z))

    TG_YS = (-TG_HW, -0.5, -0.27, 0, 0.27, 0.5, TG_HW)                                                    # the stations the lower panel is built at
    TG_OUTSIDE, TG_INSIDE = TG_PROFILE[:7], TG_PROFILE[:6:-1]                                              # its outer and its inner face

    def tg_on(y, z, lift=LIFT, face=None):
        """A point on the lower panel as built, `lift` off it: on its outer face, or on its inner one (face=TG_INSIDE)."""
        face, out = (TG_OUTSIDE, -1) if face is None else (face, 1)
        j = max(k for k in range(len(face) - 1) if face[k][0] <= z + 1e-9)
        i = max(k for k in range(len(TG_YS) - 1) if TG_YS[k] <= y + 1e-9)
        fz = (z - face[j][0]) / (face[j + 1][0] - face[j][0])
        fy = (y - TG_YS[i]) / (TG_YS[i + 1] - TG_YS[i])
        a = tg(TG_YS[i], face[j][0], face[j][1]).lerp(tg(TG_YS[i], face[j + 1][0], face[j + 1][1]), fz)
        b = tg(TG_YS[i + 1], face[j][0], face[j][1]).lerp(tg(TG_YS[i + 1], face[j + 1][0], face[j + 1][1]), fz)
        return a.lerp(b, fy) + V((out * lift, 0, 0))

    def tg_bar(x, s):
        return top(x, s * (RW(x) - TG_IN)) + V((0.01, 0, -0.01))

    def tailgate(bm):
        skin(bm, [[tg(y, z, dx) for z, dx in TG_PROFILE] for y in TG_YS])
        for s in (1, -1):
            bar(bm, [tg(s * (TG_HW - 0.0225), 0.93, 0.02)] + [tg_bar(x, s) for x in (-1.93, -1.84, -1.75, -1.66, TG_X)], 0.045, 0.03, tg_n)
        hw = RW(TG_X) - TG_IN + 0.0225
        bar(bm, [top(TG_X, -hw + 2 * hw * i / 6) + V((0.01, 0, -0.01)) for i in range(7)], 0.045, 0.03, tg_n)
    add("tailgate", tailgate, (-0.8, 0, 0.2))
    d = det("tailgate")
    plate_n = V((-(0.83 - 0.705), 0, rear_x(0.83) - rear_x(0.705))).normalized()                           # out of the plate channel
    MP = facing(tg(0, 0.7675, 0.016), plate_n)
    placed(d, MP, lambda b: box(b, (0.52, 0.11, 0.006), (0, 0, 0.003)))                                    # number plate, blank
    placed(d, MP, lambda b: box(b, (0.20, 0.022, 0.02), (0, 0.048, 0.01)))                                 # handle, under the lip of the channel
    for sx in (-1, 1):
        placed(d, MP, lambda b: box(b, (0.05, 0.02, 0.012), (sx * 0.19, 0.05, 0.006)))                     # number plate lamps
        line("tailgate", "panel", [MP @ p for p in circ((sx * 0.22, 0, 0.006 + LIFT), X_, Y_, 0.008, 6)], closed=True)    # …and its fixings
    line("tailgate", "panel", [MP @ p for p in rect((0, -0.004, 0.006 + LIFT), X_, Y_, 0.50, 0.072)], closed=True)
    line("tailgate", "panel", [tg_on(y, 0.90) for y in TG_YS])                                             # trim line
    line("tailgate", "rivet", [tg_on(y, 0.655) for y in TG_YS])
    for s in (1, -1):                                                                                      # the inner halves of the tail lamps
        line("tailgate", "seam", [tg_on(s * y, z) for y, z in ((0.38, 0.862), (0.50, 0.862), (0.615, 0.862), (0.615, 0.90), (0.615, 0.952), (0.50, 0.952),
                                                                (0.38, 0.952), (0.38, 0.90))], closed=True)
        line("tailgate", "panel", [tg_on(s * 0.50, 0.862), tg_on(s * 0.50, 0.90), tg_on(s * 0.50, 0.952)])
        hexhead(d, tg_bar(-1.70, s) - tg_n * 0.015, -tg_n, 0.012, 0.014)                                   # ball studs for the gas struts
        box(d, (0.06, 0.07, 0.022), top(TG_X + 0.035, s * 0.42) + V((0, 0, -0.004)))                       # hinges
    for i, x in enumerate((-1.88, -1.82, -1.76, -1.70, -1.64)):                                            # heater lines across the rear window
        hw = RW(x) - TG_IN - 0.03
        line("tailgate", "panel", [top(x, -hw + 2 * hw * k / 6) + V((0.006, 0, -0.006)) for k in range(7)])
    wp = tg(0.02, 0.975, 0.018)                                                                            # rear wiper, on top of the lower panel
    hexhead(d, wp, Z_, 0.016, 0.028)
    arm = [wp + V((0, 0, 0.024)), top(-1.895, 0.19) + tg_n * 0.016, top(-1.885, 0.34) + tg_n * 0.012]
    bar(d, arm, 0.014, 0.008, tg_n)
    bar(d, [top(-1.86, 0.12) + tg_n * 0.006, top(-1.845, 0.40) + tg_n * 0.006], 0.012, 0.012, tg_n)
    box(d, (0.014, 0.05, 0.03), tg_on(0, 0.652, 0.007, TG_INSIDE))                                             # latch
    for kind, hw, z0, z1 in (("panel", 0.55, 0.68, 0.93), ("rivet", 0.52, 0.70, 0.91)):                    # trim panel inside
        ys = [y for y in TG_YS if abs(y) < hw]
        line("tailgate", kind, [tg_on(y, z0, face=TG_INSIDE) for y in [-hw] + ys + [hw]] + [tg_on(y, z1, face=TG_INSIDE) for y in [hw] + ys[::-1] + [-hw]], closed=True)

    # ================================================================ camera
    # The reverse camera: a small housing on a bracket screwed to the top bar of the tailgate, its wide-angle
    # lens looking back and down along the rear window.
    MCAM = frame(top(TG_X, 0) + V((0.01, 0, -0.01)) + tg_n * 0.015, -Y_, tg_up, tg_n)

    def camera(bm):
        def shape(b):
            box(b, (0.20, 0.055, 0.008), (0, 0, 0.004))                                                    # bracket
            box(b, (0.128, 0.10, 0.082), (0, -0.006, 0.049))                                               # housing
            cyl(b, 0.036, 0.04, (0, -0.076, 0.052), "Y", 16)                                               # lens barrel
            box(b, (0.15, 0.07, 0.007), (0, -0.072, 0.0935))                                               # hood over the lens
        placed(bm, MCAM, shape)
    add("camera", camera, tuple(V((-0.8, 0, 0.2)) + tg_n * 0.75))
    d = det("camera")
    for sx in (-1, 1):
        placed(d, MCAM, lambda b: sweep(b, [V((sx * 0.084, 0, 0.008)), V((sx * 0.084, 0, 0.017))], 0.011, 6))       # screws
    placed(d, MCAM, lambda b: cyl(b, 0.043, 0.01, (0, -0.099, 0.052), "Y", 10))                            # lens ring
    placed(d, MCAM, lambda b: box(b, (0.03, 0.06, 0.03), (-0.079, 0.006, 0.035)))                          # where the cable leaves
    dark("camera", [MCAM @ p for p in circ((0, -0.104 - DARK, 0.052), X_, Z_, 0.03, 12)])                  # lens
    line("camera", "seam", [MCAM @ p for p in circ((0, -0.104 - LIFT, 0.052), X_, Z_, 0.017, 10)], closed=True)
    line("camera", "panel", [MCAM @ p for p in circ((0, -0.104 - LIFT, 0.052), X_, Z_, 0.024, 12)], closed=True)
    for z in (0.03, 0.05, 0.07):                                                                           # cooling ribs on its back
        line("camera", "panel", [MCAM @ V((-0.052, 0.044 + LIFT, z)), MCAM @ V((0.052, 0.044 + LIFT, z))])
    line("camera", "panel", [MCAM @ p for p in rect((0, 0.004, 0.09 + LIFT), X_, Y_, 0.10, 0.06)], closed=True)
    for sx in (-1, 1):                                                                                     # the joint of its two halves
        line("camera", "panel", [MCAM @ V((sx * (0.064 + LIFT), -0.056, 0.05)), MCAM @ V((sx * (0.064 + LIFT), 0.044, 0.05))])

    # ================================================================ camera_cable
    # The camera's flat cable: along the top bar of the tailgate, down its left edge, over the lower panel
    # into the boot, folded twice on the boot floor and up over the sockets into the computer's camera connector.
    RIB_W, RIB_T = 0.04, 0.004
    RIB_Y = 0.595                                                                                          # where it comes down into the boot, inboard of the left bar
    FOLD_X = -1.80                                                                                         # where it is folded across the boot floor
    rj_top = SBC0.z + BT + 13.5 * K                                                                        # the top of the network socket it climbs over
    rj_back = SBC0.x - 87.5 * K

    def camera_cable(bm):
        on = lambda p: p + tg_n * (0.015 + RIB_T / 2 + 0.001)
        corner = RW(TG_X) - TG_IN
        bar(bm, [MCAM @ V((-0.094, 0.006, 0.035))] + [on(top(TG_X, y) + V((0.01, 0, -0.01))) for y in (0.15, 0.27, 0.40, corner + RIB_W / 2)], RIB_W, RIB_T, tg_n)   # along the top bar
        zd = DECK + 0.001 + RIB_T / 2
        down = [on(tg_bar(x, 1)) for x in (TG_X, -1.66, -1.75, -1.82)]                                     # down the left bar, off its inboard edge…
        down += fillet([on(tg_bar(-1.875, 1)) + V((0, -0.032, 0)), tg(RIB_Y, 0.975, 0.016) + V((0, 0, 0.012)), tg_on(RIB_Y, 0.975, 0.008, TG_INSIDE) + V((0, 0, 0.008)),
                        tg_on(RIB_Y, 0.80, 0.004, TG_INSIDE), tg_on(RIB_Y, 0.66, 0.004, TG_INSIDE),
                        V((PANEL_X + 0.0175 + 0.003, RIB_Y, 0.60)), V((PANEL_X + 0.0175 + 0.003, RIB_Y, zd)), V((FOLD_X + RIB_W / 2, RIB_Y, zd))], 0.014, 2)   # …over the lower panel and down inside it to the boot floor
        bar(bm, down, RIB_W, RIB_T, about=Y_)
        box(bm, (RIB_W, RIB_Y - CSI.y + RIB_W, RIB_T), (FOLD_X, (RIB_Y + CSI.y) / 2, zd + RIB_T))          # across the boot floor
        up = fillet([V((FOLD_X - RIB_W / 2, CSI.y, zd)), V((rj_back - 0.004, CSI.y, zd)), V((rj_back - 0.004, CSI.y, rj_top + 0.004)),
                     V((rj_back + 0.06, CSI.y, rj_top + 0.004)), V((CSI.x - 0.022, CSI.y, rj_top + 0.014)), V((CSI.x - 0.0012, CSI.y, rj_top + 0.004)),
                     V((CSI.x - 0.0012, CSI.y, CSI.z - 0.006))], 0.012, 2)
        bar(bm, up, RIB_W, RIB_T, about=Y_)                                                                # up over the sockets and into the connector
    add("camera_cable", camera_cable, tuple(V((-0.8, 0.4, 0.2)) + tg_n * 0.45))
    zf_ = DECK + 0.001 + 2 * RIB_T + LIFT
    for yc, sg in ((RIB_Y, 1), (CSI.y, -1)):                                                               # the two folds
        line("camera_cable", "seam", [V((FOLD_X - RIB_W / 2, yc - sg * RIB_W / 2, zf_)), V((FOLD_X + RIB_W / 2, yc + sg * RIB_W / 2, zf_))])
    d = det("camera_cable")
    box(d, (0.003, RIB_W, 0.02), (CSI.x - 0.0035, CSI.y, CSI.z + 0.012))                                   # the stiffener at its end
    for x in (-1.68, -1.80):                                                                               # clips on the tailgate
        placed(d, facing(tg_bar(x, 1) + tg_n * 0.015, tg_n, tg_up), lambda b: box(b, (RIB_W + 0.016, 0.014, 0.012), (0, 0, 0.006)))
    placed(d, facing(top(TG_X, 0.29) + V((0.01, 0, -0.01)) + tg_n * 0.015, tg_n, tg_up), lambda b: box(b, (0.014, RIB_W + 0.016, 0.012), (0, 0, 0.006)))
    box(d, (0.014, RIB_W + 0.016, 0.01), (-1.90, RIB_Y, DECK + 0.005))
    box(d, (0.014, RIB_W + 0.016, 0.01), (-1.72, CSI.y, DECK + 0.005))

    # ================================================================ sbc
    # The single-board computer, on four standoffs on the boot floor: credit-card sized in life, 2.75 times
    # that here. Sockets at the back end, the 2 x 20 pin header along the inboard edge, the flat camera
    # connector beside the sockets, the video sockets on the outboard edge.
    MB = Matrix.Translation(SBC0) @ Matrix.Rotation(math.pi, 4, "Z")
    HOLES = ((3.5, 3.5), (61.5, 3.5), (3.5, 52.5), (61.5, 52.5))

    def bp(u, v, w=0.0):
        """A point on the boards: u mm along and v mm across from the corner SBC0, w metres above the computer's underside."""
        return MB @ V((u * K, v * K, w))

    def bb(bm, u0, u1, v0, v1, w0, w1):
        """A box on the boards, between two corners given as for bp()."""
        a, b = bp(u0, v0, w0), bp(u1, v1, w1)
        box(bm, (abs(b.x - a.x), abs(b.y - a.y), abs(b.z - a.z)), (a + b) / 2)

    def outline(owner, kind, u0, u1, v0, v1, w):
        line(owner, kind, [bp(u0, v0, w), bp(u1, v0, w), bp(u1, v1, w), bp(u0, v1, w)], closed=True)

    def tracks(owner, pts, n, w, gap=0.9):
        """A bundle of n tracks along a path given in board millimetres."""
        for k in range(n):
            off = (k - (n - 1) / 2) * gap
            path = []
            for i, (u, v) in enumerate(pts):
                (au, av), (cu, cv) = pts[max(i - 1, 0)], pts[min(i + 1, len(pts) - 1)]
                ln = math.hypot(cu - au, cv - av) or 1.0
                path.append(bp(u - (cv - av) / ln * off, v + (cu - au) / ln * off, w))
            line(owner, "panel", path)

    def sbc(bm):
        bb(bm, 0, 85, 0, 56, 0, BT)                                                                        # board
        for u, v in HOLES:
            sweep(bm, [bp(u, v, DECK - SBC0.z), bp(u, v, 0)], 0.012, 6)                                    # standoffs
        bb(bm, 70, 87.5, 40.4, 53.6, BT, BT + 16 * K)                                                      # two pairs of USB sockets
        bb(bm, 70, 87.5, 22.4, 35.6, BT, BT + 16 * K)
        bb(bm, 66.5, 87.5, 2.25, 18.25, BT, BT + 13.5 * K)                                                 # network socket
        bb(bm, 7, 58, 50, 55, BT, BT + 2.5 * K)                                                            # the pin header: its base…
        for v in (51.23, 53.77):
            bb(bm, 7.6, 57.4, v - 0.32, v + 0.32, BT + 2.5 * K, BT + 8.5 * K)                              # …and its two rows of pins
    add("sbc", sbc, (0, 0, 0.75))
    d = det("sbc")
    top_ = BT + LIFT
    bb(d, 21.5, 36.5, 20, 35, BT, BT + 1.2 * K)                                                            # processor…
    bb(d, 23, 35, 21.5, 33.5, BT + 1.2 * K, BT + 2.6 * K)                                                  # …under its lid
    bb(d, 41, 53, 24, 36, BT, BT + 1.1 * K)                                                                # memory
    bb(d, 57, 63, 26, 32, BT, BT + 0.9 * K)                                                                # USB controller
    bb(d, 13, 18, 38, 43, BT, BT + 0.9 * K)                                                                # power management
    bb(d, 6, 18, 18, 30, BT, BT + 1.7 * K)                                                                 # radio, under its can
    bb(d, 43.75, 46.25, 0.5, 22.5, BT, BT + 5.5 * K)                                                       # camera connector
    bb(d, 2.5, 5, 17, 39, BT, BT + 5.5 * K)                                                                # display connector
    for u in (26, 39.5):
        bb(d, u - 3.25, u + 3.25, -1.5, 6, BT, BT + 3 * K)                                                 # two video sockets
        dark("sbc", [bp(u + du, -1.5 - DARK / K, BT + dw) for du, dw in ((-2.6, 0.5 * K), (2.6, 0.5 * K), (2.6, 2.5 * K), (-2.6, 2.5 * K))])
    bb(d, 6.5, 15.5, -1.5, 6, BT, BT + 3.2 * K)                                                            # power socket
    dark("sbc", [bp(11 + du, -1.5 - DARK / K, BT + dw) for du, dw in ((-3.6, 0.6 * K), (3.6, 0.6 * K), (3.6, 2.6 * K), (-3.6, 2.6 * K))])
    sweep(d, [bp(54, -2.5, BT + 3 * K), bp(54, 10, BT + 3 * K)], 3 * K, 8)                                 # audio jack
    for v in (6.5, 10.5):
        bb(d, 1, 3, v, v + 1.4, BT, BT + 0.8 * K)                                                          # lamps
    for u, v in HOLES[:2]:
        hexhead(d, bp(u, v, BT), Z_, 0.008, 0.006)                                                         # screws into the standoffs
    for v0 in (40.4, 22.4):                                                                                # the mouths of the USB sockets…
        for w0 in (1.6, 9.2):
            dark("sbc", [bp(87.5 + DARK / K, v0 + dv, BT + (w0 + dw) * K) for dv, dw in ((0.9, 0), (12.3, 0), (12.3, 5.2), (0.9, 5.2))])
    dark("sbc", [bp(87.5 + DARK / K, 2.25 + dv, BT + dw * K) for dv, dw in ((2, 2), (14, 2), (14, 11), (2, 11))])       # …and of the network socket
    for v0, v1 in ((40.4, 53.6), (22.4, 35.6), (2.25, 18.25)):
        outline("sbc", "panel", 70.5, 87, v0 + 0.6, v1 - 0.6, BT + (16 if v0 > 20 else 13.5) * K + LIFT)
    line("sbc", "seam", [bp(45, 1.5, BT + 5.5 * K + LIFT), bp(45, 21.5, BT + 5.5 * K + LIFT)])             # the slots of the flat connectors
    line("sbc", "seam", [bp(3.75, 18, BT + 5.5 * K + LIFT), bp(3.75, 38, BT + 5.5 * K + LIFT)])
    outline("sbc", "panel", 24.5, 33.5, 23, 32, BT + 2.6 * K + LIFT)
    outline("sbc", "panel", 20.5, 37.5, 19, 36, top_)
    outline("sbc", "panel", 40, 54, 23, 37, top_)
    outline("sbc", "panel", 7.5, 16.5, 19.5, 28.5, BT + 1.7 * K + LIFT)
    for u, v in HOLES:
        line("sbc", "seam", circ(bp(u, v, top_), X_, Y_, 3.1 * K, 10), closed=True)                        # mounting holes
    tracks("sbc", [(29, 20), (29, 14), (38, 9), (43.75, 9)], 4, top_)                                      # to the camera connector
    tracks("sbc", [(29, 35), (29, 44), (33, 48), (33, 50)], 6, top_)                                       # to the pin header
    tracks("sbc", [(36.5, 30), (41, 30)], 5, top_)                                                         # to the memory
    tracks("sbc", [(53, 29), (57, 29)], 3, top_)                                                           # to the USB controller
    tracks("sbc", [(63, 29), (70, 29)], 4, top_)
    tracks("sbc", [(36.5, 23), (40, 19.5), (56, 19.5), (60, 12), (66.5, 12)], 4, top_)                     # to the network socket
    tracks("sbc", [(21.5, 28), (18, 28)], 3, top_)                                                         # to the radio
    line("sbc", "rivet", [bp(20, 46.5, top_), bp(44, 46.5, top_)])                                         # test points and small parts
    line("sbc", "rivet", [bp(22, 17.5, top_), bp(36, 17.5, top_)])
    line("sbc", "rivet", [bp(39, 38.5, top_), bp(55, 38.5, top_)])
    line("sbc", "rivet", [bp(8, 33, top_), bp(8, 46, top_)])
    line("sbc", "rivet", [bp(20, 8, top_), bp(20, 14, top_)])
    line("sbc", "rivet", [bp(7.6, 52.5, BT + 8.5 * K + LIFT), bp(57.4, 52.5, BT + 8.5 * K + LIFT)])

    # ================================================================ can_hat
    # The CAN board, plugged onto the computer's pin header: controller, transceiver, crystal, and a screw
    # terminal for CAN high and CAN low at its front end.
    HT = HAT_Z + BT                                                                                        # the top of its board

    def can_hat(bm):
        bb(bm, 0, 65, 26, 56, HAT_Z, HT)                                                                   # board
        bb(bm, 7, 58, 50, 55, BT + 2.5 * K, HAT_Z)                                                         # socket, on the computer's header
        bb(bm, 0.5, 8.5, 31, 41, HT, HT + 10 * K)                                                          # screw terminal
        for u, v in HOLES[2:]:
            sweep(bm, [bp(u, v, BT), bp(u, v, HAT_Z)], 0.011, 6)                                           # spacers
    add("can_hat", can_hat, (0, 0, 1.25))
    d = det("can_hat")
    ht = HT + LIFT
    bb(d, 28, 39.5, 31.5, 39, HT, HT + 2 * K)                                                              # CAN controller
    bb(d, 16, 21, 33, 37, HT, HT + 1.6 * K)                                                                # transceiver
    sweep(d, [bp(46.5, 33.5, HT + 1.9 * K), bp(53.5, 33.5, HT + 1.9 * K)], 1.9 * K, 8)                     # crystal
    bb(d, 57, 59.6, 32, 37.2, HT, HT + 5 * K)                                                              # jumper: terminating resistor in or out
    for u in (11, 14):
        bb(d, u, u + 1.8, 44.5, 45.6, HT, HT + 0.8 * K)                                                    # lamps
    for u, v in HOLES[2:]:
        hexhead(d, bp(u, v, HT), Z_, 0.008, 0.006)
    for v in (33.5, 38.5):                                                                                 # the terminal's two screws and wire entries
        line("can_hat", "seam", circ(bp(4.5, v, HT + 10 * K + LIFT), X_, Y_, 1.7 * K, 8), closed=True)
        line("can_hat", "seam", [bp(3.3, v - 1.2, HT + 10 * K + LIFT), bp(5.7, v + 1.2, HT + 10 * K + LIFT)])
        dark("can_hat", [bp(0.5 - DARK / K, v + dv, HT + dw * K) for dv, dw in ((-1.5, 2), (1.5, 2), (1.5, 5), (-1.5, 5))])
    for u0, u1, v0, v1 in ((28, 39.5, 31.5, 39), (16, 21, 33, 37)):                                        # pins along the long sides of the chips
        for v in (v0 - 0.9, v1 + 0.9):
            line("can_hat", "rivet", [bp(u0 + 0.6, v, ht), bp(u1 - 0.6, v, ht)])
    tracks("can_hat", [(16, 35), (8.5, 36)], 2, ht, 2.2)                                                   # CAN high and low, to the terminal
    tracks("can_hat", [(21, 35), (28, 35)], 2, ht, 1.6)
    tracks("can_hat", [(33.5, 39.9), (33.5, 50)], 5, ht)                                                   # to the pin header
    tracks("can_hat", [(39.5, 34), (44.6, 33.5)], 2, ht, 1.6)                                              # to the crystal
    line("can_hat", "rivet", [bp(42, 43, ht), bp(60, 43, ht)])
    line("can_hat", "rivet", [bp(11, 29, ht), bp(26, 29, ht)])
    outline("can_hat", "panel", 0.8, 64.2, 26.8, 55.2, ht)
    line("can_hat", "rivet", [bp(7.6, 52.5, ht), bp(57.4, 52.5, ht)])                                      # solder joints of its socket

    # ================================================================ video_cable
    # The picture's way forward: from the computer along the left sill, up the hinge pillar, along the beam
    # behind the dash and over the brow into the back of the screen.
    SILL_IN = SILL_Y - 0.10                      # it lies along the top of the sill, this far out

    def video_cable(bm):
        hd = bp(26, -1.5, BT + 1.5 * K)
        box(bm, (0.026, 0.04, 0.015), hd + V((0, 0.02, 0)))                                                # plug in the computer
        a = plug(bm, DS_SOCKET, -ds_n, 0.05, 0.016)                                                        # plug in the screen
        zc, yd = 0.012, hd.y + 0.12
        run = [hd + V((0, 0.04, 0)), hd + V((0, 0.085, 0)), V((hd.x + 0.04, yd, DECK + zc)), V((STEP_FACE + zc, yd, DECK + zc)), V((STEP_FACE + zc, yd, TUN + zc)),
               V((-0.93, yd, TUN + zc)), V((-0.83, 0.73, TUN + zc)), V((-0.76, SILL_IN, SILL_Z + zc)), V((0.78, SILL_IN, SILL_Z + zc)),
               V((pillar_x(0.36), PILLAR.y - 0.048, 0.36)), V((pillar_x(0.70), PILLAR.y - 0.048, 0.70)), V((BEAM.x + 0.06, 0.765, 0.76)),
               V((BEAM.x + 0.05, 0.74, BEAM.z + 0.02)), V((BEAM.x, 0.69, BEAM.z + 0.04)), V((BEAM.x, 0.13, BEAM.z + 0.04)), V((0.83, a.y, 0.90)), V((0.80, a.y, 0.985)),
               a - ds_n * 0.05, a]
        sweep(bm, fillet(run, 0.03, 1), 0.008, 4)
    add("video_cable", video_cable, (0, 0.9, 0.45))
    d = det("video_cable")
    for x in (-0.45, 0.0, 0.45):                                                                           # clips along the sill
        box(d, (0.02, 0.04, 0.012), (x, SILL_IN, SILL_Z + 0.018))
    for y in (0.55, 0.30):                                                                                 # ties round the beam
        sweep(d, [V((BEAM.x - 0.008, y, BEAM.z + 0.04)), V((BEAM.x + 0.008, y, BEAM.z + 0.04))], 0.014, 6)
    box(d, (0.02, 0.04, 0.012), (-1.0, bp(26, -1.5).y + 0.12, TUN + 0.018))

    # ================================================================ body
    # The bodyshell, as a phantom: slim rails where the real one has its strength (cant rails with the A- and
    # D-pillars, B- and C-pillars, roof bows, wing rails, bumper beams) and everything else drawn in wire
    # from SHELL. It goes on last, from above.
    XB = -0.07                                   # the B-pillar
    GLASS = ((0.82, -0.015), (-0.125, -1.0), (-1.15, -1.78))    # front door, rear door and quarter windows: from, to

    def inset(p, s, d=0.02):
        return p + V((0, -s * d, 0))

    def bow(y, x0, sweep_):
        """A point on a roof bow that is at x0 on the centre line and `sweep_` further forward at the rails."""
        return top(x0 + sweep_ * (y / 0.65) ** 2, y) + V((0, 0, -0.013))

    def body(bm):
        for s in (1, -1):
            off, out = V((0, -s * 0.02, -0.014)), V((0, s * 0.6, 0.8))
            foot = PILLAR.copy()
            foot.y *= s
            cant = [shell(x, 2, s) + off for x in stations(0.96, -1.99, 0.18, (0.42, -1.55, -1.93))[::-1]]
            bar(bm, [foot + V((0, 0, 0.012))] + cant + [V((PANEL_X, s * 0.648, PANEL_Z + 0.012))], 0.042, 0.028, out)   # cant rail: A-pillar, roof, D-pillar
            t0 = (SILL_Z + 0.012 - ZL(XB)) / (ZB(XB) - ZL(XB))
            bar(bm, [inset(shell(XB, t, s), s) for t in (t0, 0.35, 0.7, 1.0, 1.33, 1.67, 1.97)], 0.07, 0.028, (0, s, 0.1))   # B-pillar, off the sill
            cp = [shell(-1.12, 1.97, s), shell(-1.06, 1.5, s), shell(-1.03, 1.0, s), side(-1.00, 0.72, s), side(-0.94, 0.48, s),
                  side(-0.905, SILL_Z + 0.012, s)]
            bar(bm, [inset(p, s) for p in cp], 0.05, 0.028, (0, s, 0.1))                                   # C-pillar, down round the arch to the sill
            wing = [foot + V((0.05, 0, 0))] + [inset(shell(x, 1, s), s, 0.03) + V((0, 0, -0.012)) for x in (1.14, 1.32, 1.50, 1.68, 1.86, 1.99)]
            bar(bm, wing + [nose(s * 0.60, 0.47) + V((-0.07, 0, 0))], 0.036, 0.024, (0, s * 0.3, 1))       # wing rail, pillar to bumper beam
            box(bm, (0.06, 0.08, 0.08), (2.03, s * RAIL_Y, RAIL_Z - 0.04))                                 # crash cans, on the front rails
        for x0, sw in ((0.42, -0.07), (XB, 0.0), (-1.52, 0.04)):                                           # roof bows
            hw = RW(x0 + sw) - 0.03
            bar(bm, [bow(-hw + 2 * hw * i / 6, x0, sw) for i in range(7)], 0.045, 0.02)
        bar(bm, [nose(-0.60 + 1.2 * i / 6, 0.45) + V((-0.07, 0, 0)) for i in range(7)], 0.05, 0.10)        # front bumper beam
        bar(bm, [V((XR + 0.022, -0.55 + 1.1 * i / 4, 0.44)) for i in range(5)], 0.03, 0.09)                # rear bumper beam, on the rear panel
    add("body", body, (0, 0, 1.8))

    B = "body"
    a0 = math.asin((ZL(AXF) - WR) / ARCH)                                                                  # where the arches meet the lower edge
    hx = ARCH * math.cos(a0)
    line(B, "seam", [shell(x, 3) for x in xs(-1.55, XF, 0.08)] + [V((XF, 0, ZL(XF)))])                     # centre line: roof, screen, bonnet, nose
    line(B, "seam", [shell(x, 3) for x in xs(XR, rear_x(PANEL_Z - 0.01), 0.02)][::-1] + [V((XR, 0, ZL(XR)))])     # …and the tail under the tailgate
    for s in (1, -1):
        arch = lambda ax: [side(ax + ARCH * math.cos(a), WR + ARCH * math.sin(a), s) for a in (math.pi - a0 + (2 * a0 - math.pi) * k / 16 for k in range(17))]
        low = [shell(x, 0, s) for x in xs(XR, AXR - hx, 0.08)] + arch(AXR) + [shell(x, 0, s) for x in xs(AXR + hx, AXF - hx, 0.2)]
        line(B, "seam", low + arch(AXF) + [shell(x, 0, s) for x in xs(AXF + hx, XF, 0.08)])                # lower edge, with the wheel arches
        for ax in (AXF, AXR):                                                                              # the lips of the arches
            line(B, "panel", [side(ax + (ARCH + 0.04) * math.cos(D(a)), WR + (ARCH + 0.04) * math.sin(D(a)), s) for a in range(-6, 187, 12)])
        line(B, "seam", [shell(x, 1, s) for x in xs(XR, XF, 0.1)])                                         # belt
        line(B, "panel", [shell(x, 2, s) for x in xs(1.04, 2.09, 0.1)])                                    # edge of the bonnet
        for x0, x1 in ((-2.0, AXR - 0.21), (AXR + 0.21, AXF - 0.21), (AXF + 0.21, 2.04)):                  # crease along the flank
            line(B, "panel", [shell(x, 0.6, s) for x in xs(x0, x1, 0.12)])
        for (xa, xb), lean in zip(GLASS, (0.0, -0.07, 0.0)):                                               # window openings
            lower = [side(x, ZB(x) + 0.035, s) for x in stations(xa, xb, 0.12)[::-1]]
            upper = [side(x, max(ZC(x) - 0.05, ZB(x) + 0.04), s) for x in stations(xa, xb + lean, 0.12)]
            line(B, "seam", lower + upper, closed=True)
        line(B, "panel", [side(pillar_x(z) - 0.035, z, s) for z in (SILL_Z + 0.01, 0.55, 0.78, ZB(0.93))])        # front edge of the front door
        line(B, "panel", [side(XB + 0.045, z, s) for z in (SILL_Z + 0.01, 0.6, ZB(XB))])                   # the gap between the doors
        line(B, "panel", [side(x, SILL_Z + 0.01, s) for x in stations(pillar_x(SILL_Z) - 0.035, -0.86, 0.25)])    # foot of the doors
        for xh in (0.075, -0.90):                                                                          # door handles
            line(B, "seam", [side(xh + dx, ZB(xh) - 0.085 + dz, s) for dx, dz in ((-0.06, -0.013), (0.06, -0.013), (0.06, 0.013), (-0.06, 0.013))], closed=True)
        line(B, "seam", [nose(s * y, z) for y, z in ((0.36, 0.60), (0.56, 0.607), (0.74, 0.615), (0.79, 0.665), (0.70, 0.705), (0.56, 0.685), (0.42, 0.665))], closed=True)   # headlamp
        line(B, "panel", [nose(s * (0.62 + 0.04 * math.cos(D(45 * k))), 0.345 + 0.04 * math.sin(D(45 * k))) for k in range(8)], closed=True)   # fog lamp
        line(B, "panel", [nose(s * y, 0.555) for y in (0, 0.15, 0.3, 0.45, 0.55, 0.65, 0.72, 0.78, 0.82)] + [side(1.70, 0.555, s), side(AXF + 0.31, 0.555, s)])   # joint of bumper and wing
        line(B, "seam", [tail(s * y, z) for y, z in ((0.69, 0.72), (0.80, 0.74), (0.82, 0.90), (0.76, 0.955), (0.69, 0.93))], closed=True)   # tail lamp
        line(B, "panel", [tail(s * 0.69, 0.83), tail(s * 0.81, 0.83)])
        line(B, "panel", [tail(s * y, 0.60) for y in (0, 0.2, 0.4, 0.55, 0.65, 0.72, 0.78, 0.82)] + [side(-1.70, 0.60, s), side(AXR - 0.27, 0.60, s)])   # joint of bumper and quarter
        line(B, "panel", [tail(s * y, z) for y, z in ((0.47, 0.395), (0.63, 0.395), (0.63, 0.43), (0.47, 0.43))], closed=True)              # reflector
        line(B, "panel", [top(x, s * (RW(x) - 0.075)) for x in stations(0.33, -1.50, 0.16)])               # roof ditch
        line(B, "panel", [top(x, s * (0.50 - 0.20 * (x - 1.06) / 0.97)) for x in stations(1.06, 2.03, 0.14)])     # crease in the bonnet
        t_f, t_r = ((WR + ARCH + 0.005 - ZL(ax)) / (ZB(ax) - ZL(ax)) for ax in (AXF, AXR))
        line(B, "panel", [shell(AXF, t_f + (3 - t_f) * k / 9, s) for k in range(10)])                      # sections over the axles…
        line(B, "panel", [shell(AXR, t_r + (3 - t_r) * k / 9, s) for k in range(10)])
        for x in (1.87, -1.80):                                                                            # …and through the overhangs
            line(B, "panel", [shell(x, 3 * k / 12, s) for k in range(13)])
    line(B, "panel", [side(-1.62 + 0.065 * math.cos(D(36 * k)), 0.80 + 0.065 * math.sin(D(36 * k)), -1) for k in range(10)], closed=True)   # fuel filler flap
    line(B, "seam", [top(1.085 - 0.085 * (y / 0.80) ** 2, y) for y in (-0.80 + 1.6 * k / 12 for k in range(13))])      # foot of the windscreen
    line(B, "panel", [top(2.075 - 0.06 * (y / 0.58) ** 2, y) for y in (-0.58 + 1.16 * k / 10 for k in range(11))])     # front edge of the bonnet
    line(B, "seam", [nose(y, z) for y, z in ((-0.30, 0.565), (0.30, 0.565), (0.30, 0.615), (-0.30, 0.615))], closed=True)   # grille
    line(B, "panel", [nose(-0.30, 0.59), nose(0.30, 0.59)])
    line(B, "seam", [nose(y, z) for y, z in ((-0.44, 0.30), (0.44, 0.30), (0.40, 0.39), (-0.40, 0.39))], closed=True)       # lower intake
    for z in (0.33, 0.36):
        line(B, "panel", [nose(-0.41, z), nose(0.41, z)])
    line(B, "panel", [nose(y, z) for y, z in ((-0.26, 0.43), (0.26, 0.43), (0.26, 0.53), (-0.26, 0.53))], closed=True)      # number plate, blank
    MIRROR = ((0.885, 0.955), (1.02, 0.962), (1.04, 1.0), (1.02, 1.042), (0.885, 1.048))                 # a door mirror from behind: (y, z)
    for s in (1, -1):
        back = [V((0.895, s * y, z)) for y, z in MIRROR]
        front = [V((0.965, s * (0.885 + (y - 0.885) * 0.75), 1.0 + (z - 1.0) * 0.6)) for y, z in MIRROR]
        line(B, "seam", back, closed=True)
        line(B, "panel", front, closed=True)
        for k in (1, 2, 3):
            line(B, "panel", [back[k], front[k]])
        line(B, "panel", [V((0.895, s * y, z)) for y, z in ((0.905, 0.968), (1.005, 0.972), (1.02, 1.0), (1.005, 1.03), (0.905, 1.035))], closed=True)   # its glass

    emit(P)
    return g
