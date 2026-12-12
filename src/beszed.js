// Felolvasás előkészítése (tiszta): mondatokra bontás, kulcs az előre felvett hangfájlokhoz, kiejthető alak.
/** Mondatokra bont; a sorszám utáni pont („3. szint”) nem mondatvég. */
export function mondatokra(szoveg) {
  return String(szoveg).replace(/\s+/g, ' ').trim().split(/(?<=(?:[^\d\s][.!?]|[!?]))\s+(?=\S)/).map(m => m.trim()).filter(Boolean);
}
/** Egy mondat kulcsa: egységes szóközök, mondatvégi írásjel. */
export function kulcs(mondat) {
  const m = String(mondat).normalize('NFC').replace(/\s+/g, ' ').trim();
  return /[.!?]$/.test(m) ? m : `${m}.`;
}
/** Kiejthető alak a gépi hangnak: ezres tagolás nélkül, „Ft” → „forint”, gondolatjel → vessző. */
export function kiejtes(mondat) {
  return kulcs(mondat)
    .replace(/(\d)\s(?=\d{3}\b)/g, '$1')
    .replace(/\bFt\b/g, 'forint')
    .replace(/\s[–—-]\s/g, ', ');
}
