import type { BuiltGun, GunBuild, PartDef } from '../core/types';
import { ATTACHMENT_IDS, WEAPON_IDS, type PartId } from '../core/catalog';
import { ATTACHMENTS } from './attachments';
import { WEAPONS } from './weapons';
import { buildGun as build } from './builder';

const stub = (id: PartId): PartDef => {
  const weapon = (WEAPON_IDS as readonly string[]).includes(id);
  return { id, name: id.replace(/_/g, ' ').toUpperCase(), tagline: '', kind: weapon ? 'weapon' : 'bling', fits: ['rail'], weight: 1, size: weapon ? 'handgun' : undefined,
    sockets: weapon ? [{ id: 'top', type: 'rail', face: 'up', p: [0, 0.07, -0.1], label: 'Top' }] : [],
    weapon: weapon ? { damage: 20, rpm: 400, auto: false, pellets: 1, spread: 0.8, range: 100, recoil: 1, magSize: 15, reloadTime: 1.2, reloadType: 'pistol_mag', projectile: 'bullet', impulse: 1.5, sound: 'pistol', flash: 1, casing: 'pistol', tracer: 0xffd27a } : undefined,
    build: (c) => { const g = c.sculpt(id).box(c.body, 0.03, 0.04, weapon ? 0.2 : 0.05, { p: [0, weapon ? 0.04 : 0.02, weapon ? -0.08 : 0] }).build(); return { group: g }; } };
};
const map = new Map<PartId, PartDef>(); for (const p of [...WEAPONS, ...ATTACHMENTS]) map.set(p.id, p);
for (const id of [...WEAPON_IDS, ...ATTACHMENT_IDS]) if (!map.has(id)) map.set(id, stub(id));
export function getPart(id: PartId): PartDef { const p = map.get(id); if (!p) throw new Error(`unknown part ${id}`); return p; }
export const allParts = () => [...map.values()];
export const buildGun: (b: GunBuild) => BuiltGun = build;
