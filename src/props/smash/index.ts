import type { PropDef } from '../../core/types';
import { GLASS } from './glass';
import { CHINAWARE } from './china';
import { PARTY } from './party';
import { TARGETS } from './targets';
import { GARDEN } from './garden';
import { MACHINES } from './machines';
import { HOME } from './home';

export { SURFACES } from './surfaces';
export const SMASH: PropDef[] = [...GLASS, ...CHINAWARE, ...PARTY, ...TARGETS, ...GARDEN, ...MACHINES, ...HOME];
