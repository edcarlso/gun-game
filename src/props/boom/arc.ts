import * as THREE from 'three';
import type { WorldApi } from '../../core/types';
import { mats } from '../../core/mats';
import { rand } from '../../core/math';

const LINKS = 14, POOL = 12, SIDES = 3;
interface Bolt { m: THREE.Mesh; pos: Float32Array; col: Float32Array; gen: number }
const pool: Bolt[] = []; let next = 0;
function take(): Bolt {
  const i = next++ % POOL; let b = pool[i];
  if (!b) {
    const pos = new Float32Array(LINKS * SIDES * 6 * 3), col = new Float32Array(pos.length), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.Mesh(g, mats.glow); m.frustumCulled = false; m.renderOrder = 3; b = pool[i] = { m, pos, col, gen: 0 };
  }
  return b;
}
const d = new THREE.Vector3(), u = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Vector3(), c = new THREE.Vector3(), hue = new THREE.Color();
const SX = [0, 0.866, -0.866, 0], SY = [1, -0.5, -0.5, 1];
/** One frame-long jagged lightning bolt: a thin glowing prism chain from a small shared pool. */
export function arc(w: WorldApi, a: THREE.Vector3, b: THREE.Vector3, color = 0x8fe0ff, width = 0.035, life = 0.13) {
  const o = take(), len = a.distanceTo(b); d.subVectors(b, a).normalize(); u.set(0, 1, 0); if (Math.abs(d.y) > 0.9) u.set(1, 0, 0); s.crossVectors(d, u).normalize(); u.crossVectors(s, d);
  hue.set(color).multiplyScalar(1.8); const j = Math.min(0.42, len * 0.09); q.copy(a); let k = 0, r0 = width * 1.3;
  for (let i = 1; i <= LINKS; i++) {
    const end = i === LINKS, r1 = end ? width * 0.4 : width * rand(0.5, 1.3); c.lerpVectors(a, b, i / LINKS); if (!end) c.addScaledVector(s, rand(-j, j)).addScaledVector(u, rand(-j, j));
    const put = (p: THREE.Vector3, r: number, n: number) => { o.pos[k] = p.x + (s.x * SX[n]! + u.x * SY[n]!) * r; o.pos[k + 1] = p.y + (s.y * SX[n]! + u.y * SY[n]!) * r; o.pos[k + 2] = p.z + (s.z * SX[n]! + u.z * SY[n]!) * r; o.col[k] = hue.r + 0.3; o.col[k + 1] = hue.g + 0.3; o.col[k + 2] = hue.b + 0.3; k += 3; };
    for (let n = 0; n < SIDES; n++) { put(q, r0, n); put(c, r1, n); put(c, r1, n + 1); put(q, r0, n); put(c, r1, n + 1); put(q, r0, n + 1); }
    q.copy(c); r0 = r1;
  }
  o.m.geometry.attributes.position!.needsUpdate = true; o.m.geometry.attributes.color!.needsUpdate = true; o.m.visible = true; w.scene.add(o.m);
  const gen = ++o.gen; w.after(life, () => { if (o.gen === gen) o.m.removeFromParent(); });
}
