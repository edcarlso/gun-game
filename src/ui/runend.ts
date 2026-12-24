import { players } from '../core/profiles';
import type { GameApi, Results, StanceId } from '../core/types';
import { PRICES, type News, type WeaponId } from '../core/catalog';
import { actOf, isOpen, starsToBeat, stepAfter, type Step } from '../core/shop';
import { percent } from '../core/showoff';
import { words } from '../core/words';
import { icon, iconSvg } from './icons';
import { btn, calm, h, money, type Nav, type Screen } from './dom';
import { medalList } from './medals';
import { careerPanel, launch } from './menu';
import { gunImg, stockBuild } from './thumbs';

export function pauseScreen(game: GameApi, nav: Nav, stance: () => string, robots: () => boolean): Screen {
  const list = h('div', 'stances'), where = h('p', 'ps-where'), medals = h('div', 'ps-md');
  const paint = () => {
    const all = game.stancesForEquipped(), b = game.save.builds.find((x) => x.id === game.save.equipped), cur = all.find((s) => s.name === picked) ?? all.find((s) => s.id === b?.stance) ?? all[0];
    list.replaceChildren(...all.map((s: { id: StanceId; name: string }) => { const e = btn(s.name, 'chip', () => { picked = s.name; game.setStance(s.id); game.audio.play('slap'); paint(); }, { sfx: null }); e.setAttribute('aria-pressed', String(s === cur)); return e; }));
  };
  let picked = '';
  const re = btn('RESTART', 'slab', () => game.restart(), { icon: 'restart', sub: ' ' }), over = btn('START OVER', 'slab wide', () => game.restart(true), { icon: 'restart', sub: 'Every wave, from the first' }), main = h('nav', 'ps-main', btn('RESUME', 'primary', () => game.resume(), { icon: 'play', auto: true }), re, btn('GUNSMITH', 'slab', () => game.openGunsmith(), { icon: 'wrench' }), btn('SETTINGS', 'slab', () => nav.go('settings'), { icon: 'gear' }), btn('QUIT', 'slab', () => game.toMenu(), { icon: 'home', sfx: 'ui_back' }), btn('END RUN', 'slab wide', () => game.finish(), { icon: 'flag', sub: 'Count the damage' }), over);
  const endSub = main.querySelector('.wide small')!, reSub = re.querySelector('small')!;
  const el = h('section', 'screen pause', h('div', 'ps-box scroll', h('div', 'ps-l', h('h2', 'ps-title', 'HOLD FIRE'), where, main), h('div', 'ps-r', medals, h('h3', '', 'HOW ARE WE HOLDING IT?'), list)));
  return { el, show() { picked = stance(); const l = game.levels.find((x) => x.id === game.save.lastLevel); where.textContent = !l ? '' : robots() ? `${l.name} ${words(game.act).paused}` : `${l.name} is getting its breath back.`; const cp = !!l && game.checkpoint(l.id, game.mode, game.act); over.hidden = !cp; const now = game.medalLines(); medals.hidden = !now.length; medals.replaceChildren(h('h3', '', 'MEDALS'), medalList(now, 'pause')); reSub.hidden = !cp; reSub.textContent = 'From the final boss'; endSub.textContent = robots() ? words(game.act).count : 'Count the damage'; paint(); } };
}

const DENIED = ['denied: act of gun', 'denied: policyholder still firing', 'pending: adjuster is hiding', 'denied: \u201cit just went off\u201d', 'denied: photographs too funny', 'approved, then we saw the video'];
/** A tappable reward: the gun leads to the shop, the place starts it. */
function newsCard(game: GameApi, nav: { shop(id?: string): void }, n: News, play: (s: Step) => void) {
  const pic = h('span', 'un-pic'), l = n.type === 'level' && game.levels.find((x) => x.id === n.id); if (l) pic.style.background = l.poster; else pic.append(gunImg(stockBuild(n.id as WeaponId)));
  const c = h('button', `un un-${n.type} ${n.act === 3 ? 'fun' : ''}`, pic, h('span', 'un-t', h('small', '', l ? (n.act && n.act > 1 ? words(n.act).act : 'NEW LEVEL') : `YOU CAN AFFORD, ${money(PRICES[n.id as WeaponId])}`), h('b', '', game.displayName(n.id)))); c.type = 'button';
  c.onclick = () => { game.audio.play('ui_click'); if (l) play({ id: l.id, act: n.act ?? 1 }); else nav.shop(n.id); }; return c;
}
export function resultsScreen(game: GameApi, nav: { levels(): void; shop(id?: string): void } & Nav): Screen {
  const title = h('h2', 'rs-title'), sub = h('p', 'rs-sub'), stars = h('div', 'rs-stars'), score = h('div', 'rs-score', '$0'), best = h('div', 'rs-best', 'NEW RECORD'), pose = h('div', 'rs-so'), stats = h('dl', 'rs-stats'), got = h('div', 'rs-got'), medals = h('div', 'rs-md'), career = careerPanel(game);
  stars.innerHTML = [35, 65, 90].map((p) => `<span class="rs-star"><i>${iconSvg('star')}</i><small>${p}%</small></span>`).join('');
  let next: Step | null = null; const go = (s: Step) => launch(game, nav, s.id, s.act), onward = btn('NEXT LEVEL', 'primary', () => { if (next) go(next); }, { icon: 'play' }), again = btn('AGAIN', 'primary', () => game.restart(), { icon: 'restart', auto: true }), over = btn('START OVER', 'slab', () => game.restart(true), { icon: 'restart' }), map = btn('LEVELS', 'slab', () => nav.levels(), { icon: 'map' });
  const acts = h('footer', 'rs-acts', onward, again, over, btn('SHOP', 'slab', () => nav.shop(), { icon: 'gun' }), map, btn('GUNSMITH', 'slab', () => game.openGunsmith(), { icon: 'wrench' }), btn('MENU', 'slab', () => game.toMenu(), { icon: 'home', sfx: 'ui_back' }));
  const el = h('section', 'screen results', h('div', 'rs-body scroll', h('div', 'rs-a', title, sub, stars, h('div', 'rs-sc', score, best), pose), h('div', 'rs-b2', medals, stats, got, career.el)), acts);
  let timers: number[] = [], raf = 0; const at = (ms: number, f: () => void) => { timers.push(window.setTimeout(f, ms)); };
  return { el, hide() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); }, show(arg) {
    if (!arg) return; const d = arg as Results, l = game.levels.find((x) => x.id === d.level), quick = calm(); this.hide!(); career.sync();
    const act = actOf(d.level, d.act), f = d.fight, after = stepAfter(d.level, act), won = f?.cleared || d.stars >= starsToBeat(d.level, act), say = words(act); next = !f?.died && after && isOpen(game.save, after.id, after.act) && (won || d.news.some((n) => n.id === after.id && (n.act ?? 1) === after.act)) ? after : null; const cp = game.checkpoint(d.level, d.mode, act); over.hidden = !cp; map.hidden = cp; /* one row on a phone */ again.querySelector('.btn-l')!.textContent = cp ? 'BOSS AGAIN' : f?.died ? 'TRY AGAIN' : 'AGAIN'; onward.querySelector('.btn-l')!.textContent = next && next.act > act ? words(next.act).act : 'NEXT LEVEL'; onward.hidden = !next; again.className = `btn ${next ? 'slab' : 'primary'}`;
    title.textContent = f?.died ? say.lost : f?.cleared ? (d.level === 'mars' ? say.left : act === 3 && d.level === 'downtown' ? say.left : say.won) : f ? say.grades[d.stars]! : d.pct >= 0.995 ? 'NOTHING LEFT' : ['BARELY SCRATCHED', 'WELL DENTED', 'THOROUGHLY WRECKED', 'CONDEMNED'][d.stars]!; sub.textContent = `${l?.name ?? ''}${f ? `, ${say.mode}` : ''}`;
    const so = d.showOff; pose.hidden = !so; pose.classList.toggle('no', !so?.cash); if (so) pose.replaceChildren(...(so.cash ? [h('b', '', `SHOW-OFF PAY +${money(so.cash)}`), h('span', '', `Cash on top, ${percent(so.extra)} on average`)] : [h('span', '', 'Show-off pay: $0. Nobody stares at a factory gun.')]));
    const claim = d.score * 3.7 + d.shots * 1.15 + d.topCombo * 240, dl = (k: string, v: string, note = '', cls = '') => h('div', cls, h('dt', '', k), h('dd', '', v, note && h('small', '', note)));
    stats.replaceChildren(f ? dl(say.killed, String(f.killed), `${f.beaten} of ${f.waves} wave${f.waves === 1 ? '' : 's'} beaten`) : dl('Destroyed', `${Math.floor(d.pct * 100)}%`, `${d.destroyed} thing${d.destroyed === 1 ? '' : 's'}`), dl('Top combo', String(d.topCombo)), d.accuracy === undefined ? dl('Shots fired', d.shots.toLocaleString('en-US')) : dl('Accuracy', `${Math.floor(d.accuracy * 100 + 1e-6)}%`, `${d.shots.toLocaleString('en-US')} shots${d.aimBonus ? '. Aim bonus ' : ''}`, d.aimBonus ? 'aim' : ''), dl('Biggest victim', d.biggest?.name ?? 'None', d.biggest ? money(d.biggest.value) : 'the furniture thanks you'), dl(`Insurance claim filed by ${players().find((p) => p.id === game.who)?.name ?? 'nobody. They were deleted'}`, money(claim), DENIED[(d.score + d.shots) % DENIED.length], 'wide'));
    if (d.aimBonus) stats.querySelector('.aim small')!.append(h('b', '', `+${money(d.aimBonus)}`));
    const md = d.medals ?? []; medals.hidden = !md.length; medals.replaceChildren(medalList(md, 'end')); [...medals.querySelectorAll<HTMLElement>('.md-new')].forEach((e, i) => { const ms = 1500 + i * 300; e.style.animationDelay = quick ? '0s' : `${ms}ms`; if (!quick) at(ms, () => game.audio.play('ui_star', { pitch: 1.4 + i * 0.1 })); });
    got.replaceChildren(...d.news.map((n, i) => { const c = newsCard(game, nav, n, go); c.style.animationDelay = quick ? '0s' : `${1.6 + Math.min(i, 8) * 0.14}s`; return c; })); el.querySelector('.scroll')!.scrollTop = 0;
    best.hidden = true; const ss = [...stars.children] as HTMLElement[]; ss.forEach((s) => s.classList.remove('on'));
    // A finger still hammering FIRE must not hit AGAIN by accident.
    acts.inert = true; at(650, () => { acts.inert = false; if (el.dataset.kb) (next ? onward : again).focus(); });
    const last = () => { score.textContent = money(d.score); if (d.best && d.score > 0) { best.hidden = false; game.audio.play('cash'); } };
    if (quick) { last(); ss.forEach((s, i) => s.classList.toggle('on', i < d.stars)); return; }
    const t0 = performance.now(), dur = 1100, tick = (t: number) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); score.textContent = money(d.score * e); if (k < 1) raf = requestAnimationFrame(tick); else last(); }; raf = requestAnimationFrame(tick);
    for (let i = 0; i < d.stars; i++) at(500 + i * 380, () => { ss[i]!.classList.add('on'); game.audio.play('ui_star', { pitch: 1 + i * 0.12 }); if (i === 2) at(320, () => game.audio.play('ui_fanfare', { gain: 0.7 })); });
  } };
}
