import type { AltKind, PartDef, Quality, WeaponStats } from './types';

/** The flamethrower's numbers that more than one module needs: rules (game/fuel.ts), picture (fx) and shop (gunsmith). What only the rules care about stays in game/fuel.ts. */
export const JET = {
  /** Globs a second from one gun; all guns together never more than `most`: they share it, and each glob carries the difference. */ rate: 20, most: 40,
  /** m/s, m/s², share lost per second, seconds, metres. */ speed: 34, gravity: 9.8, drag: 0.25, life: 1.05, reach: 30,
  /** Two globs further apart than this are not one rope any more. */ gap: 2,
} as const;
/** In the air at once, on the floor at once, and how many burning robots get flames drawn on them. */
export const GLOBS: Record<Quality, number> = { high: 48, medium: 48, low: 32 }, PUDDLES: Record<Quality, number> = { high: 14, medium: 12, low: 8 }, TORCHES: Record<Quality, number> = { high: 10, medium: 8, low: 5 };

/** What ALT does on a build, root gun first. A launcher under the barrel keeps the button; the flamethrower gets it otherwise. The only copy of that rule. */
export const altOf = (parts: readonly PartDef[]): AltKind | undefined => (parts.some((d, i) => i > 0 && d.underslung) ? 'boom' : parts.some((d) => d.weapon?.projectile === 'flame') ? 'wet' : undefined);

/** Damage of one pull of the trigger, for shop windows. A hose has no pulls: what a second of it does. */
export const bite = (w: Pick<WeaponStats, 'damage' | 'pellets' | 'rpm' | 'projectile' | 'splash'>) => (w.projectile === 'flame' ? (w.damage * w.rpm) / 60 : w.damage * w.pellets + (w.splash?.damage ?? 0));
