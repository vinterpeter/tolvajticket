// Előre felvett felolvasás (Péter döntése, 2026-12-12): a játék minden kimondott mondatát felveszi a macOS
// „Tünde (Premium)” hangjával, MP3-ba tömöríti (web/hang/), és megírja a kulcs → fájl indexet (src/hang-index.js).
// Futtatás (Macen): deno run --allow-read --allow-write --allow-run tools/hang/felvesz.js
// Csak az új vagy megváltozott mondatokat veszi fel; a már nem használt fájlokat törli.
import { SZ } from '../../src/szovegek.js';
import { TICKETEK } from '../../src/data/tickets.js';
import { HELYSZINEK } from '../../src/data/helyszinek.js';
import { TETEL } from '../../src/data/shop.js';
import { jutalom } from '../../src/state.js';
import { TIPUSOK } from '../../src/puzzles/index.js';
import { mulberry32, hashSzoveg } from '../../src/lib/rng.js';
import { mondatokra, kulcs, kiejtes } from '../../src/beszed.js';

const HANG = 'Tünde (Premium)', TEMPO = 165, MAPPA = 'web/hang', MINTA = 20000;
const mondatok = new Set();
const add = szoveg => { for (const m of mondatokra(szoveg)) mondatok.add(kulcs(m)); };

for (const v of Object.values(SZ)) if (typeof v === 'string') add(v);
const pontNevek = new Set(Object.values(HELYSZINEK).flatMap(h => h.pontok.map(p => p.nev)));
for (const n of [...pontNevek, 'pont']) { add(SZ.pontKesz(n)); add(SZ.marKesz(n)); add(SZ.elobb(n)); add(SZ.menekules(n)); add(SZ.helyszin('X', n, false)); }
add(SZ.helyszin('X', '', true));
for (const t of Object.values(TETEL)) { add(SZ.vasarolt(t.nev)); if (t.fajta === 'eszkoz') add(SZ.kell(t.nev, t.ar)); }
for (let fok = 1; fok <= 6; fok++) for (const ujra of [false, true]) for (const r of [false, true]) add(SZ.siker(jutalom(fok, ujra, r), r));
for (let n = 1; n <= 6; n++) { add(SZ.szintlepes(n)); add(`${n}. szint.`); }
for (const t of TICKETEK) add(SZ.ticket(t));
for (const [, M] of Object.entries(TIPUSOK)) for (let fok = 0; fok < M.FOKOZATOK; fok++) for (let m = 1; m <= MINTA; m++) {
  const f = M.general(mulberry32(m * 31 + fok), fok, { lampaIdo: 1.3 });
  add(f.utmutato); for (const ny of f.nyomok ?? []) add(ny.szoveg);
}
mondatok.delete('X.');
console.log(`mondatok: ${mondatok.size}`);

await Deno.mkdir(MAPPA, { recursive: true });
const index = {}, kell = [];
for (const m of [...mondatok].sort()) {
  const nev = hashSzoveg(`${HANG}|${TEMPO}|${kiejtes(m)}`).toString(36);
  index[m] = nev;
  try { await Deno.stat(`${MAPPA}/${nev}.mp3`); } catch { kell.push([m, nev]); }
}
console.log(`felveendő: ${kell.length}`);
const futtat = async (cmd, args) => { const r = await new Deno.Command(cmd, { args, stdout: 'null', stderr: 'piped' }).output(); if (!r.success) throw new Error(`${cmd}: ${new TextDecoder().decode(r.stderr)}`); };
let kesz = 0;
async function munkas() {
  while (kell.length) {
    const [m, nev] = kell.pop();
    const aiff = `/tmp/tt-hang-${nev}.aiff`;
    await futtat('say', ['-v', HANG, '-r', String(TEMPO), '-o', aiff, kiejtes(m)]);
    await futtat('ffmpeg', ['-y', '-loglevel', 'error', '-i', aiff, '-af',
      'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,apad=pad_dur=0.12',
      '-ac', '1', '-ar', '22050', '-b:a', '24k', `${MAPPA}/${nev}.mp3`]);
    await Deno.remove(aiff);
    if (++kesz % 50 === 0) console.log(`  ${kesz}…`);
  }
}
await Promise.all(Array.from({ length: 6 }, munkas));
const hasznalt = new Set(Object.values(index).map(n => `${n}.mp3`));
for await (const e of Deno.readDir(MAPPA)) if (!hasznalt.has(e.name)) await Deno.remove(`${MAPPA}/${e.name}`);
await Deno.writeTextFile('src/hang-index.js', `// Generálta: tools/hang/felvesz.js – ne szerkeszd kézzel.\n// Mondat (kulcs) → előre felvett hangfájl (web/hang/<név>.mp3), hang: ${HANG}, tempó: ${TEMPO}.\nexport const HANG_INDEX = ${JSON.stringify(index, null, 0)};\n`);
console.log('kész');
