// A helyszín-makett three.js-héja (terv 6. és 9. pont, terv-felulet.md): a tiszta leíróból (gen.js) low-poly
// terepasztalt épít, a pontokra HTML-gombokat tesz, megmutatja a pontok hatását, a riasztást és a menekülést.
// Teljesítménykeret (iPad mini): ≤ 60 000 háromszög, ≤ 120 rajzolási hívás – a statikus részek egyetlen csúcsszínes
// geometriába olvadnak, az ismétlődő mozgó elemek (járókelők) InstancedMesh-ek, textúra nincs.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { kameraIllesztes } from './kamera.js';
import { mulberry32 } from '../lib/rng.js';
import { tolvaj } from '../thief.js';
import { GEO, Gyujto, szinesAnyag, felszabadit, arnyal } from './epito.js';
import { ruhaRajz } from '../ui/ruha-rajz.js';

const FOK = Math.PI / 180;
const SZEL = 21.6;                 // az asztal széle: ezen túl a járművek nem látszanak
const FELULET = new Set(['ut', 'jarda', 'padlo', 'aszfalt', 'burkolat', 'zebra', 'parkolovonal']);
const LAPOS = new Set([...FELULET, 'kijarat', 'alacsony-fal']);
const TERMEK = ['#e63946', '#f4a261', '#2a9d8f', '#457b9d', '#ffd166', '#8ecae6', '#e76f51', '#90be6d', '#c77dff'];
const ZOLDEK = ['#5aa845', '#4f9a3c', '#6dbb4f', '#3f8f3a'];
const TETOK = ['#b5523b', '#9a5b3c', '#6d6875', '#c0583f', '#7a4e3a'];
const MENEKULO = new Set(['menekules', 'elhajtas']);
const ease = k => 1 - (1 - k) ** 3;
const valaszt = (R, t) => t[Math.floor(R() * t.length)];

// ---------------------------------------------------------------- stílus (pontgombok, riasztás-réteg)
const STILUS = `
.tt-makett-reteg { position:absolute; inset:0; overflow:hidden; pointer-events:none; z-index:2; }
.tt-makett-riaszt { position:absolute; inset:0; pointer-events:none; opacity:0; z-index:1;
  background: radial-gradient(ellipse at center, rgba(217,52,43,0) 45%, rgba(217,52,43,.55) 100%); transition: opacity .3s; }
.tt-makett-riaszt.be { animation: tt-riaszt-pulz .7s ease-in-out infinite alternate; }
@keyframes tt-riaszt-pulz { from { opacity:.25 } to { opacity:1 } }
.tt-pont { position:absolute; left:0; top:0; width:64px; display:flex; flex-direction:column; align-items:center; will-change:transform; }
.tt-pont[hidden] { display:none; }
.tt-pontgomb { width:60px; height:60px; min-width:56px; min-height:56px; padding:0; margin:0; border-radius:50%;
  border:4px solid var(--tinta,#151515); box-shadow:3px 3px 0 var(--tinta,#151515); display:grid; place-items:center;
  pointer-events:auto; cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent; user-select:none; }
.tt-pontgomb svg { width:32px; height:32px; display:block; pointer-events:none; }
.tt-pontgomb:active { transform: translate(2px,2px); box-shadow:1px 1px 0 var(--tinta,#151515); }
.tt-pont[data-allapot="nyitott"] .tt-pontgomb { background:var(--piros,#D9342B); animation: tt-pont-pulz 1.1s ease-out infinite; }
/* kész: a gomb (érintési felület) marad, de átlátszó, hogy a pont hatása látsszon; a pipa a sarokban */
.tt-pont[data-allapot="kesz"] .tt-pontgomb { background:transparent; border-color:transparent; box-shadow:none; }
.tt-pont[data-allapot="kesz"] .tt-pontgomb svg { width:34px; height:34px; transform:translate(16px,-16px); }
.tt-pont[data-allapot="kesz"] .tt-pontfelirat { background:var(--ok-h,#C9F2D6); color:var(--ok-t,#0F3D22); }
.tt-pont[data-allapot="zart"] .tt-pontgomb { background:var(--zart-h,#E6E1D4); border-style:dashed; border-color:#5b574d; box-shadow:none; }
.tt-pont[data-ok="eszkoz"] .tt-pontgomb { border:5px solid var(--piros,#D9342B); border-style:solid; }
@keyframes tt-pont-pulz { 0% { box-shadow:0 0 0 0 rgba(217,52,43,.75), 3px 3px 0 #151515; transform:scale(1); }
  60% { box-shadow:0 0 0 18px rgba(217,52,43,0), 3px 3px 0 #151515; transform:scale(1.08); }
  100% { box-shadow:0 0 0 0 rgba(217,52,43,0), 3px 3px 0 #151515; transform:scale(1); } }
@media (prefers-reduced-motion: reduce) { .tt-pont[data-allapot="nyitott"] .tt-pontgomb, .tt-makett-riaszt.be { animation:none; } .tt-makett-riaszt.be { opacity:.8; } }
.tt-pontfelirat { margin-top:5px; padding:2px 8px; background:#fff; color:var(--tinta,#151515); border:2px solid var(--tinta,#151515);
  border-radius:6px; font: 700 14px/1.25 var(--szoveg, 'Lexend', system-ui, sans-serif); white-space:nowrap; box-shadow:2px 2px 0 var(--tinta,#151515); }
.tt-pont[data-allapot="zart"] .tt-pontfelirat { background:var(--zart-h,#E6E1D4); }
`;
function stilusBe() {
  if (document.getElementById('tt-makett-stilus')) return;
  const s = document.createElement('style');
  s.id = 'tt-makett-stilus';
  s.textContent = STILUS;
  document.head.appendChild(s);
}

// SVG-ikonok (createElementNS, szöveg nélkül).
const SVGNS = 'http://www.w3.org/2000/svg';
function ikon(fajta) {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const el = (tag, attr) => { const e = document.createElementNS(SVGNS, tag); for (const k in attr) e.setAttribute(k, attr[k]); svg.appendChild(e); };
  const vonal = (d, szin, w) => el('path', { d, fill: 'none', stroke: szin, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  if (fajta === 'felkialto') { vonal('M12 4.5v9', '#fff', 4); el('circle', { cx: 12, cy: 19, r: 2.4, fill: '#fff' }); }
  else if (fajta === 'nyil') vonal('M4.5 12h13M12.5 6l6 6-6 6', '#fff', 3.6);
  else if (fajta === 'pipa') { el('circle', { cx: 12, cy: 12, r: 10.5, fill: '#3CB563', stroke: '#151515', 'stroke-width': 2 }); vonal('M7 12.5l3.5 3.5L17.5 8', '#fff', 3.4); }
  else { el('rect', { x: 5, y: 10.5, width: 14, height: 10, rx: 2, fill: '#2E2B25' }); vonal('M8.3 10.5V8a3.7 3.7 0 0 1 7.4 0v2.5', '#2E2B25', 2.6); el('circle', { cx: 12, cy: 15.5, r: 1.6, fill: '#E6E1D4' }); }
  return svg;
}

// ---------------------------------------------------------------- járművek
// Autó helyi koordinátákban: előre = +x, hossz 4 m, szélesség 1,8 m. Visszaad: { cs, ajto, fenyBe(be), gpsKi(), rendor }.
function epitAuto(szin, { fajta = 'atlag', cel = false, gps = false, ajtoOldal = 0, rendor = false, ejjel = false } = {}) {
  const cs = new THREE.Group();
  const G = new Gyujto(), F = new Gyujto();
  const uveg = '#a9d6ef', sport = fajta === 'sport';
  for (const x of [-1.25, 1.25]) for (const z of [-0.8, 0.8]) {
    G.add(GEO.hengerK, '#202024', [x, 0.34, z], [0.68, 0.26, 0.68], [Math.PI / 2, 0, 0]);
    G.add(GEO.hengerK, '#c9ccd2', [x, 0.34, z * 1.02], [0.32, 0.26, 0.32], [Math.PI / 2, 0, 0]);
  }
  G.doboz(0, 0.2, 0, 4, 0.52, 1.8, szin);
  const kabH = sport ? 0.4 : 0.5, kabX = sport ? -0.35 : -0.25;
  G.doboz(kabX, 0.72, 0, 2.2, kabH, 1.6, uveg);
  G.doboz(kabX, 0.72 + kabH, 0, 2.3, 0.1, 1.66, szin);
  for (const dx of [-1.05, 1.05]) for (const z of [-0.78, 0.78]) G.doboz(kabX + dx, 0.72, z, 0.1, kabH, 0.1, szin);
  G.doboz(2.03, 0.22, 0, 0.12, 0.24, 1.82, '#5b5f66');
  G.doboz(-2.03, 0.22, 0, 0.12, 0.24, 1.82, '#5b5f66');
  if (sport) for (const z of [-0.18, 0.18]) G.doboz(0.9, 0.72, z, 2.2, 0.012, 0.16, '#ffffff');
  if (fajta === 'regi') { G.doboz(1.2, 0.5, 0.905, 0.4, 0.15, 0.02, '#a0522d'); G.doboz(-1.4, 0.35, -0.905, 0.3, 0.12, 0.02, '#a0522d'); G.doboz(1.4, 0.72, 0.4, 0.3, 0.012, 0.25, '#a0522d'); }
  if (rendor) {
    G.doboz(0, 0.36, 0, 4.02, 0.16, 1.82, '#1d4ed8');
    G.doboz(kabX, 1.32, 0, 0.36, 0.1, 1.1, '#222222');
  }
  const lampak = (Gy) => {
    for (const z of [-0.6, 0.6]) { Gy.doboz(2.0, 0.44, z, 0.08, 0.16, 0.36, '#fff6c8'); Gy.doboz(-2.0, 0.44, z, 0.08, 0.16, 0.3, '#ff3b30'); }
  };
  const ki = { cs };
  if (cel) {
    lampak(F);
    const fenyAnyag = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x8a8a8a });
    cs.add(F.mesh(fenyAnyag, { arnyek: false }));
    const nyalab = new THREE.Mesh(new THREE.ConeGeometry(1.3, 5, 10, 1, true).rotateZ(Math.PI / 2).translate(4.6, 0.3, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff1a0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    nyalab.visible = false;
    cs.add(nyalab);
    ki.fenyBe = be => { fenyAnyag.color.set(be ? 0xffffff : 0x8a8a8a); nyalab.visible = be && ejjel; }; // fénycsóva csak este
  } else lampak(G);
  cs.add(G.mesh(szinesAnyag()));
  if (cel && ajtoOldal) {
    const D = new Gyujto();
    D.doboz(-0.575, 0.22, 0, 1.15, 0.48, 0.06, szin);
    D.doboz(-0.6, 0.73, 0, 1.0, kabH - 0.08, 0.05, uveg);
    D.doboz(-0.25, 0.55, ajtoOldal * 0.04, 0.2, 0.05, 0.04, '#2b2b2b');
    const pivot = new THREE.Group();
    pivot.position.set(0.55, 0, ajtoOldal * 0.93);
    pivot.add(D.mesh(szinesAnyag(), { arnyek: false }));
    cs.add(pivot);
    ki.ajto = k => { pivot.rotation.y = ajtoOldal * 1.15 * k; };
  }
  if (gps) {
    const B = new Gyujto();
    B.doboz(-1.55, 0.72, 0, 0.36, 0.12, 0.26, '#1e1e24');
    B.add(GEO.hengerK, '#888', [-1.55, 0.95, 0.08], [0.03, 0.3, 0.03]);
    cs.add(B.mesh(szinesAnyag(), { arnyek: false }));
    const lampaAnyag = new THREE.MeshBasicMaterial({ color: 0x33ff66 });
    const lampa = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), lampaAnyag);
    lampa.position.set(-1.55, 0.88, -0.05);
    cs.add(lampa);
    ki.gpsLampa = lampaAnyag;
  }
  if (rendor) {
    const piros = new THREE.MeshBasicMaterial({ color: 0xff2a2a }), kek = new THREE.MeshBasicMaterial({ color: 0x2a6bff });
    const g = new THREE.BoxGeometry(0.3, 0.14, 0.4);
    const p = new THREE.Mesh(g, piros), k = new THREE.Mesh(g.clone(), kek);
    p.position.set(kabX, 1.49, 0.3); k.position.set(kabX, 1.49, -0.3);
    cs.add(p, k);
    ki.villog = t => { const a = Math.floor(t * 8) % 2; piros.color.set(a ? 0xff2a2a : 0x551010); kek.color.set(a ? 0x10204f : 0x2a6bff); };
  }
  return ki;
}

// ---------------------------------------------------------------- a világ felépítése egy leíróból
function epitVilag(L, ruha) {
  const cs = new THREE.Group();
  const R = mulberry32((L.mag * 7919 + L.fok * 104729) >>> 0);
  const ejjel = L.idoszak === 'este';
  const S = new Gyujto(), ABLAK = new Gyujto(), UVEG = new Gyujto(), IZZO = new Gyujto(), FOLT = new Gyujto();
  const LAMPA = { p: new Gyujto(), s: new Gyujto(), z: new Gyujto() };
  const anim = [], tweenek = [], hatasok = {}, mozgoAutok = [], autok = [];
  const tween = (hossz, f, azonnal) => {
    if (azonnal) { f(1); return Promise.resolve(); }
    return new Promise(r => tweenek.push({ t0: null, hossz, f, r }));
  };
  const add = o => { cs.add(o); return o; };
  const uvegAnyag = new THREE.MeshStandardMaterial({ color: 0xcdeeff, transparent: true, opacity: 0.32, roughness: 0.1, depthWrite: false });

  const talajY = (x, z) => {
    let y = 0;
    for (const b of L.berendezes) if (FELULET.has(b.tipus) && Math.abs(x - b.x) <= b.w / 2 && Math.abs(z - b.z) <= b.d / 2) y = Math.max(y, b.h);
    return y;
  };
  const pont = id => L.pontok.find(p => p.id === id);
  const celauto = L.autok.find(a => a.cel) ?? null;
  const falak = L.epuletek.filter(e => e.tipus === 'fal');
  const hatsoFal = falak.find(e => e.w > e.d) ?? null;
  const belso = !!hatsoFal;
  const padloSzin = { 4: ['#e9d3a8', '#d9bd8c'], 5: ['#f6dfe6', '#eac3cf'], 6: ['#e8e4dc', '#cfc8ba'] }[L.fok] ?? ['#e9d3a8', '#d9bd8c'];

  // ---- foglalt területek (díszítéshez, a tolvaj helyéhez)
  const foglalt = [];
  for (const e of L.epuletek) foglalt.push({ x: e.x, z: e.z, w: e.w, d: e.d });
  for (const b of L.berendezes) if (!LAPOS.has(b.tipus)) foglalt.push({ x: b.x, z: b.z, w: Math.max(b.w, 0.8), d: Math.max(b.d, 0.8) });
  for (const a of L.autok) { const v = Math.abs(Math.sin(a.irany * FOK)) > 0.5; foglalt.push({ x: a.x, z: a.z, w: v ? 2 : 4.3, d: v ? 4.3 : 2 }); }
  const szabad = (x, z, r) => foglalt.every(f => Math.abs(x - f.x) > f.w / 2 + r || Math.abs(z - f.z) > f.d / 2 + r);

  // ---- terepasztal: asztallap, fű
  S.doboz(0, -0.95, 0, 46, 0.9, 46, '#b07a4a');          // asztallap (teteje a fű alatt, hogy ne villogjon)
  S.doboz(0, -0.95, 0, 46.6, 0.25, 46.6, '#8a5a34');
  S.doboz(0, -0.05, 0, 44, 0.05, 44, L.szinek.talaj);

  // ---- berendezés
  const ajtok = L.berendezes.filter(b => b.tipus === 'ajto' && !(celauto && Math.hypot(b.x - celauto.x, b.z - celauto.z) < 2.8));
  const lokalis = b => {
    const hx = b.w >= b.d;
    return {
      H: hx ? b.w : b.d, M: hx ? b.d : b.w,
      dl: (G, u, y, v, lu, h, lv, szin) => hx ? G.doboz(b.x + u, y, b.z + v, lu, h, lv, szin) : G.doboz(b.x + v, y, b.z + u, lv, h, lu, szin),
      pl: (G, geo, szin, u, y, v, s) => G.add(geo, szin, hx ? [b.x + u, y, b.z + v] : [b.x + v, y, b.z + u], s),
    };
  };
  const utak = L.berendezes.filter(b => b.tipus === 'ut');
  for (const b of L.berendezes) {
    if (b.pont) continue;
    const { x, z, w, d, h } = b;
    switch (b.tipus) {
      case 'ut': {
        S.doboz(x, 0, z, w, h, d, '#4a4e57');
        const hx = w >= d, hossz = hx ? w : d;
        for (let u = -hossz / 2 + 1; u < hossz / 2 - 0.5; u += 3) {
          const px = hx ? x + u : x, pz = hx ? z : z + u;
          if (utak.some(o => o !== b && (o.w >= o.d) !== hx && Math.abs(px - o.x) < o.w / 2 + 0.5 && Math.abs(pz - o.z) < o.d / 2 + 0.5)) continue;
          S.doboz(px, h, pz, hx ? 1.4 : 0.16, 0.012, hx ? 0.16 : 1.4, '#f1ecd2');
        }
        break;
      }
      case 'jarda': {
        S.doboz(x, 0, z, w, h, d, '#cfc9bc');
        const hx = w >= d;
        for (const o of [-1, 1]) hx ? S.doboz(x, 0, z + o * (d / 2 - 0.08), w, h + 0.015, 0.16, '#a9a296') : S.doboz(x + o * (w / 2 - 0.08), 0, z, 0.16, h + 0.015, d, '#a9a296');
        break;
      }
      case 'zebra': {
        const hx = w >= d;
        for (let u = -(hx ? w : d) / 2 + 0.45; u < (hx ? w : d) / 2 - 0.2; u += 0.85) hx ? S.doboz(x + u, h, z, 0.45, 0.012, d, '#f4f4f0') : S.doboz(x, h, z + u, w, 0.012, 0.45, '#f4f4f0');
        break;
      }
      case 'aszfalt': S.doboz(x, 0, z, w, h, d, '#5d616a'); break;
      case 'parkolovonal':
        for (let u = -w / 2; u <= w / 2 + 0.01; u += 4) S.doboz(x + u, h, z, 0.12, 0.012, d, '#f4f4f0');
        break;
      case 'burkolat': {
        S.doboz(x, 0, z, w, h, d, '#e6d7b8');
        for (let i = 0; i < Math.floor(w / 2); i++) for (let j = 0; j < Math.floor(d / 2); j++) if ((i + j) % 2 === 0)
          S.add(GEO.lap, '#d5c29c', [x - w / 2 + 1 + i * 2, h + 0.004, z - d / 2 + 1 + j * 2], [1.9, 1, 1.9]);
        break;
      }
      case 'padlo': {
        S.doboz(x, 0, z, w, h, d, padloSzin[0]);
        for (let i = 0; i < Math.floor(w); i++) for (let j = 0; j < Math.floor(d); j++) if ((i + j) % 2 === 0)
          S.add(GEO.lap, padloSzin[1], [x - w / 2 + 0.5 + i, h + 0.004, z - d / 2 + 0.5 + j], [1, 1, 1]);
        break;
      }
      case 'alacsony-fal': {
        const szin = falak[0]?.szin ?? '#f4e3c1';
        const vagas = ajtok.filter(a => Math.abs(a.z - z) < 0.8).map(a => [a.x - 0.6, a.x + 0.6]).sort((a, c) => a[0] - c[0]);
        let x0 = x - w / 2;
        for (const [a, c] of [...vagas, [x + w / 2, x + w / 2]]) {
          if (a - x0 > 0.05) { S.doboz((x0 + a) / 2, 0, z, a - x0, h, d, szin); S.doboz((x0 + a) / 2, h, z, a - x0 + 0.04, 0.08, d + 0.06, '#ffffff'); }
          x0 = Math.max(x0, c);
        }
        break;
      }
      case 'lampa': {
        S.add(GEO.henger8, '#59606b', [x, 0, z], [0.16, h, 0.16]);
        S.add(GEO.kup, '#3c424b', [x, h - 0.05, z], [0.5, 0.3, 0.5]);
        IZZO.add(GEO.gombKis, ejjel ? '#fff3b0' : '#eeeeee', [x, h - 0.12, z], [0.5, 0.36, 0.5]);
        if (ejjel) [1.6, 3, 4.4].forEach((r, i) => FOLT.add(GEO.kor, '#ffd27a', [x, talajY(x, z) + 0.022 + i * 0.002, z], [r, 1, r])); // lágy fényfolt
        break;
      }
      case 'jelzolampa': {
        S.add(GEO.henger8, '#59606b', [x, 0, z], [0.14, h, 0.14]);
        S.doboz(x, h - 0.95, z, 0.36, 0.95, 0.3, '#24272c');
        [['p', 0.2], ['s', 0.48], ['z', 0.76]].forEach(([k, dy]) => LAMPA[k].add(GEO.gombKis, '#ffffff', [x, h - dy, z + 0.16], [0.2, 0.2, 0.1]));
        break;
      }
      case 'fa': {
        S.add(GEO.henger8, '#8a5a3b', [x, 0, z], [0.32, 1.5, 0.32]);
        const c = valaszt(R, ZOLDEK);
        S.add(GEO.ikoza, c, [x, 2.2, z], [w * 1.15, h * 0.55, w * 1.15], [0, R() * 3, 0]);
        S.add(GEO.ikoza, arnyal(c, 1.15), [x + 0.2, 3.1, z - 0.1], [w * 0.75, h * 0.38, w * 0.75], [0, R() * 3, 0]);
        break;
      }
      case 'szokokut': {
        S.add(GEO.henger8, '#bdb6a6', [x, 0, z], [w, 0.55, w]);
        S.add(GEO.henger8, '#62c6ee', [x, 0.5, z], [w - 0.35, 0.06, w - 0.35]);
        S.add(GEO.henger8, '#bdb6a6', [x, 0.5, z], [0.45, 0.9, 0.45]);
        S.add(GEO.henger8, '#bdb6a6', [x, 1.35, z], [1.4, 0.15, 1.4]);
        S.add(GEO.ikoza, '#8fdcf7', [x, 1.75, z], [0.5, 0.6, 0.5]);
        break;
      }
      case 'pad': {
        const { dl, H: hl } = lokalis(b);
        dl(S, 0, 0.38, 0, hl, 0.08, 0.5, '#b07a4a');
        dl(S, 0, 0.5, -0.25, hl, 0.35, 0.07, '#9c6b3f');
        for (const u of [-hl / 2 + 0.2, hl / 2 - 0.2]) dl(S, u, 0, 0, 0.1, 0.4, 0.5, '#3c424b');
        break;
      }
      case 'bevasarlokocsi': {
        S.doboz(x, 0.35, z, 0.75, 0.5, 1.1, '#9fb4c7');
        S.doboz(x, 0.85, z + 0.6, 0.75, 0.06, 0.06, '#e63946');
        for (const dx of [-0.3, 0.3]) for (const dz of [-0.45, 0.45]) S.add(GEO.gombKis, '#222', [x + dx, 0.1, z + dz], [0.15, 0.15, 0.15]);
        S.doboz(x, 0.1, z, 0.6, 0.25, 0.08, '#9fb4c7');
        break;
      }
      case 'polc': {
        const { dl, H: hl, M: m } = lokalis(b), fa = '#a8744d';
        dl(S, 0, 0, 0, hl, 0.12, m, arnyal(fa, 0.8));
        dl(S, 0, 0, 0, hl, h, 0.06, fa);
        for (const u of [-hl / 2 + 0.03, hl / 2 - 0.03]) dl(S, u, 0, 0, 0.06, h, m, fa);
        const szintek = [0.12, h * 0.38, h * 0.7];
        for (const y of [...szintek.slice(1), h]) dl(S, 0, y - 0.04, 0, hl, 0.04, m, fa);
        for (const y of szintek) for (const v of [-m / 4, m / 4]) for (let u = -hl / 2 + 0.24; u < hl / 2 - 0.12; u += 0.31)
          dl(S, u, y, v, 0.2 + R() * 0.06, Math.min(0.18 + R() * 0.17, h * 0.28), m / 2 - 0.14, valaszt(R, TERMEK));
        break;
      }
      case 'hutopult': {
        const { dl, H: hl, M: m } = lokalis(b);
        dl(S, 0, 0, 0, hl, h * 0.8, m, '#f4f7fb');
        dl(S, 0, h * 0.8 - 0.02, 0, hl - 0.1, 0.03, m - 0.1, '#7fc8f8');
        for (let u = -hl / 2 + 0.25; u < hl / 2 - 0.1; u += 0.3) dl(S, u, h * 0.8, (R() - 0.5) * m * 0.4, 0.22, 0.1, 0.22, valaszt(R, ['#ffffff', '#ff8fab', '#8ecae6', '#ffd166']));
        dl(UVEG, 0, h * 0.8, 0, hl - 0.05, 0.25, m - 0.05, '#ffffff');
        break;
      }
      case 'gyumolcsstand': {
        const { dl, pl, H: hl, M: m } = lokalis(b);
        dl(S, 0, 0, 0, hl, h * 0.75, m, '#c58b55');
        for (let u = -hl / 2 + 0.3; u < hl / 2 - 0.2; u += 0.55) {
          dl(S, u, h * 0.75, 0, 0.5, 0.12, m - 0.2, '#d9a066');
          const c = valaszt(R, ['#e63946', '#ffb703', '#90be6d', '#fb8500']);
          for (let i = 0; i < 4; i++) pl(S, GEO.ikoza, c, u + (i % 2 - 0.5) * 0.2, h * 0.75 + 0.2, (Math.floor(i / 2) - 0.5) * 0.3, [0.18, 0.18, 0.18]);
        }
        break;
      }
      case 'valaszfal': {
        const szin = arnyal(falak[0]?.szin ?? '#f4e3c1', 0.9);
        S.doboz(x, 0, z, w, h, d, szin);
        S.doboz(x, h, z, w + 0.04, 0.06, d + 0.04, '#ffffff');
        break;
      }
      case 'dobozok': {
        for (let i = 0; i < 5; i++) S.doboz(x + (i % 3 - 1) * 0.62, Math.floor(i / 3) * 0.55, z + (R() - 0.5) * 0.4, 0.58, 0.55, 0.58, valaszt(R, ['#c8a165', '#b88b4a', '#d4b483']), R() * 0.4);
        break;
      }
      case 'vitrin': case 'kirakat': {
        const { dl, pl, H: hl, M: m } = lokalis(b), alj = b.tipus === 'kirakat' ? 0.55 : 0.85;
        dl(S, 0, 0, 0, hl, alj, m, '#5d4037');
        dl(S, 0, alj - 0.06, 0, hl + 0.04, 0.06, m + 0.04, '#e0b84a');
        for (let u = -hl / 2 + 0.3; u < hl / 2 - 0.15; u += 0.45) pl(S, GEO.okta, valaszt(R, ['#4cc9f0', '#f72585', '#7bd389', '#ffd166', '#b5179e']), u, alj + 0.12, 0, [0.16, 0.2, 0.16]);
        dl(UVEG, 0, alj, 0, hl - 0.06, b.tipus === 'kirakat' ? 0.6 : 0.4, m - 0.06, '#ffffff');
        break;
      }
      case 'tukor': {
        const { dl, H: hl, M: m } = lokalis(b);
        dl(S, 0, 0, 0, hl, 0.75, m, '#e9d8c4');
        dl(S, 0, 0.75, -m / 2 + 0.08, hl * 0.6, 1.1, 0.08, '#e0b84a');
        dl(S, 0, 0.82, -m / 2 + 0.13, hl * 0.52, 0.95, 0.04, '#cfe8f5');
        break;
      }
      case 'racs': {
        const { dl, H: hl, M: m } = lokalis(b);
        dl(S, 0, 0, 0, hl, 0.1, m, '#5b6470');
        dl(S, 0, h - 0.08, 0, hl, 0.08, m, '#5b6470');
        for (let u = -hl / 2 + 0.1; u < hl / 2; u += 0.32) dl(S, u, 0.1, 0, 0.05, h - 0.18, 0.05, '#8a939e');
        break;
      }
      case 'ugyfelpult': {
        const { dl, H: hl, M: m } = lokalis(b);
        dl(S, 0, 0, 0, hl, h, m, '#8d6e63');
        dl(S, 0, h, 0, hl + 0.1, 0.05, m + 0.12, '#d7ccc8');
        dl(UVEG, 0, h + 0.05, -0.1, hl, 0.5, 0.04, '#ffffff');
        for (let u = -hl / 2 + 1; u < hl / 2 - 0.4; u += 2) { dl(S, u, h + 0.05, -0.15, 0.45, 0.32, 0.05, '#2b2d42'); dl(S, u + 0.5, h + 0.05, 0.05, 0.2, 0.05, 0.25, '#ffffff'); }
        break;
      }
      case 'bankautomata': {
        S.doboz(x, 0, z, w, h, d, '#2b6cb0');
        S.doboz(x, h * 0.55, z + d / 2, w * 0.7, h * 0.3, 0.05, '#bde0fe');
        S.doboz(x, h * 0.4, z + d / 2, w * 0.5, 0.1, 0.12, '#1b263b');
        S.doboz(x, h, z, w + 0.06, 0.08, d + 0.06, '#ffd166');
        break;
      }
      case 'varo-pad': {
        const { dl, H: hl } = lokalis(b);
        dl(S, 0, 0.35, 0, hl, 0.1, 0.5, '#457b9d');
        for (const u of [-hl / 2 + 0.15, hl / 2 - 0.15]) dl(S, u, 0, 0, 0.1, 0.35, 0.45, '#3c424b');
        S.add(GEO.henger8, '#c97b4a', [x + hl / 2 + 0.4, 0, z], [0.4, 0.4, 0.4]);
        S.add(GEO.ikoza, '#4f9a3c', [x + hl / 2 + 0.4, 0.7, z], [0.6, 0.7, 0.6]);
        break;
      }
      default: S.doboz(x, 0, z, w, h, d, '#b8b2a6');
    }
  }

  // ---- épületek
  const ablakSor = (cx, cz, tx, tz, nxv, nzv, hossz, h, ajto) => {
    const oszlop = Math.max(1, Math.floor(hossz / 2.3));
    const emelet = Math.max(1, Math.floor((h - 0.7) / 2.6));
    for (let f = 0; f < emelet; f++) for (let c = 0; c < oszlop; c++) {
      const u = -hossz / 2 + (c + 0.5) * (hossz / oszlop), px = cx + tx * u, pz = cz + tz * u;
      const vizsz = Math.abs(tx) > 0.5;
      if (ajto && f === 0 && c === Math.floor(oszlop / 2)) {
        S.doboz(px + nxv * 0.03, 0, pz + nzv * 0.03, vizsz ? 1.1 : 0.08, 1.95, vizsz ? 0.08 : 1.1, '#6b4226');
        continue;
      }
      const y = 0.95 + f * 2.6;
      S.doboz(px + nxv * 0.015, y - 0.1, pz + nzv * 0.015, vizsz ? 1.12 : 0.05, 1.32, vizsz ? 0.05 : 1.12, '#fdfbf5');
      const vilagit = ejjel && R() < 0.6;
      ABLAK.doboz(px + nxv * 0.04, y, pz + nzv * 0.04, vizsz ? 0.9 : 0.06, 1.1, vizsz ? 0.06 : 0.9, vilagit ? '#ffe08a' : ejjel ? '#2b3a55' : (R() < 0.5 ? '#7fb2d9' : '#9cc7e6'));
    }
  };
  const nyeregteto = (e, szin) => {
    const hx = e.w >= e.d, hossz = hx ? e.w : e.d, szel = hx ? e.d : e.w, mag = Math.min(2.4, szel * 0.42);
    S.add(GEO.prizma, szin, [e.x, e.h, e.z], [hossz + 0.4, mag / 1.5, (szel + 0.5) / 1.732], [0, hx ? 0 : Math.PI / 2, 0]);
  };
  for (const e of L.epuletek) {
    if (e.tipus === 'fal') {
      S.doboz(e.x, 0, e.z, e.w, e.h, e.d, e.szin);
      S.doboz(e.x, e.h, e.z, e.w + 0.08, 0.14, e.d + 0.08, '#ffffff');
      const hx = e.w > e.d, cx = hatsoFal ? hatsoFal.x : 0, belsoIrany = hx ? 1 : Math.sign(cx - e.x) || 1;
      if (hx) {
        S.doboz(e.x, 0, e.z + e.d / 2 + 0.02, e.w, 0.22, 0.04, arnyal(e.szin, 0.7));
        for (const o of [-1, 1]) {
          S.doboz(e.x + o * e.w / 4, 1.2, e.z + e.d / 2 + 0.025, 1.0, 0.8, 0.05, '#6b4226');
          S.doboz(e.x + o * e.w / 4, 1.28, e.z + e.d / 2 + 0.05, 0.84, 0.64, 0.03, valaszt(R, ['#8ecae6', '#ffb4a2', '#b5e48c', '#ffd166']));
        }
      } else {
        const fx = e.x + belsoIrany * (e.w / 2 + 0.02);
        S.doboz(fx, 0, e.z, 0.04, 0.22, e.d, arnyal(e.szin, 0.7));
        S.doboz(fx, 1.0, e.z - e.d * 0.2, 0.05, 1.0, 1.4, '#ffffff');
        S.doboz(fx + belsoIrany * 0.01, 1.07, e.z - e.d * 0.2, 0.05, 0.86, 1.26, '#bfe3f7');
      }
      continue;
    }
    S.doboz(e.x, 0, e.z, e.w + 0.12, 0.45, e.d + 0.12, arnyal(e.szin, 0.72));
    if (e.tipus === 'templom') {
      const hajo = e.h * 0.42;
      S.doboz(e.x, 0, e.z - 0.6, e.w, hajo, e.d - 1.2, e.szin);
      nyeregteto({ ...e, z: e.z - 0.6, d: e.d - 1.2, h: hajo }, '#8d5a3b');
      S.doboz(e.x, 0, e.z + e.d / 2 - 1.2, 2.4, e.h, 2.4, arnyal(e.szin, 1.08));
      S.add(GEO.gula, '#3f7a63', [e.x, e.h, e.z + e.d / 2 - 1.2], [3, 3.2, 3]);
      S.add(GEO.hengerK, '#ffffff', [e.x, e.h - 1.3, e.z + e.d / 2 + 0.02], [0.9, 0.06, 0.9], [Math.PI / 2, 0, 0]);
      S.doboz(e.x, e.h + 3.1, e.z + e.d / 2 - 1.2, 0.1, 0.8, 0.1, '#e0b84a');
      S.doboz(e.x, e.h + 3.5, e.z + e.d / 2 - 1.2, 0.5, 0.1, 0.1, '#e0b84a');
      S.doboz(e.x, 0, e.z + e.d / 2 + 0.02, 1.1, 2.0, 0.1, '#6b4226');
      continue;
    }
    S.doboz(e.x, 0, e.z, e.w, e.h, e.d, e.szin);
    if (e.tipus === 'aruhaz') {
      for (const [dx, dz, w, d] of [[0, e.d / 2, e.w, 0.2], [0, -e.d / 2, e.w, 0.2], [e.w / 2, 0, 0.2, e.d], [-e.w / 2, 0, 0.2, e.d]]) S.doboz(e.x + dx, e.h, e.z + dz, w, 0.4, d, arnyal(e.szin, 0.85));
      S.doboz(e.x + e.w * 0.2, e.h, e.z - 1, 1.2, 0.7, 1, '#b8bec6');
      S.doboz(e.x, e.h - 1.4, e.z + e.d / 2 + 0.06, e.w * 0.7, 0.9, 0.12, valaszt(R, ['#e63946', '#2a9d8f', '#3a86ff', '#ff8c1a']));
      for (let i = -1; i <= 1; i++) S.doboz(e.x + i * e.w * 0.18, e.h - 1.2, e.z + e.d / 2 + 0.13, 0.5, 0.5, 0.03, '#ffffff');
      ABLAK.doboz(e.x - e.w * 0.18, 0.35, e.z + e.d / 2 + 0.04, e.w * 0.45, 1.7, 0.06, ejjel ? '#ffe08a' : '#8fc1e3');
      S.doboz(e.x + e.w * 0.3, 0, e.z + e.d / 2 + 0.03, 1.4, 2.1, 0.08, '#cfe8f5');
      continue;
    }
    nyeregteto(e, valaszt(R, TETOK));
    if (e.tipus === 'haz' && R() < 0.7) S.doboz(e.x + e.w * 0.25, e.h, e.z - e.d * 0.15, 0.5, 1.6, 0.5, '#8c6e5d');
    ablakSor(e.x, e.z + e.d / 2, 1, 0, 0, 1, e.w, e.h, true);
    ablakSor(e.x + e.w / 2, e.z, 0, 1, 1, 0, e.d, e.h, false);
    ablakSor(e.x - e.w / 2, e.z, 0, 1, -1, 0, e.d, e.h, false);
  }

  // ---- járművek (álló és mozgó díszautók, célautó)
  const autoFajta = { 1: 'regi', 2: 'atlag', 3: 'sport' }[L.fok] ?? 'atlag';
  const helyez = (o, a) => { o.position.set(a.x, talajY(a.x, a.z), a.z); o.rotation.y = -a.irany * FOK; };
  const vizszUt = utak.filter(u => u.w >= u.d);
  const utAlatt = a => vizszUt.find(u => Math.abs(a.z - u.z) < u.d / 2 && Math.abs(a.x - u.x) < u.w / 2) ?? null;
  let cel = null;
  for (const a of L.autok) {
    let ki;
    if (a.cel) {
      const zp = pont('zar'), a0 = a.irany * FOK;
      const lz = zp ? (zp.x - a.x) * -Math.sin(a0) + (zp.z - a.z) * Math.cos(a0) : 0;
      ki = epitAuto(a.szin, { fajta: autoFajta, cel: true, gps: !!pont('gps'), ajtoOldal: zp ? Math.sign(lz) || 1 : 0, ejjel });
      cel = { ...ki, a };
    } else ki = epitAuto(a.szin);
    helyez(ki.cs, a);
    add(ki.cs);
    const ir = ((a.irany % 360) + 360) % 360;
    autok.push({ a, ki, ut: utAlatt(a), irany: ir, dir: ir === 0 ? 1 : ir === 180 ? -1 : 0, mozog: !a.cel && (ir === 0 || ir === 180) && !!utAlatt(a) });
  }

  // ---- menekülés terve: a jármű (célautó vagy menekülőautó), az útvonal és a kijárat iránya
  const foUt = vizszUt.slice().sort((a, b) => b.w * b.d - a.w * a.d)[0] ?? { x: 0, z: 0, w: 40, d: 6 };
  const mp = L.pontok.find(p => MENEKULO.has(p.id));
  let jarmu = cel, utvonal;
  if (!cel) {
    const dir = (mp?.x ?? 0) >= 0 ? 1 : -1, savZ = foUt.z - foUt.d / 2 + 1.15;
    let gx = Math.max(-16, Math.min(16, mp?.x ?? 0));
    for (const dx of [0, 2.5, -2.5, 5, -5, 7.5, -7.5, 10, -10]) {
      const x = Math.max(-17, Math.min(17, (mp?.x ?? 0) + dx));
      if (autok.every(o => Math.abs(o.a.x - x) > 4.8 || Math.abs(o.a.z - savZ) > 2)) { gx = x; break; }
    }
    const a = { x: gx, z: savZ, irany: dir > 0 ? 0 : 180, szin: '#6a4c93' };
    const ki = epitAuto(a.szin, { fajta: 'sport', cel: true, ajtoOldal: -1, ejjel });
    helyez(ki.cs, a);
    add(ki.cs);
    jarmu = { ...ki, a };
    autok.push({ a, ki, ut: foUt, irany: a.irany, dir, mozog: false, menekulo: true });
    utvonal = [[gx, savZ], [dir * 34, savZ]];
  } else {
    const a = cel.a, a0 = a.irany * FOK, fx = Math.cos(a0);
    if (utAlatt(a) && Math.abs(Math.sin(a0)) < 0.1) utvonal = [[a.x, a.z], [Math.sign(fx) * 34, a.z]];
    else {
      const savZ = foUt.z + (a.z < foUt.z ? -1 : 1) * foUt.d / 4;
      const dir = Math.abs(fx) > 0.5 ? Math.sign(fx) : (a.x >= 0 ? 1 : -1);
      utvonal = [[a.x, a.z], [a.x, savZ], [dir * 34, savZ]];
    }
  }
  const kijaratDir = Math.sign(utvonal.at(-1)[0] - utvonal.at(-2)[0]) || 1;
  const vegsoSavZ = utvonal.at(-1)[1];

  // mozgó díszautók: csak ha a sávjuk szabad az álló autóktól és a szembejövőktől
  for (let valtozott = true; valtozott;) {
    valtozott = false;
    for (const m of autok) {
      if (!m.mozog) continue;
      if (autok.some(o => o !== m && o.ut === m.ut && Math.abs(o.a.z - m.a.z) < 1.9 && (!o.mozog || o.dir !== m.dir))) { m.mozog = false; valtozott = true; }
    }
  }
  for (const m of autok) if (m.mozog) { m.x = m.a.x; mozgoAutok.push(m); }

  // ---- pontok tárgyai és hatásaik
  let riasztoPoz = null;
  const emisszio = (szin, ero = 1) => new THREE.MeshStandardMaterial({ color: szin, emissive: szin, emissiveIntensity: ero, flatShading: true });
  const kisMesh = (geo, anyag, x, y, z) => { const m = new THREE.Mesh(geo, anyag); m.position.set(x, y, z); return add(m); };
  const ajtoLap = (szin, ablak) => {
    const D = new Gyujto();
    D.doboz(0.45, 0, 0, 0.9, 2.0, 0.07, szin);
    D.add(GEO.gombKis, '#e0b84a', [0.78, 1.0, 0.06], [0.09, 0.09, 0.09]);
    if (ablak) D.doboz(0.45, 1.2, 0.03, 0.5, 0.55, 0.03, '#bfe3f7');
    return D.mesh(szinesAnyag());
  };
  for (const b of L.berendezes) {
    if (!b.pont) continue;
    const { x, z, h } = b, gy = talajY(x, z);
    switch (b.tipus) {
      case 'riaszto-doboz': {
        S.add(GEO.henger8, '#8a939e', [x, gy, z], [0.1, h - gy - 0.3, 0.1]);
        S.doboz(x, h - 0.35, z, 0.5, 0.5, 0.28, '#f4f4f0');
        S.doboz(x, h - 0.2, z + 0.145, 0.42, 0.1, 0.02, '#e63946');
        const anyag = emisszio('#ff2020', 1.2);
        const lampa = kisMesh(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), anyag, x, h + 0.15, z);
        const led = kisMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0x33ff66 }), x + 0.15, h - 0.08, z + 0.15);
        led.visible = false;
        riasztoPoz = new THREE.Vector3(x, h + 0.35, z);
        let ki = false;
        anim.push(t => { if (!ki) anyag.emissiveIntensity = Math.sin(t * 7) > 0 ? 1.4 : 0.15; });
        hatasok[b.pont] = az => tween(0.4, k => { if (k >= 1) { ki = true; anyag.color.set('#4a4a4a'); anyag.emissive.set('#000000'); led.visible = true; } }, az);
        break;
      }
      case 'kamera': {
        S.add(GEO.henger8, '#8a939e', [x, gy, z], [0.1, h - gy, 0.1]);
        S.add(GEO.dobozK, '#e9edf2', [x, h + 0.08, z + 0.1], [0.32, 0.26, 0.55], [0.35, 0, 0]);
        S.add(GEO.hengerK, '#222', [x, h, z + 0.38], [0.18, 0.12, 0.18], [Math.PI / 2 + 0.35, 0, 0]);
        const anyag = new THREE.MeshBasicMaterial({ color: 0x2f8bff });
        kisMesh(new THREE.SphereGeometry(0.06, 8, 6), anyag, x + 0.1, h + 0.24, z + 0.2);
        const P = new Gyujto();
        P.doboz(0, -0.17, 0, 0.5, 0.36, 0.05, '#2b2d42');
        P.doboz(-0.08, -0.1, 0.03, 0.07, 0.22, 0.03, '#ffffff');
        P.doboz(0.08, -0.1, 0.03, 0.07, 0.22, 0.03, '#ffffff');
        const szunetJel = add(P.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), { arnyek: false }));
        szunetJel.position.set(x, h + 0.75, z + 0.1);
        szunetJel.visible = false;
        let ki = false;
        anim.push(t => { if (!ki) anyag.color.setHSL(0.6, 1, 0.45 + 0.15 * Math.sin(t * 3)); });
        hatasok[b.pont] = az => { ki = true; anyag.color.set('#8d8d8d'); szunetJel.visible = true; return tween(0.35, k => szunetJel.scale.setScalar(0.3 + 0.7 * ease(k)), az); };
        break;
      }
      case 'ajto': {
        if (cel && Math.hypot(x - cel.a.x, z - cel.a.z) < 2.8) { hatasok[b.pont] = az => tween(0.6, k => cel.ajto?.(ease(k)), az); break; }
        const af = L.berendezes.find(o => o.tipus === 'alacsony-fal' && Math.abs(o.z - z) < 0.8);
        const zd = af ? af.z : z;
        S.doboz(x - 0.52, 0, zd, 0.1, 2.15, 0.22, '#6b4226'); S.doboz(x + 0.52, 0, zd, 0.1, 2.15, 0.22, '#6b4226');
        S.doboz(x, 2.1, zd, 1.14, 0.12, 0.22, '#6b4226');
        const pivot = add(new THREE.Group());
        pivot.position.set(x - 0.45, 0.02, zd);
        pivot.add(ajtoLap('#c0583f', true));
        hatasok[b.pont] = az => tween(0.7, k => { pivot.rotation.y = -1.6 * ease(k); }, az);
        break;
      }
      case 'hatso-ajto': {
        const zd = hatsoFal ? hatsoFal.z + hatsoFal.d / 2 + 0.03 : z - 0.55;
        S.doboz(x, 0, zd, 1.0, 2.08, 0.02, '#1b1b1f');
        S.doboz(x - 0.52, 0, zd + 0.02, 0.1, 2.15, 0.08, '#4a4e57'); S.doboz(x + 0.52, 0, zd + 0.02, 0.1, 2.15, 0.08, '#4a4e57');
        S.doboz(x, 2.1, zd + 0.02, 1.14, 0.1, 0.08, '#4a4e57');
        S.doboz(x, 2.25, zd + 0.04, 0.6, 0.25, 0.05, '#3ddc84');
        const pivot = add(new THREE.Group());
        pivot.position.set(x - 0.45, 0.02, zd + 0.06);
        pivot.add(ajtoLap('#6c7a89', false));
        hatasok[b.pont] = az => tween(0.7, k => { pivot.rotation.y = -1.5 * ease(k); }, az);
        break;
      }
      case 'motorhazteto':
        if (cel) hatasok[b.pont] = az => tween(0.3, k => { if (k >= 1) cel.fenyBe(true); }, az);
        break;
      case 'csomagtarto':
        if (cel?.gpsLampa) {
          let ki = false;
          anim.push(t => { if (!ki) cel.gpsLampa.color.set(Math.sin(t * 5) > 0 ? 0x33ff66 : 0x0b4d1e); });
          hatasok[b.pont] = az => tween(0.3, k => { if (k >= 1) { ki = true; cel.gpsLampa.color.set(0x444444); } }, az);
        }
        break;
      case 'kassza-pult': {
        S.doboz(x, gy, z, 1.4, 0.95, 0.7, '#c97b4a');
        S.doboz(x, gy + 0.95, z, 1.5, 0.05, 0.8, '#f1e3c8');
        S.doboz(x, gy + 1.0, z, 0.55, 0.22, 0.45, '#5b6470');
        S.add(GEO.dobozK, '#2b2d42', [x, gy + 1.38, z - 0.1], [0.42, 0.28, 0.05], [-0.3, 0, 0]);
        S.doboz(x, gy + 1.22, z - 0.1, 0.08, 0.06, 0.08, '#5b6470');
        const F = new Gyujto();
        F.doboz(0, 0, 0, 0.48, 0.1, 0.4, '#8a939e');
        for (let i = 0; i < 5; i++) F.add(GEO.henger8, '#ffd166', [-0.16 + i * 0.08, 0.1, (i % 2) * 0.1 - 0.05], [0.07, 0.04 + (i % 3) * 0.02, 0.07]);
        F.doboz(0.12, 0.1, 0.08, 0.16, 0.02, 0.1, '#7bd389');
        const fiok = add(F.mesh(szinesAnyag(), { arnyek: false }));
        fiok.position.set(x, gy + 1.02, z);
        hatasok[b.pont] = az => tween(0.5, k => { fiok.position.z = z + 0.36 * ease(k); }, az);
        break;
      }
      case 'vitrin': {
        S.doboz(x, gy, z, 1.2, 0.85, 0.65, '#5d4037');
        S.doboz(x, gy + 0.8, z, 1.24, 0.06, 0.69, '#e0b84a');
        S.add(GEO.henger8, '#e0b84a', [x - 0.25, gy + 0.86, z], [0.3, 0.1, 0.3]);
        for (let i = 0; i < 5; i++) S.add(GEO.gula, '#ffd166', [x - 0.25 + Math.cos(i * 1.256) * 0.11, gy + 0.96, z + Math.sin(i * 1.256) * 0.11], [0.08, 0.12, 0.08]);
        S.add(GEO.okta, '#4cc9f0', [x + 0.15, gy + 1.0, z], [0.18, 0.24, 0.18]);
        S.add(GEO.okta, '#f72585', [x + 0.38, gy + 0.97, z + 0.1], [0.13, 0.17, 0.13]);
        const pivot = add(new THREE.Group());
        pivot.position.set(x, gy + 0.86 + 0.42, z - 0.3);
        const ub = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.42, 0.6).translate(0, -0.21, 0.3), uvegAnyag);
        const K = new Gyujto();
        for (const [px, py, pz, w, hh, d] of [[0, -0.02, 0.3, 1.16, 0.04, 0.62], [-0.56, -0.21, 0.3, 0.04, 0.42, 0.62], [0.56, -0.21, 0.3, 0.04, 0.42, 0.62]]) K.add(GEO.dobozK, '#e0b84a', [px, py, pz], [w, hh, d]);
        pivot.add(ub, K.mesh(szinesAnyag(), { arnyek: false }));
        hatasok[b.pont] = az => tween(0.7, k => { pivot.rotation.x = -1.1 * ease(k); }, az);
        break;
      }
      case 'szef': {
        const sz = '#4a4e57';
        S.doboz(x, gy, z, 1.0, 0.08, 0.9, '#2f3238');
        S.doboz(x, gy + 0.08, z - 0.4, 0.9, 0.9, 0.1, sz);
        S.doboz(x - 0.42, gy + 0.08, z, 0.06, 0.9, 0.8, sz); S.doboz(x + 0.42, gy + 0.08, z, 0.06, 0.9, 0.8, sz);
        S.doboz(x, gy + 0.92, z, 0.9, 0.06, 0.8, sz); S.doboz(x, gy + 0.08, z, 0.9, 0.06, 0.8, sz);
        for (let i = 0; i < 3; i++) S.doboz(x - 0.2 + i * 0.2, gy + 0.14, z, 0.16, 0.1, 0.32, '#ffd166');
        S.doboz(x - 0.1, gy + 0.24, z - 0.05, 0.16, 0.1, 0.32, '#ffd166'); S.doboz(x + 0.1, gy + 0.24, z - 0.05, 0.16, 0.1, 0.32, '#ffd166');
        S.doboz(x, gy + 0.5, z - 0.1, 0.5, 0.12, 0.3, '#7bd389');
        const A = new Gyujto();
        A.doboz(0.45, 0, 0.04, 0.9, 0.86, 0.08, '#5c636e');
        A.add(GEO.hengerK, '#d9dde3', [0.45, 0.45, 0.1], [0.3, 0.06, 0.3], [Math.PI / 2, 0, 0]);
        A.add(GEO.hengerK, '#2b2d42', [0.45, 0.45, 0.13], [0.08, 0.04, 0.08], [Math.PI / 2, 0, 0]);
        A.doboz(0.78, 0.3, 0.1, 0.05, 0.28, 0.05, '#d9dde3');
        const pivot = add(new THREE.Group());
        pivot.position.set(x - 0.45, gy + 0.08, z + 0.4);
        pivot.add(A.mesh(szinesAnyag()));
        hatasok[b.pont] = az => tween(0.9, k => { pivot.rotation.y = -1.9 * ease(k); }, az);
        break;
      }
      case 'szamitogep': {
        S.doboz(x, gy, z, 1.2, 0.72, 0.6, '#a1887f');
        S.doboz(x, gy + 0.72, z - 0.1, 0.1, 0.12, 0.1, '#2b2d42');
        S.doboz(x, gy + 0.82, z - 0.12, 0.66, 0.44, 0.06, '#2b2d42');
        S.doboz(x, gy + 0.72, z + 0.15, 0.48, 0.03, 0.16, '#d9dde3');
        const kepAnyag = new THREE.MeshBasicMaterial({ color: 0x4cc9f0 });
        kisMesh(new THREE.BoxGeometry(0.58, 0.36, 0.01), kepAnyag, x, gy + 1.04, z - 0.085);
        const rec = kisMesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 }), x - 0.22, gy + 1.16, z - 0.07);
        let ki = false;
        anim.push(t => { if (!ki) rec.visible = Math.sin(t * 4) > -0.2; });
        hatasok[b.pont] = az => tween(0.4, k => { kepAnyag.color.setRGB(0.3 * (1 - k), 0.79 * (1 - k) + 0.05, 0.94 * (1 - k) + 0.06); if (k >= 1) { ki = true; rec.visible = false; } }, az);
        break;
      }
      case 'kijarat': {
        const nyil = add(new Gyujto().add(GEO.doboz, '#ffffff', [-0.3, 0, 0], [0.9, 0.02, 0.34]).add(GEO.doboz, '#ffffff', [0.22, 0, 0], [0.6, 0.02, 0.6], [0, Math.PI / 4, 0])
          .mesh(new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x3ddc84 }), { arnyek: false }));
        nyil.position.set(x, gy + 0.02, z);
        nyil.rotation.y = kijaratDir > 0 ? 0 : Math.PI;
        anim.push(t => nyil.scale.setScalar(1.1 + 0.15 * Math.sin(t * 4)));
        break;
      }
      default:
        S.add(GEO.kup, '#ffd166', [x, gy, z], [0.4, 0.5, 0.4]);
    }
  }

  // ---- riasztás-jelző forgó fény (a riasztón, a célautón vagy a hátsó fal tetején)
  const jelzoPoz = riasztoPoz ?? (cel ? new THREE.Vector3(cel.a.x, 1.6, cel.a.z) : hatsoFal ? new THREE.Vector3(hatsoFal.x, hatsoFal.h + 0.3, hatsoFal.z) : new THREE.Vector3(0, 3, 0));
  const jelzo = add(new THREE.Group());
  jelzo.position.copy(jelzoPoz);
  jelzo.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff2a2a })));
  const sugarAnyag = new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const sugar = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.6).translate(2.5, 0.12, 0), sugarAnyag);
  const sugar2 = new THREE.Mesh(sugar.geometry.clone().rotateY(Math.PI), sugarAnyag);
  jelzo.add(sugar, sugar2);
  jelzo.visible = false;

  // ---- díszbokrok, virágok a szabad füvön
  for (let i = 0; i < 70; i++) {
    const x = (R() - 0.5) * 41, z = (R() - 0.5) * 41;
    if (talajY(x, z) > 0 || !szabad(x, z, 0.9) || L.pontok.some(p => Math.hypot(p.x - x, p.z - z) < 1.6)) continue;
    if (L.jarokelok.some(j => j.utvonal.some((p, k) => k && szakaszTav(x, z, j.utvonal[k - 1], p) < 0.9))) continue;
    if (R() < 0.6) S.add(GEO.ikoza, valaszt(R, ZOLDEK), [x, 0.3, z], [0.9 + R() * 0.6, 0.7 + R() * 0.4, 0.9 + R() * 0.6], [0, R() * 3, 0]);
    else for (let k = 0; k < 3; k++) S.add(GEO.gombKis, valaszt(R, ['#ff8fab', '#ffd166', '#ffffff', '#c77dff']), [x + (k - 1) * 0.25, 0.12, z + (k % 2) * 0.2], [0.2, 0.2, 0.2]);
    foglalt.push({ x, z, w: 1, d: 1 });
  }

  // ---- összeolvasztott mesh-ek
  add(S.mesh(szinesAnyag()));
  if (!ABLAK.ures) add(ABLAK.mesh(szinesAnyag(ejjel ? { emissive: 0xffc860, emissiveIntensity: 0.55 } : { roughness: 0.3 }), { arnyek: false }));
  if (!UVEG.ures) { const u = add(UVEG.mesh(uvegAnyag, { arnyek: false, fogad: false })); u.renderOrder = 2; }
  if (!IZZO.ures) add(IZZO.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), { arnyek: false, fogad: false }));
  if (!FOLT.ures) add(FOLT.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending }), { arnyek: false, fogad: false }));
  const lampaAnyagok = {};
  for (const k of ['p', 's', 'z']) if (!LAMPA[k].ures) { lampaAnyagok[k] = new THREE.MeshBasicMaterial({ color: 0x333333 }); add(LAMPA[k].mesh(lampaAnyagok[k], { arnyek: false })); }
  if (lampaAnyagok.p) anim.push(t => {
    const f = t % 9, all = f < 4 ? 'z' : f < 5 ? 's' : 'p';
    lampaAnyagok.p.color.set(all === 'p' ? 0xff3030 : 0x4a1414);
    lampaAnyagok.s.color.set(all === 's' ? 0xffc400 : 0x4a3a10);
    lampaAnyagok.z.color.set(all === 'z' ? 0x30ff70 : 0x10401c);
  });

  // ---- járókelők (InstancedMesh: test + fej)
  const jk = L.jarokelok.map(j => {
    const hosszak = j.utvonal.slice(1).map((p, i) => Math.hypot(p.x - j.utvonal[i].x, p.z - j.utvonal[i].z));
    return { ...j, hosszak, ossz: hosszak.reduce((a, b) => a + b, 0) || 1 };
  });
  const testGeo = new THREE.CapsuleGeometry(0.24, 0.55, 3, 8).translate(0, 0.55, 0);
  const fejGeo = new THREE.SphereGeometry(0.21, 10, 7).translate(0, 1.23, 0);
  const testek = add(new THREE.InstancedMesh(testGeo, szinesAnyag({ vertexColors: false }), jk.length));
  const fejek = add(new THREE.InstancedMesh(fejGeo, szinesAnyag({ vertexColors: false }), jk.length));
  testek.castShadow = fejek.castShadow = true;
  const tmp = new THREE.Object3D(), szinTmp = new THREE.Color();
  jk.forEach((j, i) => { testek.setColorAt(i, szinTmp.set(j.szin)); fejek.setColorAt(i, szinTmp.set(valaszt(R, ['#f4c58e', '#d9a066', '#8d5524', '#ffdbac']))); });
  const jarokelo = t => {
    jk.forEach((j, i) => {
      let s = ((t + j.kesleltetes) * j.sebesseg) % (2 * j.ossz);
      if (s > j.ossz) s = 2 * j.ossz - s;
      let k = 0;
      while (k < j.hosszak.length - 1 && s > j.hosszak[k]) { s -= j.hosszak[k]; k++; }
      const a = j.utvonal[k], b = j.utvonal[k + 1], q = Math.min(1, s / (j.hosszak[k] || 1));
      const x = a.x + (b.x - a.x) * q, z = a.z + (b.z - a.z) * q;
      tmp.position.set(x, talajY(x, z) + Math.abs(Math.sin((t + i) * 7)) * 0.06, z);
      tmp.rotation.set(0, 0, Math.sin((t + i) * 7) * 0.06);
      tmp.updateMatrix();
      testek.setMatrixAt(i, tmp.matrix); fejek.setMatrixAt(i, tmp.matrix);
    });
    testek.instanceMatrix.needsUpdate = fejek.instanceMatrix.needsUpdate = true;
  };
  jarokelo(0);
  testek.computeBoundingSphere(); fejek.computeBoundingSphere();
  testek.frustumCulled = fejek.frustumCulled = false;
  anim.push(jarokelo);

  // ---- tolvaj az első pont közelében, a kamera felé fordulva
  const figura = add(tolvaj(ruha));
  const nez = L.nezet.irany * FOK, elore = [Math.sin(nez), Math.cos(nez)], jobb = [Math.cos(nez), -Math.sin(nez)];
  const p0 = L.pontok[0];
  const padlo = L.berendezes.find(b => b.tipus === 'padlo');
  const bent = (b, x, z, m) => Math.abs(x - b.x) < b.w / 2 - m && Math.abs(z - b.z) < b.d / 2 - m;
  const terem = padlo && bent(padlo, p0.x, p0.z, 0) ? padlo : null; // a teremben lévő pont mellett a tolvaj is bent áll
  let tpos = [p0.x + elore[0] * 1.2, p0.z + elore[1] * 1.2];
  for (const [j, e] of [[1.5, 0.5], [-1.5, 0.5], [1.6, -0.4], [-1.6, -0.4], [1.2, 1.4], [-1.2, 1.4], [2.2, 0.4], [-2.2, 0.4], [0, 2.2]]) {
    const x = p0.x + jobb[0] * j + elore[0] * e, z = p0.z + jobb[1] * j + elore[1] * e;
    if (szabad(x, z, 0.35) && (!terem || bent(terem, x, z, 0.45))) { tpos = [x, z]; break; }
  }
  figura.position.set(tpos[0], talajY(tpos[0], tpos[1]), tpos[1]);
  figura.rotation.y = nez;
  let tolvajAll = true;
  anim.push(t => { if (tolvajAll) { figura.scale.set(1, 1 + 0.025 * Math.sin(t * 3.2), 1); figura.rotation.z = 0.04 * Math.sin(t * 1.6); } });

  // ---- mozgó díszautók
  anim.push((t, dt) => {
    for (const m of mozgoAutok) {
      if (m.rejtve) continue;
      m.x += m.dir * 2.2 * dt;
      if (m.x > SZEL + 2) m.x = -SZEL - 2; else if (m.x < -SZEL - 2) m.x = SZEL + 2;
      m.ki.cs.position.x = m.x;
      m.ki.cs.visible = Math.abs(m.x) < SZEL;
    }
  });

  // ---- menekülés-jelenet
  let menekulesVolt = false;
  const rendor = epitAuto('#f8f9fa', { rendor: true });
  rendor.cs.visible = false;
  add(rendor.cs);
  function menekules({ riasztas = false } = {}) {
    if (menekulesVolt) return Promise.resolve();
    menekulesVolt = true;
    tolvajAll = false;
    const ja = jarmu.a, a0 = ja.irany * FOK;
    const zp = cel ? pont('zar') : null;
    const s1 = [-Math.sin(a0), Math.cos(a0)];
    const ajto = zp ? [zp.x, zp.z] : [ja.x - s1[0] * 1.3, ja.z - s1[1] * 1.3];
    const start = [figura.position.x, figura.position.z];
    // útban lévő autók félreállnak (eltűnnek), a mozgók a menekülési sávból is
    for (const o of autok) {
      if (o.ki.cs === jarmu.cs || o.menekulo) continue;
      const utban = utvonal.some((p, k) => k && szakaszTav(o.a.x, o.a.z, { x: utvonal[k - 1][0], z: utvonal[k - 1][1] }, { x: p[0], z: p[1] }) < 2.3);
      const savban = o.mozog && Math.abs(o.a.z - vegsoSavZ) < 2.2;
      if (utban || savban) { o.rejtve = true; tween(0.3, k => { o.ki.cs.scale.setScalar(Math.max(0.001, 1 - k)); if (k >= 1) o.ki.cs.visible = false; }); }
    }
    const szak = utvonal.slice(1).map((p, i) => Math.hypot(p[0] - utvonal[i][0], p[1] - utvonal[i][1]));
    const ossz = szak.reduce((a, b) => a + b, 0);
    const elsoIrany = szak[0] > 0.01 ? [(utvonal[1][0] - utvonal[0][0]) / szak[0], (utvonal[1][1] - utvonal[0][1]) / szak[0]] : [Math.cos(a0), Math.sin(a0)];
    const tolat = elsoIrany[0] * Math.cos(a0) + elsoIrany[1] * Math.sin(a0) < -0.2;
    let yaw = -a0, jarmuX = ja.x; // a rendőrautó mindig a menekülő jármű mögött marad
    const poz = s => {
      let k = 0;
      while (k < szak.length - 1 && s > szak[k]) { s -= szak[k]; k++; }
      const a = utvonal[k], b = utvonal[k + 1], q = Math.min(1, s / (szak[k] || 1));
      return { x: a[0] + (b[0] - a[0]) * q, z: a[1] + (b[1] - a[1]) * q, dx: (b[0] - a[0]) / (szak[k] || 1), dz: (b[1] - a[1]) / (szak[k] || 1), k };
    };
    const lepesek = [
      tween(0.75, k => { // a tolvaj odaugrál az ajtóhoz
        const x = start[0] + (ajto[0] - start[0]) * k, z = start[1] + (ajto[1] - start[1]) * k;
        figura.position.set(x, talajY(x, z) + Math.abs(Math.sin(k * Math.PI * 3)) * 0.3, z);
        figura.rotation.set(0, Math.atan2(ajto[0] - start[0], ajto[1] - start[1]), 0);
        jarmu.ajto?.(Math.max(0, Math.min(1, k * 2)));
      }).then(() => tween(0.2, k => { figura.scale.setScalar(Math.max(0.001, 1 - k)); jarmu.ajto?.(1 - k); if (k >= 1) figura.visible = false; }))
        .then(() => { jarmu.fenyBe?.(true); return tween(1.55, k => {
          const s = ossz * (0.3 * k + 0.7 * k * k), p = poz(s);
          const cel = tolat && p.k === 0 ? -a0 : -Math.atan2(p.dz, p.dx);
          let dy = cel - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          yaw += dy * Math.min(1, 0.25 + k * 0.6);
          jarmu.cs.position.set(p.x, talajY(p.x, p.z), p.z);
          jarmuX = p.x;
          jarmu.cs.rotation.y = yaw;
          jarmu.cs.visible = Math.abs(p.x) < SZEL && Math.abs(p.z) < SZEL;
        }); }),
    ];
    if (riasztas) {
      const zR = vegsoSavZ, d = kijaratDir;
      lepesek.push(new Promise(r => tween(0.6, () => {}).then(() => {
        rendor.cs.visible = true;
        rendor.cs.rotation.y = d > 0 ? 0 : Math.PI;
        return tween(2.0, k => {
          let x = -d * 27 + d * 54 * k;
          x = d > 0 ? Math.min(x, jarmuX - 6.5) : Math.max(x, jarmuX + 6.5);
          rendor.cs.position.set(x, talajY(x, zR), zR);
          rendor.cs.visible = Math.abs(x) < SZEL;
          rendor.villog(k * 2);
        });
      }).then(r)));
    }
    return Promise.all(lepesek).then(() => tween(0.15, () => {})).then(() => {});
  }

  function frissit(t, dt) {
    for (const f of anim) f(t, dt);
    for (let i = tweenek.length - 1; i >= 0; i--) {
      const tw = tweenek[i];
      tw.t0 ??= t;
      const k = Math.min(1, (t - tw.t0) / tw.hossz);
      tw.f(k);
      if (k >= 1) { tweenek.splice(i, 1); tw.r(); }
    }
    if (jelzo.visible) jelzo.rotation.y = t * 5;
    if (rendor.cs.visible) rendor.villog(t);
  }

  return {
    cs, frissit, hatasok, menekules,
    riasztas: be => { jelzo.visible = be; },
    megszuntet: () => { figura.userData.megszuntet(); felszabadit(cs); },
  };
}

function szakaszTav(x, z, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
  const q = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2));
  return Math.hypot(x - (a.x + dx * q), z - (a.z + dz * q));
}

// ---------------------------------------------------------------- a makett (renderer, kamera, pontgombok)
/** Makett a containerben. onPont(index): a pontok() listájának indexével hívódik, ha a gyerek egy pontot választ. */
export function keszitMakett(container, { onPont } = {}) {
  stilusBe();
  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%;';
  container.appendChild(canvas);
  const riasztReteg = document.createElement('div');
  riasztReteg.className = 'tt-makett-riaszt';
  const reteg = document.createElement('div');
  reteg.className = 'tt-makett-reteg';
  container.append(riasztReteg, reteg);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 250);
  const hemi = new THREE.HemisphereLight(0xdff1ff, 0x8a7a5a, 1.6);
  const nap = new THREE.DirectionalLight(0xffffff, 2.4);
  nap.position.set(14, 26, 16);
  nap.castShadow = true;
  nap.shadow.mapSize.set(1024, 1024);
  Object.assign(nap.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 80 });
  nap.shadow.bias = -0.0008; nap.shadow.normalBias = 0.06;
  scene.add(hemi, nap, nap.target);
  const hemiAlap = new THREE.Color(), hemiPiros = new THREE.Color(0xff3030);

  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enablePan: false, enableDamping: true, dampingFactor: 0.12, rotateSpeed: 0.45, zoomSpeed: 0.7 });
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

  let leiro = null, ruha = 'kapucnis', vilag = null, lista = [], gombok = [], kesz = new Set();
  let riasztasBe = false, szunetBe = false, elveszett = false, fut = false, utolso = null, ido = 0;
  let friss = false; // betöltés után az első képkockáig a hatások azonnal (animáció nélkül) érvényesülnek

  function lebont() { if (vilag) { scene.remove(vilag.cs); vilag.megszuntet(); vilag = null; } }
  function epit() {
    lebont();
    if (!leiro) return;
    vilag = epitVilag(leiro, ruha);
    scene.add(vilag.cs);
    const sz = leiro.szinek, ejjel = leiro.idoszak === 'este';
    scene.background = new THREE.Color(sz.eg);
    hemiAlap.set(ejjel ? 0x7d8cd0 : 0xdff1ff);
    hemi.color.copy(hemiAlap);
    hemi.groundColor.set(ejjel ? 0x2a2a3a : 0x8a7a5a);
    hemi.intensity = ejjel ? 1.3 : 1.7;
    nap.color.set(sz.feny);
    nap.intensity = 2.6 * sz.fenyero;
    for (const id of kesz) vilag.hatasok[id]?.(true);
    vilag.riasztas(riasztasBe);
    illeszt();
  }

  function illeszt() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    if (!leiro) return;
    const k = kameraIllesztes(leiro, w / h);
    camera.fov = k.fov; camera.aspect = w / h; camera.updateProjectionMatrix();
    camera.position.set(...k.pos);
    controls.target.set(...k.cel);
    camera.lookAt(controls.target);
    const sph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    Object.assign(controls, {
      minDistance: sph.radius * 0.62, maxDistance: sph.radius * 1.12,
      minPolarAngle: Math.max(0.15, sph.phi - 0.2), maxPolarAngle: Math.min(1.3, sph.phi + 0.12),
      minAzimuthAngle: sph.theta - 0.3, maxAzimuthAngle: sph.theta + 0.3,
    });
    controls.update();
  }

  // ---- pontgombok
  const v = new THREE.Vector3();
  function gombokIgazit() {
    const w = container.clientWidth, h = container.clientHeight;
    camera.updateMatrixWorld();
    for (const g of gombok) {
      if (!g.p) { g.el.hidden = true; continue; }
      v.set(g.p.x, g.p.y, g.p.z).applyMatrix4(camera.matrixWorldInverse);
      if (v.z > -camera.near) { g.el.hidden = true; continue; }
      v.applyMatrix4(camera.projectionMatrix);
      const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
      const kint = x < -40 || x > w + 40 || y < -40 || y > h + 40;
      g.el.hidden = kint;
      g.x = x; g.y = y;
      if (!kint && (Math.abs(x - (g.px ?? -1e9)) > 0.3 || Math.abs(y - (g.py ?? -1e9)) > 0.3)) {
        g.el.style.transform = `translate(${(x - 32).toFixed(1)}px, ${(y - 30).toFixed(1)}px)`;
        g.px = x; g.py = y;
      }
    }
  }
  function gombokEpit() {
    const azonos = gombok.length === lista.length && gombok.every((g, i) => g.id === lista[i].id);
    if (!azonos) {
      gombok.forEach(g => g.el.remove());
      gombok = lista.map((p, i) => {
        const el = document.createElement('div');
        el.className = 'tt-pont';
        const gomb = document.createElement('button');
        gomb.type = 'button';
        gomb.className = 'tt-pontgomb';
        gomb.dataset.pont = p.id;
        gomb.addEventListener('click', e => { e.stopPropagation(); onPont?.(i); });
        const felirat = document.createElement('span');
        felirat.className = 'tt-pontfelirat';
        el.append(gomb, felirat);
        reteg.appendChild(el);
        return { id: p.id, el, gomb, felirat, allapot: null };
      });
    }
    lista.forEach((p, i) => {
      const g = gombok[i];
      g.p = leiro?.pontok.find(q => q.id === p.id) ?? null;
      g.gomb.setAttribute('aria-label', p.nev);
      g.felirat.textContent = p.nev;
      const kulcs = `${p.allapot}|${p.ok ?? ''}`;
      if (g.allapot !== kulcs) {
        g.allapot = kulcs;
        g.el.dataset.allapot = p.allapot;
        if (p.ok) g.el.dataset.ok = p.ok; else delete g.el.dataset.ok;
        g.gomb.replaceChildren(ikon(p.allapot === 'kesz' ? 'pipa' : p.allapot === 'zart' ? 'lakat' : MENEKULO.has(p.id) ? 'nyil' : 'felkialto'));
      }
    });
    g_px_reset();
  }
  const g_px_reset = () => gombok.forEach(g => { g.px = g.py = null; });

  // rövid érintés a vásznon: a legközelebbi pont (≤ 56 px) kiválasztása, forgatás nélkül
  let le = null;
  const onLe = e => { le = { x: e.clientX, y: e.clientY, t: performance.now() }; };
  const onFel = e => {
    if (!le) return;
    const r = canvas.getBoundingClientRect(), dx = e.clientX - le.x, dy = e.clientY - le.y, rovid = performance.now() - le.t < 350;
    le = null;
    if (!rovid || Math.hypot(dx, dy) > 10) return;
    const px = e.clientX - r.left, py = e.clientY - r.top;
    let legj = -1, legjT = 56;
    gombok.forEach((g, i) => { if (!g.el.hidden && g.x != null) { const d = Math.hypot(g.x - px, g.y - py); if (d < legjT) { legjT = d; legj = i; } } });
    if (legj >= 0) onPont?.(legj);
  };
  canvas.addEventListener('pointerdown', onLe);
  canvas.addEventListener('pointerup', onFel);

  // ---- renderhurok
  function keret(ts) {
    const t = ts / 1000;
    const dt = utolso == null ? 0 : Math.min(0.1, t - utolso);
    utolso = t;
    ido += dt;
    controls.update();
    if (vilag) vilag.frissit(ido, dt);
    if (riasztasBe) hemi.color.copy(hemiAlap).lerp(hemiPiros, 0.35 + 0.35 * Math.sin(ido * 9));
    renderer.render(scene, camera);
    friss = false;
    gombokIgazit();
  }
  function indit() { if (!fut && !elveszett) { fut = true; utolso = null; renderer.setAnimationLoop(keret); } }
  function megallit() { if (fut) { fut = false; renderer.setAnimationLoop(null); } }

  const ro = new ResizeObserver(() => { illeszt(); g_px_reset(); if (!fut && !elveszett && leiro) renderer.render(scene, camera); });
  ro.observe(container);

  const onElveszett = e => { e.preventDefault(); elveszett = true; megallit(); lebont(); }; // a régi GPU-erőforrások a kontextussal együtt vesznek el
  const onVissza = () => { elveszett = false; epit(); if (!szunetBe) indit(); };
  canvas.addEventListener('webglcontextlost', onElveszett);
  canvas.addEventListener('webglcontextrestored', onVissza);

  return {
    betolt(l, { ruha: r } = {}) {
      leiro = l; ruha = r ?? ruha; kesz = new Set(); riasztasBe = false; friss = true;
      riasztReteg.classList.remove('be');
      epit();
      gombokEpit();
      if (!szunetBe) indit();
    },
    pontok(l) {
      lista = (l ?? []).map(p => ({ ...p }));
      for (const p of lista) if (p.allapot === 'kesz' && !kesz.has(p.id) && vilag?.hatasok[p.id]) { kesz.add(p.id); vilag.hatasok[p.id](true); }
      gombokEpit();
    },
    hatas(id) {
      if (kesz.has(id)) return Promise.resolve();
      kesz.add(id);
      return vilag?.hatasok[id]?.(friss) ?? Promise.resolve();
    },
    riasztas(be) {
      riasztasBe = !!be;
      riasztReteg.classList.toggle('be', riasztasBe);
      vilag?.riasztas(riasztasBe);
      if (!riasztasBe) hemi.color.copy(hemiAlap);
    },
    menekules({ riasztas = false } = {}) {
      if (!vilag) return Promise.resolve();
      szunetBe = false;
      indit();
      return vilag.menekules({ riasztas });
    },
    szunet(be) { szunetBe = !!be; if (szunetBe) megallit(); else indit(); },
    /** Mérés (próbaoldal, e2e): az utolsó képkocka háromszög- és rajzolásihívás-száma. */
    stat: () => ({ haromszog: renderer.info.render.triangles, hivas: renderer.info.render.calls }),
    megszuntet() {
      megallit();
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onLe);
      canvas.removeEventListener('pointerup', onFel);
      canvas.removeEventListener('webglcontextlost', onElveszett);
      canvas.removeEventListener('webglcontextrestored', onVissza);
      controls.dispose();
      lebont();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove(); reteg.remove(); riasztReteg.remove();
      gombok = [];
    },
  };
}

// ---------------------------------------------------------------- tolvaj-előnézet (ruhatár)
/**
 * Forgó tolvaj figura a ruhatárhoz; átlátszó háttérrel, egy talapzaton. Ha a WebGL-kontextus nem jön létre, vagy a renderelés
 * hibát dob, a viselt ruhás 2D rajz lép a helyére (E12: üres kártya soha). A kártyán a data-mod jelzi: „3d” vagy „2d”.
 */
export function keszitTolvajElonezet(container) {
  let utolsoRuha = 'kapucnis', ketD = null;
  const mutat2D = () => {                       // a 2D tartalék rajza a viselt ruhával
    ketD?.remove();
    ketD = ruhaRajz(utolsoRuha);
    container.appendChild(ketD);
    container.dataset.mod = '2d';
  };
  let renderer = null;
  try {
    // előzetes próba: a three.js hibát naplóz, ha a kontextus nem jön létre; itt csendben, a 2D tartalékra váltunk
    const probaVaszon = document.createElement('canvas');
    const proba = probaVaszon.getContext('webgl2') || probaVaszon.getContext('webgl');
    if (!proba) throw new Error('nincs WebGL');
    proba.getExtension('WEBGL_lose_context')?.loseContext();
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    if (!renderer.getContext()) throw new Error('nincs WebGL-kontextus');
  } catch (e) {
    try { renderer?.dispose(); } catch { /* már nincs mit */ }
    return tartalek2D();
  }
  function tartalek2D() {
    const ki = { ruha(id) { utolsoRuha = id; mutat2D(); }, megszuntet() { ketD?.remove(); ketD = null; } };
    return ki;
  }
  container.dataset.mod = '3d';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  // abszolút kitöltés: a vászon saját mérete nem hajthatja a kártya magasságát (különben a setSize visszacsatolással növeszti)
  canvas.style.cssText = 'display:block;position:absolute;inset:0;width:100%;height:100%;';
  container.appendChild(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 1.5, 4.6);
  camera.lookAt(0, 0.9, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a5a, 1.8));
  const nap = new THREE.DirectionalLight(0xffffff, 2.2);
  nap.position.set(2, 4, 3);
  scene.add(nap);
  const T = new Gyujto();
  T.add(GEO.henger, '#151515', [0, -0.12, 0], [1.75, 0.12, 1.75]);
  T.add(GEO.henger, '#FFD34D', [0, -0.1, 0], [1.6, 0.11, 1.6]);
  const talapzat = T.mesh(szinesAnyag(), { arnyek: false });
  scene.add(talapzat);
  let figura = null, elveszett = false, hibas = false;
  const forgo = new THREE.Group();
  scene.add(forgo);
  const meretez = () => {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(meretez);
  ro.observe(container);
  meretez();
  const ruha = id => {
    utolsoRuha = id;
    if (hibas || elveszett) { mutat2D(); return; }
    if (figura) { forgo.remove(figura); figura.userData.megszuntet(); }
    figura = tolvaj(id);
    forgo.add(figura);
  };
  /** A renderelés hibát dobott: leállítjuk a ciklust, a vászon eltűnik, a 2D rajz marad. */
  const hibaTartalek = () => {
    if (hibas) return;
    hibas = true;
    renderer.setAnimationLoop(null);
    canvas.style.display = 'none';
    mutat2D();
  };
  renderer.debug.onShaderError = () => hibaTartalek(); // a shaderhibát a three.js nem dobja: így is 2D tartalék (review-kod-E12-1 S3)
  renderer.setAnimationLoop(ts => {
    const t = ts / 1000;
    forgo.rotation.y = t * 0.9;
    if (figura) figura.position.y = Math.abs(Math.sin(t * 2.4)) * 0.06;
    try { renderer.render(scene, camera); } catch (e) { hibaTartalek(); }
  });
  const onElveszett = e => { e.preventDefault(); elveszett = true; if (figura) { forgo.remove(figura); figura.userData.megszuntet(); figura = null; } if (!hibas) mutat2D(); };
  const onVissza = () => { if (elveszett) { elveszett = false; if (!hibas) { ketD?.remove(); ketD = null; container.dataset.mod = '3d'; ruha(utolsoRuha); } } };
  canvas.addEventListener('webglcontextlost', onElveszett);
  canvas.addEventListener('webglcontextrestored', onVissza);
  ruha('kapucnis');
  return {
    ruha,
    megszuntet() {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      canvas.removeEventListener('webglcontextlost', onElveszett);
      canvas.removeEventListener('webglcontextrestored', onVissza);
      if (figura) figura.userData.megszuntet();
      talapzat.geometry.dispose(); talapzat.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      ketD?.remove(); ketD = null;
    },
  };
}
