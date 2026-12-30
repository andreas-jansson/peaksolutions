// What the comparison pages share: the list of designs, a canvas that runs while it is seen, and small drawing helpers.
window.KIT = (() => {
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, PI = Math.PI, TAU = PI * 2;
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => ease((x - a) / (b - a));
  const RUN = [[10, 158, 199], [31, 71, 255], [125, 36, 250], [255, 51, 143]], INK = [11, 12, 18], mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`;
  const tone = (h) => { const x = cl(h) * 3, i = Math.min(2, Math.floor(x)); return mixc(RUN[i], RUN[i + 1], x - i); }, rnd = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };
  const font = (g, px, w = 500) => { g.font = `${w} ${px}px Figtree, system-ui, sans-serif`; };
  const WHY = ['Misses the deadline', 'Too much memory', 'Hard to maintain', 'Fails on the board', 'Too complex', 'Drops messages', 'Cannot be tested', 'Draws too much power'];

  const secs = $$('section'), nav = $('.nums');
  secs.forEach((s, i) => { const c = document.createElement('p'); c.className = 'cap'; c.innerHTML = `<b>${i + 1}</b>&ensp;${s.dataset.name}`; s.prepend(c); });
  nav.innerHTML = secs.map((s, i) => `<a href="#${s.id}" title="${s.dataset.name}">${i + 1}</a>`).join('');
  const mid = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) [...nav.children].forEach((d, i) => d.toggleAttribute('aria-current', secs[i] === e.target)); }), { rootMargin: '-50% 0px -50% 0px' }); secs.forEach((s) => mid.observe(s));

  // f(t, dt) runs while el can be seen; t counts only the seconds it has been seen. Without motion it runs once, at `hold`.
  const live = (el, f, hold = 6) => {
    let on = false, t = 0, last = 0;
    const tick = (now) => { if (!on) return; const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; f(t, dt); requestAnimationFrame(tick); };
    if (still) { t = hold; requestAnimationFrame(() => f(t, 0)); return () => f(t, 0); }
    new IntersectionObserver((l) => { const v = l[l.length - 1].isIntersecting; if (v && !on) { on = true; last = performance.now(); requestAnimationFrame(tick); } else if (!v) on = false; }, { threshold: .12 }).observe(el);
    return () => {};
  };
  // a canvas in CSS pixels, with the pointer in m: x, y from -1 to 1, eased, and px, py where it is
  const pointer = (el) => { const m = { x: 0, y: 0, tx: 0, ty: 0, px: null, py: 0 }; el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); m.px = e.clientX - r.left; m.py = e.clientY - r.top; m.tx = m.px / r.width * 2 - 1; m.ty = m.py / r.height * 2 - 1; }); el.addEventListener('pointerleave', () => { m.tx = m.ty = 0; m.px = null; }); m.go = (dt) => { const k = 1 - Math.exp(-dt * 5); m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k; }; return m; };
  const stage = (c, draw, hold) => {
    const g = c.getContext('2d'), s = c.closest('section'), m = pointer(s); let w = 0, h = 0;
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; };
    const again = live(c, (t, dt) => { if (!w) size(); if (!w) return; m.go(dt); const d = c.width / w; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round'; draw(g, w, h, t, dt, m); }, hold);
    new ResizeObserver(() => { size(); again(); }).observe(c); document.fonts.ready.then(again); if (still) s.addEventListener('pointermove', again); return again;
  };
  const poly = (g, P) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
  const sides = (g, w, y, h, e) => { for (const [a, b] of [[0, e], [w, w - e]]) { const q = g.createLinearGradient(a, 0, b, 0); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(Math.min(a, b), y, e, h); } };
  const say = (g, q, x, y, a = 1, c = INK) => { g.lineWidth = 5; g.strokeStyle = `rgba(255,255,255,${a})`; g.strokeText(q, x, y); g.fillStyle = rgb(c, a); g.fillText(q, x, y); }, SOFT = [86, 90, 102];
  // the first part of a polyline, n from 0 to 1 of its length
  const part = (P, n) => { let L = 0; const D = P.slice(1).map((p, i) => { const d = Math.hypot(p[0] - P[i][0], p[1] - P[i][1]); L += d; return d; }); let left = L * n; const out = [P[0]]; for (let i = 0; i < D.length; i++) { if (left >= D[i]) { out.push(P[i + 1]); left -= D[i]; } else { const s = left / (D[i] || 1); out.push([mix(P[i][0], P[i + 1][0], s), mix(P[i][1], P[i + 1][1], s)]); break; } } return out; };
  const WHITE = [255, 255, 255];
  const line = (g, P, c, a, w) => { poly(g, P); g.lineWidth = w; g.strokeStyle = rgb(c, a); g.stroke(); }, last = (P) => P[P.length - 1], sq = (g, p, r, c, a = 1) => { g.fillStyle = rgb(c, a); g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); };
  const pulses = (g, P, t, n, r, c = WHITE, a = 1) => { for (let i = 0; i < n; i++) sq(g, last(part(P, (t + i / n) % 1)), r, c, a); };
  // the logo, `w` wide, with its middle at x, y (geometry from the logo specification)
  const MARK = [[[100.8, 0], [139.2, 0], [162.24, 48], [128.96, 48], [120, 29.33], [111.04, 48], [77.76, 48]], [[71.52, 61], [104.8, 61], [33.28, 210], [0, 210]], [[135.2, 61], [168.48, 61], [240, 210], [206.72, 210]]];
  const mark = (g, x, y, w, c) => { const k = w / 240; g.fillStyle = c; for (const P of MARK) { poly(g, P.map(([u, v]) => [x + (u - 120) * k, y + (v - 105) * k])); g.closePath(); g.fill(); } };
  // A processor in its package, seen from above. Until it is mounted (`on` = 0) only its footprint shows: the outline, the
  // pads and the ball grid. `pads` contacts sit on each side, `pitch` apart, so that every track ends on one. `shine` runs
  // from 0 to 1 while light passes over the lid.
  const box = (g, x, y, s, r) => { g.beginPath(); g.roundRect(x - s / 2, y - s / 2, s, s, r); };
  const packageOf = (g, x, y, S, on, name, { a = 1, pads = 25, pitch = S * .03, shine = 0 } = {}) => {
    const pad = (c, len, wide, out) => { g.fillStyle = c; for (let j = 0; j < pads; j++) { const o = (j - (pads - 1) / 2) * pitch; for (const q of [-1, 1]) { g.fillRect(x + q * (S / 2 + out) - len / 2, y + o - wide / 2, len, wide); g.fillRect(x + o - wide / 2, y + q * (S / 2 + out) - len / 2, wide, len); } } }, wide = Math.min(pitch * .55, 2.4), fs = cl(S * .112, 10.5, 18), r = S * .075;
    if (on < 1) { const q = a * (1 - on); g.lineWidth = 1; box(g, x, y, S, r); g.fillStyle = `rgba(255,255,255,${q})`; g.fill(); g.strokeStyle = rgb([204, 208, 219], q); g.stroke(); pad(rgb([196, 200, 212], q), S * .05, wide, 0); const n = 9, st = S * .72 / (n - 1); g.fillStyle = rgb([221, 224, 232], q); for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { if (Math.abs(k - 4) < 2 && Math.abs(i - 4) < 4) continue; g.beginPath(); g.arc(x + (i - 4) * st, y + (k - 4) * st, S * .0135, 0, TAU); g.fill(); } font(g, fs, 500); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = rgb([139, 144, 160], q); g.fillText(name, x, y + 1); }
    if (on <= 0) return;
    // it comes down onto its footprint: a little larger and further from its shadow at first
    const k = 1 + (1 - on) * .14, up = 1 - on; g.save(); g.globalAlpha = a * cl(on * 1.7); g.translate(x, y - up * S * .10); g.scale(k, k); g.translate(-x, -y);
    g.save(); g.shadowColor = `rgba(18,22,48,${.34 - up * .16})`; g.shadowBlur = S * (.17 + up * .28); g.shadowOffsetY = S * (.075 + up * .28); box(g, x, y, S, r); g.fillStyle = '#17181f'; g.fill(); g.restore();
    pad('#b9bdca', S * .034, wide, S * .012); let q = g.createLinearGradient(x, y - S / 2, x, y + S / 2); q.addColorStop(0, '#30323d'); q.addColorStop(1, '#17181f'); box(g, x, y, S, r); g.fillStyle = q; g.fill(); pad('rgba(214,218,230,.55)', S * .022, wide * .8, -S * .018);
    // small parts on the rim, then the lid: a dark, softly lit metal plate with a bevelled edge
    g.fillStyle = 'rgba(196,201,216,.42)'; for (const [u, v] of [[-.30, -1], [-.245, -1], [-.19, -1], [.19, 1], [.245, 1], [.30, 1]]) { g.fillRect(x + u * S - S * .014, y + v * S * .438 - S * .008, S * .028, S * .016); g.fillRect(x + v * S * .438 - S * .008, y - u * S - S * .014, S * .016, S * .028); }
    const L = S * .80, lr = S * .055; g.save(); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = S * .035; g.shadowOffsetY = S * .014; box(g, x, y, L, lr); g.fillStyle = '#0e0f15'; g.fill(); g.restore();
    q = g.createLinearGradient(x - L * .42, y - L / 2, x + L * .42, y + L / 2); q.addColorStop(0, '#474a58'); q.addColorStop(.38, '#262833'); q.addColorStop(1, '#0d0e14'); box(g, x, y, L, lr); g.fillStyle = q; g.fill();
    g.save(); box(g, x, y, L, lr); g.clip(); q = g.createRadialGradient(x - L * .30, y - L * .52, 0, x - L * .30, y - L * .52, L * .95); q.addColorStop(0, 'rgba(255,255,255,.17)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - L / 2, y - L / 2, L, L);
    if (shine > 0 && shine < 1) { const c = mix(-1.1, 1.1, shine) * L; q = g.createLinearGradient(x + c - L * .22, y - L * .10, x + c + L * .22, y + L * .10); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, 'rgba(255,255,255,.26)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - L / 2, y - L / 2, L, L); } g.restore();
    q = g.createLinearGradient(x, y - L / 2, x, y + L / 2); q.addColorStop(0, 'rgba(255,255,255,.42)'); q.addColorStop(.25, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,.05)'); box(g, x, y, L - 1, lr); g.lineWidth = 1; g.strokeStyle = q; g.stroke(); box(g, x, y, L - S * .055, lr * .6); g.lineWidth = .7; g.strokeStyle = 'rgba(255,255,255,.075)'; g.stroke();
    // what is etched into it
    g.fillStyle = 'rgba(255,255,255,.42)'; poly(g, [[x - L * .42, y + L * .42], [x - L * .42, y + L * .355], [x - L * .355, y + L * .42]]); g.closePath(); g.fill(); mark(g, x, y - S * .075, S * .27, 'rgba(255,255,255,.93)'); font(g, fs, 500); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.82)'; g.fillText(name, x, y + S * .185); g.restore();
  };

  // Drafts as circuit-board tracks from u0 to u1, all turns at 45 degrees. `f` runs from 0 (nothing) past 1 (one approved, in
  // black). `lay(j)` gives a lane its height at the ends, its height in between, and how far it goes before the first turn.
  const bundle = (g, { at, u0, u1, f, T = 0, is = 2, seed = 0, over = 1, thin = 1.7, fat = 4, half = 12, lay, small = false, coils = true }) => {
    if (f <= 0) return; const N = half * 2 + 1, gone = step(.56, .76, f), join = g.lineJoin, cap = g.lineCap; g.lineCap = 'butt'; g.lineJoin = 'miter';
    const lane = (j) => { const [v0, v1, lead] = lay(j), d = Math.abs(v1 - v0), gap = Math.abs(lay(Math.max(-half, j - 1))[1] - v1) || Math.abs(lay(j + 1)[1] - v1), P = [at(u0, v0), at(u0 + lead, v0), at(u0 + lead + d, v1)], e0 = u0 + lead + d, e1 = u1 - lead - d; if (coils && j !== is && (j + 32) % 4 === seed % 4 && e1 - e0 > gap * 7) { const m = Math.floor(Math.min(6, (e1 - e0) / gap / 1.6)), st = gap * .72, s0 = (e0 + e1) / 2 - m * st / 2, am = gap * .30; P.push(at(s0, v1)); for (let i = 0; i < m; i++) { const v = v1 + (i % 2 ? -am : am); P.push(at(s0 + i * st, v), at(s0 + (i + 1) * st, v)); } P.push(at(s0 + m * st, v1)); } P.push(at(e1, v1), at(u1 - lead, v0), at(u1, v0)); return P; };
    for (let j = -half; j <= half; j++) { if (j === is) continue; const P = lane(j), stop = .30 + rnd(j + 40, seed) * .52, n = Math.min(stop, ease(cl((f - rnd(j, seed + 5) * .08) / .44))), Z = part(P, n), c = tone((j + half) / (N - 1)), al = (1 - .66 * gone) * over; line(g, Z, c, al, thin); const e = last(Z); if (n >= stop) { g.fillStyle = '#fff'; g.beginPath(); g.arc(e[0], e[1], small ? 2.4 : 3.5, 0, TAU); g.fill(); g.lineWidth = thin; g.strokeStyle = rgb(c, al); g.stroke(); } else sq(g, e, 2.2, c, over); }
    const P = lane(is), n = ease(cl(f / .50)), dk = step(.56, .80, f); line(g, part(P, n), tone((is + half) / (N - 1)), over, thin + .2); if (dk > 0) line(g, part(P, dk), INK, over, fat); if (f > .95) pulses(g, P, T * .4, 3, small ? .8 : 1.2, WHITE, over); g.lineJoin = join; g.lineCap = cap;
  };
  // lanes that open evenly to both sides of a chip of size S, over a gap G, at most `room` up and down
  const spread = (S, G, room, half = 12) => { const p0 = S * .76 / (half * 2), p1 = Math.min(room / half, G * .39 / half + p0); return { pitch: p0, lay: (j) => [j * p0, j * p1, Math.min(5 + (half - Math.abs(j)) * p0 * .7, G * (.48 - .39 * Math.abs(j) / half))] }; };
  const set = (e, q) => { if (e.dataset.q !== q) { e.dataset.q = q; e.innerHTML = q; } };
  // time in rounds: which one (k), how far into it (f), how long since the last one ended (rest), and the fade before it starts again
  const rounds = (t, n, each, hold) => { const T = still ? n * each + hold * .5 : t % (n * each + hold), k = Math.min(n - 1, Math.floor(T / each)); return { T, k, f: T / each - k, rest: T - n * each, over: 1 - step(n * each + hold - .7, n * each + hold - .05, T) }; };
  const run = (g, x0, x1, a = 1, y0 = 0, y1 = 0) => { const q = g.createLinearGradient(x0, y0, x1, y1); [0, .34, .66, 1].forEach((s, i) => q.addColorStop(s, rgb(RUN[i], a))); return q; };
  const pill = (g, q, x, y, ai, a = 1, al = 'left') => { if (a <= 0) return 0; font(g, 13.5, 600); const w = g.measureText(q).width + 18, x0 = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x; g.save(); g.globalAlpha *= a; g.beginPath(); g.roundRect(x0, y - 13, w, 26, 6); if (ai) { const c = g.createLinearGradient(x0, 0, x0 + w, 0); c.addColorStop(0, '#1f47ff'); c.addColorStop(1, '#7d24fa'); g.fillStyle = c; } else g.fillStyle = rgb(INK); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(q, x0 + 9, y + 1); g.restore(); return w; };
  return { set, rounds, run, pill, line, last, sq, pulses, mark, packageOf, bundle, spread, WHITE, $, $$, still, PI, TAU, cl, ease, mix, step, RUN, INK, SOFT, WHY, mixc, rgb, tone, rnd, font, live, pointer, stage, poly, sides, say, part };
})();
