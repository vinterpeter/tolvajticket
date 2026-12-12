// Tesztsegédek a játéklogikához – csak a state.js nyilvános felületét használják.
import { ok } from 'node:assert/strict';
import * as S from '../../src/state.js';

/** Kezdő állás felülírt mezőkkel (a séma a terv 3. pontja). */
export function allas(felulir = {}) {
  const a = S.ujAllas(12345);
  return { ...a, ...felulir, munka: felulir.munka === undefined ? a.munka : felulir.munka };
}

export const MIND_ALAP = ['zarfeltoro', 'bekotokabel', 'drotvago', 'jelzavaro', 'fenykepes-tabla', 'hackerlaptop', 'sztetoszkop', 'forgalomiranyito'];
export const MIND_PROFI = ['elektronikus-zarnyito', 'kulcsmasolo', 'riasztohekker', 'muholdas-zavaro', 'videohurok', 'virusos-pendrive', 'szeffuro-robot', 'zoldhullam-program'];

/** Ticket elfogadása; sikertelenségnél a teszt bukik. */
export function elfogad(a, id) {
  const r = S.elfogad(a, id);
  ok(!r.hiba, `elfogad ${id}: ${r.hiba}`);
  return r.allas;
}

/** A nyitott pont megnyitása (minijáték indítása): { allas, futas }. */
export function nyit(a, opciok = {}) {
  const i = S.nyitottPont(a);
  const r = S.pontNyit(a, i, opciok);
  ok(!r.hiba, `pontNyit ${i}: ${r.hiba}`);
  return r;
}

/** Egy próbálkozás az épp futó minijátékban; a futás próbasorszámát a válasz szerint lépteti (mint a futtató). */
export function probal(a, futas, siker) {
  const r = S.probalkozas(a, { pontIndex: futas.pontIndex, nyitas: futas.nyitas, proba: futas.proba, siker });
  if (!r.hiba && r.kovetkezo) futas.proba = r.kovetkezo.proba;
  return r;
}

/** A nyitott pont teljesítése (nyitás + siker): az új állás és az események. */
export function teljesit(a) {
  const { allas: b, futas } = nyit(a);
  const r = probal(b, futas, true);
  ok(!r.hiba, `teljesít: ${r.hiba}`);
  return r;
}

/** n elrontott próbálkozás az aktuális pontnál egy futásban; a végső eredmény. */
export function hibazik(a, n) {
  let { allas: b, futas } = nyit(a);
  let r = { allas: b, esemenyek: [] };
  const esemenyek = [];
  for (let k = 0; k < n; k++) {
    r = probal(r.allas, futas, false);
    ok(!r.hiba, `hiba ${k + 1}: ${r.hiba}`);
    esemenyek.push(...r.esemenyek);
  }
  return { ...r, esemenyek };
}

/** A teljes ticket lejátszása sikerrel (minden pont sorban). */
export function vegigJatsz(a, id) {
  let b = elfogad(a, id);
  const esemenyek = [];
  while (b.munka) {
    const r = teljesit(b);
    esemenyek.push(...r.esemenyek);
    b = r.allas;
  }
  return { allas: b, esemenyek };
}

/** Ticket azonosító fokonként (első ticket). */
export const elso = fok => `TT-${fok}01`;
