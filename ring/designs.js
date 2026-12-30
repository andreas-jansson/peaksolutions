/* Ten designs of the ring on the first page: where the words stand, and what the engineer's black line and its dot look
 * like. In all ten the black line lies on the circle or runs parallel to it, and never bends in over the jet.
 * The colour of AI is the same as on the site. The words are styled in designs.css. */
(() => {
  'use strict';
  const root = document.documentElement, no = +root.dataset.design, still = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const PI = Math.PI, TAU = PI * 2, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => ease((x - a) / (b - a));
  const RUN = [[10, 158, 199], [31, 71, 255], [125, 36, 250], [255, 51, 143]], INK = [11, 12, 18], GREY = [211, 214, 223], rgb = (c, a) => `rgba(${c.map(Math.round)},${a})`, tone = (h) => { const x = cl(h) * 3, i = Math.min(2, Math.floor(x)); return RUN[i].map((v, q) => mix(v, RUN[i + 1][q], x - i)); };
  const chance = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };

  /* ---------- the colour: what AI proposes ---------- */
  const SWING = [1, .60, .34, .17, .06], WIDE = no === 7 ? [.2, .2, .2, .2, .2] : [.26, .21, .17, .13, .10], N = 5, CUT = [0], OUT = .34, LAG = .36; WIDE.forEach((w) => CUT.push(CUT[CUT.length - 1] + w * TAU));
  const bump = (u) => Math.sin(PI * cl(u)) ** 1.25, ai = (f) => ease(f / (1 - LAG)), engineer = (f) => ease((f - LAG) / (1 - LAG));
  if (no === 7) RING.dust = () => { const r = Math.random; if (r() < .16) { const q = r() * TAU; return [Math.sin(q), Math.cos(q), (r() - .5) * .02]; } let i = 0, x = r() * 2.17; while (i < N - 1 && x > SWING[i]) x -= SWING[i++]; let u = r(); while (r() > bump(u)) u = r(); const v = 1 + OUT * SWING[i] * bump(u) * r() ** .8 * 1.04, q = mix(CUT[i], CUT[i + 1], u); return [Math.sin(q) * v, Math.cos(q) * v, (r() - .5) * .05]; };

  // the pen: g and map for this frame. `out` is how far outside the circle, in radii
  let g, map, R, al; const path = (P, c, a, w, cap = 'round') => { if (P.length < 2) return; g.lineCap = cap; g.lineJoin = 'round'; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.lineWidth = w; g.strokeStyle = rgb(c, a * al); g.stroke(); };
  const curve = (a, b, out, m = Math.max(2, Math.ceil(Math.abs(b - a) / TAU * 220))) => Array.from({ length: m + 1 }, (_, i) => { const q = mix(a, b, i / m); return map(q, typeof out === 'function' ? out(q) : out); }), arc = (a, b, out, c, o, w, cap) => { if (b - a > .0005) path(curve(a, b, out), c, o, w, cap); };
  const disc = (p, r, c = INK, hollow = 0) => { g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); if (hollow) { g.fillStyle = rgb([255, 255, 255], al); g.fill(); g.lineWidth = hollow; g.strokeStyle = rgb(c, al); g.stroke(); } else { g.fillStyle = rgb(c, al); g.fill(); } }, shape = (P, c = INK) => { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = rgb(c, al); g.fill(); };
  const thin = () => cl(R / 165, 1.1, 1.8), fat = () => cl(R / 100, 2, 3), px = (n) => n / R;   // px: a distance on the screen, in radii
  // the proposals. `eaten`: they are gone where the engineer has been
  const colour = (k, f, rest, eaten) => { const drafts = Math.round(cl(R / 20, 7, 13)), Q = 64; for (let i = 0; i <= k; i++) { const past = i < k || rest > 0; if (eaten && past) continue; const a = CUT[i], b = CUT[i + 1], m = Math.round(Q * (past ? 1 : ai(f))), n = eaten ? Math.round(Q * engineer(f)) : 0; if (m <= n) continue;
    for (let j = 0; j < drafts; j++) { const h = j / (drafts - 1), v = OUT * SWING[i] * mix(.30, 1, h) * (1 + .05 * Math.sin(j * 2.1 + i)), lean = mix(.86, 1.16, chance(j, i)), P = []; for (let q = n; q <= m; q++) P.push(map(mix(a, b, q / Q), v * bump((q / Q) ** lean))); path(P, tone(h), m < Q ? 1 : .78, thin()); } } };
  // how far round the engineer has come, and the way the line is heading there
  const head = (k, f, rest) => rest > 0 ? mix(CUT[N], TAU, ease(rest)) : mix(CUT[k], CUT[k + 1], engineer(f));

  // letters along the circle, from `a` clockwise (or ending there), as on the ring of a lens
  const engrave = (text, a, out, size, o, end) => { if (o < .01) return; g.font = `500 ${size}px Figtree, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = rgb(INK, al * o); const r = R * (1 + out), wide = (s) => (g.measureText(s).width + s.length * size * .012) / r, from = end ? a - wide(text) : a;
    [...text].forEach((c, i) => { const q = from + (wide(text.slice(0, i)) + wide(text.slice(0, i + 1))) / 2, p = map(q, out), b = map(q + .01, out); g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(b[1] - p[1], b[0] - p[0])); g.fillText(c, 0, 0); g.restore(); }); };
  const lineOf = (i, c) => { const p = $$('.say li')[i].querySelector(`.${c}`); return `${$('i', p).textContent} ${$('b', p).textContent.toLowerCase()} ${$('span', p).textContent}`; };

  /* ---------- the ten ---------- */
  // at: x (part of the width), up, down, left, right: how far the drawing reaches, in radii; room: pixels kept free at the
  // sides [left, right]; foot, head: pixels under and over it. gap: the words of one iteration leave before the next.
  const D = [null,
    { // 1 One sentence: a fine line, exactly on the circle, with a round dot
      gap: true, foot: 26, draw(k, f, rest) { const a = head(k, f, rest); arc(0, TAU, 0, GREY, 1, 1); colour(k, f, rest); arc(0, a, 0, INK, 1, fat()); disc(map(a, 0), cl(R / 38, 4.5, 8)); } },
    { // 2 Engraved: the scale of a lens; the index mark turns round it
      up: 1.66, down: 1.47, left: 1.50, right: 1.50, foot: 0, bare: true, jet: .86, gap: true, draw(k, f, rest) { const a = head(k, f, rest), out = .42, n = 180; arc(0, TAU, 0, GREY, 1, 1); colour(k, f, rest); arc(0, TAU, out, INK, 1, 1.2);
        for (let i = 0; i < n; i++) { const q = i / n * TAU, big = i % 15 === 0, on = q <= a + .001 && a > 0; path([map(q, out), map(q, out - (big ? .075 : i % 5 ? .028 : .045))], on ? INK : [176, 180, 192], 1, on ? (big ? 2 : 1.4) : 1, 'butt'); }
        const w = px(cl(R / 26, 6, 11)), t = out - .10; arc(0, a, 0, INK, 1, thin() * 1.2); shape([map(a, t + w * .4), map(a - w * .62, t - w * 1.15), map(a + w * .62, t - w * 1.15)]);
        const size = cl(R * .076, 14.5, 21), seen = (x) => (k === N - 1 || still ? x : x * (1 - step(.90, .98, f))); engrave(lineOf(k, 'a'), -.075, out + .065, size, seen(step(.02, .16, f)), true); engrave(lineOf(k, 'e'), .075, out + .065, size, seen(step(LAG, LAG + .16, f))); } },
    { // 3 Leader line: two limits, one on each side of the circle. Every iteration brings them closer, until they are one line
      gap: true, foot: 0, flow: true, down: 1.14, draw(k, f, rest) { const a = head(k, f, rest), W = [.125, .085, .052, .028, .012, 0], w = rest > 0 ? mix(W[N], 0, ease(rest)) : mix(W[k], W[k + 1], engineer(f)); colour(k, f, rest); if (rest <= 0) { arc(0, TAU, w, INK, 1, 1.3); arc(0, TAU, -w, INK, 1, 1.3); arc(0, TAU, 0, GREY, 1, 1); } else arc(0, TAU, 0, INK, 1, mix(1.6, fat(), ease(rest)));
        const b = Math.max(w, px(6)); path([map(a, b), map(a, -b)], INK, 1, cl(R / 60, 3, 5), 'butt');
        const L = S.box; if (L && S.side) { const dy = L.y - S.y, x = S.x - Math.sqrt(Math.max(0, S.R ** 2 - dy * dy)) - 1; path([[L.x, L.y], [x, L.y]], INK, 1, 1); disc([x, L.y], 4); } } },
    { // 4 Five columns: five segments, one for each column; the gap is the mark
      foot: 34, draw(k, f, rest) { const w = cl(R / 42, 4, 8), gap = px(w * .9); colour(k, f, rest); for (let i = 0; i <= N; i++) { const a = CUT[i] + gap, b = (i < N ? CUT[i + 1] : TAU) - gap, p = i < k || rest > 0 && i < N ? 1 : i === N ? ease(rest) : i === k ? engineer(f) : 0; arc(a, b, -px(w * .5), [222, 225, 232], 1, w, 'butt'); arc(a, mix(a, b, p), -px(w * .5), INK, 1, w, 'butt'); } S.li.forEach((e, i) => e.style.setProperty('--p', i < k || rest > 0 ? 1 : i === k ? engineer(f) : 0)); } },
    { // 5 Rolling text: one turn for each iteration, every turn closer to the circle
      x: .60, left: 1.06, right: 1.36, room: [0, 226], narrow: true, foot: 0, jet: .84, draw(k, f, rest) { const from = .19, near = (t) => -from * (1 - cl(t / N)) ** 2.1, t = rest > 0 ? N : k + engineer(f), P = [], m = Math.ceil(t * 150); arc(0, TAU, 0, GREY, 1, 1); colour(k, f, rest); for (let i = 0; i <= m; i++) { const q = t * i / Math.max(1, m); P.push(map(q * TAU, near(q))); } path(P, INK, 1, cl(R / 190, 1, 1.5)); if (t >= N) arc(0, TAU, 0, INK, 1, fat()); disc(map(t * TAU, near(t)), cl(R / 46, 4, 6.5)); $('.say').style.setProperty('--k', k); } },
    { // 6 Record: the colour is drawn in to the line; what is left behind it is the circle
      eaten: true, flow: true, foot: 0, down: 1.14, wait: { x: -.045, y: .72, size: .08 }, draw(k, f, rest) { const a = head(k, f, rest); arc(a, TAU, 0, GREY, 1, 1); colour(k, f, rest, true); arc(0, a, 0, INK, 1, cl(R / 80, 2.4, 3.8)); disc(map(a, 0), cl(R / 34, 5, 9), INK, cl(R / 90, 2.2, 3.2)); } },
    { // 7 Around the ring: five stations on the circle, filled as they are reached
      x: .655, up: 1.06, down: 1.26, wait: { x: -.27, y: .70, size: .085 }, left: 1.0, right: 1.0, room: [198, 196], narrow: true, head: 74, foot: 0, bare: true, jet: .86, draw(k, f, rest) { const a = rest > 0 ? TAU : head(k, f, rest), r = cl(R / 34, 5, 8.5); arc(0, TAU, 0, GREY, 1, 1); colour(k, f, rest); arc(0, a, 0, INK, 1, fat()); for (let i = 1; i <= N; i++) { const on = a >= CUT[i] - .01; disc(map(CUT[i], 0), r, on ? INK : [150, 155, 170], on ? 0 : 1.6); } if (a > 0 && a < TAU) disc(map(a, 0), r * .55); } },
    { // 8 Above and below: a hand that sweeps round the rim, as on a radar display
      gap: true, up: 1.14, head: 44, foot: 60, draw(k, f, rest) { const a = head(k, f, rest), run = Math.min(a, 1.15), from = -.34, m = 60; if (run > .01) { const c = map(0, -1), G = g.createConicGradient(a - PI / 2 - run, c[0], c[1]), share = run / TAU; for (let i = 0; i <= 12; i++) G.addColorStop(share * i / 12, rgb(INK, .26 * (i / 12) ** 2.2 * al)); G.addColorStop(Math.min(1, share + .0005), rgb(INK, 0)); g.beginPath(); [...curve(a - run, a, 0, m), ...curve(a, a - run, from, m)].forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = G; g.fill(); }
        arc(0, TAU, 0, GREY, 1, 1); colour(k, f, rest); arc(0, a, 0, INK, 1, fat()); path([map(a, from), map(a, .05)], INK, 1, 1.8, 'butt'); } },
    { // 9 Two verbs: one heavy ring with a clean cut end
      gap: true, foot: 22, jet: .84, draw(k, f, rest) { const a = head(k, f, rest), w = cl(R / 17, 9, 19); arc(0, TAU, -px(w * .5), [236, 238, 243], 1, w); colour(k, f, rest); arc(0, a, -px(w * .5), INK, 1, w, 'butt'); } },
    { // 10 Dimensioned: arrows and extension lines, as on a drawing; the width under the ring is divided in two
      gap: true, foot: 14, down: 1.12, jet: .84, draw(k, f, rest) { const a = head(k, f, rest), from = rest > 0 ? CUT[N] : CUT[k], o = -.095, tip = px(cl(R / 21, 8, 13)), arrow = (q, d, out) => shape([map(q, out), map(q - d * tip, out + tip * .24), map(q - d * tip, out - tip * .24)]); arc(0, TAU, 0, GREY, 1, 1); colour(k, f, rest); arc(0, a, 0, INK, 1, fat());
        for (let i = 0; i <= (rest > 0 ? N : k); i++) path([map(CUT[i], .03), map(CUT[i], o - .035)], INK, 1, 1.1, 'butt'); for (let i = 0; i < (rest > 0 ? N : k); i++) arc(CUT[i], CUT[i + 1], o, INK, .28, 1); if (a - from > tip * 2.4) { arc(from, a, o, INK, 1, 1.1); arrow(a, 1, o); arrow(from, -1, o); path([map(a, .03), map(a, o - .035)], INK, 1, 1.1, 'butt'); }
        // the straight ones, under the ring
        const L = S.lines || []; L.forEach((q) => { path([[q.x0, q.y], [q.x1, q.y]], INK, 1, 1.1, 'butt'); for (const [x, d] of [[q.x0, 1], [q.x1, -1]]) shape([[x, q.y], [x + d * 11, q.y - 2.8], [x + d * 11, q.y + 2.8]]); }); if (S.side && L.length) { for (const [x, y] of [[S.x - S.R, S.y + S.R * .12], [S.x + S.R, S.y + S.R * .12], [S.x, S.y + S.R * 1.13]]) path([[x, y], [x, L[0].y + 9]], INK, x === S.x ? 1 : .42, 1, 'butt'); } } },
  ][no];

  /* ---------- where it stands, and what the words show ---------- */
  const S = { li: $$('.say li') }, STYLE = window.STYLE = { jet: D.jet || .88, wait: D.wait, from: +new URLSearchParams(location.search).get('ring') || 0,   // ?ring=9 starts nine seconds in
    eaten: D.eaten ? 1 : 0, cut: ({ k, f, rest }) => (no === 5 && rest <= 0 ? 0 : k + f <= 0 ? 0 : head(k, f, rest) + (D.eaten ? 0 : .16)),
    at(s, side) { const W = innerWidth, H = innerHeight, edge = parseFloat(getComputedStyle($('.top')).paddingRight), nav = $('.top').offsetHeight, o = $('.offer', s), say = $('.say', s), L = { x: .705, up: 1.15, down: 1.10, left: 1.06, right: 1.34, room: [0, 0], head: 6, ...D };
      const high = side && (D.flow || D.bare || no === 5) ? 0 : D.gap && no === 8 && side ? 0 : say.offsetHeight, foot = side ? high + L.foot : D.bare && no === 2 ? 4 : high + 16, top = side ? nav + L.head : o.offsetTop + o.offsetHeight + 12, low = H - (side ? nav * .92 : 16) - foot, x = side ? W * L.x : W / 2 - (no === 2 ? 0 : (W * .012)), words = side ? (L.narrow ? edge + parseFloat(getComputedStyle($('h1', s)).fontSize) * 6.7 : W * .45 + 8) : 0;
      const R = Math.max(60, Math.min(side ? (W - edge * .5 - L.room[1] - x) / L.right : (W / 2 - 12) / (no === 2 ? 1.5 : 1.19), side ? (x - words - L.room[0]) / L.left : 1e4, (low - top) / (L.up + L.down))), y = top + Math.max(0, low - top - R * (L.up + L.down)) / 2 + R * L.up;
      s.style.setProperty('--x', `${x}px`); s.style.setProperty('--y', `${y}px`); s.style.setProperty('--r', `${R}px`); Object.assign(S, { x, y, R, side });
      const b = s.getBoundingClientRect(), of = (e) => { const r = e.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top, x1: r.right - b.left, y1: r.bottom - b.top }; }; if (no === 3) S.box = of(say); if (no === 10) S.lines = ['.a', '.e'].map((c) => { const p = of($(`${c} .edge`, say) || $(c, say)); return { x0: p.x, x1: p.x1, y: p.y + parseFloat(getComputedStyle(say).getPropertyValue('--lift')) }; });
      if (no === 7) S.li.forEach((e, i) => { const a = CUT[i + 1], w = 1 + 22 / R; e.style.setProperty('--sx', `${x + Math.sin(a) * R * w}px`); e.style.setProperty('--sy', `${y - Math.cos(a) * R * w}px`); }); return { x, y, R, low: .05 }; } };
  let last = ''; const tell = (k, f, rest) => { const run = k + f, gone = run <= 0 || (al < .85 && D.gap) || (D.gap && !still && f > .92 && k < N - 1 && rest <= 0), i = gone ? -1 : k, half = f > LAG + .04, now = `${i} ${half} ${k} ${rest > 0}`; if (now === last) return; last = now; S.li.forEach((e, j) => { e.classList.toggle('on', j === i); e.classList.toggle('both', j === i && half); e.classList.toggle('done', !gone && j < k); }); };
  RING.draw = (pen, place, { k, f, rest }, o) => { if (o.al <= .003) return; g = pen; map = place; R = o.R; al = o.al; D.draw(k, f, rest); tell(k, f, rest); };

  /* ---------- from one design to the next: the arrow keys, or the corner ---------- */
  const link = (d) => `${(no + d + 9) % 10 + 1}.html${location.search}`; addEventListener('keydown', (e) => { if (!/^Arrow(Left|Right)$/.test(e.key) || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea')) return; location.href = link(e.key === 'ArrowLeft' ? -1 : 1); });
  const n = document.createElement('nav'); n.className = 'pick'; n.setAttribute('aria-label', 'Designs'); n.innerHTML = `<a href="${link(-1)}" aria-label="Previous design">←</a><a href="index.html">${no} ${root.dataset.name}</a><a href="${link(1)}" aria-label="Next design">→</a>`; document.body.append(n);
})();
