// E11 közös tesztsegédek (Módosítás 1: Nagy kihívás, Új csillag, rang, „Itt találkozol vele”, Mai jelentés). Nem teszt (nincs `.test.js`).
// Szerződés: fejlesztes/tolvajticket-…/interfeszek.md „E11” szakasz + „E11 – pontosítás”. A hiányzó modul / export „HIÁNYZIK: …” üzenettel bukik (piros).
import { ok } from 'node:assert/strict';
import * as S from '../../src/state.js';
import { MOST } from './_e6.js';

/** Dinamikus betöltés; a megadott nevek léteznek (bármilyen típusként). */
export async function modul(ut, ...nevek) {
  let m;
  try { m = await import(`../../src/${ut}`); } catch (e) { throw new Error(`HIÁNYZIK: src/${ut} nem tölthető be – ${e.message}`); }
  for (const n of nevek) if (m[n] === undefined) throw new Error(`HIÁNYZIK: src/${ut} nem exportálja: ${n}`);
  return m;
}
export const tippModul = (...n) => modul('tipp.js', ...n);
export const jelentesModul = (...n) => modul('jelentes.js', ...n);
export const szovegTerv = (...n) => modul('szoveg-tervezet.js', ...n);
export const stateModul = (...n) => modul('state.js', ...n);
export const motivacioModul = (...n) => modul('motivacio.js', ...n);

export const TIPUSOK = ['kulcsminta', 'szampar', 'aramkor', 'robot', 'allkep', 'fajlkereso', 'kodfejto', 'zoldhullam'];
export const ALAP_ESZKOZ = ['zarfeltoro', 'bekotokabel', 'drotvago', 'jelzavaro', 'fenykepes-tabla', 'hackerlaptop', 'sztetoszkop', 'forgalomiranyito'];

/** Üres stat-tömb egy típushoz (4 fokozat × 7 oszlop: indit, tiszta, nehéz, automata, hibák, idő, könnyítés). */
export const nullasSorok = () => [0, 1, 2, 3].map(() => [0, 0, 0, 0, 0, 0, 0]);
/** Stat egy típusra: elemek [fokozat, oszlop, db]. */
export function statTipus(...elemek) {
  const s = nullasSorok();
  for (const [f, o, d] of elemek) s[f][o] += d;
  return s;
}
/** n tiszta kimenet a fokozaton (indítás is). */
export const tiszta = (f, n = 1) => [[f, 0, n], [f, 1, n]];
/** n nehéz kimenet a fokozaton. */
export const nehez = (f, n = 1) => [[f, 0, n], [f, 2, n]];
export const felbe = (f, n = 1) => [[f, 0, n]];
export const automata = (f, n = 1) => [[f, 3, n]];

/** Próbálkozás `csillag` (a Fejlődésem-állapot a hívás előtt) átadásával; a futás próbaszámát lépteti. */
export function probaCs(a, futas, siker, most, csillag) {
  const r = S.probalkozas(a, { pontIndex: futas.pontIndex, nyitas: futas.nyitas, proba: futas.proba, siker, most, ...(csillag ? { csillag } : {}) });
  if (!r.hiba && r.kovetkezo && r.kovetkezo.proba !== undefined) futas.proba = r.kovetkezo.proba;
  return r;
}

/**
 * Egy pont: nyitás (kézi vagy automata), `hibak` elrontott próbálkozás, majd (siker) siker. Visszaad: { allas, esemenyek, sikerR, futas, kovetkezo }.
 * `eltolasok`: a modell eltolásai típusonként; `csillag`: a csillagElotte a sikeres próbálkozáshoz.
 */
export function pont(a, i, { hibak = 0, siker = true, csillag, eltolasok = {}, kezzel = true, t0 = MOST, ms = 0 } = {}) {
  const n = S.pontNyit(a, i, { kezzel, eltolasok, most: t0 });
  ok(!n.hiba, `pontNyit(${i}): ${n.hiba}`);
  let allas = n.allas, kovetkezo = null;
  const esemenyek = [...n.esemenyek];
  for (let k = 0; k < hibak; k++) {
    const r = probaCs(allas, n.futas, false, t0 + 1000 * (k + 1));
    ok(!r.hiba, `hiba ${k + 1}: ${r.hiba}`);
    allas = r.allas; kovetkezo = r.kovetkezo; esemenyek.push(...r.esemenyek);
  }
  let sikerR = null;
  if (siker) {
    sikerR = probaCs(allas, n.futas, true, t0 + ms, csillag);
    ok(!sikerR.hiba, `siker: ${sikerR.hiba}`);
    allas = sikerR.allas; kovetkezo = sikerR.kovetkezo; esemenyek.push(...sikerR.esemenyek);
  }
  return { allas, esemenyek, sikerR, futas: n.futas, kovetkezo, nyitFokozat: n.futas.fokozat };
}

/** A „csillag” események összes id-ja. */
export const csillagIdk = esemenyek => esemenyek.filter(e => e && e.tipus === 'csillag').flatMap(e => e.ids);
/** A függő sor `csillagok` elemeinek id-i, elemenként. */
export const csillagElemek = fugg => (fugg ?? []).filter(x => x.t === 'csillagok');
