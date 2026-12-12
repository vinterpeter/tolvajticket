// MIN-05 – Állkép a kamera elé
import { strictEqual as is, ok, notDeepStrictEqual as ne } from 'node:assert/strict';
import * as M from '../../../src/puzzles/allkep.js';
import { tomegesen, N } from './_kozos.js';

Deno.test(`MIN-05 – minden fokozat × ${N}: pontosan egy egyező kép, csalik különböznek, forgatott/tükrözött csali csak magasabb fokozaton`, () => {
  const forgatott = new Set();
  tomegesen(M, N, (f, fok) => {
    is(M.osszesMegoldas(f), 1);
    const k = f.lehetosegek.map(x => JSON.stringify(x));
    is(new Set(k).size, k.length, 'a lehetőségek páronként különböznek');
    ok(f.lehetosegek.length >= 3);
    if (f.csaliFajtak?.some(c => c === 'forgatott' || c === 'tukrozott')) forgatott.add(fok);
  });
  ok(!forgatott.has(0) && !forgatott.has(1) && forgatott.size > 0);
});

Deno.test('MIN-05 – rossz választás hiba, jó választás kész', () => {
  const f = { tipus: 'allkep', fokozat: 0, utmutato: 'x', kep: [[1, 2], [3, 4]], lehetosegek: [[[1, 2], [3, 5]], [[1, 2], [3, 4]], [[2, 1], [3, 4]]] };
  is(M.lep(f, M.kezdoAllapot(f), { index: 0 }).helyes, false);
  is(M.lep(f, M.kezdoAllapot(f), { index: 1 }).kesz, true);
  ne(f.lehetosegek[0], f.kep);
});
