// Apró DOM-segéd: minden szöveg textContent-ként kerül be (SER-12), HTML-t nem értelmez.
export function el(tag, attr = {}, ...gyerekek) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'disabled') e.disabled = !!v;
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const g of gyerekek.flat()) {
    if (g === null || g === undefined || g === false) continue;
    e.append(g instanceof Node ? g : document.createTextNode(String(g)));
  }
  return e;
}
export const ures = e => { while (e.firstChild) e.firstChild.remove(); return e; };
