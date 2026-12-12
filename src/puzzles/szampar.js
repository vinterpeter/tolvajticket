// Autó bekötése – számpárok (MIN-02): a bal és jobb oszlop párjai adják a célszámot (összeg vagy különbség).
import { egesz, valaszt, kever } from '../lib/rng.js';

export const TIPUS = 'szampar';
export const FOKOZATOK = 4;

const fok = x => Math.max(0, Math.min(FOKOZATOK - 1, Math.trunc(x) || 0));
const tartomany = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const illik = (f, b, j) => (f.muvelet === '-' ? b - j : b + j) === f.cel;

export function general(rng, fokozat) {
  const fk = fok(fokozat);
  let cel, muvelet = '+', balok;
  if (fk === 0) { cel = 10; balok = kever(rng, tartomany(1, 9)).slice(0, 4); }
  else if (fk === 1) { cel = egesz(rng, 11, 20); balok = kever(rng, tartomany(1, cel - 1)).slice(0, 4); }
  else if (fk === 2) { muvelet = '-'; cel = egesz(rng, 3, 9); balok = kever(rng, tartomany(cel + 1, 20)).slice(0, 5); }
  else { cel = valaszt(rng, [40, 50, 60, 70, 80, 90, 100]); balok = kever(rng, tartomany(11, cel - 11)).slice(0, 5); }
  const jobbok = balok.map(b => (muvelet === '-' ? b - cel : cel - b));
  const utmutato = muvelet === '-'
    ? `Kösd össze a párokat: a bal oldali számból vedd el a jobb oldalit, és ${cel} maradjon!`
    : `Kösd össze azokat a vezetékeket, amelyeken a két szám összege ${cel}!`;
  return { tipus: TIPUS, fokozat: fk, utmutato, cel, muvelet, bal: balok, jobb: kever(rng, jobbok) };
}

export const kezdoAllapot = () => ({ parok: [] });

export function lep(f, a, valasz) {
  const { bal, jobb } = valasz ?? {};
  const szabad = Number.isInteger(bal) && Number.isInteger(jobb) && bal >= 0 && jobb >= 0
    && bal < f.bal.length && jobb < f.jobb.length && !a.parok.some(([b, j]) => b === bal || j === jobb);
  if (!szabad || !illik(f, f.bal[bal], f.jobb[jobb])) return { helyes: false, kesz: false, a };
  const uj = { parok: [...a.parok, [bal, jobb]] };
  return { helyes: true, kesz: uj.parok.length === f.bal.length, a: uj };
}

export function megold(f) {
  const foglalt = new Set(), lepesek = [];
  f.bal.forEach((b, i) => {
    const j = f.jobb.findIndex((x, k) => !foglalt.has(k) && illik(f, b, x));
    if (j >= 0) { foglalt.add(j); lepesek.push({ bal: i, jobb: j }); }
  });
  return lepesek;
}
