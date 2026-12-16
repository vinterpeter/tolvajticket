// E12 – apró felületi hibák a játéktervezői review-ból (review-jatektervezo-fable.md 10. javaslat), a kiadott buildön (dist/web),
// iPad mini fekvő (1024×768) és álló (768×1024) nézetben, érintéssel. Álórával (2026-12-14 10:00).
// 1. Álló fejléc: a logó szövege helyett csak az ikon; fekvőben a teljes logó. Semmi nem csonkul (scrollWidth ≤ clientWidth minden
//    fejléc-elemre) és nem lóg ki a képernyőről.
// 2. Ruhatár-előnézet: (a) szoftveres WebGL-lel (SwiftShader) a 3D figura látszik, a kártya magassága nem nő magától;
//    (b) WebGL nélkül (a getContext felülírva: null) 2D tartalék a viselt ruhával, ruhacserére vált; (c) ha a renderelés hibát dob
//    (drawArrays/drawElements dob), 2D tartalék. Üres kártya soha, oldalhiba nélkül.
// 3. „Kész: …!” buborék: a következő feladvány rétegének megnyitásakor nem látszik a réteg fölött.
// Ellenőrzi még: 44 × 44 érintési felület, külső kérés, konzolhiba. Használat: node tests/e2e/e12-felulet.mjs [képmappa]
import { chromium, devices } from '/opt/homebrew/lib/node_modules/playwright/index.mjs';
import { mkdirSync } from 'node:fs';
import { indit } from './szerver.mjs';
import * as S from '../../src/state.js';
import { szerializal } from '../../src/mentes.js';
import { ujAdat, szerializalAdat } from '../../src/adat.js';
import { KULCS, ADAT_KULCS } from '../../src/tarolo.js';

const KEPEK = process.argv[2] ?? new URL('../../../../fejlesztes/tolvajticket-motivacios-atdolgozas-visszaszerzo-ugynokseg/bizonyitekok/e12-kepek/', import.meta.url).pathname;
mkdirSync(KEPEK, { recursive: true });
const MOST = new Date(2026, 11, 14, 10, 0, 0).getTime();
const srv = await indit(new URL('../../dist/web/', import.meta.url).pathname);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hibak = [], kulso = [], kepek = [], eredmeny = {};

const ADAT = () => szerializalAdat({ ...ujAdat(), atallva: true, sziv: MOST });
const HAL = (fel = {}) => szerializal({ ...S.ujAllas(4242), penz: 9000, hirnev: 60, keszek: ['TT-101', 'TT-102', 'TT-201', 'TT-202'], ruhak: ['kapucnis', 'bohoc'],
  latott: ['szint-1', 'szint-2', 'szint-3'], fugg: [], ...fel });

/** WebGL nélküli böngésző: minden webgl-kontextus kérése null (a 2d marad). */
const NINCS_WEBGL = () => {
  const o = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...x) { return /webgl/i.test(String(t)) ? null : o.call(this, t, ...x); };
  if (typeof OffscreenCanvas !== 'undefined') { const p = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (t, ...x) { return /webgl/i.test(String(t)) ? null : p.call(this, t, ...x); }; }
};
/** Minden létrehozott WebGL-kontextus nyilvántartása (review-kod-E12-1 S2: újrarajzoláskor a régi előnézet ne fusson tovább). */
const GL_SZAMLALO = () => {
  window.__glk = [];
  const o = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...x) { const c = o.call(this, t, ...x); if (c && /webgl/i.test(String(t)) && !window.__glk.includes(c)) window.__glk.push(c); return c; };
};
/** A kontextus létrejön, de a rajzolás hibát dob (pl. meghajtóhiba). */
const RAJZ_HIBA = () => {
  for (const P of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) {
    for (const m of ['drawArrays', 'drawElements']) P[m] = function () { throw new Error('teszt: a rajzolás hibát dob'); };
  }
};

async function oldal(nezet, kampo = null) {
  const ctx = await b.newContext({ ...devices[nezet] });
  await ctx.addInitScript(t => { window.__TOLVAJTICKET_TESZT__ = { kesz(api) { window.__tt = api; }, most: () => t }; }, MOST);
  if (kampo) await ctx.addInitScript(kampo);
  const page = await ctx.newPage();
  page.on('pageerror', e => hibak.push(`${nezet}: pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') hibak.push(`${nezet}: console: ${m.text().slice(0, 200)}`); });
  page.on('request', r => { if (!r.url().startsWith(srv.url) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) kulso.push(r.url()); });
  return { ctx, page };
}
async function betolt(page, haladas) {
  await page.goto(`${srv.url}/`);
  await page.evaluate(([k1, v1, k2, v2]) => { localStorage.clear(); localStorage.setItem(k1, v1); localStorage.setItem(k2, v2); }, [KULCS, haladas, ADAT_KULCS, ADAT()]);
  await page.reload();
  await page.locator('text=Kezdés').tap();
  await page.locator('text=Folytatás').tap();
}
const kep = async (page, nev, var_ = 300) => { if (var_) await page.waitForTimeout(var_); await page.screenshot({ path: `${KEPEK}/${nev}.png` }); kepek.push(`${nev}.png`); };
async function meret(page, hol) {
  const kicsi = await page.evaluate(() => [...document.querySelectorAll('button, [role="button"], [role="switch"], a[href]')].filter(e => e.offsetParent !== null)
    .map(e => ({ t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), ...e.getBoundingClientRect().toJSON() })).filter(r => r.width < 44 || r.height < 44));
  if (kicsi.length) hibak.push(`${hol}: 44 px alatti érintési felület: ${JSON.stringify(kicsi.map(k => `${k.t} ${Math.round(k.width)}×${Math.round(k.height)}`))}`);
}
/** A nem fehér képpontok aránya az elem belsejében (a keret és az árnyék nélkül), a képernyőképből. */
async function tartalom(page, sel) {
  const png = await page.locator(sel).screenshot({ scale: 'css' });
  return page.evaluate(async b64 => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const m = 16, w = c.width - 2 * m, h = c.height - 2 * m;
    if (w <= 0 || h <= 0) return 0;
    const d = x.getImageData(m, m, w, h).data;
    let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 215 || d[i + 1] < 215 || d[i + 2] < 215) n++;
    return n / (w * h);
  }, png.toString('base64'));
}

/** 1. Fejléc: álló nézetben csak az ikon, fekvőben a teljes logó; semmi nem csonkul és nem lóg ki. */
async function fejlec(page, allo, hol) {
  const r = await page.evaluate(() => {
    const f = document.querySelector('.felso');
    const lat = e => e && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().width > 0;
    const elemek = [f, ...f.querySelectorAll('*')].filter(e => e instanceof HTMLElement && (e === f || lat(e)));
    const csonk = elemek.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => `${e.className || e.tagName} (${e.scrollWidth} > ${e.clientWidth})`);
    const kilog = elemek.filter(e => e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1).map(e => e.className || e.tagName);
    const szoveg = f.querySelector('.logo .tt-cim');
    const ikon = f.querySelector('.logo .logo-ikon');
    return { csonk, kilog, szovegLat: lat(szoveg), szoveg: szoveg?.textContent ?? null, ikonLat: lat(ikon), w: innerWidth, h: innerHeight };
  });
  if (r.csonk.length) hibak.push(`${hol}: csonkuló fejléc-elem: ${r.csonk.join(', ')}`);
  if (r.kilog.length) hibak.push(`${hol}: kilógó fejléc-elem: ${r.kilog.join(', ')}`);
  if (!r.ikonLat) hibak.push(`${hol}: a logó ikonja nem látszik`);
  if (allo && r.szovegLat) hibak.push(`${hol}: álló nézetben a logó szövege látszik („${r.szoveg}”) – csak az ikon állhat`);
  if (!allo && !r.szovegLat) hibak.push(`${hol}: fekvő nézetben nem látszik a logó szövege`);
  eredmeny[hol] = { szovegLatszik: r.szovegLat, csonk: r.csonk.length, kilog: r.kilog.length };
}

/** 2. Ruhatár: az előnézet-kártya nem üres; a mód (3d / 2d) és a 2D tartalék ruhája. */
async function ruhatar(page, hol, { vart2d }) {
  await page.locator('[data-ful="ruhatar"]').tap();
  await page.locator('.elonezet').waitFor();
  await page.waitForTimeout(1500);
  const h1 = await page.locator('.elonezet').evaluate(e => e.getBoundingClientRect().height);
  await page.waitForTimeout(1500);
  const h2 = await page.locator('.elonezet').evaluate(e => e.getBoundingClientRect().height);
  if (Math.abs(h2 - h1) > 1) hibak.push(`${hol}: az előnézet-kártya magassága magától nő (${Math.round(h1)} → ${Math.round(h2)} px)`);
  const arany = await tartalom(page, '.elonezet');
  const mod = await page.locator('.elonezet').getAttribute('data-mod');
  const ketD = await page.locator('.elonezet [data-teszt="elonezet-2d"]').count();
  eredmeny[hol] = { mod, ketD, tartalom: Number(arany.toFixed(3)), magassag: [Math.round(h1), Math.round(h2)] };
  if (arany < 0.03) hibak.push(`${hol}: az előnézet-kártya üres (nem fehér képpont: ${(arany * 100).toFixed(1)} %)`);
  if (vart2d && !ketD) hibak.push(`${hol}: nincs 2D tartalék (data-teszt="elonezet-2d")`);
  if (vart2d && mod !== '2d') hibak.push(`${hol}: data-mod = ${mod}, várt: 2d`);
  if (!vart2d && mod !== '3d') hibak.push(`${hol}: data-mod = ${mod}, várt: 3d`);
  return arany;
}
async function ruhaCsere(page, hol, ruha) {
  await page.locator(`[data-ruha="${ruha}"] button`).tap();
  await page.waitForTimeout(800);
  const r = await page.locator('.elonezet [data-teszt="elonezet-2d"]').getAttribute('data-ruha').catch(() => null);
  if (r !== ruha) hibak.push(`${hol}: ruhacsere után a 2D rajz ruhája „${r}”, várt „${ruha}”`);
  const arany = await tartalom(page, '.elonezet');
  if (arany < 0.03) hibak.push(`${hol}: ruhacsere után üres az előnézet`);
}

// ---------- 3. buborék a következő feladvány fölött ----------
async function kitolt(page, tipus, { f, lepesek, kezdo }) {
  const tap = sel => page.locator(sel).first().tap();
  if (tipus === 'kulcsminta') {
    const lyuk = f.csapok.flatMap((c, i) => (c === null ? [i] : []));
    for (const [k, v] of lepesek[0].entries()) for (let t = 0; t < v; t++) await tap(`[data-csap="${lyuk[k]}"][data-irany="fel"]`);
  } else if (tipus === 'szampar') {
    for (const { bal, jobb } of lepesek) { await tap(`[data-oldal="bal"][data-i="${bal}"]`); await tap(`[data-oldal="jobb"][data-i="${jobb}"]`); }
    return;
  } else throw new Error(`nem várt feladvány: ${tipus}`);
  await tap('.mj-kuld');
}
async function buborek(page, hol) {
  await page.locator('.oszlopok [data-ticket="TT-101"]').tap();
  await page.locator('[data-teszt="elfogadom"]').tap();
  await page.locator('[data-pont]').first().waitFor();
  await page.waitForTimeout(800);
  // 1. pont (Zár): megoldás
  await page.locator('[data-allapot="nyitott"] [data-pont]').first().tap({ force: true });
  await page.locator('.mj-reteg').waitFor({ timeout: 4000 });
  const m = await page.evaluate(() => window.__tt.megoldas());
  await kitolt(page, m.f.tipus, m);
  await page.locator('.jelzes.tt-ok').waitFor({ timeout: 5000 });
  const szoveg = await page.locator('.jelzes').textContent();
  if (!/^Kész: .+!$/.test(szoveg ?? '')) hibak.push(`${hol}: a buborék szövege „${szoveg}”`);
  await page.locator('.mj-reteg').waitFor({ state: 'detached', timeout: 15000 });
  const t0 = Date.now();
  const elotte = await page.locator('.jelzes').count();
  // 2. pont (Bekötés): a feladvány réteg nyitása, amíg a „Kész” buborék még él
  await page.locator('[data-allapot="nyitott"] [data-pont]').first().tap({ force: true });
  await page.locator('.mj-reteg').waitFor({ timeout: 4000 });
  await page.waitForTimeout(100);
  const r = await page.evaluate(() => {
    const j = document.querySelector('.jelzes');
    if (!j) return { van: false };
    const bb = j.getBoundingClientRect();
    const felul = document.elementFromPoint(bb.left + bb.width / 2, bb.top + bb.height / 2);
    return { van: true, szoveg: j.textContent, felette: !!felul && j.contains(felul), z: getComputedStyle(j).zIndex };
  });
  const eltelt = Date.now() - t0;        // a buboréknak (3,2 s) még élnie kell: a képernyőkép lassú, ezért csak az ellenőrzés után készül
  eredmeny[hol] = { buborekANyitasElott: elotte > 0, msANyitasig: eltelt, ...r };
  if (!elotte) hibak.push(`${hol}: a reprodukció nem érvényes – a „Kész” buborék már a réteg nyitása előtt eltűnt`);
  if (r.van && r.felette) hibak.push(`${hol}: a „${r.szoveg}” buborék a következő feladvány rétege fölött látszik (z-index ${r.z})`);
  await kep(page, `${hol.startsWith('álló') ? 'allo-' : ''}05-kovetkezo-feladvany`, 0);
}

/** Egy szakasz: saját kontextus, saját hibakezelés – egy elbukó szakasz nem takarja el a többit. */
async function szakasz(nev, nezet, kampo, f) {
  const { ctx, page } = await oldal(nezet, kampo);
  try { await f(page); } catch (e) { hibak.push(`${nev}: kivétel: ${e.message.split('\n')[0]}`); } finally { await ctx.close().catch(() => {}); }
}
try {
  for (const [nezet, elo] of [['iPad Mini landscape', ''], ['iPad Mini', 'allo-']]) {
    const tag = elo ? 'álló' : 'fekvő';
    // 1. fejléc + 2a. Ruhatár szoftveres WebGL-lel
    await szakasz(`${tag} fejléc`, nezet, null, async page => {
      await betolt(page, HAL());
      await page.locator('[data-teszt="rang"]').waitFor();
      await fejlec(page, !!elo, `${tag} fejléc`); await meret(page, `${tag} fejléc`);
      await kep(page, `${elo}01-fejlec`);
      await ruhatar(page, `${tag} ruhatár (WebGL)`, { vart2d: false });
      await kep(page, `${elo}02-ruhatar-3d`, 0); await meret(page, `${tag} ruhatár`);
      await fejlec(page, !!elo, `${tag} fejléc (ruhatár)`);
    });
    // 2b. Ruhatár WebGL nélkül: 2D tartalék, ruhacsere
    await szakasz(`${tag} ruhatár (nincs WebGL)`, nezet, NINCS_WEBGL, async page => {
      await betolt(page, HAL());
      await ruhatar(page, `${tag} ruhatár (nincs WebGL)`, { vart2d: true });
      const r0 = await page.locator('.elonezet [data-teszt="elonezet-2d"]').getAttribute('data-ruha').catch(() => null);
      if (r0 !== 'kapucnis') hibak.push(`${tag} ruhatár (nincs WebGL): a 2D rajz ruhája „${r0}”, várt „kapucnis”`);
      await kep(page, `${elo}03a-ruhatar-2d-kapucnis`, 0);
      await ruhaCsere(page, `${tag} ruhatár (nincs WebGL)`, 'bohoc');
      await kep(page, `${elo}03b-ruhatar-2d-bohoc`, 0);
    });
    // 2d. Ruhatár WebGL-lel: ruhacserék (újrarajzolás) után legfeljebb egy élő WebGL-kontextus (review-kod-E12-1 S2)
    await szakasz(`${tag} ruhatár (kontextusok)`, nezet, GL_SZAMLALO, async page => {
      await betolt(page, HAL());
      await ruhatar(page, `${tag} ruhatár (kontextusok)`, { vart2d: false });
      for (const r of ['bohoc', 'kapucnis', 'bohoc']) { await page.locator(`[data-ruha="${r}"] button`).tap(); await page.waitForTimeout(400); }
      const elo_ = await page.evaluate(() => window.__glk.filter(c => !c.isContextLost()).length);
      eredmeny[`${tag} élő WebGL-kontextus 3 ruhacsere után`] = elo_;
      if (elo_ > 1) hibak.push(`${tag} ruhatár (kontextusok): 3 ruhacsere után ${elo_} élő WebGL-kontextus (legfeljebb 1)`);
    });
    // 2c. Ruhatár: a kontextus létrejön, de a renderelés hibát dob → 2D tartalék
    await szakasz(`${tag} ruhatár (renderhiba)`, nezet, RAJZ_HIBA, async page => {
      await betolt(page, HAL({ ruha: 'bohoc' }));
      await ruhatar(page, `${tag} ruhatár (renderhiba)`, { vart2d: true });
      const r1 = await page.locator('.elonezet [data-teszt="elonezet-2d"]').getAttribute('data-ruha').catch(() => null);
      if (r1 !== 'bohoc') hibak.push(`${tag} ruhatár (renderhiba): a 2D rajz ruhája „${r1}”, várt „bohoc”`);
      await kep(page, `${elo}03c-ruhatar-2d-renderhiba`, 0);
    });
    // 3. „Kész: …!” buborék és a következő feladvány rétege (TT-101: Zár → Bekötés)
    await szakasz(`${tag} buborék`, nezet, null, async page => {
      await betolt(page, HAL({ keszek: [], hirnev: 0, penz: 0, latott: ['szint-1'] }));
      await buborek(page, `${tag} buborék`);
    });
  }
} catch (e) {
  hibak.push(`kivétel: ${e.message.split('\n')[0]}`);
} finally {
  await b.close(); await srv.close();
}
console.log(JSON.stringify({ kepek, eredmeny, hibak, kulso }, null, 1));
console.log(hibak.length || kulso.length ? `PIROS: ${hibak.length} hiba, ${kulso.length} külső kérés` : 'ZÖLD');
process.exit(hibak.length || kulso.length ? 1 : 0);
