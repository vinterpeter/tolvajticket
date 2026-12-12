// E0 – a v1-korpusz (MIG-K1…K6) és a befagyasztott régi betöltő. A korpusz a MAI betöltővel ép (bizonyítja, hogy valós formátum).
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { betolt } from '../../src/mentes.js';
import { betolt as regiBetolt } from '../regi/src/mentes.js';
import { K6 } from '../korpusz/MIG-K6.js';

const EP = ['MIG-K1', 'MIG-K2', 'MIG-K3', 'MIG-K4', 'MIG-K5', 'MIG-K5b'];
const olvas = id => Deno.readTextFileSync(new URL(`../korpusz/${id}.json`, import.meta.url));
const UJ = { ujMag: 777 };

for (const id of EP) {
  Deno.test(`${id}: a mai betöltővel ép (forras 'ep'), a mezők egyeznek a nyers értékkel`, () => {
    const nyers = olvas(id);
    ok(!nyers.endsWith('\n'), 'pontos karaktersor, záró újsor nélkül');
    const r = betolt(nyers, UJ);
    eq(r.javitottMezok, []); is(r.forras, 'ep');
    eq(r.allas, JSON.parse(nyers));
  });
}
Deno.test('MIG-K5b: a K5-től csak kesz, nyitas, proba tér el', () => {
  const a = JSON.parse(olvas('MIG-K5')), b = JSON.parse(olvas('MIG-K5b'));
  eq([b.munka.kesz, b.munka.nyitas, b.munka.proba], [2, 3, 6]);
  eq({ ...b, munka: { ...b.munka, kesz: 4, nyitas: 5, proba: 8 } }, a);
});
Deno.test('MIG-K6: 17 sérült alak, mind javított vagy új; a prototípus nem szennyeződik', () => {
  const k = K6();
  is(k.length, 17);
  is(new Set(k.map(e => e.nev)).size, 17);
  for (const { nev, nyers } of k) {
    const r = betolt(nyers, UJ);
    ok(['javitott', 'uj'].includes(r.forras), `${nev}: ${r.forras}`);
  }
  is({}.penz, undefined);
  ok(k.some(e => e.nyers.length > 300 * 1024), 'van 300 KB-os szemétmező');
});
Deno.test('MIG-K6: az egyetlen módosítás a K2-ből (nem a szemét, nem a JSON-hibák)', () => {
  const k2 = JSON.parse(olvas('MIG-K2'));
  for (const nev of ['penz -500', 'gyanu 150']) {
    const e = K6().find(x => x.nev.startsWith(nev)); ok(e, nev);
    ok(Object.keys(JSON.parse(e.nyers)).length >= Object.keys(k2).length);
  }
});
Deno.test('befagyasztott régi betöltő: importálható, K1-re ugyanazt adja, mint a mai', () => {
  const nyers = olvas('MIG-K1');
  eq(regiBetolt(nyers, UJ), betolt(nyers, UJ));
  is(regiBetolt(nyers, UJ).forras, 'ep');
});
Deno.test('befagyasztott régi betöltő: az új (v2) értéket jövőbelinek látja', () => {
  is(regiBetolt('{"v":2,"penz":1}', UJ).forras, 'jovobeli');
});
