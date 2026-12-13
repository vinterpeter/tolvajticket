// E8: az elvárt szövegek KÉZZEL a szovegjegyzek-tervezet.md-ből (nem a kódból). Nem teszt.

// 5. Jelvények: [id-előtag a kódban, név (a falon), ige, tárgy a feltételben]
const FELADVANY_JELVENY = [
  ['kulcsminta', 'Zármester', 'Oldj meg', 'zárat'],
  ['szampar', 'Kábelmester', 'Oldj meg', 'bekötést'],
  ['aramkor', 'Áramkör-zseni', 'Kapcsolj ki', 'riasztót'],
  ['robot', 'GPS-pilóta', 'Oldj meg', 'GPS-feladványt'],
  ['allkep', 'Sasszem', 'Oldj meg', 'kamerafeladványt'],
  ['fajlkereso', 'Időmester', 'Oldj meg', 'felvételkeresést'],
  ['kodfejto', 'Kódfejtő', 'Fejts meg', 'kódot'],
  ['zoldhullam', 'Zöldhullám-sofőr', 'Oldj meg', 'lámpás menekülést'],
];
// 2.3 helyszínek (új nevek) és a „honnan” alak a jelvény-feltételekhez
export const HELYSZIN_NEV = { 1: 'Rozsdás bandakocsi', 2: 'Riasztós bandakocsi', 3: 'Sportos bandakocsi', 4: 'Fedőbolt', 5: 'Csillogó rejtekhely', 6: 'Régi bankfiók' };
const HONNAN = { 1: 'a rozsdás bandakocsiból', 2: 'a riasztós bandakocsiból', 3: 'a sportos bandakocsiból', 4: 'a Fedőboltból', 5: 'a csillogó rejtekhelyről', 6: 'a régi bankfiókból' };

/** Mind a 37 jelvény: id → { nev, feltetel } (a kód id-i: teljesitve-N / eszrevetlen-N). */
export const ELVART_JELVENY = {};
for (const [t, nev, ige, targy] of FELADVANY_JELVENY) {
  ELVART_JELVENY[`${t}-bronz`] = { nev: `${nev} – bronz`, feltetel: `${ige} 5 ${targy} kézzel.` };
  ELVART_JELVENY[`${t}-ezust`] = { nev: `${nev} – ezüst`, feltetel: `${ige} 15 ${targy} kézzel.` };
  ELVART_JELVENY[`${t}-arany`] = { nev: `${nev} – arany`, feltetel: `${ige} egy nehéz ${targy} kézzel.` };
}
for (let n = 1; n <= 6; n++) {
  ELVART_JELVENY[`teljesitve-${n}`] = { nev: `${HELYSZIN_NEV[n]} – teljesítve`, feltetel: `Szerezz vissza egy kincset ${HONNAN[n]}.` };
  ELVART_JELVENY[`eszrevetlen-${n}`] = { nev: `${HELYSZIN_NEV[n]} – észrevétlen`, feltetel: `Szerezz vissza egy kincset ${HONNAN[n]} úgy, hogy nem szól a riasztó.` };
}
ELVART_JELVENY.finale = { nev: 'Finálé', feltetel: 'Nézd meg a finálét: szerezz vissza egy kincset a régi bankfiókból.' };

// 4. Történet (mondatok szó szerint) + 7.2 jelenetcímek
const ATALLAS_ELEJE = ['Hírek a főhadiszállásról: új nevünk van, A Visszaszerzők!', 'Mostantól visszaszerezzük, amit a Szarka-banda elvitt, és visszaadjuk a gazdájának.'];
export const ELVART_JELENET = {
  'szint-1': { cim: '1. szint', mondatok: ['Szia, ügynök!', 'Bagoly főnök vagyok, ez itt A Visszaszerzők titkos főhadiszállása.', 'A Szarka-banda mindenféle kincset elcsent a környéken.', 'Szerezzük vissza őket, és adjuk vissza a gazdájuknak!'] },
  'szint-2': { cim: '2. szint', mondatok: ['Ügyes vagy, ügynök!', 'A banda riasztót szerelt a kocsijába, ami csipog, mint egy kismadár.', 'Kapcsold ki ügyesen, és hozd haza a kincset!'] },
  'szint-3': { cim: '3. szint', mondatok: ['Hű, egyre jobb vagy!', 'A Szarkák most egy sportkocsiba rejtik a kincseket, és GPS-szel figyelik.', 'Egy jelzavaróval elrejtheted a kocsit a GPS elől.'] },
  'szint-4': { cim: '4. szint', mondatok: ['Nyomra bukkantunk!', 'A banda kisboltot nyitott, de az csak álca: hátul rejtegetik a kincseket.', 'Ez a Fedőbolt, és kamera is figyeli.'] },
  'szint-5': { cim: '5. szint', mondatok: ['A szarkák imádják, ami csillog!', 'Megtaláltuk a csillogó rejtekhelyüket, tele vitrinekkel.', 'Sok itt a kamera, de te már profi ügynök vagy.'] },
  'szint-6': { cim: '6. szint', mondatok: ['Megvan a banda kincstára!', 'Egy régi, bezárt bankfiókba költöztek, és a széfbe zárják a legnagyobb kincseket.', 'Ez lesz a legnehezebb küldetés, de Bagoly főnök hisz benned!'] },
  finale: { cim: 'Finálé', mondatok: ['Hurrá, sikerült!', 'A banda kincstárából minden kincs hazakerült, a gazdák boldogan integetnek.', 'A Főszarka morcosan elhúzott a városból, de már új tervet sző.', 'Folytatás hamarosan!'] },
  'atallas-jelvennyel': { cim: 'Új nevünk: A Visszaszerzők', mondatok: [...ATALLAS_ELEJE, 'Nézd, ezeket a jelvényeket már megszerezted!'] },
  'atallas-jelveny-nelkul': { cim: 'Új nevünk: A Visszaszerzők', mondatok: [...ATALLAS_ELEJE, 'Gyűjts jelvényeket a küldetéseken!'] },
  'atallas-finale': { cim: 'Új nevünk: A Visszaszerzők', mondatok: [...ATALLAS_ELEJE, 'Nézd, ezeket a jelvényeket már megszerezted!', 'Te már a banda kincstárában is jártál, ezért jön a finálé!'] },
};

// 6.2 Fejlődésem: típus → { nev, fokozat[4], gyakorlod }
export const ELVART_KEPESSEG = {
  szampar: { nev: 'Összeadás-kivonás', fokozat: ['Már tudod: összeadás 10-ig.', 'Már tudod: összeadás 20-ig.', 'Már tudod: kivonás 20-ig.', 'Már tudod: összeadás 100-ig.'], gyakorlod: 'Gyakorlod: összeadás és kivonás.' },
  kulcsminta: { nev: 'Minták', fokozat: ['Már tudod: egyszerű számsorok.', 'Már tudod: ugró és ismétlődő számsorok.', 'Már tudod: tükörkép, fordított sorrendben.', 'Már tudod: tükörkép és szabály együtt.'], gyakorlod: 'Gyakorlod: minták és számsorok.' },
  fajlkereso: { nev: 'Óra', fokozat: ['Már tudod: válogatás a kamera száma szerint.', 'Már tudod: egész órák a számos órán.', 'Már tudod: egész órák a mutatós órán.', 'Már tudod: fél órák a mutatós órán.'], gyakorlod: 'Gyakorlod: óraleolvasás.' },
  robot: { nev: 'Irányok', fokozat: ['Már tudod: rövid út irányokkal.', 'Már tudod: út az akadályok között.', 'Már tudod: kerülőút az akadályok között.', 'Már tudod: ismétlés a programban.'], gyakorlod: 'Gyakorlod: irányok és útvonalak.' },
  aramkor: { nev: 'Térlátás', fokozat: ['Már tudod: forgatás kis rácson.', 'Már tudod: forgatás közepes rácson.', 'Már tudod: forgatás nagy rácson.', 'Már tudod: a legnehezebb áramkörök.'], gyakorlod: 'Gyakorlod: forgatás fejben.' },
  allkep: { nev: 'Figyelem', fokozat: ['Már tudod: sok különbség megtalálása.', 'Már tudod: apró különbségek megtalálása.', 'Már tudod: elforgatott és tükrözött képek.', 'Már tudod: egyetlen apró különbség is.'], gyakorlod: 'Gyakorlod: figyelmes nézés.' },
  zoldhullam: { nev: 'Ok és okozat', fokozat: ['Már tudod: egy lépés előre gondolva.', 'Már tudod: két lépés előre gondolva.', 'Már tudod: három lépés előre gondolva.', 'Már tudod: négy lépés előre gondolva.'], gyakorlod: 'Gyakorlod: ok és okozat a lámpáknál.' },
  kodfejto: { nev: 'Logika', fokozat: ['Már tudod: kétjegyű kód a nyomokból.', 'Már tudod: háromjegyű kód a nyomokból.', 'Már tudod: háromjegyű kód nehéz nyomokkal.', 'Már tudod: négyjegyű kód a nyomokból.'], gyakorlod: 'Gyakorlod: nyomok összerakása.' },
};

// 7.2 Feladványtípusok a szülői nézetben
export const ELVART_TIPUS_NEV = {
  szampar: 'Számpár (bekötés)', kulcsminta: 'Kulcsminta (zár)', fajlkereso: 'Fájlkereső (felvételek)', robot: 'Robot (GPS)',
  aramkor: 'Áramkör (riasztó)', allkep: 'Állkép (kamera)', zoldhullam: 'Zöld hullám (menekülés)', kodfejto: 'Kódfejtő (kassza, széf)',
};

// 2.4 eszköznevek (új nevek)
export const ESZKOZ_NEV = {
  zarfeltoro: 'Zárnyitó tűk', bekotokabel: 'Bekötő kábelek', drotvago: 'Vezetékcsipesz', jelzavaro: 'Jelzavaró', 'fenykepes-tabla': 'Fényképes tábla',
  hackerlaptop: 'Kémlaptop', sztetoszkop: 'Sztetoszkóp', forgalomiranyito: 'Forgalomirányító app', 'elektronikus-zarnyito': 'Elektronikus zárnyitó',
  kulcsmasolo: 'Kulcsmásoló szkenner', riasztohekker: 'Riasztókapcsoló app', 'muholdas-zavaro': 'Műholdas zavaró', videohurok: 'Videóhurok-doboz',
  'virusos-pendrive': 'Törlőpendrive', 'szeffuro-robot': 'Széfnyitó robot', 'zoldhullam-program': 'Zöldhullám-program',
};

// 7.2 / 6.3 / 6: a FELIRAT-ban (a kulcsneveket a szerződés nem rögzíti: a szöveg-levelek között kell lenniük)
export const ELVART_FELIRAT = [
  'Szintlépés!', 'Tovább', 'Új jelvényt szereztél!', 'Új jelvényeket szereztél!', 'Ezeket már megszerezted!',
  'Jelvényfal', 'Történet', 'Fejlődésem', 'Szülői sarok', 'Szülői kérdés', 'Rendben', 'Mégse',
  'Nem jó, itt egy új kérdés.', 'Ma még +1 küldetés', 'Ma még +15 perc', 'Összefoglaló mentése', 'Adatok törlése', 'Új játék', 'Igen, törlöm',
  'Mára ennyi!', 'A banda pihen, holnap folytatjuk!', 'Köszönjük a mai segítséget, ügynök!', 'Ez a mai utolsó küldetés.',
  'Ezt a részt egy felnőtt nyitja ki.',
  'Törlöd a statisztikát, a nehézség-igazítást és a Fejlődésem csillagait, az elmúlt napok összesítőjével együtt. A haladás, a jelvények, a korlát beállítása és a mai számláló megmarad.',
];
