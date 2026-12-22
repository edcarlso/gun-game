import type { AudioApi } from '../core/types';
import { attrs, h } from './dom';
import { icon } from './icons';

const GRACE = 1500;
/** A small button that appears only when the player has touched the game and still hears nothing. Lives outside the menus, so the gunsmith gets it too. */
export function createSoundChip(audio: AudioApi & { readonly running?: boolean }): HTMLElement {
  const b = attrs(h('button', 'no-snd', icon('sound'), 'TAP FOR SOUND'), { type: 'button' }); b.hidden = true; let since = 0;
  // The first touch or key is when sound should have started. Losing it later (a call, the lock screen) restarts the wait.
  const seen = () => { since ||= performance.now(); }; for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, seen, { passive: true, capture: true });
  b.addEventListener('click', () => { audio.unlock(); since = performance.now(); b.hidden = true; });
  document.addEventListener('visibilitychange', () => { if (since) since = performance.now(); });
  let ok = true;
  setInterval(() => {
    if (document.hidden || !since) return; const on = audio.running !== false; if (on !== ok) { ok = on; if (!on) since = Math.max(since, performance.now() - GRACE / 2); }
    const show = !on && performance.now() - since > GRACE; if (b.hidden === show) b.hidden = !show;
  }, 250);
  return b;
}
