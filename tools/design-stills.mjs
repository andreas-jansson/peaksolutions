#!/usr/bin/env node
// Takes the still picture of each finished device that the design studies use
// (designs/kit/img/<device>.png, on a clear background): the stand-in when 3D
// cannot run, and the small pictures in pickers and tiles. Run it again after
// rebuilding the models:
//
//   node tools/design-stills.mjs                 every device
//   node tools/design-stills.mjs drone car       only these
//
// It drives a headless Chrome of its own (macOS path below, or set CHROME)
// over the DevTools protocol and opens designs/kit/still.html, so the stills
// are drawn by the same code as the page. Needs Node 22 or later (for its
// built-in WebSocket) and a network connection (the page loads three.js).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DEVICES = ['jet', 'drone', 'radio', 'car', 'speaker', 'mark'];    // in the order js/main.js shows them: chapter 1…6
const SIZE = [1100, 825];
const want = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'peak-stills-'));
const chrome = spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--remote-debugging-port=0',
  `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const done = () => { try { chrome.kill('SIGKILL'); } catch (e) { /* gone */ } try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* later */ } };
process.on('exit', done);
setTimeout(() => { console.error('Gave up after five minutes.'); process.exit(2); }, 300000).unref();

let err = '';
const port = await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error(`Chrome did not start: ${err.slice(0, 300)}`)), 30000);
  chrome.stderr.on('data', (d) => { err += d; const m = /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(err); if (m) { clearTimeout(t); resolve(+m[1]); } });
});
let pages = [];
for (let i = 0; i < 40 && !pages.length; i++) { pages = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).filter((t) => t.type === 'page'); if (!pages.length) await sleep(250); }
const ws = new WebSocket(pages[0].webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0;
const waiting = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); const w = m.id && waiting.get(m.id); if (w) { waiting.delete(m.id); m.error ? w.j(new Error(m.error.message)) : w.r(m.result); } };
const send = (method, params = {}) => new Promise((r, j) => { waiting.set(++id, { r, j }); ws.send(JSON.stringify({ id, method, params })); });
const value = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value;

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: SIZE[0], height: SIZE[1], deviceScaleFactor: 1, mobile: false });
await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
const out = path.join(ROOT, 'designs/kit/img');
fs.mkdirSync(out, { recursive: true });
let failed = 0;
for (const [i, name] of DEVICES.entries()) {
  if (want.length && !want.includes(name)) continue;
  await send('Page.navigate', { url: `file://${ROOT}/designs/kit/still.html?c=${i + 1}&bare` });
  let ready = false;
  for (let t = 0; t < 300 && !ready; t++) { await sleep(200); ready = await value('!!(window.PS3D && window.PS3D.ready)').catch(() => false); }
  if (!ready) { console.error(`${name}: the 3D stage did not start (no network, or no WebGL).`); failed++; continue; }
  await sleep(3000);                                                       // a few frames, so the device is drawn and at rest
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(shot.data, 'base64'));
  console.log(`designs/kit/img/${name}.png`);
}
await send('Browser.close').catch(() => {});                              // (asks it to quit, so that its helper processes go too)
await sleep(500);
process.exit(failed ? 1 : 0);
