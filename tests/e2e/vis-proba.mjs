// E2 – VIS e2e: a régi build (/regi/, 0cf0a88) és az új build (/) ugyanazon az originen (tesztterv 4., tesztesetek 4. VIS).
// Esetek: VIS-01 (a v2 F mellett a régi build „újabb verzió” üzenetet ad; 10 művelet után F és M bájtra változatlan),
//         VIS-02 + VIS-03 tároló-szintű része (a régi fül v1-gyel nyitva, az új fül migrál; a régi fül írási kísérletei nem írják felül F-et),
//         VIS-08 e2e része (M a legelső nyers v1, bájtra).
// NEM itt (az E8 felületéhez kötött): VIS-03 „az új fül ír (küldetés), a régi eseményt kap” – az új felület küldetés-folyamata
// (cél-sáv, ünneplés, új képernyők) nélkül nem koppintható stabilan → E8; VIS-04/VIS-10 e2e (régi build Új játéka + új build újratöltése a
// jelenet/Történet/cél-sáv felületi elvárásaival) → E8; VIS-07 (service worker frissítés) → E9. A tároló-szintű VIS-04/VIS-10: tests/unit/tarolo-v2.test.js.
// A régi build felülete (dist/regi HTML-je, src/app.js): „Kezdés” → „Folytatás” / „Új játék” (megerősítő: „Mégse” / „Igen, új játék”);
// jövőbeli (v2) mentésnél nincs „Folytatás”, csak „Új játék”, és a `.uzenet` mondja: „Ezt a mentést egy újabb játékverzió készítette.”
// Használat: node tests/e2e/vis-proba.mjs [chromium|webkit]   (előtte: deno task build && sh tools/regi-build.sh)
import { chromium, webkit } from '/opt/homebrew/lib/node_modules/playwright/index.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { indit } from './szerver.mjs';

const BNEV = process.argv[2] ?? 'chromium';
const uj = new URL('../../dist/web/', import.meta.url).pathname;
const regi = new URL('../../dist/regi/', import.meta.url).pathname;
const korp = id => readFileSync(new URL(`../korpusz/${id}.json`, import.meta.url), 'utf8');
const K2 = korp('MIG-K2');
const KULCS = { F: 'tolvajticket-v1', M: 'tolvajticket-v2-regi-mentes', B: 'tolvajticket-beallitas' };
const B0 = '{"zene":false,"felolvasas":true}';
const IDEGEN = { 'minisziget-v1': '{"x":[1,2,3]}', hackerszimulator: 'ÁÉŐ-nyers-érték', idegen: '' };
const sha = s => (s === null ? 'null' : createHash('sha256').update(s).digest('hex'));
const hibak = [];
const bukik = s => { console.error('BUKÁS: ' + s); hibak.push(s); process.exitCode = 1; };
const ellenor = (jo, uzenet) => { if (!jo) bukik(uzenet); else console.log('  ok: ' + uzenet); };
const egyezik = (nev, a, b) => ellenor(a === b, `${nev} (sha ${sha(a).slice(0, 10)} ${a === b ? '=' : '≠'} ${sha(b).slice(0, 10)})`);
for (const [n, d] of [['új build', uj], ['régi build', regi]]) if (!existsSync(d + 'index.html')) { bukik(`${n} hiányzik (${d}index.html) – előbb: deno task build && sh tools/regi-build.sh`); process.exit(1); }

const srv = await indit(uj, regi);
let b;
const naplo = []; // minden lap pageerror / console.error / külső kérés
const kontextus = async () => {
  const ctx = await b.newContext({ serviceWorkers: 'block' });
  await ctx.addInitScript(() => { window.__TOLVAJTICKET_TESZT__ = { kesz(api) { window.__tt = api; }, most: () => 1765706400000, lathato: () => true }; });
  return ctx;
};
const figyel = (p, nev) => {
  p.on('pageerror', e => naplo.push(`${nev} pageerror: ${e.message}`));
  p.on('console', m => { if (m.type() === 'error') naplo.push(`${nev} console: ${m.text()}`); });
  p.on('request', r => { if (!r.url().startsWith(srv.url) && !r.url().startsWith('data:')) naplo.push(`${nev} külső kérés: ${r.url()}`); });
};
/** Az origin tárolójának előkészítése az alkalmazás indítása NÉLKÜL (sima szöveges oldalon). */
async function elokeszit(ctx, kv) {
  const p = await ctx.newPage();
  await p.goto(srv.url + '/regi/regi-commit.txt');
  await p.evaluate(kv => { localStorage.clear(); for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); }, kv);
  await p.close();
}
const olvas = (p, k) => p.evaluate(k => localStorage.getItem(k), k);
async function ujLap(ctx, nev) {
  const p = await ctx.newPage(); figyel(p, nev);
  await p.goto(srv.url + '/');
  await p.waitForFunction(() => window.__tt, null, { timeout: 15000 });
  return p;
}
async function regiLap(ctx) {
  const p = await ctx.newPage(); figyel(p, 'regi');
  await p.goto(srv.url + '/regi/');
  await p.getByRole('button', { name: 'Kezdés' }).click();
  return p;
}
const uzenet = async p => (await p.locator('.uzenet').allTextContents()).join(' | ');
const figyelmeztet = async (nev, fv) => { console.log(`\n${nev}`); try { await fv(); } catch (e) { bukik(`${nev}: kivétel: ${String(e.message ?? e).split('\n')[0]}`); } };


try {
  b = await (BNEV === 'webkit' ? webkit : chromium).launch({ args: BNEV === 'chromium' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [] });

  await figyelmeztet('VIS-01 – a v2 F mellett a régi build „újabb verzió” üzenetet ad; 10 próbált művelet után F és M bájtra változatlan', async () => {
    const ctx = await kontextus();
    await elokeszit(ctx, { [KULCS.F]: K2, [KULCS.B]: B0, ...IDEGEN });
    const ujl = await ujLap(ctx, 'uj');
    const F2 = await olvas(ujl, KULCS.F), M2 = await olvas(ujl, KULCS.M);
    ellenor(typeof F2 === 'string' && F2.startsWith('{"v":2,'), `az új build a betöltéskor v2-t írt F-re (D29): ${String(F2).slice(0, 30)}…`);
    egyezik('M = a legelső nyers v1 (MIG-K2)', M2, K2);
    const rl = await regiLap(ctx);
    const u = await uzenet(rl);
    ellenor(/újabb játékverzió/.test(u), `a régi build „újabb verzió” üzenetet ad (üzenet: ${JSON.stringify(u)})`);
    ellenor((await rl.getByRole('button', { name: 'Folytatás' }).count()) === 0, 'a régi build nem kínál „Folytatás”-t a v2 mentéshez');
    for (let i = 0; i < 10; i++) { // a csak olvasó régi felületen próbálható egyetlen írás: az Új játék, megerősítés nélkül (Mégse)
      await rl.getByRole('button', { name: 'Új játék' }).click();
      await rl.getByRole('button', { name: 'Mégse' }).click();
    }
    egyezik('F bájtra változatlan 10 művelet után', await olvas(rl, KULCS.F), F2);
    egyezik('M bájtra változatlan 10 művelet után', await olvas(rl, KULCS.M), K2);
    egyezik('B változatlan', await olvas(rl, KULCS.B), B0);
    for (const [k, v] of Object.entries(IDEGEN)) egyezik(`idegen kulcs ${k}`, await olvas(rl, k), v);
    await ctx.close();
  });

  await figyelmeztet('VIS-02 / VIS-03 (tároló-szint) – a régi fül v1-gyel nyitva, az új fül migrál; a régi fül írási kísérletei nem írják felül F-et; M változatlan', async () => {
    const ctx = await kontextus();
    await elokeszit(ctx, { [KULCS.F]: K2, [KULCS.B]: B0, ...IDEGEN });
    const rl = await regiLap(ctx);
    await rl.getByRole('button', { name: 'Folytatás' }).click(); // a régi fül v1 állással nyitva, a memóriában a K2
    const ujl = await ujLap(ctx, 'uj'); // az új fül migrál
    const F2 = await olvas(ujl, KULCS.F);
    ellenor(typeof F2 === 'string' && F2.startsWith('{"v":2,'), `az új fül migrált: F v2 (${String(F2).slice(0, 30)}…)`);
    egyezik('M = K2 az átállás után', await olvas(ujl, KULCS.M), K2);
    // a régi fül írási kísérletei: a `storage` esemény vagy az első művelet ütközést észlel (nem ír; „újabb verzió” – a csak olvasó
    // régi felület a műveletre rövid üzenetet (`.jelzes`, 3,2 mp) ad, a kezdőképernyőn `.uzenet`-et)
    let lattam = false;
    for (let i = 0; i < 3 && !lattam; i++) {
      const jegy = rl.locator('[data-ticket="TT-101"]').first();
      if (await jegy.count()) { await jegy.click().catch(() => {}); const e = rl.locator('[data-teszt="elfogadom"]'); if (await e.count()) await e.click().catch(() => {}); }
      lattam = await rl.waitForFunction(() => /újabb játékverzió/.test(document.body.innerText), null, { timeout: 2500 }).then(() => true).catch(() => false);
    }
    ellenor(lattam, 'a régi fül ütközést észlel és „újabb verzió” üzenetet ad (nem ír)');
    egyezik('F az új fül v2-je marad (a régi fül nem írta felül)', await olvas(ujl, KULCS.F), F2);
    egyezik('M változatlan (VIS-08)', await olvas(ujl, KULCS.M), K2);
    egyezik('B változatlan', await olvas(ujl, KULCS.B), B0);
    for (const [k, v] of Object.entries(IDEGEN)) egyezik(`idegen kulcs ${k}`, await olvas(ujl, k), v);
    await ctx.close();
  });

  await figyelmeztet('E2-JAV-7 – a `storage` esemény után a kezdőképernyő a frissült haladás szerint kínál „Folytatás”-t', async () => {
    const ctx = await kontextus();
    await elokeszit(ctx, {});
    const ujl = await ujLap(ctx, 'uj'); // üres tároló: új haladás, nincs „Folytatás”
    await ujl.getByRole('button', { name: 'Kezdés' }).click();
    ellenor((await ujl.getByRole('button', { name: 'Folytatás' }).count()) === 0, 'üres tárolónál nincs „Folytatás”');
    const masik = await ctx.newPage(); await masik.goto(srv.url + '/regi/regi-commit.txt');
    const v2 = JSON.stringify({ v: 2, penz: 3000, hirnev: 55, keszek: ['TT-101', 'TT-102', 'TT-201', 'TT-202'], eszkozok: ['drotvago', 'jelzavaro'], ruhak: ['kapucnis', 'bohoc'],
      autok: ['kombi'], ruha: 'bohoc', auto: 'kombi', munka: null, kovMag: 99, jelvenyek: { 'teljesitve-1': 'korabban', 'teljesitve-2': 'korabban' }, szamlalok: {},
      latott: ['szint-1', 'szint-2', 'szint-3'], fugg: [] });
    await masik.evaluate(([k, v]) => localStorage.setItem(k, v), [KULCS.F, v2]); // egy másik fül haladást írt
    const lett = await ujl.getByRole('button', { name: 'Folytatás' }).waitFor({ timeout: 5000 }).then(() => true).catch(() => false);
    ellenor(lett, 'a `storage` esemény után megjelenik a „Folytatás”');
    await ctx.close();
  });
} catch (e) { bukik(`kivétel: ${e.stack ?? e}`); }
finally { await b?.close(); await srv.close(); }
if (naplo.length) bukik('„mindig elvárt” sértés:\n' + [...new Set(naplo)].join('\n'));
if (!hibak.length) console.log('\nE2 VIS e2e: OK');
else console.log(`\nE2 VIS e2e: ${hibak.length} bukás`);
