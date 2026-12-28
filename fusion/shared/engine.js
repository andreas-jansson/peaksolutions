/* Ink and swarm: the engine under the designs in fusion/.
 *
 * A device can be drawn two ways at once: as the blueprint of the current site
 * (white solids, black outline, inner lines) and as a cloud of coloured
 * points. A page says which of the two shows where, with one GLSL function:
 *
 *     float field(vec3 w, vec2 s, float o)      1 = ink, 0 = swarm
 *       w: the place in the scene, s: the place on screen (-1…1 up and down,
 *       -aspect…aspect across), o: when this part goes on in the build, 0…1
 *
 * const F = await FUSION({ canvas, field, move, look, head, uniforms })
 *   F.device(id)     → a drawing: { obj, U: { M, apart, show, spin, beat, pen }, parts, sample(n, edges) }
 *   F.cloud(n)       → the points: { obj, U, to(sampleA, sampleB) }, morphing from A to B with U.t
 *   F.shape(n, fn)   → a sample from fn(i/n) → [x, y, z]; F.text(n, 'WORDS', { font, width })
 *   F.place(id, { x, y, z, s, rx, ry })  → a Matrix4 for M, mA and mB, in the device's own best attitude
 *   F.size(fn), F.loop(fn)
 * `move(inout vec3 p, float f, float sd)` and `look(vec3 p, float f, float sd,
 * inout vec3 c, inout float al, inout float px)` let a page steer the points.
 * Needs js/models/<id>.js, an importmap for three, and styles/shared/content.js.
 */
window.FUSION = async (o) => {
  const [THREE, { GLTFLoader }, BGU] = await Promise.all([import('three'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/BufferGeometryUtils.js')]);
  const P = window.PEAK, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = Math.random;
  const r = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: true }); r.setClearColor(0xffffff, 0); r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.05, 200); cam.position.z = 6;
  const S = { now: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, asp: { value: 1 }, ptr: { value: V(99, 99, 0) }, px: { value: 1 }, still: { value: P.still ? 0 : 1 }, ...(o.uniforms || {}) };
  const COMMON = `uniform float now, asp, px, still, spin, beat; uniform vec2 res; uniform vec3 ptr;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float wave(vec3 p) { return sin(p.x * 2.3 + sin(p.y * 1.7 + 1.3) * 1.4) * .34 + sin(p.y * 3.1 + sin(p.z * 2.1) * 1.2) * .33 + sin(p.z * 2.7 + sin(p.x * 3.3 + 4.) * 1.1) * .33; }
    vec3 drift(vec3 p, float s) { return vec3(sin(p.y * 2.1 + now * .6 + s * 6.3), sin(p.z * 2.3 - now * .5 + s * 9.1), sin(p.x * 1.9 + now * .7 + s * 4.7)); }
    vec3 seat(vec3 p, vec3 off, vec3 hub, vec2 k, float apart) {
      if (k.y > .5 && k.y < 1.5) { float a = spin * hub.z; vec2 d = p.xz - hub.xy; p.xz = hub.xy + mat2(cos(a), -sin(a), sin(a), cos(a)) * d; }
      if (k.y > 1.5 && k.y < 2.5) p.z += beat * .05;
      float u = 1. - k.x; return p + off * smoothstep(.45 * u, .55 + .45 * u, apart); }
    ${o.head || ''}
    ${o.field || 'float field(vec3 w, vec2 s, float o) { return 1.; }'}`;
  const DRAW_V = 'uniform mat4 M; uniform float apart; varying vec3 vW; varying vec2 vS; varying float vO;';
  const DRAW_F = `uniform float show, pen; varying vec3 vW; varying vec2 vS; varying float vO; bool gone() { float f = field(vW, vS, vO) * show; return f < .004 || f < hash(floor(gl_FragCoord.xy / max(1., res.y / 700.))); }`;

  /* ---------- a device as a drawing ---------- */
  const DARK = /gasket|feet|wheel_[fr]|tyre|rubber/, PALE = /canopy|windscreen|radar|engine|frame|arm_|strap|asic|board|esc|fc$|vtx|seat|dash|floor|woofer|driver|passive|baffle|ecu|sbc|can_hat|knob|motor/;
  const LANE = { c: ['2b5bff', '1f74f5', '1489e6', '0a96d6'], p: ['7a3ff2', '9a3fe8'], j: ['00968a', '009b77', '0a9d62', '1f9e4e'] };
  const cache = {}, rnd = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }; };
  const device = (id) => (cache[id] ||= (async () => {
    const text = atob(window.PS_MODELS[id]), bin = new Uint8Array(text.length); for (let i = 0; i < text.length; i++) bin[i] = text.charCodeAt(i);
    const node = (await new Promise((a, b) => new GLTFLoader().parse(bin.buffer, '', a, b))).scene.getObjectByName(id); node.updateWorldMatrix(true, true);
    const all = [], box = new THREE.Box3(), v = V(); node.traverse((m) => { if (!m.isMesh && !m.isLineSegments && !m.isLine) return; const [part, kind = ''] = m.name.replace(`${id}_`, '').split('__'); all.push({ m, part, kind }); if (m.isMesh && !kind) box.expandByObject(m); });
    const c = box.getCenter(V()); let far = 0; all.forEach(({ m, kind }) => { if (kind || !m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) far = Math.max(far, v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).distanceTo(c)); });
    const norm = new THREE.Matrix4().makeScale(1 / far, 1 / far, 1 / far).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)), info = {};
    all.forEach(({ m, part, kind }) => { if (kind || !m.isMesh) return; const b = new THREE.Box3().setFromObject(m).applyMatrix4(norm), mid = b.getCenter(V()), ud = m.userData || {}, e = ud.ex || [0, 0, 0], q = rnd(id + part); info[part] = { name: part, mid, seq: ud.seq || [0, 1], size: b.getSize(V()).length(), off: V(e[0], e[2], -e[1]).multiplyScalar(1.25 / far).addScaledVector(mid, .42).add(V(q() - .5, q() - .5, q() - .5).multiplyScalar(.36)) }; });
    const parts = Object.values(info), first = Math.min(...parts.map((p) => p.seq[1])), hubs = {}; parts.forEach((p) => { p.ord = (p.seq[1] - first) / Math.max(1 - first, 1e-6); if (p.ord === 0) p.off.multiplyScalar(.15); });
    if (id === 'drone') ['fl', 'fr', 'rl', 'rr'].forEach((k) => { if (info[`motor_${k}`]) hubs[`prop_${k}`] = [info[`motor_${k}`].mid.x, info[`motor_${k}`].mid.z, /fl|rr/.test(k) ? 1 : -1]; });
    const F = { p: [], n: [], s: [], off: [], hub: [], k: [], c: [] }, L = { a: [], b: [], off: [], hub: [], k: [], c: [], w: [] };
    const tag = (part) => { const q = info[part], h = hubs[part]; return { q, hub: h || [0, 0, 0], k: [q.ord, h ? 1 : /woofer|driver_/.test(part) ? 2 : 0] }; };
    const seg = (arr, t, col, w) => { for (let i = 0; i < arr.length; i += 6) { L.a.push(arr[i], arr[i + 1], arr[i + 2]); L.b.push(arr[i + 3], arr[i + 4], arr[i + 5]); L.off.push(t.q.off.x, t.q.off.y, t.q.off.z); L.hub.push(...t.hub); L.k.push(...t.k); L.c.push(...col); L.w.push(w); } };
    all.forEach(({ m, part, kind }) => {
      if (!info[part]) return; const t = tag(part), mat = norm.clone().multiply(m.matrixWorld);
      if (!m.isMesh) { if (kind.startsWith('rivet') || kind.startsWith('led')) return; const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(mat); let col = [.42, .42, .44], w = .55; if (kind.startsWith('seam')) { col = [.05, .05, .06]; w = .85; } if (kind.startsWith('lane')) { const grp = kind[5] === 'f' ? 'c' : kind[5], hex = parseInt((LANE[grp] || LANE.c)[+kind[6]] || '2b5bff', 16); col = [(hex >> 16) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255]; w = 1.5; } seg(g.attributes.position.array, t, col, w); return; }
      let g = m.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); g = BGU.mergeVertices(g.applyMatrix4(mat), 1e-4 / 4);
      const detail = kind.startsWith('detail'), dark = kind.startsWith('dark'), sm = g.clone(); sm.computeVertexNormals(); const pi = g.index.array, sp = sm.attributes.normal, fl = BGU.toCreasedNormals(g, detail ? .85 : .45), fp = fl.attributes.position.array, fn = fl.attributes.normal.array;
      const tint = dark ? .10 : id === 'mark' && part !== 'plinth' ? .06 : DARK.test(part) ? .80 : PALE.test(part) ? .90 : 1; for (let i = 0; i < pi.length; i++) { F.s.push(sp.getX(pi[i]), sp.getY(pi[i]), sp.getZ(pi[i])); F.off.push(t.q.off.x, t.q.off.y, t.q.off.z); F.hub.push(...t.hub); F.k.push(...t.k); F.c.push(tint, dark ? 0 : detail ? .5 : 1); } for (let i = 0; i < fp.length; i++) { F.p.push(fp[i]); F.n.push(fn[i]); }
      if (!dark) seg(new THREE.EdgesGeometry(g, detail ? 50 : 26).attributes.position.array, t, tint < .2 ? [.4, .4, .42] : [.04, .04, .05], detail ? .6 : .95);
    });
    // the order a pen would draw it in: part by part as it is built, and along each part
    const nL = L.w.length, ps = new Float32Array(nL), idx = Array.from({ length: nL }, (_, i) => i).sort((a, b) => L.k[a * 2] - L.k[b * 2] || a - b); idx.forEach((k, i) => { ps[k] = i / nL; });
    const lastOf = {}; idx.forEach((k) => { lastOf[L.k[k * 2]] = ps[k]; });
    const U = { ...S, M: { value: new THREE.Matrix4() }, apart: { value: 0 }, show: { value: 1 }, spin: { value: 0 }, beat: { value: 0 }, pen: { value: 2 } }, at = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n), ia = (a, n) => new THREE.InstancedBufferAttribute(new Float32Array(a), n);
    const gf = new THREE.BufferGeometry(); Object.entries({ position: [F.p, 3], normal: [F.n, 3], sn: [F.s, 3], off: [F.off, 3], hub: [F.hub, 3], k: [F.k, 2], c: [F.c, 2] }).forEach(([n, [a, s]]) => gf.setAttribute(n, at(a, s)));
    const done = new Float32Array(F.k.length / 2); for (let i = 0; i < done.length; i++) done[i] = lastOf[F.k[i * 2]] ?? 0; gf.setAttribute('done', new THREE.BufferAttribute(done, 1));
    const vert = (grow) => `attribute vec3 sn, off, hub; attribute vec2 k, c; attribute float done; ${COMMON} ${DRAW_V} varying float vD; varying vec3 vN; varying vec2 vC; void main() { vec4 w = M * vec4(seat(position, off, hub, k, apart), 1.); vW = w.xyz; vO = k.x; vD = done; vC = c; vN = normalize(mat3(M) * normal); gl_Position = projectionMatrix * viewMatrix * w; vS = gl_Position.xy / gl_Position.w * vec2(asp, 1.); ${grow ? 'vec3 n = normalize(mat3(viewMatrix) * mat3(M) * sn); gl_Position.xy += n.xy * (c.y * 1.7 * 2. / res) * gl_Position.w;' : ''} }`;
    const fill = new THREE.Mesh(gf, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.2, polygonOffsetUnits: 2, vertexShader: vert(false), fragmentShader: `${COMMON} ${DRAW_F} varying float vD; varying vec3 vN; varying vec2 vC; void main() { if (gone() || vD > pen) discard; vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float l = .5 + .5 * dot(n, normalize(vec3(.35, .75, .55))); gl_FragColor = vec4(vec3(vC.x * (.74 + .26 * smoothstep(.1, .85, l))), 1.); }` }));
    const hull = new THREE.Mesh(gf, new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, vertexShader: vert(true), fragmentShader: `${COMMON} ${DRAW_F} varying float vD; varying vec2 vC; void main() { if (gone() || vD > pen || vC.y < .1) discard; gl_FragColor = vec4(.03, .03, .04, 1.); }` }));
    const gl = new THREE.InstancedBufferGeometry(); gl.setAttribute('position', at([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); gl.setIndex([0, 1, 2, 0, 2, 3]); Object.entries({ a: 3, b: 3, off: 3, hub: 3, k: 2, c: 3, w: 1 }).forEach(([n, s]) => gl.setAttribute(n, ia(L[n], s))); gl.setAttribute('po', new THREE.InstancedBufferAttribute(ps, 1)); gl.instanceCount = nL;
    const lines = new THREE.Mesh(gl, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `attribute vec3 a, b, off, hub, c; attribute vec2 k; attribute float w, po; ${COMMON} ${DRAW_V} varying vec3 vC; varying float vP; void main() { vec4 A = M * vec4(seat(a, off, hub, k, apart), 1.), B = M * vec4(seat(b, off, hub, k, apart), 1.); vec4 q = mix(A, B, position.x); vW = q.xyz; vO = k.x; vC = c; vP = po; mat4 pv = projectionMatrix * viewMatrix; vec4 ca = pv * A, cb = pv * B, cc = pv * q; if (ca.w < .02 || cb.w < .02) { gl_Position = vec4(2., 2., 2., 1.); return; } vec2 d = (cb.xy / cb.w - ca.xy / ca.w) * res; d = length(d) > 1e-4 ? normalize(d) : vec2(1., 0.); cc.xy += vec2(-d.y, d.x) * position.y * (w * px * .62) * 2. / res * cc.w; cc.z -= .00007 * cc.w; gl_Position = cc; vS = cc.xy / cc.w * vec2(asp, 1.); }`, fragmentShader: `${COMMON} ${DRAW_F} varying vec3 vC; varying float vP; void main() { if (vP > pen || gone()) discard; gl_FragColor = vec4(vC, 1.); }` }));
    [fill, hull, lines].forEach((m) => { m.frustumCulled = false; }); const obj = new THREE.Group(); obj.add(fill, hull, lines);
    // points on it: `edges` of them along the lines, the rest over the faces
    const sumL = new Float32Array(nL), nT = F.p.length / 9, sumT = new Float32Array(nT); let tl = 0, tt = 0; for (let i = 0; i < nL; i++) { const q = i * 3; tl += Math.hypot(L.a[q] - L.b[q], L.a[q + 1] - L.b[q + 1], L.a[q + 2] - L.b[q + 2]) * (L.w[i] > 1.2 ? 2.5 : 1); sumL[i] = tl; } const e1 = V(), e2 = V(), a0 = V(); for (let i = 0; i < nT; i++) { a0.fromArray(F.p, i * 9); e1.fromArray(F.p, i * 9 + 3).sub(a0); e2.fromArray(F.p, i * 9 + 6).sub(a0); tt += Math.pow(e1.cross(e2).length(), .75); sumT[i] = tt; }
    const find = (s, w) => { let lo = 0, hi = s.length - 1; while (lo < hi) { const q = (lo + hi) >> 1; s[q] < w ? lo = q + 1 : hi = q; } return lo; };
    const sample = (n, edges = .55) => { const out = { p: new Float32Array(n * 3), off: new Float32Array(n * 3), hub: new Float32Array(n * 3), k: new Float32Array(n * 2) }; for (let i = 0; i < n; i++) { let src, j; if (R() < edges) { j = find(sumL, R() * tl); const u = R(); for (let q = 0; q < 3; q++) out.p[i * 3 + q] = L.a[j * 3 + q] + (L.b[j * 3 + q] - L.a[j * 3 + q]) * u; src = L; } else { const f = find(sumT, R() * tt); let u = R(), w = R(); if (u + w > 1) { u = 1 - u; w = 1 - w; } for (let q = 0; q < 3; q++) out.p[i * 3 + q] = F.p[f * 9 + q] * (1 - u - w) + F.p[f * 9 + 3 + q] * u + F.p[f * 9 + 6 + q] * w; src = F; j = f * 3; } for (let q = 0; q < 3; q++) { out.off[i * 3 + q] = src.off[j * 3 + q]; out.hub[i * 3 + q] = src.hub[j * 3 + q]; } out.k[i * 2] = src.k[j * 2]; out.k[i * 2 + 1] = src.k[j * 2 + 1]; } return out; };
    const penAt = (t, into = V()) => { const j = idx[Math.max(0, Math.min(nL - 1, Math.floor(t * nL)))] * 3; return into.set(L.b[j], L.b[j + 1], L.b[j + 2]).applyMatrix4(U.M.value); };
    return { id, obj, U, parts, sample, penAt, low: (box.min.y - c.y) / far };
  })());

  /* ---------- the points ---------- */
  const cloud = (n, q = {}) => {
    const g = new THREE.BufferGeometry(), A = {}; for (const s of ['a', 'b']) for (const [k, z] of [['p', 3], ['o', 3], ['h', 3], ['k', 2]]) { const b = new THREE.BufferAttribute(new Float32Array(n * z), z).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k + s, b); A[k + s] = b; } g.setAttribute('position', A.pa); g.setAttribute('sd', new THREE.BufferAttribute(Float32Array.from({ length: n }, R), 1));
    const U = { ...S, t: { value: 1 }, mA: { value: new THREE.Matrix4() }, mB: { value: new THREE.Matrix4() }, apA: { value: 0 }, apB: { value: 0 }, inkA: { value: 0 }, inkB: { value: 0 }, spin: { value: 0 }, beat: { value: 0 }, loose: { value: .05 }, swirl: { value: 1 }, dots: { value: 1 }, alpha: { value: 1 }, rest: { value: .0 }, push: { value: .3 }, ...(q.uniforms || {}) };
    const obj = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, depthTest: q.depth !== false, blending: q.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec3 pa, oa, ha, pb, ob, hb; attribute vec2 ka, kb; attribute float sd; uniform mat4 mA, mB; uniform float t, apA, apB, inkA, inkB, loose, swirl, dots, alpha, rest, push; ${COMMON} varying vec3 vC; varying float vA;
        vec3 hue(float h) { h = clamp(h, 0., 1.); return h < .33 ? mix(vec3(.02, .62, .78), vec3(.12, .28, 1.), h * 3.) : h < .66 ? mix(vec3(.12, .28, 1.), vec3(.49, .14, .98), h * 3. - 1.) : mix(vec3(.49, .14, .98), vec3(1., .20, .56), h * 3. - 2.); }
        ${q.move || o.move || 'void move(inout vec3 p, float f, float sd) {}'} ${q.look || o.look || 'void look(vec3 p, float f, float sd, inout vec3 c, inout float al, inout float z) {}'}
        void main() { float k = smoothstep(0., 1., clamp(t * 1.7 - sd * .7, 0., 1.)), arc = sin(k * 3.1416) * swirl * still;
          vec3 p = mix((mA * vec4(seat(pa, oa, ha, ka, apA), 1.)).xyz, (mB * vec4(seat(pb, ob, hb, kb, apB), 1.)).xyz, k); p += arc * .6 * vec3(sin(sd * 41. + p.y * 2.), cos(sd * 67. + p.x * 2.), sin(sd * 93.));
          vec4 c0 = projectionMatrix * viewMatrix * vec4(p, 1.); float f = field(p, c0.xy / c0.w * vec2(asp, 1.), mix(ka.x, kb.x, k)) * mix(inkA, inkB, k); p += (1. - f) * loose * still * drift(p * 1.4, sd); move(p, f, sd);
          vec2 d = p.xy - ptr.xy; float e = exp(-dot(d, d) * 9.) * push * (1. - f); p.xy += normalize(d + 1e-4) * e; p.z += e;
          vC = hue(.5 + p.x * .4 - p.y * .27 + (sd - .5) * .16); vA = (.5 + .45 * sd) * alpha * mix(1., rest, f); float z = dots * (1.35 + 2.1 * sd * sd * sd); look(p, f, sd, vC, vA, z); vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_Position.z -= .0006 * gl_Position.w; gl_PointSize = vA < .004 ? 0. : clamp(px * z * 6.4 / -m.z, 0., 40. * px); }`,
      fragmentShader: 'varying vec3 vC; varying float vA; void main() { float d = length(gl_PointCoord - .5); if (d > .5 || vA < .004) discard; gl_FragColor = vec4(vC, vA * smoothstep(.5, .34, d)); }' })); obj.frustumCulled = false; if (q.last !== false) obj.renderOrder = 5;
    const load = (s, d) => { for (const [k, z] of [['p', 'p'], ['o', 'off'], ['h', 'hub'], ['k', 'k']]) { A[k + s].array.set(d[z]); A[k + s].needsUpdate = true; } };
    return { obj, U, n, a: null, b: null, to(a, b) { if (this.a !== a) load('a', this.a = a); if (this.b !== b) load('b', this.b = b); } };
  };
  const shuffle = (s, n) => { for (let i = n - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; for (let q = 0; q < 3; q++) { const t = s.p[i * 3 + q]; s.p[i * 3 + q] = s.p[j * 3 + q]; s.p[j * 3 + q] = t; } } return s; };
  const shape = (n, f) => { const s = { p: new Float32Array(n * 3), off: new Float32Array(n * 3), hub: new Float32Array(n * 3), k: new Float32Array(n * 2) }; for (let i = 0; i < n; i++) s.p.set(f(i / n), i * 3); return shuffle(s, n); };
  const text = async (n, words, { font = '900 200px sans-serif', width = 4, lead = .92, depth = .05 } = {}) => { try { await document.fonts.load(font, words); } catch (e) { /* the fallback face will do */ } const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }), L = words.split('\n'), H = 200; g.font = font; const w = Math.ceil(Math.max(...L.map((x) => g.measureText(x).width))) + 40; cv.width = w; cv.height = H * lead * L.length + 100; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; L.forEach((x, i) => g.fillText(x, w / 2, H * lead * (i + .5) + 50)); const d = g.getImageData(0, 0, w, cv.height).data, pts = []; for (let y = 0; y < cv.height; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 120) pts.push(x, y); const k = width / w; return shape(n, () => { const i = (R() * pts.length / 2 | 0) * 2; return [(pts[i] + R() * 2 - w / 2) * k, -(pts[i + 1] + R() * 2 - cv.height / 2) * k, (R() - .5) * depth]; }); };

  /* ---------- the shapes of the services and the rest ---------- */
  const J = (s = .02) => (R() + R() - 1) * s, path = (pts, t) => { const l = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), T = l.reduce((a, b) => a + b); let d = t * T, i = 0; while (i < l.length - 1 && d > l[i]) d -= l[i++]; const k = Math.min(1, d / l[i]); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k + J(), pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k + J(), J(.12)]; }, ball = (c, q) => { const a = R() * 6.283, b = Math.acos(2 * R() - 1); return [c[0] + q * Math.sin(b) * Math.cos(a), c[1] + q * Math.cos(b), c[2] + q * Math.sin(b) * Math.sin(a)]; }, NET = Array.from({ length: 13 }, (_, i) => [Math.cos(i * 2.4) * (.28 + .06 * i), Math.sin(i * 2.4) * (.28 + .06 * i), (R() - .5) * .8]);
  const FORMS = {
    wave: () => { const x = (R() * 2 - 1) * 2.9, z = (R() * 2 - 1) * 1.7; return [x, Math.sin(x * 1.7 + z) * .24 + Math.cos(z * 2.6 - x) * .17 + J(.05), z]; },
    chip: (t) => { if (t < .42) { const g = R() * 5 | 0, b = R() - .5; return R() < .5 ? [(g - 2) * .22 + J(.03), b, J(.05)] : [b, (g - 2) * .22 + J(.03), J(.05)]; } if (t < .7) return path([[-.72, -.72], [.72, -.72], [.72, .72], [-.72, .72], [-.72, -.72]], R()); const k = (R() * 7 | 0) - 3, s = .74 + R() * .36, p = [[k * .2, s], [k * .2, -s], [s, k * .2], [-s, k * .2]][R() * 4 | 0]; return [p[0] + J(.05), p[1] + J(.05), J(.06)]; },
    pulse: (t) => t < .85 ? path([[-1.2, 0], [-.6, 0], [-.42, .22], [-.24, -.28], [0, 1], [.22, -.85], [.4, .2], [.6, 0], [1.2, 0]], R()) : [(R() * 2 - 1) * 1.2, Math.round((R() * 2 - 1) * 4) / 4, J(.03) - .2],
    prompt: (t) => t < .4 ? path([[-.8, .55], [-.2, 0], [-.8, -.55]], R()) : t < .6 ? path([[0, -.55], [.75, -.55]], R()) : path([[-1.2, -.95], [1.2, -.95], [1.2, .95], [-1.2, .95], [-1.2, -.95]], R()),
    net: (t) => { const i = R() * 13 | 0; if (t < .55) return ball(NET[i], .095); const b = NET[(i + 1 + (R() * 3 | 0)) % 13], k = R(); return NET[i].map((q, j) => q + (b[j] - q) * k + J(.01)); },
    four: () => { const i = R() * 4 | 0; return ball([-1.02 + i * .66, -.5 + i * .33, 0], .16 + .075 * i); },
    stairs: () => { const i = R() * 3 | 0, h = [.6, 1.15, 1.7][i], f = R() * 3 | 0, p = [R() - .5, R(), R() - .5]; if (!f) p[0] = R() < .5 ? -.5 : .5; else if (f < 2) p[1] = R() < .5 ? 0 : 1; else p[2] = R() < .5 ? -.5 : .5; return [(i - 1) * .74 + p[0] * .56, p[1] * h - .9, p[2] * .56]; },
    ring: () => { const a = R() * 6.283, q = 1.0 + J(.12); return [Math.cos(a) * q, Math.sin(a) * q, J(.2)]; },
    globe: () => ball([0, 0, 0], .95),
  };
  const VIEW = { jet: [.5, -.85, 1.12], drone: [.62, -.7, 1.0], radio: [.12, .45, .98], car: [.3, -.75, 1.06], speaker: [.18, -.45, .98], mark: [.04, -.3, .8] }, qm = new THREE.Quaternion(), eu = new THREE.Euler();
  const place = (id, { x = 0, y = 0, z = 0, s = 1, rx = 0, ry = 0, rz = 0 } = {}, into = new THREE.Matrix4()) => { const v = VIEW[id] || [0, 0, 1]; return into.compose(V(x, y, z), qm.setFromEuler(eu.set(v[0] + rx, v[1] + ry, rz)), V(1, 1, 1).multiplyScalar(s * v[2])); };
  const fits = []; const resize = () => { const w = o.canvas.clientWidth || innerWidth, h = o.canvas.clientHeight || innerHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const k = r.getPixelRatio(); S.res.value.set(w * k, h * k); S.asp.value = w / h; S.px.value = k * Math.max(.8, Math.min(1.35, h / 860)); fits.forEach((f) => f(w, h)); }; new ResizeObserver(resize).observe(o.canvas);
  // the pointer, as a place on the plane z = 0
  const ray = V(), aim = (x, y) => { ray.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1, .5).unproject(cam).sub(cam.position).normalize(); S.ptr.value.copy(cam.position).addScaledVector(ray, -cam.position.z / (ray.z || -1)); }; const mouse = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, on: false }; addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.nx = e.clientX / innerWidth * 2 - 1; mouse.ny = e.clientY / innerHeight * 2 - 1; mouse.on = e.pointerType === 'mouse'; if (mouse.on) aim(mouse.x, mouse.y); });
  const loop = (f) => { let last = 0; r.setAnimationLoop((t) => { const dt = Math.min(.05, (t - last) / 1000); last = t; S.now.value = t / 1000; if (f(t / 1000, dt) !== false) r.render(scene, cam); window.READY = (window.READY || 0) + 1; }); };
  resize();
  return { THREE, V, r, scene, cam, S, device, cloud, shape, form: (n, id) => shape(n, FORMS[id]), text, place, VIEW, mouse, aim, size: (f) => { fits.push(f); f(o.canvas.clientWidth, o.canvas.clientHeight); }, loop, N: innerWidth < 860 ? 26000 : 64000,
    ease: (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, cl: (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)), mix: (a, b, t) => a + (b - a) * t };
};
