// „Itt találkozol vele” tipp a Fejlődésemben (spec Módosítás 1, D48; interfeszek.md E11). Tiszta: nincs DOM, idő, véletlen; a bemenet nem módosul.
import { HELYSZINEK } from './data/helyszinek.js';
import { TICKETEK } from './data/tickets.js';
import { szint } from './state.js';
import { csillag } from './motivacio.js';
import { eszkozAllapot } from './nehezseg.js';

/** Képesség ← típus (Játékszámok „Fejlődésem csillag”), a Fejlődésem sorrendjében. */
export const KEPESSEG_TIPUS = Object.freeze([
  Object.freeze({ kepesseg: 'osszeadas-kivonas', tipus: 'szampar' }),
  Object.freeze({ kepesseg: 'mintak', tipus: 'kulcsminta' }),
  Object.freeze({ kepesseg: 'ora', tipus: 'fajlkereso' }),
  Object.freeze({ kepesseg: 'iranyok', tipus: 'robot' }),
  Object.freeze({ kepesseg: 'terlatas', tipus: 'aramkor' }),
  Object.freeze({ kepesseg: 'figyelem', tipus: 'allkep' }),
  Object.freeze({ kepesseg: 'ok-es-okozat', tipus: 'zoldhullam' }),
  Object.freeze({ kepesseg: 'logika', tipus: 'kodfejto' }),
]);

const FOKOK = Object.keys(HELYSZINEK).map(Number).sort((a, b) => a - b);
/** A típus feladványként: a zöld hullám csak a lámpás menekülésben. */
const feladvanya = (p, tipus) => p.minijatek === tipus && (tipus !== 'zoldhullam' || p.menekules === 'lampas');

/** Egy típus tipp-sora a haladásból: a legalacsonyabb fokú helyszín, ahol feladványként előfordul. */
function tippSor(tipus, sz, eszkozok, keszek) {
  const fok = FOKOK.find(f => HELYSZINEK[f].pontok.some(p => feladvanya(p, tipus)));
  if (fok === undefined) return null;
  if (fok > sz) return { tipus, valtozat: 'szinten', fok, eszkoz: null, kuldetes: null };
  const pontok = HELYSZINEK[fok].pontok;
  const ig = pontok.findIndex(p => feladvanya(p, tipus));
  const hiany = pontok.slice(0, ig + 1).find(p => p.eszkozFajta === 'kotelezo' && !eszkozAllapot(p, eszkozok).alap);
  if (hiany) return { tipus, valtozat: 'kell', fok, eszkoz: hiany.alap, kuldetes: null };
  const helyi = TICKETEK.filter(t => t.fok === fok);
  const kuldetes = (helyi.find(t => !keszek.includes(t.id)) ?? helyi[0]).id;
  return { tipus, valtozat: 'itt', fok, eszkoz: null, kuldetes };
}

/**
 * A még nem próbált (0 csillagos) képességek tippjei: { ures, sorok: [{ tipus, valtozat: 'itt'|'szinten'|'kell', fok, eszkoz, kuldetes }] }.
 * `ures`: mind a 8 képesség 0 csillag (a Fejlődésem biztató fejléccel és 8 tipp-sorral áll).
 */
export function tippek(haladas, stat) {
  const h = haladas ?? {};
  const sz = szint(Number.isFinite(h.hirnev) ? h.hirnev : 0);
  const eszkozok = Array.isArray(h.eszkozok) ? h.eszkozok : [];
  const keszek = Array.isArray(h.keszek) ? h.keszek : [];
  const s = stat !== null && typeof stat === 'object' && !Array.isArray(stat) ? stat : {};
  const sorok = [];
  for (const { tipus } of KEPESSEG_TIPUS) {
    if (csillag(s, tipus).csillag !== 0) continue;
    const sor = tippSor(tipus, sz, eszkozok, keszek);
    if (sor) sorok.push(sor);
  }
  return { ures: sorok.length === KEPESSEG_TIPUS.length, sorok };
}

/** Koppintható-e a tipp-sor: csak az „itt” változat, ha ma még elfogadható küldetés és nincs futó küldetés. */
export const koppinthato = (sor, { elfogadhatoMa, munkaNyitva }) => sor?.valtozat === 'itt' && elfogadhatoMa === true && !munkaNyitva;
