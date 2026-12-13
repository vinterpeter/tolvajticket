// E1 – `mentes.js` v2: haladás-kulcs, tiszta rész (interfeszek.md E1, terv 3.1 / 5.1 / 5.2, D7, D8, D19, D20, D25, D33, D36).
// A tesztek a követelményből és kézzel számolt példákból dolgoznak; az elvárt értéket nem a kódból számoljuk.
// A hiányzó modul / export egyértelmű hibaüzenettel bukik (nem szintaktikai hibával): lásd `fv`, `modul`.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as M from '../../src/mentes.js';
import * as S from '../../src/state.js';
import { betolt as regiBetolt } from '../regi/src/mentes.js';
import { TIPUSOK } from '../../src/puzzles/index.js';
import { TICKETEK } from '../../src/data/tickets.js';
import { ESZKOZOK, RUHAK, AUTOK } from '../../src/data/shop.js';
import { K6 } from '../korpusz/MIG-K6.js';

const UJ = { ujMag: 777 };
const fv = nev => { if (typeof M[nev] !== 'function') throw new Error(`HIÁNYZÓ EXPORT: src/mentes.js ${nev}`); return M[nev]; };
const betolt = (nyers, o = UJ) => M.betolt(nyers, o);
const modul = async ut => { try { return await import(ut); } catch (e) { throw new Error(`HIÁNYZÓ MODUL: ${ut} (${e.message.split('\n')[0]})`); } };
const olvas = id => Deno.readTextFileSync(new URL(`../korpusz/${id}.json`, import.meta.url));
const klon = x => JSON.parse(JSON.stringify(x));

// ---------- független azonosító-listák (kézzel, nem a kódból) ----------
const TIPUS_IDK = ['kulcsminta', 'szampar', 'aramkor', 'robot', 'allkep', 'fajlkereso', 'kodfejto', 'zoldhullam'];
const n6 = pre => [1, 2, 3, 4, 5, 6].map(i => `${pre}-${i}`);
const JELVENY = [...TIPUS_IDK.flatMap(t => ['bronz', 'ezust', 'arany'].map(f => `${t}-${f}`)), ...n6('teljesitve'), ...n6('eszrevetlen'), 'finale'];
const JELENET = [...n6('szint'), 'finale'];
const T6 = n6('teljesitve');
const ISMERT = new Set(JELVENY), ISMERT_JELENET = new Set(JELENET), ISMERT_TIPUS = new Set(TIPUS_IDK);
const NAP = /^(\d{4})-(\d\d)-(\d\d)$/;
const napOk = s => { const m = NAP.exec(s); if (!m) return false; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3]; };
const egesz = (x, a, b) => Number.isSafeInteger(x) && x >= a && x <= b;
const sima = o => o !== null && typeof o === 'object' && !Array.isArray(o) && Object.getPrototypeOf(o) === Object.prototype;

/** A v2 állapot invariánsai (független ellenőrző) + oda-vissza egyezés. */
function v2Ervenyes(a, cimke = '') {
  const m = cimke;
  ok(sima(a), `${m} objektum`);
  is(a.v, 2, `${m} v`);
  eq(Object.keys(a).sort(), ['v', 'auto', 'autok', 'eszkozok', 'fugg', 'hirnev', 'jelvenyek', 'keszek', 'kovMag', 'latott', 'munka', 'penz', 'ruha', 'ruhak', 'szamlalok'].sort(), `${m} kulcsok`);
  ok(egesz(a.penz, 0, 1e9) && egesz(a.hirnev, 0, 1e9), `${m} pénz/hírnév`);
  ok(egesz(a.kovMag, 0, 0xffffffff), `${m} kovMag`);
  ok(sima(a.jelvenyek), `${m} jelvenyek típusa`);
  for (const [k, v] of Object.entries(a.jelvenyek)) { ok(ISMERT.has(k), `${m} ismeretlen jelvény ${k}`); ok(v === 'korabban' || napOk(v), `${m} jelvénydátum ${k}=${v}`); }
  ok(sima(a.szamlalok), `${m} szamlalok típusa`);
  for (const [k, v] of Object.entries(a.szamlalok)) { ok(ISMERT_TIPUS.has(k), `${m} ismeretlen típus ${k}`); ok(egesz(v, 0, 1e9), `${m} számláló ${k}=${v}`); }
  ok(Array.isArray(a.latott), `${m} latott típusa`);
  for (const x of a.latott) ok(ISMERT_JELENET.has(x), `${m} ismeretlen jelenet ${x}`);
  is(new Set(a.latott).size, a.latott.length, `${m} latott ismétlés`);
  ok(Array.isArray(a.fugg) && a.fugg.length <= 10, `${m} fugg`);
  for (const f of a.fugg) {
    ok(sima(f), `${m} fugg elem`);
    if (f.t === 'atallas') { ok(Array.isArray(f.jelvenyek) && f.jelvenyek.every(x => ISMERT.has(x)) && typeof f.finale === 'boolean', `${m} atallas`); }
    else if (f.t === 'szint') ok(egesz(f.n, 1, 6), `${m} szint`);
    else if (f.t === 'jelenet') ok(ISMERT_JELENET.has(f.id), `${m} jelenet`);
    else if (f.t === 'jelvenyek') ok(Array.isArray(f.ids) && f.ids.length > 0 && f.ids.every(x => ISMERT.has(x)), `${m} jelvenyek elem`);
    else ok(false, `${m} ismeretlen fugg-típus ${f.t}`);
  }
  if (a.munka !== null) {
    ok([-1, 0, 1].includes(a.munka.eltolas), `${m} eltolas ${a.munka.eltolas}`);
    const i = a.munka.indit;
    if (i !== null) {
      ok(sima(i), `${m} indit típusa`);
      ok(typeof i.kezzel === 'boolean' && egesz(i.fokozat, 0, 3) && egesz(i.hibak, 0, 1e6) && egesz(i.konnyitesKezd, 0, 1e6) && egesz(i.kezdMs, 0, Number.MAX_SAFE_INTEGER), `${m} indit mezők`);
    }
  }
  for (const k of ['keszek', 'eszkozok', 'ruhak', 'autok']) ok(Array.isArray(a[k]));
  // oda-vissza: a következő mentés ép, bájtra azonos
  const s = M.szerializal(a);
  ok(s.startsWith('{"v":2,'), `${m} {"v":2, kezdet`);
  ok(s.length <= 65536, `${m} méret ${s.length}`);
  const r = betolt(s);
  is(r.forras, 'ep', `${m} visszatöltés`); eq(r.allas, a); is(M.szerializal(r.allas), s, `${m} bájtra azonos`);
}

// ---------- kézzel számolt elvárások a korpuszra (SZP) ----------
const J = (...ids) => Object.fromEntries(ids.map(i => [i, 'korabban']));
const SZ = (n, fin) => [...n6('szint').slice(0, n), ...(fin ? ['finale'] : [])];
/** id → [v1 nyers, elvárt v2 az első átállásnál (atallva hamis)]. A K-k tartalma a tests/korpusz/*.json. */
function varhato(id) {
  const v1 = JSON.parse(olvas(id));
  const kozos = { penz: v1.penz, hirnev: v1.hirnev, keszek: v1.keszek, eszkozok: v1.eszkozok, ruhak: v1.ruhak, autok: v1.autok, ruha: v1.ruha, auto: v1.auto, kovMag: v1.kovMag, szamlalok: {} };
  const munka = v1.munka ? { ...v1.munka, eltolas: 0, indit: null, kihivas: false } : null; // Mód. 1: a migrált munka kihivas: false
  const t = { 'MIG-K1': [[], 1], 'MIG-K2': [T6.slice(0, 2), 3], 'MIG-K3': [T6, 6], 'MIG-K4': [T6.slice(0, 3), 4], 'MIG-K5': [T6.slice(0, 4), 5], 'MIG-K5b': [T6.slice(0, 4), 5] }[id];
  const [jel, szint] = t, fin = id === 'MIG-K3';
  return { v1, v2: { v: 2, ...kozos, munka, jelvenyek: J(...jel, ...(fin ? ['finale'] : [])), latott: SZ(szint, fin), fugg: [{ t: 'atallas', jelvenyek: jel, finale: fin }] } };
}
const KORPUSZ = ['MIG-K1', 'MIG-K2', 'MIG-K3', 'MIG-K4', 'MIG-K5', 'MIG-K5b'];

// ---------- azonosítók ----------
Deno.test('E1-AZON: src/data/jelvenyek.js JELVENY_IDK pontosan a 37 azonosító, a megadott sorrendben', async () => {
  const { JELVENY_IDK } = await modul('../../src/data/jelvenyek.js');
  is(JELVENY.length, 37);
  eq(JELVENY_IDK, JELVENY);
  eq(Object.keys(TIPUSOK), TIPUS_IDK);
});
Deno.test('E1-AZON: src/data/tortenet.js JELENETEK = szint-1 … szint-6, finale', async () => {
  const { JELENETEK } = await modul('../../src/data/tortenet.js');
  eq(JELENETEK, JELENET);
});

// ---------- ujAllas ----------
Deno.test('E1-UJ: ujAllas(mag) v2: a v1 mezők + jelvenyek {}, szamlalok {}, latott [], fugg [nyitójelenet]; a szerializált szöveg {"v":2, kezdetű', () => {
  const a = S.ujAllas(5);
  eq(a, { v: 2, penz: 3000, hirnev: 0, keszek: [], eszkozok: [], ruhak: ['kapucnis'], autok: ['kombi'], ruha: 'kapucnis', auto: 'kombi', munka: null, kovMag: 5,
    jelvenyek: {}, szamlalok: {}, latott: [], fugg: [{ t: 'jelenet', id: 'szint-1' }] });
  ok(M.szerializal(a).startsWith('{"v":2,'));
  v2Ervenyes(a);
});

// ---------- migral (MIG-01, 02, 03 mezői; D7, D20, D36) ----------
for (const id of KORPUSZ) {
  Deno.test(`MIG-01/02/03 (${id}): migral(v1, { atallva: false }) = kézzel számolt v2 (mezők, "korabban" jelvények, látott jelenetek, atallas elem)`, () => {
    const { v1, v2 } = varhato(id);
    const elotte = klon(v1);
    const r = fv('migral')(v1, { atallva: false });
    eq(r, v2);
    eq(v1, elotte); // a bemenetet nem módosítja
    eq(fv('migral')(klon(v1), { atallva: false }), r); // determinisztikus
    v2Ervenyes(r, id);
  });
}
Deno.test('MIG-01: friss régi mentés (K1): D36 – atallas elem üres jelvénylistával, latott ["szint-1"], jelvény nincs', () => {
  const r = fv('migral')(JSON.parse(olvas('MIG-K1')), { atallva: false });
  eq(r.fugg, [{ t: 'atallas', jelvenyek: [], finale: false }]); eq(r.latott, ['szint-1']); eq(r.jelvenyek, {});
});
Deno.test('MIG-02: K2 – 3. szint: latott szint-1…3, jelvény csak teljesitve-1 és -2 ("korabban"), eszrevetlen nincs, finale nincs', () => {
  const r = fv('migral')(JSON.parse(olvas('MIG-K2')), { atallva: false });
  eq(r.jelvenyek, { 'teljesitve-1': 'korabban', 'teljesitve-2': 'korabban' });
  eq(r.latott, ['szint-1', 'szint-2', 'szint-3']);
  eq(r.fugg, [{ t: 'atallas', jelvenyek: ['teljesitve-1', 'teljesitve-2'], finale: false }]);
});
Deno.test('MIG-03: K3 – 7 jelvény (6 teljesitve + finale), latott szint-1…6 + finale, atallas finale: true', () => {
  const r = fv('migral')(JSON.parse(olvas('MIG-K3')), { atallva: false });
  eq(Object.keys(r.jelvenyek).sort(), [...T6, 'finale'].sort());
  ok(Object.values(r.jelvenyek).every(v => v === 'korabban'));
  eq(r.latott, ['szint-1', 'szint-2', 'szint-3', 'szint-4', 'szint-5', 'szint-6', 'finale']);
  is(r.fugg.length, 1); is(r.fugg[0].finale, true); eq([...r.fugg[0].jelvenyek].sort(), T6);
  eq(r.szamlalok, {});
});
Deno.test('MIG-04/05/06 (migral): a félbehagyott küldetés megmarad, eltolas 0, indit null; a riasztás-állapot érintetlen', () => {
  const k4 = fv('migral')(JSON.parse(olvas('MIG-K4')), { atallva: false });
  eq(k4.munka, { ticket: 'TT-401', mag: 3141592, kesz: 2, gyanu: 50, pontHibak: 1, konnyites: 0, nyitas: 4, ujragen: 0, proba: 4, eltolas: 0, indit: null, kihivas: false });
  const k5 = fv('migral')(JSON.parse(olvas('MIG-K5')), { atallva: false });
  eq(k5.munka, { ticket: 'TT-501', mag: 271828, kesz: 4, gyanu: 100, pontHibak: 0, konnyites: 0, nyitas: 5, ujragen: 1, proba: 8, eltolas: 0, indit: null, kihivas: false });
  eq(Object.keys(k5.jelvenyek).sort(), T6.slice(0, 4)); // 4 "korabban" jelvény, a 6. fokú még nem
  const k5b = fv('migral')(JSON.parse(olvas('MIG-K5b')), { atallva: false });
  eq([k5b.munka.kesz, k5b.munka.nyitas, k5b.munka.proba], [2, 3, 6]);
});
Deno.test('MIG-21: folyamatban lévő 6. fokú küldetés nem finálé (K3 TT-601 nélkül a keszek-ből, munka TT-601)', () => {
  const v1 = JSON.parse(olvas('MIG-K3'));
  v1.keszek = v1.keszek.filter(x => x !== 'TT-601');
  v1.munka = { ticket: 'TT-601', mag: 5, kesz: 3, gyanu: 0, pontHibak: 0, konnyites: 0, nyitas: 4, ujragen: 0, proba: 4 };
  const r = fv('migral')(v1, { atallva: false });
  eq(Object.keys(r.jelvenyek).sort(), T6.slice(0, 5)); ok(!('finale' in r.jelvenyek));
  eq(r.latott, SZ(6, false));
  eq(r.fugg, [{ t: 'atallas', jelvenyek: T6.slice(0, 5), finale: false }]);
  is(r.munka.ticket, 'TT-601');
  // a betöltőn át is
  const s = JSON.stringify(v1), b = betolt(s);
  is(b.forras, 'regi'); eq(b.javitottMezok, []); eq(b.allas, r);
});
Deno.test('MIG-22 (D20): ellentmondó régi mentés – K3 hirnev 0: szint 1, a kész lista megmarad, jelvények a kész listából (6 + finale)', () => {
  const v1 = { ...JSON.parse(olvas('MIG-K3')), hirnev: 0 };
  const r = fv('migral')(v1, { atallva: false });
  eq(Object.keys(r.jelvenyek).sort(), [...T6, 'finale'].sort());
  eq(r.latott, ['szint-1', 'finale']); is(r.keszek.length, 11); is(r.hirnev, 0);
  v2Ervenyes(r, 'MIG-22');
  const b = betolt(JSON.stringify(v1)); is(b.forras, 'regi'); eq(b.allas, r);
});
Deno.test('migral: egy fokon több kész küldetés is csak egy jelvény; hézagos fokok (csak 3. és 5.) csak azokat adják', () => {
  const v1 = { ...JSON.parse(olvas('MIG-K1')), hirnev: 170, keszek: ['TT-301', 'TT-302', 'TT-303', 'TT-501'] };
  const r = fv('migral')(v1, { atallva: false });
  eq(r.jelvenyek, J('teljesitve-3', 'teljesitve-5'));
  eq(r.fugg, [{ t: 'atallas', jelvenyek: ['teljesitve-3', 'teljesitve-5'], finale: false }]);
  eq(r.latott, SZ(5, false));
});

// ---------- D7 / D36: atallva ----------
Deno.test('D7: migral atallva: true – K2 (van haladás): nincs fugg, a jelvények és a látott jelenetek ugyanazok', () => {
  const r = fv('migral')(JSON.parse(olvas('MIG-K2')), { atallva: true });
  eq(r.fugg, []);
  eq(r.jelvenyek, J('teljesitve-1', 'teljesitve-2')); eq(r.latott, SZ(3, false));
  v2Ervenyes(r, 'D7 K2');
});
Deno.test('D7: migral atallva: true – K3 (finálé jár): nincs fugg, latott 1–6 + finale', () => {
  const r = fv('migral')(JSON.parse(olvas('MIG-K3')), { atallva: true });
  eq(r.fugg, []); eq(r.latott, SZ(6, true)); ok('finale' in r.jelvenyek);
});
Deno.test('D7: migral atallva: true – haladás nélkül (K1): nyitójelenet a fugg-ben, latott []', () => {
  const r = fv('migral')(JSON.parse(olvas('MIG-K1')), { atallva: true });
  eq(r.fugg, [{ t: 'jelenet', id: 'szint-1' }]); eq(r.latott, []); eq(r.jelvenyek, {});
  v2Ervenyes(r, 'D7 K1');
});
Deno.test('D7: migral atallva: true – félbehagyott küldetés (K4) már haladás: nincs nyitójelenet, fugg []', () => {
  const r = fv('migral')(JSON.parse(olvas('MIG-K4')), { atallva: true });
  eq(r.fugg, []); eq(r.latott, SZ(4, false)); is(r.munka.ticket, 'TT-401');
});
Deno.test('D7 / D36: betolt(K, { atallva }) – regi besorolás mindkét esetben, az atallva dönt a fugg-ről', () => {
  for (const id of KORPUSZ) {
    const { v2 } = varhato(id), n = olvas(id);
    const a = betolt(n, { ...UJ, atallva: false });
    is(a.forras, 'regi', id); eq(a.javitottMezok, [], id); eq(a.allas, v2, id);
    const b = betolt(n, { ...UJ, atallva: true });
    is(b.forras, 'regi', id); eq(b.javitottMezok, [], id);
    eq(b.allas.fugg, id === 'MIG-K1' ? [{ t: 'jelenet', id: 'szint-1' }] : [], id);
    eq(b.allas.latott, id === 'MIG-K1' ? [] : v2.latott, id);
  }
  // alapérték: atallva hamis
  eq(betolt(olvas('MIG-K2')).allas.fugg[0].t, 'atallas');
});

// ---------- vanHaladas (D8) ----------
Deno.test('D8: vanHaladas – döntési tábla, minden feltétel egyenként', () => {
  const alap = () => ({ v: 2, penz: 3000, hirnev: 0, keszek: [], eszkozok: [], ruhak: ['kapucnis'], autok: ['kombi'], ruha: 'kapucnis', auto: 'kombi', munka: null, kovMag: 1,
    jelvenyek: {}, szamlalok: {}, latott: [], fugg: [] });
  const munka = { ticket: 'TT-101', mag: 1, kesz: 0, gyanu: 0, pontHibak: 0, konnyites: 0, nyitas: 0, ujragen: 0, proba: 0, eltolas: 0, indit: null };
  const van = fv('vanHaladas');
  const igaz = {
    'pénz kevesebb': { penz: 2999 }, 'pénz több': { penz: 3001 }, 'pénz 0': { penz: 0 }, 'hírnév 1': { hirnev: 1 },
    'eszköz': { eszkozok: ['drotvago'] }, 'ruha': { ruhak: ['kapucnis', 'bohoc'] }, 'autó': { autok: ['kombi', 'kisauto'] },
    'kész küldetés': { keszek: ['TT-101'] }, 'félbehagyott küldetés': { munka },
    'jelvény': { jelvenyek: { 'teljesitve-1': 'korabban' } }, 'számláló > 0': { szamlalok: { kulcsminta: 1 } },
  };
  for (const [nev, m] of Object.entries(igaz)) is(van({ ...alap(), ...m }), true, nev);
  const hamis = {
    'kezdőállás': {}, 'üres számláló (0)': { szamlalok: { kulcsminta: 0 } }, 'látott nyitójelenet': { latott: ['szint-1'] },
    'függő nyitójelenet': { fugg: [{ t: 'jelenet', id: 'szint-1' }] }, 'függő átállás': { fugg: [{ t: 'atallas', jelvenyek: [], finale: false }] },
    'másik kovMag': { kovMag: 99 }, 'azonos kezdőpénz': { penz: 3000 },
  };
  for (const [nev, m] of Object.entries(hamis)) is(van({ ...alap(), ...m }), false, nev);
  is(van(S.ujAllas(1)), false);
});
Deno.test('D8: vanHaladas a migrált korpuszon: K1 hamis, K2…K5b igaz', () => {
  const van = fv('vanHaladas');
  is(van(varhato('MIG-K1').v2), false);
  for (const id of KORPUSZ.slice(1)) is(van(varhato(id).v2), true, id);
});

// ---------- MIG-14, 15, 16: besorolás ----------
Deno.test('MIG-14: K6 sérült régi alakok – besorolás és javítás (a v2 állapot mindig érvényes)', () => {
  const k = K6(), by = n => k.find(e => e.nev.startsWith(n)).nyers;
  for (const n of ['hibás JSON', 'üres szöveg', 'null', 'tömb', 'szám']) {
    const r = betolt(by(n)); is(r.forras, 'uj', n); eq(r.allas, S.ujAllas(777), n); v2Ervenyes(r.allas, n);
  }
  const regi = (n, f) => { const r = betolt(by(n)); is(r.forras, 'regi', n); v2Ervenyes(r.allas, n); is(r.allas.hirnev, n === '__proto__ mező' ? 0 : 55, n); f?.(r); return r; };
  regi('v hiányzik', r => ok(r.javitottMezok.includes('v')));
  regi('v: 0', r => ok(r.javitottMezok.includes('v')));
  regi('v: "1"', r => ok(r.javitottMezok.includes('v')));
  regi('penz -500', r => { is(r.allas.penz, 3000); ok(r.javitottMezok.includes('penz')); is(r.javitottMezok.includes('v'), false); });
  regi('keszek ismeretlen', r => { eq(r.allas.keszek, ['TT-101']); ok(r.javitottMezok.includes('keszek')); eq(Object.keys(r.allas.jelvenyek), ['teljesitve-1']); });
  regi('ismeretlen eszköz', r => { eq(r.allas.eszkozok, []); ok(r.javitottMezok.includes('eszkozok')); });
  regi('meg nem vett felvett ruha', r => { is(r.allas.ruha, 'kapucnis'); ok(r.javitottMezok.includes('ruha')); });
  regi('gyanu 150', r => { ok(r.allas.munka === null || (r.allas.munka.gyanu >= 0 && r.allas.munka.gyanu <= 100)); ok(r.javitottMezok.some(m => m === 'munka' || m === 'munka.gyanu')); });
  regi('munka.mag hiányzik', r => { ok(egesz(r.allas.munka.mag, 0, 0xffffffff)); ok(r.javitottMezok.includes('munka.mag')); });
  regi('ismeretlen felső mező', r => { ok(r.javitottMezok.includes('szint')); ok(!('szint' in r.allas)); });
  regi('__proto__ mező', r => { is(r.allas.penz, 3000); ok(!('szint' in r.allas)); });
  is(({}).penz, undefined);
  // a jelenet-függés a közös elvárás szerint: első átállás → egy atallas elem (a hibás regi mentés is migrál)
  for (const n of ['v hiányzik', 'penz -500', 'ismeretlen eszköz']) { const f = betolt(by(n)).allas.fugg; is(f.length, 1); is(f[0].t, 'atallas'); }
  // D33: 300 KB felett nem migrál: új haladás, átállási jelenet nincs
  const nagy = betolt(by('300 KB'));
  is(nagy.forras, 'uj'); eq(nagy.allas, S.ujAllas(777)); is(nagy.allas.penz, 3000); is(nagy.allas.hirnev, 0);
  ok(nagy.allas.fugg.every(f => f.t !== 'atallas'));
});
Deno.test('MIG-15 (D19): K2 `v` minden értéke – besorolás', () => {
  const k2 = olvas('MIG-K2');
  const nyers = v => v === undefined ? k2.replace('"v":1,', '') : k2.replace('"v":1', `"v":${JSON.stringify(v)}`);
  ok(nyers(undefined).startsWith('{"penz"'));
  // 3 és 100: jövőbeli, csak olvasás (az állás nem a mentésből jön)
  for (const v of [3, 100]) { const r = betolt(nyers(v)); is(r.forras, 'jovobeli', `v=${v}`); eq(r.javitottMezok, []); v2Ervenyes(r.allas, `v=${v}`); }
  // 101, 1000, −1, 0, 1.5, "2", hiányzó: régi mentés mezőnkénti javítással, majd migráció
  for (const v of [101, 1000, -1, 0, 1.5, '2', undefined]) {
    const r = betolt(nyers(v)), c = `v=${JSON.stringify(v)}`;
    is(r.forras, 'regi', c); ok(r.javitottMezok.includes('v'), c);
    is(r.allas.penz, 3000, c); is(r.allas.hirnev, 55, c); eq(r.allas.keszek, ['TT-101', 'TT-102', 'TT-201', 'TT-202'], c);
    eq(r.allas.fugg, [{ t: 'atallas', jelvenyek: ['teljesitve-1', 'teljesitve-2'], finale: false }], c);
    v2Ervenyes(r.allas, c);
  }
  // 1: régi, a `v` nem javítás
  const r1 = betolt(nyers(1)); is(r1.forras, 'regi'); eq(r1.javitottMezok, []);
  // 2: nem régi, nem jövőbeli, nem új; nincs átállási jelenet (v2-t ép mentésnek tekinti)
  const r2 = betolt(nyers(2));
  ok(['ep', 'javitott'].includes(r2.forras), r2.forras);
  is(r2.allas.penz, 3000); is(r2.allas.hirnev, 55); ok(r2.allas.fugg.every(f => f.t !== 'atallas')); v2Ervenyes(r2.allas, 'v=2');
});
Deno.test('MIG-15: a v nélküli / régi értékű mentés nem „újabb verzió” és nem új állás (v: 101 és −1 a 256 KB alatt)', () => {
  for (const v of [101, 1e9, -1, -100]) is(betolt(`{"v":${v},"penz":500,"hirnev":0,"keszek":[],"eszkozok":[],"ruhak":["kapucnis"],"autok":["kombi"],"ruha":"kapucnis","auto":"kombi","munka":null,"kovMag":1}`).forras, 'regi', String(v));
});
const ELO = (() => { try { return Deno.readTextFileSync(new URL('../korpusz/elo-ipad.json', import.meta.url)); } catch { return null; } })();
for (const id of KORPUSZ) {
  Deno.test(`MIG-16 (${id}): ép régi mentés – forras 'regi', javitottMezok üres`, () => {
    const r = betolt(olvas(id)); is(r.forras, 'regi'); eq(r.javitottMezok, []); v2Ervenyes(r.allas, id);
  });
}
Deno.test({
  name: `MIG-16 (MIG-K7, élő iPad-mentés, D4)${ELO === null ? ' – KIHAGYVA: nincs tests/korpusz/elo-ipad.json (gitignore-olt, Péter kimenti)' : ''}`,
  ignore: ELO === null,
  fn() { const r = betolt(ELO.trim()); is(r.forras, 'regi'); eq(r.javitottMezok, []); v2Ervenyes(r.allas, 'K7'); },
});

// ---------- MIG-18: oda-vissza ----------
for (const id of KORPUSZ) {
  Deno.test(`MIG-18 (${id}): a migrált v2 oda-vissza bájtra azonos (két újratöltés), ép; a kulcssorrend az ujAllas sorrendje`, () => {
    const x = betolt(olvas(id)).allas, s = M.szerializal(x);
    ok(s.startsWith('{"v":2,'));
    eq(Object.keys(JSON.parse(s)), Object.keys(S.ujAllas(1)));
    const r1 = betolt(s); is(r1.forras, 'ep'); eq(r1.javitottMezok, []); eq(r1.allas, x);
    const s2 = M.szerializal(r1.allas); is(s2, s);
    const r2 = betolt(s2); is(r2.forras, 'ep'); is(M.szerializal(r2.allas), s);
  });
}

// ---------- az „5 év utáni” kitalált v2 ----------
function nagyV2() {
  const jelvenyek = {}; JELVENY.forEach((id, i) => { jelvenyek[id] = i % 3 === 0 ? 'korabban' : `202${i % 5}-0${1 + (i % 9)}-1${i % 9}`; });
  const szamlalok = Object.fromEntries(TIPUS_IDK.map((t, i) => [t, i === 0 ? 1e9 : 6_600_000 + i]));
  return { ...S.ujAllas(4000000000), v: 2, penz: 1e9, hirnev: 1e9, keszek: TICKETEK.map(t => t.id), eszkozok: ESZKOZOK.map(e => e.id), ruhak: RUHAK.map(r => r.id), autok: AUTOK.map(a => a.id),
    ruha: 'takarito', auto: 'sportkocsi', kovMag: 4000000000,
    munka: { ticket: 'TT-601', mag: 4294967295, kesz: 5, gyanu: 99, pontHibak: 1e6, konnyites: 1e6, nyitas: 1e6, ujragen: 1e6, proba: 1e6, eltolas: -1, indit: { kezzel: true, fokozat: 3, hibak: 1e6, konnyitesKezd: 1e6, kezdMs: 1_900_000_000_000 }, kihivas: false },
    jelvenyek, szamlalok, latott: [...JELENET],
    fugg: [{ t: 'szint', n: 6 }, { t: 'jelenet', id: 'finale' }, { t: 'jelvenyek', ids: [...JELVENY] }, { t: 'atallas', jelvenyek: [...T6], finale: true }] };
}
Deno.test('MER-03: a nagy („5 év utáni”) v2 épként töltődik, minden mező mélyen egyenlő, a nyers szöveg bájtra azonos, ≤ 64 KB', () => {
  const a = nagyV2(), s = M.szerializal(a);
  ok(s.length <= 65536, `${s.length}`);
  const r = betolt(s); is(r.forras, 'ep'); eq(r.javitottMezok, []); eq(r.allas, a); is(M.szerializal(r.allas), s);
  v2Ervenyes(a, 'nagy');
  eq(Object.keys(r.allas.jelvenyek), JELVENY); is(Object.keys(r.allas.jelvenyek).length, 37);
});

// ---------- VIS-05, VIS-06, MER-04: a befagyasztott régi betöltő ----------
Deno.test('VIS-05: a régi betolt() minden új v2 mentésre jovobeli (MIG-01…05 eredménye, ujAllas, nagy v2)', () => {
  const forrasok = KORPUSZ.map(id => [id, M.szerializal(betolt(olvas(id)).allas)]);
  forrasok.push(['ujAllas', M.szerializal(S.ujAllas(1))], ['nagy v2', M.szerializal(nagyV2())]);
  for (const [nev, s] of forrasok) { ok(s.startsWith('{"v":2,'), nev); is(regiBetolt(s, UJ).forras, 'jovobeli', nev); }
});
Deno.test('MER-04: a régi betolt() az 5 éves (nagy) mentést újabbnak ismeri fel', () => {
  is(regiBetolt(M.szerializal(nagyV2()), UJ).forras, 'jovobeli');
});
Deno.test('VIS-06 (D25): a felső szintű "v":2 a JSON első kulcsa; az első "v": előfordulás az első 4096 karakterben a 2-es', () => {
  const eredmenyek = [...KORPUSZ.map(id => betolt(olvas(id)).allas), S.ujAllas(1), nagyV2(), betolt(olvas('MIG-K1'), { ...UJ, atallva: true }).allas];
  for (const a of eredmenyek) {
    const s = M.szerializal(a);
    ok(s.startsWith('{"v":2,'));
    const m = /"v"\s*:\s*(-?[0-9.eE+]+)/.exec(s.slice(0, 4096));
    ok(m && m.index === 1 && m[1] === '2');
  }
  // a beágyazott "v" (pl. jelvény-azonosító nem lehet, de a fugg/munka sem előzheti meg)
  const s = M.szerializal({ ...nagyV2() });
  is(s.indexOf('"v":'), 1);
});

// ---------- SER (haladás-oldal) ----------
const epV2 = () => ({ ...S.ujAllas(777), v: 2, penz: 9000, hirnev: 60, keszek: ['TT-101', 'TT-102', 'TT-201', 'TT-202'], eszkozok: ['drotvago', 'jelzavaro'], ruhak: ['kapucnis', 'bohoc'], ruha: 'bohoc',
  munka: { ticket: 'TT-301', mag: 5, kesz: 1, gyanu: 10, pontHibak: 0, konnyites: 0, nyitas: 1, ujragen: 0, proba: 1, eltolas: 1, indit: { kezzel: true, fokozat: 2, hibak: 3, konnyitesKezd: 0, kezdMs: 123456 }, kihivas: false },
  jelvenyek: { 'kulcsminta-bronz': '2026-12-15', 'teljesitve-1': 'korabban', 'teljesitve-2': '2026-12-14' }, szamlalok: { kulcsminta: 3, robot: 12 },
  latott: ['szint-1', 'szint-2', 'szint-3'], fugg: [{ t: 'szint', n: 3 }] });
const nyersV2 = f => { const o = klon(epV2()); f(o); return JSON.stringify(o); };

Deno.test('SER-00: az ép kitalált v2 (kiinduló) épként töltődik, bájtra azonos', () => {
  const a = epV2(), r = betolt(M.szerializal(a)); is(r.forras, 'ep'); eq(r.javitottMezok, []); eq(r.allas, a); v2Ervenyes(a, 'ép');
});
Deno.test('SER-05: ismeretlen jelvény- és jelenet-azonosító, HTML-injekciós id kimarad; a falon legfeljebb a 37 ismert', () => {
  globalThis.__pwned = undefined;
  const r = betolt(nyersV2(o => {
    o.jelvenyek = { 'teljesitve-1': 'korabban', 'arany-ufo': 'korabban', '<img src=x onerror="window.__pwned=1">': '2026-12-14', 'kulcsminta-arany': '2026-12-20' };
    o.latott = ['szint-1', 'jelenet-99', '<script>window.__pwned=1</script>', 'szint-2'];
    o.szamlalok = { kulcsminta: 2, ufo: 5, '<script>': 1 };
    o.fugg = [{ t: 'jelenet', id: 'jelenet-99' }, { t: 'jelenet', id: '<script>window.__pwned=1</script>' }, { t: 'jelvenyek', ids: ['arany-ufo', '<img src=x onerror="window.__pwned=1">'] }];
  }));
  is(r.forras, 'javitott');
  eq(r.allas.jelvenyek, { 'teljesitve-1': 'korabban', 'kulcsminta-arany': '2026-12-20' });
  eq(r.allas.latott, ['szint-1', 'szint-2']); eq(r.allas.szamlalok, { kulcsminta: 2 });
  eq(r.allas.fugg, []);
  for (const m of ['jelvenyek', 'latott', 'szamlalok', 'fugg']) ok(r.javitottMezok.some(x => x === m || x.startsWith(m + '.')), m);
  is(globalThis.__pwned, undefined); ok(Object.keys(r.allas.jelvenyek).length <= 37);
  v2Ervenyes(r.allas, 'SER-05');
});
Deno.test('SER-06: túl hosszú listák – ismert, egyedi elemekre vágva, a mentés újraírva ≤ 64 KB', () => {
  // 4 000 kulcsú jelvény-objektum: 37 ismert + 3 963 ismeretlen (4 000 kulcs, 256 KB alatt)
  const nagyObj = Object.fromEntries(JELVENY.map(i => [i, 'korabban']));
  for (let i = 0; i < 3963; i++) nagyObj[`ismeretlen-${i}`] = 'korabban';
  const r = betolt(nyersV2(o => { o.jelvenyek = nagyObj; }));
  is(r.forras, 'javitott'); eq(Object.keys(r.allas.jelvenyek).sort(), [...JELVENY].sort()); v2Ervenyes(r.allas, 'SER-06 obj');
  // 10 000 elemű jelvénylista (rossz típus: objektum helyett tömb) és a fugg-ben lévő listák
  const lista = Array.from({ length: 4000 }, (_, i) => JELVENY[i % 3]);
  const r2 = betolt(nyersV2(o => { o.jelvenyek = lista; }));
  is(r2.forras, 'javitott'); v2Ervenyes(r2.allas, 'SER-06 tömb');
  const r3 = betolt(nyersV2(o => { o.fugg = [{ t: 'atallas', jelvenyek: lista.map(() => 'teljesitve-1'), finale: false }, { t: 'jelvenyek', ids: lista }]; }));
  is(r3.forras, 'javitott');
  eq(r3.allas.fugg, [{ t: 'atallas', jelvenyek: ['teljesitve-1'], finale: false }, { t: 'jelvenyek', ids: [JELVENY[0], JELVENY[1], JELVENY[2]] }]);
  v2Ervenyes(r3.allas, 'SER-06 fugg lista');
  // a 256 KB feletti v2 mentés (D33, terv 5.1) nem javítható: új állás
  const tulNagy = nyersV2(o => { o.szemet = 'x'.repeat(300 * 1024); });
  is(betolt(tulNagy).forras, 'uj'); eq(betolt(tulNagy).allas, S.ujAllas(777));
  // 500 elemű jelenetlista: ismert, egyedi, a tárolt (első előfordulási) sorrendben
  const j500 = Array.from({ length: 500 }, (_, i) => i % 5 === 0 ? 'nincs-ilyen' : JELENET[(i * 3) % 7]);
  const r4 = betolt(nyersV2(o => { o.latott = j500; }));
  is(r4.forras, 'javitott');
  eq(r4.allas.latott, [...new Set(j500.filter(x => ISMERT_JELENET.has(x)))]);
  ok(r4.allas.latott.length <= 7); v2Ervenyes(r4.allas, 'SER-06 latott');
  // 500 elemű függő lista: legfeljebb 10
  const r5 = betolt(nyersV2(o => { o.fugg = Array.from({ length: 500 }, () => ({ t: 'szint', n: 2 })); }));
  ok(r5.allas.fugg.length <= 10); is(r5.forras, 'javitott'); v2Ervenyes(r5.allas, 'SER-06 fugg');
  // szamlalok 10 000 kulccsal
  const sz = Object.fromEntries(Array.from({ length: 10000 }, (_, i) => [i < 8 ? TIPUS_IDK[i] : `t${i}`, 1]));
  const r6 = betolt(nyersV2(o => { o.szamlalok = sz; }));
  eq(Object.keys(r6.allas.szamlalok).sort(), [...TIPUS_IDK].sort()); v2Ervenyes(r6.allas, 'SER-06 szamlalok');
});
Deno.test('SER-08: érvénytelen jelvénydátum → "korabban" (a jelvény megmarad); érvényes dátum változatlan', () => {
  for (const rossz of ['2026-13-45', 'x', -1, '2026-02-30', '2026-2-3', '', '2026-12-14T10:00:00Z', 20261214, null, true, [], {}, 1e300]) {
    const r = betolt(nyersV2(o => { o.jelvenyek['teljesitve-2'] = rossz; }), UJ), c = JSON.stringify(rossz);
    is(r.forras, 'javitott', c); is(r.allas.jelvenyek['teljesitve-2'], 'korabban', c);
    eq(r.allas.jelvenyek['kulcsminta-bronz'], '2026-12-15', c); is(r.allas.jelvenyek['teljesitve-1'], 'korabban', c);
    ok(!JSON.stringify(r.allas).includes('Invalid'), c); v2Ervenyes(r.allas, c);
  }
  for (const jo of ['2026-02-28', '2024-02-29', '2026-12-31']) is(betolt(nyersV2(o => { o.jelvenyek['teljesitve-2'] = jo; })).allas.jelvenyek['teljesitve-2'], jo);
  is(betolt(nyersV2(o => { o.jelvenyek['teljesitve-2'] = '2025-02-29'; })).allas.jelvenyek['teljesitve-2'], 'korabban');
});
Deno.test('SER-09: prototípus-szennyezés a beágyazott objektumokban (jelvenyek, szamlalok, munka, indit, fugg-elem)', () => {
  const nyers = nyersV2(() => {}).replace('"jelvenyek":{', '"jelvenyek":{"__proto__":{"x":1},"constructor":{"prototype":{"y":1}},')
    .replace('"szamlalok":{', '"szamlalok":{"__proto__":{"x":2},"constructor":{"prototype":{"y":2}},')
    .replace('"indit":{', '"indit":{"__proto__":{"x":3},')
    .replace('"fugg":[{', '"fugg":[{"__proto__":{"x":4},');
  ok(nyers.includes('"__proto__"'));
  const r = betolt(nyers);
  is(({}).x, undefined); is(({}).y, undefined);
  for (const [k, o] of Object.entries({ jelvenyek: r.allas.jelvenyek, szamlalok: r.allas.szamlalok, munka: r.allas.munka, indit: r.allas.munka?.indit })) {
    if (o === null || o === undefined) continue;
    is(Object.getPrototypeOf(o), Object.prototype, k); is(Object.hasOwn(o, '__proto__'), false, k); is(o.x, undefined, k); is(o.y, undefined, k);
    is(Object.hasOwn(o, 'constructor'), false, k);
  }
  for (const f of r.allas.fugg) { is(Object.hasOwn(f, '__proto__'), false); is(f.x, undefined); }
  v2Ervenyes(r.allas, 'SER-09');
  // a teljes mentés szintjén is
  const r2 = betolt('{"__proto__":{"x":1},"constructor":{"prototype":{"y":1}},' + nyersV2(() => {}).slice(1));
  is(({}).x, undefined); is(({}).y, undefined); v2Ervenyes(r2.allas, 'SER-09 felső');
});
Deno.test('SER-11: v2 az új mezők nélkül – a régi mezők megmaradnak, az új mezők alapérték, nincs atallas, nem „regi”', () => {
  const o = JSON.parse(olvas('MIG-K2')); o.v = 2;
  const r = betolt(JSON.stringify(o));
  ok(['ep', 'javitott'].includes(r.forras), r.forras);
  for (const k of ['penz', 'hirnev', 'keszek', 'eszkozok', 'ruhak', 'autok', 'ruha', 'auto', 'kovMag']) eq(r.allas[k], o[k], k);
  eq(r.allas.jelvenyek, {}); eq(r.allas.szamlalok, {}); eq(r.allas.latott, []); is(r.allas.munka, null);
  ok(r.allas.fugg.every(f => f.t !== 'atallas'));
  v2Ervenyes(r.allas, 'SER-11');
  // v2 munkával, eltolas / indit nélkül
  const o2 = JSON.parse(olvas('MIG-K4')); o2.v = 2;
  const r2 = betolt(JSON.stringify(o2));
  is(r2.allas.munka.eltolas, 0); is(r2.allas.munka.indit, null); is(r2.allas.munka.ticket, 'TT-401'); v2Ervenyes(r2.allas, 'SER-11 munka');
});
Deno.test('SER-14: függő ünneplés ismeretlen tartalommal – az ismeretlen rész kimarad, az ismert marad, a sorrend megmarad', () => {
  const r = betolt(nyersV2(o => {
    o.fugg = [{ t: 'ufo' }, { t: 'jelenet', id: 'jelenet-99' }, { t: 'jelenet', id: 'szint-2' }, { t: 'jelvenyek', ids: ['arany-ufo', 'kulcsminta-bronz'] }, { t: 'jelvenyek', ids: ['arany-ufo'] },
      { t: 'atallas', jelvenyek: ['x', 'teljesitve-1'], finale: true }, 'szöveg', null, 7, [], { t: 'szint', n: 2 }];
  }));
  is(r.forras, 'javitott');
  eq(r.allas.fugg, [{ t: 'jelenet', id: 'szint-2' }, { t: 'jelvenyek', ids: ['kulcsminta-bronz'] }, { t: 'atallas', jelvenyek: ['teljesitve-1'], finale: true }, { t: 'szint', n: 2 }]);
  ok(r.javitottMezok.some(x => x === 'fugg' || x.startsWith('fugg')));
  v2Ervenyes(r.allas, 'SER-14');
  // érvénytelen szint-szám és 12 érvényes elem
  for (const n of [0, 7, 1.5, '3', null, -1]) v2Ervenyes(betolt(nyersV2(o => { o.fugg = [{ t: 'szint', n }]; })).allas, `szint n=${JSON.stringify(n)}`);
  const sok = betolt(nyersV2(o => { o.fugg = Array.from({ length: 12 }, (_, i) => ({ t: 'jelenet', id: JELENET[i % 7] })); })).allas.fugg;
  ok(sok.length <= 10); ok(sok.length > 0); v2Ervenyes({ ...epV2(), fugg: sok }, 'SER-14 10 elem');
});

// SER-10: minden új haladás-mező × minden érvénytelen osztály, egy hiba mentésenként
const OSZTALY = [['hiányzik', undefined], ['null', null], ['szöveg', 'szöveg'], ['logikai', true], ['tömb', []], ['objektum', {}], ['negatív', -7], ['tört', 0.5], ['nagyon nagy', 1e300], ['ismeretlen id', 'ismeretlen-azonosito']];
const JO_ERTEK = { jelvenyek: [{}], szamlalok: [{}], latott: [[]], fugg: [[]], 'munka.indit': [null], 'munka.indit.kezzel': [true], 'munka.kihivas': [true] }; // ezek az osztályok maguk is érvényesek
const UTAK = ['jelvenyek', 'jelvenyek.teljesitve-2', 'szamlalok', 'szamlalok.kulcsminta', 'latott', 'fugg', 'munka.eltolas', 'munka.indit',
  'munka.indit.kezzel', 'munka.indit.fokozat', 'munka.indit.hibak', 'munka.indit.konnyitesKezd', 'munka.indit.kezdMs', 'munka.kihivas'];
Deno.test('SER-10: minden új haladás-mező × minden érvénytelen osztály (egy hiba mentésenként): mindig érvényes állapot, a többi mező megmarad', () => {
  let db = 0;
  const alap = epV2();
  for (const ut of UTAK) for (const [onev, ertek] of OSZTALY) {
    const nyers = nyersV2(o => {
      const lep = ut.split('.'); const kulcs = lep.pop(); let cel = o;
      for (const l of lep) cel = cel[l];
      if (ertek === undefined) delete cel[kulcs]; else cel[kulcs] = ertek;
    });
    const c = `${ut} × ${onev}`, r = betolt(nyers); db++;
    ok(['ep', 'javitott'].includes(r.forras), `${c}: ${r.forras}`);
    v2Ervenyes(r.allas, c);
    const jo = (JO_ERTEK[ut] ?? []).some(x => JSON.stringify(x) === JSON.stringify(ertek));
    if (ertek !== undefined && !jo) {
      is(r.forras, 'javitott', c);
      const felso = ut.split('.')[0], ido = ut.split('.').slice(0, 2).join('.');
      ok(r.javitottMezok.some(m => m === felso || m === ut || m === ido || m.startsWith(felso + '.')), `${c}: javitottMezok ${r.javitottMezok}`);
    }
    // a nem érintett felső szintű mezők változatlanok
    const felso = ut.split('.')[0];
    for (const k of Object.keys(alap)) if (k !== felso) eq(r.allas[k], alap[k], `${c}: ${k}`);
    // a munka többi része
    if (felso === 'munka') { is(r.allas.munka.ticket, 'TT-301', c); is(r.allas.munka.kesz, 1, c); }
    if (ut.startsWith('munka.indit')) is(r.allas.munka.eltolas, 1, c);
    if (ut === 'munka.eltolas') eq(r.allas.munka.indit, alap.munka.indit, c);
    if (ut === 'munka.kihivas') is(r.allas.munka.kihivas, ertek === true, c); // Mód. 1: csak a `true` kapcsol be, minden más false
    if (ut.startsWith('jelvenyek.')) { is(r.allas.jelvenyek['teljesitve-1'], 'korabban', c); is(r.allas.jelvenyek['kulcsminta-bronz'], '2026-12-15', c); }
    if (ut.startsWith('szamlalok.')) is(r.allas.szamlalok.robot, 12, c);
  }
  is(db, UTAK.length * OSZTALY.length);
});
Deno.test('SER-10: számláló határok – 10⁹ még ép, 10⁹+1 és −1 hibás (0 vagy vágott, de érvényes); jelvény-dátum helyén szám', () => {
  is(betolt(nyersV2(o => { o.szamlalok.robot = 1e9; })).forras, 'ep');
  is(betolt(nyersV2(o => { o.szamlalok.robot = 0; })).forras, 'ep');
  for (const x of [1e9 + 1, -1, 2 ** 53]) { const r = betolt(nyersV2(o => { o.szamlalok.robot = x; })); is(r.forras, 'javitott', String(x)); ok(r.allas.szamlalok.robot === undefined || egesz(r.allas.szamlalok.robot, 0, 1e9)); v2Ervenyes(r.allas, String(x)); }
  for (const e of [-1, 2, 5]) { const r = betolt(nyersV2(o => { o.munka.eltolas = e; })); is(r.forras, e === -1 ? 'ep' : 'javitott'); is(r.allas.munka.eltolas, e === -1 ? -1 : 0); }
  for (const [mezo, ok_, rossz] of [['fokozat', 3, 4], ['hibak', 1e6, 1e6 + 1], ['konnyitesKezd', 1e6, 1e6 + 1], ['kezdMs', 0, -1]]) {
    is(betolt(nyersV2(o => { o.munka.indit[mezo] = ok_; })).forras, 'ep', `${mezo} határ`);
    const r = betolt(nyersV2(o => { o.munka.indit[mezo] = rossz; })); is(r.forras, 'javitott', mezo); is(r.allas.munka.indit, null, mezo); is(r.allas.munka.eltolas, 1);
  }
  const r = betolt(nyersV2(o => { o.munka.indit.kezdMs = 2 ** 53; })); is(r.allas.munka.indit, null);
});
