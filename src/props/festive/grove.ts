/**
 * How the trees are drawn: per level one instanced mesh for every kind of bough, one for all glass balls, one for all fairy lights, one for the stars.
 * Ten trees with six hundred balls are half a dozen draw calls, and a ball that is shot is one matrix set to nothing.
 */
import * as THREE from 'three';
import type { LevelBuilder, Prop, WorldApi } from '../../core/types';
import { Sculpt } from '../../core/sculpt';

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

// ───────────────────────── surfaces ─────────────────────────
/**
 * Needles that burn from the bottom up without anybody touching a vertex. Per vertex: `anchor`, where on the twig this needle grows, and `fir`, x its height 0..1, y what it is:
 * 0 to 1 a needle and how near the tip, -1 wood (chars, stays), -2 pot and bow (nothing happens to them). Per tree, in the instance colour: r how far the fire has got, g snow on the tips.
 */
const HEAD = '\nattribute vec3 anchor; attribute vec2 fir; varying vec3 vFir;\n', AT = '#ifdef USE_INSTANCING_COLOR\nfloat firD = instanceColor.r * 1.3 - 0.06 - fir.x;\n#else\nfloat firD = -1.0;\n#endif\nif (fir.y >= 0.0) transformed = mix(transformed, anchor, smoothstep(0.03, 0.17, firD) * 0.985);';
export const FIR = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide }); FIR.name = 'fir'; FIR.userData.shared = true;
FIR.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${HEAD}`).replace('#include <color_vertex>', 'vColor = vec4(color, 1.0);').replace('#include <begin_vertex>', `#include <begin_vertex>\n${AT}
    vFir = vec3(fir.y < -1.5 ? 0.0 : smoothstep(0.0, 0.09, firD), fir.y < -1.5 ? 0.0 : smoothstep(-0.035, 0.03, firD) * (1.0 - smoothstep(0.05, 0.2, firD)), 0.0);
    #ifdef USE_INSTANCING_COLOR\n    vFir.z = instanceColor.g * smoothstep(0.45, 0.85, fir.y);\n    #endif`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFir;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(0.86, 0.91, 1.0), vFir.z), vec3(0.012, 0.010, 0.009), vFir.x);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(2.3, 0.42, 0.03) * vFir.y;');
};
FIR.customProgramCacheKey = () => 'fir';
/** The shadow loses its needles too. */
const FIR_DEPTH = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); FIR_DEPTH.userData.shared = true;
FIR_DEPTH.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${HEAD}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${AT}`); };
FIR_DEPTH.customProgramCacheKey = () => 'fir-depth';

const dome = () => { const g = new THREE.CircleGeometry(1, 10), p = g.attributes.position!, n = g.attributes.normal!; p.setZ(0, 1); for (let i = 1; i < p.count; i++) n.setXYZ(i, p.getX(i), p.getY(i), 0); return g; };
/** Blown glass, silvered inside. Takes its colour from the instance. Only the half that faces him is there, and it turns with him: ten triangles: a cone, with a ball's light on it. */
const BALL = new THREE.MeshStandardMaterial({ roughness: 0.16, metalness: 0.42 }); BALL.name = 'bauble'; BALL.userData.shared = true;
BALL.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 bz = normalize(cameraPosition - instanceMatrix[3].xyz), bx = normalize(vec3(bz.z + 1e-4, 0.0, -bz.x)); mat3 bb = mat3(bx, cross(bz, bx), bz); vec3 objectNormal = bb * normal;').replace('#include <begin_vertex>', 'vec3 transformed = bb * position;'); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.16;'); }; BALL.customProgramCacheKey = () => 'bauble';
const GOLD = new THREE.MeshStandardMaterial({ color: 0xffc534, roughness: 0.22, metalness: 0.85, emissive: 0x7a4a00, emissiveIntensity: 0.6 }); GOLD.name = 'xmas_star'; GOLD.userData.shared = true;

/** Two triangles a lamp: a hot spot with a coloured halo, never smaller than a pixel or two, each with its own idea of when to blink. */
const time = { value: 0 };
const LAMP = new THREE.ShaderMaterial({
  name: 'fairy', uniforms: { uT: time }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `uniform float uT; varying vec2 vP; varying vec3 vC;
    void main() { float s = length(instanceMatrix[0].xyz); vec4 c = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0); float ph = fract(float(gl_InstanceID) * 0.618034); float on = 0.42 + 0.58 * smoothstep(-0.25, 0.25, sin(uT * (1.5 + ph) + ph * 40.0));
      float far = -c.z; c.z += min(s * 0.5, far * 0.3); c.xy += position.xy * max(s, step(1e-5, s) * far * 0.0062); vP = position.xy; vC = instanceColor.rgb * on; gl_Position = projectionMatrix * c; }`,
  fragmentShader: `varying vec2 vP; varying vec3 vC;
    void main() { float r = length(vP); if (r > 1.0) discard; float core = smoothstep(0.32, 0.16, r), halo = (1.0 - r); halo *= halo; gl_FragColor = vec4(vC * halo * 0.75 + mix(vC, vec3(1.0), 0.55) * core * 1.6, core * 0.9);
      #include <colorspace_fragment>
    }`,
}); LAMP.userData.shared = true;

const shared = <T extends THREE.BufferGeometry>(g: T) => { g.userData.shared = true; return g; };
let ballGeo: THREE.BufferGeometry | null = null, lampGeo: THREE.BufferGeometry | null = null, starGeo: THREE.BufferGeometry | null = null;
/** Five points, both sides, fat in the middle. Radius 1, centred. */
export function starShape() {
  if (starGeo) return starGeo; const v: number[] = []; for (const z of [0.3, -0.3]) for (let i = 0; i < 10; i++) { const p = (k: number) => { const a = Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 0.42 : 1; return [Math.cos(a) * r, Math.sin(a) * r, 0]; }, a = p(i), b = p((i + 1) % 10); v.push(0, 0, z, ...(z > 0 ? [...a, ...b] : [...b, ...a])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return (starGeo = shared(g));
}
export const starPiece = () => { const g = new THREE.Group(), n = starShape().attributes.position!.count, k = starShape().clone(); k.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); g.add(...new Sculpt().geo(['gold', '#ffc534'], k).build().children); return g; };

// ───────────────────────── instances ─────────────────────────
/** A growing instanced mesh. Slots come in runs, one run per tree. */
export class Herd {
  im: THREE.InstancedMesh; private used = 0; private spare = new Map<number, number[]>(); dirty = false; tinted = false;
  constructor(private w: WorldApi, private geo: THREE.BufferGeometry, private mat: THREE.Material, cap: number, private depth?: THREE.Material) { this.im = this.make(cap); }
  private make(cap: number) {
    const im = new THREE.InstancedMesh(this.geo, this.mat, cap); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); im.frustumCulled = false; im.count = 0; if (this.depth) { im.castShadow = im.receiveShadow = true; im.customDepthMaterial = this.depth; } im.renderOrder = this.mat.transparent ? 2 : 0; this.w.scene.add(im); return im;
  }
  take(n: number): number {
    const old = this.spare.get(n)?.pop(); if (old !== undefined) return old; const at = this.used, need = (this.used += n), was = this.im;
    if (need > was.instanceMatrix.count) { const im = this.make(Math.max(need, was.instanceMatrix.count * 2)); im.instanceMatrix.array.set(was.instanceMatrix.array); im.instanceColor!.array.set(was.instanceColor!.array); was.removeFromParent(); was.dispose(); this.im = im; }
    this.im.count = this.used; for (let i = at; i < need; i++) this.im.setMatrixAt(i, ZERO); this.dirty = true; return at;
  }
  give(at: number, n: number) { for (let i = 0; i < n; i++) this.hide(at + i); let l = this.spare.get(n); if (!l) this.spare.set(n, (l = [])); l.push(at); }
  set(i: number, m: THREE.Matrix4) { this.im.setMatrixAt(i, m); this.dirty = true; }
  /** A ball or a lamp: which way up is nobody's business. */
  spot(i: number, p: THREE.Vector3, r: number) { const a = this.im.instanceMatrix.array as Float32Array, o = i * 16; a.fill(0, o, o + 16); a[o] = a[o + 5] = a[o + 10] = r; a[o + 12] = p.x; a[o + 13] = p.y; a[o + 14] = p.z; a[o + 15] = 1; this.dirty = true; }
  hide(i: number) { this.im.setMatrixAt(i, ZERO); this.dirty = true; }
  tint(i: number, r: number, g: number, b: number) { const a = this.im.instanceColor!.array as Float32Array; a[i * 3] = r; a[i * 3 + 1] = g; a[i * 3 + 2] = b; this.tinted = true; }
  flush() { if (this.dirty) { this.dirty = false; this.im.instanceMatrix.needsUpdate = true; } if (this.tinted) { this.tinted = false; this.im.instanceColor!.needsUpdate = true; } }
  dispose() { this.im.dispose(); }
}

/** Something the grove draws: standing (its prop says where) or on its way down (the debris does). */
export interface Item { p: Prop; /** The falling piece, once it has fallen. */ o: THREE.Object3D | null; /** Frames while it is loose, and every time it may have moved. */ frame(dt: number): void; clear(): void }
export class Grove {
  private herds = new Map<string, Herd>(); readonly items = new Set<Item>();
  /** What the glass came to. Paid out now and then without a word, or a shotgun would fill the screen with dollar signs. */ private purse = 0; private paidAt = 0; private last = new THREE.Vector3();
  constructor(private w: WorldApi) {
    w.own({ stop: () => { for (const h of this.herds.values()) h.dispose(); this.items.clear(); } });
    (w as LevelBuilder).tick((dt, t) => { time.value = t; if (this.purse >= 1 && t - this.paidAt > 0.4) { const v = Math.floor(this.purse); this.paidAt = t; w.bonus(this.last, 'glass', v, true); this.purse -= v; } for (const i of this.items) if (i.o ? !i.o.parent : !i.p.alive) { this.items.delete(i); i.clear(); } else if (i.o) i.frame(dt); for (const h of this.herds.values()) h.flush(); });
  }
  herd(key: string, geo: () => THREE.BufferGeometry, mat: THREE.Material, cap: number, depth?: THREE.Material) { let h = this.herds.get(key); if (!h) this.herds.set(key, (h = new Herd(this.w, geo(), mat, cap, depth))); return h; }
  fir(key: string, geo: () => THREE.BufferGeometry) { return this.herd(key, geo, FIR, 8, FIR_DEPTH); }
  get balls() { return this.herd('ball', () => (ballGeo ??= shared(dome())), BALL, 256); }
  get lamps() { return this.herd('lamp', () => (lampGeo ??= shared(new THREE.PlaneGeometry(2, 2))), LAMP, 256); }
  get stars() { return this.herd('star', starShape, GOLD, 8); }
  owe(at: THREE.Vector3, v: number) { this.purse += v; this.last.copy(at); }
  /** From here on the debris carries it. */ loosen(i: Item, o: THREE.Object3D) { i.o = o; this.items.add(i); }
}
const groves = new WeakMap<WorldApi, Grove>();
export const groveOf = (w: WorldApi) => { let g = groves.get(w); if (!g) groves.set(w, (g = new Grove(w))); return g; };

/** Which of `n` small things he is pointing at, or nearly: what `at` puts in `out` and says yes to. No garbage, it is asked every frame. */
export function nearest(n: number, at: (i: number, o: THREE.Vector3) => boolean, from: THREE.Vector3, f: THREE.Vector3, out: THREE.Vector3) { let best = 0; for (let i = 0; i < n; i++) if (at(i, _n)) { const x = _n.x - from.x, y = _n.y - from.y, z = _n.z - from.z, c = (x * f.x + y * f.y + z * f.z) / (Math.hypot(x, y, z) || 1); if (c > best) { best = c; out.copy(_n); } } return best > 0; }
const _n = new THREE.Vector3();
/** What a prop looks like to World when the grove does the drawing: the right size, and not there. */
export function ghost(w: number, h: number, d: number, z = 0): THREE.Object3D { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, z), GOLD); m.visible = false; m.geometry.userData.shared = true; const g = new THREE.Group(); g.add(m); return g; }
/** Prop space to world, with a lean on top. */
export function matrixOf(p: Prop, out: THREE.Matrix4, lean?: THREE.Quaternion) { out.compose(p.pos, lean ? _q.copy(lean).multiply(p.quat) : p.quat, _s.setScalar(p.scale)); return out; }
const _q = new THREE.Quaternion(), _s = new THREE.Vector3();
