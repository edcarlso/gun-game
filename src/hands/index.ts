import * as THREE from 'three';
import type { AudioApi, BuiltGun, StanceId, ViewModelApi } from '../core/types';
export function createViewModel(audio: AudioApi): ViewModelApi {
  const object = new THREE.Group(); let gun: BuiltGun | null = null, stance: StanceId = 'classic', k = 0, aim = 0, busy = 0, fin: (() => void) | null = null;
  return { object, get stance() { return stance; }, get aim01() { return aim; }, get busy() { return busy > 0; },
    equip(r, _l, s) { object.clear(); gun = r; object.add(r.root); stance = s; }, setStance(s) { stance = s; }, stancesFor: () => ['classic'], stanceName: (s) => s,
    kick(_h, s) { k += s * 0.03; }, reload(w, _s, loaded, done) { busy = 1; fin = () => { w.forEach(loaded); done(); }; return 'STUB RELOAD'; }, rack() {}, cancel() { busy = 0; fin = null; }, flourish: () => 'STUB',
    update(f) { aim += ((f.aim ? 1 : 0) - aim) * Math.min(1, f.dt * 12); k *= Math.exp(-12 * f.dt); if (busy > 0 && (busy -= f.dt) <= 0) { const x = fin; fin = null; x?.(); } gun?.root.position.set(0.16 * (1 - aim), -0.16 + aim * 0.08, -0.45 + k); } };
}
