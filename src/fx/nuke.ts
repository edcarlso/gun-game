import * as THREE from 'three';
import { clamp, lerp, makeRng, rand, smooth, TAU } from '../core/math';
import { SPR } from './atlas';
import { spray, type Ctx } from './ctx';
import { ST } from './styles';

/**
 * The mushroom cloud. Billboards alone never read as one 30 m tall object, so the body is a real surface: a stem, a rolling
 * cap and a base surge whose shape is animated by uniforms and whose cauliflower relief comes from a small tiling 3D texture
 * advected along the flow (up the stem, over the dome, down the rim, back underneath). It is opaque, so it costs about two layers of
 * fill whatever its size, where the same volume in smoke puffs would cost thirty. Sprites add dust, wisps, embers and ash.
 */
const LIFE = 15.5, FADE = 11.8, SLOTS = 3, VRINGS = 4;

// ───────────────────────── relief texture ─────────────────────────
/** Tiling 3D field of packed hemispheres. RGB = gradient, A = height (1 on a bulge, 0 in the crease between two). */
function makeRelief(): THREE.Data3DTexture {
  const N = 48, C = 5, rng = makeRng(909), pt = new Float32Array(C * C * C * 4), H = new Float32Array(N * N * N), px = new Uint8Array(N * N * N * 4);
  for (let i = 0; i < pt.length; i += 4) { pt[i] = rng(); pt[i + 1] = rng(); pt[i + 2] = rng(); pt[i + 3] = 0.82 + rng() * 0.3; }
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const fx = (x / N) * C, fy = (y / N) * C, fz = (z / N) * C, cx = fx | 0, cy = fy | 0, cz = fz | 0; let h = 0;
    for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
      const k = (((cx + a + C) % C) + ((cy + b + C) % C) * C + ((cz + c + C) % C) * C * C) * 4;
      const dx = cx + a + pt[k]! - fx, dy = cy + b + pt[k + 1]! - fy, dz = cz + c + pt[k + 2]! - fz, q = 1 - (dx * dx + dy * dy + dz * dz) / (pt[k + 3]! ** 2); if (q > h) h = q;
    }
    H[i] = Math.sqrt(h);
  }
  const at = (x: number, y: number, z: number) => H[((x + N) % N) + ((y + N) % N) * N + ((z + N) % N) * N * N]!, g = N / C / 2 / 1.6;
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) {
    px[i] = clamp(0.5 + (at(x + 1, y, z) - at(x - 1, y, z)) * g * 0.5) * 255; px[i + 1] = clamp(0.5 + (at(x, y + 1, z) - at(x, y - 1, z)) * g * 0.5) * 255;
    px[i + 2] = clamp(0.5 + (at(x, y, z + 1) - at(x, y, z - 1)) * g * 0.5) * 255; px[i + 3] = at(x, y, z) * 255;
  }
  const t = new THREE.Data3DTexture(px, N, N, N); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ───────────────────────── geometry ─────────────────────────
/** Vertices are parameters, not positions: x = angle, y = 0..1 along the profile, z = part. */
export function grid(parts: readonly (readonly [part: number, nu: number, nv: number, flip: boolean])[]) {
  const p: number[] = [], ix: number[] = [];
  for (const [part, nu, nv, flip] of parts) {
    const b = p.length / 3, w = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push((i / nu) * TAU, j / nv, part);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * w + i, c = a + w; flip ? ix.push(a, a + 1, c, a + 1, c + 1, c) : ix.push(a, c, a + 1, a + 1, c, c + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
const STEM = 0, CAP = 1;

const BODY_VS = /* glsl */ `
uniform sampler3D uRel; uniform vec3 uPos; uniform vec4 uCap,uStem,uAmp,uPh; uniform float uTube,uRise,uSeed;
varying vec3 vW,vN,vQa,vQb; varying vec4 vI;
vec2 prof(float v){
  if(position.z<.5){ float t=v, y=mix(-uAmp.w,uStem.w,t); return vec2(uStem.x+(uStem.y-uStem.x)*exp(-9.*max(0.,y+1.8)/(uStem.w+1.8))+(uStem.z-uStem.x)*pow(t,4.5), y); }
  if(v<.5){ float a=v*3.14159; return vec2(uCap.y*sin(a),uCap.x+uCap.z*cos(a)); }
  float a=(v-.5)*7.4; return vec2(uCap.y-uTube+uTube*cos(a),uCap.x-uCap.w*sin(a)); }
void main(){
  float cu=cos(position.x), su=sin(position.x), v=position.y; vec2 p=prof(v), e=prof(v+.004)-prof(v-.004); e=normalize(e+vec2(1e-6,0.));
  vec2 n=position.z>.5?vec2(-e.y,e.x):vec2(e.y,-e.x);
  vec3 P=vec3(p.x*cu,p.y,p.x*su), N=vec3(n.x*cu,n.y,n.x*su), F=vec3(e.x*cu,e.y,e.x*su), q; float size,amp,flow;
  if(position.z<.5){ float s=3.4*uStem.x; q=vec3(P.x,P.y*.7,P.z)/s; F=vec3(0.,1.,0.); flow=uRise/s; size=uStem.x; amp=uAmp.y*smoothstep(-.02,.22,v); }
  else { float s=2.05*uCap.y; q=(P-vec3(0.,uCap.x,0.))*vec3(1.,1.25,1.)/s; flow=uRise*.8/s*smoothstep(0.,.3,p.x/uCap.y); size=min(uTube,uCap.w*1.3); amp=uAmp.x; }
  q+=uSeed+position.z*.37;
  // Two copies of the relief drift with the flow and cross-fade, so it rolls for ever without stretching.
  vQa=q-F*flow*uPh.x+uPh.z; vQb=q-F*flow*uPh.y+uPh.w;
  float w=1.-abs(2.*fract(uPh.x/3.)-1.);
  float h=mix(textureLod(uRel,vQb,0.).a,textureLod(uRel,vQa,0.).a,w)*.84+mix(textureLod(uRel,vQb*2.3,0.).a,textureLod(uRel,vQa*2.3,0.).a,w)*.16;
  float big=textureLod(uRel,q*.31+uSeed*3.,0.).a-.6;
  P+=N*size*(amp*(h-.55)+amp*.55*big);
  if(position.z<.5) P.xz+=vec2(sin(v*4.+uSeed*9.),cos(v*3.1+uSeed*7.))*uStem.x*.22*v*(1.-v)*4.;
  P+=uPos; vW=P; vN=N; vI=vec4(position.z,h,v,w);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const BODY_FS = /* glsl */ `
uniform sampler3D uRel; uniform vec3 uAmb,uSun,uSunC,uSmokeA,uSmokeB,uPos; uniform vec4 uHeat,uCap; uniform float uOp,uFine,uGlow;
varying vec3 vW,vN,vQa,vQb; varying vec4 vI;
vec3 fire(float h){
  vec3 c=mix(vec3(0.),vec3(.62,.035,.004),smoothstep(.08,.4,h)); c=mix(c,vec3(1.9,.34,.03),smoothstep(.36,.72,h));
  c=mix(c,vec3(2.7,1.05,.13),smoothstep(.7,1.08,h)); c=mix(c,vec3(3.4,2.5,1.2),smoothstep(1.1,1.7,h)); return mix(c,vec3(5.,4.8,4.4),smoothstep(1.8,2.6,h)); }
vec4 rel(float k){ return mix(texture(uRel,vQb*k),texture(uRel,vQa*k),vI.w); }
void main(){
  vec4 a=rel(1.), b=rel(2.3), c=uFine>.5?rel(5.3):vec4(.5,.5,.5,.6);
  vec3 N=normalize(vN), g=(a.rgb-.5)*2.9+(b.rgb-.5)*1.6+(c.rgb-.5)*.45; N=normalize(N-g+N*dot(N,g));
  float h=a.a*.6+b.a*.3+c.a*.1, cap=step(.5,vI.x);
  float under=cap*smoothstep(.52,.72,vI.z), up=N.y*.5+.5, hy=clamp((vW.y-uPos.y)/uCap.x,0.,1.);
  // Fire lives inside: it shows through the creases, in the throat under the cap and low in the stem, and dies on the crests first.
  float H=mix(uHeat.y*(.72+.75*hy*hy*hy),uHeat.x*(1.+.35*under),cap);
  float crease=1.-smoothstep(.42,.72+.16*clamp(H-.85,0.,1.),h), fine=.35*a.a+.5*b.a+.15*c.a;
  float heat=H*(.03+.1*H*H*(1.5-fine)+1.15*crease*(1.15-.4*a.a)+max(under,(1.-cap)*2.1*smoothstep(.3,.7,hy))*(.2+.5*(1.-a.a)+.2*(1.-b.a)));
  vec3 smoke=mix(uSmokeA,uSmokeB,smoothstep(.45,.85,h)*(.5+.5*up)); if(vI.x<.5) smoke=mix(vec3(.3,.22,.16)*(.4+.6*smoothstep(.45,.75,h)),smoke,smoothstep(0.,.55,hy));
  float ao=mix(.42,1.,smoothstep(.3,.8,h))*(1.-.45*under), sun=clamp(dot(N,uSun)*.72+.28,0.,1.);
  vec3 col=smoke*(uAmb*ao*mix(.42,.95,up)+uSunC*sun*sun*mix(.45,1.,ao)*(1.-.75*under));
  col+=smoke*vec3(1.,.36,.09)*uGlow*(.04+.96*smoothstep(.6,.05,up))*mix(1.,.4,hy*(1.-cap))*ao; // lit from below by its own fire
  col=mix(col,vec3(0.),smoothstep(.04,.36,heat)*.95)+fire(heat)*(.72+.5*crease)*(.8+.35*dot(N,normalize(cameraPosition-vW)));
  // Edges feather against the sky. The undisplaced normal is used, so lobes inside the outline stay solid.
  float edge=smoothstep(.0,.42,dot(normalize(vN),normalize(cameraPosition-vW))+(h-.62)*.9+.04); edge=mix(edge,1.,(1.-cap)*(1.-smoothstep(.12,.3,vI.z))); if(uHeat.x>1.6) edge=mix(edge,1.,clamp((uHeat.x-1.6)*4.,0.,1.));
  float al=uOp>=1.?1.:smoothstep(0.,.45,uOp*1.45-(1.-h)*.45-.1*vI.z); al*=edge; if(al<.01) discard;
  gl_FragColor=vec4(col,al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const VAP_VS = /* glsl */ `
uniform vec3 uPos; uniform vec4 uR[${VRINGS}]; uniform float uRa[${VRINGS}]; uniform vec4 uShell; varying vec3 vW,vN; varying vec3 vI;
void main(){
  float cu=cos(position.x), su=sin(position.x), a=position.y*6.28319; vec3 P,N; float al;
  if(position.z>8.5){ float f=position.y*1.5708; P=vec3(cu*cos(f),sin(f),su*cos(f)); N=P; P*=uShell.x; P.y*=uShell.y; P.y+=uShell.w; al=uShell.z; }
  else { int k=int(position.z+.5); vec4 r=uR[k]; float wob=1.+.05*sin(position.x*3.+float(k)*2.)+.035*sin(position.x*7.+float(k)); al=uRa[k];
    float x=cos(a)*r.y, y=sin(a)*r.z; P=vec3(cu*(r.x*wob+x),r.w+y-abs(x)*.0,su*(r.x*wob+x)); vec2 n=normalize(vec2(cos(a)/r.y,sin(a)/r.z)+1e-6); N=vec3(cu*n.x,n.y,su*n.x); }
  vW=P+uPos; vN=N; vI=vec3(al,position.x,position.z); gl_Position=al<.004?vec4(0.,0.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);
}`;
const VAP_FS = /* glsl */ `
uniform sampler3D uRel; uniform vec3 uAmb,uSunC,uPos; uniform float uGlow,uAge; varying vec3 vW,vN; varying vec3 vI;
void main(){
  vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float f=abs(dot(N,V)), n=texture(uRel,(vW-uPos)*.045+vec3(0.,-uAge*.03,0.)).a*.6+texture(uRel,(vW-uPos)*.13).a*.4, a;
  if(vI.z>8.5) a=pow(1.-f,2.6)*(.5+.6*n)*smoothstep(0.,2.5,vW.y-uPos.y+1.); else a=f*f*smoothstep(.3,.85,n);
  a*=vI.x*smoothstep(3.,20.,distance(cameraPosition,vW)); if(a<.004) discard;
  gl_FragColor=vec4(min(uAmb*.75+uSunC*.3,vec3(1.5))+vec3(1.,.5,.2)*uGlow*.45,min(a,.92));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ───────────────────────── choreography ─────────────────────────
export type Track = readonly (readonly [t: number, ...v: number[]])[];
/** Smooth (Catmull-Rom style) keyframes: the cloud never visibly stops and restarts between keys. */
export function track(k: Track, t: number, c: number): number {
  const n = k.length; if (t <= k[0]![0]) return k[0]![c]!; if (t >= k[n - 1]![0]) return k[n - 1]![c]!;
  let i = 0; while (k[i + 1]![0] < t) i++;
  const a = k[Math.max(0, i - 1)]!, b = k[i]!, d = k[i + 1]!, e = k[Math.min(n - 1, i + 2)]!, w = d[0] - b[0], u = (t - b[0]) / w;
  const m0 = ((d[c]! - a[c]!) / (d[0] - a[0])) * w, m1 = ((e[c]! - b[c]!) / (e[0] - b[0])) * w, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * b[c]! + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * d[c]! + (u3 - u2) * m1;
}
// Metres for a radius-32 bomb. Cap: centre height, radius, dome height, underside depth.
const T_CAP: Track = [[0, 1.5, 2, 2, 1.5], [0.1, 2.5, 7, 7, 5], [0.5, 6.5, 10.5, 9.5, 7], [1.5, 14.5, 12, 8.8, 6], [2.6, 19, 14, 9, 6], [4, 22.5, 16.2, 9, 6], [8, 27, 20.5, 8.8, 6.2], [LIFE, 30.5, 25, 8, 6.4]];
// Stem: waist, foot, throat.
const T_STEM: Track = [[0, 1, 2, 1], [0.5, 4.6, 8, 5], [1.5, 3.9, 9, 5.4], [4, 3.5, 9.5, 5.8], [8, 3.7, 9, 6.2], [LIFE, 4.3, 9, 7]];
// Heat: cap, stem. 2.5 = white, 1 = orange, 0.4 = dull red in the creases only.
const T_HEAT: Track = [[0, 3, 3], [0.12, 2.7, 2.6], [0.5, 1.95, 2], [1, 1.4, 1.4], [1.6, 1.2, 1.2], [4, 1, 1], [8, 0.82, 0.75], [12, 0.62, 0.5], [LIFE, 0.4, 0.2]];
// The double flash: blinding, a beat where the fireball shows, blinding again, then a long warm decay.
const T_FLASH: Track = [[0, 1], [0.045, 1], [0.09, 0.14], [0.14, 0.12], [0.23, 0.95], [0.3, 0.88], [0.5, 0.12], [0.9, 0.03], [1.3, 0]];
const LIGHT_HOT = [1, 0.86, 0.66] as const, LIGHT_WARM = [1, 0.46, 0.15] as const;

const _r = new THREE.Raycaster(), _o = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** Height of the roof over a blast, or Infinity in the open. It must cover the blast, the player and most of what is around: canopies, trees and church towers do not count. */
function roofOver(scene: THREE.Object3D | null, x: number, z: number, cx: number, cz: number): number {
  const vis = scene?.getObjectByName('scenery'); if (!vis) return Infinity;
  const solid = vis.children.filter((o) => (o as THREE.Mesh).isMesh && o.receiveShadow); let low = Infinity, hits = 0;
  const up = (px: number, pz: number) => { _r.set(_o.set(px, 0.4, pz), UP); _r.far = 30; let top = 0; for (const h of _r.intersectObjects(solid, false)) top = Math.max(top, h.point.y); if (top) { hits++; low = Math.min(low, top); } return top > 0; };
  if (!up(x, z) || !up(cx, cz)) return Infinity;
  up((x + cx) / 2, (z + cz) / 2); for (const [dx, dz] of [[8, 3], [-8, -3], [3, -8], [-3, 8]] as const) up(x + dx, z + dz);
  return hits >= 5 ? low : Infinity;
}

interface Cloud { on: boolean; t: number; x: number; y: number; z: number; s: number; /** How high over its foot it went off. */ up: number; /** How far the ground falls away round the foot, and so how far down the skirt has to go. */ deep: number; roof: number; seed: number; body: THREE.Mesh; pre: THREE.Mesh; vap: THREE.Mesh; u: ReturnType<typeof bodyUniforms>; v: ReturnType<typeof vapUniforms>; tw: number; te: number; td: number; ta: number }
const v4 = () => new THREE.Vector4();
const bodyUniforms = (rel: THREE.Texture, amb: { value: THREE.Color }, sun: { value: THREE.Vector3 }, sunC: { value: THREE.Color }) => ({
  uRel: { value: rel }, uAmb: amb, uSun: sun, uSunC: sunC, uPos: { value: new THREE.Vector3(0, -900, 0) }, uCap: { value: v4() }, uStem: { value: v4() }, uAmp: { value: v4() }, uPh: { value: v4() }, uHeat: { value: v4() },
  uTube: { value: 1 }, uRise: { value: 1 }, uSeed: { value: 0 }, uOp: { value: 1 }, uFine: { value: 1 }, uGlow: { value: 0 }, uSmokeA: { value: new THREE.Color(0.055, 0.04, 0.036) }, uSmokeB: { value: new THREE.Color(0.4, 0.325, 0.285) },
});
const vapUniforms = (b: ReturnType<typeof bodyUniforms>) => ({ uRel: b.uRel, uAmb: b.uAmb, uSunC: b.uSunC, uPos: b.uPos, uGlow: b.uGlow, uAge: { value: 0 }, uShell: { value: v4() }, uR: { value: Array.from({ length: VRINGS }, () => new THREE.Vector4(1, 1, 1, 0)) }, uRa: { value: new Array<number>(VRINGS).fill(0) } });

export class Nukes {
  readonly group = new THREE.Group(); readonly flashView: THREE.Mesh;
  private clouds: Cloud[] = []; private flash: THREE.Mesh; private flashU = { uC: { value: new THREE.Vector4(1, 1, 1, 0) } };
  private hi = grid([[CAP, 120, 96, true], [STEM, 40, 44, false]]); private lo = grid([[CAP, 72, 60, true], [STEM, 26, 30, false]]);
  /** What the small ones (nukelet.ts) share with it. */ readonly relief: THREE.Data3DTexture;
  readonly sun = { value: new THREE.Vector3(0, 1, 0) }; readonly sunC = { value: new THREE.Color() };
  constructor(private host: THREE.Object3D, amb: { value: THREE.Color }) {
    const rel = (this.relief = makeRelief()), vg = grid([[0, 56, 10, true], [1, 56, 10, true], [2, 56, 10, true], [3, 56, 10, true], [9, 48, 12, true]]);
    for (let i = 0; i < SLOTS; i++) {
      const u = bodyUniforms(rel, amb, this.sun, this.sunC), v = vapUniforms(u), o = { uniforms: u, vertexShader: BODY_VS, fragmentShader: BODY_FS, transparent: true };
      const mk = (g: THREE.BufferGeometry, m: THREE.Material, order: number) => { const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.renderOrder = order; e.visible = false; this.group.add(e); return e; };
      // While it thins out, a depth-only pass first keeps the far side from showing through the near side.
      const pre = mk(this.hi, new THREE.ShaderMaterial({ ...o, colorWrite: false }), 5), body = mk(this.hi, new THREE.ShaderMaterial(o), 6);
      const vap = mk(vg, new THREE.ShaderMaterial({ uniforms: v, vertexShader: VAP_VS, fragmentShader: VAP_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), 21);
      this.clouds.push({ on: false, t: 0, x: 0, y: 0, z: 0, s: 1, up: 0, deep: 1.8, roof: Infinity, seed: 0, body, pre, vap, u, v, tw: 0, te: 0, td: 0, ta: 0 });
    }
    const q = new THREE.PlaneGeometry(2, 2), fm = new THREE.ShaderMaterial({ uniforms: this.flashU, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `uniform vec4 uC; void main(){ gl_FragColor=vec4(uC.rgb,uC.a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const fl = () => { const m = new THREE.Mesh(q, fm); m.frustumCulled = false; m.renderOrder = 999; m.visible = false; return m; }; this.flash = fl(); this.flashView = fl(); this.group.add(this.flash);
  }
  get active() { let n = 0; for (const c of this.clouds) if (c.on) n++; return n; }

  detonate(c: Ctx, at: { x: number; y: number; z: number }, R: number) {
    // Oldest slot goes first; the new flash hides the swap.
    let e = this.clouds[0]!; const slots = c.q < 0.5 ? 2 : SLOTS; for (let i = 0; i < slots; i++) { const k = this.clouds[i]!; if (!k.on) { e = k; break; } if (k.t > e.t) e = k; }
    const f = c.foot(at.x, at.y, at.z), p = f ? { x: f.x, y: at.y, z: f.z } : at; let dx = p.x - c.cam.x, dz = p.z - c.cam.z, d = Math.hypot(dx, dz); if (d < 0.5) { dx = c.up.x - c.right.z; dz = c.up.z + c.right.x; d = Math.hypot(dx, dz) || 1; }
    e.roof = roofOver(this.host.parent, p.x, p.z, c.cam.x, c.cam.z);
    // Never wrap the player in the stem: a point-blank burst stands its cloud a little further off. Close ones are smaller, distant ones larger.
    const s = (e.s = (R / 32) * (e.roof < 30 ? 0.8 : clamp(0.62 + d * 0.0105, 0.74, 1.22))), min = (e.roof < 30 ? 12 : 17) * s, k = d < min ? min / d : 1;
    e.x = c.cam.x + dx * k; e.z = c.cam.z + dz * k; e.on = true; e.t = 0; e.seed = rand(1); e.tw = e.te = e.td = e.ta = 0; if (d < 0.5) { e.x = p.x + (dx / d) * min; e.z = p.z + (dz / d) * min; } this.stand(c, e, p, dx / d, dz / d);
    e.body.geometry = e.pre.geometry = c.q < 0.5 ? this.lo : this.hi; e.u.uFine.value = c.q > 0.6 ? 1 : 0; e.u.uSeed.value = e.seed; this.readSun(); this.burst(c, e, p); this.pose(c, e);
  }
  /**
   * It stands on the ground, wherever it went off: on a wall the fireball stays up there and the stem comes down to the street. Something flat and big enough for the foot will do as ground,
   * and so will anything he looks down on; a ledge he can see the bottom of will not. Where the ground falls away under the foot, the skirt goes on down.
   */
  private stand(c: Ctx, e: Cloud, p: { x: number; y: number; z: number }, dx: number, dz: number) {
    e.up = 0; e.deep = 1.8; e.y = 0; if (e.roof < 30) return; const around = (x: number, y: number, z: number, r: number) => { const l: number[] = []; for (let i = 0; i < 8; i++) { const h = c.ground(x + Math.cos(i * 0.785) * r, y, z + Math.sin(i * 0.785) * r); if (h !== null) l.push(h); } return l.sort((a, b) => a - b); };
    let y = c.ground(p.x - dx * 0.8, p.y + 0.3, p.z - dz * 0.8) ?? c.ground(p.x, p.y + 0.3, p.z) ?? c.ground(c.cam.x, c.cam.y, c.cam.z) ?? 0; const l = around(p.x - dx * 0.8, y + 2.5, p.z - dz * 0.8, 6.5 * e.s); if (c.cam.y < y + 0.6 && l.filter((h) => h < y - 1.5).length > 2) y = l[1]!;
    y = c.ground(e.x, y + 2.5, e.z) ?? y; const low = around(e.x, y + 2.5, e.z, 7 * e.s)[0]; e.y = y; e.up = Math.max(0, p.y - y); if (low !== undefined) e.deep = 1.8 + clamp(y - low, 0, 12);
  }
  readSun() { this.sunC.value.setRGB(0, 0, 0); for (const o of this.host.parent?.children ?? []) { const l = o as THREE.DirectionalLight; if (l.isDirectionalLight) { this.sun.value.copy(l.position).sub(l.target.position).normalize(); this.sunC.value.copy(l.color).multiplyScalar(Math.min(1.5, l.intensity * 0.5)); } } }

  /** Everything thrown out in the first instant. */
  private burst(c: Ctx, e: Cloud, p: { x: number; y: number; z: number }) {
    const s = c.sp, { x, z } = e, y = e.y + 0.1, R = 32 * e.s, indoor = e.roof < 30, k = Math.max(0.55, c.q);
    s.emit(ST.glow, x, Math.max(y + R * 0.25, p.y), z, 0, 0, 0, 0.42, R * 1.6, 1.2, 0.65, 0.25);
    for (let i = 0; i < 3; i++) s.emit(ST.nukeRing, x, e.y + 0.16 + i * 0.05, z, 0, 0, 0, 0.9 + i * 0.55, R * (1.9 + i * 0.3), 1.6, 1.2 - i * 0.2, 0.7 - i * 0.2, i * 0.14);
    // The wall of dust: races out past the player, tall in front and ragged behind.
    for (let i = 0, n = Math.round(46 * k); i < n; i++) { const a = (i / n) * TAU + rand(0.12), v = R * rand(2.7, 3.2), t = rand(0.8, 1.1); s.emit(ST.nukeWall, x + Math.cos(a) * R * 0.1, e.y + R * rand(0.02, 0.05), z + Math.sin(a) * R * 0.1, Math.cos(a) * v, R * rand(0.04, 0.16), Math.sin(a) * v, rand(2.2, 3.4), R * rand(0.065, 0.1), 0.62 * t, 0.5 * t, 0.38 * t, rand(0.05)); }
    for (let i = 0, n = Math.round(26 * k); i < n; i++) { const a = rand(TAU), v = R * rand(0.9, 2.2); s.emit(ST.nukeWall, x, e.y + R * 0.03, z, Math.cos(a) * v, R * rand(0.02, 0.1), Math.sin(a) * v, rand(3, 5), R * rand(0.06, 0.1), 0.5, 0.4, 0.31, rand(0.1, 0.4)); }
    spray(s, ST.streakFire, Math.round(14 * k), x, y + 2, z, R * 0.55, R * (indoor ? 0.7 : 1.05), 1.2, 2.4, R * 0.013, R * 0.024, 1, 1, 1, 1.1);
    spray(s, ST.sparkBig, Math.round(50 * k), x, y + 1, z, R * 0.6, R * 1.6, 0.6, 1.6, 0.05, 0.1, 1, 1, 1, 0.7);
    spray(s, ST.ember, Math.round(50 * k), x, y + R * 0.2, z, R * 0.3, R * 1.2, 2, 4.5, 0.05, 0.12, 1, 1, 1, 0.5, R * 0.3, 0.8);
    if (e.deep < 2.6) { c.de.add(x, e.y, z, 0, 1, 0, R * 0.6, 22, SPR.scorch, 0.02, 0.016, 0.013, true); for (let i = 0, n = c.n(24); i < n; i++) { const a = rand(TAU), u = rand(4, 13), q = rand(0.08, 0.3), t = rand(0.5, 1); c.so.emit('chunk', x + Math.cos(a) * 2, e.y + 0.4, z + Math.sin(a) * 2, Math.cos(a) * u, rand(8, 19), Math.sin(a) * u, q, q * rand(0.6, 1), q, 0.16 * t, 0.12 * t, 0.09 * t, e.y, 0, i % 3 ? 0 : 0.7); } }
  }

  /** Shape, colour and light for the current age. */
  private pose(c: Ctx, e: Cloud) {
    const { u, v, t, s } = e, k = (tr: Track, i: number) => track(tr, t, i) * s, far = Math.hypot(e.x - c.cam.x, e.z - c.cam.z);
    let H = k(T_CAP, 1), Rc = k(T_CAP, 2), bt = k(T_CAP, 3), bb = k(T_CAP, 4), w = k(T_STEM, 1), foot = k(T_STEM, 2), thr = lerp(w * 1.1, Math.max(k(T_STEM, 3), Rc * 0.4), clamp((t - 0.7) / 0.8));
    H += Math.max(0, e.up - H) * (1 - smooth(t / 2.8)); // it starts where it went off and settles from there
    if (t < 2) Rc = Math.min(Rc, Math.max(3 * s, far - 1.5)); // the fireball never closes over the camera
    if (e.roof < 30) { // indoors it hits the ceiling and spreads along it
      const h = e.roof; bt = Math.min(bt, h * 0.4); bb = Math.min(bb, h * 0.24); H = Math.min(H, h - bt * 0.72); w = Math.min(w, h * 0.27); foot = Math.min(foot, w * 2.2); thr = Math.min(thr, w * 1.7); Rc = Math.min(Rc * lerp(1, 0.95, clamp(t / 4)), Math.max(h * 0.9, far * 0.82 + 1));
    }
    const room = Math.max(1.5, far - 2.2); foot = Math.min(foot, Math.max(w, room)); u.uPos.value.set(e.x, e.y, e.z);
    u.uCap.value.set(H, Rc, bt, bb); u.uTube.value = Math.min(Rc * 0.44, bb * 1.5); u.uStem.value.set(w, foot, thr, H);
    const calm = clamp(t / 0.8); u.uAmp.value.set(lerp(0.3, 1.25, calm), lerp(0.2, 1.05, calm), 1.1, e.deep);
    // Crossfading flow phases; whole cycles jump to a fresh patch of relief while invisible.
    const T = 3, a = t / T, b = a + 0.5; u.uPh.value.set((a % 1) * T, (b % 1) * T, Math.floor(a) * 0.37, Math.floor(b) * 0.61 + 0.2); u.uRise.value = (3.4 / (1 + t * 0.12)) * s;
    u.uHeat.value.set(track(T_HEAT, t, 1), track(T_HEAT, t, 2), 0, 0); u.uGlow.value = 0.75 * Math.exp(-t * 0.14) + 2.5 * Math.exp(-t * 1.6);
    u.uOp.value = 1 - clamp((t - FADE) / (LIFE - FADE)); e.pre.visible = u.uOp.value < 1; e.body.visible = true;

    // Vapour: the blast shell, a Wilson ring thrown off the cap, and skirts that hang on the stem.
    const vis = (from: number, to: number, peak = 0.3) => { const q = (t - from) / (to - from); return q <= 0 || q >= 1 ? 0 : q < peak ? q / peak : 1 - (q - peak) / (1 - peak); }, open = e.roof > 30, set = (i: number, r: number, wd: number, ht: number, y: number, al: number) => { v.uR.value[i]!.set(r, wd, ht, y); v.uRa.value[i] = al; };
    v.uAge.value = t; v.uShell.value.set((6 + 58 * (1 - Math.exp(-t * 1.5))) * s, open ? 0.8 : 0.2, vis(0.1, 1.9, 0.2) * 0.8, 0);
    const g = clamp((t - 0.7) / 6), eg = 1 - (1 - g) ** 2;
    set(0, Rc * (1.24 + eg * 0.6) + eg * 2 * s, (1.2 + eg * 2.6) * s, (0.5 + eg * 0.9) * s, H + bt * 0.5, open ? vis(0.7, 6.5, 0.2) * 0.6 : 0);
    set(1, w * 1.5 + (1.5 + eg * 3) * s, (1.2 + eg * 1.3) * s, (0.4 + eg * 0.35) * s, H * 0.5, vis(1.3, 9, 0.2) * (open ? 0.55 : 0.3));
    set(2, w * 1.5 + (1 + clamp((t - 2) / 7) * 5) * s, 1.9 * s, 0.6 * s, H * 0.28, open ? vis(2, 11, 0.25) * 0.5 : 0);
    set(3, Rc * lerp(0.35, 0.8, clamp((t - 1.6) / 4)), 3.6 * s, 0.8 * s, H + bt * (1.12 + 0.1 * clamp((t - 1.6) / 3)), open ? vis(1.6, 5.5, 0.35) * 0.6 : 0);
    e.vap.visible = true;
  }

  /** Things the cloud keeps shedding: wisps off the rim, dust boiling round the foot and drawn in to the stem, embers, falling ash. */
  private shed(c: Ctx, e: Cloud, dt: number) {
    const { t, s, x, z } = e, sp = c.sp, U = e.u.uCap.value, H = e.y + U.x, Rc = U.y, w = e.u.uStem.value.x, open = e.roof > 30, busy = sp.load > 0.92, k = Math.max(0.5, c.q);
    if ((e.tw -= dt) < 0 && t < 12.5) {
      e.tw = 0.07 / k; const a = rand(TAU), ca = Math.cos(a), sa = Math.sin(a), hot = t < 3.5;
      if (t > 0.9) sp.emit(hot ? ST.nukeWispHot : ST.nukeWisp, x + ca * Rc * 1.02, H - U.w * rand(-0.5, 0.7), z + sa * Rc * 1.02, ca * s * rand(0.3, 1.2), s * rand(-1.6, 0.6), sa * s * rand(0.3, 1.2), rand(1.8, 3.2), s * rand(1.8, 3.4), 0.36, 0.28, 0.24);
      if (t > 0.6 && t < 10) { const b = rand(TAU), r = w * 1.4 + s * rand(5, 13), v = s * rand(3.5, 6.5), cb = Math.cos(b), sb = Math.sin(b); sp.emit(ST.nukeSuck, x + cb * r, e.y + s * rand(0.4, 2), z + sb * r, -cb * v - sb * v * 0.4, s * rand(1, 3), -sb * v + cb * v * 0.4, rand(1.3, 2.2), s * rand(0.9, 1.7), 0.55, 0.44, 0.34); }
      if (t < 11) { const b = rand(TAU), r = w * rand(0.95, 1.25); sp.emit(ST.nukeWisp, x + Math.cos(b) * r, e.y + H * rand(0.08, 0.6), z + Math.sin(b) * r, 0, s * rand(3, 6), 0, rand(1.2, 2), s * rand(0.9, 1.6), 0.4, 0.32, 0.26); }
    }
    if ((e.td -= dt) < 0 && t > 0.35 && t < 13) { // base surge
      e.td = 0.055 / k; const a = rand(TAU), r = e.u.uStem.value.y * rand(0.75, 1.1) + s * clamp(t * 1.2, 0, 7) * rand(1), v = s * rand(1.2, 3.2), g = rand(0.75, 1.05); sp.emit(ST.nukeBase, x + Math.cos(a) * r, e.y + s * rand(0.3, 1.6), z + Math.sin(a) * r, Math.cos(a) * v, s * rand(0.1, 0.7), Math.sin(a) * v, rand(2.6, 4.2), Math.min(s * rand(2.6, 4.6), e.roof * 0.3), 0.36 * g, 0.275 * g, 0.21 * g);
    }
    if ((e.te -= dt) < 0 && t > 0.7 && t < 11 && !busy) { e.te = 0.045 / k; const a = rand(TAU), r = Rc * Math.sqrt(rand(1)) * 1.15; sp.emit(ST.nukeEmber, x + Math.cos(a) * r, H - (open ? U.w : 0) * rand(0.2, 1.2), z + Math.sin(a) * r, rand(-1, 1), rand(-1, 1.5), rand(-1, 1), rand(3, 6), rand(0.03, 0.085), 1, 1, 1); }
    // Ash falls round the player, wherever that is.
    if ((e.ta -= dt) < 0 && t > 3 && t < 14 && !busy) { e.ta = 0.05 / k; const g = rand(0.35, 0.75), top = open ? 7 : Math.min(7, e.roof - 0.3); sp.emit(ST.nukeAsh, c.cam.x + rand(-9, 9), Math.max(0, c.cam.y - 1.7) + rand(top * 0.4, top), c.cam.z + rand(-9, 9), rand(-0.5, 0.5), rand(-0.7, -0.2), rand(-0.5, 0.5), rand(3, 5), rand(0.016, 0.042), g, g * 0.96, g * 0.92); }
    // One steady pooled light, refreshed every frame: white-hot at the ground, then warm from inside the climbing cap.
    const f = 1 + 0.07 * Math.sin(t * 17) + 0.05 * Math.sin(t * 41), pw = s * s, near = open ? 1 : 0.16;
    if (t < 0.9) c.light(x, e.y + Math.min(8 * s, e.roof * 0.6), z, ...LIGHT_HOT, 4600 * pw * near * (1 - t * 0.75), 210 * s, 0.09);
    else if (t < 14) c.light(x, open ? e.y + H * 0.62 : e.roof * 0.6, z, ...LIGHT_WARM, 2700 * pw * near * Math.exp(-(t - 0.9) * 0.24) * f, 210 * s, 0.09);
  }

  update(c: Ctx, dt: number, warm: boolean) {
    let fl = 0, hot = 0;
    for (const e of this.clouds) {
      if (!e.on) { e.pre.visible = e.body.visible = e.vap.visible = warm; continue; }
      e.t += dt; if (e.t >= LIFE) { e.on = false; e.u.uPos.value.y = -900; e.pre.visible = e.body.visible = e.vap.visible = false; continue; }
      this.pose(c, e); this.shed(c, e, dt); const f = clamp(track(T_FLASH, e.t, 1)); if (f > fl) { fl = f; hot = clamp(1 - (e.t - 0.3) / 0.7); }
    }
    this.flash.visible = this.flashView.visible = fl > 0.003 || warm; this.flashU.uC.value.set(1.8, lerp(1.3, 1.75, hot), lerp(0.7, 1.6, hot), fl);
  }
  clear() { for (const e of this.clouds) { e.on = false; e.u.uPos.value.y = -900; e.pre.visible = e.body.visible = e.vap.visible = false; } this.flash.visible = this.flashView.visible = false; }
}
