/* What the ten designs of the second half share (Process, Services, Track record, Lab, Contact). site.js calls OPT.view,
 * OPT.setup and OPT.frame. A design is an entry in OPT.P (second-designs.js):
 *   tone             per section: 'dk' (light words on a dark ground) or 'lt'
 *   make(O)          before the site starts: changes to the page
 *   view(id, O)      where the device of a stop stands: { x, y, size, rx, ry, rz, wait }, or O.fit(x0, y0, x1, y1)
 *   frame(r, s, a, O) once a frame from the last device on. r: 0 at the speaker, 1 at Process … 5 at Contact; s is the
 *                    style, to be filled in (see STYLE): what the devices, the points and the dust look like, and where
 * Places on the screen are fractions of it, from the top left.
 */
window.OPT = (() => {
  'use strict';
  const root = document.documentElement, key = root.dataset.option, set = root.dataset.set, still = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const PI = Math.PI, TAU = PI * 2, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => ease((x - a) / (b - a)), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const phone = innerWidth <= 900, NONE = { tone: {}, frame: (r, s) => { s.k = 0; } };   // a phone shows the page as it is
  const IDS = ['process', 'services', 'record', 'lab', 'contact'], P = {}, O = { key, set, still, root, $, $$, PI, TAU, cl, ease, mix, step, rgb, IDS, P, files: {}, veiled: {}, apart: {}, run: 1, here: null, get d() { return phone ? NONE : P[key]; } };
  const el = O.el = (c, html = '', into, tag = 'div') => { const e = document.createElement(tag); e.className = c; e.innerHTML = html; into?.append(e); return e; };

  /* ---------- the style of a part of the screen ---------- */
  const v = (a) => ({ value: a }), U = O.U = { shBox: v([0, 0, 1, 1]), shCirc: v([0, 0, 0]), shBody: v([0, 0, 0, 0]), shLine: v([0, 0, 0, 0]), shHue: v([0, 0, 0, 0]), shDust: v([0, 0, 0]), shK: v(0), shInv: v(0), shRim: v(0), shGone: v(0), shOut: v(0), shDark: v(0), shQ1: v([0, 0, 0, 0]), shQ2: v([0, 0, 0, 0]), shQ: v(0) };
  //   box, circ   where: x0, y0, x1, y1, and within a circle (x, y, radius in heights); inv: everywhere but there
  //   k           how much of it; rim: light along the edges of a device; dark: how dark its paint is
  //   body, line  one flat colour for it [r, g, b, how much], and the colour of its lines [r, g, b, opacity]
  //   hue, dust   what the coloured points go towards [r, g, b, how much], and the colour of the dust
  //   gone, out   how much is hidden there, and elsewhere.   floor: the shadow.   own: the colour of the parts worked on
  const STYLE = () => ({ box: [0, 0, 1, 1], circ: null, inv: 0, k: 0, rim: 0, dark: 0, body: [0, 0, 0, 0], line: [0, 0, 0, 0], hue: [1, 1, 1, 0], dust: [1, 1, 1], gone: 0, out: 0, floor: 1, own: 1, dusty: 1 });
  O.ink = { uniforms: U, head: `uniform vec4 shBox, shBody, shLine, shHue; uniform vec3 shCirc, shDust; uniform float shK, shInv, shRim, shGone, shOut, shDark, shQ; uniform vec4 shQ1, shQ2;
    float away(vec4 b, vec2 s) { vec2 d = max(b.xy - s, s - b.zw) * vec2(asp, 1.); return b.z > b.x ? smoothstep(.0, .09, max(d.x, d.y)) : 1.; }
    float inside(vec2 s) { float q = step(shBox.x, s.x) * step(s.x, shBox.z) * step(shBox.y, s.y) * step(s.y, shBox.w); if (shCirc.z > 0.) q *= step(length((s - shCirc.xy) * vec2(asp, 1.)), shCirc.z); return shInv > .5 ? 1. - q : q; }` };
  const HIDE = 'vec2 s9 = gl_FragCoord.xy / res * 2. - 1.; float i9 = inside(s9), g9 = mix(shOut, shGone, i9); if (g9 > .002 && g9 > hash(floor(gl_FragCoord.xy / 2.))) discard;';
  O.skinEnd = `{ ${HIDE} float q9 = i9 * shK; if (q9 > 0.) { vec3 n9 = c * mix(vec3(1.), vec3(.085, .09, .115), shDark) + shRim * pow(1. - max(dot(b.n, b.v), 0.), 2.4) * mix(vec3(.92, .95, 1.), h * 1.5, .62) * (.30 + .70 * b.ao); c = mix(c, mix(n9, shBody.rgb, shBody.a), q9); } }`;
  O.inkLine = `vec4 line(vec3 c, vec3 w, vec2 m) { ${HIDE} float own = step(.25, max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))); vec4 o = vec4(mix(vec3(.20, .22, .30), c, own), mix(.26, 1., own)); return mix(o, vec4(mix(shLine.rgb, c, own * (1. - shBody.a)), max(shLine.a, own * .9)), i9 * shK * step(.001, shLine.a)); }`;
  const points = '{ vec4 q9 = projectionMatrix * viewMatrix * vec4(p, 1.); vec2 s9 = q9.xy / max(q9.w, .01); float i9 = inside(s9); al *= 1. - mix(shOut, shGone, i9); c = mix(c, shHue.rgb, shHue.a * i9 * shK); }';
  O.swarmLook = points.replace('al *= ', 'al *= mix(1., away(shQ1, s9) * away(shQ2, s9), shQ); al *= '); O.aheadLook = points; O.dustLook = '{ float i9 = inside(s); al *= 1. - mix(shOut, shGone, i9); c = mix(c, shDust, i9 * shK); }';

  /* ---------- where things stand ---------- */
  O.fit = (x0, y0, x1, y1, k = 1) => ({ x: x0 + x1 - 1, y: 1 - y0 - y1, size: Math.min((x1 - x0) * innerWidth / innerHeight, (y1 - y0) * 1.35) * k });
  O.view = (id, w) => { const d = O.d; if (!IDS.includes(id)) return; const q = d.view?.(id, O); if (q) { const wait = { ...w.wait, ...(q.wait || {}) }; Object.assign(w, q, { wait }); } };
  // from one stop to the next: 0 at the first, 1 at the second, and it happens in the middle of the flight
  O.at = (r, lo = .26, hi = .66) => { const i = Math.floor(r); return i + ease((r - i - lo) / (hi - lo)); };
  O.along = (r, list, lo, hi) => { const x = cl(O.at(r, lo, hi), 0, list.length - 1), i = Math.min(list.length - 2, Math.floor(x)); return list[i].map((q, j) => mix(q, list[i + 1][j], x - i)); };
  O.near = (a, b, dt, s = 12) => (still ? b : a + (b - a) * (1 - Math.exp(-dt * s)));
  O.soft = (name, to, dt, s = 12) => { const m = O.soft.m ||= {}, a = Array.isArray(to); if (!m[name]) m[name] = a ? [...to] : to; return (m[name] = a ? to.map((q, i) => O.near(m[name][i], q, dt, s)) : O.near(m[name], to, dt, s)); };
  // the place of an element on the screen when its section is at the top: x0, y0, x1, y1
  O.place = (e) => { const s = e.closest('section').getBoundingClientRect(), r = e.getBoundingClientRect(); return [r.left / innerWidth, (r.top - s.top) / innerHeight, r.right / innerWidth, (r.bottom - s.top) / innerHeight]; };
  // the words of a stop, as two places on the screen: the heading, and what stands under it. No points there (shQ1, shQ2)
  const range = document.createRange(), words = (id, q) => { const s = $(`#${id}`), t = s.getBoundingClientRect(), b = [9, 9, -9, -9]; for (const e of $$(q, s)) { range.selectNodeContents(e); const r = e.matches('form') ? e.getBoundingClientRect() : range.getBoundingClientRect(); if (r.width < 3 || r.height < 3) continue; b[0] = Math.min(b[0], r.left / innerWidth); b[1] = Math.min(b[1], (r.top - t.top) / innerHeight); b[2] = Math.max(b[2], r.right / innerWidth); b[3] = Math.max(b[3], (r.bottom - t.top) / innerHeight); } return b[2] < 0 ? [0, 0, 0, 0] : [b[0] * 2 - 1, 1 - b[3] * 2, b[2] * 2 - 1, 1 - b[1] * 2]; };
  let tick = 0; const quiet = (r) => { const i = Math.round(r), d = Math.abs(r - i); U.shQ.value = i < 1 || i > 5 ? 0 : 1 - step(.08, .34, d); if (U.shQ.value && !(tick++ % 8)) { const id = IDS[i - 1]; U.shQ1.value = words(id, 'h2, .lede'); U.shQ2.value = words(id, '.choice button:not(:has(b)), .choice button b, .choice .on p, .choice .on h3, form, .steps p'); } };
  O.set = (e, [x0, y0, x1, y1]) => { e.style.transform = `translate(${(x0 * innerWidth).toFixed(1)}px, ${(y0 * innerHeight).toFixed(1)}px)`; e.style.width = `${Math.max(0, (x1 - x0) * innerWidth).toFixed(1)}px`; e.style.height = `${Math.max(0, (y1 - y0) * innerHeight).toFixed(1)}px`; };
  // the device of the stop, moved by a part of the screen after site.js has put it in its place
  O.shift = (a, dx, dy) => { const i = a.stop, d = a.D[a.k], h = (a.eyes[i].z - a.pos[i].z) * Math.tan(a.F.cam.fov * PI / 360) * 2, x = dx * h * innerWidth / innerHeight, y = -dy * h; for (const m of [a.M[i], d?.obj.visible && d.U.M.value]) if (m) { m.elements[12] += x; m.elements[13] += y; } };

  // the drawings of Services (the prompt, the network) are wider than its board: smaller, so that they keep clear of the words
  const flat = (r, a) => { const q = Math.abs(r - 2); if (q > .5) return; const k = mix(O.soft('flat', /prompt|net/.test($('#services .choice .on')?.dataset.form) ? O.d.flat || .8 : 1, a.dt, 10), 1, step(.1, .5, q)), i = a.stop, d = a.D[a.k]; for (const m of [a.M[i], d?.obj.visible && d.U.M.value]) if (m) for (const e of [0, 1, 2, 4, 5, 6, 8, 9, 10]) m.elements[e] *= k; };

  /* ---------- the ground behind the stage, and a pen on it ---------- */
  const ground = O.ground = el('ground'); ground.setAttribute('aria-hidden', 'true'); document.body.prepend(ground);
  let pen; O.pen = () => { if (!pen) { const c = el('pen', '', null, 'canvas'); c.setAttribute('aria-hidden', 'true'); $('#stage').before(c); pen = { c, g: c.getContext('2d') }; } const { c, g } = pen, d = Math.min(2, devicePixelRatio || 1), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(d, 0, 0, d, 0, 0); g.lineJoin = 'miter'; g.lineCap = 'butt'; return g; };
  if (!phone) for (const id of IDS) $(`#${id}`).classList.add('two');
  O.start = () => { const d = O.d; if (phone) return; for (const id of IDS) $(`#${id}`).classList.add(d.tone?.[id] || d.tone?.all || 'lt'); if (d.bw) root.classList.add('bw'); d.make?.(O); };

  O.setup = async (a) => { O.a = a; O.base = a.secs.findIndex((s) => s.id === 'process') - 1; }; addEventListener('resize', () => { if (phone !== innerWidth <= 900) location.reload(); });
  O.frame = (a) => { if (phone) return;
    const r = a.T - O.base, d = O.d, on = r > .004, s = STYLE(); O.r = r; O.dt = a.dt; ground.style.visibility = on || O.was ? 'visible' : 'hidden';
    quiet(r); if (!on) O.soft.m = null; if (on || O.was) d.frame(Math.max(0, r), s, a, O); if (on) flat(r, a); O.was = on; if (d.inv) root.classList.toggle('inv', r > .5);
    U.shBox.value = [s.box[0] * 2 - 1, 1 - s.box[3] * 2, s.box[2] * 2 - 1, 1 - s.box[1] * 2]; U.shBody.value = s.body; U.shLine.value = s.line; U.shHue.value = s.hue; U.shDust.value = s.dust; U.shCirc.value = s.circ ? [s.circ[0] * 2 - 1, 1 - s.circ[1] * 2, s.circ[2] * 2] : [0, 0, 0]; for (const q of ['k', 'inv', 'rim', 'gone', 'out', 'dark']) U[`sh${q[0].toUpperCase()}${q.slice(1)}`].value = s[q];
    O.floor = s.floor; if (on && s.own < 1) for (const q in a.D) a.D[q].U.mineK.value *= s.own; if (a.dust) a.dust.obj.visible = s.dusty > .01; };
  addEventListener('keydown', (e) => { if (e.target.closest?.('input, textarea, select')) return; const l = $$('.step a'); if (e.key === 'ArrowLeft') l[0].click(); if (e.key === 'ArrowRight') l[2].click(); });
  // the next design opens at the section you are looking at
  addEventListener('click', (e) => { const l = e.target.closest?.('.step a'); if (l && IDS.includes(root.dataset.at)) l.href = l.href.replace(/at=\w+/, `at=${root.dataset.at}`); }, true);
  return O;
})();
