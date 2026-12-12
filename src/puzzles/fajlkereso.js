// Felvételek törlése – fájlkereső (MIN-06): szabály szerint kijelölni a felvételeket; fent analóg órával.
import { egesz, valaszt, kever } from '../lib/rng.js';

export const TIPUS = 'fajlkereso';
export const FOKOZATOK = 4;

const fok = x => Math.max(0, Math.min(FOKOZATOK - 1, Math.trunc(x) || 0));
const percben = t => t.ora * 60 + t.perc;
const KAMERA = { 1: '1-es', 2: '2-es', 3: '3-as', 4: '4-es' };
const ELSO = 8 * 60, UTOLSO = 16 * 60 + 55;
// fokozat → fájlszám, percfelbontás, analóg-e
const BEALLITAS = [[6, 5, false], [8, 5, false], [8, 15, true], [10, 5, true]];

/** Megfelel-e a felvétel a szabálynak; az idősáv félig nyitott: [tol, ig). */
export function megfelel(x, sz) {
  if (sz.kamera != null && x.kamera !== sz.kamera) return false;
  const t = percben(x);
  if (sz.tol && t < percben(sz.tol)) return false;
  if (sz.ig && t >= percben(sz.ig)) return false;
  return true;
}

/** Az analóg óra mutatóinak szöge fokban (12 óra = 0, óramutató járása szerint). */
export const mutatoSzog = (ora, perc) => ({ ora: (ora % 12) * 30 + perc / 2, perc: perc * 6 });

const ido = p => ({ ora: Math.floor(p / 60), perc: p % 60 });
const idoSzoveg = t => (t.perc === 30 ? `fél ${t.ora + 1}` : `${t.ora}`);

function szabalySzoveg(sz, analog) {
  const kamera = `a ${KAMERA[sz.kamera]} kamera`;
  if (!sz.tol) return `Jelöld ki ${kamera} összes felvételét, és töröld őket!`;
  const ora = analog ? ' Az időt az óra mutatói mutatják.' : '';
  return `Jelöld ki ${kamera} ${idoSzoveg(sz.tol)} és ${idoSzoveg(sz.ig)} óra közötti felvételeit!${ora}`;
}

function probal(r, fk) {
  const [db, lepes, analog] = BEALLITAS[fk];
  const kamera = egesz(r, 1, 4);
  const szabaly = { kamera };
  if (fk > 0) {
    const tol = egesz(r, 9, 14) * 60 + (fk === 3 ? valaszt(r, [0, 30]) : 0);
    szabaly.tol = ido(tol); szabaly.ig = ido(tol + 60);
  }
  const idok = [];
  for (let p = ELSO; p <= UTOLSO; p += lepes) idok.push(p);
  const hatar = szabaly.tol ? [percben(szabaly.tol), percben(szabaly.ig)] : null;
  const benne = idok.filter(p => !hatar || (p > hatar[0] && p < hatar[1]));
  const kint = idok.filter(p => hatar && (p < hatar[0] || p > hatar[1]));
  const masKamera = () => valaszt(r, [1, 2, 3, 4].filter(k => k !== kamera));
  const jo = egesz(r, 2, 3), fajlok = [], latott = new Set();
  for (let k = 0; fajlok.length < db && k < 200; k++) {
    const i = fajlok.length;
    let x;
    if (i < jo) x = { kamera, p: valaszt(r, benne) };
    else if (!hatar) x = { kamera: masKamera(), p: valaszt(r, idok) };
    else x = valaszt(r, [{ kamera, p: valaszt(r, kint) }, { kamera: masKamera(), p: valaszt(r, benne) }, { kamera: masKamera(), p: valaszt(r, idok) }]);
    if (hatar && (x.p === hatar[0] || x.p === hatar[1])) continue; // határidő nincs (K22)
    const kulcs = `${x.kamera}/${x.p}`;
    if (latott.has(kulcs)) continue;
    latott.add(kulcs);
    fajlok.push({ kamera: x.kamera, ...ido(x.p) });
  }
  if (fajlok.length < db) return null;
  return { szabaly, analog, fajlok: kever(r, fajlok).map((x, i) => ({ id: i + 1, ...x })) };
}

const kijelolendo = f => f.fajlok.filter(x => megfelel(x, f.szabaly)).map(x => x.id);

export const megold = f => [{ kijelolt: kijelolendo(f) }];
export const kezdoAllapot = () => ({ kesz: false });

export function lep(f, a, valasz) {
  const k = valasz?.kijelolt, cel = kijelolendo(f);
  const halmaz = Array.isArray(k) ? new Set(k) : null;
  const helyes = !!halmaz && halmaz.size === cel.length && cel.every(id => halmaz.has(id));
  return { helyes, kesz: helyes, a: helyes ? { kesz: true } : a };
}

const TARTALEK = fk => {
  const sz = fk === 0 ? { kamera: 3 } : { kamera: 3, tol: { ora: 9, perc: 0 }, ig: { ora: 10, perc: 0 } };
  const fajlok = [[3, 9, 15], [3, 11, 30], [1, 9, 30], [3, 9, 45], [2, 13, 0], [4, 15, 15]]
    .map(([kamera, ora, perc], i) => ({ id: i + 1, kamera, ora, perc }));
  return { szabaly: sz, analog: BEALLITAS[fk][2], fajlok };
};

export function general(rng, fokozat) {
  const fk = fok(fokozat);
  let f = null;
  for (let i = 0; i < 20 && !f; i++) {
    const p = probal(rng, fk);
    if (p) { const n = kijelolendo(p).length; if (n >= 1 && n < p.fajlok.length) f = p; }
  }
  f ??= TARTALEK(fk);
  return { tipus: TIPUS, fokozat: fk, utmutato: szabalySzoveg(f.szabaly, f.analog), ...f };
}
