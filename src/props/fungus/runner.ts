import * as THREE from 'three';
import { clamp, damp, rand } from '../../core/math';
import { Sculpt } from '../../core/sculpt';
import type { Prop } from '../../core/types';
import { CAP, crown, FLESH2, grime, hitRock, limbs, mix, muffle, part, pop, rock, shamble, skin, splat, squelch, tendril, turn, warp, type FungusDef } from './kit';

/** Seconds: sitting back, in the air, on its back. */
const CROUCH = 0.62, AIR = 0.6, FLAT = 1.7, LEG = 0.52, SIDES = [['legL', 1], ['legR', -1]] as const, SHOES = ['#f0442e', '#2f9d94'] as const;
const parts = (p: Prop) => limbs(p, 'rig', 'hip', 'legL', 'legR', 'body', 'cap');
/** The shoe without the leg: what stuck out of the sock is folded back into it. A shoe on its own is lost property, a shoe with a leg in it is a police matter. Two geometries, made once. */
const empties = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
function empty(o: THREE.Object3D, d: number) {
  o.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh) return; let g = empties.get(m.geometry); if (!g) { g = m.geometry.clone(); g.userData = { shared: true }; const a = g.getAttribute('position'), top = 0.172 - LEG; for (let i = 0; i < a.count; i++) if (a.getY(i) > top + 0.004) a.setXYZ(i, d * 0.03, top, -0.01); g.computeBoundingBox(); g.computeBoundingSphere(); empties.set(m.geometry, g); } m.geometry = g; }); return o;
}
/** A pixie hat with a bend in it. */
const HAT = [[1, 0], [0.93, 0.13], [0.7, 0.3], [0.45, 0.5], [0.26, 0.72], [0.12, 0.9], [0, 1]] as const;

/** Mostly legs. Zigzags in, sits back on them, and jumps at where you are heading: change your mind. Shoot it out of the air. */
export const RUNNER: FungusDef = {
  id: 'fun_runner', name: 'Athlete Foot', value: 110, hp: 42, material: 'fungus', mass: 12,
  bot: { weight: 0.7, r: 0.32, h: 1.15, speed: 5.6, turn: 9, eye: [0, 0.75, 0.15], crush: 12, stagger: 22, knock: 1.3, plate: [60, 90] },
  model: () => new Sculpt().add(part('rig', 0, 0, 0, (rig) => { rig.add(part('hip', 0, LEG, 0, (hip) => {
    // Odd shoes. It came back in a pair of them and only one was yours.
    SIDES.forEach(([n, d], i) => hip.add(part(n, d * 0.09, 0, 0, (s) => { skin(s, 'matte', tendril([[0, 0.04, 0], [d * 0.05, -0.2, 0.09], [d * 0.03, -0.44, -0.01]], 0.055, 0.032, 7, 6), grime(-0.55, 0.12, '#4e3220', '#b98a52')); const c = SHOES[i]!, x = d * 0.03; s.rbox(['rubber', c], 0.125, 0.085, 0.2, 0.035, { p: [x, -LEG + 0.075, 0.03] }, 1).sphere(['rubber', '#fbf6ea'], 0.066, { p: [x, -LEG + 0.055, 0.125], s: [1, 0.72, 0.9] }, 8).box(['rubber', '#fbf6ea'], 0.135, 0.028, 0.29, { p: [x, -LEG + 0.016, 0.055] }).cyl(['matte', '#f4efe2'], 0.047, 0.05, 0.07, { p: [x, -LEG + 0.14, -0.01] }, 'y', 8).box(['matte', '#fbf6ea'], 0.07, 0.014, 0.07, { p: [x, -LEG + 0.122, 0.07], r: [0.5, 0, 0] }); })));
    hip.add(part('body', 0, 0, 0, (s) => {
      skin(s, 'matte', warp(turn([[0, -0.07], [0.1, -0.05], [0.155, 0.05], [0.135, 0.17], [0.085, 0.27], [0.08, 0.34], [0, 0.33]], 11), (v) => { const l = 1 + 0.06 * Math.sin(Math.atan2(v.x, v.z) * 4 + v.y * 9); v.x *= l; v.z *= l; }), grime(-0.12, 0.24, '#7a5230', '#e2c48c')); s.torus(['matte', '#e84a3c'], 0.11, 0.02, { p: [0, 0.235, 0], r: [Math.PI / 2, 0, 0] }, 6.283, 11); // sweatband
      for (const d of [1, -1]) skin(s, 'matte', tendril([[d * 0.11, 0.13, 0], [d * 0.21, 0.09, 0.06], [d * 0.2, 0.15, 0.17]], 0.028, 0.014, 5, 5), (c, _x, _y, z) => { mix(c, '#efe3c2', '#b98d55', z * 6); });
      s.add(part('cap', 0, 0.3, 0, (c) => { crown(c, 0.29, 0.52, 0.02, CAP.runner, { spots: 6, seg: 14, shape: HAT, droop: 0.12, wave: 0.03, rim: '#7a3c0c' }); c.cyl(FLESH2, 0.07, 0.08, 0.08, { p: [0, 0.03, 0] }, 'y', 8, true); }));
    }));
  })); })).build(),
  colliders: [], // both follow the body, or a jump would be over the bullets
  parts: [{ name: 'body', node: 'body', follow: true, hp: Infinity, mult: 1, colliders: [{ k: 'cyl', r: 0.2, h: 0.62, p: [0, 0.52, 0] }] }, { name: 'cap', node: 'cap', follow: true, hp: Infinity, mult: 3, weak: 'CAPPED', colliders: [{ k: 'cyl', r: 0.3, h: 0.42, p: [0, 0.98, 0] }] }],
  onHit(p, h, w) {
    const s = p.state; muffle(p, h); if (h.far) h.damage *= 0.5; /* ducks. A grenade has to be for it, not for somebody it knows */ hitRock(p, h, 1.4); if (h.foe || h.source === 'script') return;
    if (s.leap > 0) { s.leap = 0; s.flat = FLAT; s.high = s.air ?? 0; s.crouch = 0; w.bonus(p.center, 'SWATTED', 60); w.audio.play('fun_hurt', { pos: p.center, gain: 0.9, pitch: 1.5 }); w.fx.burst(p.center, 'spores', 14, 1); } // hangs there a moment, looking let down
  },
  onUpdate(p, dt, w) {
    const s = p.state, b = p.bot!, me = w.playerPos, L = parts(p), r = rock(p, dt, 130, 8), dx = me.x - p.pos.x, dz = me.z - p.pos.z, d = Math.hypot(dx, dz) || 1; let splay = 0, lean = 0, air = 0, tip = 0, kick = 0, k = 16; shamble(p, dt, w, { body: 'body' }, { stride: 0.95, hop: 0.05, sway: 0.12, gain: 0.12, pitch: 1.5 });
    const swing = Math.sin(s.gait) * 0.95 * s.go; s.flat = Math.max(0, (s.flat ?? 0) - dt); b.tint.setRGB(1, 1, 1);
    if (b.sink > 0.05) { splay = 0.5; kick = 0.5; }
    else if (s.flat > 0) { s.leap = 0; tip = -1.5 * clamp((FLAT - s.flat) * 5) * clamp(s.flat * 5); kick = s.flat > 0.3 ? 1 : 0; s.high = Math.max(0, (s.high ?? 0) - dt * 3.4); air = s.high; k = 40; } // a beetle in trainers
    else if (b.stun > 0) { s.crouch = s.leap = 0; lean = -0.5; splay = 0.3; }
    else if (s.leap > 0) { // in the air: straight, no steering
      s.leap -= dt; const t = clamp(1 - s.leap / AIR); w.walk(p, s.to, { speed: 9 }); air = Math.sin(t * Math.PI) * 0.85; lean = 0.75; splay = 0.35; if (!s.bit && t > 0.25 && d < 1 && Math.abs(me.y - p.pos.y) < 1.4) { s.bit = true; w.hurt(13, p.center.clone(), { knock: 3 }); } if (s.leap <= 0) { s.cool = rand(0.8, 1.6); w.audio.play('fun_step', { pos: p.pos, gain: 0.4, pitch: 1.3 }); }
    } else if (s.crouch > 0) { // sits right down on its heels, glowing, and wiggles
      s.crouch -= dt; const t = 1 - s.crouch / CROUCH; if (t < 0.75) w.face(p); splay = 1.12 * Math.min(1, t * 2.2); lean = -0.5 * t; b.tint.setRGB(1 + t * 1.1, 1 + t * 0.55, 1); L.hip.rotation.y = Math.sin(t * 44) * 0.09 * t; k = 20;
      if (s.crouch <= 0) { s.leap = AIR; s.bit = false; L.hip.rotation.y = 0; s.to = new THREE.Vector3(me.x + (dx / d) * 1.5 + w.playerVel.x * 0.5, 0, me.z + (dz / d) * 1.5 + w.playerVel.z * 0.5); w.audio.play('fun_leap', { pos: p.center, gain: 0.8, pitch: 1.1 }); w.fx.burst(p.pos, 'dust', 5, 0.6); }
    } else {
      s.cool = (s.cool ?? rand(0.4, 1)) - dt; const x = dx / d, z = dz / d; lean = 0.32 * s.go;
      if (d < 5.4 && d > 1.5 && s.cool <= 0 && Math.abs(me.y - p.pos.y) < 1.2 && w.sees(p) && w.mayAttack(p, 'melee', CROUCH + AIR + 0.2)) { s.crouch = CROUCH; w.audio.play('fun_talk', { pos: p.center, gain: 0.75, pitch: 1.9 }); }
      else { // sharp corners, not a sine wave: you have to follow it, not wait for it
        if ((s.turnT = (s.turnT ?? 0) - dt) <= 0) { s.turnT = rand(0.45, 0.85); s.side = -(s.side ?? (p.uid & 1 ? 1 : -1)); } const q = s.side * clamp((d - 1.5) / 4) * 1.05;
        if (s.cool > 0 && d < 4.2) w.walk(p, new THREE.Vector3(p.pos.x - x * 2.4 + z * q * 5, 0, p.pos.z - z * 2.4 - x * q * 5), { face: me, speed: 4.4 }); else if (d > 9 || !w.sees(p)) w.walk(p); else w.walk(p, new THREE.Vector3(p.pos.x + (x + z * q) * 3, 0, p.pos.z + (z - x * q) * 3));
      }
    }
    if (!(s.crouch > 0)) L.hip.rotation.y = 0; s.air = air; s.splay = damp(s.splay ?? 0, splay, k, dt); L.hip.position.y = LEG * Math.cos(s.splay * 1.05) + 0.02 * s.splay + air + Math.abs(tip) * 0.05 - (tip ? 0.32 * Math.min(1, Math.abs(tip)) : 0); L.rig.rotation.x = 0; L.hip.rotation.x = tip;
    L.body.rotation.x = damp(L.body.rotation.x, lean, k, dt) + r.x * 0.12; L.body.rotation.z += r.z * 0.8; L.cap.rotation.x = r.x - lean * 0.25; L.cap.rotation.z = r.z + Math.sin(s.gait * 2) * 0.09 * s.go;
    SIDES.forEach(([n, q]) => { const o = L[n]; o.rotation.z = q * s.splay * 0.95; o.rotation.x = s.leap > 0 ? 0.9 * q * 0.5 + 0.5 : kick ? Math.sin(b.age * 24 + q) * 0.8 : swing * q - (s.crouch > 0 ? 0.3 : 0); });
  },
  onDestroy(p, h, w) {
    for (const [n, d] of SIDES) empty(parts(p)[n], d);
    if (h.source === 'blast' || h.source === 'chain') return splat(p, h, w, ['cap', 'body', 'legL', 'legR'], 0.7); squelch(p, w, 0.6); pop(p, 'cap', w, h.dir, h.weak ? 6.4 : 3, 2);
    for (const [n, q] of SIDES) { const o = parts(p)[n]; w.debris(o, { vel: new THREE.Vector3(h.dir.x * 2 + q * 1.2, rand(2.6, 4.4), h.dir.z * 2 + rand(-1, 1)), spin: new THREE.Vector3(rand(6, 12), rand(-4, 4), rand(-6, 6)), material: 'rubber', life: rand(4, 6) }); } // shoes go their own way
    let t = 0; const o = parts(p).body; w.debris(o, { vel: h.dir.clone().multiplyScalar(2.4).setY(1.8), material: 'fungus', life: 4, onUpdate: (q, dt) => { t += dt; const c = clamp(t / 0.8); q.scale.set(1 + c * 0.3, 1 - c * 0.55, 1 + c * 0.3); } }); return true;
  },
};
