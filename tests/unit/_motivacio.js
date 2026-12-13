// Közös segédek az E4 (motivacio.js) tesztjeihez. A szerződés (esemény- és paraméteralakok) a tesztfájlok fejében áll.
import * as S from '../../src/state.js';

export const MA = '2026-12-14';

/** Betölti a src/motivacio.js-t; hiányzó modul vagy export esetén a teszt érthető üzenettel bukik (piros). */
export async function motivacio(...nevek) {
  let m;
  try { m = await import('../../src/motivacio.js'); } catch (e) { throw new Error(`HIÁNYZIK: src/motivacio.js nem tölthető be – ${e.message}`); }
  for (const n of nevek) if (typeof m[n] !== 'function') throw new Error(`HIÁNYZIK: src/motivacio.js nem exportálja (függvényként): ${n}`);
  return m;
}

/** A JELVENYEK metaadat: a src/data/jelvenyek.js-ből (vagy a motivacio.js újraexportjából); tömbből vagy id → adat objektumból is. */
export async function jelvenyMeta() {
  let J;
  try { J = (await import('../../src/data/jelvenyek.js')).JELVENYEK; } catch (e) { J = undefined; }
  if (!J) { try { J = (await import('../../src/motivacio.js')).JELVENYEK; } catch (e) { J = undefined; } }
  if (!J) throw new Error('HIÁNYZIK: JELVENYEK metaadat sem a src/data/jelvenyek.js-ben, sem a src/motivacio.js-ben');
  return Array.isArray(J) ? J : Object.entries(J).map(([id, v]) => ({ id, ...v }));
}

export function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) deepFreeze(o[k]); }
  return o;
}

/** Új haladás (state.ujAllas) üres ünneplési sorral és felülírt mezőkkel. */
export const haladas = (f = {}) => ({ ...S.ujAllas(1), fugg: [], ...f });

/** Az `esemenyek` sorozatot végigjátssza az `ujJelvenyek`-en; az új jelvények listáját összegyűjti. A bemenet mélyen fagyasztott (tisztaság). */
export function fut(uj, h, esemenyek, ma = MA) {
  let ujak = [];
  for (const e of esemenyek) { const r = uj(deepFreeze(structuredClone(h)), e, ma); h = r.haladas; ujak = ujak.concat(r.ujak); }
  return { haladas: h, ujak };
}

export const kezi = (tipus, fokozat = 0) => ({ t: 'kezisiker', tipus, fokozat });
export const ism = (n, e) => Array.from({ length: n }, () => ({ ...e }));
export const rendez = a => [...a].sort();
