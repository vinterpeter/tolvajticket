// Zár feltörése – kulcsminta: a zár csapjai oszlopok; a „?” csapok magassága fel/le nyilakkal állítható, „Próba!”.
// Tükrözött kulcsnál a minta kulcs (tükörkép) is látszik.
import { inditTipus, el, gomb, ikon, stilus, varj, uzen, villant } from './kozos.js';

const FEL = ['M6 15l6-6 6 6'], LE = ['M6 9l6 6 6-6'];

stilus('mj-kulcs-stilus', `
.mj-kulcs { flex-direction: column; align-items: center; justify-content: center; }
.mj-kulcs-sor { display: flex; gap: 18px; align-items: stretch; justify-content: center; flex: 1 1 auto; min-height: 0; width: 100%; }
.mj-kulcs-panel { display: flex; flex-direction: column; gap: 8px; align-items: center; padding: 12px 16px; }
.mj-zarhaz { background: linear-gradient(#FFE27A, #F2B934); }
.mj-mintakulcs { background: linear-gradient(#EEF1F4, #C9D0D8); align-self: center; }
.mj-csapok { display: flex; gap: clamp(6px, 1.2vw, 14px); align-items: stretch; flex: 1 1 auto; min-height: 0; }
.mj-csap { display: flex; flex-direction: column; align-items: center; gap: 6px; width: clamp(54px, 7vw, 76px); }
.mj-csap .tt-gomb { width: 100%; height: 56px; padding: 0; }
.mj-csap-hely { height: 56px; }
.mj-akna { position: relative; width: 100%; flex: 1 1 auto; min-height: 90px; max-height: 260px; background: #3A2E12;
  border: 3px solid var(--tinta); border-radius: 8px; overflow: hidden; }
.mj-mintakulcs .mj-akna { background: #59626C; max-height: 170px; min-height: 70px; }
.mj-rud { position: absolute; left: 10%; right: 10%; bottom: 0; background: #FFF4D6; border: 3px solid var(--tinta);
  border-bottom: none; border-radius: 6px 6px 0 0; transition: height .18s; }
.mj-csap-kerdes .mj-rud { background: #fff; border-style: dashed; }
.mj-csap-allit .mj-rud { background: var(--sarga); }
.mj-szam { position: absolute; left: 0; right: 0; top: 4px; text-align: center; font-family: var(--cim); font-size: 30px; color: #fff;
  text-shadow: 2px 2px 0 var(--tinta); }
.mj-kulcs-kesz .mj-rud { background: var(--ok-h); }
@media (orientation: portrait) { .mj-kulcs-sor { flex-direction: column; align-items: center; } }
`);

/** Egy csapsor rajza; `allithato` indexeknél fel/le gomb. → { frissit(ertekek) } */
function csapsor(ertekek, allithato, onAllit) {
  const doboz = el('div', 'mj-csapok');
  const csapok = ertekek.map((_, i) => {
    const c = el('div', 'mj-csap');
    const akna = el('div', 'mj-akna');
    const rud = el('div', 'mj-rud');
    const szam = el('div', 'mj-szam');
    akna.append(rud, szam);
    if (allithato.has(i)) {
      c.classList.add('mj-csap-allit');
      const fel = gomb(null, 'tt-gomb-masod', () => onAllit(i, +1));
      fel.setAttribute('aria-label', `${i + 1}. csap fel`);
      fel.dataset.csap = i; fel.dataset.irany = 'fel';
      fel.append(ikon(FEL, 32));
      const le = gomb(null, 'tt-gomb-masod', () => onAllit(i, -1));
      le.setAttribute('aria-label', `${i + 1}. csap le`);
      le.dataset.csap = i; le.dataset.irany = 'le';
      le.append(ikon(LE, 32));
      c.append(fel, akna, le);
    } else if (onAllit) {
      c.append(el('div', 'mj-csap-hely'), akna, el('div', 'mj-csap-hely'));
    } else c.append(akna);
    doboz.append(c);
    return { c, rud, szam };
  });
  const frissit = vs => vs.forEach((v, i) => {
    const { c, rud, szam } = csapok[i];
    c.classList.toggle('mj-csap-kerdes', v == null);
    rud.style.height = `${v == null ? 30 : 10 + (v / 9) * 78}%`;
    szam.textContent = v == null ? '?' : String(v);
  });
  frissit(ertekek);
  return { doboz, frissit };
}

function nezet({ gyoker, kuld }) {
  let f, ertek, lyuk, sor, gyok;
  const allit = (i, d) => {
    const v = ertek[i];
    ertek[i] = v == null ? (d > 0 ? 1 : 9) : Math.max(1, Math.min(9, v + d));
    sor.frissit(ertek);
  };
  const probal = () => {
    if (lyuk.some(i => ertek[i] == null)) { uzen(gyoker, 'Állítsd be az összes ? csapot!'); return; }
    kuld(lyuk.map(i => ertek[i]));
  };
  return {
    megjelenit(ff) {
      f = ff;
      ertek = [...f.csapok];
      lyuk = f.csapok.flatMap((c, i) => (c === null ? [i] : []));
      gyok = el('div', 'mj-tipus mj-kulcs');
      const felso = el('div', 'mj-kulcs-sor');
      if (f.tukor) {
        const minta = el('div', 'tt-kartya mj-kulcs-panel mj-mintakulcs');
        minta.append(el('span', 'mj-cimke', 'Minta: a kulcs tükörképe'), csapsor(f.tukor, new Set(), null).doboz);
        felso.append(minta);
      }
      const zar = el('div', 'tt-kartya mj-kulcs-panel mj-zarhaz');
      sor = csapsor(ertek, new Set(lyuk), allit);
      zar.append(el('span', 'mj-cimke', f.tukor ? 'A zár: állítsd be a kulcsot' : 'A zár csapjai'), sor.doboz);
      felso.append(zar);
      const also = el('div', 'mj-also');
      also.append(gomb('Próba!', 'tt-gomb-fo mj-nagygomb mj-kuld', probal));
      gyok.append(felso, also);
      gyoker.append(gyok);
    },
    visszajelzes(e) {
      if (e.kesz) { gyok.classList.add('mj-kulcs-kesz'); villant(gyok, 'mj-villan'); }
    },
    async automata(lepesek, ms) {
      const jo = lepesek[0] ?? [];
      const dt = ms / (jo.length + 1);
      for (let k = 0; k < jo.length; k++) { await varj(dt); ertek[lyuk[k]] = jo[k]; sor.frissit(ertek); }
      await varj(dt);
      gyok.classList.add('mj-kulcs-kesz');
    },
  };
}

export function start(p) { return inditTipus('kulcsminta', p, nezet); }
