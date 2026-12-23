import * as THREE from 'three';
import type { PropDef } from '../../core/types';
import type { Sculpt } from '../../core/sculpt';
import { rand } from '../../core/math';
import { sc, strut, v3, world } from '../boom/kit';
import { detach, smash } from '../smash/util';
import { flatDir, IRON, lands, RED, TARP, TIMBER, TIMBER2, TIN } from './wall-kit';
import { relay } from './wall-relay';
import { RIDE } from './wall-ride';
import { SHOP } from './wall-shop';
import { WAR } from './wall-war';

const EMBER = new THREE.Color(2.2, 0.9, 0.2) as unknown as string;
/** The iron the fire sits in. Stays when the wood has gone, so the level draws it and not the prop. */
export function basket(s: Sculpt, x = 0, y = 0, z = 0) {
  for (const [r, h, t] of [[0.36, 0.05, 0.035], [0.52, 0.52, 0.03], [0.68, 1, 0.045]] as const) s.torus(IRON, r, t, { p: [x, y + h, z], r: [Math.PI / 2, 0, 0] }, Math.PI * 2, 12);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, c = Math.cos(a), q = Math.sin(a); strut(s, IRON, [x + c * 0.34, y, z + q * 0.34], [x + c * 0.68, y + 1.02, z + q * 0.68], 0.05); strut(s, IRON, [x + c * 0.68, y + 1, z + q * 0.68], [x + c * 0.8, y + 1.2, z + q * 0.8], 0.045); }
}
function logs() {
  const s = sc(); s.cyl(['wood', '#4a3423'], 0.3, 0.26, 0.2, { p: [0, 0.14, 0] }, 'y', 8);
  for (let i = 0; i < 9; i++) { const a = i * 0.698, r = i % 3 ? 0.3 : 0.16; s.cyl(i % 2 ? TIMBER : TIMBER2, 0.075, 0.09, 1.25, { p: [Math.cos(a) * r, 0.72, Math.sin(a) * r], r: [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3] }, 'y', 6); }
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4; s.sphere(['glow', EMBER], 0.07, { p: [Math.cos(a) * 0.36, 0.55 + (i % 2) * 0.24, Math.sin(a) * 0.36] }, 6); }
  s.torus(RED, 0.47, 0.055, { p: [0, 0.78, 0], r: [Math.PI / 2, 0, 0] }, Math.PI * 2, 12); return s.build();
}
/** The far ones: seen from 150 metres and more, so it is a heap with a red ribbon. */
function heap() { const s = sc(); s.cyl(['wood', '#5a3f2a'], 0.5, 0.75, 0.7, { p: [0, 0.35, 0] }, 'y', 7); for (let i = 0; i < 6; i++) { const a = i * 1.047; strut(s, TIMBER, [Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8], [Math.cos(a) * 0.1, 1.5, Math.sin(a) * 0.1], 0.2); } s.cyl(RED, 0.62, 0.7, 0.24, { p: [0, 0.68, 0] }, 'y', 8, true); return s.build(); }
const LEGS = [-1, 1].flatMap((x) => [-1, 1].map((z) => [x * 1.15, z * 1.15] as const));
function lid() {
  const s = sc(); for (const [x, z] of LEGS) strut(s, IRON, [x, 0, z], [x * 0.96, 3.05, z * 0.96], 0.07);
  s.cone(TIN, 1.95, 0.5, { p: [0, 3.35, 0], r: [0, Math.PI / 4, 0] }, 'y', 4).box(TIN, 2.74, 0.1, 2.74, { p: [0, 3.08, 0] });
  for (const k of [-1, 1]) s.box(TARP, 2.8, 0.55, 0.04, { p: [0, 2.84, k * 1.39], r: [k * 0.08, 0, 0] }).box(TARP, 0.04, 0.55, 2.8, { p: [k * 1.39, 2.84, 0], r: [0, 0, -k * 0.08] }); s.box(TARP, 2.86, 0.05, 1, { p: [0, 3.2, 1], r: [0.34, 0, 0] });
  s.sign('DO NOT REMOVE.\nSEE INCIDENTS 1 TO 4.', 2.1, 0.46, { bg: '#ffd23f', fg: '#1b1a1c', border: '#1b1a1c' }, { p: [0, 2.84, 1.425], r: [0.08, 0, 0] }); return s.build();
}

/** Things to wreck on the wall. Ids: WALL_PROP_IDS in core/catalog.ts. */
export const WALL: PropDef[] = [
  { id: 'wall_beacon', name: 'Beacon, Fire, Decorative', value: 1200, hp: 120, material: 'wood', mass: 300, fixed: true, variants: 2, model: (v) => (v ? heap() : logs()), colliders: (v) => [v ? { k: 'cyl', r: 1.25, h: 2.4, p: [0, 0.8, 0] } : { k: 'cyl', r: 0.68, h: 1.3, p: [0, 0.65, 0] }],
    onSpawn: (p, w) => relay(w).add(p.state.n ?? 1, p, world(p, 0, p.variant ? 0.9 : 0.75, 0)),
    // The far ones are never destroyed: they are on somebody else's bill. Hit one and it is lit, once.
    onHit: (p, h, w) => { if (!p.variant) { if (h.damage < p.hp) w.fx.burst(h.point, 'sparks', 8, 1); return; } const n: number = p.state.n; if (!p.state.lit) { p.state.lit = true; const r = relay(w); if (!r.towers.get(n)!.lit) { r.light(n, true); w.bonus(h.point, 'LONG DISTANCE CALL', Math.round(p.pos.distanceTo(w.playerPos) * 0.17) * 10); } } return true; },
    onDestroy: (p, h, w) => { relay(w).light(p.state.n ?? 1); w.fx.burst(p.center, 'sparks', 50, 2, v3(0, 1, 0)); return smash(p, h, w, { colors: [0x8a5d38, 0x4a3423], count: 9, power: 1.2 }); } },
  { id: 'wall_cover', name: 'Rain Cover (Do Not Remove)', value: 300, hp: 70, material: 'metal', mass: 60, fixed: true, model: lid, colliders: [{ k: 'box', half: [1.4, 0.42, 1.4], p: [0, 3, 0] }, ...LEGS.map(([x, z]) => ({ k: 'box' as const, half: [0.05, 1.5, 0.05] as [number, number, number], p: [x, 1.5, z] as [number, number, number] }))], onSpawn: (p, w) => { relay(w).cover = p; },
    onDestroy: (p, h, w) => {
      const o = detach(p), d = flatDir(h); w.audio.play('gong_tin', { pos: p.center, gain: 1.3, pitch: 0.9 }); if (p.pos.distanceTo(w.playerPos) > 50) w.audio.play('gong_tin', { gain: 0.35, pitch: 0.8, delay: 0.2 }); w.fx.burst(p.center, 'sparks', 20, 1.4);
      if (o) w.debris(o, { vel: v3(d.x * 5, 6.5, d.z * 5), spin: v3(d.z * 3.2, rand(-1, 1), -d.x * 3.2), mass: 60, life: 9, collider: { k: 'box', half: [1.35, 0.25, 1.35], p: [0, 3.15, 0] }, material: 'metal', onUpdate: lands((at) => { w.audio.play('gong_tin', { pos: at, gain: 0.9, pitch: 1.15 }); w.fx.burst(at, 'dust', 16, 1.4); }) });
      relay(w).uncovered(); return true;
    } },
  ...SHOP, ...WAR, ...RIDE,
];
