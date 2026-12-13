// E11 – Rang (szoveg-tervezet.js: RANG, rangNev) és Mai jelentés (src/jelentes.js, szoveg-tervezet.js: jelentesMondatok). Tesztesetek: RANG-01, 04, 05, 06; JELE-01…03, 05…08, 10, 12, 13, 17, 19, 21 (egység- és integrációs rész).
// Szerződés: interfeszek.md „E11 – Rang”, „E11 – Mai jelentés”. A `jelentes.js` még nem létezik: dinamikus import, hiánya csak az érintett teszteket bukja.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as S from '../../src/state.js';
import { betolt, szerializal } from '../../src/mentes.js';
import { JELVENY_IDK } from '../../src/data/jelvenyek.js';
import { allasM, allasN, MOST, MA, jatekH, vegigJatszik, esemenyek, fagy } from './_e6.js';
import { T } from './_ido.js';
import { korpusz } from './_tarolo.js';
import { haladas } from './_motivacio.js';
import { kommentNelkul, SRC } from './_e8.js';
import { pont, jelentesModul, szovegTerv } from './_e11.js';

const RANGOK = ['Újonc', 'Nyomkereső', 'Ügynök', 'Titkos ügynök', 'Mesterügynök', 'Főügynök'];

// ---------- Rang ----------

Deno.test('RANG-01: a RANG lista pontosan a 6 rangnév; a rang a hírnévből (szintküszöb 0/20/50/100/170/270) – minden határ', async () => {
  const { RANG, rangNev } = await szovegTerv('RANG', 'rangNev');
  eq([...RANG], RANGOK);
  const tabla = [[0, 'Újonc', 1], [19, 'Újonc', 1], [20, 'Nyomkereső', 2], [49, 'Nyomkereső', 2], [50, 'Ügynök', 3], [99, 'Ügynök', 3],
    [100, 'Titkos ügynök', 4], [169, 'Titkos ügynök', 4], [170, 'Mesterügynök', 5], [269, 'Mesterügynök', 5], [270, 'Főügynök', 6], [1e9, 'Főügynök', 6]];
  for (const [hirnev, rang, szint] of tabla) {
    is(S.szint(hirnev), szint, `szint ${hirnev}`);
    is(rangNev(S.szint(hirnev)), rang, `rang ${hirnev}`);
  }
});

Deno.test('RANG-01: rangNev(szint) 1…6; a tartományon kívüli érték a vágott értékre esik (0 → Újonc, 7 és 99 → Főügynök)', async () => {
  const { rangNev } = await szovegTerv('rangNev');
  RANGOK.forEach((n, i) => is(rangNev(i + 1), n));
  for (const x of [0, -3, -1e9]) is(rangNev(x), 'Újonc', `${x}`);
  for (const x of [7, 99, 1e9]) is(rangNev(x), 'Főügynök', `${x}`);
});

Deno.test('RANG-04: minden szintlépés – a küszöb előtti állapotból a siker a megfelelő hírnevet és szintet adja; az ünneplés rangja Nyomkereső … Főügynök', async () => {
  const { rangNev } = await szovegTerv('rangNev');
  // [ticket, kezdő hírnév, utolsó (menekülés) pont indexe, várt hírnév, várt szint]
  const lepesek = [['TT-101', 10, 2, 20, 2], ['TT-201', 35, 3, 50, 3], ['TT-301', 75, 4, 100, 4], ['TT-401', 135, 3, 170, 5], ['TT-501', 220, 5, 270, 6]];
  const eszk = ['zarfeltoro', 'bekotokabel', 'drotvago', 'jelzavaro', 'fenykepes-tabla', 'hackerlaptop', 'sztetoszkop', 'forgalomiranyito'];
  lepesek.forEach(([id, hirnev, utolso, vartHirnev, vartSzint], k) => {
    const a = allasM(id, { kesz: utolso }, { hirnev, eszkozok: eszk, latott: ['szint-1'] });
    const r = pont(a, utolso);
    is(r.allas.hirnev, vartHirnev, `${id} hírnév`);
    const sz = esemenyek(r.esemenyek, 'szintlepes')[0];
    is(sz.szint, vartSzint, `${id} szintlépés`);
    ok(r.allas.fugg.some(x => x.t === 'szint' && x.n === vartSzint), `${id}: szint elem a sorban`);
    is(rangNev(sz.szint), RANGOK[k + 1], `${id}: az ünneplés rangja`);
  });
});

Deno.test('RANG-05: a rang nem tárolt adat – a kézzel beírt `rang` / `szint` mezők nem hatnak és nem íródnak vissza; a fejléc rangja a hírnévből', async () => {
  const { rangNev } = await szovegTerv('rangNev');
  for (const [nev, fel] of [['rang szöveg', { rang: 'Főügynök' }], ['rang HTML', { rang: '<img src=x onerror=window.__pwned=1>' }], ['szint', { szint: 6 }]]) {
    const o = { ...JSON.parse(szerializal(allasN())), ...fel };
    const r = betolt(JSON.stringify(o), { ujMag: 1 });
    ok(!('rang' in r.allas) && !('szint' in r.allas), `${nev}: nincs rang / szint mező az állapotban`);
    is(rangNev(S.szint(r.allas.hirnev)), 'Újonc', nev);
    ok(!szerializal(r.allas).includes('Főügynök') && !szerializal(r.allas).includes('onerror'), `${nev}: nem íródik vissza`);
  }
});

Deno.test('RANG-06: rang áttérőnél – a hírnév számít, nem a kész lista: MIG-K1 Újonc (0), MIG-K2 Ügynök (55), MIG-K3 Főügynök (350), teljes kész lista 0 hírnévvel Újonc', async () => {
  const { rangNev } = await szovegTerv('rangNev');
  const rang = nyers => rangNev(S.szint(betolt(nyers, { ujMag: 1 }).allas.hirnev));
  is(rang(korpusz('MIG-K1')), 'Újonc');
  is(rang(korpusz('MIG-K2')), 'Ügynök');
  is(rang(korpusz('MIG-K3')), 'Főügynök');
  const mind = ['101', '102', '103', '201', '202', '203', '301', '302', '303', '401', '402', '403', '501', '502', '503', '601', '602', '603'].map(x => `TT-${x}`);
  is(rang(JSON.stringify({ ...JSON.parse(korpusz('MIG-K1')), keszek: mind })), 'Újonc');
});

// ---------- Mai jelentés: maiJelentes ----------

const adatNapi = (sor, nap = MA) => ({ napi: { [nap]: sor } });
const mai = async (adat, h, most = MOST) => (await jelentesModul('maiJelentes')).maiJelentes(adat, h, most);

Deno.test('JELE-01/02/03/06: n a mai napi sorból ([k, mp, 0] esetek – a z > 0 kérdéses, lásd a jelentést), m a mai dátumú jelvények; határértékek 1, 10, 11, 12', async () => {
  eq(await mai(adatNapi([3, 0, 0]), haladas()), { n: 3, m: 0 });
  eq(await mai(adatNapi([1, 0, 0]), haladas({ jelvenyek: { 'teljesitve-1': MA, 'eszrevetlen-1': MA } })), { n: 1, m: 2 });
  for (const n of [1, 10, 11, 12, 1000]) eq(await mai(adatNapi([n, 600, 0]), haladas()), { n, m: 0 }, `n = ${n}`);
});

Deno.test('JELE-05/07: n = 0 és m = 0 → null; n = 0, m ≥ 1 → { n: 0, m }; m határértékek (1, 37 – mind a 37 jelvény mai dátummal)', async () => {
  is(await mai(adatNapi([0, 0, 0]), haladas()), null);
  is(await mai({ napi: {} }, haladas()), null, 'nincs mai sor');
  is(await mai({ napi: { '2026-12-13': [4, 100, 0] } }, haladas({ jelvenyek: { 'teljesitve-1': '2026-12-13' } })), null, 'csak tegnapi adat');
  eq(await mai({ napi: {} }, haladas({ jelvenyek: { 'kulcsminta-bronz': MA } })), { n: 0, m: 1 });
  eq(await mai(adatNapi([5, 0, 0]), haladas({ jelvenyek: { 'teljesitve-1': MA } })), { n: 5, m: 1 });
  const mind = Object.fromEntries(JELVENY_IDK.map(id => [id, MA]));
  is(JELVENY_IDK.length, 37);
  eq(await mai(adatNapi([5, 0, 0]), haladas({ jelvenyek: mind })), { n: 5, m: 37 });
});

Deno.test('JELE-08: a „korábban”, a tegnapi és a jövőbeli dátumú jelvény nem számít; JELE-19: az érvénytelen dátum sem (nincs NaN, nincs összeomlás)', async () => {
  const jelv = { 'teljesitve-1': 'korabban', 'teljesitve-2': '2026-12-13', 'teljesitve-3': '2026-12-12', 'eszrevetlen-1': MA, 'kulcsminta-bronz': '2026-12-20',
    'szampar-bronz': '2026-13-45', 'robot-bronz': 'x', 'aramkor-bronz': -1, 'allkep-bronz': null, 'kodfejto-bronz': 5, 'zoldhullam-bronz': {}, 'fajlkereso-bronz': undefined };
  eq(await mai(adatNapi([1, 0, 0]), haladas({ jelvenyek: jelv })), { n: 1, m: 1 });
  is(await mai({ napi: {} }, haladas({ jelvenyek: { ...jelv, 'eszrevetlen-1': 'korabban' } })), null);
});

Deno.test('JELE-12: dátumváltás – ugyanazok az adatok másnap: a tegnapi jelvények és napi sor nem számítanak; éjfél előtt / után a `most` helyi napja dönt', async () => {
  const adat = { napi: { [MA]: [3, 0, 0], '2026-12-15': [3, 0, 0] } };
  const h = haladas({ jelvenyek: { 'teljesitve-1': MA, 'eszrevetlen-1': MA } });
  eq(await mai(adat, h, T(12, 14, 23, 59, 59)), { n: 3, m: 2 });
  eq(await mai(adat, h, T(12, 15, 0, 0, 10)), { n: 3, m: 0 });
  eq(await mai({ napi: { [MA]: [3, 0, 0] } }, h, T(12, 15, 0, 0, 10)), null);
});

Deno.test('JELE-01…: maiJelentes tiszta – a (mélyen fagyasztott) bemenet nem módosul; az eredmény friss objektum', async () => {
  const adat = fagy({ napi: { [MA]: [2, 10, 0] } }), h = fagy(haladas({ jelvenyek: { 'teljesitve-1': MA } }));
  const r = await mai(adat, h);
  eq(r, { n: 2, m: 1 });
  eq(Object.keys(r).sort(), ['m', 'n']);
});

Deno.test('JELE-13 (K5): a jelvény dátuma a siker pillanatának helyi napja, nem a lezárásé – 23:59-es bronz 12-14, a 00:17-es lezárás 12-15', () => {
  const a = allasM('TT-101', { kesz: 0 }, { szamlalok: { kulcsminta: 4 }, eszkozok: ['zarfeltoro'] });
  const r1 = pont(a, 0, { t0: T(12, 14, 23, 59, 0) });
  is(r1.allas.jelvenyek['kulcsminta-bronz'], '2026-12-14');
  const b = pont(r1.allas, 1, { t0: T(12, 14, 23, 59, 30) }).allas;
  const r2 = pont(b, 2, { t0: T(12, 15, 0, 17, 0) });
  is(r2.allas.jelvenyek['teljesitve-1'], '2026-12-15');
  is(r2.allas.jelvenyek['kulcsminta-bronz'], '2026-12-14', 'a bronz dátuma nem módosul');
});

// ---------- Mai jelentés: mondatok ----------

const mondatok = async (n, m) => { const { jelentesMondatok } = await szovegTerv('jelentesMondatok'); return jelentesMondatok({ n, m }); };

Deno.test('JELE-01/02/03/04/06/07: jelentesMondatok – N = 1…10 „Ma N küldetést fejeztél be.”, N > 10 „Ma több mint 10 …”, M ≥ 1 „M új jelvényt szereztél.” (önállóan is)', async () => {
  eq(await mondatok(3, 0), ['Ma 3 küldetést fejeztél be.']);
  eq(await mondatok(1, 2), ['Ma 1 küldetést fejeztél be.', '2 új jelvényt szereztél.']);
  eq(await mondatok(12, 0), ['Ma több mint 10 küldetést fejeztél be.']);
  eq(await mondatok(0, 1), ['1 új jelvényt szereztél.']);
  eq(await mondatok(1, 0), ['Ma 1 küldetést fejeztél be.']);
  eq(await mondatok(10, 0), ['Ma 10 küldetést fejeztél be.']);
  eq(await mondatok(11, 0), ['Ma több mint 10 küldetést fejeztél be.']);
  eq(await mondatok(5, 1), ['Ma 5 küldetést fejeztél be.', '1 új jelvényt szereztél.']);
  eq(await mondatok(5, 37), ['Ma 5 küldetést fejeztél be.', '37 új jelvényt szereztél.']);
  eq(await mondatok(1000, 37), ['Ma több mint 10 küldetést fejeztél be.', '37 új jelvényt szereztél.']);
});

Deno.test('JELE-21: teljes értékkészlet – N = 1…10 (10), „több mint 10” (1), M = 1…37 (37): 48 különböző mondat', async () => {
  const mind = [];
  for (let n = 1; n <= 10; n++) mind.push(...await mondatok(n, 0));
  mind.push(...await mondatok(11, 0));
  for (let m = 1; m <= 37; m++) mind.push(...await mondatok(0, m));
  is(mind.length, 48);
  is(new Set(mind).size, 48);
  ok(mind.every(x => typeof x === 'string' && x.trim() !== '' && !/undefined|NaN|\[object/.test(x)));
});

Deno.test('JELE-17: a jelentés mondataiban nincs összevetés, ajánlat, felszólítás, jutalom (tiltott kifejezések: tegnap, rekord, legtöbb, legjobb, múltkor, holnap, gyere, szerezz, próbáld, jutalom, Ft, pont)', async () => {
  const tiltott = /tegnap|rekord|legtöbb|legjobb|múltkor|holnap|gyere|szerezz\b|próbáld|jutalom|\bFt\b|\bpont|még\b.*\bkell/i;
  for (let n = 0; n <= 12; n++) for (const m of [0, 1, 2, 37]) for (const s of await mondatok(n, m)) ok(!tiltott.test(s), `tiltott kifejezés: „${s}”`);
});

// ---------- Mai jelentés: integráció a jatek-kel ----------

Deno.test('JELE-01 (jatek): korlát 3, ma 2 befejezett, a 3. küldetés (újrafelvett, jelvény nélkül) után lezáró és „Ma 3 küldetést fejeztél be.” – jelvénymondat nélkül', async () => {
  const h = await jatekH({
    allas: allasM('TT-101', { kesz: 2 }, { keszek: ['TT-101'], jelvenyek: { 'teljesitve-1': 'korabban', 'eszrevetlen-1': 'korabban' } }),
    adat: { korlat: { mod: 'db', ertek: 3, nap: '2026-12-01' }, napi: { [MA]: [2, 0, 0] } },
  });
  const n = h.j.pontNyit(2, { kezzel: true });
  const p = h.j.probalkozas({ pontIndex: n.futas.pontIndex, nyitas: n.futas.nyitas, proba: n.futas.proba, siker: true });
  is(p.lezaro, true);
  const jel = await mai(h.adat(), h.allas(), h.ora.t);
  eq(jel, { n: 3, m: 0 });
  eq((await szovegTerv('jelentesMondatok')).jelentesMondatok(jel), ['Ma 3 küldetést fejeztél be.']);
});

Deno.test('JELE-02 (jatek): új játék, korlát 1, K-101 siker riasztás nélkül → { n: 1, m: 2 } (Teljesítve 1 + Észrevétlen 1, mai dátummal)', async () => {
  const h = await jatekH({ adat: { korlat: { mod: 'db', ertek: 1, nap: '2026-12-01' } } });
  h.j.elfogad('TT-101');
  vegigJatszik(h.j);
  const jel = await mai(h.adat(), h.allas(), h.ora.t);
  eq(jel, { n: 1, m: 2 });
});

Deno.test('JELE-10 (jatek): N az időkorlát számlálója szerint – a siker és a nem utolsó Feladom: a siker számít, a (nem utolsó) Feladom nem', async () => {
  const h = await jatekH({ adat: { korlat: { mod: 'db', ertek: 5, nap: '2026-12-01' } } });
  h.j.elfogad('TT-101');
  vegigJatszik(h.j);
  eq((await mai(h.adat(), h.allas(), h.ora.t)).n, 1);
  h.j.elfogad('TT-102');
  h.j.feladom();
  eq((await mai(h.adat(), h.allas(), h.ora.t)).n, 1, 'a Feladom nem utolsó küldetésnél nem számít');
  h.j.elfogad('TT-102');
  vegigJatszik(h.j);
  eq((await mai(h.adat(), h.allas(), h.ora.t)).n, 2);
});

// ---------- forráskeresések (a felület bekötése; a DOM-ot az e2e vizsgálja) ----------

const olvas = ut => { try { return kommentNelkul(Deno.readTextFileSync(`${SRC}${ut}`)); } catch { throw new Error(`HIÁNYZIK: src/${ut} nem olvasható`); } };

Deno.test('JELE: src/jelentes.js tiszta – nincs DOM, nincs óra / véletlen, nincs UI- vagy hang-import', () => {
  const s = olvas('jelentes.js');
  ok(/export[^;\n]*maiJelentes/.test(s), 'exportálja a maiJelentes-t');
  for (const t of [/\bdocument\b/, /\bwindow\b/, /Date\.now/, /new Date\(\s*\)/, /Math\.random/, /localStorage/, /from\s+['"][^'"]*(ui\/|audio|hang|beszed)/]) ok(!t.test(s), `tiltott: ${t}`);
});

Deno.test('JELE-01 / RANG-02/03 (bekötés): az app.js / motivacio-ui.js használja a maiJelentes-t és a rangNev-et; a lezáró kártya `mai-jelentes` jelölőt kap', () => {
  const ui = olvas('ui/motivacio-ui.js') + olvas('app.js');
  ok(/maiJelentes/.test(ui), 'maiJelentes használata');
  ok(/jelentesMondatok/.test(ui), 'jelentesMondatok használata');
  ok(/['"]mai-jelentes['"]/.test(ui), 'data-teszt="mai-jelentes"');
  ok(/rangNev/.test(ui), 'rangNev használata');
});
