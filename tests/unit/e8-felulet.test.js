// E8 – felület, forráskeresések: FEL-03 (nincs csak hoverrel / billentyűvel elérhető funkció), az új src/ui/motivacio-ui.js létezik,
// felolvasás: az új szövegek nem kerülnek a hang.mond-ba (HNG: az E7/E9 köti be). Elvárt értékek: a szerződésből.
import { deepStrictEqual as eq, ok } from 'node:assert/strict';
import { walk } from './_fajlok.js';
import { kommentNelkul, SRC } from './_e8.js';

const MOTIVACIO_UI = `${SRC}ui/motivacio-ui.js`;
const felulet = () => [...walk(`${SRC}ui`), `${SRC}app.js`].filter(f => /\.(js|css|html)$/.test(f));
const tiszta = f => { const s = Deno.readTextFileSync(f); return f.endsWith('.css') ? s.replace(/\/\*[\s\S]*?\*\//g, '') : kommentNelkul(s); };

Deno.test('E8-felulet: az új src/ui/motivacio-ui.js létezik és nem üres (az E8 felülete: cél-sáv, ünneplés, Jelvényfal, Történet, Fejlődésem, szülői sarok, lezáró)', () => {
  let s;
  try { s = Deno.readTextFileSync(MOTIVACIO_UI); } catch { throw new Error('HIÁNYZIK: src/ui/motivacio-ui.js nem létezik'); }
  ok(s.trim().length > 200, 'a fájl lényegében üres');
  ok(/\bexport\b/.test(s), 'nincs export');
});

Deno.test('FEL-03: a src/ui/ és src/app.js alatt nincs `:hover`-hez kötött tartalom-megjelenítés (content / display / visibility változtatása)', () => {
  const talalat = [];
  for (const f of felulet()) {
    const s = tiszta(f);
    for (const m of s.matchAll(/([^{}]*:hover[^{}]*)\{([^}]*)\}/g)) {
      if (/\b(content|display|visibility)\s*:/.test(m[2])) talalat.push(`${f.slice(SRC.length)}: ${m[1].trim()}`);
    }
  }
  eq(talalat, []);
});

Deno.test('FEL-03: a src/ui/ és src/app.js alatt nincs keydown / keyup / keypress figyelő (sem on-attribútum) – nincs billentyűvel elérhető funkció', () => {
  const talalat = [];
  for (const f of felulet()) {
    const s = tiszta(f);
    const m = s.match(/\b(keydown|keyup|keypress|onkeydown|onkeyup|onkeypress)\b/);
    if (m) talalat.push(`${f.slice(SRC.length)}: ${m[0]}`);
  }
  eq(talalat, []);
});

Deno.test('FEL-03: az új motivacio-ui.js nem használ mouseover / mouseenter / pointerenter / focus-only megjelenítést sem', () => {
  let s;
  try { s = tiszta(MOTIVACIO_UI); } catch { throw new Error('HIÁNYZIK: src/ui/motivacio-ui.js nem létezik'); }
  eq(s.match(/\b(mouseover|mouseenter|mouseleave|pointerenter|onmouseover|onmouseenter)\b/g) ?? [], []);
});

Deno.test('HNG: az új szövegek nem kerülnek a hang.mond-ba – a src/ui/motivacio-ui.js nem hív hang.mond / mond(-ot (az E7/E9 köti be)', () => {
  let s;
  try { s = tiszta(MOTIVACIO_UI); } catch { throw new Error('HIÁNYZIK: src/ui/motivacio-ui.js nem létezik'); }
  ok(s.trim().length > 200, 'a fájl lényegében üres');
  eq(s.match(/\bhang\s*\.\s*mond\b|(?<![\w$.])mond\s*\(|\.mond\s*\(/g) ?? [], []);
});
