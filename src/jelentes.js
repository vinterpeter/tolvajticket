// Mai jelentés a lezáró képernyőn (spec Módosítás 1 „Mai jelentés”; interfeszek.md E11). Tiszta: az idő paraméter, a bemenet nem módosul.
import { JELVENY_IDK } from './data/jelvenyek.js';
import { nap } from './lib/nap.js';

const darab = x => (Number.isSafeInteger(x) && x > 0 ? x : 0);

/**
 * { n, m } vagy null: n = k + z az aznapi napi sorból ([k, mp, z] – a befejezett küldetések az időkorlát számlálója szerint, a nap
 * utolsóként elfogadott, Feladommal zárt küldetése is), m = a haladás aznapi dátumú jelvényei; n = m = 0 → null.
 */
export function maiJelentes(adat, haladas, most) {
  const ma = nap(most);
  const napi = adat?.napi;
  const sor = napi && typeof napi === 'object' && Object.hasOwn(napi, ma) && Array.isArray(napi[ma]) ? napi[ma] : [];
  const n = darab(sor[0]) + darab(sor[2]);
  const jelvenyek = haladas?.jelvenyek && typeof haladas.jelvenyek === 'object' ? haladas.jelvenyek : {};
  const m = JELVENY_IDK.filter(id => Object.hasOwn(jelvenyek, id) && jelvenyek[id] === ma).length;
  return n === 0 && m === 0 ? null : { n, m };
}
