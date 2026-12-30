/* Ten ways to give the ring and the models a place at the front of the page. `LAYOUT` is what the site's own script asks:
 *   view     where a device stands: x, y from -1 to 1, size as a part of half the window's height
 *   frame    called for every picture: draws the ring
 * Each layout answers the same question in its own way: when two things want the same space, who gets it, and when? */
(() => {
  'use strict';
  const L = window.RING, { TAU, cl, ease, mix, step, FULL, still } = L, root = document.documentElement, no = +root.dataset.layout, $ = (q, r = document) => r.querySelector(q);
  const H = () => innerHeight, W = () => innerWidth, nav = () => parseFloat(getComputedStyle($('.top')).height), side = () => parseFloat(getComputedStyle($('.top')).paddingRight);
  let A = null, back = null, front = null, V3 = null; const clock = {}, m4 = [];

  /* ---------- the ring as a thing in the 3D scene ---------- */
  // Places on a ring given by a matrix, one radius being one unit. `turn` is where on the ring the first iteration starts.
  const inScene = (M, turn = 0) => { const P = (m4[0] ||= new A.F.THREE.Matrix4()).multiplyMatrices(A.F.cam.projectionMatrix, A.F.cam.matrixWorldInverse).multiply(M).elements, w = W() / 2, h = H() / 2, w0 = P[15]; return (q, v, z = 0) => { const x = Math.sin(q + turn) * (1 + v), y = Math.cos(q + turn) * (1 + v), d = P[3] * x + P[7] * y + P[11] * z + w0; return d < .12 ? null : [w + (P[0] * x + P[4] * y + P[8] * z + P[12]) / d * w, h - (P[1] * x + P[5] * y + P[9] * z + P[13]) / d * h, w0 - d]; }; };
  const px = (at, r) => { const d = A.F.cam.position.distanceTo(at) || 1; return r / (d * Math.tan(A.F.cam.fov * Math.PI / 360)) * H() / 2; };   // a length there, in pixels
  const facing = (at, r, rx = 0, ry = 0, rz = 0) => { const T = A.F.THREE; return new T.Matrix4().compose(at, new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(r, r, r)); };
  const since = (key, on, dt) => { const c = (clock[key] ||= { t: 0, on: false }); if (on && !c.on) c.t = 0; c.on = on; if (on) c.t += dt; return c.t; };   // seconds since it came into view
  const lean = () => A.still || A.tall() ? [0, 0] : [A.F.mouse.ny * .10, A.F.mouse.nx * .14];

  /* ---------- a stop where the ring stands alone ---------- */
  const solo = (dev) => { const t = W() < 901, top = dev ? nav() + (t ? 44 : 34) : nav() - 4, foot = dev ? (t ? 214 : 158) : nav() - 6, full = Math.min(W() / 2 - (t ? 12 : 60), (H() - top - foot) / 2), mid = top + (H() - top - foot) / 2; return { R: full / FULL, mid }; };
  const ringView = (i, dev) => { const q = solo(dev), sec = document.querySelectorAll('main > section')[i]; sec.style.setProperty('--mid', `${q.mid}px`); return { x: 0, y: 1 - 2 * q.mid / H(), size: q.R / (.92 * H() / 2) }; };
  // drawn while you are there and while you leave or arrive: the flight goes past it, so it grows by itself
  const alone = (a, j, s, o = {}) => { const d = Math.abs(a.T - j); if (d > .5) return; const al = 1 - step(.12, .42, d); if (al <= 0) return; const at = new V3().setFromMatrixPosition(a.M[j]); L.draw(back.g, inScene(a.M[j]), s, { R: px(at, a.W[j].size ? .92 : .92), al, ...o }); };
  const labels = (g, map, R, al, big = true) => { const q = L.plan(5).C[1] / 2, p = map(q, FULL - .93), z = map(q, -L.AMP * L.LOW - 26 / R); if (p) L.pill(g, big ? 'AI proposes' : 'AI', p[0] + 8, p[1] - 8, true, al); if (z) L.pill(g, big ? 'Engineer refines' : 'Engineer', z[0], z[1] + 6, false, al, 'right'); };
  const stop = (id) => A.secs.findIndex((s) => s.id === id);
  const methodFrame = (a) => { const j = stop('release'); if (j < 0) return; const t = since('m', a.stop === j, a.dt); alone(a, j, L.auto(t)); };

  /* ---------- round a device: used by 1 and 5 ---------- */
  // a ring round the device of stop j, `r` in the device's own units, on its way out while it is taken apart
  const round = (a, j, r, { rx = 0, ry = 0, rz = 0, G, name, turn = 0, dy = 0, ...o }) => { const u = Math.abs(a.T - j), al = (j <= 1 && a.T <= 1 ? 1 : 1 - step(.04, .30, u)) * (1 - ease(a.open * 1.4)) * (a.stop === j || j <= 1 && a.stop <= 1 || u < .5 ? 1 : 0); if (al <= .003 || !a.M[j]) return; const at = a.pos[j].clone(); at.y += dy; const [ly, lx] = lean(), M = facing(at, r, rx + ly, ry + lx, rz), map = inScene(M, turn), R = px(at, r); const s = L.auto(since(`r${j}`, a.stop === j || j <= 1 && a.stop <= 1, a.dt), { each: 1.7, hold: 7 }); L.draw(G, map, s, { R, al, ...o }); if (name) name(map, R, al * step(.4, 1.1, s.k * 1.7 + s.f * 1.7 + Math.max(0, s.rest)) * s.over); };

  const LAYOUTS = {
    // Both have the place: the ring is the frame, the device is the picture. The words move to the left.
    1: { free: true, view: (i, id, t, a, dev, b) => { if (id === 'ring') return ringView(i, true); if (i && !dev) return b; if (t) return { ...b, y: i ? (id === 'radio' ? -.17 : -.20) : -.44, size: b.size * (id === 'radio' ? .64 : id === 'speaker' ? .74 : .84), wait: { x: -.84, y: -.44, size: .04 } }; return { ...b, x: id === 'jet' ? .41 : .43, y: id === 'jet' ? .02 : id === 'speaker' ? .0 : -.02, size: { jet: .50, heli: .47, drone: .50, radio: .44, car: .47, speaker: .42 }[id], reach: .20, wait: { x: -.10, y: .70, size: .085 } }; },
      pose: true, drop: .26, setup() { back = L.layer(0); }, frame(a) { methodFrame(a); const t = a.tall(); new Set([Math.max(1, Math.floor(a.T)), Math.floor(a.T) + 1]).forEach((j) => { if (!a.secs[j]?.classList.contains('device') || a.secs[j].classList.contains('ringed')) return; const R = t ? (W() / 2 - 12) / FULL : Math.min(W() * .285 - side() * .6, H() / 2 - nav()) / FULL, w = a.T <= 1 ? a.W[a.T < .5 ? 0 : 1] : a.W[j]; round(a, j, R / (w.size * H() / 2), { G: back.g, name: t ? null : (m, r, al) => labels(back.g, m, r, al, false) }); }); } },

    // Each has a half of the first page. After that the site is as it is.
    2: { free: true, view: (i, id, t, a, dev, b) => { if (i) return b; const q = $('.half + .half').getBoundingClientRect(), s = $('#top').getBoundingClientRect(), h = q.height - 40, y = q.top - s.top + h / 2; return { ...b, x: t ? 0 : .47, y: 1 - 2 * y / H() + .02, size: Math.min(h / H() * (t ? 1.0 : .78), q.width / H() * .82), reach: .18, wait: { x: t ? .8 : .90, y: t ? -.2 : .42, size: .07 } }; },
      setup() { this.ring = L.local($('.half canvas')); }, frame(a) { if (a.T > .6) return; const o = this.ring(L.auto(since('a', a.stop === 0, a.dt)), { pad: 6 }); if (o) { const m = L.flat(o.cx, o.cy, o.R); if (o.R > 170) labels(o.g, m, o.R, step(.8, 1.4, clock.a.t), false); } } },

    // The ring goes first and has the whole page. Scroll, and you fly through it, to the jet.
    3: { free: true, dive: true, at0: 4, view: (i, id, t, a, dev, b) => (i ? b : { ...b, x: 0, y: 0, size: .13 }), size: () => { const t = W() < 901; return (t ? W() / 2 - 12 : Math.min(H() / 2 - nav() * .86, W() / 2 - 60)) / FULL; }, lift: () => (W() < 901 ? .16 : 0), show: (T) => step(.42, .85, T),
      setup() { back = L.layer(0); }, frame(a) { if (a.T > .7) return; a.ahead.forEach((c) => { c.U.there.value *= step(.5, 1, a.T); }); const M = this.ringM(a), at = new V3().setFromMatrixPosition(M), al = 1 - step(.10, .34, a.T), t = since('a', a.stop === 0, a.dt), map = inScene(M), R = px(at, M.getMaxScaleOnAxis()); if (al <= 0) return; L.draw(back.g, map, L.auto(t), { R, al }); if (W() > 900) labels(back.g, map, R, al * step(.8, 1.4, t)); } },

    // First the one, then the other, on the same page: the ring closes, moves up into the header and leaves the page to the jet.
    4: { at0: null, act: 0, view: (i, id, t, a, dev, b) => (id === 'ring' && i ? ringView(i, true) : i ? b : this_view0(b)), size: () => { const t = W() < 901; return (t ? W() / 2 - 12 : Math.min(H() / 2 - nav() * .86, W() / 2 - 60)) / FULL; }, lift: () => 0, show: () => LAYOUTS[4].k,
      k: 0, setup(a) { back = L.layer(0); front = L.layer(21); front.c.style.zIndex = 21; this.start = still || new URLSearchParams(location.search).has('at') ? 9 : 0; if (!this.start) { root.classList.add('acting'); ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach((k) => addEventListener(k, () => this.skip(), { passive: true })); } else this.done(a, true); },
      skip() { if (this.t < 5.0 && !this.gone) this.t = 5.0; }, done(a, now) { this.gone = true; root.classList.remove('acting'); Object.assign(a.turn[0], { from: now ? 'jet' : 'ring', to: 'jet', tm: now ? 1 : 0 }); a.stops[0] = 'jet'; if (now) { this.t = 99; this.k = 1; root.classList.add('docked'); } }, t: 0,
      frame(a) { methodFrame(a); this.t += a.dt; const t = this.t; if (t > 5.0 && !this.gone && a.D.jet) this.done(a); const go = this.gone ? step(5.0, 6.15, t) : 0; this.k = this.gone ? step(5.3, 6.3, t) : 0; if (go > .8) root.classList.add('docked');
        const d = $('.dock i').getBoundingClientRect(), R0 = this.size(), R1 = d.width / 2 / FULL, R = Math.exp(mix(Math.log(R0), Math.log(R1), go)), cx = mix(W() / 2, d.left + d.width / 2, ease(go)), cy = mix(H() / 2, d.top + d.height / 2, ease(go)), s = go < 1 ? L.at(Math.min(6, t < 4 ? t / 4 * 5 : 5 + (t - 4))) : L.auto(t - 6.15 + 10, { each: 1.6, hold: 9 }); L.draw(front.g, L.flat(cx, cy, R), s, { R, end: R > 40 }); if (t > .6 && go < .2 && W() > 900) labels(front.g, L.flat(cx, cy, R), R, step(.6, 1, t) * (1 - step(0, .2, go))); a.ahead.forEach((c) => { if (!a.i) c.U.there.value *= this.k; }); } },

    // Neither moves: the ring lies round the device like an orbit, half of it behind and half in front.
    5: { view: (i, id, t, a, dev, b) => (id === 'ring' ? ringView(i, true) : i && !dev ? b : t ? { ...b, size: b.size * .82 } : { ...b, size: b.size * (i ? .86 : .92), y: b.y + (i ? .02 : .01), wait: { x: .84, y: i ? .46 : .30, size: .10 } }),
      setup() { back = L.layer(0); front = L.layer(1); }, frame(a) { methodFrame(a); const t = a.tall(); new Set([Math.max(1, Math.floor(a.T)), Math.floor(a.T) + 1]).forEach((j) => { if (!a.secs[j]?.classList.contains('device') || a.secs[j].classList.contains('ringed')) return; const w = a.T <= 1 ? a.W[0] : a.W[j], u = w.size * H() / 2, r = Math.min(j <= 1 ? 1.34 : 1.42, (W() / 2 - (t ? 8 : 80)) / FULL / u); const G = [back.g, front.g]; round(a, j, r, { G, rx: -1.25, rz: -.10, turn: 3.0, lift: .30, dy: j <= 1 ? -.06 : -.04, name: t ? null : (m, R, al) => { const q = L.plan(5).C[1], p = m(q * .5, FULL - 1, 0), e = m(q * .16, -.10, 0); if (p) L.pill(G[1], 'AI proposes', p[0] - 14, p[1] + 14, true, al, 'right'); if (e) L.pill(G[1], 'Engineer refines', e[0] + 18, e[1] - 4, false, al); } }); }); } },

    // The ring gets a column of its own, which stays for the whole tour. It closes as you go from device to device.
    6: { free: true, view: (i, id, t, a, dev, b) => { if (i && !dev) return b; if (t) return { ...b, y: b.y - (i ? .14 : .12), size: b.size * (id === 'radio' ? .74 : .80), wait: { x: .66, y: i ? .06 : -.86, size: .075 } }; return { ...b, x: .30, y: i ? b.y : -.30, size: b.size * (i ? .82 : .80), reach: .34, wait: { x: .86, y: i ? .34 : .10, size: .09 } }; },
      pose: true, setup() { this.ring = L.local($('.col canvas')); this.col = $('.col'); this.p = 0; }, frame(a) { const n = 7, on = a.cur < n && a.open < .3 && !(a.T > n - .7); this.col.classList.toggle('on', on); if (a.T > n + .3) return; const goal = a.cur >= n - 1 ? n + 1 : a.cur + 1; this.p = still ? goal : this.p < goal ? Math.min(goal, this.p + a.dt * (goal - this.p > 1.2 ? 2.2 : .62)) : Math.max(goal, this.p - a.dt * 3); this.ring(L.at(this.p, n), { n, pad: 3 }); } },

    // The ring is a word in the headline. The jet keeps its place.
    7: { view: (i, id, t, a, dev, b) => (id === 'ring' ? ringView(i, true) : b), setup() { back = L.layer(0); this.ring = L.local($('h1 canvas')); }, frame(a) { methodFrame(a); if (a.T < .6) this.ring(L.auto(since('a', a.stop === 0, a.dt), { each: 1.7, hold: 6 }), W() < 901 ? { pad: 3, N: 4, thin: 1.3, fat: 2.6, dot: 2.4 } : { pad: 4, N: 6, thin: 1.9, fat: 5, dot: 5 }); } },

    // Everything at a glance: the jet, the ring and four ways in share the first page as tiles.
    8: { free: true, view: (i, id, t, a, dev, b) => { if (i) return b; const q = $('.big1'), s = $('#top'), r = q.getBoundingClientRect(), z = s.getBoundingClientRect(), o = $('.offer', q).getBoundingClientRect(), top = o.bottom - z.top + 14, low = r.bottom - z.top - 12, h = low - top; return { ...b, x: 2 * (r.left + r.width / 2) / W() - 1, y: 1 - 2 * (top + h * .48) / H(), size: Math.min(h / H() * 1.02, r.width / H() * .78), reach: t ? .11 : .22, wait: { x: 3, y: 0, size: .05 } }; },
      setup() { this.ring = L.local($('.big2 canvas')); }, frame(a) { if (a.T > .6) return; const o = this.ring(L.auto(since('a', a.stop === 0, a.dt)), { pad: W() < 901 ? 14 : 24 }); if (o && o.R > 170) labels(o.g, L.flat(o.cx, o.cy, o.R), o.R, step(.8, 1.4, clock.a.t), false); } },

    // They take turns: between the devices the ring comes back three times and says one thing each time.
    9: { view: (i, id, t, a, dev, b) => (id === 'ring' ? { ...ringView(i, false), wait: t ? { x: .6, y: .66, size: .09 } : { x: .72, y: .34, size: .12 } } : b), setup() { back = L.layer(0); }, frame(a) { [['act1', 0, 1.0], ['act2', 1, 3], ['act3', 3, 6]].forEach(([id, from, to]) => { const j = stop(id), t = since(id, a.stop === j, a.dt); alone(a, j, L.at(still ? to - (to < 5 ? .001 : 0) : Math.min(to - (to < 5 ? .001 : 0), from + Math.max(0, t - .25) * .62))); }); } },

    // The ring takes the space nobody uses: the way from one device to the next. Small while you read, and then you fly through it.
    10: { view: (i, id, t, a, dev, b) => (id === 'ring' ? { ...ringView(i, true), wait: { x: .72, y: .40, size: .13 } } : i && !dev ? { ...b, wait: b.wait } : { ...b, wait: t ? { x: .64, y: -.44, size: .075 } : { x: i ? .74 : .79, y: i ? .30 : -.02, size: i ? .12 : .145 } }),
      setup() { back = L.layer(0); front = L.layer(1); this.gate = $('.gate'); }, frame(a) { methodFrame(a); const i = Math.floor(a.T + 1e-6), u = a.T - i, j = i === 0 ? 2 : i + 1, last = a.secs.findIndex((s) => s.id === 'services'); this.gate.classList.toggle('on', false); if (j > last || !a.W[j]) return;
        const q1 = (i === 0 ? a.W[1] : a.W[i]).wait, q = i === 0 && a.tall() ? { ...q1, x: mix(-.46, q1.x, ease(u)), y: mix(-.79, q1.y, ease(u)) } : q1, e = i === 0 && a.tall() ? a.F.cam.position : a.eyes[Math.max(1, i)], h = (e.z - a.pos[j].z) * Math.tan((a.F.cam.fov) * Math.PI / 360), P = new V3(e.x + q.x * h * a.F.cam.aspect, e.y + q.y * h, a.pos[j].z), k = i ? ease(u / .5) : 0, at = P.lerp(a.pos[j], k), c = a.project(at), R0 = px(at, mix(q.size * h, 1, k) * 1.42), R = R0 * (1 + 5 * step(.12, .62, i ? u : 0)), al = (i ? 1 - step(.40, .66, u) : 1) * (1 - ease(a.open * 1.4)) * (a.words * .999 + (i && u > .02 ? 1 : 0) > .02 ? Math.max(a.there ? step(0, 1, a.words) : 0, i && u > .001 ? 1 : i === 0 && !a.there ? 1 : 0) : 0); if (al <= .01 || c.z > 1) return;
        let s = L.auto(since(`g${j}`, true, a.dt), { each: 1.5, hold: 6 }); if (i && u > .001) s = L.at(mix(s.rest > 0 ? 5 + Math.min(1, s.rest) : s.k + s.f, 6, step(0, .22, u)));   // closed by the time you go through it
        L.draw(u > .1 && i ? front.g : back.g, L.flat(c.x, c.y, R), s, { R, al }); if (a.cur === 0 && u < .02) { this.gate.classList.add('on'); this.gate.style.opacity = al; this.gate.style.transform = a.tall() ? `translate(${c.x + R * FULL + 12}px, ${c.y}px) translateY(-50%)` : `translate(${c.x}px, ${c.y + R * FULL + 14}px) translateX(-50%)`; } } },
  };
  function this_view0(b) { return b; }
  const me = LAYOUTS[no];

  // where the dust of the ring is while the ring stands on the first page: straight before the eye, as large as it is drawn
  me.ringM = (a) => { const F = a.F, z = a.eyes[0].z - (me.at0 || a.eyes[0].z - a.pos[0].z), h = (a.eyes[0].z - z) * Math.tan(38 * Math.PI / 360), r = me.size() / (H() / 2) * h, [ly, lx] = lean(); return facing(new V3(a.eyes[0].x, a.eyes[0].y + (me.lift?.() || 0) * h, z), r, ly * .8, lx * .8); };
  window.LAYOUT = Object.assign(me, {
    cfg(c) { const { view, setup, frame, pose } = c; c.ink.base = '../'; c.icons.act1 = c.icons.act2 = c.icons.act3 = c.icons.release = '<circle cx="12" cy="12" r="7.2"/><path d="M12 2.8c5 0 9.2 4.2 9.2 9.2"/>';
      c.view = (i, id, t, a, dev) => { const b = view(i, id !== 'ring' ? id : i ? 'mark' : 'jet', t, a, dev); return me.view ? me.view(i, id, t, a, dev, b) : b; };
      // taken apart, a device needs the whole page: it moves to the middle
      if (me.pose) { const w0 = {}; c.pose = Object.fromEntries(Object.entries(pose).map(([k, p]) => [k, { ...p, get x() { const j = A ? A.stops.indexOf(k, 1) : -1, w = j > 0 && A.W[j]; return (p.x || 0) - (w ? w.x * innerWidth / innerHeight / w.size : 0); }, get phone() { const j = A ? A.stops.indexOf(k, 1) : -1, w = j > 0 && A.W[j]; return w && me.drop ? { s: .7, y: .36, ...p.phone, ...{ y: (p.phone?.y ?? .36) + me.drop / w.size } } : p.phone; } }])); }
      if (me.show) c.show = () => (A && A.stop <= 1 && (no === 4 ? A.stop === 0 : true) ? me.show(A.T ?? 0) : 1);
      c.setup = async (a) => { A = a; V3 = a.F.THREE.Vector3; await setup?.(a); me.setup?.(a); };
      c.frame = (a) => { back?.begin(); front?.begin(); frame?.(a); if (a.k === 'ring') { a.swarm.U.words.value = 0; a.swarm.U.alpha.value = .5; } me.frame?.(a); }; return c; } });

  /* ---------- from one layout to another, at the same stop ---------- */
  const pick = document.createElement('nav'), to = (d) => (no - 1 + d + 10) % 10 + 1; pick.className = 'pick'; pick.dataset.ui = ''; pick.setAttribute('aria-label', 'Compare the layouts'); pick.innerHTML = `<a href="${to(-1)}.html" aria-label="Previous layout">←</a><a href="index.html" title="All ten layouts">${no}<span>&ensp;${root.dataset.name}</span></a><a href="${to(1)}.html" aria-label="Next layout">→</a>`; document.body.append(pick);
  const link = (d) => { const at = root.dataset.at; return `${to(d)}.html${at && at !== 'top' && !/^act/.test(at) ? `?at=${at}` : ''}`; }; pick.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a && a !== pick.children[1]) { e.preventDefault(); location.href = link(a === pick.children[0] ? -1 : 1); } });
  addEventListener('keydown', (e) => { if (!/^Arrow(Left|Right)$/.test(e.key) || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea')) return; location.href = link(e.key === 'ArrowLeft' ? -1 : 1); });
})();
