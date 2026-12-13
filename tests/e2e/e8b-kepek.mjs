// E8b bizonyíték-képek a kiadott buildön (dist/web): ünneplés mozgással (közben és a végén), Bagoly főnök, jelenetképek, Jelvényfal
// polcokkal, „Legközelebb” sor, csempe-részlet; iPad mini fekvő és álló, valamint prefers-reduced-motion mellett. Álórával (2026-12-14 10:00).
// Ellenőrzi: 44 × 44 érintési felület, vízszintes kilógás, külső kérés, konzolhiba, a részlet tartalma, a mozgás elmaradása.
// Használat: node tests/e2e/e8b-kepek.mjs [képmappa]
import { chromium, devices } from '/opt/homebrew/lib/node_modules/playwright/index.mjs';
import { mkdirSync } from 'node:fs';
import { indit } from './szerver.mjs';
import * as S from '../../src/state.js';
import { szerializal } from '../../src/mentes.js';
import { ujAdat, szerializalAdat } from '../../src/adat.js';
import { KULCS, ADAT_KULCS } from '../../src/tarolo.js';

const KEPEK = process.argv[2] ?? new URL('../../../../fejlesztes/tolvajticket-motivacios-atdolgozas-visszaszerzo-ugynokseg/bizonyitekok/e8b-kepek/', import.meta.url).pathname;
mkdirSync(KEPEK, { recursive: true });
const MOST = new Date(2026, 11, 14, 10, 0, 0).getTime();
const srv = await indit(new URL('../../dist/web/', import.meta.url).pathname);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hibak = [], kulso = [], kepek = [];

const ADAT = () => szerializalAdat({ ...ujAdat(), atallva: true, sziv: MOST });
const JELV = { 'kulcsminta-bronz': '2026-12-12', 'szampar-bronz': '2026-12-14', 'aramkor-arany': '2026-12-13', 'teljesitve-1': 'korabban', 'eszrevetlen-1': 'korabban', 'teljesitve-2': '2026-12-13' };
const HAL = (fel = {}) => szerializal({ ...S.ujAllas(4242), penz: 9000, hirnev: 60, keszek: ['TT-101', 'TT-102', 'TT-201', 'TT-202'], ruhak: ['kapucnis'],
  jelvenyek: JELV, szamlalok: { kulcsminta: 11, szampar: 7, aramkor: 3, robot: 2, allkep: 1 }, latott: ['szint-1', 'szint-2', 'szint-3'], fugg: [], ...fel });
const UNNEP = [{ t: 'szint', n: 3 }, { t: 'jelenet', id: 'szint-3' }, { t: 'jelvenyek', ids: ['kulcsminta-ezust', 'aramkor-bronz', 'robot-arany', 'teljesitve-2', 'eszrevetlen-2'] }];

async function oldal(nezet = 'iPad Mini landscape', fel = {}) {
  const ctx = await b.newContext({ ...devices[nezet], ...fel });
  await ctx.addInitScript(t => { window.__TOLVAJTICKET_TESZT__ = { kesz(api) { window.__tt = api; }, most: () => t }; }, MOST);
  const page = await ctx.newPage();
  page.on('pageerror', e => hibak.push(`pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') hibak.push(`console: ${m.text()}`); });
  page.on('request', r => { if (!r.url().startsWith(srv.url) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) kulso.push(r.url()); });
  return { ctx, page };
}
async function betolt(page, haladas, adat = ADAT()) {
  await page.goto(`${srv.url}/`);
  await page.evaluate(([k1, v1, k2, v2]) => { localStorage.clear(); localStorage.setItem(k1, v1); localStorage.setItem(k2, v2); }, [KULCS, haladas, ADAT_KULCS, adat]);
  await page.reload();
  await page.locator('text=Kezdés').tap();
  await page.locator('text=Folytatás').tap();
}
const kep = async (page, nev, var_ = 250) => { if (var_) await page.waitForTimeout(var_); await page.screenshot({ path: `${KEPEK}/${nev}.png` }); kepek.push(`${nev}.png`); };
const tovabb = async page => { await page.waitForTimeout(650); await page.locator('[data-teszt="unnep-tovabb"]').tap(); };
const ful = (page, k) => page.locator(`[data-ful="${k}"]`).tap();
async function meret(page, hol) {
  const kicsi = await page.evaluate(() => [...document.querySelectorAll('button, [role="button"], a[href]')].filter(e => e.offsetParent !== null)
    .map(e => ({ t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), ...e.getBoundingClientRect().toJSON() })).filter(r => r.width < 44 || r.height < 44));
  if (kicsi.length) hibak.push(`${hol}: 44 px alatti érintési felület: ${JSON.stringify(kicsi.map(k => `${k.t} ${Math.round(k.width)}×${Math.round(k.height)}`))}`);
}
async function kilog(page, hol) {
  const r = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.offsetParent !== null && !e.closest('svg, .oldalsav, .mv-unnep-reteg::before')
    && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className?.baseVal ?? e.className ?? e.tagName).slice(0, 5));
  if (r.length) hibak.push(`${hol}: kilóg jobbra: ${r.join(', ')}`);
}
/** A dátum egy sorban: a .mv-datum magassága legfeljebb egy sor. */
async function datumSor(page, hol) {
  const r = await page.evaluate(() => [...document.querySelectorAll('.mv-datum')].map(e => e.getBoundingClientRect().height).filter(h => h > 24));
  if (r.length) hibak.push(`${hol}: ${r.length} dátum két sorba tört`);
}
const animalt = page => page.evaluate(() => [...document.querySelectorAll('.mv-unnep-reteg, .mv-unnep-reteg *')].filter(e => getComputedStyle(e).animationName !== 'none').length);

try {
  // 1. Fekvő: szintlépés (mozgás közben, végén) → jelenet Bagollyal → jelvények (bepattanás közben, végén)
  let { ctx, page } = await oldal();
  await betolt(page, HAL({ hirnev: 50, latott: ['szint-1', 'szint-2'], fugg: UNNEP }));
  await page.locator('[data-unnep="szint"]').waitFor(); await kep(page, '01-szintlepes-mozgas-kozben', 120);
  await kep(page, '02-szintlepes', 1300); await meret(page, 'szintlépés'); await kilog(page, 'szintlépés');
  if (!(await page.locator('.mv-unnep-reteg .mv-kocka svg').count())) hibak.push('szintlépés: nincs helyszínkép');
  await tovabb(page); await page.locator('[data-unnep="jelenet"]').waitFor(); await kep(page, '03-jelenet-bagoly', 1300);
  if (!(await page.locator('.mv-bagoly-portre svg').count())) hibak.push('jelenet: nincs Bagoly főnök');
  await tovabb(page); await page.locator('[data-unnep="jelvenyek"]').waitFor(); await kep(page, '04-jelvenyek-mozgas-kozben', 560);
  await kep(page, '05-jelvenyek', 2200); await meret(page, 'jelvények');
  if (!(await animalt(page))) hibak.push('a mozgás nem fut (prefers-reduced-motion nélkül)');
  await tovabb(page);
  await ctx.close();

  // 2. Átállás (régi v1 mentés) és Finálé
  ({ ctx, page } = await oldal());
  await page.goto(`${srv.url}/`);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('tolvajticket-v1', JSON.stringify({ v: 1, penz: 20000, hirnev: 50, keszek: ['TT-101', 'TT-102', 'TT-201', 'TT-202'], eszkozok: ['jelzavaro'], ruhak: ['kapucnis'], autok: ['kombi'], ruha: 'kapucnis', auto: 'kombi', munka: null, kovMag: 4242 })); });
  await page.reload(); await page.locator('text=Kezdés').tap(); await page.locator('text=Folytatás').tap();
  await page.locator('[data-unnep="atallas"]').waitFor(); await kep(page, '06-atallas', 2000); await kilog(page, 'átállás');
  await ctx.close();
  ({ ctx, page } = await oldal());
  await betolt(page, HAL({ fugg: [{ t: 'jelenet', id: 'finale' }] }));
  await page.locator('[data-unnep="jelenet"]').waitFor(); await kep(page, '07-finale', 1300);
  await ctx.close();

  // 3. Jelvényfal fekvő: teteje, közepe, alja; részlet meg nem szerzett és megszerzett csempén
  ({ ctx, page } = await oldal());
  await betolt(page, HAL());
  await ful(page, 'jelvenyfal'); await page.locator('.mv-fal').waitFor();
  // hiány: áramkör 5 − 3 = 2, robot 5 − 2 = 3, kulcsminta ezüst 15 − 11 = 4 (az állkép bronz is 4, de később jön)
  const lk = await page.locator('[data-teszt="legkozelebb"] [data-jelveny]').evaluateAll(es => es.map(e => e.dataset.jelveny));
  if (JSON.stringify(lk) !== JSON.stringify(['aramkor-bronz', 'robot-bronz', 'kulcsminta-ezust'])) hibak.push(`legközelebb: ${JSON.stringify(lk)}`);
  await kep(page, '08-jelvenyfal-teteje'); await meret(page, 'jelvényfal'); await kilog(page, 'jelvényfal'); await datumSor(page, 'jelvényfal');
  await page.locator('[data-polc="robot"]').evaluate(e => e.scrollIntoView({ block: 'start' })); await kep(page, '09-jelvenyfal-kozepe');
  await page.locator('.tartalom').evaluate(e => e.scrollTo(0, e.scrollHeight)); await kep(page, '10-jelvenyfal-alja'); await datumSor(page, 'jelvényfal alja');
  await page.locator('.tartalom').evaluate(e => e.scrollTo(0, 0));
  await page.locator('[data-teszt="legkozelebb"] [data-jelveny="kulcsminta-ezust"]').tap();
  await page.locator('[data-teszt="jelveny-reszlet"]').waitFor(); await kep(page, '11-reszlet-nem-megszerzett'); await meret(page, 'részlet');
  const r1 = await page.locator('[data-teszt="jelveny-reszlet"]').innerText();
  for (const v of ['Zármester – ezüst', 'Oldj meg 15 zárat kézzel.', '11 / 15', 'Itt gyakorolhatod:', 'Rozsdás bandakocsi', 'Riasztós bandakocsi', 'Sportos bandakocsi']) if (!r1.includes(v)) hibak.push(`részlet (nem megszerzett): hiányzik „${v}”`);
  if (r1.includes('Fedőbolt')) hibak.push('részlet: a szint feletti helyszín is látszik');
  await page.locator('[data-teszt="reszlet-bezar"]').tap();
  await page.locator('.mv-polc-csempek [data-jelveny="kulcsminta-bronz"]').tap();
  await page.locator('[data-teszt="jelveny-reszlet"]').waitFor(); await kep(page, '12-reszlet-megszerzett');
  const r2 = await page.locator('[data-teszt="jelveny-reszlet"]').innerText();
  if (!r2.includes('Megszerezve: 2026. 12. 12.')) hibak.push(`részlet (megszerzett): ${r2.replace(/\n/g, ' | ')}`);
  await page.mouse.click(8, 8); // a háttérre koppintva is zár
  if (await page.locator('[data-teszt="jelveny-reszlet"]').count()) hibak.push('a részlet a háttérre koppintva nem zárult be');
  await ctx.close();

  // 4. Álló iPad mini: ünneplés, Jelvényfal, részlet
  ({ ctx, page } = await oldal('iPad Mini'));
  await betolt(page, HAL({ hirnev: 50, latott: ['szint-1', 'szint-2'], fugg: UNNEP }));
  await page.locator('[data-unnep="szint"]').waitFor(); await kep(page, '13-allo-szintlepes', 1300); await kilog(page, 'álló szintlépés'); await meret(page, 'álló szintlépés');
  await tovabb(page); await page.locator('[data-unnep="jelenet"]').waitFor(); await kep(page, '14-allo-jelenet', 1300);
  await tovabb(page); await page.locator('[data-unnep="jelvenyek"]').waitFor(); await kep(page, '15-allo-jelvenyek', 2200);
  await tovabb(page);
  await ful(page, 'jelvenyfal'); await page.locator('.mv-fal').waitFor(); await kep(page, '16-allo-jelvenyfal-teteje'); await meret(page, 'álló jelvényfal'); await kilog(page, 'álló jelvényfal'); await datumSor(page, 'álló jelvényfal');
  await page.locator('.tartalom').evaluate(e => e.scrollTo(0, e.scrollHeight)); await kep(page, '17-allo-jelvenyfal-alja');
  await page.locator('.mv-hely-oszlopok [data-jelveny="eszrevetlen-3"]').tap();
  await page.locator('[data-teszt="jelveny-reszlet"]').waitFor(); await kep(page, '18-allo-reszlet');
  await ctx.close();

  // 5. prefers-reduced-motion: az ünneplés azonnal a végső állapotban, mozgás nélkül
  ({ ctx, page } = await oldal('iPad Mini landscape', { reducedMotion: 'reduce' }));
  await betolt(page, HAL({ fugg: [UNNEP[2]] }));
  await page.locator('[data-unnep="jelvenyek"]').waitFor(); await kep(page, '19-mozgas-nelkul', 80);
  const db = await animalt(page);
  if (db) hibak.push(`prefers-reduced-motion mellett ${db} elem animál`);
  if (await page.locator('.mv-mozgas').count()) hibak.push('prefers-reduced-motion mellett a réteg .mv-mozgas osztályt kapott');
  await ctx.close();
} catch (e) { hibak.push(`teszthiba: ${e.message.split('\n')[0]}`); }
console.log(JSON.stringify({ kepek, hibak, kulso }, null, 1));
await b.close(); await srv.close();
process.exit(hibak.length || kulso.length ? 1 : 0);
