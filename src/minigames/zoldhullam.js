// Menekülés – zöld hullám: kis térkép, a lámpák gombok (zöld/piros, szöveggel is); mindegyik alatt, ki halad ott
// (menekülőautó: zöld kell; rendőrautó: piros kell). Érintés a lámpát és szomszédait váltja; enyhe, fogyó autós
// időcsík; „Indul!”; lejáratkor { lejart: true } válasz.
import { inditTipus, el, gomb, svg, stilus, varj, villant } from './kozos.js';
import { kapcsol } from '../puzzles/zoldhullam.js';

stilus('mj-zold-stilus', `
.mj-zold { flex-direction: column; gap: 10px; }
.mj-ido { display: flex; align-items: center; gap: 10px; flex: 0 0 auto; padding-right: 20px; font-size: 16px; font-weight: 700; }
.mj-ido .tt-sav { flex: 1 1 auto; height: 26px; position: relative; overflow: visible; }
.mj-ido .tt-sav > i { background: #5FBF84; transition: width .25s linear; }
.mj-ido.mj-ido-keves .tt-sav > i { background: var(--sarga); }
.mj-ido-auto { position: absolute; top: 50%; transform: translate(-50%, -50%); font-size: 26px; transition: left .25s linear; }
.mj-terkep { position: relative; flex: 1 1 auto; min-height: 0; display: grid; gap: 6px; padding: 10px; background: #8FBF6A;
  border: 3px solid var(--tinta); border-radius: 12px; box-shadow: 5px 5px 0 var(--tinta); }
.mj-utak { position: absolute; inset: 10px; width: calc(100% - 20px); height: calc(100% - 20px); pointer-events: none; }
.mj-utak line { stroke: #4A4A4A; stroke-width: 22; vector-effect: non-scaling-stroke; stroke-linecap: round; }
.mj-utak line.mj-felezo { stroke: #fff; stroke-width: 2; stroke-dasharray: 8 8; }
.mj-csomopont { position: relative; display: flex; align-items: center; justify-content: center; min-width: 0; min-height: 0; }
.mj-lampa { flex-direction: column; gap: 3px; padding: 6px 8px; min-height: 64px; min-width: 96px; background: #fff; }
.mj-lampa-test { width: 52px; height: 28px; flex-direction: row; background: #222; border-radius: 8px; border: 2px solid var(--tinta); display: flex;
  align-items: center; justify-content: space-around; padding: 0 3px; }
.mj-lampa-test i { width: 20px; height: 20px; border-radius: 50%; background: #555; }
.mj-lampa[data-szin="piros"] .mj-lampa-test i:first-child { background: #FF3B30; box-shadow: 0 0 8px #FF3B30; }
.mj-lampa[data-szin="zold"] .mj-lampa-test i:last-child { background: #34E37A; box-shadow: 0 0 8px #34E37A; }
.mj-lampa-info { display: flex; flex-direction: column; align-items: center; gap: 2px; line-height: 1.1; }
.mj-lampa-szin { font-family: var(--cim); font-size: 24px; letter-spacing: .05em; }
.mj-lampa[data-szin="piros"] .mj-lampa-szin { color: #B3261E; }
.mj-lampa[data-szin="zold"] .mj-lampa-szin { color: #157A3E; }
.mj-jarmu { font-size: 14px; font-weight: 700; padding: 1px 6px; border-radius: 5px; border: 2px solid var(--tinta); white-space: nowrap; }
.mj-jarmu-mi { background: var(--sarga); }
.mj-jarmu-rendor { background: #2F6FD6; color: #fff; }
.mj-lampa.mj-lampa-jo { outline: 4px solid #1F9D55; }
.mj-lampa.mj-lampa-jo::after { content: '✓'; position: absolute; top: -10px; right: -10px; width: 26px; height: 26px; border-radius: 50%;
  background: #1F9D55; color: #fff; display: grid; place-items: center; font-size: 16px; border: 2px solid var(--tinta); }
.mj-lampa { position: relative; }
`);

const JARMU = { 1: ['mj-jarmu-mi', '🚗 Mi'], 0: ['mj-jarmu-rendor', '🚓 Rendőr'] };

function nezet({ gyoker, kuld }) {
  let f, allapot, paritas, lampak = [], idoSav, idoBel, idoAuto, idoDoboz, idozito = 0, maradt = 0, kor = 0, fut = false;
  const frissit = () => lampak.forEach((g, i) => {
    const zold = allapot[i] === 1;
    g.dataset.szin = zold ? 'zold' : 'piros';
    g.querySelector('.mj-lampa-szin').textContent = zold ? 'ZÖLD' : 'PIROS';
    g.classList.toggle('mj-lampa-jo', allapot[i] === f.cel[i]);
    g.setAttribute('aria-label', `${i + 1}. lámpa: ${zold ? 'zöld' : 'piros'}`);
  });
  const erint = i => {
    allapot = kapcsol(allapot, f.szomszedok, i);
    paritas[i] = !paritas[i];
    frissit();
    for (const j of [i, ...f.szomszedok[i]]) villant(lampak[j], 'mj-villan');
  };
  const valasz = () => ({ kapcsolasok: paritas.flatMap((p, i) => (p ? [i] : [])) });
  const idoRajz = () => {
    const arany = Math.max(0, maradt / f.idokeret);
    idoBel.style.width = `${arany * 100}%`;
    idoAuto.style.left = `${arany * 100}%`;
    idoDoboz.classList.toggle('mj-ido-keves', arany < 0.3);
  };
  const idoAll = () => { clearInterval(idozito); idozito = 0; };
  const idoIndul = () => {
    idoAll();
    maradt = f.idokeret;
    idoRajz();
    const t0 = performance.now();
    idozito = setInterval(() => {
      maradt = f.idokeret - (performance.now() - t0) / 1000;
      idoRajz();
      if (maradt <= 0) { idoAll(); kuld({ lejart: true, kor: ++kor }); }
    }, 250);
  };
  return {
    megjelenit(ff) {
      f = ff; allapot = [...f.kezdo]; paritas = f.kezdo.map(() => false);
      idoAll();
      const w = Math.max(...f.lampak.map(([x]) => x)) + 1, h = Math.max(...f.lampak.map(([, y]) => y)) + 1;
      const gyok = el('div', 'mj-tipus mj-zold');
      idoDoboz = el('div', 'mj-ido');
      idoSav = el('span', 'tt-sav'); idoBel = el('i'); idoAuto = el('span', 'mj-ido-auto', '🚗');
      idoSav.append(idoBel, idoAuto);
      idoDoboz.append(el('span', null, 'Idő'), idoSav);
      const terkep = el('div', 'mj-terkep');
      terkep.style.gridTemplateColumns = `repeat(${w}, minmax(0, 1fr))`;
      terkep.style.gridTemplateRows = `repeat(${h}, minmax(0, 1fr))`;
      const utak = svg('svg', { class: 'mj-utak', viewBox: `0 0 ${w * 100} ${h * 100}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
      const kp = ([x, y]) => [x * 100 + 50, y * 100 + 50];
      for (const felezo of [false, true]) {
        f.szomszedok.forEach((sz, i) => sz.forEach(j => {
          if (j < i) return;
          const [x1, y1] = kp(f.lampak[i]), [x2, y2] = kp(f.lampak[j]);
          utak.append(svg('line', { x1, y1, x2, y2, class: felezo ? 'mj-felezo' : '' }));
        }));
      }
      terkep.append(utak);
      lampak = f.lampak.map(([x, y], i) => {
        const cs = el('div', 'mj-csomopont');
        cs.style.gridColumn = String(x + 1); cs.style.gridRow = String(y + 1);
        const g = gomb(null, 'tt-gomb-masod mj-lampa', () => erint(i));
        g.dataset.i = i;
        const test = el('span', 'mj-lampa-test');
        test.append(el('i'), el('i'));
        const info = el('span', 'mj-lampa-info');
        const [osztaly, szoveg] = JARMU[f.cel[i]];
        info.append(el('span', 'mj-lampa-szin'), el('span', `mj-jarmu ${osztaly}`, szoveg));
        g.append(test, info);
        cs.append(g);
        terkep.append(cs);
        return g;
      });
      const also = el('div', 'mj-also');
      also.append(gomb('Indul!', 'tt-gomb-fo mj-nagygomb mj-kuld', () => kuld(valasz())));
      gyok.append(idoDoboz, terkep, also);
      gyoker.append(gyok);
      maradt = f.idokeret;
      idoRajz();
      frissit();
    },
    // az idő csak akkor fogy, amikor a futtató választ vár (próbálkozás után újra teljes)
    varakozik(be) { fut = be; if (be && !idozito) idoIndul(); if (!be) idoAll(); },
    async automata(lepesek, ms) {
      const k = lepesek[0]?.kapcsolasok ?? [];
      const dt = ms / (k.length + 1);
      for (const i of k) { await varj(dt); erint(i); }
      await varj(dt);
    },
    bezar() { idoAll(); fut = false; },
  };
}

export function start(p) { return inditTipus('zoldhullam', p, nezet); }
