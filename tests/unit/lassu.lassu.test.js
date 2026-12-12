// Lassú esetek (deno task teszt:lassu): JUT-09 véletlen szimuláció, SER-14 és TEL-08 / MAK-09 linearitás.
import { strictEqual as is, ok } from 'node:assert/strict';
import * as S from '../../src/state.js';
import { betolt, szerializal } from '../../src/mentes.js';
import { TIPUSOK } from '../../src/puzzles/index.js';
import { general as makett } from '../../src/sites/gen.js';
import { mulberry32 } from '../../src/lib/rng.js';

Deno.test('JUT-09 – 10 000 véletlen stratégiájú futás: mindig van elfogadható ticket, pénz egész ≥ 0, hírnév nem csökken, szint = f(hírnév), legfeljebb 1 munka', () => {
  const ESZK = ['zarfeltoro', 'bekotokabel', 'drotvago', 'jelzavaro', 'fenykepes-tabla', 'hackerlaptop', 'sztetoszkop', 'forgalomiranyito', 'videohurok', 'szeffuro-robot', 'bohoc', 'postas', 'kisauto'];
  for (let fut = 0; fut < 10000; fut++) {
    const R = mulberry32(fut + 1);
    let a = S.ujAllas(fut);
    for (let lepes = 0; lepes < 60; lepes++) {
      const elotte = a.hirnev;
      const x = R();
      if (!a.munka) {
        if (x < 0.15) a = S.vasarol(a, ESZK[Math.floor(R() * ESZK.length)]).allas;
        else {
          const elf = S.TICKET_IDK.filter(id => S.ticketNezet(a, id).elfogadhato);
          ok(elf.length >= 1, 'mindig van elfogadható ticket');
          a = S.elfogad(a, elf[Math.floor(R() * elf.length)]).allas;
        }
      } else if (x < 0.03 && !S.riasztas(a)) {
        a = S.feladom(a).allas;
      } else {
        const i = S.nyitottPont(a);
        const ny = S.pontNyit(a, i);
        ok(!ny.hiba, `pontNyit: ${ny.hiba}`); // az eszközök tartósak, elfogadott munka nyitott pontja mindig nyitható
        a = ny.allas;
        const r = S.probalkozas(a, { pontIndex: ny.futas.pontIndex, nyitas: ny.futas.nyitas, proba: ny.futas.proba, siker: R() < 0.7 });
        ok(!r.hiba, r.hiba);
        a = r.allas;
      }
      ok(Number.isSafeInteger(a.penz) && a.penz >= 0);
      ok(a.hirnev >= elotte);
      const sz = S.szint(a.hirnev); ok(sz >= 1 && sz <= 6);
      ok(a.munka === null || typeof a.munka.ticket === 'string');
    }
    if (fut % 1000 === 0) { const r = betolt(szerializal(a), { ujMag: 1 }); is(r.forras, 'ep'); }
  }
});

function ido(fv) { const t = performance.now(); fv(); return performance.now() - t; }
function aranyos(kicsi, nagy, nev) {
  ido(kicsi); ido(nagy); // bemelegítés
  const k = Math.min(ido(kicsi), ido(kicsi), ido(kicsi)), n = Math.min(ido(nagy), ido(nagy), ido(nagy));
  ok(n / Math.max(k, 0.5) <= 3, `${nev}: ${k.toFixed(1)} ms → ${n.toFixed(1)} ms`);
}

Deno.test('SER-14 – 1 MB és 2 MB mezőjű mentés: betöltési idő aránya ≤ 3, egyik sem fagy, érvényes állapot', () => {
  const nyers = n => JSON.stringify({ ...S.ujAllas(1), szemet: 'x'.repeat(n) });
  aranyos(() => betolt(nyers(1_000_000), { ujMag: 1 }), () => betolt(nyers(2_000_000), { ujMag: 1 }), 'SER-14');
  is(betolt(nyers(2_000_000), { ujMag: 1 }).forras, 'uj');
});

Deno.test('TEL-08 – 1000, majd 2000 feladvány generálása típusonként: arány ≤ 3', () => {
  for (const [tipus, M] of Object.entries(TIPUSOK)) {
    const gen = n => () => { for (let i = 0; i < n; i++) M.general(mulberry32(i + 1), i % M.FOKOZATOK); };
    aranyos(gen(1000), gen(2000), tipus);
  }
});

Deno.test('MAK-09 – 20, majd 40 makett generálása: arány ≤ 3', () => {
  const gen = n => () => { for (let i = 0; i < n; i++) makett(1 + (i % 6), i); };
  aranyos(gen(20), gen(40), 'MAK-09');
});
