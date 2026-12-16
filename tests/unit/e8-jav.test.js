// E8 kódreview 1. kör javításai (review-kod-E8-1.md): reprodukáló egységtesztek. SZK-09 / D18 (a kérdés-gyár megnyitások
// között is megjegyzi az előző párt), IDO-28 / D6 (a szülői kérdéstől a nézet bezárásáig a játékidő áll), az Új játék
// kérdés-feltétele (jövőbeli mentés), a szülői írások sikertelensége, a lezáró újraszámolása adatváltozáskor.
import { deepStrictEqual as eq, ok, strictEqual as is, notDeepStrictEqual as ne } from 'node:assert/strict';
import { jatekH, MA, K } from './_e6.js';

async function szulo() {
  const m = await import('../../src/szulo.js');
  if (typeof m.kerdezo !== 'function') throw new Error('HIÁNYZIK: src/szulo.js nem exportálja (függvényként): kerdezo');
  return m;
}
async function logika(...nevek) {
  let m;
  try { m = await import('../../src/felulet-logika.js'); } catch (e) { throw new Error(`HIÁNYZIK: src/felulet-logika.js nem tölthető be – ${e.message}`); }
  for (const n of nevek) if (typeof m[n] !== 'function') throw new Error(`HIÁNYZIK: src/felulet-logika.js nem exportálja (függvényként): ${n}`);
  return m;
}
/** Determinisztikus [0, 1) generátor (LCG). */
const lcg = (s = 1) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const KORLAT_PERC = n => ({ korlat: { mod: 'perc', ertek: n, nap: '2026-12-01' }, napi: {} });
const mpOf = h => h.adat().napi[MA]?.[1] ?? 0;
const tick = (h, n) => { for (let i = 0; i < n; i++) { h.ora.t += 5000; h.j.utem(); } };

// ---------- SZK-09 / D18 ----------

Deno.test('SZK-09 (D18): a kerdezo(rng) gyár 1000 egymás utáni kérdésénél soha nem egyezik két szomszédos, és mind a tartományban van', async () => {
  const { kerdezo } = await szulo();
  const k = kerdezo(lcg(7));
  let elozo = k();
  for (let i = 0; i < 1000; i++) {
    const most = k();
    ok(Number.isInteger(most.a) && most.a >= 12 && most.a <= 19 && Number.isInteger(most.b) && most.b >= 3 && most.b <= 9, JSON.stringify(most));
    ne(most, elozo, `a ${i + 1}. kérdés ugyanaz, mint az előző`);
    elozo = most;
  }
});

Deno.test('SZK-09 (D18): konstans rng mellett (0 és 0,999999) sincs végtelen ciklus, és a szomszédos kérdések különböznek', async () => {
  const { kerdezo } = await szulo();
  for (const c of [0, 0.999999, 0.5]) {
    const k = kerdezo(() => c);
    const sor = Array.from({ length: 50 }, () => k());
    for (let i = 1; i < sor.length; i++) ne(sor[i], sor[i - 1], `rng=${c}, ${i}. kérdés`);
  }
});

Deno.test('SZK-09 (D18): két külön gyár független (a megnyitások közti emlék a gyáré, nem globális)', async () => {
  const { kerdezo } = await szulo();
  const a = kerdezo(() => 0), b = kerdezo(() => 0);
  eq(a(), b());
});

// ---------- IDO-28 / D6 ----------

Deno.test('IDO-28 (D6): szuloModban – 5 perc játék, 6 perc a szülői kérdésnél és a nézetben, 4 perc játék → 9 perc (540…545 mp), elfogadható', async () => {
  const { szuloModban } = await logika('szuloModban');
  const h = await jatekH({ adat: KORLAT_PERC(10) });
  tick(h, 60);
  const r = await szuloModban(h.j, async () => {
    tick(h, 36);                      // 3 perc a kérdésnél
    await Promise.resolve();
    tick(h, 36);                      // 3 perc a nézetben
    return 'kesz';
  });
  is(r, 'kesz', 'a szuloModban a belső függvény eredményét adja');
  is(mpOf(h), 300, 'a szülői részben nem nőtt');
  tick(h, 48);
  const mp = mpOf(h);
  ok(mp >= 540 && mp <= 545, `játékidő: ${mp} mp`);
  ok(!h.j.elfogad('TT-101').hiba, 'elfogadható (9 < 10 perc)');
});

Deno.test('IDO-28 (D6): szuloModban – Mégse (hamis) és kivétel után is visszakapcsol: a játékidő utána újra számol', async () => {
  const { szuloModban } = await logika('szuloModban');
  const h = await jatekH({ adat: KORLAT_PERC(30) });
  is(await szuloModban(h.j, async () => { tick(h, 72); return false; }), false);
  is(mpOf(h), 0);
  tick(h, 12);
  ok(mpOf(h) >= 60 && mpOf(h) <= 65, `Mégse után: ${mpOf(h)}`);
  let dobott = false;
  try { await szuloModban(h.j, async () => { tick(h, 12); throw new Error('x'); }); } catch { dobott = true; }
  ok(dobott, 'a kivétel továbbmegy');
  const elotte = mpOf(h);
  tick(h, 12);
  ok(mpOf(h) - elotte >= 55, `kivétel után újra számol (${mpOf(h) - elotte} mp)`);
});

Deno.test('IDO-28 (D6): szuloModban – egymásba ágyazva (a szülői nézet saját be/ki kapcsolása) a külső végéig áll az idő', async () => {
  const { szuloModban } = await logika('szuloModban');
  const h = await jatekH({ adat: KORLAT_PERC(30) });
  await szuloModban(h.j, async () => {
    tick(h, 12);
    await szuloModban(h.j, async () => { tick(h, 12); });
    tick(h, 12);                     // a belső vége után a kérdés-ágban még szülői mód
  });
  is(mpOf(h), 0);
});

// ---------- Új játék: kérdés feltétele ----------

Deno.test('SZK-12 + jövőbeli mentés: kellSzuloKerdes – haladásnál vagy csak olvasható (jövőbeli) mentésnél kérdez, szülői sarokból (szuloKesz) nem', async () => {
  const { kellSzuloKerdes } = await logika('kellSzuloKerdes');
  is(kellSzuloKerdes({ csakOlvas: false, haladas: false, szuloKesz: false }), false);
  is(kellSzuloKerdes({ csakOlvas: false, haladas: true, szuloKesz: false }), true);
  is(kellSzuloKerdes({ csakOlvas: true, haladas: false, szuloKesz: false }), true);
  is(kellSzuloKerdes({ csakOlvas: true, haladas: true, szuloKesz: true }), false);
});

// ---------- szülői írások ----------

Deno.test('Szülői írás: szuloIras – hamis visszatérésnél egyszer jelez és hamisat ad; igaznál nem jelez', async () => {
  const { szuloIras } = await logika('szuloIras');
  const jelzesek = [];
  is(szuloIras(() => false, () => jelzesek.push(1)), false);
  eq(jelzesek, [1]);
  is(szuloIras(() => true, () => jelzesek.push(2)), true);
  eq(jelzesek, [1]);
});

Deno.test('Szülői írás: a jatek.felold csak-olvasható (jövőbeli) adatnál hamisat ad – a felület ezt jelzi és a gombot nem tiltja', async () => {
  const { szuloIras } = await logika('szuloIras');
  const h = await jatekH({ adat: KORLAT_PERC(30) });
  h.st.setItem(K.ADAT, JSON.stringify({ ...JSON.parse(h.st.getItem(K.ADAT)), v: 99 }));
  let jelzett = 0;
  const r = szuloIras(() => h.j.felold({ perc: 1 }), () => jelzett++);
  is(r, false);
  is(jelzett, 1);
});

// ---------- lezáró újraszámolása adatváltozáskor ----------

const A = (korlat, felold = { nap: MA, db: 0, perc: 0 }) => ({ korlat, felold, napi: {} });

Deno.test('Lezáró (E8-jav 8): lezaroUjra – az álló lezárót csak korlát- vagy feloldás-változás nyitja; törlés / más adat nem', async () => {
  const { lezaroUjra } = await logika('lezaroUjra');
  const k = { mod: 'db', ertek: 3, nap: '2026-12-01' };
  const elotte = A(k);
  is(lezaroUjra({ eddig: true, uj: false, elotte, utana: { ...elotte, stat: {}, napi: { [MA]: [3, 0, 0] } } }), true, 'Adatok törlése: marad');
  is(lezaroUjra({ eddig: true, uj: false, elotte, utana: A(k, { nap: MA, db: 1, perc: 0 }) }), false, 'feloldás: nyit');
  is(lezaroUjra({ eddig: true, uj: false, elotte, utana: A({ ...k, ertek: 5, nap: MA }) }), false, 'korlát-változás: nyit');
  is(lezaroUjra({ eddig: false, uj: true, elotte, utana: elotte }), true, 'perc-mód: a másik ablak játékideje bezárhat');
  is(lezaroUjra({ eddig: false, uj: false, elotte, utana: elotte }), false);
});
