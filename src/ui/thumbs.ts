import * as THREE from 'three';
import { UNLOCKS, type WeaponId } from '../core/catalog';
import type { BuiltGun, GunBuild } from '../core/types';
import { buildGun, getPart } from '../guns';

/**
 * Gun portraits for the menus. A tiny z-buffer rasteriser draws the real model from the side into a 2D canvas, so custom
 * guns-on-guns get accurate pictures without a second WebGL context (phones drop contexts when they run out).
 */
const W = 400, H = 176, SS = 2, PAD = 12;
export interface GunStats { hurt: number; speed: number; mag: number; kick: number; weight: number; barrels: number }
export interface GunCard { url: string; stats: GunStats }

const cw = W * SS, ch = H * SS;
let zb: Float32Array | null = null, img: ImageData | null = null, big: HTMLCanvasElement, small: HTMLCanvasElement;
const srgb = new Uint8ClampedArray(1025); for (let i = 0; i <= 1024; i++) { const x = i / 1024; srgb[i] = 255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055); }
const enc = (x: number) => srgb[x <= 0 ? 0 : x >= 1 ? 1024 : (x * 1024) | 0]!;

function draw(root: THREE.Object3D): string {
  if (!zb) { zb = new Float32Array(cw * ch); big = document.createElement('canvas'); big.width = cw; big.height = ch; small = document.createElement('canvas'); small.width = W; small.height = H; img = big.getContext('2d')!.createImageData(cw, ch); }
  zb.fill(-1e9); const px = img!.data; px.fill(0); root.updateMatrixWorld(true);
  // Camera on +X looking back at the gun, muzzle to the right, turned a touch so mounted guns separate.
  const view = new THREE.Matrix4().makeRotationX(0.16).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2 + 0.2));
  const meshes: THREE.Mesh[] = []; root.traverseVisible((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry.attributes.position) meshes.push(m); });
  meshes.sort((a, b) => +(a.material as THREE.Material).transparent - +(b.material as THREE.Material).transparent);
  const v = new THREE.Vector3(), mv = new THREE.Matrix4(), nm = new THREE.Matrix3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const sets = meshes.map((m) => {
    const pos = m.geometry.attributes.position!, nor = m.geometry.attributes.normal, col = m.geometry.attributes.color, mat = m.material as THREE.MeshStandardMaterial, n = pos.count, out = new Float32Array(n * 6);
    mv.multiplyMatrices(view, m.matrixWorld); nm.getNormalMatrix(mv); const metal = mat.metalness ?? 0, glow = (mat as unknown as THREE.MeshBasicMaterial).isMeshBasicMaterial, base = mat.color ?? new THREE.Color(1, 1, 1);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mv); const o = i * 6; out[o] = v.x; out[o + 1] = v.y; out[o + 2] = v.z; if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y;
      let k = 1, s = 0; if (nor && !glow) { v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); if (v.z < 0) v.multiplyScalar(-1); const key = Math.max(0, v.x * -0.35 + v.y * 0.62 + v.z * 0.7), refl = 1 - Math.min(1, Math.abs(v.y - 0.55) * 2.6); k = 0.32 + key * 1.05; s = Math.max(0, refl) * (0.1 + metal * 0.42) + Math.pow(key, 14) * 0.18; }
      const r = (col ? col.getX(i) : 1) * base.r, g = (col ? col.getY(i) : 1) * base.g, b = (col ? col.getZ(i) : 1) * base.b;
      out[o + 3] = r * k * 1.25 + s * (0.35 + r * 0.9) + 0.012; out[o + 4] = g * k * 1.25 + s * (0.35 + g * 0.9) + 0.011; out[o + 5] = b * k * 1.25 + s * (0.35 + b * 0.9) + 0.012;
    }
    return { out, idx: m.geometry.index, n, glass: mat.transparent };
  });
  if (x1 < x0) return '';
  const sc = Math.min((cw - PAD * 2 * SS) / (x1 - x0), (ch - PAD * 2 * SS) / (y1 - y0)), ox = cw / 2 - ((x0 + x1) / 2) * sc, oy = ch / 2 + ((y0 + y1) / 2) * sc;
  for (const { out, idx, n, glass } of sets) {
    const cnt = idx ? idx.count : n;
    for (let t = 0; t + 2 < cnt; t += 3) {
      const a = (idx ? idx.getX(t) : t) * 6, b = (idx ? idx.getX(t + 1) : t + 1) * 6, c = (idx ? idx.getX(t + 2) : t + 2) * 6;
      const ax = out[a]! * sc + ox, ay = oy - out[a + 1]! * sc, bx = out[b]! * sc + ox, by = oy - out[b + 1]! * sc, cx = out[c]! * sc + ox, cy = oy - out[c + 1]! * sc, area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(area) < 1e-4) continue;
      const ia = 1 / area, minX = Math.max(0, Math.floor(Math.min(ax, bx, cx))), maxX = Math.min(cw - 1, Math.ceil(Math.max(ax, bx, cx))), minY = Math.max(0, Math.floor(Math.min(ay, by, cy))), maxY = Math.min(ch - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const pxx = x + 0.5, py = y + 0.5, w1 = ((pxx - ax) * (cy - ay) - (py - ay) * (cx - ax)) * ia, w2 = ((bx - ax) * (py - ay) - (by - ay) * (pxx - ax)) * ia, w0 = 1 - w1 - w2; if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = out[a + 2]! * w0 + out[b + 2]! * w1 + out[c + 2]! * w2, i = y * cw + x; if (z <= zb[i]!) continue; if (!glass) zb[i] = z;
        const p = i * 4, r = enc(out[a + 3]! * w0 + out[b + 3]! * w1 + out[c + 3]! * w2), g = enc(out[a + 4]! * w0 + out[b + 4]! * w1 + out[c + 4]! * w2), bl = enc(out[a + 5]! * w0 + out[b + 5]! * w1 + out[c + 5]! * w2);
        if (glass && px[p + 3]) { px[p] = (px[p]! + r) >> 1; px[p + 1] = (px[p + 1]! + g) >> 1; px[p + 2] = (px[p + 2]! + bl) >> 1; } else { px[p] = r; px[p + 1] = g; px[p + 2] = bl; px[p + 3] = glass ? 150 : 255; }
      }
    }
  }
  big.getContext('2d')!.putImageData(img!, 0, 0); const g = small.getContext('2d')!; g.clearRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, W, H); return small.toDataURL('image/png');
}
function measure(g: BuiltGun): GunStats {
  const s: GunStats = { hurt: 0, speed: 0, mag: 0, kick: 0, weight: g.weight, barrels: g.weapons.length };
  for (const w of g.weapons) { const t = w.stats; s.hurt += t.damage * t.pellets + (t.splash?.damage ?? 0); s.speed += t.rpm; s.mag += t.magSize; s.kick += t.recoil; } return s;
}

const cache = new Map<string, GunCard>(), jobs: { key: string; build: GunBuild; cbs: ((c: GunCard) => void)[] }[] = [];
let timer = 0, held = false;
const keyOf = (b: GunBuild) => JSON.stringify([b.tree, b.finish]);
/** Stop working while a run is on: portraits must never cost a gameplay frame. */
export const holdThumbs = (v: boolean) => { held = v; if (!v) pump(); };
export const peek = (b: GunBuild) => cache.get(keyOf(b));
export function portrait(b: GunBuild, cb: (c: GunCard) => void) {
  const key = keyOf(b), hit = cache.get(key); if (hit) { cb(hit); return; }
  const j = jobs.find((x) => x.key === key); if (j) j.cbs.push(cb); else jobs.push({ key, build: b, cbs: [cb] }); pump();
}
function pump() {
  if (timer || held || !jobs.length) return;
  timer = window.setTimeout(() => {
    timer = 0; if (held) return; const j = jobs.shift(); if (!j) return; let c: GunCard = { url: '', stats: { hurt: 0, speed: 0, mag: 0, kick: 0, weight: 1, barrels: 1 } };
    try { const g = buildGun(j.build); c = { url: draw(g.root), stats: measure(g) }; g.dispose(); } catch (e) { console.warn('portrait failed', j.key, e); }
    cache.set(j.key, c); if (cache.size > 120) cache.delete(cache.keys().next().value!); for (const f of j.cbs) f(c); pump();
  }, 24);
}
/** Pictures of everything owned, made while a menu is up so the rack opens complete. */
export function warmOwned(l: readonly GunBuild[]) { for (const b of l) portrait(b, () => {}); }
export const stockBuild = (id: WeaponId): GunBuild => ({ id: `stock:${id}`, name: id, tree: { part: id }, finish: 'stock', stance: 'auto' });
/** An <img> that fills itself in when the portrait is ready. */
export function gunImg(b: GunBuild, cls = ''): HTMLImageElement {
  const i = new Image(W, H); i.className = `gun-img ${cls}`; i.alt = ''; i.draggable = false; i.style.opacity = '0'; portrait(b, (c) => { if (c.url) { i.src = c.url; i.style.opacity = '1'; } }); return i;
}
/** Paint the next few rewards ahead of time so the unlock toast can show them mid-run. */
export function warmUpcoming(career: number) { UNLOCKS.filter((u) => u.type === 'weapon' && u.at > career).slice(0, 4).forEach((u) => portrait(stockBuild(u.id as WeaponId), () => {})); }
export const taglineOf = (id: string) => { try { return getPart(id as WeaponId).tagline; } catch { return ''; } };
