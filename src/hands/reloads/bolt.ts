import { Scalar } from '../timeline';
import { v3, type Act } from './act';

/** Right hand on the bolt knob: up, back, forward, down. */
export function workBolt(a: Act, t: number, d: number, open = true, close = true, who?: 'm' | 'o') {
  const w = a.w; if (!w.has('bolt')) return; const s = a.tl.scalar(w, 'bolt'), node = w.rig.bolt!; s.r ??= new Scalar(); const k = w.on('bolt', w.actionHand.p), side = Math.sign(w.actionHand.p.x - (w.box.min.x + w.box.max.x) / 2) || 1, h = who ?? (side * a.m > 0 ? 'm' : 'o'), dir = side * a.m;
  const kind = w.mw.def.id === 'rifle_22' ? 'bolt22' : 'bolt'; // a little bolt, not a bank vault
  const at = () => a.at(h, node, v3(k.x + 0.012 * side, k.y + 0.004, k.z + 0.03), h === 'm' ? [-0.35, -0.25, -0.9] : [0.8, -0.35, -0.5], h === 'm' ? [-0.75 * dir, -0.45, -0.1] : [0, -0.9, 0.4]);
  if (open) { a.hand(h, t, at(), 'tongs'); s.r.add(t, 0).add(t + d * 0.22, 1, 'outQuad'); s.v.add(t + d * 0.18, 0).add(t + d * 0.46, 1, 'outQuad'); a.hand(h, t + d * 0.46, at(), 'tongs'); a.sfx(t + d * 0.1, `${kind}_open`); a.bump(t + d * 0.45, [0, 0, 0.012], [0.03, 0, 0]); }
  if (close) { const u = open ? t + d * 0.54 : t; if (!open) { a.hand(h, u, at(), 'tongs'); s.v.add(u, 1); s.r.add(u, 1); } else { s.v.add(u, 1); s.r.add(u, 1); } s.v.add(u + d * 0.24, 0, 'inQuad'); s.r.add(u + d * 0.24, 1).add(u + d * 0.4, 0, 'inQuad'); a.hand(h, u + d * 0.4, at(), 'tongs'); a.sfx(u + d * 0.26, `${kind}_close`); a.bump(u + d * 0.3, [0, 0, -0.016], [-0.03, 0, 0]); }
}
