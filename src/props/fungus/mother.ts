import * as THREE from 'three';
import { clamp, damp, rand } from '../../core/math';
import { Sculpt, type Surf } from '../../core/sculpt';
import type { Prop } from '../../core/types';
import { FUSED, FUSED_DEAD } from '../smash/fuse';
import { CAP, crown, flinch, mix, muffle, node, out, part, patient, pop, shamble, skin, slap, splat, sprigs, tendril, turn, warp, type FungusDef } from './kit';

const RUBBER: Surf = ['rubber', '#2b2430'], BRASS: Surf = ['gold', '#c79a4a'], TIN: Surf = ['gunmetal', '#5f665e'], NUB = [[0.62, 0.55, 0.42], [-0.66, 0.62, 0.34], [0.5, 0.28, -0.6], [-0.52, 0.34, -0.55]] as const;
/** The bag it all comes out of: hot at the bottom where it is busy, cooler and veined towards the neck. */
const bag = (s: Sculpt) => skin(s, 'glow', warp(new THREE.SphereGeometry(0.4, 20, 15), (v) => { const k = 1 + 0.045 * Math.sin(v.x * 17) * Math.sin(v.y * 15); v.x *= k; v.z *= k * 0.86; v.y *= 1.12; }), (c, x, y, z) => { const d = Math.min(1, Math.hypot(x, y + 0.05) / 0.44), q = z > 0 ? (1 - d) ** 1.2 : 0, v = Math.abs(Math.sin(Math.atan2(y - 0.3, x) * 5 + d * 2)), k = 0.52 + 0.48 * Math.max(clamp(v * 1.6), 1 - d * 1.6); c.setRGB((0.95 + q * 1.0) * k, (0.25 + q * 0.85) * k * k, (0.05 + q * q * 0.35) * k * k); });

function model() {
  const s = new Sculpt(), foot = (d: number) => part(d > 0 ? 'footL' : 'footR', d * 0.36, 0.42, 0, (q) => { skin(q, 'matte', tendril([[0, 0.12, 0], [d * 0.05, -0.14, 0.05], [d * 0.08, -0.34, 0.12]], 0.21, 0.25, 5, 9), (c, _x, y) => { mix(c, '#6d4636', '#cfae7c', 1 + y * 2.2); }); for (const t of [-0.16, 0, 0.16]) skin(q, 'matte', tendril([[d * 0.08 + t * 0.6, -0.3, 0.2], [d * 0.08 + t * 1.2, -0.33, 0.36], [d * 0.08 + t * 1.5, -0.39, 0.46]], 0.09, 0.04, 3, 6), (c) => { c.set('#7a5140'); }); });
  s.add(foot(1)); s.add(foot(-1));
  s.add(part('body', 0, 0.4, 0, (b) => {
    // Three aprons, one over the other, and a neck. She has let herself grow.
    skin(b, 'matte', warp(turn([[0, -0.08], [0.5, -0.06], [0.74, 0.16], [0.8, 0.44], [0.68, 0.84], [0.52, 1.2], [0.4, 1.55], [0.42, 1.86]], 26).rotateY(Math.PI), (v) => { const a = Math.atan2(v.x, v.z), k = 1 + 0.035 * Math.sin(a * 4 + v.y * 3) + 0.02 * Math.sin(a * 9 - v.y * 5); v.x *= k; v.z *= k; }), (c, x, y, z) => { const a = Math.atan2(x, z); mix(c, '#8f5f52', '#f3e2c0', y * 0.75 + 0.18 + 0.1 * Math.sin(a * 16 + y * 5)); });
    for (const [y, r, n, o] of [[0.62, 0.72, 9, 0], [1.02, 0.58, 8, 1.3], [1.5, 0.42, 7, 2.1]] as const) skin(b, 'matte', warp(turn([[r - 0.06, 0.12], [r + 0.08, 0.06], [r + 0.22, -0.14], [r + 0.2, -0.17], [r + 0.02, -0.04], [r - 0.06, 0]], 30).rotateY(Math.PI), (v) => { const a = Math.atan2(v.x, v.z), q = clamp((Math.hypot(v.x, v.z) - r) / 0.2), front = Math.max(0, Math.cos(a)) ** 6; v.y += q * (0.045 * Math.sin(a * n + o) - 0.05 * Math.abs(Math.sin(a * n * 0.5 + o)) + (y < 1.4 ? 0.12 * front : 0)); }), (c, x, yy, z) => { mix(c, '#fff0d2', '#b0527c', -yy * 4.5 + 0.15); if (Math.abs(Math.sin(Math.atan2(x, z) * 15)) < 0.35) c.multiplyScalar(0.8); }, { p: [0, y, 0] });
    sprigs(b, [[0.55, 0.74, -0.45, 2.1], [0.42, 0.8, -0.56, 1.4], [-0.6, 0.74, -0.4, 1.8], [-0.36, 1.14, -0.46, 1.5]], CAP.mother);
    // The next ones, waiting their turn. They come out one size up.
    NUB.forEach(([x, y, z], i) => b.add(part(`nub${i}`, x, y, z, (q) => { skin(q, 'matte', tendril([[0, -0.05, 0], [0, 0.08, 0], [0, 0.17, 0]], 0.05, 0.045, 3, 6), (c) => { c.set('#efe0b8'); }); q.add(part('', 0, 0.15, 0, (k) => { crown(k, 0.17, 0.13, 0, CAP.shambler, { seg: 11, spots: 3, spot: ['polymer', '#ffe9d8'] }); })); }), { p: [x, y, z], r: [z * 0.6, 0, -x * 0.6] }));
    for (const d of [-1, 1]) b.add(part(d > 0 ? 'armL' : 'armR', d * 0.5, 1.24, 0.06, (a) => { skin(a, 'matte', tendril([[0, 0, 0], [d * 0.26, -0.2, 0.06], [d * 0.3, -0.56, 0.22], [d * 0.12, -0.78, 0.4]], 0.13, 0.1, 9, 8), (c, x, y, z) => { mix(c, '#8a5548', '#eedab2', 1.05 + y * 1.1 + 0.12 * Math.sin(x * 30 + z * 27)); }); for (const t of [-1, 0, 1]) skin(a, 'matte', tendril([[d * 0.12 + t * 0.05, -0.76, 0.4], [d * 0.05 + t * 0.1, -0.8, 0.52], [t * 0.12, -0.92, 0.58]], 0.05, 0.025, 4, 5), (c) => { c.set('#9a5a68'); }); }));
    b.add(part('cap', 0, 1.8, 0, (c) => { crown(c, 1.08, 0.72, 0.03, CAP.mother, { spots: 13, spot: ['polymer', '#ffe9d8'], seg: 26, wave: 0.075, droop: 0.34, gill: ['matte', '#b07ad0'], rim: '#ffd9c8' }); for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.26, r = 0.97, l = 0.14 + (i % 3) * 0.09; if (Math.cos(a) > 0.8) continue; skin(c, 'matte', tendril([[Math.sin(a) * r, -0.16, Math.cos(a) * r], [Math.sin(a) * r, -0.24 - l * 0.5, Math.cos(a) * r], [Math.sin(a) * r, -0.24 - l, Math.cos(a) * r]], 0.022, 0.012, 3, 4), (k) => { k.set('#ffe6d0'); }); } }));
    // Civil defence issue, 1961, one size. Whatever is in there, it is not breathing air.
    b.add(part('bulb', 0, 1.1, 0.66, (q) => { bag(q); q.torus(RUBBER, 0.36, 0.055, { p: [0, 0.02, 0.0], s: [1, 1.12, 1] }, 6.283, 20); for (const d of [-1, 1]) { q.torus(BRASS, 0.135, 0.032, { p: [d * 0.17, 0.17, 0.27], r: [-0.42, d * 0.5, 0] }, 6.283, 14); for (const y of [0.24, -0.12]) skin(q, 'rubber', tendril([[d * 0.34, y, 0.02], [d * 0.5, y + 0.06, -0.24], [d * 0.44, y + 0.1, -0.6]], 0.035, 0.035, 5, 5), (c) => { c.set('#2b2430'); }); }
      q.torus(RUBBER, 0.13, 0.045, { p: [0, -0.26, 0.27], r: [0.7, 0, 0] }, 6.283, 12).cyl(TIN, 0.115, 0.135, 0.15, { p: [0, -0.31, 0.33], r: [0.75 + Math.PI / 2, 0, 0] }, 'y', 12); for (let i = 0; i < 5; i++) { const a = i * 1.257; q.cyl(['rubber', '#141216'], 0.02, 0.02, 0.012, { p: [Math.sin(a) * 0.06, -0.37 + Math.cos(a) * 0.05, 0.395 + Math.cos(a) * 0.04], r: [0.75, 0, 0] }, 'z', 6); } }));
  })); return s.build();
}
const lay = (p: Prop) => { const s = p.state; return (s.kids = ((s.kids ?? []) as Prop[]).filter((x) => x.alive)); };

/** Keeps making more of them and patches up the ones there are, for as long as the bag on her face is lit. Everything else about her is only large. Shoot the lamp first; then it is just a matter of walking faster than she does. */
export const MOTHER: FungusDef = {
  id: 'fun_mother', name: 'Mother of Mold', value: 700, hp: 900, material: 'fungus', mass: 400, model,
  bot: { weight: 5, r: 0.85, h: 2.9, speed: 0.8, turn: 1.5, eye: [0, 1.7, 0.7], crush: 120, stagger: 330, knock: 0.1, plate: [145, 165] },
  colliders: [{ k: 'cyl', r: 0.68, h: 1.9, p: [0, 1.1, -0.04] }, { k: 'cyl', r: 1, h: 0.62, p: [0, 2.48, 0] }],
  parts: [{ name: 'bulb', node: 'bulb', follow: true, hp: 230, mult: 2, weak: 'UNMASKED', value: 250, label: 'BULB OUT', colliders: [{ k: 'ball', r: 0.45, p: [0, 1.5, 0.66] }] }],
  /** Three aprons deep. Anything through the front of the mask counts double, anything through the wool about as much as a brick. */
  onHit(p, h) { muffle(p, h, 0.3); if (h.part === 'bulb') flinch(p, h); else if (h.source === 'bullet') h.damage = 55 * (1 - Math.exp(-h.damage / 55)); },
  onUpdate(p, dt, w) {
    const s = p.state, b = p.bot!, t = b.age, lit = p.parts.bulb!.alive, body = node(p, 'body')!, head = node(p, 'cap')!, bulb = node(p, 'bulb'); shamble(p, dt, w, { body: 'body', l: 'footL', r: 'footR' }, { stride: 0.8, sway: 0.09, hop: 0.05, gain: 0.5, pitch: 0.55 });
    s.wob ??= 0; s.wobV ??= 0; const f = Math.min(dt, 0.033); s.wobV += (-s.wob * 120 - s.wobV * 7) * f; s.wob += s.wobV * f; s.sag = damp(s.sag ?? 0, lit ? 0 : 1, 3, dt); const br = Math.sin(t * 1.7) * 0.018, push = Math.max(0, (s.push = (s.push ?? 0) - dt)), heave = push > 0 ? Math.sin(push * 9) * 0.09 : 0; body.scale.set(1 - br - heave + s.sag * 0.08, 1 + br * 1.4 + heave - s.sag * 0.13, 1 - br - heave + s.sag * 0.08);
    s.healT = Math.max(0, (s.healT ?? 0) - dt); if (bulb && lit) bulb.scale.setScalar(1 + Math.sin(t * 3.1) * 0.035 + s.healT * 0.22 + (push > 0 ? 0.1 : 0) + s.wob * 0.4); const ripe = lit ? clamp(1 - (s.brood ?? 3) / 7) : 0; NUB.forEach((_, i) => { const n = node(p, `nub${i}`); if (n) n.scale.setScalar(damp(n.scale.x, i === (s.nth ?? 0) % 4 ? 0.55 + ripe * 1.1 : 0.75, 6, dt)); }); if (out(p)) return;
    if (lit) {
      s.hum.set({ pos: p.center });
      if ((s.heal = (s.heal ?? 1.5) - dt) <= 0) { s.heal = 0.9; const q = patient(p, w, 8); if (q && w.heal(q, 20, p)) s.healT = 0.5; }
      if ((s.brood = (s.brood ?? 3) - dt) <= 0) { s.brood = 7; if (lay(p).length < 3 && w.bots.length < w.crowd) { const a = b.yaw + rand(-1.3, 1.3), at = new THREE.Vector3(p.pos.x + Math.sin(a) * 2.8, p.pos.y, p.pos.z + Math.cos(a) * 2.8), free = w.arrivals(4, 4).sort((x, y) => x.distanceToSquared(at) - y.distanceToSquared(at))[0]; if (free) { s.push = 0.7; s.kids.push(w.summon('fun_shambler', free)); const n = tipOf(p, (s.nth ?? 0) % 4); w.fx.burst(n, 'spores', 10, 0.8); w.audio.play('fun_talk', { pos: p.center, gain: 0.9, pitch: 0.55 }); s.nth = (s.nth ?? 0) + 1; } } }
    }
    // Up on her toes, arms wide, and then all of it comes down in front of her.
    const k = slap(p, dt, w, { reach: 2.1, wind: 1.05, rest: 1.2, damage: 22, knock: 7, arc: 0.95 }), up = k === 0 ? 0 : k < 1 ? clamp(k * 1.6) : Math.max(0, 1 - (k - 1) * 9); head.rotation.set((k > 0 && k < 1 ? -0.3 * up : k >= 1 ? 0.5 * Math.max(0, 1 - (k - 1) * 1.6) : 0) + s.sag * 0.16 + s.wob * 0.25, 0, Math.sin(t * 1.1) * 0.04 + s.sag * 0.1); body.rotation.x = damp(body.rotation.x, k === 0 ? 0.04 : k < 1 ? -0.16 * up : k < 1.6 ? 0.3 : 0.04, k >= 1 ? 20 : 7, dt);
    for (const [n, d] of [['armL', 1], ['armR', -1]] as const) { const a = node(p, n); if (a) a.rotation.set(-up * 1.5 + Math.sin(t * 1.9 + d) * 0.07, 0, d * (0.08 + up * 0.75 + s.healT * 0.8)); } if (k >= 1 && !s.thud) { s.thud = true; const q = new THREE.Vector3(p.pos.x + Math.sin(b.yaw) * 1.5, p.pos.y + 0.1, p.pos.z + Math.cos(b.yaw) * 1.5); w.fx.burst(q, 'dust', 12, 1.2); w.audio.play('fun_splat', { pos: q, gain: 0.8, pitch: 0.6 }); w.shake(0.25); } if (k < 1) s.thud = false;
    if (!k) w.walk(p, undefined, { stop: 1.5, speed: lit ? (push > 0 ? 0.1 : 0.8) : 1.5 });
  },
  onSpawn(p, w) { p.state.hum = w.own(w.audio.loop('fun_hum', { pos: p.pos, gain: 0.6 })); p.state.bag = node(p, 'bulb'); /* it is no longer on her by the time she hears about it */ },
  onPart(p, _n, h, w) { (p.state.bag as THREE.Object3D).traverse((o) => { const m = o as THREE.Mesh; if (m.material === FUSED) m.material = FUSED_DEAD; }); p.state.wobV = -4; p.state.hum.stop(); w.audio.play('fun_bulb', { pos: p.center, gain: 1 }); w.fx.burst(h.point, 'goo', 22, 1.5); w.bonus(p.center.clone().add(new THREE.Vector3(0, 1, 0)), 'NO MORE KIDS', 60); },
  onDestroy(p, h, w) { p.state.hum.stop(); pop(p, 'cap', w, h.dir, h.weak ? 10 : 7, 1.6, 6); for (const n of [0, 1, 2, 3]) { const o = node(p, `nub${n}`); if (o) w.debris(o, { vel: new THREE.Vector3(rand(-4, 4), rand(4, 7), rand(-4, 4)), material: 'fungus', life: 5 }); } return splat(p, h, w, ['bulb', 'body'], 2, ['armL', 'armR']); },
};
const tipOf = (p: Prop, i: number) => node(p, `nub${i}`)?.getWorldPosition(new THREE.Vector3()) ?? p.center.clone();
