# The design studies and their kit

`designs/` holds twenty whole-site designs for Peak Solutions, each a page of
its own (`designs/NN-name/index.html`, one file, opens straight from disk).
`designs/index.html` is the board that shows them side by side (its pictures
are plain screenshots in `designs/thumbs/`, 1440 × 900 scaled to 720 × 450). They are
studies to choose from: the site itself is still `index.html` in the root.

Every study uses the same three things, so that none of them retypes the
site's words or reimplements the 3D sequence:

| File | What it is |
| --- | --- |
| `js/stage3d.js` | The 3D stage. A page that sets `window.PS_STAGE` before loading it gets the stage mounted where it asks (see the top of that file for every option). |
| `designs/kit/kit.js` | `PSKit`: the site's words as data, the stage mounted for you, and a player that moves the sequence along by itself. |
| `designs/kit/kit.css` | A reset and the styles of the stage's own pieces (labels, read-out, stills). Nothing of a study's look. |

## How a study is put together

```html
<link rel="stylesheet" href="../kit/kit.css">
<script type="importmap">{ "imports": { "three": "…three@0.170.0/build/three.module.js", "three/addons/": "…/examples/jsm/" } }</script>
…
<div id="stage"></div>
…
<script src="../../js/models/jet.js"></script>      <!-- and drone, radio, car, speaker, mark -->
<script src="../../js/main.js"></script>            <!-- for the timeline only: it does nothing else here -->
<script src="../kit/kit.js"></script>
<script>
  PSKit.stage({ host: '#stage', area: { x0: .2, y0: .4, x1: .8, y1: .85 }, avoid: 'top' });
  const P = PSKit.player({ autoplay: 'first' }).keys().wheel();
  PSKit.captions(P, '#texts');                       // every [data-cap] block follows the sequence
</script>
<script src="../../js/stage3d.js"></script>          <!-- last -->
```

## The stage: `PSKit.stage(options)`

`host` is the element the canvas fills (give it a size and a position). The
rest say where things go, as fractions of that canvas (`{ x0, y0, x1, y1 }`, or
a function of its width and height that returns one):

- `area`: where the finished device is framed. `fill: { x, y }` is how much of
  that area it may take (this too may be a function of the canvas size).
- `cloud`: where loose parts may float (default: the area).
- `labels`: where the callout labels may go. `callouts: false` leaves them out.
- `avoid`: the side the text is on (`'left'`, `'right'`, `'top'`, `'bottom'`):
  parts do not fly in across it.
- `theme`: `'night'` draws light on dark, `'metal'` draws machined metal with a
  ground shadow; otherwise black on white.
- `readout`: an element that gets the SERDES bring-up read-out while the
  radio's lanes come up. `window.PS3D.card` says how much of it shows (0…1).
- `hover: true` lifts the part under the pointer off a finished device and
  calls `onHover({ device, name, note })`; `sweep: true` sends a band of light
  across each finished device.

If 3D cannot run (no WebGL, or the library did not load), a still of each
device from `designs/kit/img/` stands in, in the same area.

While it runs, `window.PS3D.info()` says what the stage is showing (device,
what it is doing and how far, heading and pitch in radians, parts fitted of
total) and `window.PS3D.parts(id)` lists a device's parts in build order.

## The player: `PSKit.player(options)`

Chapter 0 is the opening (the first device exploded); chapters 1–6 are the
devices, each finished and shown. `PSKit.CH` holds the moment of each on the
timeline (0…1).

| Option | Meaning |
| --- | --- |
| `speed`, `film` | Screens of the timeline played a second: when stepping, and when playing hands-free. |
| `dwell` | How long it rests on a finished device when playing hands-free (ms). |
| `autoplay` | `'first'`: the first device builds by itself on opening. `'film'`: it plays right through. `wait` is the pause before that. |
| `loop`, `loopTo` | Start over after the last device, from that chapter. |
| `idle` | Move on a device by itself after this long with nothing touched (ms). |
| `sway` | How much the model leans to the pointer (0 for none). |

Methods: `go(i, { cut })`, `next()`, `prev()`, `play()`, `pause()`, `toggle()`,
`seek(p, soft)`, `show(n, apart)` (a device finished, or as its loose parts),
`on(fn)` (called every frame with the state), and the ways in:

- `pin(section, { lead })`: ties the sequence to the page's scroll. The
  section becomes one screen of scroll per chapter and one gesture of the wheel
  (or an arrow key) moves exactly one chapter; past either end the page scrolls
  normally. With `lead`, the first device builds by itself under the opening
  text.
- `wheel(target)`, `keys()`, `swipe(target)`, `drag(target)`: one gesture, one
  chapter, on pages that do not scroll (and dragging turns the model).

`PSKit.captions(P, within)` gives every `[data-cap="hero|<device id>"]` block
its opacity by the site's own rule, and switches on its `[data-at="0.4"]` rows
as the device is built.

## The words: `PSKit.C`

`hero`, `devices` (with `tech` rows, `client`, `when`), `services`, `process`,
`record`, `lab`, `contact`, `footer`: taken from `index.html`. Change the
words there and here together. Helpers: `PSKit.mark(h)`, `wordmark()`,
`icon(i)`, `tech(device)`, `fields()`, `mailto(form)`.

## In the address

- `?c=3` opens at chapter 3; `?p=0.47` freezes the sequence at that moment.
- `?bare` leaves out the tab that leads from one study to the next.
- `[` and `]` go to the study before and after.

## The stills

`designs/kit/img/<device>.png` are drawn by the stage itself
(`designs/kit/still.html`). After rebuilding the models, take them again:

```sh
node tools/design-stills.mjs            # every device
node tools/design-stills.mjs drone car  # only these
```
