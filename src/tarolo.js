// localStorage-héj (terv 5., ADR-002): haladás-kulcs (egy írás átmenetenként, nyers szöveges ütközés-ellenőrzés két fül közt),
// adatkulcs (friss olvasás → módosítás → írás, ütközés-visszautasítás nélkül), a régi mentés egyszer írt másolata, átállás
// (terv 5.2), biztonsági másolatok, csak olvasás mód jövőbeli mentésnél, csak memória mód tárolóhibánál. clear() és idegen kulcs nincs.
import { betolt as elemez, szerializal, KULCS, ELOZO_KULCS, MAX_MERET } from './mentes.js';
import { betoltAdat, szerializalAdat, vagNapi, torolAdatok, ujAdat } from './adat.js';
import { nap } from './lib/nap.js';
import { ujAllas } from './state.js';

export { KULCS };
export const ELOZO2_KULCS = `${ELOZO_KULCS}-2`;
export const ADAT_KULCS = 'tolvajticket-v2-adat';
export const REGI_MENTES_KULCS = 'tolvajticket-v2-regi-mentes';
export const FELULIRT_KULCS = 'tolvajticket-v2-felulirt';
export const ADAT_HIBAS_KULCS = 'tolvajticket-v2-adat-hibas';
const MAX_UJRA = 5;

/** @param tarolo Storage-szerű objektum vagy azt visszaadó függvény (pl. `() => window.localStorage`). */
export function keszitTarolo(tarolo, { ujMag, most = () => Date.now() }) {
  let st = null, memoria = false, csakOlvas = false, adatCsak = false, hiba = false, utolsoNyers = null, allas = null, adat = ujAdat();
  const memoriaba = () => { memoria = true; hiba = true; };
  try { st = typeof tarolo === 'function' ? tarolo() : tarolo; if (!st) memoria = true; } catch { memoriaba(); }

  // Olvasás/írás kivételkezeléssel; hiba után az oldal újratöltéséig nincs több tárolóhívás.
  const olvas = k => { if (memoria) return { ok: false }; try { return { ok: true, ertek: st.getItem(k) }; } catch { memoriaba(); return { ok: false }; } };
  const ir = (k, v) => { if (memoria) return false; try { st.setItem(k, v); return true; } catch { memoriaba(); return false; } };
  const torol = k => { if (memoria) return; try { st.removeItem(k); } catch { memoriaba(); } };
  /** Legjobb igyekezetű írás (másolatok): a hibája nem léptet csak-memória módba. */
  const probal = (k, v) => { if (memoria) return false; try { st.setItem(k, v); return true; } catch { return false; } };
  const besorol = s => (s === null ? null : elemez(s, { ujMag }).forras);
  const atallvaIgaz = a => (a.atallva ? a : { ...a, atallva: true });
  /** A fül által ismert (betöltött vagy írt) F-értékek ujjlenyomata: egy -elozo-n álló v2 a fül korábbi állapota-e (Megerősítendő 7). */
  const ismert = new Set(), nyom = x => { let h = 2166136261; for (let i = 0; i < x.length; i++) h = Math.imul(h ^ x.charCodeAt(i), 16777619); return `${x.length}:${h >>> 0}`; };
  const lat = x => { utolsoNyers = x; if (typeof x === 'string') ismert.add(nyom(x)); };

  /**
   * Az -elozo-n álló ép v2 (a régi build hagyta) a FELULIRT_KULCS-ra; felülírható, a hibája nem akadályoz (E2-REG). `uresbe`: csak
   * üres FELULIRT-ra (Új játék, masolat foglalt ága: ott az ép -elozo megmarad; így a D42 szerint odaírt saját v2-t nem írja vissza).
   */
  function felulirtba(e, uresbe = false) {
    const f = olvas(FELULIRT_KULCS);
    if (f.ok && f.ertek !== e && (!uresbe || f.ertek === null)) probal(FELULIRT_KULCS, e);
  }

  /** A hibás nyers érték másolata; hamis, ha visszatölthető érték másolata nem sikerült. Az ép v2 az -elozo-n foglalt (mint régen a jövőbeli). */
  function masolat(nyers, forras) {
    const e = olvas(ELOZO_KULCS);
    if (!e.ok) return forras === 'uj';
    if (e.ertek === nyers) return true;
    const ef = besorol(e.ertek);
    const foglalt = forras !== 'jovobeli' && (ef === 'jovobeli' || ef === 'ep');
    if (ef === 'ep') felulirtba(e.ertek, foglalt);
    const ertek = forras === 'uj' && nyers.length > MAX_MERET ? nyers.slice(0, MAX_MERET) : nyers;
    return probal(foglalt ? ELOZO2_KULCS : ELOZO_KULCS, ertek) || forras === 'uj';
  }

  /** Haladás-írás ütközés-ellenőrzéssel: közvetlenül előtte újraolvasás. */
  function irHaladas(elvart, s) {
    const o = olvas(KULCS);
    if (!o.ok) return 'hiba';
    if (o.ertek !== elvart) return 'valtozott';
    if (!ir(KULCS, s)) return 'hiba';
    lat(s);
    return 'ok';
  }

  /** Az adatkulcs olvasása írás nélkül (az atallva és a csak-olvashatóság a döntésekhez). */
  function adatOlvas() {
    const o = olvas(ADAT_KULCS);
    if (!o.ok) return adat;
    const b = betoltAdat(o.ertek, { most: most() });
    adatCsak = b.forras === 'csakOlvas'; adat = b.adat;
    return adat;
  }

  /**
   * Adatművelet (terv 5.4): friss olvasás → elemzés → fn → vágás → írás. Sérült vagy javított kulcsnál előbb a nyers érték a HIBAS
   * kulcsra (kivéve, ha csak ablakon kívüli régi nap esett ki); a sérült helyére írt alapérték atallva: igaz (ép v2 haladás mellett fut).
   * Igaz, ha az adat a tárolóban van (írva, vagy nem kellett írni); hamis csak-olvasható adatnál és írási hibánál / csak-memória módban.
   */
  function adatIr(fn) {
    if (csakOlvas) return false;
    const o = olvas(ADAT_KULCS);
    let nyers = null;
    if (o.ok) {
      nyers = o.ertek;
      const b = betoltAdat(nyers, { most: most() });
      adatCsak = b.forras === 'csakOlvas';
      if (adatCsak) { adat = b.adat; return false; }
      if (b.forras === 'uj' || (b.forras === 'javitott' && b.javitottMezok.some(m => m !== 'napi.regi'))) probal(ADAT_HIBAS_KULCS, nyers.slice(0, MAX_MERET));
      adat = b.forras === 'uj' ? atallvaIgaz(b.adat) : b.adat;
    } else if (adatCsak) return false;
    adat = vagNapi(fn(adat), nap(most()));
    if (!o.ok) return false;
    const s = szerializalAdat(adat);
    return s === nyers || ir(ADAT_KULCS, s);
  }

  /**
   * A haladás-kulcs nyers értékének feldolgozása (terv 5.1, 5.2). `betolteskor`: az új haladás (nincs / sérült) azonnal íródik.
   * `ujra`: újra talált régi mentés (D7, D39). `sajat`: a fül utolsó ismert F-je a feldolgozás előtt (Megerősítendő 7: ha ép v2, a
   * FELULIRT-ra kerül az -elozo után, ha az -elozo nem ép v2 vagy a fül egy korábbi állapota). Visszaad: a besorolás + `atallas`, vagy `{ ujra: true }`, ha az F közben megváltozott.
   */
  function feldolgoz(nyers, { betolteskor, ujra, sajat }) {
    const atallva = ujra || adatOlvas().atallva;
    const r = elemez(nyers, { ujMag, atallva });
    allas = r.allas; lat(nyers); csakOlvas = r.forras === 'jovobeli';
    const ki = (atallas = null) => ({ ...r, atallas });
    if (r.forras === 'regi') {
      // a -elozo szabályt nem hívja (a v1 másolata az M); minden más írás előtt az -elozo ép v2-je a FELULIRT-ra
      // a fül saját v2-je utána, ha az -elozo nem ép v2, vagy csak a fül egy korábbi állapota (így a frissebb nyer)
      const e = olvas(ELOZO_KULCS), ep = e.ok && besorol(e.ertek) === 'ep';
      if (ep) felulirtba(e.ertek);
      if (sajat !== null && besorol(sajat) === 'ep' && (!ep || ismert.has(nyom(e.ertek)))) felulirtba(sajat);
      const atallas = atallva ? 'ujraTalalt' : 'elso';
      const m = olvas(REGI_MENTES_KULCS);
      if (m.ok && m.ertek === null && !ir(REGI_MENTES_KULCS, nyers)) return ki(atallas); // csak memória: v2 sem íródik
      if (irHaladas(nyers, szerializal(allas)) === 'valtozott') return { ujra: true, regi: true };
      return ki(atallas);
    }
    if (r.forras === 'ep') return ki();
    if (r.forras === 'uj') {
      if (!atallva) { const m = olvas(REGI_MENTES_KULCS); if (m.ok && m.ertek === null) probal(REGI_MENTES_KULCS, String(nyers)); } // D33
      masolat(String(nyers), 'uj');
    } else if (r.forras !== 'nincs' && !masolat(String(nyers), r.forras)) memoriaba();
    if (betolteskor && (r.forras === 'uj' || r.forras === 'nincs') && irHaladas(nyers, szerializal(allas)) === 'valtozott') return { ujra: true };
    return ki();
  }

  /** Feldolgozás újrakezdéssel, ha az F a két írás közt megváltozott (régi fül; D39: utána „újra talált” módban). */
  function feldolgozUjra(olvasott, opciok) {
    let nyers = olvasott, ujra = opciok.ujra;
    const sajat = utolsoNyers;
    for (let i = 0; i < MAX_UJRA; i++) {
      const r = feldolgoz(nyers, { ...opciok, ujra, sajat });
      if (!r.ujra) return r;
      ujra ||= r.regi;
      const o = olvas(KULCS);
      if (!o.ok) break;
      nyers = o.ertek;
    }
    memoriaba(); // folyamatosan változó tároló: nem írunk tovább
    return { allas, forras: 'uj', javitottMezok: [], atallas: null };
  }

  return {
    betolt() {
      const o = olvas(KULCS);
      if (!o.ok) { allas = ujAllas(ujMag); return { allas, forras: 'nincs', javitottMezok: [], atallas: null }; }
      const r = feldolgozUjra(o.ertek, { betolteskor: true, ujra: false });
      if (!memoria && !csakOlvas) adatIr(atallvaIgaz); // 5.2/5.: a v2 után az atallva (pótolja is); sérült adatkulcs → HIBAS + alapérték
      return { allas, forras: r.forras, javitottMezok: r.javitottMezok, atallas: r.atallas };
    },
    allas: () => allas,
    adat: () => adat,
    mentesiHiba: () => hiba,
    csakOlvas: () => csakOlvas,
    adatCsakOlvas: () => csakOlvas || adatCsak,

    /** Átmenet alkalmazása: ütközésnél frissít és nem alkalmaz (talált régi F → az adat atallva-ja szerint, mint a betolt); sikeres változásnál egy írás. */
    alkalmaz(atmenet) {
      if (csakOlvas) return { allas, esemenyek: [], hiba: 'csakOlvas', kovetkezo: { folytat: false } };
      const o = olvas(KULCS);
      if (o.ok && o.ertek !== utolsoNyers) {
        const r = feldolgozUjra(o.ertek, { betolteskor: false, ujra: false });
        return { allas, esemenyek: [], frissitve: true, torolve: r.forras === 'nincs', forras: r.forras, atallas: r.atallas, kovetkezo: { folytat: false } };
      }
      const r = atmenet(allas);
      if (r.hiba || r.allas === allas) return r;
      allas = r.allas;
      const s = szerializal(allas);
      if (ir(KULCS, s)) lat(s);
      return r;
    },

    /** Adatművelet: fn(adat) → új adat; hamis, ha nem került a tárolóba (csak-olvasható adat, írási hiba, csak-memória mód). */
    modositAdat: fn => adatIr(fn),
    /** Az adatkulcs újraolvasása (a `storage` eseményhez). */
    frissitAdat: () => adatOlvas(),
    /** Adatok törlése (terv 3.3): csak az adatkulcs mezői. */
    torolAdatok: () => adatIr(a => torolAdatok(a, nap(most()))),

    /** Új játék (megerősítés után): csak olvasás módban is írhat; a jövőbeli és az ép v2 másolatot megtartja; az adatból csak az atallva. */
    ujJatek(mag) {
      allas = ujAllas(mag); csakOlvas = false;
      const e = olvas(ELOZO_KULCS);
      if (e.ok && e.ertek !== null) {
        const ef = besorol(e.ertek);
        if (ef === 'ep') felulirtba(e.ertek, true);
        else if (ef !== 'jovobeli') torol(ELOZO_KULCS);
      }
      torol(ELOZO2_KULCS);
      const s = szerializal(allas);
      if (ir(KULCS, s)) lat(s);
      adatIr(atallvaIgaz);
      return allas;
    },
  };
}
