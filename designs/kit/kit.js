/* Peak Solutions — the kit under the design studies in designs/.
 *
 * Every study is a page of its own, with its own layout, type and controls.
 * What they share is here:
 *
 *   PSKit.C          the site's words, as data, so that no study retypes them
 *   PSKit.stage()    mounts the 3D stage of js/stage3d.js wherever the page
 *                    wants it (and a still picture of each device for when 3D
 *                    cannot run)
 *   PSKit.player()   moves the sequence along by itself. A page only says
 *                    when: on a click, a key, one turn of the wheel, a timer,
 *                    or the scroll reaching a place.
 *
 * A page loads, in this order: the models (js/models/*.js), js/main.js (for
 * the timeline alone: it does nothing else on a page without the site's own
 * stage), this file, its own script, and js/stage3d.js last.
 *
 * In the address: ?c=3 opens at chapter 3 (0 is the opening, then one for
 * each device), ?p=0.5 freezes the sequence at that moment (0 to 1), and
 * ?bare leaves out the switcher between studies (for pictures).
 */
(() => {
  'use strict';
  const sh = window.PSShared;
  if (!sh) return;
  const { clamp, lerp, smooth, TIMELINE: TL, DEVICES: DEV, screens: SCREENS, segmentAt: segAt, segmentOf: segOf } = sh;
  const N = DEV.length;
  const Q = new URLSearchParams(location.search);
  const root = document.documentElement;
  const HERE = (document.currentScript && document.currentScript.src.replace(/[^/]*$/, '')) || '../kit/';
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = mq.matches;
  mq.addEventListener?.('change', (e) => { reduce = e.matches; });
  const two = (n) => String(n).padStart(2, '0');
  const pick = (v) => (typeof v === 'string' ? document.querySelector(v) : v || null);

  /* ---------- the words ---------- */
  // Taken from index.html. `tech` rows: label, what it is, and how far the
  // device's build has got when the row comes on (0…1).
  const C = {
    brand: 'PEAK SOLUTIONS',
    company: 'Peak Solutions AB',
    hero: {
      eyebrow: 'EMBEDDED SOFTWARE · VERIFICATION · BRING-UP',
      title: 'Software for hardware that has to work.',
      lede: 'Embedded C/C++, bring-up and verification, from fighter-jet radar to 5G base stations. One engineer, start to finish.',
      cta: 'Start a project',
      cta2: 'See the track record',
    },
    devices: [
      { id: 'jet', no: '01', short: 'Radar', kind: 'FIGHTER-JET RADAR', title: 'Fighter-jet radar systems.',
        lede: 'A real-time application for hardware verification of a new radar SBC.',
        tech: [['C++', 'the application, and an uplift to a newer C++ version', 0.26], ['VxWorks', 'the real-time operating system under it', 0.40], ['HAL · OS', 'large parts uplifted', 0.54], ['RADAR SBC', 'the new single-board computer being verified', 0.70]],
        meta: 'SAAB via NEXER · 2022 — 2024', client: 'SAAB via NEXER', when: '2022 — 2024' },
      { id: 'drone', no: '02', short: 'Drone', kind: 'FPV DRONE', title: 'A flight controller on an ESP32.',
        lede: 'An FPV quadcopter flown by its own firmware: one ESP32 reads the sensors, runs the control loop and drives the four motors.',
        tech: [['ESP32', 'the flight controller', 0.38], ['IMU', 'gyro and accelerometer', 0.45], ['CONTROL LOOP', 'stabilisation, in real time', 0.52], ['MOTORS × 4', 'speed control', 0.58], ['FPV · RADIO', 'camera, video and control link', 0.68]],
        meta: 'THE LAB · BUILT AFTER HOURS', client: 'THE LAB', when: 'BUILT AFTER HOURS' },
      { id: 'radio', no: '03', short: 'Radio', kind: '5G RADIO', title: '5G radio hardware.',
        lede: 'Low-level C/C++ for base-station radios, down at the links between the chips.',
        tech: [['ASIC', 'diagnostics, and test software ported to a new SoC', 0.10], ['SERDES', 'link bring-up and verification', 0.18], ['PCIe · CPRI · ETHERNET', 'interface diagnostics', 0.26], ['I2C', 'a new driver for a secondary SoC', 0.34]],
        meta: 'ERICSSON via AFRY · 2024 — 2026', client: 'ERICSSON via AFRY', when: '2024 — 2026' },
      { id: 'car', no: '04', short: 'Car', kind: 'CAR PARKING CAMERA', title: 'A parking camera on the car’s CAN bus.',
        lede: 'A Raspberry Pi 4 on the car’s own network, with a camera at the back.',
        tech: [['CAN BUS', 'the network between the car’s control units', 0.40], ['V4L2', 'camera capture', 0.80], ['RASPBERRY PI 4', 'the computer behind the camera', 0.88], ['YOCTO', 'a Linux image built for the job', 0.94]],
        meta: 'THE LAB · BUILT AFTER HOURS', client: 'THE LAB', when: 'BUILT AFTER HOURS' },
      { id: 'speaker', no: '05', short: 'Audio', kind: 'BLUETOOTH SPEAKER', title: 'Turn up the bass.',
        lede: 'A Bluetooth speaker built round an ESP32: the radio, the audio path and the amplifier in one home-made box.',
        tech: [['ESP32', 'Bluetooth and control', 0.32], ['AUDIO', 'from the radio to the amplifier', 0.36], ['AMPLIFIER', 'drives the drivers', 0.40], ['BASS', 'a woofer with room to move', 0.78]],
        meta: 'THE LAB · BUILT AFTER HOURS', client: 'THE LAB', when: 'BUILT AFTER HOURS' },
      { id: 'mark', no: '06', short: 'Peak', kind: 'PEAK SOLUTIONS', title: 'One engineer. Start to finish.',
        lede: 'You work directly with the person who writes the code and debugs the board.',
        tech: [], meta: '', client: '', when: '' },
    ],
    services: {
      title: 'Four disciplines. One engineer.',
      lede: 'Low-level software where timing, hardware and reliability matter more than frameworks.',
      items: [
        { title: 'Embedded C/C++', text: 'Real-time applications and drivers for SoCs and single-board computers.', list: ['Real-time applications', 'HALs and BSP work', 'I2C and peripheral drivers'],
          icon: '<rect x="16" y="16" width="32" height="32"/><rect x="24" y="24" width="16" height="16"/><path d="M24 6V16M32 6V16M40 6V16M24 48V58M32 48V58M40 48V58M6 24H16M6 32H16M6 40H16M48 24H58M48 32H58M48 40H58"/>' },
        { title: 'Hardware verification', text: 'Bring-up, stress testing and fault diagnostics on new silicon and boards.', list: ['ASIC and SoC test software', 'PCIe, CPRI, Ethernet', 'SERDES link init'],
          icon: '<rect x="4" y="10" width="56" height="44"/><path d="M10 38H20L24 20L30 46L36 26L40 38H54"/>' },
        { title: 'Embedded Linux & RTOS', text: 'Builds, boot and platform ports for Linux and real-time systems.', list: ['Yocto images', 'VxWorks and U-Boot', 'Porting to new SoCs'],
          icon: '<rect x="4" y="8" width="56" height="48"/><path d="M4 20H60M14 30L22 37L14 44M28 44H42"/>' },
        { title: 'Networks', text: 'Troubleshooting and procedures for enterprise networks.', list: ['Layer 2/3 and routing', 'Cisco, Juniper, H3C', 'DHCP, DNS, VoIP, IPTV'],
          icon: '<circle cx="32" cy="12" r="6"/><circle cx="12" cy="50" r="6"/><circle cx="52" cy="50" r="6"/><path d="M29 17L15 45M35 17L49 45M18 50H46"/>' },
      ],
    },
    process: {
      title: 'From scope to hand-over.',
      steps: [
        ['Scope', 'We go through the hardware, the constraints and what “done” means.'],
        ['Build', 'Software written in small, testable steps, on your hardware.'],
        ['Verify', 'Stress tests and diagnostics until it holds up in production.'],
        ['Hand over', 'Documented code your team can own and keep running.'],
      ],
    },
    record: {
      title: 'Assignments that had to work.',
      lede: 'Through Afry and Nexer, before going independent.',
      items: [
        { when: '2024 — 2026', who: 'ERICSSON via AFRY', title: '5G radio SERDES verification', text: 'Low-level C/C++ for base-station radio hardware: diagnostics of ASICs, PCIe, CPRI, Ethernet and sensors. Ported ASIC test software to a new SoC; new I2C driver for a secondary SoC.' },
        { when: '2022 — 2024', who: 'SAAB via NEXER', title: 'Fighter-jet radar systems', text: 'Real-time application for hardware verification of a new radar SBC, on C++ and VxWorks. Uplifted large parts of the HAL, OS and C++ version.' },
        { when: '2013 — 2019', who: 'OWNIT', title: 'Network technician & enterprise support', text: 'Second line and NOC for enterprise networks. Built the troubleshooting procedures for a new IPTV platform and trained new team members.' },
      ],
    },
    lab: {
      title: 'Built after hours.',
      items: [
        { tag: 'ESP32', title: 'FPV drone', text: 'Flight controller on an ESP32.', id: 'drone' },
        { tag: 'YOCTO · CAN', title: 'Car parking camera', text: 'Raspberry Pi 4 with V4L2, over CAN bus.', id: 'car' },
        { tag: 'ESP32', title: 'Bluetooth speaker', text: 'Turn up the bass.', id: 'speaker' },
        { tag: 'RADIO LINK', title: 'Electric skateboard', text: 'Controller and receiver, 40+ km/h.' },
        { tag: 'SCB DATA', title: 'Områdeskollen', text: 'Compare Swedish neighbourhoods on a map.' },
      ],
    },
    contact: {
      title: 'Got hardware that has to work?',
      lede: 'Tell me about the project.',
      email: 'andreas.jansson@peaksolutions.com',
      emailShown: 'andreas.jansson@peaksolutions.com',
      links: [['LinkedIn', 'https://www.linkedin.com/in/andreas-jansson-1b14b6163/'], ['GitHub', 'https://github.com/andreas-jansson']],
      fields: [['name', 'NAME', 'text', 'name'], ['email', 'EMAIL', 'email', 'email'], ['message', 'WHAT HAS TO WORK?', 'textarea', 'off']],
      send: 'Send message',
    },
    footer: { org: 'PEAK SOLUTIONS AB · ORG.NR 559575-8383', place: 'POSTILJONSVÄGEN 31, 122 47 ENSKEDE, SWEDEN' },
    sections: [['services', 'Services'], ['process', 'Process'], ['record', 'Track record'], ['lab', 'Lab'], ['contact', 'Contact']],
  };
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* ---------- the logo ---------- */
  const MARK = '<path d="M100.8 0H139.2L162.24 48H128.96L120 29.33L111.04 48H77.76Z"/><path d="M71.52 61H104.8L33.28 210H0Z"/><path d="M135.2 61H168.48L240 210H206.72Z"/>';
  const mark = (h = 24, cls = 'ps-mark') => `<svg class="${cls}" viewBox="0 0 240 210" height="${h}" width="${(h * 240 / 210).toFixed(1)}" aria-hidden="true">${MARK}</svg>`;
  const wordmark = (cls = 'ps-wordmark') => `<svg class="${cls}" viewBox="0 0 930 310" role="img" aria-label="Peak Solutions"><path fill-rule="evenodd" d="M0 0H127.5A67.5 67.5 0 0 1 127.5 135H30V210H0Z M30 30V105H127.5A37.5 37.5 0 0 0 127.5 30Z"/><path d="M250 0H440V30H280V90H425L395 120H280V180H440V210H250Z"/><path d="M565.8 0H604.2L627.24 48H593.96L585 29.33L576.04 48H542.76Z"/><path d="M536.52 61H569.8L498.28 210H465Z"/><path d="M600.2 61H633.48L705 210H671.72Z"/><path d="M730 0H760V98.74L882.25 0H930L800 105L930 210H882.25L760 111.26V210H730Z"/><rect x="0" y="288" width="120" height="4"/><rect x="810" y="288" width="120" height="4"/><text x="484" y="310" text-anchor="middle">SOLUTIONS</text></svg>`;
  const icon = (i, cls = 'ps-icon') => `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true">${C.services.items[i].icon}</svg>`;
  // The rows about a device's technology; each comes on when the build has got to its data-at.
  const tech = (d, cls = 'tech') => (d.tech.length ? `<ul class="${cls}">${d.tech.map(([b, s, at]) => `<li data-at="${at}"><b>${esc(b)}</b><span>${esc(s)}</span></li>`).join('')}</ul>` : '');
  // A contact form's fields, each with a label and a stable id.
  const fields = (prefix = 'cf') => C.contact.fields.map(([name, label, type, auto]) => `<div class="field"><label for="${prefix}-${name}">${label}</label>${
    type === 'textarea' ? `<textarea id="${prefix}-${name}" name="${name}" rows="4" required></textarea>` : `<input id="${prefix}-${name}" name="${name}" type="${type}" autocomplete="${auto}" required>`}</div>`).join('');
  // Sends a contact form as an e-mail from the visitor's own mail program, like the site's.
  const mailto = (form) => {
    form = pick(form);
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = new FormData(form);
      location.href = `mailto:${C.contact.email}?subject=${encodeURIComponent(`Project enquiry from ${d.get('name')}`)}&body=${encodeURIComponent(`${d.get('message')}\n\n${d.get('name')} <${d.get('email')}>`)}`;
    });
  };

  /* ---------- the timeline, by chapter ---------- */
  // Chapter 0 is the opening (the first device exploded); chapter n is device
  // n finished and shown. CH holds the moment of each.
  const CH = [0, ...DEV.map((d, i) => { const hold = segOf('hold', i + 1); return (hold.from + Math.min(hold.to, 1)) / 2; })];
  const BUILD = DEV.map((d, i) => segOf('assemble', i + 1));
  // Which device a moment belongs to: 0 before the first build; in a morph, the new one once it is half-way.
  const deviceAt = (p) => {
    const seg = segAt(p);
    if (seg.k === 'scatter') return 0;
    if (seg.k === 'morph') return (p - seg.from) / (seg.to - seg.from) < 0.5 ? seg.a : seg.b;
    return seg.s;
  };
  // How far device n's build has got at a moment (0…1).
  const builtAt = (n, p) => { const b = BUILD[n - 1]; return b ? clamp((p - b.from) / (b.to - b.from)) : 0; };
  // How much of device n's text shows at a moment (n = 0: the opening text),
  // by the site's own rule: it comes as its loose parts form, stays while the
  // device is built and shown, and goes as it comes apart. `lead`: the first
  // device is built under the opening text (see player.pin), which then gives
  // way to the device's own text part-way through its hold.
  function textAt(n, p, lead) {
    const first = BUILD[0], len = first.to - first.from, hold1 = segOf('hold', 1);
    const through = clamp((p - hold1.from) / (hold1.to - hold1.from));
    if (n === 0) return lead ? 1 - smooth(0.24, 0.46, through) : 1 - smooth(first.from / 2, first.from + 0.135 * len, p);
    const burst = segOf('explode', n), morph = segOf('morph', n);
    let v = morph ? smooth(lerp(morph.from, morph.to, 0.55), morph.to, p) : smooth(first.from + 0.15 * len, first.from + 0.24 * len, p);
    if (burst) v *= 1 - smooth(lerp(burst.from, burst.to, 0.05), lerp(burst.from, burst.to, 0.5), p);
    if (lead && n === 1) v *= smooth(0.52, 0.74, through);
    return v;
  }

  /* ---------- the stage ---------- */
  // Mounts js/stage3d.js in `host` (see the top of that file for what may be
  // asked: area, cloud, labels, avoid, fill, theme, callouts, readout, hover,
  // sweep). Until it is ready, and for good if 3D cannot run here, a still of
  // each device stands in, in the same area.
  let STAGE = null;
  function stage(o) {
    const host = pick(o.host);
    if (!host) return null;
    host.classList.add('ps-host');
    const st = STAGE = { host, api: null, ready: false, flat: false, failed: false, stills: null, area: o.area, theme: o.theme || '', since: performance.now() };
    const flat = (sure) => {
      if (st.ready) return;
      if (sure === true) st.failed = true;                                 // 3D is known not to be coming (as against: not here yet)
      if (st.flat) return;
      st.flat = true;
      root.classList.add('ps-flat');
      root.classList.remove('ps-wait');
      const box = st.stills = document.createElement('div');
      box.className = 'ps-stills';
      box.setAttribute('aria-hidden', 'true');
      box.innerHTML = DEV.map((d) => `<img src="${HERE}img/${d.id}.png" alt="" data-id="${d.id}">`).join('');
      host.insertBefore(box, host.firstChild);
      if (o.onFail) o.onFail();
    };
    window.PS_STAGE = { ...o, host,
      onReady(api) {
        st.api = api; st.ready = true; st.flat = false;
        if (st.stills) { st.stills.remove(); st.stills = null; }
        root.classList.add('ps-3d');
        root.classList.remove('ps-wait', 'ps-flat');
        if (o.onReady) o.onReady(api);
      },
      onFail: () => flat(true),
    };
    root.classList.add('ps-wait');
    setTimeout(flat, 7000);                                                // slow to arrive: the stills meanwhile
    return st;
  }
  // Puts the stills where the model would be, and shows the one for device n.
  function stills(st, n) {
    const box = st.stills, w = st.host.clientWidth, h = st.host.clientHeight;
    if (!box || !w || !h) return;
    const a = (typeof st.area === 'function' ? st.area(w, h) : st.area) || { x0: 0, y0: 0, x1: 1, y1: 1 };
    const key = `${a.x0},${a.y0},${a.x1},${a.y1},${n}`;
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.style.left = `${a.x0 * 100}%`; box.style.top = `${a.y0 * 100}%`;
    box.style.width = `${(a.x1 - a.x0) * 100}%`; box.style.height = `${(a.y1 - a.y0) * 100}%`;
    [...box.children].forEach((img, i) => img.classList.toggle('on', i === Math.max(1, n) - 1));
  }

  /* ---------- one turn of the wheel, one step ---------- */
  // A notch of a mouse wheel is one event; a roll of it several; a flick on a
  // trackpad is a second or more of them, rising quickly and then dying away.
  // Each of those is one gesture and takes one step; pushing on (rolling
  // without a pause, or pushing again before a flick has run out) takes
  // another, but no sooner than LOCK_MS after the last. `can(dir)` says
  // whether there is a step to take that way (if not, the wheel is left to
  // the page); `take(dir)` takes it. Returns { poll(now) }, to be called once
  // a frame, for a second gesture that came while the first was still locked.
  const LOCK_MS = 700;
  function wheelSteps(target, can, take, o = {}) {
    let pushed = 0, lastWheel = -1e9, lastStep = -1e9, lastPush = 0, falling = 0, fresh = true, wasPage = false, pending = 0;
    const go = (dir, now) => { pushed = 0; fresh = false; pending = 0; lastStep = now; take(dir); };
    target.addEventListener('wheel', (e) => {
      const now = performance.now();
      if (o.seen) o.seen(now);
      if (o.skip && o.skip(e)) return;
      const along = o.sideways && Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const d = along * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1), dir = Math.sign(d), size = Math.abs(d);
      const pause = now - lastWheel;
      lastWheel = now;
      if (!dir || e.ctrlKey || (!o.sideways && Math.abs(e.deltaX) > size) || !can(dir)) { if (o.pass) o.pass(); wasPage = true; pending = 0; return; }   // not ours: the page scrolls as it always does
      e.preventDefault();
      if (pause > 200 || (falling >= 3 && size > lastPush * 1.3 + 2)) { pushed = 0; fresh = true; }   // a new gesture: after a pause, or picking up again after dying away
      else if (wasPage) { lastStep = now; fresh = false; }                 // the gesture that brought the page here ends here
      wasPage = false;
      if (o.pass) o.pass();
      falling = size < lastPush - 0.5 ? falling + 1 : size > lastPush + 0.5 ? 0 : falling;
      const counts = fresh || size >= lastPush - 0.5;                      // the tail of a flick, dying away, does not count
      lastPush = size;
      const locked = now - lastStep < LOCK_MS;
      if (locked && !fresh) { pushed = 0; return; }                        // the rest of the gesture that took the step is swallowed
      if (counts) pushed += d;
      if (Math.abs(pushed) < (fresh ? 40 : 400)) return;
      if (locked) pending = dir;                                           // a second gesture already: it gets its step when the lock lifts
      else go(dir, now);
    }, { passive: false });
    return { poll(now) { if (pending && now - lastStep >= LOCK_MS) { const dir = pending; pending = 0; if (can(dir)) go(dir, now); } } };
  }
  const typing = (e) => e.metaKey || e.ctrlKey || e.altKey || !!(e.target.closest && e.target.closest('input, textarea, select, [contenteditable]'));

  /* ---------- the player ---------- */
  // Options: speed (screens of the timeline played a second), film (the same
  // while it plays hands-free), dwell (ms it rests on a finished device then),
  // loop (and loopTo: the chapter it starts over from), sway (how much the
  // model leans to the pointer; 0 for none),
  // autoplay ('first': the first device builds by itself on opening; 'film':
  // it plays right through), wait (ms before that starts), idle (ms of no
  // input after which it moves on a device by itself; 0 for never), start
  // (the chapter it opens at).
  function player(o = {}) {
    const opt = { speed: 1.1, film: 0.9, dwell: 2400, loop: false, loopTo: 0, sway: 1, autoplay: '', wait: 1500, idle: 0, start: 0, ...o };
    const frozen = Q.has('p') ? clamp(parseFloat(Q.get('p')) || 0) : null;
    const start = Q.has('c') ? clamp(parseInt(Q.get('c'), 10) || 0, 0, N) : opt.start;
    let p = frozen ?? CH[start], goal = null, vel = 0, heading = frozen !== null ? deviceAt(frozen) : start;     // heading: the chapter it is at, or on its way to
    let film = false, rested = 0, cut = null, pin = null, born = null, opened = !opt.autoplay || start > 0 || frozen !== null;
    let mx = 0, my = 0, tmx = 0, tmy = 0, yaw = 0, grabbed = false, lastInput = performance.now(), last = 0, inView = true, restSince = 0;
    const subs = [], polls = [];
    const S = { p, n: 0, kind: 'scatter', t: 0, built: 0, chapter: start, moving: false, playing: false, idle: 0, reduce, now: 0, lead: false, fade: 1 };
    const seen = (now = performance.now()) => { lastInput = now; };
    const settled = () => goal === null || Math.abs(goal - p) * SCREENS < 0.07;

    // Free running: p is the player's own. To chapter i, playing through
    // whatever lies between; or, further off than the next one (or asked for
    // with { cut: true }), by a quick fade to where that device's loose parts
    // float, and its build from there.
    function go(i, how = {}) {
      i = clamp(Math.round(i), 0, N);
      opened = true;
      if (pin) { pin.jump(i); return; }
      const far = how.cut ?? Math.abs(i - heading) > 1;
      heading = i;
      rested = 0;
      if (frozen !== null) return;
      if (reduce) { p = CH[i]; goal = null; vel = 0; return; }
      if (cut && !cut.t1) { cut.i = i; return; }                           // a cut is on its way: it lands there instead
      if (far) { cut = { i, t0: performance.now(), t1: 0 }; goal = null; vel = 0; return; }
      cut = null;
      goal = CH[i];
    }
    const next = () => { if (pin) pin.step(1); else if (heading < N) go(heading + 1, { cut: false }); else if (opt.loop) go(opt.loopTo, { cut: true }); };
    const prev = () => { if (pin) pin.step(-1); else if (heading > 0) go(heading - 1, { cut: false }); };
    // Hands-free: on from one device to the next, resting on each.
    function play() {
      if (reduce || frozen !== null) return;
      opened = true;
      film = true;
      rested = 0;
      if (heading >= N && settled() && !pin) go(opt.loopTo, { cut: true });
      else if (settled()) next();
    }
    const pause = () => { film = false; };
    // Straight to a moment (a scrubber being dragged): `soft` eases there instead of jumping.
    function seek(to, soft) {
      opened = true; film = false; cut = null;
      to = clamp(to);
      heading = CH.reduce((best, m, i) => (Math.abs(m - to) < Math.abs(CH[best] - to) ? i : best), 0);
      if (soft && !reduce) goal = to; else { p = to; goal = null; vel = 0; }
    }

    // Device n finished, or (apart: true) as its loose parts before they come together.
    const show = (n, apart) => { n = clamp(Math.round(n), 1, N); seek(apart ? BUILD[n - 1].from + 1e-4 : CH[n], true); heading = n; };

    // The sequence tied to the page's own scroll: `section` becomes a screen
    // of scroll for each chapter and what is in it should stick to the window
    // (position: sticky; top: 0; height: 100vh). The scroll picks the chapter
    // and the player plays to it; one gesture of the wheel, or an arrow key,
    // moves the page on exactly one chapter, and past either end the page
    // scrolls as it always does. `lead`: the first device builds by itself on
    // opening, under the opening text, which gives way to the device's own on
    // the first step.
    function pinTo(section, po = {}) {
      section = pick(section);
      const lead = !!po.lead && frozen === null;
      const hold1 = segOf('hold', 1), at1 = (f) => lerp(hold1.from, hold1.to, f);
      const stops = lead ? [at1(0.04), at1(0.8), ...CH.slice(2)] : CH.slice();
      const chapterOf = (i) => (lead ? Math.max(1, i) : i), stopOf = (chapter) => (lead ? (chapter <= 0 ? 0 : chapter) : chapter);
      const span = stops.length - 1;
      section.style.height = `${(span + 1) * 100}vh`;
      S.lead = lead;
      const total = () => section.offsetHeight - innerHeight;
      const top = () => section.getBoundingClientRect().top + scrollY;
      const here = () => (total() > 0 ? clamp((scrollY - top()) / total()) : 0);
      const pinned = () => { const y = top(); return scrollY >= y - 1 && scrollY <= y + total() + 1; };
      const yStop = (i) => top() + i / span * total();
      let auto = null, lastMove = 0, lastY = scrollY, way = 1, ended = 0, touching = false;
      const glide = (to, ms, kind = '', stop = -1) => {
        if (reduce) { auto = null; scrollTo({ top: to, behavior: 'instant' }); ended = performance.now(); return; }
        auto = { from: scrollY, to, t0: performance.now(), ms: Math.max(200, ms), kind, stop };
      };
      const halt = (evenAStep) => { if (auto && (evenAStep || auto.kind !== 'step')) { auto = null; ended = performance.now(); } };
      const step = (dir) => {
        const at = here() * span;
        const from = auto && auto.kind === 'step' ? auto.stop : dir > 0 ? Math.floor(at + 0.02) : Math.ceil(at - 0.02);
        const to = clamp(from + dir, 0, span);
        if (auto && auto.kind === 'step' && auto.stop === to) return;
        glide(yStop(to), 520, 'step', to);
      };
      const canStep = (dir) => pinned() && (dir > 0 ? here() * span < span - 0.01 : here() * span > 0.01);
      const ours = (e) => !!(e.target.closest && e.target.closest('[data-ps-ui]'));
      addEventListener('touchstart', (e) => { touching = true; seen(); if (!ours(e)) halt(true); }, { passive: true });
      ['touchend', 'touchcancel'].forEach((type) => addEventListener(type, () => { touching = false; seen(); }, { passive: true }));
      addEventListener('pointerdown', (e) => { seen(); if (!ours(e)) halt(); }, { passive: true });
      addEventListener('scroll', () => {
        if (!auto) { if (scrollY !== lastY) way = scrollY > lastY ? 1 : -1; lastMove = performance.now(); }
        lastY = scrollY;
      }, { passive: true });
      const wheel = wheelSteps(window, canStep, step, { seen, pass: halt, skip: (e) => !!(e.target.closest && e.target.closest('[data-ps-scroll]')) });
      addEventListener('keydown', (e) => {
        seen();
        const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
        const busy = typing(e) || (e.key === ' ' && !!(e.target.closest && e.target.closest('button, a')));   // (the space bar presses a focused control)
        if (dir && !busy && canStep(dir)) { e.preventDefault(); step(dir); return; }
        halt();
      });
      if (Q.has('c') && start > 0) addEventListener('load', () => scrollTo({ top: yStop(stopOf(start)), behavior: 'instant' }));
      pin = {
        lead, step,
        jump(i) { const s = stopOf(i), y = yStop(s); glide(y, clamp(Math.abs(y - scrollY) / innerHeight * 260, 500, 1500), 'step', s); },
        // Once a frame: carries on a glide, and says which moment the scroll is asking for.
        tick(now) {
          if (auto) {
            const x = clamp((now - auto.t0) / auto.ms), e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
            scrollTo({ top: lerp(auto.from, auto.to, e), behavior: 'instant' });
            if (x >= 1) { auto = null; ended = now; }
          }
          wheel.poll(now);
          const f = here() * span, i = Math.min(span - 1, Math.floor(f));
          heading = chapterOf(clamp(Math.round(f), 0, span));
          const quiet = now - Math.max(lastInput, lastMove, ended);
          if (!auto && !touching && quiet > 160 && pinned()) {
            // the page came to rest between two stops (a finger let go, the scrollbar): on to the next, if it was well on its way
            const lo = Math.floor(f), hi = Math.ceil(f);
            if (Math.min(f - lo, hi - f) * total() / span > 1.5) {
              const to = way > 0 ? (f - lo > 0.14 ? hi : lo) : (hi - f > 0.14 ? lo : hi);
              glide(yStop(to), 380, 'step', to);
            }
          }
          return stops[clamp(Math.round(f), 0, span)];
        },
        get busy() { return !!auto || touching; },
        pinned,
      };
      if (lead) opened = false;
      return api;
    }

    // One turn of the wheel, one chapter, on a page that does not scroll (or over `target` alone).
    function wheel(target = window, wo = {}) {
      target = pick(target) || window;
      const can = (dir) => (wo.can ? wo.can(dir) : true) && (dir > 0 ? heading < N || opt.loop : heading > 0);
      polls.push(wheelSteps(target, can, (dir) => { film = wo.keepFilm ? film : false; (dir > 0 ? next : prev)(); }, { seen, sideways: !!wo.sideways, skip: (e) => !!(e.target.closest && e.target.closest('[data-ps-scroll]')) || (wo.skip ? wo.skip(e) : false) }));
      return api;
    }
    // Arrow keys and the space bar step; 1…9 go to a chapter; `extra` maps other keys to functions.
    function keys(ko = {}) {
      addEventListener('keydown', (e) => {
        seen();
        if (typing(e)) return;
        const inControl = !!(e.target.closest && e.target.closest('button, a'));
        if (ko.extra && ko.extra[e.key] && !inControl) { e.preventDefault(); ko.extra[e.key](e); return; }
        const map = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 };
        if (ko.vertical !== false) { map.ArrowDown = 1; map.ArrowUp = -1; }
        let dir = map[e.key] || 0;
        if (e.key === ' ' && !inControl) {
          if (ko.space === 'play') { e.preventDefault(); (film ? pause : play)(); return; }
          dir = e.shiftKey ? -1 : 1;
        }
        if (dir) { if (ko.can && !ko.can(dir)) return; e.preventDefault(); film = false; (dir > 0 ? next : prev)(); return; }
        if (ko.digits !== false && /^[0-9]$/.test(e.key) && +e.key <= N) { film = false; go(+e.key); }
      });
      return api;
    }
    // A sideways (or, with `vertical`, an up-and-down) swipe steps.
    function swipe(target = window, so = {}) {
      target = pick(target) || window;
      let x0 = 0, y0 = 0, t0 = 0, on = false;
      target.addEventListener('touchstart', (e) => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = performance.now(); on = e.touches.length === 1; seen(); }, { passive: true });
      target.addEventListener('touchend', (e) => {
        if (!on) return;
        on = false;
        const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
        const [a, b] = so.vertical ? [dy, dx] : [dx, dy];
        if (Math.abs(a) < 44 || Math.abs(a) < Math.abs(b) * 1.4 || performance.now() - t0 > 900) return;
        if (so.can && !so.can(a < 0 ? 1 : -1)) return;
        film = false;
        (a < 0 ? next : prev)();
      }, { passive: true });
      return api;
    }
    // Dragging across `target` turns the model; let go and it comes back.
    function drag(target) {
      target = pick(target);
      if (!target) return api;
      let x0 = 0, y0 = 0;
      target.addEventListener('pointerdown', (e) => { if (e.button) return; grabbed = true; x0 = e.clientX; y0 = yaw; target.setPointerCapture?.(e.pointerId); target.classList.add('ps-grabbed'); seen(); });
      target.addEventListener('pointermove', (e) => { if (grabbed) { yaw = y0 + (e.clientX - x0) * 0.007; seen(); } });
      const drop = () => { grabbed = false; target.classList.remove('ps-grabbed'); };
      target.addEventListener('pointerup', drop);
      target.addEventListener('pointercancel', drop);
      return api;
    }

    addEventListener('pointermove', (e) => { tmx = (e.clientX / innerWidth) * 2 - 1; tmy = (e.clientY / innerHeight) * 2 - 1; seen(); }, { passive: true });
    addEventListener('pointerdown', () => seen(), { passive: true });
    addEventListener('keydown', () => seen());

    function frame(now) {
      const dt = clamp(now - last, 0, 100) / 1000;
      last = now;
      reduce = mq.matches;
      let fade = 1;
      if (STAGE) { const r = STAGE.host.getBoundingClientRect(); inView = r.bottom > 0 && r.top < innerHeight && r.width > 0; }
      if (frozen === null) {
        // on opening: the first device builds by itself, or the whole thing plays
        if (!opened) {
          if (born === null && (!STAGE || STAGE.ready || STAGE.failed || now - STAGE.since > 25000)) born = now;   // counted from when the stage is there (or is known not to be coming)
          if (born !== null && pin && scrollY > 2) born = -1e9;            // the visitor is already scrolling: no waiting
          if (reduce) { opened = true; if (!pin) { p = CH[1]; heading = 1; } }
          else if (born !== null && now - born > opt.wait) {
            opened = true;
            if (opt.autoplay === 'film') play(); else if (!pin) go(1, { cut: false });
          }
        }
        if (pin) {
          const want = pin.tick(now);
          goal = pin.lead && !opened ? null : want;                        // (the opening waits a moment before the first device builds)
        }
        if (cut) {
          if (!cut.t1) {
            fade = 1 - clamp((now - cut.t0) / 170);
            if (fade <= 0) { cut.t1 = now; p = cut.i ? BUILD[cut.i - 1].from : 0; vel = 0; goal = CH[cut.i]; }
          } else {
            fade = clamp((now - cut.t1) / 260);
            if (fade >= 1) cut = null;
          }
        }
        if (goal !== null && !(cut && !cut.t1)) {
          // play towards the goal, easing out of one rest and into the next (and faster, if it is far off)
          const gap = goal - p, top = (film ? opt.film : opt.speed) * clamp(Math.abs(gap) * SCREENS / 4.5, 1, 4) / SCREENS;
          vel += clamp(clamp(gap * 2.4, -top, top) - vel, -top * 3 * dt, top * 3 * dt);
          if (reduce || Math.abs(gap) < 2e-5 || (vel * gap > 0 && Math.abs(vel * dt) >= Math.abs(gap))) { p = goal; vel = 0; if (!pin) goal = null; }
          else p += vel * dt;
        }
        // hands-free: rest on a finished device, then on to the next (not while the stage is out of sight)
        const resting = settled() && !cut && !grabbed && !(pin && pin.busy);
        if (film && inView) {
          if (!resting) rested = 0;
          else if (!rested) rested = now;
          else if (now - rested > opt.dwell) {
            rested = 0;
            if (heading < N) next();
            else if (opt.loop && !pin) go(opt.loopTo, { cut: true });
            else film = false;
          }
        }
        // …or by itself after a while with nothing touched
        S.idle = 0;
        if (opt.idle && !film && !reduce && opened && inView && resting && heading < N && (!pin || pin.pinned())) {
          if (!restSince) restSince = now;
          const quiet = now - Math.max(lastInput, restSince);                // counted from when it came to rest, or from the last touch if that is later
          S.idle = clamp((quiet - 600) / (opt.idle - 600));
          if (quiet > opt.idle) { seen(now); next(); }
        } else restSince = 0;
      }
      for (const w of polls) w.poll(now);
      if (reduce) { mx = my = 0; } else { mx += (tmx - mx) * 0.06; my += (tmy - my) * 0.06; }
      if (!grabbed && yaw) { yaw *= Math.pow(0.02, dt); if (Math.abs(yaw) < 0.002) yaw = 0; }

      const seg = segAt(p), n = deviceAt(p);
      S.p = p; S.now = now; S.kind = seg.k; S.t = clamp((p - seg.from) / (seg.to - seg.from)); S.n = n;
      S.built = n ? (seg.k === 'hold' || seg.k === 'explode' ? 1 : seg.k === 'morph' ? 0 : builtAt(n, p)) : 0;
      S.chapter = heading; S.moving = !settled() || !!cut; S.playing = film; S.reduce = reduce; S.fade = fade; S.inView = inView;
      if (STAGE) {
        if (STAGE.host.style.getPropertyValue('--ps-fade') !== String(fade)) STAGE.host.style.setProperty('--ps-fade', String(fade));
        STAGE.host.classList.toggle('ps-cut', fade < 1);
        if (STAGE.ready && !inView) { /* out of sight: nothing to draw */ }
        else if (STAGE.ready) STAGE.api.render(p, reduce ? 0 : now, reduce ? 0 : mx * opt.sway + yaw / 0.14, reduce ? 0 : my * opt.sway, reduce);
        else if (STAGE.flat) stills(STAGE, n);
      }
      for (const fn of subs) fn(S);
      requestAnimationFrame(frame);
    }

    const api = {
      on(fn) { subs.push(fn); return api; },
      go, next, prev, play, pause, seek, show,
      toggle() { (film ? pause : play)(); },
      pin: pinTo, wheel, keys, swipe, drag,
      text: (n) => textAt(n, p, S.lead),                                    // how much of device n's text shows now (0: the opening text)
      built: (n) => builtAt(n, p),
      get state() { return S; },
      get pointer() { return { x: mx, y: my }; },
    };
    requestAnimationFrame(frame);
    return api;
  }

  /* ---------- text that follows the sequence ---------- */
  // Every [data-cap] under `within` is a block of text: data-cap="hero" for
  // the opening, or a device's id. Each gets its opacity from the site's own
  // rule (and, unless `shift` is 0, slides that many px as it comes and goes),
  // and its [data-at] rows come on one by one as the device is built. The
  // block showing most has the class `on`.
  function captions(P, within = document, o = {}) {
    const shift = o.shift ?? 24, axis = o.axis === 'x' ? 'X' : 'Y';
    const caps = [...pick(within).querySelectorAll('[data-cap]')].map((el) => ({
      el, n: el.dataset.cap === 'hero' ? 0 : DEV.findIndex((d) => d.id === el.dataset.cap) + 1, v: -1, on: null,
      rows: [...el.querySelectorAll('[data-at]')].map((row) => ({ row, at: parseFloat(row.dataset.at) || 0, on: null })),
    })).filter((c) => c.n >= 0 && (c.n > 0 || c.el.dataset.cap === 'hero'));
    P.on((S) => {
      let best = null;
      caps.forEach((c) => {
        let v = P.text(c.n);
        if (o.adjust) v = o.adjust(c.n, v, S);
        c.now = v;
        if (!best || v > best.now) best = c;
        if (Math.abs(v - c.v) > 0.002 || (v === 0) !== (c.v === 0)) {
          c.v = v;
          c.el.style.opacity = v.toFixed(3);
          if (shift) c.el.style.transform = S.reduce ? 'none' : `translate${axis}(${((1 - v) * shift).toFixed(1)}px)`;
          c.el.style.visibility = v > 0.02 ? 'visible' : 'hidden';
          c.el.toggleAttribute('inert', v < 0.5);
        }
        const built = c.n ? (S.reduce ? 1 : S.n === c.n ? S.built : S.n > c.n ? 1 : 0) : 0;
        c.rows.forEach((r) => { const on = built >= r.at; if (on !== r.on) { r.on = on; r.row.classList.toggle('on', on); } });
      });
      caps.forEach((c) => { const on = c === best && c.now > 0.5; if (on !== c.on) { c.on = on; c.el.classList.toggle('on', on); } });
    });
  }

  /* ---------- the studies, and the way from one to the next ---------- */
  const DESIGNS = [
    ['01-keynote', 'Keynote'], ['02-drawing-sheet', 'Drawing sheet'], ['03-monolith', 'Monolith'], ['04-reel', 'Reel'], ['05-bento', 'Bento'],
    ['06-picker', 'Picker'], ['07-monograph', 'Monograph'], ['08-telemetry', 'Telemetry'], ['09-obsidian', 'Obsidian'], ['10-machined', 'Machined'],
    ['11-index', 'Index'], ['12-parts-list', 'Parts list'], ['13-cinema', 'Cinema'], ['14-deck', 'Deck'], ['15-spatial', 'Spatial'],
    ['16-headline', 'Headline'], ['17-workbench', 'Workbench'], ['18-dial', 'Dial'], ['19-signal-path', 'Signal path'], ['20-quiet', 'Quiet'],
  ].map(([slug, name], i) => ({ n: i + 1, slug, name }));
  // A small tab on the right-hand edge: the study before, the one after, and
  // the board with all of them. ([ and ] do the same.)
  function switcher() {
    if (Q.has('bare')) return;
    const m = /designs\/(\d\d)-/.exec(location.pathname), n = m ? +m[1] : 0, d = DESIGNS[n - 1];
    if (!d) return;
    const to = (k) => `../${DESIGNS[(k - 1 + DESIGNS.length) % DESIGNS.length].slug}/index.html`;
    const el = document.createElement('nav');
    el.className = 'ps-switch';
    el.setAttribute('aria-label', 'Design studies');
    el.setAttribute('data-ps-ui', '');
    el.innerHTML = `<a href="${to(n - 1)}" title="Previous design ( [ )" aria-label="Previous design">‹</a><a class="ps-switch-all" href="../index.html#d${two(n)}" title="All 20 designs"><b>${two(n)}</b><span>${esc(d.name)}</span></a><a href="${to(n + 1)}" title="Next design ( ] )" aria-label="Next design">›</a>`;
    document.body.appendChild(el);
    addEventListener('keydown', (e) => { if (typing(e)) return; if (e.key === '[') location.href = to(n - 1); if (e.key === ']') location.href = to(n + 1); });
  }
  if (document.body) switcher(); else addEventListener('DOMContentLoaded', switcher);

  window.PSKit = { C, DEV, N, CH, BUILD, TL, SCREENS, wheelSteps, typing, two, esc, mark, wordmark, icon, tech, fields, mailto, stage, player, captions, deviceAt, builtAt, textAt, segAt, segOf, DESIGNS, clamp, lerp, smooth, get reduce() { return reduce; } };
})();
