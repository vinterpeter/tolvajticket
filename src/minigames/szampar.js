// Autó bekötése – számpárok: a kormány alatti vezetékek; egy bal és egy jobb vezetékvég érintése köti össze őket.
// A helyes pár összekötve marad, a rossz szikrázik és visszaugrik. A cél (összeg vagy különbség) nagyban felül.
import { inditTipus, el, gomb, svg, stilus, varj } from './kozos.js';
import { tipusIkon } from './ikonok.js';

const SZINEK = ['#D9342B', '#2F6FD6', '#1F9D55', '#F2A900', '#8E44AD'];
const SZIN_JOBB = ['#E8743B', '#16A3A3', '#C2185B', '#6D8B1E', '#5C6BC0'];

stilus('mj-szampar-stilus', `
.mj-szampar { flex-direction: column; gap: 10px; align-items: center; }
.mj-cel { display: flex; align-items: center; gap: 14px; padding: 6px 20px; flex: 0 0 auto; }
.mj-cel-szam { font-family: var(--cim); font-size: clamp(40px, 6vw, 58px); line-height: 1; color: var(--piros); }
.mj-cel-szoveg { font-size: 20px; font-weight: 700; }
.mj-vezetekek { flex: 1 1 auto; min-height: 0; width: min(100%, 760px); display: grid; grid-template-columns: minmax(120px, 1fr) minmax(90px, 1.3fr) minmax(120px, 1fr);
  gap: 8px 0; padding: 12px; background: #2B2B2B; border: 3px solid var(--tinta); border-radius: 12px; box-shadow: 5px 5px 0 var(--tinta); }
.mj-veg { min-height: 52px; height: 100%; max-height: 92px; width: 100%; border-radius: 10px; color: #fff; font-family: var(--cim); font-size: clamp(30px, 4vw, 42px);
  letter-spacing: .04em; text-shadow: 2px 2px 0 var(--tinta); box-shadow: 4px 4px 0 #000; border: 3px solid var(--tinta); }
.mj-veg[aria-pressed="true"] { outline: 5px solid var(--sarga); outline-offset: 2px; }
.mj-veg.mj-veg-kotve { opacity: .9; box-shadow: none; }
.mj-veg.mj-veg-kotve::after { content: ' ✓'; font-size: .7em; }
.mj-vonalak { grid-column: 2; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.mj-vonalak path { fill: none; stroke-width: 9; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.mj-vonalak path.mj-szikra { stroke: var(--sarga); stroke-dasharray: 6 8; animation: mj-szikra .12s linear 5; }
@keyframes mj-szikra { 50% { stroke: #fff; } }
`);

function nezet({ gyoker, kuld }) {
  let f, parok = [], balJelolt = null, jobbJelolt = null, balGombok, jobbGombok, rajz, n;
  const y = i => i * 10 + 5;
  const vonal = (b, j) => svg('path', { d: `M0 ${y(b)} C50 ${y(b)} 50 ${y(j)} 100 ${y(j)}` });
  const frissit = () => {
    rajz.replaceChildren(...parok.map(([b, j]) => { const p = vonal(b, j); p.setAttribute('stroke', SZINEK[b % 5]); return p; }));
    balGombok.forEach((g, i) => {
      const kotve = parok.some(([b]) => b === i);
      g.classList.toggle('mj-veg-kotve', kotve); g.setAttribute('aria-pressed', String(balJelolt === i));
    });
    jobbGombok.forEach((g, i) => {
      const kotve = parok.some(([, j]) => j === i);
      g.classList.toggle('mj-veg-kotve', kotve); g.setAttribute('aria-pressed', String(jobbJelolt === i));
    });
  };
  const erint = (oldal, i) => {
    if (parok.some(([b, j]) => (oldal === 'bal' ? b : j) === i)) return; // már bekötve
    if (oldal === 'bal') balJelolt = balJelolt === i ? null : i; else jobbJelolt = jobbJelolt === i ? null : i;
    if (balJelolt != null && jobbJelolt != null) {
      const v = { bal: balJelolt, jobb: jobbJelolt };
      balJelolt = jobbJelolt = null;
      if (!kuld(v)) { frissit(); return; }
    }
    frissit();
  };
  const veg = (oldal, i, szam, szin) => {
    const g = gomb(String(szam), 'mj-veg', () => erint(oldal, i));
    g.style.background = szin;
    g.dataset.oldal = oldal; g.dataset.i = i;
    g.setAttribute('aria-label', `${oldal === 'bal' ? 'Bal' : 'Jobb'} vezeték: ${szam}`);
    return g;
  };
  return {
    megjelenit(ff, a) {
      f = ff; parok = [...a.parok]; balJelolt = jobbJelolt = null; n = f.bal.length;
      const gyok = el('div', 'mj-tipus mj-szampar');
      const cel = el('div', 'tt-kartya mj-cel');
      cel.append(tipusIkon('szampar', 44), el('span', 'mj-cel-szoveg', f.muvelet === '-' ? 'Bal − jobb =' : 'Bal + jobb ='), el('span', 'mj-cel-szam', String(f.cel)));
      const racs = el('div', 'mj-vezetekek');
      racs.style.gridTemplateRows = `repeat(${n}, minmax(52px, 1fr))`;
      balGombok = f.bal.map((b, i) => veg('bal', i, b, SZINEK[i % 5]));
      jobbGombok = f.jobb.map((j, i) => veg('jobb', i, j, SZIN_JOBB[i % 5]));
      rajz = svg('svg', { class: 'mj-vonalak', viewBox: `0 0 100 ${n * 10}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
      rajz.style.gridRow = `1 / span ${n}`;
      balGombok.forEach((g, i) => { g.style.gridColumn = '1'; g.style.gridRow = String(i + 1); });
      jobbGombok.forEach((g, i) => { g.style.gridColumn = '3'; g.style.gridRow = String(i + 1); });
      racs.append(rajz, ...balGombok, ...jobbGombok);
      gyok.append(cel, racs);
      gyoker.append(gyok);
      frissit();
    },
    visszajelzes(e, a, valasz) {
      parok = [...a.parok];
      frissit();
      if (!e.helyes && !e.ismetelt && valasz && Number.isInteger(valasz.bal) && Number.isInteger(valasz.jobb)) {
        const p = vonal(valasz.bal, valasz.jobb);
        p.classList.add('mj-szikra');
        rajz.append(p);
        setTimeout(() => p.remove(), 650);
      }
    },
    async automata(lepesek, ms) {
      const dt = ms / (lepesek.length + 1);
      for (const { bal, jobb } of lepesek) { await varj(dt); parok.push([bal, jobb]); frissit(); }
      await varj(dt);
    },
  };
}

export function start(p) { return inditTipus('szampar', p, nezet); }
