import * as THREE from 'three';
import type { FxHandle, LevelBuilder, Prop, WorldApi } from '../../core/types';
import { rand } from '../../core/math';
import { boom, v3 } from '../boom/kit';

/** Smoke by day, one colour a tower. Act two's is off, act three's is alive. */
const SMOKE = [[0xe2452f, 0xf0b429, 0xf6f2e8], [0x9a5cff, 0x7dff5a, 0xb78bff], [0xffc24a, 0x46c8b4, 0xffd98a]], FLAME = [0xffa030, 0xb07cff, 0x58f0d8];
/** Seconds: near tower to near tower, top to the first far one, from there on, and how long nobody says anything. */
const HOP = 1.3, OUT = 1, STEP = 0.7, HUSH = 1.5;
interface Tower { at: THREE.Vector3; near: boolean; prop: Prop | null; lit: boolean; fire: FxHandle | null; glow: THREE.Mesh; puff: number }
/** Sound takes its time over a valley. Not all of it: this is a game with a clock. */
const late = (w: WorldApi, p: THREE.Vector3) => Math.min(0.9, p.distanceTo(w.playerPos) / 480);

/** PASS IT ON. Eight beacons, one message, and a rain cover somebody forgot. One per level. */
class Relay {
  readonly towers = new Map<number, Tower>(); cover: Prop | null = null; /** The message is at the top, under a lid. */ stuck = false; /** It went out / it was answered. */ sent = false; done = false; readonly act: number;
  private mat: THREE.Material;
  constructor(readonly w: WorldApi) { this.act = ((w as WorldApi & { act?: number }).act ?? 1) - 1; this.mat = w.own(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide })); (w as LevelBuilder).tick((dt) => this.smoke(dt)); }
  add(n: number, prop: Prop | null, at: THREE.Vector3) { const near = n < 4, glow = flame(this.w, this.mat, FLAME[this.act]!, near ? 1.15 : 3.4 + (n - 4) * 1.1); glow.position.copy(at); glow.visible = false; this.towers.set(n, { at, near, prop, lit: false, fire: null, glow, puff: 0 }); }
  get capped() { return !!this.cover?.alive; }
  /** Tower n is burning, whoever did it. `mute`: nobody passes it on (a far one he shot himself). */
  light(n: number, mute = false) {
    const t = this.towers.get(n), { w } = this; if (!t || t.lit) return; t.lit = true; const far = !t.near, d = late(w, t.at), k = far ? Math.max(0.3, 1.1 - n * 0.1) : 1;
    if (far) { t.glow.visible = true; w.fx.explosion(t.at, 'firework', 9 + n); } else { t.fire = w.fx.fire(t.at, 1.7, { clean: true }); t.glow.visible = true; w.audio.play('whoosh', { pos: t.at, gain: 1.2, pitch: 0.6 }); w.fx.light(t.at, FLAME[this.act]!, 16, 20, 0.8); w.shake(0.12); }
    w.after(far ? d : 0.12, () => w.audio.play('drum_far', { gain: far ? k : 1.1, pitch: far ? 1.12 - n * 0.035 : 0.85 })); if (mute) return;
    if (t.near) w.after(HOP, () => { for (const m of [n + 1, n - 1]) this.pass(m); }); if (n === 3) this.top();
  }
  private pass(n: number) {
    const t = this.towers.get(n); if (!t?.near || t.lit) return; if (n === 3 && this.capped) { this.leak(); return; } const p = t.prop; if (p?.alive) this.w.destroy(p, { source: 'chain' }); else this.light(n);
  }
  /** Arrived, and there is a lid on it. */
  private leak() {
    if (this.stuck) return; this.stuck = true; const { w } = this, at = this.towers.get(3)!.at; w.audio.play('clank', { gain: 0.8, pitch: 0.45 }); w.after(0.15, () => w.audio.play('gong_tin', { gain: 0.4, pitch: 0.7 })); w.bonus(at.clone().setY(at.y + 2.4), 'NO SIGNAL', 50);
    for (let i = 0; i < 26; i++) w.after(i * 0.13, () => { if (this.capped) w.fx.smoke(v3(at.x + rand(-1, 1), at.y + 0.9, at.z + rand(-1, 1)), v3(rand(-1.6, 1.6), 0.3, rand(-1.6, 1.6)), 0.7, 0xe8e2d4, 1.6); });
  }
  uncovered() { const top = this.towers.get(3); if (!top) return; if (top.lit) this.w.after(0.5, () => this.top()); else if (this.stuck) this.w.after(0.45, () => this.pass(3)); }
  private top() {
    if (this.sent) return; if (this.capped) { this.leak(); return; } this.sent = true; const { w } = this; for (let n = 4; n <= 8; n++) w.after(OUT + (n - 4) * STEP, () => this.light(n, true)); w.after(OUT + 4 * STEP + HUSH, () => this.answer());
  }
  /** All of them at once, and then along the ridge until it is here. */
  private answer() {
    const { w } = this, far = [8, 7, 6, 5, 4].map((n) => this.towers.get(n)!.at), near = [3, 2, 1].map((n) => this.towers.get(n)!.at), path = new THREE.CatmullRomCurve3([...far, ...near].map((p) => p.clone())), bang = (at: THREE.Vector3, r: number, gain: number) => { w.fx.explosion(at, 'firework', r); w.after(late(w, at) * 0.6, () => w.audio.play(gain > 0.7 ? 'boom_big' : 'firework_crackle', { gain, pitch: rand(0.8, 1.25) })); };
    w.audio.play('firework_whistle', { gain: 0.7, pitch: 0.6 }); far.forEach((p, i) => { for (let k = 0; k < 2; k++) w.after(0.35 + k * 0.3 + i * 0.05, () => bang(v3(p.x + rand(-9, 9), p.y + 14 + k * 9 + rand(0, 6), p.z), 34 - i * 3.4, 0.5)); }); w.after(0.5, () => w.audio.play('boom_huge', { gain: 0.55, pitch: 0.7 }));
    const N = 22; for (let i = 0; i < N; i++) w.after(1.3 + i * 0.105, () => { const u = i / (N - 1), p = path.getPoint(u); bang(p.setY(p.y + 10 - u * 3 + rand(-1.5, 2.5)), 26 - u * 18, 0.35 + u * 0.4); });
    w.after(1.3 + N * 0.105, () => {
      this.done = true; w.slowmo(0.6, 0.4); w.shake(0.5); const me = w.playerPos; for (let i = 0; i < 6; i++) { const a = i * 1.047; w.after(i * 0.07, () => bang(v3(me.x + Math.sin(a) * 15, me.y + 13 + (i % 3) * 3, me.z - 8 + Math.cos(a) * 12), 6.5, 0.8)); } w.bonus(v3(me.x, me.y + 3.4, me.z - 5), 'MESSAGE RECEIVED', 2500);
      for (const [i, at] of near.entries()) w.after(0.3 + i * 0.18, () => { bang(v3(at.x, at.y + 6, at.z), 6, 0.7); boom(w, v3(at.x, at.y + 6, at.z), 5, 30, 4, 'firework'); });
    });
  }
  private smoke(dt: number) {
    const c = SMOKE[this.act]!, { w } = this; for (const [n, t] of this.towers) {
      if (!t.lit) continue; { const q = w.time * 9 + n * 2, s = t.glow.userData.s as number; t.glow.scale.set(s * (1 + Math.sin(q * 1.3) * 0.14), s * (1 + Math.sin(q) * 0.2 + Math.sin(q * 2.7) * 0.1), s * (1 + Math.cos(q * 1.1) * 0.14)); t.glow.rotation.y += dt * 3; }
      if ((t.puff -= dt) > 0) continue; const far = !t.near, col = c[(n - 1) % 3]!; t.puff = far ? 0.42 : this.sent ? 0.17 : 0.11; if (n === 3 && this.capped) continue; w.fx.smoke(v3(t.at.x + rand(-0.3, 0.3), t.at.y + (far ? 3 : 1.1), t.at.z + rand(-0.3, 0.3)), v3(0.9 + rand(-0.3, 0.3), far ? 8 : 5.2, rand(-0.4, 0.4)), far ? 7 + n * 1.2 : 2.3, col, far ? 5.5 : 5);
    }
  }
}
const relays = new WeakMap<WorldApi, Relay>();
export function relay(w: WorldApi) { let r = relays.get(w); if (!r) relays.set(w, (r = new Relay(w))); return r; }

/** A flame that can be seen from the next county: three pointed shells, brighter at the bottom. */
function flame(w: WorldApi, mat: THREE.Material, color: number, s: number) {
  const parts: number[] = [], col: number[] = [], base = new THREE.Color(color), hot = new THREE.Color(0xfff2c0), g = new THREE.BufferGeometry(); for (const [r, h, k] of [[0.62, 2.1, 1], [0.4, 1.5, 1.35]] as const) for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, b = ((i + 1) / 7) * 6.283, m = 0.3 * h; for (const [p, q, o] of [[[0, 0, 0], [Math.cos(b) * r, m, Math.sin(b) * r], [Math.cos(a) * r, m, Math.sin(a) * r]], [[Math.cos(a) * r, m, Math.sin(a) * r], [Math.cos(b) * r, m, Math.sin(b) * r], [0, h, 0]]]) for (const x of [p!, q!, o!]) { parts.push(x[0]!, x[1]!, x[2]!); const t = x[1]! / h, c = hot.clone().lerp(base, Math.min(1, 0.25 + t * 1.2)).multiplyScalar(k * (1.25 - t * 0.35)); col.push(c.r, c.g, c.b); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(parts, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); w.own(g); const m = new THREE.Mesh(g, mat); m.userData.s = s; m.scale.setScalar(0.01); w.scene.add(m); return m;
}
