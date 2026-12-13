// E2 – `src/lib/nap.js`: helyi naptári nap (D26), napEltol, ervenyesNap (interfeszek.md E2, terv 4.4).
// Az elvárás a `Date` helyi mezőiből (és időzónamentes Date.UTC-számításból) jön, nem a kódból: bármely időzónában ugyanaz igaz.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';

const modul = async () => { try { return await import('../../src/lib/nap.js'); } catch (e) { throw new Error(`HIÁNYZÓ MODUL: src/lib/nap.js (${e.message.split('\n')[0]})`); } };
const fv = async nev => { const m = await modul(); if (typeof m[nev] !== 'function') throw new Error(`HIÁNYZÓ EXPORT: src/lib/nap.js ${nev}`); return m[nev]; };
const p2 = n => String(n).padStart(2, '0');
const helyi = ms => { const d = new Date(ms); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
/** Időzónamentes naptári számtan (UTC-ben nincs óraátállás). */
const eltol = (nap, n) => { const [y, m, d] = nap.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };

Deno.test('nap(ms) – helyi naptári nap a Date helyi mezőiből: éjfél környéke, év- és hónaphatár', async () => {
  const nap = await fv('nap');
  for (const [d, el] of [
    [new Date(2026, 0, 1, 0, 0, 0, 0), '2026-01-01'], [new Date(2026, 11, 31, 23, 59, 59, 999), '2026-12-31'],
    [new Date(2026, 5, 15, 12, 0, 0), '2026-06-15'], [new Date(2028, 1, 29, 23, 59, 59), '2028-02-29'],
    [new Date(2026, 1, 28, 23, 59, 59, 999), '2026-02-28'], [new Date(2026, 2, 1, 0, 0, 0), '2026-03-01'],
  ]) is(nap(d.getTime()), el);
});

Deno.test('nap(ms) – óraátállítás napjai (2026-03-29 és 2026-10-25, helyi idő szerint): a nap mindig a helyi dátum, 23 és 25 órás nap is egy nap', async () => {
  const nap = await fv('nap');
  for (const [y, m, d] of [[2026, 2, 29], [2026, 9, 25]]) {
    const el = `${y}-${p2(m + 1)}-${p2(d)}`;
    for (const [h, pc, mp] of [[0, 0, 0], [0, 30, 0], [1, 59, 59], [3, 0, 0], [3, 30, 0], [4, 0, 0], [12, 0, 0], [23, 0, 0], [23, 59, 59]]) {
      const t = new Date(y, m, d, h, pc, mp).getTime();
      is(nap(t), helyi(t), `${el} ${h}:${pc}:${mp}`); // a helyi mezőkkel azonos
    }
    is(nap(new Date(y, m, d, 0, 0, 0).getTime()), el, `${el} 00:00 → a saját napja`);
    is(nap(new Date(y, m, d, 23, 59, 59).getTime()), el, `${el} 23:59:59 → a saját napja`);
    // a következő és az előző nap helyi éjfele nem esik ide (nem ms / 86 400 000)
    is(nap(new Date(y, m, d + 1, 0, 0, 0).getTime()), eltol(el, 1));
    is(nap(new Date(y, m, d - 1, 23, 59, 59).getTime()), eltol(el, -1));
  }
});

Deno.test('nap(ms) – 2 év, óránként mintavéve: mindig a helyi dátum (nem UTC, nem ms/86 400 000)', async () => {
  const nap = await fv('nap');
  let t = new Date(2026, 0, 1, 0, 0, 0).getTime();
  for (let i = 0; i < 24 * 365 * 2; i++, t += 3600_000) is(nap(t), helyi(t));
});

Deno.test('nap(ms) – a kimenet alakja: YYYY-MM-DD, két számjegyű hónap és nap', async () => {
  const nap = await fv('nap');
  ok(/^\d{4}-\d{2}-\d{2}$/.test(nap(new Date(2026, 0, 5).getTime())));
  is(nap(new Date(2026, 0, 5, 9).getTime()), '2026-01-05');
});

Deno.test('napEltol – hónap- és évhatár, szökőév, óraátállás napjai, nagy lépések', async () => {
  const napEltol = await fv('napEltol');
  for (const [n, k, el] of [
    ['2026-01-31', 1, '2026-02-01'], ['2026-03-01', -1, '2026-02-28'], ['2028-03-01', -1, '2028-02-29'], ['2028-02-28', 1, '2028-02-29'],
    ['2026-12-31', 1, '2027-01-01'], ['2027-01-01', -1, '2026-12-31'], ['2026-03-28', 1, '2026-03-29'], ['2026-03-29', 1, '2026-03-30'],
    ['2026-03-30', -1, '2026-03-29'], ['2026-10-24', 2, '2026-10-26'], ['2026-10-25', -1, '2026-10-24'], ['2026-10-26', -1, '2026-10-25'],
    ['2026-12-14', -29, '2026-11-15'], ['2026-12-14', -30, '2026-11-14'], ['2026-12-14', 365, '2027-12-14'], ['2024-02-29', 365, '2025-02-28'],
    ['2026-12-14', 0, '2026-12-14'], ['2026-01-01', -1, '2025-12-31'], ['2026-03-31', 1, '2026-04-01'], ['2026-04-30', 1, '2026-05-01'],
  ]) is(napEltol(n, k), el, `${n} ${k >= 0 ? '+' : ''}${k}`);
});

Deno.test('napEltol – 3 évnyi nap, ±0…40 lépés: egyezik az időzónamentes naptári számtannal; oda-vissza azonosság', async () => {
  const napEltol = await fv('napEltol');
  let n = '2025-12-20';
  for (let i = 0; i < 365 * 3; i++, n = eltol(n, 1)) {
    for (const k of [-40, -30, -29, -7, -1, 0, 1, 7, 29, 30, 40]) is(napEltol(n, k), eltol(n, k), `${n} ${k}`);
    is(napEltol(napEltol(n, 17), -17), n);
  }
});

Deno.test('ervenyesNap – létező naptári nap: szökőnap, hónaphosszak, szabálytalan alakok', async () => {
  const ervenyesNap = await fv('ervenyesNap');
  for (const s of ['2026-12-14', '2028-02-29', '2000-02-29', '2026-12-31', '2026-01-01', '2026-04-30', '2026-03-29', '2026-10-25']) is(ervenyesNap(s), true, s);
  for (const s of ['2026-02-29', '2100-02-29', '1900-02-29', '2026-13-45', '2026-00-10', '2026-04-31', '2026-02-30', '2026-12-32', '2026-12-00',
    '2026-1-5', '2026-12-1', '26-12-14', '2026/12/14', '20261214', '', ' 2026-12-14', '2026-12-14 ', '2026-12-14T00:00:00', '+2026-12-14', '2026-12-14\n', 'x',
    'korabban', null, undefined, 20261214, 0, true, {}, [], ['2026-12-14'], new Date(2026, 11, 14)]) is(ervenyesNap(s), false, JSON.stringify(s));
});

Deno.test('ervenyesNap – a napEltol és a nap eredménye mindig érvényes nap', async () => {
  const [ervenyesNap, napEltol, nap] = [await fv('ervenyesNap'), await fv('napEltol'), await fv('nap')];
  ok(ervenyesNap(nap(new Date(2026, 2, 29, 2, 30).getTime())));
  eq([-1, 0, 1, 30].map(k => ervenyesNap(napEltol('2026-12-14', k))), [true, true, true, true]);
});
