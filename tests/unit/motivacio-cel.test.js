// E4 – motivacio.celSav (tesztesetek CEL-01…CEL-20 tiszta része; spec Játékszámok „Cél-sáv”; D9, D14; terv 4.3).
//
// SZERZŐDÉS: celSav(haladas) → { szabaly: 1…4, param, sav: egész 0…100 (lefelé kerekítve, D14), kiirtKulcs, kimondottKulcs }
//   A kulcsok nem üres szövegek (a szövegjegyzék azonosítói); a szöveg nem tesztelt.
//   param szabályonként (a tesztek ezeket a neveket várják):
//     (1) { eszkoz: <alap eszköz id>, ar: <Ft>, hiany: <Ft, max(0, ar − penz)> }   (D9: az alap változat)
//     (2) { n: <hiányzó küldetések száma>, helyszin: <a következő szint száma 2…6> }
//     (3) –  (nincs ellenőrzött param)
//     (4) { hianyzo: <hiányzó jelvények száma, 0 = teljes fal> }
//   Bemenet: a haladás (hirnev, penz, eszkozok, keszek, jelvenyek); a szint a hirnevből jön (state.szint).
//   Kulcsok egyezése: (1) pénz < ár → kiírt ≠ kimondott (a kimondottban nincs szám); minden más esetben kiírt = kimondott.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { SZINTKUSZOB } from '../../src/data/szamok.js';
import { TICKETEK } from '../../src/data/tickets.js';
import { HELYSZINEK } from '../../src/data/helyszinek.js';
import { JELVENY_IDK } from '../../src/data/jelvenyek.js';
import { szint } from '../../src/state.js';
import { motivacio, haladas, deepFreeze } from './_motivacio.js';

const TABLA_LAPTOP = ['fenykepes-tabla', 'hackerlaptop'];
const fokJegyek = fok => TICKETEK.filter(t => t.fok === fok).map(t => t.id);
const mind = n => [...Array(n).keys()].map(i => JELVENY_IDK[i]);
const jelv = ids => Object.fromEntries(ids.map(id => [id, 'korabban']));
const cel = async h => (await motivacio('celSav')).celSav(deepFreeze(structuredClone(h)));
function alak(r) {
  ok(Number.isInteger(r.sav) && r.sav >= 0 && r.sav <= 100, `sáv: ${r.sav}`);
  ok(typeof r.kiirtKulcs === 'string' && r.kiirtKulcs.length > 0, 'kiirtKulcs');
  ok(typeof r.kimondottKulcs === 'string' && r.kimondottKulcs.length > 0, 'kimondottKulcs');
  ok(r.param && typeof r.param === 'object', 'param');
  return r;
}
async function vart(h, szabaly, sav, param) {
  const r = alak(await cel(h));
  is(r.szabaly, szabaly, `szabály (kapott param: ${JSON.stringify(r.param)})`); is(r.sav, sav, 'sáv');
  for (const [k, v] of Object.entries(param ?? {})) is(r.param[k], v, `param.${k}`);
  if (!(szabaly === 1 && r.param.hiany > 0)) is(r.kimondottKulcs, r.kiirtKulcs, 'kiírt = kimondott');
  return r;
}

Deno.test('CEL-01 – (2) friss: új játék, 1. szint, 0 hírnév → 2 küldetés a 2. helyszínig, sáv 0', async () => {
  await vart(haladas({ penz: 3000, hirnev: 0 }), 2, 0, { n: 2, helyszin: 2 });
});
Deno.test('CEL-02 – (2): 10 hírnév, TT-101 kész → 1 küldetés, sáv 50', async () => {
  await vart(haladas({ hirnev: 10, keszek: ['TT-101'] }), 2, 50, { n: 1, helyszin: 2 });
});
Deno.test('CEL-03 – (2) nincs friss → ceil(alap/2): 5. szint, 245 hírnév, a 3 ékszerbolti küldetés kész → 1 küldetés a 6. helyszínig, sáv 75', async () => {
  await vart(haladas({ hirnev: 245, eszkozok: TABLA_LAPTOP, keszek: fokJegyek(5) }), 2, 75, { n: 1, helyszin: 6 });
});
Deno.test('CEL-04 – (2): 2. szint, 20 hírnév, van friss → hiány 30, 30/15 = 2 küldetés, sáv 0', async () => {
  await vart(haladas({ hirnev: 20 }), 2, 0, { n: 2, helyszin: 3 });
});
Deno.test('CEL-05 – (2) kerekítés felfelé: 2. szint, 44 hírnév, a 2. fok mind kész → ceil(15/2) = 8; hiány 6 → 1 küldetés, sáv 80', async () => {
  await vart(haladas({ hirnev: 44, keszek: fokJegyek(2) }), 2, 80, { n: 1, helyszin: 3 });
});
Deno.test('CEL-06 – (2) áttérő: 3. szint, 55 hírnév, Jelzavaró megvan, van friss → hiány 45, 45/25 → 2 küldetés, sáv 10', async () => {
  await vart(haladas({ hirnev: 55, eszkozok: ['jelzavaro'] }), 2, 10, { n: 2, helyszin: 4 });
});
Deno.test('CEL-07 – (2) nincs friss: 3. szint, 60 hírnév, a 3. fok mind kész → ceil(25/2) = 13; hiány 40 → 4 küldetés, sáv 20', async () => {
  await vart(haladas({ hirnev: 60, eszkozok: ['jelzavaro'], keszek: fokJegyek(3) }), 2, 20, { n: 4, helyszin: 4 });
});
Deno.test('CEL-08 – (2) pontos osztás: 4. szint, 100 hírnév, tábla megvan → hiány 70, 70/35 = 2 (nincs további kerekítés), sáv 0', async () => {
  await vart(haladas({ hirnev: 100, eszkozok: ['fenykepes-tabla'] }), 2, 0, { n: 2, helyszin: 5 });
});
Deno.test('CEL-09 – (2) egy hiányzik: 5. szint, 269 hírnév → 1 küldetés, sáv 99', async () => {
  await vart(haladas({ hirnev: 269, eszkozok: TABLA_LAPTOP }), 2, 99, { n: 1, helyszin: 6 });
});

Deno.test('CEL-10 – (1) nincs elég pénz: 3. szint, 9 000 Ft → Jelzavaró, hiány 1 000 Ft, sáv 90; kiírt és kimondott kulcs különbözik', async () => {
  const r = await vart(haladas({ hirnev: 60, penz: 9000 }), 1, 90, { eszkoz: 'jelzavaro', ar: 10000, hiany: 1000 });
  ok(r.kiirtKulcs !== r.kimondottKulcs, 'a kimondott mondat szám nélküli, más kulcs');
});
Deno.test('CEL-11 – (1) pénz = ár és felette: sáv 100 (vágva), „Megveheted a boltban”, kiírt = kimondott', async () => {
  for (const penz of [10000, 25000]) await vart(haladas({ hirnev: 60, penz }), 1, 100, { eszkoz: 'jelzavaro', ar: 10000, hiany: 0 });
});
Deno.test('CEL-12 – (1) a profi változat kiváltja: csak Műholdas zavaró, 55 hírnév → (2)-es cél (mint CEL-06)', async () => {
  await vart(haladas({ hirnev: 55, eszkozok: ['muholdas-zavaro'] }), 2, 10, { n: 2, helyszin: 4 });
});
Deno.test('CEL-13 – (1) a pontsor szerinti első: 5. szint, 3 000 Ft: (a) tábla 2 000 hiány, 60 %; (b) tábla megvéve → Hackerlaptop 17 000, 15 %', async () => {
  await vart(haladas({ hirnev: 170, penz: 3000 }), 1, 60, { eszkoz: 'fenykepes-tabla', ar: 5000, hiany: 2000 });
  await vart(haladas({ hirnev: 170, penz: 3000, eszkozok: ['fenykepes-tabla'] }), 1, 15, { eszkoz: 'hackerlaptop', ar: 20000, hiany: 17000 });
});
Deno.test('CEL-13b – (1) a Videóhurok (profi) kiváltja a táblát: a Hackerlaptop a következő', async () => {
  await vart(haladas({ hirnev: 170, penz: 3000, eszkozok: ['videohurok'] }), 1, 15, { eszkoz: 'hackerlaptop', ar: 20000, hiany: 17000 });
});
Deno.test('CEL-14 – (1) az 1–2. fokon soha: nincs kötelező eszköz, 0 Ft-tal is a (2)-es szöveg', async () => {
  await vart(haladas({ hirnev: 0, penz: 0 }), 2, 0, { n: 2, helyszin: 2 });
  await vart(haladas({ hirnev: 20, penz: 0 }), 2, 0, { n: 2, helyszin: 3 });
});
Deno.test('CEL-15 – (3) 6. szint, 270 hírnév, tábla + laptop, finálé nem volt → sáv 0', async () => {
  await vart(haladas({ hirnev: 270, eszkozok: TABLA_LAPTOP }), 3, 0);
});
Deno.test('CEL-16 – (1) megelőzi (3)-at: 6. szint 300 hírnévvel, eszköz nincs, 1 500 Ft → tábla, hiány 3 500, sáv 30', async () => {
  await vart(haladas({ hirnev: 300, penz: 1500 }), 1, 30, { eszkoz: 'fenykepes-tabla', ar: 5000, hiany: 3500 });
});
Deno.test('CEL-17 – (4) finálé megvolt, 7 jelvény → 30 hiányzik, 7/37 = 18,9 % → sáv 18', async () => {
  await vart(haladas({ hirnev: 270, eszkozok: TABLA_LAPTOP, jelvenyek: jelv([...mind(6), 'finale']) }), 4, 18, { hianyzo: 30 });
});
Deno.test('CEL-18 – (4) határ: 36 jelvény → 1 hiányzik, 36/37 = 97,3 % → sáv 97', async () => {
  await vart(haladas({ hirnev: 270, eszkozok: TABLA_LAPTOP, jelvenyek: jelv([...mind(35), 'finale']) }), 4, 97, { hianyzo: 1 });
});
Deno.test('CEL-19 – (4) teljes fal: 37 jelvény → hiányzik 0, sáv 100', async () => {
  await vart(haladas({ hirnev: 270, eszkozok: TABLA_LAPTOP, jelvenyek: jelv(JELVENY_IDK) }), 4, 100, { hianyzo: 0 });
});

Deno.test('CEL-D14 – kerekítési csapdák: a sáv lefelé kerekített egész, lebegőpontos hibától függetlenül ((1): 2 900/10 000 → 29; (2): 57/100 → 57)', async () => {
  await vart(haladas({ hirnev: 60, penz: 2900 }), 1, 29, { eszkoz: 'jelzavaro', hiany: 7100 });
  await vart(haladas({ hirnev: 227, eszkozok: TABLA_LAPTOP }), 2, 57, { helyszin: 6 });
});

Deno.test('CEL-20 – mindig pontosan egy cél: 50 véletlen érvényes állapot, a szabály az első igaz; a sáv 0…100, a param a szabályhoz illik', async () => {
  const { celSav } = await motivacio('celSav');
  let mag = 2026; const rnd = n => { mag = (Math.imul(mag, 1664525) + 1013904223) >>> 0; return (mag >>> 8) % n; };
  const ESZK = ['zarfeltoro', 'jelzavaro', 'muholdas-zavaro', 'fenykepes-tabla', 'videohurok', 'hackerlaptop', 'virusos-pendrive', 'sztetoszkop'];
  for (let i = 0; i < 50; i++) {
    const sz = 1 + rnd(6);
    const hirnev = SZINTKUSZOB[sz - 1] + rnd(sz < 6 ? SZINTKUSZOB[sz] - SZINTKUSZOB[sz - 1] : 100);
    is(szint(hirnev), sz);
    const eszkozok = ESZK.filter(() => rnd(2));
    const keszek = TICKETEK.map(t => t.id).filter(() => rnd(2));
    const finale = !!rnd(2);
    const ids = JELVENY_IDK.filter(id => id !== 'finale').filter(() => rnd(4) === 0);
    const jelvenyek = jelv(finale ? [...ids, 'finale'] : ids);
    const h = haladas({ hirnev, penz: rnd(120000), eszkozok, keszek, jelvenyek });
    // független várható szabály
    const kotelezo = HELYSZINEK[sz].pontok.filter(p => p.minijatek && p.eszkozFajta === 'kotelezo');
    const hianyzik = kotelezo.find(p => !eszkozok.includes(p.alap) && !eszkozok.includes(p.profi));
    const varSzabaly = hianyzik ? 1 : sz < 6 ? 2 : !finale ? 3 : 4;
    const r = alak(celSav(deepFreeze(structuredClone(h))));
    is(r.szabaly, varSzabaly, `#${i}: ${JSON.stringify({ sz, hirnev, penz: h.penz, eszkozok, finale })}`);
    if (r.szabaly === 1) is(r.param.eszkoz, hianyzik.alap);
    if (r.szabaly === 2) { ok(r.param.n >= 1, 'n ≥ 1'); is(r.param.helyszin, sz + 1); }
    if (r.szabaly === 4) is(r.param.hianyzo, 37 - Object.keys(jelvenyek).length);
  }
});

Deno.test('CEL-21 – a bemenetet nem módosítja, ugyanarra a bemenetre ugyanazt adja', async () => {
  const h = deepFreeze(haladas({ hirnev: 55, eszkozok: ['jelzavaro'] }));
  const { celSav } = await motivacio('celSav');
  eq(celSav(h), celSav(h));
});
