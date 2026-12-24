import * as THREE from 'three';
import { clamp, damp, rand } from '../../core/math';
import { aim, tip, type RobotDef } from './core';
import { aerial, AMBER, barrel, bolts, BONE, CHROME, CREAM, DARK, eye, flattened, fling, gait, glow, hitRock, hose, INK, joint, limbs, part, pop, reel, remark, rock, rod, SHELL, singe, smoulder, STEEL, chat, watch } from './kit';

/** A blue filing cabinet with a tie, chicken legs and two laser pistols. Shoot the guns off and it is just a cabinet. Shoot the head off and it guesses. */
const BLUE = SHELL.laser, SIDES = [['l', 1], ['r', -1]] as const, HIP = 0.92, _v = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);

export const LASER: RobotDef = {
  id: 'bot_laser', name: 'Desk Trooper', value: 130, hp: 130, material: 'metal', mass: 85, bot: { weight: 1.4, r: 0.4, h: 1.95, speed: 2.8, eye: [0, 1.75, 0.2], plate: [50, 100] },
  model: () => {
    const root = new THREE.Group();
    for (const [n, d] of SIDES) root.add(part(`leg_${n}`, d * 0.17, HIP, 0, (s) => { joint(s, 0.085, 0.13, [0, 0, 0]); rod(s, BONE, [0, 0, 0], [0, -0.38, 0.13], 0.07, 0.055, 7); s.ico(STEEL, 0.072, 0, { p: [0, -0.38, 0.13] }); rod(s, BLUE, [0, -0.38, 0.13], [0, -0.72, -0.13], 0.075, 0.045, 7); rod(s, STEEL, [0, -0.72, -0.13], [0, -0.88, 0], 0.035, 0.035, 6); s.box(DARK, 0.15, 0.06, 0.3, { p: [0, -0.89, 0.06] }); for (const x of [-0.05, 0.05]) s.box(STEEL, 0.045, 0.05, 0.1, { p: [x, -0.895, 0.24] }); }));
    root.add(part('hull', 0, HIP, 0, (s) => {
      s.cyl(BONE, 0.16, 0.2, 0.16, { p: [0, 0.03, 0] }, 'y', 10); s.rbox(BLUE, 0.54, 0.6, 0.34, 0.04, { p: [0, 0.42, 0] }, 1); // the cabinet: two drawers, handles, a label nobody filled in
      for (const y of [0.27, 0.55]) { s.box(BLUE, 0.44, 0.24, 0.03, { p: [0, y, 0.175] }); s.box(DARK, 0.47, 0.27, 0.01, { p: [0, y, 0.166] }); s.box(CHROME, 0.14, 0.025, 0.03, { p: [0.12, y + 0.02, 0.2] }); s.box(CREAM, 0.09, 0.05, 0.01, { p: [-0.14, y + 0.03, 0.194] }); }
      s.box(['paint', '#d3322a'], 0.07, 0.07, 0.03, { p: [0, 0.66, 0.205] }).box(['paint', '#d3322a'], 0.085, 0.3, 0.02, { p: [0, 0.5, 0.215] }).box(['paint', '#d3322a'], 0.07, 0.07, 0.02, { p: [0, 0.345, 0.215], r: [0, 0, Math.PI / 4] }).box(CREAM, 0.26, 0.05, 0.05, { p: [0, 0.71, 0.17] }); // dressed for work
      s.box(DARK, 0.3, 0.4, 0.12, { p: [0, 0.42, -0.21] }); for (const x of [-0.08, 0.08]) s.cyl(STEEL, 0.05, 0.05, 0.34, { p: [x, 0.44, -0.27] }, 'y', 8); s.cyl(BONE, 0.075, 0.1, 0.12, { p: [0, 0.76, 0] }, 'y', 8).sphere(['glow', AMBER], 0.085, { p: [0, 0.85, 0] }, 8); /* what the head was sitting on */ hose(s, [[0.12, 0.6, -0.28], [0.2, 0.82, -0.2], [0.06, 0.86, -0.08]], 0.02); for (const [, d] of SIDES) s.sphere(BLUE, 0.13, { p: [d * 0.33, 0.62, 0], s: [1, 0.9, 1.1] }, 8);
      s.add(part('head', 0, 0.8, 0, (q) => { q.sphere(BLUE, 0.19, { p: [0, 0.15, -0.02], s: [1, 0.95, 1.05] }, 12).cyl(BONE, 0.2, 0.2, 0.045, { p: [0, 0.1, -0.02] }, 'y', 12); eye(q, 0.12, [0, 0.16, 0.17], { lid: 0.45, brow: 0, shell: BLUE }); for (const [, d] of SIDES) q.cyl(DARK, 0.06, 0.06, 0.05, { p: [d * 0.2, 0.15, -0.02] }, 'x', 8); aerial(q, [0.13, 0.28, -0.04], 0.3, 0.3); aerial(q, [-0.13, 0.28, -0.04], 0.24, -0.3); }));
      for (const [n, d] of SIDES) s.add(part(`gun_${n}`, d * 0.38, 0.62, 0, (q) => { joint(q, 0.075, 0.12, [0, 0, 0]); rod(q, BONE, [0, 0, 0], [d * 0.08, -0.17, 0.12], 0.05, 0.045, 7); q.ico(STEEL, 0.058, 0, { p: [d * 0.08, -0.17, 0.12] }); rod(q, BLUE, [d * 0.08, -0.17, 0.12], [d * 0.01, -0.05, 0.38], 0.055, 0.05, 7); q.box(DARK, 0.085, 0.1, 0.1, { p: [0, -0.05, 0.42] }); // pistol: big enough to notice
        q.box(CREAM, 0.085, 0.11, 0.26, { p: [0, 0.03, 0.52] }).box(DARK, 0.06, 0.16, 0.07, { p: [0, -0.08, 0.45], r: [0.25, 0, 0] }).sphere(['glow', new THREE.Color(0.45, 2.1, 0.3) as unknown as string], 0.045, { p: [0, 0.1, 0.46] }, 8); barrel(q, [0, 0.03, 0.62], 0.24, 0.034, { rings: 3 }); bolts(q, [[d * 0.045, 0.03, 0.46]], 0.018, 'x'); }));
    })); return root;
  },
  colliders: [{ k: 'box', half: [0.3, 0.34, 0.24], p: [0, 1.32, 0] }, { k: 'box', half: [0.28, 0.48, 0.2], p: [0, 0.48, 0] }],
  parts: [{ name: 'head', node: 'head', follow: true, hp: 56, mult: 3, weak: 'HEADHUNTED', value: 25, label: 'LOST HIS HEAD', colliders: [{ k: 'ball', r: 0.23, p: [0, 1.88, 0.06] }] }, { name: 'neck', node: 'hull', follow: true, hp: Infinity, mult: 3, weak: 'HEADHUNTED', shut: true, colliders: [{ k: 'ball', r: 0.15, p: [0, 1.76, 0] }] }, ...SIDES.map(([n, d]) => ({ name: `gun_${n}`, node: `gun_${n}`, follow: true, hp: 42, mult: 0.6, value: 25, label: 'DISARMED', colliders: [{ k: 'box' as const, half: [0.1, 0.13, 0.36] as const, p: [d * 0.4, 1.5, 0.45] as const }] }))],
  onHit(p, h, w) { if (h.part === 'neck' && p.parts.neck!.shut) h.part = h.aim ? undefined : 'head'; if (flattened(p, h, w)) return true; hitRock(p, h); singe(p, h); if (p.parts.head!.alive) p.state.flinch = 0.25; return false; },
  onPart(p, n, _h, w) { const s = p.state; s.shots = 0; s.cd = 0.5; if (n === 'head') w.open(p, 'neck'); chat(p, w, n === 'head' ? 0.6 : 1.5, 0.5, 'bot_hurt'); if (!p.parts.gun_l!.alive && !p.parts.gun_r!.alive) s.panic = 2.2; },
  onUpdate(p, dt, w) {
    const b = p.bot!, s = p.state, L = limbs(p, 'hull', 'head', 'gun_l', 'gun_r', 'leg_l', 'leg_r'), r = rock(p, dt); if (!smoulder(p, dt, w)) return; const g = gait(p, dt, w, 0.62, { gain: 0.32 }), pace = s.pace as number, eyeAt = w.playerEye, blind = !p.parts.head!.alive, guns = SIDES.filter(([n]) => p.parts[`gun_${n}`]!.alive), far = p.pos.distanceTo(w.playerPos);
    s.cd = (s.cd ?? rand(0.6, 1.6)) - dt; s.move = (s.move ?? 0) - dt; s.t = (s.t ?? rand(5)) + dt; s.flinch = (s.flinch ?? 0) - dt; const back = b.vel.x * Math.sin(b.yaw) + b.vel.z * Math.cos(b.yaw) < -0.2 ? -1 : 1;
    L.leg_l.rotation.x = -Math.sin(g) * 0.62 * pace * back; L.leg_r.rotation.x = Math.sin(g) * 0.62 * pace * back; L.leg_l.position.y = HIP + Math.max(0, Math.cos(g)) * 0.09 * pace; L.leg_r.position.y = HIP + Math.max(0, -Math.cos(g)) * 0.09 * pace;
    const pose = (pitch: number, arm: (q: number, n: 'l' | 'r') => number, k = 12) => { const h = L.hull; h.position.y = HIP - 0.03 + Math.abs(Math.cos(g)) * 0.05 * pace + Math.sin(s.t * 2.1) * 0.008; h.rotation.x = damp(h.rotation.x, pitch, k, dt) + r.x * 0.35; h.rotation.z = Math.sin(g) * 0.05 * pace + r.z; h.rotation.y = Math.sin(g) * 0.1 * pace; for (const [n, q] of guns) { const o = L[`gun_${n}`]; s[`k${n}`] = damp(s[`k${n}`] ?? 0, 0, 11, dt); o.rotation.x = damp(o.rotation.x, arm(q, n), k, dt) - s[`k${n}`]; } };
    if (b.stun > 0) { s.shots = 0; reel(p); L.head.rotation.z = Math.sin(s.t * 30) * 0.4; pose(-0.3, (q) => -1.5 + Math.sin(s.t * 23 + q) * 0.6); return; }
    if (!blind) { watch(p, 'head', w, dt); L.head.rotation.z = damp(L.head.rotation.z, s.flinch > 0 ? 0.35 : Math.sin(s.t * 0.9 + p.uid) > 0.75 ? 0.28 : 0, 8, dt); } else if (Math.random() < dt * 14) w.fx.burst(tip(p, 'hull', 0, 0.84, 0), 'sparks', 3, 0.6, Y);

    if (!guns.length) { // unarmed: first the panic, then the consequences
      glow(p, 0); if (s.panic > 0) { s.panic -= dt; if ((s.turn = (s.turn ?? 0) - dt) <= 0) { s.turn = 0.45; const a = rand(6.28); s.goal = p.pos.clone().add(_v.set(Math.sin(a) * 4, 0, Math.cos(a) * 4)); chat(p, w, 2.1, 0.35); } w.walk(p, s.goal, { speed: 5 }); L.hull.rotation.y = Math.sin(s.t * 18) * 0.4; pose(-0.15, () => 0); return; }
      if (s.wind > 0) { s.wind -= dt; glow(p, 1.2); w.walk(p, undefined, { stop: 0.9, speed: 1.5 }); pose(s.wind > 0.12 ? -0.55 : 0.75, () => 0, s.wind > 0.12 ? 10 : 34); if (s.wind <= 0) { s.cd = 1.3; w.audio.play('bot_swipe', { pos: p.center, gain: 0.4, pitch: 0.8 }); if (far < 1.7) { w.hurt(7, p.center, { knock: 3 }); w.audio.play('clank', { pos: p.center, gain: 0.7, pitch: 0.7 }); } } return; }
      const d = w.walk(p, undefined, { stop: 0.95, speed: 4.2 }); if (d < 1.5 && s.cd <= 0 && w.mayAttack(p, 'melee', 1)) { s.wind = 0.6 + b.late; w.audio.play('bot_beep', { pos: p.center, gain: 0.3, pitch: 0.7 }); } pose(0.18, () => 0); return;
    }
    const sees = w.sees(p); if (s.move <= 0) { s.goal = w.spot(p, rand(6.5, 10)); s.move = rand(2.2, 4); }
    if (!s.met && sees && b.age > 0.6) { s.met = 1; s.point = 0.8; chat(p, w, 1.15, 0.55); } s.point = (s.point ?? 0) - dt; // THERE he is
    if (s.duck) { s.lost = 0; if (s.cd > 0.75) { w.walk(p, s.duck, { stop: 0.1, face: eyeAt, speed: 3.6 }); glow(p, 0); pose(0.42, () => 0.9); return; } s.duck = null; s.goal = s.back; s.move = 2.4; } // steps behind something, counts to one, comes back out where he was
    s.lost = sees ? 0 : (s.lost ?? 0) + dt; if (s.goal && (sees || (far < 14 && s.lost < 5))) { if (w.walk(p, s.goal, { stop: 0.4, face: blind ? _v.set(p.pos.x + Math.sin(s.t * 1.3), 0, p.pos.z + Math.cos(s.t * 1.3)) : eyeAt, speed: s.shots > 0 ? 0.7 : 2.5 }) < 0.5 && s.move > 1) s.move = 1; } else w.walk(p, undefined, { stop: s.lost < 5 ? 6 : 1.4 }); // he is behind something: go and look
    const flat = Math.max(2, far), aimX = clamp(Math.atan2(p.pos.y + 1.5 - (eyeAt.y - 0.35), flat), -0.7, 0.7);
    if (s.shots > 0) {
      if (!sees && !blind && !s.fired) { s.shots = 0; return; } glow(p, s.fired ? 0.5 : 0.8 + (0.65 - s.wt) * 1.2); w.mayAttack(p, 'shoot'); pose(-0.05, () => aimX, 18);
      if ((s.wt -= dt) <= 0) { s.shots--; s.fired = true; s.wt = guns.length > 1 ? 0.26 : 0.4; const [n] = guns[s.shots % guns.length]!, m = tip(p, `gun_${n}`, 0, 0.03, 0.9), a = blind ? _v.set(Math.sin(b.yaw + rand(-0.6, 0.6)), rand(-0.15, 0.3), Math.cos(b.yaw + rand(-0.6, 0.6))).clone() : aim(w, m); w.bolt(m, a, { damage: 7 }); w.fx.muzzleFlash(m, a, 0.5, 0x7dff5a, 'world'); w.audio.play('laser', { pos: m, gain: 0.6, pitch: rand(0.95, 1.1) }); s[`k${n}`] = 0.5; if (!s.shots) { s.cd = rand(1.3, 2.3); if (!blind && (s.duck = w.cover(p))) { s.back = p.pos.clone(); s.cd = 1.9; } } }
    } else {
      glow(p, 0); const idle = s.point > 0 ? 0 : 0.75 + Math.sin(s.t * 1.4 + p.uid) * 0.12; pose(0.02, (q) => (s.point > 0 && q > 0 ? aimX - Math.sin(s.t * 14) * 0.12 : sees && s.cd < 0.5 ? aimX * 0.7 : idle));
      if (s.cd <= 0 && far < 26 && (blind || (sees && w.face(p, eyeAt) < 0.4)) && w.mayAttack(p, 'shoot')) { s.shots = guns.length > 1 ? (Math.random() < 0.35 ? 3 : 2) : 1; s.fired = false; s.wt = 0.62 + b.late; w.audio.play('bot_beep', { pos: p.center, gain: 0.35, pitch: 1.4 }); }
    }
  },
  onDestroy(p, h, w) {
    const k = h.source === 'blast' ? 1.6 : 1, odd = !p.parts.head!.alive; pop(p, h, w); fling(p, 'gun_l', w, h.dir, k); fling(p, 'gun_r', w, h.dir, k); fling(p, 'head', w, h.dir, k, { up: 2.4, lights: 1.4 }); fling(p, 'hull', w, h.dir, k * 0.9, { trail: 'smoke', lights: 0.5 }); fling(p, 'leg_l', w, h.dir, k * 0.6); w.fx.burst(p.center, 'paper', 14, 1.4); w.audio.play('bot_die', { pos: p.center, gain: 0.65, pitch: rand(0.95, 1.15) });
    if (odd && !h.foe) w.bonus(p.center, 'HEADLESS OFFICE', 25); else remark(p, h, w, 15, { fire: ['FIRED', 'BURNOUT'], blast: ['DOWNSIZED', 'OPEN PLAN'], far: ['REMOTE WORK', 'OUT OF OFFICE'], close: ['EXIT INTERVIEW', 'PERSONAL SPACE'], any: ['LAID OFF', 'TIE GAME'] }); return true;
  },
};
