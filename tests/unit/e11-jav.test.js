// E11 kódreview (review-kod-E11-1.md) S3: az Adatok törlése és a függő „Új csillag” elem – reprodukáló tesztek.
import { deepStrictEqual as eq, strictEqual as is } from 'node:assert/strict';
import { allasN, jatekH, K } from './_e6.js';

const csillagok = fugg => fugg.filter(x => x.t === 'csillagok');

Deno.test('E11-JAV-1: két fül – a másik fül haladás-írása után is eldobja az Adatok törlése a függő `csillagok` elemet', async () => {
  const h = await jatekH({ allas: allasN({ fugg: [{ t: 'csillagok', ids: ['kulcsminta'] }] }) });
  const b = h.ablak();
  is(b.j.elfogad('TT-101').hiba, undefined);        // B ír a haladás-kulcsba; A még nem frissített
  is(h.j.torolAdatok(), true);
  eq(csillagok(h.allas().fugg), []);
  eq(h.allas().munka?.ticket, 'TT-101', 'a B fül írása megmarad');
});

Deno.test('E11-JAV-2: ha az adatkulcs nem írható (újabb verzió), az Adatok törlése a függő `csillagok` elemet sem dobja el', async () => {
  const h = await jatekH({ allas: allasN({ fugg: [{ t: 'csillagok', ids: ['kulcsminta'] }] }) });
  h.st.setItem(K.ADAT, JSON.stringify({ v: 99 }));
  const c = h.ablak();
  is(c.j.torolAdatok(), false);
  eq(csillagok(h.allas().fugg), [{ t: 'csillagok', ids: ['kulcsminta'] }]);
});
