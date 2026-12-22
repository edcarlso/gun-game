import { handQ, rot, X } from '../xf';
import { v3, type Act, type Loc, type P3, type Who } from './act';
import type { Style } from './magStyles';

/** `settle` turns long moves into a hold and a snap. A token arc opts out: nothing here is allowed to be snappy. */
const SLOW = { ease: 'inOut', arc: 1e-5 } as const;

/** The one reload nobody shows off with: both hands, no sudden movements, and a little pat to say sorry. */
export const DAVY: Style[] = [{ name: 'HANDLE WITH CARE', dur: 4.5, run(a: Act) {
  const c = a.w.cargo!, port = a.st.portrait, m = a.m, mouth = v3(0, c.c.y, -0.66);
  // The tube lies across the view in landscape; on a tall screen it points up and the warhead comes down onto it.
  const q = port ? rot(0.62, 0.62 * m, 0) : rot(0.12, 1.02 * m, 0), at = port ? v3(0.085 * m, -0.23, -0.72) : v3(0.2 * m, -0.13, -0.74), G = new X(at.sub(mouth.applyQuaternion(q)), q), inv = G.clone().invert();
  const local = (x: X) => new X().mul(inv, x), dir = (p: P3) => v3(p[0] * m, p[1], p[2]).applyQuaternion(inv.q);
  const seat = (d: number, o: P3 = [0, 0, 0]) => { const x = c.rest.clone(); x.p.z -= d; x.p.add(dir(o)); return x; };
  /** A palm under (or on) the melon: `s` along the tube, `n` = side of the melon it touches, in camera directions. */
  const palm = (h: Who, d: number, s: number, n: P3, gap = 0.004, o: P3 = [0, 0, 0]): Loc => {
    const axis = v3(0, 0, -1).applyQuaternion(q), nn = v3(n[0] * m, n[1], n[2]); nn.addScaledVector(axis, -nn.dot(axis)).normalize(); const p = v3(0, c.c.y, -0.91 - d - s).applyQuaternion(q).add(G.p).addScaledVector(nn, 0.12 + gap).add(v3(o[0] * m, o[1], o[2]));
    const f = v3((h === 'm' ? -0.45 : 0.45) * m, 0.15, -1); f.addScaledVector(nn, -f.dot(nn)).normalize(); return { space: a.g, x: local(new X(p, handQ(a.sign(h), [f.x, f.y, f.z], [-nn.x, -nn.y, -nn.z]))) };
  };
  const nuke = a.prop(a.w.cloneCargo()!), put = (t: number, d: number, o?: P3, k: object = SLOW) => a.put(nuke, t, { space: a.g, x: seat(d, o) }, k);
  const under: P3 = [0, -1, 0.35], carry = (t: number, d: number, o?: P3) => { put(t, d, o); a.hand('o', t, palm('o', d, 0.09, under, 0.004, o), 'palm_big', SLOW); a.hand('m', t, palm('m', d, -0.09, under, 0.004, o), 'palm_big', SLOW); };
  a.tl.gun[a.main].add(0.5, 'cam', G, { ease: 'inOut' }); a.sfx(0.08, 'servo', { gain: 0.3, pitch: 0.7 });
  // Up it comes, breath held, no louder than a cat.
  const low: P3 = [0, port ? -0.6 : -0.46, 0.1]; a.handHome('m', 0.42); carry(0.86, 0.17, low); carry(1.85, 0.17, [0, 0.012, 0]);
  carry(2.2, 0.17, [0.004, 0, 0]); carry(2.42, 0.155);
  // Home, one careful centimetre at a time.
  carry(3.12, 0); a.sfx(2.6, 'rocket_in', { gain: 0.35, pitch: 0.7 }).sfx(3.1, 'mag_in', { gain: 0.6, pitch: 0.6 }); a.bump(3.12, [0, -0.004, 0], [0, 0, 0], 8); a.loaded(3.12); a.hide(nuke, 3.13);
  // Hands off, slowly. Then pat, pat.
  const hover = palm('o', 0, 0.02, [-0.1, 1, 0.45], 0.075), touch = palm('o', 0, 0.02, [-0.1, 1, 0.45], 0.006); a.hand('m', 3.3, palm('m', 0, -0.09, under, 0.06), 'open', SLOW); a.hand('o', 3.26, palm('o', 0, 0.12, [-0.6, -0.8, 0.6], 0.1), 'open', SLOW); a.handHome('m', 3.75);
  a.hand('o', 3.48, hover, 'flat', SLOW); for (const t of [3.62, 3.86]) { a.hand('o', t, touch, 'flat', { ease: 'inOut' }); a.hand('o', t + 0.12, t > 3.7 ? touch : hover, 'flat', { ease: 'inOut' }); a.sfx(t - 0.01, 'slap', { gain: 0.28, pitch: 0.75 }); a.bump(t, [0, -0.004, 0], [0, 0, 0], 9); }
  a.tl.gun[a.main].add(4.0, 'cam', G.clone()); a.handHome('o', 4.4); a.gunHome(4.5, { ease: 'inOut' });
} }];
