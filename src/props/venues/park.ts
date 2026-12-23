import type { PropDef } from '../../core/types';
import { compact } from '../boom/compact';
import { COASTER } from './park-coaster';
import { RIDES } from './park-rides';
import { STALLWARE } from './park-stalls';
import { WHEEL } from './park-wheel';

/** Things to wreck at the fair. Ids: PARK_PROP_IDS in core/catalog.ts. */
export const PARK: PropDef[] = [...COASTER, ...WHEEL, ...RIDES, ...STALLWARE].map((d) => ({ ...d, model: (v: number) => compact(d.model(v)) }));
