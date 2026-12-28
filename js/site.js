/* The page: a flight from device to device. The words are in index.html, the look in css/site.css, the drawing in
 * js/engine.js. Each <section> is one stop; data-stop says what stands there (js/models/<name>.js, or a shape of points).
 *
 * Moving on: one gesture is one stop. Going further than the next stop, by scrolling on or from the menu, does not fly
 * past everything between: it dives into the stream of points and comes out at the last leg (see "the way there").
 *
 * The settings are at the end of this file: `mine` are the parts that can be pointed at, `view` where a device stands.
 * In the address: ?at=radio, ?t=2.4 (stop in mid-flight), ?apart, ?debug.
 */
(async (cfg) => {
  'use strict';
  const root = document.documentElement, $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const Q = new URLSearchParams(location.search), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = 0.72, DIVE = 2.4, LAND = 1.15, RISE = 0.75, WAKE = 1.1, FAINT = cfg.faint ?? 0.62;   // stops a second: to the next one, into the stream, out of it; then how fast a device comes to life

  /* ---------- the page ---------- */
  const secs = $$('main > section'), n = secs.length, stops = secs.map((s) => s.dataset.stop), tag = $('.tag'), form = $('form');
  $('.route').innerHTML = secs.map((s) => `<a href="#${s.id}"><i></i><span>${s.dataset.name}</span></a>`).join(''); const dots = $$('.route a'), navs = $$('.top nav a');
  $('#year').textContent = new Date().getFullYear();
  form.addEventListener('submit', (e) => { e.preventDefault(); const d = new FormData(form); location.href = `${$('#mail').href}?subject=${encodeURIComponent(`Enquiry from ${d.get('name')}`)}&body=${encodeURIComponent(`${d.get('message')}\n\n${d.get('name')} <${d.get('email')}>`)}`; });   // written in the visitor's own mail program
  const flat = (why) => { console.warn('[peak] The 3D stage could not start.', why || ''); root.classList.add('flat'); };
  if (Q.has('at')) document.getElementById(Q.get('at'))?.scrollIntoView({ behavior: 'instant' });

  /* ---------- the stage ---------- */
  const DEVICE = { jet: 1, drone: 2, radio: 3, car: 4, speaker: 5, mark: 6, board: 7 };
  let F; try { F = await INK({ canvas: $('#stage'), still, ...cfg.ink, uniforms: { eye: { value: null }, rim: { value: 7 }, live: { value: 0 }, scan: { value: -9 }, trip: { value: 0 }, list: { value: 0 }, ...(cfg.ink?.uniforms || {}) }, head: `uniform vec3 eye; uniform float rim, live, scan, trip, list; ${cfg.ink?.head || ''}`,
    field: cfg.ink?.field || 'float field(vec3 w, vec2 s, float o) { float d = eye.z - w.z; return smoothstep(rim + 1.4 + o * .7, rim + o * .6, d + wave(w * 2.) * .35) * smoothstep(.2, .75, d); }' }); } catch (e) { flat(e); return; }
  const { V, S, cl, ease, mix, THREE } = F, FOV = cfg.fov || 38, TAN = Math.tan(FOV * Math.PI / 360), tall = () => F.cam.aspect < 1; S.eye.value = F.cam.position; F.cam.fov = FOV; F.cam.updateProjectionMatrix();
  const SW = cfg.swarm || {}, N = SW.count || (SW.trail ? (tall() ? 5000 : 15000) : F.N), NF = 24000;
  // two more shapes, for the two lab projects without a model
  const R = Math.random; F.FORMS.skate = () => { const q = R(); if (q < .62) { const x = (R() * 2 - 1) * 1.15, w = .27 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, Math.abs(x) - .85) / .3, 2))), e = R() < .5; return [x, .06 + Math.pow(Math.max(0, Math.abs(x) - .75), 2) * .9 + (e ? 0 : -.03), e ? (R() < .5 ? -w : w) : (R() * 2 - 1) * w]; } const s = R() < .5 ? -1 : 1, z = R() < .5 ? -1 : 1; if (q < .92) { const a = R() * 6.283, r = R() < .6 ? .13 : .13 * Math.sqrt(R()); return [s * .72 + Math.cos(a) * r, -.19 + Math.sin(a) * r, z * (.17 + R() * .1)]; } return [s * .72 + (R() - .5) * .08, -.19 + R() * .2, (R() * 2 - 1) * .2]; };
  F.FORMS.map = () => { if (R() < .22) { const a = R() * 6.283, t = R(); return t < .7 ? [.18 + Math.cos(a) * .2, .72 + Math.sin(a) * .2, .1] : [.18 + Math.cos(a) * .2 * (1 - (t - .7) / .3) * .8, .62 - (t - .7) / .3 * .5, .1]; } const gx = Math.floor(R() * 6), gy = Math.floor(R() * 5), e = R() < .55, u = R(), v = R(), s = R() < .5; const x = e ? (s ? u : Math.round(u)) : u, y = e ? (s ? Math.round(v) : v) : v; return [(-1.1 + gx * .38 + x * .3) + (gy - 2) * .16, -.62 + (gy + y * .8) * .22, (gy + y) * -.25]; };

  const HELP = `uniform float on, wide, reach, pool; uniform int mode; uniform mat4 mD; uniform vec4 hubs[4]; uniform vec3 here, tip;`;
  const WORK = `vec3 work(float a, float b, float c, float sd) {
        if (mode == 1) { float r = fract(floor(a * 6.) / 6. + now * .13) * 1.7 * reach, q = (floor(b * 6.) + .5 + (fract(sd * 9177.) - .5) * .22) / 6., th = q * .74, ph = c * 6.283; return tip + r * (cos(th) * vec3(.9958, -.0921, 0.) + sin(th) * (cos(ph) * vec3(.0921, .9958, 0.) + sin(ph) * vec3(0., 0., 1.))); }
        if (mode == 2) { vec4 h = hubs[int(a * 3.999)]; float l = fract(b + now * .55), g = c * 6.283 + (now * 7. - l * 5.) * h.w, r = .30 * sqrt(fract(sd * 97.)) + l * .1; return vec3(h.x + cos(g) * r, h.y - l * 1.15, h.z + sin(g) * r); }
        if (mode == 3) { float r = fract(floor(a * 7.) / 7. + now * .11) * 1.9 * reach, th = acos(1. - b * .42), ph = c * 6.283; return vec3(sin(th) * cos(ph) * r, .15 + sin(th) * sin(ph) * r, .1 + cos(th) * r); }
        if (mode == 4) { if (a < .5) { float l = fract(b + now * .16); return vec3(mix(-.86, .8, l), -.22 + .02 * sin(l * 40.), (c - .5) * .10 + .03); } float r = fract(floor(b * 8.) / 8. + now * .14), w = (c * 2. - 1.) * .42, h = (fract(sd * 9177.) - .5) * .42; if (fract(sd * 311.) < .5) { w = floor(w * 9.52 + .5) / 9.52; } else { h = floor(h * 7.14 + .5) / 7.14; } return vec3(-.92 - r * .9 * reach, .22 - r * .30 + h * (.1 + r * 1.5), w * (.2 + r * 1.7)); }
        if (mode == 5) { float l = fract(floor(a * 6.) / 6. + now * .32), ph = c * 6.283, r = .12 + l * 1.15 * reach + (fract(sd * 9177.) - .5) * .055; return vec3(cos(ph) * r, -.05 + sin(ph) * r, .36 + l * .55 + .05 * sin(now * 12. - l * 14.)); }
        if (mode == 7) { float l = fract((floor(b * 6.) + .55 * fract(b * 6.) * fract(b * 6.)) / 6. + fract(floor(a * 13.) * .37 + step(.5, c) * .5) + now * .11), g = (floor(a * 13.) + .5) / 13. * 2. - 1., s = g > 0. ? l : 1. - l; float bend = smoothstep(.45, .55, s) * (fract(g * 7.7) - .5) * .3; return c < .5 ? vec3(mix(-.95, .95, s), .06 + .02 * c, g * .60 + bend) : vec3(g * .92 + bend, .06 + .02 * c, mix(-.64, .64, s)); }
        float l = fract(b + now * .1), ph = c * 6.283 + l * 7.; return vec3(cos(ph) * (.2 + l * .95), -.95 + l * 2.1, sin(ph) * (.2 + l * .95)); }`;
  const AGE = `float age(float a, float b) { return mode == 1 ? fract(floor(a * 6.) / 6. + now * .13) : mode == 2 ? fract(b + now * .55) : mode == 3 ? fract(floor(a * 7.) / 7. + now * .11) : mode == 4 ? (a < .5 ? .2 : fract(floor(b * 8.) / 8. + now * .14)) : mode == 5 ? fract(floor(a * 6.) / 6. + now * .32) : mode == 7 ? .25 : fract(b + now * .1); }`;
  const swarm = F.cloud(N, { trail: SW.trail, steps: SW.steps, dot: SW.dot, uniforms: { push: { value: 0.16 }, loose: { value: 0.02 }, rest: { value: 1 }, dots: { value: SW.size || 1 }, words: { value: 0 }, on: { value: 0 }, pool: { value: SW.pool === false ? 0 : 1 }, mode: { value: 1 }, mD: { value: new THREE.Matrix4() }, hubs: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, here: { value: V() }, tip: { value: V(1, 0, 0) }, wide: { value: 1 }, reach: { value: 1 } },
    move: `${HELP} ${SW.work || WORK} ${AGE}
      void move(inout vec3 p, float f, float sd) {
        float a = fract(sd * 71.3), b = fract(sd * 613.7), c = fract(sd * 3571.1);
        if (mode > 0) {
          vec3 low = here + vec3((a * 2. - 1.) * 3.6 * wide - wide * .5, -1.5 + .10 * sin(a * 17. + now * .8) + .06 * sin(b * 31. - now * .6) + (b - .5) * .10, (c - .5) * 2.4 + .3); vec3 from = mix(p, low, pool);
          vec3 e = sd > .36 ? (mD * vec4(work(a, b, c, sd), 1.)).xyz : p + .010 * still * drift(p * 6., sd * 9.);
          float k = smoothstep(0., 1., clamp(on * 1.8 - (a * .35 + sd * .45), 0., 1.)); p = mix(from, e, k) + sin(k * 3.1416) * vec3(0., .30 * sin(a * 40.), .42 * cos(b * 30.)) * (pool * .8 + .2); }
        if (trip > 0.) { ${SW.stream || 'float l = fract(b + now * .42), g = a * 6.283 + l * 2.2 + now * .3, r = .42 + 1.9 * pow(c, .8); vec3 q = vec3(eye.x + cos(g) * r * 1.2, eye.y + sin(g) * r, eye.z + .8 - l * 13.);'} float k = smoothstep(0., 1., clamp(trip * 1.7 - fract(sd * 37.) * .7, 0., 1.)); p = mix(p, q, k); }
        ${SW.move || ''} }`,
    look: `uniform float words; void look(vec3 p, float f, float sd, inout vec3 c, inout float al, inout float z) {
        float a = fract(sd * 71.3), b = fract(sd * 613.7), run = step(.36, sd); vec3 q = p - mix(here, vec3(eye.xy, here.z), trip); c = hue(.5 + q.x * .36 - q.y * .25 + (sd - .5) * .16); al = .5 + .42 * sd;
        if (mode > 0) { float l = age(a, b); al *= mix(1., mix(1., smoothstep(0., .08, l) * (1. - l * l), run), on * (1. - trip)); if (run < .5) { al *= mix(.85, ${(SW.rest ?? .3).toFixed(2)}, on * (1. - trip)); z *= .8; } if (mode == 7 && run > .5) z *= .62; }
        float s = smoothstep(.07, .0, abs(q.y - scan)); al = mix(al, 1., s); z *= 1. + s * .9; if (scan > -8.) al *= mix(.45, 1., s);
        float d = eye.z - p.z; al *= smoothstep(.25, 1.1, d) * mix(1., smoothstep(13., 7., d), trip) * alpha; ${SW.look || ''} { vec4 q4 = projectionMatrix * viewMatrix * vec4(p, 1.); vec2 s = q4.xy / max(q4.w, .01); al *= 1. - ${(SW.hush ?? .88).toFixed(2)} * words * (1. - trip) * ${cfg.quiet || '(asp < 1. ? smoothstep(.02, -.16, s.y) : smoothstep(-.18, -.34, s.x))'}; } }` });
  swarm.obj.renderOrder = 6; F.scene.add(swarm.obj);
  const ahead = [0, 1, 2].map(() => { const c = F.cloud(NF, { uniforms: { push: { value: 0 }, loose: { value: 0.05 }, mid: { value: V() }, span: { value: 1 }, there: { value: 1 }, dots: { value: cfg.aheadSize || 1 } }, move: 'uniform vec3 mid; uniform float there, span; void move(inout vec3 p, float f, float sd) {}', look: `void look(vec3 p, float f, float sd, inout vec3 c, inout float al, inout float z) { c = hue(.5 + (p.x - mid.x) * .4 / span - (p.y - mid.y) * .27 / span + (sd - .5) * .16); al *= there * smoothstep(.2, 1., eye.z - p.z); ${cfg.aheadLook || ''} }` }); c.U.t.value = 1; c.slot = -1; c.obj.visible = false; F.scene.add(c.obj); return c; });
  const BOX = [30, 20, 26], ND = Math.round(20000 * (cfg.dust ?? 1)), dust = ND ? F.cloud(ND, { uniforms: { push: { value: 0 }, loose: { value: 0 }, dots: { value: 1.5 }, sway: { value: new THREE.Vector2() }, words: { value: 0 } },
    move: `uniform vec2 sway; uniform float words; void move(inout vec3 p, float f, float sd) { vec3 L = vec3(${BOX.map((v) => v.toFixed(1))}); p += .10 * still * drift(p * .7, sd * 9.); p.xy = eye.xy - sway * vec2(.16, -.12) + mod(p.xy - eye.xy + L.xy * .5, L.xy) - L.xy * .5; p.z = eye.z - mod(eye.z - p.z, L.z); float d = eye.z - p.z; p.xy += vec2(-sway.x, sway.y) * .9 / (1. + d * .35); }`,
    look: `void look(vec3 p, float f, float sd, inout vec3 c, inout float al, inout float z) { float d = eye.z - p.z; vec4 q = projectionMatrix * viewMatrix * vec4(p, 1.); vec2 s = q.xy / max(q.w, .01); c = hue(fract(sd * 7.)); al = .7 * smoothstep(26., 15., d) * smoothstep(1.2, 3.6, d); z *= smoothstep(0., 5., d); al *= 1. - .72 * words * ${cfg.quiet || '(asp < 1. ? smoothstep(.0, -.2, s.y) : smoothstep(-.18, -.36, s.x))'}; ${cfg.dustLook || ''} }` }) : null;
  if (dust) { const d = F.shape(ND, () => BOX.map((v) => R() * v)); dust.to(d, d); dust.obj.renderOrder = 4; F.scene.add(dust.obj); }

  /* ---------- the devices ---------- */
  const D = {}, near = {}, far = {}, load = {}, get = (k) => (load[k] ||= (async () => { if (DEVICE[k]) { const d = await F.device(k); d.obj.visible = false; F.scene.add(d.obj); near[k] = d.sample(N, 0.85); far[k] = d.sample(NF, 0.8); D[k] = d; if (k === 'drone') d.parts.filter((p) => /^prop_(f|r)[lr]$/.test(p.name)).forEach((p, i) => swarm.U.hubs.value[i].set(p.mid.x, p.mid.y, p.mid.z, /fl|rr/.test(p.name) ? 1 : -1)); } else { near[k] = F.form(N, k); far[k] = F.form(NF, k); } })());
  const VIEW = (i, id) => { const t = tall(), a = F.cam.aspect, w = { x: t ? 0 : i > 5 ? .46 : .40, y: t ? .42 : 0, size: t ? .40 : .62, rx: 0, ry: 0, ...(cfg.view ? cfg.view(i, id, t, a) : {}) }; w.wait = { x: t ? .3 : .52, y: .62, size: .17, ...(w.wait || {}) }; if (t) w.size = Math.min(w.size, a * .92); return w; };
  let W = [], pos = [], eyes = [], way = []; const plan = () => {
    W = secs.map((_, i) => VIEW(i, stops[i])); let z = 0; pos = W.map((w, i) => { const dist = 1 / (w.size * TAN); if (i > 1) z -= dist + 3.6; return V(i > 1 ? Math.sin(i * 1.7) * 1.3 : 0, i > 1 ? Math.sin(i * 2.1) * 0.6 : 0, z); });
    eyes = W.map((w, i) => { const d = 1 / (w.size * TAN), h = d * TAN; return V(pos[i].x - w.x * h * F.cam.aspect, pos[i].y - w.y * h, pos[i].z + d); });
    way = eyes.map((e, i) => { const b = eyes[i + 1], p = pos[i]; if (!b) return null; if (!i) return new THREE.LineCurve3(e, b); return new THREE.CatmullRomCurve3([e, V(mix(e.x, p.x, .7), mix(e.y, p.y, .7), mix(e.z, p.z, .55)), p.clone(), V(mix(p.x, b.x, .5), mix(p.y, b.y, .45), mix(p.z, b.z, .5)), b], false, 'centripetal'); }); }; F.size(plan);
  const spot = (j) => { const e = eyes[j - 1], q = W[j - 1].wait, h = (e.z - pos[j].z) * TAN; return { p: V(e.x + q.x * h * F.cam.aspect, e.y + q.y * h, pos[j].z), s: q.size * h }; };   // where the next one waits
  const TIP = V(0.981, -0.19, 0), bare = V(), noseAt = (apart, into) => { const moved = (r, from, to) => { const w = 1 - r.ord; return to.copy(from).addScaledVector(r.off, ease((apart - 0.45 * w) / 0.55)); }, r = D.jet.info.radar; return moved(D.jet.info.radome, TIP, into).lerp(moved(r, r.mid, bare), ease((apart - 0.25) / 0.5)); };

  /* ---------- what can be pressed, pointed at and dragged ---------- */
  let cur = -1, on = 0, live = 0, woken = 0, open = 0, wide = false, phase = -1, phaseAt = 0, chosen = false; const turn = secs.map((_, i) => ({ from: stops[i], to: stops[i], tm: 1 })), soft = { ink: 1, apart: 0, scan: 0, run: 1 };
  const label = (s) => { const a = $('.apart', s); s.classList.toggle('open', wide); if (a) { a.setAttribute('aria-pressed', wide); a.textContent = wide ? 'Put it together' : 'Take it apart'; } };
  const setWide = (v) => { wide = v; label(secs[cur]); };
  const choose = (el) => { const s = el.closest('section'), i = secs.indexOf(s); $$('.choice > li', s).forEach((x) => { x.classList.toggle('on', x === el); $('button', x).setAttribute('aria-expanded', x === el); }); if (el.dataset.phase !== undefined) { phase = +el.dataset.phase; phaseAt = 0; } const k = el.dataset.form; if (k && k !== turn[i].to) get(k).then(() => { if (!el.classList.contains('on')) return; const t = turn[i]; Object.assign(t, { from: t.to, to: k, tm: still || cur !== i ? 1 : 0 }); stops[i] = k; }); cfg.chose?.(el, api); };
  document.addEventListener('click', (e) => { if (!e.target.closest) return; if (e.target.closest('.apart')) setWide(!wide); const c = e.target.closest('.choice > li'); if (c && e.target.closest('button')) { chosen = true; choose(c); } });
  document.addEventListener('focusin', (e) => { const s = e.target.closest && e.target.closest('main > section'); if (s && secs.indexOf(s) !== cur && e.target.matches(':focus-visible')) s.scrollIntoView({ behavior: 'instant' }); });
  const held = { part: null, id: 0, k: 0 }, drag = { on: false, x: 0, y: 0, vx: 0, vy: 0, rx: 0, ry: 0, t: -9 }; let overUi = true, asked = 0;
  // the parts I have worked on: a marker each, at the device's own stop. Nothing else on a device answers to the pointer.
  const MINE = cfg.mine, own = {}; let near2 = null, tapped = null, under = null;
  { secs.forEach((s, i) => { const m = s.classList.contains('device') && MINE[stops[i]]; if (!m) return; own[i] = Object.entries(m).map(([k, [name, text, dx, dy]]) => { const b = document.createElement('button'), wire = document.createElement('s'); b.type = 'button'; b.className = 'spot'; b.innerHTML = '<i></i>'; b.hidden = wire.hidden = true; b.setAttribute('aria-label', `${name}. ${text}`);
      b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') near2 = k; }); b.addEventListener('pointerleave', () => { if (near2 === k) near2 = null; }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) near2 = k; }); b.addEventListener('blur', () => { if (near2 === k) near2 = null; }); b.addEventListener('click', () => { tapped = tapped === k ? null : k; }); $('.spots').append(wire, b); return { k, name, text, dx, dy, b, wire }; }); });
    addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.spot')) tapped = null; }); }
  const centre = (q, stop) => { const w = 1 - q.ord, x = ease((apart[Math.max(1, stop)] - .45 * w) / .55); return V().copy(q.mid).addScaledVector(q.off, x).applyMatrix4(M[Math.max(1, stop)]); };
  addEventListener('pointermove', (e) => { overUi = !!(e.target.closest && e.target.closest('a, button, input, textarea, label, .choice, [data-ui]')); if (drag.on) { drag.vy = (e.clientX - drag.x) * 0.006; drag.vx = (e.clientY - drag.y) * 0.004; drag.ry += drag.vy; drag.rx = cl(drag.rx + (e.pointerType === 'touch' ? 0 : drag.vx), -0.7, 0.7); drag.x = e.clientX; drag.y = e.clientY; } }, { passive: true });
  addEventListener('pointerdown', (e) => { if (e.button || (e.target.closest && e.target.closest('a, button, input, textarea, label, .choice, [data-ui]')) || getSelection()?.type === 'Range') return; if (e.target.closest?.('p, h1, h2, h3, li, footer')) return; drag.on = true; drag.x = e.clientX; drag.y = e.clientY; root.classList.add('dragging'); });
  ['pointerup', 'pointercancel', 'blur'].forEach((k) => addEventListener(k, () => { drag.on = false; drag.t = performance.now() / 1000; root.classList.remove('dragging'); }));

  try { await get(stops[0]); } catch (e) { flat(e); return; }
  (async () => { const i = Math.max(0, secs.findIndex((s) => s.id === Q.get('at'))); for (const k of [...stops.slice(i, i + 3), ...stops, 'pulse', 'prompt', 'net', 'skate', 'map']) await get(k); })().catch((e) => console.warn(e));
  const arrive = (i) => { if (cur >= 0) { wide = false; label(secs[cur]); } cur = i; root.dataset.at = secs[i].id; secs.forEach((s) => s.classList.remove('in')); dots.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); navs.forEach((a) => (a.hash === `#${secs[i].id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); chosen = false; if (secs[i].id === 'process') { phaseAt = 0; const f = $('.choice > li', secs[i]); f && choose(f); } else phase = -1; api.cur = i; cfg.arrive?.(i, api); };

  /* ---------- one gesture, one stop ---------- */
  const LOCK = 300, SOON = 160, steps = matchMedia('(hover: hover) and (min-width: 901px)').matches; if (steps) root.classList.add('stepping');
  let glide = null, pushed = 0, lastWheel = -1e9, lastStep = -1e9, lastPush = 0, falling = 0, fresh = true, native = false, pending = 0, moved = 0, busy = false;
  const top = (i) => secs[i].getBoundingClientRect().top + scrollY, room = (i) => Math.max(0, secs[i].offsetHeight - innerHeight);
  const slide = (y, i) => { if (still) { scrollTo({ top: y, behavior: 'instant' }); return; } glide = { from: scrollY, to: y, i, t0: performance.now(), ms: 340 }; };
  const target = () => { if (glide) return glide.i; const y = innerHeight * (tall() ? 0.55 : 0.5); let i = secs.findIndex((s) => s.getBoundingClientRect().bottom > y); return i < 0 ? n - 1 : i; }, hereAt = () => (glide ? glide.i : target());
  const can = (dir) => { const i = hereAt(); if (glide) return dir > 0 ? i < n - 1 : i > 0; const y = scrollY - top(i); return dir > 0 ? i < n - 1 && y >= room(i) - 2 : i > 0 && y <= 2; };
  const go = (i) => slide(top(i), i), step = (dir) => { const i = cl(hereAt() + dir, 0, n - 1); slide(top(i) + (dir < 0 ? room(i) : 0), i); }, take = (dir, now) => { pushed = 0; fresh = false; pending = 0; lastStep = now; step(dir); };
  if (steps) {
    addEventListener('wheel', (e) => {
      const now = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1), dir = Math.sign(d), size = Math.abs(d), pause = now - lastWheel; lastWheel = now; moved = now;
      if (!dir || e.ctrlKey || Math.abs(e.deltaX) > size || e.target.closest('textarea:focus') || !can(dir)) { native = true; pending = 0; return; }
      e.preventDefault(); if (pause > 200 || (falling >= 3 && size > lastPush * 1.3 + 2)) { pushed = 0; fresh = true; } else if (native) { lastStep = now; fresh = false; }
      native = false; falling = size < lastPush - 0.5 ? falling + 1 : size > lastPush + 0.5 ? 0 : falling; const counts = fresh || size >= lastPush - 0.5; lastPush = size;
      const locked = now - lastStep < (fresh ? SOON : LOCK); if (locked && !fresh) { pushed = 0; return; } if (counts) pushed += d; if (Math.abs(pushed) < (fresh ? 40 : 300)) return; if (locked) pending = dir; else take(dir, now);
    }, { passive: false });
    addEventListener('keydown', (e) => { const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key]; moved = performance.now(); if (!dir || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea') || (e.key === ' ' && e.target.closest('button, a'))) return; if (can(dir)) { e.preventDefault(); if (!e.repeat || moved - lastStep > 220) { lastStep = moved; step(dir); } } });
    addEventListener('pointerdown', () => { busy = true; }); ['pointerup', 'pointercancel', 'blur'].forEach((k) => addEventListener(k, () => { busy = false; moved = performance.now(); })); addEventListener('scroll', () => { if (!glide) moved = performance.now(); }, { passive: true });
  }
  const walk = (now) => {
    if (glide) { const x = cl((now - glide.t0) / glide.ms); scrollTo({ top: mix(glide.from, glide.to, ease(x)), behavior: 'instant' }); if (x >= 1) glide = null; return; }
    if (pending && now - lastStep >= SOON) { const d = pending; pending = 0; if (can(d)) take(d, now); }
    if (busy || now - moved < 180) return; const i = target(), y = scrollY - top(i); if (y < -2) slide(top(i), i); else if (y > room(i) + 2) slide(top(i) + room(i), i);
  };

  /* ---------- once a frame ---------- */
  let T = target(), sx = 0, sy = 0, lx = 0, ly = 0, rev = 0, shown = -1, slow = 0, level = 1, frames = 0, lowered = 0, words = 0, hurry = false, haste = 0; const p = V(), l = V(), tmp = V(), M = secs.map(() => new THREE.Matrix4()), apart = secs.map(() => 0);
  const project = (v) => { tmp.copy(v).project(F.cam); return { x: (tmp.x * .5 + .5) * innerWidth, y: (-tmp.y * .5 + .5) * innerHeight, z: tmp.z }; };
  const api = { F, S, secs, stops, D, M, swarm, dust, ahead, root, $, $$, project, go, step, setWide, drag, held, still, tall, n, get W() { return W; }, get pos() { return pos; }, get eyes() { return eyes; }, get apartNow() { return apart; } };
  arrive(Math.round(T)); await cfg.setup?.(api); root.classList.add('ready');
  F.loop((time, dt) => {
    if (++frames > 40 && level > 0.45) { slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45) { level *= 0.75; F.sharp(level); F.gentle(level < 0.6); slow = 0; frames = 0; } }
    if (steps) walk(performance.now());
    const goal = target(), gap = goal - T; if (goal !== cur) arrive(goal);
    if (Q.has('t')) T = +Q.get('t'); else if (still || Math.abs(gap) < 1e-4) { T = goal; hurry = false; } else {
      // the way there: the next stop is flown to; anything further is a dive into the stream, and out of it on the last leg
      const dir = Math.sign(gap), far = Math.abs(gap) > 1.02, from = dir > 0 ? Math.floor(T) : Math.ceil(T), f = Math.abs(T - from); if (far) hurry = true;
      let go = dt * (far ? DIVE : hurry ? LAND : SPEED); if (far && f < .5) go = Math.min(go, .5 - f); T += dir * Math.min(Math.abs(gap), go); if (far && f + go >= .499 && f < .6) T = goal - dir * .5;
    }
    secs[cur].classList.toggle('in', Math.abs(goal - T) < 0.26);
    haste += ((hurry ? 1 : 0) - haste) * (1 - Math.exp(-dt * 14)); const i = Math.min(n - 2, Math.floor(T)), u = T - i, e = ease(u), flying = u > 0.001 && u < 0.999, stop = Math.round(T), there = !flying && stop === cur;
    sx += (F.mouse.nx - sx) * 0.045; sy += (F.mouse.ny - sy) * 0.045; if (!held.want) { lx += (F.mouse.nx * .5 - lx) * (1 - Math.exp(-dt * 2.4)); ly += (F.mouse.ny * .5 - ly) * (1 - Math.exp(-dt * 2.4)); } if (tall()) sx = sy = lx = ly = 0;

    // the camera
    const trip = still ? 0 : (i === 0 ? haste : 1) * ease(u / 0.34) * (1 - ease((u - 0.60) / 0.36)); S.trip.value = trip;
    F.cam.fov = FOV + (cfg.kick ?? 9) * trip; F.cam.updateProjectionMatrix();
    way[i].getPoint(e, p); F.cam.position.set(p.x + sx * 0.16, p.y - sy * 0.12, p.z); way[i].getPoint(Math.min(1, e + 0.06), l); const swing = flying && i > 0 ? Math.sin(Math.PI * u) * 0.35 : 0; F.cam.lookAt(p.x + (l.x - p.x) * swing * 2 + sx * 0.05, p.y + (l.y - p.y) * swing * 2, p.z - 5); F.cam.rotateZ(flying && i > 0 ? Math.sin(Math.PI * 2 * u) * (i % 2 ? 0.05 : -0.05) : 0); cfg.camera?.({ ...api, T, i, u, trip, time, dt, stop, there }); F.cam.updateMatrixWorld();
    S.rim.value = Math.max(eyes[i].z - pos[i].z, eyes[i + 1].z - pos[i + 1].z) + 2.3;
    const off = there && tall() ? Math.min(0, Math.round(secs[cur].getBoundingClientRect().top)) : 0; if (off !== lowered) { lowered = off; F.r.domElement.style.transform = off ? `translateY(${off}px)` : ''; }

    // the software arriving, and the device coming to life with it
    const t = turn[stop]; if (there || t.tm < 1) t.tm = still ? 1 : Math.min(1, t.tm + dt / 1.1);
    const k = t.tm < 0.5 ? t.from : t.to, dev = DEVICE[k], ready = !!near[k] && !!near[t.from];
    if (shown !== stop && ready) { if (stop > 1 || shown > 1) { woken = 0; swarm.U.pool.value = 0; if (trip < 0.5 && !still) on = 0; } shown = stop; }
    if (ready) { on = still ? 1 : Math.min(1, on + dt * RISE); woken = still ? 1 : Math.min(1, woken + dt * WAKE); if (on >= 1) swarm.U.pool.value = 0; }
    if (phase >= 0 && there) { phaseAt += dt; if (!chosen && !still && phaseAt > 3.4) { const a = $$('.choice > li', secs[cur]); choose(a[(phase + 1) % a.length]); } }
    const ph = phase >= 0 && secs[stop].id === 'process' ? phase : -1, near1 = (a, b, s) => (still ? b : a + (b - a) * (1 - Math.exp(-dt * s)));
    soft.ink = near1(soft.ink, ph === 0 ? 0 : 1, 3); soft.apart = near1(soft.apart, ph === 1 ? .8 : 0, 3.2); soft.scan = near1(soft.scan, ph === 2 ? 1 : 0, 5); soft.run = near1(soft.run, ph >= 0 && ph < 3 ? 0 : 1, 2.6); S.scan.value = soft.scan > .3 ? Math.sin(phaseAt * 1.7) * 1.05 : -9;
    const bump = t.tm < 1 ? 1 - ease(t.tm / .25) * (1 - ease((t.tm - .7) / .3)) : 1, busyNow = soft.run * bump * (1 - ease(open)); live = ease(woken) * ease(on) * busyNow; S.live.value = live; F.LIT.glow.value = live; S.list.value = near1(S.list.value, stop > 5 ? 1 : 0, 6); rev += dt * live; const spin = rev * 24, beat = Math.max(0, Math.sin(time * 12)) * live;
    open += ((cfg.open ? cfg.open(wide) : wide ? 1 : 0) - open) * (still ? 1 : 1 - Math.exp(-dt * 3.2)); if (Q.has('apart')) open = 1;
    if (!drag.on) { drag.ry += drag.vy; drag.rx += drag.vx; drag.vy *= Math.exp(-dt * 4); drag.vx *= Math.exp(-dt * 6); if (time - drag.t > 1.6 || flying) { const q = Math.exp(-dt * (flying ? 5 : 1.4)); drag.rx *= q; drag.ry = (((drag.ry + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * q; } }

    // the devices: this one, and the ones ahead
    for (const q in D) { D[q].obj.visible = false; D[q].U.show.value = 1; D[q].U.pickK.value = 0; } ahead.forEach((c) => { c.obj.visible = false; });
    const first = i === 0 ? 1 : i, used = {}; api.wait = 0;
    const draw = (q, m, ap, here, show = 1) => { const d = D[q]; if (!d || used[q] || show < .004) return; used[q] = 1; d.obj.visible = true; d.U.M.value.copy(m); d.U.apart.value = ap; d.U.show.value = show; d.U.spin.value = here ? spin : 0; d.U.beat.value = here ? beat : 0; if (here) { d.U.pick.value = held.id; d.U.pickK.value = held.k; } { const l = here && stop > 0 && own[stop]; d.U.hot.value.fill(0); if (l) l.forEach((s, h) => { d.U.hot.value[h] = d.info[s.k]?.id || 0; }); d.U.mineK.value = l ? ease(woken) * (1 - trip) : 0; } };
    for (let j = first; j <= Math.min(n - 1, first + 2); j++) {
      const q = turn[j].to, c = ahead[j % 3], isForm = !DEVICE[q], here = j === stop || (j === 1 && stop === 0), w0 = W[j], w1 = j === 1 && i === 0 ? W[0] : null, wob = still ? 0 : Math.sin(time / 5 + j) * 0.09, lift = q === 'drone' && here ? live * 0.16 + (still ? 0 : Math.sin(time * 1.7) * 0.03 * live) : 0; if (!far[q]) continue;
      const wait = j <= first ? 0 : j === first + 1 ? (i === 0 ? 1 : 1 - ease(u / 0.5)) : 1, s0 = wait ? spot(j) : null, at = pos[j].clone(); let size = 1; if (s0) { at.lerp(s0.p, wait); size = mix(1, s0.s, wait); }
      const own = (id) => F.place(id, { x: at.x, y: at.y + lift, z: at.z, s: size * (id === turn[j].to || DEVICE[id] ? 1 : 1) * (DEVICE[id] ? 1 : .92), ry: wob + (w1 ? mix(w1.ry, w0.ry, e) : w0.ry) + (here ? lx * 0.22 + drag.ry : 0), rx: (w1 ? mix(w1.rx, w0.rx, e) : w0.rx) + (here ? ly * 0.08 + drag.rx : 0), rz: q === 'drone' && here ? Math.sin(time * 1.1) * 0.03 * live : 0 }, new THREE.Matrix4()); M[j].copy(own(q));
      const d = F.cam.position.z - at.z, left = j === i && i > 0 ? cl(u / 0.36) : 0, come = ease((d - S.rim.value + 1.9) / 3.6) * (tall() ? 0.4 : 0.9), nose = q === 'jet' ? (i === 0 ? e : 1 - cl(u * 3)) * 0.13 * (0.35 + 0.65 * live) : 0; apart[j] = Math.max(ease(left) * 1.55, j === i ? 0 : come * (1 - wait), here ? Math.max(open * 0.95, nose, soft.apart * (ph >= 0 || soft.apart > .01 ? 1 : 0)) : 0);
      if (d > -2.2) { const tj = turn[j]; if (here && tj.tm < 1) { draw(tj.from, own(tj.from), apart[j], here, 1 - ease(tj.tm / .4)); draw(tj.to, M[j], apart[j], here, ease((tj.tm - .55) / .45)); } else draw(q, M[j], apart[j], here, here ? soft.ink * (cfg.show ? cfg.show() : 1) : 1); }
      if (d > 1 && !(here && !flying)) { if (c.slot !== j || c.a !== far[q]) { c.slot = j; c.to(far[q], far[q]); } c.obj.visible = true; c.U.mA.value.copy(M[j]); c.U.mB.value.copy(M[j]); c.U.apA.value = c.U.apB.value = apart[j]; c.U.inkA.value = c.U.inkB.value = isForm ? 0 : 1; c.U.mid.value.copy(at); c.U.span.value = size; c.U.loose.value = mix(0.05, 0.004, wait); c.U.there.value = here && !flying ? 0 : j === i ? (isForm ? 0 : 1) : j === first + 1 ? (i === 0 ? FAINT * (tall() ? ease(u) : 1) : mix(FAINT, 1, ease(u / 0.3)) * (isForm ? 1 - ease((u - 0.66) / 0.26) : 1)) : i === 0 ? 0 : ease((u - 0.6) / 0.4) * FAINT; }
    }

    // pointing at a part
    {
      const l = there && !flying && D[k] && own[stop], byKey = (x) => l && l.find((s) => s.k === x); if (l && F.mouse.on && !overUi && !drag.on) { if (F.mouse.moved || time - asked > .2) { asked = time; F.mouse.moved = false; F.pick(F.mouse.x, F.mouse.y).then((id) => { if (id !== null) under = D[stops[cur]]?.parts[id - 1]?.name || null; }); } } else under = null;
      const s = drag.on ? null : byKey(tapped) || byKey(near2) || byKey(under), q = s && D[k].info[s.k]; if (q) held.last = performance.now(); if (q && (held.part === q || held.k < .06)) { held.part = q; held.id = q.id; held.spot = s; }
      const want = q ? held.part === q : held.part && l && performance.now() - (held.last || 0) < 160 && !drag.on; held.want = want; held.k += ((want ? 1 : 0) - held.k) * (still ? 1 : 1 - Math.exp(-dt * 13)); if (!want && held.k < .01) held.k = 0;
      const scale = Math.max(.5, Math.min(1.25, Math.min(innerWidth * 1.1, innerHeight) / 900)), show = l ? cl(words * 1.6 - .5) : 0, ctl = l && $('.ctl', secs[stop]), roof = ctl ? mix(ctl.offsetTop + ctl.offsetHeight + 16, 84, ease(open)) : 0; for (const i in own) for (const s of own[i]) { const on = own[i] === l && show > .01; if (s.b.hidden === on) s.b.hidden = s.wire.hidden = !on; if (!on) continue; const c = project(centre(D[k].info[s.k], stop)), x = Math.max(24, Math.min(innerWidth - 24, c.x + s.dx * scale)), y = Math.max(roof, c.y + s.dy * scale), dx = x - c.x, dy = y - c.y; s.x = x; s.y = y + lowered; s.b.style.transform = `translate(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px)`; s.b.style.opacity = show.toFixed(2); s.b.classList.toggle('on', held.spot === s && held.k > .3); s.wire.style.cssText = `transform: translate(${c.x.toFixed(2)}px, ${(c.y + lowered).toFixed(2)}px) rotate(${Math.atan2(dy, dx).toFixed(3)}rad); width: ${Math.max(0, Math.hypot(dx, dy) - 7).toFixed(1)}px; opacity: ${show.toFixed(2)}`; }
      const c = held.spot; if (c && l && held.k > .02) { if (tag.dataset.p !== c.k + stop) { tag.dataset.p = c.k + stop; tag.innerHTML = `<b>${c.name}</b><span>${c.text}</span>`; held.w = tag.offsetWidth; held.h = tag.offsetHeight; held.top = ($('.ctl', secs[cur])?.getBoundingClientRect().bottom || 70) + 6; } let x = c.x - held.w / 2, y = c.y - held.h - 22; if (y < held.top) { const right = c.dx > 0; x = right ? c.x + 24 : c.x - held.w - 24; y = Math.max(held.top, c.y - held.h / 2); if (x < 16 || x + held.w > innerWidth - 16) { x = c.x - held.w / 2; y = c.y + 24; } } x = Math.max(16, Math.min(innerWidth - held.w - 16, x)); tag.style.cssText = `transform: translate(${x.toFixed(1)}px, ${y.toFixed(1)}px); opacity: ${held.k.toFixed(2)}`; } else if (tag.style.opacity !== '0') tag.style.opacity = '0';
    }

    swarm.U.alpha.value = 1 - ease(open); swarm.U.words.value = words; words += (+secs[cur].classList.contains('in') - words) * (still ? 1 : 1 - Math.exp(-dt * 4)); if (dust) { dust.U.words.value = words; dust.U.sway.value.set(sx, sy); }
    const f = Math.max(1, stop); F.LIT.near.value.copy(flying && u > .5 && i > 0 ? pos[i + 1] : pos[Math.max(first, stop)]);
    cfg.frame?.(Object.assign(api, { T, i, u, e, trip, live, stop, cur, there, flying, time, dt, words, ph, on, k, open, spin }));

    // the software
    if (!ready) return; const U = swarm.U, m1 = stop === 0 ? 1 : stop, form = !DEVICE[k];
    if (stop === 0) M[0].copy(M[1]); const mA = t.tm < 1 ? F.place(t.from, { x: pos[stop].x, y: pos[stop].y, z: pos[stop].z, s: DEVICE[t.from] ? 1 : .92, ry: W[stop].ry + lx * .22 + drag.ry, rx: W[stop].rx + ly * .08 + drag.rx }) : M[stop];
    swarm.to(near[t.from], near[t.to]); U.t.value = t.tm < 1 ? ease((t.tm - .08) / .8) : 1; U.mA.value.copy(mA); U.mB.value.copy(M[stop]); U.mD.value.copy(M[stop]); U.apA.value = U.apB.value = apart[m1] || 0; U.inkA.value = DEVICE[t.from] ? 1 : 0; U.inkB.value = DEVICE[t.to] ? 1 : 0; U.mode.value = dev || 0; if (k === 'jet') noseAt(U.apB.value, U.tip.value); U.on.value = ease(on) * busyNow; U.spin.value = spin; U.beat.value = beat; U.here.value.copy(pos[stop]); if (tall()) U.here.value.y -= 0.35; U.wide.value = tall() ? 0.62 : 1; const rw = W[stop].reach; U.reach.value = rw || (tall() || F.cam.aspect < 1.5 || k === 'car' ? 0.62 : 1); U.loose.value = form ? 0.022 : 0.02;
  });
  if (Q.has('debug')) { window.API = api; window.PEAK_AT = () => ({ T, cur, on, live, level, ph, part: held.part?.name, k: held.k, frames: window.PEAK_FRAMES.n }); }
})({
  // what I have worked on, from the CV and the code on GitHub: [name, what I did, where its marker stands from the part (px)]
  mine: {
    jet: { radar_unit: ['Radar computer', 'Real-time application that verifies the new board, in C++ on VxWorks.', 60, -78] },
    drone: { fc: ['Flight controller', 'Own firmware on an ESP32, with the control loop at 2 kHz.', 6, -112], esc: ['Motor speed control', 'Own DSHOT600 driver that also reads the motor speed back.', 92, 46], rx: ['Radio receiver', 'Own parser for the CRSF protocol, over ExpressLRS.', -86, -62], vtx: ['Video transmitter', 'DJI O4 Pro, connected over MSP.', -52, 84] },
    radio: { asic: ['ASIC', 'Stress tests and diagnostics. Test software ported to a new SoC.', 104, -70], asic_board: ['SERDES links', 'All links configured and brought up, with tests of PCIe, CPRI and Ethernet.', -112, -20], cpri_sfp: ['SFP links', 'A new I2C driver made the secondary PCIe and SFP links testable.', 84, 14] },
    car: { camera: ['Rear camera', 'Captured in 1080p with V4L2.', -44, -34], sbc: ['Raspberry Pi 4', 'C++ on a Linux image built with Yocto.', -64, 62], can_hat: ['CAN bus', 'Reads steering angle, speed and engine speed from the car.', -150, -14], display: ['Display', 'Own drawing code. The parking lines bend with the steering wheel.', 40, -92] },
    speaker: { main_board: ['ESP32', 'Receives music over Bluetooth and plays it out over I2S.', 104, -8], control_panel: ['Screen', 'Shows track, artist, volume and battery level.', -46, -66], knob: ['Volume knob', 'Turn for volume, press to pause, hold to pair.', 62, -62], battery: ['Battery', 'Measured by the ESP32 and shown on the screen.', -104, 58] },
  },
  ink: { hw: 0, xray: true, lamp: [-.35, 1, .42],
    line: 'vec4 line(vec3 c, vec3 w, vec2 m) { float own = step(.25, max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))); return vec4(mix(vec3(.20, .22, .30), c, own), mix(.26, 1., own)); }',
    skin: `vec3 skin(Bit b) {
      vec3 r = reflect(-b.v, b.n), c, h = hue(.5 + (b.w.x - near.x) * .36 - (b.w.y - near.y) * .25); float f = pow(1. - max(dot(b.n, b.v), 0.), 4.), up = .5 + .5 * b.n.y, lit = mix(.74, 1., b.sun), e = room(r);
      if (b.mat < .5) c = vec3(.955, .96, .975) * (.76 + .26 * up) * lit * mix(.86, 1., b.tone) + (.035 + .42 * f) * e * .55;
      else if (b.mat < 1.5) c = vec3(.80, .82, .87) * (e * .92 + .05) * mix(.8, 1., b.sun);
      else if (b.mat < 2.5) c = vec3(.050, .054, .068) + (.05 + .3 * f) * e;
      else if (b.mat < 3.5) c = vec3(.035, .04, .06) + (.13 + .7 * f) * e;
      else c = vec3(.075, .085, .13) * (.6 + .6 * lit) + (.06 + .3 * f) * e;
      c *= mix(vec3(.40, .45, .60), vec3(1.), b.ao); float gap = smoothstep(.12, .75, 1. - b.ao);
      c = mix(c, h * 1.15, gap * glow * .85); c = mix(c, h * (.55 + .6 * e), owned(b.part) * mineK * .34); return mix(c, h, b.picked * .5); }` },
  view: (i, id, t) => i > 5 ? { x: t ? 0 : .46, y: t ? .5 : -.02, size: t ? .34 : id === 'board' ? .50 : .58, ry: i === 10 ? -.1 : 0, wait: { x: t ? .6 : .84, y: t ? .8 : .56, size: .11 } }
    : { x: 0, y: t ? (i ? .06 : -.30) : i ? -.10 : -.30, size: t ? .46 : { radio: .50, car: .60, drone: .62, speaker: .50, jet: i ? .66 : .60 }[id], ry: { jet: i ? .05 : .1, car: .2, drone: 0, radio: -.25, speaker: .1 }[id] || 0, rx: id === 'jet' ? (i ? .02 : -.2) : -.06, reach: .62, wait: { x: t ? .60 : .66, y: t ? [-.02, .36, .25][i] ?? .36 : i ? .30 : .16, size: .12 } },
  quiet: 'smoothstep(-.42, -.62, s.y)', swarm: { rest: .12, hush: 1 }, dust: .5, faint: .5,
  setup(a) { a.floor = a.F.floor([.10, .12, .24], .42); },
  frame(a) { const s = Math.max(1, a.stop), d = a.D[a.k]; a.floor.visible = !!d; a.floor.position.set(a.pos[s].x, a.pos[s].y - (a.k === 'jet' ? .82 : a.k === 'drone' ? .72 : Math.max(.36, -(d?.low ?? -.6)) + .02), a.pos[s].z); a.floor.material.uniforms.strength.value = .42 * (1 - a.trip) * (1 - a.open * .5); },
});
