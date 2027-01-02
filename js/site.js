/* The page: a flight from device to device. The words are in index.html, the look in css/site.css, the drawing in
 * js/engine.js, and the dark second half in js/night.js. Each <section> is one stop; data-stop says what stands there
 * (js/models/<name>.js, or a shape of points).
 *
 * Moving on: one gesture is one stop. Going further than the next stop, by scrolling on or from the menu, does not fly
 * past everything between: it dives into the stream of points and comes out at the last leg (see "the way there").
 *
 * "Exploded view" takes a device apart, at its own stop or at its project in the Lab, and puts it together again. Only then
 * are there texts, markers and links at the parts; a whole device has none.
 *
 * The settings are at the end of this file: `mine` are the parts that can be pointed at, `view` where a device stands, `pose`
 * how it stands when it is taken apart.
 * In the address: ?at=radio, ?t=2.4 (stop in mid-flight), ?apart, ?debug.
 */
(async (cfg) => {
  'use strict';
  const root = document.documentElement, $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const Q = new URLSearchParams(location.search), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = 0.72, DIVE = 2.4, LAND = 1.15, RISE = 0.75, WAKE = 1.1, FAINT = cfg.faint ?? 0.62;   // stops a second: to the next one, into the stream, out of it; then how fast a device comes to life

  /* ---------- the page ---------- */
  const secs = $$('main > section'), n = secs.length, stops = secs.map((s) => s.dataset.stop), tag = $('.tag'), form = $('form');
  // The first stops share one device, the jet: J is the last of them, its own stop, and RS the one where the ring stands round
  // it. leg(i) counts from there: 0 before it, 1 at it, 2 at the next device
  const J = Math.max(1, stops.findIndex((s) => s !== stops[0]) - 1), RS = secs.findIndex((s) => $('.ring', s)), leg = (i) => Math.max(0, i - J + 1);
  const navs = $$('.top a:not(.brand)'), route = $('.route'), BIT = 43, svg = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${inner}</svg>`;
  // where you are: every stop stands on a data line, and the line rises to a pulse over the one that is on
  route.innerHTML = svg(n * BIT + 2, 36, `<path class="low"/><path class="high"/>`) + secs.map((s) => `<a href="#${s.id}">${svg(24, 24, cfg.icons[s.id] || '')}<span>${s.dataset.name}</span></a>`).join(''); const dots = $$('.route a');
  const pulse = (() => { const [low, high] = $$('path.low, path.high', route), end = n * BIT + 1, draw = (l, r) => { const a = l * BIT + 1, b = r * BIT + 1; low.setAttribute('d', `M1 34H${a}M${b} 34H${end}`); high.setAttribute('d', `M${a} 34V3H${b}V34`); }, soft = (x) => { x = Math.min(1, Math.max(0, x)); return x < .5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2; }; let l = null, r = 0, run = 0;
    return (i) => { const me = ++run, l0 = l, r0 = r, fwd = i > l0, t0 = performance.now(); if (l === null || still) { draw(l = i, r = i + 1); return; } const f = (now) => { if (me !== run) return; const x = (now - t0) / 700, first = soft(x * 1.5), last = soft(x * 1.5 - .5); l = l0 + (i - l0) * (fwd ? last : first); r = r0 + (i + 1 - r0) * (fwd ? first : last); draw(l, r); if (x < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }; })();   // the edge in front leaves first, the other one catches up
  $('#year').textContent = new Date().getFullYear();
  // the form goes to functions/api/contact.js, which passes it on by e-mail. If that does not work, what was written is kept, and can be sent from the visitor's own mail program
  { const send = $('.send', form), says = $('.status', form), idle = send.textContent, tell = (html, bad) => { says.innerHTML = html; says.classList.toggle('bad', !!bad); };
    form.addEventListener('submit', async (e) => { e.preventDefault(); if (send.disabled) return; const d = Object.fromEntries(new FormData(form)); let ok = false; send.disabled = true; send.textContent = 'Sending…'; tell('');
      try { const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d), signal: AbortSignal.timeout(15000) }); ok = r.ok && (await r.json()).ok === true; } catch { /* no answer */ }
      send.disabled = false; send.textContent = idle; if (ok) { form.reset(); form.classList.add('sent'); tell('<b>Thank you. Your message has been sent.</b> I will reply to you by email.'); says.tabIndex = -1; says.focus({ preventScroll: true }); return; }
      const mail = `${$('#mail').href}?subject=${encodeURIComponent(`Enquiry from ${d.name}`)}&body=${encodeURIComponent(`${d.message}\n\n${d.name}\n${d.email}`)}`; tell('The message could not be sent. <a>Send it from your email program</a> instead.', true); $('a', says).href = mail; says.scrollIntoView({ block: 'nearest', behavior: 'instant' }); }); }
  // the menu of a small window
  { const b = $('.top .menu'), set = (v) => { root.classList.toggle('menu-open', v); b.setAttribute('aria-expanded', v); b.setAttribute('aria-label', v ? 'Close menu' : 'Menu'); }; b.addEventListener('click', () => set(!root.classList.contains('menu-open'))); navs.forEach((a) => a.addEventListener('click', () => set(false))); $('.brand').addEventListener('click', () => set(false)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { set(false); b.focus(); } }); matchMedia('(min-width: 901px)').addEventListener('change', () => set(false)); }
  const flat = (why) => { console.warn('[peak] The 3D stage could not start.', why || ''); root.classList.add('flat'); };
  if (Q.has('at')) document.getElementById(Q.get('at'))?.scrollIntoView({ behavior: 'instant' });

  /* ---------- the stage ---------- */
  const DEVICE = { jet: 1, drone: 2, radio: 3, car: 4, speaker: 5, mark: 6, board: 7, heli: 8 }, isDevice = secs.map((s) => s.classList.contains('device')), lastDevice = isDevice.lastIndexOf(true);
  let F; try { F = await INK({ canvas: $('#stage'), still, ...cfg.ink, uniforms: { eye: { value: null }, aimAt: { value: null }, rim: { value: 7 }, live: { value: 0 }, trip: { value: 0 }, list: { value: 0 }, ...(cfg.ink?.uniforms || {}) }, head: `uniform vec3 eye, aimAt; uniform float rim, live, trip, list; ${cfg.ink?.head || ''}`,
    field: cfg.ink?.field || 'float field(vec3 w, vec2 s, float o) { float d = eye.z - w.z; return smoothstep(rim + 1.4 + o * .7, rim + o * .6, d + wave(w * 2.) * .35) * smoothstep(.2, .75, d); }' }); } catch (e) { flat(e); return; }
  const { V, S, cl, ease, mix, THREE } = F, FOV = cfg.fov || 38, TAN = Math.tan(FOV * Math.PI / 360), tall = () => F.cam.aspect < 1; S.eye.value = F.cam.position; S.aimAt.value = V(0, 0, -9); F.cam.fov = FOV; F.cam.updateProjectionMatrix();
  const SW = cfg.swarm || {}, N = SW.count || (innerWidth < 860 ? 50000 : 150000), NF = 24000;
  // two more shapes, for the two lab projects without a model
  const R = Math.random; F.FORMS.skate = () => { const q = R(); if (q < .62) { const x = (R() * 2 - 1) * 1.15, w = .27 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, Math.abs(x) - .85) / .3, 2))), e = R() < .5; return [x, .06 + Math.pow(Math.max(0, Math.abs(x) - .75), 2) * .9 + (e ? 0 : -.03), e ? (R() < .5 ? -w : w) : (R() * 2 - 1) * w]; } const s = R() < .5 ? -1 : 1, z = R() < .5 ? -1 : 1; if (q < .92) { const a = R() * 6.283, r = R() < .6 ? .13 : .13 * Math.sqrt(R()); return [s * .72 + Math.cos(a) * r, -.19 + Math.sin(a) * r, z * (.17 + R() * .1)]; } return [s * .72 + (R() - .5) * .08, -.19 + R() * .2, (R() * 2 - 1) * .2]; };
  F.FORMS.map = () => { if (R() < .22) { const a = R() * 6.283, t = R(); return t < .7 ? [.18 + Math.cos(a) * .2, .72 + Math.sin(a) * .2, .1] : [.18 + Math.cos(a) * .2 * (1 - (t - .7) / .3) * .8, .62 - (t - .7) / .3 * .5, .1]; } const gx = Math.floor(R() * 6), gy = Math.floor(R() * 5), e = R() < .55, u = R(), v = R(), s = R() < .5; const x = e ? (s ? u : Math.round(u)) : u, y = e ? (s ? Math.round(v) : v) : v; return [(-1.1 + gx * .38 + x * .3) + (gy - 2) * .16, -.62 + (gy + y * .8) * .22, (gy + y) * -.25]; };

  // What runs between the parts: every link is a path of 64 points in a row of a picture, kept up to date while the
  // device comes apart. `flow` is how far the points have gone over to the links; some keep to them always (`share`).
  // The spare numbers of a row say what the link carries: length, colour, width, speed, what, KIND, wait, every, takes.
  const KIND = { message: 0, air: 1, bits: 2, can: 3, picture: 4, phases: 5, lane: 6, pulses: 7, i2s: 8, mil1553: 9, sound: 10, rings: 11, charge: 12 }, LANES = { c: 1, f: 1, p: 2, e: 3, j: 4, i: 5 }, ROWS = 48, LEN = 64, paths = new Float32Array(ROWS * LEN * 4), pathTex = new THREE.DataTexture(paths, LEN, ROWS, THREE.RGBAFormat, THREE.FloatType), who = new Float32Array(256 * 2 * 4), whoTex = new THREE.DataTexture(who, 256, 2, THREE.RGBAFormat, THREE.FloatType); let links = null, linksOf = null;
  const FLOW = `uniform highp sampler2D tPath, tWho; uniform float flow, share, selH, selK;
      float rowOf(float sd, int y) { return texelFetch(tWho, ivec2(int(fract(sd * 5171.3) * 255.99), y), 0).r; }
      float info(float row, int i) { return texelFetch(tPath, ivec2(i, int(row)), 0).a; }
      vec3 along(float row, float l) { float x = clamp(l, 0., .9999) * 63.; return mix(texelFetch(tPath, ivec2(int(x), int(row)), 0).xyz, texelFetch(tPath, ivec2(int(x) + 1, int(row)), 0).xyz, fract(x)); }
      // One point on a link. How it moves is what the link carries (KIND); kA is its opacity, kZ its size next to the dust.
      float kA = 1., kZ = 1., kW = 0., gHue = .5;   // …kW: how near to white (on a dark board); gHue: the point's place on the colour scale
      float dice(float i) { return fract(sin(i * 12.9898) * 43758.5453); }
      vec3 link(float row, float b, float c, float sd) {
        float len = max(info(row, 0), .02), th = info(row, 2), speed = info(row, 3), w = info(row, 4), every = max(info(row, 7), .1), takes = max(info(row, 8), .05), r1 = fract(sd * 911.), r2 = fract(sd * 1733.), r3 = fract(sd * 2917.), v = now * speed, l = b; int kind = int(info(row, 5) + .5); kA = 1.; kZ = 1.; kW = 0.; vec2 off = vec2(0.);
        mat3 D = transpose(mat3(mD)); vec3 R1 = normalize(D * vec3(1., 0., 0.)), Up = normalize(D * vec3(0., 1., 0.)), To = normalize(D * vec3(0., 0., 1.));
        // the lanes of a board: the light on each kind of link has its own rhythm
        if (kind == 6) { float s = l * len - v + row * .137, q, on = 0.;
          if (w < 1.5) on = smoothstep(.0, .12, fract(s / .062)) * step(fract(s / .062), .5);                             // CPRI: a steady stream
          else if (w < 2.5) { q = fract(s / .26); on = step(q, .66) * step(fract(q / .22), .72); }                         // PCIe: packets in bursts
          else if (w < 3.5) on = step(fract(s / .20 + .3 * dice(row)), .58);                                              // Ethernet: long frames with gaps
          else if (w < 4.5) on = pow(fract(s / .17), 2.5);                                                                // SERDES to the radio: always on
          else { q = fract(s / .26); on = step(q, .70) * step(fract(q / .0875), .55); }                                   // I2C: eight slow bits at a time
          kA = (th < .009 ? .30 : .16) + .66 * on; kZ = .95 + .45 * on; kW = th < .009 ? on * .78 : 0.; return along(row, l) + (vec3(r1, r2, r3) - .5) * .0055; }
        // through the air: arcs that leave an aerial, or close in on one (w: which end is in the air)
        if (kind == 1) { bool comes = w > 0.; vec3 at = along(row, comes ? 1. : 0.), d = along(row, comes ? 0. : 1.) - at; d -= To * dot(d, To); float R0 = length(d), n = max(2., floor(R0 / .15 + .5)); d /= max(R0, .001); vec3 e = cross(To, d); float q = fract((floor(b * n) + .5) / n + (comes ? -v : v) / R0), g = (c * 2. - 1.) * th; kA = .85 * smoothstep(1., .45, q) * smoothstep(.02, .16, q) * smoothstep(1., .80, abs(c * 2. - 1.)); kZ = 1.05; return at + (d * cos(g) + e * sin(g)) * (q * R0 + (r2 - .5) * .006); }
        // rings that leave the cone of a loudspeaker, or lie flat round a radar that looks all the way round (w)
        if (kind == 11) { float n = 4., q = fract((floor(b * n) + .5) / n + v / .6), g = c * 6.2832; kA = .62 * pow(1. - q, 1.4) * smoothstep(0., .10, q); if (w > 0.) return along(row, 0.) + vec3(cos(g), 0., sin(g)) * (th + q * .30 + (r2 - .5) * .006); return along(row, 0.) + vec3(cos(g), sin(g), 0.) * (th + q * .52 + (r2 - .5) * .008) + vec3(0., 0., .05 + .10 * q); }
        // which message this point belongs to, how long ago it left, and how far it has come
        float many = ceil((takes + .7) / every), slot = floor(fract(sd * 4409.7) * many), t = mod(now - info(row, 6), every) + slot * every, no = floor((now - info(row, 6)) / every) - slot, head = t / takes, side = step(.5, r2) * 2. - 1.; bool talks = kind == 0 || kind == 2 || kind == 3 || kind == 7;
        if (talks && r1 < .06) { float q = (t - takes) / .7, g = c * 6.2832; kA = q < 0. || q > 1. ? 0. : .9 * (1. - q); return along(row, 1.) + (R1 * cos(g) + Up * sin(g)) * (.014 + .065 * sqrt(max(q, 0.))); }   // it arrives
        if (kind != 5 && kind != 8 && kind != 10 && r1 < .36) { float g = c * 6.2832; off = vec2(cos(g), sin(g)) * .0026; if (kind == 3) off.x += side * .0045; kA = (kind == 4 ? .20 : .36) * smoothstep(0., .04, l) * smoothstep(1., .96, l); kZ = .9; }   // the line itself, always there
        else if (kind == 0) { float q = pow(c, 1.5), g = r3 * 6.2832; l = head - .24 * q / len; off = vec2(cos(g), sin(g)) * sqrt(r2) * .010 * (1. - .8 * q); kA = .95 * pow(1. - q, 1.3); kZ = 1.1 + .4 * (1. - q); }
        else if (kind == 7) { float x = c * 3., i = floor(x), lv = step(fract(x), .5); if (r3 < .42) { x = i + (r2 < .5 ? 0. : .5); lv = fract(r2 * 2.); } l = head - x * .058 / len; off.x = lv * .034; kA = .92; }   // three short square pulses
        else if (kind == 2 || kind == 9) { float n = kind == 2 ? 16. : 10., long1 = kind == 2 ? .36 : .30, x = b * n, i = floor(x), one = step(.5, dice(i + no * 17.)), h = kind == 2 ? .375 + .375 * one : .5, lv = step(fract(x), h); bool back = kind == 9 && r3 > .5; if (back) { head = (t - takes - .35) / takes; one = step(.5, dice(i + no * 31. + 5.)); }
          if (kind == 9) lv = abs(one - step(.5, fract(x))); if (r2 < .34) { x = i + (kind == 9 ? .5 : r2 < .17 ? 0. : h); lv = c; }
          l = head - x / n * long1 / len; if (back) l = 1. - l; off.x = kind == 2 ? lv * .026 : (lv - .5) * .030; kA = .9; }   // DSHOT: long and short pulses; MIL-STD-1553: a command, and the answer
        else if (kind == 3) { float x = b * 22., i = floor(x), a0 = step(.5, dice(i + no * 13.)), a1 = i < 1. ? 0. : step(.5, dice(i - 1. + no * 13.)), a = a0; if (r3 < .30) { x = i; a = mix(a0, a1, c); } l = head - x / 22. * .44 / len; off.x = side * (.0045 + .0165 * a); kA = .9; }   // CAN: two wires that part for every zero
        else if (kind == 5) { float i = floor(r2 * 3.), e = smoothstep(0., .22, l) * smoothstep(1., .88, l), p = pow(.5 + .5 * sin(l * len * 20. - now * 8. + i * 2.0944), 3.); off.x = (i - 1.) * .017 * e + (r3 - .5) * .004; kA = (.24 + .70 * p) * smoothstep(.02, .22, l); kZ = .95 + .5 * p; }   // a motor: three wires, one after the other
        else if (kind == 8) { float i = floor(r2 * 3.), per = i < 1. ? .052 : i < 2. ? .104 : .31, x = l * len / per - v / per, lv = i > .5 && i < 1.5 ? step(.5, dice(mod(floor(x), 97.))) : step(.5, fract(x)); if (r3 < .32) { float k = i > .5 && i < 1.5 ? 1. : 2.; x = floor(x * k) / k; l = (x * per + v) / len; lv = c; if (l < 0.) l = b; } off.x = ((1. - i) * .050 + (lv - .5) * .028) * smoothstep(0., .10, l) * smoothstep(1., .90, l); kA = .85; kZ = .95; }   // I2S: the clock, the data, left and right
        else if (kind == 10) { float per = .105, x = l * len / per - now * 3.2, i = floor(x), on = .5 + .34 * sin(i * .62), lv = step(fract(x), on); if (r3 < .36) { x = i + (r2 < .5 ? 0. : on); lv = c; l = (x + now * 3.2) * per / len; } off.x = (lv - .5) * .056 * smoothstep(0., .08, l) * smoothstep(1., .92, l); kA = .88; }   // the sound as a digital amplifier sends it: square pulses, wide and narrow in turn
        else if (kind == 12) { float n = max(2., floor(len / .085)), g = c * 6.2832, q = sqrt(r3) * .0085; l = fract((floor(b * n) + .5) / n + v * .35 / len) + cos(g) * q / len; off.x = sin(g) * q; kA = .8; }   // a battery: slow and even
        else if (kind == 4) { float n = max(1., floor(len / .40 + .5)), i = floor(r2 * n), on = 1.; l = fract((i + .5) / n + v / len); vec2 g; if (w > 2.5 && w < 3.5) l = 1.; float grow = w > 2.5 && w < 3.5 ? 1. : smoothstep(0., .14, l) * smoothstep(1., .86, l);
          if (w > 2.5 && w < 3.5) { float m = mod(no, 4.), a = c * 6.2832, age = clamp(t / every, 0., 1.); if (r3 < .42) g = vec2(cos(a), sin(a)); else if (r3 < .56) { g = vec2(cos(a), sin(a)) * .5; on = .45; } else if (r3 < .70) { g = r3 < .63 ? vec2(b * 2. - 1., 0.) : vec2(0., b * 2. - 1.); on = .35; } else { float k = m < .5 ? 2.36 : m < 1.5 ? .78 : m < 2.5 ? 3.93 : 5.50; g = vec2(cos(k), sin(k)) * .66 + vec2(cos(a), sin(a)) * .17 * sqrt(b); on = 1.1 * (1. - age * age); } kA = .85 * on; return along(row, 1.) + (R1 * g.x + Up * g.y) * .088; }   // the warning display: which corner the radar is seen from
          if (r3 < .34) { g = c < .6 ? vec2(b * 2. - 1., c < .3 ? -1. : 1.) : vec2(c < .8 ? -1. : 1., b * 2. - 1.); }
          else if (w > 3.5) { float k = floor(c * 4.); g = vec2(-.78 + b * (k < 1. ? 1.0 : k < 2. ? 1.35 : k < 3. ? .75 : 1.05), .55 - k * .36 + (fract(c * 4.) - .5) * (k > 2.5 ? .20 : .07)); on = .9; }
          else if (w > 1.5 && r3 < .72) { float k = c < .7 ? step(.35, c) * 2. - 1. : 0., y = k == 0. ? (floor(b * 3.) + .5) / 3. : b, turn = .55 * sin(now * .7) * y * y; g = vec2((k == 0. ? (c - .7) / .15 - 1. : k) * (.72 - .40 * y) + turn, -.92 + 1.35 * y); }
          else { g = vec2(b * 2. - 1., 0.); float hill = .12 + .20 * sin(g.x * 2.4 + 1. + i * 1.3 - now * .5) + .08 * sin(g.x * 6. + i); g.y = r3 < .50 ? hill : mix(-1., hill, c); on = r3 < .50 ? .9 : w > 1.5 ? .10 : .28; }
          kA = .92 * on * grow; return along(row, l) + (R1 * g.x * .098 + Up * g.y * .062) * (.30 + .70 * grow) + To * .02; }   // whole pictures: as the camera sees it, with parking lines drawn in, or lines of text
        if (l < 0. || l > 1.) kA = 0.;
        vec3 T = normalize(along(row, min(l + .02, .9999)) - along(row, max(l - .02, 0.)) + 1e-5), N = cross(To, T); N = dot(N, N) < .01 ? Up : normalize(N); if (dot(N, Up) < 0.) N = -N; return along(row, l) + N * off.x + cross(T, N) * off.y; }
      float onLink(float sd) { return smoothstep(0., 1., clamp(flow * 1.6 - fract(sd * 337.) * .6, 0., 1.)); } bool keeps(float sd) { return fract(sd * 191.7) < share; }`;
  const HELP = `uniform float on, wide, reach, pool; uniform int mode; uniform mat4 mD; uniform vec4 hubs[4]; uniform vec3 here, tip; ${FLOW}`;
  const WORK = `vec3 work(float a, float b, float c, float sd) {
        if (mode == 1) { float r = fract(floor(a * 6.) / 6. + now * .13) * 1.7 * reach, q = (floor(b * 6.) + .5 + (fract(sd * 9177.) - .5) * .22) / 6., th = q * .56, ph = c * 6.283; return tip + r * (cos(th) * vec3(.9958, -.0921, 0.) + sin(th) * (cos(ph) * vec3(.0921, .9958, 0.) + sin(ph) * vec3(0., 0., 1.))); }
        if (mode == 2) { vec4 h = hubs[int(a * 3.999)]; float l = fract(b + now * .55), g = c * 6.283 + (now * 7. - l * 5.) * h.w, r = .30 * sqrt(fract(sd * 97.)) + l * .1; return vec3(h.x + cos(g) * r, h.y - l * 1.15, h.z + sin(g) * r); }
        if (mode == 3) { float r = fract(floor(a * 7.) / 7. + now * .11) * 1.9 * reach, th = acos(1. - b * .42), ph = c * 6.283; return vec3(sin(th) * cos(ph) * r, .15 + sin(th) * sin(ph) * r, .1 + cos(th) * r); }
        if (mode == 4) { if (a < .5) { float l = fract(b + now * .16); return vec3(mix(-.86, .8, l), -.22 + .02 * sin(l * 40.), (c - .5) * .10 + .03); } float r = fract(floor(b * 8.) / 8. + now * .14), w = (c * 2. - 1.) * .42, h = (fract(sd * 9177.) - .5) * .42; if (fract(sd * 311.) < .5) { w = floor(w * 9.52 + .5) / 9.52; } else { h = floor(h * 7.14 + .5) / 7.14; } return vec3(-.92 - r * .9 * reach, .22 - r * .30 + h * (.1 + r * 1.5), w * (.2 + r * 1.7)); }
        if (mode == 5) { float l = fract(floor(a * 4.) / 4. + now * .10), ph = c * 6.283, r = .12 + l * 1.0 * reach + (fract(sd * 9177.) - .5) * .011; return vec3(cos(ph) * r, -.05 + sin(ph) * r, .36 + l * .55); }
        if (mode == 8) { float h = c * 6.2832; if (a < .74) { float l = fract(floor(b * 6.) / 6. + now * .10), q = floor(fract(sd * 9177.) * 4.) - 1.5, beam = now * .8 - l * 1.6; if (fract(sd * 811.) < .66) h = beam + (c * 2. - 1.) * abs(c * 2. - 1.) * 1.0; float r = .10 + l * 1.24 * reach + q * .011; return tip + vec3(cos(h) * r, -.02 - .05 * l, sin(h) * r); }
          float th = .12 + .42 * sin(now * .23), near0 = smoothstep(.5, .0, abs(mod(h - th + 3.1416, 6.2832) - 3.1416)), tick = step(.5, fract(b * 2.)); h = tick > .5 ? (floor(c * 72.) + .5) / 72. * 6.2832 : h; float r = (wide < .9 ? .88 : .97) + (tick > .5 ? fract(b * 7.) * (.05 + .13 * near0) : 0.); return vec3(cos(h) * r, .06, sin(h) * r); }
        if (mode == 7) { float l = fract((floor(b * 6.) + .55 * fract(b * 6.) * fract(b * 6.)) / 6. + fract(floor(a * 13.) * .37 + step(.5, c) * .5) + now * .11), g = (floor(a * 13.) + .5) / 13. * 2. - 1., s = g > 0. ? l : 1. - l; float bend = smoothstep(.45, .55, s) * (fract(g * 7.7) - .5) * .3; return c < .5 ? vec3(mix(-.95, .95, s), .06 + .02 * c, g * .60 + bend) : vec3(g * .92 + bend, .06 + .02 * c, mix(-.64, .64, s)); }
        float l = fract(b + now * .1), ph = c * 6.283 + l * 7.; return vec3(cos(ph) * (.2 + l * .95), -.95 + l * 2.1, sin(ph) * (.2 + l * .95)); }`;
  const AGE = `float age(float a, float b) { return mode == 1 ? fract(floor(a * 6.) / 6. + now * .13) : mode == 2 ? fract(b + now * .55) : mode == 3 ? fract(floor(a * 7.) / 7. + now * .11) : mode == 4 ? (a < .5 ? .2 : fract(floor(b * 8.) / 8. + now * .14)) : mode == 5 ? fract(floor(a * 4.) / 4. + now * .10) : mode == 7 ? .25 : mode == 8 ? (a < .74 ? fract(floor(b * 6.) / 6. + now * .10) : .3) : fract(b + now * .1); }`;
  const swarm = F.cloud(N, { trail: SW.trail, steps: SW.steps, dot: SW.dot, uniforms: { push: { value: 0.16 }, loose: { value: 0.02 }, rest: { value: 1 }, dots: { value: SW.size || 1 }, words: { value: 0 }, sends: { value: 1 }, on: { value: 0 }, pool: { value: SW.pool === false ? 0 : 1 }, mode: { value: 1 }, mD: { value: new THREE.Matrix4() }, hubs: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, here: { value: V() }, tip: { value: V(1, 0, 0) }, wide: { value: 1 }, reach: { value: 1 }, tPath: { value: pathTex }, tWho: { value: whoTex }, flow: { value: 0 }, share: { value: 0 }, selH: { value: 0 }, selK: { value: 0 } },
    move: `${HELP} ${WORK} ${AGE}
      void move(inout vec3 p, float f, float sd) {
        float a = fract(sd * 71.3), b = fract(sd * 613.7), c = fract(sd * 3571.1);
        if (mode > 0) {
          vec3 low = here + vec3((a * 2. - 1.) * 3.6 * wide - wide * .5, -1.5 + .10 * sin(a * 17. + now * .8) + .06 * sin(b * 31. - now * .6) + (b - .5) * .10, (c - .5) * 2.4 + .3); vec3 from = mix(p, low, pool);
          bool own = keeps(sd); vec3 e = own ? (mD * vec4(link(rowOf(sd, 1), b, c, sd), 1.)).xyz : sd > .36 ? (mD * vec4(work(a, b, c, sd), 1.)).xyz : p + .010 * still * drift(p * 6., sd * 9.);
          float k = smoothstep(0., 1., clamp(on * 1.8 - (a * .35 + sd * .45), 0., 1.)); p = mix(from, e, k) + sin(k * 3.1416) * vec3(0., .30 * sin(a * 40.), .42 * cos(b * 30.)) * (pool * .8 + .2); if (own && k > .6) front = 1.;
          if (flow > 0.) { float j = onLink(sd); p = mix(p, (mD * vec4(link(rowOf(sd, 0), b, c, sd), 1.)).xyz, j); if (j > .5) front = 1.; } }
        if (trip > 0.) { ${SW.stream || 'float l = fract(b + now * .42), g = a * 6.283 + l * 2.2 + now * .3, r = .42 + 1.9 * pow(c, .8); vec3 q = vec3(eye.x + cos(g) * r * 1.2, eye.y + sin(g) * r, eye.z + .8 - l * 13.); q.xy += (aimAt.xy - eye.xy) / max(eye.z - aimAt.z, 1.) * (eye.z - q.z);'} float k = smoothstep(0., 1., clamp(trip * 1.7 - fract(sd * 37.) * .7, 0., 1.)); p = mix(p, q, k); if (k > .2) front = 0.; }
        ${SW.move || ''} }`,
    // fine dust: every point 1.25 px, whatever the distance, and never quite opaque. Only the stream on the way there has larger ones.
    look: `uniform float words, sends; void look(vec3 p, float f, float sd, inout vec3 c, inout float al, inout float z) {
        float a = fract(sd * 71.3), b = fract(sd * 613.7), run = step(.36, sd); vec3 q = p - mix(here, vec3(eye.xy, here.z), trip); gHue = .5 + q.x * .36 - q.y * .25 + (sd - .5) * .16; c = hue(gHue); al = ${(SW.ink ?? .62).toFixed(2)}; float far1 = max(.3, -(viewMatrix * vec4(p, 1.)).z), fine = ${(SW.grain ?? 1.25).toFixed(2)} * (.92 + .16 * fract(sd * 4409.7)) * far1 / 6.4; z = mix(fine, clamp(z * .8, 0., 1.8), smoothstep(.0, .5, trip));
        if (mode > 0) { float l = age(a, b); al *= mix(1., mix(1., smoothstep(0., .08, l) * (1. - l * l), run), on * (1. - trip)); al *= mix(1., mode == 5 ? sends * .30 * smoothstep(0., .22, l) : sends, run * on); if (run < .5) { al *= mix(.85, ${(SW.rest ?? .3).toFixed(2)}, on * (1. - trip)); }
          float j = onLink(sd) * (1. - trip), ow = keeps(sd) ? on * (1. - trip) : 0.; al *= mix(1., alpha, 1. - j); if (max(j, ow) > .01) { float row = rowOf(sd, j > .5 ? 0 : 1), h = info(row, 1), m = max(j, ow); gHue = mix(gHue, h, m); c = mix(c, mix(hue(h), vec3(.86, .97, 1.), kW), m); al = mix(al, kA, m); z = mix(z, kZ * fine, m); al *= 1. - selK * .82 * step(.02, abs(h - selH)); } }
        float d = eye.z - p.z; al *= smoothstep(.25, 1.1, d) * mix(1., smoothstep(13., 7., d), trip) * (mode > 0 ? 1. : alpha); ${SW.look || ''} { vec4 q4 = projectionMatrix * viewMatrix * vec4(p, 1.); vec2 s = q4.xy / max(q4.w, .01); al *= 1. - ${(SW.hush ?? .88).toFixed(2)} * words * (1. - trip) * ${cfg.quiet || '(asp < 1. ? smoothstep(.02, -.16, s.y) : smoothstep(-.18, -.34, s.x))'}; } }` });
  swarm.obj.renderOrder = 6; F.scene.add(swarm.obj);
  const ahead = [0, 1, 2].map(() => { const c = F.cloud(NF, { uniforms: { push: { value: 0 }, loose: { value: 0.05 }, mid: { value: V() }, span: { value: 1 }, there: { value: 1 }, dots: { value: cfg.aheadSize || 1 } }, move: 'uniform vec3 mid; uniform float there, span; void move(inout vec3 p, float f, float sd) {}', look: `void look(vec3 p, float f, float sd, inout vec3 c, inout float al, inout float z) { c = hue(.5 + (p.x - mid.x) * .4 / span - (p.y - mid.y) * .27 / span + (sd - .5) * .16); al *= there * smoothstep(.2, 1., eye.z - p.z); ${cfg.aheadLook || ''} }` }); c.U.t.value = 1; c.slot = -1; c.obj.visible = false; F.scene.add(c.obj); return c; });
  // the black dust in the air: small dots, and among them some larger ones (sd above BIG), which keep more of their size in the distance. The larger ones stay away from the menu and from the words at the foot, where they would read as bullets. Of those that would be the very smallest on the screen only some are shown
  const BIG = .94, BOX = [30, 20, 26], ND = Math.round(20000 * (cfg.dust ?? 1)), dust = ND ? F.cloud(ND, { uniforms: { push: { value: 0 }, loose: { value: 0 }, dots: { value: 1.3 }, sway: { value: new THREE.Vector2() }, words: { value: 0 }, text: { value: new THREE.Vector4(0, 9, 0, 0) }, text2: { value: new THREE.Vector4(0, 9, 0, 0) } },
    move: `uniform vec2 sway; uniform float words; void move(inout vec3 p, float f, float sd) { vec3 L = vec3(${BOX.map((v) => v.toFixed(1))}); p += .10 * still * drift(p * .7, sd * 9.); p.xy = eye.xy - sway * vec2(.16, -.12) + mod(p.xy - eye.xy + L.xy * .5, L.xy) - L.xy * .5; p.z = eye.z - mod(eye.z - p.z, L.z); float d = eye.z - p.z; p.xy += vec2(-sway.x, sway.y) * .9 / (1. + d * .35); }`,
    look: `uniform vec4 text, text2; void look(vec3 p, float f, float sd, inout vec3 c, inout float al, inout float z) { float d = eye.z - p.z; vec4 q = projectionMatrix * viewMatrix * vec4(p, 1.); vec2 s = q.xy / max(q.w, .01); c = vec3(.043, .047, .07); al = .6 * smoothstep(26., 15., d) * smoothstep(1.2, 3.6, d); if (sd > ${BIG}) { z = 4.4 + 4.2 * fract(sd * 171.3); al *= smoothstep(.92, .82, s.y) * mix(1., smoothstep(-.72, -.5, s.y), words); } z *= smoothstep(0., 5., d); { float far = 6.4 / -(viewMatrix * vec4(p, 1.)).z, s = z * (sd > ${BIG} ? pow(far, .4) : far); al *= mix(step(fract(sd * 57.3), .3), 1., smoothstep(1.2, 1.8, s)); z = clamp(s, 1.3, 10.) / far; } al *= 1. - .72 * words * ${cfg.quiet || '(asp < 1. ? smoothstep(.0, -.2, s.y) : smoothstep(-.18, -.36, s.x))'}; { vec2 e = abs(s - text.xy) - text.zw; al *= 1. - .94 * words * smoothstep(.10, .0, max(e.x, e.y)); } { vec2 e = abs(s - text2.xy) - text2.zw; al *= 1. - .94 * words * smoothstep(.10, .0, max(e.x, e.y)); } ${cfg.dustLook || ''} }` }) : null;
  // black specks next to letters look like full stops: where the words of a stop are, the dust fades away
  const hush = (s) => { if (!dust) return; const t = s.getBoundingClientRect(), W = innerWidth, H = innerHeight, wide = s.classList.contains('wide') && s !== secs[work.at], b = $$(':scope > :is(.who, h1, h2, .lede, .offer, .ctl, .choice, form)', s).map((e) => e.getBoundingClientRect()); if (!b.length) return; const x0 = Math.min(...b.map((q) => q.left)), x1 = Math.max(...b.map((q) => q.right)), y0 = Math.min(...b.map((q) => q.top)) - t.top, y1 = wide ? H : Math.max(...b.map((q) => q.bottom)) - t.top; const foot = $$(':scope > :is(.rows, .model)', s).map((e) => e.getBoundingClientRect()).filter((e) => e.width), q = $('.ring, .steps', s)?.getBoundingClientRect() || (foot.length && { left: Math.min(...foot.map((e) => e.left)), right: Math.max(...foot.map((e) => e.right)), top: Math.min(...foot.map((e) => e.top)), bottom: Math.max(...foot.map((e) => e.bottom)), get width() { return this.right - this.left; }, get height() { return this.bottom - this.top; } }), c = s === secs[RS] && ringAt.now; if (q && c?.half) dust.U.text2.value.set(2 * c.x / W - 1, 1 - 2 * c.y / H, 2 * c.half / W, 2 * (c.R + 60) / H); else if (q) dust.U.text2.value.set((q.left + q.right) / W - 1, 1 - (q.top + q.bottom - 2 * t.top) / H, q.width / W, q.height / H); else dust.U.text2.value.set(0, 9, 0, 0); dust.U.text.value.set((x0 + x1) / W - 1, 1 - (y0 + y1) / H, (x1 - x0) / W, (y1 - y0) / H); };
  if (dust) { const d = F.shape(ND, () => BOX.map((v) => R() * v)), sd = dust.obj.geometry.attributes.sd.array, C = [10, 7, 9]; let b = 0;
    for (let i = 0; i < ND; i++) if (sd[i] > BIG) { const c = b++ * 211 % 630; [c % 10, (c / 10 | 0) % 7, c / 70 | 0].forEach((v, q) => { d.p[i * 3 + q] = (v + .5 + (R() - .5) * .7) / C[q] * BOX[q]; }); }   // the larger ones are spread evenly, one in each part of the room
    dust.to(d, d); dust.obj.renderOrder = 4; F.scene.add(dust.obj); }

  /* ---------- the ring round the jet, at the stop after the first page ---------- */
  // js/ring.js draws it. On the way there the dust gathers round the jet; once there the circle is drawn (WAIT), and then the
  // iterations: at its station each says what AI does, and then what the engineer does. WAIT, EACH and SHUT are seconds. When
  // you leave, the ring widens and fades. Without motion it goes from one iteration to the next at once.
  const ring = (() => {
    const WAIT = 1.3, EACH = 3.2, SHUT = 5, FADE = .7, ALL = WAIT + RING.N * EACH + SHUT, under = RING.layer(), rows = $$('.ring li', secs[RS]), n = innerWidth < 860 ? 22000 : 70000, m = new THREE.Matrix4(), q = new THREE.Quaternion(), turn1 = new THREE.Euler(); let t = 0, gone = true, said = '';
    const cloud = F.cloud(n, { uniforms: { push: { value: .10 }, loose: { value: .022 }, mid: { value: V() }, rad: { value: 1 }, there: { value: 1 }, past: { value: new THREE.Vector2() }, holes: { value: 0 } }, move: 'uniform vec3 mid; uniform float rad, there, holes; uniform vec2 past; void move(inout vec3 p, float f, float sd) {}', look: `void look(vec3 p, float f, float sd, inout vec3 c, inout float al, inout float z) { vec3 q = (p - mid) / rad; c = hue(.5 + q.x * .30 - q.y * .21 + (sd - .5) * .14); al = .58 * there * (1. - past.y * smoothstep(0., .16, past.x - mod(atan(q.x, q.y), 6.28319)) * (1. - smoothstep(1.015, 1.045, length(q.xy)))); { float w = mod(atan(q.x, q.y) + ${(Math.PI / RING.N).toFixed(5)}, ${(Math.PI * 2 / RING.N).toFixed(5)}) - ${(Math.PI / RING.N).toFixed(5)}, r = length(q.xy) - 1.; al *= mix(1., smoothstep(.036, .044, sqrt(w * w + r * r)), holes); } z = 1.25 * (.92 + .16 * fract(sd * 4409.7)) * max(.3, -(viewMatrix * vec4(p, 1.)).z) / 6.4; }` }), points = F.shape(n, RING.dust); cloud.to(points, points); cloud.obj.visible = false; F.scene.add(cloud.obj);
    const say = (k, half) => { const now = `${k} ${half}`; if (now === said) return; said = now; rows.forEach((e, j) => { e.classList.toggle('on', j === k); e.classList.toggle('both', j === k && half); e.classList.toggle('done', j < k); }); };
    return { c: under.c, frame(T, dt, lx, ly) {
      under.clear(); const d = T - RS, away = d < 0 ? RING.step(.02, .62, -d) : RING.step(0, .42, d), al = 1 - away; cloud.obj.visible = al > .004; if (al <= .004) { gone = true; return; } if (gone) { t = 0; gone = false; } if (still || Math.abs(d) < .05) t = (t + dt) % ALL;
      const x0 = Math.max(0, (t - WAIT) / EACH), k = Math.min(RING.N - 1, Math.floor(x0)), f = x0 - k, x = still ? (f > 1 ? RING.N + 1 : k + .999) : x0, over = still ? 1 : 1 - RING.step(ALL - FADE, ALL - .05, t); say(still || x0 > 0 ? k : -1, still || f > RING.LAG + .04);
      const w = ringAt.now, r = 1 / JET * (1 + away * (d < 0 ? 1.1 : .7)), at = V(pos[RS].x, pos[RS].y + w.low / JET, pos[RS].z); m.compose(at, q.setFromEuler(turn1.set(ly * .16, lx * .22, 0)), V(r, r, r)); cloud.U.mA.value.copy(m); cloud.U.mB.value.copy(m); cloud.U.mid.value.copy(at); cloud.U.rad.value = r; cloud.U.there.value = al; cloud.U.loose.value = .022 + away * .5;
      F.cam.updateMatrixWorld(); const E = new THREE.Matrix4().multiplyMatrices(F.cam.projectionMatrix, F.cam.matrixWorldInverse).multiply(m).elements, cx = innerWidth / 2, cy = under.c.clientHeight / 2, R = r / ((F.cam.position.z - at.z) * TAN) * cy;
      cloud.obj.geometry.setDrawRange(0, Math.round(n * Math.min(1, (R / r * (1 / JET) / (n > 30000 ? 270 : 150)) ** 1.6)));   // as dense in a small ring as in a large one
      const now = RING.at(x), to = RING.head(now); cloud.U.past.value.set(to > 0 ? to + .16 : 0, over); cloud.U.holes.value = still ? 1 : RING.step(.6, 1.1, t) * over * al;   // no dust on the black line, nor in the stations
      RING.draw(under.pen(), (a, out) => { const u = Math.sin(a) * (1 + out), v = Math.cos(a) * (1 + out), d = E[3] * u + E[7] * v + E[15]; return [cx + (E[0] * u + E[4] * v + E[12]) / d * cx, cy - (E[1] * u + E[5] * v + E[13]) / d * cy]; }, now, { R, al: al * over, grow: still ? 1 : t / (WAIT - .2) }); } };
  })();

  /* ---------- the process: four steps ---------- */
  // The drone goes through the four steps. It runs by itself, EACH seconds a step, until the
  // visitor picks one (then it stays there). frame() gives the step, or -1 away from the stop: 0 a drawing in points, 1 the
  // parts come together, 2 a line tests it, 3 it flies.
  const work = (() => {
    const EACH = 4.4, at = secs.findIndex((s) => $('.steps', s)), s = secs[at], items = $$('.steps li', s), beam = document.createElement('div'); beam.className = 'beam'; beam.setAttribute('aria-hidden', 'true'); $('#stage').after(beam); let i = 0, f = 0, stay = false, said = -1;
    const say = () => { if (i === said) return; said = i; items.forEach((e, k) => { e.classList.toggle('on', k === i); e.classList.toggle('done', k < i); }); };
    items.forEach((e, k) => $('button', e).addEventListener('click', () => { i = k; f = 0; stay = true; say(); })); say();
    return { at, get f() { return f; }, view: (t) => ({ x: 0, y: low.matches ? -.06 : t ? -.02 : .05, size: low.matches ? .46 : t ? .34 : .60, rx: -.18, reach: .4, ...(t ? { wait: { x: .60, y: .66, size: .085 } } : {}) }), frame(T, dt) {
      const d = Math.abs(T - at), k = 1 - RING.step(.02, .46, d); if (d > .5) { if (d > .9) { i = 0; f = 0; stay = false; say(); } beam.style.opacity = 0; return -1; }
      if (still) f = stay && i !== 1 ? 1 : .4; else if (d < .05) { f += dt / EACH; if (f >= 1) { if (stay) f = 1; else { f = 0; i = (i + 1) % items.length; say(); } } } s.style.setProperty('--f', stay || still ? 1 : f);
      const w = W[at], u = w.size * innerHeight / 2, y = (1 - w.y) * innerHeight / 2 + (still ? 0 : -Math.cos(f * Math.PI * 3)) * u * (NIGHT.on ? .36 : .62); beam.style.opacity = i === 2 ? k * RING.step(0, .06, f) * (stay ? 1 - RING.step(.94, 1, f) : 1) : 0; beam.style.width = `${u * 2.3}px`; beam.style.transform = `translate(${((w.x + 1) * innerWidth / 2 - u * 1.15).toFixed(1)}px, ${(y + lowered).toFixed(1)}px)`; return i; } };
  })();

  /* ---------- the devices ---------- */
  const D = {}, near = {}, far = {}, load = {}, get = (k) => (load[k] ||= (async () => { if (DEVICE[k]) { const d = await F.device(k); d.obj.visible = false; F.scene.add(d.obj); near[k] = d.sample(N, 0.85); far[k] = d.sample(NF, 0.8); D[k] = d; if (k === 'drone') d.parts.filter((p) => /^prop_(f|r)[lr]$/.test(p.name)).forEach((p, i) => swarm.U.hubs.value[i].set(p.mid.x, p.mid.y, p.mid.z, /fl|rr/.test(p.name) ? 1 : -1)); } else { near[k] = F.form(N, k); far[k] = F.form(NF, k); } })());
  // Where the ring stands at its stop, in pixels: in the middle, under the words of the page. In a large window the words
  // of the ring stand round it, each at its station; in a small one they stand below it. In a very low one (a phone on its
  // side) the ring is beside the words of the page. JET: how large the jet is in it.
  const JET = .86, around = matchMedia('(min-width: 901px) and (min-height: 561px)'), low = matchMedia('(min-width: 600px) and (max-height: 560px)'), ringAt = () => { const s = secs[RS], W = innerWidth, H = innerHeight, side = parseFloat(getComputedStyle($('.top')).paddingRight), nav = $('.top').offsetHeight, o = $$(':scope > :is(h2, .lede)', s).pop(), list = $('.ring', s), li = $$('li', list), big = around.matches, b = low.matches;
    const top = b ? nav + 4 : o.offsetTop + o.offsetHeight + (big ? Math.min(44, H * .034) : 14), foot = H - (big ? nav * .92 : 14 + list.offsetHeight + 12), x = b ? W * .73 : W / 2, wide = big ? Math.max(...li.map((e) => e.offsetWidth)) : 0, tall = big ? li[0].offsetHeight : 0;
    // up, down: how far everything reaches above and below the middle of a ring of this size
    const out1 = Math.max(...RING.CUT.map((a) => Math.sin(a))), low1 = Math.max(...RING.CUT.map((a) => -Math.cos(a))), up = (R) => Math.max(R * 1.18, big ? R + 8 + tall : 0), down = (R) => Math.max(R * 1.13, big ? (R + 22) * low1 + tall * .86 : 0); let R = Math.min(H * .29, big ? (W / 2 - side - wide - 6) / out1 - 22 : ((b ? W - x : W / 2) - 10) / 1.18); while (R > 60 && up(R) + down(R) > foot - top) R -= 1;
    const y = top + Math.max(0, foot - top - up(R) - down(R)) * .35 + up(R); s.style.setProperty('--x', `${x}px`); s.style.setProperty('--y', `${y}px`); s.style.setProperty('--r', `${R}px`);
    li.forEach((e, i) => { const a = RING.CUT[i + 1]; e.style.setProperty('--sx', `${x + Math.sin(a) * (R + 22)}px`); e.style.setProperty('--sy', `${y - Math.cos(a) * (R + 22)}px`); }); return { x, y, R, low: .05, half: big ? R + 28 + wide : 0 }; };
  const VIEW = (i, id) => { const t = tall(), a = F.cam.aspect, w = { x: t ? 0 : isDevice[i] || i < J ? .40 : .46, y: t ? .42 : 0, size: t ? .40 : .62, rx: 0, ry: 0, rz: 0, ...(cfg.view ? cfg.view(leg(i), id, t, a, isDevice[i]) : {}) }; w.wait = { x: t ? .3 : .52, y: .62, size: .17, ...(w.wait || {}) }; if (t) w.size = Math.min(w.size, a * .92);
    // the first page: the jet stands under the words
    if (!i) { const el = $('.offer', secs[0]), H = innerHeight, top = 1 - 2 * (el.offsetTop + el.offsetHeight + Math.max(24, H * .08)) / H; w.size = Math.max(.2, Math.min(w.size, (top + .76) / 1.04)); w.y = Math.min(w.y, top - .40 * w.size); if (low.matches) Object.assign(w, { x: .44, y: -.02, size: .56, reach: .20, wait: { x: -.09, y: .70, size: .085 } }); }
    // a phone on its side: every device stands beside its words
    else if (isDevice[i] && low.matches) Object.assign(w, { x: .47, y: -.04, size: .50 });
    // the process: in the middle, in front of the word
    if (i === work.at) Object.assign(w, work.view(t));
    // from here on it is dark, and nearer (js/night.js)
    { const q = NIGHT.view(secs[i].id, t); if (q) Object.assign(w, q, { wait: { ...w.wait, ...(q.wait || {}) } }); }
    // and here in its ring
    if (i === RS) { const q = ringAt.now = ringAt(); w.x = 2 * q.x / innerWidth - 1; w.y = 1 - 2 * (q.y + q.low * q.R) / innerHeight; w.size = q.R * JET / (innerHeight / 2); w.wait = low.matches ? { x: -.09, y: .70, size: .085 } : { x: .66, y: .30, size: .12 }; } return w; };
  let W = [], pos = [], eyes = [], way = []; const plan = () => {
    W = secs.map((_, i) => VIEW(i, stops[i])); let z = 0; pos = W.map((w, i) => { const dist = 1 / (w.size * TAN); const g = leg(i); if (g > 1) z -= dist + 3.6; return V(g > 1 ? Math.sin(g * 1.7) * 1.3 : 0, g > 1 ? Math.sin(g * 2.1) * 0.6 : 0, z); });
    eyes = W.map((w, i) => { const d = 1 / (w.size * TAN), h = d * TAN; return V(pos[i].x - w.x * h * F.cam.aspect, pos[i].y - w.y * h, pos[i].z + d); });
    way = eyes.map((e, i) => { const b = eyes[i + 1]; if (!b) return null; if (i < J) return new THREE.LineCurve3(e, b); const m = e.clone().lerp(b, .5); m.x += (leg(i) % 2 ? .22 : -.22); m.y += .10; return new THREE.CatmullRomCurve3([e, m, b], false, 'centripetal'); }); }; F.size(plan);
  const spot = (j, i = j - 1) => { const e = eyes[i], q = W[i].wait, h = (e.z - pos[j].z) * TAN; return { p: V(e.x + q.x * h * F.cam.aspect, e.y + q.y * h, pos[j].z), s: q.size * h }; };   // where the next one waits, seen from stop i
  // taken apart: smaller in a low window, where the words take more of the height, and in the middle of its half on a phone on its side
  const posed = (pz) => { if (tall()) return { s: .7, y: .36, ...pz?.phone }; if (!pz) return pz; if (low.matches) return { ...pz, x: 0, y: 0, s: pz.s * .9 }; const k = mix(.88, 1, cl((innerHeight - 620) / 140)); return { ...pz, s: pz.s * k, y: (pz.y || 0) - (1 - k) * .7 }; };
  const peek = (j) => (isDevice[j] && !tall() && !low.matches ? FAINT : 0);   // it is only shown there if it is a device, and if there is room for it
  const TIP = V(0.981, -0.19, 0), bare = V(), noseAt = (apart, into) => { const moved = (r, from, to) => { const w = 1 - r.ord; return to.copy(from).addScaledVector(r.off, ease((apart - 0.45 * w) / 0.55)); }, r = D.jet.info.radar; return moved(D.jet.info.radome, TIP, into).lerp(moved(r, r.mid, bare), ease((apart - 0.25) / 0.5)); };

  /* ---------- what can be pressed, pointed at and dragged ---------- */
  let cur = -1, on = 0, live = 0, woken = 0, open = 0, wide = false; const turn = secs.map((_, i) => ({ from: stops[i], to: stops[i], tm: 1 })), soft = { ink: 1, apart: 0, run: 1 };
  const label = (s) => { s.classList.toggle('open', wide); $$('.apart', s).forEach((a) => a.setAttribute('aria-pressed', wide)); };
  const setWide = (v) => { wide = v; label(secs[cur]); };
  const choose = (el) => { const s = el.closest('section'), i = secs.indexOf(s); $$('.choice > li', s).forEach((x) => { x.classList.toggle('on', x === el); const b = $('button', x); b.setAttribute(b.hasAttribute('aria-pressed') ? 'aria-pressed' : 'aria-expanded', x === el); }); const k = el.dataset.form; if (k !== turn[i].to && wide && cur === i) setWide(false); if (k && k !== turn[i].to) get(k).then(() => { if (!el.classList.contains('on')) return; const t = turn[i]; Object.assign(t, { from: t.to, to: k, tm: still || cur !== i ? 1 : 0 }); stops[i] = k; }); cfg.chose?.(el, api); };
  document.addEventListener('click', (e) => { if (!e.target.closest) return; if (e.target.closest('.apart')) { setWide(!wide); return; } const c = e.target.closest('.choice > li'); if (c && e.target.closest('button')) choose(c); });
  document.addEventListener('focusin', (e) => { const s = e.target.closest && e.target.closest('main > section'); if (s && secs.indexOf(s) !== cur && e.target.matches(':focus-visible')) s.scrollIntoView({ behavior: 'instant' }); });
  const held = { part: null, id: 0, k: 0 }, drag = { on: false, x: 0, y: 0, vx: 0, vy: 0, rx: 0, ry: 0, t: -9 }; let overUi = true, asked = 0, idle = 0, calm = 1;
  // the parts I have worked on, at the device's own stop or at its project in the Lab: each is named when it is pointed at, and has
  // a marker and its text once the device is taken apart. Nothing else on a device answers to the pointer.
  const tone = (h) => { const m = [[5, 158, 199], [31, 71, 255], [125, 36, 250], [255, 51, 143]], x = cl(h) * 2.999, i = Math.floor(x); return `rgb(${m[i].map((v, q) => Math.round(v + (m[i + 1][q] - v) * (x - i))).join(' ')})`; }, partOf = (d, s) => d.info[s.at] || d.anchors[s.at];
  dots.forEach((a, i) => a.style.setProperty('--i', i));
  const MINE = cfg.mine, sets = secs.map(() => ({})), mine = (i, id) => sets[i][id]; let near2 = null, tapped = null, under = null;
  { const make = ([k, [name, text, o = {}]]) => { const b = document.createElement('button'), wire = document.createElement('s'), note = document.createElement('span'); note.className = 'note'; note.innerHTML = `<b>${name}</b><span>${text}</span>`; b.type = 'button'; b.className = 'spot'; b.innerHTML = '<i></i>'; b.append(note); if (o.h !== undefined) { b.style.setProperty('--c', tone(o.h)); wire.style.setProperty('--c', tone(o.h)); } b.hidden = wire.hidden = true; b.setAttribute('aria-label', `${name}. ${text}`);
      b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') near2 = k; }); b.addEventListener('pointerleave', () => { if (near2 === k) near2 = null; }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) near2 = k; }); b.addEventListener('blur', () => { if (near2 === k) near2 = null; }); b.addEventListener('click', () => { tapped = tapped === k ? null : k; }); $('.spots').append(wire, b); return { k, at: o.at || k, h: o.h, name, text, b, wire, note }; };
    // where there is no room round the model the texts stand under the button instead, each with the colour of its marker
    const listed = (l, after) => { const ul = document.createElement('ul'); ul.className = 'parts'; ul.innerHTML = l.map((q) => `<li style="--c: ${tone(q.h ?? .5)}"><b>${q.name}</b> ${q.text}</li>`).join(''); after.after(ul); };
    secs.forEach((s, i) => { if (isDevice[i]) { if (MINE[stops[i]]) listed(sets[i][stops[i]] = Object.entries(MINE[stops[i]]).map(make), $('.ctl', s)); return; }
      $$('.choice > li', s).filter((e) => $('.apart', e) && MINE[e.dataset.form]).forEach((e) => { listed(sets[i][e.dataset.form] = Object.entries(MINE[e.dataset.form]).map(make), $('.apart', e)); }); });
    addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.spot')) tapped = null; }); }
  const centre = (q, stop, ap = apart[Math.max(J, stop)]) => { const w = 1 - q.ord, x = ease((ap - .45 * w) / .55); return V().copy(q.mid).addScaledVector(q.off, x).applyMatrix4(M[Math.max(J, stop)]); };
  addEventListener('pointermove', (e) => { overUi = !!(e.target.closest && e.target.closest('a, button, input, textarea, label, .choice, [data-ui]')); if (drag.on) { drag.vy = (e.clientX - drag.x) * 0.006; drag.vx = (e.clientY - drag.y) * 0.004; drag.ry += drag.vy; drag.rx = cl(drag.rx + (e.pointerType === 'touch' ? 0 : drag.vx), -0.7, 0.7); drag.x = e.clientX; drag.y = e.clientY; } }, { passive: true });
  addEventListener('pointerdown', (e) => { if (e.button || (e.target.closest && e.target.closest('a, button, input, textarea, label, .choice, [data-ui]')) || getSelection()?.type === 'Range') return; if (e.target.closest?.('p, h1, h2, h3, li, footer')) return; drag.on = true; drag.x = e.clientX; drag.y = e.clientY; root.classList.add('dragging'); });
  ['pointerup', 'pointercancel', 'blur'].forEach((k) => addEventListener(k, () => { drag.on = false; drag.t = performance.now() / 1000; root.classList.remove('dragging'); }));

  try { await get(stops[0]); } catch (e) { flat(e); return; }
  (async () => { const i = Math.max(0, secs.findIndex((s) => s.id === Q.get('at'))); for (const k of [...stops.slice(i, i + 3), ...stops, ...$$('[data-form]').map((e) => e.dataset.form)]) await get(k); })().catch((e) => console.warn(e));
  const arrive = (i) => { if (cur >= 0) { wide = false; label(secs[cur]); } cur = i; root.dataset.at = secs[i].id; pulse(i); hush(secs[i]); secs.forEach((s) => s.classList.remove('in')); dots.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); navs.forEach((a) => (a.hash === `#${secs[i].id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); api.cur = i; cfg.arrive?.(i, api); };

  /* ---------- one gesture, one stop ---------- */
  // How much scrolling moves on: PUSH px for a new gesture (no single event counts for more than half, so a mouse wheel takes
  // two notches), KEEP px for one that just goes on, at least LOCK ms after the last stop. Half a push is remembered for HOLD ms.
  // A swipe fades out by itself, and a new one shows as a rise in speed (px per ms) in two events in a row: one alone is only
  // the browser joining two events when it is busy. Pauses go by the time stamps, as a busy page gets its events late.
  const PUSH = 120, KEEP = 600, LOCK = 600, HOLD = 900, SOON = 160, steps = matchMedia('(hover: hover) and (min-width: 901px)').matches; if (steps) root.classList.add('stepping');
  let glide = null, pushed = 0, lastWheel = -1e9, lastStep = -1e9, lastPush = 0, pace = 0, rising = 0, faded = 0, falling = 0, fresh = true, native = false, pending = 0, moved = 0, busy = false, apart1 = false;
  const top = (i) => secs[i].getBoundingClientRect().top + scrollY, room = (i) => Math.max(0, secs[i].offsetHeight - innerHeight);
  const slide = (y, i) => { if (still) { scrollTo({ top: y, behavior: 'instant' }); return; } glide = { from: scrollY, to: y, i, t0: performance.now(), ms: 340 }; };
  const target = () => { if (glide) return glide.i; const y = innerHeight * (tall() ? 0.55 : 0.5); let i = secs.findIndex((s) => s.getBoundingClientRect().bottom > y); return i < 0 ? n - 1 : i; }, hereAt = () => (glide ? glide.i : target());
  const can = (dir) => { const i = hereAt(); if (glide) return dir > 0 ? i < n - 1 : i > 0; const y = scrollY - top(i); return dir > 0 ? i < n - 1 && y >= room(i) - 2 : i > 0 && y <= 2; };
  const go = (i) => slide(top(i), i), step = (dir) => { const i = cl(hereAt() + dir, 0, n - 1); slide(top(i) + (dir < 0 ? room(i) : 0), i); }, take = (dir, now) => { pushed = 0; fresh = false; pending = 0; lastStep = now; step(dir); };
  if (steps) {
    addEventListener('wheel', (e) => {
      const now = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1), dir = Math.sign(d), size = Math.abs(d), pause = e.timeStamp - lastWheel; lastWheel = e.timeStamp; moved = now;
      if (!dir || e.ctrlKey || Math.abs(e.deltaX) > size || e.target.closest('textarea:focus') || !can(dir)) { native = true; pending = 0; return; }
      e.preventDefault(); const alone = pause > 50 && size >= 4, notches = alone && apart1 && pause < HOLD; apart1 = alone;
      const v = size / Math.max(6, Math.min(200, pause)); if (pause > 200) falling = faded = rising = 0; faded = falling >= 3 ? 5 : faded - 1; rising = (faded > 0 || rising) && v > pace * 1.3 + .12 ? rising + 1 : 0; if (!rising) pace = pause > 200 ? v : mix(pace, v, .4); const again = rising > 1; if (again) { falling = faded = rising = 0; pace = v; }
      if (pause > 200 || again) { if (!fresh || pause > HOLD || pushed * dir < 0) pushed = 0; fresh = true; } else if (native) { lastStep = now; fresh = false; }
      native = false; falling = size < lastPush - 0.5 ? falling + 1 : size > lastPush + 0.5 ? 0 : falling; const counts = fresh || size >= lastPush - 0.5; lastPush = size;
      const locked = now - lastStep < (fresh ? SOON : LOCK); if (locked && !fresh) { pushed = 0; return; } if (counts) pushed += fresh ? dir * (notches && pushed ? PUSH : Math.min(size, PUSH / 2)) : d; if (Math.abs(pushed) < (fresh ? PUSH : KEEP)) return; if (locked) pending = dir; else take(dir, now);
    }, { passive: false });
    addEventListener('keydown', (e) => { const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key]; moved = performance.now(); if (!dir || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea') || (e.key === ' ' && e.target.closest('button, a'))) return; if (can(dir)) { e.preventDefault(); if (!e.repeat || moved - lastStep > 220) { lastStep = moved; step(dir); } } });
    addEventListener('pointerdown', () => { busy = true; }); ['pointerup', 'pointercancel', 'blur'].forEach((k) => addEventListener(k, () => { busy = false; moved = performance.now(); })); addEventListener('scroll', () => { if (!glide) moved = performance.now(); }, { passive: true });
  }
  const walk = (now) => {
    if (glide) { const x = cl((now - glide.t0) / glide.ms); scrollTo({ top: mix(glide.from, glide.to, ease(x)), behavior: 'instant' }); if (x >= 1) glide = null; return; }
    if (pending && now - lastStep >= SOON) { const d = pending; pending = 0; if (can(d)) take(d, now); }
    if (busy || now - moved < 180) return; const i = target(), y = scrollY - top(i); if (y < -2) slide(top(i), i); else if (y > room(i) + 2) slide(top(i) + room(i), i);
  };

  // Where the texts go when a device is taken apart: a column on each side (in the Lab one, on the right), or two by two below it on a phone; in the
  // order of the parts, so that the lines do not cross.
  const columns = (l, k, stop) => { l.set = true; l.from = innerWidth + innerHeight; l.forEach((s) => { s.b.hidden = false; }); const W = innerWidth, H = innerHeight, d = D[k], P = l.map((s) => ({ s, ...project(centre(partOf(d, s), stop, .95)) }));
    if (tall()) { P.sort((a, b) => a.y - b.y); const w = (W - 44) / 2; const rows = []; for (let i = 0; i < P.length; i += 2) { const row = P.slice(i, i + 2).sort((a, b) => a.x - b.x); rows.push([row, Math.max(...row.map((q) => { q.s.note.className = 'note right'; q.s.note.style.width = `${w - 26}px`; return q.s.note.offsetHeight; })) + 6]); } let y = Math.min(H * .64, H - 46 - rows.reduce((a, r) => a + r[1], 0)); for (const [row, h] of rows) { row.forEach((q, c) => { q.s.to = { x: 22 + c * (w + 8), y }; }); y += h; } return; }
    const wide = Math.min(260, W * .175), left = Math.max(24, W * .028), byX = [...P].sort((a, b) => a.x - b.x), m = byX.length, few = m > 3 ? 2 : 0, half = isDevice[stop] ? Math.max(few, Math.min(m - few, byX.filter((q) => q.x < W / 2).length)) : 0;
    [byX.slice(0, half), byX.slice(half)].forEach((side, r) => { side.sort((a, b) => a.y - b.y); side.forEach((q) => { q.s.note.className = `note ${r ? 'right' : 'left'}`; q.s.note.style.width = `${wide}px`; q.h = q.s.note.offsetHeight + 30; }); const foot = $('.top').offsetHeight, lo = foot + 48, hi = H - foot - 20, sum = side.reduce((a, q) => a + q.h, 0), gap = Math.max(0, Math.min(46, (hi - lo - sum) / Math.max(1, side.length - 1))); let y = lo; side.forEach((q, i) => { const rest = side.slice(i).reduce((a, v) => a + v.h, 0) + gap * (side.length - 1 - i); q.t = Math.max(y, Math.min(q.y - 12, hi - rest)); y = q.t + q.h + gap; q.s.to = { x: r ? W - left - wide - 22 : left + wide + 22, y: q.t + 12 }; }); }); };

  /* ---------- once a frame ---------- */
  let T = target(), sx = 0, sy = 0, lx = 0, ly = 0, rev = 0, shown = -1, slow = 0, level = 1, frames = 0, lowered = 0, words = 0, hurry = false, haste = 0; const p = V(), l = V(), tmp = V(), M = secs.map(() => new THREE.Matrix4()), apart = secs.map(() => 0);
  const project = (v) => { tmp.copy(v).project(F.cam); return { x: (tmp.x * .5 + .5) * innerWidth, y: (-tmp.y * .5 + .5) * innerHeight, z: tmp.z }; };
  const api = { F, S, secs, stops, D, M, swarm, dust, ahead, root, $, $$, project, go, step, setWide, drag, held, still, tall, n, get W() { return W; }, get pos() { return pos; }, get eyes() { return eyes; }, get apartNow() { return apart; } };
  addEventListener('resize', () => hush(secs[cur])); document.fonts?.ready.then(() => { plan(); hush(secs[cur]); });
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
    calm += ((held.want ? 0 : 1) - calm) * (1 - Math.exp(-dt * 9)); idle += dt * calm;   // the device comes to rest while one of its parts is pointed at
    sx += (F.mouse.nx - sx) * 0.045; sy += (F.mouse.ny - sy) * 0.045; if (!held.want) { lx += (F.mouse.nx * .5 - lx) * (1 - Math.exp(-dt * 2.4)); ly += (F.mouse.ny * .5 - ly) * (1 - Math.exp(-dt * 2.4)); } if (tall()) sx = sy = lx = ly = 0;

    // the camera
    const trip = still ? 0 : (i < J ? haste : 1) * ease(u / 0.34) * (1 - ease((u - 0.60) / 0.36)); S.trip.value = trip;
    F.cam.fov = FOV + (cfg.kick ?? 9) * trip; F.cam.updateProjectionMatrix();
    way[i].getPoint(e, p); F.cam.position.set(p.x + sx * 0.16, p.y - sy * 0.12, p.z); 
    // look at the next one on the way there, so that it stays in the middle while this one makes room
    const nextAt = i >= J ? pos[i + 1].clone().lerp(spot(i + 1).p, 1 - ease(u / .5)) : l.set(p.x, p.y, p.z - 9), aimK = i >= J && !still ? ease(u / .30) * (1 - ease((u - .52) / .44)) : 0, reachOut = 5 / Math.max(1, p.z - nextAt.z); S.aimAt.value.copy(nextAt);
    F.cam.lookAt(p.x + (nextAt.x - p.x) * reachOut * aimK + sx * .05, p.y + (nextAt.y - p.y) * reachOut * aimK, p.z - 5); F.cam.rotateZ(flying && i >= J ? Math.sin(Math.PI * 2 * u) * (leg(i) % 2 ? 0.03 : -0.03) : 0); cfg.camera?.({ ...api, T, i, u, trip, time, dt, stop, there }); F.cam.updateMatrixWorld();
    S.rim.value = Math.max(eyes[i].z - pos[i].z, eyes[i + 1].z - pos[i + 1].z) + 2.3;
    const off = there && tall() ? Math.min(0, Math.round(secs[cur].getBoundingClientRect().top)) : 0; if (off !== lowered) { lowered = off; F.r.domElement.style.transform = ring.c.style.transform = off ? `translateY(${off}px)` : ''; }

    // the software arriving, and the device coming to life with it
    const t = turn[stop]; if (there || t.tm < 1) t.tm = still ? 1 : Math.min(1, t.tm + dt / 1.1);
    const k = t.tm < 0.5 ? t.from : t.to, dev = DEVICE[k], ready = !!near[k] && !!near[t.from];
    if (shown !== stop && ready) { if (stop > J || shown > J) { woken = 0; swarm.U.pool.value = 0; if (trip < 0.5 && !still) on = 0; } shown = stop; }
    if (ready) { on = still ? 1 : Math.min(1, on + dt * RISE); woken = still ? 1 : Math.min(1, woken + dt * WAKE); if (on >= 1) swarm.U.pool.value = 0; }
    const ph = work.frame(T, dt), near1 = (a, b, s) => (still ? b : a + (b - a) * (1 - Math.exp(-dt * s)));
    soft.ink = near1(soft.ink, ph === 0 ? 0 : 1, 4); soft.apart = near1(soft.apart, ph === 1 ? (NIGHT.near ? .24 : .62) * (1 - ease(work.f * 1.15)) : 0, 5); soft.run = near1(soft.run, ph >= 0 && ph < 3 ? 0 : 1, ph === 3 ? 1.6 : 4);
    const bump = t.tm < 1 ? 1 - ease(t.tm / .25) * (1 - ease((t.tm - .7) / .3)) : 1, busyNow = soft.run * bump * (1 - ease(open)); live = ease(woken) * ease(on) * busyNow; S.live.value = live; F.LIT.glow.value = live; S.list.value = near1(S.list.value, stop > lastDevice ? 1 : 0, 6); rev += dt * (k === 'drone' ? Math.max(live, open * .16) : live); const spin = rev * (k === 'heli' ? 15 : 24), beat = Math.max(0, Math.sin(time * 12)) * (k === 'speaker' ? Math.max(live, open * .8) : live);
    open += ((cfg.open ? cfg.open(wide) : wide ? 1 : 0) - open) * (still ? 1 : 1 - Math.exp(-dt * 3.2)); if (Q.has('apart')) open = 1;
    if (!drag.on) { drag.ry += drag.vy; drag.rx += drag.vx; drag.vy *= Math.exp(-dt * 4); drag.vx *= Math.exp(-dt * 6); if (time - drag.t > 1.6 || flying) { const q = Math.exp(-dt * (flying ? 5 : 1.4)); drag.rx *= q; drag.ry = (((drag.ry + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * q; } }

    // the devices: this one, and the ones ahead
    for (const q in D) { D[q].obj.visible = false; D[q].U.show.value = 1; D[q].U.pickK.value = 0; } ahead.forEach((c) => { c.obj.visible = false; });
    const first = Math.max(J, i), used = {}; api.wait = 0;
    const draw = (q, m, ap, here, show = 1, room = 0) => { const d = D[q]; if (!d || used[q] || show < .004) return; used[q] = 1; d.obj.visible = true; d.U.M.value.copy(m); d.U.apart.value = ap; d.U.aside.value = room; d.U.show.value = show; d.U.spin.value = here ? spin : 0; d.U.beat.value = here ? beat : 0; if (here) { d.U.pick.value = held.id; d.U.pickK.value = held.k; } { const l = here && stop >= J && mine(stop, q); d.U.hot.value.fill(0); if (l) l.forEach((s, h) => { d.U.hot.value[h] = partOf(d, s)?.id || 0; }); d.U.veil.value = here && stop >= J ? ease(woken) * (1 - trip) * (1 - ease(open)) : 0; d.U.mineK.value = l ? ease(woken) * (1 - trip) : 0; } };
    for (let j = first; j <= Math.min(n - 1, first + 2); j++) {
      const q = turn[j].to, c = ahead[j % 3], isForm = !DEVICE[q], here = j === Math.max(J, stop), w0 = j === J && i < J ? W[i + 1] : W[j], w1 = j === J && i < J ? W[i] : null, wob = still ? 0 : Math.sin(idle / 5 + j) * 0.09, night = (id) => NIGHT.fit(secs[j].id, id), lift = (q === 'drone' || q === 'heli') && here ? live * 0.16 + (still ? 0 : Math.sin(idle * 1.7) * 0.03 * live) : 0; if (!far[q]) continue;
      const wait = j <= first ? 0 : j === first + 1 ? (i < J ? 1 : 1 - ease(u / 0.5)) : 1, s0 = wait ? spot(j) : null, at = pos[j].clone(); let size = 1; if (i < J && j === J + 1) { const a = spot(j, i), b = spot(j, i + 1); s0.p.copy(a.p).lerp(b.p, e); s0.s = mix(a.s, b.s, e); } if (s0) { at.lerp(s0.p, wait); size = mix(1, s0.s, wait); }
      const pz = cfg.pose?.[q], po = here && posed(pz) || {}, ok = here ? ease(open) : 0, own = (id, n = night(id), w = 1 - wait) => F.place(id, { x: at.x + (po.x || 0) * ok + n.x * w, y: at.y + lift + (po.y || 0) * ok + n.y * w, z: at.z, s: size * mix(1, po.s || 1, ok) * (DEVICE[id] ? 1 : .92) * mix(1, n.s, w), ry: n.ry * w + wob + (j === work.at && !still ? NIGHT.near ? Math.sin(time * .2) * .35 : time * .12 % (Math.PI * 2) : 0) + (w1 ? mix(w1.ry, w0.ry, e) : w0.ry) + (po.ry || 0) * ok + (here ? lx * 0.22 + drag.ry : 0), rx: n.rx * w + (w1 ? mix(w1.rx, w0.rx, e) : w0.rx) + (po.rx || 0) * ok + (here ? ly * 0.08 + drag.rx : 0), rz: (w1 ? mix(w1.rz, w0.rz, e) : w0.rz) + (po.rz || 0) * ok + (q === 'heli' && here ? Math.sin(idle * .7) * .02 * live : 0) + (q === 'drone' && here ? Math.sin(idle * 1.1) * 0.03 * live : 0) }, new THREE.Matrix4()); M[j].copy(own(q));
      const d = F.cam.position.z - at.z, left = j === i && i > 0 ? cl(u / 0.36) : 0, come = ease((d - S.rim.value + 1.9) / 3.6) * (tall() ? 0.4 : 0.9), room = left ? ease(u / .30) : 0; apart[j] = Math.max(ease(left) * 1.05, j === i ? 0 : come * (1 - wait), here ? Math.max(open * 0.95, soft.apart * (ph >= 0 || soft.apart > .01 ? 1 : 0)) : 0);
      if (d > -2.2) { const tj = turn[j]; if (here && tj.tm < 1) { draw(tj.from, own(tj.from), apart[j], here, 1 - ease(tj.tm / .4), room); draw(tj.to, M[j], apart[j], here, ease((tj.tm - .55) / .45), room); } else draw(q, M[j], apart[j], here, here ? soft.ink * (cfg.show ? cfg.show() : 1) : 1, room); }
      if (d > 1 && !(here && !flying)) { if (c.slot !== j || c.a !== far[q]) { c.slot = j; c.to(far[q], far[q]); } c.obj.visible = true; c.U.mA.value.copy(M[j]); c.U.mB.value.copy(M[j]); c.U.apA.value = c.U.apB.value = apart[j]; c.U.inkA.value = c.U.inkB.value = isForm ? 0 : 1; c.U.mid.value.copy(at); c.U.span.value = size; c.U.aside.value = room; c.U.loose.value = mix(0.05, 0.004, wait); c.U.there.value = (1 - ease(open)) * (here && !flying ? 0 : j === i ? (isForm ? 0 : 1) : j === first + 1 ? (i < J ? peek(j) : mix(peek(j), 1, ease(u / 0.3)) * (isForm ? 1 - ease((u - 0.66) / 0.26) : 1)) : i < J ? 0 : ease((u - 0.6) / 0.4) * peek(j)); }
    }

    // pointing at a part
    {
      const l = there && !flying && D[k] && mine(stop, k), byKey = (x) => l && l.find((s) => s.k === x); if (l && F.mouse.on && !overUi && !drag.on) { if (F.mouse.moved || time - asked > .2) { asked = time; F.mouse.moved = false; F.pick(F.mouse.x, F.mouse.y).then((id) => { if (id !== null) under = D[stops[cur]]?.parts[id - 1]?.name || null; }); } } else under = null;
      const s = drag.on ? null : byKey(tapped) || byKey(near2) || (under && l && l.find((s) => s.at === under)), q = s && partOf(D[k], s); if (q) held.last = performance.now(); if (q && (held.spot === s || held.k < .06)) { held.part = q; held.id = q.id; held.spot = s; }
      const want = q ? held.spot === s : held.part && l && performance.now() - (held.last || 0) < 160 && !drag.on; held.want = want; held.k += ((want ? 1 : 0) - held.k) * (still ? 1 : 1 - Math.exp(-dt * 13)); if (!want && held.k < .01) held.k = 0;
      // whole, a part only has its name when it is pointed at; the markers come out of the parts as the device comes apart
      const show = l ? cl(words * 1.6 - .5) : 0, o = ease(open), beside = !low.matches && (isDevice[stop] || around.matches);
      if (l && beside && open > .01 && (l.from !== innerWidth + innerHeight || !l.set)) columns(l, k, stop); else if (l && open <= .01) l.set = false;
      for (const set of sets.flatMap((q) => Object.values(q))) for (const s of set) { const on = set === l && show > .01, out = on && o > .01; if (s.b.hidden === out) s.b.hidden = !out; if (s.wire.hidden === (out && beside)) s.wire.hidden = !(out && beside); if (!on) continue;
        const c = project(centre(partOf(D[k], s), stop)), to = beside && o && s.to, x = to ? mix(c.x, s.to.x, o) : c.x, y = to ? mix(c.y, s.to.y, o) : c.y, dx = x - c.x, dy = y - c.y; s.x = x; s.y = y + lowered; if (!out) continue;
        s.b.style.transform = `translate(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px)`; s.b.style.opacity = (show * cl(o * 4)).toFixed(2); s.b.classList.toggle('on', held.spot === s && held.k > .3); s.note.style.opacity = cl(o * 2.5 - 1.5).toFixed(2); s.note.style.visibility = beside && o > .55 ? 'visible' : 'hidden';
        s.wire.style.cssText += `;transform: translate(${c.x.toFixed(2)}px, ${(c.y + lowered).toFixed(2)}px) rotate(${Math.atan2(dy, dx).toFixed(3)}rad); width: ${Math.max(0, Math.hypot(dx, dy) - 7).toFixed(1)}px; opacity: ${(show * (held.spot === s ? 1 : .42)).toFixed(2)}`; }
      const c = held.spot; if (c && l && held.k > .02) { if (tag.dataset.p !== c.k + stop) { tag.dataset.p = c.k + stop; tag.innerHTML = `<b>${c.name}</b><span>${c.text}</span>`; held.w = tag.offsetWidth; held.h = tag.offsetHeight; held.top = ($('.ctl', secs[cur])?.getBoundingClientRect().bottom || 70) + 6; } let x = c.x - held.w / 2, y = c.y - held.h - 22; if (y < held.top) { const right = c.x < innerWidth / 2; x = right ? c.x + 24 : c.x - held.w - 24; y = Math.max(held.top, c.y - held.h / 2); if (x < 16 || x + held.w > innerWidth - 16) { x = c.x - held.w / 2; y = c.y + 24; } } x = Math.max(16, Math.min(innerWidth - held.w - 16, x)); tag.style.cssText = `transform: translate(${x.toFixed(1)}px, ${y.toFixed(1)}px); opacity: ${(held.k * (1 - cl(o * 2))).toFixed(2)}`; } else if (tag.style.opacity !== '0') tag.style.opacity = '0';
    }

    swarm.U.alpha.value = 1 - ease(open); swarm.U.words.value = stop ? words * (1 - ease(open)) : 0; words += (+secs[cur].classList.contains('in') - words) * (still ? 1 : 1 - Math.exp(-dt * 4)); if (dust) { dust.U.words.value = words; dust.U.sway.value.set(sx, sy); }
    F.LIT.near.value.copy(flying && u > .5 && i >= J ? pos[i + 1] : pos[Math.max(first, stop)]);
    ring.frame(T, dt, lx, ly); swarm.U.sends.value = RING.step(.5, .92, T - RS);   // the radar waves come with the jet's own stop, not on the first page or in the ring
    cfg.frame?.(Object.assign(api, { T, i, u, e, trip, live, stop, cur, there, flying, time, dt, words, ph, on, k, open, spin }));

    // the links between the parts, while they are to be seen
    { const f = cfg.links?.[k], d = D[k], U = swarm.U, st = Math.max(J, stop); U.flow.value = f && mine(st, k) ? ease(open) : 0; U.share.value = f?.share && isDevice[st] ? f.share : 0; const sel = held.spot && held.spot.h !== undefined ? held.spot.h : -1; U.selH.value = sel; U.selK.value = sel < 0 ? 0 : held.k;
      if (f && d && (U.flow.value > 0 || U.share.value > 0)) { if (linksOf !== k) { linksOf = k; links = f.list.flatMap((q) => (q.lane ? Object.values(d.tracks).filter((t) => t.group === q.lane && (!q.max || +t.key[1] < q.max)).map((t) => ({ ...q, track: t })) : [q])).slice(0, ROWS); const size = (q, i) => (q.track ? q.track.pts.reduce((a, v, j, l) => a + (j ? v.distanceTo(l[j - 1]) : 0), 0) + .12 : 1) * (q.w || 1); [links.map(size), links.map((q, i) => (q.rest ? size(q, i) : 0))].forEach((ws, y) => { const sum = ws.reduce((a, v) => a + v, 0) || 1; let acc = 0, r = 0; for (let i = 0; i < 256; i++) { while (r < ws.length - 1 && (i + .5) / 256 > (acc + ws[r]) / sum) acc += ws[r++]; who[(y * 256 + i) * 4] = r; } }); whoTex.needsUpdate = true; }
        const ap = apart[st], shift = (q) => ease((ap - .45 * (1 - q.ord)) / .55), end = (q) => { if (Array.isArray(q)) return V(...q); const a = d.info[typeof q === 'string' ? q : q.at], v = a.mid.clone().addScaledVector(a.off, shift(a)); return q.add ? v.add(tmp.set(...q.add)) : v; }, takes = [], waits = [];
        links.forEach((q, r) => { let pts; if (q.track) { const x = shift(q.track); pts = (j, v) => v.copy(q.track.pts[j]).addScaledVector(q.track.off, x); } else { const a = end(q.from), b = end(q.to), m = a.clone().lerp(b, .5).add(V(...(q.bend || [0, .16, .1]))); pts = (j, v) => { const x = j / 63, y = 1 - x; return v.set(0, 0, 0).addScaledVector(a, y * y).addScaledVector(m, 2 * x * y).addScaledVector(b, x * x); }; } let len = 0; const v = V(), w = V(); for (let j = 0; j < 64; j++) { pts(j, v); if (j) len += v.distanceTo(w); w.copy(v); const o = (r * LEN + j) * 4; paths[o] = v.x; paths[o + 1] = v.y; paths[o + 2] = v.z; } const o = r * LEN * 4; paths[o + 3] = len; paths[o + 7] = q.h; paths[o + 11] = q.wide || (q.track ? (q.lane === 'f' ? .01 : .008) : .6); const v0 = paths[o + 15] = q.speed || (q.track ? .34 : .42); paths[o + 19] = q.track ? LANES[q.lane] : q.free || q.shows || 0; paths[o + 23] = q.track ? KIND.lane : KIND[q.is] || 0;
          takes[r] = q.takes || len / (q.speed || .75); waits[r] = (q.wait || 0) + (q.after === undefined ? 0 : waits[q.after] + takes[q.after]); paths[o + 27] = waits[r]; paths[o + 31] = q.every || f.every || 2.4; paths[o + 35] = takes[r]; }); pathTex.needsUpdate = true; } }

    // the software
    if (!ready) return; const U = swarm.U, m1 = Math.max(J, stop), form = !DEVICE[k];
    if (stop < J) M[stop].copy(M[J]); const n0 = NIGHT.fit(secs[stop].id, t.from), mA = t.tm < 1 ? F.place(t.from, { x: pos[stop].x + n0.x, y: pos[stop].y + n0.y, z: pos[stop].z, s: (DEVICE[t.from] ? 1 : .92) * n0.s, ry: n0.ry + W[stop].ry + lx * .22 + drag.ry, rx: n0.rx + W[stop].rx + ly * .08 + drag.rx, rz: W[stop].rz }) : M[stop];
    swarm.to(near[t.from], near[t.to]); U.t.value = t.tm < 1 ? ease((t.tm - .08) / .8) : 1; U.mA.value.copy(mA); U.mB.value.copy(M[stop]); U.mD.value.copy(M[stop]); U.apA.value = U.apB.value = apart[m1] || 0; U.inkA.value = DEVICE[t.from] ? 1 : 0; U.inkB.value = DEVICE[t.to] ? 1 : 0; U.mode.value = dev || 0; if (k === 'jet') noseAt(U.apB.value, U.tip.value); else if (k === 'heli') { const r = D.heli.info.radar; U.tip.value.copy(r.mid).addScaledVector(r.off, ease((U.apB.value - .45 * (1 - r.ord)) / .55)); } U.on.value = ease(on) * busyNow; U.spin.value = spin; U.beat.value = beat; U.here.value.copy(pos[stop]); if (tall()) U.here.value.y -= 0.35; U.wide.value = tall() ? 0.62 : 1; const rw = W[stop].reach; U.reach.value = rw || (tall() || F.cam.aspect < 1.5 || k === 'car' ? 0.62 : 1); U.loose.value = form ? 0.022 : 0.02;
  });
  if (Q.has('debug')) { window.API = api; window.PEAK_AT = () => ({ T, cur, on, live, level, ph: api.ph, part: held.part?.name, k: held.k, frames: window.PEAK_FRAMES.n }); }
})({
  // What I have worked on, from the CV and the code on GitHub: [name, what I did,
  // { h: colour from 0 to 1, at: the part, if the key is not one; lane_p is a group of lanes on a board }].
  mine: {
    jet: { radar_unit: ['Radar computer', 'Real-time application in C++ on VxWorks that verifies the new board.', { h: .95 }], hal: ['HAL and OS', 'Major parts upgraded to a newer OS and C++ version.', { h: .62, at: 'radar_unit' }] },
    heli: { rwr_computer: ['Warning computer', 'Real-time software in C++ on VxWorks, on a new computer board.', { h: .62 }], bus: ['MIL-STD-1553', 'Military data bus between the systems on board.', { h: .33 }], rwr_fl: ['Warning antennas', 'One facing each corner. Together they give the direction of a radar.', { h: .95 }], rwr_display: ['Warning display', 'Shows the direction of a detected radar.', { h: .05 }] },
    drone: { fc: ['Flight controller', 'Custom firmware on an ESP32, with a 2 kHz control loop.', { h: .5 }], imu: ['Motion sensors', 'Two MPU6050 units over I2C, with a custom driver.', { h: .33, at: 'fc' }], esc: ['Motor speed control', 'Custom DSHOT600 driver with motor speed feedback.', { h: .95 }], rx: ['Radio receiver', 'CRSF protocol decoding over an ExpressLRS link.', { h: .05 }], vtx: ['Video transmitter', 'DJI O4 Pro, integrated over MSP.', { h: .7 }] },
    radio: { asic: ['ASIC', 'Stress testing and diagnostics. Test software ported to a new SoC.', { h: .5 }], pcie: ['PCIe', 'Stress testing and diagnostics of the links between chips.', { h: .72, at: 'lane_p' }], cpri: ['CPRI', 'Stress testing and diagnostics of the links to the fibre.', { h: .36, at: 'lane_c' }], eth: ['Ethernet', 'Stress testing and diagnostics through to the port.', { h: .05, at: 'lane_e' }], serdes: ['SERDES', 'Configuration and bring-up of every link on the board, in C/C++.', { h: .5, at: 'lane_j' }], i2c: ['I2C', 'New driver for a secondary SoC, for testing its PCIe and SFP links.', { h: .98, at: 'lane_i' }] },
    car: { camera: ['Rear camera', '1080p video capture with V4L2.', { h: .05 }], sbc: ['Raspberry Pi 4', 'C++ application on a custom Linux image built with Yocto.', { h: .5 }], can_hat: ['CAN bus', 'Reads steering angle, vehicle speed and engine speed.', { h: .36 }], display: ['Display', 'Custom graphics, with parking guidelines that follow the steering angle.', { h: .95 }] },
    speaker: { bt: ['Bluetooth', 'Audio over A2DP. Track data and playback control over AVRCP.', { h: .33, at: 'main_board' }], main_board: ['ESP32', 'Custom firmware that reconnects to the last phone automatically.', { h: .5 }], amp: ['I2S', 'Digital audio from the ESP32 to the amplifier, 16-bit at 44.1 kHz.', { h: .72 }], control_panel: ['Display', 'Shows track, artist and battery level.', { h: .05 }], battery: ['Battery', 'Level measured by the ESP32 and shown on the display.', { h: .85 }] },
  },
  // What runs between the parts when they are apart. Each device tells what it does with one message that can be followed:
  // it leaves its source, runs along a line and lands where it matters.
  //   from, to   a part, { at: a part, add: [right, up, out] }, or a point in the air; or `lane`: a group of lanes on a board
  //   is         what it carries, and so how it moves (KIND): message, air, bits, can, picture, phases, pulses, i2s, mil1553, sound, rings, charge
  //   every, wait, after, takes   a message every so many seconds; when the first one leaves, or after which link; how long it takes
  //   h, bend, speed, w           colour, how the line bends, units a second, more or fewer points
  //   free       air: which end is in the air (1 the first, -1 the last); rings: 1 lies flat; wide: how wide the arcs are.   shows: which picture
  //   rest       also while the device is whole, by `share` of the points
  links: {
    // the radar looks ahead, the echo comes home, the computer works it out and passes it on
    jet: { every: 2.6, list: [
      { from: 'radar', to: { at: 'radar', add: [.66, -.06, 0] }, h: .95, is: 'air', free: -1, wide: .42, w: 1.3 },
      { from: { at: 'radar', add: [.58, -.05, 0] }, to: 'radar', h: .95, bend: [0, 0, 0], speed: .6, w: .8 },
      { from: 'radar', to: 'radar_unit', h: .95, is: 'bits', after: 1, bend: [0, .30, .06], speed: .6 },
      { from: 'radar_unit', to: 'avionics', h: .62, after: 2, bend: [-.05, .34, .2], w: 1.3 }] },
    // one corner at a time hears a radar; the computer tells the crew which
    heli: { every: 1.3, list: [
      ...['rwr_fl', 'rwr_fr', 'rwr_rl', 'rwr_rr'].map((p, i) => ({ from: p, to: 'rwr_computer', h: .95, is: 'pulses', every: 5.2, wait: i * 1.3, takes: .9, bend: [0, .12, .1] })),
      { from: 'rwr_computer', to: 'rwr_display', h: .05, wait: .9, takes: .35, bend: [-.04, .06, .1], w: .7 },
      { from: 'rwr_display', to: { at: 'rwr_display', add: [.54, .22, .1] }, h: .05, is: 'picture', shows: 3, wait: 1.25, bend: [0, .02, 0], w: 1.2 },
      { from: 'bus', to: 'rwr_computer', h: .33, is: 'mil1553', every: 3.2, takes: .9, bend: [.04, -.34, .12], w: 1.4 },
      { from: 'radar', to: { at: 'radar', add: [.3, 0, 0] }, h: .62, is: 'rings', free: 1, wide: .07, speed: .16, w: .8 }] },
    // the sticks reach the receiver, the controller decides, four motors turn; the camera sends its picture home
    drone: { every: 1.8, list: [
      { from: { at: 'rx', add: [-.80, .06, 0] }, to: 'rx', h: .05, is: 'air', free: 1, wide: .42 },
      { from: 'rx', to: 'fc', h: .05, bend: [0, .16, .1], w: .9 },
      { from: 'fc', to: 'esc', h: .95, is: 'bits', after: 1, bend: [.30, .05, .1], speed: .6 },
      { from: 'esc', to: 'fc', h: .95, is: 'bits', after: 2, bend: [-.02, -.34, .1], speed: .6 },
      ...['motor_fl', 'motor_fr', 'motor_rl', 'motor_rr'].map((p) => ({ from: 'esc', to: p, h: .95, is: 'phases', bend: [0, .04, 0], w: .8 })),
      { from: 'camera', to: 'vtx', h: .7, is: 'picture', shows: 1, bend: [0, .46, .1], w: 2.2 },
      { from: 'vtx', to: { at: 'vtx', add: [-.62, .56, 0] }, h: .7, is: 'air', free: -1, wide: .42 }] },
    // the lanes of the board: each kind of link in its own rhythm (LANES)
    radio: { share: .94, list: [{ lane: 'c', h: .36, rest: 1 }, { lane: 'p', h: .72, rest: 1, speed: .26 }, { lane: 'e', h: .05, rest: 1, speed: .20 }, { lane: 'j', h: .5, rest: 1 }, { lane: 'i', h: .98, rest: 1, speed: .12 }, { lane: 'f', h: .36, rest: 1 }] },
    // the picture goes from the camera to the screen, and gets its parking lines on the way; the car reports over CAN
    car: { every: 2.7, list: [
      { from: 'camera', to: 'sbc', h: .05, is: 'picture', shows: 1, bend: [.10, .06, .1], w: 2.2 },
      { from: 'sbc', to: 'display', h: .95, is: 'picture', shows: 2, bend: [0, -.14, .1], w: 2.2 },
      ...['ecu_engine', 'ecu_abs', 'ecu_body'].map((p, i) => ({ from: p, to: 'gateway', h: .36, is: 'can', wait: i * .9, takes: .9, bend: [0, .12, 0] })),
      { from: 'gateway', to: 'can_hat', h: .36, is: 'can', every: .9, wait: .9, takes: 1.6, bend: [0, .42, .2], w: 1.6 },
      { from: 'can_hat', to: 'sbc', h: .36, every: .9, wait: 2.5, takes: .4, bend: [-.12, 0, .1], w: .7 }] },
    // music from the phone, through the ESP32 and the amplifier, out into the room
    speaker: { every: 2.6, list: [
      { from: [1.62, .62, .3], to: 'main_board', h: .33, is: 'air', free: 1, wide: .50, w: 1.3, speed: .16 },
      { from: 'main_board', to: 'amp', h: .72, is: 'i2s', speed: .12, bend: [.78, 0, .1], w: 1.9 },
      { from: 'amp', to: 'woofer', h: .72, is: 'sound', bend: [0, -.12, .2], w: 1.3 },
      { from: 'woofer', to: { at: 'woofer', add: [.5, 0, 0] }, h: .72, is: 'rings', wide: .16, speed: .11, w: 1.3 },
      { from: 'main_board', to: 'control_panel', h: .05, is: 'picture', shows: 4, bend: [-.06, .10, .1], w: 2 },
      { from: 'battery', to: 'main_board', h: .85, is: 'charge', bend: [0, .14, .1] }] },
  },
  // the small drawing of each stop on the line at the foot of the page, 24 by 24
  icons: {
    ai: '<circle cx="12" cy="12" r="7.2"/><circle cx="12" cy="4.8" r="1.7" style="fill:currentColor"/><circle cx="18.2" cy="15.6" r="1.7" style="fill:currentColor"/><circle cx="5.8" cy="15.6" r="1.7" style="fill:currentColor"/>',
    top: '<path transform="translate(1.8 3) scale(.085)" style="fill:currentColor;stroke:none" d="M100.8 0H139.2L162.24 48H128.96L120 29.33L111.04 48H77.76ZM71.52 61H104.8L33.28 210H0ZM135.2 61H168.48L240 210H206.72Z"/>',
    jet: '<path d="M21.5 12c-1.6-.9-3.4-1.2-5.2-1.2L10 4.2H7.6l2.6 6.6-4 .1L4 8.6H2.4L3.6 12l-1.2 3.4H4l2.2-2.3 4 .1-2.6 6.6H10l6.3-6.6c1.8 0 3.6-.3 5.2-1.2Z"/>',
    heli: '<path d="M4 5.5h15M12.5 5.5v3M2.5 8.8l1.8 2.7 4.7.8M9 12.3c0-2.4 1.5-3.8 4-3.8 3.7 0 7.5 2.1 7.5 5.3 0 1.6-1.2 2.4-3 2.4h-4.2c-2.7 0-4.3-1.6-4.3-3.9ZM15.5 8.9v3.6h4.7M10.5 19h9M13 16.2V19M17 16.2V19"/>',
    drone: '<circle cx="5.5" cy="6" r="3"/><circle cx="18.5" cy="6" r="3"/><circle cx="5.5" cy="18" r="3"/><circle cx="18.5" cy="18" r="3"/><path d="m7.6 8.1 2.1 2.2M16.4 8.1l-2.1 2.2M7.6 15.9l2.1-2.2M16.4 15.9l-2.1-2.2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1.3"/>',
    radio: '<path d="M12 11.5V21M8.5 21h7M8.6 12.4a4.8 4.8 0 0 1 0-6.8M15.4 5.6a4.8 4.8 0 0 1 0 6.8M5.9 15.1a8.6 8.6 0 0 1 0-12.2M18.1 2.9a8.6 8.6 0 0 1 0 12.2"/><circle cx="12" cy="9" r="1.6"/>',
    car: '<path d="M4.3 16.5H3a1 1 0 0 1-1-1v-2.2c0-.9.6-1.6 1.5-1.8l3-.6 2.7-3.5c.4-.5 1-.8 1.6-.8h4.4c.7 0 1.3.3 1.7.9l2.3 3.5 1.5.5c.8.3 1.3 1 1.3 1.9v2.1a1 1 0 0 1-1 1h-1.3M8.7 16.5h6.6M6.5 10.9h12.7M12.8 6.6v4.3"/><circle cx="6.5" cy="16.5" r="2.2"/><circle cx="17.5" cy="16.5" r="2.2"/>',
    speaker: '<rect x="2.5" y="6.5" width="19" height="12.5" rx="2.5"/><circle cx="12" cy="12.8" r="3.8"/><circle cx="12" cy="12.8" r="1"/><circle cx="5.9" cy="12.8" r="1.2"/><circle cx="18.1" cy="12.8" r="1.2"/><path d="M8 6.5V4.2h8v2.3"/>',
    services: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/><path d="M9.5 3v3.5M14.5 3v3.5M9.5 17.5V21M14.5 17.5V21M3 9.5h3.5M3 14.5h3.5M17.5 9.5H21M17.5 14.5H21"/>',
    process: '<circle cx="4.5" cy="17" r="2.3"/><circle cx="12" cy="7" r="2.3"/><circle cx="19.5" cy="17" r="2.3"/><path d="m5.9 15.1 4.7-6.2M13.4 8.9l4.7 6.2"/>',
    record: '<path d="m3.5 6.5 1.5 1.5 2.5-3M3.5 12.5 5 14l2.5-3M3.5 18.5 5 20l2.5-3M11 6.5h9.5M11 12.5h9.5M11 18.5h6"/>',
    lab: '<path d="M9 3h6M10 3v6.2l-5.3 9A1.9 1.9 0 0 0 6.3 21h11.4a1.9 1.9 0 0 0 1.6-2.8l-5.3-9V3M7.3 15h9.4"/>',
    contact: '<rect x="2.5" y="5" width="19" height="14" rx="2.2"/><path d="m3.5 6.8 8.5 6.4 8.5-6.4"/>',
  },
  // how a device is turned when it is taken apart, next to how it stood
  pose: { radio: { ry: .14, rx: -.30, s: .98, y: -.16, phone: { ry: .14, rx: -.30, s: .62, y: .30 } }, jet: { rx: -.10, ry: -.30, rz: .294, s: .86, x: -.42, y: -.02, phone: { rx: -.10, ry: -.30, rz: .294, s: .74, x: .0, y: .46 } }, heli: { s: .84, x: -.10, y: -.05, phone: { s: .72, x: -.06, y: .40 } }, drone: { s: .74, x: -.16, y: .02, ry: .34, phone: { ry: .34, s: .62, x: .02, y: -.06 } }, car: { s: .70, x: -.27, y: -.06, phone: { s: .72, x: -.02, y: -.12 } }, speaker: { s: .66, x: -.20, y: .0, phone: { s: .58, x: -.08, y: -.10 } } },
  ink: { hw: 0, xray: true, files: { radio: 'radio5g', drone: 'fpv' }, veiled: { radio: ['radome', 'array', 'gasket', 'filter', 'shield'] },
    // parts right behind a skin: their lines stay behind it until the device comes apart
    buried: { jet: ['radar', 'radar_bolts', 'radar_unit'] },
    // parts that go somewhere else than straight out when a device comes apart (right, up, towards the eye)
    apart: { radio: { asic_board: [0, .02, .40], asic: [0, .02, .66], shield: [0, .10, .78], cpri_sfp: [0, -.20, .40], body: [-.70, .04, -.75], port_panel: [-.70, -.20, -.75], handle: [-.70, .20, -.75], heatsink: [-.84, .04, -1.1], bracket: [-.94, .04, -1.3], clamp: [-1.0, .04, -1.4], mast: [-1.06, .04, -1.5], rf_connectors: [-.70, -.36, -.75], filter: [.60, .02, -.75], gasket: [.68, .02, -.60], radome: [.76, .02, -.45], array: [.86, .02, -.28], screws: [.98, .02, -.10] } }, lamp: [-.35, 1, .42],
    line: 'vec4 line(vec3 c, vec3 w, vec2 m) { float own = step(.25, max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))); return vec4(mix(vec3(.20, .22, .30), c, own), mix(.26, 1., own)); }',
    skin: `vec3 skin(Bit b) {
      vec3 r = reflect(-b.v, b.n), c, h = hue(.5 + (b.w.x - near.x) * .36 - (b.w.y - near.y) * .25); float f = pow(1. - max(dot(b.n, b.v), 0.), 4.), up = .5 + .5 * b.n.y, lit = mix(.74, 1., b.sun), e = room(r);
      if (b.mat < .5) c = vec3(.955, .96, .975) * (.76 + .26 * up) * lit * mix(.86, 1., b.tone) + (.035 + .42 * f) * e * .55;
      else if (b.mat < 1.5) c = vec3(.80, .82, .87) * (e * .92 + .05) * mix(.8, 1., b.sun);
      else if (b.mat < 2.5) c = vec3(.050, .054, .068) + (.05 + .3 * f) * e;
      else if (b.mat < 3.5) c = vec3(.035, .04, .06) + (.13 + .7 * f) * e;
      else c = vec3(.075, .085, .13) * (.6 + .6 * lit) + (.06 + .3 * f) * e;
      c *= mix(vec3(.40, .45, .60), vec3(1.), b.ao); float gap = smoothstep(.12, .75, 1. - b.ao);
      c = mix(c, h * 1.15, gap * glow * .85); c = mix(c, h * (.55 + .6 * e), owned(b.part) * mineK * .34); ${NIGHT.skin} return mix(c, h, b.picked * .5); }`, ...NIGHT.ink },
  // where a device stands at its stop, and how it is turned. The jet: nose down to the right and a little towards
  // you, rolled so that the top of both wings shows.
  view: (i, id, t, a, dev) => i && !dev ? { x: t ? 0 : id === 'heli' ? .42 : .46, y: t ? .5 : -.02, size: t ? (id === 'heli' ? .32 : .34) : id === 'board' ? .50 : id === 'heli' ? .53 : .58, ...(id === 'heli' ? { reach: t ? .34 : .5 } : {}), ry: id === 'mark' ? -.1 : 0, wait: { x: t ? .6 : .84, y: t ? .8 : .56, size: .11 } }
    : { x: t && id === 'jet' ? -.13 : 0, y: t ? (i ? -.06 : -.30) : i ? (id === 'jet' ? -.025 : -.10) : -.235, size: t ? (id === 'heli' ? .34 : id === 'jet' ? .355 : id === 'drone' ? .36 : .46) : { radio: .50, car: .60, drone: .62, speaker: .50, heli: .60, jet: i ? .66 : .56 }[id], ry: { jet: .35, car: .2, drone: 0, radio: -.25, speaker: .1, heli: 0 }[id] || 0, rx: id === 'jet' ? .119 : -.06, rz: id === 'jet' ? .066 : 0, reach: id === 'jet' ? (t ? .20 : i ? .40 : .45) : id === 'heli' && t ? .38 : .62, wait: { x: t ? .60 : .66, y: t ? [-.02, .36, .30, .25][i] ?? .36 : i ? .30 : .16, size: .12 } },
  quiet: 'smoothstep(-.52, -.66, s.y)', swarm: { rest: .12, hush: 1, pool: false, look: NIGHT.points }, dust: .5, faint: .5, aheadLook: NIGHT.ahead, dustLook: NIGHT.dust,
  setup(a) { a.floor = a.F.floor([.10, .12, .24], .42); NIGHT.start(a); },
  frame(a) { NIGHT.frame(a); const s = Math.max(1, a.stop), d = a.D[a.k]; a.floor.visible = !!d; a.floor.position.set(a.pos[s].x, a.pos[s].y - (a.k === 'jet' ? (a.i ? .82 : .64 + .18 * a.e) : a.k === 'drone' ? .72 : a.k === 'heli' ? .62 : a.k === 'board' ? .74 : Math.max(.36, -(d?.low ?? -.6)) + .02), a.pos[s].z); a.floor.material.uniforms.strength.value = .42 * (1 - a.trip) * (1 - a.open * .5) * (1 - NIGHT.k); },
});
