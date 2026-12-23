/** Struck steel that is in tune, for the plates that play a melody. Its pitch is exact: no wobble between takes, none added on playing it. */
import { STEEL_ROOT } from '../core/tunes';
import type { SfxName } from '../core/types';
import { R, type Recipes } from './dsp';
import { snap } from './materials';
import { tick } from './mech';

export type SteelSfx = Extract<SfxName, 'steel_lo' | 'steel_hi'>;
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
/**
 * A free bar, like a glockenspiel: 1, 2.76, 5.4. The upper ones say "metal" and are gone before anybody tunes to them; what stays is the lowest and its octave.
 * Two of the lowest, two thousandths either side of the note, make it shimmer without moving it.
 */
export const STEEL: Recipes<SteelSfx> = {
  steel_lo: R(1, 32000, function* (k) { const f = hz(STEEL_ROOT.steel_lo), b = k.modes(1.7, [[f * 0.998, 0.4, 0.8], [f * 1.002, 0.36, 0.8], [f * 2, 0.2, 0.35], [f * 2.76, 0.075, 0.55], [f * 5.4, 0.045, 0.4], [f * 8.93, 0.022, 0.25]], 0.6); yield; k.mix(b, snap(k, 2600, 0.8, 0.002), 0, 0.5); k.mix(b, tick(k, 4300, 0.003), 0, 0.4); return k.finish(b, 0.62, 0.3); }),
  steel_hi: R(1, 32000, function* (k) { const f = hz(STEEL_ROOT.steel_hi), b = k.modes(1.6, [[f * 0.998, 0.36, 0.8], [f * 1.002, 0.32, 0.8], [f * 2, 0.14, 0.25], [f * 2.76, 0.07, 0.5], [f * 5.4, 0.035, 0.35]], 0.6); k.mix(b, tick(k, 5200, 0.003), 0, 0.5); return k.finish(b, 0.6, 0.3); }),
};
