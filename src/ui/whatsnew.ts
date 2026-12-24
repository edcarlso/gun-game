import { releasesBetween, RELEASES, type Release } from '../core/changelog';
import { newsKey } from '../core/profiles';
import { btn, h } from './dom';
import './whatsnew.css';

declare const __VERSION__: string;

/** The pop-up after an update, for each player by themselves. What they have read is kept apart from the save, so burning all progress does not bring old news back. `check` shows it once per new version; `open` shows recent history on request. */
export function createWhatsNew(who: () => string) {
  const list = h('div', 'wn-list scroll'), title = h('h2', 'wn-t'), el = h('dialog', 'wn', title, list, h('div', 'wn-f', btn('LET ME SHOOT', 'primary', () => el.close(), { auto: true })));
  el.setAttribute('aria-label', "What's new"); const checked = new Set<string>();
  const remember = () => { try { localStorage.setItem(newsKey(who()), __VERSION__); } catch { /* storage blocked */ } };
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
      if (checked.has(who())) return; checked.add(who()); let last: string | null;
      try { last = localStorage.getItem(newsKey(who())); } catch { return; } // cannot remember, so would nag every time
      if (last === __VERSION__) return;
      // Versions were not stored before 1.5.2: tell those players about the last big one too.
      const rs = last || played ? releasesBetween(last ?? '1.4', __VERSION__) : []; if (rs.length) show(rs, 'GUN GAME WAS UPDATED'); else remember();
    },
  };
}
