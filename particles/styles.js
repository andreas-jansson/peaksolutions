/* Ten styles of particle for the signals of the assembled devices: what a point looks like, how many there are and how
 * tidy they fly. Where they fly is the site's own (js/site.js), which reads window.PEAK_LOOKS. Style 0 is today's.
 *
 *   size   on screen, in px           vary   how much the size differs        many   share of all points
 *   al     opacity                    fuzz   how far they stray (1: today)    grain  > 0: evenly spaced, this many round a ring
 *   rest   opacity on the surface     dot    how one is drawn (see DOT)       pal    colours (see PAL)
 */
window.STYLES = [
  { name: 'Today', text: 'Points of very different sizes, spread out loosely.', size: 0, vary: 1, many: .6, al: 1, fuzz: 1, grain: 0, rest: 1, dot: 0, pal: 0 },
  { name: 'Fine dust', text: 'Twice as many points, all tiny. Smooth, like airbrush.', size: 1.25, vary: .15, many: 1, al: .62, fuzz: .75, grain: 0, rest: .7, dot: 1, pal: 0 },
  { name: 'Silk', text: 'Every point on its line, so they run together to thin threads.', size: 1.35, vary: 0, many: 1, al: .55, fuzz: .03, grain: 0, rest: .5, dot: 1, pal: 1 },
  { name: 'Soft light', text: 'Few, large and out of focus, like lights at night.', size: 22, vary: 1, many: .014, al: .55, fuzz: .5, grain: 0, rest: 0, dot: 2, pal: 2 },
  { name: 'Vapour', text: 'No points to be seen, only soft clouds of colour.', size: 34, vary: .4, many: .10, al: .085, fuzz: .8, grain: 0, rest: 0, dot: 3, pal: 2 },
  { name: 'Glass beads', text: 'Small shaded balls, evenly spaced as on a string.', size: 6.6, vary: 0, many: .5, al: 1, fuzz: 0, grain: 15, rest: 0, dot: 4, pal: 3 },
  { name: 'Streaks', text: 'Thin strokes that point the way they fly.', size: 24, vary: .5, many: .075, al: .9, fuzz: .5, grain: 0, rest: 0, dot: 5, pal: 4 },
  { name: 'Pixels', text: 'Sharp little squares on a fixed grid. Digital.', size: 3, vary: 0, many: .4, al: .92, fuzz: .7, grain: 0, rest: .6, dot: 6, pal: 5 },
  { name: 'Halftone', text: 'Printed dots on a grid, larger where the signal is strong.', size: 6.6, vary: 0, many: .16, al: 1, fuzz: .8, grain: 0, rest: 0, dot: 7, pal: 6 },
  { name: 'Drawing marks', text: 'Small plus signs, evenly spaced, as in a technical drawing.', size: 7.5, vary: 0, many: .5, al: .95, fuzz: 0, grain: 10, rest: 0, dot: 8, pal: 7 },
  { name: 'Graphite', text: 'Fine black dust with a few blue points. No other colours.', size: 1.4, vary: .5, many: .9, al: .6, fuzz: .6, grain: 0, rest: .6, dot: 1, pal: 8 },
];
window.PEAK_LOOKS = (cfg) => {
  const st = window.STYLE_STATE, num = (v) => { const s = `${v}`; return s.includes('.') ? s : `${s}.`; }, table = (k) => `float[11](${STYLES.map((s) => num(s[k])).join(', ')})`;
  const U = { sty: { value: st.i }, dip: { value: 1 } }; let to = st.i;
  st.set = (i) => { to = i; if (st.api?.still) U.sty.value = i; };
  const PAL = `vec3 ramp(vec3 a, vec3 b, vec3 c, float h) { h = clamp(h, 0., 1.) * 2.; return h < 1. ? mix(a, b, h) : mix(b, c, h - 1.); }
    vec3 pal(int i, float h, float r) { return i == 0 ? hue(h) : i == 1 ? ramp(vec3(.05, .42, .98), vec3(.24, .22, 1.), vec3(.60, .22, .98), h) : i == 2 ? ramp(vec3(.10, .72, .95), vec3(.42, .36, 1.), vec3(1., .36, .70), h) : i == 3 ? ramp(vec3(.02, .66, .74), vec3(.05, .38, .96), vec3(.20, .16, .78), h) : i == 4 ? ramp(vec3(.0, .66, .92), vec3(.10, .34, 1.), vec3(.38, .20, .98), h)
      : i == 5 ? (r > .90 ? vec3(1., .20, .56) : vec3(.12, .26, 1.)) : i == 6 ? ramp(vec3(.05, .06, .12), vec3(.10, .16, .52), vec3(.12, .28, 1.), h) : i == 7 ? ramp(vec3(.05, .07, .16), vec3(.16, .18, .60), vec3(.49, .14, .98), h) : r > .95 ? vec3(.12, .28, 1.) : vec3(.06, .07, .10) + .26 * r; }`;
  const work = (w) => { const a = 'vec3 work(float a, float b, float c, float sd) {'; let s = w.replace(a, `${a} float g = GRAIN[sty]; bool thread = FUZZ[sty] < .1; if (g > 0.) { float k = mode == 1 ? floor(g * (floor(b * 6.) + 1.) * .62) : mode == 5 ? floor(g * 2.4) : mode == 2 ? 8. : mode == 8 ? 26. : g * 3.; c = (floor(c * k) + .5) / k; if (mode == 2) b = (floor(b * 13.) + .5) / 13.; if (mode == 4 && a < .5) b = (floor(b * 26.) + .5) / 26.; } else if (thread && mode == 2) c = (floor(c * 5.) + .5) / 5.;`);
    for (const k of ['.22', '.055', '.035']) s = s.replace(`(fract(sd * 9177.) - .5) * ${k}`, `(fract(sd * 9177.) - .5) * FUZZ[sty] * ${k}`); s = s.replace('(fract(sd * 811.) - .5) * .02', '(fract(sd * 811.) - .5) * FUZZ[sty] * .02'); return s.replace('sqrt(fract(sd * 97.))', 'sqrt(thread ? (floor(fract(sd * 97.) * 3.) + .6) / 3. : fract(sd * 97.))'); };
  return { ...cfg, ink: { ...cfg.ink, base: '../' },
    view: (i, ...r) => { const w = cfg.view(i, ...r), t = r[1]; return i ? { ...w, size: w.size * (t ? .95 : .94), y: w.y + (t ? .08 : .06) } : w; },
    swarm: { ...cfg.swarm, count: innerWidth < 860 ? 50000 : 150000, uniforms: U, time: true,
      work: (w) => `uniform int sty; uniform float dip; const float SIZE[11] = ${table('size')}, VARY[11] = ${table('vary')}, MANY[11] = ${table('many')}, OPAC[11] = ${table('al')}, FUZZ[11] = ${table('fuzz')}, GRAIN[11] = ${table('grain')}, REST[11] = ${table('rest')}, DOTS[11] = ${table('dot')}, PALS[11] = ${table('pal')}; varying vec3 vT; float gK = 0.; ${PAL} ${work(w)}`,
      // the links of a taken-apart device keep their own points, whatever the style
      look: `{ float r = fract(sd * 4409.7), link1 = onLink(sd), dim = al / (.5 + .42 * sd); bool plain = sty == 0 || link1 > .5; vT = vec3(plain ? 0. : DOTS[sty], 0., r); gK = plain ? 0. : 1.;
        if (fract(sd * 2713.3) > (link1 > .5 ? .7 : MANY[sty])) al = 0.; else if (!plain) { c = mix(pal(int(PALS[sty] + .5), gHue, r), vec3(.86, .97, 1.), kW * (sty == 5 ? 0. : .7)); bool lies = sd <= .36 && !keeps(sd); al = OPAC[sty] * (lies ? dim * REST[sty] : sty == 5 || sty == 9 ? smoothstep(.02, .22, dim) : sty == 8 ? step(.03, dim) : dim); float len = -(viewMatrix * vec4(p, 1.)).z; float v = mix(1., .45 + 1.1 * r * r, VARY[sty]); z = SIZE[sty] * v * len / 6.4 * (keeps(sd) ? (sty == 4 ? .24 : sty == 3 ? .36 : .55) : 1.); if (mode == 3 && !keeps(sd) && (sty == 5 || sty == 9)) { z *= .5; al *= .5; } if (sty == 5 || sty == 9) z *= mix(.35, 1., smoothstep(0., .5, dim)); if (sty == 8) z *= (.14 + .90 * pow(r, 5.)) * (.45 + .55 * clamp(dim * 1.3, 0., 1.)); if (trip > 0.) z *= mix(1., clamp(4. / max(len, .5), .3, 1.6), trip); }
        al *= dip; }`,
      finish: `if (gK > .5) { if (sty == 7 || sty == 8) { float g = (sty == 7 ? 4. : 7.) * px; vec2 s = (gl_Position.xy / gl_Position.w * .5 + .5) * res; s = (floor(s / g) + .5) * g; gl_Position.xy = (s / res * 2. - 1.) * gl_Position.w; if (sty == 7) gl_PointSize = floor(3. * px + .5); }
        if (sty == 6) { vec4 h = gl_Position; float fr = front; now = clock - .07; vec3 b2 = base; move(b2, f, sd); now = clock; front = fr; vec4 q4 = projectionMatrix * viewMatrix * vec4(b2, 1.); vec2 d = (h.xy / h.w - q4.xy / q4.w) * res; float l = length(d); vT.y = atan(d.y, d.x); vA *= smoothstep(.15, .9, l / px) * step(l, 90. * px); } }`,
      dot: `varying vec3 vC, vT; varying float vA; void main() { if (vA < .004) discard; int k = int(vT.x + .5); vec2 u = (gl_PointCoord - .5) * 2.; u.y = -u.y; float d = length(u), a = 1.; vec3 c = vC;
        if (k == 0) a = smoothstep(1., .68, d); else if (k == 1) a = smoothstep(1., .45, d);
        else if (k == 2) { a = exp(-d * d * 3.2) * smoothstep(1., .7, d) + .22 * smoothstep(.95, .8, d) * smoothstep(.55, .8, d); }
        else if (k == 3) { float e = max(0., 1. - d * d); a = e * e; }
        else if (k == 4) { if (d > 1.) discard; vec3 n = vec3(u, sqrt(max(0., 1. - d * d))); float l = dot(n, normalize(vec3(-.45, .70, .55))), rim = pow(1. - n.z, 2.5); c = mix(c * .42, c * 1.12 + .10, smoothstep(-.5, .9, l)); c += rim * .30 * vec3(.75, .88, 1.); c = mix(c, vec3(1.), .92 * smoothstep(.93, .985, dot(n, normalize(vec3(-.38, .55, .74))))); a = smoothstep(1., .86, d); }
        else if (k == 5) { float s = sin(vT.y), o = cos(vT.y); vec2 v = vec2(u.x * o + u.y * s, -u.x * s + u.y * o); float w = .018 + .060 * smoothstep(-1., .9, v.x); a = smoothstep(w, w * .35, abs(v.y)) * smoothstep(-1., .7, v.x) * smoothstep(1., .93, v.x); }
        else if (k == 7) a = smoothstep(1., .84, d);
        else if (k == 8) { vec2 m = abs(u); a = smoothstep(.20, .12, min(m.x, m.y)) * step(max(m.x, m.y), .95); }
        if (a * vA < .003) discard; gl_FragColor = vec4(c, a * vA); }` },
    setup(a) { cfg.setup(a); st.api = a; },
    frame(a) { cfg.frame(a); if (to !== U.sty.value) { U.dip.value = Math.max(0, U.dip.value - a.dt * 5); if (U.dip.value === 0) U.sty.value = to; } else U.dip.value = Math.min(1, U.dip.value + a.dt * 3); st.frame?.(a); },
  };
};
