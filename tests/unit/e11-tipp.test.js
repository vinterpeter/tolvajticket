// E11 – „Itt találkozol vele” tipp (src/tipp.js, tiszta). Tesztesetek: TIPP-01…TIPP-14, TIPP-20, TIPP-21 (egységszint); CSI-01 / CSI-06 / CSI-07 (Mód. 1) tipp-része.
// Szerződés: interfeszek.md „E11 – „Itt találkozol vele””: tippek(haladas, stat) → { ures, sorok: [{ tipus, valtozat: 'itt'|'szinten'|'kell', fok, eszkoz: id|null, kuldetes: id|null }] }
// (csak a csillag === 0 típusokra); koppinthato(sor, { elfogadhatoMa, munkaNyitva }). A várt értékek a 24.4 kézzel számolt tábla szerint (nem a src/data/helyszinek.js-ből számolva).
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import { SZINTKUSZOB } from '../../src/data/szamok.js';
import { betolt } from '../../src/mentes.js';
import { haladas } from './_motivacio.js';
import { korpusz } from './_tarolo.js';
import { kommentNelkul, SRC, szovegek } from './_e8.js';
import { tippModul, TIPUSOK, ALAP_ESZKOZ, statTipus, tiszta, nehez, felbe, automata, nullasSorok } from './_e11.js';
import { fagy } from './_e6.js';

const hal = (szint, eszkozok = [], keszek = []) => haladas({ hirnev: SZINTKUSZOB[szint - 1], eszkozok, keszek });
const tippek = async (h, stat = {}) => (await tippModul('tippek')).tippek(h, stat);
const sorOf = (r, t) => r.sorok.find(x => x.tipus === t);
/** Egy sor: [változat, fok, eszköz, küldetés]. */
const alak = s => (s ? [s.valtozat, s.fok, s.eszkoz, s.kuldetes] : null);
/** A várt táblázat: { típus: [változat, fok, eszköz, küldetés] } – a sorok pontosan ezek (a többi típusnak nincs sora). */
function vart(r, tabla, nev = '') {
  eq(r.sorok.map(s => s.tipus).sort(), Object.keys(tabla).sort(), `${nev}: a sorok típusai`);
  for (const [t, v] of Object.entries(tabla)) eq(alak(sorOf(r, t)), v, `${nev}: ${t}`);
}
const itt = (fok, kuldetes) => ['itt', fok, null, kuldetes];
const szinten = fok => ['szinten', fok, null, null];
const kell = (fok, eszkoz) => ['kell', fok, eszkoz, null];

// ---------- a típus-párosítás ----------

Deno.test('TIPP-01: KEPESSEG_TIPUS – a Játékszámok párosítása, 8 elem: mind a 8 feladvány-típus szerepel (kulcsként vagy értékként)', async () => {
  const { KEPESSEG_TIPUS } = await tippModul('KEPESSEG_TIPUS');
  const elemek = Array.isArray(KEPESSEG_TIPUS) ? KEPESSEG_TIPUS.flatMap(x => (Array.isArray(x) ? x : typeof x === 'object' && x ? Object.values(x) : [x]))
    : [...Object.keys(KEPESSEG_TIPUS), ...Object.values(KEPESSEG_TIPUS).flat()];
  for (const t of TIPUSOK) ok(elemek.includes(t), `hiányzik: ${t}`);
  is(Array.isArray(KEPESSEG_TIPUS) ? KEPESSEG_TIPUS.length : Object.keys(KEPESSEG_TIPUS).length, 8);
});

Deno.test('TIPP-01: mind a 8 képesség – a helyszín foka a legkisebb fok, ahol a típus feladvány (ok és okozat: lámpás menekülés); 6. szinten, eszköz nélkül: a „kell hozzá” a pontsor első kötelező eszköze a típus pontjáig', async () => {
  const r = await tippek(hal(6));
  vart(r, {
    szampar: itt(1, 'TT-101'), kulcsminta: itt(1, 'TT-101'), aramkor: itt(2, 'TT-201'),
    robot: kell(3, 'jelzavaro'), zoldhullam: kell(3, 'jelzavaro'),
    allkep: kell(4, 'fenykepes-tabla'), kodfejto: kell(4, 'fenykepes-tabla'), fajlkereso: kell(5, 'fenykepes-tabla'),
  }, '6. szint, eszköz nélkül');
  is(r.ures, true);
});

Deno.test('TIPP-01/21: minden alap eszközzel, 6. szinten: mind „itt”, a legalacsonyabb helyszínnel (térlátás: Átlagos autó, nem Bankfiók – a riasztót bárhogy oldották is meg)', async () => {
  const r = await tippek(hal(6, ALAP_ESZKOZ));
  vart(r, {
    szampar: itt(1, 'TT-101'), kulcsminta: itt(1, 'TT-101'), aramkor: itt(2, 'TT-201'), robot: itt(3, 'TT-301'), zoldhullam: itt(3, 'TT-301'),
    allkep: itt(4, 'TT-401'), kodfejto: itt(4, 'TT-401'), fajlkereso: itt(5, 'TT-501'),
  });
  const mind = [...ALAP_ESZKOZ, 'riasztohekker'];
  eq(alak(sorOf(await tippek(hal(6, mind, ['TT-201', 'TT-202', 'TT-203'])), 'aramkor')), itt(2, 'TT-201'), 'a mind kész helyszínen az első');
});

// ---------- a változatok ----------

Deno.test('TIPP-02 (CSI-01 Mód. 1): üres Fejlődésem, 1. szint, eszköz nélkül – ures: true, 8 sor; minták és összeadás-kivonás „itt”, a többi „szinten nyílik”', async () => {
  const r = await tippek(hal(1));
  is(r.ures, true);
  vart(r, {
    szampar: itt(1, 'TT-101'), kulcsminta: itt(1, 'TT-101'), aramkor: szinten(2), robot: szinten(3), zoldhullam: szinten(3),
    allkep: szinten(4), kodfejto: szinten(4), fajlkereso: szinten(5),
  });
});

Deno.test('TIPP-03: áttérő, valós korpusz-alak (MIG-K2: 3. szint, Drótvágó + Jelzavaró, kész TT-101/102/201/202) – a kiemelt küldetés a legkisebb nem kész', async () => {
  const h = betolt(korpusz('MIG-K2'), { ujMag: 1 }).allas;
  const r = await tippek(h, {});
  vart(r, {
    szampar: itt(1, 'TT-103'), kulcsminta: itt(1, 'TT-103'), aramkor: itt(2, 'TT-203'), robot: itt(3, 'TT-301'), zoldhullam: itt(3, 'TT-301'),
    allkep: szinten(4), kodfejto: szinten(4), fajlkereso: szinten(5),
  });
});

Deno.test('TIPP-04: spec-példa „kell hozzá” – 3. szint, sem Jelzavaró, sem Műholdas zavaró: ok és okozat és irányok: Sportautó – kell hozzá: Jelzavaró', async () => {
  const r = await tippek(hal(3));
  eq(alak(sorOf(r, 'robot')), kell(3, 'jelzavaro'));
  eq(alak(sorOf(r, 'zoldhullam')), kell(3, 'jelzavaro'));
});

Deno.test('TIPP-05: a profi eszköz kiváltja – 3. szint, csak Műholdas zavaró: irányok, ok és okozat „itt”', async () => {
  const r = await tippek(hal(3, ['muholdas-zavaro']));
  eq(alak(sorOf(r, 'robot')), itt(3, 'TT-301'));
  eq(alak(sorOf(r, 'zoldhullam')), itt(3, 'TT-301'));
});

Deno.test('TIPP-06: Ékszerbolt – a pontsor szerinti első hiányzó eszköz (óra, 5. szint): (a) semmi → tábla; (b) tábla → laptop; (c) csak Videóhurok-doboz → laptop; (d) Vírusos pendrive → tábla; (e) tábla + laptop → itt', async () => {
  const fajl = async esz => alak(sorOf(await tippek(hal(5, esz)), 'fajlkereso'));
  eq(await fajl([]), kell(5, 'fenykepes-tabla'), '(a)');
  eq(await fajl(['fenykepes-tabla']), kell(5, 'hackerlaptop'), '(b)');
  eq(await fajl(['videohurok']), kell(5, 'hackerlaptop'), '(c)');
  eq(await fajl(['virusos-pendrive']), kell(5, 'fenykepes-tabla'), '(d)');
  eq(await fajl(['fenykepes-tabla', 'hackerlaptop']), itt(5, 'TT-501'), '(e)');
  eq(await fajl(['videohurok', 'virusos-pendrive']), itt(5, 'TT-501'), '(f) mindkét profi');
});

Deno.test('TIPP-07: Kisbolt – a kassza előtti kamera: (a) tábla nincs → mindkettő kell hozzá: Fényképes tábla; (b) tábla megvan, Sztetoszkóp nincs → mindkettő „itt” (a Sztetoszkóp hiánya nem számít)', async () => {
  const a = await tippek(hal(4));
  eq(alak(sorOf(a, 'allkep')), kell(4, 'fenykepes-tabla'));
  eq(alak(sorOf(a, 'kodfejto')), kell(4, 'fenykepes-tabla'));
  const b = await tippek(hal(4, ['fenykepes-tabla']));
  eq(alak(sorOf(b, 'allkep')), itt(4, 'TT-401'));
  eq(alak(sorOf(b, 'kodfejto')), itt(4, 'TT-401'));
});

Deno.test('TIPP-08: a nem kötelező pont nem ad „kell hozzá”-t – (a) 2. szint Drótvágó nélkül: térlátás itt; (b) 1. szint Zárfeltörő és kábelek nélkül: minták és összeadás-kivonás itt', async () => {
  eq(alak(sorOf(await tippek(hal(2)), 'aramkor')), itt(2, 'TT-201'));
  const b = await tippek(hal(1));
  eq(alak(sorOf(b, 'kulcsminta')), itt(1, 'TT-101'));
  eq(alak(sorOf(b, 'szampar')), itt(1, 'TT-101'));
});

Deno.test('TIPP-09: a szint megelőzi az eszközt – (a) 2. szint, Jelzavaró nélkül: Sportautó – a 3. szinten nyílik (nem „kell hozzá”); (b) 4. szint, sem tábla, sem laptop: Ékszerbolt – az 5. szinten nyílik', async () => {
  const a = await tippek(hal(2));
  eq(alak(sorOf(a, 'robot')), szinten(3));
  eq(alak(sorOf(a, 'zoldhullam')), szinten(3));
  eq(alak(sorOf(await tippek(hal(4)), 'fajlkereso')), szinten(5));
});

Deno.test('TIPP-10: szint-határ – ok és okozat, Jelzavaró megvan: 2. szinten „szinten”, 3. szinten „itt”', async () => {
  eq(alak(sorOf(await tippek(hal(2, ['jelzavaro'])), 'zoldhullam')), szinten(3));
  eq(alak(sorOf(await tippek(hal(3, ['jelzavaro'])), 'zoldhullam')), itt(3, 'TT-301'));
  eq(alak(sorOf(await tippek(hal(4, ['jelzavaro'])), 'fajlkereso')), szinten(5));
  eq(alak(sorOf(await tippek(hal(5, ['fenykepes-tabla', 'hackerlaptop'])), 'fajlkereso')), itt(5, 'TT-501'));
});

Deno.test('TIPP-14: a kiemelt küldetés – a helyszín TT-x01…x03 közül a legkisebb sorszámú nem teljesített, ha mind kész, az első (minták, 1. szint)', async () => {
  const k = async keszek => sorOf(await tippek(hal(1, [], keszek)), 'kulcsminta').kuldetes;
  is(await k([]), 'TT-101');
  is(await k(['TT-101']), 'TT-102');
  is(await k(['TT-101', 'TT-103']), 'TT-102');
  is(await k(['TT-101', 'TT-102', 'TT-103']), 'TT-101');
  is(await k(['TT-102']), 'TT-101');
});

// ---------- „még nem próbált”, üres állapot ----------

Deno.test('TIPP-11 (CSI-07 Mód. 1): „még nem próbált” – 3 félbe, 5 automata, ok és okozat csak egyszerű meneküléssel: 0 csillag és tipp; egy nehéz kimenet (Gyakorlod) és egy tiszta kimenet: nincs tipp', async () => {
  const h = hal(1);
  const sor = async stat => sorOf(await tippek(h, stat), 'kulcsminta');
  ok(await sor({ kulcsminta: statTipus(...felbe(0, 3)) }), '(a) 3 félbe');
  ok(await sor({ kulcsminta: statTipus(...automata(0, 5)) }), '(b) 5 automata');
  ok(await sor({ kulcsminta: statTipus(...felbe(0, 3), ...automata(1, 5)) }), '(a)+(b)');
  ok(await sor({ zoldhullam: statTipus(...tiszta(0)) }), 'másik típus kimenete nem számít');
  is(await sor({ kulcsminta: statTipus(...nehez(0)) }), undefined, '(d) egy nehéz kimenet: 1 csillag Gyakorlod');
  is(await sor({ kulcsminta: statTipus(...tiszta(0)) }), undefined, '(e) egy tiszta kimenet');
});

Deno.test('TIPP-12 (CSI-01 / CSI-06 Mód. 1): a fejléc csak a teljesen üres Fejlődésemnél – (a) 8 × 0 csillag: ures, 8 sor; (b) egy Gyakorlod: nem üres, 7 sor; (c) mind a 8-nak van csillaga: nem üres, nincs sor', async () => {
  const a = await tippek(hal(3, ['jelzavaro']), {});
  is(a.ures, true); is(a.sorok.length, 8);
  const b = await tippek(hal(3, ['jelzavaro']), { robot: statTipus(...nehez(1)) });
  is(b.ures, false); is(b.sorok.length, 7);
  ok(!sorOf(b, 'robot'));
  const stat = Object.fromEntries(TIPUSOK.map(t => [t, statTipus(...tiszta(0))]));
  const c = await tippek(hal(6, ALAP_ESZKOZ), stat);
  is(c.ures, false); eq(c.sorok, []);
});

Deno.test('TIPP-12: csak az automata / félbe kimenetű statisztika is „üres” Fejlődésem (a csillag 0)', async () => {
  const stat = Object.fromEntries(TIPUSOK.map(t => [t, statTipus(...felbe(0, 2), ...automata(1, 3))]));
  const r = await tippek(hal(1), stat);
  is(r.ures, true); is(r.sorok.length, 8);
});

Deno.test('TIPP-17: a tipp eltűnik az első kimenet után – 2 csillag Már tudod (tiszta 1) és 1 csillag Gyakorlod (nehéz 0): a két tipp és a fejléc eltűnt, 6 tipp marad', async () => {
  const r = await tippek(hal(1), { kulcsminta: statTipus(...tiszta(1)), szampar: statTipus(...nehez(0)) });
  is(r.ures, false);
  eq(r.sorok.map(s => s.tipus).sort(), ['allkep', 'aramkor', 'fajlkereso', 'kodfejto', 'robot', 'zoldhullam']);
});

Deno.test('TIPP-20: vásárlás után frissül – a Jelzavaró megvétele után a Sportautó „itt”, a legkisebb nem kész küldetéssel', async () => {
  const elotte = await tippek(hal(3, [], ['TT-301']));
  eq(alak(sorOf(elotte, 'robot')), kell(3, 'jelzavaro'));
  eq(alak(sorOf(await tippek(hal(3, ['jelzavaro'], ['TT-301'])), 'robot')), itt(3, 'TT-302'));
});

Deno.test('TIPP: tisztaság és hibatűrés – a (mélyen fagyasztott) bemenet nem módosul; érvénytelen stat nem dob; minden típus legfeljebb egy sorban, csak ismert típus', async () => {
  const h = fagy(hal(5, ['jelzavaro'])), stat = fagy({ kulcsminta: statTipus(...tiszta(0)) });
  const r = await tippek(h, stat);
  ok(Array.isArray(r.sorok));
  for (const rossz of [{ ufo: 5, kulcsminta: 'x', szampar: [[1]], robot: null }, undefined, null, []]) {
    const x = await tippek(hal(2), rossz);
    ok(Array.isArray(x.sorok) && typeof x.ures === 'boolean');
    const tipusok = x.sorok.map(s => s.tipus);
    is(new Set(tipusok).size, tipusok.length);
    ok(tipusok.every(t => TIPUSOK.includes(t)));
  }
  eq(Object.keys(r).sort(), ['sorok', 'ures']);
  for (const s of r.sorok) eq(Object.keys(s).sort(), ['eszkoz', 'fok', 'kuldetes', 'tipus', 'valtozat']);
});

// ---------- koppinthatóság (TIPP-13) ----------

Deno.test('TIPP-13: koppinthato – csak az „itt” változat, ha ma elfogadható és nincs nyitott küldetés; „szinten” és „kell” sosem', async () => {
  const { koppinthato } = await tippModul('koppinthato');
  const sor = valtozat => ({ tipus: 'kulcsminta', valtozat, fok: 1, eszkoz: valtozat === 'kell' ? 'jelzavaro' : null, kuldetes: valtozat === 'itt' ? 'TT-101' : null });
  is(koppinthato(sor('itt'), { elfogadhatoMa: true, munkaNyitva: false }), true, '(a) elfogadható, nincs futó küldetés');
  is(koppinthato(sor('itt'), { elfogadhatoMa: false, munkaNyitva: false }), false, '(b) a nap lezárva');
  is(koppinthato(sor('itt'), { elfogadhatoMa: true, munkaNyitva: true }), false, '(c) folyamatban lévő küldetés');
  is(koppinthato(sor('itt'), { elfogadhatoMa: false, munkaNyitva: true }), false);
  for (const v of ['szinten', 'kell']) for (const e of [true, false]) for (const m of [true, false]) is(koppinthato(sor(v), { elfogadhatoMa: e, munkaNyitva: m }), false, `(f) ${v} ${e} ${m}`);
});

// ---------- szöveg és felület (forráskeresés) ----------

const olvas = ut => { try { return kommentNelkul(Deno.readTextFileSync(`${SRC}${ut}`)); } catch { throw new Error(`HIÁNYZIK: src/${ut} nem olvasható`); } };

Deno.test('TIPP: src/tipp.js tiszta – nincs DOM, óra, véletlen, UI- vagy hang-import', () => {
  const s = olvas('tipp.js');
  for (const t of [/\bdocument\b/, /\bwindow\b/, /Date\.now/, /Math\.random/, /localStorage/, /from\s+['"][^'"]*(ui\/|audio|hang|beszed)/]) ok(!t.test(s), `tiltott: ${t}`);
});

Deno.test('TIPP-02/04/06 (K1): a tipp-szövegek a szövegforrásban – „Itt találkozol vele”, „kell hozzá”, „szinten nyílik”; az „Új csillag!” fejléc szó szerint', async () => {
  const forras = olvas('szoveg-tervezet.js');
  for (const r of ['Itt találkozol vele', 'kell hozzá', 'nyílik']) ok(forras.includes(r), `hiányzik a szövegforrásból: „${r}”`);
  const m = await import('../../src/szoveg-tervezet.js');
  ok(szovegek(Object.values(m)).includes('Új csillag!'), '„Új csillag!”');
});

Deno.test('TIPP-02/03/19 (bekötés): a felület a tippek / koppinthato függvényt használja; a kiemelt küldetés `data-kiemelt` jelölést kap', () => {
  const ui = olvas('ui/motivacio-ui.js') + olvas('app.js');
  ok(/tippek/.test(ui), 'tippek használata');
  ok(/koppinthato/.test(ui), 'koppinthato használata');
  ok(/data-kiemelt/.test(ui), 'data-kiemelt');
});
