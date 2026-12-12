// Feladvány-felületek böngészős próbája (Playwright, Chromium + WebKit, iPad Mini fekvő/álló, érintés).
// Futtatás: helyi szerver a kódmappa gyökerén, majd: node tools/feladvany-proba-e2e.mjs http://127.0.0.1:PORT [képmappa]
// Minden típust megnyit, a gépi megoldó (megold()) lépéseit érintéssel végigkoppintja, képet ment, konzolhibát és
// 48 pontnál kisebb érintési célt keres.
import { chromium, webkit, devices } from '/opt/homebrew/lib/node_modules/playwright/index.mjs';
import { mkdirSync } from 'node:fs';

const ALAP = process.argv[2] ?? 'http://127.0.0.1:8731';
const KEPEK = process.argv[3] ?? './bizonyitekok';
mkdirSync(KEPEK, { recursive: true });
const TIPUSOK = ['kulcsminta', 'szampar', 'aramkor', 'robot', 'allkep', 'fajlkereso', 'kodfejto', 'zoldhullam'];
const hibak = [];
let sikerek = 0;

async function indit(page, { tipus, fokozat, automata = false }) {
  await page.goto(`${ALAP}/tools/feladvany-proba.html`);
  await page.locator(`[data-tipus="${tipus}"]`).tap();
  await page.locator(`[data-fokozat="${fokozat}"]`).tap();
  await page.locator(`[data-automata="${automata}"]`).tap();
  await page.locator('#indit').tap();
  await page.locator('.mj-reteg').waitFor();
}

// a feladvány és a megoldó lépései a böngészőben, ugyanabból a magból, amit a próbaoldal használt
const megoldas = page => page.evaluate(async () => {
  const { feladvany } = await import('/src/puzzles/futtato.js');
  const { TIPUSOK } = await import('/src/puzzles/index.js');
  const p = window.__proba, M = TIPUSOK[p.tipus];
  const f = feladvany(M, p.fokozat, p.mag, null, p.opciok);
  return { f, lepesek: M.megold(f), kezdo: M.kezdoAllapot(f) };
});

async function kitolt(page, tipus, { f, lepesek, kezdo }) {
  const tap = sel => page.locator(sel).first().tap();
  if (tipus === 'kulcsminta') {
    const lyuk = f.csapok.flatMap((c, i) => (c === null ? [i] : []));
    for (const [k, v] of lepesek[0].entries()) for (let t = 0; t < v; t++) await tap(`[data-csap="${lyuk[k]}"][data-irany="fel"]`);
  } else if (tipus === 'szampar') {
    return async () => { for (const { bal, jobb } of lepesek) { await tap(`[data-oldal="bal"][data-i="${bal}"]`); await tap(`[data-oldal="jobb"][data-i="${jobb}"]`); } };
  } else if (tipus === 'aramkor') {
    for (const [i, g] of lepesek[0].forg.entries()) for (let t = 0; t < (g - kezdo.forg[i] + 4) % 4; t++) await tap(`.mj-darab[data-i="${i}"]`);
  } else if (tipus === 'robot') {
    for (const p of lepesek[0].program) {
      if (typeof p === 'object') { await tap(`[data-irany="${p.irany}"]`); await tap(`[data-ismet="${p.ismet}"]`); } else await tap(`[data-irany="${p}"]`);
    }
  } else if (tipus === 'allkep') {
    return () => tap(`.mj-foto[data-i="${lepesek[0].index}"]`);
  } else if (tipus === 'fajlkereso') {
    for (const id of lepesek[0].kijelolt) await tap(`.mj-fajlkartya[data-id="${id}"]`);
  } else if (tipus === 'kodfejto') {
    for (const [i, v] of lepesek[0].kod.entries()) for (let t = 0; t < v; t++) await tap(`[data-tarcsa="${i}"][data-irany="fel"]`);
  } else if (tipus === 'zoldhullam') {
    for (const i of lepesek[0].kapcsolasok) await tap(`.mj-lampa[data-i="${i}"]`);
  }
  return () => tap('.mj-kuld');
}

// minden látható gomb legalább 48×48 CSS-pont, és semmi nem lóg ki a képernyőből
const meretek = page => page.evaluate(() => {
  const ki = [];
  const vw = innerWidth, vh = innerHeight;
  for (const b of document.querySelectorAll('#gyoker button')) {
    const r = b.getBoundingClientRect();
    if (!r.width) continue;
    if (r.width < 47.5 || r.height < 47.5) ki.push(`kicsi: ${b.className} ${b.textContent || b.getAttribute('aria-label')} ${Math.round(r.width)}×${Math.round(r.height)}`);
    if (r.right > vw + 1 || r.bottom > vh + 1 || r.left < -1 || r.top < -1) ki.push(`kilóg: ${b.className} ${b.textContent || b.getAttribute('aria-label')} (${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)})`);
  }
  return ki;
});

async function eredmeny(page) {
  await page.waitForFunction(() => window.__proba?.eredmeny, null, { timeout: 15000 });
  return page.evaluate(() => window.__proba.eredmeny);
}

for (const [bNev, bTipus] of [['webkit', webkit], ['chromium', chromium]]) {
  const bongeszo = await bTipus.launch();
  for (const [tajNev, eszkoz] of [['fekvo', devices['iPad Mini landscape']], ['allo', devices['iPad Mini']]]) {
    const ctx = await bongeszo.newContext({ ...eszkoz });
    const page = await ctx.newPage();
    const jel = `${bNev}/${tajNev}`;
    page.on('console', m => { if (m.type() === 'error') hibak.push(`${jel} konzol: ${m.text()}`); });
    page.on('pageerror', e => hibak.push(`${jel} oldalhiba: ${e.message}`));
    for (const tipus of TIPUSOK) {
      const fokozat = tajNev === 'allo' || tipus === 'kodfejto' ? 3 : 2;
      await indit(page, { tipus, fokozat });
      await page.waitForTimeout(400);
      if (bNev === 'webkit') await page.screenshot({ path: `${KEPEK}/${tipus}-${tajNev}.png` });
      for (const m of await meretek(page)) hibak.push(`${jel} ${tipus}: ${m}`);
      const kuld = await kitolt(page, tipus, await megoldas(page));
      if (bNev === 'webkit' && tajNev === 'fekvo') await page.screenshot({ path: `${KEPEK}/${tipus}-${tajNev}-kitoltve.png` });
      await kuld();
      if (tipus === 'robot') await page.waitForTimeout(200);
      if (bNev === 'webkit' && tajNev === 'fekvo' && tipus === 'szampar') { await page.waitForSelector('.mj-kesz'); await page.screenshot({ path: `${KEPEK}/kesz-visszajelzes.png` }); }
      const r = await eredmeny(page).catch(async () => {
        await page.screenshot({ path: `${KEPEK}/HIBA-${bNev}-${tajNev}-${tipus}.png` });
        return { siker: false, allas: await page.evaluate(() => JSON.stringify(window.__proba)) };
      });
      if (!r.siker) hibak.push(`${jel} ${tipus}: nem sikerült végigoldani (${JSON.stringify(r)})`);
      else sikerek++;
      if (await page.locator('.mj-reteg').count()) hibak.push(`${jel} ${tipus}: a réteg nem tűnt el`);
    }

    // rossz válasz kétszer: rázkódás, majd „Ezt már próbáltad”
    await indit(page, { tipus: 'kodfejto', fokozat: 0 });
    await page.locator('.mj-kuld').tap();
    await page.waitForFunction(() => window.__proba.probak.length === 1);
    await page.waitForTimeout(150);
    if (bNev === 'webkit' && tajNev === 'fekvo') await page.screenshot({ path: `${KEPEK}/hiba-visszajelzes.png` });
    await page.waitForTimeout(400);
    await page.locator('.mj-kuld').tap();
    await page.waitForTimeout(150);
    const felirat = await page.locator('.mj-felirat').textContent();
    if (felirat !== 'Ezt már próbáltad!') hibak.push(`${jel} ismételt válasz felirata: ${felirat}`);
    const n = await page.evaluate(() => window.__proba.probak.length);
    if (n !== 1) hibak.push(`${jel} ismételt válasz próbálkozásnak számított (${n})`);
    if (bNev === 'webkit' && tajNev === 'fekvo') await page.screenshot({ path: `${KEPEK}/ismetelt-valasz.png` });
    await page.locator('.mj-kilep').tap();
    const rk = await eredmeny(page);
    if (!rk.megszakitva) hibak.push(`${jel} kilépés nem megszakítás: ${JSON.stringify(rk)}`);

    // profi eszköz: választó, majd automatikus megoldás ≤ 3 mp
    await indit(page, { tipus: 'robot', fokozat: 3, automata: true });
    if (bNev === 'webkit' && tajNev === 'fekvo') await page.screenshot({ path: `${KEPEK}/profi-valaszto.png` });
    const t0 = Date.now();
    await page.getByRole('button', { name: 'Automatikusan' }).tap();
    const ra = await eredmeny(page);
    const ms = Date.now() - t0;
    if (!ra.siker) hibak.push(`${jel} automata: nem siker`);
    if (ms > 3000 + 1300 + 500) hibak.push(`${jel} automata túl lassú: ${ms} ms`);
    // „Kézzel csinálom”: az alap eszköz fokozatával indul, kézzel végigoldható
    await indit(page, { tipus: 'aramkor', fokozat: 3, automata: true });
    await page.getByRole('button', { name: 'Kézzel csinálom' }).tap();
    await page.locator('.mj-darab').first().waitFor();
    const kuldK = await kitolt(page, 'aramkor', await megoldas(page));
    const rz = await page.locator('.mj-riaszto').textContent();
    await kuldK();
    if (!(await eredmeny(page).catch(() => ({})))?.siker) hibak.push(`${jel} kézi mód: nem siker (${rz}, ${await page.evaluate(() => JSON.stringify(window.__proba))})`);
    await ctx.close();
  }
  await bongeszo.close();
}

console.log(`végigoldva: ${sikerek} / ${TIPUSOK.length * 4}`);
console.log(hibak.length ? `HIBÁK (${hibak.length}):\n${hibak.join('\n')}` : 'nincs hiba');
process.exit(hibak.length ? 1 : 0);
