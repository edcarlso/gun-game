/** Who owns what. Pure functions on the save, shared by the game, the menus and the gunsmith. */
import { LEVEL_GOAL, LEVEL_IDS, PRICES, WEAPON_IDS, type LevelId, type PartId, type WeaponId } from './catalog';
import type { GunNode, SaveData, StanceId } from './types';

/** Stances with a gun in each hand need two of everything. */
export const AKIMBO: ReadonlySet<StanceId | 'auto'> = new Set<StanceId | 'auto'>(['akimbo', 'akimbo_x', 'gangsta_x2']);
/** Parts still to be bought, with how many. */
export type Need = ReadonlyMap<PartId, number>;

/** Copies owned. "Unlock everything" is a bottomless crate. */
export const ownedOf = (s: SaveData, id: PartId): number => (s.settings.unlockAll ? Infinity : s.owned[id] ?? 0);
export function countParts(t: GunNode, m = new Map<PartId, number>()) { m.set(t.part, (m.get(t.part) ?? 0) + 1); for (const k of Object.values(t.kids ?? {})) countParts(k, m); return m; }
/**
 * What is missing before `copies` of this build can exist. Builds are loadouts: only one is in your hands at a time, so the same Uzi may
 * appear in several of them, but four Uzis on one gun take four Uzis.
 */
export function shortfall(s: SaveData, t: GunNode, copies = 1): Need {
  const need = new Map<PartId, number>(); for (const [id, n] of countParts(t)) { const short = n * copies - ownedOf(s, id); if (short > 0) need.set(id, short); } return need;
}
export const costOf = (n: Need) => { let c = 0; for (const [id, k] of n) c += PRICES[id] * k; return c; };
export const sizeOf = (n: Need) => { let c = 0; for (const k of n.values()) c += k; return c; };

export const isOpen = (s: SaveData, id: LevelId) => s.settings.unlockAll || s.opened.includes(id);
export const levelBefore = (id: LevelId): LevelId | null => LEVEL_IDS[LEVEL_IDS.indexOf(id) - 1] ?? null;
export const levelAfter = (id: LevelId): LevelId | null => LEVEL_IDS[LEVEL_IDS.indexOf(id) + 1] ?? null;
/** Open every place that has been earned and return the new ones. `cleared`: just three-starred, not in the records yet. */
export function openLevels(s: SaveData, cleared?: LevelId): LevelId[] {
  const got = LEVEL_IDS.filter((id) => { if (s.opened.includes(id)) return false; const b = levelBefore(id); return s.career >= LEVEL_GOAL[id] || (!!b && (b === cleared || (s.levels[b]?.stars ?? 0) >= 3)); });
  s.opened.push(...got); return got;
}

const LADDER_OF_GUNS: readonly WeaponId[] = [...WEAPON_IDS].sort((a, b) => PRICES[a] - PRICES[b]);
/** Guns you have none of, cheapest first. */
export const forSale = (s: SaveData) => LADDER_OF_GUNS.filter((id) => !ownedOf(s, id));
