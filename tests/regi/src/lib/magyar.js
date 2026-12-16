// Magyar nyelvi formák: pénz (K14), -tól/-től (K24), -val/-vel (a kódfejtő nyomaihoz).
const NBSP = ' ';

/** „10 000 Ft”: ezres tagolás és a „Ft” előtt nem törő szóköz. */
export function ft(n) {
  const s = String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${s}${NBSP}Ft`;
}

// A szám kiejtésének utolsó szava dönti el a toldalékot.
function utolsoSzo(n) {
  if (n === 0) return 'nulla';
  if (n % 1000 === 0) return 'ezer';
  if (n % 100 === 0) return 'száz';
  const egyes = n % 10, tizes = Math.floor(n / 10) % 10;
  if (egyes === 0) return ['', 'tíz', 'húsz', 'harminc', 'negyven', 'ötven', 'hatvan', 'hetven', 'nyolcvan', 'kilencven'][tizes];
  return ['', 'egy', 'kettő', 'három', 'négy', 'öt', 'hat', 'hét', 'nyolc', 'kilenc'][egyes];
}
const MELY = new Set(['nulla', 'száz', 'három', 'hat', 'nyolc', 'húsz', 'harminc', 'hatvan', 'nyolcvan']);

/** 2-től, 3-tól, 6-tól, 20-tól … */
export const tol = n => `${n}-${MELY.has(utolsoSzo(n)) ? 'tól' : 'től'}`;

/** 1-gyel, 3-mal, 5-tel, 10-zel, 20-szal … (a -val/-vel hasonul az utolsó mássalhangzóhoz). */
export function val(n) {
  const szo = utolsoSzo(n);
  const veg = { nulla: 'val', egy: 'gyel', 'kettő': 'vel', 'három': 'mal', 'négy': 'gyel', 'öt': 'tel', hat: 'tal', 'hét': 'tel',
    nyolc: 'cal', kilenc: 'cel', 'tíz': 'zel', 'húsz': 'szal', harminc: 'cal', negyven: 'nel', 'ötven': 'nel', hatvan: 'nal',
    hetven: 'nel', nyolcvan: 'nal', kilencven: 'nel', 'száz': 'zal', ezer: 'rel' }[szo];
  return `${n}-${veg}`;
}

export const szintTol = n => `Szint ${tol(n)}`;
