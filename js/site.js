/* Peak Solutions: the flight.
 *
 * Every section of the page is a stop. At a stop stands a device, drawn in ink:
 * the hardware. The coloured swarm is the software. As the page opens it rises
 * into the first device and starts doing what that device does. Going on, you fly
 * through the middle of the device as it comes apart; the swarm streams along with
 * you and pours straight into the next one, which comes to life as you land.
 *
 * The page's own scroll only says which stop to be at (each section snaps, so
 * one turn of the wheel is one stop); the flight there plays by itself.
 *
 * In the address, for pictures and testing: ?at=radio opens at a stop, ?t=2.4
 * freezes the flight between two stops, ?apart takes the device apart.
 */
(async () => {
  'use strict';
  const CONTACT_EMAIL = 'name@peaksolutions.se';                           // TODO: the real address (also in index.html)
  const SPEED = 0.40;                                                      // stops a second, when flying to the next one
  const GAP = 8.5;                                                         // how far apart the stops lie, scene units
  const RISE = 0.42, WAKE = 0.62;                                          // how fast (per second) the swarm rises as the page opens, and a device comes to life as you reach it

  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)], root = document.documentElement, Q = new URLSearchParams(location.search);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const secs = $$('main > section'), n = secs.length, stops = secs.map((s) => s.dataset.stop), form = $('#contact-form');

  /* ---------- the page itself ---------- */
  $('#year').textContent = new Date().getFullYear();
  $$('.device').forEach((s) => { $('.ctl', s).innerHTML = '<button class="apart" type="button" aria-pressed="false">Take it apart</button>'; });
  $('.route').innerHTML = secs.map((s) => `<a href="#${s.id}"><span>${s.dataset.name}</span></a>`).join(''); const dots = $$('.route a');
  form.addEventListener('submit', (e) => {                                 // writes an e-mail in the visitor's own mail program
    e.preventDefault(); const d = new FormData(form); $('.send').classList.add('sent'); setTimeout(() => $('.send').classList.remove('sent'), 4000);
    location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Project enquiry from ${d.get('name')}`)}&body=${encodeURIComponent(`${d.get('message')}\n\n${d.get('name')} <${d.get('email')}>`)}`;
  });
  const flat = (why) => { console.warn('[peak] The 3D stage could not start; showing drawings instead.', why || ''); root.classList.add('flat'); };
  if (Q.has('at')) document.getElementById(Q.get('at'))?.scrollIntoView({ behavior: 'instant' });

  /* ---------- the stage ---------- */
  const DEVICE = { jet: 1, drone: 2, radio: 3, car: 4, speaker: 5, mark: 6 };   // …and which way of working (`mode` in the shader) each has
  let F;
  try {
    F = await INK({ canvas: $('#stage'), still, uniforms: { eye: { value: null } }, head: 'uniform vec3 eye;',
      // Far off, a device is only a coloured cloud; it turns to ink as you come up to it, part by part.
      field: 'float field(vec3 w, vec2 s, float o) { float d = eye.z - w.z, m = asp < 1. ? 3.4 : 0.; return smoothstep(8.4 + m + o * .7, 7.0 + m + o * .6, d + wave(w * 2.) * .35) * smoothstep(.2, .75, d); }' });
  } catch (e) { flat(e); return; }
  const { V, S, cl, ease, mix, THREE } = F, tall = () => F.cam.aspect < 1; S.eye.value = F.cam.position; F.cam.fov = 38; F.cam.updateProjectionMatrix();
  const N = F.N, NF = Math.round(N * 0.32);

  // The software. One swarm for the whole page: `on` (0…1) takes it from the pool it starts in up into the device, `trip` (0…1) from there into the stream that flies with you.
  const swarm = F.cloud(N, { uniforms: { push: { value: 0.2 }, loose: { value: 0.03 }, rest: { value: 1 }, on: { value: 0 }, trip: { value: 0 }, mode: { value: 1 }, mD: { value: new THREE.Matrix4() }, hubs: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, here: { value: V() }, tip: { value: V(1, 0, 0) }, wide: { value: 1 }, reach: { value: 1 } },
    move: `uniform float on, trip, wide, reach; uniform int mode; uniform mat4 mD; uniform vec4 hubs[4]; uniform vec3 here, tip;
      vec3 work(float a, float b, float c, float sd) {                    // where a point is on its way out from a device that is running, in the device's own axes
        if (mode == 1) { float r = fract(floor(a * 6.) / 6. + now * .13) * 1.7 * reach, q = (floor(b * 6.) + .5 + (fract(sd * 9177.) - .5) * .22) / 6., th = q * .74, ph = c * 6.283; return tip + r * (cos(th) * vec3(.9958, -.0921, 0.) + sin(th) * (cos(ph) * vec3(.0921, .9958, 0.) + sin(ph) * vec3(0., 0., 1.))); }   // (round the axis of the nose, which droops a little)
        if (mode == 2) { vec4 h = hubs[int(a * 3.999)]; float l = fract(b + now * .55), g = c * 6.283 + (now * 7. - l * 5.) * h.w, r = .30 * sqrt(fract(sd * 97.)) + l * .1; return vec3(h.x + cos(g) * r, h.y - l * 1.15, h.z + sin(g) * r); }
        if (mode == 3) { float r = fract(floor(a * 7.) / 7. + now * .11) * 1.9 * reach, th = acos(1. - b * .42), ph = c * 6.283; return vec3(sin(th) * cos(ph) * r, .15 + sin(th) * sin(ph) * r, .1 + cos(th) * r); }
        if (mode == 4) { if (a < .5) { float l = fract(b + now * .16); return vec3(mix(-.86, .8, l), -.22 + .02 * sin(l * 40.), (c - .5) * .10 + .03); } float r = fract(floor(b * 8.) / 8. + now * .14), w = (c * 2. - 1.) * .42, h = (fract(sd * 9177.) - .5) * .42; if (fract(sd * 311.) < .5) { w = floor(w * 9.52 + .5) / 9.52; } else { h = floor(h * 7.14 + .5) / 7.14; } return vec3(-.92 - r * .9 * reach, .22 - r * .30 + h * (.1 + r * 1.5), w * (.2 + r * 1.7)); }
        if (mode == 5) { float l = fract(floor(a * 6.) / 6. + now * .32), ph = c * 6.283, r = .12 + l * 1.15 * reach + (fract(sd * 9177.) - .5) * .055; return vec3(cos(ph) * r, -.05 + sin(ph) * r, .36 + l * .55 + .05 * sin(now * 12. - l * 14.)); }
        float l = fract(b + now * .1), ph = c * 6.283 + l * 7.; return vec3(cos(ph) * (.2 + l * .95), -.95 + l * 2.1, sin(ph) * (.2 + l * .95)); }
      float age(float a, float b) { return mode == 1 ? fract(floor(a * 6.) / 6. + now * .13) : mode == 2 ? fract(b + now * .55) : mode == 3 ? fract(floor(a * 7.) / 7. + now * .11) : mode == 4 ? (a < .5 ? .2 : fract(floor(b * 8.) / 8. + now * .14)) : mode == 5 ? fract(floor(a * 6.) / 6. + now * .32) : fract(b + now * .1); }
      void move(inout vec3 p, float f, float sd) {
        float a = fract(sd * 71.3), b = fract(sd * 613.7), c = fract(sd * 3571.1);
        if (mode > 0) {
          vec3 pool = here + vec3((a * 2. - 1.) * 3.6 * wide - wide * .5, -1.5 + .10 * sin(a * 17. + now * .8) + .06 * sin(b * 31. - now * .6) + (b - .5) * .10, (c - .5) * 2.4 + .3);
          vec3 e = sd > .36 ? (mD * vec4(work(a, b, c, sd), 1.)).xyz : p + .012 * still * drift(p * 6., sd * 9.);
          float k = smoothstep(0., 1., clamp(on * 1.8 - (a * .35 + sd * .45), 0., 1.)); p = mix(pool, e, k) + sin(k * 3.1416) * vec3(0., .35 * sin(a * 40.), .5 * cos(b * 30.)); }
        if (trip > 0.) { float l = fract(b + now * .42), g = a * 6.283 + l * 2.2 + now * .3, r = .42 + 1.9 * pow(c, .8); vec3 q = vec3(eye.x + cos(g) * r * 1.2, eye.y + sin(g) * r, eye.z + .8 - l * 13.); float k = smoothstep(0., 1., clamp(trip * 1.7 - fract(sd * 37.) * .7, 0., 1.)); p = mix(p, q, k); } }`,
    look: `void look(vec3 p, float f, float sd, inout vec3 c, inout float al, inout float z) {
        float a = fract(sd * 71.3), b = fract(sd * 613.7), run = step(.36, sd); vec3 q = p - mix(here, vec3(eye.xy, here.z), trip); c = hue(.5 + q.x * .36 - q.y * .25 + (sd - .5) * .16); al = .5 + .42 * sd;
        if (mode > 0) { float l = age(a, b); al *= mix(1., mix(1., smoothstep(0., .08, l) * (1. - l * l), run), on * (1. - trip)); if (run < .5) { al *= .85; z *= .8; } }
        float d = eye.z - p.z; al *= smoothstep(.25, 1.1, d) * mix(1., smoothstep(13., 7., d), trip); }` });
  swarm.obj.renderOrder = 6; F.scene.add(swarm.obj);

  // What lies ahead, seen from far off: a cloud for each of the next stops.
  const ahead = [0, 1, 2].map(() => { const c = F.cloud(NF, { uniforms: { push: { value: 0 }, loose: { value: 0.05 }, mid: { value: V() }, there: { value: 1 } }, move: 'uniform vec3 mid; uniform float there; void move(inout vec3 p, float f, float sd) {}', look: 'void look(vec3 p, float f, float sd, inout vec3 c, inout float al, inout float z) { c = hue(.5 + (p.x - mid.x) * .4 - (p.y - mid.y) * .27 + (sd - .5) * .16); al *= there * smoothstep(.2, 1., eye.z - p.z); }' }); c.U.t.value = 1; c.slot = -1; c.obj.visible = false; F.scene.add(c.obj); return c; });

  // Dust, everywhere and standing still in the world: it gives the page its depth. It shifts a little with the mouse, the near specks more than the far ones, and you fly through it. Paler behind the words.
  const BOX = [30, 20, 26], ND = Math.round(N * 0.3), dust = F.cloud(ND, { uniforms: { push: { value: 0 }, loose: { value: 0 }, dots: { value: 1.5 }, sway: { value: new THREE.Vector2() }, words: { value: 0 } },
    move: `uniform vec2 sway; uniform float words; void move(inout vec3 p, float f, float sd) { vec3 L = vec3(${BOX.map((v) => v.toFixed(1))}); p += .10 * still * drift(p * .7, sd * 9.); p.xy = eye.xy - sway * vec2(.16, -.12) + mod(p.xy - eye.xy + L.xy * .5, L.xy) - L.xy * .5; p.z = eye.z - mod(eye.z - p.z, L.z); float d = eye.z - p.z; p.xy += vec2(-sway.x, sway.y) * .9 / (1. + d * .35); }`,
    look: `void look(vec3 p, float f, float sd, inout vec3 c, inout float al, inout float z) { float d = eye.z - p.z; vec4 q = projectionMatrix * viewMatrix * vec4(p, 1.); vec2 s = q.xy / max(q.w, .01); c = hue(fract(sd * 7.)); al = .7 * smoothstep(26., 15., d) * smoothstep(1.2, 3.6, d); z *= smoothstep(0., 5., d); al *= 1. - .72 * words * (asp < 1. ? smoothstep(.0, -.2, s.y) : smoothstep(-.18, -.36, s.x)); }` });
  { const d = F.shape(ND, () => BOX.map((v) => Math.random() * v)); dust.to(d, d); dust.obj.renderOrder = 4; F.scene.add(dust.obj); } let words = 0;

  /* ---------- what stands where ---------- */
  const D = {}, near = {}, far = {}, load = {}, get = (k) => (load[k] ||= (async () => { if (DEVICE[k]) { const d = await F.device(k); d.obj.visible = false; F.scene.add(d.obj); near[k] = d.sample(N, 0.85); far[k] = d.sample(NF, 0.6); D[k] = d; if (k === 'drone') d.parts.filter((p) => /^prop_(f|r)[lr]$/.test(p.name)).forEach((p, i) => swarm.U.hubs.value[i].set(p.mid.x, p.mid.y, p.mid.z, /fl|rr/.test(p.name) ? 1 : -1)); } else { near[k] = F.form(N, k); far[k] = F.form(NF, k); } })());
  // How far right of the middle a stop's picture stands, and how large: beside the text, whatever the window. (The company's sections have wider text.)
  const size = (i) => (i > 5 && !tall() && F.cam.aspect < 1.5 ? 0.68 : 1), aside = (i) => (tall() ? 0 : i > 5 ? 1.68 * F.cam.aspect - 1.12 * size(i) - 0.14 : Math.min(1.12, 0.35 + F.cam.aspect * 0.42));
  const at = (i) => { const z = -(i <= 1 ? 0 : i - 1) * GAP, w = aside(i); return V(w + (i > 1 && !tall() ? [0, .1, -.1][i % 3] : 0), (tall() ? (i > 5 ? 1.5 : 1.15) : 0) + (i > 1 ? Math.sin(i * 2.1) * 0.5 : 0), z); };
  const R0 = { jet: 0, car: .45 }, put = (i, extra = {}, into) => { const p = at(i), k = stops[i]; if (extra.to) p.lerp(extra.to, extra.by); return F.place(k, { x: p.x, y: p.y + (extra.y || 0), z: p.z, s: (1 + (extra.by || 0) * (k === 'radio' ? -0.12 : tall() ? 0.05 : 0.25)) * (DEVICE[k] ? (k === 'mark' ? 1 : 1.1) : 1.0) * (tall() ? (DEVICE[k] && k !== 'mark' ? 0.96 : 0.74) : size(i)), ry: (R0[k] || 0) + (extra.ry || 0), rx: extra.rx || 0, rz: extra.rz || 0 }, into); };
  const eye = (i) => { const p = at(i), t = tall(); if (i === 0) return V(0, p.y - (t ? 1.15 : 0), p.z + (t ? 8.8 : 5.7)); if (i === 1) return V(p.x - (t ? 0 : 0.72), p.y - (t ? 1.15 : 0.36), p.z + (t ? 7.4 : 4.35)); return V(p.x - aside(i), p.y - (t ? (i > 5 ? 1.5 : 1.15) : 0), p.z + (t ? 8.4 : 4.9)); };
  // Where the radar's rings start: at the very tip of the jet's nose, or, when the jet comes apart, at the antenna that was behind it. (Both move with their part, as `seat` in js/engine.js moves it.)
  const TIP = V(0.981, -0.19, 0), bare = V(), noseAt = (apart, into) => { const part = (name) => D.jet.parts.find((q) => q.name === name), moved = (r, from, to) => { const w = 1 - r.ord; return to.copy(from).addScaledVector(V(...r.off), ease((apart - 0.45 * w) / 0.55)); }, r = part('radar'); return moved(part('radome'), TIP, into).lerp(moved(r, r.mid, bare), ease((apart - 0.25) / 0.5)); };
  // While you stand at one stop, the next one waits behind it: faint, whole, and up in the clear space above the device you are looking at. As you take off it moves to where it really stands.
  const FAINT = 0.62, waits = (j) => { const e = eye(j - 1), a = at(j - 1), z = at(j).z, h = e.z - z, k = h / (e.z - a.z), t = tall(); return V(e.x + (a.x - e.x) * k + h * (t ? 0.05 : stops[j - 1] === 'radio' ? -0.24 : 0.10), e.y + h * (t ? 0.238 : 0.20), z); };
  let way = []; const plan = () => { const E = secs.map((_, i) => eye(i)); way = E.map((e, i) => { const b = E[i + 1]; if (!b) return null; if (i === 0) return new THREE.LineCurve3(e, b); const p = at(i); return new THREE.CatmullRomCurve3([e, V(mix(e.x, p.x, .7), mix(e.y, p.y, .7), mix(e.z, p.z, .55)), V(p.x, p.y, p.z), V(mix(p.x, b.x, .5), mix(p.y, b.y, .45), mix(p.z, b.z, .5)), b], false, 'centripetal'); }); way.end = E[n - 1]; }; F.size(plan);

  /* ---------- what can be pressed ---------- */
  let cur = -1, on = 0, live = 0, woken = 0, open = 0, wide = false, fromForm = '', toForm = '', tm = 1;
  const label = (s) => { const a = $('.apart', s); if (a) { a.setAttribute('aria-pressed', wide); a.textContent = wide ? 'Put it together' : 'Take it apart'; } };
  document.addEventListener('click', (e) => { if (!e.target.closest) return; if (e.target.closest('.apart')) { wide = !wide; label(secs[cur]); }
    const v = e.target.closest('.svc'); if (v && e.target.closest('button')) { $$('.svc').forEach((x) => { x.classList.toggle('on', x === v); $('button', x).setAttribute('aria-expanded', x === v); }); const s = v.closest('section'), i = secs.indexOf(s), was = stops[i]; stops[i] = v.dataset.form; get(stops[i]).then(() => { if (cur === i) { fromForm = was; toForm = stops[i]; tm = 0; } }); } });
  // Tabbing into a section goes there, so that the keyboard flies too.
  document.addEventListener('focusin', (e) => { const s = e.target.closest && e.target.closest('main > section'); if (s && secs.indexOf(s) !== cur && e.target.matches(':focus-visible')) s.scrollIntoView({ behavior: 'instant' }); });

  /* ---------- once a frame ---------- */
  try { await get(stops[0]); } catch (e) { flat(e); return; }
  (async () => { const i = Math.max(0, secs.findIndex((s) => s.id === Q.get('at'))); for (const k of [...stops.slice(i, i + 3), ...stops, 'pulse', 'prompt']) await get(k); })().catch(() => {});
  const arrive = (i) => { if (cur >= 0) { wide = false; label(secs[cur]); } cur = i; secs.forEach((s) => s.classList.remove('in')); dots.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); label(secs[i]); };
  // One turn of the wheel, one stop. A notch of a mouse wheel is one event; a flick
  // on a trackpad is a second or more of them, rising quickly and dying away. Each is
  // one gesture and moves one stop; pushing on moves another, but no sooner than LOCK
  // after the last. A section taller than the window scrolls as usual up to its edge.
  // (On touch screens the sections snap by themselves: css/site.css.)
  const LOCK = 700, steps = matchMedia('(hover: hover) and (min-width: 901px)').matches; if (steps) root.classList.add('stepping');
  let glide = null, pushed = 0, lastWheel = -1e9, lastStep = -1e9, lastPush = 0, falling = 0, fresh = true, native = false, pending = 0, moved = 0, busy = false;
  const top = (i) => secs[i].getBoundingClientRect().top + scrollY, room = (i) => Math.max(0, secs[i].offsetHeight - innerHeight);
  const slide = (y, i) => { if (still) { scrollTo({ top: y, behavior: 'instant' }); return; } glide = { from: scrollY, to: y, i, t0: performance.now(), ms: 520 }; };
  const here = () => (glide ? glide.i : target());
  const can = (dir) => { const i = here(); if (glide) return dir > 0 ? i < n - 1 : i > 0; const y = scrollY - top(i); return dir > 0 ? i < n - 1 && y >= room(i) - 2 : i > 0 && y <= 2; };
  const step = (dir) => { const i = cl(here() + dir, 0, n - 1); slide(top(i) + (dir < 0 ? room(i) : 0), i); };
  const take = (dir, now) => { pushed = 0; fresh = false; pending = 0; lastStep = now; step(dir); };
  if (steps) {
    addEventListener('wheel', (e) => {
      const now = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1), dir = Math.sign(d), size = Math.abs(d), pause = now - lastWheel; lastWheel = now; moved = now;
      if (!dir || e.ctrlKey || Math.abs(e.deltaX) > size || e.target.closest('textarea:focus') || !can(dir)) { native = true; pending = 0; return; }
      e.preventDefault();
      if (pause > 200 || (falling >= 3 && size > lastPush * 1.3 + 2)) { pushed = 0; fresh = true; } else if (native) { lastStep = now; fresh = false; }   // (the gesture that scrolled to the edge ends there)
      native = false; falling = size < lastPush - 0.5 ? falling + 1 : size > lastPush + 0.5 ? 0 : falling; const counts = fresh || size >= lastPush - 0.5; lastPush = size;
      const locked = now - lastStep < LOCK; if (locked && !fresh) { pushed = 0; return; } if (counts) pushed += d; if (Math.abs(pushed) < (fresh ? 40 : 400)) return;
      if (locked) pending = dir; else take(dir, now);
    }, { passive: false });
    addEventListener('keydown', (e) => { const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key]; moved = performance.now(); if (!dir || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea') || (e.key === ' ' && e.target.closest('button, a'))) return; if (can(dir)) { e.preventDefault(); if (!e.repeat) step(dir); } });
    addEventListener('pointerdown', () => { busy = true; }); ['pointerup', 'pointercancel', 'blur'].forEach((k) => addEventListener(k, () => { busy = false; moved = performance.now(); })); addEventListener('scroll', () => { if (!glide) moved = performance.now(); }, { passive: true });
  }
  const walk = (now) => {                                                  // once a frame: carry on a slide, or line up with a stop after the scrollbar was let go between two
    if (glide) { const x = cl((now - glide.t0) / glide.ms); scrollTo({ top: mix(glide.from, glide.to, ease(x)), behavior: 'instant' }); if (x >= 1) glide = null; return; }
    if (pending && now - lastStep >= LOCK) { const d = pending; pending = 0; if (can(d)) take(d, now); }
    if (busy || now - moved < 180) return; const i = target(), y = scrollY - top(i); if (y < -2) slide(top(i), i); else if (y > room(i) + 2) slide(top(i) + room(i), i);
  };
  const target = () => { if (glide) return glide.i; const y = innerHeight * (tall() ? 0.55 : 0.5); let i = secs.findIndex((s) => s.getBoundingClientRect().bottom > y); return i < 0 ? n - 1 : i; };
  let T = target(), sx = 0, sy = 0, rev = 0, shown = -1, slow = 0, level = 1, frames = 0, lowered = 0; const p = V(), l = V(), M = secs.map(() => new THREE.Matrix4()), apart = secs.map(() => 0); arrive(Math.round(T)); root.classList.add('ready');

  F.loop((time, dt) => {
    // Keep it smooth: a machine that cannot keep up gets a softer picture, never a slower one.
    if (++frames > 40 && level > 0.45) { slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45) { level *= 0.75; F.sharp(level); slow = 0; frames = 0; } }

    if (steps) walk(performance.now());
    const goal = target(), gap = goal - T; if (goal !== cur) arrive(goal);
    if (Q.has('t')) T = +Q.get('t'); else if (still || Math.abs(gap) < 1e-4) T = goal; else T += Math.sign(gap) * Math.min(Math.abs(gap), dt * SPEED * Math.max(1, Math.abs(gap) * 1.6));
    secs[cur].classList.toggle('in', Math.abs(goal - T) < 0.14);             // the words clear the way while you fly, and are there as you land
    const i = Math.min(n - 2, Math.floor(T)), u = T - i, e = ease(u), flying = u > 0.001 && u < 0.999, stop = Math.round(T), there = !flying && stop === cur;
    sx += (F.mouse.nx - sx) * 0.045; sy += (F.mouse.ny - sy) * 0.045; if (tall()) sx = sy = 0;

    // ---- the camera
    way[i].getPoint(e, p); F.cam.position.set(p.x + sx * 0.16, p.y - sy * 0.12, p.z); way[i].getPoint(Math.min(1, e + 0.06), l); const turn = flying && i > 0 ? Math.sin(Math.PI * u) * 0.35 : 0; F.cam.lookAt(p.x + (l.x - p.x) * turn * 2 + sx * 0.05, p.y + (l.y - p.y) * turn * 2, p.z - 5); F.cam.rotateZ(flying && i > 0 ? Math.sin(Math.PI * 2 * u) * (i % 2 ? 0.05 : -0.05) : 0);

    // In a section longer than the screen the picture scrolls away with the text.
    const off = there && tall() ? Math.min(0, Math.round(secs[cur].getBoundingClientRect().top)) : 0; if (off !== lowered) { lowered = off; F.r.domElement.style.transform = off ? `translateY(${off}px)` : ''; }

    // ---- the software arriving, and the device coming to life with it
    const k = stops[stop], dev = DEVICE[k], ready = !!near[k];
    const trip = still || i === 0 ? 0 : ease(u / 0.34) * (1 - ease((u - 0.60) / 0.36)); swarm.U.trip.value = trip;
    if (shown !== stop && ready) {                                         // half-way between two stops the next one takes over, while the swarm is a stream around you
      if (stop > 1 || shown > 1) { woken = 0; if (trip < 0.5) on = 0; }    // (the first two stops share the jet; a device that was still loading as you landed gets its swarm from the pool)
      shown = stop; fromForm = toForm = k; tm = 1;
    }
    if (ready) { on = still ? 1 : Math.min(1, on + dt * RISE); woken = still ? 1 : Math.min(1, woken + dt * WAKE); }
    live = ease(woken) * ease(on); rev += dt * live; const spin = rev * 24, beat = Math.max(0, Math.sin(time * 12)) * live;
    open += ((wide ? 1 : 0) - open) * (still ? 1 : 1 - Math.exp(-dt * 3.2)); if (Q.has('apart')) open = 1;

    // ---- the devices: this one, and the ones ahead
    for (const q in D) D[q].obj.visible = false; ahead.forEach((c) => { c.obj.visible = false; });
    const close = i === 0 ? e : 1, TURN = -0.52; const first = i === 0 ? 1 : i;                                         // (the first two stops share the jet)
    for (let j = first; j <= Math.min(n - 1, first + 2); j++) {
      const wait = j <= first || still && flying ? 0 : j === first + 1 ? (i === 0 ? 1 : 1 - ease(u / 0.5)) : 1; const q = stops[j], c = ahead[j % 3], drawn = D[q], here = j === stop || (j === 1 && stop === 0), wob = still ? 0 : Math.sin(time / 5 + j) * 0.09, lift = q === 'drone' && here ? live * 0.3 + (still ? 0 : Math.sin(time * 1.7) * 0.04 * live) : 0; if (!far[q]) continue;
      put(j, { ry: wob + (j === 1 ? TURN * close : 0) + (here ? sx * 0.22 : 0), rx: (here ? sy * 0.08 : 0) - (j === 1 ? 0.24 * close : 0), y: lift, rz: q === 'drone' && here ? Math.sin(time * 1.1) * 0.035 * live : 0, ...(wait ? { to: waits(j), by: wait } : {}) }, M[j]);
      const d = F.cam.position.z - at(j).z, left = j === i && i > 0 ? cl(u / 0.36) : 0, come = ease((d - 5.4) / 3.6) * (tall() ? 0.4 : 0.9), nose = q === 'jet' ? (i === 0 ? e : 1 - cl(u * 3)) * 0.15 * (0.35 + 0.65 * live) : 0; apart[j] = Math.max(ease(left) * 1.55, j === i ? 0 : (tall() ? 0 : come * (1 - wait)), here ? Math.max(open * 0.95, nose) : 0);
      if (drawn) { drawn.obj.visible = d > -2.2; drawn.U.M.value.copy(M[j]); drawn.U.apart.value = apart[j]; drawn.U.spin.value = here ? spin : 0; drawn.U.beat.value = here ? beat : 0; }
      if (d > 1 && !(here && !flying && drawn && !tall())) { if (c.slot !== j || c.a !== far[q]) { c.slot = j; c.to(far[q], far[q]); } c.obj.visible = true; c.U.mA.value.copy(M[j]); c.U.mB.value.copy(M[j]); c.U.apA.value = c.U.apB.value = apart[j]; c.U.inkA.value = c.U.inkB.value = drawn ? 1 : 0; c.U.mid.value.setFromMatrixPosition(M[j]); c.U.loose.value = mix(0.05, 0.006, wait); c.U.there.value = here && !flying ? +!!drawn : j === i ? (drawn ? 1 : 0) : j === first + 1 ? (i === 0 ? FAINT : mix(FAINT, 1, ease(u / 0.3)) * (drawn ? 1 : 1 - ease((u - 0.66) / 0.26))) : i === 0 ? 0 : ease((u - 0.6) / 0.4) * FAINT; }
    }

    // ---- the dust
    words += (+secs[cur].classList.contains('in') - words) * (still ? 1 : 1 - Math.exp(-dt * 4)); dust.U.words.value = words; dust.U.sway.value.set(sx, sy);

    // ---- the software
    if (!ready) return; const U = swarm.U, same = fromForm === toForm; tm = still ? 1 : Math.min(1, tm + dt / 1.1);
    if (dev) { swarm.to(near[k], near[k]); U.t.value = 1; } else { swarm.to(near[same ? k : fromForm], near[same ? k : toForm]); U.t.value = same ? 1 : tm; }
    if (stop === 0) M[0].copy(M[1]); else if (!dev) put(stop, { ry: (still ? 0 : Math.sin(time / 4) * 0.2) + sx * 0.4, rx: sy * 0.15 }, M[stop]);
    U.mA.value.copy(M[stop]); U.mB.value.copy(M[stop]); U.mD.value.copy(M[stop]); U.apA.value = U.apB.value = apart[stop <= 1 ? 1 : stop] || 0; U.inkA.value = U.inkB.value = dev ? 1 : 0; U.mode.value = dev || 0; if (k === 'jet') noseAt(U.apA.value, U.tip.value); U.on.value = ease(on); U.spin.value = spin; U.beat.value = beat; U.here.value.copy(at(stop)); if (tall()) U.here.value.y -= 0.35; U.wide.value = tall() ? 0.62 : 1; U.reach.value = tall() || F.cam.aspect < 1.5 || k === 'car' ? 0.62 : 1;   // (the car's camera looks towards the text)
    U.loose.value = dev ? 0.03 : 0.022;
  });
  if (Q.has('debug')) window.PEAK_AT = () => ({ T, cur, on, live, level, frames: window.PEAK_FRAMES.n });
})();
