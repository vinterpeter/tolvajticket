// Alkalmazásikonok a design színeivel (Bangers betű, sárga–piros, fekete körvonal). Egyszer kell futtatni:
// node tools/ikonok.mjs  → web/ikon-512.png, web/ikon-192.png, web/apple-touch-icon.png
import { chromium } from '/opt/homebrew/lib/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
const betu = readFileSync(new URL('../web/fonts/FeVQS0BTqb0h60ACH55Q2J5hm24.woff2', import.meta.url)).toString('base64');
const html = m => `<html><head><style>
@font-face{font-family:B;src:url(data:font/woff2;base64,${betu})}
body{margin:0;width:${m}px;height:${m}px;background:#FFD34D;display:grid;place-items:center;overflow:hidden;
background-image:radial-gradient(#F3C64F ${m/80}px,transparent ${m/60}px);background-size:${m/10}px ${m/10}px}
.k{width:${m*0.74}px;height:${m*0.74}px;border-radius:50%;background:#D9342B;border:${m*0.035}px solid #151515;box-shadow:${m*0.03}px ${m*0.03}px 0 #151515;
display:grid;place-items:center;transform:rotate(-6deg)}
.t{font-family:B;font-size:${m*0.42}px;color:#fff;-webkit-text-stroke:${m*0.012}px #151515;text-shadow:${m*0.02}px ${m*0.02}px 0 #151515;letter-spacing:.02em;line-height:1}
.m{position:absolute;top:${m*0.4}px;width:${m*0.5}px;height:${m*0.1}px}
</style></head><body><div class="k"><div class="t">TT</div></div></body></html>`;
const b = await chromium.launch();
for (const [m, nev] of [[512, 'ikon-512.png'], [192, 'ikon-192.png'], [180, 'apple-touch-icon.png']]) {
  const p = await b.newPage({ viewport: { width: m, height: m } });
  await p.setContent(html(m)); await p.waitForTimeout(200);
  await p.screenshot({ path: new URL(`../web/${nev}`, import.meta.url).pathname });
  await p.close();
}
await b.close();
