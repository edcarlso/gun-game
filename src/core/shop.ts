/** Who owns what. Pure functions on the save, shared by the game, the menus and the gunsmith. */
import { ACT_ONE, ACT_THREE, ACT_TWO, ADDED, LEVEL_GOAL, PRICES, WEAPON_IDS, type Act, type LevelId, type PartId, type WeaponId } from './catalog';
import type { GunNode, LevelRecord, SaveData, StanceId } from './types';

/** Stances with a gun in each hand need two of everything. */
export const AKIMBO: ReadonlySet<StanceId | 'auto'> = new Set<StanceId | 'auto'>(['akimbo', 'akimbo_x', 'gangsta_x2']);
/** Guns that make no sense alone ship bolted to a host. */
export const FACTORY: Partial<Record<WeaponId, GunNode>> = { launcher_underbarrel: { part: 'rifle_ar', kids: { under: { part: 'launcher_underbarrel' } } },
  sniper_bolt: { part: 'sniper_bolt', kids: { top: { part: 'scope_sniper' } } }, sniper_50: { part: 'sniper_50', kids: { top: { part: 'scope_huge' } } } };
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
/** Mars is only ever act two and downtown never is, whatever the caller thinks. */
export const actOf = (id: LevelId, act: Act = 1): Act => (id === 'mars' ? 2 : id === 'downtown' && act !== 3 ? 1 : act);
export const CAMPAIGN: readonly Step[] = [...ACT_ONE.map((id) => ({ id, act: 1 as Act })), ...ACT_TWO.map((id) => ({ id, act: 2 as Act })), ...ACT_THREE.map((id) => ({ id, act: 3 as Act }))];
/** The part of the save an act keeps its places and stars in. */
export const sectionOf = (s: SaveData, act: Act): Pick<SaveData, 'opened' | 'levels'> => (act === 3 ? s.outbreak : act === 2 ? s.invasion : s);
const at = (id: LevelId, act: Act) => { act = actOf(id, act); return CAMPAIGN.findIndex((x) => x.id === id && x.act === act); };
export const stepBefore = (id: LevelId, act: Act = 1): Step | null => CAMPAIGN[at(id, act) - 1] ?? null;
export const stepAfter = (id: LevelId, act: Act = 1): Step | null => CAMPAIGN[at(id, act) + 1] ?? null;
export const isOpen = (s: SaveData, id: LevelId, act: Act = 1) => s.settings.unlockAll || sectionOf(s, actOf(id, act)).opened.includes(id);
export const recordOf = (s: SaveData, id: LevelId, act: Act = 1): LevelRecord | undefined => sectionOf(s, actOf(id, act)).levels[id];
/** "Unlock everything" includes act two, but not the surprise: that has to be seen first. */
export const actTwoOpen = (s: SaveData) => s.invasion.opened.length > 0 || (s.settings.unlockAll && !!s.invasion.seen);
/** Same for act three: nothing mentions it before mars is won, or before act two has been seen by someone who unlocks everything. */
export const actThreeOpen = (s: SaveData) => s.outbreak.opened.length > 0 || (s.settings.unlockAll && !!s.invasion.seen);
export const actIsOpen = (s: SaveData, act: Act) => (act === 3 ? actThreeOpen(s) : act === 2 ? actTwoOpen(s) : true);
/** The last act there is something to say about. */
export const lastActOpen = (s: SaveData): Act => (actThreeOpen(s) ? 3 : actTwoOpen(s) ? 2 : 1);
/** Stars it takes to call a place done. The aliens let you leave downtown at two; whatever grows there afterwards does not. */
export const starsToBeat = (id: LevelId, act: Act = 1) => (id === 'downtown' && actOf(id, act) === 1 ? 2 : 3);
/** Done well enough to go on: three stars, or every wave seen off. Mars has to be won: at nine tenths its last boss is still standing there, and nobody goes home yet. */
export const beaten = (s: SaveData, id: LevelId, act: Act = 1) => { const r = recordOf(s, id, act); return !!r && ((id !== 'mars' && r.stars >= starsToBeat(id, act)) || !!r.cleared); };
/** Open every act one place that has been earned and return the new ones. `cleared`: just three-starred, not in the records yet. */
export function openLevels(s: SaveData, cleared?: LevelId): LevelId[] {
  const got = ACT_ONE.filter((id) => { if (s.opened.includes(id)) return false; const b = stepBefore(id)?.id; return s.career >= LEVEL_GOAL[id] || (!!b && (b === cleared || (s.levels[b]?.stars ?? 0) >= 3)); });
  s.opened.push(...got); return got;
}
/** Same for act two, which money cannot open. `beat`: the step just beaten, not in the records yet. */
export function openInvasion(s: SaveData, beat?: Step): LevelId[] {
  return earned(s, ACT_TWO, 2, beat);
}
/** And act three, from the moment mars is won. */
export function openOutbreak(s: SaveData, beat?: Step): LevelId[] {
  return earned(s, ACT_THREE, 3, beat);
}
function earned(s: SaveData, all: readonly LevelId[], act: Act, beat?: Step) {
  const { opened } = sectionOf(s, act), got = all.filter((id) => { if (opened.includes(id)) return false; const b = stepBefore(id, act)!; return (beat?.id === b.id && beat.act === b.act) || beaten(s, b.id, b.act); });
  opened.push(...got); return got;
}
const LISTS: Record<Act, readonly LevelId[]> = { 1: ACT_ONE, 2: ACT_TWO, 3: ACT_THREE };
/** A place that was put in between is open to whoever has been further on, tried or not. Only for `ADDED`: a hole anywhere else in a save is somebody's own. */
export function openAdded(s: SaveData) {
  for (const act of [1, 2, 3] as const) {
    const { opened, levels } = sectionOf(s, act), all = LISTS[act];
    for (const id of ADDED) if (!opened.includes(id) && all.slice(all.indexOf(id) + 1).some((x) => opened.includes(x) || !!levels[x])) opened.push(id);
  }
}
/** Turned up behind him: this act is over, or as good as, and he has never been here. An invitation, not the way on. */
export const isLate = (s: SaveData, x: Step) => ADDED.includes(x.id) && !recordOf(s, x.id, x.act) && (x.act === 1 ? !!s.levels.downtown || s.invasion.opened.length > 0 : sectionOf(s, x.act).opened.includes(LISTS[x.act].at(-1)!));
/** Where PLAY goes: the first open place never tried, else the furthest one not beaten yet in the act he has got to, else whatever turned up behind him. Null when there is nothing left to prove. */
export function nextUp(s: SaveData): Step | null {
  const open = CAMPAIGN.filter((x) => isOpen(s, x.id, x.act) && actIsOpen(s, x.act)), fresh = open.filter((x) => !recordOf(s, x.id, x.act));
  const top = open.reduce<number>((a, x) => (recordOf(s, x.id, x.act) ? Math.max(a, x.act) : a), 1), undone = open.filter((x) => !beaten(s, x.id, x.act) && !isLate(s, x));
  return fresh.find((x) => !isLate(s, x)) ?? undone.filter((x) => x.act === top).pop() ?? fresh[0] ?? undone.pop() ?? null;
}

const LADDER_OF_GUNS: readonly WeaponId[] = [...WEAPON_IDS].sort((a, b) => PRICES[a] - PRICES[b]);
/** Guns you have none of, cheapest first. */
export const forSale = (s: SaveData) => LADDER_OF_GUNS.filter((id) => !ownedOf(s, id));
