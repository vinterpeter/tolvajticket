// E11 – „Új csillag” az ünneplési sorban (state.js, motivacio.js, jatek.js, mentes.js). Tesztesetek: CSIL-01…CSIL-14, CSIL-16, CSIL-18 (egység- és integrációs rész); UNN-02 / SZN-10 / CSI-06 módosítása.
// Szerződés: interfeszek.md „E11 – Új csillag”: a `probalkozas` `csillag: { csillag, gyakorlod }` bemenetet kap (a hívás előtti Fejlődésem-állapot), a függő sor összevont
// `{ t: 'csillagok', ids }` elemet és `{ tipus: 'csillag', ids }` eseményt kap; `uj = max(elotte.gyakorlod ? 0 : elotte.csillag, fokozat + 1)`; ha `uj > elotte.csillag` vagy `elotte.gyakorlod` → elem.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as S from '../../src/state.js';
import { szerializal, betolt } from '../../src/mentes.js';
import { allasM, allasN, MOST, MA, jatekH, lepes, vegigJatszik, esemenyek, fagy } from './_e6.js';
import { teljesit } from './_jatek.js';
import { pont, csillagIdk, csillagElemek, statTipus, tiszta, nehez, felbe, automata, motivacioModul, stateModul } from './_e11.js';

const CS = (csillag, gyakorlod = false) => ({ csillag, gyakorlod });
const rendezett = x => [...x].sort();

// ---------- A. a csillag-esemény szabálya (S.probalkozas) ----------

Deno.test('CSIL-03/04/07/12: a szabály táblázata – tiszta kézi kimenet: csak az új csillag vagy a „Gyakorlod” → „Már tudod” váltás ad elemet; a csillagElotte hiányában nem dob', () => {
  // [elotte, fokozat (eltolás/eszköz), vart elem, megnevezés]; TT-101 zár: eszközzel 0, eszköz nélkül 1, eszköz nélkül +1 eltolással 2
  const eset = [
    [CS(0), 0, true, '0 csillag → 1'],
    [CS(1), 0, false, 'CSIL-04: ugyanaz a csillag (1 → 1)'],
    [CS(1, true), 0, true, 'CSIL-03: Gyakorlod → Már tudod (a csillag marad 1)'],
    [CS(1, true), 1, true, 'Gyakorlod, fokozat 1 → 2 csillag'],
    [CS(2), 1, false, '2 csillag, tiszta 1: nem nő'],
    [CS(2), 2, true, '2 → 3'],
    [CS(3), 2, false, 'CSIL-12 (d): 3 csillag, tiszta 2: nem nő'],
    [CS(4), 0, false, 'sokkal alacsonyabb fokozat'],
  ];
  const eszk = { 0: ['zarfeltoro'], 1: [], 2: [] };
  for (const [elotte, fokozat, vart, nev] of eset) {
    const a = allasM('TT-101', {}, { eszkozok: eszk[fokozat] });
    const r = pont(a, 0, { csillag: elotte, eltolasok: fokozat === 2 ? { kulcsminta: 1 } : {} });
    is(r.nyitFokozat, fokozat, `${nev}: a futás fokozata`);
    eq(csillagIdk(r.esemenyek), vart ? ['kulcsminta'] : [], `${nev}: esemény`);
    eq(csillagElemek(r.allas.fugg).flatMap(x => x.ids), vart ? ['kulcsminta'] : [], `${nev}: függő elem`);
  }
  const hianyzo = pont(allasM('TT-101', {}, { eszkozok: ['zarfeltoro'] }), 0);
  ok(hianyzo.sikerR && !hianyzo.sikerR.hiba, 'csillag nélküli hívás sem dob');
});

Deno.test('CSIL-02/12: csak nehéz kimenet, automata megoldás, félbe – nem ad elemet (a csillagElotte 0 és 3 is)', () => {
  for (const elotte of [CS(0), CS(3)]) {
    // nehéz: 2 hiba után sikerül (tiszta csak ≤ 1 hibáig)
    const nehezR = pont(allasM('TT-101', {}, { eszkozok: ['zarfeltoro'] }), 0, { hibak: 2, csillag: elotte });
    eq(csillagIdk(nehezR.esemenyek), [], 'nehéz kimenet');
    eq(csillagElemek(nehezR.allas.fugg), []);
    // automata: profi eszköz, nem kézi indítás
    const auto = pont(allasM('TT-101', {}, { eszkozok: ['elektronikus-zarnyito'] }), 0, { kezzel: false, csillag: elotte });
    eq(csillagIdk(auto.esemenyek), [], 'automata');
    eq(csillagElemek(auto.allas.fugg), []);
    // félbe: nincs siker
    const felbeR = pont(allasM('TT-101', {}, { eszkozok: ['zarfeltoro'] }), 0, { siker: false, csillag: elotte });
    eq(csillagIdk(felbeR.esemenyek), [], 'félbe');
  }
});

Deno.test('CSIL-12 (c): egyszerű menekülés (nincs feladvány) nem ad elemet', () => {
  const a = allasM('TT-101', { kesz: 2 }, { fugg: [] });
  const r = pont(a, 2, { csillag: CS(0) });
  eq(csillagIdk(r.esemenyek), []);
  eq(csillagElemek(r.allas.fugg), []);
});

Deno.test('CSIL-13: a „nagyon nehéz” pont és a zöld hullám is ad elemet – (a) 2. fok riasztó Drótvágó nélkül tiszta (fokozat 3): Térlátás 2 → 4 csillag; (b) 3. fok lámpás menekülés Forgalomirányító nélkül (fokozat 2): ok és okozat 0 → 3', () => {
  const ra = pont(allasM('TT-201', {}, { eszkozok: [] }), 0, { csillag: CS(2) });
  is(ra.nyitFokozat, 3);
  eq(csillagIdk(ra.esemenyek), ['aramkor']);
  const rb = pont(allasM('TT-301', { kesz: 4 }, { eszkozok: ['jelzavaro'], hirnev: 50 }), 4, { csillag: CS(0) });
  is(rb.nyitFokozat, 2);
  eq(csillagIdk(rb.esemenyek), ['zoldhullam']);
  eq(csillagElemek(rb.allas.fugg).flatMap(x => x.ids), ['zoldhullam'], 'a küldetés végén a függő sorban');
});

Deno.test('CSIL-01: egy küldetésben több képesség – egyetlen összevont `csillagok` elem, ismétlés nélkül; a lezárás után a jelvény-elem mögött; a már megvolt csillag nem ad elemet', () => {
  let a = allasM('TT-301', {}, { eszkozok: ['drotvago', 'jelzavaro', 'bekotokabel'], hirnev: 50 });
  const lepesek = [
    [0, CS(0), ['aramkor']],          // riasztó tiszta (fokozat 1): 0 → 2
    [1, CS(1, true), ['robot']],      // GPS (fokozat 1): Gyakorlod → Már tudod
    [2, CS(2), ['kulcsminta']],       // zár eszköz nélkül (fokozat 2): 2 → 3
    [3, CS(2), []],                   // bekötés kábelekkel (fokozat 1): 2 → 2, nem nő
    [4, CS(0), ['zoldhullam']],       // lámpás menekülés (fokozat 2)
  ];
  let esem = [];
  for (const [i, elotte, vart] of lepesek) {
    const r = pont(a, i, { csillag: elotte });
    eq(csillagIdk(r.esemenyek), vart, `${i}. pont`);
    a = r.allas; esem = r.esemenyek;
    if (i < 4) {
      const elemek = csillagElemek(a.fugg);
      ok(elemek.length <= 1, 'küldetés közben legfeljebb egy összevont elem');
    }
  }
  is(a.munka, null);
  const csillagok = csillagElemek(a.fugg);
  is(csillagok.length, 1, 'a lezárás után egyetlen elem');
  eq(rendezett(csillagok[0].ids), rendezett(['aramkor', 'robot', 'kulcsminta', 'zoldhullam']));
  eq(Object.keys(csillagok[0]).sort(), ['ids', 't']);
  const utolso = a.fugg.at(-1);
  is(utolso.t, 'csillagok', 'a csillagok elem az utolsó');
  is(a.fugg.at(-2).t, 'jelvenyek', 'közvetlenül előtte a jelvények');
  ok(esemenyek(esem, 'siker').length === 1);
});

Deno.test('CSIL-07: képességenként egyszer – két kulcsminta-kimenet egy lezárásban (Gyakorlod → 2, majd 2 → 3) egyetlen elem, a képesség id-ja egyszer', () => {
  const a = allasM('TT-501', { kesz: 1 }, { eszkozok: ['zarfeltoro', 'fenykepes-tabla'], hirnev: 170 });
  const a1 = pont(a, 1, { csillag: CS(1, true), eltolasok: { kulcsminta: -1 } });      // zár: 2 − 1 = 1 → 2 csillag
  is(a1.nyitFokozat, 1);
  eq(csillagIdk(a1.esemenyek), ['kulcsminta']);
  const a2 = pont(a1.allas, 2, { csillag: CS(4) });                                     // kamera: nem nő
  const a3 = pont(a2.allas, 3, { csillag: CS(2) });                                     // vitrin: 2 → 3
  is(a3.nyitFokozat, 2);
  eq(csillagIdk(a3.esemenyek), ['kulcsminta']);
  eq(csillagElemek(a3.allas.fugg).map(x => x.ids), [['kulcsminta']]);
});

Deno.test('CSIL-11: bármilyen küldetésvég után az elem a függő sorban marad – (a) siker: [jelvények, csillagok]; (c) tárgy nélküli menekülés; (d) Feladom; a szint és a jelenet is a sorrendben', () => {
  const fugg = [{ t: 'csillagok', ids: ['kulcsminta'] }];
  // (a) siker
  let a = allasM('TT-101', { kesz: 2 }, { fugg });
  let r = teljesit(a);
  eq(r.allas.fugg, [{ t: 'jelvenyek', ids: ['teljesitve-1', 'eszrevetlen-1'] }, { t: 'csillagok', ids: ['kulcsminta'] }]);
  // szintlépéssel: szint → (jelenet) → jelvények → csillagok
  r = teljesit(allasM('TT-101', { kesz: 2 }, { fugg, hirnev: 10, latott: ['szint-1', 'szint-2'] }));
  eq(r.allas.fugg.map(x => x.t), ['szint', 'jelvenyek', 'csillagok']);
  // (c) riasztás a zsákmány előtt, tárgy nélküli menekülés
  r = teljesit(allasM('TT-101', { kesz: 1, gyanu: 100 }, { fugg }));
  ok(esemenyek(r.esemenyek, 'menekult').length === 1);
  eq(r.allas.fugg, fugg);
  // (d) Feladom
  eq(S.feladom(allasM('TT-101', { kesz: 1 }, { fugg })).allas.fugg, fugg);
});

// ---------- B. motivacio.js: unnepSor, lejatszhato, fuggSzoveg ----------

Deno.test('CSIL-08 / UNN-02: unnepSor – a `csillagok` elemek egyetlen elemmé olvadnak, ismétlés nélkül, a `jelvenyek` elem UTÁN; a szint és a jelenet előttük', async () => {
  const { unnepSor } = await motivacioModul('unnepSor');
  eq(unnepSor([{ t: 'csillagok', ids: ['szampar'] }], {}), [{ t: 'csillagok', ids: ['szampar'] }]);
  eq(unnepSor([{ t: 'csillagok', ids: ['kulcsminta'] }, { t: 'jelvenyek', ids: ['kulcsminta-bronz'] }], {}),
    [{ t: 'jelvenyek', ids: ['kulcsminta-bronz'] }, { t: 'csillagok', ids: ['kulcsminta'] }]);
  eq(unnepSor([{ t: 'csillagok', ids: ['kulcsminta', 'szampar'] }, { t: 'csillagok', ids: ['szampar', 'robot'] }], {}),
    [{ t: 'csillagok', ids: ['kulcsminta', 'szampar', 'robot'] }]);
  eq(unnepSor([{ t: 'jelvenyek', ids: ['teljesitve-2'] }, { t: 'csillagok', ids: ['aramkor'] }, { t: 'jelvenyek', ids: ['eszrevetlen-2'] }], { szint: 3, jelenet: 'szint-3' }),
    [{ t: 'szint', n: 3 }, { t: 'jelenet', id: 'szint-3' }, { t: 'jelvenyek', ids: ['teljesitve-2', 'eszrevetlen-2'] }, { t: 'csillagok', ids: ['aramkor'] }]);
  const bemenet = fagy([{ t: 'csillagok', ids: ['robot'] }, { t: 'jelvenyek', ids: ['x'] }]);
  unnepSor(bemenet, { szint: 2 }); // a bemenet nem módosul (fagyasztott: szigorú módban dobna)
});

Deno.test('CSIL-06: lejatszhato – a `csillagok` elem csak küldetésen kívül játszható (mint a `jelvenyek`); nyitott feladvány alatt soha', async () => {
  const { lejatszhato } = await motivacioModul('lejatszhato');
  const e = { t: 'csillagok', ids: ['kulcsminta'] };
  is(lejatszhato(e, { munkaNyitva: false, feladvanyNyitva: false }), true);
  is(lejatszhato(e, { munkaNyitva: true, feladvanyNyitva: false }), false);
  is(lejatszhato(e, { munkaNyitva: false, feladvanyNyitva: true }), false);
  is(lejatszhato(e, { munkaNyitva: true, feladvanyNyitva: true }), false);
});

Deno.test('CSIL-09/10 (kanonikus összevetés): fuggSzoveg – a `csillagok` elem rögzített kulcssorrendű ({"t","ids"}), az idegen kulcs kimarad', async () => {
  const { fuggSzoveg } = await motivacioModul('fuggSzoveg');
  is(fuggSzoveg({ ids: ['kulcsminta', 'robot'], t: 'csillagok', idegen: 1 }), '{"t":"csillagok","ids":["kulcsminta","robot"]}');
});

Deno.test('CSIL-09: nyugtaz – a `csillagok` fej nyugtázása leveszi a sorból, a `latott` nem változik; elavult elemre elutasít', () => {
  const e = { t: 'csillagok', ids: ['szampar'] };
  const a = allasN({ fugg: [e, { t: 'jelvenyek', ids: ['szampar-bronz'] }], latott: ['szint-1'] });
  const r = S.nyugtaz(a, { ids: ['szampar'], t: 'csillagok' });
  ok(!r.hiba, r.hiba);
  eq(r.allas.fugg, [{ t: 'jelvenyek', ids: ['szampar-bronz'] }]);
  eq(r.allas.latott, ['szint-1']);
  is(S.nyugtaz(a, { t: 'csillagok', ids: ['robot'] }).hiba, 'elavult');
});

// ---------- C. mentés K2 (CSIL-18) ----------

const fuggMentes = fugg => { const o = JSON.parse(szerializal(allasN())); o.fugg = fugg; return JSON.stringify(o); };
const FUGG_ROSSZ = {
  'ismeretlen képesség': [{ t: 'csillagok', ids: ['ufo'] }],
  '<img> id': [{ t: 'csillagok', ids: ['<img src=x onerror=window.__pwned=1>'] }],
  'üres ids': [{ t: 'csillagok', ids: [] }],
  'ids nem tömb (szöveg)': [{ t: 'csillagok', ids: 'kulcsminta' }],
  'ids nem tömb (objektum)': [{ t: 'csillagok', ids: { 0: 'kulcsminta' } }],
  'ids null': [{ t: 'csillagok', ids: null }],
  'nincs ids': [{ t: 'csillagok' }],
  'ids nem szöveg elemek': [{ t: 'csillagok', ids: [1, null, {}, [], true] }],
};

Deno.test('CSIL-18: sérült `csillagok` elem – az ismeretlen / érvénytelen elem kiesik (javított jelzéssel), az eredmény érvényes, ép újratöltésű mentés', () => {
  for (const [nev, fugg] of Object.entries(FUGG_ROSSZ)) {
    const r = betolt(fuggMentes(fugg), { ujMag: 1 });
    eq(r.allas.fugg, [], nev);
    ok(r.javitottMezok.includes('fugg'), `${nev}: javitottMezok ${r.javitottMezok}`);
    is(r.forras, 'javitott', nev);
    is(betolt(szerializal(r.allas), { ujMag: 1 }).forras, 'ep', `${nev}: a javított mentés ép`);
  }
});

Deno.test('CSIL-18: az érvényes `csillagok` elem megmarad; ismeretlen id-k kiesnek, ismétlés nélkül; az idegen kulcs kiesik; oda-vissza bájtra azonos', () => {
  const ep = [{ t: 'csillagok', ids: ['kulcsminta', 'szampar', 'zoldhullam'] }];
  const r = betolt(fuggMentes(ep), { ujMag: 1 });
  is(r.forras, 'ep');
  eq(r.allas.fugg, ep);
  const s = szerializal(r.allas);
  is(szerializal(betolt(s, { ujMag: 1 }).allas), s);
  const vegyes = betolt(fuggMentes([{ t: 'csillagok', ids: ['ufo', 'robot', 'robot', 'x', 'kulcsminta', 'robot'], idegen: 5 }]), { ujMag: 1 });
  eq(vegyes.allas.fugg, [{ t: 'csillagok', ids: ['robot', 'kulcsminta'] }]);
  is(vegyes.forras, 'javitott');
  const ezer = betolt(fuggMentes([{ t: 'csillagok', ids: Array.from({ length: 1000 }, () => 'allkep') }]), { ujMag: 1 });
  eq(ezer.allas.fugg, [{ t: 'csillagok', ids: ['allkep'] }]);
});

Deno.test('CSIL-18: nagyon sok `csillagok` elem – (3 000 elem, 256 KB alatt) legfeljebb 10 marad; (10 000 elem, 256 KB fölött) új állás; mindkét esetben érvényes állapot, a mentés ≤ 64 KB', () => {
  for (const db of [3000, 10000]) {
    const sok = Array.from({ length: db }, (_, i) => ({ t: 'csillagok', ids: [['kulcsminta', 'szampar', 'aramkor', 'robot'][i % 4]] }));
    const r = betolt(fuggMentes(sok), { ujMag: 1 });
    ok(r.allas.fugg.length <= 10, `${db}: legfeljebb 10 elem`);
    ok(r.allas.fugg.every(x => (x.t === 'csillagok' && x.ids.length >= 1) || x.t === 'jelenet'), `${db}: érvényes elemek`);
    ok(szerializal(r.allas).length <= 64 * 1024, `${db}: ≤ 64 KB`);
    if (db === 3000) ok(r.allas.fugg.some(x => x.t === 'csillagok'), 'az érvényes elemek megmaradnak');
  }
});

// ---------- D. csillagEldob (adatok törlése) ----------

Deno.test('CSIL-14 (S.csillagEldob): a haladásból a `csillagok` elemek kiesnek, a többi elem és mező változatlan; csillag nélkül nincs változás; a bemenet nem módosul', () => {
  const a = fagy(allasN({ fugg: [{ t: 'szint', n: 2 }, { t: 'csillagok', ids: ['kulcsminta'] }, { t: 'jelvenyek', ids: ['kulcsminta-bronz'] }, { t: 'csillagok', ids: ['robot'] }], latott: ['szint-1'] }));
  const r = S.csillagEldob(a);
  ok(!r.hiba, r.hiba);
  eq(r.allas, { ...a, fugg: [{ t: 'szint', n: 2 }, { t: 'jelvenyek', ids: ['kulcsminta-bronz'] }] });
  const b = allasN({ fugg: [{ t: 'szint', n: 2 }] });
  eq(S.csillagEldob(b).allas, b);
});

// ---------- E. jatek.js: a csillagElotte a Fejlődésem-állapotból, tartósság, törlés ----------

/** Egy pont a `jatek`-on át: `hibak` hiba, majd siker (vagy félbe). */
function jatekPont(j, i, { hibak = 0, siker = true } = {}) {
  const n = j.pontNyit(i, { kezzel: true });
  ok(!n.hiba, n.hiba);
  const futas = { ...n.futas };
  let p = null;
  for (let k = 0; k < hibak; k++) { p = j.probalkozas({ pontIndex: futas.pontIndex, nyitas: futas.nyitas, proba: futas.proba, siker: false }); ok(!p.hiba, p.hiba); futas.proba = p.kovetkezo.proba; }
  if (siker) { p = j.probalkozas({ pontIndex: futas.pontIndex, nyitas: futas.nyitas, proba: futas.proba, siker: true }); ok(!p.hiba, p.hiba); }
  return p;
}
const kuldetesElottCsillagok = async (stat, ticket = 'TT-101', kesz = 1, eszkozok = ['bekotokabel'], hirnev) => jatekH({ allas: allasM(ticket, { kesz }, { eszkozok, ...(hirnev ? { hirnev } : {}) }), adat: { stat } });

Deno.test('CSIL-03 (jatek): Gyakorlod → Már tudod – az összeadás-kivonás csak nehéz fokozat 1-gyel (1 csillag, Gyakorlod), majd tiszta fokozat 0 → pontosan 1 elem', async () => {
  const h = await kuldetesElottCsillagok({ szampar: statTipus(...nehez(1)) });
  const p = jatekPont(h.j, 1);
  eq(csillagIdk(p.esemenyek), ['szampar']);
  eq(csillagElemek(h.allas().fugg).map(x => x.ids), [['szampar']]);
});

Deno.test('CSIL-04 (jatek): ugyanaz a csillag – az összeadás-kivonás már 1 csillag (tiszta 0) → tiszta 0 újra: nincs elem', async () => {
  const h = await kuldetesElottCsillagok({ szampar: statTipus(...tiszta(0)) });
  const p = jatekPont(h.j, 1);
  eq(csillagIdk(p.esemenyek), []);
  eq(csillagElemek(h.allas().fugg), []);
});

Deno.test('CSIL-02 (jatek): csak nehéz kimenet – 2 hiba után sikerül: nincs elem; a Fejlődésem (stat) 1 csillag Gyakorlod állapotú lesz', async () => {
  const h = await kuldetesElottCsillagok({});
  const p = jatekPont(h.j, 1, { hibak: 2 });
  eq(csillagIdk(p.esemenyek), []);
  eq(csillagElemek(h.allas().fugg), []);
  const sor = h.adat().stat.szampar[0];
  eq([sor[1], sor[2]], [0, 1], 'nehéz kimenet');
});

Deno.test('CSIL-05/10 (jatek): a tiszta kimenet után a függő elem túléli az újratöltést, a Feladom és a nyugtázás; küldetés közben nem játszható (CSIL-06); a Feladom után pontosan 1 elem', async () => {
  const h = await kuldetesElottCsillagok({});
  jatekPont(h.j, 1);
  const elem = { t: 'csillagok', ids: ['szampar'] };
  eq(h.allas().fugg, [elem]);
  is(h.j.unnep(), null, 'küldetés közben nem szól');
  const h2 = h.ablak();
  eq(h2.tar.allas().fugg, [elem], 'újratöltés után is megvan');
  is(h2.j.unnep(), null);
  const f = h2.j.feladom();
  ok(!f.hiba, f.hiba);
  eq(h.allas().fugg, [elem], 'a Feladom után pontosan 1 elem');
  eq(h2.j.unnep(), elem, 'küldetésen kívül lejátszható');
  const n = h2.j.nyugtaz(elem);
  ok(!n.hiba, n.hiba);
  eq(h.allas().fugg, []);
  is(h2.j.unnep(), null);
});

Deno.test('CSIL-11 (a) (jatek): a teljes küldetés végén [jelvények, csillagok] – a két első tiszta kimenet (kulcsminta és szampar, mind 0 → 2 csillag)', async () => {
  const h = await jatekH();
  h.j.elfogad('TT-101');
  vegigJatszik(h.j);
  const fugg = h.allas().fugg;
  eq(fugg.map(x => x.t), ['jelvenyek', 'csillagok']);
  eq(rendezett(fugg[1].ids), ['kulcsminta', 'szampar']);
});

Deno.test('CSIL-14 (jatek): az Adatok törlése eldobja a függő `csillagok` elemet (a jelvény-elem és a haladás marad); újraszerzés ünnepelhető', async () => {
  const jelv = { t: 'jelvenyek', ids: ['szampar-bronz'] };
  const h = await jatekH({ allas: allasN({ fugg: [{ t: 'csillagok', ids: ['szampar'] }, jelv], jelvenyek: { 'szampar-bronz': MA }, szamlalok: { szampar: 5 } }),
    adat: { stat: { szampar: statTipus(...tiszta(0)) } } });
  const elotte = h.allas();
  h.j.torolAdatok();
  const utana = h.allas();
  eq(utana.fugg, [jelv]);
  eq({ ...utana, fugg: null }, { ...elotte, fugg: null }, 'a haladás többi része bájtra változatlan');
  eq(h.adat().stat, {});
  // (b) a törlés után ugyanaz a képesség újra csillagot ad
  h.j.elfogad('TT-101');
  vegigJatszik(h.j);
  const cs = csillagElemek(h.allas().fugg);
  is(cs.length, 1);
  ok(cs[0].ids.includes('szampar'));
});

Deno.test('CSIL-16: az Új játék eldobja a függő elemet (új függő sor), a Fejlődésem csillagai (adat) megmaradnak', async () => {
  const h = await kuldetesElottCsillagok({});
  jatekPont(h.j, 1);
  ok(csillagElemek(h.allas().fugg).length === 1);
  const stat = structuredClone(h.adat().stat);
  h.j.ujJatek(4321);
  eq(csillagElemek(h.allas().fugg), []);
  eq(h.adat().stat, stat);
});
