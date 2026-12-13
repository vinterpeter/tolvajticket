// DOM nélküli összekötő (D44): tároló + állapot-átmenetek + adatkulcs + napi korlát és játékidő. Időzítőt nem indít (az app.js
// hívja az `utem`-et 5 mp-enként és elrejtéskor), így álórával és Storage-utánzattal tesztelhető.
import * as S from './state.js';
import { rogzit } from './adat.js';
import { elfogad as korlatElfogad, elfogadhato, kuldetesVege, lezaroKell, jatekidoUtem } from './idokorlat.js';
import { lejatszhato } from './motivacio.js';
import { nap } from './lib/nap.js';

export function keszitJatek({ tar, most = () => Date.now(), lathato = () => true }) {
  let sajatUtolso = most(), szulo = false, elozoNap = nap(most());

  /** Az adatkulcs módosítása az elfogadott átmenet eseményeiből: { utolso, lezaro }. */
  function adatba(esemenyek, t) {
    let utolso = false, lezaro = false;
    tar.modositAdat(adat => {
      let a = adat, vege = false;
      for (const e of esemenyek) {
        a = rogzit(a, e);
        if (e.tipus === 'elfogadva') { const r = korlatElfogad(a, t); a = r.adat; utolso = r.utolso; }
        else if (e.tipus === 'siker' || e.tipus === 'menekult') { a = kuldetesVege(a, { befejezesMs: t }); vege = true; }
        else if (e.tipus === 'feladva') { a = kuldetesVege(a, { befejezesMs: t, feladom: true }); vege = true; }
      }
      lezaro = vege && lezaroKell(a, t, { helyzet: 'kuldetesVege' });
      return a;
    });
    return { utolso, lezaro };
  }

  /** Átmenet a tárolón át; elfogadott változásnál a haladás-írás UTÁN egyetlen adatírás. */
  function lep(atmenet) {
    const elotte = tar.allas();
    const r = tar.alkalmaz(atmenet);
    if (r.hiba || r.frissitve || r.allas === elotte) return { ...r, utolso: false, lezaro: false };
    return { ...r, ...adatba(r.esemenyek ?? [], most()) };
  }

  const eltolasok = () => Object.fromEntries(Object.entries(tar.frissitAdat().modell).map(([t, m]) => [t, m.e]));

  return {
    lep,
    elfogad(id) {
      const t = most(), adat = tar.frissitAdat();
      if (!elfogadhato(adat, t)) return { allas: tar.allas(), esemenyek: [], hiba: 'korlat', utolso: false, lezaro: lezaroKell(adat, t, { helyzet: 'elfogadasiKiserlet' }) };
      return lep(a => S.elfogad(a, id));
    },
    pontNyit: (i, { kezzel = false } = {}) => { const e = eltolasok(); return lep(a => S.pontNyit(a, i, { kezzel, eltolasok: e, most: most() })); },
    probalkozas: ({ pontIndex, nyitas, proba, siker }) => lep(a => S.probalkozas(a, { pontIndex, nyitas, proba, siker, most: most() })),
    feladom: () => lep(a => S.feladom(a, { most: most() })),
    nyugtaz: elem => lep(a => S.nyugtaz(a, elem)),
    /** A lejátszható első függő elem, vagy null. */
    unnep({ feladvanyNyitva = false } = {}) {
      const a = tar.allas(), elem = a.fugg?.[0];
      return elem && lejatszhato(elem, { munkaNyitva: !!a.munka, feladvanyNyitva }) ? elem : null;
    },
    /** Játékidő-ütem: látható lapon (vagy az elrejtés pillanatában) és szülői nézeten kívül számol; rejtve semmit nem ír. */
    utem({ elrejtes = false } = {}) {
      const t = most();
      if ((lathato() || elrejtes) && !szulo) {
        tar.modositAdat(a => { const r = jatekidoUtem(a, { most: t, sajatUtolso, szuloNezet: false }); sajatUtolso = r.sajatUtolso; return r.adat; });
      }
      const ma = nap(t), napValtozott = ma !== elozoNap;
      elozoNap = ma;
      return { lezaro: !tar.allas().munka && lezaroKell(tar.adat(), t, { helyzet: 'iranyitopult' }), napValtozott };
    },
    lathatovaValt() { sajatUtolso = most(); },
    /** Amíg igaz, a játékidő nem számol (D6); a visszatéréskor a kihagyott idő nem számít. */
    szuloNezet(be) { szulo = !!be; if (!szulo) sajatUtolso = most(); },
    ujJatek: mag => tar.ujJatek(mag),
    allas: () => tar.allas(),
    adat: () => tar.adat(),
  };
}
