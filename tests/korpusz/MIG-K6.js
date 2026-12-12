// MIG-K6: a MIG-K2 sérült alakjai (a régi SER-01…16 mintái), kódból generálva (a 300 KB-os szemét nincs a repóban).
// Egy elem = egy módosítás a K2-ből; a munka-mezős két eset a K2 `munka: null` helyére érvényes munkát tesz alapul.
const K2 = Deno.readTextFileSync(new URL('./MIG-K2.json', import.meta.url));
const MUNKA = { ticket: 'TT-101', mag: 5, kesz: 0, gyanu: 10, pontHibak: 0, konnyites: 0, nyitas: 1, ujragen: 0, proba: 1 };
const modosit = f => { const o = JSON.parse(K2); f(o); return JSON.stringify(o); };

export const K6 = () => [
  ['hibás JSON', '{{{'],
  ['üres szöveg', ''],
  ['null', 'null'],
  ['tömb', '[]'],
  ['szám', '42'],
  ['v hiányzik', modosit(o => { delete o.v; })],
  ['v: 0', modosit(o => { o.v = 0; })],
  ['v: "1" (szöveg)', modosit(o => { o.v = '1'; })],
  ['penz -500', modosit(o => { o.penz = -500; })],
  ['keszek ismeretlen elemekkel', modosit(o => { o.keszek = ['TT-999', 'TT-101', 'lopott', 42]; })],
  ['ismeretlen eszköz', modosit(o => { o.eszkozok = ['ufo-ágyú']; })],
  ['meg nem vett felvett ruha', modosit(o => { o.ruha = 'takarito'; })],
  ['gyanu 150', modosit(o => { o.munka = { ...MUNKA, gyanu: 150 }; })],
  ['munka.mag hiányzik', modosit(o => { const { mag, ...m } = MUNKA; o.munka = m; })],
  ['ismeretlen felső mező', modosit(o => { o.szint = 6; })],
  ['__proto__ mező', '{"__proto__":{"penz":999999}}'],
  ['300 KB-os szemétmező', modosit(o => { o.szemet = 'x'.repeat(300 * 1024); })],
].map(([nev, nyers]) => ({ nev, nyers }));
