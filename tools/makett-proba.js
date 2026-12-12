// Makett-próbaoldal: fok és mag választó, pontgombok, hatás / riasztás / menekülés kipróbálása, renderer.info kiírása.
// Helyi szerverrel a kódmappát kiszolgálva: http://localhost:<port>/tools/makett-proba.html
import { general } from '../src/sites/gen.js';
import { keszitMakett, keszitTolvajElonezet } from '../src/sites/render.js';
import { HELYSZINEK } from '../src/data/helyszinek.js';
import { RUHAK } from '../src/data/shop.js';

const $ = id => document.getElementById(id);
const naplo = s => { $('naplo').textContent = s; };
let fok = 1, mag = 1, ruha = 'kapucnis', riaszt = false, szunet = false, lista = [];

const makett = keszitMakett($('makett'), { onPont: i => naplo(`Pont érintve: ${i} (${lista[i]?.nev})`) });
const elonezet = keszitTolvajElonezet($('elonezet'));

// Mintaállapot: az első pont nyitott, a többi zárt (sorrend), a kötelező eszközös pont zárt eszköz miatt.
function kezdoLista() {
  return HELYSZINEK[fok].pontok.map((p, i) => ({
    id: p.id, nev: p.nev, kell: p.alap ?? null,
    allapot: i === 0 ? 'nyitott' : 'zart',
    ok: i === 0 ? null : p.eszkozFajta === 'kotelezo' ? 'eszkoz' : 'sorrend',
  }));
}

function betolt(f = fok, m = mag) {
  fok = f; mag = m; riaszt = false;
  const leiro = general(fok, mag);
  makett.betolt(leiro, { ruha });
  lista = kezdoLista();
  makett.pontok(lista);
  gombAllapot();
  naplo(`${HELYSZINEK[fok].nev} · mag ${mag} · ${leiro.sablon}${leiro.tukor ? ' (tükrözve)' : ''} · ${leiro.idoszak}`);
  return leiro;
}

// A következő nem kész, nem menekülő pont teljesítése: hatás + állapotfrissítés.
async function hatasKov() {
  const i = lista.findIndex(p => p.allapot !== 'kesz' && p.id !== 'menekules' && p.id !== 'elhajtas');
  if (i < 0) return null;
  const id = lista[i].id;
  lista[i] = { ...lista[i], allapot: 'kesz', ok: null };
  const k = lista.findIndex(p => p.allapot !== 'kesz');
  if (k >= 0) lista[k] = { ...lista[k], allapot: 'nyitott', ok: null };
  makett.pontok(lista);
  await makett.hatas(id);
  return id;
}

function gomb(szulo, felirat, f, attr = {}) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'tt-gomb tt-gomb-masod'; b.textContent = felirat;
  for (const k in attr) b.setAttribute(k, attr[k]);
  b.addEventListener('click', f);
  $(szulo).appendChild(b);
  return b;
}
const fokGombok = [1, 2, 3, 4, 5, 6].map(f => gomb('fokok', String(f), () => betolt(f, mag), { 'data-fok': f }));
const magKiir = gomb('magok', '', () => {});
magKiir.disabled = true;
gomb('magok', '−', () => betolt(fok, Math.max(0, mag - 1)));
gomb('magok', '+', () => betolt(fok, mag + 1));
gomb('muveletek', 'Hatás', () => hatasKov(), { id: 'g-hatas' });
const riasztGomb = gomb('muveletek', 'Riasztás', () => { riaszt = !riaszt; makett.riasztas(riaszt); gombAllapot(); }, { id: 'g-riaszt' });
gomb('muveletek', 'Menekülés', async () => { naplo('Menekülés…'); await makett.menekules({ riasztas: riaszt }); naplo('Menekülés vége.'); }, { id: 'g-menekules' });
const szunetGomb = gomb('muveletek', 'Szünet', () => { szunet = !szunet; makett.szunet(szunet); gombAllapot(); }, { id: 'g-szunet' });
gomb('muveletek', 'Kontextus', () => {
  const gl = $('makett').querySelector('canvas').getContext('webgl2');
  const ext = gl?.getExtension('WEBGL_lose_context');
  if (!ext) return naplo('Nincs WEBGL_lose_context.');
  ext.loseContext();
  naplo('Kontextus elveszett, 1 mp múlva vissza.');
  setTimeout(() => { ext.restoreContext(); naplo('Kontextus visszaállt.'); }, 1000);
}, { id: 'g-kontextus' });
const ruhaGombok = RUHAK.map(r => gomb('ruhak', r.nev, () => { ruha = r.id; elonezet.ruha(ruha); betolt(); }, { 'data-ruha': r.id }));

function gombAllapot() {
  fokGombok.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === fok)));
  ruhaGombok.forEach((b, i) => b.setAttribute('aria-pressed', String(RUHAK[i].id === ruha)));
  riasztGomb.setAttribute('aria-pressed', String(riaszt));
  szunetGomb.setAttribute('aria-pressed', String(szunet));
  magKiir.textContent = String(mag);
}

setInterval(() => {
  const s = makett.stat();
  $('stat').textContent = `${s.haromszog.toLocaleString('hu-HU')} háromszög · ${s.hivas} rajzolási hívás`;
}, 500);

window.__proba = { betolt, hatasKov, makett, elonezet, stat: () => makett.stat(), lista: () => lista };
betolt(1, 1);
