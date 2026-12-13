// E2 tesztsegédek: Storage-utánzat írási naplóval és hibainjektálással, kulcsnevek (a terv szerinti szó szerinti nevek:
// a tesztek nem a kódból veszik, így a kulcsnév elírása is bukik), korpusz-olvasás, SHA-256.
import { ok } from 'node:assert/strict';
import { keszitTarolo } from '../../src/tarolo.js';

/** A terv/ADR-002 kulcsai. F = haladás, M = a régi nyers mentés másolata. */
export const K = {
  F: 'tolvajticket-v1', E1: 'tolvajticket-v1-elozo', E2: 'tolvajticket-v1-elozo-2', B: 'tolvajticket-beallitas',
  M: 'tolvajticket-v2-regi-mentes', ADAT: 'tolvajticket-v2-adat', FEL: 'tolvajticket-v2-felulirt', HIBAS: 'tolvajticket-v2-adat-hibas',
};
export const SAJAT = new Set(Object.values(K));
export const IDEGEN = { 'minisziget-v1': '{"x":[1,2,3]}', hackerszimulator: 'ÁÉŐ-nyers-érték', idegen: '' };

export const MOST = new Date(2026, 11, 14, 10, 0, 0).getTime(); // helyi 2026-12-14 10:00
export const MA = '2026-12-14';

export const korpusz = id => Deno.readTextFileSync(new URL(`../korpusz/${id}.json`, import.meta.url));

/**
 * Storage-utánzat.
 * - `naplo`: minden hívás sorban ({ m: 'set'|'remove'|'clear'|'dob', k, v }); `irasok()`: csak a sikeres set/remove.
 * - `dobIr`: kulcsok, amelyek `setItem`-je kivételt dob (kvóta); `dobMeret`: { kulcs: n } – n karakternél hosszabb érték dob.
 * - `limit`: ennyi sikeres írás (set/remove) után minden további írás kivételt dob (összeomlás-injektálás: a hívó a tárolót eldobja).
 * - `elott(k, v, s)` / `utan(k, v, s)`: horog minden sikeres `setItem` előtt/után (pl. a „régi fül” közbeírása); egyszer használatos
 *   horgot a hívó maga kapcsol ki (`s.elott = null`).
 */
export function hamis(kezdo = {}) {
  const t = new Map(Object.entries(kezdo));
  const s = {
    t, naplo: [], dobIr: new Set(), dobMeret: {}, limit: Infinity, iras: 0, elott: null, utan: null, clearHivas: 0,
    getItem: k => (t.has(k) ? t.get(k) : null),
    setItem(k, v) {
      v = String(v);
      if (s.iras >= s.limit || s.dobIr.has(k) || (k in s.dobMeret && v.length > s.dobMeret[k])) { s.naplo.push({ m: 'dob', k }); throw new Error('QuotaExceededError'); }
      s.elott?.(k, v, s);
      t.set(k, v); s.iras++; s.naplo.push({ m: 'set', k, v });
      s.utan?.(k, v, s);
    },
    removeItem(k) {
      if (s.iras >= s.limit) { s.naplo.push({ m: 'dob', k }); throw new Error('QuotaExceededError'); }
      t.delete(k); s.iras++; s.naplo.push({ m: 'remove', k });
    },
    clear() { s.clearHivas++; s.naplo.push({ m: 'clear' }); t.clear(); },
    key: i => [...t.keys()][i] ?? null,
    get length() { return t.size; },
    irasok: () => s.naplo.filter(x => x.m === 'set' || x.m === 'remove'),
    /** A közvetlen (a tárolót megkerülő) beírás: a „másik fül / régi build” írása – nem kerül a naplóba. */
    kivulrol(k, v) { t.set(k, v); },
    /** Az állapot pillanatképe és visszaállítása (a tároló kulcsai, a naplóhorgok nélkül). */
    mentes: () => new Map(t),
  };
  return s;
}

export const klon = (st, kezdo) => hamis(Object.fromEntries(kezdo ?? st.t));

export const keszit = (st, extra = {}) => keszitTarolo(st, { ujMag: 777, most: () => MOST, ...extra });

export const sha = async s => {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
};

/** A kulcs értéke a tárolóban (null, ha nincs). */
export const ert = (st, k) => st.getItem(k);
export const json = (st, k) => { const v = st.getItem(k); if (v === null) throw new Error(`HIÁNYZIK a kulcs: ${k}`); return JSON.parse(v); };
export const v2Szoveg = nyers => typeof nyers === 'string' && nyers.startsWith('{"v":2,');
/** Egy kulcsra irányuló sikeres írások a naplóban. */
export const irasokKulcsra = (st, k) => st.irasok().filter(x => x.k === k);

/** Átmenet: pénz +1 (a state.js-től független, hogy a teszt ne függjön a játéklogikától). */
export const noveles = a => ({ allas: { ...a, penz: a.penz + 1 }, esemenyek: [] });

/** Ép v2 haladás (K2-ből migrálva, kézzel számolt: 2 „korábban” jelvény, 1–3. szint látott, nincs függő elem). */
export const V2_K2 = (felulir = {}) => JSON.stringify({
  v: 2, penz: 3000, hirnev: 55, keszek: ['TT-101', 'TT-102', 'TT-201', 'TT-202'], eszkozok: ['drotvago', 'jelzavaro'],
  ruhak: ['kapucnis', 'bohoc'], autok: ['kombi'], ruha: 'bohoc', auto: 'kombi', munka: null, kovMag: 99,
  jelvenyek: { 'teljesitve-1': 'korabban', 'teljesitve-2': 'korabban' }, szamlalok: {}, latott: ['szint-1', 'szint-2', 'szint-3'], fugg: [],
  ...felulir,
});

/** Az adatkulcs ép tartalma a terv 3.2 rögzített sorrendjében. */
export const ADAT_EP = (felulir = {}) => JSON.stringify({
  v: 1, atallva: true,
  stat: { kulcsminta: [[3, 2, 1, 0, 4, 120, 1], [2, 1, 1, 0, 1, 60, 0], [0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]] },
  modell: { kulcsminta: { e: 1, ablak: 'TTNT' } },
  napi: { '2026-12-12': [3, 1800, 0], '2026-12-13': [3, 2400, 0], [MA]: [2, 600, 0] },
  korlat: { mod: 'db', ertek: 3, nap: '2026-12-12' },
  felold: { nap: null, db: 0, perc: 0 },
  zar: { nap: null, utolso: false, korlat: null },
  sziv: MOST - 1000,
  ...felulir,
});
export const ADAT_ALAP = () => ({
  v: 1, atallva: false, stat: {}, modell: {}, napi: {}, korlat: { mod: 'ki', ertek: 0, nap: null },
  felold: { nap: null, db: 0, perc: 0 }, zar: { nap: null, utolso: false, korlat: null }, sziv: 0,
});

/** Közös ellenőrzés: a tároló a haladást v2 szövegként írta (`{"v":2,` kezdet, D25). */
export function ellenorizV2(st, uzenet = '') {
  const f = st.getItem(K.F);
  ok(v2Szoveg(f), `${uzenet} F nem v2 szöveg: ${String(f).slice(0, 60)}`);
  return JSON.parse(f);
}
