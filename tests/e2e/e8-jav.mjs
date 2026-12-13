// E8 kódreview 1. kör javításai – e2e a kiadott buildön (dist/web), iPad mini fekvő, Playwright álórával (context.clock: a Date és
// az 5 mp-es ütem időzítője is ál, `runFor` futtatja). Esetek: IDO-28 (D6) a szülői sarok és az Új játék kérdés-ágában,
// UNN-04 (dupla érintés az ünneplés „Tovább”-ján), az adatkulcs `storage` eseménye (a lezáró frissül).
// Használat: node tests/e2e/e8-jav.mjs [chromium|webkit]
import { chromium, webkit, devices } from '/opt/homebrew/lib/node_modules/playwright/index.mjs';
import { indit } from './szerver.mjs';
import * as S from '../../src/state.js';
import { szerializal } from '../../src/mentes.js';
import { ujAdat, szerializalAdat } from '../../src/adat.js';
import { KULCS, ADAT_KULCS } from '../../src/tarolo.js';
import { FELIRAT as F } from '../../src/szoveg-tervezet.js';

const BNEV = process.argv[2] ?? 'chromium';
const MOST = new Date(2026, 11, 14, 10, 0, 0).getTime(), MA = '2026-12-14';
const srv = await indit(new URL('../../dist/web/', import.meta.url).pathname);
const b = await (BNEV === 'webkit' ? webkit : chromium).launch({ args: BNEV === 'chromium' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [] });
const hibak = [], eredmeny = {};

const ADAT = (fel = {}) => szerializalAdat({ ...ujAdat(), atallva: true, sziv: MOST, ...fel });
const HAL = (fel = {}) => szerializal({ ...S.ujAllas(4242), penz: 9000, hirnev: 60, keszek: ['TT-101', 'TT-102', 'TT-201', 'TT-202'],
  latott: ['szint-1', 'szint-2', 'szint-3'], fugg: [], ...fel });
const KORLAT_PERC = (n, napi = {}) => ({ korlat: { mod: 'perc', ertek: n, nap: '2026-12-01' }, napi });

async function oldal() {
  const ctx = await b.newContext({ ...devices['iPad Mini landscape'] });
  await ctx.clock.install({ time: MOST });
  await ctx.addInitScript(() => { window.__TOLVAJTICKET_TESZT__ = { kesz(api) { window.__tt = api; } }; });
  const page = await ctx.newPage();
  page.on('pageerror', e => hibak.push(`pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') hibak.push(`console: ${m.text()}`); });
  return { ctx, page };
}
async function betolt(page, haladas, adat) {
  await page.goto(`${srv.url}/`);
  await page.evaluate(([k1, v1, k2, v2]) => { localStorage.clear(); localStorage.setItem(k1, v1); localStorage.setItem(k2, v2); }, [KULCS, haladas, ADAT_KULCS, adat]);
  await page.reload();
  await page.locator('text=Kezdés').tap();
  await page.locator('text=Folytatás').tap();
}
const mp = page => page.evaluate(ma => window.__tt.adat().napi[ma]?.[1] ?? 0, MA);
const fut = (page, ms) => page.clock.runFor(ms);
async function valaszol(page) {
  const t = await page.locator('[data-teszt="szorzas"]').textContent();
  const [, a, x] = t.match(/(\d+)\D+(\d+)/);
  for (const d of String(Number(a) * Number(x))) await page.locator(`[data-szam="${d}"]`).tap();
  await page.locator('[data-teszt="rendben"]').tap();
}
const beallitas = page => page.locator('button[aria-label="Beállítások"]').tap();
const kozel = (x, cel, hol) => { if (Math.abs(x - cel) > 5) hibak.push(`${hol}: ${x} mp, elvárt ${cel} ± 5`); };

try {
  // 1. IDO-28, szülői sarok: 5 perc játék, 3 perc a kérdésnél + 3 perc a nézetben, 4 perc játék → 540 mp (korlát 10 perc: nincs lezáró)
  let { ctx, page } = await oldal();
  await betolt(page, HAL(), ADAT(KORLAT_PERC(10)));
  await page.locator('[data-teszt="celsav"]').waitFor();
  await fut(page, 300_000);
  const m1 = await mp(page);
  await beallitas(page); await page.locator('[data-teszt="szuloi-sarok"]').tap();
  await page.locator('[data-teszt="szorzas"]').waitFor();
  await fut(page, 180_000);
  const m2 = await mp(page);
  await valaszol(page);
  await page.locator('[data-teszt="szulo-sarok"]').waitFor();
  await fut(page, 180_000);
  await page.locator('[data-teszt="sarok-kesz"]').tap();
  await fut(page, 240_000);
  const m3 = await mp(page);
  eredmeny.ido28Sarok = { otPercUtan: m1, kerdesUtan: m2, vegen: m3, lezaro: await page.locator('[data-teszt="lezaro"]').count() };
  kozel(m1, 300, 'IDO-28 5 perc játék után'); kozel(m2, 300, 'IDO-28 a szülői kérdésnél töltött 3 perc után'); kozel(m3, 540, 'IDO-28 a végén');
  if (eredmeny.ido28Sarok.lezaro) hibak.push('IDO-28: 9 perc játék után a lezáró áll (korlát 10 perc)');

  // 2. IDO-28, Új játék kérdés-ága: 6 perc a kérdésnél, Mégse, 1 perc játék → +60 mp
  await beallitas(page); await page.locator('.reteg button', { hasText: 'Új játék' }).tap();
  await page.locator('[data-teszt="szorzas"]').waitFor();
  await fut(page, 360_000);
  const u1 = await mp(page);
  await page.locator('.mv-szulokerdes button', { hasText: F.szuloKerdes.megse }).tap();
  await fut(page, 60_000);
  const u2 = await mp(page);
  eredmeny.ido28UjJatek = { kerdesElott: m3, kerdesUtan: u1, mintaPercJatekUtan: u2 };
  kozel(u1, m3, 'IDO-28 Új játék: a kérdésnél töltött 6 perc után'); kozel(u2, m3 + 60, 'IDO-28 Új játék: Mégse + 1 perc után');
  await ctx.close();

  // 3. UNN-04: két gyors érintés az első „Tovább”-on → egy lépés (a második, még nem látott elem marad)
  ({ ctx, page } = await oldal());
  await betolt(page, HAL({ hirnev: 50, latott: ['szint-1', 'szint-2'], fugg: [{ t: 'szint', n: 3 }, { t: 'jelenet', id: 'szint-3' }] }), ADAT());
  await page.locator('[data-unnep="szint"]').waitFor();
  await fut(page, 1000);
  const box = await page.locator('[data-teszt="unnep-tovabb"]').boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.touchscreen.tap(x, y); await page.touchscreen.tap(x, y);
  await fut(page, 100);
  const f1 = (await page.evaluate(() => window.__tt.allapot())).fugg;
  const lathatoJelenet = await page.locator('[data-unnep="jelenet"]').count();
  await fut(page, 700);
  if (await page.locator('[data-teszt="unnep-tovabb"]').count()) await page.locator('[data-teszt="unnep-tovabb"]').tap();
  await fut(page, 100);
  const f2 = (await page.evaluate(() => window.__tt.allapot())).fugg;
  eredmeny.unn04 = { duplaUtanFugg: f1, jelenetLathato: lathatoJelenet, vegen: f2 };
  if (f1.length !== 1 || f1[0]?.t !== 'jelenet' || lathatoJelenet !== 1) hibak.push(`UNN-04: a dupla érintés után ${JSON.stringify(f1)} maradt (elvárt: a jelenet), látható jelenet: ${lathatoJelenet}`);
  if (f2.length) hibak.push(`UNN-04: a végén nem ürült ki: ${JSON.stringify(f2)}`);
  await ctx.close();

  // 4. Az adatkulcs storage eseménye: a lezáró (perc-korlát elérve) eltűnik, ha egy másik lap +15 percet ír
  ({ ctx, page } = await oldal());
  await betolt(page, HAL(), ADAT(KORLAT_PERC(10, { [MA]: [1, 700, 0] })));
  await page.locator('[data-teszt="lezaro"]').waitFor();
  const masik = await ctx.newPage();
  await masik.goto(`${srv.url}/`);
  await masik.evaluate(([k, ma]) => { const a = JSON.parse(localStorage.getItem(k)); a.felold = { nap: ma, db: 0, perc: 15 }; localStorage.setItem(k, JSON.stringify(a)); }, [ADAT_KULCS, MA]);
  let eltunt = true;
  try { await page.locator('[data-teszt="lezaro"]').waitFor({ state: 'detached', timeout: 3000 }); } catch { eltunt = false; }
  eredmeny.storage = { lezaroEltunt: eltunt };
  if (!eltunt) hibak.push('storage: a másik lap feloldása után a lezáró nem tűnt el');
  await ctx.close();
} catch (e) { hibak.push(`teszthiba: ${e.message.split('\n')[0]}`); }
console.log(JSON.stringify({ bongeszo: BNEV, eredmeny, hibak }, null, 1));
await b.close(); await srv.close();
process.exit(hibak.length ? 1 : 0);
