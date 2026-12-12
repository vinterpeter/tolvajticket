// Tesztkampó (ADR-001): csak akkor él, ha az oldal szkriptjei előtt már létezik a window.__TOLVAJTICKET_TESZT__
// objektum (Playwright addInitScript). Nem olvas URL-t vagy tárolót, és nem ír semmit.
import { TIPUSOK } from './puzzles/index.js';
import { feladvany } from './puzzles/futtato.js';

export function telepitTesztKampo({ allas, makett, general, TICKET, hang }) {
  const kozos = { nyitott: null };
  const kampo = typeof window !== 'undefined' ? window.__TOLVAJTICKET_TESZT__ : undefined;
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
  });
  return kozos;
}
