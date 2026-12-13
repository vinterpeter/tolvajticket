// E6 – a kisebb módosítások egységtesztjei: nehezseg.js `nagyonNehez` (MOD-15, MOD-31 h/i), motivacio.js (Észrevétlen csak
// `riasztas === false`-ra; a `kezisiker` + `zoldhullam` típus nem számít), mentes.js `szerializal` (a `fugg` elemeinek rögzített
// kulcssorrendje), KNY-02 (nincs push/értesítés API). Szerződés: interfeszek.md E6 (nehezseg.js, motivacio.js, mentes.js).
// Elvárt értékek kézzel, a tesztesetekből és a spec-számokból.
import { deepStrictEqual as eq, strictEqual as is, ok } from 'node:assert/strict';
import * as S from '../../src/state.js';
import { pontNehezseg, vegsoFokozat } from '../../src/nehezseg.js';
import { HELYSZINEK } from '../../src/data/helyszinek.js';
import { szerializal, betolt } from '../../src/mentes.js';
import { MA, motivacio, haladas, fut, kezi, ism } from './_motivacio.js';
import { walk } from './_fajlok.js';

const pont = (fok, id) => HELYSZINEK[fok].pontok.find(p => p.id === id);
const ALAP = ['zarfeltoro', 'bekotokabel', 'drotvago', 'jelzavaro', 'fenykepes-tabla', 'hackerlaptop', 'sztetoszkop', 'forgalomiranyito'];
const PROFI = ['elektronikus-zarnyito', 'kulcsmasolo', 'riasztohekker', 'muholdas-zavaro', 'videohurok', 'virusos-pendrive', 'szeffuro-robot', 'zoldhullam-program'];

// ---------- nehezseg.js ----------

Deno.test('E6-nehezseg / MOD-15: a Riasztó (2., 3., 5., 6. fok) Drótvágó nélkül nagyonNehez = true (kiinduló 3, gyanúszorzó 2)', () => {
  for (const fok of [2, 3, 5, 6]) {
    const n = pontNehezseg(fok, pont(fok, 'riaszto'), []);
    is(n.nagyonNehez, true, `${fok}. fok`);
    is(n.kiindulo, 3, `${fok}. fok kiinduló`);
    is(n.gyanuSzorzo, 2, `${fok}. fok szorzó`);
  }
  const szef = pontNehezseg(6, pont(6, 'szef'), ['hackerlaptop']);
  is(szef.nagyonNehez, true, 'a Széf Sztetoszkóp nélkül is nagyon nehéz');
});

Deno.test('E6-nehezseg / MOD-15: Drótvágóval vagy a profi Riasztóhekkerrel (K3) nem nagyonNehez; más eszköz nem számít', () => {
  for (const fok of [2, 3, 5, 6]) {
    is(pontNehezseg(fok, pont(fok, 'riaszto'), ['drotvago']).nagyonNehez, false, `${fok}. fok Drótvágó`);
    is(pontNehezseg(fok, pont(fok, 'riaszto'), ['riasztohekker']).nagyonNehez, false, `${fok}. fok profi`);
    is(pontNehezseg(fok, pont(fok, 'riaszto'), ['zarfeltoro', 'sztetoszkop']).nagyonNehez, true, `${fok}. fok más eszköz`);
  }
  is(pontNehezseg(6, pont(6, 'szef'), ['sztetoszkop']).nagyonNehez, false);
  is(pontNehezseg(6, pont(6, 'szef'), ['szeffuro-robot']).nagyonNehez, false);
});

Deno.test('E6-nehezseg: minden más pont minden eszközállapotban nagyonNehez === false (zárt, nelkul, kötelező, menekülés)', () => {
  for (const fok of [1, 2, 3, 4, 5, 6]) {
    for (const p of HELYSZINEK[fok].pontok) {
      if (p.eszkozFajta === 'nagyonNehez') continue;
      for (const eszk of [[], ALAP, PROFI, [...ALAP, ...PROFI]]) {
        is(pontNehezseg(fok, p, eszk).nagyonNehez, false, `${fok}. fok ${p.id} (${eszk.length} eszköz)`);
      }
    }
  }
});

Deno.test('MOD-31 h: 6. fok Riasztó Drótvágó nélkül – az eltolás nem hat: +1/0 → 3, −1/1 → 2 (a pontNehezseg nagyonNehez-ével)', () => {
  const n = pontNehezseg(6, pont(6, 'riaszto'), []);
  is(n.nagyonNehez, true);
  is(vegsoFokozat(n.kiindulo, 1, 0, n.nagyonNehez), 3);
  is(vegsoFokozat(n.kiindulo, -1, 1, n.nagyonNehez), 2);
});

Deno.test('MOD-31 i: 6. fok Riasztó Drótvágóval – nem nagyonNehez: k(2−1) = 1, majd 1 − 1 = 0', () => {
  const n = pontNehezseg(6, pont(6, 'riaszto'), ['drotvago']);
  is(n.nagyonNehez, false);
  is(n.kiindulo, 2);
  is(vegsoFokozat(n.kiindulo, -1, 1, n.nagyonNehez), 0);
});

// ---------- motivacio.js ----------

const ESZREVETLEN_ERTEKEK = [
  ['hiányzó mező', undefined, true], ['undefined', undefined, false], ['0', 0, false], ['null', null, false],
  ['"false" szöveg', 'false', false], ['üres szöveg', '', false], ['"nem" szöveg', 'nem', false],
];
for (const [nev, ertek, torol] of ESZREVETLEN_ERTEKEK) {
  Deno.test(`E6-motivacio: Észrevétlen nem jár, ha a riasztas ${nev} (nem boolean false); a Teljesítve igen`, async () => {
    const { ujJelvenyek } = await motivacio('ujJelvenyek');
    const e = { t: 'kuldetesSiker', fok: 2, riasztas: ertek };
    if (torol) delete e.riasztas;
    const r = ujJelvenyek(haladas(), e, MA);
    eq(r.ujak, ['teljesitve-2']);
    is(Object.hasOwn(r.haladas.jelvenyek, 'eszrevetlen-2'), false);
  });
}

Deno.test('E6-motivacio: riasztas === false → Teljesítve és Észrevétlen; true → csak Teljesítve; 6. fok hiányzó riasztásnál Teljesítve + Finálé', async () => {
  const { ujJelvenyek } = await motivacio('ujJelvenyek');
  eq(ujJelvenyek(haladas(), { t: 'kuldetesSiker', fok: 3, riasztas: false }, MA).ujak, ['teljesitve-3', 'eszrevetlen-3']);
  eq(ujJelvenyek(haladas(), { t: 'kuldetesSiker', fok: 3, riasztas: true }, MA).ujak, ['teljesitve-3']);
  eq(ujJelvenyek(haladas(), { t: 'kuldetesSiker', fok: 6 }, MA).ujak, ['teljesitve-6', 'finale']);
});

Deno.test('E6-motivacio: kezisiker tipus zoldhullam – nincs számláló-növelés és jelvény (5 és 15 ismétlés, bármely fokozat)', async () => {
  const { ujJelvenyek } = await motivacio('ujJelvenyek');
  for (const fokozat of [0, 1, 2, 3]) {
    const r = fut(ujJelvenyek, haladas(), ism(15, kezi('zoldhullam', fokozat)));
    eq(r.ujak, [], `fokozat ${fokozat}`);
    is(r.haladas.szamlalok.zoldhullam ?? 0, 0, `fokozat ${fokozat} számláló`);
    eq(r.haladas.jelvenyek, {}, `fokozat ${fokozat} jelvények`);
  }
});

Deno.test('E6-motivacio (ellenpróba): a zoldhullam esemény lampas: true-ra számol (5. → bronz), lampas: false-ra nem', async () => {
  const { ujJelvenyek } = await motivacio('ujJelvenyek');
  const igaz = fut(ujJelvenyek, haladas(), ism(5, { t: 'zoldhullam', lampas: true, fokozat: 1 }));
  eq(igaz.ujak, ['zoldhullam-bronz']);
  is(igaz.haladas.szamlalok.zoldhullam, 5);
  const hamis = fut(ujJelvenyek, haladas(), ism(5, { t: 'zoldhullam', lampas: false, fokozat: 1 }));
  eq(hamis.ujak, []);
});

// ---------- mentes.js: a fugg elemeinek kulcssorrendje ----------

const fordit = o => Object.fromEntries(Object.entries(o).reverse());
const FUGG_KANON = [
  { t: 'atallas', jelvenyek: ['teljesitve-1', 'teljesitve-2'], finale: false },
  { t: 'szint', n: 3 },
  { t: 'jelenet', id: 'szint-2' },
  { t: 'jelvenyek', ids: ['kulcsminta-bronz', 'szampar-bronz'] },
];
const KANON_SZOVEG = {
  atallas: '{"t":"atallas","jelvenyek":["teljesitve-1","teljesitve-2"],"finale":false}',
  szint: '{"t":"szint","n":3}',
  jelenet: '{"t":"jelenet","id":"szint-2"}',
  jelvenyek: '{"t":"jelvenyek","ids":["kulcsminta-bronz","szampar-bronz"]}',
};
for (const elem of FUGG_KANON) {
  Deno.test(`E6-mentes: szerializal – a "${elem.t}" fugg-elem fordított kulcssorrendű bemenetre is a rögzített sorrendet írja`, () => {
    const a = { ...S.ujAllas(1), fugg: [fordit(elem)] };
    const b = { ...S.ujAllas(1), fugg: [elem] };
    const szoveg = szerializal(a);
    ok(szoveg.includes(`"fugg":[${KANON_SZOVEG[elem.t]}]`), `nincs a rögzített alak: ${szoveg.slice(szoveg.indexOf('"fugg"'))}`);
    is(szoveg, szerializal(b));
  });
}

Deno.test('E6-mentes: szerializal – mind a 4 elemtípus együtt, fordított kulcssorrenddel: ugyanaz a szöveg, és az oda-vissza út bájtra azonos', () => {
  const kanon = szerializal({ ...S.ujAllas(1), fugg: FUGG_KANON });
  const forditott = szerializal({ ...S.ujAllas(1), fugg: FUGG_KANON.map(fordit) });
  is(forditott, kanon);
  const r = betolt(forditott, { ujMag: 1 });
  is(r.forras, 'ep');
  is(szerializal(r.allas), kanon);
});

// ---------- KNY-02 ----------

Deno.test('KNY-02: a src/ alatti forrásban nincs Notification, PushManager, setAppBadge, periodicSync, showNotification hivatkozás', () => {
  const SRC = new URL('../../src/', import.meta.url).pathname;
  const tiltott = /\b(Notification|PushManager|setAppBadge|periodicSync|showNotification)\b/;
  const talalat = [];
  for (const p of walk(SRC).filter(f => /\.(js|mjs|html)$/.test(f))) {
    const s = Deno.readTextFileSync(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const m = s.match(tiltott);
    if (m) talalat.push(`${p.slice(SRC.length)}: ${m[0]}`);
  }
  eq(talalat, []);
});
