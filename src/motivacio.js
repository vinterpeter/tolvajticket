// Motivációs mag: jelvények, Fejlődésem-csillag, cél-sáv, ünneplési sor. Tiszta: nincs idő, véletlen, globális állapot; a bemenet nem módosul.
import { FELADVANY_TIPUSOK, JELVENY_IDK } from './data/jelvenyek.js';
import { JELVENY_KUSZOB, ARANY_MIN_FOKOZAT, ESZKOZ_AR, SZINTKUSZOB, MAX_SZINT } from './data/szamok.js';
import { HELYSZINEK } from './data/helyszinek.js';
import { TICKETEK } from './data/tickets.js';
import { szint, jutalom } from './state.js';
import { eszkozAllapot } from './nehezseg.js';

const egesz = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
const van = (o, k) => Object.hasOwn(o ?? {}, k);

/** Egy esemény után a megszerzett új jelvények: { haladas, ujak }. A `fugg`-hoz nem nyúl (azt az E6 teszi). */
export function ujJelvenyek(h, e, ma) {
  const ujak = [], jelvenyek = { ...h.jelvenyek }, szamlalok = { ...h.szamlalok };
  const ad = id => { if (!van(jelvenyek, id) && JELVENY_IDK.includes(id)) { jelvenyek[id] = ma; ujak.push(id); } };
  const t = e?.t;
  // a zöld hullám csak a saját (lámpás) eseményével számít, kezisiker-ként nem
  if (((t === 'kezisiker' && e.tipus !== 'zoldhullam') || (t === 'zoldhullam' && e.lampas === true)) && egesz(e.fokozat, 0, 3)) {
    const tipus = t === 'zoldhullam' ? 'zoldhullam' : e.tipus;
    if (FELADVANY_TIPUSOK.includes(tipus)) {
      const db = (van(szamlalok, tipus) ? szamlalok[tipus] : 0) + 1;
      szamlalok[tipus] = db;
      if (db >= JELVENY_KUSZOB.bronz) ad(`${tipus}-bronz`);
      if (db >= JELVENY_KUSZOB.ezust) ad(`${tipus}-ezust`);
      if (e.fokozat >= ARANY_MIN_FOKOZAT) ad(`${tipus}-arany`);
    }
  } else if (t === 'kuldetesSiker' && egesz(e.fok, 1, 6)) {
    ad(`teljesitve-${e.fok}`);
    if (e.riasztas === false) ad(`eszrevetlen-${e.fok}`); // csak a kifejezett „nem volt riasztás”
    if (e.fok === 6) ad('finale');
  }
  return { haladas: { ...h, jelvenyek, szamlalok }, ujak };
}

/** Fejlődésem: 1 + a legmagasabb tisztán megoldott fokozat; csak nehéz kimenet → 1 és gyakorlod; kimenet nélkül 0. */
export function csillag(stat, tipus) {
  const sorok = van(stat, tipus) && Array.isArray(stat[tipus]) ? stat[tipus] : [];
  let csillag = 0, kimenet = false;
  sorok.forEach((r, f) => {
    if (r?.[1] > 0) csillag = Math.max(csillag, f + 1);
    if (r?.[1] > 0 || r?.[2] > 0) kimenet = true;
  });
  if (csillag === 0 && kimenet) return { csillag: 1, gyakorlod: true };
  return { csillag, gyakorlod: false };
}

const sav = (a, b) => Math.max(0, Math.min(100, Math.floor(a * 100 / b)));

/** A cél-sáv: az első igaz szabály (spec Játékszámok „Cél-sáv”); a sáv egész, lefelé kerekítve (D14). */
export function celSav(h) {
  const sz = szint(h.hirnev), eszk = h.eszkozok ?? [];
  const kot = HELYSZINEK[sz].pontok.find(p => p.minijatek && p.eszkozFajta === 'kotelezo' && !eszkozAllapot(p, eszk).alap);
  if (kot) {
    const ar = ESZKOZ_AR[kot.alap], hiany = Math.max(0, ar - h.penz);
    return { szabaly: 1, param: { eszkoz: kot.alap, ar, hiany }, sav: sav(h.penz, ar),
      kiirtKulcs: hiany ? 'cel-1-kell' : 'cel-1-bolt', kimondottKulcs: hiany ? 'cel-1-kell-szam-nelkul' : 'cel-1-bolt' };
  }
  if (sz < MAX_SZINT) {
    const alap = SZINTKUSZOB[sz - 1], kov = SZINTKUSZOB[sz], hiany = kov - h.hirnev;
    const friss = TICKETEK.some(t => t.fok === sz && !h.keszek.includes(t.id));
    const per = jutalom(sz, !friss, false).hirnev;
    return { szabaly: 2, param: { n: Math.ceil(hiany / per), helyszin: sz + 1 }, sav: sav(h.hirnev - alap, kov - alap), kiirtKulcs: 'cel-2', kimondottKulcs: 'cel-2' };
  }
  const megvan = JELVENY_IDK.filter(id => van(h.jelvenyek, id)).length;
  if (!van(h.jelvenyek, 'finale')) return { szabaly: 3, param: {}, sav: 0, kiirtKulcs: 'cel-3', kimondottKulcs: 'cel-3' };
  const hianyzo = JELVENY_IDK.length - megvan, kulcs = hianyzo ? 'cel-4' : 'cel-4-teljes';
  return { szabaly: 4, param: { hianyzo }, sav: sav(megvan, JELVENY_IDK.length), kiirtKulcs: kulcs, kimondottKulcs: kulcs };
}

/** Az ünneplési sor egy lezárás után: a többi elem, szint, jelenet, majd az összevont jelvény-elem és utána az összevont „Új csillag” elem. */
export function unnepSor(fugg, lezaras) {
  const sor = fugg.filter(x => x.t !== 'jelvenyek' && x.t !== 'csillagok');
  if (lezaras.szint) sor.push({ t: 'szint', n: lezaras.szint });
  if (lezaras.jelenet) sor.push({ t: 'jelenet', id: lezaras.jelenet });
  const ids = [...new Set(fugg.filter(x => x.t === 'jelvenyek').flatMap(x => x.ids))];
  if (ids.length) sor.push({ t: 'jelvenyek', ids });
  const cs = [...new Set(fugg.filter(x => x.t === 'csillagok').flatMap(x => x.ids))];
  if (cs.length) sor.push({ t: 'csillagok', ids: cs });
  return sor;
}

/** Lejátszható-e az elem most: átállás és jelenet küldetés közben is (nyitott feladvány nélkül); szint, jelvények és csillagok csak küldetésen kívül. */
export function lejatszhato(elem, { munkaNyitva, feladvanyNyitva }) {
  if (feladvanyNyitva) return false;
  if (elem.t === 'atallas' || elem.t === 'jelenet') return true;
  return (elem.t === 'szint' || elem.t === 'jelvenyek' || elem.t === 'csillagok') && !munkaNyitva;
}

export const nyugtaz = fugg => fugg.slice(1);

const FUGG_KULCSOK = { atallas: ['t', 'jelvenyek', 'finale'], szint: ['t', 'n'], jelenet: ['t', 'id'], jelvenyek: ['t', 'ids'], csillagok: ['t', 'ids'] };
const sima = o => o !== null && typeof o === 'object' && !Array.isArray(o);
/** Egy `fugg` elem kanonikus szövege (rögzített kulcssorrend; a `szerializal` és a `nyugtaz` összevetése is ezt használja). */
export function fuggSzoveg(e) {
  if (!sima(e) || !van(FUGG_KULCSOK, e.t)) return JSON.stringify(e);
  const ki = {};
  for (const k of FUGG_KULCSOK[e.t]) if (van(e, k)) ki[k] = e[k];
  return JSON.stringify(ki);
}
