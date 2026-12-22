import type { PropDef } from '../../core/types';
import { AIRCRAFT } from './aircraft';
import { BARRELS } from './barrels';
import { compact } from './compact';
import { CARS } from './cars';
import { FIREWORKS } from './fireworks';
import { ORDNANCE } from './ordnance';
import { STATION } from './station';
import { TANK } from './tank';
import { UTILITY } from './utility';

/** Everything that goes bang, flies, leaks or falls over. */
export const BOOM: PropDef[] = [...BARRELS, ...STATION, ...CARS, TANK, ...ORDNANCE, ...AIRCRAFT, ...UTILITY, ...FIREWORKS].map((d) => ({ ...d, model: (v: number) => compact(d.model(v)) }));
