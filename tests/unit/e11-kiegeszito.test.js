// E11 – kiegészítés a koordinátori pontosításra (interfeszek.md „E11 – pontosítás a tesztíró kérdéseire”): n = k + z (JELE-04 / JELE-10 z > 0),
// szövegfüggvények (tippSzoveg, UJ_CSILLAG_FEJLEC, KIHIVAS, jelentesMondatok), régi v2 munka kihivas nélkül, a külső-URL forráskeresés kiterjesztése.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { szerializal, betolt } from '../../src/mentes.js';
import { HELYSZIN_NEV, ESZKOZ_NEV } from '../../src/szoveg-tervezet.js';
import { allasM, allasN, MA, jatekH, vegigJatszik } from './_e6.js';
import { haladas } from './_motivacio.js';
import { kommentNelkul, SRC } from './_e8.js';
import { jelentesModul, szovegTerv } from './_e11.js';

const mai = async (adat, h, most) => (await jelentesModul('maiJelentes')).maiJelentes(adat, h, most);

// ---------- n = k + z ----------

Deno.test('JELE-10 (egység): n = k + z – a Feladommal zárt utolsó küldetés is beleszámít; mondat: „Ma 5 küldetést fejeztél be.”', async () => {
  const { jelentesMondatok } = await szovegTerv('jelentesMondatok');
  const jel = await mai({ napi: { [MA]: [4, 100, 1] } }, haladas(), new Date(2026, 11, 14, 10).getTime());
  eq(jel, { n: 5, m: 0 });
  eq(jelentesMondatok(jel), ['Ma 5 küldetést fejeztél be.']);
  eq(await mai({ napi: { [MA]: [0, 0, 1] } }, haladas(), new Date(2026, 11, 14, 10).getTime()), { n: 1, m: 0 });
});

Deno.test('JELE-10 (jatek): korlát 5, ma 3 – (e) a nem utolsó Feladom nem számít (n = 3); (f) az 5. elfogadott („utolsó”) Feladommal is számít (n = 5)', async () => {
  const h = await jatekH({ adat: { korlat: { mod: 'db', ertek: 5, nap: '2026-12-01' }, napi: { [MA]: [3, 0, 0] } } });
  const e = h.j.elfogad('TT-102');
  ok(!e.hiba, e.hiba); is(e.utolso, false);
  h.j.feladom();
  is((await mai(h.adat(), h.allas(), h.ora.t)).n, 3, '(e)');
  h.j.elfogad('TT-101'); vegigJatszik(h.j);
  is((await mai(h.adat(), h.allas(), h.ora.t)).n, 4);
  const u = h.j.elfogad('TT-102');
  ok(!u.hiba, u.hiba); is(u.utolso, true);
  h.j.feladom();
  is(h.adat().napi[MA][2], 1, 'a Feladommal zárt utolsó a z oszlopban');
  is((await mai(h.adat(), h.allas(), h.ora.t)).n, 5, '(f)');
});

Deno.test('JELE-04 (jatek): percalapú korlát (10 perc), ma 0 küldetés, kulcsminta-számláló 4 – zár kézi siker (5. → bronz, mai dátum), Feladom (nem számít), a játékidő eléri a 10 percet → lezáró; n = 0, m = 1: „1 új jelvényt szereztél.”', async () => {
  const { jelentesMondatok } = await szovegTerv('jelentesMondatok');
  const h = await jatekH({ allas: allasM('TT-101', {}, { szamlalok: { kulcsminta: 4 }, eszkozok: ['zarfeltoro'] }), adat: { korlat: { mod: 'perc', ertek: 10, nap: '2026-12-01' } } });
  const n = h.j.pontNyit(0, { kezzel: true });
  const p = h.j.probalkozas({ pontIndex: n.futas.pontIndex, nyitas: n.futas.nyitas, proba: n.futas.proba, siker: true });
  ok(!p.hiba, p.hiba);
  is(h.allas().jelvenyek['kulcsminta-bronz'], MA);
  const f = h.j.feladom();
  ok(!f.hiba, f.hiba);
  for (let i = 0; i < 130; i++) { h.ora.t += 5000; h.j.utem(); }
  is(h.j.lezaroAllapot(), true, 'a perc-korlát elérése után lezáró képernyő');
  is(h.adat().napi[MA][0] + h.adat().napi[MA][2], 0, 'napi szám 0 (percalapú korlátnál a Feladom nem számít)');
  const jel = await mai(h.adat(), h.allas(), h.ora.t);
  eq(jel, { n: 0, m: 1 });
  eq(jelentesMondatok(jel), ['1 új jelvényt szereztél.']);
});

// ---------- szövegfüggvények ----------

Deno.test('TIPP-02/04/06/10 (K1): tippSzoveg(sor) – „Itt találkozol vele: <helyszín>”, „… – a(z) N. szinten nyílik” (az 5.-nél „az”, különben „a”), „… – kell hozzá: <eszköz>”', async () => {
  const { tippSzoveg } = await szovegTerv('tippSzoveg');
  const sor = (valtozat, fok, eszkoz = null) => ({ tipus: 'kulcsminta', valtozat, fok, eszkoz, kuldetes: valtozat === 'itt' ? `TT-${fok}01` : null });
  for (const fok of [1, 2, 3, 4, 5, 6]) is(tippSzoveg(sor('itt', fok)), `Itt találkozol vele: ${HELYSZIN_NEV[fok]}`, `itt ${fok}`);
  for (const [fok, nevelo] of [[2, 'a'], [3, 'a'], [4, 'a'], [5, 'az'], [6, 'a']]) {
    is(tippSzoveg(sor('szinten', fok)), `Itt találkozol vele: ${HELYSZIN_NEV[fok]} – ${nevelo} ${fok}. szinten nyílik`, `szinten ${fok}`);
  }
  is(tippSzoveg(sor('kell', 3, 'jelzavaro')), `Itt találkozol vele: ${HELYSZIN_NEV[3]} – kell hozzá: ${ESZKOZ_NEV.jelzavaro}`);
  is(tippSzoveg(sor('kell', 5, 'fenykepes-tabla')), `Itt találkozol vele: ${HELYSZIN_NEV[5]} – kell hozzá: ${ESZKOZ_NEV['fenykepes-tabla']}`);
  ok(!/undefined|null|NaN/.test(tippSzoveg(sor('kell', 5, 'hackerlaptop'))));
});

Deno.test('CSIL / KIH / JELE (szövegek): UJ_CSILLAG_FEJLEC, KIHIVAS.cim / figyelmeztetes, jelentesMondatok string-tömb', async () => {
  const { UJ_CSILLAG_FEJLEC, KIHIVAS, jelentesMondatok } = await szovegTerv('UJ_CSILLAG_FEJLEC', 'KIHIVAS', 'jelentesMondatok');
  is(UJ_CSILLAG_FEJLEC, 'Új csillag!');
  eq(KIHIVAS, { cim: 'Nagy kihívás', figyelmeztetes: 'Nehezebb lesz, és a hiba itt is gyanús.' });
  const m = jelentesMondatok({ n: 1, m: 2 });
  ok(Array.isArray(m) && m.every(x => typeof x === 'string'));
  eq(m, ['Ma 1 küldetést fejeztél be.', '2 új jelvényt szereztél.']);
});

// ---------- régi v2 munka kihivas nélkül ----------

Deno.test('KIH-18 (K2): régi v2 munka `kihivas` nélkül → false, javított-jelzés nélkül, ép; "igen", 1, 0, null → false + `munka.kihivas`; a `kihivas` a munka kulcslista végén', () => {
  const a = allasM('TT-301', { kesz: 1, gyanu: 40, eltolas: 1, kihivas: false }, { hirnev: 50 });
  const o = JSON.parse(szerializal(a));
  delete o.munka.kihivas;
  const r = betolt(JSON.stringify(o), { ujMag: 1 });
  is(r.allas.munka.kihivas, false);
  ok(!r.javitottMezok.some(m => m.startsWith('munka.kihivas')), `javitottMezok: ${r.javitottMezok}`);
  is(r.forras, 'ep');
  for (const ertek of ['igen', 1, 0, null]) {
    const p = JSON.parse(szerializal(a)); p.munka.kihivas = ertek;
    const x = betolt(JSON.stringify(p), { ujMag: 1 });
    is(x.allas.munka.kihivas, false, JSON.stringify(ertek));
    ok(x.javitottMezok.includes('munka.kihivas'), JSON.stringify(ertek));
  }
  const kulcsok = Object.keys(JSON.parse(szerializal({ ...a, munka: { ...a.munka, kihivas: true } })).munka);
  is(kulcsok.at(-1), 'kihivas');
});

// ---------- Mellék (E8b review S4): külső URL a rajzok.js és ikonok.js fájlokban is ----------

Deno.test('E8b-forras (Mellék): nincs külső kép- / hálózati URL a ui/rajzok.js és ui/ikonok.js fájlban sem (csak az SVG névtér megengedett)', () => {
  const talalat = [];
  for (const f of ['ui/motivacio-ui.js', 'ui/app.css', 'jelvenyfal.js', 'ui/rajzok.js', 'ui/ikonok.js']) {
    const s = kommentNelkul(Deno.readTextFileSync(`${SRC}${f}`)).replace(/http:\/\/www\.w3\.org\/\d{4}\/(svg|xlink)/g, '');
    for (const m of s.matchAll(/https?:\/\/[^\s'"`)]*|url\(\s*['"]?\/\/[^\s)]*|\bfetch\s*\(|new\s+Image\s*\(|<img\b[^>]*\bsrc\s*=\s*['"]https?:/g)) talalat.push(`${f}: ${m[0]}`);
  }
  eq(talalat, []);
});
