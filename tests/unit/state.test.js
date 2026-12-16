// E2 – játéklogika. Elvárt értékek a tesztesetekből (spec Játékszámok, dontesek.md K1–K10, terv.md K11–K26).
import { deepStrictEqual as eq, strictEqual as is, ok, notStrictEqual as ne } from 'node:assert/strict';
import * as S from '../../src/state.js';
import { allas, elfogad, nyit, probal, teljesit, hibazik, vegigJatsz, elso, MIND_ALAP, MIND_PROFI } from './_jatek.js';

const ALAP_ESZK = { 3: ['jelzavaro'], 4: ['fenykepes-tabla'], 5: ['fenykepes-tabla', 'hackerlaptop'], 6: ['fenykepes-tabla', 'hackerlaptop'] };
const HIRNEV_SZINTHEZ = { 1: 0, 2: 20, 3: 50, 4: 100, 5: 170, 6: 270 };
const fokra = (fok, extra = {}) => allas({ hirnev: HIRNEV_SZINTHEZ[fok], eszkozok: ALAP_ESZK[fok] ?? [], ...extra });

// ---------- Szint, kezdő állás ----------

Deno.test('JUT-01 – szintfüggvény a küszöböknél', () => {
  eq([0, 19, 20, 49, 50, 99, 100, 169, 170, 269, 270, 10000].map(S.szint), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
});

Deno.test('IRP-03 / BOL-10 / spec 20 – új játék: 3 000 Ft, 1. szint, 0 hírnév, kapucnis és Rozsdás kombi', () => {
  const a = S.ujAllas(1);
  is(a.penz, 3000); is(a.hirnev, 0); is(S.szint(a.hirnev), 1);
  eq(a.ruhak, ['kapucnis']); is(a.ruha, 'kapucnis');
  eq(a.autok, ['kombi']); is(a.auto, 'kombi');
  eq(a.eszkozok, []); eq(a.keszek, []); is(a.munka, null); is(a.v, 2);
});

// ---------- Ticketek, lakat, eszközök ----------

Deno.test('IRP-05/06/07 – elfogadható ticketek száma szintenként, „Szint N-től” felirat', () => {
  const elerheto = a => S.TICKET_IDK.filter(id => !S.ticketNezet(a, id).lakat).length;
  is(elerheto(allas()), 3);
  is(elerheto(allas({ hirnev: 50 })), 9);
  is(elerheto(allas({ hirnev: 270 })), 18);
  const a = allas();
  is(S.ticketNezet(a, 'TT-201').szintTol, 'Szint 2-től');
  is(S.ticketNezet(a, 'TT-301').szintTol, 'Szint 3-tól');
  is(S.ticketNezet(a, 'TT-601').szintTol, 'Szint 6-tól');
});

Deno.test('IRP-08 / TIC-12 – lakatos ticket nem fogadható el, az állapot nem változik', () => {
  const a = allas();
  const r = S.elfogad(a, 'TT-401');
  is(r.hiba, 'lakat'); eq(r.allas, a);
});

Deno.test('TIC-06 – hiányzó Jelzavaró: tiltott elfogadás, „Kell: Jelzavaró – a boltban 10 000 Ft”', () => {
  const a = allas({ hirnev: 50, penz: 9000 });
  const n = S.ticketNezet(a, 'TT-301');
  is(n.elfogadhato, false); is(n.ok, 'eszkoz');
  eq(n.kell.map(k => k.szoveg.replace(/\s/g, ' ')), ['Kell: Jelzavaró – a boltban 10 000 Ft']);
  const e = n.eszkozok.find(x => x.id === 'jelzavaro');
  is(e.megvan, false); is(e.fajta, 'kotelezo');
  const r = S.elfogad(a, 'TT-301'); is(r.hiba, 'eszkoz'); eq(r.allas, a);
});

Deno.test('TIC-07 – Jelzavaró megvétele 10 000 Ft-ból után elfogadható, 0 Ft marad', () => {
  let a = allas({ hirnev: 50, penz: 10000 });
  a = S.vasarol(a, 'jelzavaro').allas;
  is(a.penz, 0);
  is(S.ticketNezet(a, 'TT-301').elfogadhato, true);
});

Deno.test('TIC-08/09/10 – kötelező eszközök üzenetei', () => {
  const k = (a, id) => S.ticketNezet(a, id).kell.map(x => x.szoveg.replace(/\s/g, ' '));
  eq(k(allas({ hirnev: 100 }), 'TT-401'), ['Kell: Fényképes tábla – a boltban 5 000 Ft']);
  eq(k(allas({ hirnev: 170, eszkozok: ['fenykepes-tabla'] }), 'TT-501'), ['Kell: Hackerlaptop – a boltban 20 000 Ft']);
  eq(k(allas({ hirnev: 270 }), 'TT-601'), ['Kell: Fényképes tábla – a boltban 5 000 Ft', 'Kell: Hackerlaptop – a boltban 20 000 Ft']);
});

Deno.test('TIC-11 / K3 – a profi eszköz kiváltja az alapot a kötelező pontnál', () => {
  const a = allas({ hirnev: 100, eszkozok: ['videohurok'] });
  const n = S.ticketNezet(a, 'TT-401');
  is(n.elfogadhato, true);
  is(n.eszkozok.find(x => x.id === 'fenykepes-tabla').megvan, true);
});

Deno.test('K8 – a 2. fokon a Drótvágó ajánlott (sárga), az elfogadás működik', () => {
  const a = allas({ hirnev: 20 });
  const n = S.ticketNezet(a, 'TT-201');
  is(n.elfogadhato, true);
  const d = n.eszkozok.find(x => x.id === 'drotvago');
  is(d.fajta, 'ajanlott'); is(d.megvan, false);
});

Deno.test('TIC-14 / TIC-15 – egyszerre egy munka; a második elfogadás elutasítva', () => {
  const a = elfogad(allas(), 'TT-101');
  is(S.ticketNezet(a, 'TT-102').elfogadhato, false);
  is(S.ticketNezet(a, 'TT-102').ok, 'folyamatban');
  const r = S.elfogad(a, 'TT-102'); is(r.hiba, 'folyamatban'); eq(r.allas, a);
  const r2 = S.elfogad(a, 'TT-101'); is(r2.hiba, 'folyamatban');
});

Deno.test('TIC-18 – kész ticket újrafelvétele: fél jutalom a részletben', () => {
  const a = allas({ keszek: ['TT-101'] });
  const n = S.ticketNezet(a, 'TT-101');
  eq([n.jutalom.penz, n.jutalom.hirnev], [1000, 5]);
  is(n.ujra, true); is(n.elfogadhato, true);
});

Deno.test('adat S3 – szint feletti kész ticket sem fogadható el (lakat a kész ticketekre is)', () => {
  const a = allas({ hirnev: 0, keszek: ['TT-601'] });
  is(S.ticketNezet(a, 'TT-601').lakat, true);
  is(S.elfogad(a, 'TT-601').hiba, 'lakat');
});

// ---------- Jutalom ----------

Deno.test('JUT-02 – friss ticket jutalma fokonként; számpélda: új játék + 1. fok → 5 000 Ft, 10 hírnév', () => {
  const vart = { 1: [2000, 10], 2: [6000, 15], 3: [15000, 25], 4: [25000, 35], 5: [60000, 50], 6: [200000, 80] };
  for (const [fok, [ft, h]] of Object.entries(vart)) {
    const a = fokra(fok, { penz: 1000 });
    const b = vegigJatsz(a, elso(fok)).allas;
    eq([b.penz - a.penz, b.hirnev - a.hirnev], [ft, h], `fok ${fok}`);
    ok(b.keszek.includes(elso(fok))); is(b.munka, null);
  }
  const b = vegigJatsz(S.ujAllas(1), 'TT-101').allas;
  eq([b.penz, b.hirnev], [5000, 10]);
});

Deno.test('JUT-03 / K1 – újrafelvett ticket: fele, a tört hírnév felfelé kerekítve', () => {
  const vart = { 1: [1000, 5], 2: [3000, 8], 3: [7500, 13], 4: [12500, 18], 5: [30000, 25], 6: [100000, 40] };
  for (const [fok, [ft, h]] of Object.entries(vart)) {
    const a = fokra(fok, { penz: 0, keszek: [elso(fok)] });
    const b = vegigJatsz(a, elso(fok)).allas;
    eq([b.penz - a.penz, b.hirnev - a.hirnev], [ft, h], `fok ${fok}`);
  }
});

Deno.test('JUT-04 – TT-101 háromszor: +2 000, +1 000, +1 000 → 7 000 Ft, 20 hírnév, 2. szint', () => {
  let a = S.ujAllas(1);
  const penzek = [];
  for (let i = 0; i < 3; i++) { a = vegigJatsz(a, 'TT-101').allas; penzek.push(a.penz); }
  eq(penzek, [5000, 6000, 7000]);
  is(a.hirnev, 20); is(S.szint(a.hirnev), 2);
});

Deno.test('JUT-05 / JUT-10 / JUT-11 – szintlépés esemény pontosan egyszer, 6. szint felett nincs', () => {
  let r = vegigJatsz(allas({ hirnev: 10 }), 'TT-101');
  is(r.allas.hirnev, 20); is(r.esemenyek.filter(e => e.tipus === 'szintlepes').length, 1);
  is(S.ticketNezet(r.allas, 'TT-201').lakat, false);
  r = vegigJatsz(allas({ hirnev: 45 }), 'TT-201');
  is(r.allas.hirnev, 60); is(S.szint(60), 3); is(r.esemenyek.filter(e => e.tipus === 'szintlepes').length, 1);
  r = vegigJatsz(fokra(6, { hirnev: 270 }), 'TT-601');
  is(r.allas.hirnev, 350); is(r.esemenyek.filter(e => e.tipus === 'szintlepes').length, 0);
  ok(r.esemenyek.some(e => e.tipus === 'siker'));
});

Deno.test('JUT-07 – pénzmenet a legrövidebb úton: 184 000 Ft, 270 hírnév, 6. szint, pénz sosem negatív', () => {
  let a = S.ujAllas(1);
  const lep = id => { a = vegigJatsz(a, id).allas; ok(a.penz >= 0); };
  const vesz = id => { const r = S.vasarol(a, id); ok(!r.hiba, id); a = r.allas; ok(a.penz >= 0); };
  lep('TT-101'); lep('TT-102'); eq([a.penz, a.hirnev], [7000, 20]);
  lep('TT-201'); lep('TT-202'); eq([a.penz, a.hirnev], [19000, 50]);
  vesz('jelzavaro'); is(a.penz, 9000);
  lep('TT-301'); lep('TT-302'); eq([a.penz, a.hirnev], [39000, 100]);
  vesz('fenykepes-tabla'); is(a.penz, 34000);
  lep('TT-401'); lep('TT-402'); eq([a.penz, a.hirnev], [84000, 170]);
  vesz('hackerlaptop'); is(a.penz, 64000);
  lep('TT-501'); lep('TT-502'); eq([a.penz, a.hirnev], [184000, 270]);
  is(S.szint(a.hirnev), 6);
});

Deno.test('JUT-08 – 0 Ft, eszköz nélkül az 1. fok mindig felvehető és teljesíthető (1. és 6. szinten)', () => {
  for (const hirnev of [0, 270]) {
    const a = allas({ penz: 0, hirnev, keszek: ['TT-101', 'TT-102', 'TT-103'] });
    const b = vegigJatsz(a, 'TT-101').allas;
    is(b.penz, 1000);
  }
});

// ---------- Gyanú, riasztás ----------

Deno.test('GYA-01 / GYA-02 – kapucnis, normál pont: 25/50/75/100, a 4. hibánál riasztás; 3 hiba + siker: 75, kész', () => {
  const a = elfogad(allas(), 'TT-101');
  const gy = [];
  let { allas: b, futas } = nyit(a);
  let riasztas = 0;
  for (let k = 0; k < 4; k++) { const r = probal(b, futas, false); b = r.allas; gy.push(b.munka.gyanu); riasztas += r.esemenyek.filter(e => e.tipus === 'riasztas').length; if (k < 3) is(S.riasztas(b), false); }
  eq(gy, [25, 50, 75, 100]); is(riasztas, 1); is(S.riasztas(b), true);
  const c = hibazik(a, 3).allas; is(c.munka.gyanu, 75);
  const f = c.munka; const r = S.probalkozas(c, { pontIndex: 0, nyitas: f.nyitas, proba: f.proba, siker: true });
  is(r.allas.munka.kesz, 1); is(r.allas.munka.gyanu, 75);
});

Deno.test('GYA-03 / GYA-04 / GYA-05 – álcák: postás 4→80, 5→riasztás; takarító 6→90, 7→100 (vágva); bohóc mint kapucnis', () => {
  const ruhaval = (ruha) => elfogad(allas({ ruhak: ['kapucnis', ruha], ruha }), 'TT-101');
  is(hibazik(ruhaval('postas'), 4).allas.munka.gyanu, 80);
  ok(S.riasztas(hibazik(ruhaval('postas'), 5).allas));
  is(hibazik(ruhaval('takarito'), 6).allas.munka.gyanu, 90);
  const t7 = hibazik(ruhaval('takarito'), 7).allas; is(t7.munka.gyanu, 100); ok(S.riasztas(t7));
  is(hibazik(ruhaval('bohoc'), 3).allas.munka.gyanu, 75);
  ok(S.riasztas(hibazik(ruhaval('bohoc'), 4).allas));
});

Deno.test('GYA-06 / ESZ-02 – nagyon nehéz pont (Riasztó Drótvágó nélkül): kétszeres gyanú, legnehezebb fokozat', () => {
  const ruhaval = ruha => elfogad(allas({ hirnev: 20, ruhak: ['kapucnis', ruha], ruha }), 'TT-201');
  const a = ruhaval('kapucnis');
  const pn = S.pontNezet(a)[0];
  is(pn.fokozat, 3); is(pn.gyanuSzorzo, 2);
  is(hibazik(a, 1).allas.munka.gyanu, 50); ok(S.riasztas(hibazik(a, 2).allas));
  is(hibazik(ruhaval('postas'), 2).allas.munka.gyanu, 80); is(hibazik(ruhaval('postas'), 3).allas.munka.gyanu, 100);
  is(hibazik(ruhaval('takarito'), 3).allas.munka.gyanu, 90); ok(S.riasztas(hibazik(ruhaval('takarito'), 4).allas));
  // Drótvágóval normál
  const d = elfogad(allas({ hirnev: 20, eszkozok: ['drotvago'] }), 'TT-201');
  is(S.pontNezet(d)[0].gyanuSzorzo, 1); is(S.pontNezet(d)[0].fokozat, 0);
});

Deno.test('GYA-07 – a gyanú a pontok között összeadódik', () => {
  let a = elfogad(allas({ hirnev: 20, eszkozok: ['drotvago'] }), 'TT-201');
  let r = hibazik(a, 2); a = r.allas;
  const f = a.munka; a = S.probalkozas(a, { pontIndex: 0, nyitas: f.nyitas, proba: f.proba, siker: true }).allas;
  is(a.munka.gyanu, 50); is(a.munka.kesz, 1);
  a = hibazik(a, 2).allas; is(a.munka.gyanu, 100); ok(S.riasztas(a));
});

Deno.test('GYA-08 – új munka 0 gyanúval indul', () => {
  let a = elfogad(allas(), 'TT-101');
  a = hibazik(a, 3).allas;
  while (a.munka) a = teljesit(a).allas;
  is(elfogad(a, 'TT-102').munka.gyanu, 0);
});

/** Riasztás kiváltása az aktuális pontnál (kapucnis, normál pont: 4 hiba). */
const riaszt = (a, n = 4) => { const r = hibazik(a, n); ok(S.riasztas(r.allas)); return r.allas; };
const teljesitN = (a, n) => { for (let i = 0; i < n; i++) a = teljesit(a).allas; return a; };

Deno.test('GYA-09 – 5. fok, Vitrin kész, riasztás a Felvételeknél → menekülés: 30 000 Ft, 25 hírnév, Kész', () => {
  let a = elfogad(fokra(5, { penz: 0, eszkozok: ['fenykepes-tabla', 'hackerlaptop', 'drotvago'] }), 'TT-501');
  a = teljesitN(a, 4); // Riasztó, Zár, Kamera, Vitrin
  a = riaszt(a);
  is(S.nyitottPont(a), 5);
  const b = teljesit(a).allas;
  eq([b.penz, b.hirnev - 170], [30000, 25]); ok(b.keszek.includes('TT-501')); is(b.munka, null);
});

Deno.test('GYA-10 – 6. fok, Széf kész, riasztás → menekülés: 100 000 Ft, 40 hírnév', () => {
  let a = elfogad(fokra(6, { penz: 0, eszkozok: ['fenykepes-tabla', 'hackerlaptop', 'drotvago', 'sztetoszkop'] }), 'TT-601');
  a = teljesitN(a, 4); // Riasztó, Zár, Kamerák, Széf
  a = riaszt(a);
  const b = teljesit(a).allas;
  eq([b.penz, b.hirnev - 270], [100000, 40]); ok(b.keszek.includes('TT-601'));
});

Deno.test('GYA-11 / GYA-12 – riasztás a zsákmány előtt: csak a menekülés nyitott, utána nincs jutalom, a ticket vissza', () => {
  let a = elfogad(fokra(4, { penz: 3000, hirnev: 100 }), 'TT-401');
  a = teljesitN(a, 1);            // Hátsó ajtó
  a = riaszt(a);                  // Kamera állkép
  is(S.nyitottPont(a), 3);
  const pn = S.pontNezet(a);
  eq(pn.map(p => p.allapot), ['kesz', 'zart', 'zart', 'nyitott']);
  is(pn[2].ok, 'riasztas');
  is(S.pontNyit(a, 2).hiba, 'zart');
  const b = teljesit(a).allas;
  eq([b.penz, b.hirnev], [3000, 100]); ok(!b.keszek.includes('TT-401')); is(b.munka, null);
  is(S.ticketNezet(b, 'TT-401').elfogadhato, true);
});

Deno.test('GYA-13 – riasztás magánál a zsákmány-pontnál (Bekötés): nincs jutalom', () => {
  let a = elfogad(allas(), 'TT-101');
  a = teljesitN(a, 1); a = riaszt(a);
  const b = teljesit(a).allas;
  eq([b.penz, b.hirnev], [3000, 0]); eq(b.keszek, []);
});

Deno.test('GYA-14 / K5 – újrafelvett 5. fok + riasztás a zsákmány után: 15 000 Ft, 13 hírnév', () => {
  let a = elfogad(fokra(5, { penz: 0, keszek: ['TT-501'], eszkozok: ['fenykepes-tabla', 'hackerlaptop', 'drotvago'] }), 'TT-501');
  a = teljesitN(a, 4); a = riaszt(a);
  const b = teljesit(a).allas;
  eq([b.penz, b.hirnev - 170], [15000, 13]);
});

Deno.test('GYA-19 / K4 – riasztás alatt nem lehet feladni', () => {
  const a = riaszt(elfogad(allas(), 'TT-101'));
  const r = S.feladom(a); is(r.hiba, 'riasztas'); eq(r.allas, a);
});

Deno.test('TIC-16 / TIC-17 / K4 – Feladom: vissza az Új munkák közé, semmi nem változik; újrafelvételnél 0 gyanú, új mag', () => {
  let a = elfogad(allas(), 'TT-101');
  const mag1 = a.munka.mag;
  a = teljesitN(a, 1); a = hibazik(a, 2).allas; is(a.munka.gyanu, 50);
  const b = S.feladom(a).allas;
  is(b.munka, null); eq([b.penz, b.hirnev, b.eszkozok], [3000, 0, []]);
  const c = elfogad(b, 'TT-101');
  is(c.munka.kesz, 0); is(c.munka.gyanu, 0); ne(c.munka.mag, mag1);
});

// ---------- Sorrend, eszközök a pontokon ----------

Deno.test('HEL-07 – rossz sorrend: a pont zárt, megnevezi az előzőt; gyanú és állapot nem változik', () => {
  const a = elfogad(allas({ hirnev: 20 }), 'TT-201');
  const pn = S.pontNezet(a);
  is(pn[3].allapot, 'zart'); is(pn[3].ok, 'sorrend'); is(pn[3].elobb, 'Riasztó');
  is(pn[1].elobb, 'Riasztó');
  const r = S.pontNyit(a, 3); is(r.hiba, 'zart'); eq(r.allas, a);
});

Deno.test('HEL-09 – kész pont nem nyitható újra', () => {
  const a = teljesitN(elfogad(allas(), 'TT-101'), 1);
  is(S.pontNyit(a, 0).hiba, 'zart');
});

Deno.test('HEL-11 – 5. fok: Vitrin kész, Felvételek nem → a menekülés zárt', () => {
  const a = teljesitN(elfogad(fokra(5), 'TT-501'), 4);
  is(S.pontNezet(a)[5].allapot, 'zart'); is(S.pontNezet(a)[5].elobb, 'Felvételek törlése');
});

Deno.test('ESZ-01 – „eszköz nélkül is” pontok: eszköz nélkül eggyel nehezebb (Zár, Bekötés, Kassza, lámpás menekülés)', () => {
  const fokozat = (a, id, idx) => { let b = elfogad(a, id); b = teljesitN(b, idx); return S.pontNezet(b)[idx].fokozat; };
  is(fokozat(allas(), 'TT-101', 0), 1); is(fokozat(allas({ eszkozok: ['zarfeltoro'] }), 'TT-101', 0), 0);
  is(fokozat(allas(), 'TT-101', 1), 1); is(fokozat(allas({ eszkozok: ['bekotokabel'] }), 'TT-101', 1), 0);
  is(fokozat(fokra(4), 'TT-401', 2), 2); is(fokozat(fokra(4, { eszkozok: ['fenykepes-tabla', 'sztetoszkop'] }), 'TT-401', 2), 1);
  is(fokozat(fokra(3, { eszkozok: ['jelzavaro', 'drotvago'] }), 'TT-301', 4), 2);
  is(fokozat(fokra(3, { eszkozok: ['jelzavaro', 'drotvago', 'forgalomiranyito'] }), 'TT-301', 4), 1);
});

Deno.test('MIN-11 – magasabb fokon a kiinduló fokozat nem könnyebb (Zár alap eszközzel)', () => {
  const zar = (fok, idx) => { let b = elfogad(fokra(fok, { eszkozok: [...(ALAP_ESZK[fok] ?? []), 'zarfeltoro', 'drotvago'] }), elso(fok)); b = teljesitN(b, idx); return S.pontNezet(b)[idx].fokozat; };
  const sor = [zar(1, 0), zar(2, 1), zar(3, 2), zar(5, 1), zar(6, 1)];
  for (let i = 1; i < sor.length; i++) ok(sor[i] >= sor[i - 1], JSON.stringify(sor));
  ok(sor.at(-1) > sor[0]);
});

Deno.test('ESZ-03 – kötelező pont eszköz nélkül (manipulált állás): zárt „Kell: Jelzavaró”, Feladom működik', () => {
  let a = elfogad(fokra(3, { eszkozok: ['jelzavaro', 'drotvago'] }), 'TT-301');
  a = teljesitN(a, 1);
  a = { ...a, eszkozok: ['drotvago'] };
  const p = S.pontNezet(a)[1];
  is(p.allapot, 'zart'); is(p.ok, 'eszkoz'); is(p.kell, 'jelzavaro');
  is(S.pontNyit(a, 1).hiba, 'zart');
  is(S.feladom(a).allas.munka, null);
});

Deno.test('ESZ-04 / ESZ-06 / K3 – alap eszköz: normál fokozat kézzel; profi: automata, „Kézzel csinálom” az alap fokozatával', () => {
  const a = elfogad(allas({ eszkozok: ['zarfeltoro'] }), 'TT-101');
  const p = S.pontNezet(a)[0]; is(p.fokozat, 0); is(p.automata, false);
  const b = elfogad(allas({ eszkozok: ['elektronikus-zarnyito'] }), 'TT-101');
  const q = S.pontNezet(b)[0]; is(q.automata, true); is(q.fokozat, 0);
  is(S.pontNyit(b, 0).futas.automata, true);
  const k = S.pontNyit(b, 0, { kezzel: true }).futas; is(k.automata, false); is(k.fokozat, 0);
});

Deno.test('ESZ-08 – a Sztetoszkóp a Kasszánál és a Széfnél is hat', () => {
  const kassza = teljesitN(elfogad(fokra(4, { eszkozok: ['fenykepes-tabla', 'sztetoszkop'] }), 'TT-401'), 2);
  is(S.pontNezet(kassza)[2].fokozat, 1);
  const szef = teljesitN(elfogad(fokra(6, { eszkozok: ['fenykepes-tabla', 'hackerlaptop', 'drotvago', 'sztetoszkop'] }), 'TT-601'), 3);
  is(S.pontNezet(szef)[3].fokozat, 2); is(S.pontNezet(szef)[3].gyanuSzorzo, 1);
  const robot = teljesitN(elfogad(fokra(6, { eszkozok: ['fenykepes-tabla', 'hackerlaptop', 'drotvago', 'szeffuro-robot'] }), 'TT-601'), 3);
  is(S.pontNezet(robot)[3].automata, true);
});

// ---------- Könnyítés, feladvány-mag, idempotencia ----------

Deno.test('MIN-12 – 2 hiba után ugyanaz a feladvány; 3 után eggyel könnyebb, új mag; a legkönnyebb alá nem megy', () => {
  let a = elfogad(fokra(5, { eszkozok: ['fenykepes-tabla', 'hackerlaptop', 'drotvago'] }), 'TT-501');
  const { allas: b, futas } = nyit(a);
  is(futas.fokozat, 2);
  let r = probal(b, futas, false); eq([r.kovetkezo.fokozat, r.kovetkezo.mag], [2, futas.mag]);
  r = probal(r.allas, futas, false); eq([r.kovetkezo.fokozat, r.kovetkezo.mag], [2, futas.mag]);
  r = probal(r.allas, futas, false); is(r.kovetkezo.fokozat, 1); ne(r.kovetkezo.mag, futas.mag);
  // legkönnyebb fokozaton (1. fok, alap eszközzel 0) 3 hiba után is 0
  const c = elfogad(allas({ eszkozok: ['zarfeltoro'], ruhak: ['kapucnis', 'takarito'], ruha: 'takarito' }), 'TT-101');
  const n = nyit(c); let q = { allas: n.allas };
  for (let k = 0; k < 3; k++) q = probal(q.allas, n.futas, false);
  is(q.kovetkezo.fokozat, 0);
});

Deno.test('MIN-17 / K6 – lámpás menekülés hibája: gyanú nem nő, minden hiba után könnyebb (0 alá nem), a ticket nem bukik', () => {
  let a = elfogad(fokra(3, { eszkozok: ['jelzavaro', 'drotvago'] }), 'TT-301');
  a = teljesitN(a, 4);
  const { allas: b, futas } = nyit(a);
  is(futas.fokozat, 2);
  let r = { allas: b }; const fok = [];
  for (let k = 0; k < 5; k++) { r = probal(r.allas, futas, false); fok.push(r.kovetkezo.fokozat); is(r.allas.munka.gyanu, 0); ok(r.kovetkezo.folytat); }
  eq(fok, [1, 0, 0, 0, 0]);
  const v = probal(r.allas, futas, true).allas; ok(v.keszek.includes('TT-301'));
});

Deno.test('R19 – elavult vagy kettős próbálkozás-jelzés nem változtat állapotot', () => {
  const a = elfogad(allas(), 'TT-101');
  const { allas: b, futas } = nyit(a);
  const r1 = probal(b, futas, true); is(r1.allas.munka.kesz, 1);
  const r2 = probal(r1.allas, futas, true); is(r2.hiba, 'elavult'); eq(r2.allas, r1.allas);
  // régi futás egy újranyitott pontnál
  const { allas: c, futas: f2 } = nyit(r1.allas);
  const r3 = probal(c, { ...f2, nyitas: f2.nyitas - 1 }, false); is(r3.hiba, 'elavult'); eq(r3.allas, c);
  // munka nélkül
  is(S.probalkozas(allas(), { pontIndex: 0, nyitas: 1, proba: 0, siker: true }).hiba, 'nincsMunka');
});

Deno.test('R19 (2. kör) – ugyanaz a hibajelzés kétszer kézbesítve egyszer növeli a gyanút', () => {
  const a = elfogad(allas(), 'TT-101');
  const { allas: b, futas } = nyit(a);
  const jel = { pontIndex: futas.pontIndex, nyitas: futas.nyitas, proba: futas.proba, siker: false };
  const r1 = S.probalkozas(b, jel); is(r1.allas.munka.gyanu, 25); is(r1.kovetkezo.proba, futas.proba + 1);
  const r2 = S.probalkozas(r1.allas, jel); is(r2.hiba, 'elavult'); eq(r2.allas, r1.allas);
});

Deno.test('Korlát – pénz és hírnév 10⁹-nél vágva az átmenetekben is', () => {
  const b = vegigJatsz(allas({ penz: 1e9 - 1000, hirnev: 1e9 - 5, keszek: [] }), 'TT-101').allas;
  is(b.penz, 1e9); is(b.hirnev, 1e9);
});

Deno.test('Feladvány-mag – ugyanabból az állapotból ugyanaz, újranyitáskor új (MIN-09 logikai fele)', () => {
  const a = elfogad(allas(), 'TT-101');
  const f1 = S.pontNyit(a, 0).futas, f1b = S.pontNyit(a, 0).futas;
  eq(f1, f1b);
  const f2 = S.pontNyit(S.pontNyit(a, 0).allas, 0).futas;
  ne(f2.mag, f1.mag); is(f2.nyitas, f1.nyitas + 1);
});

Deno.test('Menekülőautó – a futás opciói a kiválasztott autó lámpaidejét adják (BOL-14 logikai fele)', () => {
  let a = elfogad(fokra(3, { eszkozok: ['jelzavaro', 'drotvago'], autok: ['kombi', 'kisauto'], auto: 'kisauto' }), 'TT-301');
  a = teljesitN(a, 4);
  is(nyit(a).futas.opciok.lampaIdo, 1.3);
});

Deno.test('IDO-09 – riasztás zsákmány előtt, majd két siker: 3 000 → 5 000 → 6 000 Ft, pontosan 2 jóváírás', () => {
  let a = S.ujAllas(1);
  a = riaszt(elfogad(a, 'TT-101')); a = teljesit(a).allas;
  eq([a.penz, a.hirnev], [3000, 0]);
  a = vegigJatsz(a, 'TT-101').allas; eq([a.penz, a.hirnev], [5000, 10]);
  a = vegigJatsz(a, 'TT-101').allas; eq([a.penz, a.hirnev], [6000, 15]);
});

Deno.test('IDO-10 – riasztás a Vitrin után (fél), majd újrafelvett siker (fél): összesen +60 000 Ft, +50 hírnév', () => {
  const kezd = fokra(5, { penz: 0, eszkozok: ['fenykepes-tabla', 'hackerlaptop', 'drotvago'] });
  let a = elfogad(kezd, 'TT-501'); a = teljesitN(a, 4); a = riaszt(a); a = teljesit(a).allas;
  a = vegigJatsz(a, 'TT-501').allas;
  eq([a.penz, a.hirnev - kezd.hirnev], [60000, 50]);
});

Deno.test('IDO-05 – a befejezés kétszer jelezve is egyszer fizet', () => {
  let a = teljesitN(elfogad(allas(), 'TT-101'), 2);
  const { allas: b, futas } = nyit(a);
  const r1 = probal(b, futas, true), r2 = probal(r1.allas, futas, true);
  is(r1.allas.penz, 5000); is(r2.hiba, 'nincsMunka'); is(r2.allas.penz, 5000);
});

// ---------- Bolt, ruhatár, garázs ----------

Deno.test('BOL-03/04/05/06/07 – vásárlás, pontos összeg, hiány kiírása, már megvett tétel', () => {
  let r = S.vasarol(allas({ penz: 3000 }), 'zarfeltoro'); is(r.allas.penz, 1500); ok(r.allas.eszkozok.includes('zarfeltoro'));
  r = S.vasarol(allas({ penz: 3000 }), 'drotvago'); is(r.allas.penz, 0);
  const a = allas({ penz: 2500 });
  r = S.vasarol(a, 'drotvago'); is(r.hiba, 'nincsPenz'); is(r.hiany, 500); eq(r.allas, a);
  r = S.vasarol(allas({ penz: 3000 }), 'szeffuro-robot'); is(r.hiany, 97000);
  const b = allas({ penz: 5000, eszkozok: ['drotvago'] });
  r = S.vasarol(b, 'drotvago'); is(r.hiba, 'megvan'); eq(r.allas, b);
  is(S.boltNezet(allas({ penz: 2500 }), 'drotvago').hiany, 500);
});

Deno.test('BOL-08 – dupla vásárlás egyszer von le', () => {
  const a = S.vasarol(allas({ penz: 3000 }), 'zarfeltoro').allas;
  const r = S.vasarol(a, 'zarfeltoro'); is(r.hiba, 'megvan'); is(r.allas.penz, 1500);
});

Deno.test('BOL-11 / BOL-16 / BOL-18 – ruha és autó csak megvéve; profi alap nélkül is megvehető (K3)', () => {
  let a = S.vasarol(allas({ penz: 4000 }), 'bohoc').allas; is(a.penz, 0);
  a = S.felvesz(a, 'bohoc').allas; is(a.ruha, 'bohoc');
  const r = S.felvesz(a, 'postas'); is(r.hiba, 'nincsMeg'); eq(r.allas, a);
  is(S.valaszt(a, 'sportkocsi').hiba, 'nincsMeg');
  const b = S.vasarol(allas({ penz: 20000 }), 'kisauto').allas; is(S.valaszt(b, 'kisauto').allas.auto, 'kisauto');
  is(S.vasarol(allas({ penz: 25000 }), 'elektronikus-zarnyito').hiba, undefined);
  is(S.vasarol(allas({ penz: 99999 }), 'ismeretlen').hiba, 'ismeretlen');
});

Deno.test('Átmenetek nem módosítják a bemenő állást (tisztaság)', () => {
  const a = allas({ penz: 5000 });
  const masolat = JSON.parse(JSON.stringify(a));
  S.vasarol(a, 'drotvago'); S.elfogad(a, 'TT-101');
  eq(a, masolat);
  void MIND_ALAP; void MIND_PROFI;
});
