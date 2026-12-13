// A design ikonjai (Main.dc.html, „Ikonok – mindig szóval együtt”), DOM-ból építve (nincs innerHTML).
const NS = 'http://www.w3.org/2000/svg';
const IKONOK = {"munkak": {"w": 2.2, "el": [["rect", {"x": "3", "y": "7", "width": "18", "height": "13", "rx": "2"}], ["path", {"d": "M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"}]]}, "bolt": {"w": 2.2, "el": [["path", {"d": "M4 9h16l-1.5 11h-13z"}], ["path", {"d": "M8 9V7a4 4 0 0 1 8 0v2"}]]}, "ruhatar": {"w": 2.2, "el": [["path", {"d": "M8 3L3 6l2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 0 1-8 0z"}]]}, "garazs": {"w": 2.2, "el": [["path", {"d": "M3 16v-4l2-5h14l2 5v4z"}], ["circle", {"cx": "7.5", "cy": "17", "r": "2"}], ["circle", {"cx": "16.5", "cy": "17", "r": "2"}], ["path", {"d": "M3 12h18"}]]}, "felolvasas": {"w": 2.2, "el": [["path", {"d": "M4 9v6h4l5 4V5L8 9z"}], ["path", {"d": "M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"}]]}, "beallitas": {"w": 2.2, "el": [["circle", {"cx": "12", "cy": "12", "r": "3.5"}], ["path", {"d": "M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"}]]}, "zart": {"w": 2.2, "el": [["rect", {"x": "5", "y": "11", "width": "14", "height": "10", "rx": "2"}], ["path", {"d": "M8 11V7a4 4 0 0 1 8 0v4"}]]}, "kesz": {"w": 2.6, "el": [["path", {"d": "M5 12.5l4.5 4.5L19 7"}]]}, "penz": {"w": 2.2, "el": [["circle", {"cx": "12", "cy": "12", "r": "9"}], ["path", {"d": "M12 6.5v11M14.5 9h-3.5a1.75 1.75 0 0 0 0 3.5h2a1.75 1.75 0 0 1 0 3.5H9.5"}]]}, "hirnev": {"w": 2.2, "el": [["path", {"d": "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"}]]}};
// Kiegészítő ikonok ugyanebben a stílusban (vissza, hangszóró ki, csillag teli).
IKONOK.vissza = { w: 2.6, el: [['path', { d: 'M15 5l-7 7 7 7' }]] };
IKONOK.nema = { w: 2.2, el: [['path', { d: 'M4 9v6h4l5 4V5L8 9z' }], ['path', { d: 'M17 9l5 6M22 9l-5 6' }]] };
IKONOK.jelveny = { w: 2.2, el: [['circle', { cx: '12', cy: '14', r: '6' }], ['path', { d: 'M8.5 9L6 2.5h4l2 4 2-4h4L15.5 9' }]] };
IKONOK.fejlodes = { w: 2.2, el: [['path', { d: 'M4 20h16' }], ['path', { d: 'M6 20v-5M11 20v-9M16 20V6' }], ['path', { d: 'M14 6l2-2.5L18 6' }]] };
IKONOK.tortenet = { w: 2.2, el: [['path', { d: 'M3 5.5C5.5 4 8.5 4 12 6c3.5-2 6.5-2 9-.5V19c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z' }], ['path', { d: 'M12 6v13.5' }]] };
IKONOK.szem = { w: 2.2, el: [['path', { d: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z' }], ['circle', { cx: '12', cy: '12', r: '3' }]] };
IKONOK.korona = { w: 2.2, el: [['path', { d: 'M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z' }]] };
IKONOK.szulo = { w: 2.2, el: [['circle', { cx: '9', cy: '7', r: '3' }], ['path', { d: 'M3.5 20a5.5 5.5 0 0 1 11 0' }], ['circle', { cx: '17', cy: '10', r: '2.3' }], ['path', { d: 'M14.5 20a4 4 0 0 1 7 -2.5' }]] };
IKONOK.zene = { w: 2.2, el: [['path', { d: 'M9 18V5l11-2v13' }], ['circle', { cx: '6', cy: '18', r: '3' }], ['circle', { cx: '17', cy: '16', r: '3' }]] };

// Feladványtípus-ikonok a jelvényérmékre (E8b): kábel, riasztó, GPS-tű, kamera, óra, széftárcsa, közlekedési lámpa.
IKONOK.kabel = { w: 2.2, el: [['path', { d: 'M9 2.5v4.5M15 2.5v4.5' }], ['path', { d: 'M6 7h12v4a6 6 0 0 1-12 0z' }], ['path', { d: 'M12 17v4.5' }]] };
IKONOK.riaszto = { w: 2.2, el: [['path', { d: 'M6.5 18v-5.5a5.5 5.5 0 0 1 11 0V18' }], ['path', { d: 'M4 18h16v3H4z' }], ['path', { d: 'M12 2.5v2.5M3.5 6.5L5.5 8M20.5 6.5L18.5 8' }]] };
IKONOK.gps = { w: 2.2, el: [['path', { d: 'M12 21.5s-7-7-7-12a7 7 0 0 1 14 0c0 5-7 12-7 12z' }], ['circle', { cx: '12', cy: '9.5', r: '2.6' }]] };
IKONOK.kamera = { w: 2.2, el: [['path', { d: 'M3 8h4l2-3h6l2 3h4v11H3z' }], ['circle', { cx: '12', cy: '13.5', r: '3.5' }]] };
IKONOK.ora = { w: 2.2, el: [['circle', { cx: '12', cy: '12', r: '9' }], ['path', { d: 'M12 7v5l3.5 2' }]] };
IKONOK.tarcsa = { w: 2.2, el: [['circle', { cx: '12', cy: '12', r: '9' }], ['circle', { cx: '12', cy: '12', r: '3' }], ['path', { d: 'M12 3v3M21 12h-3M12 21v-3M3 12h3' }]] };
IKONOK.lampa = { w: 2.2, el: [['rect', { x: '7.5', y: '2', width: '9', height: '20', rx: '3' }], ['circle', { cx: '12', cy: '7', r: '1.6' }], ['circle', { cx: '12', cy: '12', r: '1.6' }], ['circle', { cx: '12', cy: '17', r: '1.6' }]] };
IKONOK.bezar = { w: 2.8, el: [['path', { d: 'M6 6l12 12M18 6L6 18' }]] };

export function ikon(nev, meret = 24) {
  const i = IKONOK[nev];
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ width: meret, height: meret, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': i.w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  for (const [tag, attr] of i.el) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
    svg.append(e);
  }
  return svg;
}
