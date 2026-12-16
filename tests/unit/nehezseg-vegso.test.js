// E3 – nehezseg.js: vegsoFokozat(kiindulo, eltolas, konnyites, nagyonNehez) (MOD-31 a…n; spec: előbb vágás, utána könnyítés).
// A `kiindulo` a „fok alapfokozata (+1 eszköz nélkül)” a tesztesetek szerint; a „nagyon nehéz” pont kiindulója 3.
import { strictEqual as is } from 'node:assert/strict';

async function vf(...a) {
  let m;
  try { m = await import('../../src/nehezseg.js'); } catch (e) { throw new Error(`HIÁNYZIK: src/nehezseg.js nem tölthető be – ${e.message}`); }
  return m.vegsoFokozat(...a);
}

Deno.test('MOD-31 a – 1. fok zár, Zárfeltörő: max(0, k(0+0) − 0) = 0', async () => is(await vf(0, 0, 0, false), 0));
Deno.test('MOD-31 b – eszköz nélkül: 0+1 = 1', async () => is(await vf(1, 0, 0, false), 1));
Deno.test('MOD-31 c – +1 eltolás: k(2) = 2', async () => is(await vf(1, 1, 0, false), 2));
Deno.test('MOD-31 d – alsó vágás: k(−1) = 0', async () => is(await vf(0, -1, 0, false), 0));
Deno.test('MOD-31 e – felső vágás: 5. fok, nincs eszköz: k(2+1+1 = 4) = 3', async () => is(await vf(3, 1, 0, false), 3));
Deno.test('MOD-31 f – előbb vágás, utána könnyítés: k(4) = 3; 3 − 1 = 2 (fordítva 3 lenne)', async () => is(await vf(3, 1, 1, false), 2));
Deno.test('MOD-31 g – sok könnyítés: max(0, 3 − 4) = 0', async () => is(await vf(3, 1, 4, false), 0));
Deno.test('MOD-31 h – nagyon nehéz pont: az eltolás nem hat: +1 / 0 könnyítés → 3', async () => is(await vf(3, 1, 0, true), 3));
Deno.test('MOD-31 h – nagyon nehéz pont: −1 eltolás, 1 könnyítés → 3 − 1 = 2', async () => is(await vf(3, -1, 1, true), 2));
Deno.test('MOD-31 i – 6. fok riasztó, Drótvágó: k(2−1) = 1; 1 − 1 = 0', async () => is(await vf(2, -1, 1, false), 0));
Deno.test('MOD-31 j – 3. fok GPS, Jelzavaró: k(1+1) = 2; 2 − 1 = 1', async () => is(await vf(1, 1, 1, false), 1));
Deno.test('MOD-31 k – profi + Kézzel csinálom: alap nehézség 1; k(2) = 2', async () => is(await vf(1, 1, 0, false), 2));
Deno.test('MOD-31 l – 2. fok bekötés: k(−1) = 0; max(0, −2) = 0', async () => is(await vf(0, -1, 2, false), 0));
Deno.test('MOD-31 m – 4. fok kassza, Sztetoszkóp nélkül: 1+1 = 2; k(3) = 3', async () => is(await vf(2, 1, 0, false), 3));
Deno.test('MOD-31 n – zöld hullám, Forgalomirányító nélkül (eltolás 0), 1 könnyítés: 2 − 1 = 1', async () => is(await vf(2, 0, 1, false), 1));

Deno.test('MOD-31 – a nagyon nehéz pontra az eltolás semmilyen értéken nem hat', async () => {
  for (const e of [-1, 0, 1]) is(await vf(3, e, 0, true), 3, `eltolas ${e}`);
});
Deno.test('MOD-31 – nem nagyon nehéz pontnál az eltolás a 0…3 sávra vágott, a könnyítés után sem negatív', async () => {
  for (const k of [0, 1, 2, 3]) for (const e of [-1, 0, 1]) for (const kn of [0, 1, 2, 3, 4]) {
    const vart = Math.max(0, Math.min(3, Math.max(0, k + e)) - kn);
    is(await vf(k, e, kn, false), vart, `kiindulo ${k}, eltolas ${e}, konnyites ${kn}`);
  }
});
