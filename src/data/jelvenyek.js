// Jelvény-azonosítók (37): csak id-k, a nevek és feltételek az E4-ben kerülnek mellé. A sorrend rögzített (migráció, mentés).
export const FELADVANY_TIPUSOK = ['kulcsminta', 'szampar', 'aramkor', 'robot', 'allkep', 'fajlkereso', 'kodfejto', 'zoldhullam'];
const hat = elo => [1, 2, 3, 4, 5, 6].map(i => `${elo}-${i}`);

export const JELVENY_IDK = [...FELADVANY_TIPUSOK.flatMap(t => ['bronz', 'ezust', 'arany'].map(f => `${t}-${f}`)), ...hat('teljesitve'), ...hat('eszrevetlen'), 'finale'];
