// The site on this computer, as it is online: node tools/serve.mjs [port] [--no-open]
// In WebStorm: choose "Run site" and press Run. Only this computer can reach it. Nothing to install.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), open = !args.includes('--no-open');
let port = Number(args.find((a) => /^\d+$/.test(a))) || 5500, tries = 0;
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', glb: 'model/gltf-binary', mp4: 'video/mp4', woff2: 'font/woff2' };

const server = http.createServer(async (req, res) => {
  const send = (code, file, body) => { res.writeHead(code, { 'Content-Type': TYPES[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(req.method === 'HEAD' ? undefined : body); };
  try {
    const { pathname, search } = new URL(req.url, 'http://localhost'), name = decodeURIComponent(pathname);
    let file = path.join(root, name);
    if (path.relative(root, file).split(path.sep).some((p) => p.startsWith('.'))) throw new Error('outside the site');   // no way up, and no hidden folders such as .git
    if ((await stat(file)).isDirectory()) {
      if (!name.endsWith('/')) { res.writeHead(302, { Location: `${encodeURI(name).replace(/^\/+/, '/')}/${search}` }); res.end(); return; }
      file = path.join(file, 'index.html');
    }
    send(200, file, await readFile(file));
  } catch { send(404, '404.html', await readFile(path.join(root, '404.html')).catch(() => 'Not found')); }
});

server.on('error', (e) => { if (e.code === 'EADDRINUSE' && ++tries < 20) server.listen(++port, '127.0.0.1'); else { console.error(e.message); process.exit(1); } });
server.on('listening', () => {
  const url = `http://localhost:${port}/`; console.log(`Peak Solutions is running at ${url}\nSave a file and reload the page to see the change. Press Stop to end.`);
  if (open) { const [cmd, ...a] = { darwin: ['open'], win32: ['cmd', '/c', 'start', ''] }[process.platform] || ['xdg-open']; spawn(cmd, [...a, url], { stdio: 'ignore' }).on('error', () => {}); }
});
server.listen(port, '127.0.0.1');
