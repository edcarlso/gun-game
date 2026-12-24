import type { ExplosionStyle } from '../core/types';
import { rand, TAU } from '../core/math';
import { SPR } from './atlas';
import { col, dir, PARTY, pickHex, spray, SWEET, type Ctx } from './ctx';
import { ST } from './styles';

type P = { x: number; y: number; z: number };
type Boom = (c: Ctx, p: P, R: number) => void;

function ground(c: Ctx, p: P, R: number, scorch = true) {
  if (p.y > R * 0.6 || p.y < -1) return false;
  if (scorch) c.de.add(p.x, 0, p.z, 0, 1, 0, R * 0.42, 14, SPR.scorch, 0.03, 0.026, 0.022, true);
  return true;
}
/** Dust racing outward along the floor. */
function dustRing(c: Ctx, p: P, R: number, n: number, r: number, g: number, b: number, life = 1) {
  for (let i = 0, k = c.n(n); i < k; i++) { const a = (i / k) * TAU + rand(0.3), v = R * rand(2.2, 3.4); c.sp.emit(ST.dust, p.x + Math.cos(a) * R * 0.15, R * 0.05, p.z + Math.sin(a) * R * 0.15, Math.cos(a) * v, R * rand(0.05, 0.3), Math.sin(a) * v, life * rand(0.7, 1.3), R * rand(0.2, 0.32), r, g, b); }
}
function clods(c: Ctx, p: P, R: number, n: number, hex: number, up = 1.2) {
  const k = c.n(n), h = col(hex), fl = c.floor(p.x, p.y, p.z);
  for (let i = 0; i < k; i++) { const d = dir(up), v = Math.sqrt(R) * rand(2.5, 6), s = rand(0.03, 0.09) * Math.min(2, 0.6 + R * 0.12), t = rand(0.6, 1.1); c.so.emit('chunk', p.x + d.x * R * 0.1, p.y + 0.1, p.z + d.z * R * 0.1, d.x * v, Math.abs(d.y) * v, d.z * v, s * rand(0.7, 1.5), s, s, h.r * t, h.g * t, h.b * t, fl, 0, i % 4 === 0 ? 0.7 : 0); }
}

const fuel: Boom = (c, p, R) => {
  const s = c.sp, F = R * 0.46, x = p.x, y = Math.max(p.y, F * 0.35), z = p.z;
  s.emit(ST.flashStar, x, y, z, 0, 0, 0, 0.09, F * 1.7, 1, 0.6, 0.22); s.emit(ST.glow, x, y, z, 0, 0, 0, 0.3, F * 2.6, 1.5, 0.75, 0.25);
  // rolling outer shell, hot core that climbs, black smoke following it up
  spray(s, ST.fireball, c.n(17), x, y, z, F * 1.2, F * 2.7, 0.9, 1.5, F * 0.42, F * 0.62, 1, 1, 1, 0.55);
  for (let i = 0, k = c.n(8); i < k; i++) { const a = rand(TAU), r = F * rand(0.4), t = i / k; s.emit(ST.fireball, x + Math.cos(a) * r, y + F * 0.2, z + Math.sin(a) * r, Math.cos(a) * F * 0.7, F * (1.6 + t * 3), Math.sin(a) * F * 0.7, rand(1.2, 1.9), F * rand(0.42, 0.64), 1, 1, 1, t * 0.16); }
  for (let i = 0, k = c.n(10); i < k; i++) { const a = rand(TAU), t = i / k; s.emit(ST.darkSmoke, x + Math.cos(a) * F * 0.4, y + F * (0.5 + t * 0.9), z + Math.sin(a) * F * 0.4, Math.cos(a) * F * 0.5, F * rand(0.7, 1.5), Math.sin(a) * F * 0.5, rand(1.9, 3.2), F * rand(0.5, 0.8), 1, 1, 1, 0.3 + t * 0.35); }
  spray(s, ST.ember, c.n(26), x, y, z, F * 1.5, F * 4.5, 0.9, 2.3, 0.022, 0.05, 1, 1, 1, 0.8, F * 0.4);
  spray(s, ST.streakFire, c.n(7), x, y, z, 3 + F * 2, 5 + F * 3.4, 0.6, 1.2, F * 0.075, F * 0.11, 1, 1, 1, 1.1);
  if (ground(c, p, R)) { s.emit(ST.ringFlat, x, 0.06, z, 0, 0, 0, 0.38, R * 1.05, 1.5, 0.8, 0.35); dustRing(c, p, R, 14, 0.5, 0.43, 0.36); }
  c.light(x, y + F * 0.5, z, 1, 0.55, 0.2, 30 + R * 13, R * 3.6, 0.7);
};
const propane: Boom = (c, p, R) => {
  const s = c.sp, F = R * 0.44, { x, z } = p, y = Math.max(p.y, F * 0.3);
  s.emit(ST.flashStar, x, y, z, 0, 0, 0, 0.12, F * 1.7, 0.2, 0.5, 1.2); s.emit(ST.glow, x, y, z, 0, 0, 0, 0.22, F * 2.4, 0.2, 0.6, 1.7); s.emit(ST.ring, x, y, z, 0, 0, 0, 0.2, F * 2.1, 0.15, 0.45, 1.3);
  spray(s, ST.fireFast, c.n(20), x, y, z, F * 2, F * 4.4, 0.42, 0.75, F * 0.4, F * 0.58, 1, 1, 1, 0.4, 0, 0.05);
  for (let i = 0, k = c.n(6); i < k; i++) s.emit(ST.fireFast, x + rand(-F, F) * 0.2, y, z + rand(-F, F) * 0.2, 0, F * (2 + i), 0, rand(0.6, 0.95), F * 0.5, 1, 1, 1, 0.05 + i * 0.03);
  spray(s, ST.smoke, c.n(6), x, y + F * 0.7, z, F * 0.4, F, 1, 1.7, F * 0.5, F * 0.75, 0.3, 0.3, 0.32, 0.8, F * 0.4, 0.3);
  spray(s, ST.sparkBig, c.n(18), x, y, z, 6 + F * 3, 10 + F * 6, 0.35, 0.8, 0.02, 0.035, 1, 1, 1, 0.4);
  if (ground(c, p, R)) { s.emit(ST.ringFlat, x, 0.06, z, 0, 0, 0, 0.28, R * 1.1, 0.3, 0.6, 1.3); dustRing(c, p, R, 10, 0.6, 0.55, 0.5, 0.7); }
  c.light(x, y + 0.3, z, 0.6, 0.8, 1, 30 + R * 11, R * 3.4, 0.14); c.light(x, y + F * 0.4, z, 1, 0.7, 0.25, 22 + R * 12, R * 3.2, 0.5);
};
const he: Boom = (c, p, R) => {
  const s = c.sp, F = R * 0.42, { x, z } = p, y = Math.max(p.y, 0.15), low = p.y < R * 0.6;
  s.emit(ST.flashStar, x, y + F * 0.2, z, 0, 0, 0, 0.09, F * 2.3, 1, 0.86, 0.6); s.emit(ST.flashStar, x, y + F * 0.2, z, 0, 0, 0, 0.06, F * 1.3, 1.6, 1.5, 1.3); s.emit(ST.glow, x, y, z, 0, 0, 0, 0.18, F * 3, 1.6, 1.1, 0.6);
  s.emit(ST.ring, x, y, z, 0, 0, 0, 0.13, F * 2.1, 0.55, 0.5, 0.45);
  spray(s, ST.fireFast, c.n(8), x, y + F * 0.15, z, F, F * 2.6, 0.22, 0.42, F * 0.32, F * 0.5, 1, 1, 1, 0.5);
  if (low) for (let i = 0, k = c.n(30); i < k; i++) { // dirt fountain: columns of puffs along steep rays
    const a = (i / k) * TAU * 3, lean = rand(0.1, 0.62), v = F * rand(3, 7.5), t = rand(0.75, 1.15); s.emit(ST.dirt, x, y, z, Math.cos(a) * lean * v, v, Math.sin(a) * lean * v, rand(0.7, 1.25), F * rand(0.13, 0.26), 0.25 * t, 0.17 * t, 0.105 * t, rand(0.05));
  }
  for (let i = 0, k = c.n(16); i < k; i++) { const d = dir(0.7), v = F * rand(0.8, 2); s.emit(ST.smoke, x + d.x * F * 0.2, y + F * 0.25, z + d.z * F * 0.2, d.x * v, d.y * v, d.z * v, rand(1.4, 2.6), F * rand(0.42, 0.66), 0.26, 0.245, 0.23, rand(0.03, 0.16)); }
  spray(s, ST.streakSmoke, c.n(9), x, y, z, 5 + F * 3, 8 + F * 5, 0.7, 1.4, F * 0.07, F * 0.11, 0.42, 0.4, 0.38, 0.9);
  spray(s, ST.sparkBig, c.n(20), x, y, z, 8 + F * 3, 12 + F * 7, 0.25, 0.7, 0.018, 0.034, 1, 1, 1, 0.35);
  if (ground(c, p, R)) { dustRing(c, p, R, 14, 0.52, 0.44, 0.35, 1.1); clods(c, p, R, 14, 0x5a4028); }
  c.light(x, y + F * 0.5, z, 1, 0.78, 0.5, 40 + R * 15, R * 3.6, 0.26);
};
const small: Boom = (c, p, R) => {
  const s = c.sp, F = Math.max(0.2, R * 0.4), { x, z } = p, y = Math.max(p.y, 0.1);
  s.emit(ST.flashStar, x, y, z, 0, 0, 0, 0.08, F * 1.9, 1, 0.8, 0.5); s.emit(ST.glow, x, y, z, 0, 0, 0, 0.15, F * 2.6, 1.5, 0.9, 0.4);
  spray(s, ST.fireFast, c.n(7), x, y, z, F, F * 3, 0.22, 0.45, F * 0.36, F * 0.55, 1, 1, 1, 0.3);
  spray(s, ST.smoke, c.n(6), x, y, z, F * 0.6, F * 1.8, 0.7, 1.4, F * 0.4, F * 0.7, 0.42, 0.41, 0.4, 0.5, F * 0.2, 0.08);
  spray(s, ST.sparkBig, c.n(14), x, y, z, 5, 12, 0.25, 0.6, 0.012, 0.024, 1, 1, 1, 0.3);
  if (ground(c, p, R)) dustRing(c, p, R, 8, 0.52, 0.46, 0.38, 0.6);
  c.light(x, y + 0.3, z, 1, 0.7, 0.35, 30 + R * 14, R * 3.5 + 2, 0.2);
};
const rocket: Boom = (c, p, R) => {
  const s = c.sp, F = Math.max(0.2, R * 0.4), { x, z } = p, y = Math.max(p.y, 0.1);
  s.emit(ST.flashStar, x, y, z, 0, 0, 0, 0.08, F * 1.8, 1, 0.8, 0.5); s.emit(ST.glow, x, y, z, 0, 0, 0, 0.18, F * 2.6, 1.5, 0.9, 0.4); s.emit(ST.ring, x, y, z, 0, 0, 0, 0.14, F * 2, 0.7, 0.45, 0.2);
  spray(s, ST.fireFast, c.n(9), x, y, z, F, F * 3, 0.2, 0.4, F * 0.32, F * 0.5, 1, 1, 1, 0.3); spray(s, ST.smoke, c.n(3), x, y, z, F * 1.2, F * 2.4, 0.3, 0.55, F * 0.2, F * 0.32, 0.42, 0.41, 0.4, 0.8, F * 0.2, 0.06);
  spray(s, ST.sparkBig, c.n(18), x, y, z, 5, 13, 0.25, 0.6, 0.012, 0.026, 1, 1, 1, 0.3); if (ground(c, p, R)) clods(c, p, R, 6, 0x5a4028);
  c.light(x, y + 0.3, z, 1, 0.7, 0.35, 30 + R * 14, R * 3.5 + 2, 0.2);
};
const electric: Boom = (c, p, R) => {
  const s = c.sp, F = R * 0.5, { x, z } = p, y = Math.max(p.y, 0.3);
  s.emit(ST.flashStar, x, y, z, 0, 0, 0, 0.1, F * 1.0, 0.12, 0.4, 1.2); s.emit(ST.glow, x, y, z, 0, 0, 0, 0.45, F * 1.5, 0.1, 0.35, 1.3); s.emit(ST.ring, x, y, z, 0, 0, 0, 0.28, F * 1.6, 0.1, 0.4, 1.3);
  for (let i = 0, k = c.n(44); i < k; i++) { // arcs are motionless stretched sprites; the tiny velocity only encodes length
    const d = dir(0.15), l = F * rand(0.4, 1), t = i < 10 ? 0 : rand(0.8); s.emit(ST.bolt, x + d.x * l, Math.max(0.05, y + d.y * l), z + d.z * l, d.x * l, d.y * l, d.z * l, rand(0.07, 0.19), l * 0.9, 1, 1, 1, t);
  }
  spray(s, ST.sparkBlue, c.n(38), x, y, z, 3, 7 + F * 3, 0.4, 1.1, 0.014, 0.028, 1, 1, 1, 0.5, 0, 0.25); spray(s, ST.spark, c.n(12), x, y, z, 3, 9, 0.4, 0.9, 0.014, 0.024, 1, 1, 1, 0.5, 0, 0.3);
  spray(s, ST.smoke, c.n(6), x, y, z, F * 0.4, F, 1, 1.8, F * 0.3, F * 0.5, 0.2, 0.22, 0.28, 0.8, 0.1, 0.4);
  ground(c, p, R * 0.7); c.light(x, y, z, 0.35, 0.65, 1, 50 + R * 20, R * 3.6, 0.6);
};
const confetti: Boom = (c, p, R) => {
  const s = c.sp, { x, y, z } = p, v = Math.sqrt(R) * 5.5, fl = c.floor(x, y, z);
  s.emit(ST.flashStar, x, y, z, 0, 0, 0, 0.1, R * 0.5, 1, 0.3, 0.75); s.emit(ST.ring, x, y, z, 0, 0, 0, 0.3, R * 0.6, 1.1, 0.25, 0.8);
  for (let i = 0; i < 4; i++) { const h = col(PARTY[i]!); s.emit(ST.smoke, x, y, z, rand(-R, R) * 0.4, rand(R) * 0.5, rand(-R, R) * 0.4, rand(0.7, 1.1), R * 0.2, h.r * 0.6 + 0.35, h.g * 0.6 + 0.35, h.b * 0.6 + 0.35); }
  for (let i = 0, k = c.n(180); i < k; i++) { const d = dir(0.6), h = col(pickHex(PARTY)), u = v * rand(0.35, 1.3), w = rand(0.08, 0.135), strip = i % 7 === 0; c.so.emit('paper', x, y, z, d.x * u, d.y * u + 1, d.z * u, strip ? 0.36 : w, strip ? 0.3 : 0.12, strip ? 0.035 : w * rand(0.6, 1), h.r, h.g, h.b, fl); }
  spray(s, ST.glintFall, c.n(22), x, y, z, v * 0.4, v * 1.1, 0.7, 1.5, 0.05, 0.1, 1.3, 1.1, 0.6, 0.6);
  c.light(x, y, z, 1, 0.6, 0.9, 40, R * 3, 0.2);
};
const candy: Boom = (c, p, R) => {
  const s = c.sp, { x, z } = p, y = Math.max(p.y, 0.2), v = Math.sqrt(R) * 4, fl = c.floor(x, y, z);
  s.emit(ST.flashStar, x, y, z, 0, 0, 0, 0.1, R * 0.7, 1.1, 0.3, 0.8); s.emit(ST.ring, x, y, z, 0, 0, 0, 0.3, R * 0.8, 1.1, 0.25, 0.8);
  for (let i = 0, k = c.n(14); i < k; i++) { const d = dir(0.5), h = col(SWEET[i % SWEET.length]!), u = R * rand(0.6, 1.5); s.emit(ST.dust, x, y, z, d.x * u, d.y * u, d.z * u, rand(0.7, 1.3), R * rand(0.16, 0.26), h.r * 0.75 + 0.25, h.g * 0.75 + 0.25, h.b * 0.75 + 0.25); }
  for (let i = 0, k = c.n(84); i < k; i++) {
    const d = dir(0.8), h = col(pickHex(SWEET)), u = v * rand(0.4, 1.4), t = i % 4; if (t === 0) { const q = rand(0.09, 0.14); c.so.emit('ball', x, y, z, d.x * u, d.y * u, d.z * u, q, q, q, h.r, h.g, h.b, fl); }
    else if (t === 1) c.so.emit('gloss', x, y, z, d.x * u, d.y * u, d.z * u, 0.03, 0.12, 0.03, h.r, h.g, h.b, fl); else { const q = rand(0.16, 0.25); c.so.emit('sweet', x, y, z, d.x * u, d.y * u, d.z * u, q, q, q, h.r, h.g, h.b, fl); }
  }
  spray(s, ST.glintFall, c.n(16), x, y, z, v * 0.5, v, 0.6, 1.2, 0.05, 0.1, 1.2, 1, 1.2, 0.6); c.light(x, y, z, 1, 0.5, 0.85, 40, R * 3, 0.25);
};
const toxic: Boom = (c, p, R) => {
  const s = c.sp, F = R * 0.5, { x, z } = p, y = Math.max(p.y, 0.3);
  s.emit(ST.glow, x, y, z, 0, 0, 0, 0.4, F * 2.2, 0.2, 1.1, 0.04); s.emit(ST.flashStar, x, y, z, 0, 0, 0, 0.08, F * 1.4, 0.25, 0.9, 0.06);
  spray(s, ST.toxic, c.n(22), x, y, z, F * 0.7, F * 2.3, 2, 4.2, F * 0.38, F * 0.6, 1, 1, 1, 0.12);
  for (let i = 0, k = c.n(10); i < k; i++) { const a = rand(TAU); s.emit(ST.toxic, x, 0.25, z, Math.cos(a) * F * 3, 0.2, Math.sin(a) * F * 3, rand(2.4, 4.4), F * 0.36, 0.85, 1, 0.8); }
  spray(s, ST.drop, c.n(26), x, y, z, 3, 7, 0.8, 1.6, 0.03, 0.07, 0.35, 1.5, 0.08, 0.9);
  for (let i = 0, k = c.n(14); i < k; i++) s.emit(ST.bubble, x + rand(-F, F), rand(0.2, F), z + rand(-F, F), 0, rand(0.6), 0, rand(0.8, 2), rand(0.05, 0.14), 0.5, 1.6, 0.3, rand(1.6));
  if (p.y < R * 0.6) for (let i = 0; i < 5; i++) c.de.add(x + rand(-F, F) * 0.9, 0, z + rand(-F, F) * 0.9, 0, 1, 0, F * rand(0.15, 0.4), rand(6, 10), SPR.splat + (i & 1), 0.2, 0.75, 0.03, true);
  c.light(x, y + 0.5, z, 0.35, 1, 0.1, 40 + R * 10, R * 3, 1.2);
};
/** A puffball. All of it is over in a second and most of it stays on the floor: the danger is drawn by the cloud that comes after. */
const spore: Boom = (c, p, R) => {
  const s = c.sp, F = R * 0.5, { x, z } = p, y = Math.max(p.y, 0.25);
  s.emit(ST.glow, x, y, z, 0, 0, 0, 0.22, F * 1.7, 1.1, 0.75, 0.2); s.emit(ST.flashStar, x, y, z, 0, 0, 0, 0.07, F, 1, 0.8, 0.35);
  spray(s, ST.dust, c.n(12), x, y, z, F * 2, F * 5, 0.35, 0.75, F * 0.24, F * 0.4, 0.9, 0.74, 0.34, 0.25); spray(s, ST.crumb, c.n(20), x, y, z, 2.5, 7, 0.6, 1.2, 0.02, 0.05, 0.95, 0.84, 0.6, 0.6); spray(s, ST.drop, c.n(18), x, y, z, 2.5, 6.5, 0.6, 1.2, 0.02, 0.05, 0.6, 0.28, 0.85, 0.7); spray(s, ST.mote, c.n(34), x, y, z, 1, F * 3.4, 1, 2.4, 0.018, 0.04, 1, 0.86, 0.35, 0.7);
  if (p.y < R * 0.6) { s.emit(ST.ringFlat, x, 0.05, z, 0, 0, 0, 0.4, R, 1, 0.75, 0.25); for (let i = 0; i < 3; i++) c.de.add(x + rand(-F, F) * 0.8, 0, z + rand(-F, F) * 0.8, 0, 1, 0, F * rand(0.18, 0.4), rand(4, 7), SPR.splat + (i & 1), 0.42, 0.3, 0.1, true, true, 0.6); }
  c.light(x, y + 0.4, z, 1, 0.75, 0.25, 26, R * 2.6, 0.3);
};
/** A snowman, all at once. No flash and no fire: one soft white ball that comes out quickly, thinks about it and settles. */
const powder: Boom = (c, p, R) => {
  const s = c.sp, F = R * 0.5, { x, z } = p, y = Math.max(p.y, 0.3), fl = c.floor(x, y, z);
  spray(s, ST.powder, c.n(20), x, y, z, F * 1.6, F * 5, 0.9, 1.7, F * 0.36, F * 0.6, 1.05, 1.08, 1.14, 0.35, F * 0.3); spray(s, ST.powder, c.n(8), x, y + F * 0.4, z, F * 0.3, F * 1.4, 1.3, 2.2, F * 0.5, F * 0.75, 0.98, 1.02, 1.1, 0.6, F * 0.3);
  if (p.y - fl < R * 1.2) { for (let i = 0, k = c.n(12); i < k; i++) { const a = (i / k) * TAU + rand(0.3), v = R * rand(1.8, 3); s.emit(ST.powder, x + Math.cos(a) * F * 0.3, fl + 0.12, z + Math.sin(a) * F * 0.3, Math.cos(a) * v, rand(0.1, 0.5), Math.sin(a) * v, rand(0.8, 1.5), F * rand(0.24, 0.4), 1, 1.04, 1.12); } if (fl === 0) for (let i = 0; i < 5; i++) c.de.add(x + rand(-F, F) * 0.8, 0, z + rand(-F, F) * 0.8, 0, 1, 0, F * rand(0.35, 0.8), rand(9, 14), SPR.splat + (i & 1), 0.86, 0.91, 1, true, true, 0.9); }
  for (let i = 0, k = c.n(26); i < k; i++) { const d = dir(0.7), v = Math.sqrt(R) * rand(1.5, 4.5), q = rand(0.05, 0.16); c.so.emit('chunk', x + d.x * F * 0.4, y + d.y * F * 0.5, z + d.z * F * 0.4, d.x * v, d.y * v + 1, d.z * v, q, q * 0.8, q, 1.1, 1.15, 1.25, fl); }
  spray(s, ST.flake, c.n(46), x, y, z, 1, F * 6, 1.2, 2.8, 0.014, 0.03, 1.2, 1.25, 1.35, 0.6, F * 0.3);
};
const water: Boom = (c, p, R) => {
  const s = c.sp, F = R * 0.5, { x, z } = p, y = Math.max(p.y, 0.15);
  for (let i = 0; i < 3; i++) s.emit(ST.splash, x, y + F * 0.25, z, 0, F * 0.8, 0, rand(0.2, 0.32), F * (0.6 + i * 0.18), 0.6, 0.88, 1.1, i * 0.04);
  for (let i = 0, k = c.n(15); i < k; i++) { const a = (i / k) * TAU, l = rand(0.12, 0.55), v = Math.sqrt(R) * rand(2.6, 4.6); s.emit(ST.waterJet, x, y, z, Math.cos(a) * l * v, v, Math.sin(a) * l * v, rand(0.6, 0.85), F * rand(0.05, 0.085), 0.7, 0.92, 1.12); }
  spray(s, ST.mist, c.n(14), x, y, z, F * 1.2, F * 3, 0.6, 1.3, F * 0.35, F * 0.6, 0.85, 0.95, 1.05, 0.6);
  for (let i = 0, k = c.n(70); i < k; i++) { const d = dir(1), v = Math.sqrt(R) * rand(1.8, 5); s.emit(ST.drop, x, y, z, d.x * v, Math.abs(d.y) * v * 1.3, d.z * v, rand(0.8, 1.7), rand(0.02, 0.05) * (1 + R * 0.12), 0.4, 0.75, 1.1); }
  if (p.y < R * 0.6) { s.emit(ST.ringFlat, x, 0.05, z, 0, 0, 0, 0.5, R * 0.9, 0.35, 0.5, 0.6); for (let i = 0; i < 4; i++) c.de.add(x + rand(-F, F) * 0.8, 0, z + rand(-F, F) * 0.8, 0, 1, 0, F * rand(0.25, 0.5), rand(4, 7), SPR.splat + (i & 1), 0.03, 0.045, 0.06, true, true, 0.4); }
};

const SMILE: number[] = []; const HEART: number[] = [];
for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; SMILE.push(Math.cos(a), Math.sin(a)); }
for (let i = 0; i < 9; i++) { const a = Math.PI * (1.16 + (i / 8) * 0.68); SMILE.push(Math.cos(a) * 0.62, Math.sin(a) * 0.62 + 0.04); }
for (const e of [-0.34, 0.34]) for (let i = 0; i < 4; i++) SMILE.push(e, 0.2 + i * 0.08);
for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; HEART.push(Math.sin(a) ** 3 * 1.05, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15 + 0.12); }
const FW = [0xff2a3c, 0x2ab4ff, 0x3dff5a, 0xffb020, 0xd040ff, 0xff4fb0, 0x40ffe0] as const;
let fwShape = Math.floor(Math.random() * 6);
const firework: Boom = (c, p, R) => {
  const s = c.sp, { x, y, z } = p, v = R * 1.75, a = col(pickHex(FW)), b = col(pickHex(FW)), sz = Math.max(0.05, R * 0.03), T = 1.25;
  // Cycling rather than rolling dice: a volley always shows off the whole set.
  const shape = (fwShape = (fwShape + 1) % 6), pic = shape === 3 ? HEART : shape === 5 ? SMILE : null;
  s.emit(ST.flashStar, x, y, z, 0, 0, 0, 0.1, R * 0.32, a.r + 0.08, a.g + 0.08, a.b + 0.08); s.emit(ST.glow, x, y, z, 0, 0, 0, 0.6, R * 0.9, a.r * 0.8, a.g * 0.8, a.b * 0.8);
  if (pic) { const h = shape === 5 ? col(0xffc81e) : col(0xff2a55); for (let i = 0; i < pic.length; i += 2) { const u = pic[i]! * v * 1.25, w = pic[i + 1]! * v * 1.25; s.emit(ST.drawn, x, y, z, c.right.x * u + c.up.x * w, c.right.y * u + c.up.y * w, c.right.z * u + c.up.z * w, T + rand(0.35), sz * 1.25, h.r + 0.04, h.g + 0.04, h.b + 0.04); } }
  else if (shape === 2) { // tilted ring round a small ball
    const tilt = rand(-0.5, 0.5), k = c.n(44); for (let i = 0; i < k; i++) { const q = (i / k) * TAU, u = Math.cos(q) * v * 1.25, w = Math.sin(q) * v * 0.55; s.emit(ST.shell, x, y, z, c.right.x * u + c.up.x * w * tilt, w * 0.6 + u * tilt, c.right.z * u - c.right.x * w, T + rand(0.2), sz, a.r, a.g, a.b); }
    spray(s, ST.shellCrackle, c.n(26), x, y, z, v * 0.5, v * 0.55, 0.9, 1.3, sz * 0.8, sz, b.r, b.g, b.b);
  } else if (shape === 1) spray(s, ST.willow, c.n(56), x, y, z, v * 0.55, v * 0.85, 1.7, 2.5, sz * 0.8, sz * 1.1, 1, 0.8, 0.5, 0.2);
  else { spray(s, shape === 4 ? ST.shellCrackle : ST.shell, c.n(62), x, y, z, v * 0.94, v * 1.02, T, T + 0.3, sz * 0.9, sz * 1.15, a.r, a.g, a.b); spray(s, ST.shell, c.n(26), x, y, z, v * 0.5, v * 0.55, T * 0.7, T, sz * 0.8, sz, b.r, b.g, b.b); }
  spray(s, ST.smoke, c.n(4), x, y, z, R * 0.1, R * 0.3, 1, 1.8, R * 0.14, R * 0.2, 0.3, 0.3, 0.33); c.light(x, y, z, a.r, a.g, a.b, 60 + R * 12, R * 4, 0.7);
};
const nuke: Boom = (c, p, R) => c.nukes.detonate(c, p, R);
const nukelet: Boom = (c, p, R) => c.lets.pop(c, p, R);

export const BOOM_FX: Record<ExplosionStyle, Boom> = { fuel, propane, he, small, electric, confetti, candy, toxic, water, firework, nuke, nukelet, rocket, spore, powder };
