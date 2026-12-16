// E8 – src/jatek.js bővítés: korlatBeallit, felold, torolAdatok, lezaroAllapot, egy időolvasás műveletenként; ujJatek (UJJ-06).
// Tesztesetek: IDO-11, -12, -13, -21, -27 (állapotszint), SZN-10 / SZN-13 (állapotszint), UJJ-06, E6-review: egy időolvasás.
// Szerződés: interfeszek.md „E8” / „src/jatek.js – bővítés” és „az E6 kódreview apró tételei”. Elvárt értékek kézzel.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { szerializal } from '../../src/mentes.js';
import { betoltAdat } from '../../src/adat.js';
import { keszitTarolo } from '../../src/tarolo.js';
import { K, MA, MOST, allasM, allasN, jatekH, vegigJatszik, szintLatott } from './_e6.js';

const D14 = '2026-12-14', D15 = '2026-12-15';
const MA_REGGEL = MOST;                                   // 2026-12-14 10:00 helyi
const HOLNAP = MOST + 24 * 3600 * 1000;                   // 2026-12-15 10:00 helyi (december: nincs óraátállítás)
const KORLAT_DB = (n, napi = {}, fel = {}) => ({ korlat: { mod: 'db', ertek: n, nap: '2026-12-01' }, napi, ...fel });
const KORLAT_PERC = (n, napi = {}, fel = {}) => ({ korlat: { mod: 'perc', ertek: n, nap: '2026-12-01' }, napi, ...fel });
const KI = { korlat: { mod: 'ki', ertek: 0, nap: null } };
const NULLA4 = () => [0, 1, 2, 3].map(() => [0, 0, 0, 0, 0, 0, 0]);

/** Az óra minden olvasásra 1 ms-ot lép (az álóra `ora.t` tulajdonsága getter lesz). */
function leptetoOra(h, t0) {
  let c = t0;
  Object.defineProperty(h.ora, 't', { configurable: true, get() { return c++; }, set(v) { c = v; } });
}

// ---------- korlatBeallit ----------

Deno.test('E8-jatek: a korlatBeallit({ mod, ertek }) igazat ad, a korlát a mai nappal beállítva, egyetlen adatkulcs-írás', async () => {
  const h = await jatekH();
  is(h.j.korlatBeallit({ mod: 'db', ertek: 3 }), true);
  eq(h.adat().korlat, { mod: 'db', ertek: 3, nap: D14 });
  eq(h.irasok(), [K.ADAT]);
  h.st.naplo.length = 0;
  is(h.j.korlatBeallit({ mod: 'perc', ertek: 45 }), true);
  eq(h.adat().korlat, { mod: 'perc', ertek: 45, nap: D14 });
  is(h.j.korlatBeallit({ mod: 'ki', ertek: 0 }), true);
  is(h.adat().korlat.mod, 'ki');
});

Deno.test('IDO-02: érvénytelen értékek nem állítanak be korlátot (db: 0, 11; perc: 5, 12, 125; nem egész)', async () => {
  const h = await jatekH();
  for (const k of [{ mod: 'db', ertek: 0 }, { mod: 'db', ertek: 11 }, { mod: 'db', ertek: 2.5 }, { mod: 'perc', ertek: 5 }, { mod: 'perc', ertek: 12 }, { mod: 'perc', ertek: 125 }, { mod: 'idő', ertek: 3 }]) {
    h.j.korlatBeallit(k);
    eq(h.adat().korlat, { mod: 'ki', ertek: 0, nap: null }, JSON.stringify(k));
  }
  for (const k of [{ mod: 'db', ertek: 1 }, { mod: 'db', ertek: 10 }, { mod: 'perc', ertek: 10 }, { mod: 'perc', ertek: 120 }]) {
    is(h.j.korlatBeallit(k), true, JSON.stringify(k));
    eq(h.adat().korlat, { ...k, nap: D14 });
  }
});

// ---------- IDO-11: napközbeni beállítás ----------

Deno.test('IDO-11 (db, küldetésen kívül): ma 4 befejezett, a szülő 3-at állít – nincs lezáró képernyő (sem lezaroAllapot, sem utem), a következő elfogadási kísérletnél van', async () => {
  const h = await jatekH({ adat: { ...KI, napi: { [MA]: [4, 0, 0] } } });
  is(h.j.korlatBeallit({ mod: 'db', ertek: 3 }), true);
  is(h.j.lezaroAllapot(), false, 'beállítás után nincs azonnali lezáró');
  is(h.j.utem().lezaro, false, 'az ütem sem lezár');
  const r = h.j.elfogad('TT-101');
  is(r.hiba, 'korlat');
  is(r.lezaro, true, 'az elfogadási kísérletnél van lezáró képernyő');
  is(h.allas().munka, null);
});

Deno.test('IDO-11 (db, futó küldetés): a beállításkor futó küldetés befejezhető, a vége után sem jelenik meg azonnal lezáró; a következő elfogadási kísérletnél igen', async () => {
  const h = await jatekH({ allas: allasM('TT-101'), adat: { ...KI, napi: { [MA]: [4, 0, 0] } } });
  is(h.j.korlatBeallit({ mod: 'db', ertek: 3 }), true);
  const lepesek = vegigJatszik(h.j);
  ok(lepesek.every(x => x.lezaro === false), 'a küldetés vége után sem lezáró');
  eq(h.adat().napi[MA], [5, 0, 0]);
  is(h.j.lezaroAllapot(), false);
  const r = h.j.elfogad('TT-102');
  is(r.hiba, 'korlat');
  is(r.lezaro, true);
});

Deno.test('IDO-11 (perc): 25 perc után 10 perc beállítva – nincs azonnali lezáró képernyő, a következő elfogadási kísérletnél van', async () => {
  const h = await jatekH({ adat: { ...KI, napi: { [MA]: [0, 25 * 60, 0] } } });
  is(h.j.korlatBeallit({ mod: 'perc', ertek: 10 }), true);
  is(h.j.lezaroAllapot(), false);
  is(h.j.utem().lezaro, false);
  const r = h.j.elfogad('TT-101');
  is(r.hiba, 'korlat');
  is(r.lezaro, true);
});

// ---------- lezaroAllapot ----------

Deno.test('E8-jatek: lezaroAllapot – perc-mód, a korlát régen beállítva, elérve, nincs munka → igaz; nem elérve / ki → hamis', async () => {
  is((await jatekH({ adat: KORLAT_PERC(10, { [MA]: [0, 600, 0] }) })).j.lezaroAllapot(), true);
  is((await jatekH({ adat: KORLAT_PERC(10, { [MA]: [0, 599, 0] }) })).j.lezaroAllapot(), false);
  is((await jatekH({ adat: { ...KI, napi: { [MA]: [9, 9000, 0] } } })).j.lezaroAllapot(), false);
  is((await jatekH()).j.lezaroAllapot(), false);
});

Deno.test('IDO-08 (b) / E8-jatek: lezaroAllapot – futó küldetés alatt hamis (a korlát nem szakítja meg); a küldetés után igaz', async () => {
  const h = await jatekH({ allas: allasM('TT-101'), adat: KORLAT_PERC(10, { [MA]: [0, 600, 0] }) });
  is(h.j.lezaroAllapot(), false, 'van munka');
  vegigJatszik(h.j);
  is(h.j.lezaroAllapot(), true);
});

Deno.test('E8-jatek: lezaroAllapot – küldetésszám-módban az irányítópulton nem zár magától (csak a küldetés vége / az elfogadási kísérlet)', async () => {
  const h = await jatekH({ adat: KORLAT_DB(3, { [MA]: [3, 0, 0] }) });
  is(h.j.lezaroAllapot(), false);
});

Deno.test('E8-jatek: lezaroAllapot nem ír a tárolóba', async () => {
  const h = await jatekH({ adat: KORLAT_PERC(10, { [MA]: [0, 600, 0] }) });
  h.j.lezaroAllapot();
  is(h.st.irasok().length, 0);
});

// ---------- IDO-12 / IDO-27: feloldás ----------

Deno.test('IDO-12 (a): a feloldás ismételhető – korlát 3, a 3. után +1 → a 4. elfogadható (utolsó) → befejezve → +1 → az 5.; a napi szám 5', async () => {
  const h = await jatekH({ adat: KORLAT_DB(3, { [MA]: [3, 0, 0] }) });
  is(h.j.elfogad('TT-101').hiba, 'korlat');
  is(h.j.felold({ db: 1 }), true);
  const e1 = h.j.elfogad('TT-101');
  ok(!e1.hiba, e1.hiba);
  is(e1.utolso, true, '„Ez a mai utolsó küldetés.”');
  vegigJatszik(h.j);
  eq(h.adat().napi[MA], [4, 0, 0]);
  is(h.j.elfogad('TT-102').hiba, 'korlat', 'a feloldott küldetés után újra tiltva');
  is(h.j.felold({ db: 1 }), true, 'második feloldás');
  const e2 = h.j.elfogad('TT-102');
  ok(!e2.hiba, e2.hiba);
  is(e2.utolso, true);
  vegigJatszik(h.j);
  eq(h.adat().napi[MA], [5, 0, 0]);
  is(h.j.elfogad('TT-103').hiba, 'korlat');
});

Deno.test('IDO-12 (b): korlát 3, ma 2 befejezett, a 3. („utolsó”) Feladommal zárta – +1: pontosan még egy elfogadás jár, utolsó jelzéssel; a következő tiltva', async () => {
  const h = await jatekH({ adat: KORLAT_DB(3, { [MA]: [2, 0, 0] }) });
  is(h.j.elfogad('TT-101').utolso, true);
  is(h.j.feladom().lezaro, true);
  eq(h.adat().napi[MA], [2, 0, 1]);
  is(h.j.elfogad('TT-101').hiba, 'korlat');
  is(h.j.felold({ db: 1 }), true);
  const e = h.j.elfogad('TT-101');
  ok(!e.hiba, e.hiba);
  is(e.utolso, true, 'újra elhangzik az „utolsó küldetés”');
  is(h.j.feladom().lezaro, true);
  eq(h.adat().napi[MA], [2, 0, 2]);
  is(h.j.elfogad('TT-101').hiba, 'korlat', 'a következő utáni elfogadás tiltva');
});

Deno.test('IDO-12 (perc): korlát 10 perc, 12 perc után +15 → 25 percig elfogadható; még +15 → 40 percig', async () => {
  const h = await jatekH({ adat: KORLAT_PERC(10, { [MA]: [0, 12 * 60, 0] }) });
  is(h.j.elfogad('TT-101').hiba, 'korlat');
  is(h.j.felold({ perc: 15 }), true);
  ok(!h.j.elfogad('TT-101').hiba, 'a 12 perc < 25 perc');
  const g = await jatekH({ adat: KORLAT_PERC(10, { [MA]: [0, 25 * 60, 0] }) });
  is(g.j.felold({ perc: 15 }), true);
  is(g.j.elfogad('TT-101').hiba, 'korlat', '25 perc elérve: a 10 + 15 perc korlát');
  is(g.j.felold({ perc: 15 }), true);
  ok(!g.j.elfogad('TT-101').hiba, '25 perc < 40 perc');
  eq(g.adat().felold, { nap: D14, db: 0, perc: 30 });
});

Deno.test('IDO-27: egy felold({ db }) hívás pontosan +1 küldetés (nem +2) és egyetlen adatkulcs-írás; a perc: pontosan +15', async () => {
  const h = await jatekH({ adat: KORLAT_DB(3, { [MA]: [3, 0, 0] }) });
  h.st.naplo.length = 0;
  is(h.j.felold({ db: 1 }), true);
  eq(h.irasok(), [K.ADAT]);
  eq(h.adat().felold, { nap: D14, db: 1, perc: 0 });
  ok(!h.j.elfogad('TT-101').hiba);
  vegigJatszik(h.j);
  is(h.j.elfogad('TT-102').hiba, 'korlat', 'csak egy plusz küldetés jött');
  const p = await jatekH({ adat: KORLAT_PERC(10, { [MA]: [0, 10 * 60, 0] }) });
  p.j.felold({ perc: 15 });
  eq(p.adat().felold, { nap: D14, db: 0, perc: 15 });
});

// ---------- IDO-13: csak aznapra ----------

Deno.test('IDO-13: a feloldás csak aznapra – másnap a korlát újra 3 (feloldás nélkül), a napi szám 0: a 3. elfogadás „utolsó”, a következő tiltott', async () => {
  const h = await jatekH({ t: HOLNAP, adat: KORLAT_DB(3, { [D15]: [2, 0, 0] }, { felold: { nap: D14, db: 1, perc: 0 } }) });
  const e = h.j.elfogad('TT-101');
  ok(!e.hiba, e.hiba);
  is(e.utolso, true, 'a tegnapi +1 nem számít: a 3. küldetés az utolsó');
  const g = await jatekH({ t: HOLNAP, adat: KORLAT_DB(3, { [D15]: [3, 0, 0] }, { felold: { nap: D14, db: 1, perc: 0 } }) });
  is(g.j.elfogad('TT-101').hiba, 'korlat', 'a tegnapi feloldás másnap nem él');
});

Deno.test('IDO-13: élő út – a feloldás napja eltárolva; másnap egy új feloldás nulláról számol (db 1, nem 2)', async () => {
  const h = await jatekH({ adat: KORLAT_DB(3, { [MA]: [3, 0, 0] }) });
  is(h.j.felold({ db: 1 }), true);
  eq(h.adat().felold, { nap: D14, db: 1, perc: 0 });
  h.ora.t = HOLNAP;
  is(h.j.felold({ db: 1 }), true);
  eq(h.adat().felold, { nap: D15, db: 1, perc: 0 });
});

// ---------- IDO-21 ----------

Deno.test('IDO-21: kikapcsolás lezárás után – a szülő „ki”-re állítja, a következő elfogadás engedett', async () => {
  const h = await jatekH({ adat: KORLAT_DB(3, { [MA]: [3, 0, 0] }) });
  is(h.j.elfogad('TT-101').hiba, 'korlat');
  is(h.j.korlatBeallit({ mod: 'ki', ertek: 0 }), true);
  const r = h.j.elfogad('TT-101');
  ok(!r.hiba, r.hiba);
  is(r.utolso, false);
  is(r.lezaro, false);
});

// ---------- SZN-10 / SZN-13: adatok törlése ----------

const SZN10_ADAT = () => ({
  stat: { kulcsminta: [[3, 2, 1, 0, 4, 120, 1], [2, 1, 1, 0, 1, 60, 0], ...NULLA4().slice(2)] },
  modell: { kulcsminta: { e: 1, ablak: 'TTNT' } },
  napi: { '2026-12-12': [3, 1800, 0], '2026-12-13': [3, 2400, 0], [MA]: [2, 600, 0] },
  korlat: { mod: 'db', ertek: 3, nap: '2026-12-12' },
  felold: { nap: MA, db: 1, perc: 0 },
  zar: { nap: MA, utolso: false, korlat: { mod: 'db', ertek: 3 } },
});
const SZN10_ALLAS = () => allasN({ penz: 78000, hirnev: 175, eszkozok: ['jelzavaro', 'fenykepes-tabla'], keszek: ['TT-101', 'TT-102'], latott: szintLatott(5),
  jelvenyek: { 'kulcsminta-bronz': '2026-12-01', 'teljesitve-1': 'korabban' }, szamlalok: { kulcsminta: 5, szampar: 2 } });
async function szn10() {
  const h = await jatekH({ allas: SZN10_ALLAS(), adat: SZN10_ADAT() });
  h.st.kivulrol(K.B, '{"zene":false,"felolvasas":true}');
  h.st.kivulrol(K.M, 'a-regi-nyers-mentesés-bájtra');
  h.st.kivulrol('minisziget-v1', '{"nev":"Zétény"}');
  h.st.naplo.length = 0;
  return h;
}

Deno.test('SZN-10 (állapotszint): az adatok törlése – törlődik a statisztika és a modell; megmarad a haladás (bájtra), a jelvények, B, M, idegen kulcs, a korlát, a mai számláló, a feloldás', async () => {
  const h = await szn10();
  const elotte = Object.fromEntries(h.st.t);
  is(h.j.torolAdatok(), true);
  const a = h.adat();
  eq(a.stat, {}, 'statisztika (Fejlődésem is)');
  eq(a.modell, {}, 'modell: minden eltolás 0');
  eq(a.napi, { [MA]: [2, 600, 0] }, 'csak a mai számláló marad');
  eq(a.korlat, { mod: 'db', ertek: 3, nap: '2026-12-12' });
  eq(a.felold, { nap: MA, db: 1, perc: 0 });
  eq(a.zar, { nap: MA, utolso: false, korlat: { mod: 'db', ertek: 3 } });
  for (const k of [K.F, K.B, K.M, 'minisziget-v1']) is(h.st.getItem(k), elotte[k], `${k} bájtra változatlan`);
  const f = h.allas();
  is(f.penz, 78000);
  is(f.hirnev, 175);
  eq(Object.keys(f.jelvenyek).sort(), ['kulcsminta-bronz', 'teljesitve-1']);
  eq(f.szamlalok, { kulcsminta: 5, szampar: 2 });
});

Deno.test('SZN-13: az Adatok törlése egyetlen adatkulcs-írás – a hamis() naplójában pontosan egy írás, az is az adatkulcsra; a haladás nem íródik', async () => {
  const h = await szn10();
  h.j.torolAdatok();
  eq(h.irasok(), [K.ADAT]);
  eq(h.st.naplo.filter(x => x.m === 'remove' || x.m === 'clear'), []);
});

Deno.test('SZN-13 (hibainjektálás): ha az adatkulcs írása hibát dob, a törlés hamis, nem dob kivételt, és semmi nem változik (nincs fél-törlés)', async () => {
  const h = await szn10();
  const elotte = Object.fromEntries(h.st.t);
  h.st.dobIr.add(K.ADAT);
  let r;
  try { r = h.j.torolAdatok(); } catch (e) { throw new Error(`a torolAdatok kivételt dobott: ${e.message}`); }
  is(r, false);
  eq(Object.fromEntries(h.st.t), elotte, 'a tároló tartalma változatlan');
});

Deno.test('SZN-13: a törlés a kezdőállapotra is jó – üres adat, többször hívva sem dob', async () => {
  const h = await jatekH();
  ok([h.j.torolAdatok(), h.j.torolAdatok()].every(x => typeof x === 'boolean'));
  eq(h.adat().stat, {});
});

// ---------- UJJ-06 ----------

Deno.test('UJJ-06 (állapotszint): az Új játék írásai közt megszakítva (0…8 írás után) vagy a teljesen régi, vagy a teljesen új haladás; az adat (statisztika), B és M változatlan; újraindítás hibátlan', async () => {
  for (let limit = 0; limit <= 8; limit++) {
    const h = await jatekH({ allas: SZN10_ALLAS(), adat: SZN10_ADAT() });
    h.st.kivulrol(K.B, '{"zene":false}');
    h.st.kivulrol(K.M, 'regi-nyers');
    const F0 = h.st.getItem(K.F), stat0 = JSON.stringify(h.adat().stat), B0 = h.st.getItem(K.B), M0 = h.st.getItem(K.M);
    h.st.limit = h.st.iras + limit;
    try { h.j.ujJatek(4321); } catch { /* az összeomlás-injektálás: a hívó a tárolót eldobja */ }
    h.st.limit = Infinity;
    const F1 = h.st.getItem(K.F);
    if (F1 !== F0) {
      const p = JSON.parse(F1);
      is(p.penz, 3000, `limit ${limit}: új haladás pénze`);
      is(p.hirnev, 0, `limit ${limit}: új hírnév`);
      eq(p.jelvenyek, {}, `limit ${limit}: az új haladásban nincs jelvény`);
      eq(p.keszek, [], `limit ${limit}: az új haladásban nincs kész küldetés`);
    }
    is(JSON.stringify(h.adat().stat), stat0, `limit ${limit}: a statisztika megmaradt`);
    is(h.st.getItem(K.B), B0, `limit ${limit}: B`);
    is(h.st.getItem(K.M), M0, `limit ${limit}: M`);
    const ujra = keszitTarolo(h.st, { ujMag: 5, most: h.most });
    ujra.betolt();
    ok(ujra.allas() && typeof ujra.allas().penz === 'number', `limit ${limit}: újraindítás`);
  }
});

// ---------- E6-review: műveletenként egyetlen időolvasás ----------

Deno.test('E6-review (egy időolvasás): éjfél előtti 1 ms-nál a siker átmenete és az adatírása ugyanazt az időt kapja – a jelvény dátuma és a napi nap egyezik (2026-12-14)', async () => {
  const h = await jatekH({ allas: allasM('TT-102', { kesz: 2 }) });
  const n = h.j.pontNyit(2, { kezzel: true });
  ok(!n.hiba, n.hiba);
  leptetoOra(h, new Date(2026, 11, 14, 23, 59, 59, 999).getTime());
  const p = h.j.probalkozas({ pontIndex: n.futas.pontIndex, nyitas: n.futas.nyitas, proba: n.futas.proba, siker: true });
  ok(!p.hiba, p.hiba);
  is(h.allas().munka, null, 'a küldetés véget ért');
  is(h.allas().jelvenyek['teljesitve-1'], D14, 'a jelvény dátuma az átmenet ideje');
  const napi = h.adat().napi;
  eq(napi[D14], [1, 0, 0], 'a napi számláló ugyanarra a napra került');
  is(napi[D15], undefined, 'a következő napra nem íródott semmi');
});

Deno.test('E6-review (egy időolvasás): az elfogad ugyanazt az időt használja az ellenőrzésre és az átmenet utáni írásra – a zar.nap és az utolsó jelzés a 14-éhez tartozik', async () => {
  const h = await jatekH({ adat: KORLAT_DB(3, { [D14]: [2, 0, 0] }) });
  leptetoOra(h, new Date(2026, 11, 14, 23, 59, 59, 999).getTime());
  const r = h.j.elfogad('TT-101');
  ok(!r.hiba, r.hiba);
  is(r.utolso, true, 'a 14-ei számláló szerint a 3. küldetés az utolsó');
  is(h.adat().zar.nap, D14);
  is(h.adat().zar.utolso, true);
});

Deno.test('E6-review (egy időolvasás): a pontNyit és a feladom is egy időolvasással dolgozik – a feladom napja és a lezárás napja egyezik', async () => {
  const h = await jatekH({ allas: allasM('TT-101'), adat: KORLAT_DB(3, { [D14]: [2, 0, 0] }, { zar: { nap: D14, utolso: true, korlat: { mod: 'db', ertek: 3 } } }) });
  leptetoOra(h, new Date(2026, 11, 14, 23, 59, 59, 999).getTime());
  const f = h.j.feladom();
  ok(!f.hiba, f.hiba);
  eq(h.adat().napi[D14], [2, 0, 1], 'a Feladommal zárt a 14-éhez számít (nem az éjfél utáni 15-éhez)');
  is(h.adat().napi[D15], undefined);
});
