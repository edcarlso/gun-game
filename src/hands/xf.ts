import * as THREE from 'three';

/** Rigid transform. */
export class X {
  p = new THREE.Vector3(); q = new THREE.Quaternion();
  constructor(p?: readonly number[] | THREE.Vector3, q?: THREE.Quaternion) { if (p) { if (p instanceof THREE.Vector3) this.p.copy(p); else this.p.set(p[0]!, p[1]!, p[2]!); } if (q) this.q.copy(q); }
  copy(o: X) { this.p.copy(o.p); this.q.copy(o.q); return this; }
  clone() { return new X().copy(this); }
  /** this = a * b */
  mul(a: X, b: X) { _v.copy(b.p).applyQuaternion(a.q).add(a.p); _r.copy(a.q).multiply(b.q); this.p.copy(_v); this.q.copy(_r); return this; }
  invert() { this.q.invert(); this.p.negate().applyQuaternion(this.q); return this; }
  mix(a: X, b: X, t: number) { this.p.lerpVectors(a.p, b.p, t); _r.copy(a.q).slerp(b.q, t); this.q.copy(_r); return this; }
  from(m: THREE.Matrix4) { m.decompose(this.p, this.q, _v); return this; }
  world(o: THREE.Object3D) { o.updateWorldMatrix(true, false); return this.from(o.matrixWorld); }
  to(o: THREE.Object3D) { o.position.copy(this.p); o.quaternion.copy(this.q); }
}
const _v = new THREE.Vector3(), _r = new THREE.Quaternion(), _m = new THREE.Matrix4(), _e = new THREE.Euler(), _px = new THREE.Vector3(), _py = new THREE.Vector3(), _pz = new THREE.Vector3();

/** Pitch (+ = muzzle up), yaw (+ = left), roll (+ = top leans left). */
export const rot = (pitch = 0, yaw = 0, roll = 0, out = new THREE.Quaternion()) => out.setFromEuler(_e.set(pitch, yaw, roll, 'YXZ'));
/** Hand orientation from "where the fingers point" and "where the palm faces". s = +1 right hand, -1 left. */
export function handQ(s: number, fingers: readonly number[], palm: readonly number[], out = new THREE.Quaternion()) {
  _pz.set(-fingers[0]!, -fingers[1]!, -fingers[2]!).normalize(); _px.set(palm[0]! * -s, palm[1]! * -s, palm[2]! * -s); _px.addScaledVector(_pz, -_px.dot(_pz)).normalize(); _py.crossVectors(_pz, _px);
  return out.setFromRotationMatrix(_m.makeBasis(_px, _py, _pz));
}
