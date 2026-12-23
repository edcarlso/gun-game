import { ACT_ONE, ACT_THREE, ACT_TWO, PRICES, type Act, type LevelId, type WeaponId } from './catalog';
import type { MedalKey, Tally } from './types';

/** Three per place and act, each on its own key. The number is what its key counts: percent, kills, damage, seconds, guns, dollars. */
export interface MedalDef { key: MedalKey; text: string; n?: number; /** `gun`: any of these and nothing else. */ guns?: readonly WeaponId[]; /** Act one: stars it takes on top, one unless it says more. Left out: every wave has to be beaten. */ stars?: number; /** Says nothing yet, because the text would give something away. `judge` keeps quiet as well. */ hush?: boolean }
/** The rest of what a judge needs to know. */
export interface MedalRun { stars: number; cleared: boolean; /** What was on the clock when the third star came, for good; until then what is on it now. Null: no clock. */ timeLeft: number | null; /** Nothing more is going to happen. */ over: boolean }
/** `won` only when `over`; `lost`: not in this run any more. */
export interface Verdict { won: boolean; lost: boolean; now: string }

type Row = readonly [MedalDef, MedalDef, MedalDef];
const only = (text: string, ...guns: WeaponId[]) => (stars?: number): MedalDef => ({ key: 'gun', text: `${text} ONLY`, guns, stars });
const NINE = only('9MM', 'pistol_9mm'), PUMP = only('PUMP SHOTGUN', 'shotgun_pump'), REVOLVER = only('REVOLVER', 'revolver_357'), UZI = only('UZI', 'uzi'), LEVER = only('LEVER ACTION', 'lever_action'), PISTOLS = only('PISTOLS', 'pistol_9mm', 'revolver_357', 'hand_cannon'), SHOTGUNS = only('SHOTGUNS', 'shotgun_pump', 'shotgun_db', 'shotgun_auto'), SCOPED = only('SNIPER RIFLES', 'sniper_bolt', 'sniper_50'), HUNTING = only('HUNTING RIFLES', 'rifle_22', 'lever_action', 'sniper_bolt', 'elephant_gun');
const CHEAP: MedalDef = { key: 'cheap', text: 'NOTHING OVER $10,000', n: 10000 }, monster = (stars?: number): MedalDef => ({ key: 'many', text: 'MONSTER ONLY', n: 4, stars });
const aim = (n: number): MedalDef => ({ key: 'aim', text: `AIM ${n}%`, n }), soft = (n: number): MedalDef => ({ key: 'soft', text: `${n} WEAK SPOTS`, n }), air = (n: number): MedalDef => ({ key: 'air', text: `${n} IN MID-AIR`, n }), combo = (n: number): MedalDef => ({ key: 'combo', text: `COMBO ${n}`, n }), clock = (n: number): MedalDef => ({ key: 'clock', text: `${n} SECONDS LEFT`, n });
const under = (n: number): MedalDef => ({ key: 'hurt', text: n > 1 ? `UNDER ${n} DAMAGE` : 'NO DAMAGE', n });

/** Set by watching a scripted player with a steady hand: the counts are what it managed without trying for them, or a little less. Nobody has tried them on a phone. Seconds left are out of `clockOf`: gas station needs 19 to 29, fireworks 10, depot 50, everything store 44 to 50 with four rockets and more than there is with one bazooka, refinery 52. Move a number whenever it turns out to be wrong: what is won is saved by key. Never swap a key for another, or somebody's medal is for something else. */
const ONE: Partial<Record<LevelId, Row>> = {
  backyard: [NINE(2), aim(70), combo(15)],
  china_shop: [PUMP(2), aim(80), combo(40)],
  gas_station: [REVOLVER(3), air(1), clock(35)], // it helps you
  pinata_shop: [NINE(2), aim(80), combo(45)],
  museum: [UZI(), aim(75), combo(50)],
  army_depot: [CHEAP, combo(35), clock(15)],
  aquarium: [SHOTGUNS(2), aim(85), combo(60)],
  mayan_ruins: [REVOLVER(2), aim(75), combo(45)],
  fireworks_factory: [NINE(3), combo(30), clock(60)], // all of it is on fire in ten seconds, whoever you are
  balloon_factory: [PISTOLS(2), air(4), combo(60)],
  great_wall: [SCOPED(), aim(75), clock(10)],
  everything_store: [monster(2), combo(50), clock(10)],
  amusement_park: [SHOTGUNS(2), air(4), combo(50)],
  oil_refinery: [LEVER(), aim(75), clock(10)],
  downtown: [CHEAP, aim(65), under(150)],
};
const TWO: Partial<Record<LevelId, Row>> = {
  backyard: [NINE(), soft(12), under(1)],
  china_shop: [PUMP(), aim(65), under(50)],
  gas_station: [REVOLVER(), soft(15), under(75)],
  pinata_shop: [UZI(), soft(13), under(75)],
  museum: [LEVER(), aim(70), under(125)],
  army_depot: [CHEAP, soft(25), aim(65)],
  aquarium: [SHOTGUNS(), aim(70), under(75)],
  mayan_ruins: [UZI(), soft(18), aim(70)],
  fireworks_factory: [NINE(), soft(12), under(150)],
  balloon_factory: [PISTOLS(), soft(25), aim(70)],
  great_wall: [HUNTING(), aim(70), under(100)],
  everything_store: [CHEAP, soft(20), under(150)],
  amusement_park: [SHOTGUNS(), soft(22), aim(70)],
  oil_refinery: [LEVER(), aim(70), under(200)],
  mars: [monster(), soft(35), aim(75)],
};
const THREE: Partial<Record<LevelId, Row>> = {
  backyard: [NINE(), soft(30), under(1)],
  china_shop: [PUMP(), air(2), under(50)],
  gas_station: [REVOLVER(), soft(40), aim(70)],
  pinata_shop: [UZI(), air(2), under(75)],
  museum: [LEVER(), aim(70), under(75)],
  army_depot: [monster(), soft(55), air(1)],
  aquarium: [SHOTGUNS(), aim(75), under(75)],
  mayan_ruins: [PUMP(), air(2), under(75)],
  fireworks_factory: [NINE(), soft(25), under(75)],
  balloon_factory: [PISTOLS(), air(2), under(75)],
  great_wall: [HUNTING(), air(2), aim(70)],
  everything_store: [CHEAP, soft(45), under(100)],
  amusement_park: [UZI(), air(3), under(100)],
  oil_refinery: [LEVER(), aim(70), soft(40)],
  downtown: [monster(), soft(45), under(150)],
};
const PLACES = { 1: ACT_ONE, 2: ACT_TWO, 3: ACT_THREE } as const, ROWS = { 1: ONE, 2: TWO, 3: THREE } as const;
/** Downtown has no clock and no stars to speak of: it has to be finished, and until he has seen how, one of its medals is nobody's business. */
const dress = (act: Act, level: LevelId, met: boolean) => (m: MedalDef): MedalDef => {
  if (act !== 1) return m; if (level === 'downtown') return m.key === 'hurt' && !met ? { ...m, hush: true, text: '??? Ask again later.' } : m;
  const stars = m.stars ?? 1; return { ...m, stars, text: stars > 1 ? `${m.text}, ${stars} STARS` : m.text };
};
/** The number of a place in its act, from 1. 0: not in it. */
export const placeOf = (act: Act, level: LevelId) => PLACES[act].indexOf(level) + 1;
/** What there is to be had here. `met`: `save.invasion.seen`. Without it nothing is given away. */
export const medalsFor = (act: Act, level: LevelId, met = false): readonly MedalDef[] => (ROWS[act][level] ?? []).map(dress(act, level, met));

/** Quarter seconds of shooting before a percentage means anything. */
export const MIN_BEATS = 20;
/** 0..1, or null when he has hardly fired. */
export const accuracyOf = (t: Tally) => (t.beats < MIN_BEATS ? null : t.good / t.beats);
const priceOf = (id: string) => PRICES[id as WeaponId] ?? Infinity;
/** The medal's own line, never mind the place. `ok` may still change unless `lost`. */
function line(m: MedalDef, t: Tally, run: MedalRun): { ok: boolean; lost: boolean; now: string } {
  const n = m.n ?? 0, count = (v: number, what = '') => ({ ok: v >= n, lost: false, now: `${v}${what}` });
  switch (m.key) {
    case 'gun': case 'cheap': case 'many': {
      if (!t.fired.length) return { ok: false, lost: false, now: 'not a shot yet' };
      const ok = m.key === 'many' ? t.fewest >= n : t.fired.every((id) => (m.key === 'gun' ? !!m.guns?.includes(id as WeaponId) : priceOf(id) <= n));
      return { ok, lost: !ok, now: ok ? (run.over ? 'nothing else' : 'so far, so good') : m.key === 'many' ? (t.fewest > 1 ? `one had only ${t.fewest} on it` : 'one was just a gun') : m.key === 'cheap' ? 'one cost more' : 'something else went off' };
    }
    case 'aim': { const a = accuracyOf(t); return a === null ? { ok: false, lost: false, now: 'not enough shots' } : { ok: t.good * 100 >= n * t.beats, lost: false, now: `${Math.floor((t.good * 100) / t.beats)}%` }; }
    case 'soft': return count(t.soft);
    case 'air': return count(t.air);
    case 'combo': return count(t.combo);
    case 'hurt': { const ok = t.hurt < n; return { ok, lost: !ok, now: t.hurt > 0 ? `${ok ? Math.floor(t.hurt) : Math.ceil(t.hurt)}${run.over ? '' : ' so far'}` : run.over ? 'none' : 'none so far' }; }
    case 'clock': { const s = run.timeLeft, ok = run.stars >= 3 && s !== null && s >= n; return { ok, lost: s === null || s < n, now: s === null ? 'no clock' : run.stars >= 3 ? `${Math.floor(s)} s` : run.over ? 'not enough wrecked' : `${Math.floor(s)} s, needs 3 stars` }; }
  }
}
export function judge(m: MedalDef, t: Tally, run: MedalRun): Verdict {
  const l = line(m, t, run), gate = m.stars === undefined ? run.cleared : run.stars >= m.stars, won = run.over && l.ok && gate; if (m.hush) return { won, lost: false, now: '' };
  return { won, lost: l.lost || (run.over && !won), now: run.over && l.ok && !gate ? `${l.now}, but ${m.stars === undefined ? 'not finished' : run.stars ? `only ${run.stars} star${run.stars > 1 ? 's' : ''}` : 'no star'}` : l.now };
}
/** Each, once. `n` is the RUNG of the place, not its number in the act: that moves when somebody puts a place in between. */
export const medalPay = (act: Act, n: number) => (act === 1 ? 250 * n : (act === 2 ? 1500 : 2500) + 250 * (n - 1));
const KEYS: Record<MedalKey, 1> = { gun: 1, cheap: 1, many: 1, aim: 1, soft: 1, air: 1, hurt: 1, clock: 1, combo: 1 };
/** Keeps what is a medal, once each. Undefined when there is nothing left to keep. */
export const soundMedals = (v: unknown): MedalKey[] | undefined => { const k = Array.isArray(v) ? [...new Set(v.filter((x): x is MedalKey => typeof x === 'string' && Object.hasOwn(KEYS, x)))] : []; return k.length ? k : undefined; };
/** The same for the sums in a checkpoint. Undefined: no medals from there. */
export const soundTally = (v: unknown): Tally | undefined => {
  const t = v as Tally; if (!t || typeof t !== 'object' || ![t.beats, t.good, t.soft, t.air, t.hurt, t.combo, t.fewest].every((n) => Number.isFinite(n) && n >= 0) || t.good > t.beats || !Array.isArray(t.fired) || !t.fired.every((x) => typeof x === 'string')) return;
  const { beats, good, soft, air, hurt, combo, fired, fewest } = t; return { beats, good, soft, air, hurt, combo, fired, fewest }; // and nothing else: it gets poured into Beats
};
