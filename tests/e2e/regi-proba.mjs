// E0 füstpróba: a szerver két gyökérrel (új: /, régi: /regi/), ugyanazon az originen. Bukik, ha a régi build hiányzik.
// Használat: node tests/e2e/regi-proba.mjs [chromium|webkit]   (előtte: deno task build && sh tools/regi-build.sh)
import { chromium, webkit } from '/opt/homebrew/lib/node_modules/playwright/index.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { request as httpKeres } from 'node:http';
import { indit } from './szerver.mjs';

const BNEV = process.argv[2] ?? 'chromium';
const uj = new URL('../../dist/web/', import.meta.url).pathname;
const regi = new URL('../../dist/regi/', import.meta.url).pathname;
const bukik = s => { console.error('BUKÁS: ' + s); process.exitCode = 1; };
for (const [n, d] of [['új build', uj], ['régi build', regi]]) if (!existsSync(d + 'index.html')) { bukik(`${n} hiányzik (${d}index.html)`); process.exit(1); }

const srv = await indit(uj, regi);
const hibak = [];
let b;
try {
  b = await (BNEV === 'webkit' ? webkit : chromium).launch({ args: BNEV === 'chromium' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [] });
  const ctx = await b.newContext({ serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    window.__TOLVAJTICKET_TESZT__ = { kesz(api) { window.__tt = api; }, most: () => 1700000000000, lathato: () => false };
  });
  const figyel = (p, nev) => {
    p.on('pageerror', e => hibak.push(`${nev} pageerror: ${e.message}`));
    p.on('console', m => { if (m.type() === 'error') hibak.push(`${nev} console: ${m.text()}`); });
  };
  const regiLap = await ctx.newPage(); figyel(regiLap, 'regi');
  const r = await regiLap.goto(srv.url + '/regi/');
  if (!r || r.status() !== 200) bukik(`/regi/ státusz: ${r?.status()}`);
  const commit = await (await ctx.request.get(srv.url + '/regi/regi-commit.txt')).text();
  if (commit.trim() !== '0cf0a88') bukik(`a régi build nem a 0cf0a88: ${JSON.stringify(commit)}`);
  const nyers = await regiLap.evaluate(() => { localStorage.setItem('e0-proba', 'regiben-irva'); return location.origin + location.pathname; });
  if (nyers !== srv.url + '/regi/') bukik(`a régi lap címe: ${nyers}`);

  const ujLap = await ctx.newPage(); figyel(ujLap, 'uj');
  const r2 = await ujLap.goto(srv.url + '/');
  if (!r2 || r2.status() !== 200) bukik(`/ státusz: ${r2?.status()}`);
  const olvasott = await ujLap.evaluate(() => localStorage.getItem('e0-proba'));
  if (olvasott !== 'regiben-irva') bukik(`nem közös az origin: ${olvasott}`);
  // a két build tényleg más (a régi a 0cf0a88, az új a mostani fa)
  const hRegi = readFileSync(regi + 'index.html', 'utf8').length, hUj = readFileSync(uj + 'index.html', 'utf8').length;
  console.log(`index.html méret: új ${hUj}, régi ${hRegi}`);

  await ujLap.waitForFunction(() => window.__tt, null, { timeout: 15000 });
  const api = await ujLap.evaluate(async () => {
    const t = window.__tt;
    return { kulcsok: Object.keys(t).sort(), most: t.most(), lathato: t.lathato(), naplo: t.naplo(), adat: t.adat() };
  });
  console.log('új kampó API:', JSON.stringify(api));
  for (const k of ['most', 'lathato', 'naplo', 'adat']) if (!api.kulcsok.includes(k)) bukik(`hiányzik a kampó ${k}()`);
  if (api.most !== 1700000000000) bukik(`most(): ${api.most}`);
  if (api.lathato !== false) bukik(`lathato(): ${api.lathato}`);
  if (!Array.isArray(api.naplo)) bukik('naplo() nem tömb');
  if (api.adat?.v !== 1) bukik(`adat(): ${JSON.stringify(api.adat)}`); // E2 óta az adatkulcs nyers állapota

  // útvonal-kitörés: nyers kérésekkel (a böngésző normalizálná); a szerver nem szolgálhat ki gyökéren kívüli fájlt
  const nyersKeres = ut => new Promise((ok, no) => { const q = httpKeres({ host: '127.0.0.1', port: new URL(srv.url).port, path: ut }, r => { let t = ''; r.on('data', d => { t += d; }); r.on('end', () => ok({ status: r.statusCode, t })); }); q.on('error', no); q.end(); });
  for (const ut of ['/../package.json', '/%2e%2e/%2e%2e/etc/hosts', '/regi/../../etc/hosts', '/regi/%2e%2e/%2e%2e/etc/hosts', '/regi/..%2f..%2fdeno.json', '/%', '/regi/%00']) {
    const x = await nyersKeres(ut);
    if (![400, 403, 404].includes(x.status)) bukik(`kitörés: ${ut} → ${x.status}`);
  }
  const atir = await nyersKeres('/regi');
  if (![301, 302, 308].includes(atir.status)) bukik(`/regi → ${atir.status}`);
} catch (e) { bukik(`kivétel: ${e.stack ?? e}`); }
finally { await b?.close(); await srv.close(); }
if (hibak.length) bukik(hibak.join('\n'));
if (!process.exitCode) console.log('E0 füstpróba: OK');
