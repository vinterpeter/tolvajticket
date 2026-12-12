// Helyszín-sablonok (terv 6. pont, spec 6c): helyszíntípusonként 4 alaprajz, mindegyikben 3 pontelrendezés + tartalék helyek.
// Mértékegység ≈ méter; x jobbra, z a néző (kamera) felé, y fel; a terület kb. 40 × 40 m, a középpont az origó.
// Épülethely: { x, z, w, d, h:[min,max], tipus, horgony:[ax, az] } – a horgony oldali lap helyben marad méretezéskor
// (pl. az utcára néző homlokzat), így a falra tett pont nem kerül épület belsejébe.

// ---------- Autós helyszínek (utca) ----------
// Elrendezés: { auto: [x, z, irany] (a célautó; irany fokban, előre = (cos, sin) az x–z síkon), riaszto, menekules: [x, y, z] }.
// A célautó pontjai (zár = vezetőoldali ajtó, bekötés = motorháztető, GPS = csomagtartó) a gen.js-ben jönnek az autóból.
const hatsoSor = (xs, z, w, d, h, tipus = 'haz') => xs.map(x => ({ x, z, w, d, h, tipus, horgony: [0, 1] }));

const AUTO = [
  {
    id: 'egyenes-utca', nev: 'Egyenes utca', irany: 0,
    berendezes: [
      { tipus: 'ut', x: 0, z: 0, w: 40, d: 7, h: 0.02 },
      { tipus: 'jarda', x: 0, z: -4.75, w: 40, d: 2.5, h: 0.15 },
      { tipus: 'jarda', x: 0, z: 4.75, w: 40, d: 2.5, h: 0.15 },
      { tipus: 'lampa', x: -10, z: 4.2, w: 0.3, d: 0.3, h: 4 },
      { tipus: 'lampa', x: 10, z: -4.2, w: 0.3, d: 0.3, h: 4 },
      { tipus: 'fa', x: -16, z: 9, w: 2, d: 2, h: 4 },
      { tipus: 'fa', x: 4, z: 9, w: 2, d: 2, h: 4 },
    ],
    epuletek: [
      ...hatsoSor([-15, -7.5, 0, 7.5, 15], -10.5, 7, 8, [4, 9]),
      { x: -14, z: 11, w: 6, d: 6, h: [2.5, 3.5], tipus: 'kis-haz', horgony: [0, -1] },
      { x: 14, z: 11, w: 6, d: 6, h: [2.5, 3.5], tipus: 'kis-haz', horgony: [0, -1] },
    ],
    elrendezesek: [
      { auto: [-3, -1.8, 0], riaszto: [4, 1.8, -6.1], menekules: [8, 0.3, 1.8] },
      { auto: [4, 1.8, 180], riaszto: [-2, 1.8, -6.1], menekules: [-6, 0.3, -1.5] },
      { auto: [-6, 1.8, 0], riaszto: [0, 1.8, -6.1], menekules: [4, 0.3, -1.8] },
    ],
    tartalek: [[-10, 1, 4.5], [10, 1, 4.5], [0, 1, 4.8], [-4, 1, -4.5], [6, 1, -4.5], [-12, 0.5, 0], [12, 0.5, 0], [0, 0.5, 0]],
    parkolo: [[-12, -1.8, 0], [10, 1.8, 180], [-14, 1.8, 180], [15, -1.8, 0]],
    jaroUtak: [[[-18, -4.8], [18, -4.8]], [[18, 4.8], [-18, 4.8]], [[-8, -4.8], [-8, 4.8], [-2, 4.8]]],
  },
  {
    id: 'utcasarok', nev: 'Utcasarok', irany: 0,
    berendezes: [
      { tipus: 'ut', x: 0, z: 0, w: 40, d: 7, h: 0.02 },
      { tipus: 'ut', x: 0, z: -11.75, w: 7, d: 16.5, h: 0.02 },
      { tipus: 'zebra', x: 0, z: -4.5, w: 7, d: 2, h: 0.03 },
      { tipus: 'lampa', x: 4.2, z: -4.2, w: 0.3, d: 0.3, h: 4 },
      { tipus: 'jelzolampa', x: -4.2, z: 4.2, w: 0.3, d: 0.3, h: 3 },
      { tipus: 'fa', x: -12, z: 9, w: 2, d: 2, h: 4 },
    ],
    epuletek: [
      { x: -15.5, z: -11, w: 7, d: 9, h: [4, 9], tipus: 'haz', horgony: [0, 1] },
      { x: -8.5, z: -11, w: 6, d: 9, h: [4, 8], tipus: 'haz', horgony: [1, 1] },
      { x: 8.5, z: -11, w: 6, d: 9, h: [4, 8], tipus: 'haz', horgony: [-1, 1] },
      { x: 15.5, z: -11, w: 7, d: 9, h: [4, 9], tipus: 'haz', horgony: [0, 1] },
      { x: -13, z: 12, w: 9, d: 8, h: [2.5, 3.5], tipus: 'kis-haz', horgony: [0, -1] },
      { x: 13, z: 12, w: 9, d: 8, h: [2.5, 3.5], tipus: 'kis-haz', horgony: [0, -1] },
    ],
    elrendezesek: [
      { auto: [1.8, -9, 90], riaszto: [-5.2, 1.8, -10], menekules: [5, 0.3, -5] },
      { auto: [-9, -1.8, 0], riaszto: [-12, 1.8, -6.1], menekules: [-1.5, 0.3, -9] },
      { auto: [8, 1.8, 180], riaszto: [11, 1.8, -6.1], menekules: [1.5, 0.3, -7] },
    ],
    tartalek: [[0, 0.5, 0], [-10, 0.8, 4.5], [10, 0.8, 4.5], [-5, 0.8, -4.6], [5, 0.8, -4.6], [-14, 0.5, 0], [14, 0.5, 0], [0, 0.5, -8]],
    parkolo: [[-15, -1.8, 0], [15, 1.8, 180], [-1.8, -16, 270], [-14, 1.8, 180]],
    jaroUtak: [[[-18, -4.8], [-4.5, -4.8], [-4.5, -18]], [[18, 4.8], [-18, 4.8]], [[4.6, -18], [4.6, -4.8], [18, -4.8]]],
  },
  {
    id: 'parkolo', nev: 'Parkoló', irany: 0,
    berendezes: [
      { tipus: 'aszfalt', x: 0, z: -0.5, w: 26, d: 13, h: 0.02 },
      { tipus: 'ut', x: 0, z: 9, w: 40, d: 4, h: 0.02 },
      { tipus: 'parkolovonal', x: 0, z: -4.5, w: 24, d: 4.6, h: 0.03 },
      { tipus: 'parkolovonal', x: 0, z: 3, w: 24, d: 4.6, h: 0.03 },
      { tipus: 'lampa', x: -13, z: 6, w: 0.3, d: 0.3, h: 5 },
      { tipus: 'lampa', x: 13, z: 6, w: 0.3, d: 0.3, h: 5 },
      { tipus: 'lampa', x: 0.3, z: -0.8, w: 0.3, d: 0.3, h: 5 },
      { tipus: 'lampa', x: 8, z: -3.5, w: 0.3, d: 0.3, h: 5 },
      { tipus: 'bevasarlokocsi', x: 9, z: -8, w: 1, d: 1.6, h: 1 },
    ],
    epuletek: [
      { x: -6, z: -13.5, w: 11, d: 9, h: [4, 6], tipus: 'aruhaz', horgony: [0, 1] },
      { x: 6, z: -13.5, w: 11, d: 9, h: [4, 6], tipus: 'aruhaz', horgony: [0, 1] },
      { x: -17, z: -3, w: 6, d: 10, h: [3.5, 6], tipus: 'haz', horgony: [1, 0] },
      { x: 17, z: -3, w: 6, d: 10, h: [3.5, 6], tipus: 'haz', horgony: [-1, 0] },
      { x: -16, z: 15, w: 7, d: 6, h: [2.5, 3.5], tipus: 'kis-haz', horgony: [0, -1] },
    ],
    elrendezesek: [
      { auto: [-6, -4.5, 270], riaszto: [-1, 1.8, -8.6], menekules: [2, 0.3, -1] },
      { auto: [6, 3, 90], riaszto: [0.6, 1.8, -0.8], menekules: [0, 0.3, 9] },
      { auto: [2, -0.8, 0], riaszto: [8, 1.8, -3.2], menekules: [10, 0.3, 3] },
    ],
    tartalek: [[0, 0.5, 0], [-10, 0.5, 0], [10, 0.5, 0], [-4, 0.5, 5], [4, 0.5, 5], [0, 1, -8.4], [-12, 0.5, -6], [12, 0.5, -6]],
    parkolo: [[-10, -4.5, 270], [10, -4.5, 270], [-2, 3, 90], [-10, 3, 90], [10, 3, 90], [-2, -4.5, 270]],
    jaroUtak: [[[-12, -8.5], [12, -8.5]], [[10, 7], [0, 1], [-2, -8.5]], [[-18, 11], [18, 11]]],
  },
  {
    id: 'ter', nev: 'Városi tér', irany: 0,
    berendezes: [
      { tipus: 'burkolat', x: 0, z: -1, w: 20, d: 14, h: 0.05 },
      { tipus: 'ut', x: 0, z: 8.5, w: 40, d: 4, h: 0.02 },
      { tipus: 'szokokut', x: 0, z: -1, w: 4, d: 4, h: 0.8 },
      { tipus: 'lampa', x: 5.5, z: -6.8, w: 0.3, d: 0.3, h: 4 },
      { tipus: 'pad', x: -4, z: 3, w: 2, d: 0.6, h: 0.5 },
      { tipus: 'pad', x: 4, z: 3, w: 2, d: 0.6, h: 0.5 },
      { tipus: 'fa', x: -8, z: -6, w: 2, d: 2, h: 4 },
      { tipus: 'fa', x: 8, z: -6, w: 2, d: 2, h: 4 },
    ],
    epuletek: [
      ...hatsoSor([-12, -4, 4, 12], -12, 7.5, 8, [5, 10]),
      { x: -15, z: -2, w: 7, d: 10, h: [4, 8], tipus: 'haz', horgony: [1, 0] },
      { x: 15, z: -2, w: 7, d: 10, h: [4, 8], tipus: 'haz', horgony: [-1, 0] },
      { x: 0, z: -18, w: 6, d: 4, h: [8, 12], tipus: 'templom', horgony: [0, 1] },
    ],
    elrendezesek: [
      { auto: [-5, 8.5, 0], riaszto: [-2, 1.8, 3], menekules: [5, 0.3, 8.5] },
      { auto: [6, -3, 0], riaszto: [5.5, 1.8, -6.5], menekules: [10, 0.3, 3] },
      { auto: [-6, -4, 270], riaszto: [-1, 1.8, -7.6], menekules: [-9, 0.3, 1.5] },
    ],
    tartalek: [[0, 0.5, 3], [-8, 0.5, 2], [8, 0.5, 2], [-3, 0.5, -6], [3, 0.5, -6], [0, 1, -7.5], [-12, 0.5, 8.5], [12, 0.5, 8.5]],
    parkolo: [[10, 8.5, 180], [-14, 8.5, 0], [3, 8.5, 0]],
    jaroUtak: [[[-9, 5], [9, 5]], [[-6, -6], [-3, 1], [3, 1], [6, -6]], [[-18, 10.8], [18, 10.8]]],
  },
];

// ---------- Boltok és bank (nyitott tetejű, „babaházas” belső) ----------
// Terem: [x0, x1, z0, z1]; a hátsó és az oldalfal magas (épület-téglatestként takarhat), az elülső fal alacsony.
// A pontelrendezés a teremhez viszonyított [u, y, v]: u, v ∈ [−1, 1] a falaktól 0,6 m-re; v = 'ajto' az elülső fal
// ajtaja, v = 'utca' a járda szélén. Bútor: [u, v, w, d, h, tipus].
const bolt = (id, nev, terem, butor) => ({ id, nev, irany: 0, terem, butor });

const KISBOLT = {
  sablonok: [
    bolt('sarokbolt', 'Sarki kisbolt', [-7, 7, -5, 4], [[-0.6, -0.3, 4, 0.8, 1.8, 'polc'], [0.5, -0.4, 4, 0.8, 1.8, 'polc'], [-0.8, 0.6, 1.5, 1, 1, 'hutopult']]),
    bolt('hosszu-bolt', 'Hosszú, keskeny bolt', [-4.5, 4.5, -9, 4], [[-0.7, -0.2, 0.8, 6, 1.8, 'polc'], [0.6, -0.5, 0.8, 4, 1.8, 'polc']]),
    bolt('szeles-bolt', 'Széles, lapos bolt', [-10, 10, -4, 3], [[-0.5, -0.3, 6, 0.8, 1.6, 'polc'], [0.55, -0.2, 5, 0.8, 1.6, 'polc'], [0, 0.7, 2, 1, 1, 'gyumolcsstand']]),
    bolt('raktaras-bolt', 'Bolt raktárral', [-8, 8, -7, 4], [[0, -0.45, 12, 0.2, 1.2, 'valaszfal'], [-0.4, 0.2, 4, 0.8, 1.8, 'polc'], [0.7, -0.8, 2, 2, 1.5, 'dobozok']]),
  ],
  elrendezesek: [
    { 'hatso-ajto': [-0.5, 1, -1], kamera: [0.9, 2.4, -1], kassza: [0.2, 1, 0.4], menekules: [-0.4, 0.3, 'utca'] },
    { 'hatso-ajto': [0.5, 1, -1], kamera: [-0.9, 2.4, -1], kassza: [-0.3, 1, 0.3], menekules: [0.5, 0.3, 'utca'] },
    { 'hatso-ajto': [0, 1, -1], kamera: [0.9, 2.4, 0.6], kassza: [-0.6, 1, -0.1], menekules: [0.2, 0.3, 'utca'] },
  ],
};

const EKSZERBOLT = {
  sablonok: [
    bolt('vitrinsoros', 'Vitrinsoros ékszerbolt', [-8, 8, -5, 4], [[0.3, 0.2, 3, 0.8, 1, 'vitrin'], [-0.3, 0.6, 1.5, 0.8, 1, 'vitrin']]),
    bolt('keskeny-szalon', 'Keskeny szalon', [-6, 6, -6, 4], [[0.6, 0.3, 0.8, 3, 1, 'vitrin'], [-0.6, 0.6, 0.8, 2, 1, 'tukor']]),
    bolt('kirakatos', 'Nagy kirakatos bolt', [-9, 9, -4, 3.5], [[0.6, 0.85, 4, 0.6, 1, 'kirakat'], [-0.7, 0.85, 4, 0.6, 1, 'kirakat']]),
    bolt('irodas-szalon', 'Szalon hátsó irodával', [-7, 7, -6.5, 3.5], [[0, -0.5, 10, 0.2, 1.2, 'valaszfal'], [0.6, 0.3, 2, 0.8, 1, 'vitrin']]),
  ],
  elrendezesek: [
    { riaszto: [-0.95, 1.9, 0.1], zar: [0.25, 1, 'ajto'], kamera: [0.9, 2.4, -1], vitrin: [-0.15, 1, -0.1], felvetelek: [-0.6, 1, -1], menekules: [0.65, 0.3, 'utca'] },
    { riaszto: [0.95, 1.9, 0.5], zar: [-0.35, 1, 'ajto'], kamera: [-0.9, 2.4, -1], vitrin: [0.45, 1, -0.15], felvetelek: [-0.1, 1, -1], menekules: [-0.8, 0.3, 'utca'] },
    { riaszto: [0, 2.2, -1], zar: [-0.6, 1, 'ajto'], kamera: [0.9, 2.4, 0.55], vitrin: [-0.35, 1, -0.2], felvetelek: [0.6, 1, -0.4], menekules: [0.4, 0.3, 'utca'] },
  ],
};

const BANK = {
  sablonok: [
    bolt('ugyfelter', 'Tágas ügyféltér', [-9, 9, -6, 4], [[0, 0.1, 8, 0.8, 1.1, 'ugyfelpult'], [-0.7, 0.7, 2, 1, 0.5, 'varo-pad']]),
    bolt('mely-fiok', 'Mély bankfiók', [-7, 7, -7, 4], [[0, 0, 7, 0.8, 1.1, 'ugyfelpult'], [0.7, 0.7, 1, 1, 2, 'bankautomata']]),
    bolt('szeles-fiok', 'Széles bankfiók', [-10, 10, -4, 4], [[0.1, 0.15, 10, 0.8, 1.1, 'ugyfelpult'], [-0.85, 0.8, 1, 1, 2, 'bankautomata']]),
    bolt('trezoros-fiok', 'Fiók trezorfolyosóval', [-7, 7, -7, 3], [[0, -0.4, 10, 0.25, 1.3, 'racs'], [0, 0.4, 6, 0.8, 1.1, 'ugyfelpult']]),
  ],
  elrendezesek: [
    { riaszto: [0.95, 1.9, 0.3], zar: [-0.2, 1, 'ajto'], kamerak: [-0.9, 2.4, -1], szef: [0.4, 1, -1], felvetelek: [-0.3, 1, -0.4], menekules: [0.6, 0.3, 'utca'] },
    { riaszto: [-0.95, 1.9, 0.3], zar: [0.3, 1, 'ajto'], kamerak: [0.9, 2.4, -1], szef: [-0.4, 1, -1], felvetelek: [0.35, 1, -0.3], menekules: [-0.6, 0.3, 'utca'] },
    { riaszto: [0, 2.2, -1], zar: [0.6, 1, 'ajto'], kamerak: [-0.9, 2.4, 0.5], szef: [0.75, 1, -0.85], felvetelek: [-0.5, 1, -0.3], menekules: [-0.1, 0.3, 'utca'] },
  ],
};

// Teremhez tartozó tartalék helyek (ugyanabban a [u, y, v] formában).
const BELSO_TARTALEK = [[0, 1, 0], [-0.5, 1, 0.5], [0.5, 1, 0.5], [-0.5, 1, -0.5], [0.5, 1, -0.5], [0, 1, 0.8], [-0.8, 0.3, 'utca'], [0.8, 0.3, 'utca'], [0, 0.3, 'utca']];

export const SABLONOK = {
  auto: AUTO.map(s => ({ ...s, fajta: 'utca' })),
  kisbolt: KISBOLT.sablonok.map(s => ({ ...s, fajta: 'belso', elrendezesek: KISBOLT.elrendezesek, tartalek: BELSO_TARTALEK })),
  ekszerbolt: EKSZERBOLT.sablonok.map(s => ({ ...s, fajta: 'belso', elrendezesek: EKSZERBOLT.elrendezesek, tartalek: BELSO_TARTALEK })),
  bank: BANK.sablonok.map(s => ({ ...s, fajta: 'belso', elrendezesek: BANK.elrendezesek, tartalek: BELSO_TARTALEK })),
};

// Pontfajtánként a megjelenítendő tárgy (a three.js-héj ebből rak le kis jelzőtárgyat a pont alá).
export const PONT_TARGY = {
  riaszto: 'riaszto-doboz', zar: 'ajto', bekotes: 'motorhazteto', gps: 'csomagtarto', 'hatso-ajto': 'hatso-ajto',
  kamera: 'kamera', kamerak: 'kamera', kassza: 'kassza-pult', vitrin: 'vitrin', szef: 'szef', felvetelek: 'szamitogep',
  elhajtas: 'kijarat', menekules: 'kijarat',
};

export const VALTOZATOK = 24; // 4 sablon × 3 pontelrendezés × 2 tükrözés
