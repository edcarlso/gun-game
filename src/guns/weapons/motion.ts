import * as THREE from 'three';
import type { MountedWeapon, RigNode } from '../../core/types';
import { clamp, ease, smooth } from '../../core/math';
import type { GunMeta } from './kit';

interface Joint { o: THREE.Object3D; p: THREE.Vector3; r: THREE.Euler; kick?: readonly number[]; rot?: readonly number[]; lock: boolean; manual: boolean }

/** Drives one weapon's rig between shots. Poses are always rest + offset, so nothing drifts. */
export class Motion {
  private joints: Joint[] = [];
  private t = 9; private dur = 0.14; private man = 9; private manDur = 0.5;
  private step = 0; private stepFrom = 0; private stepTo = 0; private gap: number; private spin = 0; private angle = 0; private open = 0; private openTo = 0; private dirty = false; private wasBusy = false; private ammo = -1;
  private cyl?: THREE.Object3D; private barrels?: THREE.Object3D; private fan?: THREE.Object3D; private belt?: THREE.InstancedMesh; private beltFull = 0; private rounds: THREE.Object3D[] = []; private flame?: THREE.Object3D;
  constructor(private mw: MountedWeapon, private meta: GunMeta, private root: boolean) {
    const rig = mw.built.rig ?? {}, names = new Set<string>([...Object.keys(meta.kick ?? {}), ...Object.keys(meta.rot ?? {}), ...(meta.lock ? [meta.lock] : []), ...(meta.manual ? [meta.manual.node] : [])]);
    for (const n of names) { const o = rig[n as RigNode]; if (o) this.joints.push({ o, p: o.position.clone(), r: o.rotation.clone(), kick: meta.kick?.[n as RigNode], rot: meta.rot?.[n as RigNode], lock: meta.lock === n, manual: meta.manual?.node === n }); }
    this.cyl = rig.cylinder; this.barrels = rig.barrels; this.fan = rig.fan;
    const g = mw.group; this.belt = g.getObjectByName('belt') as THREE.InstancedMesh | undefined; this.beltFull = this.belt?.count ?? 0; this.flame = g.getObjectByName('pilot');
    for (let i = 0; i < 12; i++) { const r = g.getObjectByName('r' + i); if (!r) break; this.rounds.push(r); }
    const gap = (this.gap = 60 / mw.stats.rpm); this.dur = Math.min(0.17, Math.max(0.045, gap * 0.92)); this.manDur = Math.min(0.55, gap * 0.8);
  }
  fire() {
    this.t = 0; this.dirty = true;
    if (this.meta.steps) this.stepFrom = this.step, this.stepTo += Math.PI * 2 / this.meta.steps;
    // Hands work the action of the root gun; everything bolted on works itself.
    if (this.meta.manual && !this.meta.manual.still && !this.root) this.man = -0.08;
  }
  setSpin(s: number) { this.spin = s; }
  setAmmo(n: number) {
    this.ammo = n; const mag = Math.max(1, this.mw.stats.magSize), rig = this.mw.built.rig;
    if (this.meta.lock) { this.openTo = n <= 0 ? 1 : 0; this.dirty = true; }
    if (this.belt) this.belt.count = Math.min(this.beltFull, Math.ceil(n));
    if (this.rounds.length) { const k = this.rounds.length, gone = Math.ceil(((mag - n) / mag) * k - 1e-6); this.rounds.forEach((r, i) => { r.visible = i >= gone; }); } else if (rig?.round) rig.round.visible = n > 0;
  }
  update(dt: number, time: number) {
    if (this.spin > 0.001 && this.barrels) { this.angle = (this.angle + this.spin * 38 * dt) % (Math.PI * 2); this.barrels.rotation.z = this.angle; }
    if (this.fan && this.meta.fan) this.fan.rotation.z += this.meta.fan * dt * (this.t < 2 ? 4 : 1);
    if (this.flame) this.flame.scale.set(1, 1, 0.8 + 0.3 * Math.sin(time * 41) + 0.2 * Math.sin(time * 67));
    if (this.mw.busy) { this.wasBusy = true; this.t = 9; this.man = 9; return; }
    if (this.wasBusy) { this.wasBusy = false; this.dirty = true; if (this.cyl && this.meta.steps) { this.step = this.stepTo = 0; this.cyl.rotation.z = 0; } }
    if (!this.dirty) return;
    this.t += dt; this.man += dt;
    const x = this.t / this.dur, k = x >= 1 ? 0 : x < 0.22 ? ease.outQuad(x / 0.22) : 1 - smooth((x - 0.22) / 0.78);
    const m = this.man / this.manDur, on = m > 0 && m < 1;
    this.open += (this.openTo - this.open) * Math.min(1, dt * 40); if (Math.abs(this.openTo - this.open) < 0.01) this.open = this.openTo;
    if (this.step !== this.stepTo && this.cyl && this.meta.turn) { const [a, b] = this.meta.turn, u = clamp((this.t / this.gap - a) / (b - a)); this.step = u < 1 ? this.stepFrom + (this.stepTo - this.stepFrom) * ease.outBack(u) : (this.stepTo %= Math.PI * 2); this.cyl.rotation.z = this.step; }
    else if (this.step !== this.stepTo && this.cyl) { this.step += (this.stepTo - this.step) * Math.min(1, dt * 26); if (this.stepTo - this.step < 0.004) this.step = this.stepTo = this.stepTo % (Math.PI * 2); this.cyl.rotation.z = this.step; }
    for (const j of this.joints) {
      let px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0;
      if (j.kick) { const a = j.lock ? Math.max(k, this.open * 0.88) : k; px = j.kick[0]! * a; py = j.kick[1]! * a; pz = j.kick[2]! * a; }
      if (j.rot) { rx = j.rot[0]! * k; ry = j.rot[1]! * k; rz = j.rot[2]! * k; }
      if (j.manual && on) {
        // Rotate first, then pull, push, and lock back down.
        const q = this.meta.manual!, turn = q.move && q.rot ? smooth(Math.min(m / 0.22, (1 - m) / 0.22)) : Math.sin(m * Math.PI), pull = q.rot && q.move ? smooth(Math.min(Math.max(0, m - 0.2) / 0.25, Math.max(0, 0.8 - m) / 0.25)) : smooth(Math.min(m / 0.4, (1 - m) / 0.4));
        if (q.rot) { rx += q.rot[0] * turn; ry += q.rot[1] * turn; rz += q.rot[2] * turn; }
        if (q.move) { px += q.move[0] * pull; py += q.move[1] * pull; pz += q.move[2] * pull; }
      }
      j.o.position.set(j.p.x + px, j.p.y + py, j.p.z + pz); j.o.rotation.set(j.r.x + rx, j.r.y + ry, j.r.z + rz);
    }
    if (x >= 1 && m >= 1 && this.open === this.openTo && this.step === this.stepTo) this.dirty = false;
  }
}
