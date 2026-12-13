// E4 – JEL-09: mind a 37 jelvény elérhető (spec Játékszámok „Mind a 37 megszerezhető az 1–6. fokon”; D1), CSI-12.
// A valós pont- és eszköztáblából (helyszinek.js, nehezseg.js, szamok.js) keres útvonalat, majd a motivacio.ujJelvenyek-kel
// végig is játssza: a jelvény tényleg megjelenik. Egy teszt jelvényenként (37).
// Szerződés: lásd motivacio-jelveny.test.js (esemény-alakok).
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { HELYSZINEK } from '../../src/data/helyszinek.js';
import { JELVENY_IDK, FELADVANY_TIPUSOK } from '../../src/data/jelvenyek.js';
import { ESZKOZ_AR, FOKOK } from '../../src/data/szamok.js';
import { TICKETEK } from '../../src/data/tickets.js';
import { pontNehezseg, vegsoFokozat } from '../../src/nehezseg.js';
import { motivacio, haladas, fut, kezi, ism } from './_motivacio.js';

/** Minden kézi útvonal egy típushoz: (fok, pont, eszköz-készlet, eltolás) → sikeres fokozat; az automata (profi) és a zárt (kötelező eszköz nélkül) kimarad. */
function utak(tipus) {
  const ki = [];
  for (const fok of [1, 2, 3, 4, 5, 6]) for (const pont of HELYSZINEK[fok].pontok) {
    if (pont.minijatek !== tipus) continue;
    for (const eszkozok of [[], pont.alap ? [pont.alap] : []]) for (const e of [-1, 0, 1]) {
      const n = pontNehezseg(fok, pont, eszkozok);
      if (n.zart || n.automata) continue;
      const nagyonNehez = pont.eszkozFajta === 'nagyonNehez' && !eszkozok.includes(pont.alap);
      ki.push({ fok, pont: pont.id, eszkozok, e, fokozat: vegsoFokozat(n.kiindulo, e, 0, nagyonNehez) });
    }
  }
  return ki;
}
const maxFokozat = tipus => Math.max(-1, ...utak(tipus).map(u => u.fokozat));
const esemeny = (tipus, fokozat) => tipus === 'zoldhullam' ? { t: 'zoldhullam', lampas: true, fokozat } : kezi(tipus, fokozat);

for (const id of JELVENY_IDK) {
  Deno.test(`JEL-09 – elérhető: ${id}`, async () => {
    const { ujJelvenyek } = await motivacio('ujJelvenyek');
    let m;
    if ((m = id.match(/^(.+)-(bronz|ezust|arany)$/))) {
      const [, tipus, fok] = m;
      ok(FELADVANY_TIPUSOK.includes(tipus));
      const u = utak(tipus);
      ok(u.length > 0, `nincs kézi útvonal a(z) ${tipus} típushoz`);
      const legjobb = Math.max(...u.map(x => x.fokozat));
      if (fok === 'arany') ok(legjobb >= 2, `${tipus}: legfeljebb ${legjobb}. fokozatú kézi siker érhető el; az arany a 2.-tól jár`);
      const db = { bronz: 5, ezust: 15, arany: 1 }[fok];
      const e = esemeny(tipus, fok === 'arany' ? legjobb : 0);
      const r = fut(ujJelvenyek, haladas(), ism(db, e));
      ok(r.ujak.includes(id), `${db} kézi siker (fokozat ${e.fokozat}) után hiányzik: ${id}; kapott: ${r.ujak}`);
      ok(id in r.haladas.jelvenyek);
      return;
    }
    if ((m = id.match(/^(teljesitve|eszrevetlen)-([1-6])$/))) {
      const fok = Number(m[2]);
      ok(TICKETEK.some(t => t.fok === fok), `nincs küldetés a ${fok}. fokon`);
      // a fok minden kötelező eszköze megvehető, így a küldetés sikeres lehet
      const alap = [...new Set(HELYSZINEK[fok].pontok.filter(p => p.minijatek && p.eszkozFajta === 'kotelezo').map(p => p.alap))];
      for (const a of alap) ok(ESZKOZ_AR[a] > 0, `kötelező eszköz ára hiányzik: ${a}`);
      for (const p of HELYSZINEK[fok].pontok) ok(!pontNehezseg(fok, p, alap).zart, `a ${p.id} pont zárt a kötelező eszközökkel is`);
      ok(FOKOK[fok].hirnev > 0);
      const r = fut(ujJelvenyek, haladas(), [{ t: 'kuldetesSiker', fok, riasztas: m[1] === 'teljesitve' }]);
      ok(r.ujak.includes(id), `a ${fok}. fokú küldetés sikere (riasztás: ${m[1] === 'teljesitve'}) után hiányzik: ${id}`);
      return;
    }
    is(id, 'finale');
    const r = fut(ujJelvenyek, haladas(), [{ t: 'kuldetesSiker', fok: 6, riasztas: false }]);
    ok(r.ujak.includes('finale'));
  });
}

Deno.test('JEL-09b – D1: a robot (GPS) arany csak a 3. fokon, csak +1 eltolással érhető el (a bizonyíték megjegyzése)', () => {
  const jok = utak('robot').filter(u => u.fokozat >= 2);
  ok(jok.length > 0, 'a robot arany elérhető');
  for (const u of jok) { is(u.fok, 3); is(u.e, 1); }
  is(utak('robot').filter(u => u.e <= 0).every(u => u.fokozat < 2), true);
});

Deno.test('CSI-12 – az „irányok” (robot) legfeljebb 3 csillag: a legmagasabb elérhető kézi fokozat 2 (D1), a csillag függvénnyel is', async () => {
  is(maxFokozat('robot'), 2);
  const { csillag } = await motivacio('csillag');
  const sor = [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0], [3, 3, 0, 0, 0, 30, 0], [0, 0, 0, 0, 0, 0, 0]];
  is(csillag({ robot: sor }, 'robot').csillag, 3);
});
