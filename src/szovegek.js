// A játék kimondott (és kiírt) mondatai egy helyen: az app ezeket használja, a hangfelvevő szkript
// (tools/hang/felvesz.mjs) pedig ugyanezekből sorolja fel az előre felveendő mondatokat.
import { ft } from './lib/magyar.js';

const sz = s => s.replace(/\s/g, ' ');   // nem törő szóköz → szóköz (kimondáshoz)

export const SZ = {
  profi: 'Profi eszközöd van! Megcsinálja helyetted, vagy csináld meg kézzel!',
  kezdo: 'Szia ügynök! Folytatod, vagy új játékot kezdesz?',
  ujJatek: 'Új játék. Válassz egy munkát!',
  ujJatekKerdes: 'Biztosan új játékot kezdesz? A mostani haladás törlődik.',
  feladomKerdes: 'Biztosan feladod ezt a munkát? Nem kapsz érte semmit, de nem is veszítesz.',
  feladomRiasztas: 'Riasztás közben nem lehet feladni. Menekülj!',
  mentesTorolve: 'A mentés törlődött.',
  masikAblak: 'Másik ablakban is játszottál – frissítettem.',
  jovobeli: 'Ezt a mentést egy újabb játékverzió készítette. Frissítsd az oldalt.',
  nemMent: 'Figyelem: ezen az eszközön most nem tudom menteni a játékot.',
  korlat: 'A banda pihen, holnap folytatjuk!',                  // ideiglenes (E6); a lezáró képernyő az E8
  riasztas: 'Riasztás! Gyorsan menekülj!',
  riasztasZart: 'Riasztás van! Most csak menekülni lehet.',
  menekultCim: 'Megmenekültél!',
  menekult: 'De a zsákmány nem jött veled. Próbáld újra!',
  sikerCim: 'Siker!',
  szintlepesCim: 'Szintlépés!',
  pontKesz: nev => `Kész: ${nev}!`,
  marKesz: nev => `${nev}: ez már kész.`,
  elobb: nev => `Előbb ezt kell megcsinálni: ${nev}.`,
  kell: (nev, ar) => sz(`Kell: ${nev} – a boltban ${ft(ar)}.`),
  menekules: nev => `${nev}!`,
  vasarolt: nev => `Megvetted: ${nev}.`,
  siker: (j, riasztasUtan) => sz(`Megkaptad: ${ft(j.penz)} és ${j.hirnev} hírnév.${riasztasUtan ? ' A riasztás miatt csak a felét.' : ''}`),
  szintlepes: n => `Elérted a ${n}. szintet. Új munkák nyíltak meg!`,
  ticket: (t, kell = []) => sz(`${t.cim}. ${t.leiras}${kell.length ? ' ' + kell.join(' ') : ''}`),
  helyszin: (cim, kezdoPont, riasztas) => `${cim}. ${riasztas ? 'Riasztás van, menekülj!' : `Kezdd itt: ${kezdoPont}.`}`,
  allapot: (szint, penz, hirnev) => sz(`${szint}. szint. ${ft(penz)}. ${hirnev} hírnév.`),
};
