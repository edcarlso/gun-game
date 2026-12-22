import * as THREE from 'three';

/**
 * One painted texture atlas shared by every smash prop. Labels, screens, willow patterns and side art all live here, so a
 * plate or a soda can is a single draw call and still has proper artwork. Painters register tiles at module load; the canvas
 * is painted once, on first use.
 */
export type Painter = (g: CanvasRenderingContext2D, w: number, h: number) => void;
interface Tile { id: string; w: number; h: number; paint: Painter; x: number; y: number }

const SIZE = 2048, HEIGHT = 2560, tiles = new Map<string, Tile>();
let texture: THREE.CanvasTexture | null = null;

/** Register artwork. w/h are pixels in a 2048x2560 atlas, multiples of 16 (phones paint the same art at half resolution). */
export function tile(id: string, w: number, h: number, paint: Painter) { tiles.set(id, { id, w, h, paint, x: 0, y: 0 }); return id; }

tile('white', 16, 16, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); });

function build() {
  const coarse = matchMedia('(pointer: coarse)').matches, k = coarse ? 0.5 : 1;
  const c = document.createElement('canvas'); c.width = SIZE * k; c.height = HEIGHT * k;
  const g = c.getContext('2d')!; g.scale(k, k);
  // Skyline packing on a 16 px grid, tallest first.
  const sky = new Int32Array(SIZE / 16);
  for (const t of [...tiles.values()].sort((a, b) => b.h - a.h || b.w - a.w)) {
    const n = t.w / 16; let best = 1e9;
    for (let i = 0; i + n <= sky.length; i++) { let y = 0; for (let j = 0; j < n; j++) y = Math.max(y, sky[i + j]!); if (y < best) { best = y; t.x = i * 16; } }
    t.y = best; sky.fill(best + t.h, t.x / 16, t.x / 16 + n);
    if (best + t.h > HEIGHT) console.error(`smash atlas full at ${t.id}`);
    g.save(); g.beginPath(); g.rect(t.x, t.y, t.w, t.h); g.clip(); g.translate(t.x, t.y); g.lineCap = g.lineJoin = 'round'; t.paint(g, t.w, t.h); g.restore();
  }
  texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; texture.userData.shared = true;
  for (const m of Object.values(art)) { m.map = texture; m.needsUpdate = true; }
}
export const atlasTexture = () => { if (!texture) build(); return texture!; };
export const atlasCanvas = () => atlasTexture().image as HTMLCanvasElement;
/** Dead centre of the plain white tile, for geometry with no artwork. */
export const whiteUv = (): [number, number] => { atlasTexture(); const t = tiles.get('white')!; return [(t.x + t.w / 2) / SIZE, 1 - (t.y + t.h / 2) / HEIGHT]; };

/** Remap a geometry's 0..1 uvs into its tile. */
export function mapTo(geo: THREE.BufferGeometry, id: string) {
  if (!texture) build();
  const t = tiles.get(id); if (!t) throw new Error(`no tile ${id}`);
  const uv = geo.attributes.uv as THREE.BufferAttribute, pad = id === 'white' ? 6 : 2.5;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (t.x + pad + uv.getX(i) * (t.w - pad * 2)) / SIZE, 1 - (t.y + pad + (1 - uv.getY(i)) * (t.h - pad * 2)) / HEIGHT);
}

const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
/** Atlas-mapped counterparts of the core material classes. */
export const art = {
  gloss: std({ roughness: 0.13, metalness: 0.02 }),   // glazed china
  satin: std({ roughness: 0.5, metalness: 0.02 }),    // printed plastic, painted plaster
  matte: std({ roughness: 0.92, metalness: 0 }),      // card, cloth, paper
  foil: std({ roughness: 0.3, metalness: 0.55 }),     // printed tin
  decal: std({ roughness: 0.4, metalness: 0, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
};
export type ArtMat = keyof typeof art;
for (const [k, m] of Object.entries(art)) { m.name = `smash_${k}`; m.userData.shared = true; }

// ── painter helpers ──
export const FONT = 'Impact, "Arial Black", "Roboto Condensed", sans-serif';
/** Text fitted into a w x h box centred on x,y. */
export function txt(g: CanvasRenderingContext2D, s: string, x: number, y: number, w: number, h: number, fill: string, stroke?: string, sw = 0.12, font = `900 {}px ${FONT}`) {
  const lines = s.split('\n'); let px = h / lines.length; g.font = font.replace('{}', `${px}`);
  px = Math.min(px, (px * w) / Math.max(...lines.map((l) => g.measureText(l).width))); g.font = font.replace('{}', `${px}`);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => { const yy = y + (i - (lines.length - 1) / 2) * px + px * 0.04; if (stroke) { g.strokeStyle = stroke; g.lineWidth = px * sw * 2; g.strokeText(l, x, yy); } g.fillStyle = fill; g.fillText(l, x, yy); });
}
export const fill = (g: CanvasRenderingContext2D, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
export function dot(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string, ry = r, rot = 0) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, rot, 0, Math.PI * 2); g.fill(); }
export function line(g: CanvasRenderingContext2D, c: string, lw: number, ...pts: number[]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(pts[0]!, pts[1]!); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i]!, pts[i + 1]!); g.stroke(); }
export function poly(g: CanvasRenderingContext2D, c: string, ...pts: number[]) { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0]!, pts[1]!); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i]!, pts[i + 1]!); g.closePath(); g.fill(); }
export function grad(g: CanvasRenderingContext2D, w: number, h: number, ...cs: string[]) { const l = g.createLinearGradient(0, 0, 0, h); cs.forEach((c, i) => l.addColorStop(i / (cs.length - 1), c)); g.fillStyle = l; g.fillRect(0, 0, w, h); }
export function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string, n = 5, inner = 0.45, rot = -Math.PI / 2) { const p: number[] = []; for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n, q = i % 2 ? r * inner : r; p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); } poly(g, c, ...p); }
/** Seeded so the art is identical on every load. */
export const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
