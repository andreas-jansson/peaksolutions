"""The pictures used by the pages in styles/. Run headless:

    blender --background --python tools/blender/shoot.py -- <set> [name ...] [--draft] [--only 0,10,20]

Sets: blackout, flatlay, clear, colours, closeup, world. A name picks one
device (or one close-up). --draft renders small and rough; --only picks frames
of a sequence. Output goes to styles/<page>/img.
"""
import json
import math
import os
import random
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Euler, Matrix, Quaternion, Vector  # noqa: E402
import studio as st  # noqa: E402
from shoot_kinds import dress, kind  # noqa: E402
from studio import Device, area, camera, ground, mat, orbit, shoot, world  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1:]
DRAFT = "--draft" in args
ONLY = None
if "--only" in args:
    i = args.index("--only")
    ONLY = [int(x) for x in args[i + 1].split(",")]
    del args[i:i + 2]
args = [a for a in args if a != "--draft"]
OUT = os.path.join(st.ROOT, "styles") if not DRAFT else os.environ.get("DRAFTS", "/tmp/drafts")
DEVICES = ["jet", "drone", "radio", "car", "speaker"]
want = args[1:]
ease = lambda t: t * t * t * (t * (6 * t - 15) + 10)  # noqa: E731
clamp = lambda t: max(0.0, min(1.0, t))  # noqa: E731

def mix(a, b, t):
    """Between two placements: position, turn and size."""
    la, qa, sa = a.decompose()
    lb, qb, sb = b.decompose()
    return Matrix.LocRotScale(la.lerp(lb, t), qa.slerp(qb, t), sa.lerp(sb, t))


def picked(names):
    return [n for n in names if not want or n in want]


def frames(n):
    return [f for f in range(n) if ONLY is None or f in ONLY]


# ---------- 01 Blackout: dark machined metal, coming together ----------
def blackout():
    N = 48
    view = {  # azimuth at the start and the end, height, distance apart and assembled
        "jet": (-100, -58, 20, 6.2, 4.1), "drone": (-115, -62, 26, 6.1, 4.1), "radio": (-120, -64, 8, 6.4, 5.4), "car": (-110, -56, 16, 6.6, 4.1), "speaker": (-125, -72, 12, 6.2, 4.5),
    }
    for name in picked(DEVICES):
        st.reset(28 if DRAFT else 40, film=True, exposure=0.75)
        world("8fa3c4", 0.11)
        d = Device(name, lines=0.0009)
        look = {
            "skin": mat("skin", "6f757d", 1, 0.32, noise=0.07), "dark": mat("dark", "22252a", 1, 0.36, noise=0.05), "glass": mat("glass", "0a0c10", 0.2, 0.05, coat=1), "steel": mat("steel", "b4bac2", 1, 0.22, noise=0.05),
            "gold": mat("gold", "a9b2c0", 1, 0.28), "chip": mat("chip", "101114", 0.6, 0.3), "pcb": mat("pcb", "10151d", 0.4, 0.4, coat=0.4), "rubber": mat("rubber", "0d0e10", 0, 0.55), "white": mat("white", "9aa0a8", 1, 0.3),
            "accent": mat("accent", "8b929b", 1, 0.25), "component": mat("comp", "7d848d", 1, 0.3), "line": mat("ln", "050607", 0.6, 0.6, bevel=0),
        }
        dress(d, look)
        # long soft boxes: they draw the highlights along the edges
        area((0.3, 1.8, 3.0), 4.5, 210, "e6eeff", size_y=0.5)
        area((-3.2, -1.2, 1.1), 0.5, 140, "ffffff", size_y=3.0)
        area((3.4, 0.8, 0.9), 0.35, 75, "bcd0ff", size_y=2.6)
        area((1.2, -4.2, 1.5), 3.4, 150, "dfe8ff", size_y=1.5)
        area((-1.8, -3.6, -1.6), 2.6, 45, "9fb6ff", size_y=0.8)
        az0, az1, el, d0, d1 = view[name]
        first = min(q[1] for q in d.seq.values())
        for f in frames(N):
            u = f / (N - 1)

            def t(n, u=u):
                on = (d.seq[n][1] - first) / max(1 - first, 1e-6)          # its place in the build, 0…1
                return 1 - ease(clamp((u - 0.06 - 0.5 * on) / 0.4))
            d.pose(t, 1.3, 0.3)
            e = ease(clamp(u / 0.98))
            cam = bpy.context.scene.camera
            if cam:
                bpy.data.objects.remove(cam)
            camera(orbit(az0 + (az1 - az0) * e, el, d0 + (d1 - d0) * e), lens=62)
            q = (640, 400) if DRAFT else (1280, 800)
            shoot(f"{OUT}/01-blackout/img/{name}/{f:02d}.webp", *q, quality=74, alpha=False)


# ---------- 02 Flat lay: every part laid out on a table, then assembled ----------
def flatlay():
    N = 40
    W, H = 3.2, 2.0                                                       # the table, in the device's own size
    tilt = {"jet": (90, 0, 0), "drone": (0, 0, 0), "radio": (90, 0, 0), "car": (0, 0, 0), "speaker": (90, 0, 0)}
    for name in picked(DEVICES):
        st.reset(28 if DRAFT else 48, film=False, view="Standard", look="None")
        d = Device(name, lines=0.0012, lanes=False)
        plaster = mat("plaster", "f4f5f5", 0, 0.62, sheen=0.1)
        soft = mat("soft", "dfe3e6", 0, 0.6)
        ink = mat("ink", "1d2329", 0, 0.5)
        look = dict.fromkeys(["skin", "white", "steel", "gold", "accent"], plaster) | {"dark": soft, "glass": soft, "pcb": ink, "chip": ink, "rubber": ink, "component": plaster, "line": mat("ln", "9ba5ad", 0, 0.8, bevel=0), "darkline": mat("dl", "3a434b", 0, 0.8, bevel=0)}
        dress(d, look)
        # each part turned so its flattest side is down, seen from above
        lay = {}
        for n, o in d.parts.items():
            m = d.home[n]
            pts = [m @ v.co for v in o.data.vertices]
            best = None
            for r in [(0, 0, 0), (90, 0, 0), (0, 90, 0)]:
                R = Euler([math.radians(x) for x in r]).to_matrix().to_4x4()
                for z in (0, 90):
                    Q = Matrix.Rotation(math.radians(z), 4, "Z") @ R
                    q = [Q @ p for p in pts]
                    lo = Vector([min(p[i] for p in q) for i in range(3)])
                    hi = Vector([max(p[i] for p in q) for i in range(3)])
                    s = hi - lo
                    cost = s.z * 6 + (0.25 * s.y if s.y > s.x else 0) * (1 if s.y > 0.5 else 0.2)
                    if best is None or cost < best[0]:
                        best = (cost, Q, lo, s)
            lay[n] = best[1:]
        # rows, tallest first, spread to the full width; the scale that just fits the table
        order = sorted(lay, key=lambda n: -lay[n][2].y)

        gap = 0.055

        def rows(k):
            out, row, x = [], [], 0
            for n in order:
                s = lay[n][2] * k
                if row and x + s.x > W:
                    out.append((row, x - gap, max(lay[a][2].y * k for a in row)))
                    row, x = [], 0
                row.append(n)
                x += s.x + gap
            out.append((row, x - gap, max(lay[a][2].y * k for a in row)))
            return out, sum(r[2] for r in out) + gap * (len(out) - 1)
        k = 2.0
        while rows(k)[1] > H and k > 0.2:
            k *= 0.985
        rr, tall = rows(k)
        flat, boxes = {}, []
        y = tall / 2 + (H - tall) / 2 * 0.0
        vgap = 0.055 + (H - tall) / max(len(rr) - 1, 1) * 0.6
        total = sum(r[2] for r in rr) + vgap * (len(rr) - 1)
        y = total / 2
        for row, wide, high in rr:
            extra = (W - wide) / max(len(row) - 1, 1)
            extra = min(extra, 0.35)
            x = -(wide + extra * (len(row) - 1)) / 2
            for n in row:
                Q, lo, s = lay[n]
                cx, cy = x + s.x * k / 2, y - high / 2
                flat[n] = Matrix.Translation((cx, cy, 0)) @ Matrix.Scale(k, 4) @ Matrix.Translation((-(lo.x + s.x / 2), -(lo.y + s.y / 2), -lo.z)) @ Q
                boxes.append([n, round(cx - s.x * k / 2, 4), round(cy + s.y * k / 2, 4), round(s.x * k, 4), round(s.y * k, 4)])
                x += s.x * k + gap + extra
            y -= high + vgap
        # assembled: lying (or standing) on the same table, seen from straight above
        A = Euler([math.radians(-x) for x in tilt[name]]).to_matrix().to_4x4() if name in ("radio", "speaker") else Matrix()
        if name in ("radio", "speaker"):
            A = Matrix.Rotation(math.radians(-90), 4, "X")
        if name == "radio":
            A = Matrix.Rotation(math.radians(90), 4, "Z") @ A
        ks = {"jet": 1.3, "drone": 1.12, "radio": 1.25, "car": 1.35, "speaker": 1.2}[name]
        A = Matrix.Scale(ks, 4) @ A
        low = min((A @ (d.home[n] @ Vector(b))).z for n, o in d.parts.items() for b in o.bound_box)
        A = Matrix.Translation((0, 0, -low + 0.003)) @ A
        ground(0, mat("table", "b4c7d6", 0, 0.75, bevel=0))
        world("dfe9f2", 0.55)
        area((-3.0, 2.6, 3.4), 1.3, 175, "fffdf8")
        camera((0, 0, 12), ortho=3.6)
        rnd = random.Random(4)
        late = {n: rnd.random() for n in d.parts}
        rank = {n: d.seq[n][1] for n in d.parts}
        lo_r = min(rank.values())
        if ONLY is None or 0 in ONLY:
            os.makedirs(f"{OUT}/02-flat-lay/img", exist_ok=True)
            # part boxes as fractions of the picture (3.6 wide, 2.25 tall)
            js = [[n, round((x + 1.8) / 3.6, 4), round((1.125 - y0) / 2.25, 4), round(w / 3.6, 4), round(h / 2.25, 4)] for n, x, y0, w, h in boxes]
            open(f"{OUT}/02-flat-lay/img/{name}.json", "w").write(json.dumps(js))
        for f in frames(N):
            u = f / (N - 1)
            for n, o in d.parts.items():
                on = (rank[n] - lo_r) / max(1 - lo_r, 1e-6)
                e = ease(clamp((u - 0.03 - 0.5 * on) / 0.44))
                m = mix(flat[n] @ d.home[n], A @ d.home[n], e)
                lift = math.sin(math.pi * e) * (0.5 + 0.3 * late[n])
                o.matrix_world = Matrix.Translation((0, 0, lift)) @ m
            bpy.context.view_layer.update()
            q = (800, 500) if DRAFT else ((1920, 1200) if f in (0, N - 1) else (1280, 800))
            shoot(f"{OUT}/02-flat-lay/img/{name}/{f:02d}.webp", *q, quality=82 if f in (0, N - 1) else 70)


# ---------- 06 See-through: the same picture twice, solid and clear ----------
def clear():
    shell = {
        "jet": ["fuselage_aft", "fuselage_fwd", "fuselage_mid", "wing_l", "wing_r", "canard_l", "canard_r", "fin", "radome", "canopy", "windscreen", "intake_l", "intake_r", "flap_l", "flap_r", "rudder", "elevon_in_l", "elevon_in_r", "elevon_out_l", "elevon_out_r", "airbrake_l", "airbrake_r", "doors_main_l", "doors_main_r", "doors_nose"],
        "drone": ["arm_fl", "arm_fr", "arm_rl", "arm_rr", "frame_top", "frame_bottom", "prop_fl", "prop_fr", "prop_rl", "prop_rr", "battery", "cam_plates"],
        "radio": ["body", "radome", "heatsink", "port_panel", "filter", "array"],
        "car": ["body", "tailgate", "seat_l", "seat_r", "dashboard", "floor"],
        "speaker": ["cabinet", "baffle", "rear_panel", "control_panel", "handle", "grille"],
    }
    view = {"jet": (-60, 24, 3.4), "drone": (-60, 30, 3.6), "radio": (-62, 10, 5.5), "car": (-58, 18, 3.9), "speaker": (-70, 16, 4.0)}
    tint = {"jet": "6f93ff", "drone": "36cfd8", "radio": "9678ff", "car": "56aeff", "speaker": "ff6fa8"}
    for name in picked(DEVICES):
        for clean in (0, 1):
            st.reset(48 if DRAFT else 200, film=False, exposure=0.62)
            world("ffffff", 0.9)
            d = Device(name, lines=0.0 if clean else 0.0009)
            hexv = tint[name]
            white = mat("w", "eceef2", 0, 0.32, coat=0.5)
            look = {
                "skin": white, "dark": mat("dk", "2a2d36", 0.1, 0.35, coat=0.3), "glass": mat("gl", "20242e", 0.1, 0.05, coat=1), "steel": mat("s", "c3c8d2", 1, 0.2), "gold": mat("g", "d5d8e2", 1, 0.22), "chip": mat("c", "14161c", 0.1, 0.3),
                "pcb": mat("p", "2743d8", 0, 0.35, coat=0.6), "rubber": mat("r", "191b21", 0, 0.5), "white": mat("wh", "ffffff", 0, 0.35), "accent": mat("ac", hexv, 0, 0.3, coat=0.5), "component": mat("co", "e9edf6", 0.6, 0.3), "line": lambda n, d=d: mat("lk", "3a3f4b", 0, 0.6, bevel=0) if kind(d.name, n) in ("dark", "rubber", "glass", "chip") else mat("ln", "9aa2b2", 0, 0.6, bevel=0),
            }
            d.glow = 2.4
            dress(d, look)
            if clean:
                gl = mat("clear", hexv, 0, 0.04, glass=1.0, ior=1.12, alpha=1)
                nt = gl.node_tree
                if "thin" not in nt.nodes:                                # clear plastic you can see straight through: mostly transparent, bright at the edges
                    out = nt.nodes["Material Output"]
                    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); tr.name = "thin"
                    tr.inputs[0].default_value = tuple(1 - (1 - c) * 0.36 for c in st.lin(hexv)[:3]) + (1,)
                    gs = nt.nodes.new("ShaderNodeBsdfGlossy")
                    gs.inputs["Roughness"].default_value = 0.06
                    df = nt.nodes.new("ShaderNodeBsdfPrincipled")
                    df.inputs["Base Color"].default_value = st.lin(hexv)
                    df.inputs["Roughness"].default_value = 0.15
                    lw = nt.nodes.new("ShaderNodeLayerWeight")
                    lw.inputs[0].default_value = 0.32
                    m1, m2 = nt.nodes.new("ShaderNodeMixShader"), nt.nodes.new("ShaderNodeMixShader")
                    nt.links.new(lw.outputs["Facing"], m1.inputs[0])
                    nt.links.new(tr.outputs[0], m1.inputs[1]); nt.links.new(df.outputs[0], m1.inputs[2])
                    m2.inputs[0].default_value = 0.09
                    nt.links.new(m1.outputs[0], m2.inputs[1]); nt.links.new(gs.outputs[0], m2.inputs[2])
                    nt.links.new(m2.outputs[0], out.inputs["Surface"])
                for n in shell[name]:
                    if n in d.parts:
                        st.put(d.parts[n], gl)
                for n, o in d.details:
                    if n in shell[name]:
                        st.put(o, gl)
                for o in d.darks:
                    bpy.data.objects.remove(o)
            az, el, dist = view[name]
            ground(d.low() - 0.004, mat("fl", "f1f3fa", 0, 0.35, bevel=0))
            area((0, 1.0, 4), 4, 130)
            area((-3.5, -1.5, 1.6), 1.5, 60, hexv)
            area((3.5, 1.5, 1.4), 1.2, 70, "ffffff")
            camera(orbit(az, el, dist), to=(0, 0, -0.06), lens=58)
            q = (800, 500) if DRAFT else (2000, 1250)
            shoot(f"{OUT}/06-see-through/img/{name}-{'clear' if clean else 'solid'}.webp", *q, quality=84)


# ---------- 07 Five colours: a colour each, everything in it ----------
HUES = {"jet": ("2f49ff", "1a2de0", "9db0ff"), "drone": ("00a88f", "007d6b", "9df0de"), "radio": ("6b2fe8", "4a14bf", "cbb0ff"), "car": ("e8336d", "b8124a", "ffb3cb"), "speaker": ("ffdf2e", "e3bd00", "fff6b0")}


def colours():
    N = 26
    view = {"jet": (-62, 30, 5.0, 3.6), "drone": (-60, 34, 4.4, 3.6), "radio": (-66, 14, 5.0, 4.3), "car": (-56, 24, 5.0, 3.6), "speaker": (-68, 18, 5.2, 3.8)}
    for name in picked(DEVICES):
        st.reset(28 if DRAFT else 48, film=True, view="Standard", look="None")
        base, deep, pale = HUES[name]
        d = Device(name, lines=0.0012, lanes=False)
        a, b, c = mat("a", base, 0, 0.38, coat=0.25), mat("b", deep, 0, 0.38, coat=0.25), mat("c", pale, 0, 0.42, coat=0.2)
        look = {"skin": a, "dark": b, "glass": b, "steel": c, "gold": c, "chip": b, "pcb": b, "rubber": b, "white": c, "accent": c, "component": c, "line": b, "darkline": b}
        dress(d, look)
        world(pale, 0.55)
        area((-2.5, -2.2, 3.4), 2.2, 135, "ffffff")
        area((3, 2, 1.5), 1.6, 45, pale)
        az, el, d0, d1 = view[name]
        first = min(q[1] for q in d.seq.values())
        for f in frames(N):
            u = f / (N - 1)

            def t(n, u=u):
                on = (d.seq[n][1] - first) / max(1 - first, 1e-6)
                return 1 - ease(clamp((u - 0.02 - 0.42 * on) / 0.5))
            d.pose(t, 1.4, 0.3)
            e = ease(u)
            if bpy.context.scene.camera:
                bpy.data.objects.remove(bpy.context.scene.camera)
            camera(orbit(az - 34 * (1 - e), el, d0 + (d1 - d0) * e), lens=60)
            q = (500, 500) if DRAFT else (1000, 1000)
            shoot(f"{OUT}/07-five-colours/img/{name}/{f:02d}.webp", *q, quality=78)


# ---------- 09 Close-up: real materials, daylight, a shallow focus ----------
def closeup():
    def real():
        return {
            "skin": mat("skin", "c9ced2", 0.25, 0.36, coat=0.15, noise=0.06), "dark": mat("dk", "17181b", 0.0, 0.38, coat=0.35, noise=0.06), "glass": mat("gl", "31404a", 0.1, 0.04, coat=1), "steel": mat("st", "c9ccd0", 1, 0.24, noise=0.08),
            "gold": mat("au", "cfd3d6", 1, 0.24), "chip": mat("ch", "141518", 0, 0.42, noise=0.05), "pcb": mat("pcb", "12306b", 0, 0.32, coat=0.7), "rubber": mat("ru", "26282d", 0, 0.5, noise=0.08, coat=0.15), "white": mat("wh", "eeeeea", 0, 0.4, coat=0.2),
            "accent": mat("ac", "2747ff", 0, 0.3, coat=0.4), "component": mat("co", "b9bcc2", 0.8, 0.3), "line": mat("ln", "2a2c30", 0, 0.7, bevel=0),
        }
    # name: device, part looked at, hidden parts, camera (az, el, distance), lens, f-stop, how far apart, nudge of the point looked at
    SHOTS = {
        "lanes": ("radio", "asic", ["radome", "array", "filter", "shield", "gasket", "screws"], (-66, 30, 1.15), 70, 0.9, 0, (0.02, 0, -0.1)),
        "radar": ("jet", "radar", ["radome"], (-30, 12, 0.95), 70, 1.0, 0, (-0.04, 0, 0)),
        "nozzle": ("jet", "nozzle", [], (146, 14, 1.15), 70, 1.0, 0, (0.06, 0, 0)),
        "flight": ("drone", "fc", ["battery", "strap", "frame_top", "top_screws", "standoffs"], (-52, 40, 1.3), 70, 0.8, 0, (0, 0, 0.02)),
        "motor": ("drone", "motor_fr", [], (-66, 24, 1.35), 70, 0.8, 0, (0, 0, 0.04)),
        "board": ("car", "sbc", ["body", "tailgate", "seat_l", "seat_r", "floor", "wheel_rl", "wheel_rr", "wheel_nuts"], (-60, 34, 0.75), 70, 1.0, 0, (0, 0, 0)),
        "woofer": ("speaker", "woofer", ["grille"], (-52, 16, 1.9), 70, 0.7, 0, (0.05, 0, 0)),
        "knob": ("speaker", "knob", [], (-66, 24, 1.15), 70, 0.7, 0, (0, 0, 0)),
        "cockpit": ("jet", "canopy", [], (-50, 22, 1.5), 70, 0.8, 0, (0.02, 0, 0)),
        "props": ("drone", "battery", [], (-60, 74, 3.4), 60, 0.5, 0, (0, 0, 0)),
    }
    for name in picked(list(SHOTS)):
        dev, part, gone, (az, el, dist), lens, stop, t, nudge = SHOTS[name]
        st.reset(48 if DRAFT else 160, film=False, exposure=0.2)
        world("dbe6f2", 0.75)
        d = Device(dev, lines=0.0007)
        d.glow = 1.6
        dress(d, real())
        for n in gone:
            o = d.parts.pop(n, None)
            if o:
                for ch in [*o.children]:
                    bpy.data.objects.remove(ch)
                bpy.data.objects.remove(o)
        at = d.mid[part] + Vector(nudge)
        ground(-1.2, mat("bg", "dfe3e6", 0, 0.8, bevel=0))
        area(tuple(at + Vector((-1.4, 1.2, 1.9))), 1.0, 42, "fff6ea", to=at)
        area(tuple(at + Vector((1.8, -0.4, 0.8))), 0.7, 14, "cfe0ff", to=at)
        camera(tuple(at + Vector(orbit(az, el, dist))), to=at, lens=lens, fstop=stop, focus=at)
        q = (720, 480) if DRAFT else (1920, 1280)
        shoot(f"{OUT}/09-close-up/img/{name}.webp", *q, quality=84)


SETS = {"blackout": blackout, "flatlay": flatlay, "clear": clear, "colours": colours, "closeup": closeup}
if args and args[0] == "world":
    import small_world
    small_world.build(OUT, DRAFT)
elif args and args[0] in SETS:
    SETS[args[0]]()
else:
    sys.exit(f"Name a set: {', '.join([*SETS, 'world'])}")
