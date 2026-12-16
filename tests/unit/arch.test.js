// ARCH-01 – a tiszta mag határa (terv 1. elv, R14, R17): nincs DOM, böngésző-globális, véletlen, idő, three.js;
// a játék sehol nem olvassa a location.search / location.hash értékét (SER-19, ADR-001).
import { ok, deepStrictEqual as eq } from 'node:assert/strict';
import { walk } from './_fajlok.js';

const SRC = new URL('../../src/', import.meta.url).pathname;
const TISZTA = /^(lib|data|puzzles|sites\/(gen|sablonok|lathatosag|kamera))\b|^(state|mentes|nehezseg|kimenet|modell|adat|motivacio|idokorlat)\.js$/;
const TILTOTT = /\b(window|document|localStorage|sessionStorage|navigator|indexedDB|fetch|XMLHttpRequest|performance|Math\.random|Date\.now|new Date|setTimeout|setInterval|requestAnimationFrame)\b/;

// E2: a helyi naptári nap a Date helyi mezőiből számolódik (D26) – a lib/nap.js az egyetlen hely, ahol `new Date(ms)` megengedett
// (paraméterrel; az `new Date()` és a Date.now továbbra is tilos: az idő mindig paraméter).
const HELYI_IDO = 'lib/nap.js';
const relativ = p => p.slice(SRC.length);
const forras = p => Deno.readTextFileSync(p).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');

Deno.test('ARCH-01 – a tiszta modulok nem érnek böngészőhöz, véletlenhez, időhöz, three.js-hez', () => {
  const tiszta = walk(SRC).filter(p => p.endsWith('.js') && TISZTA.test(relativ(p)));
  ok(tiszta.length >= 15, `tiszta modulok: ${tiszta.length}`);
  const hibak = [];
  for (const p of tiszta) {
    let s = forras(p);
    if (relativ(p) === HELYI_IDO) { ok(!/new Date\(\s*\)/.test(s), `${HELYI_IDO}: new Date() paraméter nélkül`); s = s.replace(/new Date\(/g, 'Date('); }
    const m = s.match(TILTOTT); if (m) hibak.push(`${relativ(p)}: ${m[0]}`);
    for (const [, imp] of s.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
      if (!imp.startsWith('.')) { hibak.push(`${relativ(p)}: külső import ${imp}`); continue; }
      const cel = relativ(new URL(imp, 'file://' + p).pathname);
      if (!TISZTA.test(cel)) hibak.push(`${relativ(p)}: nem tiszta modult importál (${cel})`);
    }
  }
  eq(hibak, []);
});

Deno.test('SER-19 / ADR-001 – a forrás sehol nem olvassa az URL-paramétert vagy a hash-t', () => {
  const hibak = walk(SRC).filter(p => p.endsWith('.js')).filter(p => /location\s*\.\s*(search|hash|href)|URLSearchParams/.test(forras(p))).map(relativ);
  eq(hibak, []);
});
