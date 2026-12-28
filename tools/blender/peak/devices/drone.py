"""FPV quadcopter: a 5-inch freestyle quad with a home-made flight controller
built on an ESP32 module.

A carbon frame (bottom plate, four arms in a slightly stretched X bolted under
it, standoffs, two camera side plates, top plate), a two-board stack (4-in-1
speed controller below, the flight controller above), four outrunners with
three-blade props, an FPV camera, a video transmitter and its antenna, a
receiver, and a LiPo pack strapped on top. Everything is schematic.

The front (the camera) is along +X, left is +Y, up is +Z. One unit is about
100 mm, and z = 0 is the top face of the bottom plate.

The site turns prop_<corner> about the middle of motor_<corner> once the quad
is whole (SPIN in js/stage3d.js): each motor is drawn symmetrically about its
shaft so that its middle is on the shaft, and TURNS below says which way each
prop is pitched to turn.
"""

from ..lib import *


def build():
    g = group("drone")
    P = {}

    # ---------------------------------------------------------------- build order
    # The order the quad is put together in. Each part's time window follows
    # from its place here: the seats are spread evenly from T_FIRST to 1.
    ORDER = ("frame_bottom", "arm_fl", "arm_fr", "arm_rl", "arm_rr", "standoffs", "cam_plates", "esc", "fc",
             "stack_bolts", "stack_nuts", "motor_fl", "motor_fr", "motor_rl", "motor_rr", "camera", "vtx", "rx",
             "vtx_antenna", "frame_top", "top_screws", "prop_fl", "prop_fr", "prop_rl", "prop_rr", "prop_nuts",
             "battery", "strap")
    T_FIRST, FLIGHT = 0.12, 0.12                  # when the bottom plate is seated; how long a part is on its way

    def add(name, shape, ex=(0, 0, 0), seq=None, **kw):
        i = ORDER.index(name)
        t1 = T_FIRST + (1.0 - T_FIRST) * i / (len(ORDER) - 1)
        P[name] = part(g, name, shape, ex, seq or ((max(0.0, t1 - FLIGHT) if i else 0.0), t1), **kw)

    # ---------------------------------------------------------------- dimensions
    # plan: x forward, y left
    MX, MY = 0.79, 0.765                          # motor centres (±MX, ±MY): 2.2 across the diagonal
    RM = math.hypot(MX, MY)                       # …so this far from the middle
    CORNERS = {"fl": (1, 1), "fr": (1, -1), "rl": (-1, 1), "rr": (-1, -1)}
    TURNS = {"fl": 1, "fr": -1, "rl": -1, "rr": 1}    # which way each prop turns, seen from above: 1 = anticlockwise ("props out")
    PARKED = {"fl": 22, "fr": 78, "rl": 55, "rr": 8}  # where each prop happens to have stopped, degrees
    XF, XR, HW = 0.47, -0.50, 0.21                # centre plates: front edge, rear edge, half width
    XTAIL, TAIL_HW = -0.63, 0.095                 # the bottom plate's tail, where the receiver sits
    STACK = 0.1525                                # half the bolt pattern of the stack (30.5 mm)
    EAR_AT, EAR_R = 0.365, 0.09                   # each arm's outer bolt: how far out along the arm, and the radius of the plate's ear round it
    EAR = (MX / RM * EAR_AT, MY / RM * EAR_AT)    # …so here, on the front left arm
    POSTS = [(x, sy * y) for x, y in ((0.44, 0.165), (0.265, 0.172), (-0.265, 0.172), (-0.455, 0.165)) for sy in (1, -1)]
    PAD_R, MOTOR_BOLT = 0.155, 0.113              # motor pad at an arm's tip; radius of the motor's bolt circle
    # heights: z = 0 is the top of the bottom plate
    PT, AT, TT = 0.025, 0.05, 0.02                # thickness of the bottom plate, the arms, the top plate
    GAP = 0.28                                    # between the plates: the length of a standoff
    ZTOP = GAP + TT                               # top face of the top plate
    BT = 0.016                                    # thickness of a circuit board
    ZESC, ZFC = 0.062, 0.165                      # undersides of the two boards in the stack
    ESC_HX, ESC_HY = 0.20, 0.21                   # speed controller: half length, half width
    PAD_X, PAD_Y = (0.075, 0.11, 0.145), 0.195    # its motor pads: three by each corner, along the side edges
    ZPAD = ZESC + BT + 0.006                      # …and their top
    FC_H = 0.18                                   # flight controller: half its side
    BELL_R, BELL_TOP = 0.135, 0.16                # motor bell: radius, and the height of its top
    PROP_R, HUB_R, HUB_TOP = 0.635, 0.062, 0.235  # propeller radius; its hub: radius and top
    BAT = (0.75, 0.36, 0.34)                      # battery: length, width, height
    BAT_X, BAT_Z = -0.015, ZTOP + 0.012           # …its middle along x, and its underside (on the pad)
    STRAP_X, STRAP_W, SLOT_Y = 0.11, 0.10, 0.165  # battery strap: where along x, its width, and where it passes through the top plate
    PLUG = (-0.165, -BAT[1] / 2 - 0.0395, ZTOP + 0.087)    # middle of the speed controller's battery connector: beside the pack, in a notch of the top plate
    PLUG_Y = -0.232                               # its wires run this far out, clear of the top plate's edge
    CAM_X, CAM_Z, CAM_TILT = 0.43, 0.145, D(30)   # the camera's pivot, and how far it is tilted up
    CAM_Y, CAM_TAB = 0.105, (0.34, 0.40)          # its side plates: how far out they stand, and where along x their tabs are
    VX, VZ = -0.33, 0.04                          # video transmitter: its middle along x, the underside of its board
    RX_X = -0.565                                 # receiver: its middle along x, on the tail
    AERIAL = Vector((-1, 0, 1)).normalized()      # the video antenna points up and back
    LIFT = 0.0018                                 # lines are drawn this far off a surface

    # ---------------------------------------------------------------- helpers
    def circle(c, r, axis="Z", n=12, phase=0.0):
        """Points of a circle round c, across `axis` ("X", "Y", "Z" or any vector)."""
        k = Vector({"X": (1, 0, 0), "Y": (0, 1, 0), "Z": (0, 0, 1)}[axis] if isinstance(axis, str) else axis).normalized()
        a = (Vector((0, 0, 1)) if abs(k.z) < 0.9 else Vector((1, 0, 0))).cross(k).normalized()
        b = k.cross(a)
        return [Vector(c) + (a * math.cos(phase + 2 * math.pi * i / n) + b * math.sin(phase + 2 * math.pi * i / n)) * r for i in range(n)]

    def ring(owner, kind, c, r, axis="Z", n=12, phase=0.0):
        line(owner, kind, circle(c, r, axis, n, phase), closed=True)

    def flat(owner, kind, pts, z, closed=True):
        """An outline on a horizontal face, from (x, y) points."""
        line(owner, kind, [Vector((x, y, z)) for x, y in pts], closed=closed)

    def dark(owner, pts):
        """A dark face from 3D points: the inside of a hole or an opening."""
        bm = drk(owner)
        bm.faces.new([bm.verts.new(Vector(p)) for p in pts])

    def hole(owner, c, r, n=8, axis="Z"):
        """A small hole seen from outside: a dark disc round c."""
        dark(owner, circle(c, r, axis, n))

    def cut(owner, pts, z_top, z_bottom=None):
        """A cut-out through a plate, from (x, y) points: dark, with a black edge, on the top face and on the bottom."""
        for z, s in ((z_top, 1), (z_bottom, -1)):
            if z is not None:
                dark(owner, [(x, y, z + s * 0.001) for x, y in pts])
                flat(owner, "seam", pts, z + s * LIFT)

    def rect(cx, cy, w, h):
        return [(cx - w / 2, cy - h / 2), (cx + w / 2, cy - h / 2), (cx + w / 2, cy + h / 2), (cx - w / 2, cy + h / 2)]

    def arc(cx, cy, r, a0, a1, n):
        return [(cx + r * math.cos(D(a0 + (a1 - a0) * k / n)), cy + r * math.sin(D(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]

    def slot(cx, cy, length, width, n=3):
        """A round-ended slot along x."""
        r, h = width / 2, length / 2 - width / 2
        return arc(cx + h, cy, r, -90, 90, n) + arc(cx - h, cy, r, 90, 270, n)

    def inset(pts, d):
        """A closed (x, y) outline moved d to the left of its direction of travel: inwards, if it runs anticlockwise."""
        n, out = len(pts), []
        for i, (x, y) in enumerate(pts):
            (ax, ay), (bx, by) = pts[i - 1], pts[(i + 1) % n]
            ln = math.hypot(bx - ax, by - ay) or 1.0
            out.append((x - (by - ay) / ln * d, y + (bx - ax) / ln * d))
        return out

    def hexhead(bm, p, d, r, tall):
        sweep(bm, [Vector(p), Vector(p) + Vector(d) * tall], r, 6)

    def band(bm, o, a, b, n, ha, hb, wide, t):
        """A tie round a rectangular section: middle o, half sizes ha along a and hb along b, `wide` along n, t thick."""
        rings = []
        for sa, sb in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
            ci = o + a * (sa * ha) + b * (sb * hb)
            co = o + a * (sa * (ha + t)) + b * (sb * (hb + t))
            rings.append([co - n * wide / 2, co + n * wide / 2, ci + n * wide / 2, ci - n * wide / 2])
        skin(bm, rings, loop=True)

    def ribbon(bm, pts, across, wide, t):
        """A flat cable along a path: `wide` along the unit vector `across`, t thick."""
        pts = [Vector(p) for p in pts]
        across = Vector(across)
        rings = []
        for i, p in enumerate(pts):
            tan = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            up = across.cross(tan).normalized() * (t / 2)
            side = across * (wide / 2)
            rings.append([p - side - up, p + side - up, p + side + up, p - side + up])
        skin(bm, rings)

    UP, DOWN = Vector((0, 0, 1)), Vector((0, 0, -1))

    # ================================================================ frame: bottom plate and arms
    # The bottom plate: everything is built on it. Its outline, anticlockwise from the front.
    half = ([(XF, HW - 0.06), (XF - 0.06, HW), (0.375, HW)] + arc(EAR[0], EAR[1], EAR_R, -25, 205, 10) + [(0.15, HW), (-0.15, HW)]
            + arc(-EAR[0], EAR[1], EAR_R, -25, 205, 10)
            + [(-0.375, HW), (XR + 0.06, HW), (XR, HW - 0.06), (XR, 0.125), (XR - 0.03, TAIL_HW), (XTAIL + 0.025, TAIL_HW), (XTAIL, TAIL_HW - 0.025)])
    BOTTOM = half + [(x, -y) for x, y in reversed(half)]
    add("frame_bottom", lambda bm: prism(bm, BOTTOM, PT, "XY", -PT))
    for z in (LIFT, -PT - LIFT):                                                 # chamfered edge
        flat("frame_bottom", "panel", inset(BOTTOM, 0.013), z)
    for sx in (1, -1):
        for sy in (1, -1):
            for z in (0.001, -PT - 0.001):
                hole("frame_bottom", (sx * STACK, sy * STACK, z), 0.018)          # stack bolts
                hole("frame_bottom", (sx * EAR[0], sy * EAR[1], z), 0.017)        # arm bolts
            ring("frame_bottom", "seam", (sx * STACK, sy * STACK, LIFT), 0.018, n=8)
    for x, y in POSTS:                                                           # standoff screws, seen from below
        hole("frame_bottom", (x, y, -PT - 0.001), 0.015, 6)
        ring("frame_bottom", "panel", (x, y, -PT - LIFT), 0.027, n=8)
    cut("frame_bottom", arc(0, 0, 0.085, 0, 330, 11), 0, -PT)                    # lightening: under the stack…
    cut("frame_bottom", [(0.335, -0.06), (0.44, -0.045), (0.44, 0.045), (0.335, 0.06)], 0, -PT)   # …under the camera…
    for sy in (1, -1):
        cut("frame_bottom", slot(-0.335, sy * 0.055, 0.15, 0.045), 0, -PT)       # …under the video transmitter…
        cut("frame_bottom", slot(0, sy * 0.172, 0.17, 0.028), 0, -PT)            # …and a slot each side for a strap
        cut("frame_bottom", rect(sum(CAM_TAB) / 2, sy * CAM_Y, CAM_TAB[1] - CAM_TAB[0] + 0.004, 0.024), 0, -PT)   # the camera plates' tabs go in here
        notch = [(RX_X + 0.02, TAIL_HW), (RX_X + 0.02, 0.078), (RX_X - 0.02, 0.078), (RX_X - 0.02, TAIL_HW)]     # notches for the receiver's tie
        flat("frame_bottom", "seam", [(x, sy * y) for x, y in notch], LIFT, closed=False)
        flat("frame_bottom", "rivet", [(-0.13, sy * 0.195), (-0.235, sy * 0.195)], -PT - LIFT, closed=False)
        flat("frame_bottom", "rivet", [(0.13, sy * 0.195), (0.235, sy * 0.195)], -PT - LIFT, closed=False)
    d = det("frame_bottom")
    for sx in (1, -1):
        for sy in (1, -1):                                                       # nuts on the arm bolts
            hexhead(d, (sx * EAR[0], sy * EAR[1], 0), UP, 0.024, 0.02)
            ring("frame_bottom", "panel", (sx * EAR[0], sy * EAR[1], LIFT), 0.036, n=10)

    # The arms: carbon, in an X under the bottom plate. Drawn along (r, s): r out from the middle, s across.
    ARM = ([(0.020, -0.006), (0.095, -0.085), (0.42, -0.085), (0.86, -0.058), (0.945, -0.066)]
           + [(RM + PAD_R * math.cos(D(a)), PAD_R * math.sin(D(a))) for a in (-142 + 284 * k / 18 for k in range(19))]
           + [(0.945, 0.066), (0.86, 0.058), (0.42, 0.085), (0.095, 0.085), (0.020, 0.006)])
    ZW = -PT + 0.0075                                                            # motor wires lie on the arm
    for tag, (sx, sy) in CORNERS.items():
        name = f"arm_{tag}"
        u = Vector((sx * MX, sy * MY, 0)) / RM
        v = Vector((-u.y, u.x, 0))
        A = lambda r, s, z=0.0, u=u, v=v: u * r + v * s + Vector((0, 0, z))
        add(name, lambda bm, A=A: prism(bm, [(A(r, s).x, A(r, s).y) for r, s in ARM], AT, "XY", -PT - AT), (sx * 0.42, sy * 0.40, -0.12))
        for z in (-PT + LIFT, -PT - AT - LIFT):                                  # chamfered edge
            line(name, "panel", [A(r, s, z) for r, s in inset(ARM, 0.013)], closed=True)
        d = det(name)
        for z in (-PT + 0.001, -PT - AT - 0.001):
            hole(name, A(RM, 0, z), 0.04, 10)                                    # clearance for the motor shaft
            hole(name, (sx * STACK, sy * STACK, z), 0.018, 6)                    # stack bolt
        for k in range(4):                                                       # motor bolts: holes in the pad, heads underneath
            at = (RM + MOTOR_BOLT * math.cos(D(45 + 90 * k)), MOTOR_BOLT * math.sin(D(45 + 90 * k)))
            hole(name, A(*at, -PT + 0.001), 0.014, 6)
            hexhead(d, A(*at, -PT - AT), DOWN, 0.021, 0.016)
        ring(name, "seam", A(RM, 0, -PT - AT - LIFT), 0.04, n=10)
        hexhead(d, A(EAR_AT, 0, -PT - AT), DOWN, 0.026, 0.02)                    # head of the outer arm bolt
        line(name, "rivet", [A(0.47, 0, -PT - AT - LIFT), A(0.86, 0, -PT - AT - LIFT)])
        # three motor wires along the arm, up over the plate's ear to the speed controller's pads
        ends = sorted((A(0.45, 0.02 * j).x, j) for j in (-1, 0, 1))
        for (_, j), px in zip(ends, sorted(sx * x for x in PAD_X)):
            pad = Vector((px, sy * PAD_Y, ZPAD))
            sweep(d, [A(1.02, 0.02 * j, ZW), A(0.535, 0.02 * j, ZW), A(0.49, 0.02 * j, 0.012), A(0.44, 0.02 * j, 0.05),
                      pad + Vector((0, sy * 0.045, 0.024)), pad + Vector((0, sy * 0.004, 0.002))], 0.0075, 8)
        for r, hw in ((0.60, 0.074), (0.80, 0.062)):                             # zip ties round arm and wires
            band(d, A(r, 0, -PT - AT / 2 + 0.008), v, UP, u, hw + 0.001, AT / 2 + 0.009, 0.022, 0.004)
            box(d, (0.026, 0.022, 0.016), A(r, hw * 0.5, -PT + 0.024), (0, 0, math.atan2(u.y, u.x)))

    # ================================================================ frame: what stands on the bottom plate
    # Standoffs: aluminium pillars between the plates. Twelve flats stand for the knurling, a ring ends it.
    def standoffs(bm):
        for x, y in POSTS:
            cyl(bm, 0.027, GAP, (x, y, GAP / 2), "Z", 12)
    add("standoffs", standoffs, (0, 0, 0.38))
    for x, y in POSTS:
        for z in (0.035, GAP - 0.035):
            ring("standoffs", "panel", (x, y, z), 0.0283, n=12)

    # Camera plates: two carbon side plates, tabbed into both centre plates, that carry the camera and guard its lens.
    T0, T1 = CAM_TAB
    SIDE = [(0.32, 0), (T0, 0), (T0, -PT + 0.004), (T1, -PT + 0.004), (T1, 0), (0.515, 0), (0.59, 0.022), (0.642, 0.075),
            (0.648, 0.13), (0.618, 0.215), (0.575, GAP), (T1, GAP), (T1, ZTOP - 0.003), (T0, ZTOP - 0.003), (T0, GAP), (0.32, GAP)]
    WINDOWS = ([(0.50, 0.028), (0.578, 0.045), (0.618, 0.085), (0.622, 0.118), (0.555, 0.082)],   # lightening, low in the nose…
               [(0.50, 0.222), (0.592, 0.222), (0.572, 0.254), (0.50, 0.254)])                    # …and high
    TILT_SLOT = ([(CAM_X + 0.087 * math.cos(D(a)), CAM_Z + 0.087 * math.sin(D(a))) for a in range(165, 236, 14)]
                 + [(CAM_X + 0.063 * math.cos(D(a)), CAM_Z + 0.063 * math.sin(D(a))) for a in range(235, 164, -14)])

    def cam_plates(bm):
        for sy in (1, -1):
            prism(bm, SIDE, 0.02, "XZ", sy * CAM_Y)
    add("cam_plates", cam_plates, (0.15, 0, 0.4))
    for sy in (1, -1):
        out = sy * (CAM_Y + 0.01)
        line("cam_plates", "panel", [(x, out + sy * LIFT, z) for x, z in inset(SIDE[5:11] + [(0.33, GAP), (0.33, 0)], 0.012)], closed=True)
        for shape in WINDOWS + (TILT_SLOT,):
            for y, way in ((out, sy), (out - sy * 0.02, -sy)):                   # on both faces of the plate
                dark("cam_plates", [(x, y + way * 0.001, z) for x, z in shape])
                line("cam_plates", "seam", [(x, y + way * LIFT, z) for x, z in shape], closed=True)
        hole("cam_plates", (CAM_X, out + sy * 0.001, CAM_Z), 0.013, 8, "Y")       # pivot screw

    # ================================================================ the stack
    def octagon(hx, hy, c):
        return [(hx, c - hy), (hx, hy - c), (hx - c, hy), (c - hx, hy), (-hx, hy - c), (-hx, c - hy), (c - hx, -hy), (hx - c, -hy)]

    HOLES = [(sx * STACK, sy * STACK) for sx in (1, -1) for sy in (1, -1)]

    # Speed controller: four in one, low in the stack on nylon spacers.
    ZE = ZESC + BT                                                               # its component side
    PWR = (-0.03, 0.025)                                                         # battery pads along the right edge (x)
    add("esc", lambda bm: prism(bm, octagon(ESC_HX, ESC_HY, 0.03), BT, "XY", ZESC), (0, 0, 0.36))
    d = det("esc")
    for x, y in HOLES:
        cyl(d, 0.023, ZESC, (x, y, ZESC / 2), "Z", 8)                            # spacer down to the plate
        cyl(d, 0.027, BT + 0.012, (x, y, ZESC + BT / 2), "Z", 8)                 # rubber grommet
    for sx in (1, -1):
        for sy in (1, -1):
            for x in (0.055, 0.105, 0.155):                                      # MOSFETs: two rows of three for each motor
                for y in (0.045, 0.10):
                    box(d, (0.042, 0.036, 0.012), (sx * x, sy * y, ZE + 0.006))
                    flat("esc", "panel", [(sx * (x - 0.021), sy * (y + 0.008)), (sx * (x + 0.021), sy * (y + 0.008))], ZE + 0.012 + LIFT, closed=False)   # drain tab
            flat("esc", "panel", rect(sx * 0.105, sy * 0.0725, 0.156, 0.105), ZE + LIFT)
            box(d, (0.10, 0.03, 0.006), (sx * PAD_X[1], sy * PAD_Y, ZE + 0.003)) # motor pads
            for x in (0.0925, 0.1275):
                flat("esc", "panel", [(sx * x, sy * 0.181), (sx * x, sy * 0.209)], ZPAD + LIFT, closed=False)
            flat("esc", "rivet", [(sx * 0.035, sy * 0.073), (sx * 0.175, sy * 0.073)], ZE + LIFT, closed=False)   # gate resistors
    box(d, (0.05, 0.05, 0.012), (0, 0.02, ZE + 0.006))                           # its microcontroller
    flat("esc", "panel", rect(0, 0.02, 0.036, 0.036), ZE + 0.012 + LIFT)
    box(d, (0.03, 0.05, 0.016), (0, -0.07, ZE + 0.008))                          # current shunt
    for y in (0.085, 0.135, -0.14):
        box(d, (0.03, 0.022, 0.01), (0, y, ZE + 0.005))                          # gate drivers, regulator
    box(d, (0.04, 0.05, 0.028), (-0.17, 0, ZE + 0.014))                          # harness to the flight controller…
    ribbon(d, fillet([(-0.19, 0, ZE + 0.016), (-0.232, 0, ZE + 0.02), (-0.232, 0, ZFC + BT + 0.016), (-0.176, 0, ZFC + BT + 0.016)], 0.02, 3), (0, 1, 0), 0.044, 0.006)
    flat("esc", "panel", inset(octagon(ESC_HX, ESC_HY, 0.03), 0.008), ZE + LIFT)
    flat("esc", "rivet", [(0.188, -0.06), (0.188, 0.06)], ZE + LIFT, closed=False)
    for sx in (1, -1):                                                           # underneath: the other half of each bank, and the edge
        for sy in (1, -1):
            flat("esc", "panel", rect(sx * 0.105, sy * 0.0725, 0.156, 0.105), ZESC - LIFT)
            flat("esc", "rivet", [(sx * 0.04, sy * 0.0725), (sx * 0.17, sy * 0.0725)], ZESC - LIFT, closed=False)
    flat("esc", "panel", inset(octagon(ESC_HX, ESC_HY, 0.03), 0.008), ZESC - LIFT)
    # the big capacitor, on its two leads in front of the board
    cyl(d, 0.05, 0.17, (0.258, -0.015, 0.058), "Y", 14)
    ring("esc", "panel", (0.258, 0.045, 0.058), 0.0508, "Y", 14)
    line("esc", "panel", [(0.258 - 0.03, -0.1005, 0.058), (0.258 + 0.03, -0.1005, 0.058)])       # vent score on its end
    line("esc", "panel", [(0.258, -0.1005, 0.058 - 0.03), (0.258, -0.1005, 0.058 + 0.03)])
    for z, y in ((0.076, 0.085), (0.04, 0.118)):
        box(d, (0.02, 0.022, 0.006), (0.19, y, ZE + 0.003))
        sweep(d, fillet([(0.258, 0.07, z), (0.258, y, z), (0.215, y, ZE + 0.012), (0.19, y, ZE + 0.006)], 0.012, 1), 0.005, 5)
    # the battery lead: two heavy wires up the side to a two-pin connector
    for x, z in zip(PWR, (PLUG[2] - 0.032, PLUG[2] + 0.032)):
        box(d, (0.042, 0.034, 0.008), (x, -0.192, ZE + 0.004))
        sweep(d, fillet([(x, -0.196, ZE + 0.012), (x, PLUG_Y, ZE + 0.022), (x, PLUG_Y, z), (PLUG[0] + 0.06, PLUG_Y, z)], 0.035, 3), 0.017, 8)
    box(d, (0.12, 0.075, 0.15), PLUG)
    for dz in (-0.032, 0.032):                                                   # its two sockets
        hole("esc", (PLUG[0] - 0.061, PLUG[1], PLUG[2] + dz), 0.017, 8, "X")
    for sy in (1, -1):                                                           # grip ribs on the connector
        for x in (-0.03, 0, 0.03):
            line("esc", "panel", [(PLUG[0] + x, PLUG[1] + sy * (0.0375 + LIFT), PLUG[2] - 0.06), (PLUG[0] + x, PLUG[1] + sy * (0.0375 + LIFT), PLUG[2] + 0.06)])

    # Flight controller: home-made, built round an ESP32 module.
    ZT = ZFC + BT                                                                # its component side
    MOD = (0.0, 0.19, 0.0725)                                                    # the module: rear edge, front edge (x), half width
    IMU = (-0.045, 0.0)                                                          # the IMU, as near the middle of the board as the module allows
    add("fc", lambda bm: prism(bm, octagon(FC_H, FC_H, 0.025), BT, "XY", ZFC), (0, 0, 0.50))
    d = det("fc")
    top = lambda pts, lift=0.0, closed=False, kind="panel": flat("fc", kind, pts, ZT + lift + LIFT, closed)
    for x, y in HOLES:
        cyl(d, 0.03, BT + 0.016, (x, y, ZFC + BT / 2), "Z", 8)                   # rubber grommet at each corner
        cyl(d, 0.02, ZFC - ZE - 0.014, (x, y, (ZFC + ZE) / 2 - 0.001), "Z", 8)   # spacer down to the speed controller
    # the ESP32 module: its own little board, a shield can over the chip, and a printed antenna at the front
    CAN = (0.12, 0.125, 0.024)                                                   # the can: length, width, height
    can_x = MOD[0] + 0.006 + CAN[0] / 2
    box(d, (MOD[1] - MOD[0], 2 * MOD[2], 0.008), ((MOD[0] + MOD[1]) / 2, 0, ZT + 0.004))
    box(d, CAN, (can_x, 0, ZT + 0.008 + CAN[2] / 2))
    top(rect(can_x, 0, CAN[0] - 0.015, CAN[1] - 0.015), 0.008 + CAN[2], True)
    top(rect(can_x + 0.015, -0.014, 0.055, 0.034), 0.008 + CAN[2], True)
    ring("fc", "panel", (can_x - CAN[0] / 2 + 0.018, CAN[1] / 2 - 0.02, ZT + 0.008 + CAN[2] + LIFT), 0.006, n=6)
    xa, xb = MOD[1] - 0.043, MOD[1] - 0.005                                      # the antenna: a meander between these two
    zig = [(xa - 0.013, 0.058)]
    for k in range(7):
        zig += [(xb if k % 2 == 0 else xa, 0.058 - 0.018 * k), (xb if k % 2 == 0 else xa, 0.04 - 0.018 * k)]
    top(zig, 0.008, kind="seam")
    top([(xa - 0.013, 0.04), (xa, 0.04)], 0.008, kind="seam")                    # its second feed
    for sy in (1, -1):                                                           # castellated pads along its edges
        top([(MOD[0] + 0.006, sy * (MOD[2] - 0.004)), (MOD[0] + 0.126, sy * (MOD[2] - 0.004))], 0.008, kind="rivet")
        for k in range(10):
            top([(MOD[0] + 0.008 + 0.0127 * k, sy * MOD[2]), (MOD[0] + 0.008 + 0.0127 * k, sy * (MOD[2] - 0.008))], 0.008)
    top([(MOD[0] + 0.0025, -0.055), (MOD[0] + 0.0025, 0.055)], 0.008, kind="rivet")
    for k in range(-4, 5):
        top([(MOD[0], 0.0127 * k), (MOD[0] + 0.006, 0.0127 * k)], 0.008)
    top(rect((MOD[0] + MOD[1]) / 2, 0, MOD[1] - MOD[0] + 0.012, 2 * MOD[2] + 0.012), 0, True)
    # the rest of the board
    box(d, (0.04, 0.04, 0.012), (*IMU, ZT + 0.006))                              # IMU
    top(rect(*IMU, 0.028, 0.028), 0.012, True)
    ring("fc", "panel", (IMU[0] - 0.012, IMU[1] + 0.012, ZT + 0.012 + LIFT), 0.0035, n=6)
    box(d, (0.026, 0.026, 0.012), (-0.045, 0.095, ZT + 0.006))                   # barometer, with its port
    hole("fc", (-0.045, 0.095, ZT + 0.013), 0.005, 6)
    box(d, (0.09, 0.075, 0.032), (-0.06, -0.155, ZT + 0.016))                    # USB socket over the right edge
    usb = [(-0.06 + x, -0.1925, ZT + 0.016 + z) for x, z in slot(0, 0, 0.07, 0.016, 2)]
    dark("fc", [(x, y - 0.001, z) for x, y, z in usb])
    line("fc", "seam", [(x, y - LIFT, z) for x, y, z in usb], closed=True)
    top([(-0.1, -0.135), (-0.02, -0.135)], 0.032, kind="rivet")
    box(d, (0.035, 0.055, 0.028), (-0.16, 0, ZT + 0.014))                        # socket for the speed controller's harness
    box(d, (0.06, 0.03, 0.026), (-0.07, 0.158, ZT + 0.013))                      # socket for the receiver
    box(d, (0.10, 0.02, 0.018), (0.075, 0.105, ZT + 0.009))                      # pin header
    for k in range(5):
        box(d, (0.006, 0.006, 0.05), (0.035 + 0.02 * k, 0.105, ZT + 0.034))
    for x in (0.045, 0.095):                                                     # boot and reset buttons
        box(d, (0.032, 0.026, 0.014), (x, -0.108, ZT + 0.007))
        ring("fc", "panel", (x, -0.108, ZT + 0.014 + LIFT), 0.008, n=6)
    box(d, (0.04, 0.035, 0.014), (-0.115, 0.075, ZT + 0.007))                    # regulator and its inductor
    box(d, (0.04, 0.04, 0.022), (-0.118, -0.06, ZT + 0.011))
    for x, y in ((-0.005, 0.09), (-0.005, 0.108), (-0.09, 0.03), (-0.09, -0.02), (0.0, -0.09), (-0.03, -0.09), (-0.15, 0.07), (-0.15, -0.075), (0.145, -0.108)):
        box(d, (0.016, 0.01, 0.008), (x, y, ZT + 0.004))                         # small parts
    for y in (-0.018, -0.006, 0.006, 0.018):                                     # SPI from the module to the IMU
        top([(MOD[0] - 0.006, y), (IMU[0] + 0.02, y)])
    i2c_run = [(MOD[0] - 0.006, 0.052), (MOD[0] - 0.014, 0.052), (-0.036, 0.074), (-0.036, 0.082)]    # I2C from the module to the barometer
    usb_run = [(-0.053, -0.118), (-0.053, -0.062), (-0.041, -0.05), (MOD[0] - 0.006, -0.05)]   # the USB pair, from the socket to the module
    for pair in (i2c_run, usb_run):
        top(pair)
        top(offset2(pair, 0.011))
    for x in (-0.085, -0.07, -0.055):                                            # from the receiver's socket to its vias
        top([(x, 0.143), (x, 0.126)])
    top([(-0.092, 0.122), (-0.048, 0.122)], kind="rivet")
    top([(0.02, -0.13), (0.125, -0.13)], kind="rivet")                           # test pads
    for k in range(5):                                                           # from the module out to the pin header
        top([(MOD[0] + 0.02 + 0.012 * k, MOD[2] + 0.006), (MOD[0] + 0.02 + 0.012 * k, 0.082 + 0.002 * k), (0.035 + 0.02 * k, 0.094)])
    top([(0.045, -0.094), (0.045, -MOD[2] - 0.006)])                             # the two buttons' lines
    top([(0.095, -0.094), (0.095, -MOD[2] - 0.006)])
    top([(-0.135, -0.03), (-0.135, 0.055)], kind="rivet")                        # vias by the harness socket
    for sy in (1, -1):                                                           # supply, from the harness socket to regulator and inductor
        top([(-0.15, sy * 0.0275), (-0.15, sy * 0.064)])
    top([(-0.142, 0.07), (-0.135, 0.07)])
    top([(-0.142, -0.075), (-0.138, -0.075)])
    for x, y in HOLES:
        ring("fc", "panel", (x, y, ZT + LIFT), 0.04, n=8)
    top(inset(octagon(FC_H, FC_H, 0.025), 0.008), 0, True)
    flat("fc", "panel", inset(octagon(FC_H, FC_H, 0.025), 0.008), ZFC - LIFT)    # underneath: the edge, a memory chip, the module's vias
    flat("fc", "panel", rect(-0.07, 0.03, 0.07, 0.05), ZFC - LIFT)
    for y in (-0.045, 0.045):
        flat("fc", "rivet", [(MOD[0] + 0.01, y), (MOD[0] + 0.11, y)], ZFC - LIFT, closed=False)
    flat("fc", "rivet", [(-0.13, -0.09), (-0.02, -0.09)], ZFC - LIFT, closed=False)

    # Stack bolts: up from under the arms, through both plates' worth of carbon and both boards…
    def stack_bolts(bm):
        for x, y in HOLES:
            hexbolt(bm, Vector((x, y, -PT - AT)), DOWN, 0.03, 0.028, 0.014, ZT + 0.044 + PT + AT)
    add("stack_bolts", stack_bolts, (0, 0, -0.7), spin=1.0, w=0.55)
    for x, y in HOLES:                                                           # thread
        for side in (1, -1):
            line("stack_bolts", "rivet", [(x + side * 0.0148, y, ZFC - 0.04), (x + side * 0.0148, y, ZT + 0.042)])

    # …and the lock nuts that hold the stack down on its grommets.
    def stack_nuts(bm):
        for x, y in HOLES:
            hexhead(bm, (x, y, ZT + 0.008), UP, 0.03, 0.03)
    add("stack_nuts", stack_nuts, (0, 0, 0.62), spin=1.0, w=0.55)
    for x, y in HOLES:                                                           # the bore, seen until the bolt is in it
        for z in (ZT + 0.007, ZT + 0.039):
            hole("stack_nuts", (x, y, z), 0.015, 6)

    # ================================================================ motors
    # Outrunners: a base with four lugs, the stator showing dark under and through the bell, the bell, the shaft.
    ZA = -PT                                                                     # they sit on the arms
    for tag, (sx, sy) in CORNERS.items():
        name = f"motor_{tag}"
        c = Vector((sx * MX, sy * MY, 0))
        a0 = math.atan2(sy * MY, sx * MX)                                        # the arm's direction
        polar = lambda r, a, z, c=c, a0=a0: c + Vector((r * math.cos(a0 + a), r * math.sin(a0 + a), z))

        def motor(bm, c=c, a0=a0, polar=polar):
            cyl(bm, 0.086, 0.03, c + Vector((0, 0, ZA + 0.015)), "Z", 18)        # base…
            for k in range(4):                                                   # …with a lug for each mounting bolt
                box(bm, (0.085, 0.05, 0.022), polar(0.092, D(45 + 90 * k), ZA + 0.011), (0, 0, a0 + D(45 + 90 * k)))
            prof = ((BELL_R, 0.022), (BELL_R, BELL_TOP - 0.03), (0.123, BELL_TOP), (0.094, BELL_TOP), (0.094, BELL_TOP - 0.016), (0.122, 0.022))
            skin(bm, [[polar(r, 2 * math.pi * k / 20, z) for k in range(20)] for r, z in prof], loop=True)   # bell: flux ring, aluminium top
            cyl(bm, 0.05, 0.043, c + Vector((0, 0, BELL_TOP - 0.0135)), "Z", 16) # hub
            for k in range(6):                                                   # spokes
                box(bm, (0.062, 0.03, 0.014), polar(0.07, D(60 * k), BELL_TOP - 0.007), (0, 0, a0 + D(60 * k)))
            cyl(bm, 0.025, 0.135, c + Vector((0, 0, BELL_TOP + 0.0675)), "Z", 16)    # shaft
        add(name, motor, (0, 0, 0.42))
        cyl(drk(name), 0.112, BELL_TOP - 0.03, c + Vector((0, 0, (BELL_TOP - 0.02) / 2)), "Z", 12)   # stator, seen under the bell and through its top
        d = det(name)
        for k in range(9):                                                       # windings
            box(d, (0.05, 0.04, 0.02), polar(0.08, D(20 + 40 * k), BELL_TOP - 0.024), (0, 0, a0 + D(20 + 40 * k)))
        box(d, (0.03, 0.075, 0.02), polar(0.088, math.pi, ZA + 0.012), (0, 0, a0))    # where the wires leave the base
        ring(name, "panel", c + Vector((0, 0, BELL_TOP - 0.03)), BELL_R + 0.001, n=20, phase=a0)   # joint between flux ring and bell top
        ring(name, "panel", c + Vector((0, 0, 0.036)), BELL_R + 0.001, n=20, phase=a0)   # …and the edge of the magnets
        ring(name, "panel", c + Vector((0, 0, BELL_TOP + 0.008 + LIFT)), 0.036, n=10)
        for k in range(4):                                                       # underneath: a threaded hole in each lug, and the bearing
            hole(name, polar(MOTOR_BOLT, D(45 + 90 * k), ZA - 0.001), 0.012, 6)
        ring(name, "seam", c + Vector((0, 0, ZA - LIFT)), 0.034, n=10)

    # ================================================================ camera
    # FPV camera between the side plates, tilted up. Drawn along its lens (a), sideways (y) and up across the lens (w).
    cam_u = Vector((math.cos(CAM_TILT), 0, math.sin(CAM_TILT)))
    cam_w = Vector((-math.sin(CAM_TILT), 0, math.cos(CAM_TILT)))
    C = lambda a, y=0.0, w=0.0: Vector((CAM_X, y, CAM_Z)) + cam_u * a + cam_w * w
    TILTED = (0, -CAM_TILT, 0)

    def camera(bm):
        box(bm, (0.13, 0.19, 0.19), C(0), TILTED)                                # body
        box(bm, (0.012, 0.18, 0.18), C(-0.071), TILTED)                          # its board, at the back
        sweep(bm, [C(0.065), C(0.10)], 0.078, 16)                                # lens mount
        sweep(bm, [C(0.10), C(0.162)], 0.06, 16)                                 # barrel
        sweep(bm, [C(0.162), C(0.187)], 0.07, 16)                                # front ring
    add("camera", camera, (0.62, 0, 0.5))
    dark("camera", circle(C(0.188), 0.054, cam_u, 16))                           # lens
    ring("camera", "seam", C(0.1885), 0.054, cam_u, 16)
    ring("camera", "panel", C(0.1885), 0.03, cam_u, 10)
    ring("camera", "panel", C(0.13), 0.0612, cam_u, 16)                          # focus ring
    line("camera", "panel", [C(0.0655, sy * 0.08, sw * 0.08) for sy, sw in ((1, 1), (-1, 1), (-1, -1), (1, -1))], closed=True)
    for y in (-0.05, 0, 0.05):                                                   # vents in the top of the body
        line("camera", "panel", [C(-0.035, y, 0.095 + LIFT), C(0.035, y, 0.095 + LIFT)])
    line("camera", "rivet", [C(-0.077 - LIFT, -0.07, 0.06), C(-0.077 - LIFT, 0.07, 0.06)])
    d = det("camera")
    box(d, (0.018, 0.05, 0.03), C(-0.086, 0.05), TILTED)                         # socket, and the cable to the flight controller's header
    box(d, (0.045, 0.026, 0.024), (0.095, 0.105, ZT + 0.046))
    ribbon(d, fillet([(0.118, 0.105, ZT + 0.046), (0.20, 0.105, ZT + 0.046), (0.275, 0.085, 0.19), (0.33, 0.055, 0.125), C(-0.094, 0.05)], 0.03, 2), (0, 1, 0), 0.03, 0.006)
    for sy in (1, -1):                                                           # pivot screw and tilt screw, through each side plate
        hexhead(d, (CAM_X, sy * (CAM_Y + 0.01), CAM_Z), (0, sy, 0), 0.02, 0.012)
        hexhead(d, C(-0.075, sy * (CAM_Y + 0.01)), (0, sy, 0), 0.016, 0.012)

    # ================================================================ video transmitter
    # A board on four posts behind the stack, a finned heat spreader on its can, a coax pigtail to the antenna.
    def vtx(bm):
        box(bm, (0.18, 0.22, 0.014), (VX, 0, VZ + 0.007))                        # board
        box(bm, (0.13, 0.18, 0.012), (VX, 0, VZ + 0.02))                         # shield can
        box(bm, (0.13, 0.18, 0.008), (VX, 0, VZ + 0.03))                         # heat spreader…
        for k in range(7):                                                       # …and its fins
            box(bm, (0.13, 0.008, 0.016), (VX, -0.084 + 0.028 * k, VZ + 0.042))
    add("vtx", vtx, (0, 0, 0.45))
    d = det("vtx")
    for sx in (1, -1):
        for sy in (1, -1):                                                       # posts, and the screws into them
            cyl(d, 0.014, VZ, (VX + sx * 0.076, sy * 0.096, VZ / 2), "Z", 8)
            ring("vtx", "panel", (VX + sx * 0.076, sy * 0.096, VZ + 0.014 + LIFT), 0.008, n=6)
    box(d, (0.022, 0.07, 0.02), (VX + 0.0775, 0.03, VZ + 0.024))                 # socket, and its lead to the rear edge of the speed controller
    ribbon(d, [(VX + 0.088, 0.045, VZ + 0.026), (-ESC_HX - 0.022, 0.047, ZESC + BT + 0.012), (-ESC_HX + 0.004, 0.05, ZESC + BT + 0.003)], (0, 1, 0), 0.03, 0.005)
    box(d, (0.018, 0.018, 0.012), (VX + 0.0775, -0.04, VZ + 0.02))               # channel button
    cyl(d, 0.011, 0.018, (VX - 0.0775, 0.05, VZ + 0.023), "Z", 8)                # antenna socket, and the pigtail to the antenna mount
    sweep(d, fillet([(VX - 0.0775, 0.05, VZ + 0.03), (VX - 0.0775, 0.05, 0.125), (VX - 0.09, 0.02, 0.148), (POSTS[-1][0] + 0.022, 0, 0.15)], 0.02, 1), 0.008, 8)
    flat("vtx", "rivet", [(VX - 0.0775, -0.085), (VX - 0.0775, 0.02)], VZ + 0.014 + LIFT, closed=False)

    # ================================================================ receiver
    # A small board in its sleeve, tied to the bottom plate's tail; two whisker antennas in a V.
    def rx(bm):
        box(bm, (0.10, 0.15, 0.022), (RX_X, 0, 0.011))                           # the board, in heat-shrink
        box(bm, (0.028, 0.15, 0.034), (XTAIL + 0.016, 0, 0.017))                 # holder for the two antennas
    add("rx", rx, (-0.5, 0, 0.12))
    d = det("rx")
    for sy in (1, -1):
        base, way = Vector((XTAIL + 0.016, sy * 0.045, 0.03)), Vector((-0.21, sy * 0.32, 1.0)).normalized()
        sweep(d, [base, base + way * 0.37], 0.006, 8)                            # whisker: coax…
        sweep(d, [base + way * 0.36, base + way * 0.50], 0.011, 8)               # …and its active tip
    band(d, Vector((RX_X, 0, -0.0015)), Vector((0, 1, 0)), UP, Vector((1, 0, 0)), 0.079, 0.0245, 0.022, 0.004)   # the tie, through the tail's notches
    box(d, (0.022, 0.024, 0.014), (RX_X, 0.03, 0.033))
    ribbon(d, [(RX_X + 0.05, 0, 0.012), (RX_X + 0.07, 0, 0.004), (-0.27, 0, 0.004)], (0, 1, 0), 0.03, 0.005)    # lead, forward under the transmitter
    flat("rx", "panel", rect(RX_X + 0.028, -0.03, 0.03, 0.05), 0.022 + LIFT)
    flat("rx", "rivet", [(RX_X + 0.043, -0.06), (RX_X + 0.043, 0.06)], 0.022 + LIFT, closed=False)
    ring("rx", "panel", (RX_X - 0.03, 0.045, 0.022 + LIFT), 0.007, n=6)

    # ================================================================ video antenna
    # A stubby circularly polarised antenna on a printed mount clipped round the two rear standoffs.
    A0 = Vector((POSTS[-1][0], 0, 0.14))                                         # the middle of the mount
    HEAD = ((0.35, 0.03), (0.354, 0.096), (0.363, 0.105), (0.437, 0.105), (0.446, 0.096), (0.45, 0.04))   # the head: distance along, radius

    def antenna(bm):
        box(bm, (0.045, 0.33, 0.11), A0)                                         # mount: a bar…
        for sy in (1, -1):
            cyl(bm, 0.043, 0.11, (A0.x, sy * 0.165, A0.z), "Z", 12)              # …with a clip round each standoff…
        sweep(bm, [A0, A0 + AERIAL * 0.115], 0.04, 16)                           # …and a boss for the antenna
        sweep(bm, [A0 + AERIAL * 0.115, A0 + AERIAL * 0.14], 0.03, 6)            # connector nut
        sweep(bm, [A0 + AERIAL * 0.14, A0 + AERIAL * 0.355], 0.013, 16)          # stem
        sweep(bm, [A0 + AERIAL * s for s, _ in HEAD], lambda t: HEAD[round(t * (len(HEAD) - 1))][1], 18)
    add("vtx_antenna", antenna, (-0.35, 0, 0.7))
    ring("vtx_antenna", "seam", A0 + AERIAL * 0.40, 0.1058, AERIAL, 18)          # the two halves of the head
    back = A0.x - 0.0225 - LIFT
    line("vtx_antenna", "panel", [(back, sy * 0.11, A0.z + sz * 0.04) for sy, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))], closed=True)
    for sy in (1, -1):
        hole("vtx_antenna", (back + 0.0008, sy * 0.085, A0.z), 0.01, 6, "X")

    # ================================================================ frame: top plate
    half = [(XF - 0.05, 0.06), (XF, 0.085), (XF, HW - 0.06), (XF - 0.06, HW), (PLUG[0] + 0.08, HW), (PLUG[0] + 0.06, HW - 0.03),
            (PLUG[0] - 0.06, HW - 0.03), (PLUG[0] - 0.08, HW), (XR + 0.06, HW), (XR, HW - 0.06), (XR, 0.07), (XR + 0.03, 0.045)]
    TOP = half + [(x, -y) for x, y in reversed(half)]                            # notched for the lens, the antenna and (each side) the battery lead
    add("frame_top", lambda bm: prism(bm, TOP, TT, "XY", GAP), (0, 0, 0.75))
    for z in (ZTOP + LIFT, GAP - LIFT):                                          # chamfered edge
        flat("frame_top", "panel", inset(TOP, 0.013), z)
    for sy in (1, -1):
        cut("frame_top", slot(STRAP_X, sy * SLOT_Y, STRAP_W + 0.02, 0.026), ZTOP, GAP)   # slots for the battery strap
        cut("frame_top", rect(sum(CAM_TAB) / 2, sy * CAM_Y, CAM_TAB[1] - CAM_TAB[0] + 0.004, 0.024), ZTOP, GAP)   # the camera plates' tabs
    cut("frame_top", [(0.33, -0.05), (0.395, -0.035), (0.395, 0.035), (0.33, 0.05)], ZTOP, GAP)    # lightening, fore and aft of the pack
    cut("frame_top", [(-0.365, -0.06), (-0.365, 0.06), (-0.455, 0.04), (-0.455, -0.04)], ZTOP, GAP)
    for x, y in POSTS:
        hole("frame_top", (x, y, ZTOP + 0.001), 0.015, 6)
    box(det("frame_top"), (0.62, 0.30, 0.012), (BAT_X, 0, ZTOP + 0.006))         # non-slip pad for the pack
    flat("frame_top", "panel", rect(BAT_X, 0, 0.59, 0.27), ZTOP + 0.012 + LIFT)
    for k in range(-3, 4):
        flat("frame_top", "panel", [(BAT_X + 0.08 * k, -0.135), (BAT_X + 0.08 * k, 0.135)], ZTOP + 0.012 + LIFT, closed=False)

    # The screws that hold the top plate on the standoffs.
    def top_screws(bm):
        for x, y in POSTS:
            hexhead(bm, (x, y, ZTOP), UP, 0.022, 0.012)
    add("top_screws", top_screws, (0, 0, 0.85), spin=1.0, w=0.55)
    for x, y in POSTS:
        ring("top_screws", "panel", (x, y, ZTOP + LIFT), 0.029, n=8)

    # ================================================================ props
    # Three blades each, twisted and tapered. Neighbours turn opposite ways, so two are mirror images of the other two.
    BLADE = ((0.045, 0.07, 34), (0.10, 0.09, 33), (0.17, 0.122, 28), (0.25, 0.14, 22), (0.34, 0.14, 17.5), (0.43, 0.13, 14.5),
             (0.52, 0.115, 12.5), (0.585, 0.097, 11), (0.62, 0.072, 10.5), (PROP_R, 0.04, 10))    # radius, chord, pitch (degrees)
    SECTION = ((0.0, 0), (0.07, 1), (0.3, 1), (0.62, 1), (1.0, 0), (0.62, -1), (0.3, -1), (0.07, -1))   # round a section: where along the chord, which face
    ZH = BELL_TOP + 0.004                                                        # underside of the hub
    ZP = (ZH + HUB_TOP) / 2                                                      # the blades' plane

    def blade(bm, c, az, turn):
        """One blade, from root to tip, pointing along az. turn = 1 for a prop that turns anticlockwise seen from above."""
        out = Vector((math.cos(az), math.sin(az), 0))
        fwd = Vector((-math.sin(az), math.cos(az), 0)) * turn                    # the way the blade moves
        rings = []
        for r, chord, pitch in BLADE:
            along = fwd * math.cos(D(pitch)) + UP * math.sin(D(pitch))           # from trailing edge to leading edge
            lift = UP * math.cos(D(pitch)) - fwd * math.sin(D(pitch))
            mid = c + out * r + fwd * (0.012 - 0.04 * (r / PROP_R) ** 2) + Vector((0, 0, ZP))    # the tips are swept back a little
            rings.append([mid + along * ((0.42 - xi) * chord) + lift * ((0.2 * xi * (1 - xi) + face * naca(xi, 0.11)) * chord)
                          for xi, face in SECTION])
        skin(bm, rings)

    for tag, (sx, sy) in CORNERS.items():
        name = f"prop_{tag}"
        c = Vector((sx * MX, sy * MY, 0))

        def prop(bm, c=c, tag=tag):
            cyl(bm, HUB_R, HUB_TOP - ZH, c + Vector((0, 0, ZP)), "Z", 18)        # hub
            for k in range(3):
                blade(bm, c, D(PARKED[tag] + 120 * k), TURNS[tag])
        add(name, prop, (0, 0, 0.8))
        ring(name, "panel", c + Vector((0, 0, HUB_TOP + LIFT)), 0.045, n=12)

    def prop_nuts(bm):                                                           # flanged lock nuts
        for sx, sy in CORNERS.values():
            c = Vector((sx * MX, sy * MY, HUB_TOP))
            sweep(bm, [c, c + UP * 0.008], 0.05, 12)
            hexhead(bm, c + UP * 0.008, UP, 0.04, 0.032)
    add("prop_nuts", prop_nuts, (0, 0, 1.05), spin=1.0, w=0.55)
    for sx, sy in CORNERS.values():
        ring("prop_nuts", "panel", (sx * MX, sy * MY, HUB_TOP + 0.04 + LIFT), 0.031, n=10)   # nylon insert
        for z in (HUB_TOP - 0.001, HUB_TOP + 0.041):                             # the bore
            hole("prop_nuts", (sx * MX, sy * MY, z), 0.024, 8)

    # ================================================================ battery and strap
    def rounded(x, hw, z0, z1, rad, k=4):
        """A rounded-rectangle section across x: |y| <= hw, z from z0 to z1."""
        pts = []
        for cy, cz, a0 in ((hw - rad, z1 - rad, 0), (rad - hw, z1 - rad, 90), (rad - hw, z0 + rad, 180), (hw - rad, z0 + rad, 270)):
            pts += [Vector((x, cy + rad * math.cos(D(a0 + 90 * i / k)), cz + rad * math.sin(D(a0 + 90 * i / k)))) for i in range(k + 1)]
        return pts

    BX0, BX1 = BAT_X - BAT[0] / 2, BAT_X + BAT[0] / 2                            # its rear and front end
    BHW, BZ1 = BAT[1] / 2, BAT_Z + BAT[2]                                        # half width, top

    def battery(bm):
        skin(bm, [rounded(BX0, BHW - 0.028, BAT_Z + 0.028, BZ1 - 0.028, 0.03), rounded(BX0 + 0.024, BHW, BAT_Z, BZ1, 0.045),
                  rounded(BX1 - 0.024, BHW, BAT_Z, BZ1, 0.045), rounded(BX1, BHW - 0.028, BAT_Z + 0.028, BZ1 - 0.028, 0.03)])
    add("battery", battery, (0, 0, 0.95))
    for x in (BX0 + 0.07, BX1 - 0.07):                                           # where the shrink-wrap is folded over the ends
        line("battery", "panel", rounded(x, BHW + LIFT, BAT_Z - LIFT, BZ1 + LIFT, 0.045), closed=True)
    flat("battery", "panel", [(BX0 + 0.07, 0.035), (BX1 - 0.07, 0.035)], BZ1 + LIFT, closed=False)       # its seam, along the top
    flat("battery", "panel", rect(BX0 + 0.19, -0.055, 0.24, 0.15), BZ1 + LIFT)   # label
    flat("battery", "panel", rect(BX0 + 0.155, -0.055, 0.13, 0.1), BZ1 + LIFT)
    flat("battery", "panel", rect(BX1 - 0.09, -0.09, 0.09, 0.09), BZ1 + LIFT)    # warning panel
    flat("battery", "panel", [(BX1 - 0.135, -0.135), (BX1 - 0.045, -0.045)], BZ1 + LIFT, closed=False)
    for sy in (1, -1):
        side = ((BX1 - 0.16, BAT_Z + 0.08), (BX1 - 0.05, BAT_Z + 0.08), (BX1 - 0.05, BZ1 - 0.07), (BX1 - 0.16, BZ1 - 0.07))  # a second label, on each side
        line("battery", "panel", [(x, sy * (BHW + LIFT), z) for x, z in side], closed=True)
        line("battery", "panel", [(BX0 + 0.07, sy * (BHW + LIFT), BAT_Z + 0.06), (BX1 - 0.07, sy * (BHW + LIFT), BAT_Z + 0.06)])   # edge of the wrap's overlap
    flat("battery", "panel", [(BX0 + 0.07, -0.05), (BX1 - 0.07, -0.05)], BAT_Z - LIFT, closed=False)     # underneath: the wrap's other edge
    flat("battery", "panel", rect(BAT_X, 0.04, 0.3, 0.1), BAT_Z - LIFT)
    for k in (1, 2, 3):                                                          # the cells, at the front end
        line("battery", "panel", [(BX1 + LIFT, -0.13, BAT_Z + BAT[2] * k / 4), (BX1 + LIFT, 0.13, BAT_Z + BAT[2] * k / 4)])
    line("battery", "seam", [(BX0 - LIFT, -0.14, BZ1 - 0.1), (BX0 - LIFT, 0.14, BZ1 - 0.1)])     # the end the leads come out of
    d = det("battery")
    plug = Vector(PLUG) - Vector((0.12, 0, 0))                                   # its connector, mated to the speed controller's
    box(d, (0.12, 0.075, 0.15), plug)
    for dz in (-0.032, 0.032):                                                   # its two pins
        cyl(d, 0.012, 0.03, plug + Vector((0.07, 0, dz)), "X", 8)
    for z in (PLUG[2] - 0.032, PLUG[2] + 0.032):                                 # main lead: two heavy wires round the corner of the pack
        sweep(d, fillet([(BX0 + 0.005, -0.065, z), (BX0 - 0.062, -0.065, z), (BX0 - 0.062, PLUG_Y, z), (plug.x - 0.06, PLUG_Y, z)], 0.05, 3), 0.017, 8)
    ribbon(d, fillet([(BX0 + 0.005, 0.09, BZ1 - 0.09), (BX0 - 0.04, 0.09, BZ1 - 0.09), (BX0 - 0.04, 0.09, BZ1 + 0.014), (BX0 + 0.04, 0.09, BZ1 + 0.006),
                      (BX0 + 0.12, 0.09, BZ1 + 0.006)], 0.025, 3), (0, 1, 0), 0.05, 0.008)   # balance lead: a ribbon over the end, with its plug
    box(d, (0.045, 0.07, 0.03), (BX0 + 0.14, 0.09, BZ1 + 0.015))
    for sy in (1, -1):
        for x in (-0.03, 0, 0.03):
            line("battery", "panel", [(plug.x + x, PLUG[1] + sy * (0.0375 + LIFT), PLUG[2] - 0.06), (plug.x + x, PLUG[1] + sy * (0.0375 + LIFT), PLUG[2] + 0.06)])
    face = (PLUG[0] - 0.06, PLUG[1] - 0.0375 - LIFT)                             # where the two connectors meet
    line("battery", "seam", [(*face, PLUG[2] - 0.075), (*face, PLUG[2] + 0.075)])

    # The strap: round the pack and through the top plate's slots, with a buckle on top.
    SY, SZ0, SZ1 = BHW + 0.008, GAP - 0.007, BZ1 + 0.007                         # how far out it runs, its lowest and highest
    half = ([(0, SZ0)] + arc(SLOT_Y - 0.012, SZ0 + 0.012, 0.012, -90, 0, 4)      # under the plate, up through the slot…
            + [(SLOT_Y + 0.003, ZTOP + 0.012), (SY - 0.007, ZTOP + 0.034), (SY, ZTOP + 0.055)]    # …out round the pack's lower edge…
            + arc(SY - 0.05, SZ1 - 0.05, 0.05, 0, 90, 4) + [(0, SZ1)])           # …up its side and over the top
    loop = [Vector((STRAP_X, y, z)) for y, z in half] + [Vector((STRAP_X, -y, z)) for y, z in reversed(half[1:-1])]

    def strap(bm):
        rings = []
        for i, p in enumerate(loop):
            tan = (loop[(i + 1) % len(loop)] - loop[i - 1]).normalized()
            n = Vector((1, 0, 0)).cross(tan) * 0.005
            w = Vector((STRAP_W / 2, 0, 0))
            rings.append([p - w - n, p + w - n, p + w + n, p - w + n])
        skin(bm, rings, loop=True)
    add("strap", strap, (0, 0, 1.35))
    d = det("strap")
    box(d, (STRAP_W, 0.2, 0.007), (STRAP_X, 0.03, SZ1 + 0.0085))                 # its end, doubled back through the buckle
    for y in (-0.07, -0.105):                                                    # buckle
        box(d, (STRAP_W + 0.035, 0.012, 0.012), (STRAP_X, y, SZ1 + 0.011))
    for sx in (1, -1):
        box(d, (0.012, 0.047, 0.012), (STRAP_X + sx * (STRAP_W / 2 + 0.0115), -0.0875, SZ1 + 0.011))
        for sy in (1, -1):                                                       # stitching down its edges
            line("strap", "rivet", [(STRAP_X + sx * 0.04, sy * (SY + 0.005 + LIFT), ZTOP + 0.07), (STRAP_X + sx * 0.04, sy * (SY + 0.005 + LIFT), SZ1 - 0.06)])
    flat("strap", "rivet", [(STRAP_X - 0.04, 0.12), (STRAP_X + 0.04, 0.12)], SZ1 + 0.012 + LIFT, closed=False)
    flat("strap", "panel", rect(STRAP_X, 0.04, STRAP_W - 0.02, 0.1), SZ1 + 0.012 + LIFT)

    emit(P)
    return g
