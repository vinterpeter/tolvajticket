// E4 – motivacio.csillag (tesztesetek CSI-01…CSI-03, CSI-05 tiszta része, CSI-07…CSI-10; spec Játékszámok „Fejlődésem csillag”; Megerősítendő 9; terv 3.2, 4.3).
// csillag(stat, tipus) → { csillag: 0…4, gyakorlod: bool }; a `stat[tipus]` = 4 fokozat × [indit, tiszta, nehez, auto, hibak, ido_mp, konnyites].
// 1 + a legmagasabb tisztán megoldott fokozat; nincs kimenet (tiszta + nehéz = 0) → 0; van kimenet, de nincs tiszta → 1 és gyakorlod = true.
// A „Már tudod” mondat a fokozat szövegével és a képesség ← típus leképezés az E6/E7 dolga (nem tesztelt itt).
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { motivacio, deepFreeze } from './_motivacio.js';

const nulla = () => [0, 0, 0, 0, 0, 0, 0];
/** sorok: { fokozat: [indit, tiszta, nehez, auto] } → 4 soros stat-tömb */
const sor = (m = {}) => [0, 1, 2, 3].map(f => { const r = nulla(); if (m[f]) [r[0], r[1], r[2], r[3]] = m[f]; return r; });
const cs = async (stat, tipus) => (await motivacio('csillag')).csillag(deepFreeze(structuredClone(stat)), tipus);

Deno.test('CSI-01 – üres állapot: nincs adat, nincs típus-sor vagy csupa nulla sor → 0 csillag, nincs „gyakorlod”', async () => {
  for (const stat of [{}, { szampar: sor() }, { szampar: undefined }]) {
    const r = await cs(stat, 'szampar'); is(r.csillag, 0); is(r.gyakorlod, false);
  }
  const nincsStat = await (await motivacio('csillag')).csillag(undefined, 'szampar'); is(nincsStat.csillag, 0);
});

Deno.test('CSI-02 – csak nehéz kimenet (a 0. és az 1. fokozaton) → 1 csillag és gyakorlod', async () => {
  const r = await cs({ szampar: sor({ 0: [3, 0, 2, 0], 1: [2, 0, 1, 0] }) }, 'szampar');
  is(r.csillag, 1); is(r.gyakorlod, true);
});

Deno.test('CSI-03 – 0 → 1 … 3 → 4 csillag a legmagasabb tiszta fokozattal; tisztánál nincs gyakorlod', async () => {
  for (const f of [0, 1, 2, 3]) {
    const r = await cs({ kulcsminta: sor({ [f]: [1, 1, 0, 0] }) }, 'kulcsminta');
    is(r.csillag, f + 1, `fokozat ${f}`); is(r.gyakorlod, false);
  }
});

Deno.test('CSI-03b – a legmagasabb fokozat dönt, a közbülső üres fokozat nem számít; a többi típus sora nem hat', async () => {
  const stat = { kulcsminta: sor({ 0: [4, 4, 0, 0], 2: [2, 1, 1, 0] }), robot: sor({ 3: [1, 1, 0, 0] }) };
  is((await cs(stat, 'kulcsminta')).csillag, 3);
  is((await cs(stat, 'robot')).csillag, 4);
  is((await cs(stat, 'szampar')).csillag, 0);
});

Deno.test('CSI-07 – az automata és a félbe nem számít: 10 automata, 10 félbe indítás → 0 csillag, nincs gyakorlod', async () => {
  const r = await cs({ aramkor: sor({ 0: [10, 0, 0, 10], 1: [10, 0, 0, 0] }) }, 'aramkor');
  is(r.csillag, 0); is(r.gyakorlod, false);
});

Deno.test('CSI-08 – tiszta 0. fokozat és nehéz 2. fokozat: 1 csillag, nincs „gyakorlod” (a tiszta dönt)', async () => {
  const r = await cs({ allkep: sor({ 0: [2, 2, 0, 0], 2: [3, 0, 3, 0] }) }, 'allkep');
  is(r.csillag, 1); is(r.gyakorlod, false);
});

Deno.test('CSI-09 – a csillag a tartós összesítőből jön: tiszta 3. fokozat (régi) + azóta csak nehéz → 4 csillag', async () => {
  const r = await cs({ fajlkereso: sor({ 3: [20, 1, 19, 0] }) }, 'fajlkereso');
  is(r.csillag, 4); is(r.gyakorlod, false);
});

Deno.test('CSI-10 – a „nagyon nehéz” pont tiszta megoldása (3. fokozat) számít: 4 csillag', async () => {
  is((await cs({ aramkor: sor({ 3: [1, 1, 0, 0] }) }, 'aramkor')).csillag, 4);
});

Deno.test('CSI-05 – csak nő: a számlálók növelésével (stat monoton) a csillag sosem csökken; a 8 típus mind működik', async () => {
  const { csillag } = await motivacio('csillag');
  const tipusok = ['kulcsminta', 'szampar', 'aramkor', 'robot', 'allkep', 'fajlkereso', 'kodfejto', 'zoldhullam'];
  let mag = 12345; const rnd = n => { mag = (Math.imul(mag, 1103515245) + 12345) >>> 0; return (mag >>> 8) % n; };
  for (const t of tipusok) {
    const stat = { [t]: sor() }; let elozo = 0;
    for (let lepes = 0; lepes < 60; lepes++) {
      const r = stat[t][rnd(4)]; r[rnd(7)] += rnd(3);
      const c = csillag(structuredClone(stat), t).csillag;
      ok(c >= elozo, `${t}: ${elozo} → ${c}`); ok(c >= 0 && c <= 4 && Number.isInteger(c));
      elozo = c;
    }
  }
  // CSI-05 konkrét: tiszta 2 → 3 csillag; további alacsonyabb tiszta és nehéz sorok nem csökkentik
  const stat = { kulcsminta: sor({ 2: [1, 1, 0, 0] }) };
  is(csillag(structuredClone(stat), 'kulcsminta').csillag, 3);
  stat.kulcsminta[0][1] += 5; stat.kulcsminta[0][0] += 5; stat.kulcsminta[1][2] += 3; stat.kulcsminta[1][0] += 3;
  is(csillag(structuredClone(stat), 'kulcsminta').csillag, 3);
});

Deno.test('CSI-13 – a bemenetet nem módosítja (fagyasztott stat)', async () => {
  const stat = deepFreeze({ szampar: sor({ 1: [2, 2, 0, 0] }) });
  is((await motivacio('csillag')).csillag(stat, 'szampar').csillag, 2);
  eq(stat.szampar[1], [2, 2, 0, 0, 0, 0, 0]);
});
