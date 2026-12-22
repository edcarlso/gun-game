import type { GameApi, HudState, InputAction } from '../core/types';
import { icon, type IconName } from './icons';
import { attrs, h } from './dom';
import { gunImg } from './thumbs';

type Btn = 'fire' | 'fire2' | 'alt' | 'aim' | 'reload' | 'jump' | 'stance' | 'swap' | 'flourish' | 'group' | 'pause';
type Role = 'move' | 'look' | Btn;
interface Ptr { role: Role; x: number; y: number; t: number; ox: number; oy: number }
const DEFS: [Btn, IconName, string, string?][] = [['fire', 'fire', 'Fire'], ['fire2', 'fire', 'Fire'], ['alt', 'grenade', 'Launcher', 'BOOM'], ['aim', 'aim', 'Aim', 'AIM'], ['reload', 'reload', 'Reload', 'LOAD'], ['jump', 'jump', 'Jump', 'JUMP'], ['swap', 'swap', 'Swap gun', 'SWAP'], ['stance', 'hand', 'Change grip', 'GRIP'], ['flourish', 'spin', 'Show off'], ['group', 'group', 'Choose guns', 'ALL'], ['pause', 'pause', 'Pause']];
/** Holding one of these and dragging still turns the camera. */
const DRAGS = new Set<Role>(['look', 'fire', 'fire2', 'alt', 'aim']);
const R = 54, DEAD = 0.14, HOLD_MS = 360;
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* blocked */ } };

export function createTouch(game: GameApi) {
  const input = game.input, ptrs = new Map<number, Ptr>(), b = {} as Record<Btn, HTMLElement>;
  const knob = h('i', 'jk'), base = h('div', 'joy', knob);
  const layer = attrs(h('div', 'touch', base), { 'aria-hidden': 'true' });
  for (const [id, ic, label, cap] of DEFS) { const e = attrs(h('div', `tb tb-${id}`, icon(ic), cap && h('small', '', cap)), { 'data-b': id, 'aria-label': label }); b[id] = e; layer.append(e); }
  const grpCap = b.group.querySelector('small')!, quick = h('div', 'quick'), el = h('div', 'touch-w', layer, quick); quick.hidden = true; b.alt.hidden = b.group.hidden = true;
  let joy: Ptr | null = null, hold = 0, k = 0.005, lefty = false, fires = 0;

  const measure = () => { const m = Math.min(innerWidth, innerHeight); k = 0.005 * Math.max(0.6, Math.min(1.15, 420 / m)); lefty = game.save.settings.leftHanded; el.classList.toggle('lefty', lefty); };
  const push = (a: InputAction) => input.queue.push(a);
  function stick(p: Ptr) {
    let dx = p.x - p.ox, dy = p.y - p.oy; const d = Math.hypot(dx, dy);
    if (d > R * 1.5) { const f = (d - R * 1.5) / d; p.ox += dx * f; p.oy += dy * f; dx = p.x - p.ox; dy = p.y - p.oy; base.style.translate = `${p.ox}px ${p.oy}px`; } // base trails the thumb
    const m = Math.min(1, d / R), u = d ? 1 / d : 0, g = m < DEAD ? 0 : (m - DEAD) / (1 - DEAD); input.moveX = dx * u * g; input.moveY = -dy * u * g; input.sprint = d > R * 1.12 && input.moveY > 0.5;
    knob.style.transform = `translate(${(dx * u * m * R).toFixed(1)}px,${(dy * u * m * R).toFixed(1)}px)`; base.classList.toggle('run', input.sprint);
  }
  function endStick() { joy = null; input.moveX = input.moveY = 0; input.sprint = false; base.classList.remove('on', 'run'); base.style.translate = ''; knob.style.transform = ''; }
  const setAim = (v: boolean) => { input.aim = v; b.aim.classList.toggle('lit', v); };

  function down(e: PointerEvent) {
    if (e.pointerType === 'mouse' && e.button !== 0) return; e.preventDefault(); input.touch = true; if (!quick.hidden) closeQuick();
    const id = (e.target as Element).closest?.<HTMLElement>('[data-b]')?.dataset.b as Btn | undefined, left = e.clientX < innerWidth / 2; let role: Role = id ?? (left !== lefty ? 'move' : 'look'); if (role === 'move' && joy) role = 'look';
    try { layer.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    const p: Ptr = { role, x: e.clientX, y: e.clientY, t: e.timeStamp, ox: e.clientX, oy: e.clientY }; ptrs.set(e.pointerId, p); if (id) b[id].classList.add('dn');
    if (role === 'move') { joy = p; base.classList.add('on'); base.style.translate = `${p.ox}px ${p.oy}px`; stick(p); }
    else if (role === 'fire' || role === 'fire2') { fires++; input.fire = true; } else if (role === 'alt') input.alt = true; else if (role === 'aim') setAim(!input.aim); else if (role === 'jump') input.jump = true;
    else if (role === 'reload' || role === 'stance' || role === 'flourish' || role === 'pause') { push(role); buzz(8); } else if (role === 'group') { push('firegroup'); buzz(8); }
    else if (role === 'swap') { clearTimeout(hold); hold = window.setTimeout(() => { hold = 0; if (p.role === 'swap' && ptrs.has(e.pointerId)) { openQuick(); buzz(15); } }, HOLD_MS); }
  }
  function move(e: PointerEvent) {
    const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y, dt = Math.max(1, e.timeStamp - p.t); p.x = e.clientX; p.y = e.clientY; p.t = e.timeStamp;
    if (p.role === 'move') stick(p); else if (DRAGS.has(p.role)) { const g = k * (1 + Math.min(0.9, Math.max(0, Math.hypot(dx, dy) / dt - 0.35) * 0.5)); input.lookX += dx * g; input.lookY += dy * g; }
  }
  function up(e: PointerEvent) {
    const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId); if (p.role !== 'move' && p.role !== 'look') b[p.role].classList.remove('dn');
    if (p.role === 'move') endStick(); else if (p.role === 'fire' || p.role === 'fire2') { fires = Math.max(0, fires - 1); if (!fires) input.fire = false; } else if (p.role === 'alt') input.alt = false; else if (p.role === 'jump') input.jump = false;
    else if (p.role === 'swap' && hold) { clearTimeout(hold); hold = 0; if (e.type === 'pointerup') { push('next'); buzz(8); } }
  }
  layer.addEventListener('pointerdown', down); layer.addEventListener('pointermove', move); layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', up);
  // Stops double-tap zoom, and the synthetic mouse events that would otherwise reach core/input and release the trigger.
  const stop = (e: Event) => { if (e.cancelable) e.preventDefault(); }; for (const t of ['touchstart', 'touchmove', 'touchend', 'contextmenu', 'dblclick']) layer.addEventListener(t, stop, { passive: false }); quick.addEventListener('contextmenu', stop);

  function openQuick() {
    quick.replaceChildren(...game.save.builds.map((g, i) => { const e = h('button', `qk ${g.id === game.save.equipped ? 'on' : ''}`, gunImg(g), h('span', '', g.name)); e.type = 'button'; e.onclick = () => { push({ slot: i }); closeQuick(); }; return e; })); quick.hidden = false; quick.querySelector('.on')?.scrollIntoView({ block: 'center' });
  }
  const closeQuick = () => { quick.hidden = true; quick.replaceChildren(); };
  function reset() { ptrs.clear(); fires = 0; clearTimeout(hold); hold = 0; endStick(); input.fire = input.alt = input.jump = false; setAim(false); for (const e of Object.values(b)) e.classList.remove('dn'); closeQuick(); }

  let alt = false, grp = false, low = false, aim = false, mode = '';
  function update(s: HudState) {
    let a = false, m = 0; for (const x of s.ammo) if (x.alt) a = true; else m++;
    if (a !== alt) { alt = a; b.alt.hidden = !a; if (!a) input.alt = false; } if (m > 1 !== grp) { grp = m > 1; b.group.hidden = !grp; } if (s.fireGroup !== mode) { mode = s.fireGroup; grpCap.textContent = mode === 'main' ? 'MAIN' : mode === 'mounted' ? 'REST' : 'ALL'; }
    const r = s.ammo[0], l = !!r && r.cur <= r.max * 0.25 && !s.reloading; if (l !== low) { low = l; b.reload.classList.toggle('need', l); } if (input.aim !== aim) { aim = input.aim; b.aim.classList.toggle('lit', aim); }
  }
  let buzzed = 0; const hit = (kill: boolean) => { const n = performance.now(); if (input.touch && kill && n - buzzed > 70) { buzzed = n; buzz(12); } }, boom = () => { if (input.touch) { buzzed = performance.now() + 120; buzz([28, 20, 40]); } };
  addEventListener('resize', measure); measure();
  return { el, update, reset, measure, hit, boom };
}
