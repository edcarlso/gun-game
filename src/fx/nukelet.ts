import * as THREE from 'three';
import { clamp, lerp, rand, smooth, TAU } from '../core/math';
import { SPR } from './atlas';
import { spray, type Ctx } from './ctx';
import { grid, track, type Nukes, type Track } from './nuke';
import { ST } from './styles';

/**
 * The same cloud, 1.5 m high. One a second and sometimes six at once, so all of them are one draw call: a coarse stem and cap, instanced,
 * with the shape in per-instance numbers worked out here. It borrows the relief and the light of the big one and nothing else: no flash
 * in the eyes, no vapour, no light of its own after the bang. The stem goes 30 cm into the floor, or it has air under one side on a slope.
 */
const LIFE = 3.8, FADE = 2.9, SLOTS = 28, /** Radius of the bomb the tracks are drawn for. */ R0 = 4.4;
// Metres. Cap: centre height, radius, dome height, underside depth.
const T_CAP: Track = [[0, 0.12, 0.14, 0.14, 0.1], [0.05, 0.2, 0.36, 0.34, 0.24], [0.22, 0.42, 0.45, 0.4, 0.29], [0.6, 0.82, 0.46, 0.33, 0.23], [1.1, 1.03, 0.5, 0.31, 0.21], [2, 1.13, 0.58, 0.3, 0.21], [LIFE, 1.2, 0.68, 0.27, 0.21]];
// Stem: waist, foot, throat.
const T_STEM: Track = [[0, 0.06, 0.1, 0.06], [0.22, 0.19, 0.36, 0.2], [0.6, 0.15, 0.4, 0.21], [1.5, 0.13, 0.42, 0.23], [LIFE, 0.15, 0.4, 0.27]];
const T_HEAT: Track = [[0, 3, 3], [0.06, 2.6, 2.6], [0.25, 1.9, 1.9], [0.6, 1.3, 1.3], [1.4, 0.95, 0.9], [2.6, 0.7, 0.5], [LIFE, 0.35, 0.15]];

const VS = /* glsl */ `
uniform sampler3D uRel; attribute vec4 iPos,iCap,iStem,iFire; varying vec3 vW,vN,vQ; varying vec4 vI; varying vec3 vF;
vec2 prof(float v){ float tube=min(iCap.y*.44,iCap.w*1.5);
  if(position.z<.5){ float y=mix(-.3*step(.5,iStem.w),iCap.x,v), k=iCap.x+.09; return vec2(iStem.x+(iStem.y-iStem.x)*exp(-9.*max(0.,y+.09)/k)+(iStem.z-iStem.x)*pow(v,4.5), y); }
  if(v<.5){ float a=v*3.14159; return vec2(iCap.y*sin(a),iCap.x+iCap.z*cos(a)); }
  float a=(v-.5)*7.4; return vec2(iCap.y-tube+tube*cos(a),iCap.x-iCap.w*sin(a)); }
void main(){
  float cu=cos(position.x), su=sin(position.x), v=position.y; vec2 p=prof(v), e=prof(v+.004)-prof(v-.004); e=normalize(e+vec2(1e-6,0.));
  vec2 n=position.z>.5?vec2(-e.y,e.x):vec2(e.y,-e.x); vec3 P=vec3(p.x*cu,p.y,p.x*su), N=vec3(n.x*cu,n.y,n.x*su), F=vec3(e.x*cu,e.y,e.x*su); float size,amp;
  if(position.z<.5){ float s=4.2*iStem.x; vQ=vec3(P.x,P.y*.7,P.z)/s-vec3(0.,iFire.z*.1/s,0.); size=iStem.x; amp=.9*smoothstep(-.02,.22,v); }
  else { float s=2.4*iCap.y; vQ=(P-vec3(0.,iCap.x,0.))*vec3(1.,1.25,1.)/s-F*iFire.z*.07/s*smoothstep(0.,.3,p.x/iCap.y); size=min(min(iCap.y*.44,iCap.w*1.5),iCap.w*1.3); amp=mix(.35,1.15,clamp(iFire.z/.4,0.,1.)); }
  vQ+=iPos.w+position.z*.37; float h=textureLod(uRel,vQ,0.).a, big=textureLod(uRel,vQ*.31+iPos.w*3.,0.).a-.6; P+=N*size*(amp*(h-.55)+amp*.55*big);
  if(position.z<.5) P.xz+=vec2(sin(v*4.+iPos.w*9.),cos(v*3.1+iPos.w*7.))*iStem.x*.3*v*(1.-v)*4.;
  P+=iPos.xyz; vW=P; vN=N; vI=vec4(position.z,h,v,clamp(p.y/iCap.x,0.,1.)); vF=vec3(iFire.x,iFire.y,iFire.w); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const FS = /* glsl */ `
uniform sampler3D uRel; uniform vec3 uAmb,uSun,uSunC; varying vec3 vW,vN,vQ; varying vec4 vI; varying vec3 vF;
vec3 fire(float h){
  vec3 c=mix(vec3(0.),vec3(.62,.035,.004),smoothstep(.08,.4,h)); c=mix(c,vec3(1.9,.34,.03),smoothstep(.36,.72,h));
  c=mix(c,vec3(2.7,1.05,.13),smoothstep(.7,1.08,h)); c=mix(c,vec3(3.4,2.5,1.2),smoothstep(1.1,1.7,h)); return mix(c,vec3(5.,4.8,4.4),smoothstep(1.8,2.6,h)); }
void main(){
  vec4 a=texture(uRel,vQ), b=texture(uRel,vQ*2.3); vec3 N=normalize(vN), g=(a.rgb-.5)*2.7+(b.rgb-.5)*1.3, V=normalize(cameraPosition-vW); float rim=dot(N,V); N=normalize(N-g+N*dot(N,g));
  float h=a.a*.66+b.a*.34, cap=step(.5,vI.x), under=cap*smoothstep(.52,.72,vI.z), up=N.y*.5+.5, hy=vI.w, H=mix(vF.y*(.72+.75*hy*hy*hy),vF.x*(1.+.35*under),cap);
  float crease=1.-smoothstep(.42,.72+.16*clamp(H-.85,0.,1.),h), heat=H*(.03+.1*H*H*(1.5-h)+1.15*crease*(1.15-.4*a.a)+max(under,(1.-cap)*2.1*smoothstep(.3,.7,hy))*(.2+.5*(1.-a.a)+.2*(1.-b.a)));
  vec3 smoke=mix(vec3(.07,.052,.046),vec3(.42,.345,.3),smoothstep(.45,.85,h)*(.5+.5*up)); if(vI.x<.5) smoke=mix(vec3(.32,.24,.17)*(.4+.6*smoothstep(.45,.75,h)),smoke,smoothstep(0.,.55,hy));
  float ao=mix(.42,1.,smoothstep(.3,.8,h))*(1.-.45*under), sun=clamp(dot(N,uSun)*.72+.28,0.,1.);
  vec3 col=smoke*(uAmb*ao*mix(.42,.95,up)+uSunC*sun*sun*mix(.45,1.,ao)*(1.-.75*under)); col=mix(col,vec3(0.),smoothstep(.04,.36,heat)*.95)+fire(heat)*(.72+.5*crease)*(.8+.35*dot(N,V));
  float al=mix(smoothstep(0.,.4,rim+(h-.62)*.9+.06),1.,max((1.-cap)*(1.-smoothstep(.12,.3,vI.z)),clamp((vF.x-1.6)*4.,0.,1.))); if(vF.z<1.) al*=smoothstep(0.,.45,vF.z*1.45-(1.-h)*.45-.1*vI.z); if(al<.02) discard;
  gl_FragColor=vec4(col,al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

interface Puff { on: boolean; t: number; x: number; y: number; z: number; /** 1 = 1.5 m. */ s: number; /** How high over its foot it went off. */ up: number; /** Nothing under it: no skirt. */ air: boolean; seed: number; tw: number; d: number }

export class Nukelets {
  readonly mesh: THREE.Mesh; private list: Puff[] = Array.from({ length: SLOTS }, () => ({ on: false, t: 0, x: 0, y: 0, z: 0, s: 1, up: 0, air: false, seed: 0, tw: 0, d: 0 })); private order = [...this.list];
  private geo = new THREE.InstancedBufferGeometry(); private at: THREE.InstancedBufferAttribute[];
  constructor(private big: Nukes, amb: { value: THREE.Color }) {
    const g = grid([[0, 14, 14, false], [1, 28, 24, true]]); this.geo.setAttribute('position', g.attributes.position!); this.geo.setIndex(g.index); this.geo.instanceCount = 1;
    this.at = ['iPos', 'iCap', 'iStem', 'iFire'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(SLOTS * 4), 4); a.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(n, a); return a; }); (this.at[0]!.array as Float32Array)[1] = -900;
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ uniforms: { uRel: { value: big.relief }, uAmb: amb, uSun: big.sun, uSunC: big.sunC }, vertexShader: VS, fragmentShader: FS, transparent: true })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false;
  }

  pop(c: Ctx, p: { x: number; y: number; z: number }, R: number) {
    const s = R / R0, sp = c.sp, g = c.ground(p.x, p.y + 0.25, p.z) ?? (p.y < 0.2 ? 0 : null) /* over the fence the floor is only painted on */, air = g === null || p.y - g > 2.2 * s, y = air ? p.y - 0.35 * s : g, { x, z } = p, k = Math.max(0.5, c.q);
    // Six barrels at one spot are one cloud, and a new one where an old one stands takes its place: the flash covers the swap.
    const slots = Math.round(SLOTS * (c.q < 0.5 ? 0.45 : c.q < 0.8 ? 0.7 : 1)); let e: Puff | null = null, twin = false;
    for (const q of this.list) if (q.on && Math.hypot(q.x - x, q.y - y, q.z - z) < 0.45 * s) { e = q; twin = q.t < 0.12; }
    if (!e) { e = this.list[0]!; for (let i = 0; i < slots; i++) { const q = this.list[i]!; if (!q.on) { e = q; break; } if (q.t > e.t) e = q; } }
    if (!twin) { Object.assign(e, { on: true, t: 0, x, y, z, s: s * rand(0.95, 1.04), up: Math.max(0, p.y - y), air, seed: rand(1), tw: 0.5 }); this.big.readSun(); }
    // A pop of light, a ring you could step over, and a skirt of dust.
    sp.emit(ST.flashStar, x, p.y + 0.1 * s, z, 0, 0, 0, 0.09, 1.15 * s, 1, 0.9, 0.7); sp.emit(ST.glow, x, p.y + 0.2 * s, z, 0, 0, 0, 0.3, 1.9 * s, 1.5, 0.9, 0.4); c.light(x, p.y + 0.7 * s, z, 1, 0.68, 0.34, 70 * s, 13 * s, 0.4); if (twin) return;
    if (!air) {
      sp.emit(ST.nukeRing, x, y + 0.05, z, 0, 0, 0, 0.42, 1.9 * s, 1.5, 1.15, 0.7); c.de.add(x, y, z, 0, 1, 0, 0.75 * s, 14, SPR.scorch, 0.02, 0.016, 0.013, true);
      for (let i = 0, n = c.n(14); i < n; i++) { const a = (i / n) * TAU + rand(0.3), v = s * rand(4, 6), t = rand(0.8, 1.1); sp.emit(ST.nukeWall, x + Math.cos(a) * 0.15, y + rand(0.05, 0.12), z + Math.sin(a) * 0.15, Math.cos(a) * v, rand(0.05, 0.3), Math.sin(a) * v, rand(0.7, 1.2), s * rand(0.13, 0.21), 0.6 * t, 0.49 * t, 0.37 * t); }
      for (let i = 0, n = c.n(7); i < n; i++) { const a = rand(TAU), r = s * rand(0.2, 0.42), t = rand(0.8, 1.05); sp.emit(ST.nukeBase, x + Math.cos(a) * r, y + 0.07, z + Math.sin(a) * r, Math.cos(a) * 0.25, 0.05, Math.sin(a) * 0.25, rand(1.6, 2.8), s * rand(0.14, 0.24), 0.38 * t, 0.29 * t, 0.22 * t, rand(0.1, 0.3)); }
    }
    spray(sp, ST.sparkBig, Math.round(9 * k), x, p.y + 0.05, z, 4, 9, 0.25, 0.6, 0.014, 0.026, 1, 1, 1, 0.6); spray(sp, ST.ember, Math.round(6 * k), x, p.y + 0.3 * s, z, 0.5, 2.2, 0.8, 1.8, 0.012, 0.024, 1, 1, 1, 0.7);
  }

  update(c: Ctx, dt: number, warm: boolean) {
    for (const e of this.list) if (e.on) { if ((e.t += dt) >= LIFE) { e.on = false; continue; } e.d = (e.x - c.cam.x) ** 2 + (e.z - c.cam.z) ** 2; if (e.t < 2.8 && (e.tw -= dt) < 0) { e.tw = 0.3 / Math.max(0.5, c.q); const a = rand(TAU), r = track(T_CAP, e.t, 2) * e.s; c.sp.emit(e.t < 1.2 ? ST.nukeWispHot : ST.nukeWisp, e.x + Math.cos(a) * r, e.y + track(T_CAP, e.t, 1) * e.s, e.z + Math.sin(a) * r, Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12, rand(0.7, 1.2), 0.13 * e.s, 0.36, 0.28, 0.24); } }
    // The far ones first, because their edges are soft.
    this.order.sort((a, b) => (a.on && b.on ? b.d - a.d : +b.on - +a.on)); let n = 0; const [P, C, S, F] = this.at.map((a) => a.array as Float32Array) as [Float32Array, Float32Array, Float32Array, Float32Array];
    for (const e of this.order) {
      if (!e.on) break; const { t, s } = e, o = n++ * 4, w = track(T_STEM, t, 1) * s, H = track(T_CAP, t, 1) * s, Rc = track(T_CAP, t, 2) * s;
      P[o] = e.x; P[o + 1] = e.y; P[o + 2] = e.z; P[o + 3] = e.seed; C[o] = H + Math.max(0, e.up - H) * (1 - smooth(t / 0.9)); C[o + 1] = Rc; C[o + 2] = track(T_CAP, t, 3) * s; C[o + 3] = track(T_CAP, t, 4) * s;
      S[o] = w; S[o + 1] = e.air ? w * 0.5 : track(T_STEM, t, 2) * s; S[o + 2] = lerp(w, track(T_STEM, t, 3) * s, clamp(t / 0.4)); S[o + 3] = e.air ? 0 : 1; F[o] = track(T_HEAT, t, 1); F[o + 1] = track(T_HEAT, t, 2); F[o + 2] = t; F[o + 3] = 1 - clamp((t - FADE) / (LIFE - FADE));
    }
    this.mesh.visible = n > 0 || warm; this.geo.instanceCount = Math.max(1, n); if (n) for (const a of this.at) a.needsUpdate = true; else P[1] = -900;
  }
  clear() { for (const e of this.list) e.on = false; this.mesh.visible = false; (this.at[0]!.array as Float32Array)[1] = -900; this.at[0]!.needsUpdate = true; }
}
