// Mentés: szerializálás és az egyetlen elemző (terv 5. pont, K2, K11; v2: terv 3.1, 5.1, 5.2). A betöltés kimenete mindig érvényes állapot.
import { MAX_ERTEK, GYANU_MAX, KEZDO_PENZ } from './data/szamok.js';
import { TICKETEK } from './data/tickets.js';
import { HELYSZINEK } from './data/helyszinek.js';
import { ESZKOZOK, RUHAK, AUTOK, KEZDO_RUHA, KEZDO_AUTO } from './data/shop.js';
import { JELVENY_IDK, FELADVANY_TIPUSOK } from './data/jelvenyek.js';
import { JELENETEK } from './data/tortenet.js';
import { hashMag, hashSzoveg } from './lib/rng.js';
import { ujAllas, szint } from './state.js';
import { fuggSzoveg } from './motivacio.js';

export const KULCS = 'tolvajticket-v1';
export const ELOZO_KULCS = 'tolvajticket-v1-elozo';
export const BEALLITAS_KULCS = 'tolvajticket-beallitas';
export const MAX_MERET = 256 * 1024;
const VERZIO = 2, MAX_SZAMLALO = 1e6, MAX_SZAMLALO_V2 = 1e9, MAX_FUGG = 10;

const TICKET = Object.fromEntries(TICKETEK.map(t => [t.id, t]));
const ISMERT = { keszek: new Set(Object.keys(TICKET)), eszkozok: new Set(ESZKOZOK.map(e => e.id)), ruhak: new Set(RUHAK.map(r => r.id)), autok: new Set(AUTOK.map(a => a.id)) };
const FELSO1 = ['v', 'penz', 'hirnev', 'keszek', 'eszkozok', 'ruhak', 'autok', 'ruha', 'auto', 'munka', 'kovMag'];
const FELSO = [...FELSO1, 'jelvenyek', 'szamlalok', 'latott', 'fugg'];
const MUNKA1 = ['ticket', 'mag', 'kesz', 'gyanu', 'pontHibak', 'konnyites', 'nyitas', 'ujragen', 'proba'];
const MUNKA = [...MUNKA1, 'eltolas', 'indit', 'kihivas'];
const INDIT = ['kezzel', 'fokozat', 'hibak', 'konnyitesKezd', 'kezdMs'];
const JELVENY = new Set(JELVENY_IDK), TIPUS = new Set(FELADVANY_TIPUSOK), JELENET = new Set(JELENETEK);
const HONAP_NAPJAI = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const SZAMLALOK = ['pontHibak', 'konnyites', 'nyitas', 'ujragen', 'proba'];

const sajat = (o, k) => Object.hasOwn(o, k) ? o[k] : undefined;
const simaObjektum = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const egeszKozott = (x, a, b) => Number.isSafeInteger(x) && x >= a && x <= b;
const uint32 = x => egeszKozott(x, 0, 0xffffffff);

const rendez = (o, kulcsok) => { const ki = {}; for (const k of kulcsok) if (Object.hasOwn(o, k)) ki[k] = o[k]; return ki; };
/** Rögzített kulcssorrend (az `ujAllas` sorrendje, `"v":2` elöl, D25): az ép út oda-vissza bájtra azonos. */
export function szerializal(a) {
  const sorban = { v: VERZIO, ...rendez(a, FELSO.slice(1)) };
  if (a.munka) { sorban.munka = rendez(a.munka, MUNKA); if (a.munka.indit) sorban.munka.indit = rendez(a.munka.indit, INDIT); }
  if (Array.isArray(a.fugg)) sorban.fugg = a.fugg.map(e => JSON.parse(fuggSzoveg(e)));
  return JSON.stringify(sorban);
}

const napOk = s => {
  if (typeof s !== 'string') return false;
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); if (!m) return false;
  const e = +m[1], h = +m[2], n = +m[3];
  const szoko = e % 4 === 0 && (e % 100 !== 0 || e % 400 === 0);
  return e >= 1 && h >= 1 && h <= 12 && n >= 1 && n <= HONAP_NAPJAI[h - 1] + (h === 2 && szoko ? 1 : 0);
};

/** Olcsó verziókinyerés a nyers szövegből (csak ha a szöveg nem elemezhető vagy túl nagy): egész 3…100 → jövőbeli. Lineáris, visszalépés nélkül. */
function jovobeliVerzio(s) {
  const m = /^\s*\{[^]*?"v"\s*:\s*(-?[0-9.eE+]+)/.exec(s.slice(0, 4096));
  if (!m) return false;
  const v = Number(m[1]);
  return Number.isInteger(v) && v >= 3 && v <= 100;
}

export function vanHaladas(a) {
  return a.penz !== KEZDO_PENZ || a.hirnev > 0 || a.eszkozok.length > 0 || a.ruhak.some(r => r !== KEZDO_RUHA) || a.autok.some(r => r !== KEZDO_AUTO)
    || a.keszek.length > 0 || a.munka !== null || Object.keys(a.jelvenyek).length > 0 || Object.values(a.szamlalok).some(n => n > 0);
}

/** v1 haladás → v2 (tiszta, determinisztikus; terv 5.2/3., D7, D20, D36). A jelvények a kész küldetésekből (hírnév nem számít), mind „korabban”. */
export function migral(v1, { atallva = false } = {}) {
  const fokok = new Set();
  for (const id of v1.keszek) if (Object.hasOwn(TICKET, id)) fokok.add(TICKET[id].fok);
  const ids = new Set([...fokok].map(f => `teljesitve-${f}`));
  const finale = fokok.has(6);
  if (finale) ids.add('finale');
  const jelvenyek = {};
  for (const id of JELVENY_IDK) if (ids.has(id)) jelvenyek[id] = 'korabban';
  const sz = szint(v1.hirnev);
  const latott = JELENETEK.slice(0, sz);
  if (finale) latott.push('finale');
  const a = { v: VERZIO, penz: v1.penz, hirnev: v1.hirnev, keszek: [...v1.keszek], eszkozok: [...v1.eszkozok], ruhak: [...v1.ruhak], autok: [...v1.autok],
    ruha: v1.ruha, auto: v1.auto, munka: v1.munka ? { ...v1.munka, eltolas: 0, indit: null, kihivas: false } : null, kovMag: v1.kovMag,
    jelvenyek, szamlalok: {}, latott, fugg: [] };
  if (!atallva) a.fugg = [{ t: 'atallas', jelvenyek: Object.keys(jelvenyek).filter(k => k !== 'finale'), finale }];
  else if (!vanHaladas(a)) { a.fugg = [{ t: 'jelenet', id: 'szint-1' }]; a.latott = []; }
  return a;
}

/** A tárolt nyers szövegből érvényes állapot: { allas, forras, javitottMezok }. */
export function betolt(nyers, { ujMag, atallva = false }) {
  const ki = (forras, allas = ujAllas(ujMag)) => ({ allas, forras, javitottMezok: [] });
  if (nyers === null || nyers === undefined) return ki('nincs');
  const s = String(nyers);
  if (s.length > MAX_MERET) return ki(jovobeliVerzio(s) ? 'jovobeli' : 'uj');
  let o;
  try { o = JSON.parse(s); } catch { return ki(jovobeliVerzio(s) ? 'jovobeli' : 'uj'); }
  if (!simaObjektum(o)) return ki('uj');
  const v = sajat(o, 'v');
  if (egeszKozott(v, 3, 100)) return ki('jovobeli');
  if (v === 2) {
    const { allas, javitott } = javit(o, s, ujMag, true);
    for (const k of Object.keys(o)) if (!FELSO.includes(k)) javitott.push(k);
    return { allas, forras: javitott.length ? 'javitott' : 'ep', javitottMezok: javitott };
  }
  // minden más `v`: régi (v1) mentés – mezőnkénti javítás (K2), majd migráció (5.2)
  const { allas, javitott } = javit(o, s, ujMag, false);
  if (v !== 1) javitott.push('v');
  for (const k of Object.keys(o)) if (!FELSO1.includes(k)) javitott.push(k);
  return { allas: migral(allas, { atallva }), forras: 'regi', javitottMezok: javitott };
}

function javit(o, s, ujMag, v2) {
  const alap = ujAllas(ujMag), javitott = [];
  const mezo = (k, jo, ertek) => { if (jo) return ertek; javitott.push(k); return alap[k]; };
  const szam = k => {
    const x = sajat(o, k);
    if (Number.isSafeInteger(x) && x >= 0) { if (x > MAX_ERTEK) javitott.push(k); return Math.min(MAX_ERTEK, x); }
    javitott.push(k); return alap[k];
  };
  const lista = (k, kezdo) => {
    const x = sajat(o, k);
    if (!Array.isArray(x)) { javitott.push(k); return kezdo ? [kezdo] : []; }
    const ki = [];
    for (const e of x) if (typeof e === 'string' && ISMERT[k].has(e) && !ki.includes(e)) ki.push(e);
    if (kezdo && !ki.includes(kezdo)) ki.unshift(kezdo);
    if (ki.length !== x.length) javitott.push(k);
    return ki;
  };
  const penz = szam('penz'), hirnev = szam('hirnev');
  const keszek = lista('keszek'), eszkozok = lista('eszkozok');
  const ruhak = lista('ruhak', KEZDO_RUHA), autok = lista('autok', KEZDO_AUTO);
  const ruha = mezo('ruha', ruhak.includes(sajat(o, 'ruha')), sajat(o, 'ruha'));
  const auto = mezo('auto', autok.includes(sajat(o, 'auto')), sajat(o, 'auto'));
  const km = sajat(o, 'kovMag');
  const kovMag = uint32(km) ? km : (javitott.push('kovMag'), hashSzoveg(s));
  const munka = javitMunka(sajat(o, 'munka'), szint(hirnev), kovMag, javitott, v2);
  const allas = { v: v2 ? VERZIO : 1, penz, hirnev, keszek, eszkozok, ruhak, autok, ruha, auto, munka, kovMag };
  if (v2) {
    allas.jelvenyek = javitJelvenyek(sajat(o, 'jelvenyek'), javitott);
    allas.szamlalok = javitSzamlalok(sajat(o, 'szamlalok'), javitott);
    allas.latott = javitLatott(sajat(o, 'latott'), javitott);
    allas.fugg = javitFugg(sajat(o, 'fugg'), javitott);
  }
  return { allas, javitott };
}

// Az új (v2) mezők: hiányzó mező → alapérték hiba nélkül; érvénytelen → javítás (mezőnév a javitottMezok-ban); friss objektumba, csak ismert kulcsok.
function javitJelvenyek(x, javitott) {
  const ki = {};
  if (x === undefined) return ki;
  if (!simaObjektum(x)) { javitott.push('jelvenyek'); return ki; }
  let rossz = false;
  for (const k of Object.keys(x)) {
    if (!JELVENY.has(k)) { rossz = true; continue; }
    const d = x[k];
    if (d === 'korabban' || napOk(d)) ki[k] = d; else { ki[k] = 'korabban'; rossz = true; }
  }
  if (rossz) javitott.push('jelvenyek');
  return ki;
}

function javitSzamlalok(x, javitott) {
  const ki = {};
  if (x === undefined) return ki;
  if (!simaObjektum(x)) { javitott.push('szamlalok'); return ki; }
  let rossz = false;
  for (const k of Object.keys(x)) {
    if (!TIPUS.has(k)) { rossz = true; continue; }
    const n = x[k];
    if (egeszKozott(n, 0, MAX_SZAMLALO_V2)) ki[k] = n;
    else { rossz = true; if (Number.isSafeInteger(n) && n > MAX_SZAMLALO_V2) ki[k] = MAX_SZAMLALO_V2; }
  }
  if (rossz) javitott.push('szamlalok');
  return ki;
}

/** Ismert, egyedi elemek a tárolt sorrendben; `rossz`: volt eldobott (ismeretlen, ismétlődő, nem szöveg) elem. */
function ismertEgyedi(x, ismert) {
  const lattuk = new Set(), ki = [];
  for (const e of x) if (typeof e === 'string' && ismert.has(e) && !lattuk.has(e)) { lattuk.add(e); ki.push(e); }
  return { ki, rossz: ki.length !== x.length };
}

function javitLatott(x, javitott) {
  if (x === undefined) return [];
  if (!Array.isArray(x)) { javitott.push('latott'); return []; }
  const { ki, rossz } = ismertEgyedi(x, JELENET);
  if (rossz) javitott.push('latott');
  return ki;
}

/** Egy `fugg` elem: { elem, extra } (friss objektum; `extra`: eldobott rész volt) vagy null (ismeretlen elemtípus / hibás elem). */
function fuggElem(e) {
  if (!simaObjektum(e)) return null;
  const nKulcs = Object.keys(e).length;
  switch (sajat(e, 't')) {
    case 'szint': { const n = sajat(e, 'n'); return egeszKozott(n, 1, 6) ? { elem: { t: 'szint', n }, extra: nKulcs !== 2 } : null; }
    case 'jelenet': { const id = sajat(e, 'id'); return typeof id === 'string' && JELENET.has(id) ? { elem: { t: 'jelenet', id }, extra: nKulcs !== 2 } : null; }
    case 'jelvenyek': {
      const ids = sajat(e, 'ids'); if (!Array.isArray(ids)) return null;
      const { ki, rossz } = ismertEgyedi(ids, JELVENY);
      return ki.length ? { elem: { t: 'jelvenyek', ids: ki }, extra: rossz || nKulcs !== 2 } : null;
    }
    case 'csillagok': {
      const ids = sajat(e, 'ids'); if (!Array.isArray(ids)) return null;
      const { ki, rossz } = ismertEgyedi(ids, TIPUS);
      return ki.length ? { elem: { t: 'csillagok', ids: ki }, extra: rossz || nKulcs !== 2 } : null;
    }
    case 'atallas': {
      const js = sajat(e, 'jelvenyek'), finale = sajat(e, 'finale');
      if (!Array.isArray(js) || typeof finale !== 'boolean') return null;
      const { ki, rossz } = ismertEgyedi(js, JELVENY);
      return { elem: { t: 'atallas', jelvenyek: ki, finale }, extra: rossz || nKulcs !== 3 };
    }
    default: return null;
  }
}

function javitFugg(x, javitott) {
  if (x === undefined) return [];
  if (!Array.isArray(x)) { javitott.push('fugg'); return []; }
  const ki = []; let rossz = false;
  for (const e of x) {
    if (ki.length >= MAX_FUGG) { rossz = true; break; }
    const f = fuggElem(e);
    if (f === null) rossz = true; else { ki.push(f.elem); if (f.extra) rossz = true; }
  }
  if (rossz) javitott.push('fugg');
  return ki;
}

function javitMunka(m, sz, kovMag, javitott, v2) {
  if (m === null) return null;
  const t = simaObjektum(m) ? TICKET[sajat(m, 'ticket')] : undefined;
  if (!t || typeof sajat(m, 'ticket') !== 'string' || t.fok > sz) { javitott.push('munka'); return null; }
  const n = HELYSZINEK[t.fok].pontok.length;
  const egesz = (k, max, alapErtek = 0) => { const x = sajat(m, k); if (egeszKozott(x, 0, max)) return x; javitott.push(`munka.${k}`); return alapErtek; };
  const ki = { ticket: t.id };
  const mg = sajat(m, 'mag');
  ki.mag = uint32(mg) ? mg : (javitott.push('munka.mag'), hashMag(kovMag, TICKETEK.indexOf(t)));
  ki.kesz = egesz('kesz', n - 1);
  ki.gyanu = egesz('gyanu', GYANU_MAX);
  for (const k of SZAMLALOK) ki[k] = egesz(k, MAX_SZAMLALO);
  if (v2) { ki.eltolas = javitEltolas(sajat(m, 'eltolas'), javitott); ki.indit = javitIndit(sajat(m, 'indit'), javitott); ki.kihivas = javitKihivas(sajat(m, 'kihivas'), javitott); }
  for (const k of Object.keys(m)) if (!(v2 ? MUNKA : MUNKA1).includes(k)) javitott.push(`munka.${k}`);
  return ki;
}

function javitEltolas(x, javitott) {
  if (x === undefined) return 0;
  if (x === -1 || x === 0 || x === 1) return x === 0 ? 0 : x;
  javitott.push('munka.eltolas'); return 0;
}

/** Nagy kihívás: hiányzó (régi v2) → ki, jelzés nélkül; csak a `true` / `false` érvényes, más → ki + `munka.kihivas`. */
function javitKihivas(x, javitott) {
  if (x === undefined) return false;
  if (x === true || x === false) return x;
  javitott.push('munka.kihivas'); return false;
}

function javitIndit(x, javitott) {
  if (x === undefined || x === null) return null;
  const jo = simaObjektum(x) && typeof sajat(x, 'kezzel') === 'boolean' && egeszKozott(sajat(x, 'fokozat'), 0, 3) && egeszKozott(sajat(x, 'hibak'), 0, MAX_SZAMLALO)
    && egeszKozott(sajat(x, 'konnyitesKezd'), 0, MAX_SZAMLALO) && egeszKozott(sajat(x, 'kezdMs'), 0, Number.MAX_SAFE_INTEGER);
  if (!jo) { javitott.push('munka.indit'); return null; }
  if (Object.keys(x).length !== INDIT.length) javitott.push('munka.indit');
  return { kezzel: x.kezzel, fokozat: x.fokozat, hibak: x.hibak, konnyitesKezd: x.konnyitesKezd, kezdMs: x.kezdMs };
}

/** Beállítás külön kulcson (K10, K11); hibás érték → be/be. */
export function betoltBeallitas(nyers) {
  let o = null;
  try { o = JSON.parse(nyers); } catch { /* alapérték */ }
  const b = k => (simaObjektum(o) && typeof sajat(o, k) === 'boolean' ? o[k] : true);
  return { zene: b('zene'), felolvasas: b('felolvasas') };
}
