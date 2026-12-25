import * as THREE from 'three';
import { Sculpt, type Surf, type Color } from '../../core/sculpt';
import { mats } from '../../core/mats';
import { TAU } from '../../core/math';
import type { BuiltPart, HandAnchor, PartBuildCtx, RigNode, SocketDef, V3 } from '../../core/types';

export const BLACK: Surf = ['polymer', '#1d1f24'];
export const STEEL: Surf = ['steel', '#b4bac2'];
export const BLUED: Surf = ['gunmetal', '#3d4656'];
export const BRASS: Surf = ['gold', '#dca23a'];
export const COPPER: Surf = ['gold', '#c8703c'];
export const CHROME: Surf = ['chrome', '#eef3f8'];
export const RUBBER: Surf = ['rubber', '#222327'];
export const BORE: Surf = ['matte', '#08080a'];
export const paint = (c: Color): Surf => ['paint', c];
export const wood = (c: Color): Surf => ['wood', c];

export type Face = 'up' | 'down' | 'left' | 'right';
const FACE_Z: Record<Face, number> = { up: 0, down: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 };
export const PI = Math.PI;

export interface Tones { body: Surf; accent: Surf; furniture: Surf; dark: Surf }
/** Factory colours apply only to the 'stock' finish; every other finish keeps the shop's palette. */
export const tones = (c: PartBuildCtx, stock: Partial<Tones>): Tones => ({ body: c.body, accent: c.accent, furniture: c.furniture, dark: c.dark, ...(c.finish === 'stock' ? stock : null) });

/**
 * Animation and mounting data the assembler reads from `group.userData.gun`. Plain JSON because prototypes are cloned.
 */
export interface GunMeta {
  /** Iron sight line height and the z of the rear sight. */
  sight?: [y: number, z: number];
  /** Extra distance behind the rear sight for the eye. */
  eyeBack?: number;
  /** Rig node displacement at the peak of the fire cycle. */
  kick?: Partial<Record<RigNode, V3>>;
  /** Rig node rotation at the peak of the fire cycle. */
  rot?: Partial<Record<RigNode, V3>>;
  /** Hand-worked action: the assembler works it itself on mounted guns, hands do it on the root gun. */
  manual?: { node: RigNode; move?: V3; rot?: V3; /** Only opens for reloading, never between shots. */ still?: boolean };
  /** Slide or bolt that stays open on an empty magazine. */
  lock?: RigNode;
  /** Cylinder chambers per revolution. */
  steps?: number;
  /** When in the time between two shots the cylinder comes round, as shares of it: from, to. Without it, at once. */
  turn?: readonly [from: number, to: number];
  /** Sockets that ride on a moving node. */
  ride?: Record<string, RigNode>;
  /** Mounting point for underslung weapons: touches the host rail. */
  mount?: V3;
  /** Idle spin of the `fan` node, rad/s about Z. */
  fan?: number;
}

/**
 * Smooth normals across edges flatter than `crease`, weighted by face area. The weighting keeps big flat flanks flat
 * where they meet a many-segment bevel; plain averaging bleeds the bevel across them as ugly triangles.
 */
function creased(g: THREE.BufferGeometry, crease: number) {
  const geo = g.index ? g.toNonIndexed() : g, p = geo.attributes.position!.array, n = p.length / 3, fn = new Float32Array(n), out = new Float32Array(n * 3), min = Math.cos(crease), at = new Map<string, number[]>(), keys: string[] = [];
  for (let i = 0; i < n * 3; i += 9) {
    const ax = p[i + 3]! - p[i]!, ay = p[i + 4]! - p[i + 1]!, az = p[i + 5]! - p[i + 2]!, bx = p[i + 6]! - p[i]!, by = p[i + 7]! - p[i + 1]!, bz = p[i + 8]! - p[i + 2]!;
    const f = i / 3; fn[f] = ay * bz - az * by; fn[f + 1] = az * bx - ax * bz; fn[f + 2] = ax * by - ay * bx;
    for (let k = 0; k < 3; k++) { const key = `${Math.round(p[i + k * 3]! * 1e5)},${Math.round(p[i + k * 3 + 1]! * 1e5)},${Math.round(p[i + k * 3 + 2]! * 1e5)}`, l = at.get(key); keys.push(key); if (l) l.push(f); else at.set(key, [f]); }
  }
  for (let v = 0; v < n; v++) {
    const f = v - (v % 3), x = fn[f]!, y = fn[f + 1]!, z = fn[f + 2]!, L = Math.hypot(x, y, z); let sx = 0, sy = 0, sz = 0;
    for (const o of at.get(keys[v]!)!) { const a = fn[o]!, b = fn[o + 1]!, c = fn[o + 2]!; if (o === f || a * x + b * y + c * z >= min * L * Math.hypot(a, b, c)) { sx += a; sy += b; sz += c; } }
    const l = Math.hypot(sx, sy, sz) || 1; out[v * 3] = sx / l; out[v * 3 + 1] = sy / l; out[v * 3 + 2] = sz / l;
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return geo;
}

type Pt = readonly [z: number, y: number, r?: number];
/** Polygon with rounded corners: optional third value is the corner radius. */
function rounded(pts: readonly Pt[], T: typeof THREE.Shape | typeof THREE.Path) {
  const s = new T(), n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n]!, b = pts[i]!, c = pts[(i + 1) % n]!, r = b[2] ?? 0;
    const go = (x: number, y: number) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y));
    if (r <= 0) { go(b[0], b[1]); continue; }
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), ra = Math.min(r, la * 0.49) / la, rc = Math.min(r, lc * 0.49) / lc;
    go(b[0] + (a[0] - b[0]) * ra, b[1] + (a[1] - b[1]) * ra);
    s.quadraticCurveTo(b[0], b[1], b[0] + (c[0] - b[0]) * rc, b[1] + (c[1] - b[1]) * rc);
  }
  s.closePath();
  return s;
}
export interface SilOpts { bevel?: number; holes?: readonly (readonly Pt[])[]; x?: number; /** Roll 90 degrees so the outline is a plan view, then lift to y. */ plan?: number; seg?: number; curve?: number; /** Width multiplier at (z, y). */ taper?: (z: number, y: number) => number }
/** Side silhouette with rounded corners, bevels and smoothed normals. The workhorse. */
export function sil(s: Sculpt, surf: Surf, pts: readonly Pt[], width: number, o: SilOpts = {}) {
  const shape = rounded(pts, THREE.Shape) as THREE.Shape, b = Math.min(o.bevel ?? 0.0015, width * 0.49);
  for (const h of o.holes ?? []) shape.holes.push(rounded(h, THREE.Path) as THREE.Path);
  let g: THREE.BufferGeometry = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.0001, width - b * 2), curveSegments: o.curve ?? 4, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: o.seg ?? (b > 0.004 ? 3 : 1) });
  g.translate(0, 0, -(width - b * 2) / 2); g.rotateY(-PI / 2);
  if (o.taper) { const p = g.attributes.position!; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * o.taper(p.getZ(i), p.getY(i))); }
  if (o.plan !== undefined) { g.rotateZ(PI / 2); g.translate(0, o.plan, 0); }
  if (o.x) g.translate(o.x, 0, 0);
  g.deleteAttribute('uv'); g = creased(g, 0.62);
  return s.geo(surf, g);
}

/** Picatinny rail whose top surface is at p. */
export function rail(s: Sculpt, surf: Surf, p: V3, len: number, face: Face = 'up', w = 0.021) {
  const rz = FACE_Z[face], ux = -Math.sin(rz), uy = Math.cos(rz), n = Math.max(2, Math.round(len / 0.0125)), at = (d: number, z: number): V3 => [p[0] + ux * d, p[1] + uy * d, z];
  s.box(surf, w * 0.72, 0.005, len, { p: at(-0.0055, p[2]), r: [0, 0, rz] });
  for (let i = 0; i < n; i++) s.box(surf, w, 0.0034, (len / n) * 0.62, { p: at(-0.0017, p[2] - len / 2 + (len * (i + 0.5)) / n), r: [0, 0, rz] });
  return s;
}
/** Bolt head on the left and right side of the gun at half-width x. */
export function screws(s: Sculpt, surf: Surf, x: number, r: number, pts: readonly (readonly [z: number, y: number])[], hex = true) {
  for (const [z, y] of pts) for (const k of [-1, 1]) s.cyl(surf, r, r, 0.003, { p: [k * (x + 0.0008), y, z], r: [z * 60, 0, 0] }, 'x', hex ? 6 : 10);
  return s;
}
/** Vertical grip lines on both sides. */
export function serrate(s: Sculpt, surf: Surf, x: number, y: number, h: number, z0: number, z1: number, n: number, lean = 0) {
  const w = Math.abs(z1 - z0) / n;
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) s.box(surf, 0.0022, h, w * 0.5, { p: [k * x, y, z0 + ((z1 - z0) * (i + 0.5)) / n], r: [lean, 0, 0] });
  return s;
}
/** Bent-strip trigger guard through points in side view. */
export function strip(s: Sculpt, surf: Surf, pts: readonly (readonly [z: number, y: number])[], w: number, t: number, seg = 14, closed = false) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(0, p[1], p[0])), closed, 'centripetal'), P = curve.getSpacedPoints(seg);
  const out: THREE.Vector2[] = [], inn: THREE.Vector2[] = [], tan = new THREE.Vector3();
  P.forEach((p, i) => { curve.getTangentAt(Math.min(1, i / seg), tan); out.push(new THREE.Vector2(p.z - tan.y * t / 2, p.y + tan.z * t / 2)); inn.push(new THREE.Vector2(p.z + tan.y * t / 2, p.y - tan.z * t / 2)); });
  const sh = new THREE.Shape([...out, ...inn.reverse()]);
  let g: THREE.BufferGeometry = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(-PI / 2); g.deleteAttribute('uv'); g = creased(g, 0.7);
  return s.geo(surf, g);
}
/** Curved trigger blade hanging from its pivot at the origin. */
export function blade(s: Sculpt, surf: Surf, h = 0.026) {
  return sil(s, surf, [[-0.004, 0.006], [0.004, 0.006], [0.0035, -h * 0.4, 0.01], [-0.004, -h], [-0.0075, -h + 0.001], [-0.003, -h * 0.42, 0.012]], 0.007, { bevel: 0.0012 });
}
/** Revolved profile along the barrel axis. [radius, distance forward]. */
export function turned(s: Sculpt, surf: Surf, prof: readonly (readonly [r: number, fwd: number])[], p: V3, seg = 18) {
  // Outline direction decides which way the surface faces; closing it along the axis gives a sign for both rods and pipes.
  let area = 0; const loop = [...prof, [0, prof[prof.length - 1]![1]], [0, prof[0]![1]]]; loop.forEach((a, i) => { const q = loop[(i + 1) % loop.length]!; area += a[0]! * q[1]! - q[0]! * a[1]!; });
  let g: THREE.BufferGeometry = new THREE.LatheGeometry((area < 0 ? [...prof].reverse() : prof).map((q) => new THREE.Vector2(Math.max(0, q[0]), q[1])), seg).toNonIndexed();
  g.rotateX(-PI / 2); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = creased(g, 0.6);
  return s.geo(surf, g, { p });
}
/** Barrel from z0 (rear) to z1 (front) with a visible bore. */
export function barrel(s: Sculpt, surf: Surf, x: number, y: number, z0: number, z1: number, r: number, bore = r * 0.55, seg = 16) {
  s.tube(surf, r, bore, z0 - z1, { p: [x, y, (z0 + z1) / 2] }, 'z', seg);
  return s.cyl(BORE, bore * 1.02, bore * 1.02, 0.002, { p: [x, y, z1 + Math.min(0.035, (z0 - z1) * 0.5)] }, 'z', 10);
}
/** Cartridge pointing forward, base at z = 0. */
export function round(s: Sculpt, p: V3, r: number, len: number, bullet: Surf = COPPER, r2?: readonly [number, number, number], seg = 10) {
  const o = new THREE.Object3D(); o.position.set(...p as [number, number, number]); if (r2) o.rotation.set(r2[0], r2[1], r2[2]); o.updateMatrix();
  const put = (surf: Surf, prof: [number, number][]) => { const g = new THREE.LatheGeometry(prof.map((q) => new THREE.Vector2(q[0], q[1])), seg); g.rotateX(-PI / 2); g.applyMatrix4(o.matrix); s.geo(surf, g); };
  put(BRASS, [[0, 0], [r * 1.08, 0], [r * 1.08, len * 0.05], [r, len * 0.07], [r, len * 0.55], [r * 0.72, len * 0.66]]);
  put(bullet, [[r * 0.7, len * 0.64], [r * 0.68, len * 0.78], [r * 0.4, len * 0.93], [0, len]]);
  return s;
}
/** Text plate on the left (-1) or right (+1) flank. */
export function engrave(s: Sculpt, text: string, side: -1 | 1, x: number, y: number, z: number, w: number, h: number, fg = '#ffffff', bg = 'transparent', font?: string) {
  return s.sign(text, w, h, { fg, bg, ...(font ? { font } : null) }, { p: [side * x, y, z], r: [0, (side * PI) / 2, 0] });
}
export const hazard = (g: CanvasRenderingContext2D, w: number, h: number, a = '#ffc400', b = '#17181a', n = 6) => {
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; const t = w / n;
  for (let i = -2; i < n + 2; i++) { g.beginPath(); g.moveTo(i * t, h); g.lineTo(i * t + t / 2, h); g.lineTo(i * t + t / 2 + h, 0); g.lineTo(i * t + h, 0); g.fill(); }
};

export const sock = {
  top: (y: number, z: number, len = 0.1, label = 'Top Rail'): SocketDef => ({ id: 'top', type: 'rail', face: 'up', p: [0, y, z], label, len }),
  under: (y: number, z: number, len = 0.1): SocketDef => ({ id: 'under', type: 'rail', face: 'down', p: [0, y, z], label: 'Underbarrel', len }),
  left: (x: number, y: number, z: number, len = 0.08): SocketDef => ({ id: 'left', type: 'rail', face: 'left', p: [-x, y, z], label: 'Left Side', len }),
  right: (x: number, y: number, z: number, len = 0.08): SocketDef => ({ id: 'right', type: 'rail', face: 'right', p: [x, y, z], label: 'Right Side', len }),
  muzzle: (y: number, z: number): SocketDef => ({ id: 'muzzle', type: 'muzzle', p: [0, y, z], label: 'Muzzle' }),
  mag: (y: number, z: number): SocketDef => ({ id: 'mag', type: 'mag', p: [0, y, z], label: 'Magazine' }),
  stock: (y: number, z: number): SocketDef => ({ id: 'stock', type: 'stock', p: [0, y, z], label: 'Stock' }),
  /** Spare rounds strapped to the left flank, on a flat bit of it this long that neither a hand nor anything else he can buy gets in the way of. */ ammo: (x: number, y: number, z: number, len = 0.045): SocketDef => ({ id: 'ammo', type: 'ammo', face: 'left', p: [-x, y, z], label: 'Ammo', len }),
  front: (y: number, z: number, len = 0.1): SocketDef => ({ id: 'top_front', type: 'rail', face: 'up', p: [0, y, z], label: 'Forward Top Rail', len }),
  at: (id: string, face: Face, p: V3, label: string, len = 0.1): SocketDef => ({ id, type: 'rail', face, p, label, len }),
};

/** Splits one side silhouette at `cut` into a front half in the body and a rear half that a stock attachment can replace. */
export function splitStock(g: Gun, surf: Surf, pts: readonly Pt[], width: number, cut: number, o: SilOpts, more?: (s: Sculpt) => void) {
  const P = (rounded(pts, THREE.Shape) as THREE.Shape).getPoints(5).map((v): Pt => [v.x, v.y]);
  const clip = (edge: number, keep: 1 | -1) => {
    const out: Pt[] = []; const inside = (p: Pt) => (p[0] - edge) * keep >= 0;
    P.forEach((b, i) => { const a = P[(i + P.length - 1) % P.length]!; if (inside(a) !== inside(b)) { const t = (edge - a[0]) / (b[0] - a[0]); out.push([edge, a[1] + (b[1] - a[1]) * t]); } if (inside(b)) out.push(b); });
    return out.filter((p, i) => { const q = out[(i + 1) % out.length]!; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
  };
  // The halves overlap by more than the bevel so the seam disappears inside.
  const lap = (o.bevel ?? 0) + 0.004; sil(g.body, surf, clip(cut + lap, -1), width, o); g.stock((s) => { sil(s, surf, clip(cut - lap, 1), width, o); more?.(s); });
}
/** Magazine silhouette curving forward along a circular arc from the origin. */
export const banana = (len: number, R: number, depth: number, n = 9): Pt[] => {
  const at = (rho: number, a: number): Pt => [-R + rho * Math.cos(a), -rho * Math.sin(a)], A = len / R, out: Pt[] = [];
  for (let i = 0; i <= n; i++) out.push(at(R + depth / 2, (A * i) / n)); for (let i = n; i >= 0; i--) out.push(at(R - depth / 2, (A * i) / n));
  return out;
};
/** Rows of dark cooling holes on a round jacket. */
export function perforate(s: Sculpt, r: number, y: number, z0: number, z1: number, n: number, around: number, hole: number, x = 0) {
  for (let i = 0; i < n; i++) for (let k = 0; k < around; k++) { const a = ((k + (i % 2) * 0.5) / around) * TAU; s.cyl(BORE, hole, hole, 0.002, { p: [x + Math.cos(a) * r, y + Math.sin(a) * r, z0 + ((z1 - z0) * (i + 0.5)) / n], r: [0, 0, a - PI / 2] }, 'y', 8); }
  return s;
}
/** Knurl or fin rings along Z. */
export function rings(s: Sculpt, surf: Surf, r: number, y: number, z0: number, z1: number, n: number, x = 0, seg = 16, duty = 0.55) {
  const w = Math.abs(z1 - z0) / n; for (let i = 0; i < n; i++) s.cyl(surf, r, r, w * duty, { p: [x, y, z0 + ((z1 - z0) * (i + 0.5)) / n] }, 'z', seg); return s;
}
/** Generic hooded or bare front post. */
export function post(s: Sculpt, surf: Surf, y0: number, y1: number, z: number, dot = '#ff5a2a') { s.box(surf, 0.0035, y1 - y0, 0.007, { p: [0, (y0 + y1) / 2, z] }).box(['glow', dot], 0.002, 0.003, 0.001, { p: [0, y1 - 0.0028, z + 0.004] }); return s; }
/** Rear notch whose centre is the sight line. */
export function notch(s: Sculpt, surf: Surf, y0: number, y1: number, z: number, gap = 0.0085) { s.box(surf, gap + 0.012, Math.max(0.002, y1 - y0 - 0.008), 0.006, { p: [0, (y0 + y1 - 0.008) / 2, z] }); for (const k of [-1, 1]) s.box(surf, 0.006, 0.009, 0.006, { p: [k * (gap / 2 + 0.003), y1 - 0.0042, z] }); return s; }

/** Collects the static body, moving rig nodes, anchors and muzzles of one weapon, all authored in gun space. */
export class Gun {
  group = new THREE.Group();
  body: Sculpt;
  private rig: Partial<Record<RigNode, THREE.Object3D>> = {};
  private anchors: Partial<Record<HandAnchor, THREE.Object3D>> = {};
  private muzzles: THREE.Object3D[] = [];
  private rear?: Sculpt;
  private ej?: THREE.Object3D;
  private pivots = new Map<THREE.Object3D, THREE.Vector3>();
  constructor(private c: PartBuildCtx, id: string) { this.group.name = id; this.body = c.sculpt('body'); this.pivots.set(this.group, new THREE.Vector3()); }
  private place(o: THREE.Object3D, p: V3, parent?: RigNode) {
    const host = parent ? this.rig[parent]! : this.group, piv = this.pivots.get(host)!;
    o.position.set(p[0] - piv.x, p[1] - piv.y, p[2] - piv.z); host.add(o);
  }
  /** Moving part. `make` draws in gun space unless `local`, in which case it draws around the pivot. `tilt` pitches the node. */
  node(name: RigNode, p: V3, make: ((s: Sculpt) => void) | null, o: { parent?: RigNode; local?: boolean; tilt?: number } = {}) {
    const n = new THREE.Group(); n.name = name; this.place(n, p, o.parent); if (o.tilt) n.rotation.x = o.tilt; this.pivots.set(n, new THREE.Vector3(...p)); this.rig[name] = n;
    if (make) { const s = this.c.sculpt(name); make(s); const g = s.build(); if (!o.local) g.position.set(-p[0], -p[1], -p[2]); n.add(g); }
    return n;
  }
  /** Default stock; hidden when a stock attachment is fitted. */
  stock(make: (s: Sculpt) => void) { const s = this.c.sculpt('stock0'); make(s); this.group.add(s.build()); return this; }
  /** Rear sight; folds away when an optic takes its rail. */
  irons(make: (s: Sculpt) => void) { make(this.rear ??= this.c.sculpt('irons0')); return this; }
  /** Numbered rounds r0, r1.. disappear in firing order. */
  rounds(parent: RigNode, at: readonly V3[], make: (s: Sculpt, i: number) => void) {
    const host = this.rig[parent]!, piv = this.pivots.get(host)!;
    at.forEach((p, i) => { const s = this.c.sculpt('r' + i); make(s, i); const g = s.build(); g.position.set(p[0] - piv.x, p[1] - piv.y, p[2] - piv.z); host.add(g); });
    return this;
  }
  anchor(name: HandAnchor, p: V3, r: V3 = [0, 0, 0], parent?: RigNode) { const o = new THREE.Object3D(); o.name = '@' + name; o.rotation.set(r[0], r[1], r[2]); this.place(o, p, parent); this.anchors[name] = o; return this; }
  muzzle(p: V3, parent?: RigNode, r: V3 = [0, 0, 0]) { const o = new THREE.Object3D(); o.name = '@muzzle'; o.rotation.set(r[0], r[1], r[2]); this.place(o, p, parent); this.muzzles.push(o); return this; }
  ejector(p: V3) { const o = new THREE.Object3D(); o.name = '@ejector'; this.place(o, p); this.ej = o; return this; }
  /** Ammo belt of instanced cartridges along a curve; the assembler shortens it by lowering the instance count. */
  belt(name: RigNode, pts: readonly V3[], n: number, r: number, len: number, draw?: (s: Sculpt) => void) {
    const host = this.rig[name]!, piv = this.pivots.get(host)!, s = new Sculpt(); if (draw) draw(s); else round(s, [0, 0, len / 2], r, len, COPPER, undefined, 7).box(['gold', '#8a6a30'], r * 2.1, r * 0.7, len * 0.16, { p: [0, 0, len * 0.16] });
    const g = s.build(), geo = (g.children[0] as THREE.Mesh).geometry, m = new THREE.InstancedMesh(geo, mats.gold, n), curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), o = new THREE.Object3D(), t = new THREE.Vector3();
    for (let i = 0; i < n; i++) { const u = i / (n - 1); curve.getPointAt(u, o.position).sub(piv); curve.getTangentAt(u, t); o.rotation.set(0, 0, Math.atan2(t.y, t.x)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    m.name = 'belt'; m.castShadow = true; host.add(m); return this;
  }
  done(meta: GunMeta): BuiltPart {
    this.group.add(this.body.build()); if (this.rear) this.group.add(this.rear.build()); this.group.userData.gun = meta;
    return { group: this.group, rig: this.rig, anchors: this.anchors, muzzles: this.muzzles, ejector: this.ej };
  }
}
export { TAU };
