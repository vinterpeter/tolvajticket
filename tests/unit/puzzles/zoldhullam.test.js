// MIN-08 – Menekülés, zöld hullám
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as M from '../../../src/puzzles/zoldhullam.js';
import { tomegesen, N } from './_kozos.js';
import { mulberry32 } from '../../../src/lib/rng.js';

Deno.test('MIN-08 – számpélda: 3 lámpa sorban, mind piros; a középső kapcsolása mind a hármat váltja', () => {
  const szomszedok = [[1], [0, 2], [1]];
  eq(M.kapcsol([0, 0, 0], szomszedok, 1), [1, 1, 1]);
  eq(M.kapcsol([0, 0, 0], szomszedok, 0), [1, 1, 0]);
  const f = { tipus: 'zoldhullam', fokozat: 0, utmutato: 'x', szomszedok, kezdo: [0, 0, 0], cel: [1, 1, 1], idokeret: 30 };
  is(M.lep(f, M.kezdoAllapot(f), { kapcsolasok: [1] }).kesz, true);
  is(M.lep(f, M.kezdoAllapot(f), { kapcsolasok: [0] }).helyes, false);
  is(M.lep(f, M.kezdoAllapot(f), { lejart: true }).helyes, false);
});

Deno.test(`MIN-08 – minden fokozat × ${N}: a cél elérhető, a kezdőállapot nem cél`, () => {
  tomegesen(M, N, f => {
    ok(JSON.stringify(f.kezdo) !== JSON.stringify(f.cel));
    is(f.szomszedok.length, f.kezdo.length);
  });
});

Deno.test('K7 / BOL-14 – az időkeret a menekülőautó lámpaidejével nő', () => {
  const r = () => mulberry32(5);
  const k = [1.0, 1.3, 1.6].map(lampaIdo => M.general(r(), 1, { lampaIdo }).idokeret);
  ok(k[0] < k[1] && k[1] < k[2]);
  const f = M.general(r(), 1, { lampaIdo: 1.3 });
  is(f.idokeret, 10 + 1.3 * 5 * f.minLepes);
});
