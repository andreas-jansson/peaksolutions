/* Five designs of the tools in the Lab. Each page is the site itself with only that changed. The tools are models like the
 * devices (tools/blender/peak/devices, options/models), drawn by the same engine and standing at the same distance.
 *
 * A design (P[1] to P[5]) has
 *   load                 the models it needs;  apart: where their parts go, in the model's own size (right, up, to the eye)
 *   view(w)              the place of the device in the Lab, changed
 *   make(a), frame(a, k, form)   once, and once a frame while the Lab is near: k is how much of it is there, form the project
 * put(name, { x, y, s, at, rx, ry, rz }) places a model: its point `at` (in centimetres, from its tip) at x, y on the screen, s px
 * to the centimetre. A tool stands along z with its tip at 0; x is right, y is away from you.
 */
window.OPT = (() => {
  'use strict';
  const root = document.documentElement, key = +root.dataset.option.slice(1), still = matchMedia('(prefers-reduced-motion: reduce)').matches, big = matchMedia('(min-width: 901px)'), PI = Math.PI, $ = (q, e = document) => e.querySelector(q);
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, P = {}, T = {};
  let A, THREE, first = 0, lab = 0, mx = 0, my = 0, dt = 0, k = 0;
  const near = (a, b, s) => (still ? b : a + (b - a) * (1 - Math.exp(-dt * s))), v = (value) => ({ value });
  const O = { key, still, P, T, files: {}, veiled: {}, apart: {}, field: null, run: 1, here: null, arrive() {}, get d() { return P[key]; } };

  /* ---------- the paint: black, with a soft studio in it and light along the edges ---------- */
  O.ink = { uniforms: { tool: v(0), tint: v(.3), heat: v(0), lift: v(0) }, head: 'uniform float tool, tint, heat, lift;' };
  O.skinEnd = `if (tool > .5) { float g9 = 1. - max(dot(b.n, b.v), 0.); vec3 k9 = b.mat < .5 ? vec3(.052, .056, .068) : b.mat < 1.5 ? vec3(.16, .168, .19) : b.mat < 2.5 ? vec3(.026, .028, .036) : b.mat < 3.5 ? vec3(.03, .034, .05) : vec3(.04, .06, .12);
    c = k9 * (.24 + e * 1.35) * (1. + lift * .9) * mix(.25, 1., b.ao) * mix(.25, 1., smoothstep(.1, .5, b.tone)) + (1.2 + .5 * lift) * pow(g9, 2.4) * mix(vec3(.86, .90, 1.), h * 1.5, tint) * (.25 + .75 * b.ao);
    float q9 = owned(b.part) * heat; if (q9 > 0.) { float y9 = .5 + .5 * sin(b.w.y * 5. + now * 1.3); c = mix(c, hue(.40 + .55 * y9) * (.30 + .75 * e + .9 * g9), q9 * (.55 + .45 * y9)); } }`;
  O.inkLine = `vec4 line(vec3 c, vec3 w, vec2 m) { float own = step(.25, max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))); return tool > .5 ? vec4(vec3(.70, .74, .86), c.r > .3 ? .62 : .26) : vec4(mix(vec3(.20, .22, .30), c, own), mix(.26, 1., own)); }`;

  /* ---------- where things stand ---------- */
  const u = () => Math.min(innerHeight, innerWidth * .66) / 900, glb = (x, y, z, into = new THREE.Vector3()) => into.set(x, z, -y);   // the model file has y up
  // from the Lab's own screen to the world: px at the distance of the device
  const plane = () => { const e = A.eyes[lab], p = A.pos[lab], w = A.W[lab], h = 1 / w.size; return { z: p.z, px: 2 * h / innerHeight, x: (x) => e.x + (x - innerWidth / 2) * 2 * h / innerHeight, y: (y) => e.y - (y - innerHeight / 2) * 2 * h / innerHeight }; };
  const put = (n, { x, y, s, at = [0, 0, 0], rx = 0, ry = 0, rz = 0, dz = 0 }) => { const d = T[n], q = plane(), m = new THREE.Matrix4().compose(new THREE.Vector3(q.x(x), q.y(y), q.z + dz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1).multiplyScalar(s * q.px)); d.cm = m.multiply(new THREE.Matrix4().makeTranslation(...glb(-at[0], -at[1], -at[2]).toArray())); return lay(d, d.cm); };
  const lay = (d, cm) => { d.U.M.value.copy(cm).multiply(d.un); d.U.near.value.copy(glb(0, 0, d.mid)).applyMatrix4(cm); return d; };
  const load = async (n) => { const d = T[n] = await A.F.device(n); d.un = d.norm.clone().invert(); d.mid = new THREE.Vector3().applyMatrix4(d.un).y; Object.assign(d.U, { tool: v(1), tint: v(.3), heat: v(0), lift: v(0), near: v(new THREE.Vector3()) }); d.obj.visible = false; A.F.scene.add(d.obj); };
  // a flat picture on a model, in centimetres: on the face y, from x0, z0 to x1, z1
  const panel = (mat, [y, x0, x1, z0, z1]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat); m.matrixAutoUpdate = false; m.frustumCulled = false; m.visible = false; m.at = new THREE.Matrix4().makeTranslation((x0 + x1) / 2, (z0 + z1) / 2, -y); A.F.scene.add(m); return m; };
  const form = () => $('#lab .choice > .on')?.dataset.form || 'car', sway = (t, a = .05) => (still ? 0 : Math.sin(A.time * t) * a);

  O.view = (id, w) => { if (id === 'lab' && big.matches) P[key].view?.(w); };
  O.setup = async (a) => { A = a; THREE = a.F.THREE; lab = a.secs.findIndex((s) => s.id === 'lab'); first = lab - 4; if (!big.matches) return; await Promise.all(P[key].load.map(load)); P[key].make?.(a); O.ok = true; };
  O.frame = (a) => { if (!O.ok) return; dt = a.dt; k = 1 - step(.10, .55, Math.abs(a.T - lab)); const on = k > .004 && big.matches; for (const n in T) { T[n].obj.visible = on; T[n].U.show.value = k; } P[key].seen?.(on); if (!on) return; const m = a.F.mouse; mx = near(mx, m.on ? m.nx : 0, 2.4); my = near(my, m.on ? m.ny : 0, 2.4); P[key].frame(a, k, form()); };

  /* ---------- 1  the same light ---------- */
  P[1] = { load: ['iron', 'caliper', 'cutters'], apart: { caliper: slides(1) },
    frame() { const q = u(), W = innerWidth, c = (1 - k) * 90, t = (n) => mx * (.16 + .05 * n); slide(.16);
      put('iron', { x: W - 74 * q + c, y: 92 * q, s: 29 * q, ry: .2 + t(2) + sway(.3, .06), rx: my * .05, rz: -.012 }); put('caliper', { x: W - 186 * q + c * 1.4, y: 128 * q, s: 19.5 * q, ry: .34 + t(1) + sway(.26, .05), rx: -.05 + my * .05, rz: .02, dz: -.1 });
      put('cutters', { x: W - 244 * q + c * 1.8, y: 436 * q, s: 26 * q, ry: .42 + t(0) + sway(.34, .07), rx: -.04 + my * .05, rz: .06, dz: .08 }); } };

  /* ---------- 2  measured ---------- */
  // all that sits on the slider goes down together by 1.3 of the model; slide(0..1) is how far
  function slides(d) { return Object.fromEntries([['beam', [0, 0, 0]], ...['slider', 'cover', 'knob', 'lock'].map((n) => [n, [0, -1.15 * d, 0]])]); }
  const slide = (y) => { y = cl(y); T.caliper.U.apart.value = .55 * (.5 - Math.sin(Math.asin(1 - 2 * y) / 3)); };
  P[2] = { load: ['caliper'], apart: { caliper: slides(1) }, pts: {}, top: null, low: 0, left: 0, want: null,
    view(w) { w.x -= .012; w.size *= .97; },
    make() { const c = this.c = document.createElement('canvas'); c.width = 428; c.height = 324; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.screen = panel(new THREE.MeshBasicMaterial({ map: this.tex, transparent: true }), [-1.206, -1.07, 1.07, -7.36, -5.74]); this.lines = [0, 1].map(() => { const e = document.createElement('div'); e.className = 'gauge'; return e; }); },
    seen(on) { this.screen.visible = on; this.lines.forEach((e) => { if (!e.parentNode) $('.ground').append(e); e.style.visibility = on ? 'inherit' : 'hidden'; }); },
    say(mm) { const t = mm.toFixed(1); if (t === this.was) return; this.was = t; const g = this.c.getContext('2d'); g.clearRect(0, 0, 428, 324); g.textAlign = 'right'; g.fillStyle = '#e9edff'; g.font = '500 176px Figtree, sans-serif'; g.fillText(t, 408, 190, 396); g.fillStyle = '#8f96ad'; g.font = '500 76px Figtree, sans-serif'; g.fillText('mm', 406, 284); this.tex.needsUpdate = true; },
    frame(a) { const q = u(), W = innerWidth, x = W - 124 * q + (1 - k) * 120, n = a.k; if (!a.D[n] && !a.F.FORMS[n]) return;
      // how high the device stands on the screen: a few hundred of its points, seen from where the Lab is looked at
      if (!this.pts[n]) this.pts[n] = a.D[n] ? a.D[n].sample(500, .9).p : a.F.form(500, n).p; const p = this.pts[n], f = new THREE.Vector3(), e = a.eyes[lab], g = A.W[lab].size * innerHeight / 2; let y0 = 1e9, y1 = -1e9, x0 = 1e9;
      if (a.stop === lab) { for (let i = 0; i < p.length; i += 3) { f.fromArray(p, i).applyMatrix4(a.M[lab]); const d = g * (e.z - a.pos[lab].z) / (e.z - f.z), y = innerHeight / 2 - (f.y - e.y) * d; y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, W / 2 + (f.x - e.x) * d); }
        if (!this.want || Math.abs(this.want[0] - y0) > 7 * q || Math.abs(this.want[1] - y1) > 7 * q) this.want = [y0, y1, x0]; }
      if (!this.want) return; if (this.top === null) [this.top, this.low, this.left] = [this.want[0], this.want[0] + 20, this.want[2]]; this.top = near(this.top, this.want[0], 4); this.low = near(this.low, this.want[1], 3.2); this.left = near(this.left, this.want[2], 4); const open = Math.max(0, this.low - this.top), s = Math.max(20.5 * q, open / 16);   // it opens 16 cm: a little nearer for what is taller
      const far = 1 / T.caliper.norm.elements[0]; put('caliper', { x, y: this.top, s, at: [0, 0, -2.2], ry: .16 + mx * .05, rx: 0 }); slide(open / s / (1.15 * far));
      this.screen.matrix.copy(T.caliper.cm).multiply(new THREE.Matrix4().makeTranslation(0, -open / s, 0)).multiply(this.screen.at); this.screen.material.opacity = k; this.say(open * 25.4 / 96);
      this.lines.forEach((e, i) => { const y = i ? this.low : this.top, x1 = x - 5.9 * s * Math.cos(.16); e.style.opacity = k; e.style.width = `${Math.max(0, x1 - this.left + 26)}px`; e.style.transform = `translate(${this.left - 26}px, ${y}px)`; }); } };

  /* ---------- 3  on the scope ---------- */
  const NAMES = { car: 'CAN bus', drone: 'DSHOT600', speaker: 'I2S', skate: 'Receiver', map: 'Software only' }, MODE = Object.keys(NAMES), SCREEN = [-1.415, -3.75, 3.75, 1.55, 7.35];
  P[3] = { load: ['scope'], apart: {}, to: 'car', from: 'car', wipe: 1, t: 0,
    view(w) { w.x -= .03; w.size *= .93; },
    make() { const c = this.c = document.createElement('canvas'); c.width = 750; c.height = 580; this.tex = new THREE.CanvasTexture(c); this.U = { t: v(0), k: v(0), a: v(0), b: v(0), wipe: v(1), words: v(this.tex) }; this.say('car'); document.fonts?.ready.then(() => this.say(this.to));
      this.screen = panel(new THREE.ShaderMaterial({ uniforms: this.U, transparent: true, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 u; uniform float t, k, a, b, wipe; uniform sampler2D words; float rnd(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); } float bit(float x) { return step(.5, rnd(floor(x))); }
        // the signal of channel c at x: a CAN bus and its mirror, the pulses of DSHOT, the three lines of I2S, a pulse that grows and shrinks, and nothing at all
        float sig(float m, int c, float x) {
          if (m < .5) { float d = bit(x * 15.); return c == 0 ? .535 + .17 * d : c == 1 ? .465 - .17 * d : -1.; }
          if (m < 1.5) return c == 0 ? .36 + .30 * step(fract(x * 11.), mix(.37, .75, bit(x * 11.))) : -1.;
          if (m < 2.5) return c == 0 ? .68 + .11 * step(.5, fract(x * 22.)) : c == 1 ? .46 + .11 * step(.5, fract(x * 1.375)) : .20 + .11 * bit(x * 11.);
          if (m < 3.5) return c == 0 ? .34 + .34 * step(fract(x * 2.6), .20 + .13 * sin(floor(x * 2.6) * .9)) : -1.;
          return c == 0 ? .5 + .006 * (rnd(floor(x * 160.)) - .5) : -1.; }
        void main() { float m = u.x < wipe ? b : a; vec3 col = vec3(.010, .013, .024) + vec3(.012, .016, .030) * (1. - length(u - .5)); vec2 g = abs(fract(u * vec2(10., 8.)) - .5), f = fwidth(u * vec2(10., 8.)); float grid = max(smoothstep(.5 - f.x * 1.1, .5, g.x), smoothstep(.5 - f.y * 1.1, .5, g.y)); col += vec3(.10, .12, .18) * grid * .55;
          float w = max(.0022, fwidth(u.x) * .8), h = max(.006, fwidth(u.y) * 1.2); for (int c = 0; c < 3; c++) { float p = sig(m, c, u.x - w + t), q = sig(m, c, u.x + w + t); if (p < 0.) continue; float d = max(min(p, q) - u.y, u.y - max(p, q)); vec3 tone = c == 0 ? vec3(.20, .78, 1.) : c == 1 ? vec3(.62, .40, 1.) : vec3(1., .36, .66); col += tone * (smoothstep(h, h * .25, d) + .30 * exp(-max(d, 0.) * 46.)); }
          col += vec3(.45, .6, 1.) * smoothstep(.03, 0., abs(u.x - wipe)) * step(wipe, .995) * .5; col += vec3(.82, .86, .98) * texture2D(words, u).r; gl_FragColor = vec4(col, k); }` }), SCREEN); },
    say(f) { const g = this.c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 750, 580); g.fillStyle = '#fff'; g.font = '500 44px Figtree, sans-serif'; g.fillText(NAMES[f], 34, 66); this.tex.needsUpdate = true; },
    seen(on) { this.screen.visible = on; },
    frame(a, k, f) { const q = u(); if (f !== this.to && this.wipe >= 1) { this.from = this.to; this.to = f; this.wipe = still ? 1 : 0; this.say(f); } this.wipe = Math.min(1, this.wipe + a.dt / .7); if (!still) this.t += a.dt * .055; const S = this.U; S.t.value = this.t; S.k.value = k; S.a.value = MODE.indexOf(this.from); S.b.value = MODE.indexOf(this.to); S.wipe.value = this.wipe >= 1 ? 1.1 : step(0, 1, this.wipe);
      put('scope', { x: innerWidth - 146 * q + (1 - k) * 130, y: innerHeight * .53, s: 24 * q, ry: .10 + mx * .12 + sway(.3, .025), rx: -.03 + my * .06, rz: 0 }); this.screen.matrix.copy(T.scope.cm).multiply(this.screen.at); } };

  /* ---------- 4  in its place ---------- */
  // where the tip of each tool lies in the tray [x, z], its size, how deep, and how far out it comes (as in tray.py)
  const LIE = { pen: [-3.85, 13.6, .98, -.66], driver: [-.55, 13.4, 1, -.26], cutters: [3.25, 13.4, 1, -.20], tweezers: [-.55, -3.2, .88, -.06], hexkey: [2.0, -4.2, 1, .12] }, USES = { car: 'cutters', drone: 'pen', speaker: 'driver', skate: 'hexkey' };
  P[4] = { load: ['tray', 'pen', 'driver', 'cutters', 'tweezers', 'hexkey'], out: {},
    view(w) { w.x -= .035; w.size *= .92; },
    frame(a, k, f) { const q = u(); put('tray', { x: innerWidth - 184 * q + (1 - k) * 130, y: innerHeight * .505, s: 22.6 * q, ry: -.10 + mx * .14 + sway(.28, .03), rx: .10 + my * .08, rz: 0 });
      for (const n in LIE) { const [x, z, s, y] = LIE[n], o = this.out[n] = near(this.out[n] || 0, USES[f] === n && k > .6 ? 1 : 0, 3.4), e = step(0, 1, o), d = T[n]; d.U.tint.value = .25 + .75 * e; d.U.lift.value = e; d.cm = T.tray.cm.clone().multiply(new THREE.Matrix4().makeTranslation(...glb(x - (n === 'cutters' ? 2.9 : n === 'hexkey' ? 2.2 : n === 'pen' ? .5 : 1.3) * e, y - 5.4 * e, z + 1.1 * e).toArray())).multiply(new THREE.Matrix4().makeRotationY(-.30 * e)).multiply(new THREE.Matrix4().makeScale(s, s, s)); lay(d, d.cm); } } };

  /* ---------- 5  taken apart ---------- */
  const cm = (x, up, to = 0) => [x / 19.9, up / 19.9, to / 19.9];
  P[5] = { load: ['iron'], ap: 0, was: null, shut: 0, apart: { iron: { tip: cm(0, 12.8), barrel: cm(0, 10.5), nut: cm(0, 9.3), collar: cm(0, 8.2), heater: cm(0, 2.6), sleeve: cm(0, 3.2), board: cm(0, -2.2), handle_front: cm(-2.5, -2.2, 1.2), handle_back: cm(2.5, -2.2, -1.2), boot: cm(0, -4.6), cable: cm(0, -5.2) } },
    make() { const d = T.iron; d.U.hot.value[0] = d.info.tip.id; d.U.hot.value[1] = d.info.heater.id; },
    frame(a, k, f) { const q = u(); if (this.was !== f) { if (this.was) this.shut = 1; this.was = f; } this.shut = Math.max(0, this.shut - a.dt / .75); this.ap = near(this.ap, k < .5 ? 0 : this.shut > 0 ? .30 : .97, 2.6); const d = T.iron; d.U.apart.value = this.ap + (still ? 0 : .012 * Math.sin(a.time * .5)); d.U.heat.value = .9 * k;
      put('iron', { x: innerWidth - 138 * q + (1 - k) * 110, y: 88 * q + 12.8 * 24.5 * q, s: 24.5 * q, ry: .28 + mx * .3 + sway(.24, .10), rx: my * .05, rz: -.03 }); } };
  Object.assign(O.apart, P[key].apart || {}); return O;
})();
