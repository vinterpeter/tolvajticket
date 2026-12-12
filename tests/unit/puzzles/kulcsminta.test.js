// MIN-01 – Zár feltörése, kulcsminta
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as M from '../../../src/puzzles/kulcsminta.js';
import { tomegesen, N } from './_kozos.js';

const f = (csapok, extra = {}) => ({ tipus: 'kulcsminta', fokozat: 0, utmutato: 'x', csapok, ...extra });

Deno.test('MIN-01 – számpéldák: 1,2,3,? → 4; 2,4,6,? → 8; A,B,A,B,? → A; tükrözött [1,3,2] → [2,3,1]', () => {
  eq(M.megold(f([1, 2, 3, null])), [[4]]);
  eq(M.megold(f([2, 4, 6, null])), [[8]]);
  eq(M.megold(f([1, 3, 1, 3, null])), [[1]]);
  eq(M.megold(f([null, null, null], { tukor: [1, 3, 2] })), [[2, 3, 1]]);
  is(M.lep(f([1, 2, 3, null]), M.kezdoAllapot(f([1, 2, 3, null])), [5]).helyes, false);
  is(M.lep(f([1, 2, 3, null]), M.kezdoAllapot(f([1, 2, 3, null])), [4]).kesz, true);
});

Deno.test('MIN-01 – kétértelmű sor nem egyértelmű (1, 2, ? lehet 3 vagy 1)', () => {
  ok(M.osszesMegoldas(f([1, 2, null])) > 1);
  is(M.osszesMegoldas(f([1, 2, 3, null])), 1);
});

Deno.test(`MIN-01 – minden fokozat × ${N} mag: pontosan egy válasz, nincs eleve kész, tükör csak magasabb fokozaton`, () => {
  const tukorFok = new Set();
  tomegesen(M, N, (x, fok) => {
    is(M.osszesMegoldas(x), 1);
    ok(x.csapok.includes(null), 'van hiányzó csap');
    ok(x.csapok.every(c => c === null || (Number.isInteger(c) && c >= 1 && c <= 9)));
    if (x.tukor) tukorFok.add(fok);
  });
  ok(!tukorFok.has(0) && !tukorFok.has(1), 'tükrözés nincs a két legkönnyebb fokozaton');
  ok(tukorFok.has(2) || tukorFok.has(3), 'tükrözés előfordul');
});
