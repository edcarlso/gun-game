import * as THREE from 'three';
import type { PartZone, Prop, WorldApi } from '../../core/types';
import { clamp, rand } from '../../core/math';
import { Sculpt } from '../../core/sculpt';
import { node, tip, type RobotDef } from './core';
import { aerial, AMBER, BONE, bolts, brows, chat, DARK, eye, glow, hdr, hose, HOTRED, INK, joint, part, rod, SHELL, STEEL, stripes, watch } from './kit';
import { ahead, ail, angleTo, closed, cues, ease, enlist, flat, husk, mode, prog, rain, relax, room, sight, soak, thump, tread, turn } from './boss-kit';

/**
 * Head Office. Nineteen tonnes of middle management. The loop: racks tip up and load with a clunk per rocket, a salvo arcs out (shoot it down), the shutter on the reactor stays open while he
 * reloads. Come too close and a foot goes up. Racks shot off blow up on his shoulders. With one gone he starts using the eye, with none he comes over in person. The last third is all smoke.
 */
const RACKS = ['rack_l', 'rack_r'] as const, HIP = 2.75, GREY = SHELL.big, WARM = hdr(1.5, 1.15, 0.55), CORE_Y = 3.95, STOMP = 5.4;
const side = (n: string) => (n.endsWith('l') ? 1 : -1);

function model() {
  const s = new Sculpt(); joint(s, 0.36, 1.7, [0, HIP - 0.05, 0]); s.rbox(BONE, 1.1, 0.5, 0.9, 0.1, { p: [0, HIP - 0.05, 0] }, 1);
  s.add(part('torso', 0, HIP, 0, (b) => {
    // Three floors, lit. Nobody goes home.
    b.cyl(DARK, 0.5, 0.42, 0.3, { p: [0, 0.18, 0] }, 'y', 12); for (let f = 0; f < 3; f++) { const y = 0.6 + f * 0.62, wd = 1.75 + f * 0.24, d = 1.12 + f * 0.1; b.rbox(GREY, wd, 0.42, d, 0.05, { p: [0, y - 0.05, 0] }, 1).box(DARK, wd - 0.12, 0.22, d - 0.12, { p: [0, y + 0.26, 0] }); for (const z of [1, -1]) for (let i = 0; i < 8; i++) { const x = ((i - 3.5) / 8) * (wd - 0.16); if (z > 0 && f && Math.abs(x) < 0.55) continue; if ((i * 7 + f * 3 + z) % 5 !== 0) b.box(['glow', WARM], (wd - 0.2) / 8 - 0.05, 0.14, 0.02, { p: [x, y + 0.26, z * (d / 2 - 0.055)] }); } for (const x of [1, -1]) for (let i = 0; i < 4; i++) if ((i + f) % 3) b.box(['glow', WARM], 0.02, 0.14, 0.17, { p: [x * (wd / 2 - 0.055), y + 0.26, (i - 1.5) * 0.24] }); }
    b.rbox(GREY, 2.36, 0.24, 1.46, 0.06, { p: [0, 2.2, 0] }, 1).box(DARK, 2.1, 0.06, 1.2, { p: [0, 2.34, 0] }); stripes(b, 2.2, 0.1, [0, 2.2, 0.735], 12); bolts(b, [-0.95, -0.5, 0.5, 0.95].flatMap((x) => [[x, 0.62, 0.57], [x, 1.2, 0.62]] as [number, number, number][]), 0.035);
    for (const [x, z] of [[-0.7, -0.35], [0.72, -0.3]] as const) b.box(BONE, 0.42, 0.24, 0.4, { p: [x, 2.46, z] }).cyl(DARK, 0.14, 0.14, 0.03, { p: [x, 2.59, z] }, 'y', 8); hose(b, [[-0.3, 0.3, -0.5], [-0.5, 0.9, -0.8], [-0.4, 1.7, -0.8]], 0.06); hose(b, [[0.3, 0.3, -0.5], [0.5, 0.9, -0.8], [0.4, 1.7, -0.8]], 0.06);
    // Reactor where the lift should be.
    const cy = CORE_Y - HIP; b.rbox(DARK, 1.06, 1.06, 0.4, 0.1, { p: [0, cy, 0.52] }, 1).torus(STEEL, 0.42, 0.055, { p: [0, cy, 0.72] }, Math.PI * 2, 18).cyl(['glow', AMBER], 0.39, 0.39, 0.03, { p: [0, cy, 0.715] }, 'z', 18).cyl(['glow', hdr(2.8, 2.3, 1.2)], 0.17, 0.17, 0.03, { p: [0, cy, 0.735] }, 'z', 12); for (let i = 0; i < 3; i++) b.box(BONE, 0.8, 0.035, 0.03, { p: [0, cy, 0.745], r: [0, 0, i * 1.047] });
    b.add(part('lid', 0, cy, 0.78, (l) => { for (let i = 0; i < 5; i++) l.box(i % 2 ? STEEL : GREY, 0.96, 0.18, 0.05, { p: [0, 0.36 - i * 0.18, i % 2 ? 0 : 0.012] }); l.box(['glow', HOTRED], 0.5, 0.045, 0.01, { p: [0, 0, 0.045] }).box(INK, 0.24, 0.06, 0.05, { p: [0, -0.38, 0.03] }); }));
    b.sign('HEAD OFFICE', 1.3, 0.24, { bg: '#1d2024', fg: '#e8c25a', border: '#e8c25a' }, { p: [0, 0.55, 0.575] }); b.sign('NO REFUNDS', 1.1, 0.26, { bg: '#e9e2cf', fg: '#b3202a' }, { p: [0, 1.2, -0.625], r: [0, Math.PI, 0] });
    b.add(part('head', 0, 2.34, 0.18, (q) => { q.cyl(DARK, 0.26, 0.36, 0.22, { p: [0, 0.05, 0] }, 'y', 12).rbox(GREY, 0.96, 0.62, 0.8, 0.1, { p: [0, 0.44, 0] }, 1); eye(q, 0.22, [0, 0.47, 0.4], { color: HOTRED, seg: 16 }); brows(q, 0.24, [0, 0.47, 0.42], 0.4, DARK); q.box(DARK, 0.62, 0.1, 0.05, { p: [0, 0.19, 0.4] }); for (let i = -3; i <= 3; i++) q.box(STEEL, 0.06, 0.08, 0.03, { p: [i * 0.085, 0.19, 0.42] }); joint(q, 0.14, 1.12, [0, 0.42, -0.05]); aerial(q, [0.32, 0.72, -0.2], 0.62, 0.12, HOTRED); aerial(q, [-0.34, 0.72, -0.2], 0.4, -0.2, HOTRED); }));
    for (const n of ['arm_l', 'arm_r']) { const d = side(n); b.add(part(n, d * 1.3, 1.72, 0, (q) => { q.sphere(DARK, 0.3, undefined, 10); rod(q, BONE, [0, 0, 0], [d * 0.18, -0.85, 0], 0.19, 0.15, 9); joint(q, 0.18, 0.42, [d * 0.18, -0.88, 0]); q.rbox(GREY, 0.46, 0.8, 0.5, 0.08, { p: [d * 0.2, -1.38, 0.08] }, 1); rod(q, STEEL, [d * 0.3, -0.2, -0.16], [d * 0.36, -1.1, -0.12], 0.045); q.box(DARK, 0.52, 0.34, 0.6, { p: [d * 0.2, -1.92, 0.1] }); for (let i = 0; i < 3; i++) q.box(STEEL, 0.12, 0.3, 0.2, { p: [d * 0.2 + (i - 1) * 0.17, -2.14, 0.26] }); stripes(q, 0.4, 0.1, [d * 0.2, -1.6, 0.335], 5); })); }
    for (const n of RACKS) { const d = side(n); b.add(part(n, d * 1.42, 2.5, -0.1, (q) => {
      joint(q, 0.2, 0.9, [-d * 0.12, -0.32, 0]); q.rbox(BONE, 0.98, 0.9, 1.36, 0.07, { p: [0, 0.18, 0] }, 1).box(GREY, 1.04, 0.2, 1.0, { p: [0, 0.6, -0.08] }).box(GREY, 0.06, 0.7, 1.0, { p: [d * 0.5, 0.18, -0.08] }); for (const x of [-0.23, 0.23]) for (const y of [-0.04, 0.4]) q.tube(STEEL, 0.205, 0.17, 0.12, { p: [x, y, 0.68] }, 'z', 9).cyl(INK, 0.17, 0.17, 0.01, { p: [x, y, 0.685] }, 'z', 10); stripes(q, 0.9, 0.09, [0, 0.62, 0.43], 6); q.box(['glow', HOTRED], 0.12, 0.12, 0.02, { p: [0, 0.18, 0.69] });
      q.add(part(`load_${n.at(-1)}`, 0, 0.18, 0.7, (g) => { for (const x of [-0.23, 0.23]) for (const y of [-0.22, 0.22]) g.cyl(['paint', '#7a2230'], 0.13, 0.13, 0.3, { p: [x, y, -0.05] }, 'z', 9).cone(['paint', '#e8e2d2'], 0.13, 0.22, { p: [x, y, 0.21], r: [Math.PI / 2, 0, 0] }, 'y', 9).cyl(['glow', HOTRED], 0.145, 0.145, 0.045, { p: [x, y, 0.08] }, 'z', 9); }));
    })); }
  }));
  for (const n of ['leg_l', 'leg_r']) { const d = side(n); s.add(part(n, d * 0.68, HIP, 0, (q) => {
    q.sphere(DARK, 0.34, undefined, 10); rod(q, BONE, [0, 0, 0], [0, -1.2, 0], 0.26, 0.22, 9); q.rbox(GREY, 0.56, 0.86, 0.6, 0.08, { p: [d * 0.03, -0.62, 0.05] }, 1); rod(q, STEEL, [d * 0.2, -0.1, -0.3], [d * 0.2, -1.05, -0.28], 0.06);
    q.add(part(`shin_${n.at(-1)}`, 0, -1.22, 0, (g) => { joint(g, 0.27, 0.7, [0, 0, 0]); rod(g, BONE, [0, 0, 0], [0, -1.2, 0], 0.2, 0.24, 9); g.rbox(GREY, 0.6, 0.8, 0.5, 0.08, { p: [0, -0.62, 0.14] }, 1); stripes(g, 0.5, 0.12, [0, -0.34, 0.395], 5); g.rbox(DARK, 0.86, 0.3, 1.3, 0.07, { p: [0, -1.38, 0.18] }, 1); for (const x of [-0.27, 0, 0.27]) g.box(STEEL, 0.2, 0.2, 0.16, { p: [x, -1.42, 0.86] }); bolts(g, [[-0.22, -0.92, 0.4], [0.22, -0.92, 0.4]], 0.035); }));
  })); }
  return s.build();
}

const loads = (p: Prop) => RACKS.filter((n) => p.parts[n]!.alive);
function pose(p: Prop, dt: number, w: WorldApi) {
  const s = p.state, b = p.bot!, m = s.mode as string, a = tread(p, dt, w, 1.75, 0.68, 0.85), k = s.pace, t = b.age, wild = b.stun > 0 || m === 'oops', up = m === 'lift' ? Math.sin(Math.min(1, prog(p) * 1.6) * 1.57) : 0, down = (s.slam = (s.slam ?? 0) - dt) > 0, foot = s.lead > 0 ? 'l' : 'r';
  const lost = (p.parts.rack_l!.alive ? 0 : 1) - (p.parts.rack_r!.alive ? 0 : 1), body = node(p, 'torso')!; body.rotation.set(ease(p, 'lean', m === 'lift' ? -0.13 : down ? 0.2 : wild ? -0.14 + Math.sin(t * 6) * 0.07 : m === 'salvo' ? -0.06 : m === 'vent' ? 0.1 : 0.05 * k, down ? 16 : 5, dt), Math.sin(a) * 0.12 * k, ease(p, 'tilt', lost * 0.09 + (up ? s.lead * 0.1 * up : 0), 5, dt) + Math.cos(a) * 0.05 * k + (wild ? Math.sin(t * 4.4) * 0.08 : 0)); s.dip = Math.max(0, (s.dip ?? 0) - dt * 4); if (s.foot) { s.foot = 0; s.dip = 1; } body.position.y = HIP - Math.sin(s.dip * 3.14) * 0.09 - (down ? 0.16 : 0);
  for (const n of ['l', 'r']) { const d = side(n), q = Math.sin(a) * d, lift = up && foot === n ? up : 0; s[n] = (s[n] ?? 0) + (lift - (s[n] ?? 0)) * Math.min(1, dt * (down ? 24 : 9)); turn(p, `leg_${n}`, q * 0.42 * k - s[n] * 1.25); turn(p, `shin_${n}`, Math.max(0, Math.cos(a) * -d) * 0.75 * k + s[n] * 1.15); turn(p, `arm_${n}`, (wild ? -0.7 + Math.sin(t * 9 + d) * 0.5 : -q * 0.4 * k - 0.12) - (m === 'lift' ? 0.5 * up : 0), 0, d * (0.06 + (m === 'lift' ? 0.35 * up : 0))); }
  if (wild) turn(p, 'head', Math.sin(t * 8) * 0.2, Math.sin(t * 5) * 0.7); else watch(p, 'head', w, dt, 1, 4);
  const open = ease(p, 'open', m === 'salvo' || m === 'vent' || m === 'stare' ? 1 : 0, 7, dt), lid = node(p, 'lid'); w.open(p, 'core', open > 0.4); if (lid) { lid.position.y = CORE_Y - HIP + open * 0.72; lid.scale.y = 1 - open * 0.75; }
  const tip_ = ease(p, 'tip', m === 'load' || m === 'salvo' ? -0.34 : m === 'vent' ? 0.12 : 0, 5, dt); for (const n of RACKS) turn(p, n, tip_ - (s[`k${n.at(-1)}`] = Math.max(0, (s[`k${n.at(-1)}`] ?? 0) - dt * 5)) * 0.16);
  for (const n of ['l', 'r']) { const o = node(p, `load_${n}`); if (o) { const v = s[`has${n}`] ?? 0; o.visible = v > 0.02; o.position.z = 0.42 + v * 0.36; } }
  if (m === 'vent' && (s.puffT = (s.puffT ?? 0) - dt) <= 0) { s.puffT = 0.14; const q = tip(p, 'torso', (Math.random() < 0.5 ? 1 : -1) * rand(0.9, 1.3), 2.4, -0.3); w.fx.smoke(q, new THREE.Vector3(rand(-0.4, 0.4), 2.6, rand(-0.4, 0.4)), 0.3, 0xd8d4cc, 0.8); /* off the roof: the reactor is what you are here to see */ if (Math.random() < 0.3) w.fx.burst(q, 'embers', 3, 1); }
}

export const BIG: RobotDef = {
  id: 'bot_boss_big', name: 'Head Office', value: 15000, hp: 11000, material: 'metal', mass: 9000, bot: { weight: 30, r: 1.7, h: 5.7, speed: 2.1, turn: 1.25, big: true, boss: 'HEAD OFFICE', stagger: 2000, knock: 0, eye: [0, 5.5, 0.7] }, model,
  colliders: [{ k: 'box', half: [1.08, 1.0, 0.62], p: [0, 3.95, 0] }, { k: 'box', half: [1.05, 1.42, 0.42], p: [0, 1.5, 0.08] }],
  parts: [
    ...RACKS.map((n): PartZone => ({ name: n, node: n, follow: true, hp: 1800, mult: 0.45, value: 1500, label: 'RACK OFF', colliders: [{ k: 'box', half: [0.52, 0.56, 0.8], p: [side(n) * 1.42, 5.42, -0.05] }] })),
    { name: 'core', node: 'torso', follow: true, hp: Infinity, mult: 3, weak: 'MELTDOWN', shut: true, colliders: [{ k: 'box', half: [0.52, 0.52, 0.12], p: [0, CORE_Y, 0.74] }] }, { name: 'head', node: 'torso', follow: true, hp: Infinity, colliders: [{ k: 'box', half: [0.5, 0.36, 0.46], p: [0, 5.52, 0.2] }] },
  ],
  onSpawn(p, w) { enlist(p, w); p.state.mode = ''; p.state.lead = 1; },
  onHit(p, h, w) { closed(p, h); soak(p, h, w, 180, 360, 0.55, 0.65, { core: 0.8, head: 0.9 }); },
  onPart(p, part, h, w) { // the rest of the ammunition was still in there
    const at = tip(p, 'torso', side(part) * 1.4, 2.6, 0); w.explode(at, { style: 'fuel', radius: 5, damage: 260, force: 12, by: p }); for (let i = 0; i < 4; i++) w.after(0.1 + i * 0.12, () => w.launch('firework', at.clone(), new THREE.Vector3(rand(-6, 6), rand(9, 15), rand(-6, 6)))); w.slowmo(0.45, 0.4); w.shake(1.2); relax(p, w); mode(p, 'oops', 1.5); p.state.cd = 1; chat(p, w, 0.3, 1); w.audio.play('bot_hurt', { pos: p.center, gain: 1, pitch: 0.4 }); w.after(0.05, () => p.alive && w.damage(p, { damage: 300, source: 'script', dir: h.dir.clone() }));
  },
  onUpdate(p, dt, w) {
    const b = p.bot!, s = p.state, me = w.playerPos, d = flat(p.pos, me), racks = loads(p), n = racks.length, ill = clamp(1 - p.hp / (p.def.hp * 0.36)), mad = ill > 0; s.t -= dt; s.cd = (s.cd ?? 1.8) - dt; s.fd = (s.fd ?? 1) - dt; pose(p, dt, w); ail(p, dt, w, ill * 0.8 + (2 - n) * 0.12, 5, 1.2);
    if (b.stun > 0) { if (s.mode) { mode(p, ''); s.hasl = s.hasr = 0; s.cd = Math.max(s.cd, 0.6); } relax(p, w); return; }
    const kick = () => { s.lead = Math.random() < 0.5 ? 1 : -1; mode(p, 'lift', n ? 1.3 : mad ? 0.95 : 1.1); w.warn(p.pos, STOMP, s.t); w.audio.play('bot_arm', { pos: p.center, gain: 0.9, pitch: 0.6 }); };
    switch (s.mode) {
      case 'load': { // a clunk per rocket, then it is your problem
        const u = prog(p), q = Math.floor(u * 4); if (q !== s.q) { s.q = q; w.audio.play('rocket_in', { pos: tip(p, 'head'), gain: 1, pitch: 0.7 + q * 0.06 }); w.shake(0.12); } for (const r of racks) s[`has${r.at(-1)}`] = clamp(u * 1.3); glow(p, u * 1.3); w.face(p, w.playerEye); if (!n) { mode(p, ''); return; }
        if (s.t <= 0) { mode(p, 'salvo', 9); s.left = n * (mad ? 4 : 3); s.n = 0; } return;
      }
      case 'salvo': {
        glow(p, 0.8); w.face(p, w.playerEye); if (!n || s.left <= 0) { relax(p, w); s.hasl = s.hasr = 0; mode(p, 'vent', mad ? 1.8 : 2.3); w.audio.play('hiss', { pos: p.center, gain: 1, pitch: 0.55 }); return; }
        if ((s.n -= dt) <= 0) {
          s.n = mad ? 0.24 : 0.36; s.left--; const r = racks[s.left % n]!, c = r.at(-1)!, x = rand() < 0.5 ? 0.23 : -0.23, m = tip(p, r, x, s.left % 4 > 1 ? 0.4 : -0.04, 1.1), a = (s.left % 2 ? angleTo(p, me.clone().addScaledVector(w.playerVel, d / 9)) : b.yaw) + side(r) * rand(0.05, 0.3) * (mad ? 1.6 : 1); /* every other one goes where you are about to be */ s[`k${c}`] = 1; w.missile(m, new THREE.Vector3(Math.sin(a), rand(-0.12, 0.16), Math.cos(a)), { speed: mad ? 10 : 9.2, damage: 19, radius: 3.4, homing: mad ? 1.05 : 1.35, by: p });
          w.audio.play('whoosh', { pos: m, gain: 1, pitch: 0.6 }); w.audio.play('boom_small', { pos: m, gain: 0.5, pitch: 1.3 }); w.fx.light(m, 0xffb060, 8, 12, 0.15); w.fx.burst(m, 'sparks', 8, 1); w.shake(0.25); const bk = tip(p, r, 0, 0.2, -0.8); for (let i = 0; i < 2; i++) w.fx.smoke(bk, new THREE.Vector3(-Math.sin(b.yaw) * rand(3, 6) + rand(-1, 1), rand(0.5, 2), -Math.cos(b.yaw) * rand(3, 6) + rand(-1, 1)), 0.4, 0xd0d0d0, 0.7);
        } return;
      }
      case 'stare': { // one line, then three fat bolts down it
        const u = prog(p), m = tip(p, 'head', 0, 0.47, 0.66); if (s.t > 0.4) s.to = w.playerEye.clone().addScaledVector(w.playerVel, 0.12).setY(me.y + 1.05); glow(p, u * 1.6); w.face(p, s.to); sight(w, 0, s.t > 0.4 || Math.sin(s.t * 60) > 0, m, (s.to as THREE.Vector3).clone().addScaledVector(ahead(p, angleTo(p, s.to), 1).sub(p.pos), -1.5).setY(me.y + 0.04)); /* the dot goes on the floor at your feet: a line into the lens is a red wall */ if (s.t > 0) return;
        relax(p, w); const v = (s.to as THREE.Vector3).clone().sub(m).normalize(); for (let i = 0; i < 3; i++) w.after(i * 0.09, () => { if (!p.alive) return; w.bolt(m, v.clone().add(new THREE.Vector3(rand(-0.02, 0.02), 0, rand(-0.02, 0.02))), { speed: 22, damage: 10, color: 0xff3a1a, size: 2.6 }); w.audio.play('laser_big', { pos: m, gain: 1, pitch: 0.7 }); }); mode(p, 'vent', 1.3); return;
      }
      case 'vent': glow(p, 0); if (n && !mad) w.face(p, w.playerEye); if (d < 4 && s.fd <= 0 && s.t < s.T - 1) kick(); else if (s.t <= 0) { mode(p, ''); s.cd = rand(0.9, 1.6) * (mad ? 0.5 : 1); w.audio.play('clank', { pos: p.center, gain: 0.8, pitch: 0.5 }); } return;
      case 'oops': glow(p, 0); if (s.t <= 0) mode(p, ''); return;
      case 'lift': { glow(p, prog(p) * 1.7); if (s.t > 0) return; relax(p, w); s.slam = 0.4; thump(p, w, p.pos.clone(), STOMP, 26, 8); s.stomps = (s.stomps ?? 0) + 1; const more = !n && s.stomps % 3; mode(p, 'rest', more ? 0.5 : 1.1); s.fd = more ? 0 : n ? 2.6 : 1.6; s.cd = Math.max(s.cd, 0.7); return; }
      case 'rest': glow(p, 0); if (s.t <= 0) mode(p, ''); return;
    }
    glow(p, 0); const see = w.sees(p); if (!room(p, w, dt, see ? d : 99, 3.2, 2.6)) w.walk(p, undefined, { stop: n && see ? 5.5 : see ? 3.4 : 2.6, face: see ? w.playerEye : undefined, speed: n ? (mad ? 2.6 : 2.1) : mad ? 3.3 : 2.8 });
    if (d < STOMP - (n ? 0.4 : 1) && s.fd <= 0) kick();
    else if (s.cd <= 0 && see && d < 40) { if (n && (s.turns = (s.turns ?? 0) + 1) % (n + 1)) { mode(p, 'load', mad ? 0.9 : 1.3); s.q = -1; w.audio.play('rocket_warn', { gain: 0.8 }); } else if (d > 4.5) { mode(p, 'stare', 1.15); w.audio.play('bot_beep', { pos: p.center, gain: 0.9, pitch: 0.5 }); } }
  },
  /** Controlled demolition. The charges go up floor by floor, the building comes down in its own footprint, and then the boiler goes. */
  onDestroy(p, _h, w) {
    relax(p, w); w.slowmo(1.1, 0.3); w.shake(1.3); const c = p.pos.clone(), y = p.bot!.yaw, spot = (h: number, a: number, r = 1.1) => new THREE.Vector3(c.x + Math.sin(a) * r, c.y + h, c.z + Math.cos(a) * r), list: [number, () => void][] = [[0, () => { w.audio.play('bot_die', { pos: p.center, gain: 1, pitch: 0.32 }); w.audio.play('invasion_siren', { gain: 0.4, pitch: 1.3 }); }]];
    for (let i = 0; i < 9; i++) list.push([0.15 + i * 0.13, () => { const q = spot(0.7 + i * 0.55, y + (i % 2 ? 0.7 : -0.7) + (i % 3 ? 0 : 3.1)); w.explode(q, { style: i % 3 ? 'small' : 'he', radius: i % 3 ? 2.4 : 3.4, damage: 160, force: 9 }); w.fx.burst(q, 'paper', 10, 1.6); w.fx.burst(q, 'sparks', 14, 1.6); }]);
    list.push([1.55, () => { w.audio.play('bot_stomp', { pos: c, gain: 1, pitch: 0.6 }); w.shake(0.8); }], [2.3, () => { w.shake(1.6); w.audio.play('pod_land', { pos: c, gain: 1, pitch: 0.7 }); for (let k = 0; k < 16; k++) { const a = k * 0.393; w.fx.burst(spot(0.2, a, 2), 'dust', 6, 2.4); w.fx.smoke(spot(0.5, a, 1.8), new THREE.Vector3(Math.sin(a) * 4, 0.8, Math.cos(a) * 4), 1.7, 0x9a948a, 2.2); } }]); const at = cues(list);
    husk(p, w, 2.75, (o, t) => {
      at(t); const g = (k: string) => o.getObjectByName(k), fall = clamp((t - 1.5) / 0.8) ** 2, knee = clamp((t - 0.9) / 0.6), T = g('torso'); if (T) { T.position.y = HIP - knee * 0.35 - fall * 1.75; T.rotation.set(0.12 * knee + Math.sin(t * 21) * 0.025, 0, Math.sin(t * 17) * 0.03 + fall * 0.12); } const H = g('head'); if (H) H.rotation.set(0.5 * knee, Math.sin(t * 6) * 0.5 * (1 - knee), 0);
      for (const n of ['l', 'r']) { const d = side(n), L = g(`leg_${n}`), S = g(`shin_${n}`), A = g(`arm_${n}`); if (L) { L.rotation.set(-0.5 * knee - 0.95 * fall, 0, d * 0.35 * fall); L.position.y = HIP - knee * 0.35 - fall * 1.75; } if (S) S.rotation.x = 1.0 * knee + 1.35 * fall; if (A) A.rotation.set(-0.3 + Math.sin(t * 12 + d) * 0.4, 0, d * (0.4 + fall)); }
      if (Math.random() < 0.6) w.fx.smoke(spot(rand(1, 5.5) - fall * 2, rand(6.28), 1), new THREE.Vector3(rand(-1, 1), 1.8, rand(-1, 1)), 1.1, 0x33343a, 1.5);
    }, (o) => {
      const m = spot(1.8, 0, 0); w.explode(m, { style: 'fuel', radius: 10.5, damage: 1100, force: 19 }); w.after(0.2, () => { w.explode(spot(3.4, y, 0.4), { style: 'fuel', radius: 5, damage: 300, force: 10 }); w.slowmo(0.9, 0.35); }); /* slow motion after the flash, not during: it was a second of plain white */ w.shake(2); w.audio.play('boom_huge', { pos: m, gain: 1 }); for (let i = 0; i < 8; i++) w.after(0.1 + i * 0.09, () => w.launch('firework', spot(2.5, rand(6.28), 0.6), new THREE.Vector3(rand(-7, 7), rand(11, 18), rand(-7, 7))));
      rain(p, o, w, ['head', 'arm_l', 'arm_r', 'rack_l', 'rack_r', 'shin_l', 'shin_r', 'leg_l', 'leg_r', 'lid'], 1.7); for (const [k, n] of [['paper', 90], ['cash', 70], ['coins', 50], ['sparks', 50], ['embers', 40]] as const) w.fx.burst(m, k, n, 3); w.fx.shatter({ center: m, size: new THREE.Vector3(2.4, 3, 2), material: 'metal', colors: [0xc8cfd6, 0x9aa2ab, 0x4a525d, 0xffd890], count: 48, from: spot(0, 0, 0), power: 3 });
      w.after(1.1, () => { for (let i = 0; i < 4; i++) w.fx.burst(spot(7, i * 1.57, 3), 'paper', 22, 0.8); }); // the paperwork takes longer to come down
    }); return true;
  },
};
