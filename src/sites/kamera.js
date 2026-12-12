// Kamera-illesztés a makett-leíróhoz (terv 6. pont): a leíró csak nézési irányt ad (nezet), a kamera helyét
// ez a tiszta függvény számolja. Ugyanezt használja a three.js-héj, a lathatosag.js és az e2e – egyetlen vetítés.
// Konvenció (three.js-szel egyező): jobbsodrású, fel = +y, a kamera a cel felé néz, fov függőleges, fokban.

const FOK = Math.PI / 180;
// Az illesztés ennyire tölti ki a képet NDC-ben (a láthatósági szegély 8% → 0,84; ez alatta marad, hogy legyen tartalék).
export const KITOLTES = 0.72;
const MIN_TAV = 8; // m – ennél közelebb nem megy a kamera

/** A kamera bázisa az irány (azimut, fok; 0 = a +z oldalról néz) és az emelés (fok) szerint. */
export function kameraBazis(irany, emeles) {
  const a = irany * FOK, e = emeles * FOK;
  const hatra = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; // celtól a kamera felé
  const elore = hatra.map(v => -v);
  // jobbra = elore × fel(0,1,0)
  let jobb = [-elore[2], 0, elore[0]];
  const jh = Math.hypot(jobb[0], jobb[2]) || 1;
  jobb = [jobb[0] / jh, 0, jobb[2] / jh];
  // fel = jobb × elore
  const fel = [
    jobb[1] * elore[2] - jobb[2] * elore[1],
    jobb[2] * elore[0] - jobb[0] * elore[2],
    jobb[0] * elore[1] - jobb[1] * elore[0],
  ];
  return { hatra, elore, jobb, fel };
}

const pont3 = p => [p.x, p.y, p.z];
const skal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** { pos, cel, fov }: a pontok befoglaló doboza KITOLTES-nyi részt foglal el a képből az adott képarányon. */
export function kameraIllesztes(leiro, aspect) {
  const { irany, emeles, fov } = leiro.nezet;
  const B = kameraBazis(irany, emeles);
  const ps = leiro.pontok.map(pont3);
  const min = [0, 1, 2].map(k => Math.min(...ps.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...ps.map(p => p[k])));
  const cel = [0, 1, 2].map(k => (min[k] + max[k]) / 2);
  const tv = Math.tan((fov * FOK) / 2), th = tv * aspect;
  // pont q = p − cel: x_c = q·jobb, y_c = q·fel, mélység = D − q·hatra (a D-től független részek)
  let D = MIN_TAV;
  for (const p of ps) {
    const q = [p[0] - cel[0], p[1] - cel[1], p[2] - cel[2]];
    const m = skal(q, B.hatra);
    D = Math.max(D, Math.abs(skal(q, B.jobb)) / (KITOLTES * th) + m, Math.abs(skal(q, B.fel)) / (KITOLTES * tv) + m);
  }
  const pos = cel.map((c, k) => c + D * B.hatra[k]);
  return { pos, cel, fov };
}
