/* The second half of the page, from Process to Contact: after the last device the light goes out. The devices are black, very
 * near, and only their edges catch the light. js/site.js calls it: the strings go into the shaders, view() and fit() say where
 * things stand, start() puts the ground behind the stage, and frame() turns the light down and up. near: the devices are close up (a large window).
 * With data-day on <html> the page stays white (the designs in options/ that are drawn for it).
 */
window.NIGHT = (() => {
  'use strict';
  const root = document.documentElement, on = !('day' in root.dataset), IDS = ['process', 'services', 'record', 'lab', 'contact'], $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, big = matchMedia('(min-width: 901px)'), low = matchMedia('(min-width: 600px) and (max-height: 560px)');   // a large window, and a phone on its side

  /* ---------- the light ---------- */
  // night: how dark it is. say1, say2: the words of the stop, [left, foot, right, top] from -1 to 1; the coloured points keep away from them (by sayK)
  const v = (value) => ({ value }), U = { night: v(0), sayK: v(0), say1: v([0, 0, 0, 0]), say2: v([0, 0, 0, 0]) };
  const ink = { uniforms: U, head: `uniform float night, sayK; uniform vec4 say1, say2;
    float clear(vec4 b, vec2 s) { vec2 d = max(b.xy - s, s - b.zw) * vec2(asp, 1.); return b.z > b.x ? smoothstep(.0, .09, max(d.x, d.y)) : 1.; }` };
  const skin = 'if (night > 0.) c = mix(c, c * vec3(.085, .09, .115) + 1.25 * pow(1. - max(dot(b.n, b.v), 0.), 2.4) * mix(vec3(.92, .95, 1.), h * 1.5, .62) * (.30 + .70 * b.ao), night);';
  const points = 'c = mix(c, vec3(1.), .12 * night); { vec4 q9 = projectionMatrix * viewMatrix * vec4(p, 1.); vec2 s9 = q9.xy / max(q9.w, .01); al *= mix(1., clear(say1, s9) * clear(say2, s9), sayK); }';
  const ahead = 'c = mix(c, vec3(1.), .12 * night);', dust = 'c = mix(c, vec3(.86, .90, 1.), night);';

  /* ---------- where things stand ---------- */
  // The place of a stop: in a large window the device is very near and runs out of the page; in the Lab it is whole, between the
  // words and the tools. On a phone it stands above the words.
  const view = (id, tall) => {
    if (!on || !IDS.includes(id)) return null; const W = innerWidth, H = innerHeight;
    if (tall && !big.matches) return { wait: id === 'process' ? { x: .60, y: .60, size: .12 } : { x: .62, y: .78, size: .10 }, ...{ process: { x: .16, y: .14, size: .56, rx: -.16 }, services: { x: .34, y: .46, size: .66, rx: -.35, ry: .2 }, record: { x: .30, y: .50, size: .56, ry: .1 }, lab: { x: .04, y: .50, size: .38 }, contact: { x: .30, y: .44, size: .52, ry: .2 } }[id] };
    if (!big.matches) return null;
    if (id === 'lab') { const text = 440 + W * .028, tools = Math.min(H * .325, W * .24), room = W - text - tools, size = Math.min(.66, room / H * .83); return { x: (text + room * .54) / W * 2 - 1, y: -.02, size, reach: .5, wait: { x: (text + room * .5) / W * 2 - 1, y: .68, size: .07 } }; }
    return { process: { x: .36, y: .09, size: 1.28, rx: -.16, ry: .95 }, services: { x: .62, y: -.22, size: 1.70, rx: -.35, ry: .2 }, record: { x: .58, y: -.10, size: 1.50, ry: .1 }, contact: { x: .56, y: .04, size: 1.3, ry: .2 } }[id]; };
  // The other things that can stand at a stop (data-form) have other shapes than the first one: how much smaller (s), moved and turned
  const SAME = { s: 1, x: 0, y: 0, rx: 0, ry: 0 }, FIT = { services: { pulse: { s: .42, x: -.10, y: .06 }, prompt: { s: .44 } }, record: { radio: { s: .50, x: -.22, y: .09, ry: -.25 }, net: { s: .5 } } }, FIT_TALL = { services: { pulse: { s: .56, x: -.12 }, prompt: { s: .50, x: -.10 } }, record: { radio: { s: .64, x: -.24, y: .06, ry: -.2 }, net: { s: .50, x: -.16 } }, lab: { map: { s: .84, y: -.06 } } };
  const fit = (id, form) => { const q = on && (big.matches ? FIT : low.matches ? {} : FIT_TALL)[id]?.[form]; return q ? { ...SAME, ...q } : SAME; };

  /* ---------- the workbench of the Lab ---------- */
  // Squared paper that fades out, and the tools along the right side, drawn with a fine pen. Each stands upright with its point up, at 0, 0
  const f = (x) => +x.toFixed(1), path = (d, c = '') => `<path d="${d}"${c ? ` class="${c}"` : ''} pathLength="1"/>`, line = (x0, y0, x1, y1, c) => path(`M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`, c), ring = (x, y, r, c) => path(`M${f(x - r)} ${f(y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0`, c), many = (n, g) => Array.from({ length: n }, (_, i) => g(i)).join('');
  const TOOLS = {
    probe: () => { const P = [[0, .7], [16, 1.8], [16, 4], [44, 4.6], [44, 8.5], [62, 10], [66, 15], [73, 15], [77, 10.5], [196, 11.5], [214, 8.5], [214, 6], [262, 3.6]];   // how far down, half as wide
      return path(`${P.map(([y, w], i) => `${i ? 'L' : 'M'}${w} ${y}`).join('')}${[...P].reverse().map(([y, w]) => `L${-w} ${y}`).join('')}Z`) + [[16, 4], [44, 8.5], [214, 8.5]].map(([y, w]) => line(-w, y, w, y)).join('') + [[24, 4.2], [32, 4.4], [70, 15], [92, 10.7], [98, 10.8], [224, 5.6], [233, 5.1], [242, 4.7], [251, 4.3]].map(([y, w]) => line(-w, y, w, y, 'thin')).join('') + line(-5.5, 108, -5.5, 186, 'thin')
        + path('M10.6 84C44 84 50 118 48 156S38 214 40 236', 'wire') + path('M36.5 236H43.5L46 262L42 300L40 306L38 300L34 262ZM34 262H46M40 262V300') + path('M-1.6 262C-1.6 380 30 420 30 540S-14 700 -14 900', 'wire') + path('M2.4 262C2.4 378 34 420 34 540S-10 700 -10 900', 'wire'); },
    caliper: () => path('M-9 0L9 0V470H-9Z') + path('M-9 22H-46C-52 22 -60 30 -66 44L-64 46C-50 40 -40 42 -32 50H-9') + path('M9 20H24L34 2L36 4L32 50H9') + path('M-16 132H16V236H-16Z') + path('M-16 136H-46C-52 136 -60 128 -66 114L-64 112C-50 118 -40 116 -32 108H-16V132') + path('M16 136H24L34 154L36 152L32 108H16V132') + path('M-9 158H9a2 2 0 0 1 2 2V206a2 2 0 0 1 -2 2H-9a2 2 0 0 1 -2 -2V160a2 2 0 0 1 2 -2Z') + ring(22, 222, 7) + ring(22, 222, 3.4, 'thin') + many(29, (i) => line(i % 5 ? 2 : -3, 252 + i * 7.4, 9, 252 + i * 7.4, 'thin')),
    cutters: () => path('M0 0C-12 10 -17 34 -16 58C-15 74 -9 84 -4 92C-22 118 -32 170 -33 232C-34 300 -28 356 -20 398C-16 408 -7 404 -8 394C-14 340 -17 290 -14 236C-12 188 -5 148 2 120') + path('M0 0C12 10 17 34 16 58C15 74 9 84 4 92C22 118 32 170 33 232C34 300 28 356 20 398C16 408 7 404 8 394C14 340 17 290 14 236C12 188 5 148 -2 120') + path('M0 2V62', 'thin') + ring(0, 90, 11) + ring(0, 90, 4, 'thin') + path('M-29 166C-31 240 -28 320 -17 392M29 166C31 240 28 320 17 392', 'thin'),
    solder: () => ring(0, 0, 46) + [40, 33, 26].map((r) => ring(0, 0, r, 'thin')).join('') + ring(0, 0, 14) + ring(0, 0, 5) + path('M40 0C52 40 44 84 62 120S70 168 58 178', 'wire'),
  };
  const bench = () => `<div class="bench"><i></i><svg viewBox="0 0 260 800">${[['probe', 206, 96, 1], ['caliper', 138, 150, 1], ['cutters', 35, 176, .92], ['solder', 76, 690, .9]].map(([t, x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">${TOOLS[t]()}</g>`).join('')}</svg></div>`;

  /* ---------- once a frame ---------- */
  // LIGHT: where the faint light on the ground stands at each stop, from the top left
  const LIGHT = [[.66, .50], [.64, .42], [.74, .58], [.74, .48], [.56, .50], [.74, .52]]; let ground, lamp, paper, tools, first = 0, k = 0, tick = 0, was = false, mx = 0, my = 0;
  const start = (a) => {
    if (!on) return; first = a.secs.findIndex((s) => s.id === IDS[0]) - 1; IDS.forEach((id) => document.getElementById(id).classList.add('night'));
    ground = document.createElement('div'); ground.className = 'ground'; ground.setAttribute('aria-hidden', 'true'); ground.innerHTML = `<div class="lamp"></div>${bench()}`; $('#stage').before(ground); [lamp, paper, tools] = [$('.lamp', ground), $('.bench', ground), $('.bench svg', ground)]; };
  // where words stand when their section is at the top of the window
  const range = document.createRange(), words = (s, q) => { const t = s.getBoundingClientRect(), b = [9, 9, -9, -9]; for (const e of $$(q, s)) { range.selectNodeContents(e); const r = e.matches('form') ? e.getBoundingClientRect() : range.getBoundingClientRect(); if (r.width < 3 || r.height < 3) continue; b[0] = Math.min(b[0], r.left / innerWidth); b[1] = Math.min(b[1], (r.top - t.top) / innerHeight); b[2] = Math.max(b[2], r.right / innerWidth); b[3] = Math.max(b[3], (r.bottom - t.top) / innerHeight); } return b[2] < 0 ? [0, 0, 0, 0] : [b[0] * 2 - 1, 1 - b[3] * 2, b[2] * 2 - 1, 1 - b[1] * 2]; };
  const frame = (a) => {
    if (!on) return; const r = a.T - first, near = (x, to, s) => (a.still ? to : x + (to - x) * (1 - Math.exp(-a.dt * s))); k = near(k, step(.14, .60, r), 12); if (k < .002) k = 0; if (k > .998) k = 1;
    U.night.value = k; ground.style.visibility = k ? 'visible' : 'hidden'; if (!k && !was) { U.sayK.value = 0; return; } was = k > 0; ground.style.opacity = k.toFixed(3); const dark = k > .5; if (root.classList.contains('dark') !== dark) { root.classList.toggle('dark', dark); $('meta[name=theme-color]')?.setAttribute('content', dark ? '#07080c' : '#ffffff'); } root.classList.toggle('black', k === 1);
    const i = cl(Math.floor(r), 0, 4), u = step(.1, .9, r - i), L = big.matches ? LIGHT[i].map((q, j) => mix(q, LIGHT[i + 1][j], u)) : low.matches ? [mix(.5, .74, step(1.1, 1.9, r)), .5] : [.5, mix(.46, .25, step(1.1, 1.9, r))]; lamp.style.transform = `translate(${((L[0] - .5) * 100).toFixed(2)}vw, ${((L[1] - .5) * 100).toFixed(2)}vh)`;
    const stop = Math.round(r), d = Math.abs(r - stop), lab = 1 - step(.10, .55, Math.abs(r - 4)); U.sayK.value = stop < 1 ? 0 : 1 - step(.08, .34, d); if (U.sayK.value && !(tick++ % 8)) { const s = a.secs[first + stop]; U.say1.value = words(s, 'h2, .lede'); U.say2.value = words(s, '.choice > li > button:not(:has(b)), .choice button :is(b, em), .choice .on :is(p, .apart), form, .steps p'); }
    paper.style.opacity = lab.toFixed(3); paper.style.visibility = lab > .004 ? 'inherit' : 'hidden'; paper.classList.toggle('in', lab > .5); tools.style.opacity = (1 - step(0, .5, a.open)).toFixed(3); if (lab > .004 && !a.still) { const m = a.F.mouse; mx = near(mx, m.on ? m.nx : 0, 2.4); my = near(my, m.on ? m.ny : 0, 2.4); tools.style.transform = `translate(${(mx * 9).toFixed(1)}px, ${(my * 7).toFixed(1)}px)`; } };
  return { on, get near() { return on && big.matches; }, ink, skin, points, ahead, dust, view, fit, start, frame, get k() { return k; } };
})();
