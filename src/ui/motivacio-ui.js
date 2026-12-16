// A motivációs felület (E8, E8b, E11): cél-sáv, ünneplés (rang, „Új csillag”), Jelvényfal, Történet, Fejlődésem („Itt találkozol vele”),
// szülői kérdés és szülői sarok, lezáró (Mai jelentés).
// Az „A · Képregény-panel” tokenjeivel (tokens.css); a szövegek az ideiglenes szoveg-tervezet.js-ből. Ezek a mondatok nincsenek
// felvéve, ezért itt semmi nem kerül a felolvasásba (az E7/E9 köti be). Minden érintési felület ≥ 44 × 44 CSS px.
import { el, ures } from './dom.js';
import { ikon } from './ikonok.js';
import { bagoly, helyszinKep, jelenetKep } from './rajzok.js';
import { celSav, csillag } from '../motivacio.js';
import { falModell, gyakorloHely } from '../jelvenyfal.js';
import { tippek, koppinthato } from '../tipp.js';
import { szint } from '../state.js';
import { JELVENYEK, JELVENY_IDK, FELADVANY_TIPUSOK } from '../data/jelvenyek.js';
import { kerdezo, ellenoriz, tipusSor, hetiSorok, osszefoglalo, fajlnev } from '../szulo.js';
import { KORLAT_DB, KORLAT_PERC } from '../data/szamok.js';
import { szuloModban, szuloIras } from '../felulet-logika.js';
import {
  FELIRAT as F, JELVENY_SZOVEG, JELENET_SZOVEG, KEPESSEG, TIPUS_NEV, HELYSZIN_NEV, HELYSZIN_LEIRAS,
  celSzoveg, szintCim, elerted, ujHelyszin, megszerezve, csillagCimke, szorzasKerdes,
  rangNev, UJ_CSILLAG_FEJLEC, tippSzoveg, jelentesMondatok, FELIRAT_E11,
} from '../szoveg-tervezet.js';

const META = Object.fromEntries(JELVENYEK.map(j => [j.id, j]));
const veletlen = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32; } catch { return Math.random(); } };
const alapKerdez = kerdezo(veletlen); // egyszer: az előző kérdés a megnyitások között is megmarad (D18)
export const TOVABB_TILTAS_MS = 600;  // az ünneplés „Tovább” gombja megjelenés után ennyi ideig tiltott (dupla érintés)
export const RESZLET_ZAR_MS = 300;    // a jelvény-részlet háttér-koppintása csak a megnyitás után ennyivel zár (a nyitó érintés ne zárja)

// ---------- közös elemek ----------

const TIPUS_IKON = { kulcsminta: 'zart', szampar: 'kabel', aramkor: 'riaszto', robot: 'gps', allkep: 'kamera', fajlkereso: 'ora', kodfejto: 'tarcsa', zoldhullam: 'lampa' };

/** Egy jelvény érme: a fokozat / fajta színe, rajta a feladványtípus ikonja (helyszínnél pipa / szem, Finálénál csillag); a nem megszerzett halvány. */
export function erem(id, megvan = true, meret = 64) {
  const m = META[id] ?? { fajta: 'finale' };
  const fajta = m.fajta === 'feladvany' ? m.fok : m.fajta;
  const ik = m.fajta === 'feladvany' ? TIPUS_IKON[m.tipus] ?? 'hirnev' : m.fajta === 'teljesitve' ? 'kesz' : m.fajta === 'eszrevetlen' ? 'szem' : 'hirnev';
  return el('span', { class: `mv-erem mv-erem-${fajta}${megvan ? '' : ' mv-erem-ki'}`, style: `--m:${meret}px`, 'aria-hidden': 'true' }, ikon(ik, Math.round(meret * 0.5)));
}

function csillagSor(n) {
  return el('span', { class: 'mv-csillagok', role: 'img', 'aria-label': csillagCimke(n) },
    [0, 1, 2, 3].map(i => el('span', { class: i < n ? 'be' : 'ki' }, i < n ? '★' : '☆')));
}

/** A gyerek kérte-e a mozgás csökkentését (`prefers-reduced-motion: reduce`): akkor az ünneplés mozdulatlan. */
const mozgasOk = () => { try { return !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return true; } };

/** Teljes képernyős réteg; a `zar` leveszi. */
function reteg(tartalom, osztaly = '') {
  const r = el('div', { class: `reteg mv-reteg ${osztaly}` }, tartalom);
  document.body.append(r);
  return r;
}

// ---------- cél-sáv ----------

/** Az irányítópult tetején: a kiírt cél és a sáv (`role="progressbar"`, `aria-valuenow` = sáv). */
export function celSavElem(haladas) {
  const c = celSav(haladas), { kiirt } = celSzoveg(c);
  return el('div', { class: 'mv-celsav', 'data-teszt': 'celsav' },
    el('span', { class: 'mv-cel-ikon' }, ikon(c.szabaly === 4 ? 'jelveny' : c.szabaly === 1 ? 'bolt' : 'hirnev', 24)),
    el('span', { class: 'mv-cel-szoveg' }, kiirt),
    el('div', { class: 'tt-sav mv-cel-sav', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(c.sav), 'aria-label': kiirt },
      el('i', { style: `width:${c.sav}%` })),
    el('span', { class: 'mv-cel-szam' }, `${c.sav} %`));
}

// ---------- ünneplés ----------

/** Képregénykocka: a kép, opcionálisan matrica vagy Bagoly főnök a sarkában. */
const kocka = (kep, ...rajta) => el('figure', { class: 'mv-kocka' }, kep, ...rajta);
const bagolyPortre = () => el('span', { class: 'mv-bagoly-portre' }, bagoly());

function unnepTartalom(elem, { stat } = {}) {
  if (elem.t === 'szint') {
    const n = elem.n, uj = HELYSZIN_NEV[n];
    return [el('div', { class: 'mv-alcim mv-u-elo' }, F.unnep.szintlepes), el('div', { class: 'tt-cim mv-u-cim mv-u-rang', 'data-teszt': 'unnep-rang' }, rangNev(n)),
      el('div', { class: 'tt-szint mv-szintjel tt-cim' }, szintCim(n)),
      el('div', { class: 'mv-u-sor' },
        uj ? kocka(helyszinKep(n), el('span', { class: 'mv-uj tt-cim' }, 'Új!')) : null,
        el('div', { class: 'tt-buborek mv-u-szoveg' }, el('p', {}, elerted(n)), uj ? el('p', { class: 'mv-u-hely' }, ujHelyszin(n)) : null,
          uj ? el('p', { class: 'mv-u-leiras' }, HELYSZIN_LEIRAS[n]) : null, el('p', {}, F.unnep.ujKuldetesek)))];
  }
  if (elem.t === 'jelenet') return jelenet(elem.id);
  if (elem.t === 'jelvenyek') {
    const ids = elem.ids.filter(id => JELVENY_SZOVEG[id]);
    return [el('div', { class: 'tt-cim mv-u-cim' }, ids.length > 1 ? F.unnep.jelvenyTobb : F.unnep.jelveny1), jelvenyLista(ids)];
  }
  if (elem.t === 'csillagok') {
    const ids = (elem.ids ?? []).filter(t => KEPESSEG[t]);
    return [el('div', { class: 'tt-cim mv-u-cim' }, UJ_CSILLAG_FEJLEC), el('div', { class: 'mv-ujcsillagok' }, ids.map((t, i) => {
      // a mostani állapot a statisztikából; a tiszta kimenet után legalább 1 csillag és „Már tudod” (törölt adatnál is van mondat)
      const n = Math.max(1, csillag(stat ?? {}, t).csillag), k = KEPESSEG[t];
      return el('div', { class: 'tt-kartya mv-ujcsillag', style: `--i:${i}`, 'data-csillag': t },
        el('b', { class: 'mv-kep-nev' }, k.nev), csillagSor(n), el('span', { class: 'mv-kep-szoveg' }, k.fokozat[n - 1]));
    }))];
  }
  if (elem.t === 'atallas') {
    const ids = (elem.jelvenyek ?? []).filter(id => JELVENY_SZOVEG[id]);
    const kulcs = elem.finale ? 'atallas-finale' : ids.length ? 'atallas-jelvennyel' : 'atallas-jelveny-nelkul';
    return [...jelenet(kulcs), ids.length ? el('div', { class: 'mv-alcim' }, F.unnep.marMegvan) : null, ids.length ? jelvenyLista(ids, true) : null];
  }
  return [];
}
/** Jelenet: cím, a jelenet képe Bagoly főnökkel, a buborékban a mondatok. */
function jelenet(id) {
  const j = JELENET_SZOVEG[id], kep = jelenetKep(id);
  return [el('div', { class: 'tt-cim mv-u-cim' }, j?.cim ?? ''),
    el('div', { class: 'mv-u-sor' }, kep ? kocka(kep, bagolyPortre()) : bagolyPortre(),
      el('div', { class: 'tt-buborek mv-u-szoveg mv-mondatok' }, (j?.mondatok ?? []).map(m => el('p', {}, m))))];
}
/** Az érmék egymás után pattannak be (`--i` a késleltetés sorszáma). */
const jelvenyLista = (ids, kicsi = false) => el('div', { class: `mv-jelvenylista${kicsi ? ' mv-jl-kicsi' : ''}` },
  ids.map((id, i) => el('div', { class: 'mv-jelveny-kicsi', style: `--i:${i}` }, el('span', { class: 'mv-erem-tarto' }, erem(id, true, kicsi ? 60 : 88)), el('span', {}, JELVENY_SZOVEG[id].nev))));

/**
 * Az ünneplés rétege egy függő elemmel (jelvényeknél a `csillagok`: az utána következő „Új csillag” elem ugyanazon a képernyőn); a Promise a „Tovább”-ra teljesül. A gomb megjelenés után `TOVABB_TILTAS_MS`-ig és az első
 * érintés után tiltott: egy dupla érintés második fele nem nyugtázza a következő, még nem látott elemet.
 */
export function unnepReteg(elem, { stat = {}, csillagok = null } = {}) {
  return new Promise(kesz => {
    let kesz_ = false;
    const gomb = el('button', { class: 'tt-gomb tt-gomb-fo mv-tovabb', 'data-teszt': 'unnep-tovabb', disabled: true,
      onclick: () => { if (gomb.disabled || kesz_) return; kesz_ = true; gomb.disabled = true; r.remove(); kesz(); } }, F.tovabb);
    setTimeout(() => { if (!kesz_) gomb.disabled = false; }, TOVABB_TILTAS_MS);
    const r = reteg(el('div', { class: `mv-unnep mv-unnep-${elem.t}`, role: 'dialog', 'aria-label': elem.t, 'data-unnep': elem.t, 'data-osszevont': csillagok ? '1' : null }, unnepTartalom(elem, { stat }), csillagok ? unnepTartalom(csillagok, { stat }) : null, gomb),
      `mv-unnep-reteg${mozgasOk() ? ' mv-mozgas' : ''}`);
  });
}

// ---------- Jelvényfal, Történet, Fejlődésem ----------

const rovidDatum = d => megszerezve(d).replace(/^[^:]*:\s*/, ''); // „2026. 12. 12.” / „korábban”
const resz = id => JELVENY_SZOVEG[id].nev.split(' – ').pop(); // a polcon a név fokozat-része („bronz”, „teljesítve”)

function szamlaloElem(sz) {
  const [n, k] = sz.split('/').map(Number);
  return el('span', { class: 'mv-szamlalo', 'data-teszt': 'szamlalo' }, el('span', { class: 'mv-mini-sav' }, el('i', { style: `width:${Math.round((100 * n) / k)}%` })), el('b', {}, sz));
}

/** Részlet-réteg egy csempéhez: név, feltétel, számláló, és hol gyakorolható (megszerzettnél a dátum). Koppintásra zár. */
function reszlet(c, sz) {
  const t = JELVENY_SZOVEG[c.id], hely = gyakorloHely(c.id, sz);
  const zar = () => r.remove(), nyitva = performance.now();
  const r = reteg(el('div', { class: 'tt-kartya mv-reszlet', role: 'dialog', 'aria-label': t.nev, 'data-teszt': 'jelveny-reszlet', 'data-jelveny': c.id },
    erem(c.id, c.megvan, 96), el('h2', { class: 'tt-cim' }, t.nev), el('p', { class: 'mv-r-feltetel' }, t.feltetel),
    c.szamlalo ? szamlaloElem(c.szamlalo) : null,
    c.megvan ? el('p', { class: 'mv-r-datum' }, ikon('kesz', 22), megszerezve(c.datum))
      : hely.length ? el('div', { class: 'mv-r-hely' }, el('b', {}, 'Itt gyakorolhatod:'),
        el('div', { class: 'mv-r-helyek' }, hely.map(h => el('span', { class: 'mv-r-helyszin', 'data-helyszin': h.fok }, helyszinKep(h.fok), HELYSZIN_NEV[h.fok])))) : null,
    el('button', { class: 'tt-gomb tt-gomb-fo', 'data-teszt': 'reszlet-bezar', onclick: zar }, F.szuloKerdes.rendben)), 'mv-reszlet-reteg');
  r.addEventListener('click', e => { if (e.target === r && performance.now() - nyitva >= RESZLET_ZAR_MS) zar(); });
}

/** A helyszín-polc csempéi helyszínenként (a modell csempéiből, a sorrendjükben): [[fok, [csempe…]]…]. */
function helyCsoportok(csempek) {
  const m = new Map();
  for (const c of csempek) { const n = META[c.id]?.helyszin; if (n) { if (!m.has(n)) m.set(n, []); m.get(n).push(c); } }
  return [...m.entries()].sort((a, b) => a[0] - b[0]);
}

/** Jelvényfal: „Legközelebb” sor, polcok (típusonként bronz–ezüst–arany, helyszínek, Finálé); a csempére koppintva részlet. */
export function jelvenyfal(gyoker, haladas) {
  const m = falModell(haladas), sz = szint(haladas.hirnev ?? 0), cs = Object.fromEntries(m.polcok.flatMap(p => p.csempek).map(c => [c.id, c]));
  const db = Object.values(cs).filter(c => c.megvan).length;
  const csempe = (c, nev, nagy = false) => el('button', { class: `mv-csempe${c.megvan ? ' mv-megvan' : ''}${nagy ? ' mv-csempe-nagy' : ''}`, 'data-jelveny': c.id, 'data-megvan': String(c.megvan),
    onclick: () => reszlet(c, sz) }, erem(c.id, c.megvan, nagy ? 64 : 52), el('b', { class: 'mv-cs-nev' }, nev),
  c.megvan ? el('span', { class: 'mv-datum' }, ikon('kesz', 14), rovidDatum(c.datum))
    : [el('span', { class: 'mv-feltetel' }, JELVENY_SZOVEG[c.id].feltetel), c.szamlalo ? szamlaloElem(c.szamlalo) : null]);
  const polc = p => {
    const tipus = META[p.csempek[0].id]?.tipus;
    const fej = el('div', { class: 'tt-oszlopcim mv-polc-cim' }, ikon(tipus ? TIPUS_IKON[tipus] : p.id === 'finale' ? 'hirnev' : 'kesz', 22), el('span', { class: 'tt-cim' }, p.cim));
    const torzs = p.id === 'helyszinek'
      ? el('div', { class: 'mv-hely-oszlopok' }, helyCsoportok(p.csempek).map(([n, cs_]) => el('div', { class: 'mv-hely-oszlop' }, el('span', { class: 'mv-hely-nev' }, HELYSZIN_NEV[n]),
        cs_.map(c => csempe(c, resz(c.id))))))
      : el('div', { class: 'mv-polc-csempek' }, p.csempek.map(c => csempe(c, p.id === 'finale' ? JELVENY_SZOVEG[c.id].nev : resz(c.id))));
    return el('section', { class: `mv-polc mv-polc-${p.id === 'helyszinek' || p.id === 'finale' ? p.id : 'tipus'}`, 'data-polc': p.id }, fej, torzs, el('div', { class: 'mv-polc-deszka' }));
  };
  gyoker.append(el('div', { class: 'mv-fej' }, el('h2', { class: 'tt-cim' }, F.jelvenyfal.cim), el('span', { class: 'tt-chip tt-chip-id' }, `${db} / ${JELVENY_IDK.length}`)),
    el('p', { class: 'mv-bevezeto' }, F.jelvenyfal.bevezeto),
    m.legkozelebb.length ? el('section', { class: 'mv-legkozelebb', 'data-teszt': 'legkozelebb' }, el('h3', { class: 'tt-cim' }, 'Legközelebb'),
      el('div', { class: 'mv-lk-sor' }, m.legkozelebb.map(id => csempe(cs[id], JELVENY_SZOVEG[id].nev, true)))) : null,
    el('div', { class: 'mv-fal' }, m.polcok.map(polc)));
}

export function tortenet(gyoker, haladas) {
  const latott = (haladas.latott ?? []).filter(id => JELENET_SZOVEG[id]);
  gyoker.append(el('div', { class: 'mv-fej' }, el('h2', { class: 'tt-cim' }, F.tortenet.cim)));
  if (!latott.length) { gyoker.append(el('div', { class: 'tt-kartya-zart ures-kartya' }, F.tortenet.ures)); return; }
  gyoker.append(el('div', { class: 'mv-tortenet' }, latott.map((id, i) => {
    const j = JELENET_SZOVEG[id];
    const mondatok = el('div', { class: 'mv-mondatok-lista', hidden: i !== latott.length - 1 }, j.mondatok.map(m => el('p', {}, m)));
    const gomb = el('button', { class: 'mv-jelenet-gomb', 'aria-expanded': String(!mondatok.hidden), 'data-jelenet': id,
      onclick: () => { mondatok.hidden = !mondatok.hidden; gomb.setAttribute('aria-expanded', String(!mondatok.hidden)); } },
    el('span', { class: 'tt-chip tt-chip-id tt-cim' }, String(i + 1)), el('span', { class: 'tt-cim mv-jelenet-cim' }, j.cim));
    return el('div', { class: 'tt-kartya mv-jelenet' }, gomb, mondatok);
  })));
}

/**
 * Fejlődésem: képességenként csillag és mondat; a még nem próbált képesség sorában az „Itt találkozol vele” tipp (`tippek`). A tipp csak az
 * „itt” változatnál, elfogadható napon és futó küldetés nélkül koppintható (`koppinthato`): `onTipp(kuldetes)`; a többi sor csak szöveg.
 * Teljesen üres Fejlődésemnél a biztató fejléc és a 8 tipp-sor.
 */
export function fejlodesem(gyoker, adat, { haladas = {}, elfogadhatoMa = false, munkaNyitva = false, onTipp = () => {} } = {}) {
  const sorok = FELADVANY_TIPUSOK.map(t => ({ t, ...csillag(adat.stat, t) }));
  const tipp = tippek(haladas, adat.stat), tippOf = Object.fromEntries(tipp.sorok.map(x => [x.tipus, x]));
  gyoker.append(el('div', { class: 'mv-fej' }, el('h2', { class: 'tt-cim' }, F.fejlodesem.cim)),
    el('p', { class: 'mv-bevezeto', 'data-teszt': tipp.ures ? 'tipp-fejlec' : null }, tipp.ures ? F.fejlodesem.ures : F.fejlodesem.bevezeto),
    el('div', { class: 'mv-kepessegek' }, sorok.map(({ t, csillag: n, gyakorlod }) => {
      const k = KEPESSEG[t], sor = n === 0 ? tippOf[t] : null;
      const szoveg = sor ? tippSzoveg(sor) : n === 0 ? F.fejlodesem.nemProbaltad : gyakorlod ? k.gyakorlod : k.fokozat[n - 1];
      const tartalom = [el('b', { class: 'mv-kep-nev' }, k.nev), csillagSor(n), el('span', { class: `mv-kep-szoveg${sor ? ' mv-tipp' : ''}` }, szoveg)];
      if (sor && koppinthato(sor, { elfogadhatoMa, munkaNyitva })) {
        let egyszer = false; // dupla koppintás: egy navigáció
        return el('button', { class: 'mv-kepesseg tt-kartya-zart mv-tipp-gomb', 'data-kepesseg': t, 'data-tipp': sor.valtozat, 'data-kuldetes': sor.kuldetes,
          onclick: () => { if (egyszer) return; egyszer = true; onTipp(sor.kuldetes); } }, tartalom, el('span', { class: 'mv-tipp-nyil', 'aria-hidden': 'true' }, ikon('vissza', 22)));
      }
      return el('div', { class: `mv-kepesseg ${n ? 'tt-kartya' : 'tt-kartya-zart'}`, 'data-kepesseg': t, 'data-tipp': sor ? sor.valtozat : null }, tartalom);
    })));
}

// ---------- lezáró ----------

/** „Mára ennyi!”: küldetés nem fogadható el; a Jelvényfal, Fejlődésem, Bolt, Ruhatár, Garázs elérhető. `jelentes`: a Mai jelentés ({ n, m } vagy null). */
export function lezaro(gyoker, { onFul, jelentes = null }) {
  const mondatok = jelentes ? jelentesMondatok(jelentes) : [];
  const gomb = (k, nev, ik) => el('button', { class: 'tt-gomb tt-gomb-masod', 'data-lezaro-ful': k, onclick: () => onFul(k) }, ikon(ik, 22), nev);
  gyoker.append(el('div', { class: 'mv-lezaro-tarto' }, el('div', { class: 'tt-kartya mv-lezaro', 'data-teszt': 'lezaro' },
    el('div', { class: 'tt-cim mv-nagy' }, F.lezaro.cim),
    el('div', { class: 'mv-bagoly' }, el('span', { class: 'mv-bagoly-arc' }, bagoly()),
      el('div', { class: 'tt-buborek mv-mondatok' }, el('p', {}, F.lezaro.mondat1), el('p', {}, F.lezaro.mondat2))),
    mondatok.length ? el('section', { class: 'mv-jelentes', 'data-teszt': 'mai-jelentes' }, el('h3', { class: 'tt-cim' }, FELIRAT_E11.maiJelentes),
      mondatok.map(m => el('p', {}, m))) : null,
    el('div', { class: 'mv-lezaro-gombok' }, gomb('jelvenyfal', F.fulek.jelvenyfal, 'jelveny'), gomb('fejlodesem', F.fulek.fejlodesem, 'fejlodes'),
      gomb('bolt', 'Bolt', 'bolt'), gomb('ruhatar', 'Ruhatár', 'ruhatar'), gomb('garazs', 'Garázs', 'garazs')))));
}

// ---------- szülői kérdés ----------

/**
 * Szorzásos kérdés gombos számbillentyűzettel (nem szövegmező). Igaz: helyes válasz; hamis: Mégse. A kérdéseket a modul egyetlen
 * `kerdezo`-ja adja (D18: egymás után – két megnyitás között sem – jön ugyanaz); `rng` megadásával saját gyár.
 */
export function szuloKerdes({ rng = null, kerdez = rng ? kerdezo(rng) : alapKerdez } = {}) {
  return new Promise(kesz => {
    let k = kerdez(), bevitel = '';
    const kijelzo = el('div', { class: 'mv-kijelzo tt-cim', 'data-teszt': 'kijelzo', 'aria-live': 'polite' });
    const kerdesSor = el('div', { class: 'tt-cim mv-kerdes', 'data-teszt': 'szorzas' });
    const uzenet = el('div', { class: 'mv-uzenet', role: 'status' });
    const rendben = el('button', { class: 'tt-gomb tt-gomb-fo', 'data-teszt': 'rendben', onclick: bekuld }, F.szuloKerdes.rendben);
    const frissit = () => { kerdesSor.textContent = szorzasKerdes(k); kijelzo.textContent = bevitel || ' '; rendben.disabled = !bevitel; };
    const szam = d => el('button', { class: 'tt-gomb tt-gomb-masod mv-billentyu', 'data-szam': d, onclick: () => { if (bevitel.length < 3) { bevitel += d; uzenet.textContent = ''; frissit(); } } }, d);
    function bekuld() {
      if (rendben.disabled) return;
      rendben.disabled = true;
      if (ellenoriz(bevitel, k)) { r.remove(); kesz(true); return; }
      uzenet.textContent = F.szuloKerdes.rossz;
      k = kerdez(); bevitel = ''; frissit(); // a Rendben az új kérdésig (új bevitelig) tiltott
    }
    const r = reteg(el('div', { class: 'tt-kartya modal mv-szulokerdes', role: 'dialog', 'aria-label': F.szuloKerdes.cim },
      el('h2', { class: 'tt-cim' }, F.szuloKerdes.cim), el('p', { class: 'mv-bevezeto' }, F.szuloKerdes.bevezeto),
      kerdesSor, kijelzo, uzenet,
      el('div', { class: 'mv-billentyuzet' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(szam),
        el('button', { class: 'tt-gomb tt-gomb-masod mv-billentyu', 'data-teszt': 'torles', onclick: () => { bevitel = bevitel.slice(0, -1); frissit(); } }, F.szuloKerdes.torles),
        szam('0')),
      el('div', { class: 'gombsor' }, el('button', { class: 'tt-gomb tt-gomb-masod', onclick: () => { r.remove(); kesz(false); } }, F.szuloKerdes.megse), rendben)));
    frissit();
  });
}

/** Megerősítés felolvasás nélkül (új szöveg): igaz az „igen”-re. */
export function megerosit(cim, szoveg, igen, nem) {
  return new Promise(kesz => {
    const zar = v => { r.remove(); kesz(v); };
    const r = reteg(el('div', { class: 'tt-kartya felugro', role: 'dialog', 'aria-label': cim },
      el('div', { class: 'tt-cim nagy' }, cim), el('p', {}, szoveg),
      el('div', { class: 'mv-gombok' }, el('button', { class: 'tt-gomb tt-gomb-masod', onclick: () => zar(false) }, nem),
        el('button', { class: 'tt-gomb tt-gomb-fo', 'data-teszt': 'megerosit', onclick: () => zar(true) }, igen))));
  });
}

// ---------- szülői sarok ----------

/** Az összefoglaló mentése: megosztás (iPad), különben letöltés; a megszakítás csendes. */
async function ment(szoveg, nev) {
  const blob = new Blob([szoveg], { type: 'text/plain;charset=utf-8' });
  try {
    const f = new File([blob], nev, { type: 'text/plain' });
    if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return; }
  } catch (e) { if (e?.name === 'AbortError') return; }
  const a = el('a', { href: URL.createObjectURL(blob), download: nev });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

let sarokFrissit = null; // a nyitott szülői nézet újrarajzolása (a `storage` eseményhez)
/** A nyitott szülői nézet újrarajzolása a friss adatból (másik lap írt az adatkulcsba); zárt nézetnél nem csinál semmit. */
export const frissitSzuloSarok = () => sarokFrissit?.();

/**
 * A szülői nézet (a kérdés után). `jatek`: a jatek.js objektum; `ma()`: a mai nap; `onUjJatek`: az Új játék (megerősítéssel);
 * `onValtozas`: minden korlát- / feloldás- / törlés-kísérlet után (a hívó újraszámolja a lezárót); `onNemMent`: az írás nem sikerült (a hívó
 * kiírja). A feloldás gombja sikeres írás után a nézet újranyitásáig tiltott. A nézet szülői módban fut (D6, `szuloModban`).
 */
export function szuloSarok({ jatek, ma, onUjJatek, onValtozas = () => {}, onNemMent = () => {} }) {
  return szuloModban(jatek, () => new Promise(kesz => {
    const feloldva = { db: false, perc: false };
    const torzs = el('div', { class: 'mv-sarok-torzs' });
    const zar = () => { sarokFrissit = null; r.remove(); kesz(); };
    /** Egy szülői írás: siker → `siker()`; hamis → `onNemMent`; a lezáró mindkét esetben újraszámol (csak-memória módban is változhatott az adat), utána újrarajzolás. */
    const ir = (fn, siker = () => {}) => { if (szuloIras(fn, onNemMent)) siker(); onValtozas(); rajzol(); };

    function rajzol() {
      const adat = jatek.adat(), k = adat.korlat, nap = ma();
      const modGomb = (mod, nev, ertek) => el('button', { class: `tt-gomb ${k.mod === mod ? 'tt-gomb-fo' : 'tt-gomb-masod'}`, 'aria-pressed': String(k.mod === mod), 'data-korlat-mod': mod,
        onclick: () => { if (k.mod !== mod) ir(() => jatek.korlatBeallit({ mod, ertek })); } }, nev);
      const lepteto = (min, max, lepes) => {
        const allit = d => { const e = Math.max(min, Math.min(max, k.ertek + d)); if (e !== k.ertek) ir(() => jatek.korlatBeallit({ mod: k.mod, ertek: e })); };
        return el('div', { class: 'mv-lepteto' },
          el('button', { class: 'tt-gomb tt-gomb-masod', 'aria-label': 'Kevesebb', 'data-teszt': 'korlat-minusz', disabled: k.ertek <= min, onclick: () => allit(-lepes) }, '−'),
          el('span', { class: 'tt-cim mv-ertek', 'data-teszt': 'korlat-ertek' }, String(k.ertek)),
          el('button', { class: 'tt-gomb tt-gomb-masod', 'aria-label': 'Több', 'data-teszt': 'korlat-plusz', disabled: k.ertek >= max, onclick: () => allit(lepes) }, '+'));
      };
      const feloldGomb = (fajta, nev) => el('button', { class: 'tt-gomb tt-gomb-masod', 'data-teszt': `felold-${fajta}`, disabled: k.mod !== fajta || feloldva[fajta],
        onclick: e => { if (e.currentTarget.disabled) return; e.currentTarget.disabled = true; ir(() => jatek.felold({ [fajta]: 1 }), () => { feloldva[fajta] = true; }); } }, nev);
      const tabla = el('table', { class: 'mv-tabla' },
        el('thead', {}, el('tr', {}, F.szulo.oszlopok.map(o => el('th', {}, o)))),
        el('tbody', {}, FELADVANY_TIPUSOK.map(t => { const s = tipusSor(adat.stat, adat.modell, t); return el('tr', {}, el('th', {}, TIPUS_NEV[t]),
          [s.indit, s.tisztaArany, s.felbe, s.atlagIdo, s.eltolas, s.konnyites, s.keziAuto].map(v => el('td', {}, v))); })));
      const het = el('table', { class: 'mv-tabla mv-het' },
        el('thead', {}, el('tr', {}, F.szulo.hetOszlopok.map(o => el('th', {}, o)))),
        el('tbody', {}, hetiSorok(adat, nap).map(s => el('tr', {}, el('th', {}, s.nap), el('td', {}, String(s.kuldetes)), el('td', {}, String(s.perc))))));
      const mentGomb = el('button', { class: 'tt-gomb tt-gomb-masod', 'data-teszt': 'osszefoglalo',
        onclick: async e => { const g = e.currentTarget; if (g.disabled) return; g.disabled = true; try { await ment(osszefoglalo(jatek.adat(), jatek.allas(), ma()), fajlnev(ma())); } finally { g.disabled = false; } } }, F.szulo.mentes);
      ures(torzs).append(
        el('section', { class: 'mv-szakasz' }, el('h3', {}, F.szulo.korlat),
          el('div', { class: 'mv-sor' }, modGomb('ki', F.szulo.ki, 0), modGomb('db', F.szulo.db, 3), modGomb('perc', F.szulo.perc, 30),
            k.mod === 'db' ? lepteto(KORLAT_DB.min, KORLAT_DB.max, 1) : k.mod === 'perc' ? lepteto(KORLAT_PERC.min, KORLAT_PERC.max, KORLAT_PERC.lepes) : null),
          el('div', { class: 'mv-sor' }, feloldGomb('db', F.szulo.plusz1), feloldGomb('perc', F.szulo.plusz15))),
        el('section', { class: 'mv-szakasz' }, el('h3', {}, F.szulo.tablaCim), el('div', { class: 'mv-tabla-tarto' }, tabla)),
        el('section', { class: 'mv-szakasz' }, el('h3', {}, F.szulo.het), het),
        el('section', { class: 'mv-szakasz mv-sor' }, mentGomb,
          el('button', { class: 'tt-gomb tt-gomb-masod', 'data-teszt': 'adatok-torlese',
            onclick: async () => { if (await megerosit(F.torles.cim, F.torles.szoveg, F.torles.igen, F.torles.megse)) ir(() => jatek.torolAdatok()); } }, F.szulo.torles),
          el('button', { class: 'tt-gomb tt-gomb-masod', 'data-teszt': 'sarok-uj-jatek', onclick: () => { zar(); onUjJatek(); } }, F.szulo.ujJatek)));
    }
    const r = reteg(el('div', { class: 'tt-kartya modal mv-sarok', role: 'dialog', 'aria-label': F.szulo.cim, 'data-teszt': 'szulo-sarok' },
      el('div', { class: 'mv-fej' }, el('h2', { class: 'tt-cim' }, F.szulo.cim), el('button', { class: 'tt-gomb tt-gomb-fo', 'data-teszt': 'sarok-kesz', onclick: zar }, F.szulo.kesz)),
      torzs));
    sarokFrissit = rajzol;
    rajzol();
  }));
}
