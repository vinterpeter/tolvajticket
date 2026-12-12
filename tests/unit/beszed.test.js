// Felolvasás előkészítése: mondatokra bontás, kulcs, kiejtés.
import { deepStrictEqual as eq, strictEqual as is } from 'node:assert/strict';
import { mondatokra, kulcs, kiejtes } from '../../src/beszed.js';

Deno.test('mondatokra – a sorszám utáni pont nem mondatvég', () => {
  eq(mondatokra('Elérted a 3. szintet. Új munkák nyíltak meg!'), ['Elérted a 3. szintet.', 'Új munkák nyíltak meg!']);
  eq(mondatokra('Siker! Megkaptad: 2 000 Ft és 10 hírnév.'), ['Siker!', 'Megkaptad: 2 000 Ft és 10 hírnév.']);
  eq(mondatokra('3. szint. 5 000 Ft. 10 hírnév.'), ['3. szint.', '5 000 Ft.', '10 hírnév.']);
  eq(mondatokra('Melyik kép az igazi? Keresd!'), ['Melyik kép az igazi?', 'Keresd!']);
  eq(mondatokra('  '), []);
});

Deno.test('kulcs – egységes szóköz (nem törő is), mondatvégi írásjel', () => {
  is(kulcs('Kell: Jelzavaró – a boltban 10 000 Ft'), 'Kell: Jelzavaró – a boltban 10 000 Ft.');
  is(kulcs('Kész: Zár!'), 'Kész: Zár!');
});

Deno.test('kiejtés – ezres tagolás nélkül, forint, gondolatjel helyett vessző', () => {
  is(kiejtes('Kell: Jelzavaró – a boltban 10 000 Ft.'), 'Kell: Jelzavaró, a boltban 10000 forint.');
  is(kiejtes('Megkaptad: 200 000 Ft és 80 hírnév.'), 'Megkaptad: 200000 forint és 80 hírnév.');
  is(kiejtes('A 3-as kamera.'), 'A 3-as kamera.');
});
