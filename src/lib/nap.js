// Naptári nap (YYYY-MM-DD) – D26. A `Date` csak mint naptár-számoló kerül elő (az óra nem: nincs `now`), ezért a modul tiszta.
const Datum = Date;
const p2 = n => String(n).padStart(2, '0');
const szoveg = d => `${String(d.getUTCFullYear()).padStart(4, '0')}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;

/** A ms helyi naptári napja (a Date helyi mezőiből, nem ms/86 400 000: óraátállítás). */
export function nap(ms) {
  const d = new Datum(ms);
  return `${String(d.getFullYear()).padStart(4, '0')}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
/** n nappal eltolt naptári nap – UTC-dátumrészekből, így óraátállítástól független. */
export function napEltol(napStr, n) {
  const [y, m, d] = napStr.split('-').map(Number);
  return szoveg(new Datum(Datum.UTC(y, m - 1, d + n)));
}
export const ervenyesNap = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && napEltol(s, 0) === s;
