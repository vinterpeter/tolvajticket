// E8b – src/jelvenyfal.js (tiszta nézetmodell) és az ünneplés / képek forráskeresései. Szerződés: fejlesztes/tolvajticket-…/interfeszek.md „E8b” szakasz.
// Elvárt értékek kézzel (a 37 id, a küszöbök 5 / 15, a helyszínek típusai a src/data/helyszinek.js-ből), nem a forrásból számolva.
import { deepStrictEqual as eq, ok } from 'node:assert/strict';
import { haladas, deepFreeze } from './_motivacio.js';
import { kommentNelkul, SRC } from './_e8.js';

async function fal(...nevek) {
  let m;
  try { m = await import('../../src/jelvenyfal.js'); } catch (e) { throw new Error(`HIÁNYZIK: src/jelvenyfal.js nem tölthető be – ${e.message}`); }
  for (const n of nevek) if (m[n] === undefined) throw new Error(`HIÁNYZIK: src/jelvenyfal.js nem exportálja: ${n}`);
  return m;
}

const TIPUSOK = ['kulcsminta', 'szampar', 'aramkor', 'robot', 'allkep', 'fajlkereso', 'kodfejto', 'zoldhullam'];
const FOKOK = ['bronz', 'ezust', 'arany'];
const FELADVANY_POLCOK = TIPUSOK.map(t => FOKOK.map(f => `${t}-${f}`));
const HELYSZIN_POLC = [1, 2, 3, 4, 5, 6].map(i => `teljesitve-${i}`).concat([1, 2, 3, 4, 5, 6].map(i => `eszrevetlen-${i}`));
const POLCOK = [...FELADVANY_POLCOK, HELYSZIN_POLC, ['finale']];
const MIND = POLCOK.flat();
const NEV = { 1: 'Régi autó', 2: 'Átlagos autó', 3: 'Sportautó', 4: 'Kisbolt', 5: 'Ékszerbolt', 6: 'Bankfiók' };
const hely = (...fokok) => fokok.map(fok => ({ fok, nev: NEV[fok] }));

/** A JELVENY_POLCOK elemének id-listája: tömb, vagy az első tömb értékű mező (a polc alakját a szerződés nem rögzíti). */
function polcIdk(p) {
  if (Array.isArray(p)) return p.map(x => (typeof x === 'string' ? x : x.id));
  const t = Object.values(p).find(Array.isArray);
  if (!t) throw new Error('a polc nem tartalmaz id-tömböt');
  return t.map(x => (typeof x === 'string' ? x : x.id));
}
const polcLista = P => (Array.isArray(P) ? P : Object.values(P)).map(polcIdk);

const csempek = m => m.polcok.flatMap(p => p.csempek);
const csempe = (m, id) => csempek(m).find(c => c.id === id);

// ---------- JELVENY_POLCOK ----------

Deno.test('E8b-polcok: pontosan 10 polc, a 37 id mindegyike egyszer, a leírt sorrendben (8 feladvány-polc bronz–ezüst–arany, helyszín-polc, Finálé)', async () => {
  const { JELVENY_POLCOK } = await fal('JELVENY_POLCOK');
  const polcok = polcLista(JELVENY_POLCOK);
  eq(polcok.length, 10);
  eq(polcok, POLCOK);
  eq(polcok.flat().length, 37);
  eq(new Set(polcok.flat()).size, 37);
});

Deno.test('E8b-polcok: a polcok azonosítói / címei (ha vannak) szövegek, a címek nem üresek', async () => {
  const { JELVENY_POLCOK } = await fal('JELVENY_POLCOK');
  const lista = Array.isArray(JELVENY_POLCOK) ? JELVENY_POLCOK : Object.values(JELVENY_POLCOK);
  for (const p of lista) if (!Array.isArray(p) && 'cim' in p) ok(typeof p.cim === 'string' && p.cim.trim() !== '', `üres cím: ${JSON.stringify(p)}`);
});

// ---------- falModell ----------

Deno.test('E8b-fal: üres haladás – 10 polc, 37 csempe a polcok sorrendjében, egyik sem megvan, bronz „0 / 5”, ezüst „0 / 15”, arany és helyszín null, legkozelebb üres', async () => {
  const { falModell } = await fal('falModell');
  const m = falModell(haladas());
  eq(m.polcok.length, 10);
  eq(m.polcok.map(p => p.csempek.map(c => c.id)), POLCOK);
  for (const p of m.polcok) ok(typeof p.id === 'string' && typeof p.cim === 'string' && p.cim.trim() !== '', `polc id/cim: ${JSON.stringify([p.id, p.cim])}`);
  eq(new Set(m.polcok.map(p => p.id)).size, 10);
  eq(csempek(m).every(c => c.megvan === false), true);
  for (const t of TIPUSOK) {
    eq(csempe(m, `${t}-bronz`).szamlalo, '0 / 5');
    eq(csempe(m, `${t}-ezust`).szamlalo, '0 / 15');
    eq(csempe(m, `${t}-arany`).szamlalo, null);
    for (const f of FOKOK) { const c = csempe(m, `${t}-${f}`); eq([c.tipus, c.fok], [t, f]); }
  }
  for (const id of [...HELYSZIN_POLC, 'finale']) { const c = csempe(m, id); eq([c.szamlalo, c.tipus, c.fok], [null, null, null]); }
  eq(m.legkozelebb, []);
});

Deno.test('E8b-fal: vegyes állapot – megszerzett csempén a tárolt dátum vagy „korabban”, a számláló a meg nem szerzetteken; a kulcsok pontosan az alakot adják', async () => {
  const { falModell } = await fal('falModell');
  const h = haladas({
    jelvenyek: { 'kulcsminta-bronz': '2026-12-10', 'kulcsminta-ezust': 'korabban', 'teljesitve-2': '2026-12-12', 'eszrevetlen-1': 'korabban', finale: '2026-12-13' },
    szamlalok: { kulcsminta: 11, szampar: 4, aramkor: 14 },
  });
  const m = falModell(h);
  eq(csempe(m, 'kulcsminta-bronz').megvan, true);
  eq(csempe(m, 'kulcsminta-bronz').datum, '2026-12-10');
  eq(csempe(m, 'kulcsminta-ezust').megvan, true);
  eq(csempe(m, 'kulcsminta-ezust').datum, 'korabban');
  eq(csempe(m, 'teljesitve-2').datum, '2026-12-12');
  eq(csempe(m, 'eszrevetlen-1').datum, 'korabban');
  eq(csempe(m, 'finale').datum, '2026-12-13');
  eq(csempe(m, 'kulcsminta-arany').megvan, false);
  eq(csempe(m, 'szampar-bronz').szamlalo, '4 / 5');
  eq(csempe(m, 'szampar-bronz').megvan, false);
  eq(csempe(m, 'aramkor-bronz').szamlalo, '5 / 5'); // 14 db a bronz küszöbén vágva (a bronz nincs megszerezve)
  eq(csempe(m, 'aramkor-ezust').szamlalo, '14 / 15');
  eq(csempe(m, 'robot-bronz').szamlalo, '0 / 5'); // nincs számláló-kulcs → 0
  eq(csempe(m, 'teljesitve-1').megvan, false);
  eq(csempe(m, 'teljesitve-1').szamlalo, null);
  eq(csempe(m, 'aramkor-arany').szamlalo, null);
  for (const c of csempek(m)) eq(Object.keys(c).sort(), ['datum', 'fok', 'id', 'megvan', 'szamlalo', 'tipus']);
});

Deno.test('E8b-fal: ezüst számláló „11 / 15”, a küszöbön túli számláló az ezüstnél is vágva (20 → „15 / 15”)', async () => {
  const { falModell } = await fal('falModell');
  const m = falModell(haladas({ jelvenyek: { 'kulcsminta-bronz': 'korabban', 'szampar-bronz': 'korabban' }, szamlalok: { kulcsminta: 11, szampar: 20 } }));
  eq(csempe(m, 'kulcsminta-ezust').szamlalo, '11 / 15');
  eq(csempe(m, 'szampar-ezust').szamlalo, '15 / 15');
});

Deno.test('E8b-fal: legkozelebb – legfeljebb 3, a hiányzó darabszám szerint növekvő (a bronz 5-ig, az ezüst 15-ig számolva)', async () => {
  const { falModell } = await fal('falModell');
  const m = falModell(haladas({ szamlalok: { kulcsminta: 4, szampar: 3, aramkor: 1, robot: 2, allkep: 1 } }));
  eq(m.legkozelebb, ['kulcsminta-bronz', 'szampar-bronz', 'robot-bronz']);
});

Deno.test('E8b-fal: legkozelebb – egyenlő hiánynál a JELVENY_IDK sorrendje (ezüst és bronz vegyesen is)', async () => {
  const { falModell } = await fal('falModell');
  const m1 = falModell(haladas({ szamlalok: { aramkor: 1, allkep: 1, fajlkereso: 1, kodfejto: 1 } }));
  eq(m1.legkozelebb, ['aramkor-bronz', 'allkep-bronz', 'fajlkereso-bronz']);
  // kulcsminta ezüst: 15 − 11 = 4; szampar bronz: 5 − 1 = 4; robot bronz: 5 − 2 = 3 → robot elöl, aztán a JELVENY_IDK sorrend
  const m2 = falModell(haladas({ jelvenyek: { 'kulcsminta-bronz': 'korabban' }, szamlalok: { kulcsminta: 11, szampar: 1, robot: 2 } }));
  eq(m2.legkozelebb, ['robot-bronz', 'kulcsminta-ezust', 'szampar-bronz']);
});

Deno.test('E8b-fal: legkozelebb – n = 0 nem kerül be; kevesebb mint 3 jelölt esetén rövidebb; megszerzett nem kerül be; arany soha', async () => {
  const { falModell } = await fal('falModell');
  eq(falModell(haladas({ szamlalok: { kulcsminta: 0, szampar: 0 } })).legkozelebb, []);
  // típusonként csak a következő fokozat: bronz nélkül csak a bronz (az ezüst nem jelölt)
  eq(falModell(haladas({ szamlalok: { szampar: 2 } })).legkozelebb, ['szampar-bronz']);
  const m = falModell(haladas({ jelvenyek: { 'kulcsminta-bronz': '2026-12-01', 'szampar-bronz': 'korabban', 'szampar-ezust': 'korabban', 'szampar-arany': 'korabban' }, szamlalok: { kulcsminta: 14, szampar: 20, robot: 3 } }));
  eq(m.legkozelebb, ['kulcsminta-ezust', 'robot-bronz']); // 1, 2 hiányzó darab
  ok(m.legkozelebb.every(id => !id.endsWith('-arany')));
});

Deno.test('E8b-fal: legkozelebb – típusonként csak a következő fokozat, egy típusból legfeljebb egy elem (bronz megvan → ezüst 15 − n; bronz nincs → bronz 5 − n)', async () => {
  const { falModell } = await fal('falModell');
  eq(falModell(haladas({ jelvenyek: { 'szampar-bronz': 'korabban' }, szamlalok: { szampar: 7 } })).legkozelebb, ['szampar-ezust']);
  // szampar: bronz megvan, ezüst 15 − 7 = 8; kulcsminta: bronz nincs, 5 − 1 = 4; robot: 5 − 2 = 3; aramkor: 5 − 3 = 2
  const m = falModell(haladas({ jelvenyek: { 'szampar-bronz': 'korabban' }, szamlalok: { szampar: 7, kulcsminta: 1, robot: 2, aramkor: 3 } }));
  eq(m.legkozelebb, ['aramkor-bronz', 'robot-bronz', 'kulcsminta-bronz']);
  const m2 = falModell(haladas({ jelvenyek: { 'szampar-bronz': 'korabban' }, szamlalok: { szampar: 7, kulcsminta: 4 } }));
  eq(m2.legkozelebb, ['kulcsminta-bronz', 'szampar-ezust']);
  eq(new Set(m2.legkozelebb.map(id => id.split('-')[0])).size, m2.legkozelebb.length);
});

Deno.test('E8b-fal: a bemenet nem módosul (befagyasztott haladással sem), a hívás determinisztikus', async () => {
  const { falModell } = await fal('falModell');
  const h = haladas({ jelvenyek: { 'kulcsminta-bronz': '2026-12-10', finale: 'korabban' }, szamlalok: { kulcsminta: 11, szampar: 4 } });
  const elotte = JSON.stringify(h);
  const a = falModell(h);
  eq(JSON.stringify(h), elotte);
  deepFreeze(h);
  const b = falModell(h);
  eq(JSON.stringify(b), JSON.stringify(a));
  eq(JSON.stringify(h), elotte);
});

// ---------- gyakorloHely ----------

Deno.test('E8b-gyakorlo: kulcsminta bronz/ezüst/arany a 6. szinten – 1, 2, 3, 4 (hátsó ajtó), 5, 6; nev a helyszín neve', async () => {
  const { gyakorloHely } = await fal('gyakorloHely');
  for (const f of FOKOK) eq(gyakorloHely(`kulcsminta-${f}`, 6), hely(1, 2, 3, 4, 5, 6));
});

Deno.test('E8b-gyakorlo: a szint feletti helyszín nem jelenik meg (kulcsminta: 2. szinten csak 1, 2; 1. szinten csak 1)', async () => {
  const { gyakorloHely } = await fal('gyakorloHely');
  eq(gyakorloHely('kulcsminta-bronz', 2), hely(1, 2));
  eq(gyakorloHely('kulcsminta-bronz', 1), hely(1));
  eq(gyakorloHely('kulcsminta-ezust', 4), hely(1, 2, 3, 4));
});

Deno.test('E8b-gyakorlo: robot csak a 3. helyszínen; zöld hullám csak a 3. és 6.-on (lámpás menekülés)', async () => {
  const { gyakorloHely } = await fal('gyakorloHely');
  for (const f of FOKOK) {
    eq(gyakorloHely(`robot-${f}`, 6), hely(3));
    eq(gyakorloHely(`zoldhullam-${f}`, 6), hely(3, 6));
  }
  eq(gyakorloHely('robot-bronz', 2), []);
  eq(gyakorloHely('zoldhullam-bronz', 5), hely(3));
  eq(gyakorloHely('zoldhullam-bronz', 2), []);
});

Deno.test('E8b-gyakorlo: a többi típus a helyszínek pontsora szerint (szampar 1–3, áramkör 2/3/5/6, állkép 4–6, fájlkereső 5–6, kódfejtő 4 és 6)', async () => {
  const { gyakorloHely } = await fal('gyakorloHely');
  eq(gyakorloHely('szampar-bronz', 6), hely(1, 2, 3));
  eq(gyakorloHely('szampar-arany', 2), hely(1, 2));
  eq(gyakorloHely('aramkor-bronz', 6), hely(2, 3, 5, 6));
  eq(gyakorloHely('aramkor-bronz', 4), hely(2, 3));
  eq(gyakorloHely('aramkor-bronz', 1), []);
  eq(gyakorloHely('allkep-ezust', 6), hely(4, 5, 6));
  eq(gyakorloHely('allkep-ezust', 5), hely(4, 5));
  eq(gyakorloHely('fajlkereso-bronz', 6), hely(5, 6));
  eq(gyakorloHely('fajlkereso-bronz', 4), []);
  eq(gyakorloHely('kodfejto-arany', 6), hely(4, 6));
  eq(gyakorloHely('kodfejto-arany', 5), hely(4)); // az 5. helyszín vitrinje kulcsminta, nem kódfejtő
  eq(gyakorloHely('kodfejto-arany', 3), []);
});

Deno.test('E8b-gyakorlo: helyszín-jelvénynél a saját helyszín (teljesitve-N, eszrevetlen-N); a szint feletti üres; Finálé a 6.', async () => {
  const { gyakorloHely } = await fal('gyakorloHely');
  for (let n = 1; n <= 6; n++) {
    eq(gyakorloHely(`teljesitve-${n}`, 6), hely(n));
    eq(gyakorloHely(`eszrevetlen-${n}`, 6), hely(n));
  }
  eq(gyakorloHely('teljesitve-4', 4), hely(4));
  eq(gyakorloHely('teljesitve-4', 3), []);
  eq(gyakorloHely('eszrevetlen-5', 4), []);
  eq(gyakorloHely('finale', 6), hely(6));
  eq(gyakorloHely('finale', 5), []);
});

Deno.test('E8b-gyakorlo: minden hívás új tömböt ad (a hívó módosítása nem szivárog vissza)', async () => {
  const { gyakorloHely } = await fal('gyakorloHely');
  const a = gyakorloHely('kulcsminta-bronz', 6);
  a.pop();
  a[0].nev = 'x';
  eq(gyakorloHely('kulcsminta-bronz', 6), hely(1, 2, 3, 4, 5, 6));
});

// ---------- forráskeresések ----------

const olvas = f => { try { return Deno.readTextFileSync(`${SRC}${f}`); } catch (e) { throw new Error(`HIÁNYZIK: src/${f} nem olvasható – ${e.message}`); } };

Deno.test('E8b-forras: a src/jelvenyfal.js tiszta – nincs DOM (document, window), nincs import a ui/ alól, nincs hang', () => {
  const s = kommentNelkul(olvas('jelvenyfal.js'));
  ok(s.trim().length > 200, 'a fájl lényegében üres');
  eq(s.match(/\b(document|window|localStorage|navigator)\b/g) ?? [], []);
  eq(s.match(/from\s+['"][^'"]*\/ui\/[^'"]*['"]/g) ?? [], []);
  eq(s.match(/\bhang\b|\bmond\s*\(/g) ?? [], []);
});

Deno.test('E8b-forras: a src/ui/motivacio-ui.js tartalmaz prefers-reduced-motion kezelést (a mozgás elmarad)', () => {
  ok(/prefers-reduced-motion/.test(olvas('ui/motivacio-ui.js')), 'nincs prefers-reduced-motion a motivacio-ui.js-ben');
});

Deno.test('E8b-forras: a src/ui/app.css tartalmaz @media (prefers-reduced-motion: reduce) szabályt', () => {
  ok(/@media[^{]*prefers-reduced-motion\s*:\s*reduce/.test(olvas('ui/app.css')), 'nincs @media (prefers-reduced-motion: reduce) az app.css-ben');
});

Deno.test('E8b-forras: az ünneplés kódja (motivacio-ui.js ünneplés-szakasza) nem hív hang.mond / mond( -ot', () => {
  const s = kommentNelkul(olvas('ui/motivacio-ui.js'));
  const i = s.search(/unnepReteg|unnepTartalom/);
  ok(i >= 0, 'nincs ünneplés-kód (unnepReteg / unnepTartalom)');
  eq(s.match(/\bhang\s*\.\s*mond\b|(?<![\w$.])mond\s*\(|\.mond\s*\(/g) ?? [], []);
});

Deno.test('E8b-forras: nincs külső kép- / hálózati URL az új UI-kódban (http / https / protokoll-relatív; csak az SVG névtér megengedett)', () => {
  const talalat = [];
  for (const f of ['ui/motivacio-ui.js', 'ui/app.css', 'jelvenyfal.js']) {
    const s = kommentNelkul(olvas(f)).replace(/http:\/\/www\.w3\.org\/\d{4}\/(svg|xlink)/g, '');
    for (const m of s.matchAll(/https?:\/\/[^\s'"`)]*|url\(\s*['"]?\/\/[^\s)]*|\bfetch\s*\(|new\s+Image\s*\(|<img\b[^>]*\bsrc\s*=\s*['"]https?:/g)) talalat.push(`${f}: ${m[0]}`);
  }
  eq(talalat, []);
});

Deno.test('E8b-forras: a Jelvényfal az UI-ban használja a jelvenyfal.js modult (falModell, gyakorloHely)', () => {
  const s = kommentNelkul(olvas('ui/motivacio-ui.js'));
  ok(/from\s+['"]\.\.\/jelvenyfal\.js['"]/.test(s), 'a motivacio-ui.js nem importálja a ../jelvenyfal.js-t');
  ok(/\bfalModell\b/.test(s) && /\bgyakorloHely\b/.test(s), 'falModell / gyakorloHely nincs használva');
});
