/** The title is drawn, not typed, so it is identical on machines without Impact. Each glyph sits on a 60x100 grid with chamfered corners. */
const G = 'M12 0H60V24H24V76H38V61H30V42H60V100H12L0 88V12Z', U = 'M0 0H23V76H37V0H60V88L48 100H12L0 88Z', N = 'M0 0H23L38 42V0H60V100H38L22 57V100H0Z',
  A = 'M12 0H48L60 12V100H37V71H23V100H0V12ZM23 23H37V50H23Z', M = 'M0 0H25L39 38L53 0H78V100H56V50L45 80H33L22 50V100H0Z', E = 'M0 0H54V24H23V38H48V60H23V76H54V100H0Z';
const row = (glyphs: [string, number][], y: number) => { let x = 0; return glyphs.map(([d, w]) => { const s = `<path transform="translate(${x} ${y})" d="${d}"/>`; x += w + 7; return s; }).join(''); };
/** N's stroke runs on into a barrel, which has just gone off. */
const BARREL = '<path d="M190 8H236V4H252V34H236V30H190Z"/>';
const star = (cx: number, cy: number, n: number, r0: number, r1: number, seed: number) => {
  let d = ''; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, k = Math.abs(Math.sin(seed + i * 12.9898) * 43758.5) % 1, r = i % 2 ? r0 : r1 * (0.62 + 0.38 * k); d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r * 0.86).toFixed(1)}`; } return d + 'Z';
};
const hole = (x: number, y: number, r: number, s: number) => `<path d="${star(x, y, 7, r * 1.05, r * 2, s)}" fill="#fff2cf"/><circle cx="${x}" cy="${y}" r="${r}" fill="#0c0604"/><path d="M${x - r * 0.8} ${y - r * 0.2}a${r * 0.85} ${r * 0.85} 0 0 1 ${r * 1.2} -${r * 0.6}" stroke="#7a3214" stroke-width="${r * 0.22}" fill="none"/>`;

export function logo(): string {
  const words = row([[G, 60], [U, 60], [N, 60]], 0) + BARREL + row([[G, 60], [A, 60], [M, 78], [E, 54]], 110);
  let ext = ''; for (let i = 9; i >= 1; i--) ext += `<use href="#gg-w" x="${-i * 0.9}" y="${i}" fill="${i > 7 ? '#120805' : '#7d1410'}"/>`;
  return `<svg class="logo" viewBox="-34 -22 372 250" role="img" aria-label="Gun Game"><defs>
<linearGradient id="gg-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe14a"/><stop offset=".42" stop-color="#ff8a1f"/><stop offset=".5" stop-color="#ff4a16"/><stop offset="1" stop-color="#e5172f"/></linearGradient>
<pattern id="gg-h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="3.5" cy="3.5" r="1.7" fill="#7d1410" opacity=".38"/></pattern>
<linearGradient id="gg-m" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="gg-k"><rect x="-40" y="-20" width="400" height="260" fill="url(#gg-m)"/></mask>
<g id="gg-w" fill-rule="evenodd">${words}</g></defs>
<g transform="skewX(-9) translate(20 0)">
<g class="logo-flash"><path d="${star(284, 19, 11, 17, 50, 2.3)}" fill="#ff5a1f"/><path d="${star(281, 19, 9, 12, 33, 5.1)}" fill="#ffd21f"/><path d="${star(276, 19, 7, 7, 17, 8.4)}" fill="#fffbe8"/></g>
<use href="#gg-w" stroke="#120805" stroke-width="12" stroke-linejoin="round"/>${ext}
<use href="#gg-w" fill="url(#gg-f)" stroke="#ffe9cf" stroke-width="2.2"/><g mask="url(#gg-k)"><use href="#gg-w" fill="url(#gg-h)"/></g>
${hole(12, 62, 6.5, 1)}${hole(99, 88, 5, 4)}${hole(152, 150, 7, 9)}${hole(228, 198, 5.5, 3)}${hole(88, 121, 4.5, 7)}</g></svg>`;
}
