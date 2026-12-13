// A Jelvényfal nézetmodellje (E8b): polcok, csempék, „Legközelebb” sor, gyakorlóhely. Tiszta: nincs DOM, a bemenet nem módosul.
import { FELADVANY_TIPUSOK, JELVENY_IDK, JELVENYEK } from './data/jelvenyek.js';
import { JELVENY_KUSZOB } from './data/szamok.js';
import { HELYSZINEK } from './data/helyszinek.js';
import { JELVENY_SZOVEG } from './szoveg-tervezet.js';

const META = Object.fromEntries(JELVENYEK.map(j => [j.id, j]));
const van = (o, k) => Object.hasOwn(o ?? {}, k);
const FOKOK = ['bronz', 'ezust', 'arany'];
const hat = elo => [1, 2, 3, 4, 5, 6].map(i => `${elo}-${i}`);

/** 10 polc: típusonként bronz–ezüst–arany, a helyszínek (teljesítve 1–6, észrevétlen 1–6), a Finálé. */
export const JELVENY_POLCOK = Object.freeze([
  ...FELADVANY_TIPUSOK.map(t => ({ id: t, cim: JELVENY_SZOVEG[`${t}-bronz`].nev.split(' – ')[0], idk: FOKOK.map(f => `${t}-${f}`) })),
  { id: 'helyszinek', cim: 'Helyszínek', idk: [...hat('teljesitve'), ...hat('eszrevetlen')] },
  { id: 'finale', cim: JELVENY_SZOVEG.finale.nev, idk: ['finale'] },
].map(p => Object.freeze({ ...p, idk: Object.freeze(p.idk) })));

const kuszob = fok => JELVENY_KUSZOB[fok];
const darab = (h, t) => (van(h.szamlalok, t) && Number.isInteger(h.szamlalok[t]) ? Math.max(0, h.szamlalok[t]) : 0);

function csempe(h, id) {
  const m = META[id], megvan = van(h.jelvenyek, id);
  const tipus = m.fajta === 'feladvany' ? m.tipus : null, fok = m.fajta === 'feladvany' ? m.fok : null;
  const k = fok && kuszob(fok);
  return { id, megvan, datum: megvan ? h.jelvenyek[id] : null, tipus, fok,
    szamlalo: k && !megvan ? `${Math.min(darab(h, tipus), k)} / ${k}` : null };
}

/** A fal: polcok csempékkel és a legfeljebb 3 „Legközelebb” id (típusonként csak a következő fokozat, n > 0, a hiány szerint). */
export function falModell(h) {
  const polcok = JELVENY_POLCOK.map(p => ({ id: p.id, cim: p.cim, csempek: p.idk.map(id => csempe(h, id)) }));
  const jeloltek = [];
  for (const t of FELADVANY_TIPUSOK) {
    const n = darab(h, t);
    if (n <= 0) continue;
    const fok = ['bronz', 'ezust'].find(f => !van(h.jelvenyek, `${t}-${f}`));
    if (!fok) continue;
    const id = `${t}-${fok}`;
    jeloltek.push({ id, hiany: Math.max(0, kuszob(fok) - n), i: JELVENY_IDK.indexOf(id) });
  }
  jeloltek.sort((a, b) => a.hiany - b.hiany || a.i - b.i);
  return { polcok, legkozelebb: jeloltek.slice(0, 3).map(j => j.id) };
}

/** Hol gyakorolható a jelvény a mostani szintig: `[{ fok, nev }]` (új tömb, új elemek). */
export function gyakorloHely(id, szint) {
  const m = META[id];
  if (!m) return [];
  const fokok = m.fajta === 'feladvany' ? [1, 2, 3, 4, 5, 6].filter(f => HELYSZINEK[f].pontok.some(p => p.minijatek === m.tipus))
    : m.fajta === 'finale' ? [6] : [m.helyszin];
  return fokok.filter(f => f <= szint).map(fok => ({ fok, nev: HELYSZINEK[fok].nev }));
}
