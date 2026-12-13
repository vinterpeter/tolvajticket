// A felület DOM nélküli döntései (E8 kódreview 1. kör): a szülői rész életciklusa (D6), az Új játék kérdés-feltétele (SZK-12),
// a szülői írások sikertelensége és a lezáró újraszámolása adatváltozáskor. A `jatek` a jatek.js objektuma; időt nem olvas.

const mely = new WeakMap(); // jatek → hány szülői rész fut egymásba ágyazva

/**
 * A szülői rész (kérdés és nézet) futtatása szülői módban (D6): a megnyitástól a végéig `jatek.szuloNezet(true)`, utána – Mégse,
 * kivétel esetén is – `false`. Egymásba ágyazva a legkülső végéig marad szülői mód. Az `fn` eredményét adja vissza.
 */
export async function szuloModban(jatek, fn) {
  const n = mely.get(jatek) ?? 0;
  mely.set(jatek, n + 1);
  if (n === 0) jatek.szuloNezet(true);
  try {
    return await fn();
  } finally {
    const m = (mely.get(jatek) ?? 1) - 1;
    mely.set(jatek, m);
    if (m === 0) jatek.szuloNezet(false);
  }
}

/** Új játék előtt szülői kérdés kell-e: törlődő haladásnál vagy csak olvasható (jövőbeli) mentésnél, kivéve a szülői sarokból. */
export const kellSzuloKerdes = ({ csakOlvas, haladas, szuloKesz }) => !szuloKesz && (!!csakOlvas || !!haladas);

/** Szülői sarok írása (`ir()` → íródott-e): hamisnál egyszer `onHiba()`; az eredményt adja vissza. */
export function szuloIras(ir, onHiba) {
  const ok = ir() !== false;
  if (!ok) onHiba();
  return ok;
}

const korlatFelold = a => JSON.stringify([a?.korlat ?? null, a?.felold ?? null]);
/**
 * A lezáró új állapota adatváltozás után (szülői sarok, másik lap `storage` eseménye). `uj`: a `jatek.lezaroAllapot()`. Ami eddig
 * állt, csak korlát- vagy feloldás-változásra tűnik el (az Adatok törlése vagy más adat nem nyit); bezárni bármi bezárhat.
 */
export function lezaroUjra({ eddig, uj, elotte, utana }) {
  if (uj) return true;
  return !!eddig && korlatFelold(elotte) === korlatFelold(utana);
}
