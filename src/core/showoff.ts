import { PRICES, type WeaponId } from './catalog';
import { kilos } from './heft';
import { AKIMBO, FACTORY } from './shop';
import type { FinishId, GunNode, PartDef, SaveData, StanceId } from './types';

/** Showing off pays: cash on top of what a gun earns, for what nobody sensible would have done to it. Never score, never career. Everybody who shows or pays it asks here. */
/** The most each of the five can bring. Together they double it. Too much money about? These, not LEVEL_PAY. */
export const MOST = { paint: 0.05, adds: 0.3, guns: 0.5, grip: 0.05, odd: 0.1 } as const;
/** How soon it stops being news: this many of them bring almost two thirds of that. */ const ADDS = 5, GUNS = 5; /** A passenger from this weight up counts three times what a feather would: four cheap rifles in a pile are not a gatling. */ const BIG = 10;
/** One surprise, and how many of them count at once. */ export const ODD = 0.05; export const ODDS = 2;
export interface ShowOff { paint: number; adds: number; guns: number; grip: number; /** Ids of the surprises on it, paid or not. */ odd: string[]; /** Share on top, 0 to 1. */ extra: number; /** What there is of it, factory parts left out. */ n: { adds: number; guns: number } }
export type Size = NonNullable<PartDef['size']>;
/** How a gun of that size is held by somebody who has read the manual. */
export const byTheBook = (size: Size): StanceId => (size === 'heavy' ? 'commando' : size === 'shoulder' ? 'shoulder' : 'classic');
/** Core does not know the parts: hand in `getPart`. */ type Look = (id: GunNode['part']) => PartDef;

/** One part, where it sits and what carries it. */
interface Bit { d: PartDef; on: PartDef | null; /** Nearest gun below it. */ host: PartDef | null; /** Guns under it, itself included. */ deep: number }
interface Rig { bits: Bit[]; guns: Bit[]; root: PartDef; kg: number; finish: FinishId; held: StanceId }
const has = (r: Rig, ...ids: string[]) => ids.some((id) => r.bits.some((b) => b.d.id === id)), kinds = (r: Rig, kind: PartDef['kind']) => new Set(r.bits.filter((b) => b.d.kind === kind).map((b) => b.d.id)).size;
/** Found by doing it. Until then the workshop only says how many there are. An id stays for good. */
export const SURPRISES: readonly { id: string; name: string; test: (r: Rig) => boolean }[] = [
  { id: 'closer', name: 'For Closer Inspection', test: (r) => r.bits.some((b) => b.d.kind === 'optic' && b.on?.kind === 'optic') },
  { id: 'kin', name: 'Next Of Kin', test: (r) => r.guns.some((b) => b.host?.id === b.d.id) },
  { id: 'july', name: 'Any Day In July', test: (r) => has(r, 'apple_pie') && has(r, 'eagle') && has(r, 'flag', 'flag_usa') },
  { id: 'manners', name: 'Good Manners', test: (r) => r.held === 'teacup' && r.kg >= 20 },
  { id: 'dog', name: 'Tail Wags Dog', test: (r) => r.guns.some((b) => b.d.weight >= 5 * r.root.weight) },
  { id: 'bulk', name: 'Volume Discount', test: (r) => r.guns.length >= 4 && r.guns.every((b) => b.d.id === r.root.id) },
  { id: 'quiet', name: 'Keeping It Down', test: (r) => r.bits.some((b) => b.d.mods?.suppressed) && r.guns.some((b) => b.d.weapon!.splash) },
  { id: 'flea', name: 'Flea Market', test: (r) => kinds(r, 'bling') >= 5 },
  { id: 'cats', name: 'Cat Owner', test: (r) => r.bits.filter((b) => b.d.kind === 'laser').length >= 3 },
  { id: 'tower', name: 'All The Way Up', test: (r) => r.guns.some((b) => b.deep >= 4) },
  { id: 'luggage', name: 'Matching Luggage', test: (r) => AKIMBO.has(r.held) && r.kg >= 20 },
  { id: 'money', name: 'New Money', test: (r) => r.finish === 'gold' && r.bits.length === 1 && PRICES[r.root.id as WeaponId] <= 600 },
];
/** In whole percent, so that what the rows say adds up to what the strip says and what the wallet gets. */
const curve = (most: number, n: number, k: number) => Math.round(most * 100 * (1 - Math.exp(-n / k))) / 100;

/** `held`: how it really is in his hands, 'auto' for however the manual says. */
export function showOff(tree: GunNode, finish: FinishId, held: StanceId | 'auto', part: Look): ShowOff {
  const root = part(tree.part), size = root.size ?? 'longarm', book = byTheBook(size), bits: Bit[] = [], adds = new Map<string, number>(), guns = new Map<string, number[]>(); let nAdds = 0, nGuns = 0;
  const visit = (n: GunNode, on: PartDef | null, host: PartDef | null, deep: number, stock: GunNode | undefined) => {
    const d = part(n.part), gun = !!d.weapon, plain = stock?.part === n.part; if (gun) deep++; bits.push({ d, on, host, deep });
    // What the factory put there itself is nobody's idea. On top of another gun it is.
    if (on && !plain) { if (gun) { nGuns++; const l = guns.get(d.id) ?? []; l.push((d.underslung ? 0.5 : 1) * (0.5 + Math.min(1, d.weight / BIG))); guns.set(d.id, l); } else { nAdds++; adds.set(d.id, (adds.get(d.id) ?? 0) + 1); } }
    for (const [k, c] of Object.entries(n.kids ?? {})) visit(c, d, gun ? d : host, deep, plain ? stock.kids?.[k] : undefined);
  };
  visit(tree, null, null, 0, Object.values(FACTORY).find((t) => t.part === tree.part) ?? { part: tree.part });
  // Every further copy of the same thing is half as funny as the last, and the gun at the bottom was the first of its kind. Best first, or undo and mirror would change the pay.
  let a = 0, g = 0; for (const k of adds.values()) a += 2 - 2 * 0.5 ** k; for (const [id, l] of guns) l.sort((x, y) => y - x).forEach((v, i) => { g += v * 0.5 ** (i + (id === root.id ? 1 : 0)); });
  const rig: Rig = { bits, guns: bits.filter((b) => b.d.weapon), root, kg: kilos(bits.map((b) => b.d.weight)), finish, held: held === 'auto' ? book : held }, odd = SURPRISES.filter((s) => s.test(rig)).map((s) => s.id);
  const s = { paint: finish === 'stock' ? 0 : MOST.paint, adds: curve(MOST.adds, a, ADDS), guns: curve(MOST.guns, g, GUNS), grip: rig.held === book ? 0 : MOST.grip };
  return { ...s, odd, extra: Math.min(100, Math.round(100 * (s.paint + s.adds + s.guns + s.grip + ODD * Math.min(ODDS, odd.length)))) / 100, n: { adds: nAdds, guns: nGuns } };
}
/** Always "+34%", never "x1.34": the x belongs to the combo. */
export const percent = (v: number) => `${v < 0 ? '−' : '+'}${Math.round(Math.abs(v) * 100)}%`;
/** What to call out when one turns up: its name, and the pay unless there are too many on it to be paid. */
export const shout = (name: string, s: ShowOff) => (s.odd.length > ODDS ? name : `${name}, ${percent(ODD)}`);

// ── what he has found ──  Kept in `save.seen`, next to the hints he has read.
const key = (id: string) => `odd:${id}`;
export const found = (s: SaveData) => SURPRISES.filter((x) => s.seen.includes(key(x.id)));
/** Write down what is new on this one. */
export function discover(s: SaveData, odd: readonly string[]) { const l = SURPRISES.filter((x) => odd.includes(x.id) && !s.seen.includes(key(x.id))); s.seen.push(...l.map((x) => key(x.id))); return l; }
