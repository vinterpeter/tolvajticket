// Egy befejezett próbálkozás kimenete (terv 4.1): tiszta / nehez / felbe + fokozat + idő.
import { IDO_MAX_MP, TISZTA_MAX_HIBA } from './data/szamok.js';

export function kimenet({ siker, hibak, konnyitettKezdes, konnyitesKozben, ms, fokozat }) {
  const tiszta = siker && hibak <= TISZTA_MAX_HIBA && !konnyitettKezdes && !konnyitesKozben;
  const mp = typeof ms === 'number' && ms > 0 ? Math.min(IDO_MAX_MP, Math.floor(ms / 1000)) : 0;
  return { kimenet: !siker ? 'felbe' : tiszta ? 'tiszta' : 'nehez', fokozat, ido_mp: mp };
}
