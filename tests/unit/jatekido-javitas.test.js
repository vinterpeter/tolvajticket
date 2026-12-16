// E5 javítások (kódreview) – reprodukáló tesztek a jatekidoUtem hibáira és a napEltol határesetekre.
// Új fájl: a meglévő E5-tesztek állításait nem érinti. Álóra: az idő paraméter. Terv 4.5; D26, D28, D34.
import { strictEqual as is, ok } from 'node:assert/strict';
import { ido, T, adat, napiba, mp } from './_ido.js';
import { napEltol } from '../../src/lib/nap.js';

const D14 = '2026-12-14';
const T0 = T(12, 14, 16);

Deno.test('IDO-30 (b) folytatás / D34 – visszaugrott óra után az első ütem 0-val sziv := most-ot ír, utána a számolás megy', async () => {
  const m = await ido();
  const a = napiba(adat({ sziv: T0 }), D14, 0, 300);
  const visszaMost = T0 - 3600000;
  let r = m.jatekidoUtem(a, { most: visszaMost, sajatUtolso: T0, szuloNezet: false });
  is(mp(r.adat, D14), 300);
  is(r.adat.sziv, visszaMost);
  let s = r.sajatUtolso, ad = r.adat;
  const N = 12;
  for (let i = 1; i <= N; i++) {
    r = m.jatekidoUtem(ad, { most: visszaMost + i * 5000, sajatUtolso: s, szuloNezet: false });
    ad = r.adat; s = r.sajatUtolso;
  }
  // a nap a visszaugrott időpont szerint is lehet más (nap-váltás nincs: 15:00 ugyanaz a nap)
  is(mp(ad, D14), 300 + N * 5);
});

Deno.test('E5-JAV-NaN – hiányzó vagy nem véges sajatUtolso / sziv: nincs NaN az adatban, 0 növekmény', async () => {
  const m = await ido();
  const rosszak = [undefined, NaN, Infinity, -Infinity, null];
  const nincsNaN = (a) => {
    ok(Number.isFinite(a.sziv), `sziv: ${a.sziv}`);
    for (const sor of Object.values(a.napi)) for (const x of sor) ok(Number.isFinite(x), `napi: ${sor}`);
  };
  for (const rossz of rosszak) {
    const most = T0 + 5000;
    const a = napiba(adat({ sziv: T0 }), D14, 1, 300, 0);
    const r1 = m.jatekidoUtem(a, { most, sajatUtolso: rossz, szuloNezet: false });
    nincsNaN(r1.adat); ok(Number.isFinite(r1.sajatUtolso));
    is(mp(r1.adat, D14), 300, `sajatUtolso=${rossz}`);
    const b = napiba(adat({ sziv: rossz }), D14, 1, 300, 0);
    const r2 = m.jatekidoUtem(b, { most, sajatUtolso: T0, szuloNezet: false });
    nincsNaN(r2.adat); ok(Number.isFinite(r2.sajatUtolso));
    ok(mp(r2.adat, D14) >= 300 && mp(r2.adat, D14) <= 305, `sziv=${rossz}: ${mp(r2.adat, D14)}`);
    // mindkettő rossz
    const r3 = m.jatekidoUtem(b, { most, sajatUtolso: rossz, szuloNezet: false });
    nincsNaN(r3.adat);
    is(mp(r3.adat, D14), 300);
    // utána rendesen számol
    const r4 = m.jatekidoUtem(r3.adat, { most: most + 5000, sajatUtolso: r3.sajatUtolso, szuloNezet: false });
    is(mp(r4.adat, D14), 305);
  }
});

/** Több látható ablak közös adaton: minden ablak a saját fázisán, 5 mp-es ütemmel; a falióra-idő a T0-tól az utolsó eseményig. */
async function ablakok(fazisok, percek) {
  const m = await ido();
  const ig = T0 + percek * 60000;
  const ablak = fazisok.map(f => ({ kov: T0 + f + 5000, sajat: T0 + f })); // láthatóvá válás: lathatovaValt
  let a = adat({ sziv: T0 });
  let utolso = T0, legnagyobbLepes = 0;
  for (;;) {
    let i = 0;
    for (let k = 1; k < ablak.length; k++) if (ablak[k].kov < ablak[i].kov) i = k;
    const most = ablak[i].kov;
    if (most > ig) break;
    const elotte = a.napi[D14]?.[1] ?? 0;
    const r = m.jatekidoUtem(a, { most, sajatUtolso: ablak[i].sajat, szuloNezet: false });
    a = r.adat; ablak[i].sajat = r.sajatUtolso; ablak[i].kov += 5000;
    legnagyobbLepes = Math.max(legnagyobbLepes, (a.napi[D14]?.[1] ?? 0) - elotte);
    utolso = most;
  }
  return { mp: mp(a, D14), fal: (utolso - T0) / 1000, legnagyobbLepes };
}

for (const [nev, fazisok] of [['0/600/1200 ms', [0, 600, 1200]], ['0/1400/2800 ms', [0, 1400, 2800]], ['0/400/1600 ms', [0, 400, 1600]], ['0/2500 ms (két ablak)', [0, 2500]]]) {
  Deno.test(`E5-JAV-3ablak-${nev} – 50 perc: a beszámított idő a falióra-időhöz tapad (≤ 6 mp eltérés), egy ütem ≤ 6 mp`, async () => {
    const e = await ablakok(fazisok, 50);
    ok(Math.abs(e.mp - e.fal) <= 6, `beszámítva ${e.mp} mp, falióra ${e.fal} mp`);
    ok(e.legnagyobbLepes <= 6, `egy ütem ${e.legnagyobbLepes} mp`);
  });
}

Deno.test('E5-JAV-napEltol – év-, szökőév- és hónaphatár', () => {
  is(napEltol('2026-12-31', 1), '2027-01-01');
  is(napEltol('2027-01-01', -1), '2026-12-31');
  is(napEltol('2028-02-28', 1), '2028-02-29');
  is(napEltol('2027-03-01', -1), '2027-02-28');
});
