// E5 – idokorlat.js, a napi korlát tiszta része (tesztesetek IDO-01…07, 11…13, 15, 16, 18, 21, 22, 31 korlát-oldala; spec Kész 14,
// Megerősítendő 2; terv 4.4; D17, D24, D31, D32, D35). Elvárt értékek a tesztesetekből, kézzel számolva – nem a kódból.
// A játékidős (ütemezős) esetek: jatekido.test.js. Az adat alakja: interfeszek.md E2 `ujAdat()` (_ido.js).
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { ido, T, BUDAPEST, adat, korlatos, napiba, sor, melyFagyaszt } from './_ido.js';

const D14 = '2026-12-14', D15 = '2026-12-15';
const HELYZETEK = ['kuldetesVege', 'iranyitopult', 'elfogadasiKiserlet'];
const lezaro = (m, a, most, helyzet) => m.lezaroKell(a, most, { helyzet });

Deno.test('IDO-01 – alapból ki: 12 küldetés után sincs korlát, lezáró, utolsó-jelzés', async () => {
  const m = await ido();
  const a = napiba(adat(), D14, 12, 3600);
  const most = T(12, 14, 17);
  is(m.elfogadhato(a, most), true);
  for (const h of HELYZETEK) is(lezaro(m, a, most, h), false, h);
  const r = m.elfogad(a, most);
  is(r.utolso, false);
  eq(r.adat.zar, { nap: D14, utolso: false, korlat: { mod: 'ki', ertek: 0 } });
});

Deno.test('IDO-02 (tiszta rész) – korlatBeallit: érvényes értékek, a beállítás napja', async () => {
  const m = await ido();
  const most = T(12, 14, 16);
  for (const ertek of [1, 2, 9, 10]) eq(m.korlatBeallit(adat(), { mod: 'db', ertek }, most).korlat, { mod: 'db', ertek, nap: D14 });
  for (const ertek of [10, 15, 65, 115, 120]) eq(m.korlatBeallit(adat(), { mod: 'perc', ertek }, most).korlat, { mod: 'perc', ertek, nap: D14 });
  is(m.korlatBeallit(korlatos('db', 3), { mod: 'ki', ertek: 0 }, most).korlat.mod, 'ki');
});

Deno.test('IDO-02 (tiszta rész) – korlatBeallit: tartományon kívüli érték nem lesz korlát (db 1…10, perc 10…120, 5-ös lépés)', async () => {
  const m = await ido();
  const ervenyes = k => k.mod === 'ki'
    || (k.mod === 'db' && Number.isInteger(k.ertek) && k.ertek >= 1 && k.ertek <= 10)
    || (k.mod === 'perc' && Number.isInteger(k.ertek) && k.ertek >= 10 && k.ertek <= 120 && k.ertek % 5 === 0);
  const rossz = [{ mod: 'db', ertek: 0 }, { mod: 'db', ertek: 11 }, { mod: 'db', ertek: 2.5 }, { mod: 'db', ertek: -1 },
    { mod: 'perc', ertek: 5 }, { mod: 'perc', ertek: 0 }, { mod: 'perc', ertek: 12 }, { mod: 'perc', ertek: 125 }, { mod: 'perc', ertek: 'x' }];
  for (const r of rossz) {
    let uj;
    try { uj = m.korlatBeallit(korlatos('db', 3), r, T(12, 14, 16)); } catch { continue; } // eldobás is elfogadható
    ok(ervenyes(uj.korlat), `rossz bemenet ${JSON.stringify(r)} → ${JSON.stringify(uj.korlat)}`);
    ok(!(uj.korlat.mod === r.mod && uj.korlat.ertek === r.ertek), `a rossz érték bekerült: ${JSON.stringify(r)}`);
  }
});

Deno.test('IDO-03 – az utolsó küldetés jelzése: korlát 3, ma 2 befejezett → a 3. elfogadása utolsó', async () => {
  const m = await ido();
  const most = T(12, 14, 17);
  const r = m.elfogad(napiba(korlatos('db', 3), D14, 2), most);
  is(r.utolso, true);
  eq(r.adat.zar, { nap: D14, utolso: true, korlat: { mod: 'db', ertek: 3 } });
  is(m.elfogad(napiba(korlatos('db', 3), D14, 1), most).utolso, false);
  is(m.elfogad(korlatos('db', 3), most).utolso, false);
});

Deno.test('IDO-04 – lezárás a 3. küldetés vége után: azonnal; az elfogadási kísérlet is lezáróra fut', async () => {
  const m = await ido();
  let a = napiba(korlatos('db', 3), D14, 2);
  is(m.elfogadhato(a, T(12, 14, 17)), true);
  a = m.elfogad(a, T(12, 14, 17)).adat;
  is(m.elfogadhato(a, T(12, 14, 17, 10)), true); // futó küldetés közben nincs lezárás
  a = m.kuldetesVege(a, { befejezesMs: T(12, 14, 17, 30) });
  eq(sor(a, D14).slice(0, 1), [3]);
  is(m.elfogadhato(a, T(12, 14, 17, 31)), false);
  is(lezaro(m, a, T(12, 14, 17, 31), 'kuldetesVege'), true);
  is(lezaro(m, a, T(12, 14, 17, 40), 'elfogadasiKiserlet'), true);
});

Deno.test('IDO-05 – mi számít befejezettnek: siker, riasztásos, tárgy nélküli, újrafelvett igen; Feladom (nem utolsó) nem', async () => {
  const m = await ido();
  let a = korlatos('db', 10);
  for (const perc of [0, 10, 20, 30]) a = m.kuldetesVege(a, { befejezesMs: T(12, 14, 16, perc) }); // (a)–(d)
  eq(sor(a, D14), [4, 0, 0]);
  a = m.elfogad(a, T(12, 14, 16, 40)).adat; // nem utolsó
  is(m.elfogad(a, T(12, 14, 16, 40)).utolso, false);
  a = m.kuldetesVege(a, { befejezesMs: T(12, 14, 16, 45), feladom: true }); // (e)
  eq(sor(a, D14), [4, 0, 0]);
  is(a.zar.utolso, false);
});

Deno.test('IDO-06 / D35 – az utolsó küldetés Feladommal is zár: a napi szám marad, a „zárva” nő', async () => {
  const m = await ido();
  let a = napiba(korlatos('db', 3), D14, 2);
  const r = m.elfogad(a, T(12, 14, 17));
  is(r.utolso, true);
  a = m.kuldetesVege(r.adat, { befejezesMs: T(12, 14, 17, 20), feladom: true });
  eq(sor(a, D14), [2, 0, 1]);
  is(a.zar.utolso, false); // minden küldetés-vég után lehull
  is(m.elfogadhato(a, T(12, 14, 17, 21)), false);
  is(lezaro(m, a, T(12, 14, 17, 21), 'kuldetesVege'), true);
});

Deno.test('IDO-07 – korlát 1, ma 0: az első elfogadás rögtön utolsó', async () => {
  const m = await ido();
  const r = m.elfogad(korlatos('db', 1), T(12, 14, 16));
  is(r.utolso, true);
  is(m.elfogadhato(korlatos('db', 1), T(12, 14, 16)), true);
  is(m.elfogadhato(napiba(korlatos('db', 1), D14, 1), T(12, 14, 16)), false);
});

Deno.test('IDO-11 / D32 – napközbeni beállítás (db): nincs azonnali lezárás, a következő elfogadási kísérletnél jön', async () => {
  const m = await ido();
  const most = T(12, 14, 16);
  const a = m.korlatBeallit(napiba(adat(), D14, 4), { mod: 'db', ertek: 3 }, most);
  is(m.elfogadhato(a, most), false);
  for (const h of ['kuldetesVege', 'iranyitopult']) is(lezaro(m, a, most, h), false, h);
  is(lezaro(m, a, most, 'elfogadasiKiserlet'), true);
});

Deno.test('IDO-11 / D32 – a beállításkor futó küldetés vége után sincs azonnali lezáró; az első elfogadás után a szabályok a rendesek', async () => {
  const m = await ido();
  let a = napiba(adat(), D14, 3);
  a = m.elfogad(a, T(12, 14, 15, 50)).adat; // korlát ki → zar.korlat ki
  a = m.korlatBeallit(a, { mod: 'db', ertek: 3 }, T(12, 14, 16)); // a küldetés még fut
  a = m.kuldetesVege(a, { befejezesMs: T(12, 14, 16, 5) }); // 4 befejezett
  is(m.elfogadhato(a, T(12, 14, 16, 6)), false);
  is(lezaro(m, a, T(12, 14, 16, 6), 'kuldetesVege'), false);
  is(lezaro(m, a, T(12, 14, 16, 6), 'elfogadasiKiserlet'), true);
  // a szülő feloldja, elfogad (zar.korlat már a mostani), a vége után a rendes szabály: azonnali lezáró
  a = m.felold(a, { db: 2 }, T(12, 14, 16, 10)); // 3 + 2 = 5 > 4 befejezett
  is(m.elfogadhato(a, T(12, 14, 16, 10)), true);
  a = m.elfogad(a, T(12, 14, 16, 10)).adat;
  a = m.kuldetesVege(a, { befejezesMs: T(12, 14, 16, 20) });
  is(lezaro(m, a, T(12, 14, 16, 21), 'kuldetesVege'), true);
});

Deno.test('IDO-11 / D32 – napközbeni beállítás (perc): 25 perc után 10 perc → a következő elfogadási kísérletnél', async () => {
  const m = await ido();
  const most = T(12, 14, 16);
  const a = m.korlatBeallit(napiba(adat(), D14, 0, 25 * 60), { mod: 'perc', ertek: 10 }, most);
  is(m.elfogadhato(a, most), false);
  for (const h of ['kuldetesVege', 'iranyitopult']) is(lezaro(m, a, most, h), false, h);
  is(lezaro(m, a, most, 'elfogadasiKiserlet'), true);
});

Deno.test('IDO-11 – a már elfogadott küldetést követő korlát-módosítás (zar.korlat ≠ mostani) szintén a következő kísérletnél jön', async () => {
  const m = await ido();
  let a = napiba(korlatos('db', 5), D14, 2);
  a = m.elfogad(a, T(12, 14, 15)).adat; // zar.korlat db 5, nap ma
  a = m.korlatBeallit(a, { mod: 'db', ertek: 2 }, T(12, 14, 15, 30)); // szűkítés
  a = m.kuldetesVege(a, { befejezesMs: T(12, 14, 15, 40) }); // 3 befejezett ≥ 2
  is(lezaro(m, a, T(12, 14, 15, 41), 'kuldetesVege'), false);
  is(lezaro(m, a, T(12, 14, 15, 41), 'elfogadasiKiserlet'), true);
});

Deno.test('IDO-12 (a) / D24 – feloldás ismételve: +1 küldetés, újra „utolsó”, napi szám 5', async () => {
  const m = await ido();
  let a = napiba(korlatos('db', 3), D14, 3);
  is(m.elfogadhato(a, T(12, 14, 17)), false);
  a = m.felold(a, { db: 1 }, T(12, 14, 17));
  eq(a.felold, { nap: D14, db: 1, perc: 0 });
  is(m.elfogadhato(a, T(12, 14, 17)), true);
  let r = m.elfogad(a, T(12, 14, 17));
  is(r.utolso, true); // D24: a feloldással újonnan utolsóvá vált küldetésnél is
  a = m.kuldetesVege(r.adat, { befejezesMs: T(12, 14, 17, 20) });
  is(sor(a, D14)[0], 4);
  is(m.elfogadhato(a, T(12, 14, 17, 21)), false);
  is(lezaro(m, a, T(12, 14, 17, 21), 'kuldetesVege'), true);
  a = m.felold(a, { db: 1 }, T(12, 14, 17, 30));
  eq(a.felold, { nap: D14, db: 2, perc: 0 });
  is(m.elfogadhato(a, T(12, 14, 17, 30)), true);
  r = m.elfogad(a, T(12, 14, 17, 30));
  is(r.utolso, true);
  a = m.kuldetesVege(r.adat, { befejezesMs: T(12, 14, 17, 40) });
  is(sor(a, D14)[0], 5);
  is(m.elfogadhato(a, T(12, 14, 17, 41)), false);
});

Deno.test('IDO-12 (b) / D35 – a Feladommal zárt utolsó a korlátba számít: pontosan még egy elfogadás jár, újra „utolsó”', async () => {
  const m = await ido();
  let a = napiba(korlatos('db', 3), D14, 2);
  a = m.kuldetesVege(m.elfogad(a, T(12, 14, 17)).adat, { befejezesMs: T(12, 14, 17, 10), feladom: true });
  eq(sor(a, D14), [2, 0, 1]);
  is(m.elfogadhato(a, T(12, 14, 17, 11)), false);
  a = m.felold(a, { db: 1 }, T(12, 14, 17, 12));
  is(m.elfogadhato(a, T(12, 14, 17, 12)), true);
  const r = m.elfogad(a, T(12, 14, 17, 12));
  is(r.utolso, true); // (2 + 1) + 1 ≥ 3 + 1
  a = m.kuldetesVege(r.adat, { befejezesMs: T(12, 14, 17, 30) });
  eq(sor(a, D14), [3, 0, 1]);
  is(m.elfogadhato(a, T(12, 14, 17, 31)), false); // a következő utáni elfogadás tiltva
});

Deno.test('IDO-12 (perc) – feloldás +15 perc, ismételhető: 10 → 25 → 40 perc', async () => {
  const m = await ido();
  const most = T(12, 14, 17);
  const perc = (mp, felold = []) => {
    let a = napiba(korlatos('perc', 10), D14, 0, mp);
    for (const f of felold) a = m.felold(a, { perc: f }, most);
    return a;
  };
  is(m.elfogadhato(perc(720), most), false);
  is(m.elfogadhato(perc(720, [15]), most), true);
  is(m.elfogadhato(perc(1499, [15]), most), true);
  is(m.elfogadhato(perc(1500, [15]), most), false);
  is(m.elfogadhato(perc(1500, [15, 15]), most), true);
  is(m.elfogadhato(perc(2399, [15, 15]), most), true);
  is(m.elfogadhato(perc(2400, [15, 15]), most), false);
  eq(perc(0, [15, 15]).felold, { nap: D14, db: 0, perc: 30 });
});

Deno.test('IDO-13 – a feloldás csak aznapra szól: másnap a korlát újra 3, napi szám 0', async () => {
  const m = await ido();
  let a = napiba(korlatos('db', 3), D14, 3);
  a = m.felold(m.felold(a, { db: 1 }, T(12, 14, 17)), { db: 1 }, T(12, 14, 17, 1));
  is(m.elfogadhato(napiba(a, D14, 5), T(12, 14, 18)), false);
  const holnap = T(12, 15, 9);
  is(m.elfogadhato(a, holnap), true);
  eq(sor(a, D15), [0, 0, 0]);
  is(m.elfogadhato(napiba(a, D15, 3), holnap), false); // a tegnapi +2 nem érvényes
  is(m.elfogadhato(napiba(a, D15, 2), holnap), true);
  // az új napi feloldás tiszta lappal indul, nem a tegnapi 2-re rakódik
  eq(m.felold(a, { db: 1 }, holnap).felold, { nap: D15, db: 1, perc: 0 });
});

Deno.test('IDO-15 – dátumváltás: a lezárt nap éjfél után újratöltés nélkül feloldódik (tiszta rész)', async () => {
  const m = await ido();
  const a = napiba(korlatos('db', 3), D14, 3);
  is(m.elfogadhato(a, T(12, 14, 23, 59, 50)), false);
  const nap2 = T(12, 15, 0, 0, 10);
  is(m.elfogadhato(a, nap2), true);
  eq(sor(a, D15), [0, 0, 0]);
  for (const h of HELYZETEK) is(lezaro(m, a, nap2, h), false, h);
});

Deno.test('IDO-16 – a befejezés napja számít: 12-14 23:55-kor elfogadott, 12-15 00:05-kor befejezett küldetés a 12-15-hez', async () => {
  const m = await ido();
  let a = napiba(korlatos('db', 3), D14, 1);
  a = m.elfogad(a, T(12, 14, 23, 55)).adat;
  eq(a.zar.nap, D14);
  a = m.kuldetesVege(a, { befejezesMs: T(12, 15, 0, 5) });
  eq(sor(a, D15), [1, 0, 0]);
  eq(sor(a, D14), [1, 0, 0]);
});

Deno.test('IDO-18 – perc-módban nincs „utolsó” jelzés (19 perc, korlát 20)', async () => {
  const m = await ido();
  const a = napiba(korlatos('perc', 20), D14, 0, 19 * 60);
  is(m.elfogadhato(a, T(12, 14, 17)), true);
  const r = m.elfogad(a, T(12, 14, 17));
  is(r.utolso, false);
  eq(r.adat.zar, { nap: D14, utolso: false, korlat: { mod: 'perc', ertek: 20 } });
});

Deno.test('IDO-21 – kikapcsolás lezárás után: a következő elfogadás engedett, nincs lezáró', async () => {
  const m = await ido();
  let a = napiba(korlatos('db', 3), D14, 3);
  is(m.elfogadhato(a, T(12, 14, 18)), false);
  a = m.korlatBeallit(a, { mod: 'ki', ertek: 0 }, T(12, 14, 18));
  is(m.elfogadhato(a, T(12, 14, 18)), true);
  for (const h of HELYZETEK) is(lezaro(m, a, T(12, 14, 18), h), false, h);
});

Deno.test('IDO-22 / D31 / D17 – az éjfélen át feladott utolsó küldetés semmit nem számít és nem zár', async () => {
  const m = await ido();
  let a = napiba(korlatos('db', 3), D14, 2);
  const r = m.elfogad(a, T(12, 14, 23, 58));
  is(r.utolso, true);
  eq(r.adat.zar.nap, D14);
  a = m.kuldetesVege(r.adat, { befejezesMs: T(12, 15, 0, 2), feladom: true });
  eq(sor(a, D14), [2, 0, 0]);
  eq(sor(a, D15), [0, 0, 0]);
  is(m.elfogadhato(a, T(12, 15, 0, 3)), true);
  for (const h of HELYZETEK) is(lezaro(m, a, T(12, 15, 0, 3), h), false, h);
  is(a.zar.utolso, false);
});

Deno.test('IDO-22 / D31 – ugyanez sikerrel: a befejezés napjához (12-15) számít, a 12-14 nem nő, 12-15 nincs lezárva', async () => {
  const m = await ido();
  let a = napiba(korlatos('db', 3), D14, 2);
  a = m.kuldetesVege(m.elfogad(a, T(12, 14, 23, 58)).adat, { befejezesMs: T(12, 15, 0, 2) });
  eq(sor(a, D15), [1, 0, 0]);
  eq(sor(a, D14), [2, 0, 0]);
  is(m.elfogadhato(a, T(12, 15, 0, 3)), true);
  for (const h of HELYZETEK) is(lezaro(m, a, T(12, 15, 0, 3), h), false, h);
});

Deno.test('IDO-22 – Feladom ugyanazon a napon az utolsóként elfogadott küldetésen: zarva nő (kontroll a D31-hez)', async () => {
  const m = await ido();
  let a = napiba(korlatos('db', 3), D14, 2);
  a = m.kuldetesVege(m.elfogad(a, T(12, 14, 23, 50)).adat, { befejezesMs: T(12, 14, 23, 59), feladom: true });
  eq(sor(a, D14), [2, 0, 1]);
});

Deno.test('D17 – az elfogadás teljes `zar`-t ír: a régi `utolso` nem ragad bent; a korlát a mostani', async () => {
  const m = await ido();
  const a = napiba(korlatos('db', 4, D14, { zar: { nap: D14, utolso: true, korlat: { mod: 'db', ertek: 3 } } }), D14, 1);
  const r = m.elfogad(a, T(12, 14, 17));
  is(r.utolso, false); // 1 + 1 < 4
  eq(r.adat.zar, { nap: D14, utolso: false, korlat: { mod: 'db', ertek: 4 } });
});

Deno.test('IDO-26 (napok) – a nap helyi naptári nap: a 23 és 25 órás nap egy nap, 7/30 napos ablakok', { ignore: !BUDAPEST }, async () => {
  let nap;
  try { nap = await import('../../src/lib/nap.js'); } catch (e) { throw new Error(`HIÁNYZIK: src/lib/nap.js nem tölthető be (E2) – ${e.message}`); }
  for (const n of ['nap', 'napEltol']) if (typeof nap[n] !== 'function') throw new Error(`HIÁNYZIK: src/lib/nap.js nem exportálja: ${n}`);
  // 2027-03-28: 23 órás nap (CET→CEST); 2027-10-31: 25 órás nap
  is(T(3, 29, 0, 0, 0, 2027) - T(3, 28, 0, 0, 0, 2027), 23 * 3600000);
  is(T(11, 1, 0, 0, 0, 2027) - T(10, 31, 0, 0, 0, 2027), 25 * 3600000);
  is(nap.nap(T(3, 28, 0, 0, 0, 2027)), '2027-03-28');
  is(nap.nap(T(3, 28, 23, 59, 59, 2027)), '2027-03-28');
  is(nap.nap(T(3, 29, 0, 0, 0, 2027)), '2027-03-29');
  is(nap.nap(T(10, 31, 0, 0, 0, 2027)), '2027-10-31');
  is(nap.nap(T(10, 31, 23, 59, 59, 2027)), '2027-10-31');
  is(nap.nap(T(11, 1, 0, 0, 0, 2027)), '2027-11-01');
  // 7 napos nézet: egymást követő dátumok, ismétlés és kihagyás nélkül
  eq([-6, -5, -4, -3, -2, -1, 0].map(n => nap.napEltol('2027-04-03', n)),
    ['2027-03-28', '2027-03-29', '2027-03-30', '2027-03-31', '2027-04-01', '2027-04-02', '2027-04-03']);
  eq([0, 1, 2, 3, 4, 5, 6].map(n => nap.napEltol('2027-10-31', n)),
    ['2027-10-31', '2027-11-01', '2027-11-02', '2027-11-03', '2027-11-04', '2027-11-05', '2027-11-06']);
  // 30 napos megőrzés: [ma − 29, ma]
  is(nap.napEltol('2027-04-26', -29), '2027-03-28');
  is(nap.napEltol('2027-04-27', -29), '2027-03-29'); // 03-28 kiesett
  is(nap.napEltol('2027-11-29', -29), '2027-10-31');
  is(nap.napEltol('2027-11-30', -29), '2027-11-01'); // 10-31 kiesett
});

Deno.test('tisztaság – a függvények nem módosítják a bemeneti adatot (befagyasztott bemenet)', async () => {
  const m = await ido();
  const a = melyFagyaszt(napiba(korlatos('db', 3, D14, { zar: { nap: D14, utolso: true, korlat: { mod: 'db', ertek: 3 } } }), D14, 2, 100, 0));
  const most = T(12, 14, 17);
  m.elfogadhato(a, most);
  m.elfogad(a, most);
  m.kuldetesVege(a, { befejezesMs: most });
  m.kuldetesVege(a, { befejezesMs: most, feladom: true });
  for (const h of HELYZETEK) m.lezaroKell(a, most, { helyzet: h });
  m.korlatBeallit(a, { mod: 'perc', ertek: 30 }, most);
  m.felold(a, { db: 1 }, most);
  m.felold(a, { perc: 15 }, most);
  m.jatekidoUtem(a, { most, sajatUtolso: most - 5000, szuloNezet: false });
  m.jatekidoPerc(a, D14);
});

Deno.test('lezaroKell – ha az elfogadás engedett, soha nincs lezáró (minden helyzetben)', async () => {
  const m = await ido();
  for (const a of [napiba(korlatos('db', 3), D14, 2), napiba(korlatos('perc', 10), D14, 0, 599), adat()]) {
    for (const h of HELYZETEK) is(lezaro(m, a, T(12, 14, 17), h), false, h);
  }
});
