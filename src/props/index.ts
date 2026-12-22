import type { PropDef } from '../core/types';
import { BOOM_PROP_IDS, SMASH_PROP_IDS, type PropId } from '../core/catalog';
import { Sculpt } from '../core/sculpt';
import { BOOM } from './boom';
import { SMASH } from './smash';

const map = new Map<PropId, PropDef>(); for (const p of [...BOOM, ...SMASH]) map.set(p.id, p);
for (const id of [...BOOM_PROP_IDS, ...SMASH_PROP_IDS]) if (!map.has(id)) map.set(id, { id, name: id, value: 10, hp: 20, material: 'wood', mass: 5, model: () => new Sculpt().box(['matte', '#c96'], 0.4, 0.4, 0.4, { p: [0, 0.2, 0] }).build() });
export function getProp(id: PropId): PropDef { const p = map.get(id); if (!p) throw new Error(`unknown prop ${id}`); return p; }
export const allProps = () => [...map.values()];
