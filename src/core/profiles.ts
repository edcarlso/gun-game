import { drop, get, keys, set, stuck, tab } from './store';

/**
 * Who plays in this browser. The registry only says who there is, everything they have done is in a save each, all under keys of their own.
 * The first one keeps the key the game has always used, so an update moves nothing and an old version still finds it.
 * The registry can be thrown away: whoever has a save is found again, under a new silly name.
 */
export const FACES = ['hotdog', 'eagle', 'pie', 'grill', 'finger', 'truck', 'chair', 'corn', 'hat', 'chicken', 'bowling', 'burger', 'soda', 'flamingo', 'potty', 'football'] as const;
export type FaceId = (typeof FACES)[number];
export interface Player { id: string; name: string; icon: FaceId }
interface Registry { v: 1; last: string; list: Player[]; /** Deleted: a tab that still has them open must not write them back. */ gone: string[] }

export const MOST = 8, FIRST = 'p1', /** Letters in a name, as a person counts them. */ LONGEST = 26;
export const REGISTRY = 'gun-game-players';
const TAB = 'gun-game-player', SAVE = 'gun-game-save-v1', BAD = 'gun-game-bad-save', NEWS = 'gun-game-version', ID = /^[a-z0-9]{1,16}$/;
const own = (k: string) => (id: string) => (id === FIRST ? k : `${k}:${id}`);
export const saveKey = own(SAVE), /** Where a save goes that nobody can read. */ badKey = own(BAD), newsKey = own(NEWS);

/** Invented, every one. Nobody real, nobody's country, nobody's party. At most LONGEST letters. */
export const NAMES = [
  'General Liberty McFreedom', 'Colonel Buck Thunderbald', 'Sgt. Patriot Q. Fireworks', 'Major Brisket Valor', 'Captain Tailgate', 'Admiral Above-Ground Pool', 'Betsy Bang-Spangled', 'Liberty Belle Kaboom', 'Eagle-Eye Earl Gravy', 'Chief Warrant Nacho',
  'Old Gloria Firecracker', 'Buzz Freedomburger', 'Star-Spangled Stan', 'Grandma Cannonball', 'Brigadier Bo Barbecue', 'Lady Liberty Lugnut', 'Private Property Pete', 'Corporal Corndog', 'Tammy Torque-Wrench', 'Hank Hotdog Hammer',
  'Commodore Cornbread', 'Sheriff Sparkler Sue', 'Peggy Sue Pyrotechnic', 'Red, White & Lou', 'Sir Loin of Freedom', 'Marshal Mayonnaise', 'Colonel Kernel Popcorn', 'Freedom Fry Frank', 'General Admission', 'General Merchandise',
  'Captain Lawnmower', 'Doc Thunderpickle', 'Roscoe P. Rocketpants', 'Wanda B. Independent', 'Justice Von Truck', 'Fourth of Julie', 'Stripes Magee', 'Valor Ann Victory', 'Two-Flag Tina', 'Coach Kaboomer',
  'Ima Patriot', 'Gunny Funnelcake', 'Monster Truck Monica', 'Betty Boomstick', "Amber Waves O'Grain", 'Purple Mountain Marge', 'Homer Landfree', 'Lieutenant Lunchmeat', 'Rusty Bumper-Eagle', 'Major League Larry', 'Bill O. Rights', 'Ricky Ricochet',
];
const any = <T>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)]!;
/** One nobody here has yet, and not the one just offered. */
export function sillyName(not: readonly string[] = [], at: readonly Player[] = players()): string { const free = NAMES.filter((n) => !not.includes(n) && !at.some((p) => p.name === n)); return any(free.length ? free : NAMES); }

/** As a person counts them: a family of five in one emoji is one. */ export const letters = (s: string): string[] => { const S = (Intl as unknown as { Segmenter?: typeof Intl.Segmenter }).Segmenter; return S ? Array.from(new S(undefined, { granularity: 'grapheme' }).segment(s), (x) => x.segment) : [...s]; };
/** What was typed, fit to be shown: one line, no control characters, nothing that turns the text around. Empty if there is nothing to see. */
export function tidy(s: unknown): string {
  if (typeof s !== 'string') return ''; const t = s.slice(0, 400).normalize('NFC').replace(/[\p{Cc}\p{Zl}\p{Zp}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/g, ' ').trim();
  let out = ''; for (const g of letters(t).slice(0, LONGEST)) if (out.length + g.length <= 120) out += g; return /[^\p{C}\p{Z}\p{M}\u115f\u1160\u2800\u3164\uffa0]/u.test(out) ? out.trim() : '';
}

const read = (): unknown => { try { return JSON.parse(get(REGISTRY) ?? ''); } catch { return null; } };
const ids = (l: unknown) => (Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string' && ID.test(x)) : []);
/** Whatever of it makes sense, and everybody who has a save and is not on it. Puts right what was wrong. */
function registry(): Registry {
  const was = read() as Partial<Registry> | null, list: Player[] = [], want: Partial<Player>[] = (Array.isArray(was?.list) ? was.list : []).filter((p) => p && typeof p === 'object' && ids([p.id]).length);
  const join = (p: Partial<Player>) => { if (list.some((x) => x.id === p.id)) return; const icon = FACES.includes(p.icon!) && !list.some((x) => x.icon === p.icon) ? p.icon! : freeFaces(list, want)[0] ?? any(FACES); list.push({ id: p.id!, name: tidy(p.name) || sillyName([], list), icon }); };
  want.forEach(join); const saved = new Set(keys().filter((k) => k === SAVE || k.startsWith(`${SAVE}:`)).map((k) => k.slice(SAVE.length + 1) || FIRST));
  const dead = ids(was?.gone); for (const id of ids([...saved].sort())) if (id !== FIRST && dead.includes(id)) drop(saveKey(id)); /* a tab was still writing when they were deleted. The first one's key an old version may have used since, so that counts */ else join({ id }); if (!list.length) join({ id: FIRST });
  const r: Registry = { v: 1, last: list.find((p) => p.id === was?.last)?.id ?? list[0]!.id, list, gone: dead.filter((id) => !list.some((p) => p.id === id)) }; if (JSON.stringify(r) !== get(REGISTRY) || stuck(REGISTRY)) write(r); return r;
}
const write = (r: Registry) => set(REGISTRY, JSON.stringify(r));
const freeFaces = (...l: readonly Partial<Player>[][]) => { const f = FACES.filter((x) => !l.some((k) => k.some((p) => p.icon === x))); return f.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]); };

export const players = (): Player[] => registry().list;
export const playerOf = (id: string): Player => { const l = players(); return l.find((p) => p.id === id) ?? l[0]!; };
/** An icon for somebody new. */
export const anyFace = (): FaceId => freeFaces(players())[0] ?? any(FACES);
/** Whose turn it is in this tab: who had it before a reload, otherwise whoever played last. */
export function seated(): string { const r = registry(), id = tab.get(TAB); return r.list.some((p) => p.id === id) ? id! : r.last; }
export const sit = (id: string) => tab.set(TAB, id);
export function playedLast(id: string) { const r = registry(); if (r.last !== id && r.list.some((p) => p.id === id)) { r.last = id; write(r); } }
export function addPlayer(name: string, icon: FaceId): string | null {
  const r = registry(); if (r.list.length >= MOST) return null; let id = ''; do id = `p${Math.random().toString(36).slice(2, 10)}`; while (r.list.some((p) => p.id === id) || r.gone.includes(id) || get(saveKey(id)) !== null);
  r.list.push({ id, name: tidy(name) || sillyName([], r.list), icon: r.list.some((p) => p.icon === icon) ? freeFaces(r.list)[0]! : icon }); write(r); return id;
}
/** An icon somebody took in the meantime stays theirs. */
export function editPlayer(id: string, name: string, icon: FaceId): boolean { const r = registry(), p = r.list.find((x) => x.id === id); if (!p) return false; p.name = tidy(name) || sillyName([], r.list); if (!r.list.some((x) => x !== p && x.icon === icon)) p.icon = icon; write(r); return true; }
/** For good, with everything they had. Never the last one. */
export function removePlayer(id: string): boolean {
  const r = registry(); if (r.list.length < 2 || !r.list.some((p) => p.id === id)) return false; r.list = r.list.filter((p) => p.id !== id); r.gone = [...r.gone.filter((x) => x !== id), id].slice(-40); if (r.last === id) r.last = r.list[0]!.id;
  drop(saveKey(id)); write(r); drop(badKey(id)); drop(newsKey(id)); return true;
}
/** Deleted, perhaps from another tab: nothing of theirs may be written any more. */
export const wasDeleted = (id: string): boolean => { const r = read() as Partial<Registry> | null; return ids(r?.gone).includes(id) && !(Array.isArray(r?.list) && r.list.some((p) => p?.id === id)); };
