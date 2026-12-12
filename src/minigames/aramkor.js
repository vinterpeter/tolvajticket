// Riasztó kikapcsolása – áramkör-kirakó: rács forgatható vezetékdarabokkal (SVG); érintésre 90°-ot fordul.
// Bal oldalt az áramforrás, jobb oldalt a riasztó; az áram útja élőben kiszíneződik; „Áram!” küldi a választ.
import { inditTipus, el, gomb, svg, stilus, varj, meretFigyel, villant } from './kozos.js';

const NYIL = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const ALAP = { egyenes: [0, 2], kanyar: [0, 1] };
const nyilasok = (alak, g) => ALAP[alak].map(d => (d + g) % 4);

stilus('mj-aram-stilus', `
.mj-aram { flex-direction: column; align-items: center; gap: 12px; }
.mj-aram-ter { flex: 1 1 auto; min-height: 0; width: 100%; display: grid; place-items: center; }
.mj-aram-racs { display: grid; gap: 4px; align-items: center; }
.mj-darab { width: var(--cs); height: var(--cs); padding: 0; border: 3px solid var(--tinta); border-radius: 8px; background: #34404C;
  box-shadow: 3px 3px 0 var(--tinta); cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.mj-darab:active { transform: translate(2px, 2px); box-shadow: none; }
.mj-darab svg { width: 100%; height: 100%; display: block; }
.mj-darab .mj-forgo { transition: transform .18s; transform-origin: 50px 50px; }
.mj-darab .mj-drot { stroke: #9AA7B4; stroke-width: 16; fill: none; stroke-linecap: butt; }
.mj-darab.mj-aramlik { background: #4A3C10; }
.mj-darab.mj-aramlik .mj-drot { stroke: var(--sarga); }
.mj-veg-jel { width: calc(var(--cs) * .9); display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 14px; font-weight: 700; text-align: center; }
.mj-veg-jel > span:first-child { width: calc(var(--cs) * .8); height: calc(var(--cs) * .8); display: grid; place-items: center; border: 3px solid var(--tinta);
  border-radius: 10px; box-shadow: 3px 3px 0 var(--tinta); }
.mj-forras > span:first-child { background: var(--sarga); }
.mj-riaszto > span:first-child { background: var(--rossz-h); }
.mj-riaszto.mj-ki > span:first-child { background: var(--ok-h); }
`);

function nezet({ gyoker, kuld }) {
  let f, forg, fordulat, darabok, riaszto, riasztoSzoveg, leallit;
  // az áram útja a mostani forgatásokkal: a bejárt cellák és hogy célba ért-e (a futtató osszekotve-jével azonos szabály)
  const ut = () => {
    const bejart = new Set();
    let { x, y } = f.forras, be = f.forras.irany;
    for (let k = 0; k <= f.w * f.h; k++) {
      const i = y * f.w + x, ny = nyilasok(f.darabok[i].alak, forg[i]), j = ny.indexOf(be);
      if (j < 0 || bejart.has(i)) break;
      bejart.add(i);
      const ki = ny[1 - j];
      if (x === f.cel.x && y === f.cel.y && ki === f.cel.irany) return { bejart, kesz: true };
      x += NYIL[ki][0]; y += NYIL[ki][1];
      if (x < 0 || y < 0 || x >= f.w || y >= f.h) break;
      be = (ki + 2) % 4;
    }
    return { bejart, kesz: false };
  };
  const frissit = () => {
    const { bejart, kesz } = ut();
    darabok.forEach((d, i) => {
      d.gomb.classList.toggle('mj-aramlik', bejart.has(i));
      d.forgo.style.transform = `rotate(${fordulat[i] * 90}deg)`;
    });
    riaszto.classList.toggle('mj-ki', kesz);
    riasztoSzoveg.textContent = kesz ? 'Riasztó: KI' : 'Riasztó';
  };
  const darabRajz = alak => {
    const forgo = svg('g', { class: 'mj-forgo' },
      alak === 'egyenes' ? svg('path', { class: 'mj-drot', d: 'M50 0V100' }) : svg('path', { class: 'mj-drot', d: 'M50 0Q50 50 100 50' }),
      svg('circle', { cx: 50, cy: 50, r: 7, fill: '#151515' }));
    return { s: svg('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, forgo), forgo };
  };
  const vegJel = (osztaly, szoveg, ikonSzoveg) => {
    const d = el('div', `mj-veg-jel ${osztaly}`);
    const k = el('span', null, ikonSzoveg);
    k.style.fontSize = '28px';
    const t = el('span', null, szoveg);
    d.append(k, t);
    return { d, t };
  };
  return {
    megjelenit(ff, a) {
      f = ff; forg = [...a.forg]; fordulat = [...a.forg];
      leallit?.();
      const gyok = el('div', 'mj-tipus mj-aram');
      const ter = el('div', 'mj-aram-ter');
      const racs = el('div', 'mj-aram-racs');
      racs.style.gridTemplateColumns = `auto repeat(${f.w}, auto) auto`;
      darabok = f.darabok.map((d, i) => {
        const g = el('button', 'mj-darab');
        g.type = 'button';
        g.dataset.i = i;
        g.setAttribute('aria-label', `${i + 1}. vezetékdarab, forgatás`);
        const { s, forgo } = darabRajz(d.alak);
        g.append(s);
        g.addEventListener('click', () => { forg[i] = (forg[i] + 1) % 4; fordulat[i]++; frissit(); });
        g.style.gridColumn = String((i % f.w) + 2);
        g.style.gridRow = String(Math.floor(i / f.w) + 1);
        return { gomb: g, forgo };
      });
      const forras = vegJel('mj-forras', 'Áram', '⚡');
      forras.d.style.gridColumn = '1'; forras.d.style.gridRow = String(f.forras.y + 1);
      const r = vegJel('mj-riaszto', 'Riasztó', '🔔');
      r.d.style.gridColumn = String(f.w + 2); r.d.style.gridRow = String(f.cel.y + 1);
      riaszto = r.d; riasztoSzoveg = r.t;
      racs.append(forras.d, ...darabok.map(d => d.gomb), r.d);
      ter.append(racs);
      const also = el('div', 'mj-also');
      also.append(gomb('Áram!', 'tt-gomb-fo mj-nagygomb mj-kuld', () => kuld({ forg: [...forg] })));
      gyok.append(ter, also);
      gyoker.append(gyok);
      leallit = meretFigyel(ter, (w, h) => {
        const cs = Math.floor(Math.min((w - 8) / (f.w + 2), (h - 8) / f.h, 112));
        racs.style.setProperty('--cs', `${Math.max(48, cs - 4)}px`);
      });
      frissit();
    },
    visszajelzes(e, a) {
      if (e.kesz) { forg = [...a.forg]; frissit(); villant(riaszto, 'mj-villan'); }
    },
    async automata(lepesek, ms) {
      const cel = lepesek[0]?.forg ?? forg;
      const kell = cel.map((g, i) => (g - forg[i] + 4) % 4);
      const lepes = kell.reduce((s, k) => s + k, 0) || 1, dt = ms / (lepes + 1);
      for (let i = 0; i < cel.length; i++) {
        for (let k = 0; k < kell[i]; k++) { await varj(dt); forg[i] = (forg[i] + 1) % 4; fordulat[i]++; frissit(); }
      }
      await varj(dt);
    },
    bezar() { leallit?.(); },
  };
}

export function start(p) { return inditTipus('aramkor', p, nezet); }
