// E8 – src/szulo.js (tiszta): kerdes (SZK-01, D18), ellenoriz (SZK-03, -07, -13), tipusSor (SZN-01, -02), hetiSorok (SZN-03, IDO-26),
// osszefoglalo (SZN-07, -08), fajlnev. Elvárt értékek kézzel a tesztesetekből (a számpélda: tesztesetek.md 14. pont).
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { szuloModul, deepFreeze } from './_e8.js';
import { mulberry32 } from './_e6.js';
import { JELVENY_IDK } from '../../src/data/jelvenyek.js';

const MINUSZ = '−';

// ---------- kerdes ----------

Deno.test('SZK-01: 10 000 kérdés – a ∈ 12…19, b ∈ 3…9, mind az 56 pár előfordul, a válasz 36…171', async () => {
  const { kerdes } = await szuloModul('kerdes');
  const rng = mulberry32(20261214), parok = new Set();
  for (let i = 0; i < 10000; i++) {
    const k = kerdes(rng);
    ok(Number.isInteger(k.a) && k.a >= 12 && k.a <= 19, `a: ${k.a}`);
    ok(Number.isInteger(k.b) && k.b >= 3 && k.b <= 9, `b: ${k.b}`);
    ok(k.a * k.b >= 36 && k.a * k.b <= 171, `válasz: ${k.a * k.b}`);
    parok.add(`${k.a}×${k.b}`);
  }
  is(parok.size, 56);
});

Deno.test('SZK-01 (HÉ): rng() = 0 → 12 × 3; rng() = 0,999999 → 19 × 9; egyenletes leképezés (rng ∈ [0, 1))', async () => {
  const { kerdes } = await szuloModul('kerdes');
  eq({ ...kerdes(() => 0) }, { a: 12, b: 3 });
  eq({ ...kerdes(() => 0.999999) }, { a: 19, b: 9 });
});

Deno.test('SZK-01: egyenletes eloszlás – 56 000 húzás (elozo nélkül) után minden pár 1000 ± 25 %', async () => {
  const { kerdes } = await szuloModul('kerdes');
  const rng = mulberry32(7), db = new Map();
  for (let i = 0; i < 56000; i++) { const k = kerdes(rng); const kulcs = `${k.a}×${k.b}`; db.set(kulcs, (db.get(kulcs) ?? 0) + 1); }
  is(db.size, 56);
  for (const [k, n] of db) ok(n > 750 && n < 1250, `${k}: ${n}`);
});

Deno.test('SZK-09 / D18: egymás után nem jöhet ugyanaz a szorzás – 10 000 kérdés, mindegyik az előzővel hívva (rögzített magú rng)', async () => {
  const { kerdes } = await szuloModul('kerdes');
  for (const mag of [1, 2, 99]) {
    const rng = mulberry32(mag);
    let elozo = null;
    for (let i = 0; i < 3000; i++) {
      const k = kerdes(rng, elozo);
      if (elozo) ok(!(k.a === elozo.a && k.b === elozo.b), `ismétlés a ${i}. kérdésnél: ${k.a}×${k.b}`);
      elozo = { a: k.a, b: k.b };
    }
  }
});

Deno.test('D18: ha a húzás éppen az előző pár, más párt ad (a rng első húzása az előzőt adná: 0, 0 → 12 × 3; utána 0,5-ök)', async () => {
  const { kerdes } = await szuloModul('kerdes');
  const sor = [0, 0], rng = () => (sor.length ? sor.shift() : 0.5);
  const k = kerdes(rng, { a: 12, b: 3 });
  ok(!(k.a === 12 && k.b === 3), `ugyanaz a pár: ${k.a}×${k.b}`);
  ok(k.a >= 12 && k.a <= 19 && k.b >= 3 && k.b <= 9);
});

Deno.test('D18: a kerdes nem módosítja az előző kérdést (fagyasztott bemenet), és nem akad el (véges húzással is válaszol)', async () => {
  const { kerdes } = await szuloModul('kerdes');
  let hivas = 0;
  const rng = () => { hivas++; if (hivas > 1000) throw new Error('végtelen újrapróbálás'); return 0; };
  const k = kerdes(rng, deepFreeze({ a: 12, b: 3 }));
  ok(!(k.a === 12 && k.b === 3), 'konstans rng-nél sem ugyanaz');
});

// ---------- ellenoriz ----------

Deno.test('SZK-02/03: helyes válasz és a határok – 14 × 7 = 98, 12 × 3 = 36, 19 × 9 = 171', async () => {
  const { ellenoriz } = await szuloModul('ellenoriz');
  is(ellenoriz('98', { a: 14, b: 7 }), true);
  is(ellenoriz('36', { a: 12, b: 3 }), true);
  is(ellenoriz('171', { a: 19, b: 9 }), true);
  is(ellenoriz('97', { a: 14, b: 7 }), false);
  is(ellenoriz('99', { a: 14, b: 7 }), false);
  is(ellenoriz('35', { a: 12, b: 3 }), false);
  is(ellenoriz('172', { a: 19, b: 9 }), false);
});

Deno.test('SZK-07: vezető nulla és a 0 – `036`, `098`, `0`, `0098` hamis, bár a számérték helyes', async () => {
  const { ellenoriz } = await szuloModul('ellenoriz');
  is(ellenoriz('036', { a: 12, b: 3 }), false);
  is(ellenoriz('098', { a: 14, b: 7 }), false);
  is(ellenoriz('0098', { a: 14, b: 7 }), false);
  is(ellenoriz('0', { a: 14, b: 7 }), false);
  is(ellenoriz('', { a: 14, b: 7 }), false);
});

Deno.test('SZK-06: túl hosszú – `1710`, `1711711711` hamis', async () => {
  const { ellenoriz } = await szuloModul('ellenoriz');
  is(ellenoriz('1710', { a: 19, b: 9 }), false);
  is(ellenoriz('1711711711', { a: 19, b: 9 }), false);
});

Deno.test('SZK-13: csak a pontos számjegysor nyit – szóköz, +, exponens, nem ASCII számjegy, sortörés, HTML mind hamis', async () => {
  const { ellenoriz } = await szuloModul('ellenoriz');
  const k = { a: 14, b: 7 };
  const rossz = ['98 ', ' 98', '+98', '-98', '9.8e1', '98.0', '9,8', '٩٨', '９８', '98\n', '\n98', '98\r\n', '9 8', '0x62', '98​', ' 98', '９8', '<img src=x onerror=window.__pwned=1>', '98<', 'Infinity', 'NaN', '٩٨٠'];
  for (const s of rossz) is(ellenoriz(s, k), false, JSON.stringify(s));
  is(globalThis.__pwned, undefined);
});

Deno.test('SZK-13: nem string bemenet (szám, null, undefined, tömb, objektum, logikai, Symbol, BigInt) hamis, kivétel nélkül', async () => {
  const { ellenoriz } = await szuloModul('ellenoriz');
  const k = { a: 14, b: 7 };
  const bemenetek = [98, 98.0, null, undefined, ['98'], [98], { toString: () => '98' }, { valueOf: () => 98 }, true, false, NaN, Infinity, Symbol('98'), 98n, Object.create(null), () => '98', new String('98'), new Number(98)];
  for (const b of bemenetek) {
    let r;
    try { r = ellenoriz(b, k); } catch (e) { throw new Error(`dobott ${String(typeof b)} bemenetre: ${e.message}`); }
    is(r, false, `bemenet: ${typeof b}`);
  }
});

// ---------- tipusSor ----------

const sor = (indit, tiszta, nehez, auto, hibak, ido, konnyites) => [indit, tiszta, nehez, auto, hibak, ido, konnyites];
const NULLA = () => [sor(0, 0, 0, 0, 0, 0, 0), sor(0, 0, 0, 0, 0, 0, 0), sor(0, 0, 0, 0, 0, 0, 0), sor(0, 0, 0, 0, 0, 0, 0)];

Deno.test('SZN-01: a kézzel kiszámolt példa – indítás 10, 75 %, félbe 2, 2:40, +1, könnyítés 1, 10 : 5 (66,7 % kézi)', async () => {
  const { tipusSor } = await szuloModul('tipusSor');
  // 4 fokozat összege: indítás 4+6 = 10, tiszta 3+3 = 6, nehéz 1+1 = 2, automata 2+3 = 5, idő 400+880 = 1280 mp, könnyítés 0+1
  const stat = { kulcsminta: [sor(4, 3, 1, 2, 2, 400, 0), sor(6, 3, 1, 3, 3, 880, 1), sor(0, 0, 0, 0, 0, 0, 0), sor(0, 0, 0, 0, 0, 0, 0)] };
  const modell = { kulcsminta: { e: 1, ablak: 'TTNT' } };
  eq({ ...tipusSor(deepFreeze(structuredClone(stat)), deepFreeze(structuredClone(modell)), 'kulcsminta') },
    { indit: '10', tisztaArany: '75 %', felbe: '2', atlagIdo: '2:40', eltolas: '+1', konnyites: '1', keziAuto: '10 : 5 (66,7 % kézi)' });
});

Deno.test('SZN-01: a „félbe” a fokozatonkénti felbe(sor) összege (a sor-szintű vágással), nem az összesített különbség', async () => {
  const { tipusSor } = await szuloModul('tipusSor');
  // 1. sor: indít 2, kész 4 → félbe 0 (vágva); 2. sor: indít 8, kész 4 → 4; összesítve 10 − 8 = 2 lenne, a helyes: 0 + 4 = 4
  const stat = { robot: [sor(2, 3, 1, 0, 0, 0, 0), sor(8, 3, 1, 0, 0, 0, 0), sor(0, 0, 0, 0, 0, 0, 0), sor(0, 0, 0, 0, 0, 0, 0)] };
  is(tipusSor(stat, {}, 'robot').felbe, '4');
});

Deno.test('SZN-01: a tiszta arány egy tizedesre, magyar vesszővel, „,0” nélkül: 3/4 → 75 %, 2/3 → 66,7 %, 1/3 → 33,3 %, 7/8 → 87,5 %, 0/3 → 0 %, 4/4 → 100 %', async () => {
  const { tipusSor } = await szuloModul('tipusSor');
  const arany = (t, n) => tipusSor({ szampar: [sor(t + n, t, n, 0, 0, 10, 0), ...NULLA().slice(1)] }, {}, 'szampar').tisztaArany;
  is(arany(3, 1), '75 %');
  is(arany(2, 1), '66,7 %');
  is(arany(1, 2), '33,3 %');
  is(arany(7, 1), '87,5 %');
  is(arany(0, 3), '0 %');
  is(arany(4, 0), '100 %');
});

Deno.test('SZN-01: az átlagos idő m:ss, egészre lefelé: 160 → 2:40, 1285/8 → 2:40, 65 → 1:05, 5 → 0:05, 3600 → 60:00', async () => {
  const { tipusSor } = await szuloModul('tipusSor');
  const ido = (db, mp) => tipusSor({ allkep: [sor(db, db, 0, 0, 0, mp, 0), ...NULLA().slice(1)] }, {}, 'allkep').atlagIdo;
  is(ido(8, 1280), '2:40');
  is(ido(8, 1285), '2:40');
  is(ido(1, 65), '1:05');
  is(ido(1, 5), '0:05');
  is(ido(1, 3600), '60:00');
  is(ido(3, 10), '0:03');
});

Deno.test(`SZN-01: az eltolás szövege „+1” / „0” / „${MINUSZ}1” (U+2212)`, async () => {
  const { tipusSor } = await szuloModul('tipusSor');
  const stat = { robot: [sor(1, 1, 0, 0, 0, 10, 0), ...NULLA().slice(1)] };
  is(tipusSor(stat, { robot: { e: 1, ablak: '' } }, 'robot').eltolas, '+1');
  is(tipusSor(stat, { robot: { e: 0, ablak: '' } }, 'robot').eltolas, '0');
  is(tipusSor(stat, { robot: { e: -1, ablak: '' } }, 'robot').eltolas, `${MINUSZ}1`);
});

Deno.test('SZN-01: a kézi / automata mező – mindkettő 0 → „–”; csak kézi → „3 : 0 (100 % kézi)”; 1 : 1 → „1 : 1 (50 % kézi)”', async () => {
  const { tipusSor } = await szuloModul('tipusSor');
  is(tipusSor({ robot: NULLA() }, {}, 'robot').keziAuto, '–');
  is(tipusSor({ robot: [sor(3, 0, 0, 0, 0, 0, 0), ...NULLA().slice(1)] }, {}, 'robot').keziAuto, '3 : 0 (100 % kézi)');
  is(tipusSor({ robot: [sor(1, 1, 0, 1, 0, 5, 0), ...NULLA().slice(1)] }, {}, 'robot').keziAuto, '1 : 1 (50 % kézi)');
});

Deno.test('SZN-02 (a): a típus adat nélkül (nincs stat sora és modellje) – minden mező „–”', async () => {
  const { tipusSor } = await szuloModul('tipusSor');
  eq({ ...tipusSor({}, {}, 'kulcsminta') }, { indit: '–', tisztaArany: '–', felbe: '–', atlagIdo: '–', eltolas: '–', konnyites: '–', keziAuto: '–' });
  eq({ ...tipusSor({ robot: NULLA() }, { robot: { e: 1, ablak: '' } }, 'kulcsminta') }, { indit: '–', tisztaArany: '–', felbe: '–', atlagIdo: '–', eltolas: '–', konnyites: '–', keziAuto: '–' });
});

Deno.test('SZN-02 (b): csak félbe (3) – tiszta arány „–”, félbe 3, átlagos idő „–”, indítás 3', async () => {
  const { tipusSor } = await szuloModul('tipusSor');
  const r = tipusSor({ szampar: [sor(3, 0, 0, 0, 0, 0, 0), ...NULLA().slice(1)] }, {}, 'szampar');
  is(r.tisztaArany, '–');
  is(r.felbe, '3');
  is(r.atlagIdo, '–');
  is(r.indit, '3');
});

Deno.test('SZN-02 (c): csak automata (4) – indítás 0, tiszta arány „–”, kézi 0 %', async () => {
  const { tipusSor } = await szuloModul('tipusSor');
  const r = tipusSor({ szampar: [sor(0, 0, 0, 4, 0, 0, 0), ...NULLA().slice(1)] }, {}, 'szampar');
  is(r.indit, '0');
  is(r.tisztaArany, '–');
  is(r.keziAuto, '0 : 4 (0 % kézi)');
  is(r.felbe, '0');
  is(r.atlagIdo, '–');
});

Deno.test('SZN-02: sehol NaN, ∞, „0/0”, „undefined” – nulla nevezők, hiányzó típus, 10⁹-es értékek, mind a 8 típus', async () => {
  const { tipusSor } = await szuloModul('tipusSor');
  const TIPUSOK = ['kulcsminta', 'szampar', 'aramkor', 'robot', 'allkep', 'fajlkereso', 'kodfejto', 'zoldhullam'];
  const allapotok = [
    [{}, {}], [{ robot: NULLA() }, {}],
    [{ robot: [sor(0, 0, 0, 0, 5, 0, 5), ...NULLA().slice(1)] }, { robot: { e: -1, ablak: 'T' } }],
    [{ robot: [sor(1e9, 1e9, 1e9, 1e9, 1e9, 1e9, 1e9), sor(1e9, 1e9, 0, 0, 0, 1e9, 0), ...NULLA().slice(2)] }, { robot: { e: 1, ablak: 'TTTTTTTT' } }],
    [{ robot: [sor(0, 0, 3, 0, 0, 0, 0), ...NULLA().slice(1)] }, {}],
  ];
  for (const [stat, modell] of allapotok) for (const t of TIPUSOK) {
    const r = tipusSor(stat, modell, t);
    for (const [k, v] of Object.entries(r)) {
      is(typeof v, 'string', `${t}.${k} nem szöveg`);
      ok(!/NaN|Infinity|∞|undefined|null|0\/0/.test(v), `${t}.${k}: ${v}`);
    }
  }
});

Deno.test('SZN-01: a tipusSor nem módosítja a bemenetet (mélyen fagyasztott stat és modell)', async () => {
  const { tipusSor } = await szuloModul('tipusSor');
  const stat = deepFreeze({ robot: [sor(4, 3, 1, 2, 2, 400, 0), ...NULLA().slice(1)] });
  tipusSor(stat, deepFreeze({ robot: { e: 1, ablak: 'T' } }), 'robot');
});

// ---------- hetiSorok ----------

const adatNapi = napi => ({ v: 1, atallva: true, stat: {}, modell: {}, napi, korlat: { mod: 'ki', ertek: 0, nap: null }, felold: { nap: null, db: 0, perc: 0 }, zar: { nap: null, utolso: false, korlat: null }, sziv: 1765706400000 });

Deno.test('SZN-03: 7 sor, ma − 6 … ma sorrendben; a 0-s napok is; a 12-07 nem látszik; 25 perc 59 mp → 25 perc', async () => {
  const { hetiSorok } = await szuloModul('hetiSorok');
  const napi = {
    '2026-12-07': [4, 2400, 0], '2026-12-09': [2, 25 * 60 + 59, 0], '2026-12-11': [5, 3600, 0], '2026-12-12': [3, 1860, 0],
    '2026-12-13': [1, 540, 0], '2026-12-14': [2, 1200, 0],
  };
  const r = hetiSorok(deepFreeze(adatNapi(napi)), '2026-12-14');
  eq(r.map(x => ({ ...x })), [
    { nap: '2026-12-08', kuldetes: 0, perc: 0 },
    { nap: '2026-12-09', kuldetes: 2, perc: 25 },
    { nap: '2026-12-10', kuldetes: 0, perc: 0 },
    { nap: '2026-12-11', kuldetes: 5, perc: 60 },
    { nap: '2026-12-12', kuldetes: 3, perc: 31 },
    { nap: '2026-12-13', kuldetes: 1, perc: 9 },
    { nap: '2026-12-14', kuldetes: 2, perc: 20 },
  ]);
});

Deno.test('SZN-03: üres napi összesítő – 7 nullás sor; a Feladommal zárt számláló (3. mező) nem küldetés', async () => {
  const { hetiSorok } = await szuloModul('hetiSorok');
  eq(hetiSorok(adatNapi({}), '2026-12-14').map(x => [x.kuldetes, x.perc]), Array(7).fill([0, 0]));
  eq(hetiSorok(adatNapi({ '2026-12-14': [2, 600, 3] }), '2026-12-14').at(-1).kuldetes, 2);
});

Deno.test('IDO-26 (a): óraátállítás (2027-03-28 / 04-03) – mindig pontosan 7 sor, egymást követő dátumokkal, ismétlés és kihagyás nélkül', async () => {
  const { hetiSorok } = await szuloModul('hetiSorok');
  eq(hetiSorok(adatNapi({ '2027-03-28': [1, 1200, 0] }), '2027-04-03').map(x => x.nap),
    ['2027-03-28', '2027-03-29', '2027-03-30', '2027-03-31', '2027-04-01', '2027-04-02', '2027-04-03']);
  is(hetiSorok(adatNapi({ '2027-03-28': [1, 1200, 0] }), '2027-04-03')[0].perc, 20);
});

Deno.test('IDO-26 (b): óraátállítás (2027-10-31) – 7 sor 10-25 … 10-31; a 25 órás nap 40 perce', async () => {
  const { hetiSorok } = await szuloModul('hetiSorok');
  const r = hetiSorok(adatNapi({ '2027-10-31': [1, 2400, 0] }), '2027-10-31');
  eq(r.map(x => x.nap), ['2027-10-25', '2027-10-26', '2027-10-27', '2027-10-28', '2027-10-29', '2027-10-30', '2027-10-31']);
  is(r[6].perc, 40);
});

// ---------- osszefoglalo, fajlnev ----------

const NAPOK30 = ma => {
  const [y, m, d] = ma.split('-').map(Number), ki = [];
  for (let i = 0; i < 31; i++) { const x = new Date(Date.UTC(y, m - 1, d - i)); ki.push(x.toISOString().slice(0, 10)); }
  return ki; // ki[0] = ma … ki[30] = ma − 30
};
const ADAT_NAPOKKAL = (ma, mind) => {
  const napi = {};
  NAPOK30(ma).slice(0, mind).forEach((n, i) => { napi[n] = [(i % 7) + 1, (i % 9) * 60 + 30, 0]; });
  return napi;
};
const HALADAS = { v: 2, penz: 78000, hirnev: 175, keszek: ['TT-101', 'TT-102'], eszkozok: ['jelzavaro', 'zarfeltoro'], ruhak: ['kapucnis', 'postas'], autok: ['kombi'],
  ruha: 'postas', auto: 'kombi', munka: null, kovMag: 99, jelvenyek: Object.fromEntries(JELVENY_IDK.slice(0, 13).map(id => [id, '2026-12-14'])), szamlalok: {}, latott: ['szint-1'], fugg: [] };

Deno.test('SZN-07: az első sor „A Visszaszerzők – összefoglaló, 2026-12-14”, szöveg (nem JSON / HTML)', async () => {
  const { osszefoglalo } = await szuloModul('osszefoglalo');
  const s = osszefoglalo(adatNapi(ADAT_NAPOKKAL('2026-12-14', 5)), HALADAS, '2026-12-14');
  is(typeof s, 'string');
  is(s.split('\n')[0], 'A Visszaszerzők – összefoglaló, 2026-12-14');
  ok(!/[{}<>]/.test(s), 'nem JSON/HTML');
});

Deno.test('SZN-08: pontosan 30 nap az exportban – 31 napnyi adatból a legrégebbi (ma − 30) kimarad; a ma − 29 még bent van', async () => {
  const { osszefoglalo } = await szuloModul('osszefoglalo');
  const ma = '2026-12-14', napok = NAPOK30(ma);
  const s = osszefoglalo(adatNapi(ADAT_NAPOKKAL(ma, 31)), HALADAS, ma);
  const dátumok = new Set(s.match(/\d{4}-\d{2}-\d{2}/g));
  ok(!dátumok.has(napok[30]), `a ${napok[30]} nem lehet benne`);
  for (const n of napok.slice(0, 30)) ok(dátumok.has(n), `hiányzik: ${n}`);
  is(dátumok.size, 30, `különböző dátumok: ${dátumok.size}`);
});

Deno.test('SZN-08: kevesebb adatnál is mind a 30 nap sora van (0-s napokkal) – 5 napnyi adat → 30 különböző dátum', async () => {
  const { osszefoglalo } = await szuloModul('osszefoglalo');
  const s = osszefoglalo(adatNapi(ADAT_NAPOKKAL('2026-12-14', 5)), HALADAS, '2026-12-14');
  is(new Set(s.match(/\d{4}-\d{2}-\d{2}/g)).size, 30);
});

Deno.test('SZN-07: a napi sorban a küldetésszám és a játékidő percben – 12-09: 2 küldetés, 25 perc 59 mp', async () => {
  const { osszefoglalo } = await szuloModul('osszefoglalo');
  const s = osszefoglalo(adatNapi({ '2026-12-09': [2, 25 * 60 + 59, 0], '2026-12-14': [7, 61 * 60, 0] }), HALADAS, '2026-12-14');
  const sorok = s.split('\n');
  const l9 = sorok.find(l => l.includes('2026-12-09')).replace('2026-12-09', ''), l14 = sorok.slice(1).find(l => l.includes('2026-12-14')).replace('2026-12-14', '');
  ok(/(?<!\d)2(?!\d)/.test(l9) && /(?<!\d)25(?!\d)/.test(l9), `12-09 sora: ${l9}`);
  ok(/(?<!\d)7(?!\d)/.test(l14) && /(?<!\d)61(?!\d)/.test(l14), `12-14 sora: ${l14}`);
});

Deno.test('SZN-01 / SZN-07: a típusonkénti sor a tipusSor mezőit tartalmazza (75 %, 2:40, 10 : 5 (66,7 % kézi), +1)', async () => {
  const { osszefoglalo } = await szuloModul('osszefoglalo');
  const adat = adatNapi({});
  adat.stat = { kulcsminta: [sor(4, 3, 1, 2, 2, 400, 0), sor(6, 3, 1, 3, 3, 880, 1), ...NULLA().slice(2)] };
  adat.modell = { kulcsminta: { e: 1, ablak: 'TTNT' } };
  const s = osszefoglalo(adat, HALADAS, '2026-12-14');
  for (const r of ['75 %', '2:40', '10 : 5 (66,7 % kézi)', '+1']) ok(s.includes(r), `hiányzik: ${r}`);
});

Deno.test('SZN-07: a szint és a megszerzett jelvények száma benne van (5. szint, 13 jelvény)', async () => {
  const { osszefoglalo } = await szuloModul('osszefoglalo');
  const sorok = osszefoglalo(adatNapi({}), HALADAS, '2026-12-14').split('\n');
  ok(sorok.some(l => /szint/i.test(l) && /(?<!\d)5(?!\d)/.test(l)), 'szint-sor 5-tel');
  ok(sorok.some(l => /jelvény/i.test(l) && /(?<!\d)13(?!\d)/.test(l)), 'jelvény-sor 13-mal');
});

Deno.test('SZN-07: ami NEM kerülhet ki – pénz, tételek, név, e-mail, nyers mentés, időbélyeg, idegen kulcs tartalma nincs benne', async () => {
  const { osszefoglalo } = await szuloModul('osszefoglalo');
  const adat = { ...adatNapi(ADAT_NAPOKKAL('2026-12-14', 12)), nev: 'Zétény', idegen: { 'minisziget-v1': '{"nev":"Zétény"}' }, email: 'vinterpeter@gmail.com' };
  const adatStat = { ...adat, stat: { kulcsminta: [sor(4, 3, 1, 2, 2, 400, 0), ...NULLA().slice(1)] } };
  const haladas = { ...HALADAS, nev: 'Zétény', mentes: '{"v":2,"penz":78000}' };
  const s = osszefoglalo(deepFreeze(adatStat), deepFreeze(haladas), '2026-12-14');
  const tilt = ['78000', '78 000', '78 000', 'Ft', 'jelzavaro', 'Jelzavaró', 'Zárnyitó', 'zarfeltoro', 'kapucnis', 'postas', 'Postás', 'kombi', 'TT-101', 'keszek', 'Zétény', 'Zeteny', 'Vinter', 'vinterpeter', '@', 'gmail', 'minisziget', 'tolvajticket', '"v"', 'penz', 'eszkozok', '1765706400000'];
  const talalat = tilt.filter(t => s.includes(t));
  eq(talalat, []);
  ok(!/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s), 'időbélyeg-szerű');
  ok(!/\d{10,}/.test(s), 'hosszú számsor (időbélyeg / mag)');
});

Deno.test('E8-osszefoglalo: nem módosítja a bemenetet (mélyen fagyasztott adat és haladás)', async () => {
  const { osszefoglalo } = await szuloModul('osszefoglalo');
  osszefoglalo(deepFreeze(adatNapi(ADAT_NAPOKKAL('2026-12-14', 3))), deepFreeze(structuredClone(HALADAS)), '2026-12-14');
});

Deno.test('SZN-05/06: a fajlnev(ma) = visszaszerzok-osszefoglalo-<ma>.txt', async () => {
  const { fajlnev } = await szuloModul('fajlnev');
  is(fajlnev('2026-12-14'), 'visszaszerzok-osszefoglalo-2026-12-14.txt');
  is(fajlnev('2027-03-28'), 'visszaszerzok-osszefoglalo-2027-03-28.txt');
});
