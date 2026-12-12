// MIN-02 – Autó bekötése, számpárok
import { strictEqual as is, ok } from 'node:assert/strict';
import * as M from '../../../src/puzzles/szampar.js';
import { tomegesen, N } from './_kozos.js';

Deno.test('MIN-02 – számpéldák: 3,7,4,6 cél 10; kivonás cél 5: (12,7) jó, (12,6) rossz', () => {
  const f = { tipus: 'szampar', fokozat: 0, utmutato: 'x', cel: 10, muvelet: '+', bal: [3, 4], jobb: [6, 7] };
  let a = M.kezdoAllapot(f);
  let r = M.lep(f, a, { bal: 0, jobb: 0 }); is(r.helyes, false); // 3 + 6
  r = M.lep(f, a, { bal: 0, jobb: 1 }); is(r.helyes, true); is(r.kesz, false); a = r.a;
  r = M.lep(f, a, { bal: 0, jobb: 1 }); is(r.helyes, false, 'már bekötött vezeték nem köthető újra');
  r = M.lep(f, a, { bal: 1, jobb: 0 }); is(r.helyes, true); is(r.kesz, true);
  const k = { tipus: 'szampar', fokozat: 2, utmutato: 'x', cel: 5, muvelet: '-', bal: [12], jobb: [7] };
  is(M.lep(k, M.kezdoAllapot(k), { bal: 0, jobb: 0 }).helyes, true);
  const k2 = { ...k, jobb: [6] };
  is(M.lep(k2, M.kezdoAllapot(k2), { bal: 0, jobb: 0 }).helyes, false);
});

Deno.test(`MIN-02 – minden fokozat × ${N}: teljes párosítás, számkörök fokozatonként, negatív nincs`, () => {
  const kivonas = new Set();
  tomegesen(M, N, (f, fok) => {
    is(f.bal.length, f.jobb.length);
    ok(f.bal.length >= 3);
    for (const x of [...f.bal, ...f.jobb]) ok(Number.isInteger(x) && x >= 0, 'nincs negatív');
    if (f.muvelet === '-') kivonas.add(fok);
    if (fok === 0) { is(f.muvelet, '+'); is(f.cel, 10); }
    if (fok === 1) { is(f.muvelet, '+'); ok(f.cel <= 20); }
    if (fok >= 2) ok(f.cel <= 100 && Math.max(...f.bal, ...f.jobb) <= 100);
  });
  ok(kivonas.size > 0 && !kivonas.has(0) && !kivonas.has(1), 'kivonás csak a magasabb fokozatokon');
});
