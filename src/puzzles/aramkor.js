// Riasztó kikapcsolása – áramkör-kirakó (MIN-03): forgatható vezetékdarabokból út a forrástól a célig.
import { egesz, valaszt, kever } from '../lib/rng.js';

export const TIPUS = 'aramkor';
export const FOKOZATOK = 4;

const fok = x => Math.max(0, Math.min(FOKOZATOK - 1, Math.trunc(x) || 0));
const NYIL = [[0, -1], [1, 0], [0, 1], [-1, 0]];           // irányok: 0 É, 1 K, 2 D, 3 Ny
const ALAP = { egyenes: [0, 2], kanyar: [0, 1] };          // forg = negyedfordulat az óramutató szerint
const nyilasok = (alak, forg) => ALAP[alak].map(d => (d + forg) % 4);
const MERET = [3, 4, 5, 5];

/** Az áram útja a forrásból: célba ér-e az adott forgatásokkal. */
export function osszekotve(f, forg) {
  if (!Array.isArray(forg) || forg.length !== f.darabok.length) return false;
  let { x, y } = f.forras, be = f.forras.irany;
  for (let lepes = 0; lepes <= f.w * f.h; lepes++) {
    const i = y * f.w + x, g = forg[i];
    if (!Number.isInteger(g)) return false;
    const ny = nyilasok(f.darabok[i].alak, ((g % 4) + 4) % 4), k = ny.indexOf(be);
    if (k < 0) return false;
    const ki = ny[1 - k];
    if (x === f.cel.x && y === f.cel.y && ki === f.cel.irany) return true;
    x += NYIL[ki][0]; y += NYIL[ki][1];
    if (x < 0 || y < 0 || x >= f.w || y >= f.h) return false;
    be = (ki + 2) % 4;
  }
  return false;
}

// Véletlen önelkerülő út (0, sy) → (w−1, cy), korlátos mélységi kereséssel.
function ut(r, w, h, sy, cy) {
  const latott = new Set(), sor = [];
  let keret = 4000;
  const dfs = (x, y) => {
    if (--keret < 0) return false;
    latott.add(y * w + x); sor.push([x, y]);
    if (x === w - 1 && y === cy) return true;
    for (const d of kever(r, [0, 1, 2, 3])) {
      const nx = x + NYIL[d][0], ny = y + NYIL[d][1];
      if (nx >= 0 && ny >= 0 && nx < w && ny < h && !latott.has(ny * w + nx) && dfs(nx, ny)) return true;
    }
    latott.delete(y * w + x); sor.pop();
    return false;
  };
  return dfs(0, sy) ? sor : null;
}

const irany = (a, b) => NYIL.findIndex(([dx, dy]) => a[0] + dx === b[0] && a[1] + dy === b[1]);
const kanyarszam = s => s.filter((p, i) => i > 0 && i < s.length - 1 && irany(s[i - 1], p) !== irany(p, s[i + 1])).length;

function probal(r, fk) {
  const w = MERET[fk], h = MERET[fk], sy = egesz(r, 0, h - 1), cy = egesz(r, 0, h - 1);
  const jeloltek = [];
  for (let i = 0; i < 3; i++) { const s = ut(r, w, h, sy, cy); if (s) jeloltek.push(s); }
  if (!jeloltek.length) return null;
  // könnyűn a legrövidebb út, a legnehezebben a legtöbb kanyar
  const pont = s => (fk === 0 ? -s.length : fk === 3 ? kanyarszam(s) : 0);
  const s = jeloltek.reduce((a, b) => (pont(b) > pont(a) ? b : a));
  const darabok = Array.from({ length: w * h }, () => ({ alak: valaszt(r, ['egyenes', 'kanyar']), forg: 0 }));
  s.forEach((p, k) => {
    const be = k === 0 ? 3 : (irany(s[k - 1], p) + 2) % 4, ki = k === s.length - 1 ? 1 : irany(p, s[k + 1]);
    darabok[p[1] * w + p[0]] = (be + 2) % 4 === ki
      ? { alak: 'egyenes', forg: ki % 2 }
      : { alak: 'kanyar', forg: [0, 1, 2, 3].find(g => nyilasok('kanyar', g).every(d => d === be || d === ki)) };
  });
  for (const d of darabok) d.forg = egesz(r, 0, 3);
  const f = { w, h, forras: { x: 0, y: sy, irany: 3 }, cel: { x: w - 1, y: cy, irany: 1 }, darabok };
  const elso = darabok[sy * w];
  for (let i = 0; i < 4 && osszekotve(f, darabok.map(d => d.forg)); i++) elso.forg = (elso.forg + 1) % 4;
  return f;
}

export function megold(f) {
  const forg = f.darabok.map(d => d.forg), latott = new Set();
  const keres = (x, y, be) => {
    if (x < 0 || y < 0 || x >= f.w || y >= f.h) return false;
    const i = y * f.w + x;
    if (latott.has(i)) return false;
    latott.add(i);
    const d = f.darabok[i], db = d.alak === 'egyenes' ? 2 : 4;
    for (let t = 0; t < db; t++) {
      const g = (d.forg + t) % 4, ny = nyilasok(d.alak, g), k = ny.indexOf(be);
      if (k < 0) continue;
      const ki = ny[1 - k];
      forg[i] = g;
      if (x === f.cel.x && y === f.cel.y && ki === f.cel.irany) return true;
      if (keres(x + NYIL[ki][0], y + NYIL[ki][1], (ki + 2) % 4)) return true;
    }
    forg[i] = d.forg; latott.delete(i);
    return false;
  };
  return keres(f.forras.x, f.forras.y, f.forras.irany) ? [{ forg }] : [];
}

export const kezdoAllapot = f => ({ forg: f.darabok.map(d => d.forg) });

export function lep(f, a, valasz) {
  const helyes = osszekotve(f, valasz?.forg);
  return { helyes, kesz: helyes, a: helyes ? { forg: [...valasz.forg] } : a };
}

const TARTALEK = n => ({
  w: n, h: n, forras: { x: 0, y: 0, irany: 3 }, cel: { x: n - 1, y: 0, irany: 1 },
  darabok: Array.from({ length: n * n }, (_, i) => ({ alak: 'egyenes', forg: i % 2 === 0 ? 0 : 2 })),
});

export function general(rng, fokozat) {
  const fk = fok(fokozat);
  let f = null;
  for (let i = 0; i < 20 && !f; i++) {
    const p = probal(rng, fk);
    if (p && !osszekotve(p, p.darabok.map(d => d.forg)) && megold(p).length) f = p;
  }
  f ??= TARTALEK(MERET[fk]);
  const utmutato = 'Forgasd el a vezetékdarabokat, hogy az áram kerülőúton a célba jusson, aztán nyomd meg: Áram!';
  return { tipus: TIPUS, fokozat: fk, utmutato, ...f };
}
