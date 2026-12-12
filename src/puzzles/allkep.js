// Állkép a kamera elé (MIN-05): a kamera élőképével pontosan egyező képet kell kiválasztani.
import { egesz, kever } from '../lib/rng.js';

export const TIPUS = 'allkep';
export const FOKOZATOK = 4;

const fok = x => Math.max(0, Math.min(FOKOZATOK - 1, Math.trunc(x) || 0));
const N = 4;
const js = x => JSON.stringify(x);
const forgat = g => g.map((sor, y) => sor.map((_, x) => g[g.length - 1 - x][y]));
const tukroz = g => g.map(s => [...s].reverse());

function elter(r, g, db, szinek) {
  const k = g.map(s => [...s]);
  for (const i of kever(r, Array.from({ length: N * N }, (_, i) => i)).slice(0, db)) {
    const [x, y] = [i % N, Math.floor(i / N)];
    k[y][x] = (k[y][x] + egesz(r, 1, szinek - 1)) % szinek;
  }
  return k;
}

// fokozat → színszám és a csalik fajtái
const CSALIK = [
  [4, ['elteres-sok', 'elteres-sok']],
  [5, ['elteres', 'elteres', 'elteres']],
  [5, ['forgatott', 'tukrozott', 'elteres']],
  [6, ['elteres-egy', 'forgatott', 'tukrozott']],
];

function csali(r, kep, fajta, szinek) {
  if (fajta === 'elteres-sok') return elter(r, kep, egesz(r, 4, 6), szinek);
  if (fajta === 'elteres') return elter(r, kep, egesz(r, 1, 2), szinek);
  if (fajta === 'elteres-egy') return elter(r, kep, 1, szinek);
  if (fajta === 'tukrozott') return tukroz(kep);
  let k = kep;
  for (let i = egesz(r, 1, 3); i > 0; i--) k = forgat(k);
  return k;
}

function probal(r, fk) {
  const [szinek, fajtak] = CSALIK[fk];
  const kep = Array.from({ length: N }, () => Array.from({ length: N }, () => egesz(r, 0, szinek - 1)));
  const sorrend = kever(r, [null, ...fajtak]);
  const lehetosegek = sorrend.map(fa => (fa === null ? kep : csali(r, kep, fa, szinek)));
  const csaliFajtak = fajtak.map(fa => (fa.startsWith('elteres') ? 'elteres' : fa)).sort();
  return { kep, lehetosegek, csaliFajtak };
}

const jo = f => new Set(f.lehetosegek.map(js)).size === f.lehetosegek.length && osszesMegoldas(f) === 1;

export const osszesMegoldas = f => f.lehetosegek.filter(x => js(x) === js(f.kep)).length;
export const megold = f => [{ index: f.lehetosegek.findIndex(x => js(x) === js(f.kep)) }];
export const kezdoAllapot = () => ({ kesz: false });

export function lep(f, a, valasz) {
  const i = valasz?.index;
  const helyes = Number.isInteger(i) && i >= 0 && i < f.lehetosegek.length && js(f.lehetosegek[i]) === js(f.kep);
  return { helyes, kesz: helyes, a: helyes ? { kesz: true } : a };
}

const TARTALEK = fk => {
  const kep = [[0, 1, 2, 3], [1, 2, 3, 0], [2, 0, 1, 1], [3, 3, 0, 2]];
  const egy = kep.map(s => [...s]); egy[0][0] = 3;
  const lehetosegek = fk >= 2 ? [forgat(kep), kep, tukroz(kep), egy] : [egy, kep, kep.map(s => s.map(c => (c + 1) % 4))];
  return { kep, lehetosegek, csaliFajtak: fk >= 2 ? ['elteres', 'forgatott', 'tukrozott'] : ['elteres', 'elteres'] };
};

export function general(rng, fokozat) {
  const fk = fok(fokozat);
  let f = null;
  for (let i = 0; i < 50 && !f; i++) { const p = probal(rng, fk); if (jo(p)) f = p; }
  f ??= TARTALEK(fk);
  const utmutato = fk >= 2
    ? 'Melyik kép pontosan olyan, mint a kamera képe? Vigyázz, van elforgatott és tükrözött is!'
    : 'Melyik kép pontosan olyan, mint a kamera képe? Keresd a különbségeket!';
  return { tipus: TIPUS, fokozat: fk, utmutato, ...f };
}
