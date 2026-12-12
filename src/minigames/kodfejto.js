// Széf / kassza – kódfejtő: számtárcsák fel/le nagy gombokkal; a nyomok buborékokban egymás alatt, mindegyik
// mellett hangszóró; „Nyit!” küldi a kódot.
import { inditTipus, el, gomb, ikon, hangGomb, stilus, varj, villant } from './kozos.js';

const FEL = ['M6 15l6-6 6 6'], LE = ['M6 9l6 6 6-6'];

stilus('mj-kod-stilus', `
.mj-kod { align-items: stretch; }
.mj-nyomok { flex: 1 1 50%; display: flex; flex-direction: column; gap: 10px; overflow: auto; padding: 4px 8px 8px 2px; justify-content: center; }
.mj-nyom { display: flex; align-items: center; gap: 10px; padding: 8px 8px 8px 14px; }
.mj-nyom p { margin: 0; flex: 1 1 auto; font-size: clamp(18px, 2.2vw, 22px); line-height: 1.3; }
.mj-nyom-szam { flex: 0 0 auto; width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; background: var(--tinta);
  color: var(--sarga); font-family: var(--cim); font-size: 20px; }
.mj-szef { flex: 1 1 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 16px;
  background: linear-gradient(#6B7682, #46505B); border: 4px solid var(--tinta); border-radius: 16px; box-shadow: 6px 6px 0 var(--tinta); }
.mj-szef-cim { font-family: var(--cim); color: #fff; font-size: 28px; letter-spacing: .08em; text-shadow: 2px 2px 0 var(--tinta); }
.mj-tarcsak { display: flex; gap: clamp(8px, 1.6vw, 18px); }
.mj-tarcsa { display: flex; flex-direction: column; align-items: center; gap: 8px; }
.mj-tarcsa .tt-gomb { width: 72px; height: 60px; padding: 0; }
.mj-tarcsa-szam { width: 80px; height: 92px; display: grid; place-items: center; background: #151515; color: var(--sarga); border: 4px solid #C9D0D8;
  border-radius: 12px; font-family: var(--cim); font-size: 62px; line-height: 1; }
.mj-kod-kesz .mj-szef { background: linear-gradient(#5FBF84, #2E7D4F); }
.mj-kod-kesz .mj-tarcsa-szam { color: #C9F2D6; }
@media (orientation: portrait) { .mj-kod { flex-direction: column; } .mj-nyomok { flex: 1 1 auto; } .mj-szef { flex: 0 0 auto; } }
`);

function nezet({ gyoker, kuld, hang }) {
  let f, kod = [], szamok = [], gyok;
  const frissit = () => szamok.forEach((s, i) => { s.textContent = String(kod[i]); });
  const teker = (i, d) => { kod[i] = (kod[i] + d + 10) % 10; frissit(); };
  return {
    megjelenit(ff) {
      f = ff; kod = Array(f.jegyek).fill(0);
      gyok = el('div', 'mj-tipus mj-kod');
      const nyomok = el('div', 'mj-nyomok');
      f.nyomok.forEach((ny, k) => {
        const b = el('div', 'tt-buborek mj-nyom');
        b.append(el('span', 'mj-nyom-szam', String(k + 1)), el('p', null, ny.szoveg), hangGomb(hang, ny.szoveg, `${k + 1}. nyom felolvasása`));
        nyomok.append(b);
      });
      const szef = el('div', 'mj-szef');
      const tarcsak = el('div', 'mj-tarcsak');
      szamok = kod.map((_, i) => {
        const t = el('div', 'mj-tarcsa');
        const fel = gomb(null, 'tt-gomb-masod', () => teker(i, +1));
        fel.dataset.tarcsa = i; fel.dataset.irany = 'fel'; fel.setAttribute('aria-label', `${i + 1}. szám fel`);
        fel.append(ikon(FEL, 34));
        const le = gomb(null, 'tt-gomb-masod', () => teker(i, -1));
        le.dataset.tarcsa = i; le.dataset.irany = 'le'; le.setAttribute('aria-label', `${i + 1}. szám le`);
        le.append(ikon(LE, 34));
        const sz = el('div', 'mj-tarcsa-szam');
        t.append(fel, sz, le);
        tarcsak.append(t);
        return sz;
      });
      szef.append(el('span', 'mj-szef-cim', 'Kód'), tarcsak, gomb('Nyit!', 'tt-gomb-fo mj-nagygomb mj-kuld', () => kuld({ kod: [...kod] })));
      gyok.append(nyomok, szef);
      gyoker.append(gyok);
      frissit();
    },
    visszajelzes(e) {
      if (e.kesz) { gyok.classList.add('mj-kod-kesz'); villant(gyok.lastChild, 'mj-villan'); }
    },
    async automata(lepesek, ms) {
      const cel = lepesek[0]?.kod ?? kod;
      const lepes = cel.reduce((s, c, i) => s + ((c - kod[i] + 10) % 10), 0) || 1, dt = Math.min(120, ms / (lepes + 1));
      for (let i = 0; i < cel.length; i++) while (kod[i] !== cel[i]) { await varj(dt); teker(i, +1); }
      await varj(Math.max(0, ms - dt * lepes));
      gyok.classList.add('mj-kod-kesz');
    },
  };
}

export function start(p) { return inditTipus('kodfejto', p, nezet); }
