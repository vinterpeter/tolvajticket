// E8 – az E6 kódreview apró tételei (interfeszek.md „E8 – az E6 kódreview apró tételei”): a pontKesz / riasztás után munka.eltolas = 0;
// a fuggSzoveg a motivacio.js-ben, a state ↔ mentes körkörös import megszűnik; a fugg 10-es vágása az atallas elemet nem ejti ki;
// rogzit: a fokozatátvitel a kezdő sorról legfeljebb annyit visz, amennyi ott van. Elvárt értékek kézzel.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as S from '../../src/state.js';
import { szerializal } from '../../src/mentes.js';
import { rogzit } from '../../src/adat.js';
import { allasM, indit } from './_e6.js';
import { MOST } from './_e6.js';
import { motivacioModul, deepFreeze, kommentNelkul, SRC } from './_e8.js';

// ---------- state.js: az eltolás nem öröklődik a következő pontra ----------

Deno.test('E8-eltolas: a pontKesz után a munka.eltolas 0 (a következő pont előnézete nem örököl eltolást); a pontKesz előtt az eltolas 1', () => {
  const nyitva = S.pontNyit(allasM('TT-101'), 0, { kezzel: true, eltolasok: { kulcsminta: 1 }, most: MOST });
  is(nyitva.allas.munka.eltolas, 1, 'a nyitott pont eltolása');
  const r = indit(allasM('TT-101'), 0, { opc: { eltolasok: { kulcsminta: 1 } }, ms: 10000 });
  is(r.allas.munka.kesz, 1, 'a pont kész, a küldetés folytatódik');
  is(r.allas.munka.eltolas, 0, 'a pontKesz után 0');
});

Deno.test('E8-eltolas: a következő pont fokozat-előnézete (pontNezet) eltolás nélkül számol a pontKesz után – -1 eltolásnál is', () => {
  for (const e of [1, -1]) {
    const r = indit(allasM('TT-101'), 0, { opc: { eltolasok: { kulcsminta: e } }, ms: 10000 });
    is(r.allas.munka.eltolas, 0, `e = ${e}`);
    const nezet = S.pontNezet(r.allas), ny = S.nyitottPont(r.allas);
    const alap = S.pontNezet(allasM('TT-101', { kesz: 1 }))[ny].fokozat; // ugyanaz a pont, eltolás nélküli munkán
    is(nezet[ny].fokozat, alap, `a bekötés (számpár) előnézete eltolás nélküli, e = ${e}`);
  }
});

Deno.test('E8-eltolas: a riasztás után a munka.eltolas 0 (4 hiba a zárnál, kapucnis: gyanú 100)', () => {
  const r = indit(allasM('TT-101'), 0, { opc: { eltolasok: { kulcsminta: 1 } }, hibak: 4, siker: false });
  is(S.riasztas(r.allas), true, 'riasztás van');
  is(r.allas.munka.eltolas, 0);
});

// ---------- fuggSzoveg a motivacio.js-ben ----------

Deno.test('E8-kor: a motivacio.js exportálja a fuggSzoveg-et (kanonikus kulcssorrend: fordított kulcssorrendű elem ugyanaz a szöveg)', async () => {
  const { fuggSzoveg } = await motivacioModul('fuggSzoveg');
  is(fuggSzoveg({ t: 'jelvenyek', ids: ['a'] }), '{"t":"jelvenyek","ids":["a"]}');
  is(fuggSzoveg({ ids: ['a'], t: 'jelvenyek' }), '{"t":"jelvenyek","ids":["a"]}');
  is(fuggSzoveg({ id: 'szint-2', t: 'jelenet' }), '{"t":"jelenet","id":"szint-2"}');
  is(fuggSzoveg({ n: 3, t: 'szint' }), '{"t":"szint","n":3}');
  is(fuggSzoveg({ finale: true, jelvenyek: ['x'], t: 'atallas' }), '{"t":"atallas","jelvenyek":["x"],"finale":true}');
});

Deno.test('E8-kor: a motivacio.js fuggSzoveg-e ugyanazt adja, mint amit a szerializal a fugg elemeire ír (nincs két kulcssorrend-forrás)', async () => {
  const { fuggSzoveg } = await motivacioModul('fuggSzoveg');
  const fugg = [{ ids: ['a', 'b'], t: 'jelvenyek' }, { n: 2, t: 'szint' }, { id: 'finale', t: 'jelenet' }, { finale: false, jelvenyek: [], t: 'atallas' }];
  const ki = JSON.parse(szerializal({ ...S.ujAllas(1), fugg })).fugg;
  eq(ki.map(e => JSON.stringify(e)), fugg.map(fuggSzoveg));
});

Deno.test('E8-kor: a körkörös import megszűnt – a state.js nem importálja a mentes.js-t; a mentes.js nem a state.js-ből veszi a fuggSzoveg-et', () => {
  const state = kommentNelkul(Deno.readTextFileSync(`${SRC}state.js`));
  const mentes = kommentNelkul(Deno.readTextFileSync(`${SRC}mentes.js`));
  ok(!/from\s+['"]\.\/mentes\.js['"]/.test(state), 'a state.js importál a mentes.js-ből');
  const stateImport = mentes.match(/import\s*\{[^}]*\}\s*from\s*['"]\.\/state\.js['"]/g) ?? [];
  ok(stateImport.every(i => !/\bfuggSzoveg\b/.test(i)), `a mentes.js a state.js-ből importálja a fuggSzoveg-et: ${stateImport.join(' | ')}`);
  ok(/\bfuggSzoveg\b/.test(state) === false || /import[^;]*\bfuggSzoveg\b[^;]*from\s*['"]\.\/motivacio\.js['"]/.test(state), 'a state.js a fuggSzoveg-et a motivacio.js-ből veszi');
});

// ---------- state.js: a fugg 10-es vágása ----------

const ATALLAS = { t: 'atallas', jelvenyek: ['kulcsminta-bronz'], finale: false };
const J = n => ({ t: 'jelenet', id: `x${n}` });

Deno.test('E8-fugg (a): a 10-es vágás az atallas elemet nem ejti ki – a legrégebbi sorban álló atallas megmarad, a legrégebbi MÁS elem esik ki', () => {
  const fugg = [ATALLAS, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(J)];
  const r = indit(allasM('TT-101', {}, { szamlalok: { kulcsminta: 4 }, fugg }), 0, { ms: 10000 }); // 5. kézi zár → bronz → új „jelvenyek” elem
  eq(r.allas.fugg, [ATALLAS, ...[2, 3, 4, 5, 6, 7, 8, 9].map(J), { t: 'jelvenyek', ids: ['kulcsminta-bronz'] }]);
});

Deno.test('E8-fugg (b): az atallas a sor közepén áll – a vágás után is megvan, a sorrend megmarad, az első más elem esik ki', () => {
  const fugg = [J(1), J(2), ATALLAS, ...[3, 4, 5, 6, 7, 8, 9].map(J)];
  const r = indit(allasM('TT-101', {}, { szamlalok: { kulcsminta: 4 }, fugg }), 0, { ms: 10000 });
  eq(r.allas.fugg, [J(2), ATALLAS, ...[3, 4, 5, 6, 7, 8, 9].map(J), { t: 'jelvenyek', ids: ['kulcsminta-bronz'] }]);
});

Deno.test('E8-fugg (c): hosszabb túlcsordulás – 10 elem + szintlépés, jelenet és jelvény (3 új) a lezáráskor: az atallas megmarad, összesen legfeljebb 10', () => {
  const fugg = [ATALLAS, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(J)];
  const a = allasM('TT-101', { kesz: 2 }, { fugg, hirnev: 10, szamlalok: { kulcsminta: 4 } });
  const r = indit(a, 2, { ms: 1000 });
  ok(r.allas.fugg.length <= 10, `hossz: ${r.allas.fugg.length}`);
  ok(r.allas.fugg.some(e => e.t === 'atallas'), 'az atallas elem elveszett');
  ok(!r.allas.fugg.some(e => e.id === 'x1'), 'a legrégebbi más elemnek ki kellett esnie');
});

Deno.test('E8-fugg (c2): az atallas a második elem, a lezárás 3 új elemet ad (szint, jelenet, jelvények) – a 3 legrégebbi MÁS elem esik ki, az atallas a helyén marad', () => {
  const fugg = [J(1), ATALLAS, ...[2, 3, 4, 5, 6, 7, 8, 9].map(J)];
  const a = allasM('TT-101', { kesz: 2 }, { fugg, hirnev: 10 });
  const r = indit(a, 2, { ms: 1000 });
  is(r.allas.fugg.length, 10);
  eq(r.allas.fugg[0], ATALLAS);
  eq(r.allas.fugg.slice(1, 7), [4, 5, 6, 7, 8, 9].map(J));
  eq(r.allas.fugg[7], { t: 'szint', n: 2 });
  eq(r.allas.fugg[8], { t: 'jelenet', id: 'szint-2' });
  is(r.allas.fugg[9].t, 'jelvenyek');
});

Deno.test('E8-fugg (d): a feladom sem ejti ki az atallas elemet (a sor már 10 hosszú, nincs új elem: változatlan)', () => {
  const fugg = [ATALLAS, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(J)];
  const r = S.feladom(allasM('TT-101', {}, { fugg }), { most: MOST });
  ok(!r.hiba, r.hiba);
  eq(r.allas.fugg, fugg);
});

// ---------- adat.js rogzit: a fokozatátvitel legfeljebb annyit visz, amennyi ott van ----------

const stat0 = (...sorok) => { const s = [0, 1, 2, 3].map(() => [0, 0, 0, 0, 0, 0, 0]); for (const [i, sor] of sorok) s[i] = sor; return s; };
const adat0 = stat => ({ v: 1, atallva: true, stat: { kulcsminta: stat }, modell: {}, napi: {}, korlat: { mod: 'ki', ertek: 0, nap: null }, felold: { nap: null, db: 0, perc: 0 }, zar: { nap: null, utolso: false, korlat: null }, sziv: 0 });
const siker = (kezdo, fok, k = {}) => ({ tipus: 'pontKesz', kimenet: { feladvany: 'kulcsminta', kezdoFokozat: kezdo, fokozat: fok, kimenet: 'tiszta', hibak: 0, konnyitesek: 0, ido_mp: 10, modellbe: false, ...k } });

Deno.test('E8-rogzit (a): a kezdő sor kiürült (másik fül törölte) – a sikeres sor nem kap hibát és könnyítést, az indítás legalább a kimenetek száma', () => {
  const r = rogzit(deepFreeze(adat0(stat0())), siker(2, 1, { hibak: 3, konnyitesek: 1 }));
  eq(r.stat.kulcsminta[2], [0, 0, 0, 0, 0, 0, 0], 'a kezdő sor nem megy negatívba');
  eq(r.stat.kulcsminta[1], [1, 1, 0, 0, 0, 10, 0], 'a sikeres sor: indít 1 (a kimenetek száma), hiba 0, könnyítés 0');
});

Deno.test('E8-rogzit (b): a kezdő sorban kevesebb van, mint az átviendő – csak annyi kerül át, amennyi ott van (min(n, kezdo[i]))', () => {
  const adat = adat0(stat0([2, [1, 0, 0, 0, 2, 0, 1]]));
  const r = rogzit(deepFreeze(adat), siker(2, 1, { hibak: 3, konnyitesek: 2 }));
  eq(r.stat.kulcsminta[2], [0, 0, 0, 0, 0, 0, 0], 'a kezdő sor lenullázva (indít 1, hiba 2, könnyítés 1 átvíve)');
  eq(r.stat.kulcsminta[1], [1, 1, 0, 0, 2, 10, 1], 'a sikeres sor csak a ténylegesen átvitt hibát és könnyítést kapja');
});

Deno.test('E8-rogzit (c): a kezdő sorban pont annyi van, amennyi átvitelre kerül – a szokásos eset változatlan (indít 1, hiba 3, könnyítés 1 átmegy)', () => {
  const adat = adat0(stat0([2, [1, 0, 0, 0, 3, 0, 1]]));
  const r = rogzit(deepFreeze(adat), siker(2, 1, { hibak: 3, konnyitesek: 1 }));
  eq(r.stat.kulcsminta[2], [0, 0, 0, 0, 0, 0, 0]);
  eq(r.stat.kulcsminta[1], [1, 1, 0, 0, 3, 10, 1]);
});

Deno.test('E8-rogzit (d): a kezdő sorban több van, mint amennyit az indítás átvisz – a többi (másik indításoké) a kezdő sorban marad', () => {
  const adat = adat0(stat0([2, [5, 2, 1, 0, 7, 100, 4]]));
  const r = rogzit(deepFreeze(adat), siker(2, 1, { hibak: 3, konnyitesek: 1 }));
  eq(r.stat.kulcsminta[2], [4, 2, 1, 0, 4, 100, 3]);
  eq(r.stat.kulcsminta[1], [1, 1, 0, 0, 3, 10, 1]);
});

Deno.test('E8-rogzit (e): az átvitel a `siker` / `menekult` eseményre is ugyanígy védett (kiürült kezdő sor)', () => {
  for (const tipus of ['siker', 'menekult']) {
    const r = rogzit(adat0(stat0()), { ...siker(2, 1, { hibak: 2, konnyitesek: 1 }), tipus });
    eq(r.stat.kulcsminta[1], [1, 1, 0, 0, 0, 10, 0], tipus);
    eq(r.stat.kulcsminta[2], [0, 0, 0, 0, 0, 0, 0], tipus);
  }
});
