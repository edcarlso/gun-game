import type * as THREE from 'three';
import type { PropDef } from '../core/types';
import { BOOM_PROP_IDS, CITY_PROP_IDS, FESTIVE_PROP_IDS, FUNGUS_PROP_IDS, LANDMARK_PROP_IDS, MARS_PROP_IDS, PARK_PROP_IDS, ROBOT_PROP_IDS, RUINS_PROP_IDS, SMASH_PROP_IDS, VENUE_PROP_IDS, WALL_PROP_IDS, type PropId } from '../core/catalog';
import { Sculpt } from '../core/sculpt';
import { BOOM } from './boom';
import { SMASH } from './smash';
import { VENUES } from './venues';
import { PARK } from './venues/park';
import { RUINS } from './venues/ruins';
import { WALL } from './venues/wall';
import { LANDMARKS } from './landmarks';
import { CITY } from './city';
import { CORNERS } from './city-fall';
import { FESTIVE } from './festive';
import { FUNGUS } from './fungus';
import { MARS } from './mars';
import { ROBOTS } from './robots';
import { musical } from './steel';
import { fuseModel } from './smash/fuse';

/** Models are built once per variant and collapsed to one opaque draw call per moving part. */
const map = new Map<PropId, PropDef>(); for (const p of [...BOOM, ...SMASH, ...VENUES, ...LANDMARKS, ...CITY, ...CORNERS, ...MARS, ...ROBOTS, ...FUNGUS, ...RUINS, ...WALL, ...PARK, ...FESTIVE]) { const made = new Map<number, THREE.Object3D>(), model = p.model; map.set(p.id, musical({ ...p, model: (v) => { let m = made.get(v); if (!m) made.set(v, (m = fuseModel(model(v)))); return m; } })); }
for (const id of [...BOOM_PROP_IDS, ...SMASH_PROP_IDS, ...VENUE_PROP_IDS, ...LANDMARK_PROP_IDS, ...CITY_PROP_IDS, ...MARS_PROP_IDS, ...ROBOT_PROP_IDS, ...FUNGUS_PROP_IDS, ...RUINS_PROP_IDS, ...WALL_PROP_IDS, ...PARK_PROP_IDS, ...FESTIVE_PROP_IDS]) if (!map.has(id)) map.set(id, { id, name: id, value: 10, hp: 20, material: 'wood', mass: 5, model: () => new Sculpt().box(['matte', '#c96'], 0.4, 0.4, 0.4, { p: [0, 0.2, 0] }).build() });
export function getProp(id: PropId): PropDef { const p = map.get(id); if (!p) throw new Error(`unknown prop ${id}`); return p; }
export const allProps = () => [...map.values()];
