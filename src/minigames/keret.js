// Közös feladvány-keret (terv-felulet.md): teljes képernyős réteg – cím, útmutató felolvasással, gyanú-mérő,
// profi eszköznél választás, visszajelzések (Kész!, rázkódás, „Ezt már próbáltad”), a típusmodul indítása.
import { el, gomb, hangGomb, stilus, varj, villant, ESEMENY } from './kozos.js';
import { tipusIkon } from './ikonok.js';
import * as kulcsminta from './kulcsminta.js';
import * as szampar from './szampar.js';
import * as aramkor from './aramkor.js';
import * as robot from './robot.js';
import * as allkep from './allkep.js';
import * as fajlkereso from './fajlkereso.js';
import * as kodfejto from './kodfejto.js';
import * as zoldhullam from './zoldhullam.js';

const MODULOK = { kulcsminta, szampar, aramkor, robot, allkep, fajlkereso, kodfejto, zoldhullam };
const KESZ_MS = 1300;
const PROFI_SZOVEG = 'Profi eszközöd van! Megcsinálja helyetted, vagy csináld meg kézzel!';

stilus('mj-keret-stilus', `
.mj-reteg { position: absolute; inset: 0; z-index: 50; display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box; }
.mj-reteg [hidden] { display: none !important; }
.mj-reteg *, .mj-reteg *::before, .mj-reteg *::after { box-sizing: border-box; }
.mj-fej { display: flex; align-items: center; gap: 10px 14px; padding: 8px 14px; min-height: 68px; flex: 0 0 auto; flex-wrap: nowrap; }
.mj-fej-ikon { width: 48px; height: 48px; flex: 0 0 auto; display: grid; place-items: center; background: var(--sarga); color: var(--tinta);
  border: 3px solid #fff; border-radius: 10px; }
.mj-fej .tt-cim { color: #fff; font-size: clamp(26px, 3.6vw, 38px); flex: 0 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mj-fej > :not(.mj-fej-cimblokk):not(.mj-fej-hely) { flex-shrink: 0; }
.mj-fej-cimblokk { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 0 1 auto; }
.mj-fej-chipek { display: flex; gap: 6px; }
.mj-fej-chipek:not(:has(> :not([hidden]))) { display: none; }
.mj-fej .mj-fej-chipek .tt-chip { font-size: 13px; min-height: 24px; padding: 0 8px; }
.mj-fej-hely { flex: 1 1 0; min-width: 0; }
.mj-gyanu { display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 700; }
.mj-gyanu .tt-sav { width: clamp(90px, 13vw, 180px); height: 20px; }
.mj-gyanu .tt-sav > i { transition: width .4s; }
.mj-gyanu.mj-gyanu-sok .tt-sav > i { background: var(--piros); }
.mj-kilep { min-height: 48px; font-size: 16px; padding: 0 14px; }
.mj-utm { display: flex; align-items: center; gap: 12px; margin: 10px 14px 0; padding: 8px 10px 8px 12px; flex: 0 0 auto; }
.mj-utm-kep { width: 56px; height: 56px; flex: 0 0 auto; display: grid; place-items: center; background: var(--sarga);
  border: 3px solid var(--tinta); border-radius: 50%; }
.mj-utm-szoveg { flex: 1 1 auto; margin: 0; font-size: clamp(17px, 2.1vw, 21px); line-height: 1.3; }
.mj-tartalom { flex: 1 1 auto; min-height: 0; position: relative; display: flex; padding: 12px 14px 14px; }
.mj-felirat { position: absolute; left: 50%; bottom: 96px; transform: translateX(-50%); z-index: 5; pointer-events: none;
  padding: 10px 22px; border-radius: 12px; font-size: 24px; font-weight: 700; box-shadow: 4px 4px 0 var(--tinta); white-space: nowrap;
  opacity: 0; transition: opacity .2s; }
.mj-felirat.mj-latszik { opacity: 1; }
.mj-kesz { position: absolute; inset: 0; z-index: 10; display: grid; place-items: center; background: rgba(255, 244, 214, .45); }
.mj-kesz > div { padding: 18px 56px; font-size: clamp(72px, 14vw, 140px); border-width: 5px; border-radius: 18px;
  box-shadow: 8px 8px 0 var(--tinta); animation: mj-pop .45s cubic-bezier(.3, 1.6, .5, 1); transform: rotate(-3deg); }
@keyframes mj-pop { 0% { transform: scale(.3) rotate(-12deg); } 100% { transform: scale(1) rotate(-3deg); } }
.mj-valaszto { margin: auto; display: flex; flex-direction: column; align-items: center; gap: 22px; padding: 26px 30px; max-width: 640px; text-align: center; }
.mj-valaszto p { margin: 0; font-size: 22px; line-height: 1.35; }
.mj-valaszto .mj-also { gap: 20px; }
`);

/**
 * A feladvány megnyitása. `futas`: a state.pontNyit futás-adata; `pont`: a pontNezet eleme; `gyanu()` → 0..100.
 * → Promise<{ siker, megszakitva }>; bezáráskor a réteg eltűnik.
 */
export async function nyitMinijatek({ gyoker, futas, pont, hang, onProbalkozas, kezzelFutas, gyanu, signal }) {
  if (signal?.aborted) return { siker: false, megszakitva: true };
  if (getComputedStyle(gyoker).position === 'static') gyoker.style.position = 'relative';
  const ac = new AbortController();
  const kulsoAbort = () => ac.abort();
  signal?.addEventListener('abort', kulsoAbort, { once: true });

  // --- a réteg felépítése ---
  const reteg = el('div', 'tt-root mj-reteg');
  reteg.setAttribute('role', 'dialog');
  reteg.dataset.tipus = futas.tipus;
  const fej = el('header', 'tt-felso mj-fej');
  const fejIkon = el('span', 'mj-fej-ikon');
  fejIkon.append(tipusIkon(futas.tipus, 30));
  const cim = el('h1', 'tt-cim', pont?.nev ?? '');
  const konnyitve = el('span', 'tt-chip tt-ok', 'Könnyítve');
  konnyitve.hidden = true;
  const dupla = el('span', 'tt-chip tt-rossz', 'Nagyon nehéz – dupla gyanú');
  dupla.hidden = pont?.gyanuSzorzo !== 2;
  const gyanuDoboz = el('div', 'mj-gyanu');
  const sav = el('span', 'tt-sav');
  const savBel = el('i');
  sav.append(savBel);
  const gyanuSzam = el('span');
  gyanuDoboz.append(el('span', null, 'Gyanú'), sav, gyanuSzam);
  const kilep = gomb('Kilépek', 'tt-gomb-masod mj-kilep', () => ac.abort());
  const cimBlokk = el('div', 'mj-fej-cimblokk');
  const chipek = el('div', 'mj-fej-chipek');
  chipek.append(konnyitve, dupla);
  cimBlokk.append(cim, chipek);
  fej.append(fejIkon, cimBlokk, el('span', 'mj-fej-hely'), gyanuDoboz, kilep);

  let utmSzoveg = '';
  const utm = el('div', 'tt-buborek mj-utm');
  const utmKep = el('span', 'mj-utm-kep');
  utmKep.append(tipusIkon(futas.tipus, 34));
  const utmP = el('p', 'mj-utm-szoveg');
  const hangszoro = hangGomb(hang, () => utmSzoveg, 'Felolvasom az útmutatót');
  utm.append(utmKep, utmP, hangszoro);
  const utmutato = s => { utmSzoveg = s ?? ''; utmP.textContent = utmSzoveg; };

  const tartalom = el('main', 'mj-tartalom');
  const felirat = el('div', 'mj-felirat');
  reteg.append(fej, utm, tartalom, felirat);
  gyoker.append(reteg);

  // --- gyanú-mérő ---
  const gyanuFrissit = () => {
    const g = Math.max(0, Math.min(100, Math.round(Number(gyanu?.()) || 0)));
    savBel.style.width = `${g}%`;
    gyanuSzam.textContent = `${g}%`;
    gyanuDoboz.classList.toggle('mj-gyanu-sok', g >= 70);
  };
  gyanuFrissit();

  // --- feliratok és visszajelzések ---
  let feliratIdo = 0;
  const kiir = (szoveg, osztaly) => {
    felirat.className = `mj-felirat ${osztaly}`;
    felirat.textContent = szoveg;
    villant(felirat, 'mj-latszik');
    clearTimeout(feliratIdo);
    feliratIdo = setTimeout(() => felirat.classList.remove('mj-latszik'), 1700);
  };
  let keszLatszik = false;
  const keszMutat = () => {
    if (keszLatszik) return;
    keszLatszik = true;
    clearTimeout(feliratIdo);
    felirat.classList.remove('mj-latszik');
    hang?.jelez?.('siker');
    const k = el('div', 'mj-kesz');
    k.append(el('div', 'tt-cim tt-ok', 'Kész!'));
    reteg.append(k);
  };

  let elsoFokozat = null, elhangzott = false, automataFut = false;
  tartalom.addEventListener(ESEMENY.feladvany, ev => {
    const f = ev.detail.f;
    utmutato(f.utmutato);
    elsoFokozat ??= f.fokozat;
    konnyitve.hidden = !((futas.konnyites ?? 0) > 0 || f.fokozat < elsoFokozat);
    if (!elhangzott && !automataFut) { elhangzott = true; hang?.mond?.(f.utmutato); }
  });
  tartalom.addEventListener(ESEMENY.visszajelzes, ev => {
    const e = ev.detail;
    if (e.ismetelt) { kiir('Ezt már próbáltad!', 'tt-figy'); return; }
    if (e.kesz) { keszMutat(); return; }
    if (e.helyes) { kiir('Jó!', 'tt-ok'); return; }
    villant(reteg, 'tt-razkodas');
    hang?.jelez?.('hiba');
    kiir(e.valasz?.lejart ? 'Lejárt az idő! Próbáld újra!' : 'Nem jó! Próbáld újra!', 'tt-rossz');
  });
  tartalom.addEventListener(ESEMENY.uzenet, ev => kiir(ev.detail.szoveg, 'tt-figy'));

  // az onProbalkozas változatlanul megy tovább; utána csak a mérő frissül
  const probalkozas = async x => {
    const v = await onProbalkozas(x);
    gyanuFrissit();
    return v;
  };

  // profi eszköz: „Automatikusan” vagy „Kézzel csinálom”
  const valaszt = () => new Promise(r => {
    utmutato(PROFI_SZOVEG);
    hang?.mond?.(PROFI_SZOVEG);
    const doboz = el('div', 'tt-kartya mj-valaszto');
    const sor = el('div', 'mj-also');
    sor.append(
      gomb('Automatikusan', 'tt-gomb-fo mj-nagygomb', () => r('auto')),
      gomb('Kézzel csinálom', 'tt-gomb-masod mj-nagygomb', () => r('kezzel')),
    );
    doboz.append(el('p', null, 'Profi eszközöd van ehhez.'), sor);
    tartalom.replaceChildren(doboz);
    ac.signal.addEventListener('abort', () => r(null), { once: true });
  });

  const megszakitva = { siker: false, megszakitva: true };
  try {
    let f = futas;
    if (futas.automata) {
      const mod = await valaszt();
      if (!mod || ac.signal.aborted) return megszakitva;
      if (mod === 'kezzel') {
        tartalom.replaceChildren();
        f = kezzelFutas ? await kezzelFutas() : { ...futas, automata: false };
        if (!f || ac.signal.aborted) return megszakitva;
      }
    }
    const M = MODULOK[f.tipus];
    if (!M) return megszakitva;
    automataFut = !!f.automata;
    kilep.disabled = false;
    const r = await M.start({
      szint: f.fokozat, konnyites: f.konnyites ?? 0, mag: f.mag, elozoMag: f.elozoMag ?? null, proba: f.proba,
      opciok: f.opciok ?? {}, onProbalkozas: probalkozas, signal: ac.signal, automata: !!f.automata, gyoker: tartalom, hang,
    });
    if (!r?.siker) return megszakitva;
    kilep.disabled = true;
    keszMutat();
    await varj(KESZ_MS);
    return { siker: true, megszakitva: false };
  } finally {
    clearTimeout(feliratIdo);
    signal?.removeEventListener('abort', kulsoAbort);
    reteg.remove();
  }
}
