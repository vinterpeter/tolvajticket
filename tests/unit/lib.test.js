// E1 – segédmodulok: véletlen (determinizmus), magyar formák (K14, K24)
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { mulberry32, hashMag, kever, egesz } from '../../src/lib/rng.js';
import { ft, tol, val, szintTol } from '../../src/lib/magyar.js';

Deno.test('rng – ugyanaz a mag ugyanazt a sorozatot adja, más mag mást', () => {
  const a = mulberry32(42), b = mulberry32(42), c = mulberry32(43);
  const sa = Array.from({ length: 5 }, a), sb = Array.from({ length: 5 }, b), sc = Array.from({ length: 5 }, c);
  eq(sa, sb);
  ok(sa.some((x, i) => x !== sc[i]));
  ok(sa.every(x => x >= 0 && x < 1));
});

Deno.test('rng – hashMag determinisztikus, uint32, a sorrend számít', () => {
  is(hashMag(1, 2, 3), hashMag(1, 2, 3));
  ok(hashMag(1, 2, 3) !== hashMag(3, 2, 1));
  const h = hashMag(123456789, 5, 0);
  ok(Number.isInteger(h) && h >= 0 && h <= 0xffffffff);
});

Deno.test('rng – egesz a zárt intervallumban marad, kever permutáció', () => {
  const r = mulberry32(7);
  for (let i = 0; i < 1000; i++) { const x = egesz(r, 3, 6); ok(x >= 3 && x <= 6 && Number.isInteger(x)); }
  const t = [1, 2, 3, 4, 5, 6, 7, 8];
  eq([...kever(r, t)].sort((x, y) => x - y), t);
});

Deno.test('K14 / IRP-11 – pénz formája ezres tagolással, nem törő szóközzel', () => {
  const N = ' ';
  is(ft(0), `0${N}Ft`);
  is(ft(1000), `1${N}000${N}Ft`);
  is(ft(184000), `184${N}000${N}Ft`);
  is(ft(1000000), `1${N}000${N}000${N}Ft`);
  is(ft(500), `500${N}Ft`);
  // normalizált szóközzel a tesztesetek alakja
  is(ft(10000).replace(/\s/g, ' '), '10 000 Ft');
});

Deno.test('K24 – -tól/-től toldalék és „Szint N-től” felirat', () => {
  eq([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 100].map(tol),
    ['1-től', '2-től', '3-tól', '4-től', '5-től', '6-tól', '7-től', '8-tól', '9-től', '10-től', '20-tól', '100-tól']);
  is(szintTol(2), 'Szint 2-től');
  is(szintTol(3), 'Szint 3-tól');
  is(szintTol(6), 'Szint 6-tól');
});

Deno.test('-val/-vel toldalék a nyomokhoz (kódfejtő mondatai)', () => {
  eq([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(val),
    ['1-gyel', '2-vel', '3-mal', '4-gyel', '5-tel', '6-tal', '7-tel', '8-cal', '9-cel', '10-zel',
     '20-szal', '30-cal', '40-nel', '50-nel', '60-nal', '70-nel', '80-nal', '90-nel', '100-zal']);
});
