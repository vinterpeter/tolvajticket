// Kis statikus szerver a teszthez: saját, véletlen porton; a hívó a visszaadott close()-zal állítja le.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const TIPUS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
export function indit(gyoker) {
  const srv = createServer(async (req, res) => {
    let ut = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (ut.endsWith('/')) ut += 'index.html';
    const fajl = normalize(join(gyoker, ut));
    if (!fajl.startsWith(normalize(gyoker))) { res.writeHead(403).end(); return; }
    try { const d = await readFile(fajl); res.writeHead(200, { 'content-type': TIPUS[extname(fajl)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(d); }
    catch { res.writeHead(404).end(); }
  });
  return new Promise(kesz => srv.listen(0, '127.0.0.1', () => kesz({ url: `http://127.0.0.1:${srv.address().port}`, close: () => new Promise(z => srv.close(z)) })));
}
