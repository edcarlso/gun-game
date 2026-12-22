import type { GameApi, Results, StanceId } from '../core/types';
import type { WeaponId, Unlock } from '../core/catalog';
import { icon, iconSvg } from './icons';
import { btn, calm, h, money, type Nav, type Screen } from './dom';
import { careerPanel } from './menu';
import { gunImg, stockBuild } from './thumbs';

export function pauseScreen(game: GameApi, nav: Nav, stance: () => string): Screen {
  const list = h('div', 'stances'), where = h('p', 'ps-where');
  const paint = () => {
    const all = game.stancesForEquipped(), b = game.save.builds.find((x) => x.id === game.save.equipped), cur = all.find((s) => s.name === picked) ?? all.find((s) => s.id === b?.stance) ?? all[0];
    list.replaceChildren(...all.map((s: { id: StanceId; name: string }) => { const e = btn(s.name, 'chip', () => { picked = s.name; game.setStance(s.id); game.audio.play('slap'); paint(); }, { sfx: null }); e.setAttribute('aria-pressed', String(s === cur)); return e; }));
  };
  let picked = '';
  const main = h('nav', 'ps-main', btn('RESUME', 'primary', () => game.resume(), { icon: 'play', auto: true }), btn('RESTART', 'slab', () => game.restart(), { icon: 'restart' }), btn('GUNSMITH', 'slab', () => game.openGunsmith(), { icon: 'wrench' }), btn('SETTINGS', 'slab', () => nav.go('settings'), { icon: 'gear' }), btn('QUIT', 'slab', () => game.toMenu(), { icon: 'home', sfx: 'ui_back' }), btn('END RUN', 'slab wide', () => game.finish(), { icon: 'flag', sub: 'Count the damage' }));
  const el = h('section', 'screen pause', h('div', 'ps-box scroll', h('div', 'ps-l', h('h2', 'ps-title', 'HOLD FIRE'), where, main), h('div', 'ps-r', h('h3', '', 'HOW ARE WE HOLDING IT?'), list)));
  return { el, show() { picked = stance(); const l = game.levels.find((x) => x.id === game.save.lastLevel); where.textContent = l ? `${l.name} is getting its breath back.` : ''; paint(); } };
}

const DENIED = ['denied: act of gun', 'denied: policyholder still firing', 'pending: adjuster is hiding', 'denied: \u201cit just went off\u201d', 'denied: photographs too funny', 'approved, then we saw the video'];
const typeLabel: Record<Unlock['type'], string> = { weapon: 'NEW GUN', attachment: 'NEW PART', level: 'NEW LEVEL', perk: 'NEW LICENCE' };
export function unlockCard(game: GameApi, u: Unlock) {
  const pic = h('span', 'un-pic'), lvl = u.type === 'level' && game.levels.find((l) => l.id === u.id);
  if (u.type === 'weapon') pic.append(gunImg(stockBuild(u.id as WeaponId))); else if (lvl) pic.style.background = lvl.poster; else pic.append(icon(u.type === 'perk' ? 'perk' : 'part'));
  return h('div', `un un-${u.type}`, pic, h('span', 'un-t', h('small', '', typeLabel[u.type]), h('b', '', game.displayName(u.id))));
}
export function resultsScreen(game: GameApi, nav: { levels(): void } & Nav): Screen {
  const title = h('h2', 'rs-title'), sub = h('p', 'rs-sub'), stars = h('div', 'rs-stars'), score = h('div', 'rs-score', '$0'), best = h('div', 'rs-best', 'NEW RECORD'), stats = h('dl', 'rs-stats'), got = h('div', 'rs-got'), career = careerPanel(game);
  stars.innerHTML = [35, 65, 90].map((p) => `<span class="rs-star"><i>${iconSvg('star')}</i><small>${p}%</small></span>`).join('');
  const acts = h('footer', 'rs-acts', btn('AGAIN', 'primary', () => game.restart(), { icon: 'restart', auto: true }), btn('LEVELS', 'slab', () => nav.levels(), { icon: 'map' }), btn('GUNSMITH', 'slab', () => game.openGunsmith(), { icon: 'wrench' }), btn('MENU', 'slab', () => game.toMenu(), { icon: 'home', sfx: 'ui_back' }));
  const el = h('section', 'screen results', h('div', 'rs-body scroll', h('div', 'rs-a', title, sub, stars, h('div', 'rs-sc', score, best)), h('div', 'rs-b2', stats, got, career.el)), acts);
  let timers: number[] = [], raf = 0; const at = (ms: number, f: () => void) => { timers.push(window.setTimeout(f, ms)); };
  return { el, hide() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); }, show(arg) {
    if (!arg) return; const d = arg as Results, l = game.levels.find((x) => x.id === d.level), quick = calm(); this.hide!(); career.sync();
    title.textContent = d.pct >= 0.995 ? 'NOTHING LEFT' : ['BARELY SCRATCHED', 'WELL DENTED', 'THOROUGHLY WRECKED', 'CONDEMNED'][d.stars]!; sub.textContent = `${l?.name ?? ''}, ${d.mode === 'rampage' ? 'Rampage' : 'Free Fire'}`;
    const claim = d.score * 3.7 + d.shots * 1.15 + d.topCombo * 240, dl = (k: string, v: string, note = '', cls = '') => h('div', cls, h('dt', '', k), h('dd', '', v, note && h('small', '', note)));
    stats.replaceChildren(dl('Destroyed', `${Math.floor(d.pct * 100)}%`, `${d.destroyed} thing${d.destroyed === 1 ? '' : 's'}`), dl('Top combo', String(d.topCombo)), dl('Shots fired', d.shots.toLocaleString('en-US')), dl('Biggest victim', d.biggest?.name ?? 'None', d.biggest ? money(d.biggest.value) : 'the furniture thanks you'), dl('Estimated insurance claim', money(claim), DENIED[(d.score + d.shots) % DENIED.length], 'wide'));
    got.replaceChildren(...d.unlocked.map((u, i) => { const c = unlockCard(game, u); c.style.animationDelay = quick ? '0s' : `${1.6 + Math.min(i, 8) * 0.14}s`; return c; })); el.querySelector('.scroll')!.scrollTop = 0;
    best.hidden = true; const ss = [...stars.children] as HTMLElement[]; ss.forEach((s) => s.classList.remove('on'));
    // A finger still hammering FIRE must not hit AGAIN by accident.
    acts.inert = true; at(650, () => { acts.inert = false; if (el.dataset.kb) acts.querySelector('button')!.focus(); });
    const last = () => { score.textContent = money(d.score); if (d.best && d.score > 0) { best.hidden = false; game.audio.play('cash'); } };
    if (quick) { last(); ss.forEach((s, i) => s.classList.toggle('on', i < d.stars)); return; }
    const t0 = performance.now(), dur = 1100, tick = (t: number) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); score.textContent = money(d.score * e); if (k < 1) raf = requestAnimationFrame(tick); else last(); }; raf = requestAnimationFrame(tick);
    for (let i = 0; i < d.stars; i++) at(500 + i * 380, () => { ss[i]!.classList.add('on'); game.audio.play('ui_star', { pitch: 1 + i * 0.12 }); if (i === 2) at(320, () => game.audio.play('ui_fanfare', { gain: 0.7 })); });
  } };
}
