// The ten designs are the site itself: this reads index.html and js/site.js and writes 1.html to 10.html and site.js here.
//   node ring/build.mjs        after a change to the site, or to a design
import { readFileSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => readFileSync(path.join(here, '..', f), 'utf8'), write = (f, s) => writeFileSync(path.join(here, f), s);
const swap = (s, a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${n} times: ${String(a).slice(0, 90)}`); return s.replace(a, () => b); };
const cut = (s, a, z, b) => { const i = s.indexOf(a), j = s.indexOf(z, i); if (i < 0 || j < 0) throw new Error(`not found: ${a.slice(0, 80)}`); return s.slice(0, i) + b + s.slice(j); };

/* ---------- the script of the site, with a door for the designs ---------- */
let js = read('js/site.js');
js = cut(js, '    const say = (i, half) =>', '\n', '    const say = () => {};').replaceAll("'.ring'", "'.say'");
js = cut(js, 'const JET = .88, UP = 1.15', ' const top = b ? nav', "const JET = STYLE.jet, beside = matchMedia('(min-width: 901px), (min-width: 600px) and (orientation: landscape)'), ringAt = () => STYLE.at(secs[0], beside.matches);\n  /*");
js = swap(js, "return { x, y, R, low: .05 }; };", "return { x, y, R, low: .05 }; }; */");
js = swap(js, 'there: { value: 1 } }, move:', 'there: { value: 1 }, cut: { value: 0 }, eat: { value: STYLE.eaten } }, move:');
js = swap(js, "'uniform vec3 mid; uniform float rad, there; void move(inout vec3 p, float f, float sd) {}'", "`uniform vec3 mid; uniform float rad, there, cut, eat; float past(vec3 q) { return smoothstep(0., .16, cut - mod(atan(q.x, q.y), 6.28319)); } void move(inout vec3 p, float f, float sd) { if (cut > 0. && eat > .5) { vec3 q = (p - mid) / rad; float r = length(q.xy); p.xy = mid.xy + q.xy / r * rad * mix(r, 1., past(q)); } }`");
js = swap(js, 'al = .58 * there;', 'al = .58 * there * (cut > 0. ? 1. - past(q) * (eat > .5 ? 1. : 1. - smoothstep(1.015, 1.045, length(q.xy))) : 1.);');
js = swap(js, '      RING.draw(under.pen(),', '      cloud.U.cut.value = STYLE.cut(RING.at(x), over);\n      RING.draw(under.pen(),');
js = swap(js, '  ink: { hw: 0,', "  ink: { base: '../', hw: 0,");
js = swap(js, 'if (gone) { t = 0; gone = false; }', 'if (gone) { t = STYLE.from; gone = false; }');
js = swap(js, 'wait: !i && !t ? {', 'wait: !i && !t && STYLE.wait ? STYLE.wait : !i && !t ? {');
write('site.js', `// Written by build.mjs from js/site.js. Do not edit.\n${js}`);

/* ---------- the page, with the words of each design ---------- */
const SAY = [[['explores', 'possible solutions'], ['applies', 'domain expertise']], [['drafts', 'the implementation'], ['reviews', 'and refines the code']], [['generates', 'test cases'], ['tests', 'on the target hardware']], [['analyses', 'logs and traces'], ['confirms', 'the root cause']], [['prepares', 'the documentation'], ['verifies', 'and signs off']]];
const Up = (s) => s[0].toUpperCase() + s.slice(1), who = (c, name, [verb, rest], full) => `<p class="${c}"><i>${name}</i> <b>${full ? verb : Up(verb)}</b> <span>${rest}${full ? '.' : ''}</span></p>`;
const words = (full) => `  <div class="say">\n    <ol>\n${SAY.map(([a, e]) => `      <li>${who('a', 'AI', a, full)}${who('e', full ? 'An engineer' : 'Engineer', e, full)}</li>`).join('\n')}\n    </ol>\n  </div>\n`;
const DESIGNS = [['One sentence', 1], ['Engraved', 0], ['Leader line', 0], ['Five columns', 0], ['Rolling text', 1], ['Record', 0], ['Around the ring', 0], ['Above and below', 1], ['Two verbs', 0], ['Dimensioned', 0]], page = read('index.html');
DESIGNS.forEach(([name, full], i) => { let h = cut(page, '  <div class="ring">', '  <p class="hint">', words(full));
  h = h.replace('<html lang="en">', `<html lang="en" data-design="${i + 1}" data-name="${name}">`).replace(/(href|src)="(css|js|assets|favicon\.svg)/g, '$1="../$2'); h = swap(h, '<title>', `<title>${i + 1} ${name} · `);
  h = swap(h, '<link rel="stylesheet" href="../css/site.css">', '<link rel="stylesheet" href="../css/site.css">\n<link rel="stylesheet" href="designs.css">'); h = swap(h, '<script src="../js/site.js" defer></script>', '<script src="designs.js" defer></script>\n<script src="site.js" defer></script>');
  write(`${i + 1}.html`, h.replace('<!doctype html>', '<!doctype html>\n<!-- Written by build.mjs from index.html. Do not edit. -->')); });
console.log(DESIGNS.map(([n], i) => `${i + 1} ${n}`).join(', '));
