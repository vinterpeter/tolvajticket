// Helyszín-makett leírója magból (terv 6. pont, spec 6c, Kész-ha 22.): tiszta JSON, three.js nélkül.
// Diszkrét változat: valtozat = perm(mag mod 24) fokonként állandó permutációval → sablon (4) × pontelrendezés (3) × tükör (2);
// így 24 egymást követő mag mind más, két szomszédos mag sosem ugyanaz. A folytonos részletek mulberry32(mag)-ból jönnek.
import { mulberry32, hashMag, hashSzoveg, egesz, valaszt, kever } from '../lib/rng.js';
import { HELYSZINEK } from '../data/helyszinek.js';
import { SABLONOK, PONT_TARGY, VALTOZATOK } from './sablonok.js';
import { NEZETEK, pontHibak } from './lathatosag.js';

const PERM = {}; // fokonként állandó permutáció (lusta, de determinisztikus)
const perm = fok => (PERM[fok] ??= kever(mulberry32(hashMag(fok, 0x5ab1)), Array.from({ length: VALTOZATOK }, (_, i) => i)));

const kerekit = v => { const x = Math.round(v * 100) / 100; return x === 0 ? 0 : x; }; // −0 sem marad (JSON-hű)
const tav = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const PALETTA = {
  nappal: [
    { eg: '#9fd3f5', talaj: '#7fbf5a', feny: '#fff6e0', fenyero: 1, lampak: false },
    { eg: '#b8e2f8', talaj: '#8cc66a', feny: '#ffffff', fenyero: 1, lampak: false },
    { eg: '#f6d9a8', talaj: '#9cbf63', feny: '#ffe2b0', fenyero: 0.9, lampak: false },
  ],
  este: [
    { eg: '#25305a', talaj: '#3d5a3a', feny: '#a9b8ff', fenyero: 0.45, lampak: true },
    { eg: '#3a2d5c', talaj: '#41553c', feny: '#ffc98a', fenyero: 0.5, lampak: true },
  ],
};
const HAZSZINEK = ['#f2c36b', '#e88a6f', '#9cc5e0', '#b5d99c', '#f4e3c1', '#d8a7d8', '#f7a35c', '#a0b4c8'];
const AUTOSZINEK = ['#e63946', '#2a9d8f', '#f4a261', '#457b9d', '#ffd166', '#8ecae6', '#6a4c93'];
const BELSOSZINEK = ['#fdf0d5', '#e9f5db', '#e0f0ff', '#fde2e4', '#fff3b0'];

// Épülethely kitöltése: méret a hely 70–100%-a, a horgony oldali lap helyben marad.
function epulet(R, s) {
  const w = s.w * (0.75 + 0.25 * R()), d = s.d * (0.7 + 0.3 * R());
  const h = s.h[0] + (s.h[1] - s.h[0]) * R();
  const [ax, az] = s.horgony ?? [0, 0];
  return { x: s.x + (ax * (s.w - w)) / 2, z: s.z + (az * (s.d - d)) / 2, w, d, h, tipus: s.tipus, szin: valaszt(R, HAZSZINEK) };
}

// Helyek közül legalább `min` megmarad (kb. 85% eséllyel mindegyik).
function valogat(R, helyek, min) {
  const marad = helyek.map(() => R() < 0.85);
  for (let i = 0; marad.filter(Boolean).length < min && i < marad.length; i++) marad[i] = true;
  return helyek.filter((_, i) => marad[i]);
}

// A célautó pontjai (az autó mellett, ahol a gomb kényelmesen elfér): zár = vezetőoldali ajtó (a néző felőli oldal),
// bekötés = motorháztető előtt, GPS = csomagtartó mögött.
function autoPontok([cx, cz, ir]) {
  const a = (ir * Math.PI) / 180, f = [Math.cos(a), Math.sin(a)];
  const s1 = [-f[1], f[0]], s2 = [f[1], -f[0]];
  const s = Math.abs(s1[1] - s2[1]) > 1e-9 ? (s1[1] > s2[1] ? s1 : s2) : (s1[0] > 0 ? s1 : s2);
  return {
    zar: [cx + s[0] * 1.6, 1, cz + s[1] * 1.6],
    bekotes: [cx + f[0] * 2.9, 0.95, cz + f[1] * 2.9],
    gps: [cx - f[0] * 2.9, 1, cz - f[1] * 2.9],
  };
}

function utcaMakett(R, sab, elr) {
  const e = sab.elrendezesek[elr];
  const hely = { ...autoPontok(e.auto), riaszto: e.riaszto, menekules: e.menekules, elhajtas: e.menekules };
  const celauto = { x: e.auto[0], z: e.auto[1], irany: e.auto[2], szin: valaszt(R, AUTOSZINEK), cel: true };
  return {
    hely,
    epuletek: valogat(R, sab.epuletek, 4).map(s => epulet(R, s)),
    berendezes: sab.berendezes.map(b => ({ ...b })),
    tartalek: sab.tartalek,
    celauto,
    parkolo: sab.parkolo,
    jaroUtak: sab.jaroUtak,
  };
}

function belsoMakett(R, sab, elr) {
  const [x0, x1, z0, z1] = sab.terem;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hw = (x1 - x0) / 2, hd = (z1 - z0) / 2;
  const at = ([u, y, v]) => [cx + u * (hw - 0.6), y, v === 'ajto' ? z1 + 0.3 : v === 'utca' ? z1 + 3.5 : cz + v * (hd - 0.6)];
  const hely = Object.fromEntries(Object.entries(sab.elrendezesek[elr]).map(([id, p]) => [id, at(p)]));
  const fal = R2 => valaszt(R2, BELSOSZINEK);
  const falszin = fal(R);
  const falak = [
    { x: cx, z: z0 - 0.15, w: 2 * hw + 0.6, d: 0.3, h: 2.6, tipus: 'fal', szin: falszin },
    { x: x0 - 0.15, z: cz, w: 0.3, d: 2 * hd, h: 2.6, tipus: 'fal', szin: falszin },
    { x: x1 + 0.15, z: cz, w: 0.3, d: 2 * hd, h: 2.6, tipus: 'fal', szin: falszin },
  ];
  const szomszedok = [
    { x: x0 - 3.8, z: cz, w: 7, d: 2 * hd, h: [3.5, 6], tipus: 'haz', horgony: [1, 0] },
    { x: x1 + 3.8, z: cz, w: 7, d: 2 * hd, h: [3.5, 6], tipus: 'haz', horgony: [-1, 0] },
    { x: cx - hw / 2, z: z0 - 4.3, w: hw, d: 8, h: [4, 9], tipus: 'haz', horgony: [0, 1] },
    { x: cx + hw / 2, z: z0 - 4.3, w: hw, d: 8, h: [4, 9], tipus: 'haz', horgony: [0, 1] },
  ];
  const berendezes = [
    { tipus: 'padlo', x: cx, z: cz, w: 2 * hw, d: 2 * hd, h: 0.05 },
    { tipus: 'alacsony-fal', x: cx, z: z1, w: 2 * hw, d: 0.3, h: 0.6 },
    { tipus: 'jarda', x: 0, z: z1 + 1.75, w: 40, d: 3.5, h: 0.15 },
    { tipus: 'ut', x: 0, z: z1 + 6, w: 40, d: 5, h: 0.02 },
    ...sab.butor.map(([u, v, w, d, h, tipus]) => { const [x, , z] = at([u, 0, v]); return { tipus, x, z, w, d, h }; }),
  ];
  return {
    hely,
    epuletek: [...falak, ...valogat(R, szomszedok, 2).map(s => epulet(R, s))],
    berendezes,
    tartalek: sab.tartalek.map(at),
    celauto: null,
    parkolo: [-14, -7, 0, 7, 14].map((x, i) => [x, z1 + 6 + (i % 2 ? 1.2 : -1.2), i % 2 ? 180 : 0]),
    jaroUtak: [[[x0 - 3, z1 + 2.2], [x1 + 3, z1 + 2.2]], [[x1 + 3, z1 + 1.2], [x0 - 3, z1 + 1.2]], [[cx - hw / 2, cz], [cx + hw / 2, cz]]],
  };
}

// Tükrözés az x = 0 síkra (az autók iránya 180° − irány).
const tukrozX = o => ({ ...o, x: -o.x });
const tukrozIrany = ir => (((180 - ir) % 360) + 360) % 360;

// Mélységi kerekítés: minden szám 2 tizedesre (így a leíró pontosan az, amit JSON-ból visszaolvasunk).
const kerekitMind = o => Array.isArray(o) ? o.map(kerekitMind)
  : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, kerekitMind(v)]))
  : typeof o === 'number' ? kerekit(o) : o;

// Láthatóság javítása: a hibás pontot (rossz helyen, takart vagy túl közel) a legszabadabb tartalék helyre teszi.
function javit(leiro, tartalek) {
  const foglalt = new Set();
  for (let kor = 0; kor < 12; kor++) {
    let hiba = null;
    for (const n of NEZETEK) { hiba = pontHibak(leiro, n)[0]; if (hiba) break; }
    if (!hiba) return;
    const tobbi = leiro.pontok.filter((_, k) => k !== hiba.i);
    let legjobb = -1, legjobbTav = -1;
    tartalek.forEach((t, k) => {
      if (foglalt.has(k)) return;
      const d = Math.min(...tobbi.map(p => tav(p, { x: t[0], z: t[2] })));
      if (d > legjobbTav) { legjobbTav = d; legjobb = k; }
    });
    if (legjobb < 0) return;
    foglalt.add(legjobb);
    const [x, y, z] = tartalek[legjobb];
    leiro.pontok[hiba.i] = { ...leiro.pontok[hiba.i], x, y, z };
  }
}

/** A makett leírója: ugyanaz a (fok, mag) mindig ugyanazt adja. */
export function general(fok, mag) {
  const hsz = HELYSZINEK[fok];
  const lista = SABLONOK[hsz.tipus];
  const valtozat = perm(fok)[((mag % VALTOZATOK) + VALTOZATOK) % VALTOZATOK];
  const si = valtozat % 4, elr = Math.floor(valtozat / 4) % 3, tukor = valtozat >= 12;
  const sab = lista[si];
  const R = mulberry32(mag);

  const idoszak = R() < 0.5 ? 'nappal' : 'este';
  const szinek = { ...valaszt(R, PALETTA[idoszak]), alap: valaszt(R, BELSOSZINEK) };
  const m = sab.fajta === 'utca' ? utcaMakett(R, sab, elr) : belsoMakett(R, sab, elr);
  const pontok = hsz.pontok.map(p => { const [x, y, z] = m.hely[p.id]; return { id: p.id, x, y, z }; });

  // díszautók és járókelők (a pontoktól távol)
  const autok = m.celauto ? [m.celauto] : [];
  const szabad = (x, z, r) => pontok.every(p => tav(p, { x, z }) >= r) && autok.every(a => tav(a, { x, z }) >= 5);
  const helyek = kever(R, m.parkolo).filter(([x, z]) => szabad(x, z, 3));
  const db = Math.min(helyek.length, egesz(R, m.celauto ? 0 : 1, 3));
  for (const [x, z, irany] of helyek.slice(0, db)) if (szabad(x, z, 3)) autok.push({ x, z, irany, szin: valaszt(R, AUTOSZINEK), cel: false });
  const jarokelok = Array.from({ length: egesz(R, 1, 4) }, (_, i) => ({
    utvonal: valaszt(R, m.jaroUtak).map(([x, z]) => ({ x, z })),
    sebesseg: 0.7 + 0.7 * R(),
    kesleltetes: i * 1.5 + R(),
    szin: valaszt(R, HAZSZINEK),
  }));
  const nezet = { irany: sab.irany + (R() * 2 - 1) * (sab.fajta === 'utca' ? 22 : 16), emeles: 54 + R() * 10, fov: 38 + R() * 8 };

  let leiro = { fok, mag, valtozat, sablon: sab.id, tukor, idoszak, szinek, epuletek: m.epuletek, berendezes: m.berendezes, pontok, jarokelok, autok, nezet };
  let tartalek = m.tartalek;
  if (tukor) {
    leiro = {
      ...leiro,
      epuletek: leiro.epuletek.map(tukrozX),
      berendezes: leiro.berendezes.map(tukrozX),
      pontok: leiro.pontok.map(tukrozX),
      autok: leiro.autok.map(a => ({ ...tukrozX(a), irany: tukrozIrany(a.irany) })),
      jarokelok: leiro.jarokelok.map(j => ({ ...j, utvonal: j.utvonal.map(tukrozX) })),
      nezet: { ...nezet, irany: -nezet.irany },
    };
    tartalek = tartalek.map(([x, y, z]) => [-x, y, z]);
  }
  leiro = kerekitMind(leiro);
  javit(leiro, kerekitMind(tartalek));

  // a pontok alá kis jelzőtárgy (a végleges helyükön)
  leiro.berendezes.push(...leiro.pontok.map(p => ({ tipus: PONT_TARGY[p.id] ?? 'jelzo', pont: p.id, x: p.x, z: p.z, w: 0.6, d: 0.6, h: kerekit(Math.max(0.2, p.y - 0.2)) })));
  leiro.ujjlenyomat = `${fok}-${valtozat}-${hashSzoveg(JSON.stringify(leiro)).toString(16).padStart(8, '0')}`;
  return leiro;
}
