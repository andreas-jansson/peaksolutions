"""The site's FPV drone: a low, faceted racing quad round a home-made ESP32 flight controller.

A tub and an upper shell with sharp chines, a dark canopy that ends in a visor over
the camera, two pointed side plates that guard the lens, arms that rise from the body and
drop to the motors, a blade under each motor to stand on, slim props with swept-back
tips, and two canted tail fins. The battery is inside, behind the stack. The boards are those of
drone.py (the older pages keep that one, whose parts their scripts know by name), made
a little smaller and set in this body. Everything is schematic.

The front (the camera) is along +X, left is +Y, up is +Z; z = 0 is the top of the arms at
the motors. The site turns prop_<corner> about the middle of motor_<corner>: each motor is
drawn symmetrically about its shaft, and TURNS says which way each prop is pitched to turn.
"""

from ..lib import *


def build():
    g = group("fpv")
    P = {}

    # ---------------------------------------------------------------- build order
    ORDER = ("frame_bottom", "esc", "fc", "stack_bolts", "stack_nuts", "vtx", "rx", "battery", "camera", "arm_fl", "arm_fr", "arm_rl", "arm_rr",
             "motor_fl", "motor_fr", "motor_rl", "motor_rr", "cam_plates", "body", "fins", "canopy", "body_screws",
             "prop_fl", "prop_fr", "prop_rl", "prop_rr", "prop_nuts")
    T_FIRST, FLIGHT = 0.12, 0.12                  # when the tub is seated; how long a part is on its way

    def add(name, shape, ex=(0, 0, 0), seq=None, **kw):
        i = ORDER.index(name)
        t1 = T_FIRST + (1.0 - T_FIRST) * i / (len(ORDER) - 1)
        P[name] = part(g, name, shape, ex, seq or ((max(0.0, t1 - FLIGHT) if i else 0.0), t1), **kw)

    # ---------------------------------------------------------------- dimensions
    MOTOR = {"fl": (0.86, 0.73), "fr": (0.86, -0.73), "rl": (-0.76, 0.83), "rr": (-0.76, -0.83)}    # narrower in front: an arrowhead
    TURNS = {"fl": 1, "fr": -1, "rl": -1, "rr": 1}    # which way each prop turns, seen from above: 1 = anticlockwise
    PARKED = {"fl": 22, "fr": 78, "rl": 55, "rr": 8}  # where each prop happens to have stopped, degrees
    LIFT = 0.0018                                 # lines are drawn this far off a surface
    # the boards, as in drone.py; settle() below makes them smaller and puts them in place
    STACK, PT, AT, BT, ZESC, ZFC = 0.1525, 0.025, 0.0, 0.016, 0.062, 0.165
    ESC_HX, ESC_HY, PAD_X, PAD_Y, FC_H = 0.20, 0.21, (0.075, 0.11, 0.145), 0.195, 0.18
    ZPAD = ZESC + BT + 0.006
    CAM_X, CAM_Z, CAM_TILT, VX, VZ, RX_X = 0.43, 0.145, D(20), -0.33, 0.04, -0.565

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

    def settle(owner, s, old, new):
        """A finished part and all that travels with it, s times the size, its point `old` at `new`."""
        old, new = Vector(old), Vector(new)
        f = lambda p: new + (p - old) * s
        P[owner].location = f(P[owner].location)
        for v in P[owner].data.vertices:
            v.co *= s
        for (name, kind), segs in LINES.items():
            if name == owner:
                segs[:] = [(f(a), f(b)) for a, b in segs]
        for reg in (DETAIL, DARK):
            for v in (reg[owner].verts if owner in reg else ()):
                v.co = f(v.co)

    # ================================================================ the body, as a surface
    # Half a cross-section runs from the middle of the top round to the middle of the bottom, over five flat faces:
    # top edge T, shoulder S, chine C (the widest), keel edge K. Each corner is a smooth curve along x.
    XS = (-1.00, -0.84, -0.56, -0.25, 0.06, 0.30, 0.55, 0.76, 0.92)
    CURVES = {  #      tail                                                    nose
        "tw": (0.022, 0.030, 0.044, 0.056, 0.060, 0.052, 0.036, 0.022, 0.008), "tz": (0.176, 0.202, 0.238, 0.256, 0.246, 0.208, 0.148, 0.094, 0.052),
        "sw": (0.066, 0.086, 0.122, 0.150, 0.158, 0.140, 0.102, 0.070, 0.034), "sz": (0.150, 0.166, 0.188, 0.200, 0.192, 0.163, 0.114, 0.070, 0.040),
        "cw": (0.086, 0.116, 0.174, 0.226, 0.246, 0.220, 0.160, 0.112, 0.058), "cz": (0.116, 0.104, 0.084, 0.068, 0.056, 0.045, 0.032, 0.022, 0.014),
        "kw": (0.048, 0.066, 0.100, 0.128, 0.134, 0.118, 0.082, 0.054, 0.022), "kz": (0.076, 0.040, -0.014, -0.046, -0.056, -0.052, -0.042, -0.030, -0.010)}
    F = {k: pchip(XS, v) for k, v in CURVES.items()}

    def corners(x):
        return [(0.0, F["tz"](x)), (F["tw"](x), F["tz"](x)), (F["sw"](x), F["sz"](x)), (F["cw"](x), F["cz"](x)), (F["kw"](x), F["kz"](x)), (0.0, F["kz"](x))]

    def S(x, u, sy=1, off=0.0):
        """A point of the body: u = 0 the middle of the top, 1 T, 2 S, 3 C, 4 K, 5 the middle of the bottom; `off` outside it."""
        c = corners(x)
        i = min(4, int(u))
        (ay, az), (by, bz) = c[i], c[i + 1]
        ln = math.hypot(by - ay, bz - az) or 1.0
        y, z = ay + (by - ay) * (u - i), az + (bz - az) * (u - i)
        return Vector((x, sy * (y - (bz - az) / ln * off), z + (by - ay) / ln * off))

    def on(owner, kind, pts, sy=1, off=LIFT, closed=False, n=1):
        """A line on the body, from (x, u) points."""
        path = []
        for (x0, u0), (x1, u1) in zip(pts, pts[1:] + (pts[:1] if closed else [])):
            path += [S(x0 + (x1 - x0) * k / n, u0 + (u1 - u0) * k / n, sy, off) for k in range(n)]
        line(owner, kind, path if closed else path + [S(*pts[-1], sy, off)], closed=closed)

    def slash(owner, pts, sy=1):
        """A dark opening in the body, from (x, u) points on one face, with a black edge."""
        dark(owner, [S(x, u, sy, 0.0012) for x, u in pts])
        on(owner, "seam", pts, sy, 0.0024, closed=True)

    WALL, FRONT, REAR = 0.012, 0.74, -0.98       # thickness of the shells; where they begin and end
    ALONG = stations(REAR, FRONT, 0.07)

    # ================================================================ tub: everything is built in it
    def tub(bm):
        rings = []
        for x in ALONG:
            k, c = S(x, 4), S(x, 3)
            c.z -= 0.004
            iw, cw = max(0.01, k.y - WALL * 0.6), c.y - WALL
            rings.append([Vector((x, c.y, c.z)), Vector((x, k.y, k.z)), Vector((x, -k.y, k.z)), Vector((x, -c.y, c.z)),
                          Vector((x, -cw, c.z)), Vector((x, -iw, k.z + WALL)), Vector((x, iw, k.z + WALL)), Vector((x, cw, c.z))])
        skin(bm, rings)
    add("frame_bottom", tub)
    for sy in (1, -1):
        on("frame_bottom", "panel", [(0.66, 3.35), (-0.84, 3.35)], sy, n=20)
        on("frame_bottom", "rivet", [(0.62, 3.2), (0.34, 3.2)], sy, n=6)
        on("frame_bottom", "rivet", [(-0.42, 3.2), (-0.84, 3.2)], sy, n=6)
        for x in (0.46, -0.10, -0.56):
            on("frame_bottom", "panel", [(x, 3.05), (x, 4), (x, 5)], sy)
        for k in range(4):                                                       # cooling slots along the keel, under the stack
            x = 0.21 - 0.075 * k
            slash("frame_bottom", [(x, 4.25), (x - 0.034, 4.25), (x - 0.060, 4.72), (x - 0.026, 4.72)], sy)
        on("frame_bottom", "panel", [(-0.17, 4.2), (-0.52, 4.2), (-0.52, 5)], sy)    # battery hatch
        on("frame_bottom", "panel", [(-0.17, 4.2), (-0.17, 5)], sy)
        hexhead(det("frame_bottom"), S(-0.195, 4.4, sy), DOWN, 0.012, 0.008)
        hexhead(det("frame_bottom"), S(-0.495, 4.4, sy), DOWN, 0.012, 0.008)

    # ================================================================ the stack
    def octagon(hx, hy, c):
        return [(hx, c - hy), (hx, hy - c), (hx - c, hy), (c - hx, hy), (-hx, hy - c), (-hx, c - hy), (c - hx, -hy), (hx - c, -hy)]

    HOLES = [(sx * STACK, sy * STACK) for sx in (1, -1) for sy in (1, -1)]

    # Speed controller: four in one, low in the stack on nylon spacers.
    ZE = ZESC + BT                                                               # its component side
    PWR = (-0.03, 0.025)                                                         # battery pads along the right edge (x)
    add("esc", lambda bm: prism(bm, octagon(ESC_HX, ESC_HY, 0.03), BT, "XY", ZESC), (0, 0, 0.16))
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

    # Flight controller: home-made, built round an ESP32 module.
    ZT = ZFC + BT                                                                # its component side
    MOD = (0.0, 0.19, 0.0725)                                                    # the module: rear edge, front edge (x), half width
    IMU = (-0.045, 0.0)                                                          # the IMU, as near the middle of the board as the module allows
    add("fc", lambda bm: prism(bm, octagon(FC_H, FC_H, 0.025), BT, "XY", ZFC), (0, 0, 0.56))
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
    add("stack_nuts", stack_nuts, (0, 0, 0.80), spin=1.0, w=0.55)
    for x, y in HOLES:                                                           # the bore, seen until the bolt is in it
        for z in (ZT + 0.007, ZT + 0.039):
            hole("stack_nuts", (x, y, z), 0.015, 6)
    settle("esc", 0.80, (0, 0, 0), (0.06, 0, -0.032))
    settle("fc", 0.80, (0, 0, 0), (0.06, 0, -0.032))
    settle("stack_bolts", 0.80, (0, 0, 0), (0.06, 0, -0.032))
    settle("stack_nuts", 0.80, (0, 0, 0), (0.06, 0, -0.032))

    # ================================================================ camera, video transmitter, receiver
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
    for sy in (1, -1):                                                           # pivot screws
        hexhead(d, (CAM_X, sy * 0.095, CAM_Z), (0, sy, 0), 0.022, 0.03)
    settle("camera", 0.52, (CAM_X, 0, CAM_Z), (0.690, 0, 0.028))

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
    box(d, (0.018, 0.018, 0.012), (VX + 0.0775, -0.04, VZ + 0.02))               # channel button
    settle("vtx", 0.72, (VX, 0, 0), (0.42, 0, -0.034))

    def rx(bm):
        box(bm, (0.10, 0.15, 0.022), (RX_X, 0, 0.011))                           # the board, in heat-shrink
        box(bm, (0.05, 0.10, 0.02), (RX_X - 0.012, 0, 0.03))                     # its shield can
    add("rx", rx, (-0.84, 0, 0.22))
    d = det("rx")
    box(d, (0.022, 0.05, 0.016), (RX_X + 0.04, 0, 0.03))
    for sy in (1, -1):                                                           # two leads, up to the antennas in the fins
        sweep(d, fillet([(RX_X - 0.02, sy * 0.055, 0.024), (RX_X - 0.01, sy * 0.07, 0.07), (RX_X + 0.08, sy * 0.075, 0.13)], 0.03, 2), 0.006, 6)
    flat("rx", "panel", rect(RX_X - 0.012, 0, 0.038, 0.085), 0.04 + LIFT)
    settle("rx", 0.78, (RX_X, 0, 0), (-0.775, 0, 0.045))

    # ================================================================ battery: a slim pack behind the stack
    BX0, BX1, BHW, BZ0, BZ1 = -0.665, -0.165, 0.092, -0.006, 0.160

    def rounded(x, hw, z0, z1, rad, k=3):
        pts = []
        for cy, cz, a0 in ((hw - rad, z1 - rad, 0), (rad - hw, z1 - rad, 90), (rad - hw, z0 + rad, 180), (hw - rad, z0 + rad, 270)):
            pts += [Vector((x, cy + rad * math.cos(D(a0 + 90 * i / k)), cz + rad * math.sin(D(a0 + 90 * i / k)))) for i in range(k + 1)]
        return pts

    def battery(bm):
        skin(bm, [rounded(BX0, BHW - 0.016, BZ0 + 0.016, BZ1 - 0.016, 0.018), rounded(BX0 + 0.015, BHW, BZ0, BZ1, 0.026),
                  rounded(BX1 - 0.015, BHW, BZ0, BZ1, 0.026), rounded(BX1, BHW - 0.016, BZ0 + 0.016, BZ1 - 0.016, 0.018)])
    add("battery", battery, (-0.30, 0, 0.62))
    for x in (BX0 + 0.05, BX1 - 0.05):
        line("battery", "panel", rounded(x, BHW + LIFT, BZ0 - LIFT, BZ1 + LIFT, 0.026), closed=True)
    flat("battery", "panel", rect((BX0 + BX1) / 2, 0, 0.26, 0.11), BZ1 + LIFT)
    d = det("battery")
    box(d, (0.05, 0.075, 0.05), (BX1 + 0.022, 0, 0.135))                         # its plug, towards the speed controller
    for y in (0.018, -0.018):
        sweep(d, fillet([(BX1 - 0.01, y, 0.10), (BX1 + 0.03, y, 0.085), (BX1 + 0.045, y, 0.05)], 0.02, 2), 0.010, 6)

    # ================================================================ arms, and the blade each motor stands on
    ARM_T = 0.046
    for tag, (mx, my) in MOTOR.items():
        name, sx, sy = f"arm_{tag}", math.copysign(1, mx), math.copysign(1, my)
        end = Vector((mx, my, -ARM_T / 2))
        root = Vector((0.13 if sx > 0 else -0.13, sy * 0.10, 0.030))
        out = Vector((0.235 if sx > 0 else -0.25, sy * 0.245, 0.044))            # where it leaves the body
        knee = out.lerp(end, 0.42) + Vector((0, 0, 0.064))
        way = (end - knee); way.z = 0; way.normalize()
        tip = end + way * 0.205
        path = [(root, 0.200, 0.056), (out, 0.210, 0.058), (out.lerp(knee, 0.55) + Vector((0, 0, 0.014)), 0.164, 0.054), (knee, 0.132, 0.050),
                (knee.lerp(end, 0.55) + Vector((0, 0, 0.006)), 0.104, 0.046), (end - way * 0.10, 0.092, ARM_T), (end + way * 0.10, 0.092, ARM_T), (tip, 0.006, 0.012)]

        def arm(bm, path=path, end=end, way=way):
            rings = []
            for i, (p, w, t) in enumerate(path):
                tan = path[min(i + 1, len(path) - 1)][0] - path[max(i - 1, 0)][0]
                tan.z = 0
                side = Vector((-tan.y, tan.x, 0)).normalized()
                rings.append([p + side * (w * a) + Vector((0, 0, t * b)) for a, b in ((0.5, 0), (0.24, 0.5), (-0.24, 0.5), (-0.5, 0), (-0.24, -0.5), (0.24, -0.5))])
            skin(bm, rings)
            cyl(bm, 0.118, ARM_T, end, "Z", 14)                                  # the pad under the motor
            keel = [(-0.125, -ARM_T / 2 + 0.004), (0.090, -ARM_T / 2 + 0.004), (0.165, -0.205), (0.128, -0.222)]   # the blade it stands on, swept outwards
            a = Vector((-way.y, way.x, 0)) * 0.010
            skin(bm, [[end + way * r + Vector((0, 0, z)) - a * f for r, z in keel] for f in (1,)] + [[end + way * r + Vector((0, 0, z)) + a for r, z in keel]])
        add(name, arm, (sx * 0.42, sy * 0.42, -0.06))
        d = det(name)
        for i, (r0, r1) in enumerate(((1, 2), (3, 4))):                          # long dark insets along the top of the arm
            (p0, w0, t0), (p1, w1, t1) = path[r0], path[r1]
            tan = p1 - p0; tan.z = 0
            side = Vector((-tan.y, tan.x, 0)).normalized()
            q0, q1 = p0.lerp(p1, 0.22 if i == 0 else 0.10), p0.lerp(p1, 0.94)
            pts = [q0 + side * w0 * 0.13, q1 + side * w1 * 0.12, q1 - side * w1 * 0.12, q0 - side * w0 * 0.13]
            dark(name, [p + Vector((0, 0, (t0 + t1) / 4 + 0.0016)) for p in pts])
            line(name, "seam", [p + Vector((0, 0, (t0 + t1) / 4 + 0.0030)) for p in pts], closed=True)
        for k in range(4):                                                       # motor bolts, from below
            a = math.atan2(way.y, way.x) + D(45 + 90 * k)
            hexhead(d, end + Vector((0.075 * math.cos(a), 0.075 * math.sin(a), -ARM_T / 2)), DOWN, 0.014, 0.010)
        ring(name, "panel", end + Vector((0, 0, ARM_T / 2 + LIFT)), 0.109, n=18)

    # ================================================================ motors: low and open
    BELL_R, BELL_TOP, PROP_R = 0.120, 0.112, 0.625
    for tag, (mx, my) in MOTOR.items():
        name, c = f"motor_{tag}", Vector((mx, my, 0))
        polar = lambda r, a, z, c=c: c + Vector((r * math.cos(a), r * math.sin(a), z))

        def motor(bm, c=c, polar=polar):
            cyl(bm, 0.100, 0.014, c + Vector((0, 0, 0.007)), "Z", 20)            # base
            prof = ((BELL_R, 0.018), (BELL_R, 0.092), (0.104, 0.112), (0.080, 0.112), (0.080, 0.100), (0.108, 0.086), (0.108, 0.018))
            skin(bm, [[polar(r, 2 * math.pi * k / 24, z) for k in range(24)] for r, z in prof], loop=True)     # bell, drawn in towards the top
            cyl(bm, 0.040, 0.036, c + Vector((0, 0, BELL_TOP - 0.014)), "Z", 16) # hub
            for k in range(8):                                                   # spokes
                box(bm, (0.052, 0.014, 0.012), polar(0.058, D(45 * k), BELL_TOP - 0.008), (0, 0, D(45 * k)))
            cyl(bm, 0.018, 0.100, c + Vector((0, 0, BELL_TOP + 0.05)), "Z", 12)  # shaft
        add(name, motor, (0, 0, 0.42))
        cyl(drk(name), 0.105, 0.078, c + Vector((0, 0, 0.052)), "Z", 16)         # stator, dark inside the bell
        ring(name, "panel", c + Vector((0, 0, 0.034)), BELL_R + 0.001, n=24)

    # ================================================================ camera plates: two pointed blades either side of the lens
    JAW = [(0.50, -0.022), (0.70, -0.040), (0.86, -0.036), (1.035, 0.004), (0.90, 0.030), (0.80, 0.034), (0.755, 0.074), (0.66, 0.098), (0.50, 0.090)]
    jy = lambda x: 0.100 - 0.030 * clamp((x - 0.60) / 0.44) - (0.0 if x > 0.6 else 0.0)

    def cam_plates(bm):
        for sy in (1, -1):
            skin(bm, [[Vector((x, sy * (jy(x) + t), z)) for x, z in JAW] for t in (-0.009, 0.009)])
    add("cam_plates", cam_plates, (0.62, 0, -0.22))
    for sy in (1, -1):
        rim = inset(JAW, 0.011)
        line("cam_plates", "panel", [(x, sy * (jy(x) + 0.009 + LIFT), z) for x, z in rim], closed=True)
        win = [(0.775, -0.022), (0.86, -0.020), (0.955, 0.001), (0.895, 0.014), (0.785, 0.016)]
        for t in (1, -1):
            dark("cam_plates", [(x, sy * (jy(x) + t * 0.0102), z) for x, z in win])
            line("cam_plates", "seam", [(x, sy * (jy(x) + t * 0.0114), z) for x, z in win], closed=True)

    # ================================================================ upper shell
    def shell(bm):
        rings = []
        for x in ALONG:
            c, s, t = S(x, 3), S(x, 2), S(x, 1)
            c.z += 0.004
            half = [c, s, t]
            inner = [Vector((x, c.y - WALL, c.z)), Vector((x, s.y - WALL * 0.95, s.z - WALL * 0.5)), Vector((x, max(0.006, t.y - WALL * 0.35), t.z - WALL))]
            m = lambda p: Vector((p.x, -p.y, p.z))
            rings.append(half + [m(p) for p in reversed(half)] + [m(p) for p in inner] + list(reversed(inner)))
        skin(bm, rings)
        for sy in (1, -1):                                                       # a scoop on each flank, drawn in to nothing at the back
            rings = []
            for x, o0, o1 in ((0.335, 0.044, 0.030), (0.30, 0.048, 0.034), (0.12, 0.040, 0.026), (-0.06, 0.018, 0.012), (-0.18, 0.001, 0.001)):
                rings.append([S(x, 2.14, sy, -0.006), S(x, 2.22, sy, o1), S(x, 2.74, sy, o0), S(x, 2.90, sy, -0.006)])
            skin(bm, rings)
    add("body", shell, (0, 0, 1.12))
    for sy in (1, -1):
        mouth = [S(0.3365, 2.20, sy, 0.001), S(0.3365, 2.26, sy, 0.025), S(0.3365, 2.70, sy, 0.037), S(0.3365, 2.82, sy, 0.001)]
        dark("body", mouth)
        line("body", "seam", [p + Vector((0.0012, 0, 0)) for p in mouth], closed=True)
        for k in range(4):                                                       # gills behind the canopy
            x = -0.235 - 0.075 * k
            slash("body", [(x, 1.16), (x - 0.036, 1.16), (x - 0.090, 1.86), (x - 0.054, 1.86)], sy)
        slash("body", [(0.715, 2.30), (0.715, 2.56), (0.50, 2.36), (0.47, 2.20)], sy)     # a narrow lamp each side of the nose
        on("body", "panel", [(-0.62, 0), (-0.62, 1), (-0.62, 2), (-0.62, 2.96)], sy)
        on("body", "panel", [(0.40, 1.9), (0.40, 2.96)], sy)
        on("body", "panel", [(-0.30, 2.0), (-0.30, 2.96)], sy)
        on("body", "panel", [(0.70, 2.86), (0.36, 2.86)], sy, n=5)
        on("body", "panel", [(-0.20, 2.86), (-0.90, 2.86)], sy, n=10)
        on("body", "rivet", [(-0.33, 2.78), (-0.60, 2.78)], sy, n=5)
        on("body", "rivet", [(-0.65, 1.5), (-0.88, 1.5)], sy, n=4)
    dark("body", [S(0.70, u, 1, -0.014) for u in (1, 2, 3)] + [S(0.70, u, -1, -0.014) for u in (3, 2, 1)])                 # the shadow behind the lens
    dark("body", [S(-0.905, u, 1, -0.012) for u in (1, 2, 3)] + [S(-0.905, u, -1, -0.012) for u in (3, 2, 1)])           # the outlet in the tail
    for k in range(3):
        z = F["cz"](-0.92) + 0.018 + 0.018 * k
        box(det("body"), (0.012, 0.142 - 0.018 * k, 0.005), (-0.915, 0, z))

    # ================================================================ canopy: dark, pointed at the back, a visor over the camera in front
    CX = (-0.17, -0.10, 0.02, 0.14, 0.26, 0.38, 0.50, 0.60, 0.70, 0.78, 0.86, 0.90)
    CU = (0.05, 0.62, 1.26, 1.62, 1.78, 1.84, 1.86, 1.86, 1.84, 1.80, 1.60, 1.00)       # how far down the side it reaches at each of these

    def canopy(bm):
        rings = []
        for x, ue in zip(CX, CU):
            us = [ue * k / 5 for k in range(6)] if ue < 1 else [0, 0.5, 1.0] + [1 + (ue - 1) * k / 3 for k in (1, 2, 3)]
            up = 0.010 * min(1, ue)
            top = [S(x, u, 1, up if k < 5 else 0.004) for k, u in enumerate(us)]
            low = [S(x, u, 1, -0.006 if x < 0.74 else -0.004) for u in us]
            m = lambda p: Vector((p.x, -p.y, p.z))
            rings.append(list(reversed(top[1:])) + [top[0]] + [m(p) for p in top[1:]] + [m(p) for p in reversed(low[1:])] + [low[0]] + low[1:])
        skin(bm, rings)
    add("canopy", canopy, (0.16, 0, 1.52))

    # ================================================================ tail fins
    CANT = D(34)

    def fins(bm):
        for sy in (1, -1):
            up = Vector((0, sy * math.sin(CANT), math.cos(CANT)))
            flat_ = Vector((0, sy * math.cos(CANT), -math.sin(CANT)))
            base = S(-0.70, 1.42, sy, -0.012)
            rings = []
            for h, le, te, t in ((0.0, 0.215, -0.150, 0.013), (0.13, 0.030, -0.235, 0.010), (0.235, -0.120, -0.300, 0.005)):
                c = le - te
                sec = [(le, 0), (le - 0.30 * c, t), (le - 0.72 * c, t * 0.8), (te, 0.0008), (te, -0.0008), (le - 0.72 * c, -t * 0.8), (le - 0.30 * c, -t)]
                rings.append([base + up * h + flat_ * y + Vector((x, 0, 0)) for x, y in sec])
            skin(bm, rings)
    add("fins", fins, (-0.38, 0, 1.24))
    for sy in (1, -1):
        up = Vector((0, sy * math.sin(CANT), math.cos(CANT)))
        side = Vector((0, sy * math.cos(CANT), -math.sin(CANT)))
        base = S(-0.70, 1.42, sy, -0.012)
        for face in (1, -1):
            q = lambda x, h: base + up * h + side * face * 0.0135 + Vector((x, 0, 0))
            line("fins", "panel", [q(-0.095, 0.045), q(-0.160, 0.13), q(-0.230, 0.205)])          # the hinge line of a rudder
            line("fins", "panel", [q(0.045, 0.045), q(-0.045, 0.13), q(-0.135, 0.205)])          # the antenna in its leading edge

    # ================================================================ screws that hold the shell to the tub
    AT_X = (0.56, 0.02, -0.40, -0.78)

    def body_screws(bm):
        for x in AT_X:
            for sy in (1, -1):
                p = S(x, 2.90, sy)
                n = (S(x, 2.90, sy, 1) - p).normalized()
                sweep(bm, [p - n * 0.01, p + n * 0.006], 0.012, 8)
    add("body_screws", body_screws, (0, 0, 1.0), spin=1.0, w=0.55)

    # ================================================================ props: slim blades with swept-back tips
    BLADE = ((0.034, 0.050, 36), (0.09, 0.076, 33), (0.17, 0.104, 27), (0.26, 0.114, 21), (0.35, 0.108, 17), (0.44, 0.094, 14),
             (0.52, 0.076, 12), (0.575, 0.056, 11), (0.608, 0.036, 10), (PROP_R, 0.010, 10))     # radius, chord, pitch (degrees)
    SECTION = ((0.0, 0), (0.07, 1), (0.3, 1), (0.62, 1), (1.0, 0), (0.62, -1), (0.3, -1), (0.07, -1))   # round a section: where along the chord, which face
    ZH, HUB_TOP = BELL_TOP + 0.005, BELL_TOP + 0.054
    ZP = (ZH + HUB_TOP) / 2

    def blade(bm, c, az, turn):
        """One blade, from root to tip, pointing along az. turn = 1 for a prop that turns anticlockwise seen from above."""
        out = Vector((math.cos(az), math.sin(az), 0))
        fwd = Vector((-math.sin(az), math.cos(az), 0)) * turn
        rings = []
        for r, chord, pitch in BLADE:
            along = fwd * math.cos(D(pitch)) + UP * math.sin(D(pitch))
            lift = UP * math.cos(D(pitch)) - fwd * math.sin(D(pitch))
            q = r / PROP_R
            mid = c + out * r + fwd * (0.052 * math.sin(math.pi * min(1, q * 1.15)) - 0.115 * q ** 3.2) + Vector((0, 0, ZP))     # forward, then swept back
            rings.append([mid + along * ((0.42 - xi) * chord) + lift * ((0.2 * xi * (1 - xi) + face * naca(xi, 0.10)) * chord) for xi, face in SECTION])
        skin(bm, rings)

    for tag, (mx, my) in MOTOR.items():
        c = Vector((mx, my, 0))

        def prop(bm, c=c, tag=tag):
            cyl(bm, 0.048, HUB_TOP - ZH, c + Vector((0, 0, ZP)), "Z", 18)
            for k in range(3):
                blade(bm, c, D(PARKED[tag] + 120 * k), TURNS[tag])
        add(f"prop_{tag}", prop, (0, 0, 0.8))

    def prop_nuts(bm):                                                           # a pointed spinner on each
        for mx, my in MOTOR.values():
            skin(bm, [circle((mx, my, HUB_TOP + z), r, "Z", 16) for z, r in ((0, 0.046), (0.012, 0.045), (0.038, 0.030), (0.062, 0.008))])
    add("prop_nuts", prop_nuts, (0, 0, 1.05), spin=1.0, w=0.55)

    for tag, (mx, my) in MOTOR.items():
        seam(P, f"arm_{tag}", ("frame_bottom", "body"))
    emit(P)
    return g
