// Kis statikus szerver a teszthez: saját, véletlen porton; a hívó a visszaadott close()-zal állítja le.
// Opcionális második gyökér: a `/regi/` előtag alatt azt szolgálja ki (a régi build, ugyanazon az originen).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, relative, isAbsolute, resolve } from 'node:path';
const TIPUS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.mp3': 'audio/mpeg' };
const ELOTAG = '/regi/';
/** A gyökéren belüli teljes útvonal, vagy null (kitörés). */
const belul = (gyoker, ut) => {
  const g = resolve(gyoker), f = resolve(join(g, normalize('/' + ut)));
  const r = relative(g, f);
  return r === '' || (!r.startsWith('..') && !isAbsolute(r)) ? f : null;
};
export function indit(gyoker, regiGyoker) {
  const srv = createServer(async (req, res) => {
    let ut;
    try { ut = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
    if (ut.includes('\0')) { res.writeHead(400).end(); return; }
    let g = gyoker;
    if (regiGyoker && ut === ELOTAG.slice(0, -1)) { res.writeHead(301, { location: ELOTAG }).end(); return; }
    if (regiGyoker && ut.startsWith(ELOTAG)) { g = regiGyoker; ut = '/' + ut.slice(ELOTAG.length); }
    if (ut.endsWith('/')) ut += 'index.html';
    const fajl = belul(g, ut);
    if (!fajl) { res.writeHead(403).end(); return; }
    try { const d = await readFile(fajl); res.writeHead(200, { 'content-type': TIPUS[extname(fajl)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(d); }
    catch { res.writeHead(404).end(); }
  });
  return new Promise(kesz => srv.listen(0, '127.0.0.1', () => kesz({ url: `http://127.0.0.1:${srv.address().port}`, close: () => new Promise(z => srv.close(z)) })));
}
