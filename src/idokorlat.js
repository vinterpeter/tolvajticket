// Napi korlát és játékidő (terv 4.4, 4.5) – tiszta: az idő paraméter, a bemenet nem módosul.
import { nap } from './lib/nap.js';
import { JATEKIDO_LEPES_MAX_MS, KORLAT_DB, KORLAT_PERC } from './data/szamok.js';

const sorOf = (a, n) => a.napi[n] ?? [0, 0, 0];
const sorba = (a, n, s) => ({ ...a, napi: { ...a.napi, [n]: s } });
const aznapi = (a, ma) => (a.felold.nap === ma ? a.felold : { db: 0, perc: 0 });

export function elfogadhato(a, most) {
  const { mod, ertek } = a.korlat, ma = nap(most), [k, mp, z] = sorOf(a, ma), f = aznapi(a, ma);
  if (mod === 'db') return k + z < ertek + f.db;
  if (mod === 'perc') return mp < (ertek + f.perc) * 60;
  return true;
}

export function elfogad(a, most) {
  const { mod, ertek } = a.korlat, ma = nap(most), [k, , z] = sorOf(a, ma);
  const utolso = mod === 'db' && k + z + 1 >= ertek + aznapi(a, ma).db;
  return { utolso, adat: { ...a, zar: { nap: ma, utolso, korlat: { mod, ertek } } } };
}

export function kuldetesVege(a, { befejezesMs, feladom = false }) {
  const bn = nap(befejezesMs), [k, mp, z] = sorOf(a, bn);
  const zar = { ...a.zar, utolso: false };
  if (!feladom) return { ...sorba(a, bn, [k + 1, mp, z]), zar };
  if (a.zar.utolso && a.zar.nap === bn) return { ...sorba(a, bn, [k, mp, z + 1]), zar }; // D31: éjfélen át nem zár
  return { ...a, zar };
}

export function lezaroKell(a, most, { helyzet }) {
  if (elfogadhato(a, most)) return false;
  if (helyzet === 'elfogadasiKiserlet') return true;
  const { mod, ertek, nap: bn } = a.korlat, z = a.zar, ma = nap(most);
  const valtozott = bn === ma && (z.nap !== ma || z.korlat == null || z.korlat.mod !== mod || z.korlat.ertek !== ertek); // D32
  if (valtozott) return false;
  return helyzet === 'kuldetesVege' || mod === 'perc';
}

export function korlatBeallit(a, { mod, ertek }, most) {
  const ma = nap(most);
  if (mod === 'ki') return { ...a, korlat: { mod, ertek: 0, nap: ma } };
  const jo = Number.isInteger(ertek) && (mod === 'db' ? ertek >= KORLAT_DB.min && ertek <= KORLAT_DB.max
    : mod === 'perc' && ertek >= KORLAT_PERC.min && ertek <= KORLAT_PERC.max && ertek % KORLAT_PERC.lepes === 0);
  return jo ? { ...a, korlat: { mod, ertek, nap: ma } } : a;
}

export function felold(a, { db = 0, perc = 0 }, most) {
  const ma = nap(most), f = aznapi(a, ma);
  return { ...a, felold: { nap: ma, db: f.db + db, perc: f.perc + perc } };
}

export function lathatovaValt(most) { return most; }

export function jatekidoUtem(a, { most, sajatUtolso, szuloNezet }) {
  if (szuloNezet) return { adat: a, sajatUtolso: most };                       // D6
  const vissza = t => (t > most + JATEKIDO_LEPES_MAX_MS ? most : t);            // D34: visszaugrott óra
  const sziv = vissza(a.sziv), sajat = vissza(sajatUtolso);
  const kezdet = Math.min(most, Math.max(sziv, sajat));
  const mp = Math.round(Math.min(most - kezdet, JATEKIDO_LEPES_MAX_MS) / 1000);
  if (mp <= 0) return { adat: a, sajatUtolso: kezdet >= most ? most : sajat };
  const ma = nap(most), [k, j, z] = sorOf(a, ma);
  return { adat: { ...sorba(a, ma, [k, j + mp, z]), sziv: most }, sajatUtolso: most };
}

export const jatekidoPerc = (a, n) => Math.floor(sorOf(a, n)[1] / 60);
