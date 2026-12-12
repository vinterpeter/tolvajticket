// Determinisztikus véletlen: minden véletlen ebből jön (terv 1.4). A mulberry32 a Minisziget terrain.js-éből.
export function mulberry32(mag) {
  let a = mag >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Több egész számból egy uint32 mag (sorrendfüggő, FNV-1a-szerű keverés). */
export function hashMag(...szamok) {
  let h = 0x811c9dc5;
  for (const sz of szamok) {
    let x = Number.isFinite(sz) ? Math.trunc(sz) >>> 0 : 0;
    for (let i = 0; i < 4; i++) {
      h ^= x & 0xff;
      h = Math.imul(h, 0x01000193) >>> 0;
      x >>>= 8;
    }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
  }
  return h >>> 0;
}

/** Szöveg hash-e uint32-ként (pl. hibás mentésből új mag). */
export function hashSzoveg(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

/** Egész a zárt [a, b] intervallumból. */
export const egesz = (r, a, b) => a + Math.floor(r() * (b - a + 1));
export const valaszt = (r, t) => t[Math.floor(r() * t.length)];
export function kever(r, t) {
  const k = [...t];
  for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; }
  return k;
}
