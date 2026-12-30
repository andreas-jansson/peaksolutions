/* The buttons that need more than a look: where the jet stands, a line from the radar, a signal, a frame of dust. */
(() => {
  'use strict';
  const O = window.OPT, { $, $$, D, still, cl, mix, step, rgb, tone, chance, TAU } = O, H = () => innerHeight, phone = () => innerWidth <= 900;
  // the jet between the words and what stands at the foot of the page (0..1 of the height)
  const between = (w, foot, top = $('#top .lede')) => { const a = 1 - 2 * (top.offsetTop + top.offsetHeight + Math.max(18, H() * .035)) / H(), b = 1 - 2 * foot, size = Math.max(.2, Math.min(phone() ? innerWidth / H() * .92 : 9, (a - b) / .88)); return { x: 0, y: a - .40 * size, size }; };
  const over = (e) => { let on = false; ['pointerenter', 'focus'].forEach((k) => e.addEventListener(k, () => { on = true; })); ['pointerleave', 'blur'].forEach((k) => e.addEventListener(k, () => { on = false; })); return () => on; };

  /* 5 From the radar: a leader line from the middle of the radar to the line under the text */
  let on5; D.b5 = { view: (w) => (phone() ? between(w, .80) : { ...between(w, .765), x: -.14, wait: { x: .74, y: .27, size: .12 } }), setup() { on5 = over($('.call a')); },
    frame(a, q) { const d = a.D.jet; if (!d) return; const p = a.project(O.part(a, d, 'radar', a.M[0], a.apartNow[0])), r = $('.call').getBoundingClientRect(), y = phone() ? r.top + .75 : r.bottom - .75, up = phone(), k = O.b5 = O.near(O.b5 || 0, on5() ? 1 : 0, q.dt, 10), g = q.o, end = up ? [p.x, y] : [r.left, y], bend = up ? null : [Math.min(r.left - 8, p.x + Math.abs(p.y - y)), y];
      O.line(g, bend ? [[p.x, p.y], bend, end] : [[p.x, p.y], end], O.INK, 1, 1.5); O.dot(g, p.x, p.y, 8 + k * 3, O.INK, 1.5); O.dot(g, p.x, p.y, 3.2 + k * 2); } };

  /* 6 Live signal: a level line with one digital pulse on its way, or with the pointer on it, data all along */
  let on6; const BITS = [1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0]; D.b6 = { setup() { on6 = over($('.signal')); }, frame(a, q) { const s = $('.signal svg'), W = s.clientWidth, b = 11, lo = 21, hi = 5, n = Math.floor(W / b), full = O.b6 = O.near(O.b6 || 0, on6() ? 1 : 0, q.dt, 7), t = still ? 1.3 : a.time, head = (t * .42 % 1.25) * (n + 6) - 6, run = Math.floor(t * 9); let d = `M0 ${lo}`, was = 0;
      for (let i = 0; i < n; i++) { const one = [1, 0, 1, 1, 0, 1][Math.floor(i - head)] && i > 0 && i < n - 1 ? 1 : 0, all = i > 0 && i < n - 1 && Math.abs(i - n / 2) < full * n / 2 ? BITS[(i - run % 20 + 20) % 20] : 0, v = full > .03 ? all : one; if (v !== was) d += ` H${i * b} V${v ? hi : lo}`; was = v; } if (was) d += ` H${n * b} V${lo}`; $('path', s).setAttribute('d', `${d} H${W}`); } };

  D.b7 = { view: () => ({ wait: phone() ? {} : { x: .68, y: -.10, size: .13 } }) };
  D.b8 = { view: (w) => ({ ...between(w, phone() ? .72 : .715), wait: phone() ? {} : { x: .62, y: .16, size: .15 } }) };

  /* 9 On site or remote: Process opens with that way chosen */
  D.b9 = { setup() { $$('.halves a').forEach((e) => e.addEventListener('click', () => $$('.modes button')[+e.dataset.way].click())); } };

  /* 10 Fine dust: it runs round the button; near the line there is most of it */
  let on10; D.b10 = { setup() { on10 = over($('.dusty')); }, frame(a, q) { const c = $('.dusty canvas'), r = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, h = c.clientHeight, g = c.getContext('2d'), k = O.b10 = O.near(O.b10 || 0, on10() ? 1 : 0, q.dt, 5); if (c.width !== Math.round(W * r)) { c.width = Math.round(W * r); c.height = Math.round(h * r); } g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, h);
      const x0 = 30, y0 = 30, w = W - 60, v = h - 60, L = 2 * (w + v), N = 5200, t = still ? 0 : a.time; for (let i = 0; i < N; i++) { const u = chance(i, 1), s = ((u + t * (.018 + .03 * chance(i, 2))) % 1) * L, z = (chance(i, 3) + chance(i, 4) + chance(i, 5) - 1.5) / 1.5, wave = 1 + .9 * Math.sin(s / L * TAU * 2 - t * .7), o = z * Math.abs(z) * (i % 3 ? mix(6, 1.1, k) : mix(20 * wave, 1.1, k)) + mix(Math.sin(s * .021 + t * .5) * 1.6, 0, k); let x, y;
        if (s < w) { x = x0 + s; y = y0 - o; } else if (s < w + v) { x = x0 + w + o; y = y0 + s - w; } else if (s < 2 * w + v) { x = x0 + w - (s - w - v); y = y0 + v + o; } else { x = x0 - o; y = y0 + v - (s - 2 * w - v); }
        g.fillStyle = COL[Math.round(cl((x - x0) / w) * 40)]; g.globalAlpha = .45 + .5 * chance(i, 6); const z1 = .7 + .7 * chance(i, 7); g.fillRect(x - z1 / 2, y - z1 / 2, z1, z1); } } }; const COL = Array.from({ length: 41 }, (_, i) => rgb(tone(i / 40)));
})();
