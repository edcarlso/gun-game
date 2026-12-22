import type * as THREE from 'three';
import { mats } from '../../core/mats';
import { rand } from '../../core/math';
import type { PropId } from '../../core/catalog';
import type { ColliderSpec, HitInfo, Prop, PropDef, V3, WorldApi } from '../../core/types';
import { JEEP, PICKUP, SEDAN, SPORTS, jeep, pickup, sedan, sports, wheelSpots, type CarPart } from './carModels';
import { boom, puff, sc, smoulder, toLocal, toss, v3, world } from './kit';

/** Hide the (merged) glass of this one instance and rain the remains. */
export function shatterGlass(p: Prop, w: WorldApi, at: V3, size: V3, from?: THREE.Vector3) {
  if (p.state.glassGone || !p.object) return; p.state.glassGone = true;
  p.object.traverse((o) => { if ((o as THREE.Mesh).material === mats.glass) o.visible = false; });
  w.fx.shatter({ center: world(p, ...at), size: v3(...size), quat: p.quat.clone(), material: 'glass', colors: [0xbfe3f2, 0x8fc4da], count: 26, from, power: 1 });
  w.audio.play('break_glass', { pos: p.center, gain: 1, pitch: rand(0.8, 1) });
}
/** At most one alarm at a time per level, or a car park becomes unlistenable. */
const alarms = new WeakMap<WorldApi, number>();
function alarm(p: Prop, w: WorldApi, spots: V3[]) {
  if (p.state.alarm) return; p.state.alarm = true;
  if (w.time - (alarms.get(w) ?? -99) > 3) { alarms.set(w, w.time); w.audio.play('car_alarm', { pos: p.center, gain: 0.8, pitch: rand(0.92, 1.1) }); }
  for (let i = 0; i < 6; i++) w.after(i * 0.42, () => { if (p.alive) for (const s of [spots[0]!, spots[3]!]) w.fx.light(world(p, s[0], s[1] + 0.4, s[2] * 1.4), 0xffa020, 6, 5, 0.2); });
}
interface CarDef {
  id: PropId; name: string; value: number; hp: number; mass: number; variants?: number; build: (v: number, part?: CarPart) => THREE.Object3D;
  spots: V3[]; glassY: number; glass: { at: V3; size: V3 }; colliders: ColliderSpec[]; parts: [CarPart, number /* count */][]; siren?: boolean; blast: number;
}
function carDef(d: CarDef): PropDef {
  const key = (p: Prop, part: string) => `${d.id}-${p.variant}-${part}`;
  const tyre = (p: Prop, h: HitInfo, w: WorldApi) => {
    const l = toLocal(p, h.point), pop = (p.state.pop ??= []) as number[];
    d.spots.forEach((s, i) => {
      if (pop.includes(i) || Math.hypot(l.y - s[1], l.z - s[2]) > s[1] * 1.05 || Math.sign(l.x) !== Math.sign(s[0]) || Math.abs(l.x) < Math.abs(s[0]) - 0.35) return;
      pop.push(i); w.audio.play('pop', { pos: h.point, pitch: 0.6 }); w.audio.play('hiss', { pos: h.point, gain: 0.6, pitch: 1.3 }); w.fx.burst(h.point, 'dust', 10, 1.4, h.normal);
      w.push(p, v3(0, p.def.mass * 1.5, 0), h.point);
      toss(p, w, 'hubcap', hubcap, { at: [s[0], s[1], s[2]], vel: v3(h.normal.x * 4, 6, h.normal.z * 4), spin: 14, life: 5, mass: 2 });
    });
  };
  return {
    id: d.id, name: d.name, value: d.value, hp: d.hp, mass: d.mass, material: 'metal', burns: true, variants: d.variants ?? 1,
    model: (v) => d.build(v, 'all'), colliders: d.colliders, explosive: { style: 'fuel', radius: d.blast, damage: 220, force: 13 }, sound: 'break_metal',
    onHit(p, h, w) {
      if (h.damage < 2 || h.source === 'script') return;
      if (d.siren !== false) alarm(p, w, d.spots);
      if (h.source === 'bullet') tyre(p, h, w);
      if (!p.state.glassGone && (h.damage > 60 || toLocal(p, h.point).y > d.glassY || p.hp < d.hp * 0.6)) shatterGlass(p, w, d.glass.at, d.glass.size, h.point);
    },
    onDestroy(p, _h, w) {
      const c = p.center.clone(); shatterGlass(p, w, d.glass.at, d.glass.size);
      boom(w, c, d.blast, 220, 13);
      w.audio.play('break_metal', { pos: c, gain: 1.2, pitch: 0.7 });
      toss(p, w, key(p, 'husk'), () => d.build(p.variant, 'husk'), { vel: v3(rand(-1.2, 1.2), rand(5, 7), rand(-1.2, 1.2)), spin: 2.2, burnt: true, burning: true, life: 14, mass: d.mass * 0.6 });
      for (const [part, n] of d.parts) for (let i = 0; i < n; i++) {
        const s = d.spots[i === 0 ? 0 : 3]!, wheel = part === 'wheel', hood = part === 'hood';
        toss(p, w, key(p, part), () => d.build(p.variant, part), { at: wheel ? s : undefined, up: hood ? 15 : wheel ? 6 : 7, out: hood ? 1.5 : 6, spin: hood ? 11 : 8, trail: hood || wheel ? 'fire' : undefined, burnt: wheel, life: 9, mass: 20 });
      }
      w.after(0.55, () => puff(w, c.clone().add(v3(rand(-0.6, 0.6), 0.6, rand(-0.6, 0.6))), 2, 'fuel')); if (Math.random() < 0.6) w.after(1.2, () => puff(w, c, 1.5, 'fuel'));
      smoulder(w, c, 5, 1.1); return true;
    },
  };
}
const hubcap = () => sc().cyl(['chrome', '#dfe4e8'], 0.1, 0.19, 0.03, undefined, 'x', 14).build();

export const CARS: PropDef[] = [
  carDef({ id: 'car_sedan', name: 'Sensible Sedan', value: 600, hp: 400, mass: 1200, variants: 4, build: sedan, spots: wheelSpots(SEDAN), glassY: 0.95, glass: { at: [0, 1.18, -0.4], size: [1.5, 0.5, 2.4] }, blast: 6,
    colliders: [{ k: 'box', half: [0.92, 0.42, 2.33], p: [0, 0.52, 0] }, { k: 'box', half: [0.72, 0.26, 1.1], p: [0, 1.19, -0.4] }, ...feet(SEDAN)], parts: [['hood', 1], ['trunk', 1], ['door', 1], ['wheel', 2]] }),
  carDef({ id: 'car_sports', name: 'Midlife Crisis', value: 950, hp: 340, mass: 1100, variants: 3, build: sports, spots: wheelSpots(SPORTS), glassY: 0.8, glass: { at: [0, 0.98, -0.45], size: [1.5, 0.36, 2.3] }, blast: 6,
    colliders: [{ k: 'box', half: [0.98, 0.36, 2.2], p: [0, 0.5, 0] }, { k: 'box', half: [0.7, 0.16, 0.85], p: [0, 1.0, -0.5] }, ...feet(SPORTS)], parts: [['hood', 1], ['trunk', 1], ['door', 1], ['wheel', 2]] }),
  carDef({ id: 'pickup', name: 'Payment Plan Pickup', value: 750, hp: 460, mass: 1700, variants: 2, build: pickup, spots: wheelSpots(PICKUP), glassY: 1.2, glass: { at: [0, 1.5, 0.35], size: [1.6, 0.6, 1.7] }, blast: 6.5,
    colliders: [{ k: 'box', half: [0.98, 0.42, 2.7], p: [0, 0.78, 0] }, { k: 'box', half: [0.8, 0.34, 0.85], p: [0, 1.52, 0.35] }, ...feet(PICKUP)], parts: [['hood', 1], ['trunk', 1], ['door', 1], ['wheel', 2]] }),
  carDef({ id: 'jeep', name: 'Government Property', value: 800, hp: 350, mass: 1100, build: jeep, spots: wheelSpots({ ...JEEP }), glassY: 1.1, glass: { at: [0, 1.35, 0.4], size: [1.3, 0.5, 0.1] }, siren: false, blast: 6,
    colliders: [{ k: 'box', half: [0.8, 0.3, 1.75], p: [0, 0.74, 0] }, { k: 'box', half: [0.7, 0.3, 0.12], p: [0, 1.35, 0.4] }, { k: 'box', half: [0.6, 0.35, 0.3], p: [0, 1.25, -0.6] }, ...feet(JEEP)], parts: [['hood', 1], ['trunk', 1], ['roof', 1], ['wheel', 2]] }),
];
/** Axle-wide contact cylinders under the body. */
function feet(S: { W: number; r: number; zf: number; zr: number }): ColliderSpec[] { return [S.zf, S.zr].map((z) => ({ k: 'cyl', r: S.r, h: S.W * 0.96, p: [0, S.r, z], axis: 'x' }) as ColliderSpec); }
