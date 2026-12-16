// Mentés: szerializálás és az egyetlen elemző (terv 5. pont, K2, K11). A betöltés kimenete mindig érvényes állapot.
import { MAX_ERTEK, GYANU_MAX } from './data/szamok.js';
import { TICKETEK } from './data/tickets.js';
import { HELYSZINEK } from './data/helyszinek.js';
import { ESZKOZOK, RUHAK, AUTOK, KEZDO_RUHA, KEZDO_AUTO } from './data/shop.js';
import { hashMag, hashSzoveg } from './lib/rng.js';
import { ujAllas, szint } from './state.js';

export const KULCS = 'tolvajticket-v1';
export const ELOZO_KULCS = 'tolvajticket-v1-elozo';
export const BEALLITAS_KULCS = 'tolvajticket-beallitas';
export const MAX_MERET = 256 * 1024;
const VERZIO = 1, MAX_SZAMLALO = 1e6;

const TICKET = Object.fromEntries(TICKETEK.map(t => [t.id, t]));
const ISMERT = { keszek: new Set(Object.keys(TICKET)), eszkozok: new Set(ESZKOZOK.map(e => e.id)), ruhak: new Set(RUHAK.map(r => r.id)), autok: new Set(AUTOK.map(a => a.id)) };
const FELSO = ['v', 'penz', 'hirnev', 'keszek', 'eszkozok', 'ruhak', 'autok', 'ruha', 'auto', 'munka', 'kovMag'];
const MUNKA = ['ticket', 'mag', 'kesz', 'gyanu', 'pontHibak', 'konnyites', 'nyitas', 'ujragen', 'proba'];
const SZAMLALOK = ['pontHibak', 'konnyites', 'nyitas', 'ujragen', 'proba'];

const sajat = (o, k) => Object.hasOwn(o, k) ? o[k] : undefined;
const simaObjektum = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const egeszKozott = (x, a, b) => Number.isSafeInteger(x) && x >= a && x <= b;
const uint32 = x => egeszKozott(x, 0, 0xffffffff);

export const szerializal = a => JSON.stringify(a);

/** Olcsó verziókinyerés a nyers szövegből (a méret- és elemzéshibától függetlenül): egész 2…100 → jövőbeli. */
function jovobeliVerzio(s) {
  const m = /^\s*\{[^]*?"v"\s*:\s*(-?[0-9.eE+]+)/.exec(s.slice(0, 4096));
  if (!m) return false;
  const v = Number(m[1]);
  return Number.isInteger(v) && v >= 2 && v <= 100;
}

/** A tárolt nyers szövegből érvényes állapot: { allas, forras, javitottMezok }. */
export function betolt(nyers, { ujMag }) {
  if (nyers === null || nyers === undefined) return { allas: ujAllas(ujMag), forras: 'nincs', javitottMezok: [] };
  const s = String(nyers);
  if (jovobeliVerzio(s)) return { allas: ujAllas(ujMag), forras: 'jovobeli', javitottMezok: [] };
  if (s.length > MAX_MERET) return { allas: ujAllas(ujMag), forras: 'uj', javitottMezok: [] };
  let o;
  try { o = JSON.parse(s); } catch { return { allas: ujAllas(ujMag), forras: 'uj', javitottMezok: [] }; }
  if (!simaObjektum(o)) return { allas: ujAllas(ujMag), forras: 'uj', javitottMezok: [] };
  const v = sajat(o, 'v');
  if (egeszKozott(v, 2, 100)) return { allas: ujAllas(ujMag), forras: 'jovobeli', javitottMezok: [] };
  // v = 1: ép út; minden más: v0-ként migráció = mezőnkénti javítás (MIGRACIOK[0])
  const { allas, javitott } = javit(o, s, ujMag);
  if (v !== VERZIO) javitott.push('v');
  for (const k of Object.keys(o)) if (!FELSO.includes(k)) javitott.push(k);
  return { allas, forras: javitott.length ? 'javitott' : 'ep', javitottMezok: javitott };
}

function javit(o, s, ujMag) {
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
  const munka = javitMunka(sajat(o, 'munka'), szint(hirnev), kovMag, javitott);
  return { allas: { v: VERZIO, penz, hirnev, keszek, eszkozok, ruhak, autok, ruha, auto, munka, kovMag }, javitott };
}

function javitMunka(m, sz, kovMag, javitott) {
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
  for (const k of Object.keys(m)) if (!MUNKA.includes(k)) javitott.push(`munka.${k}`);
  return ki;
}

/** Beállítás külön kulcson (K10, K11); hibás érték → be/be. */
export function betoltBeallitas(nyers) {
  let o = null;
  try { o = JSON.parse(nyers); } catch { /* alapérték */ }
  const b = k => (simaObjektum(o) && typeof sajat(o, k) === 'boolean' ? o[k] : true);
  return { zene: b('zene'), felolvasas: b('felolvasas') };
}
