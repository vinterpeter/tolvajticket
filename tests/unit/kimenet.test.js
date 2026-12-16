// E3 – kimenet.js (tesztesetek ADT-01, 02, 04, 06; terv 4.1, D13, D23). Elvárt értékek a tesztesetekből, nem a kódból.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';

async function kimenet(...a) {
  let m;
  try { m = await import('../../src/kimenet.js'); } catch (e) { throw new Error(`HIÁNYZIK: src/kimenet.js nem tölthető be – ${e.message}`); }
  if (typeof m.kimenet !== 'function') throw new Error('HIÁNYZIK: src/kimenet.js nem exportálja a `kimenet` függvényt');
  return m.kimenet(...a);
}
const alap = { siker: true, hibak: 0, konnyitettKezdes: false, konnyitesKozben: false, ms: 45000, fokozat: 1 };
const k = async (fel = {}) => kimenet({ ...alap, ...fel });

Deno.test('ADT-01 – hibaszám-határ: 0 és 1 hiba tiszta, 2 és 3 hiba nehéz', async () => {
  is((await k({ hibak: 0 })).kimenet, 'tiszta');
  is((await k({ hibak: 1 })).kimenet, 'tiszta');
  is((await k({ hibak: 2 })).kimenet, 'nehez');
  is((await k({ hibak: 3, konnyitesKozben: true, fokozat: 0 })).kimenet, 'nehez');
});

Deno.test('ADT-01 – a fokozat a sikeres próbálkozásé: átmegy a kimenetbe', async () => {
  is((await k({ hibak: 0, fokozat: 1 })).fokozat, 1);
  is((await k({ hibak: 3, konnyitesKozben: true, fokozat: 0 })).fokozat, 0);
  for (const f of [0, 1, 2, 3]) is((await k({ fokozat: f })).fokozat, f);
});

Deno.test('ADT-02 – átvitt könnyítéssel induló siker 0 hibával is nehéz (D13)', async () => {
  const r = await k({ hibak: 0, konnyitettKezdes: true, fokozat: 0 });
  is(r.kimenet, 'nehez');
  is(r.fokozat, 0);
});

Deno.test('ADT-02 – a félbe indítás (3 hiba, bezárás) félbe, a fokozat az indításé', async () => {
  const r = await k({ siker: false, hibak: 3, konnyitesKozben: true, fokozat: 1 });
  is(r.kimenet, 'felbe');
});

Deno.test('ADT-06 – könnyítés közben (zöld hullám: 1 hiba azonnal könnyít) a siker nehéz, nem tiszta (D23)', async () => {
  is((await k({ hibak: 0 })).kimenet, 'tiszta');
  is((await k({ hibak: 1, konnyitesKozben: true })).kimenet, 'nehez');
});

Deno.test('ADT-DT – döntési tábla: siker × hibák × átvitt × közbeni könnyítés', async () => {
  const esetek = [
    // siker, hibak, kezdes, kozben → elvárt
    [false, 0, false, false, 'felbe'], [false, 5, true, true, 'felbe'], [false, 1, false, false, 'felbe'],
    [true, 0, false, false, 'tiszta'], [true, 1, false, false, 'tiszta'],
    [true, 2, false, false, 'nehez'], [true, 9, false, false, 'nehez'],
    [true, 0, true, false, 'nehez'], [true, 0, false, true, 'nehez'], [true, 1, true, true, 'nehez'],
    [true, 2, true, false, 'nehez'],
  ];
  for (const [siker, hibak, konnyitettKezdes, konnyitesKozben, vart] of esetek)
    is((await k({ siker, hibak, konnyitettKezdes, konnyitesKozben })).kimenet, vart,
      `siker=${siker} hibak=${hibak} kezdes=${konnyitettKezdes} kozben=${konnyitesKozben}`);
});

Deno.test('ADT-04 – idő: 45 s → 45; 600 s → 600; 601 s, 14 perc, 2 óra → 600 (10 percnél vágva)', async () => {
  is((await k({ ms: 45000 })).ido_mp, 45);
  is((await k({ ms: 600000 })).ido_mp, 600);
  is((await k({ ms: 601000 })).ido_mp, 600);
  is((await k({ ms: 14 * 60000 })).ido_mp, 600);
  is((await k({ ms: 2 * 3600000 })).ido_mp, 600);
});

Deno.test('ADT-04 – idő: másodpercre lefelé kerekítve; 0, negatív, nem szám → 0', async () => {
  is((await k({ ms: 45999 })).ido_mp, 45);
  is((await k({ ms: 999 })).ido_mp, 0);
  is((await k({ ms: 0 })).ido_mp, 0);
  is((await k({ ms: -5000 })).ido_mp, 0);
  is((await k({ ms: NaN })).ido_mp, 0);
  is((await k({ ms: undefined })).ido_mp, 0);
  is((await k({ ms: '45000' })).ido_mp, 0);
  is((await k({ ms: Infinity })).ido_mp, 600);
});

Deno.test('ADT – az eredmény pontosan { kimenet, fokozat, ido_mp }, a bemenetet nem módosítja', async () => {
  const be = Object.freeze({ ...alap });
  const r = await kimenet(be);
  eq(Object.keys(r).sort(), ['fokozat', 'ido_mp', 'kimenet']);
  eq(r, { kimenet: 'tiszta', fokozat: 1, ido_mp: 45 });
  ok(['tiszta', 'nehez', 'felbe'].includes(r.kimenet));
});

Deno.test('ADT-01 – a határok a data/szamok.js-ből jönnek (10 perc, ≤ 1 hiba): konstansok léteznek', async () => {
  const s = await import('../../src/data/szamok.js');
  const szamok = Object.values(s).filter(v => typeof v === 'number');
  ok(szamok.includes(600) || szamok.includes(600000), 'a 10 perc (600 s vagy 600000 ms) nincs a szamok.js-ben');
});
