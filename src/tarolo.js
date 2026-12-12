// localStorage-héj (terv 5. pont): egy írás átmenetenként, nyers szöveges ütközés-ellenőrzés két fül között,
// biztonsági másolat hibás mentésről, csak olvasás mód jövőbeli mentésnél, csak memória mód tárolóhibánál.
import { betolt as elemez, szerializal, KULCS, ELOZO_KULCS, MAX_MERET } from './mentes.js';
import { ujAllas } from './state.js';

export const ELOZO2_KULCS = `${ELOZO_KULCS}-2`;

/** @param tarolo Storage-szerű objektum vagy azt visszaadó függvény (pl. `() => window.localStorage`). */
export function keszitTarolo(tarolo, { ujMag }) {
  let st = null, memoria = false, csakOlvas = false, hiba = false, utolsoNyers = null, allas = null;
  const memoriaba = () => { memoria = true; hiba = true; };
  try { st = typeof tarolo === 'function' ? tarolo() : tarolo; if (!st) memoria = true; } catch { memoriaba(); }

  // Olvasás/írás kivételkezeléssel; hiba után az oldal újratöltéséig nincs több tárolóhívás.
  const olvas = k => { if (memoria) return { ok: false }; try { return { ok: true, ertek: st.getItem(k) }; } catch { memoriaba(); return { ok: false }; } };
  const ir = (k, v) => { if (memoria) return false; try { st.setItem(k, v); return true; } catch { memoriaba(); return false; } };
  const torol = k => { if (memoria) return; try { st.removeItem(k); } catch { memoriaba(); } };

  /** A hibás nyers érték másolata; hamis, ha visszatölthető érték másolata nem sikerült. */
  function masolat(nyers, forras) {
    const most = olvas(ELOZO_KULCS);
    if (!most.ok) return forras === 'uj';
    if (most.ertek === nyers) return true;
    const foglalt = most.ertek !== null && forras !== 'jovobeli' && elemez(most.ertek, { ujMag }).forras === 'jovobeli';
    const kulcs = foglalt ? ELOZO2_KULCS : ELOZO_KULCS;
    const ertek = forras === 'uj' && nyers.length > MAX_MERET ? nyers.slice(0, MAX_MERET) : nyers;
    let sikerult;
    try { st.setItem(kulcs, ertek); sikerult = true; } catch { sikerult = false; }
    return sikerult || forras === 'uj';
  }

  function feldolgoz(nyers) {
    const r = elemez(nyers, { ujMag });
    if (nyers !== null && r.forras !== 'ep' && r.forras !== 'nincs' && !masolat(String(nyers), r.forras)) memoriaba();
    utolsoNyers = nyers; allas = r.allas; csakOlvas = r.forras === 'jovobeli';
    return r;
  }

  return {
    betolt() {
      const o = olvas(KULCS);
      if (!o.ok) { allas = ujAllas(ujMag); return { allas, forras: 'nincs', javitottMezok: [] }; }
      return feldolgoz(o.ertek);
    },
    allas: () => allas,
    mentesiHiba: () => hiba,
    csakOlvas: () => csakOlvas,

    /** Átmenet alkalmazása: ütközésnél frissít és nem alkalmaz; sikeres változásnál egy írás. */
    alkalmaz(atmenet) {
      if (csakOlvas) return { allas, esemenyek: [], hiba: 'csakOlvas', kovetkezo: { folytat: false } };
      const o = olvas(KULCS);
      if (o.ok && o.ertek !== utolsoNyers) {
        const r = feldolgoz(o.ertek);
        return { allas, esemenyek: [], frissitve: true, torolve: r.forras === 'nincs', forras: r.forras, kovetkezo: { folytat: false } };
      }
      const r = atmenet(allas);
      if (r.hiba || r.allas === allas) return r;
      allas = r.allas;
      const s = szerializal(allas);
      if (ir(KULCS, s)) utolsoNyers = s;
      return r;
    },

    /** Új játék (megerősítés után): csak olvasás módban is írhat; a jövőbeli másolatot megtartja. */
    ujJatek(mag) {
      allas = ujAllas(mag); csakOlvas = false;
      const e = olvas(ELOZO_KULCS);
      if (e.ok && e.ertek !== null && elemez(e.ertek, { ujMag }).forras !== 'jovobeli') torol(ELOZO_KULCS);
      torol(ELOZO2_KULCS);
      const s = szerializal(allas);
      if (ir(KULCS, s)) utolsoNyers = s;
      return allas;
    },
  };
}
