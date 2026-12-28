/* The site's words, for the pages in styles/: the same facts as index.html,
   kept in one place so that no page retypes them. window.PEAK also has a few
   small helpers: the logo, the contact form, and playing a row of pictures. */
(() => {
  'use strict';
  const MARK = 'M100.8 0H139.2L162.24 48H128.96L120 29.33L111.04 48H77.76ZM71.52 61H104.8L33.28 210H0ZM135.2 61H168.48L240 210H206.72Z';
  const devices = [
    { id: 'jet', name: 'Fighter-jet radar', title: 'Fighter-jet radar systems.', lede: 'A real-time application for hardware verification of a new radar SBC.', work: true, who: 'Saab via Nexer', when: '2022–2024',
      tech: [['C++', 'the application, and an uplift to a newer C++ version'], ['VxWorks', 'the real-time operating system under it'], ['HAL and OS', 'large parts uplifted'], ['Radar SBC', 'the new single-board computer being verified']] },
    { id: 'drone', name: 'FPV drone', title: 'A flight controller on an ESP32.', lede: 'An FPV quadcopter flown by its own firmware: one ESP32 reads the sensors, runs the control loop and drives the four motors.', who: 'The lab', when: 'Built after hours',
      tech: [['ESP32', 'the flight controller'], ['IMU', 'gyro and accelerometer'], ['Control loop', 'stabilisation, in real time'], ['Four motors', 'speed control'], ['FPV and radio', 'camera, video and control link']] },
    { id: 'radio', name: '5G radio', title: '5G radio hardware.', lede: 'Low-level C/C++ for base-station radios, down at the links between the chips.', work: true, who: 'Ericsson via Afry', when: '2024–2026',
      tech: [['ASIC', 'diagnostics, and test software ported to a new SoC'], ['SERDES', 'link bring-up and verification'], ['PCIe, CPRI, Ethernet', 'interface diagnostics'], ['I2C', 'a new driver for a secondary SoC']] },
    { id: 'car', name: 'Car parking camera', title: 'A parking camera on the car’s CAN bus.', lede: 'A Raspberry Pi 4 on the car’s own network, with a camera at the back.', who: 'The lab', when: 'Built after hours',
      tech: [['CAN bus', 'the network between the car’s control units'], ['V4L2', 'camera capture'], ['Raspberry Pi 4', 'the computer behind the camera'], ['Yocto', 'a Linux image built for the job']] },
    { id: 'speaker', name: 'Bluetooth speaker', title: 'Turn up the bass.', lede: 'A Bluetooth speaker built round an ESP32: the radio, the audio path and the amplifier in one home-made box.', who: 'The lab', when: 'Built after hours',
      tech: [['ESP32', 'Bluetooth and control'], ['Audio', 'from the radio to the amplifier'], ['Amplifier', 'drives the drivers'], ['Bass', 'a woofer with room to move']] },
  ];
  const P = window.PEAK = {
    title: 'Software for hardware that has to work.',
    lede: 'Embedded C/C++, bring-up and verification, from fighter-jet radar to 5G base stations. One engineer, start to finish.',
    promise: 'You work directly with the person who writes the code and debugs the board.',
    devices, device: Object.fromEntries(devices.map((d) => [d.id, d])),
    services: { title: 'Four disciplines. One engineer.', lede: 'Low-level software where timing, hardware and reliability matter more than frameworks.', items: [
      ['Embedded C/C++', 'Real-time applications and drivers for SoCs and single-board computers.', ['Real-time applications', 'HALs and BSP work', 'I2C and peripheral drivers']],
      ['Hardware verification', 'Bring-up, stress testing and fault diagnostics on new silicon and boards.', ['ASIC and SoC test software', 'PCIe, CPRI, Ethernet', 'SERDES link init']],
      ['Embedded Linux & RTOS', 'Builds, boot and platform ports for Linux and real-time systems.', ['Yocto images', 'VxWorks and U-Boot', 'Porting to new SoCs']],
      ['Networks', 'Troubleshooting and procedures for enterprise networks.', ['Layer 2/3 and routing', 'Cisco, Juniper, H3C', 'DHCP, DNS, VoIP, IPTV']]] },
    process: { title: 'From scope to hand-over.', steps: [['Scope', 'We go through the hardware, the constraints and what “done” means.'], ['Build', 'Software written in small, testable steps, on your hardware.'], ['Verify', 'Stress tests and diagnostics until it holds up in production.'], ['Hand over', 'Documented code your team can own and keep running.']] },
    record: { title: 'Assignments that had to work.', lede: 'Through Afry and Nexer, before going independent.', items: [
      ['2024–2026', 'Ericsson via Afry', '5G radio SERDES verification', 'Low-level C/C++ for base-station radio hardware: diagnostics of ASICs, PCIe, CPRI, Ethernet and sensors. Ported ASIC test software to a new SoC; new I2C driver for a secondary SoC.'],
      ['2022–2024', 'Saab via Nexer', 'Fighter-jet radar systems', 'Real-time application for hardware verification of a new radar SBC, on C++ and VxWorks. Uplifted large parts of the HAL, OS and C++ version.'],
      ['2013–2019', 'Ownit', 'Network technician & enterprise support', 'Second line and NOC for enterprise networks. Built the troubleshooting procedures for a new IPTV platform and trained new team members.']] },
    lab: { title: 'Built after hours.', items: [['FPV drone', 'Flight controller on an ESP32.'], ['Car parking camera', 'Raspberry Pi 4 with V4L2, over CAN bus.'], ['Bluetooth speaker', 'Turn up the bass.'], ['Electric skateboard', 'Controller and receiver, 40+ km/h.'], ['Områdeskollen', 'Compare Swedish neighbourhoods on a map.']] },
    contact: { title: 'Got hardware that has to work?', lede: 'Tell me about the project.', email: 'andreas.jansson@peaksolutions.com', shown: 'andreas.jansson@peaksolutions.com', links: [['LinkedIn', 'https://www.linkedin.com/in/andreas-jansson-1b14b6163/'], ['GitHub', 'https://github.com/andreas-jansson']] },
    footer: 'Peak Solutions AB · Org.nr 559575-8383 · Postiljonsvägen 31, 122 47 Enskede, Sweden',
    still: matchMedia('(prefers-reduced-motion: reduce)').matches,
    query: new URLSearchParams(location.search),
    esc: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'),
    mark: (h = 24) => `<svg class="mark" viewBox="0 0 240 210" width="${(h * 8 / 7).toFixed(1)}" height="${h}" fill="currentColor" aria-hidden="true"><path d="${MARK}"/></svg>`,
    // The wordmark, exactly as in index.html (without its second line).
    word: () => `<svg class="word" viewBox="0 0 930 210" fill="currentColor" role="img" aria-label="Peak"><path fill-rule="evenodd" d="M0 0H127.5A67.5 67.5 0 0 1 127.5 135H30V210H0Z M30 30V105H127.5A37.5 37.5 0 0 0 127.5 30Z"/><path d="M250 0H440V30H280V90H425L395 120H280V180H440V210H250Z"/><path d="M565.8 0H604.2L627.24 48H593.96L585 29.33L576.04 48H542.76Z"/><path d="M536.52 61H569.8L498.28 210H465Z"/><path d="M600.2 61H633.48L705 210H671.72Z"/><path d="M730 0H760V98.74L882.25 0H930L800 105L930 210H882.25L760 111.26V210H730Z"/></svg>`,
    fields: () => [['name', 'Name', 'text'], ['email', 'Email', 'email'], ['message', 'What has to work?', '']].map(([n, l, t]) => `<div class="field"><label for="f-${n}">${l}</label>${t ? `<input id="f-${n}" name="${n}" type="${t}" autocomplete="${n}" required>` : `<textarea id="f-${n}" name="${n}" rows="4" required></textarea>`}</div>`).join(''),
    // The form writes an e-mail in the visitor's own mail program, like the site's.
    mail(form) { form.addEventListener('submit', (e) => { e.preventDefault(); const d = new FormData(form); location.href = `mailto:${P.contact.email}?subject=${encodeURIComponent(`Project enquiry from ${d.get('name')}`)}&body=${encodeURIComponent(`${d.get('message')}\n\n${d.get('name')} <${d.get('email')}>`)}`; }); },
    // A row of pictures played like a film on a canvas: strip(canvas, n => address, count) → { show(0…1), play(to, ms) }.
    // Frames load coarse first, so it can be played before all are in.
    strip(canvas, src, count, o = {}) {
      const g = canvas.getContext('2d'), imgs = [], want = []; let at = o.at ?? 0, run = 0, started = false;
      for (const step of [count - 1, 8, 4, 2, 1]) for (let i = 0; i < count; i += step || 1) if (!want.includes(i)) want.push(i);
      const near = (i) => { for (let d = 0; d < count; d++) { if (imgs[i - d]) return imgs[i - d]; if (imgs[i + d]) return imgs[i + d]; } return null; };
      const draw = () => {
        const im = near(Math.round(at * (count - 1))); if (!im) return;
        const w = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)), h = Math.round(canvas.clientHeight * Math.min(2, devicePixelRatio || 1));
        if (!w || !h) return;
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        const k = (o.fit === 'contain' ? Math.min : Math.max)(w / im.width, h / im.height) * (o.zoom || 1), x = (w - im.width * k) * (o.x ?? 0.5), y = (h - im.height * k) * (o.y ?? 0.5);
        g.clearRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(im, x, y, im.width * k, im.height * k);
      };
      const load = () => { if (started) return; started = true; let next = 0; const one = () => { if (next >= want.length) return; const i = want[next++], im = new Image(); im.onload = () => { imgs[i] = im; draw(); one(); }; im.onerror = one; im.src = src(i); }; for (let k = 0; k < 6; k++) one(); };
      new ResizeObserver(draw).observe(canvas);
      return {
        load, draw, opt: o, get at() { return at; }, show(v) { run++; at = Math.max(0, Math.min(1, v)); load(); draw(); },
        play(to, ms = 1800, ease = (t) => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)) {
          load(); const id = ++run, from = at; if (P.still) { at = to; draw(); return Promise.resolve(); }
          return new Promise((done) => { let t0 = 0; const f = (now) => { if (id !== run) return done(); t0 = t0 || now; const t = Math.min(1, (now - t0) / ms); at = from + (to - from) * ease(t); draw(); t < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
        },
      };
    },
  };
  // The tab that leads from one design to the next. ?bare leaves it out, for pictures.
  const ALL = P.all = window.PEAK_ALL || [['01-blackout', 'Blackout'], ['02-flat-lay', 'Flat lay'], ['03-x-ray', 'X-ray'], ['04-swarm', 'Swarm'], ['05-press', 'Press'], ['06-see-through', 'See-through'], ['07-five-colours', 'Five colours'], ['08-ascent', 'Ascent'], ['09-close-up', 'Close-up'], ['10-small-world', 'Small world']];
  addEventListener('DOMContentLoaded', () => {
    const i = ALL.findIndex(([s]) => location.pathname.includes(`/${s}/`));
    if (i < 0 || P.query.has('bare')) return;
    const to = (k) => `../${ALL[(k + 10) % 10][0]}/index.html`, el = document.createElement('nav');
    el.setAttribute('aria-label', 'Designs'); el.dataset.ui = '';
    el.style.cssText = 'position:fixed;z-index:9999;left:50%;bottom:10px;transform:translateX(-50%);display:flex;font:500 12px/1 system-ui,sans-serif;background:rgba(20,20,24,.82);color:#fff;border-radius:99px;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);overflow:hidden';
    el.innerHTML = `<a href="${to(i - 1)}" aria-label="Previous design">‹</a><a href="../index.html">${i + 1} / 10 · ${ALL[i][1]}</a><a href="${to(i + 1)}" aria-label="Next design">›</a>`;
    el.querySelectorAll('a').forEach((a) => { a.style.cssText = 'color:inherit;text-decoration:none;padding:9px 12px'; });
    document.body.appendChild(el);
  });
})();
