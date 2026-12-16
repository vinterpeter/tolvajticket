// E8 – src/szoveg-tervezet.js (ideiglenes szövegforrás): JELVENY_SZOVEG (JEL-15), JELENET_SZOVEG (TOR-01 szövegrésze), KEPESSEG (CSI),
// TIPUS_NEV, FELIRAT, celSzoveg (CEL-01/03/06/10/11/13/15/17/18/19 szövege), KNY-01 és a terv 7. pontjának tiltólistája.
// Az elvárt szövegek KÉZZEL, a szovegjegyzek-tervezet.md-ből (tests/unit/_e8-szoveg.js), nem a kódból.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { JELVENY_IDK } from '../../src/data/jelvenyek.js';
import { SZINTKUSZOB } from '../../src/data/szamok.js';
import { TICKETEK } from '../../src/data/tickets.js';
import { motivacio, haladas } from './_motivacio.js';
import { szovegModul, szovegek, deepFreeze, NBSP } from './_e8.js';
import { ELVART_JELVENY, ELVART_JELENET, ELVART_KEPESSEG, ELVART_TIPUS_NEV, ESZKOZ_NEV, HELYSZIN_NEV, ELVART_FELIRAT } from './_e8-szoveg.js';

const norm = s => s.normalize('NFC').toLowerCase().replace(/[­​‌‍⁠﻿]/g, '');
const fokJegyek = fok => TICKETEK.filter(t => t.fok === fok).map(t => t.id);
const jelv = ids => Object.fromEntries(ids.map(id => [id, 'korabban']));
const mind = n => JELVENY_IDK.slice(0, n);
const TABLA_LAPTOP = ['fenykepes-tabla', 'hackerlaptop'];
const celSav = async h => (await motivacio('celSav')).celSav(deepFreeze(structuredClone(h)));

// ---------- JEL-15 ----------

Deno.test('JEL-15: a JELVENY_SZOVEG pontosan a 37 JELVENY_IDK id-jét tartalmazza, mindegyik nem üres név + feltétel', async () => {
  const { JELVENY_SZOVEG } = await szovegModul('JELVENY_SZOVEG');
  is(JELVENY_IDK.length, 37);
  eq(Object.keys(JELVENY_SZOVEG).sort(), [...JELVENY_IDK].sort());
  for (const id of JELVENY_IDK) {
    const j = JELVENY_SZOVEG[id];
    ok(typeof j?.nev === 'string' && j.nev.trim().length > 0, `${id}: nev`);
    ok(typeof j?.feltetel === 'string' && j.feltetel.trim().length > 0, `${id}: feltetel`);
  }
  is(new Set(JELVENY_IDK.map(id => JELVENY_SZOVEG[id].nev)).size, 37, 'a 37 név különböző');
});

Deno.test('JEL-15: néhány jelvény neve és feltétele szó szerint a tervezet 5. pontjából', async () => {
  const { JELVENY_SZOVEG: J } = await szovegModul('JELVENY_SZOVEG');
  eq(J['kulcsminta-bronz'], { nev: 'Zármester – bronz', feltetel: 'Oldj meg 5 zárat kézzel.' });
  eq(J['robot-arany'], { nev: 'GPS-pilóta – arany', feltetel: 'Oldj meg egy nehéz GPS-feladványt kézzel.' });
  eq(J['aramkor-ezust'], { nev: 'Áramkör-zseni – ezüst', feltetel: 'Kapcsolj ki 15 riasztót kézzel.' });
  eq(J['kodfejto-bronz'], { nev: 'Kódfejtő – bronz', feltetel: 'Fejts meg 5 kódot kézzel.' });
  eq(J['zoldhullam-arany'], { nev: 'Zöldhullám-sofőr – arany', feltetel: 'Oldj meg egy nehéz lámpás menekülést kézzel.' });
  eq(J['teljesitve-1'], { nev: 'Rozsdás bandakocsi – teljesítve', feltetel: 'Szerezz vissza egy kincset a rozsdás bandakocsiból.' });
  eq(J['eszrevetlen-4'], { nev: 'Fedőbolt – észrevétlen', feltetel: 'Szerezz vissza egy kincset a Fedőboltból úgy, hogy nem szól a riasztó.' });
  eq(J['eszrevetlen-6'], { nev: 'Régi bankfiók – észrevétlen', feltetel: 'Szerezz vissza egy kincset a régi bankfiókból úgy, hogy nem szól a riasztó.' });
  eq(J.finale, { nev: 'Finálé', feltetel: 'Nézd meg a finálét: szerezz vissza egy kincset a régi bankfiókból.' });
});

Deno.test('JEL-15: mind a 37 jelvény neve és feltétele szó szerint a tervezet 5. pontjából (id-nként)', async () => {
  const { JELVENY_SZOVEG } = await szovegModul('JELVENY_SZOVEG');
  for (const id of JELVENY_IDK) eq(JELVENY_SZOVEG[id], ELVART_JELVENY[id], id);
});

// ---------- TOR-01 szövegrésze ----------

Deno.test('TOR-01: a JELENET_SZOVEG a 10 jelenetet tartalmazza, mindegyik cím + 1–4 nem üres mondat', async () => {
  const { JELENET_SZOVEG } = await szovegModul('JELENET_SZOVEG');
  eq(Object.keys(JELENET_SZOVEG).sort(), Object.keys(ELVART_JELENET).sort());
  for (const [id, j] of Object.entries(JELENET_SZOVEG)) {
    ok(typeof j.cim === 'string' && j.cim.length > 0, `${id}: cim`);
    ok(Array.isArray(j.mondatok) && j.mondatok.length >= 1 && j.mondatok.length <= 4, `${id}: 1–4 mondat (${j.mondatok?.length})`);
    ok(j.mondatok.every(m => typeof m === 'string' && m.trim().length > 0), `${id}: nem üres mondatok`);
  }
});

Deno.test('TOR-01: a jelenetek címe és mondatai szó szerint a tervezet 4. pontjából és a 7.2 jelenetcímekből', async () => {
  const { JELENET_SZOVEG } = await szovegModul('JELENET_SZOVEG');
  for (const [id, v] of Object.entries(ELVART_JELENET)) eq(JELENET_SZOVEG[id], v, id);
});

Deno.test('TOR-01: az 1. szint nyitójelenete 4, a 2–6. szint 3, a finálé 4 mondat; az átállás 3 / 3 / 4', async () => {
  const { JELENET_SZOVEG: J } = await szovegModul('JELENET_SZOVEG');
  eq(['szint-1', 'szint-2', 'szint-3', 'szint-4', 'szint-5', 'szint-6', 'finale', 'atallas-jelvennyel', 'atallas-jelveny-nelkul', 'atallas-finale'].map(k => J[k].mondatok.length),
    [4, 3, 3, 3, 3, 3, 4, 3, 3, 4]);
});

// ---------- Fejlődésem ----------

Deno.test('CSI: a KEPESSEG a 8 feladványtípust tartalmazza: név, 4 fokozat-szöveg, gyakorlod (tervezet 6.2, szó szerint)', async () => {
  const { KEPESSEG } = await szovegModul('KEPESSEG');
  eq(Object.keys(KEPESSEG).sort(), Object.keys(ELVART_KEPESSEG).sort());
  for (const [t, v] of Object.entries(ELVART_KEPESSEG)) {
    is(KEPESSEG[t].fokozat.length, 4, `${t}: 4 fokozat`);
    eq(KEPESSEG[t].nev, v.nev, `${t}: nev`);
    eq(KEPESSEG[t].fokozat, v.fokozat, `${t}: fokozat`);
    eq(KEPESSEG[t].gyakorlod, v.gyakorlod, `${t}: gyakorlod`);
  }
});

Deno.test('SZN: a TIPUS_NEV a 8 típus szülői nézeti neve (7.2, szó szerint)', async () => {
  const { TIPUS_NEV } = await szovegModul('TIPUS_NEV');
  eq(Object.fromEntries(Object.keys(ELVART_TIPUS_NEV).map(t => [t, TIPUS_NEV[t]])), ELVART_TIPUS_NEV);
});

Deno.test('E8-felirat: a FELIRAT szöveg-levelei között ott van a 7.2 / 6.3 szerinti felületi szöveg (ünneplés, lezáró, szülői rész, törlés)', async () => {
  const { FELIRAT } = await szovegModul('FELIRAT');
  const level = new Set(szovegek(FELIRAT).map(s => s.trim()));
  const hiany = ELVART_FELIRAT.filter(s => !level.has(s));
  eq(hiany, [], 'a FELIRAT-ból hiányzó szövegek');
});

// ---------- celSzoveg ----------

/** celSzoveg a haladásból: celSav → celSzoveg. */
async function cel(h) {
  const { celSzoveg } = await szovegModul('celSzoveg');
  const r = await celSav(h);
  return { r, ...celSzoveg({ kiirtKulcs: r.kiirtKulcs, kimondottKulcs: r.kimondottKulcs, param: r.param }) };
}

const CEL = [
  ['CEL-01', haladas({ penz: 3000, hirnev: 0 }), 'Még 2 küldetés, és jön: Riasztós bandakocsi!', null],
  ['CEL-02', haladas({ hirnev: 10, keszek: ['TT-101'] }), 'Még 1 küldetés, és jön: Riasztós bandakocsi!', null],
  ['CEL-03', haladas({ hirnev: 245, eszkozok: TABLA_LAPTOP, keszek: fokJegyek(5) }), 'Még 1 küldetés, és jön: Régi bankfiók!', null],
  ['CEL-04', haladas({ hirnev: 20 }), 'Még 2 küldetés, és jön: Sportos bandakocsi!', null],
  ['CEL-06', haladas({ hirnev: 55, eszkozok: ['jelzavaro'] }), 'Még 2 küldetés, és jön: Fedőbolt!', null],
  ['CEL-08', haladas({ hirnev: 100, eszkozok: ['fenykepes-tabla'] }), 'Még 2 küldetés, és jön: Csillogó rejtekhely!', null],
  ['CEL-10', haladas({ hirnev: 60, penz: 9000 }), `Még 1${NBSP}000${NBSP}Ft, és megveheted: Jelzavaró!`, 'Gyűjts még, és megveheted: Jelzavaró!'],
  ['CEL-11 (10 000 Ft)', haladas({ hirnev: 60, penz: 10000 }), 'Megveheted a boltban: Jelzavaró!', null],
  ['CEL-11 (25 000 Ft)', haladas({ hirnev: 60, penz: 25000 }), 'Megveheted a boltban: Jelzavaró!', null],
  ['CEL-13 (a)', haladas({ hirnev: 170, penz: 3000 }), `Még 2${NBSP}000${NBSP}Ft, és megveheted: Fényképes tábla!`, 'Gyűjts még, és megveheted: Fényképes tábla!'],
  ['CEL-13 (b)', haladas({ hirnev: 170, penz: 3000, eszkozok: ['fenykepes-tabla'] }), `Még 17${NBSP}000${NBSP}Ft, és megveheted: Kémlaptop!`, 'Gyűjts még, és megveheted: Kémlaptop!'],
  ['CEL-15', haladas({ hirnev: 270, eszkozok: TABLA_LAPTOP }), 'Teljesíts egy bankfiók-küldetést: jön a finálé!', null],
  ['CEL-16', haladas({ hirnev: 300, penz: 1500 }), `Még 3${NBSP}500${NBSP}Ft, és megveheted: Fényképes tábla!`, 'Gyűjts még, és megveheted: Fényképes tábla!'],
  ['CEL-17', haladas({ hirnev: 270, eszkozok: TABLA_LAPTOP, jelvenyek: jelv([...mind(6), 'finale']) }), 'Még 30 jelvény a teljes falig!', null],
  ['CEL-18', haladas({ hirnev: 270, eszkozok: TABLA_LAPTOP, jelvenyek: jelv([...mind(35), 'finale']) }), 'Még 1 jelvény a teljes falig!', null],
  ['CEL-19', haladas({ hirnev: 270, eszkozok: TABLA_LAPTOP, jelvenyek: jelv(JELVENY_IDK) }), 'Minden jelvényt megszereztél!', null],
];
for (const [nev, h, kiirt, kimondott] of CEL) {
  Deno.test(`${nev}: a celSav kimenetéből a kiírt „${kiirt.replaceAll(NBSP, '␣')}” és a kimondott ${kimondott ? 'szám nélküli' : 'ugyanaz'} szöveg`, async () => {
    const r = await cel(h);
    is(r.kiirt, kiirt);
    is(r.kimondott, kimondott ?? kiirt);
  });
}

Deno.test('HNG-05: a kimondott (1)-es cél-mondat nem tartalmaz számot ("Gyűjts még, és megveheted: …!"), az összes pénzhiányos esetben', async () => {
  for (const penz of [0, 3000, 9999]) {
    const { kimondott, kiirt } = await cel(haladas({ hirnev: 60, penz }));
    ok(!/\d/.test(kimondott), `kimondott: ${kimondott}`);
    ok(/\d/.test(kiirt), `kiírt: ${kiirt}`);
  }
});

Deno.test('HNG-01: a cél-sáv (1) mindkét alakja mind a 16 eszközre, az új neveken (kézzel a 2.4 szerint)', async () => {
  const { celSzoveg } = await szovegModul('celSzoveg');
  for (const [id, nev] of Object.entries(ESZKOZ_NEV)) {
    const kell = celSzoveg({ kiirtKulcs: 'cel-1-kell', kimondottKulcs: 'cel-1-kell-szam-nelkul', param: { eszkoz: id, ar: 20000, hiany: 1000 } });
    is(kell.kiirt, `Még 1${NBSP}000${NBSP}Ft, és megveheted: ${nev}!`, id);
    is(kell.kimondott, `Gyűjts még, és megveheted: ${nev}!`, id);
    const bolt = celSzoveg({ kiirtKulcs: 'cel-1-bolt', kimondottKulcs: 'cel-1-bolt', param: { eszkoz: id, ar: 20000, hiany: 0 } });
    is(bolt.kiirt, `Megveheted a boltban: ${nev}!`, id);
    is(bolt.kimondott, `Megveheted a boltban: ${nev}!`, id);
  }
});

Deno.test('HNG-01: a cél-sáv (2): N = 1…4 × a 2–6. szint helyszíne (20 mondat); (4): N = 1…36', async () => {
  const { celSzoveg } = await szovegModul('celSzoveg');
  for (let helyszin = 2; helyszin <= 6; helyszin++) {
    for (let n = 1; n <= 4; n++) {
      const r = celSzoveg({ kiirtKulcs: 'cel-2', kimondottKulcs: 'cel-2', param: { n, helyszin } });
      is(r.kiirt, `Még ${n} küldetés, és jön: ${HELYSZIN_NEV[helyszin]}!`);
      is(r.kimondott, r.kiirt);
    }
  }
  for (let n = 1; n <= 36; n++) {
    const r = celSzoveg({ kiirtKulcs: 'cel-4', kimondottKulcs: 'cel-4', param: { hianyzo: n } });
    is(r.kiirt, `Még ${n} jelvény a teljes falig!`);
  }
});

// ---------- KNY-01 és a tiltólista ----------

/** A modul minden szövege: a konstansok szöveg-levelei + a celSzoveg minden alakja. */
async function mindenSzoveg() {
  const m = await szovegModul('JELVENY_SZOVEG', 'JELENET_SZOVEG', 'KEPESSEG', 'TIPUS_NEV', 'FELIRAT', 'celSzoveg');
  const ki = [...szovegek(m.JELVENY_SZOVEG), ...szovegek(m.JELENET_SZOVEG), ...szovegek(m.KEPESSEG), ...szovegek(m.TIPUS_NEV), ...szovegek(m.FELIRAT)];
  const kerd = (k, param) => { const r = m.celSzoveg({ kiirtKulcs: k[0], kimondottKulcs: k[1], param }); ki.push(r.kiirt, r.kimondott); };
  for (const eszkoz of Object.keys(ESZKOZ_NEV)) { kerd(['cel-1-kell', 'cel-1-kell-szam-nelkul'], { eszkoz, ar: 5000, hiany: 2000 }); kerd(['cel-1-bolt', 'cel-1-bolt'], { eszkoz, ar: 5000, hiany: 0 }); }
  for (let helyszin = 2; helyszin <= 6; helyszin++) for (let n = 1; n <= 4; n++) kerd(['cel-2', 'cel-2'], { n, helyszin });
  kerd(['cel-3', 'cel-3'], {});
  for (let hianyzo = 0; hianyzo <= 36; hianyzo++) kerd(hianyzo ? ['cel-4', 'cel-4'] : ['cel-4-teljes', 'cel-4-teljes'], { hianyzo });
  return ki;
}

Deno.test('E8-szoveg: a modul szövegeinek száma ésszerű (minden szöveg nem üres, a gyűjtés nem csalás)', async () => {
  const mind_ = await mindenSzoveg();
  ok(mind_.length > 300, `szövegek: ${mind_.length}`);
  ok(mind_.every(s => typeof s === 'string' && s.trim().length > 0), 'nem üres szövegek');
});

Deno.test('KNY-01: nincs „napi jutalom”, „sorozat”, „zsinórban”, „egymás után … nap”, „gyere vissza”, „hiányzol”, „ne hagyd”, „óra múlva”, „holnap kapsz”, „streak”, „bónusz”', async () => {
  const tiltott = [/napi jutalom/, /sorozat/, /zsinórban/, /egymás után.*nap/, /gyere vissza/, /hiányzol/, /ne hagyd/, /óra múlva/, /holnap kapsz/, /streak/, /bónusz/];
  const talalat = [];
  for (const s of await mindenSzoveg()) for (const t of tiltott) if (t.test(norm(s))) talalat.push(`${t}: ${s}`);
  eq(talalat, []);
});

Deno.test('KER-01 (a modul szövegeire): tolvajticket, ticket, tolvaj, rabl, rabol, betör, zsákmány, rendőr, vírus nincs; „munk…” sincs (KER-09)', async () => {
  const tiltott = ['tolvajticket', 'ticket', 'tolvaj', 'rabl', 'rabol', 'betör', 'zsákmány', 'rendőr', 'vírus', 'munk', 'fegyver', 'pisztoly', 'börtön', 'bilincs', 'megöl'];
  const talalat = [];
  for (const s of await mindenSzoveg()) for (const t of tiltott) if (norm(s).includes(t)) talalat.push(`${t}: ${s}`);
  eq(talalat, []);
});

Deno.test('KER-06: a „lop…” alakok csak a banda tettére állnak (a modulban legfeljebb az „ellopták”, alanya a Szarkák)', async () => {
  const lop = (await mindenSzoveg()).filter(s => /lop/.test(norm(s)));
  for (const s of lop) ok(/Szarkák ellopták/.test(s), `a „lop…” alanya nem a banda: ${s}`);
});
