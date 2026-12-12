// E4 – minijáték-szerződés (terv 4. pont): futtató felület-adapterrel, egy állapotcsatorna, könnyítés a state-ből.
import { deepStrictEqual as eq, strictEqual as is, ok, notDeepStrictEqual as ne } from 'node:assert/strict';
import { start, AUTOMATA_MS } from '../../src/puzzles/futtato.js';
import { TIPUSOK } from '../../src/puzzles/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

/** Forgatókönyves felület: a `valaszok` függvények (f, a, M) → válasz; elfogyva a megoldó lépései jönnek. */
function felulet(valaszok = []) {
  const nyom = { megjelenit: [], visszajelzes: [], automata: [], bezar: 0 };
  let sor = [...valaszok], megoldas = [];
  let f, a;
  return {
    nyom,
    megjelenit(ff, aa) { f = ff; a = aa; megoldas = TIPUSOK[ff.tipus].megold(ff); nyom.megjelenit.push(ff); },
    async valaszra() {
      const k = sor.shift();
      if (k) return k(f, a, TIPUSOK[f.tipus]);
      return megoldas.shift();
    },
    visszajelzes(e, aa) { if (aa) a = aa; nyom.visszajelzes.push(e); },
    async automata(lepesek, ms) { nyom.automata.push({ db: lepesek.length, ms }); },
    bezar() { nyom.bezar++; },
  };
}

/** Rossz válasz típusonként (biztosan helytelen). */
const ROSSZ = {
  kulcsminta: f => f.csapok.filter(c => c === null).map(() => 0),
  szampar: () => ({ bal: 0, jobb: -1 }),
  aramkor: f => ({ forg: f.darabok.map(d => d.forg) }),
  robot: () => ({ program: [] }),
  allkep: (f) => ({ index: f.lehetosegek.findIndex(x => JSON.stringify(x) !== JSON.stringify(f.kep)) }),
  fajlkereso: () => ({ kijelolt: [] }),
  kodfejto: f => ({ kod: Array(f.jegyek).fill(-1) }),
  zoldhullam: () => ({ lejart: true }),
};
const rossz = (f) => ROSSZ[f.tipus](f);

Deno.test('Szerződés – mind a 8 típus: a megoldó lépéseivel siker, egy jelzés (a végén), a felület bezárul', async () => {
  is(Object.keys(TIPUSOK).length, 8);
  for (const tipus of Object.keys(TIPUSOK)) {
    const fel = felulet(); const jel = [];
    const r = await start({ tipus, fokozat: 1, mag: 42, proba: 4, felulet: fel, onProbalkozas: async e => { jel.push(e); return { folytat: false }; } });
    eq(r, { siker: true }, tipus);
    eq(jel, [{ siker: true, proba: 4 }], tipus);
    is(fel.nyom.bezar, 1);
  }
});

Deno.test('Részlépés (helyes vezetékpár) nem jelentődik; hibás pár egy hibajelzés', async () => {
  const fel = felulet([() => ({ bal: 0, jobb: -1 })]);
  const jel = [];
  const r = await start({ tipus: 'szampar', fokozat: 0, mag: 7, proba: 0, felulet: fel, onProbalkozas: async e => { jel.push(e); return { folytat: true, fokozat: 0, mag: 7, proba: e.proba + 1 }; } });
  is(r.siker, true);
  eq(jel, [{ siker: false, proba: 0 }, { siker: true, proba: 1 }], 'a proba a futtatónál keletkezik, a válaszból lép');
});

Deno.test('Dupla beküldés – ugyanaz a rossz válasz változatlan állapotnál egyszer jelentődik', async () => {
  for (const tipus of Object.keys(TIPUSOK)) {
    const fel = felulet([rossz, rossz]);
    const jel = [];
    await start({ tipus, fokozat: 1, mag: 9, proba: 0, felulet: fel, onProbalkozas: async e => { jel.push(e); return { folytat: true, fokozat: 1, mag: 9, proba: e.proba + 1 }; } });
    eq(jel.map(j => j.siker), [false, true], tipus);
    ok(fel.nyom.visszajelzes.some(v => v.ismetelt), `${tipus}: „ezt már próbáltad” jelzés`);
  }
});

Deno.test('Könnyítés a state válaszából – új fokozat vagy mag → új feladvány; változatlan → ugyanaz', async () => {
  const valaszok = [{ folytat: true, fokozat: 2, mag: 5, proba: 1 }, { folytat: true, fokozat: 2, mag: 5, proba: 2 }, { folytat: true, fokozat: 1, mag: 6, proba: 3 }, { folytat: false }];
  // a 2. rossz válasz más állapot nélkül ugyanaz lenne → más rossz választ adunk
  const fel2 = felulet([f => rossz(f), f => ({ kod: Array(f.jegyek).fill(-2) }), f => rossz(f)]);
  await start({ tipus: 'kodfejto', fokozat: 2, mag: 5, felulet: fel2, onProbalkozas: async () => valaszok.shift() });
  const m = fel2.nyom.megjelenit;
  is(m.length, 2);
  eq([m[0].fokozat, m[1].fokozat], [2, 1]);
});

Deno.test('folytat: false (riasztás, elavult, ütközés) → megszakítva, bezárul', async () => {
  const fel = felulet([rossz]);
  const r = await start({ tipus: 'kulcsminta', fokozat: 0, mag: 3, felulet: fel, onProbalkozas: async () => ({ folytat: false }) });
  eq(r, { siker: false, megszakitva: true });
  is(fel.nyom.bezar, 1);
});

Deno.test('Külső megszakítás (signal) – a várakozó válasz helyett megszakítva', async () => {
  const ac = new AbortController();
  const fel = felulet();
  fel.valaszra = () => new Promise(() => {}); // sosem válaszol
  const p = start({ tipus: 'robot', fokozat: 0, mag: 1, felulet: fel, signal: ac.signal, onProbalkozas: async () => ({ folytat: true }) });
  ac.abort();
  eq(await p, { siker: false, megszakitva: true });
  is(fel.nyom.bezar, 1);
});

Deno.test('ESZ-05 / spec 7 – automata (profi eszköz): a megoldó lépései ≤ 3 mp alatt, siker', async () => {
  ok(AUTOMATA_MS <= 3000);
  for (const tipus of Object.keys(TIPUSOK)) {
    const fel = felulet(); const jel = [];
    const r = await start({ tipus, fokozat: 3, mag: 11, proba: 2, automata: true, felulet: fel, onProbalkozas: async e => { jel.push(e); return { folytat: false }; } });
    is(r.siker, true); eq(jel, [{ siker: true, proba: 2 }]);
    is(fel.nyom.automata.length, 1); ok(fel.nyom.automata[0].ms <= 3000); ok(fel.nyom.automata[0].db >= 1);
  }
});

Deno.test('MIN-09 (logikai fele) – az előző indítás feladványa nem jön újra (kis feladványtér is)', async () => {
  for (const tipus of Object.keys(TIPUSOK)) {
    for (let mag = 1; mag <= 30; mag++) {
      const fel = felulet();
      await start({ tipus, fokozat: 0, mag, elozoMag: mag, felulet: fel, onProbalkozas: async () => ({ folytat: false }) });
      const regi = TIPUSOK[tipus].general(mulberry32(mag), 0);
      ne(fel.nyom.megjelenit[0], regi, `${tipus} mag ${mag}`);
    }
  }
});

Deno.test('Determinizmus – ugyanaz a mag és fokozat ugyanazt a feladványt adja (újratöltés után is)', async () => {
  const k = async () => { const fel = felulet(); await start({ tipus: 'aramkor', fokozat: 2, mag: 99, felulet: fel, onProbalkozas: async () => ({ folytat: false }) }); return fel.nyom.megjelenit[0]; };
  eq(await k(), await k());
});

Deno.test('Válasz nélküli vagy hibás héj-válasz (undefined) → megszakítva, nem fagy le', async () => {
  const fel = felulet([rossz]);
  eq(await start({ tipus: 'allkep', fokozat: 0, mag: 2, proba: 0, felulet: fel, onProbalkozas: async () => undefined }), { siker: false, megszakitva: true });
});
