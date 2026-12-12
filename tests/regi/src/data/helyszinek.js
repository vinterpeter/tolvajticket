// Fokonként a helyszín pontsora (spec „Fokonkénti pontok”, Eszköztábla).
// eszkozFajta: 'nelkul' = eszköz nélkül is (eggyel nehezebb), 'nagyonNehez' = legnehezebb + kétszeres gyanú,
// 'kotelezo' = eszköz nélkül zárt; null = nem buktatható menekülés.
const P = {
  riaszto: { id: 'riaszto', nev: 'Riasztó', minijatek: 'aramkor', eszkozFajta: 'nagyonNehez', alap: 'drotvago', profi: 'riasztohekker' },
  zar: { id: 'zar', nev: 'Zár', minijatek: 'kulcsminta', eszkozFajta: 'nelkul', alap: 'zarfeltoro', profi: 'elektronikus-zarnyito' },
  bekotes: { id: 'bekotes', nev: 'Bekötés', minijatek: 'szampar', eszkozFajta: 'nelkul', alap: 'bekotokabel', profi: 'kulcsmasolo', zsakmany: true },
  gps: { id: 'gps', nev: 'GPS', minijatek: 'robot', eszkozFajta: 'kotelezo', alap: 'jelzavaro', profi: 'muholdas-zavaro' },
  hatsoAjto: { id: 'hatso-ajto', nev: 'Hátsó ajtó zárja', minijatek: 'kulcsminta', eszkozFajta: 'nelkul', alap: 'zarfeltoro', profi: 'elektronikus-zarnyito' },
  kamera: { id: 'kamera', nev: 'Kamera állkép', minijatek: 'allkep', eszkozFajta: 'kotelezo', alap: 'fenykepes-tabla', profi: 'videohurok' },
  kamerak: { id: 'kamerak', nev: 'Kamerák', minijatek: 'allkep', eszkozFajta: 'kotelezo', alap: 'fenykepes-tabla', profi: 'videohurok' },
  kassza: { id: 'kassza', nev: 'Kassza', minijatek: 'kodfejto', eszkozFajta: 'nelkul', alap: 'sztetoszkop', profi: 'szeffuro-robot', zsakmany: true },
  vitrin: { id: 'vitrin', nev: 'Vitrin', minijatek: 'kulcsminta', eszkozFajta: 'nelkul', alap: 'zarfeltoro', profi: 'elektronikus-zarnyito', zsakmany: true },
  szef: { id: 'szef', nev: 'Széf', minijatek: 'kodfejto', eszkozFajta: 'nagyonNehez', alap: 'sztetoszkop', profi: 'szeffuro-robot', zsakmany: true },
  felvetelek: { id: 'felvetelek', nev: 'Felvételek törlése', minijatek: 'fajlkereso', eszkozFajta: 'kotelezo', alap: 'hackerlaptop', profi: 'virusos-pendrive' },
  elhajtas: { id: 'elhajtas', nev: 'Elhajtás', minijatek: null, eszkozFajta: null, menekules: 'egyszeru' },
  menekules: { id: 'menekules', nev: 'Menekülés', minijatek: null, eszkozFajta: null, menekules: 'egyszeru' },
  menekulesLampa: { id: 'menekules', nev: 'Menekülés', minijatek: 'zoldhullam', eszkozFajta: 'nelkul', alap: 'forgalomiranyito', profi: 'zoldhullam-program', menekules: 'lampas' },
};
const pont = p => ({ zsakmany: false, menekules: null, ...p });

export const HELYSZINEK = {
  1: { nev: 'Régi autó', tipus: 'auto', pontok: [P.zar, P.bekotes, P.elhajtas].map(pont) },
  2: { nev: 'Átlagos autó', tipus: 'auto', pontok: [P.riaszto, P.zar, P.bekotes, P.menekules].map(pont) },
  3: { nev: 'Sportautó', tipus: 'auto', pontok: [P.riaszto, P.gps, P.zar, P.bekotes, P.menekulesLampa].map(pont) },
  4: { nev: 'Kisbolt', tipus: 'kisbolt', pontok: [P.hatsoAjto, P.kamera, P.kassza, P.menekules].map(pont) },
  5: { nev: 'Ékszerbolt', tipus: 'ekszerbolt', pontok: [P.riaszto, P.zar, P.kamera, P.vitrin, P.felvetelek, P.menekules].map(pont) },
  6: { nev: 'Bankfiók', tipus: 'bank', pontok: [P.riaszto, P.zar, P.kamerak, P.szef, P.felvetelek, P.menekulesLampa].map(pont) },
};

export const zsakmanyIndex = fok => HELYSZINEK[fok].pontok.findIndex(p => p.zsakmany);
