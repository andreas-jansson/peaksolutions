/* What the twenty designs share. site.js calls OPT.view, OPT.setup and OPT.frame; each design is an entry in OPT.D (process.js,
 * contact.js):
 *   view(w)          where the device of the stop stands: { x, y (-1..1), size, rx, ry, rz, reach, wait }
 *   setup(a)         once; may be async
 *   frame(a, q)      once a frame, while the section is near. q: k (0..1, how much of it is there), t (seconds since it
 *                    came), dt, g (a pen behind the devices), o (a pen in front of them), W, H
 */
window.OPT = (() => {
  'use strict';
  const root = document.documentElement, key = root.dataset.option, set = root.dataset.set, still = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const PI = Math.PI, TAU = PI * 2, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => ease((x - a) / (b - a)), out = (x) => 1 - (1 - cl(x)) ** 3;
  const RUN = [[10, 158, 199], [31, 71, 255], [125, 36, 250], [255, 51, 143]], INK = [11, 12, 18], GREY = [211, 214, 223], MID = [140, 145, 160], rgb = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`, tone = (h) => { const x = cl(h) * 3, i = Math.min(2, Math.floor(x)); return RUN[i].map((v, q) => mix(v, RUN[i + 1][q], x - i)); };
  const chance = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };
  const O = { key, set, still, $, $$, PI, TAU, cl, ease, mix, step, out, RUN, INK, GREY, MID, rgb, tone, chance, D: {}, files: {}, veiled: {}, apart: {}, ink: {}, field: null, run: 1, here: null, get d() { return O.D[key] || {}; } };

  // two sheets to draw on: one behind the devices and one in front of them
  const sheet = (front) => { const c = document.createElement('canvas'), g = c.getContext('2d'); let used = true; c.className = `sheet${front ? ' front' : ''}`; c.setAttribute('aria-hidden', 'true'); front ? $('#stage').after(c) : $('#stage').before(c); const size = () => { const d = Math.min(2, devicePixelRatio || 1); c.width = innerWidth * d; c.height = innerHeight * d; }; size(); addEventListener('resize', size);
    return { g, clear() { if (used) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); used = false; } }, pen(k) { const d = c.width / innerWidth; g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = k; g.lineCap = 'round'; g.lineJoin = 'round'; used = true; return g; } }; };
  O.line = (g, P, c = INK, a = 1, w = 1.2) => { if (P.length < 2) return; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.lineWidth = w; g.strokeStyle = Array.isArray(c) ? rgb(c, a) : c; g.stroke(); };
  O.dot = (g, x, y, r, c = INK, open = 0, a = 1) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = open ? '#fff' : rgb(c, a); g.fill(); if (open) { g.lineWidth = open; g.strokeStyle = rgb(c, a); g.stroke(); } };
  O.tick = (g, x, y, r, a = 1) => { O.line(g, [[x - r * .42, y + r * .02], [x - r * .10, y + r * .34], [x + r * .46, y - r * .32]], [255, 255, 255], a, Math.max(1.6, r * .2)); };
  O.arrow = (g, x, y, a, r = 6, c = INK) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(a - .32) * r * 1.6, y - Math.sin(a - .32) * r * 1.6); g.lineTo(x - Math.cos(a + .32) * r * 1.6, y - Math.sin(a + .32) * r * 1.6); g.closePath(); g.fillStyle = rgb(c); g.fill(); };
  // a dimension line, as on a drawing: from a to b, with arrows, and a value in the middle
  O.size = (g, x0, y0, x1, y1, text, al = 1) => { const a = Math.atan2(y1 - y0, x1 - x0); O.line(g, [[x0, y0], [x1, y1]], INK, al, 1); if (al > .5) { O.arrow(g, x1, y1, a, 5); O.arrow(g, x0, y0, a + PI, 5); } if (text) { g.save(); g.translate((x0 + x1) / 2, (y0 + y1) / 2); g.rotate(Math.abs(a) > PI / 2 ? a + PI : a); g.font = '500 14px Figtree, sans-serif'; const w = g.measureText(text).width; g.fillStyle = `rgba(255,255,255,${al})`; g.fillRect(-w / 2 - 7, -9, w + 14, 18); g.fillStyle = rgb(INK, al); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 0); g.restore(); } };

  // a list of steps that runs by itself, until the visitor picks one. `every` seconds each
  O.steps = (els, every, first = .5) => { const s = { i: 0, f: 0, t: -first, chosen: false, n: els.length, run(q) { if (q.t < .02) { if (!s.chosen) { s.t = -first; } } s.t += q.dt; if (s.chosen) { s.f = cl(s.f + q.dt / every); } else { const x = Math.max(0, s.t) / every; s.i = still ? 0 : Math.floor(x) % s.n; s.f = still ? 1 : x % 1; s.round = Math.floor(x / s.n); } if (s.was !== s.i) { s.was = s.i; els.forEach((e, j) => { e.classList.toggle('on', j === s.i); e.classList.toggle('done', j < s.i); }); } return s; } };
    els.forEach((e, j) => e.addEventListener('click', () => { s.chosen = true; s.i = j; s.f = 0; })); return s; };

  /* ---------- between the page and the stage ---------- */
  O.view = (id, w) => { if (id === set && O.d.view) { const q = O.d.view(w, innerWidth, innerHeight); if (q) { const wait = { ...w.wait, ...(q.wait || {}) }; Object.assign(w, q, { wait }); } } };
  // the place on the stage, at the depth of the device, of a point of the screen
  O.world = (a, x, y, z = 0) => { const e = a.eyes[O.at], p = a.pos[O.at], h = (e.z - p.z - z) * Math.tan(a.F.cam.fov * PI / 360); return a.F.V(e.x + (x / innerWidth * 2 - 1) * h * innerWidth / innerHeight, e.y - (y / innerHeight * 2 - 1) * h, p.z + z); };
  O.unit = (a) => { const e = a.eyes[O.at], p = a.pos[O.at]; return innerHeight / 2 / ((e.z - p.z) * Math.tan(a.F.cam.fov * PI / 360)); };   // pixels for one unit
  // one more device (or the same one again) on the stage. put(): where, how far apart, how much of it is there
  O.solid = async (a, id) => { const d = await a.F.device(id); d.obj.visible = false; a.F.scene.add(d.obj); d.put = (m, ap = 0, show = 1, o = {}) => { d.obj.visible = show > .004; d.U.M.value.copy(m); d.U.apart.value = ap; d.U.aside.value = 0; d.U.show.value = show; d.U.spin.value = o.spin || 0; d.U.beat.value = o.beat || 0; d.U.pick.value = o.pick || 0; d.U.pickK.value = o.pickK || 0; d.U.veil.value = o.veil || 0; d.U.mineK.value = 0; }; return d; };
  // the middle of a part, on the stage
  O.part = (a, d, name, m, ap = 0) => { const q = d.info[name], w = 1 - q.ord, x = ease((ap - .45 * w) / .55); return a.F.V().copy(q.mid).addScaledVector(q.off, x).applyMatrix4(m); };
  // points of a device, or of a form: a cloud that stands still, in black or in colour
  O.points = (a, n, shape, look = '', o = {}) => { const c = a.F.cloud(n, { uniforms: { push: { value: 0 }, loose: { value: o.loose ?? .004 }, there: { value: 0 }, mid: { value: a.F.V() }, span: { value: 1 }, ...(o.uniforms || {}) }, move: `uniform float there, span; uniform vec3 mid; ${o.head || ''} void move(inout vec3 p, float f, float sd) { ${o.move || ''} }`, look: `${o.lookHead || ''} void look(vec3 p, float f, float sd, inout vec3 c, inout float al, inout float z) { c = hue(.5 + (p.x - mid.x) * .4 / span - (p.y - mid.y) * .27 / span + (sd - .5) * .16); al *= there; z = 1.25 * (.92 + .16 * fract(sd * 4409.7)) * max(.3, -(viewMatrix * vec4(p, 1.)).z) / 6.4; ${look} }`, depth: o.depth }); c.U.t.value = 1; c.to(shape, shape); c.obj.visible = false; a.F.scene.add(c.obj); c.put = (m, ap = 0, show = 1) => { c.obj.visible = show > .004; c.U.mA.value.copy(m); c.U.mB.value.copy(m); c.U.apA.value = c.U.apB.value = ap; c.U.there.value = show; c.U.mid.value.setFromMatrixPosition(m); c.U.span.value = Math.max(.05, Math.hypot(m.elements[0], m.elements[1], m.elements[2])); }; return c; };

  // the device of the stop itself, put somewhere else than site.js did; the coloured points follow it. In flight it still comes apart
  O.main = (a, m, ap = 0, show = 1, o = {}) => { if (a.stop === O.at) { O.here = (O.here || a.F.V()).setFromMatrixPosition(m); if (!o.keep) a.F.LIT.near.value.copy(O.here); } const k = a.stops[O.at], d = a.D[k]; if (!d) return null; const fly = a.d0 > .06 ? d.U.apart.value : 0; ap = Math.max(ap, fly); if (d.obj.visible) { d.U.M.value.copy(m); d.U.apart.value = ap; d.U.show.value *= show; if (show < .004) d.obj.visible = false; if (o.spin !== undefined) d.U.spin.value = o.spin; if (o.pick !== undefined) { d.U.pick.value = o.pick; d.U.pickK.value = o.pickK || 0; } } if (a.stop === O.at) { a.M[O.at].copy(m); a.apartNow[O.at] = ap; } return d; };
  O.box = (e) => { const r = e.getBoundingClientRect(), s = O.s.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height, cx: r.left - s.left + r.width / 2, cy: r.top - s.top + r.height / 2 }; };
  O.thin = (a, share) => a.swarm.obj.geometry.setDrawRange(0, Math.round(a.swarm.n * share));   // fewer coloured points, for a small device
  O.air = (q, on) => { O.run = O.near(O.run, on ? 1 : 0, q.dt, on ? 1.6 : 5); };   // the software at work (the air under the rotors), or only points on the product
  O.near = (a, b, dt, s = 4) => (still ? b : a + (b - a) * (1 - Math.exp(-dt * s)));

  let back, front, t = 0; O.extra = [];
  O.setup = async (a) => { O.a = a; O.s = $(`#${set}`); O.at = a.secs.indexOf(O.s); back = sheet(false); front = sheet(true); await O.d.setup?.(a); };
  O.frame = (a) => { const d = a.d0 = Math.abs(a.T - O.at), k = 1 - step(.02, .46, d); back.clear(); front.clear(); O.here = null; a.swarm.obj.geometry.setDrawRange(0, a.swarm.n); O.extra.forEach((e) => { e.visible = false; }); if (d >= .999) { t = 0; O.run = 1; O.d.away?.(a); return; } if (still || d < .06) t += a.dt; else if (d > .3) t = 0;
    O.d.frame?.(a, { k, d, t, dt: a.dt, g: back.pen(k), o: front.pen(k), W: innerWidth, H: innerHeight, here: a.stop === O.at }); };
  addEventListener('keydown', (e) => { if (e.target.closest?.('input, textarea, select')) return; const l = $$('.step a'); if (e.key === 'ArrowLeft') l[0].click(); if (e.key === 'ArrowRight') l[2].click(); });
  return O;
})();
