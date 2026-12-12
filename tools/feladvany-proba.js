// Feladvány-próba: típus- és fokozatválasztó, a keret megnyitása hamis hanggal és hamis állapotcsatornával
// (a state nélkül: egyszerű számláló, 3 hibánként fokozat−1 és új mag; 4 hiba után dupla gyanúnál riasztás).
import { nyitMinijatek } from '../src/minigames/keret.js';

const TIPUSOK = ['kulcsminta', 'szampar', 'aramkor', 'robot', 'allkep', 'fajlkereso', 'kodfejto', 'zoldhullam'];
const NEV = { kulcsminta: 'Zár', szampar: 'Bekötés', aramkor: 'Riasztó', robot: 'GPS', allkep: 'Kamera állkép',
  fajlkereso: 'Felvételek törlése', kodfejto: 'Széf', zoldhullam: 'Menekülés' };
const beall = { tipus: 'kulcsminta', fokozat: 0, automata: false, dupla: false, mag: 1 };

const $ = id => document.getElementById(id);
function valaszto(doboz, elemek, kulcs, cimke) {
  const gombok = elemek.map(v => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tt-gomb tt-gomb-masod'; b.textContent = cimke(v); b.dataset[kulcs] = String(v);
    b.addEventListener('click', () => { beall[kulcs] = v; frissit(); });
    doboz.append(b);
    return [v, b];
  });
  return () => gombok.forEach(([v, b]) => b.setAttribute('aria-pressed', String(beall[kulcs] === v)));
}
const frissitok = [
  valaszto($('tipusok'), TIPUSOK, 'tipus', t => NEV[t]),
  valaszto($('fokozatok'), [0, 1, 2, 3], 'fokozat', f => `${f}. fokozat`),
  valaszto($('kapcsolok'), [false, true], 'automata', a => (a ? 'Profi eszköz' : 'Kézi')),
  valaszto($('kapcsolok'), [false, true], 'dupla', d => (d ? 'Dupla gyanú' : 'Sima gyanú')),
];
function frissit() { frissitok.forEach(f => f()); }
frissit();

const hang = { mond: s => console.log('[hang] mond:', s), jelez: t => console.log('[hang] jelez:', t) };

$('indit').addEventListener('click', async () => {
  const mag = beall.mag++;
  const futas = { pontIndex: 0, nyitas: 1, proba: 0, tipus: beall.tipus, fokozat: beall.fokozat, mag, elozoMag: null,
    automata: beall.automata, opciok: beall.tipus === 'zoldhullam' ? { lampaIdo: 1 } : {} };
  const pont = { id: beall.tipus, nev: NEV[beall.tipus], minijatek: beall.tipus, gyanuSzorzo: beall.dupla ? 2 : 1, automata: beall.automata };
  let gyanu = 0, hibak = 0, fokozat = futas.fokozat, aktMag = mag;
  // a Playwright-próba innen számolja a megoldást (nem gomb, a felületen nem látszik)
  window.__proba = { tipus: futas.tipus, fokozat, mag, opciok: futas.opciok, probak: [] };
  const onProbalkozas = async ({ siker, proba }) => {
    window.__proba.probak.push({ siker, proba });
    if (siker) return { folytat: false, proba: proba + 1 };
    hibak++;
    gyanu = Math.min(100, gyanu + 25 * pont.gyanuSzorzo);
    if (gyanu >= 100) return { folytat: false, proba: proba + 1 };
    if (hibak % 3 === 0) { fokozat = Math.max(0, fokozat - 1); aktMag = (aktMag * 31 + 7) >>> 0; }
    Object.assign(window.__proba, { fokozat, mag: aktMag });
    return { folytat: true, fokozat, mag: aktMag, proba: proba + 1 };
  };
  const kezzelFutas = async () => {
    const f = { ...futas, automata: false, fokozat: Math.max(0, futas.fokozat - 1) };
    Object.assign(window.__proba, { fokozat: f.fokozat, mag: f.mag });
    fokozat = f.fokozat;
    return f;
  };
  $('menu').inert = true;
  const r = await nyitMinijatek({ gyoker: $('gyoker'), futas, pont, hang, onProbalkozas, kezzelFutas, gyanu: () => gyanu });
  $('menu').inert = false;
  window.__proba.eredmeny = r;
  $('eredmeny').textContent = r.siker ? 'Siker!' : 'Megszakítva.';
  console.log('[proba] eredmény:', JSON.stringify(r));
});
