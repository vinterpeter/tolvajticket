// three.js építőkockák a maketthez és a tolvajhoz: alapgeometriák és egy „gyűjtő”, amely sok kis darabot
// egyetlen csúcsszínes geometriába olvaszt (egy rajzolási hívás). Textúra nincs, minden flatShading.
import * as THREE from 'three';

const nx = g => (g.index ? g.toNonIndexed() : g);
// Háromszög keresztmetszetű tető: x irányú gerinc, alja y = 0, csúcsa y = 1,5, alapszélesség ≈ 1,73 (Minisziget).
const prizma = () => { const g = new THREE.CylinderGeometry(1, 1, 1, 3); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.translate(0, 0.5, 0); return g; };

/** Egységméretű alapformák (nem indexeltek; soha nem kerülnek közvetlenül Mesh-be, ezért nem kell őket felszabadítani). */
export const GEO = {
  doboz: nx(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)),   // alja y = 0
  dobozK: nx(new THREE.BoxGeometry(1, 1, 1)),                       // középre igazított
  henger: nx(new THREE.CylinderGeometry(0.5, 0.5, 1, 10).translate(0, 0.5, 0)),
  hengerK: nx(new THREE.CylinderGeometry(0.5, 0.5, 1, 10)),
  henger8: nx(new THREE.CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0)),
  gomb: nx(new THREE.SphereGeometry(0.5, 12, 8)),
  gombKis: nx(new THREE.SphereGeometry(0.5, 8, 6)),
  felgomb: nx(new THREE.SphereGeometry(0.5, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2)),
  kup: nx(new THREE.ConeGeometry(0.5, 1, 8).translate(0, 0.5, 0)),
  gula: nx(new THREE.ConeGeometry(0.5, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0)),
  ikoza: nx(new THREE.IcosahedronGeometry(0.5, 0)),
  okta: nx(new THREE.OctahedronGeometry(0.5, 0)),
  prizma: nx(prizma()),
  lap: nx(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),     // vízszintes, felfelé néz
  kor: nx(new THREE.CircleGeometry(0.5, 16).rotateX(-Math.PI / 2)),
  torusz: nx(new THREE.TorusGeometry(0.5, 0.1, 6, 14)),
  mosoly: nx(new THREE.TorusGeometry(0.5, 0.16, 4, 8, Math.PI).rotateZ(Math.PI)), // lefelé hajló félív
};

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _v = new THREE.Vector3(), _nm = new THREE.Matrix3();

/** Darabgyűjtő: add(geo, szín, [x,y,z], [sx,sy,sz], [rx,ry,rz]) → mesh(anyag) egyetlen összeolvasztott geometriával. */
export class Gyujto {
  constructor() { this.reszek = []; }
  add(geo, szin, pos, skala = [1, 1, 1], rot = [0, 0, 0]) {
    _e.set(rot[0], rot[1], rot[2], 'YXZ');
    _m.compose(_p.set(pos[0], pos[1], pos[2]), _q.setFromEuler(_e), _s.set(skala[0], skala[1], skala[2]));
    this.reszek.push({ g: geo, m: _m.clone(), c: new THREE.Color(szin) });
    return this;
  }
  /** Alul középre igazított doboz (x, y, z = az alja közepe). */
  doboz(x, y, z, w, h, d, szin, ry = 0) { return this.add(GEO.doboz, szin, [x, y, z], [w, h, d], [0, ry, 0]); }
  get ures() { return this.reszek.length === 0; }
  geometria() {
    let n = 0;
    for (const r of this.reszek) n += r.g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    let o = 0;
    for (const r of this.reszek) {
      const P = r.g.attributes.position.array, N = r.g.attributes.normal.array, db = P.length / 3;
      _nm.getNormalMatrix(r.m);
      for (let i = 0; i < db; i++) {
        _v.fromArray(P, i * 3).applyMatrix4(r.m).toArray(pos, (o + i) * 3);
        _v.fromArray(N, i * 3).applyMatrix3(_nm).normalize().toArray(nor, (o + i) * 3);
        col[(o + i) * 3] = r.c.r; col[(o + i) * 3 + 1] = r.c.g; col[(o + i) * 3 + 2] = r.c.b;
      }
      o += db;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeBoundingSphere();
    return g;
  }
  mesh(anyag, { arnyek = true, fogad = true } = {}) {
    const m = new THREE.Mesh(this.geometria(), anyag);
    m.castShadow = arnyek; m.receiveShadow = fogad;
    return m;
  }
}

/** Csúcsszínes, lapos árnyalású alapanyag. */
export const szinesAnyag = (extra = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, ...extra });

/** Egy objektumfa minden geometriáját és anyagát felszabadítja. */
export function felszabadit(obj) {
  const anyagok = new Set();
  obj.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(a => anyagok.add(a));
  });
  anyagok.forEach(a => a.dispose());
}

/** Szín sötétítése/világosítása (k < 1 sötétebb). */
export const arnyal = (szin, k) => '#' + new THREE.Color(szin).multiplyScalar(k).getHexString();
