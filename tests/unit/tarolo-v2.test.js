// E2 – `src/tarolo.js`: három kulcs, átállás, két fül (interfeszek.md E2, terv 3.3, 5.1–5.5; ADR-002; D7, D11, D12, D21, D26, D29, D30, D33).
// Integrációs tesztek Storage-utánzattal (írási napló, hibainjektálás, „összeomlás” = a tároló eldobása és újra keszitTarolo).
// Esetek: MIG-09…12, 14, 15, 18, 23, 24 · SER-12 · UJJ-06 · KIM-04 · VIS-04, VIS-10 · review-terv-3 „Tesztesetekbe” (-adat-hibas, -felulirt)
// · adat csak olvasható · Adatok törlése · két fül (D12, 5.2) · modositAdat.
// A haladás v2 elvárt tartalmát kézzel számoltuk (MIG-01/02), nem a mentes.js-ből; az E1 hiánya a tárolóra is pirosat ad (nincs v2 írás).
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { K, SAJAT, IDEGEN, MOST, MA, korpusz, hamis, keszit, sha, json, v2Szoveg, irasokKulcsra, noveles, V2_K2, ADAT_EP, ADAT_ALAP, ellenorizV2 } from './_tarolo.js';
import { K6 } from '../korpusz/MIG-K6.js';

const KORP = ['MIG-K1', 'MIG-K2', 'MIG-K3', 'MIG-K4', 'MIG-K5', 'MIG-K5b'];
const K2 = korpusz('MIG-K2'), K1 = korpusz('MIG-K1'), K3 = korpusz('MIG-K3');
const B0 = '{"zene":false,"felolvasas":true}';
const KIEG_K2 = {
  jelvenyek: { 'teljesitve-1': 'korabban', 'teljesitve-2': 'korabban' }, szamlalok: {}, latott: ['szint-1', 'szint-2', 'szint-3'],
  fugg: [{ t: 'atallas', jelvenyek: ['teljesitve-1', 'teljesitve-2'], finale: false }],
};
/** A K2 elvárt, első átállással migrált v2 haladása (kézzel számolt: MIG-02). */
const MIG_K2 = { ...JSON.parse(K2), v: 2, ...KIEG_K2 };
/** A K1 (haladás nélküli) elvárt első átállási v2 haladása (D36: átállási jelenet jelvény nélkül, latott ["szint-1"]). */
const MIG_K1 = { ...JSON.parse(K1), v: 2, jelvenyek: {}, szamlalok: {}, latott: ['szint-1'], fugg: [{ t: 'atallas', jelvenyek: [], finale: false }] };
/** Új haladás (nincs / sérült haladás): ujAllas v2 (interfeszek E1). */
const UJ_HALADAS = fugg => ({ v: 2, penz: 3000, hirnev: 0, keszek: [], eszkozok: [], ruhak: ['kapucnis'], autok: ['kombi'], ruha: 'kapucnis', auto: 'kombi', munka: null, kovMag: 777,
  jelvenyek: {}, szamlalok: {}, latott: [], fugg: fugg ?? [{ t: 'jelenet', id: 'szint-1' }] });
const MIND = new Set(Object.values(K));
const reszlet = (obj, mezok) => Object.fromEntries(mezok.map(m => [m, obj[m]]));
const HALADAS_V1 = ['penz', 'hirnev', 'keszek', 'eszkozok', 'ruhak', 'autok', 'ruha', 'auto', 'kovMag'];
/** Migrált tároló a további tesztekhez: K2 → v2 F, M, ADAT; a visszaadott storage az átállás UTÁNI állapot. */
function migralt(nyers = K2, kezdo = {}) {
  const st = hamis({ [K.F]: nyers, ...kezdo }); const tar = keszit(st); tar.betolt(); st.naplo.length = 0; st.iras = 0;
  return { st, tar };
}

// ---------------------------------------------------------------- MIG-09

for (const id of KORP) {
  Deno.test(`MIG-09 (${id}) – írási sorrend: az első írás M (nyers v1), utána F v2; M ∉ {F, E1, E2, B}; az átállás a betöltés része (D29)`, () => {
    const nyers = korpusz(id);
    const st = hamis({ [K.F]: nyers, [K.B]: B0, ...IDEGEN });
    const tar = keszit(st);
    const r = tar.betolt();
    is(r.forras, 'regi'); is(r.atallas, 'elso');
    const iras = st.irasok();
    ok(iras.length >= 3, `írások: ${iras.map(x => x.k)}`);
    is(iras[0].k, K.M, 'az első írás M'); is(iras[0].v, nyers, 'M értéke a nyers v1 bájtra');
    const iF = iras.findIndex(x => x.k === K.F);
    ok(iF > 0 && v2Szoveg(iras[iF].v), 'az első F-írás v2, és csak M után');
    const iA = iras.findIndex(x => x.k === K.ADAT);
    ok(iA > iF, 'az adat (atallva) az F v2 után');
    eq(new Set([K.M, K.F, K.E1, K.E2, K.B]).size, 5);
    is(st.getItem(K.M), nyers); is(st.getItem(K.B), B0);
    is(st.getItem(K.E1), null, 'a regi besorolás nem hívja a -elozo szabályt'); is(st.getItem(K.E2), null);
    // betöltés után, felhasználói művelet nélkül már v2 áll az F-en (D29), a memóriabeli állás ugyanaz
    const f = ellenorizV2(st); is(Object.keys(f)[0], 'v');
    eq(reszlet(f, HALADAS_V1), reszlet(JSON.parse(nyers), HALADAS_V1));
    eq(tar.allas(), f);
    is(f.fugg.length, 1); is(f.fugg[0].t, 'atallas');
    is(json(st, K.ADAT).atallva, true);
    for (const [k, v] of Object.entries(IDEGEN)) is(st.getItem(k), v);
  });
}

Deno.test('MIG-02 – K2 első átállása: a v2 haladás mezőnként a kézzel számolt (2 „korábban” jelvény, 1–3. szint látott, egy atallas elem)', () => {
  const { st } = (() => { const st = hamis({ [K.F]: K2 }); keszit(st).betolt(); return { st }; })();
  eq(json(st, K.F), MIG_K2);
  is(st.getItem(K.F).slice(0, 7), '{"v":2,');
});
Deno.test('MIG-01 – K1 első átállása: átállási elem jelvény nélkül (D36), latott ["szint-1"], M = K1 bájtra', () => {
  const st = hamis({ [K.F]: K1 }); keszit(st).betolt();
  eq(json(st, K.F), MIG_K1); is(st.getItem(K.M), K1);
});
Deno.test('MIG-03 – K3 első átállása: 6 „Teljesítve” + Finálé jelvény (mind „korábban”), látott 1–6 + finale, egy atallas elem finale: true', () => {
  const st = hamis({ [K.F]: K3 }); keszit(st).betolt();
  const f = json(st, K.F);
  eq(Object.keys(f.jelvenyek).sort(), ['finale', 'teljesitve-1', 'teljesitve-2', 'teljesitve-3', 'teljesitve-4', 'teljesitve-5', 'teljesitve-6']);
  ok(Object.values(f.jelvenyek).every(x => x === 'korabban'));
  eq(f.latott, ['szint-1', 'szint-2', 'szint-3', 'szint-4', 'szint-5', 'szint-6', 'finale']);
  is(f.fugg.length, 1); is(f.fugg[0].t, 'atallas'); is(f.fugg[0].finale, true);
  eq(f.fugg[0].jelvenyek, ['teljesitve-1', 'teljesitve-2', 'teljesitve-3', 'teljesitve-4', 'teljesitve-5', 'teljesitve-6']);
});

Deno.test('MIG-18 – oda-vissza: kétszeri újratöltés után F és az adat bájtra azonos, újabb írás nincs', () => {
  const { st } = migralt();
  const f0 = st.getItem(K.F), a0 = st.getItem(K.ADAT), m0 = st.getItem(K.M);
  for (let i = 0; i < 2; i++) { const r = keszit(st).betolt(); is(r.forras, 'ep'); is(r.atallas, null); }
  is(st.getItem(K.F), f0); is(st.getItem(K.ADAT), a0); is(st.getItem(K.M), m0);
  eq(st.irasok(), [], 'ép v2 betöltése nem ír');
});

// ---------------------------------------------------------------- MIG-10

Deno.test('MIG-10 – az M nem írható (kvóta): csak-memória mód jelzéssel, F bájtra K2 marad, v2 sem íródik; a játék megy; újraindításkor rendes migráció', () => {
  const st = hamis({ [K.F]: K2, [K.B]: B0 }); st.dobIr.add(K.M);
  const tar = keszit(st);
  const r = tar.betolt();
  is(r.forras, 'regi');
  is(tar.mentesiHiba(), true, 'jelzés: nem tudom menteni');
  is(st.getItem(K.F), K2, 'F bájtra K2'); is(irasokKulcsra(st, K.F).length, 0, 'v2 sem íródik');
  is(st.getItem(K.M), null);
  const a = st.getItem(K.ADAT); ok(a === null || JSON.parse(a).atallva !== true, 'az átállás nem történt meg → atallva nincs');
  // a játék memóriában megy (a migrált állásból), és nem ír
  eq(reszlet(tar.allas(), HALADAS_V1), reszlet(JSON.parse(K2), HALADAS_V1)); is(tar.allas().fugg[0].t, 'atallas');
  const m = tar.alkalmaz(noveles); ok(!m.hiba); is(tar.allas().penz, 3001);
  is(st.getItem(K.F), K2); is(st.irasok().length, 0);
  // újraindítás írható tárolóval → rendes migráció, egy jelenet
  st.dobIr.clear();
  const t2 = keszit(st); const r2 = t2.betolt();
  is(r2.forras, 'regi'); is(r2.atallas, 'elso'); is(t2.mentesiHiba(), false);
  is(st.getItem(K.M), K2); eq(json(st, K.F), MIG_K2); is(json(st, K.ADAT).atallva, true);
});

// ---------------------------------------------------------------- MIG-11

Deno.test('MIG-11 (a) – összeomlás az M írása után, az F írása előtt: újraindításkor újramigrál, M változatlan (bájtra K2), egy jelenet', () => {
  const st = hamis({ [K.F]: K2, [K.B]: B0 });
  st.limit = 1; // az M megíródik, minden további írás „összeomlik”
  try { keszit(st).betolt(); } catch { /* az összeomlás: a tároló eldobva */ }
  is(st.getItem(K.M), K2); is(st.getItem(K.F), K2, 'F még a régi');
  st.limit = Infinity;
  const t2 = keszit(st); const r = t2.betolt();
  is(r.forras, 'regi'); is(r.atallas, 'elso');
  is(st.getItem(K.M), K2, 'M változatlan'); is(irasokKulcsra(st, K.M).length, 1, 'M-et egyszer írták');
  eq(json(st, K.F), MIG_K2); is(t2.allas().fugg.filter(f => f.t === 'atallas').length, 1);
  is(json(st, K.ADAT).atallva, true); is(st.getItem(K.B), B0);
});
Deno.test('MIG-11 (b) – összeomlás az F v2 írása után (az atallva és a „Tovább” előtt): a jelenet újra szól, M változatlan, a jelvény egyszer', () => {
  const st = hamis({ [K.F]: K2 });
  st.limit = 2; // M, F v2; az adat írása „összeomlik”
  try { keszit(st).betolt(); } catch { /* összeomlás */ }
  is(st.getItem(K.M), K2); ok(v2Szoveg(st.getItem(K.F))); ok(st.getItem(K.ADAT) === null);
  st.limit = Infinity;
  const t2 = keszit(st); const r = t2.betolt();
  is(r.forras, 'ep'); is(st.getItem(K.M), K2, 'M változatlan');
  eq(t2.allas().fugg, KIEG_K2.fugg, 'a jelenet újra szól (még nincs nyugtázva)');
  eq(json(st, K.F), MIG_K2); is(Object.keys(json(st, K.F).jelvenyek).length, 2, 'a jelvény egyszer');
  is(json(st, K.ADAT).atallva, true, 'az atallva-t a következő betöltés pótolja');
  is(irasokKulcsra(st, K.M).length, 1);
});

// ---------------------------------------------------------------- MIG-12

Deno.test('MIG-12 – az M-et semmi nem írja felül: Új játék, Adatok törlése, sérült F, régi build friss v1-e, javított v2 (SHA-256 egyezés minden lépés után)', async () => {
  const { st, tar } = migralt();
  const h0 = await sha(K2);
  const m = async (mi) => { is(await sha(st.getItem(K.M)), h0, `M változott: ${mi}`); is(st.getItem(K.M), K2, mi); };
  tar.ujJatek(42); await m('Új játék');
  tar.torolAdatok(); await m('Adatok törlése');
  st.kivulrol(K.F, '{{{'); let t = keszit(st); is(t.betolt().forras, 'uj'); await m('sérült F');
  is(st.getItem(K.E1), '{{{', 'a sérült nyers érték az -elozo-n van, nem M-en');
  st.kivulrol(K.F, K1); t = keszit(st); is(t.betolt().atallas, 'ujraTalalt'); await m('régi build friss v1 (újraindítás)');
  st.kivulrol(K.F, K1.replace('1234567', '555')); const r = t.alkalmaz(noveles); is(r.frissitve, true); await m('régi build friss v1 (nyitott fül)');
  st.kivulrol(K.F, V2_K2({ penz: -5 })); t = keszit(st); is(t.betolt().forras, 'javitott'); await m('javított v2');
  st.kivulrol(K.F, '{"v":3,"x":1}'); t = keszit(st); is(t.betolt().forras, 'jovobeli'); t.ujJatek(1); await m('jövőbeli F után Új játék');
  is(irasokKulcsra(st, K.M).length, 0, 'az átállás után M-et senki nem írta');
});

// ---------------------------------------------------------------- MIG-14 tároló-része

const BETOLTHETETLEN = new Set(['hibás JSON', 'üres szöveg', 'null', 'tömb', 'szám', '300 KB-os szemétmező']);
for (const { nev, nyers } of K6()) {
  Deno.test(`MIG-14 – K6 „${nev}”: hiba nélkül betöltődik; ${BETOLTHETETLEN.has(nev) ? 'új haladás, M = a teljes nyers érték' : 'régiként migrál, M = a nyers érték'}`, () => {
    const st = hamis({ [K.F]: nyers, ...IDEGEN }); const tar = keszit(st);
    const r = tar.betolt();
    const f = ellenorizV2(st, nev);
    if (BETOLTHETETLEN.has(nev)) {
      is(r.forras, 'uj');
      eq(f, UJ_HALADAS(), 'új haladás, átállási jelenet nincs (a nyitójelenet függ)');
      if (nyers !== '') is(st.getItem(K.M), nyers, 'M = a teljes, csonkítatlan nyers érték');
      if (nyers.length <= 256 * 1024) is(st.getItem(K.E1), nyers, 'a sérült nyers érték a másolatkulcson is (meglévő szabály)');
      else { ok(st.getItem(K.E1).length <= 256 * 1024); is(st.getItem(K.E1), nyers.slice(0, 256 * 1024)); is(st.getItem(K.M).length, nyers.length); }
    } else {
      is(r.forras, 'regi', nev); is(r.atallas, 'elso');
      is(st.getItem(K.M), nyers, 'M = a sérült régi nyers érték bájtra');
      is(f.fugg.filter(x => x.t === 'atallas').length, 1);
      is(st.getItem(K.E1), null, 'a regi besorolás nem hívja a -elozo szabályt');
    }
    is(json(st, K.ADAT).atallva, true);
    is({}.penz, undefined);
    for (const [k, v] of Object.entries(IDEGEN)) is(st.getItem(k), v);
  });
}
Deno.test('MIG-14 – a javított régi mezők: penz −500 → 3 000 (a többi marad), ismeretlen ticket/eszköz kimarad, meg nem vett ruha → kapucnis', () => {
  const by = n => K6().find(e => e.nev === n).nyers;
  const f = nyers => { const st = hamis({ [K.F]: nyers }); keszit(st).betolt(); return json(st, K.F); };
  let x = f(by('penz -500')); is(x.penz, 3000); is(x.hirnev, 55);
  x = f(by('keszek ismeretlen elemekkel')); eq(x.keszek, ['TT-101']);
  x = f(by('ismeretlen eszköz')); eq(x.eszkozok, []);
  x = f(by('meg nem vett felvett ruha')); is(x.ruha, 'kapucnis');
});
Deno.test('MIG-14 – a 300 KB-os régi mentés, M nem írható (kvóta): a játék hiba nélkül megy tovább, a haladás írható; a csonkított -elozo szabály él', () => {
  const nagy = K6().find(e => e.nev.startsWith('300 KB')).nyers;
  const st = hamis({ [K.F]: nagy }); st.dobMeret[K.M] = 256 * 1024;
  const tar = keszit(st);
  is(tar.betolt().forras, 'uj');
  is(st.getItem(K.M), null); ok(st.getItem(K.E1).length <= 256 * 1024);
  is(tar.allas().penz, 3000);
  ok(!tar.alkalmaz(noveles).hiba); is(json(st, K.F).penz, 3001); ok(v2Szoveg(st.getItem(K.F)));
  is(json(st, K.ADAT).atallva, true, 'az új haladással az átállás ténye (atallva) mégis rögzül');
});
Deno.test('MIG-14 / D33 – betölthetetlen alaknál az atallva szabály: atallva igaz vagy az M foglalt → az M nem íródik; atallva hamis és M üres → M = nyers', () => {
  // (i) az átállás megtörtént (atallva igaz), M üres → nem íródik M
  let st = hamis({ [K.F]: '{{{', [K.ADAT]: ADAT_EP({ atallva: true }) }); keszit(st).betolt();
  is(st.getItem(K.M), null, 'atallva igaz → M nem íródik'); is(st.getItem(K.E1), '{{{');
  // (ii) M foglalt (K2), atallva hamis → M változatlan
  st = hamis({ [K.F]: '{{{', [K.M]: K2, [K.ADAT]: ADAT_EP({ atallva: false }) }); keszit(st).betolt();
  is(st.getItem(K.M), K2, 'foglalt M nem íródik felül');
  // (iii) atallva hamis és M üres → M = nyers
  st = hamis({ [K.F]: '{{{', [K.ADAT]: ADAT_EP({ atallva: false }) }); keszit(st).betolt();
  is(st.getItem(K.M), '{{{'); is(json(st, K.ADAT).atallva, true, 'az új haladással az atallva is íródik');
});

// ---------------------------------------------------------------- MIG-15 tároló-része

Deno.test('MIG-15 – verzió-besorolás a tárolóban: v 1 → migráció; v 2 ép → nincs M-írás; 3 és 100 → csak olvasás, F bájtra változatlan 10 művelet után; a többi régi javítással', () => {
  const v = (x) => { const o = JSON.parse(K2); if (x === undefined) delete o.v; else o.v = x; return JSON.stringify(o); };
  // v = 2 ép: nincs jelenet, nincs M
  let st = hamis({ [K.F]: V2_K2() }); let tar = keszit(st); is(tar.betolt().forras, 'ep'); is(st.getItem(K.M), null); eq(tar.allas().fugg, []);
  // 3 és 100: csak olvasás
  for (const n of [3, 100]) {
    const nyers = V2_K2({ v: n }); st = hamis({ [K.F]: nyers, [K.B]: B0 }); tar = keszit(st);
    is(tar.betolt().forras, 'jovobeli'); is(tar.csakOlvas(), true);
    for (let i = 0; i < 10; i++) is(tar.alkalmaz(noveles).hiba, 'csakOlvas');
    is(st.getItem(K.F), nyers); is(st.getItem(K.M), null); is(tar.adatCsakOlvas(), true); is(tar.modositAdat(a => a), false);
    eq(irasokKulcsra(st, K.ADAT), [], 'jövőbeli haladásnál nincs adatírás');
  }
  // minden más: régi mentés, mezőnkénti javítás, M = nyers, egy atallas elem
  for (const x of [101, 1000, -1, 0, 1.5, '2', undefined]) {
    const nyers = v(x); st = hamis({ [K.F]: nyers }); tar = keszit(st); const r = tar.betolt();
    is(r.forras, 'regi', String(x)); is(st.getItem(K.M), nyers, String(x));
    const f = json(st, K.F); is(f.hirnev, 55); is(f.penz, 3000); is(f.fugg.filter(e => e.t === 'atallas').length, 1);
  }
});

// ---------------------------------------------------------------- MIG-23 tároló-része

Deno.test('MIG-23 – áttérőnél az adat alapérték: korlát ki, napi üres, atallva igaz; meglévő adat érintetlen (csak az atallva változik)', () => {
  let st = hamis({ [K.F]: K2 }); keszit(st).betolt();
  eq(json(st, K.ADAT), { ...ADAT_ALAP(), atallva: true });
  // meglévő adat (pl. egy korábbi, megszakadt átállásból): érintetlen, csak az atallva lesz igaz
  const regiAdat = JSON.parse(ADAT_EP({ atallva: false }));
  st = hamis({ [K.F]: K2, [K.ADAT]: JSON.stringify(regiAdat) }); const tar = keszit(st); tar.betolt();
  eq(json(st, K.ADAT), { ...regiAdat, atallva: true });
  eq(tar.adat(), { ...regiAdat, atallva: true });
});

// ---------------------------------------------------------------- MIG-24

Deno.test('MIG-24 (a) – az átállás a betöltés része: az M, majd az F v2 írása még az első művelet (alkalmaz) előtt megtörténik', () => {
  const st = hamis({ [K.F]: K2 }); const tar = keszit(st); tar.betolt();
  const iras = st.irasok(); is(iras[0].k, K.M); ok(iras.some(x => x.k === K.F && v2Szoveg(x.v)));
  is(tar.allas().fugg[0].t, 'atallas');
});
for (const [nev, horog] of [['az M írása után', 'utan'], ['az M írása előtt (a régi fül az olvasás és az első írás közt ír)', 'elott']]) {
  Deno.test(`MIG-24 (b) – a régi fül friss v1-et ír F-re ${nev}: a nyers ütközés-ellenőrzés észleli → újra talált út, nincs átállási jelenet, M bájtra K2, NH megmarad`, () => {
    const adatElotte = JSON.parse(ADAT_EP({ atallva: false }));
    const st = hamis({ [K.F]: K2, [K.ADAT]: JSON.stringify(adatElotte) });
    let tortent = false;
    st[horog] = (k, _v, s) => { if (k === K.M && !tortent) { tortent = true; s.kivulrol(K.F, K1); } };
    const tar = keszit(st); const r = tar.betolt(); ok(tortent, 'a közbeírás megtörtént');
    is(st.getItem(K.M), K2, 'M változatlan, bájtra K2');
    const f = ellenorizV2(st);
    is(f.fugg.filter(x => x.t === 'atallas').length, 0, 'nincs átállási jelenet (tesztesetek MIG-24 b; terv 5.2 4. lépése ennek ellentmond – lásd jelentés)');
    ok(r.atallas !== 'elso', `atallas: ${r.atallas}`);
    eq(reszlet(f, HALADAS_V1), reszlet(JSON.parse(K1), HALADAS_V1), 'a haladás a friss v1-ből jön, nem a K2-ből');
    eq(f.fugg, [{ t: 'jelenet', id: 'szint-1' }], 'haladás nélkül a nyitójelenet (D7)');
    eq(json(st, K.ADAT), { ...adatElotte, atallva: true }, 'NH megmarad');
    eq(tar.allas(), f);
  });
}

// ---------------------------------------------------------------- SER-12

Deno.test('SER-12 – sérült v2 nyers értéke nem M-re kerül: F = {{{ és javított v2 mellett az M bájtra K2 (vagy üres) marad, a másolat az -elozo-n', () => {
  let st = hamis({ [K.F]: '{{{', [K.M]: K2, [K.ADAT]: ADAT_EP({ atallva: false }) }); keszit(st).betolt();
  is(st.getItem(K.M), K2); is(st.getItem(K.E1), '{{{'); is(json(st, K.ADAT).atallva, true, 'új haladás → atallva');
  const javitott = V2_K2({ penz: -5 });
  st = hamis({ [K.F]: javitott, [K.M]: K2, [K.ADAT]: ADAT_EP() }); const tar = keszit(st); is(tar.betolt().forras, 'javitott');
  is(st.getItem(K.M), K2); is(st.getItem(K.E1), javitott, 'a meglévő -elozo szabály'); ok(tar.allas().penz >= 0);
  // M üres és az átállás megtörtént: a sérült v2 akkor sem kerül M-re
  st = hamis({ [K.F]: javitott, [K.ADAT]: ADAT_EP() }); keszit(st).betolt();
  is(st.getItem(K.M), null); is(st.getItem(K.E1), javitott);
  st = hamis({ [K.F]: '{{{', [K.ADAT]: ADAT_EP() }); keszit(st).betolt();
  is(st.getItem(K.M), null, 'átállás után a sérült v2 nem M');
});

// ---------------------------------------------------------------- UJJ-06

function ujjatekKezdo() {
  const st = hamis({ [K.F]: K3, [K.B]: B0 }); keszit(st).betolt();
  st.t.set(K.ADAT, ADAT_EP({ atallva: true })); // statisztika, modell, korlát 3, ma 2
  return new Map(st.t);
}
Deno.test('UJJ-06 – hibainjektálás az Új játék írásai közt: vagy teljesen a régi, vagy teljesen az új haladás; az adat és M változatlan', () => {
  const kezdo = ujjatekKezdo();
  const F0 = kezdo.get(K.F), A0 = JSON.parse(kezdo.get(K.ADAT));
  ok(Object.keys(JSON.parse(F0).jelvenyek).length === 7, 'a kiinduló haladásban 7 jelvény van');
  // száraz futás: hány írás egy Új játék
  const sz = hamis(Object.fromEntries(kezdo)); const tz = keszit(sz); tz.betolt(); const e0 = sz.irasok().length; tz.ujJatek(99);
  const N = sz.irasok().length - e0; ok(N >= 1, `az Új játék írásainak száma: ${N}`);
  let regi = 0, uj = 0;
  for (let n = 0; n <= N; n++) {
    const st = hamis(Object.fromEntries(kezdo)); const tar = keszit(st); tar.betolt();
    st.limit = st.iras + n;
    try { tar.ujJatek(99); } catch { /* összeomlás */ }
    st.limit = Infinity;
    const t2 = keszit(st); t2.betolt();
    const F = st.getItem(K.F);
    if (F === F0) regi++;
    else { uj++; eq(json(st, K.F), UJ_HALADAS_99()); }
    eq(json(st, K.ADAT), A0, `n=${n}: az adat változatlan`); is(st.getItem(K.M), K3, `n=${n}: M változatlan`); is(st.getItem(K.B), B0);
  }
  ok(regi >= 1 && uj >= 1, `mindkét kimenet előfordul (régi ${regi}, új ${uj})`);
});
const UJ_HALADAS_99 = () => ({ ...UJ_HALADAS(), kovMag: 99 });
Deno.test('UJJ – Új játék: új haladás (nyitójelenet), az adat és M bájtra változatlan, F v2; a beállítás kulcsa marad; az -elozo szabály (törli az -elozo/-elozo-2-t, a jövőbelit nem)', () => {
  const kezdo = ujjatekKezdo(); const st = hamis(Object.fromEntries(kezdo)); st.t.set(K.E1, '{{{'); st.t.set(K.E2, '{{{');
  const tar = keszit(st); tar.betolt();
  const A0 = st.getItem(K.ADAT);
  tar.ujJatek(99);
  eq(json(st, K.F), UJ_HALADAS_99()); is(st.getItem(K.ADAT), A0); is(st.getItem(K.M), K3); is(st.getItem(K.B), B0);
  is(st.getItem(K.E1), null); is(st.getItem(K.E2), null);
  const jovo = V2_K2({ v: 3 }); const s2 = hamis({ [K.F]: jovo, [K.E1]: jovo }); const t2 = keszit(s2); t2.betolt(); t2.ujJatek(5);
  is(s2.getItem(K.E1), jovo, 'a jövőbelit nem törli'); is(json(s2, K.F).v, 2);
});
Deno.test('Új játék / nincs haladás – üres tároló: új haladás v2 íródik, az adat atallva: igaz; M, -elozo nincs; az Új játék az adatot atallva: igazra állítja', () => {
  const st = hamis({ ...IDEGEN }); const tar = keszit(st);
  is(tar.betolt().forras, 'nincs');
  eq(json(st, K.F), UJ_HALADAS()); is(json(st, K.ADAT).atallva, true); is(st.getItem(K.M), null); is(st.getItem(K.E1), null);
  // Új játék olyan adatnál, ahol az atallva még hamis: igazra áll, a többi mező érintetlen
  const regiAdat = JSON.parse(ADAT_EP({ atallva: false }));
  const s2 = hamis({ [K.F]: V2_K2(), [K.ADAT]: JSON.stringify(regiAdat) }); const t2 = keszit(s2); t2.betolt(); t2.ujJatek(7);
  eq(json(s2, K.ADAT), { ...regiAdat, atallva: true });
});

// ---------------------------------------------------------------- KIM-04

Deno.test('KIM-04 – idegen kulcsok (minisziget-v1, hackerszimulator, idegen) bájtra változatlanok minden műveletnél; clear() nincs; removeItem csak saját kulcson', () => {
  const forgatokonyvek = {
    'migráció + alkalmaz + adat + törlés + Új játék': (st, mk) => { let t = mk(); t.betolt(); t.alkalmaz(noveles); t.modositAdat(a => a); t.torolAdatok(); t.ujJatek(3); },
    'sérült F': (st, mk) => { st.kivulrol(K.F, '{{{'); const t = mk(); t.betolt(); t.alkalmaz(noveles); },
    '300 KB': (st, mk) => { st.kivulrol(K.F, K6().at(-1).nyers); const t = mk(); t.betolt(); t.ujJatek(1); },
    'régi build friss v1': (st, mk) => { const t = mk(); t.betolt(); st.kivulrol(K.F, K1); t.alkalmaz(noveles); mk().betolt(); },
    'régi build Új játéka másolattal': (st, mk) => { const t = mk(); t.betolt(); st.kivulrol(K.E1, st.getItem(K.F)); st.kivulrol(K.F, K1); t.alkalmaz(noveles); },
    'jövőbeli F + Új játék': (st, mk) => { st.kivulrol(K.F, V2_K2({ v: 3 })); const t = mk(); t.betolt(); t.ujJatek(1); },
    'sérült adat': (st, mk) => { st.kivulrol(K.ADAT, '{{{'); const t = mk(); t.betolt(); t.modositAdat(a => a); t.torolAdatok(); },
    'csak olvasható adat': (st, mk) => { st.kivulrol(K.ADAT, JSON.stringify({ v: 2 })); const t = mk(); t.betolt(); t.torolAdatok(); t.ujJatek(1); },
  };
  for (const [nev, lep] of Object.entries(forgatokonyvek)) {
    const st = hamis({ [K.F]: K2, [K.B]: B0, ...IDEGEN });
    lep(st, () => keszit(st));
    for (const [k, v] of Object.entries(IDEGEN)) is(st.getItem(k), v, `${nev}: ${k}`);
    is(st.clearHivas, 0, `${nev}: clear()`);
    for (const x of st.naplo) if (x.m === 'remove' || x.m === 'set') ok(SAJAT.has(x.k), `${nev}: ${x.m} idegen kulcson: ${x.k}`);
    for (const x of st.naplo) ok(x.m !== 'remove' || [K.E1, K.E2].includes(x.k) || MIND.has(x.k), `${nev}: removeItem ${x.k}`);
  }
});

// ---------------------------------------------------------------- VIS-04 / VIS-10

Deno.test('VIS-04 – a régi fül Új játéka (friss v1) után: haladás a friss v1-ből, atallas: ujraTalalt, nincs atallas elem, az adat és M változatlan; D7: haladás nélkül nyitójelenet', () => {
  const regiV2 = V2_K2();
  const st = hamis({ [K.F]: K2, [K.B]: B0, ...IDEGEN }); const tar = keszit(st); tar.betolt();
  st.t.set(K.ADAT, ADAT_EP()); // 3 nap játék: stat, modell, korlát 3, ma 2
  const F0 = st.getItem(K.F), A0 = st.getItem(K.ADAT); st.naplo.length = 0; st.iras = 0;
  // a régi build a v2-t az -elozo-ra másolja, a megerősített Új játéka friss v1-et ír
  st.kivulrol(K.E1, F0); st.kivulrol(K.F, K1);
  const r = tar.alkalmaz(noveles);
  is(r.frissitve, true, 'az ütközés frissít, a művelet nem alkalmazódik'); is(r.atallas, 'ujraTalalt');
  const f = ellenorizV2(st);
  eq(f, { ...UJ_HALADAS(), kovMag: 1234567, fugg: [{ t: 'jelenet', id: 'szint-1' }] }, 'haladás: 3 000 Ft, 1. szint, nyitójelenet, nincs jelvény');
  is(f.fugg.filter(x => x.t === 'atallas').length, 0); eq(f.latott, []);
  eq(tar.allas(), f);
  is(st.getItem(K.ADAT), A0, 'az adat bájtra változatlan'); eq(irasokKulcsra(st, K.ADAT), [], 'az adatkulcsot nem írta');
  is(st.getItem(K.M), K2, 'M bájtra K2'); is(st.getItem(K.B), B0);
  for (const [k, v] of Object.entries(IDEGEN)) is(st.getItem(k), v);
  is(json(st, K.ADAT).korlat.ertek, 3); eq(json(st, K.ADAT).napi[MA], [2, 600, 0]);
  // a következő művelet már alkalmazódik
  ok(!tar.alkalmaz(noveles).hiba); is(tar.allas().penz, 3001);
  void regiV2;
});
Deno.test('VIS-04 – újratöltéssel: a talált friss v1 (régi besorolás, atallva igaz) → atallas: ujraTalalt; haladásos v1-nél nincs jelenet (D7), a jelvények „korábban”, az adat érintetlen', () => {
  const { st } = migralt(K2, { [K.B]: B0 }); st.t.set(K.ADAT, ADAT_EP());
  const A0 = st.getItem(K.ADAT);
  st.kivulrol(K.F, K3);
  const t = keszit(st); const r = t.betolt();
  is(r.forras, 'regi'); is(r.atallas, 'ujraTalalt');
  const f = ellenorizV2(st);
  eq(f.fugg, [], 'haladásos v1: nincs jelenet'); eq(f.latott, ['szint-1', 'szint-2', 'szint-3', 'szint-4', 'szint-5', 'szint-6', 'finale']);
  is(Object.keys(f.jelvenyek).length, 7); ok(Object.values(f.jelvenyek).every(x => x === 'korabban'));
  is(st.getItem(K.ADAT), A0); is(st.getItem(K.M), K2);
  eq(irasokKulcsra(st, K.M), []);
});
Deno.test('VIS-10 – ismételt elfogadott kockázat: háromszor egymás után a régi fül Új játéka → minden alkalommal ugyanaz (jelenet nincs, NH megmarad, M bájtra K2)', () => {
  const { st, tar } = migralt(K2, { [K.B]: B0 }); st.t.set(K.ADAT, ADAT_EP());
  const A0 = st.getItem(K.ADAT);
  for (let i = 1; i <= 3; i++) {
    st.kivulrol(K.E1, st.getItem(K.F)); st.kivulrol(K.F, K1.replace('1234567', String(1000 + i)));
    const r = tar.alkalmaz(noveles);
    is(r.frissitve, true, `#${i}`); is(r.atallas, 'ujraTalalt', `#${i}`);
    const f = ellenorizV2(st); eq(f.fugg, [{ t: 'jelenet', id: 'szint-1' }], `#${i}`); is(f.kovMag, 1000 + i);
    is(st.getItem(K.ADAT), A0); is(st.getItem(K.M), K2); is(st.getItem(K.B), B0);
    ok(!tar.alkalmaz(noveles).hiba);
  }
});

// ---------------------------------------------------------------- review-terv-3 „Tesztesetekbe”: -felulirt

Deno.test('-felulirt – a régi besorolású betöltéskor az -elozo ép v2-je a FELULIRT_KULCS-ra kerül (első átállási úton); az -elozo érintetlen', () => {
  const e1 = V2_K2({ penz: 4321 });
  const st = hamis({ [K.F]: K2, [K.E1]: e1 }); keszit(st).betolt();
  is(st.getItem(K.FEL), e1); is(st.getItem(K.E1), e1, 'a regi besorolás nem hívja az -elozo szabályt'); is(st.getItem(K.M), K2);
  eq(json(st, K.F), MIG_K2);
  // a másolás előbb, mint bármely más írás (M, F, adat)
  is(st.irasok()[0].k, K.FEL);
});
Deno.test('-felulirt – az újra talált úton is (betöltéskor és nyitott fülben, alkalmaz)', () => {
  const e1 = V2_K2({ penz: 777 });
  const { st } = migralt(); st.kivulrol(K.E1, e1); st.kivulrol(K.F, K1);
  const t = keszit(st); is(t.betolt().atallas, 'ujraTalalt'); is(st.getItem(K.FEL), e1);
  // nyitott fül: a másik (régi) fül írja
  const m = migralt(); const e2 = V2_K2({ penz: 888 });
  m.st.kivulrol(K.E1, e2); m.st.kivulrol(K.F, K1);
  is(m.tar.alkalmaz(noveles).atallas, 'ujraTalalt'); is(m.st.getItem(K.FEL), e2);
});
Deno.test('-felulirt – felülírható: mindig a legutóbbi ép v2; ha az -elozo nem ép v2 (v1, sérült, javított, jövőbeli), a FELULIRT nem változik', () => {
  const regiFel = V2_K2({ penz: 1 }), uj1 = V2_K2({ penz: 2 }), uj2 = V2_K2({ penz: 3 });
  let st = hamis({ [K.F]: K2, [K.E1]: uj1, [K.FEL]: regiFel }); keszit(st).betolt(); is(st.getItem(K.FEL), uj1);
  st.kivulrol(K.F, K1); st.kivulrol(K.E1, uj2); keszit(st).betolt(); is(st.getItem(K.FEL), uj2, 'a legutóbbi');
  for (const e1 of [K1, '{{{', V2_K2({ penz: -5 }), V2_K2({ v: 3 }), '']) {
    st = hamis({ [K.F]: K2, [K.E1]: e1, [K.FEL]: regiFel }); keszit(st).betolt(); is(st.getItem(K.FEL), regiFel, `E1=${e1.slice(0, 20)}`);
    st = hamis({ [K.F]: K2, [K.E1]: e1 }); keszit(st).betolt(); is(st.getItem(K.FEL), null);
  }
  st = hamis({ [K.F]: K2 }); keszit(st).betolt(); is(st.getItem(K.FEL), null, 'nincs -elozo → nincs másolat');
});
Deno.test('-felulirt – csak régi besorolásnál: ép v2 F mellett az -elozo v2-je nem másolódik; az Új játék nem törli a FELULIRT-et', () => {
  const e1 = V2_K2({ penz: 4321 });
  let st = hamis({ [K.F]: V2_K2(), [K.E1]: e1, [K.ADAT]: ADAT_EP() }); keszit(st).betolt(); is(st.getItem(K.FEL), null);
  st = hamis({ [K.F]: V2_K2(), [K.FEL]: e1, [K.ADAT]: ADAT_EP() }); const t = keszit(st); t.betolt(); t.ujJatek(5); is(st.getItem(K.FEL), e1);
});
Deno.test('-felulirt – a másolás hibája (kvóta) nem akadályoz: az átállás lefut, nincs csak-memória mód', () => {
  const st = hamis({ [K.F]: K2, [K.E1]: V2_K2({ penz: 9 }) }); st.dobIr.add(K.FEL);
  const tar = keszit(st); tar.betolt();
  is(tar.mentesiHiba(), false); is(st.getItem(K.M), K2); eq(json(st, K.F), MIG_K2); is(json(st, K.ADAT).atallva, true);
});

// ---------------------------------------------------------------- review-terv-3: -adat-hibas

const NAGY_ADAT = JSON.stringify({ v: 1, szemet: 'x'.repeat(300_000) });
Deno.test('-adat-hibas – sérült adatkulcs: előbb a nyers érték a HIBAS kulcsra (256 KB-ra csonkítva), utána az adatkulcs alapértékkel; a haladás érintetlen', () => {
  for (const nyers of ['{{{', '', 'null', '[]', '{"v":-1}', '{"stat":{}}', NAGY_ADAT]) {
    const st = hamis({ [K.F]: V2_K2(), [K.ADAT]: nyers }); const tar = keszit(st);
    is(tar.betolt().forras, 'ep', 'a haladás ép');
    is(st.getItem(K.HIBAS), nyers.length > 256 * 1024 ? nyers.slice(0, 256 * 1024) : nyers, `nyers=${nyers.slice(0, 15)}`);
    const a = json(st, K.ADAT); eq({ ...a, atallva: false }, ADAT_ALAP());
    const ir = st.irasok(); ok(ir.findIndex(x => x.k === K.HIBAS) < ir.findIndex(x => x.k === K.ADAT), 'előbb a HIBAS, utána az adatkulcs');
    is(st.getItem(K.F), V2_K2(), 'a haladás bájtra változatlan');
  }
});
Deno.test('-adat-hibas – a HIBAS kvótahibás írása: az adatkulcs mégis alapértékre íródik, a haladás írható marad, nincs csak-memória mód', () => {
  const st = hamis({ [K.F]: V2_K2(), [K.ADAT]: '{{{' }); st.dobIr.add(K.HIBAS);
  const tar = keszit(st); tar.betolt();
  is(st.getItem(K.HIBAS), null); eq({ ...json(st, K.ADAT), atallva: false }, ADAT_ALAP());
  is(tar.mentesiHiba(), false);
  ok(!tar.alkalmaz(noveles).hiba); is(json(st, K.F).penz, 3001);
  ok(tar.modositAdat(a => ({ ...a, sziv: MOST })) !== false); is(json(st, K.ADAT).sziv, MOST);
});
Deno.test('-adat-hibas – felülírható (a legutóbbi sérült érték); ép vagy hiányzó adatkulcsnál nincs HIBAS-írás', () => {
  let st = hamis({ [K.F]: V2_K2(), [K.ADAT]: '{{{', [K.HIBAS]: 'régi' }); keszit(st).betolt(); is(st.getItem(K.HIBAS), '{{{');
  st.kivulrol(K.ADAT, 'null'); keszit(st).betolt(); is(st.getItem(K.HIBAS), 'null');
  for (const kezdo of [{ [K.ADAT]: ADAT_EP() }, {}]) { st = hamis({ [K.F]: V2_K2(), ...kezdo }); keszit(st).betolt(); eq(irasokKulcsra(st, K.HIBAS), []); }
});

// ---------------------------------------------------------------- adat csak olvasható

Deno.test('Adat csak olvasható – az adatkulcs v > 1: a tároló nem ír adatot (modositAdat → false, torolAdatok nem ír), a haladás írható; az átállás nem jelöli meg az atallva-t, ezért egy később újra talált régi mentés újra első átállást kap', () => {
  const jovoAdat = JSON.stringify({ ...JSON.parse(ADAT_EP({ atallva: false })), v: 2 });
  const st = hamis({ [K.F]: K2, [K.ADAT]: jovoAdat }); const tar = keszit(st);
  is(tar.betolt().forras, 'regi'); is(tar.adatCsakOlvas(), true); is(tar.csakOlvas(), false);
  is(st.getItem(K.M), K2); eq(json(st, K.F), MIG_K2);
  is(st.getItem(K.ADAT), jovoAdat, 'az adatkulcs bájtra változatlan'); eq(irasokKulcsra(st, K.ADAT), []); is(st.getItem(K.HIBAS), null, 'nem sérült, nem másolódik');
  is(tar.modositAdat(a => ({ ...a, sziv: 5 })), false); is(tar.torolAdatok(), false);
  is(st.getItem(K.ADAT), jovoAdat);
  ok(!tar.alkalmaz(noveles).hiba); is(json(st, K.F).penz, 3001);
  // egy később újra talált régi mentés újra első átállást kap (nincs atallva), adatvesztés nélkül
  st.kivulrol(K.F, K2); const t2 = keszit(st); is(t2.betolt().atallas, 'elso'); eq(json(st, K.F), MIG_K2); is(st.getItem(K.ADAT), jovoAdat);
});
Deno.test('Adat csak olvasható – a haladás jövőbeli (csak olvasás): nincs adatírás, adatCsakOlvas igaz, a modositAdat false', () => {
  const st = hamis({ [K.F]: V2_K2({ v: 3 }), [K.ADAT]: ADAT_EP() }); const tar = keszit(st);
  is(tar.betolt().forras, 'jovobeli'); is(tar.csakOlvas(), true); is(tar.adatCsakOlvas(), true);
  is(tar.modositAdat(a => a), false); is(tar.torolAdatok(), false); eq(irasokKulcsra(st, K.ADAT), []); is(st.getItem(K.F), V2_K2({ v: 3 }));
});

// ---------------------------------------------------------------- modositAdat / Adatok törlése

const napi = (a, k, i, d) => { const sor = [...(a.napi[k] ?? [0, 0, 0])]; sor[i] += d; return { ...a, napi: { ...a.napi, [k]: sor } }; };
Deno.test('modositAdat – friss olvasás → módosítás → írás, vágás minden írásnál; frissitAdat újraolvas; a haladás-kulcshoz nem nyúl', () => {
  const regiNap = '2026-10-01';
  const st = hamis({ [K.F]: V2_K2(), [K.ADAT]: ADAT_EP({ napi: { [regiNap]: [1, 1, 1], [MA]: [2, 600, 0] } }) }); const tar = keszit(st); tar.betolt();
  const F0 = st.getItem(K.F); st.naplo.length = 0;
  ok(tar.modositAdat(a => napi(a, MA, 0, 1)) !== false);
  const a = json(st, K.ADAT); eq(a.napi[MA], [3, 600, 0]); ok(!(regiNap in a.napi), 'a 30 naposnál régebbi nap vágva'); eq(tar.adat(), a);
  is(st.getItem(K.F), F0); eq(irasokKulcsra(st, K.F), []);
  // másik fül írt az adatkulcsra → frissitAdat után látszik
  st.kivulrol(K.ADAT, JSON.stringify({ ...a, sziv: MOST - 5 })); is(tar.adat().sziv, a.sziv, 'frissítés előtt a régi'); tar.frissitAdat(); is(tar.adat().sziv, MOST - 5);
  // a következő modositAdat a frissen olvasott adatból dolgozik (nincs elveszett írás)
  tar.modositAdat(x => napi(x, MA, 1, 60)); is(json(st, K.ADAT).sziv, MOST - 5); eq(json(st, K.ADAT).napi[MA], [3, 660, 0]);
});
Deno.test('modositAdat – írási hiba: csak-memória mód (jelzés), a játék nem áll le', () => {
  const st = hamis({ [K.F]: V2_K2(), [K.ADAT]: ADAT_EP() }); const tar = keszit(st); tar.betolt();
  st.dobIr.add(K.ADAT);
  tar.modositAdat(a => napi(a, MA, 0, 1)); is(tar.mentesiHiba(), true);
  ok(!tar.alkalmaz(noveles).hiba);
});
Deno.test('Adatok törlése (terv 3.3) – stat, modell, a napi a mai nap kivételével törölve; korlat, felold, zar, sziv, atallva marad; a haladás-kulcs és M bájtra változatlan; removeItem nincs', () => {
  const { st, tar } = migralt(K2, { [K.B]: B0, ...IDEGEN });
  const a0 = JSON.parse(ADAT_EP({ felold: { nap: MA, db: 1, perc: 0 }, zar: { nap: MA, utolso: true, korlat: null } })); st.t.set(K.ADAT, JSON.stringify(a0));
  tar.frissitAdat();
  const F0 = st.getItem(F()), M0 = st.getItem(K.M); st.naplo.length = 0;
  ok(tar.torolAdatok() !== false);
  const a = json(st, K.ADAT);
  eq(a.stat, {}); eq(a.modell, {}); eq(a.napi, { [MA]: [2, 600, 0] });
  for (const m of ['v', 'atallva', 'korlat', 'felold', 'zar', 'sziv']) eq(a[m], a0[m], m);
  is(st.getItem(K.F), F0); is(st.getItem(K.M), M0); is(st.getItem(K.B), B0);
  eq(st.naplo.filter(x => x.m === 'remove'), []);
  for (const [k, v] of Object.entries(IDEGEN)) is(st.getItem(k), v);
  eq(tar.adat(), a);
  function F() { return K.F; }
});

// ---------------------------------------------------------------- két fül (D12, 5.2)

const vanV2Iras = (st) => irasokKulcsra(st, K.F).filter(x => v2Szoveg(x.v)).length;
Deno.test('Két fül (egymás után betöltve, ugyanazzal a régi F-fel) – egy M, egy v2 F-írás, a második tároló nem ír v2-t; egy atallas elem', () => {
  const st = hamis({ [K.F]: K2, [K.B]: B0 });
  const A = keszit(st), B = keszit(st);
  is(A.betolt().atallas, 'elso');
  const rb = B.betolt();
  is(rb.forras, 'ep', 'a második a meglévő v2-t tölti be');
  is(irasokKulcsra(st, K.M).length, 1, 'egy M'); is(vanV2Iras(st), 1, 'egy v2 F-írás'); is(irasokKulcsra(st, K.F).length, 1);
  eq(json(st, K.F), MIG_K2); is(st.getItem(K.M), K2);
  eq(A.allas(), B.allas()); is(A.allas().fugg.filter(f => f.t === 'atallas').length, 1);
  is(json(st, K.ADAT).atallva, true);
});
Deno.test('Két fül (egyszerre migrál: a második az első M-írása után, az első v2-írása előtt fut le) – ugyanaz: egy M, egy v2, egy atallas elem; az első ütközést észlel és a meglévő v2-t tölti be', () => {
  const st = hamis({ [K.F]: K2, [K.B]: B0 });
  const A = keszit(st), B = keszit(st);
  let futott = false;
  st.utan = (k, _v, s) => { if (k === K.M && !futott) { futott = true; s.utan = null; B.betolt(); } };
  A.betolt(); ok(futott);
  is(irasokKulcsra(st, K.M).length, 1); is(vanV2Iras(st), 1, 'az első fül nem ír második v2-t');
  eq(json(st, K.F), MIG_K2); is(st.getItem(K.M), K2);
  eq(A.allas(), B.allas()); eq(A.allas().fugg, KIEG_K2.fugg);
  eq(json(st, K.ADAT), { ...ADAT_ALAP(), atallva: true });
});
Deno.test('Két fül – a két modositAdat összeadódik (egyik írása sem vész el), akárhányszor váltakoznak', () => {
  const st = hamis({ [K.F]: V2_K2(), [K.ADAT]: ADAT_EP({ napi: { [MA]: [0, 0, 0] } }) });
  const A = keszit(st), B = keszit(st); A.betolt(); B.betolt();
  A.modositAdat(a => napi(a, MA, 0, 1)); B.modositAdat(a => napi(a, MA, 0, 1)); A.modositAdat(a => napi(a, MA, 1, 5)); B.modositAdat(a => napi(a, MA, 1, 7));
  B.modositAdat(a => napi(a, MA, 2, 1)); A.modositAdat(a => napi(a, MA, 2, 1));
  eq(json(st, K.ADAT).napi[MA], [2, 12, 2]);
  A.frissitAdat(); eq(A.adat().napi[MA], [2, 12, 2]);
  // a szív (sziv) is a friss értékből indul
  A.modositAdat(a => ({ ...a, sziv: MOST - 10 })); B.modositAdat(a => napi(a, MA, 0, 1));
  const v = json(st, K.ADAT); is(v.sziv, MOST - 10); eq(v.napi[MA], [3, 12, 2]);
});
Deno.test('Két fül – a haladás ütközés-ellenőrzése megmarad (nyers szöveg): a régi állapotú fül művelete frissít; az adat-írás ettől független', () => {
  const st = hamis({ [K.F]: V2_K2(), [K.ADAT]: ADAT_EP() });
  const A = keszit(st), B = keszit(st); A.betolt(); B.betolt();
  ok(!A.alkalmaz(noveles).hiba);
  is(B.alkalmaz(noveles).frissitve, true, 'B régi állapotú → frissít, nem alkalmazza'); is(B.allas().penz, 3001);
  ok(B.modositAdat(a => napi(a, MA, 0, 1)) !== false, 'az adat-írás nem utasítódik vissza');
});

// ---------------------------------------------------------------- E2-REG-1…3 (koordinátor, az E1 kódreview-ja alapján)
// A régi build a v2-t az -elozo kulcsra másolja; az E1 óta a v2 már nem „jovobeli”, ezért a meglévő -elozo szabályok
// (masolat() „foglalt” ága, ujJatek „jövőbelit meghagyja”) önmagukban elvesztenék. Elvárás: a v2 a FELULIRT kulcson mindenképp megvan.

Deno.test('E2-REG-1 – az -elozo-n ép v2 (a régi build hagyta), F friss v1: a regi betöltés a v2-t a FELULIRT-ra másolja, és az -elozo-n álló v2-t NEM írja felül a v1 másolatával', () => {
  const v2 = V2_K2({ penz: 4321, kovMag: 31337 });
  for (const f of [K1, K2, K3]) {
    const st = hamis({ [K.F]: f, [K.E1]: v2 }); const tar = keszit(st);
    is(tar.betolt().forras, 'regi');
    is(st.getItem(K.FEL), v2, 'a v2 a FELULIRT-on');
    is(st.getItem(K.E1), v2, 'az -elozo-n álló v2 érintetlen (nem íródik felül a v1-gyel, nem törlődik)');
    is(st.getItem(K.E2), null); is(st.getItem(K.M), f, 'a v1 másolata az M-en van, nem az -elozo-n');
    ok(!irasokKulcsra(st, K.E1).length && !st.naplo.some(x => x.m === 'remove' && x.k === K.E1), 'az -elozo-hoz nem nyúlt');
  }
});
Deno.test('E2-REG-2 – ugyanebből az állapotból Új játék: a v2 a FELULIRT-on megvan; az M bájtra változatlan (SHA-256)', async () => {
  const v2 = V2_K2({ penz: 4321, kovMag: 31337 });
  const st = hamis({ [K.F]: K2, [K.E1]: v2 }); const tar = keszit(st); tar.betolt();
  tar.ujJatek(9);
  is(st.getItem(K.FEL), v2, 'a v2 az Új játék után is a FELULIRT-on');
  is(await sha(st.getItem(K.M)), await sha(K2)); is(st.getItem(K.M), K2);
  eq(json(st, K.F), { ...UJ_HALADAS(), kovMag: 9 });
});
Deno.test('E2-REG-3a – a hibás-v2 / sérült F másolatszabálya (masolat() „foglalt” ága) nem veszíti el az -elozo-n álló ép v2-t: a FELULIRT-on megvan, a hibás nyers érték is mentve (-elozo vagy -elozo-2)', () => {
  const v2 = V2_K2({ penz: 4321, kovMag: 31337 });
  for (const hibas of [V2_K2({ penz: -5 }), '{{{', V2_K2({ hirnev: 'x', keszek: 7 })]) {
    const st = hamis({ [K.F]: hibas, [K.E1]: v2, [K.ADAT]: ADAT_EP() }); const tar = keszit(st); tar.betolt();
    is(st.getItem(K.FEL), v2, `F=${hibas.slice(0, 18)}: a v2 a FELULIRT-on`);
    ok([K.E1, K.E2].some(k => st.getItem(k) === hibas), 'a hibás nyers érték az -elozo vagy -elozo-2 kulcson');
    is(st.getItem(K.M), null, 'átállás után a sérült v2 nem M');
  }
});
Deno.test('E2-REG-3b – Új játék ép v2 haladás mellett: az -elozo-n álló ép v2 nem vész el (a FELULIRT-on megvan), akkor sem, ha az -elozo-t a szabály törli', () => {
  const v2 = V2_K2({ penz: 4321, kovMag: 31337 });
  const st = hamis({ [K.F]: V2_K2(), [K.E1]: v2, [K.ADAT]: ADAT_EP() }); const tar = keszit(st); tar.betolt();
  tar.ujJatek(5);
  is(st.getItem(K.FEL), v2); ok(st.getItem(K.E1) === null || st.getItem(K.E1) === v2);
  eq(json(st, K.F), { ...UJ_HALADAS(), kovMag: 5 });
  // a jövőbeli (v3) -elozo-t az Új játék továbbra sem törli
  const jovo = V2_K2({ v: 3 }); const s2 = hamis({ [K.F]: V2_K2(), [K.E1]: jovo, [K.ADAT]: ADAT_EP() }); const t2 = keszit(s2); t2.betolt(); t2.ujJatek(5);
  is(s2.getItem(K.E1), jovo);
});

// ---------------------------------------------------------------- E2-JAV-1…8 (az E2 kódreview S3/S4 tételei)

Deno.test('E2-JAV-1a – Megerősítendő 7 hiányzó -elozo mellett: a nyitott új fül következő írási kísérleténél a fül legutóbbi saját v2-je a FELULIRT-on', () => {
  const { st, tar } = migralt(); ok(!tar.alkalmaz(noveles).hiba); ok(!tar.alkalmaz(noveles).hiba);
  const sajat = st.getItem(K.F); is(JSON.parse(sajat).penz, 3002); is(st.getItem(K.E1), null);
  st.kivulrol(K.F, K1); // a régi fül megerősített Új játéka (nem látta a v2-t: -elozo nincs)
  const r = tar.alkalmaz(noveles);
  is(r.frissitve, true); is(r.atallas, 'ujraTalalt');
  is(st.getItem(K.FEL), sajat, 'a fül utolsó v2-je a FELULIRT-on');
  is(st.getItem(K.M), K2); is(json(st, K.F).fugg.filter(x => x.t === 'atallas').length, 0);
});
Deno.test('E2-JAV-1b – elavult -elozo mellett a fül saját, frissebb v2-je nyer (az -elozo másolása után íródik)', () => {
  const { st, tar } = migralt(); const elavult = st.getItem(K.F);
  st.kivulrol(K.E1, elavult); // a régi fül egyszer látta a v2-t
  ok(!tar.alkalmaz(noveles).hiba); const sajat = st.getItem(K.F); ok(sajat !== elavult);
  st.kivulrol(K.F, K1);
  is(tar.alkalmaz(noveles).atallas, 'ujraTalalt');
  is(st.getItem(K.FEL), sajat, 'a saját v2 nyer');
  const fel = irasokKulcsra(st, K.FEL).map(x => x.v); is(fel.at(-1), sajat);
  is(st.getItem(K.E1), elavult, 'az -elozo érintetlen');
});
Deno.test('E2-JAV-1c – ugyanez a betolt újrafuttatásakor (D39-út, ugyanaz a tároló); ha a fül utolsó írása nem ép v2, a FELULIRT nem változik; a FELULIRT kvótahibája nem akadályoz', () => {
  const { st, tar } = migralt(); ok(!tar.alkalmaz(noveles).hiba); const sajat = st.getItem(K.F);
  st.kivulrol(K.F, K1);
  is(tar.betolt().atallas, 'ujraTalalt'); is(st.getItem(K.FEL), sajat);
  // friss fül (még nem írt): nincs saját v2 → a FELULIRT nem íródik
  const m = migralt(); m.st.kivulrol(K.F, K1); const t = keszit(m.st); is(t.betolt().atallas, 'ujraTalalt'); is(m.st.getItem(K.FEL), null);
  // a FELULIRT nem írható: az út lefut, nincs csak-memória mód
  const q = migralt(); ok(!q.tar.alkalmaz(noveles).hiba); q.st.dobIr.add(K.FEL); q.st.kivulrol(K.F, K1);
  is(q.tar.alkalmaz(noveles).atallas, 'ujraTalalt'); is(q.tar.mentesiHiba(), false); ok(v2Szoveg(q.st.getItem(K.F)));
  // D39 az alkalmaz útján: a FELULIRT írása közben a régi fül újra ír → újrapróba, a saját v2 marad a FELULIRT-on
  const d = migralt(); ok(!d.tar.alkalmaz(noveles).hiba); const s2 = d.st.getItem(K.F); d.st.kivulrol(K.F, K1);
  let egyszer = false; d.st.utan = (k, _v, s) => { if (k === K.FEL && !egyszer) { egyszer = true; s.kivulrol(K.F, K1.replace('1234567', '4242')); } };
  is(d.tar.alkalmaz(noveles).atallas, 'ujraTalalt'); ok(egyszer); is(d.st.getItem(K.FEL), s2); is(json(d.st, K.F).kovMag, 4242);
});

const ROSSZ_CELLA = () => ADAT_EP({ stat: { kulcsminta: [[3, 2, 1, 0, 4, 120, -1], [2, 1, 1, 0, 1, 60, 0], [0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]] } });
Deno.test('E2-JAV-3a – javított adatkulcs (egy hibás stat cella): a visszaírás előtt a nyers érték a HIBAS kulcsra (betöltéskor és modositAdat-nál)', () => {
  const nyers = ROSSZ_CELLA();
  const st = hamis({ [K.F]: V2_K2(), [K.ADAT]: nyers }); keszit(st).betolt();
  is(st.getItem(K.HIBAS), nyers, 'a nyers érték megmaradt');
  const ir = st.irasok(); ok(ir.findIndex(x => x.k === K.HIBAS) >= 0 && ir.findIndex(x => x.k === K.HIBAS) < ir.findIndex(x => x.k === K.ADAT), 'előbb a HIBAS');
  eq(json(st, K.ADAT).stat.kulcsminta, [0, 1, 2, 3].map(() => [0, 0, 0, 0, 0, 0, 0]));
  const s2 = hamis({ [K.F]: V2_K2(), [K.ADAT]: ADAT_EP() }); const t2 = keszit(s2); t2.betolt();
  s2.kivulrol(K.ADAT, nyers); t2.modositAdat(a => a); is(s2.getItem(K.HIBAS), nyers);
  // a HIBAS kvótahibája nem akadályoz
  const s3 = hamis({ [K.F]: V2_K2(), [K.ADAT]: nyers }); s3.dobIr.add(K.HIBAS); const t3 = keszit(s3); t3.betolt(); is(t3.mentesiHiba(), false); is(json(s3, K.ADAT).atallva, true);
});
Deno.test('E2-JAV-3b – ha a javítás egyetlen oka az ablakból kieső régi nap, nincs HIBAS-írás (egy korábbi valódi hiba másolata megmarad)', () => {
  const regiNap = '2026-10-01';
  const st = hamis({ [K.F]: V2_K2(), [K.ADAT]: ADAT_EP({ napi: { [regiNap]: [1, 60, 0], [MA]: [2, 600, 0] } }), [K.HIBAS]: 'korábbi' });
  keszit(st).betolt();
  is(st.getItem(K.HIBAS), 'korábbi'); eq(irasokKulcsra(st, K.HIBAS), []); ok(!(regiNap in json(st, K.ADAT).napi));
  // régi nap + valódi hiba: másolódik
  const n2 = ADAT_EP({ napi: { [regiNap]: [1, 60, 0], [MA]: [2, 600, -3] } });
  const s2 = hamis({ [K.F]: V2_K2(), [K.ADAT]: n2 }); keszit(s2).betolt(); is(s2.getItem(K.HIBAS), n2);
});

Deno.test('E2-JAV-5 – az alkalmaz ütközési útja az adat atallva-ja szerint dönt, mint a betolt: csak-olvasható adat (atallva hamis) mellett a talált régi F első átállást kap', () => {
  const jovoAdat = JSON.stringify({ ...JSON.parse(ADAT_EP({ atallva: false })), v: 2 });
  const st = hamis({ [K.F]: V2_K2(), [K.ADAT]: jovoAdat }); const tar = keszit(st); tar.betolt();
  st.kivulrol(K.F, K2);
  const vart = keszit(hamis(Object.fromEntries(st.t))).betolt().atallas; is(vart, 'elso', 'a betolt ugyanebből az állapotból');
  const r = tar.alkalmaz(noveles);
  is(r.frissitve, true); is(r.atallas, vart); eq(json(st, K.F), MIG_K2); is(st.getItem(K.ADAT), jovoAdat);
});

Deno.test('E2-JAV-6 – játék közben sérült adatkulcs: ép v2 haladás mellett az alapérték atallva: igaz, így egy később talált régi mentés újra talált útra megy', () => {
  const st = hamis({ [K.F]: V2_K2(), [K.ADAT]: ADAT_EP() }); const tar = keszit(st); tar.betolt();
  st.kivulrol(K.ADAT, '{{{');
  tar.modositAdat(a => ({ ...a, sziv: MOST }));
  is(st.getItem(K.HIBAS), '{{{'); const a = json(st, K.ADAT); is(a.atallva, true); is(a.sziv, MOST);
  st.kivulrol(K.F, K2); is(keszit(st).betolt().atallas, 'ujraTalalt');
});

Deno.test('E2-JAV-8 – modositAdat / torolAdatok visszatérése a tényleges írás sikere: írási hibánál false', () => {
  const st = hamis({ [K.F]: V2_K2(), [K.ADAT]: ADAT_EP() }); const tar = keszit(st); tar.betolt();
  is(tar.modositAdat(a => napi(a, MA, 0, 1)), true);
  is(tar.modositAdat(a => a), true, 'változás nélkül is sikeres');
  st.dobIr.add(K.ADAT);
  is(tar.modositAdat(a => napi(a, MA, 0, 1)), false); is(tar.mentesiHiba(), true);
  is(tar.torolAdatok(), false, 'csak-memória módban sincs tényleges írás');
});
