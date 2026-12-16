// A játékállás tiszta átmenetei (terv 3. pont). Minden átmenet: (allas, bemenet) → { allas, esemenyek, hiba }.
// Elutasított lépésnél az állás változatlan (ugyanaz az objektum) és `hiba` jelzi az okot.
import { KEZDO_PENZ, SZINTKUSZOB, MAX_SZINT, MAX_ERTEK, GYANU_MAX, FOKOK, KONNYITES_HIBANKENT } from './data/szamok.js';
import { TICKETEK } from './data/tickets.js';
import { HELYSZINEK, zsakmanyIndex } from './data/helyszinek.js';
import { TETEL, KEZDO_RUHA, KEZDO_AUTO } from './data/shop.js';
import { hashMag } from './lib/rng.js';
import { ft, szintTol } from './lib/magyar.js';
import { eszkozAllapot, pontNehezseg, vegsoFokozat } from './nehezseg.js';
import { ujJelvenyek, unnepSor, nyugtaz as fuggNyugtaz, fuggSzoveg } from './motivacio.js';
import { FELADVANY_TIPUSOK } from './data/jelvenyek.js';
import { kimenet } from './kimenet.js';
import { nap } from './lib/nap.js';

export const TICKET_IDK = TICKETEK.map(t => t.id);
const TICKET = Object.fromEntries(TICKETEK.map(t => [t.id, t]));
const MAX_SZAMLALO = 1e6;
const vag = x => Math.min(MAX_ERTEK, x);
const lep1 = x => Math.min(MAX_SZAMLALO, x + 1);
const elutasit = (allas, hiba, extra = {}) => ({ allas, esemenyek: [], hiba, ...extra });
const LISTA = { eszkoz: 'eszkozok', ruha: 'ruhak', auto: 'autok' };
const MAX_FUGG = 10;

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

/** Elfogadás; `kihivas`: Nagy kihívás (csak a `true` kapcsol be), a küldetés végéig tart (D48). */
export function elfogad(a, id, { kihivas = false } = {}) {
  if (!TICKET[id]) return elutasit(a, 'ismeretlen');
  const n = ticketNezet(a, id);
  if (!n.elfogadhato) return elutasit(a, n.ok);
  const munka = { ticket: id, mag: a.kovMag, kesz: 0, gyanu: 0, pontHibak: 0, konnyites: 0, nyitas: 0, ujragen: 0, proba: 0, eltolas: 0, indit: null,
    kihivas: kihivas === true };
  return { allas: { ...a, munka, kovMag: (a.kovMag + 1) >>> 0 }, esemenyek: [{ tipus: 'elfogadva', ticket: id }] };
}

/** Feladom: a futó indítás félbe (nem írunk róla), a küldetés közbeni jelvények megmaradnak. A `most` a hívók egységessége miatt. */
export function feladom(a, _opc = {}) {
  if (!a.munka) return elutasit(a, 'nincsMunka');
  if (riasztas(a)) return elutasit(a, 'riasztas');
  return { allas: { ...a, munka: null, fugg: vagFugg(unnepSor(a.fugg, {})) }, esemenyek: [{ tipus: 'feladva', ticket: a.munka.ticket }] };
}

// ---------- Ünneplési sor ----------

/** Legfeljebb 10 elem: a legrégebbi nem-átállás elemek esnek ki (az átállás nem veszhet el). */
function vagFugg(fugg) {
  const ki = [...fugg];
  for (let i = 0; ki.length > MAX_FUGG && i < ki.length;) if (ki[i].t === 'atallas') i++; else ki.splice(i, 1);
  return ki.length > MAX_FUGG ? ki.slice(-MAX_FUGG) : ki;
}

/** Az új jelvények a sor küldetés közbeni `jelvenyek` elemébe (ha az az utolsó, ismétlés nélkül bele, különben új elem a végén). */
function jelvenybe(fugg, ids) {
  if (!ids.length) return fugg;
  const utolso = fugg.at(-1);
  if (utolso?.t === 'jelvenyek') return [...fugg.slice(0, -1), { t: 'jelvenyek', ids: [...utolso.ids, ...ids.filter(x => !utolso.ids.includes(x))] }];
  return vagFugg([...fugg, { t: 'jelvenyek', ids }]);
}

/** Az új csillagok a sor `csillagok` elemébe (ha van ilyen elem, ismétlés nélkül bele, különben új elem a végén). */
function csillagba(fugg, ids) {
  if (!ids.length) return fugg;
  const i = fugg.findIndex(x => x.t === 'csillagok');
  if (i < 0) return vagFugg([...fugg, { t: 'csillagok', ids }]);
  const ki = [...fugg];
  ki[i] = { t: 'csillagok', ids: [...fugg[i].ids, ...ids.filter(x => !fugg[i].ids.includes(x))] };
  return ki;
}

/** Adatok törlése: a függő „Új csillag” elemek kiesnek (a Fejlődésem csillagai is törlődnek); változás nélkül ugyanaz az objektum. */
export function csillagEldob(a) {
  if (!Array.isArray(a.fugg) || !a.fugg.some(x => x.t === 'csillagok')) return { allas: a, esemenyek: [] };
  return { allas: { ...a, fugg: a.fugg.filter(x => x.t !== 'csillagok') }, esemenyek: [] };
}

/** A sor fejének nyugtázása (kanonikus összevetés); a jelenet a `latott` végére kerül. Más elemre (dupla érintés, másik fül): elavult. */
export function nyugtaz(a, elem) {
  if (!a.fugg?.length || fuggSzoveg(a.fugg[0]) !== fuggSzoveg(elem)) return elutasit(a, 'elavult');
  const fej = a.fugg[0];
  const latott = fej.t === 'jelenet' && !a.latott.includes(fej.id) ? [...a.latott, fej.id] : a.latott;
  return { allas: { ...a, fugg: fuggNyugtaz(a.fugg), latott }, esemenyek: [] };
}

// ---------- Pontok ----------

export function pontNezet(a) {
  if (!a.munka) return [];
  const fok = TICKET[a.munka.ticket].fok, ps = pontok(a), ny = nyitottPont(a), r = riasztas(a);
  return ps.map((p, i) => {
    const n = pontNehezseg(fok, p, a.eszkozok), nyitott = i === ny;
    const alap = { id: p.id, nev: p.nev, minijatek: p.minijatek, zsakmany: p.zsakmany, menekules: p.menekules,
      gyanuSzorzo: n.gyanuSzorzo, automata: n.automata, kell: null, elobb: null, ok: null,
      fokozat: vegsoFokozat(n.kiindulo, nyitott ? eltolasOf(a.munka) : 0, nyitott ? a.munka.konnyites : 0, n.nagyonNehez) };
    if (i < a.munka.kesz) return { ...alap, allapot: 'kesz' };
    if (r && i !== ny) return { ...alap, allapot: 'zart', ok: 'riasztas' };
    if (i > ny) return { ...alap, allapot: 'zart', ok: 'sorrend', elobb: ps[a.munka.kesz].nev };
    if (n.zart) return { ...alap, allapot: 'zart', ok: 'eszkoz', kell: n.kell };
    return { ...alap, allapot: 'nyitott' };
  });
}

/** A nyitott pont eltolása: a modell eltolása, Nagy kihívásnál +1 (a nagyon nehéz pontra a `vegsoFokozat` egyiket sem alkalmazza). */
const eltolasOf = m => (m.eltolas ?? 0) + (m.kihivas === true ? 1 : 0);

/**
 * Látszik-e a Nagy kihívás kapcsoló: a küldetés helyszínének van olyan feladványos, nem „nagyon nehéz” pontja, amelyre
 * min(3, max(0, kiindulo + e)) < 3 (e: a típus eltolása; könnyítés nélkül). A zárt (kötelező eszköz nélküli) pont is számít.
 */
export function kihivasLathato(a, id, eltolasok = {}) {
  const t = TICKET[id];
  if (!t) return false;
  const eszk = Array.isArray(a?.eszkozok) ? a.eszkozok : [];
  return HELYSZINEK[t.fok].pontok.some(p => {
    if (!p.minijatek) return false;
    const { alap } = eszkozAllapot(p, eszk);
    if (p.eszkozFajta === 'nagyonNehez' && !alap) return false;
    let k = FOKOK[t.fok].alapFokozat;
    if (p.eszkozFajta === 'nelkul' && !alap) k += 1;
    k = Math.min(3, k);
    const e = eltolasok && Object.hasOwn(eltolasok, p.minijatek) && (eltolasok[p.minijatek] === 1 || eltolasok[p.minijatek] === -1) ? eltolasok[p.minijatek] : 0;
    return Math.min(3, Math.max(0, k + e)) < 3;
  });
}

function futasAdat(a, i, kezzel) {
  const m = a.munka, p = pontok(a)[i];
  const n = pontNehezseg(TICKET[m.ticket].fok, p, a.eszkozok);
  return {
    pontIndex: i, nyitas: m.nyitas, proba: m.proba, tipus: p.minijatek,
    fokozat: vegsoFokozat(n.kiindulo, eltolasOf(m), m.konnyites, n.nagyonNehez),
    mag: hashMag(m.mag, i, m.nyitas, m.ujragen),
    elozoMag: m.nyitas > 1 ? hashMag(m.mag, i, m.nyitas - 1, m.ujragen) : null,
    automata: n.automata && !kezzel,
    opciok: p.minijatek === 'zoldhullam' ? { lampaIdo: TETEL[a.auto].lampaIdo } : {},
  };
}

/**
 * Minijáték indítása a nyitott ponton: `nyitas++`, a pont típusának eltolása (a modell `e`-je), új indítás (`munka.indit`, `inditva`
 * esemény; az előző indítás félbe), a futás adatai a futtatónak. Feladvány nélküli pontnál nincs indítás.
 */
export function pontNyit(a, pontIndex, { kezzel = false, eltolasok = {}, most = 0 } = {}) {
  if (!a.munka) return elutasit(a, 'nincsMunka');
  const pn = pontNezet(a)[pontIndex];
  if (!pn || pn.allapot !== 'nyitott') return elutasit(a, 'zart', { ok: pn?.ok ?? null });
  const tipus = pontok(a)[pontIndex].minijatek;
  const e = tipus && eltolasok && Object.hasOwn(eltolasok, tipus) ? eltolasok[tipus] : 0;
  const munka = { ...a.munka, nyitas: lep1(a.munka.nyitas), eltolas: e === 1 || e === -1 ? e : 0, indit: null };
  const futas = futasAdat({ ...a, munka }, pontIndex, kezzel);
  if (!futas.tipus) return { allas: { ...a, munka }, esemenyek: [], futas };
  const indit = { kezzel: !futas.automata, fokozat: futas.fokozat, hibak: 0, konnyitesKezd: munka.konnyites, kezdMs: most };
  return { allas: { ...a, munka: { ...munka, indit } }, esemenyek: [{ tipus: 'inditva', feladvany: tipus, fokozat: futas.fokozat, kezzel: indit.kezzel }], futas };
}

/**
 * A sikeres feladvány-futás vége: kézi indításnál a kimenet és a jelvény (kezisiker / lámpás zöld hullám), automatánál az automata
 * mező; indítás nélkül (régi mentés) semmi. Visszaad: { mezo (a siker-eseménybe), haladas (jelvények, számlálók, fugg), ids }.
 */
function futasVege(a, m, p, fokozat, nagyonNehez, most, elotte) {
  const ind = m.indit, feladvany = p.minijatek;
  if (!ind || !feladvany) return { mezo: {}, haladas: a, ids: [], csillagIds: [] };
  if (!ind.kezzel) return { mezo: { automata: { feladvany, fokozat } }, haladas: a, ids: [], csillagIds: [] };
  const k = kimenet({ siker: true, hibak: ind.hibak, konnyitettKezdes: ind.konnyitesKezd > 0, konnyitesKozben: m.konnyites > ind.konnyitesKezd,
    ms: most - ind.kezdMs, fokozat });
  const mezo = { kimenet: { feladvany, kezdoFokozat: ind.fokozat, fokozat, kimenet: k.kimenet, hibak: ind.hibak,
    konnyitesek: Math.max(0, m.konnyites - ind.konnyitesKezd), ido_mp: k.ido_mp, modellbe: !nagyonNehez && !p.menekules && m.kihivas !== true } };
  const e = p.menekules ? { t: 'zoldhullam', lampas: true, fokozat } : { t: 'kezisiker', tipus: feladvany, fokozat };
  const { haladas, ujak } = ujJelvenyek(a, e, nap(most));
  const csillagIds = k.kimenet === 'tiszta' && ujCsillag(elotte, fokozat) && FELADVANY_TIPUSOK.includes(feladvany) ? [feladvany] : [];
  return { mezo, haladas: { ...haladas, fugg: csillagba(jelvenybe(haladas.fugg, ujak), csillagIds) }, ids: ujak, csillagIds };
}
const jelvenyEsemeny = ids => (ids.length ? [{ tipus: 'jelveny', ids }] : []);
const csillagEsemeny = ids => (ids.length ? [{ tipus: 'csillag', ids }] : []);

/**
 * Új csillag (D49): a tiszta kézi kimenet a hívás előtti Fejlődésem-állapothoz (`elotte`: { csillag, gyakorlod }) képest új csillagot ad, vagy
 * a „Gyakorlod” állapotot „Már tudod”-ra váltja. Hiányzó / érvénytelen `elotte` mellett nincs elem.
 */
function ujCsillag(elotte, fokozat) {
  if (!elotte || !Number.isInteger(elotte.csillag) || elotte.csillag < 0 || elotte.csillag > 4 || typeof elotte.gyakorlod !== 'boolean') return false;
  const uj = Math.max(elotte.gyakorlod ? 0 : elotte.csillag, fokozat + 1);
  return uj > elotte.csillag || elotte.gyakorlod;
}

/** Egy ellenőrzött próbálkozás eredménye; csak az aktuális futás aktuális jelzése hat. */
export function probalkozas(a, { pontIndex, nyitas, proba, siker, most = 0, csillag = null }) {
  if (!a.munka) return elutasit(a, 'nincsMunka', { kovetkezo: { folytat: false } });
  const m0 = a.munka;
  if (pontIndex !== nyitottPont(a) || nyitas !== m0.nyitas || proba !== m0.proba) return elutasit(a, 'elavult', { kovetkezo: { folytat: false } });
  const fok = TICKET[m0.ticket].fok, p = pontok(a)[pontIndex];
  const n = pontNehezseg(fok, p, a.eszkozok);
  if (n.zart) return elutasit(a, 'zart', { kovetkezo: { folytat: false } });
  const m = { ...m0, proba: lep1(m0.proba) };
  const tovabb = allas => { const f = futasAdat(allas, pontIndex, false); return { folytat: true, fokozat: f.fokozat, mag: f.mag, proba: allas.munka.proba }; };
  const ind = m0.indit ?? null;
  // a hiba esemény indítás-mezői (a kezdő fokozat); indítás nélkül (régi mentés félbehagyott futása) üresek, adatírás nem lesz belőlük
  const hibaMezok = konnyit => ({ feladvany: ind ? p.minijatek : null, fokozat: ind ? ind.fokozat : null, kezzel: !!ind?.kezzel, konnyit });
  const hibaval = mm => (ind ? { ...mm, indit: { ...ind, hibak: lep1(ind.hibak) } } : mm);
  const fokozatMost = vegsoFokozat(n.kiindulo, eltolasOf(m0), m0.konnyites, n.nagyonNehez);

  if (p.menekules) {
    if (siker) { const v = futasVege(a, m0, p, fokozatMost, n.nagyonNehez, most, csillag); return befejez(v.haladas, { most, mezo: v.mezo, ids: v.ids, csillagIds: v.csillagIds }); }
    const allas = { ...a, munka: hibaval({ ...m, konnyites: lep1(m.konnyites), ujragen: lep1(m.ujragen) }) };
    return { allas, esemenyek: [{ tipus: 'hiba', pont: p.id, ...hibaMezok(true) }], kovetkezo: tovabb(allas) };
  }
  if (siker) {
    const v = futasVege(a, m0, p, fokozatMost, n.nagyonNehez, most, csillag);
    const allas = { ...v.haladas, munka: { ...m, kesz: m.kesz + 1, pontHibak: 0, konnyites: 0, eltolas: 0, indit: null } };
    return { allas, esemenyek: [...jelvenyEsemeny(v.ids), ...csillagEsemeny(v.csillagIds), { tipus: 'pontKesz', pont: p.id, ...v.mezo }], kovetkezo: { folytat: false, proba: m.proba } };
  }
  const ruhaGyanu = TETEL[a.ruha].gyanu;
  const gyanu = Math.min(GYANU_MAX, m.gyanu + ruhaGyanu * n.gyanuSzorzo);
  const pontHibak = lep1(m.pontHibak);
  const konnyit = pontHibak % KONNYITES_HIBANKENT === 0;
  let uj = hibaval({ ...m, gyanu, pontHibak, konnyites: konnyit ? lep1(m.konnyites) : m.konnyites, ujragen: konnyit ? lep1(m.ujragen) : m.ujragen });
  const esemenyek = [{ tipus: 'hiba', pont: p.id, gyanu, ...hibaMezok(konnyit && gyanu < GYANU_MAX) }];
  if (gyanu >= GYANU_MAX) {
    uj = { ...uj, pontHibak: 0, konnyites: 0, eltolas: 0, indit: null }; // riasztás: a futás félbe
    esemenyek.push({ tipus: 'riasztas' });
    return { allas: { ...a, munka: uj }, esemenyek, kovetkezo: { folytat: false, proba: uj.proba } };
  }
  const allas = { ...a, munka: uj };
  return { allas, esemenyek, kovetkezo: tovabb(allas) };
}

/**
 * A menekülés sikere: jutalom (vagy semmi), Kész, jelvények, ünneplési sor, a munka vége – egyetlen átmenetben. `mezo`: a zöld hullám
 * kimenete / automata mezője a lezáró eseményen; `ids`: a küldetés közben (zöld hullám) most szerzett jelvények.
 */
function befejez(a, { most = 0, mezo = {}, ids = [], csillagIds = [] } = {}) {
  const m = a.munka, t = TICKET[m.ticket], fok = t.fok;
  const r = riasztas(a), zsakmany = m.kesz > zsakmanyIndex(fok);
  if (r && !zsakmany) {
    const allas = { ...a, munka: null, fugg: vagFugg(unnepSor(a.fugg, {})) };
    return { allas, esemenyek: [...jelvenyEsemeny(ids), ...csillagEsemeny(csillagIds), { tipus: 'menekult', ticket: t.id, jutalom: null, ...mezo }], kovetkezo: { folytat: false } };
  }
  const j = jutalom(fok, a.keszek.includes(t.id), r);
  const elotte = szint(a.hirnev);
  const penzes = { ...a, munka: null, penz: vag(a.penz + j.penz), hirnev: vag(a.hirnev + j.hirnev),
    keszek: a.keszek.includes(t.id) ? a.keszek : [...a.keszek, t.id] };
  const { haladas, ujak } = ujJelvenyek(penzes, { t: 'kuldetesSiker', fok, riasztas: r }, nap(most));
  const utana = szint(haladas.hirnev), lep = utana > elotte;
  const jid = lep ? `szint-${utana}` : fok === 6 ? 'finale' : null;
  const jelenet = jid && !haladas.latott.includes(jid) && !haladas.fugg.some(x => x.t === 'jelenet' && x.id === jid) ? jid : undefined;
  const fugg = vagFugg(unnepSor(jelvenybe(haladas.fugg, ujak), { szint: lep ? utana : undefined, jelenet }));
  const esemenyek = [...jelvenyEsemeny([...ids, ...ujak]), ...csillagEsemeny(csillagIds), { tipus: 'siker', ticket: t.id, fok, jutalom: j, riasztasUtan: r, ...mezo }];
  if (lep) esemenyek.push({ tipus: 'szintlepes', szint: utana });
  return { allas: { ...haladas, fugg }, esemenyek, kovetkezo: { folytat: false } };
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
