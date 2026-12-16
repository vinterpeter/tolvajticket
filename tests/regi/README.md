# Befagyasztott régi betöltő

A `0cf0a88` véglegesítés (a most élő, „v1” build) `src/mentes.js`-e és a tranzitív importjai (`state.js`, `nehezseg.js`,
`data/{szamok,tickets,helyszinek,shop}.js`, `lib/{rng,magyar}.js`), változatlanul: `git archive 0cf0a88 <fájlok> | tar -x -C tests/regi`.

**Nem szabad szerkeszteni.** A szerződéstesztek (VIS-05, MER-04) azt mérik vele, hogyan olvassa a régi build az új mentést;
ha módosul, a teszt semmit sem bizonyít. Csak a `tests/` alól importáld, a játék kódja nem hivatkozik rá.

A `src/tarolo.js` (a régi localStorage-héj) ugyanígy, változatlanul: `git show 0cf0a88:src/tarolo.js > tests/regi/src/tarolo.js`
(az E2-JAV-2 együttélési teszt a valódi régi tárolóval írja a közös Storage-utánzatot).
