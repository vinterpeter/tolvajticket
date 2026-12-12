// MIN-06 – Felvételek törlése, fájlkereső
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as M from '../../../src/puzzles/fajlkereso.js';
import { tomegesen, N } from './_kozos.js';

Deno.test('MIN-06 – számpélda: „3-as kamera, 8 és 9 óra között” (K22: [8:00, 9:00))', () => {
  const sz = { kamera: 3, tol: { ora: 8, perc: 0 }, ig: { ora: 9, perc: 0 } };
  is(M.megfelel({ kamera: 3, ora: 8, perc: 15 }, sz), true);
  is(M.megfelel({ kamera: 3, ora: 9, perc: 30 }, sz), false);
  is(M.megfelel({ kamera: 2, ora: 8, perc: 30 }, sz), false);
  is(M.megfelel({ kamera: 3, ora: 9, perc: 0 }, sz), false);
});

Deno.test('MIN-06 – az analóg óra mutatói', () => {
  eq(M.mutatoSzog(3, 0), { ora: 90, perc: 0 });
  eq(M.mutatoSzog(8, 30), { ora: 255, perc: 180 });
  eq(M.mutatoSzog(12, 15), { ora: 7.5, perc: 90 });
  eq(M.mutatoSzog(9, 45), { ora: 292.5, perc: 270 });
});

Deno.test(`MIN-06 – minden fokozat × ${N}: ≥ 1 kijelölendő és ≥ 1 nem, egyértelmű, határidő nincs, analóg óra a magasabb fokozaton`, () => {
  const analog = new Set();
  tomegesen(M, N, (f, fok) => {
    const jo = f.fajlok.filter(x => M.megfelel(x, f.szabaly));
    ok(jo.length >= 1 && jo.length < f.fajlok.length);
    is(new Set(f.fajlok.map(x => x.id)).size, f.fajlok.length);
    for (const x of f.fajlok) for (const h of [f.szabaly.tol, f.szabaly.ig]) if (h) ok(!(x.ora === h.ora && x.perc === h.perc), 'nincs határidő');
    if (f.analog) analog.add(fok);
    const r = M.lep(f, M.kezdoAllapot(f), { kijelolt: jo.slice(1).map(x => x.id) });
    if (jo.length > 1) is(r.helyes, false, 'hiányos kijelölés hiba');
  });
  ok(!analog.has(0) && analog.size > 0);
});
