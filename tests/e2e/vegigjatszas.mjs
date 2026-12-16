// E2E végigjátszás a kiadott buildön (dist/web): iPad Mini fekvő, érintéssel; a feladványokat a tesztkampó
// megoldásával koppintja végig (ADR-001). Használat: node tests/e2e/vegigjatszas.mjs [chromium|webkit] [képmappa]
import { chromium, webkit, devices } from '/opt/homebrew/lib/node_modules/playwright/index.mjs';
import { mkdirSync } from 'node:fs';
import { indit } from './szerver.mjs';

const BNEV = process.argv[2] ?? 'chromium';
const KEPEK = process.argv[3] ?? '/tmp/tt-e2e';
mkdirSync(KEPEK, { recursive: true });
const gyoker = new URL('../../dist/web/', import.meta.url).pathname;
const srv = await indit(gyoker);
const b = await (BNEV === 'webkit' ? webkit : chromium).launch({ args: BNEV === 'chromium' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [] });
const ctx = await b.newContext({ ...devices['iPad Mini landscape'] });
await ctx.addInitScript(() => { window.__TOLVAJTICKET_TESZT__ = { kesz(api) { window.__tt = api; } }; });
const page = await ctx.newPage();
const hibak = [], kulso = [];
page.on('pageerror', e => hibak.push(`pageerror: ${e.message}`));
page.on('console', m => { if (m.type() === 'error') hibak.push(`console: ${m.text()}`); });
page.on('request', r => { if (!r.url().startsWith(srv.url) && !r.url().startsWith('data:')) kulso.push(r.url()); });
const tap = sel => page.locator(sel).first().tap();
const kep = nev => page.screenshot({ path: `${KEPEK}/${BNEV}-${nev}.png` });
const lepes = [];
/** E8: az ünneplés rétegei (nyitójelenet, átállás, jelvények, szintlépés) „Tovább”-bal, amíg vannak. */
async function unnepek() {
  for (let i = 0; i < 10; i++) {
    const g = page.locator('[data-teszt="unnep-tovabb"]');
    try { await g.waitFor({ timeout: 1200 }); } catch { return; }
    await g.tap(); await page.waitForTimeout(250);
  }
}
const log = s => { lepes.push(s); console.log(s); };

async function kitolt(tipus, { f, lepesek, kezdo }) {
  if (tipus === 'kulcsminta') {
    const lyuk = f.csapok.flatMap((c, i) => (c === null ? [i] : []));
    for (const [k, v] of lepesek[0].entries()) for (let t = 0; t < v; t++) await tap(`[data-csap="${lyuk[k]}"][data-irany="fel"]`);
  } else if (tipus === 'szampar') {
    for (const { bal, jobb } of lepesek) { await tap(`[data-oldal="bal"][data-i="${bal}"]`); await tap(`[data-oldal="jobb"][data-i="${jobb}"]`); }
    return;
  } else if (tipus === 'aramkor') {
    for (const [i, g] of lepesek[0].forg.entries()) for (let t = 0; t < (g - kezdo.forg[i] + 4) % 4; t++) await tap(`.mj-darab[data-i="${i}"]`);
  } else if (tipus === 'robot') {
    for (const p of lepesek[0].program) { if (typeof p === 'object') { await tap(`[data-irany="${p.irany}"]`); await tap(`[data-ismet="${p.ismet}"]`); } else await tap(`[data-irany="${p}"]`); }
  } else if (tipus === 'allkep') { await tap(`.mj-foto[data-i="${lepesek[0].index}"]`); return; }
  else if (tipus === 'fajlkereso') { for (const id of lepesek[0].kijelolt) await tap(`.mj-fajlkartya[data-id="${id}"]`); }
  else if (tipus === 'kodfejto') { for (const [i, v] of lepesek[0].kod.entries()) for (let t = 0; t < v; t++) await tap(`[data-tarcsa="${i}"][data-irany="fel"]`); }
  else if (tipus === 'zoldhullam') { for (const i of lepesek[0].kapcsolasok) await tap(`.mj-lampa[data-i="${i}"]`); }
  await tap('.mj-kuld');
}

async function munka(ticket, kepNev) {
  await tap(`[data-ticket="${ticket}"]`);
  await tap('[data-teszt="elfogadom"]');
  await page.locator('[data-pont]').first().waitFor();
  await page.waitForTimeout(800);
  await kep(`${kepNev}-makett`);
  for (let k = 0; k < 10; k++) {
    const a = await page.evaluate(() => window.__tt.allapot());
    if (!a.munka) break;
    const nyitott = page.locator('[data-allapot="nyitott"] [data-pont]').first();
    await nyitott.tap({ force: true });
    const reteg = page.locator('.mj-reteg');
    try { await reteg.waitFor({ timeout: 2500 }); } catch { await page.waitForTimeout(3500); continue; } // egyszerű menekülés
    const m = await page.evaluate(() => window.__tt.megoldas());
    log(`  pont ${k + 1}: ${m.f.tipus} (fokozat ${m.f.fokozat})`);
    if (k === 0) await kep(`${kepNev}-feladvany`);
    await kitolt(m.f.tipus, m);
    await reteg.waitFor({ state: 'detached', timeout: 15000 });
    await page.waitForTimeout(400);
  }
  await page.locator('.felugro .tt-gomb').first().waitFor({ timeout: 40000 });
  await kep(`${kepNev}-siker`);
  while (await page.locator('.felugro .tt-gomb').count()) { await page.locator('.felugro .tt-gomb').first().tap(); await page.waitForTimeout(400); }
  await unnepek();
  await page.locator('[data-ticket]').first().waitFor();
  return page.evaluate(() => window.__tt.allapot());
}

try {
  await page.goto(`${srv.url}/`);
  await kep('1-kezdo');
  await tap('text=Kezdés');
  await tap('text=Új játék');
  await page.locator('[data-ticket="TT-101"]').waitFor();
  await unnepek();
  await kep('2-iranyitopult');
  log(`kezdés: ${await page.locator('[data-teszt="penz"]').textContent()}, ${await page.locator('[data-teszt="szint"]').textContent()}`);
  let a = await munka('TT-101', '3-tt101');
  log(`TT-101 után: pénz ${a.penz}, hírnév ${a.hirnev}, kész: ${a.keszek.join(',')}`);
  await kep('4-iranyitopult-utana');
  // 3. fokú munka befecskendezett állásból (Jelzavaró megvan): GPS, áramkör, lámpás menekülés
  await page.evaluate(() => localStorage.setItem('tolvajticket-v1', JSON.stringify({ v: 1, penz: 20000, hirnev: 50, keszek: ['TT-101', 'TT-102', 'TT-201', 'TT-202'], eszkozok: ['jelzavaro', 'drotvago'], ruhak: ['kapucnis', 'bohoc'], autok: ['kombi'], ruha: 'bohoc', auto: 'kombi', munka: null, kovMag: 4242 })));
  await page.reload();
  await tap('text=Kezdés'); await tap('text=Folytatás');
  await unnepek();
  a = await munka('TT-301', '5-tt301');
  log(`TT-301 után: pénz ${a.penz}, hírnév ${a.hirnev}`);
  // bolt
  await tap('button:has-text("Bolt")'); await page.waitForTimeout(300); await kep('6-bolt');
  await tap('[data-vasarol="zarfeltoro"]'); log(`vásárlás után: ${await page.locator('[data-teszt="penz"]').textContent()}`);
  await tap('button:has-text("Ruhatár")'); await page.waitForTimeout(800); await kep('7-ruhatar');
  await tap('button:has-text("Garázs")'); await kep('8-garazs');
  // offline újraindítás a service workerrel
  if (BNEV === 'chromium') {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await ctx.setOffline(true);
    await page.reload();
    await tap('text=Kezdés');
    log(`offline újratöltés: ${await page.locator('text=Folytatás').count() ? 'OK (Folytatás látszik)' : 'HIBA'}`);
    await ctx.setOffline(false);
  }
  const hiany = await page.evaluate(() => window.__tt.hianyzoMondatok());
  log(`felvétel nélküli mondatok: ${hiany.length}${hiany.length ? ' – ' + hiany.join(' | ') : ''}`);
  if (hiany.length) hibak.push(`felvétel nélküli mondat: ${hiany.join(' | ')}`);
  await ctx.newPage().then(p => p.close());
} catch (e) { hibak.push(`teszthiba: ${e.message.split('\n')[0]}`); await kep('hiba'); }
console.log(JSON.stringify({ hibak, kulso }, null, 1));
await b.close(); await srv.close();
process.exit(hibak.length || kulso.length ? 1 : 0);
