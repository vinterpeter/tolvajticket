// MIN-03 – Riasztó kikapcsolása, áramkör-kirakó
import { strictEqual as is, ok } from 'node:assert/strict';
import * as M from '../../../src/puzzles/aramkor.js';
import { tomegesen, N } from './_kozos.js';

Deno.test('MIN-03 – kézi példa: 1×2 egyenes darabok, forrás nyugatról, cél keletre', () => {
  const f = { tipus: 'aramkor', fokozat: 0, utmutato: 'x', w: 2, h: 1,
    forras: { x: 0, y: 0, irany: 3 }, cel: { x: 1, y: 0, irany: 1 },
    darabok: [{ alak: 'egyenes', forg: 0 }, { alak: 'egyenes', forg: 0 }] };
  is(M.osszekotve(f, [0, 0]), false); // függőleges állás
  is(M.osszekotve(f, [1, 1]), true);  // vízszintes
  is(M.lep(f, M.kezdoAllapot(f), { forg: [1, 1] }).kesz, true);
  is(M.lep(f, M.kezdoAllapot(f), { forg: [1, 0] }).helyes, false);
});

Deno.test(`MIN-03 – minden fokozat × ${N}: mindig van megoldó forgatás, a kezdőállapot nem kész, a rács a fokozattal nő`, () => {
  const meret = [];
  tomegesen(M, N, (f, fok) => {
    is(M.osszekotve(f, f.darabok.map(d => d.forg)), false);
    meret[fok] = Math.max(meret[fok] ?? 0, f.w * f.h);
  });
  for (let i = 1; i < meret.length; i++) ok(meret[i] >= meret[i - 1]);
});
