// MIN-04 – GPS kiiktatása, robotprogram
import { strictEqual as is, ok } from 'node:assert/strict';
import * as M from '../../../src/puzzles/robot.js';
import { tomegesen, N } from './_kozos.js';

Deno.test('MIN-04 – számpélda: 3×3, (0,0) → (2,0); akadály nélkül [→,→] célba ér, akadállyal (1,0)-n nem', () => {
  const f = { tipus: 'robot', fokozat: 0, utmutato: 'x', w: 3, h: 3, start: { x: 0, y: 0 }, cel: { x: 2, y: 0 }, akadalyok: [], maxHossz: 6, ismetles: false };
  is(M.lep(f, M.kezdoAllapot(f), { program: ['jobbra', 'jobbra'] }).kesz, true);
  const g = { ...f, akadalyok: [[1, 0]] };
  is(M.lep(g, M.kezdoAllapot(g), { program: ['jobbra', 'jobbra'] }).helyes, false);
  is(M.lep(f, M.kezdoAllapot(f), { program: ['balra'] }).helyes, false, 'pályáról lelépni hiba');
  is(M.lep(f, M.kezdoAllapot(f), { program: Array(7).fill('jobbra') }).helyes, false, 'túl hosszú program');
});

Deno.test('MIN-04 – ismétlésblokk csak ott, ahol engedett', () => {
  const f = { tipus: 'robot', fokozat: 3, utmutato: 'x', w: 4, h: 1, start: { x: 0, y: 0 }, cel: { x: 3, y: 0 }, akadalyok: [], maxHossz: 2, ismetles: true };
  is(M.lep(f, M.kezdoAllapot(f), { program: [{ ismet: 3, irany: 'jobbra' }] }).kesz, true);
  const g = { ...f, ismetles: false, maxHossz: 6 };
  is(M.lep(g, M.kezdoAllapot(g), { program: [{ ismet: 3, irany: 'jobbra' }] }).helyes, false);
});

Deno.test(`MIN-04 – minden fokozat × ${N}: van akadálykerülő út a megengedett hosszon belül, ismétlés csak magasabb fokozaton`, () => {
  const ism = new Set();
  tomegesen(M, N, (f, fok) => {
    ok(!(f.start.x === f.cel.x && f.start.y === f.cel.y));
    if (f.ismetles) ism.add(fok);
    ok(M.megold(f)[0].program.length <= f.maxHossz);
  });
  ok(!ism.has(0) && !ism.has(1) && ism.size > 0);
});
