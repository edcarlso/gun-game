import * as THREE from 'three';
import type { BuiltGun, GunBuild } from '../core/types';
import { getPart } from './index';
import { partCtx } from './finishes';
/** STUB: root weapon only. Real version walks the tree. */
export function buildGun(b: GunBuild): BuiltGun {
  const def = getPart(b.tree.part), built = def.build(partCtx(b.finish)), root = new THREE.Group(); root.add(built.group);
  const eye = new THREE.Object3D(); eye.position.set(0, 0.08, 0.2); root.add(eye); const n = () => {};
  return { root, build: b, weapons: [{ path: '', def, stats: def.weapon!, built, group: built.group, suppressed: false, loudness: 1, busy: false }], optics: [{ path: '', eye, zoom: 1.25 }], lasers: [], sockets: [], bounds: new THREE.Box3().setFromObject(root), weight: def.weight, size: def.size ?? 'handgun', cycle: n, setSpin: n, setAmmo: n, update: n, dispose: n };
}
