import * as THREE from 'three';
import type { Prop, WorldApi } from '../../core/types';
import { clamp, damp, rand } from '../../core/math';
import { Sculpt } from '../../core/sculpt';
import { CAP, crown, grime, hitRock, limbs, mix, out, part, pop, POT, rock, shamble, skin, slap, slump, soak, splat, sprigs, squelch, tendril, turn, warp, type FungusDef } from './kit';

const ARMS = [['armL', 1], ['armR', -1]] as const, JUNK = ['gnome', 'cone'] as const;
/** The flap most of them wear round the middle. Frayed. */
const skirt = (s: Sculpt) => skin(s, 'matte', warp(turn([[0.17, 0.08], [0.24, 0.03], [0.33, -0.09], [0.31, -0.1], [0.2, 0]], 20), (v) => { const a = Math.atan2(v.x, v.z), k = clamp((Math.hypot(v.x, v.z) - 0.2) / 0.13); v.y -= k * (0.035 + 0.045 * Math.abs(Math.sin(a * 5))); }), (c, x, y, z) => { mix(c, '#fff3d4', '#c98a5a', -y * 6.5); if (Math.abs(Math.sin(Math.atan2(x, z) * 10)) < 0.35) c.multiplyScalar(0.8); }, { p: [0, 0.7, 0.06] });

/** Comes in crowds, takes its time. The body is wet cardboard and soaks up lead; the cap is where it keeps everything it cares about. */
export const SHAMBLER: FungusDef = {
  id: 'fun_shambler', name: 'Spore Loser', value: 130, hp: 160, material: 'fungus', mass: 45,
  bot: { weight: 1, r: 0.42, h: 1.75, speed: 2.3, turn: 3.2, eye: [0, 1.35, 0.2], crush: 40, stagger: 150, plate: [90, 100] },
  model: () => new Sculpt().add(part('rig', 0, 0, 0, (rig) => {
    // One foot in a bucket, one in a flower pot. It did not look where it was growing.
    rig.add(part('footL', 0.18, 0.34, 0, (s) => { skin(s, 'matte', tendril([[-0.03, 0.08, 0], [0.01, -0.1, 0.02], [0.02, -0.26, 0.03]], 0.1, 0.075, 4, 7), grime(-0.3, 0.05)); s.cyl(['steel', '#aab4ba'], 0.155, 0.115, 0.23, { p: [0.02, -0.22, 0.04] }, 'y', 12, true).cyl(['matte', '#4b3a26'], 0.145, 0.145, 0.02, { p: [0.02, -0.13, 0.04] }, 'y', 12).cyl(['steel', '#8d979e'], 0.116, 0.116, 0.012, { p: [0.02, -0.333, 0.04] }, 'y', 12).torus(['steel', '#dfe6ea'], 0.156, 0.011, { p: [0.02, -0.105, 0.04], r: [Math.PI / 2, 0, 0] }, 6.283, 12).torus(['gunmetal', '#5b6368'], 0.15, 0.008, { p: [0.02, -0.13, 0.06], r: [1.1, 0, 0] }, 3.14, 8); }));
    rig.add(part('footR', -0.18, 0.34, 0, (s) => { skin(s, 'matte', tendril([[0.03, 0.08, 0], [-0.01, -0.1, 0.02], [-0.02, -0.26, 0.03]], 0.1, 0.075, 4, 7), grime(-0.3, 0.05)); s.lathe(POT, [[0, -0.33], [0.095, -0.33], [0.125, -0.17], [0.155, -0.17], [0.158, -0.1], [0.13, -0.1], [0.125, -0.13], [0, -0.13]], { p: [-0.02, 0, 0.04] }, 12); sprigs(s, [[-0.1, -0.13, 0.1, 0.8]]); }));
    rig.add(part('body', 0, 0.3, 0, (s) => {
      const hunch = (y: number) => 0.13 * y * y - 0.02; // it has bad posture and no back to have it with
      skin(s, 'matte', warp(turn([[0, -0.05], [0.18, -0.045], [0.29, 0.05], [0.335, 0.2], [0.31, 0.38], [0.235, 0.56], [0.175, 0.74], [0.15, 0.92], [0.17, 1.02], [0.08, 0.99], [0, 0.98]], 14), (v) => { const a = Math.atan2(v.x, v.z), l = 1 + 0.06 * Math.sin(a * 3 + v.y * 6) + 0.035 * Math.sin(a * 7 - v.y * 4); v.x *= l; v.z = v.z * l + hunch(v.y); }), (c, x, y, z) => { grime(-0.08, 0.5)(c, x, y, z); if (y > 0.88) c.multiplyScalar(0.85); }); skirt(s);
      for (const [x, y, z, r, k] of [[0.29, 0.34, -0.1, -0.5, 1], [0.27, 0.2, -0.17, -0.7, 0.8], [-0.24, 0.42, -0.18, 0.8, 0.9]] as const) skin(s, 'polymer', turn([[0, 0.05], [0.1, 0.045], [0.155, 0.01], [0.1, -0.02], [0, -0.03]], 9), (c, X, _y, Z) => { mix(c, '#7e4226', '#f0b25a', Math.hypot(X, Z) * 6.4); }, { p: [x, y, z], r: [0, 0, r * 0.35], s: k }); // shelves up one side, for ornaments
      sprigs(s, [[-0.27, 0.22, 0.1, 1.1], [-0.19, 0.24, 0.2, 0.8]]); for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4; skin(s, 'matte', tendril([[Math.sin(a) * 0.3, 0.38, Math.cos(a) * 0.3 + 0.02], [Math.sin(a + 0.5) * 0.335, 0.2, Math.cos(a + 0.5) * 0.335 - 0.01], [Math.sin(a + 0.9) * 0.27, 0.03, Math.cos(a + 0.9) * 0.27 - 0.02]], 0.014, 0.022, 4, 4), (c) => { c.set('#fff6df'); }); }
      for (const [n, d] of ARMS) s.add(part(n, d * 0.17, 0.66, 0.06, (a) => {
        skin(a, 'matte', tendril([[0, 0, 0], [d * 0.13, -0.06, 0.1], [d * 0.12, -0.05, 0.3], [d * 0.05, -0.02, 0.47]], 0.07, 0.045, 7, 6), (c, x, y, z) => { grime(-0.55, 0.12, '#96703f')(c, x, -z, y); });
        for (const [u, v] of [[-0.05, 0.02], [0, -0.035], [0.05, 0.02]] as const) skin(a, 'matte', tendril([[d * 0.05 + u * 0.4, -0.02, 0.45], [d * 0.05 + u * 1.3, -0.01 + v, 0.55], [d * 0.05 + u * 1.5, -0.06 + v, 0.63]], 0.033, 0.016, 3, 5), (c, _x, _y, z) => { mix(c, '#a67c48', '#8a4f8e', (z - 0.5) * 8); });
        if (d < 0) a.add(part('cone', d * 0.055, -0.02, 0.36, (q) => { q.cyl(['rubber', '#ff6a1a'], 0.045, 0.13, 0.4, { p: [0, 0, 0.06] }, 'z', 10, true).cyl(['rubber', '#f8f4ea'], 0.079, 0.101, 0.1, { p: [0, 0, 0.08] }, 'z', 10, true).box(['rubber', '#e4570f'], 0.3, 0.3, 0.03, { p: [0, 0, -0.14] }); }));
      }));
      // Somebody's garden gnome, up to the waist in it. He has not stopped smiling.
      const gnome = part('gnome', 0.05, 0.2, 0.3, (q) => { q.cyl(['ceramic', '#3a6fb8'], 0.06, 0.085, 0.13, { p: [0, 0.02, 0] }, 'y', 9).sphere(['ceramic', '#f0b48c'], 0.055, { p: [0, 0.12, 0.005] }, 8).cone(['ceramic', '#f6f2ea'], 0.052, 0.12, { p: [0, 0.055, 0.04], r: [Math.PI - 0.25, 0, 0] }, 'y', 7).sphere(['ceramic', '#e8946c'], 0.017, { p: [0, 0.12, 0.062] }, 5).cone(['ceramic', '#cf2f2a'], 0.068, 0.17, { p: [0, 0.225, -0.012], r: [-0.12, 0, 0] }, 'y', 9).box(['ceramic', '#20242a'], 0.13, 0.022, 0.13, { p: [0, 0.0, 0] }); }); gnome.rotation.set(0.35, 0.15, -0.3); s.add(gnome);
      s.add(part('cap', 0, 0.98, hunch(0.98), (c) => { crown(c, 0.46, 0.33, 0.03, CAP.shambler, { spots: 9, wave: 0.07 }); skin(c, 'matte', turn([[0.16, 0.08], [0.15, -0.03]], 10), (k) => { k.set('#d9c394'); }); }));
    }));
  })).build(),
  colliders: [{ k: 'cyl', r: 0.31, h: 1.2, p: [0, 0.65, 0.03] }],
  parts: [{ name: 'cap', node: 'cap', follow: true, hp: Infinity, mult: 4, weak: 'CAPPED', colliders: [{ k: 'cyl', r: 0.46, h: 0.42, p: [0, 1.46, 0.1] }] }],
  onSpawn(p) { const L = parts(p), k = p.uid % 3; L.gnome.visible = k === 0; L.cone.visible = k === 1; L.body.scale.setScalar(0.94 + ((p.uid * 0.37) % 1) * 0.13); },
  onHit(p, h, w) { soak(p, h, 36); hitRock(p, h, h.part ? 1.5 : 0.8); if (h.part && h.source === 'bullet' && p.bot!.sink < 0.05) (p.bot as { stun: number }).stun = Math.max(p.bot!.stun, 0.5); /* the hat stops it, the body does not */ if (!h.part && h.source === 'bullet' && Math.random() < 0.6) w.fx.burst(h.point, 'dust', 2, 0.4); const s = p.state; s.sore = (s.sore ?? 0) + h.damage; if (s.sore > 45 && !h.part && !s.bare) { s.bare = true; for (const n of JUNK) { const o = parts(p)[n]; if (o.visible) w.debris(o, { vel: h.dir.clone().multiplyScalar(-1.6).add(new THREE.Vector3(rand(-1, 1), 3.2, rand(-1, 1))), material: n === 'gnome' ? 'ceramic' : 'rubber', life: 6 }); } } },
  onUpdate(p, dt, w) {
    const b = p.bot!, s = p.state, L = parts(p), r = rock(p, dt, 120, 8), me = w.playerPos, d = Math.hypot(me.x - p.pos.x, me.z - p.pos.z); shamble(p, dt, w, { body: 'body', l: 'footL', r: 'footR' }, { stride: 0.62, sway: 0.2, hop: 0.05 }); let pitch = 0.1 * s.go, up = 0.12, wide = 0, k = 9;
    if (b.sink > 0.05) { up = 1.5; wide = 0.25; k = 40; } // arms first, like in the films
    else if (b.stun > 0) { pitch = -0.32; up = 0.9 + Math.sin(b.age * 31) * 0.25; wide = 0.7; s.surge = 0; slap(p, dt, w, SLAP); }
    else {
      const a = slap(p, dt, w, SLAP); if (a > 0 && a < 1) { pitch = -0.3 * Math.min(1, a * 2); up = 0.3 + 1.5 * Math.min(1, a * 1.7); wide = 0.35; s.surge = 0; k = 13; if (a < 0.7) w.walk(p, undefined, { stop: 1.25, speed: 2.4 }); /* keeps coming with its arms up */ } else if (a >= 1) { const q = a - 1; k = 26; pitch = q < 0.45 ? 0.5 : 0.18; up = q < 0.45 ? -0.55 : -0.1; }
      else { // a lurch per step, and now and then a second wind
        s.wait = (s.wait ?? rand(1.5, 4.5)) - dt; if (s.wait <= 0 && d > 2.4 && d < 10) { s.surge = 1.3; s.wait = rand(4, 7); w.audio.play('fun_talk', { pos: p.center, gain: 0.5, pitch: 1.15 }); } s.surge = Math.max(0, (s.surge ?? 0) - dt); const hot = s.surge > 0; b.tint.setRGB(hot ? 1.25 : 1, hot ? 1.1 : 1, 1); if (hot) { pitch = 0.34; up = 0.42; k = 12; }
        w.walk(p, undefined, { stop: 1.25, speed: hot ? 4.5 : 2.3 * (0.55 + 0.75 * Math.abs(Math.sin(s.gait))) });
      }
    }
    L.body.rotation.x = damp(L.body.rotation.x, pitch, k, dt) + r.x * 0.1; L.body.rotation.z += r.z * 0.6; L.cap.rotation.x = r.x * 0.9 - pitch * 0.4; L.cap.rotation.z = r.z * 0.9 + Math.sin(b.age * 2.1 + p.uid) * 0.05;
    for (const [n, q] of ARMS) { const o = L[n]; o.rotation.x = damp(o.rotation.x, -up + Math.sin(b.age * 2.3 + q) * 0.1 + Math.sin(s.gait + q) * 0.16 * s.go, k, dt); o.rotation.y = damp(o.rotation.y, q * wide, k, dt); }
  },
  onDestroy(p: Prop, h, w: WorldApi) {
    if (h.source === 'blast' || h.source === 'chain') return splat(p, h, w, ['cap', 'gnome', 'cone', 'body', 'footL', 'footR'], 1.1, ['armL', 'armR']); squelch(p, w, h.weak ? 0.9 : 1.1);
    pop(p, 'cap', w, h.dir, h.weak ? 6.8 : 2.4, h.weak ? 1.4 : 1); slump(p, w, h.dir, { body: 'body', limbs: ['armL', 'armR'], stand: h.weak ? 0.55 : 0.12, neck: 1.25 }); return true;
  },
};
const SLAP = { reach: 1.6, wind: 0.75, rest: 0.85, damage: 15 }, parts = (p: Prop) => limbs(p, 'rig', 'body', 'armL', 'armR', 'cap', 'gnome', 'cone', 'footL', 'footR');
