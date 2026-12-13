// E8 közös tesztsegédek. Nem teszt (nincs `.test.js`). Szerződés: fejlesztes/tolvajticket-…/interfeszek.md „E8” szakasz.
// A hiányzó modul / függvény / export érthető „HIÁNYZIK: …” üzenettel bukik (piros), a futás nem omlik össze.

/** Dinamikus betöltés; `nevek`: az elvárt exportok (függvényként). */
async function betolt(ut, ...nevek) {
  let m;
  try { m = await import(`../../src/${ut}`); } catch (e) { throw new Error(`HIÁNYZIK: src/${ut} nem tölthető be – ${e.message}`); }
  for (const n of nevek) if (typeof m[n] !== 'function') throw new Error(`HIÁNYZIK: src/${ut} nem exportálja (függvényként): ${n}`);
  return m;
}
export const szuloModul = (...nevek) => betolt('szulo.js', ...nevek);
export const motivacioModul = (...nevek) => betolt('motivacio.js', ...nevek);

/** A src/szoveg-tervezet.js: a megadott nevek léteznek (objektumként vagy függvényként). */
export async function szovegModul(...nevek) {
  let m;
  try { m = await import('../../src/szoveg-tervezet.js'); } catch (e) { throw new Error(`HIÁNYZIK: src/szoveg-tervezet.js nem tölthető be – ${e.message}`); }
  for (const n of nevek) if (m[n] === undefined || m[n] === null) throw new Error(`HIÁNYZIK: src/szoveg-tervezet.js nem exportálja: ${n}`);
  return m;
}

/** Egy objektumfa minden szöveg-levele (a kulcsok nem; függvények nem). */
export function szovegek(o, ki = []) {
  if (typeof o === 'string') ki.push(o);
  else if (Array.isArray(o)) for (const x of o) szovegek(x, ki);
  else if (o && typeof o === 'object') for (const k of Object.keys(o)) szovegek(o[k], ki);
  return ki;
}

export function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) deepFreeze(o[k]); }
  return o;
}

/** Megjegyzés nélküli forrásszöveg (a komment szavai ne adjanak hamis találatot). */
export const kommentNelkul = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

export const SRC = new URL('../../src/', import.meta.url).pathname;

/** A tipikus NBSP-s pénzformátum kézzel: 1 000 Ft → „1 000 Ft”. */
export const NBSP = ' ';
