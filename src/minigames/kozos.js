// Közös segédek a feladvány-felületekhez: DOM- és SVG-építés, stílus egyszeri betöltése, a futtató-adapter váza.
// Szöveg csak textContent-tel kerül a DOM-ba; érintés: 'click' (egér és ujj is), hover és billentyű nincs.
import { start as futtat } from '../puzzles/futtato.js';

export const ESEMENY = { feladvany: 'mj-feladvany', visszajelzes: 'mj-visszajelzes', uzenet: 'mj-uzenet' };
const NS = 'http://www.w3.org/2000/svg';

export function el(tag, osztaly, szoveg) {
  const e = document.createElement(tag);
  if (osztaly) e.className = osztaly;
  if (szoveg != null) e.textContent = String(szoveg);
  return e;
}

export function gomb(szoveg, osztaly, onTap) {
  const b = el('button', `tt-gomb ${osztaly ?? 'tt-gomb-masod'}`, szoveg);
  b.type = 'button';
  if (onTap) b.addEventListener('click', onTap);
  return b;
}

export function svg(tag, attr = {}, ...gyerekek) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, String(v));
  for (const g of gyerekek) if (g) e.append(g);
  return e;
}

/** Vonalas ikon a design stílusában (24-es nézet, 2,2-es vonal); `utak`: path d-k listája. */
export function ikon(utak, meret = 28, extra = []) {
  const s = svg('svg', { width: meret, height: meret, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
  for (const d of utak) s.append(svg('path', { d }));
  for (const x of extra) s.append(x);
  return s;
}

export const HANGSZORO = ['M4 9v6h4l5 4V5L8 9z', 'M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11'];

/** Hangszóró gomb: érintésre felolvassa a szöveget (a függvény a mindenkori szöveget adja). */
export function hangGomb(hang, szoveg, cimke = 'Felolvasom') {
  const b = gomb(null, 'tt-gomb-masod mj-hanggomb', () => hang?.mond?.(typeof szoveg === 'function' ? szoveg() : szoveg));
  b.setAttribute('aria-label', cimke);
  b.append(ikon(HANGSZORO, 26));
  return b;
}

export function stilus(id, css) {
  if (document.getElementById(id)) return;
  const s = el('style');
  s.id = id;
  s.textContent = css;
  document.head.append(s);
}

export const varj = ms => new Promise(r => setTimeout(r, ms));

/** Egy osztály újraindítható animációhoz (pl. rázkódás, villanás). */
export function villant(elem, osztaly) {
  elem.classList.remove(osztaly);
  void elem.offsetWidth; // újraindítja a CSS-animációt
  elem.classList.add(osztaly);
}

/** Méretkövetés (ResizeObserver): a rácsok cellamérete a rendelkezésre álló helyből. */
export function meretFigyel(elem, cb) {
  const ro = new ResizeObserver(() => { const r = elem.getBoundingClientRect(); if (r.width && r.height) cb(r.width, r.height); });
  ro.observe(elem);
  return () => ro.disconnect();
}

/** Rövid felirat a keret buborékjában (pl. „Állítsd be az összes csapot!”); nem próbálkozás. */
export function uzen(gyoker, szoveg) {
  gyoker.dispatchEvent(new CustomEvent(ESEMENY.uzenet, { detail: { szoveg }, bubbles: true }));
}

stilus('mj-kozos-stilus', `
.mj-tipus { flex: 1 1 auto; min-width: 0; min-height: 0; display: flex; gap: 14px; }
.mj-oszlop { display: flex; flex-direction: column; gap: 12px; min-width: 0; min-height: 0; }
.mj-also { display: flex; justify-content: center; align-items: center; gap: 14px; flex-wrap: wrap; flex: 0 0 auto; }
.mj-nagygomb { min-height: 64px; min-width: 160px; font-family: var(--cim); font-weight: 400; font-size: 30px; letter-spacing: .06em; padding: 0 30px; }
.mj-hanggomb { width: 52px; height: 52px; padding: 0; flex: 0 0 auto; }
.mj-panel { padding: 12px 14px; min-width: 0; min-height: 0; }
.mj-cimke { font-size: 15px; font-weight: 700; color: var(--halvany); }
.mj-tipus button:disabled { cursor: default; }
.mj-kesz-jel { outline: 4px solid #1F9D55; outline-offset: 2px; }
@keyframes mj-villan { 0% { filter: brightness(1.6); transform: scale(1.06); } 100% { filter: none; transform: none; } }
.mj-villan { animation: mj-villan .35s; }
`);

/**
 * A típusmodulok közös `start`-ja: a futtató hívása egy felület-adapterrel.
 * `nezetKeszit({ gyoker, hang, kuld, opciok })` → { megjelenit(f, a), visszajelzes?(e, a, valasz), automata(lepesek, ms),
 * varakozik?(be), bezar?() }. A `kuld(valasz)` csak akkor hat, ha a futtató éppen választ vár.
 */
export function inditTipus(tipus, p, nezetKeszit) {
  const { szint, mag, elozoMag, proba, opciok = {}, onProbalkozas, signal, automata, gyoker, hang } = p;
  let varo = null, utolso = null, bezarva = false;
  const kuld = valasz => {
    if (!varo || bezarva) return false;
    const r = varo;
    varo = null; utolso = valasz;
    nezet.varakozik?.(false);
    r(valasz);
    return true;
  };
  const nezet = nezetKeszit({ gyoker, hang, kuld, opciok });
  const jelez = (nev, detail) => gyoker.dispatchEvent(new CustomEvent(nev, { detail, bubbles: true }));
  const felulet = {
    megjelenit(f, a) { gyoker.replaceChildren(); nezet.megjelenit(f, a); jelez(ESEMENY.feladvany, { f }); },
    valaszra() { return new Promise(r => { varo = r; nezet.varakozik?.(true); }); },
    visszajelzes(e, a) { nezet.visszajelzes?.(e, a, utolso); jelez(ESEMENY.visszajelzes, { ...e, valasz: utolso }); },
    automata(lepesek, ms) { return nezet.automata(lepesek, ms); },
    bezar() { bezarva = true; varo = null; nezet.bezar?.(); },
  };
  return futtat({ tipus, fokozat: szint, mag, elozoMag, proba, opciok, felulet, onProbalkozas, signal, automata });
}
