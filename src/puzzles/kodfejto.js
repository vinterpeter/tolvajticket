// Széf / kassza – kódfejtő (MIN-07): a kód számjegyei igaz nyomokból; pontosan egy megoldás (K22).
import { egesz, valaszt } from '../lib/rng.js';
import { val } from '../lib/magyar.js';

export const TIPUS = 'kodfejto';
export const FOKOZATOK = 4;

const fok = x => Math.max(0, Math.min(FOKOZATOK - 1, Math.trunc(x) || 0));
const SORSZAM = ['első', 'második', 'harmadik', 'negyedik'];
const nevelo = s => (/^[aeiouáéíóöőúüű]/.test(s) ? 'az' : 'a');
const hely = i => `${nevelo(SORSZAM[i])} ${SORSZAM[i]}`;
const Nagy = s => s[0].toUpperCase() + s.slice(1);
const osszeg = d => d.reduce((s, x) => s + x, 0);
// fokozat → jegyek száma és a nyomfajták (a gyakoriság az ismétléssel állítható)
const BEALLITAS = [
  [2, ['tobb', 'tobb', 'osszeg', 'paros', 'nagyobb', 'ertek']],
  [3, ['tobb', 'tobb', 'osszeg', 'paros', 'nagyobb', 'ertek']],
  [3, ['tobb', 'osszeg', 'kulonbseg', 'ketosszeg', 'ketosszeg', 'paros']],
  [4, ['tobb', 'osszeg', 'kulonbseg', 'ketosszeg', 'paros', 'nagyobb', 'ertek']],
];

/** A nyom felolvasható magyar mondata. */
export function nyomSzoveg(ny) {
  switch (ny.fajta) {
    case 'tobb': return `${Nagy(hely(ny.a))} szám ${val(ny.k)} több, mint ${hely(ny.b)}.`;
    case 'osszeg': return `A számok összege ${ny.s}.`;
    case 'ertek': return `${Nagy(hely(ny.a))} szám ${ny.v}.`;
    case 'paros': return `${Nagy(hely(ny.a))} szám ${ny.paros ? 'páros' : 'páratlan'}.`;
    case 'nagyobb': return `${Nagy(hely(ny.a))} szám nagyobb, mint ${hely(ny.b)}.`;
    case 'kulonbseg': return `${Nagy(hely(ny.a))} és ${hely(ny.b)} szám különbsége ${ny.k}.`;
    case 'ketosszeg': return `${Nagy(hely(ny.a))} és ${hely(ny.b)} szám összege ${ny.s}.`;
    default: return '';
  }
}

function teljesul(ny, d) {
  switch (ny.fajta) {
    case 'tobb': return d[ny.a] === d[ny.b] + ny.k;
    case 'osszeg': return osszeg(d) === ny.s;
    case 'ertek': return d[ny.a] === ny.v;
    case 'paros': return (d[ny.a] % 2 === 0) === ny.paros;
    case 'nagyobb': return d[ny.a] > d[ny.b];
    case 'kulonbseg': return Math.abs(d[ny.a] - d[ny.b]) === ny.k;
    case 'ketosszeg': return d[ny.a] + d[ny.b] === ny.s;
    default: return false;
  }
}

// Minden lehetséges kód (0–9 jegyek), jegyszámonként egyszer felépítve.
const JELOLTEK = [];
function jeloltek(n) {
  if (!JELOLTEK[n]) {
    JELOLTEK[n] = [];
    for (let k = 0; k < 10 ** n; k++) JELOLTEK[n].push(Array.from({ length: n }, (_, i) => Math.floor(k / 10 ** (n - 1 - i)) % 10));
  }
  return JELOLTEK[n];
}

function szamol(n, nyomok, max = Infinity) {
  let db = 0;
  for (const d of jeloltek(n)) if (nyomok.every(ny => teljesul(ny, d)) && ++db >= max) break;
  return db;
}

export const osszesMegoldas = f => szamol(f.jegyek, f.nyomok);

export function megold(f) {
  const d = jeloltek(f.jegyek).find(d => f.nyomok.every(ny => teljesul(ny, d)));
  return d ? [{ kod: [...d] }] : [];
}

export const kezdoAllapot = () => ({ kesz: false });

export function lep(f, a, valasz) {
  const k = valasz?.kod;
  const helyes = Array.isArray(k) && k.length === f.jegyek && k.every(x => Number.isInteger(x) && x >= 0 && x <= 9)
    && f.nyomok.every(ny => teljesul(ny, k));
  return { helyes, kesz: helyes, a: helyes ? { kesz: true } : a };
}

// Egy igaz nyom a titkos kódról (vagy null, ha a húzott fajta itt nem értelmes).
function nyom(r, d, fajtak) {
  const n = d.length, fajta = valaszt(r, fajtak);
  let a = egesz(r, 0, n - 1), b = egesz(r, 0, n - 2);
  if (b >= a) b++;
  if (fajta === 'osszeg') return { fajta, s: osszeg(d) };
  if (fajta === 'ertek') return { fajta, a, v: d[a] };
  if (fajta === 'paros') return { fajta, a, paros: d[a] % 2 === 0 };
  if (d[a] < d[b]) [a, b] = [b, a];
  if (fajta === 'tobb') return d[a] === d[b] ? null : { fajta, a, b, k: d[a] - d[b] };
  if (fajta === 'nagyobb') return d[a] === d[b] ? null : { fajta, a, b };
  const [x, y] = [Math.min(a, b), Math.max(a, b)];
  if (fajta === 'kulonbseg') return d[a] === d[b] ? null : { fajta, a: x, b: y, k: d[a] - d[b] };
  return n < 3 ? null : { fajta, a: x, b: y, s: d[a] + d[b] };
}

export function general(rng, fokozat) {
  const fk = fok(fokozat), [n, fajtak] = BEALLITAS[fk];
  const titok = Array.from({ length: n }, () => egesz(rng, 1, 9));
  let maradt = jeloltek(n), nyomok = [];
  for (let k = 0; k < 40 && maradt.length > 1; k++) {
    const ny = nyom(rng, titok, fajtak);
    if (!ny) continue;
    const szukebb = maradt.filter(d => teljesul(ny, d));
    if (szukebb.length < maradt.length) { nyomok.push(ny); maradt = szukebb; }
  }
  // tartalék: a hiányzó helyekre közvetlen nyom – így mindig pontosan egy megoldás marad
  for (let i = 0; i < n && maradt.length > 1; i++) {
    const ny = { fajta: 'ertek', a: i, v: titok[i] };
    nyomok.push(ny); maradt = maradt.filter(d => teljesul(ny, d));
  }
  // fölösleges nyomok törlése
  for (let i = nyomok.length - 1; i >= 0; i--) {
    const nelkule = nyomok.filter((_, j) => j !== i);
    if (szamol(n, nelkule, 2) === 1) nyomok = nelkule;
  }
  return {
    tipus: TIPUS, fokozat: fk, utmutato: `Találd ki a ${n} számjegyű kódot! Olvasd el a nyomokat, mindegyik igaz.`,
    jegyek: n, nyomok: nyomok.map(ny => ({ ...ny, szoveg: nyomSzoveg(ny) })),
  };
}
