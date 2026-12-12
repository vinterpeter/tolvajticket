#!/bin/sh
# Build (terv 8. pont): deno bundle → dist/web/ (PWA: index.html, sw.js, manifest, ikonok, betűk) és dist/tolvajticket.html
# (egyetlen fájl, minden beágyazva, service worker nélkül). Hálózatot nem használ, semmit nem tölt fel.
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir -p dist/web/fonts
deno bundle --platform browser --minify --import-map import_map.json -o dist/bundle.js src/app.js
cp web/fonts/*.woff2 dist/web/fonts/
mkdir -p dist/web/hang && cp web/hang/*.mp3 dist/web/hang/
cp web/manifest.webmanifest web/ikon-192.png web/ikon-512.png web/apple-touch-icon.png dist/web/
python3 - <<'PY'
import base64, hashlib, json, os, re
tpl = open('web/index.template.html', encoding='utf-8').read()
js = open('dist/bundle.js', encoding='utf-8').read().replace('</script', '<\\/script')
css_alap = open('src/ui/tokens.css', encoding='utf-8').read() + '\n' + open('src/ui/app.css', encoding='utf-8').read()
for f in sorted(os.listdir('src/minigames')) if os.path.isdir('src/minigames') else []:
    if f.endswith('.css'): css_alap += '\n' + open('src/minigames/' + f, encoding='utf-8').read()
betuk = open('web/fonts/fonts.css', encoding='utf-8').read()
def beagyaz(css):
    return re.sub(r'url\(fonts/([^)]+)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode(open('web/fonts/' + m.group(1), 'rb').read()).decode() + ')', css)
apple = 'data:image/png;base64,' + base64.b64encode(open('web/apple-touch-icon.png', 'rb').read()).decode()
def keszit(css, fej, sw):
    return tpl.replace('<!--FEJ-->', fej).replace('/*CSS*/', css).replace('/*BUNDLE*/', js).replace('<!--SW-->', sw)
# egyfájlos
open('dist/tolvajticket.html', 'w', encoding='utf-8').write(keszit(beagyaz(betuk) + '\n' + css_alap, f'<link rel="apple-touch-icon" href="{apple}">', ''))
# PWA
fej = '<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<link rel="icon" href="ikon-192.png">'
sw_reg = "<script>if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));</script>"
html = keszit(betuk + '\n' + css_alap, fej, sw_reg)
open('dist/web/index.html', 'w', encoding='utf-8').write(html)
fajlok = ['./', 'index.html', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png', 'apple-touch-icon.png'] + ['fonts/' + f for f in sorted(os.listdir('dist/web/fonts'))] + ['hang/' + f for f in sorted(os.listdir('dist/web/hang'))]
h = hashlib.sha256()
for f in fajlok[1:]: h.update(open('dist/web/' + f, 'rb').read())
sw = open('web/sw.template.js', encoding='utf-8').read().replace('__VERZIO__', h.hexdigest()[:12]).replace('__FAJLOK__', json.dumps(fajlok))
open('dist/web/sw.js', 'w', encoding='utf-8').write(sw)
PY
rm dist/bundle.js
cp dist/tolvajticket.html dist/web/tolvajticket.html
du -sh dist/web dist/tolvajticket.html
