#!/bin/sh
# Build (váz): a játék felülete a design után kerül ide (terv 8. pont: deno bundle → dist/web/ PWA + tolvajticket.html).
# Addig a web/ helyőrző oldalát másolja a kiadandó mappába. Hálózatot nem használ, semmit nem tölt fel.
set -e
cd "$(dirname "$0")"
rm -rf dist/web
mkdir -p dist/web
cp -R web/. dist/web/
ls -la dist/web
