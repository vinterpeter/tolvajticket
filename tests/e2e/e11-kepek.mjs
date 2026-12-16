// E11 bizonyíték-képek a kiadott buildön (dist/web): küldetés-részlet a Nagy kihívás kapcsolóval, fejléc ranggal (Titkos ügynök,
// Mesterügynök), szintlépés-ünneplés ranggal, „Új csillag” ünneplés, Fejlődésem tippekkel (üres és részleges állapot, koppintás a
// kiemelt küldetésre), lezáró képernyő Mai jelentéssel; iPad mini fekvő és álló. Álórával (2026-12-14 10:00).
// Ellenőrzi: 44 × 44 érintési felület, vízszintes kilógás, „undefined / NaN” a szövegben, a rang nem tördel, 37 különböző data-jelveny
// a Jelvényfalon, a forgó réteg ≤ 150vmax és véges forgású, a részlet háttér-koppintása 300 ms előtt nem zár; külső kérés, konzolhiba.
// Használat: node tests/e2e/e11-kepek.mjs [képmappa]
import { chromium, devices } from '/opt/homebrew/lib/node_modules/playwright/index.mjs';
import { mkdirSync } from 'node:fs';
import { indit } from './szerver.mjs';
import * as S from '../../src/state.js';
import { szerializal } from '../../src/mentes.js';
import { ujAdat, szerializalAdat } from '../../src/adat.js';
import { KULCS, ADAT_KULCS } from '../../src/tarolo.js';

const KEPEK = process.argv[2] ?? new URL('../../../../fejlesztes/tolvajticket-motivacios-atdolgozas-visszaszerzo-ugynokseg/bizonyitekok/e11-kepek/', import.meta.url).pathname;
mkdirSync(KEPEK, { recursive: true });
const MOST = new Date(2026, 11, 14, 10, 0, 0).getTime();
const MA = '2026-12-14';
const srv = await indit(new URL('../../dist/web/', import.meta.url).pathname);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hibak = [], kulso = [], kepek = [], eredmeny = {};

const sorok = (...elemek) => { const s = [0, 1, 2, 3].map(() => [0, 0, 0, 0, 0, 0, 0]); for (const [f, o, d] of elemek) s[f][o] += d; return s; };
const tiszta = f => [[f, 0, 1], [f, 1, 1], [f, 5, 40]];
const ADAT = (fel = {}) => szerializalAdat({ ...ujAdat(), atallva: true, sziv: MOST, ...fel });
const HAL = (fel = {}) => szerializal({ ...S.ujAllas(4242), penz: 9000, hirnev: 60, keszek: ['TT-101', 'TT-102', 'TT-201', 'TT-202'], eszkozok: ['jelzavaro'], ruhak: ['kapucnis'],
  jelvenyek: { 'teljesitve-1': 'korabban', 'eszrevetlen-1': 'korabban', 'kulcsminta-bronz': '2026-12-12' }, szamlalok: { kulcsminta: 7, szampar: 3 },
  latott: ['szint-1', 'szint-2', 'szint-3'], fugg: [], ...fel });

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
const kep = async (page, nev, var_ = 300) => { if (var_) await page.waitForTimeout(var_); await page.screenshot({ path: `${KEPEK}/${nev}.png` }); kepek.push(`${nev}.png`); };
const tovabb = async page => { await page.waitForTimeout(650); await page.locator('[data-teszt="unnep-tovabb"]').tap(); };
const ful = (page, k) => page.locator(`[data-ful="${k}"]`).tap();
async function meret(page, hol) {
  const kicsi = await page.evaluate(() => [...document.querySelectorAll('button, [role="button"], [role="switch"], a[href]')].filter(e => e.offsetParent !== null)
    .map(e => ({ t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), ...e.getBoundingClientRect().toJSON() })).filter(r => r.width < 44 || r.height < 44));
  if (kicsi.length) hibak.push(`${hol}: 44 px alatti érintési felület: ${JSON.stringify(kicsi.map(k => `${k.t} ${Math.round(k.width)}×${Math.round(k.height)}`))}`);
}
async function kilog(page, hol) {
  const r = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.offsetParent !== null && !e.closest('svg, .oldalsav')
    && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className?.baseVal ?? e.className ?? e.tagName).slice(0, 5));
  if (r.length) hibak.push(`${hol}: kilóg jobbra: ${r.join(', ')}`);
}
async function szoveg(page, hol) {
  const t = await page.evaluate(() => document.body.innerText);
  if (/undefined|NaN|\[object|null\b/.test(t)) hibak.push(`${hol}: „undefined / NaN / null” a szövegben`);
}
/** A rang egy sorban, nem vágódik le (scrollWidth ≤ clientWidth), a fejléc nem lóg ki. */
async function rangEllenoriz(page, vart, hol) {
  const r = await page.locator('[data-teszt="rang"]').evaluate(e => ({ t: e.textContent, h: e.getBoundingClientRect().height, sw: e.scrollWidth, cw: e.clientWidth, lh: parseFloat(getComputedStyle(e).lineHeight) || 20,
    right: e.getBoundingClientRect().right, w: innerWidth }));
  if (r.t !== vart) hibak.push(`${hol}: rang „${r.t}”, várt „${vart}”`);
  if (r.h > r.lh * 1.5) hibak.push(`${hol}: a rang két sorba tört (${r.h} px)`);
  if (r.sw > r.cw + 1 || r.right > r.w) hibak.push(`${hol}: a rang kilóg / levágódik`);
  const sz = await page.locator('[data-teszt="szint"]').textContent();
  eredmeny[hol] = `${r.t} / ${sz}`;
}

try {
  for (const [nezet, elo] of [['iPad Mini landscape', ''], ['iPad Mini', 'allo-']]) {
    const tag = elo ? 'álló' : 'fekvő';
    // 1. Küldetés-részlet a Nagy kihívás kapcsolóval (3. szint, Jelzavaróval; TT-301): kapcsoló ki, be; elfogadás → munka.kihivas
    let { ctx, page } = await oldal(nezet);
    await betolt(page, HAL());
    await page.locator('.oszlopok [data-ticket="TT-301"]').tap();
    await page.locator('[data-teszt="kihivas"]').waitFor();
    await kep(page, `${elo}01-reszlet-kihivas-ki`); await meret(page, `${tag} részlet`); await kilog(page, `${tag} részlet`); await szoveg(page, `${tag} részlet`);
    const bb = await page.locator('[data-teszt="kihivas"]').boundingBox();
    if (!bb || bb.width < 44 || bb.height < 44) hibak.push(`${tag}: a kapcsoló kisebb 44 × 44-nél (${JSON.stringify(bb)})`);
    if ((await page.locator('[data-teszt="kihivas"]').getAttribute('aria-checked')) !== 'false') hibak.push(`${tag}: a kapcsoló alapból nem ki`);
    if (!(await page.locator('.kihivas-figy').innerText()).includes('Nehezebb lesz, és a hiba itt is gyanús.')) hibak.push(`${tag}: nincs figyelmeztető mondat`);
    await page.locator('[data-teszt="kihivas"]').tap();
    if ((await page.locator('[data-teszt="kihivas"]').getAttribute('aria-checked')) !== 'true') hibak.push(`${tag}: a kapcsoló nem kapcsolt be`);
    await kep(page, `${elo}02-reszlet-kihivas-be`);
    await page.locator('[data-teszt="elfogadom"]').tap();
    await page.waitForTimeout(400);
    const munka = await page.evaluate(() => window.__tt.allapot().munka);
    if (munka?.kihivas !== true) hibak.push(`${tag}: elfogadás után munka.kihivas = ${munka?.kihivas}`);
    await ctx.close();

    // 1b. rejtett kapcsoló: Bankfiók, minden nem „nagyon nehéz” pont 3 (KIH-22 a)
    ({ ctx, page } = await oldal(nezet));
    const modell = { aramkor: { e: 1, ablak: '' }, kulcsminta: { e: 0, ablak: '' }, allkep: { e: 1, ablak: '' }, fajlkereso: { e: 1, ablak: '' } };
    await betolt(page, HAL({ hirnev: 270, eszkozok: ['drotvago', 'fenykepes-tabla', 'hackerlaptop'], latott: ['szint-1', 'szint-2', 'szint-3', 'szint-4', 'szint-5', 'szint-6'] }), ADAT({ modell }));
    await page.locator('.oszlopok [data-ticket="TT-601"]').tap();
    await page.locator('[data-teszt="elfogadom"]').waitFor();
    if (await page.locator('[data-teszt="kihivas"]').count() || await page.locator('.kihivas-figy').count()) hibak.push(`${tag}: a kapcsoló látszik, pedig minden pont 3 (KIH-22 a)`);
    await kep(page, `${elo}03-reszlet-kihivas-rejtett`);
    await ctx.close();

    // 2. Fejléc ranggal: Titkos ügynök (100) és Mesterügynök (170)
    for (const [hirnev, rang, nev] of [[100, 'Titkos ügynök', 'titkos-ugynok'], [170, 'Mesterügynök', 'mesterugynok']]) {
      ({ ctx, page } = await oldal(nezet));
      await betolt(page, HAL({ hirnev, latott: ['szint-1', 'szint-2', 'szint-3', 'szint-4', 'szint-5'] }));
      await page.locator('[data-teszt="rang"]').waitFor();
      await rangEllenoriz(page, rang, `${tag} fejléc ${rang}`); await kilog(page, `${tag} fejléc ${rang}`); await meret(page, `${tag} fejléc`);
      await kep(page, `${elo}04-fejlec-${nev}`);
      await ctx.close();
    }

    // 3. Szintlépés-ünneplés ranggal (5. szint: Mesterügynök), utána „Új csillag” (jelvények mögött)
    ({ ctx, page } = await oldal(nezet));
    const stat = { kulcsminta: sorok(...tiszta(2)), szampar: sorok(...tiszta(1)), zoldhullam: sorok(...tiszta(0)) };
    await betolt(page, HAL({ hirnev: 170, latott: ['szint-1', 'szint-2', 'szint-3', 'szint-4', 'szint-5'],
      fugg: [{ t: 'szint', n: 5 }, { t: 'jelvenyek', ids: ['kulcsminta-ezust', 'teljesitve-5'] }, { t: 'csillagok', ids: ['kulcsminta', 'szampar', 'zoldhullam'] }] }), ADAT({ stat }));
    await page.locator('[data-unnep="szint"]').waitFor();
    const uc = await page.locator('[data-teszt="unnep-rang"]').textContent();
    if (uc !== 'Mesterügynök') hibak.push(`${tag} szintlépés: a cím „${uc}”`);
    const ucBox = await page.locator('[data-teszt="unnep-rang"]').evaluate(e => ({ sw: e.scrollWidth, cw: e.clientWidth, r: e.getBoundingClientRect().right, w: innerWidth }));
    if (ucBox.r > ucBox.w) hibak.push(`${tag} szintlépés: a rang kilóg`);
    await kep(page, `${elo}05-szintlepes-rang`, 1400); await kilog(page, `${tag} szintlépés`); await meret(page, `${tag} szintlépés`); await szoveg(page, `${tag} szintlépés`);
    // a jelvények és az „Új csillag” egy képernyőn, egy „Tovább”-bal (CSIL-08)
    await tovabb(page); await page.locator('[data-unnep="jelvenyek"]').waitFor();
    await kep(page, `${elo}06-jelvenyek-es-uj-csillag`, 2200); await kilog(page, `${tag} jelvények + új csillag`); await meret(page, `${tag} jelvények + új csillag`); await szoveg(page, `${tag} jelvények + új csillag`);
    const egy = await page.locator('[data-unnep="jelvenyek"]').innerText();
    for (const v of ['Új jelvényeket szereztél!', 'Új csillag!', 'Minták']) if (!egy.includes(v)) hibak.push(`${tag} jelvények + új csillag: hiányzik „${v}”`);
    await tovabb(page); await page.waitForTimeout(400);
    if (await page.locator('[data-unnep]').count()) hibak.push(`${tag}: a „Tovább” után még van ünneplés`);
    const maradt = await page.evaluate(() => window.__tt.allapot().fugg);
    if (maradt.length) hibak.push(`${tag}: a függő sor nem ürült: ${JSON.stringify(maradt)}`);
    await ctx.close();

    // 3b. Csak „Új csillag” (pl. Feladom után): önálló képernyő
    ({ ctx, page } = await oldal(nezet));
    await betolt(page, HAL({ fugg: [{ t: 'csillagok', ids: ['kulcsminta', 'szampar', 'zoldhullam'] }] }), ADAT({ stat }));
    await page.locator('[data-unnep="csillagok"]').waitFor();
    await kep(page, `${elo}07-uj-csillag`, 2000); await kilog(page, `${tag} új csillag`); await meret(page, `${tag} új csillag`); await szoveg(page, `${tag} új csillag`);
    const cs = await page.locator('[data-unnep="csillagok"]').innerText();
    for (const v of ['Új csillag!', 'Minták', 'Már tudod: tükörkép, fordított sorrendben.', 'Összeadás-kivonás', 'Már tudod: összeadás 20-ig.', 'Ok és okozat', 'Már tudod: egy lépés előre gondolva.'])
      if (!cs.includes(v)) hibak.push(`${tag} új csillag: hiányzik „${v}”`);
    const cimkek = await page.locator('[data-unnep="csillagok"] .mv-csillagok').evaluateAll(es => es.map(e => e.getAttribute('aria-label')));
    if (JSON.stringify(cimkek) !== JSON.stringify(['3 csillag a 4-ből', '2 csillag a 4-ből', '1 csillag a 4-ből'])) hibak.push(`${tag} új csillag: csillagok ${JSON.stringify(cimkek)}`);
    // Mellék: a forgó réteg mérete és a forgás véges
    const forog = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.mv-unnep-reteg'), '::before'); return { w: parseFloat(s.width), it: s.animationIterationCount, vmax: Math.max(innerWidth, innerHeight) }; });
    if (forog.w > 1.5 * forog.vmax + 1) hibak.push(`${tag}: a forgó réteg ${forog.w} px > 150vmax`);
    if (forog.it === 'infinite') hibak.push(`${tag}: a forgás végtelen`);
    eredmeny[`${tag} forgó réteg`] = `${Math.round(forog.w)} px (vmax ${forog.vmax}), ismétlés: ${forog.it}`;
    await tovabb(page);
    await ctx.close();

    // 4. Fejlődésem: üres állapot (fejléc + 8 tipp) 1. szinten; koppintás a minták tippjére → Munkák, kiemelt K-101
    ({ ctx, page } = await oldal(nezet));
    await betolt(page, HAL({ hirnev: 0, keszek: [], eszkozok: [], jelvenyek: {}, szamlalok: {}, latott: ['szint-1'] }));
    await ful(page, 'fejlodesem'); await page.locator('.mv-kepessegek').waitFor();
    await kep(page, `${elo}08-fejlodesem-ures`); await kilog(page, `${tag} Fejlődésem üres`); await meret(page, `${tag} Fejlődésem üres`); await szoveg(page, `${tag} Fejlődésem üres`);
    if (!(await page.locator('[data-teszt="tipp-fejlec"]').count())) hibak.push(`${tag}: üres Fejlődésem fejléc nélkül`);
    const tippDb = await page.locator('.mv-kep-szoveg.mv-tipp').count();
    if (tippDb !== 8) hibak.push(`${tag}: üres Fejlődésem ${tippDb} tipp-sorral`);
    const gombok = await page.locator('button.mv-tipp-gomb').evaluateAll(es => es.map(e => e.dataset.kepesseg).sort());
    if (JSON.stringify(gombok) !== JSON.stringify(['kulcsminta', 'szampar'])) hibak.push(`${tag}: koppintható tippek ${JSON.stringify(gombok)}`);
    if (await page.locator('[data-tipp="szinten"] button, button[data-tipp="szinten"], button[data-tipp="kell"]').count()) hibak.push(`${tag}: nem koppintható tipp gombként`);
    await page.locator('button.mv-tipp-gomb[data-kepesseg="kulcsminta"]').tap();
    await page.locator('[data-kiemelt="1"]').waitFor();
    const kiem = await page.locator('[data-kiemelt="1"]').evaluate(e => ({ id: e.dataset.ticket, latszik: (() => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })() }));
    if (kiem.id !== 'TT-101' || !kiem.latszik) hibak.push(`${tag}: kiemelt ${JSON.stringify(kiem)}`);
    await kep(page, `${elo}09-munkak-kiemelt`);
    await ctx.close();

    // 4b. Fejlődésem részleges: 3. szint, eszköz nélkül; néhány csillag; „kell hozzá” és „szinten nyílik” változat
    ({ ctx, page } = await oldal(nezet));
    await betolt(page, HAL({ eszkozok: [] }), ADAT({ stat: { kulcsminta: sorok(...tiszta(1)), szampar: sorok([0, 0, 1], [0, 2, 1]), aramkor: sorok(...tiszta(0)) } }));
    await ful(page, 'fejlodesem'); await page.locator('.mv-kepessegek').waitFor();
    await kep(page, `${elo}10-fejlodesem-tippek`); await kilog(page, `${tag} Fejlődésem tippek`); await meret(page, `${tag} Fejlődésem tippek`); await szoveg(page, `${tag} Fejlődésem tippek`);
    const t = await page.locator('.mv-kepessegek').innerText();
    for (const v of ['Itt találkozol vele: Sportos bandakocsi – kell hozzá: Jelzavaró', 'Itt találkozol vele: Fedőbolt – a 4. szinten nyílik', 'Itt találkozol vele: Csillogó rejtekhely – az 5. szinten nyílik', 'Gyakorlod: összeadás és kivonás.'])
      if (!t.includes(v)) hibak.push(`${tag} Fejlődésem tippek: hiányzik „${v}”`);
    if (await page.locator('[data-teszt="tipp-fejlec"]').count()) hibak.push(`${tag}: részleges Fejlődésemnél is van fejléc`);
    await ctx.close();

    // 5. Lezáró képernyő Mai jelentéssel (perc-korlát elérve; ma 3 + 1 küldetés, 2 mai jelvény)
    ({ ctx, page } = await oldal(nezet));
    await betolt(page, HAL({ jelvenyek: { 'teljesitve-1': 'korabban', 'kulcsminta-bronz': MA, 'teljesitve-3': MA } }),
      ADAT({ korlat: { mod: 'perc', ertek: 10, nap: '2026-12-01' }, napi: { [MA]: [3, 600, 1] } }));
    await page.locator('[data-teszt="lezaro"]').waitFor();
    await kep(page, `${elo}11-lezaro-mai-jelentes`); await kilog(page, `${tag} lezáró`); await meret(page, `${tag} lezáró`); await szoveg(page, `${tag} lezáró`);
    const jel = await page.locator('[data-teszt="mai-jelentes"]').innerText();
    for (const v of ['Ma 4 küldetést fejeztél be.', '2 új jelvényt szereztél.']) if (!jel.includes(v)) hibak.push(`${tag} lezáró: hiányzik „${v}”`);
    eredmeny[`${tag} Mai jelentés`] = jel.replace(/\n+/g, ' | ');
    await ctx.close();
  }

  // 6. Jelvényfal: 37 különböző data-jelveny; részlet háttér-koppintás 300 ms előtt nem zár, utána igen
  const { ctx, page } = await oldal();
  await betolt(page, HAL());
  await ful(page, 'jelvenyfal'); await page.locator('.mv-fal').waitFor();
  const idk = await page.locator('.mv-fal [data-jelveny]').evaluateAll(es => es.map(e => e.dataset.jelveny));
  eredmeny['Jelvényfal data-jelveny'] = `${idk.length} csempe, ${new Set(idk).size} különböző`;
  if (idk.length !== 37 || new Set(idk).size !== 37) hibak.push(`Jelvényfal: ${idk.length} csempe, ${new Set(idk).size} különböző (37 kell)`);
  await page.locator('.tartalom').evaluate(e => e.scrollTo(0, e.scrollHeight));
  await kep(page, '12-jelvenyfal-helyszin-polc');
  await page.locator('.mv-hely-oszlopok [data-jelveny="teljesitve-1"]').tap();
  await page.locator('[data-teszt="jelveny-reszlet"]').waitFor();
  await page.mouse.click(8, 8); // azonnal (≤ 300 ms): nem zár
  const korai = await page.locator('[data-teszt="jelveny-reszlet"]').count();
  await page.waitForTimeout(350);
  await page.mouse.click(8, 8);
  const keso = await page.locator('[data-teszt="jelveny-reszlet"]').count();
  eredmeny['részlet háttér-koppintás'] = `azonnal: ${korai ? 'nyitva marad' : 'bezárt'}; 350 ms után: ${keso ? 'nyitva' : 'bezárt'}`;
  if (!korai) hibak.push('a részlet a megnyitás utáni azonnali háttér-koppintásra bezárt');
  if (keso) hibak.push('a részlet 350 ms után sem zár a háttérre koppintva');
  await ctx.close();
} catch (e) { hibak.push(`teszthiba: ${e.message.split('\n')[0]}`); }
console.log(JSON.stringify({ kepek, eredmeny, hibak, kulso }, null, 1));
await b.close(); await srv.close();
process.exit(hibak.length || kulso.length ? 1 : 0);
