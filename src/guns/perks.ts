import type { PartId } from '../core/catalog';
import type { GunNode } from '../core/types';

/** Is this part anywhere on the gun, however deep? One is enough: a second pie is only for looks. */
export const carries = (n: GunNode, id: PartId): boolean => n.part === id || Object.values(n.kids ?? {}).some((k) => carries(k, id));
/** Old Glory: every shot is the next colour, flash and tracer. */
export const GLORY: readonly number[] = [0xff1830, 0xffffff, 0x1f55ff];
/** What tracers burn in. American ones red, and a gun whose muzzle has always had a green streak shoots Russian. */
export const glowOf = (tracer: number) => (((tracer >> 8) & 255) > tracer >> 16 ? 0x22ff3c : 0xff2a08);
/** Apple pie: this much of what hits you gets through. */
export const PIE = 0.95;
