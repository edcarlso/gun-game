import { releasesBetween, RELEASES, type Release } from '../core/changelog';
import { btn, h } from './dom';
import './whatsnew.css';

declare const __VERSION__: string;
/** Kept apart from the save, so burning all progress does not bring old news back. */
const KEY = 'gun-game-version';

/** The pop-up after an update. `check` shows it once per new version; `open` shows recent history on request. */
export function createWhatsNew() {
  const list = h('div', 'wn-list scroll'), title = h('h2', 'wn-t'), el = h('dialog', 'wn', title, list, h('div', 'wn-f', btn('LET ME SHOOT', 'primary', () => el.close(), { auto: true })));
  el.setAttribute('aria-label', "What's new"); let checked = false;
  const remember = () => { try { localStorage.setItem(KEY, __VERSION__); } catch { /* storage blocked */ } };
  // Only a dismissed list counts as read: a refresh half way through shows it again.
  el.addEventListener('close', remember); el.addEventListener('click', (e) => { if (e.target === el) el.close(); });
  const show = (rs: Release[], head: string) => {
    title.textContent = head; list.replaceChildren(...rs.map((r) => h('section', '', h('h3', '', h('b', '', `v${r.v}`), r.title), h('ul', '', ...r.items.map(([n, w]) => h('li', '', h('b', '', n), ' ', w))))));
    if (!el.open) el.showModal(); list.scrollTop = 0;
  };
  return {
    el, get isOpen() { return el.open; }, close() { el.close(); }, open() { show(RELEASES, "WHAT'S NEW"); },
    /** `played`: someone with a past. A first visit has nothing to compare with. */
    check(played: boolean) {
      if (checked) return; checked = true; let last: string | null;
      try { last = localStorage.getItem(KEY); } catch { return; } // cannot remember, so would nag every time
      if (last === __VERSION__) return;
      // Versions were not stored before 1.5.2: tell those players about the last big one too.
      const rs = last || played ? releasesBetween(last ?? '1.4', __VERSION__) : []; if (rs.length) show(rs, 'GUN GAME WAS UPDATED'); else remember();
    },
  };
}
