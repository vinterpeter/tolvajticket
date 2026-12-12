// A tolvaj figura (kb. 1,7 m): vidám, kerekded, low-poly; a kinézet a ruhától függ (shop.js: kapucnis, bohoc,
// postas, takarito). Egyetlen csúcsszínes mesh (egy rajzolási hívás); arca +z felé néz, talpa y = 0-n.
import * as THREE from 'three';
import { GEO, Gyujto, szinesAnyag } from './sites/epito.js';

const BOR = '#f4c58e', PIRK = '#f59a8b', FEHER = '#ffffff', FEKETE = '#1b1b1f';

// Ruhánként a fő színek.
const RUHA = {
  kapucnis: { test: '#2c2e3a', kar: '#2c2e3a', lab: '#3b3f4c', cipo: '#f2f2f2', kez: BOR },
  bohoc: { test: '#e63946', kar: '#3a86ff', lab: '#2a9d8f', cipo: '#e63946', kez: FEHER },
  postas: { test: '#2f5fae', kar: '#2f5fae', lab: '#1d3557', cipo: '#3b2a20', kez: BOR },
  takarito: { test: '#ffd166', kar: '#ffd166', lab: '#2a9d8f', cipo: '#5a4636', kez: '#7bd389' },
};

function alap(G, s, ruhaId) {
  const bohoc = ruhaId === 'bohoc';
  // cipők és lábak
  for (const x of [-0.13, 0.13]) {
    G.add(GEO.gomb, s.cipo, [x, 0.07, 0.05], bohoc ? [0.22, 0.15, 0.44] : [0.17, 0.13, 0.3]);
    G.add(GEO.henger, s.lab, [x, 0.08, 0], bohoc ? [0.24, 0.5, 0.24] : [0.17, 0.48, 0.17]);
  }
  // törzs (kerekded)
  G.add(GEO.gomb, s.test, [0, 0.84, 0], [0.54, 0.66, 0.44]);
  // karok (kissé kifelé) és kezek
  for (const o of [-1, 1]) {
    G.add(GEO.hengerK, s.kar, [o * 0.31, 0.86, 0], [0.13, 0.42, 0.13], [0, 0, o * 0.38]);
    G.add(GEO.gomb, s.kez, [o * 0.39, 0.64, 0.02], [0.14, 0.14, 0.14]);
  }
  // fej és arc
  G.add(GEO.gomb, BOR, [0, 1.38, 0], [0.56, 0.54, 0.54]);
  for (const o of [-1, 1]) {
    G.add(GEO.gomb, FEHER, [o * 0.095, 1.42, 0.225], [0.13, 0.15, 0.1]);
    G.add(GEO.gombKis, FEKETE, [o * 0.09, 1.415, 0.27], [0.065, 0.075, 0.04]);
    G.add(GEO.gombKis, FEHER, [o * 0.08, 1.435, 0.29], [0.022, 0.022, 0.012]); // csillanás
    G.add(GEO.gombKis, PIRK, [o * 0.17, 1.33, 0.2], [0.08, 0.05, 0.03]);       // pirospozsgás arc
  }
  G.add(GEO.mosoly, '#7a2e1f', [0, 1.315, 0.255], [0.11, 0.09, 0.1]);
  if (!bohoc) G.add(GEO.gombKis, '#e8a874', [0, 1.37, 0.275], [0.07, 0.06, 0.06]); // orr
}

const RUHAK = {
  kapucnis(G) {
    G.add(GEO.gomb, '#23252f', [0, 1.41, -0.06], [0.64, 0.62, 0.6]);            // kapucni a fej mögött
    G.add(GEO.torusz, '#23252f', [0, 1.38, 0.12], [0.5, 0.54, 0.5]);            // kapucni pereme az arc körül
    G.add(GEO.hengerK, FEKETE, [0, 1.425, 0.005], [0.555, 0.1, 0.545]);        // szemmaszk
    G.add(GEO.gomb, '#d9c9a3', [0, 0.95, -0.3], [0.42, 0.46, 0.36]);            // zsák a hátán
    G.add(GEO.hengerK, '#a8956a', [0, 1.19, -0.27], [0.1, 0.08, 0.1]);
    G.add(GEO.doboz, '#3d4050', [0, 0.62, 0.21], [0.3, 0.14, 0.04]);            // kenguruzseb
  },
  bohoc(G) {
    G.add(GEO.gomb, '#e63946', [0, 1.36, 0.29], [0.13, 0.13, 0.13]);            // piros orr
    G.add(GEO.torusz, FEHER, [0, 1.13, 0], [0.48, 0.48, 0.9], [Math.PI / 2, 0, 0]); // fodros gallér
    for (const [y, c] of [[0.96, '#ffd166'], [0.8, '#3a86ff'], [0.64, '#ffd166']]) G.add(GEO.gombKis, c, [0, y, 0.22], [0.09, 0.09, 0.06]);
    for (const o of [-1, 1]) {
      G.add(GEO.ikoza, '#ff8c1a', [o * 0.26, 1.45, -0.04], [0.24, 0.24, 0.24]); // narancs hajtincsek
      G.add(GEO.ikoza, '#ff8c1a', [o * 0.22, 1.3, -0.08], [0.18, 0.18, 0.18]);
    }
    G.add(GEO.kup, '#8e44ad', [0.04, 1.6, -0.02], [0.24, 0.32, 0.24], [0, 0, -0.18]); // kis csákó
    G.add(GEO.gombKis, '#ffd166', [0.1, 1.92, -0.02], [0.08, 0.08, 0.08]);
    G.add(GEO.gomb, FEHER, [0, 1.3, 0.22], [0.22, 0.12, 0.08]);                 // fehér száj körül
    G.add(GEO.mosoly, '#c0392b', [0, 1.315, 0.262], [0.12, 0.1, 0.1]);
  },
  postas(G) {
    G.add(GEO.henger, '#2f5fae', [0, 1.55, 0], [0.56, 0.14, 0.56]);             // sapka
    G.add(GEO.henger, '#1d3557', [0, 1.55, 0], [0.58, 0.04, 0.58]);
    G.add(GEO.doboz, '#1d3557', [0, 1.55, 0.29], [0.34, 0.03, 0.16]);           // simléder
    G.add(GEO.gombKis, '#ffd166', [0, 1.62, 0.28], [0.07, 0.07, 0.03]);         // jelvény
    G.add(GEO.hengerK, '#ffd166', [0, 0.7, 0], [0.52, 0.06, 0.44]);             // sárga öv-csík
    G.add(GEO.doboz, '#8b5a2b', [0.36, 0.6, 0.06], [0.14, 0.3, 0.36]);          // levéltáska
    G.add(GEO.doboz, '#a46a35', [0.44, 0.78, 0.06], [0.02, 0.1, 0.36]);
    G.add(GEO.doboz, FEHER, [0.36, 0.86, 0.1], [0.08, 0.1, 0.22]);              // kilógó levél
    G.add(GEO.dobozK, '#6b4220', [0.04, 0.98, 0.17], [0.05, 0.62, 0.04], [0, 0, 0.75]); // táskaszíj
    G.add(GEO.gombKis, '#ffd166', [-0.12, 0.98, 0.21], [0.06, 0.06, 0.03]);
  },
  takarito(G) {
    G.add(GEO.gomb, '#2a9d8f', [0, 0.74, 0], [0.58, 0.48, 0.48]);               // overál alja
    G.add(GEO.doboz, '#2a9d8f', [0, 0.82, 0.17], [0.3, 0.26, 0.08]);            // mellény-rész
    for (const o of [-1, 1]) G.add(GEO.dobozK, '#2a9d8f', [o * 0.12, 1.02, 0.12], [0.06, 0.32, 0.06], [0.35, 0, 0]);
    G.add(GEO.gombKis, '#ffd166', [0, 0.9, 0.22], [0.06, 0.06, 0.03]);
    G.add(GEO.felgomb, '#e63946', [0, 1.46, -0.01], [0.6, 0.42, 0.6]);          // piros kendő
    G.add(GEO.gombKis, '#e63946', [0, 1.5, -0.3], [0.12, 0.1, 0.1]);
    // vödör a jobb kézben
    G.add(GEO.henger, '#8d99ae', [0.48, 0.24, 0.08], [0.3, 0.32, 0.3]);
    G.add(GEO.henger, '#5ec8f0', [0.48, 0.53, 0.08], [0.26, 0.02, 0.26]);
    G.add(GEO.torusz, '#5a6475', [0.48, 0.6, 0.08], [0.24, 0.24, 0.24]);
    // felmosó a bal kézben
    G.add(GEO.hengerK, '#a0522d', [-0.42, 0.78, 0.12], [0.05, 1.4, 0.05], [0.12, 0, 0.08]);
    G.add(GEO.gomb, '#f1faee', [-0.48, 0.1, 0.03], [0.32, 0.18, 0.24]);
  },
};

/** Tolvaj figura a ruha szerint. A visszaadott Group userData.megszuntet() felszabadítja a GPU-erőforrásokat. */
export function tolvaj(ruhaId = 'kapucnis') {
  const id = RUHA[ruhaId] ? ruhaId : 'kapucnis';
  const G = new Gyujto();
  alap(G, RUHA[id], id);
  RUHAK[id](G);
  const mesh = G.mesh(szinesAnyag({ roughness: 0.7 }), { arnyek: true, fogad: false });
  const csoport = new THREE.Group();
  csoport.add(mesh);
  csoport.name = `tolvaj-${id}`;
  csoport.userData.ruha = id;
  csoport.userData.megszuntet = () => { mesh.geometry.dispose(); mesh.material.dispose(); };
  return csoport;
}
