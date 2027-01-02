/* The ring round the jet, after the first page: how AI and an engineer work together, iteration by iteration.
 *
 * Outwards, in colour, are the proposals of AI. On the circle, in black, is the line of the engineer who refines them. There
 * are five stations on the circle, one for each iteration, and each is filled when the engineer reaches it. Every iteration
 * swings less than the one before.
 *
 *   RING.draw(g, map, state)   draws it on a canvas. map(angle, out) gives the place on the screen of a point on the ring:
 *                              the angle runs clockwise from the top, `out` is how far outside the circle, in radii
 *                              grow, from 0 to 1, draws the empty circle and its stations, before the iterations start
 *   RING.at(T)                 its state after T iterations. From RING.N on it is finished
 *   RING.head(state)           how far round the engineer has come, as an angle
 *   RING.CUT                   the angles of the stations: CUT[0] is the start, CUT[5] the end, both at the top
 *   RING.dust()                one point of the coloured dust that lies where the proposals are
 *   RING.layer()               a canvas behind the 3D stage
 *
 * site.js gives it its place and its words; the words are in index.html (.ring).
 */
window.RING = (() => {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => ease((x - a) / (b - a));
  const RUN = [[10, 158, 199], [31, 71, 255], [125, 36, 250], [255, 51, 143]], INK = [11, 12, 18], GREY = [211, 214, 223], OPEN = [150, 155, 170], rgb = (c, a) => `rgba(${c.map(Math.round)},${a})`, tone = (h) => { const x = cl(h) * 3, i = Math.min(2, Math.floor(x)); return RUN[i].map((v, q) => mix(v, RUN[i + 1][q], x - i)); };
  const chance = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };   // the same every time

  // the five iterations: how far each one swings. They take a fifth of the ring each
  const SWING = [1, .60, .34, .17, .06], SUM = SWING.reduce((a, b) => a + b), N = SWING.length, CUT = Array.from({ length: N + 1 }, (_, i) => i / N * TAU), OUT = .34;
  const bump = (u) => Math.sin(PI * cl(u)) ** 1.25, at = (T) => { const k = Math.min(N - 1, Math.floor(T)); return { k, f: T - k, rest: T - N }; };

  // Within an iteration AI starts, and the engineer follows: LAG is how far AI has come by then
  const LAG = .36, ai = (f) => ease(f / (1 - LAG)), engineer = (f) => ease((f - LAG) / (1 - LAG)), head = ({ k, f, rest }) => (rest > 0 ? TAU : mix(CUT[k], CUT[k + 1], engineer(f)));
  const draw = (g, map, state, { R, al = 1, grow = 1 }) => {
    if (al <= .003 || grow <= 0) return; const { k, f, rest } = state, a = head(state), drafts = Math.round(cl(R / 20, 7, 13)), thin = cl(R / 165, 1, 1.8), fat = cl(R / 90, 1.8, 3), dot = cl(R / 32, 4.5, 8.5), Q = 64; g.lineCap = g.lineJoin = 'round';
    const line = (P, c, o, w) => { if (P.length < 2) return; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.lineWidth = w; g.strokeStyle = rgb(c, o * al); g.stroke(); }, arc = (from, to, c, o, w) => { if (to - from < .0005) return; const m = Math.max(2, Math.ceil((to - from) / TAU * 200)); line(Array.from({ length: m + 1 }, (_, i) => map(mix(from, to, i / m), 0)), c, o, w); };
    const disc = (p, r, c, open) => { g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fillStyle = open ? rgb([255, 255, 255], al) : rgb(c, al); g.fill(); if (open) { g.lineWidth = open; g.strokeStyle = rgb(c, al); g.stroke(); } };
    const round = ease(grow) * TAU; arc(0, round, GREY, 1, 1);
    for (let i = 0; i <= k; i++) { const m = Math.round(Q * (i < k || rest > 0 ? 1 : ai(f))); if (m) for (let j = 0; j < drafts; j++) { const h = j / (drafts - 1), v = OUT * SWING[i] * mix(.30, 1, h) * (1 + .05 * Math.sin(j * 2.1 + i)), lean = mix(.86, 1.16, chance(j, i)), P = []; for (let q = 0; q <= m; q++) P.push(map(mix(CUT[i], CUT[i + 1], q / Q), v * bump((q / Q) ** lean))); line(P, tone(h), m < Q ? 1 : .78, thin); } }
    arc(0, a, INK, 1, fat);
    for (let i = 1; i <= N; i++) { const on = a >= CUT[i] - .01; const seen = ease((round - CUT[i] + .5) / .5); if (seen > .02) disc(map(CUT[i], 0), dot * seen, on ? INK : OPEN, on ? 0 : 1.6); }
    if (a > 0 && a < TAU) disc(map(a, 0), dot * .55, INK);
  };

  const dust = () => { const r = Math.random; if (r() < .16) { const q = r() * TAU; return [Math.sin(q), Math.cos(q), (r() - .5) * .02]; } let i = 0, x = r() * SUM; while (i < N - 1 && x > SWING[i]) x -= SWING[i++]; let u = r(); while (r() > bump(u)) u = r(); const v = 1 + OUT * SWING[i] * bump(u) * r() ** .8 * 1.04, q = mix(CUT[i], CUT[i + 1], u); return [Math.sin(q) * v, Math.cos(q) * v, (r() - .5) * .05]; };
  // only wiped when something was painted on it
  const layer = () => { const c = document.createElement('canvas'), g = c.getContext('2d'); let used = false; c.className = 'under'; c.setAttribute('aria-hidden', 'true'); document.getElementById('stage').before(c); const size = () => { const d = Math.min(2, devicePixelRatio || 1); c.width = c.clientWidth * d; c.height = c.clientHeight * d; used = false; }; size(); addEventListener('resize', size); return { c, clear() { if (used) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); used = false; } }, pen() { const d = c.width / c.clientWidth; g.setTransform(d, 0, 0, d, 0, 0); used = true; return g; } }; };
  return { draw, at, head, dust, layer, N, CUT, LAG, step };
})();
