// E12 – a ruhatár 2D tartaléka minden boltbeli ruhához tud rajzolni (a DOM-os rajzolást az e2e/e12-felulet.mjs ellenőrzi).
import { ok } from 'node:assert/strict';
import { RUHA_SZIN } from '../../src/ui/ruha-rajz.js';
import { RUHAK } from '../../src/data/shop.js';

Deno.test('E12 – minden ruhához van 2D paletta', () => {
  for (const r of RUHAK) {
    const p = RUHA_SZIN[r.id];
    ok(p, `nincs 2D paletta: ${r.id}`);
    for (const k of ['test', 'kar', 'lab', 'cipo', 'kez']) ok(/^#[0-9a-f]{6}$/i.test(p[k]), `${r.id}.${k}`);
  }
});
