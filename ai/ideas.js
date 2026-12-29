// Ten designs for AI and iteration. Each block below is one design and runs only while it can be seen.
(() => {
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, PI = Math.PI, TAU = PI * 2;
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => ease((x - a) / (b - a));
  const RUN = [[10, 158, 199], [31, 71, 255], [125, 36, 250], [255, 51, 143]], INK = [11, 12, 18], mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`;
  const tone = (h) => { const x = cl(h) * 3, i = Math.min(2, Math.floor(x)); return mixc(RUN[i], RUN[i + 1], x - i); }, rnd = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };
  const font = (g, px, w = 500) => { g.font = `${w} ${px}px Figtree, system-ui, sans-serif`; };

  const secs = $$('section'), nav = $('.nums');
  secs.forEach((s, i) => { const c = document.createElement('p'); c.className = 'cap'; c.innerHTML = `<b>${i + 1}</b>&ensp;${s.dataset.name}`; s.prepend(c); });
  nav.innerHTML = secs.map((s, i) => `<a href="#${s.id}" title="${s.dataset.name}">${i + 1}</a>`).join('');
  const mid = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) [...nav.children].forEach((d, i) => d.toggleAttribute('aria-current', secs[i] === e.target)); }), { rootMargin: '-50% 0px -50% 0px' }); secs.forEach((s) => mid.observe(s));

  // f(t, dt) runs while el can be seen; t counts only the seconds it has been seen. Without motion it runs once, at `hold`.
  const live = (el, f, hold = 6) => {
    let on = false, t = 0, last = 0;
    const tick = (now) => { if (!on) return; const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; f(t, dt); requestAnimationFrame(tick); };
    if (still) { t = hold; requestAnimationFrame(() => f(t, 0)); return () => f(t, 0); }
    new IntersectionObserver((l) => { const v = l[l.length - 1].isIntersecting; if (v && !on) { on = true; last = performance.now(); requestAnimationFrame(tick); } else if (!v) on = false; }, { threshold: .12 }).observe(el);
    return () => {};
  };
  // a canvas in CSS pixels, with the pointer in m: x, y from -1 to 1, eased
  const pointer = (el) => { const m = { x: 0, y: 0, tx: 0, ty: 0, px: null }; el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); m.px = e.clientX; m.tx = (e.clientX - r.left) / r.width * 2 - 1; m.ty = (e.clientY - r.top) / r.height * 2 - 1; }); el.addEventListener('pointerleave', () => { m.tx = m.ty = 0; }); m.go = (dt) => { const k = 1 - Math.exp(-dt * 5); m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k; }; return m; };
  const stage = (c, draw, hold) => {
    const g = c.getContext('2d'), m = pointer(c.closest('section')); let w = 0, h = 0;
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; };
    const again = live(c, (t, dt) => { if (!w) size(); if (!w) return; m.go(dt); const d = c.width / w; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round'; draw(g, w, h, t, dt, m); }, hold);
    new ResizeObserver(() => { size(); again(); }).observe(c); document.fonts.ready.then(again); return again;
  };
  const poly = (g, P) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
  // a list of iterations that moves on by itself until one of them is chosen
  const steps = (name, words, every, show) => {
    const ol = $(`.steps[data-for=${name}]`); let now = -1, held = false, left = 0;
    ol.innerHTML = words.map((q) => `<li><button type="button">${q}</button></li>`).join(''); const B = $$('button', ol);
    const go = (i) => { if (i === now) return; now = i; left = every[i] ?? every; B.forEach((b, k) => b.toggleAttribute('aria-current', k === i)); show(i); };
    B.forEach((b, i) => b.addEventListener('click', () => { held = true; go(i); }));
    return { go, tick: (dt) => { if (now < 0) return go(0); if (!held && !still && (left -= dt) < 0) go((now + 1) % B.length); } };
  };

  // ---- three dimensions: one small studio, used by the gearbox and the drone
  let kit; const studio = async (c, build) => {
    kit ||= Promise.all([import('three'), import('three/addons/environments/RoomEnvironment.js'), import('three/addons/loaders/GLTFLoader.js')]);
    let T, R, L; try { [T, { RoomEnvironment: R }, { GLTFLoader: L }] = await kit; } catch { return; }
    const r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true }), s = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 100), pm = new T.PMREMGenerator(r);
    s.environment = pm.fromScene(new R(), .04).texture; s.environmentIntensity = .42; r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    const sun = new T.DirectionalLight(0xffffff, 1.15); sun.position.set(-3, 6, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 20 }); sun.shadow.radius = 7; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; s.add(sun);
    const m = pointer(c.closest('section')), size = () => { r.setSize(c.clientWidth, c.clientHeight, false); cam.aspect = c.clientWidth / c.clientHeight; cam.updateProjectionMatrix(); };
    size(); const draw = await build({ T, L, s, cam, c }); const again = live(c, (t, dt) => { m.go(dt); draw(t, dt, m); r.render(s, cam); }, 7); new ResizeObserver(() => { size(); again(); }).observe(c);
  };

  // 1: a planetary gearbox. The sun is AI; review, tests and hardware are the planets; what they carry round is the release.
  studio($('.gears'), ({ T, s, cam, c }) => {
    const Zs = 18, Zp = 21, Zr = 60, M = 1.5 / 30, all = new T.Group(); s.add(all);                 // teeth, and the size of one
    const gear = (z, inner) => { const P = [], rp = z * M / 2, n = inner ? -1 : 1, prof = [[-.31, -1.15], [-.235, 0], [-.115, .92], [.115, .92], [.235, 0], [.31, -1.15]]; for (let i = 0; i < z; i++) for (const [a, h] of prof) P.push([(i + a) / z * TAU, rp + h * M * n * (inner && h > 0 ? .9 : 1)]); return P.map(([a, r]) => new T.Vector2(Math.cos(a) * r, Math.sin(a) * r)); };
    const solid = (shape, d, bevel = .014) => { const g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: bevel * .6, bevelThickness: bevel, bevelSegments: 3, curveSegments: 72 }); g.translate(0, 0, -d / 2); return g; };
    const hole = (r, x = 0, y = 0) => new T.Path().absarc(x, y, r, 0, TAU, true), white = new T.MeshStandardMaterial({ color: 0xdcdfe9, roughness: .5 }), black = new T.MeshStandardMaterial({ color: 0x0d0e14, roughness: .3, metalness: .1 });
    const add = (g, mat, to = all) => { const o = new T.Mesh(g, mat); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
    const ringS = new T.Shape().absarc(0, 0, 1.80, 0, TAU); ringS.holes.push(new T.Path(gear(Zr, true))); add(solid(ringS, .26), white);
    const sunS = new T.Shape(gear(Zs)), sg = solid(sunS, .30), pos = sg.attributes.position, col = new Float32Array(pos.count * 3), k = new T.Color(); for (let i = 0; i < pos.count; i++) { const q = tone(.5 + pos.getX(i) / 1.05); k.setRGB(q[0] / 255, q[1] / 255, q[2] / 255, T.SRGBColorSpace).toArray(col, i * 3); } sg.setAttribute('color', new T.BufferAttribute(col, 3));
    const sun = add(sg, new T.MeshStandardMaterial({ vertexColors: true, roughness: .34 })); sun.position.z = .03;
    const pS = new T.Shape(gear(Zp)); for (let i = 0; i < 5; i++) pS.holes.push(hole(.066, Math.cos(i / 5 * TAU) * .335, Math.sin(i / 5 * TAU) * .335)); const pg = solid(pS, .26), dist = (Zs + Zp) * M / 2, planets = [0, 1, 2].map(() => add(pg, white));
    // the carrier: a black plate behind the planets, with a hand that reaches past the ring
    const carrier = new T.Group(); all.add(carrier); const plate = new T.Shape(); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; plate[i ? 'lineTo' : 'moveTo'](Math.cos(a - .2) * 1.14, Math.sin(a - .2) * 1.14); plate.quadraticCurveTo(Math.cos(a) * 1.26, Math.sin(a) * 1.26, Math.cos(a + .2) * 1.14, Math.sin(a + .2) * 1.14); } plate.closePath(); add(solid(plate, .05), black, carrier).position.z = -.24;
    for (let i = 0; i < 3; i++) { const p = add(new T.CylinderGeometry(.085, .085, .1, 40).rotateX(PI / 2), black, carrier), a = i / 3 * TAU; p.position.set(Math.cos(a) * dist, Math.sin(a) * dist, .15); }
    const hand = add(new T.BoxGeometry(1.0, .045, .03), black, carrier); hand.position.set(1.52, 0, -.24);
    const tg = new T.BoxGeometry(.11, .022, .02), ticks = Array.from({ length: 72 }, (_, i) => { const a = PI / 2 - i / 72 * TAU, o = new T.Mesh(tg, new T.MeshBasicMaterial({ color: 0xd3d6df })); o.position.set(Math.cos(a) * 1.95, Math.sin(a) * 1.95, -.1); o.rotation.z = a; all.add(o); return o; });
    const tags = Object.fromEntries($$('.on3').map((e) => [e.dataset.at, e])), v = new T.Vector3(), A = new T.Color(0x0b0c12), B = new T.Color(0xd3d6df);
    const put = (e, x, y, z) => { v.set(x, y, z).applyMatrix4(all.matrixWorld).project(cam); e.style.transform = `translate(${(v.x + 1) / 2 * c.clientWidth}px, ${(1 - v.y) / 2 * c.clientHeight}px) translate(-50%, -50%)`; };
    return (t, dt, m) => {
      const phi = PI / 2 - t * TAU / 19, th = phi * (Zs + Zr) / Zs; carrier.rotation.z = phi; sun.rotation.z = th;
      planets.forEach((p, i) => { const f = phi + i * TAU / 3; p.position.set(Math.cos(f) * dist, Math.sin(f) * dist, 0); p.rotation.z = f + PI - TAU / Zp * (.5 - (f - th) * Zs / TAU); });
      const turn = t / 19, done = (turn % 1) * 72; ticks.forEach((o, i) => { const on = turn < 1 ? cl(done - i) : i <= done ? cl(done - i) : cl((i - done - 2) / -1 + 1); o.material.color.copy(B).lerp(A, on); });
      const fit = Math.max(1, 1.02 / cam.aspect); cam.position.set(0, 0, 9.5 * fit); cam.lookAt(0, 0, 0); all.rotation.set(-.50 + m.y * .12, .34 + m.x * .20, 0); all.updateMatrixWorld();
      put(tags.ai, 0, 0, .2); planets.forEach((p, i) => put(tags[`p${i}`], p.position.x, p.position.y - .185, .16));
    };
  });

  // 2: a mountain of contour lines. From each camp AI tries several ways up; the one that holds turns black.
  { const N = 34, LV = [0.05, .27, .46, .64, .81, 1], AN = [.52, .1, .42, -.12, .2, .1], SAY = ['Runs on the bench', 'Talks to the hardware', 'Meets its deadlines', 'Passes the stress test', 'Release'], EACH = 2.5;
    const rad = (l, a) => Math.pow(1 - l, 1.22) * (1 + (1 - l * .55) * (.20 * Math.sin(a * 2 + .7 + l * 1.4) + .13 * Math.sin(a * 3 + 2.1 - l * 2.4) + .075 * Math.sin(a * 5 + l * 5) + .035 * Math.sin(a * 9 + 1 + l * 9))) + .002, hi = (l) => l;
    stage($('.peak'), (g, w, h, t, dt, m) => {
      const S = Math.min(w * (w < 700 ? .47 : .37), h * .56), cx = w * .5, cy = h * .72, H = Math.min(h * .43, S * 1.3, (h * .72 - 225) / .95), yaw = -.12 + Math.sin(t * .16) * .14 + m.x * .22, el = .34 + m.y * .06, cyaw = Math.cos(yaw), syaw = Math.sin(yaw), up = Math.cos(el), dn = Math.sin(el);
      const at = (l, a) => { const r = rad(l, a) * S, x = Math.sin(a) * r, z = Math.cos(a) * r; return [cx + x * cyaw + z * syaw, cy + (z * cyaw - x * syaw) * dn - hi(l) * H * up]; };
      const len = LV.length - 1, T = t % (len * EACH + 4.5), fade = 1 - step(len * EACH + 3.7, len * EACH + 4.5, T);
      for (let i = 0; i <= N; i++) { const l = i / N, P = []; for (let k = 0; k < 150; k++) P.push(at(l, k / 150 * TAU)); poly(g, P); g.closePath(); const f = g.createLinearGradient(cx - S * .5, 0, cx + S * .5, 0); f.addColorStop(0, '#fff'); f.addColorStop(1, `rgb(${mix(240, 250, l)},${mix(241, 250, l)},${mix(246, 253, l)})`); g.fillStyle = f; g.fill(); const big = i % 5 === 0; g.lineWidth = big ? 1.25 : .8; g.strokeStyle = rgb(mixc([176, 181, 194], INK, big ? .42 : .06)); g.stroke(); }
      const way = (c, j) => { const l0 = LV[c], l1 = LV[c + 1], a0 = AN[c], pick = j === 0, a1 = pick ? AN[c + 1] : a0 + [0, -.62, .56, -.30, .95][j] * (1 - c * .05), e = pick ? 1 : [0, .8, .72, .95, .5][j], P = []; for (let k = 0; k <= 30; k++) { const s = k / 30 * e; P.push(at(mix(l0, l1, s), mix(a0, a1, ease(s)) + Math.sin(s * 9 + j * 2 + c) * .035 * (1 - s))); } return P; };
      const small = w < 700; font(g, small ? 13 : 16);
      for (let c = 0; c < len; c++) { const f = (T - c * EACH) / EACH; if (f <= 0) continue;
        if (f < 1) for (let j = 4; j > 0; j--) { const P = way(c, j), n = cl(f / (.34 + j * .03)), a = 1 - step(.5, .78, f); if (a <= 0) continue; poly(g, P.slice(0, Math.max(2, Math.ceil(n * 31)))); g.strokeStyle = rgb(tone(j / 4 - .12), a); g.lineWidth = 2; g.stroke(); const q = P[Math.ceil(n * 30)]; g.fillStyle = rgb(tone(j / 4 - .12), a); g.fillRect(q[0] - 3, q[1] - 3, 6, 6); }
        const P = way(c, 0), n = cl(f / .4), k = step(.52, .86, f); poly(g, P.slice(0, Math.max(2, Math.ceil(n * 31)))); g.lineWidth = 2; g.strokeStyle = rgb(tone(.45), fade); g.stroke(); if (k > 0) { poly(g, P.slice(0, Math.max(2, Math.ceil(k * 31)))); g.lineWidth = 3.2; g.strokeStyle = rgb(INK, fade); g.stroke(); }
        const on = step(.8, 1, f) * fade; if (on > 0) { const q = P[30], right = c % 2 === 0, d = small ? 26 : Math.max(60, w * .07 + (len - c) * w * .022), x = q[0] + (right ? d : -d), last = c === len - 1; g.lineWidth = 1.2; g.strokeStyle = rgb(INK, on); if (!last || small) { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(x, q[1]); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(q[0], q[1], 6, 0, TAU); g.fill(); g.lineWidth = 2.4; g.stroke();
          const tx = x + (right ? 9 : -9), tw = g.measureText(SAY[c]).width; g.textAlign = right ? 'left' : 'right'; g.textBaseline = 'middle'; g.fillStyle = `rgba(255,255,255,${on * .86})`; g.fillRect(right ? tx - 5 : tx - tw - 5, q[1] - 13, tw + 10, 26); g.fillStyle = rgb(INK, on); if (last && !small) { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(x, q[1]); g.stroke(); } g.fillText(SAY[c], tx, q[1] + 1); } }
      const c0 = at(LV[0], AN[0]); g.fillStyle = rgb(INK); g.fillRect(c0[0] - 4, c0[1] - 4, 8, 8);
    }, 11.6); }

  // 3: a requirement that gets sharper. The words that a round adds come in colour and turn black once they hold.
  { const W = [['The pump stops', 0, 9], ['within 20 ms', 2, 9], ['when the pressure', 0, 9], ['is high.', 0, 1], ['exceeds', 1, 9], ['12 bar.', 1, 3], ['12 bar,', 3, 9], ['or the sensor', 3, 9], ['is lost.', 3, 9]].flatMap(([s, a, b]) => s.split(' ').map((x) => [x, a, b]));
    const LEARN = [['Iteration 1', 'It works on the desk. But how high is high?'], ['Iteration 2', 'On the test bench it takes 80 ms. The pipe needs it faster.'], ['Iteration 3', 'Fast enough. Then a sensor cable comes loose, and nothing stops.'], ['Iteration 4', 'Measured on the board: 14 ms, cable in or out. Ready for release.']];
    const box = $('.say'), S = W.map(([x]) => { const e = document.createElement('span'); e.textContent = x; box.append(e, ' '); return e; }), found = $('.found'), late = []; let was = -1;
    const show = (i) => { late.splice(0).forEach(clearTimeout); const old = S.map((e) => e.hidden ? null : e.getBoundingClientRect()), top = box.getBoundingClientRect();
      S.forEach((e, k) => { const [, a, b] = W[k], v = i >= a && i < b; e.hidden = !v; e.classList.remove('new', 'ok'); if (v && a === i && was >= 0) e.classList.add('new'); });
      if (!still && was >= 0) S.forEach((e, k) => { if (e.hidden) return; const r = e.getBoundingClientRect(), o = old[k]; if (o) { const dx = o.left - r.left, dy = o.top - r.top; if (dx || dy) e.animate(Math.abs(dy) > 4 ? [{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }] : [{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.3,.7,.2,1)' }); } else e.animate([{ opacity: 0, transform: 'translateY(.25em)' }, { opacity: 0, transform: 'translateY(.25em)', offset: .35 }, { opacity: 1, transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.3,.7,.2,1)' }); });
      found.style.opacity = 0; $('.round').textContent = LEARN[i][0]; late.push(setTimeout(() => S.forEach((e) => e.classList.contains('new') && e.classList.add('ok')), still ? 0 : 2100), setTimeout(() => { found.textContent = LEARN[i][1]; found.style.opacity = 1; }, still || was < 0 ? 0 : 2300)); was = i; };
    const st = steps('say', ['1', '2', '3', '4'], [3.4, 5.2, 5.2, 7], show); live(box, (t, dt) => st.tick(dt)); }

  // 4: a radar scope. Noise is new in every sweep; what is real comes back, and is marked after three.
  { const EACH = 3.4, ALL = 8, REAL = [[.60, .46, 'The real requirement', .05], [2.35, .70, 'The weak link', -.04], [3.75, .42, 'The right interface', .035], [4.72, .72, 'The margin', .03]], out = $('.sweep'); let shown = 0;
    stage($('.radar'), (g, w, h, t, dt, m) => {
      const R = Math.min(w * .485, h * .485), cx = w / 2, cy = h / 2, T = (t + EACH * .35) % (EACH * ALL + 1.6), n = Math.floor(T / EACH), a0 = T / EACH * TAU, gone = 1 - step(EACH * ALL + .6, EACH * ALL + 1.5, T), i = Math.min(ALL, n + 1); if (i !== shown) out.textContent = shown = i;
      const sh = g.createRadialGradient(cx, cy + R * .06, R * .9, cx, cy + R * .06, R * 1.03); sh.addColorStop(0, 'rgba(20,24,50,.30)'); sh.addColorStop(1, 'rgba(20,24,50,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
      g.fillStyle = '#0b0c12'; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill(); g.save(); g.clip();
      if (g.createConicGradient && T < EACH * ALL) { const c = g.createConicGradient(a0 - PI / 2, cx, cy); c.addColorStop(0, 'rgba(255,51,143,0)'); c.addColorStop(.80, 'rgba(31,71,255,0)'); c.addColorStop(.93, 'rgba(31,71,255,.13)'); c.addColorStop(.999, 'rgba(150,120,255,.42)'); c.addColorStop(1, 'rgba(255,51,143,0)'); g.fillStyle = c; g.fillRect(cx - R, cy - R, R * 2, R * 2); }
      g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.13)'; for (let k = 1; k < 5; k++) { g.beginPath(); g.arc(cx, cy, R * k / 4.4, 0, TAU); g.stroke(); } for (let k = 0; k < 12; k++) { const a = k * PI / 6; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * (k % 3 ? 4 / 4.4 : 0), cy + Math.sin(a) * R * (k % 3 ? 4 / 4.4 : 0)); g.lineTo(cx + Math.cos(a) * R * 4 / 4.4, cy + Math.sin(a) * R * 4 / 4.4); g.stroke(); } for (let k = 0; k < 72; k++) { const a = k * PI / 36, r = k % 6 ? .93 : .95; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * .91, cy + Math.sin(a) * R * .91); g.lineTo(cx + Math.cos(a) * R * r, cy + Math.sin(a) * R * r); g.stroke(); }
      for (const q of [n, n - 1]) { if (q < 0 || q >= ALL) continue; const many = Math.round(300 * Math.pow(.70, q)); for (let k = 0; k < many; k++) { const a = rnd(k, q) * TAU, age = T - (q + a / TAU) * EACH; if (age < 0 || age > EACH) continue; const r = Math.sqrt(rnd(k + 50, q)) * .88 * R, s = 1.6 + rnd(k, q + 9) * 2.8, al = Math.exp(-age * .62); g.fillStyle = rgb(mixc(tone(rnd(k, 3)), [255, 255, 255], .22), al); const x = cx + Math.sin(a) * r, y = cy - Math.cos(a) * r; g.fillRect(x - s / 2, y - s / 2, s, s); } }
      font(g, R < 210 ? 12.5 : 16); g.textBaseline = 'middle';
      for (const [a, r, name, v] of REAL) { const hit = Math.min(ALL, Math.floor(T / EACH - a / TAU) + 1); if (hit < 1) continue; let x, y; for (let k = 0; k < hit; k++) { x = cx + Math.sin(a + (k - 7) * v) * r * R; y = cy - Math.cos(a + (k - 7) * v) * r * R; const lastOne = k === hit - 1, s = lastOne ? 7 : 3; g.fillStyle = lastOne && hit < 3 ? rgb(mixc(tone(r), [255, 255, 255], .3), gone) : `rgba(255,255,255,${gone * (lastOne ? 1 : .38)})`; g.fillRect(x - s / 2, y - s / 2, s, s); }
        const on = step(0, .5, T - (2 + a / TAU) * EACH) * gone; if (on > 0) { const b = mix(22, 13, on), e = 5; g.strokeStyle = `rgba(255,255,255,${on})`; g.lineWidth = 1.6; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.beginPath(); g.moveTo(x + sx * (b - e), y + sy * b); g.lineTo(x + sx * b, y + sy * b); g.lineTo(x + sx * b, y + sy * (b - e)); g.stroke(); } g.fillStyle = `rgba(255,255,255,${on})`; const left = x > cx; g.textAlign = left ? 'right' : 'left'; g.fillText(name, x + (left ? -22 : 22), y + 1); } }
      g.restore();
    }, 3.4 * 6.6); }

  // 5: the same work, corrected at every check. Between checks it goes straight on. Nothing but the interval changes.
  { const inp = $('#gap'), out = $('.off'); let d = .3;
    const again = stage($('.settle'), (g, w, h, t, dt) => {
      const goal = .12 + 1.83 * inp.value / 100; d = still ? goal : d + (goal - d) * (1 - Math.exp(-dt * 9)); const LEN = 24, turn = LEN * .46, small = w < 700, pad = small ? 0 : 0, X = (u) => pad + u / LEN * (w - pad * 2), Y = (v) => h * .5 - v * h * .27, aim = (u) => u < turn ? .62 : -.42;
      const P = [[0, -1.25]]; for (let u = 0, v = -1.25; u < LEN;) { const n = Math.min(LEN, u + d); v += cl((aim(u) - v) * d, -9, 9) * (n - u) / d; u = n; P.push([u, cl(v, -1.75, 1.75)]); }
      let off = 0; const fine = []; for (let k = 0, j = 0; k <= 700; k++) { const u = k / 700 * LEN; while (j < P.length - 2 && P[j + 1][0] < u) j++; const [a, va] = P[j], [b, vb] = P[j + 1], v = mix(va, vb, cl((u - a) / Math.max(1e-6, b - a))), e = Math.abs(v - aim(u)); fine.push([u, v, e]); if (e > .09) off++; } out.textContent = `${Math.round(off / 7.01)}%`;
      const f = g.createLinearGradient(0, 0, w, 0); [0, .34, .66, 1].forEach((s, i) => f.addColorStop(s, rgb(RUN[i], .15))); g.fillStyle = f; g.beginPath(); fine.forEach(([u, v], i) => i ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v))); for (let k = fine.length - 1; k >= 0; k--) g.lineTo(X(fine[k][0]), Y(aim(fine[k][0]))); g.closePath(); g.fill();
      g.setLineDash([2, 6]); g.strokeStyle = '#8b90a0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, Y(.62)); g.lineTo(X(turn), Y(.62)); g.lineTo(X(turn), Y(-.42)); g.lineTo(w, Y(-.42)); g.stroke(); g.setLineDash([]);
      for (let k = 1; k < fine.length; k++) { const [u, v, e] = fine[k], q = fine[k - 1]; g.strokeStyle = rgb(mixc(INK, tone(u / LEN), step(.05, .2, e))); g.lineWidth = 3; g.beginPath(); g.moveTo(X(q[0]), Y(q[1])); g.lineTo(X(u), Y(v)); g.stroke(); }
      const r = cl(d * 9, 2.4, 6); for (const [u, v] of P) { g.fillStyle = '#fff'; g.strokeStyle = rgb(INK); g.lineWidth = 1.8; if (d > .22) { g.beginPath(); g.arc(X(u), Y(v), r, 0, TAU); g.fill(); g.stroke(); } }
      const note = (x, y, a, q) => { g.textAlign = a; g.lineWidth = 6; g.strokeStyle = '#fff'; g.strokeText(q, x, y); g.fillStyle = '#565a66'; g.fillText(q, x, y); }; font(g, small ? 13 : 15); g.textBaseline = 'alphabetic';
      g.strokeStyle = '#c3c7d2'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(turn), 22); g.lineTo(X(turn), Y(.62)); g.stroke(); note(X(turn), 14, 'center', 'The requirement changes'); note(w, Y(-.42) + 26, 'right', 'Target');
      const u = t * 1.9 % LEN, q = fine[Math.floor(u / LEN * 700)]; g.fillStyle = rgb(INK); g.fillRect(X(q[0]) - 6, Y(q[1]) - 6, 12, 12);
    }); inp.addEventListener('input', () => still && again()); }

  // 6: drafts fan out from the last thing that held. Four end, one carries on.
  { const EACH = 3.3, WHY = ['Misses the deadline', 'Too much memory', 'Hard to maintain', 'Fails on the board', 'Too complex', 'Drops messages'], slot = (k) => k <= 0 ? 0 : Math.floor(rnd(k, 5) * 5) - 2;
    stage($('.tree'), (g, w, h, t) => {
      const small = w < 700, L = small ? w * .62 : Math.min(w * .30, 470), SP = Math.min(h * .098, 92), cy = h * .655, p = t / EACH + 2, k0 = Math.floor(p), f = p - k0, cam = (k0 + step(.62, 1, f)) * L - w * (small ? .12 : .36), X = (k, s = 0) => (k + s) * L - cam;
      const line = (k, a, b, e, n) => { const x0 = X(k), y0 = cy + a * SP, x1 = X(k, e), y1 = cy + b * SP, P = []; for (let i = 0; i <= 40; i++) { const s = i / 40 * n, c = s * s * (3 - 2 * s); P.push([mix(x0, x1, s), mix(y0, y1, c)]); } return P; };
      font(g, small ? 13 : 15, 400); g.textBaseline = 'middle';
      for (let k = Math.max(0, k0 - 3); k <= k0; k++) { const q = k < k0 ? 1 : f, from = slot(k), to = slot(k + 1), end = 1 - step(.40, .56, q) * .84; let c = 0;
        for (let s = -2; s <= 2; s++) { if (s === to) continue; const e = .62 + rnd(k, s + 20) * .24, n = cl(q / (.26 + rnd(k, s + 40) * .10)), P = line(k, from, s, e, ease(n)), z = P[40], col = tone((s + 2) / 4), a = k < k0 ? .16 : end; poly(g, P); g.strokeStyle = rgb(col, a); g.lineWidth = 2; g.stroke(); g.fillStyle = rgb(col, a); if (n < 1) g.fillRect(z[0] - 4, z[1] - 4, 8, 8); else { g.beginPath(); g.moveTo(z[0], z[1] - 8); g.lineTo(z[0], z[1] + 8); g.lineWidth = 2.4; g.stroke(); }
          const on = step(.36, .46, q) * (k < k0 ? .5 - .5 * step(0, .5, f) : 1); if (on > 0 && n >= 1 && c++ < 4) { g.textAlign = 'left'; g.fillStyle = rgb([86, 90, 102], on); g.fillText(WHY[(k * 4 + c) % WHY.length], z[0] + 11, z[1]); } }
        const n = ease(cl(q / .36)), P = line(k, from, to, 1, n), dk = step(.46, .74, q); poly(g, P); g.lineWidth = 2; g.strokeStyle = rgb(tone((to + 2) / 4)); g.stroke(); if (n < 1) { g.fillStyle = rgb(tone((to + 2) / 4)); g.fillRect(P[40][0] - 4, P[40][1] - 4, 8, 8); }
        if (dk > 0) { poly(g, line(k, from, to, 1, dk)); g.lineWidth = 4; g.strokeStyle = rgb(INK); g.stroke(); }
        const on = step(.72, .84, q); if (on > 0) { g.fillStyle = rgb(INK); g.beginPath(); g.arc(X(k + 1), cy + to * SP, 9 * on, 0, TAU); g.fill(); font(g, 15, 600); g.textAlign = 'center'; g.fillStyle = rgb(INK, on); g.fillText(`Iteration ${k + 1}`, X(k + 1), cy + to * SP - 25); font(g, small ? 13 : 15, 400); } }
      const e = small ? 26 : 90; for (const [a, b] of [[0, e], [w, w - e]]) { const q = g.createLinearGradient(a, 0, b, 0); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(Math.min(a, b), h * .4, e, h * .6); }
    }, 1.55); }

  // 7: the drone from the lab, five iterations. What is not built yet is a thin drawing; what is new arrives in colour.
  { const STEP = [['It powers up', 'Frame, battery and power', /^(frame_|arm_|standoffs|esc|stack_|battery|strap|top_screws)/], ['It follows the pilot', 'Receiver and flight controller', /^(fc|rx)$/], ['The motors answer', 'Motor control', /^motor_/], ['It flies', 'Stabilisation', /^prop_/], ['It sees', 'Camera and live video', /^(cam|vtx)/]];
    let at = 0, parts = [], tm = 9; const st = steps('build', STEP.map(([a, b]) => `<b>${a}</b><span>${b}</span>`), [3.6, 3.6, 3.6, 4.4, 5.5], (i) => { at = i; tm = 0; });
    live($('.drone'), (t, dt) => st.tick(dt));
    studio($('.build'), async ({ T, L, s, cam }) => {
      const bin = Uint8Array.from(atob(PS_MODELS.drone), (c) => c.charCodeAt(0)), root = (await new Promise((a, b) => new L().parse(bin.buffer, '', a, b))).scene, all = new T.Group(), box = new T.Box3().setFromObject(root), c = box.getCenter(new T.Vector3()), k = 2 / box.getSize(new T.Vector3()).length() * 1.28; root.position.copy(c).multiplyScalar(-1); const hold = new T.Group(); hold.scale.setScalar(k); hold.add(root); all.add(hold); s.add(all);
      const by = {}, list = []; root.traverse((o) => { const n = o.name.replace(/^drone_/, ''); if ((o.isMesh || o.isLineSegments) && n !== o.name) list.push([o, n]); });
      for (const [o, n] of list) { if (o.isMesh && !o.geometry.attributes.normal) o.geometry.computeVertexNormals(); const [part, kind] = n.split('__'), i = STEP.findIndex((q) => q[2].test(part)), p = by[part] ||= { i: Math.max(0, i), objs: [], meshes: [], lines: [], k: 0 }; if (o.isMesh) { const dark = kind === 'dark' || /^(prop|motor|battery|camera|cam_|strap|vtx_antenna|stack|standoffs|top_screws)/.test(part) && kind !== 'detail'; o.userData.to = new T.Color(dark ? 0x15161c : kind === 'detail' ? 0xc9ccd6 : 0xf1f2f6); o.material = new T.MeshStandardMaterial({ roughness: dark ? .34 : .42, metalness: dark ? .15 : 0, transparent: true, side: T.DoubleSide }); o.castShadow = o.receiveShadow = true; p.meshes.push(o); const e = new T.LineSegments(new T.EdgesGeometry(o.geometry, 32), new T.LineBasicMaterial({ color: 0x9da2b2, transparent: true })); o.add(e); if (kind !== 'detail') p.lines.push(e); else e.visible = false; } else { o.material = new T.LineBasicMaterial({ color: 0x9da2b2, transparent: true }); p.lines.push(o); } }
      parts = Object.values(by); const b2 = new T.Box3(), v = new T.Vector3(); all.updateMatrixWorld(true); for (const p of parts) { b2.makeEmpty(); p.meshes.forEach((o) => b2.expandByObject(o)); b2.getCenter(v); const q = tone(.5 + v.x * .62); p.hue = new T.Color().setRGB(q[0] / 255, q[1] / 255, q[2] / 255, T.SRGBColorSpace); p.meshes.forEach((o) => { o.userData.y = o.position.y; }); }
      const props = list.filter(([, n]) => /^prop_(fl|fr|rl|rr)$/.test(n)).map(([o]) => { const g = o.geometry; g.computeBoundingBox(); return o; }); let spin = 0;
      return (t, dt, m) => { tm += dt; const wide = cam.aspect > 1; cam.position.set(0, 1.5, wide ? 5.3 : 4.8 / cam.aspect); cam.lookAt(0, wide ? .20 : .05, 0); all.rotation.y = -.55 + Math.sin(t * .22) * .28 + m.x * .35; all.rotation.x = .10 + m.y * .1; const fly = at >= 3 ? step(1.2, 2.6, at === 3 ? tm : 9) : 0; spin += (fly - spin) * (1 - Math.exp(-dt * 3)); all.position.y = spin * (.06 + Math.sin(t * 1.7) * .016); if (still) spin = 0;
        for (const p of parts) { const goal = p.i < at ? 1 : p.i === at ? (still ? 1 : step(.15, 1.1, tm)) : 0; p.k = still ? goal : goal < p.k ? Math.max(goal, p.k - dt * 3) : goal; const set = p.i < at || still ? 1 : p.i === at ? step(1.5, 2.6, tm) : 0; for (const o of p.meshes) { o.material.opacity = p.k; o.material.depthWrite = p.k > .5; o.castShadow = p.k > .5; o.material.color.copy(p.hue).lerp(o.userData.to, set); o.position.y = o.userData.y + (1 - p.k) * .22 / k * (p.k > 0 ? 1 : 0); o.material.visible = p.k > .01; } for (const l of p.lines) l.material.opacity = p.k > .5 ? .30 : .34; }
      };
    }); }

  // 8: one iteration as four panels round a loop. What the board shows is the next goal.
  { const HEAD = ['int temp_read(int16_t *out)', '{'], TAIL = ['    return i2c_fetch(out);', '}'];
    const R = [
      { goal: 'Read the temperature every 10\u00a0ms.', code: ['*    i2c_start(SENSOR);', '*    while (!i2c_done());'], checks: [['Correct value', 1], ['Every 10 ms', 1], ['Bus disconnected', 0]], shown: 'A loose connector stops the whole system.', dead: [9, 99] },
      { goal: 'Keep running when the bus is lost.', code: ['    i2c_start(SENSOR);', '*    if (!i2c_wait(2 /* ms */))', '*        return -ETIMEDOUT;'], checks: [['Correct value', 1], ['Every 10 ms', 1], ['Bus disconnected', 1]], shown: 'It recovers, but the first value afterwards is old.', dead: [7, 12] },
      { goal: 'Never deliver an old value.', code: ['*    i2c_flush();', '    i2c_start(SENSOR);', '    if (!i2c_wait(2 /* ms */))', '        return -ETIMEDOUT;'], checks: [['Correct value', 1], ['Every 10 ms', 1], ['Bus disconnected', 1], ['First value is fresh', 1]], shown: 'Lost, found and fresh again. Ready for release.', dead: [7, 9], ok: 1 }];
    const bench = $('.bench'), A = $$('article', bench).sort((a, b) => a.dataset.k - b.dataset.k), svg = $('svg', bench), path = $('path', svg), dot = $('rect', svg), esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), D = [2.0, 2.9, 2.7, 3.4], SUM = 11; let r0 = -1, k0 = -1, len = 0;
    const fit = () => { const w = bench.clientWidth, h = bench.clientHeight, x = w * .25, y = h * .25, q = 30; path.setAttribute('d', `M${w / 2} ${y}H${w - x - q}Q${w - x} ${y} ${w - x} ${y + q}V${h - y - q}Q${w - x} ${h - y} ${w - x - q} ${h - y}H${x + q}Q${x} ${h - y} ${x} ${h - y - q}V${y + q}Q${x} ${y} ${x + q} ${y}Z`); len = path.getTotalLength(); }; new ResizeObserver(fit).observe(bench); fit();
    const wave = (q) => { let d = 'M0 62', x = 0; for (let i = 0; i < 20; i++) { const up = i < q.dead[0] || i >= q.dead[1]; d += up ? `H${x + 6}V10H${x + 13}V62H${x + 20}` : `H${x + 20}`; x += 20; } return d; }, tr = $('.trace path');
    live(bench, (t) => { const T = still ? SUM * 3 - .1 : t, r = Math.floor(T / SUM) % 3, u = T % SUM; let k = 0, s = u; while (k < 3 && s > D[k]) s -= D[k++]; const q = R[r];
      if (r !== r0) { r0 = r; k0 = -1; $('.nr').textContent = r + 1; $('.goal').textContent = q.goal; $('.draft').innerHTML = [...HEAD, ...q.code, ...TAIL].map((l, i) => { const neu = l[0] === '*' || (r === 0 && !(l[0] === '*')); const x = esc(l.replace(/^\*/, '')); return `<span>${neu ? `<i>${x}</i>` : x}</span>`; }).join(''); $('.checks').innerHTML = q.checks.map(([a, ok]) => `<li><span>${a}</span><b class="${ok ? '' : 'no'}">${ok ? 'Passed' : 'Failed'}</b></li>`).join(''); $('.shown').textContent = q.shown; tr.setAttribute('d', wave(q)); }
      if (k !== k0) { k0 = k; A.forEach((a, i) => { a.classList.toggle('now', i === k); a.classList.toggle('wait', i > k); }); }
      const L = $$('.draft span'); L.forEach((l, i) => l.classList.toggle('in', k > 1 || (k === 1 && s > .15 + i * .26))); $$('.checks li').forEach((l, i) => l.classList.toggle('in', k > 2 || (k === 2 && s > .3 + i * .45))); const n = still ? 1 : k === 3 ? cl(s / 1.7) : 0; tr.style.clipPath = `inset(-4px ${(1 - n) * 100}% -4px 0)`; $('.shown').style.opacity = k === 3 && (s > 1.8 || still) ? 1 : 0;
      // the pulse crosses to the next panel while the one it leaves is finishing
      const g = ease((s - (D[k] - .75)) / .75), pt = path.getPointAtLength(((k + g) * len / 4 + len * .875) % len); dot.setAttribute('x', pt.x - 4.5); dot.setAttribute('y', pt.y - 4.5);
    }); }

  // 9: a ribbon that winds upwards; one turn is one iteration. Coloured while it is a draft, black once verified.
  stage($('.ribbon'), (g, w, h, t, dt, m) => {
    const R = Math.min(w * .30, h * .30), TURN = 5.6, p = t / TURN + 3.35, PIT = Math.min(h * .205, R * .74), B = PIT * .56, cx = w * .5, top = h * .27, tilt = .42 + m.y * .10, ct = Math.cos(tilt), st = Math.sin(tilt), yaw = m.x * .5, SEG = 110, Q = [];
    const at = (u, v) => { const a = u * TAU + yaw - PI * .15, x = Math.cos(a) * R, z = Math.sin(a) * R, y = (p - u) * PIT + v; return [cx + x, top + y * ct + z * st, z * ct - y * st, a]; };
    const lo = Math.max(0, p - (h * 1.05 - top) / PIT / ct - .3); for (let i = Math.floor(lo * SEG); i < p * SEG; i++) { const u0 = i / SEG, u1 = Math.min(p, (i + 1) / SEG), a = at(u0, 0), b = at(u1, 0), c = at(u1, B), d = at(u0, B), um = u0 % 1; Q.push([(a[2] + b[2]) / 2, a, b, c, d, um, Math.sin(a[3]), Math.cos(a[3]), u0]); }
    Q.sort((a, b) => a[0] - b[0]);
    for (const [, a, b, c, d, u, s, co, un] of Q) { const inside = s < 0, k = step(.50, .53, u) * (1 - step(.985, 1, u)), light = .5 + .5 * Math.cos(Math.atan2(s, co) - 2.1); let col = mixc(tone(u / .5), INK, k); col = mixc(col, [255, 255, 255], (k > .5 ? .16 : .10) * light + (inside ? (k > .5 ? .13 : .42) : 0)); g.fillStyle = g.strokeStyle = rgb(col); g.lineWidth = .8; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fill(); g.stroke(); }
    { const q = g.createLinearGradient(0, h * .74, 0, h * .97); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, '#fff'); g.fillStyle = q; g.fillRect(0, h * .74, w, h); }
    const u = p % 1, e = at(p, B / 2), a = u < .5, front = e[2] > -(B * st) - 2, word = u < .5 ? 'Draft' : u < .75 ? 'Review and test' : 'On the hardware', rt = e[0] > cx; font(g, w < 500 ? 15 : 19, 600); const nx = cx + (rt ? 1 : -1) * R * 1.18; g.textAlign = rt ? 'left' : 'right'; const wd = g.measureText(word).width, lx = rt ? Math.min(nx, w - wd - 4) : Math.max(nx, wd + 4), ly = top - R * .52; g.textBaseline = 'middle'; g.fillStyle = rgb(a ? tone(u / .5) : INK); g.fillText(word, lx, ly); g.strokeStyle = g.fillStyle; g.lineWidth = 1.5; g.beginPath(); if (rt ? lx - 10 > e[0] : lx + 10 < e[0]) { g.moveTo(rt ? lx - 10 : lx + 10, ly); g.lineTo(e[0], ly); } else g.moveTo(e[0], ly + 15); g.lineTo(e[0], e[1] - B * .5 * ct); g.stroke(); g.fillRect(e[0] - 4.5, e[1] - B * .5 * ct - 4.5, 9, 9);
    font(g, w < 500 ? 13 : 15, 500); g.fillStyle = rgb(INK); g.textAlign = 'left'; for (let k = Math.ceil(lo); k <= p; k++) { const v = k + .075 - yaw / TAU, q = at(v, B / 2), on = step(v + .05, v + .2, p) * step(h * .9, h * .76, q[1]); if (on <= 0) continue; g.fillStyle = rgb(INK, on); g.fillRect(cx + R + 8, q[1] - .75, 16, 1.5); g.fillText(`${k + 1}`, cx + R + 32, q[1] + 1); }
  }, 4.1);

  // 10: a project as a row of days. A change touches the days since the last check, and nothing before them.
  { const DAYS = 120, IT = 5, c = $('.days'); let x = .5, tx = .5, touched = false; const lift = [new Float32Array(DAYS), new Float32Array(DAYS)];
    c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); tx = cl((e.clientX - r.left) / r.width); touched = true; if (still) { x = tx; again(); } }); c.addEventListener('pointerdown', (e) => { const r = c.getBoundingClientRect(); tx = cl((e.clientX - r.left) / r.width); touched = true; if (still) { x = tx; again(); } });
    const again = stage(c, (g, w, h, t, dt) => {
      if (!touched) tx = .56 + Math.sin(t * .45) * .33; x += (tx - x) * (still ? 1 : 1 - Math.exp(-dt * 10)); const day = cl(x * DAYS, 1, DAYS - .01), small = w < 700, st = w / DAYS, bw = Math.max(1.2, st * .36), H = h * .17, rows = [h * .345, h * .84];
      const lost = [Math.ceil(day), Math.floor(day) % IT + 1], from = [0, Math.floor(day / IT) * IT];
      rows.forEach((y, r) => { for (let i = 0; i < DAYS; i++) { const past = i < day, bad = past && i >= from[r], L = lift[r]; L[i] += ((bad ? 1 : 0) - L[i]) * (still ? 1 : 1 - Math.exp(-dt * (bad ? 14 : 9))); const k = L[i], X = i * st + (st - bw) / 2, len = H * (past ? 1 : .34), col = past ? mixc(INK, tone(i / DAYS), k) : [205, 208, 218]; g.fillStyle = rgb(col); g.fillRect(X, y - len + k * H * .16, bw, len); } if (r) { g.fillStyle = rgb(INK); for (let i = 0; i <= DAYS; i += IT) if (i <= day) g.fillRect(i * st - .5, y + H * .34, Math.min(st * 4.2, Math.max(0, day - i) * st), 1.5); } else { g.fillStyle = rgb(INK); g.fillRect(0, y + H * .34, day * st, 1.5); } });
      const X = day * st; g.strokeStyle = rgb(INK); g.lineWidth = 1.5; g.beginPath(); g.moveTo(X, 14); g.lineTo(X, h); g.stroke(); g.fillStyle = rgb(INK); g.fillRect(X - 5, 9, 10, 10);
      rows.forEach((y, r) => { const big = small ? 30 : Math.min(56, h * .125), ty = y - H - 14; font(g, small ? 14 : 17, 500); g.textBaseline = 'alphabetic'; g.fillStyle = rgb(INK); g.textAlign = 'left'; const name = r ? 'Short iterations' : 'One long plan'; font(g, big, 400); const num = `${lost[r]}`, say = lost[r] === 1 ? 'day to revisit' : 'days to revisit'; const nw = g.measureText(num).width; font(g, small ? 14 : 17, 500); const total = nw + 10 + g.measureText(say).width, lw = g.measureText(name).width, right = X + 14 + total < w, px = right ? X + 14 : X - 14 - total; if (px > lw + 24) g.fillText(name, 0, ty); g.fillText(say, px + nw + 10, ty); font(g, big, 400); g.fillText(num, px, ty); if (px <= lw + 24 && w - (px + total) > lw + 30) { font(g, small ? 14 : 17, 500); g.textAlign = 'right'; g.fillText(name, w, ty); } });
    }); }
})();
