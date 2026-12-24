import { PRICES } from '../core/catalog';
import { forSale } from '../core/shop';
import { percent } from '../core/showoff';
import type { GameApi, HudState } from '../core/types';
import { getPart } from '../guns';
import { iconSvg } from './icons';
import { attrs, h, money } from './dom';

const TITLES = ['', 'RUDE', 'UNNECESSARY', 'EXCESSIVE', 'FELONY', 'WAR CRIME AGAINST CROCKERY', 'ACT OF GOD', 'VISIBLE FROM SPACE', 'UNINSURABLE', 'GEOLOGICAL EVENT', 'PLEASE STOP'];
const STAR_AT = [0.35, 0.65, 0.9], CELLS = 8, GROUP: Record<string, string> = { all: '', main: 'MAIN GUN ONLY', mounted: 'MOUNTED GUNS ONLY' };
type Reticle = 'ticks' | 'shot' | 'boom';

const mil = () => { let s = ''; for (let i = -5; i <= 5; i++) if (i) { s += `<circle cx="${i * 8}" cy="0" r=".9"/><circle cx="0" cy="${i * 8}" r=".9"/>`; } return `<svg viewBox="-60 -60 120 120" fill="#0a0504" stroke="#0a0504"><path d="M-60 0H-46M46 0H60M0 46V60M0 -60V-46" stroke-width="2.4"/><path d="M-46 0H46M0 -46V46" stroke-width=".35"/><g stroke="none">${s}</g><circle r=".9" fill="#e5172f" stroke="none"/></svg>`; };
const brass = () => { let s = ''; for (let i = -9; i <= 9; i++) if (i) { const l = i % 5 ? 1.4 : 3; s += `M${i * 4.5} ${-l}V${l}M${-l} ${i * 4.5}H${l}`; } return `<svg viewBox="-60 -60 120 120" fill="none" stroke="#2b1405"><path d="M-60 0H60M0 -60V60" stroke-width=".5"/><path d="${s}" stroke-width=".4"/><circle r="6" stroke-width=".5"/><circle r="24" stroke-width=".25"/></svg>`; };

/** In-game readouts. Every value is cached; the DOM is only touched when what the player would see has changed. */
export function createHud(game: GameApi) {
  // ── score ──
  const cells: HTMLElement[] = [], strips: HTMLElement[] = [], digits: number[] = [], score = h('div', 'score', h('span', 'sc-d', '$'));
  for (let i = 0; i < CELLS; i++) { const place = CELLS - i, strip = h('span', 'sc-s'); strip.innerHTML = '0123456789'.split('').map((c) => `<i>${c}</i>`).join(''); const c = h('span', `sc-c ${place % 3 === 0 && i ? 'grp' : ''}`, strip); c.hidden = i < CELLS - 1; cells.push(c); strips.push(strip); digits.push(0); score.append(c); }
  const poseN = h('b'), pose = h('div', 'h-so', poseN, h('span', '', 'CASH'));
  const nextFill = h('i'), nextTxt = h('span', 'nx-t'), next = h('div', 'nx', h('div', 'bar', nextFill), nextTxt), tl = h('div', 'h-tl', score, h('div', 'h-mn', next, pose));
  // ── clock and damage ──
  const time = h('div', 'time'), dFill = h('i'), dTxt = h('span', 'ds-t', '0%'), dBar = h('div', 'ds', h('div', 'bar', dFill), dTxt), marks = STAR_AT.map((s) => { const m = h('span', 'ds-m'); m.innerHTML = iconSvg('star'); m.style.left = `${s * 100}%`; dBar.append(m); return m; }), tc = h('div', 'h-tc', time, dBar);
  // ── combo ──
  const cbX = h('b', 'cb-x'), cbN = h('span', 'cb-n'), cbT = h('div', 'cb-t'), cbF = h('i'), combo = h('div', 'h-cb off', h('div', 'cb-r', cbX, cbN), h('div', 'bar', cbF), cbT);
  // ── ammo ──
  const gun = h('div', 'am-gun'), stance = h('div', 'am-st'), cur = h('b', 'am-c'), max = h('span', 'am-m'), rFill = h('i'), rBar = h('div', 'bar am-b', rFill), list = h('div', 'am-l'), grp = h('div', 'am-g'), ammo = h('div', 'h-am', list, h('div', 'am-r', h('div', 'am-n', cur, max), rBar), h('div', 'am-id', gun, stance), grp);
  // ── centre ──
  const ticks = [0, 1, 2, 3].map((i) => h('i', `tk tk${i}`)), ring = h('div', 'xr'), xh = h('div', 'xh', ...ticks, ring, h('i', 'dot')); ring.innerHTML = '<svg viewBox="-50 -50 100 100" fill="none"><path vector-effect="non-scaling-stroke" d="M-34 -34A48 48 0 0 1 34 -34M34 34A48 48 0 0 1 -34 34"/><path vector-effect="non-scaling-stroke" d="M-34 -34A48 48 0 0 0 -34 34M34 -34A48 48 0 0 1 34 34" opacity=".45"/></svg>';
  const boom = h('div', 'xb'); boom.innerHTML = '<svg viewBox="-40 -40 80 80" fill="none"><path d="M-22 0H-9M9 0H22M-13 11H13M-9 20H9M-5 29H5"/></svg>'; xh.append(boom);
  const hm = h('div', 'hm'); hm.innerHTML = '<svg viewBox="-20 -20 40 40"><path d="M-15 -15L-6 -6M15 -15L6 -6M-15 15L-6 6M15 15L6 6"/></svg>'; const clank = h('div', 'clank', 'CLANK');
  const arc = h('div', 'arc'); arc.innerHTML = '<svg viewBox="-30 -30 60 60" fill="none"><circle r="26" opacity=".25"/><path d="M0 -26A26 26 0 0 1 26 0"/></svg>';
  const scope = h('div', 'scope sc-a'), tele = h('div', 'scope sc-b'); scope.innerHTML = `<div class="sc-o">${mil()}</div>`; tele.innerHTML = `<div class="sc-o">${brass()}</div>`; scope.hidden = tele.hidden = true;
  const hint = h('div', 'hint'), click = h('div', 'click-in', 'CLICK TO TAKE AIM'); hint.hidden = click.hidden = true;
  const el = attrs(h('div', 'hud', scope, tele, h('div', 'mid', xh, arc, hm, clank), tl, tc, combo, ammo, hint, click), { 'aria-hidden': 'true' });

  const pop = (e: HTMLElement, frames: Keyframe[], ms: number, easing = 'cubic-bezier(.2,1.6,.4,1)') => { const a = e.animate(frames, { duration: ms, easing }); a.cancel(); return () => { a.currentTime = 0; a.play(); }; };
  // These fade, so no overshoot: it would skip straight to the invisible end after a frame or two.
  const hmHit = pop(hm, [{ opacity: 1, transform: 'scale(1.25)' }, { opacity: 1, transform: 'scale(.95)', offset: 0.4 }, { opacity: 0, transform: 'scale(.9)' }], 190, 'linear'), hmKill = pop(hm, [{ opacity: 1, transform: 'scale(2.1) rotate(12deg)' }, { opacity: 1, transform: 'scale(1.35)', offset: 0.35 }, { opacity: 0, transform: 'scale(1.7)' }], 340, 'linear');
  const clankA = pop(clank, [{ opacity: 1, transform: 'translate(26px,-16px) scale(1.5) rotate(-8deg)' }, { opacity: 1, transform: 'translate(30px,-24px) rotate(-8deg)', offset: 0.7 }, { opacity: 0, transform: 'translate(32px,-34px) rotate(-8deg)' }], 420, 'linear'), cbBump = pop(cbX, [{ transform: 'scale(1.5) rotate(-5deg)' }, { transform: 'none' }], 200), poseBump = pop(poseN, [{ transform: 'scale(1.3)' }, { transform: 'none' }], 200), cbSlam = pop(cbT, [{ transform: 'scale(2.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220), starA = marks.map((m) => pop(m, [{ transform: 'scale(3.4) rotate(-40deg)' }, { transform: 'none' }], 420));

  let L = blank(), sig = '', rows: { el: HTMLElement; f: HTMLElement; n: HTMLElement; i: number; v: number }[] = [], ret: Reticle = 'ticks', nextAt = -1, hitKind = '', clanked = -999, posed = -999;
  function blank() { return { score: -1, len: 1, cash: -1, pose: -1, sec: '', low: false, pct: -1, stars: 0, combo: -1, comboT: -1, mult: 0, tier: 0, gun: '', stance: '', cur: -1, max: -1, gap: -1, on: false, vis: true, rel: false, over: '', grp: '', rlow: false }; }
  const reset = () => { L = blank(); L.len = -1; setScore(0); sig = ''; nextAt = -1; combo.classList.add('off'); cbT.textContent = ''; marks.forEach((m) => m.classList.remove('on')); clearHint(); click.hidden = scope.hidden = tele.hidden = true; t0 = 0; time.classList.remove('low'); arc.classList.remove('on'); ammo.classList.remove('low', 'rel'); xh.classList.remove('on'); xh.style.opacity = '1'; el.classList.remove('scoped'); };

  function buildAmmo(a: HudState['ammo']) {
    const rest = a.length - 1; ammo.classList.toggle('many', rest > 5); ammo.classList.toggle('mob', rest > 11); list.replaceChildren(); rows = [];
    for (let i = 1; i < a.length; i++) { const f = h('i'), n = h('span', 'aw-n'), e = h('div', `aw ${a[i]!.alt ? 'alt' : ''}`, h('span', 'aw-t', a[i]!.name), n, h('div', 'bar', f)); list.append(e); rows.push({ el: e, f, n, i, v: -1 }); }
  }
  function reticle() {
    const b = game.save.builds.find((x) => x.id === game.save.equipped); let r: Reticle = 'ticks';
    try { const w = b && getPart(b.tree.part).weapon; if (w) r = w.pellets > 1 || w.projectile === 'flame' ? 'shot' : w.projectile !== 'bullet' ? 'boom' : 'ticks'; } catch { /* unknown part: plain ticks */ }
    ret = r; xh.dataset.r = r; L.gap = -1;
  }
  function setScore(v: number) {
    let n = Math.min(Math.round(v), 99999999), len = 0; for (let i = CELLS - 1; i >= 0; i--) { const d = n % 10; if (n > 0 || i === CELLS - 1) len++; n = Math.floor(n / 10); if (digits[i] !== d) { digits[i] = d; strips[i]!.style.transform = `translateY(${-d * 10}%)`; } }
    if (len !== L.len) { L.len = len; for (let i = 0; i < CELLS; i++) cells[i]!.hidden = i < CELLS - len; cells.forEach((c, i) => c.classList.toggle('lead', i === CELLS - len)); }
  }
  function update(s: HudState) {
    if (s.score !== L.score) { L.score = s.score; setScore(s.score); }
    if (s.cash !== L.cash) {
      if (s.showOff && s.cash > L.cash && L.cash >= 0) { const n = performance.now(); if (n - posed > 500) { posed = n; poseBump(); } }
      // Money counts towards the cheapest gun it does not cover yet.
      L.cash = s.cash; if (nextAt < 0 || s.cash >= nextAt) { const id = game.save.settings.unlockAll ? undefined : forSale(game.save).find((x) => PRICES[x] > s.cash); next.hidden = !id; nextAt = id ? PRICES[id] : Infinity; if (id) nextTxt.textContent = `${game.displayName(id)}, ${money(nextAt)}`; }
      if (nextAt < Infinity) nextFill.style.transform = `scaleX(${Math.max(0.01, s.cash / nextAt).toFixed(3)})`;
    }
    if (s.showOff !== L.pose) { L.pose = s.showOff; pose.hidden = !s.showOff; poseN.textContent = percent(s.showOff); poseBump(); }
    // Clock
    if (s.timeLeft === null) { if (L.sec !== 'free') { L.sec = 'free'; time.hidden = true; } }
    else { const low = s.timeLeft <= 10, c = Math.ceil(s.timeLeft), t = low ? Math.max(0, s.timeLeft).toFixed(1) : `${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}`; if (t !== L.sec) { L.sec = t; time.hidden = false; time.textContent = t; } if (low !== L.low) { L.low = low; time.classList.toggle('low', low); } }
    const p = Math.floor(s.destruction * 100 + 1e-6); if (p !== L.pct) { const first = L.pct < 0; L.pct = p; dFill.style.transform = `scaleX(${s.destruction})`; dTxt.textContent = `${p}%`; for (let i = 0; i < 3; i++) { const on = s.destruction >= STAR_AT[i]!; if (on !== marks[i]!.classList.contains('on')) { marks[i]!.classList.toggle('on', on); if (on && !first) { starA[i]!(); game.audio.play('ui_star', { gain: 0.6, pitch: 1 + i * 0.12 }); } } } }
    // Combo
    if (s.combo !== L.combo) {
      const was = L.combo; L.combo = s.combo; combo.classList.toggle('off', s.combo < 2);
      if (s.combo >= 2) { const m = Math.min(5, 1 + Math.floor(s.combo / 5)); if (m !== L.mult) { L.mult = m; cbX.textContent = `x${m}`; combo.style.setProperty('--heat', String((m - 1) / 4)); } cbN.textContent = `${s.combo} wrecked`; if (s.combo > was) cbBump(); }
      const tier = Math.min(TITLES.length - 1, Math.floor(s.combo / 10)); if (tier !== L.tier) { if (s.combo >= 2) { cbT.textContent = TITLES[tier]!; if (tier > L.tier) cbSlam(); L.tier = tier; } }
    }
    if (s.combo >= 2 && Math.abs(s.comboT - L.comboT) > 0.008) { L.comboT = s.comboT; cbF.style.transform = `scaleX(${s.comboT.toFixed(3)})`; }
    // Guns
    if (s.gunName !== L.gun) { L.gun = s.gunName; gun.textContent = s.gunName; reticle(); }
    if (s.stanceName !== L.stance) { L.stance = s.stanceName; stance.textContent = s.stanceName; }
    let changed = s.ammo.length !== rows.length + 1 || !sig; if (!changed) for (let i = 1; i < s.ammo.length; i++) if (s.ammo[i]!.name !== rows[i - 1]!.el.dataset.n) { changed = true; break; }
    if (changed) { sig = '1'; buildAmmo(s.ammo); for (const r of rows) r.el.dataset.n = s.ammo[r.i]!.name; }
    const a = s.ammo[0]; if (a) {
      if (a.max !== L.max) { L.max = a.max; max.textContent = `/${a.max}`; rBar.style.setProperty('--seg', a.max <= 30 ? `${100 / a.max}%` : '101%'); L.cur = -1; }
      if (a.cur !== L.cur) { L.cur = a.cur; cur.textContent = String(a.cur); rFill.style.transform = `scaleX(${a.max ? a.cur / a.max : 0})`; const low = a.cur <= a.max * 0.25; if (low !== L.rlow) { L.rlow = low; ammo.classList.toggle('low', low); } }
    }
    for (const r of rows) { const w = s.ammo[r.i]!; if (w.cur !== r.v) { r.v = w.cur; r.n.textContent = String(w.cur); r.f.style.transform = `scaleX(${w.max ? w.cur / w.max : 0})`; r.el.classList.toggle('dry', w.cur === 0); } }
    if (s.fireGroup !== L.grp) { L.grp = s.fireGroup; grp.textContent = GROUP[s.fireGroup] ?? ''; }
    if (s.reloading !== L.rel) { L.rel = s.reloading; arc.classList.toggle('on', s.reloading); ammo.classList.toggle('rel', s.reloading); if (s.reloading) learnt('reload'); }
    // Sights
    if (s.overlay !== L.over) { L.over = s.overlay; scope.hidden = s.overlay !== 'scope'; tele.hidden = s.overlay !== 'telescope'; el.classList.toggle('scoped', s.overlay !== 'none'); }
    const vis = s.aim01 < 0.85 && s.overlay === 'none'; if (vis !== L.vis) { L.vis = vis; xh.style.opacity = vis ? '1' : '0'; }
    if (vis) { if (s.onTarget !== L.on) { L.on = s.onTarget; xh.classList.toggle('on', s.onTarget); } const g = Math.min(ret === 'shot' ? 400 : 70, s.spread); if (Math.abs(g - L.gap) > 0.6) { L.gap = g; aim(g); } }
    hints(s);
  }
  function aim(g: number) {
    if (ret === 'ticks') { const d = (5 + g).toFixed(1); ticks[0]!.style.transform = `translateY(-${d}px)`; ticks[1]!.style.transform = `translateX(${d}px)`; ticks[2]!.style.transform = `translateY(${d}px)`; ticks[3]!.style.transform = `translateX(-${d}px)`; }
    else if (ret === 'shot') ring.style.transform = `scale(${(Math.max(12, g) / 48).toFixed(3)})` /* the ring is where the pellets go */;
  }
  function hit(kind: 'hit' | 'kill' | 'armor' | 'weak' | 'weakkill') { if (kind !== hitKind) { hitKind = kind; hm.className = `hm ${kind}`; } if (kind === 'kill' || kind === 'weakkill') hmKill(); else hmHit(); if (kind === 'armor') { const n = performance.now(); if (n - clanked > 300) { clanked = n; clankA(); } } } // a minigun would never let it finish

  // ── first-run key hints (desktop) ──
  const seen = (k: string) => game.save.seen.includes(`hint:${k}`), learnt = (k: string) => { if (!seen(k)) { game.save.seen.push(`hint:${k}`); } if (showing === k && k === 'reload') clearHint(); };
  let t0 = 0, showing = '', until = 0, tickAt = 0;
  function clearHint() { showing = ''; hint.hidden = true; }
  const tell = (k: string, ms: number, ...parts: [string[], string][]) => { showing = k; until = performance.now() + ms; if (k !== 'reload') learnt(k); hint.replaceChildren(...parts.map(([ks, t]) => h('span', 'hi', ...ks.map((x) => h('kbd', '', x)), ` ${t}`))); hint.hidden = false; };
  function hints(s: HudState) {
    const now = performance.now(); if (now < tickAt) return; tickAt = now + 250; if (!t0) t0 = now; const age = now - t0;
    if (showing) { if (now > until) clearHint(); else return; }
    if (age < 2000) return; // the level's own banner goes first, in the same spot
    const a = s.ammo[0], touch = game.input.touch;
    if (!seen('basics')) { if (touch) tell('basics', 7000, [['LEFT'], 'drag to walk'], [['RIGHT'], 'drag to look']); else tell('basics', 8000, [['W', 'A', 'S', 'D'], 'walk'], [['LMB'], 'shoot'], [['RMB'], 'aim']); return; }
    if (touch) { if (s.ammo.some((x) => x.altKind === 'wet') && !seen('wet')) { tell('wet', 6000, [['WET'], 'wet it down first'], [['FIRE'], 'then this']); return; } if (game.save.builds.length > 1 && !seen('swap')) tell('swap', 6000, [['SWAP'], 'tap for all your guns, hold for the last one']); return; }
    if (a && a.cur === 0 && !s.reloading && !seen('reload')) { tell('reload', 4000, [['R'], 'reload']); return; }
    if (game.save.builds.length > 1 && !seen('swap')) { tell('swap', 6000, [['TAB'], 'all your guns'], [['Q', 'E'], 'next one']); return; }
    if (s.ammo.some((x) => x.altKind === 'wet') && !seen('wet')) { tell('wet', 7000, [['T'], 'or'], [['MMB'], 'wet it down first']); return; }
    if (s.ammo.some((x) => x.altKind === 'boom') && !seen('alt')) { tell('alt', 7000, [['T'], 'or'], [['MMB'], 'fire the grenade launcher']); return; }
    if (age > 20000 && !seen('stance')) { tell('stance', 6000, [['V'], 'hold it differently. It pays']); return; }
    if (age > 38000 && !seen('flourish')) { tell('flourish', 5000, [['F'], 'show off']); return; }
    if (age > 55000 && s.cash >= 300 && !seen('smith')) tell('smith', 6000, [['G'], 'gunsmith: attach things to things. It pays']);
  }
  const needClick = (v: boolean) => { if (click.hidden === v) click.hidden = !v; };
  return { el, update, hit, reset, needClick, start() { nextAt = -1; L.cash = -1; } };
}
