import { clamp } from './math';

/** What a build weighs and what that costs him. The only copy of either sum. */
export interface Heft { /** Times walking and running speed. */ pace: number; /** Times the time it takes to aim. */ aim: number; /** Times the time it takes to come up. */ draw: number; /** Times the upward kick. */ kick: number }
/** Kilograms, given the `weight` of every part on it. One giant gun is dearer to carry than four small ones. */
export const kilos = (weights: readonly number[]) => weights.reduce((a, w) => a + 0.9 * w ** 1.5, 0);
/** Up to LIGHT nobody notices, at HEAVY times that it is as bad as it gets: the first big gun is felt, the eighth is mostly funny. SLOWEST still walks out of everything that can be walked out of. */
const LIGHT = 8, HEAVY = 25, SLOWEST = 0.83;
/** 0 for anything he could carry all day, 1 for the whole shop. */
export const loadOf = (kg: number) => clamp(Math.log(Math.max(kg, 0.01) / LIGHT) / Math.log(HEAVY));
/** `kg` of everything in his hands, both of them. Damage, spread, turning and how much of the view it covers are nobody's business here. */
export const heft = (kg: number): Heft => { const L = loadOf(kg); return { pace: Math.max(SLOWEST, 1 - 0.25 * L), aim: 1 + L, draw: 1 + L, kick: 1 + 0.5 * L }; };
