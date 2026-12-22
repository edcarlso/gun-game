import type * as THREE from 'three';
import type { FxApi } from '../core/types';
/** `host` is re-parented into each level's scene by the game. `view` is the viewmodel scene. */
export function createFx(host: THREE.Scene, view: THREE.Scene): FxApi {
  const n = () => {}, h = () => ({ stop: n, move: n });
  return { muzzleFlash: n, tracer: n, beam: n, casing: n, impact: n, explosion: n, shatter: n, burst: n, flame: n, smoke: n, fire: h, jet: h, laser: n, light: n, update: n, setQuality: n, clear: n };
}
