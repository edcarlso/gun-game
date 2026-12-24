import type { GunInfo, WInfo } from '../gunInfo';
import { Timeline, type Track } from '../timeline';
import { clamp } from '../../core/math';
import { Act, type Stage } from './act';
import { TWIN_ANY, TWIN_FUEL, TWIN_MAG, type TwinStyle } from './akimboStyles';
import { DAVY } from './davy';
import { JUNIOR } from './junior';
import { BELT, FUEL, GATLING, GRENADES, HMG, MK19, QUAD, RECOILLESS, ROCKET, TOMMY, TUBE_JOB } from './heavyStyles';
import { BOLT_MAG, DRUM_SOLO, inGrip, PISTOL, RIFLE, type Style } from './magStyles';
import { octopus } from './octopus';
import { BOLT, BREAK, LEVER, REVOLVER, SHELLS } from './tubeStyles';

/** Test hook: force a style by name. */
export const debugStyle = { force: '' };

/** Every style that suits this weapon. */
export function stylesFor(a: Act): Style[] {
  const w = a.w, id = w.mw.def.id; let l: Style[];
  if (w.mw.def.underslung) l = [TUBE_JOB]; else if (id === 'tommy_gun') l = TOMMY; else if (id === 'hmg_50') l = HMG; else if (id === 'mk19') l = MK19; else if (id === 'gau8' || id === 'minigun') l = GATLING; else if (id === 'recoilless') l = RECOILLESS; else if (id === 'quad_rocket') l = QUAD; else if (id === 'davy_crockett') l = DAVY; else if (id === 'davy_junior') l = JUNIOR;
  else switch (w.type) {
    case 'revolver': l = REVOLVER; break; case 'shells': l = w.has('mag') ? RIFLE : SHELLS; break; case 'lever': l = [...LEVER, ...SHELLS]; break; case 'break': l = BREAK; break; case 'bolt': l = [...BOLT_MAG, ...BOLT]; break;
    case 'belt': l = BELT; break; case 'rocket': l = ROCKET; break; case 'grenade_cyl': l = GRENADES; break; case 'fuel': l = FUEL; break; case 'drum': l = w.has('barrels') ? GATLING : [DRUM_SOLO, ...RIFLE]; break; default: l = inGrip(a) ? PISTOL : RIFLE;
  }
  l = l.filter((s) => !s.ok || s.ok(a)); return l.length ? l : [PISTOL[0]!];
}
export const twinStylesFor = (a: Act): TwinStyle[] => a.w.type === 'fuel' && a.w.has('mag') ? TWIN_FUEL : [...TWIN_MAG, ...(a.w.has('mag') && a.w.type !== 'belt' ? [] : TWIN_ANY)].filter((s) => !s.ok || s.ok(a));
function choose<T extends { name: string }>(l: T[], key: string, st: Stage): T { const f = l.find((s) => s.name === debugStyle.force); if (f) return f; const o = l.length > 1 ? l.filter((s) => s.name !== st.last[key]) : l, s = o[Math.floor(Math.random() * o.length)]!; st.last[key] = s.name; return s; }

export function buildReload(st: Stage, infos: [GunInfo | null, GunInfo | null], weapons: number[], speed: number, load: (i: number) => void): Timeline {
  const [R, L] = infos as [GunInfo, GunInfo | null], tl = new Timeline('reload', st.play), rest = weapons.filter((i) => i > 0 && R.w[i]), hero = weapons.includes(0) ? 0 : rest.length === 1 && R.w[rest[0]!]!.mw.def.underslung ? rest.shift()! : -1;
  const act = (g: GunInfo, main: 'right' | 'left', w: WInfo) => new Act(tl, st, g, main, load, w), r0 = act(R, 'right', R.w[Math.max(0, hero)]!), rt = hero >= 0 ? R.w[hero]!.mw.stats.reloadTime : 0.4;
  let end: number, real: number;
  if (hero >= 0) {
    let dur: number;
    if (L) { const s = hero === 0 ? choose(twinStylesFor(r0), 'twin', st) : TWIN_ANY[0]!; s.run(r0, act(L, 'left', L.w[hero]!)); tl.name = s.name; dur = s.dur; } else { const s = choose(stylesFor(r0), r0.w.type, st); s.run(r0); tl.name = s.name; dur = s.dur; }
    end = dur; real = clamp(dur, rt * 0.85, rt * 1.3) / speed;
  } else { end = 0.24; real = 0.24 / speed; }
  tl.rate = end / real;
  if (rest.length) {
    const cap = Math.min(5, Math.max(real * 1.2, 0.6) + 0.25 * rest.length), each = Math.min(0.25, Math.max(0.05, (cap - real) / (rest.length + 0.6))) * tl.rate; const s = end;
    end = octopus(r0, R, rest, s, each); if (L) octopus(act(L, 'left', L.w[0]!), L, rest, s + each * 0.4, each); tl.name = rest.length > 1 || hero < 0 ? 'OCTOPUS MODE' : tl.name + ' + ONE'; if (L) end += each * 0.4;
  }
  tl.dur = end; startKeys(tl, infos); return tl;
}
/** Every used track begins at the live pose. */
export function startKeys(tl: Timeline, infos: [GunInfo | null, GunInfo | null]) {
  (['right', 'left'] as const).forEach((h, i) => { const a = new Act(tl, null as never, infos[0]!, h, () => {}); if (infos[i] && tl.gun[h].keys.length && tl.gun[h].keys[0]!.t > 0) a.gunHome(0); if (tl.hand[h].keys.length && tl.hand[h].keys[0]!.t > 0) a.handHome('m', 0); settle(tl.gun[h], 0.27); settle(tl.hand[h], 0.3); });
}
/** Moves are quick and poses are held: long gaps become a hold followed by a snappy move. */
function settle(tr: Track, max: number) {
  const ks = tr.keys; for (let i = ks.length - 1; i > 0; i--) { const a = ks[i - 1]!, b = ks[i]!; if (b.t - a.t > max * 1.25 && !b.turns && !b.arc && !a.vel && !a.hide) ks.splice(i, 0, { t: b.t - max, space: a.space, x: a.x, pose: a.pose }); }
}
