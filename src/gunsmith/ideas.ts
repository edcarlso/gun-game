import { ATTACHMENT_IDS, WEAPON_IDS, type PartId } from '../core/catalog';
import type { FinishId, GunNode, PartDef, SocketDef } from '../core/types';
import { pick } from '../core/math';
import { getPart } from '../guns';
import { MAX_DEPTH } from './tree';

type Kids = Record<string, GunNode>;
const n = (part: PartId, kids?: Kids): GunNode => (kids ? { part, kids } : { part });

export interface Preset { id: string; name: string; tagline: string; finish: FinishId; tree: GunNode }
/** Everything here is real hardware. The arrangement is the problem. */
export const PRESETS: Preset[] = [
  { id: 'doormat', name: 'The Welcome Mat', tagline: 'Double barrel, two Uzis. Wipe your feet.', finish: 'stock',
    tree: n('shotgun_db', { left: n('uzi'), right: n('uzi') }) },
  { id: 'committee', name: 'The Committee', tagline: 'Bazooka. Machine gun on top, with a scope, with a laser. Two sniper rifles off the sides. Motion carried.', finish: 'stock',
    tree: n('bazooka', { top: n('lmg_belt', { top: n('scope_sniper', { top: n('laser_red') }) }), left: n('sniper_bolt'), right: n('sniper_bolt') }) },
  { id: 'filibuster', name: 'The Filibuster', tagline: 'Four Tommy guns, stacked. It will not yield the floor.', finish: 'gold',
    tree: n('tommy_gun', { mag: n('mag_drum'), top: n('tommy_gun', { mag: n('mag_drum'), top: n('tommy_gun', { mag: n('mag_drum'), top: n('tommy_gun', { mag: n('mag_drum') }) }) }) }) },
  { id: 'neighbourhood', name: 'Neighbourhood Watch', tagline: 'A minigun with a five-way hub of people who care.', finish: 'arctic',
    tree: n('minigun', { top: n('mount_hydra', { top: n('sniper_50', { top: n('scope_thermal') }), left: n('smg_mp5'), right: n('smg_mp5'), top_left: n('shotgun_auto', { muzzle: n('duckbill') }), top_right: n('shotgun_auto', { muzzle: n('duckbill') }) }) }) },
  { id: 'deuce', name: 'Ma and the Kids', tagline: 'A fifty cal carrying two grenade launchers and a belt of its own opinions.', finish: 'camo',
    tree: n('hmg_50', { top: n('mk19', { top: n('red_dot') }), left: n('launcher_grenade'), right: n('launcher_grenade') }) },
  { id: 'warthog', name: 'Close Air Support', tagline: 'A GAU-8/A Avenger bolted to a bazooka. The aircraft was optional.', finish: 'hazard',
    tree: n('bazooka', { top: n('gau8'), left: n('bazooka'), right: n('bazooka') }) },
  { id: 'housewarming', name: 'Housewarming', tagline: 'Flamethrower first. Everything else is for the leftovers.', finish: 'cherry',
    tree: n('flamethrower', { top: n('recoilless', { top: n('elephant_gun') }), left: n('shotgun_db', { muzzle: n('dragon_breath') }), right: n('shotgun_db', { muzzle: n('dragon_breath') }) }) },
  { id: 'everything', name: 'The Whole Shop', tagline: 'You asked for one of each. Sign here. And here.', finish: 'tiger',
    tree: n('gau8', { top: n('mount_hydra', { top: n('quad_rocket', { top: n('scope_huge', { top: n('laser_green') }) }), left: n('minigun'), right: n('minigun'), top_left: n('mk19'), top_right: n('mk19') }), left: n('hmg_50'), right: n('hmg_50') }) },
  { id: 'crockett', name: 'Mutual Understanding', tagline: 'The 1961 pocket nuke, with an Avenger on it in case that was too subtle.', finish: 'stock',
    tree: n('davy_crockett', { top: n('gau8'), left: n('bazooka'), right: n('bazooka') }) },
];

const A = ['The', 'Big', 'Uncle', 'Aunt', 'Captain', 'Judge', 'Little', 'Saint', 'Professor', 'Doctor', 'Mild', 'Reasonable', 'Discount', 'Cousin'];
const B = ['Overcompensator', 'Apology', 'Paperwork', 'Second Opinion', 'Warranty', 'Refund', 'Consequence', 'Landlord', 'Alibi', 'Deductible', 'Compromise', 'Noise Complaint', 'Diplomat', 'Problem Solver', 'Bad Idea', 'Permit', 'Afterthought', 'Group Project', 'Severance', 'Escalation', 'Misunderstanding', 'Invoice', 'Regret', 'Understatement'];
const WHOLE = ['The Overcompensator', 'Per My Last Email', 'Mutual Agreement', 'Plan B Through Z', 'Some Assembly Required', 'Sorry In Advance', 'Load Bearing', 'Not To Scale', 'Terms And Conditions', 'Open Door Policy', 'Do Not Bend', 'Quiet Diplomacy', 'Inheritance', 'Three Permits Short', 'Bring Your Kid To Work', 'It Came With The House'];
export function funnyName(taken: readonly string[]): string {
  for (let i = 0; i < 40; i++) { const s = i === 0 && !taken.includes(WHOLE[0]!) ? WHOLE[0]! : Math.random() < 0.45 ? pick(WHOLE) : `${pick(A)} ${pick(B)}`; if (!taken.includes(s)) return s; }
  return `Contraption ${taken.length + 1}`;
}

/** How silly a weapon is as a passenger or host. Bigger comes up more often once you own it. */
const heft = (d: PartDef) => 1 + d.weight * 0.5 + (d.weapon?.splash ? 1.5 : 0);
function weighted<T>(l: readonly T[], w: (t: T) => number): T { let r = Math.random() * l.reduce((a, x) => a + w(x), 0); for (const x of l) if ((r -= w(x)) <= 0) return x; return l[l.length - 1]!; }

/** Things that look wrong lying on their side, and the ones worth putting on top of a scope. */
const UPRIGHT = new Set<PartId>(['cup_holder', 'eagle', 'flag_usa', 'apple_pie']), CROWN: PartId[] = ['apple_pie', 'apple_pie', 'eagle', 'flag_usa', 'rubber_duck'];

/** Random contraption out of the parts you own. `level` escalates: more guns, more mounts, less judgement. */
export function stupid(level: number, owned: (id: PartId) => number): GunNode {
  const used = new Map<PartId, number>(), has = (id: PartId, n = 1) => owned(id) - (used.get(id) ?? 0) >= n, take = (id: PartId) => { used.set(id, (used.get(id) ?? 0) + 1); return id; };
  const guns = WEAPON_IDS.filter((id) => has(id)).map(getPart), atts = ATTACHMENT_IDS.filter((id) => has(id)).map(getPart), mounts = () => atts.filter((a) => a.kind === 'mount' && has(a.id)), hosts = guns.filter((g) => !g.underslung);
  let budget = Math.min(14, 1 + level * 2);
  const rails = (d: PartDef) => d.sockets.filter((s) => s.type === 'rail').length;
  const root = weighted(hosts, (g) => heft(g) * (0.5 + rails(g))), tree = n(take(root.id as PartId)), open: { node: GunNode; s: SocketDef; depth: number }[] = [];
  const push = (node: GunNode, depth: number) => { for (const s of getPart(node.part).sockets) if (depth < MAX_DEPTH) open.push({ node, s, depth: depth + 1 }); };
  const put = (o: (typeof open)[number], id: PartId) => { const k = n(take(id)); (o.node.kids ??= {})[o.s.id] = k; push(k, o.depth); return k; };
  push(tree, 0);
  // Guns first, biased toward pairs: a matching set looks deliberate.
  for (let guard = 0; budget > 0 && guard < 200; guard++) {
    const free = open.filter((o) => o.s.type === 'rail' && !o.node.kids?.[o.s.id]); if (!free.length) break;
    const o = weighted(free, (x) => (x.s.face === 'down' ? 0.5 : 2) / x.depth), hub = mounts().length > 0 && o.depth < 4 && budget > 2 && !getPart(o.node.part).id.startsWith('mount') && Math.random() < 0.22 + level * 0.04;
    if (hub) { put(o, weighted(mounts(), (m) => (m.sockets.length > 1 ? m.sockets.length : 0.3)).id); continue; }
    const pool = guns.filter((r) => has(r.id) && (o.s.face === 'down' ? r.underslung || r.weight < 4 : !r.underslung)); if (!pool.length) { open.splice(open.indexOf(o), 1); continue; }
    const g = weighted(pool, (d) => (d.weight > 6 && o.depth > 2 ? 0.3 : heft(d))); put(o, g.id); budget--;
    const twinId = o.s.id.includes('left') ? o.s.id.replace('left', 'right') : o.s.id.replace('right', 'left'), twin = free.find((x) => x !== o && x.node === o.node && x.s.id === twinId);
    if (twin && budget > 0 && has(g.id) && Math.random() < 0.85) { put(twin, g.id); budget--; }
  }
  for (const o of [...open]) {
    if (o.node.kids?.[o.s.id]) continue; const fit = atts.filter((a) => a.kind !== 'mount' && has(a.id) && a.fits.includes(o.s.type) && !(o.s.face !== 'down' && a.kind === 'grip') && !(o.s.face === 'down' && a.kind === 'optic') && !(UPRIGHT.has(a.id) && o.s.face !== 'up')); if (!fit.length) continue;
    if (Math.random() >= (o.s.type === 'rail' ? 0.28 / o.depth : 0.55)) continue;
    // A scope has a rail on top of it. Leaving that empty would be restraint.
    const a = pick(fit).id, k = put(o, a), rail = getPart(a).kind === 'optic' && getPart(a).sockets.find((x) => x.face === 'up'), top = CROWN.filter((id) => has(id)); if (rail && o.s.face === 'up' && top.length && o.depth < MAX_DEPTH && Math.random() < 0.6) put({ node: k, s: rail, depth: o.depth + 1 }, pick(top));
  }
  return tree;
}
