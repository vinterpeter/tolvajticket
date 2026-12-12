// GPS kiiktatása – robotprogram (MIN-04): nyílprogrammal a jel a célba, akadályokat kerülve; fent ismétlésblokk.
import { egesz } from '../lib/rng.js';

export const TIPUS = 'robot';
export const FOKOZATOK = 4;

const fok = x => Math.max(0, Math.min(FOKOZATOK - 1, Math.trunc(x) || 0));
const IRANY = { fel: [0, -1], le: [0, 1], jobbra: [1, 0], balra: [-1, 0] };
const IRANYOK = Object.keys(IRANY);
// fokozat → rácsméret, akadályszám, minimális távolság
const BEALLITAS = [[4, 0, 0, 3], [5, 3, 4, 4], [6, 6, 8, 5], [6, 6, 8, 5]];

function cel(f, program) {
  if (!Array.isArray(program) || program.length > f.maxHossz) return false;
  const tilos = new Set(f.akadalyok.map(([x, y]) => y * f.w + x));
  let { x, y } = f.start;
  for (const p of program) {
    let ir = p, db = 1;
    if (p && typeof p === 'object') {
      if (!f.ismetles || !Number.isInteger(p.ismet) || p.ismet < 2 || p.ismet > 9) return false;
      ir = p.irany; db = p.ismet;
    }
    if (!IRANYOK.includes(ir)) return false;
    for (let k = 0; k < db; k++) {
      x += IRANY[ir][0]; y += IRANY[ir][1];
      if (x < 0 || y < 0 || x >= f.w || y >= f.h || tilos.has(y * f.w + x)) return false;
    }
  }
  return x === f.cel.x && y === f.cel.y;
}

// Szélességi keresés; ismétléssel egy utasítás egy egyenes szakasz (1–9 mező).
function legrovidebb(f, ismetles) {
  const tilos = new Set(f.akadalyok.map(([x, y]) => y * f.w + x));
  const szabad = (x, y) => x >= 0 && y >= 0 && x < f.w && y < f.h && !tilos.has(y * f.w + x);
  const honnan = new Map([[f.start.y * f.w + f.start.x, null]]);
  const sor = [[f.start.x, f.start.y]];
  for (let i = 0; i < sor.length; i++) {
    const [x, y] = sor[i];
    if (x === f.cel.x && y === f.cel.y) {
      const prog = [];
      for (let k = y * f.w + x; honnan.get(k); k = honnan.get(k).elozo) prog.unshift(honnan.get(k).utasitas);
      return prog;
    }
    for (const ir of IRANYOK) {
      const [dx, dy] = IRANY[ir];
      for (let db = 1, nx = x + dx, ny = y + dy; db <= (ismetles ? 9 : 1) && szabad(nx, ny); db++, nx += dx, ny += dy) {
        const k = ny * f.w + nx;
        if (honnan.has(k)) continue;
        honnan.set(k, { elozo: y * f.w + x, utasitas: db === 1 ? ir : { ismet: db, irany: ir } });
        sor.push([nx, ny]);
      }
    }
  }
  return null;
}

export function megold(f) {
  const p = legrovidebb(f, f.ismetles);
  return p ? [{ program: p }] : [];
}

export const kezdoAllapot = () => ({ kesz: false });

export function lep(f, a, valasz) {
  const helyes = cel(f, valasz?.program);
  return { helyes, kesz: helyes, a: helyes ? { kesz: true } : a };
}

function probal(r, fk) {
  const [n, amin, amax, tav] = BEALLITAS[fk];
  const pont = () => ({ x: egesz(r, 0, n - 1), y: egesz(r, 0, n - 1) });
  const start = pont(), c = pont(), manh = Math.abs(start.x - c.x) + Math.abs(start.y - c.y);
  if (manh < tav) return null;
  const akadalyok = [], foglalt = new Set([start.y * n + start.x, c.y * n + c.x]);
  for (let db = egesz(r, amin, amax), k = 0; akadalyok.length < db && k < 100; k++) {
    const p = pont();
    if (!foglalt.has(p.y * n + p.x)) { foglalt.add(p.y * n + p.x); akadalyok.push([p.x, p.y]); }
  }
  const f = { w: n, h: n, start, cel: c, akadalyok, maxHossz: 0, ismetles: fk === 3 };
  const sima = legrovidebb(f, false);
  if (!sima || (fk === 2 && sima.length === manh)) return null; // 2. fokozaton kerülni kell
  if (fk < 3) return { ...f, maxHossz: sima.length + (fk === 2 ? 1 : 2) };
  const tomor = legrovidebb(f, true);
  if (sima.length < 6 || tomor.length + 1 >= sima.length) return null; // itt az ismétlés tényleg kell
  return { ...f, maxHossz: tomor.length + 1 };
}

const TARTALEK = fk => {
  const n = BEALLITAS[fk][0];
  return { w: n, h: n, start: { x: 0, y: 0 }, cel: { x: n - 1, y: n - 1 }, akadalyok: [], maxHossz: fk === 3 ? 3 : 2 * n, ismetles: fk === 3 };
};

export function general(rng, fokozat) {
  const fk = fok(fokozat);
  let f = null;
  for (let i = 0; i < 200 && !f; i++) f = probal(rng, fk);
  f ??= TARTALEK(fk);
  const utmutato = f.ismetles
    ? `Rakd össze a programot, hogy a jel a célba érjen! Az ismétléssel (például 3× jobbra) rövidebb lesz. Legfeljebb ${f.maxHossz} kocka lehet.`
    : `Rakd össze a nyilakból a programot, hogy a jel a célba érjen! Legfeljebb ${f.maxHossz} nyíl lehet.`;
  return { tipus: TIPUS, fokozat: fk, utmutato, ...f };
}
