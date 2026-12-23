import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { SpillHandle, SpillOpts, WorldApi } from '../core/types';
import { clamp, damp, rand, smooth } from '../core/math';
import { GROUP, type World } from './world';

/** Holes in the floor, clouds in the air, puddles and thrown blobs: everything act three does to the ground you stand on. All pooled, all instanced: seven draw calls when everything happens at once. */
const HOLES = 14, SLABS = 9, SPRIGS = 7, AREAS = 26, SHELLS = 14, BLOBS = 14, BITE = 0.4, STAY = 3.2, SHUT = 1.1;
interface Hole { on: boolean; p: THREE.Vector3; r: number; t: number; len: number; out?: () => void; open: boolean; seed: number; fxT: number }
interface Area { on: boolean; id: number; p: THREE.Vector3; r: number; t: number; len: number; grow: number; dps: number; air: boolean; color: THREE.Color; seed: number; fxT: number }
interface Blob { on: boolean; a: THREE.Vector3; b: THREE.Vector3; p: THREE.Vector3; h: number; t: number; len: number; dmg: number; r: number; size: number; color: number; puddle: SpillOpts | false; land?: (at: THREE.Vector3) => void; drip: number }
export const OCHRE = 0xffb52e, VIOLET = 0xb56cff, SICK = 0xc9e04a;

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), _c = new THREE.Color(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
/** Same every time for the same hole: which slab goes where. */
const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const paint = (g: THREE.BufferGeometry, f: (x: number, y: number, z: number, i: number) => readonly number[]) => { const p = g.attributes.position!, n = f(0, 0, 0, 0).length, c = new Float32Array(p.count * n); for (let i = 0; i < p.count; i++) c.set(f(p.getX(i), p.getY(i), p.getZ(i), i), i * n); g.setAttribute('color', new THREE.BufferAttribute(c, n)); g.userData.shared = true; return g; };
const keep = <T extends THREE.Material>(m: T) => { m.userData.shared = true; return m; };

/** One broken piece of floor. Hinged at its outer edge, tip towards the middle; the top is whatever the floor was, the rest is earth and white threads. */
const slabG = (() => {
  const a = Math.PI / SLABS, w = Math.sin(a) * 0.93, sh = new THREE.Shape([[-w, 0], [-w * 0.45, 0.07], [w * 0.2, -0.03], [w, 0], [w * 0.5, -0.36], [w * 0.36, -0.56], [w * 0.1, -0.84], [-w * 0.12, -0.7], [-w * 0.3, -0.5], [-w * 0.66, -0.34]].map(([x, y]) => new THREE.Vector2(x!, -y!)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.13, bevelEnabled: false }).rotateX(-Math.PI / 2); g.deleteAttribute('uv'); g.computeVertexNormals();
  return paint(g, (_x, y, _z, i) => (g.attributes.normal!.getY(i) > 0.7 ? [1, 1, 1] : y < 0.02 ? [0.34, 0.24, 0.2] : [0.62, 0.5, 0.42]));
})();
/** What shines through the cracks, and the hole it leaves. */
const coreG = paint(new THREE.SphereGeometry(1, 22, 6, 0, 6.2832, 0, 1.5708), (x, _y, z) => { const k = clamp(1 - Math.hypot(x, z)); return [0.4 + k * 0.6, 0.22 + k * 0.78, 0.35 + k * 0.35]; });
/** Threads running out over the floor ahead of it. */
const veinG = (() => {
  const v: number[] = [], c: number[] = []; for (let i = 0; i < 11; i++) { let a = (i / 11) * 6.283 + hash(i, 1) * 0.4, r = 0.7; const end = 1.5 + hash(i, 2) * 1.3; let x = Math.sin(a) * r, z = Math.cos(a) * r; const n = 6; for (let k = 0; k < n; k++) { a += (hash(i, k + 5) - 0.5) * 0.55; r += (end - 0.7) / n; const X = Math.sin(a) * r, Z = Math.cos(a) * r, w = 0.055 * (1 - k / n) + 0.012, W = 0.055 * (1 - (k + 1) / n) + 0.008, l = Math.hypot(X - x, Z - z), nx = (Z - z) / l, nz = -(X - x) / l, q = 1 - k / n, Q = 1 - (k + 1) / n; v.push(x + nx * w, 0, z + nz * w, X + nx * W, 0, Z + nz * W, x - nx * w, 0, z - nz * w, X + nx * W, 0, Z + nz * W, X - nx * W, 0, Z - nz * W, x - nx * w, 0, z - nz * w); for (const s of [q, Q, q, Q, Q, q]) c.push(1, 1, 1, Math.min(1, s * 1.6)); x = X; z = Z; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.userData.shared = true; return g;
})();
/** A toadstool the size of a thumb. */
const sprigG = (() => { const stem = new THREE.CylinderGeometry(0.05, 0.08, 0.5, 6, 1, true).translate(0, 0.25, 0), cap = new THREE.SphereGeometry(0.24, 9, 4, 0, 6.2832, 0, 1.75).scale(1, 0.8, 1).translate(0, 0.44, 0), n = stem.attributes.position!.count; const g = mergeGeometries([stem, cap])!; g.deleteAttribute('uv'); return paint(g, (_x, y, _z, i) => (i < n ? [0.95, 0.88, 0.72] : y > 0.6 ? [1.5, 1.15, 0.5] : [0.95, 0.42, 0.62])); })();
/** Spilt something. Darker in the middle and a bright lip: the lip is where it starts to hurt. */
const spillG = (() => {
  const n = 40, v: number[] = [], c: number[] = [], R = (i: number) => 1 + 0.045 * Math.sin(i * 0.9425) + 0.03 * Math.sin(i * 2.042 + 1); const rows: [number, number[]][] = [[0, [0.34, 0.3, 0.42, 0.3]], [0.8, [0.5, 0.45, 0.6, 0.42]], [0.9, [1.25, 1.2, 1.25, 0.95]], [1, [1.5, 1.45, 1.4, 0.9]], [1.06, [1, 1, 1, 0]]];
  for (let i = 0; i < n; i++) for (let k = 0; k < rows.length - 1; k++) { const [r0, c0] = rows[k]!, [r1, c1] = rows[k + 1]!, at = (j: number, r: number) => { const a = (j / n) * 6.28318, q = r * R(j % n); return [Math.sin(a) * q, 0, Math.cos(a) * q]; }, A = at(i, r0), B = at(i, r1), C = at(i + 1, r1), D = at(i + 1, r0); v.push(...A, ...B, ...C); c.push(...c0, ...c1, ...c1); if (r0) { v.push(...A, ...C, ...D); c.push(...c0, ...c1, ...c0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.userData.shared = true; return g;
})();
const shellG = (() => { const g = new THREE.SphereGeometry(1, 24, 9, 0, 6.2832, 0, 1.62); g.userData.shared = true; return g; })();
const blobG = (() => { const g = new THREE.IcosahedronGeometry(0.2, 2), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { _p.fromBufferAttribute(p, i); const k = 1 + 0.13 * Math.sin(_p.x * 31 + 1) * Math.sin(_p.y * 27) + 0.1 * Math.sin(_p.z * 38); p.setXYZ(i, _p.x * k, _p.y * k, _p.z * k); } g.computeVertexNormals(); return paint(g, (_x, y) => { const k = 0.75 + (y / 0.2) * 0.35; return [k, k, k]; }); })();

const slabM = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })), sprigM = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })), coreM = keep(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
const veinM = keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })), spillM = keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })), blobM = keep(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
/** The cloud itself: drawn at its edge and next to nothing in the middle, so you can always see what is standing in it. */
const shellU = { uT: { value: 0 } }, shellM = keep(new THREE.ShaderMaterial({
  uniforms: shellU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 vN,vV,vC,vL; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vN=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)))); vV=cameraPosition-w.xyz; vL=position; vC=instanceColor; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: 'varying vec3 vN,vV,vC,vL; uniform float uT; void main(){ float d=length(vV), f=1.-abs(dot(normalize(vN),vV/d)); float a=atan(vL.x,vL.z), n=.5+.25*sin(a*5.+vL.y*7.-uT*1.3)+.25*sin(a*9.-vL.y*11.+uT*1.9); float k=pow(f,3.)*(.35+.65*n)*.62+.035; k*=smoothstep(.3,1.6,d); gl_FragColor=vec4(vC*(.75+.5*n),k);\n#include <colorspace_fragment>\n}',
}));

export class Spores {
  private holes: Hole[] = Array.from({ length: HOLES }, () => ({ on: false, p: new THREE.Vector3(), r: 1, t: 0, len: 1, open: false, seed: 0, fxT: 0 })); private areas: Area[] = Array.from({ length: AREAS }, () => ({ on: false, id: 0, p: new THREE.Vector3(), r: 1, t: 0, len: 1, grow: 0.5, dps: 0, air: false, color: new THREE.Color(), seed: 0, fxT: 0 }));
  private blobs: Blob[] = Array.from({ length: BLOBS }, () => ({ on: false, a: new THREE.Vector3(), b: new THREE.Vector3(), p: new THREE.Vector3(), h: 1, t: 0, len: 1, dmg: 0, r: 1, size: 1, color: OCHRE, puddle: false, drip: 0 }));
  private slab; private core; private vein; private sprig; private spill; private shell; private blob; private uid = 0; private biteT = 0; private busy = { holes: false, areas: false, blobs: false };
  /** The floor here, for the slabs. */ soil = new THREE.Color(0x6b4b31);
  /** He is standing in it right now, 0..1. */ foul = 0;
  constructor(private w: World) {
    const make = (g: THREE.BufferGeometry, m: THREE.Material, n: number, order = 0, shade = false) => { const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.renderOrder = order; im.receiveShadow = shade; for (let i = 0; i < n; i++) { im.setMatrixAt(i, ZERO); im.setColorAt(i, _c.setRGB(1, 1, 1)); } im.visible = false; w.scene.add(im); return w.own(im); };
    this.slab = make(slabG, slabM, HOLES * SLABS, 0, true); this.core = make(coreG, coreM, HOLES); this.vein = make(veinG, veinM, HOLES, 2); this.sprig = make(sprigG, sprigM, HOLES * SPRIGS); this.spill = make(spillG, spillM, AREAS, 2); this.shell = make(shellG, shellM, SHELLS, 4); this.blob = make(blobG, blobM, BLOBS);
  }

  // ── what the world asks for ──
  sprout(at: THREE.Vector3, r: number, seconds: number, out?: () => void) {
    const w = this.w; let h = this.holes.find((x) => !x.on); if (!h) h = this.holes.filter((x) => x.open).sort((a, b) => b.t - a.t)[0]; if (!h) { w.after(seconds, () => out?.()); return; } // nobody waits because the floor is full
    h.on = true; h.p.copy(at); h.r = clamp(r * 1.25 + 0.2, 0.5, 6); h.t = 0; h.len = seconds; h.out = out; h.open = false; h.seed = rand(100); h.fxT = 0; this.busy.holes = true; w.warn(at, h.r * 1.12, seconds, OCHRE); w.audio.play('fun_rise', { pos: at.clone(), gain: clamp(0.55 + r * 0.25, 0.5, 1.2), pitch: clamp((1.55 / seconds) * (1.15 - r * 0.15), 0.45, 1.8) });
  }
  spillAt(at: THREE.Vector3, air: boolean, o: SpillOpts = {}): SpillHandle {
    const x = this.areas.find((q) => !q.on) ?? this.areas.reduce((a, q) => (q.len - q.t < a.len - a.t ? q : a)), id = ++this.uid; x.on = true; x.id = id; x.p.copy(at); x.p.y = this.floor(at) + 0.03 + (id % 5) * 0.004; x.r = o.r ?? 2; x.t = 0; x.len = o.seconds ?? 4; x.grow = Math.max(0.05, o.grow ?? 0.5); x.dps = o.dps ?? 14; x.air = air; x.color.set(o.color ?? (air ? OCHRE : VIOLET)); x.seed = rand(6.28); x.fxT = 0; this.busy.areas = true;
    return { stop() { if (x.id === id && x.on) x.len = Math.min(x.len, x.t + 0.5); }, move(p) { if (x.id === id) { x.p.x = p.x; x.p.z = p.z; } }, get alive() { return x.on && x.id === id; } };
  }
  lob(from: THREE.Vector3, to: THREE.Vector3, o: Parameters<WorldApi['lob']>[2] = {}) {
    const w = this.w, b = this.blobs.find((x) => !x.on) ?? this.blobs[0]!; b.on = true; b.a.copy(from); b.p.copy(from); b.b.copy(to); b.b.y = this.floor(to); b.t = 0; b.len = o.time ?? 1.5; b.h = 0.6 + Math.hypot(to.x - from.x, to.z - from.z) * 0.24; b.dmg = o.damage ?? 12; b.r = o.radius ?? 1.5; b.size = o.size ?? 1; b.color = o.color ?? VIOLET; b.puddle = o.puddle ?? {}; b.land = o.land; b.drip = 0; this.busy.blobs = true;
    if (w.bounds.max[1] < 12) b.h = Math.min(b.h, Math.max(0.2, w.bounds.max[1] - 0.8 - Math.max(from.y, b.b.y))); w.warn(b.b, b.r, b.len, b.color); w.audio.play('fun_spit', { pos: from, gain: 0.8, pitch: rand(0.9, 1.1) });
  }
  private floor(p: THREE.Vector3) { const { mech } = this.w; return mech.nav.floorAt(p.x, p.z); }
  /** A bullet went by: from `o` along `d` for `len`. Anything soft in the way? */
  shoot(o: THREE.Vector3, d: THREE.Vector3, len: number) {
    if (!this.busy.blobs) return false; let hit = false; for (const b of this.blobs) { if (!b.on) continue; _p.copy(b.p).sub(o); const t = _p.dot(d), r = 0.2 * b.size + 0.14 + t * 0.006; if (t < 0 || t > len || _p.lengthSq() - t * t > r * r) continue; b.on = false; hit = true; const w = this.w; w.fx.burst(b.p, 'goo', 14, 1.1); w.fx.burst(b.p, 'spores', 12, 1); w.audio.play('fun_splat', { pos: b.p, gain: 0.8, pitch: 1.4 }); w.bonus(b.p, 'SHOT DOWN', 40); } return hit;
  }
  clear() { for (const x of this.areas) x.on = false; for (const x of this.blobs) x.on = false; this.foul = 0; }

  // ── every frame ──
  update(dt: number) { if (this.busy.holes) this.drawHoles(dt); if (this.busy.areas) this.drawAreas(dt); if (this.busy.blobs) this.drawBlobs(dt); }
  private drawHoles(dt: number) {
    const w = this.w; let any = false; this.holes.forEach((h, i) => {
      const hide = () => { for (let k = 0; k < SLABS; k++) this.slab.setMatrixAt(i * SLABS + k, ZERO); for (let k = 0; k < SPRIGS; k++) this.sprig.setMatrixAt(i * SPRIGS + k, ZERO); this.core.setMatrixAt(i, ZERO); this.vein.setMatrixAt(i, ZERO); }; if (!h.on) { hide(); return; }
      h.t += dt; const k = clamp(h.t / h.len), { x, y, z } = h.p, r = h.r;
      if (!h.open && h.t >= h.len) {
        h.open = true; const big = r > 2; w.fx.burst(h.p, 'soil', big ? 60 : 26, 0.8 + r * 0.4); w.fx.burst(_p.set(x, y + 0.3, z), 'spores', big ? 60 : 24, 0.8 + r * 0.5); w.fx.light(_p.set(x, y + 0.6, z), OCHRE, 10 + r * 4, 6 + r * 4, 0.3); w.audio.play('fun_out', { pos: h.p, gain: clamp(0.6 + r * 0.25, 0.6, 1.3), pitch: clamp(1.25 - r * 0.16, 0.5, 1.2) * rand(0.94, 1.06) }); w.shake(clamp((r * 1.1) / (3 + h.p.distanceTo(w.playerPos)), 0, big ? 1.2 : 0.35));
        for (const q of w.near(h.p, r)) if (!q.def.bot && !q.def.fixed) { w.blame(q); w.push(q, _d.copy(q.center).sub(h.p).setY(0.9).normalize().multiplyScalar(Math.min(q.mass, 60) * 3)); } h.out?.(); h.out = undefined;
      }
      const after = h.t - h.len, gone = smooth(clamp((after - STAY) / SHUT)); if (gone >= 1) { h.on = false; hide(); return; } any = true;
      // Lifts in jerks, like something with shoulders.
      const heave = h.open ? 1 : smooth(k) * 0.75 + 0.25 * k * Math.abs(Math.sin(k * k * 17)), pop = h.open ? 1 - Math.exp(-after * 11) : 0, shake = h.open ? 0 : k * 0.03;
      for (let s = 0; s < SLABS; s++) {
        const a = h.seed + (s / SLABS) * 6.28318, u = hash(h.seed, s), v = hash(s, h.seed + 3), tilt = heave * (0.36 + u * 0.24) + pop * (1.25 + v * 0.75) + rand(-shake, shake), out = pop * (0.12 + u * 0.2) * r;
        _m.compose(_p.set(x + Math.sin(a) * (r * 0.94 + out), y + 0.012 + heave * 0.04 * r - 0.17 * r * (1 - Math.min(1, heave * 1.6)) - gone * 0.6 * r, z + Math.cos(a) * (r * 0.94 + out)), _q.setFromEuler(_e.set(tilt * (1 - gone * 0.6), a, (v - 0.5) * 0.35 * heave)), _s.set(r * 0.98, r * (0.8 + u * 0.5), r * (0.88 + v * 0.2)));
        this.slab.setMatrixAt(i * SLABS + s, _m); this.slab.setColorAt(i * SLABS + s, _c.copy(this.soil).multiplyScalar(0.8 + u * 0.35));
      }
      const beat = 0.8 + 0.2 * Math.sin(h.t * 22), glow = h.open ? Math.max(0.045, 1.7 * Math.exp(-after * 4.5)) : 0.45 + k * 1.5 * beat, cr = r * (0.9 + pop * 0.05) * (1 - gone); this.core.setMatrixAt(i, _m.makeScale(cr, h.open ? 0.02 : 0.02 + heave * 0.36 * r, cr).setPosition(x, y + 0.018, z)); this.core.setColorAt(i, _c.setRGB(glow * 1.5, glow * 1.05, glow * 0.3));
      const run = r * (0.45 + 0.6 * smooth(k)) * (1 - gone), vg = h.open ? 0.75 + 0.5 * Math.exp(-after * 3) : 0.7 + k * 0.6 * beat; this.vein.setMatrixAt(i, _m.makeRotationY(h.seed).scale(_s.set(run, 1, run)).setPosition(x, y + 0.022, z)); this.vein.setColorAt(i, _c.setRGB(vg * 1.1, vg * 0.9, vg * 0.55));
      for (let s = 0; s < SPRIGS; s++) {
        const u = hash(h.seed + 9, s), v = hash(s + 4, h.seed), a = h.seed * 2 + (s / SPRIGS) * 6.283 + u, start = h.len * (0.35 + v * 0.55), q = clamp((h.t - start) / 0.4), el = q <= 0 ? 0 : 1 + Math.pow(2, -8 * q) * Math.sin((q * 8 - 0.75) * 2.094) * -1, size = el * (0.55 + u * 0.75) * (0.7 + Math.min(r, 2) * 0.4) * (1 - gone), d = r * (1.12 + v * 0.6);
        this.sprig.setMatrixAt(i * SPRIGS + s, size > 0.01 ? _m.compose(_p.set(x + Math.sin(a) * d, y - 0.02, z + Math.cos(a) * d), _q.setFromEuler(_e.set((u - 0.5) * 0.5, a, (v - 0.5) * 0.5)), _s.setScalar(size)) : ZERO); this.sprig.setColorAt(i * SPRIGS + s, _c.setRGB(1, 0.8 + v * 0.2, 0.75 + u * 0.4));
      }
      if (!h.open && (h.fxT -= dt) <= 0) { h.fxT = 0.1; const a = rand(6.28), q = rand(r); w.fx.burst(_p.set(x + Math.sin(a) * q, y + 0.1 + k * 0.2 * r, z + Math.cos(a) * q), 'spores', 3 + Math.round(k * 4), 0.5 + k * 0.5); if (Math.random() < k) w.fx.burst(_p, 'soil', 3, 0.35 + k * 0.4); }
    });
    this.flush([this.slab, this.core, this.vein, this.sprig], any); this.busy.holes = any;
  }
  private drawAreas(dt: number) {
    const w = this.w, me = w.playerPos; shellU.uT.value += dt; let any = false, air = 0, worst: Area | null = null; this.areas.forEach((x, i) => {
      if (!x.on) { this.spill.setMatrixAt(i, ZERO); return; } x.t += dt; if (x.t >= x.len) { x.on = false; this.spill.setMatrixAt(i, ZERO); return; } any = true;
      const up = smooth(clamp(x.t / x.grow)), down = clamp((x.len - x.t) / 0.5), r = x.r * up * smooth(down) * (1 + 0.012 * Math.sin(x.t * 5 + x.seed));
      this.spill.setMatrixAt(i, _m.makeRotationY(x.seed).scale(_s.set(r, 1, r)).setPosition(x.p)); this.spill.setColorAt(i, x.color);
      if (x.air && air < SHELLS) { const h = Math.min(x.r * 0.85, 2.3) * up * smooth(down); this.shell.setMatrixAt(air, _m.makeRotationY(x.seed + x.t * 0.25).scale(_s.set(r, h, r)).setPosition(x.p)); this.shell.setColorAt(air++, x.color); }
      if ((x.fxT -= dt) <= 0) { x.fxT = x.air ? 0.12 : 0.35; const a = rand(6.28), q = r * Math.sqrt(Math.random()); w.fx.burst(_p.set(x.p.x + Math.sin(a) * q, x.p.y + (x.air ? rand(0.2, Math.min(1.6, x.r)) : 0.05), x.p.z + Math.cos(a) * q), 'spores', x.air ? 4 : 2, x.air ? 0.4 : 0.25); }
      if (up > 0.85 && x.dps > 0 && Math.hypot(me.x - x.p.x, me.z - x.p.z) < r * 0.96 && me.y - x.p.y < (x.air ? 2 : 0.5) && me.y - x.p.y > -1.7 && (!worst || x.dps > worst.dps)) worst = x;
    });
    for (let i = air; i < SHELLS; i++) this.shell.setMatrixAt(i, ZERO); this.flush([this.spill], any); this.flush([this.shell], air > 0); this.busy.areas = any;
    const bad = worst as Area | null; this.foul = damp(this.foul, bad ? 1 : 0, 8, dt); if (!bad) { this.biteT = Math.max(0, this.biteT - dt); return; }
    if ((this.biteT -= dt) <= 0) { this.biteT = BITE; w.hurt(bad.dps * BITE, _p.copy(bad.p).setY(me.y).clone()); }
  }
  private drawBlobs(dt: number) {
    const w = this.w; let any = false; this.blobs.forEach((b, i) => {
      if (!b.on) { this.blob.setMatrixAt(i, ZERO); return; } b.t += dt; const k = clamp(b.t / b.len); _d.copy(b.p); b.p.lerpVectors(b.a, b.b, k); b.p.y += 4 * b.h * k * (1 - k); _p.copy(b.p).sub(_d); const len = _p.length();
      const wall = len > 0.001 ? w.raycast(_d, _p.divideScalar(len), len + 0.05, undefined, GROUP.STATIC) : null; if (k >= 1 || (wall && k > 0.06)) { b.on = false; this.blob.setMatrixAt(i, ZERO); this.splat(b, k >= 0.97 || (wall!.normal.y > 0.7)); return; } any = true;
      const st = 1 + Math.min(0.5, (len / Math.max(dt, 1e-3)) * 0.03), wob = 0.08 * Math.sin(b.t * 19); this.blob.setMatrixAt(i, _m.compose(b.p, _q.setFromUnitVectors(UP, _p), _s.set(b.size * (1 + wob), b.size * st, b.size * (1 - wob)))); this.blob.setColorAt(i, _c.set(b.color).multiplyScalar(1.35)); if ((b.drip -= dt) <= 0) { b.drip = 0.06; w.fx.burst(b.p, 'spores', 2, 0.25); }
    });
    this.flush([this.blob], any); this.busy.blobs = any;
  }
  private splat(b: Blob, floor: boolean) {
    const w = this.w, me = w.playerPos, at = b.p.clone(); w.fx.burst(at.setY(at.y + 0.12), 'goo', 16, 0.9 + b.r * 0.2); w.fx.burst(at, 'spores', 14, 1); w.audio.play('fun_splat', { pos: at, gain: 0.8, pitch: rand(0.9, 1.1) / Math.sqrt(b.size) });
    if (Math.hypot(me.x - at.x, me.z - at.z) < b.r && Math.abs(me.y - at.y) < 1.8) w.hurt(b.dmg, at.clone(), { knock: 1.5 }); if (floor && b.puddle) this.spillAt(at, false, { r: 1.3, color: b.color, ...b.puddle }); b.land?.(at);
  }
  private flush(ms: THREE.InstancedMesh[], on: boolean) { for (const m of ms) { m.visible = on; if (on) { const e = m.instanceMatrix.array; let n = m.instanceMatrix.count; while (n > 1 && !e[n * 16 - 16] && !e[n * 16 - 15] && !e[n * 16 - 14]) n--; m.count = n; /* not the empty places behind the last one: that was 15k triangles of nothing */ m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; } } }
}
const UP = new THREE.Vector3(0, 1, 0);
