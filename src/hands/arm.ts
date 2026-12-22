import * as THREE from 'three';
import { clamp } from '../core/math';
import { armMaterials, B, buildArmGeometry, FINGERS, FOREARM, THUMB, UPPERARM, WRIST } from './handmesh';
import { POSE_LEN, POSES, type Pose } from './poses';

const _w = new THREE.Vector3(), _s = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _u = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _pole = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
let geoCache: { r: THREE.BufferGeometry; l: THREE.BufferGeometry } | null = null;

/** One first-person arm: a single skinned mesh, posed by a palm transform plus a finger pose. Lives in viewmodel space. */
export class Arm {
  readonly mesh: THREE.SkinnedMesh; readonly bones: THREE.Bone[] = []; readonly hand: THREE.Bone;
  readonly pose: Pose = new Float32Array(POSE_LEN);
  /** Shoulder, camera space. */
  readonly shoulder = new THREE.Vector3(); readonly pole = new THREE.Vector3();
  readonly s: 1 | -1;

  constructor(side: 'right' | 'left') {
    const s = (this.s = side === 'right' ? 1 : -1); geoCache ??= { r: buildArmGeometry(1), l: buildArmGeometry(-1) };
    for (let i = 0; i < B.count; i++) this.bones.push(new THREE.Bone());
    const [hand, fore, upper] = this.bones as [THREE.Bone, THREE.Bone, THREE.Bone]; this.hand = hand;
    FINGERS.forEach((f, i) => { let p: THREE.Bone = hand; for (let j = 0; j < 3; j++) { const b = this.bones[B.finger(i, j)]!; if (j) b.position.set(0, 0, -f.len[j - 1]!); else b.position.set(f.base[0] * s, f.base[1], f.base[2]); p.add(b); p = b; } });
    for (let j = 0; j < 3; j++) { const b = this.bones[B.thumb(j)]!; (j ? this.bones[B.thumb(j - 1)]! : hand).add(b); if (j) b.position.set(0, 0, -THUMB.len[j - 1]!); else b.position.set(THUMB.base[0] * s, THUMB.base[1], THUMB.base[2]); }
    this.thumbBind(s);
    // Finger bones bind with zero rotation; thumb bones bind along their modelled directions.
    this.mesh = new THREE.SkinnedMesh(s > 0 ? geoCache.r : geoCache.l, armMaterials); this.mesh.frustumCulled = false; this.mesh.name = `arm_${side}`;
    this.mesh.add(hand, fore, upper); this.mesh.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(this.bones), new THREE.Matrix4());
    this.shoulder.set(0.21 * s, -0.3, 0.1); this.pole.set(0.55 * s, -1, 0.15); this.pose.set(POSES.open); this.applyPose();
  }
  private thumbBind(s: number) { this.setThumb([...THUMB.bind, ...THUMB.bind, ...THUMB.bind], 0, s); }
  private setThumb(d: ArrayLike<number>, o: number, s: number) {
    _q2.identity(); // accumulated rotation in hand space
    for (let j = 0; j < 3; j++) {
      _a.set(d[o + j * 3]! * s, d[o + j * 3 + 1]!, d[o + j * 3 + 2]!).normalize(); _b.set(0, 0, -1).applyQuaternion(_q2); _q.setFromUnitVectors(_b, _a); // world delta
      const b = this.bones[B.thumb(j)]!; b.quaternion.copy(_q2).invert().multiply(_q).multiply(_q2); _q2.premultiply(_q);
    }
  }
  applyPose() {
    const p = this.pose, s = this.s;
    for (let f = 0; f < 4; f++) for (let j = 0; j < 3; j++) { const b = this.bones[B.finger(f, j)]!; b.rotation.set(j ? 0 : p[f * 4 + 3]!, p[f * 4 + j]! * s, 0, 'XYZ'); }
    this.setThumb(p, 16, s);
  }
  /** Palm transform in viewmodel space; solves elbow and shoulder. */
  place(pos: THREE.Vector3, quat: THREE.Quaternion) {
    const s = this.s; this.hand.position.copy(pos); this.hand.quaternion.copy(quat);
    _w.set(WRIST[0] * s, WRIST[1], WRIST[2]).applyQuaternion(quat).add(pos); _s.copy(this.shoulder);
    // Reaching up in front of the face: come from below rather than across the view.
    if (_s.y < 0 && this.pole.y <= 0.2) { const k = clamp((_w.y + 0.16) / 0.2); _s.y -= 0.42 * k; _s.z -= 0.16 * k + clamp(_w.y - 0.02, 0, 0.3); _s.x += s * clamp(_w.y - 0.02, 0, 0.3) * 0.7; }
    _d.subVectors(_w, _s); let L = _d.length(), lean = 0;
    const max = (FOREARM + UPPERARM) * 0.985; if (L > max) { lean = L - max; _s.addScaledVector(_d, (L - max) / L); _d.subVectors(_w, _s); L = max; } // lean the shoulder in rather than stretch
    const min = Math.abs(UPPERARM - FOREARM) + 0.09; if (L < min) { _s.addScaledVector(_d.normalize(), -(min - L)); _d.subVectors(_w, _s); L = min; }
    _d.divideScalar(L); const a = (UPPERARM * UPPERARM - FOREARM * FOREARM + L * L) / (2 * L), h = Math.sqrt(Math.max(0, UPPERARM * UPPERARM - a * a));
    // Bias the elbow away from where the hand points so the wrist stays relaxed.
    _u.set(0, 0, 1).applyQuaternion(quat); if (this.pole.y <= 0.2) { _u.y = Math.min(_u.y, 0.05); if (_u.x * s < 0) _u.x *= 0.3; } _pole.copy(this.pole).normalize().addScaledVector(_u, 0.8); _pole.addScaledVector(_d, -_pole.dot(_d)); if (_pole.lengthSq() < 1e-6) _pole.set(s, -1, 0); _pole.normalize();
    _e.copy(_s).addScaledVector(_d, a).addScaledVector(_pole, h);
    const fore = this.bones[B.fore]!, up = this.bones[B.upper]!;
    fore.position.copy(_w); _z.subVectors(_e, _w).normalize(); _y.set(0, 1, 0).applyQuaternion(quat); this.basis(fore, _z, _y);
    up.position.copy(_e); _z.subVectors(_s, _e).normalize(); _y.set(0, 1, 0).applyQuaternion(fore.quaternion); this.basis(up, _z, _y); up.scale.z = 1.5 + lean / UPPERARM; // sleeve runs on past the shoulder so its open end never shows
  }
  private basis(b: THREE.Object3D, z: THREE.Vector3, y: THREE.Vector3) {
    y.addScaledVector(z, -y.dot(z)); if (y.lengthSq() < 1e-5) y.set(1, 0, 0).addScaledVector(z, -z.x); y.normalize(); _x.crossVectors(y, z); b.quaternion.setFromRotationMatrix(_m.makeBasis(_x, y, z));
  }
  /** Fingertip of finger f (0 index .. 3 pinky) in hand space for a given curl, used to fit trigger fingers. */
  static tip(f: number, mcp: number, pip: number, dip: number, spread: number, s: number, out: THREE.Vector3) {
    const d = FINGERS[f]!; let x = 0, z = 0, a = mcp; x -= Math.sin(a) * d.len[0]; z -= Math.cos(a) * d.len[0]; a += pip; x -= Math.sin(a) * d.len[1]; z -= Math.cos(a) * d.len[1]; a += dip; const l = d.len[2] - 0.005; x -= Math.sin(a) * l; z -= Math.cos(a) * l;
    return out.set(x, 0, z).applyAxisAngle(_x.set(1, 0, 0), spread).add(_a.set(...d.base)).multiply(_b.set(s, 1, 1));
  }
}
export const lerpPose = (out: Pose, a: Pose, b: Pose, t: number) => { t = clamp(t); for (let i = 0; i < POSE_LEN; i++) out[i] = a[i]! + (b[i]! - a[i]!) * t; };
