// E2 – `src/adat.js`: az adatkulcs elemzője, vágása, törlése (interfeszek.md E2, terv 3.2, 3.3, 5.1, D30; SER-01…04, 06, 07, 09, 10).
// Az elvárások a követelményből és kézzel számolt értékekből jönnek; az ellenőrző (`ervenyes`) független a kódtól.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { ADAT_EP, ADAT_ALAP, MOST, MA } from './_tarolo.js';

const modul = async () => { try { return await import('../../src/adat.js'); } catch (e) { throw new Error(`HIÁNYZÓ MODUL: src/adat.js (${e.message.split('\n')[0]})`); } };
const fv = async nev => { const m = await modul(); if (typeof m[nev] !== 'function') throw new Error(`HIÁNYZÓ EXPORT: src/adat.js ${nev}`); return m[nev]; };
const betoltAdat = async (nyers, most = MOST) => (await fv('betoltAdat'))(nyers, { most });
const klon = x => JSON.parse(JSON.stringify(x));
const mod = fvv => { const o = JSON.parse(ADAT_EP()); fvv(o); return JSON.stringify(o); };
const eltol = (nap, n) => { const [y, m, d] = nap.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const TIPUSOK = ['kulcsminta', 'szampar', 'aramkor', 'robot', 'allkep', 'fajlkereso', 'kodfejto', 'zoldhullam'];
const nullasSor = () => [0, 1, 2, 3].map(() => [0, 0, 0, 0, 0, 0, 0]);
const egesz = (x, a, b) => Number.isSafeInteger(x) && x >= a && x <= b;
const javitva = (r, mezo) => ok(r.javitottMezok.some(m => m === mezo || m.startsWith(mezo + '.')), `javitottMezok nem tartalmazza: ${mezo} (${JSON.stringify(r.javitottMezok)})`);

/** A közös elvárás (tesztesetek SER fejléce): mindig érvényes, ép adatként visszatöltődő állapot. Független a kódtól. */
function ervenyes(a, szerializalAdat, betoltAdatFv, ujAdat, most = MOST) {
  const ma = MA, ablak0 = eltol(ma, -29);
  is(a.v, 1);
  is(typeof a.atallva, 'boolean');
  ok(a.stat && typeof a.stat === 'object' && !Array.isArray(a.stat));
  for (const [t, sor] of Object.entries(a.stat)) {
    ok(TIPUSOK.includes(t), `ismeretlen típus ${t}`);
    ok(Array.isArray(sor) && sor.length === 4, `stat ${t} 4 sor`);
    for (const r of sor) ok(Array.isArray(r) && r.length === 7 && r.every(x => egesz(x, 0, 1e9)), `stat ${t} sor ${JSON.stringify(r)}`);
  }
  for (const [t, m] of Object.entries(a.modell)) {
    ok(TIPUSOK.includes(t)); ok([-1, 0, 1].includes(m.e), `modell e ${m.e}`); ok(/^[TN]{0,8}$/.test(m.ablak), `ablak ${m.ablak}`);
  }
  const napok = Object.keys(a.napi);
  ok(napok.length <= 30);
  for (const k of napok) {
    ok(/^\d{4}-\d{2}-\d{2}$/.test(k) && k >= ablak0 && k <= ma, `napi kulcs ${k}`);
    const [kuld, ido, zarva] = a.napi[k];
    ok(Array.isArray(a.napi[k]) && a.napi[k].length === 3 && egesz(kuld, 0, 1000) && egesz(ido, 0, 86400) && egesz(zarva, 0, 1000), `napi ${k} ${JSON.stringify(a.napi[k])}`);
  }
  const kor = a.korlat;
  ok(['ki', 'db', 'perc'].includes(kor.mod));
  if (kor.mod === 'db') ok(egesz(kor.ertek, 1, 10), `korlat db ${kor.ertek}`);
  if (kor.mod === 'perc') ok(egesz(kor.ertek, 10, 120) && kor.ertek % 5 === 0, `korlat perc ${kor.ertek}`);
  ok(kor.nap === null || (/^\d{4}-\d{2}-\d{2}$/.test(kor.nap) && kor.nap <= ma), `korlat.nap ${kor.nap}`);
  ok(a.felold.nap === null || (/^\d{4}-\d{2}-\d{2}$/.test(a.felold.nap) && a.felold.nap <= ma), 'felold.nap');
  ok(egesz(a.felold.db, 0, 1e6) && egesz(a.felold.perc, 0, 1e6), 'felold számlálók');
  ok(a.zar.nap === null || (/^\d{4}-\d{2}-\d{2}$/.test(a.zar.nap) && a.zar.nap <= ma), 'zar.nap');
  is(typeof a.zar.utolso, 'boolean');
  ok(egesz(a.sziv, 0, most + 6000), `sziv ${a.sziv}`);
  // a következő mentés érvényes, és ép adatként töltődik vissza (nincs javítási hurok)
  const r = betoltAdatFv(szerializalAdat(a), { most });
  is(r.forras, 'ep', `visszatöltés: ${r.forras} ${JSON.stringify(r.javitottMezok)}`); eq(r.adat, a);
}
const kell = async () => [await fv('szerializalAdat'), await fv('betoltAdat'), await fv('ujAdat')];

Deno.test('ADAT-alap – ujAdat() a terv 3.2 szerinti alapérték, rögzített kulcssorrenddel; a szerializált szöveg bájtra a várt', async () => {
  const ujAdat = await fv('ujAdat'), szerializalAdat = await fv('szerializalAdat');
  const a = ujAdat();
  eq(a, ADAT_ALAP());
  eq(Object.keys(a), ['v', 'atallva', 'stat', 'modell', 'napi', 'korlat', 'felold', 'zar', 'sziv']);
  is(szerializalAdat(a), '{"v":1,"atallva":false,"stat":{},"modell":{},"napi":{},"korlat":{"mod":"ki","ertek":0,"nap":null},"felold":{"nap":null,"db":0,"perc":0},"zar":{"nap":null,"utolso":false,"korlat":null},"sziv":0}');
  ok(ujAdat() !== ujAdat(), 'minden hívás friss objektum');
  is((await modul()).ADAT_VERZIO, 1);
});

Deno.test('ADAT-ép – ép oda-vissza: szerializalAdat(betoltAdat(x).adat) bájtra x; forras ep, nincs javítás', async () => {
  const szerializalAdat = await fv('szerializalAdat');
  const x = ADAT_EP();
  const r = await betoltAdat(x);
  is(r.forras, 'ep'); eq(r.javitottMezok, []);
  is(szerializalAdat(r.adat), x);
  // minden típus, minden határérték ép
  const nagy = mod(o => {
    for (const t of TIPUSOK) o.stat[t] = [[1e9, 0, 1, 2, 3, 4, 5], [0, 0, 0, 0, 0, 0, 0], [7, 7, 7, 7, 7, 7, 7], [1e9, 1e9, 1e9, 1e9, 1e9, 1e9, 1e9]];
    for (const t of TIPUSOK) o.modell[t] = { e: [-1, 0, 1][TIPUSOK.indexOf(t) % 3], ablak: 'TNTNTNTN' };
    o.napi = { [eltol(MA, -29)]: [1000, 86400, 1000], [MA]: [0, 0, 0] };
    o.korlat = { mod: 'perc', ertek: 120, nap: MA }; o.felold = { nap: MA, db: 3, perc: 45 }; o.zar = { nap: MA, utolso: true, korlat: null };
  });
  const r2 = await betoltAdat(nagy); is(r2.forras, 'ep', JSON.stringify(r2.javitottMezok)); is(szerializalAdat(r2.adat), nagy);
});

Deno.test('ADAT-besorolás – nincs → ujAdat; nem JSON / üres / nem objektum / > 256 KB / hiányzó, tört, szöveg, negatív v → uj és ujAdat()', async () => {
  const r0 = await betoltAdat(null); is(r0.forras, 'nincs'); eq(r0.adat, ADAT_ALAP());
  const jo = JSON.parse(ADAT_EP());
  const nagy = JSON.stringify({ ...jo, szemet: 'x'.repeat(300_000) });
  const v = x => mod(o => { if (x === undefined) delete o.v; else o.v = x; });
  for (const nyers of ['{{{', '', 'null', '[]', '42', '"szöveg"', 'true', nagy, v(undefined), v(-1), v(-5), v(0.5), v(1.5), v('1'), v(null), v(true), v([]), v({}),
    ADAT_EP().replace('"v":1,', '"v":1e999,')]) {
    const r = await betoltAdat(nyers);
    is(r.forras, 'uj', String(nyers).slice(0, 40)); eq(r.adat, ADAT_ALAP());
  }
});

Deno.test('ADAT-v – v egész > 1 → csakOlvas (az ismert mezők legjobb igyekezettel); a szerializálás a hívó dolga, de az állapot érvényes marad', async () => {
  const ujAdat = await fv('ujAdat');
  for (const v of [2, 3, 100, 101, 1e9]) {
    const r = await betoltAdat(mod(o => { o.v = v; }));
    is(r.forras, 'csakOlvas', `v=${v}`);
    eq(r.adat.korlat, { mod: 'db', ertek: 3, nap: '2026-12-12' }, `v=${v}: az ismert mezők megmaradnak`);
    is(r.adat.sziv, MOST - 1000); eq(r.adat.napi[MA], [2, 600, 0]);
  }
  // az ismeretlen szerkezet sem dob kivételt
  is((await betoltAdat('{"v":2,"stat":7,"napi":"x","korlat":[]}')).forras, 'csakOlvas');
  ok(ujAdat);
});

Deno.test('SER-01 (adat) – eltolás tartományon kívül: az érintett típus 0 és üres ablak, a többi típus megmarad', async () => {
  for (const rossz of [5, 2, -2, 0.5, '1', null, true]) {
    const x = mod(o => { o.modell = { kulcsminta: { e: rossz, ablak: 'TTTTT' }, robot: { e: -1, ablak: 'NNNNN' }, szampar: { e: 1, ablak: 'TNTNT' } }; });
    const r = await betoltAdat(x);
    is(r.forras, 'javitott', JSON.stringify(rossz)); javitva(r, 'modell');
    eq(r.adat.modell.kulcsminta, { e: 0, ablak: '' }, JSON.stringify(rossz));
    eq(r.adat.modell.robot, { e: -1, ablak: 'NNNNN' }); eq(r.adat.modell.szampar, { e: 1, ablak: 'TNTNT' });
  }
  // a modell hiányzó e-vel is
  const r = await betoltAdat(mod(o => { o.modell = { kulcsminta: { ablak: 'TT' } }; }));
  eq(r.adat.modell.kulcsminta, { e: 0, ablak: '' });
  // ép határok: −1, 0, 1
  for (const e of [-1, 0, 1]) is((await betoltAdat(mod(o => { o.modell = { robot: { e, ablak: 'TN' } }; }))).forras, 'ep');
});

Deno.test('SER-06 (adat) – modell-ablak: 50 jel / nem [TN] → hibás → üres; 8 jel ép', async () => {
  for (const ablak of ['T'.repeat(50), 'TNTNTNTNT', 'tnt', 'TXN', 'T N', '1', 7, null, ['T'], {}]) {
    const r = await betoltAdat(mod(o => { o.modell = { kulcsminta: { e: 1, ablak }, robot: { e: 0, ablak: 'TN' } }; }));
    is(r.forras, 'javitott', JSON.stringify(ablak)); is(r.adat.modell.kulcsminta.ablak, '', JSON.stringify(ablak));
    is(r.adat.modell.robot.ablak, 'TN');
  }
  is((await betoltAdat(mod(o => { o.modell = { kulcsminta: { e: 1, ablak: 'TNTNTNTN' } }; }))).forras, 'ep');
  is((await betoltAdat(mod(o => { o.modell = { kulcsminta: { e: 1, ablak: '' } }; }))).forras, 'ep');
});

Deno.test('SER-02 (adat) – korlát: tartományon kívül → ki; ép határok megmaradnak (db 1 és 10, perc 10, 115 és 120)', async () => {
  const rossz = [{ mod: 'db', ertek: 0 }, { mod: 'db', ertek: 11 }, { mod: 'db', ertek: 999 }, { mod: 'db', ertek: -1 }, { mod: 'db', ertek: 2.5 }, { mod: 'db', ertek: '3' },
    { mod: 'perc', ertek: 0 }, { mod: 'perc', ertek: 5 }, { mod: 'perc', ertek: 7 }, { mod: 'perc', ertek: 125 }, { mod: 'perc', ertek: 999 }, { mod: 'perc', ertek: 12 },
    { mod: 'perc', ertek: '60' }, { mod: 'perc', ertek: null }, { mod: 'ujra', ertek: 3 }, { mod: 5, ertek: 3 }, { mod: 'db' }, {}, 'db', 7, null, []];
  for (const k of rossz) {
    const r = await betoltAdat(mod(o => { o.korlat = k !== null && typeof k === 'object' && !Array.isArray(k) ? { ...k, nap: MA } : k; }));
    is(r.forras, 'javitott', JSON.stringify(k)); javitva(r, 'korlat');
    is(r.adat.korlat.mod, 'ki', JSON.stringify(k)); is(r.adat.korlat.ertek, 0, JSON.stringify(k));
  }
  for (const [mod_, ertek] of [['db', 1], ['db', 10], ['db', 3], ['perc', 10], ['perc', 115], ['perc', 120], ['perc', 15], ['perc', 60], ['ki', 0]]) {
    const r = await betoltAdat(mod(o => { o.korlat = { mod: mod_, ertek, nap: MA }; }));
    is(r.forras, 'ep', `${mod_} ${ertek}`); eq(r.adat.korlat, { mod: mod_, ertek, nap: MA });
  }
});

Deno.test('SER-03 (adat) – napi számlálók: negatív, túl nagy → 0 (D30); határok ép; feloldás −5 és 1e9 → 0', async () => {
  const sor = (kuld, ido, zarva) => mod(o => { o.napi = { [MA]: [kuld, ido, zarva] }; });
  for (const [bem, el] of [
    [[-1, 600, 0], [0, 600, 0]], [[1001, 600, 0], [0, 600, 0]], [[1e12, 600, 0], [0, 600, 0]],
    [[2, -100, 0], [2, 0, 0]], [[2, 86401, 0], [2, 0, 0]], [[2, 1e12, 0], [2, 0, 0]],
    [[2, 600, -1], [2, 600, 0]], [[2, 600, 1001], [2, 600, 0]],
    [[2, 600, 0.5], [2, 600, 0]], [[2.5, 600, 0], [0, 600, 0]], [['2', 600, 0], [0, 600, 0]], [[null, 600, 0], [0, 600, 0]],
  ]) {
    const r = await betoltAdat(sor(...bem));
    is(r.forras, 'javitott', JSON.stringify(bem)); javitva(r, 'napi');
    eq(r.adat.napi[MA], el, JSON.stringify(bem));
  }
  for (const ok_ of [[1000, 86400, 1000], [0, 0, 0], [1, 1000, 1], [1000, 1000, 0]]) {
    const r = await betoltAdat(sor(...ok_)); is(r.forras, 'ep', JSON.stringify(ok_)); eq(r.adat.napi[MA], ok_);
  }
  for (const f of [{ nap: MA, db: -5, perc: 0 }, { nap: MA, db: 1e9, perc: 0 }, { nap: MA, db: 1, perc: -5 }, { nap: MA, db: 0, perc: 1e9 }, { nap: MA, db: 1.5, perc: 0 }, { nap: MA, db: '1', perc: 0 }]) {
    const r = await betoltAdat(mod(o => { o.felold = f; }));
    is(r.forras, 'javitott', JSON.stringify(f)); javitva(r, 'felold');
    ok(r.adat.felold.db <= 1 && r.adat.felold.perc <= 15, `nincs végtelen feloldás: ${JSON.stringify(r.adat.felold)}`);
    ok(egesz(r.adat.felold.db, 0, 1e6) && egesz(r.adat.felold.perc, 0, 1e6));
    if (f.db === -5 || f.db === 1e9) is(r.adat.felold.db, 0, 'a hibás db 0');
    if (f.perc === -5 || f.perc === 1e9) is(r.adat.felold.perc, 0, 'a hibás perc 0');
  }
  for (const f of [{ nap: MA, db: 1, perc: 0 }, { nap: MA, db: 0, perc: 15 }, { nap: MA, db: 1, perc: 30 }, { nap: null, db: 0, perc: 0 }]) {
    const r = await betoltAdat(mod(o => { o.felold = f; })); is(r.forras, 'ep', JSON.stringify(f)); eq(r.adat.felold, f);
  }
});

Deno.test('SER-04 (adat) – rossz típus: az adott mező alapérték, a többi megmarad', async () => {
  for (const [mezo, ros, kell_] of [
    ['stat', [], {}], ['stat', 'x', {}], ['stat', 7, {}], ['stat', null, {}],
    ['modell', 'szöveg', {}], ['modell', [1], {}], ['modell', 5, {}],
    ['napi', 5, {}], ['napi', 'x', {}], ['napi', [[1, 2, 3]], {}],
    ['korlat', 'db', { mod: 'ki', ertek: 0, nap: null }], ['korlat', [], { mod: 'ki', ertek: 0, nap: null }],
    ['felold', 7, { nap: null, db: 0, perc: 0 }], ['felold', [], { nap: null, db: 0, perc: 0 }],
    ['zar', 7, { nap: null, utolso: false, korlat: null }], ['zar', 'x', { nap: null, utolso: false, korlat: null }],
  ]) {
    const r = await betoltAdat(mod(o => { o[mezo] = ros; }));
    is(r.forras, 'javitott', `${mezo}=${JSON.stringify(ros)}`); javitva(r, mezo);
    eq(r.adat[mezo], kell_, `${mezo}=${JSON.stringify(ros)}`);
    for (const m of ['stat', 'modell', 'napi', 'korlat', 'felold', 'zar']) if (m !== mezo) eq(r.adat[m], JSON.parse(ADAT_EP())[m], `${m} megmarad`);
    is(r.adat.sziv, MOST - 1000);
  }
  // atallva és sziv rossz típusa
  for (const x of ['igen', 1, 0, null, [], {}]) { const r = await betoltAdat(mod(o => { o.atallva = x; })); is(r.adat.atallva, false, JSON.stringify(x)); is(r.forras, 'javitott'); }
  for (const x of ['x', null, -5, 1.5, [], {}, true]) { const r = await betoltAdat(mod(o => { o.sziv = x; })); is(r.forras, 'javitott', JSON.stringify(x)); ok(egesz(r.adat.sziv, 0, MOST + 6000)); }
  // egy napi elem rossz típusa: a nap nincs, vagy [0,0,0]
  const r = await betoltAdat(mod(o => { o.napi = { [MA]: 'x', '2026-12-13': [1, 2, 3] }; }));
  eq(r.adat.napi[MA] ?? [0, 0, 0], [0, 0, 0]); eq(r.adat.napi['2026-12-13'], [1, 2, 3]);
  const r2 = await betoltAdat(mod(o => { o.napi = { [MA]: [1, 2] }; }));
  ok(r2.adat.napi[MA] === undefined || (r2.adat.napi[MA].length === 3 && r2.adat.napi[MA].every(x => egesz(x, 0, 86400))));
});

Deno.test('SER-04 (adat) – stat: a típus sora 4 × 7 egész 0…10⁹, különben a típus sora nullázva; ismeretlen típus kimarad; a többi típus megmarad', async () => {
  const jo = [[1, 2, 3, 4, 5, 6, 7], [0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]];
  const rossz = [
    [[1, 2, 3, 4, 5, 6, 7]], jo.slice(0, 3), [...jo, [0, 0, 0, 0, 0, 0, 0]], jo.map(s => s.slice(0, 6)), jo.map(s => [...s, 0]),
    jo.map((s, i) => (i === 2 ? s.map(() => -1) : s)), jo.map((s, i) => (i === 1 ? [1, 1, 1, 1, 1, 1, 1e9 + 1] : s)), jo.map((s, i) => (i === 3 ? [0, 0, 0.5, 0, 0, 0, 0] : s)),
    jo.map((s, i) => (i === 0 ? ['1', 2, 3, 4, 5, 6, 7] : s)), jo.map((s, i) => (i === 0 ? [null, 2, 3, 4, 5, 6, 7] : s)), 'x', 5, null, {}, jo.map(() => 'sor'),
  ];
  for (const sor of rossz) {
    const r = await betoltAdat(mod(o => { o.stat = { kulcsminta: sor, robot: jo.map(s => s.slice()) }; }));
    is(r.forras, 'javitott', JSON.stringify(sor)); javitva(r, 'stat');
    eq(r.adat.stat.kulcsminta, nullasSor(), JSON.stringify(sor)); eq(r.adat.stat.robot, jo);
  }
  const r = await betoltAdat(mod(o => { o.stat = { ufo: jo, kulcsminta: jo, '<script>': jo, constructor: jo }; }));
  eq(Object.keys(r.adat.stat), ['kulcsminta']); is(r.forras, 'javitott');
  is((await betoltAdat(mod(o => { o.stat = { kulcsminta: jo.map(s => s.map(() => 1e9)) }; }))).forras, 'ep');
  // ismeretlen felső mező és típus a modellben/napiban is kimarad
  const r2 = await betoltAdat(mod(o => { o.szint = 6; o.modell = { ufo: { e: 1, ablak: 'T' }, robot: { e: 1, ablak: 'T' } }; }));
  eq(Object.keys(r2.adat.modell), ['robot']); ok(!('szint' in r2.adat));
});

Deno.test('SER-06 (adat) – 1 000 napos napi összesítő → 30 nap (a legutóbbiak: [ma − 29, ma])', async () => {
  const napi = {};
  for (let i = 999; i >= 0; i--) napi[eltol(MA, -i)] = [1, 60, 0];
  const r = await betoltAdat(mod(o => { o.napi = napi; }));
  const var_ = []; for (let i = 29; i >= 0; i--) var_.push(eltol(MA, -i));
  eq(Object.keys(r.adat.napi).sort(), var_);
  is(r.forras, 'javitott');
  // a szerializált méret nem nő
  const szerializalAdat = await fv('szerializalAdat'); ok(szerializalAdat(r.adat).length < 64 * 1024);
});

Deno.test('SER-07 (adat) – jövőbeli napi kulcs eldobva, ma új nap (0 küldetés, 0 perc); a [ma − 29, ma] határai', async () => {
  const r = await betoltAdat(mod(o => { o.napi = { '2026-12-20': [3, 3000, 0] }; o.korlat = { mod: 'db', ertek: 3, nap: '2026-12-12' }; }));
  ok(!('2026-12-20' in r.adat.napi)); eq(r.adat.napi[MA] ?? [0, 0, 0], [0, 0, 0]);
  eq(r.adat.korlat, { mod: 'db', ertek: 3, nap: '2026-12-12' }); is(r.forras, 'javitott');
  const h = await betoltAdat(mod(o => { o.napi = { [eltol(MA, -29)]: [1, 1, 1], [eltol(MA, -30)]: [2, 2, 2], [eltol(MA, 1)]: [3, 3, 3], [MA]: [4, 4, 4] }; }));
  eq(Object.keys(h.adat.napi).sort(), [eltol(MA, -29), MA]); eq(h.adat.napi[eltol(MA, -29)], [1, 1, 1]);
  // érvénytelen napi kulcs
  const k = await betoltAdat(mod(o => { o.napi = { '2026-13-45': [1, 1, 1], x: [1, 1, 1], '2026-12-1': [1, 1, 1], '2026-02-29': [1, 1, 1], [MA]: [5, 5, 5] }; }));
  eq(Object.keys(k.adat.napi), [MA]);
  // a „ma” a most paraméterből jön: egy nappal későbbi most → a tegnapi bejegyzés még ablakban
  const k2 = await betoltAdat(ADAT_EP(), new Date(2026, 11, 15, 8).getTime());
  ok(MA in k2.adat.napi && !(eltol(MA, -30) in k2.adat.napi));
  // szökőnap és hónaphatár az ablakban
  const k3 = await betoltAdat(mod(o => { o.napi = { '2028-02-29': [1, 1, 1], '2028-03-01': [2, 2, 2] }; o.sziv = 0; o.korlat = { mod: 'ki', ertek: 0, nap: null }; }), new Date(2028, 2, 5, 9).getTime());
  eq(Object.keys(k3.adat.napi).sort(), ['2028-02-29', '2028-03-01']);
});

Deno.test('SER-07 (adat) – jövőbeli felold.nap, zar.nap → törölve (alapérték); a mai és a múltbeli megmarad; sziv > most + 6000 → most', async () => {
  const f = await betoltAdat(mod(o => { o.felold = { nap: '2026-12-20', db: 1, perc: 15 }; o.zar = { nap: '2026-12-15', utolso: true, korlat: null }; }));
  eq(f.adat.felold, { nap: null, db: 0, perc: 0 }); eq(f.adat.zar, { nap: null, utolso: false, korlat: null }); is(f.forras, 'javitott');
  const m = await betoltAdat(mod(o => { o.felold = { nap: MA, db: 1, perc: 15 }; o.zar = { nap: '2026-12-13', utolso: true, korlat: null }; }));
  eq(m.adat.felold, { nap: MA, db: 1, perc: 15 }); eq(m.adat.zar, { nap: '2026-12-13', utolso: true, korlat: null }); is(m.forras, 'ep');
  for (const [sz, el] of [[MOST + 6001, MOST], [MOST + 1e9, MOST], [MOST + 6000, MOST + 6000], [MOST, MOST], [0, 0], [MOST - 1e9, MOST - 1e9]]) {
    const r = await betoltAdat(mod(o => { o.sziv = sz; }));
    is(r.adat.sziv, el, `sziv ${sz - MOST}`); is(r.forras, sz > MOST + 6000 ? 'javitott' : 'ep');
  }
});

Deno.test('SER-09 (adat) – prototípus-szennyezés a stat / modell / napi objektumokban és a felső szinten', async () => {
  const jo = ADAT_EP();
  const darabok = [
    jo.replace('"stat":{', '"stat":{"__proto__":{"x":1},'), jo.replace('"modell":{', '"modell":{"__proto__":{"x":1},'),
    jo.replace('"napi":{', '"napi":{"__proto__":[1,1,1],'), jo.replace('{"v":1', '{"__proto__":{"x":1},"v":1'),
    jo.replace('"stat":{', '"stat":{"constructor":{"prototype":{"y":1}},'), jo.replace('"modell":{', '"modell":{"constructor":{"prototype":{"y":1}},'),
    jo.replace('"napi":{', '"napi":{"constructor":{"prototype":{"y":1}},'), jo.replace('"korlat":{', '"korlat":{"__proto__":{"x":1},'),
    jo.replace('"modell":{"kulcsminta":{', '"modell":{"kulcsminta":{"__proto__":{"x":1},'),
    '{"__proto__":{"x":1}}', '{"v":1,"__proto__":{"x":1}}', '{"constructor":{"prototype":{"y":1}}}',
  ];
  for (const nyers of darabok) {
    const r = await betoltAdat(nyers);
    is(({}).x, undefined, nyers.slice(0, 60)); is(({}).y, undefined);
    for (const o of [r.adat.stat, r.adat.modell, r.adat.napi, r.adat.korlat, r.adat]) {
      is(Object.getPrototypeOf(o), Object.prototype); ok(!Object.hasOwn(o, '__proto__')); ok(!Object.hasOwn(o, 'constructor'));
    }
    ok(!('x' in r.adat.stat) && !('x' in r.adat.napi));
  }
});

Deno.test('SER-10 (adat) – generált: minden adat-mező × minden érvénytelen osztály (egy hiba kulcsonként): mindig érvényes, ép adatként visszatöltődő állapot', async () => {
  const [szerializalAdat, betoltAdatFv, ujAdat] = await kell();
  const ROSSZ = [undefined, null, 'szöveg', 123, true, [], {}, -7, 1e300, 0.5, 'ismeretlen-azonosito'];
  const UTAK = ['atallva', 'stat', 'stat.kulcsminta', 'stat.kulcsminta.0', 'stat.kulcsminta.0.0', 'stat.kulcsminta.3.6', 'modell', 'modell.kulcsminta', 'modell.kulcsminta.e', 'modell.kulcsminta.ablak',
    'napi', `napi.${MA}`, `napi.${MA}.0`, `napi.${MA}.1`, `napi.${MA}.2`, 'napi.2026-12-13', 'korlat', 'korlat.mod', 'korlat.ertek', 'korlat.nap', 'felold', 'felold.nap', 'felold.db', 'felold.perc',
    'zar', 'zar.nap', 'zar.utolso', 'zar.korlat', 'sziv'];
  let db = 0;
  for (const ut of UTAK) for (const rossz of ROSSZ) {
    const x = mod(o => {
      const lep = ut.startsWith('napi.') ? ['napi', ...(ut.slice(5).match(/^(\d{4}-\d{2}-\d{2})(?:\.(.*))?$/).slice(1).filter(s => s !== undefined))] : ut.split('.');
      let c = o; for (const k of lep.slice(0, -1)) c = c[k];
      const k = lep.at(-1);
      if (rossz === undefined) { if (Array.isArray(c)) c[Number(k)] = null; else delete c[k]; } else c[k] = rossz;
    });
    const r = betoltAdatFv(x, { most: MOST });
    ok(['ep', 'javitott'].includes(r.forras), `${ut}=${JSON.stringify(rossz)} → ${r.forras}`);
    ervenyes(r.adat, szerializalAdat, betoltAdatFv, ujAdat);
    db++;
  }
  is(db, UTAK.length * ROSSZ.length);
  // a felső szintű v: bármilyen rossz érték uj vagy csakOlvas, és az eredmény mindig használható
  for (const rossz of ROSSZ) {
    const x = mod(o => { if (rossz === undefined) delete o.v; else o.v = rossz; });
    const r = betoltAdatFv(x, { most: MOST });
    ok(['uj', 'csakOlvas', 'ep'].includes(r.forras), `v=${JSON.stringify(rossz)} → ${r.forras}`);
    if (r.forras !== 'csakOlvas') ervenyes(r.adat, szerializalAdat, betoltAdatFv, ujAdat);
  }
});

Deno.test('vagNapi – csak a [ma − 29, ma] ablak marad, a többi mező érintetlen, a bemenetet nem módosítja', async () => {
  const vagNapi = await fv('vagNapi');
  const napi = {}; for (let i = 45; i >= -3; i--) napi[eltol(MA, -i)] = [1, i + 10, 0];
  const a = { ...JSON.parse(ADAT_EP()), napi }; const elotte = klon(a);
  const r = vagNapi(a, MA);
  const var_ = []; for (let i = 29; i >= 0; i--) var_.push(eltol(MA, -i));
  eq(Object.keys(r.napi).sort(), var_);
  for (const k of var_) eq(r.napi[k], napi[k]);
  for (const m of ['v', 'atallva', 'stat', 'modell', 'korlat', 'felold', 'zar', 'sziv']) eq(r[m], a[m], m);
  eq(a, elotte);
  eq(vagNapi({ ...a, napi: {} }, MA).napi, {});
});

Deno.test('Adatok törlése (torolAdatok, terv 3.3) – stat, modell, a napi a mai nap kivételével törölve; korlat, felold, zar, sziv, atallva, mai napi marad', async () => {
  const torolAdatok = await fv('torolAdatok');
  const a = JSON.parse(mod(o => {
    o.felold = { nap: MA, db: 1, perc: 15 }; o.zar = { nap: MA, utolso: true, korlat: null };
    o.stat.robot = [[1, 1, 0, 0, 0, 9, 0], [0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]];
    o.modell.robot = { e: -1, ablak: 'NNNNN' };
  }));
  const elotte = klon(a);
  const r = torolAdatok(a, MA);
  eq(r.stat, {}); eq(r.modell, {});
  eq(r.napi, { [MA]: [2, 600, 0] });
  for (const m of ['v', 'atallva', 'korlat', 'felold', 'zar', 'sziv']) eq(r[m], a[m], m);
  is(r.atallva, true);
  eq(a, elotte); // tiszta
  // nincs mai bejegyzés → üres napi
  eq(torolAdatok({ ...a, napi: { '2026-12-13': [1, 1, 1] } }, MA).napi, {});
  // kétszer ugyanaz (idempotens)
  eq(torolAdatok(r, MA), r);
  // az eredmény érvényes, ép adatként tölthető vissza
  const [szerializalAdat, betoltAdatFv, ujAdat] = await kell();
  ervenyes(r, szerializalAdat, betoltAdatFv, ujAdat);
});

// MEGÁLLÍTVA: a SER-06 (adat) meglévő állítása (1 000 érvényes nap → forras 'javitott', 224. sor) ezzel ütközik; a koordinátor dönt.
// Ha a SER-06 elvárása 'ep'-re vált: az adat.js betoltAdat-ban a 'napi.regi' jelölés kiszűrése a forras és a javitottMezok elől, és az ignore törlése.
Deno.test({ name: 'E2-JAV-4 – az ablakból kieső, egyébként érvényes napi kulcs csendben vágva: forras ep, nincs javított mező; a jövőbeli kulcs és a hibás érték továbbra is javítás', ignore: true }, async () => {
  const r = await betoltAdat(mod(o => { o.napi = { [eltol(MA, -30)]: [1, 60, 0], [eltol(MA, -400)]: [2, 120, 1], [MA]: [2, 600, 0] }; }));
  is(r.forras, 'ep', JSON.stringify(r.javitottMezok)); eq(r.javitottMezok, []); eq(Object.keys(r.adat.napi), [MA]);
  javitva(await betoltAdat(mod(o => { o.napi = { [eltol(MA, 1)]: [1, 60, 0] }; })), 'napi');
  is((await betoltAdat(mod(o => { o.napi = { [eltol(MA, 1)]: [1, 60, 0] }; }))).forras, 'javitott');
  is((await betoltAdat(mod(o => { o.napi = { [eltol(MA, -30)]: [1, 60, 0], [MA]: [2, 600, -1] }; }))).forras, 'javitott');
});
