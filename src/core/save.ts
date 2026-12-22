import { LADDER_V1, UNLOCKS } from './catalog';
import type { SaveData, Settings } from './types';

const KEY = 'gun-game-save-v1';
export const defaultSettings = (): Settings => ({
  master: 0.8, music: 0.45, sens: 1, invertY: false, quality: 'auto', aimAssist: true, autoFire: false, leftHanded: false, shake: 1, unlockAll: false,
});
export const freshSave = (): SaveData => ({
  v: 1, ladder: 2, career: 0, shots: 0, destroyed: 0,
  builds: [{ id: 'stock:pistol_9mm', name: '9mm', tree: { part: 'pistol_9mm' }, finish: 'stock', stance: 'auto' }],
  equipped: 'stock:pistol_9mm', settings: defaultSettings(), levels: {}, seen: [], biggestCombo: 0,
});
export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw) as SaveData;
      if (d && d.v === 1 && Array.isArray(d.builds) && d.builds.length) {
        const f = freshSave(), s: SaveData = { ...f, ...d, settings: { ...f.settings, ...d.settings } };
        // A stored null or a wrong type must never win over a default: one bad field could stop the game from starting.
        const st = s.settings as unknown as Record<string, unknown>, fs = f.settings as unknown as Record<string, unknown>; for (const k of Object.keys(fs)) if (typeof st[k] !== typeof fs[k] || (typeof st[k] === 'number' && !Number.isFinite(st[k]))) st[k] = fs[k];
        if (!['auto', 'low', 'medium', 'high'].includes(s.settings.quality)) s.settings.quality = 'auto';
        if (!s.levels || typeof s.levels !== 'object' || Array.isArray(s.levels)) s.levels = {}; if (!Array.isArray(s.seen)) s.seen = []; if (s.recent && !Array.isArray(s.recent)) delete s.recent;
        for (const k of ['career', 'shots', 'destroyed', 'biggestCombo'] as const) if (!Number.isFinite(s[k]) || s[k] < 0) s[k] = 0;
        // Prices went up after the first release: move the career to where everything already earned stays earned.
        if (d.ladder !== 2) { const had = s.career; s.career = 0; for (const [id, at] of LADDER_V1) if (had >= at) s.career = Math.max(s.career, UNLOCKS.find((u) => u.id === id)?.at ?? 0); if (!s.career) s.career = Math.min(had, UNLOCKS[2]!.at - 1); s.ladder = 2; }
        return s;
      }
    }
  } catch { /* storage blocked or corrupt: start fresh */ }
  return freshSave();
}
export function writeSave(s: SaveData) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked */ } }
export const isUnlocked = (s: SaveData, id: string) => s.settings.unlockAll || UNLOCKS.some((u) => u.id === id && s.career >= u.at);
