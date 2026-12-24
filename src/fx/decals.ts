import * as THREE from 'three';
import { rand } from '../core/math';
import { ATLAS_UV } from './atlas';

const CAP = 220;
const _q = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1), _t = new THREE.Vector3(), _b = new THREE.Vector3(), _z2 = new THREE.Vector3();

/** Ring buffer of surface marks. Fading runs on the GPU, so an idle decal costs no CPU. */
export class Decals {
  mesh: THREE.Mesh; private i = 0; private n = 0; private time = 0; private dirty = false;
  private pos = new Float32Array(CAP * 4); private tan = new Float32Array(CAP * 4); private bit = new Float32Array(CAP * 4); private col = new Float32Array(CAP * 4);
  private geo = new THREE.InstancedBufferGeometry(); private attrs: THREE.InstancedBufferAttribute[];
  readonly uniforms;
  constructor(map: THREE.Texture) {
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.attrs = ([['dp', this.pos], ['dt', this.tan], ['db', this.bit], ['dc', this.col]] as const).map(([n, a]) => { const at = new THREE.InstancedBufferAttribute(a, 4); this.geo.setAttribute(n, at); return at; });
    this.uniforms = { map: { value: map }, uAmb: { value: new THREE.Color(1, 1, 1) }, uT: { value: 0 } };
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide, forceSinglePass: true,
      vertexShader: `attribute vec4 dp,dt,db,dc; uniform float uT; varying vec2 vUv; varying vec4 vC; ${ATLAS_UV}
        void main(){ float age=uT-dt.w, k=clamp(age*30.,0.,1.); vC=vec4(dc.rgb,fract(dc.w)*(1.-smoothstep(db.w-1.,db.w,age))); vUv=atlasUv(floor(dc.w),position.xy*.5+.5);
          vec3 p=dp.xyz+(dt.xyz*position.x+db.xyz*position.y)*dp.w*(.6+.4*k); gl_Position=age>db.w||age<0.?vec4(0.,0.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 uAmb; varying vec2 vUv; varying vec4 vC;
        void main(){ vec4 t=texture2D(map,vUv); float a=t.r*vC.a; if(a<.01) discard; bool paint=vC.r>1.5; vec3 b=paint?vC.rgb-2.:vC.rgb;
          gl_FragColor=vec4((paint?b*(.85+t.g*2.):b*t.g+.012)*uAmb,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.a=a; }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.visible = false; this.clear();
  }
  /** paint=true fills the whole mark with colour; otherwise colour is only the lit rim around a dark hole. */
  add(x: number, y: number, z: number, nx: number, ny: number, nz: number, size: number, life: number, spr: number, r: number, g: number, b: number, paint = false, spin = true, alpha = 0.95, delay = 0) {
    const o = this.i * 4; this.i = (this.i + 1) % CAP; this.n = Math.min(CAP, this.n + 1);
    _q.setFromUnitVectors(_z, _b.set(nx, ny, nz)); const a = spin ? rand(6.283) : rand(-0.2, 0.2), c = Math.cos(a), s = Math.sin(a), lift = 0.004 + rand(0.003), k = paint ? 2 : 0;
    this.pos[o] = x + nx * lift; this.pos[o + 1] = y + ny * lift; this.pos[o + 2] = z + nz * lift; this.pos[o + 3] = size;
    _t.set(c, s, 0).applyQuaternion(_q); this.tan[o] = _t.x; this.tan[o + 1] = _t.y; this.tan[o + 2] = _t.z; this.tan[o + 3] = this.time + delay;
    _t.set(-s, c, 0).applyQuaternion(_q); this.bit[o] = _t.x; this.bit[o + 1] = _t.y; this.bit[o + 2] = _t.z; this.bit[o + 3] = life;
    this.col[o] = r + k; this.col[o + 1] = g + k; this.col[o + 2] = b + k; this.col[o + 3] = spr + Math.min(alpha, 0.97); this.dirty = true;
  }
  /** Remove marks left hanging in the air when whatever they were on has gone. Keeps ground marks. */
  erase(x: number, y: number, z: number, r: number) {
    for (let i = 0; i < this.n; i++) { const o = i * 4, dx = this.pos[o]! - x, dy = this.pos[o + 1]! - y, dz = this.pos[o + 2]! - z; if (this.pos[o + 1]! > 0.03 && dx * dx + dy * dy + dz * dz < r * r && this.bit[o + 3]! > 0) { this.bit[o + 3] = 0; this.dirty = true; } }
  }
  /** Marks on something that moves: `f` gets the place and both sides of each one within `r`, and says whether it goes along. */
  carry(x: number, y: number, z: number, r: number, f: (p: THREE.Vector3, u: THREE.Vector3, v: THREE.Vector3) => boolean) {
    for (let i = 0; i < this.n; i++) { const o = i * 4; if (!(this.bit[o + 3]! > 0) || Math.hypot(this.pos[o]! - x, this.pos[o + 1]! - y, this.pos[o + 2]! - z) > r) continue; if (f(_z2.fromArray(this.pos, o), _t.fromArray(this.tan, o), _b.fromArray(this.bit, o))) { _z2.toArray(this.pos, o); _t.toArray(this.tan, o); _b.toArray(this.bit, o); this.dirty = true; } }
  }
  update(dt: number, warm = false) {
    this.time += dt; this.uniforms.uT.value = this.time; this.mesh.visible = this.n > 0 || warm; this.geo.instanceCount = this.n || 1;
    if (this.dirty) { this.dirty = false; for (const a of this.attrs) a.needsUpdate = true; }
  }
  clear() { this.n = this.i = 0; this.mesh.visible = false; }
}
