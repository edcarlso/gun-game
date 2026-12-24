import { handQ, rot, X } from '../xf';
import { v3, type Act, type Loc, type P3 } from './act';
import { Mag, rackAction } from './mag';
import type { Style } from './magStyles';
import { work } from './poses';

/** Ten warheads, spun on one finger. His father would have needed both hands and a priest. */
export const JUNIOR: Style[] = [{ name: 'TEN PIN', dur: 3.5, run(a: Act) {
  const m = a.m, port = a.st.portrait, g = new Mag(a), c = a.w.cargo!;
  a.gun(0.24, work(a, port ? 0.02 : 0.01, 0.07, -0.06), [0.2, 0.34, -0.16], { ease: 'outCubic' });
  // The empty one: down, out and over the shoulder.
  const old = g.pull(0.3, 0.5); a.hand('o', 0.66, a.cam('o', [-0.24, 0.02, -0.4], [0.2, 0.7, -0.6], [0.5, 0.8, 0.1]), g.pose, { ease: 'outQuad' }); g.toss(old, 0.66, [-1.6, 1.4, 0.9], [3, 1, 6]);
  // The full one comes up already turning, noses to the sky.
  const tip: P3 = [port ? -0.12 : -0.2, port ? -0.27 : -0.225, port ? -0.68 : -0.56], D = g.make(), finger = (dy = 0): Loc => a.cam('o', [tip[0], tip[1] + dy, tip[2]], [0.05, 1, -0.12], [0.35, 0.1, -1]);
  const at = (dy: number, lean = 0): Loc => ({ space: 'cam', x: new X([tip[0] * m * a.st.kx, tip[1] + dy + 0.185, tip[2] - 0.02], rot(Math.PI / 2 - 0.42 + lean, 0, 0.16 * m)) }), Z: P3 = [0, 0, 1];
  a.below(0.86, 'point', undefined, port ? -0.12 : -0.2); a.put(D, 0.86, at(-0.45)); a.hand('o', 1.1, finger(0.02), 'point', { ease: 'outBack' }); a.put(D, 1.1, at(0.02), { ease: 'outBack', turns: 0.6, axis: Z });
  a.sfx(0.92, 'whoosh', { pitch: 0.8 }).sfx(1.14, 'servo', { gain: 0.35, pitch: 1.5 });
  a.hand('o', 1.42, finger(0), 'point', { ease: 'inOut' }); a.put(D, 1.42, at(0, 0.12), { ease: 'linear', turns: 1.5, axis: Z }); a.hand('o', 1.72, finger(0.015), 'point', { ease: 'inOut' }); a.put(D, 1.72, at(0.015, -0.06), { ease: 'linear', turns: 1.4, axis: Z }); for (const t of [1.2, 1.42, 1.6]) a.sfx(t, 'whoosh', { gain: 0.3, pitch: 1.4 });
  // Flicked up; the hand turns over and catches it under the gun.
  const low = g.grip(g.d * 0.95), seat = (d: number, r = 0): Loc => { const x = g.rest.clone(); x.p.addScaledVector(g.out, d); x.q.multiply(rot(0, 0, r)); return { space: a.g, x }; };
  a.hand('o', 1.8, finger(0.05), 'point', { ease: 'outQuad' }); a.sfx(1.8, 'whoosh', { pitch: 1.1 }); a.hand('o', 2.02, low, g.pose, { ease: 'inOut' }); a.put(D, 2.02, seat(g.d * 0.95), { ease: 'linear', arc: 0.07 }); a.sfx(2.02, 'slap', { gain: 0.6, pitch: 0.8 }); a.bump(2.02, [0, -0.01, 0]);
  a.hand('o', 2.08, low, g.pose); a.put(D, 2.08, seat(g.d * 0.95)); a.hand('o', 2.24, g.grip(), g.pose, { ease: 'inCubic' }); a.put(D, 2.24, seat(0), { ease: 'inCubic' }); g.home(D, 2.24, 1.7); a.sfx(2.24, 'cover_slam', { gain: 0.8, pitch: 0.7 });
  // One turn by hand, to see that they are all there. Then the bolt.
  const side = v3(c.c.x - c.size.x * 0.5 * m, c.c.y, c.c.z), wipe = (y: number, out: number): Loc => ({ space: a.g, x: new X(v3(side.x - out * m, side.y + y, side.z + 0.075), handQ(a.sign('o'), [0.35 * m, 0.3, -0.9], [m, -0.1, 0.1])) });
  a.hand('o', 2.4, wipe(0.03, 0.03), 'flat', { ease: 'outQuad' }); a.hand('o', 2.52, wipe(-0.1, 0.022), 'flat', { ease: 'inQuad' }); a.rig('cylinder', 2.44, 0).rig('cylinder', 2.92, 2, 'outCubic'); a.sfx(2.46, 'cylinder_spin', { pitch: 0.7 });
  rackAction(a, 2.74, 2.9, 2.97); a.sfx(2.97, 'pump', { pitch: 0.55 }); a.handHome('o', 3.28); a.gunHome(3.4, { ease: 'outBack' });
} }];
