// E6 – state.js integráció, 2. rész: jelvény a kézi sikerben (`jelveny` esemény, a `fugg` küldetés közbeni jelvények-eleme), a lezárás
// (siker / menekult / feladom) ünneplési sora, a `nyugtaz(a, elem)` átmenet, KNY-03. Tesztesetek: UNN-02, 03, 04, 06, 07, TOR-02, 03, 05
// (állapotszint). Szerződés: interfeszek.md E6 / state.js. Elvárt értékek kézzel; az azonosítók sorrendjét ott rendezem, ahol a szerződés
// nem köti (a `jelvenyek` elem belső sorrendje).
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as S from '../../src/state.js';
import { szerializal, betolt } from '../../src/mentes.js';
import { motivacio } from './_motivacio.js';
import { MA, MOST, allasM, allasN, szintLatott, indit, esemenyek, rendez, fagy, mulberry32, reszben } from './_e6.js';
import { TICKETEK } from '../../src/data/tickets.js';
import { ESZKOZOK, RUHAK, AUTOK } from '../../src/data/shop.js';

const ujratolt = a => { const r = betolt(szerializal(a), { ujMag: 1 }); is(r.forras, 'ep', 'az állás ép v2-ként töltődjön újra'); return r.allas; };
const jelvenyIds = a => rendez(a.fugg.filter(x => x.t === 'jelvenyek').flatMap(x => x.ids));

// ---------- jelvény a kézi sikerben ----------

Deno.test('E6-jelveny: a kézi siker 5. kulcsminta-sikere bronzot ad – jelveny esemény, jelvenyek dátummal (a most napja), számláló, fugg: egyetlen jelvenyek elem', () => {
  const a = allasM('TT-101', {}, { szamlalok: { kulcsminta: 4 } });
  const r = indit(a, 0, { ms: 10000, t0: MOST });
  eq(esemenyek(r.esemenyek, 'jelveny'), [{ tipus: 'jelveny', ids: ['kulcsminta-bronz'] }]);
  eq(r.allas.jelvenyek, { 'kulcsminta-bronz': MA });
  is(r.allas.szamlalok.kulcsminta, 5);
  eq(r.allas.fugg, [{ t: 'jelvenyek', ids: ['kulcsminta-bronz'] }]);
});

Deno.test('E6-jelveny: a 4. siker még nem ad jelvényt (nincs jelveny esemény, a számláló 4)', () => {
  const r = indit(allasM('TT-101', {}, { szamlalok: { kulcsminta: 3 } }), 0, { ms: 10000 });
  is(r.allas.szamlalok.kulcsminta, 4);
  eq(r.allas.jelvenyek, {});
  eq(r.allas.fugg, []);
  ok(esemenyek(r.esemenyek, 'jelveny').every(e => e.ids.length > 0), 'üres jelveny esemény nem keletkezik');
});

Deno.test('E6-jelveny: arany – az első kézi siker legalább 2. fokozaton (eltolás +1 → Zár 2. fokozat) Arany jelvényt ad', () => {
  const r = indit(allasM('TT-101'), 0, { ms: 10000, opc: { eltolasok: { kulcsminta: 1 } } });
  eq(r.allas.fugg, [{ t: 'jelvenyek', ids: ['kulcsminta-arany'] }]);
  eq(r.allas.jelvenyek, { 'kulcsminta-arany': MA });
});

Deno.test('UNN-06 (állapot): a feladvány közbeni jelvény a fugg-ben van, de a küldetés közben nem játszható le; két jelvény egy elembe fűződik, a küldetés után lejátszható', async () => {
  const { lejatszhato } = await motivacio('lejatszhato');
  const a = allasM('TT-101', {}, { szamlalok: { kulcsminta: 4, szampar: 4 }, keszek: ['TT-101'], hirnev: 10 });
  const r0 = indit(a, 0, { ms: 10000 });
  const r1 = indit(r0.allas, 1, { ms: 10000 });
  eq(r1.allas.fugg, [{ t: 'jelvenyek', ids: ['kulcsminta-bronz', 'szampar-bronz'] }]);
  is(lejatszhato(r1.allas.fugg[0], { munkaNyitva: !!r1.allas.munka, feladvanyNyitva: false }), false, 'küldetés közben nem');
  is(lejatszhato(r1.allas.fugg[0], { munkaNyitva: false, feladvanyNyitva: false }), true, 'küldetésen kívül igen');
});

Deno.test('E6-jelveny: ha a sor utolsó eleme nem jelvenyek, új elem kerül a végére; ha jelvenyek, ismétlés nélkül fűződik bele', () => {
  const a = allasM('TT-101', {}, { szamlalok: { kulcsminta: 4 }, fugg: [{ t: 'jelenet', id: 'szint-2' }] });
  const r = indit(a, 0, { ms: 10000 });
  eq(r.allas.fugg, [{ t: 'jelenet', id: 'szint-2' }, { t: 'jelvenyek', ids: ['kulcsminta-bronz'] }]);
  const b = allasM('TT-101', {}, { szamlalok: { kulcsminta: 4 }, fugg: [{ t: 'jelvenyek', ids: ['kulcsminta-bronz', 'szampar-bronz'] }] });
  eq(indit(b, 0, { ms: 10000 }).allas.fugg, [{ t: 'jelvenyek', ids: ['kulcsminta-bronz', 'szampar-bronz'] }], 'nincs dupla azonosító');
});

Deno.test('E6-jelveny: zöld hullám – a lámpás menekülés kézi sikere a zoldhullam számlálót növeli; az 5. bronzot ad, a küldetés jelvényeivel egy elembe', () => {
  const a = allasM('TT-301', { kesz: 4 }, { hirnev: 60, eszkozok: ['forgalomiranyito'], szamlalok: { zoldhullam: 4 } });
  const r = indit(a, 4, { ms: 9000 });
  is(r.allas.munka, null);
  is(r.allas.szamlalok.zoldhullam, 5);
  ok(esemenyek(r.esemenyek, 'jelveny').some(e => e.ids.includes('zoldhullam-bronz')), 'jelveny esemény a zoldhullam-bronzzal');
  eq(rendez(Object.keys(r.allas.jelvenyek)), rendez(['zoldhullam-bronz', 'teljesitve-3', 'eszrevetlen-3']));
  is(r.allas.fugg.length, 1);
  is(r.allas.fugg[0].t, 'jelvenyek');
  eq(jelvenyIds(r.allas), rendez(['zoldhullam-bronz', 'teljesitve-3', 'eszrevetlen-3']));
  const siker = esemenyek(r.esemenyek, 'siker')[0];
  reszben(siker, { ticket: 'TT-301', fok: 3, riasztasUtan: false });
});

// ---------- lezárás: ünneplési sor ----------

function unn02() {
  const a0 = allasN({ hirnev: 10, keszek: ['TT-101'], szamlalok: { kulcsminta: 4, szampar: 4 } });
  const e = S.elfogad(a0, 'TT-102');
  ok(!e.hiba, e.hiba);
  const r0 = indit(e.allas, 0, { ms: 10000 });
  const r1 = indit(r0.allas, 1, { ms: 10000 });
  const r2 = indit(r1.allas, 2, { ms: 1000 });
  return { r0, r1, r2 };
}

Deno.test('UNN-02: a lezáró siker sorrendje – szintlépés → történetjelenet → egy összevont jelvény-elem (a 2 bronz + Teljesítve + Észrevétlen); a latott nem változik', () => {
  const { r2 } = unn02();
  const a = r2.allas;
  is(a.munka, null);
  is(a.hirnev, 20);
  is(a.penz, 5000);
  eq(a.fugg.slice(0, 2), [{ t: 'szint', n: 2 }, { t: 'jelenet', id: 'szint-2' }]);
  is(a.fugg.length, 3);
  is(a.fugg[2].t, 'jelvenyek');
  eq(rendez(a.fugg[2].ids), rendez(['kulcsminta-bronz', 'szampar-bronz', 'teljesitve-1', 'eszrevetlen-1']));
  eq(a.latott, ['szint-1']);
  reszben(esemenyek(r2.esemenyek, 'siker')[0], { ticket: 'TT-102', fok: 1, riasztasUtan: false });
  eq(esemenyek(r2.esemenyek, 'szintlepes'), [{ tipus: 'szintlepes', szint: 2 }]);
});

Deno.test('UNN-03 / UNN-04 (állapotszint): újratöltés = szerializál + betölt; a nem nyugtázott elem a fugg-ben marad, a jelenet nyugtázásra a latott-ba kerül, a jutalom egyszer, dupla nyugtázás egy lépés', () => {
  let a = unn02().r2.allas;
  const elemek = structuredClone(a.fugg);
  is(elemek.length, 3, 'a lezárás után 3 függő elem: szint, jelenet, jelvények');
  const penz = a.penz, hirnev = a.hirnev;
  eq(ujratolt(a), a, 'a lezárás utáni állás oda-vissza ép');
  const latottVart = [['szint-1'], ['szint-1', 'szint-2'], ['szint-1', 'szint-2']];
  elemek.forEach((elem, k) => {
    a = ujratolt(a);                                                    // (a)/(b)/(c): újratöltés a k. elem alatt, nyugtázás nélkül
    eq(a.fugg, elemek.slice(k), `${k}. újratöltés után a nem nyugtázott rész megvan`);
    const r = S.nyugtaz(a, a.fugg[0]);
    ok(!r.hiba, r.hiba);
    eq(r.allas.fugg, elemek.slice(k + 1));
    eq(r.allas.latott, latottVart[k], `${k}. nyugtázás után a látott jelenetek`);
    const dupla = S.nyugtaz(r.allas, elem);                              // UNN-04: ugyanaz az elem még egyszer
    is(dupla.hiba, 'elavult');
    is(dupla.allas, r.allas, 'az állás változatlan (ugyanaz az objektum)');
    a = r.allas;
    is(a.penz, penz); is(a.hirnev, hirnev);
  });
  eq(a.fugg, []);
  eq(ujratolt(a).fugg, [], '(d) minden nyugtázás után az újratöltés semmit nem hoz vissza');
});

Deno.test('UNN-05 (állapotszint): a másik fül ugyanazt az elemet már nyugtázta – a másik állás nyugtázása elavult, az állás nem változik', () => {
  const a = unn02().r2.allas;
  const elso = S.nyugtaz(a, a.fugg[0]).allas;
  const masik = S.nyugtaz(elso, a.fugg[0]);
  is(masik.hiba, 'elavult');
  eq(masik.allas.fugg, a.fugg.slice(1));
});

Deno.test('E6-nyugtaz: elavult elem – üres fugg, más elem a fej helyett, nem a fej; jelenet már a latott-ban nem kerül kétszer; szint és jelvények nem kerülnek a latott-ba; a bemenet nem módosul', () => {
  const ures = fagy(allasN());
  is(S.nyugtaz(ures, { t: 'jelenet', id: 'szint-2' }).hiba, 'elavult');
  const a = fagy(allasN({ fugg: [{ t: 'szint', n: 2 }, { t: 'jelenet', id: 'szint-2' }], latott: ['szint-1', 'szint-2'] }));
  const nemFej = S.nyugtaz(a, { t: 'jelenet', id: 'szint-2' });
  is(nemFej.hiba, 'elavult');
  is(nemFej.allas, a);
  const masikSzint = S.nyugtaz(a, { t: 'szint', n: 3 });
  is(masikSzint.hiba, 'elavult');
  const szint = S.nyugtaz(a, { t: 'szint', n: 2 });
  ok(!szint.hiba, szint.hiba);
  eq(szint.allas.fugg, [{ t: 'jelenet', id: 'szint-2' }]);
  eq(szint.allas.latott, ['szint-1', 'szint-2'], 'a szint elem nem kerül a latott-ba');
  const jelenet = S.nyugtaz(szint.allas, { t: 'jelenet', id: 'szint-2' });
  ok(!jelenet.hiba, jelenet.hiba);
  eq(jelenet.allas.latott, ['szint-1', 'szint-2'], 'már látott jelenet nem kerül be újra');
  const jv = fagy(allasN({ fugg: [{ t: 'jelvenyek', ids: ['teljesitve-1'] }] }));
  const r = S.nyugtaz(jv, { t: 'jelvenyek', ids: ['teljesitve-1'] });
  eq(r.allas.fugg, []);
  eq(r.allas.latott, ['szint-1']);
});

Deno.test('UNN-07: riasztásos siker is szintlép (5. szint, 245 hírnév, TT-503 friss, riasztás a felvételeknél) – +30 000 Ft, +25 hírnév → 270; Észrevétlen nem jár', () => {
  const a = allasM('TT-503', { kesz: 4 }, { hirnev: 245, penz: 1000, eszkozok: ['hackerlaptop'], keszek: ['TT-501', 'TT-502'], latott: szintLatott(5) });
  const r1 = indit(a, 4, { hibak: 4, siker: false });
  is(S.riasztas(r1.allas), true);
  const r2 = indit(r1.allas, 5, { ms: 1000 });
  const b = r2.allas;
  is(b.munka, null);
  is(b.penz, 31000);
  is(b.hirnev, 270);
  reszben(esemenyek(r2.esemenyek, 'siker')[0], { ticket: 'TT-503', fok: 5, riasztasUtan: true, jutalom: { penz: 30000, hirnev: 25 } });
  eq(esemenyek(r2.esemenyek, 'szintlepes'), [{ tipus: 'szintlepes', szint: 6 }]);
  eq(b.fugg, [{ t: 'szint', n: 6 }, { t: 'jelenet', id: 'szint-6' }, { t: 'jelvenyek', ids: ['teljesitve-5'] }]);
  eq(Object.keys(b.jelvenyek), ['teljesitve-5']);
});

Deno.test('TOR-03 (riasztás nélkül): az első sikeres 6. fokú küldetés – finale jelenet + Finálé jelvény (Teljesítve, Észrevétlen, zöld hullam arany is)', () => {
  const a = allasM('TT-601', { kesz: 5 }, { hirnev: 280, eszkozok: ['forgalomiranyito'], latott: szintLatott(6) });
  const r = indit(a, 5, { ms: 9000 });
  const b = r.allas;
  eq(b.fugg.slice(0, 1), [{ t: 'jelenet', id: 'finale' }]);
  is(b.fugg.length, 2);
  eq(jelvenyIds(b), rendez(['zoldhullam-arany', 'teljesitve-6', 'eszrevetlen-6', 'finale']));
  eq(esemenyek(r.esemenyek, 'szintlepes'), [], 'a 6. szint felett nincs szintlépés');
  is(esemenyek(r.esemenyek, 'siker')[0].fok, 6);
  is(b.jelvenyek.finale, MA);
});

Deno.test('TOR-03 (riasztással a zsákmány után): a széf kész, 4 hiba a felvételeknél → riasztás, menekülés – finale jelenet és Finálé jelvény is jár, Észrevétlen nem', () => {
  const a = allasM('TT-601', { kesz: 4 }, { hirnev: 280, penz: 0, eszkozok: ['hackerlaptop', 'forgalomiranyito'], latott: szintLatott(6) });
  const r1 = indit(a, 4, { hibak: 4, siker: false });
  is(S.riasztas(r1.allas), true);
  const r2 = indit(r1.allas, 5, { ms: 9000 });
  const b = r2.allas;
  reszben(esemenyek(r2.esemenyek, 'siker')[0], { riasztasUtan: true, fok: 6, jutalom: { penz: 100000, hirnev: 40 } });
  is(b.penz, 100000);
  eq(b.fugg.slice(0, 1), [{ t: 'jelenet', id: 'finale' }]);
  eq(jelvenyIds(b), rendez(['zoldhullam-arany', 'teljesitve-6', 'finale']));
  is(Object.hasOwn(b.jelvenyek, 'eszrevetlen-6'), false);
});

Deno.test('E6-menekult: zsákmány előtti riasztás után a lámpás zöld hullám kézi sikere – jelveny esemény a lezáró előtt, kimenet a menekult-on (modellbe hamis), számláló +1, nincs külön pontKesz', () => {
  const a = allasM('TT-301', { kesz: 3, gyanu: 100 }, { hirnev: 60, eszkozok: ['forgalomiranyito'], szamlalok: { zoldhullam: 4 } });
  const r = indit(a, 4, { ms: 9000 });
  const tipusok = r.esemenyek.map(e => e.tipus).filter(t => t !== 'inditva');
  eq(tipusok, ['jelveny', 'menekult']);
  const m = esemenyek(r.esemenyek, 'menekult')[0];
  eq(m.kimenet, { feladvany: 'zoldhullam', kezdoFokozat: 1, fokozat: 1, kimenet: 'tiszta', hibak: 0, konnyitesek: 0, ido_mp: 9, modellbe: false });
  eq(esemenyek(r.esemenyek, 'jelveny'), [{ tipus: 'jelveny', ids: ['zoldhullam-bronz'] }]);
  is(r.allas.szamlalok.zoldhullam, 5);
  is(esemenyek(r.esemenyek, 'pontKesz').length, 0);
  is(r.allas.munka, null);
  eq(r.allas.fugg, [{ t: 'jelvenyek', ids: ['zoldhullam-bronz'] }]);
});

Deno.test('E6-menekult: automata zöld hullám (profi eszköz) a menekult-on – automata mező, kimenet és jelvény nincs', () => {
  const a = allasM('TT-301', { kesz: 3, gyanu: 100 }, { hirnev: 60, eszkozok: ['zoldhullam-program'], szamlalok: { zoldhullam: 4 } });
  const r = indit(a, 4, { opc: { kezzel: false }, ms: 2000 });
  const m = esemenyek(r.esemenyek, 'menekult')[0];
  eq(m.automata, { feladvany: 'zoldhullam', fokozat: 1 });
  is('kimenet' in m, false);
  eq(esemenyek(r.esemenyek, 'jelveny'), []);
  is(r.allas.szamlalok.zoldhullam, 4);
});

Deno.test('E6-nyugtaz: a fordított kulcssorrendű, egyébként azonos elem is azonosnak számít (mind a 4 elemtípus)', () => {
  const ford = o => Object.fromEntries(Object.entries(o).reverse());
  const elemek = [{ t: 'atallas', jelvenyek: ['teljesitve-1'], finale: false }, { t: 'szint', n: 2 }, { t: 'jelenet', id: 'szint-2' }, { t: 'jelvenyek', ids: ['teljesitve-1'] }];
  for (const e of elemek) {
    const a = allasN({ fugg: [e, { t: 'szint', n: 6 }] });
    const r = S.nyugtaz(a, ford(e));
    ok(!r.hiba, `${e.t}: ${r.hiba}`);
    eq(r.allas.fugg, [{ t: 'szint', n: 6 }]);
  }
});

Deno.test('E6-lezaras: nincs dupla jelenet – a sorban már ott lévő szint-2 jelenet nem kerül be újra; a latott-ban lévő sem; a szint elem mindkét esetben jár', () => {
  const alap = { hirnev: 10, keszek: ['TT-101'] };
  const sorban = indit(allasM('TT-102', { kesz: 2 }, { ...alap, fugg: [{ t: 'jelenet', id: 'szint-2' }] }), 2).allas;
  eq(sorban.fugg.slice(0, 2), [{ t: 'jelenet', id: 'szint-2' }, { t: 'szint', n: 2 }]);
  is(sorban.fugg.filter(x => x.t === 'jelenet').length, 1);
  const latva = indit(allasM('TT-102', { kesz: 2 }, { ...alap, latott: ['szint-1', 'szint-2'] }), 2).allas;
  eq(latva.fugg.slice(0, 1), [{ t: 'szint', n: 2 }]);
  is(latva.fugg.some(x => x.t === 'jelenet'), false);
});

Deno.test('E6-lezaras: finale jelenet csak az első 6. fokú sikernél – a latott-ban lévő finale vagy a sorban lévő nem duplázódik; a már megvolt Finálé jelvény nem jár újra', () => {
  const kesz6 = { 'teljesitve-6': '2026-12-01', 'eszrevetlen-6': '2026-12-01', finale: '2026-12-01', 'zoldhullam-arany': '2026-12-01' };
  const m = { kesz: 5 }, af = { hirnev: 300, eszkozok: ['forgalomiranyito'] };
  const masodik = indit(allasM('TT-601', m, { ...af, latott: [...szintLatott(6), 'finale'], jelvenyek: kesz6, keszek: ['TT-601'] }), 5).allas;
  eq(masodik.fugg, [], 'se jelenet, se új jelvény');
  const sorban = indit(allasM('TT-601', m, { ...af, latott: szintLatott(6), fugg: [{ t: 'jelenet', id: 'finale' }] }), 5).allas;
  is(sorban.fugg.filter(x => x.t === 'jelenet' && x.id === 'finale').length, 1);
  ok(jelvenyIds(sorban).includes('finale'), 'a Finálé jelvény jár');
});

Deno.test('E6-lezaras: az ünneplési sor legfeljebb 10 elem – a legrégebbiek esnek ki (slice(-10)), a sor vége a jelenet és a jelvények', () => {
  const eredeti = Array.from({ length: 10 }, (_, i) => ({ t: 'szint', n: (i % 5) + 1 }));
  const r = indit(allasM('TT-102', { kesz: 2 }, { hirnev: 10, keszek: ['TT-101'], fugg: eredeti }), 2);
  const f = r.allas.fugg;
  is(f.length, 10);
  eq(f[0], eredeti[3]);
  eq(f.slice(-3, -1), [{ t: 'szint', n: 2 }, { t: 'jelenet', id: 'szint-2' }]);
  is(f.at(-1).t, 'jelvenyek');
});

Deno.test('E6-lezaras: Feladom – a küldetés közbeni jelvény a fugg-ben és a jelvenyek-ben megmarad, teljesítve jelvény nincs; a feladom(a) most nélkül is működik', () => {
  const a = allasM('TT-101', {}, { szamlalok: { kulcsminta: 4 } });
  const r = indit(a, 0, { ms: 10000 });
  const f = S.feladom(r.allas, { most: MOST + 20000 });
  ok(!f.hiba, f.hiba);
  eq(esemenyek(f.esemenyek, 'feladva'), [{ tipus: 'feladva', ticket: 'TT-101' }]);
  is(f.allas.munka, null);
  eq(f.allas.fugg, [{ t: 'jelvenyek', ids: ['kulcsminta-bronz'] }]);
  eq(Object.keys(f.allas.jelvenyek), ['kulcsminta-bronz']);
  ok(!S.feladom(r.allas).hiba, 'most nélkül is');
});

Deno.test('E6-lezaras: menekült (riasztás a zsákmány előtt, tárgy nélkül) – nincs Teljesítve jelvény, a küldetés közbeni jelvény megmarad, a fugg normalizált', () => {
  const a = allasM('TT-501', { kesz: 1, gyanu: 100 }, { hirnev: 170, fugg: [{ t: 'jelvenyek', ids: ['szampar-bronz'] }], jelvenyek: { 'szampar-bronz': MA } });
  const r = indit(a, 5, { ms: 1000 });
  eq(esemenyek(r.esemenyek, 'menekult').length, 1);
  is(r.allas.munka, null);
  eq(r.allas.fugg, [{ t: 'jelvenyek', ids: ['szampar-bronz'] }]);
  is(Object.hasOwn(r.allas.jelvenyek, 'teljesitve-5'), false);
});

Deno.test('E6-lezaras: a bemenő állás nem módosul (mélyen fagyasztott állás a teljes UNN-02 útvonalon)', () => {
  const a0 = fagy(allasN({ hirnev: 10, keszek: ['TT-101'], szamlalok: { kulcsminta: 4, szampar: 4 } }));
  let a = fagy(S.elfogad(a0, 'TT-102').allas);
  for (let i = 0; i < 3; i++) a = fagy(indit(a, i, { ms: 1000 }).allas);
  is(a.munka, null);
  const n = S.nyugtaz(a, a.fugg[0]);
  ok(!n.hiba, n.hiba);
});

// ---------- TOR-02, TOR-05 (állapot) ----------

Deno.test('TOR-02 (állapot): az új állás fuggja a szint-1 jelenet, a latott üres (a nyitójelenet nyugtázásra a latott-ba kerül)', () => {
  const a = S.ujAllas(5);
  eq(a.fugg, [{ t: 'jelenet', id: 'szint-1' }]);
  eq(a.latott, []);
  const r = S.nyugtaz(a, a.fugg[0]);
  eq(r.allas.fugg, []);
  eq(r.allas.latott, ['szint-1']);
});

// ---------- KNY-03 ----------

const TETELEK = [...ESZKOZOK, ...RUHAK, ...AUTOK].map(t => t.id);
const TICKET_IDK = TICKETEK.map(t => t.id);

Deno.test('KNY-03 (állapotszint): véletlen (rögzített magú) átmenetsorozaton a pénz csak vasarol-nál csökken, a jelvény/tétel/kész ticket sosem tűnik el; a sorozat jelvényt is szerez', () => {
  const rnd = mulberry32(20261214);
  const vel = n => Math.floor(rnd() * n);
  let a = allasN({ penz: 3000000, hirnev: 0 });
  let most = MOST;
  let szerzett = 0, nyugtazott = 0, vasarlas = 0;
  const ellenoriz = (elotte, r, nev) => {
    if (r.hiba || !r.allas) return;
    const utana = r.allas;
    if (utana.penz < elotte.penz) ok(r.esemenyek.some(e => e.tipus === 'vasarlas'), `${nev}: a pénz csökkent vásárlás nélkül (${elotte.penz} → ${utana.penz})`);
    if (r.esemenyek.some(e => e.tipus === 'vasarlas')) { ok(utana.penz < elotte.penz, `${nev}: vásárlás után nem csökkent a pénz`); vasarlas++; }
    for (const [k, v] of Object.entries(elotte.jelvenyek)) is(utana.jelvenyek[k], v, `${nev}: a ${k} jelvény eltűnt vagy megváltozott`);
    for (const lista of ['eszkozok', 'ruhak', 'autok', 'keszek']) for (const x of elotte[lista]) ok(utana[lista].includes(x), `${nev}: ${x} eltűnt a ${lista} listából`);
    for (const x of elotte.latott) ok(utana.latott.includes(x), `${nev}: a látott ${x} eltűnt`);
  };
  for (let lepes = 0; lepes < 1200; lepes++) {
    most += 3000;
    const elotte = a;
    const d = rnd();
    let r;
    if (!a.munka) {
      if (d < 0.2) r = S.vasarol(a, TETELEK[vel(TETELEK.length)]);
      else if (d < 0.3) r = S.felvesz(a, a.ruhak[vel(a.ruhak.length)]);
      else if (d < 0.4) r = S.valaszt(a, a.autok[vel(a.autok.length)]);
      else if (d < 0.55 && a.fugg.length) { r = S.nyugtaz(a, a.fugg[0]); if (!r.hiba) nyugtazott++; }
      else r = S.elfogad(a, TICKET_IDK[vel(TICKET_IDK.length)]);
      ellenoriz(elotte, r, `lépés ${lepes}`);
      if (r && !r.hiba && r.allas) a = r.allas;
      continue;
    }
    if (d < 0.04) { r = S.feladom(a, { most }); ellenoriz(elotte, r, `feladom ${lepes}`); if (!r.hiba) a = r.allas; continue; }
    const i = S.nyitottPont(a);
    const n = S.pontNyit(a, i, { kezzel: true, eltolasok: {}, most });
    if (n.hiba) continue;
    ellenoriz(elotte, n, `pontNyit ${lepes}`); a = n.allas;
    const p = S.probalkozas(a, { pontIndex: n.futas.pontIndex, nyitas: n.futas.nyitas, proba: n.futas.proba, siker: rnd() < 0.88, most: most + 5000 });
    ellenoriz(a, p, `probalkozas ${lepes}`);
    if (!p.hiba) { a = p.allas; szerzett += p.esemenyek.filter(e => e.tipus === 'jelveny').length; }
  }
  ok(vasarlas > 0, 'a sorozat vásárolt is');
  ok(szerzett > 0 && Object.keys(a.jelvenyek).length > 0, `a sorozat nem szerzett jelvényt (jelveny események: ${szerzett}) – az invariáns üres lenne`);
  ok(nyugtazott > 0 && a.latott.length > 0, 'a sorozat nyugtázott is');
});
