import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mats, signMaterial, signTexture, type MatId, type SignStyle } from './mats';

export type Color = number | string;
/** A surface: shared material class + colour. */
export type Surf = readonly [MatId, Color];
/** Transform: position [x,y,z], rotation euler radians [x,y,z], scale. */
export interface Xf { p?: readonly [number, number, number]; r?: readonly [number, number, number]; s?: number | readonly [number, number, number] }
type Axis = 'x' | 'y' | 'z';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

function apply(geo: THREE.BufferGeometry, t?: Xf) {
  if (!t) return;
  _p.set(...(t.p ?? [0, 0, 0]) as [number, number, number]);
  _e.set(...(t.r ?? [0, 0, 0]) as [number, number, number]); _q.setFromEuler(_e);
  if (typeof t.s === 'number') _s.setScalar(t.s); else _s.set(...(t.s ?? [1, 1, 1]) as [number, number, number]);
  geo.applyMatrix4(_m.compose(_p, _q, _s));
}

/**
 * Procedural modelling helper. Chain primitives, then build() merges them into ONE mesh per material class.
 * Units are metres. Colours are baked as vertex colours.
 *
 *   new Sculpt().box(['paint','#c22'], .6,.9,.6, {p:[0,.45,0]}).cyl(['steel','#999'], .02,.02,.4, {p:[0,1,0]}).build()
 *
 * Separate moving parts (slides, turrets, wheels) must be their own Sculpt/Group so they can be animated.
 */
export class Sculpt {
  private parts = new Map<MatId, THREE.BufferGeometry[]>();
  private extras: THREE.Object3D[] = [];
  private tag = '';
  constructor(public name = '') {}
  /** Whatever follows is one piece when the thing it belongs to breaks (Frame.breaks in levels/kit.ts). '' = let it decide. */
  bit(name: string) { this.tag = name; return this; }
  /** Shape by shape instead of merged, in the order build() has them, for things that come apart. */
  loose() { const l = [...this.parts].flatMap(([id, g]) => g.map((geo) => ({ id, geo }))), extras = this.extras; this.parts.clear(); this.extras = []; return { shapes: l, extras }; }

  /** Add any geometry. The geometry is consumed. */
  geo(surf: Surf, g: THREE.BufferGeometry, t?: Xf): this {
    let geo = g.index ? g.toNonIndexed() : g;
    apply(geo, t);
    if (t?.s && typeof t.s !== 'number' && t.s[0] * t.s[1] * t.s[2] < 0) {
      // mirrored: flip winding
      for (const key of Object.keys(geo.attributes)) {
        const a = geo.attributes[key] as THREE.BufferAttribute, n = a.itemSize;
        for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) {
          const x = a.array[(i + 1) * n + k]!; (a.array as Float32Array)[(i + 1) * n + k] = a.array[(i + 2) * n + k]!; (a.array as Float32Array)[(i + 2) * n + k] = x;
        }
      }
    }
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const n = geo.attributes.position!.count, col = new Float32Array(n * 3);
    _c.set(surf[1] as THREE.ColorRepresentation);
    for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (this.tag) geo.userData.bit = this.tag;
    let list = this.parts.get(surf[0]); if (!list) this.parts.set(surf[0], (list = []));
    list.push(geo);
    return this;
  }
  box(s: Surf, w: number, h: number, d: number, t?: Xf) { return this.geo(s, new THREE.BoxGeometry(w, h, d), t); }
  /** Rounded box. Use for hero surfaces; costs more triangles than box. */
  rbox(s: Surf, w: number, h: number, d: number, r = 0.01, t?: Xf, seg = 2) {
    return this.geo(s, new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) * 0.999), t);
  }
  /** Cylinder/cone frustum; axis chooses its length direction (default 'y'). r1 = +axis end radius, r2 = -axis end. */
  cyl(s: Surf, r1: number, r2: number, len: number, t?: Xf, axis: Axis = 'y', seg = 16, open = false) {
    const g = new THREE.CylinderGeometry(r1, r2, len, seg, 1, open);
    if (axis === 'z') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateZ(-Math.PI / 2);
    return this.geo(s, g, t);
  }
  /** Hollow pipe with visible bore. */
  tube(s: Surf, rOut: number, rIn: number, len: number, t?: Xf, axis: Axis = 'z', seg = 18) {
    const h = len / 2, pts = [[rIn, -h], [rOut, -h], [rOut, h], [rIn, h], [rIn, -h]].map((p) => new THREE.Vector2(p[0], p[1]));
    let g: THREE.BufferGeometry = new THREE.LatheGeometry(pts, seg).toNonIndexed();
    g.deleteAttribute('normal'); g.computeVertexNormals();
    if (axis === 'z') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateZ(-Math.PI / 2);
    return this.geo(s, g, t);
  }
  sphere(s: Surf, r: number, t?: Xf, seg = 16) { return this.geo(s, new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))), t); }
  ico(s: Surf, r: number, detail = 0, t?: Xf) { return this.geo(s, new THREE.IcosahedronGeometry(r, detail), t); }
  cone(s: Surf, r: number, h: number, t?: Xf, axis: Axis = 'y', seg = 16) { return this.cyl(s, 0, r, h, t, axis, seg); }
  torus(s: Surf, r: number, tube: number, t?: Xf, arc = Math.PI * 2, seg = 20) { return this.geo(s, new THREE.TorusGeometry(r, tube, 8, seg, arc), t); }
  capsule(s: Surf, r: number, len: number, t?: Xf, axis: Axis = 'y') {
    const g = new THREE.CapsuleGeometry(r, len, 5, 12);
    if (axis === 'z') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateZ(-Math.PI / 2);
    return this.geo(s, g, t);
  }
  /** Revolve [radius, y] profile around Y: bottles, vases, plates, teapots. */
  lathe(s: Surf, profile: readonly (readonly [number, number])[], t?: Xf, seg = 20) {
    return this.geo(s, new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(Math.max(0, p[0]), p[1])), seg), t);
  }
  /**
   * Extrude a 2D polygon of [z, y] points (side silhouette, -z = forward/muzzle) by `width` centred on X.
   * This is the fastest way to a convincing gun receiver, stock, grip or car body.
   */
  profile(s: Surf, pts: readonly (readonly [number, number])[], width: number, t?: Xf, bevel = 0) {
    const shape = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(shape, bevel
      ? { depth: Math.max(0.0001, width - bevel * 2), bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2 }
      : { depth: width, bevelEnabled: false });
    g.translate(0, 0, -(bevel ? width - bevel * 2 : width) / 2);
    g.rotateY(-Math.PI / 2); // shape x -> world z, extrude depth -> world -x (centred)
    return this.geo(s, g, t);
  }
  /** Tube swept along points: cables, handles, hoses, belts. */
  pipe(s: Surf, pts: readonly (readonly [number, number, number])[], r: number, seg = 16, radial = 6, closed = false) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed);
    return this.geo(s, new THREE.TubeGeometry(curve, seg, r, radial, closed));
  }
  /** Flat text/label facing +Z. Adds its own draw call, so use sparingly on instanced/crowded props. */
  sign(text: string, w: number, h: number, style: SignStyle = {}, t?: Xf, glow = false) {
    const aspect = w / h, px = aspect >= 1 ? 512 : Math.round(512 * aspect);
    const tex = signTexture(text, { w: Math.max(32, px), h: Math.max(32, Math.round(px / aspect)), ...style });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMaterial(tex, glow));
    if (t?.p) m.position.set(...t.p as [number, number, number]);
    if (t?.r) m.rotation.set(...t.r as [number, number, number]);
    if (t?.s) typeof t.s === 'number' ? m.scale.setScalar(t.s) : m.scale.set(...t.s as [number, number, number]);
    if (style.dull) m.userData.dull = style.dull; if (style.paint) m.userData.paint = true; if (style.bg === 'transparent') m.userData.bare = true; this.extras.push(m);
    return this;
  }
  /** Attach an already-built child object (kept separate, animatable). */
  add(o: THREE.Object3D, t?: Xf) {
    if (t?.p) o.position.set(...t.p as [number, number, number]);
    if (t?.r) o.rotation.set(...t.r as [number, number, number]);
    this.extras.push(o);
    return this;
  }
  /** Flat signs in it, so far. */ get signs() { return this.extras.filter((o) => ((o as THREE.Mesh).material as THREE.Material | undefined)?.userData.sign) as THREE.Mesh<THREE.PlaneGeometry>[]; }
  build(): THREE.Group {
    const g = new THREE.Group(); g.name = this.name;
    for (const [id, list] of this.parts) {
      const geo = list.length === 1 ? list[0]! : mergeGeometries(list)!;
      const m = new THREE.Mesh(geo, mats[id]);
      m.castShadow = id !== 'glass' && id !== 'glow'; m.receiveShadow = id !== 'glow';
      if (id === 'glass') m.renderOrder = 2;
      g.add(m);
    }
    for (const e of this.extras) g.add(e);
    this.parts.clear(); this.extras = [];
    return g;
  }
}
export const sculpt = (name?: string) => new Sculpt(name);
