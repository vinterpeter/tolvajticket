// Adatkulcs (`tolvajticket-v2-adat`): elemző, vágás, törlés (terv 3.2, 3.3, 5.1, 5.4; D26, D30). Az Új játék nem törli.
// A betöltés kimenete mindig érvényes adat; friss objektumokba, csak ismert kulcsok (prototípus-szennyezés ellen).
import { nap, napEltol, ervenyesNap } from './lib/nap.js';
import { FELADVANY_TIPUSOK } from './data/jelvenyek.js';
import { ertekel, ujModell } from './modell.js';

export const ADAT_VERZIO = 1;
const MAX_MERET = 256 * 1024, MAX = 1e9, MAX_FELOLD = 1e6, SZIV_TURES = 6000, NAPI_ABLAK = 30;
const NAPI_MAX = [1000, 86400, 1000]; // küldetés, játékidő mp, Feladommal zárt (D30)
const TIPUS = new Set(FELADVANY_TIPUSOK);
const FELSO = ['v', 'atallva', 'stat', 'modell', 'napi', 'korlat', 'felold', 'zar', 'sziv'];

const simaObjektum = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const sajat = (o, k) => (Object.hasOwn(o, k) ? o[k] : undefined);
const egesz = (x, a, b) => Number.isSafeInteger(x) && x >= a && x <= b;
/** Pontosan ezek a saját kulcsok (sorrendtől függetlenül); ha nem, a mező javított (a felesleg kimarad). */
const kulcsok = (o, k) => Object.keys(o).length === k.length && k.every(x => Object.hasOwn(o, x));

export const ujAdat = () => ({ v: ADAT_VERZIO, atallva: false, stat: {}, modell: {}, napi: {}, korlat: { mod: 'ki', ertek: 0, nap: null },
  felold: { nap: null, db: 0, perc: 0 }, zar: { nap: null, utolso: false, korlat: null }, sziv: 0 });

const korlatOk = (mod, ertek) => (mod === 'ki' && ertek === 0) || (mod === 'db' && egesz(ertek, 1, 10)) || (mod === 'perc' && egesz(ertek, 10, 120) && ertek % 5 === 0);
const multNap = (x, ma) => x === null || (ervenyesNap(x) && x <= ma);

/** A tárolt nyers szövegből érvényes adat: { adat, forras: nincs|uj|ep|javitott|csakOlvas, javitottMezok }. */
export function betoltAdat(nyers, { most }) {
  const ki = forras => ({ adat: ujAdat(), forras, javitottMezok: [] });
  if (nyers === null || nyers === undefined) return ki('nincs');
  const s = String(nyers);
  if (s.length > MAX_MERET) return ki('uj');
  let o;
  try { o = JSON.parse(s); } catch { return ki('uj'); }
  if (!simaObjektum(o)) return ki('uj');
  const v = sajat(o, 'v');
  if (!Number.isInteger(v) || v < ADAT_VERZIO) return ki('uj');
  const { adat, javitott } = elemez(o, nap(most), most);
  return { adat, forras: v > ADAT_VERZIO ? 'csakOlvas' : javitott.length ? 'javitott' : 'ep', javitottMezok: javitott };
}

function elemez(o, ma, most) {
  const alap = ujAdat(), javitott = [], hiba = k => javitott.push(k);
  const a = { v: ADAT_VERZIO };
  const atallva = sajat(o, 'atallva');
  a.atallva = typeof atallva === 'boolean' ? atallva : (hiba('atallva'), false);
  a.stat = elemezStat(sajat(o, 'stat'), hiba);
  a.modell = elemezModell(sajat(o, 'modell'), hiba);
  a.napi = elemezNapi(sajat(o, 'napi'), ma, hiba);
  a.korlat = elemezKorlat(sajat(o, 'korlat'), ma, hiba) ?? alap.korlat;
  const f = sajat(o, 'felold');
  if (simaObjektum(f) && multNap(sajat(f, 'nap'), ma)) {
    if (!kulcsok(f, ['nap', 'db', 'perc'])) hiba('felold');
    const db = egesz(sajat(f, 'db'), 0, MAX_FELOLD) ? f.db : (hiba('felold.db'), 0), perc = egesz(sajat(f, 'perc'), 0, MAX_FELOLD) ? f.perc : (hiba('felold.perc'), 0);
    a.felold = { nap: f.nap, db, perc };
  } else { hiba('felold'); a.felold = alap.felold; }
  const z = sajat(o, 'zar');
  if (simaObjektum(z) && multNap(sajat(z, 'nap'), ma)) {
    if (!kulcsok(z, ['nap', 'utolso', 'korlat'])) hiba('zar');
    const utolso = typeof sajat(z, 'utolso') === 'boolean' ? z.utolso : (hiba('zar.utolso'), false);
    const k = sajat(z, 'korlat') ?? null, jo = k === null || (simaObjektum(k) && korlatOk(sajat(k, 'mod'), sajat(k, 'ertek')));
    if (!jo || (k !== null && !kulcsok(k, ['mod', 'ertek']))) hiba('zar.korlat');
    const korlat = jo && k !== null ? { mod: k.mod, ertek: k.ertek } : null;
    a.zar = { nap: z.nap, utolso, korlat };
  } else { hiba('zar'); a.zar = alap.zar; }
  const sziv = sajat(o, 'sziv');
  if (!egesz(sziv, 0, Number.MAX_SAFE_INTEGER)) { hiba('sziv'); a.sziv = 0; } else if (sziv > most + SZIV_TURES) { hiba('sziv'); a.sziv = most; } else a.sziv = sziv;
  for (const k of Object.keys(o)) if (!FELSO.includes(k)) hiba(k);
  return { adat: a, javitott };
}

const nullasSor = () => [0, 1, 2, 3].map(() => [0, 0, 0, 0, 0, 0, 0]);
const statSorOk = x => Array.isArray(x) && x.length === 4 && x.every(r => Array.isArray(r) && r.length === 7 && r.every(n => egesz(n, 0, MAX)));
function elemezStat(x, hiba) {
  const ki = {};
  if (!simaObjektum(x)) { hiba('stat'); return ki; }
  for (const t of Object.keys(x)) {
    if (!TIPUS.has(t)) { hiba('stat'); continue; }
    if (statSorOk(x[t])) ki[t] = x[t].map(r => [...r]); else { hiba(`stat.${t}`); ki[t] = nullasSor(); }
  }
  return ki;
}

function elemezModell(x, hiba) {
  const ki = {};
  if (!simaObjektum(x)) { hiba('modell'); return ki; }
  for (const t of Object.keys(x)) {
    const m = x[t];
    if (!TIPUS.has(t) || !simaObjektum(m)) { hiba('modell'); continue; }
    const e = sajat(m, 'e'), ablak = sajat(m, 'ablak');
    if (e !== -1 && e !== 0 && e !== 1) { hiba(`modell.${t}`); ki[t] = { e: 0, ablak: '' }; continue; }
    const jo = typeof ablak === 'string' && /^[TN]{0,8}$/.test(ablak);
    if (!jo || !kulcsok(m, ['e', 'ablak'])) hiba(`modell.${t}`);
    ki[t] = { e: e === 0 ? 0 : e, ablak: jo ? ablak : '' };
  }
  return ki;
}

const ablakban = (k, ma) => ervenyesNap(k) && k <= ma && k >= napEltol(ma, 1 - NAPI_ABLAK);
const napiSorOk = sor => Array.isArray(sor) && sor.length === 3 && NAPI_MAX.every((max, i) => egesz(sor[i], 0, max));
function elemezNapi(x, ma, hiba) {
  const ki = {};
  if (!simaObjektum(x)) { hiba('napi'); return ki; }
  for (const k of Object.keys(x)) {
    const sor = x[k];
    if (ervenyesNap(k) && k < napEltol(ma, 1 - NAPI_ABLAK) && napiSorOk(sor)) { hiba('napi.regi'); continue; } // ép, csak az ablakból kiesett: nem kell HIBAS-másolat
    if (!ablakban(k, ma) || !Array.isArray(sor)) { hiba('napi'); continue; }
    if (sor.length !== 3) hiba(`napi.${k}`);
    ki[k] = NAPI_MAX.map((max, i) => (egesz(sor[i], 0, max) ? sor[i] : (hiba(`napi.${k}`), 0)));
  }
  return ki;
}

function elemezKorlat(k, ma, hiba) {
  if (!simaObjektum(k) || !korlatOk(sajat(k, 'mod'), sajat(k, 'ertek'))) { hiba('korlat'); return null; }
  const n = sajat(k, 'nap'), nap_ = multNap(n, ma) ? n : (hiba('korlat.nap'), null);
  if (!kulcsok(k, ['mod', 'ertek', 'nap'])) hiba('korlat');
  return { mod: k.mod, ertek: k.ertek, nap: nap_ };
}

/** Rögzített kulcssorrend (`{"v":1,…}`); a típusok és napok a tárolt sorrendben: az ép út oda-vissza bájtra azonos. */
export function szerializalAdat(a) {
  const modell = {};
  for (const t of Object.keys(a.modell)) modell[t] = { e: a.modell[t].e, ablak: a.modell[t].ablak };
  const zk = a.zar.korlat;
  return JSON.stringify({ v: ADAT_VERZIO, atallva: a.atallva, stat: a.stat, modell, napi: a.napi,
    korlat: { mod: a.korlat.mod, ertek: a.korlat.ertek, nap: a.korlat.nap }, felold: { nap: a.felold.nap, db: a.felold.db, perc: a.felold.perc },
    zar: { nap: a.zar.nap, utolso: a.zar.utolso, korlat: zk ? { mod: zk.mod, ertek: zk.ertek } : null }, sziv: a.sziv });
}

/** A napi összesítő csak a [ma − 29, ma] naptári ablakból (minden adatíráskor); tiszta. */
export function vagNapi(adat, ma) {
  const napi = {};
  for (const k of Object.keys(adat.napi)) if (ablakban(k, ma)) napi[k] = adat.napi[k];
  return { ...adat, napi };
}

/** Adatok törlése (terv 3.3): stat, modell és a napi a mai nap kivételével; a többi mező marad. */
export function torolAdatok(adat, ma) {
  return { ...adat, stat: {}, modell: {}, napi: Object.hasOwn(adat.napi, ma) ? { [ma]: [...adat.napi[ma]] } : {} };
}

// ---------- Műveletek (terv 4.1, 4.3; interfeszek E6) ----------

const [INDIT, TISZTA, NEHEZ, AUTO, HIBAK, IDO, KONNYITES] = [0, 1, 2, 3, 4, 5, 6];
const fokozatOk = f => egesz(f, 0, 3);
const vagE = x => Math.max(0, Math.min(MAX, x));

/** A típus sorainak friss másolata (hiányzó típus: 4 × 7 nulla); `fn(sorok)` módosítja a másolatot. */
function statba(adat, tipus, fn) {
  const sorok = Object.hasOwn(adat.stat, tipus) ? adat.stat[tipus].map(r => [...r]) : nullasSor();
  fn(sorok);
  for (const r of sorok) for (let i = 0; i < r.length; i++) r[i] = vagE(r[i]);
  return { ...adat, stat: { ...adat.stat, [tipus]: sorok } };
}

/** Egy állapot-esemény rögzítése a statisztikában / modellben; tiszta (a bemenet nem módosul); a nem rögzítendő esemény → változatlan. */
export function rogzit(adat, e) {
  const t = e?.tipus;
  if (t === 'inditva') {
    if (e.kezzel !== true || !TIPUS.has(e.feladvany) || !fokozatOk(e.fokozat)) return adat;
    return statba(adat, e.feladvany, s => { s[e.fokozat][INDIT] += 1; });
  }
  if (t === 'hiba') {
    if (e.kezzel !== true || !TIPUS.has(e.feladvany) || !fokozatOk(e.fokozat)) return adat;
    return statba(adat, e.feladvany, s => { s[e.fokozat][HIBAK] += 1; if (e.konnyit === true) s[e.fokozat][KONNYITES] += 1; });
  }
  if (t !== 'pontKesz' && t !== 'siker' && t !== 'menekult') return adat;
  const a = e.automata;
  if (a && TIPUS.has(a.feladvany) && fokozatOk(a.fokozat)) return statba(adat, a.feladvany, s => { s[a.fokozat][AUTO] += 1; });
  const k = e.kimenet;
  if (!k || !TIPUS.has(k.feladvany) || !fokozatOk(k.fokozat) || !fokozatOk(k.kezdoFokozat) || (k.kimenet !== 'tiszta' && k.kimenet !== 'nehez')) return adat;
  const szam = x => (Number.isSafeInteger(x) && x > 0 ? x : 0);
  const uj = statba(adat, k.feladvany, s => {
    const sor = s[k.fokozat];
    sor[k.kimenet === 'tiszta' ? TISZTA : NEHEZ] += 1;
    sor[IDO] += szam(k.ido_mp);
    if (k.fokozat !== k.kezdoFokozat) { // fokozatváltás (könnyítés): az indítás, a hibák és a könnyítések a sikeres sorra kerülnek
      const kezdo = s[k.kezdoFokozat];
      for (const [i, n] of [[INDIT, 1], [HIBAK, szam(k.hibak)], [KONNYITES, szam(k.konnyitesek)]]) { const at = Math.min(n, kezdo[i]); kezdo[i] -= at; sor[i] += at; } // csak ami ott van
    }
    sor[INDIT] = Math.max(sor[INDIT], sor[TISZTA] + sor[NEHEZ]);
  });
  if (k.modellbe !== true) return uj;
  const elozo = Object.hasOwn(adat.modell, k.feladvany) ? adat.modell[k.feladvany] : ujModell();
  return { ...uj, modell: { ...adat.modell, [k.feladvany]: ertekel(elozo, k.kimenet === 'tiszta' ? 'T' : 'N') } };
}

/** Félbehagyott indítások egy sorból (kijelzéshez; D44). */
export const felbe = sor => Math.max(0, sor[INDIT] - sor[TISZTA] - sor[NEHEZ]);
