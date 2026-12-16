#!/bin/sh
# A most élő (régi, v1) build előállítása a helyi tesztszerver /regi/ útvonalához (terv 8. pont, D22).
# A 0cf0a88 fáját git archive-val kibontja (dist/.regi-forras/), ott lefuttatja annak saját build.sh-ját,
# az eredmény dist/web → dist/regi/. Hálózatot nem használ. Bármilyen hiba nem-nulla kilépéssel áll meg (nincs csendes kihagyás).
set -eu
cd "$(dirname "$0")/.."
REGI=0cf0a88
FORRAS=dist/.regi-forras
git cat-file -e "$REGI^{commit}"
mkdir -p dist
rm -rf "$FORRAS" dist/regi
mkdir -p "$FORRAS"
git archive "$REGI" | tar -x -C "$FORRAS"
(cd "$FORRAS" && sh build.sh)
test -f "$FORRAS/dist/web/index.html"
mkdir -p dist/regi
cp -R "$FORRAS/dist/web/." dist/regi/
echo "$REGI" > dist/regi/regi-commit.txt
test -f dist/regi/index.html
echo "régi build kész: dist/regi/ ($REGI)"
