// A 18 munka (fokonként 3). Vicces, erőszakmentes megbízók és szövegek (spec Megerősítendő 2., Nyitott kérdések).
// Az azonosítók végleges kulcsok (terv 5. pont).
const t = (id, fok, cim, megbizo, leiras, szin) => ({ id, fok, cim, megbizo, leiras, szin });

export const TICKETEK = [
  t('TT-101', 1, 'A nagymama-kombi', 'Kockás Béla', 'Egy rozsdás kombi áll a sarkon, senki nem vigyáz rá. Béla bácsi szerint a csomagtartóban egy aranyozott kerti törpe utazik.', '#f6c945'),
  t('TT-102', 1, 'Pöfögő a parkolóban', 'A Bajusz', 'A parkoló végében egy pöfögő kisautó vár. A Bajusz a kesztyűtartóban hagyott titkos bajuszviaszt keresi.', '#ff8a3d'),
  t('TT-103', 1, 'Csiga-taxi', 'Szundi Szilvia', 'Egy öreg taxi, ami lassabb a csigánál. Szilvia csak a hátsó ülésen felejtett párnáját kéri vissza.', '#7bd389'),

  t('TT-201', 2, 'Csipogó kocsi', 'Pityu, a postagalamb', 'Ennek az autónak már riasztója is van, ami csipog, mint egy kismadár. Pityu a műszerfalon lévő óriás pattogatott kukoricát akarja.', '#4fb3ff'),
  t('TT-202', 2, 'Tükrös-fényes szedán', 'Fodros Frida', 'Egy frissen mosott szedán, csillog-villog. Frida szerint a riasztót egy szúnyog is beindítja.', '#c77dff'),
  t('TT-203', 2, 'Hűtőtáskás terepjáró', 'Morgó Marcell', 'A terepjáróban egy hűtőtáska van, tele fagyival. Marcell olvadás előtt akarja megkapni.', '#ff5d8f'),

  t('TT-301', 3, 'A villám-sportkocsi', 'Báró Csillogó', 'Piros sportkocsi riasztóval és GPS-nyomkövetővel. A báró azt mondja, a motorháztető alatt egy szivárványos hűtődísz lakik.', '#ff3b30'),
  t('TT-302', 3, 'Kabrió a kikötőben', 'Vitorlás Vince', 'Fehér kabrió a balatoni kikötő mellett. Vince a kormányra akasztott szerencsehorgonyt keresi.', '#00c2d1'),
  t('TT-303', 3, 'Turbó csiga', 'Professzor Csavar', 'A professzor saját sportkocsiját kell elvinni egy próbakörre, mert elfelejtette a kódot. GPS-szel figyeli, hová megy.', '#ffd60a'),

  t('TT-401', 4, 'Cukorka-trafik', 'Nyalóka Nándi', 'A sarki trafikban egy kasszányi csokitallér vár. Nándi szerint a hátsó ajtó zárja nyikorog.', '#ff9f1c'),
  t('TT-402', 4, 'Matricabolt', 'Gyűjtő Gizi', 'A kisboltban egy dobozban a legritkább focimatricák vannak. Gizi a hiányzó aranymatricát szeretné.', '#2ec4b6'),
  t('TT-403', 4, 'Kerti törpe bolt', 'Törpe Tóbiás', 'Egy kisbolt, ahol kerti törpéket árulnak. Tóbiás a kasszában lévő kincstérképért jön.', '#8ac926'),

  t('TT-501', 5, 'A szivárvány-gyémánt', 'Madám Csillám', 'Az ékszerbolt vitrinjében egy szivárványszínű gyémánt ragyog. Madám Csillám szerint csak kölcsönbe vinnék el, egy fotózásra.', '#e0aaff'),
  t('TT-502', 5, 'Korona a kirakatban', 'Herceg Hapci', 'A herceg elhagyta a koronáját, és most az ékszerbolt kirakatában van. Vissza kell szerezni, mielőtt eladják.', '#ffbe0b'),
  t('TT-503', 5, 'Gyöngysor-rejtély', 'Kapitány Kagyló', 'Egy hosszú gyöngysor a vitrinben, amit a kapitány egy kincsesládából hiányol.', '#3a86ff'),

  t('TT-601', 6, 'A nagy aranytojás', 'Tojás Teofil', 'A bankfiók széfjében egy aranytojás pihen. Teofil szerint az övé volt, csak elgurult.', '#fb5607'),
  t('TT-602', 6, 'Csokipénz-hegy', 'Édes Edit', 'A bank széfje tele van csokipénzzel. Edit egy születésnapi tortához kér belőle egy zsákkal.', '#8338ec'),
  t('TT-603', 6, 'A titkos recept', 'Szakács Szaniszló', 'A bankfiók széfjében őrzik a világ legjobb palacsintareceptjét. Szaniszló lemásolná, aztán visszatenné.', '#06d6a0'),
];
