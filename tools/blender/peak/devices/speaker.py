"""Portable Bluetooth speaker, home-built: a big bass driver between two
full-range drivers behind a slatted grille, passive radiators in the two end
faces, and in the back an ESP32 board, an amplifier and three cells.

The grille faces -Y, up is +Z, the width is along X. One unit is about 10 cm.

How it goes together, which is what the parts' `ex` say:
    from behind (+Y)   the port; the battery into its recess; the two boards
                       into the electronics bay, and the rear panel over them
    from the ends (X)  the passive radiators
    from above (+Z)    control panel, knob, handle
    from the front     the baffle into its rebate, the three drivers into the
                       baffle, the grille, and the screws through all of it
The build order is ORDER, at the top of build(): a part's time window follows
from its place there, so adding or moving a part is one edit.

The cabinet is a single closed mesh with real openings: carve() cuts them
(a boolean), so its inside shows while the speaker is being built.
"""

from ..lib import *


# --------------------------------------------------------------------------
# helpers that are not in lib.py (they would fit there)
# --------------------------------------------------------------------------

def carve(bm, tool, op="DIFFERENCE"):
    """Cut what `tool` builds out of the mesh in bm (or add it: op="UNION"), leaving one closed mesh.

    tool(bmesh) fills a bmesh with closed solids, like a part's shape function; they may overlap."""
    def as_object(b, name):
        bmesh.ops.recalc_face_normals(b, faces=b.faces)
        me = bpy.data.meshes.new(name)
        b.to_mesh(me)
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob

    base = as_object(bm, "_carve_base")
    tb = bmesh.new()
    tool(tb)
    cutter = as_object(tb, "_carve_tool")
    tb.free()
    mod = base.modifiers.new("carve", "BOOLEAN")
    mod.operation, mod.solver, mod.object = op, "EXACT", cutter
    mod.use_self = True                                                          # the solids of a tool may overlap each other
    cut = bpy.data.meshes.new_from_object(base.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bm.clear()
    bm.from_mesh(cut)
    for ob in (base, cutter):                                                    # leave nothing behind in the scene
        me = ob.data
        bpy.data.objects.remove(ob)
        bpy.data.meshes.remove(me)
    bpy.data.meshes.remove(cut)


AXES = {"X": (Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))),          # an axis, and the two directions across it
        "Y": (Vector((0, 1, 0)), Vector((1, 0, 0)), Vector((0, 0, 1))),
        "Z": (Vector((0, 0, 1)), Vector((1, 0, 0)), Vector((0, 1, 0)))}


def circle(c, r, axis="Y", n=24, h=0.0):
    """n points on a circle of radius r about the axis through c, h along that axis."""
    ax, u, v = AXES[axis]
    return [Vector(c) + ax * h + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * r for k in range(n)]


def lathe(bm, c, axis, prof, n=24, loop=False):
    """Turn a profile [(radius, height along the axis), ...] about the axis through c.
    loop=True closes the profile on itself (a ring, or a thick-walled tube); otherwise both ends are capped."""
    skin(bm, [circle(c, r, axis, n, h) for r, h in prof], loop=loop)


def disc(bm, c, r, axis="Y", n=6):
    """A flat face: the dark lining of a hole."""
    bm.faces.new([bm.verts.new(p) for p in circle(c, r, axis, n)])


def slab(bm, xs, ys, zs):
    """A box given by its extent along each axis: (from, to) three times."""
    box(bm, (xs[1] - xs[0], ys[1] - ys[0], zs[1] - zs[0]), ((xs[0] + xs[1]) / 2, (ys[0] + ys[1]) / 2, (zs[0] + zs[1]) / 2))


def build():
    g = group("speaker")
    P = {}

    # ---------------------------------------------------------------- main dimensions
    W, H, DP = 2.4, 1.1, 0.9                      # cabinet: width (x), height (z), depth (y)
    XW, ZH, YF, YB = W / 2, H / 2, -DP / 2, DP / 2    # its half width and half height, its front rim and its back
    T = 0.06                                      # wall thickness
    RC = 0.17                                     # radius of the four long edges
    LIP = 0.028                                   # wall left standing outside the rebate for the baffle
    YL = YF + 0.10                                # the ledge the baffle seats on (the bottom of the rebate)
    F = YL - 0.04                                 # front face of the baffle (0.04 thick): the drivers' mounting plane
    FG = F - 0.08                                 # front face of the grille's frame
    GI = LIP + 0.004 + 0.055                      # the opening of that frame, as an inset from the cabinet's skin
    WR = 0.45                                     # woofer: radius of its flange (it sits at x = 0)
    DX, DR = 0.77, 0.27                           # full-range drivers: distance from the middle, radius of the flange
    PASS_R = 0.35                                 # passive radiators: radius of the clamping ring
    EX, EW, EH, ED = 0.70, 0.62, 0.78, 0.24       # electronics bay in the back: centre x, width, height, depth
    BX, BW, BH, BD = -0.14, 0.62, 0.70, 0.20      # battery recess in the back: the same
    TW = 0.035                                    # wall of those two, where they stand into the cabinet
    PX, PR = -0.86, 0.15                          # port: centre x, outer radius of the tube
    CX, CY, CW, CD = 0.0, -0.25, 1.04, 0.26       # control panel in the top: centre, width, depth
    CT = ZH + 0.005                               # its face, just proud of the cabinet
    KX = 0.34                                     # the knob, on the control panel
    HY, HX = 0.10, 0.62                           # handle: its y, and where its two posts stand
    RIBS = (-0.50, 0.50)                          # bracing frames inside (and the grille's uprights), between the woofer and the drivers
    LEAD_Z = 0.2975                               # height at which the battery lead goes through to the electronics bay
    ROLL = (18, 42, 66, 90, 114, 138, 162)        # a half-roll surround in six flat steps, each under the site's crease angle, so it shades as one curve
    SC = (RC - GI + 0.0275) * math.sqrt(0.5)      # the corner screws sit on the middle of the grille's frame, on the diagonal
    SCREWS = ([(sx * (XW - RC + SC), sz * (ZH - RC + SC)) for sx in (-1, 1) for sz in (-1, 1)]
              + [(x, sz * (ZH - GI + 0.0275)) for x in RIBS for sz in (-1, 1)])
    FEET = [(sx * 0.92, sy * 0.27) for sx in (-1, 1) for sy in (-1, 1)]

    # the build order: how you would really put it together
    ORDER = ("cabinet", "port", "feet", "battery", "main_board", "amp", "rear_panel", "passive_l", "passive_r",
             "control_panel", "knob", "handle", "baffle", "woofer", "driver_l", "driver_r", "grille", "screws")

    def when(name, flight=0.13):
        """The time window of a part, from its place in ORDER: the first is seated at 0.12, the last at 1.0."""
        t1 = 0.12 + 0.88 * ORDER.index(name) / (len(ORDER) - 1)
        return (max(0.0, t1 - flight), t1)

    def add(name, build, ex=(0, 0, 0), **kw):
        P[name] = part(g, name, build, ex, when(name), **kw)

    def section(inset, y, n=5):
        """The cabinet's section (a rounded rectangle, seen from the front) at depth y, `inset` inside its skin."""
        hw, hh, r = XW - inset, ZH - inset, max(RC - inset, 0.02)
        return [Vector((sx * (hw - r) + r * math.cos(D(a0 + 90 * k / n)), y, sz * (hh - r) + r * math.sin(D(a0 + 90 * k / n))))
                for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for k in range(n + 1)]

    def ring(owner, kind, c, r, axis="Y", n=12):
        line(owner, kind, circle(c, r, axis, n), closed=True)

    def rect(owner, kind, at, hw, hh):
        """A rectangle outline; at(u, v) places a point on the surface it is drawn on."""
        line(owner, kind, [at(-hw, -hh), at(hw, -hh), at(hw, hh), at(-hw, hh)], closed=True)

    # ================================================================ cabinet
    # A rounded box open at the front, with a rebate for the baffle. The two bays in the back stand into it as
    # blocks; bracing frames run round the inside at RIBS, and the corners carry bosses for the baffle screws.
    def cabinet(bm):
        e = 0.035                                                                # round-over of the rear edge
        back = [section(e * (1 - math.sin(D(a))), YB - e * (1 - math.cos(D(a)))) for a in (0, 22.5, 45, 67.5, 90)]
        skin(bm, back + [section(0, YF), section(LIP, YF), section(LIP, YL), section(T, YL), section(T, YB - T)])

        def inside(t):
            slab(t, (EX - EW / 2 - TW, EX + EW / 2 + TW), (YB - ED - TW, YB - T + .01), (-EH / 2 - TW, EH / 2 + TW))     # the two bays
            slab(t, (BX - BW / 2 - TW, BX + BW / 2 + TW), (YB - BD - TW, YB - T + .01), (-BH / 2 - TW, BH / 2 + TW))
            for x in RIBS:                                                       # bracing frames: along the floor and the top, and up the back
                for sz in (-1, 1):
                    slab(t, (x - .02, x + .02), (YL, YB - T + .01), sorted((sz * (ZH - T - .065), sz * (ZH - T + .005))))
                slab(t, (x - .02, x + .02), (YB - T - .055, YB - T + .005), (-ZH + T - .005, ZH - T + .005))
            for sx in (-1, 1):                                                   # screw bosses in the corners, flush with the ledge
                for sz in (-1, 1):
                    box(t, (.11, .16, .11), (sx * (XW - T - .05), YL + .08, sz * (ZH - T - .05)))
        carve(bm, inside, "UNION")

        def openings(t):
            slab(t, (EX - EW / 2, EX + EW / 2), (YB - ED, YB + .2), (-EH / 2, EH / 2))                         # electronics bay
            slab(t, (EX - EW / 2 - .054, EX + EW / 2 + .054), (YB - .012, YB + .2), (-EH / 2 - .054, EH / 2 + .054))    # rebate for the rear panel
            slab(t, (BX - BW / 2, BX + BW / 2), (YB - BD, YB + .2), (-BH / 2, BH / 2))                         # battery recess
            cyl(t, PR + .003, .3, (PX, YB, 0), "Y", 24)                          # port
            for sx in (-1, 1):                                                   # passive radiators
                cyl(t, PASS_R - .05, .3, (sx * XW, 0, 0), "X", 28)
            slab(t, (CX - CW / 2, CX + CW / 2), (CY - CD / 2, CY + CD / 2), (ZH - .025, ZH + .2))             # recess for the control panel
            cyl(t, .03, .2, (KX, CY, ZH), "Z", 12)                               # the knob's shaft goes through
        carve(bm, openings)

        def posts(t):                                                            # standoffs for the two boards, on the floor of their bay
            for x in (EX - .25, EX + .25):
                for z in (-.345, -.055, .055, .345):
                    slab(t, (x - .02, x + .02), (YB - ED - .005, YB - ED + .03), (z - .02, z + .02))
        carve(bm, posts, "UNION")
    add("cabinet", cabinet)
    for sx in (-1, 1):
        for sz in (-1, 1):                                                       # where the rounded edges run out into the flat faces
            line("cabinet", "panel", [Vector((sx * (XW + .0015), y, sz * (ZH - RC))) for y in (YF + .004, YB - .035)])
            line("cabinet", "panel", [Vector((sx * (XW - RC), y, sz * (ZH + .0015))) for y in (YF + .004, YB - .035)])
            line("cabinet", "rivet", [Vector((sx * (XW - RC - .06), y, sz * (ZH + .0015))) for y in (-.37, .37)])     # the wrap is screwed to the two end frames
        line("cabinet", "rivet", [Vector((sx * (XW - .075), YB + .0015, z)) for z in (-.4, .4)])
        ring("cabinet", "panel", (sx * (XW + .0015), 0, 0), PASS_R + .012, "X", 32)                    # land for each passive radiator, and its screw holes
        for k in range(6):
            ring("cabinet", "panel", (sx * (XW + .0015), (PASS_R - .03) * math.cos(D(30 + 60 * k)), (PASS_R - .03) * math.sin(D(30 + 60 * k))), .01, "X", 6)
    k = drk("cabinet")
    for x, z in SCREWS:                                                          # threaded inserts: for the baffle screws…
        disc(k, (x, YL - .001, z), .012)
    for sx in (-1, 1):
        for s2 in (-1, 1):
            disc(k, (EX + sx * (EW / 2 + .022), YB - .011, s2 * (EH / 2 + .022)), .01)                 # …for the rear panel…
            disc(k, (sx * HX, HY + s2 * .06, ZH + .001), .011, "Z")                                    # …and for the handle
    ring("cabinet", "panel", (PX, YB + .0015, 0), .215, "Y", 24)                 # land for the port's flange
    back = lambda x, z: Vector((x, YB + .0015, z))
    rect("cabinet", "panel", lambda u, v: back(PX + u, -.38 + v), .17, .05)      # labels on the back (left blank)…
    line("cabinet", "rivet", [back(PX - .14, -.365), back(PX + .14, -.365)])
    line("cabinet", "rivet", [back(PX - .14, -.395), back(PX + .02, -.395)])
    rect("cabinet", "panel", lambda u, v: back(BX + u, .43 + v), .2, .035)
    line("cabinet", "rivet", [back(BX - .17, .43), back(BX + .17, .43)])
    rect("cabinet", "panel", lambda u, v: Vector((u, v, -ZH - .0015)), .3, .14)  # …and underneath
    line("cabinet", "rivet", [Vector((sx * .26, .08, -ZH - .0015)) for sx in (-1, 1)])
    d = det("cabinet")
    box(d, (.9, .19, .008), (0, .31, ZH + .004))                                 # ribbed rubber mat on top, behind the handle
    for i in range(6):
        line("cabinet", "panel", [Vector((sx * .43, .245 + i * .026, ZH + .0095)) for sx in (-1, 1)])
    bump = YB - ED - TW                                                          # the electronics bay, seen from inside the cabinet
    for x in (-.2, 0, .2):                                                       # cable grommets: the leads to the three drivers come through here…
        cyl(d, .034, .014, (EX + x, bump - .007, -.27), "Y", 8)
        disc(k, (EX + x, bump - .0145, -.27), .017)
        ring("cabinet", "panel", (EX + x, bump - .0015, -.27), .05, "Y", 10)
    cyl(d, .03, .012, (EX - EW / 2 + .006, YB - BD + .14, LEAD_Z), "X", 8)       # …and the battery lead through the wall between the two bays
    disc(k, (EX - EW / 2 + .0125, YB - BD + .14, LEAD_Z), .015, "X")
    floor = lambda x, y: Vector((x, y, -(ZH - T) + .0015))                       # damping pads glued to the floor
    for x0, x1 in ((-1.03, -.56), (-.44, .44), (.56, 1.03)):
        for m in (0, .02):
            line("cabinet", "panel", [floor(x0 + m, YL + .2 + m), floor(x1 - m, YL + .2 + m), floor(x1 - m, .15 - m), floor(x0 + m, .15 - m)], closed=True)

    # ================================================================ port and feet
    def port(bm):                                                                # a thick-walled tube flared at both ends, with a flange on the back
        lathe(bm, (PX, 0, 0), "Y", [(.20, YB), (.20, YB + .014), (.17, YB + .014), (.135, YB - .02), (PR - .03, YB - .07), (PR - .03, .13),
                                    (.168, .062), (PR, .11), (PR, YB)], 24, loop=True)
    add("port", port, (0, 0.5, 0))
    skin(drk("port"), [circle((PX, 0, 0), PR - .031, "Y", 24, y) for y in (YB - .06, .13)], False, False)     # its lining

    def feet(bm):                                                                # four rubber feet
        for x, y in FEET:
            lathe(bm, (x, y, 0), "Z", [(.075, -ZH), (.06, -ZH - .05)], 14)
    add("feet", feet, (0, 0, -0.45))
    for x, y in FEET:
        ring("feet", "seam", (x, y, -ZH - .0505), .02, "Z", 6)                   # the screw in its recess
        ring("feet", "panel", (x, y, -ZH - .0505), .042, "Z")

    # ================================================================ electronics, in the back
    # The two boards stand on the floor of their bay and face the rear: the main board above, the amplifier below.
    BY = YB - ED + .042                                                          # their component side (0.03 of standoff, 0.012 of board)
    MZ, AZ = 0.20, -0.20                                                         # where they sit: centre z of the main board and of the amplifier
    BHW, BHH = 0.28, 0.17                                                        # half the width and half the height of a board

    def on(z0):
        """For placing things on the board centred at height z0: a point on its face, a block standing on it, an outline."""
        at = lambda x, z, lift=.002: Vector((EX + x, BY + lift, z0 + z))

        def chip(bm, x, z, w, h, t=.012, lift=0.0):
            box(bm, (w, t, h), (EX + x, BY + lift + t / 2, z0 + z))

        def outline(owner, x, z, w, h, lift=.002, kind="panel"):
            rect(owner, kind, lambda u, v: at(x + u, z + v, lift), w / 2, h / 2)
        return at, chip, outline

    def board(name, z0, ex):
        """A bare board with its four screws; the parts on it are added afterwards."""
        add(name, lambda bm: box(bm, (2 * BHW, .012, 2 * BHH), (EX, BY - .006, z0)), ex)
        for sx in (-1, 1):
            for sz in (-1, 1):
                p = Vector((EX + sx * .25, BY, z0 + sz * .145))
                sweep(det(name), [p, p + Vector((0, .012, 0))], .016, 6)
                ring(name, "panel", p + Vector((0, .002, 0)), .026, "Y", 8)
        line(name, "rivet", [Vector((EX - BHW + .012, BY + .002, z0 + sz * (BHH - .03))) for sz in (-1, 1)])    # stitching vias down one edge
        return on(z0)

    # ---------------------------------------------------------------- battery: three cells in a holder, a protection board across the top
    CELLS, CR, CZ0, CZ1 = (-.19, 0, .19), .085, -.295, .205                      # where the cells stand (x from the middle), their radius, bottom and top
    YH = YB - BD                                                                 # floor of the recess
    YC = YH + .014 + CR                                                          # the cells' axis

    def battery(bm):
        slab(bm, (BX - .29, BX + .29), (YH, YH + .014), (CZ0 - .035, CZ1 + .13))                      # holder: back plate…
        for z0, z1 in ((CZ0 - .035, CZ0), (CZ1, CZ1 + .035)):                                         # …end walls…
            slab(bm, (BX - .29, BX + .29), (YH + .014, YH + .164), (z0, z1))
        for x in (-.095, .095):                                                                       # …dividers…
            slab(bm, (BX + x - .006, BX + x + .006), (YH + .014, YH + .064), (CZ0, CZ1))
        slab(bm, (BX - .29, BX + .29), (YC + CR, YC + CR + .01), (-.07, -.02))                        # …and a strap across the cells, on two posts
        for sx in (-1, 1):
            slab(bm, (BX + sx * .29 - .008, BX + sx * .29 + .008), (YH + .014, YC + CR + .01), (-.07, -.02))
        for x in CELLS:
            cyl(bm, CR, CZ1 - CZ0, (BX + x, YC, (CZ0 + CZ1) / 2), "Z", 16)
        box(bm, (.5, .012, .075), (BX, YH + .02, CZ1 + .0875))                   # protection board, on the back plate above the cells
    add("battery", battery, (0, 0.4, 0))
    d = det("battery")
    for x in CELLS:
        for z in (CZ1 - .045, CZ0 + .03):                                        # crimp groove and the edge of the wrap…
            ring("battery", "panel", (BX + x, YC, z), CR + .001, "Z", 16)
        line("battery", "panel", [Vector((BX + x + .03, YC + math.sqrt(CR * CR - .03 * .03) + .001, z)) for z in (CZ0 + .03, -.07)])    # …and its seam
        box(d, (.03, .004, .05), (BX + x, YH + .028, CZ1 + .06))                 # nickel strip from the cell up onto the protection board
    for sx in (-1, 1):
        ring("battery", "seam", (BX + sx * .25, YC + CR + .0115, -.045), .009, "Y", 6)                # the strap's screws
    pb = lambda x, z, lift=.002: Vector((BX + x, YH + .026 + lift, CZ1 + .0875 + z))                  # a point on the protection board
    for x in (-.14, -.07):                                                       # its two transistors, the controller and the sense resistor
        box(d, (.05, .012, .04), pb(x, .005, .004))
    box(d, (.03, .01, .03), pb(.11, .005, .003))
    box(d, (.04, .008, .018), pb(.165, .005, .002))
    line("battery", "rivet", [pb(-.23, -.025), pb(.23, -.025)])
    rect("battery", "panel", pb, .242, .031)
    for z in (.018, -.008):                                                      # the two-wire lead, to a plug at the wall it goes through
        sweep(d, fillet([pb(.215, z, .004), pb(.215, z, .075), pb(.265, z + .005, .112), Vector((BX + BW / 2 - .03, YH + .14, LEAD_Z + z))], .03, 2), .007, 5)
    box(d, (.03, .05, .06), (BX + BW / 2 - .015, YH + .14, LEAD_Z + .005))

    # ---------------------------------------------------------------- main board: the ESP32 module is the star
    at, chip, outline = board("main_board", MZ, (0, 0.45, 0))
    d = det("main_board")
    UX, UZ, UW, UH = -.13, .005, .18, .255                                       # the module: centre on the board, width, height
    chip(d, UX, UZ, UW, UH, .008)                                                # its own little board…
    chip(d, UX, UZ - .032, UW - .024, UH - .085, .024, .008)                     # …the shield can…
    outline("main_board", UX, UZ - .032, UW - .05, UH - .11, .0335)
    ring("main_board", "panel", at(UX - .052, UZ - .1, .0335), .007, "Y", 6)
    zig = [(UX - .075, UZ + .095)]                                               # …and the antenna: a meander etched at its top end
    for i in range(6):
        x0, x1 = UX - .075 + i * .026, UX - .075 + (i + 1) * .026
        zig += [(x0, UZ + .12), (x0 + .013, UZ + .12), (x0 + .013, UZ + .098), (x1, UZ + .098)]
    line("main_board", "seam", [at(x, z, .0095) for x, z in zig + [(UX + .081, UZ + .12)]])
    outline("main_board", UX, UZ + .108, UW - .012, .034, .0095)
    for sx in (-1, 1):                                                           # castellated pads down both edges and along the bottom
        line("main_board", "rivet", [at(UX + sx * (UW / 2 - .007), UZ - UH / 2 + .012, .0095), at(UX + sx * (UW / 2 - .007), UZ + .078, .0095)])
    line("main_board", "rivet", [at(UX - UW / 2 + .03, UZ - UH / 2 + .007, .0095), at(UX + UW / 2 - .03, UZ - UH / 2 + .007, .0095)])
    outline("main_board", UX, UZ + .005, UW + .02, UH + .03)                     # its place on the board
    chip(d, .06, .085, .075, .05, .014)                                          # audio DAC, with its two rows of pins
    for sz in (-1, 1):
        line("main_board", "rivet", [at(.028, .085 + sz * .032), at(.092, .085 + sz * .032)])
    for i in range(4):                                                           # I2S from the module to the DAC
        z = .04 + i * .012
        line("main_board", "panel", [at(x, zz) for x, zz in round2([(UX + UW / 2, z), (-.02 + i * .01, z), (-.02 + i * .01, .085 - i * .004), (.0225, .085 - i * .004)], .006, 2)])
    for x, z in ((.16, .12), (.225, .085), (.225, .02)):                         # electrolytic capacitors
        cyl(d, .027, .06, (EX + x, BY + .03, MZ + z), "Y", 8)
        ring("main_board", "panel", at(x, z, .0615), .016, "Y", 8)
    chip(d, .15, .03, .05, .04, .014)                                            # regulator, and its inductor
    chip(d, .15, -.03, .05, .05, .03)
    outline("main_board", .15, -.03, .03, .03, .0315)
    CONNECTORS = [-.02 + i * .072 for i in range(4)]                             # a row of connectors along the bottom edge: audio out (two), battery, controls
    for x in CONNECTORS:
        chip(d, x, -.135, .068, .04, .04)
        chip(d, x, -.127, .05, .02, .012, .04)
        line("main_board", "rivet", [at(x - .024, -.106), at(x + .024, -.106)])
    for x0, zb, x1 in ((.06, -.045, CONNECTORS[0]), (.085, -.07, CONNECTORS[1])):                    # audio from the DAC to its two connectors
        line("main_board", "panel", [at(x, z) for x, z in round2([(x0, .06), (x0, zb), (x1, -.09), (x1, -.112)], .01, 2)])
    chip(d, .225, -.05, .04, .04, .01)                                           # USB bridge, and its crystal
    sweep(d, [at(.105, -.012, .009), at(.105, -.05, .009)], .009, 6)
    for x in (-.2, -.145):                                                       # boot and reset buttons
        chip(d, x, -.148, .04, .036, .016)
        cyl(d, .011, .01, (EX + x, BY + .021, MZ - .148), "Y", 6)
    chip(d, -.095, -.148, .018, .012, .01)                                       # status lamp
    line("main_board", "rivet", [at(.13, -.09), at(.22, -.09)])                  # test points
    for i, (x, z) in enumerate(((0, .14), (.04, .14), (.085, .14), (.11, .085), (0, 0), (.03, 0), (-.005, -.05), (.2, .15), (.25, -.1), (.105, .03))):
        if i % 2:
            chip(d, x, z, .022, .012, .01)                                       # small parts…
        else:
            outline("main_board", x, z, .024, .014)                              # …and the places of some that are not fitted
    line("main_board", "rivet", [at(BHW - .012, -.1), at(BHW - .012, .1)])       # stitching vias down the other edge too

    # ---------------------------------------------------------------- amplifier
    at, chip, outline = board("amp", AZ, (0, 0.45, 0))
    d = det("amp")
    OX, OZ = -.13, .045                                                          # the output chip, under its heatsink
    chip(d, OX, OZ, .12, .12, .014)
    chip(d, OX, OZ, .2, .17, .012, .014)
    for i in range(7):                                                           # fins
        chip(d, OX - .09 + i * .03, OZ, .008, .17, .06, .026)
    for sx, sz in ((-1, -1), (1, 1)):                                            # the two push pins that hold it down
        cyl(d, .012, .03, (EX + OX + sx * .115, BY + .015, AZ + OZ + sz * .07), "Y", 6)
    outline("amp", OX, OZ, .25, .2)
    for x in (.045, .135):                                                       # four output inductors…
        for z in (.105, .015):
            chip(d, x, z, .074, .074, .055)
            ring("amp", "panel", at(x, z, .0565), .026, "Y", 10)
    for z in (.11, .07, .02, -.02):                                              # …and the film capacitors after them
        chip(d, .215, z, .026, .032, .04)
    for x in (-.205, -.125):                                                     # bulk capacitors
        cyl(d, .036, .085, (EX + x, BY + .0425, AZ - .088), "Y", 10)
        ring("amp", "panel", at(x, -.088, .087), .024, "Y", 10)
        line("amp", "panel", [at(x - .024, -.088, .087), at(x + .024, -.088, .087)])
    TERMINALS = [-.045 + i * .078 for i in range(4)]                             # screw terminals: power in, and a pair for each driver
    for x in TERMINALS:
        chip(d, x, -.135, .074, .05, .055)
        for sx in (-1, 1):
            ring("amp", "seam", at(x + sx * .018, -.13, .0565), .011, "Y", 6)
            disc(drk("amp"), (EX + x + sx * .018, BY + .02, AZ - .1605), .009, "Z")
    for x in TERMINALS[1:]:                                                      # output traces from the filter to the terminals
        line("amp", "panel", [at(x, -.108), at(x, -.06), at(x - .03, -.03)])
    chip(d, -.005, -.055, .04, .03, .012)                                        # gain trimmer
    ring("amp", "panel", at(-.005, -.055, .0135), .009, "Y", 6)
    for i, (x, z) in enumerate(((-.17, .15), (-.11, .15), (-.06, .15), (-.255, .03), (-.255, .08), (.2, -.05), (.24, -.05), (.075, -.08), (.15, -.08), (-.01, .02), (-.01, .09), (.187, .125))):
        if i % 2:
            chip(d, x, z, .022, .012, .01)                                       # small parts, and unpopulated places
        else:
            outline("amp", x, z, .024, .014)
    line("amp", "rivet", [at(.02, .152), at(.25, .152)])                         # vias under the output stage

    # ---------------------------------------------------------------- rear panel: closes the electronics bay
    RW, RH, RY = EW / 2 + .05, EH / 2 + .05, YB + .008                           # half width, half height, outer face
    SOCKETS = 0.25                                                               # height of the row of sockets on it

    def rear_panel(bm):                                                          # a plate with cut corners, let into the back
        c = .03
        prism(bm, [(EX + x, z) for x, z in ((RW - c, RH), (RW, RH - c), (RW, c - RH), (RW - c, -RH), (c - RW, -RH), (-RW, c - RH), (-RW, RH - c), (c - RW, RH))], .02, "XZ", RY - .01)
    add("rear_panel", rear_panel, (0, 1.1, 0))
    rp = lambda x, z, lift=.0015: Vector((EX + x, RY + lift, z))                 # a point on its outer face
    d, k = det("rear_panel"), drk("rear_panel")
    for sx in (-1, 1):                                                           # four screws
        for sz in (-1, 1):
            sweep(d, [rp(sx * (RW - .028), sz * (RH - .028), 0), rp(sx * (RW - .028), sz * (RH - .028), .012)], .017, 6)
            ring("rear_panel", "panel", rp(sx * (RW - .028), sz * (RH - .028)), .025, "Y", 8)
    rect("rear_panel", "panel", rp, RW - .055, RH - .055)
    box(d, (.13, .012, .09), rp(.19, SOCKETS, .006))                             # rocker switch: bezel, paddle, and its body behind the plate
    box(d, (.1, .022, .066), rp(.19, SOCKETS, .016), (.2, 0, 0))
    box(d, (.1, .05, .07), rp(.19, SOCKETS, -.045))
    cyl(d, .02, .012, rp(.075, SOCKETS, .006), "Y", 8)                           # charge lamp
    ring("rear_panel", "panel", rp(.075, SOCKETS), .03, "Y", 10)
    box(d, (.12, .008, .052), rp(-.06, SOCKETS, .004))                           # charging socket: collar, opening, body
    k.faces.new([k.verts.new(rp(-.06 + .03 * sx + .013 * math.cos(D(a)), SOCKETS + .013 * math.sin(D(a)), .0085))
                 for sx, a0 in ((1, -90), (-1, 90)) for a in (a0, a0 + 45, a0 + 90, a0 + 135, a0 + 180)])
    box(d, (.1, .06, .04), rp(-.06, SOCKETS, -.05))
    sweep(d, [rp(-.22, SOCKETS, 0), rp(-.22, SOCKETS, .012)], .036, 6)           # 3.5 mm jack: nut, barrel, bore, body
    cyl(d, .022, .014, rp(-.22, SOCKETS, .019), "Y", 10)
    disc(k, rp(-.22, SOCKETS, .0265), .012, "Y", 8)
    cyl(d, .03, .06, rp(-.22, SOCKETS, -.05), "Y", 8)
    for x in (.19, .075, -.06, -.22):                                            # a label under each (left blank)
        rect("rear_panel", "panel", lambda u, v: rp(x + u, SOCKETS - .08 + v), .04, .012)
    rect("rear_panel", "panel", lambda u, v: rp(u, .045 + v), .22, .06)          # rating plate
    for z, x1 in ((.075, .19), (.045, .19), (.015, .05)):
        line("rear_panel", "rivet", [rp(-.19, z), rp(x1, z)])
    for i in range(8):                                                           # louvres over the amplifier's heatsink
        z = -.09 - i * .034
        k.faces.new([k.verts.new(rp(sx * .23, z + sz * .008, .001)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        line("rear_panel", "panel", [rp(-.23, z + .014), rp(.23, z + .014)])
    rect("rear_panel", "panel", lambda u, v: rp(u, -.209 + v), .255, .145)
    inner = lambda x, z: Vector((EX + x, RY - .0215, z))                         # inside: the gasket, and a shield over the sockets
    rect("rear_panel", "panel", inner, EW / 2 - .004, EH / 2 - .004)
    rect("rear_panel", "panel", lambda u, v: inner(u, SOCKETS + v), .29, .06)

    # ================================================================ passive radiators, in the two end faces
    PR0, PR1, PH = PASS_R - .062, .20, .036                                      # the surround: outer and inner radius, and how far it stands out

    def passive(name, sx):
        """One passive radiator, on the end face at x = sx * XW."""
        c, h0 = (sx * XW, 0, 0), .004                                            # centred on the wall's face; the diaphragm stands h0 off it
        up = lambda prof: [(r, sx * h) for r, h in prof]                         # heights are measured outwards from the wall
        roll = [((PR0 + PR1) / 2 - (PR0 - PR1) / 2 * math.cos(D(a)), h0 + PH * (math.sin(D(a)) - math.sin(D(ROLL[0])))) for a in ROLL]

        def shape(bm):
            lathe(bm, c, "X", up([(PASS_R, 0), (PASS_R, .012), (PASS_R - .012, .02), (PR0, .02), (PR0, -.05), (PR0 + .01, -.05), (PR0 + .01, 0)]), 28, loop=True)   # clamping ring, with a spigot into the wall
            lathe(bm, c, "X", up(roll + [(PR0, h0 - .008)]), 28)                 # flat diaphragm in a wide half-roll surround
            lathe(bm, c, "X", up([(.105, h0), (.105, h0 + .012), (.09, h0 + .02)]), 20)        # weight disc, outside…
            lathe(bm, c, "X", up([(.14, h0 - .008), (.14, h0 - .05), (.12, h0 - .06)]), 10)    # …and the mass itself inside
        add(name, shape, (sx * 0.6, 0, 0))
        out = lambda h: (sx * (XW + h), 0, 0)                                    # a point on its axis, h outside the wall
        d = det(name)
        for k in range(6):                                                       # screws round the ring
            p = Vector((sx * (XW + .02), (PASS_R - .03) * math.cos(D(30 + 60 * k)), (PASS_R - .03) * math.sin(D(30 + 60 * k))))
            sweep(d, [p, p + Vector((sx * .012, 0, 0))], .015, 6)
        sweep(d, [Vector(out(.024)), Vector(out(.036))], .026, 6)                # the bolt through the weights, and its nut inside
        sweep(d, [Vector(out(-.056)), Vector(out(-.075))], .03, 6)
        for r in (.13, .165):                                                    # stiffening rings pressed into the diaphragm
            ring(name, "panel", out(h0 + .0015), r, "X", 24)
        ring(name, "panel", out(h0 + PH * (1 - math.sin(D(ROLL[0]))) + .001), (PR0 + PR1) / 2, "X", 28)       # the crest of the surround
        ring(name, "rivet", out(.0215), PASS_R - .052, "X", 28)                  # the surround is stapled under the ring

    passive("passive_l", -1)
    passive("passive_r", 1)

    # ================================================================ on top: controls, knob, handle
    def control_panel(bm):                                                       # a plate with cut corners, in its recess
        c, hw, hd = .025, CW / 2 - .005, CD / 2 - .005
        prism(bm, [(CX + x, CY + y) for x, y in ((hw - c, hd), (c - hw, hd), (-hw, hd - c), (-hw, c - hd), (c - hw, -hd), (hw - c, -hd), (hw, c - hd), (hw, hd - c))], .03, "XY", CT - .03)
    add("control_panel", control_panel, (0, 0, 0.4))
    cp = lambda x, y, lift=.0015: Vector((CX + x, CY + y, CT + lift))            # a point on its face
    d, k = det("control_panel"), drk("control_panel")
    BUTTONS = [-.36 + i * .125 for i in range(5)]
    for x in BUTTONS:                                                            # five round buttons, each in its collar
        cyl(d, .036, .016, cp(x, 0, .008), "Z", 10)
        ring("control_panel", "seam", cp(x, 0), .046, "Z", 12)
        ring("control_panel", "panel", cp(x, 0, .0165), .02, "Z", 8)
    k.faces.new([k.verts.new(cp(-.46 + .012 * math.cos(D(a)), sy * .03 + .012 * math.sin(D(a)), .001))               # status lamp window
                 for sy, a0 in ((1, 0), (-1, 180)) for a in (a0, a0 + 45, a0 + 90, a0 + 135, a0 + 180)])
    rect("control_panel", "panel", lambda u, v: cp(-.46 + u, v), .022, .052)
    rect("control_panel", "panel", cp, CW / 2 - .022, CD / 2 - .022)
    line("control_panel", "panel", [cp(BUTTONS[0] - .06, -.075), cp(BUTTONS[-1] + .06, -.075)])
    cyl(d, .02, .04, cp(KX - CX, 0, .02), "Z", 8)                                # the knob's shaft, and a scale round it
    line("control_panel", "rivet", [cp(KX - CX + .122 * math.cos(D(a)), .122 * math.sin(D(a))) for a in range(-135, -406, -27)])
    for sx in (-1, 1):                                                           # countersunk screws in the corners
        for sy in (-1, 1):
            ring("control_panel", "seam", cp(sx * (CW / 2 - .04), sy * (CD / 2 - .04)), .011, "Z", 6)

    def knob(bm):                                                                # skirt, knurled grip, chamfered top
        lathe(bm, (KX, CY, 0), "Z", [(.104, CT + .004), (.104, CT + .016), (.09, CT + .024), (.09, CT + .1), (.08, CT + .112)], 20)
    add("knob", knob, (0, 0, 0.7), spin=1.5)
    for i in range(20):                                                          # knurling, with a gap either side of the pointer
        if i not in (14, 15):
            line("knob", "panel", [Vector((KX + .0895 * math.cos(D(18 * i + 9)), CY + .0895 * math.sin(D(18 * i + 9)), z)) for z in (CT + .03, CT + .096)])
    line("knob", "seam", [Vector((KX, CY - .03, CT + .1135)), Vector((KX, CY - .08, CT + .1135)), Vector((KX, CY - .0905, CT + .1)), Vector((KX, CY - .0905, CT + .03))])   # pointer
    ring("knob", "panel", (KX, CY, CT + .1135), .062, "Z", 20)

    def grip(x, f, hy, hz):
        """The eight-sided section of the handle's grip at x: half width hy, half height hz, scaled by f."""
        return [Vector((x, HY + f * hy * sgnpow(math.cos(D(45 * k + 22.5)), .6), ZH + .305 + f * hz * sgnpow(math.sin(D(45 * k + 22.5)), .6))) for k in range(8)]

    def handle(bm):                                                              # a bail on two posts, with a moulded grip
        zt, hw, r = ZH + .34, HX + .05, .1
        outer = fillet([Vector((-hw, 0, ZH)), Vector((-hw, 0, zt)), Vector((hw, 0, zt)), Vector((hw, 0, ZH))], r, 4)
        inner = fillet([Vector((hw - .1, 0, ZH)), Vector((hw - .1, 0, zt - .07)), Vector((.1 - hw, 0, zt - .07)), Vector((.1 - hw, 0, ZH))], r - .06, 3)
        prism(bm, [(p.x, p.z) for p in outer + inner], .08, "XZ", HY)
        skin(bm, [grip(-.31, .8, .052, .047), grip(-.29, 1, .052, .047), grip(.29, 1, .052, .047), grip(.31, .8, .052, .047)])
        for sx in (-1, 1):                                                       # the feet it is bolted down by
            box(bm, (.2, .16, .016), (sx * HX, HY, ZH + .008))
    add("handle", handle, (0, 0, 0.9))
    d = det("handle")
    for sx in (-1, 1):
        for sy in (-1, 1):
            sweep(d, [Vector((sx * HX, HY + sy * .06, ZH + .016)), Vector((sx * HX, HY + sy * .06, ZH + .028))], .016, 6)
    for i in range(9):                                                           # grooves round the grip
        line("handle", "panel", grip(-.24 + i * .06, 1, .0535, .0485), closed=True)

    # ================================================================ the front: baffle, drivers, grille, screws
    CUTOUTS = ((0, WR, 32), (-DX, DR, 24), (DX, DR, 24))                         # the three drivers: x, radius of the flange, points round the rim

    def baffle(bm):                                                              # the board that carries the drivers
        skin(bm, [section(LIP + .004, F), section(LIP + .004, YL)])
        carve(bm, lambda t: [cyl(t, R * .9, .2, (x, F, 0), "Y", n) for x, R, n in CUTOUTS])
    add("baffle", baffle, (0, -0.4, 0))
    line("baffle", "panel", section(LIP + .03, F - .0015), closed=True)
    for x, R, n in CUTOUTS:
        ring("baffle", "rivet", (x, F - .0015, 0), R * .94, "Y", n)              # the drivers' screw holes
        ring("baffle", "panel", (x, F - .0015, 0), R * 1.03, "Y", n)             # the land each flange seats on
        ring("baffle", "panel", (x, YL + .0015, 0), R * .9 + .022, "Y", n)       # on the back: the relief round each cut-out, the T-nuts for the driver's screws…
        ring("baffle", "rivet", (x, YL + .0015, 0), R * .94, "Y", n)
    line("baffle", "panel", section(T + .012, YL + .0015), closed=True)          # …and where the board bears on the ledge
    for x, z in SCREWS:
        disc(drk("baffle"), (x, F - .001, z), .013)
        ring("baffle", "seam", (x, YL + .0015, z), .012, "Y", 6)

    def driver(name, cx, R, deep, n, arms):
        """A cone driver on the baffle at x = cx, as a shape function; its lines and small hardware are stored under `name`.
        R is the radius of its flange and `deep` how far its magnet reaches behind the baffle's face: every other
        size follows from those two. n is the number of points round its rim, `arms` the number of arms of its basket."""
        c = (cx, 0, 0)
        y = lambda share: F + share * deep                                       # a depth behind the baffle's face, as a share of `deep`
        cone = lambda r: y(.3) + (F - .012 - y(.3)) * (r - .2 * R) / (.535 * R)  # the face of the cone at radius r
        roll = [(R * (.81 + .075 * math.cos(D(a))), F - .012 - R * .058 * (math.sin(D(a)) - math.sin(D(ROLL[0])))) for a in ROLL]
        spoke = [(Vector(c) + er * R * .85 + Vector((0, F + .04, 0)), Vector(c) + er * R * .46 + Vector((0, y(.47), 0)), et)    # each arm: front end, rear end, and the direction across it
                 for er, et in ((Vector((math.cos(a), 0, math.sin(a))), Vector((-math.sin(a), 0, math.cos(a))))
                                for a in (D(90 + 360 * k / arms) for k in range(arms)))]

        def shape(bm):
            lathe(bm, c, "Y", [(R, F), (R, F - .012), (R * .86, F - .012), (R * .86, F + .05), (R * .878, F)], n, loop=True)                         # flange, and the collar through the baffle
            lathe(bm, c, "Y", roll + [(R * .2, y(.3)), (R * .2, y(.3) + .006), (R * .735, F - .006)], n, loop=True)                                  # half-roll surround and cone
            lathe(bm, c, "Y", [(R * .233, cone(R * .233)), (R * .2, cone(R * .233) - R * .05), (R * .12, cone(R * .233) - R * .09),
                               (R * .04, cone(R * .233) - R * .1)], n // 2)                                                                          # dust cap
            lathe(bm, c, "Y", [(R * .19, y(.3)), (R * .19, y(.44))], n // 2 - 4)                                                                     # voice-coil former
            lathe(bm, c, "Y", [(R * .444, y(.42)), (R * .444, y(.54)), (R * .522, y(.54)), (R * .522, y(.6)), (R * .567, y(.61)),
                               (R * .567, y(.86)), (R * .522, y(.87)), (R * .5, y(1))], n - 8)                                                       # spider cup, top plate, magnet, back plate
            lathe(bm, c, "Y", [(R * .17, y(1)), (R * .17, y(1) + .012), (R * .13, y(1) + .018)], n // 2 - 4)                                         # vented pole piece
            for pa, pb, et in spoke:                                             # the basket: stamped arms, with windows between them
                m = (pb - pa).cross(et).normalized() * .007
                skin(bm, [[p + et * w * s1 + m * s2 for s1, s2 in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for p, w in ((pa, R * .82 / arms), (pb, R * .72 / arms))])

        for pa, pb, et in spoke:                                                 # a stiffening rib pressed into each arm
            m = (pb - pa).cross(et).normalized() * .0085
            line(name, "panel", [pa.lerp(pb, .12) + m, pa.lerp(pb, .9) + m])
        for f in (.64, .52, .4, .3)[:4 if arms > 4 else 3]:                      # concentric ribs pressed into the cone…
            ring(name, "panel", (cx, cone(R * f) - .003, 0), R * f, "Y", n)
        ring(name, "panel", (cx, cone(R * .52) + .009, 0), R * .52, "Y", n)      # …one of them seen from behind as well
        ring(name, "panel", (cx, F - .013 - R * .058 * (1 - math.sin(D(ROLL[0]))), 0), R * .81, "Y", n)      # the crest of the surround
        ring(name, "panel", (cx, F - .0135, 0), R * .935, "Y", n)                # gasket on the flange
        for share in (.68, .8):                                                  # the magnet's label band
            ring(name, "panel", (cx, y(share), 0), R * .57, "Y", n - 8)
        ring(name, "rivet", (cx, y(1) + .0015, 0), R * .36, "Y", 16)             # the back plate is riveted on
        disc(drk(name), (cx, y(1) + .019, 0), R * .075, "Y", 8)                  # vent in the pole piece
        d = det(name)
        for k in range(arms):                                                    # mounting screws, between the arms
            a = D(90 + 360 * (k + .5) / arms)
            p = Vector((cx + R * .94 * math.cos(a), F - .012, R * .94 * math.sin(a)))
            sweep(d, [p, p + Vector((0, -.012, 0))], R * .035 + .004, 6)
        box(d, (.085, .2 * deep, .012), (cx, y(.48), R * .444 + .006))           # terminal strip on the cup…
        for sx in (-1, 1):
            box(d, (.012, .022, .03), (cx + sx * .026, y(.48), R * .444 + .024)) # …its two tags…
            sweep(d, fillet([Vector((cx + sx * .026, y(.48), R * .444 + .034)), Vector((cx + sx * .05, y(.36), R * .5)),
                             Vector((cx + sx * .07, cone(R * .42) + .008, R * .415))], .03, 2), .0045, 4)   # …and the braided leads to the cone
        return shape

    add("woofer", driver("woofer", 0, WR, 0.40, 32, 6), (0, -0.85, 0))
    for name, sx in (("driver_l", -1), ("driver_r", 1)):
        add(name, driver(name, sx * DX, DR, 0.26, 24, 4), (0, -0.75, 0))

    def grille(bm):                                                              # a frame, with slim bars behind the perforated sheet
        skin(bm, [section(LIP + .004, F), section(LIP + .004, FG + .012), section(LIP + .016, FG), section(GI, FG), section(GI, F)], loop=True)
        for x in RIBS:
            box(bm, (.02, .016, 2 * (ZH - GI)), (x, FG + .02, 0))
        for z in (-.278, -.093, .093, .278):
            box(bm, (2 * (XW - GI), .016, .012), (0, FG + .02, z))
    add("grille", grille, (0, -1.0, 0))
    hw, hh, rr = XW - GI, ZH - GI, RC - GI                                       # the opening: half width, half height, corner radius
    for i in range(33):                                                          # the perforation: rows of dots, shortened where the corners are round
        z = (i - 16) * (hh - .018) / 16
        dz = max(0.0, abs(z) - (hh - rr))
        x = hw - .014 - (rr - math.sqrt(max(rr * rr - dz * dz, 0.0)))
        line("grille", "rivet", [Vector((-x, FG + .008, z)), Vector((x, FG + .008, z))])
    line("grille", "panel", section(LIP + .03, FG - .0015), closed=True)

    def screws(bm):                                                              # through the grille and the baffle into the cabinet
        for x, z in SCREWS:
            p, out = Vector((x, FG, z)), Vector((0, -1, 0))
            sweep(bm, [p, p + out * .018], .018, 6)                              # hex head and shank
            sweep(bm, [p - out * .13, p], .008, 4)
    add("screws", screws, (0, -1.15, 0), spin=1.0, w=0.55)
    for x, z in SCREWS:                                                          # their washers
        ring("screws", "seam", (x, FG - .0015, z), .026, "Y", 10)

    emit(P)
    return g
