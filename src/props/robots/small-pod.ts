import * as THREE from 'three';
import { damp, ease, clamp, rand } from '../../core/math';
import { local, type RobotDef } from './core';
import { aerial, bolts, BONE, CHROME, CREAM, DARK, fling, glow, GREEN, hitRock, hose, limbs, part, plate, pop, rock, rod, SHELL, STEEL, stripes } from './kit';

/** The bus. Lands with up to three robots in it; the core sets state.open when they start climbing out. Shot open before that, they never do. */
const HULL = SHELL.pod;
export const POD: RobotDef = {
  id: 'bot_pod', name: 'Drop Pod', value: 150, hp: 420, material: 'metal', mass: 900, bot: { weight: 0, r: 0.95, h: 2.5, speed: 0, still: true, stagger: Infinity, knock: 0 },
  model: () => {
    const root = new THREE.Group();
    root.add(part('hull', 0, 0, 0, (s) => {
      s.lathe(HULL, [[0.62, 0.32], [0.86, 0.5], [0.94, 0.95], [0.88, 1.5], [0.66, 1.95], [0.4, 2.2]], undefined, 14).lathe(DARK, [[0, 0.2], [0.5, 0.22], [0.66, 0.36]], undefined, 12).lathe(BONE, [[0.42, 2.17], [0.3, 2.34], [0, 2.4]], undefined, 10).torus(['glow', GREEN], 0.925, 0.05, { p: [0, 1.32, 0], r: [Math.PI / 2, 0, 0] }, Math.PI * 2, 22).torus(STEEL, 0.9, 0.035, { p: [0, 0.68, 0], r: [Math.PI / 2, 0, 0] }, Math.PI * 2, 18);
      s.box(INKY, 0.84, 1.3, 0.1, { p: [0, 1, 0.83] }).box(['glow', GREEN], 0.68, 0.06, 0.05, { p: [0, 1.56, 0.87] }).box(['glow', new THREE.Color(0.1, 0.45, 0.08) as unknown as string], 0.62, 1.02, 0.02, { p: [0, 0.98, 0.885] }); for (const x of [-0.44, 0.44]) s.box(STEEL, 0.07, 1.36, 0.14, { p: [x, 1, 0.86] }); // doorway, lit from inside
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.4; s.cyl(STEEL, 0.03, 0.03, 0.04, { p: [Math.sin(a) * 0.79, 1.75, Math.cos(a) * 0.79], r: [0, a, 0] }, 'z', 5); } aerial(s, [0.1, 2.36, 0], 0.5, 0.35); aerial(s, [-0.12, 2.36, 0], 0.32, -0.5); hose(s, [[-0.8, 0.7, -0.4], [-1.02, 1.1, -0.3], [-0.72, 1.6, -0.35]], 0.04); s.cyl(DARK, 0.2, 0.3, 0.16, { p: [0, 0.16, 0] }, 'y', 10).cyl(['glow', new THREE.Color(2.4, 1.05, 0.15) as unknown as string], 0.2, 0.2, 0.02, { p: [0, 0.075, 0] }, 'y', 10);
      s.box(CREAM, 0.5, 0.3, 0.02, { p: [0, 1.15, -0.95] }); s.sign('THIS WAY UP', 0.46, 0.24, { bg: '#e9e2cf', fg: '#c22a1e' }, { p: [0, 1.15, -0.965], r: [0, Math.PI, Math.PI] }); // it is not
    }));
    root.add(part('legs', 0, 0.5, 0, (s) => { for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4, x = Math.sin(a), z = Math.cos(a); rod(s, CHROME, [x * 0.8, 0.1, z * 0.8], [x * 1.2, -0.42, z * 1.2], 0.055, 0.045, 6); rod(s, BONE, [x * 0.6, -0.15, z * 0.6], [x * 1.12, -0.32, z * 1.12], 0.035, 0.03, 5); s.cyl(DARK, 0.1, 0.16, 0.07, { p: [x * 1.22, -0.46, z * 1.22] }, 'y', 8); s.box(HULL, 0.03, 0.5, 0.26, { p: [x * 0.98, 0.42, z * 0.98], r: [0, a + Math.PI / 2, 0] }); } }));
    root.add(part('hatch', 0, 0.36, 0.92, (s) => { plate(s, HULL, 0.78, 1.26, 0.07, [0, 0.64, 0], { bevel: 0.02, rivet: 0.03 }); stripes(s, 0.6, 0.1, [0, 1.08, 0.042], 5); s.cyl(STEEL, 0.13, 0.13, 0.04, { p: [0, 0.66, 0.05] }, 'z', 12).box(DARK, 0.2, 0.03, 0.03, { p: [0, 0.66, 0.08], r: [0, 0, 0.6] }).cyl(STEEL, 0.05, 0.05, 0.8, undefined, 'x', 8); for (let i = 0; i < 4; i++) s.box(DARK, 0.6, 0.02, 0.03, { p: [0, 0.2 + i * 0.27, -0.045] }); bolts(s, [[-0.3, 0.3, 0.045], [0.3, 0.3, 0.045]], 0.025); })); return root;
  },
  colliders: [{ k: 'cyl', r: 0.92, h: 1.9, p: [0, 1.15, 0] }, { k: 'cyl', r: 0.5, h: 0.4, p: [0, 2.2, 0] }],
  onHit(p, h) { hitRock(p, h, 0.18); },
  onUpdate(p, dt, w) {
    const b = p.bot!, s = p.state, L = limbs(p, 'hull', 'legs', 'hatch'), r = rock(p, dt, 120, 8); L.hull.rotation.x = r.x * 0.5; L.hull.rotation.z = r.z * 0.5;
    if (!b.grounded) { s.air = true; L.legs.scale.set(0.8, 1, 0.8); if ((s.puff = (s.puff ?? 0) - dt) <= 0) { s.puff = 0.03; w.fx.flame(local(p, rand(-0.3, 0.3), 0.1, rand(-0.3, 0.3)), new THREE.Vector3(0, 3, 0), 0.7); w.fx.smoke(local(p, 0, 2.4, 0), new THREE.Vector3(rand(-0.5, 0.5), 1, rand(-0.5, 0.5)), 0.7, 0x4a4a50, 1.2); } return; }
    if (s.air) { s.air = false; r.vx += rand(-2, 2); r.vz += rand(-2, 2); s.squash = 1; } s.squash = damp(s.squash ?? 0, 0, 9, dt); L.hull.position.y = -0.2 * s.squash; L.legs.scale.setScalar(1).x = L.legs.scale.z = 1 + s.squash * 0.18;
    if (s.open) { if (s.o === undefined) { s.o = 0; w.fx.smoke(local(p, 0, 0.8, 1.2), new THREE.Vector3(0, 0.7, 0), 0.8, 0x9fd58a, 1.2); w.audio.play('hiss', { pos: p.center, gain: 0.6 }); w.fx.light(local(p, 0, 1.2, 1.5), 0x7dff5a, 6, 7, 0.5); } if (s.o < 1) { s.o = Math.min(1, s.o + dt * 1.6); if (s.o >= 0.36 && !s.clunk) { s.clunk = true; w.audio.play('clank', { pos: p.center, gain: 0.8, pitch: 0.5 }); } } L.hatch.rotation.x = ease.outBounce(clamp(s.o)) * 1.82; glow(p, 0); } else glow(p, 0.35 + Math.sin(b.age * 14) * 0.35);
  },
  onDestroy(p, h, w) {
    const empty = !!p.state.open; pop(p, h, w, 2, p.center); w.explode(p.center, { style: 'he', radius: 2.6, damage: 90, force: 7 }); fling(p, 'hatch', w, h.dir, 1.6, { trail: 'smoke' }); fling(p, 'hull', w, h.dir, 0.7, { up: 2.5, lights: 1, trail: 'smoke', spin: 4, life: 5 }); fling(p, 'legs', w, h.dir, 0.6, { spin: 3 }); w.audio.play('bot_die', { pos: p.center, gain: 0.8, pitch: 0.5 }); if (empty && !h.foe && h.source !== 'script') w.bonus(p.center, 'DEPOSIT REFUNDED', 25); return true;
  },
};
const INKY = ['matte', '#0c0f0d'] as const;
