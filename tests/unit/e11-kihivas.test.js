// E11 – Nagy kihívás (state.js, mentes.js, jatek.js). Tesztesetek: KIH-01…KIH-08, 09, 10, 11, 12, 13, 14, 17, 18, 19, 22, 23, 25, 26, 27 (+ KIH-21 helyszín-szinten).
// Szerződés: interfeszek.md „E11 – Nagy kihívás”. Elvárt értékek kézzel, a tesztesetek 24. fejezetének képletéből: k(x) = korlát 0…3,
// rendes = max(0, k(alap + eltolás) − könnyítés), kihívással max(0, k(alap + eltolás + 1) − könnyítés); a „nagyon nehéz” pontra az eltolás és a kihívás nem hat.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as S from '../../src/state.js';
import { szerializal, betolt } from '../../src/mentes.js';
import { HELYSZINEK } from '../../src/data/helyszinek.js';
import { FOKOK } from '../../src/data/szamok.js';
import { allasM, allasN, MOST, MA, jatekH, lepes, indit, reszben, esemenyek, kimenetek, mulberry32, adatModul, ujAdatAlap, K, fagy } from './_e6.js';
import { elfogad as elfogadOk, teljesit, hibazik } from './_jatek.js';
import { korpusz } from './_tarolo.js';
import { ALAP_ESZKOZ, pont, stateModul, statTipus, tiszta, csillagElemek } from './_e11.js';

const nezet = (a, i) => S.pontNezet(a)[i].fokozat;
const nyitFok = (a, i, eltolasok = {}) => S.pontNyit(a, i, { kezzel: true, eltolasok, most: MOST }).futas.fokozat;
/** Ugyanaz az állás kihívással és nélküle. */
const par = (ticket, munkaFel, allasFel) => [true, false].map(kihivas => allasM(ticket, { ...munkaFel, kihivas }, allasFel));

// ---------- elfogadás: a kapcsoló ----------

Deno.test('KIH-14 (elfogadás): S.elfogad(a, id, { kihivas: true }) → munka.kihivas === true; alapból és más értékre false (csak a `true` kapcsol be)', () => {
  const a = allasN();
  is(S.elfogad(a, 'TT-101', { kihivas: true }).allas.munka.kihivas, true);
  is(S.elfogad(a, 'TT-101').allas.munka.kihivas, false);
  is(S.elfogad(a, 'TT-101', {}).allas.munka.kihivas, false);
  is(S.elfogad(a, 'TT-101', { kihivas: false }).allas.munka.kihivas, false);
  for (const rossz of ['igen', 'true', 1, 2, 0, null, [], {}]) is(S.elfogad(a, 'TT-101', { kihivas: rossz }).allas.munka.kihivas, false, `kihivas = ${JSON.stringify(rossz)}`);
});

Deno.test('KIH-12 (jatek.elfogad): a jatek.elfogad(id, { kihivas }) továbbadja; a kapcsoló a mentésben is megvan (munka.kihivas)', async () => {
  const h = await jatekH();
  const r = h.j.elfogad('TT-101', { kihivas: true });
  ok(!r.hiba, r.hiba);
  is(h.allas().munka.kihivas, true, 'a mentett munka.kihivas');
  is(h.j.allas().munka.kihivas, true);
  const h2 = await jatekH();
  h2.j.elfogad('TT-101');
  is(h2.allas().munka.kihivas, false);
});

// ---------- fokozat-számítás (KIH-01…06) ----------

Deno.test('KIH-01: alap 1, eltolás 0 → k(1 + 0 + 1) = 2 (kihívás nélkül 1) – pontNezet, pontNyit, indit.fokozat', () => {
  const [ki, nem] = par('TT-301', { kesz: 2 }, { eszkozok: ['jelzavaro', 'zarfeltoro'], hirnev: 50 });
  is(nezet(ki, 2), 2); is(nezet(nem, 2), 1);
  const n = S.pontNyit(ki, 2, { kezzel: true, eltolasok: { kulcsminta: 0 }, most: MOST });
  is(n.futas.fokozat, 2);
  is(n.allas.munka.indit.fokozat, 2);
  is(esemenyek(n.esemenyek, 'inditva')[0].fokozat, 2);
  is(nyitFok(nem, 2), 1);
});

Deno.test('KIH-02: alap 2, eltolás +1 → k(2 + 1 + 1 = 4) = 3 (vágás); eltolás 0-nál 3 (kihívás nélkül 2)', () => {
  const [ki, nem] = par('TT-501', { kesz: 1 }, { eszkozok: ['zarfeltoro'], hirnev: 170 });
  is(nyitFok(ki, 1, { kulcsminta: 1 }), 3);
  is(nyitFok(nem, 1, { kulcsminta: 1 }), 3);
  is(nyitFok(ki, 1, { kulcsminta: 0 }), 3);
  is(nyitFok(nem, 1, { kulcsminta: 0 }), 2);
});

Deno.test('KIH-03: alap 3 (eszköz nélkül 2 + 1), eltolás −1 → k(3 − 1 + 1) = 3 (kihívás nélkül 2)', () => {
  const [ki, nem] = par('TT-501', { kesz: 1 }, { eszkozok: [], hirnev: 170 });
  is(nyitFok(ki, 1, { kulcsminta: -1 }), 3);
  is(nyitFok(nem, 1, { kulcsminta: -1 }), 2);
});

Deno.test('KIH-04: alap 0, egy könnyítés → max(0, k(1) − 1) = 0 – 3 hiba után a következő futás fokozata 0', () => {
  const ki = allasM('TT-101', { kihivas: true }, { eszkozok: ['zarfeltoro'] });
  const r = pont(ki, 0, { hibak: 3, siker: false });
  is(r.nyitFokozat, 1, 'indításkor 1');
  is(r.kovetkezo.fokozat, 0);
  is(nezet(r.allas, 0), 0);
  is(r.allas.munka.konnyites, 1);
});

Deno.test('KIH-05: előbb a vágás, utána a könnyítés – alap 3, eltolás +1, kihívás: k(5) = 3, 3 hiba után 2 (nem 3)', () => {
  const ki = allasM('TT-501', { kesz: 1, kihivas: true }, { eszkozok: [], hirnev: 170 });
  const r = pont(ki, 1, { hibak: 3, siker: false, eltolasok: { kulcsminta: 1 } });
  is(r.nyitFokozat, 3);
  is(r.kovetkezo.fokozat, 2);
});

Deno.test('KIH-06: a „nagyon nehéz” pont változatlan – eltolás +1 / −1: 3, 3; egy könnyítéssel 2 (= a kihívás nélküli érték)', () => {
  const [ki, nem] = par('TT-601', {}, { eszkozok: [], hirnev: 270 });
  is(nyitFok(ki, 0, { aramkor: 1 }), 3); is(nyitFok(nem, 0, { aramkor: 1 }), 3);
  is(nyitFok(ki, 0, { aramkor: -1 }), 3); is(nyitFok(nem, 0, { aramkor: -1 }), 3);
  const [ki1, nem1] = par('TT-601', { konnyites: 1 }, { eszkozok: [], hirnev: 270 });
  is(nyitFok(ki1, 0, { aramkor: 1 }), 2); is(nyitFok(nem1, 0, { aramkor: 1 }), 2);
});

// ---------- kimenet, statisztika, jelvény, modell (KIH-07, 08, 09, 10, 11, 26) ----------

Deno.test('KIH-07: a kimenet a kihívás szerinti fokozattal kerül a statisztikába (tiszta, 1 hiba, fokozat 2); az 1. fokozat sora nem nő; modellbe: false', async () => {
  const { ujAdat, rogzit } = await adatModul('ujAdat', 'rogzit');
  const a = allasM('TT-301', { kesz: 2, kihivas: true }, { eszkozok: ['jelzavaro', 'zarfeltoro'], hirnev: 50 });
  const r = indit(a, 2, { opc: { kezzel: true }, hibak: 1 });
  const k = kimenetek(r.esemenyek);
  is(k.length, 1);
  reszben(k[0].kimenet, { feladvany: 'kulcsminta', kezdoFokozat: 2, fokozat: 2, kimenet: 'tiszta', hibak: 1, modellbe: false }, 'kimenet');
  let adat = ujAdat();
  for (const e of r.esemenyek) adat = rogzit(adat, e);
  const sorok = adat.stat.kulcsminta;
  eq([sorok[2][0], sorok[2][1], sorok[2][2]], [1, 1, 0], 'a 2. fokozat indítás / tiszta / nehéz');
  eq(sorok[1].slice(0, 3), [0, 0, 0], 'az 1. fokozat nem nő');
  is(adat.modell.kulcsminta, undefined, 'a modellbe nem kerül');
});

Deno.test('KIH-08: automata megoldás kihívással – az automata rekord fokozata k(2 + 0 + 1) = 3; kimenet, jelvény-számláló nincs', () => {
  const a = allasM('TT-601', { kihivas: true }, { eszkozok: ['riasztohekker', 'drotvago'], hirnev: 270 });
  const r = pont(a, 0, { kezzel: false });
  const siker = esemenyek(r.esemenyek, 'pontKesz')[0];
  reszben(siker.automata, { feladvany: 'aramkor', fokozat: 3 }, 'automata');
  is(siker.kimenet, undefined);
  eq(r.allas.szamlalok, {});
  eq(esemenyek(r.esemenyek, 'jelveny'), []);
});

async function kihivasosZarok(adat, db, kihivas) {
  for (let i = 0; i < db; i++) {
    const h = await jatekH({ allas: allasM('TT-101', { kihivas }, { eszkozok: ['zarfeltoro'] }), adat });
    const { p } = lepes(h.j, 0);
    ok(!p.hiba, p.hiba);
    adat = h.adat();
  }
  return adat;
}

Deno.test('KIH-09: 5 kihívásos tiszta zár után a modell változatlan (eltolás 0, ablak T T T T); a rendes tiszta után 5/5 → +1', async () => {
  const kezdo = { modell: { kulcsminta: { e: 0, ablak: 'TTTT' } } };
  const utan = await kihivasosZarok(kezdo, 5, true);
  eq(utan.modell.kulcsminta, { e: 0, ablak: 'TTTT' });
  ok(utan.stat.kulcsminta.reduce((s, r) => s + r[1], 0) >= 5, 'a kihívásos kimenetek a statisztikában megjelennek');
  const rendes = await kihivasosZarok(utan, 1, false);
  eq(rendes.modell.kulcsminta.e, 1);
});

Deno.test('KIH-10: 5 kihívásos tiszta után minden változatlan – eltolás 0, üres ablak (rendes játékban ez +1 lenne)', async () => {
  const utan = await kihivasosZarok({}, 5, true);
  const m = utan.modell.kulcsminta ?? { e: 0, ablak: '' };
  eq(m, { e: 0, ablak: '' });
  const rendes = await kihivasosZarok({}, 5, false);
  is(rendes.modell.kulcsminta.e, 1, 'ellenpróba: rendes játékban +1');
});

Deno.test('KIH-11: 200 véletlen kihívásos küldetés-kimenet (rögzített mag, vegyes kezdő eltolás) – a modell (eltolás és ablak) nem változik, a kimenetek a statisztikában megjelennek', async () => {
  const { rogzit } = await adatModul('rogzit');
  const rnd = mulberry32(20261214);
  const kezdoModell = { kulcsminta: { e: 1, ablak: 'TNT' }, szampar: { e: -1, ablak: 'NN' } };
  let adat = { ...(await ujAdatAlap()), modell: structuredClone(kezdoModell) };
  let kimenetDb = 0;
  for (let i = 0; i < 200; i++) {
    const a = allasM('TT-101', { kihivas: true }, { eszkozok: rnd() < 0.5 ? ['zarfeltoro', 'bekotokabel'] : [] });
    for (const [pi, tipus] of [[0, 'kulcsminta'], [1, 'szampar']]) {
      const b = pi === 0 ? a : allasM('TT-101', { kihivas: true, kesz: 1 }, { eszkozok: a.eszkozok });
      const r = indit(b, pi, { opc: { kezzel: true, eltolasok: { [tipus]: adat.modell[tipus].e } }, hibak: Math.floor(rnd() * 4), siker: rnd() < 0.7 });
      kimenetDb += kimenetek(r.esemenyek).length;
      for (const e of r.esemenyek) adat = rogzit(adat, e);
    }
  }
  eq(adat.modell, kezdoModell);
  ok(kimenetDb > 50, `kevés kimenet: ${kimenetDb}`);
});

Deno.test('KIH-26: arany jelvény kihívásos 2. fokozatból (3. fok zár Zárfeltörővel, alap 1); kihívás nélkül (1. fokozat) nincs arany', () => {
  const [ki, nem] = par('TT-301', { kesz: 2 }, { eszkozok: ['jelzavaro', 'zarfeltoro'], hirnev: 50 });
  const r1 = pont(ki, 2), r0 = pont(nem, 2);
  ok(r1.allas.jelvenyek['kulcsminta-arany'], 'kihívással arany');
  is(r0.allas.jelvenyek['kulcsminta-arany'], undefined);
  ok(esemenyek(r1.esemenyek, 'jelveny').some(e => e.ids.includes('kulcsminta-arany')));
});

Deno.test('KIH-27: 4 csillag a kihívásos tiszta 3. fokozatból – minták 3 csillag (tiszta 2), 5. fok zár Zárfeltörővel (alap 2): kihívással 3. fokozat → „Új csillag” elem; kihívás nélkül (2. fokozat) nincs', async () => {
  const stat = { kulcsminta: statTipus(...tiszta(2)) };
  for (const [kihivas, vart] of [[true, ['kulcsminta']], [false, []]]) {
    const h = await jatekH({ allas: allasM('TT-501', { kesz: 1, kihivas }, { eszkozok: ['zarfeltoro'], hirnev: 170 }), adat: { stat } });
    const { n, p } = lepes(h.j, 1);
    ok(!p.hiba, p.hiba);
    is(n.futas.fokozat, kihivas ? 3 : 2, `kihívás = ${kihivas}: fokozat`);
    eq(csillagElemek(h.allas().fugg).flatMap(x => x.ids), vart, `kihívás = ${kihivas}: függő elem`);
  }
});

Deno.test('KIH-25 (a): a jutalom kihívással és nélküle azonos – TT-101 friss, riasztás nélkül: 3 000 → 5 000 Ft, +10 hírnév, Teljesítve 1 + Észrevétlen 1', () => {
  const vegig = kihivas => {
    // az eszközökkel nincs „eszköz nélkül” +1 – így a kihívásos fokozat 1 marad, arany nem jár (JELE-02 / KIH-25 példája)
    let a = S.elfogad(allasN({ eszkozok: ['zarfeltoro', 'bekotokabel'] }), 'TT-101', { kihivas }).allas;
    const ev = [];
    while (a.munka) { const r = teljesit(a); ev.push(...r.esemenyek); a = r.allas; }
    return { a, ev };
  };
  const [ki, nem] = [vegig(true), vegig(false)];
  for (const x of [ki, nem]) {
    is(x.a.penz, 5000); is(x.a.hirnev, 10);
    eq(Object.keys(x.a.jelvenyek).sort(), ['eszrevetlen-1', 'teljesitve-1']);
  }
  eq(esemenyek(ki.ev, 'siker')[0].jutalom, esemenyek(nem.ev, 'siker')[0].jutalom);
  eq(ki.a.szamlalok, nem.a.szamlalok);
});

Deno.test('KIH-25 (b): riasztás a vitrin után – fele jutalom (+30 000 Ft, +25), „Észrevétlen 5” nem jár, a gyanú hibánként +25; kihívással és nélküle azonos', () => {
  const vegig = kihivas => {
    let a = allasM('TT-501', { kesz: 4, kihivas }, { eszkozok: ['hackerlaptop'], hirnev: 170 });
    const h = hibazik(a, 4);
    eq(esemenyek(h.esemenyek, 'hiba').map(e => e.gyanu), [25, 50, 75, 100]);
    const r = teljesit(h.allas);
    return { a: r.allas, ev: r.esemenyek };
  };
  const [ki, nem] = [vegig(true), vegig(false)];
  for (const x of [ki, nem]) {
    is(x.a.penz - 3000, 30000); is(x.a.hirnev - 170, 25);
    is(x.a.jelvenyek['eszrevetlen-5'], undefined);
    ok(x.a.jelvenyek['teljesitve-5']);
  }
  eq(esemenyek(ki.ev, 'siker')[0].jutalom, esemenyek(nem.ev, 'siker')[0].jutalom);
});

Deno.test('KIH-25 (c): az újrafelvett küldetés +1 000 Ft, +5 hírnév – kihívással és nélküle azonos', () => {
  for (const kihivas of [true, false]) {
    let a = allasM('TT-101', { kihivas }, { keszek: ['TT-101'] });
    while (a.munka) a = teljesit(a).allas;
    is(a.penz - 3000, 1000); is(a.hirnev, 5);
  }
});

// ---------- láthatóság (KIH-21, 22, 23) ----------

Deno.test('KIH-22: láthatóság a Bankfiókon – (a) minden nem „nagyon nehéz” pont k = 3 → nem látszik; (b) kulcsminta −1; (c) Forgalomirányító; (d) Sztetoszkóp (kódfejtő 0) → látszik', async () => {
  const { kihivasLathato } = await stateModul('kihivasLathato');
  const a = esz => allasN({ eszkozok: esz, hirnev: 270 });
  const alap = ['drotvago', 'fenykepes-tabla', 'hackerlaptop'];
  const el = { aramkor: 1, kulcsminta: 0, allkep: 1, fajlkereso: 1 };
  is(kihivasLathato(a(alap), 'TT-601', el), false, '(a)');
  is(kihivasLathato(a(alap), 'TT-601', { ...el, kulcsminta: -1 }), true, '(b)');
  is(kihivasLathato(a([...alap, 'forgalomiranyito']), 'TT-601', { ...el, zoldhullam: 0 }), true, '(c)');
  is(kihivasLathato(a([...alap, 'sztetoszkop']), 'TT-601', { ...el, kodfejto: 0 }), true, '(d)');
  for (const t of ['TT-602', 'TT-603']) is(kihivasLathato(a(alap), t, el), false, `${t}: ugyanaz a helyszín`);
});

Deno.test('KIH-21: a láthatóság a pontonkénti szabály (min(3, max(0, kiindulo + e)) < 3) szerint – egyetlen k < 3 pont elég; a nagyon nehéz pont nem számít', async () => {
  const { kihivasLathato } = await stateModul('kihivasLathato');
  // 1. fok (zár, bekötés): eszköz nélkül 1, eszközzel 0 → mindig < 3
  is(kihivasLathato(allasN(), 'TT-101', {}), true);
  is(kihivasLathato(allasN(), 'TT-101', { kulcsminta: 1, szampar: 1 }), true);
  // 6. fok, csak a nagyon nehéz riasztó és a széf nehéz → a többi 3: nem látszik (KIH-22 a); egy pont −1-re leesik → látszik
  const a = allasN({ eszkozok: ['drotvago', 'fenykepes-tabla', 'hackerlaptop'], hirnev: 270 });
  is(kihivasLathato(a, 'TT-601', { aramkor: 1, allkep: 1, fajlkereso: 1 }), false);
  is(kihivasLathato(a, 'TT-601', { aramkor: 1, allkep: 0, fajlkereso: 1 }), true, 'kamerák: k(2 + 0) = 2');
  is(kihivasLathato(a, 'TT-601', { aramkor: 1, allkep: 1, fajlkereso: 0 }), true, 'felvételek: k(2 + 0) = 2');
  is(kihivasLathato(allasN({ eszkozok: [], hirnev: 270 }), 'TT-601', {}), true, 'eszköz nélkül a zárt (kötelező eszközös) kamerák is számítanak: kiindulo 2 → k = 2');
});

Deno.test('KIH-23: az 1–4. fokon mindig látszik a kapcsoló – mind a 12 küldetés, véletlen eszköz-kombinációk, eltolás ∈ {−1, 0, +1}', async () => {
  const { kihivasLathato } = await stateModul('kihivasLathato');
  const rnd = mulberry32(7);
  const MIND = [...ALAP_ESZKOZ, 'elektronikus-zarnyito', 'kulcsmasolo', 'riasztohekker', 'muholdas-zavaro', 'videohurok', 'virusos-pendrive', 'szeffuro-robot', 'zoldhullam-program'];
  const tipusok = ['kulcsminta', 'szampar', 'aramkor', 'robot', 'allkep', 'fajlkereso', 'kodfejto'];
  let db = 0;
  for (const fok of [1, 2, 3, 4]) for (const n of [1, 2, 3]) {
    const id = `TT-${fok}0${n}`;
    for (let k = 0; k < 150; k++) {
      const esz = MIND.filter(() => rnd() < 0.5);
      const el = Object.fromEntries(tipusok.map(t => [t, Math.floor(rnd() * 3) - 1]));
      el.zoldhullam = 0;
      is(kihivasLathato(allasN({ eszkozok: esz, hirnev: 1e6 }), id, el), true, `${id} ${esz} ${JSON.stringify(el)}`);
      db++;
    }
  }
  is(db, 12 * 150);
});

Deno.test('KIH-23 (5–6. fok): a láthatóság egyezik a pontonkénti szabály független kézi számításával (véletlen eszköz és eltolás)', async () => {
  const { kihivasLathato } = await stateModul('kihivasLathato');
  const rnd = mulberry32(11);
  const MIND = [...ALAP_ESZKOZ, 'elektronikus-zarnyito', 'kulcsmasolo', 'riasztohekker', 'muholdas-zavaro', 'videohurok', 'virusos-pendrive', 'szeffuro-robot', 'zoldhullam-program'];
  const tipusok = ['kulcsminta', 'szampar', 'aramkor', 'robot', 'allkep', 'fajlkereso', 'kodfejto'];
  const pontLathato = (fok, p, esz, el) => {
    if (!p.minijatek) return false;
    const alapVan = (!!p.profi && esz.includes(p.profi)) || (!!p.alap && esz.includes(p.alap));
    if (p.eszkozFajta === 'nagyonNehez' && !alapVan) return false;
    let k = FOKOK[fok].alapFokozat;
    if (p.eszkozFajta === 'nelkul' && !alapVan) k += 1;
    k = Math.min(3, k);
    return Math.min(3, Math.max(0, k + (el[p.minijatek] ?? 0))) < 3;
  };
  let latszik = 0, rejtett = 0;
  for (const fok of [5, 6]) for (const n of [1, 2, 3]) for (let k = 0; k < 200; k++) {
    const esz = MIND.filter(() => rnd() < 0.5);
    const el = Object.fromEntries(tipusok.map(t => [t, Math.floor(rnd() * 3) - 1]));
    el.zoldhullam = 0;
    const vart = HELYSZINEK[fok].pontok.some(p => pontLathato(fok, p, esz, el));
    is(kihivasLathato(allasN({ eszkozok: esz, hirnev: 1e6 }), `TT-${fok}0${n}`, el), vart, `TT-${fok}0${n} ${esz} ${JSON.stringify(el)}`);
    vart ? latszik++ : rejtett++;
  }
  ok(latszik > 0 && rejtett > 0, `az oracle mindkét ágat érinti (${latszik} / ${rejtett})`);
});

// ---------- tartósság és állapotgép (KIH-12, 13, 14, 17) ----------

Deno.test('KIH-12: a kapcsoló újratöltés után megmarad – a zár fokozata mindkét indításnál a kihívás szerinti (3); a megszakított indítás egy félbe', async () => {
  const h = await jatekH({ allas: allasM('TT-501', { kesz: 1, kihivas: true }, { eszkozok: ['zarfeltoro'], hirnev: 170 }) });
  const n1 = h.j.pontNyit(1, { kezzel: true });
  ok(!n1.hiba, n1.hiba);
  is(n1.futas.fokozat, 3);
  const h2 = h.ablak();
  is(h2.tar.allas().munka.kihivas, true, 'újratöltés után is be');
  const n2 = h2.j.pontNyit(1, { kezzel: true });
  ok(!n2.hiba, n2.hiba);
  is(n2.futas.fokozat, 3);
  const sor = h.adat().stat.kulcsminta[3];
  eq([sor[0], sor[1], sor[2]], [2, 0, 0], 'két indítás a 3. fokozaton, egyik sem fejeződött be (félbe)');
});

Deno.test('KIH-13: riasztás utáni menekülés alatt megmarad – a zöld hullám fokozata k(2 + 0 + 1) = 3 mindkét indításnál; jutalom fele (100 000 Ft, +40)', async () => {
  const h = await jatekH({ allas: allasM('TT-601', { kesz: 5, gyanu: 100, kihivas: true }, { eszkozok: ['forgalomiranyito'], hirnev: 270 }) });
  const n1 = h.j.pontNyit(5, { kezzel: true });
  ok(!n1.hiba, n1.hiba);
  is(n1.futas.fokozat, 3);
  const h2 = h.ablak();
  const n2 = h2.j.pontNyit(5, { kezzel: true });
  is(n2.futas.fokozat, 3);
  const p = h2.j.probalkozas({ pontIndex: n2.futas.pontIndex, nyitas: n2.futas.nyitas, proba: n2.futas.proba, siker: true });
  ok(!p.hiba, p.hiba);
  const s = esemenyek(p.esemenyek, 'siker')[0];
  eq(s.jutalom, { penz: 100000, hirnev: 40 });
  is(s.riasztasUtan, true);
});

Deno.test('KIH-14: minden küldetésvég után kikapcsol – (a) siker, (b) riasztásos siker, (c) tárgy nélküli menekülés, (d) Feladom: munka null, a következő elfogadás kihívás nélkül, a mentésben ki', () => {
  const ellenoriz = (veg, nev) => {
    is(veg.munka, null, `${nev}: munka vége`);
    const uj = S.elfogad(veg, 'TT-102').allas;
    is(uj.munka.kihivas, false, `${nev}: a következő küldetés kihívás nélkül`);
    ok(!szerializal(veg).includes('"kihivas":true'), `${nev}: a mentésben nincs kihivas: true`);
  };
  // (a) siker
  let a = S.elfogad(allasN(), 'TT-101', { kihivas: true }).allas;
  is(a.munka.kihivas, true);
  while (a.munka) a = teljesit(a).allas;
  ellenoriz(a, '(a)');
  // (b) riasztás a zsákmány után, siker a menekülésben
  const h = hibazik(allasM('TT-501', { kesz: 4, kihivas: true }, { eszkozok: ['hackerlaptop'], hirnev: 170 }), 4);
  is(h.allas.munka.kihivas, true, 'a riasztás utáni menekülés ugyanaz a munka (kihívással)');
  ellenoriz(teljesit(h.allas).allas, '(b)');
  // (c) riasztás a zsákmány előtt, tárgy nélküli menekülés
  let c = S.elfogad(allasN(), 'TT-101', { kihivas: true }).allas;
  c = teljesit(c).allas;
  c = hibazik(c, 4).allas;
  const cr = teljesit(c);
  ok(esemenyek(cr.esemenyek, 'menekult').length === 1, 'tárgy nélküli menekülés');
  ellenoriz(cr.allas, '(c)');
  // (d) Feladom
  const d = S.feladom(S.elfogad(allasN(), 'TT-101', { kihivas: true }).allas).allas;
  ellenoriz(d, '(d)');
});

Deno.test('KIH-14 (e): korlát 1, az „utolsó” küldetés Feladommal – a kapcsoló utána ki', async () => {
  const h = await jatekH({ adat: { korlat: { mod: 'db', ertek: 1, nap: '2026-12-01' } } });
  const e = h.j.elfogad('TT-101', { kihivas: true });
  ok(!e.hiba, e.hiba);
  is(e.utolso, true);
  const f = h.j.feladom();
  ok(!f.hiba, f.hiba);
  is(h.allas().munka, null);
  ok(!JSON.stringify(h.allas()).includes('"kihivas":true'));
});

Deno.test('KIH-17: migrált félbehagyott küldetés (MIG-K4) – kihívás ki, még ha a v1 munka kézzel „kihivas: true”-t is tartalmaz; kassza (4. fok, Sztetoszkóp nélkül) 1 + 1 = 2; a kész pontok és a gyanú megmarad', () => {
  const o = JSON.parse(korpusz('MIG-K4'));
  for (const nyers of [JSON.stringify(o), JSON.stringify({ ...o, munka: { ...o.munka, kihivas: true } })]) {
    const a = betolt(nyers, { ujMag: 1 }).allas;
    is(a.munka.kihivas, false);
    is(a.munka.kesz, 2); is(a.munka.gyanu, 50);
    is(nyitFok(a, 2, { kodfejto: 0 }), 2, 'kihívással 3 lenne');
  }
});

// ---------- sérült / ismeretlen értékű kapcsoló (KIH-18, 19) ----------

const munkasMentes = (kihivas, torol = false) => {
  const a = allasM('TT-301', { kesz: 1, gyanu: 40, eltolas: 1, kihivas: false }, { hirnev: 50, latott: ['szint-1'] });
  const o = JSON.parse(szerializal(a));
  if (torol) delete o.munka.kihivas; else o.munka.kihivas = kihivas;
  return JSON.stringify(o);
};

Deno.test('KIH-18: sérült vagy ismeretlen értékű kapcsoló – "igen", 1, 0, 2, −1, null, [], {}, "true" → kihívás ki + javított jelzés; a munka többi mezője megmarad; a következő mentésben a mező érvényes (ki)', () => {
  for (const ertek of ['igen', 1, 0, 2, -1, null, [], {}, 'true']) {
    const r = betolt(munkasMentes(ertek), { ujMag: 1 });
    const c = `kihivas = ${JSON.stringify(ertek)}`;
    is(r.allas.munka.kihivas, false, c);
    ok(r.javitottMezok.includes('munka.kihivas'), `${c}: javitottMezok ${r.javitottMezok}`);
    reszben(r.allas.munka, { ticket: 'TT-301', kesz: 1, gyanu: 40, eltolas: 1 }, c);
    is(JSON.parse(szerializal(r.allas)).munka.kihivas, false, `${c}: a következő mentés`);
    is(betolt(szerializal(r.allas), { ujMag: 1 }).forras, 'ep', `${c}: a javított mentés ép`);
  }
});

Deno.test('KIH-18: a hiányzó mező kihívás ki; az érvényes true / false megmarad, és oda-vissza bájtra azonos', () => {
  is(betolt(munkasMentes(false, true), { ujMag: 1 }).allas.munka.kihivas, false);
  for (const ertek of [true, false]) {
    const r = betolt(munkasMentes(ertek), { ujMag: 1 });
    is(r.allas.munka.kihivas, ertek);
    ok(!r.javitottMezok.includes('munka.kihivas'));
    const s = szerializal(r.allas);
    is(szerializal(betolt(s, { ujMag: 1 }).allas), s, 'oda-vissza bájtra azonos');
    is(JSON.parse(s).munka.kihivas, ertek);
  }
});

Deno.test('KIH-19: kapcsoló futó küldetés nélkül – munka null, nincs összeomlás; az elfogadáskor alapból ki', () => {
  const o = JSON.parse(szerializal(allasN()));
  o.kihivas = true; // idegen felső mező
  const r = betolt(JSON.stringify(o), { ujMag: 1 });
  is(r.allas.munka, null);
  is(S.elfogad(r.allas, 'TT-101').allas.munka.kihivas, false);
});

// ---------- a láthatóság és a felület forrása (KIH-24, KIH-31 forráskeresés) ----------

Deno.test('KIH-24: a figyelmeztető mondat a szövegforrásban (szó szerint) – „Nehezebb lesz, és a hiba itt is gyanús.”', async () => {
  const m = await import('../../src/szoveg-tervezet.js');
  const { szovegek } = await import('./_e8.js');
  ok(szovegek(Object.values(m)).includes('Nehezebb lesz, és a hiba itt is gyanús.'));
});
