/**
 * The season comes to a place: called once a place stands, before it settles, and only with the switch in SETTINGS on. Has a random stream of its own and spawns after everything else,
 * so what was there before is where it was. Every prop used here is `festive`: it counts for nothing.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Act, FESTIVE_PROP_IDS, LevelId } from '../core/catalog';
import { makeRng, type Rng } from '../core/math';
import type { LevelBuilder, LevelDef, Prop, V3 } from '../core/types';
import type { World } from '../game/world';
import { GIFTS } from '../props/festive/gifts';

type FestiveId = (typeof FESTIVE_PROP_IDS)[number];
/** Roof nothing falls through: x0, z0, x1, z1 and its height. At most six. */ export type Roof = readonly [number, number, number, number, number];
export class Festoon {
  readonly act: Act; /** Not a shot is fired at him here: room for more. */ readonly calm: boolean;
  /** The kinds of paper this place gets. One draw call each. */ kinds = [0, 2, 3, 5];
  constructor(readonly w: LevelBuilder, readonly rng: Rng, readonly l: LevelDef) { this.act = w.act; this.calm = w.act === 1 && !l.invasion; }
  /** Which way to turn to face whoever comes in. */ home(x: number, z: number) { return Math.atan2(this.l.spawn.p[0] - x, this.l.spawn.p[2] - z); }
  put(id: FestiveId, p: V3, o: { ry?: number; v?: number; s?: number; /** 0..1 on the tips of a tree. */ snow?: number } = {}): Prop { const q = this.w.spawn(id, p, { ry: o.ry ?? 0, variant: o.v ?? 0, scale: o.s, state: o.snow ? { snow: o.snow } : undefined }); if (id === 'xmas_wreath' || id === 'xmas_lights') this.hung.push(q); return q; }
  /** `n` presents in a heap round a spot: big ones on the floor, small ones on top. `gap`: keep this far off the middle, for the tree that stands there; `side`: only on the side he can see. */
  heap(p: V3, n: number, gap = 0, side?: number) {
    const r = this.rng, down: { x: number; z: number; r: number; h: number; v: number; top: boolean }[] = [];
    for (let i = 0, tries = 0; i < n && tries < 90; tries++) {
      const v = this.kinds[Math.floor(r() * this.kinds.length)]!, [w, h, d] = GIFTS[v]!.size, q = Math.hypot(w, d) / 2, on = i > 2 && r() < 0.4 ? down.find((b) => !b.top && b.r > q * 0.95) : undefined; if (on) { on.top = true; this.put('xmas_gift', [on.x + p[0], p[1] + on.h + 0.002, on.z + p[2]], { v, ry: r() * 6.28 }); i++; continue; }
      const a = side === undefined ? r() * 6.28 : side + (r() - 0.5) * 3.8, far = gap + q + r() * (0.25 + n * 0.055), x = Math.cos(a) * far, z = Math.sin(a) * far; if (down.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + q)) continue; down.push({ x, z, r: q, h, v, top: false }); this.put('xmas_gift', [x + p[0], p[1] + 0.002, z + p[2]], { v, ry: r() * 6.28 }); i++;
    }
  }
  /** A tree and `n` presents under it: s fits on a table, m is taller than he is, l is taller than the budget. */
  tree(k: 's' | 'm' | 'l', p: V3, v: number, n = 0, o: { snow?: number; s?: number } = {}) { const t = this.put(k === 'm' ? 'xmas_tree' : `xmas_tree_${k}`, p, { v, ry: this.rng() * 6.28, ...o }); if (n) this.heap(p, n, { s: 0.24, m: 0.6, l: 0.82 }[k] * (o.s ?? 1), Math.PI / 2 - this.home(p[0], p[2])); return t; }
  /** `p`: the middle of it, on the wall; `ry`: away from the wall. */
  wreath(p: V3, ry: number, v = 0, s = 1, /** For a wall that leans back. */ lean = 0) { const w = this.put('xmas_wreath', [p[0], p[1] - 0.44 * s, p[2]], { ry, v, s }); if (lean) w.object?.rotateX(-lean); return w; }
  /** Lights from a to b, both ends as high as `y`. */
  lights(y: number, x0: number, z0: number, x1: number, z1: number, v?: number) { const L = Math.hypot(x1 - x0, z1 - z0), k = v ?? (L > 3.9 ? 1 : L > 2.2 ? 0 : 2), s = L / [3, 5, 1.6][k]!; this.put('xmas_lights', [(x0 + x1) / 2, y - [0.42, 0.6, 0.24][k]! * s, (z0 + z1) / 2], { v: k, s, ry: Math.atan2(z0 - z1, x1 - x0) }); }
  /** Snowmen: x, floor, z, which one, and which way he looks if not at the door. */
  men(...l: readonly (readonly [number, number, number, number, number?])[]) { for (const [x, y, z, v, ry] of l) this.put('xmas_snowman', [x, y, z], { v, ry: ry ?? this.home(x, z) }); }
  /** Two of them crossed, hooks outwards: x, z, and which way they face. Each breaks by itself. */
  crossed(y: number, ...l: readonly (readonly [number, number, number?])[]) { for (const [x, z, ry = 0] of l) for (const s of [1, -1]) this.w.spawn('xmas_cane', [x + (-s * 0.29) * Math.cos(ry) + s * 0.05 * Math.sin(ry), y - 0.02, z + s * 0.29 * Math.sin(ry) + s * 0.05 * Math.cos(ry)], { ry: ry + (s > 0 ? 0 : Math.PI), rz: -0.36 }); }
  canes(y: number, ...l: readonly (readonly [number, number, number?])[]) { for (const [x, z, ry] of l) this.put('xmas_cane', [x, y, z], { ry: ry ?? 0 }); }
  /** Whatever hangs on a thing comes down with it. Finds out by itself what that is, by feeling for what is behind it: the scenery stays, and so does what hangs there. */
  hold() {
    if (!this.hung.length) return; type Hook = { p: Prop; on: Prop; at: THREE.Vector3 }; let l: Hook[] | null = null, t = 0; const w = this.w as unknown as World;
    const feel = () => {
      const out: Hook[] = [], q = new THREE.Vector3(), d = new THREE.Vector3(), skip = new Set([...w.props.values()].filter((o) => o.def.festive));
      for (const p of this.hung) {
        const s = p.scale, on = new Set<Prop>(); if (p.def.id === 'xmas_wreath') { const h = w.raycast(q.set(0, 0.44 * s, 0.2 * s).applyQuaternion(p.quat).add(p.pos), d.set(0, 0, -1).applyQuaternion(p.quat), 0.4 * s, skip); if (h?.surf.kind === 'prop') on.add(h.surf.prop); }
        // The end of a string: whatever is closest to it, and scenery first. A bottle that stands on the fence does not hold the fence's lights.
        else for (const k of [-1, 1]) { q.set(k * [1.5, 2.5, 0.8][p.variant]! * s, [0.42, 0.6, 0.24][p.variant]! * s, 0).applyQuaternion(p.quat).add(p.pos); let near = 0.35, who: Prop | null = null, fixed = false; for (let i = 0; i < 26 && !fixed; i++) { const y = 1 - (i / 25) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), h = w.raycast(q, d.set(Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r), 0.35, skip); if (h?.surf.kind === 'prop') { if (h.surf.prop.def.extra) { who = h.surf.prop; break; } if (h.dist < near) { near = h.dist; who = h.surf.prop; } } else if (h) fixed = true; } if (who && !fixed) on.add(who); }
        for (const o of on) out.push({ p, on: o, at: o.pos.clone() });
      } return out;
    };
    // `paid`: it only fell down. Nobody shot it, and nobody else is to blame for it either.
    w.tick((dt) => { if ((t -= dt) > 0) return; t = 0.15; l ??= feel(); for (let i = l.length; i--;) { const { p, on, at } = l[i]!; if (!p.alive) l.splice(i, 1); else if (!on.alive || on.pos.distanceToSquared(at) > 0.06) { l.splice(i, 1); (p as Prop & { paid: boolean }).paid = true; w.destroy(p, { source: 'script', dir: new THREE.Vector3(0, 0, 1).applyQuaternion(p.quat) }); } } });
  }
  private readonly hung: Prop[] = [];
  /** Snow lying about: x, floor, z, radius. One mesh, nothing to trip over. */
  drifts(at: readonly (readonly [number, number, number, number])[]) {
    const r = this.rng, list = at.map(([x, y, z, R]) => { const a = r() * 6, h = Math.min(0.1, R * 0.07), pos: number[] = [], N = 40, rings = [0, 0.45, 0.8, 1], hy = [1, 0.8, 0.32, 0], at = (i: number, j: number) => { const t = (i / N) * Math.PI * 2, f = R * rings[j]! * (1 + 0.16 * Math.sin(t * 3 + a) + 0.09 * Math.sin(t * 5 + a * 2)); return [x + Math.cos(t) * f, y + 0.004 + h * hy[j]!, z + Math.sin(t) * f]; }; for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const A = at(i, j), B = at(i, j + 1), C = at(i + 1, j + 1), D = at(i + 1, j); pos.push(...A, ...C, ...B); if (j) pos.push(...A, ...D, ...C); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.computeVertexNormals(); return q; });
    if (!list.length) return; const m = new THREE.Mesh(mergeGeometries(list)!, new THREE.MeshStandardMaterial({ color: 0xeaf1fb, roughness: 0.9 })); for (const g of list) g.dispose(); m.receiveShadow = true; this.w.scene.add(m); this.w.own(m.geometry); this.w.own(m.material);
  }
  /** A little snow, wherever he is. One draw call and no work for the processor. */
  snowfall(o: { n?: number; roofs?: readonly Roof[]; floor?: number } = {}) {
    const n = o.n ?? 1100, r = this.rng, p = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < p.length; i++) p[i] = r(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const roofs = Array.from({ length: 6 }, (_, i) => { const q = o.roofs?.[i]; return q ? [new THREE.Vector4(q[0], q[1], q[2], q[3]), q[4]] as const : [new THREE.Vector4(1, 1, 0, 0), 0] as const; });
    const u = { uT: { value: 0 }, uPx: { value: 1 }, uR: { value: roofs.map((q) => q[0]) }, uH: { value: roofs.map((q) => q[1]) }, uF: { value: o.floor ?? 0 } }, m = new THREE.ShaderMaterial({ name: 'snowfall', uniforms: u, transparent: true, depthWrite: false,
      vertexShader: `uniform float uT, uF, uPx, uH[6]; uniform vec4 uR[6]; varying float vA;
        void main() { vec3 B = vec3(26.0, 11.0, 26.0), s = position; float v = 0.8 + 0.5 * fract(s.x * 91.7); vec3 q = s * B; q.y -= uT * v; q.x += sin(uT * 0.7 + s.z * 40.0) * 0.5 + uT * 0.25; q.z += cos(uT * 0.55 + s.x * 40.0) * 0.4;
          q = mod(q - cameraPosition + B * 0.5, B) - B * 0.5 + cameraPosition; vA = 1.0; if (q.y < uF) vA = 0.0; for (int i = 0; i < 6; i++) if (q.x > uR[i].x && q.z > uR[i].y && q.x < uR[i].z && q.z < uR[i].w && q.y < uH[i]) vA = 0.0;
          vec4 c = viewMatrix * vec4(q, 1.0); float d = -c.z; vA *= smoothstep(0.5, 1.6, d) * (1.0 - smoothstep(9.0, 13.0, length(c.xyz))); gl_Position = projectionMatrix * c; gl_PointSize = clamp(uPx * (0.034 + 0.03 * s.y) / max(d, 0.1), 1.6, 18.0); if (vA <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: `varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.95, 0.97, 1.0), vA * smoothstep(1.0, 0.35, r) * 0.9);\n#include <colorspace_fragment>\n}` }), pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 3;
    const size = new THREE.Vector2(); pts.onBeforeRender = (re, _s, cam) => { u.uPx.value = re.getDrawingBufferSize(size).y * 0.5 * cam.projectionMatrix.elements[5]!; }; this.w.tick((_, t) => { u.uT.value = t; }); this.w.scene.add(pts); this.w.own(g); this.w.own(m);
  }
}
const PI = Math.PI, E = PI / 2, W = -PI / 2;
/** What each place gets, by hand. Something with balls on it can be seen from where he starts; where there is a fight, the floor stays his. Heights are the floor's. */
const DRESS: Record<LevelId, (f: Festoon) => void> = {
  // The neighbours have been asked not to.
  backyard(f) {
    f.kinds = [0, 2, 3]; f.tree('m', [-4.5, 0, 1.7], 0, 5, { snow: 0.5 }); f.tree('l', [7.6, 0, f.act < 3 ? -1.4 : -2], 3, 3, { snow: 0.6 }); f.men([4.7, 0, 3.7, 0], [6, 0, 3.9, 1], [7.2, 0, 4.3, 2]);
    if (f.calm) { f.put('xmas_sleigh', [-11.4, 0, 4.6], { ry: 1.9 }); }
    f.wreath([-16.94, 1.05, 0.2], E, 0); f.lights(0.96, -3.5, 2.08, 0, 2.08); f.lights(0.96, 0, 2.08, 3.5, 2.08);
    f.canes(0, [-1.5, 5.7, PI], [1.5, 5.7]); f.crossed(0, [-2.9, 4.3], [2.8, 4.3]); f.drifts([[-4.5, 0, 1.9, 1.7], [6, 0, 3.8, 2], [7.6, 0, -1.4, 2.2], [-11.4, 0, 4.4, 2], [2.6, 0, 9.2, 1.4], [-8, 0, -20, 1.8], [10, 0, -15, 2.2], [-12, 0, -3, 1.5]]); f.snowfall({ n: 900 });
  },
  // Glass balls, in a china shop.
  china_shop(f) {
    f.kinds = [0, 5, 4]; /* In the aisle it would take two rows of shelves with it */ f.tree('m', f.calm ? [-2.05, 0, 6.9] : [-1.95, 0, 3.4], 0, f.calm ? 3 : 0); if (f.calm) { f.tree('m', [2.05, 0, -7.9], 1, 3); f.put('xmas_sleigh', [-6.9, 0, 7], { ry: PI }); } else f.heap([-3.3, 0, 7.4], 3);
    f.tree('s', [1.14, 1.05, -10.42], 3); f.wreath([-2.4, 0.62, -9.7], 0, 0); f.wreath([2.4, 0.62, -9.7], 0, 0); f.lights(0.98, -1.6, -9.66, 1.6, -9.66); for (const z of [-3.5, 2.9]) { f.wreath([-8.98, 3.3, z], E, 1); f.wreath([8.98, 3.3, z], W, 1); }
  },
  // The sleigh takes premium.
  gas_station(f) {
    f.kinds = [3, 4, 0]; f.tree('l', [1.5, 5.45, -2.6], 3); f.tree('m', [-0.9, 0, 3.2], 2, 5); f.put('xmas_sleigh', [-4.05, 0, 0.7], { ry: 0.08 + PI }); f.men([-5.4, 0, 7.4, 2]); if (f.calm) f.men([-13.4, 0, 11.6, 0]);
    f.wreath([-7.4, 2.6, -0.67], 0); f.wreath([-0.6, 2.6, -0.67], 0); for (let i = 0; i < 3; i++) f.lights(4.86, -10.6 + i * 4.5, 0.24, -6.1 + i * 4.5, 0.24); f.canes(0, [-3.2, 6.1], [-0.6, 6.1, PI]); f.crossed(0, [-7.4, 7.4]);
  },
  // A tradition from somewhere else meets a tradition from somewhere else.
  pinata_shop(f) {
    f.kinds = [6, 2, 0]; if (f.calm) f.tree('l', [-2.9, 0, 1], 2, 7); f.tree('m', f.calm ? [3, 0, 8.7] : [-1.95, 0, 5.6], 0, f.calm ? 5 : 0); if (!f.calm) f.heap([3, 0, 8.7], 5); if (f.calm) { f.put('xmas_sleigh', [3.6, 0, -11.4], { ry: -0.7 }); f.men([-1.4, 0, -12.2, 1]); }
    for (const x of [-6.4, 6.4]) { f.wreath([x, 2.5, 6.1], 0, 1); f.lights(3.5, x, 5.94, x, -1.34); } f.crossed(0, [-2.6, 7.6], [1.6, 7.6]);
  },
  // Contemporary wing.
  museum(f) {
    f.kinds = [1, 4, 5, 3]; f.tree('m', [-2.75, 0, 7.8], 1, 0); f.heap([-3.8, 0, 7.3], 3); f.heap([3.8, 0, 7.4], 3); f.tree('m', [2.8, 0, f.act < 3 ? 7.8 : 6.95], 1, 0); if (f.act < 3) f.tree('l', [-2.95, 0, -15.8], 0, 5); if (f.calm) { f.put('xmas_sleigh', [-9.8, 0, 2.6], { ry: 0.9 }); f.men([-9.4, 0, 10.6, 0]); }
    for (const x of [-7, 7]) { f.wreath([x, 2.9, 10.56], 0); f.wreath([x, 2.9, 5.06], 0, 1); }
  },
  // Issued: one tree. The other one is a surprise inspection.
  army_depot(f) {
    f.kinds = [7, 0, 3]; f.tree('l', [-5.1, 0, 12.4], 3, 6, { snow: 0.7 }); f.tree('s', [2.1, 0, 23.2], 0, 1, { snow: 0.3 }); f.tree('m', [3.4, 0, 21.6], 3, 0, { snow: 0.6 }); f.men([-3.4, 0, 24.2, 2, 0], [3.9, 0, 24.6, 2, 0]); if (f.calm) f.put('xmas_sleigh', [4.7, 0, 3.4], { ry: 0.5 });
    f.wreath([-5.5, 1.5, -26.25], 0, 0, 1.4, 0.286); f.drifts([[-5.1, 0, 12.4, 2.6], [3.2, 0, 22, 1.8], [-14, 0, 27, 3], [12, 0, 29, 2.6], [-26, 0, 9, 3], [24, 0, 1, 3]]); f.snowfall();
  },
  // Everything is dry, for a change.
  aquarium(f) {
    f.kinds = [5, 1, 0]; f.tree('m', f.act < 3 ? [-2.55, 0, 6.3] : [-2.9, 0, 6.9], 1, 4); f.tree('m', f.act < 3 ? [2.55, 0, 6.3] : [2.2, 0, 4.2], 2, 4); if (f.calm) { f.tree('l', [3.3, 0, -9.9], 1, 5); f.put('xmas_sleigh', [-9.6, 0, 4.6], { ry: 1.2 }); f.men([9.9, 0, 0.9 + 1.4, 1]); }
    f.wreath([-13, 3, 6], E, 1); f.wreath([13, 3, 3], W, 1); f.wreath([-4, 3.6, 13], PI); f.wreath([4, 3.6, 13], PI);
  },
  // Closed on public holidays since the year 900.
  mayan_ruins(f) {
    f.kinds = [2, 4, 6]; f.tree('l', [8.3, 0, 16.2], 2, 5); f.tree('m', [-2.75, 0, 18.15], 0); f.heap([-3.9, 0, 21], 4); f.men([-9.6, 0, 16.2, 1]); if (f.calm) { f.put('xmas_sleigh', [-19.5, 0, -12], { ry: 0 }); f.tree('m', [-4.2, 6, -8.8], 3, 0); }
    f.wreath([0, 7.35, -10.9], 0, 0, 1); f.crossed(0, [-1.9, 21.4], [1.9, 21.4]);
  },
  // No naked flames. The candles are electric, he says.
  fireworks_factory(f) {
    f.kinds = [0, 2]; f.tree('m', f.act < 3 ? [-1.3, 0, 8.7] : [1.4, 0, 9], 3); if (f.act < 3) f.tree('l', [-10.9, 0, -20.6], 2, 4); f.wreath([-3.68, 1.35, -1.1], 0, 0, 0.6); f.wreath([-11, 4.9, -16.84], 0, 1, 1.5); f.wreath([11, 4.9, -16.84], 0, 1, 1.5); f.canes(0, [-2.6, 13, PI], [2.6, 13]); f.crossed(0, [-4.2, 12.4]);
    if (f.calm) { f.put('xmas_sleigh', [10.8, 0, -29.6], { ry: -0.5 }); f.men([-1.6, 0, -22.3, 2]); }
  },
  // Step 4: wrap it.
  balloon_factory(f) {
    f.kinds = [5, 2, 6, 0]; f.tree('l', [3.8, 0, 8.9], 2, 6); if (f.calm) { f.tree('m', [-3.4, 0, 3.4], 1, 3); f.put('xmas_sleigh', [3.6, 0, -9.6], { ry: 0.4 }); f.men([-3.2, 0, -9.4, 1]); }
    for (let i = 0; i < 7; i++) f.put('xmas_gift', [-7.9, 0.885, 8.27 - i * 2.06], { v: 5, ry: i }); f.wreath([-14.83, 3, 7.2], E, 0, 1.5); f.wreath([14.83, 4.2, -4], W, 0, 1.5); f.wreath([-3, 3.4, 14.83], PI, 1, 1.5); f.wreath([3, 3.4, 14.83], PI, 1, 1.5);
  },
  // Visible from space, after dark.
  great_wall(f) {
    f.kinds = [0, 3, 4]; f.tree('l', [9.2, 4, 12], 0, 5, { snow: 0.4 }); f.tree('m', [-2.7, 4, 20.2], 3, 5, { snow: 0.5 }); f.men([-5.55, 4, 12.2, 0], [-4.65, 4, 12, 1]); if (f.calm) { f.put('xmas_sleigh', [6.6, 4, 22.3], { ry: -2.2 }); }
    f.wreath([-3.5, 4.76, 8.5], 0); f.wreath([3.5, 4.76, 8.5], 0, 1); f.drifts([[-2.7, 4, 20.4, 1.7], [9, 4, 12.2, 2.2], [0.6, 4, 26, 1.8]]); f.snowfall({ floor: 4 });
  },
  // Aisle 14 to 40. It has been up since August.
  everything_store(f) {
    f.kinds = [0, 2, 6]; f.tree('l', [6.5, 0, 11.8], 3, 6); if (f.act < 3) { f.tree('m', [-5.9, 0, 11], 0, 0); f.tree('m', [-5.9, 0, 8.9], 1, 0); } if (f.calm) { f.put('xmas_sleigh', [0, 0, -14.4], { ry: 0 }); f.heap([3.1, 0, -14.4], 12); f.men([-3, 0, -15, 0]); }
    for (const x of [-7.2, 7.2]) { f.wreath([x, 2.8, -3.57], 0); f.wreath([x, 2.8, -14.57], 0, 1); }
  },
  // You must be this jolly to ride.
  amusement_park(f) {
    f.kinds = [0, 6, 2, 3]; f.tree('l', [2.7, 0, 10.5], 2, 6); f.tree('m', [-2.6, 0, 5.2], 0, 0); f.men([-2.5, 0, 13.7, 1]); if (f.calm) { f.put('xmas_sleigh', [-2, 0, -2.4], { ry: 0.2 }); f.men([17.6, 0, 11.4, 0]); }
    f.canes(0, [-1.7, 15, PI], [3, 7.6, PI]); f.crossed(0, [-3.1, 9.4]); for (const x of [-4.28, 4.28]) f.wreath([x, 2, 15.6], x < 0 ? E : W, 0); f.snowfall({ n: 700 });
  },
  // 000 seconds without incident.
  oil_refinery(f) {
    f.kinds = [0, 3, 2]; f.tree('l', [-9.4, 3.46, 10], 3); f.tree('m', [-1.8, 0, 11.8], 0, 5); f.men([-4.3, 0, 14.6, 2]); if (f.calm) f.put('xmas_sleigh', [-4.4, 0, 17.6], { ry: 0.9 });
    for (const [z, v] of [[9.4, 0], [2.4, 1], [-4.6, 0], [-11.6, 1]] as const) f.wreath([19.46, 3, z], W, v, 2.4); f.wreath([2.6, 1.45, 9.09], 0.2, 0, 0.9); for (const x of [-5.6, 5.6]) f.wreath([x, 3, 0.75], 0);
  },
  // Double parked.
  downtown(f) {
    f.kinds = [0, 2, 3]; f.tree('l', [9.3, 0.15, 8.75], 3, 0, { snow: 0.4, s: 0.85 }); f.tree('m', [2.4, 0, 12.4], 0, 4, { snow: 0.3 }); f.tree('s', [-4.6, 1.45, 16.75], 1); if (f.act < 3) f.tree('l', [17.4, 0.15, -19.5], 0, 6, { snow: 0.4, s: 1.35 }); f.put('xmas_sleigh', [-5, 0, 11.6], { ry: PI }); f.men([-8.6, 0.15, 17.6, 0], [8.3, 0.15, 15.4, 1]);
    f.wreath([-11, 1.9, 12], E); f.wreath([-6.9, 3.2, 15.67], 0, 1); f.wreath([6.9, 3.2, 15.67], 0, 1); f.canes(0.15, [7, 11.4, W]); f.crossed(0.15, [7.1, 14.8, W]); f.drifts([[9.5, 0.15, 8.8, 2], [17.2, 0.15, -19, 3], [-8.4, 0.15, 18.4, 1.5], [-20, 0.15, -8.6, 1.8], [2, 0, 27, 2]]); f.snowfall();
  },
  // Two moons, no chimneys.
  mars(f) {
    f.kinds = [5, 1, 4]; f.tree('l', [-1.9, 0, 13.8], 1, 6); f.men([2.2, 0, 19.4, 3], [-3.4, 0, 22.4, 4]); f.put('xmas_sleigh', [6.2, 0, -5.4 + 9], { ry: 0.8 }); f.wreath([-19.93, 1.5, 1.7], E + 0.1); f.tree('m', [11, 0, 24], 2, 0);
  },
};
/** `dress` is for the tests and for trying things out. */
export function festoon(w: LevelBuilder, l: LevelDef, dress: (f: Festoon) => void = DRESS[l.id]) { let seed = 1224 + w.act; for (const c of l.id) seed = (seed * 31 + c.charCodeAt(0)) | 0; const f = new Festoon(w, makeRng(seed >>> 0), l); dress(f); f.hold(); }
