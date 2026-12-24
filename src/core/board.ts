/** What the list of players says about somebody. Pure functions on the save. */
import { LEVEL_IDS, PRICES, WEAPON_IDS, type LevelId, type WeaponId } from './catalog';
import { actIsOpen, nextUp } from './shop';
import type { GunBuild, SaveData } from './types';

/** Builds the tally keeps apart. Every gun in the shop, and more monsters than anybody names. */ export const KEPT = 64;
/** One more thing ruined, all in all and by the build in his hands. With no room left, whoever has done least makes some, scrapped builds first. */
export function credit(s: SaveData, id: string) {
  s.destroyed++; const t = (s.ruined ??= {}); if (!Object.hasOwn(t, id)) {
    const k = Object.keys(t); if (k.length >= KEPT) { const have = new Set([...s.builds, ...(s.shelved ?? [])].map((b) => b.id)), gone = k.filter((x) => !have.has(x)); delete t[(gone.length ? gone : k).reduce((a, x) => (t[x]! < t[a]! ? x : a))]; }
  }
  t[id] = (t[id] ?? 0) + 1;
}
/** Whatever of it makes sense. Undefined if that is nothing. */
export function soundRuined(v: unknown): SaveData['ruined'] {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined; const l = Object.entries(v).filter(([id, n]) => id.length > 0 && id.length <= 60 && id !== '__proto__' && Number.isFinite(n) && n >= 1).map(([id, n]) => [id, Math.floor(n as number)] as const);
  return l.length ? Object.fromEntries(l.length > KEPT ? l.sort((a, b) => b[1] - a[1]).slice(0, KEPT) : l) : undefined;
}
const real = (b: GunBuild | null | undefined): b is GunBuild => !!b && typeof b.id === 'string' && typeof b.name === 'string' && !!b.name.trim() && WEAPON_IDS.includes(b.tree?.part as WeaponId) && b.tree.part in PRICES;
/** What he has ruined most with, of the guns he still has, or has put on the shelf. Nothing counted yet: what he is holding. */
export function favourite(s: SaveData): GunBuild {
  const all = [...s.builds, ...(Array.isArray(s.shelved) ? s.shelved : [])].filter(real), t = s.ruined ?? {}; let best: GunBuild | null = null, n = 0;
  for (const b of all) if (Object.hasOwn(t, b.id) && t[b.id]! > n) { n = t[b.id]!; best = b; } return best ?? all.find((b) => b.id === s.equipped) ?? all[0] ?? { id: 'stock:pistol_9mm', name: '9mm Pistol', tree: { part: 'pistol_9mm' }, finish: 'stock', stance: 'auto' };
}
/** Where PLAY sends `s`, as `eyes` may know it: an act that is ??? on his own list of places is ??? here. */
export function whereabouts(s: SaveData, eyes: SaveData, nameOf: (id: LevelId) => string): string {
  const n = nextUp(s); return n ? `Act ${n.act}, ${actIsOpen(eyes, n.act) && LEVEL_IDS.includes(n.id) ? nameOf(n.id) : '???'}` : 'Nothing left standing';
}
