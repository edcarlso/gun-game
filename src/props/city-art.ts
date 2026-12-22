import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PropId } from '../core/catalog';
import { Sculpt, type Color, type Xf } from '../core/sculpt';
import { dot, fill, line, poly, star, txt, type Painter } from './smash/atlas';
import { fuse, FUSED, fusible } from './smash/fuse';

/**
 * Downtown has more signs than all the other places together, so it has its own sheet: every sign, headline, poster and price list
 * in one texture and one material. A prop with artwork is still one draw call, and all the scenery's signs together are one more.
 */
const W = 2048, H = 1536, tiles = new Map<string, { w: number; h: number; paint: Painter; x: number; y: number }>();
const tile = (id: string, w: number, h: number, paint: Painter) => void tiles.set(id, { w, h, paint, x: 0, y: 0 });
/** The fused material with a different picture: same program, so no extra shader to compile. */
export const CITY = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
CITY.name = 'city'; CITY.userData.shared = true; CITY.onBeforeCompile = FUSED.onBeforeCompile; CITY.customProgramCacheKey = FUSED.customProgramCacheKey;

function sheet() {
  if (CITY.map) return; const k = matchMedia('(pointer: coarse)').matches ? 0.5 : 1, c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const g = c.getContext('2d')!; g.scale(k, k);
  let x = 0, y = 0, row = 0; for (const [id, t] of [...tiles].sort((a, b) => b[1].h - a[1].h || b[1].w - a[1].w)) {
    if (x + t.w > W) { x = 0; y += row; row = 0; } t.x = x; t.y = y; x += t.w; row = Math.max(row, t.h); if (y + t.h > H) console.error(`city sheet full at ${id}`);
    g.save(); g.beginPath(); g.rect(t.x, t.y, t.w, t.h); g.clip(); g.translate(t.x, t.y); g.lineCap = g.lineJoin = 'round'; t.paint(g, t.w, t.h); g.restore();
  }
  const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; m.userData.shared = true; CITY.map = m;
}

/** Sculpt with artwork. Builds to one opaque mesh plus, if there is any, its glass. */
export class City extends Sculpt {
  private arts: THREE.BufferGeometry[] = [];
  /** Artwork on any geometry with 0..1 uvs. */
  paint(id: string, g: THREE.BufferGeometry, t: Xf = {}, glow = false, tint: Color = '#ffffff'): this {
    sheet(); const a = tiles.get(id); if (!a) throw new Error(`no city art ${id}`); const geo = g.index ? g.toNonIndexed() : g, uv = geo.attributes.uv as THREE.BufferAttribute, n = uv.count, p = 2, col = new Float32Array(n * 3), s = new Uint8Array(n * 4), c = new THREE.Color(tint as THREE.ColorRepresentation);
    for (let i = 0; i < n; i++) { uv.setXY(i, (a.x + p + uv.getX(i) * (a.w - p * 2)) / W, 1 - (a.y + p + (1 - uv.getY(i)) * (a.h - p * 2)) / H); c.toArray(col, i * 3); s[i * 4] = 140; s[i * 4 + 2] = glow ? 255 : 0; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('surf', new THREE.BufferAttribute(s, 4, true));
    const e = new THREE.Euler(...((t.r ?? [0, 0, 0]) as [number, number, number])), k = t.s ?? 1; geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...((t.p ?? [0, 0, 0]) as [number, number, number])), new THREE.Quaternion().setFromEuler(e), typeof k === 'number' ? new THREE.Vector3(k, k, k) : new THREE.Vector3(...(k as [number, number, number])))); this.arts.push(geo); return this;
  }
  /** Flat picture facing +Z. */
  pic(id: string, w: number, h: number, t?: Xf, glow = false, tint?: Color) { return this.paint(id, new THREE.PlaneGeometry(w, h), t, glow, tint); }
  /** The same picture on both faces of something thin along Z. */
  both(id: string, w: number, h: number, x: number, y: number, z: number, d: number, glow = false) { return this.pic(id, w, h, { p: [x, y, z + d] }, glow).pic(id, w, h, { p: [x, y, z - d], r: [0, Math.PI, 0] }, glow); }
  override build(): THREE.Group {
    sheet(); const g = super.build(), own = g.children.filter((c) => (c as THREE.Mesh).isMesh && fusible((c as THREE.Mesh).material as THREE.Material)) as THREE.Mesh[], list = this.arts; this.arts = [];
    if (own.length) { const f = fuse(own.map((m) => ({ mat: m.material as THREE.Material, geo: m.geometry }))), uv = f.attributes.uv as THREE.BufferAttribute, w = tiles.get('white')!; for (let i = 0; i < uv.count; i++) uv.setXY(i, (w.x + w.w / 2) / W, 1 - (w.y + w.h / 2) / H); list.push(f); for (const m of own) m.removeFromParent(); }
    if (list.length) { const m = new THREE.Mesh(list.length > 1 ? mergeGeometries(list)! : list[0]!, CITY); m.name = 'fused'; m.castShadow = own.some((o) => o.castShadow); m.receiveShadow = true; g.add(m); } return g;
  }
}
export const city = (name?: string) => new City(name);

/** Things the shared catalogue has no id for yet. They work like any other prop. */
export const x = (id: CityExtra) => id as string as PropId;
export type CityExtra = 'shop_sign' | 'blade_sign' | 'shop_awning' | 'city_window' | 'street_tree' | 'city_bench' | 'barricade' | 'dumpster' | 'donut' | 'planter' | 'traffic_cone' | 'street_sign' | 'window_ac' | 'city_banner' | 'roof_unit';

// ───────────────────────── artwork ─────────────────────────
tile('white', 16, 16, (g, w, h) => fill(g, w, h, '#fff'));
const rim = (g: CanvasRenderingContext2D, w: number, h: number, c: string, i = 6, lw = 5) => { g.strokeStyle = c; g.lineWidth = lw; g.strokeRect(i, i, w - 2 * i, h - 2 * i); };
const ring = (g: CanvasRenderingContext2D, X: number, Y: number, r: number, icing = '#ff7fb4') => { dot(g, X, Y, r, '#d9964a'); dot(g, X, Y, r * 0.9, icing); for (let i = 0; i < 14; i++) { const a = i * 2.4, q = r * (0.55 + (i % 3) * 0.12); g.save(); g.translate(X + Math.cos(a) * q, Y + Math.sin(a) * q); g.rotate(i); fill2(g, -r * 0.07, -r * 0.022, r * 0.14, r * 0.045, ['#fff', '#ffe14a', '#5ad1ff', '#8dff7a'][i % 4]!); g.restore(); } dot(g, X, Y, r * 0.36, '#d9964a'); dot(g, X, Y, r * 0.29, '#fff6e0'); };
const fill2 = (g: CanvasRenderingContext2D, a: number, b: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(a, b, w, h); };

/** Shop fronts: [words, background, letters, second colour]. The order is the variant of shop_sign. */
export const SHOPS: readonly (readonly [string, string, string, string])[] = [
  ['DONUT DISTURB', '#ff6fa8', '#fff6e0', '#7a2a12'], ['THE THRONE ROOM', '#e9e2d0', '#23406e', '#b98a2c'], ['USED CHINA, BARELY DROPPED', '#1d3f8f', '#ffffff', '#9cc6ff'], ['SCREEN TIME', '#15161c', '#5dffd0', '#ff3d7a'],
  ['SUE, GRABBIT & RUNNE', '#143a2c', '#e8c55a', '#e8c55a'], ['PIZZA, PROBABLY', '#c8281e', '#fff0c8', '#2f8a3a'], ['HAIR FORCE ONE', '#2a6fc0', '#ffffff', '#ff3b3b'], ['PAWN TO KING', '#f0b81a', '#1c1712', '#a8201a'],
  ['FIRST NATIONAL BANK-ISH', '#d8d2c2', '#2c3a34', '#2f7a50'], ['MATTRESS PANIC', '#ffdd2a', '#d4201e', '#d4201e'], ['BAGEL & SONS & BAGEL', '#5a3420', '#ffe6b4', '#e09a3c'], ['PIANOS MOVED (ONCE)', '#1a1a20', '#f4efe2', '#c4a24a'],
];
SHOPS.forEach(([t, a, b, c], i) => tile(`shop${i}`, 512, 80, (g, w, h) => {
  fill(g, w, h, a); fill2(g, 0, h - 7, w, 7, c); fill2(g, 0, 0, w, 4, c); let l = 24, r = 24; const Y = h / 2 - 2;
  if (i === 0) { ring(g, 42, Y, 29); ring(g, w - 42, Y, 29, '#ffd24a'); l = r = 82; } if (i === 3) { for (const [k, q] of ['#ff3d7a', '#ffd23a', '#5dffd0'].entries()) fill2(g, 14 + k * 12, 16, 9, 44, q); l = 60; } if (i === 5) { poly(g, '#ffcf4a', 14, 16, 74, 22, 34, 66); dot(g, 34, 30, 6, '#a8201a'); dot(g, 52, 32, 5, '#a8201a'); dot(g, 36, 48, 5, '#a8201a'); l = 84; }
  if (i === 6) { for (let k = -2; k < 5; k++) poly(g, k % 2 ? '#ffffff' : c, 10 + k * 16, h, 22 + k * 16, h, 48 + k * 16, 0, 36 + k * 16, 0); fill2(g, 84, 0, w, h - 7, a); l = 92; } if (i === 7) for (const X of [30, 50, 40]) dot(g, X, X === 40 ? 50 : 26, 11, c); if (i === 7) l = 70; if (i === 9) { star(g, 40, Y, 32, c, 9, 0.7); txt(g, 'ZZZ', 40, Y, 38, 24, '#fff'); l = 80; } if (i === 11) { for (let k = 0; k < 7; k++) fill2(g, 14 + k * 10, 12, 9, 52, '#f4efe2'); for (const k of [0, 1, 3, 4, 5]) fill2(g, 20 + k * 10, 12, 6, 30, '#0c0c10'); l = 96; }
  txt(g, t, l + (w - l - r) / 2, Y, w - l - r, 52, b);
}));
/** Tall signs that stick out over the pavement. */
export const BLADES = ['HOTEL-ISH', 'PIZZA', 'PARKING', 'LAWYERS'] as const;
BLADES.forEach((t, i) => tile(`blade${i}`, 96, 384, (g, w, h) => { const [a, b, c] = [['#5a1030', '#ffd9a0', '#ff4f7a'], ['#b01c14', '#fff0c0', '#ffd23a'], ['#0f3f9c', '#ffffff', '#7fd0ff'], ['#0e3a2a', '#ffe27a', '#4ad08a']][i]!; fill(g, w, h, a!); rim(g, w, h, c!, 7, 6); const n = t.length, s = (h - 34) / n; [...t].forEach((q, k) => txt(g, q, w / 2, 17 + s * (k + 0.5), w * 0.62, s * 0.98, b!)); }));
/** Billboards on the roofs. */
tile('board0', 640, 366, (g, w, h) => { fill(g, w, h, '#ffd21f'); for (let i = 0; i < 14; i++) poly(g, i % 2 ? '#ffc400' : '#ffda45', w * 0.24, h * 0.55, w * 0.24 + Math.cos(i * 0.4488) * 700, h * 0.55 + Math.sin(i * 0.4488) * 700, w * 0.24 + Math.cos((i + 1) * 0.4488) * 700, h * 0.55 + Math.sin((i + 1) * 0.4488) * 700); ring(g, w * 0.24, h * 0.5, 128); txt(g, 'FREE\nDONUTS', w * 0.7, h * 0.36, w * 0.5, 200, '#c21f58', '#fff', 0.05); txt(g, 'UPTOWN. TODAY. EVERYBODY.', w * 0.7, h * 0.76, w * 0.52, 44, '#3a1a10'); });
tile('board1', 640, 366, (g, w, h) => { fill(g, w, h, '#17324e'); for (let i = 0; i < 40; i++) dot(g, (i * 157) % w, (i * 89) % (h * 0.6), 2, '#cfe6ff'); poly(g, '#0c1c2e', 0, h, 0, h * 0.7, 80, h * 0.7, 80, h * 0.5, 170, h * 0.5, 170, h * 0.75, 300, h * 0.75, 300, h * 0.58, 380, h * 0.58, 380, h * 0.8, 520, h * 0.8, 520, h * 0.62, w, h * 0.62, w, h); txt(g, 'ARE WE ALONE?', w / 2, h * 0.28, w * 0.86, 110, '#ffffff'); txt(g, 'FLOOR 9 STILL AVAILABLE. NO NEIGHBOURS.', w / 2, h * 0.88, w * 0.84, 40, '#ffd35a'); });
tile('board2', 640, 366, (g, w, h) => { fill(g, w, h, '#e8f0ee'); fill2(g, 0, h * 0.72, w, h, '#d8342b'); txt(g, 'HIT BY A TAXI?', w / 2, h * 0.24, w * 0.88, 110, '#1c2430'); txt(g, 'TRY ANOTHER TAXI', w / 2, h * 0.52, w * 0.8, 76, '#d8342b'); txt(g, 'SUE, GRABBIT & RUNNE   555-0100', w / 2, h * 0.86, w * 0.86, 56, '#ffffff'); });
tile('banner', 1024, 112, (g, w, h) => { fill(g, w, h, '#fff3d6'); for (const y of [0, h - 14]) for (let i = 0; i < 64; i++) fill2(g, i * 16, y, 8, 14, '#e0407a'); ring(g, 74, h / 2, 38); ring(g, w - 74, h / 2, 38, '#ffd24a'); txt(g, 'FREE DONUTS UPTOWN: THE ENTIRE CITY IS INVITED', w / 2, h / 2, w - 270, 62, '#8a1846'); });

tile('busad', 768, 96, (g, w, h) => { fill(g, w, h, '#ff4f2a'); poly(g, '#ffd23a', 0, h, 0, 0, 180, 0, 120, h); txt(g, 'LATE?', 78, h / 2, 120, 60, '#7a1408'); txt(g, 'SO ARE WE.  TAKE THE BUS', w * 0.58, h / 2, w * 0.7, 66, '#fff'); });
tile('busback', 160, 96, (g, w, h) => { fill(g, w, h, '#ffffff'); rim(g, w, h, '#1d4fae', 4); txt(g, 'HONK IF\nYOU ARE\nTHE BUS', w / 2, h / 2, w * 0.8, h * 0.84, '#1d4fae'); });
tile('dest', 256, 40, (g, w, h) => { fill(g, w, h, '#0b0b0d'); txt(g, 'NOT IN SERVICE EVER', w / 2, h / 2, w * 0.92, h * 0.8, '#ffb52a'); });
tile('cab', 192, 48, (g, w, h) => { fill(g, w, h, '#17181c'); txt(g, 'OFF DUTY SINCE 1987', w / 2, h / 2, w * 0.9, h * 0.6, '#ffd23a'); });
tile('checks', 256, 32, (g, w, h) => { fill(g, w, h, '#ffc21a'); for (let i = 0; i < 32; i++) for (const j of [0, 1]) if ((i + j) % 2) fill2(g, i * 8, 4 + j * 12, 8, 12, '#17181c'); });
tile('plate', 96, 32, (g, w, h) => { fill(g, w, h, '#fff4c8'); rim(g, w, h, '#1b2a6b', 2, 3); txt(g, 'NO TIPS', w / 2, h / 2, w * 0.84, h * 0.7, '#1b2a6b'); });
tile('hotdog', 256, 80, (g, w, h) => { fill(g, w, h, '#ffd21f'); fill2(g, 0, h - 10, w, 10, '#d4201e'); g.lineWidth = 26; for (const [c, q] of [['#c88a4a', 30], ['#b8321c', 16]] as const) line(g, c, q, 26, 44, 74, 44); line(g, '#ffe14a', 4, 22, 42, 34, 48, 44, 40, 54, 48, 66, 40, 78, 46); txt(g, 'HOT DOGS\nCOLD FACTS', 170, 34, 148, 60, '#a81812'); });
tile('taco', 512, 144, (g, w, h) => { fill(g, w, h, '#ff8a2a'); for (let i = 0; i < 9; i++) poly(g, ['#1f9c94', '#ffd23a', '#e0407a'][i % 3]!, i * 60, 0, i * 60 + 60, 0, i * 60 + 30, 26); txt(g, 'TACO BOUT IT', w / 2, 66, w * 0.86, 78, '#fff6dc', '#7a2408', 0.06); txt(g, 'NOBODY EVER DOES', w / 2, 122, w * 0.6, 30, '#7a2408'); });
tile('menu', 160, 224, (g, w, h) => { fill(g, w, h, '#1f2824'); rim(g, w, h, '#a87a40', 5, 9); txt(g, 'TODAY', w / 2, 34, w * 0.7, 30, '#ffe9a8'); ['TACO ...... 4', 'TWO ........ 9', 'THREE .. ASK', 'NAPKIN .... 6', 'WATER .... NO'].forEach((t, i) => txt(g, t, w / 2, 70 + i * 28, w * 0.76, 20, i === 4 ? '#ff8a7a' : '#e8f0e4')); });
tile('news', 256, 176, (g, w, h) => { fill(g, w, h, '#2a1c12'); const T: [string, string, string][] = [['VOGUE-ISH', '#ff5a8a', '#fff'], ['CATS?', '#ffd23a', '#1c1712'], ['BRICKS', '#c04a2a', '#fff0d0'], ['YACHTS U CANT', '#2a7fd0', '#fff'], ['SOUP TODAY', '#3a9a4a', '#fff'], ['PLUMB', '#e8e2d2', '#22406e'], ['TILES', '#8a3ad0', '#fff'], ['GOLF, SADLY', '#1f6a3a', '#fff']]; T.forEach(([t, a, b], i) => { const X = 6 + (i % 4) * 62, Y = 6 + Math.floor(i / 4) * 86; fill2(g, X, Y, 56, 78, a); txt(g, t, X + 28, Y + 14, 50, 20, b); dot(g, X + 28, Y + 48, 17, b, 14); dot(g, X + 28 + (i % 3) * 4, Y + 46, 8, a); }); });
tile('extra', 192, 128, (g, w, h) => { fill(g, w, h, '#f2ecda'); txt(g, 'THE DAILY GRUMBLE', w / 2, 16, w * 0.9, 18, '#1c1a16'); line(g, '#1c1a16', 2, 8, 28, w - 8, 28); txt(g, 'CITY EMPTY.\nDONUTS BLAMED', w / 2, 62, w * 0.9, 56, '#1c1a16'); for (let i = 0; i < 4; i++) fill2(g, 12, 98 + i * 7, w - 24 - (i === 3 ? 60 : 0), 3, '#8a8478'); });
tile('newshead', 256, 40, (g, w, h) => { fill(g, w, h, '#f0c23a'); txt(g, 'YESTERDAY’S NEWS', w / 2, h / 2, w * 0.92, h * 0.82, '#1f4a2c'); });
tile('note', 128, 144, (g, w, h) => { fill(g, w, h, '#fff8e4'); rim(g, w, h, '#e0407a', 5, 5); txt(g, 'CLOSED', w / 2, 30, w * 0.76, 34, '#c21f58'); txt(g, 'GONE UPTOWN\nFOR DONUTS\nBACK WHEN\nTHEY RUN OUT', w / 2, 88, w * 0.82, 76, '#2a2420'); });
tile('subway', 256, 56, (g, w, h) => { fill(g, w, h, '#101318'); fill2(g, 0, 4, w, 3, '#fff'); for (const [i, c, t] of [[0, '#2f9a48', 'A'], [1, '#e0451f', '?'], [2, '#f0b81a', 'Z']] as const) { dot(g, 22 + i * 34, 32, 15, c); txt(g, t, 22 + i * 34, 33, 20, 22, '#fff'); } txt(g, 'SUBWAY. DOWN.', 182, 32, 134, 30, '#fff'); });
tile('closed', 256, 64, (g, w, h) => { fill(g, w, h, '#ffffff'); for (let i = -2; i < 12; i++) poly(g, '#ff6a1a', i * 32, h, i * 32 + 16, h, i * 32 + 40, h - 12, i * 32 + 24, h - 12); txt(g, 'ROAD CLOSED\nNOBODY NEEDED IT', w / 2, 26, w * 0.9, 48, '#1c1a18'); });
tile('stripes', 256, 32, (g, w, h) => { fill(g, w, h, '#fff'); for (let i = -1; i < 9; i++) poly(g, '#ff6a1a', i * 32, h, i * 32 + 16, h, i * 32 + 32, 0, i * 32 + 16, 0); });
tile('sign0', 96, 144, (g, w, h) => { fill(g, w, h, '#f6f6f0'); rim(g, w, h, '#c8201c', 5, 5); txt(g, 'NO PARKING', w / 2, 24, 76, 18, '#c8201c'); txt(g, '12 AM – 12 PM', w / 2, 44, 76, 16, '#c8201c'); line(g, '#c8201c', 2, 12, 58, w - 12, 58); txt(g, 'NO PARKING', w / 2, 76, 76, 18, '#c8201c'); txt(g, '12 PM – 12 AM', w / 2, 96, 76, 16, '#c8201c'); txt(g, 'ENJOY YOUR DAY', w / 2, 124, 74, 14, '#1c6a34'); });
tile('sign1', 192, 48, (g, w, h) => { fill(g, w, h, '#14161a'); rim(g, w, h, '#fff', 4, 3); poly(g, '#fff', 14, 18, 128, 18, 128, 8, 178, 24, 128, 40, 128, 30, 14, 30); txt(g, 'ONE WAY OR ANOTHER', 78, 24.5, 112, 12, '#14161a'); });
tile('sign2', 128, 128, (g, w, h) => { g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 8); const p: number[] = []; for (let i = 0; i < 8; i++) p.push(Math.cos(i * 0.7854) * 62, Math.sin(i * 0.7854) * 62); poly(g, '#ffffff', ...p); poly(g, '#d01f1a', ...p.map((v) => v * 0.92)); g.restore(); txt(g, 'STOP\nIF YOU LIKE', w / 2, h / 2, 96, 66, '#fff'); });
tile('street0', 256, 48, (g, w, h) => { fill(g, w, h, '#0f6a3c'); rim(g, w, h, '#fff', 4, 3); txt(g, 'MAIN-ISH ST', w / 2, h / 2, w * 0.84, h * 0.66, '#fff'); });
tile('street1', 256, 48, (g, w, h) => { fill(g, w, h, '#0f6a3c'); rim(g, w, h, '#fff', 4, 3); txt(g, 'OTHER AVE', w / 2, h / 2, w * 0.84, h * 0.66, '#fff'); });
tile('walk', 64, 64, (g, w, h) => { fill(g, w, h, '#0c0c0e'); txt(g, 'DONT\nBOTHER', w / 2, h / 2, w * 0.84, h * 0.7, '#ff7a2a'); });
tile('mail', 96, 96, (g, w, h) => { fill(g, w, h, '#27509b'); poly(g, '#fff', 12, 30, 84, 30, 84, 60, 12, 60); line(g, '#27509b', 4, 12, 30, 48, 48, 84, 30); txt(g, 'BILLS ONLY', w / 2, 78, 80, 18, '#fff'); });
tile('phone', 160, 40, (g, w, h) => { fill(g, w, h, '#1c4fa8'); txt(g, 'ASK YOUR PARENTS', w / 2, h / 2, w * 0.9, h * 0.62, '#fff'); });
tile('meter', 48, 48, (g, w, h) => { fill(g, w, h, '#e9ede4'); fill2(g, 4, 6, 40, 18, '#d01f1a'); txt(g, 'EXPIRED', w / 2, 15, 36, 12, '#fff'); txt(g, 'AS ALWAYS', w / 2, 34, 40, 10, '#222'); });
tile('bin', 128, 48, (g, w, h) => { fill(g, w, h, '#1f5a3a'); txt(g, 'LITTER\nIN HERE, STEVE', w / 2, h / 2, w * 0.86, h * 0.8, '#fff'); });
tile('dump', 192, 64, (g, w, h) => { fill(g, w, h, '#2b6a58'); txt(g, 'CITY ARCHIVES', w / 2, h / 2, w * 0.86, h * 0.6, '#e8f0d8'); });
tile('donut', 320, 80, (g, w, h) => { fill(g, w, h, '#b88a34'); rim(g, w, h, '#6a4a12', 5, 4); txt(g, 'THE DONUT (1974)\nON LOAN. DO NOT EAT. AGAIN.', w / 2, h / 2, w * 0.88, h * 0.72, '#3a2606'); });
['WANTED:\nFLOOR 13', 'LOST:\nMY TEMPER', 'BAND NEEDS\nEVERYTHING'].forEach((t, i) => tile(`bill${i}`, 96, 128, (g, w, h) => { const [a, b] = [['#f0e4c0', '#3a2a18'], ['#ffffff', '#c8201c'], ['#141418', '#6affc0']][i]!; fill(g, w, h, a!); rim(g, w, h, b!, 5, 3); txt(g, t, w / 2, h * 0.34, w * 0.8, h * 0.36, b!); for (let k = 0; k < 4; k++) fill2(g, 14, h * 0.62 + k * 9, w - 28 - (k === 3 ? 26 : 0), 4, b!); }));
tile('shutter', 128, 128, (g, w, h) => { fill(g, w, h, '#8c949c'); for (let i = 0; i < 12; i++) { fill2(g, 0, i * 10.7, w, 3, '#6a727a'); fill2(g, 0, i * 10.7 + 3, w, 1.5, '#b4bcc4'); } g.save(); g.translate(w / 2, h / 2); g.rotate(-0.14); txt(g, 'NOPE', 0, 0, 104, 60, '#ff4f8a', '#1c1c24', 0.09); g.restore(); });
/** Four floors of four windows on white, to be tinted with the colour of the wall. For every window too high up to be worth a prop. */
tile('wall', 256, 368, (g, w, h) => { fill(g, w, h, '#fff'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const X = i * 64 + 14, Y = j * 92 + 23; fill2(g, X - 3, Y - 5, 42, 57, '#e6e2da'); fill2(g, X, Y, 36, 46, ['#4d6880', '#3d566c', '#5d7a90'][(i * 5 + j * 3) % 3]!); poly(g, '#7f9db0', X, Y + 26, X, Y + 6, X + 20, Y, X + 36, Y); if ((i + j * 2) % 5 === 1) fill2(g, X, Y, 36, 20, '#cfc4aa'); if ((i * 3 + j) % 7 === 2) { fill2(g, X, Y, 8, 46, '#a85a4a'); fill2(g, X + 28, Y, 8, 46, '#a85a4a'); } fill2(g, X, Y + 21, 36, 3, '#eee8dc'); fill2(g, X + 17, Y, 2, 46, '#eee8dc'); fill2(g, X - 5, Y + 47, 46, 5, '#d0cabc'); fill2(g, X - 5, Y + 52, 46, 3, '#9a948a'); } });
/** Glass tower, same grid. */
tile('glass', 128, 184, (g, w, h) => { fill(g, w, h, '#d8e4ea'); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) fill2(g, i * 16 + 1, j * 23 + 1, 14, 19, ['#5b86a4', '#6d9ab6', '#4c7490', '#7fabc4'][(i * 3 + j * 5 + ((i * j) % 3)) % 4]!); });
