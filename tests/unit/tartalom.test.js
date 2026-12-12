// E1 – tartalmi adatok a spec Játékszámai szerint. Az elvárt értékek a tesztesetekből, szó szerint (nem a szamok.js-ből).
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { TICKETEK } from '../../src/data/tickets.js';
import { ESZKOZOK, RUHAK, AUTOK } from '../../src/data/shop.js';
import { HELYSZINEK } from '../../src/data/helyszinek.js';
import { KEZDO_PENZ, SZINTKUSZOB, FOKOK, GYANU_MAX } from '../../src/data/szamok.js';

const nev = id => ESZKOZOK.find(e => e.id === id)?.nev;

Deno.test('TIC-02 – pontosan 18 ticket, fokonként 3, egyedi azonosító, fokon belül eltérő szöveg, megbízó, szín', () => {
  is(TICKETEK.length, 18);
  const ids = new Set(TICKETEK.map(t => t.id));
  is(ids.size, 18);
  for (const t of TICKETEK) ok(/^TT-\d{3}$/.test(t.id), t.id);
  for (let fok = 1; fok <= 6; fok++) {
    const f = TICKETEK.filter(t => t.fok === fok);
    is(f.length, 3, `fok ${fok}`);
    for (const k of ['cim', 'leiras', 'megbizo', 'szin']) is(new Set(f.map(t => t[k])).size, 3, `fok ${fok} ${k}`);
  }
});

Deno.test('TIC-01 (adat) – minden ticketnek van címe, megbízója, leírása', () => {
  for (const t of TICKETEK) for (const k of ['cim', 'megbizo', 'leiras']) ok(typeof t[k] === 'string' && t[k].length > 2, `${t.id}.${k}`);
});

Deno.test('TIC-03 (egység) – fokonkénti jutalom és hírnév', () => {
  const vart = { 1: [2000, 10], 2: [6000, 15], 3: [15000, 25], 4: [25000, 35], 5: [60000, 50], 6: [200000, 80] };
  for (const [fok, [ft, h]] of Object.entries(vart)) {
    eq([FOKOK[fok].jutalom, FOKOK[fok].hirnev], [ft, h], `fok ${fok}`);
  }
});

Deno.test('TIC-04 – a csillagok száma nem csökken a fokkal, az 1. fok a legkevesebb (K17: csillag = fok)', () => {
  for (let fok = 1; fok <= 6; fok++) is(FOKOK[fok].csillag, fok);
});

Deno.test('TIC-05 – kötelező eszközök fokonként', () => {
  const kotelezo = fok => [...new Set(HELYSZINEK[fok].pontok.filter(p => p.eszkozFajta === 'kotelezo').map(p => nev(p.alap)))].sort();
  eq(kotelezo(1), []);
  eq(kotelezo(2), []);
  eq(kotelezo(3), ['Jelzavaró']);
  eq(kotelezo(4), ['Fényképes tábla']);
  eq(kotelezo(5), ['Fényképes tábla', 'Hackerlaptop']);
  eq(kotelezo(6), ['Fényképes tábla', 'Hackerlaptop']);
  // K8: a „nagyon nehéz” pontok ajánlott eszköze
  const ajanlott = fok => HELYSZINEK[fok].pontok.filter(p => p.eszkozFajta === 'nagyonNehez').map(p => nev(p.alap));
  ok(ajanlott(2).includes('Drótvágó'));
  ok(ajanlott(6).includes('Sztetoszkóp'));
});

Deno.test('BOL-02 (egység) – árak a Játékszámok szerint', () => {
  const ar = n => ESZKOZOK.find(e => e.nev === n)?.ar;
  const vart = {
    'Zárfeltörő készlet': 1500, 'Bekötő kábelek': 1000, 'Drótvágó': 3000, 'Jelzavaró': 10000, 'Fényképes tábla': 5000,
    'Hackerlaptop': 20000, 'Sztetoszkóp': 8000, 'Forgalomirányító app': 15000,
    'Elektronikus zárnyitó': 25000, 'Kulcsmásoló szkenner': 20000, 'Riasztóhekker app': 40000, 'Műholdas zavaró': 60000,
    'Videóhurok-doboz': 50000, 'Vírusos pendrive': 80000, 'Széffúró robot': 100000, 'Zöldhullám-program': 70000,
  };
  for (const [n, a] of Object.entries(vart)) is(ar(n), a, n);
  is(ESZKOZOK.length, 16);
  eq(RUHAK.map(r => [r.nev, r.ar]), [['Fekete kapucnis', 0], ['Bohócjelmez', 4000], ['Postás-álca', 12000], ['Takarító-álca', 30000]]);
  eq(AUTOK.map(a => [a.nev, a.ar]), [['Rozsdás kombi', 0], ['Fürge kisautó', 20000], ['Sportkocsi', 90000]]);
  eq(RUHAK.map(r => r.gyanu), [25, 25, 20, 15]);
  eq(AUTOK.map(a => a.lampaIdo), [1.0, 1.3, 1.6]);
  eq(AUTOK.map(a => a.csillag), [1, 2, 3]);
  for (const t of [...ESZKOZOK, ...RUHAK, ...AUTOK]) ok(typeof t.haszon === 'string' && t.haszon.length > 3, t.nev);
});

Deno.test('Játékszámok – kezdő pénz, szintküszöbök, gyanú', () => {
  is(KEZDO_PENZ, 3000);
  eq(SZINTKUSZOB, [0, 20, 50, 100, 170, 270]);
  is(GYANU_MAX, 100);
});

Deno.test('Helyszínek – pontsorok a spec szerint, zsákmány-pont, menekülés fajtája (HEL-01…06 adatoldala)', () => {
  const sor = fok => HELYSZINEK[fok].pontok.map(p => p.nev);
  eq(sor(1), ['Zár', 'Bekötés', 'Elhajtás']);
  eq(sor(2), ['Riasztó', 'Zár', 'Bekötés', 'Menekülés']);
  eq(sor(3), ['Riasztó', 'GPS', 'Zár', 'Bekötés', 'Menekülés']);
  eq(sor(4), ['Hátsó ajtó zárja', 'Kamera állkép', 'Kassza', 'Menekülés']);
  eq(sor(5), ['Riasztó', 'Zár', 'Kamera állkép', 'Vitrin', 'Felvételek törlése', 'Menekülés']);
  eq(sor(6), ['Riasztó', 'Zár', 'Kamerák', 'Széf', 'Felvételek törlése', 'Menekülés']);
  const zsakmany = fok => HELYSZINEK[fok].pontok.filter(p => p.zsakmany).map(p => p.nev);
  eq([1, 2, 3, 4, 5, 6].map(zsakmany), [['Bekötés'], ['Bekötés'], ['Bekötés'], ['Kassza'], ['Vitrin'], ['Széf']]);
  const men = fok => HELYSZINEK[fok].pontok.at(-1).menekules;
  eq([1, 2, 3, 4, 5, 6].map(men), ['egyszeru', 'egyszeru', 'lampas', 'egyszeru', 'egyszeru', 'lampas']);
  const mj = fok => HELYSZINEK[fok].pontok.map(p => p.minijatek);
  eq(mj(5), ['aramkor', 'kulcsminta', 'allkep', 'kulcsminta', 'fajlkereso', null]); // HEL-14: a Vitrin a kulcsminta
  eq(mj(6), ['aramkor', 'kulcsminta', 'allkep', 'kodfejto', 'fajlkereso', 'zoldhullam']);
  eq(mj(3), ['aramkor', 'robot', 'kulcsminta', 'szampar', 'zoldhullam']);
});

Deno.test('Tartalmi azonosítók pillanatképe – végleges kulcsok, a lista csak bővülhet (terv 5. pont)', () => {
  const ids = l => l.map(x => x.id);
  const benne = (lista, vart) => { for (const id of vart) ok(lista.includes(id), id); };
  benne(ids(TICKETEK), ['TT-101', 'TT-102', 'TT-103', 'TT-201', 'TT-202', 'TT-203', 'TT-301', 'TT-302', 'TT-303',
    'TT-401', 'TT-402', 'TT-403', 'TT-501', 'TT-502', 'TT-503', 'TT-601', 'TT-602', 'TT-603']);
  benne(ids(ESZKOZOK), ['zarfeltoro', 'bekotokabel', 'drotvago', 'jelzavaro', 'fenykepes-tabla', 'hackerlaptop', 'sztetoszkop', 'forgalomiranyito',
    'elektronikus-zarnyito', 'kulcsmasolo', 'riasztohekker', 'muholdas-zavaro', 'videohurok', 'virusos-pendrive', 'szeffuro-robot', 'zoldhullam-program']);
  benne(ids(RUHAK), ['kapucnis', 'bohoc', 'postas', 'takarito']);
  benne(ids(AUTOK), ['kombi', 'kisauto', 'sportkocsi']);
  const osszes = [...ids(TICKETEK), ...ids(ESZKOZOK), ...ids(RUHAK), ...ids(AUTOK)];
  is(new Set(osszes).size, osszes.length, 'az azonosítók a fajták között is egyediek');
});

Deno.test('KEZ-03 (gépi) – nincs erőszakos szó a tartalomban', () => {
  const szoveg = JSON.stringify([TICKETEK, ESZKOZOK, RUHAK, AUTOK, HELYSZINEK]).toLowerCase();
  for (const szo of ['fegyver', 'pisztoly', ' lő ', 'lövés', 'vér', 'börtön', 'megöl', 'bilincs']) ok(!szoveg.includes(szo), szo);
});
