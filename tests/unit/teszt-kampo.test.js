// E0 – a tesztkampó tiszta függvényei: álóra, láthatóság, napló (terv 8. pont, ADR-001, D22).
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { most, lathato, naplo, telepitTesztKampo } from '../../src/teszt-kampo.js';

/** Kampóobjektummal (vagy anélkül) futtat; a window-t mindig takarítja. */
function kampoval(kampo, f) {
  const elozo = Object.getOwnPropertyDescriptor(globalThis, 'window');
  if (kampo) globalThis.window = { __TOLVAJTICKET_TESZT__: kampo };
  try { return f(); } finally { if (elozo) Object.defineProperty(globalThis, 'window', elozo); else delete globalThis.window; }
}
const telepit = (kampo, extra = {}) => {
  let api = null;
  kampo.kesz = a => { api = a; };
  kampoval(kampo, () => telepitTesztKampo({ allas: () => ({ v: 1 }), makett: () => null, general: () => null, TICKET: {}, hang: null, ...extra }));
  return api;
};

Deno.test('most: kampó nélkül Date.now()', () => {
  const elotte = Date.now(); const x = kampoval(null, most); const utana = Date.now();
  ok(x >= elotte && x <= utana, `${x}`);
});
Deno.test('most: kampóval az álóra értéke; kampó most() nélkül Date.now()', () => {
  is(kampoval({ most: () => 1234567 }, most), 1234567);
  const elotte = Date.now(); const x = kampoval({}, most); ok(x >= elotte && x <= Date.now());
});
Deno.test('lathato: DOM nélkül igaz; kampóval a kampó értéke', () => {
  is(kampoval(null, lathato), true);
  is(kampoval({ lathato: () => false }, lathato), false);
  is(kampoval({ lathato: () => true }, lathato), true);
  is(kampoval({}, lathato), true);
});
Deno.test('lathato: kampó nélkül a document.visibilityState-et olvassa', () => {
  globalThis.document = { visibilityState: 'hidden' };
  try { is(kampoval(null, lathato), false); globalThis.document.visibilityState = 'visible'; is(kampoval(null, lathato), true); }
  finally { delete globalThis.document; }
});
Deno.test('naplo: kampó nélkül nem csinál semmit és nem gyűjt', () => {
  kampoval(null, () => { naplo('kimenet', { a: 1 }); naplo('unneples', { b: 2 }); });
  const k = {}; const api = telepit(k);
  eq(kampoval(k, () => api.naplo()), []);
});
Deno.test('naplo: kampóval gyűjt, a kampó API-ja másolatot ad', () => {
  const k = { most: () => 42 }; const api = telepit(k);
  kampoval(k, () => { naplo('kimenet', { gyanu: 3 }); naplo('mondat', { kulcs: 'x' }); });
  const n = api.naplo();
  eq(n.map(e => [e.tipus, e.adat]), [['kimenet', { gyanu: 3 }], ['mondat', { kulcs: 'x' }]]);
  is(n[0].t, 42);
  n.push({ tipus: 'hamis' }); n[0].adat.gyanu = 99;
  eq(api.naplo().length, 2); is(api.naplo()[0].adat.gyanu, 3);
});
Deno.test('naplo: a beírt adat másolódik (a későbbi módosítás nem látszik), a napló kampónként külön', () => {
  const k1 = {}, k2 = {}; const a1 = telepit(k1), a2 = telepit(k2);
  const adat = { x: 1 };
  kampoval(k1, () => naplo('t', adat)); adat.x = 2;
  is(a1.naplo()[0].adat.x, 1); eq(a2.naplo(), []);
});
Deno.test('kampó API: adat() és a meglévő kulcsok', () => {
  const k = {};
  eq(Object.keys(telepit(k)).sort(), ['adat', 'allapot', 'hianyzoMondatok', 'lathato', 'leiro', 'makettInfo', 'megoldas', 'most', 'naplo', 'pontok']);
  is(telepit({}).adat(), null);
  eq(telepit({}, { adat: () => ({ k: 1 }) }).adat(), { k: 1 });
});
Deno.test('kampó API: most() és lathato() a kampóra továbbít', () => {
  const k = { most: () => 7, lathato: () => false };
  const api = telepit(k);
  is(kampoval(k, api.most), 7); is(kampoval(k, api.lathato), false);
});
Deno.test('telepitTesztKampo: kampó nélkül nem hív semmit', () => {
  const r = kampoval(null, () => telepitTesztKampo({ allas: () => { throw new Error('nem kellene'); } }));
  eq(r, { nyitott: null });
});
