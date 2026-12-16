// E3 – modell.js (tesztesetek MOD-01…MOD-20; spec „Játékszámok”, Kész 11; terv 4.2; D10).
// Elvárt eltolások kézzel számolva a tesztesetekből. Jel: 'T' tiszta, 'N' nehéz.
import { deepStrictEqual as eq, strictEqual as is } from 'node:assert/strict';

async function modell() {
  let m;
  try { m = await import('../../src/modell.js'); } catch (e) { throw new Error(`HIÁNYZIK: src/modell.js nem tölthető be – ${e.message}`); }
  for (const n of ['ertekel', 'ujModell']) if (typeof m[n] !== 'function') throw new Error(`HIÁNYZIK: src/modell.js nem exportálja: ${n}`);
  return m;
}
/** A sorozatot végigjátssza; visszaadja a lépésenkénti eltolásokat és az utolsó állapotot. */
async function fut(sor, kezdo = { e: 0, ablak: '' }) {
  const { ertekel } = await modell();
  let a = kezdo; const es = [];
  for (const j of sor) { a = ertekel(a, j); es.push(a.e); }
  return { es, a };
}

Deno.test('MOD-00 – ujModell: e = 0, üres ablak', async () => {
  eq((await modell()).ujModell(), { e: 0, ablak: '' });
});

Deno.test('MOD-01 – 4 kimenet: nincs értékelés', async () => {
  const { es, a } = await fut('TTTT');
  eq(es, [0, 0, 0, 0]); eq(a, { e: 0, ablak: 'TTTT' });
});

Deno.test('MOD-02 – spec: 5 tiszta → +1 (az 5. után), az ablak üres', async () => {
  const { es, a } = await fut('TTTTT');
  eq(es, [0, 0, 0, 0, 1]); eq(a, { e: 1, ablak: '' });
});

Deno.test('MOD-03 – spec: 4 tiszta + 1 nehéz (0,8) → marad', async () => {
  const { es, a } = await fut('TTTTN');
  is(es[4], 0); eq(a, { e: 0, ablak: 'TTTTN' });
});

Deno.test('MOD-04 – spec: 7 tiszta + 1 nehéz (0,875 határ) → +1 a 8. után', async () => {
  const { es, a } = await fut('NTTTTTTT');
  eq(es, [0, 0, 0, 0, 0, 0, 0, 1]); eq(a, { e: 1, ablak: '' });
});

Deno.test('MOD-05 – spec: 6 tiszta + 2 nehéz (0,75) → marad', async () => {
  const { es, a } = await fut('NNTTTTTT');
  eq(es, [0, 0, 0, 0, 0, 0, 0, 0]); eq(a.e, 0); is(a.ablak, 'NNTTTTTT');
});

Deno.test('MOD-06 – spec: 2 tiszta + 3 nehéz (0,4) → −1', async () => {
  const { es, a } = await fut('TTNNN');
  eq(es, [0, 0, 0, 0, -1]); eq(a, { e: -1, ablak: '' });
});

Deno.test('MOD-07 – spec: 3 tiszta + 3 nehéz (0,5 határ) → −1 a 6. után', async () => {
  const { es, a } = await fut('TTTNNN');
  eq(es, [0, 0, 0, 0, 0, -1]); eq(a, { e: -1, ablak: '' });
});

Deno.test('MOD-08 – 0,5 határ 8-as ablakban: −1 a 8. után', async () => {
  const { es, a } = await fut('TTTNNTNN');
  eq(es, [0, 0, 0, 0, 0, 0, 0, -1]); eq(a, { e: -1, ablak: '' });
});

Deno.test('MOD-09 – csúszó ablak: a 9. után az első N kiesik, 7/8 → +1', async () => {
  const { es, a } = await fut('NNTTTTTTT');
  eq(es.slice(0, 8), [0, 0, 0, 0, 0, 0, 0, 0]); is(es[8], 1); eq(a, { e: 1, ablak: '' });
});

Deno.test('MOD-10 – változás után 4 kimenet → nincs újabb változás', async () => {
  const { es, a } = await fut('TTTTTNNNN');
  eq(es.slice(4), [1, 1, 1, 1, 1]); eq(a, { e: 1, ablak: 'NNNN' });
});

Deno.test('MOD-11 – … és az 5. kimenet (0/5 = 0) → egyet le: 0, ablak üres', async () => {
  const { es, a } = await fut('TTTTTNNNNN');
  is(es[9], 0); eq(a, { e: 0, ablak: '' });
});

Deno.test('MOD-12 – felső korlát: +1-ről T×5 → +1, az ablak nem ürül (D10), tovább csúszik', async () => {
  const { es, a } = await fut('TTTTT', { e: 1, ablak: '' });
  eq(es, [1, 1, 1, 1, 1]); eq(a, { e: 1, ablak: 'TTTTT' });
  const { es: es2, a: a2 } = await fut('NNN', a);
  eq(es2, [1, 1, 1]); eq(a2, { e: 1, ablak: 'TTTTTNNN' }); // 5/8 = 0,625 → marad
  const { a: a3 } = await fut('N', a2);                      // TTTTNNNN = 4/8 = 0,5 → −1 cél → 0
  eq(a3, { e: 0, ablak: '' });
});

Deno.test('MOD-13 – alsó korlát: −1-ről N×5 → −1, az ablak nem ürül', async () => {
  const { es, a } = await fut('NNNNN', { e: -1, ablak: '' });
  eq(es, [-1, -1, -1, -1, -1]); eq(a, { e: -1, ablak: 'NNNNN' });
});

Deno.test('MOD-13 – alsó korlát utáni felfelé: −1-ről a magas arány +1 célt ad → e = 0, nem ugrik 2-t', async () => {
  // a cél a jelenlegi e-hez képest ±1: −1-ről legfeljebb 0
  const { a } = await fut('TTTTT', { e: -1, ablak: '' });
  eq(a, { e: 0, ablak: '' });
});

Deno.test('MOD-14/15/16/17 – a modellbe nem kerülő jelek (félbe, nagyon nehéz pont, zöld hullám, automata) a hívó dolga; más jel → az állapot változatlan', async () => {
  const { ertekel } = await modell();
  const all = { e: 1, ablak: 'TTN' };
  for (const j of ['F', 'f', '', 'X', 'tiszta', 'nehez', 'felbe', undefined, null, 0, 1, true, {}, ['T']])
    eq(ertekel(all, j), { e: 1, ablak: 'TTN' }, `jel: ${String(j)}`);
  // a félbék kimaradása (MOD-14): a hívó csak a T/N jeleket adja át → T T F F F T T T → ablak TTTTT → +1
  const { a } = await fut('TTTTT'); is(a.e, 1);
});

Deno.test('MOD-15 – az 5 ki nem adott jel után 4 T csak 4 elem: 0', async () => {
  const { a } = await fut('TTTT');
  is(a.e, 0);
});

Deno.test('MOD-18 – típusonként független (két külön állapot)', async () => {
  const { ertekel, ujModell } = await modell();
  let robot = ujModell(), kulcs = ujModell();
  for (const j of 'TTTTT') robot = ertekel(robot, j);
  for (const j of 'NN') kulcs = ertekel(kulcs, j);
  is(robot.e, 1); is(kulcs.e, 0); is(kulcs.ablak, 'NN');
});

Deno.test('MOD-19 – determinizmus: 1000 véletlen (rögzített magú) T/N sorozat, kétszer és szerializálással ugyanaz', async () => {
  const { ertekel, ujModell } = await modell();
  let mag = 12345;
  const rnd = () => (mag = (mag * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  for (let i = 0; i < 1000; i++) {
    const hossz = 1 + Math.floor(rnd() * 60), p = rnd();
    const sor = Array.from({ length: hossz }, () => (rnd() < p ? 'T' : 'N'));
    let a = ujModell(), b = ujModell(), c = ujModell();
    for (const j of sor) {
      a = ertekel(a, j); b = ertekel(b, j);
      c = ertekel(JSON.parse(JSON.stringify(c)), j);
      eq(b, a); eq(c, a);
      if (a.e < -1 || a.e > 1 || a.ablak.length > 8 || /[^TN]/.test(a.ablak)) throw new Error(`sérült állapot: ${JSON.stringify(a)}`);
    }
  }
});

Deno.test('MOD – tiszta függvény: a bemenetet nem módosítja, új objektumot ad', async () => {
  const { ertekel } = await modell();
  const be = Object.freeze({ e: 0, ablak: 'TTTT' });
  const ki = ertekel(be, 'T');
  eq(be, { e: 0, ablak: 'TTTT' });
  eq(ki, { e: 1, ablak: '' });
});

Deno.test('MOD – az ablak soha nem hosszabb 8-nál (hosszú T sorozat 0 eltolásról ugrik, majd csúszik)', async () => {
  const { a } = await fut('T'.repeat(30), { e: 1, ablak: '' });
  eq(a, { e: 1, ablak: 'TTTTTTTT' });
});
