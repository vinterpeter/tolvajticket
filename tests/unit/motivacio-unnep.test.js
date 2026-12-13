// E4 – motivacio.unnepSor, lejatszhato, nyugtaz (tesztesetek UNN-01/02/06 és JEL-14/16 tiszta része; spec „Ünneplési sor”; terv 3.1, 4.3; D12, D27).
//
// SZERZŐDÉS:
//   unnepSor(fugg, lezaras) → új fugg; lezaras = { szint: 2…6 | null, jelenet: <JELENETEK eleme> | null } (a lezárás által adott szintlépés és jelenet; a
//     tesztek mindkét mezőt megadják). Eredmény: [ …a nem-jelvény elemek az eredeti sorrendben, szint?, jelenet?, jelvenyek? ]; a fugg minden
//     { t:'jelvenyek', ids } eleme egyetlen összevont elembe olvad (az id-k a megjelenés sorrendjében, ismétlés nélkül; nincs üres elem).
//   lejatszhato(elem, { munkaNyitva, feladvanyNyitva }) → bool: atallas és jelenet: ha nincs nyitott feladvány; szint és jelvenyek: csak küldetésen kívül.
//   nyugtaz(fugg) → az első elem nélkül (üres sorra üres sor). Egyik sem módosítja a bemenetet.
import { deepStrictEqual as eq, strictEqual as is } from 'node:assert/strict';
import { motivacio, deepFreeze } from './_motivacio.js';

const un = async (fugg, lezaras) => (await motivacio('unnepSor')).unnepSor(deepFreeze(structuredClone(fugg)), deepFreeze(structuredClone(lezaras)));
const J = (...ids) => ({ t: 'jelvenyek', ids });
const SZ = n => ({ t: 'szint', n });
const JEL = id => ({ t: 'jelenet', id });
const NINCS = { szint: null, jelenet: null };

Deno.test('UNN-02 – sorrend: a küldetés közben felvett jelvény-elemek a lezáráskor egybeolvadnak, a szintlépés és a jelenet mögé kerülnek', async () => {
  const r = await un([J('kulcsminta-bronz'), J('szampar-bronz')], { szint: 2, jelenet: 'szint-2' });
  eq(r, [SZ(2), JEL('szint-2'), J('kulcsminta-bronz', 'szampar-bronz')]);
});

Deno.test('JEL-14 – összevonás: egy lezárás 3 jelvénye egy elemben (a küldetés közbeni és a lezáráskor járók együtt), ismétlés nélkül', async () => {
  const r = await un([J('kulcsminta-bronz'), J('szampar-bronz', 'teljesitve-1'), J('teljesitve-1', 'eszrevetlen-1')], NINCS);
  eq(r, [J('kulcsminta-bronz', 'szampar-bronz', 'teljesitve-1', 'eszrevetlen-1')]);
});

Deno.test('UNN-01 – szintlépés jelvény nélkül: [szint, jelenet]', async () => {
  eq(await un([], { szint: 2, jelenet: 'szint-2' }), [SZ(2), JEL('szint-2')]);
});

Deno.test('UNN-01b – jelenet szintlépés nélkül (Finálé): a jelvények a jelenet mögött', async () => {
  eq(await un([J('teljesitve-6', 'finale')], { szint: null, jelenet: 'finale' }), [JEL('finale'), J('teljesitve-6', 'finale')]);
});

Deno.test('UNN-06 – ha nincs lezárás-esemény, a jelvények a sor végére kerülnek, a többi elem előbb marad; a sorrend a jelvény-elem nélkül változatlan', async () => {
  eq(await un([J('kulcsminta-bronz'), JEL('szint-1')], NINCS), [JEL('szint-1'), J('kulcsminta-bronz')]);
  const atallas = { t: 'atallas', jelvenyek: ['teljesitve-1'], finale: false };
  eq(await un([atallas, JEL('szint-1')], NINCS), [atallas, JEL('szint-1')]);
  eq(await un([], NINCS), []);
});

Deno.test('UNN-03b – a meg nem nyugtázott korábbi elemek előbb szólnak, mint az újak (az átállási elem is elöl marad)', async () => {
  const atallas = { t: 'atallas', jelvenyek: ['teljesitve-2'], finale: false };
  eq(await un([atallas, SZ(2), J('allkep-bronz')], { szint: 3, jelenet: 'szint-3' }), [atallas, SZ(2), SZ(3), JEL('szint-3'), J('allkep-bronz')]);
});

Deno.test('UNN-09 – tisztaság: a bemenet nem módosul (fagyasztott), az eredmény új tömb', async () => {
  const fugg = deepFreeze([J('kulcsminta-bronz')]);
  const { unnepSor } = await motivacio('unnepSor');
  const r = unnepSor(fugg, deepFreeze({ szint: 2, jelenet: 'szint-2' }));
  is(r === fugg, false); is(fugg.length, 1); eq(fugg[0].ids, ['kulcsminta-bronz']);
});

Deno.test('UNN-10 – lejatszhato: az atallas és a jelenet küldetés közben is szólhat, ha nincs nyitott feladvány; a szint és a jelvények csak küldetésen kívül', async () => {
  const { lejatszhato } = await motivacio('lejatszhato');
  const atallas = { t: 'atallas', jelvenyek: [], finale: false };
  for (const [elem, nev] of [[atallas, 'atallas'], [JEL('szint-1'), 'jelenet']]) {
    is(lejatszhato(elem, { munkaNyitva: false, feladvanyNyitva: false }), true, `${nev}: küldetésen kívül`);
    is(lejatszhato(elem, { munkaNyitva: true, feladvanyNyitva: false }), true, `${nev}: küldetésben, feladvány nélkül`);
    is(lejatszhato(elem, { munkaNyitva: true, feladvanyNyitva: true }), false, `${nev}: nyitott feladvány`);
  }
  for (const [elem, nev] of [[SZ(2), 'szint'], [J('kulcsminta-bronz'), 'jelvenyek']]) {
    is(lejatszhato(elem, { munkaNyitva: false, feladvanyNyitva: false }), true, `${nev}: küldetésen kívül`);
    is(lejatszhato(elem, { munkaNyitva: true, feladvanyNyitva: false }), false, `${nev}: küldetésben`);
    is(lejatszhato(elem, { munkaNyitva: true, feladvanyNyitva: true }), false, `${nev}: nyitott feladvány`);
  }
});

Deno.test('UNN-11 – nyugtaz: az első elemet veszi le; egy elemnél üres sor; üres sorra üres sor; a bemenet nem módosul', async () => {
  const { nyugtaz } = await motivacio('nyugtaz');
  const fugg = deepFreeze([SZ(2), JEL('szint-2'), J('kulcsminta-bronz')]);
  eq(nyugtaz(fugg), [JEL('szint-2'), J('kulcsminta-bronz')]);
  eq(nyugtaz(nyugtaz(fugg)), [J('kulcsminta-bronz')]);
  eq(nyugtaz(deepFreeze([SZ(2)])), []);
  eq(nyugtaz(deepFreeze([])), []);
  is(fugg.length, 3);
});
