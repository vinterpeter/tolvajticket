// A játékállás tiszta átmenetei (terv 3. pont). Minden átmenet: (allas, bemenet) → { allas, esemenyek, hiba }.
// Elutasított lépésnél az állás változatlan (ugyanaz az objektum) és `hiba` jelzi az okot.
import { KEZDO_PENZ, SZINTKUSZOB, MAX_SZINT, MAX_ERTEK, GYANU_MAX, FOKOK, KONNYITES_HIBANKENT } from './data/szamok.js';
import { TICKETEK } from './data/tickets.js';
import { HELYSZINEK, zsakmanyIndex } from './data/helyszinek.js';
import { TETEL, KEZDO_RUHA, KEZDO_AUTO } from './data/shop.js';
import { hashMag } from './lib/rng.js';
import { ft, szintTol } from './lib/magyar.js';
import { eszkozAllapot, pontNehezseg, vegsoFokozat } from './nehezseg.js';

export const TICKET_IDK = TICKETEK.map(t => t.id);
const TICKET = Object.fromEntries(TICKETEK.map(t => [t.id, t]));
const MAX_SZAMLALO = 1e6;
const vag = x => Math.min(MAX_ERTEK, x);
const lep1 = x => Math.min(MAX_SZAMLALO, x + 1);
const elutasit = (allas, hiba, extra = {}) => ({ allas, esemenyek: [], hiba, ...extra });
const LISTA = { eszkoz: 'eszkozok', ruha: 'ruhak', auto: 'autok' };

export function ujAllas(mag) {
  return { v: 2, penz: KEZDO_PENZ, hirnev: 0, keszek: [], eszkozok: [], ruhak: [KEZDO_RUHA], autok: [KEZDO_AUTO],
    ruha: KEZDO_RUHA, auto: KEZDO_AUTO, munka: null, kovMag: mag >>> 0,
    jelvenyek: {}, szamlalok: {}, latott: [], fugg: [{ t: 'jelenet', id: 'szint-1' }] };
}

export function szint(hirnev) {
  let sz = 1;
  for (let i = 1; i < MAX_SZINT; i++) if (hirnev >= SZINTKUSZOB[i]) sz = i + 1;
  return sz;
}

export const riasztas = a => !!a.munka && a.munka.gyanu >= GYANU_MAX;
const pontok = a => HELYSZINEK[TICKET[a.munka.ticket].fok].pontok;

/** A nyitott pont indexe: riasztásnál a menekülés, különben az első nem kész pont; munka nélkül null. */
export function nyitottPont(a) {
  if (!a.munka) return null;
  return riasztas(a) ? pontok(a).length - 1 : a.munka.kesz;
}

/** Jutalom az alapértékből, egyszer kerekítve (K1, K5). */
export function jutalom(fok, ujra, riasztasUtan) {
  const sz = (ujra ? 0.5 : 1) * (riasztasUtan ? 0.5 : 1);
  return { penz: Math.ceil((FOKOK[fok].jutalom * sz) / 100) * 100, hirnev: Math.ceil(FOKOK[fok].hirnev * sz) };
}

// ---------- Ticketek ----------

export function ticketNezet(a, id) {
  const t = TICKET[id];
  const fok = t.fok, sz = szint(a.hirnev);
  const lakat = fok > sz, ujra = a.keszek.includes(id);
  const eszkozok = [];
  for (const p of HELYSZINEK[fok].pontok) {
    if (p.eszkozFajta !== 'kotelezo' && p.eszkozFajta !== 'nagyonNehez') continue;
    if (eszkozok.some(e => e.id === p.alap)) continue;
    const tetel = TETEL[p.alap];
    eszkozok.push({ id: p.alap, nev: tetel.nev, ar: tetel.ar, megvan: eszkozAllapot(p, a.eszkozok).alap,
      fajta: p.eszkozFajta === 'kotelezo' ? 'kotelezo' : 'ajanlott' });
  }
  const kell = eszkozok.filter(e => e.fajta === 'kotelezo' && !e.megvan)
    .map(e => ({ id: e.id, szoveg: `Kell: ${e.nev} – a boltban ${ft(e.ar)}` }));
  const ok = lakat ? 'lakat' : a.munka ? 'folyamatban' : kell.length ? 'eszkoz' : null;
  return { ...t, csillag: FOKOK[fok].csillag, lakat, szintTol: lakat ? szintTol(fok) : null, ujra,
    jutalom: jutalom(fok, ujra, false), eszkozok, kell, elfogadhato: ok === null, ok };
}

export function elfogad(a, id) {
  if (!TICKET[id]) return elutasit(a, 'ismeretlen');
  const n = ticketNezet(a, id);
  if (!n.elfogadhato) return elutasit(a, n.ok);
  const munka = { ticket: id, mag: a.kovMag, kesz: 0, gyanu: 0, pontHibak: 0, konnyites: 0, nyitas: 0, ujragen: 0, proba: 0, eltolas: 0, indit: null };
  return { allas: { ...a, munka, kovMag: (a.kovMag + 1) >>> 0 }, esemenyek: [{ tipus: 'elfogadva', ticket: id }] };
}

export function feladom(a) {
  if (!a.munka) return elutasit(a, 'nincsMunka');
  if (riasztas(a)) return elutasit(a, 'riasztas');
  return { allas: { ...a, munka: null }, esemenyek: [{ tipus: 'feladva', ticket: a.munka.ticket }] };
}

// ---------- Pontok ----------

export function pontNezet(a) {
  if (!a.munka) return [];
  const fok = TICKET[a.munka.ticket].fok, ps = pontok(a), ny = nyitottPont(a), r = riasztas(a);
  return ps.map((p, i) => {
    const n = pontNehezseg(fok, p, a.eszkozok);
    const alap = { id: p.id, nev: p.nev, minijatek: p.minijatek, zsakmany: p.zsakmany, menekules: p.menekules,
      gyanuSzorzo: n.gyanuSzorzo, automata: n.automata, kell: null, elobb: null, ok: null,
      fokozat: vegsoFokozat(n.kiindulo, 0, i === ny ? a.munka.konnyites : 0, false) };
    if (i < a.munka.kesz) return { ...alap, allapot: 'kesz' };
    if (r && i !== ny) return { ...alap, allapot: 'zart', ok: 'riasztas' };
    if (i > ny) return { ...alap, allapot: 'zart', ok: 'sorrend', elobb: ps[a.munka.kesz].nev };
    if (n.zart) return { ...alap, allapot: 'zart', ok: 'eszkoz', kell: n.kell };
    return { ...alap, allapot: 'nyitott' };
  });
}

function futasAdat(a, i, kezzel) {
  const m = a.munka, p = pontok(a)[i];
  const n = pontNehezseg(TICKET[m.ticket].fok, p, a.eszkozok);
  return {
    pontIndex: i, nyitas: m.nyitas, proba: m.proba, tipus: p.minijatek,
    fokozat: vegsoFokozat(n.kiindulo, 0, m.konnyites, false),
    mag: hashMag(m.mag, i, m.nyitas, m.ujragen),
    elozoMag: m.nyitas > 1 ? hashMag(m.mag, i, m.nyitas - 1, m.ujragen) : null,
    automata: n.automata && !kezzel,
    opciok: p.minijatek === 'zoldhullam' ? { lampaIdo: TETEL[a.auto].lampaIdo } : {},
  };
}

/** Minijáték indítása a nyitott ponton: `nyitas++`, a futás adatai a futtatónak. */
export function pontNyit(a, pontIndex, { kezzel = false } = {}) {
  if (!a.munka) return elutasit(a, 'nincsMunka');
  const pn = pontNezet(a)[pontIndex];
  if (!pn || pn.allapot !== 'nyitott') return elutasit(a, 'zart', { ok: pn?.ok ?? null });
  const allas = { ...a, munka: { ...a.munka, nyitas: lep1(a.munka.nyitas) } };
  return { allas, esemenyek: [], futas: futasAdat(allas, pontIndex, kezzel) };
}

/** Egy ellenőrzött próbálkozás eredménye; csak az aktuális futás aktuális jelzése hat. */
export function probalkozas(a, { pontIndex, nyitas, proba, siker }) {
  if (!a.munka) return elutasit(a, 'nincsMunka', { kovetkezo: { folytat: false } });
  const m0 = a.munka;
  if (pontIndex !== nyitottPont(a) || nyitas !== m0.nyitas || proba !== m0.proba) return elutasit(a, 'elavult', { kovetkezo: { folytat: false } });
  const fok = TICKET[m0.ticket].fok, p = pontok(a)[pontIndex];
  const n = pontNehezseg(fok, p, a.eszkozok);
  if (n.zart) return elutasit(a, 'zart', { kovetkezo: { folytat: false } });
  const m = { ...m0, proba: lep1(m0.proba) };
  const tovabb = allas => { const f = futasAdat(allas, pontIndex, false); return { folytat: true, fokozat: f.fokozat, mag: f.mag, proba: allas.munka.proba }; };

  if (p.menekules) {
    if (siker) return befejez(a);
    const allas = { ...a, munka: { ...m, konnyites: lep1(m.konnyites), ujragen: lep1(m.ujragen) } };
    return { allas, esemenyek: [{ tipus: 'hiba', pont: p.id }], kovetkezo: tovabb(allas) };
  }
  if (siker) {
    const allas = { ...a, munka: { ...m, kesz: m.kesz + 1, pontHibak: 0, konnyites: 0 } };
    return { allas, esemenyek: [{ tipus: 'pontKesz', pont: p.id }], kovetkezo: { folytat: false, proba: m.proba } };
  }
  const ruhaGyanu = TETEL[a.ruha].gyanu;
  const gyanu = Math.min(GYANU_MAX, m.gyanu + ruhaGyanu * n.gyanuSzorzo);
  const pontHibak = lep1(m.pontHibak);
  const konnyit = pontHibak % KONNYITES_HIBANKENT === 0;
  let uj = { ...m, gyanu, pontHibak, konnyites: konnyit ? lep1(m.konnyites) : m.konnyites, ujragen: konnyit ? lep1(m.ujragen) : m.ujragen };
  const esemenyek = [{ tipus: 'hiba', pont: p.id, gyanu }];
  if (gyanu >= GYANU_MAX) {
    uj = { ...uj, pontHibak: 0, konnyites: 0 };
    esemenyek.push({ tipus: 'riasztas' });
    return { allas: { ...a, munka: uj }, esemenyek, kovetkezo: { folytat: false, proba: uj.proba } };
  }
  const allas = { ...a, munka: uj };
  return { allas, esemenyek, kovetkezo: tovabb(allas) };
}

/** A menekülés sikere: jutalom (vagy semmi), Kész, a munka vége – egyetlen átmenetben. */
function befejez(a) {
  const m = a.munka, t = TICKET[m.ticket], fok = t.fok;
  const r = riasztas(a), zsakmany = m.kesz > zsakmanyIndex(fok);
  if (r && !zsakmany) {
    return { allas: { ...a, munka: null }, esemenyek: [{ tipus: 'menekult', ticket: t.id, jutalom: null }], kovetkezo: { folytat: false } };
  }
  const j = jutalom(fok, a.keszek.includes(t.id), r);
  const elotte = szint(a.hirnev);
  const allas = { ...a, munka: null, penz: vag(a.penz + j.penz), hirnev: vag(a.hirnev + j.hirnev),
    keszek: a.keszek.includes(t.id) ? a.keszek : [...a.keszek, t.id] };
  const esemenyek = [{ tipus: 'siker', ticket: t.id, jutalom: j, riasztasUtan: r }];
  const utana = szint(allas.hirnev);
  if (utana > elotte) esemenyek.push({ tipus: 'szintlepes', szint: utana });
  return { allas, esemenyek, kovetkezo: { folytat: false } };
}

// ---------- Bolt, ruhatár, garázs ----------

const megvan = (a, t) => a[LISTA[t.fajta]].includes(t.id);

export function boltNezet(a, id) {
  const t = TETEL[id];
  if (!t) return null;
  const van = megvan(a, t);
  return { ...t, megvan: van, hiany: van ? 0 : Math.max(0, t.ar - a.penz), megveheto: !van && a.penz >= t.ar };
}

export function vasarol(a, id) {
  const t = TETEL[id];
  if (!t) return elutasit(a, 'ismeretlen');
  if (megvan(a, t)) return elutasit(a, 'megvan');
  if (a.penz < t.ar) return elutasit(a, 'nincsPenz', { hiany: t.ar - a.penz });
  const lista = LISTA[t.fajta];
  return { allas: { ...a, penz: a.penz - t.ar, [lista]: [...a[lista], id] }, esemenyek: [{ tipus: 'vasarlas', tetel: id }] };
}

export function felvesz(a, ruhaId) {
  if (!a.ruhak.includes(ruhaId)) return elutasit(a, 'nincsMeg');
  return { allas: { ...a, ruha: ruhaId }, esemenyek: [] };
}

export function valaszt(a, autoId) {
  if (!a.autok.includes(autoId)) return elutasit(a, 'nincsMeg');
  return { allas: { ...a, auto: autoId }, esemenyek: [] };
}
