import { UNLOCKS } from './catalog';
import type { SaveData, Settings } from './types';

const KEY = 'gun-game-save-v1';
export const defaultSettings = (): Settings => ({
  master: 0.8, music: 0.45, sens: 1, invertY: false, quality: 'auto', aimAssist: true, autoFire: false, leftHanded: false, shake: 1, unlockAll: false,
});
export const freshSave = (): SaveData => ({
  v: 1, career: 0, shots: 0, destroyed: 0,
  builds: [{ id: 'stock:pistol_9mm', name: '9mm', tree: { part: 'pistol_9mm' }, finish: 'stock', stance: 'auto' }],
  equipped: 'stock:pistol_9mm', settings: defaultSettings(), levels: {}, seen: [], biggestCombo: 0,
});
export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw) as SaveData;
      if (d && d.v === 1 && Array.isArray(d.builds) && d.builds.length) {
        const f = freshSave();
        return { ...f, ...d, settings: { ...f.settings, ...d.settings } };
      }
    }
  } catch { /* storage blocked or corrupt: start fresh */ }
  return freshSave();
}
export function writeSave(s: SaveData) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked */ } }
export const isUnlocked = (s: SaveData, id: string) => s.settings.unlockAll || UNLOCKS.some((u) => u.id === id && s.career >= u.at);
