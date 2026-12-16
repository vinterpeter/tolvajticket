// E8 bizonyíték-képek a kiadott buildön (dist/web): iPad mini fekvő (és néhány álló) nézetben, álórával (2026-12-14 10:00) és
// befecskendezett v2 haladással / adattal. Használat: node tests/e2e/e8-kepek.mjs [képmappa]
import { chromium, devices } from '/opt/homebrew/lib/node_modules/playwright/index.mjs';
import { mkdirSync } from 'node:fs';
import { indit } from './szerver.mjs';
import * as S from '../../src/state.js';
import { szerializal } from '../../src/mentes.js';
import { ujAdat, szerializalAdat } from '../../src/adat.js';
import { KULCS, ADAT_KULCS } from '../../src/tarolo.js';
import { JELVENY_IDK } from '../../src/data/jelvenyek.js';

const KEPEK = process.argv[2] ?? new URL('../../../../fejlesztes/tolvajticket-motivacios-atdolgozas-visszaszerzo-ugynokseg/bizonyitekok/e8-kepek/', import.meta.url).pathname;
mkdirSync(KEPEK, { recursive: true });
const MOST = new Date(2026, 11, 14, 10, 0, 0).getTime();
const srv = await indit(new URL('../../dist/web/', import.meta.url).pathname);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hibak = [], kulso = [], kepek = [];

// ---------- állapotok ----------
const sor = (...x) => x;
const nulla = () => sor(0, 0, 0, 0, 0, 0, 0);
const ADAT = (fel = {}) => szerializalAdat({ ...ujAdat(), atallva: true, sziv: MOST, ...fel });
const STAT = {
  szampar: [sor(6, 5, 1, 0, 2, 540, 0), sor(4, 3, 1, 0, 3, 480, 1), nulla(), nulla()],
  kulcsminta: [sor(5, 4, 1, 2, 1, 300, 0), sor(5, 3, 1, 1, 4, 560, 1), sor(2, 1, 0, 0, 2, 200, 0), nulla()],
  robot: [sor(3, 1, 1, 0, 3, 400, 1), nulla(), nulla(), nulla()],
  aramkor: [sor(2, 0, 2, 0, 4, 300, 1), nulla(), nulla(), nulla()],
  fajlkereso: [sor(0, 0, 0, 3, 0, 0, 0), nulla(), nulla(), nulla()],
};
const MODELL = { szampar: { e: 1, ablak: 'TTTN' }, kulcsminta: { e: 0, ablak: 'TNTT' }, robot: { e: -1, ablak: 'NN' } };
const NAPI = { '2026-12-08': [2, 1260, 0], '2026-12-09': [3, 1500, 0], '2026-12-11': [1, 600, 1], '2026-12-12': [4, 2280, 0], '2026-12-13': [2, 1140, 0], '2026-12-14': [1, 420, 0] };
const JELV = Object.fromEntries([...JELVENY_IDK.slice(0, 4).map(id => [id, '2026-12-12']), ['teljesitve-1', 'korabban'], ['eszrevetlen-1', 'korabban'], ['teljesitve-2', '2026-12-13'], ['szampar-bronz', '2026-12-14']]);
const HAL = (fel = {}) => szerializal({ ...S.ujAllas(4242), penz: 9000, hirnev: 60, keszek: ['TT-101', 'TT-102', 'TT-201', 'TT-202'], ruhak: ['kapucnis'],
  jelvenyek: JELV, szamlalok: { kulcsminta: 6, szampar: 5 }, latott: ['szint-1', 'szint-2', 'szint-3'], fugg: [], ...fel });

// ---------- segédek ----------
async function oldal(nezet = 'iPad Mini landscape') {
  const ctx = await b.newContext({ ...devices[nezet] });
  await ctx.addInitScript(t => { window.__TOLVAJTICKET_TESZT__ = { kesz(api) { window.__tt = api; }, most: () => t }; }, MOST);
  const page = await ctx.newPage();
  page.on('pageerror', e => hibak.push(`pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') hibak.push(`console: ${m.text()}`); });
  page.on('request', r => { if (!r.url().startsWith(srv.url) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) kulso.push(r.url()); });
  return { ctx, page };
}
async function betolt(page, haladas, adat) {
  await page.goto(`${srv.url}/`);
  await page.evaluate(([k1, v1, k2, v2]) => { localStorage.clear(); localStorage.setItem(k1, v1); localStorage.setItem(k2, v2); }, [KULCS, haladas, ADAT_KULCS, adat]);
  await page.reload();
  await page.locator('text=Kezdés').tap();
  await page.locator('text=Folytatás').tap();
}
const kep = async (page, nev) => { const p = `${KEPEK}/${nev}.png`; await page.waitForTimeout(250); await page.screenshot({ path: p }); kepek.push(`${nev}.png`); };
const tovabb = page => page.locator('[data-teszt="unnep-tovabb"]').tap();
const ful = (page, k) => page.locator(`[data-ful="${k}"]`).tap();
/** A szülői kérdés megválaszolása a kiírt szorzásból, a számbillentyűzettel. */
async function valaszol(page, jo = true) {
  const t = await page.locator('[data-teszt="szorzas"]').textContent();
  const [, a, x] = t.match(/(\d+)\D+(\d+)/);
  for (const d of String(Number(a) * Number(x) + (jo ? 0 : 1))) await page.locator(`[data-szam="${d}"]`).tap();
  await page.locator('[data-teszt="rendben"]').tap();
}
/** Minden érintési felület ≥ 44 × 44 CSS px a látható gombok közt. */
async function meret(page, hol) {
  const kicsi = await page.evaluate(() => [...document.querySelectorAll('button, [role="button"], a[href]')].filter(e => e.offsetParent !== null)
    .map(e => ({ t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), ...e.getBoundingClientRect().toJSON() })).filter(r => r.width < 44 || r.height < 44));
  if (kicsi.length) hibak.push(`${hol}: 44 px alatti érintési felület: ${JSON.stringify(kicsi.map(k => `${k.t} ${Math.round(k.width)}×${Math.round(k.height)}`))}`);
}
/** Vízszintes kilógás: a dokumentum szélesebb a nézetnél. */
async function kilog(page, hol) {
  const r = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.offsetParent !== null && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.mv-tabla-tarto, .oldalsav')).map(e => e.className || e.tagName).slice(0, 5));
  if (r.length) hibak.push(`${hol}: kilóg jobbra: ${r.join(', ')}`);
}

try {
  // 1. Irányítópult cél-sávval (3. szint, 9 000 Ft, nincs Jelzavaró → „Még 1 000 Ft …”)
  let { ctx, page } = await oldal();
  await betolt(page, HAL(), ADAT({ stat: STAT, modell: MODELL, napi: NAPI }));
  await page.locator('[data-teszt="celsav"]').waitFor();
  await kep(page, '01-iranyitopult-celsav'); await meret(page, 'irányítópult'); await kilog(page, 'irányítópult');
  // 2. Jelvényfal, Fejlődésem, Történet
  await ful(page, 'jelvenyfal'); await kep(page, '02-jelvenyfal'); await meret(page, 'jelvényfal');
  await page.locator('.tartalom').evaluate(e => e.scrollTo(0, e.scrollHeight)); await kep(page, '02b-jelvenyfal-alja');
  await ful(page, 'fejlodesem'); await kep(page, '03-fejlodesem'); await meret(page, 'fejlődésem');
  await ful(page, 'tortenet'); await page.locator('[data-jelenet="szint-2"]').tap(); await kep(page, '04-tortenet'); await meret(page, 'történet');
  // 3. Szülői kérdés → rossz válasz → jó válasz → szülői sarok
  await page.locator('[aria-label="Beállítások"]').tap();
  await kep(page, '05-beallitasok'); await page.locator('[data-teszt="szuloi-sarok"]').tap();
  await kep(page, '06-szuloi-kerdes'); await meret(page, 'szülői kérdés');
  await valaszol(page, false); await kep(page, '06b-szuloi-kerdes-rossz');
  await valaszol(page, true);
  await page.locator('[data-teszt="szulo-sarok"]').waitFor();
  await page.locator('[data-korlat-mod="db"]').tap();
  await kep(page, '07-szuloi-sarok'); await meret(page, 'szülői sarok');
  await page.locator('.mv-sarok').evaluate(e => e.scrollTo(0, e.scrollHeight)); await kep(page, '07b-szuloi-sarok-alja');
  await page.locator('[data-teszt="felold-db"]').tap();
  const fel = await page.evaluate(() => window.__tt.adat().felold);
  if (fel.db !== 1) hibak.push(`feloldás: ${JSON.stringify(fel)}`);
  if (!(await page.locator('[data-teszt="felold-db"]').isDisabled())) hibak.push('a feloldás gombja nem tiltott az írás után');
  await page.locator('[data-teszt="adatok-torlese"]').tap(); await kep(page, '08-adatok-torlese');
  await page.locator('text=Mégse').last().tap();
  await page.locator('[data-teszt="sarok-kesz"]').tap();
  await ctx.close();

  // 4. Ünneplés: szintlépés, jelenet, jelvények (a sor a mentésben); utána a cél-sáv
  ({ ctx, page } = await oldal());
  await betolt(page, HAL({ hirnev: 50, latott: ['szint-1', 'szint-2'], fugg: [{ t: 'szint', n: 3 }, { t: 'jelenet', id: 'szint-3' }, { t: 'jelvenyek', ids: ['teljesitve-2', 'eszrevetlen-2', 'kulcsminta-ezust'] }] }), ADAT());
  await page.locator('[data-unnep="szint"]').waitFor(); await kep(page, '09-unnep-szintlepes'); await meret(page, 'ünneplés');
  await tovabb(page); await page.locator('[data-unnep="jelenet"]').waitFor(); await kep(page, '10-unnep-jelenet');
  await tovabb(page); await page.locator('[data-unnep="jelvenyek"]').waitFor(); await kep(page, '11-unnep-jelvenyek');
  await tovabb(page); await page.waitForTimeout(300);
  const fugg = (await page.evaluate(() => window.__tt.allapot())).fugg;
  if (fugg.length) hibak.push(`a sor nem ürült ki: ${JSON.stringify(fugg)}`);
  await ctx.close();

  // 5. Átállás (régi v1 mentés → átállási jelenet a már megszerzett jelvényekkel)
  ({ ctx, page } = await oldal());
  await page.goto(`${srv.url}/`);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('tolvajticket-v1', JSON.stringify({ v: 1, penz: 20000, hirnev: 50, keszek: ['TT-101', 'TT-102', 'TT-201', 'TT-202'], eszkozok: ['jelzavaro'], ruhak: ['kapucnis'], autok: ['kombi'], ruha: 'kapucnis', auto: 'kombi', munka: null, kovMag: 4242 })); });
  await page.reload(); await page.locator('text=Kezdés').tap(); await page.locator('text=Folytatás').tap();
  await page.locator('[data-unnep="atallas"]').waitFor(); await kep(page, '12-unnep-atallas');
  for (let i = 0; i < 6 && await page.locator('[data-teszt="unnep-tovabb"]').count(); i++) { await tovabb(page); await page.waitForTimeout(200); }
  await ctx.close();

  // 6. Lezáró képernyő: korlát 3 küldetés, ma 3 kész → az elfogadási kísérletnél
  ({ ctx, page } = await oldal());
  await betolt(page, HAL(), ADAT({ korlat: { mod: 'db', ertek: 3, nap: '2026-12-01' }, napi: { '2026-12-14': [3, 1500, 0] } }));
  await page.locator('[data-ticket="TT-102"]').tap(); await page.locator('[data-teszt="elfogadom"]').tap();
  await page.locator('[data-teszt="lezaro"]').waitFor(); await kep(page, '13-lezaro'); await meret(page, 'lezáró');
  if ((await page.evaluate(() => window.__tt.allapot())).munka) hibak.push('a lezárónál küldetés indult');
  await page.locator('[data-lezaro-ful="jelvenyfal"]').tap(); await page.locator('.mv-fal').waitFor();
  await ful(page, 'munkak'); await page.locator('[data-teszt="lezaro"]').waitFor();
  await ctx.close();

  // 7. Utolsó küldetés jelzése (korlát 3, ma 2 kész)
  ({ ctx, page } = await oldal());
  await betolt(page, HAL(), ADAT({ korlat: { mod: 'db', ertek: 3, nap: '2026-12-01' }, napi: { '2026-12-14': [2, 900, 0] } }));
  await page.locator('[data-ticket="TT-101"]').tap(); await page.locator('[data-teszt="elfogadom"]').tap();
  await page.locator('.jelzes:has-text("Ez a mai utolsó küldetés.")').waitFor({ timeout: 3000 });
  await kep(page, '14-utolso-kuldetes');
  await ctx.close();

  // 8. Álló iPad mini: irányítópult, ünneplés, szülői sarok, lezáró
  ({ ctx, page } = await oldal('iPad Mini'));
  await betolt(page, HAL({ fugg: [{ t: 'jelvenyek', ids: ['teljesitve-2', 'eszrevetlen-2'] }] }), ADAT({ stat: STAT, modell: MODELL, napi: NAPI, korlat: { mod: 'perc', ertek: 30, nap: '2026-12-01' } }));
  await page.locator('[data-unnep="jelvenyek"]').waitFor(); await kep(page, '15-allo-unnep-jelvenyek');
  await tovabb(page); await kep(page, '16-allo-iranyitopult'); await meret(page, 'álló irányítópult'); await kilog(page, 'álló irányítópult');
  await ful(page, 'fejlodesem'); await kep(page, '17-allo-fejlodesem');
  await page.locator('[aria-label="Beállítások"]').tap(); await page.locator('[data-teszt="szuloi-sarok"]').tap();
  await kep(page, '18-allo-szuloi-kerdes'); await valaszol(page, true);
  await page.locator('[data-teszt="szulo-sarok"]').waitFor(); await kep(page, '19-allo-szuloi-sarok'); await meret(page, 'álló szülői sarok');
  await page.locator('[data-teszt="sarok-kesz"]').tap();
  await ctx.close();
  ({ ctx, page } = await oldal('iPad Mini'));
  await betolt(page, HAL(), ADAT({ korlat: { mod: 'perc', ertek: 10, nap: '2026-12-01' }, napi: { '2026-12-14': [1, 700, 0] } }));
  await page.locator('[data-teszt="lezaro"]').waitFor(); await kep(page, '20-allo-lezaro-perc');
  await ctx.close();
} catch (e) { hibak.push(`teszthiba: ${e.message.split('\n')[0]}`); }
console.log(JSON.stringify({ kepek, hibak, kulso }, null, 1));
await b.close(); await srv.close();
process.exit(hibak.length || kulso.length ? 1 : 0);
