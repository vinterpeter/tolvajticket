// A ruhatár 2D tartaléka (E12): a tolvaj figura egyszerű, képregény-stílusú SVG-rajza a viselt ruhával. Akkor jelenik meg, ha a
// 3D előnézet nem indul (nincs WebGL-kontextus) vagy a renderelés hibát dob – üres kártya soha. DOM-ból építve (nincs innerHTML).
const NS = 'http://www.w3.org/2000/svg';
const T = '#151515', BOR = '#f4c58e', PIRK = '#f59a8b', FEHER = '#ffffff';

/** Ruhánként a fő színek (a 3D figura palettájával egyezően, src/thief.js). */
export const RUHA_SZIN = {
  kapucnis: { test: '#2c2e3a', kar: '#2c2e3a', lab: '#3b3f4c', cipo: '#f2f2f2', kez: BOR },
  bohoc: { test: '#e63946', kar: '#3a86ff', lab: '#2a9d8f', cipo: '#e63946', kez: FEHER },
  postas: { test: '#2f5fae', kar: '#2f5fae', lab: '#1d3557', cipo: '#3b2a20', kez: BOR },
  takarito: { test: '#ffd166', kar: '#ffd166', lab: '#2a9d8f', cipo: '#5a4636', kez: '#7bd389' },
};

function s(tag, a = {}, ...k) {
  const e = document.createElementNS(NS, tag);
  for (const [x, v] of Object.entries(a)) if (v !== null && v !== undefined) e.setAttribute(x, String(v));
  for (const g of k.flat(9)) if (g) e.append(g);
  return e;
}
const V = { stroke: T, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
const ell = (cx, cy, rx, ry, fill, x = {}) => s('ellipse', { cx, cy, rx, ry, fill, ...V, ...x });
const tegla = (x, y, width, height, fill, rx = 6, e = {}) => s('rect', { x, y, width, height, rx, fill, ...V, ...e });
const ut = (d, fill = 'none', e = {}) => s('path', { d, fill, ...V, ...e });

/** Ruhánként a fej-kiegészítők és a kellékek (a fej középpontja: 100, 78). */
const KELLEK = {
  kapucnis: () => [
    ell(100, 74, 50, 46, '#23252f', { class: 'kapucni' }),
    ell(100, 82, 34, 30, BOR),
    tegla(64, 66, 72, 14, T, 7, { 'stroke-width': 0 }),                      // szemmaszk
    ell(100, 150, 30, 26, '#d9c9a3', { transform: 'translate(52 8) rotate(18 100 150)' }), // zsák a vállon
  ],
  bohoc: () => [
    ell(60, 66, 17, 17, '#ff8c1a'), ell(140, 66, 17, 17, '#ff8c1a'),         // narancs hajtincsek
    ut('M84 44 L102 6 L120 44 Z', '#8e44ad'), ell(102, 6, 6, 6, '#ffd166'),  // kis csákó
    ell(100, 94, 14, 9, FEHER, { 'stroke-width': 2 }),
    ell(100, 78, 8, 8, '#e63946', { 'stroke-width': 3 }),                    // piros orr
    ell(100, 118, 40, 7, FEHER),                                             // fodros gallér
    ...[140, 158, 176].map(y => ell(100, y, 5, 5, y === 158 ? '#3a86ff' : '#ffd166', { 'stroke-width': 2 })),
  ],
  postas: () => [
    ut('M62 52 Q100 14 138 52 Z', '#2f5fae'), tegla(60, 50, 80, 8, '#1d3557', 3),
    tegla(78, 54, 44, 8, '#1d3557', 3), ell(100, 40, 6, 6, '#ffd166', { 'stroke-width': 2 }),
    tegla(142, 140, 30, 34, '#8b5a2b', 5), tegla(146, 132, 22, 14, FEHER, 3, { 'stroke-width': 2 }), // levéltáska
    ut('M70 124 L140 170', 'none', { stroke: '#6b4220', 'stroke-width': 5 }),
  ],
  takarito: () => [
    ut('M60 66 Q100 20 140 66 Q100 52 60 66 Z', '#e63946'), ell(100, 44, 7, 7, '#e63946', { 'stroke-width': 3 }), // piros kendő
    tegla(76, 142, 48, 34, '#2a9d8f', 8),                                    // overál alja
    tegla(36, 160, 30, 34, '#8d99ae', 5), ell(51, 160, 15, 5, '#5ec8f0', { 'stroke-width': 2 }), // vödör
  ],
};

/** A tolvaj 2D rajza a ruhával; ismeretlen ruhánál a kapucnis. */
export function ruhaRajz(ruhaId) {
  const id = RUHA_SZIN[ruhaId] ? ruhaId : 'kapucnis';
  const c = RUHA_SZIN[id];
  return s('svg', { viewBox: '0 0 200 280', class: 'ruha-rajz', role: 'img', 'aria-label': 'A tolvaj a viselt ruhában', 'data-teszt': 'elonezet-2d', 'data-ruha': id },
    ell(100, 262, 70, 12, '#ffd34d'),                                         // talapzat
    ...[-1, 1].map(o => ell(100 + o * 24, 244, 20, 11, c.cipo)),
    ...[-1, 1].map(o => tegla(100 + o * 24 - 12, 188, 24, 60, c.lab, 10)),
    ...[-1, 1].map(o => ut(`M${100 + o * 40} 132 L${100 + o * 62} 190`, 'none', { stroke: c.kar, 'stroke-width': 18 })),
    ...[-1, 1].map(o => ell(100 + o * 62, 196, 12, 12, c.kez)),
    ell(100, 160, 44, 52, c.test),                                            // törzs
    ell(100, 78, 38, 36, BOR),                                                // fej
    ...[-1, 1].map(o => ell(100 + o * 14, 76, 8, 10, FEHER, { 'stroke-width': 2.5 })),
    ...[-1, 1].map(o => ell(100 + o * 14, 78, 4, 5, T, { 'stroke-width': 0 })),
    ...[-1, 1].map(o => ell(100 + o * 26, 94, 7, 5, PIRK, { 'stroke-width': 0 })),
    ut('M88 98 Q100 110 112 98', 'none', { stroke: '#7a2e1f', 'stroke-width': 4 }),
    ...KELLEK[id]());
}
