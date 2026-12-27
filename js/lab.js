/* Peak Solutions — design trials.
 *
 * Twenty numbered options for the look and the motion of the page, to try
 * before deciding (mockups/index.html shows them all). An option is switched
 * on from the address: index.html?try=1,6,15. Adding ?lab shows a panel of
 * switches. With neither in the address this script does nothing at all.
 *
 * The looks are in css/lab.css; this file does what needs script: the panel,
 * the chapter bar in the nav (6), the spec sheet (9), the edge ruler (11),
 * the ways of needing less scrolling (15 to 19) and the reveals (20). The 3D
 * options (4, 12, 13, 14) are in js/stage3d.js, which reads window.PS_TRY.
 *
 * js/main.js calls three hooks, if they exist:
 *   PSDrive(scrolled, now)   where the sequence should be, given how far the section is scrolled
 *   PSCaption(id, v, p)      how visible a block of text should be
 *   PSFrame(p, now)          once a frame, after everything is drawn
 * and PSJump(i) when a chapter button is pressed.
 */
(() => {
  'use strict';
  const TRY = window.PS_TRY || new Set();
  const QUERY = new URLSearchParams(location.search);
  const S = window.PSShared;
  if ((!TRY.size && !QUERY.has('lab')) || !S || !S.asm) return;
  const on = (n) => TRY.has(n);
  const { clamp, lerp, smooth, easeInOut, DEVICES, asm } = S;
  const root = document.documentElement;
  const stage = document.querySelector('.stage-wrap');
  const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const two = (n) => String(n).padStart(2, '0');
  // Which device a moment of the timeline belongs to (0: before the first build).
  const deviceAt = (p) => {
    const seg = S.segmentAt(p);
    if (seg.k === 'scatter') return 0;
    if (seg.k === 'morph') return (p - seg.from) / (seg.to - seg.from) < 0.5 ? seg.a : seg.b;
    return seg.s;
  };

  /* ---------- the panel of switches ---------- */
  const OPTIONS = [
    ['Type and colour', [[1, 'Apple-scale headlines'], [2, 'A sharper text face'], [3, 'Graphite and aluminium neutrals'], [4, 'One dark act'], [5, 'One cold accent']]],
    ['Layout and components', [[6, 'Glass nav, chapter bar'], [7, 'Chamfered corners'], [8, 'Tile grid'], [9, 'Spec sheet'], [10, 'Quieter backdrop'], [11, 'Edge ruler']]],
    ['The 3D look', [[12, 'Machined-metal shading'], [13, 'Light sweep'], [14, 'Hover to inspect']]],
    ['Motion, less scrolling', [[15, 'Chapter stops'], [16, 'Magnetic rest states'], [17, 'The opening plays itself'], [18, 'Film mode'], [19, 'Idle auto-advance'], [20, 'Reveals below the fold']]],
  ];
  if (QUERY.has('lab') && !on(99)) {
    const panel = make(`<aside class="lab-panel${QUERY.has('open') ? '' : ' shut'}" aria-label="Design trials"><header><span>DESIGN TRIALS ${TRY.size ? `· ${[...TRY].join(', ')}` : ''} ▾</span><a href="mockups/index.html">ALL 20</a></header>${
      OPTIONS.map(([group, list]) => `<h4>${group.toUpperCase()}</h4>${
        list.map(([n, label]) => `<label><input type="checkbox" value="${n}"${on(n) ? ' checked' : ''}><b>${n}</b><span>${label}</span></label>`).join('')
      }`).join('')
    }<footer><button type="button" data-do="none">None</button><button type="button" class="go" data-do="go">Show</button></footer></aside>`);
    document.body.appendChild(panel);
    const apply = (list) => { location.href = `${location.pathname}?lab${list.length ? `&try=${list.join(',')}` : ''}`; };
    panel.querySelector('header span').addEventListener('click', () => panel.classList.toggle('shut'));
    panel.querySelector('[data-do="none"]').addEventListener('click', () => apply([]));
    panel.querySelector('[data-do="go"]').addEventListener('click', () => apply([...panel.querySelectorAll('input:checked')].map((i) => i.value)));
  }

  /* ---------- 6. the nav becomes a chapter bar during the sequence ---------- */
  const navInner = document.querySelector('.nav-inner');
  let navChapter = null, navProgress = null;
  if (on(6) && navInner) {
    navChapter = make('<div class="nav-chapter" aria-hidden="true"><em></em><span></span></div>');
    navProgress = make('<i class="nav-progress" aria-hidden="true"></i>');
    navInner.append(navChapter);
    navInner.parentElement.append(navProgress);                            // along the whole lower edge of the nav
  }

  /* ---------- 9. a spec sheet, from what the page already says ---------- */
  if (on(9)) {
    const rows = [
      ['LANGUAGES', 'C · C++', 'Real-time applications, drivers, test software'],
      ['OPERATING SYSTEMS', 'VxWorks · Embedded Linux (Yocto) · U-Boot', 'Builds, boot and ports to new SoCs'],
      ['INTERFACES', 'PCIe · CPRI · Ethernet · SERDES · I2C · CAN', 'Bring-up, link initialisation, diagnostics'],
      ['SILICON', 'ASICs · SoCs · single-board computers', 'Also ESP32 and Raspberry Pi 4, after hours'],
      ['VERIFICATION', 'Bring-up · stress testing · fault diagnostics', 'On new boards and new silicon'],
      ['NETWORKS', 'Layer 2/3 · routing · DHCP · DNS · VoIP · IPTV', 'Cisco, Juniper, H3C'],
    ];
    const spec = make(`<section class="section spec" id="spec"><div class="wrap"><div class="sec-head"><div><p class="eyebrow">TECH SPECS</p><h2 class="h2">What I work with.</h2></div></div><dl>${
      rows.map(([k, v, note]) => `<div class="row"><dt>${k}</dt><dd>${v}<small>${note}</small></dd></div>`).join('')
    }</dl></div></section>`);
    const after = document.getElementById('services');
    if (after) after.after(spec);
  }

  /* ---------- 11. a ruler down the right edge, one tick a device ---------- */
  let ruler = null;
  if (on(11) && stage) {
    ruler = make(`<nav class="ruler" aria-label="Chapters">${
      Array.from({ length: 61 }, (_, i) => `<i style="top:${(i / 60 * 100).toFixed(2)}%"></i>`).join('')
    }${
      ['Start', ...DEVICES.map((d) => d.label)].map((label, i) => `<button type="button" data-go="${i}" style="top:${(S.CHAPTER_AT[i] * 100).toFixed(2)}%">${label}</button>`).join('')
    }<b></b></nav>`);
    stage.appendChild(ruler);
    ruler.addEventListener('click', (e) => { const btn = e.target.closest('button'); if (btn) window.PSJump(+btn.dataset.go); });
  }

  /* ---------- 20. sections open with a line that draws, then their content ---------- */
  if (on(20) && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.12 });
    document.querySelectorAll('.section').forEach((sec) => {
      io.observe(sec);
      sec.querySelectorAll('.sec-head > *, .services > *, .steps > li, .timeline > li, .lab > article, .split > div, .split > form, .spec .row').forEach((el, i) => {
        el.classList.add('rv');
        el.style.setProperty('--i', String(i % 8));
        io.observe(el);
      });
    });
  }

  /* ---------- 15 to 19. needing less scrolling ---------- */
  // The timeline itself is untouched: these only change how the scroll (or the
  // clock) moves along it.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;   // then nothing plays by itself: what would glide, jumps
  const hold1 = S.segmentOf('hold', 1), build1 = S.segmentOf('assemble', 1);
  const lead = on(17);                                                     // 17: the first device builds by itself, before any scrolling…
  const HOLD1_SCREENS = 1.3;                                               // …and then holds for this much scroll, so that both texts get their time
  const OPEN_WAIT = 2300, OPEN_MS = 5200;                                  // 17: how long after the page opens it starts, and how long it takes
  const SPEED = 1.25;                                                      // 15: screens of the timeline played a second
  const IDLE_MS = 4200;                                                    // 19: how long the page rests on a finished device
  const FILM_S = 40;                                                       // 18: the whole sequence, hands-free, in this many seconds
  // 15: the moments the sequence rests at, each a screen of scroll from the next.
  const stops = !on(15) ? null : lead ? [lerp(hold1.from, hold1.to, 0.04), lerp(hold1.from, hold1.to, 0.8), ...S.CHAPTER_AT.slice(2)] : S.CHAPTER_AT.slice();
  // Otherwise the scroll runs along the timeline: pairs of [screens of scroll, moment], straight between them (16: in half the scroll).
  const pace = on(16) ? 0.5 : 1;
  const knots = lead ? [[0, hold1.from], [HOLD1_SCREENS, hold1.to], [HOLD1_SCREENS + S.screens * (1 - hold1.to) * pace, 1]] : [[0, 0], [S.screens * pace, 1]];
  const span = stops ? stops.length - 1 : knots[knots.length - 1][0];     // how many screens of scroll the section takes
  if (stops || lead || on(16)) asm.style.height = `${((span + 1) * 100).toFixed(0)}vh`;
  const total = () => asm.offsetHeight - innerHeight;
  const look = (x, a, b) => {                                              // from column a of the knots to column b
    if (x <= knots[0][a]) return knots[0][b];
    for (let i = 1; i < knots.length; i++) if (x <= knots[i][a]) return lerp(knots[i - 1][b], knots[i][b], (x - knots[i - 1][a]) / (knots[i][a] - knots[i - 1][a]));
    return knots[knots.length - 1][b];
  };
  const stopOf = (p) => stops.reduce((best, m, i) => (Math.abs(m - p) < Math.abs(stops[best] - p) ? i : best), 0);
  // Where in the section's scroll (0 to 1) a moment of the timeline is found, and the other way round.
  const toScroll = (p) => (stops ? stopOf(p) : look(p, 1, 0)) / span;
  const fromScroll = (x) => (stops ? stops[clamp(Math.round(x * span), 0, span)] : look(x * span, 0, 1));
  const yOf = (p) => asm.offsetTop + toScroll(p) * total();
  const yStop = (i) => asm.offsetTop + i / span * total();
  const here = () => (total() > 0 ? clamp((scrollY - asm.offsetTop) / total()) : 0);   // how far through the section the scroll is
  const pinned = () => scrollY >= asm.offsetTop - 1 && scrollY <= asm.offsetTop + total() + 1;   // the stage fills the window
  const inSection = () => scrollY < asm.offsetTop + total() + 2;
  // The moment a chapter button goes to (17: the first device's own text comes a little way into its hold).
  const chapterAt = (i) => (lead && i === 1 ? lerp(hold1.from, hold1.to, 0.8) : S.CHAPTER_AT[i]);

  // The page scrolling by itself: from where it is to `to`, over `ms`. Whatever
  // the visitor does stops it, except a 'step' from one stop to the next (15),
  // which their own gesture began and only a finger on the screen interrupts.
  let auto = null, lastInput = 0, lastPoint = 0, lastMove = 0, lastY = scrollY, heading = 1, ended = 0, touching = false;
  const glide = (to, ms, kind = '', stop = -1) => {
    if (still) { auto = null; scrollTo({ top: to, behavior: 'instant' }); ended = performance.now(); return; }
    auto = { from: scrollY, to, t0: performance.now(), ms: Math.max(200, ms), kind, stop };
  };
  const halt = (evenAStep) => { if (auto && (evenAStep || auto.kind !== 'step')) { auto = null; ended = performance.now(); } };
  const ours = (e) => !!(e.target.closest && e.target.closest('.film, .lab-panel'));
  addEventListener('touchstart', (e) => { touching = true; lastInput = performance.now(); if (!ours(e)) halt(true); }, { passive: true });
  ['touchend', 'touchcancel'].forEach((type) => addEventListener(type, () => { touching = false; lastInput = performance.now(); }, { passive: true }));
  addEventListener('pointerdown', (e) => { lastInput = performance.now(); if (!ours(e)) halt(); }, { passive: true });
  addEventListener('pointermove', () => { lastPoint = performance.now(); }, { passive: true });
  addEventListener('scroll', () => {
    if (!auto) { if (scrollY !== lastY) heading = scrollY > lastY ? 1 : -1; lastMove = performance.now(); }
    lastY = scrollY;
  }, { passive: true });

  // 15: one gesture, one step. From the stop the page is at (or is on its way to) to the next one that way.
  const step = (dir) => {
    const at = here() * span;
    const from = auto && auto.kind === 'step' ? auto.stop : dir > 0 ? Math.floor(at + 0.02) : Math.ceil(at - 0.02);
    const to = clamp(from + dir, 0, span);
    if (auto && auto.kind === 'step' && auto.stop === to) return;
    glide(yStop(to), 520, 'step', to);
  };
  // Is there a stop to go to that way, from here? (At either end the page scrolls as it always does.)
  const canStep = (dir) => stops && pinned() && (dir > 0 ? here() * span < span - 0.01 : here() * span > 0.01);
  // The wheel. A notch of a mouse wheel is one event; a roll of it several; a
  // flick on a trackpad is a second or more of them, rising quickly and then
  // dying away. Each of those is one gesture and takes one step; pushing on
  // (rolling without a pause, or pushing again before a flick has run out)
  // takes another, but no sooner than LOCK_MS after the last.
  const LOCK_MS = 700;
  let pushed = 0, lastWheel = -1e9, lastStep = -1e9, lastPush = 0, falling = 0, fresh = true, wasPage = false, pending = 0;
  const take = (dir, now) => { pushed = 0; fresh = false; pending = 0; lastStep = now; step(dir); };
  addEventListener('wheel', (e) => {
    const now = performance.now();
    lastInput = now;
    if (ours(e)) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1), dir = Math.sign(dy), size = Math.abs(dy);
    const pause = now - lastWheel;
    lastWheel = now;
    if (!dir || e.ctrlKey || Math.abs(e.deltaX) > size || !canStep(dir)) { halt(); wasPage = true; pending = 0; return; }   // not ours: the page scrolls as it always does
    e.preventDefault();
    if (pause > 200 || (falling >= 3 && size > lastPush * 1.3 + 2)) { pushed = 0; fresh = true; }   // a new gesture: after a pause, or picking up again after dying away
    else if (wasPage) { lastStep = now; fresh = false; }                   // the gesture that brought the page here ends here
    wasPage = false;
    halt();
    falling = size < lastPush - 0.5 ? falling + 1 : size > lastPush + 0.5 ? 0 : falling;
    const counts = fresh || size >= lastPush - 0.5;                        // the tail of a flick, dying away, does not count
    lastPush = size;
    const locked = now - lastStep < LOCK_MS;
    if (locked && !fresh) { pushed = 0; return; }                          // the rest of the gesture that took the step is swallowed
    if (counts) pushed += dy;
    if (Math.abs(pushed) < (fresh ? 40 : 400)) return;
    if (locked) pending = dir;                                             // a second gesture already: it gets its step when the lock lifts
    else take(dir, now);
  }, { passive: !stops });                                                 // only the stops ever hold the page's own scrolling back
  addEventListener('keydown', (e) => {
    lastInput = performance.now();
    const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
    const busy = e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('input, textarea, select, button, a, [contenteditable]'));
    if (dir && !busy && canStep(dir)) { e.preventDefault(); step(dir); return; }
    halt();
  });

  const jump = (i) => {
    const y = stops ? yStop(i) : yOf(chapterAt(i));
    glide(y, clamp(Math.abs(y - scrollY) / innerHeight * 260, 500, 1500), stops ? 'step' : '', i);
    return true;
  };
  window.PSJump = jump;

  // 16: the moments the sequence comes to rest at: the opening, and every device assembled
  const rests = S.CHAPTER_AT.map((m, i) => chapterAt(i));

  // 18: a play button and a timeline
  let film = null;
  if (on(18) && stage && !still) {
    film = make(`<div class="film"><button type="button" aria-label="Play the sequence"><svg viewBox="0 0 14 14"><path d="M2 0 L14 7 L2 14 Z"/></svg></button><div class="bar"><b></b>${
      [0, ...DEVICES.map((d, i) => i + 1)].map((i) => `<i style="left:${(toScroll(chapterAt(i)) * 100).toFixed(2)}%"></i>`).join('')
    }</div><span>PLAY</span></div>`);
    stage.appendChild(film);
    film.querySelector('button').addEventListener('click', () => {
      if (auto) { halt(true); return; }
      const from = here() > 0.995 ? 0 : here();                            // at the end, it starts again from the top
      if (!from) scrollTo({ top: asm.offsetTop, behavior: 'instant' });
      glide(asm.offsetTop + total(), (1 - from) * FILM_S * 1000, 'film');
    });
    film.querySelector('.bar').addEventListener('click', (e) => {
      const r = e.currentTarget.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width);
      const y = stops ? yStop(Math.round(x * span)) : asm.offsetTop + x * total();
      glide(y, clamp(Math.abs(y - scrollY) / innerHeight * 260, 400, 1200), stops ? 'step' : '', Math.round(x * span));
    });
  }

  // 19: a countdown while the page waits to move on by itself
  const ring = on(19) && stage && !still ? stage.appendChild(make('<div class="idle-ring" aria-hidden="true"><i></i><span>NEXT</span></div>')) : null;
  if (ring && QUERY.has('idle')) { ring.classList.add('on'); ring.style.setProperty('--t', String(clamp(parseFloat(QUERY.get('idle')) || 0))); }   // ?idle=0.6 with ?p= shows it part-way round, for a picture

  let shown = null, vel = 0, last = 0, opened = !lead || still, born = null, catching = false;
  window.PSDrive = (scrolled, now) => {
    const dt = clamp(now - last, 0, 100) / 1000;
    last = now;
    if (auto) {                                                            // carry on with a scroll the page is doing by itself
      const x = clamp((now - auto.t0) / auto.ms);
      scrollTo({ top: lerp(auto.from, auto.to, auto.kind === 'film' ? x : easeInOut(x)), behavior: 'instant' });
      if (x >= 1) { auto = null; ended = now; }
    }
    if (pending && now - lastStep >= LOCK_MS) { const dir = pending; pending = 0; if (canStep(dir)) take(dir, now); }
    const at = here(), target = fromScroll(at);
    if (!opened) {
      // 17: once the parts have slid in, the first device builds by itself (sooner, if the visitor is already scrolling)
      if (born === null) {                                                 // …counted from when the stage has something to show
        if (!(window.PS3D && window.PS3D.ready) && root.classList.contains('wait-3d')) return 0;
        born = now;
      }
      if (at > 0.002) born -= dt * 3000;
      const x = clamp((now - born - OPEN_WAIT) / OPEN_MS);
      shown = lerp(0, stops ? stops[0] : knots[0][1], easeInOut(x));
      if (x >= 1) { opened = true; catching = true; vel = 0; }
      return shown;
    }
    if (shown === null) shown = target;
    if (stops || catching) {
      // 15: play towards the stop the scroll is at, easing out of one stop and into the next (and fast, if it is far off)
      const gap = target - shown, top = SPEED * clamp(Math.abs(gap) * S.screens / 4.5, 1, 4) / S.screens;
      vel += clamp(clamp(gap * 2.4, -top, top) - vel, -top * 3 * dt, top * 3 * dt);
      if (still || Math.abs(gap) < 2e-5 || (vel * gap > 0 && Math.abs(vel * dt) >= Math.abs(gap))) { shown = target; vel = 0; catching = false; }
      else shown += vel * dt;
    } else shown = target;

    const seg = S.segmentAt(shown), quiet = now - Math.max(lastInput, lastMove, ended);
    if (stops && !auto && !touching && quiet > 160 && pinned()) {
      // 15: the page came to rest between two stops (a finger let go, the scrollbar): on to the next, if it was well on its way
      const f = at * span, lo = Math.floor(f), hi = Math.ceil(f);
      if (Math.min(f - lo, hi - f) * total() / span > 1.5) {
        const to = heading > 0 ? (f - lo > 0.14 ? hi : lo) : (hi - f > 0.14 ? lo : hi);
        glide(yStop(to), 380, 'step', to);
      }
    }
    if (on(16) && !stops && !auto && !touching && quiet > 180 && seg.k !== 'hold' && seg.k !== 'scatter' && inSection()) {
      // 16: the visitor stopped half-way through a move: finish it, the way they were going
      const next = heading > 0 ? rests.find((r) => r > shown + 2e-4) : [...rests].reverse().find((r) => r < shown - 2e-4);
      if (next !== undefined) glide(yOf(next), Math.abs(next - shown) * S.screens / 1.25 * 1000);
    }
    if (ring) {
      // 19: resting on a finished device, the page moves on to the next after a few seconds
      const idle = Math.min(quiet, now - lastPoint);
      const waiting = !auto && !touching && seg.k === 'hold' && seg.s < DEVICES.length && Math.abs(target - shown) < 1e-4 && pinned();
      const t = waiting ? clamp((idle - 700) / (IDLE_MS - 700)) : 0;
      ring.classList.toggle('on', t > 0 && t < 1);
      ring.style.setProperty('--t', t.toFixed(3));
      if (waiting && idle > IDLE_MS) {
        const next = lead && seg.s === 1 && shown < chapterAt(1) - 1e-3 ? chapterAt(1) : chapterAt(seg.s + 1);
        if (stops) step(1);
        else glide(yOf(next), (next - shown) * S.screens / 1.3 * 1000);
      }
    }
    return shown;
  };

  // 17: the opening text stays while the first device builds; its own text takes over as the scroll begins
  if (lead) {
    const firstId = DEVICES[0].id;
    const hint = document.querySelector('.scroll-hint');
    if (hint && hint.lastChild) hint.lastChild.textContent = ' Scroll to go on';   // it has assembled already
    window.PSCaption = (id, v, p) => {
      const through = clamp((p - hold1.from) / (hold1.to - hold1.from));
      if (id === 'hero') return 1 - smooth(0.24, 0.46, through);           // one goes before the other comes
      if (id === firstId) return v * smooth(0.52, 0.74, through);
      return v;
    };
  }

  // For taking pictures and for testing: ?show=<id> opens the page at that
  // section, and ?scroll=0.4 that far through the sequence's scroll.
  const place = () => {
    root.style.scrollBehavior = 'auto';
    const el = QUERY.has('show') && document.getElementById(QUERY.get('show'));
    if (el) scrollTo(0, el.getBoundingClientRect().top + scrollY - 70);
    else if (QUERY.has('scroll')) scrollTo(0, asm.offsetTop + clamp(parseFloat(QUERY.get('scroll')) || 0) * total());
  };
  if (QUERY.has('show') || QUERY.has('scroll')) { place(); addEventListener('load', place); }

  /* ---------- once a frame ---------- */
  const radio = DEVICES.findIndex((d) => d.id === 'radio') + 1;
  // 4: the page is dark from half-way through the morph into the radio to half-way through the morph out of it
  const mid = (seg, or) => (seg ? lerp(seg.from, seg.to, 0.5) : or);
  const dark = on(4) && radio ? [mid(S.segmentOf('morph', radio), 0), mid(S.segmentOf('morph', radio + 1), 2)] : null;
  let state = '';
  window.PSFrame = (p) => {
    window.PS_AT = p;                                                      // where the sequence is, for testing
    const n = deviceAt(p);
    if (navChapter) {
      const text = `${two(n)} / ${two(DEVICES.length)}|${n ? DEVICES[n - 1].name : ''}`;
      if (text !== state) { state = text; navChapter.firstChild.textContent = `${two(n)} / ${two(DEVICES.length)}`; navChapter.lastChild.textContent = n ? DEVICES[n - 1].name : ''; }
      navProgress.style.setProperty('--p', p.toFixed(4));
      root.classList.toggle('in-seq', n > 0 && inSection() && p > (lead ? lerp(hold1.from, hold1.to, 0.5) : lerp(build1.from, build1.to, 0.15)));
    }
    if (ruler) {
      ruler.lastChild.style.top = `${(clamp(p) * 100).toFixed(2)}%`;
      ruler.querySelectorAll('button').forEach((btn, i) => btn.classList.toggle('on', i === n));
    }
    if (dark) root.classList.toggle('act-dark', p > dark[0] && p < dark[1]);
    if (film) {
      film.querySelector('.bar').style.setProperty('--p', here().toFixed(4));
      const playing = !!(auto && auto.kind === 'film');
      if (film.dataset.playing !== String(playing)) {
        film.dataset.playing = String(playing);
        film.querySelector('path').setAttribute('d', playing ? 'M1 0 H5 V14 H1 Z M9 0 H13 V14 H9 Z' : 'M2 0 L14 7 L2 14 Z');
        film.querySelector('span').textContent = playing ? 'PAUSE' : 'PLAY';
      }
    }
  };
})();
