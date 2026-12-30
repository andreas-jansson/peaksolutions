// The ten layouts are the site itself: this reads index.html and js/site.js and writes 1.html to 10.html and site.js here.
//   node layouts/build.mjs        after a change to the site, or to a layout
import { readFileSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => readFileSync(path.join(here, '..', f), 'utf8'), write = (f, s) => writeFileSync(path.join(here, f), s);
const swap = (s, a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${n} times: ${String(a).slice(0, 80)}`); return s.replace(a, () => b); };

/* ---------- the script of the site, with a door for the layouts ---------- */
let js = read('js/site.js');
js = swap(js, '\n})({\n', '\n})(window.LAYOUT.cfg({\n'); js = js.replace(/\}\);\s*$/, '}));\n');
js = swap(js, "    if (!i) { const el = $('.offer', secs[0])", "    if (!i && !window.LAYOUT.free) { const el = $('.offer', secs[0])");
js = swap(js, '  // What runs between the parts: every link', '  F.FORMS.ring = window.RING.dust;\n\n  // What runs between the parts: every link');
js = swap(js, 'const api = { F, S,', 'const api = { F, turn, S,');
js = swap(js, '.ctl, .choice, form)', '.ctl, .choice, form, .hub)');
js = swap(js, '(i === 0 ? haste : 1)', '(i === 0 && !window.LAYOUT.dive ? haste : 1)');
js = swap(js, 'if (stop === 0) M[0].copy(M[1]);', "if (stop === 0) M[0].copy(turn[0].to === 'ring' ? window.LAYOUT.ringM(api) : M[1]);");
js = swap(js, 'const mA = t.tm < 1 ? F.place(t.from,', "const mA = t.tm < 1 && stop === 0 && t.from === 'ring' ? window.LAYOUT.ringM(api) : t.tm < 1 ? F.place(t.from,");
write('site.js', `// Written by build.mjs from js/site.js. Do not edit.\n${js}`);

/* ---------- the page, laid out ten ways ---------- */
const page = read('index.html'), SAY = '<h2>AI proposes.<br>An engineer refines.</h2>', HUB = `<div class="hub">${SAY}<p>Until it is exact.</p></div>`, RINGS = '<canvas class="ring" aria-hidden="true"></canvas>';
const section = (id) => page.match(new RegExp(`<section id="${id}"[\\s\\S]*?</section>`))[0], put = (h, id, b) => swap(h, section(id), b), drop = (h, id) => swap(h, `${section(id)}\n\n`, '');
// a stop of its own for the ring, where the plates are today
const rows = section('release').match(/<ul class="rows">[\s\S]*?<\/ul>/)[0], method = (h) => put(h, 'release', `<section id="release" class="device ringed" data-stop="ring" data-name="AI-native development">\n  <p class="who"><b>AI-native development</b><span>Verified by an engineer</span></p>\n  ${HUB}\n  ${rows}\n</section>`);
const top = section('top'), LEDE = top.match(/<p class="lede">([\s\S]*?)<\/p>/)[1], H1 = 'First-class engineering for hardware that has to work.', OFFER = '<p class="offer"><a href="#services">See how I can elevate your product</a></p>', HINT = '<p class="hint"><i aria-hidden="true"></i><span>Scroll to explore</span></p>', hero = (h, inner, stop = 'jet') => put(h, 'top', `<section id="top" data-stop="${stop}" data-name="Start">\n${inner}\n</section>`);
const act = (id, name, head, text) => `<section id="${id}" class="ringed" data-stop="ring" data-name="${name}">\n  <div class="hub"><h2>${head}</h2><p>${text}</p></div>\n</section>\n\n`, before = (h, id, s) => swap(h, `<section id="${id}"`, `${s}<section id="${id}"`);
const tile = (href, img, small, big) => `<a class="tile small" href="#${href}">${img ? `<img src="assets/stills/${img}.png" alt="">` : ''}<span><small>${small}</small><b>${big}</b></span></a>`;

const LAYOUTS = [
  ['Framed', (h) => method(h)],
  ['Side by side', (h) => drop(hero(h, `  <h1>${H1}</h1>\n  <p class="lede">${LEDE}</p>\n  <div class="pair">\n    <div class="half">${RINGS}${HUB}<p class="foot"><a href="#process">How we work together</a></p></div>\n    <div class="half"><p class="foot"><a href="#jet">What I have worked on</a></p></div>\n  </div>`), 'release')],
  ['Opening', (h) => drop(hero(h, `  <div class="hub">${SAY}<p>Until it is exact.</p></div>\n  <div class="corner"><h1>${H1}</h1></div>\n  ${OFFER}\n  ${HINT}`, 'ring'), 'release')],
  ['Handover', (h) => swap(swap(method(hero(h, top.replace(/^<section[^>]*>\n|\n<\/section>$/g, ''), 'ring')), '</a>\n  <nav aria-label="Main">', '</a>\n  <a class="dock" href="#release"><i aria-hidden="true"></i><span>AI proposes. An engineer refines.</span></a>\n  <nav aria-label="Main">'), '<main>', `<div class="act" aria-hidden="true">${HUB.replace('h2>', 'p class="big">').replace('</h2>', '</p>')}</div>\n<main>`)],
  ['Orbit', (h) => method(h)],
  ['Fixed column', (h) => drop(swap(h, '<main>', `<aside class="col">${RINGS}<div><p class="big">AI proposes.<br>An engineer refines.</p><p>Until it is exact.</p></div></aside>\n<main>`), 'release')],
  ['Headline', (h) => method(hero(h, `  <h1><span class="ai">AI proposes.</span>${RINGS}<br>An engineer refines.</h1>\n  <p class="lede"><b>${H1}</b> ${LEDE}</p>\n  ${OFFER}\n  ${HINT}`))],
  ['Overview', (h) => drop(hero(h, `  <div class="tiles">\n    <div class="tile big1"><h1>${H1}</h1>${OFFER}</div>\n    <a class="tile big2" href="#process" aria-label="AI proposes. An engineer refines. See how we work together.">${RINGS}<div class="hub"><p class="big">AI proposes.<br>An engineer refines.</p><p>Until it is exact.</p></div></a>\n    ${tile('heli', 'heli', '2026–present', 'Radar warning for Helikopter 14')}\n    ${tile('radio', 'radio', '2024–2026', '5G radio hardware')}\n    ${tile('services', '', 'Services', 'Embedded C/C++, verification, Linux and RTOS')}\n    ${tile('contact', '', 'Contact', 'Talk to the engineer who does the work')}\n  </div>`), 'release')],
  ['Interludes', (h) => before(before(before(drop(h, 'release'), 'heli', act('act1', 'AI proposes', 'AI proposes.', 'Several solutions to the same problem, in a short time.')), 'radio', act('act2', 'An engineer refines', 'An engineer refines.', 'What does not hold is corrected or removed.')), 'services', act('act3', 'Until it is exact', 'Until it is exact.', 'Then it is released.'))],
  ['Gateway', (h) => method(swap(h, '<main>', '<a class="gate" href="#release">AI proposes.<br>An engineer refines.</a>\n<main>'))],
];
LAYOUTS.forEach(([name, make], i) => { let h = make(page);
  h = h.replace('<html lang="en">', `<html lang="en" data-layout="${i + 1}" data-name="${name}">`).replace(/(href|src)="(css|js|assets|favicon\.svg)/g, '$1="../$2'); h = swap(h, '<title>', `<title>${i + 1} ${name} · `);
  h = swap(h, '<link rel="stylesheet" href="../css/site.css">', '<link rel="stylesheet" href="../css/site.css">\n<link rel="stylesheet" href="layouts.css">'); h = swap(h, '<script src="../js/site.js" defer></script>', '<script src="ring.js" defer></script>\n<script src="layouts.js" defer></script>\n<script src="site.js" defer></script>');
  write(`${i + 1}.html`, h.replace('<!doctype html>', '<!doctype html>\n<!-- Written by build.mjs from index.html. Do not edit. -->')); });
console.log(LAYOUTS.map(([n], i) => `${i + 1} ${n}`).join(', '));
