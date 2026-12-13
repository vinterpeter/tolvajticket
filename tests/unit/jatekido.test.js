// E5 – idokorlat.js, a játékidő (jatekidoUtem, lathatovaValt, jatekidoPerc) és a perc-korlát időbeli esetei
// (tesztesetek IDO-08…10, 23/24 tiszta rész, 25, 26, 28…31; terv 4.5; D6, D16, D26, D28, D32, D34). Álóra: az idő paraméter.
// Elvárt értékek kézzel számolva. Az 5 mp-es ütem mellett az éjféli ütem egésze a `most` helyi napjára kerül (terv 4.5),
// ezért az éjfélen átnyúló esetek egy ütemnyi (≤ 5 mp) tűréssel vannak megírva; az összeg mindig pontos.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { ido, T, BUDAPEST, adat, korlatos, napiba, mp, jatszik } from './_ido.js';

const D14 = '2026-12-14', D15 = '2026-12-15';
const HELYZETEK = ['kuldetesVege', 'iranyitopult', 'elfogadasiKiserlet'];
const lezaro = (m, a, most, helyzet) => m.lezaroKell(a, most, { helyzet });
const tart = (x, ala, fel, uzenet) => ok(x >= ala && x <= fel, `${uzenet ?? ''} ${x} nincs a [${ala}, ${fel}] tartományban`);
const T0 = T(12, 14, 16);

Deno.test('terv 4.5 – egy ütem: a delta másodpercben a most napjára; sziv és sajatUtolso = most; a többi napi mező megmarad', async () => {
  const m = await ido();
  const a = napiba(adat({ sziv: T0 }), D14, 2, 100, 1);
  const r = m.jatekidoUtem(a, { most: T0 + 5000, sajatUtolso: T0, szuloNezet: false });
  eq(r.adat.napi[D14], [2, 105, 1]);
  is(r.adat.sziv, T0 + 5000);
  is(r.sajatUtolso, T0 + 5000);
});

Deno.test('lathatovaValt – a saját utolsó beszámítás a láthatóvá válás pillanata', async () => {
  const m = await ido();
  is(m.lathatovaValt(T0 + 1234000), T0 + 1234000);
});

Deno.test('IDO-30 / D34 – egy beszámítási lépés legfeljebb 6 mp; a kihagyott idő nem számít be', async () => {
  const m = await ido();
  const r = m.jatekidoUtem(adat({ sziv: T0 }), { most: T0 + 60000, sajatUtolso: T0, szuloNezet: false });
  is(mp(r.adat, D14), 6);
  const hatar = m.jatekidoUtem(adat({ sziv: T0 }), { most: T0 + 6000, sajatUtolso: T0, szuloNezet: false });
  is(mp(hatar.adat, D14), 6);
});

Deno.test('IDO-30 (a) / D34 – óraugrás előre 2 órával: a játékidő legfeljebb 5:06, nincs hamis lezárás', async () => {
  const m = await ido();
  const a = napiba(korlatos('perc', 10, '2026-12-01', { sziv: T0 }), D14, 0, 300);
  const most = T0 + 7200000;
  const r = m.jatekidoUtem(a, { most, sajatUtolso: T0, szuloNezet: false });
  tart(mp(r.adat, D14), 300, 306);
  is(m.elfogadhato(r.adat, most), true);
  for (const h of HELYZETEK) is(lezaro(m, r.adat, most, h), false, h);
});

Deno.test('IDO-30 (b) / D34 – óraugrás vissza 1 órával: a játékidő nem csökken (negatív növekmény 0)', async () => {
  const m = await ido();
  const a = napiba(korlatos('perc', 10, '2026-12-01', { sziv: T0 }), D14, 0, 300);
  const r = m.jatekidoUtem(a, { most: T0 - 3600000, sajatUtolso: T0, szuloNezet: false });
  is(mp(r.adat, D14), 300);
  const kesobbi = m.jatekidoUtem(a, { most: T0 + 5000, sajatUtolso: T0 + 20000, szuloNezet: false }); // a saját utolsó a jövőben
  ok(mp(kesobbi.adat, D14) >= 300);
  ok(mp(kesobbi.adat, D14) <= 300);
});

Deno.test('IDO-30 (c) / D34 – 23:59:50 → 00:00:10 ugrás: a nap vált, összesen legfeljebb 6 mp számít, az előző nap legfeljebb +6', async () => {
  const m = await ido();
  const elozo = T(12, 14, 23, 59, 50);
  const a = napiba(adat({ sziv: elozo }), D14, 0, 300);
  const r = m.jatekidoUtem(a, { most: T(12, 15, 0, 0, 10), sajatUtolso: elozo, szuloNezet: false });
  tart(mp(r.adat, D14), 300, 306);
  tart(mp(r.adat, D15), 0, 6);
  is(mp(r.adat, D14) + mp(r.adat, D15) - 300, 6);
});

Deno.test('IDO-28 / D6 – szülői nézet alatt nem számol: 5 perc játék, 6 perc szülői, 4 perc játék → 9 perc, elfogadható', async () => {
  const m = await ido();
  const p1 = await jatszik(korlatos('perc', 10), { tol: T0, ig: T0 + 300000 });
  is(mp(p1.adat, D14), 300);
  const p2 = await jatszik(p1.adat, { tol: T0 + 300000, ig: T0 + 660000, sajat: p1.sajat, szulo: true });
  eq(p2.adat.napi, p1.adat.napi); // a szülői ütemek nem írnak játékidőt
  const p3 = await jatszik(p2.adat, { tol: T0 + 660000, ig: T0 + 900000, sajat: p2.sajat });
  tart(mp(p3.adat, D14), 540, 546, 'játékidő');
  is(m.elfogadhato(p3.adat, T0 + 900000), true);
});

Deno.test('IDO-09 – csak a látható idő: 5 perc látható, 30 perc rejtett, 4 perc látható → 9 perc, elfogadható', async () => {
  const m = await ido();
  const p1 = await jatszik(korlatos('perc', 10), { tol: T0, ig: T0 + 300000 });
  const lat = T0 + 300000 + 1800000;
  const p2 = await jatszik(p1.adat, { tol: lat, ig: lat + 240000 }); // lathatovaValt(lat) a jatszik elején
  is(mp(p2.adat, D14), 540);
  is(m.elfogadhato(p2.adat, lat + 240000), true);
});

Deno.test('IDO-09 – ha a láthatóvá válás nem jelez, a rejtett idő legfeljebb egy 6 mp-es lépésnyit számít (védőháló)', async () => {
  const m = await ido();
  const p1 = await jatszik(korlatos('perc', 10), { tol: T0, ig: T0 + 300000 });
  const r = m.jatekidoUtem(p1.adat, { most: T0 + 300000 + 1800000, sajatUtolso: p1.sajat, szuloNezet: false });
  tart(mp(r.adat, D14), 300, 306);
});

async function ketAblak(m, eltolasB, perc) {
  let a = korlatos('perc', 10);
  let sa = m.lathatovaValt(T0), sb = m.lathatovaValt(T0);
  for (let k = 1; k <= perc * 12; k++) {
    let r = m.jatekidoUtem(a, { most: T0 + 5000 * k, sajatUtolso: sa, szuloNezet: false }); a = r.adat; sa = r.sajatUtolso;
    r = m.jatekidoUtem(a, { most: T0 + 5000 * k + eltolasB, sajatUtolso: sb, szuloNezet: false }); a = r.adat; sb = r.sajatUtolso;
  }
  return a;
}

Deno.test('IDO-10 – két ablak ugyanazon a falióra-időn: 6 perc mindkettőben egyszerre = 6 perc (nem 12), elfogadható', async () => {
  const m = await ido();
  const a = await ketAblak(m, 0, 6);
  is(mp(a, D14), 360);
  is(m.elfogadhato(a, T0 + 360000), true);
});

Deno.test('IDO-10 – két ablak eltolt ütemmel (B 2 mp-pel A után): a falióra ideje egyszer kerül be (362 mp, nem 720)', async () => {
  const m = await ido();
  // A első ütem 5, B első 2, utána A 3 + B 2 ütemenként: 7 + 71 × 5 = 362 = az utolsó ütem (T0 + 362 s) − T0
  const a = await ketAblak(m, 2000, 6);
  is(mp(a, D14), 362);
  is(m.elfogadhato(a, T0 + 362000), true);
});

Deno.test('IDO-24 (tiszta rész) – két fül, az egyik bezárul: a másik tovább számol, nem nullázódik, 10:00-nál lezáró az irányítópulton', async () => {
  const m = await ido();
  let a = m.elfogad(korlatos('perc', 10), T0).adat; // a korlát az elfogadáskor már érvényes (zar.korlat)
  let sa = m.lathatovaValt(T0), sb = m.lathatovaValt(T0);
  for (let k = 1; k <= 96; k++) { // 8 perc mindkettőben
    let r = m.jatekidoUtem(a, { most: T0 + 5000 * k, sajatUtolso: sa, szuloNezet: false }); a = r.adat; sa = r.sajatUtolso;
    r = m.jatekidoUtem(a, { most: T0 + 5000 * k, sajatUtolso: sb, szuloNezet: false }); a = r.adat; sb = r.sajatUtolso;
  }
  is(mp(a, D14), 480); // nem 960
  // A bezárul; B egyedül folytatja az irányítópulton
  const p = await jatszik(a, { tol: T0 + 480000, ig: T0 + 595000, sajat: sb });
  is(mp(p.adat, D14), 595);
  is(m.elfogadhato(p.adat, T0 + 595000), true);
  is(lezaro(m, p.adat, T0 + 595000, 'iranyitopult'), false);
  const q = await jatszik(p.adat, { tol: T0 + 595000, ig: T0 + 600000, sajat: p.sajat });
  is(mp(q.adat, D14), 600);
  is(m.elfogadhato(q.adat, T0 + 600000), false);
  is(lezaro(m, q.adat, T0 + 600000, 'iranyitopult'), true);
  is(lezaro(m, q.adat, T0 + 600000, 'kuldetesVege'), true);
  is(lezaro(m, q.adat, T0 + 600000, 'elfogadasiKiserlet'), true);
});

Deno.test('IDO-08 (a) / D32 – perc határ: 9:59-kor elfogadható; a küldetés 10:00 után ér véget → utána azonnal lezáró', async () => {
  const m = await ido();
  const p1 = await jatszik(korlatos('perc', 10), { tol: T0, ig: T0 + 599000 });
  is(mp(p1.adat, D14), 599);
  is(m.elfogadhato(p1.adat, T0 + 599000), true);
  const r = m.elfogad(p1.adat, T0 + 599000);
  is(r.utolso, false);
  const p2 = await jatszik(r.adat, { tol: T0 + 599000, ig: T0 + 605000, sajat: p1.sajat });
  is(mp(p2.adat, D14), 605);
  const vege = m.kuldetesVege(p2.adat, { befejezesMs: T0 + 605000 });
  is(m.elfogadhato(vege, T0 + 605000), false);
  is(lezaro(m, vege, T0 + 605000, 'kuldetesVege'), true);
  is(lezaro(m, vege, T0 + 606000, 'elfogadasiKiserlet'), true);
});

Deno.test('IDO-08 (b) / D32 – az irányítópulton áll a játék: 10:00-kor azonnal lezáró, elfogadási kísérlet nélkül; 9:55-kor még nem', async () => {
  const m = await ido();
  const a0 = m.elfogad(korlatos('perc', 10), T0).adat; // egy korábbi küldetés elfogadása: zar.korlat = a mostani
  const p1 = await jatszik(a0, { tol: T0, ig: T0 + 595000 });
  is(mp(p1.adat, D14), 595);
  is(m.elfogadhato(p1.adat, T0 + 595000), true);
  is(lezaro(m, p1.adat, T0 + 595000, 'iranyitopult'), false);
  const p2 = await jatszik(p1.adat, { tol: T0 + 595000, ig: T0 + 600000, sajat: p1.sajat });
  is(mp(p2.adat, D14), 600);
  is(m.elfogadhato(p2.adat, T0 + 600000), false);
  is(lezaro(m, p2.adat, T0 + 600000, 'iranyitopult'), true);
  is(lezaro(m, p2.adat, T0 + 600000, 'elfogadasiKiserlet'), true);
});

Deno.test('IDO-25 / D26 – éjfélen átnyúló játék: 23:50–00:10 megoszlik a két napra; 00:10-kor elfogadható; 00:17-kor a vége után lezáró', async () => {
  const m = await ido();
  const S = T(12, 14, 23, 50), E = T(12, 15, 0, 10), V = T(12, 15, 0, 17);
  const p1 = await jatszik(korlatos('perc', 15), { tol: S, ig: E });
  tart(mp(p1.adat, D14), 595, 600, '12-14');
  tart(mp(p1.adat, D15), 600, 605, '12-15');
  is(mp(p1.adat, D14) + mp(p1.adat, D15), 1200);
  is(m.elfogadhato(p1.adat, E), true); // 10 perc < 15
  const r = m.elfogad(p1.adat, E);
  is(r.adat.zar.nap, D15);
  const p2 = await jatszik(r.adat, { tol: E, ig: V, sajat: p1.sajat });
  tart(mp(p2.adat, D15), 1020, 1025, '12-15 17 perc');
  is(mp(p2.adat, D14) + mp(p2.adat, D15), 1620);
  const vege = m.kuldetesVege(p2.adat, { befejezesMs: V });
  is(m.elfogadhato(vege, V), false);
  is(lezaro(m, vege, V, 'kuldetesVege'), true);
  eq(vege.napi[D15][0], 1);
});

Deno.test('IDO-29 / D26 – éjfélen átnyúló játék az irányítópulton: 12-15 00:15-kor (00:00–00:15 = 15 perc) azonnal lezáró', async () => {
  const m = await ido();
  const a0 = m.elfogad(korlatos('perc', 15), T(12, 13, 10)).adat; // tegnapi elfogadás: zar.korlat = a mostani
  const S = T(12, 14, 23, 50);
  const p1 = await jatszik(a0, { tol: S, ig: T(12, 15, 0, 14) });
  tart(mp(p1.adat, D14), 595, 600, '12-14');
  tart(mp(p1.adat, D15), 840, 845, '12-15 00:14-kor');
  is(m.elfogadhato(p1.adat, T(12, 15, 0, 14)), true);
  is(lezaro(m, p1.adat, T(12, 15, 0, 14), 'iranyitopult'), false);
  const p2 = await jatszik(p1.adat, { tol: T(12, 15, 0, 14), ig: T(12, 15, 0, 15, 5), sajat: p1.sajat });
  tart(mp(p2.adat, D15), 900, 915, '12-15 00:15-nél');
  is(m.elfogadhato(p2.adat, T(12, 15, 0, 15, 5)), false);
  is(lezaro(m, p2.adat, T(12, 15, 0, 15, 5), 'iranyitopult'), true);
});

Deno.test('IDO-26 (játékidő) / D26 – a 23 órás nap (2027-03-28): 01:50-kor kezdett 20 perc (a falióra 03:10) a 03-28-ra kerül', { ignore: !BUDAPEST }, async () => {
  const S = T(3, 28, 1, 50, 0, 2027), E = S + 20 * 60000;
  eq([new Date(E).getHours(), new Date(E).getMinutes()], [3, 10]);
  const p = await jatszik(adat(), { tol: S, ig: E });
  eq(Object.keys(p.adat.napi), ['2027-03-28']);
  is(mp(p.adat, '2027-03-28'), 1200);
});

Deno.test('IDO-26 (játékidő) / D26 – a 25 órás nap (2027-10-31): 02:30-kor kezdett 40 perc (a falióra 02:10) a 10-31-re kerül', { ignore: !BUDAPEST }, async () => {
  const S = T(10, 31, 2, 30, 0, 2027), E = S + 40 * 60000;
  eq([new Date(E).getHours(), new Date(E).getMinutes()], [2, 10]);
  const p = await jatszik(adat(), { tol: S, ig: E });
  eq(Object.keys(p.adat.napi), ['2027-10-31']);
  is(mp(p.adat, '2027-10-31'), 2400);
});

Deno.test('IDO-31 / D32 – 10 perc játék után 30 perces korlát: a 30. percben az irányítópulton nincs lezáró, az elfogadási kísérletnél van', async () => {
  const m = await ido();
  let p = await jatszik(adat(), { tol: T0, ig: T0 + 600000 });
  is(mp(p.adat, D14), 600);
  const a = m.korlatBeallit(p.adat, { mod: 'perc', ertek: 30 }, T0 + 600000);
  eq(a.korlat, { mod: 'perc', ertek: 30, nap: D14 });
  p = await jatszik(a, { tol: T0 + 600000, ig: T0 + 1795000, sajat: p.sajat });
  is(mp(p.adat, D14), 1795);
  is(m.elfogadhato(p.adat, T0 + 1795000), true);
  is(lezaro(m, p.adat, T0 + 1795000, 'elfogadasiKiserlet'), false); // még elfogadható
  p = await jatszik(p.adat, { tol: T0 + 1795000, ig: T0 + 1800000, sajat: p.sajat });
  is(mp(p.adat, D14), 1800);
  const most = T0 + 1800000;
  is(m.elfogadhato(p.adat, most), false);
  is(lezaro(m, p.adat, most, 'iranyitopult'), false);
  is(lezaro(m, p.adat, most, 'kuldetesVege'), false);
  is(lezaro(m, p.adat, most, 'elfogadasiKiserlet'), true);
});

Deno.test('IDO-31 / D32 – ha a beállítás napján már volt elfogadás a régi korláttal (zar.korlat ≠ mostani), a lezárás továbbra is az elfogadási kísérletnél jön', async () => {
  const m = await ido();
  let p = await jatszik(adat(), { tol: T0, ig: T0 + 300000 });
  let a = m.elfogad(p.adat, T0 + 300000).adat; // korlát ki
  p = await jatszik(a, { tol: T0 + 300000, ig: T0 + 600000, sajat: p.sajat });
  a = m.korlatBeallit(p.adat, { mod: 'perc', ertek: 30 }, T0 + 600000);
  p = await jatszik(a, { tol: T0 + 600000, ig: T0 + 1800000, sajat: p.sajat });
  is(mp(p.adat, D14), 1800);
  is(m.elfogadhato(p.adat, T0 + 1800000), false);
  is(lezaro(m, p.adat, T0 + 1800000, 'iranyitopult'), false);
  is(lezaro(m, p.adat, T0 + 1800000, 'kuldetesVege'), false);
  is(lezaro(m, p.adat, T0 + 1800000, 'elfogadasiKiserlet'), true);
});

Deno.test('IDO-31 / D32 – az első elfogadás után (zar.korlat = a mostani) a rendes szabály: 30. percben az irányítópulton azonnal lezáró', async () => {
  const m = await ido();
  let p = await jatszik(adat(), { tol: T0, ig: T0 + 600000 });
  let a = m.korlatBeallit(p.adat, { mod: 'perc', ertek: 30 }, T0 + 600000);
  p = await jatszik(a, { tol: T0 + 600000, ig: T0 + 720000, sajat: p.sajat });
  a = m.elfogad(p.adat, T0 + 720000).adat;
  p = await jatszik(a, { tol: T0 + 720000, ig: T0 + 1800000, sajat: p.sajat });
  is(mp(p.adat, D14), 1800);
  is(lezaro(m, p.adat, T0 + 1800000, 'iranyitopult'), true);
  is(lezaro(m, p.adat, T0 + 1800000, 'kuldetesVege'), true);
});

Deno.test('SZN-03 / D16 – jatekidoPerc: egész percre lefelé; hiányzó nap 0', async () => {
  const m = await ido();
  const a = { ...adat(), napi: { [D14]: [0, 1559, 0], '2026-12-13': [0, 59, 0], '2026-12-12': [0, 60, 0], '2026-12-11': [0, 86400, 0] } };
  is(m.jatekidoPerc(a, D14), 25);
  is(m.jatekidoPerc(a, '2026-12-13'), 0);
  is(m.jatekidoPerc(a, '2026-12-12'), 1);
  is(m.jatekidoPerc(a, '2026-12-11'), 1440);
  is(m.jatekidoPerc(a, D15), 0);
});
