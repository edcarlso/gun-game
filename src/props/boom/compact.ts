import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mats } from '../../core/mats';
import { fuse, FUSED, fusible } from '../smash/fuse';

// ───────────────────────── decal sheets ─────────────────────────
interface Sheet { mat: THREE.Material; at: Map<THREE.Texture, [u: number, v: number, w: number, h: number]> }
const sheets = new Map<string, Sheet>();
/** Packs a prop's decals into one texture. Cached, so variants with the same decals share it. */
const img = (t: THREE.Texture) => t.image as HTMLCanvasElement;
function sheet(from: THREE.MeshStandardMaterial[]): Sheet {
  const tex = [...new Set(from.map((m) => m.map!))].sort((a, b) => img(b).height - img(a).height || a.id - b.id), key = from[0]!.type + tex.map((t) => t.id).join(); const hit = sheets.get(key); if (hit) return hit;
  const area = tex.reduce((n, t) => n + (img(t).width + 8) * (img(t).height + 8), 0), W = Math.max(...tex.map((t) => img(t).width + 8), area > 1024 * 1024 ? 2048 : area > 512 * 512 ? 1040 : 520), pos: [number, number][] = [];
  let x = 0, y = 0, row = 0; for (const t of tex) { const w = img(t).width + 8, h = img(t).height + 8; if (x + w > W) { x = 0; y += row; row = 0; } pos.push([x + 4, y + 4]); x += w; row = Math.max(row, h); }
  const H = y + row, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, at: Sheet['at'] = new Map();
  tex.forEach((t, i) => { const [px, py] = pos[i]!, { width: w, height: h } = img(t); g.drawImage(img(t), px - 3, py - 3, w + 6, h + 6); g.clearRect(px, py, w, h); g.drawImage(img(t), px, py); at.set(t, [px / W, 1 - (py + h) / H, w / W, h / H]); });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.userData.shared = true;
  const mat = from[0]!.clone(); mat.map = map; mat.userData.shared = true; const s = { mat, at }; sheets.set(key, s); return s;
}

const _i = new THREE.Matrix4(), _m = new THREE.Matrix4();
function bake(m: THREE.Mesh, inv: THREE.Matrix4, attrs: readonly string[]) {
  const src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, g = new THREE.BufferGeometry(); for (const a of attrs) g.setAttribute(a, src.attributes[a]!.clone());
  return g.applyMatrix4(_m.multiplyMatrices(inv, m.matrixWorld));
}
/**
 * Collapse everything in a model that never moves on its own. Named objects (turret, rotor, door...) are what behaviour code
 * animates or detaches: each stays its own object and is collapsed separately.
 */
export function compact<T extends THREE.Object3D>(root: T): T {
  root.updateMatrixWorld(true); const scopes: THREE.Object3D[] = [root]; root.traverse((o) => { if (o !== root && o.name) scopes.push(o); });
  const jobs = scopes.map((sc) => { const all: THREE.Mesh[] = [], walk = (o: THREE.Object3D) => { for (const c of o.children) { if (c.name) continue; if ((c as THREE.Mesh).isMesh) all.push(c as THREE.Mesh); walk(c); } }; walk(sc); return { sc, all }; });
  for (const { sc, all } of jobs) {
    if (!all.length) continue; _i.copy(sc.matrixWorld).invert();
    const by = { solid: [] as THREE.Mesh[], glass: [] as THREE.Mesh[], sign: [] as THREE.Mesh[], neon: [] as THREE.Mesh[] };
    for (const m of all) {
      const k = m.material as THREE.MeshStandardMaterial; if (m.children.some((c) => c.name) || Array.isArray(m.material)) continue;
      if (fusible(k)) by.solid.push(m); else if (k === mats.glass) by.glass.push(m); else if (k.userData.shared && k.map?.image instanceof HTMLCanvasElement) (k.isMeshStandardMaterial ? by.sign : by.neon).push(m);
    }
    const put = (from: THREE.Mesh[], geos: THREE.BufferGeometry[], mat: THREE.Material) => {
      const o = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos)! : geos[0]!, mat); o.castShadow = from.some((m) => m.castShadow); o.receiveShadow = from.some((m) => m.receiveShadow); o.renderOrder = from[0]!.renderOrder;
      for (const m of from) m.removeFromParent(); sc.add(o);
    };
    if (by.solid.length) put(by.solid, [fuse(by.solid.map((m) => ({ mat: m.material as THREE.Material, geo: bake(m, _i, ['position', 'normal', 'color']) })))], FUSED);
    if (by.glass.length > 1) put(by.glass, by.glass.map((m) => bake(m, _i, ['position', 'normal', 'color'])), mats.glass);
    for (const e of [by.sign, by.neon]) if (e.length > 1) {
      const s = sheet(e.map((m) => m.material as THREE.MeshStandardMaterial));
      put(e, e.map((m) => { const g = bake(m, _i, ['position', 'normal', 'uv']), uv = g.attributes.uv!, [u, v, w, h] = s.at.get((m.material as THREE.MeshStandardMaterial).map!)!; for (let i = 0; i < uv.count; i++) uv.setXY(i, u + uv.getX(i) * w, v + uv.getY(i) * h); return g; }), s.mat);
    }
  }
  return root;
}
