// Nehézség pontonként (terv 4. pont, K15): kiinduló fokozat, gyanúszorzó, zárt/kötelező, automata.
import { FOKOK, FOKOZATOK } from './data/szamok.js';

/** Az eszközök közül megvan-e az alap (a profi kiváltja, K3) és a profi. */
export function eszkozAllapot(pont, eszkozok) {
  const profi = !!pont.profi && eszkozok.includes(pont.profi);
  const alap = profi || (!!pont.alap && eszkozok.includes(pont.alap));
  return { alap, profi };
}

/**
 * Egy pont nehézsége az adott fokon, az eszközök szerint (könnyítés nélkül).
 * Egyszerű (nem buktatható) menekülésnél nincs feladvány: `kiindulo` null. `nagyonNehez`: alap eszköz nélküli nagyon nehéz pont.
 */
export function pontNehezseg(fok, pont, eszkozok) {
  if (!pont.minijatek) return { zart: false, kell: null, kiindulo: null, gyanuSzorzo: 1, automata: false, nagyonNehez: false };
  const { alap, profi } = eszkozAllapot(pont, eszkozok);
  if (pont.eszkozFajta === 'kotelezo' && !alap) return { zart: true, kell: pont.alap, kiindulo: null, gyanuSzorzo: 1, automata: false, nagyonNehez: false };
  const nagyonNehez = !alap && pont.eszkozFajta === 'nagyonNehez';
  let kiindulo = FOKOK[fok].alapFokozat, gyanuSzorzo = 1;
  if (nagyonNehez) { kiindulo = FOKOZATOK - 1; gyanuSzorzo = 2; }
  else if (!alap && pont.eszkozFajta === 'nelkul') kiindulo += 1;
  return { zart: false, kell: null, kiindulo: Math.min(FOKOZATOK - 1, kiindulo), gyanuSzorzo, automata: profi, nagyonNehez };
}

/** Végső fokozat: előbb a 0…3 sávra vágott kiinduló + eltolás (nagyon nehéz pontnál az eltolás nem hat), utána a könnyítés; 0 alá nem megy. */
export const vegsoFokozat = (kiindulo, eltolas, konnyites, nagyonNehez) =>
  kiindulo === null ? null : Math.max(0, Math.max(0, Math.min(FOKOZATOK - 1, kiindulo + (nagyonNehez ? 0 : eltolas))) - konnyites);
