import type { PropDef } from '../../core/types';
import { AQUARIUM } from './aquarium';
import { BALLOON } from './balloon';
import { MUSEUM } from './museum';
import { REFINERY } from './refinery';

export const VENUES: PropDef[] = [...MUSEUM, ...AQUARIUM, ...BALLOON, ...REFINERY];
