// Felvételek törlése – fájlkereső: hackerterminál-stílusú lista nagy kártyákkal (kamera száma, idő digitálisan vagy
// analóg órával), a szabály felül nagy betűkkel; érintésre kijelöl, „Törlés!” küldi.
import { inditTipus, el, gomb, ikon, svg, stilus, varj, uzen } from './kozos.js';
import { mutatoSzog } from '../puzzles/fajlkereso.js';

const KAMERA = { 1: '1-es', 2: '2-es', 3: '3-as', 4: '4-es' };
const KAMERA_IKON = ['M3 8h4l2-3h6l2 3h4v11H3z', 'M12 10a3.5 3.5 0 1 0 .01 0'];
const ket = n => String(n).padStart(2, '0');
const idoSzoveg = t => (t.perc === 30 ? `fél ${t.ora + 1}` : `${t.ora}`);

stilus('mj-fajl-stilus', `
.mj-fajl { flex-direction: column; gap: 10px; padding: 12px; background: #0B1A10; color: #39FF7A; border: 3px solid var(--tinta);
  border-radius: 10px; box-shadow: 5px 5px 0 var(--tinta); font-family: ui-monospace, Menlo, monospace; }
.mj-term-fej { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; flex: 0 0 auto; }
.mj-term-prompt { font-size: 16px; opacity: .8; }
.mj-szabaly { display: inline-flex; align-items: center; gap: 8px; padding: 4px 14px; border: 2px solid #39FF7A; border-radius: 8px;
  font-family: var(--cim); font-size: clamp(24px, 3.2vw, 32px); letter-spacing: .05em; color: #EFFFF3; background: #133022; }
.mj-fajlok { flex: 1 1 auto; min-height: 0; overflow: auto; display: grid; gap: 10px; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); align-content: start; padding: 4px; }
.mj-fajlkartya { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; min-height: 120px; padding: 8px;
  background: #102719; color: #39FF7A; border: 3px solid #2C7A47; border-radius: 10px; font: inherit; font-size: 17px; font-weight: 700;
  cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.mj-fajlkartya:active { transform: translate(2px, 2px); }
.mj-fajlkartya[aria-pressed="true"] { background: #39FF7A; color: #0B1A10; border-color: #EFFFF3; box-shadow: 0 0 0 3px #39FF7A; }
.mj-fajl-kam { display: flex; align-items: center; gap: 6px; white-space: nowrap; font-family: var(--szoveg); font-size: 16px; }
.mj-digit { font-size: 32px; letter-spacing: .06em; font-weight: 700; }
.mj-ora { width: 64px; height: 64px; }
.mj-jel { font-size: 14px; min-height: 18px; }
.mj-fajlkartya.mj-torolve { opacity: .35; text-decoration: line-through; }
.mj-fajl .tt-gomb-fo { border-color: #000; }
`);

function oraRajz(ora, perc) {
  const sz = mutatoSzog(ora, perc), rad = d => ((d - 90) * Math.PI) / 180;
  const mutato = (fok, hossz, vastag) => svg('line', { x1: 32, y1: 32, x2: 32 + hossz * Math.cos(rad(fok)), y2: 32 + hossz * Math.sin(rad(fok)),
    stroke: '#151515', 'stroke-width': vastag, 'stroke-linecap': 'round' });
  const s = svg('svg', { class: 'mj-ora', viewBox: '0 0 64 64', 'aria-hidden': 'true' },
    svg('circle', { cx: 32, cy: 32, r: 29, fill: '#FFF4D6', stroke: '#151515', 'stroke-width': 3 }));
  for (let k = 0; k < 12; k++) {
    const a = rad(k * 30), r1 = k % 3 === 0 ? 21 : 24;
    s.append(svg('line', { x1: 32 + r1 * Math.cos(a), y1: 32 + r1 * Math.sin(a), x2: 32 + 27 * Math.cos(a), y2: 32 + 27 * Math.sin(a), stroke: '#151515', 'stroke-width': 2.4 }));
  }
  s.append(mutato(sz.ora, 14, 5), mutato(sz.perc, 22, 3), svg('circle', { cx: 32, cy: 32, r: 3, fill: '#D9342B' }));
  return s;
}

function nezet({ gyoker, kuld }) {
  let f, kijelolt = new Set(), kartyak = new Map();
  const frissit = () => kartyak.forEach((k, id) => {
    const be = kijelolt.has(id);
    k.g.setAttribute('aria-pressed', String(be));
    k.jel.textContent = be ? '✓ KIJELÖLVE' : '';
  });
  const valt = id => { if (kijelolt.has(id)) kijelolt.delete(id); else kijelolt.add(id); frissit(); };
  const torol = () => {
    if (!kijelolt.size) { uzen(gyoker, 'Jelölj ki legalább egy felvételt!'); return; }
    kuld({ kijelolt: [...kijelolt].sort((a, b) => a - b) });
  };
  return {
    megjelenit(ff) {
      f = ff; kijelolt = new Set(); kartyak = new Map();
      const gyok = el('div', 'mj-tipus mj-fajl');
      const fej = el('div', 'mj-term-fej');
      fej.append(el('span', 'mj-term-prompt', '> felvetelek/  keresés:'));
      const kam = el('span', 'mj-szabaly');
      kam.append(ikon(KAMERA_IKON, 28), el('span', null, `${KAMERA[f.szabaly.kamera]} kamera`));
      fej.append(kam);
      if (f.szabaly.tol) fej.append(el('span', 'mj-szabaly', `${idoSzoveg(f.szabaly.tol)} – ${idoSzoveg(f.szabaly.ig)} óra között`));
      const lista = el('div', 'mj-fajlok');
      for (const x of f.fajlok) {
        const g = el('button', 'mj-fajlkartya');
        g.type = 'button';
        g.dataset.id = x.id;
        const k = el('span', 'mj-fajl-kam');
        k.append(ikon(KAMERA_IKON, 24), el('span', null, `${KAMERA[x.kamera]} kamera`));
        const ido = f.analog ? oraRajz(x.ora, x.perc) : el('span', 'mj-digit', `${ket(x.ora)}:${ket(x.perc)}`);
        const jel = el('span', 'mj-jel');
        g.append(k, ido, jel);
        g.setAttribute('aria-label', `${KAMERA[x.kamera]} kamera felvétele`);
        g.addEventListener('click', () => valt(x.id));
        lista.append(g);
        kartyak.set(x.id, { g, jel });
      }
      const also = el('div', 'mj-also');
      also.append(gomb('Törlés!', 'tt-gomb-fo mj-nagygomb mj-kuld', torol));
      gyok.append(fej, lista, also);
      gyoker.append(gyok);
      frissit();
    },
    visszajelzes(e) {
      if (e.kesz) kijelolt.forEach(id => { const k = kartyak.get(id); k.g.classList.add('mj-torolve'); k.jel.textContent = 'TÖRÖLVE'; });
    },
    async automata(lepesek, ms) {
      const ids = lepesek[0]?.kijelolt ?? [];
      const dt = ms / (ids.length + 1);
      for (const id of ids) { await varj(dt); kijelolt.add(id); frissit(); }
      await varj(dt);
    },
  };
}

export function start(p) { return inditTipus('fajlkereso', p, nezet); }
