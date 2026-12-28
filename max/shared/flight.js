/* The flight, for the designs in max/: the same stops, story and scrolling as js/site.js, made so that a design can
 * say how everything looks and where everything stands. New next to js/site.js: turn a device by dragging it; point
 * at a part to see what it is; Process, Track record and Lab show the real models and change as you choose.
 *
 * FLIGHT(cfg), where cfg may have
 *   ink      options for shared/engine.js (skin, shell, line, hull, lamp, dot …)
 *   view     (i, id, tall, aspect) → { x, y, size, rx, ry, wait: { x, y, size } }: where on the screen a device stands
 *            (-1 to 1), how large (its radius, as a share of half the window's height), how it is turned; and the same
 *            for the next one, waiting behind it
 *   swarm    { move, look, trail, steps, count, work }: GLSL and settings laid over the usual ones
 *   dust     how much of it (0 to 1), faint: how strong the waiting device is
 *   html     (P, parts) → the sections, if not the usual ones; labels: false for no part names
 *   setup(api), frame(api): the design's own code, once and every frame
 * In the address: ?at=radio, ?t=2.4 (stop in mid-flight), ?apart, ?bare (no design switcher), ?debug.
 */
window.FLIGHT = async (cfg) => {
  'use strict';
  const P = window.PEAK, Q = P.query, still = P.still, root = document.documentElement, $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const SPEED = cfg.speed || 0.40, RISE = 0.42, WAKE = 0.62, FAINT = cfg.faint ?? 0.62, NAV = [['services', 'Services'], ['process', 'Process'], ['record', 'Track record'], ['lab', 'Lab']];

  /* ---------- the page ---------- */
  const rows = (a) => `<ul class="rows">${a.map(([b, t]) => `<li><b>${b}</b><span>${t}</span></li>`).join('')}</ul>`, li = (x) => `<ul>${x.map((t) => `<li>${t}</li>`).join('')}</ul>`;
  const choice = (items, open = true) => `<ol class="choice">${items.map(([form, head, body, phase], i) => `<li class="${i ? '' : 'on'}"${form ? ` data-form="${form}"` : ''}${phase !== undefined ? ` data-phase="${phase}"` : ''}><button type="button" aria-expanded="${!i}"><i aria-hidden="true"></i>${head}</button><div><div>${body}</div></div></li>`).join('')}</ol>`;
  const sect = (id, stop, name, body, cls = '') => `<section id="${id}" class="${cls}" data-stop="${stop}" data-name="${name}">${body}</section>`;
  const parts = {
    top: () => sect('top', 'jet', 'Start', `<h1>${P.title}</h1><p class="lede">${P.lede}</p><p class="hint"><i aria-hidden="true"></i><span>Scroll to fly in</span></p>`),
    device: (d, i) => sect(d.id, d.id, d.name, `<p class="who"><b>${d.who}</b><span>${d.when.replace('Built', 'built')}</span></p><h2>${d.title}</h2><p class="lede">${d.lede}</p>${rows(d.tech)}<p class="ctl"><button class="apart" type="button" aria-pressed="false">Take it apart</button></p>`, 'device'),
    services: () => sect('services', 'board', 'Services', `<h2>${P.services.title}</h2><p class="lede">${P.services.lede}</p>${choice(P.services.items.map(([h, t, l], i) => [['board', 'pulse', 'prompt', 'net'][i], P.esc(h), `<p>${t}</p>${li(l)}`]))}`, 'wide'),
    process: () => sect('process', 'drone', 'Process', `<h2>${P.process.title}</h2>${choice(P.process.steps.map(([h, t], i) => [null, h, `<p>${t}</p>`, i]))}`, 'wide'),
    record: () => sect('record', 'radio', 'Track record', `<h2>${P.record.title}</h2><p class="lede">${P.record.lede}</p>${choice(P.record.items.map(([y, w, h, t], i) => [['radio', 'jet', 'net'][i], `<span>${y}</span><b>${w}</b>`, `<h3>${P.esc(h)}</h3><p>${t}</p>`]))}`, 'wide'),
    lab: () => sect('lab', 'car', 'Lab', `<h2>${P.lab.title}</h2>${choice([1, 0, 2, 3, 4].map((k) => [['drone', 'car', 'speaker', 'skate', 'map'][k], P.lab.items[k][0], `<p>${P.lab.items[k][1]}</p>`]))}`, 'wide'),
    contact: () => sect('contact', 'mark', 'Contact', `<h2>${P.contact.title}</h2><p class="lede">${P.contact.lede} ${P.promise}</p><form>${P.fields()}<button class="send" type="submit">Send message</button></form><p class="links"><a href="mailto:${P.contact.email}">${P.contact.shown}</a>${P.contact.links.map(([a, u]) => `<a href="${u}">${a}</a>`).join('')}</p><footer>${P.footer}</footer>`, 'wide'),
  };
  $('#app').innerHTML = `<canvas id="stage" aria-hidden="true"></canvas><header class="top"><a class="brand" href="#top" aria-label="Peak Solutions, to the top">${P.mark(21)}<span>Peak Solutions</span></a><nav aria-label="Main">${NAV.map(([a, b]) => `<a href="#${a}">${b}</a>`).join('')}<a class="go" href="#contact">Start a project</a></nav></header><nav class="route" aria-label="On this page"></nav><p class="tag" aria-hidden="true"></p><main>${cfg.html ? cfg.html(P, parts) : [parts.top(), ...P.devices.map(parts.device), parts.services(), parts.process(), parts.record(), parts.lab(), parts.contact()].join('')}</main>`;
  const secs = $$('main > section'), n = secs.length, stops = secs.map((s) => s.dataset.stop); P.mail($('form'));
  $('.route').innerHTML = secs.map((s) => `<a href="#${s.id}"><i></i><span>${s.dataset.name}</span></a>`).join(''); const dots = $$('.route a'), navs = $$('.top nav a');
  const flat = (why) => { console.warn('[peak] The 3D stage could not start.', why || ''); root.classList.add('flat'); };
  if (Q.has('at')) document.getElementById(Q.get('at'))?.scrollIntoView({ behavior: 'instant' });

  /* ---------- the stage ---------- */
  const DEVICE = { jet: 1, drone: 2, radio: 3, car: 4, speaker: 5, mark: 6, board: 7 };
  let F; try { F = await INK({ canvas: $('#stage'), still, base: '../../', ...cfg.ink, uniforms: { eye: { value: null }, rim: { value: 7 }, live: { value: 0 }, scan: { value: -9 }, trip: { value: 0 }, list: { value: 0 }, ...(cfg.ink?.uniforms || {}) }, head: `uniform vec3 eye; uniform float rim, live, scan, trip, list; ${cfg.ink?.head || ''}`,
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
        float d = eye.z - p.z; al *= smoothstep(.25, 1.1, d) * mix(1., smoothstep(13., 7., d), trip); ${SW.look || ''} { vec4 q4 = projectionMatrix * viewMatrix * vec4(p, 1.); vec2 s = q4.xy / max(q4.w, .01); al *= 1. - ${(SW.hush ?? .88).toFixed(2)} * words * (1. - trip) * ${cfg.quiet || '(asp < 1. ? smoothstep(.02, -.16, s.y) : smoothstep(-.18, -.34, s.x))'}; } }` });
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
  const label = (s) => { const a = $('.apart', s); if (a) { a.setAttribute('aria-pressed', wide); a.textContent = wide ? 'Put it together' : 'Take it apart'; } };
  const setWide = (v) => { wide = v; label(secs[cur]); };
  const choose = (el) => { const s = el.closest('section'), i = secs.indexOf(s); $$('.choice > li', s).forEach((x) => { x.classList.toggle('on', x === el); $('button', x).setAttribute('aria-expanded', x === el); }); if (el.dataset.phase !== undefined) { phase = +el.dataset.phase; phaseAt = 0; } const k = el.dataset.form; if (k && k !== turn[i].to) get(k).then(() => { if (!el.classList.contains('on')) return; const t = turn[i]; Object.assign(t, { from: t.to, to: k, tm: still || cur !== i ? 1 : 0 }); stops[i] = k; }); cfg.chose?.(el, api); };
  document.addEventListener('click', (e) => { if (!e.target.closest) return; if (e.target.closest('.apart')) setWide(!wide); const c = e.target.closest('.choice > li'); if (c && e.target.closest('button')) { chosen = true; choose(c); } });
  document.addEventListener('focusin', (e) => { const s = e.target.closest && e.target.closest('main > section'); if (s && secs.indexOf(s) !== cur && e.target.matches(':focus-visible')) s.scrollIntoView({ behavior: 'instant' }); });
  const NAMES = { radome: 'Nose cone', radar: 'Radar antenna', radar_unit: 'Radar unit', radar_bolts: 'Radar mounting bolts', avionics: 'Avionics', gun: 'Cannon', fin: 'Tail fin', rudder: 'Rudder', nozzle: 'Exhaust nozzle', engine: 'Engine', fuselage_fwd: 'Forward fuselage', fuselage_mid: 'Centre fuselage', fuselage_aft: 'Rear fuselage', band_fwd: 'Forward joint ring', band_aft: 'Rear joint ring', gear_nose: 'Nose wheel', doors_nose: 'Nose wheel door', fc: 'Flight controller', esc: 'Motor speed controller', vtx: 'Video transmitter', vtx_antenna: 'Video antenna', rx: 'Radio receiver', cam_plates: 'Camera mount', frame_top: 'Top plate', frame_bottom: 'Bottom plate', camera: 'Camera', battery: 'Battery', prop_nuts: 'Propeller nuts', prop_fl: 'Propeller, front left', prop_fr: 'Propeller, front right', prop_rl: 'Propeller, rear left', prop_rr: 'Propeller, rear right', stack_bolts: 'Stack bolts', stack_nuts: 'Stack nuts', top_screws: 'Top plate screws', array: 'Antenna array', asic: 'ASIC', asic_board: 'Radio board', cpri_sfp: 'CPRI fibre module', rf_connectors: 'RF connectors', heatsink: 'Heatsink', body: 'Housing', filter: 'Filter', shield: 'RF shield', port_panel: 'Port panel', sbc: 'Raspberry Pi 4', can_hat: 'CAN interface board', ecu_abs: 'Brake control unit', ecu_body: 'Body control unit', ecu_engine: 'Engine control unit', gateway: 'CAN gateway', harness: 'CAN bus wiring', terminators: 'Bus terminators', cluster: 'Instrument cluster', video_cable: 'Video cable', camera_cable: 'Camera cable', amp: 'Amplifier', main_board: 'ESP32 board', woofer: 'Woofer', baffle: 'Front baffle', port: 'Bass port', rear_panel: 'Rear panel', control_panel: 'Control panel', knob: 'Volume knob', leg_l: 'Mark, left leg', leg_r: 'Mark, right leg', cap: 'Mark, top', plinth: 'Plinth' };
  const naming = (k) => NAMES[k] || (({ l, r, fl, fr, rl, rr }) => { const m = k.match(/^(.*?)_(fl|fr|rl|rr|l|r)$/), w = { l: 'left', r: 'right', fl: 'front left', fr: 'front right', rl: 'rear left', rr: 'rear right' }, base = (m ? m[1] : k).replace(/_/g, ' ').replace(/\b(in|out)$/, (q) => (q === 'in' ? 'inner' : 'outer')); return base[0].toUpperCase() + base.slice(1) + (m ? `, ${w[m[2]]}` : ''); })({});
  const tag = $('.tag'), held = { part: null, id: 0, k: 0 }, drag = { on: false, x: 0, y: 0, vx: 0, vy: 0, rx: 0, ry: 0, t: -9 }; let overUi = true, asked = 0;
  addEventListener('pointermove', (e) => { overUi = !!(e.target.closest && e.target.closest('a, button, input, textarea, label, .choice, [data-ui]')); if (drag.on) { drag.vy = (e.clientX - drag.x) * 0.006; drag.vx = (e.clientY - drag.y) * 0.004; drag.ry += drag.vy; drag.rx = cl(drag.rx + (e.pointerType === 'touch' ? 0 : drag.vx), -0.7, 0.7); drag.x = e.clientX; drag.y = e.clientY; } }, { passive: true });
  addEventListener('pointerdown', (e) => { if (e.button || (e.target.closest && e.target.closest('a, button, input, textarea, label, .choice, [data-ui]')) || getSelection()?.type === 'Range') return; if (e.target.closest?.('p, h1, h2, h3, li, footer')) return; drag.on = true; drag.x = e.clientX; drag.y = e.clientY; root.classList.add('dragging'); });
  ['pointerup', 'pointercancel', 'blur'].forEach((k) => addEventListener(k, () => { drag.on = false; drag.t = performance.now() / 1000; root.classList.remove('dragging'); }));

  try { await get(stops[0]); } catch (e) { flat(e); return; }
  (async () => { const i = Math.max(0, secs.findIndex((s) => s.id === Q.get('at'))); for (const k of [...stops.slice(i, i + 3), ...stops, 'pulse', 'prompt', 'net', 'skate', 'map']) await get(k); })().catch((e) => console.warn(e));
  const arrive = (i) => { if (cur >= 0) { wide = false; label(secs[cur]); } cur = i; root.dataset.at = secs[i].id; secs.forEach((s) => s.classList.remove('in')); dots.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); navs.forEach((a) => (a.hash === `#${secs[i].id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); chosen = false; if (secs[i].id === 'process') { phaseAt = 0; const f = $('.choice > li', secs[i]); f && choose(f); } else phase = -1; api.cur = i; cfg.arrive?.(i, api); };

  /* ---------- one gesture, one stop (as in js/site.js) ---------- */
  const LOCK = 700, steps = matchMedia('(hover: hover) and (min-width: 901px)').matches; if (steps) root.classList.add('stepping');
  let glide = null, pushed = 0, lastWheel = -1e9, lastStep = -1e9, lastPush = 0, falling = 0, fresh = true, native = false, pending = 0, moved = 0, busy = false;
  const top = (i) => secs[i].getBoundingClientRect().top + scrollY, room = (i) => Math.max(0, secs[i].offsetHeight - innerHeight);
  const slide = (y, i) => { if (still) { scrollTo({ top: y, behavior: 'instant' }); return; } glide = { from: scrollY, to: y, i, t0: performance.now(), ms: 520 }; };
  const target = () => { if (glide) return glide.i; const y = innerHeight * (tall() ? 0.55 : 0.5); let i = secs.findIndex((s) => s.getBoundingClientRect().bottom > y); return i < 0 ? n - 1 : i; }, hereAt = () => (glide ? glide.i : target());
  const can = (dir) => { const i = hereAt(); if (glide) return dir > 0 ? i < n - 1 : i > 0; const y = scrollY - top(i); return dir > 0 ? i < n - 1 && y >= room(i) - 2 : i > 0 && y <= 2; };
  const go = (i) => slide(top(i), i), step = (dir) => { const i = cl(hereAt() + dir, 0, n - 1); slide(top(i) + (dir < 0 ? room(i) : 0), i); }, take = (dir, now) => { pushed = 0; fresh = false; pending = 0; lastStep = now; step(dir); };
  if (steps) {
    addEventListener('wheel', (e) => {
      const now = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1), dir = Math.sign(d), size = Math.abs(d), pause = now - lastWheel; lastWheel = now; moved = now;
      if (!dir || e.ctrlKey || Math.abs(e.deltaX) > size || e.target.closest('textarea:focus') || !can(dir)) { native = true; pending = 0; return; }
      e.preventDefault(); if (pause > 200 || (falling >= 3 && size > lastPush * 1.3 + 2)) { pushed = 0; fresh = true; } else if (native) { lastStep = now; fresh = false; }
      native = false; falling = size < lastPush - 0.5 ? falling + 1 : size > lastPush + 0.5 ? 0 : falling; const counts = fresh || size >= lastPush - 0.5; lastPush = size;
      const locked = now - lastStep < LOCK; if (locked && !fresh) { pushed = 0; return; } if (counts) pushed += d; if (Math.abs(pushed) < (fresh ? 40 : 400)) return; if (locked) pending = dir; else take(dir, now);
    }, { passive: false });
    addEventListener('keydown', (e) => { const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key]; moved = performance.now(); if (!dir || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea') || (e.key === ' ' && e.target.closest('button, a'))) return; if (can(dir)) { e.preventDefault(); if (!e.repeat) step(dir); } });
    addEventListener('pointerdown', () => { busy = true; }); ['pointerup', 'pointercancel', 'blur'].forEach((k) => addEventListener(k, () => { busy = false; moved = performance.now(); })); addEventListener('scroll', () => { if (!glide) moved = performance.now(); }, { passive: true });
  }
  const walk = (now) => {
    if (glide) { const x = cl((now - glide.t0) / glide.ms); scrollTo({ top: mix(glide.from, glide.to, ease(x)), behavior: 'instant' }); if (x >= 1) glide = null; return; }
    if (pending && now - lastStep >= LOCK) { const d = pending; pending = 0; if (can(d)) take(d, now); }
    if (busy || now - moved < 180) return; const i = target(), y = scrollY - top(i); if (y < -2) slide(top(i), i); else if (y > room(i) + 2) slide(top(i) + room(i), i);
  };

  /* ---------- once a frame ---------- */
  let T = target(), sx = 0, sy = 0, rev = 0, shown = -1, slow = 0, level = 1, frames = 0, lowered = 0, words = 0, rush = 0; const p = V(), l = V(), tmp = V(), M = secs.map(() => new THREE.Matrix4()), apart = secs.map(() => 0);
  const project = (v) => { tmp.copy(v).project(F.cam); return { x: (tmp.x * .5 + .5) * innerWidth, y: (-tmp.y * .5 + .5) * innerHeight, z: tmp.z }; };
  const api = { F, P, S, secs, stops, D, M, swarm, dust, ahead, root, $, $$, project, go, step, setWide, drag, held, still, tall, n, naming, get W() { return W; }, get pos() { return pos; }, get eyes() { return eyes; }, get apartNow() { return apart; } };
  arrive(Math.round(T)); await cfg.setup?.(api); root.classList.add('ready');
  F.loop((time, dt) => {
    if (++frames > 40 && level > 0.45) { slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45) { level *= 0.75; F.sharp(level); F.gentle(level < 0.6); slow = 0; frames = 0; } }
    if (steps) walk(performance.now());
    const goal = target(), gap = goal - T; if (goal !== cur) arrive(goal);
    if (Q.has('t')) T = +Q.get('t'); else if (still || Math.abs(gap) < 1e-4) T = goal; else T += Math.sign(gap) * Math.min(Math.abs(gap), dt * SPEED * Math.max(1, Math.abs(gap) * 1.6));
    secs[cur].classList.toggle('in', Math.abs(goal - T) < 0.14);
    rush += ((Math.abs(gap) > 1.2 ? 1 : 0) - rush) * (1 - Math.exp(-dt * 5)); const i = Math.min(n - 2, Math.floor(T)), u = T - i, e = mix(ease(u), u, rush * .7), flying = u > 0.001 && u < 0.999, stop = Math.round(T), there = !flying && stop === cur;
    sx += (F.mouse.nx - sx) * 0.045; sy += (F.mouse.ny - sy) * 0.045; if (tall()) sx = sy = 0;

    // the camera
    const trip = still || i === 0 ? 0 : ease(u / 0.34) * (1 - ease((u - 0.60) / 0.36)); S.trip.value = trip;
    F.cam.fov = FOV + (cfg.kick ?? 9) * trip; F.cam.updateProjectionMatrix();
    way[i].getPoint(e, p); F.cam.position.set(p.x + sx * 0.16, p.y - sy * 0.12, p.z); way[i].getPoint(Math.min(1, e + 0.06), l); const swing = flying && i > 0 ? Math.sin(Math.PI * u) * 0.35 : 0; F.cam.lookAt(p.x + (l.x - p.x) * swing * 2 + sx * 0.05, p.y + (l.y - p.y) * swing * 2, p.z - 5); F.cam.rotateZ(flying && i > 0 ? Math.sin(Math.PI * 2 * u) * (i % 2 ? 0.05 : -0.05) : 0); cfg.camera?.({ ...api, T, i, u, trip, time, dt, stop, there }); F.cam.updateMatrixWorld();
    S.rim.value = Math.max(eyes[i].z - pos[i].z, eyes[i + 1].z - pos[i + 1].z) + 2.3;
    const off = there && tall() ? Math.min(0, Math.round(secs[cur].getBoundingClientRect().top)) : 0; if (off !== lowered) { lowered = off; F.r.domElement.style.transform = off ? `translateY(${off}px)` : ''; }

    // the software arriving, and the device coming to life with it
    const t = turn[stop]; if (there || t.tm < 1) t.tm = still ? 1 : Math.min(1, t.tm + dt / 1.5);
    const k = t.tm < 0.5 ? t.from : t.to, dev = DEVICE[k], ready = !!near[k] && !!near[t.from];
    if (shown !== stop && ready) { if (stop > 1 || shown > 1) { woken = 0; swarm.U.pool.value = 0; if (trip < 0.5 && !still) on = 0; } shown = stop; }
    if (ready) { on = still ? 1 : Math.min(1, on + dt * RISE); woken = still ? 1 : Math.min(1, woken + dt * WAKE); if (on >= 1) swarm.U.pool.value = 0; }
    if (phase >= 0 && there) { phaseAt += dt; if (!chosen && !still && phaseAt > 3.4) { const a = $$('.choice > li', secs[cur]); choose(a[(phase + 1) % a.length]); } }
    const ph = phase >= 0 && secs[stop].id === 'process' ? phase : -1, near1 = (a, b, s) => (still ? b : a + (b - a) * (1 - Math.exp(-dt * s)));
    soft.ink = near1(soft.ink, ph === 0 ? 0 : 1, 3); soft.apart = near1(soft.apart, ph === 1 ? .8 : 0, 3.2); soft.scan = near1(soft.scan, ph === 2 ? 1 : 0, 5); soft.run = near1(soft.run, ph >= 0 && ph < 3 ? 0 : 1, 2.6); S.scan.value = soft.scan > .3 ? Math.sin(phaseAt * 1.7) * 1.05 : -9;
    const bump = t.tm < 1 ? 1 - ease(t.tm / .25) * (1 - ease((t.tm - .7) / .3)) : 1, busyNow = soft.run * bump; live = ease(woken) * ease(on) * busyNow; S.live.value = live; F.LIT.glow.value = live; S.list.value = near1(S.list.value, stop > 5 ? 1 : 0, 6); rev += dt * live; const spin = rev * 24, beat = Math.max(0, Math.sin(time * 12)) * live;
    open += ((cfg.open ? cfg.open(wide) : wide ? 1 : 0) - open) * (still ? 1 : 1 - Math.exp(-dt * 3.2)); if (Q.has('apart')) open = 1;
    if (!drag.on) { drag.ry += drag.vy; drag.rx += drag.vx; drag.vy *= Math.exp(-dt * 4); drag.vx *= Math.exp(-dt * 6); if (time - drag.t > 1.6 || flying) { const q = Math.exp(-dt * (flying ? 5 : 1.4)); drag.rx *= q; drag.ry = (((drag.ry + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * q; } }

    // the devices: this one, and the ones ahead
    for (const q in D) { D[q].obj.visible = false; D[q].U.show.value = 1; D[q].U.pickK.value = 0; } ahead.forEach((c) => { c.obj.visible = false; });
    const first = i === 0 ? 1 : i, used = {}; api.wait = 0;
    const draw = (q, m, ap, here, show = 1) => { const d = D[q]; if (!d || used[q] || show < .004) return; used[q] = 1; d.obj.visible = true; d.U.M.value.copy(m); d.U.apart.value = ap; d.U.show.value = show; d.U.spin.value = here ? spin : 0; d.U.beat.value = here ? beat : 0; if (here) { d.U.pick.value = held.id; d.U.pickK.value = held.k; } };
    for (let j = first; j <= Math.min(n - 1, first + 2); j++) {
      const q = turn[j].to, c = ahead[j % 3], isForm = !DEVICE[q], here = j === stop || (j === 1 && stop === 0), w0 = W[j], w1 = j === 1 && i === 0 ? W[0] : null, wob = still ? 0 : Math.sin(time / 5 + j) * 0.09, lift = q === 'drone' && here ? live * 0.16 + (still ? 0 : Math.sin(time * 1.7) * 0.03 * live) : 0; if (!far[q]) continue;
      const wait = j <= first ? 0 : j === first + 1 ? (i === 0 ? 1 : 1 - ease(u / 0.5)) : 1, s0 = wait ? spot(j) : null, at = pos[j].clone(); let size = 1; if (s0) { at.lerp(s0.p, wait); size = mix(1, s0.s, wait); }
      const own = (id) => F.place(id, { x: at.x, y: at.y + lift, z: at.z, s: size * (id === turn[j].to || DEVICE[id] ? 1 : 1) * (DEVICE[id] ? 1 : .92), ry: wob + (w1 ? mix(w1.ry, w0.ry, e) : w0.ry) + (here ? sx * 0.22 + drag.ry : 0), rx: (w1 ? mix(w1.rx, w0.rx, e) : w0.rx) + (here ? sy * 0.08 + drag.rx : 0), rz: q === 'drone' && here ? Math.sin(time * 1.1) * 0.03 * live : 0 }, new THREE.Matrix4()); M[j].copy(own(q));
      const d = F.cam.position.z - at.z, left = j === i && i > 0 ? cl(u / 0.36) : 0, come = ease((d - S.rim.value + 1.9) / 3.6) * (tall() ? 0.4 : 0.9), nose = q === 'jet' ? (i === 0 ? e : 1 - cl(u * 3)) * 0.13 * (0.35 + 0.65 * live) : 0; apart[j] = Math.max(ease(left) * 1.55, j === i ? 0 : come * (1 - wait), here ? Math.max(open * 0.95, nose, soft.apart * (ph >= 0 || soft.apart > .01 ? 1 : 0)) : 0);
      if (d > -2.2) { const tj = turn[j]; if (here && tj.tm < 1) { draw(tj.from, own(tj.from), apart[j], here, 1 - ease(tj.tm / .4)); draw(tj.to, M[j], apart[j], here, ease((tj.tm - .55) / .45)); } else draw(q, M[j], apart[j], here, here ? soft.ink * (cfg.show ? cfg.show() : 1) : 1); }
      if (d > 1 && !(here && !flying)) { if (c.slot !== j || c.a !== far[q]) { c.slot = j; c.to(far[q], far[q]); } c.obj.visible = true; c.U.mA.value.copy(M[j]); c.U.mB.value.copy(M[j]); c.U.apA.value = c.U.apB.value = apart[j]; c.U.inkA.value = c.U.inkB.value = isForm ? 0 : 1; c.U.mid.value.copy(at); c.U.span.value = size; c.U.loose.value = mix(0.05, 0.004, wait); c.U.there.value = here && !flying ? 0 : j === i ? (isForm ? 0 : 1) : j === first + 1 ? (i === 0 ? FAINT : mix(FAINT, 1, ease(u / 0.3)) * (isForm ? 1 - ease((u - 0.66) / 0.26) : 1)) : i === 0 ? 0 : ease((u - 0.6) / 0.4) * FAINT; }
    }

    // pointing at a part
    if (cfg.labels !== false && F.mouse.on && there && !overUi && !drag.on && D[k] && t.tm >= 1 && (ph < 0 || ph === 3)) { if (F.mouse.moved || time - asked > .15) { asked = time; F.mouse.moved = false; F.pick(F.mouse.x, F.mouse.y).then((id) => { if (id === null) return; const q = id > 0 && D[stops[cur]] ? D[stops[cur]].parts[id - 1] : null; if (q) { held.part = q; held.id = id; held.want = 1; held.at = performance.now(); } else if (performance.now() - (held.at || 0) > 140) held.want = 0; }); } } else held.want = 0; if (held.pin && D[k]) { const q = D[k].info[held.pin]; if (q) { held.part = q; held.id = q.id; held.want = 1; } }
    held.k += ((held.want ? 1 : 0) - held.k) * (still ? 1 : 1 - Math.exp(-dt * 11)); if (held.part && held.k > .02 && D[k]?.parts[held.id - 1] === held.part) { const q = held.part, w = 1 - q.ord, x = ease((apart[Math.max(1, stop)] - .45 * w) / .55), v = V().copy(q.mid).addScaledVector(q.off, x).applyMatrix4(M[Math.max(1, stop)]), s = project(v); if (tag.dataset.p !== q.name) { tag.dataset.p = q.name; tag.innerHTML = `<b>${naming(q.name)}</b>`; } held.x = s.x; held.y = s.y; tag.style.cssText = `transform: translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px); opacity: ${held.k.toFixed(2)}`; } else if (tag.style.opacity !== '0') tag.style.opacity = '0';

    swarm.U.words.value = words; words += (+secs[cur].classList.contains('in') - words) * (still ? 1 : 1 - Math.exp(-dt * 4)); if (dust) { dust.U.words.value = words; dust.U.sway.value.set(sx, sy); }
    const f = Math.max(1, stop); F.LIT.near.value.copy(flying && u > .5 && i > 0 ? pos[i + 1] : pos[Math.max(first, stop)]);
    cfg.frame?.(Object.assign(api, { T, i, u, e, trip, live, stop, cur, there, flying, time, dt, words, ph, on, k, open, spin }));

    // the software
    if (!ready) return; const U = swarm.U, m1 = stop === 0 ? 1 : stop, form = !DEVICE[k];
    if (stop === 0) M[0].copy(M[1]); const mA = t.tm < 1 ? F.place(t.from, { x: pos[stop].x, y: pos[stop].y, z: pos[stop].z, s: DEVICE[t.from] ? 1 : .92, ry: W[stop].ry + sx * .22 + drag.ry, rx: W[stop].rx + sy * .08 + drag.rx }) : M[stop];
    swarm.to(near[t.from], near[t.to]); U.t.value = t.tm < 1 ? ease((t.tm - .08) / .8) : 1; U.mA.value.copy(mA); U.mB.value.copy(M[stop]); U.mD.value.copy(M[stop]); U.apA.value = U.apB.value = apart[m1] || 0; U.inkA.value = DEVICE[t.from] ? 1 : 0; U.inkB.value = DEVICE[t.to] ? 1 : 0; U.mode.value = dev || 0; if (k === 'jet') noseAt(U.apB.value, U.tip.value); U.on.value = ease(on) * busyNow; U.spin.value = spin; U.beat.value = beat; U.here.value.copy(pos[stop]); if (tall()) U.here.value.y -= 0.35; U.wide.value = tall() ? 0.62 : 1; const rw = W[stop].reach; U.reach.value = rw || (tall() || F.cam.aspect < 1.5 || k === 'car' ? 0.62 : 1); U.loose.value = form ? 0.022 : 0.02;
  });
  if (Q.has('debug')) { window.API = api; window.PEAK_AT = () => ({ T, cur, on, live, level, ph, part: held.part?.name, k: held.k, frames: window.PEAK_FRAMES.n }); }
  return api;
};
