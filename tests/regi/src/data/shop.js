// Bolt: eszközök, ruhák, autók. A számok a szamok.js-ből; az azonosítók végleges kulcsok (terv 5. pont).
import { ESZKOZ_AR, RUHA_SZAM, AUTO_SZAM } from './szamok.js';

const e = (id, nev, szint, minijatek, haszon) => ({ id, fajta: 'eszkoz', nev, szint, minijatek, ar: ESZKOZ_AR[id], haszon });
export const ESZKOZOK = [
  e('zarfeltoro', 'Zárfeltörő készlet', 'alap', 'kulcsminta', 'Könnyebb zárfeltörés.'),
  e('bekotokabel', 'Bekötő kábelek', 'alap', 'szampar', 'Könnyebb autóbekötés.'),
  e('drotvago', 'Drótvágó', 'alap', 'aramkor', 'Nélküle a riasztó nagyon nehéz.'),
  e('jelzavaro', 'Jelzavaró', 'alap', 'robot', 'Ezzel kiiktathatod a GPS-t.'),
  e('fenykepes-tabla', 'Fényképes tábla', 'alap', 'allkep', 'Állóképet tehetsz a kamera elé.'),
  e('hackerlaptop', 'Hackerlaptop', 'alap', 'fajlkereso', 'Ezzel törölheted a felvételeket.'),
  e('sztetoszkop', 'Sztetoszkóp', 'alap', 'kodfejto', 'Könnyebb kassza és széf.'),
  e('forgalomiranyito', 'Forgalomirányító app', 'alap', 'zoldhullam', 'Könnyebb menekülés a lámpákkal.'),
  e('elektronikus-zarnyito', 'Elektronikus zárnyitó', 'profi', 'kulcsminta', 'Egy gombbal kinyitja a zárat.'),
  e('kulcsmasolo', 'Kulcsmásoló szkenner', 'profi', 'szampar', 'Egy gombbal beindítja az autót.'),
  e('riasztohekker', 'Riasztóhekker app', 'profi', 'aramkor', 'Egy gombbal kikapcsolja a riasztót.'),
  e('muholdas-zavaro', 'Műholdas zavaró', 'profi', 'robot', 'Egy gombbal kiiktatja a GPS-t.'),
  e('videohurok', 'Videóhurok-doboz', 'profi', 'allkep', 'Egy gombbal kimerevíti a kamerát.'),
  e('virusos-pendrive', 'Vírusos pendrive', 'profi', 'fajlkereso', 'Egy gombbal törli a felvételeket.'),
  e('szeffuro-robot', 'Széffúró robot', 'profi', 'kodfejto', 'Egy gombbal kinyitja a kasszát és a széfet.'),
  e('zoldhullam-program', 'Zöldhullám-program', 'profi', 'zoldhullam', 'Egy gombbal zöldre váltja a lámpákat.'),
];

const r = (id, nev, haszon) => ({ id, fajta: 'ruha', nev, ar: RUHA_SZAM[id][0], gyanu: RUHA_SZAM[id][1], haszon });
export const RUHAK = [
  r('kapucnis', 'Fekete kapucnis', 'Nincs különleges hatása.'),
  r('bohoc', 'Bohócjelmez', 'Csak vicces kinézet, nincs hatása.'),
  r('postas', 'Postás-álca', 'Hibánként kevesebb gyanú (+20 a +25 helyett).'),
  r('takarito', 'Takarító-álca', 'Hibánként sokkal kevesebb gyanú (+15 a +25 helyett).'),
];

const a = (id, nev, haszon) => ({ id, fajta: 'auto', nev, ar: AUTO_SZAM[id][0], lampaIdo: AUTO_SZAM[id][1], csillag: AUTO_SZAM[id][2], haszon });
export const AUTOK = [
  a('kombi', 'Rozsdás kombi', 'Lassú, de megbízható.'),
  a('kisauto', 'Fürge kisautó', 'Több időd van a lámpákra menekülés közben.'),
  a('sportkocsi', 'Sportkocsi', 'A legtöbb időd van a lámpákra menekülés közben.'),
];

export const KEZDO_RUHA = 'kapucnis';
export const KEZDO_AUTO = 'kombi';
export const TETEL = Object.fromEntries([...ESZKOZOK, ...RUHAK, ...AUTOK].map(t => [t.id, t]));
