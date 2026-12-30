/* The ring. Outwards, in colour, AI proposes; inwards, in black, an engineer refines. Every iteration swings less, until
 * the line closes as an exact circle.
 *
 *   RING.draw(g, map, state, options)   on one canvas, or on [behind, before] when the ring goes round something
 *   map(q, v, z)                        a place on it: the angle from the top, how far out and how high (in radii) → [x, y, depth]
 *   RING.auto(t), RING.at(T)            how far it has come: by itself in rounds, or at a given iteration
 */
window.RING = (() => {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => ease((x - a) / (b - a));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, RUN = [[10, 158, 199], [31, 71, 255], [125, 36, 250], [255, 51, 143]], INK = [11, 12, 18], GREY = [211, 214, 223];
  const rgb = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`, tone = (h) => { const x = cl(h) * 3, i = Math.min(2, Math.floor(x)); return RUN[i].map((v, q) => mix(v, RUN[i + 1][q], x - i)); }, rnd = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };
  const AMP = .34, LOW = .62, bump = (u) => Math.sin(PI * cl(u)) ** 1.25, kept = {};
  // the iterations: how wide each one swings, and where it starts and ends on the ring
  const plan = (n) => (kept[n] ||= (() => { const W = n === 5 ? [.26, .21, .17, .13, .10] : Array.from({ length: n }, (_, k) => .88 ** k), sum = W.reduce((a, b) => a + b), C = [0]; W.forEach((w) => C.push(C[C.length - 1] + w / sum * .87 * TAU)); return { C, A: n === 5 ? [1, .60, .34, .17, .06] : W.map((_, k) => .66 ** k) }; })());
  const at = (T, n = 5) => ({ k: Math.min(n - 1, Math.floor(T)), f: T - Math.min(n - 1, Math.floor(T)), rest: T - n, over: 1 });
  const auto = (t, { n = 5, each = 2.2, hold = 5.5 } = {}) => { if (still) return at(n + 1, n); const all = n * each + hold, x = t % all; return { ...at(Math.min(n, x / each) + Math.max(0, x - n * each), n), over: 1 - step(all - .7, all - .05, x) }; };

  const draw = (G, map, s, { n = 5, R = 200, al = 1, lift = 0, N = Math.round(cl(R / 20, 4, 13)), thin = cl(R / 165, .8, 1.8), fat = cl(R / 78, 1.7, 3.8), dot = cl(R / 48, 2, 5.6), Q = R < 60 ? 28 : 64, base = 1, end = true } = {}) => {
    const { A, C } = plan(n), two = Array.isArray(G), a0 = al * s.over; if (a0 <= .003) return; for (const g of two ? G : [G]) g.lineCap = g.lineJoin = 'round';
    const line = (P, c, a, w) => { let run = [], g = null; const out = () => { if (run.length > 1) { g.beginPath(); run.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.lineWidth = w; g.strokeStyle = rgb(c, a); g.stroke(); } }; for (const p of P) { if (!p) { out(); run = []; g = null; continue; } const h = two ? G[p[2] > 0 ? 1 : 0] : G; if (g && h !== g) { run.push(p); out(); run = []; } g = h; run.push(p); } out(); };
    const sq = (p, r, c, a) => { if (!p) return; const g = two ? G[p[2] > 0 ? 1 : 0] : G; g.fillStyle = rgb(c, a); g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); }, arc = (q0, q1, c, a, w) => { const m = Math.max(2, Math.ceil((q1 - q0) / TAU * Math.max(48, Q * 2.4))), P = []; for (let i = 0; i <= m; i++) P.push(map(mix(q0, q1, i / m), 0, 0)); line(P, c, a, w); };
    if (base) arc(0, TAU, GREY, al * base, Math.min(1, thin));
    for (let k = 0; k <= s.k; k++) { const n1 = k < s.k || s.rest > 0 ? 1 : ease(s.f), m = Math.round(Q * n1), a = C[k], b = C[k + 1]; if (m < 1) continue;
      for (let j = 0; j < N; j++) { const h = N > 1 ? j / (N - 1) : 1, v = AMP * A[k] * mix(.30, 1, h) * (1 + .05 * Math.sin(j * 2.1 + k)), sk = mix(.86, 1.16, rnd(j, k)), D = []; for (let i = 0; i <= m; i++) { const u = v * bump((i / Q) ** sk); D.push(map(mix(a, b, i / Q), u, u * lift)); } line(D, tone(h), (n1 < 1 ? 1 : .78) * a0, thin); if (n1 < 1 && R > 60) sq(D[D.length - 1], Math.min(2, thin * 1.2), tone(h), a0); }
      const P = []; for (let i = 0; i <= m; i++) P.push(map(mix(a, b, i / Q), -AMP * LOW * A[k] * bump(i / Q), 0)); line(P, INK, a0, fat); if (n1 < 1) sq(P[P.length - 1], dot * .75, INK, a0); }
    for (let k = 0; k <= s.k; k++) sq(map(C[k], 0, 0), dot, INK, a0);
    const out = step(-.1, 1, s.rest); if (out > 0) { arc(C[n], mix(C[n], TAU, out), INK, a0, fat); sq(map(C[n], 0, 0), dot, INK, a0); if (end) sq(map(0, 0, 0), dot * mix(1, 1.8, out), INK, a0); }
  };

  // a label, as on the drawings: AI in colour, the engineer in black
  const pill = (g, q, x, y, ai, a = 1, al = 'left', px = 13.5) => { if (a <= .01) return; g.font = `600 ${px}px Figtree, system-ui, sans-serif`; const w = g.measureText(q).width + 18, h = px + 12.5, x0 = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x; g.save(); g.globalAlpha *= a; g.beginPath(); g.roundRect(x0, y - h / 2, w, h, 6); if (ai) { const c = g.createLinearGradient(x0, 0, x0 + w, 0); c.addColorStop(0, '#1f47ff'); c.addColorStop(1, '#7d24fa'); g.fillStyle = c; } else g.fillStyle = rgb(INK); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(q, x0 + 9, y + 1); g.restore(); };
  const flat = (cx, cy, R) => (q, v) => [cx + Math.sin(q) * R * (1 + v), cy - Math.cos(q) * R * (1 + v), 0], FULL = 1 + AMP * 1.05;   // FULL: how far the widest swing reaches, in radii
  // the same places as dust: most of it where AI proposes, some of it on the line
  const dust = () => { const { C, A } = plan(5), r = Math.random; if (r() < .16) { const q = r() * TAU; return [Math.sin(q), Math.cos(q), (r() - .5) * .02]; } let k = 0, x = r() * 2.17; while (k < 4 && x > A[k]) x -= A[k++]; let u = r(), b = bump(u); while (r() > b) { u = r(); b = bump(u); } const v = 1 + AMP * A[k] * b * r() ** .8 * 1.04, q = mix(C[k], C[k + 1], u); return [Math.sin(q) * v, Math.cos(q) * v, (r() - .5) * .05]; };

  // a full-screen canvas under or over the 3D stage; only what was painted last time is wiped
  const layer = (z) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.className = 'over-stage'; c.style.zIndex = z; c.setAttribute('aria-hidden', 'true'); document.getElementById('stage').after(c); let used = false; const size = () => { const d = Math.min(2, devicePixelRatio || 1); c.width = innerWidth * d; c.height = innerHeight * d; used = false; }; size(); addEventListener('resize', size); return { c, begin: () => { if (used) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); used = false; } }, get g() { if (!used) { const d = c.width / innerWidth; g.setTransform(d, 0, 0, d, 0, 0); used = true; } return g; } }; };
  // a canvas of its own in the page
  const local = (c) => { const g = c.getContext('2d'); let w = 0, h = 0; const size = () => { const d = Math.min(2, devicePixelRatio || 1); w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; }; new ResizeObserver(size).observe(c); size(); return (s, o = {}) => { if (!w) return null; const d = c.width / w, R = (Math.min(w, h) / 2 - (o.pad ?? 4)) / FULL, cx = w / 2, cy = h / 2; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); draw(g, flat(cx, cy, R), s, { R, ...o }); return { g, w, h, R, cx, cy }; }; };
  return { draw, at, auto, pill, flat, dust, layer, local, plan, FULL, AMP, LOW, still, TAU, cl, ease, mix, step };
})();
