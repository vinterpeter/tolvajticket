// Fájlbejárás a forrásra vonatkozó tesztekhez.
export function walk(dir) {
  const ki = [];
  for (const e of Deno.readDirSync(dir)) {
    const p = `${dir.replace(/\/$/, '')}/${e.name}`;
    if (e.isDirectory) ki.push(...walk(p)); else ki.push(p);
  }
  return ki;
}
