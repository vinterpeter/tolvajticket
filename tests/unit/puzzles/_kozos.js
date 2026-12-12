// Közös ellenőrzés minden feladványtípusra: fokozatonként N mag, gépi megoldó, a kezdőállapot nem kész.
import { strictEqual as is, ok } from 'node:assert/strict';
import { mulberry32 } from '../../../src/lib/rng.js';

export function vegigMegold(M, f) {
  let a = M.kezdoAllapot(f), r = { kesz: false };
  for (const v of M.megold(f)) {
    r = M.lep(f, a, v);
    ok(r.helyes, `a megoldó lépése helytelen: ${JSON.stringify(v)} – ${JSON.stringify(f)}`);
    a = r.a;
  }
  return r.kesz;
}

export function tomegesen(M, n, extra = () => {}) {
  ok(M.FOKOZATOK >= 3, 'MIN-10: legalább 3 fokozat');
  for (let fok = 0; fok < M.FOKOZATOK; fok++) {
    for (let mag = 1; mag <= n; mag++) {
      const f = M.general(mulberry32(mag * 7919 + fok), fok);
      is(f.tipus, M.TIPUS);
      is(f.fokozat, fok);
      ok(typeof f.utmutato === 'string' && f.utmutato.length > 5, 'MIN-13: van útmutató');
      ok(vegigMegold(M, f), `megoldhatatlan: fokozat ${fok}, mag ${mag}`);
      // a feladvány tiszta JSON (menthető, átadható)
      is(JSON.stringify(JSON.parse(JSON.stringify(f))), JSON.stringify(f));
      extra(f, fok, mag);
    }
  }
}

// FELADVANY_N környezeti változóval csökkenthető fejlesztés közben; alapból a tesztesetek szerinti 1000.
export const N = Number(globalThis.Deno?.env.get('FELADVANY_N') ?? 1000);
