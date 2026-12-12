// Láthatóság és érinthetőség tiszta ellenőrzése (MAK-04, MAK-05; terv 6. pont), three.js nélkül, saját perspektív vetítéssel.
import { kameraIllesztes } from './kamera.js';

export const NEZETEK = [
  { nev: 'iPad mini fekvő', w: 1133, h: 744 },
  { nev: 'iPad mini álló', w: 744, h: 1133 },
  { nev: 'telefon fekvő', w: 844, h: 390 },
  { nev: 'gép 1280×720', w: 1280, h: 720 },
  { nev: 'gép 1920×1080', w: 1920, h: 1080 },
];

export const SZEGELY = 0.08;   // a kép szélétől ennyi (arány) szabadon marad
export const MIN_TAVOLSAG = 64; // CSS-pont két pont vetülete között
const FOK = Math.PI / 180;

/** Egy világpont képernyő-koordinátája CSS-pontban ({ sx, sy, melyseg }); a kamera a cel felé néz, fel = +y. */
export function vetit(kamera, w, h, p) {
  const [px, py, pz] = kamera.pos, [cx, cy, cz] = kamera.cel;
  let f = [cx - px, cy - py, cz - pz];
  const fh = Math.hypot(...f); f = f.map(v => v / fh);
  let r = [-f[2], 0, f[0]];
  const rh = Math.hypot(r[0], r[2]) || 1; r = [r[0] / rh, 0, r[2] / rh];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = [p.x - px, p.y - py, p.z - pz];
  const xc = d[0] * r[0] + d[1] * r[1] + d[2] * r[2];
  const yc = d[0] * u[0] + d[1] * u[1] + d[2] * u[2];
  const melyseg = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
  const tv = Math.tan((kamera.fov * FOK) / 2);
  const nx = xc / (melyseg * tv * (w / h)), ny = yc / (melyseg * tv);
  return { sx: ((nx + 1) / 2) * w, sy: ((1 - ny) / 2) * h, melyseg };
}

/** Metszi-e az a→b szakasz a téglatestet (x,z középpont, w,d alap, y = 0..h)? A pont körüli utolsó 10 cm nem számít. */
export function szakaszMetsz(a, b, e) {
  const lo = [e.x - e.w / 2, 0, e.z - e.d / 2], hi = [e.x + e.w / 2, e.h, e.z + e.d / 2];
  const hossz = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  let t0 = 0, t1 = hossz > 0.1 ? 1 - 0.1 / hossz : 0;
  for (let k = 0; k < 3; k++) {
    const dk = b[k] - a[k];
    if (Math.abs(dk) < 1e-12) { if (a[k] < lo[k] || a[k] > hi[k]) return false; continue; }
    let ta = (lo[k] - a[k]) / dk, tb = (hi[k] - a[k]) / dk;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    if (t0 > t1) return false;
  }
  return true;
}

/** Pontonkénti hibák: { i, j?, fajta: 'kint' | 'takart' | 'kozel', szoveg }. */
export function pontHibak(leiro, nezet, kamera = kameraIllesztes(leiro, nezet.w / nezet.h)) {
  const { w, h } = nezet, hibak = [];
  const vet = leiro.pontok.map(p => vetit(kamera, w, h, p));
  leiro.pontok.forEach((p, i) => {
    const v = vet[i];
    const bent = v.melyseg > 0.1 && v.sx >= SZEGELY * w && v.sx <= (1 - SZEGELY) * w && v.sy >= SZEGELY * h && v.sy <= (1 - SZEGELY) * h;
    if (!bent) hibak.push({ i, fajta: 'kint', szoveg: `${p.id}: a képen kívül vagy a szegélyben` });
    const e = leiro.epuletek.find(e => szakaszMetsz(kamera.pos, [p.x, p.y, p.z], e));
    if (e) hibak.push({ i, fajta: 'takart', szoveg: `${p.id}: takarja egy épület (${e.tipus})` });
  });
  for (let i = 0; i < vet.length; i++) for (let j = i + 1; j < vet.length; j++) {
    const t = Math.hypot(vet[i].sx - vet[j].sx, vet[i].sy - vet[j].sy);
    if (t < MIN_TAVOLSAG) hibak.push({ i: j, j: i, fajta: 'kozel', szoveg: `${leiro.pontok[i].id}–${leiro.pontok[j].id}: túl közel (${Math.round(t)} pont)` });
  }
  return hibak;
}

/** { ok, okok }: minden pont a képen (8% szegéllyel), nem takart, és ≥ 64 pont távol a többitől. */
export function ellenoriz(leiro, nezet, { kamera } = {}) {
  const okok = pontHibak(leiro, nezet, kamera ?? kameraIllesztes(leiro, nezet.w / nezet.h)).map(h => h.szoveg);
  return { ok: okok.length === 0, okok };
}
