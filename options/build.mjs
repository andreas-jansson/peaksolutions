// Twenty designs: ten of the stop "Process" and ten of the stop "Contact". Each is the site itself with that one section changed.
// This reads index.html and js/site.js and writes process-1.html to contact-10.html, index.html and site.js here.
//   node options/build.mjs        after a change to the site, or to a design
import { readFileSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { process, contact } from './words.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => readFileSync(path.join(here, '..', f), 'utf8'), write = (f, s) => writeFileSync(path.join(here, f), s);
const swap = (s, a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${n} times: ${String(a).slice(0, 90)}`); return s.replace(a, () => b); };

/* ---------- the script of the site, with a door for the designs ---------- */
let js = read('js/site.js');
js = swap(js, "form.addEventListener('submit'", "form?.addEventListener('submit'");
js = swap(js, 'if (t) w.size = Math.min(w.size, a * .92);', 'if (t) w.size = Math.min(w.size, a * .92); OPT.view(secs[i].id, w);');
js = swap(js, 'U.on.value = ease(on) * busyNow;', 'U.on.value = ease(on) * busyNow * OPT.run;');
js = swap(js, 'U.here.value.copy(pos[stop]);', 'U.here.value.copy(OPT.here || pos[stop]);');
js = swap(js, '.choice, form)', '.choice, form, .words)');
js = swap(js, '  ink: { hw: 0,', "  ink: { base: '../', ...OPT.ink, hw: 0,"); js = swap(js, "files: { radio: 'radio5g' }, veiled: {", "files: { radio: 'radio5g', ...OPT.files }, veiled: { ...OPT.veiled,");
js = swap(js, 'apart: { radio: { asic_board', 'apart: { ...OPT.apart, radio: { asic_board');
js = swap(js, "field: cfg.ink?.field || 'float field", "field: OPT.field || 'float field");
js = swap(js, '  setup(a) { a.floor =', '  async setup(a) { a.ahead = a.ahead || []; await OPT.setup(a); a.floor ='); js = swap(js, '.42 * (1 - a.trip) * (1 - a.open * .5); },', '.42 * (1 - a.trip) * (1 - a.open * .5); OPT.frame(a); },');
js = swap(js, "  quiet: 'smoothstep", "  arrive(i, a) { OPT.arrive?.(i, a); },\n  quiet: 'smoothstep");
write('site.js', `// Written by build.mjs from js/site.js. Do not edit.\n${js}`);

/* ---------- the pages ---------- */
const page = read('index.html'), sets = { process, contact };
for (const [set, list] of Object.entries(sets)) list.forEach((d, i) => { const a = page.indexOf(`<section id="${set}"`), z = page.indexOf('</section>', a), key = `${set[0]}${i + 1}`;
  let h = page.slice(0, a) + `<section id="${set}" class="wide opt" data-stop="${d.stop}" data-name="${set === 'process' ? 'Process' : 'Contact'}">\n${d.html.trim()}\n` + page.slice(z);
  if (set === 'process') h = h.replace(/<p class="links">[\s\S]*?<\/p>/, (m) => m);
  h = swap(h, '<html lang="en">', `<html lang="en" data-set="${set}" data-option="${key}">`).replace(/(href|src)="(css|js|assets|favicon\.svg)/g, '$1="../$2'); h = swap(h, '<title>', `<title>${i + 1} ${d.name} · `);
  h = swap(h, '<link rel="stylesheet" href="../css/site.css">', '<link rel="stylesheet" href="../css/site.css">\n<link rel="stylesheet" href="options.css">'); h = swap(h, '<script src="../js/site.js" defer></script>', `<script src="kit.js" defer></script>\n<script src="${set}.js" defer></script>\n<script src="site.js" defer></script>`);
  h = swap(h, '</body>', `<nav class="step" aria-label="Designs"><a href="${set}-${(i + 9) % 10 + 1}.html?at=${set}" aria-label="Previous design">←</a><a href="index.html#${set}"><b>${i + 1}</b> ${d.name}</a><a href="${set}-${(i + 1) % 10 + 1}.html?at=${set}" aria-label="Next design">→</a></nav>\n</body>`);
  write(`${set}-${i + 1}.html`, h.replace('<!doctype html>', '<!doctype html>\n<!-- Written by build.mjs from index.html. Do not edit. -->')); });

const cards = (set, list) => `<ol>\n${list.map((d, i) => `<li><a href="${set}-${i + 1}.html?at=${set}"><img src="pics/${set}-${i + 1}.jpg" alt="" width="1440" height="900" loading="lazy"><h3><b>${i + 1}</b>${d.name}</h3><p>${d.idea}</p></a></li>`).join('\n')}\n</ol>`;
write('index.html', `<!doctype html>
<!-- Written by build.mjs. Do not edit. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Process and Contact, ten designs each · Peak Solutions</title>
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&amp;display=swap" rel="stylesheet">
<style>
* { box-sizing: border-box; margin: 0; } body { font: 400 16px/1.5 Figtree, system-ui, sans-serif; color: #565a66; background: #fff; padding: clamp(28px, 5vw, 72px) clamp(18px, 4vw, 64px) 80px; -webkit-font-smoothing: antialiased; }
h1, h2, h3 { color: #0b0c12; font-weight: 500; letter-spacing: -.03em; line-height: 1.05; } h1 { font-size: clamp(34px, 4.4vw, 64px); } h2 { font-size: clamp(28px, 3vw, 44px); margin-top: clamp(56px, 7vw, 110px); padding-top: 22px; border-top: 1px solid #0b0c12; scroll-margin-top: 0; } header p, h2 + p { margin-top: 12px; max-width: 46em; font-size: 18px; } kbd { font: 500 14px Figtree, sans-serif; color: #0b0c12; padding: 1px 7px; border: 1px solid #d5d8e1; border-radius: 5px; } header a { color: #0b0c12; }
ol { list-style: none; padding: 0; margin-top: clamp(26px, 3vw, 44px); display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 520px), 1fr)); gap: clamp(34px, 4vw, 60px) clamp(20px, 2.6vw, 40px); }
li a { color: inherit; text-decoration: none; display: block; } img { display: block; width: 100%; height: auto; border: 1px solid #dfe1e8; transition: border-color .25s; } li a:hover img { border-color: #0b0c12; } a:focus-visible { outline: 3px solid #1f47ff; outline-offset: 6px; }
h3 { font-size: 25px; margin-top: 16px; } h3 b { font-weight: 500; color: #9ea3b2; margin-right: 10px; } li p { margin-top: 7px; max-width: 42em; }
</style>
</head>
<body>
<header>
  <h1>Process and Contact.</h1>
  <p>Ten designs of each, with new text. Every one is the real site, moving. They are made for a computer screen; the ones you choose get their phone layout when they are built in. Open one and go between them with <kbd>←</kbd> and <kbd>→</kbd>. <a href="#process">Process</a> · <a href="#contact">Contact</a></p>
</header>
<h2 id="process">Process</h2>
<p>How the work is done, and what the company has in hand after every step.</p>
${cards('process', process)}
<h2 id="contact">Contact</h2>
<p>Why the company should get in touch, and one clear way to do it.</p>
${cards('contact', contact)}
</body>
</html>
`);
console.log('20 designs');
