// Tesztkampó (ADR-001): csak akkor él, ha az oldal szkriptjei előtt már létezik a window.__TOLVAJTICKET_TESZT__
// objektum (Playwright addInitScript). Nem olvas URL-t vagy tárolót, és nem ír semmit.
import { TIPUSOK } from './puzzles/index.js';
import { feladvany } from './puzzles/futtato.js';

const kampoObj = () => (typeof window !== 'undefined' && window.__TOLVAJTICKET_TESZT__ !== null && typeof window.__TOLVAJTICKET_TESZT__ === 'object' ? window.__TOLVAJTICKET_TESZT__ : undefined);
const naplok = new WeakMap(); // kampóobjektumonként; kampó nélkül nincs hova gyűjteni (élesben nem nő a memória)

/** Az idő (ms): a kampó álórája, különben Date.now(). */
export const most = () => { const k = kampoObj(); return typeof k?.most === 'function' ? k.most() : Date.now(); };
/** Látható-e a lap: a kampó értéke, különben document.visibilityState (DOM nélkül igaz). */
export const lathato = () => {
  const k = kampoObj();
  if (typeof k?.lathato === 'function') return !!k.lathato();
  return typeof document === 'undefined' ? true : document.visibilityState === 'visible';
};
/** Eseményt fűz a tesztnaplóba (kimenet, ünneplés, mondatkulcs); kampó nélkül nem csinál semmit. Az adat másolódik. */
export function naplo(tipus, adat) {
  const k = kampoObj();
  if (!k) return;
  let n = naplok.get(k); if (!n) naplok.set(k, n = []);
  n.push({ tipus, adat: adat === undefined ? null : JSON.parse(JSON.stringify(adat)), t: most() });
}

export function telepitTesztKampo({ allas, makett, general, TICKET, hang, adat }) {
  const kozos = { nyitott: null };
  const kampo = kampoObj();
  if (!kampo || typeof kampo.kesz !== 'function') return kozos;
  kampo.kesz({
    allapot: () => JSON.parse(JSON.stringify(allas())),
    leiro: () => { const a = allas(); return a.munka ? general(TICKET[a.munka.ticket].fok, a.munka.mag) : null; },
    pontok: () => [...document.querySelectorAll('[data-pont]')].map(e => ({ id: e.dataset.pont, ...e.getBoundingClientRect().toJSON() })),
    /** A nyitott minijáték feladványa és a gépi megoldó lépései (a felületen ezeket kell végigkoppintani). */
    megoldas: () => {
      const f = kozos.nyitott?.futas();
      if (!f?.tipus) return null;
      const fa = feladvany(TIPUSOK[f.tipus], f.fokozat, f.mag, f.elozoMag, f.opciok);
      return { f: fa, lepesek: TIPUSOK[f.tipus].megold(fa), kezdo: TIPUSOK[f.tipus].kezdoAllapot(fa) };
    },
    makettInfo: () => makett()?.info?.() ?? null,
    hianyzoMondatok: () => hang?.hianyzoMondatok?.() ?? [],
    most, lathato,
    /** A napló másolata: [{ tipus, adat, t }]. */
    naplo: () => JSON.parse(JSON.stringify(naplok.get(kampo) ?? [])),
    /** Az adatmodul (E2) nyers állapota; addig null. */
    adat: () => (typeof adat === 'function' ? adat() : null),
  });
  return kozos;
}
