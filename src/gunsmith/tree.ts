import { WEAPON_IDS, type PartId } from '../core/catalog';
import type { GameApi, GunBuild, GunNode, PartDef, SocketDef } from '../core/types';
import { getPart } from '../guns';

export const MAX_DEPTH = 5, MAX_GUNS = 24;
export const clone = (n: GunNode): GunNode => JSON.parse(JSON.stringify(n)) as GunNode;
const cut = (path: string): [string, string] => { const i = path.lastIndexOf('/'); return i < 0 ? ['', path] : [path.slice(0, i), path.slice(i + 1)]; };
export const parentPath = (path: string) => cut(path)[0];
export const depthOf = (path: string) => (path ? path.split('/').length : 0);

export function nodeAt(tree: GunNode, path: string): GunNode | undefined {
  let n: GunNode | undefined = tree; if (path) for (const k of path.split('/')) n = n?.kids?.[k]; return n;
}
export function setAt(tree: GunNode, path: string, node: GunNode | null): boolean {
  const [p, k] = cut(path), host = nodeAt(tree, p); if (!host) return false;
  if (node) (host.kids ??= {})[k] = node; else if (host.kids) { delete host.kids[k]; if (!Object.keys(host.kids).length) delete host.kids; }
  return true;
}
export function walk(n: GunNode, fn: (n: GunNode, path: string) => void, path = '') {
  fn(n, path); for (const [k, c] of Object.entries(n.kids ?? {})) walk(c, fn, path ? `${path}/${k}` : k);
}
export const isWeapon = (id: string) => (WEAPON_IDS as readonly string[]).includes(id);
export const gunCount = (t: GunNode) => { let n = 0; walk(t, (x) => { if (isWeapon(x.part)) n++; }); return n; };
export const height = (n: GunNode): number => 1 + Math.max(-1, ...Object.values(n.kids ?? {}).map(height));

const swap = (id: string) => (/left/.test(id) ? id.replace('left', 'right') : id.replace('right', 'left'));
/** Same spot on the other side of the gun, or null on the centre line. */
export const twinPath = (path: string) => { const t = path.split('/').map(swap).join('/'); return t === path ? null : t; };
/** Mirror image of a branch: everything on its left goes to its right. */
export const mirrored = (n: GunNode): GunNode => ({ part: n.part, ...(n.kids ? { kids: Object.fromEntries(Object.entries(n.kids).map(([k, c]) => [swap(k), mirrored(c)])) } : null) });

export const needsPermit = (d: PartDef) => !!d.weapon && !d.underslung;
export type Block = { why: 'locked' | 'permit' | 'depth' | 'count'; id?: string } | null;
/** Why this part cannot go on this socket right now. */
export function blockOf(game: GameApi, tree: GunNode, d: PartDef, path: string): Block {
  if (!game.unlocked(d.id)) return { why: 'locked', id: d.id };
  if (path && needsPermit(d) && !game.unlocked('perk_mount')) return { why: 'permit', id: 'perk_mount' };
  if (depthOf(path) > MAX_DEPTH) return { why: 'depth' };
  const old = nodeAt(tree, path); if (path && d.weapon && gunCount(tree) - (old ? gunCount(old) : 0) >= MAX_GUNS) return { why: 'count' };
  return null;
}
/** Drops or re-homes children that a (new) host has no socket for. */
export function fitTree(n: GunNode, depth = 0): GunNode {
  const d = getPart(n.part), out: GunNode = { part: n.part }, kids: Record<string, GunNode> = {}, late: GunNode[] = []; if (depth >= MAX_DEPTH) return out;
  const ok = (s: SocketDef | undefined, id: PartId) => !!s && !kids[s.id] && getPart(id).fits.includes(s.type);
  for (const [k, c] of Object.entries(n.kids ?? {})) { const s = d.sockets.find((x) => x.id === k); if (ok(s, c.part)) kids[k] = fitTree(c, depth + 1); else late.push(c); }
  for (const c of late) {
    const s = d.sockets.find((x) => ok(x, c.part)); if (s) { kids[s.id] = fitTree(c, depth + 1); continue; }
    // No rail left on the host: split its top rail three ways and carry on.
    const top = kids.top; if (isWeapon(c.part) && top && top.part !== 'mount_t' && d.sockets.some((x) => x.id === 'top')) { kids.top = { part: 'mount_t', kids: { top, right: fitTree(c, depth + 2) } }; continue; }
    const t = kids.top; if (isWeapon(c.part) && t?.part === 'mount_t' && t.kids && !t.kids.left) t.kids.left = fitTree(c, depth + 2);
  }
  if (Object.keys(kids).length) out.kids = kids; return out;
}
export const partsIn = (t: GunNode) => { const s = new Set<PartId>(); walk(t, (n) => s.add(n.part)); return s; };
/** Unlock ids still missing before this tree can be built. */
export function missing(game: GameApi, t: GunNode): string[] {
  const need = new Set<string>(); walk(t, (n, p) => { if (!game.unlocked(n.part)) need.add(n.part); if (p && needsPermit(getPart(n.part)) && !game.unlocked('perk_mount')) need.add('perk_mount'); }); return [...need];
}

export interface Tally { guns: number; sps: number; dmg: number; kg: number; legal: number; noise: number }
export function tally(b: GunBuild, stats: readonly { def: PartDef; stats: NonNullable<PartDef['weapon']>; loudness: number }[]): Tally {
  let kg = 0, sps = 0, dmg = 0, noise = 0, menace = 0;
  walk(b.tree, (n) => { kg += 0.9 * getPart(n.part).weight ** 1.5; });
  for (const w of stats) {
    const s = w.stats, hit = s.damage * s.pellets + (s.splash?.damage ?? 0), r = s.rpm / 60;
    sps += r; if (!w.def.underslung) dmg += hit; noise += (Math.min(r, 12) * 0.6 + s.recoil * 2.2 + s.flash * 1.5) * w.loudness; menace += Math.sqrt(hit) * 0.32 + r * 0.5 + (s.auto ? 5 : 1) + (s.splash ? 14 : 0) + (s.incendiary ? 6 : 0);
  }
  return { guns: stats.length, sps, dmg, kg, legal: 1 - Math.exp(-Math.max(0, menace - 2.2) / 70), noise: 1 - Math.exp(-noise / 60) };
}
const LEGAL = ['Perfectly fine', 'Probably fine', 'Needs a form', 'Needs a lawyer', 'Needs two lawyers', 'Not in this country', 'Not in any country', 'Geneva is calling'];
const NOISE = ['Waving hello', 'Twitching curtains', 'Writing a letter', 'On the phone', 'At the window', 'Putting up a For Sale sign', 'Already moved out', 'What neighbours?'];
const step = (l: string[], v: number) => l[Math.min(l.length - 1, Math.floor(v * l.length))]!;
export const legality = (v: number) => step(LEGAL, v), neighbours = (v: number) => step(NOISE, v);
