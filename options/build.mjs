// Ten designs of the particles round a device, and ten of the stop "Contact". Each is the site itself with only that changed.
// This reads index.html and js/site.js and writes particles-1.html to contact-10.html, index.html and site.js here.
//   node options/build.mjs        after a change to the site, or to a design
import { readFileSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { second, particles, contact } from './words.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => readFileSync(path.join(here, '..', f), 'utf8'), write = (f, s) => writeFileSync(path.join(here, f), s);
const swap = (s, a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${n} times: ${String(a).slice(0, 90)}`); return s.replace(a, () => b); };

/* ---------- the script of the site, with a door for the designs ---------- */
let js = read('js/site.js');
js = swap(js, "form.addEventListener('submit'", "form?.addEventListener('submit'");
js = swap(js, 'if (t) w.size = Math.min(w.size, a * .92);', 'if (t) w.size = Math.min(w.size, a * .92);'); js = swap(js, '{ x: .66, y: .30, size: .12 }; } return w; };', '{ x: .66, y: .30, size: .12 }; } OPT.view(secs[i].id, w); return w; };');
js = swap(js, 'U.on.value = ease(on) * busyNow;', 'U.on.value = ease(on) * busyNow * OPT.run;');
js = swap(js, 'U.here.value.copy(pos[stop]);', 'U.here.value.copy(OPT.here || pos[stop]);');
js = swap(js, '.choice, form)', '.choice, form, .words)');
js = swap(js, '  ink: { hw: 0,', "  ink: { base: '../', ...OPT.ink, hw: 0,"); js = swap(js, "files: { radio: 'radio5g', drone: 'fpv' }, veiled: {", "files: { radio: 'radio5g', drone: 'fpv', ...OPT.files }, veiled: { ...OPT.veiled,");
js = swap(js, 'apart: { radio: { asic_board', 'apart: { ...OPT.apart, radio: { asic_board');
js = swap(js, "field: cfg.ink?.field || 'float field", "field: OPT.field || 'float field");
js = swap(js, '  setup(a) { a.floor =', '  async setup(a) { a.ahead = a.ahead || []; await OPT.setup(a); a.floor ='); js = swap(js, '.42 * (1 - a.trip) * (1 - a.open * .5); },', '.42 * (1 - a.trip) * (1 - a.open * .5); OPT.frame(a); },');
js = swap(js, "  quiet: 'smoothstep", "  arrive(i, a) { OPT.arrive?.(i, a); },\n  quiet: 'smoothstep");
// the particles: a place of their own for the points round a whole device (particles.js), in place of the ones of the site
js = swap(js, 'const swarm = F.cloud(N, { trail: SW.trail, steps: SW.steps, dot: SW.dot, uniforms: {', 'const swarm = F.cloud(N, { trail: SW.trail, steps: SW.steps, dot: SW.dot, uniforms: { ...(OPT.uniforms?.(THREE) || {}),');
js = swap(js, 'move: `${HELP} ${WORK} ${AGE}\n', 'move: `${HELP} ${WORK} ${AGE} ${OPT.head?.() || "float styled = 0., sA = 0., sZ = 1., sH = -1., roof = 1., calmed = 1.; vec3 style(float sd) { return vec3(0.); }"}\n');
js = swap(js, ': sd > .36 ? (mD * vec4(work(a, b, c, sd), 1.)).xyz', ': styled > .5 ? style(sd) : sd > .36 ? (mD * vec4(work(a, b, c, sd), 1.)).xyz');
js = swap(js, 'if (mode > 0) { float l = age(a, b); al *=', 'if (mode > 0) { float l = age(a, b); if (styled > .5) { vec4 q0 = projectionMatrix * viewMatrix * vec4(p, 1.); float m = on * (1. - trip); al = mix(al, sA * calmed * (1. - smoothstep(roof - .06, roof + .01, q0.y / q0.w)), m); z *= mix(1., sZ, m); if (sH > -.5) { gHue = mix(gHue, sH, m); c = hue(gHue); } else if (sH < -1.5) c = mix(c, vec3(.043, .047, .07), m); } else { al *=');
js = swap(js, 'on * (1. - trip)); }\n          float j = onLink(sd)', 'on * (1. - trip)); } }\n          float j = onLink(sd)');
js = swap(js, 'U.share.value = f?.share && isDevice[st] ? f.share : 0;', 'U.share.value = f?.share && isDevice[st] ? (OPT.share ? OPT.share(k, f.share) : f.share) : 0;');
// the second half of the page: a part of the screen where devices, lines, points and dust look different (second.js)
js = swap(js, "line: 'vec4 line(", "line: OPT.inkLine || 'vec4 line("); js = swap(js, 'c = mix(c, h * (.55 + .6 * e), owned(b.part) * mineK * .34); return mix(', "c = mix(c, h * (.55 + .6 * e), owned(b.part) * mineK * .34); ${OPT.skinEnd || ''} return mix(");
js = swap(js, 'swarm: { rest: .12, hush: 1, pool: false }, dust: .5, faint: .5,', 'swarm: { rest: .12, hush: 1, pool: false, look: OPT.swarmLook }, dust: .5, faint: .5, aheadLook: OPT.aheadLook, dustLook: OPT.dustLook,');
js = swap(js, '.42 * (1 - a.trip) * (1 - a.open * .5); OPT.frame(a); },', '.42 * (1 - a.trip) * (1 - a.open * .5); OPT.frame(a); a.floor.material.uniforms.strength.value *= OPT.floor ?? 1; },');
write('site.js', `// Written by build.mjs from js/site.js. Do not edit.\n${js}`);

/* ---------- the pages ---------- */
const page = read('index.html'), sets = { second, particles, contact }, ID = { second: 'process', particles: 'jet', contact: 'contact' }, WITH = { second: ['second', 'bench', 'second-designs'], particles: ['particles', 'particle-designs'], contact: ['kit', 'contact'] };
for (const [set, list] of Object.entries(sets)) list.forEach((d, i) => { const a = page.indexOf(`<section id="${ID[set]}"`), z = page.indexOf('</section>', a), key = `${set[0]}${i + 1}`;
  let h = set !== 'contact' ? page : page.slice(0, a) + `<section id="${set}" class="wide opt" data-stop="${d.stop}" data-name="Contact">\n${d.html.trim()}\n` + page.slice(z);
  h = swap(h, '<html lang="en">', `<html lang="en" data-set="${set}" data-option="${key}">`).replace(/(href|src)="(css|js|assets|favicon\.svg)/g, '$1="../$2'); h = swap(h, '<title>', `<title>${i + 1} ${d.name} · `);
  h = swap(h, '<link rel="stylesheet" href="../css/site.css">', `<link rel="stylesheet" href="../css/site.css">\n<link rel="stylesheet" href="options.css">${set === 'second' ? '\n<link rel="stylesheet" href="second.css">' : ''}`); h = swap(h, '<script src="../js/site.js" defer></script>', `${WITH[set].map((f) => `<script src="${f}.js" defer></script>`).join('\n')}\n<script src="site.js" defer></script>`);
  h = swap(h, '</body>', `<nav class="step" aria-label="Designs"><a href="${set}-${(i + list.length - 1) % list.length + 1}.html?at=${ID[set]}" aria-label="Previous design">←</a><a href="index.html#${set}"><b>${i + 1}</b> ${d.name}</a><a href="${set}-${(i + 1) % list.length + 1}.html?at=${ID[set]}" aria-label="Next design">→</a></nav>\n</body>`);
  write(`${set}-${i + 1}.html`, h.replace('<!doctype html>', '<!doctype html>\n<!-- Written by build.mjs from index.html. Do not edit. -->')); });

const FIVE = { process: 'Process', services: 'Services', record: 'Track record', lab: 'Lab', contact: 'Contact' };   // the five sections, as small pictures under a design of the second half
const REST = { heli: 'Helicopter', drone: 'Drone', radio: '5G radio', car: 'Car', speaker: 'Speaker' };   // the other devices, as small pictures under a design of the particles
const cards = (set, list) => `<ol>\n${list.map((d, i) => `<li><a href="${set}-${i + 1}.html?at=${d.pic || ID[set]}"><img src="pics/${set}-${i + 1}.jpg" alt="" width="1440" height="900" loading="lazy"><h3><b>${i + 1}</b>${d.name}</h3><p>${d.idea}</p></a>${set !== 'contact' ? `<div class="rest">${Object.entries(set === 'second' ? FIVE : REST).map(([k, t]) => `<a href="${set}-${i + 1}.html?at=${k}"><img src="pics/${set}-${i + 1}-${k}.jpg" alt="" width="480" height="300" loading="lazy">${t}</a>`).join('')}</div>` : ''}</li>`).join('\n')}\n</ol>`;
write('index.html', `<!doctype html>
<!-- Written by build.mjs. Do not edit. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The second half, Particles and Contact, ten designs each · Peak Solutions</title>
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
.rest { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-top: 16px; } .rest a { font-size: 13.5px; line-height: 1.3; } .rest img { margin-bottom: 6px; }
</style>
</head>
<body>
<header>
  <h1>The second half.</h1>
  <p>Ten ways to set Process, Services, Track record, Lab and Contact apart from the devices. The first half and all the text are those of the site. Every picture opens the real site at that stop; scroll up from Process to see how the page changes over. Go between the designs with <kbd>←</kbd> and <kbd>→</kbd>; the stop stays the same. They are made for a computer screen; the one you choose gets its phone layout when it is built in. Further down: <a href="#particles">Particles</a> and <a href="#contact">Contact</a>.</p>
</header>
<main id="second">
${cards('second', second)}
<h2 id="particles">Particles.</h2>
<p>Ten things the particles can do round an assembled device. The loose dots that clung to the body are gone in all of them; what is left has a shape and a reason. Only that is changed; the exploded views, the flights and the text are those of the site. Every picture opens the real site at that device.</p>
${cards('particles', particles)}
<h2 id="contact">Contact.</h2>
<p>Ten designs that tell the company why it should get in touch, and give it one clear way to do it. They are made for a computer screen; the one you choose gets its phone layout when it is built in.</p>
${cards('contact', contact)}
</main>
</body>
</html>
`);
console.log(Object.values(sets).map((l) => l.length).join(' + '), 'designs');
