/* The ring on the first page: how AI and an engineer work together, iteration by iteration.
 *
 * Outwards, in colour, are the proposals of AI. Inwards, in black, is the line of the engineer who refines them. Every
 * iteration swings less than the one before, until the line closes as an exact circle.
 *
 *   RING.draw(g, map, state)   draws it on a canvas. map(angle, out) gives the place on the screen of a point on the ring:
 *                              the angle runs clockwise from the top, `out` is how far outside the circle, in radii
 *   RING.at(T)                 its state after T iterations; from RING.N on it closes, and at RING.N + 1 it is closed
 *   RING.dust()                one point of the coloured dust that lies where the proposals are
 *   RING.layer()               a canvas behind the 3D stage
 *
 * site.js gives it its place and its words; the words are in index.html (.ring).
 */
window.RING = (() => {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => ease((x - a) / (b - a));
  const RUN = [[10, 158, 199], [31, 71, 255], [125, 36, 250], [255, 51, 143]], INK = [11, 12, 18], GREY = [211, 214, 223], SOFT = [128, 133, 148], rgb = (c, a) => `rgba(${c.map(Math.round)},${a})`, tone = (h) => { const x = cl(h) * 3, i = Math.min(2, Math.floor(x)); return RUN[i].map((v, q) => mix(v, RUN[i + 1][q], x - i)); };
  const chance = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };   // the same every time

  // the five iterations: how far each one swings, and how much of the ring it takes. The rest is the exact line.
  const SWING = [1, .60, .34, .17, .06], WIDE = [.26, .21, .17, .13, .10], N = SWING.length, CUT = [0]; WIDE.forEach((w) => CUT.push(CUT[CUT.length - 1] + w * TAU));
  const OUT = .34, IN = .21, FULL = 1 + OUT * 1.05;   // the widest swing out and in, and how far the whole drawing reaches, in radii
  const bump = (u) => Math.sin(PI * cl(u)) ** 1.25, at = (T) => { const k = Math.min(N - 1, Math.floor(T)); return { k, f: T - k, rest: T - N }; };

  // Within an iteration AI starts, and the engineer follows: LAG is how far AI has come by then
  const LAG = .36, ai = (f) => ease(f / (1 - LAG)), engineer = (f) => ease((f - LAG) / (1 - LAG));
  const draw = (g, map, { k, f, rest }, { R, al = 1 }) => {
    if (al <= .003) return; g.lineCap = g.lineJoin = 'round'; const drafts = Math.round(cl(R / 20, 7, 13)), thin = cl(R / 165, 1.1, 1.8), fat = cl(R / 78, 2.2, 3.8), dot = cl(R / 48, 3.2, 5.6), Q = 64;
    const line = (P, c, a, w) => { if (P.length < 2) return; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.lineWidth = w; g.strokeStyle = rgb(c, a); g.stroke(); }, sq = (p, r, c, a) => { g.fillStyle = rgb(c, a); g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); };
    const arc = (a, b, c, o, w) => { const m = Math.max(2, Math.ceil((b - a) / TAU * 150)), P = []; for (let i = 0; i <= m; i++) P.push(map(mix(a, b, i / m), 0)); line(P, c, o, w); };
    arc(0, TAU, GREY, al, 1);
    for (let i = 0; i <= k; i++) { const past = i < k || rest > 0, a = CUT[i], b = CUT[i + 1], m = Math.round(Q * (past ? 1 : ai(f))), n = Math.round(Q * (past ? 1 : engineer(f)));
      if (m) for (let j = 0; j < drafts; j++) { const h = j / (drafts - 1), v = OUT * SWING[i] * mix(.30, 1, h) * (1 + .05 * Math.sin(j * 2.1 + i)), lean = mix(.86, 1.16, chance(j, i)), P = []; for (let q = 0; q <= m; q++) P.push(map(mix(a, b, q / Q), v * bump((q / Q) ** lean))); line(P, tone(h), (m < Q ? 1 : .78) * al, thin); if (m < Q) sq(P[P.length - 1], 2, tone(h), al); }
      if (n) { const P = []; for (let q = 0; q <= n; q++) P.push(map(mix(a, b, q / Q), -IN * SWING[i] * bump(q / Q))); line(P, INK, al, fat); if (n < Q) sq(P[P.length - 1], dot * .75, INK, al); } }
    for (let i = 0; i <= k; i++) sq(map(CUT[i], 0), dot, INK, al);
    // the number of each iteration, where it starts
    g.font = `500 ${R > 170 ? 13 : 11}px Figtree, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i <= k; i++) { const p = map(CUT[i], (dot + 15) / R); g.fillStyle = rgb(i === k && rest <= 0 ? INK : SOFT, al); g.fillText(i + 1, p[0], p[1] + 1); }
    if (rest > 0) { const end = ease(rest); arc(CUT[N], mix(CUT[N], TAU, end), INK, al, fat); sq(map(CUT[N], 0), dot, INK, al); sq(map(0, 0), dot * mix(1, 1.8, end), INK, al); }
  };

  const dust = () => { const r = Math.random; if (r() < .16) { const q = r() * TAU; return [Math.sin(q), Math.cos(q), (r() - .5) * .02]; } let i = 0, x = r() * SWING.reduce((a, b) => a + b); while (i < N - 1 && x > SWING[i]) x -= SWING[i++]; let u = r(); while (r() > bump(u)) u = r(); const v = 1 + OUT * SWING[i] * bump(u) * r() ** .8 * 1.04, q = mix(CUT[i], CUT[i + 1], u); return [Math.sin(q) * v, Math.cos(q) * v, (r() - .5) * .05]; };
  // only wiped when something was painted on it
  const layer = () => { const c = document.createElement('canvas'), g = c.getContext('2d'); let used = false; c.className = 'under'; c.setAttribute('aria-hidden', 'true'); document.getElementById('stage').before(c); const size = () => { const d = Math.min(2, devicePixelRatio || 1); c.width = c.clientWidth * d; c.height = c.clientHeight * d; used = false; }; size(); addEventListener('resize', size); return { c, clear() { if (used) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); used = false; } }, pen() { const d = c.width / c.clientWidth; g.setTransform(d, 0, 0, d, 0, 0); used = true; return g; } }; };
  return { draw, at, dust, layer, N, FULL, LAG, step };
})();
