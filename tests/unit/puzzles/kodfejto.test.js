// MIN-07 – Széf / kassza, kódfejtő
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as M from '../../../src/puzzles/kodfejto.js';
import { tomegesen, N } from './_kozos.js';

Deno.test('MIN-07 – számpélda: „az első 3-mal több, mint a második”, „összegük 9” → 6, 3; a spec mintája (összeg 10) ellentmondásos', () => {
  const f = { tipus: 'kodfejto', fokozat: 0, utmutato: 'x', jegyek: 2,
    nyomok: [{ fajta: 'tobb', a: 0, b: 1, k: 3 }, { fajta: 'osszeg', s: 9 }] };
  eq(M.megold(f), [{ kod: [6, 3] }]);
  is(M.osszesMegoldas(f), 1);
  is(M.osszesMegoldas({ ...f, nyomok: [{ fajta: 'tobb', a: 0, b: 1, k: 3 }, { fajta: 'osszeg', s: 10 }] }), 0);
  is(M.lep(f, M.kezdoAllapot(f), { kod: [5, 4] }).helyes, false);
  is(M.lep(f, M.kezdoAllapot(f), { kod: [6, 3] }).kesz, true);
});

Deno.test('MIN-07 – a nyom szövege felolvasható magyar mondat helyes toldalékkal', () => {
  ok(M.nyomSzoveg({ fajta: 'tobb', a: 0, b: 1, k: 3 }).includes('3-mal több'));
  ok(M.nyomSzoveg({ fajta: 'tobb', a: 0, b: 1, k: 5 }).includes('5-tel több'));
});

Deno.test(`MIN-07 – minden fokozat × ${N}: pontosan egy megoldás, minden nyomnak van szövege`, () => {
  tomegesen(M, N, f => {
    is(M.osszesMegoldas(f), 1);
    for (const ny of f.nyomok) ok(typeof ny.szoveg === 'string' && ny.szoveg.length > 5);
  });
});
