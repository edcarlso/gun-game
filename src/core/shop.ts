/** Who owns what. Pure functions on the save, shared by the game, the menus and the gunsmith. */
import { ACT_ONE, ACT_TWO, LEVEL_GOAL, PRICES, WEAPON_IDS, type Act, type LevelId, type PartId, type WeaponId } from './catalog';
import type { GunNode, LevelRecord, SaveData, StanceId } from './types';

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

// ── The campaign ──
/** One stop on it. */
export interface Step { id: LevelId; act: Act }
/** Downtown is only ever act one and mars only act two, whatever the caller thinks. */
export const actOf = (id: LevelId, act: Act = 1): Act => (id === 'mars' ? 2 : id === 'downtown' ? 1 : act);
export const CAMPAIGN: readonly Step[] = [...ACT_ONE.map((id) => ({ id, act: 1 as Act })), ...ACT_TWO.map((id) => ({ id, act: 2 as Act }))];
const at = (id: LevelId, act: Act) => { act = actOf(id, act); return CAMPAIGN.findIndex((x) => x.id === id && x.act === act); };
export const stepBefore = (id: LevelId, act: Act = 1): Step | null => CAMPAIGN[at(id, act) - 1] ?? null;
export const stepAfter = (id: LevelId, act: Act = 1): Step | null => CAMPAIGN[at(id, act) + 1] ?? null;
export const isOpen = (s: SaveData, id: LevelId, act: Act = 1) => s.settings.unlockAll || (actOf(id, act) === 2 ? s.invasion.opened : s.opened).includes(id);
export const recordOf = (s: SaveData, id: LevelId, act: Act = 1): LevelRecord | undefined => (actOf(id, act) === 2 ? s.invasion.levels : s.levels)[id];
/** "Unlock everything" includes act two, but not the surprise: that has to be seen first. */
export const actTwoOpen = (s: SaveData) => s.invasion.opened.length > 0 || (s.settings.unlockAll && !!s.invasion.seen);
/** Done well enough to go on: three stars, or every wave seen off. The aliens let you leave downtown at two. */
export const beaten = (s: SaveData, id: LevelId, act: Act = 1) => { const r = recordOf(s, id, act); return !!r && (r.stars >= (id === 'downtown' ? 2 : 3) || !!r.cleared); };
/** Open every act one place that has been earned and return the new ones. `cleared`: just three-starred, not in the records yet. */
export function openLevels(s: SaveData, cleared?: LevelId): LevelId[] {
  const got = ACT_ONE.filter((id) => { if (s.opened.includes(id)) return false; const b = stepBefore(id)?.id; return s.career >= LEVEL_GOAL[id] || (!!b && (b === cleared || (s.levels[b]?.stars ?? 0) >= 3)); });
  s.opened.push(...got); return got;
}
/** Same for act two, which money cannot open. `beat`: the step just beaten, not in the records yet. */
export function openInvasion(s: SaveData, beat?: Step): LevelId[] {
  const got = ACT_TWO.filter((id) => { if (s.invasion.opened.includes(id)) return false; const b = stepBefore(id, 2)!; return (beat?.id === b.id && beat.act === b.act) || beaten(s, b.id, b.act); });
  s.invasion.opened.push(...got); return got;
}
/** Where PLAY goes: the first open place never tried, else the furthest one not beaten yet. Null when there is nothing left to prove. */
export function nextUp(s: SaveData): Step | null {
  const open = CAMPAIGN.filter((x) => isOpen(s, x.id, x.act) && (x.act === 1 || actTwoOpen(s))); return open.find((x) => !recordOf(s, x.id, x.act)) ?? open.filter((x) => !beaten(s, x.id, x.act)).pop() ?? null;
}

const LADDER_OF_GUNS: readonly WeaponId[] = [...WEAPON_IDS].sort((a, b) => PRICES[a] - PRICES[b]);
/** Guns you have none of, cheapest first. */
export const forSale = (s: SaveData) => LADDER_OF_GUNS.filter((id) => !ownedOf(s, id));
