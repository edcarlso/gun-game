import * as THREE from 'three';
import { clamp, TAU } from '../core/math';
import { ATLAS_UV } from './atlas';
import { GLOWS } from './glow';

export type RGB = readonly [number, number, number];
/** Shared look and behaviour of a kind of sprite. Sizes are half extents in metres, multiplied per particle. */
export interface Style {
  spr: number; n: number;            // sprite index, random variants
  s0: number; s1: number; grow: number; // size over life; grow<1 = fast start
  c0: RGB; c1: RGB;                  // colour over life, multiplied by tint. >1 burns to white
  a: number; fin: number; fout: number; // alpha, fade-in end, fade-out start (fractions of life)
  add: number;                       // 0 = alpha blended, 1 = additive
  heat: number; cool: number;        // fire ramp: starting heat (-1 = extra soft smoke, no fire; on anything but a puff: keeps its colour instead of burning white in the middle), life fraction at which it is all smoke
  dis: number;                       // how ragged it gets by the end
  g: number; drag: number; turb: number;
  spin: number; rot: number;         // max spin rad/s, random initial rotation amount 0..1
  stretch: number;                   // >0: velocity aligned, seconds of travel
  flat: boolean;                     // lies on the ground
  floor: 0 | 1 | 2;                  // nothing | bounce | die (with `die`)
  twinkle: number;
  trail: Style | null; every: number; trailSize: number; trailLife: number;
  die: Style | null; dieN: number;
}
const DEF: Style = {
  spr: 8, n: 1, s0: 1, s1: 1, grow: 1, c0: [1, 1, 1], c1: [1, 1, 1], a: 1, fin: 0, fout: 0.5, add: 0, heat: 0, cool: 1, dis: 0, g: 0, drag: 0, turb: 0,
  spin: 0, rot: 1, stretch: 0, flat: false, floor: 0, twinkle: 0, trail: null, every: 0.03, trailSize: 1, trailLife: 0.4, die: null, dieN: 1,
};
export const style = (o: Partial<Style>): Style => ({ ...DEF, ...(o.c0 && !o.c1 ? { c1: o.c0 } : null), ...o });

const S = 18, X = 0, VX = 3, AGE = 6, LIFE = 7, SIZE = 8, ROT = 9, SPIN = 10, ID = 11, R = 12, SEED = 15, TT = 16, FRESH = 17;
const BUCKETS = 1024;
/** Lines and points drawn for one frame only: tracers, lasers, and the flamethrower's whole rope. */ export const EXTRA = 288;
export const FLAT = 999, MAX_LIGHTS = 4;

const VERT = /* glsl */ `
attribute vec4 i0,i1,i2,i3;
uniform vec4 uL[${MAX_LIGHTS}]; uniform vec3 uLC[${MAX_LIGHTS}]; uniform float uWorld,uPx;
varying vec2 vUv,vN; varying vec4 vC,vM; varying vec3 vLit; varying vec2 vG;
${ATLAS_UV}
void main(){
  vec2 q=position.xy; float size=i0.w, c=cos(i2.y), s=sin(i2.y); vec3 p=i0.xyz, right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  float dist=distance(p,cameraPosition), fade=1.; float puff=step(i2.x,2.5);
  if(i3.x>900.){ vec2 r=vec2(c*q.x-s*q.y,s*q.x+c*q.y)*size; p+=vec3(r.x,0.,r.y); }
  else if(dot(i3.xyz,i3.xyz)>1e-8){
    p+=i3.xyz*q.y; vec3 e=cameraPosition-p; vec3 side=cross(i3.xyz,e); float L=length(side); side=L>1e-6?side/L:right;
    float D=length(e); p+=side*q.x*max(uWorld>.5?min(size,D*.035):size,D*uPx);
  } else {
    vec2 r=vec2(c*q.x-s*q.y,s*q.x+c*q.y)*size; p+=right*r.x+up*r.y;
    // Puffs the camera is inside of cost the most fill and only blind the player.
    if(puff>.5&&uWorld>.5) fade=smoothstep(.55,1.7,dist/size);
  }
  if(i2.w<0.) q.y*=1.+i2.w;
  vUv=atlasUv(i2.x,q*.5+.5); vN=vec2(c,s); vC=i1; vC.a*=fade; vM=vec4(i2.x,i2.z,i2.w,i3.w);
  vG=vec2(p.y, uWorld>.5&&puff>.5 ? min(size*.55,.6) : 0.);
  vec3 lit=vec3(0.); if(i2.x<3.5&&uWorld>.5) for(int i=0;i<${MAX_LIGHTS};i++){ vec3 d=uL[i].xyz-i0.xyz; float k=clamp(1.-dot(d,d)/(uL[i].w*uL[i].w+.01),0.,1.); lit+=uLC[i]*k*k; } vLit=lit;
  gl_Position=fade<.01||i1.a<.003?vec4(0.,0.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const FRAG = /* glsl */ `
uniform sampler2D map; uniform vec3 uAmb;
varying vec2 vUv,vN; varying vec4 vC,vM; varying vec3 vLit; varying vec2 vG;
vec3 ramp(float h){
  vec3 c=mix(vec3(.10,.012,.004),vec3(1.15,.10,.012),smoothstep(.1,.36,h));
  c=mix(c,vec3(2.1,.42,.03),smoothstep(.32,.62,h)); c=mix(c,vec3(2.5,1.02,.11),smoothstep(.62,.95,h)); return mix(c,vec3(3.,2.1,.75),smoothstep(1.02,1.4,h)); }
void main(){
  vec4 t=texture2D(map,vUv); float a,add=vM.y; vec3 c;
  if(vM.x<2.5){
    bool soft=vM.w<0.; a=smoothstep(vM.z,vM.z+(soft?1.:.5),t.r*(.62+.62*t.a));
    vec2 n=t.gb*2.-1.; n=vec2(vN.x*n.x-vN.y*n.y,vN.y*n.x+vN.x*n.y);
    float l=clamp(.5+(soft?.4:.62)*(n.y*.88+n.x*.35),0.,1.);
    c=vC.rgb*(uAmb*mix(soft?.5:.34,1.12,l)+vLit*(.35+.5*l));
    if(vM.w>0.){ float h=vM.w*(.34+.72*t.a+.3*t.r); float k=smoothstep(.1,.34,h); c=mix(c,ramp(h),k); add*=k; } else c+=vC.rgb*add*(.4+.6*l);
  } else {
    a=t.r;
    if(vM.w>0.) c=ramp(vM.w*(.35+.95*t.g));
    else { float m=max(vC.r,max(vC.g,vC.b)); c=mix(vC.rgb,vec3(m)*1.15,t.g*(vM.w<0.?.12:.85)); c*=mix(min(uAmb*1.1,vec3(1.3)),vec3(1.),add); }
  }
  a*=vC.a; if(vG.y>0.) a*=smoothstep(-.02,vG.y,vG.x);
  if(a<.004) discard;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-add));
}`;

/**
 * All billboards, streaks, lines and ground rings in one draw call. Premultiplied blending lets additive fire and
 * alpha smoke share the batch, so they depth-sort against each other.
 */
export class Sprites {
  /** Low quality throws fewer puffs, so each one is drawn larger. */
  puffScale = 1;
  mesh: THREE.Mesh; count = 0; limit: number;
  readonly uniforms;
  private d: Float32Array; private st: Style[]; private out: Float32Array; private buf: THREE.InstancedInterleavedBuffer; private range = { start: 0, count: 0 };
  private bucket = new Int32Array(BUCKETS + 1); private key: Int16Array; private cursor = 0; private written = 0;
  private geo = new THREE.InstancedBufferGeometry();
  constructor(map: THREE.Texture, private cap: number, private world: boolean) {
    this.limit = cap; this.d = new Float32Array(cap * S); this.st = new Array(cap); this.key = new Int16Array(cap); this.out = new Float32Array((cap + EXTRA + GLOWS) * 16);
    this.buf = new THREE.InstancedInterleavedBuffer(this.out, 16); this.buf.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < 4; i++) this.geo.setAttribute('i' + i, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4));
    this.uniforms = {
      map: { value: map }, uAmb: { value: new THREE.Color(1, 1, 1) }, uWorld: { value: world ? 1 : 0 }, uPx: { value: 0.0012 },
      uL: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4()) }, uLC: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector3()) },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    });
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; this.mesh.visible = false;
  }
  get load() { return this.count / this.limit; }
  emit(st: Style, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size = 1, r = 1, g = 1, b = 1, delay = 0) {
    let i = this.count; if (i < this.limit) this.count++; else { i = this.cursor % this.limit; this.cursor = i + 7; }
    const d = this.d, o = i * S; this.st[i] = st;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + VX] = vx; d[o + 4] = vy; d[o + 5] = vz; d[o + AGE] = -delay; d[o + LIFE] = life; d[o + SIZE] = st.spr < 3 ? size * this.puffScale : size;
    d[o + ROT] = (Math.random() - 0.5) * TAU * st.rot; d[o + SPIN] = (Math.random() - 0.5) * 2 * st.spin; d[o + ID] = st.spr + (st.n > 1 ? Math.floor(Math.random() * st.n) : 0);
    d[o + R] = r; d[o + 13] = g; d[o + 14] = b; d[o + SEED] = Math.random(); d[o + TT] = Math.random() * st.every; d[o + FRESH] = 1;
  }
  private kill(i: number) { const l = --this.count; if (i !== l) { this.d.copyWithin(i * S, l * S, l * S + S); this.st[i] = this.st[l]!; } }
  update(dt: number) {
    const d = this.d;
    for (let i = this.count - 1; i >= 0; i--) {
      if (i >= this.count) continue;
      const o = i * S, st = this.st[i]!;
      if (d[o + FRESH]) { d[o + FRESH] = 0; continue; } // always drawn for at least one frame
      const was = d[o + AGE]!, age = (d[o + AGE] = was + dt); if (age < 0) continue;
      let x = d[o]!, y = d[o + 1]!, z = d[o + 2]!, vx = d[o + VX]!, vy = d[o + 4]!, vz = d[o + 5]!, dead = age >= d[o + LIFE]!;
      if (!dead) {
        if (was < 0) continue;
        if (st.drag) { const k = Math.exp(-st.drag * dt); vx *= k; vy *= k; vz *= k; }
        vy += st.g * dt;
        if (st.turb) { const s = d[o + SEED]! * 40, k = st.turb * dt; vx += Math.sin(age * 5.1 + s) * k; vz += Math.cos(age * 4.3 + s * 1.7) * k; }
        x += vx * dt; y += vy * dt; z += vz * dt;
        if (st.floor && y < 0.02 && vy < 0) { if (st.floor === 2) dead = true; else { y = 0.02; vy *= -0.38; vx *= 0.6; vz *= 0.6; } }
        d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + VX] = vx; d[o + 4] = vy; d[o + 5] = vz; d[o + ROT] = d[o + ROT]! + d[o + SPIN]! * dt;
        if (st.trail) {
          let tt = d[o + TT]! - dt, k = 0; const f = 1 - age / d[o + LIFE]!;
          while (tt < 0 && k++ < 3) { tt += st.every; if (this.load < 0.92) { const q = Math.random() * dt; this.emit(st.trail, x - vx * q, y - vy * q, z - vz * q, vx * 0.12, vy * 0.12, vz * 0.12, st.trailLife * (0.7 + Math.random() * 0.6), d[o + SIZE]! * st.trailSize / (st.spr < 3 ? this.puffScale : 1) * (0.5 + f * 0.5), d[o + R], d[o + 13], d[o + 14]); } }
          d[o + TT] = Math.max(tt, 0);
        }
      }
      if (dead) {
        const sz = d[o + SIZE]!, r = d[o + R]!, g = d[o + 13]!, b = d[o + 14]!; this.kill(i);
        if (st.die && this.load < 0.92) for (let k = 0; k < st.dieN; k++) this.emit(st.die, x, Math.max(y, 0.01), z, (Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2, 0.15 + Math.random() * 0.35, sz, r, g, b, st.dieN > 1 ? Math.random() * 0.3 : 0);
      }
    }
  }
  /** Sort back to front (counting sort) and write instances. */
  build(cam: THREE.Vector3, fwd: THREE.Vector3) {
    const d = this.d, B = this.bucket, n = this.count, key = this.key; B.fill(0);
    for (let i = 0; i < n; i++) {
      const o = i * S; if (d[o + AGE]! < 0) { key[i] = -1; continue; }
      const z = (d[o]! - cam.x) * fwd.x + (d[o + 1]! - cam.y) * fwd.y + (d[o + 2]! - cam.z) * fwd.z;
      const k = (key[i] = BUCKETS - 1 - clamp(Math.floor(z * 9), 0, BUCKETS - 1)); B[k + 1]!++;
    }
    for (let k = 1; k <= BUCKETS; k++) B[k]! += B[k - 1]!;
    for (let i = 0; i < n; i++) {
      if (key[i]! < 0) continue;
      const o = i * S, st = this.st[i]!, t = d[o + AGE]! / d[o + LIFE]!, w = B[key[i]!]!++ * 16, e = st.grow === 1 ? t : Math.pow(t, st.grow);
      const size = d[o + SIZE]! * (st.s0 + (st.s1 - st.s0) * e); let a = st.a;
      if (t < st.fin) a *= t / st.fin; if (t > st.fout) { const f = (1 - t) / (1 - st.fout); a *= f * (2 - f); }
      if (st.twinkle) a *= 1 - st.twinkle * (0.5 + 0.5 * Math.sin(d[o + AGE]! * 47 + d[o + SEED]! * 60));
      const u = this.out; let ax = 0, ay = 0, az = 0;
      if (st.flat) ax = FLAT; else if (st.stretch) {
        ax = d[o + VX]! * st.stretch; ay = d[o + 4]! * st.stretch; az = d[o + 5]! * st.stretch; const l = Math.hypot(ax, ay, az) || 1e-4, m = Math.max(l, size) / l; ax *= m; ay *= m; az *= m;
      }
      u[w] = d[o]!; u[w + 1] = d[o + 1]!; u[w + 2] = d[o + 2]!; u[w + 3] = size;
      for (let c = 0; c < 3; c++) u[w + 4 + c] = d[o + R + c]! * (st.c0[c]! + (st.c1[c]! - st.c0[c]!) * t);
      u[w + 7] = a; u[w + 8] = d[o + ID]!; u[w + 9] = d[o + ROT]!; u[w + 10] = st.add; u[w + 11] = st.dis * t;
      u[w + 12] = ax; u[w + 13] = ay; u[w + 14] = az; u[w + 15] = st.heat < 0 ? -1 : st.heat ? Math.max(0.0001, st.heat * (1 - t / st.cool)) : 0;
    }
    this.written = B[BUCKETS - 1]!;
  }
  /** Immediate-mode extras, valid for this frame only. Call between build() and flush(). */
  line(ax: number, ay: number, az: number, bx: number, by: number, bz: number, width: number, r: number, g: number, b: number, a: number, spr: number, pure = false) { this.seg(ax, ay, az, bx, by, bz, width, r, g, b, a, spr, pure ? 0.25 : 1, pure ? -1 : 0); }
  /** The same with the last two words left to you: `add` and `heat` as in Style. A negative width mirrors the picture. `cut`: this much of its two ends is left off, for one that starts right in front of him: of thirty metres he sees the first two. */
  seg(ax: number, ay: number, az: number, bx: number, by: number, bz: number, width: number, r: number, g: number, b: number, a: number, spr: number, add: number, heat: number, cut = 0) {
    if (this.written >= this.cap + EXTRA + GLOWS) return; const u = this.out, w = this.written++ * 16;
    u[w] = (ax + bx) / 2; u[w + 1] = (ay + by) / 2; u[w + 2] = (az + bz) / 2; u[w + 3] = width; u[w + 4] = r; u[w + 5] = g; u[w + 6] = b; u[w + 7] = a;
    u[w + 8] = spr; u[w + 9] = 0; u[w + 10] = add; u[w + 11] = -cut; u[w + 12] = (bx - ax) / 2; u[w + 13] = (by - ay) / 2; u[w + 14] = (bz - az) / 2; u[w + 15] = heat;
  }
  point(x: number, y: number, z: number, size: number, r: number, g: number, b: number, a: number, spr: number, rot = 0, add = 1) {
    if (this.written >= this.cap + EXTRA + GLOWS) return; const u = this.out, w = this.written++ * 16;
    u[w] = x; u[w + 1] = y; u[w + 2] = z; u[w + 3] = size; u[w + 4] = r; u[w + 5] = g; u[w + 6] = b; u[w + 7] = a; u[w + 8] = spr; u[w + 9] = rot; u[w + 10] = add; u[w + 11] = u[w + 12] = u[w + 13] = u[w + 14] = u[w + 15] = 0;
  }
  flush(warm = false) {
    if (warm && !this.written) this.point(0, 0, 0, 0, 0, 0, 0, 0, 8);
    this.mesh.visible = this.written > 0; this.geo.instanceCount = this.written; if (!this.written) return;
    this.range.start = 0; this.range.count = this.written * 16; this.buf.updateRanges.length = 0; this.buf.updateRanges.push(this.range); this.buf.needsUpdate = true;
  }
  setLimit(n: number) { this.limit = Math.min(n, this.cap); this.count = Math.min(this.count, this.limit); }
  clear() { this.count = 0; this.written = 0; this.mesh.visible = false; }
}
