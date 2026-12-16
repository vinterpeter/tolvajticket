// Kódban rajzolt SVG-képek az ünnepléshez (E8b): Bagoly főnök portréja, a hat helyszín képe, a jelenetképek. Képregény-panel
// stílus: vastag fekete körvonal, sárga–piros pop színek, raszterpötty. DOM-ból építve (nincs innerHTML), külső kép nincs.
const NS = 'http://www.w3.org/2000/svg';
const T = '#151515', SARGA = '#FFD34D', PIROS = '#D9342B', NARANCS = '#FF9F1C', EG = '#9FD3FF', UT = '#8E8A7A';
let sorszam = 0;

function s(tag, a = {}, ...k) {
  const e = document.createElementNS(NS, tag);
  for (const [x, v] of Object.entries(a)) if (v !== null && v !== undefined) e.setAttribute(x, String(v));
  for (const g of k.flat(9)) if (g) e.append(g);
  return e;
}
const V = { stroke: T, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
const kor = (cx, cy, r, fill, x = {}) => s('circle', { cx, cy, r, fill, ...V, ...x });
const ell = (cx, cy, rx, ry, fill, x = {}) => s('ellipse', { cx, cy, rx, ry, fill, ...V, ...x });
const tegla = (x, y, width, height, fill, rx = 3, e = {}) => s('rect', { x, y, width, height, rx, fill, ...V, ...e });
const ut = (d, fill = 'none', e = {}) => s('path', { d, fill, ...V, ...e });
const g = (x, y, sk, ...k) => s('g', { transform: `translate(${x} ${y}) scale(${sk})` }, ...k);
const halvany = { stroke: 'none' };

/** Egy képregénykocka: háttér, raszterpötty, tartalom. */
function panel(hatter, ...tartalom) {
  const id = `tt-raszter-${++sorszam}`;
  return s('svg', { viewBox: '0 0 320 180', class: 'mv-rajz', 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid slice' },
    s('defs', {}, s('pattern', { id, width: 7, height: 7, patternUnits: 'userSpaceOnUse' }, s('circle', { cx: 3.5, cy: 3.5, r: 1.3, fill: T, opacity: 0.13 }))),
    s('rect', { width: 320, height: 180, fill: hatter }), s('rect', { width: 320, height: 180, fill: `url(#${id})` }), ...tartalom);
}

// ---------- kellékek ----------

const csillan = (x, y, r, fill = '#fff') => ut(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`, fill, { 'stroke-width': 2 });
function robbanas(x, y, r, fill = SARGA, agak = 12) {
  const p = [];
  for (let i = 0; i < agak * 2; i++) { const a = (Math.PI * i) / agak, rr = i % 2 ? r * 0.62 : r; p.push(`${(x + rr * Math.cos(a)).toFixed(1)} ${(y + rr * Math.sin(a)).toFixed(1)}`); }
  return ut(`M${p.join('L')}Z`, fill);
}
const hangjegy = (x, y, fill = T) => [ell(x, y, 5, 4, fill, { 'stroke-width': 2 }), ut(`M${x + 5} ${y}V${y - 16}l7 4`, 'none', { 'stroke-width': 2.5 })];
const ko = (x, y, w = 8) => ut(`M${x} ${y}h${w}`, 'none', { 'stroke-width': 2, opacity: 0.4 });
const utca = (szin = UT) => [tegla(-5, 140, 330, 45, szin, 0), ut('M0 150H320', 'none', { 'stroke-width': 2 }), ...[20, 90, 160, 230, 300].map(x => ut(`M${x} 165h26`, 'none', { stroke: '#fff', 'stroke-width': 4 }))];
const felho = (x, y) => ut(`M${x} ${y}a10 10 0 0 1 14-9a13 13 0 0 1 24 2a9 9 0 0 1 4 17h-40a7 7 0 0 1-2-10z`, '#fff', { 'stroke-width': 2.5 });

/** A Szarka-banda tagja: kerek fekete-fehér madár, barátságos szemmel. */
const szarka = (x, y, sk = 1, tukor = false) => s('g', { transform: `translate(${x} ${y}) scale(${tukor ? -sk : sk} ${sk})` },
  ut('M-14 4L-34 12L-32 4L-14 -2Z', '#2B3A67'), ell(0, 0, 16, 12, T), ell(3, 4, 9, 6, '#fff', { 'stroke-width': 2 }), ell(-5, -2, 7, 4, '#fff', { 'stroke-width': 2 }),
  kor(12, -12, 9, T), kor(14, -14, 3.6, '#fff', { 'stroke-width': 1.5 }), kor(15, -14, 1.6, T, halvany), ut('M20 -11l8 2l-8 2z', '#555', { 'stroke-width': 2 }),
  ut('M-2 12v6M4 12v6', 'none', { stroke: NARANCS }));
const zsak = (x, y, sk = 1) => g(x, y, sk, ut('M-16 22Q-22 0 -8 -8L-4 -14H4L8 -8Q22 0 16 22Z', '#D9B77A'), ut('M-7 -9H7', 'none'), csillan(0, 6, 6, SARGA));
const gyemant = (x, y, sk = 1, fill = '#9FE3F5') => g(x, y, sk, ut('M-12 -4L-6 -12H6L12 -4L0 12Z', fill), ut('M-12 -4H12M-6 -12L-2 -4L0 12M6 -12L2 -4', 'none', { 'stroke-width': 1.5 }));
const kamera = (x, y, tukor = false) => s('g', { transform: `translate(${x} ${y}) scale(${tukor ? -1 : 1} 1)` },
  ut('M0 0V10H8', 'none'), tegla(6, 4, 26, 14, '#E6E1D4', 3), kor(32, 11, 5, '#5B6B7A'), kor(12, 9, 2.2, PIROS, halvany));
const kerek = (x, y, r = 13) => [kor(x, y, r, T), kor(x, y, r * 0.42, '#C9C9C9', { 'stroke-width': 2 })];

/** Hétköznapi autó (150 × 60) a megadott színnel; `rozsdas`: foltok és más színű ajtó. */
function auto(x, y, szin, { rozsdas = false, sk = 1 } = {}) {
  return g(x, y, sk,
    ut('M22 30L36 8H100L118 30Z', szin), tegla(0, 28, 150, 30, szin, 8),
    ut('M33 28L43 13H65V28Z', '#CFEFFF', { 'stroke-width': 2.5 }), ut('M71 28V13H96L107 28Z', '#CFEFFF', { 'stroke-width': 2.5 }),
    rozsdas ? [tegla(66, 30, 40, 24, '#D9A441', 3, { 'stroke-width': 2.5 }), ell(20, 46, 9, 6, '#A0522D', { 'stroke-width': 2 }), ell(124, 38, 7, 5, '#A0522D', { 'stroke-width': 2 }),
      ell(46, 52, 6, 3, '#A0522D', { 'stroke-width': 2 }), ell(110, 20, 5, 3, '#A0522D', { 'stroke-width': 2 })] : ut('M68 32V54', 'none', { 'stroke-width': 2 }),
    tegla(140, 34, 10, 8, SARGA, 2, { 'stroke-width': 2 }), tegla(0, 34, 8, 8, PIROS, 2, { 'stroke-width': 2 }),
    kerek(32, 58), kerek(118, 58));
}
function sportauto(x, y, szin, sk = 1) {
  return g(x, y, sk,
    ut('M0 50Q0 36 14 34L44 30L66 16Q72 12 84 12H108Q118 12 126 22L138 32Q160 34 160 46V54H0Z', szin),
    ut('M70 30L80 18H106L118 30Z', '#CFEFFF', { 'stroke-width': 2.5 }), ut('M6 42H150', 'none', { stroke: SARGA, 'stroke-width': 5 }),
    ut('M120 12L126 -4', 'none'), kor(126, -6, 3, PIROS, { 'stroke-width': 2 }), tegla(150, 38, 10, 6, SARGA, 2, { 'stroke-width': 2 }),
    kerek(34, 54, 12), kerek(128, 54, 12));
}
const tu = (x, y, sk = 1, fill = '#2BA84A', e = {}) => g(x, y, sk, ut('M0 22S-14 8 -14 -2A14 14 0 0 1 14 -2C14 8 0 22 0 22Z', fill, e), kor(0, -2, 5, '#fff', { 'stroke-width': 2.5 }));
const toll = (x, y, fok = 0) => s('g', { transform: `translate(${x} ${y}) rotate(${fok})` }, ut('M0 0Q8 -14 2 -30Q-8 -14 0 0Z', T, { 'stroke-width': 2 }), ut('M1 -6Q5 -14 2 -24', 'none', { stroke: '#3D6FD9', 'stroke-width': 2 }));
const nagyito = (x, y, sk = 1) => g(x, y, sk, ut('M14 14L30 30', 'none', { 'stroke-width': 7, stroke: '#7A4A22' }), kor(0, 0, 20, '#DFF4FF', { 'fill-opacity': 0.55, 'stroke-width': 4 }), ut('M-9 -8a12 12 0 0 1 8-5', 'none', { stroke: '#fff', 'stroke-width': 3 }));
function ember(x, y, test, bor = '#F2C49B') {
  return g(x, y, 1, ut('M-12 40V18a12 12 0 0 1 24 0V40Z', test), ut('M-10 18L-20 -2M10 18L20 -2', 'none', { 'stroke-width': 4 }), kor(-20, -3, 4, bor, { 'stroke-width': 2 }), kor(20, -3, 4, bor, { 'stroke-width': 2 }),
    kor(0, 0, 11, bor), kor(-4, -1, 1.6, T, halvany), kor(4, -1, 1.6, T, halvany), ut('M-4 4Q0 8 4 4', 'none', { 'stroke-width': 2 }));
}
const konfetti = (pontok) => pontok.map(([x, y, f, szin]) => s('rect', { x, y, width: 6, height: 10, rx: 1, fill: szin, stroke: T, 'stroke-width': 1.5, transform: `rotate(${f} ${x + 3} ${y + 5})` }));
const KONFETTI = [[18, 20, 20, PIROS], [60, 12, -30, '#3D6FD9'], [262, 18, 40, PIROS], [300, 40, -15, '#2BA84A'], [120, 8, 60, SARGA], [214, 10, -50, '#3D6FD9'], [36, 60, 10, '#2BA84A'], [286, 80, 30, SARGA]];

// ---------- helyszínek ----------

const HELYSZIN = {
  1: () => [tegla(-5, -5, 330, 150, '#C98F6A', 0), ...[20, 50, 80, 110].map(y => ut(`M0 ${y}H320`, 'none', { 'stroke-width': 1.5, opacity: 0.35 })),
    ...[[30, 20], [150, 50], [250, 80], [80, 80], [200, 20]].map(([x, y]) => ko(x, y, 30)), ...utca(),
    auto(52, 60, '#6FB7A8', { rozsdas: true, sk: 1.35 }), zsak(196, 92, 1), szarka(150, 54, 1)],
  2: () => [tegla(-5, -5, 330, 150, EG, 0), felho(30, 30), felho(230, 22), ...utca(),
    auto(62, 60, '#4A7BD0', { sk: 1.35 }), robbanas(160, 60, 24, SARGA, 10), tegla(150, 50, 20, 14, PIROS, 4), ...hangjegy(204, 40), ...hangjegy(116, 30), szarka(30, 128, 0.7, true)],
  3: () => [tegla(-5, -5, 330, 150, '#FFE08A', 0), ...[40, 70, 100].map(y => ut(`M10 ${y + 20}H${60 + y / 2}`, 'none', { 'stroke-width': 3, opacity: 0.5 })), ...utca('#6F6B60'),
    sportauto(70, 70, PIROS, 1.25), tu(258, 52, 1.1), ut('M236 66q-6 6 -2 14M226 60q-10 12 -2 26', 'none', { 'stroke-width': 2.5 }), szarka(120, 66, 0.7)],
  4: () => [tegla(-5, -5, 330, 150, EG, 0), felho(250, 18), tegla(40, 34, 240, 110, '#F3E2C0', 0), tegla(40, 34, 240, 20, SARGA, 0), kor(160, 44, 7, '#fff', { 'stroke-width': 2 }), szarka(160, 44, 0.32),
    ...[0, 1, 2, 3, 4, 5].map(i => ut(`M${40 + i * 40} 54h40v14a10 10 0 0 1 -20 0a10 10 0 0 1 -20 0z`, i % 2 ? '#fff' : PIROS)),
    tegla(56, 80, 90, 50, '#CFEFFF', 2), kor(76, 118, 8, PIROS, { 'stroke-width': 2 }), kor(94, 120, 7, '#7BC043', { 'stroke-width': 2 }), ell(122, 118, 14, 8, '#E0A458', { 'stroke-width': 2 }),
    tegla(170, 74, 40, 66, '#8B5E34', 2), kor(204, 108, 2.5, SARGA, { 'stroke-width': 1.5 }), tegla(226, 84, 40, 56, '#4D4636', 2), zsak(246, 122, 0.55),
    kamera(282, 40, true), ...utca()],
  5: () => [tegla(-5, -5, 330, 190, '#6B4FA0', 0), ...[60, 160, 260].map(x => ut(`M${x} 0V18`, 'none', { 'stroke-width': 2 })), tegla(-5, 130, 330, 60, '#A88BD0', 0),
    ...[[30, 'gyemant'], [125, 'nyaklanc'], [220, 'korona']].map(([x, mi]) => [tegla(x, 104, 70, 34, '#E6E1D4', 2), tegla(x + 4, 56, 62, 48, '#DFF4FF', 4, { 'fill-opacity': 0.75 }),
      ut(`M${x + 12} 62l10 -2`, 'none', { stroke: '#fff', 'stroke-width': 3 }),
      mi === 'gyemant' ? gyemant(x + 35, 84, 1.2) : mi === 'nyaklanc' ? [ut(`M${x + 16} 66Q${x + 35} 104 ${x + 54} 66`, 'none', { stroke: SARGA, 'stroke-width': 4 }), gyemant(x + 35, 90, 0.7, '#FF8FB1')]
        : ut(`M${x + 18} 96V74L${x + 26} 84L${x + 35} 70L${x + 44} 84L${x + 52} 74V96Z`, SARGA)]),
    csillan(60, 52, 9, SARGA), csillan(158, 46, 7, '#fff'), csillan(262, 50, 9, SARGA), csillan(110, 30, 6, '#fff'), kamera(10, 22), kamera(310, 22, true), szarka(176, 156, 0.7)],
  6: () => [tegla(-5, -5, 330, 150, '#BDE3FF', 0), felho(20, 26), tegla(50, 50, 220, 92, '#D8D2C2', 0), ut('M40 52L160 10L280 52Z', '#D8D2C2'), kor(160, 36, 9, SARGA, { 'stroke-width': 2.5 }),
    ...[70, 110, 200, 240].map(x => [tegla(x - 7, 56, 14, 74, '#F3EFE4', 1), tegla(x - 10, 52, 20, 6, '#F3EFE4', 1, { 'stroke-width': 2 })]),
    tegla(134, 72, 52, 58, '#4D4636', 3), kor(160, 102, 20, '#B8B8B8'), kor(160, 102, 7, '#8A8A8A', { 'stroke-width': 2.5 }), ut('M160 82v8M160 114v8M140 102h8M172 102h8', 'none', { 'stroke-width': 2.5 }),
    ut('M80 74l20 8M86 70l8 16', 'none', { stroke: '#8B5E34', 'stroke-width': 4 }), ut('M226 98l-10 14M222 96l2 6', 'none', { 'stroke-width': 1.5, opacity: 0.6 }),
    tegla(44, 130, 232, 10, '#C9C2B0', 0), szarka(212, 40, 0.6), ...utca()],
};

/** A helyszín képe (1–6). */
export const helyszinKep = n => panel('#fff', ...(HELYSZIN[n]?.() ?? []));

// ---------- Bagoly főnök ----------

/** Bagoly főnök portréja: kerek szemüveges bagoly ügynökkalapban, nagyítóval. */
export function bagoly() {
  return s('svg', { viewBox: '0 0 120 130', class: 'mv-bagoly-kep', 'aria-hidden': 'true' },
    ut('M24 52L18 26L40 42Z', '#7A4A22'), ut('M96 52L102 26L80 42Z', '#7A4A22'),
    ell(60, 82, 40, 44, '#8B5E34'), ell(60, 98, 24, 25, '#F0CF9A', { 'stroke-width': 2.5 }),
    ut('M50 92l4 4l4 -4M62 92l4 4l4 -4M56 104l4 4l4 -4', 'none', { 'stroke-width': 2, stroke: '#B07A3E' }),
    ell(60, 64, 34, 21, '#C98F55', { 'stroke-width': 2.5 }),
    kor(44, 62, 13, '#fff'), kor(76, 62, 13, '#fff'), kor(46, 63, 6, T, halvany), kor(74, 63, 6, T, halvany), kor(48, 60.5, 2, '#fff', halvany), kor(76, 60.5, 2, '#fff', halvany),
    kor(44, 62, 15.5, 'none', { 'stroke-width': 3.5 }), kor(76, 62, 15.5, 'none', { 'stroke-width': 3.5 }), ut('M59 60q1 -2 2 0', 'none', { 'stroke-width': 3 }),
    ut('M54 74H66L60 85Z', NARANCS, { 'stroke-width': 2.5 }), kor(33, 78, 4, '#FF8FA3', { stroke: 'none', opacity: 0.7 }), kor(87, 78, 4, '#FF8FA3', { stroke: 'none', opacity: 0.7 }),
    ut('M32 40Q60 4 88 40Z', '#2B4C7E'), tegla(31, 33, 58, 8, SARGA, 2, { 'stroke-width': 2.5 }), ell(60, 42, 46, 7, '#2B4C7E'),
    ut('M22 80Q12 100 26 116', '#7A4A22'), ut('M98 80Q110 96 100 108', '#7A4A22'),
    ut('M108 112L117 124', 'none', { stroke: '#7A4A22', 'stroke-width': 6 }), kor(100, 102, 11, '#DFF4FF', { 'stroke-width': 3.5 }), ut('M94 97a7 7 0 0 1 5 -3', 'none', { stroke: '#fff', 'stroke-width': 2 }),
    ut('M46 124v4M54 124v4M66 124v4M74 124v4', 'none', { stroke: NARANCS, 'stroke-width': 4 }));
}

// ---------- jelenetek ----------

const JELENET = {
  'szint-1': () => [tegla(-5, -5, 330, 190, '#F7E3B0', 0), tegla(60, 16, 200, 112, '#FFF4D6', 4),
    ut('M76 40Q120 30 150 60T240 50M90 110Q140 90 170 100T236 96', 'none', { stroke: '#C9C2B0', 'stroke-width': 6 }), ut('M84 100Q130 40 196 76T232 36', 'none', { stroke: PIROS, 'stroke-dasharray': '6 6' }),
    toll(110, 72, -20), toll(180, 108, 15), toll(226, 60, 25), ut('M226 30l10 10M236 30l-10 10', 'none', { stroke: PIROS, 'stroke-width': 4 }),
    kor(70, 24, 4, PIROS, { 'stroke-width': 2 }), kor(250, 24, 4, PIROS, { 'stroke-width': 2 }),
    tegla(-5, 140, 330, 45, '#8B5E34', 0), nagyito(270, 140, 0.8), tegla(30, 128, 22, 14, '#fff', 3), ut('M52 132q8 2 0 8', 'none', { 'stroke-width': 2.5 })],
  'szint-2': () => [...HELYSZIN[2](), robbanas(272, 92, 30, '#fff', 9), ...hangjegy(266, 100, PIROS), ...hangjegy(248, 64), ...hangjegy(292, 60)],
  'szint-3': () => [...HELYSZIN[3](), tegla(20, 110, 34, 24, '#5B6B7A', 4), ut('M37 110V92', 'none'), kor(37, 90, 3, PIROS, { 'stroke-width': 2 }),
    ut('M48 86q10 -10 22 0M44 76q18 -18 34 0', 'none', { stroke: '#3D6FD9', 'stroke-width': 3 }), tu(258, 52, 1.1, '#fff', { 'stroke-dasharray': '5 5' })],
  'szint-4': () => [...HELYSZIN[4](), nagyito(246, 116, 1.4), gyemant(246, 112, 0.7, '#FF8FB1')],
  'szint-5': () => [...HELYSZIN[5](), szarka(36, 150, 0.7), csillan(200, 140, 8, SARGA), csillan(90, 140, 6, '#fff')],
  'szint-6': () => [tegla(-5, -5, 330, 190, '#4D4636', 0), ...[30, 70, 110, 150].map(y => ut(`M0 ${y}H320`, 'none', { stroke: '#6B665A', 'stroke-width': 2 })),
    kor(110, 92, 64, '#B8B8B8', { 'stroke-width': 4 }), kor(110, 92, 50, '#C9C9C9'), kor(110, 92, 16, '#8A8A8A'),
    ...[0, 60, 120, 180, 240, 300].map(f => ut(`M110 92l0 -46`, 'none', { 'stroke-width': 4, transform: `rotate(${f} 110 92)` })), kor(110, 92, 16, '#8A8A8A'),
    tegla(176, 78, 18, 28, '#8A8A8A', 3), ut('M210 150Q250 100 300 150Z', SARGA), gyemant(236, 128, 1, '#9FE3F5'), gyemant(272, 134, 0.8, '#FF8FB1'),
    ut('M250 118V104L256 110L262 100L268 110L274 104V118Z', SARGA), csillan(222, 106, 8, SARGA), csillan(292, 112, 7, '#fff'), szarka(258, 40, 0.8, true)],
  finale: () => [tegla(-5, -5, 330, 190, EG, 0), kor(286, 32, 18, SARGA), ...konfetti(KONFETTI), ...utca('#7BC043'),
    tegla(20, 76, 70, 64, '#F3E2C0', 2), ut('M14 78L55 46L96 78Z', PIROS), tegla(44, 106, 20, 34, '#8B5E34', 2),
    tegla(230, 84, 66, 56, '#BFD8FF', 2), ut('M224 86L263 56L302 86Z', '#2B4C7E'), tegla(252, 108, 20, 32, '#8B5E34', 2),
    ember(122, 116, '#3D6FD9'), ember(160, 112, PIROS, '#C98F55'), ember(198, 116, '#2BA84A'), zsak(160, 72, 0.7), csillan(132, 68, 7, SARGA), csillan(190, 64, 7, SARGA)],
  atallas: () => [tegla(-5, -5, 330, 190, '#FFE08A', 0), robbanas(160, 86, 96, SARGA, 16), ...konfetti(KONFETTI),
    ut('M160 22L212 38V88Q212 128 160 150Q108 128 108 88V38Z', PIROS, { 'stroke-width': 4 }), ut('M160 34L200 46V88Q200 120 160 138Q120 120 120 88V46Z', SARGA),
    ut('M160 56l9 18l20 3l-14 14l3 20l-18 -9l-18 9l3 -20l-14 -14l20 -3Z', '#fff'),
    ut('M86 132L118 122L118 148L86 156L96 144Z', '#2B4C7E'), ut('M234 132L202 122L202 148L234 156L224 144Z', '#2B4C7E'), tegla(112, 124, 96, 26, '#3D6FD9', 3)],
};

/** A jelenet képe (`szint-1…6`, `finale`, átállás: bármely `atallas-…`). */
export function jelenetKep(id) {
  const f = JELENET[id] ?? (String(id).startsWith('atallas') ? JELENET.atallas : null);
  return f ? panel('#fff', ...f()) : null;
}
