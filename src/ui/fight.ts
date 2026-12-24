import type { FightHud } from '../core/types';
import { standing } from '../props/robots/boss-kit';
import { calm, h } from './dom';

/** Health, waves, boss, who is behind you and who just hit you. Hidden, and costs nothing, wherever nobody shoots back. */
export function createFight(play: () => HTMLElement | null) {
  const hpF = h('i'), hpN = h('b', 'hp-n'), hp = h('div', 'h-hp', hpN, h('div', 'bar', hpF)), wave = h('span', 'wv-n'), left = h('span', 'wv-l'), wv = h('div', 'h-wv', wave, left), bsF = h('i'), bsN = h('b', 'bs-n'), bs = h('div', 'h-bs', bsN, h('div', 'bar', bsF));
  const veil = h('div', 'veil'), flash = h('div', 'veil hit'), arcs = [0, 1, 2, 3].map(() => { const e = h('div', 'dm'); e.innerHTML = '<svg viewBox="-60 -60 120 120" fill="none"><path d="M-22 -50A54.600 54.600 0 0 1 22 -50" stroke-width="7"/><path d="M-7 -57L0 -44L7 -57Z" fill="currentColor" stroke="none"/></svg>'; return e; }), arrows = Array.from({ length: 8 }, () => { const e = h('div', 'th'); e.innerHTML = '<svg viewBox="-14 -10 28 20"><path d="M-12 8L0 -8L12 8L0 3Z"/></svg>'; return e; });
  /* His own feet are below the picture, so what is about to land on them says so here. */ const dpN = h('b'), dpF = h('i'), dp = h('div', 'h-dp', dpN, h('span', '', 'MOVE'), h('div', 'bar', dpF)); dp.hidden = true;
  const el = h('div', 'hud fight', veil, flash, h('div', 'mid', ...arcs, ...arrows), wv, hp, bs, dp); el.hidden = true; const hitA = flash.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 320, easing: 'ease-out' }); hitA.cancel();
  let on = false, L = { hp: -1, w: '', l: '', boss: '', bhp: -1, low: false, imm: false, drop: '' }; const ang: number[] = arrows.map(() => 9), sa: number[] = arcs.map(() => 9), so: number[] = arcs.map(() => -1), shown: boolean[] = arrows.map(() => false), hot: boolean[] = arrows.map(() => false);
  for (const e of [...arcs, ...arrows]) e.style.opacity = '0';
  function update(f: FightHud | null | undefined) {
    if (!!f !== on) { on = !!f; el.hidden = !on; play()?.classList.toggle('inv', on); if (!on) play()?.classList.remove('bossy'); } if (!f) return;
    const n = Math.ceil(f.hp * 100); if (n !== L.hp || f.immortal !== L.imm) { L.hp = n; L.imm = f.immortal; hpN.textContent = f.immortal && n <= 1 ? 'STILL FINE' : String(n); hpF.style.transform = `scaleX(${f.hp})`; veil.style.opacity = Math.max(0, (0.45 - f.hp) * 2).toFixed(2); const low = n <= 35; if (low !== L.low) { L.low = low; el.classList.toggle('low', low); } }
    const w = f.breather === null ? `WAVE ${f.wave}/${f.waves}` : `WAVE ${f.wave}/${f.waves} IN ${Math.ceil(f.breather)}`, l = f.breather === null ? `${f.left} LEFT` : ''; if (w !== L.w) { L.w = w; wave.textContent = w; } if (l !== L.l) { L.l = l; left.textContent = l; }
    /* two of them share one bar, and it says so */ const up = f.boss ? standing.filter((p) => p.alive) : [], b = f.boss ? f.boss.name + (up.length > 1 ? ` x${up.length}` : '') : '', bhp = up.length > 1 ? up.reduce((a, p) => a + Math.max(0, p.hp), 0) / up.reduce((a, p) => a + p.def.hp, 0) : f.boss?.hp ?? 0; if (b !== L.boss) { L.boss = b; bs.classList.toggle('on', !!b); bsN.textContent = b; play()?.classList.toggle('bossy', !!b); } if (f.boss && Math.abs(bhp - L.bhp) > 0.002) { L.bhp = bhp; bsF.style.transform = `scaleX(${bhp})`; }
    if (f.drop.what !== L.drop) { L.drop = f.drop.what; dp.hidden = !L.drop; if (L.drop) dpN.textContent = `YOUR ${L.drop} IS HERE`; } if (L.drop) dpF.style.transform = `scaleX(${f.drop.t.toFixed(2)})`;
    f.hits.forEach((x, i) => { const o = Math.min(1, x.t * 1.4); if (Math.abs(o - so[i]!) > 0.03 || (o === 0 && so[i] !== 0)) { so[i] = o; arcs[i]!.style.opacity = o.toFixed(2); } if (x.t > 0 && Math.abs(x.a - sa[i]!) > 0.02) { sa[i] = x.a; arcs[i]!.style.transform = `rotate(${x.a}rad)`; } });
    for (let i = 0; i < arrows.length; i++) { const t = f.threats[i]!, v = i < f.threatN; if (v !== shown[i]) { shown[i] = v; arrows[i]!.style.opacity = v ? '1' : '0'; } if (!v) continue; if (Math.abs(t.a - ang[i]!) > 0.02) { ang[i] = t.a; arrows[i]!.style.transform = `rotate(${t.a}rad) translateY(calc(var(--thr)*-1))`; } if (t.hot !== hot[i]) { hot[i] = t.hot; arrows[i]!.classList.toggle('hot', t.hot); } }
  }
  return { el, update, hurt() { if (calm()) return; hitA.currentTime = 0; hitA.play(); }, reset() { L = { hp: -1, w: '-', l: '-', boss: '', bhp: -1, low: false, imm: false, drop: '' }; dp.hidden = true; el.classList.remove('low'); bs.classList.remove('on'); play()?.classList.remove('bossy'); update(null); } };
}
