// E6 közös tesztsegédek (state.js integráció, adat.js műveletek, jatek.js). Nem teszt (nincs `.test.js`).
// A szerződés: fejlesztes/tolvajticket-…/interfeszek.md „E6” szakasz. A hiányzó modul / függvény érthető üzenettel bukik (piros).
import { deepStrictEqual as eq, ok } from 'node:assert/strict';
import * as S from '../../src/state.js';
import { szerializal } from '../../src/mentes.js';
import { keszitTarolo } from '../../src/tarolo.js';
import { hamis, K } from './_tarolo.js';
import { T } from './_ido.js';
import { SZINTKUSZOB } from '../../src/data/szamok.js';

export { K };
export const MOST = T(12, 14, 10);        // helyi 2026-12-14 10:00
export const MA = '2026-12-14';

/** Adat.js: szerződés-függvények betöltése (HIÁNYZIK: … üzenettel). */
export async function adatModul(...nevek) {
  const m = await import('../../src/adat.js');
  for (const n of nevek) if (typeof m[n] !== 'function') throw new Error(`HIÁNYZIK: src/adat.js nem exportálja (függvényként): ${n}`);
  return m;
}

/** A src/jatek.js betöltése. */
export async function jatekModul() {
  let m;
  try { m = await import('../../src/jatek.js'); } catch (e) { throw new Error(`HIÁNYZIK: src/jatek.js nem tölthető be – ${e.message}`); }
  if (typeof m.keszitJatek !== 'function') throw new Error('HIÁNYZIK: src/jatek.js nem exportálja: keszitJatek');
  return m;
}

// ---------- állapot-építők ----------

/** Teljes (érvényes) munka a megadott ticketre; a mezők felülírhatók. */
export const munka = (ticket, fel = {}) => ({ ticket, mag: 4242, kesz: 0, gyanu: 0, pontHibak: 0, konnyites: 0, nyitas: 0, ujragen: 0, proba: 0, eltolas: 0, indit: null, ...fel });
/** Állás futó munkával (alapból üres `fugg`, látott: szint-1, a ticket fokához illő hírnév – különben a betöltés eldobná a munkát); `afel` felülírja az állás mezőit. */
export const allasM = (ticket, mfel = {}, afel = {}) => ({ ...S.ujAllas(12345), hirnev: SZINTKUSZOB[Number(ticket[3]) - 1], fugg: [], latott: ['szint-1'], ...afel, munka: munka(ticket, mfel) });
/** Állás munka nélkül. */
export const allasN = (afel = {}) => ({ ...S.ujAllas(12345), fugg: [], latott: ['szint-1'], ...afel });

export const szintLatott = n => ['szint-1', 'szint-2', 'szint-3', 'szint-4', 'szint-5', 'szint-6'].slice(0, n);

// ---------- state-léptetők (most-tal) ----------

/** Pont nyitása; elutasításnál a teszt bukik. */
export function nyit(a, i, opc = {}) {
  const r = S.pontNyit(a, i, opc);
  ok(!r.hiba, `pontNyit(${i}): ${r.hiba}`);
  return r;
}
/** Egy próbálkozás a futásban (a próbaszámot a válasz szerint lépteti). */
export function proba(a, futas, siker, most) {
  const r = S.probalkozas(a, { pontIndex: futas.pontIndex, nyitas: futas.nyitas, proba: futas.proba, siker, most });
  if (!r.hiba && r.kovetkezo && r.kovetkezo.proba !== undefined) futas.proba = r.kovetkezo.proba;
  return r;
}
/**
 * Egy indítás: nyitás `t0`-nál, `hibak` elrontott próbálkozás, majd (ha `siker`) siker `t0 + ms`-nál.
 * Visszaad: { allas, esemenyek (nyitás + minden próbálkozás), nyitEsemenyek, hibaEsemenyek, sikerR, futas }.
 */
export function indit(a, i, { opc = {}, hibak = 0, siker = true, t0 = MOST, ms = 0 } = {}) {
  const n = nyit(a, i, { most: t0, ...opc });
  let allas = n.allas;
  const esemenyek = [...n.esemenyek], hibaEsemenyek = [];
  for (let k = 0; k < hibak; k++) {
    const r = proba(allas, n.futas, false, t0 + 1000 * (k + 1));
    ok(!r.hiba, `hiba ${k + 1}: ${r.hiba}`);
    allas = r.allas; esemenyek.push(...r.esemenyek);
    hibaEsemenyek.push(...r.esemenyek.filter(e => e.tipus === 'hiba'));
  }
  let sikerR = null;
  if (siker) {
    sikerR = proba(allas, n.futas, true, t0 + ms);
    ok(!sikerR.hiba, `siker: ${sikerR.hiba}`);
    allas = sikerR.allas; esemenyek.push(...sikerR.esemenyek);
  }
  return { allas, esemenyek, nyitEsemenyek: n.esemenyek, hibaEsemenyek, sikerR, futas: n.futas };
}

/** Részleges egyezés: a `vart` minden kulcsa mélyen egyenlő a `kapott` megfelelő mezőjével. */
export function reszben(kapott, vart, uzenet = '') {
  ok(kapott !== null && typeof kapott === 'object', `${uzenet} nem objektum: ${JSON.stringify(kapott)}`);
  for (const [k, v] of Object.entries(vart)) eq(kapott[k], v, `${uzenet} .${k}`);
}
export const esemenyek = (lista, tipus) => lista.filter(e => e.tipus === tipus);
/** Az egyetlen `kimenet` mezős esemény (siker vagy pontKesz – a szerződés mindkettőt megengedi) kimenete. */
export function kimenetek(lista) { return lista.filter(e => e && typeof e === 'object' && 'kimenet' in e); }
export const rendez = a => [...a].sort();

/** Mélyfagyasztás (a bemenet nem módosulhat: a modul szigorú módban dob). */
export function fagy(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) fagy(o[k]); }
  return o;
}

// ---------- jatek.js-hez: Storage-utánzaton futó összeállítás ----------

export const ujAdatAlap = async (fel = {}) => { const { ujAdat } = await adatModul('ujAdat'); return { ...ujAdat(), atallva: true, ...fel }; };

/**
 * Összeállítás: `hamis()` Storage F (haladás) és ADAT kulccsal, álóra (`ora.t`), egy ablak (`tar` + `j`).
 * `ablak(lathato)` új ablakot nyit ugyanazon a tárolón (két fül / újratöltés). A napló az összeállítás után üres.
 */
export async function jatekH({ allas = allasN(), adat = {}, t = MOST, lathato = () => true } = {}) {
  const { keszitJatek } = await jatekModul();
  const { szerializalAdat, betoltAdat } = await adatModul('szerializalAdat', 'betoltAdat');
  const alap = await ujAdatAlap({ sziv: t });
  const ora = { t };
  const most = () => ora.t;
  const st = hamis({ [K.F]: szerializal(allas), [K.ADAT]: szerializalAdat({ ...alap, ...adat }) });
  const ablak = (lat = () => true) => {
    const tar = keszitTarolo(st, { ujMag: 777, most });
    tar.betolt();
    return { tar, j: keszitJatek({ tar, most, lathato: lat }) };
  };
  const elso = ablak(lathato);
  st.naplo.length = 0;
  return {
    ora, most, st, ablak, tar: elso.tar, j: elso.j,
    adat: () => betoltAdat(st.getItem(K.ADAT), { most: most() }).adat,
    allas: () => JSON.parse(st.getItem(K.F)),
    iras: k => st.irasok().filter(x => x.k === k).length,
    irasok: () => st.irasok().map(x => x.k),
  };
}

/** Pont indítása és siker/hiba a `jatek`-on át; a hívó kapja az indítás és a próbálkozás eredményét. */
export function lepes(j, i, { kezzel = true, siker = true } = {}) {
  const n = j.pontNyit(i, { kezzel });
  ok(!n.hiba, `jatek.pontNyit(${i}): ${n.hiba}`);
  const p = j.probalkozas({ pontIndex: n.futas.pontIndex, nyitas: n.futas.nyitas, proba: n.futas.proba, siker });
  return { n, p };
}
/** A futó küldetés végigjátszása sikerrel (minden pont, kézzel); a lépések eredményei sorban. */
export function vegigJatszik(j) {
  const lepesek = [];
  for (let k = 0; k < 20 && j.allas().munka; k++) {
    const { n, p } = lepes(j, S.nyitottPont(j.allas()));
    ok(!p.hiba, `jatek.probalkozas: ${p.hiba}`);
    lepesek.push(n, p);
  }
  ok(!j.allas().munka, 'a küldetés nem ért véget');
  return lepesek;
}

/** A stat összes sorában az adott oszlop összege (0 indit, 1 tiszta, 2 nehez, 3 auto, 4 hibak, 5 ido_mp, 6 konnyites). */
export function osszeg(adat, oszlop) {
  let s = 0;
  for (const sorok of Object.values(adat.stat)) for (const sor of sorok) s += sor[oszlop];
  return s;
}

/** Determinisztikus véletlen (mulberry32) – a „véletlen átmenetsorozat” rögzített maggal. */
export function mulberry32(mag) {
  return () => {
    mag |= 0; mag = (mag + 0x6D2B79F5) | 0;
    let t = Math.imul(mag ^ (mag >>> 15), 1 | mag);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
