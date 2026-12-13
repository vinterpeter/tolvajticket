// A motivációs felület (E8): cél-sáv, ünneplés, Jelvényfal, Történet, Fejlődésem, szülői kérdés és szülői sarok, lezáró.
// Az „A · Képregény-panel” tokenjeivel (tokens.css); a szövegek az ideiglenes szoveg-tervezet.js-ből. Ezek a mondatok nincsenek
// felvéve, ezért itt semmi nem kerül a felolvasásba (az E7/E9 köti be). Minden érintési felület ≥ 44 × 44 CSS px.
import { el, ures } from './dom.js';
import { ikon } from './ikonok.js';
import { celSav, csillag } from '../motivacio.js';
import { JELVENYEK, JELVENY_IDK, FELADVANY_TIPUSOK } from '../data/jelvenyek.js';
import { kerdezo, ellenoriz, tipusSor, hetiSorok, osszefoglalo, fajlnev } from '../szulo.js';
import { KORLAT_DB, KORLAT_PERC } from '../data/szamok.js';
import { szuloModban, szuloIras } from '../felulet-logika.js';
import {
  FELIRAT as F, JELVENY_SZOVEG, JELENET_SZOVEG, KEPESSEG, TIPUS_NEV, HELYSZIN_NEV, HELYSZIN_LEIRAS,
  celSzoveg, szintCim, elerted, ujHelyszin, megszerezve, csillagCimke, szorzasKerdes,
} from '../szoveg-tervezet.js';

const META = Object.fromEntries(JELVENYEK.map(j => [j.id, j]));
const veletlen = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32; } catch { return Math.random(); } };
const alapKerdez = kerdezo(veletlen); // egyszer: az előző kérdés a megnyitások között is megmarad (D18)
export const TOVABB_TILTAS_MS = 600;  // az ünneplés „Tovább” gombja megjelenés után ennyi ideig tiltott (dupla érintés)

// ---------- közös elemek ----------

/** Egy jelvény érme: a fajta szerinti szín és ikon; a nem megszerzett halvány. */
export function erem(id, megvan = true, meret = 64) {
  const m = META[id] ?? { fajta: 'finale' };
  const fajta = m.fajta === 'feladvany' ? m.fok : m.fajta;
  const ik = m.fajta === 'feladvany' ? 'hirnev' : m.fajta === 'teljesitve' ? 'kesz' : m.fajta === 'eszrevetlen' ? 'szem' : 'korona';
  return el('span', { class: `mv-erem mv-erem-${fajta}${megvan ? '' : ' mv-erem-ki'}`, style: `--m:${meret}px`, 'aria-hidden': 'true' }, ikon(ik, Math.round(meret * 0.5)));
}

function csillagSor(n) {
  return el('span', { class: 'mv-csillagok', role: 'img', 'aria-label': csillagCimke(n) },
    [0, 1, 2, 3].map(i => el('span', { class: i < n ? 'be' : 'ki' }, i < n ? '★' : '☆')));
}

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

function unnepTartalom(elem) {
  if (elem.t === 'szint') {
    const n = elem.n;
    return [el('div', { class: 'tt-cim mv-nagy' }, F.unnep.szintlepes), el('div', { class: 'tt-szint mv-szintjel tt-cim' }, szintCim(n)),
      el('p', {}, elerted(n)), el('p', {}, F.unnep.ujKuldetesek),
      HELYSZIN_NEV[n] ? el('div', { class: 'mv-helyszin tt-kartya' }, el('b', {}, ujHelyszin(n)), el('span', {}, HELYSZIN_LEIRAS[n])) : null];
  }
  if (elem.t === 'jelenet') return jelenet(JELENET_SZOVEG[elem.id]);
  if (elem.t === 'jelvenyek') {
    const ids = elem.ids.filter(id => JELVENY_SZOVEG[id]);
    return [el('div', { class: 'tt-cim mv-nagy' }, ids.length > 1 ? F.unnep.jelvenyTobb : F.unnep.jelveny1), jelvenyLista(ids)];
  }
  if (elem.t === 'atallas') {
    const ids = (elem.jelvenyek ?? []).filter(id => JELVENY_SZOVEG[id]);
    const kulcs = elem.finale ? 'atallas-finale' : ids.length ? 'atallas-jelvennyel' : 'atallas-jelveny-nelkul';
    return [...jelenet(JELENET_SZOVEG[kulcs]), ids.length ? el('div', { class: 'mv-alcim' }, F.unnep.marMegvan) : null, ids.length ? jelvenyLista(ids) : null];
  }
  return [];
}
const jelenet = j => [el('div', { class: 'tt-cim mv-nagy' }, j?.cim ?? ''),
  el('div', { class: 'mv-bagoly' }, el('span', { class: 'mv-bagoly-arc tt-cim', 'aria-hidden': 'true' }, 'B'),
    el('div', { class: 'tt-buborek mv-mondatok' }, (j?.mondatok ?? []).map(m => el('p', {}, m))))];
const jelvenyLista = ids => el('div', { class: 'mv-jelvenylista' },
  ids.map(id => el('div', { class: 'mv-jelveny-kicsi' }, erem(id, true, 56), el('span', {}, JELVENY_SZOVEG[id].nev))));

/**
 * Az ünneplés rétege egy függő elemmel; a Promise a „Tovább”-ra teljesül. A gomb megjelenés után `TOVABB_TILTAS_MS`-ig és az első
 * érintés után tiltott: egy dupla érintés második fele nem nyugtázza a következő, még nem látott elemet.
 */
export function unnepReteg(elem) {
  return new Promise(kesz => {
    let kesz_ = false;
    const gomb = el('button', { class: 'tt-gomb tt-gomb-fo mv-tovabb', 'data-teszt': 'unnep-tovabb', disabled: true,
      onclick: () => { if (gomb.disabled || kesz_) return; kesz_ = true; gomb.disabled = true; r.remove(); kesz(); } }, F.tovabb);
    setTimeout(() => { if (!kesz_) gomb.disabled = false; }, TOVABB_TILTAS_MS);
    const r = reteg(el('div', { class: 'tt-kartya mv-unnep', role: 'dialog', 'aria-label': elem.t, 'data-unnep': elem.t }, unnepTartalom(elem), gomb), 'mv-unnep-reteg');
  });
}

// ---------- Jelvényfal, Történet, Fejlődésem ----------

export function jelvenyfal(gyoker, haladas) {
  const j = haladas.jelvenyek ?? {}, db = JELVENY_IDK.filter(id => Object.hasOwn(j, id)).length;
  gyoker.append(el('div', { class: 'mv-fej' }, el('h2', { class: 'tt-cim' }, F.jelvenyfal.cim), el('span', { class: 'tt-chip tt-chip-id' }, `${db} / ${JELVENY_IDK.length}`)),
    el('p', { class: 'mv-bevezeto' }, F.jelvenyfal.bevezeto),
    el('div', { class: 'mv-fal' }, JELVENY_IDK.map(id => {
      const van = Object.hasOwn(j, id), sz = JELVENY_SZOVEG[id];
      return el('div', { class: `mv-csempe ${van ? 'tt-kartya' : 'tt-kartya-zart'}`, 'data-jelveny': id, 'data-megvan': String(van) },
        erem(id, van), el('b', {}, sz.nev), el('span', { class: van ? 'mv-datum' : 'mv-feltetel' }, van ? megszerezve(j[id]) : sz.feltetel));
    })));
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

export function fejlodesem(gyoker, adat) {
  const sorok = FELADVANY_TIPUSOK.map(t => ({ t, ...csillag(adat.stat, t) }));
  const ures_ = sorok.every(s => s.csillag === 0);
  gyoker.append(el('div', { class: 'mv-fej' }, el('h2', { class: 'tt-cim' }, F.fejlodesem.cim)),
    el('p', { class: 'mv-bevezeto' }, ures_ ? F.fejlodesem.ures : F.fejlodesem.bevezeto),
    el('div', { class: 'mv-kepessegek' }, sorok.map(({ t, csillag: n, gyakorlod }) => {
      const k = KEPESSEG[t];
      const szoveg = n === 0 ? F.fejlodesem.nemProbaltad : gyakorlod ? k.gyakorlod : k.fokozat[n - 1];
      return el('div', { class: `mv-kepesseg ${n ? 'tt-kartya' : 'tt-kartya-zart'}`, 'data-kepesseg': t },
        el('b', { class: 'mv-kep-nev' }, k.nev), csillagSor(n), el('span', { class: 'mv-kep-szoveg' }, szoveg));
    })));
}

// ---------- lezáró ----------

/** „Mára ennyi!”: küldetés nem fogadható el; a Jelvényfal, Fejlődésem, Bolt, Ruhatár, Garázs elérhető. */
export function lezaro(gyoker, { onFul }) {
  const gomb = (k, nev, ik) => el('button', { class: 'tt-gomb tt-gomb-masod', 'data-lezaro-ful': k, onclick: () => onFul(k) }, ikon(ik, 22), nev);
  gyoker.append(el('div', { class: 'mv-lezaro-tarto' }, el('div', { class: 'tt-kartya mv-lezaro', 'data-teszt': 'lezaro' },
    el('div', { class: 'tt-cim mv-nagy' }, F.lezaro.cim),
    el('div', { class: 'mv-bagoly' }, el('span', { class: 'mv-bagoly-arc tt-cim', 'aria-hidden': 'true' }, 'B'),
      el('div', { class: 'tt-buborek mv-mondatok' }, el('p', {}, F.lezaro.mondat1), el('p', {}, F.lezaro.mondat2))),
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
