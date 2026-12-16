// E6 – adat.js műveletek: rogzit(adat, esemeny) és felbe(sor) (tesztesetek ADT-01, 02, 04, 05, 06, 08, 11, 12 adatoldala; spec Adatgyűjtés).
// Szerződés (interfeszek.md E6 / adat.js): a `stat[tipus][fokozat]` sora [indit, tiszta, nehez, auto, hibak, ido_mp, konnyites];
// hiányzó típus 4 × 7 nullával jön létre; minden érték 10⁹-nél vágva; a bemenet nem módosul; ismeretlen esemény → változatlan.
// Az elvárt sorok kézzel számoltak (a sorok összefűzése a fenti szabályokból), nem a kód képletéből.
import { deepStrictEqual as eq, strictEqual as is } from 'node:assert/strict';
import { adatModul, ujAdatAlap, fagy } from './_e6.js';

const NULLA = () => [0, 0, 0, 0, 0, 0, 0];
const SOROK = (felul = {}) => [0, 1, 2, 3].map(f => felul[f] ?? NULLA());

const inditva = (feladvany, fokozat, kezzel = true) => ({ tipus: 'inditva', feladvany, fokozat, kezzel });
const hiba = (feladvany, fokozat, { kezzel = true, konnyit = false } = {}) => ({ tipus: 'hiba', pont: 'x', gyanu: 25, feladvany, fokozat, kezzel, konnyit });
const kimenet = (feladvany, { kezdo, fokozat = kezdo, kim = 'tiszta', hibak = 0, konnyitesek = 0, ido = 10, modellbe = true } = {}) =>
  ({ feladvany, kezdoFokozat: kezdo, fokozat, kimenet: kim, hibak, konnyitesek, ido_mp: ido, modellbe });
const pontKesz = k => ({ tipus: 'pontKesz', pont: 'x', kimenet: k });

async function futtat(esemenyek, kezdo) {
  const { rogzit } = await adatModul('rogzit');
  let a = fagy(structuredClone(kezdo ?? await ujAdatAlap()));
  for (const e of esemenyek) a = fagy(structuredClone(rogzit(a, fagy(structuredClone(e)))));
  return a;
}

Deno.test('E6-rogzit: inditva kézi – indit +1 a fokozat sorában, a hiányzó típus 4 × 7 nullával jön létre; a többi mező változatlan', async () => {
  const alap = await ujAdatAlap();
  const a = await futtat([inditva('kulcsminta', 1)], alap);
  eq(a.stat, { kulcsminta: SOROK({ 1: [1, 0, 0, 0, 0, 0, 0] }) });
  eq({ ...a, stat: {} }, { ...alap, stat: {} });
});

Deno.test('E6-rogzit: inditva automata (kezzel hamis) – nem rögzít semmit', async () => {
  const alap = await ujAdatAlap();
  eq(await futtat([inditva('kulcsminta', 0, false)], alap), alap);
});

Deno.test('E6-rogzit: hiba kézi – hibak +1 a (kezdő) fokozat sorában; konnyit esetén konnyites +1 is; konnyit nélkül nem', async () => {
  const a = await futtat([inditva('szampar', 2), hiba('szampar', 2), hiba('szampar', 2), hiba('szampar', 2, { konnyit: true })]);
  eq(a.stat.szampar[2], [1, 0, 0, 0, 3, 0, 1]);
  eq(a.stat.szampar[1], NULLA());
});

Deno.test('E6-rogzit: hiba automata indításnál, feladvány nélkül (régi mentés félbehagyott futása) vagy régi alakban – nem rögzít', async () => {
  const alap = await ujAdatAlap();
  eq(await futtat([hiba('szampar', 1, { kezzel: false })], alap), alap);
  eq(await futtat([{ tipus: 'hiba', pont: 'x', feladvany: null, fokozat: null, kezzel: false, konnyit: false }], alap), alap);
  eq(await futtat([{ tipus: 'hiba', pont: 'x', gyanu: 25 }], alap), alap, 'a régi alakú hiba esemény nem változtat');
});

Deno.test('ADT-01 (0/1/2 hiba, azonos fokozat): tiszta ≤ 1 hibával, nehéz ≥ 2 hibával; indit = max(indit, tiszta + nehez); ido_mp összeadódik', async () => {
  const k = (n, ido) => [inditva('kulcsminta', 1), ...Array.from({ length: n }, () => hiba('kulcsminta', 1)),
    pontKesz(kimenet('kulcsminta', { kezdo: 1, kim: n <= 1 ? 'tiszta' : 'nehez', hibak: n, ido }))];
  const a = await futtat([...k(0, 30), ...k(1, 40), ...k(2, 50)]);
  eq(a.stat.kulcsminta[1], [3, 2, 1, 0, 3, 120, 0]);
});

Deno.test('ADT-01 (3 hiba): a 3. hiba utáni könnyítés – a siker a könnyebb (0.) fokozaton, az indítás, a hibák és a könnyítés átkerülnek a sikeres sorra', async () => {
  const a = await futtat([inditva('kulcsminta', 1), hiba('kulcsminta', 1), hiba('kulcsminta', 1), hiba('kulcsminta', 1, { konnyit: true }),
    pontKesz(kimenet('kulcsminta', { kezdo: 1, fokozat: 0, kim: 'nehez', hibak: 3, konnyitesek: 1, ido: 25 }))]);
  eq(a.stat.kulcsminta, SOROK({ 0: [1, 0, 1, 0, 3, 25, 1] }));
});

Deno.test('ADT-02: átvitt könnyítés – félbe a kezdő soron (fokozat 1: 3 hiba, 1 könnyítés), az újranyitás 0. fokozaton nehéz siker 0 hibával', async () => {
  const a = await futtat([
    inditva('kulcsminta', 1), hiba('kulcsminta', 1), hiba('kulcsminta', 1), hiba('kulcsminta', 1, { konnyit: true }),   // bezárás (félbe)
    inditva('kulcsminta', 0), pontKesz(kimenet('kulcsminta', { kezdo: 0, fokozat: 0, kim: 'nehez', hibak: 0, konnyitesek: 0, ido: 7 })),
  ]);
  eq(a.stat.kulcsminta, SOROK({ 0: [1, 0, 1, 0, 0, 7, 0], 1: [1, 0, 0, 0, 3, 0, 1] }));
});

Deno.test('E6-rogzit: a fokozatváltós siker a kezdő soron 0-nál vág (nincs negatív érték, ha az indítás nem volt rögzítve; E8: üres kezdő sorról nem visz át hibát és könnyítést)', async () => {
  const a = await futtat([pontKesz(kimenet('robot', { kezdo: 2, fokozat: 1, kim: 'nehez', hibak: 3, konnyitesek: 1, ido: 9 }))]);
  eq(a.stat.robot, SOROK({ 1: [1, 0, 1, 0, 0, 9, 0] }));
});

Deno.test('E6-rogzit: indit := max(indit, tiszta + nehez) – rögzített indítás nélküli sikerek is legalább annyi indítást adnak', async () => {
  const a = await futtat([pontKesz(kimenet('allkep', { kezdo: 0 })), pontKesz(kimenet('allkep', { kezdo: 0, kim: 'nehez', hibak: 2 }))]);
  eq(a.stat.allkep[0], [2, 1, 1, 0, 0, 20, 0]);
});

Deno.test('ADT-04: az idő a kimenetben már vágott (ido_mp); a rogzit összead – 45 + 600 + 600 = 1245', async () => {
  const a = await futtat([pontKesz(kimenet('aramkor', { kezdo: 0, ido: 45 })), pontKesz(kimenet('aramkor', { kezdo: 0, ido: 600 })), pontKesz(kimenet('aramkor', { kezdo: 0, ido: 600 }))]);
  is(a.stat.aramkor[0][5], 1245);
});

Deno.test('ADT-05 / ADT-12 (adat oldal): automata mezős pontKesz → auto +1 a fokozat sorában, tiszta/nehez/indit nem nő; siker esemény automata mezővel ugyanígy', async () => {
  const a = await futtat([inditva('kulcsminta', 0, false), { tipus: 'pontKesz', pont: 'zar', automata: { feladvany: 'kulcsminta', fokozat: 0 } },
    { tipus: 'siker', ticket: 'TT-101', fok: 1, automata: { feladvany: 'kulcsminta', fokozat: 0 } },
    { tipus: 'pontKesz', pont: 'zar', automata: { feladvany: 'kulcsminta', fokozat: 2 } }]);
  eq(a.stat.kulcsminta, SOROK({ 0: [0, 0, 0, 2, 0, 0, 0], 2: [0, 0, 0, 1, 0, 0, 0] }));
});

Deno.test('E6-rogzit: a menekult esemény kimenettel / automata mezővel ugyanúgy rögzül (zöld hullam; modellbe hamis → a modell nem változik)', async () => {
  const k = kimenet('zoldhullam', { kezdo: 2, fokozat: 1, kim: 'nehez', hibak: 1, konnyitesek: 1, ido: 20, modellbe: false });
  const a = await futtat([inditva('zoldhullam', 2), hiba('zoldhullam', 2, { konnyit: true }), { tipus: 'menekult', ticket: 'TT-301', jutalom: null, kimenet: k },
    { tipus: 'menekult', ticket: 'TT-301', jutalom: null, automata: { feladvany: 'zoldhullam', fokozat: 0 } }]);
  eq(a.stat.zoldhullam, SOROK({ 0: [0, 0, 0, 1, 0, 0, 0], 1: [1, 0, 1, 0, 1, 20, 1] }));
  eq(a.modell, {});
});

Deno.test('E6-rogzit: modellbe → a modell a kimenetből frissül (T/N), különben nem; 5 tiszta → e = +1, üres ablak; 4 tiszta → e 0, ablak "TTTT"', async () => {
  const t = i => pontKesz(kimenet('szampar', { kezdo: 1, modellbe: true, ido: i }));
  const ot = await futtat(Array.from({ length: 5 }, () => t(1)));
  eq(ot.modell, { szampar: { e: 1, ablak: '' } });
  const negy = await futtat(Array.from({ length: 4 }, () => t(1)));
  eq(negy.modell, { szampar: { e: 0, ablak: 'TTTT' } });
  const nehezek = await futtat(Array.from({ length: 5 }, () => pontKesz(kimenet('szampar', { kezdo: 1, kim: 'nehez', hibak: 2 }))));
  eq(nehezek.modell, { szampar: { e: -1, ablak: '' } });
  const nincs = await futtat(Array.from({ length: 5 }, () => pontKesz(kimenet('aramkor', { kezdo: 3, modellbe: false }))));
  eq(nincs.modell, {}, 'modellbe: false → a modell nem változik (MOD-15, ADT-08)');
  eq(nincs.stat.aramkor[3], [5, 5, 0, 0, 0, 50, 0], 'de a statisztikában ott van (ADT-08)');
});

Deno.test('E6-rogzit: a modell egy meglévő állapotból folytatódik (TTTT + T → e +1)', async () => {
  const alap = await ujAdatAlap({ modell: { robot: { e: 0, ablak: 'TTTT' } } });
  const a = await futtat([pontKesz(kimenet('robot', { kezdo: 1 }))], alap);
  eq(a.modell.robot, { e: 1, ablak: '' });
});

Deno.test('E6-rogzit: minden érték 10⁹-nél vágva (indit, tiszta, auto, hibak, ido_mp, konnyites)', async () => {
  const E9 = 1e9;
  const alap = await ujAdatAlap({ stat: { kulcsminta: SOROK({ 1: [E9, E9, E9 - 1, E9, E9, E9 - 100, E9] }) } });
  const a = await futtat([inditva('kulcsminta', 1), hiba('kulcsminta', 1, { konnyit: true }),
    pontKesz(kimenet('kulcsminta', { kezdo: 1, kim: 'tiszta', ido: 600 })),
    { tipus: 'pontKesz', pont: 'x', automata: { feladvany: 'kulcsminta', fokozat: 1 } }], alap);
  eq(a.stat.kulcsminta[1], [E9, E9, E9 - 1, E9, E9, E9, E9]);
});

Deno.test('E6-rogzit: ismeretlen vagy nem rögzítendő esemény → változatlan adat', async () => {
  const alap = await ujAdatAlap({ stat: { kulcsminta: SOROK({ 1: [2, 1, 0, 0, 0, 5, 0] }) } });
  const esemenyek = [{ tipus: 'elfogadva', ticket: 'TT-101' }, { tipus: 'szintlepes', szint: 2 }, { tipus: 'jelveny', ids: ['kulcsminta-bronz'] },
    { tipus: 'riasztas' }, { tipus: 'feladva', ticket: 'TT-101' }, { tipus: 'menekult', ticket: 'TT-101', jutalom: null }, { tipus: 'vasarlas', tetel: 'zarfeltoro' },
    { tipus: 'valami-ismeretlen' }, {}];
  for (const e of esemenyek) eq(await futtat([e], alap), alap, JSON.stringify(e));
});

Deno.test('E6-rogzit: a bemenet nem módosul (mélyen fagyasztott adat és esemény), az eredmény új objektum', async () => {
  const { rogzit } = await adatModul('rogzit');
  const alap = fagy(await ujAdatAlap({ stat: { kulcsminta: SOROK({ 1: [1, 0, 0, 0, 0, 0, 0] }) } }));
  const e = fagy(pontKesz(kimenet('kulcsminta', { kezdo: 1 })));
  const uj = rogzit(alap, e);
  eq(alap.stat.kulcsminta[1], [1, 0, 0, 0, 0, 0, 0]);
  eq(uj.stat.kulcsminta[1], [1, 1, 0, 0, 0, 10, 0]);
});

Deno.test('ADT-11: vegyes kimenetek – az összegek fokozatonként és típusonként egyeznek a naplóval (kézzel számolt sorok)', async () => {
  const a = await futtat([
    inditva('kulcsminta', 1), pontKesz(kimenet('kulcsminta', { kezdo: 1, ido: 40 })),                                              // tiszta
    inditva('kulcsminta', 1), hiba('kulcsminta', 1), hiba('kulcsminta', 1), pontKesz(kimenet('kulcsminta', { kezdo: 1, kim: 'nehez', hibak: 2, ido: 100 })),
    inditva('kulcsminta', 1),                                                                                                        // félbe
    inditva('kulcsminta', 1, false), { tipus: 'pontKesz', pont: 'zar', automata: { feladvany: 'kulcsminta', fokozat: 1 } },          // automata
    inditva('szampar', 0), pontKesz(kimenet('szampar', { kezdo: 0, ido: 12 })),
  ]);
  eq(a.stat, {
    kulcsminta: SOROK({ 1: [3, 1, 1, 1, 2, 140, 0] }),
    szampar: SOROK({ 0: [1, 1, 0, 0, 0, 12, 0] }),
  });
  const { felbe } = await adatModul('felbe');
  is(felbe(a.stat.kulcsminta[1]), 1);
  is(felbe(a.stat.szampar[0]), 0);
});

Deno.test('E6-felbe: max(0, indit − tiszta − nehez)', async () => {
  const { felbe } = await adatModul('felbe');
  is(felbe([5, 2, 1, 9, 9, 9, 9]), 2);
  is(felbe([3, 3, 0, 0, 0, 0, 0]), 0);
  is(felbe([1, 2, 2, 0, 0, 0, 0]), 0, 'a betöltéskori invariáns helyett: nem negatív');
  is(felbe([0, 0, 0, 0, 0, 0, 0]), 0);
  is(felbe([1000000000, 0, 0, 0, 0, 0, 0]), 1000000000);
});
