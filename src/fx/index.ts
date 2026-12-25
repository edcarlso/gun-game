import * as THREE from 'three';
import type { CasingKind, FxApi, FxHandle } from '../core/types';
import { clamp, rand, TAU } from '../core/math';
import { makeAtlas, SPR } from './atlas';
import { burstFx, impactFx, shatterFx } from './bits';
import { col, dir, type Ctx } from './ctx';
import { Decals } from './decals';
import { Glow } from './glow';
import { BOOM_FX } from './explosions';
import { Nukes } from './nuke';
import { Nukelets } from './nukelet';
import { Rope } from './rope';
import { Solids } from './solids';
import { MAX_LIGHTS, Sprites } from './sprites';
import { ST, TRAIL } from './styles';

const NT = 64, NB = 8, NL = 12, NF = 32, NJ = 12;
interface Lite { l: THREE.PointLight; i: number; age: number; life: number; key: number }
interface Fire { on: boolean; gen: number; p: THREE.Vector3; size: number; clean: boolean; t: number; st: number; et: number }
interface Jet { on: boolean; gen: number; p: THREE.Vector3; d: THREE.Vector3; kind: 'water' | 'gas' | 'foam' | 'sparks'; left: number; t: number }
/** diameter, length in metres; a touch oversized so they read at arm's length. */
const CASE: Record<Exclude<CasingKind, 'none'>, [number, number]> = { pistol: [0.0125, 0.026], rifle: [0.0135, 0.058], shell: [0.025, 0.074], big: [0.027, 0.135] };

/** `host` is re-parented into each level's scene by the game. `view` is the viewmodel scene. */
export function createFx(host: THREE.Scene, view: THREE.Scene): FxApi {
  const map = makeAtlas(), sp = new Sprites(map, 2400, true), vs = new Sprites(map, 160, false), so = new Solids(sp, TRAIL.smoke), de = new Decals(map), nukes = new Nukes(host, sp.uniforms.uAmb), lets = new Nukelets(nukes, sp.uniforms.uAmb);
  host.add(de.mesh, so.group, sp.mesh, nukes.group, lets.mesh); view.add(vs.mesh, nukes.flashView);

  // The light count never changes: idle lights sit at intensity 0 so no material ever recompiles.
  const lights: Lite[] = Array.from({ length: MAX_LIGHTS }, () => { const l = new THREE.PointLight(0xffffff, 0, 10, 1.8); host.add(l); return { l, i: 0, age: 1, life: 1, key: 0 }; });
  const fireLight = lights[MAX_LIGHTS - 1]!, gunLight = new THREE.PointLight(0xffc080, 0, 4, 1.6); view.add(gunLight); let gunT = 0, gunI = 0;
  const energy = (e: Lite) => (e.age >= e.life ? 0 : e.i * (1 - e.age / e.life));
  const light = (x: number, y: number, z: number, r: number, g: number, b: number, intensity: number, dist: number, life: number) => {
    const key = (r * 7 + g * 57 + b * 401) | 0; let best = lights[0]!, be = Infinity;
    // A flashlight or automatic fire re-requests the same light every frame: refresh it instead of eating the pool.
    for (let i = 0; i < MAX_LIGHTS - 1; i++) { const e = lights[i]!, v = energy(e); if (life < 0.1 && e.key === key && e.life < 0.1 && e.age < e.life + 0.1) { best = e; be = -1; break; } if (v < be) { be = v; best = e; } }
    if (be > intensity) return;
    best.l.position.set(x, y, z); best.l.color.setRGB(r, g, b); best.l.distance = dist; best.i = intensity; best.age = -1e-5; best.life = life; best.key = key;
  };

  let warm = 0, stand = 0, lastCamY = 0, steady = 0, time = 0;
  const c: Ctx = {
    sp, vs, so, de, nukes, lets, q: 0.75, cam: new THREE.Vector3(0, 1.66, 0), right: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0), light,
    ground: (x, y, z) => api.ground?.(x, y, z) ?? null, foot: (x, y, z) => api.foot?.(x, y, z) ?? null,
    n: (k) => { const v = k * c.q * clamp(1.5 - sp.load, 0.3, 1); return Math.max(k > 0 ? 1 : 0, Math.floor(v + Math.random() * 0.999)); },
    floor: (x, y, z) => (stand > 0.4 && y > stand - 0.1 && (x - c.cam.x) ** 2 + (z - c.cam.z) ** 2 < 64 ? stand : 0),
  };

  const glow = new Glow(c), rope = new Rope(c, sp.uniforms.uAmb); host.add(rope.mesh);

  // Pooled long-lived things
  const tr = new Float32Array(NT * 13); let trI = 0;           // from3 dir3 len head speed width rgb
  const bm = new Float32Array(NB * 12); let bmI = 0;           // a3 b3 width age life rgb
  const ls = new Float32Array(NL * 10), lsOn = new Uint8Array(NL);
  const fires: Fire[] = Array.from({ length: NF }, () => ({ on: false, gen: 0, p: new THREE.Vector3(), size: 1, clean: false, t: 0, st: 0, et: 0 }));
  const jets: Jet[] = Array.from({ length: NJ }, () => ({ on: false, gen: 0, p: new THREE.Vector3(), d: new THREE.Vector3(), kind: 'water', left: 0, t: 0 }));
  const dead: FxHandle = { stop() {}, move() {} };
  const handle = (e: Fire | Jet): FxHandle => { const gen = ++e.gen; return { stop() { if (e.gen === gen) e.on = false; }, move(p) { if (e.gen === gen) e.p.copy(p); } }; };

  function updateFires(dt: number) {
    let n = 0; for (const f of fires) if (f.on) n++; let m = n; for (const x of rope.pools) if (x.on && x.k > 0.1) m++; if (!m) { fireLight.i = 0; return; }
    const crowd = clamp(9 / Math.max(1, n), 0.4, 1) * (0.45 + c.q * 0.55); let bx = 0, by = 0, bz = 0, bw = 0, bs = 0, tw = 0;
    for (const f of fires) {
      if (!f.on) continue;
      const d = f.p.distanceTo(c.cam), lod = crowd * clamp(22 / (d + 4), 0.35, 1), s = f.size, w = s / (1 + d * 0.1); if (w > bw) { bw = w; bs = s; } bx += f.p.x * w; by += f.p.y * w; bz += f.p.z * w;
      f.t -= dt * lod; f.st -= dt * lod; f.et -= dt * lod; let g = 0;
      while (f.t <= 0 && g++ < 4) {
        f.t += 0.026; const a = rand(TAU), r = s * 0.42 * Math.sqrt(Math.random()), hot = 1 - r / (s * 0.5), big = Math.random() < 0.3, x = f.p.x + Math.cos(a) * r, y = f.p.y - s * 0.12 + rand(s * 0.2), z = f.p.z + Math.sin(a) * r;
        if (big) sp.emit(ST.flamePuff, x, y, z, rand(-0.2, 0.2), s * (0.7 + hot), rand(-0.2, 0.2), rand(0.45, 0.8), s * rand(0.2, 0.34), 1, 1, 1);
        else sp.emit(ST.tongue, x, y + s * 0.25, z, -Math.cos(a) * r * 0.8, s * (0.8 + hot * 1.1), -Math.sin(a) * r * 0.8, rand(0.35, 0.65), s * rand(0.28, 0.5) * (0.65 + hot * 0.6), 1, 1, 1);
      }
      if (f.st <= 0 && !f.clean) { f.st = 0.17; sp.emit(ST.darkSmoke, f.p.x + rand(-s, s) * 0.2, f.p.y + s * 0.75, f.p.z + rand(-s, s) * 0.2, rand(-0.2, 0.2), s * 0.9 + 0.5, rand(-0.2, 0.2), rand(1.3, 2.3), s * rand(0.28, 0.42), 1, 1, 1); }
      if (f.et <= 0) { f.et = rand(0.1, 0.3); sp.emit(ST.ember, f.p.x + rand(-s, s) * 0.3, f.p.y, f.p.z + rand(-s, s) * 0.3, rand(-0.6, 0.6), rand(1, 2.6), rand(-0.6, 0.6), rand(0.8, 1.7), rand(0.01, 0.022), 1, 1, 1); }
    }
    for (const f of fires) if (f.on) tw += f.size / (1 + f.p.distanceTo(c.cam) * 0.1);
    for (const x of rope.pools) if (x.on && x.k > 0.1) { const s = x.r * 0.75 * x.k, w = s / (1 + x.p.distanceTo(c.cam) * 0.1); if (w > bw) { bw = w; bs = s; } bx += x.p.x * w; by += x.p.y * w; bz += x.p.z * w; tw += w; }
    // One shared flickering light at the weighted centre of all fires.
    fireLight.l.position.set(bx / tw, by / tw + 0.5 + bs * 0.3, bz / tw); fireLight.l.color.setRGB(1, 0.42, 0.11); fireLight.l.distance = 7 + bs * 5; fireLight.i = (7 + bs * 12) * Math.min(2, Math.sqrt(m)) * (0.8 + 0.14 * Math.sin(time * 13) + 0.1 * Math.sin(time * 31 + 1)); fireLight.age = 0; fireLight.life = 1;
  }
  function updateJets(dt: number) {
    for (const j of jets) {
      if (!j.on) continue; j.left -= dt; if (j.left <= 0) { j.on = false; continue; }
      const { x, y, z } = j.p, k = Math.min(1, j.left * 2.5); j.t -= dt; let g = 0;
      while (j.t <= 0 && g++ < 5) {
        j.t += j.kind === 'gas' ? 0.03 / c.q : 0.014 / c.q; const d = dir(), wide = j.kind === 'sparks' ? 0.28 : j.kind === 'foam' ? 0.16 : 0.07, v = (j.kind === 'water' ? 6.5 : j.kind === 'gas' ? 7 : j.kind === 'foam' ? 4.5 : 7) * rand(0.8, 1.15) * (0.4 + 0.6 * k), vx = (j.d.x + d.x * wide) * v, vy = (j.d.y + d.y * wide) * v, vz = (j.d.z + d.z * wide) * v;
        if (j.kind === 'water') { sp.emit(ST.drop, x, y, z, vx, vy, vz, rand(0.8, 1.5), rand(0.022, 0.042), 0.6, 0.86, 1.06); if (Math.random() < 0.5) sp.emit(ST.mist, x, y, z, vx * 0.6, vy * 0.6, vz * 0.6, rand(0.4, 0.8), rand(0.12, 0.24), 0.85, 0.95, 1.05); }
        else if (j.kind === 'gas') { sp.emit(ST.gas, x, y, z, vx, vy, vz, rand(0.35, 0.75), rand(0.16, 0.28), 1, 1, 1); if (Math.random() < 0.3) sp.emit(ST.mzPlume, x + j.d.x * 0.22, y + j.d.y * 0.22, z + j.d.z * 0.22, j.d.x * 0.24, j.d.y * 0.24, j.d.z * 0.24, 0.05, 0.08, 0.3, 0.5, 0.9); }
        else if (j.kind === 'foam') sp.emit(ST.foam, x, y, z, vx, vy, vz, rand(1.2, 2.4), rand(0.04, 0.09), 1.02, 1.02, 1.05);
        else sp.emit(ST.spark, x, y, z, vx, vy, vz, rand(0.35, 0.9), rand(0.008, 0.016), 1, 1, 1);
      }
      if (j.kind === 'sparks') sp.point(x, y, z, 0.3, 1, 0.6, 0.2, 0.5, SPR.glow);
    }
  }
  function drawLines(dt: number) {
    glow.draw(dt);
    for (let i = 0; i < NT; i++) {
      const o = i * 13; if (!tr[o + 6]) continue; const len = tr[o + 6]!, w = Math.abs(tr[o + 9]!), pure = tr[o + 9]! < 0, tail = Math.min(len * 0.7, 5 + w * 4), h0 = tr[o + 7]!, head = Math.min(h0, len), t0 = Math.max(0, h0 - tail);
      if (t0 >= len) { tr[o + 6] = 0; continue; } tr[o + 7] = h0 + tr[o + 8]! * dt;
      const x = tr[o]!, y = tr[o + 1]!, z = tr[o + 2]!, dx = tr[o + 3]!, dy = tr[o + 4]!, dz = tr[o + 5]!, r = tr[o + 10]!, g = tr[o + 11]!, b = tr[o + 12]!;
      sp.line(x + dx * t0, y + dy * t0, z + dz * t0, x + dx * head, y + dy * head, z + dz * head, (pure ? 0.075 : 0.05) * w, r * 1.3, g * 1.3, b * 1.3, pure ? 0.9 : 0.55, SPR.streak, pure);
      sp.line(x + dx * t0, y + dy * t0, z + dz * t0, x + dx * head, y + dy * head, z + dz * head, 0.018 * w, r * 2 + (pure ? 0.25 : 1), g * 2 + (pure ? 0.25 : 1), b * 2 + (pure ? 0.25 : 1), 1, SPR.streak, pure);
    }
    for (let i = 0; i < NB; i++) {
      const o = i * 12; if (!bm[o + 8]) continue; const t = bm[o + 7]! / bm[o + 8]!; if (t >= 1) { bm[o + 8] = 0; continue; } bm[o + 7] = bm[o + 7]! + dt;
      const f = (1 - t) ** 2, w = bm[o + 6]!, r = bm[o + 9]!, g = bm[o + 10]!, b = bm[o + 11]!, L = (ww: number, k: number, wh: number, a: number) => sp.line(bm[o]!, bm[o + 1]!, bm[o + 2]!, bm[o + 3]!, bm[o + 4]!, bm[o + 5]!, ww, r * k + wh, g * k + wh, b * k + wh, a, SPR.plus);
      L(w * (2.4 + t * 3), 1.1, 0, 0.5 * f); L(w * (0.9 + t * 0.4), 2, 0.3, 0.9 * f); L(w * 0.4 * (1 - t), 2, 2.4, 1);
    }
    for (let i = 0; i < NL; i++) {
      if (!lsOn[i]) continue; const o = i * 10, r = ls[o + 6]!, g = ls[o + 7]!, b = ls[o + 8]!, x = ls[o + 3]!, y = ls[o + 4]!, z = ls[o + 5]!, fl = 0.88 + 0.12 * Math.sin(time * 60 + i * 2);
      sp.line(ls[o]!, ls[o + 1]!, ls[o + 2]!, x, y, z, 0.011, r * 1.1, g * 1.1, b * 1.1, 0.4 * fl, SPR.plus); sp.line(ls[o]!, ls[o + 1]!, ls[o + 2]!, x, y, z, 0.0022, r * 1.4 + 0.02, g * 1.4 + 0.02, b * 1.4 + 0.02, 0.85 * fl, SPR.plus);
      const dx = c.cam.x - x, dy = c.cam.y - y, dz = c.cam.z - z, d = Math.hypot(dx, dy, dz) || 1, k = Math.min(0.06, d * 0.3) / d, s = 0.022 + d * 0.0032;
      sp.point(x + dx * k, y + dy * k, z + dz * k, s * 3.4, r * 1.6, g * 1.6, b * 1.6, 0.6 * fl, SPR.glow); sp.point(x + dx * k, y + dy * k, z + dz * k, s * 0.75, r * 2.2 + 0.2, g * 2.2 + 0.2, b * 2.2 + 0.2, 1, SPR.dot);
    }
  }

  // Smoke has no normals to speak of, so take its brightness from whatever sky the level installed.
  let litParent: THREE.Object3D | null = null; const amb = new THREE.Color();
  function readAmbient(p: THREE.Object3D) {
    litParent = p; warm = 3; amb.setRGB(0, 0, 0);
    for (const o of p.children) { const l = o as THREE.HemisphereLight; if (l.isHemisphereLight || (o as THREE.AmbientLight).isAmbientLight) { amb.r += l.color.r * l.intensity * 0.42; amb.g += l.color.g * l.intensity * 0.42; amb.b += l.color.b * l.intensity * 0.42; } else if ((o as THREE.DirectionalLight).isDirectionalLight) { const k = l.intensity * 0.2; amb.r += l.color.r * k; amb.g += l.color.g * k; amb.b += l.color.b * k; } }
    const m = Math.max(amb.r, amb.g, amb.b); if (m < 0.02) amb.setRGB(1, 1, 1); else { const k = clamp(m * 1.3, 0.42, 1.1); amb.setRGB(k * (0.65 + 0.35 * amb.r / m), k * (0.65 + 0.35 * amb.g / m), k * (0.65 + 0.35 * amb.b / m)); }
    sp.uniforms.uAmb.value.copy(amb); de.uniforms.uAmb.value.copy(amb);
  }

  const _d = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3(), O = new THREE.Vector3(), F = new THREE.Vector3(0, 0, -1), fwd = new THREE.Vector3();
  /** A muzzle flash in several colours at once. Longer and wider than the plain one, so that the eye gets to count them. */
  const party: FxApi['muzzleFlash'] = (p, dv, size, color, space, kit) => {
    const s = space === 'view' ? vs : sp, k = 0.085 * Math.pow(Math.max(0.12, size), 0.78), life = size > 3 ? 0.1 : 0.075, first = Math.max(0, kit!.indexOf(color)); let r = 0, g = 0, b = 0; const pick = (i: number) => { const h = col(kit![(first + i) % kit!.length]!); r = h.r; g = h.g; b = h.b; };
    _d.copy(dv).normalize(); _u.set(0, 1, 0); if (Math.abs(_d.y) > 0.9) _u.set(1, 0, 0); _w.crossVectors(_d, _u).normalize(); const x = p.x + _d.x * k * 0.3, y = p.y + _d.y * k * 0.3, z = p.z + _d.z * k * 0.3, v = rand(0.85, 1.2);
    pick(0); s.emit(ST.tzGlow, x, y, z, 0, 0, 0, life * 1.6, k * 3.4, r, g, b); s.emit(ST.tzStar, x, y, z, 0, 0, 0, life, k * 1.9 * v, r, g, b);
    const plume = (i: number, dx: number, dy: number, dz: number, len: number, wd: number) => { pick(i); const l = len * rand(0.8, 1.2) * 0.5; s.emit(ST.tzPlume, x + dx * l, y + dy * l, z + dz * l, dx * l, dy * l, dz * l, life, wd, r, g, b); };
    plume(0, _d.x, _d.y, _d.z, k * 3.4, k * 0.9); plume(1, _w.x + _d.x * 0.35, 0.15, _w.z + _d.z * 0.35, k * 2.6, k * 0.62); plume(2, -_w.x + _d.x * 0.35, 0.15, -_w.z + _d.z * 0.35, k * 2.6, k * 0.62); s.emit(ST.tzStar, x, y, z, 0, 0, 0, life * 0.8, k * 0.42 * v, 1, 1, 1);
    for (let i = 0, n = Math.min(9, Math.round(3 + size * 2)); i < n; i++) { pick(i); const d = dir(), u = k * rand(12, 34); s.emit(ST.tzSpark, x, y, z, (_d.x + d.x * 0.6) * u, (_d.y + d.y * 0.6) * u, (_d.z + d.z * 0.6) * u, rand(0.08, 0.18), k * 0.045, r, g, b); }
    s.emit(ST.mzSmoke, x, y, z, _d.x * k * 5, _d.y * k * 5 + k * 2, _d.z * k * 5, rand(0.3, 0.6), k * rand(0.9, 1.4), 0.8, 0.79, 0.78, life * 0.5);
    if (space === 'view') { pick(0); gunLight.position.set(p.x, p.y + 0.06, p.z + 0.02); gunLight.color.setRGB(r, g, b); gunI = clamp(1.1 * size, 0.4, 5); gunT = 1; }
  };
  const api: FxApi = {
    muzzleFlash(p, dv, size, color, space, kit) {
      if (kit) { party(p, dv, size, color, space, kit); return; }
      const s = space === 'view' ? vs : sp, h = col(color), k = 0.075 * Math.pow(Math.max(0.12, size), 0.78), life = size > 3 ? 0.075 : size > 1.4 ? 0.055 : 0.04, r = h.r + 0.05, g = h.g + 0.05, b = h.b + 0.05; _d.copy(dv).normalize();
      _u.set(0, 1, 0); if (Math.abs(_d.y) > 0.9) _u.set(1, 0, 0); _w.crossVectors(_d, _u).normalize(); const x = p.x + _d.x * k * 0.3, y = p.y + _d.y * k * 0.3, z = p.z + _d.z * k * 0.3, v = rand(0.85, 1.2);
      s.emit(ST.mzGlow, x, y, z, 0, 0, 0, life * 1.6, k * 3.2, r * 0.8, g * 0.8, b * 0.8); s.emit(ST.mzStar, x, y, z, 0, 0, 0, life, k * 1.35 * v, r, g, b); s.emit(ST.mzStar, x, y, z, 0, 0, 0, life * 0.8, k * 0.75 * v, r + 0.6, g + 0.6, b + 0.5);
      const plume = (dx: number, dy: number, dz: number, len: number, wd: number) => { const l = len * rand(0.8, 1.2) * 0.5; s.emit(ST.mzPlume, x + dx * l, y + dy * l, z + dz * l, dx * l, dy * l, dz * l, life, wd, r, g, b); };
      plume(_d.x, _d.y, _d.z, k * 3.4, k * 0.9);
      if (size > 1.6) for (const q of [1, -1]) { plume(_w.x * q + _d.x * 0.35, 0.12, _w.z * q + _d.z * 0.35, k * 2.6, k * 0.62); if (size > 3.4) plume(_w.x * q * 0.6 - _d.x * 0.2, rand(0.5, 0.75), _w.z * q * 0.6 - _d.z * 0.2, k * 1.9, k * 0.5); }
      if (size > 0.5) for (let i = 0, n = Math.min(9, Math.round(size * 2.2)); i < n; i++) { const d = dir(), u = k * rand(12, 34); s.emit(ST.mzSpark, x, y, z, (_d.x + d.x * 0.5) * u, (_d.y + d.y * 0.5) * u, (_d.z + d.z * 0.5) * u, rand(0.05, 0.13), k * 0.035, 1, 0.9, 0.8); }
      for (let i = 0, n = size > 2.5 ? 3 : 1; i < n; i++) s.emit(ST.mzSmoke, x, y, z, _d.x * k * 5 + rand(-k, k) * 2, _d.y * k * 5 + k * rand(1, 3), _d.z * k * 5, rand(0.3, 0.6), k * rand(0.9, 1.4), 0.8, 0.79, 0.78, life * 0.5);
      if (space === 'view') { gunLight.position.set(p.x, p.y + 0.06, p.z + 0.02); gunLight.color.setRGB(r, g, b); gunI = clamp(1.1 * size, 0.4, 5); gunT = 1; }
    },
    glow: (a, b, color, width = 1, late) => glow.add(a, b, color, width, late),
    tracer(a, b, color, width = 1, pure = false) {
      const o = trI * 13; trI = (trI + 1) % NT; _d.subVectors(b, a); const l = _d.length(); if (l < 1.2) return; _d.multiplyScalar(1 / l); const h = col(color);
      tr[o] = a.x; tr[o + 1] = a.y; tr[o + 2] = a.z; tr[o + 3] = _d.x; tr[o + 4] = _d.y; tr[o + 5] = _d.z; tr[o + 6] = l; tr[o + 7] = Math.min(l * 0.5, 4 + rand(5)); tr[o + 8] = 260 + width * 40; tr[o + 9] = clamp(width, 0.35, 3) * (pure ? -1 : 1); tr[o + 10] = h.r; tr[o + 11] = h.g; tr[o + 12] = h.b;
    },
    beam(a, b, color, width, life) {
      const o = bmI * 12, h = col(color); bmI = (bmI + 1) % NB; bm[o] = a.x; bm[o + 1] = a.y; bm[o + 2] = a.z; bm[o + 3] = b.x; bm[o + 4] = b.y; bm[o + 5] = b.z; bm[o + 6] = width; bm[o + 7] = 0; bm[o + 8] = life; bm[o + 9] = h.r + 0.05; bm[o + 10] = h.g + 0.05; bm[o + 11] = h.b + 0.05;
      _d.subVectors(b, a); const l = _d.length(); if (l < 0.5) return; _d.multiplyScalar(1 / l); _u.set(0, 1, 0); if (Math.abs(_d.y) > 0.9) _u.set(1, 0, 0); _w.crossVectors(_d, _u).normalize(); _u.crossVectors(_w, _d);
      for (let i = 0, n = c.n(Math.min(260, l * 14)), s0 = Math.min(0.5, 1.4 / l); i < n; i++) { const t = s0 + (1 - s0) * (i + 0.5) / n, q = t * Math.min(l, 45) * 3.6, cs = Math.cos(q), sn = Math.sin(q), ox = _w.x * cs + _u.x * sn, oy = _w.y * cs + _u.y * sn, oz = _w.z * cs + _u.z * sn, r = width * 1.5, v = width * rand(2.5, 4); sp.emit(ST.helix, a.x + _d.x * l * t + ox * r, a.y + _d.y * l * t + oy * r, a.z + _d.z * l * t + oz * r, ox * v, oy * v, oz * v, life * rand(1, 1.8), width * rand(0.16, 0.26), h.r + 0.1, h.g + 0.1, h.b + 0.1); }
      sp.emit(ST.flashStar, b.x, b.y, b.z, 0, 0, 0, 0.12, width * 5, h.r + 0.3, h.g + 0.3, h.b + 0.3); sp.emit(ST.ring, b.x, b.y, b.z, 0, 0, 0, 0.3, width * 9, h.r, h.g, h.b); light(b.x - _d.x * 0.4, b.y - _d.y * 0.4, b.z - _d.z * 0.4, h.r, h.g, h.b, 24, 11, 0.35);
    },
    casing(p, v, kind) {
      if (kind === 'none') return; const [d, l] = CASE[kind], fl = c.floor(p.x, p.y, p.z);
      so.emit(kind === 'shell' ? 'shell' : 'brass', p.x, p.y, p.z, v.x, v.y, v.z, d, l, d, 1, 1, 1, fl); if (Math.random() < 0.4) sp.emit(ST.glint, p.x + v.x * 0.03, p.y + v.y * 0.03, p.z + v.z * 0.03, v.x, v.y - 0.6, v.z, 0.12, l * 0.7, 1.2, 0.9, 0.4, 0.04);
    },
    impact(p, n, m, power) { impactFx(c, p, n, m, clamp(power, 0.15, 6)); },
    explosion(p, style, radius) { if (style !== 'confetti' && style !== 'firework' && style !== 'candy') de.erase(p.x, p.y, p.z, radius * 0.5); BOOM_FX[style](c, p, Math.max(0.4, radius)); },
    shatter(o) { shatterFx(c, o); },
    burst(p, kind, count, power = 1, d) { burstFx(c, p, kind, count, power, d); },
    flame(p, v, size) {
      sp.emit(ST.flamePuff, p.x, p.y, p.z, v.x, v.y, v.z, rand(0.35, 0.6), size * rand(0.85, 1.15), 1, 1, 1);
      if (size > 0.4 && Math.random() < 0.35 * c.q) sp.emit(ST.ember, p.x, p.y, p.z, v.x * 0.6 + rand(-1, 1), v.y * 0.6 + rand(1.5), v.z * 0.6 + rand(-1, 1), rand(0.5, 1.2), rand(0.01, 0.025), 1, 1, 1);
      if (size > 0.45 && Math.random() < 0.12) light(p.x, p.y + 0.3, p.z, 1, 0.45, 0.12, 14 * Math.min(size, 2), 8, 0.12);
    },
    wipe: (p, r) => de.erase(p.x, p.y, p.z, r), carry: (p, r, f) => de.carry(p.x, p.y, p.z, r, f),
    smoke(p, v, size, color = 0xcccccc, life = 1) { const h = col(color); if (sp.load > 0.9) return; sp.emit(ST.smoke, p.x, p.y, p.z, v.x, v.y, v.z, life * rand(0.8, 1.25), size * rand(0.75, 1.1), h.r, h.g, h.b); },
    fire(p, size, o) { const f = fires.find((e) => !e.on); if (!f) return dead; f.on = true; f.p.copy(p); f.size = size; f.clean = !!o?.clean; f.t = f.st = 0; f.et = 0.1; return handle(f); },
    jet(p, d, kind, duration) { const j = jets.find((e) => !e.on); if (!j) return dead; j.on = true; j.p.copy(p); j.d.copy(d).normalize(); j.kind = kind; j.left = duration; j.t = 0; return handle(j); },
    rope(a, b, out, lit, load) { rope.rope(a, b, out, lit, load); },
    nozzle(p, d, lit) { rope.nozzle(p, d, lit); if (!lit) return; gunLight.position.set(p.x, p.y + 0.05, p.z - 0.06); gunLight.color.setRGB(1, 0.5, 0.16); gunI = rand(1.1, 1.7); gunT = 1; },
    splat(p, n, lit) { rope.splat(p, n, lit); },
    puddle: (p, r, lit, up) => rope.puddle(p, r, lit, up),
    laser(slot, a, b, color, on) {
      if (slot < 0 || slot >= NL) return; lsOn[slot] = on ? 1 : 0; if (!on) return; const o = slot * 10, h = col(color); ls[o] = a.x; ls[o + 1] = a.y; ls[o + 2] = a.z; ls[o + 3] = b.x; ls[o + 4] = b.y; ls[o + 5] = b.z; ls[o + 6] = h.r; ls[o + 7] = h.g; ls[o + 8] = h.b;
    },
    light(p, color, intensity, distance, life) { const h = col(color); light(p.x, p.y, p.z, h.r, h.g, h.b, intensity * 2.5, distance, life); },
    update(dt, camera) {
      dt = Math.min(dt, 0.1); time += dt; const e = camera.matrixWorld.elements; c.cam.set(e[12]!, e[13]!, e[14]!); c.right.set(e[0]!, e[1]!, e[2]!); c.up.set(e[4]!, e[5]!, e[6]!); fwd.set(-e[8]!, -e[9]!, -e[10]!).normalize();
      if (host.parent && host.parent !== litParent) readAmbient(host.parent);
      steady = Math.abs(c.cam.y - lastCamY) < 0.5 * dt + 0.002 ? steady + dt : 0; lastCamY = c.cam.y; if (steady > 0.25) stand = c.cam.y > 2.1 ? c.cam.y - 1.66 : 0;
      nukes.update(c, dt, warm > 0); lets.update(c, dt, warm > 0); rope.update(dt); if (warm > 0) rope.warm(); updateFires(dt); sp.update(dt); vs.update(dt); so.update(dt, warm > 0); de.update(dt, warm > 0);
      const L = sp.uniforms.uL.value, C = sp.uniforms.uLC.value;
      for (let i = 0; i < MAX_LIGHTS; i++) { const l = lights[i]!; if (l.age < 0) l.age = 0; else if (l !== fireLight) l.age += dt; const v = l === fireLight ? l.i : energy(l); l.l.intensity = v; const q = l.l.position; L[i]!.set(q.x, q.y, q.z, l.l.distance * 0.7); const k = Math.min(1.6, v * 0.016); C[i]!.set(l.l.color.r * k, l.l.color.g * k, l.l.color.b * k); }
      gunLight.intensity = gunT > 0 ? gunI * gunT : 0; gunT = Math.max(0, gunT - dt * 16);
      sp.build(c.cam, fwd); updateJets(dt); drawLines(dt); rope.draw(); sp.flush(warm > 0); vs.build(O, F); rope.drawView(vs); vs.flush(warm > 0); if (warm > 0) warm--;
    },
    setQuality(q) { rope.setQuality(q); c.q = q === 'high' ? 1 : q === 'medium' ? 0.7 : 0.4; sp.puffScale = q === 'high' ? 1 : q === 'medium' ? 1.08 : 1.28; sp.setLimit(q === 'high' ? 2400 : q === 'medium' ? 1500 : 800); so.setScale(q === 'high' ? 1 : q === 'medium' ? 0.7 : 0.36); },
    clear() {
      sp.clear(); vs.clear(); so.clear(); de.clear(); nukes.clear(); lets.clear(); rope.clear(); glow.clear(); tr.fill(0); bm.fill(0); lsOn.fill(0); for (const f of fires) { f.on = false; f.gen++; } for (const j of jets) { j.on = false; j.gen++; }
      for (const l of lights) { l.i = 0; l.age = 1; l.life = 1; l.l.intensity = 0; } gunT = 0; gunLight.intensity = 0; litParent = null; stand = 0;
    },
  };
  api.setQuality('medium'); return api;
}
