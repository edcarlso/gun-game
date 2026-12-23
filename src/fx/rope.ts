import * as THREE from 'three';
import type { PuddleFx, Quality } from '../core/types';
import { JET, PUDDLES } from '../core/jet';
import { clamp, damp, rand, smooth, TAU } from '../core/math';
import { SPR } from './atlas';
import { dir, type Ctx } from './ctx';
import { EXTRA, style, type Sprites } from './sprites';
import { ST } from './styles';

/** Puffs a second: one jet or four, it is the same fire. Tongues a second for all puddles together. */
const PUFFS: Record<Quality, number> = { high: 420, medium: 260, low: 140 }, TONGUES: Record<Quality, number> = { high: 120, medium: 70, low: 35 };
/** Metres from the nozzle: up to here it is a thin bright cord and nothing hides behind it, from there on it comes apart. */
const THIN = 5;
const NJ = Math.floor((EXTRA - 80) / 4), J = 9, NP = Math.max(...Object.values(PUDDLES)), NN = 8;

const lick = style({ spr: SPR.flame, s0: 0.7, s1: 0.45, a: 0.8, add: 0.4, heat: 1, cool: 1.3, fout: 0.3, rot: 0.1, g: 2.5, drag: 2 });
const FX = {
  /** Flame that has let go of the rope. See-through on purpose: he has to aim through it. */
  rag: style({ n: 3, spr: SPR.puff, s0: 0.4, s1: 1.25, grow: 0.6, c0: [0.14, 0.12, 0.1], a: 0.8, add: 0.08, heat: 0.76, cool: 1.15, dis: 0.8, fin: 0.08, fout: 0.3, drag: 2.6, g: 2.4, spin: 4 }),
  /** Licks at the thin part, upwards: small, or it is in his way. */
  curl: style({ spr: SPR.flame, s0: 0.7, s1: 1.1, a: 0.75, add: 0.12, heat: 0.84, cool: 1.1, fin: 0.1, fout: 0.4, rot: 0.25, g: 3, drag: 3 }),
  /** Burning drop. Where it lands it burns on for a moment. */
  gob: style({ spr: SPR.dot, s0: 1, s1: 0.75, c0: [3, 1.7, 0.42], c1: [2.3, 0.55, 0.06], add: 0.7, g: -11, drag: 0.35, stretch: 0.016, floor: 2, fout: 0.75, die: style({ ...lick, s0: 5, s1: 3 }) }),
  splash: style({ n: 3, spr: SPR.puff, s0: 0.45, s1: 1.3, grow: 0.5, c0: [0.12, 0.11, 0.1], a: 0.85, add: 0.08, heat: 0.82, cool: 1.05, dis: 0.75, fout: 0.35, drag: 3.4, g: 3, spin: 3 }),
  lick,
  /** Off the end of the nozzle, in the hands: no floor there. */
  drip: style({ spr: SPR.dot, s0: 1, s1: 0.5, c0: [3, 1.5, 0.3], c1: [2, 0.4, 0.04], add: 0.7, g: -3.2, stretch: 0.02, fout: 0.6 }),
  oil: style({ ...ST.drop, c0: [0.13, 0.062, 0.02], g: -11, stretch: 0.014, die: style({ spr: SPR.splash, s0: 0.8, s1: 2.6, grow: 0.5, c0: [0.1, 0.05, 0.018], a: 0.7, flat: true, fout: 0.2 }) }),
};

interface Pool { /** Metres up per metre of x and of z. */ sx: number; sz: number; on: boolean; gen: number; p: THREE.Vector3; r: number; to: number; lit: boolean; left: number; /** How much of it burns: the fire runs across. */ k: number; flare: number; seed: number; t: number; e: number }

/** Everything the flamethrower draws: the cord of burning liquid, what lights it, where it lands and what stays lying. */
export class Rope {
  private j = new Float32Array(NJ * J); private n = 0; private noz = new Float32Array(NN * 7); private nn = 0; private held = false; private q: Quality = 'medium';
  readonly pools: Pool[] = Array.from({ length: NP }, () => ({ sx: 0, sz: 0, on: false, gen: 0, p: new THREE.Vector3(), r: 0, to: 0, lit: false, left: 1, k: 0, flare: 0, seed: 0, t: 0, e: 0 }));
  readonly mesh: THREE.Mesh; private geo = new THREE.InstancedBufferGeometry(); private a = new THREE.InstancedBufferAttribute(new Float32Array(NP * 4), 4); private b = new THREE.InstancedBufferAttribute(new Float32Array(NP * 4), 4); private s = new THREE.InstancedBufferAttribute(new Float32Array(NP * 2), 2); private u;
  private puff = 0; private drop = 0; private curl = 0; private time = 0; private smokeT = 0; private lx = 0; private ly = 0; private lz = 0; private lk = 0;

  constructor(private c: Ctx, amb: { value: THREE.Color }) {
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]); this.a.setUsage(THREE.DynamicDrawUsage); this.b.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute('ia', this.a); this.geo.setAttribute('ib', this.b); this.s.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute('ic', this.s);
    this.u = { uT: { value: 0 }, uAmb: amb };
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, vertexShader: VERT, fragmentShader: FRAG, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.mesh.visible = false;
  }
  setQuality(q: Quality) { this.q = q; }

  rope(a: THREE.Vector3, b: THREE.Vector3, out: number, lit: boolean, load: number) {
    if (this.n >= NJ) return; const j = this.j, o = this.n * J, l = a.distanceTo(b); if (l < 0.02 || l > JET.gap * Math.max(1.4, load)) return; this.n++;
    j[o] = a.x; j[o + 1] = a.y; j[o + 2] = a.z; j[o + 3] = b.x; j[o + 4] = b.y; j[o + 5] = b.z; j[o + 6] = out; j[o + 7] = lit ? 1 : 0; j[o + 8] = load;
  }
  nozzle(p: THREE.Vector3, d: THREE.Vector3, lit: boolean) { if (this.nn >= NN) return; const o = this.nn++ * 7, z = this.noz; z[o] = p.x; z[o + 1] = p.y; z[o + 2] = p.z; z[o + 3] = d.x; z[o + 4] = d.y; z[o + 5] = d.z; z[o + 6] = lit ? 1 : 0; }

  splat(p: THREE.Vector3, n: THREE.Vector3, lit: boolean) {
    const { c } = this, { sp } = c, x = p.x + n.x * 0.06, y = p.y + n.y * 0.06, z = p.z + n.z * 0.06;
    if (!lit) { for (let i = 0, k = c.n(8); i < k; i++) { const d = dir(), v = rand(0.8, 3); sp.emit(FX.oil, x, y, z, (d.x + n.x) * v, (d.y + n.y) * v + 0.6, (d.z + n.z) * v, rand(0.4, 0.9), rand(0.02, 0.055)); } return; }
    // It spreads along what it hits rather than bouncing off.
    for (let i = 0, k = c.n(2.4); i < k; i++) { const d = dir(), s = d.x * n.x + d.y * n.y + d.z * n.z, v = rand(1.5, 4); sp.emit(FX.splash, x, y, z, (d.x - n.x * s) * v + n.x * 0.8, (d.y - n.y * s) * v + n.y * 0.8 + 0.4, (d.z - n.z * s) * v + n.z * 0.8, rand(0.35, 0.65), rand(0.4, 0.75)); }
    for (let i = 0, k = c.n(3); i < k; i++) { const d = dir(), v = rand(1.2, 4.2); sp.emit(FX.gob, x, y, z, (d.x + n.x) * v, (d.y + n.y) * v + 1, (d.z + n.z) * v, rand(0.35, 0.9), rand(0.014, 0.036)); }
    if (this.smokeT <= 0 && sp.load < 0.8) { this.smokeT = 0.22; sp.emit(ST.smoke, x, y + 0.5, z, rand(-0.3, 0.3), rand(1, 1.8), rand(-0.3, 0.3), rand(0.9, 1.5), rand(0.35, 0.55), 0.16, 0.15, 0.145); }
  }

  puddle(p: THREE.Vector3, r: number, lit: boolean, up?: THREE.Vector3): PuddleFx {
    const x = this.pools.find((q) => !q.on); if (!x) return { set() {}, stop() {} }; const gen = ++x.gen; x.on = true; x.p.copy(p); const lean = up && up.y < 0.9999 ? up : null; x.sx = lean ? -lean.x / lean.y : 0; x.sz = lean ? -lean.z / lean.y : 0; x.r = r * 0.4; x.to = r; x.lit = lit; x.left = 1; x.k = lit ? 0.4 : 0; x.flare = lit ? 0.5 : 0; x.seed = rand(TAU); x.t = x.e = 0;
    return {
      set: (nr, l, left) => { if (x.gen !== gen) return; if (l && !x.lit) { x.flare = 1; this.whump(x); } x.to = nr; x.lit = l; x.left = left; },
      stop: () => { if (x.gen !== gen || !x.on) return; x.on = false; x.gen++; if (x.k > 0.5) this.c.de.add(x.p.x, x.p.y, x.p.z, ...facing(x), x.to * 1.25, 30, SPR.scorch, 0, 0, 0, false, true, 0.7); },
    };
  }
  /** Wet, and now it is not. */
  private whump(x: Pool) { const { sp } = this.c; for (let i = 0, k = this.c.n(9 * x.to); i < k; i++) { const a = rand(TAU), r = x.to * Math.sqrt(Math.random()); sp.emit(FX.splash, x.p.x + Math.cos(a) * r, x.p.y + 0.1 + x.sx * Math.cos(a) * r + x.sz * Math.sin(a) * r, x.p.z + Math.sin(a) * r, Math.cos(a) * 0.8, rand(1.4, 3.4), Math.sin(a) * 0.8, rand(0.35, 0.6), rand(0.26, 0.46)); } }

  /** Throws the particles. Before the sprites are sorted. */
  update(dt: number) {
    const { c } = this, { sp } = c, busy = sp.load > 0.85 ? 0.5 : 1, { j } = this; this.time += dt; this.smokeT -= dt;
    // ── what the cord sheds ──
    let w = 0, len = 0, wet = 0, far = 0, near = 1e9, at = -1; for (let i = 0; i < this.n; i++) { const o = i * J, out = j[o + 6]!; len += 1; if (!j[o + 7]) { wet++; continue; } w += clamp((out - THIN) / 7, 0, 1); far = Math.max(far, out); }
    if (w > 0) {
      this.puff += PUFFS[this.q] * busy * Math.min(1, w / 5) * dt; this.drop += PUFFS[this.q] * 0.16 * busy * dt; let g = 0;
      while (this.puff >= 1 && g++ < 24) { this.puff--; const o = this.some(w); if (o < 0) break; this.shed(o); }
      while (this.drop >= 1 && g++ < 32) { this.drop--; const o = this.some(w); if (o < 0) break; const t = Math.random(), k = rand(9, 20), [dx, dy, dz] = this.way(o); sp.emit(FX.gob, j[o]! + dx * t * this.gap, j[o + 1]! + dy * t * this.gap - 0.05, j[o + 2]! + dz * t * this.gap, dx * k + rand(-1, 1), dy * k + rand(-1.5, 0.5), dz * k + rand(-1, 1), rand(0.5, 1.1), rand(0.012, 0.03)); }
    } else this.puff = 0;
    if (far > 0) { this.curl += PUFFS[this.q] * 0.22 * busy * dt; let g = 0; while (this.curl >= 1 && g++ < 6) { this.curl--; const o = Math.floor(Math.random() * Math.min(this.n, 12)) * J, out = j[o + 6]!; if (!j[o + 7] || out < 1.4 || out > THIN * 2) continue; const t = Math.random(), [dx, dy, dz] = this.way(o), k = rand(5, 11), s = (0.06 + 0.035 * out) * rand(0.8, 1.3); sp.emit(FX.curl, j[o]! + dx * t * this.gap, j[o + 1]! + dy * t * this.gap + s * 0.35, j[o + 2]! + dz * t * this.gap, dx * k, dy * k + rand(0.6, 1.6), dz * k, rand(0.18, 0.34), s); } }
    if (wet) { this.drop += (this.q === 'low' ? 36 : 90) * busy * dt; let g = 0; while (this.drop >= 1 && g++ < 8) { this.drop--; const o = Math.floor(Math.random() * this.n) * J; if (j[o + 7] || j[o + 6]! < 2) continue; const k = rand(14, 26), [dx, dy, dz] = this.way(o); sp.emit(FX.oil, j[o + 3]!, j[o + 4]!, j[o + 5]!, dx * k + rand(-0.8, 0.8), dy * k + rand(-1, 0.6), dz * k + rand(-0.8, 0.8), rand(0.4, 0.9), rand(0.02, 0.05)); } }
    // One light for the lot, two thirds of the way out: the far end has its own fire to stand in.
    if (far > 0) { const want = Math.max(2, far * 0.62); for (let i = 0; i < this.n; i++) { const o = i * J, d = Math.abs(j[o + 6]! - want); if (j[o + 7] && d < near) { near = d; at = o; } } }
    if (at >= 0) { const s = this.lk < 0.05 ? 1 : 1 - Math.exp(-14 * dt); this.lx += (j[at + 3]! - this.lx) * s; this.ly += (j[at + 4]! - this.ly) * s; this.lz += (j[at + 5]! - this.lz) * s; } this.lk = damp(this.lk, at >= 0 ? 1 : 0, at >= 0 ? 16 : 7, dt);
    if (this.lk > 0.04) c.light(this.lx, this.ly + 0.4, this.lz, 1, 0.44, 0.12, this.lk * (13 + Math.min(far, 14)) * (0.82 + 0.12 * Math.sin(this.time * 37) + 0.1 * Math.sin(this.time * 61 + 2)), 13, 0.09);

    // ── puddles ──
    let hot = 0; for (const x of this.pools) if (x.on && x.lit) hot += x.to * (0.3 + 0.7 * clamp(x.left * 4)); let live = 0;
    for (const x of this.pools) {
      if (!x.on) continue; live++; x.r = damp(x.r, x.to, 9, dt); x.k = damp(x.k, x.lit ? 1 : 0, x.lit ? 5 : 3, dt); x.flare = Math.max(0, x.flare - dt * 2.4); if (!x.lit) continue;
      const share = (x.to * (0.3 + 0.7 * clamp(x.left * 4))) / Math.max(hot, 2.2), d = x.p.distanceTo(c.cam), lod = clamp(26 / (d + 6), 0.35, 1); x.t += TONGUES[this.q] * share * lod * busy * dt; let g = 0;
      while (x.t >= 1 && g++ < 4) {
        x.t--; const a = rand(TAU), k = Math.sqrt(Math.random()), r = x.r * k * 0.92, h = (1.15 - k * 0.55) * (0.55 + 0.45 * clamp(x.left * 4)) * (0.7 + x.r * 0.35), X = x.p.x + Math.cos(a) * r, Z = x.p.z + Math.sin(a) * r, Y = x.p.y + x.sx * Math.cos(a) * r + x.sz * Math.sin(a) * r;
        if (Math.random() < 0.72) sp.emit(ST.tongue, X, Y + 0.16 * h, Z, -Math.cos(a) * k * 0.35, rand(0.5, 1.1) * h, -Math.sin(a) * k * 0.35, rand(0.35, 0.65), rand(0.22, 0.4) * h * (this.q === 'low' ? 1.3 : 1));
        else sp.emit(ST.flamePuff, X, Y + 0.12, Z, 0, rand(0.5, 1) * h, 0, rand(0.35, 0.6), rand(0.14, 0.24) * h);
      }
      if ((x.e -= dt) <= 0) { x.e = rand(0.25, 0.6) / c.q; const a = rand(TAU); sp.emit(ST.ember, x.p.x + Math.cos(a) * x.r * 0.6, x.p.y + 0.2 + (x.sx * Math.cos(a) + x.sz * Math.sin(a)) * x.r * 0.6, x.p.z + Math.sin(a) * x.r * 0.6, rand(-0.4, 0.4), rand(0.8, 2), rand(-0.4, 0.4), rand(0.7, 1.4), rand(0.009, 0.018)); }
    }
    this.lay(live);

    // ── nozzle ──
    if (this.held && !this.nn) { const z = this.noz; for (let i = 0; i < 4; i++) c.vs.emit(z[6] ? FX.drip : ST.crumb, z[0]! + rand(-0.006, 0.006), z[1]! - 0.012, z[2]!, z[3]! * rand(0.1, 0.5), rand(-0.1, 0.05), z[5]! * rand(0.1, 0.5), rand(0.25, 0.5), rand(0.004, 0.008), z[6] ? 1 : 0.13, z[6] ? 1 : 0.06, z[6] ? 1 : 0.02, i * 0.07); } this.held = this.nn > 0;
  }
  /** A lit joint, the ragged end more often than the thin one. */
  private some(total: number) { let t = Math.random() * total; for (let i = 0; i < this.n; i++) { const o = i * J; if (!this.j[o + 7]) continue; t -= clamp((this.j[o + 6]! - THIN) / 7, 0, 1); if (t <= 0) return o; } return -1; }
  /** How long the last joint asked about is. */ private gap = 1;
  private way(o: number) { const { j } = this, x = j[o + 3]! - j[o]!, y = j[o + 4]! - j[o + 1]!, z = j[o + 5]! - j[o + 2]!, l = (this.gap = Math.hypot(x, y, z) || 1); _w[0] = x / l; _w[1] = y / l; _w[2] = z / l; return _w; }
  private shed(o: number) {
    const { j } = this, t = Math.random(), out = j[o + 6]!, [dx, dy, dz] = this.way(o), v = rand(12, 27), s = (0.16 + 0.046 * out) * (0.8 + 0.2 * j[o + 8]!) * rand(0.75, 1.35), d = dir();
    this.c.sp.emit(FX.rag, j[o]! + (j[o + 3]! - j[o]!) * t + d.x * s * 0.4, j[o + 1]! + (j[o + 4]! - j[o + 1]!) * t + d.y * s * 0.4, j[o + 2]! + (j[o + 5]! - j[o + 2]!) * t + d.z * s * 0.4, dx * v + d.x * 1.2, dy * v + d.y * 1.2, dz * v + d.z * 1.2, rand(0.24, 0.46), s);
  }

  private lay(live: number) {
    this.mesh.visible = live > 0; this.geo.instanceCount = live; this.u.uT.value = this.time; if (!live) return; let i = 0; const { array: a } = this.a, { array: b } = this.b, { array: s } = this.s;
    for (const x of this.pools) { if (!x.on) continue; const o = i++ * 4, end = smooth(clamp(x.left / 0.12)); a[o] = x.p.x; a[o + 1] = x.p.y + 0.016 + (i % 4) * 0.004; a[o + 2] = x.p.z; a[o + 3] = x.r * (0.55 + 0.45 * end); b[o] = x.k; b[o + 1] = end; b[o + 2] = x.seed; b[o + 3] = x.flare; s[o / 2] = x.sx; s[o / 2 + 1] = x.sz; }
    this.a.needsUpdate = this.b.needsUpdate = this.s.needsUpdate = true;
  }
  /** So the shader is compiled before anybody spills anything. */
  warm() { if (this.mesh.visible) return; this.a.array.fill(0, 0, 4); this.a.needsUpdate = true; this.geo.instanceCount = 1; this.mesh.visible = true; }

  /** The cord itself. Between the sprites' build() and flush(). */
  draw() {
    const { j } = this, { sp } = this.c, T = this.time * JET.speed;
    for (let i = 0; i < this.n; i++) {
      const o = i * J, out = j[o + 6]!, load = Math.sqrt(j[o + 8]!), ax = j[o]!, ay = j[o + 1]!, az = j[o + 2]!, bx = j[o + 3]!, by = j[o + 4]!, bz = j[o + 5]!, l = Math.hypot(bx - ax, by - ay, bz - az), k = clamp(out / JET.reach), e = l * 0.09, /** Never back past the nozzle: a strip that runs through the camera is a beam across the sky. */ back = Math.max(0, out - l), ea = Math.min(e, back);
      const dx = (bx - ax) / l, dy = (by - ay) / l, dz = (bz - az) / l;
      // A lump keeps its place in the stream while it flies: thickness is a function of where it left, not of where it is.
      const id = out - T, lump = 0.8 + 0.28 * Math.sin(id * 1.7) + 0.2 * Math.sin(id * 0.63 + 2);
      if (!j[o + 7]) {
        const w = (0.06 + 0.17 * k) * load * lump; for (const [q, v] of BODY) sp.seg(ax - dx * ea, ay - dy * ea, az - dz * ea, bx + dx * e, by + dy * e, bz + dz * e, w * q, 0.11, 0.05, 0.014, v, SPR.plus, 0, -1);
        sp.seg(ax, ay + w * 0.35, az, bx, by + w * 0.35, bz, w * 0.2, 0.95, 0.72, 0.42, 0.75, SPR.plus, 0.1, -1); continue;
      }
      const w = (0.034 + 0.14 * k) * load * lump, hot = 1 - 0.55 * k, rag = smooth(clamp((out - 1.5) / 6));
      sp.seg(ax - dx * ea, ay - dy * ea, az - dz * ea, bx + dx * e, by + dy * e, bz + dz * e, w * 2.7, 1.5, 0.42, 0.045, 0.85 * hot, SPR.plus, 0.2, -1);
      if (rag > 0) { const s = (i & 1 ? -1 : 1) * (0.07 + 1.1 * k) * load * lump, b = Math.min(l * (0.9 + 0.5 * rag), back * 0.8); sp.seg(bx + dx * l * 0.35, by + dy * l * 0.35, bz + dz * l * 0.35, ax - dx * b, ay - dy * b, az - dz * b, s, 1, 1, 1, 0.85 * rag, SPR.flame, 0.1, 0.86 - 0.12 * k); }
      sp.seg(ax - dx * ea, ay - dy * ea, az - dz * ea, bx + dx * e, by + dy * e, bz + dz * e, w, 3, 1.9 - 0.7 * k, 0.62 - 0.45 * k, 0.95 * hot, SPR.plus, 0.55, -1);
    }
    this.n = 0;
  }
  /** Igniter and the first hand's breadth, in the hands' own scene. */
  drawView(vs: Sprites) {
    const z = this.noz; for (let i = 0; i < this.nn; i++) {
      const o = i * 7, x = z[o]!, y = z[o + 1]!, w = z[o + 2]!, dx = z[o + 3]!, dy = z[o + 4]!, dz = z[o + 5]!, f = rand(0.85, 1.15), at = (l: number, wd: number, r: number, g: number, b: number, a: number, spr: number, add: number, heat: number, back = 0.01) => vs.seg(x - dx * back, y - dy * back, w - dz * back, x + dx * l, y + dy * l, w + dz * l, wd, r, g, b, a, spr, add, heat);
      if (!z[o + 6]) { at(0.4, 0.006, 0.15, 0.07, 0.022, 0.95, SPR.plus, 0, -1); at(0.4, 0.0016, 0.9, 0.7, 0.42, 0.7, SPR.plus, 0.1, -1); continue; }
      at(0.34 * f, 0.055 * f, 1, 1, 1, 0.8, SPR.flame, 0.2, 1); at(0.2 * f, 0.03 * f, 1, 1, 1, 0.9, SPR.flame, 0.3, 1.25); at(0.055 * f, 0.016, 0.5, 1.1, 3, 0.7, SPR.flame, 0.7, -1); at(0.42, 0.006, 3, 2, 0.75, 0.95, SPR.plus, 0.5, -1); vs.point(x + dx * 0.02, y + dy * 0.02, w + dz * 0.02, 0.05 * f, 1.5, 0.7, 0.22, 0.55, SPR.glow);
    }
    this.nn = 0;
  }
  clear() { this.n = this.nn = 0; this.held = false; this.puff = this.drop = this.lk = 0; for (const x of this.pools) { x.on = false; x.gen++; } this.mesh.visible = false; }
}
/** Unlit it has to be seen by its shape alone: a soft edge and a core that nothing shows through. */
const BODY = [[1, 0.9], [0.55, 1]] as const;
const _w: [number, number, number] = [0, 0, 0];
/** The way up from a puddle. */
const facing = ({ sx, sz }: Pool): [number, number, number] => { const l = Math.hypot(sx, 1, sz); return [-sx / l || 0, 1 / l, -sz / l || 0]; };

const VERT = /* glsl */ `attribute vec4 ia,ib; attribute vec2 ic; varying vec2 vP; varying vec4 vB; varying vec3 vW;
void main(){ vP=position.xz*1.12; vB=ib; vec2 d=vP*ia.w; vW=ia.xyz+vec3(d.x,dot(d,ic),d.y); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
/** Burning: crust and cracks, and a bright lip where it starts to hurt. Only wet: nearly black, shiny, no lip. */
const FRAG = /* glsl */ `uniform float uT; uniform vec3 uAmb; varying vec2 vP; varying vec4 vB; varying vec3 vW;
float h2(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*37.7); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
vec3 ramp(float h){ vec3 c=mix(vec3(.05,.007,.003),vec3(.62,.05,.008),smoothstep(.12,.42,h)); c=mix(c,vec3(1.25,.24,.018),smoothstep(.42,.72,h)); return mix(c,vec3(1.9,.74,.09),smoothstep(.78,1.2,h)); }
void main(){
  float a=atan(vP.y,vP.x)+vB.z, k=length(vP)/(1.+.045*sin(a*6.)+.03*sin(a*13.+1.)); float A=1.-smoothstep(.97,1.05,k); if(A<.01) discard;
  vec2 q=vW.xz*3.1+vB.z*7.; float n=vn(q+vec2(uT*.5,-uT*.35))*.6+vn(q*2.3-vec2(uT*.9,uT*.6))*.4;
  vec3 V=normalize(cameraPosition-vW); vec3 N=normalize(vec3((vn(q*.8+uT*.12)-.5)*.16,1.,(vn(q*.8+9.-uT*.1)-.5)*.16)); vec3 R=reflect(-V,N);
  float fr=pow(1.-max(V.y,0.),4.), gl=smoothstep(.93,1.,dot(R,normalize(vec3(.35,.8,.3))));
  vec3 wet=uAmb*(mix(vec3(.012,.007,.004),vec3(.10,.045,.012),smoothstep(.8,1.,k))+vec3(.16,.14,.12)*fr+vec3(.75,.68,.58)*gl);
  float edge=smoothstep(.74,.9,k)*(1.-smoothstep(.97,1.04,k)), h=(.1+.8*n+.55*edge*(.6+.6*n)+vB.w*.55)*mix(.45,1.,vB.y); vec3 lit=ramp(h);
  // The fire runs in from one side.
  float front=smoothstep(-.18,.18,vB.x*2.5-1.25-dot(vP,vec2(cos(vB.z),sin(vB.z)))+(n-.5)*.5); vec3 c=mix(wet,lit,front); float al=A*mix(.94*(.35+.65*vB.y),(.8+.2*edge)*vB.y,front), add=front*.12;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*al,al*(1.-add)); }`;
