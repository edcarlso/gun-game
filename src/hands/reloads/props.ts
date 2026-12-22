import * as THREE from 'three';
import { sculpt, type Sculpt, type Surf } from '../../core/sculpt';

/** Loose ammunition. Every prop points down -Z with its origin at the centre, unless noted. Prototypes are cached; clones share geometry. */
const cache = new Map<string, THREE.Group>();
const make = (key: string, f: (s: Sculpt) => void) => { let g = cache.get(key); if (!g) { const s = sculpt(key); f(s); cache.set(key, (g = s.build())); g.traverse((o) => { o.castShadow = o.receiveShadow = false; }); } const w = new THREE.Group(); w.add(g.clone(true)); return w; };
const BRASS: Surf = ['gold', '#f0b83c'], COPPER: Surf = ['gold', '#d6763c'], DARK: Surf = ['polymer', '#1d1f24'], STEEL: Surf = ['steel', '#c2c8d0'], RED: Surf = ['paint', '#d92a1c'], OLIVE: Surf = ['paint', '#5d6b34'], YEL: Surf = ['paint', '#ffc41f'];

function cart(s: Sculpt, r: number, len: number, bullet: Surf, x = 0, y = 0, z = 0, seg = 10) {
  const put = (f: Surf, prof: [number, number][]) => { const g = new THREE.LatheGeometry(prof.map((q) => new THREE.Vector2(q[0], q[1] - len / 2)), seg); g.rotateX(-Math.PI / 2); g.translate(x, y, z); s.geo(f, g); };
  put(BRASS, [[0, 0], [r * 1.12, 0], [r * 1.12, len * 0.045], [r * 0.9, len * 0.06], [r, len * 0.085], [r, len * 0.56], [r * 0.74, len * 0.66]]); put(bullet, [[r * 0.72, len * 0.65], [r * 0.7, len * 0.78], [r * 0.42, len * 0.93], [0, len]]);
}
export const cartridge = (r = 0.0055, len = 0.05) => make(`cart${r}${len}`, (s) => cart(s, r, len, COPPER));
/** Elephant gun rounds: cigars that hate you. */
export const nitro = () => make('nitro', (s) => cart(s, 0.0105, 0.105, ['steel', '#dfe4ea'], 0, 0, 0, 14));
export const shell = () => make('shell', (s) => { s.cyl(RED, 0.0102, 0.0102, 0.05, { p: [0, 0, -0.007] }, 'z', 12).cyl(BRASS, 0.0108, 0.0108, 0.018, { p: [0, 0, 0.026] }, 'z', 12).cyl(BRASS, 0.0122, 0.0122, 0.003, { p: [0, 0, 0.0345] }, 'z', 12).cyl(['matte', '#f3e3c2'], 0.006, 0.0095, 0.003, { p: [0, 0, -0.0325] }, 'z', 10); });
export const empties = () => make('emptyshell', (s) => { s.tube(RED, 0.0102, 0.0088, 0.05, { p: [0, 0, -0.007] }, 'z', 12).cyl(BRASS, 0.0108, 0.0108, 0.018, { p: [0, 0, 0.026] }, 'z', 12).cyl(BRASS, 0.0122, 0.0122, 0.003, { p: [0, 0, 0.0345] }, 'z', 12); });
export const brass = (r = 0.0055, len = 0.03) => make(`brass${r}${len}`, (s) => { s.tube(BRASS, r, r * 0.8, len, undefined, 'z', 10).cyl(BRASS, r * 1.12, r * 1.12, len * 0.08, { p: [0, 0, len / 2] }, 'z', 10); });
export const forty = (spent = false) => make('forty' + spent, (s) => {
  if (spent) { s.tube(['steel', '#d9dde2'], 0.0205, 0.0175, 0.05, { p: [0, 0, 0.022] }, 'z', 16).cyl(['steel', '#d9dde2'], 0.0225, 0.0225, 0.005, { p: [0, 0, 0.0475] }, 'z', 16).cyl(DARK, 0.016, 0.016, 0.003, { p: [0, 0, 0.03] }, 'z', 12); return; }
  s.cyl(['steel', '#d9dde2'], 0.0205, 0.0205, 0.045, { p: [0, 0, 0.026] }, 'z', 16).cyl(['steel', '#d9dde2'], 0.0225, 0.0225, 0.005, { p: [0, 0, 0.0475] }, 'z', 16).cyl(OLIVE, 0.0195, 0.0195, 0.022, { p: [0, 0, -0.007] }, 'z', 16);
  s.lathe(BRASS, [[0.0195, 0.018], [0.0192, 0.03], [0.016, 0.042], [0.009, 0.05], [0, 0.052]], { r: [-Math.PI / 2, 0, 0] }, 16);
});
/** Loader disc at the origin, cartridges on a circle pointing -Z. */
export const speedloader = (n: number, r: number, cr: number) => make(`loader${n}${r.toFixed(4)}`, (s) => {
  s.cyl(DARK, r + cr * 1.2, r + cr * 1.3, 0.012, { p: [0, 0, 0.02] }, 'z', 20).cyl(['paint', '#ff5a1f'], cr * 1.7, cr * 1.3, 0.018, { p: [0, 0, 0.034] }, 'z', 12);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; cart(s, cr, 0.044, COPPER, Math.sin(a) * r, Math.cos(a) * r, -0.006, 8); }
});
/** Stripper clip standing on Y, bullets toward -Z. */
export const clip = (n: number, r: number, len: number) => make(`clip${n}${r}${len}`, (s) => { for (let i = 0; i < n; i++) cart(s, r, len, COPPER, 0, (i - (n - 1) / 2) * r * 2.25, 0, 8); s.box(STEEL, r * 2.6, n * r * 2.3 + 0.006, 0.004, { p: [0, 0, len / 2 - 0.001] }).box(STEEL, r * 2.8, n * r * 2.3 + 0.006, 0.0015, { p: [0, 0, len / 2 - 0.007] }); });
/** A length of linked belt: starts at the origin and drapes along +X then down. */
export const belt = (n: number, r: number, len: number, bullet: 'copper' | 'gold40' = 'copper') => make(`belt${n}${r}${len}${bullet}`, (s) => {
  const c = new THREE.CatmullRomCurve3([[0, 0], [-r * 6, r * 1.5], [-r * 11, -r * 2], [-r * 13, -r * 10], [-r * 12, -r * 20]].map((p) => v(p[0]!, p[1]!))), pts = c.getSpacedPoints(n - 1);
  pts.forEach((p, i) => { if (bullet === 'copper') cart(s, r, len, COPPER, p.x, p.y, 0, 7); else { s.cyl(STEEL, r, r, len * 0.5, { p: [p.x, p.y, len * 0.22] }, 'z', 10).cyl(OLIVE, r * 0.96, r * 0.96, len * 0.24, { p: [p.x, p.y, -len * 0.12] }, 'z', 10).sphere(BRASS, r * 0.94, { p: [p.x, p.y, -len * 0.24], s: [1, 1, 1.3] }, 10); } if (i) { const q = pts[i - 1]!; s.box(['steel', '#6d737c'], r * 2.4, r * 0.5, len * 0.16, { p: [(p.x + q.x) / 2, (p.y + q.y) / 2, len * 0.14], r: [0, 0, Math.atan2(p.y - q.y, p.x - q.x)] }); } });
});
const v = (x: number, y: number) => new THREE.Vector3(x, y, 0);
export const ammoBox = () => make('ammobox', (s) => { s.rbox(OLIVE, 0.11, 0.17, 0.24, 0.006).box(['paint', '#48542a'], 0.114, 0.02, 0.244, { p: [0, 0.075, 0] }).pipe(STEEL, [[0, 0.085, 0.05], [0, 0.11, 0.045], [0, 0.11, -0.045], [0, 0.085, -0.05]], 0.004).box(YEL, 0.112, 0.03, 0.12, { p: [0, 0.01, 0] }); });
/** Generic 84 mm class round: fat body, fins at +Z. */
export const rocket = (r = 0.04, len = 0.42) => make(`rocket${r}${len}`, (s) => {
  s.cyl(OLIVE, r, r, len * 0.42, { p: [0, 0, -len * 0.08] }, 'z', 18).cyl(YEL, r * 1.02, r * 1.02, len * 0.035, { p: [0, 0, -len * 0.2] }, 'z', 18).cone(OLIVE, r, len * 0.24, { p: [0, 0, -len * 0.4] }, 'z', 18).cyl(STEEL, r * 0.22, r * 0.3, len * 0.05, { p: [0, 0, -len * 0.505] }, 'z', 10).cyl(['gunmetal', '#4a5058'], r * 0.55, r * 0.62, len * 0.34, { p: [0, 0, len * 0.3] }, 'z', 14);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; s.box(DARK, 0.003, r * 0.8, len * 0.13, { p: [Math.sin(a) * r * 0.85, Math.cos(a) * r * 0.85, len * 0.4], r: [0, 0, -a] }); }
});
export const fuelCan = () => make('fuelcan', (s) => { s.capsule(RED, 0.045, 0.13).cyl(STEEL, 0.014, 0.016, 0.03, { p: [0, 0.12, 0] }, 'y', 12).torus(YEL, 0.0465, 0.004, { r: [Math.PI / 2, 0, 0] }).cyl(DARK, 0.022, 0.022, 0.012, { p: [0, 0.138, 0] }, 'y', 8); });
/** Enormous ammunition drum, axis Z. */
export const drum = (r = 0.17, len = 0.3) => make(`drum${r}${len}`, (s) => {
  s.cyl(['paint', '#8c949c'], r, r, len, undefined, 'z', 28); for (const z of [-0.48, -0.16, 0.16, 0.48]) s.torus(STEEL, r, 0.006, { p: [0, 0, z * len] }, Math.PI * 2, 28);
  s.cyl(YEL, r * 0.7, r * 0.7, len + 0.012, undefined, 'z', 6).cyl(DARK, r * 0.5, r * 0.5, len + 0.02, undefined, 'z', 20).cyl(STEEL, r * 0.16, r * 0.16, len + 0.05, undefined, 'z', 12); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; s.cyl(BRASS, 0.012, 0.012, len + 0.03, { p: [Math.sin(a) * r * 0.36, Math.cos(a) * r * 0.36, 0] }, 'z', 8); }
});
/** Black tape around two magazines. Size in metres, centred. */
export const tape = (w: number, h: number, d: number) => make(`tape${w.toFixed(3)}${d.toFixed(3)}`, (s) => { s.rbox(['matte', '#d8d2c0'], w, h, d, 0.003).box(['matte', '#c4bda8'], w * 1.02, h * 0.12, d * 1.02, { p: [0, h * 0.2, 0] }); });
