// E6 – src/jatek.js (DOM nélküli összekötő: tarolo + state + adat + idokorlat), egységszinten, Storage-utánzaton és álórán.
// Tesztesetek: REG-10, ADT-04…12, IDO-03…10, 16, 17, 22, 28, TOR-05, UNN-03/04/06 (jatek-szint). Szerződés: interfeszek.md E6 / src/jatek.js.
// Az „újratöltés” = új keszitTarolo + keszitJatek ugyanazon a hamis() Storage-on (jatekH().ablak()). Elvárt értékek kézzel, a tesztesetekből.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as S from '../../src/state.js';
import { szerializal } from '../../src/mentes.js';
import { szerializalAdat, betoltAdat } from '../../src/adat.js';
import { T } from './_ido.js';
import { K, MA, MOST, allasM, allasN, jatekH, lepes, vegigJatszik, osszeg, adatModul, mulberry32 } from './_e6.js';

const D14 = '2026-12-14', D15 = '2026-12-15';
const KORLAT_DB = (n, napi = {}) => ({ korlat: { mod: 'db', ertek: n, nap: '2026-12-01' }, napi });
const KORLAT_PERC = (n, napi = {}) => ({ korlat: { mod: 'perc', ertek: n, nap: '2026-12-01' }, napi });
const mpOf = (h, nap = MA) => h.adat().napi[nap]?.[1] ?? 0;
const tick = (h, n, ms = 5000, ablak = h) => { let r; for (let i = 0; i < n; i++) { h.ora.t += ms; r = ablak.j.utem(); } return r; };

// ---------- az adatírás csak elfogadott átmenet után; a haladás-írás megelőzi az adatírást ----------

Deno.test('REG-10 (állapotszint): dupla elfogadás – pontosan egy küldetés, egy haladás-írás, egy adatírás; a második elutasított, nem ír, napi számlálót sem', async () => {
  const h = await jatekH();
  const r1 = h.j.elfogad('TT-101');
  ok(!r1.hiba, r1.hiba);
  eq(h.irasok(), [K.F, K.ADAT]);
  is(h.allas().munka.ticket, 'TT-101');
  const r2 = h.j.elfogad('TT-101');
  is(r2.hiba, 'folyamatban');
  eq(h.irasok(), [K.F, K.ADAT], 'a második érintés nem írt semmit');
  is(h.adat().napi[MA], undefined, 'napi számláló nincs');
});

Deno.test('E6-jatek: a haladás-írás megelőzi az adatírást (elfogadás, indítás, siker) – a hamis() naplójából', async () => {
  const h = await jatekH({ allas: allasM('TT-101') });
  const n = h.j.pontNyit(0, { kezzel: true });
  ok(!n.hiba, n.hiba);
  eq(h.irasok(), [K.F, K.ADAT], 'indítás: haladás, majd adat');
  is(h.adat().stat.kulcsminta[1][0], 1, 'az indítás rögzült (fokozat 1)');
  h.st.naplo.length = 0;
  const p = h.j.probalkozas({ pontIndex: 0, nyitas: n.futas.nyitas, proba: n.futas.proba, siker: true });
  ok(!p.hiba, p.hiba);
  eq(h.irasok(), [K.F, K.ADAT], 'siker: haladás, majd adat');
  const sor = h.adat().stat.kulcsminta[1];
  eq([sor[0], sor[1], sor[2]], [1, 1, 0]);
});

Deno.test('E6-jatek: a lep eredménye utolso és lezaro boolean mezőt kap; változatlan állású átmenetnél nincs írás', async () => {
  const h = await jatekH({ allas: allasM('TT-101') });
  const r = h.j.pontNyit(0, { kezzel: true });
  is(r.utolso, false);
  is(r.lezaro, false);
  h.st.naplo.length = 0;
  const v = h.j.lep(a => ({ allas: a, esemenyek: [] }));
  is(h.st.irasok().length, 0);
  is(v.utolso, false);
  is(v.lezaro, false);
});

Deno.test('E6-jatek: ütközés (másik fül írt) – frissitve, nincs haladás- és adatírás, az állás frissül; az elutasított átmenetek (elavult próba, zárt pont, nincs munka) sem írnak', async () => {
  const h = await jatekH({ allas: allasM('TT-101') });
  const B = h.ablak();
  ok(!B.j.pontNyit(0, { kezzel: true }).hiba);
  h.st.naplo.length = 0;
  const r = h.j.pontNyit(0, { kezzel: true });
  is(r.frissitve, true);
  is(h.st.irasok().length, 0, 'az ütközött fül nem ír');
  is(h.j.allas().munka.nyitas, 1, 'a fül állása frissült a másik fül írására');
  const elavult = h.j.probalkozas({ pontIndex: 0, nyitas: 99, proba: 0, siker: true });
  is(elavult.hiba, 'elavult');
  const zart = h.j.pontNyit(1, { kezzel: true });
  is(zart.hiba, 'zart');
  const nincs = (await jatekH()).j.feladom();
  is(nincs.hiba, 'nincsMunka');
  is(h.st.irasok().length, 0, 'az elutasítások nem írtak');
});

// ---------- korlát, utolsó küldetés, lezáró ----------

Deno.test('E6-jatek: elfogad a korlátnál – hiba korlat és lezaro, átmenet és írás nélkül', async () => {
  const h = await jatekH({ adat: KORLAT_DB(1, { [MA]: [1, 0, 0] }) });
  const r = h.j.elfogad('TT-101');
  is(r.hiba, 'korlat');
  is(r.lezaro, true);
  is(h.st.irasok().length, 0);
  is(h.allas().munka, null);
});

const UTOLSO = [
  ['IDO-03: korlát 3, ma 2 befejezett', KORLAT_DB(3, { [MA]: [2, 0, 0] }), true],
  ['IDO-07: korlát 1, ma 0', KORLAT_DB(1), true],
  ['korlát 3, ma 1 befejezett', KORLAT_DB(3, { [MA]: [1, 0, 0] }), false],
  ['korlát 3, ma 1 befejezett és 1 Feladommal zárt', KORLAT_DB(3, { [MA]: [1, 0, 1] }), true],
  ['IDO-18: perc mód (20 perc, 19 perc játék) – nincs „utolsó”', KORLAT_PERC(20, { [MA]: [0, 19 * 60, 0] }), false],
  ['nincs korlát', {}, false],
];
for (const [nev, adat, vart] of UTOLSO) {
  Deno.test(`${nev}: az elfogadás utolso = ${vart}, elfogadható, nincs lezáró`, async () => {
    const h = await jatekH({ adat });
    const r = h.j.elfogad('TT-101');
    ok(!r.hiba, r.hiba);
    is(r.utolso, vart);
    is(r.lezaro, false);
    is(h.adat().zar.utolso, vart);
  });
}

Deno.test('IDO-04: az utolsó küldetés vége után közvetlenül lezáró (a köztes lépéseknél nem); a napi szám 3; az elfogadás (friss és Újra) korlát hiba, írás nélkül', async () => {
  const h = await jatekH({ adat: KORLAT_DB(3, { [MA]: [2, 0, 0] }) });
  const e = h.j.elfogad('TT-101');
  is(e.utolso, true);
  const lepesek = vegigJatszik(h.j);
  ok(lepesek.slice(0, -1).every(x => !x.lezaro), 'a küldetés közben nincs lezáró');
  is(lepesek.at(-1).lezaro, true, 'a küldetés vége után van');
  eq(h.adat().napi[MA], [3, 0, 0]);
  h.st.naplo.length = 0;
  for (const id of ['TT-102', 'TT-101']) {
    const r = h.j.elfogad(id);
    is(r.hiba, 'korlat', id);
    is(r.lezaro, true, id);
  }
  is(h.st.irasok().length, 0);
});

Deno.test('IDO-06: az utolsó („utolsó” jelzésű) küldetés Feladommal is zár – zarva +1, a napi küldetésszám marad, lezáró; utána az elfogadás tiltva', async () => {
  const h = await jatekH({ adat: KORLAT_DB(3, { [MA]: [2, 0, 0] }) });
  is(h.j.elfogad('TT-101').utolso, true);
  const f = h.j.feladom();
  ok(!f.hiba, f.hiba);
  is(f.lezaro, true);
  eq(h.adat().napi[MA], [2, 0, 1]);
  is(h.j.elfogad('TT-101').hiba, 'korlat');
});

Deno.test('IDO-05 (a): a siker +1 a napi számhoz; nincs lezáró, ha a korlát nincs elérve (korlát 10)', async () => {
  const h = await jatekH({ allas: allasM('TT-102', { kesz: 2 }), adat: KORLAT_DB(10) });
  const { p } = lepes(h.j, 2);
  is(p.lezaro, false);
  eq(h.adat().napi[MA], [1, 0, 0]);
});

Deno.test('IDO-05 (b): 5. fok, riasztás a felvételeknél (a vitrin után), menekülés – befejezettnek számít, +1', async () => {
  const h = await jatekH({ allas: allasM('TT-501', { kesz: 4, gyanu: 100 }, { hirnev: 170 }), adat: KORLAT_DB(10) });
  lepes(h.j, 5);
  eq(h.adat().napi[MA], [1, 0, 0]);
});

Deno.test('IDO-05 (c): riasztás a zsákmány előtt, menekülés (tárgy nélkül) – befejezettnek számít, +1', async () => {
  const h = await jatekH({ allas: allasM('TT-501', { kesz: 1, gyanu: 100 }, { hirnev: 170 }), adat: KORLAT_DB(10) });
  const { p } = lepes(h.j, 5);
  is(p.esemenyek.some(e => e.tipus === 'menekult'), true);
  eq(h.adat().napi[MA], [1, 0, 0]);
});

Deno.test('IDO-05 (d): újrafelvett siker is +1', async () => {
  const h = await jatekH({ allas: allasM('TT-102', { kesz: 2 }, { keszek: ['TT-102'] }), adat: KORLAT_DB(10) });
  lepes(h.j, 2);
  eq(h.adat().napi[MA], [1, 0, 0]);
});

Deno.test('IDO-05 (e): Feladom (nem az utolsó) – 0, a napi szám (3 → 3), zarva sem nő', async () => {
  const h = await jatekH({ allas: allasM('TT-101', { kesz: 1 }), adat: KORLAT_DB(10, { [MA]: [3, 0, 0] }) });
  const f = h.j.feladom();
  ok(!f.hiba, f.hiba);
  is(f.lezaro, false);
  eq(h.adat().napi[MA], [3, 0, 0]);
});

Deno.test('IDO-22: utolsó küldetés éjfélen át – a 00:02-es Feladom semmit nem számít és nem zár (12-14 napi 2 marad, 12-15 üres, nincs lezárva)', async () => {
  const h = await jatekH({ t: T(12, 14, 23, 58), adat: KORLAT_DB(3, { [D14]: [2, 0, 0] }) });
  is(h.j.elfogad('TT-101').utolso, true);
  h.ora.t = T(12, 15, 0, 2);
  const f = h.j.feladom();
  ok(!f.hiba, f.hiba);
  is(f.lezaro, false);
  eq(h.adat().napi[D14], [2, 0, 0]);
  eq(h.adat().napi[D15] ?? [0, 0, 0], [0, 0, 0]);
  const uj = h.j.elfogad('TT-101');
  ok(!uj.hiba, '12-15 nincs lezárva');
  is(uj.utolso, false, 'az „utolsó” jelzés a 12-14-é volt');
});

Deno.test('IDO-22 (külön): ha ugyanez a küldetés 00:02-kor sikerrel ér véget, 12-15-höz számít (1), 12-14 marad, és 12-15 nincs lezárva', async () => {
  const h = await jatekH({ t: T(12, 14, 23, 58), adat: KORLAT_DB(3, { [D14]: [2, 0, 0] }) });
  is(h.j.elfogad('TT-101').utolso, true);
  h.ora.t = T(12, 15, 0, 2);
  const lepesek = vegigJatszik(h.j);
  is(lepesek.at(-1).lezaro, false);
  eq(h.adat().napi[D15], [1, 0, 0]);
  eq(h.adat().napi[D14], [2, 0, 0]);
});

Deno.test('IDO-16: a befejezés napja számít – 12-14 23:55-kor elfogadott küldetés 12-15 00:05-kor ér véget: 12-15: 1, 12-14 nem nő', async () => {
  const h = await jatekH({ t: T(12, 14, 23, 55), adat: KORLAT_DB(3) });
  ok(!h.j.elfogad('TT-101').hiba);
  h.ora.t = T(12, 15, 0, 5);
  vegigJatszik(h.j);
  eq(h.adat().napi[D15], [1, 0, 0]);
  is(h.adat().napi[D14]?.[0] ?? 0, 0);
});

Deno.test('IDO-08 (a): perc mód – 9:59-kor elfogadható, a futó küldetés 10:00 után nem szakad meg, a vége után azonnal lezáró; utána az elfogadás tiltva', async () => {
  const h = await jatekH({ adat: KORLAT_PERC(10, { [MA]: [0, 599, 0] }) });
  const e = h.j.elfogad('TT-101');
  ok(!e.hiba, '9:59-kor elfogadható');
  is(e.utolso, false);
  const u = tick(h, 1);
  eq([mpOf(h), u.lezaro], [604, false]);
  const lepesek = vegigJatszik(h.j);
  ok(lepesek.slice(0, -1).every(x => !x.lezaro));
  is(lepesek.at(-1).lezaro, true);
  is(h.j.elfogad('TT-101').hiba, 'korlat');
});

// ---------- játékidő: utem ----------

Deno.test('IDO-08 (b): perc mód – az irányítópulton a 10:00 elérésekor azonnal lezáró (120 × 5 mp), előtte nem; napValtozott hamis', async () => {
  const h = await jatekH({ adat: KORLAT_PERC(10) });
  for (let i = 1; i <= 120; i++) {
    h.ora.t += 5000;
    const r = h.j.utem();
    is(r.lezaro, i === 120, `${i}. ütem (${5 * i} mp)`);
    if (i > 1) is(r.napValtozott, false);
  }
  is(mpOf(h), 600);
});

Deno.test('E6-utem: küldetés közben az utem nem ad lezárót, a játékidő számol', async () => {
  const h = await jatekH({ allas: allasM('TT-101'), adat: KORLAT_PERC(10, { [MA]: [0, 595, 0] }) });
  const r = tick(h, 2);
  is(r.lezaro, false);
  is(mpOf(h), 605);
});

Deno.test('IDO-09 (állapotszint): 5 perc látható, elrejtés (utem({ elrejtes: true }) számol), 30 perc rejtett (nincs írás, nincs számolás), lathatovaValt (nincs írás), 4 perc látható → pontosan 9:02, elfogadható', async () => {
  let lat = true;
  const h = await jatekH({ adat: KORLAT_PERC(10), lathato: () => lat });
  tick(h, 60);
  is(mpOf(h), 300);
  h.ora.t += 2000;                                   // az elrejtés a legutóbbi ütem után 2 mp-pel
  lat = false;
  h.j.utem({ elrejtes: true });
  is(mpOf(h), 302, 'az elrejtéskor a rejtett lap is beszámol (legfeljebb 6 mp)');
  h.st.naplo.length = 0;
  tick(h, 360);
  is(mpOf(h), 302, 'rejtetten nem számol');
  lat = true;
  h.j.lathatovaValt();
  is(h.st.irasok().length, 0, 'rejtetten és a láthatóvá váláskor nincs tárolóírás');
  tick(h, 48);
  is(mpOf(h), 542);
  ok(!h.j.elfogad('TT-101').hiba, 'elfogadható: 9:02 < 10 perc');
});

Deno.test('E6-jatek: a kezdő sajatUtolso = most() a keszitJatek-kor – az előtte eltelt idő nem számít (a tárolt sziv 1 órával régebbi, az első ütem mégis csak 5 mp)', async () => {
  const h = await jatekH({ adat: { ...KORLAT_PERC(10), sziv: MOST - 3600000 } });
  tick(h, 1);
  const mp = mpOf(h);
  ok(mp <= 6, `az első ütem legfeljebb 6 mp-et ír (kapott: ${mp})`);
});

Deno.test('IDO-10: két látható ablak egymás mellett – 6 perc mindkettőben egyszerre 6 perc játékidő (nem 12); majd fordított sorrenddel további 6 perc → 12', async () => {
  const h = await jatekH({ adat: KORLAT_PERC(10) });
  const B = h.ablak();
  for (let i = 0; i < 72; i++) { h.ora.t += 5000; h.j.utem(); B.j.utem(); }
  is(mpOf(h), 360);
  ok(!h.j.elfogad('TT-101').hiba, 'elfogadható (6 < 10 perc)');
  for (let i = 0; i < 72; i++) { h.ora.t += 5000; B.j.utem(); h.j.utem(); }
  is(mpOf(h), 720);
});

Deno.test('IDO-28 (állapotszint): szülői nézetben a játékidő nem számol és nem ír; 5 perc játék + 6 perc szülői nézet + 4 perc játék → 9 perc (540…545 mp), elfogadható', async () => {
  const h = await jatekH({ adat: KORLAT_PERC(10) });
  tick(h, 60);
  h.j.szuloNezet(true);
  h.st.naplo.length = 0;
  tick(h, 72);
  is(mpOf(h), 300);
  is(h.st.irasok().length, 0);
  h.j.szuloNezet(false);
  tick(h, 48);
  const mp = mpOf(h);
  ok(mp >= 540 && mp <= 545, `játékidő: ${mp} mp (300 + 240, legfeljebb 1 ütemnyi eltérés)`);
  ok(!h.j.elfogad('TT-101').hiba);
});

Deno.test('E6-utem: napValtozott – az éjfél utáni első ütemnél igaz, előtte és utána hamis', async () => {
  const h = await jatekH({ t: T(12, 14, 23, 59, 40) });
  tick(h, 1);                                  // bemelegítés: az első ütem a kiinduló napot tanulja
  const napok = [];
  for (let i = 0; i < 4; i++) napok.push(tick(h, 1).napValtozott);
  eq(napok, [false, false, true, false], '23:59:50, 23:59:55, 00:00:00, 00:00:05');
});

// ---------- a modell eltolása a tárolt adatból ----------

Deno.test('E6-jatek: a pontNyit a tárolt modell e-jét adja tovább (+1/−1), a másik fül frissebb modelljét is látja; az indítás a tényleges fokozat sorára rögzül', async () => {
  const h = await jatekH({ allas: allasM('TT-101'), adat: { modell: { kulcsminta: { e: 1, ablak: '' } } } });
  const n = h.j.pontNyit(0, { kezzel: true });
  is(n.futas.fokozat, 2);
  is(h.allas().munka.eltolas, 1);
  is(h.adat().stat.kulcsminta[2][0], 1);
  const frissebb = { ...h.adat(), modell: { kulcsminta: { e: -1, ablak: '' } } };
  h.st.kivulrol(K.ADAT, szerializalAdat(frissebb));
  const m = h.j.pontNyit(0, { kezzel: true });
  ok(!m.hiba, m.hiba);
  is(m.futas.fokozat, 0);
  is(h.allas().munka.eltolas, -1);
  const mas = await jatekH({ allas: allasM('TT-101'), adat: { modell: { szampar: { e: 1, ablak: '' } } } });
  is(mas.j.pontNyit(0, { kezzel: true }).futas.fokozat, 1, 'másik típus modellje nem hat');
});

Deno.test('ADT-08 / MOD-15 (jatek): a nagyon nehéz pont 5 sikere a statisztikában (3. fokozat, 5 tiszta), de a modellbe nem; Drótvágóval 4 siker → ablak "TTTT"', async () => {
  const h = await jatekH();
  for (let i = 0; i < 5; i++) {
    h.st.kivulrol(K.F, szerializal(allasM('TT-201')));
    lepes(h.ablak().j, 0);
  }
  eq(h.adat().stat.aramkor[3], [5, 5, 0, 0, 0, 0, 0]);
  eq(h.adat().modell, {});
  for (let i = 0; i < 4; i++) {
    h.st.kivulrol(K.F, szerializal(allasM('TT-201', {}, { eszkozok: ['drotvago'] })));
    lepes(h.ablak().j, 0);
  }
  eq(h.adat().stat.aramkor[0], [4, 4, 0, 0, 0, 0, 0]);
  eq(h.adat().modell, { aramkor: { e: 0, ablak: 'TTTT' } });
});

// ---------- ADT-09, ADT-10, ADT-12 ----------

Deno.test('ADT-09 / ADT-11 (állapotszint): 20 indítás, minden lépés után újratöltés – az indítások száma = a naplózott indítások, a kimenetek összege ≤ az indítások, a félbe nem negatív, nincs dupla', async () => {
  const rnd = mulberry32(99);
  const h = await jatekH();
  let cur = h;
  let inditasok = 0, sikerek = 0;
  for (let i = 0; i < 20; i++) {
    if (!cur.j.allas().munka) { const e = cur.j.elfogad('TT-101'); ok(!e.hiba, e.hiba); }
    const idx = S.nyitottPont(cur.j.allas());
    const n = cur.j.pontNyit(idx, { kezzel: true });
    ok(!n.hiba, n.hiba);
    inditasok += n.esemenyek.filter(e => e.tipus === 'inditva').length;
    const feladvany = !!n.futas.tipus;
    const siker = !feladvany || rnd() < 0.6;
    const p = cur.j.probalkozas({ pontIndex: n.futas.pontIndex, nyitas: n.futas.nyitas, proba: n.futas.proba, siker });
    ok(!p.hiba, p.hiba);
    sikerek += p.esemenyek.filter(e => 'kimenet' in e).length;
    cur = { ...h, ...h.ablak() };                                        // újratöltés 0 ms-mal
  }
  const adat = h.adat();
  is(osszeg(adat, 0), inditasok, 'indítások száma');
  is(osszeg(adat, 1) + osszeg(adat, 2), sikerek, 'kimenetek száma');
  ok(sikerek <= inditasok && sikerek > 0 && sikerek < inditasok, `siker ${sikerek}, indítás ${inditasok}: a sorozat vegyes legyen`);
  const { felbe } = await adatModul('felbe');
  let felbeOssz = 0;
  for (const sorok of Object.values(adat.stat)) for (const sor of sorok) { ok(felbe(sor) >= 0); felbeOssz += felbe(sor); }
  is(felbeOssz, inditasok - sikerek, 'félbe = indítás − kimenet');
});

Deno.test('ADT-10 (állapotszint): két fül – A-ban feladvány nyitva, B megoldja; A próbálkozása elutasítva → A-ban egy félbe, B-ben egy kimenet, összesen 2 indítás, nincs elveszett', async () => {
  const h = await jatekH({ allas: allasM('TT-101') });
  const A = h;
  const B = h.ablak();
  const nA = A.j.pontNyit(0, { kezzel: true });
  ok(!nA.hiba, nA.hiba);
  let nB = B.j.pontNyit(0, { kezzel: true });
  is(nB.frissitve, true, 'B az A írása után elutasított (frissít)');
  nB = B.j.pontNyit(0, { kezzel: true });
  ok(!nB.hiba && !nB.frissitve, 'újrapróbálva B nyit');
  const sB = B.j.probalkozas({ pontIndex: 0, nyitas: nB.futas.nyitas, proba: nB.futas.proba, siker: true });
  ok(!sB.hiba, sB.hiba);
  const elotte = h.st.irasok().length;
  const sA = A.j.probalkozas({ pontIndex: 0, nyitas: nA.futas.nyitas, proba: nA.futas.proba, siker: true });
  ok(sA.hiba || sA.frissitve, 'A próbálkozása elutasított');
  is(h.st.irasok().length, elotte, 'az elutasított próbálkozás nem ír');
  const adat = h.adat();
  is(osszeg(adat, 0), 2);
  is(osszeg(adat, 1) + osszeg(adat, 2), 1);
  const { felbe } = await adatModul('felbe');
  is(felbe(adat.stat.kulcsminta[1]), 1);
  is(h.allas().munka.kesz, 1);
});

Deno.test('ADT-12 (állapotszint): az automata rekord csak elfogadott automata sikernél – megszakított animáció, elfogadott siker és a másik fül közbeírása (10-10 ismétlés)', async () => {
  const profi = () => szerializal(allasM('TT-101', {}, { eszkozok: ['elektronikus-zarnyito'] }));
  const h = await jatekH({ allas: allasM('TT-101', {}, { eszkozok: ['elektronikus-zarnyito'] }) });
  const auto = ablak => { const n = ablak.j.pontNyit(0, { kezzel: false }); ok(!n.hiba, n.hiba); is(n.futas.automata, true); return n; };
  const siker = (ablak, n) => ablak.j.probalkozas({ pontIndex: 0, nyitas: n.futas.nyitas, proba: n.futas.proba, siker: true });
  const auto0 = () => osszeg(h.adat(), 3);
  // (a) újratöltés az animáció közben: semmi sem rögzül sikerként, automata indítás nem számít indításnak
  for (let i = 0; i < 10; i++) { h.st.kivulrol(K.F, profi()); auto(h.ablak()); }
  eq([auto0(), osszeg(h.adat(), 0), osszeg(h.adat(), 1)], [0, 0, 0]);
  // (b) az animáció után elfogadott siker: pontosan 10 automata rekord
  for (let i = 0; i < 10; i++) { h.st.kivulrol(K.F, profi()); const w = h.ablak(); const n = auto(w); ok(!siker(w, n).hiba); }
  eq([auto0(), osszeg(h.adat(), 0), osszeg(h.adat(), 1)], [10, 0, 0]);
  eq(h.adat().stat.kulcsminta[0][3], 10, 'a kezdő fokozat (profi: 0) sorában');
  // (c) a másik fül közben ír (kézzel megoldja): az elutasított automata siker nem rögzül
  for (let i = 0; i < 10; i++) {
    h.st.kivulrol(K.F, profi());
    const A = h.ablak(), n = auto(A);
    const B = h.ablak();
    const nB = B.j.pontNyit(0, { kezzel: true });
    ok(!nB.hiba, nB.hiba);
    ok(!B.j.probalkozas({ pontIndex: 0, nyitas: nB.futas.nyitas, proba: nB.futas.proba, siker: true }).hiba);
    const r = siker(A, n);
    ok(r.hiba || r.frissitve, 'A elutasított');
  }
  eq([auto0(), osszeg(h.adat(), 0), osszeg(h.adat(), 1)], [10, 10, 10], 'automata 10 marad; a B fül 10 kézi indítása és kimenete');
});

// ---------- Új játék, ünneplési sor a jatek-en át ----------

Deno.test('IDO-17: az Új játék nem nulláz napi számot (2 marad), a korlát megmarad; a következő elfogadás „utolsó”; az újratöltés sem nulláz', async () => {
  const h = await jatekH({ allas: allasN({ penz: 9999, hirnev: 60, keszek: ['TT-101'] }), adat: KORLAT_DB(3, { [MA]: [2, 0, 0] }) });
  const uj = h.j.ujJatek(999);
  eq(uj, S.ujAllas(999));
  eq(h.adat().napi[MA], [2, 0, 0]);
  eq(h.adat().korlat, { mod: 'db', ertek: 3, nap: '2026-12-01' });
  const w = h.ablak();
  eq(h.adat().napi[MA], [2, 0, 0]);
  is(w.j.elfogad('TT-101').utolso, true);
});

Deno.test('TOR-05 (állapotszint): Új játék után a latott üres, a fugg a szint-1 jelenet, a jelvények és számlálók törlődnek; a mentés is ezt tárolja', async () => {
  const a = allasN({ latott: ['szint-1', 'szint-2'], jelvenyek: { 'teljesitve-1': 'korabban' }, szamlalok: { kulcsminta: 3 }, hirnev: 40, penz: 777 });
  const h = await jatekH({ allas: a });
  h.j.ujJatek(5);
  for (const x of [h.j.allas(), h.allas()]) {
    eq(x.latott, []);
    eq(x.fugg, [{ t: 'jelenet', id: 'szint-1' }]);
    eq(x.jelvenyek, {});
    eq(x.szamlalok, {});
    is(x.penz, 3000);
  }
});

Deno.test('UNN-06 / UNN-03 / UNN-04 (jatek): unnep() – küldetés közben csak az átállás/jelenet játszható, a jelvények nem; feladvány közben semmi; nyugtaz dupla érintésre egyszer lép; újratöltés után a maradék', async () => {
  const fugg = [{ t: 'jelvenyek', ids: ['kulcsminta-bronz'] }];
  const kozben = await jatekH({ allas: allasM('TT-101', {}, { fugg }) });
  is(kozben.j.unnep({ feladvanyNyitva: false }), null, 'küldetés közben a jelvények nem');
  const jelenetKozben = await jatekH({ allas: allasM('TT-101', {}, { fugg: [{ t: 'jelenet', id: 'szint-2' }] }) });
  eq(jelenetKozben.j.unnep({ feladvanyNyitva: false }), { t: 'jelenet', id: 'szint-2' });
  is(jelenetKozben.j.unnep({ feladvanyNyitva: true }), null, 'feladvány közben semmi');

  const elemek = [{ t: 'szint', n: 2 }, { t: 'jelenet', id: 'szint-2' }, { t: 'jelvenyek', ids: ['teljesitve-1'] }];
  const h = await jatekH({ allas: allasN({ fugg: elemek, hirnev: 20 }) });
  eq(h.j.unnep({ feladvanyNyitva: false }), elemek[0]);
  is(h.j.unnep({ feladvanyNyitva: true }), null);
  const r1 = h.j.nyugtaz(elemek[0]);
  ok(!r1.hiba, r1.hiba);
  const r2 = h.j.nyugtaz(elemek[0]);
  is(r2.hiba, 'elavult');
  eq(h.allas().fugg, elemek.slice(1), 'a dupla érintés egy lépés');
  is(h.irasok().filter(k => k === K.F).length, 1, 'egy haladás-írás');
  const ujra = h.ablak();                                                     // újratöltés
  eq(ujra.j.allas().fugg, elemek.slice(1));
  eq(ujra.j.unnep({ feladvanyNyitva: false }), elemek[1]);
  ok(!ujra.j.nyugtaz(elemek[1]).hiba);
  eq(h.allas().latott, ['szint-1', 'szint-2']);
  eq(h.allas().fugg, elemek.slice(2));
  const v = await jatekH({ allas: allasN() });
  is(v.j.unnep({ feladvanyNyitva: false }), null, 'üres sor: nincs mit');
});
