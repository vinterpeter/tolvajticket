// GPS kiiktatása – robotprogram: rács, a jelvivő robot, a cél és az akadályok; nyílgombokból programsor
// (a 3. fokozaton „×2 … ×5” ismétlés az utolsó kockára); „Törlés”, „Indít!” – a robot animálva megy végig.
import { inditTipus, el, gomb, ikon, svg, stilus, varj, meretFigyel, uzen, villant } from './kozos.js';

const IRANY = { fel: [0, -1], le: [0, 1], jobbra: [1, 0], balra: [-1, 0] };
const NYIL = { fel: ['M12 19V5', 'M6 11l6-6 6 6'], le: ['M12 5v14', 'M6 13l6 6 6-6'], jobbra: ['M5 12h14', 'M13 6l6 6-6 6'], balra: ['M19 12H5', 'M11 6l-6 6 6 6'] };
const NEV = { fel: 'fel', le: 'le', jobbra: 'jobbra', balra: 'balra' };
const LEPES_MS = 300;

stilus('mj-robot-stilus', `
.mj-robot { align-items: stretch; }
.mj-robot-ter { flex: 1 1 auto; min-width: 0; min-height: 0; display: grid; place-items: center; }
.mj-palya { position: relative; display: grid; gap: 3px; padding: 6px; background: #1E3A2C; border: 3px solid var(--tinta); border-radius: 10px; box-shadow: 5px 5px 0 var(--tinta); }
.mj-mezo { width: var(--cs); height: var(--cs); background: #2E5A43; border-radius: 4px; display: grid; place-items: center; }
.mj-mezo.mj-akadaly { background: #7A4B21; border: 3px solid var(--tinta); }
.mj-mezo.mj-celmezo { background: var(--sarga); border: 3px solid var(--tinta); font-family: var(--cim); font-size: calc(var(--cs) * .32); }
.mj-robotfigura { position: absolute; left: 6px; top: 6px; width: var(--cs); height: var(--cs); display: grid; place-items: center;
  transition: transform .26s ease-in-out; pointer-events: none; }
.mj-robotfigura svg { width: 86%; height: 86%; }
.mj-vezerlo { flex: 0 0 auto; width: clamp(300px, 36vw, 420px); display: flex; flex-direction: column; gap: 12px; justify-content: center; }
.mj-program { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px; min-height: 76px; align-content: flex-start; }
.mj-blokk { width: 54px; height: 54px; border: 3px solid var(--tinta); border-radius: 8px; display: grid; place-items: center; background: var(--sarga);
  font-family: var(--cim); font-size: 20px; position: relative; }
.mj-blokk.mj-ures { background: transparent; border-style: dashed; border-color: #8C846F; }
.mj-blokk.mj-aktiv { background: var(--piros); color: #fff; }
.mj-blokk .mj-szor { position: absolute; right: -6px; bottom: -8px; background: var(--tinta); color: var(--sarga); border-radius: 6px; padding: 0 5px; font-size: 18px; }
.mj-nyilak { display: grid; grid-template-columns: repeat(3, 72px); grid-template-rows: repeat(2, 64px); gap: 8px; justify-content: center; }
.mj-nyilak .tt-gomb { padding: 0; height: 64px; }
.mj-ism { display: flex; gap: 10px; justify-content: center; }
.mj-ism .tt-gomb { font-family: var(--cim); font-size: 26px; min-width: 60px; height: 56px; padding: 0 8px; }
.mj-vezerlo .mj-also .tt-gomb-masod { min-height: 64px; font-size: 20px; }
@media (orientation: portrait) {
  .mj-robot { flex-direction: column; }
  .mj-vezerlo { width: 100%; display: grid; grid-template-columns: 1fr auto; align-items: center; column-gap: 14px; }
  .mj-vezerlo .mj-program { grid-column: 1 / -1; }
}
`);

function robotSvg() {
  return svg('svg', { viewBox: '0 0 40 40', 'aria-hidden': 'true' },
    svg('line', { x1: 20, y1: 4, x2: 20, y2: 11, stroke: '#151515', 'stroke-width': 3 }),
    svg('circle', { cx: 20, cy: 4, r: 3.5, fill: '#D9342B', stroke: '#151515', 'stroke-width': 2 }),
    svg('rect', { x: 7, y: 11, width: 26, height: 22, rx: 6, fill: '#E9EEF2', stroke: '#151515', 'stroke-width': 3 }),
    svg('circle', { cx: 15, cy: 21, r: 3, fill: '#151515' }), svg('circle', { cx: 25, cy: 21, r: 3, fill: '#151515' }),
    svg('path', { d: 'M14 28h12', stroke: '#151515', 'stroke-width': 3, 'stroke-linecap': 'round' }));
}
const lepesszam = prog => prog.reduce((s, p) => s + (typeof p === 'object' ? p.ismet : 1), 0);

function nezet({ gyoker, kuld }) {
  let f, program = [], fut = false, palya, figura, programDoboz, cs = 60, leallit, gombok = [];
  const helyez = (x, y) => { figura.style.transform = `translate(${x * (cs + 3)}px, ${y * (cs + 3)}px)`; };
  const rajzolProgram = (aktiv = -1) => {
    const blokkok = program.map((p, i) => {
      const ir = typeof p === 'object' ? p.irany : p;
      const b = el('div', `mj-blokk${i === aktiv ? ' mj-aktiv' : ''}`);
      b.append(ikon(NYIL[ir], 30));
      if (typeof p === 'object') b.append(el('span', 'mj-szor', `×${p.ismet}`));
      return b;
    });
    for (let i = program.length; i < f.maxHossz; i++) blokkok.push(el('div', 'mj-blokk mj-ures'));
    programDoboz.replaceChildren(...blokkok);
  };
  const hozzaad = ir => {
    if (fut) return;
    if (program.length >= f.maxHossz) { uzen(gyoker, `Legfeljebb ${f.maxHossz} kocka fér el!`); return; }
    program.push(ir); rajzolProgram();
  };
  const ismetel = k => {
    if (fut || !program.length) return;
    const p = program[program.length - 1], ir = typeof p === 'object' ? p.irany : p;
    program[program.length - 1] = { ismet: k, irany: ir }; rajzolProgram();
  };
  // végigjátssza a programot; ütközésnél megáll
  const lejatsz = async (prog, ms = LEPES_MS) => {
    const tilos = new Set(f.akadalyok.map(([x, y]) => `${x},${y}`));
    let { x, y } = f.start;
    helyez(x, y);
    for (let i = 0; i < prog.length; i++) {
      rajzolProgram(i);
      const p = prog[i], ir = typeof p === 'object' ? p.irany : p, db = typeof p === 'object' ? p.ismet : 1;
      for (let k = 0; k < db; k++) {
        const nx = x + IRANY[ir][0], ny = y + IRANY[ir][1];
        if (nx < 0 || ny < 0 || nx >= f.w || ny >= f.h || tilos.has(`${nx},${ny}`)) { villant(figura, 'tt-razkodas'); await varj(ms); return; }
        x = nx; y = ny; helyez(x, y);
        await varj(ms);
      }
    }
    rajzolProgram();
  };
  const indit = async () => {
    if (fut) return;
    if (!program.length) { uzen(gyoker, 'Rakj nyilakat a programba!'); return; }
    fut = true; gombok.forEach(g => { g.disabled = true; });
    await lejatsz(program);
    fut = false; gombok.forEach(g => { g.disabled = false; });
    kuld({ program: program.map(p => (typeof p === 'object' ? { ...p } : p)) });
  };
  return {
    megjelenit(ff) {
      f = ff; program = []; fut = false;
      leallit?.();
      const gyok = el('div', 'mj-tipus mj-robot');
      const ter = el('div', 'mj-robot-ter');
      palya = el('div', 'mj-palya');
      palya.style.gridTemplateColumns = `repeat(${f.w}, auto)`;
      const tilos = new Set(f.akadalyok.map(([x, y]) => `${x},${y}`));
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
        const m = el('div', 'mj-mezo');
        if (tilos.has(`${x},${y}`)) m.classList.add('mj-akadaly');
        if (x === f.cel.x && y === f.cel.y) { m.classList.add('mj-celmezo'); m.textContent = 'CÉL'; }
        palya.append(m);
      }
      figura = el('div', 'mj-robotfigura');
      figura.append(robotSvg());
      palya.append(figura);
      ter.append(palya);

      const vez = el('div', 'mj-vezerlo');
      programDoboz = el('div', 'tt-kartya mj-program');
      const nyilak = el('div', 'mj-nyilak');
      const ny = ir => {
        const g = gomb(null, 'tt-gomb-masod', () => hozzaad(ir));
        g.setAttribute('aria-label', NEV[ir]); g.dataset.irany = ir;
        g.append(ikon(NYIL[ir], 34));
        return g;
      };
      const [gf, gb, gl, gj] = [ny('fel'), ny('balra'), ny('le'), ny('jobbra')];
      gf.style.gridColumn = '2'; gb.style.gridRow = '2'; gl.style.gridRow = '2'; gj.style.gridRow = '2';
      nyilak.append(gf, gb, gl, gj);
      gombok = [gf, gb, gl, gj];
      const vezGombok = el('div', 'mj-oszlop');
      vezGombok.append(nyilak);
      if (f.ismetles) {
        const ism = el('div', 'mj-ism');
        for (let k = 2; k < Math.max(f.w, f.h); k++) {
          const g = gomb(`×${k}`, 'tt-gomb-masod', () => ismetel(k));
          g.dataset.ismet = k; g.setAttribute('aria-label', `Az utolsó kocka ${k}-szor`);
          ism.append(g); gombok.push(g);
        }
        vezGombok.append(ism);
      }
      const also = el('div', 'mj-also');
      const torles = gomb('Törlés', 'tt-gomb-masod mj-torles', () => { if (!fut) { program = []; rajzolProgram(); } });
      const inditGomb = gomb('Indít!', 'tt-gomb-fo mj-nagygomb mj-kuld', indit);
      also.append(torles, inditGomb);
      gombok.push(torles, inditGomb);
      vez.append(programDoboz, vezGombok, also);
      gyok.append(ter, vez);
      gyoker.append(gyok);
      rajzolProgram();
      leallit = meretFigyel(ter, (w, h) => {
        cs = Math.max(48, Math.floor(Math.min((w - 24) / f.w, (h - 24) / f.h, 96)) - 3);
        palya.style.setProperty('--cs', `${cs}px`);
        figura.style.transition = 'none';
        helyez(f.start.x, f.start.y);
        void figura.offsetWidth;
        figura.style.transition = '';
      });
    },
    visszajelzes(e) {
      if (!e.helyes) setTimeout(() => { if (!fut) helyez(f.start.x, f.start.y); }, 500);
    },
    async automata(lepesek, ms) {
      const prog = lepesek[0]?.program ?? [];
      const dt = ms / (prog.length + lepesszam(prog) + 1);
      gombok.forEach(g => { g.disabled = true; });
      for (const p of prog) { await varj(dt); program.push(p); rajzolProgram(); }
      await lejatsz(prog, dt);
    },
    bezar() { leallit?.(); },
  };
}

export function start(p) { return inditTipus('robot', p, nezet); }
