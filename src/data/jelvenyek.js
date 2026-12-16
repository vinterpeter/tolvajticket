// Jelvény-azonosítók (37): csak id-k, a nevek és feltételek az E4-ben kerülnek mellé. A sorrend rögzített (migráció, mentés).
export const FELADVANY_TIPUSOK = ['kulcsminta', 'szampar', 'aramkor', 'robot', 'allkep', 'fajlkereso', 'kodfejto', 'zoldhullam'];
const hat = elo => [1, 2, 3, 4, 5, 6].map(i => `${elo}-${i}`);

export const JELVENY_IDK = [...FELADVANY_TIPUSOK.flatMap(t => ['bronz', 'ezust', 'arany'].map(f => `${t}-${f}`)), ...hat('teljesitve'), ...hat('eszrevetlen'), 'finale'];

// Metaadat az id-k mellé: fajta, feladványnál tipus + fok (bronz|ezust|arany), helyszínnél helyszin (1…6). A szöveg az E6/E7-ben.
export const JELVENYEK = JELVENY_IDK.map(id => {
  let m;
  if ((m = id.match(/^(.+)-(bronz|ezust|arany)$/))) return { id, fajta: 'feladvany', tipus: m[1], fok: m[2] };
  if ((m = id.match(/^(teljesitve|eszrevetlen)-([1-6])$/))) return { id, fajta: m[1], helyszin: Number(m[2]) };
  return { id, fajta: 'finale' };
});
