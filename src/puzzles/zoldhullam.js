// Menekülés – zöld hullám (MIN-08): a lámpa kapcsolása a szomszédait is váltja; cél: az autónak zöld, a rendőrnek piros.
import { egesz, kever } from '../lib/rng.js';
import { ZOLDHULLAM_IDO } from '../data/szamok.js';

export const TIPUS = 'zoldhullam';
export const FOKOZATOK = 4;

const fok = x => Math.max(0, Math.min(FOKOZATOK - 1, Math.trunc(x) || 0));
// fokozat → rács (oszlop × sor) és a szükséges kapcsolások száma
const BEALLITAS = [[5, 1, 1, 2], [3, 2, 2, 2], [3, 3, 3, 3], [4, 3, 3, 4]];

/** A lámpa és szomszédai átváltanak (0 piros, 1 zöld). */
export function kapcsol(allapot, szomszedok, i) {
  const k = [...allapot];
  for (const j of [i, ...szomszedok[i]]) k[j] = 1 - k[j];
  return k;
}

// A legkevesebb kapcsolás (részhalmaz), ami a kezdőállapotot a célba viszi (≤ 2¹² eset).
function legkevesebb(f) {
  const n = f.kezdo.length, hatas = f.szomszedok.map((sz, i) => [i, ...sz].reduce((m, j) => m ^ (1 << j), 0));
  const kell = f.kezdo.reduce((m, v, i) => (v !== f.cel[i] ? m | (1 << i) : m), 0);
  const x = new Int32Array(1 << n);
  let legjobb = -1, db = Infinity;
  for (let m = 1; m < 1 << n; m++) {
    const also = 31 - Math.clz32(m & -m);
    x[m] = x[m & (m - 1)] ^ hatas[also];
    if (x[m] === kell) { const p = popcount(m); if (p < db) { db = p; legjobb = m; } }
  }
  if (kell === 0) return [];
  return legjobb < 0 ? null : Array.from({ length: n }, (_, i) => i).filter(i => legjobb & (1 << i));
}
const popcount = m => { let c = 0; for (; m; m &= m - 1) c++; return c; };

export function megold(f) {
  const k = legkevesebb(f);
  return k ? [{ kapcsolasok: k }] : [];
}

export const kezdoAllapot = () => ({ kesz: false });

export function lep(f, a, valasz) {
  const k = valasz?.kapcsolasok;
  let helyes = false;
  if (!valasz?.lejart && Array.isArray(k) && k.every(i => Number.isInteger(i) && i >= 0 && i < f.kezdo.length)) {
    const vege = k.reduce((s, i) => kapcsol(s, f.szomszedok, i), f.kezdo);
    helyes = JSON.stringify(vege) === JSON.stringify(f.cel);
  }
  return { helyes, kesz: helyes, a: helyes ? { kesz: true } : a };
}

function racs(w, h) {
  const lampak = [], szomszedok = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) lampak.push([x, y]);
  lampak.forEach(([x, y]) => szomszedok.push(
    lampak.flatMap(([u, v], j) => (Math.abs(u - x) + Math.abs(v - y) === 1 ? [j] : [])),
  ));
  return { lampak, szomszedok };
}

export function general(rng, fokozat, opciok = {}) {
  const fk = fok(fokozat), [w, h, kmin, kmax] = BEALLITAS[fk];
  const { lampak, szomszedok } = racs(w, h), n = lampak.length;
  let cel, kezdo, minLepes = 0;
  for (let i = 0; i < 50 && minLepes < kmin; i++) {
    cel = lampak.map(() => egesz(rng, 0, 1));
    if (!cel.includes(0) || !cel.includes(1)) continue;
    const m = egesz(rng, kmin, kmax);
    kezdo = kever(rng, lampak.map((_, j) => j)).slice(0, m).reduce((s, j) => kapcsol(s, szomszedok, j), cel);
    const k = legkevesebb({ kezdo, cel, szomszedok });
    minLepes = k && k.length >= Math.min(m, kmin) ? k.length : 0;
  }
  if (minLepes < 1) { // tartalék: egy kapcsolás a középső lámpán
    cel = lampak.map((_, j) => j % 2);
    kezdo = kapcsol(cel, szomszedok, Math.floor(n / 2));
    minLepes = legkevesebb({ kezdo, cel, szomszedok }).length;
  }
  const lampaIdo = opciok.lampaIdo ?? 1;
  const idokeret = ZOLDHULLAM_IDO.alap + lampaIdo * ZOLDHULLAM_IDO.szorzo * minLepes;
  const utmutato = 'Kapcsold a lámpákat, hogy a menekülőautó útján zöld, a rendőrautó útján piros legyen! Vigyázz: a lámpa a szomszédait is átkapcsolja.';
  return { tipus: TIPUS, fokozat: fk, utmutato, lampak, szomszedok, kezdo, cel, minLepes, idokeret };
}
