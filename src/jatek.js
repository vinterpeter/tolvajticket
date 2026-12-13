// DOM nélküli összekötő (D44): tároló + állapot-átmenetek + adatkulcs + napi korlát és játékidő. Időzítőt nem indít (az app.js
// hívja az `utem`-et 5 mp-enként és elrejtéskor), így álórával és Storage-utánzattal tesztelhető.
import * as S from './state.js';
import { rogzit } from './adat.js';
import { elfogad as korlatElfogad, elfogadhato, kuldetesVege, lezaroKell, jatekidoUtem, korlatBeallit as korlatBeallitA, felold as feloldA } from './idokorlat.js';
import { FELOLD_DB, FELOLD_PERC } from './data/szamok.js';
import { lejatszhato, csillag } from './motivacio.js';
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

  /** Átmenet a tárolón át; elfogadott változásnál a haladás-írás UTÁN egyetlen adatírás. Műveletenként egy időolvasás (`t`). */
  function lep(atmenet, t = most()) {
    const elotte = tar.allas();
    const r = tar.alkalmaz(atmenet);
    if (r.hiba || r.frissitve || r.allas === elotte) return { ...r, utolso: false, lezaro: false };
    return { ...r, ...adatba(r.esemenyek ?? [], t) };
  }
  /** Egy adatkulcs-művelet a mostani idővel; igaz, ha íródott. */
  const adatMuvelet = fn => { const t = most(); return tar.modositAdat(a => fn(a, t)); };

  const eltolasok = () => Object.fromEntries(Object.entries(tar.frissitAdat().modell).map(([t, m]) => [t, m.e]));

  return {
    lep,
    /** Elfogadás; `kihivas`: Nagy kihívás (csak a `true` kapcsol be). */
    elfogad(id, { kihivas = false } = {}) {
      const t = most(), adat = tar.frissitAdat();
      if (!elfogadhato(adat, t)) return { allas: tar.allas(), esemenyek: [], hiba: 'korlat', utolso: false, lezaro: lezaroKell(adat, t, { helyzet: 'elfogadasiKiserlet' }) };
      return lep(a => S.elfogad(a, id, { kihivas: kihivas === true }), t);
    },
    pontNyit: (i, { kezzel = false } = {}) => { const t = most(), e = eltolasok(); return lep(a => S.pontNyit(a, i, { kezzel, eltolasok: e, most: t }), t); },
    /** Próbálkozás; a feladvány típusának hívás előtti Fejlődésem-állapota (`csillag`) az „Új csillag” elemhez kell. */
    probalkozas: ({ pontIndex, nyitas, proba, siker }) => {
      const t = most(), tipus = S.pontNezet(tar.allas())[pontIndex]?.minijatek;
      const elotte = tipus ? csillag(tar.frissitAdat().stat, tipus) : null;
      return lep(a => S.probalkozas(a, { pontIndex, nyitas, proba, siker, most: t, csillag: elotte }), t);
    },
    feladom: () => { const t = most(); return lep(a => S.feladom(a, { most: t }), t); },
    /** Napi korlát (szülői sarok): érvénytelen érték nem állít be semmit. */
    korlatBeallit: ({ mod, ertek }) => adatMuvelet((a, t) => korlatBeallitA(a, { mod, ertek }, t)),
    /** Mára +1 küldetés vagy +15 perc; egy hívás = egy növelés (ismételhető). */
    felold: ({ db, perc } = {}) => (db || perc ? adatMuvelet((a, t) => feloldA(a, db ? { db: FELOLD_DB } : { perc: FELOLD_PERC }, t)) : false),
    /**
     * Adatok törlése: az adatkulcs törlése, majd – csak ha az sikerült – a haladásból a függő „Új csillag” elemek. Másik fül
     * írásával ütközve a tároló előbb frissít; ilyenkor az eldobás a friss álláson még egyszer fut (review-kod-E11-1).
     */
    torolAdatok() {
      const ok = tar.torolAdatok();
      if (ok) for (let i = 0; i < 2 && tar.alkalmaz(S.csillagEldob).frissitve; i++);
      return ok;
    },
    /** Áll-e a lezáró képernyő az irányítópulton (betöltéskor / visszatéréskor); nem ír. */
    lezaroAllapot() { const t = most(); return !tar.allas().munka && lezaroKell(tar.frissitAdat(), t, { helyzet: 'iranyitopult' }); },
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
