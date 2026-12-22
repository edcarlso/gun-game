import * as THREE from 'three';
import type { Color, Xf } from '../../core/sculpt';
import { dot, fill, grad, line, poly, seeded, star, txt, type Painter } from '../smash/atlas';
import { compact } from '../boom/compact';
import { Kit } from '../smash/kit';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Everything painted in the museum (pictures, pots, placards, banners) shares this one sheet and one material, so a gallery wall costs
 * one draw per picture and all the labels together cost one. Same idea as smash/atlas, kept apart because the paintings are large.
 */
interface Tile { id: string; w: number; h: number; paint: Painter; x: number; y: number }
const SIZE = 2048, tiles = new Map<string, Tile>();
export const SHEET = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.06 });
SHEET.name = 'museum_sheet'; SHEET.userData.shared = true;
const SERIF = '700 {}px Georgia, "Times New Roman", serif', ITAL = 'italic 400 {}px Georgia, "Times New Roman", serif';
const tile = (id: string, w: number, h: number, paint: Painter) => { tiles.set(id, { id, w, h, paint, x: 0, y: 0 }); };

function build() {
  const k = matchMedia('(pointer: coarse)').matches ? 0.5 : 1, c = document.createElement('canvas'); c.width = c.height = SIZE * k; const g = c.getContext('2d')!; g.scale(k, k);
  const sky = new Int32Array(SIZE / 16);
  for (const t of [...tiles.values()].sort((a, b) => b.h - a.h || b.w - a.w)) {
    const n = Math.ceil(t.w / 16); let best = 1e9; for (let i = 0; i + n <= sky.length; i++) { let y = 0; for (let j = 0; j < n; j++) y = Math.max(y, sky[i + j]!); if (y < best) { best = y; t.x = i * 16; } }
    t.y = best; sky.fill(best + t.h, t.x / 16, t.x / 16 + n); if (best + t.h > SIZE) console.error(`museum sheet full at ${t.id}`);
    g.save(); g.beginPath(); g.rect(t.x, t.y, t.w, t.h); g.clip(); g.translate(t.x, t.y); g.lineCap = g.lineJoin = 'round'; t.paint(g, t.w, t.h); g.restore();
  }
  const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; m.userData.shared = true; SHEET.map = m; SHEET.needsUpdate = true;
}
/** Give a geometry a tile and a tint, ready to draw with SHEET. Returns it non-indexed. */
export function sheetGeo(id: string, geo: THREE.BufferGeometry, t?: Xf, tint: Color = '#fff'): THREE.BufferGeometry {
  if (!SHEET.map) build();
  const g = geo.index ? geo.toNonIndexed() : geo, q = tiles.get(id); if (!q) throw new Error(`no museum tile ${id}`);
  const uv = g.attributes.uv as THREE.BufferAttribute, pad = id === 'white' ? 6 : 2.5; for (let i = 0; i < uv.count; i++) uv.setXY(i, (q.x + pad + uv.getX(i) * (q.w - pad * 2)) / SIZE, 1 - (q.y + pad + (1 - uv.getY(i)) * (q.h - pad * 2)) / SIZE);
  if (t) { const s = t.s ?? 1; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...(t.p ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(t.r ?? [0, 0, 0]))), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s))); }
  const c = new THREE.Color(tint as THREE.ColorRepresentation), n = g.attributes.position!.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(col, i * 3);
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
/** Kit plus sheet artwork. All sheet geometry of a model is one mesh. */
export class Curio extends Kit {
  private pics: THREE.BufferGeometry[] = [];
  pic(id: string, w: number, h: number, t?: Xf, tint?: Color) { this.pics.push(sheetGeo(id, new THREE.PlaneGeometry(w, h), t, tint)); return this; }
  on(id: string, g: THREE.BufferGeometry, t?: Xf, tint?: Color) { this.pics.push(sheetGeo(id, g, t, tint)); return this; }
  /** Plain coloured part drawn with the sheet material: free next to any other artwork. */
  dab(c: Color, g: THREE.BufferGeometry, t?: Xf) { return this.on('white', g, t, c); }
  override build() {
    const g = super.build(); if (!this.pics.length) return g;
    const m = new THREE.Mesh(this.pics.length > 1 ? mergeGeometries(this.pics)! : this.pics[0]!, SHEET); m.castShadow = m.receiveShadow = true; g.add(m); this.pics = []; return g;
  }
}
export const curio = (name?: string) => new Curio(name);

/** Wreckage, modelled once. The level calls stockSpares() so that a nuke does not have to model forty pieces inside one frame. */
const spares = new Map<string, () => THREE.Object3D>(), made = new Map<string, THREE.Object3D>();
export const addSpare = (key: string, make: () => THREE.Object3D) => { spares.set(key, make); };
export const spare = (key: string) => { let m = made.get(key); if (!m) made.set(key, (m = compact(spares.get(key)!()))); return m; };
export const stockSpares = () => { for (const k of spares.keys()) spare(k); };

tile('white', 16, 16, (g, w, h) => fill(g, w, h, '#fff'));

// ── old masters ──
/** Brown varnish, brush marks and a vignette: the difference between a doodle and an Old Master. */
function varnish(g: CanvasRenderingContext2D, w: number, h: number, seed: number, k = 1) {
  const R = seeded(seed); g.save();
  for (let i = 0; i < 260; i++) { const x = R() * w, y = R() * h, l = 6 + R() * 20, a = R() * 0.7 - 0.35; g.globalAlpha = 0.05 * k; g.strokeStyle = R() < 0.5 ? '#fff2cc' : '#1a0e04'; g.lineWidth = 1.5 + R() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.globalAlpha = 1; const v = g.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72); v.addColorStop(0, 'rgba(40,20,0,0)'); v.addColorStop(1, `rgba(30,14,2,${0.55 * k})`); g.fillStyle = v; g.fillRect(0, 0, w, h); g.restore();
}
/** Round thing lit from the upper left. */
function orb(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, hi: string, mid: string, lo: string) { g.save(); g.translate(x, y); g.scale(rx, ry); const s = g.createRadialGradient(-0.35, -0.4, 0.05, 0, 0, 1.05); s.addColorStop(0, hi); s.addColorStop(0.5, mid); s.addColorStop(1, lo); g.fillStyle = s; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); }
const drape = (g: CanvasRenderingContext2D, w: number, h: number, y: number, a: string, b: string) => { g.fillStyle = a; g.fillRect(0, y, w, h - y); for (let i = 0; i < 9; i++) { g.strokeStyle = b; g.lineWidth = 4 + (i % 3) * 3; g.globalAlpha = 0.5; g.beginPath(); g.moveTo((i / 8) * w, y); g.quadraticCurveTo((i / 8) * w + 14, (y + h) / 2, (i / 8) * w - 10, h); g.stroke(); } g.globalAlpha = 1; };
function sea(g: CanvasRenderingContext2D, w: number, h: number, sink: number) {
  grad(g, w, h, '#2c3a4c', '#6d7f86', '#d9c48c'); for (let i = 0; i < 9; i++) orb(g, w * (0.05 + i * 0.12), h * (0.16 + (i % 3) * 0.07), 50, 20, '#aab4b4', '#5b6a76', '#33404f');
  const bx = w * 0.52, by = h * (0.56 + sink * 0.17);
  if (sink < 1) { poly(g, '#efe3c4', bx, by - 96, bx + 60, by - 22, bx, by - 18); poly(g, '#d8c49a', bx - 6, by - 84, bx - 46, by - 22, bx - 6, by - 18); poly(g, '#5a2f1a', bx - 62, by - 14, bx + 70, by - 14, bx + 44, by + 18, bx - 40, by + 18); }
  line(g, '#4a2816', 5, bx - 2, by - 104, bx - 2, by); poly(g, '#c8281e', bx - 2, by - 106, bx + 26, by - 97, bx - 2, by - 88);
  for (let r = 0; r < 5; r++) { const y = h * (0.62 + r * 0.09); g.fillStyle = ['#4d7078', '#3b5f6a', '#2d4f5c', '#21404d', '#16303c'][r]!; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 0.035 + r * 2) * (12 - r)); g.lineTo(w, h); g.fill(); g.strokeStyle = 'rgba(240,244,230,.6)'; g.lineWidth = 2.5; g.beginPath(); for (let x = 0; x <= w; x += 8) { const yy = y + Math.sin(x * 0.035 + r * 2) * (12 - r); x % 64 < 30 ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); }
  if (sink >= 1) for (const [x, y, r] of [[-30, 26, 6], [-22, 12, 4], [22, 22, 7], [30, 8, 4], [12, 34, 5]] as const) { g.strokeStyle = '#eaf6f4'; g.lineWidth = 2; g.beginPath(); g.arc(bx + x, by + y + 20, r, 0, 7); g.stroke(); }
}
export interface Picture { w: number; h: number; name: string; by: string; gone: string }
/** Size in metres, title, the small print, and what is said when it comes off the wall. */
export const PICTURES: Picture[] = [
  { w: 1.1, h: 1.38, name: 'A VERY CONFIDENT PEAR', by: 'oil on canvas. do not compliment it', gone: 'LESS CONFIDENT PEAR' },
  { w: 1.65, h: 1.1, name: 'STILL LIFE WITH TOASTER', by: 'the toaster was added later', gone: 'NOT SO STILL LIFE' },
  { w: 1.7, h: 1.28, name: 'BOAT', by: 'part one of two', gone: 'ABANDON SHIP' },
  { w: 1.7, h: 1.28, name: 'BOAT, SHORTLY AFTER', by: 'part two of two', gone: 'ALREADY SUNK' },
  { w: 1.25, h: 1.25, name: 'UNTITLED (FLOOR PLAN)', by: 'the kitchen is the yellow one', gone: 'OPEN PLAN' },
  { w: 1.5, h: 1.05, name: 'POLAR BEAR IN SNOW', by: 'eyes closed', gone: 'WHITEOUT' },
  { w: 2.5, h: 0.98, name: 'FIELD', by: 'the artist was paid by the metre', gone: 'CROP FAILURE' },
  { w: 1.1, h: 1.38, name: 'THE DUCHESS OF TEAPOT', by: 'short, and by all accounts stout', gone: 'TEMPEST IN A TEAPOT' },
  { w: 1.6, h: 1.12, name: 'SUNSET (AS I REMEMBER IT)', by: 'the artist stands by this', gone: 'ALIENS DENY IT' },
  { w: 1.2, h: 1.2, name: 'THE LAST TOAST', by: 'butter on board', gone: 'BUTTER SIDE DOWN' },
  { w: 0.95, h: 1.36, name: 'CACTUS THE FIRST', by: 'ruled 1702 to 1702', gone: 'DETHRONED' },
  { w: 1.1, h: 1.38, name: 'CHAIR, SEATED', by: 'the chair asked to sit for this', gone: 'PLEASE STAND' },
];
const art: Painter[] = [
  (g, w, h) => { grad(g, w, h, '#3b2a18', '#6b4a24', '#2a1a0c'); drape(g, w, h, h * 0.76, '#5a1220', '#8f2434'); g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(w * 0.55, h * 0.83, w * 0.32, 14, 0, 0, 7); g.fill(); orb(g, w / 2, h * 0.62, w * 0.29, h * 0.22, '#f8ec8a', '#b9bf3c', '#5e6a18'); orb(g, w * 0.49, h * 0.38, w * 0.17, h * 0.18, '#f8ec8a', '#bcc040', '#66701c'); dot(g, w * 0.49, h * 0.52, w * 0.2, '#b9bf3c', h * 0.09); line(g, '#4a2a12', 9, w * 0.5, h * 0.22, w * 0.54, h * 0.13); poly(g, '#4f7a2a', w * 0.54, h * 0.15, w * 0.74, h * 0.08, w * 0.68, h * 0.18);
    for (const s of [-1, 1]) { dot(g, w * 0.49 + s * 22, h * 0.36, 9, '#fff', 7); dot(g, w * 0.49 + s * 22 + 3, h * 0.36, 5, '#1c1208'); line(g, '#3c3a10', 5, w * 0.49 + s * 12, h * 0.33, w * 0.49 + s * 34, h * (s > 0 ? 0.29 : 0.325)); } g.strokeStyle = '#3c3a10'; g.lineWidth = 5; g.beginPath(); g.arc(w * 0.51, h * 0.4, 24, 0.35, 2.2); g.stroke(); varnish(g, w, h, 3); },
  (g, w, h) => { grad(g, w, h, '#1c1610', '#3a2c1c', '#191008'); drape(g, w, h, h * 0.68, '#cfc4a8', '#94886a'); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(w * 0.1, h * 0.8, w * 0.84, 12);
    g.fillStyle = '#b8c2c8'; g.beginPath(); g.roundRect(w * 0.56, h * 0.36, w * 0.3, h * 0.44, 22); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(w * 0.59, h * 0.42, 9, h * 0.3); g.fillStyle = '#2b2b2b'; g.fillRect(w * 0.61, h * 0.36, w * 0.2, 9); g.fillStyle = '#b97a34'; g.beginPath(); g.roundRect(w * 0.64, h * 0.2, w * 0.13, h * 0.18, 10); g.fill(); g.fillStyle = '#e2b26a'; g.fillRect(w * 0.655, h * 0.24, w * 0.1, h * 0.12);
    poly(g, '#7a4a22', w * 0.12, h * 0.6, w * 0.48, h * 0.6, w * 0.4, h * 0.82, w * 0.2, h * 0.82); orb(g, w * 0.22, h * 0.52, 34, 34, '#ff9a70', '#c02818', '#5a0c08'); orb(g, w * 0.37, h * 0.52, 36, 34, '#ffc860', '#e07818', '#7a3408'); orb(g, w * 0.3, h * 0.43, 33, 32, '#d8f080', '#7a9a28', '#34480c'); for (let i = 0; i < 9; i++) orb(g, w * 0.45 + (i % 3) * 14, h * 0.62 + Math.floor(i / 3) * 16, 10, 10, '#c090e0', '#5a2480', '#220a38'); varnish(g, w, h, 11); },
  (g, w, h) => { sea(g, w, h, 0); varnish(g, w, h, 21, 0.8); }, (g, w, h) => { sea(g, w, h, 1); varnish(g, w, h, 21, 0.8); },
  (g, w, h) => { fill(g, w, h, '#f4efe2'); for (const [x, y, a, b, c] of [[0, 0, 0.3, 0.4, '#d8281c'], [0.62, 0, 0.38, 0.22, '#f4c81c'], [0.3, 0.72, 0.5, 0.28, '#1c4ab0'], [0.8, 0.5, 0.2, 0.22, '#d8281c'], [0, 0.62, 0.16, 0.38, '#f4c81c']] as const) { g.fillStyle = c; g.fillRect(x * w, y * h, a * w, b * h); } for (const [a, b, c, d] of [[0.3, 0, 0.3, 1], [0.62, 0, 0.62, 0.72], [0.8, 0.22, 0.8, 1], [0, 0.4, 1, 0.4], [0.3, 0.22, 1, 0.22], [0, 0.72, 1, 0.72], [0.16, 0.4, 0.16, 1], [0, 0.62, 0.3, 0.62], [0.8, 0.5, 1, 0.5]] as const) line(g, '#14120e', 11, a * w, b * h, c * w, d * h); txt(g, 'BATHROOM', w * 0.46, h * 0.56, w * 0.26, 16, '#14120e'); },
  (g, w, h) => { grad(g, w, h, '#f6f6f2', '#fdfdfb', '#eef0f0'); varnish(g, w, h, 5, 0.18); line(g, '#c4c8ca', 3, w * 0.44, h * 0.45, w * 0.475, h * 0.455); line(g, '#c4c8ca', 3, w * 0.54, h * 0.455, w * 0.575, h * 0.45); dot(g, w * 0.51, h * 0.54, 7, '#4a4e52', 5); },
  (g, w, h) => { grad(g, w, h, '#7fa8c4', '#d8d4a8', '#e8c878'); for (let r = 0; r < 6; r++) { g.fillStyle = ['#8a9a4c', '#a8a03c', '#c0a438', '#a88c2c', '#8c7a24', '#6a601c'][r]!; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (0.46 + r * 0.09) + Math.sin(x * 0.012 + r * 1.4) * 7); g.lineTo(w, h); g.fill(); } const R = seeded(8); for (let i = 0; i < 320; i++) { const x = R() * w, y = h * (0.6 + R() * 0.4); line(g, i % 2 ? '#e0c458' : '#5c541a', 1.5, x, y, x + 2, y - 7 - R() * 6); } dot(g, w * 0.86, h * 0.44, 3, '#30281c'); varnish(g, w, h, 9, 0.8); },
  (g, w, h) => { grad(g, w, h, '#20303a', '#3c5058', '#141c20'); drape(g, w, h, h * 0.8, '#243a6a', '#4a68a8'); orb(g, w / 2, h * 0.6, w * 0.3, h * 0.21, '#ffffff', '#c9d6e4', '#5c7088'); g.strokeStyle = '#c4d0de'; g.lineWidth = 17; g.beginPath(); g.moveTo(w * 0.76, h * 0.62); g.quadraticCurveTo(w * 0.9, h * 0.56, w * 0.87, h * 0.46); g.stroke(); g.beginPath(); g.arc(w * 0.2, h * 0.6, 29, 1.2, 5); g.stroke(); for (let i = 0; i < 11; i++) orb(g, w * (0.3 + (i % 6) * 0.08), h * (0.32 + Math.floor(i / 6) * 0.055) - Math.sin((i % 6) * 0.62) * 34, 17, 17, '#fffdf4', '#ded6c4', '#8f8670'); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) orb(g, w * (0.5 + s * 0.27), h * (0.4 + k * 0.06), 14, 13, '#fffdf4', '#ded6c4', '#8f8670');
    for (const s of [-1, 1]) { dot(g, w / 2 + s * 25, h * 0.56, 5, '#2a2430'); line(g, '#2a2430', 3, w / 2 + s * 17, h * 0.53, w / 2 + s * 33, h * 0.525); dot(g, w / 2 + s * 40, h * 0.62, 11, 'rgba(230,110,120,.5)', 7); } line(g, '#a03848', 5, w * 0.47, h * 0.65, w * 0.53, h * 0.645); for (let i = 0; i < 7; i++) dot(g, w * (0.32 + i * 0.06), h * (0.735 + Math.sin(i * 0.52) * 0.02), 6, '#f4ecd0'); varnish(g, w, h, 14); },
  (g, w, h) => { grad(g, w, h, '#3a1f5c', '#c83c5c', '#ff9a3c', '#ffe08a'); dot(g, w * 0.3, h * 0.6, 40, '#fff2b0'); poly(g, '#2a1838', 0, h, 0, h * 0.7, w * 0.2, h * 0.58, w * 0.4, h * 0.72, w * 0.62, h * 0.55, w * 0.85, h * 0.7, w, h * 0.62, w, h); g.globalAlpha = 0.4; poly(g, '#b8ffd0', w * 0.68, h * 0.3, w * 0.78, h * 0.3, w * 0.86, h * 0.7, w * 0.58, h * 0.7); g.globalAlpha = 1; dot(g, w * 0.73, h * 0.23, 22, '#cfe8f0', 17); orb(g, w * 0.73, h * 0.28, 54, 14, '#f0f4f8', '#8898a8', '#38424c'); for (let i = 0; i < 5; i++) dot(g, w * 0.73 + (i - 2) * 19, h * 0.295, 4, '#ffe04a'); varnish(g, w, h, 31, 0.6); },
  (g, w, h) => { grad(g, w, h, '#3c0c18', '#7a1a30', '#2a0810'); g.save(); g.translate(w / 2, h / 2); g.rotate(-0.08); for (const [k, c] of [[1, '#8a5420'], [0.88, '#e4b468']] as const) { g.fillStyle = c; g.beginPath(); g.roundRect(-78 * k, -52 * k, 156 * k, 134 * k, 14); g.ellipse(-38 * k, -48 * k, 48 * k, 34 * k, 0, 0, 7); g.ellipse(38 * k, -48 * k, 48 * k, 34 * k, 0, 0, 7); g.fill(); } g.fillStyle = '#ffe878'; g.beginPath(); g.roundRect(-30, -24, 56, 46, 8); g.fill(); g.fillStyle = '#fff6b8'; g.fillRect(-24, -18, 44, 8); g.restore(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28; line(g, 'rgba(255,214,110,.55)', 5, w / 2 + Math.cos(a) * 108, h / 2 + Math.sin(a) * 108, w / 2 + Math.cos(a) * 124, h / 2 + Math.sin(a) * 124); } varnish(g, w, h, 41); },
  (g, w, h) => { grad(g, w, h, '#5a3a20', '#9a6a34', '#3a2210'); poly(g, '#7a1626', w * 0.12, h, w * 0.3, h * 0.66, w * 0.7, h * 0.66, w * 0.88, h); for (let i = 0; i < 6; i++) dot(g, w * (0.34 + i * 0.065), h * 0.67, 9, '#f4efe2'); orb(g, w / 2, h * 0.47, w * 0.17, h * 0.22, '#a8d078', '#4c8438', '#1c3c18'); orb(g, w * 0.78, h * 0.46, 13, 34, '#a8d078', '#4c8438', '#1c3c18'); orb(g, w * 0.22, h * 0.52, 13, 30, '#a8d078', '#4c8438', '#1c3c18'); line(g, '#3c6a2c', 16, w * 0.3, h * 0.55, w * 0.7, h * 0.53); for (let i = 0; i < 22; i++) { const x = w * (0.38 + (i % 5) * 0.06), y = h * (0.32 + Math.floor(i / 5) * 0.075); line(g, '#f4f0c0', 1.8, x - 4, y - 3, x + 4, y + 3); } poly(g, '#f0b828', w * 0.32, h * 0.27, w * 0.3, h * 0.13, w * 0.4, h * 0.2, w / 2, h * 0.09, w * 0.6, h * 0.2, w * 0.7, h * 0.13, w * 0.68, h * 0.27); for (let i = 0; i < 3; i++) dot(g, w * (0.4 + i * 0.1), h * 0.24, 6, ['#d8281c', '#2868d8', '#d8281c'][i]!); varnish(g, w, h, 51); },
  (g, w, h) => { grad(g, w, h, '#30402c', '#5a6a44', '#1c2418'); drape(g, w, h, h * 0.82, '#6a4a2c', '#8a6844'); const L = '#8a4a20', D = '#5a2c10'; for (const x of [0.29, 0.66]) { g.fillStyle = D; g.fillRect(w * x, h * 0.6, 14, h * 0.27); } g.fillStyle = L; g.fillRect(w * 0.27, h * 0.14, 15, h * 0.5); g.fillRect(w * 0.68, h * 0.14, 15, h * 0.5); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? L : '#a05c2c'; g.fillRect(w * 0.27, h * (0.17 + i * 0.09), w * 0.46, 17); } poly(g, '#b02838', w * 0.24, h * 0.62, w * 0.3, h * 0.54, w * 0.72, h * 0.54, w * 0.79, h * 0.62); g.fillStyle = L; g.fillRect(w * 0.24, h * 0.62, w * 0.55, 15); for (const x of [0.25, 0.73]) { g.fillStyle = L; g.fillRect(w * x, h * 0.64, 15, h * 0.27); } varnish(g, w, h, 61); },
];
PICTURES.forEach((p, i) => tile(`pic${i}`, Math.round((p.w * 200) / 16) * 16, Math.round((p.h * 200) / 16) * 16, art[i]!));

// ── the small print ──
const label = (id: string, a: string, b: string) => tile(id, 256, 80, (g, w, h) => { fill(g, w, h, '#f7f2e4'); g.strokeStyle = '#b99a58'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); txt(g, a, w / 2, h * 0.36, w * 0.9, 25, '#241a10', undefined, 0, SERIF); txt(g, b, w / 2, h * 0.71, w * 0.88, 19, '#5a4a34', undefined, 0, ITAL); });
PICTURES.forEach((p, i) => label(`lab${i}`, p.name, p.by));
/** Placards for everything that is not a painting. */
export const LABELS = {
  rex: ['T. REX (REPLICA)', 'the real one would not sit still'], trike: ['TRICERATOPS', 'three horns. we counted'], duck: ['DUCK, VICTORIOUS', 'marble. over whom is unclear'], cat: ['CAT, IGNORING YOU', 'marble. ignoring you anyway'], phant: ['ELEPHANT IN THE ROOM', 'please do not mention it'],
  head: ['LARGE HEAD', 'body not included'], meteor: ['A ROCK', 'came a long way to see you'], pod: ['SPACE CAPSULE', 'one careful owner'], crown: ['THE CROWN JEWELS', 'value: do not ask'], tomb: ['TOMB OF CATANKHAMUN', 'we have not checked'],
  banana: ['BANANA, IMPORTANT', '6 million. ripe thursday'], shapes: ['UNTITLED (HELP)', 'mixed media, mixed feelings'], plunge: ['PLUNGE', 'found object. we washed it'], pots: ['POTS, VARIOUS', 'survived 2,500 years. so far'], plane: ['FIRST FLIGHT', 'second flight pending'], suits: ['EMPTY SUITS', 'middle management, 1410'],
} as const;
for (const [k, [a, b]] of Object.entries(LABELS)) label(`lab_${k}`, a, b);
/** What is in the display cases. */
export const EXHIBITS = [['FIRST REMOTE CONTROL', 'found under first sofa'], ['ANCIENT SANDWICH', 'one bite missing. suspects: many'], ['HOLY PLUNGER', 'two for one with the big one'], ['LEFT SOCK', 'the right one is still at large'], ['GOLDEN SPOON', 'used once. for yoghurt']] as const;
EXHIBITS.forEach(([a, b], i) => label(`lab_x${i}`, a, b));

// ── big signs ──
const plate = (id: string, w: number, s: string, bg: string, fg: string, bd = fg) => tile(id, w, 80, (g, W, h) => { fill(g, W, h, bg); g.strokeStyle = bd; g.lineWidth = 4; g.strokeRect(6, 6, W - 12, h - 12); txt(g, s, W / 2, h / 2, W * 0.88, 50, fg, undefined, 0, SERIF); });
plate('w_art', 384, 'OLD PAINTINGS', '#6b1524', '#ffe9b0'); plate('w_pots', 384, 'OLDER POTS', '#8a4a1c', '#ffe9b0'); plate('w_stone', 384, 'HEAVY THINGS', '#3c5a48', '#f4ecd0'); plate('w_gift', 384, 'GIFT SHOP', '#f03c8a', '#ffffff', '#ffd83a'); plate('w_arms', 384, 'NIGHTWEAR (KNIGHT)', '#22386a', '#ffe9b0'); plate('w_space', 384, 'SPACE (SOME OF IT)', '#1c1238', '#c8b8ff');
tile('name', 1024, 128, (g, w, h) => { fill(g, w, h, '#4a0f1c'); for (const y of [8, h - 14]) { g.fillStyle = '#e0b04c'; g.fillRect(0, y, w, 6); } txt(g, 'MUSEUM OF PRICELESS THINGS', w / 2, h * 0.42, w * 0.95, 76, '#ffe6a4', undefined, 0, SERIF); txt(g, 'prices available on request', w / 2, h * 0.76, w * 0.5, 30, '#f0cf88', undefined, 0, ITAL); });
tile('desk', 384, 112, (g, w, h) => { fill(g, w, h, '#6b1524'); g.strokeStyle = '#e0b04c'; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16); txt(g, 'ENTRY FREE\nEXIT NEGOTIABLE', w / 2, h / 2, w * 0.84, 76, '#ffe9b0', undefined, 0, SERIF); });
tile('touch', 256, 112, (g, w, h) => { fill(g, w, h, '#f7f2e4'); g.strokeStyle = '#a02030'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); txt(g, 'PLEASE DO\nNOT TOUCH', w / 2, h / 2, w * 0.8, 78, '#a02030', undefined, 0, SERIF); });
tile('shop', 512, 112, (g, w, h) => { fill(g, w, h, '#ffd83a'); txt(g, 'EVERYTHING HERE IS A SOUVENIR', w / 2, h * 0.36, w * 0.92, 40, '#c81e6a'); txt(g, 'IF YOU LEAVE QUICKLY ENOUGH', w / 2, h * 0.72, w * 0.8, 30, '#3a1230'); });
tile('days', 256, 128, (g, w, h) => { fill(g, w, h, '#1d2a24'); g.strokeStyle = '#e0b04c'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); txt(g, 'DAYS SINCE LAST\nINCIDENT', w / 2, h * 0.3, w * 0.84, 44, '#f4ecd0'); txt(g, '0', w / 2, h * 0.71, w * 0.4, 58, '#ff5a3c'); });
const BAN = [['NOW\nSHOWING', 'BONES', '#7a1626', '#ffe0a0'], ['ALSO', 'POTS', '#1f4a5c', '#ffe0a0'], ['WHY NOT', 'ROCKS', '#4a5a2c', '#ffe8b8'], ['COMING\nSOON', 'REPAIRS', '#5a2c6a', '#ffe0a0']] as const;
BAN.forEach(([a, b, bg, fg], i) => tile(`ban${i}`, 128, 384, (g, w, h) => {
  fill(g, w, h, bg); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16); txt(g, a, w / 2, h * 0.13, w * 0.76, 46, fg, undefined, 0, SERIF); g.save(); g.translate(w / 2, h * 0.8); g.rotate(-Math.PI / 2); g.translate(h * 0.2, 0); txt(g, b, 0, 0, h * 0.5, 76, fg, undefined, 0, SERIF); g.restore();
  if (i === 0) { for (const s of [-1, 1]) for (const q of [-1, 1]) dot(g, w / 2 + s * 24, h * 0.9 + q * 7, 9, fg); line(g, fg, 9, w / 2 - 24, h * 0.9, w / 2 + 24, h * 0.9); } else star(g, w / 2, h * 0.9, 20, fg, 4 + i);
}));
tile('note', 128, 160, (g, w, h) => { fill(g, w, h, '#fff7c8'); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 0, w, 16); txt(g, 'BACK IN\n5 MINUTES', w / 2, h * 0.4, w * 0.84, 58, '#2a2a6a', undefined, 0, ITAL); txt(g, '1323 BC', w / 2, h * 0.76, w * 0.6, 24, '#8a2a2a', undefined, 0, ITAL); });

// ── pots ──
const TERRA = '#c8683a', INK = '#1c120e';
const key = (g: CanvasRenderingContext2D, w: number, y: number, s: number, c: string) => { for (let x = 0; x < w; x += s * 4) line(g, c, s * 0.62, x, y + s * 2, x, y, x + s * 3, y, x + s * 3, y + s * 1.3, x + s * 1.4, y + s * 1.3); line(g, c, s * 0.5, 0, y + s * 2.4, w, y + s * 2.4); };
[(g: CanvasRenderingContext2D, x: number, y: number) => { // duck, processional
  dot(g, x, y, 22, INK, 13); dot(g, x + 21, y - 19, 9, INK); line(g, INK, 8, x + 15, y - 5, x + 20, y - 17); poly(g, INK, x + 28, y - 22, x + 42, y - 17, x + 28, y - 14); line(g, INK, 4, x - 4, y + 10, x - 8, y + 27, x + 2, y + 27); line(g, INK, 4, x + 6, y + 10, x + 10, y + 27, x + 19, y + 27); dot(g, x + 23, y - 21, 2.4, TERRA); },
(g: CanvasRenderingContext2D, x: number, y: number) => { // chariot with shopping
  for (let i = 0; i < 6; i++) line(g, INK, 3, x - 24 + i * 10, y - 16, x - 20 + i * 8, y + 6); line(g, INK, 5, x - 28, y - 16, x + 32, y - 16); line(g, INK, 5, x - 24, y + 8, x + 26, y + 8); line(g, INK, 5, x + 32, y - 16, x + 44, y - 24); for (const s of [-1, 1]) { g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.arc(x + s * 18, y + 20, 8, 0, 7); g.stroke(); } dot(g, x - 4, y - 26, 10, INK); dot(g, x + 14, y - 24, 8, INK); },
(g: CanvasRenderingContext2D, x: number, y: number) => { // heroic toaster
  g.fillStyle = INK; g.beginPath(); g.roundRect(x - 26, y - 14, 52, 38, 10); g.fill(); g.fillRect(x - 15, y - 28, 12, 16); g.fillRect(x + 3, y - 32, 12, 20); line(g, TERRA, 3, x - 16, y - 2, x + 16, y - 2); line(g, INK, 5, x + 26, y, x + 34, y - 4); }].forEach((beast, i) => tile(`pot${i}`, 256, 224, (g, w, h) => {
  const [a, b] = i === 1 ? ['#e0b070', INK] : [TERRA, INK]; fill(g, w, h, a); g.fillStyle = b; g.fillRect(0, h * 0.86, w, h * 0.14); g.fillRect(0, 0, w, h * 0.2); key(g, w, h * 0.23, 6, b); key(g, w, h * 0.67, 6, b); for (let k = 0; k < 14; k++) poly(g, b, k * (w / 14), h * 0.86, (k + 0.5) * (w / 14), h * 0.77, (k + 1) * (w / 14), h * 0.86); for (const x of [0, 0.5, 1]) beast(g, w * x, h * 0.46); const R = seeded(i + 4); g.globalAlpha = 0.12; for (let k = 0; k < 60; k++) dot(g, R() * w, R() * h, 2 + R() * 7, '#ffe8c0'); g.globalAlpha = 1;
}));

// ── the world, according to the gift shop ──
tile('world', 512, 256, (g, w, h) => {
  grad(g, w, h, '#3f86b8', '#2c6ea8', '#255c94'); for (let i = 1; i < 12; i++) line(g, 'rgba(255,255,255,.16)', 1.5, (i / 12) * w, 0, (i / 12) * w, h); for (let i = 1; i < 6; i++) line(g, 'rgba(255,255,255,.16)', 1.5, 0, (i / 6) * h, w, (i / 6) * h);
  const R = seeded(77), land = (x: number, y: number, s: number, c: string, t: string) => { for (const [o, k] of [['rgba(20,50,80,.35)', 5], [c, 0]] as const) { g.fillStyle = o; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x + Math.cos(i * 2.4) * s * 0.5 + k, y + Math.sin(i * 2.4) * s * 0.42 + k, s * (0.34 + ((i * 37) % 10) / 40), s * (0.26 + ((i * 17) % 10) / 40), R(), 0, 7); g.fill(); } } txt(g, t, x, y, s * 1.3, s * 0.42, '#2a3a1c', undefined, 0, SERIF); };
  land(90, 88, 52, '#7fae5a', 'HERE'); land(130, 182, 40, '#d8b85a', 'THERE'); land(268, 92, 58, '#c8a04c', 'ELSEWHERE'); land(262, 180, 36, '#8ab860', 'GOLF'); land(400, 80, 56, '#8fae58', 'LOST'); land(430, 176, 38, '#d08a4c', 'HOT BIT'); for (const y of [0, h - 20]) { g.fillStyle = '#f2f6f8'; g.fillRect(0, y, w, 20); } txt(g, 'HERE BE GEESE', w * 0.36, h * 0.36, 70, 12, '#dcecf8', undefined, 0, ITAL);
});
// Lid of the feline coffin: collar, wings and nonsense hieroglyphs.
tile('tomb', 160, 384, (g, w, h) => {
  fill(g, w, h, '#e2ae38'); for (let i = 0; i < 9; i++) { g.strokeStyle = ['#1f4f9a', '#e8c25a', '#b8342a', '#e8c25a', '#1f8a7a'][i % 5]!; g.lineWidth = 9; g.beginPath(); g.arc(w / 2, h * 0.06, 34 + i * 9, 0.1, 3.04); g.stroke(); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) poly(g, i % 2 ? '#1f4f9a' : '#1f8a7a', w / 2 + s * 6, h * 0.4, w / 2 + s * 76, h * (0.38 + i * 0.022), w / 2 + s * 70, h * (0.395 + i * 0.022));
  g.fillStyle = '#c08a24'; g.fillRect(w * 0.3, h * 0.55, w * 0.4, h * 0.42); const G = ['=^.^=', '~~~', '<><', 'ZZZ', '(o)', '/\\/\\', '=^.^=']; G.forEach((t, i) => txt(g, t, w / 2, h * (0.59 + i * 0.056), w * 0.32, 17, '#3a2208')); for (const x of [w * 0.12, w * 0.8]) for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#b8342a' : '#1f4f9a'; g.fillRect(x, h * (0.54 + i * 0.048), 14, 13); }
});
tile('pod', 256, 96, (g, w, h) => { fill(g, w, h, '#e8e4da'); txt(g, 'PROBABLY FINE 1', w / 2, h * 0.4, w * 0.9, 40, '#1f3f8a'); txt(g, 'THIS SIDE UP (IDEALLY)', w / 2, h * 0.76, w * 0.8, 20, '#b8342a'); });
