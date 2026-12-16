// E3 – mentés: betöltés mezőnkénti javítással, migráció, biztonsági másolat, két fül (terv 5. pont, K2, K11, K19).
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as S from '../../src/state.js';
import { betolt, szerializal, betoltBeallitas, KULCS, ELOZO_KULCS, BEALLITAS_KULCS } from '../../src/mentes.js';
import { keszitTarolo } from '../../src/tarolo.js';
import { TICKETEK } from '../../src/data/tickets.js';
import { HELYSZINEK } from '../../src/data/helyszinek.js';
import { allas, elfogad, teljesit, hibazik, vegigJatsz } from './_jatek.js';

const UJ = { ujMag: 777 };
const ISMERT_TICKET = new Set(TICKETEK.map(t => t.id));
const ISMERT_ESZK = new Set(['zarfeltoro', 'bekotokabel', 'drotvago', 'jelzavaro', 'fenykepes-tabla', 'hackerlaptop', 'sztetoszkop', 'forgalomiranyito',
  'elektronikus-zarnyito', 'kulcsmasolo', 'riasztohekker', 'muholdas-zavaro', 'videohurok', 'virusos-pendrive', 'szeffuro-robot', 'zoldhullam-program']);
const ISMERT_RUHA = new Set(['kapucnis', 'bohoc', 'postas', 'takarito']);
const ISMERT_AUTO = new Set(['kombi', 'kisauto', 'sportkocsi']);
const egeszNemNeg = x => Number.isSafeInteger(x) && x >= 0;

/** A SER-esetek közös elvárása: mindig érvényes állapot (független ellenőrző, nem a mentes.js-ből). */
function ervenyes(a) {
  ok(a && typeof a === 'object');
  is(a.v, 2); // E1: a haladás-kulcs v2 (spec Kész 3, D25)
  ok(egeszNemNeg(a.penz), `pénz ${a.penz}`);
  ok(egeszNemNeg(a.hirnev), `hírnév ${a.hirnev}`);
  ok(Number.isInteger(a.kovMag) && a.kovMag >= 0 && a.kovMag <= 0xffffffff);
  for (const [lista, ismert] of [[a.keszek, ISMERT_TICKET], [a.eszkozok, ISMERT_ESZK], [a.ruhak, ISMERT_RUHA], [a.autok, ISMERT_AUTO]]) {
    ok(Array.isArray(lista)); is(new Set(lista).size, lista.length);
    for (const x of lista) ok(ismert.has(x), `ismeretlen: ${x}`);
  }
  ok(a.ruhak.includes('kapucnis') && a.autok.includes('kombi'));
  ok(a.ruhak.includes(a.ruha)); ok(a.autok.includes(a.auto));
  if (a.munka !== null) {
    const t = TICKETEK.find(x => x.id === a.munka.ticket);
    ok(t, 'ismert ticket'); ok(t.fok <= S.szint(a.hirnev), 'fok ≤ szint');
    const n = HELYSZINEK[t.fok].pontok.length;
    ok(Number.isInteger(a.munka.kesz) && a.munka.kesz >= 0 && a.munka.kesz <= n - 1);
    ok(Number.isInteger(a.munka.gyanu) && a.munka.gyanu >= 0 && a.munka.gyanu <= 100);
    ok(Number.isInteger(a.munka.mag) && a.munka.mag >= 0 && a.munka.mag <= 0xffffffff);
    for (const k of ['pontHibak', 'konnyites', 'nyitas', 'ujragen', 'proba']) ok(egeszNemNeg(a.munka[k]) && a.munka[k] <= 1e6, k);
  }
  // a következő mentés érvényes, és ép mentésként töltődik vissza (nincs visszaállási hurok – SER-18 logikai fele)
  const r = betolt(szerializal(a), UJ);
  is(r.forras, 'ep'); eq(r.allas, a);
}

const ervenyesMentes = () => {
  let a = allas({ hirnev: 52, penz: 9000, eszkozok: ['drotvago', 'jelzavaro'], ruhak: ['kapucnis', 'bohoc'], ruha: 'bohoc', keszek: ['TT-101', 'TT-201'] });
  a = elfogad(a, 'TT-301'); a = teljesit(a).allas; a = hibazik(a, 1).allas;
  return a;
};
const modosit = (fv) => { const o = JSON.parse(szerializal(ervenyesMentes())); fv(o); return JSON.stringify(o); };

Deno.test('SER-17 / MEN-01 – oda-vissza: a játék saját mentései változatlanul töltődnek vissza (a pénzmenet minden lépése)', () => {
  let a = S.ujAllas(1);
  const lepesek = [a];
  for (const id of ['TT-101', 'TT-102', 'TT-201', 'TT-202']) { a = vegigJatsz(a, id).allas; lepesek.push(a); }
  a = S.vasarol(a, 'jelzavaro').allas; lepesek.push(a);
  a = elfogad(a, 'TT-301'); lepesek.push(a); a = teljesit(a).allas; lepesek.push(a); a = hibazik(a, 2).allas; lepesek.push(a);
  for (const x of lepesek) { const r = betolt(szerializal(x), UJ); is(r.forras, 'ep'); eq(r.allas, x); }
  ervenyes(ervenyesMentes());
});

Deno.test('SER-01 – menthetetlen nyers értékek: új állás, hiba nélkül; üres tároló: „nincs”', () => {
  is(betolt(null, UJ).forras, 'nincs');
  for (const nyers of ['{{{', '', 'null', 'undefined', '[]', '42', '"szöveg"', 'true']) {
    const r = betolt(nyers, UJ);
    is(r.forras, 'uj', nyers); is(r.allas.penz, 3000); is(r.allas.hirnev, 0); ervenyes(r.allas);
  }
});

Deno.test('SER-02/03/04 – hibás pénz: soha negatív, NaN, végtelen vagy tört; a többi mező megmarad (K2)', () => {
  for (const ertek of [-500, null, 'NaN', {}, '5000', 1e309, 1e15, 1234.5, true]) {
    const nyers = modosit(o => { o.penz = ertek; }).replace('"penz":null', ertek === 1e309 ? '"penz":1e309' : '"penz":null');
    const r = betolt(nyers, UJ);
    is(r.forras, 'javitott', String(ertek)); ervenyes(r.allas);
    ok(r.allas.penz <= 1e9);
    is(r.allas.hirnev, 52, 'az ép mező megmarad'); ok(r.javitottMezok.includes('penz'));
  }
});

Deno.test('SER-05 / SER-06 – hibás hírnév; a tárolt szint figyelmen kívül marad, a szint mindig a hírnévből', () => {
  for (const ertek of [-10, 'abc', null, 1.5]) { const r = betolt(modosit(o => { o.hirnev = ertek; o.munka = null; }), UJ); ervenyes(r.allas); is(r.allas.hirnev, 0); }
  const r = betolt(modosit(o => { o.hirnev = 0; o.szint = 6; o.munka = null; }), UJ);
  is(S.szint(r.allas.hirnev), 1); ok(!('szint' in r.allas));
  const r2 = betolt(modosit(o => { o.hirnev = 300; o.szint = 1; o.munka = null; }), UJ);
  is(S.szint(r2.allas.hirnev), 6);
});

Deno.test('SER-07 – ismeretlen ticket és rossz típusú elem a kész listában kimarad', () => {
  const r = betolt(modosit(o => { o.keszek = ['TT-999', 'TT-101', 'lopott', 42, null, 'TT-101']; }), UJ);
  eq(r.allas.keszek, ['TT-101']); ervenyes(r.allas);
});

Deno.test('SER-08 – folyamatban lévő munka: ismeretlen ticket, rossz forma, szint feletti fok → nincs munka', () => {
  for (const m of [{ ticket: 'TT-999' }, [{ ticket: 'TT-101' }, { ticket: 'TT-102' }], 'TT-101', 7]) {
    const r = betolt(modosit(o => { o.munka = m; }), UJ); is(r.allas.munka, null); ervenyes(r.allas);
  }
  const r = betolt(modosit(o => { o.hirnev = 0; o.munka.ticket = 'TT-601'; }), UJ);
  is(r.allas.munka, null);
});

Deno.test('SER-09 – ismeretlen eszköz kimarad; meg nem vett ruha és autó a kezdőre áll vissza', () => {
  const r = betolt(modosit(o => { o.eszkozok.push('ufo-ágyú'); o.ruha = 'takarito'; o.auto = 'sportkocsi'; }), UJ);
  ok(!r.allas.eszkozok.includes('ufo-ágyú')); is(r.allas.ruha, 'kapucnis'); is(r.allas.auto, 'kombi'); ervenyes(r.allas);
});

Deno.test('SER-10 – hibás gyanú, kész-index, mag és számlálók: tartományba javítva, menekülés nem nyílik jogosulatlanul', () => {
  for (const [mezo, ertek] of [['gyanu', -10], ['gyanu', 150], ['gyanu', 'x'], ['kesz', 9], ['kesz', -1], ['mag', 'abc'], ['mag', -5],
    ['pontHibak', -1], ['konnyites', 'x'], ['nyitas', 1e12], ['ujragen', 2.5], ['proba', -3]]) {
    const r = betolt(modosit(o => { o.munka[mezo] = ertek; }), UJ);
    ervenyes(r.allas); ok(r.allas.munka, `${mezo}: a munka megmarad`);
    if (mezo === 'gyanu') { is(r.allas.munka.gyanu, 0); is(S.riasztas(r.allas), false); }
    if (mezo === 'kesz') is(r.allas.munka.kesz, 0);
  }
  const r = betolt(modosit(o => { delete o.munka.mag; }), UJ); ervenyes(r.allas);
});

Deno.test('SER-11 – verzió zárt besorolása (D19): 2 ép; 3…100 jövőbeli; minden más régi (v1) mentés, mezőnkénti javítással és migrációval', () => {
  const r0 = betolt(modosit(o => { delete o.v; }), UJ); ervenyes(r0.allas); is(r0.allas.hirnev, 52); is(r0.forras, 'regi');
  const r1 = betolt(modosit(o => { o.v = 0; }), UJ); ervenyes(r1.allas); is(r1.allas.hirnev, 52); is(r1.forras, 'regi');
  is(betolt(modosit(() => {}), UJ).forras, 'ep');
  for (const v of [3, 99, 100]) { const r = betolt(modosit(o => { o.v = v; }), UJ); is(r.forras, 'jovobeli', String(v)); ervenyes(r.allas); }
  for (const v of ['2', 1.5, 101, -1, 'abc', null, true, [], {}]) {
    const r = betolt(modosit(o => { o.v = v; }), UJ); is(r.forras, 'regi', JSON.stringify(v)); is(r.allas.hirnev, 52); ok(r.javitottMezok.includes('v'));
  }
  const inf = betolt(modosit(() => {}).replace('"v":2', '"v":1e309'), UJ); is(inf.forras, 'regi');
});

Deno.test('SER-13 – __proto__ és constructor a mentésben nem szennyez', () => {
  for (const nyers of ['{"__proto__": {"penz": 999999}, "v": 1}', '{"constructor": {"prototype": {"x": 1}}, "v": 1}',
    modosit(() => {}).replace('{', '{"__proto__":{"penz":999999},')]) {
    const r = betolt(nyers, UJ);
    is(({}).penz, undefined); is(({}).x, undefined); ok(r.allas.penz !== 999999); ervenyes(r.allas);
  }
});

Deno.test('SER-15 – 10 000 szint mély tömb: nincs összeomlás, új állás', () => {
  const r = betolt('['.repeat(10000) + ']'.repeat(10000), UJ);
  is(r.forras, 'uj'); ervenyes(r.allas);
});

Deno.test('SER-16 – minden mező × minden érvénytelen osztály (egy hiba mentésenként): mindig érvényes állapot', () => {
  const ROSSZ = [undefined, null, 'szöveg', 123, true, [], {}, -7, 1e300, 0.5, 'ismeretlen-azonosito'];
  const MEZOK = ['penz', 'hirnev', 'keszek', 'eszkozok', 'ruhak', 'ruha', 'autok', 'auto', 'munka', 'kovMag', 'v',
    'munka.ticket', 'munka.mag', 'munka.kesz', 'munka.gyanu', 'munka.pontHibak', 'munka.konnyites', 'munka.nyitas', 'munka.ujragen', 'munka.proba'];
  let db = 0;
  for (const mezo of MEZOK) for (const rossz of ROSSZ) {
    const nyers = modosit(o => {
      const [a, b] = mezo.split('.');
      const cel = b ? o[a] : o, kulcs = b ?? a;
      if (rossz === undefined) delete cel[kulcs]; else cel[kulcs] = rossz;
    });
    const r = betolt(nyers, UJ);
    ok(['ep', 'javitott', 'uj', 'jovobeli', 'regi'].includes(r.forras));
    ervenyes(r.allas); db++;
  }
  is(db, MEZOK.length * ROSSZ.length);
});

Deno.test('SER-14 (gyors változat) – 256 KB feletti mentés: új állás', () => {
  const r = betolt(modosit(o => { o.szemet = 'x'.repeat(300_000); }), UJ);
  is(r.forras, 'uj'); ervenyes(r.allas);
});

Deno.test('Beállítás – külön kulcs, hibás érték → be/be (K10, K11)', () => {
  is(BEALLITAS_KULCS, 'tolvajticket-beallitas'); is(KULCS, 'tolvajticket-v1'); is(ELOZO_KULCS, 'tolvajticket-v1-elozo');
  eq(betoltBeallitas(null), { zene: true, felolvasas: true });
  eq(betoltBeallitas('{"zene":false,"felolvasas":true}'), { zene: false, felolvasas: true });
  eq(betoltBeallitas('{"zene":"nem","felolvasas":0}'), { zene: true, felolvasas: true });
  eq(betoltBeallitas('{{'), { zene: true, felolvasas: true });
});

// ---------- tároló (localStorage-héj, hamis tárolóval) ----------

function hamisTarolo(kezdo = {}, { dobIr = false, dobOlvas = false } = {}) {
  const t = new Map(Object.entries(kezdo));
  return {
    t,
    getItem: k => { if (dobOlvas) throw new Error('SecurityError'); return t.has(k) ? t.get(k) : null; },
    setItem: (k, v) => { if (dobIr) throw new Error('QuotaExceededError'); t.set(k, String(v)); },
    removeItem: k => t.delete(k),
  };
}
const jatszik = (tar, n) => { // n lépés: elfogadás, majd pontok teljesítése, ticketek sorban
  let ok_ = 0;
  for (let i = 0; i < n; i++) {
    const a = tar.allas();
    const r = a.munka
      ? (() => { const ny = tar.alkalmaz(x => S.pontNyit(x, S.nyitottPont(x))); return tar.alkalmaz(x => S.probalkozas(x, { pontIndex: ny.futas.pontIndex, nyitas: ny.futas.nyitas, proba: ny.futas.proba, siker: true })); })()
      : tar.alkalmaz(x => S.elfogad(x, 'TT-101'));
    if (!r.hiba && !r.frissitve) ok_++;
  }
  return ok_;
};

Deno.test('Tároló – minden átmenet után egy írás a teljes állapottal; MEN-03 logikai fele', () => {
  const st = hamisTarolo();
  const tar = keszitTarolo(st, UJ);
  is(tar.betolt().forras, 'nincs');
  tar.ujJatek(1);
  const r = tar.alkalmaz(a => S.elfogad(a, 'TT-101'));
  ok(!r.hiba);
  eq(JSON.parse(st.getItem(KULCS)), tar.allas());
  const ny = tar.alkalmaz(a => S.pontNyit(a, 0));
  tar.alkalmaz(a => S.probalkozas(a, { pontIndex: 0, nyitas: ny.futas.nyitas, proba: ny.futas.proba, siker: false }));
  is(JSON.parse(st.getItem(KULCS)).munka.gyanu, 25);
});

Deno.test('Tároló – elutasított átmenet nem ír', () => {
  const st = hamisTarolo();
  const tar = keszitTarolo(st, UJ); tar.betolt(); tar.ujJatek(1);
  const elotte = st.getItem(KULCS);
  const r = tar.alkalmaz(a => S.elfogad(a, 'TT-601'));
  is(r.hiba, 'lakat'); is(st.getItem(KULCS), elotte);
});

Deno.test('Tároló – üres tárolóból indulva nincs beragadás (első írás után is halad)', () => {
  const tar = keszitTarolo(hamisTarolo(), UJ); tar.betolt();
  tar.alkalmaz(a => S.vasarol(a, 'zarfeltoro'));
  is(tar.allas().penz, 1500);
  is(jatszik(tar, 10), 10);
});

Deno.test('SER-18 – sérült / javított / jövőbeli tárolt érték után nincs visszaállási hurok', () => {
  for (const nyers of ['{{{', modosit(o => { o.penz = -5; }), modosit(o => { o.kovMag = 'x'; })]) {
    const st = hamisTarolo({ [KULCS]: nyers });
    const tar = keszitTarolo(st, UJ); tar.betolt();
    if (tar.allas().munka) tar.alkalmaz(a => S.feladom(a));
    is(jatszik(tar, 10), 10, nyers.slice(0, 20));
    is(keszitTarolo(st, UJ).betolt().forras, 'ep');
  }
});

Deno.test('MEN-07 – a setItem kivételt dob: csak memória mód, a játék halad és nem áll vissza, egy jelzés', () => {
  const tar = keszitTarolo(hamisTarolo({}, { dobIr: true }), UJ); tar.betolt(); tar.ujJatek(1);
  is(jatszik(tar, 10), 10);
  ok(tar.allas().penz >= 3000 || tar.allas().munka);
  is(tar.mentesiHiba(), true);
});

Deno.test('MEN-07 – a getItem is kivételt dob (letiltott oldaladat): a játék indul és halad', () => {
  const tar = keszitTarolo(hamisTarolo({}, { dobOlvas: true, dobIr: true }), UJ);
  ok(['nincs', 'uj'].includes(tar.betolt().forras));
  tar.ujJatek(1);
  is(jatszik(tar, 10), 10);
});

Deno.test('IDO-06 / K19 – két fül: a régi állapotú fül művelete nem írja felül a másikét (nincs elveszett jutalom)', () => {
  const st = hamisTarolo();
  const A = keszitTarolo(st, UJ); A.betolt(); A.ujJatek(1);
  const B = keszitTarolo(st, UJ); B.betolt();
  A.alkalmaz(a => S.elfogad(a, 'TT-101'));
  while (A.allas().munka) {
    const ny = A.alkalmaz(a => S.pontNyit(a, S.nyitottPont(a)));
    A.alkalmaz(a => S.probalkozas(a, { pontIndex: ny.futas.pontIndex, nyitas: ny.futas.nyitas, proba: ny.futas.proba, siker: true }));
  }
  is(A.allas().penz, 5000);
  const r = B.alkalmaz(a => S.vasarol(a, 'zarfeltoro'));
  is(r.frissitve, true, 'a B fül előbb frissít, a műveletet nem alkalmazza');
  is(B.allas().penz, 5000);
  const r2 = B.alkalmaz(a => S.vasarol(a, 'zarfeltoro'));
  ok(!r2.hiba && !r2.frissitve); is(B.allas().penz, 3500);
  const veg = JSON.parse(st.getItem(KULCS));
  is(veg.penz, 3500); ok(veg.keszek.includes('TT-101'));
  // A fül most régi: a következő művelete frissít
  is(A.alkalmaz(a => S.vasarol(a, 'bekotokabel')).frissitve, true);
});

Deno.test('Két fül – azonos előzményből írt két állapot is ütközésnek számít (nincs ABA)', () => {
  const st = hamisTarolo();
  const A = keszitTarolo(st, UJ); A.betolt(); A.ujJatek(1);
  const B = keszitTarolo(st, UJ); B.betolt();
  A.ujJatek(1); // A újrakezd: ugyanaz a tartalom is lehet
  A.alkalmaz(a => S.vasarol(a, 'zarfeltoro'));
  is(B.alkalmaz(a => S.vasarol(a, 'drotvago')).frissitve, true);
});

Deno.test('Biztonsági másolat – hibás mentésnél a nyers érték az -elozo kulcsra kerül; ép mentésnél nem', () => {
  const st = hamisTarolo({ [KULCS]: '{{{' });
  is(keszitTarolo(st, UJ).betolt().forras, 'uj');
  is(st.getItem(ELOZO_KULCS), '{{{');
  const ep = hamisTarolo({ [KULCS]: szerializal(ervenyesMentes()) });
  keszitTarolo(ep, UJ).betolt();
  is(ep.getItem(ELOZO_KULCS), null);
});

Deno.test('Biztonsági másolat – javított (visszatölthető) mentésnél ha a másolat nem írható, a fő kulcs sem íródik felül', () => {
  const javitando = modosit(o => { o.penz = -5; });
  const st = hamisTarolo({ [KULCS]: javitando });
  let elsoIras = true;
  const orig = st.setItem; st.setItem = (k, v) => { if (k === ELOZO_KULCS) throw new Error('QuotaExceededError'); elsoIras = false; orig(k, v); };
  const tar = keszitTarolo(st, UJ); tar.betolt();
  tar.alkalmaz(a => S.vasarol(a, 'zarfeltoro'));
  is(st.getItem(KULCS), javitando); ok(elsoIras); is(tar.mentesiHiba(), true);
  // új munkamenetben (újratöltés), ha a másolat már írható, rendben ment – nem ragad be tartósan
  st.setItem = orig;
  const tar2 = keszitTarolo(st, UJ); tar2.betolt();
  tar2.alkalmaz(a => S.vasarol(a, 'zarfeltoro'));
  is(st.getItem(ELOZO_KULCS), javitando); is(JSON.parse(st.getItem(KULCS)).penz, 1500);
});

Deno.test('Biztonsági másolat – betölthetetlen szemétnél a másolat hibája nem tartja vissza a fő írást (csonkított másolat)', () => {
  const szemet = 'x'.repeat(300_000);
  const st = hamisTarolo({ [KULCS]: szemet });
  const orig = st.setItem; st.setItem = (k, v) => { if (k === ELOZO_KULCS && v.length > 256 * 1024) throw new Error('QuotaExceededError'); orig(k, v); };
  const tar = keszitTarolo(st, UJ); is(tar.betolt().forras, 'uj');
  ok((st.getItem(ELOZO_KULCS) ?? '').length <= 256 * 1024);
  tar.alkalmaz(a => S.vasarol(a, 'zarfeltoro'));
  is(JSON.parse(st.getItem(KULCS)).penz, 1500);
});

Deno.test('Biztonsági másolat – foglalt jövőbeli másolat mellett a hibás mentés az -elozo-2 kulcsra kerül', () => {
  const jovo = modosit(o => { o.v = 3; });
  const st = hamisTarolo({ [KULCS]: '{{{', [ELOZO_KULCS]: jovo });
  keszitTarolo(st, UJ).betolt();
  is(st.getItem(ELOZO_KULCS), jovo); is(st.getItem(ELOZO_KULCS + '-2'), '{{{');
});

Deno.test('Jövőbeli mentés 256 KB felett is jövőbeli (olcsó v-kinyerés a méretellenőrzés előtt)', () => {
  const nagy = JSON.stringify({ v: 3, szemet: 'x'.repeat(300_000) });
  is(betolt(nagy, UJ).forras, 'jovobeli');
  is(betolt('{"v":3, nem json', UJ).forras, 'jovobeli');
  is(betolt('{"v":2, nem json', UJ).forras, 'uj'); // a 2 már nem jövőbeli: nem JSON → új állás
});

Deno.test('Új játék – törli az -elozo másolatokat, a jövőbelit nem', () => {
  const st = hamisTarolo({ [KULCS]: '{{{' });
  const tar = keszitTarolo(st, UJ); tar.betolt(); ok(st.getItem(ELOZO_KULCS));
  tar.ujJatek(1); is(st.getItem(ELOZO_KULCS), null);
  const jovo = modosit(o => { o.v = 3; });
  const st2 = hamisTarolo({ [KULCS]: jovo });
  const t2 = keszitTarolo(st2, UJ); t2.betolt(); t2.ujJatek(1);
  is(st2.getItem(ELOZO_KULCS), jovo);
});

Deno.test('MEN-07 – már a localStorage elérése kivételt dob: a játék indul és halad (csak memória mód)', () => {
  const tar = keszitTarolo(() => { throw new Error('SecurityError'); }, UJ);
  ok(['nincs', 'uj'].includes(tar.betolt().forras));
  tar.ujJatek(1);
  is(jatszik(tar, 10), 10); is(tar.mentesiHiba(), true);
});

Deno.test('Csak memória mód – egyszeri olvasási hiba után sem olvas, sem ír (nem írhat felül másik fület)', () => {
  const st = hamisTarolo();
  const tar = keszitTarolo(st, UJ); tar.betolt(); tar.ujJatek(1);
  const g = st.getItem; let hivas = 0;
  st.getItem = k => { hivas++; if (hivas === 1) throw new Error('SecurityError'); return g(k); };
  const s0 = st.setItem; let iras = 0; st.setItem = (k, v) => { iras++; s0(k, v); };
  tar.alkalmaz(a => S.vasarol(a, 'zarfeltoro'));
  jatszik(tar, 5);
  is(iras, 0); is(hivas, 1);
});

Deno.test('Futás közben kiürült tároló – frissít és jelzi, hogy a mentés törlődött', () => {
  const st = hamisTarolo();
  const tar = keszitTarolo(st, UJ); tar.betolt(); tar.ujJatek(1);
  tar.alkalmaz(a => S.vasarol(a, 'zarfeltoro'));
  st.t.clear();
  const r = tar.alkalmaz(a => S.vasarol(a, 'drotvago'));
  is(r.frissitve, true); is(r.torolve, true);
});

Deno.test('Jövőbeli mentés – induláskor: csak olvasás, egy átmenet sem ír; Új játék után írhat, a másolat megvan', () => {
  const jovo = modosit(o => { o.v = 3; });
  const st = hamisTarolo({ [KULCS]: jovo });
  const tar = keszitTarolo(st, UJ);
  is(tar.betolt().forras, 'jovobeli');
  is(tar.alkalmaz(a => S.vasarol(a, 'zarfeltoro')).hiba, 'csakOlvas');
  is(st.getItem(KULCS), jovo); is(st.getItem(ELOZO_KULCS), jovo);
  tar.ujJatek(5);
  is(JSON.parse(st.getItem(KULCS)).v, 2);
  ok(!tar.alkalmaz(a => S.vasarol(a, 'zarfeltoro')).hiba);
});

Deno.test('Jövőbeli mentés – játék közben (másik fül írta): csak olvasás, nem írja felül', () => {
  const st = hamisTarolo();
  const tar = keszitTarolo(st, UJ); tar.betolt(); tar.ujJatek(1);
  const jovo = modosit(o => { o.v = 3; });
  st.t.set(KULCS, jovo);
  is(tar.alkalmaz(a => S.vasarol(a, 'zarfeltoro')).frissitve, true);
  is(tar.alkalmaz(a => S.vasarol(a, 'zarfeltoro')).hiba, 'csakOlvas');
  is(st.getItem(KULCS), jovo);
  is(tar.csakOlvas(), true);
});

Deno.test('Új játék – K10: a beállítás kulcsa megmarad', () => {
  const st = hamisTarolo({ [BEALLITAS_KULCS]: '{"zene":false,"felolvasas":false}' });
  const tar = keszitTarolo(st, UJ); tar.betolt(); tar.ujJatek(1);
  is(st.getItem(BEALLITAS_KULCS), '{"zene":false,"felolvasas":false}');
});
