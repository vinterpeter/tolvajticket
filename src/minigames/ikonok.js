// A feladványok kis képei (útmutató, fejléc) – vonalas ikonok a design stílusában.
import { ikon, svg } from './kozos.js';

const UTAK = {
  kulcsminta: ['M7 14a4 4 0 1 1 0-.01', 'M11 14h10', 'M17 14v3', 'M20 14v2'],
  szampar: ['M12 3a9 9 0 1 0 .01 0', 'M12 9a3 3 0 1 0 .01 0', 'M3.5 11h5.5M15 11h5.5M12 15v6'],
  aramkor: ['M13 2L4 14h7l-1 8 9-12h-7z'],
  robot: ['M5 9h14v10H5z', 'M12 9V5', 'M12 4.5a1 1 0 1 0 .01 0', 'M9 13.5h.01M15 13.5h.01', 'M9.5 16.5h5', 'M3 13v3M21 13v3'],
  allkep: ['M3 8h4l2-3h6l2 3h4v11H3z', 'M12 10a3.5 3.5 0 1 0 .01 0'],
  fajlkereso: ['M3 5h18v11H3z', 'M7 9l2 2-2 2', 'M11 13h4', 'M8 20h8M12 16v4'],
  kodfejto: ['M4 4h16v16H4z', 'M12 8a4 4 0 1 0 .01 0', 'M12 12l2-2', 'M6 20v1.5M18 20v1.5'],
  zoldhullam: ['M9 2h6v20H9z'],
};

export function tipusIkon(tipus, meret = 40) {
  const extra = tipus === 'zoldhullam'
    ? [svg('circle', { cx: 12, cy: 7, r: 2.2, fill: '#D9342B', stroke: 'none' }), svg('circle', { cx: 12, cy: 17, r: 2.2, fill: '#1F9D55', stroke: 'none' })]
    : [];
  return ikon(UTAK[tipus] ?? UTAK.robot, meret, extra);
}
