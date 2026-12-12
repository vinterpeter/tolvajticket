// Minijáték-futtató (terv 4. pont): feladvány a magból, egy állapotcsatorna (onProbalkozas), dupla beküldés szűrése.
import { mulberry32, hashMag } from '../lib/rng.js';
import { AUTOMATA_MS } from '../data/szamok.js';
import { TIPUSOK } from './index.js';

export { AUTOMATA_MS };
const MAX_UJRAHUZAS = 20;
const MEGSZAKITVA = Symbol('megszakitva');

/** A feladvány a magból; ha az előző indításéval azonos lenne, determinisztikusan újrahúz (MIN-09). */
export function feladvany(M, fokozat, mag, elozoMag, opciok) {
  const gen = m => M.general(mulberry32(m), fokozat, opciok);
  let f = gen(mag);
  if (elozoMag == null) return f;
  const regi = JSON.stringify(gen(elozoMag));
  for (let i = 1; i <= MAX_UJRAHUZAS && JSON.stringify(f) === regi; i++) f = gen(hashMag(mag, i));
  return f;
}

export async function start({ tipus, fokozat, mag, elozoMag, proba, opciok, felulet, onProbalkozas, signal, automata }) {
  const M = TIPUSOK[tipus];
  let bezarva = false;
  const bezar = () => { if (!bezarva) { bezarva = true; felulet.bezar(); } };
  const megszakit = () => { bezar(); return { siker: false, megszakitva: true }; };
  if (signal?.aborted) return megszakit();
  let jelez;
  const abort = new Promise(r => { jelez = r; });
  signal?.addEventListener('abort', () => jelez(MEGSZAKITVA), { once: true });
  const var_ = p => (signal ? Promise.race([p, abort]) : p);

  let f, a, utolsoRossz; // dupla beküldés: az utolsó rossz válasz (válasz + állapot)
  const uj = () => {
    f = feladvany(M, fokozat, mag, elozoMag, opciok);
    a = M.kezdoAllapot(f);
    utolsoRossz = null;
    felulet.megjelenit(f, a);
  };
  uj();

  const siker = async () => {
    if (await var_(onProbalkozas({ siker: true, proba })) === MEGSZAKITVA) return megszakit();
    bezar();
    return { siker: true };
  };

  if (automata) {
    if (await var_(felulet.automata(M.megold(f), AUTOMATA_MS)) === MEGSZAKITVA) return megszakit();
    return siker();
  }

  for (;;) {
    const valasz = await var_(felulet.valaszra());
    if (valasz === MEGSZAKITVA || signal?.aborted) return megszakit();
    const kulcs = JSON.stringify([valasz ?? null, a]);
    if (kulcs === utolsoRossz) { felulet.visszajelzes({ ismetelt: true }, a); continue; }
    let r;
    try { r = M.lep(f, a, valasz); } catch { r = { helyes: false, kesz: false, a }; }
    felulet.visszajelzes({ helyes: r.helyes, kesz: r.kesz }, r.a);
    if (JSON.stringify(r.a) !== JSON.stringify(a)) utolsoRossz = null;
    a = r.a;
    if (r.kesz) return siker();
    if (r.helyes) continue; // részlépés: nem próbálkozás
    utolsoRossz = kulcs;
    const v = await var_(onProbalkozas({ siker: false, proba }));
    if (v === MEGSZAKITVA || !v?.folytat) return megszakit();
    proba = v.proba ?? proba;
    const ujFok = v.fokozat ?? fokozat, ujMag = v.mag ?? mag;
    if (ujFok !== fokozat || ujMag !== mag) { fokozat = ujFok; mag = ujMag; uj(); }
  }
}
