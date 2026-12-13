// A spec „Játékszámok” fejezete kódban – minden szám egyetlen helye. Ha itt változik valami, a spec is változzon.
export const KEZDO_PENZ = 3000;
export const SZINTKUSZOB = [0, 20, 50, 100, 170, 270];        // az N. szint küszöbe: SZINTKUSZOB[N-1]
export const MAX_SZINT = 6;
export const MAX_ERTEK = 1e9;                                  // pénz és hírnév felső vágása (terv 5. pont)
export const GYANU_MAX = 100;
export const FOKOZATOK = 4;                                    // feladvány-fokozatok: 0 könnyű … 3 legnehezebb

// fok → jutalom (Ft), hírnév, csillag (K17: = fok), alapfokozat (K15: „normál” = alap eszközzel)
export const FOKOK = {
  1: { jutalom: 2000, hirnev: 10, csillag: 1, alapFokozat: 0 },
  2: { jutalom: 6000, hirnev: 15, csillag: 2, alapFokozat: 0 },
  3: { jutalom: 15000, hirnev: 25, csillag: 3, alapFokozat: 1 },
  4: { jutalom: 25000, hirnev: 35, csillag: 4, alapFokozat: 1 },
  5: { jutalom: 60000, hirnev: 50, csillag: 5, alapFokozat: 2 },
  6: { jutalom: 200000, hirnev: 80, csillag: 6, alapFokozat: 2 },
};

export const ESZKOZ_AR = {
  zarfeltoro: 1500, bekotokabel: 1000, drotvago: 3000, jelzavaro: 10000, 'fenykepes-tabla': 5000,
  hackerlaptop: 20000, sztetoszkop: 8000, forgalomiranyito: 15000,
  'elektronikus-zarnyito': 25000, kulcsmasolo: 20000, riasztohekker: 40000, 'muholdas-zavaro': 60000,
  videohurok: 50000, 'virusos-pendrive': 80000, 'szeffuro-robot': 100000, 'zoldhullam-program': 70000,
};
// ruha → ár, hibánkénti gyanú
export const RUHA_SZAM = { kapucnis: [0, 25], bohoc: [4000, 25], postas: [12000, 20], takarito: [30000, 15] };
// autó → ár, lámpaidő (mp, K7), gyorsaság-csillag
export const AUTO_SZAM = { kombi: [0, 1.0, 1], kisauto: [20000, 1.3, 2], sportkocsi: [90000, 1.6, 3] };

export const AUTOMATA_MS = 2000;                               // profi eszköz animációja (≤ 3 mp, spec 7.)
export const ZOLDHULLAM_IDO = { alap: 10, szorzo: 5 };         // idokeret = alap + lampaIdo × szorzo × minLepes (terv 4.)
export const KONNYITES_HIBANKENT = 3;                          // ennyi hiba után könnyebb (spec 15.)

// Kimenet és nehézségi modell (terv 4.1–4.2)
export const IDO_MAX_MP = 600;                                 // egy kimenet ideje legfeljebb 10 perc
export const TISZTA_MAX_HIBA = 1;                              // ennyi hibáig „tiszta” a siker (könnyítés nélkül)
export const MODELL = { ablak: 8, minimum: 5, felsoSzam: 875, felsoNev: 1000, alsoSzam: 1, alsoNev: 2 }; // 0,875 és 0,5 egész arányban

// Jelvények (spec „Jelvények”): kézi sikerek száma bronzhoz / ezüsthöz; arany: kézi siker legalább ebben a fokozatban
export const JELVENY_KUSZOB = { bronz: 5, ezust: 15 };
export const ARANY_MIN_FOKOZAT = 2;

// Napi korlát és játékidő (terv 3.2, 4.4, 4.5; D34)
export const JATEKIDO_UTEM_MS = 5000;                          // a látható lap ennyi időnként számol be
export const JATEKIDO_LEPES_MAX_MS = 6000;                     // egy beszámítási lépés legfeljebb ennyi (óraugrás ellen)
export const KORLAT_DB = { min: 1, max: 10 };
export const KORLAT_PERC = { min: 10, max: 120, lepes: 5 };
export const FELOLD_DB = 1;                                    // egy szülői feloldás: +1 küldetés
export const FELOLD_PERC = 15;                                 // vagy +15 perc
export const NAPI_MEGORZES = 30;                               // napi sorok: [ma − 29, ma]
