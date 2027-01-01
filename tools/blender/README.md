# The blueprint models

Every device the site assembles is built by a Python module in
`peak/devices/`, run inside Blender. The modules are the source: change one,
rebuild, and the site picks it up. Nothing is modelled by hand.

    tools/build-models.sh                     build every device
    tools/build-models.sh drone               build one
    tools/build-models.sh drone --preview /tmp/shots     ...and render pictures of it
    tools/build-models.sh drone --blend       ...and save assets/models/drone.blend to open in Blender
    OUT=/tmp/try tools/build-models.sh drone --preview /tmp/try/shots    build elsewhere, leave the site alone

A build writes `assets/models/<device>.glb` and `js/models/<device>.js` (the
same GLB as base64, so the page also works opened straight from disk).

    build.py              entry point: one empty scene and one GLB per device
    peak/lib.py           primitives, parts, lines, export
    peak/preview.py       the pictures --preview renders
    peak/devices/         one module per device; __init__.py lists them
    peak/bench.py         what the tools of the Lab share (iron, caliper, scope and so on; built only by name)

## Looking at a device

`--preview <dir>` renders four pictures per device: assembled, and pulled apart
along its mounts (every part moved out by its `ex`), from the front quarter and
the rear quarter. They are rough renders for checking shape, detail and which
way parts go on. To see it as the site draws it, rebuild and open
`index.html`; `?p=0.4` in the address freezes the scroll at 40 %.

## What a device module must do

It has one function, `build()`, which makes the device in the current scene
and returns its top-level empty, named exactly like the module:

    from ..lib import *

    def build():
        g = group("drone")
        P = {}

        def add(name, shape, ex=(0, 0, 0), seq=(0.0, 1.0), **kw):
            P[name] = part(g, name, shape, ex, seq, **kw)

        def plate(bm):                       # a shape is a function that fills a bmesh
            box(bm, (1.0, 0.6, 0.02))
        add("frame", plate, (0, 0, 0), (0.00, 0.12))
        ...
        emit(P)                              # writes the lines, details and dark linings
        return g

`peak/devices/radio.py` is the one to read as an example.

### Space and size

- Z is up. Say in the module's docstring which way the device faces.
- Any units: the site scales every device to the same size on screen. Mount
  distances (`ex`) are in the device's own units.

### Parts

A part is one rigid piece that moves as a unit. Its name is how the site refers
to it (callout labels, close-ups), so renaming one means updating
`js/stage3d.js`. For each part:

- `ex`: the last stretch of its way in, as a vector from its seat to where
  that stretch starts. It points the way you would pull the part off: away
  from what it mounts on. Long enough to clear what it passes through,
  typically a fifth to a half of the device's size. The part the device is
  built on has `(0, 0, 0)`.
- `seq`: `(t0, t1)`, when it sets off and when it is seated, as fractions of
  the build. The part everything is built on comes first (it must have the
  earliest `t1`); then inside-out, in an order the thing could really be put
  together in; covers late; fasteners last. Neighbouring windows overlap, so
  several parts are always on their way.
- `spin`: turns about its mount axis on the way in. For bolts, nuts and knobs.
- `w`: outline weight. 1 for normal parts, about 0.55 for fine hardware.

Where the loose parts float in the exploded view is decided by the site, at
random, to suit the window. The model only says where each part seats and how
it goes on.

### What travels with a part

- `line(owner, kind, points, closed=False)`: lines drawn on the part. `kind` is
  `"seam"` (black: structure, edges of openings), `"panel"` (grey: panel lines,
  outlines, labels' boxes) or `"rivet"` (a dotted row: fasteners, vias, pins).
  Put them on the surface or a hair above it.
- `det(owner)`: a bmesh for small hardware on the part (connectors, chips,
  bolts, pipes, cables). Drawn with a finer outline.
- `drk(owner)`: a bmesh for dark linings (the inside of an opening, a socket,
  a lens).
- `seam(P, child, hosts)`: works out the lines where one part passes through
  others and stores them with the child.
- Lines named `lane_<group><n>_<t|r><p|n>` and `led_<n>` are signal lanes and
  link lamps: see `radio.py` and LANES in `js/stage3d.js`.

### Look

- A technical drawing: white solids, black outlines, fine detail. Dense is
  good: fastener rows, panel lines, ribs, connectors, cables, labels' outlines.
  Large blank faces read as toy-like.
- Generic and schematic. No logos, lettering, serial numbers or brand shapes.
- Budget: about 15,000 triangles and 3,000 line segments a device (the jet is
  the exception), so each GLB stays under roughly 350 kB.

## Adding a device

1. Write `peak/devices/<name>.py` and add the name to `peak/devices/__init__.py`.
2. `tools/build-models.sh <name> --preview <dir>` until it looks right.
3. Add `<script src="js/models/<name>.js"></script>` to `index.html`.
4. Add it to `DEVICES` in `js/main.js` (order, lengths, labels) and give it a
   view, callouts and dust in `js/stage3d.js`; its text is in `index.html`.
