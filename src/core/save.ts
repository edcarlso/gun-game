import { ACT_ONE, ACT_THREE, ACT_TWO, LADDER_V1, LADDER_V2, LEVEL_IDS, PRICES, type LevelId, type PartId } from './catalog';
import { soundRuined } from './board';
import { soundMedals, soundTally } from './medals';
import { AKIMBO, countParts, openAdded, openInvasion, openLevels, openOutbreak } from './shop';
import { badKey, saveKey, FIRST } from './profiles';
import { get, set, stuck } from './store';
import type { GunNode, SaveData, Settings } from './types';

export const defaultSettings = (): Settings => ({
  master: 0.8, music: 0.45, sens: 1, invertY: false, quality: 'auto', aimAssist: true, autoFire: false, leftHanded: false, shake: 1, unlockAll: false, festive: true,
});
export const freshSave = (): SaveData => ({
  v: 1, ladder: 3, career: 0, cash: 0, owned: { pistol_9mm: 1 }, opened: ['backyard'], shots: 0, destroyed: 0,
  builds: [{ id: 'stock:pistol_9mm', name: '9mm', tree: { part: 'pistol_9mm' }, finish: 'stock', stance: 'auto' }],
  equipped: 'stock:pistol_9mm', settings: defaultSettings(), levels: {}, invasion: { opened: [], levels: {} }, outbreak: { opened: [], levels: {} }, seen: [], biggestCombo: 0,
});
/** Up to v1.4 guns unlocked for good at a career total. Everything earned that way is now owned, with enough copies for every gun already built. */
function toShop(s: SaveData, ladder: typeof LADDER_V1) {
  const had = new Map(ladder.filter(([, at]) => s.career >= at)), own: SaveData['owned'] = {}; for (const id of had.keys()) if (id in PRICES) own[id as PartId] = 1; own.pistol_9mm = 1;
  const sound = (n: GunNode | undefined): boolean => !!n && n.part in PRICES && Object.values(n.kids ?? {}).every(sound);
  for (const b of s.builds) if (b && sound(b.tree)) for (const [id, n] of countParts(b.tree)) if (own[id]) own[id] = Math.max(own[id], n * (AKIMBO.has(b.stance) ? 2 : 1));
  s.owned = own; s.opened = LEVEL_IDS.filter((id) => id === 'backyard' || had.has(id)); s.cash = s.career - Math.max(0, ...had.values()); s.ladder = 3;
}
/** What act two and act three keep: whatever of it makes sense. A save from before the act existed gets an empty one. */
function section(v: SaveData['invasion'] | undefined, places: readonly LevelId[]): SaveData['invasion'] {
  if (!v || typeof v !== 'object') return { opened: [], levels: {} }; const l = v.levels, c = v.check;
  return { opened: Array.isArray(v.opened) ? [...new Set(v.opened.filter((id) => places.includes(id)))] : [], levels: l && typeof l === 'object' && !Array.isArray(l) ? l : {}, ...(v.met ? { met: true } : {}), ...(v.seen ? { seen: true } : {}), ...(c && places.includes(c.level) && [c.wave, c.score, c.kills].every((n) => Number.isFinite(n) && n >= 0) ? { check: { ...c, tally: soundTally(c.tally) } } : {}) };
}
/** Same rule as above for the shop's own fields. */
function repair(s: SaveData) {
  const own: SaveData['owned'] = {}; if (s.owned && typeof s.owned === 'object') for (const [id, n] of Object.entries(s.owned)) if (id in PRICES && Number.isFinite(n) && n >= 1) own[id as PartId] = Math.floor(n); own.pistol_9mm ??= 1; s.owned = own;
  s.opened = [...new Set<LevelId>(['backyard', ...(Array.isArray(s.opened) ? s.opened.filter((id) => ACT_ONE.includes(id)) : [])])]; if (s.shelved && !Array.isArray(s.shelved)) delete s.shelved;
  s.invasion = section(s.invasion, ACT_TWO); s.outbreak = section(s.outbreak, ACT_THREE);
  for (const all of [s.levels, s.invasion.levels, s.outbreak.levels]) for (const id of Object.keys(all) as LevelId[]) { const r = all[id]; if (!r || typeof r !== 'object' || !LEVEL_IDS.includes(id)) { delete all[id]; continue; } if ('medals' in r) { const m = soundMedals(r.medals); if (m) r.medals = m; else delete r.medals; } }
}
/** What is in there, put right. Null if it makes no sense at all, and it may throw. Writes nothing. */
function sound(raw: string): SaveData | null {
  const d = JSON.parse(raw) as SaveData;
  if (d && d.v === 1 && Array.isArray(d.builds) && d.builds.length) {
    const f = freshSave(), s: SaveData = { ...f, ...d, settings: { ...f.settings, ...d.settings } };
    // A stored null or a wrong type must never win over a default: one bad field could stop the game from starting.
    const st = s.settings as unknown as Record<string, unknown>, fs = f.settings as unknown as Record<string, unknown>; for (const k of Object.keys(fs)) if (typeof st[k] !== typeof fs[k] || (typeof st[k] === 'number' && !Number.isFinite(st[k]))) st[k] = fs[k];
    if (!['auto', 'low', 'medium', 'high'].includes(s.settings.quality)) s.settings.quality = 'auto';
    if (!s.levels || typeof s.levels !== 'object' || Array.isArray(s.levels)) s.levels = {}; if (!Array.isArray(s.seen)) s.seen = []; if (s.recent && !Array.isArray(s.recent)) delete s.recent;
    for (const k of ['career', 'cash', 'shots', 'destroyed', 'biggestCombo'] as const) if (!Number.isFinite(s[k]) || s[k] < 0) s[k] = 0;
    const t = soundRuined(s.ruined); if (t) s.ruined = t; else delete s.ruined;
    if (d.ladder !== 3) toShop(s, d.ladder === 2 ? LADDER_V2 : LADDER_V1);
    repair(s); openAdded(s); openLevels(s); openInvasion(s); openOutbreak(s);
    return s;
  }
  return null;
}
/** Everything one player has. */
export function loadSave(who = FIRST): SaveData {
  const raw = get(saveKey(who)); known.set(saveKey(who), [raw, null]);
  try { const s = raw && sound(raw); if (s) return s; } catch { /* corrupt: start fresh */ }
  if (raw) set(badKey(who), raw); // kept, not used: the next commit writes over it
  return freshSave();
}
/** Per key: what was in storage when this tab last looked or wrote, and what this tab had to say then. `null`: just read, nothing said yet. */ const known = new Map<string, readonly [had: string | null, said: string | null]>();
/** Somebody else has written since, and this tab has nothing new. */
const idle = (k: string, raw: string, now: string | null) => { const [had, said] = known.get(k) ?? [null, null]; return now !== null && now !== raw && now !== had && (said === null || said === raw); };
/** Another tab is further on with the same player: read it again. */
export const outdated = (s: SaveData, who = FIRST) => { const k = saveKey(who); return idle(k, JSON.stringify(s), get(k)); };
/** A tab that has nothing new to say says nothing, or one left open since breakfast would put back what was true at breakfast. `sure`: he pressed the red button, it counts whatever is there. */
export function writeSave(s: SaveData, who = FIRST, sure = false) {
  const k = saveKey(who), raw = JSON.stringify(s), now = get(k); if (!sure && idle(k, raw, now)) { known.set(k, [known.get(k)?.[0] ?? null, raw]); return; }
  known.set(k, [raw, (raw === now && !stuck(k)) || set(k, raw) ? raw : '' /* refused: say it again next time */]);
}
/** What the list of players goes by for somebody who is not playing: what they would find, without touching it. Nothing readable: a beginner. */
export function peekSave(who: string): SaveData { try { return sound(get(saveKey(who)) ?? 'null') ?? freshSave(); } catch { return freshSave(); } }
