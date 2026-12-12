# TolvajTicket

Vicces, erőszakmentes, magyar nyelvű 3D-s rablós játék gyerekeknek: egy „bűnözői ticketrendszerben” munkákat kap a
játékos, és kicsi, élő 3D-s makettekben teljesíti őket logikai feladványokkal (2. osztályos tananyag: összeadás, kivonás,
minták, óra, irányok, térlátás, következtetés). Offline is fut (PWA), elsődlegesen iPad minire.

- Forrás: `src/` (a játéklogika tiszta modulokban: `state.js`, `mentes.js`, `puzzles/`, `sites/`)
- Tesztek: `deno task teszt` (gyors), `deno task teszt:lassu` (teljes)
- Build: `sh build.sh` → `dist/web/`
- three.js 0.187 a `vendor/` mappában (MIT licenc)
