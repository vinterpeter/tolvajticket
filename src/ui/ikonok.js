// A design ikonjai (Main.dc.html, „Ikonok – mindig szóval együtt”), DOM-ból építve (nincs innerHTML).
const NS = 'http://www.w3.org/2000/svg';
const IKONOK = {"munkak": {"w": 2.2, "el": [["rect", {"x": "3", "y": "7", "width": "18", "height": "13", "rx": "2"}], ["path", {"d": "M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"}]]}, "bolt": {"w": 2.2, "el": [["path", {"d": "M4 9h16l-1.5 11h-13z"}], ["path", {"d": "M8 9V7a4 4 0 0 1 8 0v2"}]]}, "ruhatar": {"w": 2.2, "el": [["path", {"d": "M8 3L3 6l2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 0 1-8 0z"}]]}, "garazs": {"w": 2.2, "el": [["path", {"d": "M3 16v-4l2-5h14l2 5v4z"}], ["circle", {"cx": "7.5", "cy": "17", "r": "2"}], ["circle", {"cx": "16.5", "cy": "17", "r": "2"}], ["path", {"d": "M3 12h18"}]]}, "felolvasas": {"w": 2.2, "el": [["path", {"d": "M4 9v6h4l5 4V5L8 9z"}], ["path", {"d": "M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"}]]}, "beallitas": {"w": 2.2, "el": [["circle", {"cx": "12", "cy": "12", "r": "3.5"}], ["path", {"d": "M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"}]]}, "zart": {"w": 2.2, "el": [["rect", {"x": "5", "y": "11", "width": "14", "height": "10", "rx": "2"}], ["path", {"d": "M8 11V7a4 4 0 0 1 8 0v4"}]]}, "kesz": {"w": 2.6, "el": [["path", {"d": "M5 12.5l4.5 4.5L19 7"}]]}, "penz": {"w": 2.2, "el": [["circle", {"cx": "12", "cy": "12", "r": "9"}], ["path", {"d": "M12 6.5v11M14.5 9h-3.5a1.75 1.75 0 0 0 0 3.5h2a1.75 1.75 0 0 1 0 3.5H9.5"}]]}, "hirnev": {"w": 2.2, "el": [["path", {"d": "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"}]]}};
// Kiegészítő ikonok ugyanebben a stílusban (vissza, hangszóró ki, csillag teli).
IKONOK.vissza = { w: 2.6, el: [['path', { d: 'M15 5l-7 7 7 7' }]] };
IKONOK.nema = { w: 2.2, el: [['path', { d: 'M4 9v6h4l5 4V5L8 9z' }], ['path', { d: 'M17 9l5 6M22 9l-5 6' }]] };
IKONOK.zene = { w: 2.2, el: [['path', { d: 'M9 18V5l11-2v13' }], ['circle', { cx: '6', cy: '18', r: '3' }], ['circle', { cx: '17', cy: '16', r: '3' }]] };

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
