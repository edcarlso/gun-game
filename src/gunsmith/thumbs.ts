import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { PartId } from '../core/catalog';
import type { GunBuild } from '../core/types';
import { buildGun, getPart } from '../guns';
import { partCtx } from '../guns/finishes';

const W = 232, H = 136, IDLE_MS = 5000, MAX = 220;
/** Which way each part looks best. [yaw, pitch] of the camera around it. */
const VIEW: Partial<Record<PartId, [number, number]>> = { grip_vertical: [0.6, 0.25], fuzzy_dice: [-0.9, 0.15], rubber_duck: [-0.75, 0.2], cup_holder: [0.9, 0.35], flag: [0.15, 0.1], eagle: [0.95, 0.12], flag_usa: [-1.15, 0.08], apple_pie: [-0.8, 0.42], mount_hydra: [0.95, 0.4], mount_t: [0.95, 0.4], mount_y: [0.95, 0.4], bipod: [1, 0.2], mag_belt_box: [0.6, 0.3], tracers: [2.55, 0.8], scope_huge: [0.7, 0.2], scope_thermal: [0.7, 0.25], red_dot: [0.8, 0.25] };

type Job = { key: string; make: () => { o: THREE.Object3D; free: () => void; yaw: number; pitch: number; flip?: boolean } };
/** Renders one picture per idle slot with a throwaway renderer, caches data URLs, then lets the GL context go. */
export class Thumbs {
  private cache = new Map<string, string>(); private waiting = new Map<string, Set<HTMLImageElement>>(); private jobs: Job[] = []; private r: THREE.WebGLRenderer | null = null; private env: THREE.WebGLRenderTarget | null = null; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(20, W / H, 0.02, 60); private pending = 0; private idle = 0; private lights = false;
  part(img: HTMLImageElement, id: PartId) {
    this.want(img, id, () => { const d = getPart(id), b = d.build(partCtx('stock')), v = VIEW[id] ?? (d.weapon ? [0.24, 0.12] : [0.6, 0.25]); return { o: b.group, yaw: v[0]!, pitch: v[1]!, flip: d.kind === 'mag' || d.kind === 'grip' ? d.kind === 'grip' : false, free: () => b.group.traverse((n) => (n as THREE.Mesh).geometry?.dispose()) }; });
  }
  gun(img: HTMLImageElement, b: GunBuild) { this.want(img, `${b.finish}|${JSON.stringify(b.tree)}`, () => { const g = buildGun(b); return { o: g.root, yaw: 0.34, pitch: 0.16, free: () => g.dispose() }; }); }
  private want(img: HTMLImageElement, key: string, make: Job['make']) {
    const hit = this.cache.get(key); if (hit) { img.src = hit; return; } img.classList.add('wait');
    let s = this.waiting.get(key); if (!s) { this.waiting.set(key, (s = new Set())); this.jobs.push({ key, make }); } s.add(img); this.kick();
  }
  private kick() { if (this.pending) return; this.pending = window.setTimeout(() => { this.pending = 0; const ric = window.requestIdleCallback; if (ric) ric(() => this.work(), { timeout: 250 }); else requestAnimationFrame(() => this.work()); }, 24); }
  /** Draw the next picture. Exposed so tests can drain the queue. */
  work(): boolean {
    let j: Job | undefined; while ((j = this.jobs.shift())) { const s = this.waiting.get(j.key); if (s && [...s].some((i) => i.isConnected)) break; this.waiting.delete(j.key); }
    if (!j) return false; const imgs = this.waiting.get(j.key)!; this.waiting.delete(j.key);
    try { const url = this.render(j); if (this.cache.size > MAX) this.cache.delete(this.cache.keys().next().value!); this.cache.set(j.key, url); for (const i of imgs) { i.src = url; i.classList.remove('wait'); } } catch (e) { console.warn('thumb failed', j.key, e); }
    clearTimeout(this.idle); if (this.jobs.length) this.kick(); else this.idle = window.setTimeout(() => this.free(), IDLE_MS); return true;
  }
  private render(j: Job) {
    if (!this.r) {
      this.r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); this.r.setPixelRatio(1); this.r.setSize(W, H, false); this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.25; this.r.setClearColor(0, 0);
      const p = new THREE.PMREMGenerator(this.r), room = new RoomEnvironment(); this.env = p.fromScene(room, 0.03); room.dispose(); p.dispose(); this.scene.environment = this.env.texture; this.scene.environmentIntensity = 0.95;
      if (!this.lights) { this.lights = true; const k = new THREE.DirectionalLight(0xffe6c4, 2.6), r = new THREE.DirectionalLight(0xff7a3a, 1.6); k.position.set(-2, 3, 2); r.position.set(2, 0.5, -2); this.scene.add(k, r); }
    }
    const m = j.make(), holder = new THREE.Group(); if (m.flip) m.o.rotation.z = Math.PI; holder.add(m.o); this.scene.add(holder);
    // Same handedness as the bench: muzzle to the left, camera on the gun's left side.
    holder.rotation.y = Math.PI / 2 + m.yaw; holder.updateMatrixWorld(true); const cam = this.cam, box = new THREE.Box3(); cam.position.set(0, Math.sin(m.pitch), Math.cos(m.pitch)); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true); const q = cam.quaternion.clone().invert(), v = new THREE.Vector3();
    // Fit to the projected silhouette rather than the box diagonal, so long guns fill the card.
    holder.traverseVisible((n) => { const g = n as THREE.Mesh; if (!g.isMesh) return; const p = g.geometry.attributes.position!, st = Math.max(1, Math.floor(p.count / 400)); for (let i = 0; i < p.count; i += st) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(g.matrixWorld).applyQuaternion(q)); });
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), t = Math.tan((cam.fov * Math.PI) / 360), D = Math.max(s.y / 2 / t, s.x / 2 / (t * cam.aspect)) * 1.12 + s.z / 2; cam.position.copy(c.clone().add(new THREE.Vector3(0, 0, D)).applyQuaternion(cam.quaternion)); cam.near = D * 0.05; cam.far = D * 4; cam.updateProjectionMatrix();
    this.r.render(this.scene, cam); const url = this.r.domElement.toDataURL('image/png'); holder.removeFromParent(); m.free(); return url;
  }
  free() { clearTimeout(this.idle); if (!this.r) return; this.env?.dispose(); this.env = null; this.scene.environment = null; this.r.dispose(); this.r.forceContextLoss(); this.r = null; }
  stop() { this.jobs.length = 0; this.waiting.clear(); this.free(); }
}
