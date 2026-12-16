// E4 – motivacio.js: jelvények (tesztesetek JEL-01…JEL-08, JEL-10, JEL-11, JEL-13, JEL-16/17 tiszta része; spec Játékszámok „Jelvények”,
// Megerősítendő 3; terv 4.3).
//
// SZERZŐDÉS (a tesztek ezt várják; a szöveg nem része):
//   JELVENYEK (src/data/jelvenyek.js; tömb {id,…} vagy id → {…}): minden id-hez `fajta` ∈ feladvany|teljesitve|eszrevetlen|finale;
//     feladványnál `tipus` (a TIPUSOK kulcsa) és `fok` ∈ bronz|ezust|arany; helyszínnél (teljesitve/eszrevetlen) `helyszin` 1…6.
//   ujJelvenyek(haladas, esemeny, ma) → { haladas, ujak:[id…] }; a bemenetet nem módosítja (a tesztek mélyen fagyasztják).
//   Események: { t:'kezisiker', tipus, fokozat } (fokozat = a sikeres próbálkozás fokozata 0…3; a „nagyon nehéz” pont 3);
//     { t:'zoldhullam', lampas:bool, fokozat }; { t:'kuldetesSiker', fok:1…6, riasztas:bool }; { t:'automata', tipus, fokozat }.
//   A `haladas.fugg`-ot a tesztek NEM vizsgálják (nyitott kérdés: ki teszi a `fugg`-be az új jelvényeket – lásd a jelentést).
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as S from '../../src/state.js';
import { JELVENY_IDK, FELADVANY_TIPUSOK } from '../../src/data/jelvenyek.js';
import { MA, motivacio, jelvenyMeta, deepFreeze, haladas, fut, kezi, ism, rendez } from './_motivacio.js';

const MASIK = '2026-12-20';
const uj = async () => (await motivacio('ujJelvenyek')).ujJelvenyek;

Deno.test('JEL-00 – a JELVENYEK metaadat: 37 id (JELVENY_IDK), fajta/tipus/fok/helyszín az id szerint', async () => {
  const lista = await jelvenyMeta();
  is(lista.length, 37);
  eq(lista.map(j => j.id), JELVENY_IDK);
  for (const j of lista) {
    let m;
    if ((m = j.id.match(/^(.+)-(bronz|ezust|arany)$/))) {
      is(j.fajta, 'feladvany', j.id); is(j.tipus, m[1], j.id); is(j.fok, m[2], j.id);
      ok(FELADVANY_TIPUSOK.includes(j.tipus), j.id);
    } else if ((m = j.id.match(/^(teljesitve|eszrevetlen)-([1-6])$/))) {
      is(j.fajta, m[1], j.id); is(j.helyszin, Number(m[2]), j.id);
    } else { is(j.id, 'finale'); is(j.fajta, 'finale'); }
  }
  is(lista.filter(j => j.fajta === 'feladvany').length, 24);
  is(lista.filter(j => j.fajta === 'teljesitve').length, 6);
  is(lista.filter(j => j.fajta === 'eszrevetlen').length, 6);
});

Deno.test('JEL-01 – bronz határ: 4 kézi siker után nincs, az 5. után van (dátummal); a számláló nő', async () => {
  const f = await uj();
  let h = haladas();
  for (let i = 1; i <= 4; i++) { const r = fut(f, h, [kezi('kulcsminta')]); h = r.haladas; eq(r.ujak, [], `siker ${i}`); is(h.szamlalok.kulcsminta, i); }
  eq(h.jelvenyek, {});
  const r = f(deepFreeze(structuredClone(h)), kezi('kulcsminta'), MA);
  eq(r.ujak, ['kulcsminta-bronz']);
  is(r.haladas.szamlalok.kulcsminta, 5);
  eq(r.haladas.jelvenyek, { 'kulcsminta-bronz': MA });
});

Deno.test('JEL-02 – ezüst határ: bronz az 5., ezüst a 15. kézi sikernél, egyik sem ismétlődik; a típusok számlálói függetlenek', async () => {
  const f = await uj();
  let h = haladas(); const mikor = {};
  for (let i = 1; i <= 16; i++) { const r = fut(f, h, [kezi('szampar', i % 2)]); h = r.haladas; for (const id of r.ujak) { ok(!(id in mikor), `ismétlődik: ${id}`); mikor[id] = i; } }
  eq(mikor, { 'szampar-bronz': 5, 'szampar-ezust': 15 });
  is(h.szamlalok.szampar, 16);
  is(h.szamlalok.kulcsminta ?? 0, 0);
});

Deno.test('JEL-03 – arany döntési tábla: fokozat 0, 1 nincs; 2, 3 („nagyon nehéz”) arany; a könnyítéssel csökkent 2→1 nincs, 3→2 arany', async () => {
  const f = await uj();
  for (const [fokozat, vart] of [[0, []], [1, []], [2, ['kulcsminta-arany']], [3, ['kulcsminta-arany']]]) {
    const r = f(deepFreeze(haladas()), kezi('kulcsminta', fokozat), MA);
    eq(r.ujak, vart, `fokozat ${fokozat}`);
  }
  eq(f(deepFreeze(haladas()), kezi('kulcsminta', 1), MA).ujak, [], 'ami 2-ről könnyítéssel 1-re csökkent, a sikeres próbálkozás fokozata 1');
  eq(f(deepFreeze(haladas()), kezi('kulcsminta', 2), MA).ujak, ['kulcsminta-arany'], 'ami 3-ról könnyítéssel 2-re csökkent');
});

Deno.test('JEL-04 – az automata megoldás semmit nem ad: számláló, bronz, arany sem; a helyszín-jelvények a küldetés sikeréért járnak', async () => {
  const f = await uj();
  const a = fut(f, haladas(), [...ism(5, { t: 'automata', tipus: 'kulcsminta', fokozat: 1 }), { t: 'automata', tipus: 'kulcsminta', fokozat: 3 }]);
  eq(a.ujak, []); eq(a.haladas.jelvenyek, {}); is(a.haladas.szamlalok.kulcsminta ?? 0, 0);
  eq(a.haladas.szamlalok, {});
  const k = f(deepFreeze(a.haladas), { t: 'kuldetesSiker', fok: 1, riasztas: false }, MA);
  eq(rendez(k.ujak), ['eszrevetlen-1', 'teljesitve-1']);
  is(k.haladas.szamlalok.kulcsminta ?? 0, 0);
});

Deno.test('JEL-06 – zöld hullám: az egyszerű menekülés nem számít (sem számláló, sem arany); 5 lámpás után bronz', async () => {
  const f = await uj();
  const egyszeru = fut(f, haladas(), ism(10, { t: 'zoldhullam', lampas: false, fokozat: 3 }));
  eq(egyszeru.ujak, []); is(egyszeru.haladas.szamlalok.zoldhullam ?? 0, 0); eq(egyszeru.haladas.jelvenyek, {});
  let h = egyszeru.haladas; const ujak = [];
  for (let i = 1; i <= 5; i++) { const r = fut(f, h, [{ t: 'zoldhullam', lampas: true, fokozat: 1 }]); h = r.haladas; ujak.push(...r.ujak); is(r.ujak.length, i === 5 ? 1 : 0, `lámpás ${i}`); }
  eq(ujak, ['zoldhullam-bronz']); is(h.szamlalok.zoldhullam, 5);
  eq(f(deepFreeze(haladas()), { t: 'zoldhullam', lampas: true, fokozat: 2 }, MA).ujak, ['zoldhullam-arany'], 'a lámpás menekülés fokozata is számít az aranyhoz');
});

Deno.test('JEL-07 – helyszín-jelvények: (a) 1. fok riasztás nélkül → Teljesítve + Észrevétlen; (b) 5. fok riasztással → csak Teljesítve; (c), (d) más esemény → semmi', async () => {
  const f = await uj();
  const a = f(deepFreeze(haladas()), { t: 'kuldetesSiker', fok: 1, riasztas: false }, MA);
  eq(rendez(a.ujak), ['eszrevetlen-1', 'teljesitve-1']); eq(a.haladas.jelvenyek, { 'teljesitve-1': MA, 'eszrevetlen-1': MA });
  const b = f(deepFreeze(haladas()), { t: 'kuldetesSiker', fok: 5, riasztas: true }, MA);
  eq(b.ujak, ['teljesitve-5']); eq(b.haladas.jelvenyek, { 'teljesitve-5': MA });
  for (const fok of [1, 2, 3, 4, 5, 6]) {
    const r = f(deepFreeze(haladas()), { t: 'kuldetesSiker', fok, riasztas: false }, MA);
    ok(r.ujak.includes(`teljesitve-${fok}`) && r.ujak.includes(`eszrevetlen-${fok}`), `fok ${fok}`);
    ok(r.ujak.every(id => id === 'finale' || id.endsWith(`-${fok}`)), `csak a ${fok}. fok jelvényei: ${r.ujak}`);
  }
  for (const e of [{ t: 'feladva' }, { t: 'menekules', targyNelkul: true }, { t: 'riasztas' }, {}]) {
    const r = f(deepFreeze(haladas()), e, MA); eq(r.ujak, [], JSON.stringify(e)); eq(r.haladas.jelvenyek, {});
  }
});

Deno.test('JEL-07e – az áttérő „korábban” Teljesítve-je marad; az új siker csak az Észrevétlent adja, dátummal', async () => {
  const f = await uj();
  const h = haladas({ jelvenyek: { 'teljesitve-1': 'korabban' } });
  const r = f(deepFreeze(h), { t: 'kuldetesSiker', fok: 1, riasztas: false }, MA);
  eq(r.ujak, ['eszrevetlen-1']); eq(r.haladas.jelvenyek, { 'teljesitve-1': 'korabban', 'eszrevetlen-1': MA });
});

Deno.test('JEL-08 – Finálé: az első sikeres 6. fokú küldetés adja (riasztással is), a második és az 5. fok nem', async () => {
  const f = await uj();
  const e1 = f(deepFreeze(haladas()), { t: 'kuldetesSiker', fok: 6, riasztas: false }, MA);
  eq(rendez(e1.ujak), ['eszrevetlen-6', 'finale', 'teljesitve-6']);
  eq(f(deepFreeze(haladas()), { t: 'kuldetesSiker', fok: 6, riasztas: true }, MA).ujak.sort(), ['finale', 'teljesitve-6']);
  eq(f(deepFreeze(e1.haladas), { t: 'kuldetesSiker', fok: 6, riasztas: false }, MASIK).ujak, []);
  eq(e1.haladas.jelvenyek.finale, MA);
  eq(f(deepFreeze(haladas()), { t: 'kuldetesSiker', fok: 5, riasztas: false }, MA).ujak.includes('finale'), false);
  const atterto = f(deepFreeze(haladas({ jelvenyek: { finale: 'korabban', 'teljesitve-6': 'korabban' } })), { t: 'kuldetesSiker', fok: 6, riasztas: false }, MA);
  eq(atterto.ujak, ['eszrevetlen-6']); is(atterto.haladas.jelvenyek.finale, 'korabban');
});

Deno.test('JEL-10 – Új játék nulláz: a friss állás számlálói és jelvényei üresek, 1 kézi siker nem ad bronzot', async () => {
  const f = await uj();
  const h = S.ujAllas(7);
  eq(h.szamlalok, {}); eq(h.jelvenyek, {});
  const r = f(deepFreeze({ ...h, fugg: [] }), kezi('kulcsminta'), MA);
  eq(r.ujak, []); is(r.haladas.szamlalok.kulcsminta, 1);
});

Deno.test('JEL-11 – (tiszta rész) 4 megszámolt siker után az 5. bronzot ad: a számláló a haladás része', async () => {
  const f = await uj();
  const r = f(deepFreeze(haladas({ szamlalok: { kulcsminta: 4 } })), kezi('kulcsminta'), MA);
  eq(r.ujak, ['kulcsminta-bronz']); is(r.haladas.szamlalok.kulcsminta, 5);
});

Deno.test('JEL-13 – nincs duplikáció: 30 további siker után egy bronz marad, az első dátumával', async () => {
  const f = await uj();
  let h = haladas(); const osszes = [];
  for (let i = 1; i <= 35; i++) { const r = fut(f, h, [kezi('allkep', 0)], i <= 5 ? MA : MASIK); h = r.haladas; osszes.push(...r.ujak); }
  eq(osszes, ['allkep-bronz', 'allkep-ezust']);
  is(h.jelvenyek['allkep-bronz'], MA); is(h.jelvenyek['allkep-ezust'], MASIK);
  is(h.szamlalok.allkep, 35);
});

Deno.test('JEL-13b – a „korábban” megszerzett jelvény sem íródik felül, nem kerül az ujak közé', async () => {
  const f = await uj();
  const r = f(deepFreeze(haladas({ szamlalok: { robot: 4 }, jelvenyek: { 'robot-bronz': 'korabban' } })), kezi('robot', 1), MA);
  eq(r.ujak, []); is(r.haladas.jelvenyek['robot-bronz'], 'korabban'); is(r.haladas.szamlalok.robot, 5);
});

Deno.test('JEL-17 – a „nagyon nehéz” pont kézi sikere (fokozat 3) a bronzszámlálóba is számít: 5. siker → bronz és arany', async () => {
  const f = await uj();
  const r = f(deepFreeze(haladas({ szamlalok: { aramkor: 4 } })), kezi('aramkor', 3), MA);
  eq(rendez(r.ujak), ['aramkor-arany', 'aramkor-bronz']);
});

Deno.test('JEL-18 – egy lépésben két jelvény: a 15. kézi siker 3. fokozaton ezüstöt és aranyat ad (a már meglévő bronzot nem)', async () => {
  const f = await uj();
  const r = f(deepFreeze(haladas({ szamlalok: { kodfejto: 14 }, jelvenyek: { 'kodfejto-bronz': MA } })), kezi('kodfejto', 3), MA);
  eq(rendez(r.ujak), ['kodfejto-arany', 'kodfejto-ezust']);
});

Deno.test('JEL-19 – tisztaság és védelem: a bemenet nem módosul; a többi mező változatlan; ismeretlen típus/esemény/fok semmit nem ad; az id-k ismertek', async () => {
  const f = await uj();
  const h = deepFreeze(haladas({ penz: 4200, hirnev: 33, keszek: ['TT-101'], szamlalok: { robot: 2 } }));
  const be = JSON.stringify(h);
  for (const e of [kezi('robot', 2), { t: 'kuldetesSiker', fok: 3, riasztas: false }]) {
    const r = f(h, e, MA);
    is(JSON.stringify(h), be, 'a bemenet változatlan');
    is(r.haladas.penz, 4200); is(r.haladas.hirnev, 33); eq(r.haladas.keszek, ['TT-101']);
    for (const id of r.ujak) ok(JELVENY_IDK.includes(id), id);
  }
  for (const e of [kezi('nincsilyen', 2), { t: 'kezisiker' }, { t: 'kuldetesSiker', fok: 0, riasztas: false }, { t: 'kuldetesSiker', fok: 7, riasztas: false },
    { t: 'kuldetesSiker', fok: NaN, riasztas: false }, { t: 'ismeretlen' }, { t: 'automata' }]) {
    const r = f(h, e, MA);
    eq(r.ujak, [], JSON.stringify(e)); eq(r.haladas.jelvenyek, {}, JSON.stringify(e));
    for (const k of Object.keys(r.haladas.szamlalok)) ok(FELADVANY_TIPUSOK.includes(k), `ismeretlen számláló: ${k}`);
  }
});
