/** Contact sheets: __sheet(['boom:fuel', ...], [times], {dark, high}) draws one row per effect, one column per time. */
import * as THREE from 'three';
import { Engine } from '../src/core/engine';
import type { BurstKind, ExplosionStyle, FxApi, MaterialKind, SkyDef } from '../src/core/types';
import { createFx } from '../src/fx';

const eng = new Engine(document.getElementById('c') as HTMLCanvasElement), r = eng.renderer, host = new THREE.Scene(), labels = document.getElementById('l')!;
const fx: FxApi = createFx(host, eng.vmScene);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SKY: SkyDef = { top: 0x3f8fe0, horizon: 0xcfe6f5, ground: 0x7a7a60, sun: [0.5, 1, 0.6], sunColor: 0xfff0d8, sunIntensity: 3, ambient: 0xbfd8ff, ambientIntensity: 1.1 };
const DARK: SkyDef = { top: 0x0a0c14, horizon: 0x161a26, ground: 0x101010, sun: [0.3, 1, 0.5], sunColor: 0x8fa8ff, sunIntensity: 0.35, ambient: 0x5a6a90, ambientIntensity: 0.55 };
function scene(dark: boolean) {
  const s = new THREE.Scene(); eng.applySky(s, dark ? DARK : SKY, dark); s.add(host); eng.follow(V(0, 0, 0), 0);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: dark ? 0x55575c : 0x7d9a58, roughness: 0.95 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; s.add(g);
  const b = (x: number, z: number, w: number, h: number, c: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.6), new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; s.add(m); };
  b(-5, -5, 5, 2.4, 0xa8a49a); b(5.5, -6, 3, 3.4, 0xb8623e); return s;
}
const lit = [scene(false), scene(true)]; lit[0]!.add(host);
type Fx = { cam: [number, number, number]; at: [number, number, number]; go(): ((t: number) => void) | void };
const make = (id: string): Fx => {
  const [k, a, b] = id.split(':') as [string, string, string], d = +b || 0;
  switch (k) {
    case 'boom': { const R = d || 5, nk = a === 'nuke', h = a === 'firework' ? 4 : 0.5; return { cam: nk ? [0, 2, 62] : [0, 1.7, R * 1.9], at: [0, nk ? R * 0.5 : a === 'firework' ? 4 : R * 0.27, 0], go: () => fx.explosion(V(0, h, 0), a as ExplosionStyle, R) }; }
    case 'burst': return { cam: [0, 1.6, 3.4], at: [0, 1, 0], go: () => fx.burst(V(0, 1.1, 0), a as BurstKind, d || 40, 1) };
    case 'hit': return { cam: [0.5, 1.6, 1.4], at: [0, 1.45, 0], go: () => { for (let i = 0; i < 1; i++) fx.impact(V(0, 1.45, 0), V(0, 0.1, 1).normalize(), a as MaterialKind, d || 1); } };
    case 'wall': return { cam: [-5, 1.5, -3.2], at: [-5, 1.45, -4.7], go: () => { (['concrete', 'dirt', 'wood', 'metal'] as const).forEach((m, i) => { for (let j = 0; j < 3; j++) fx.impact(V(-5.7 + i * 0.45, 1.2 + j * 0.24, -4.7), V(0, 0, 1), m, 0.5 + j); }); } };
    case 'shatter': { const big = b === 'big', C: Record<string, number[]> = { glass: [0x3a9a4a, 0x2f7f3c], ceramic: [0xffffff, 0x3060c0], wood: [0xb98048, 0x8a5a2c], metal: [0xd02818, 0x8a8a90], paper: [0xffffff, 0xd8c090], fruit: [0x2a8a2a, 0xff3040], candy: [0xff50a0, 0x40d0ff], cake: [0xffc0d8, 0xd89a50], plastic: [0xff8010, 0x2080ff], electronics: [0x303238, 0x888c94], gold: [0xffc030], concrete: [0x9a968c], fabric: [0xc04040, 0xf0e0c0], rubber: [0x202022] };
      return { cam: [0, 1.6, big ? 4.6 : 2.6], at: [0, 0.8, 0], go: () => fx.shatter({ center: V(0, 1.1, 0), size: big ? V(0.9, 0.9, 0.9) : V(0.28, 0.34, 0.28), material: a as MaterialKind, colors: C[a] ?? [0xcccccc], from: V(0, 1, 1.5), power: 1 }) }; }
    case 'fire': return { cam: [0, 1.6, 4], at: [0, 1, 0], go: () => { fx.fire(V(0, 0.5, 0), +a || 1); } };
    case 'jet': return { cam: [0, 1.6, 4], at: [0, 1.2, 0], go: () => { fx.jet(V(-0.8, 0.7, 0), V(1, 1, 0.2), a as 'water', 3); } };
    case 'flamer': return { cam: [0, 1.66, 3], at: [0, 1.4, 0], go: () => { let n = 0; return () => { for (let i = 0; i < 3; i++) { const l = ((n * 7 + i * 5) % 12) / 12; fx.flame(V(-1.5 + l * 5, 1.4, -l * 3), V(9, 0.3, -5), 0.25 + l * 0.75); } n++; }; } };
    case 'smoke': return { cam: [0, 1.6, 4], at: [0, 1, 0], go: () => () => { fx.smoke(V(-1, 0.6, 0), V(1.5, 1, 0), 0.32, 0xbbbbbb, 1.1); fx.smoke(V(1, 0.6, 0), V(0.2, 1.4, 0), 0.4, 0x444444, 1); } };
    case 'line': return { cam: [0, 1.66, 3], at: [0, 1.4, -4], go: () => { fx.tracer(V(0.2, 1.5, 2.6), V(-1, 1.5, -30), 0xffc060, 1); fx.tracer(V(0.2, 1.5, 2.6), V(1, 1.8, -30), 0xff5030, 2.5); fx.beam(V(0.3, 1.45, 2.5), V(-2.5, 1.2, -4.7), 0x4fc4ff, 0.12, 0.55); return () => { fx.laser(0, V(0.25, 1.4, 2.4), V(4.6, 1.4, -5.7), 0xff1010, true); fx.laser(1, V(0.25, 1.4, 2.4), V(5.4, 2.2, -5.7), 0x10ff30, true); }; } };
    case 'gun': return { cam: [0, 1.66, 3], at: [0, 1.4, 0], go: () => fx.muzzleFlash(V(0.12, -0.1, -0.75), V(0, 0, -1), +a, +a > 9 ? 0x7fd4ff : 0xffc46b, 'view') };
    case 'side': return { cam: [0, 1.5, 1.3], at: [0, 1.4, 0], go: () => fx.muzzleFlash(V(-0.1, 1.4, 0), V(1, 0, 0), +a, 0xffc46b, 'world') };
    default: return { cam: [0, 1.2, 1.4], at: [0, 0.4, 0], go: () => { (['pistol', 'rifle', 'shell', 'big'] as const).forEach((q, i) => { for (let j = 0; j < 4; j++) fx.casing(V(-0.4 + i * 0.25, 1, 0), V(Math.random() * 0.4 - 0.2, 1 + Math.random(), Math.random() * 0.6), q); }); } };
  }
};
const step = (n: number, cam: THREE.Camera, each: ((t: number) => void) | void, t0: number) => { for (let i = 0; i < n; i++) { each?.(t0 + i / 60); fx.update(1 / 60, cam); } };
Object.assign(window, {
  __fx: fx, __eng: eng, THREE,
  __sheet(ids: string[], times: number[], o: { dark?: boolean; q?: 'low' | 'medium' | 'high' } = {}) {
    const dark = !!o.dark, s = lit[+dark]!; s.add(host); fx.setQuality(o.q ?? 'high'); eng.quality = 'medium'; labels.innerHTML = ''; r.setScissorTest(false); r.clear(); r.setScissorTest(true);
    eng.vmScene.environmentIntensity = dark ? 0.3 : 0.75;
    const W = innerWidth, H = innerHeight, cw = W / times.length, ch = H / ids.length, cam = new THREE.PerspectiveCamera(50, cw / ch, 0.05, 600), info: number[] = [];
    ids.forEach((id, y) => {
      const e = make(id); fx.clear(); cam.position.set(...e.cam); cam.lookAt(...e.at); cam.updateMatrixWorld(); fx.update(0, cam); const each = e.go(); let t = 0;
      times.forEach((tt, x) => {
        const n = Math.max(1, Math.round((tt - t) * 60)); step(n, cam, each, t); t = tt; r.setViewport(x * cw, H - (y + 1) * ch, cw, ch); r.setScissor(x * cw, H - (y + 1) * ch, cw, ch); r.info.reset(); r.render(s, cam); if (x === 1) info.push(r.info.render.calls);
        if (id.startsWith('gun')) { eng.vmCamera.aspect = cw / ch; eng.vmCamera.updateProjectionMatrix(); r.clearDepth(); r.render(eng.vmScene, eng.vmCamera); }
        const l = document.createElement('div'); l.textContent = `${id} ${tt}s`; l.style.left = x * cw + 4 + 'px'; l.style.top = y * ch + 3 + 'px'; labels.append(l);
      });
    });
    return info;
  },
  /** CPU cost with the pools slammed full. */
  __bench(q: 'low' | 'high') {
    fx.setQuality(q); fx.clear(); const cam = eng.camera; cam.position.set(0, 1.7, 12); cam.updateMatrixWorld(); const t: number[] = [];
    for (let f = 0; f < 240; f++) {
      const a = performance.now(); if (f % 20 === 0) fx.explosion(V(f % 7 - 3, 0.5, 0), 'fuel', 5); if (f % 2 === 0) fx.shatter({ center: V(0, 1, 0), size: V(0.3, 0.3, 0.3), material: 'ceramic', colors: [0xffffff], power: 1 }); fx.impact(V(0, 1, 0), V(0, 0, 1), 'metal', 1);
      fx.update(1 / 60, cam); t.push(performance.now() - a);
    }
    t.sort((a, b) => a - b); return { median: t[120], p95: t[228], max: t[239] };
  },
  /** One effect full screen through the high quality (bloom) path. */
  __one(id: string, t: number, o: { dark?: boolean; q?: 'low' | 'medium' | 'high' } = {}) {
    const s = lit[+!!o.dark]!; s.add(host); r.setScissorTest(false); eng.setQuality(o.q ?? 'high'); fx.setQuality(o.q ?? 'high'); const e = make(id); fx.clear(); eng.camera.position.set(...e.cam); eng.camera.lookAt(...e.at); eng.camera.updateMatrixWorld(); fx.update(0, eng.camera);
    step(Math.max(1, Math.round(t * 60)), eng.camera, e.go(), 0); eng.render(s, eng.camera, true, 0.016);
  },
});
