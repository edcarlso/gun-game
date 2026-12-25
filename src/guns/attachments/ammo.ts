import type { Surf } from '../../core/sculpt';
import type { PartDef } from '../../core/types';
import { paint, round } from '../weapons/kit';
import { glowOf } from '../perks';
import { STEEL } from './kit';

const WEB: Surf = ['matte', '#4b4a34'], HEM: Surf = ['matte', '#2f2e22'], PI = Math.PI;
/** How many, how thick and how long: whatever the gun it is strapped to is fed. */
const load = (d?: PartDef): readonly [n: number, r: number, len: number] => { const w = d?.weapon; return !w ? [5, 0.0047, 0.046] : w.pellets > 1 ? [4, 0.0087, 0.053] : d.size === 'handgun' ? (w.damage > 30 ? [4, 0.0052, 0.032] : [4, 0.0043, 0.026]) : w.casing === 'pistol' ? [5, 0.0043, 0.028] : w.damage > 300 ? [4, 0.0098, 0.088] : w.damage > 150 ? [4, 0.0072, 0.064] : [5, 0.0047, 0.044]; };

export const AMMO: PartDef[] = [
  {
    id: 'tracers', name: 'Tracer Rounds', tagline: 'The army loads one in five. You are not the army.', kind: 'ammo', fits: ['ammo'], weight: 0.3, sockets: [], mods: { tracer: true },
    // A strip of webbing with loops, noses up. y is away from the gun, x is up.
    build(c) {
      const s = c.sculpt('tracers'), [n, r, len] = load(c.host?.def), room = c.host?.at.len ?? 0.052, step = room / n, shell = (c.host?.def.weapon?.pellets ?? 1) > 1, tip = paint(glowOf(c.host?.def.weapon?.tracer ?? 0) === 0xff2a08 ? '#ff4a12' : '#35e04a');
      s.rbox(WEB, len * 0.62, 0.0065, room + 0.004, 0.0012, { p: [-len * 0.08, -0.0003, 0] }); for (const k of [-1, 1]) s.cyl(STEEL, 0.002, 0.002, 0.002, { p: [-len * 0.08, 0.0032, k * (room / 2 - 0.0002)] }, 'y', 8);
      for (let i = 0; i < n; i++) {
        const z = (i - (n - 1) / 2) * step, y = 0.003 + r;
        if (shell) { s.cyl(['paint', '#d3122a'], r, r, len * 0.7, { p: [len * 0.02, y, z] }, 'x', 14); s.cyl(['gold', '#dca23a'], r * 1.06, r * 1.06, len * 0.2, { p: [-len * 0.41, y, z] }, 'x', 14); s.cyl(tip, r * 1.03, r * 1.03, len * 0.2, { p: [len * 0.41, y, z] }, 'x', 14); }
        else round(s, [-len / 2, y, z], r, len, tip, [0, -PI / 2, 0], 12);
        s.box(HEM, len * 0.24, r * 0.9, r * 2.5, { p: [-len * 0.12, y + r * 0.62, z] });
      }
      return { group: s.build() };
    },
  },
];
