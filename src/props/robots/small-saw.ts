import * as THREE from 'three';
import { clamp, damp, rand } from '../../core/math';
import { local, node, type RobotDef } from './core';
import { aerial, AMBER, bolts, BONE, brows, CHROME, DARK, eye, fling, glow, GREEN, HOTRED, hitRock, limbs, part, pop, reel, remark, rock, rod, SHELL, singe, smoulder, STEEL, chat, INK } from './kit';

/** A yellow bowling ball in a propeller beanie, holding a circular saw by the middle. Weaves, thinks about it, dives where you just were. Clip it and it goes for a last ride round the room. */
const YEL = SHELL.saw, _v = new THREE.Vector3(), TILT = 0.95;

export const SAW: RobotDef = {
  id: 'bot_saw', name: 'Pizza Cutter', value: 70, hp: 45, material: 'metal', mass: 14, bot: { weight: 0.7, r: 0.4, h: 0.6, speed: 6, fly: 2.3, turn: 8, eye: [0, 0.32, 0.25], knock: 1.3, plate: [60, 90] /* a magnum round still does for it */ },
  model: () => {
    const root = new THREE.Group(); root.add(part('hull', 0, 0.3, 0, (s) => {
      s.sphere(YEL, 0.25, { p: [0, 0.04, 0] }, 14).cyl(INK, 0.253, 0.253, 0.05, { p: [0, 0, 0] }, 'y', 14).cyl(BONE, 0.09, 0.16, 0.12, { p: [0, -0.2, 0.05] }, 'y', 8); eye(s, 0.14, [0, 0.1, 0.2], { color: GREEN }); brows(s, 0.14, [0, 0.1, 0.2], 0.55, YEL); bolts(s, [[0.19, 0.18, 0.08], [-0.19, 0.18, 0.08], [0.2, 0.12, -0.12], [-0.2, 0.12, -0.12]], 0.022, 'x');
      for (const d of [-1, 1]) { s.box(YEL, 0.2, 0.03, 0.14, { p: [d * 0.3, 0.02, -0.08], r: [0, d * 0.35, d * 0.25] }); s.ico(['glow', HOTRED], 0.03, 0, { p: [d * 0.4, 0.05, -0.1] }); rod(s, STEEL, [d * 0.12, -0.12, 0.08], [d * 0.05, -0.2, 0.36], 0.026, 0.022, 6); } s.cyl(STEEL, 0.02, 0.028, 0.14, { p: [0, 0.32, 0] }, 'y', 6); aerial(s, [0.06, 0.2, -0.18], 0.2, 0.7);
      s.add(part('fan', 0, 0.4, 0, (q) => { q.cyl(STEEL, 0.06, 0.1, 0.03, { p: [0, 0.015, 0] }, 'y', 8).sphere(['glow', AMBER], 0.1, { p: [0, 0.07, 0] }, 8); for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; q.box(i ? CHROME : ['paint', '#d42a22'], 0.3, 0.012, 0.07, { p: [Math.cos(a) * 0.17, 0, -Math.sin(a) * 0.17], r: [0.3, a, 0] }); } }));
      s.add(part('arm', 0, -0.22, 0.36, (a) => { a.ico(DARK, 0.05, 0); a.add(part('blade', 0, 0, 0, (q) => { q.cyl(CHROME, 0.33, 0.33, 0.022, undefined, 'y', 22).cyl(['paint', '#d42a22'], 0.13, 0.13, 0.034, undefined, 'y', 12).cyl(STEEL, 0.045, 0.045, 0.06, undefined, 'y', 6); for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; q.cone(STEEL, 0.055, 0.13, { p: [Math.cos(t) * 0.345, 0, Math.sin(t) * 0.345], r: [Math.PI / 2, 0, -t + 0.5], s: [1, 1, 0.3] }, 'y', 3); } for (let i = 0; i < 4; i++) { const t = (i / 4) * Math.PI * 2; q.cyl(DARK, 0.03, 0.03, 0.026, { p: [Math.cos(t) * 0.23, 0, Math.sin(t) * 0.23] }, 'y', 6); } })); }));
    })); return root;
  },
  colliders: [{ k: 'ball', r: 0.36, p: [0, 0.32, 0.02] }, { k: 'ball', r: 0.32, p: [0, 0.14, 0.36] }],
  parts: [{ name: 'fan', node: 'fan', follow: true, hp: Infinity, mult: 3, weak: 'HATS OFF', colliders: [{ k: 'cyl', r: 0.27, h: 0.2, p: [0, 0.75, 0] }] }],
  onSpawn(p, w) { p.state.loop = w.own(w.audio.loop('saw', { pos: p.pos, gain: 0.22 })); p.state.side = Math.random() < 0.5 ? 1 : -1; },
  onHit(p, h, w) {
    hitRock(p, h, 1.6); singe(p, h); const s = p.state; if (s.spin > 0 && h.source === 'bullet') return true; /* already on its way out */ if (s.spin > 0 || h.part === 'fan' /* clean through the beanie: no last ride */ || h.source !== 'bullet' || h.damage < p.hp || h.damage > 200 || Math.random() < 0.3) return;
    p.hp = 1; s.spin = 1.7; s.dive = 0; s.dir = Math.random() < 0.5 ? 1 : -1; s.a = Math.atan2(h.dir.x, h.dir.z) + rand(-0.5, 0.5); pop(p, h, w, 0.6); chat(p, w, 2, 0.7, 'bot_hurt'); return true; // clipped: the kill arrives with the wall
  },
  onUpdate(p, dt, w) {
    const b = p.bot!, s = p.state, me = w.playerPos, eyeAt = w.playerEye, L = limbs(p, 'hull', 'fan', 'arm', 'blade'), r = rock(p, dt, 90, 7), h = L.hull; if (!smoulder(p, dt, w)) return; s.t = (s.t ?? rand(5)) + dt; s.rev = damp(s.rev ?? 1, s.dive > 0 || s.spin > 0 ? 1.7 : b.stun > 0 || s.daze > 0 ? 0.35 : 1, 7, dt); L.blade.rotation.y += dt * 26 * s.rev; L.fan.rotation.y -= dt * 34 * (b.stun > 0 ? 0.4 : 1); s.loop?.set({ pos: p.pos, pitch: s.rev, gain: s.dive > 0 ? 0.5 : 0.22 });
    s.cd = (s.cd ?? rand(0.8, 2.2)) - dt; const fwd = b.vel.x * Math.sin(b.yaw) + b.vel.z * Math.cos(b.yaw), side = b.vel.x * Math.cos(b.yaw) - b.vel.z * Math.sin(b.yaw), pose = (pitch: number, tilt = TILT) => { h.rotation.x = damp(h.rotation.x, clamp(pitch + fwd * 0.05, -0.9, 0.9), 9, dt) + r.x * 0.3; h.rotation.z = damp(h.rotation.z, clamp(-side * 0.09, -0.7, 0.7), 8, dt) + r.z * 0.3; L.arm.rotation.x = damp(L.arm.rotation.x, tilt, 10, dt); h.position.y = 0.3 + Math.sin(s.t * 5) * 0.03; };
    if (s.spin > 0) { // the last ride
      s.spin -= dt; s.a += s.dir * dt * (4.5 - s.spin * 1.6); h.rotation.y += dt * 19 * s.dir; h.rotation.z = Math.sin(s.t * 13) * 0.8; h.rotation.x = 0.5; reel(p); w.fly(p, _v.set(p.pos.x + Math.sin(s.a) * 5, p.pos.y, p.pos.z + Math.cos(s.a) * 5), { speed: 10.5, height: Math.max(0.3, s.spin * 1.7) }); if ((s.puff = (s.puff ?? 0) - dt) <= 0) { s.puff = 0.05; w.fx.smoke(p.center, _v.set(0, 0.7, 0), 0.4, 0x2b2b30, 0.9); w.fx.burst(p.center, 'sparks', 2, 0.8); }
      const hit = s.spin < 1.45 && Math.hypot(b.vel.x, b.vel.z) < 4.5, pal = w.bots.find((q) => q !== p && q.alive && !q.def.bot!.still && q.center.distanceTo(p.center) < 0.6 + q.def.bot!.r); if (hit || pal || s.spin <= 0) { s.end = pal ? 'CARPOOL' : hit ? 'WALL ART' : 'LANDED IT'; w.destroy(p, { source: 'bullet', dir: b.vel.clone().normalize() }); } return;
    }
    if (b.stun > 0) { s.dive = 0; reel(p); pose(0.4); return; } if ((s.daze = (s.daze ?? 0) - dt) > 0) { reel(p); w.fly(p, p.pos, { speed: 0, height: 0.9 }); h.rotation.y = Math.sin(s.t * 9) * 0.6; pose(0.3); return; } h.rotation.y = damp(h.rotation.y, 0, 10, dt);
    const d = Math.hypot(me.x - p.pos.x, me.z - p.pos.z);
    if (s.dive > 0) {
      s.dive -= dt; const wind = s.dive > 0.95; if (wind) { glow(p, 1 + (1.5 - s.dive)); w.fly(p, _v.set(p.pos.x * 2 - me.x, 0, p.pos.z * 2 - me.z), { speed: 1.4, height: 2.7, face: eyeAt }); pose(-0.5, 1.45); s.goal = null; return; } // leans back, blade up, screaming
      glow(p, 1); if (!s.goal) { s.goal = _v.copy(me).addScaledVector(w.playerVel, 0.22).sub(p.pos).setY(0).setLength(d + 2.4).add(p.pos).setY(me.y).clone(); w.audio.play('whoosh', { pos: p.center, gain: 0.6, pitch: 1.3 }); } w.fly(p, s.goal, { speed: 10, height: 0.95 }); pose(0.55, 0.2); const sp = Math.hypot(b.vel.x, b.vel.z);
      if (d < 1 && Math.abs(p.center.y - me.y - 1) < 1.1) { w.hurt(9, p.center, { knock: 1.8 }); w.fx.burst(local(p, 0, 0.1, 0.6), 'sparks', 8, 1); w.audio.play('zap', { pos: p.center, gain: 0.4, pitch: 0.7 }); s.dive = 0; s.cd = rand(2, 3.2); } else if (s.dive < 0.6 && sp < 2.5 && p.pos.distanceTo(s.goal) > 1.6) { s.dive = 0; s.daze = 1.3; s.cd = 2.4; w.audio.play('clank', { pos: p.center, gain: 0.8, pitch: 1.2 }); w.fx.burst(p.center, 'sparks', 14, 1); } else if (s.dive <= 0) s.cd = rand(1.4, 2.4); return;
    }
    glow(p, 0); if ((s.flip = (s.flip ?? 2) - dt) <= 0) { s.flip = rand(1.2, 3); s.side *= -1; } const a = Math.atan2(p.pos.x - me.x, p.pos.z - me.z) + s.side * 0.8, q = s.cd > 0 ? 5.2 + Math.sin(s.t * 1.9) : 3.6; w.fly(p, _v.set(me.x + Math.sin(a) * q, me.y, me.z + Math.cos(a) * q), { height: 2.05 + Math.sin(s.t * 3.1) * 0.5, face: eyeAt }); pose(0);
    if (s.cd <= 0 && d < 7 && w.sees(p) && w.mayAttack(p, 'melee', 1.8)) { s.dive = 1.5 + b.late; chat(p, w, 2.2, 0.5); w.audio.play('bot_beep', { pos: p.center, gain: 0.5, pitch: 1.8 }); }
  },
  onDestroy(p, h, w) {
    const s = p.state, k = h.source === 'blast' ? 1.7 : 1.1; s.loop?.stop(); pop(p, h, w, 0.8); w.audio.play('bot_die', { pos: p.center, gain: 0.5, pitch: 1.7 }); if (s.end) { w.explode(p.center, { style: 'small', radius: 1.9, damage: 90, force: 6 }); w.bonus(p.center, s.end, s.end === 'CARPOOL' ? 40 : 20); }
    let live = 1.6; fling(p, 'fan', w, h.dir, k, { up: 5, spin: 20 }); // the blade is still a blade
    if (node(p, 'blade')) fling(p, 'blade', w, h.dir, k * 1.7, { spin: 4, life: 6, act: (o, dt) => { if ((live -= dt) < 0) return; const q = w.bots.find((x) => x.alive && !x.def.bot!.still && x.center.distanceTo(o.position) < 0.35 + x.def.bot!.r); if (q) { live = 0; w.damage(q, { damage: 70, source: 'chain', point: o.position.clone(), dir: h.dir }); w.fx.burst(o.position, 'sparks', 14, 1.2); w.audio.play('clank', { pos: o.position, gain: 0.8, pitch: 1.5 }); if (!h.foe) w.bonus(o.position, 'SLICED', 30); } } });
    fling(p, 'hull', w, h.dir, k, { trail: 'smoke', lights: 0.8 }); if (!s.end) remark(p, h, w, 12, { fire: ['EXTRA CRISPY'], blast: ['EXTRA TOPPINGS'], far: ['NO DELIVERY', 'NO-FLY ZONE'], close: ['CUT IT OUT', 'CLOSE SHAVE'], any: ['GROUNDED'] }); return true;
  },
};
