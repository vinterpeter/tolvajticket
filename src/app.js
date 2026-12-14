// TolvajTicket – a héj: képernyők, a tároló bekötése, események → felirat + hang (terv-felulet.md).
import * as S from './state.js';
import { keszitTarolo, KULCS, ADAT_KULCS } from './tarolo.js';
import { betoltBeallitas, vanHaladas, BEALLITAS_KULCS } from './mentes.js';
import { TICKETEK } from './data/tickets.js';
import { HELYSZINEK } from './data/helyszinek.js';
import { ESZKOZOK, RUHAK, AUTOK, TETEL } from './data/shop.js';
import { SZINTKUSZOB, MAX_SZINT, JATEKIDO_UTEM_MS } from './data/szamok.js';
import { general } from './sites/gen.js';
import { keszitMakett, keszitTolvajElonezet } from './sites/render.js';
import { nyitMinijatek } from './minigames/keret.js';
import { hang } from './audio.js';
import { ft } from './lib/magyar.js';
import { el, ures } from './ui/dom.js';
import { ikon } from './ui/ikonok.js';
import { telepitTesztKampo, most, lathato, naplo } from './teszt-kampo.js';
import { keszitJatek } from './jatek.js';
import { SZ } from './szovegek.js';
import { nap } from './lib/nap.js';
import { FELIRAT, KIHIVAS, FELIRAT_E11, rangNev, szintCim } from './szoveg-tervezet.js';
import { maiJelentes } from './jelentes.js';
import { elfogadhato } from './idokorlat.js';
import { celSavElem, unnepReteg, jelvenyfal, tortenet, fejlodesem, lezaro, szuloKerdes, szuloSarok, frissitSzuloSarok } from './ui/motivacio-ui.js';
import { szuloModban, kellSzuloKerdes, lezaroUjra } from './felulet-logika.js';

const app = document.getElementById('app');
const veletlen = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch { return (Date.now() * 2654435761) >>> 0; } };
const tar = keszitTarolo(() => window.localStorage, { ujMag: veletlen(), most });
const betoltes = tar.betolt();
const jatek = keszitJatek({ tar, most, lathato }); // minden átmenet ezen át: haladás-írás, utána az adatkulcs (statisztika, korlát)
let beallitas = (() => { try { return betoltBeallitas(window.localStorage.getItem(BEALLITAS_KULCS)); } catch { return { zene: true, felolvasas: true }; } })();
hang.zene(beallitas.zene); hang.felolvasas(beallitas.felolvasas);
try { navigator.storage?.persist?.(); } catch { /* nem támogatott */ }

let kepernyo = 'kezdo', ful = 'munkak', boltFul = 'eszkoz', elinditva = false;
let kiemelt = null; // a Fejlődésem tippjéről koppintott küldetés: a Munkák lapon kiemelve (data-kiemelt="1")
let makett = null, elonezet = null, minijatekFut = null;
let lezaroAll = jatek.lezaroAllapot(), fuggoLezaro = false, unnepMegy = false; // lezáró képernyő; a küldetés vége után, az ünneplés után áll be
const allas = () => tar.allas();
/** A modell eltolásai típusonként (a Nagy kihívás láthatóságához, az elfogadáskori értékkel). */
const eltolasok = () => Object.fromEntries(Object.entries(jatek.adat().modell ?? {}).map(([t, m]) => [t, m?.e ?? 0]));

// ---------- segédek ----------
function mentBeallitas() { try { window.localStorage.setItem(BEALLITAS_KULCS, JSON.stringify(beallitas)); } catch { /* csak memória */ } }
let jelzesIdo = null;
function jelzes(szoveg, fajta = 'tt-buborek', mondja = true) {
  document.querySelector('.jelzes')?.remove();
  const j = el('div', { class: `jelzes ${fajta}`, role: 'status' }, szoveg);
  document.body.append(j);
  if (mondja) hang.mond(szoveg);
  clearTimeout(jelzesIdo); jelzesIdo = setTimeout(() => j.remove(), 3200);
}
/** Csak a „Kész” (tt-ok) buborékot veszi le: a figyelmeztetések (pl. nem ment) maradnak (review-kod-E12-1 S3). */
function jelzesEltavolit() { const j = document.querySelector('.jelzes.tt-ok'); if (j) { clearTimeout(jelzesIdo); j.remove(); } }
function razkod() { app.classList.remove('tt-razkodas'); void app.offsetWidth; app.classList.add('tt-razkodas'); }
const TICKET = Object.fromEntries(TICKETEK.map(t => [t.id, t]));
const csillagok = n => el('span', { class: 'csillagok', role: 'img', 'aria-label': `Nehézség: ${n} a 6-ból` }, '★'.repeat(n));

function felugro(cim, szoveg, gombSzoveg = 'Rendben') {
  return new Promise(kesz => {
    hang.mond(`${cim} ${szoveg}`);
    const r = el('div', { class: 'reteg' },
      el('div', { class: 'tt-kartya felugro', role: 'dialog', 'aria-label': cim },
        el('div', { class: 'tt-cim nagy' }, cim), el('p', {}, szoveg),
        el('button', { class: 'tt-gomb tt-gomb-fo', onclick: () => { r.remove(); kesz(); } }, gombSzoveg)));
    document.body.append(r);
  });
}
function kerdes(cim, szoveg, igen, nem = 'Mégse', kiirtExtra = null) {
  return new Promise(kesz => {
    hang.mond(szoveg);
    const zar = v => { r.remove(); kesz(v); };
    const r = el('div', { class: 'reteg' },
      el('div', { class: 'tt-kartya felugro', role: 'dialog', 'aria-label': cim },
        el('div', { class: 'tt-cim nagy' }, cim), el('p', {}, szoveg), kiirtExtra ? el('p', { style: 'font-size:17px;font-weight:400' }, kiirtExtra) : null,
        el('div', { class: 'modal gombsor', style: 'padding:0;width:auto;justify-content:center' },
          el('button', { class: 'tt-gomb tt-gomb-masod', onclick: () => zar(false) }, nem),
          el('button', { class: 'tt-gomb tt-gomb-fo', onclick: () => zar(true) }, igen))));
    document.body.append(r);
  });
}

/** Átmenet a jatek.js-en át (`vegrehajt` egy jatek-metódust hív); az eseményekre felirat, hang, makett-hatás. */
function muvelet(vegrehajt) {
  const r = vegrehajt();
  if (r.frissitve) {
    betoltes.forras = r.forras;
    minijatekFut?.abort();
    if (r.torolve) { jelzes(SZ.mentesTorolve); kepernyo = 'kezdo'; }
    else if (r.forras === 'jovobeli') { kepernyo = 'kezdo'; }
    else jelzes(SZ.masikAblak);
    rajzol();
    return r;
  }
  if (r.hiba === 'csakOlvas') { jelzes(SZ.jovobeli); return r; }
  if (r.hiba === 'korlat') { lezaroAll = true; kepernyo = 'iranyitopult'; ful = 'munkak'; rajzol(); return r; } // lezáró képernyő (UNN-08)
  if (tar.mentesiHiba() && !muvelet.jelezve) { muvelet.jelezve = true; jelzes(SZ.nemMent, 'tt-figy', false); }
  for (const e of r.esemenyek ?? []) esemeny(e);
  if (r.lezaro) fuggoLezaro = true;                                               // a függő ünneplés után jelenik meg
  if (r.utolso) jelzes(FELIRAT.utolso, 'tt-figy', false);                         // nincs felvétele: csak kiírva
  return r;
}
const sikerSor = [];
function esemeny(e) {
  if (e.tipus === 'pontKesz') {
    const p = HELYSZINEK[TICKET[allas().munka?.ticket]?.fok]?.pontok.find(x => x.id === e.pont);
    hang.jelez('pontKesz'); makett?.hatas(e.pont);
    jelzes(SZ.pontKesz(p?.nev ?? 'pont'), 'tt-ok');
  } else if (e.tipus === 'hiba') {
    razkod();
  } else if (e.tipus === 'riasztas') {
    hang.jelez('riasztas'); razkod(); makett?.riasztas(true);
    minijatekFut?.abort();
    jelzes(SZ.riasztas, 'tt-rossz');
  } else if (e.tipus === 'siker') {
    hang.jelez('siker');
    sikerSor.push([SZ.sikerCim, SZ.siker(e.jutalom, e.riasztasUtan)]);
  } else if (e.tipus === 'menekult') {
    sikerSor.push([SZ.menekultCim, SZ.menekult]);
  } else if (e.tipus === 'vasarlas') {
    hang.jelez('penz'); jelzes(SZ.vasarolt(TETEL[e.tetel].nev), 'tt-ok');
  }
}
async function sikerFelugrok() {
  while (sikerSor.length) { const [c, s] = sikerSor.shift(); await felugro(c, s); }
}
/** Az ünneplési sor lejátszása (a régi szintlépés-felugró helyett): amíg van lejátszható elem, réteg → Tovább → nyugtázás. */
async function unnepek() {
  if (unnepMegy) return;
  unnepMegy = true;
  try {
    for (let i = 0; i < 20; i++) {
      const elem = jatek.unnep({ feladvanyNyitva: !!minijatekFut });
      if (!elem) break;
      naplo('unnep', elem);
      if (elem.t === 'szint') hang.jelez('szintlepes');
      // a jelvények és az utánuk következő „Új csillag” elem egy képernyőn, egy „Tovább”-bal (spec: összevonva; CSIL-08)
      const kov = elem.t === 'jelvenyek' && allas().fugg?.[1]?.t === 'csillagok' ? allas().fugg[1] : null;
      await unnepReteg(elem, { stat: jatek.adat().stat, csillagok: kov });
      const r = muvelet(() => jatek.nyugtaz(elem));
      if (r.hiba && r.hiba !== 'elavult') break;                                   // pl. csak olvasható mentés: nem ismételjük
      if (kov && !r.hiba) { const r2 = muvelet(() => jatek.nyugtaz(kov)); if (r2.hiba && r2.hiba !== 'elavult') break; }
    }
  } finally { unnepMegy = false; }
}
/** A küldetés vége / indulás után: siker-felugrók, ünneplés, majd (ha kell) a lezáró képernyő. */
async function lezarasUtan() {
  await sikerFelugrok();
  await unnepek();
  if (fuggoLezaro) { fuggoLezaro = false; lezaroAll = true; }
  if (!allas().munka) { kepernyo = 'iranyitopult'; ful = 'munkak'; }
  rajzol();
}

// ---------- képernyők ----------
function rajzol() {
  if (kepernyo !== 'helyszin') { makett?.megszuntet(); makett = null; }
  elonezet?.megszuntet(); elonezet = null; // a Ruhatár minden rajzoláskor újat készít: a régi ne fusson tovább (review-kod-E12-1 S2)
  ures(app);
  app.classList.remove('riaszt');
  if (kepernyo === 'kezdo') return kezdoKepernyo();
  if (kepernyo === 'helyszin' && allas().munka) return helyszinKepernyo();
  kepernyo = 'iranyitopult';
  iranyitopult();
}

function kezdoKepernyo() {
  const panel = el('div', { class: 'tt-kartya kezdo-panel' }, el('h1', { class: 'tt-cim kezdo-logo' }, 'TolvajTicket'),
    el('p', { style: 'font-size:19px;margin:0' }, 'Titkos ügynökség vicces munkákkal.'));
  const gombok = el('div', { class: 'kezdo-gombok' });
  panel.append(gombok);
  if (!elinditva) {
    gombok.append(el('button', { class: 'tt-gomb tt-gomb-fo', onclick: () => { elinditva = true; hang.indit(); rajzol(); } }, 'Kezdés'));
  } else {
    const jovobeli = tar.csakOlvas();
    if (jovobeli) panel.append(el('div', { class: 'uzenet tt-figy' }, 'Ezt a mentést egy újabb játékverzió készítette. Frissítsd az oldalt.'));
    else if (betoltes.forras === 'javitott') panel.append(el('div', { class: 'uzenet tt-figy' }, 'A mentés egy része sérült volt, kijavítottam.'));
    else if (betoltes.forras === 'uj') panel.append(el('div', { class: 'uzenet tt-figy' }, 'A régi mentés sérült volt, új játék indul.'));
    const vanMentes = !jovobeli && ['ep', 'javitott', 'regi'].includes(betoltes.forras);
    if (vanMentes) gombok.append(el('button', { class: 'tt-gomb tt-gomb-fo', onclick: () => { kepernyo = allas().munka ? 'helyszin' : 'iranyitopult'; lezaroAll = jatek.lezaroAllapot(); rajzol(); unnepek(); } }, 'Folytatás'));
    gombok.append(el('button', { class: `tt-gomb ${vanMentes ? 'tt-gomb-masod' : 'tt-gomb-fo'}`, onclick: () => ujJatek() }, 'Új játék'));
    hang.mond(SZ.kezdo);
  }
  app.append(el('div', { class: 'kezdo tt-root' }, panel));
}

/**
 * Új játék: törlődő haladásnál vagy jövőbeli (csak olvasható) mentésnél előbb a szülői kérdés szülői módban (SZK-12, D6; a szülői
 * sarokból már megvolt), utána a meglévő megerősítés.
 */
async function ujJatek({ szuloKesz = false } = {}) {
  const van = vanHaladas(allas());
  if (kellSzuloKerdes({ csakOlvas: tar.csakOlvas(), haladas: van, szuloKesz }) && !(await szuloModban(jatek, () => szuloKerdes()))) return;
  if ((tar.csakOlvas() || van) && !(await kerdes('Új játék?', SZ.ujJatekKerdes, 'Igen, új játék', 'Mégse', FELIRAT.ujJatekMegmarad))) return;
  jatek.ujJatek(veletlen());
  betoltes.forras = 'ep';
  kepernyo = 'iranyitopult'; ful = 'munkak'; lezaroAll = jatek.lezaroAllapot();
  rajzol();
  hang.mond(SZ.ujJatek);
  unnepek();
}

function felsoSav() {
  const a = allas(), sz = S.szint(a.hirnev);
  const also = SZINTKUSZOB[sz - 1], felso = sz < MAX_SZINT ? SZINTKUSZOB[sz] : null;
  const arany = felso === null ? 1 : (a.hirnev - also) / (felso - also);
  return el('header', { class: 'felso tt-felso' },
    el('div', { class: 'logo' }, el('span', { class: 'tt-chip-id logo-ikon' }, ikon('munkak')), el('span', { class: 'tt-cim' }, 'TolvajTicket')),
    el('div', { class: 'tt-szint szint rang-jel' }, el('b', { class: 'rang-nev', 'data-teszt': 'rang' }, rangNev(sz)), el('span', { class: 'rang-szint', 'data-teszt': 'szint' }, szintCim(sz))),
    el('div', { class: 'hirnev' }, ikon('hirnev'), el('span', {}, 'Hírnév'),
      el('div', { class: 'tt-sav', role: 'img', 'aria-label': `Hírnév: ${a.hirnev}` }, el('i', { style: `width:${Math.round(Math.max(0, Math.min(1, arany)) * 100)}%` })),
      el('span', { 'data-teszt': 'hirnev' }, felso === null ? `${a.hirnev} · MAX` : `${a.hirnev}/${felso}`)),
    el('span', { class: 'tt-penz penz', 'data-teszt': 'penz' }, ikon('penz'), ft(a.penz)),
    el('button', { class: 'ikon-gomb', 'aria-label': 'Felolvasom a képernyőt', onclick: () => hang.mond(SZ.allapot(sz, a.penz, a.hirnev)) }, ikon('felolvasas')),
    el('button', { class: 'ikon-gomb', 'aria-label': 'Beállítások', onclick: beallitasok }, ikon('beallitas')));
}

function iranyitopult() {
  const fulek = [['munkak', 'Munkák', 'munkak'], ['jelvenyfal', FELIRAT.fulek.jelvenyfal, 'jelveny'], ['fejlodesem', FELIRAT.fulek.fejlodesem, 'fejlodes'],
    ['tortenet', FELIRAT.fulek.tortenet, 'tortenet'], ['bolt', 'Bolt', 'bolt'], ['ruhatar', 'Ruhatár', 'ruhatar'], ['garazs', 'Garázs', 'garazs']];
  const tartalom = el('main', { class: 'tartalom' });
  const sav = el('nav', { class: 'oldalsav', 'aria-label': 'Menü' }, fulek.map(([k, n, ik]) =>
    el('button', { class: 'tt-fül', 'aria-selected': String(ful === k), 'data-ful': k, onclick: () => { ful = k; rajzol(); } }, ikon(ik, 26), n)));
  app.append(el('div', { class: 'tt-root', style: 'display:flex;flex-direction:column;height:100%' }, felsoSav(), celSavElem(allas()), el('div', { class: 'torzs' }, sav, tartalom)));
  if (ful !== 'munkak') kiemelt = null;
  if (ful === 'munkak') {
    if (lezaroAll && !allas().munka) lezaro(tartalom, { onFul: k => { ful = k; rajzol(); }, jelentes: maiJelentes(jatek.adat(), allas(), most()) }); // a Mai jelentés a lezárás utáni állapotból
    else { munkak(tartalom); kiemel(); }
  }
  else if (ful === 'jelvenyfal') jelvenyfal(tartalom, allas());
  else if (ful === 'fejlodesem') {
    // a tipp csak elfogadható napon (nincs lezáró, a korlát enged) és futó küldetés nélkül koppintható (K2: munka !== null)
    fejlodesem(tartalom, jatek.adat(), { haladas: allas(), elfogadhatoMa: !lezaroAll && elfogadhato(jatek.adat(), most()), munkaNyitva: allas().munka !== null,
      onTipp: id => { ful = 'munkak'; kiemelt = id; rajzol(); } });
  }
  else if (ful === 'tortenet') tortenet(tartalom, allas());
  else if (ful === 'bolt') bolt(tartalom);
  else if (ful === 'ruhatar') ruhatar(tartalom);
  else garazs(tartalom);
}

/** A kiemelt küldetés csempéje: `data-kiemelt="1"`, görgetve látható; a következő rajzolásig marad. */
function kiemel() {
  const e = kiemelt && !allas().munka && app.querySelector(`.oszlopok [data-ticket="${kiemelt}"]`);
  if (!e) return;
  e.setAttribute('data-kiemelt', '1');
  e.scrollIntoView({ block: 'center', behavior: 'auto' });
  kiemelt = null; // csak a tippről érkező első rajzolás görget (review-kod-E11-1 S4)
}

function ticketKartya(t, opciok = {}) {
  const n = S.ticketNezet(allas(), t.id);
  if (n.lakat) {
    return el('button', { class: 'tt-kartya-zart ticket', 'data-ticket': t.id, onclick: () => ticketReszlet(t.id) },
      el('div', { class: 'sor' }, el('span', { class: 'tt-chip tt-zart' }, ikon('zart', 18), n.szintTol), el('span', { class: 'cim' }, HELYSZINEK[t.fok].nev)),
      el('div', { class: 'jutalom' }, el('span', {}, ft(n.jutalom.penz)), el('span', { class: 'halvany' }, `+${n.jutalom.hirnev} hírnév`)));
  }
  const chip = n.kell.length ? el('span', { class: 'tt-chip tt-rossz' }, `Kell: ${n.kell.map(k => TETEL[k.id].nev).join(', ')}`)
    : n.eszkozok.some(e => e.fajta === 'ajanlott' && !e.megvan) ? el('span', { class: 'tt-chip tt-figy' }, `Ajánlott: ${n.eszkozok.filter(e => e.fajta === 'ajanlott' && !e.megvan).map(e => e.nev).join(', ')}`) : null;
  return el('button', { class: 'tt-kartya ticket', 'data-ticket': t.id, onclick: () => ticketReszlet(t.id) },
    el('div', { class: 'sor' }, el('span', { class: 'szinjel', style: `background:${t.szin}` }), el('span', { class: 'tt-chip tt-chip-id tt-cim', style: 'font-size:16px' }, t.id),
      el('span', { class: 'halvany', style: 'font-size:15px' }, HELYSZINEK[t.fok].nev), csillagok(n.csillag)),
    el('div', { class: 'cim' }, t.cim),
    el('div', { class: 'jutalom' }, el('span', {}, ft(n.jutalom.penz)), el('span', { class: 'halvany' }, `+${n.jutalom.hirnev} hírnév`)),
    opciok.kesz ? el('div', { class: 'sor' }, el('span', { class: 'tt-chip tt-ok' }, ikon('kesz', 16), 'Kész'), el('span', { class: 'tt-gomb tt-gomb-masod', style: 'min-height:44px;font-size:16px' }, 'Újra (fél jutalom)')) : chip);
}

function munkak(gyoker) {
  const a = allas();
  const folyamat = a.munka ? TICKET[a.munka.ticket] : null;
  const uj = TICKETEK.filter(t => !a.keszek.includes(t.id) && t.id !== folyamat?.id);
  const kesz = TICKETEK.filter(t => a.keszek.includes(t.id) && t.id !== folyamat?.id);
  const oszlop = (cim, ik, db, ...tart) => el('section', { class: 'oszlop' },
    el('div', { class: 'oszlopfej tt-oszlopcim' }, ikon(ik), el('h2', { class: 'tt-cim' }, cim), el('span', { class: 'db tt-chip-id tt-cim' }, db)), ...tart);
  let fol;
  if (folyamat) {
    const ps = HELYSZINEK[folyamat.fok].pontok;
    fol = el('div', { class: 'tt-kartya ticket', 'data-ticket': folyamat.id },
      el('div', { class: 'sor' }, el('span', { class: 'tt-chip tt-chip-id tt-cim', style: 'font-size:16px' }, folyamat.id), el('span', { class: 'halvany' }, HELYSZINEK[folyamat.fok].nev), csillagok(folyamat.fok)),
      el('div', { class: 'cim' }, folyamat.cim),
      el('div', { class: 'haladas' }, el('div', { class: 'tt-sav' }, el('i', { style: `width:${Math.round(a.munka.kesz / ps.length * 100)}%` })), `${a.munka.kesz}/${ps.length} lépés`),
      el('button', { class: 'tt-gomb tt-gomb-fo tt-cim', style: 'font-size:22px', onclick: () => { kepernyo = 'helyszin'; rajzol(); } }, 'Folytatom'));
  } else {
    fol = el('div', { class: 'tt-kartya-zart ures-kartya' }, el('b', {}, 'Most nincs munkád.'), 'Válassz egyet az Új munkák közül!');
  }
  gyoker.append(el('div', { class: 'oszlopok' },
    oszlop('Új munkák', 'munkak', uj.filter(t => !S.ticketNezet(a, t.id).lakat).length, uj.map(t => ticketKartya(t))),
    oszlop('Folyamatban', 'hirnev', folyamat ? 1 : 0, fol),
    oszlop('Kész', 'kesz', kesz.length, kesz.length ? kesz.map(t => ticketKartya(t, { kesz: true })) : el('div', { class: 'tt-kartya-zart ures-kartya' }, 'Itt lesznek a kész munkáid.'))));
}

function ticketReszlet(id) {
  const t = TICKET[id], n = S.ticketNezet(allas(), id);
  const r = el('div', { class: 'reteg', onclick: e => { if (e.target === r) r.remove(); } });
  const eszk = n.eszkozok.length ? n.eszkozok.map(e => el('span', { class: `tt-chip ${e.megvan ? 'tt-ok' : e.fajta === 'kotelezo' ? 'tt-rossz' : 'tt-figy'}` },
    e.megvan ? ikon('kesz', 16) : ikon('zart', 16),
    e.megvan ? `${e.nev} – megvan` : e.fajta === 'kotelezo' ? `${e.nev} – hiányzik` : `Ajánlott: ${e.nev} (nélküle nagyon nehéz)`)) : [el('span', { class: 'tt-chip tt-ok' }, 'Nem kell eszköz')];
  // Nagy kihívás: csak elfogadható küldetésnél és ha van mit nehezíteni (kihivasLathato); alapból ki, a mondat nem szól (D45)
  let kihivas = false;
  const kihivasLatszik = n.elfogadhato && S.kihivasLathato(allas(), id, eltolasok());
  const kapcsGomb = el('button', { class: 'tt-gomb tt-gomb-masod kihivas-gomb', role: 'switch', 'aria-checked': 'false', 'data-teszt': 'kihivas',
    onclick: () => {
      kihivas = !kihivas;
      kapcsGomb.setAttribute('aria-checked', String(kihivas));
      kapcsGomb.className = `tt-gomb ${kihivas ? 'tt-gomb-fo' : 'tt-gomb-masod'} kihivas-gomb`;
      allapotJel.textContent = kihivas ? FELIRAT_E11.kihivasBe : FELIRAT_E11.kihivasKi;
    } }, el('span', { class: 'kihivas-nev' }, KIHIVAS.cim));
  const allapotJel = el('span', { class: 'tt-chip kihivas-allapot', 'data-teszt': 'kihivas-allapot' }, FELIRAT_E11.kihivasKi);
  kapcsGomb.append(allapotJel);
  const kihivasSor = kihivasLatszik ? el('div', { class: 'kihivas-sor', 'data-teszt': 'kihivas-sor' }, kapcsGomb, el('p', { class: 'kihivas-figy' }, KIHIVAS.figyelmeztetes)) : null;
  const okSzoveg = n.ok === 'lakat' ? `Ez a munka ${n.szintTol.replace('Szint ', '')} szinttől érhető el.` : n.ok === 'folyamatban' ? 'Egyszerre csak egy munkád lehet. Előbb fejezd be vagy add fel a mostanit.' : null;
  const elfogad = el('button', { class: 'tt-gomb tt-gomb-fo tt-cim', style: 'font-size:24px', disabled: !n.elfogadhato, 'data-teszt': 'elfogadom',
    onclick: () => {
      const v = muvelet(() => jatek.elfogad(id, { kihivas }));
      if (v.hiba === 'korlat') { r.remove(); return; }
      if (v.hiba || v.frissitve) return;
      kiemelt = null; r.remove(); kepernyo = 'helyszin'; rajzol();
    } }, n.ujra ? 'Újra elvállalom' : 'Elfogadom');
  r.append(el('div', { class: 'tt-kartya modal', role: 'dialog', 'aria-label': t.cim },
    el('div', { class: 'sorok' }, el('span', { class: 'tt-chip tt-chip-id tt-cim', style: 'font-size:18px' }, t.id), el('span', { class: 'tt-chip tt-zart' }, HELYSZINEK[t.fok].nev), csillagok(n.csillag)),
    el('h2', { class: 'tt-cim' }, t.cim),
    el('div', { class: 'megbizo' }, el('span', { class: 'arc', style: `background:${t.szin}` }, t.megbizo[0]), el('div', {}, el('div', { style: 'font-size:14px', class: 'halvany' }, 'Megbízó'), el('b', { style: 'font-size:19px' }, t.megbizo)),
      el('button', { class: 'ikon-gomb', style: 'margin-left:auto', 'aria-label': 'Felolvasom', onclick: () => hang.mond(SZ.ticket(t)) }, ikon('felolvasas'))),
    el('p', { class: 'leiras', style: 'margin:0' }, t.leiras),
    el('div', { class: 'sorok' }, el('span', { class: 'tt-chip tt-penz', style: 'font-size:18px' }, ikon('penz', 18), ft(n.jutalom.penz)), el('span', { class: 'tt-chip tt-figy', style: 'font-size:18px' }, ikon('hirnev', 18), `+${n.jutalom.hirnev} hírnév`), n.ujra ? el('span', { class: 'tt-chip tt-zart' }, 'Fél jutalom (újra)') : null),
    el('div', {}, el('b', {}, 'Eszközök'), el('div', { class: 'sorok', style: 'margin-top:6px' }, eszk)),
    n.kell.map(k => el('div', { class: 'kell', 'data-teszt': 'kell' }, k.szoveg)),
    okSzoveg ? el('div', { class: 'kell' }, okSzoveg) : null,
    kihivasSor,
    el('div', { class: 'gombsor' }, el('button', { class: 'tt-gomb tt-gomb-masod', onclick: () => r.remove() }, ikon('vissza'), 'Vissza'), n.ok === 'lakat' ? null : elfogad)));
  document.body.append(r);
  hang.mond(SZ.ticket(t, n.kell.map(k => k.szoveg)));
}

function boltTetel(t) {
  const b = S.boltNezet(allas(), t.id);
  const allapot = b.megvan ? el('span', { class: 'tt-chip tt-ok' }, ikon('kesz', 16), 'Megvan')
    : b.megveheto ? el('button', { class: 'tt-gomb tt-gomb-fo', 'data-vasarol': t.id, onclick: () => { const r = muvelet(() => jatek.lep(a => S.vasarol(a, t.id))); if (!r.hiba) rajzol(); } }, `Megveszem – ${ft(t.ar)}`)
      : el('div', {}, el('button', { class: 'tt-gomb', disabled: true, style: 'width:100%' }, ft(t.ar)), el('div', { class: 'kell', style: 'margin-top:6px' }, `Még ${ft(b.hiany)} hiányzik`));
  return el('div', { class: 'tt-kartya tetel', 'data-tetel': t.id },
    el('div', { class: 'sorok' }, el('span', { class: 'nev' }, t.nev), t.szint ? el('span', { class: `tt-chip ${t.szint === 'profi' ? 'tt-chip-id' : 'tt-zart'}` }, t.szint === 'profi' ? 'Profi: automatikus' : 'Alap: kézi') : null),
    el('div', { class: 'haszon' }, t.haszon), el('div', { class: 'ar' }, ikon('penz', 20), t.ar ? ft(t.ar) : 'Ingyenes'), allapot);
}
function bolt(gyoker) {
  const fulek = [['eszkoz', 'Eszközök'], ['ruha', 'Ruhák'], ['auto', 'Autók']];
  gyoker.append(el('div', { class: 'fulek', role: 'tablist' }, fulek.map(([k, n]) => el('button', { class: 'tt-fül', role: 'tab', 'aria-selected': String(boltFul === k), onclick: () => { boltFul = k; rajzol(); } }, n))));
  const lista = boltFul === 'eszkoz' ? ESZKOZOK : boltFul === 'ruha' ? RUHAK.filter(r => r.ar > 0) : AUTOK.filter(a => a.ar > 0);
  gyoker.append(el('div', { class: 'racs' }, lista.map(boltTetel)));
}
function ruhatar(gyoker) {
  const a = allas();
  const elo = el('div', { class: 'tt-kartya elonezet' });
  gyoker.append(el('div', { class: 'ruhatar' }, elo, el('div', { class: 'racs' }, RUHAK.map(r => {
    const van = a.ruhak.includes(r.id), rajta = a.ruha === r.id;
    return el('div', { class: 'tt-kartya tetel', 'data-ruha': r.id }, el('div', { class: 'nev' }, r.nev),
      el('div', { class: 'haszon' }, `${r.haszon} Hibánként +${r.gyanu} gyanú.`),
      rajta ? el('span', { class: 'tt-chip tt-ok' }, ikon('kesz', 16), 'Rajtad van')
        : van ? el('button', { class: 'tt-gomb tt-gomb-fo', onclick: () => { muvelet(() => jatek.lep(x => S.felvesz(x, r.id))); rajzol(); } }, 'Felveszem')
          : el('span', { class: 'tt-chip tt-zart' }, ikon('zart', 16), `A boltban: ${ft(r.ar)}`));
  }))));
  elonezet = keszitTolvajElonezet(elo); elonezet.ruha(a.ruha);
}
function garazs(gyoker) {
  const a = allas();
  gyoker.append(el('p', { style: 'font-size:18px;margin:0 0 12px' }, 'A gyorsabb autóval több időd van a lámpákra menekülés közben.'));
  gyoker.append(el('div', { class: 'racs' }, AUTOK.map(x => {
    const van = a.autok.includes(x.id), valasztva = a.auto === x.id;
    return el('div', { class: 'tt-kartya tetel', 'data-auto': x.id }, el('div', { class: 'nev' }, x.nev),
      el('div', { class: 'sorok' }, 'Gyorsaság:', el('span', { class: 'csillagok', style: 'margin-left:0' }, '★'.repeat(x.csillag) + '☆'.repeat(3 - x.csillag))),
      el('div', { class: 'haszon' }, x.haszon),
      valasztva ? el('span', { class: 'tt-chip tt-ok' }, ikon('kesz', 16), 'Ezzel menekülsz')
        : van ? el('button', { class: 'tt-gomb tt-gomb-fo', onclick: () => { muvelet(() => jatek.lep(y => S.valaszt(y, x.id))); rajzol(); } }, 'Kiválasztom')
          : el('span', { class: 'tt-chip tt-zart' }, ikon('zart', 16), `A boltban: ${ft(x.ar)}`));
  })));
}

function beallitasok() {
  const r = el('div', { class: 'reteg', onclick: e => { if (e.target === r) r.remove(); } });
  const kapcs = (nev, kulcs, alkalmaz) => el('div', { class: 'kapcsolo' }, el('span', {}, nev),
    el('button', { class: `tt-gomb ${beallitas[kulcs] ? 'tt-gomb-fo' : 'tt-gomb-masod'}`, 'aria-pressed': String(beallitas[kulcs]),
      onclick: e => { beallitas[kulcs] = !beallitas[kulcs]; alkalmaz(beallitas[kulcs]); mentBeallitas(); e.currentTarget.textContent = beallitas[kulcs] ? 'Be' : 'Ki'; e.currentTarget.className = `tt-gomb ${beallitas[kulcs] ? 'tt-gomb-fo' : 'tt-gomb-masod'}`; e.currentTarget.setAttribute('aria-pressed', String(beallitas[kulcs])); } },
      beallitas[kulcs] ? 'Be' : 'Ki'));
  r.append(el('div', { class: 'tt-kartya modal', role: 'dialog', 'aria-label': 'Beállítások' },
    el('h2', { class: 'tt-cim' }, 'Beállítások'),
    kapcs('Zene', 'zene', be => hang.zene(be)), kapcs('Felolvasás', 'felolvasas', be => hang.felolvasas(be)),
    hang.vanMagyarHang() ? null : el('p', { class: 'uzenet tt-figy', style: 'margin:0' }, 'Nincs magyar felolvasóhang. iPaden: Beállítások › Kisegítő lehetőségek › Felolvasott tartalom › Hangok › Magyar – töltsd le például a Tünde hangot.'),
    el('p', { style: 'margin:0;font-size:15px;font-weight:400' }, 'Tipp: iPaden a kezdőképernyőre tett alkalmazásban játssz, Macen Chrome-ban – így biztosan megmarad a mentés.'),
    el('div', { class: 'gombsor' },
      el('button', { class: 'tt-gomb tt-gomb-masod', 'data-teszt': 'szuloi-sarok', onclick: () => { r.remove(); szuloiSarok(); } }, ikon('szulo'), FELIRAT.szulo.cim),
      el('button', { class: 'tt-gomb tt-gomb-masod', onclick: () => { r.remove(); ujJatek(); } }, 'Új játék'),
      el('button', { class: 'tt-gomb tt-gomb-fo', onclick: () => r.remove() }, 'Kész'))));
  document.body.append(r);
}

/** Szülői sarok: előbb a szülői kérdés, utána a nézet; a kérdés megnyitásától a nézet bezárásáig a játékidő nem számol (D6). */
async function szuloiSarok() {
  await szuloModban(jatek, async () => {
    if (!(await szuloKerdes())) return;
    let elotte = jatek.adat();
    await szuloSarok({ jatek, ma: () => nap(most()), onUjJatek: () => ujJatek({ szuloKesz: true }),
      onValtozas: () => { const utana = jatek.adat(); lezaroAll = lezaroUjra({ eddig: lezaroAll, uj: jatek.lezaroAllapot(), elotte, utana }); elotte = utana; },
      onNemMent: () => jelzes(SZ.nemMent, 'tt-figy', false) });
  });
  if (kepernyo === 'iranyitopult') rajzol();
}

// ---------- helyszín ----------
function pontLista() {
  return S.pontNezet(allas()).map(p => ({ id: p.id, nev: p.nev, allapot: p.allapot, ok: p.ok, kell: p.kell }));
}
function helyszinKepernyo() {
  const a = allas(), t = TICKET[a.munka.ticket];
  const tarto = el('div', { class: 'makett-tarto' });
  const gyanuSav = el('i', { style: `width:${a.munka.gyanu}%` });
  const lepesek = el('div', { class: 'lepesek' });
  const hud = el('div', { class: 'hud' },
    el('button', { class: 'ikon-gomb', 'aria-label': 'Vissza az irányítópultra', onclick: () => { kepernyo = 'iranyitopult'; rajzol(); } }, ikon('vissza')),
    el('span', { class: 'tt-kartya cimke' }, t.cim),
    el('div', { class: 'tt-kartya gyanu', 'data-teszt': 'gyanu' }, 'Gyanú', el('div', { class: 'tt-sav' }, gyanuSav), el('span', { 'data-teszt': 'gyanu-szam' }, `${a.munka.gyanu}`)),
    el('span', { style: 'flex:1' }),
    el('button', { class: 'tt-gomb tt-gomb-masod', 'data-teszt': 'feladom', onclick: feladom }, 'Feladom'));
  tarto.append(hud, lepesek);
  const gyoker = el('div', { class: 'helyszin tt-root' }, tarto);
  app.append(gyoker);
  const frissit = () => {
    const b = allas();
    if (!b.munka) return;
    gyanuSav.style.width = `${b.munka.gyanu}%`;
    gyanuSav.parentElement.nextSibling.textContent = `${b.munka.gyanu}`;
    app.classList.toggle('riaszt', S.riasztas(b));
    ures(lepesek).append(...S.pontNezet(b).map((p, i) => el('span', { class: `tt-chip ${p.allapot === 'kesz' ? 'tt-ok' : p.allapot === 'nyitott' ? 'tt-figy' : 'tt-zart'}` },
      p.allapot === 'kesz' ? ikon('kesz', 16) : p.allapot === 'zart' ? ikon('zart', 16) : null, `${i + 1}. ${p.nev}`)));
    makett?.pontok(pontLista());
  };
  makett = keszitMakett(tarto, { onPont: i => pontErintes(i, frissit) });
  makett.betolt(general(t.fok, a.munka.mag), { ruha: a.ruha });
  if (a.munka.kesz) S.pontNezet(a).forEach(p => { if (p.allapot === 'kesz') makett.hatas(p.id); });
  frissit();
  if (S.riasztas(a)) makett.riasztas(true);
  hang.mond(SZ.helyszin(t.cim, S.pontNezet(a)[S.nyitottPont(a)].nev, S.riasztas(a)));
}

let pontFolyamatban = false;
async function pontErintes(i, frissit) {
  if (pontFolyamatban) return;
  const p = S.pontNezet(allas())[i];
  if (!p) return;
  if (p.allapot === 'kesz') return jelzes(SZ.marKesz(p.nev), 'tt-ok');
  if (p.allapot === 'zart') {
    if (p.ok === 'sorrend') return jelzes(SZ.elobb(p.elobb), 'tt-figy');
    if (p.ok === 'eszkoz') return jelzes(SZ.kell(TETEL[p.kell].nev, TETEL[p.kell].ar), 'tt-rossz');
    return jelzes(SZ.riasztasZart, 'tt-rossz');
  }
  pontFolyamatban = true;
  try {
    const ny = muvelet(() => jatek.pontNyit(i));
    if (ny.hiba || ny.frissitve) return;
    if (!ny.futas.tipus) {
      jelzes(SZ.menekules(p.nev), 'tt-ok');
      await makett.menekules({ riasztas: S.riasztas(allas()) });
      muvelet(() => jatek.probalkozas({ pontIndex: ny.futas.pontIndex, nyitas: ny.futas.nyitas, proba: ny.futas.proba, siker: true }));
    } else {
      let futas = ny.futas;
      makett.szunet(true);
      jelzesEltavolit();                                     // E12: az előző pont „Kész” buboréka ne úszzon rá az új rétegre
      const reteg = el('div', { class: 'minijatek-reteg tt-root' });
      document.body.append(reteg);
      minijatekFut = new AbortController();
      teszt.nyitott = { futas: () => futas };
      const er = await nyitMinijatek({
        gyoker: reteg, futas, pont: p, hang, signal: minijatekFut.signal,
        gyanu: () => allas().munka?.gyanu ?? 0,
        onProbalkozas: async ({ siker, proba }) => {
          const r = muvelet(() => jatek.probalkozas({ pontIndex: futas.pontIndex, nyitas: futas.nyitas, proba, siker }));
          frissit();
          if (r.frissitve || r.hiba) return { folytat: false };
          return r.kovetkezo;
        },
        kezzelFutas: async () => { const k = muvelet(() => jatek.pontNyit(i, { kezzel: true })); if (!k.hiba && !k.frissitve) futas = k.futas; return futas; },
      });
      teszt.nyitott = null;
      reteg.remove(); minijatekFut = null;
      makett?.szunet(false);
      if (er.siker && p.menekules) await makett?.menekules({ riasztas: false });
    }
  } finally {
    pontFolyamatban = false;
  }
  if (!allas().munka) await lezarasUtan();
  else { frissit(); unnepek(); }
}

async function feladom() {
  if (S.riasztas(allas())) return jelzes(SZ.feladomRiasztas, 'tt-rossz');
  if (!(await kerdes('Feladod?', SZ.feladomKerdes, 'Igen, feladom'))) return;
  muvelet(() => jatek.feladom());
  kepernyo = 'iranyitopult';
  await lezarasUtan();
}

window.addEventListener('storage', e => {
  if (e.key === KULCS) { const r = tar.alkalmaz(a => ({ allas: a })); if (r.frissitve) { betoltes.forras = r.forras; rajzol(); } }
  else if (e.key === ADAT_KULCS) adatKivulrol();
});
/** Másik lap írt az adatkulcsba: a lezáró újraszámolása (csak korlát / feloldás nyit), az irányítópult és a nyitott szülői nézet frissül. */
function adatKivulrol() {
  const elotte = tar.adat();
  tar.frissitAdat();
  const uj = lezaroUjra({ eddig: lezaroAll, uj: jatek.lezaroAllapot(), elotte, utana: tar.adat() });
  const valtozott = uj !== lezaroAll;
  if (!(uj && unnepMegy)) lezaroAll = uj;                                            // az ünneplés alatt nem zár be (az ütem pótolja)
  frissitSzuloSarok();
  const statValtozott = JSON.stringify(elotte.stat) !== JSON.stringify(tar.adat().stat);   // a Fejlődésem ebből rajzol
  if (kepernyo === 'iranyitopult' && ((valtozott && ful === 'munkak') || (statValtozott && ful === 'fejlodesem'))) rajzol();
}
// Játékidő: 5 mp-es ütem a látható lapon; elrejtéskor még egy beszámolás, láthatóvá váláskor új kezdőpont (terv 4.5).
/** Az ütem eredménye: napváltáskor újraszámolás és újrarajzolás; perc-korlátnál a lezáró (a függő ünneplés után). */
function utemUtan({ lezaro: lz, napValtozott }) {
  if (napValtozott) { lezaroAll = jatek.lezaroAllapot(); if (kepernyo === 'iranyitopult') rajzol(); }
  else if (lz && !lezaroAll && !unnepMegy && kepernyo === 'iranyitopult') { lezaroAll = true; if (ful === 'munkak') rajzol(); }
}
setInterval(() => utemUtan(jatek.utem()), JATEKIDO_UTEM_MS);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') jatek.utem({ elrejtes: true });
  else if (document.visibilityState === 'visible') { jatek.lathatovaValt(); utemUtan(jatek.utem()); }
});
const teszt = telepitTesztKampo({ allas, tar, makett: () => makett, general, TICKET, hang, adat: tar.adat });
rajzol();
