// E6 – state.js integráció, 1. rész: pontNyit (eltolás, munka.indit, inditva), a futás fokozata az eltolással, probalkozas (hiba esemény
// új mezői, kimenet, automata, riasztás, régi mentés). Tesztesetek: ADT-01, 02, 04, 05, 06, 07, 08, MOD-15/31 (állapotszint).
// A 2. rész (jelvény, lezárás, ünneplési sor, nyugtaz, KNY-03): e6-lezaras.test.js. Szerződés: interfeszek.md E6 / state.js.
// Elvárt értékek kézzel, a tesztesetekből és a spec-számokból (Fok 1: Zár (kulcsminta, eszköz nélkül kiinduló 1), Bekötés (szampar,
// zsákmány), Elhajtás; kapucnis: +25 gyanú hibánként; a 3. hiba után könnyítés).
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as S from '../../src/state.js';
import { MOST, allasM, indit, nyit, proba, reszben, esemenyek, kimenetek, adatModul, ujAdatAlap } from './_e6.js';

const T1 = MOST + 60000;

// ---------- pontNyit ----------

const ELTOLAS_ESETEK = [
  ['nincs eltolasok', undefined, 0, 1], ['üres eltolasok', {}, 0, 1], ['+1', { kulcsminta: 1 }, 1, 2], ['−1', { kulcsminta: -1 }, -1, 0],
  ['másik típus +1', { szampar: 1 }, 0, 1], ['érvénytelen: 2', { kulcsminta: 2 }, 0, 1], ['érvénytelen: "1"', { kulcsminta: '1' }, 0, 1],
  ['érvénytelen: null', { kulcsminta: null }, 0, 1], ['érvénytelen: 0.5', { kulcsminta: 0.5 }, 0, 1], ['érvénytelen: NaN', { kulcsminta: NaN }, 0, 1],
];
for (const [nev, eltolasok, vartEltolas, vartFokozat] of ELTOLAS_ESETEK) {
  Deno.test(`E6-pontNyit: eltolasok ${nev} → munka.eltolas ${vartEltolas}, a futás fokozata ${vartFokozat} (Zár eszköz nélkül: kiinduló 1)`, () => {
    const r = S.pontNyit(allasM('TT-101'), 0, { kezzel: true, eltolasok, most: MOST });
    ok(!r.hiba, r.hiba);
    is(r.allas.munka.eltolas, vartEltolas);
    is(r.futas.fokozat, vartFokozat);
    is(r.allas.munka.nyitas, 1);
    eq(r.allas.munka.indit, { kezzel: true, fokozat: vartFokozat, hibak: 0, konnyitesKezd: 0, kezdMs: MOST });
    eq(r.esemenyek, [{ tipus: 'inditva', feladvany: 'kulcsminta', fokozat: vartFokozat, kezzel: true }]);
  });
}

Deno.test('E6-pontNyit: a kezdMs alapértéke 0 (most nélkül); az előző munka.eltolas nem öröklődik (az új pontNyit felülírja)', () => {
  const r = S.pontNyit(allasM('TT-101', { eltolas: 1 }), 0, { kezzel: true });
  is(r.allas.munka.eltolas, 0);
  is(r.allas.munka.indit.kezdMs, 0);
  is(r.futas.fokozat, 1);
});

Deno.test('E6-pontNyit: feladvány nélküli pont (Elhajtás) – eltolas 0, indit null, nincs esemény', () => {
  const a = allasM('TT-101', { kesz: 2, eltolas: 1 });
  const r = S.pontNyit(a, 2, { kezzel: true, eltolasok: { kulcsminta: 1, szampar: 1 }, most: MOST });
  ok(!r.hiba, r.hiba);
  is(r.allas.munka.eltolas, 0);
  is(r.allas.munka.indit, null);
  eq(r.esemenyek, []);
  is(r.allas.munka.nyitas, 1);
});

Deno.test('E6-pontNyit: profi eszköz – a kezzel paraméter dönt: alapból automata (indit.kezzel hamis), „Kézzel csinálom” → kezzel igaz; az inditva esemény ezt tükrözi', () => {
  const a = allasM('TT-101', {}, { eszkozok: ['elektronikus-zarnyito'] });
  const auto = S.pontNyit(a, 0, { most: MOST });
  is(auto.futas.automata, true);
  is(auto.allas.munka.indit.kezzel, false);
  eq(auto.esemenyek, [{ tipus: 'inditva', feladvany: 'kulcsminta', fokozat: 0, kezzel: false }]);
  const kezi = S.pontNyit(a, 0, { kezzel: true, most: MOST });
  is(kezi.futas.automata, false);
  is(kezi.allas.munka.indit.kezzel, true);
  eq(kezi.esemenyek, [{ tipus: 'inditva', feladvany: 'kulcsminta', fokozat: 0, kezzel: true }]);
});

Deno.test('E6-pontNyit: minden pontNyit új indítás – az előző indítás (hibákkal) félbe, az új indit nulla hibával, a könnyítés átvitele a konnyitesKezd-ben', () => {
  const r1 = indit(allasM('TT-101'), 0, { hibak: 3, siker: false, t0: MOST });
  is(r1.allas.munka.indit.hibak, 3);
  const r2 = nyit(r1.allas, 0, { kezzel: true, most: T1 });
  eq(r2.allas.munka.indit, { kezzel: true, fokozat: 0, hibak: 0, konnyitesKezd: 1, kezdMs: T1 });
  eq(r2.esemenyek, [{ tipus: 'inditva', feladvany: 'kulcsminta', fokozat: 0, kezzel: true }]);
  is(r2.allas.munka.nyitas, 2);
});

Deno.test('MOD-15 / MOD-31 h (state): nagyon nehéz pont (2. fok Riasztó, Drótvágó nélkül) – az eltolás nem hat: fokozat 3, a könnyítés igen', () => {
  for (const e of [-1, 0, 1]) {
    const r = nyit(allasM('TT-201'), 0, { kezzel: true, eltolasok: { aramkor: e }, most: MOST });
    is(r.futas.fokozat, 3, `eltolás ${e}`);
    is(r.allas.munka.eltolas, e, `a pont típusáé kerül a munka.eltolas-ba (${e})`);
    is(r.allas.munka.indit.fokozat, 3);
    is(S.pontNezet(r.allas)[0].fokozat, 3, 'a pontNezet nyitott pontja ugyanezt a fokozatot adja');
  }
  const k = nyit(allasM('TT-201', { konnyites: 1 }), 0, { kezzel: true, eltolasok: { aramkor: 1 }, most: MOST });
  is(k.futas.fokozat, 2, 'könnyítés 1 → 3 − 1');
});

Deno.test('MOD-31 i (state): a Drótvágóval a Riasztó nem nagyon nehéz – kiinduló 0, az eltolás +1 → 1, −1 → 0', () => {
  const a = allasM('TT-201', {}, { eszkozok: ['drotvago'] });
  is(nyit(a, 0, { kezzel: true, eltolasok: { aramkor: 1 }, most: MOST }).futas.fokozat, 1);
  is(nyit(a, 0, { kezzel: true, eltolasok: { aramkor: -1 }, most: MOST }).futas.fokozat, 0);
});

Deno.test('MOD-31 f / MOD-22 (state): 5. fok Zár eszköz nélkül, eltolás +1: előbb vágás (3), utána könnyítés – a 3 hiba utáni fokozat 3 → 2 → 1; a pontNezet és a kovetkezo egyezik', () => {
  const a = allasM('TT-501', { kesz: 1, konnyites: 1 }, { hirnev: 170 });
  const n = nyit(a, 1, { kezzel: true, eltolasok: { kulcsminta: 1 }, most: MOST });
  is(n.futas.fokozat, 2, 'kiinduló 3, +1 → vágva 3, −1 könnyítés');
  is(S.pontNezet(n.allas)[1].fokozat, 2);
  eq(n.allas.munka.indit, { kezzel: true, fokozat: 2, hibak: 0, konnyitesKezd: 1, kezdMs: MOST });
  let allas = n.allas;
  const vart = [[2, false], [2, false], [1, true]];
  vart.forEach(([kov, konnyit], k) => {
    const r = proba(allas, n.futas, false, MOST + 1000 * (k + 1));
    ok(!r.hiba, r.hiba);
    is(r.kovetkezo.fokozat, kov, `a ${k + 1}. hiba utáni fokozat`);
    reszben(esemenyek(r.esemenyek, 'hiba')[0], { feladvany: 'kulcsminta', fokozat: 2, kezzel: true, konnyit }, `${k + 1}. hiba`);
    allas = r.allas;
  });
  is(allas.munka.indit.hibak, 3);
  const s = proba(allas, n.futas, true, MOST + 30000);
  reszben(kimenetek(s.esemenyek)[0].kimenet, { feladvany: 'kulcsminta', kezdoFokozat: 2, fokozat: 1, kimenet: 'nehez', hibak: 3, konnyitesek: 1, ido_mp: 30, modellbe: true }, 'kimenet');
});

// ---------- probalkozas: hiba, riasztás ----------

Deno.test('E6-hiba: a hiba esemény új mezői – feladvany, fokozat (a kezdő), kezzel, konnyit (a 3. hibánál igaz); indit.hibak nő', () => {
  const n = nyit(allasM('TT-101'), 0, { kezzel: true, most: MOST });
  let allas = n.allas;
  [[25, false], [50, false], [75, true]].forEach(([gyanu, konnyit], k) => {
    const r = proba(allas, n.futas, false, MOST + 1000 * (k + 1));
    const h = esemenyek(r.esemenyek, 'hiba');
    is(h.length, 1);
    reszben(h[0], { pont: 'zar', gyanu, feladvany: 'kulcsminta', fokozat: 1, kezzel: true, konnyit }, `${k + 1}. hiba`);
    is(r.allas.munka.indit.hibak, k + 1);
    is(r.allas.munka.indit.fokozat, 1, 'az indit.fokozat a kezdő marad');
    allas = r.allas;
  });
  is(allas.munka.konnyites, 1);
});

Deno.test('ADT-03 (c) / E6-riasztas: a 4. hiba riasztás – a hiba esemény mezői megvannak (konnyit hamis), a riasztás esemény, a munka.indit null (a futás félbe)', () => {
  const r = indit(allasM('TT-101'), 0, { hibak: 4, siker: false, t0: MOST });
  const h = r.hibaEsemenyek;
  is(h.length, 4);
  reszben(h[3], { gyanu: 100, feladvany: 'kulcsminta', fokozat: 1, kezzel: true, konnyit: false });
  is(esemenyek(r.esemenyek, 'riasztas').length, 1);
  is(S.riasztas(r.allas), true);
  is(r.allas.munka.indit, null);
  is(r.allas.munka.nyitas, 1);
});

Deno.test('ADT-03 (b): Feladom – a futó indítás elvész, nincs kimenet-esemény (félbe)', () => {
  const r = indit(allasM('TT-101'), 0, { hibak: 2, siker: false });
  const f = S.feladom(r.allas, { most: T1 });
  ok(!f.hiba, f.hiba);
  is(f.allas.munka, null);
  eq(kimenetek(f.esemenyek), []);
});

Deno.test('ADT-06: zöld hullam (3. fok lámpás menekülés) – 0 hiba: tiszta; a menekülés hibája azonnal könnyít: konnyit igaz, 1 hiba: nehéz, 1 könnyítés', () => {
  const a = allasM('TT-301', { kesz: 4 }, { hirnev: 60 });                                  // eszköz nélkül: kiinduló 1 + 1 = 2
  const tiszta = indit(a, 4, { siker: true, t0: MOST, ms: 12500 });
  eq(tiszta.nyitEsemenyek, [{ tipus: 'inditva', feladvany: 'zoldhullam', fokozat: 2, kezzel: true }]);
  const k0 = kimenetek(tiszta.esemenyek);
  is(k0.length, 1);
  eq(k0[0].kimenet, { feladvany: 'zoldhullam', kezdoFokozat: 2, fokozat: 2, kimenet: 'tiszta', hibak: 0, konnyitesek: 0, ido_mp: 12, modellbe: false });

  const hibas = indit(a, 4, { hibak: 1, siker: true, t0: MOST, ms: 20000 });
  reszben(hibas.hibaEsemenyek[0], { pont: 'menekules', feladvany: 'zoldhullam', fokozat: 2, kezzel: true, konnyit: true });
  const k1 = kimenetek(hibas.esemenyek);
  is(k1.length, 1);
  eq(k1[0].kimenet, { feladvany: 'zoldhullam', kezdoFokozat: 2, fokozat: 1, kimenet: 'nehez', hibak: 1, konnyitesek: 1, ido_mp: 20, modellbe: false });
});

// ---------- probalkozas: kimenet ----------

const ADT01 = [[0, 'tiszta', 1, 0], [1, 'tiszta', 1, 0], [2, 'nehez', 1, 0], [3, 'nehez', 0, 1]];
for (const [hibak, kim, fokozat, konnyitesek] of ADT01) {
  Deno.test(`ADT-01: 1. fok Zár eszköz nélkül (fokozat 1), siker ${hibak} hibával → ${kim}, fokozat ${fokozat}, könnyítés ${konnyitesek}`, () => {
    const r = indit(allasM('TT-101'), 0, { hibak, ms: 45000 });
    const pk = esemenyek(r.sikerR.esemenyek, 'pontKesz');
    is(pk.length, 1);
    eq(pk[0].kimenet, { feladvany: 'kulcsminta', kezdoFokozat: 1, fokozat, kimenet: kim, hibak, konnyitesek, ido_mp: 45, modellbe: true });
    is(r.allas.munka.kesz, 1);
    is(r.allas.munka.indit, null, 'a siker után nincs nyitott indítás');
  });
}

Deno.test('ADT-02: átvitt könnyítés – 3 hiba (könnyítés 1), bezárás, újranyitás: a 0 hibás siker nehéz (a kezdő fokozat 0, konnyitesKezd 1, konnyitesek 0)', () => {
  const r1 = indit(allasM('TT-101'), 0, { hibak: 3, siker: false, t0: MOST });
  const r2 = indit(r1.allas, 0, { siker: true, t0: T1, ms: 20000 });
  eq(r2.nyitEsemenyek, [{ tipus: 'inditva', feladvany: 'kulcsminta', fokozat: 0, kezzel: true }]);
  const pk = esemenyek(r2.sikerR.esemenyek, 'pontKesz')[0];
  eq(pk.kimenet, { feladvany: 'kulcsminta', kezdoFokozat: 0, fokozat: 0, kimenet: 'nehez', hibak: 0, konnyitesek: 0, ido_mp: 20, modellbe: true });
});

const IDOK = [[45000, 45], [600000, 600], [601000, 600], [14 * 60000, 600], [2 * 3600000, 600], [999, 0], [1000, 1]];
for (const [ms, mp] of IDOK) {
  Deno.test(`ADT-04: a kimenet ideje ${ms} ms után ${mp} mp (10 percnél vágva)`, () => {
    const r = indit(allasM('TT-101'), 0, { ms, t0: MOST });
    is(esemenyek(r.sikerR.esemenyek, 'pontKesz')[0].kimenet.ido_mp, mp);
  });
}

Deno.test('ADT-05: automata indítás (profi eszköz, nem „kézzel”) – a pontKesz automata mezőt kap, kimenet nincs, jelvény és számláló sem', () => {
  const a = allasM('TT-101', {}, { eszkozok: ['elektronikus-zarnyito'], szamlalok: { kulcsminta: 4 } });
  const r = indit(a, 0, { opc: { kezzel: false }, ms: 2000 });
  const pk = esemenyek(r.sikerR.esemenyek, 'pontKesz');
  is(pk.length, 1);
  eq(pk[0].automata, { feladvany: 'kulcsminta', fokozat: 0 });
  is('kimenet' in pk[0], false);
  eq(kimenetek(r.esemenyek), []);
  eq(esemenyek(r.esemenyek, 'jelveny'), []);
  is(r.allas.szamlalok.kulcsminta, 4);
  eq(r.allas.jelvenyek, {});
  is(r.allas.munka.indit, null);
});

Deno.test('ADT-05: profi eszköz + „Kézzel csinálom” – kimenet van (az alap fokozatán), automata mező nincs', () => {
  const a = allasM('TT-101', {}, { eszkozok: ['elektronikus-zarnyito'] });
  const r = indit(a, 0, { opc: { kezzel: true }, ms: 9000 });
  const pk = esemenyek(r.sikerR.esemenyek, 'pontKesz')[0];
  eq(pk.kimenet, { feladvany: 'kulcsminta', kezdoFokozat: 0, fokozat: 0, kimenet: 'tiszta', hibak: 0, konnyitesek: 0, ido_mp: 9, modellbe: true });
  is('automata' in pk, false);
});

Deno.test('ADT-07: egyszerű menekülés (1. fok Elhajtás) – nincs kimenet, nincs inditva, nincs automata', () => {
  const r = indit(allasM('TT-101', { kesz: 2 }), 2, { ms: 3000 });
  eq(r.nyitEsemenyek, []);
  eq(kimenetek(r.esemenyek), []);
  is(r.esemenyek.some(e => 'automata' in e), false);
  is(esemenyek(r.esemenyek, 'siker').length, 1);
});

Deno.test('ADT-08: nagyon nehéz pont – a kimenet rögzül (tiszta, kezdő fokozat 3), de modellbe: hamis; Drótvágóval modellbe: igaz', () => {
  const nn = indit(allasM('TT-201'), 0, { hibak: 1, ms: 30000, opc: { eltolasok: { aramkor: 1 } } });
  reszben(nn.hibaEsemenyek[0], { gyanu: 50, feladvany: 'aramkor', fokozat: 3, kezzel: true, konnyit: false });
  eq(esemenyek(nn.esemenyek, 'pontKesz')[0].kimenet, { feladvany: 'aramkor', kezdoFokozat: 3, fokozat: 3, kimenet: 'tiszta', hibak: 1, konnyitesek: 0, ido_mp: 30, modellbe: false });
  const dv = indit(allasM('TT-201', {}, { eszkozok: ['drotvago'] }), 0, { ms: 30000 });
  eq(esemenyek(dv.esemenyek, 'pontKesz')[0].kimenet, { feladvany: 'aramkor', kezdoFokozat: 0, fokozat: 0, kimenet: 'tiszta', hibak: 0, konnyitesek: 0, ido_mp: 30, modellbe: true });
});

Deno.test('E6-kimenet: a zsákmány-pont (Bekötés, szampar) is rögzít; a kimenet feladványa a pont típusa', () => {
  const r = indit(allasM('TT-101', { kesz: 1 }), 1, { ms: 8000 });
  const k = esemenyek(r.esemenyek, 'pontKesz')[0].kimenet;
  reszben(k, { feladvany: 'szampar', kezdoFokozat: 1, fokozat: 1, kimenet: 'tiszta', ido_mp: 8, modellbe: true });
});

// ---------- régi mentés: indit: null ----------

Deno.test('E6-regi-mentes: indit: null munkán a hiba és a siker nem dob, nincs kimenet / automata, a hiba mezői null/hamis; az adatba semmi nem kerül', async () => {
  const a = allasM('TT-101', { nyitas: 1, proba: 0, indit: null });
  const futas = { pontIndex: 0, nyitas: 1, proba: 0 };
  const h = proba(a, futas, false, MOST);
  ok(!h.hiba, h.hiba);
  const he = esemenyek(h.esemenyek, 'hiba')[0];
  ok(he.feladvany == null, `feladvany: ${he.feladvany}`);
  ok(he.fokozat == null, `fokozat: ${he.fokozat}`);
  ok(!he.kezzel, `kezzel: ${he.kezzel}`);
  is(typeof he.konnyit, 'boolean');
  is(h.allas.munka.indit, null);
  const s = proba(h.allas, futas, true, MOST + 5000);
  ok(!s.hiba, s.hiba);
  eq(kimenetek(s.esemenyek), []);
  is(s.esemenyek.some(e => 'automata' in e), false);
  is(s.allas.munka.kesz, 1);
  const { rogzit } = await adatModul('rogzit');
  const adat = await ujAdatAlap();
  let x = adat;
  for (const e of [...h.esemenyek, ...s.esemenyek]) x = rogzit(x, e);
  eq(x, adat, 'a régi mentés félbehagyott futásából nem íródik statisztika');
});

Deno.test('E6-regi-mentes: indit: null munkán a menekülés (zöld hullám) sikere sem dob és nem ad kimenetet', () => {
  const a = allasM('TT-301', { kesz: 4, nyitas: 1, indit: null }, { hirnev: 60 });
  const s = proba(a, { pontIndex: 4, nyitas: 1, proba: 0 }, true, MOST);
  ok(!s.hiba, s.hiba);
  eq(kimenetek(s.esemenyek), []);
  is(s.allas.munka, null);
});
