// Szülői rész (terv 4.7): szorzásos kérdés, a típus-táblázat sora, a heti sorok és az export szövege. Tiszta: az idő és a
// véletlen paraméter, a bemenet nem módosul. Pénz, tételek, nyers mentés és időbélyeg nem kerül az exportba (D2).
import { FELADVANY_TIPUSOK, JELVENY_IDK } from './data/jelvenyek.js';
import { napEltol } from './lib/nap.js';
import { felbe } from './adat.js';
import { szint } from './state.js';
import { TIPUS_NEV } from './szoveg-tervezet.js';

const A0 = 12, A_DB = 8, B0 = 3, B_DB = 7, PAROK = A_DB * B_DB; // a ∈ 12…19, b ∈ 3…9
const VONAL = '–', MINUSZ = '−';

/** Új kérdés egyetlen húzással: az előző pár kimarad (D18), így nincs újrapróbálás. */
export function kerdes(rng, elozo = null) {
  const kizart = elozo && Number.isInteger(elozo.a) && Number.isInteger(elozo.b) && elozo.a >= A0 && elozo.a < A0 + A_DB && elozo.b >= B0 && elozo.b < B0 + B_DB
    ? (elozo.a - A0) * B_DB + (elozo.b - B0) : -1;
  const db = kizart < 0 ? PAROK : PAROK - 1;
  let i = Math.min(db - 1, Math.floor(rng() * db));
  if (kizart >= 0 && i >= kizart) i++;
  return { a: A0 + Math.floor(i / B_DB), b: B0 + (i % B_DB) };
}

/** Kérdés-gyár (D18): az előző kérdést megjegyzi, így a megnyitások között sem jöhet egymás után ugyanaz a szorzás. */
export function kerdezo(rng) {
  let elozo = null;
  return () => (elozo = kerdes(rng, elozo));
}

/** Csak a pontos ASCII számjegysor (vezető nulla nélkül, 2–3 jegy), és az érték a × b. */
export const ellenoriz = (bevitel, k) => typeof bevitel === 'string' && /^[1-9][0-9]{1,2}$/.test(bevitel) && Number(bevitel) === k.a * k.b;

const tized = x => String(Math.round(x * 10) / 10).replace('.', ',');
const szazalek = (r, n) => `${tized((r * 100) / n)} %`;
const perc = mp => `${Math.floor(mp / 60)}:${String(mp % 60).padStart(2, '0')}`;

/** A szülői nézet sora egy típusra (a 4 fokozat összege), mind kiírandó szöveg; adat nélkül minden „–”. */
export function tipusSor(stat, modell, tipus) {
  const sorok = Object.hasOwn(stat ?? {}, tipus) && Array.isArray(stat[tipus]) ? stat[tipus] : null;
  const m = Object.hasOwn(modell ?? {}, tipus) ? modell[tipus] : null;
  if (!sorok && !m) return { indit: VONAL, tisztaArany: VONAL, felbe: VONAL, atlagIdo: VONAL, eltolas: VONAL, konnyites: VONAL, keziAuto: VONAL };
  const ossz = i => (sorok ?? []).reduce((s, r) => s + (Number(r?.[i]) || 0), 0);
  const [indit, tiszta, nehez, auto, , ido, konnyites] = [0, 1, 2, 3, 4, 5, 6].map(ossz);
  const kesz = tiszta + nehez, e = m?.e ?? 0;
  return {
    indit: String(indit),
    tisztaArany: kesz ? szazalek(tiszta, kesz) : VONAL,
    felbe: String((sorok ?? []).reduce((s, r) => s + felbe(r), 0)),
    atlagIdo: kesz ? perc(Math.floor(ido / kesz)) : VONAL,
    eltolas: e > 0 ? `+${e}` : e < 0 ? `${MINUSZ}${-e}` : '0',
    konnyites: String(konnyites),
    keziAuto: indit + auto ? `${indit} : ${auto} (${szazalek(indit, indit + auto)} kézi)` : VONAL,
  };
}

const napiSor = (adat, n) => (Object.hasOwn(adat.napi, n) ? adat.napi[n] : [0, 0, 0]);
/** Az utolsó 7 nap (ma − 6 … ma): küldetés (a Feladommal zárt nem) és játékidő percben, lefelé. */
export const hetiSorok = (adat, ma) => [6, 5, 4, 3, 2, 1, 0].map(i => {
  const nap = napEltol(ma, -i), [k, mp] = napiSor(adat, nap);
  return { nap, kuldetes: k, perc: Math.floor(mp / 60) };
});

/** Az export szövege (SZN-07, SZN-08): típusonként a mutatók, 30 nap, szint, jelvényszám. */
export function osszefoglalo(adat, haladas, ma) {
  const jelveny = JELVENY_IDK.filter(id => Object.hasOwn(haladas.jelvenyek ?? {}, id)).length;
  const ki = [`A Visszaszerzők – összefoglaló, ${ma}`, '', `Szint: ${szint(haladas.hirnev)}`, `Megszerzett jelvények: ${jelveny} / ${JELVENY_IDK.length}`, '', 'Feladványok'];
  for (const t of FELADVANY_TIPUSOK) {
    const s = tipusSor(adat.stat, adat.modell, t);
    ki.push(`${TIPUS_NEV[t]}: indítás ${s.indit}; tiszta arány ${s.tisztaArany}; félbehagyott ${s.felbe}; átlagos idő ${s.atlagIdo}; eltolás ${s.eltolas}; könnyítés ${s.konnyites}; kézi : automata ${s.keziAuto}`);
  }
  ki.push('', 'Az utolsó 30 nap (küldetés, játékidő percben)');
  for (let i = 29; i >= 0; i--) {
    const nap = napEltol(ma, -i), [k, mp] = napiSor(adat, nap);
    ki.push(`${nap}: ${k} küldetés, ${Math.floor(mp / 60)} perc`);
  }
  return `${ki.join('\n')}\n`;
}

export const fajlnev = ma => `visszaszerzok-osszefoglalo-${ma}.txt`;
