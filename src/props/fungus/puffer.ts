import * as THREE from 'three';
import type { Prop } from '../../core/types';
import { clamp, damp, rand } from '../../core/math';
import { Sculpt } from '../../core/sculpt';
import { ember, hitRock, limbs, mix, part, rock, shamble, skin, soak, squelch, turn, warp, type FungusDef } from './kit';

/** How long it holds its breath, how near you have to be, and how far it reaches when it does and when you do it for it. */
const SWELL = 1.15, NEAR = 2.6, CLOUD = 3, REACH = 3.5, R = 0.47;
const parts = (p: Prop) => limbs(p, 'rig', 'footL', 'footR', 'body', 'vent', 'seams');
const lump = (v: THREE.Vector3) => { const a = Math.atan2(v.x, v.z), q = 1 + 0.035 * Math.sin(a * 5 + v.y * 5) + 0.02 * Math.sin(a * 9 - v.y * 11); v.x *= q; v.z *= q; v.y *= 0.95; };
const boot = (d: number) => part(d > 0 ? 'footL' : 'footR', d * 0.18, 0.24, 0, (s) => { s.cyl(['rubber', '#f5c21f'], 0.105, 0.085, 0.24, { p: [0, -0.07, -0.01] }, 'y', 10).sphere(['rubber', '#f5c21f'], 0.09, { p: [0, -0.175, 0.08], s: [1, 0.72, 1.25] }, 9).box(['rubber', '#5a3b16'], 0.17, 0.035, 0.29, { p: [0, -0.222, 0.045] }).torus(['rubber', '#5a3b16'], 0.105, 0.013, { p: [0, 0.05, -0.01], r: [Math.PI / 2, 0, 0] }, 6.283, 10); });

/** A puffball in wellingtons. Let it come and it goes off in your face; pull its cork among its friends and it goes off in theirs. */
export const PUFFER: FungusDef = {
  id: 'fun_puffer', name: 'Puff Daddy Issues', value: 160, hp: 95, material: 'fungus', mass: 40,
  bot: { weight: 1.2, r: 0.48, h: 1.25, speed: 3.1, turn: 4, eye: [0, 0.8, 0.3], crush: 30, stagger: Infinity, plate: [80, 90] },
  model: () => new Sculpt().add(part('rig', 0, 0, 0, (rig) => { rig.add(boot(1)); rig.add(boot(-1)); rig.add(part('body', 0, 0.66, 0, (s) => {
    const ball = warp(new THREE.SphereGeometry(R, 20, 14), lump); skin(s, 'matte', ball, (c, x, y, z) => { mix(c, '#5b2f74', '#a3b03c', (y + 0.34 + 0.05 * Math.sin(x * 14 + z * 9)) * 2.5); if (y > 0) c.lerp(PALE, clamp(y * 1.5) * 0.85); if (Math.sin(x * 21 + y * 6) * Math.sin(z * 19 - y * 13) > 0.55) c.multiplyScalar(0.78); });
    for (let i = 0; i < 46; i++) { const y = 1 - ((i + 0.5) / 46) * 1.75, a = i * 2.4, q = Math.sqrt(Math.max(0, 1 - y * y)), n = new THREE.Vector3(Math.sin(a) * q, y, Math.cos(a) * q); if (n.angleTo(VENT) < 0.42) continue; const v = n.clone().multiplyScalar(R); lump(v); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, n)), k = 0.032 + 0.016 * Math.sin(i * 7.3); skin(s, 'polymer', new THREE.ConeGeometry(k, k * 1.7, 5, 1, true), (c, _x, Y) => { mix(c, '#8a5a3c', '#fff0c8', Y * 14 + 0.35); }, { p: [v.x, v.y, v.z], r: [e.x, e.y, e.z] }); }
    for (let i = 0; i < 26; i++) { const a = i * 0.2417, x = Math.sin(a), z = Math.cos(a), y = 0.02 - 0.17 * z, q = Math.sqrt(R * R - y * y) * 1.045; s.box(['steel', '#eef3f7'], 0.1, i & 1 ? 0.045 : 0.018, i & 1 ? 0.018 : 0.045, { p: [x * q, y, z * q], r: [0, a, 0] }); } s.cyl(['steel', '#f4f8fb'], 0.082, 0.082, 0.03, { p: [0, -0.25, 0.44], r: [0.45, 0, 0] }, 'z', 10); // new money
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, VENT));
    const vent = part('vent', VENT.x * R * 0.94, VENT.y * R * 0.9, VENT.z * R * 0.94, (q) => { skin(q, 'matte', turn([[0.2, -0.05], [0.17, 0.03], [0.135, 0.085], [0.1, 0.09], [0.095, 0.03]], 12), (c, _x, y) => { mix(c, '#d9c87e', '#a8462e', y * 11); }); skin(q, 'glow', turn([[0.105, 0.045], [0.06, 0.075], [0, 0.085]], 10), ember(0.11, 1.15)); }); vent.rotation.copy(e); s.add(vent);
    // Where it is going to split. Only shows once it has made up its mind.
    s.add(part('seams', 0, 0, 0, (q) => { for (let i = 0; i < 7; i++) { const a0 = i * 0.898 + 0.2, pos: number[] = [], n = 9, at = (k: number, off: number) => { const t = 0.35 + (k / n) * 2.1, a = a0 + Math.sin(k * 2.3 + i) * 0.13 + off * (0.075 * Math.sin((k / n) * Math.PI) + 0.004), v = new THREE.Vector3(Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a)).multiplyScalar(R * 1.012); lump(v); return [v.x, v.y, v.z]; }; for (let k = 0; k < n; k++) pos.push(...at(k, -1), ...at(k + 1, -1), ...at(k + 1, 1), ...at(k, -1), ...at(k + 1, 1), ...at(k, 1)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); skin(q, 'glow', g, (c) => { c.setRGB(1.5, 0.44, 0.04); }); } }));
  })); })).build(),
  colliders: [{ k: 'ball', r: R, p: [0, 0.66, 0] }, { k: 'cyl', r: 0.24, h: 0.3, p: [0, 0.15, 0] }],
  parts: [{ name: 'vent', node: 'vent', follow: true, hp: Infinity, mult: 5, weak: 'UNCORKED', colliders: [{ k: 'ball', r: 0.225, p: [0, 1.04, 0.3] }] }],
  onSpawn(p) { parts(p).seams.visible = false; },
  onHit(p, h) { soak(p, h, 32); hitRock(p, h, 0.8); },
  onUpdate(p, dt, w) {
    const s = p.state, b = p.bot!, me = w.playerPos, L = parts(p), r = rock(p, dt, 90, 6), d = Math.hypot(me.x - p.pos.x, me.z - p.pos.z); shamble(p, dt, w, { body: 'body', l: 'footL', r: 'footR' }, { stride: 0.46, sway: 0.2, hop: 0.09, pitch: 0.8 }); L.body.rotation.z += r.z * 0.6; L.body.rotation.x = r.x * 0.6;
    const breath = 1 + 0.018 * Math.sin(b.age * 3.1 + p.uid); if (b.sink > 0.05) { L.body.scale.setScalar(0.8); return; }
    if (s.swell === undefined) { const q = damp(L.body.scale.x, breath, 6, dt); L.body.scale.set(q, breath * (1 + 0.05 * Math.sin(s.gait * 2) * s.go), q); L.vent.scale.setScalar(1 + 0.1 * Math.max(0, Math.sin(b.age * 5))); if (d < NEAR && Math.abs(me.y - p.pos.y) < 1.6 && b.stun <= 0 && w.sees(p)) { s.swell = 0; L.seams.visible = true; w.warn(p.pos, CLOUD, SWELL, 0xffb52e); w.audio.play('fun_swell', { pos: p.center, gain: 0.95, pitch: 1.05 / SWELL }); } else { w.walk(p, undefined, { stop: 1.1 }); return; } }
    s.swell += dt; const k = s.swell / SWELL, z = 1 + k * k * 0.5 + Math.sin(s.swell * (16 + k * 34)) * 0.035 * (0.3 + k); w.face(p); L.body.scale.set(z * (1 + 0.03 * Math.sin(s.swell * 31)), z, z); L.body.position.y += (z - 1) * 0.36; L.vent.scale.setScalar(1.1 + k * 0.6); b.tint.setRGB(1 + k * 0.75, 1 + k * 0.4, 1); L.footL.rotation.z = 0.25 * k; L.footR.rotation.z = -0.25 * k;
    if (k >= 1) { w.cloud(p.pos, { r: CLOUD, seconds: 6, dps: 20, grow: 0.25 }); if (d < NEAR && Math.abs(me.y - p.pos.y) < 1.8) w.hurt(12, p.center.clone(), { knock: 4 }); s.own = true; w.destroy(p, { source: 'script', foe: true }); }
  },
  onDestroy(p, h, w) {
    const c = p.center.clone(), own = !!p.state.own, L = parts(p), pals = own || h.foe ? 0 : w.bots.filter((q) => q !== p && q.alive && q.bot!.sink < 0.5 && q.center.distanceTo(c) < REACH - 0.6).length; w.explode(c, { style: 'spore', radius: REACH, damage: own ? 0 : 170, force: 5, by: p }); w.audio.play('fun_burst', { pos: c, gain: 1 }); squelch(p, w, 0.8); if (pals > 1) w.bonus(c, pals > 3 ? 'OFFICE PARTY' : 'GROUP HUG', 40 * pals);
    // The empties: a skin going round the room like a let-go balloon, and two boots with nobody in them.
    L.seams.visible = false; for (const f of [L.footL, L.footR]) { f.rotation.set(0, f.rotation.y, 0); w.debris(f, { vel: new THREE.Vector3(h.source === 'blast' ? h.dir.x * 4 : 0, h.source === 'blast' ? 3 : 0, h.source === 'blast' ? h.dir.z * 4 : 0), spin: new THREE.Vector3(), mass: 3, material: 'rubber', life: 5.5 }); }
    let t = 0, n = 0; const a = rand(6.28); w.debris(L.body, { vel: new THREE.Vector3(Math.sin(a) * 3.4, 7.5, Math.cos(a) * 3.4), spin: new THREE.Vector3(rand(-12, 12), rand(-8, 8), rand(-12, 12)), collider: { k: 'ball', r: 0.16 }, material: 'fungus', life: 3.6, onUpdate: (o, dt) => { t += dt; const q = clamp(t / 1.1), f = 1 + Math.sin(t * 70) * 0.12 * (1 - q); o.scale.set((0.85 - q * 0.45) * f, 0.8 - q * 0.62, (0.85 - q * 0.45) / f); if (t < 1.1 && t > n * 0.05) { n++; w.fx.burst(o.position, 'spores', 3, 0.4); } } }); w.audio.play('fun_die', { pos: c, gain: 0.6, pitch: 1.7 }); return true;
  },
};
const PALE = new THREE.Color('#efe08e'), UP = new THREE.Vector3(0, 1, 0), VENT = new THREE.Vector3(0, 0.8, 0.6).normalize();
