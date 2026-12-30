/* Five versions of the black dust in the air (d1 to d5). Each is an entry in AIR:
 *   box, n, shape(t)   the room that is repeated round the camera, how many points are in it, and where each one is
 *   drift              GLSL: how a point moves by itself, before the room is wrapped round the camera
 *   move               GLSL: the last word on where it is
 *   tone               GLSL: how black it is (al) at the distance d. After this the words of the page are kept clear
 *   look               GLSL: its size (z), and what the drawing of it needs (c)
 *   dot                the fragment shader, when it is not a round dot
 */
(() => {
  'use strict';
  const O = window.OPT, INK = 'vec3(.043, .047, .07)', R = Math.random;
  // a room filled evenly: one point in each cell, `loose` (0..1) from its middle. No heaps and no holes, as when points fall where they like
  const cells = (nx, ny, nz, step, loose, deep = step) => ({ box: [nx * step, ny * step, nz * deep], n: nx * ny * nz, shape: (t) => { const i = Math.round(t * nx * ny * nz); return [i % nx, Math.floor(i / nx) % ny, Math.floor(i / nx / ny)].map((v, q) => (v + .5 + (R() - .5) * loose) * (q > 1 ? deep : step)); } });
  // `size` in px on the screen, whatever the distance
  const px = (size) => `float deep = -(viewMatrix * vec4(p, 1.)).z, size = ${size}; z = size * deep / 6.4;`;
  const mark = (body) => `uniform float px; varying vec3 vC; varying float vA; void main() { if (vA < .004) discard; ${body} if (a < .01) discard; gl_FragColor = vec4(${INK}, vA * a); }`;

  const AIR = {
    // 1 · many, equally small, equally sharp and evenly spread. Distance is only a lighter tone
    d1: { ...cells(42, 28, 34, .72, .8), tone: 'al = mix(.26, .62, smoothstep(16., 4., d)) * smoothstep(21., 12., d) * smoothstep(1., 2.4, d);', look: px('1.5') },

    // 2 · open rings: the nearer to the camera, the larger and thinner. In the distance they close to a dot
    d2: { ...cells(17, 11, 14, 1.8, .8), tone: 'al = mix(.34, .62, smoothstep(4., 9., d)) * smoothstep(23., 13., d) * smoothstep(.9, 2., d);', look: `${px('mix(2.6, 20., pow(smoothstep(14., 1.6, d), 1.8))')} c = vec3(size, 0., 0.);`,
      dot: mark('float s = vC.x, r = length(gl_PointCoord - .5) * s, e = .55 / max(px, 1.), R = s * .5 - e, w = mix(R, 1.05, smoothstep(3.4, 5., s)), a = smoothstep(R + e, R - e, r) * smoothstep(R - w - e, R - w + e, r + step(s, 3.4) * 9.);') },

    // 3 · reference marks in a true grid, as on a drawing. A reading plane goes through them, away from the visitor
    d3: { ...cells(20, 14, 6, 1.5, 0, 4.4), drift: '', tone: 'float scan = d - mod(now * 3.4, 34.); al = (.48 + .5 * still * exp(-scan * scan * .5)) * smoothstep(22., 9., d) * smoothstep(1.4, 3.2, d);', look: `${px('clamp(60. / d, 3.4, 13.)')} c = vec3(size, 0., 0.);`,
      dot: mark('vec2 q = abs(gl_PointCoord - .5) * vC.x; float e = .5 / max(px, 1.), a = max(smoothstep(.5 + e, .5 - e, q.x) * step(q.y, vC.x * .5 - .2), smoothstep(.5 + e, .5 - e, q.y) * step(q.x, vC.x * .5 - .2));') },

    // 4 · air in a wind tunnel: short thin lines that flow past the device and give way to it. On the way to the next one they point where the visitor is going
    d4: { ...cells(18, 12, 15, 1.75, .9), uniforms: ['here', 'going'], head: 'uniform vec3 here; uniform float going; vec3 gDir; const vec3 WIND = vec3(-.955, .285, -.08); vec3 round_(vec3 p) { vec3 q = p - here; float x = dot(q, WIND); vec3 r = q - WIND * x; float R = length(r); return p + r / max(R, .05) * (sqrt(R * R + 1.5 / (1. + x * x * .55)) - R); }',
      drift: 'p += WIND * now * .62 * still;', move: 'vec3 at0 = round_(p); gDir = mix(round_(p + WIND * .2) - at0, vec3(0., 0., .2), going); p = mix(at0, p, going);',
      tone: 'al = (.30 + .5 * fract(sd * 57.3)) * smoothstep(21., 10., d) * smoothstep(1.2, 3., d);',
      look: `${px('mix(clamp(210. / d, 14., 34.) * (.72 + .45 * fract(sd * 91.7)), 40., going)')} { vec4 A = projectionMatrix * viewMatrix * vec4(p, 1.), B = projectionMatrix * viewMatrix * vec4(p + gDir, 1.); vec2 v = (B.xy / max(B.w, .01) - A.xy / max(A.w, .01)) * vec2(asp, -1.); c = vec3(normalize(v + 1e-5), size); }`,
      dot: mark('vec2 q = (gl_PointCoord - .5) * vC.z; float l = dot(q, vC.xy) / vC.z, w = abs(q.x * vC.y - q.y * vC.x), e = .5 / max(px, 1.), a = smoothstep(.42 + e, .42 - e, w) * smoothstep(-.5, .42, l) * smoothstep(.5, .46, l);') },

    // 5 · the air is empty. The points lie in one surface under the device, and a slow wave goes out from it
    d5: { ...cells(72, 1, 60, .42, 0), box: [72 * .42, 20, 60 * .42], uniforms: ['here', 'level'], head: 'uniform vec3 here; uniform float level; float gWave;', drift: '',
      move: '{ float r = length(p.xz - here.xz); gWave = sin(r * 2.5 - now * 1.5 * still) * smoothstep(.3, 1.6, r) * exp(-r * .13); p.y = level + gWave * .075; }',
      tone: 'al = (.50 + .34 * gWave) * smoothstep(19., 7., d) * smoothstep(1.4, 3.4, d);', look: `${px('clamp(15. / d, 1.3, 3.2) * (1. + .3 * gWave)')}` },
  };

  // no mark next to the words at the foot of the page: there it would read as punctuation
  for (const k in AIR) AIR[k].look += ' al *= mix(1., smoothstep(-.74, -.48, s.y), words);';

  const D = O.air2 = AIR[O.key] || {}, V3 = { x: 0, y: 0, z: 0 }; let level = null;
  O.D[O.key] = {};
  // once a frame: where the device is, how far on the way, and how high the surface lies
  O.breathe = (a) => { const U = a.dust?.U; if (!U || !D.uniforms) return; const p = a.pos[Math.max(2, a.stop)] || V3, k = O.still ? 1 : 1 - Math.exp(-a.dt * 5);
    if (U.going) U.going.value = a.trip; if (U.here) { if (!U.here.set) { U.here.set = 1; U.here.value.copy(p); } U.here.value.lerp(p, a.trip > .5 ? 1 : k); }
    if (U.level) { const y = (a.floor?.position?.y ?? p.y - 1) - .02, to = a.floor?.visible === false ? p.y - 1.2 : y; level = level === null ? to : level + (to - level) * k; U.level.value = level; } };
  // the same stop in the next design
  addEventListener('click', (e) => { const l = e.target.closest?.('.step a[href*="?at="]'); if (l) l.href = l.getAttribute('href').replace(/\?at=.*/, `?at=${document.documentElement.dataset.at || 'top'}`); }, true);
})();
