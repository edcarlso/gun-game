import * as THREE from 'three';
import type { PartZone, Prop, WorldApi } from '../../core/types';
import { clamp, rand, Spring } from '../../core/math';
import { Sculpt } from '../../core/sculpt';
import { node, tip, type RobotDef } from './core';
import { aerial, AMBER, BONE, bolts, brows, chat, DARK, eye, glow, hdr, hose, HOTRED, joint, part, plate, rod, SHELL, STEEL, stripes, watch } from './kit';
import { ahead, ail, angleTo, closed, cues, ease, enlist, flat, husk, mode, muzzle, prog, rain, relax, room, sight, soak, thump, tread, turn, walled, wrap } from './boss-kit';

/**
 * Big Kevin. An oven on legs with a minigun for each arm. The loop: he spins up and draws two lines on you, sweeps them across and back, slowest where you were, overheats, and the oven door drops open.
 * Get out of the arc or behind something, then shoot what glows. One arm gone: faster. None: he charges, belly first. Let him hit a wall.
 */
const ARMS = ['arm_l', 'arm_r'] as const, HIP = 0.92, MID = 1.82, R = 1.2, ORANGE = SHELL.fat, EMBER = hdr(0.7, 0.03, 0.02), HALF = 0.52;
const side = (n: string) => (n.endsWith('l') ? 1 : -1);

function model() {
  const s = new Sculpt(); joint(s, 0.26, 1.15, [0, HIP, 0]);
  const bod = part('bod', 0, HIP, 0, (b) => {
    b.add(part('belly', 0, MID - HIP, 0, (q) => {
      q.sphere(ORANGE, R, { s: [1, 0.97, 1] }, 24); // the man himself
      const cup: [number, number][] = []; for (let i = 0; i <= 7; i++) { const a = -Math.PI / 2 + (i / 7) * 1.25; cup.push([Math.cos(a) * (R + 0.03), Math.sin(a) * (R + 0.02)]); } q.lathe(BONE, cup, undefined, 24);
      q.torus(DARK, R + 0.01, 0.075, { p: [0, -0.36, 0], r: [Math.PI / 2, 0, 0], s: [0.96, 0.96, 1.5] }, Math.PI * 2, 22).torus(DARK, R * 0.995, 0.022, { r: [0, Math.PI / 2, 0], s: [0.97, 1, 1] }, Math.PI * 2, 20);
      for (let k = 0; k < 2; k++) for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283 + 0.22, y = k ? 0.78 : -0.2, r = Math.sqrt(R * R - (y / 0.97) ** 2) + 0.005; if (Math.cos(a) > 0.86 && !k) continue; q.ico(STEEL, 0.045, 0, { p: [Math.sin(a) * r, y, Math.cos(a) * r] }); }
      // The oven. Frame, fire, grill.
      q.rbox(DARK, 1.06, 0.92, 0.4, 0.09, { p: [0, 0, 1.0] }, 1).box(['glow', AMBER], 0.78, 0.62, 0.02, { p: [0, 0.02, 1.205] }); for (let i = -2; i <= 2; i++) q.cyl(BONE, 0.022, 0.022, 0.64, { p: [i * 0.15, 0.02, 1.225] }, 'y', 5);
      bolts(q, [[-0.47, 0.39, 1.21], [0.47, 0.39, 1.21], [-0.47, -0.39, 1.21], [0.47, -0.39, 1.21]], 0.035); stripes(q, 0.9, 0.09, [0, -0.5, 1.13], 7);
      q.add(part('lid', 0, -0.33, 1.25, (l) => { l.rbox(ORANGE, 0.86, 0.72, 0.07, 0.03, { p: [0, 0.36, 0] }, 1).box(['glow', EMBER], 0.5, 0.1, 0.01, { p: [0, 0.3, 0.041] }); rod(l, STEEL, [-0.3, 0.6, 0.1], [0.3, 0.6, 0.1], 0.03); for (const x of [-0.3, 0.3]) rod(l, STEEL, [x, 0.6, 0.02], [x, 0.6, 0.1], 0.025); }));
      for (const x of [-0.42, 0.42]) { rod(q, BONE, [x, 0.4, -0.9], [x * 1.1, 1.05, -1.22], 0.12, 0.14, 9); q.cyl(['glow', HOTRED], 0.1, 0.1, 0.02, { p: [x * 1.1, 1.06, -1.225], r: [-0.45, 0, 0] }, 'y', 9); }
      q.sign('HELLO, MY NAME IS\nKEVIN', 0.5, 0.3, { bg: '#f6f3ea', fg: '#b3202a', border: '#b3202a' }, { p: [0.5, 0.66, 0.95], r: [-0.6, 0.48, 0.1] });
    }));
    b.add(part('head', 0, 1.98, 0.12, (q) => { q.cyl(DARK, 0.3, 0.42, 0.2, { p: [0, -0.02, 0] }, 'y', 12).rbox(ORANGE, 0.66, 0.44, 0.56, 0.12, { p: [0, 0.28, 0] }, 2); eye(q, 0.15, [0, 0.33, 0.27], { color: HOTRED }); brows(q, 0.16, [0, 0.33, 0.28], 0.35, DARK); q.box(DARK, 0.4, 0.09, 0.05, { p: [0, 0.11, 0.28] }); for (let i = -2; i <= 2; i++) q.box(STEEL, 0.05, 0.07, 0.03, { p: [i * 0.075, 0.11, 0.3] }); aerial(q, [-0.22, 0.48, -0.1], 0.42, -0.3, HOTRED); joint(q, 0.1, 0.78, [0, 0.26, -0.05]); }));
    for (const n of ARMS) { const d = side(n); b.add(part(n, d * 1.24, 2.14 - HIP, 0.05, (q) => {
      q.sphere(DARK, 0.3, undefined, 12).cyl(STEEL, 0.13, 0.13, 0.72, undefined, 'x', 8); plate(q, ORANGE, 0.5, 0.5, 0.72, [d * 0.2, 0.02, 0.3], { bevel: 0.1, rivet: 0.028 }); q.cyl(BONE, 0.3, 0.3, 0.26, { p: [d * 0.2, 0.38, 0.12] }, 'x', 14).cyl(STEEL, 0.1, 0.1, 0.3, { p: [d * 0.2, 0.38, 0.12] }, 'x', 8); hose(q, [[d * 0.2, 0.62, 0.2], [d * 0.32, 0.5, 0.62], [d * 0.24, 0.2, 0.74]], 0.05); stripes(q, 0.42, 0.08, [d * 0.2, -0.16, 0.667], 5);
      q.add(part(`rot_${n.at(-1)}`, d * 0.2, 0.02, 0.66, (g) => { g.cyl(DARK, 0.25, 0.25, 0.14, { p: [0, 0, 0.05] }, 'z', 12); for (let i = 0; i < 6; i++) { const a = i * 1.047, x = Math.cos(a) * 0.15, y = Math.sin(a) * 0.15; g.cyl(BONE, 0.052, 0.052, 0.95, { p: [x, y, 0.52] }, 'z', 6).cyl(['glow', HOTRED], 0.036, 0.036, 0.01, { p: [x, y, 1.002] }, 'z', 6); } for (const z of [0.4, 0.86]) g.tube(STEEL, 0.235, 0.19, 0.07, { p: [0, 0, z] }, 'z', 12); }));
    })); }
  });
  s.add(bod); for (const n of ['leg_l', 'leg_r']) { const d = side(n); s.add(part(n, d * 0.5, HIP, 0, (q) => { joint(q, 0.21, 0.4, [0, 0, 0]); q.cyl(BONE, 0.19, 0.16, 0.62, { p: [0, -0.36, 0] }, 'y', 10).rbox(ORANGE, 0.52, 0.24, 0.78, 0.07, { p: [0, -HIP + 0.13, 0.1] }, 1); rod(q, STEEL, [d * 0.14, -0.1, -0.16], [d * 0.1, -0.7, -0.14], 0.04); for (const x of [-0.16, 0, 0.16]) q.box(STEEL, 0.12, 0.13, 0.08, { p: [x, -HIP + 0.08, 0.5] }); })); }
  return s.build();
}

/** Shoulders, belly, feet. Runs every frame whatever he is doing. */
function pose(p: Prop, dt: number, w: WorldApi) {
  const s = p.state, b = p.bot!, m = s.mode as string, a = tread(p, dt, w, 0.95, 0.5, 0.38), k = s.pace, jig = (s.jig ??= new Spring(130, 5.5)) as Spring, wild = b.stun > 0 || m === 'dizzy' || m === 'oops';
  if (s.foot) { s.foot = 0; jig.kick(-1.5); } const j = clamp(jig.update(dt), -0.22, 0.22), t = b.age, lean = m === 'bump' ? -0.32 : m === 'paw' ? -0.24 : m === 'charge' ? 0.42 : m === 'vent' ? 0.2 : wild ? -0.12 + Math.sin(t * 7) * 0.1 : s.slam > 0 ? 0.4 : 0.05 * k; s.slam = (s.slam ?? 0) - dt;
  const roll = Math.sin(a) * 0.13 * k + (wild ? Math.sin(t * 5.3) * 0.16 : 0), puff = ease(p, 'puff', m === 'bump' || m === 'paw' ? 0.1 : 0, 6, dt), open = ease(p, 'open', m === 'vent' || m === 'dizzy' ? 1 : 0, 9, dt);
  const bod = node(p, 'bod')!; bod.rotation.set(ease(p, 'lean', lean, m === 'charge' || s.slam > 0 ? 14 : 5, dt), 0, roll); bod.position.y = HIP + Math.abs(Math.cos(a)) * 0.05 * k; node(p, 'belly')!.scale.set(1 + puff + j * 0.5, 1 + puff * 0.4 - j, 1 + puff + j * 0.5);
  w.open(p, 'core', open > 0.4); turn(p, 'lid', open * 1.75 + (open > 0.1 ? Math.sin(t * 30) * 0.03 : 0)); for (const n of ['leg_l', 'leg_r']) turn(p, n, Math.sin(a) * 0.55 * k * side(n), 0, -roll * 0.6); if (wild) turn(p, 'head', Math.sin(t * 9) * 0.2, Math.sin(t * 6) * 0.6); else watch(p, 'head', w, dt, 1.1, 6);
  const spin = ease(p, 'spin', m === 'spin' || m === 'sweep' ? 1 : 0, m === 'spin' ? 2.2 : 1.4, dt); s.rot = (s.rot ?? 0) + spin * dt * 26; s.loop?.set({ pos: p.center, gain: spin * 0.75, pitch: 0.35 + spin * 0.6 });
  for (const n of ARMS) { const o = node(p, n); if (!o) continue; const want = m === 'spin' || m === 'sweep' ? s.drop ?? 0 : m === 'vent' ? 0.75 : wild ? -0.5 + Math.sin(t * 11 + side(n)) * 0.5 : 0.35 + Math.sin(a) * 0.15 * k * side(n); s[n] = (s[n] ?? want) + (want - (s[n] ?? want)) * Math.min(1, dt * 7); o.rotation.x = s[n] - bod.rotation.x; const r = node(p, `rot_${n.at(-1)}`); if (r) r.rotation.z = s.rot * side(n); }
  if (open > 0.5 && (s.puffT = (s.puffT ?? 0) - dt) <= 0) { s.puffT = 0.09; const q = tip(p, 'belly', rand(-0.3, 0.3), 0.3, 1.25); w.fx.smoke(q, new THREE.Vector3(rand(-0.4, 0.4), 1.8, rand(-0.4, 0.4)), 0.55, 0xd8d4cc, 1.1); if (Math.random() < 0.3) w.fx.burst(q, 'embers', 2, 0.8); }
}

export const FAT: RobotDef = {
  id: 'bot_boss_fat', name: 'Big Kevin', value: 5000, hp: 4500, material: 'metal', mass: 2600, bot: { weight: 14, r: 1.65, h: 3.3, speed: 2.1, turn: 1.7, big: true, boss: 'BIG KEVIN', stagger: 900, knock: 0, eye: [0, 3.2, 0.5] }, model,
  colliders: [{ k: 'ball', r: 1.17, p: [0, MID, 0] }, { k: 'box', half: [0.8, 0.5, 0.4], p: [0, 0.5, 0.05] }],
  parts: [
    ...ARMS.map((n): PartZone => ({ name: n, node: n, follow: true, hp: 900, mult: 0.4, value: 600, label: 'DISARMED', colliders: [{ k: 'box', half: [0.3, 0.38, 0.85], p: [side(n) * 1.46, 2.2, 0.72] }] })),
    { name: 'core', node: 'bod', follow: true, hp: Infinity, mult: 3, weak: 'COOKED', shut: true, colliders: [{ k: 'box', half: [0.48, 0.42, 0.12], p: [0, MID, 1.2] }] }, { name: 'head', node: 'bod', follow: true, hp: Infinity, colliders: [{ k: 'box', half: [0.36, 0.28, 0.33], p: [0, 3.17, 0.12] }] },
  ],
  onSpawn(p, w) { enlist(p, w); p.state.loop = w.own(w.audio.loop('minigun_spin', { pos: p.pos, gain: 0 })); p.state.mode = ''; },
  onHit(p, h, w) { closed(p, h); soak(p, h, w, 140, 340, 0.27, 0.45, { core: 0.8, head: 0.62 }); (p.state.jig as Spring | undefined)?.kick(clamp(h.damage / 60, 0.15, 1.6) * (Math.random() < 0.5 ? 1 : -0.7)); },
  onPart(p, part, h, w) { const at = p.center.clone().addScaledVector(h.dir, -0.6); w.explode(at, { style: 'small', radius: 2.4, damage: 60, force: 6, by: p }); relax(p, w); mode(p, 'oops', 1.1); p.state.cd = 0.8; chat(p, w, 0.42, 0.9); w.audio.play('bot_hurt', { pos: p.center, gain: 1, pitch: 0.55 }); if (!ARMS.some((n) => p.parts[n]!.alive)) w.after(1.2, () => p.alive && w.audio.play('hiss', { pos: p.center, gain: 0.8 })); },
  onUpdate(p, dt, w) {
    const b = p.bot!, s = p.state, me = w.playerPos, d = flat(p.pos, me), arms = ARMS.filter((n) => p.parts[n]!.alive), n = arms.length, ill = clamp(1 - p.hp / (p.def.hp * 0.4)), k = 1 + (2 - n) * 0.2 + (ill > 0 ? 0.15 : 0); s.t -= dt; s.cd = (s.cd ?? 1.6) - dt; s.bd = (s.bd ?? 0) - dt; pose(p, dt, w); ail(p, dt, w, ill, 2.4, 1.1);
    if (b.stun > 0) { if (s.mode) { mode(p, ''); s.cd = Math.max(s.cd, 0.4); } relax(p, w); return; }
    switch (s.mode) {
      case 'spin': { // two lines settle on where the sweep will begin
        const u = prog(p), at = angleTo(p, me); if (s.t > 0.35) s.a0 = at; s.a = s.a0 - s.dir * HALF; glow(p, u * 1.4); w.face(p, ahead(p, s.a, 9)); level(p, w, arms, d, u > 0.15); if (s.t <= 0) mode(p, 'sweep', n > 1 ? 4 : 3); return;
      }
      case 'sweep': {
        const u = prog(p), v = u < 0.5 ? u * 4 - 1 : 3 - u * 4, x = v * (0.45 + 0.55 * v * v); if (!n) { mode(p, ''); return; } s.a0 += clamp(wrap(angleTo(p, me) - s.a0), -1, 1) * dt * (n > 1 ? 0.24 : 0.38); s.a = s.a0 + s.dir * HALF * x; glow(p, 0.6); w.face(p, ahead(p, s.a, 9)); level(p, w, arms, d, false);
        if ((s.n = (s.n ?? 0) - dt) <= 0) { s.n = (n > 1 ? 0.075 : 0.095) / (ill > 0 ? 1.12 : 1); const a = arms[(s.k = (s.k ?? 0) + 1) % n]!, m = muzzle(p, w, tip(p, `rot_${a.at(-1)}`, 0, 0, 1.05)), to = ahead(p, s.a, Math.max(4.5, d), 0).setY(me.y + (s.k % 3 ? 1.1 : 0.65)); w.bolt(m, to.sub(m).normalize().add(new THREE.Vector3(rand(-0.02, 0.02), rand(-0.015, 0.02), rand(-0.02, 0.02))), { speed: 16, damage: 5, color: 0xff6a2a, size: 1.5 }); w.audio.play('laser_big', { pos: m, gain: 0.4, pitch: rand(1.25, 1.45) }); (s.jig as Spring).kick(rand(-0.5, 0.5)); }
        if (s.t <= 0) { relax(p, w); mode(p, 'vent', ill > 0 ? 1.8 : 2.3); w.audio.play('hiss', { pos: p.center, gain: 0.9, pitch: 0.7 }); } return;
      }
      case 'vent': case 'dizzy': glow(p, 0); if (s.t <= 0) { mode(p, ''); s.cd = rand(0.4, 1) / k; w.audio.play('clank', { pos: p.center, gain: 0.7, pitch: 0.7 }); } return;
      case 'oops': glow(p, 0); if (s.t <= 0) mode(p, ''); return;
      case 'bump': { // breathe in, stomach out
        glow(p, prog(p) * 1.6); w.face(p); if (s.t > 0) return; relax(p, w); mode(p, ''); s.bd = 2; s.cd = Math.max(s.cd, 0.8); s.slam = 0.35; (s.jig as Spring).kick(4); const at = ahead(p, b.yaw, 1.7); w.audio.play('bot_swipe', { pos: at, gain: 1, pitch: 0.5 }); thump(p, w, at, 2.5, 18, 10); return;
      }
      case 'paw': { // a bull, if bulls were ovens
        glow(p, prog(p) * 1.8); w.face(p, ahead(p, s.t > 0.3 ? (s.a = angleTo(p, me)) : s.a, 9)); if ((s.n = (s.n ?? 0) - dt) <= 0) { s.n = 0.3; w.fx.burst(ahead(p, b.yaw + 2.8, 0.7, 0.1), 'dust', 8, 1.4); w.audio.play('bot_stomp', { pos: p.pos, gain: 0.5, pitch: 1.5 }); w.shake(0.15); }
        if (s.t <= 0) { mode(p, 'charge', 1.55); s.hit = false; for (let i = 0; i < 4; i++) w.warn(ahead(p, s.a, 2.6 + i * 2.8), 1.5, 0.35 + i * 0.3); w.audio.play('airhorn', { pos: p.center, gain: 0.8, pitch: 0.6 }); } return;
      }
      case 'charge': {
        const u = prog(p); glow(p, 1.2); w.walk(p, ahead(p, s.a, 4), { speed: 9, face: ahead(p, s.a, 9) }); if (!s.hit && d < 2.25) { s.hit = true; s.t = Math.min(s.t, 0.12); w.hurt(24, p.pos, { knock: 10 }); w.audio.play('thud', { pos: p.center, gain: 1, pitch: 0.6 }); w.shake(0.8); }
        if ((u > 0.3 && Math.hypot(b.vel.x, b.vel.z) < 3) || walled(p, w, s.a, 1.65, 1.6, 0.8)) { relax(p, w); mode(p, 'dizzy', 3.2); (s.jig as Spring).kick(-7); thump(p, w, ahead(p, s.a, 1.3), 2, 12); w.audio.play('boom_small', { pos: p.center, gain: 0.8 }); w.audio.play('bell', { pos: p.center, gain: 0.9, pitch: 0.7 }); } // found a wall
        else if (s.t <= 0) { relax(p, w); mode(p, 'vent', 1.9); } return;
      }
    }
    glow(p, 0); if (d < 2 && (s.boing = (s.boing ?? 0) - dt) <= 0) { s.boing = 0.5; w.hurt(3, p.pos, { knock: 7 }); (s.jig as Spring).kick(5); w.audio.play('squeak', { pos: p.center, gain: 0.8, pitch: 0.5 }); } // lean on him and he leans back
    const see = w.sees(p); if (!room(p, w, dt, see ? d : 99, 3.2, 2.6 * k)) w.walk(p, undefined, { stop: see && n ? 4.5 : see ? 3.4 : 2, face: see ? w.playerEye : undefined, speed: p.def.bot!.speed * k });
    if (s.bd <= 0 && d < 3.7 && (see || !walled(p, w, angleTo(p, me), d, 1, 0))) { mode(p, 'bump', 0.8); w.warn(ahead(p, angleTo(p, me), 1.7), 2.5, 0.8); w.audio.play('bot_arm', { pos: p.center, gain: 0.7, pitch: 0.7 }); }
    else if (s.cd <= 0 && see && d < 24) { if (n && !(w.stood > 0.95 && d < 14 && Math.random() < 0.6) /* he does not queue for people who will not move */) { mode(p, 'spin', 1.25 / k); s.dir = Math.random() < 0.5 ? 1 : -1; s.n = 0; w.audio.play('bot_arm', { pos: p.center, gain: 1 }); } else if (d < 14) { mode(p, 'paw', 1.15); s.n = 0; chat(p, w, 0.45, 0.8); } }
  },
  /** He was mostly gas and snacks. Swells up, thinks about it, goes. */
  onDestroy(p, _h, w) {
    p.state.loop?.stop(); relax(p, w); w.slowmo(0.9, 0.3); w.shake(1); const c = p.center.clone(), r = () => new THREE.Vector3(rand(-1.2, 1.2), rand(-1, 1), rand(-1.2, 1.2)).add(c), bang = (k: number) => { const q = r(); w.explode(q, { style: 'small', radius: 2.4, damage: 120, force: 7 }); w.fx.burst(q, 'sparks', 16, 1.4 * k); };
    w.audio.play('bot_die', { pos: c, gain: 1, pitch: 0.45 }); const at = cues([[0, () => bang(1)], [0.3, () => bang(1)], [0.65, () => bang(1.2)], [0.8, () => w.audio.play('bot_arm', { pos: c, gain: 1, pitch: 0.6 })], [0.95, () => bang(1.3)], ...[1.15, 1.3, 1.42, 1.52, 1.6, 1.67].map((t, i): [number, () => void] => [t, () => w.audio.play('bot_beep', { pos: c, gain: 0.9, pitch: 0.8 + i * 0.15 })])]);
    husk(p, w, 2, (o, t) => { at(t); const u = clamp((t - 0.5) / 1.2), n = 1 + u * u * 0.55 + Math.sin(t * 34) * 0.035 * (t < 1.7 ? 1 : 0), b = o.getObjectByName('belly'), h = o.getObjectByName('bod'), l = o.getObjectByName('lid'), d = o.getObjectByName('head'); b?.scale.set(n, 1 + (n - 1) * 0.7, n); if (h) { h.rotation.z = Math.sin(t * 9) * 0.1 * (1 - u); h.rotation.x = -0.1 * u; h.position.y = HIP + u * 0.15; } if (l) l.rotation.x = 1.8 * clamp(t * 3); if (d) { d.rotation.set(-0.5 * u, Math.sin(t * 13) * 0.5, 0); d.position.y = 1.98 + u * 0.5; } for (const n of ARMS) { const a = o.getObjectByName(n); if (a) a.rotation.set(Math.sin(t * 15 + side(n)) * 0.7 - 0.6, 0, side(n) * u * 0.7); } if (Math.random() < 0.5) w.fx.smoke(r().setY(c.y + 0.8), new THREE.Vector3(rand(-1, 1), 2, rand(-1, 1)), 0.8, 0x33343a, 1.2); },
      (o) => {
        w.explode(c, { style: 'fuel', radius: 7.5, damage: 700, force: 16 }); w.after(0.2, () => { w.explode(c.clone().setY(c.y + 1), { style: 'small', radius: 4.5, damage: 200, force: 8 }); w.slowmo(0.7, 0.4); }); w.shake(1.8); w.audio.play('boom_huge', { pos: c, gain: 1 }); w.audio.play('party_horn', { pos: c, gain: 0.8, pitch: 0.7, delay: 0.5 });
        rain(p, o, w, ['head', 'arm_l', 'arm_r', 'leg_l', 'leg_r', 'lid'], 1.5); for (const [k, n] of [['popcorn', 60], ['candy', 40], ['toast', 14], ['cash', 40], ['coins', 40], ['sparks', 40]] as const) w.fx.burst(c, k, n, 2.4); w.fx.shatter({ center: c, size: new THREE.Vector3(2.2, 2, 2.2), material: 'metal', colors: [0xe06a1c, 0xc2560f, 0x4a525d, 0xb4bdc7], count: 36, from: c.clone().setY(c.y - 1), power: 2.4 });
      });
    return true;
  },
};
/** Where both guns point: a spot on the ground line at angle s.a, his distance. Sets the arms' pitch and draws the lines. */
function level(p: Prop, w: WorldApi, arms: readonly string[], d: number, line: boolean) { const s = p.state, y = w.playerPos.y - p.pos.y + 1; s.drop = Math.atan2(2.16 - y, Math.max(3, d - 0.7)); arms.forEach((n, i) => { const m = tip(p, `rot_${n.at(-1)}`, 0, 0, 1.05); sight(w, i as 0 | 1, line, m, ahead(p, p.bot!.yaw, Math.max(4.5, d) * 1.15, y - 0.015 * d)); }); if (line && (s.lineT = (s.lineT ?? 0) - 1) <= 0) { s.lineT = 9; for (const n of arms) { const m = tip(p, `rot_${n.at(-1)}`, 0, 0, 1.05); w.fx.beam(m, ahead(p, p.bot!.yaw, Math.max(4.5, d) * 1.1, y), 0xff4a20, 0.05 + prog(p) * 0.09, 0.16); w.fx.light(m, 0xff5a20, 2 + prog(p) * 4, 5, 0.16); } } if (arms.length < 2) sight(w, 1, false); }
