// Zene (WebAudio, generált) és magyar felolvasás – a hackerszimulátor hangmotorja vidámabb dallammal.
// Felolvasás: mondatonként előbb az előre felvett Tünde Premium hangfájl (web/hang/, src/hang-index.js), ha nincs,
// az eszköz magyar hangja (Web Speech). K26: magyar hang nélkül a nem felvett mondat néma; a felirat mindig megjelenik.
import { HANG_INDEX } from './hang-index.js';
import { mondatokra, kulcs } from './beszed.js';
let ac = null, zeneGain = null, zajBuf = null, kovHang = 0, lepes = 0, idozito = null;
let zeneBe = true, felolvasasBe = true, huHang = null;
const S16 = 60 / 112 / 4;
const mtof = m => 440 * 2 ** ((m - 69) / 12);

// C – Am – F – G, ugrálós basszus és kémfilmes, de vidám dallam
const AKKORD = [0, -3, 5, 7];
const BASSZUS = [0, 12, 7, 12, 0, 12, 7, 10, 0, 12, 7, 12, 5, 7, 9, 11];
const DALLAM = { 0: 12, 3: 16, 6: 19, 8: 16, 10: 14, 12: 12, 16: 11, 19: 14, 22: 17, 24: 16, 26: 14, 28: 12 };

function hangValaszt() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').toLowerCase().startsWith('hu'));
  huHang = vs.find(v => /premium/i.test(v.name)) || vs.find(v => /enhanced/i.test(v.name)) || vs[0] || null;
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  hangValaszt();
  speechSynthesis.addEventListener?.('voiceschanged', hangValaszt);
}

function szint(freq, t, dur, tipus, vol, vagas) {
  const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
  o.type = tipus; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = vagas;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); g.connect(zeneGain); o.start(t); o.stop(t + dur + 0.02);
}
function zaj(t, dur, vol, tipus, freq) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = zajBuf; f.type = tipus; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(zeneGain); s.start(t); s.stop(t + dur + 0.02);
}
function lab(t) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.14);
  g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
  o.connect(g); g.connect(zeneGain); o.start(t); o.stop(t + 0.3);
}
function lepesJatszik(st, t) {
  const s16 = st % 16, ak = AKKORD[Math.floor(st / 16) % 4];
  if (s16 % 2 === 0) szint(mtof(36 + ak + BASSZUS[s16]), t, S16 * 1.6, 'triangle', 0.22, 700);
  if (s16 === 0 || s16 === 8) lab(t);
  if (s16 === 4 || s16 === 12) zaj(t, 0.1, 0.12, 'bandpass', 2000);
  zaj(t, 0.03, s16 % 2 ? 0.03 : 0.015, 'highpass', 8000);
  const m = DALLAM[st % 32];
  if (m !== undefined && st >= 32) szint(mtof(60 + ak + m), t, 0.18, 'square', 0.035, 2600);
}

function zeneIndit() {
  if (!ac || zeneGain) return;
  zeneGain = ac.createGain(); zeneGain.gain.value = zeneBe ? 0.45 : 0; zeneGain.connect(ac.destination);
  zajBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
  const d = zajBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  kovHang = ac.currentTime + 0.1;
  idozito = setInterval(() => { while (kovHang < ac.currentTime + 0.15) { lepesJatszik(lepes, kovHang); kovHang += S16; lepes = (lepes + 1) % 128; } }, 25);
}

function csipog(freq, dur, tipus = 'square', vol = 0.05, kesleltetes = 0) {
  if (!ac) return;
  const t = ac.currentTime + kesleltetes;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = tipus; o.frequency.value = freq; g.gain.setValueAtTime(vol, t);
  o.connect(g); g.connect(ac.destination);
  o.start(t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.stop(t + dur);
}

let beszedSzam = 0, forras = null;
const pufferek = new Map(), hianyzo = new Set();
function klip(nev) {
  if (!pufferek.has(nev)) {
    pufferek.set(nev, fetch(`hang/${nev}.mp3`)
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
      .then(b => new Promise((ok, nem) => ac.decodeAudioData(b, ok, nem))));
  }
  return pufferek.get(nev);
}
const halkit = v => { if (zeneGain && zeneBe) zeneGain.gain.setTargetAtTime(v, ac.currentTime, 0.1); };
function lejatszik(buf, szam) {
  return new Promise(kesz => {
    if (szam !== beszedSzam) return kesz();
    const s = ac.createBufferSource(), g = ac.createGain();
    g.gain.value = 1; s.buffer = buf; s.connect(g); g.connect(ac.destination);
    forras = s; s.onended = () => { if (forras === s) forras = null; kesz(); };
    s.start();
  });
}
function gepiHang(mondat, szam) {
  return new Promise(kesz => {
    if (!('speechSynthesis' in window) || szam !== beszedSzam) return kesz();
    if (!huHang) hangValaszt();
    if (!huHang) return kesz();
    const u = new SpeechSynthesisUtterance(mondat);
    u.lang = 'hu-HU'; u.voice = huHang; u.rate = 0.95;
    u.onend = u.onerror = () => kesz();
    speechSynthesis.speak(u);
  });
}
function elhallgat() {
  beszedSzam++;
  try { forras?.stop(); } catch { /* már leállt */ }
  forras = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) speechSynthesis.cancel();
}

export const hang = {
  /** Az első érintésre (Kezdés gomb): hangkörnyezet és zene. */
  indit() {
    if (ac) { ac.resume?.(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    zeneIndit();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) ac?.resume?.(); });
  },
  zene(be) { zeneBe = be; if (zeneGain) zeneGain.gain.setTargetAtTime(be ? 0.45 : 0, ac.currentTime, 0.05); },
  felolvasas(be) { felolvasasBe = be; if (!be) elhallgat(); },
  vanMagyarHang: () => !!huHang,
  /** A tesztkampónak: a felvétel nélküli (gépi hanggal vagy némán mondott) mondatok. */
  hianyzoMondatok: () => [...hianyzo],
  /** Felolvasás mondatonként: előre felvett hang, ha van; különben az eszköz magyar hangja (K26). */
  mond(szoveg) {
    if (!felolvasasBe) return;
    elhallgat();
    const szam = beszedSzam;
    (async () => {
      halkit(0.15);
      for (const m of mondatokra(szoveg)) {
        if (szam !== beszedSzam) return;
        const nev = HANG_INDEX[kulcs(m)];
        let szolt = false;
        if (nev && ac) { try { await lejatszik(await klip(nev), szam); szolt = true; } catch { /* gépi hang lesz */ } }
        if (!szolt) { hianyzo.add(kulcs(m)); await gepiHang(m, szam); }
      }
      if (szam === beszedSzam) halkit(0.45);
    })();
  },
  /** Rövid hangjelzések; mindegyiknek van képi párja az appban. */
  jelez(tipus) {
    if (tipus === 'koppintas') csipog(900, 0.04);
    else if (tipus === 'hiba') { csipog(220, 0.18, 'sawtooth', 0.06); csipog(160, 0.22, 'sawtooth', 0.06, 0.12); }
    else if (tipus === 'siker' || tipus === 'pontKesz') [0, 4, 7, 12].forEach((m, i) => csipog(mtof(72 + m), 0.14, 'square', 0.05, i * 0.08));
    else if (tipus === 'riasztas') for (let i = 0; i < 6; i++) csipog(i % 2 ? 660 : 880, 0.18, 'square', 0.06, i * 0.2);
    else if (tipus === 'szintlepes') [0, 4, 7, 12, 16, 19, 24].forEach((m, i) => csipog(mtof(67 + m), 0.16, 'triangle', 0.08, i * 0.09));
    else if (tipus === 'penz') [0, 7].forEach((m, i) => csipog(mtof(84 + m), 0.08, 'square', 0.04, i * 0.06));
  },
};
