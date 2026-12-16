// Ideiglenes szövegforrás az E8 felületéhez (D45): a szovegjegyzek-tervezet.md szövegei szó szerint. Az E7 a jóváhagyott
// src/szovegjegyzek.js-re cseréli. Csak adat és kis formázók; ezek a mondatok nincsenek felvéve (nem mennek a hang.mond-ba).
import { ft } from './lib/magyar.js';
import { FELADVANY_TIPUSOK } from './data/jelvenyek.js';

// 2.3 helyszínek (fok → név, leírás) és a jelvény-feltételek „honnan” alakja
export const HELYSZIN_NEV = { 1: 'Rozsdás bandakocsi', 2: 'Riasztós bandakocsi', 3: 'Sportos bandakocsi', 4: 'Fedőbolt', 5: 'Csillogó rejtekhely', 6: 'Régi bankfiók' };
export const HELYSZIN_LEIRAS = {
  1: 'A Szarkák rozsdás kocsija a sarkon áll, tele elcsent holmival.',
  2: 'A banda autójában már riasztó is van, ami csipog, mint egy kismadár.',
  3: 'A banda gyors sportkocsija, riasztóval és GPS-szel.',
  4: 'Elöl kisbolt, hátul a banda titkos raktára.',
  5: 'A banda rejtekhelye, tele csillogó vitrinekkel és kamerákkal.',
  6: 'Egy bezárt bankfiók, ahol a banda a széfben őrzi a kincseit.',
};
const HONNAN = { 1: 'a rozsdás bandakocsiból', 2: 'a riasztós bandakocsiból', 3: 'a sportos bandakocsiból', 4: 'a Fedőboltból', 5: 'a csillogó rejtekhelyről', 6: 'a régi bankfiókból' };

// 2.4 eszközök (új nevek)
export const ESZKOZ_NEV = {
  zarfeltoro: 'Zárnyitó tűk', bekotokabel: 'Bekötő kábelek', drotvago: 'Vezetékcsipesz', jelzavaro: 'Jelzavaró', 'fenykepes-tabla': 'Fényképes tábla',
  hackerlaptop: 'Kémlaptop', sztetoszkop: 'Sztetoszkóp', forgalomiranyito: 'Forgalomirányító app', 'elektronikus-zarnyito': 'Elektronikus zárnyitó',
  kulcsmasolo: 'Kulcsmásoló szkenner', riasztohekker: 'Riasztókapcsoló app', 'muholdas-zavaro': 'Műholdas zavaró', videohurok: 'Videóhurok-doboz',
  'virusos-pendrive': 'Törlőpendrive', 'szeffuro-robot': 'Széfnyitó robot', 'zoldhullam-program': 'Zöldhullám-program',
};

// 5. jelvények: típus → [név, ige, tárgy]
const FELADVANY = {
  kulcsminta: ['Zármester', 'Oldj meg', 'zárat'], szampar: ['Kábelmester', 'Oldj meg', 'bekötést'], aramkor: ['Áramkör-zseni', 'Kapcsolj ki', 'riasztót'],
  robot: ['GPS-pilóta', 'Oldj meg', 'GPS-feladványt'], allkep: ['Sasszem', 'Oldj meg', 'kamerafeladványt'], fajlkereso: ['Időmester', 'Oldj meg', 'felvételkeresést'],
  kodfejto: ['Kódfejtő', 'Fejts meg', 'kódot'], zoldhullam: ['Zöldhullám-sofőr', 'Oldj meg', 'lámpás menekülést'],
};
export const JELVENY_SZOVEG = {};
for (const t of FELADVANY_TIPUSOK) {
  const [nev, ige, targy] = FELADVANY[t];
  JELVENY_SZOVEG[`${t}-bronz`] = { nev: `${nev} – bronz`, feltetel: `${ige} 5 ${targy} kézzel.` };
  JELVENY_SZOVEG[`${t}-ezust`] = { nev: `${nev} – ezüst`, feltetel: `${ige} 15 ${targy} kézzel.` };
  JELVENY_SZOVEG[`${t}-arany`] = { nev: `${nev} – arany`, feltetel: `${ige} egy nehéz ${targy} kézzel.` };
}
for (let n = 1; n <= 6; n++) {
  JELVENY_SZOVEG[`teljesitve-${n}`] = { nev: `${HELYSZIN_NEV[n]} – teljesítve`, feltetel: `Szerezz vissza egy kincset ${HONNAN[n]}.` };
  JELVENY_SZOVEG[`eszrevetlen-${n}`] = { nev: `${HELYSZIN_NEV[n]} – észrevétlen`, feltetel: `Szerezz vissza egy kincset ${HONNAN[n]} úgy, hogy nem szól a riasztó.` };
}
JELVENY_SZOVEG.finale = { nev: 'Finálé', feltetel: 'Nézd meg a finálét: szerezz vissza egy kincset a régi bankfiókból.' };

// 4. Történet + 7.2 jelenetcímek
const ATALLAS_CIM = 'Új nevünk: A Visszaszerzők';
const ATALLAS_ELEJE = ['Hírek a főhadiszállásról: új nevünk van, A Visszaszerzők!', 'Mostantól visszaszerezzük, amit a Szarka-banda elvitt, és visszaadjuk a gazdájának.'];
export const JELENET_SZOVEG = {
  'szint-1': { cim: '1. szint', mondatok: ['Szia, ügynök!', 'Bagoly főnök vagyok, ez itt A Visszaszerzők titkos főhadiszállása.', 'A Szarka-banda mindenféle kincset elcsent a környéken.', 'Szerezzük vissza őket, és adjuk vissza a gazdájuknak!'] },
  'szint-2': { cim: '2. szint', mondatok: ['Ügyes vagy, ügynök!', 'A banda riasztót szerelt a kocsijába, ami csipog, mint egy kismadár.', 'Kapcsold ki ügyesen, és hozd haza a kincset!'] },
  'szint-3': { cim: '3. szint', mondatok: ['Hű, egyre jobb vagy!', 'A Szarkák most egy sportkocsiba rejtik a kincseket, és GPS-szel figyelik.', 'Egy jelzavaróval elrejtheted a kocsit a GPS elől.'] },
  'szint-4': { cim: '4. szint', mondatok: ['Nyomra bukkantunk!', 'A banda kisboltot nyitott, de az csak álca: hátul rejtegetik a kincseket.', 'Ez a Fedőbolt, és kamera is figyeli.'] },
  'szint-5': { cim: '5. szint', mondatok: ['A szarkák imádják, ami csillog!', 'Megtaláltuk a csillogó rejtekhelyüket, tele vitrinekkel.', 'Sok itt a kamera, de te már profi ügynök vagy.'] },
  'szint-6': { cim: '6. szint', mondatok: ['Megvan a banda kincstára!', 'Egy régi, bezárt bankfiókba költöztek, és a széfbe zárják a legnagyobb kincseket.', 'Ez lesz a legnehezebb küldetés, de Bagoly főnök hisz benned!'] },
  finale: { cim: 'Finálé', mondatok: ['Hurrá, sikerült!', 'A banda kincstárából minden kincs hazakerült, a gazdák boldogan integetnek.', 'A Főszarka morcosan elhúzott a városból, de már új tervet sző.', 'Folytatás hamarosan!'] },
  'atallas-jelvennyel': { cim: ATALLAS_CIM, mondatok: [...ATALLAS_ELEJE, 'Nézd, ezeket a jelvényeket már megszerezted!'] },
  'atallas-jelveny-nelkul': { cim: ATALLAS_CIM, mondatok: [...ATALLAS_ELEJE, 'Gyűjts jelvényeket a küldetéseken!'] },
  'atallas-finale': { cim: ATALLAS_CIM, mondatok: [...ATALLAS_ELEJE, 'Nézd, ezeket a jelvényeket már megszerezted!', 'Te már a banda kincstárában is jártál, ezért jön a finálé!'] },
};

// 6.2 Fejlődésem
const kep = (nev, fokozat, gyakorlod) => ({ nev, fokozat: fokozat.map(s => `Már tudod: ${s}.`), gyakorlod: `Gyakorlod: ${gyakorlod}.` });
export const KEPESSEG = {
  szampar: kep('Összeadás-kivonás', ['összeadás 10-ig', 'összeadás 20-ig', 'kivonás 20-ig', 'összeadás 100-ig'], 'összeadás és kivonás'),
  kulcsminta: kep('Minták', ['egyszerű számsorok', 'ugró és ismétlődő számsorok', 'tükörkép, fordított sorrendben', 'tükörkép és szabály együtt'], 'minták és számsorok'),
  fajlkereso: kep('Óra', ['válogatás a kamera száma szerint', 'egész órák a számos órán', 'egész órák a mutatós órán', 'fél órák a mutatós órán'], 'óraleolvasás'),
  robot: kep('Irányok', ['rövid út irányokkal', 'út az akadályok között', 'kerülőút az akadályok között', 'ismétlés a programban'], 'irányok és útvonalak'),
  aramkor: kep('Térlátás', ['forgatás kis rácson', 'forgatás közepes rácson', 'forgatás nagy rácson', 'a legnehezebb áramkörök'], 'forgatás fejben'),
  allkep: kep('Figyelem', ['sok különbség megtalálása', 'apró különbségek megtalálása', 'elforgatott és tükrözött képek', 'egyetlen apró különbség is'], 'figyelmes nézés'),
  zoldhullam: kep('Ok és okozat', ['egy lépés előre gondolva', 'két lépés előre gondolva', 'három lépés előre gondolva', 'négy lépés előre gondolva'], 'ok és okozat a lámpáknál'),
  kodfejto: kep('Logika', ['kétjegyű kód a nyomokból', 'háromjegyű kód a nyomokból', 'háromjegyű kód nehéz nyomokkal', 'négyjegyű kód a nyomokból'], 'nyomok összerakása'),
};

// 7.2 feladványtípusok a szülői nézetben
export const TIPUS_NEV = {
  szampar: 'Számpár (bekötés)', kulcsminta: 'Kulcsminta (zár)', fajlkereso: 'Fájlkereső (felvételek)', robot: 'Robot (GPS)',
  aramkor: 'Áramkör (riasztó)', allkep: 'Állkép (kamera)', zoldhullam: 'Zöld hullám (menekülés)', kodfejto: 'Kódfejtő (kassza, széf)',
};

// 7.2, 6.3, 5., 6.2: az új képernyők felületi szövegei
export const FELIRAT = {
  tovabb: 'Tovább',
  unnep: { szintlepes: 'Szintlépés!', ujKuldetesek: 'Új küldetések nyíltak meg!', jelveny1: 'Új jelvényt szereztél!', jelvenyTobb: 'Új jelvényeket szereztél!', marMegvan: 'Ezeket már megszerezted!' },
  fulek: { kuldetesek: 'Küldetések', jelvenyfal: 'Jelvényfal', fejlodesem: 'Fejlődésem', tortenet: 'Történet' },
  jelvenyfal: { cim: 'Jelvényfal', bevezeto: 'Ez a jelvényfalad. Koppints egy jelvényre, és elmondom, hogyan szerezheted meg!', megvan: 'Ezt már megszerezted!', korabban: 'korábban' },
  tortenet: { cim: 'Történet', ures: 'Itt lesznek a jelenetek, amiket már láttál.' },
  fejlodesem: { cim: 'Fejlődésem', bevezeto: 'Nézd, mit tanultál eddig!', ures: 'Itt látod majd, mit tanultál. Oldj meg egy feladványt kézzel, és megjelenik az első csillag!', nemProbaltad: 'Ezt még nem próbáltad.' },
  lezaro: { cim: 'Mára ennyi!', mondat1: 'A banda pihen, holnap folytatjuk!', mondat2: 'Köszönjük a mai segítséget, ügynök!' },
  utolso: 'Ez a mai utolsó küldetés.',
  szuloKerdes: { cim: 'Szülői kérdés', bevezeto: 'Ezt a részt egy felnőtt nyitja ki.', rendben: 'Rendben', megse: 'Mégse', rossz: 'Nem jó, itt egy új kérdés.', torles: 'Törlés' },
  szulo: {
    cim: 'Szülői sarok', korlat: 'Napi korlát', ki: 'Ki', db: 'Küldetés naponta', perc: 'Perc naponta',
    plusz1: 'Ma még +1 küldetés', plusz15: 'Ma még +15 perc', kesz: 'Kész',
    tablaCim: 'Feladványok', oszlopok: ['Feladvány', 'Indítás', 'Tiszta arány', 'Félbehagyott', 'Átlagos idő', 'Eltolás', 'Könnyítés', 'Kézi / automata'],
    het: 'Az utolsó 7 nap', hetOszlopok: ['Nap', 'Küldetés', 'Játékidő (perc)'],
    mentes: 'Összefoglaló mentése', torles: 'Adatok törlése', ujJatek: 'Új játék',
  },
  torles: {
    cim: 'Adatok törlése', igen: 'Igen, törlöm', megse: 'Mégse',
    szoveg: 'Törlöd a statisztikát, a nehézség-igazítást és a Fejlődésem csillagait, az elmúlt napok összesítőjével együtt. A haladás, a jelvények, a korlát beállítása és a mai számláló megmarad.',
  },
  ujJatekMegmarad: 'A Fejlődésem és a szülői beállítás megmarad.',
};

/** „N. szint” és az „Elérted a(z) N. szintet.” (az 5-nél „az”). */
export const szintCim = n => `${n}. szint`;
export const elerted = n => `Elérted ${n === 5 ? 'az' : 'a'} ${n}. szintet.`;
export const ujHelyszin = n => `Új helyszín: ${HELYSZIN_NEV[n]}!`;
/** Jelvényfal dátuma: „Megszerezve: 2026. 12. 14.” vagy „Megszerezve: korábban”. */
export const megszerezve = d => `Megszerezve: ${typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(0, 4)}. ${d.slice(5, 7)}. ${d.slice(8, 10)}.` : FELIRAT.jelvenyfal.korabban}`;
export const csillagCimke = n => `${n} csillag a 4-ből`;
export const szorzasKerdes = ({ a, b }) => `Mennyi ${a} × ${b}?`;

/** A cél-sáv szövegei a celSav kulcsaiból (6. pont, 6.1); a pénz csak kiírva. */
export function celSzoveg({ kiirtKulcs, kimondottKulcs, param = {} }) {
  const egy = k => {
    const eszk = ESZKOZ_NEV[param.eszkoz] ?? '';
    switch (k) {
      case 'cel-1-kell': return `Még ${ft(param.hiany)}, és megveheted: ${eszk}!`;
      case 'cel-1-kell-szam-nelkul': return `Gyűjts még, és megveheted: ${eszk}!`;
      case 'cel-1-bolt': return `Megveheted a boltban: ${eszk}!`;
      case 'cel-2': return `Még ${param.n} küldetés, és jön: ${HELYSZIN_NEV[param.helyszin]}!`;
      case 'cel-3': return 'Teljesíts egy bankfiók-küldetést: jön a finálé!';
      case 'cel-4': return `Még ${param.hianyzo} jelvény a teljes falig!`;
      case 'cel-4-teljes': return 'Minden jelvényt megszereztél!';
      default: return '';
    }
  };
  return { kiirt: egy(kiirtKulcs), kimondott: egy(kimondottKulcs) };
}

// ---------- Módosítás 1 (E11; D48, D49) – ideiglenes szövegek, nincsenek felvéve ----------

/** Rang szintenként (Játékszámok „Rang”); a rang a szintből adódik, nem tárolt adat. */
export const RANG = Object.freeze(['Újonc', 'Nyomkereső', 'Ügynök', 'Titkos ügynök', 'Mesterügynök', 'Főügynök']);
/** A szint rangja; a tartományon kívüli (vagy nem szám) szint a vágott értékre esik. */
export const rangNev = szint => RANG[Math.min(RANG.length, Math.max(1, Math.trunc(Number(szint)) || 1)) - 1];

export const UJ_CSILLAG_FEJLEC = 'Új csillag!';
export const KIHIVAS = Object.freeze({ cim: 'Nagy kihívás', figyelmeztetes: 'Nehezebb lesz, és a hiba itt is gyanús.' });

/** A tipp-sor szövege (K1): „Itt találkozol vele: <helyszín>”, „… – a(z) N. szinten nyílik”, „… – kell hozzá: <eszköz>”. */
export function tippSzoveg(sor) {
  const hely = HELYSZIN_NEV[sor?.fok] ?? '';
  const eleje = `Itt találkozol vele: ${hely}`;
  if (sor?.valtozat === 'szinten') return `${eleje} – ${sor.fok === 5 ? 'az' : 'a'} ${sor.fok}. szinten nyílik`;
  if (sor?.valtozat === 'kell') return `${eleje} – kell hozzá: ${ESZKOZ_NEV[sor.eszkoz] ?? ''}`;
  return eleje;
}

/** A Mai jelentés mondatai: N = 1…10 „Ma N küldetést fejeztél be.”, N > 10 „Ma több mint 10 …”; M ≥ 1 „M új jelvényt szereztél.” */
export function jelentesMondatok({ n, m }) {
  const ki = [];
  if (Number.isSafeInteger(n) && n > 10) ki.push('Ma több mint 10 küldetést fejeztél be.');
  else if (Number.isSafeInteger(n) && n >= 1) ki.push(`Ma ${n} küldetést fejeztél be.`);
  if (Number.isSafeInteger(m) && m >= 1) ki.push(`${m} új jelvényt szereztél.`);
  return ki;
}

/** Az E11 felületi szövegei (Fejlődésem tipp-fejléc, Mai jelentés címe, kapcsoló állapota). */
export const FELIRAT_E11 = Object.freeze({
  tippFejlec: 'Még minden képesség előtted áll! Koppints egy helyszínre, és indulhat az első küldetés.',
  maiJelentes: 'Mai jelentés',
  kihivasBe: 'Be',
  kihivasKi: 'Ki',
});
