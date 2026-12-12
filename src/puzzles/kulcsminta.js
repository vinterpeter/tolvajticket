// Zár feltörése – kulcsminta (MIN-01): a csapok magassága egy sorozat szabályát követi, később tükrözött kulcs.
import { egesz, valaszt, kever } from '../lib/rng.js';

export const TIPUS = 'kulcsminta';
export const FOKOZATOK = 4;
const TOBB = Infinity; // egy illeszkedő szabály nem határozza meg a hiányzó csapot

const fok = x => Math.max(0, Math.min(FOKOZATOK - 1, Math.trunc(x) || 0));
const lyukak = sor => sor.flatMap((c, i) => (c === null ? [i] : []));

// A szabálycsalád (számtani d∈−3…3, periódus 2–3, tükör) illeszkedő tagjainak válaszai (JSON-halmaz) vagy TOBB.
function valaszok(sor) {
  const n = sor.length, lyuk = lyukak(sor), ismert = sor.flatMap((c, i) => (c === null ? [] : [i]));
  const ki = new Set();
  if (!lyuk.length) return ki.add('[]');
  if (!ismert.length) return TOBB;
  const i0 = ismert[0];
  for (let d = -3; d <= 3; d++) {
    const ertek = i => sor[i0] + d * (i - i0);
    if (ismert.every(i => sor[i] === ertek(i)) && lyuk.every(i => ertek(i) >= 1 && ertek(i) <= 9)) {
      ki.add(JSON.stringify(lyuk.map(ertek)));
    }
  }
  for (const p of [2, 3]) {
    if (n < 2 * p - 1) continue; // a mintának legalább részben ismétlődnie kell
    const osztaly = [];
    if (!ismert.every(i => (osztaly[i % p] ??= sor[i]) === sor[i])) continue;
    if (lyuk.some(i => osztaly[i % p] === undefined)) return TOBB;
    ki.add(JSON.stringify(lyuk.map(i => osztaly[i % p])));
  }
  if (n >= 3 && sor.every((c, i) => c === null || sor[n - 1 - i] === null || sor[n - 1 - i] === c)) {
    if (lyuk.some(i => sor[n - 1 - i] === null)) return TOBB;
    ki.add(JSON.stringify(lyuk.map(i => sor[n - 1 - i])));
  }
  return ki;
}

function megoldasok(f) {
  if (!f.tukor) return valaszok(f.csapok);
  const t = valaszok(f.tukor);
  if (t === TOBB) return TOBB;
  const lt = lyukak(f.tukor), ki = new Set();
  for (const k of t) {
    const teli = [...f.tukor];
    JSON.parse(k).forEach((v, j) => { teli[lt[j]] = v; });
    const kulcs = teli.reverse();
    ki.add(JSON.stringify(lyukak(f.csapok).map(i => kulcs[i])));
  }
  return ki;
}

export function osszesMegoldas(f) {
  const m = megoldasok(f);
  return m === TOBB ? TOBB : m.size;
}

export function megold(f) {
  const m = megoldasok(f);
  return m === TOBB || !m.size ? [] : [JSON.parse([...m][0])];
}

export const kezdoAllapot = () => ({ kesz: false });

export function lep(f, a, valasz) {
  const jo = megold(f)[0];
  const helyes = Array.isArray(valasz) && !!jo && JSON.stringify(valasz) === JSON.stringify(jo);
  return { helyes, kesz: helyes, a: helyes ? { kesz: true } : a };
}

// Szabályos sor: 0. fokozaton +1, fölötte +2 / −1 / −2 vagy ismétlődő AB / ABC minta.
function sorozat(r, fk) {
  let n = fk === 0 ? egesz(r, 4, 5) : egesz(r, 5, 6);
  if (fk > 0 && r() < 0.5) {
    const p = valaszt(r, [2, 3]), minta = kever(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, p);
    return Array.from({ length: n }, (_, i) => minta[i % p]);
  }
  const d = fk === 0 ? 1 : valaszt(r, [2, -1, -2]);
  n = Math.min(n, Math.floor(8 / Math.abs(d)) + 1);
  const lo = Math.max(1, 1 - d * (n - 1)), hi = Math.min(9, 9 - d * (n - 1));
  const a0 = egesz(r, lo, hi);
  return Array.from({ length: n }, (_, i) => a0 + d * i);
}

function lyukas(r, sor, db = 1) {
  const k = [...sor];
  for (const i of kever(r, k.map((_, i) => i)).slice(0, db)) k[i] = null;
  return k;
}

function probal(r, fk) {
  if (fk <= 1) return { csapok: lyukas(r, sorozat(r, fk)) };
  if (fk === 2) {
    const t = Array.from({ length: 4 }, () => egesz(r, 1, 9));
    if (JSON.stringify(t) === JSON.stringify([...t].reverse())) return null;
    return { csapok: t.map(() => null), tukor: t };
  }
  const teli = sorozat(r, 1), n = teli.length, h = egesz(r, 0, n - 1);
  const tukor = [...teli]; tukor[h] = null;
  const kulcs = [...teli].reverse(), masik = (n - 1 - h + egesz(r, 1, n - 1)) % n;
  const csapok = kulcs.map((c, i) => (i === n - 1 - h || i === masik ? null : c));
  return { csapok, tukor };
}

const TARTALEK = [
  { csapok: [1, 2, 3, 4, null] },
  { csapok: [1, 3, 5, 7, null] },
  { csapok: [null, null, null, null], tukor: [1, 3, 2, 4] },
  { csapok: [null, 4, null, 2, 1], tukor: [1, 2, 3, 4, null] },
];

function utmutato(x) {
  if (!x.tukor) return 'Nézd meg a csapok sorát, találd ki a szabályt, és állítsd be a hiányzó csapot!';
  if (x.tukor.includes(null)) return 'Ez a kulcs tükörképe, de egy csap hiányzik belőle. Találd ki a szabályt, és állítsd be a kulcsot fordított sorrendben!';
  return 'Ez a kulcs tükörképe. Állítsd be a csapokat fordított sorrendben!';
}

export function general(rng, fokozat) {
  const fk = fok(fokozat);
  let x = null;
  for (let i = 0; i < 60 && !x; i++) {
    const p = probal(rng, fk);
    if (p && osszesMegoldas(p) === 1) x = p;
  }
  x ??= JSON.parse(JSON.stringify(TARTALEK[fk]));
  return { tipus: TIPUS, fokozat: fk, utmutato: utmutato(x), ...x };
}
