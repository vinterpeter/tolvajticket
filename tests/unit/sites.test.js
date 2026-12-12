// E5 – helyszín-makett magokból (terv 6. pont; MAK-01, MAK-03, MAK-04/05 tiszta előellenőrzése, MAK-06).
import { deepStrictEqual as eq, strictEqual as is, ok, notDeepStrictEqual as ne } from 'node:assert/strict';
import { general } from '../../src/sites/gen.js';
import { kameraIllesztes } from '../../src/sites/kamera.js';
import { ellenoriz, NEZETEK } from '../../src/sites/lathatosag.js';
import { HELYSZINEK } from '../../src/data/helyszinek.js';

const FOKOK = [1, 2, 3, 4, 5, 6];

Deno.test('MAK-01 – ugyanaz a mag ugyanazt a makettet adja; a leíró tiszta JSON', () => {
  for (const fok of FOKOK) for (let mag = 0; mag < 20; mag++) {
    const a = general(fok, mag), b = general(fok, mag);
    eq(a, b);
    eq(JSON.parse(JSON.stringify(a)), a);
  }
});

Deno.test('Leíró – a pontok a helyszín pontsorát követik; van épület, járókelő, időszak', () => {
  for (const fok of FOKOK) {
    const l = general(fok, 3);
    eq(l.pontok.map(p => p.id), HELYSZINEK[fok].pontok.map(p => p.id));
    for (const p of l.pontok) ok([p.x, p.y, p.z].every(Number.isFinite));
    ok(l.epuletek.length >= 1); ok(l.jarokelok.length >= 1);
    ok(['nappal', 'este'].includes(l.idoszak));
    ok(typeof l.ujjlenyomat === 'string' && l.ujjlenyomat.length >= 8);
  }
});

Deno.test('MAK-03 – fokonként 20 mag: páronként eltérő, és nem csak színben (alaprajz vagy pontelrendezés is)', () => {
  const alaprajz = l => JSON.stringify([l.sablon, l.tukor, l.epuletek.map(e => [Math.round(e.x), Math.round(e.z), Math.round(e.w), Math.round(e.d)]), l.pontok.map(p => [Math.round(p.x), Math.round(p.z)])]);
  for (const fok of FOKOK) {
    const ls = Array.from({ length: 20 }, (_, m) => general(fok, m));
    is(new Set(ls.map(l => l.ujjlenyomat)).size, 20, `fok ${fok} ujjlenyomat`);
    is(new Set(ls.map(alaprajz)).size, 20, `fok ${fok} alaprajz`);
    is(new Set(ls.map(l => l.valtozat)).size, 20, `fok ${fok} diszkrét változat`);
  }
});

Deno.test('MAK-08 (logikai fele) – egymást követő magok mindig más diszkrét változatot adnak', () => {
  for (const fok of FOKOK) for (let m = 1000; m < 1100; m++) ne(general(fok, m).valtozat, general(fok, m + 1).valtozat);
});

Deno.test('MAK-06 – fokonként 20 mag között nappal és este is előfordul', () => {
  for (const fok of FOKOK) {
    const idok = new Set(Array.from({ length: 20 }, (_, m) => general(fok, m).idoszak));
    ok(idok.has('nappal') && idok.has('este'), `fok ${fok}`);
  }
});

Deno.test('Kamera – kameraIllesztes determinisztikus, a pontok felé néz, minden képarányra', () => {
  const l = general(4, 7);
  for (const n of NEZETEK) {
    const k = kameraIllesztes(l, n.w / n.h);
    eq(k, kameraIllesztes(l, n.w / n.h));
    ok([...k.pos, ...k.cel, k.fov].every(Number.isFinite));
    ok(k.pos[1] > k.cel[1], 'felülről néz');
  }
});

Deno.test('MAK-04 / MAK-05 (tiszta előellenőrzés) – 6 fok × 50 mag × 5 nézet: minden pont a képen, szegéllyel, nem takart, ≥ 64 pont távolság', () => {
  is(NEZETEK.length, 5);
  const rossz = [];
  for (const fok of FOKOK) for (let mag = 0; mag < 50; mag++) {
    const l = general(fok, mag);
    for (const n of NEZETEK) {
      const r = ellenoriz(l, n);
      if (!r.ok) rossz.push(`fok ${fok} mag ${mag} ${n.nev}: ${r.okok.join('; ')}`);
    }
  }
  eq(rossz, []);
});

Deno.test('Láthatóság – az ellenőrző észreveszi a takart és a képen kívüli pontot (ellenpélda)', () => {
  const l = general(1, 0);
  const n = NEZETEK[0];
  const kint = { ...l, pontok: l.pontok.map((p, i) => (i === 0 ? { ...p, x: p.x + 10000 } : p)) };
  is(ellenoriz(kint, n, { kamera: kameraIllesztes(l, n.w / n.h) }).ok, false);
  const k = kameraIllesztes(l, n.w / n.h);
  const p0 = l.pontok[0];
  // egy hatalmas épület a kamera és az első pont között
  const fal = { x: (k.pos[0] + p0.x) / 2, z: (k.pos[2] + p0.z) / 2, w: 400, d: 400, h: 400, tipus: 'teszt' };
  is(ellenoriz({ ...l, epuletek: [...l.epuletek, fal] }, n, { kamera: k }).ok, false);
});
