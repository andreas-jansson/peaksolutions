/* Peak Solutions — the scroll-driven blueprint sequence: its timeline, its
 * text, and a 2D stand-in for the 3D stage.
 *
 * The sticky .assembly section shows a row of devices (DEVICES), one after the
 * other. Each goes through the same chapter as you scroll:
 *   exploded  →  assembled  →  exploded again  →  its loose parts turn into
 *   the loose parts of the next device
 * and the last one stays assembled. TIMELINE is worked out from the lengths
 * given for each device, and everything else (how tall the section is, when
 * each text shows, where the chapter buttons jump to) follows from it.
 *
 * js/stage3d.js draws the sequence in 3D. If it cannot (no WebGL, or the
 * library did not load), the flat blueprint drawings below stand in: simple
 * outline parts in one SVG (viewBox 1000×700) that fly together and apart.
 *
 * Add ?p=0.5 to the address to freeze the sequence at a given progress (0–1)
 * without scrolling (for screenshots and debugging).
 */
(() => {
  'use strict';

  const CONTACT_EMAIL = 'name@peaksolutions.se'; // TODO: real address

  const NS = 'http://www.w3.org/2000/svg';
  const motionMQ = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = motionMQ.matches;
  motionMQ.addEventListener?.('change', (e) => { reduce = e.matches; });

  /* ---------- math ---------- */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const backOut = (t) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const stagger = (t, i, n, spread) => { const s = n > 1 ? (i / (n - 1)) * spread : 0; return clamp((t - s) / (1 - spread)); };
  const rep = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join('');

  /* ---------- geometry ---------- */
  const crosses = rep(4, (c) => rep(5, (r) => { const x = 395 + c * 70, y = 175 + r * 65; return `M${x - 14} ${y}H${x + 14}M${x} ${y - 14}V${y + 14}`; }));
  const fins = (x1, x2) => rep(15, (k) => `M${x1} ${140 + k * 30}H${x2}`);
  const socPins = rep(11, (k) => { const x = 430 + k * 11, y = 290 + k * 11; return `M${x} 280V271M${x} 410V419M420 ${y}H411M550 ${y}H559`; });
  const pmicPins = rep(5, (k) => { const x = 310 + k * 10; return `M${x} 420V413M${x} 480V487`; });
  const headerPins = rep(12, (k) => `<circle cx="${292 + k * 20}" cy="200" r="4"/>`);
  const fingers = rep(17, (k) => `<rect x="${328 + k * 12}" y="546" width="7" height="20"/>`);
  const MARK = 'translate(308 182) scale(1.6)';

  const SCENES = {
    jet: {
      parts: [
        // fuselage
        '<path d="M175 324 L560 318 L700 318 Q748 322 762 336 L762 364 Q748 378 700 382 L560 382 L175 376 Z"/><path class="t" d="M420 319 V381 M500 318 V382 M210 350 H740"/>',
        // radome
        '<path d="M762 336 Q850 343 905 350 Q850 357 762 364 Z"/>',
        // radar antenna (hidden line, inside the radome)
        '<ellipse class="h" cx="792" cy="350" rx="9" ry="13"/><path class="t" d="M792 337 V363 M783 350 H801"/>',
        // canopy
        '<path d="M598 342 Q648 334 694 350 Q648 366 598 358 Z"/><path class="t" d="M640 337 V363"/>',
        // wing, port
        '<path d="M300 320 L566 318 L334 112 L288 112 Z"/><path class="t" d="M296 250 H332 M292 180 H322"/>',
        // wing, starboard
        '<path d="M300 380 L566 382 L334 588 L288 588 Z"/><path class="t" d="M296 450 H332 M292 520 H322"/>',
        // canards
        '<path d="M622 319 L684 319 L634 262 L610 262 Z"/>',
        '<path d="M622 381 L684 381 L634 438 L610 438 Z"/>',
        // fin (seen from above)
        '<path d="M190 346 L330 343 L338 350 L330 357 L190 354 Z"/>',
        // nozzle
        '<path d="M128 332 L175 324 L175 376 L128 368 Z"/><path class="t" d="M141 330 V370 M154 328 V372"/>',
        // intakes
        '<path d="M520 318 L606 318 L606 304 L540 302 Z"/>',
        '<path d="M520 382 L606 382 L606 396 L540 398 Z"/>',
      ],
      annot:
        '<path class="lead" d="M792 350 L830 262 H940"/><circle class="dot" cx="792" cy="350" r="3"/><text x="836" y="253">RADAR SBC</text>' +
        '<path class="lead" d="M440 230 L470 160 H640"/><circle class="dot" cx="440" cy="230" r="3"/><text x="476" y="151">HAL · OS · C++ UPLIFT</text>' +
        '<path class="lead" d="M646 352 L690 470 H860"/><circle class="dot" cx="646" cy="352" r="3"/><text x="696" y="461">VXWORKS · REAL-TIME</text>' +
        '<path class="dim" d="M128 650 H905 M128 642 V658 M905 642 V658"/><text x="516" y="636" text-anchor="middle">FIGHTER-JET RADAR</text>',
    },
    radio: {
      parts: [
        // enclosure
        '<rect x="330" y="110" width="340" height="480" rx="12"/><rect class="t" x="342" y="122" width="316" height="456" rx="8"/>',
        // antenna array
        `<rect x="360" y="140" width="280" height="330" rx="6"/><path class="t" d="${crosses}"/>`,
        // heat-sink fins
        `<path d="${fins(298, 330)}"/>`,
        `<path d="${fins(670, 702)}"/>`,
        // mounting bracket and mast clamp
        '<rect x="450" y="72" width="100" height="38"/><path class="t" d="M470 72 V110 M530 72 V110"/>',
        '<circle cx="500" cy="50" r="18"/><path class="t" d="M482 50 H518"/>',
        // connectors
        '<circle cx="390" cy="530" r="16"/><circle class="t" cx="390" cy="530" r="7"/>',
        '<circle cx="440" cy="530" r="16"/><circle class="t" cx="440" cy="530" r="7"/>',
        '<rect x="500" y="518" width="50" height="24" rx="3"/><path class="t" d="M508 530 H542"/>',
        '<rect x="566" y="518" width="50" height="24" rx="3"/><path class="t" d="M574 530 H608"/>',
        // ASIC (hidden line, behind the array)
        '<rect class="h" x="455" y="270" width="90" height="90"/><path class="h" d="M470 262 V270 M485 262 V270 M500 262 V270 M515 262 V270 M530 262 V270 M470 360 V368 M485 360 V368 M500 360 V368 M515 360 V368 M530 360 V368"/>',
        // label plate
        '<rect class="t" x="360" y="484" width="280" height="14" rx="2"/>',
      ],
      annot:
        '<path class="lead" d="M590 530 L640 620 H800"/><circle class="dot" cx="590" cy="530" r="3"/><text x="646" y="611">CPRI · ETHERNET</text>' +
        '<path class="lead" d="M500 315 L730 250 H900"/><circle class="dot" cx="500" cy="315" r="3"/><text x="736" y="241">ASIC · SERDES · PCIe</text>' +
        '<path class="lead" d="M380 210 L250 160 H100"/><circle class="dot" cx="380" cy="210" r="3"/><text x="100" y="151">ANTENNA ARRAY</text>' +
        '<path class="dim" d="M790 110 V590 M782 110 H798 M782 590 H798"/><text x="806" y="420">5G RADIO</text>',
    },
    drone: {
      parts: [
        // frame: four arms in an X and the centre plate
        '<path d="M452 312 L352 212 M548 312 L648 212 M452 388 L352 488 M548 388 L648 488"/><rect x="440" y="300" width="120" height="100" rx="12"/>',
        // motors and propeller discs
        '<circle cx="352" cy="212" r="24"/><circle class="t" cx="352" cy="212" r="92"/>',
        '<circle cx="648" cy="212" r="24"/><circle class="t" cx="648" cy="212" r="92"/>',
        '<circle cx="352" cy="488" r="24"/><circle class="t" cx="352" cy="488" r="92"/>',
        '<circle cx="648" cy="488" r="24"/><circle class="t" cx="648" cy="488" r="92"/>',
        // battery on top
        '<rect x="456" y="320" width="88" height="60" rx="5"/><path class="t" d="M470 320 V380 M530 320 V380"/>',
        // camera at the front
        '<rect x="560" y="330" width="32" height="40" rx="4"/><circle class="t" cx="596" cy="350" r="10"/>',
        // antennas at the rear
        '<path d="M440 332 L392 306 M440 368 L392 394"/><circle class="s" cx="392" cy="306" r="4"/><circle class="s" cx="392" cy="394" r="4"/>',
        // flight controller (hidden line, under the battery)
        '<rect class="h" x="468" y="326" width="64" height="48"/><path class="h" d="M468 350 H532 M500 326 V374"/>',
      ],
      annot:
        '<path class="lead" d="M500 350 L560 110 H760"/><circle class="dot" cx="500" cy="350" r="3"/><text x="566" y="101">ESP32 FLIGHT CONTROLLER</text>' +
        '<path class="lead" d="M648 488 L760 600 H900"/><circle class="dot" cx="648" cy="488" r="3"/><text x="766" y="591">MOTORS × 4</text>' +
        '<path class="lead" d="M596 350 L800 330 H930"/><circle class="dot" cx="596" cy="350" r="3"/><text x="806" y="321">FPV CAMERA</text>' +
        '<path class="dim" d="M260 640 H740 M260 632 V648 M740 632 V648"/><text x="500" y="626" text-anchor="middle">FPV DRONE</text>',
    },
    car: {
      parts: [
        // body, seen from above (front to the right)
        '<rect x="180" y="230" width="640" height="240" rx="70"/><rect class="t" x="330" y="254" width="320" height="192" rx="40"/>',
        // wheels
        '<rect x="262" y="204" width="84" height="28" rx="6"/>',
        '<rect x="654" y="204" width="84" height="28" rx="6"/>',
        '<rect x="262" y="468" width="84" height="28" rx="6"/>',
        '<rect x="654" y="468" width="84" height="28" rx="6"/>',
        // the bus: backbone and stubs
        '<path d="M236 350 H764 M300 350 V302 M420 350 V398 M540 350 V302 M660 350 V398 M740 350 V302"/><path class="t" d="M228 342 V358 M772 342 V358"/>',
        // control units on the stubs
        '<rect x="276" y="270" width="48" height="32" rx="3"/>',
        '<rect x="396" y="398" width="48" height="32" rx="3"/>',
        '<rect x="516" y="270" width="48" height="32" rx="3"/>',
        '<rect x="636" y="398" width="48" height="32" rx="3"/>',
        '<rect x="716" y="270" width="48" height="32" rx="3"/>',
        // reverse camera at the back, and what it sees
        '<rect x="166" y="338" width="16" height="24" rx="2"/><path class="t" d="M166 350 L104 296 M166 350 L104 404"/>',
        // screen in the dash
        '<rect x="676" y="326" width="10" height="48"/>',
      ],
      annot:
        '<path class="lead" d="M600 350 L660 130 H800"/><circle class="dot" cx="600" cy="350" r="3"/><text x="666" y="121">CAN BUS</text>' +
        '<path class="lead" d="M300 286 L340 160 H570"/><circle class="dot" cx="300" cy="286" r="3"/><text x="346" y="151">RASPBERRY PI 4 · YOCTO</text>' +
        '<path class="lead" d="M174 350 L230 560 H420"/><circle class="dot" cx="174" cy="350" r="3"/><text x="236" y="551">REVERSE CAMERA · V4L2</text>' +
        '<path class="dim" d="M180 620 H820 M180 612 V628 M820 612 V628"/><text x="500" y="606" text-anchor="middle">CAN BUS + PARKING CAMERA</text>',
    },
    speaker: {
      parts: [
        // cabinet, seen from the front
        '<rect x="250" y="210" width="500" height="280" rx="36"/><rect class="t" x="266" y="226" width="468" height="248" rx="26"/>',
        // woofer
        '<circle cx="500" cy="350" r="98"/><circle class="t" cx="500" cy="350" r="66"/><circle class="t" cx="500" cy="350" r="24"/>',
        // the two smaller drivers
        '<circle cx="334" cy="350" r="52"/><circle class="t" cx="334" cy="350" r="28"/>',
        '<circle cx="666" cy="350" r="52"/><circle class="t" cx="666" cy="350" r="28"/>',
        // handle
        '<path d="M410 210 V176 H590 V210"/>',
        // knob and buttons on top
        '<rect x="640" y="192" width="40" height="18" rx="4"/><path class="t" d="M300 204 H330 M344 204 H374"/>',
        // feet
        '<rect x="300" y="490" width="56" height="14" rx="4"/>',
        '<rect x="644" y="490" width="56" height="14" rx="4"/>',
        // board inside (hidden line)
        '<rect class="h" x="420" y="236" width="160" height="34"/>',
      ],
      annot:
        '<path class="lead" d="M500 252 L560 120 H740"/><circle class="dot" cx="500" cy="252" r="3"/><text x="566" y="111">ESP32 · BLUETOOTH</text>' +
        '<path class="lead" d="M500 350 L820 420 H940"/><circle class="dot" cx="500" cy="350" r="3"/><text x="826" y="411">WOOFER</text>' +
        '<path class="lead" d="M660 200 L800 180 H930"/><circle class="dot" cx="660" cy="200" r="3"/><text x="806" y="171">VOLUME</text>' +
        '<path class="dim" d="M250 560 H750 M250 552 V568 M750 552 V568"/><text x="500" y="546" text-anchor="middle">BLUETOOTH SPEAKER</text>',
    },
    board: {
      parts: [
        // PCB with mounting holes
        '<rect x="240" y="160" width="520" height="380" rx="16"/><circle class="t" cx="264" cy="184" r="7"/><circle class="t" cx="736" cy="184" r="7"/><circle class="t" cx="264" cy="516" r="7"/><circle class="t" cx="736" cy="516" r="7"/>',
        // SoC
        `<rect x="420" y="280" width="130" height="130" rx="4"/><rect class="t" x="442" y="302" width="86" height="86"/><path class="t" d="${socPins}"/>`,
        // RAM
        '<rect x="590" y="280" width="70" height="50" rx="2"/><path class="t" d="M600 305 H650"/>',
        '<rect x="590" y="360" width="70" height="50" rx="2"/><path class="t" d="M600 385 H650"/>',
        // PCIe edge connector
        `<rect x="320" y="540" width="220" height="30"/><g class="t">${fingers}</g>`,
        // Ethernet jack, USB
        '<rect x="680" y="190" width="100" height="70" rx="3"/><path class="t" d="M700 210 H760 V240 H700 Z"/>',
        '<rect x="690" y="290" width="80" height="40" rx="3"/><path class="t" d="M702 310 H758"/>',
        // GPIO header
        `<rect x="280" y="186" width="240" height="28" rx="3"/><g class="t">${headerPins}</g>`,
        // crystal
        '<rect x="372" y="330" width="32" height="16" rx="8"/>',
        // traces
        '<path class="t" d="M550 305 H590 M550 325 H575 V300 H590 M550 385 H590 M550 365 H575 V390 H590 M404 338 H420 M485 280 V214 M505 280 V214 M465 410 V470 H360 M550 350 H690 M600 410 V450"/>',
        // PMIC
        `<rect x="300" y="420" width="60" height="60" rx="3"/><path class="t" d="${pmicPins}"/>`,
        // SD slot
        '<rect x="600" y="450" width="96" height="62" rx="4"/><path class="t" d="M612 466 H684"/>',
      ],
      annot:
        '<path class="lead" d="M485 345 L460 110 H300"/><circle class="dot" cx="485" cy="345" r="3"/><text x="300" y="101">SoC · BSP · HAL</text>' +
        '<path class="lead" d="M292 200 L200 140 H60"/><circle class="dot" cx="292" cy="200" r="3"/><text x="60" y="131">I2C · GPIO</text>' +
        '<path class="lead" d="M430 566 L460 626 H560"/><circle class="dot" cx="430" cy="566" r="3"/><text x="466" y="617">PCIe</text>' +
        '<path class="lead" d="M780 225 L850 160 H975"/><circle class="dot" cx="780" cy="225" r="3"/><text x="856" y="151">ETHERNET</text>' +
        '<path class="lead" d="M648 481 L810 560 H975"/><circle class="dot" cx="648" cy="481" r="3"/><text x="816" y="551">YOCTO · U-BOOT</text>' +
        '<path class="dim" d="M240 670 H760 M240 662 V678 M760 662 V678"/><text x="500" y="656" text-anchor="middle">YOUR BOARD</text>',
    },
    mark: {
      parts: [
        `<g transform="${MARK}"><path class="s" d="M100.8 0H139.2L162.24 48H128.96L120 29.33L111.04 48H77.76Z"/></g>`,
        `<g transform="${MARK}"><path class="s" d="M71.52 61H104.8L33.28 210H0Z"/></g>`,
        `<g transform="${MARK}"><path class="s" d="M135.2 61H168.48L240 210H206.72Z"/></g>`,
      ],
      annot:
        '<path class="con" d="M500 118 L308 518 H692 Z"/><path class="con" d="M240 258.8 H760 M240 279.6 H760"/>' +
        '<text x="772" y="273">SNOWLINE · 13u</text>' +
        '<path class="lead" d="M380 410 L260 540 H110"/><circle class="dot" cx="380" cy="410" r="3"/><text x="110" y="531">STROKE · 30u</text>' +
        '<path class="dim" d="M308 600 H692 M308 592 V608 M692 592 V608"/><text x="500" y="586" text-anchor="middle">240u — THE A MARK</text>',
    },
  };

  /* ---------- the devices and the timeline ---------- */
  // The devices, in order. `name` is what the corner label calls one, `label`
  // its chapter button. The lengths are in screens of scroll: `build` (from
  // exploded to assembled), `hold` (assembled), `burst` (it comes apart again)
  // and `morph` (its loose parts turn into the next device's). The last device
  // stays assembled. A device whose model is not on the page (its
  // js/models/<id>.js is not loaded) is left out and the others close up. The
  // text that goes with each device is in index.html (data-cap="<id>").
  const ALL_DEVICES = [
    { id: 'jet',     name: 'FIGHTER JET',       label: 'Radar',  build: 2.6, hold: 0.7, burst: 0.5, morph: 0.7 },
    { id: 'drone',   name: 'FPV DRONE',         label: 'Drone',  build: 1.5, hold: 0.7, burst: 0.5, morph: 0.7 },
    { id: 'radio',   name: '5G RADIO',          label: 'Radio',  build: 2.8, hold: 0.7, burst: 0.5, morph: 0.7 },
    { id: 'car',     name: 'CAN BUS · CAMERA',  label: 'Car',    build: 1.7, hold: 0.7, burst: 0.5, morph: 0.7 },
    { id: 'speaker', name: 'BLUETOOTH SPEAKER', label: 'Audio',  build: 1.5, hold: 0.7, burst: 0.5, morph: 0.7 },
    { id: 'mark',    name: 'PEAK',              label: 'Peak',   build: 0.9, hold: 1.3 },
  ];
  const MODELS = window.PS_MODELS;
  const DEVICES = ALL_DEVICES.filter((d) => (MODELS ? MODELS[d.id] : SCENES[d.id]));
  const LEAD_IN = 0.15;         // screens of scroll before the first build starts

  // The timeline, as fractions of the section's scroll: for each device a
  // build, a hold, a burst and a morph into the next. `s`, `a` and `b` are
  // device numbers, counting from 1.
  const TIMELINE = [];
  let screens = 0;
  const stretch = (seg, len) => { TIMELINE.push({ ...seg, from: screens, to: screens + len }); screens += len; };
  stretch({ k: 'scatter', s: 1 }, LEAD_IN);
  DEVICES.forEach((d, i) => {
    const n = i + 1;
    stretch({ k: 'assemble', s: n }, d.build);
    stretch({ k: 'hold', s: n }, d.hold);
    if (n === DEVICES.length) return;
    stretch({ k: 'explode', s: n }, d.burst);
    stretch({ k: 'morph', a: n, b: n + 1 }, d.morph);
  });
  TIMELINE.forEach((seg) => { seg.from /= screens; seg.to /= screens; });
  TIMELINE[TIMELINE.length - 1].to = 1.01;                                 // the last device holds to the very end
  const segmentAt = (p) => TIMELINE.find((seg) => p < seg.to) || TIMELINE[TIMELINE.length - 1];
  // A device's stretch of a given kind (for 'morph': the one that turns into it).
  const segmentOf = (k, n) => TIMELINE.find((seg) => seg.k === k && (k === 'morph' ? seg.b === n : seg.s === n));

  // Shared with js/stage3d.js, which renders the same sequence in 3D (and with
  // the pages in designs/, which load this file for the timeline alone).
  window.PSShared = { clamp, lerp, easeInOut, smooth, stagger, TIMELINE, DEVICES, screens, segmentAt, segmentOf };

  /* ---------- build the stage ---------- */
  const svg = document.getElementById('stage');
  const asm = document.querySelector('.assembly');
  if (!svg || !asm || !DEVICES.length) return;
  asm.style.height = `${((screens + 1) * 100).toFixed(0)}vh`;             // the section is as tall as the timeline is long
  Object.assign(window.PSShared, { asm, screens, segmentAt, segmentOf });  // (for js/lab.js, the design trials)
  // The 2D blueprint below stays hidden while js/stage3d.js loads, so it does
  // not flash up before the 3D one. stage3d.js lifts this when it takes over
  // or gives up; the timer covers a CDN that never answers.
  document.documentElement.classList.add('wait-3d');
  setTimeout(() => document.documentElement.classList.remove('wait-3d'), 4000);

  // The flat drawings, by device number. Each part also gets a place to lie
  // when the device is scattered (the same every time, kept on screen).
  const scenes = {};
  DEVICES.forEach((d, n) => {
    const def = SCENES[d.id];
    if (!def) return;
    const parts = def.parts.map((html, i) => {
      const el = document.createElementNS(NS, 'g');
      el.setAttribute('class', 'part');
      el.innerHTML = html;
      svg.appendChild(el);
      const b = el.getBBox();
      const c = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      const ang = i * 2.39996 + 0.7, far = 230 + (i % 3) * 90;
      return {
        el, c, s: Math.max(24, (b.width + b.height) / 2), shown: true,
        dx: clamp(c.x + Math.cos(ang) * far * 1.25, 330, 940) - c.x, dy: clamp(c.y + Math.sin(ang) * far * 0.85, 60, 650) - c.y,
        rot: (i % 2 ? 1 : -1) * (30 + ((i * 41) % 80)), sc: 0.85 + ((i * 7) % 5) * 0.07, depth: 0.4 + (i % 4) * 0.25,
      };
    });
    const an = document.createElementNS(NS, 'g');
    an.setAttribute('class', 'annot');
    an.innerHTML = def.annot;
    svg.appendChild(an);
    const strokes = [...an.querySelectorAll('.lead, .dim')].map((path) => {
      const L = path.getTotalLength();
      path.style.strokeDasharray = `${L}`;
      path.style.strokeDashoffset = `${L}`;
      return { p: path, L };
    });
    const fades = [...an.querySelectorAll('text, .con, .dot')];
    scenes[n + 1] = { parts, an, strokes, fades };
  });

  /* ---------- drawing ---------- */
  function place(p, dx, dy, rot, sc, op) {
    if (op <= 0.002) {
      if (p.shown) { p.el.style.display = 'none'; p.shown = false; }
      return;
    }
    if (!p.shown) { p.el.style.display = ''; p.shown = true; }
    const { x, y } = p.c;
    p.el.setAttribute('transform', `translate(${(x + dx).toFixed(2)} ${(y + dy).toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${sc.toFixed(4)}) translate(${-x} ${-y})`);
    p.el.setAttribute('opacity', op.toFixed(3));
  }

  function annotate(s, draw, op) {
    const o = op * smooth(0, 0.08, draw);
    s.an.style.display = o <= 0.002 ? 'none' : '';
    s.an.setAttribute('opacity', o.toFixed(3));
    s.strokes.forEach(({ p, L }, i) => {
      const d = clamp(draw * 1.5 - i * 0.12);
      p.style.strokeDashoffset = `${(L * (1 - d)).toFixed(1)}`;
    });
    const f = clamp(draw * 2 - 0.4);
    s.fades.forEach((el) => el.setAttribute('opacity', f.toFixed(3)));
  }

  const hideScene = (s) => { s.parts.forEach((p) => place(p, 0, 0, 0, 1, 0)); annotate(s, 0, 0); };

  let mx = 0, my = 0, tmx = 0, tmy = 0;

  // The flat stand-in follows the same timeline, more simply. The first device
  // assembles from a scatter. After that, over the three stretches between two
  // holds (burst, morph, build), every part of one device flies to a part of
  // the next, turning and rescaling, and cross-fades into it on the way.
  function render(p, now) {
    const seg = segmentAt(p);
    const t = clamp((p - seg.from) / (seg.to - seg.from));
    const live = new Set();

    if (seg.k === 'scatter' || (seg.k === 'assemble' && seg.s === 1)) {
      const s = scenes[1];
      if (s) {
        live.add(s);
        const tt = seg.k === 'scatter' ? 0 : t;
        s.parts.forEach((part, i) => {
          if (reduce) { place(part, 0, 0, 0, 1, 1); return; }
          const u = stagger(tt, i, s.parts.length, 0.5);
          const e = backOut(u);
          const loose = 1 - u;
          const fx = (Math.sin(now / 1500 + i) * 7 + mx * part.depth * 30) * loose;
          const fy = (Math.cos(now / 1800 + i * 1.3) * 7 + my * part.depth * 22) * loose;
          place(part, lerp(part.dx, 0, e) + fx, lerp(part.dy, 0, e) + fy, lerp(part.rot, 0, e), lerp(part.sc, 1, e), 1);
        });
        annotate(s, reduce ? 1 : 0, reduce ? 1 : 0);
      }
    } else if (seg.k === 'hold') {
      const s = scenes[seg.s];
      if (s) {
        live.add(s);
        s.parts.forEach((part) => place(part, 0, 0, 0, 1, 1));
        annotate(s, reduce ? 1 : clamp(t / 0.55), 1);
      }
    } else {
      const a = seg.k === 'explode' ? seg.s : seg.k === 'morph' ? seg.a : seg.s - 1, b = a + 1;
      const A = scenes[a], B = scenes[b];
      const from = segmentOf('explode', a).from, to = segmentOf('assemble', b).to;
      const tt = clamp((p - from) / (to - from));
      const nA = A ? A.parts.length : 0, nB = B ? B.parts.length : 0;
      const SPREAD = 0.35;
      if (A) {
        live.add(A);
        annotate(A, 1, 1 - clamp(tt * 5));
        A.parts.forEach((pa, i) => {
          if (reduce || !B) { place(pa, 0, 0, 0, 1, 1 - smooth(0.4, 0.6, tt)); return; }
          const pb = B.parts[i % nB];
          const u = stagger(tt, i % nB, nB, SPREAD);
          const e = easeInOut(u);
          const ex = pa.c.x - 500, ey = pa.c.y - 350, el = Math.hypot(ex, ey) || 1;
          const boom = Math.sin(Math.PI * u) * 110;
          const sign = i % 2 ? 1 : -1;
          place(pa,
            (pb.c.x - pa.c.x) * e + (ex / el) * boom,
            (pb.c.y - pa.c.y) * e + (ey / el) * boom,
            sign * 180 * e,
            lerp(1, clamp(pb.s / pa.s, 0.25, 4), e),
            1 - smooth(0.42, 0.62, u));
        });
      }
      if (B) {
        live.add(B);
        annotate(B, 0, 0);
        B.parts.forEach((pb, j) => {
          if (reduce || !A) { place(pb, 0, 0, 0, 1, smooth(0.4, 0.6, tt)); return; }
          const ia = j % nA;
          const pa = A.parts[ia];
          const u = stagger(tt, j, nB, SPREAD);
          const e = easeInOut(u);
          const ex = pa.c.x - 500, ey = pa.c.y - 350, el = Math.hypot(ex, ey) || 1;
          const boom = Math.sin(Math.PI * u) * 110;
          const sign = ia % 2 ? 1 : -1;
          place(pb,
            (pa.c.x - pb.c.x) * (1 - e) + (ex / el) * boom,
            (pa.c.y - pb.c.y) * (1 - e) + (ey / el) * boom,
            sign * 180 * (e - 1),
            lerp(clamp(pa.s / pb.s, 0.25, 4), 1, e),
            smooth(0.42, 0.62, u));
        });
      }
    }

    for (const s of Object.values(scenes)) if (!live.has(s)) hideScene(s);
  }

  /* ---------- text, corner label, chapters, parallax ---------- */
  // The opening text, and one block for each device (data-cap="<id>"). A block
  // may hold rows that come on one by one as its device is built: data-at is
  // how far the build has to have got, 0 to 1.
  const caps = [...document.querySelectorAll('[data-cap]')].map((el) => ({
    el, id: el.dataset.cap, n: DEVICES.findIndex((d) => d.id === el.dataset.cap) + 1,
    rows: [...el.querySelectorAll('[data-at]')].map((row) => ({ row, at: parseFloat(row.dataset.at) || 0, on: null })),
  }));
  const hudN = document.getElementById('hud-n');
  const hudOf = document.getElementById('hud-of');
  const hudName = document.getElementById('hud-name');
  const hudState = document.getElementById('hud-state');
  const hudPct = document.getElementById('hud-pct');
  const layers = [...document.querySelectorAll('.layer')].map((el) => ({ el, d: parseFloat(el.dataset.depth) || 0 }));
  const grid = document.querySelector('.grid-bg');
  const two = (n) => String(n).padStart(2, '0');
  if (hudOf) hudOf.textContent = two(DEVICES.length);

  // A device's text comes in as its loose parts form (the first device: once
  // the opening text has gone), stays while it is built and shown, and goes as
  // it comes apart.
  function captions(p) {
    const card = (window.PS3D && window.PS3D.card) || 0;                   // the 3D stage's own read-out, when it is using the column
    const first = segmentOf('assemble', 1), lead = first.to - first.from;
    caps.forEach((c) => {
      let v = 0, built = 0;
      if (c.id === 'hero') {
        v = 1 - smooth(first.from / 2, first.from + 0.135 * lead, p);
      } else if (c.n) {
        const build = segmentOf('assemble', c.n), burst = segmentOf('explode', c.n), morph = segmentOf('morph', c.n);
        v = morph ? smooth(lerp(morph.from, morph.to, 0.55), morph.to, p) : smooth(first.from + 0.15 * lead, first.from + 0.24 * lead, p);
        if (burst) v *= 1 - smooth(lerp(burst.from, burst.to, 0.05), lerp(burst.from, burst.to, 0.5), p);
        if (c.id === 'radio') v *= 1 - card;
        built = clamp((p - build.from) / (build.to - build.from));
      }
      if (window.PSCaption) v = window.PSCaption(c.id, v, p);              // a design trial may want it otherwise (js/lab.js)
      c.el.style.opacity = v.toFixed(3);
      c.el.style.transform = reduce ? 'none' : `translateY(${((1 - v) * 28).toFixed(1)}px)`;
      c.el.style.visibility = v > 0.02 ? 'visible' : 'hidden';
      c.el.toggleAttribute('inert', v < 0.5);
      c.rows.forEach((r) => {
        const on = reduce || built >= r.at;
        if (on !== r.on) { r.on = on; r.row.classList.toggle('on', on); }
      });
    });
  }

  // Which device the corner label and the chapter buttons show: 0 before the
  // first build; in a morph, the new one once it is half-way.
  function current(p) {
    const seg = segmentAt(p);
    if (seg.k === 'scatter') return 0;
    if (seg.k === 'morph') return (p - seg.from) / (seg.to - seg.from) < 0.5 ? seg.a : seg.b;
    return seg.s;
  }

  // Chapter buttons: the start, and each device's hold.
  const chapters = document.querySelector('.chapters');
  const CHAPTER_AT = [0, ...DEVICES.map((d, i) => { const hold = segmentOf('hold', i + 1); return (hold.from + Math.min(hold.to, 1)) / 2; })];
  if (chapters) {
    chapters.innerHTML = ['Start', ...DEVICES.map((d) => d.label)].map((label, i) => `<button type="button" data-go="${i}"><span>${label}</span></button>`).join('');
  }
  const chapterBtns = [...document.querySelectorAll('.chapters button')];
  window.PSShared.CHAPTER_AT = CHAPTER_AT;

  const STATE = { assemble: 'ASSEMBLING', hold: 'ASSEMBLED', explode: 'EXPLODED', morph: 'EXPLODED' };   // what the corner label says a device is doing
  function hud(p) {
    const n = current(p);
    hudN.textContent = two(n);
    hudName.textContent = n === 0 ? 'EXPLODED VIEW' : DEVICES[n - 1].name;
    if (hudState) hudState.textContent = n === 0 || reduce ? '' : ` · ${STATE[segmentAt(p).k]}`;   // (with reduced motion every device is simply shown assembled)
    hudPct.textContent = String(Math.round(p * 100)).padStart(3, '0');
    chapterBtns.forEach((btn, i) => btn.classList.toggle('on', i === n));
  }

  function parallax(p) {
    const H = innerHeight;
    layers.forEach(({ el, d }) => {
      const x = reduce ? 0 : -mx * d * 40;
      const y = reduce ? 0 : -p * d * H * 2.2;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });
    if (grid) grid.style.transform = reduce ? 'none' : `translate3d(0, ${(-p * 160).toFixed(1)}px, 0)`;
  }

  const progress = () => {
    const r = asm.getBoundingClientRect();
    const total = asm.offsetHeight - innerHeight;
    return total > 0 ? clamp(-r.top / total) : 0;
  };

  chapterBtns.forEach((btn) => btn.addEventListener('click', () => {
    if (window.PSJump && window.PSJump(+btn.dataset.go)) return;           // a design trial that maps the scroll differently
    const total = asm.offsetHeight - innerHeight;
    window.scrollTo({ top: asm.offsetTop + CHAPTER_AT[+btn.dataset.go] * total, behavior: reduce ? 'auto' : 'smooth' });
  }));

  addEventListener('pointermove', (e) => {
    tmx = (e.clientX / innerWidth) * 2 - 1;
    tmy = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  const forced = (() => { const q = new URLSearchParams(location.search).get('p'); return q === null ? null : clamp(parseFloat(q) || 0); })();

  const nav = document.getElementById('nav');
  function frame(now) {
    if (reduce) { mx = my = 0; } else { mx += (tmx - mx) * 0.06; my += (tmy - my) * 0.06; }
    nav.classList.toggle('scrolled', scrollY > 8);
    const r = asm.getBoundingClientRect();
    if (r.bottom > 0) {
      // Normally the sequence simply follows the scroll. A design trial (js/lab.js) may drive it instead.
      const p = forced !== null ? forced : (window.PSDrive ? window.PSDrive(progress(), now) : progress());
      const s3 = window.PS3D;
      if (s3 && s3.ready) s3.render(p, reduce ? 0 : now, mx, my, reduce);
      else render(p, reduce ? 0 : now);
      captions(p);
      hud(p);
      parallax(p);
      if (window.PSFrame) window.PSFrame(p, now);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- below the fold ---------- */
  // Service icons draw themselves in when scrolled into view.
  const drawn = (svgEl) => svgEl.querySelectorAll('path, rect, circle').forEach((el) => { el.style.strokeDashoffset = '0'; });
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { drawn(en.target); io.unobserve(en.target); }
  }), { threshold: 0.4 });
  document.querySelectorAll('.draw').forEach((svgEl) => {
    if (reduce) return;
    svgEl.querySelectorAll('path, rect, circle').forEach((el) => {
      const L = el.getTotalLength();
      el.style.strokeDasharray = `${L}`;
      el.style.strokeDashoffset = `${L}`;
    });
    io.observe(svgEl);
  });

  const form = document.getElementById('contact-form');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const subject = encodeURIComponent(`Project enquiry from ${d.get('name')}`);
    const body = encodeURIComponent(`${d.get('message')}\n\n${d.get('name')} <${d.get('email')}>`);
    location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  });

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
