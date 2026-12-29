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
  return { $, $$, still, PI, TAU, cl, ease, mix, step, RUN, INK, SOFT, WHY, mixc, rgb, tone, rnd, font, live, pointer, stage, poly, sides, say, part };
})();
