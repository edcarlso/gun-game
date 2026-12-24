import * as THREE from 'three';
import { clamp, damp, rand } from '../../core/math';
import type { RobotDef } from './core';
import { aerial, bolts, BONE, brows, CHROME, DARK, eye, flattened, fling, gait, glow, hitRock, hose, joint, limbs, part, pop, reel, remark, rock, rod, SHELL, singe, smoulder, STEEL, chat, talon } from './kit';

/** Six-legged red crab with far too much claw. Loses the claws, keeps the attitude: it will headbutt you instead. */
const _v = new THREE.Vector3(), RED = SHELL.claw, SIDES = [['l', 1], ['r', -1]] as const, HULL = 0.7;
const TRIPOD = { a: [[1, 0.34], [-1, 0], [1, -0.34]], b: [[-1, 0.34], [1, 0], [-1, -0.34]] } as const;

export const CLAW: RobotDef = {
  id: 'bot_claw', name: 'Manicurist', value: 90, hp: 90, material: 'metal', mass: 70, bot: { weight: 1, r: 0.42, h: 1.25, speed: 5, turn: 9, eye: [0, 0.95, 0.4], plate: [46, 90] },
  model: () => {
    const root = new THREE.Group();
    for (const n of ['a', 'b'] as const) root.add(part(`legs_${n}`, 0, 0, 0, (s) => { for (const [d, z] of TRIPOD[n]) { const f = z * 1.75; rod(s, BONE, [d * 0.26, 0.6, z * 0.8], [d * 0.56, 0.84, f], 0.05, 0.042, 5); s.ico(STEEL, 0.062, 0, { p: [d * 0.56, 0.84, f] }); rod(s, RED, [d * 0.56, 0.84, f], [d * 0.64, 0.4, f * 1.1], 0.058, 0.035, 5); rod(s, STEEL, [d * 0.64, 0.4, f * 1.1], [d * 0.7, 0, f * 1.14], 0.03, 0.007, 5); } }));
    root.add(part('hull', 0, HULL, 0, (s) => {
      s.sphere(RED, 0.44, { p: [0, 0.05, -0.04], s: [1.02, 0.56, 1.1] }, 14).sphere(DARK, 0.4, { p: [0, -0.04, -0.02], s: [0.98, 0.5, 1.05] }, 8); // carapace over a dark belly
      for (const z of [-0.36, -0.16, 0.04]) s.cyl(DARK, 0.415 - Math.abs(z + 0.08) * 0.34, 0.415 - Math.abs(z + 0.08) * 0.34, 0.028, { p: [0, 0.06, z], s: [1.06, 0.58, 1] }, 'z', 14); for (const [d] of [[1], [-1]] as const) rod(s, STEEL, [d * 0.12, 0.27, -0.2], [d * 0.2, 0.46, -0.4], 0.035, 0.004, 5);
      bolts(s, [[0.3, 0.2, 0.1], [-0.3, 0.2, 0.1], [0.3, 0.2, -0.2], [-0.3, 0.2, -0.2]], 0.026, 'y'); s.cyl(BONE, 0.11, 0.17, 0.3, { p: [0, 0.27, 0.29], r: [0.45, 0, 0] }, 'y', 8); eye(s, 0.15, [0, 0.41, 0.42]); brows(s, 0.15, [0, 0.41, 0.42], 0.5, RED);
      s.box(DARK, 0.3, 0.08, 0.1, { p: [0, 0.02, 0.44] }); for (let i = 0; i < 5; i++) s.cone(CHROME, 0.022, 0.07, { p: [-0.11 + i * 0.055, 0, 0.485], r: [Math.PI, 0, 0] }, 'y', 4); aerial(s, [0.12, 0.3, -0.05], 0.3, 0.5); hose(s, [[0.2, 0.05, 0.3], [0.36, 0.16, 0.32], [0.42, 0.06, 0.2]]); hose(s, [[-0.2, 0.05, 0.3], [-0.36, 0.16, 0.32], [-0.42, 0.06, 0.2]]);
      for (const [n, d] of SIDES) s.add(part(`claw_${n}`, d * 0.42, 0.06, 0.2, (q) => {
        joint(q, 0.085, 0.13, [0, 0, 0]); rod(q, BONE, [0, 0, 0], [d * 0.16, 0.1, 0.2], 0.055, 0.05, 7); q.ico(STEEL, 0.07, 0, { p: [d * 0.16, 0.1, 0.2] }); rod(q, RED, [d * 0.16, 0.1, 0.2], [d * 0.06, 0.16, 0.44], 0.075, 0.12, 8); q.sphere(RED, 0.145, { p: [d * 0.05, 0.17, 0.5], s: [0.8, 1.05, 1] }, 8); bolts(q, [[d * 0.05, 0.17, 0.5]], 0.05, 'x');
        talon(q, [d * 0.05, 0.1, 0.56], 0.5, 0.062, [0, -0.45]); q.add(part(`snip_${n}`, d * 0.05, 0.22, 0.52, (j) => { talon(j, [0, 0.02, 0.02], 0.52, 0.066, [0, 0.42]); j.ico(STEEL, 0.07, 0); }));
      }));
    })); return root;
  },
  colliders: [{ k: 'box', half: [0.42, 0.26, 0.48], p: [0, 0.78, 0] }, { k: 'box', half: [0.6, 0.3, 0.45], p: [0, 0.32, 0] }],
  // The eye sits well clear of the body on purpose: pointing at the middle of him from ten metres must not find it.
  parts: [{ name: 'eye', node: 'hull', follow: true, hp: Infinity, mult: 3, weak: 'EYE TEST', colliders: [{ k: 'ball', r: 0.18, p: [0, 1.11, 0.46] }] }, ...SIDES.map(([n, d]) => ({ name: `claw_${n}`, node: `claw_${n}`, follow: true, hp: 48, mult: 0.7, value: 20, label: 'NAIL TRIM', colliders: [{ k: 'box' as const, half: [0.16, 0.24, 0.36] as const, p: [d * 0.48, 0.94, 0.85] as const }] }))],
  onHit(p, h, w) { if (flattened(p, h, w)) return true; hitRock(p, h); singe(p, h); return false; },
  onPart(p, n, _h, w) { const s = p.state; (s.loose ??= []).push({ o: limbs(p, 'snip_l', 'snip_r')[`snip_${n.slice(-1)}` as 'snip_l'], t: 2.6 }); s.wind = 0; s.cd = Math.max(s.cd ?? 0, 0.5); chat(p, w, 1.7, 0.5, 'bot_hurt'); },
  onUpdate(p, dt, w) {
    const b = p.bot!, s = p.state, me = w.playerPos, L = limbs(p, 'hull', 'legs_a', 'legs_b', 'claw_l', 'claw_r', 'snip_l', 'snip_r'), r = rock(p, dt); if (!smoulder(p, dt, w)) return;
    const g = gait(p, dt, w, 0.42, { gain: 0.22, pitch: 1.5 }), pace = s.pace as number; s.cd = (s.cd ?? 0.4) - dt; s.t = (s.t ?? rand(6)) + dt;
    L.legs_a.rotation.y = Math.sin(g) * 0.3 * pace; L.legs_b.rotation.y = -Math.sin(g) * 0.3 * pace; L.legs_a.position.y = Math.max(0, Math.cos(g)) * 0.13 * pace; L.legs_b.position.y = Math.max(0, -Math.cos(g)) * 0.13 * pace;
    for (const x of (s.loose ?? []) as { o: THREE.Object3D; t: number }[]) if ((x.t -= dt) > 0) x.o.rotation.x = -Math.max(0, Math.sin(x.t * 19)) * 0.7; // a severed claw takes a while to hear about it
    const arms = SIDES.filter(([n]) => p.parts[`claw_${n}`]!.alive), d = Math.hypot(me.x - p.pos.x, me.z - p.pos.z), up = Math.abs(me.y - p.pos.y) < 1.5; let pitch = 0, lift = 0, raise = 0.1, gape = 0.25 + Math.max(0, Math.sin(s.t * 7 + p.uid)) * 0.35, lean = 0, k = 14;
    const pose = () => { const h = L.hull; h.position.y = damp(h.position.y, HULL + lift + Math.abs(Math.sin(g)) * 0.05 * pace, k, dt); h.position.z = damp(h.position.z, lean, k * 1.4, dt); h.rotation.x = damp(h.rotation.x, pitch, k, dt) + r.x * 0.35; h.rotation.z = Math.sin(g) * 0.07 * pace + r.z; for (const [n, q] of arms) { const c = L[`claw_${n}`], solo = s.arm && arms.length > 1 && s.arm !== q; c.rotation.x = damp(c.rotation.x, -(solo ? 0.15 : raise) + Math.sin(s.t * 3 + q) * 0.09, k, dt); c.rotation.y = damp(c.rotation.y, q * (solo ? 0.1 : s.wind > 0 ? 0.55 : s.hit > 0 ? -0.5 : 0.12), k, dt); L[`snip_${n}`].rotation.x = damp(L[`snip_${n}`].rotation.x, -(solo ? 0.3 : gape), 26, dt); } };
    if (b.stun > 0) { s.wind = s.dash = 0; reel(p); pitch = -0.25; raise = 0.9; gape = 0.1; lift = -0.12; pose(); return; }

    if (!arms.length) { // no claws left: use your head
      if (s.dash > 0) { s.dash -= dt; glow(p, 1.4); pitch = 0.5; lean = 0.18; lift = -0.05; const v = Math.hypot(b.vel.x, b.vel.z); w.walk(p, s.goal, { speed: 8.5 }); if (d < 1.35 && up) { w.hurt(8, p.center, { knock: 4 }); w.audio.play('clank', { pos: p.center, gain: 0.8, pitch: 0.8 }); s.dash = 0; s.cd = 1.4; s.daze = 0.5; } else if (s.dash <= 0 || (s.dash < 0.55 && v < 1.2)) { s.dash = 0; s.cd = 1.2; s.daze = 1; w.audio.play('clank', { pos: p.center, gain: 0.5, pitch: 1.3 }); w.fx.burst(p.center, 'sparks', 8, 0.8); } pose(); return; }
      if (s.wind > 0) { s.wind -= dt; glow(p, 1.2); pitch = -0.4; lean = -0.2; w.face(p); L.legs_a.rotation.y = Math.sin(s.t * 40) * 0.2; L.legs_b.rotation.y = -L.legs_a.rotation.y; if (s.wind <= 0) { s.dash = 0.9; s.goal = p.pos.clone().add(new THREE.Vector3(me.x - p.pos.x, 0, me.z - p.pos.z).setLength(d + 2.5)); } pose(); return; } // pawing the ground
      if ((s.daze = (s.daze ?? 0) - dt) > 0) { reel(p); L.hull.rotation.y = Math.sin(s.t * 11) * 0.35; pose(); return; } L.hull.rotation.y = 0; glow(p, 0); w.walk(p, undefined, { stop: 2.6, speed: 4 }); if (d < 5 && up && s.cd <= 0 && w.sees(p) && w.mayAttack(p, 'melee', 1.6)) { s.wind = 0.65 + b.late; w.audio.play('bot_arm', { pos: p.center, gain: 0.4, pitch: 1.6 }); } pose(); return;
    }
    if (s.wind > 0) { // rears up, claws wide, then all of it at once
      s.wind -= dt; glow(p, 1 + (0.5 - s.wind)); pitch = -0.5; lift = 0.14; raise = 1.05; gape = 0.95; lean = -0.12; w.walk(p, undefined, { stop: 1.1, speed: 1.6 });
      if (s.wind <= 0) { s.hit = 0.26; s.did = false; s.cd = 1; w.audio.play('bot_swipe', { pos: p.center, gain: 0.8, pitch: rand(0.9, 1.15) }); }
    } else if (s.hit > 0) { s.hit -= dt; glow(p, 0.6); k = 30; pitch = 0.4; lean = 0.3; raise = -0.35; gape = 0; w.walk(p, undefined, { stop: 0.9, speed: 6.5 }); if (!s.did && s.hit < 0.18) { s.did = true; w.audio.play('clank', { pos: p.center, gain: 0.35, pitch: 1.7 }); if (d < 1.75 && up) { w.hurt(arms.length > 1 && !s.arm ? 12 : 9, p.center, { knock: 2.2 }); s.gloat = 0.7; } } }
    else if (s.gloat > 0) { s.gloat -= dt; glow(p, 0); raise = 0.8; gape = Math.sin(s.t * 26) > 0 ? 0.8 : 0; lift = Math.abs(Math.sin(s.t * 13)) * 0.12; w.walk(p, _v.set(p.pos.x * 2 - me.x, 0, p.pos.z * 2 - me.z), { speed: 2, face: me }); } // applause
    else {
      glow(p, 0); const far = clamp((d - 3) / 4), a = Math.sin(s.t * 1.7 + p.uid * 2.4) * 1.35 * far; _v.set(me.x + ((me.z - p.pos.z) / (d || 1)) * a, me.y, me.z - ((me.x - p.pos.x) / (d || 1)) * a); w.walk(p, _v, { stop: 0.95 * (1 - far), speed: 5 * (0.82 + 0.4 * Math.max(0, Math.sin(s.t * 4.2 + p.uid))) }); pitch = 0.1 * pace;
      if (s.t > (s.next ?? 3)) { s.next = s.t + rand(2, 5); if (d < 12) w.audio.play('clank', { pos: p.center, gain: 0.16, pitch: rand(1.8, 2.3) }); s.arm = 0; } if (d < 1.65 && up && s.cd <= 0 && w.mayAttack(p, 'melee', 1)) { s.wind = 0.48 + b.late; s.arm = arms.length > 1 && Math.random() < 0.5 ? (Math.random() < 0.5 ? 1 : -1) : 0; chat(p, w, 1.9, 0.3); }
    } pose();
  },
  onDestroy(p, h, w) {
    const k = h.source === 'blast' ? 1.6 : 1, L = limbs(p, 'snip_l', 'snip_r'), bare = !p.parts.claw_l!.alive && !p.parts.claw_r!.alive; pop(p, h, w, 0.9);
    for (const [n] of SIDES) { let t = 0; const j = L[`snip_${n}`]; fling(p, `claw_${n}`, w, h.dir, k, { act: (_o, dt) => { if ((t += dt) < 2.4) j.rotation.x = -Math.max(0, Math.sin(t * (21 - t * 5))) * 0.8; } }); }
    fling(p, 'hull', w, h.dir, k, { lights: 1.1, trail: 'smoke', up: 1 }); fling(p, 'legs_a', w, h.dir, k * 0.7, { spin: 14 }); w.audio.play('bot_die', { pos: p.center, gain: 0.55, pitch: rand(1.35, 1.6) });
    if (bare && !h.foe) w.bonus(p.center, 'STILL CLOCKED IN', 25); else remark(p, h, w, 15, { fire: ['WELL DONE CRAB', 'MELTED BUTTER'], blast: ['CRAB CAKES', 'SHELL COMPANY'], close: ['HANDS OFF', 'BAD MANNERS'], far: ['BY APPOINTMENT ONLY', 'NO WALK-INS'], any: ['NAILED IT'] }); return true;
  },
};

