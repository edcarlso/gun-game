import * as THREE from 'three';
import { damp, rand } from '../../core/math';
import type { RobotDef } from './core';
import { bolts, BONE, brows, CREAM, DARK, eye, glow, hitRock, hose, INK, limbs, part, RUBBER, SHELL, singe, smoulder, STEEL, chat, fling, rock } from './kit';

/** Pink armoured ball. Rolls up, unfolds, looks sorry, counts down. Everybody near it is invited, other robots included. */
const PINK = SHELL.roller, R = 0.44, TAU = Math.PI * 2, HOT = new THREE.Color(2.6, 0.5, 0.9) as unknown as string;
const cap = (d: number) => part(d > 0 ? 'cap_l' : 'cap_r', d * 0.07, 0, 0, (s) => { // half a shell, open towards the middle, axis along X
  const g = new THREE.SphereGeometry(R, 16, 5, 0, TAU, 0, Math.PI / 2 - 0.12); g.rotateZ(-d * Math.PI / 2); s.geo(PINK, g); s.cyl(BONE, R * 0.98, R * 0.9, 0.05, { p: [d * 0.045, 0, 0] }, 'x', 16);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.box(i % 2 ? CREAM : INK, 0.055, 0.02, 0.24, { p: [d * 0.1, Math.cos(a) * R * 0.985, Math.sin(a) * R * 0.985], r: [a, 0, 0] }); } s.cyl(CREAM, 0.12, 0.17, 0.04, { p: [d * (R - 0.03), 0, 0] }, 'x', 10).cyl(['glow', HOT], 0.06, 0.06, 0.05, { p: [d * (R - 0.022), 0, 0] }, 'x', 8);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; s.cyl(STEEL, 0.03, 0.03, 0.03, { p: [d * 0.29, Math.cos(a) * 0.32, Math.sin(a) * 0.32] }, 'x', 5); } });

export const ROLLER: RobotDef = {
  id: 'bot_roller', name: 'Party Favour', value: 100, hp: 80, material: 'metal', mass: 60, bot: { weight: 1.2, r: 0.44, h: 0.9, speed: 5.6, turn: 4.5, knock: 1.5, stagger: 60, plate: [46, 90] },
  model: () => {
    const root = new THREE.Group(), roll = new THREE.Group(); roll.name = 'roll'; roll.position.y = R; root.add(roll); roll.add(cap(1), cap(-1));
    roll.add(part('core', 0, 0, 0, (s) => { s.sphere(DARK, R * 0.8, undefined, 12).torus(['glow', HOT], R * 0.86, 0.045, { r: [0, Math.PI / 2, 0] }, TAU, 18); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.78; s.box(CREAM, 0.09, 0.05, 0.12, { p: [0, Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88], r: [a, 0, 0] }); } bolts(s, [[0.2, 0.2, 0.2], [-0.2, 0.2, 0.2], [0.2, -0.2, 0.2], [-0.2, -0.2, 0.2]], 0.03);
      s.add(part('head', 0, 0.06, 0, (q) => { q.cyl(BONE, 0.075, 0.1, 0.26, { p: [0, 0, 0] }, 'y', 8).sphere(PINK, 0.13, { p: [0, 0.18, 0] }, 10); eye(q, 0.12, [0, 0.19, 0.08], { seg: 12 }); brows(q, 0.12, [0, 0.19, 0.08], -0.45, PINK); q.cyl(RUBBER, 0.012, 0.012, 0.1, { p: [0, 0.34, 0] }, 'y', 5).ico(['glow', HOT], 0.035, 0, { p: [0, 0.4, 0] }); hose(q, [[0.09, 0.12, -0.05], [0.16, 0, -0.08], [0.08, -0.12, -0.04]], 0.016); })); }));
    return root;
  },
  colliders: [{ k: 'ball', r: R + 0.03, p: [0, R, 0] }],
  parts: [{ name: 'head', node: 'head', follow: true, hp: Infinity, mult: 3, weak: 'DEFUSED', shut: true, colliders: [{ k: 'ball', r: 0.17, p: [0, R + 0.25, 0.06] }] }], // folded away inside the ball until he unrolls
  onHit(p, h) { if (p.parts.head!.shut) h.part = undefined; hitRock(p, h, 0.7); singe(p, h); },
  onUpdate(p, dt, w) {
    const b = p.bot!, s = p.state, L = limbs(p, 'roll', 'core', 'cap_l', 'cap_r', 'head'), r = rock(p, dt); if (!smoulder(p, dt, w)) return; const v = Math.hypot(b.vel.x, b.vel.z); s.t = (s.t ?? rand(4)) + dt;
    s.open = damp(s.open ?? 0, s.fuse > 0 ? 1 : 0, s.fuse > 0 ? 13 : 8, dt); const o = s.open as number; L.cap_l.position.x = 0.07 + o * 0.3; L.cap_r.position.x = -L.cap_l.position.x; L.cap_l.rotation.z = -o * 0.75; L.cap_r.rotation.z = o * 0.75; L.head.position.y = 0.06 + o * 0.36; L.head.scale.setScalar(0.35 + o * 0.65); w.open(p, 'head', s.fuse > 0 && o > 0.6);
    if (s.fuse > 0) {
      s.fuse -= dt; const q = Math.round(L.roll.rotation.x / TAU) * TAU, u = 1.05 - s.fuse, blink = Math.sin(s.fuse * s.fuse * 42) > 0; L.roll.rotation.x = damp(L.roll.rotation.x, q, 16, dt); L.roll.rotation.z = Math.sin(s.t * 47) * 0.05 * u + r.z * 0.5; L.roll.position.y = R + 0.06 + Math.abs(Math.sin(s.t * 21)) * 0.05 * u; L.head.rotation.y = Math.sin(s.t * 8) * 0.8 * Math.max(0, 1 - u * 1.4); L.roll.scale.setScalar(1 + u * 0.22 * (blink ? 1.1 : 0.9)); glow(p, blink ? 1.2 + u : 0.1); w.face(p); // looks left, looks right, looks sorry
      if ((s.beep -= dt) <= 0) { s.beep = 0.04 + s.fuse * 0.2; w.audio.play('bot_beep', { pos: p.center, gain: 0.7, pitch: 1.9 - s.fuse * 0.7 }); } if (s.fuse <= 0) w.destroy(p, { source: 'script', foe: true }); return;
    }
    L.roll.rotation.x += (v * dt) / R; L.roll.rotation.z = Math.sin(s.t * 3.1) * 0.12 * Math.min(1, v / 3) + r.z * 0.6; L.roll.position.y = R + Math.abs(Math.sin(L.roll.rotation.x * 1.5)) * 0.05 * Math.min(1, v / 4);
    if (b.stun > 0) { b.tint.setRGB(0.6, 0.6, 0.6); return; } glow(p, 0); if (v > 1 && (s.tick = (s.tick ?? 0) - v * dt) <= 0) { s.tick = 1.1; const d = p.pos.distanceTo(w.playerPos); if (d < 18) w.audio.play('clank', { pos: p.pos, gain: 0.22 * (1 - d / 22), pitch: rand(0.5, 0.65) }); }
    if (w.walk(p, undefined, { speed: 5.6 * Math.min(1, 0.35 + b.age * 0.5) }) < 2.2 && w.sees(p) && w.mayAttack(p, 'melee', 1.3)) { s.fuse = 1.05 + b.late; s.beep = 0; w.warn(p.pos, 3.4, s.fuse); chat(p, w, 1.8, 0.5); }
  },
  onDestroy(p, h, w) {
    const own = h.source === 'script' || !!h.foe, neat = !!h.weak && h.part === 'head', c = p.center.clone(), d = c.distanceTo(w.playerEye), pals = w.bots.filter((q) => q !== p && q.alive && !q.def.bot!.still && q.center.distanceTo(c) < 4.4); w.fx.burst(c, 'sparks', 22, 1.6); w.fx.burst(c, 'confetti', 40, 1.5); w.audio.play('party_horn', { pos: c, gain: 0.55, pitch: rand(0.9, 1.3) });
    for (const n of ['cap_l', 'cap_r']) fling(p, n, w, h.dir, 1.8, { lights: 0.4, trail: 'smoke' }); w.explode(c, { style: 'he', radius: 3.7, damage: 320, force: 10, by: p, ...(own ? { hurt: 32 } : d < 3 && !neat ? { hurt: 16 } : {}) }); // yours to set off, so from a distance it is yours to profit from. Through the eye it is yours from close up as well
    if (!own) w.after(0.3, () => { const n = pals.filter((q) => !q.alive).length; if (n) w.bonus(c, `PARTY OF ${n + 1}`, 30 * n); else if (p.state.fuse > 0 && !neat) w.bonus(c, 'PARTY POOPER', 20); }); return true;
  },
};
