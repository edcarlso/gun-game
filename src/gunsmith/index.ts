import * as THREE from 'three';
import type { GameApi, GunsmithApi } from '../core/types';
export function createGunsmith(root: HTMLElement, game: GameApi): GunsmithApi {
  const n = () => {}; return { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), open: n, close: n, update: n, resize: n };
}
