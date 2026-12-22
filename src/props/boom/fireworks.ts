import type { PropDef, WorldApi } from '../../core/types';
import type { Surf } from '../../core/sculpt';
import type * as THREE from 'three';
import { rand } from '../../core/math';
import { boom, doom, every, lob, sc, ticking, toss, v3, world } from './kit';

const PAL = [['#e3230f', '#ffd21a', '#fff6e0'], ['#2453e6', '#ff5ab0', '#fff6e0'], ['#7a2cf0', '#5dff9a', '#fff6e0'], ['#ff7a12', '#19c3d6', '#fff6e0']];
const string: Surf = ['matte', '#d9cba6'], wood: Surf = ['wood', '#d8a868'];
const up = (spread: number, lo: number, hi: number) => v3(rand(-spread, spread), rand(lo, hi), rand(-spread, spread));
/** Staggered launches that outlive the prop. */
function salvo(w: WorldApi, at: THREE.Vector3, n: number, secs: number, spread = 9) {
  const c = at.clone(); for (let i = 0; i < n; i++) w.after((i / n) * secs + rand(0.06), () => { lob(w, 'firework', c.clone().add(v3(rand(-0.2, 0.2), 0.35, rand(-0.2, 0.2))), i % 4 === 3 ? v3(rand(-14, 14), rand(2, 6), rand(-14, 14)) : up(spread, 9, 17)); w.fx.burst(c, 'sparks', 6, 1.3, v3(0, 1, 0)); if (i % 3 === 0) w.audio.play('firework_crackle', { pos: c, gain: 0.5, pitch: rand(0.8, 1.3) }); });
}
const burst = (a: string, b: string) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.fillStyle = b; g.globalAlpha = 0.55; for (let i = 0; i < 14; i++) { g.rotate(0.4488); g.beginPath(); g.moveTo(0, 0); g.lineTo(w, -h * 0.13); g.lineTo(w, h * 0.13); g.fill(); } g.globalAlpha = 1;
  g.beginPath(); for (let i = 0; i < 20; i++) { const r = (i % 2 ? 0.34 : 0.47) * h, x = Math.cos(i * 0.314) * r * 1.35, y = Math.sin(i * 0.314) * r; g.lineTo(x, y); } g.fill(); g.setTransform(1, 0, 0, 1, 0, 0);
};
const NAMES = ['BIG\nLOUD', 'MUM\nSAID NO', 'NINE\nFINGERS', 'EYEBROW\nREMOVER'];
const box: PropDef = {
  id: 'firework_box', name: 'Assorted Regrets', value: 70, hp: 12, material: 'paper', mass: 5, instanced: true, burns: true, variants: 4,
  model: (v) => {
    const [a, b, c] = PAL[v]!, A: Surf = ['paint', a!], B: Surf = ['paint', b!], s = sc(); s.box(A, 0.44, 0.34, 0.34, { p: [0, 0.17, 0] }); for (const y of [0.015, 0.325]) s.box(B, 0.455, 0.035, 0.355, { p: [0, y, 0] });
    for (let i = 0; i < 6; i++) { const x = ((i % 3) - 1) * 0.135, z = i > 2 ? 0.085 : -0.085; s.cyl(i % 2 ? B : ['paint', c!], 0.054, 0.054, 0.1, { p: [x, 0.375, z] }, 'y', 10).cyl(['matte', '#1a1614'], 0.044, 0.044, 0.004, { p: [x, 0.427, z] }, 'y', 10); }
    s.pipe(string, [[0.13, 0.42, 0.08], [0.2, 0.48, 0.12], [0.27, 0.42, 0.16], [0.28, 0.3, 0.2]], 0.007, 10, 4).sphere(['glow', '#ff8a2a'], 0.013, { p: [0.28, 0.29, 0.2] }, 6); const st = { fg: '#17120f', draw: burst(a!, b!), key: `fw${v}` };
    return s.sign(NAMES[v]!, 0.42, 0.28, st, { p: [0, 0.17, 0.1715] }).sign(NAMES[v]!, 0.42, 0.28, st, { p: [0, 0.17, -0.1715], r: [0, Math.PI, 0] }).build();
  },
  colliders: [{ k: 'box', half: [0.22, 0.2, 0.17], p: [0, 0.2, 0] }], explosive: { style: 'firework', radius: 3.4, damage: 45, force: 6 }, bursts: [['confetti', 14]], shatter: { colors: [0xe3230f, 0xffd21a, 0x2453e6], count: 8 },
  onDestroy(p, _h, w) { salvo(w, p.center, 5, 1.1); },
};
const rocketGeo = (s: ReturnType<typeof sc>, a: string, b: string, x: number, y: number, z: number, k = 1, rx = 0, rz = 0) => {
  const g = sc(); g.cyl(['paint', a], 0.05 * k, 0.05 * k, 0.34 * k, { p: [0, 0.17 * k, 0] }, 'y', 12).cone(['paint', b], 0.075 * k, 0.16 * k, { p: [0, 0.42 * k, 0] }, 'y', 12); for (const h of [0.06, 0.17, 0.28]) g.cyl(['paint', b], 0.0515 * k, 0.0515 * k, 0.035 * k, { p: [0, h * k, 0] }, 'y', 12);
  g.box(wood, 0.018 * k, 0.8 * k, 0.018 * k, { p: [0.052 * k, -0.16 * k, 0] }).pipe(string, [[0, 0, 0], [0.01 * k, -0.05 * k, 0.02 * k], [0.04 * k, -0.08 * k, 0.05 * k]], 0.006 * k, 5, 4); const o = g.build(); o.updateMatrixWorld(true);
  for (const m of o.children as THREE.Mesh[]) { const geo = m.geometry.clone(), mat = (['paint', 'wood', 'matte'] as const).find((n) => (m.material as THREE.Material).name === n)!; keep(s, mat, geo, { p: [x, y, z], r: [rx, 0, rz] }); }
};
/** Re-add already coloured geometry without repainting it. */
function keep(s: ReturnType<typeof sc>, mat: 'paint' | 'wood' | 'matte', geo: THREE.BufferGeometry, t: { p: readonly [number, number, number]; r: readonly [number, number, number] }) { const col = geo.getAttribute('color'); s.geo([mat, '#fff'], geo, t); geo.setAttribute('color', col); }
const crate: PropDef = {
  id: 'firework_crate', name: 'Grand Finale (Early)', value: 400, hp: 40, material: 'wood', mass: 60, burns: true,
  model: () => {
    const s = sc(), W: Surf = ['wood', '#d8a868'], E: Surf = ['wood', '#a87238'], S = 1.05, H = 0.72; for (let i = 0; i < 4; i++) { const y = 0.09 + i * 0.18; for (const k of [1, -1]) s.box(W, S, 0.155, 0.03, { p: [0, y, (k * S) / 2] }).box(W, 0.03, 0.155, S, { p: [(k * S) / 2, y, 0] }); }
    for (const x of [1, -1]) for (const z of [1, -1]) s.box(E, 0.09, H + 0.03, 0.09, { p: [x * (S / 2 - 0.01), H / 2, z * (S / 2 - 0.01)] }); s.box(['matte', '#3a2a1a'], S - 0.05, 0.05, S - 0.05, { p: [0, 0.55, 0] });
    for (let i = 0; i < 11; i++) { const c = PAL[i % 4]!; rocketGeo(s, c[0]!, c[1]!, ((i % 4) - 1.5) * 0.23, 0.72 + ((i * 5) % 3) * 0.05, (Math.floor(i / 4) - 1) * 0.29, 1.05, ((i * 3) % 5 - 2) * 0.09, ((i * 7) % 5 - 2) * 0.09); }
    for (let i = 0; i < 6; i++) { const c = PAL[(i + 1) % 4]!; s.cyl(['paint', c[1]!], 0.07, 0.07, 0.3, { p: [-0.4 + i * 0.16, 0.66, 0.42], r: [0.15, 0, (i % 3 - 1) * 0.1] }, 'y', 10).cyl(['paint', c[0]!], 0.072, 0.072, 0.07, { p: [-0.4 + i * 0.16, 0.7, 0.426], r: [0.15, 0, (i % 3 - 1) * 0.1] }, 'y', 10); }
    for (let i = 0; i < 4; i++) { const a = i * 1.571; s.sign(i % 2 ? 'DO NOT\nSHAKE' : 'FIREWORKS', 0.84, 0.46, { fg: '#17120f', draw: burst(PAL[i % 2]![0]!, PAL[i % 2]![1]!), key: `fwc${i % 2}` }, { p: [Math.sin(a) * 0.543, 0.36, Math.cos(a) * 0.543], r: [0, a, 0] }); } return s.build();
  },
  colliders: [{ k: 'box', half: [0.54, 0.4, 0.54], p: [0, 0.4, 0] }, { k: 'box', half: [0.4, 0.2, 0.36], p: [0, 1.0, 0] }], explosive: { style: 'firework', radius: 7, damage: 130, force: 12 }, bursts: [['confetti', 50]], shatter: { colors: [0xd8a868, 0xa87238, 0xe3230f], count: 20, power: 1.6 },
  onHit(p, h, w) { if (p.state.doom !== undefined) return h.damage < 250; if (doom(p, h, 3.2)) { w.ignite(p); w.audio.play('fuse', { pos: p.center, gain: 1.2 }); return true; } },
  onUpdate(p, dt, w) {
    if (!ticking(p, dt, w)) return; const k = 1 - p.state.doom / p.state.doomLen;
    if (every(p, 'l', 0.22 - k * 0.12, dt)) { const at = world(p, rand(-0.35, 0.35), 1.7, rand(-0.35, 0.35)); lob(w, 'firework', at, up(6 + k * 8, 10, 18)); w.fx.burst(at, 'sparks', 8, 1.4, v3(0, 1, 0)); w.push(p, v3(rand(-1, 1), rand(0.3, 1.5), rand(-1, 1)).multiplyScalar(p.def.mass * 0.8)); }
    if (every(p, 'c', 0.35, dt)) w.audio.play('firework_crackle', { pos: p.center, gain: 0.7, pitch: rand(0.8, 1.3) });
  },
  onDestroy(p, _h, w) { salvo(w, p.center, 14, 1.2, 13); w.after(0.25, () => boom(w, p.center.clone().setY(p.center.y + 2.5), 6, 60, 6, 'firework')); w.slowmo(0.4, 0.4); for (const z of [0, -1.08]) toss(p, w, 'fw-side', () => sc().box(wood, 1.05, 0.33, 0.03, { p: [0, 0.4, 0.53] }).build(), { at: [0, 0, z], up: 8, out: 8, burning: true, life: 7, mass: 5 }); },
};
const rocket: PropDef = {
  id: 'firework_rocket', name: 'Bottle Rocket, No Bottle', value: 40, hp: 1, material: 'paper', mass: 1.2, instanced: true, burns: true, variants: 4,
  model: (v) => { const s = sc(); rocketGeo(s, PAL[v]![0]!, PAL[v]![1]!, 0, 0.62, 0, 1.15); s.cyl(wood, 0.11, 0.13, 0.05, { p: [0.05, 0.025, 0] }, 'y', 12).cyl(['paint', PAL[v]![1]!], 0.035, 0.035, 0.1, { p: [0.06, 0.09, 0] }, 'y', 8); return s.build(); },
  colliders: [{ k: 'cyl', r: 0.07, h: 0.6, p: [0.02, 0.88, 0] }, { k: 'cyl', r: 0.12, h: 0.5, p: [0.05, 0.25, 0] }], shatter: false, sound: 'firework_whistle',
  onDestroy(p, h, w) { const at = world(p, 0, 1.0, 0); w.fx.burst(at, 'sparks', 10, 1.2); lob(w, 'firework', at, v3(h.dir.x * 5 + rand(-3, 3), rand(12, 17), h.dir.z * 5 + rand(-3, 3))); return true; },
};
export const FIREWORKS: PropDef[] = [box, crate, rocket];
