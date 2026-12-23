import * as THREE from 'three';
import type { Prop, WorldApi } from '../../core/types';
import { clamp, damp, rand } from '../../core/math';
import { Sculpt } from '../../core/sculpt';
import { CAP, crown, grime, hitRock, limbs, mix, part, pop, rock, skin, slump, soak, splat, sprigs, squelch, tendril, tip, turn, warp, type FungusDef } from './kit';

/** Seconds of drawing breath, for one and for three. Shots before it moves house. How near is rude. */
const WIND = 0.95, WIND3 = 1.35, SHOTS = 3, RUDE = 4.2;
const parts = (p: Prop) => limbs(p, 'rig', 'body', 'neck', 'cap', 'sac');
/** An ink cap: a bell that has started to drip. */
const BELL = [[1, 0], [0.97, 0.2], [0.86, 0.5], [0.66, 0.78], [0.36, 0.95], [0, 1]] as const;

/** Rooted, tall and rude, with a length of somebody's drainpipe for a mouth. Lobs at where you are or where you are going; after a few it sinks and comes up somewhere else. */
export const SPITTER: FungusDef = {
  id: 'fun_spitter', name: 'Stalk Market', value: 200, hp: 130, material: 'fungus', mass: 60,
  bot: { weight: 1.3, r: 0.4, h: 2.6, speed: 0, turn: 3, eye: [0, 2.2, 0.2], rooted: true, stagger: 110, plate: [85, 90] },
  model: () => {
    const s = new Sculpt(); for (let i = 0; i < 7; i++) { const a = i * 0.898, l = 0.55 + (i % 3) * 0.13, x = Math.sin(a), z = Math.cos(a), q = (i & 1 ? 1 : -1) * 0.14; skin(s, 'matte', tendril([[x * 0.06, 0.34, z * 0.06], [x * 0.24, 0.17, z * 0.24], [x * l * 0.75 + z * q, 0.045, z * l * 0.75 - x * q], [x * l * 1.25, -0.05, z * l * 1.25]], 0.1, 0.028, 6, 5), grime(-0.08, 0.36)); } sprigs(s, [[0.4, 0, 0.22, 1.5], [0.3, 0, 0.36, 1], [-0.42, 0, 0.1, 1.2]], ['paint', '#b884f0']);
    return s.add(part('rig', 0, 0, 0, (rig) => { rig.add(part('body', 0, 0.12, 0, (b) => {
      const grain = (c: THREE.Color, x: number, y: number, z: number) => { grime(-0.2, 0.9, '#5f4426', '#e8d5a8')(c, x, y, z); if (Math.sin(Math.atan2(x, z) * 9 + y * 3) > 0.72) c.multiplyScalar(0.84); };
      skin(b, 'matte', warp(turn([[0.24, 0], [0.18, 0.2], [0.15, 0.5], [0.135, 0.95], [0.12, 1]], 11), (v) => { v.x += 0.07 * Math.sin(v.y * 3.1); }), grain); sprigs(b, [[0.17, 0.42, 0.08, 1.4], [-0.1, 0.6, 0.1, 1.1], [0.18, 0.7, -0.03, 0.9]], ['paint', '#b884f0']);
      b.add(part('neck', 0, 0.95, 0, (n) => {
        skin(n, 'matte', warp(turn([[0.12, 0], [0.13, 0.05], [0.11, 0.35], [0.12, 0.72], [0, 0.71]], 11), (v) => { v.x += 0.07 * Math.sin((v.y + 0.95) * 3.1) * (1 - v.y); }), (c, x, y, z) => grain(c, x, y + 0.95, z)); skin(n, 'matte', warp(turn([[0.11, 0.1], [0.18, 0.05], [0.27, -0.1], [0.25, -0.1], [0.12, 0.03]], 16), (v) => { const a = Math.atan2(v.x, v.z), k = clamp((Math.hypot(v.x, v.z) - 0.13) * 7); v.y -= 0.07 * k * Math.abs(Math.sin(a * 4)); }), (c, _x, y) => { mix(c, '#fff3d4', '#a878c8', -y * 7); }, { p: [0, 0.3, 0] });
        n.add(part('cap', 0, 0.68, 0, (c) => {
          crown(c, 0.4, 0.62, 0.02, CAP.spitter, { shape: BELL, droop: 0.34, spots: 9, seg: 16, wave: 0.045, rim: '#2b1740' }); for (let i = 0; i < 9; i++) { const a = i * 0.698, l = 0.07 + 0.05 * ((i * 0.618) % 1); skin(c, 'polymer', tendril([[Math.sin(a) * 0.385, -0.17, Math.cos(a) * 0.385], [Math.sin(a) * 0.39, -0.22, Math.cos(a) * 0.39], [Math.sin(a) * 0.38, -0.22 - l, Math.cos(a) * 0.38]], 0.024, 0.018, 3, 5), (k) => { k.set('#3a2058'); }); } // it is only ink
          // The mouthpiece. It has a bracket on it still.
          c.cyl(['steel', '#9fb0b3'], 0.088, 0.088, 0.34, { p: [0, 0.14, 0.42], r: [-0.85, 0, 0] }, 'z', 12, true).cyl(['steel', '#c6d2d4'], 0.112, 0.112, 0.07, { p: [0, 0.25, 0.52], r: [-0.85, 0, 0] }, 'z', 12, true).tube(['gunmetal', '#39424a'], 0.112, 0.082, 0.02, { p: [0, 0.274, 0.545], r: [-0.85, 0, 0] }, 'z', 12).cyl(['glow', '#5c2a86'], 0.084, 0.084, 0.01, { p: [0, 0.255, 0.527], r: [-0.85, 0, 0] }, 'z', 10).box(['steel', '#7f8d90'], 0.27, 0.05, 0.03, { p: [0, 0.07, 0.36], r: [-0.85, 0, 0] });
          c.add(part('sac', 0, -0.13, 0.17, (q) => { const g = new THREE.SphereGeometry(0.17, 12, 8); skin(q, 'glow', g, (k, x, y, z) => { const u = clamp((z * 0.8 - y * 0.5) / 0.17 * 0.5 + 0.5), vein = Math.sin(Math.atan2(x, y) * 5 + z * 20) > 0.75 ? 0.55 : 1; k.setRGB((0.95 + u * 0.45) * vein, (0.17 + u * 0.5) * vein, 0.02 + u * u * 0.12); }); }));
        }));
      }));
    })); })).build();
  },
  colliders: [{ k: 'cyl', r: 0.2, h: 1.7, p: [0, 0.85, 0] }],
  parts: [{ name: 'cap', node: 'cap', follow: true, hp: Infinity, mult: 3.5, weak: 'CAPPED', colliders: [{ k: 'cyl', r: 0.42, h: 0.86, p: [0, 1.95, 0] }, { k: 'ball', r: 0.24, p: [0, 1.6, 0.18] }] }],
  onHit(p, h, w) { soak(p, h, 34); hitRock(p, h, h.part ? 1.4 : 0.5); const s = p.state; if (h.part === 'cap' && s.wind > 0 && !h.foe) { s.wind = 0; s.choke = 1.1; s.cool = rand(1.8, 2.4); const at = tip(p, 'sac'); w.fx.burst(at, 'goo', 14, 1); w.audio.play('fun_splat', { pos: at, gain: 0.8, pitch: 0.8 }); w.bonus(at, 'GAG REFLEX', 60); } },
  onUpdate(p, dt, w) {
    const s = p.state, b = p.bot!, L = parts(p), r = rock(p, dt, 70, 5), me = w.playerPos, d = Math.hypot(me.x - p.pos.x, me.z - p.pos.z), idle = Math.sin(b.age * 1.3 + p.uid); let bend = 0.05 * idle, nod = 0.12, sac = 1 + 0.07 * Math.sin(b.age * 3.4), k = 7; b.tint.setRGB(1, 1, 1);
    const pose = () => { L.body.rotation.x = damp(L.body.rotation.x, bend * 0.5, k, dt) + r.x * 0.05; L.neck.rotation.x = damp(L.neck.rotation.x, bend, k, dt) + r.x * 0.1; L.body.rotation.z = idle * 0.05 + r.z * 0.35; L.neck.rotation.z = Math.sin(b.age * 1.3 + p.uid - 0.8) * 0.07 + r.z * 0.5; L.cap.rotation.x = damp(L.cap.rotation.x, nod, k, dt) + r.x * 0.12; L.cap.rotation.z = r.z * 0.6; L.sac.scale.setScalar(damp(L.sac.scale.x, sac, 14, dt)); };
    if (b.sink > 0.05) { s.wind = 0; bend = 0.5 * b.sink; nod = 0.5; pose(); return; } if (b.stun > 0 || s.choke > 0) { s.wind = 0; s.choke = (s.choke ?? 0) - dt; bend = -0.25 + Math.sin(b.age * 26) * 0.12; nod = Math.sin(b.age * 33) * 0.3; sac = 0.6; k = 20; pose(); return; }
    const off = w.face(p); s.cool = (s.cool ?? rand(0.6, 1.4)) - dt; const many = s.shots === SHOTS - 1;
    if (s.wind > 0) { // leans back and fills up; the longer breath is the one with three in it
      const len = many ? WIND3 : WIND; s.wind -= dt; const t = 1 - s.wind / len; bend = -0.42 * t; nod = -0.35 * t; sac = 1 + t * (many ? 1.15 : 0.75) + Math.sin(s.wind * 38) * 0.05 * t; b.tint.setRGB(1 + t * 0.5, 1 + t * 0.22, 1 + t * 0.3); k = 12; if (s.wind <= 0) { spit(p, w, many); bend = 0.7; k = 60; s.after = 0.3; s.shots = (s.shots ?? 0) + 1; s.cool = rand(1, 1.7); } pose(); return;
    }
    s.after = (s.after ?? 0) - dt; if (s.after > 0) { bend = 0.5; nod = 0.45; sac = 0.55; k = 24; pose(); return; } pose(); if (s.cool > 0 && !(d < RUDE && s.shots)) return;
    if (s.shots >= SHOTS || d < RUDE || !w.sees(p)) { s.cool = 0.8; const to = w.spot(p, rand(9.5, 14)); if (to && w.burrow(p, to)) s.shots = 0; else if (s.shots >= SHOTS) s.shots = 0; else if (d < RUDE && w.mayAttack(p, 'shoot', WIND3 + 0.3)) s.wind = many ? WIND3 : WIND; return; } // nowhere to go: stays and argues
    if (off < 0.5 && w.mayAttack(p, 'shoot', WIND3 + 0.3)) { s.wind = many ? WIND3 : WIND; w.audio.play('fun_talk', { pos: tip(p, 'cap'), gain: 0.65, pitch: many ? 0.75 : 1.05 }); }
  },
  onDestroy(p: Prop, h, w: WorldApi) {
    if (h.source === 'blast' || h.source === 'chain') return splat(p, h, w, ['cap', 'neck', 'body'], 1.1); squelch(p, w, 1); pop(p, 'cap', w, h.dir, h.weak ? 6.6 : 2.6, h.weak ? 1.6 : 1); slump(p, w, h.dir, { lean: true, stand: h.weak ? 0.5 : 0.15, neck: 1.7, life: 4.5 }); return true; // timber
  },
};
/** One where you are, one where you will be if you carry on like that, then three across. Never a straight answer. */
function spit(p: Prop, w: WorldApi, many: boolean) {
  const from = tip(p, 'cap', 0, 0.3, 0.56), t = clamp(from.distanceTo(w.playerPos) / 8.5, 1.15, 2), to = w.playerPos.clone().addScaledVector(w.playerVel, t * ([0.35, 1, 0.8][p.state.shots ?? 0] ?? 0)); w.fx.burst(from, 'goo', 6, 0.7); w.fx.burst(from, 'spores', 8, 0.7); if (!many) { w.lob(from, to, { time: t, damage: 15 }); return; }
  const x = to.z - p.pos.z, z = p.pos.x - to.x, l = Math.hypot(x, z) || 1; for (const q of [-1, 0, 1]) w.lob(from.clone(), to.clone().add(new THREE.Vector3((x / l) * q * 2.7, 0, (z / l) * q * 2.7)), { time: t + Math.abs(q) * 0.18, damage: 12, radius: 1.25, size: 0.85, puddle: { r: 1.1, seconds: 3 } });
}
