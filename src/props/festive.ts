/**
 * Holiday stuff. Only here while the switch in SETTINGS is on, put in after everything else in a place (levels/festive.ts), and worth money and nothing else:
 * none of it counts towards anything. Trees and lights are drawn by festive/grove.ts, the rest are ordinary props.
 */
import type { PropDef } from '../core/types';
import { DECOR_DEFS } from './festive/decor';
import { GIFT_DEFS } from './festive/gifts';
import { SNOWMAN } from './festive/snowman';
import { TREE_DEFS } from './festive/trees';

export const FESTIVE: PropDef[] = [...TREE_DEFS, ...GIFT_DEFS, SNOWMAN, ...DECOR_DEFS];
