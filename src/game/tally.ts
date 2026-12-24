import type { Prop, PropDef, Tally } from '../core/types';

/** What a sign on the wall counts as: a hit. */ export const SCENERY = { alive: true, def: { extra: true, counts: false } as PropDef };

/** A quarter of a second of shooting, whatever was firing. One hit makes it a good one. */
export interface Beat { good: boolean; t: number; /** The phone pulled the trigger by itself. */ auto: boolean; /** Not counted after all. */ void: boolean }
const BEAT = 0.25;

/** How he is doing, apart from the money. Beats are counted, not bullets, so a minigun and a bolt action can be compared. Gunner and Projectiles report here; Game sets `rule` and `auto` and adds the rest. */
export class Beats implements Tally {
  beats = 0; good = 0; soft = 0; air = 0; hurt = 0; combo = 0; fired: string[] = []; fewest = 0;
  /** What counts as a hit: anything that breaks, only what fights back (furniture is a miss), or nobody is counting. */ rule: 'all' | 'foes' | 'off' = 'all';
  /** Auto-fire is doing the shooting: if it shoots at the furniture in a fight, that is not his fault. */ auto = false;
  private beat: Beat | null = null;
  /** A round leaves `weapon`, on a build with `guns` of them. Keep the beat and hand it to `touch` when the round gets somewhere. `now` is game time, or slow motion would change the number. */
  shot(now: number, weapon: string, guns: number): Beat | null {
    if (!this.fired.includes(weapon)) this.fired.push(weapon); this.fewest = this.fewest ? Math.min(this.fewest, guns) : guns; if (this.rule === 'off') return (this.beat = null);
    if (!this.beat || now - this.beat.t >= BEAT || now < this.beat.t) { this.beat = { good: false, t: now, auto: this.auto, void: false }; this.beats++; } return this.beat;
  }
  hit(b: Beat | null) { if (!b || b.good) return; b.good = true; this.good++; if (b.void) { b.void = false; this.beats++; } }
  /** It got to `p`. `bit`: it did something to it. Anything that fights back only has to be touched: plate says no a lot, and that was still a hit. */
  touch(b: Beat | null, p: Pick<Prop, 'def' | 'alive'>, bit: boolean) { if (!b || b.good) return; if ((p.def.festive || (p.def.shy && p.alive)) && this.rule === 'all') { this.skip(b); return; } if (p.def.bot) this.hit(b); else if (this.rule === 'all') { if (bit && (p.def.counts !== false || p.def.extra)) this.hit(b); } else if (b.auto) this.skip(b); }
  /** It went through a mushroom, whatever anybody is counting. */ graze(b: Beat | null) { if (b && !b.good) this.skip(b); }
  /** Neither a hit nor a miss, unless something else comes of it. */ private skip(b: Beat) { if (!b.void) { b.void = true; this.beats--; } }
  save(): Tally { const { beats, good, soft, air, hurt, combo, fired, fewest } = this; return { beats, good, soft, air, hurt, combo, fired: [...fired], fewest }; }
  /** Go on from there, or from nothing. */
  load(t?: Tally | null) { this.beat = null; Object.assign(this, { beats: 0, good: 0, soft: 0, air: 0, hurt: 0, combo: 0, fewest: 0, ...t, fired: [...(t?.fired ?? [])] }); }
}
