// Pontonkénti nehézségi eltolás (terv 4.2, D10): T/N jelek csúszó ablakban, eltolás −1…+1.
import { MODELL as M } from './data/szamok.js';

export const ujModell = () => ({ e: 0, ablak: '' });

export function ertekel(allapot, jel) {
  if (jel !== 'T' && jel !== 'N') return allapot;
  const ablak = (allapot.ablak + jel).slice(-M.ablak), n = ablak.length;
  if (n < M.minimum) return { e: allapot.e, ablak };
  const t = [...ablak].filter(c => c === 'T').length;
  const cel = t * M.felsoNev >= M.felsoSzam * n ? 1 : t * M.alsoNev <= M.alsoSzam * n ? -1 : 0;
  const uj = Math.max(-1, Math.min(1, allapot.e + cel));
  return uj !== allapot.e ? { e: uj, ablak: '' } : { e: uj, ablak };
}
