// Állkép a kamera elé: nagy élőkép (4×4 színes ikonrács) és 3–4 választható „fénykép”; érintésre választ.
// A színek alakkal is különböznek (kör, négyzet, háromszög, csillag, rombusz, szív), nem csak színnel.
import { inditTipus, el, gomb, svg, stilus, varj, villant } from './kozos.js';

const SZIN = ['#D9342B', '#2F6FD6', '#F2B300', '#1F9D55', '#8E44AD', '#F07A1A'];
const ALAK = [
  (x, y) => svg('circle', { cx: x + 5, cy: y + 5, r: 3.6 }),
  (x, y) => svg('rect', { x: x + 1.6, y: y + 1.6, width: 6.8, height: 6.8, rx: 1 }),
  (x, y) => svg('path', { d: `M${x + 5} ${y + 1.2}L${x + 8.9} ${y + 8.4}H${x + 1.1}Z` }),
  (x, y) => svg('path', { d: `M${x + 5} ${y + 1}l1.2 2.6 2.8.3-2.1 1.9.6 2.8L${x + 5} ${y + 7.2}l-2.5 1.4.6-2.8-2.1-1.9 2.8-.3z` }),
  (x, y) => svg('path', { d: `M${x + 5} ${y + 1}L${x + 9} ${y + 5}L${x + 5} ${y + 9}L${x + 1} ${y + 5}Z` }),
  (x, y) => svg('path', { d: `M${x + 5} ${y + 8.6}C${x + 1} ${y + 5.6} ${x + 1} ${y + 2} ${x + 3.2} ${y + 2}C${x + 4.3} ${y + 2} ${x + 5} ${y + 3} ${x + 5} ${y + 3.4}C${x + 5} ${y + 3} ${x + 5.7} ${y + 2} ${x + 6.8} ${y + 2}C${x + 9} ${y + 2} ${x + 9} ${y + 5.6} ${x + 5} ${y + 8.6}Z` }),
];

stilus('mj-allkep-stilus', `
.mj-allkep { align-items: stretch; }
.mj-elokep { flex: 1 1 52%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 12px; background: #1C1C1C; color: #fff; }
.mj-elokep-fej { display: flex; align-items: center; gap: 8px; font-family: var(--cim); font-size: 26px; letter-spacing: .06em; }
.mj-rec { width: 16px; height: 16px; border-radius: 50%; background: var(--piros); animation: mj-rec 1s steps(2) infinite; }
@keyframes mj-rec { 50% { opacity: .2; } }
.mj-kep { display: block; background: #fff; border: 3px solid var(--tinta); border-radius: 6px; }
.mj-elokep .mj-kep { width: min(100%, 58vh); height: auto; aspect-ratio: 1; flex: 0 1 auto; min-height: 0; }
.mj-fotok { flex: 1 1 48%; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; align-content: center; min-height: 0; }
.mj-foto { height: auto; flex-direction: column; padding: 8px; gap: 4px; background: #fff; font-size: 17px; }
.mj-foto .mj-kep { width: 100%; height: auto; max-height: 26vh; aspect-ratio: 1; object-fit: contain; }
.mj-foto.mj-rossz-foto { background: var(--rossz-h); }
.mj-foto.mj-jo-foto { background: var(--ok-h); }
@media (orientation: portrait) {
  .mj-allkep { flex-direction: column; }
  .mj-elokep { flex: 0 0 auto; }
  .mj-elokep .mj-kep { width: min(100%, 40vh); }
  .mj-fotok { flex: 1 1 auto; }
  .mj-fotok { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .mj-fotok.mj-harom { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .mj-foto .mj-kep { max-height: none; }
}
`);

function kepRajz(racs) {
  const s = svg('svg', { class: 'mj-kep', viewBox: '0 0 40 40', 'aria-hidden': 'true' });
  racs.forEach((sor, y) => sor.forEach((c, x) => {
    const a = ALAK[c % ALAK.length](x * 10, y * 10);
    a.setAttribute('fill', SZIN[c % SZIN.length]);
    a.setAttribute('stroke', '#151515');
    a.setAttribute('stroke-width', '0.7');
    s.append(a);
  }));
  for (let k = 1; k < 4; k++) {
    s.append(svg('line', { x1: k * 10, y1: 0, x2: k * 10, y2: 40, stroke: '#E4E0D5', 'stroke-width': 0.4 }));
    s.append(svg('line', { x1: 0, y1: k * 10, x2: 40, y2: k * 10, stroke: '#E4E0D5', 'stroke-width': 0.4 }));
  }
  return s;
}

function nezet({ gyoker, kuld }) {
  let fotok = [];
  return {
    megjelenit(f) {
      const gyok = el('div', 'mj-tipus mj-allkep');
      const elo = el('div', 'tt-kartya mj-elokep');
      const fej = el('div', 'mj-elokep-fej');
      fej.append(el('span', 'mj-rec'), el('span', null, 'Élőkép – kamera'));
      elo.append(fej, kepRajz(f.kep));
      const racs = el('div', `mj-fotok${f.lehetosegek.length === 3 ? ' mj-harom' : ''}`);
      fotok = f.lehetosegek.map((k, i) => {
        const g = gomb(null, 'tt-gomb-masod mj-foto', () => kuld({ index: i }));
        g.dataset.i = i;
        g.setAttribute('aria-label', `${i + 1}. fénykép`);
        g.append(kepRajz(k), el('span', null, `${i + 1}. fénykép`));
        return g;
      });
      racs.append(...fotok);
      gyok.append(elo, racs);
      gyoker.append(gyok);
    },
    visszajelzes(e, a, valasz) {
      const g = fotok[valasz?.index];
      if (!g) return;
      if (e.kesz) { g.classList.add('mj-jo-foto'); villant(g, 'mj-villan'); } else if (!e.ismetelt) g.classList.add('mj-rossz-foto');
    },
    async automata(lepesek, ms) {
      await varj(ms * 0.6);
      const g = fotok[lepesek[0]?.index];
      g?.classList.add('mj-jo-foto');
      await varj(ms * 0.4);
    },
  };
}

export function start(p) { return inditTipus('allkep', p, nezet); }
