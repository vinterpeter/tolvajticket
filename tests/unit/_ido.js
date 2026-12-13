// E5 közös segéd – idokorlat.test.js és jatekido.test.js. Nem teszt (nincs `.test.js`).
// Az adat alakja: interfeszek.md E2 `ujAdat()`; itt kézzel áll, hogy az E5-tesztek ne függjenek az `adat.js`-től.
const FUGGVENYEK = ['elfogadhato', 'elfogad', 'kuldetesVege', 'lezaroKell', 'korlatBeallit', 'felold', 'jatekidoUtem', 'lathatovaValt', 'jatekidoPerc'];
let _m;
export async function ido() {
  if (_m) return _m;
  let m;
  try { m = await import('../../src/idokorlat.js'); } catch (e) { throw new Error(`HIÁNYZIK: src/idokorlat.js nem tölthető be – ${e.message}`); }
  for (const n of FUGGVENYEK) if (typeof m[n] !== 'function') throw new Error(`HIÁNYZIK: src/idokorlat.js nem exportálja: ${n}`);
  return (_m = m);
}

/** Helyi idő (az eszköz időzónája) ms-ben; hónap 1…12. Az év alapból 2026. */
export const T = (ho, nap, ora = 0, perc = 0, mp = 0, ev = 2026) => new Date(ev, ho - 1, nap, ora, perc, mp).getTime();
/** A tesztek gépe Europe/Budapest? (a 23/25 órás nap esetek csak ott értelmesek) */
export const BUDAPEST = new Date(2027, 2, 28, 3, 10).getTime() - new Date(2027, 2, 28, 1, 50).getTime() === 20 * 60000
  && new Date(2027, 9, 31, 12).getTimezoneOffset() === -60 && new Date(2027, 6, 1).getTimezoneOffset() === -120;

/** Új adat (E2 `ujAdat()` alakja), felülírható mezőkkel. */
export const adat = (fel = {}) => ({
  v: 1, atallva: false, stat: {}, modell: {}, napi: {},
  korlat: { mod: 'ki', ertek: 0, nap: null }, felold: { nap: null, db: 0, perc: 0 },
  zar: { nap: null, utolso: false, korlat: null }, sziv: 0, ...fel,
});
/** Korlátos adat: mod, ertek, a beállítás napja (alapból egy régi nap, hogy ne a „ma beállított” ág fusson). */
export const korlatos = (mod, ertek, nap = '2026-12-01', fel = {}) => adat({ korlat: { mod, ertek, nap }, ...fel });
/** Napi sor beírása: [küldetés, játékidő mp, zárva]. */
export const napiba = (a, nap, kuldetes = 0, mp = 0, zarva = 0) => ({ ...a, napi: { ...a.napi, [nap]: [kuldetes, mp, zarva] } });
/** A nap sora, hiány esetén [0, 0, 0]. */
export const sor = (a, nap) => a.napi[nap] ?? [0, 0, 0];
export const mp = (a, nap) => sor(a, nap)[1];

export function melyFagyaszt(o) {
  if (o && typeof o === 'object') { for (const k of Object.keys(o)) melyFagyaszt(o[k]); Object.freeze(o); }
  return o;
}

/**
 * Egy látható ablak játéka `tol`…`ig` között `lepes` ms-os ütemmel (az `ig`-nél mindig van egy utolsó ütem).
 * Visszaad: { adat, sajat } – a módosított adat és az ablak `sajatUtolso`-ja.
 * `kezdes`: false esetén nem hív `lathatovaValt`-ot (a `sajat` paraméter adja a kezdetet).
 */
export async function jatszik(a, { tol, ig, lepes = 5000, sajat, szulo = false }) {
  const m = await ido();
  let s = sajat ?? m.lathatovaValt(tol);
  for (let t = tol + lepes; ; t += lepes) {
    const most = Math.min(t, ig);
    const r = m.jatekidoUtem(a, { most, sajatUtolso: s, szuloNezet: szulo });
    a = r.adat; s = r.sajatUtolso;
    if (most >= ig) break;
  }
  return { adat: a, sajat: s };
}
