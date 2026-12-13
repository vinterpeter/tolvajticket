// E2-JAV-2 – a valódi régi tároló (0cf0a88, tests/regi/src/tarolo.js) és az új tároló közös Storage-utánzaton (Megerősítendő 7, terv 5.3, ADR-002).
// A régi fül a frissítés előtt betöltötte a v1-et; az új fül migrál és ír; a régi fül megerősített Új játéka friss v1-et ír →
// az új fül következő írási kísérleténél a fül utolsó v2-je a FELULIRT-on; az M a legelső nyers v1, az adatkulcs érintetlen, nincs átállási jelenet.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { keszitTarolo as regiTarolo } from '../regi/src/tarolo.js';
import { K, korpusz, hamis, keszit, json, noveles, v2Szoveg } from './_tarolo.js';

const K2 = korpusz('MIG-K2');

/** Közös kezdet: a régi fül a K2-t betölti (a v2-t nem látta), az új fül migrál és kétszer ír (pénz változik). */
function kezdet() {
  const st = hamis({ [K.F]: K2 });
  const regi = regiTarolo(st, { ujMag: 4242 }); is(regi.betolt().forras, 'ep', 'a régi build a v1-et épnek látja');
  const uj = keszit(st); is(uj.betolt().atallas, 'elso');
  return { st, regi, uj };
}
function ellenoriz(st, uj, sajat, A0) {
  const r = uj.alkalmaz(noveles);
  is(r.frissitve, true); is(r.atallas, 'ujraTalalt');
  is(st.getItem(K.FEL), sajat, 'a fül utolsó v2-je a FELULIRT-on');
  is(st.getItem(K.M), K2, 'M = a legelső nyers v1, bájtra');
  is(st.getItem(K.ADAT), A0, 'az adatkulcs bájtra érintetlen');
  const f = json(st, K.F); ok(v2Szoveg(st.getItem(K.F)));
  is(f.fugg.filter(x => x.t === 'atallas').length, 0, 'nincs átállási jelenet'); eq(f.fugg, [{ t: 'jelenet', id: 'szint-1' }], 'haladás nélküli friss v1: nyitójelenet (D7)');
}

Deno.test('E2-JAV-2 (A) – a régi fül nem látta a v2-t (-elozo nincs): a régi Új játéka után az új fül utolsó v2-je a FELULIRT-on', () => {
  const { st, regi, uj } = kezdet();
  ok(!uj.alkalmaz(noveles).hiba); ok(!uj.alkalmaz(noveles).hiba);
  const sajat = st.getItem(K.F), A0 = st.getItem(K.ADAT); is(JSON.parse(sajat).penz, JSON.parse(K2).penz + 2);
  regi.ujJatek(99); // megerősített Új játék a régi fülben: friss v1
  ok(!v2Szoveg(st.getItem(K.F)), 'a régi fül v1-et írt'); is(st.getItem(K.E1), null, 'a régi fül nem másolta a v2-t');
  ellenoriz(st, uj, sajat, A0);
});

Deno.test('E2-JAV-2 (B) – a régi fül egyszer látta a v2-t (elavult -elozo): a régi Új játéka után a FELULIRT-on az új fül utolsó, frissebb v2-je', () => {
  const { st, regi, uj } = kezdet();
  const r0 = regi.alkalmaz(a => ({ allas: { ...a, penz: a.penz + 50 }, esemenyek: [] }));
  is(r0.frissitve, true); is(r0.forras, 'jovobeli', 'a régi fül a v2-t újabb verziónak látja (és az -elozo-ra másolja)');
  const elavult = st.getItem(K.E1); ok(v2Szoveg(elavult), 'a régi fül -elozo-ja v2');
  ok(!uj.alkalmaz(noveles).hiba); ok(!uj.alkalmaz(noveles).hiba);
  const sajat = st.getItem(K.F), A0 = st.getItem(K.ADAT); ok(sajat !== elavult, 'az -elozo elavult');
  regi.ujJatek(99);
  ok(!v2Szoveg(st.getItem(K.F))); is(st.getItem(K.E1), elavult, 'a régi Új játéka a v2-t (jövőbelit) meghagyta');
  ellenoriz(st, uj, sajat, A0);
});

// E2-JAV-9 – a (B) folytatása: a D42 szerint a FELULIRT-ra írt saját v2 tartós – az új build későbbi Új játéka, egy friss fül
// betöltése és a sérült F másolatszabálya (masolat) sem írja vissza az -elozo elavult v2-jével, memóriától függetlenül.
Deno.test('E2-JAV-9 – (B) után az új build Új játéka, friss betöltése és sérült-F betöltése: a FELULIRT mindvégig a fül saját legutóbbi v2-je', () => {
  const { st, regi, uj } = kezdet();
  regi.alkalmaz(a => ({ allas: { ...a, penz: a.penz + 50 }, esemenyek: [] })); const elavult = st.getItem(K.E1);
  ok(!uj.alkalmaz(noveles).hiba); ok(!uj.alkalmaz(noveles).hiba);
  const sajat = st.getItem(K.F), A0 = st.getItem(K.ADAT); ok(sajat !== elavult);
  regi.ujJatek(99); ellenoriz(st, uj, sajat, A0);
  const all = lepes => {
    is(st.getItem(K.FEL), sajat, `${lepes}: a FELULIRT a fül saját legutóbbi v2-je`);
    is(st.getItem(K.M), K2, `${lepes}: M = a legelső nyers v1, bájtra`); is(st.getItem(K.ADAT), A0, `${lepes}: az adatkulcs érintetlen`);
    is(st.getItem(K.E1), elavult, `${lepes}: az -elozo ép v2-je megmarad (D41)`);
  };
  uj.ujJatek(7); all('új build Új játéka'); ok(v2Szoveg(st.getItem(K.F)));
  is(keszit(st).betolt().forras, 'ep'); all('friss fül betöltése');
  st.kivulrol(K.F, '{{{'); is(keszit(st).betolt().forras, 'uj'); all('sérült F (masolat-út)'); is(st.getItem(K.E2), '{{{', 'a hibás nyers érték az -elozo-2-n');
  keszit(st).betolt(); all('újratöltés');
});
