import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { NOT_BOTS, type World } from './world';
import type { InputState, LevelDef } from '../core/types';
import { clamp, damp, Spring } from '../core/math';

const EYE = 1.66, R = 0.32, HALF = 0.56, MAX_SHOVE = 9, WALK = 4.7, RUN = 7.4, /** Walking with the sights up. Nothing he carries makes that any slower. */ CREEP = WALK / 2;
/** First-person body: capsule character controller, look, head-bob, screen shake. */
export class Player {
  yaw = 0; pitch = 0; pos = new THREE.Vector3(); vel = new THREE.Vector3(); grounded = true; speed01 = 0; eye = new THREE.Vector3();
  private body: RAPIER.RigidBody; private col: RAPIER.Collider; private ctl: RAPIER.KinematicCharacterController;
  /** Times his speed, by what he carries: core/heft.ts. */ pace = 1;
  private bob = 0; trauma = 0; private t = 0; recoilPitch = new Spring(120, 16); recoilYaw = new Spring(120, 14); private dip = new Spring(160, 17); onStep: (() => void) | null = null; onLand: (() => void) | null = null; private stepAt = 0;
  constructor(private w: World, private level: LevelDef) {
    this.yaw = level.spawn.yaw; this.pos.set(...(level.spawn.p as [number, number, number]));
    const y = this.pos.y + HALF + R + 0.02;
    this.body = w.phys.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(this.pos.x, y, this.pos.z));
    this.col = w.phys.createCollider(RAPIER.ColliderDesc.capsule(HALF, R), this.body);
    const c = (this.ctl = w.phys.createCharacterController(0.02)); c.enableAutostep(0.38, 0.15, false); c.enableSnapToGround(0.3); c.setApplyImpulsesToDynamicBodies(true); c.setCharacterMass(70); c.setMaxSlopeClimbAngle(0.9);
    this.eye.set(this.pos.x, this.pos.y + EYE, this.pos.z);
  }
  update(dt: number, i: InputState, aim: number, cam: THREE.PerspectiveCamera, shakeScale: number) {
    this.pitch = clamp(this.pitch, -1.5, 1.5);
    const sprint = i.sprint && i.moveY > 0.3 && aim < 0.3, sp = Math.max(CREEP, (sprint ? RUN : WALK) * (1 - aim * 0.5) * this.pace), s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    let mx = i.moveX, my = i.moveY; const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
    const tx = (mx * c - my * s) * sp, tz = (-mx * s - my * c) * sp, a = this.grounded ? 14 : 4;
    this.vel.x = damp(this.vel.x, tx, a, dt); this.vel.z = damp(this.vel.z, tz, a, dt);
    const fast = Math.hypot(this.vel.x, this.vel.z); if (!Number.isFinite(fast + this.vel.y)) this.vel.set(0, 0, 0); else if (fast > MAX_SHOVE) { this.vel.x *= MAX_SHOVE / fast; this.vel.z *= MAX_SHOVE / fast; } // six elephant guns at once
    this.vel.y -= 13 * dt;
    const go = { x: this.vel.x * dt, y: this.vel.y * dt, z: this.vel.z * dt }, who = this.w.bots.length ? NOT_BOTS : undefined; this.ctl.computeColliderMovement(this.col, go, undefined, who);
    const g = this.ctl.computedGrounded(); let m = this.ctl.computedMovement();
    // Squeezed from two sides within its 2 cm skin (tank barrel and floor, cone and barricade) the controller refuses every direction, for good. Ask again, flat, with a thinner skin, and without shoving anything twice.
    if (Math.hypot(go.x, go.z) > 0.005 && Math.hypot(m.x, m.z) < 1e-4) { this.ctl.setApplyImpulsesToDynamicBodies(false); for (const skin of [0.004, 0.0005]) if (Math.hypot(m.x, m.z) < 1e-4) { this.ctl.setOffset(skin); this.ctl.computeColliderMovement(this.col, { ...go, y: 0 }, undefined, who); m = this.ctl.computedMovement(); } this.ctl.setOffset(0.02); this.ctl.setApplyImpulsesToDynamicBodies(true); }
    if (!Number.isFinite(m.x + m.y + m.z)) { m.x = m.y = m.z = 0; this.vel.set(0, 0, 0); }
    if (g && !this.grounded && this.vel.y < -3) { this.dip.kick(this.vel.y * 0.25); this.onLand?.(); }
    this.grounded = g; if (g && this.vel.y < 0) this.vel.y = -1; if (this.vel.y > 0 && m.y < this.vel.y * dt * 0.5) this.vel.y = 0;
    const t = this.body.translation(), b = this.level.bounds;
    const nx = clamp(t.x + m.x, b.min[0] + R, b.max[0] - R), nz = clamp(t.z + m.z, b.min[2] + R, b.max[2] - R), ny = Math.max(t.y + m.y, b.min[1] + HALF + R);
    this.body.setNextKinematicTranslation({ x: nx, y: ny, z: nz }); this.body.setTranslation({ x: nx, y: ny, z: nz }, false);
    this.pos.set(nx, ny - HALF - R, nz); const flat = Math.hypot(this.vel.x, this.vel.z); this.speed01 = clamp(flat / 7.4);
    if (this.grounded) this.bob += flat * dt * 1.75; if (this.bob > this.stepAt) { this.stepAt = this.bob + Math.PI; if (flat > 1) this.onStep?.(); }
    this.t += dt; this.trauma = Math.max(0, this.trauma - dt * 1.7);
    const q = Math.min(1.6, this.trauma) ** 2 * 0.05 * shakeScale, n = (k: number) => Math.sin(this.t * 47 * k + k * 9) * Math.sin(this.t * 31 * k + 2 * k);
    const bobY = Math.sin(this.bob * 2) * 0.028 * this.speed01 * (1 - aim), bobX = Math.cos(this.bob) * 0.02 * this.speed01 * (1 - aim);
    this.eye.set(nx + bobX * c, this.pos.y + EYE + bobY + this.dip.update(dt) * 0.08, nz - bobX * s);
    cam.position.copy(this.eye); cam.rotation.set(clamp(this.pitch + this.recoilPitch.update(dt) + n(1) * q, -1.55, 1.55), this.yaw + this.recoilYaw.update(dt) + n(1.3) * q, n(0.8) * q * 1.3, 'YXZ'); cam.updateMatrixWorld();
  }
  /** Recoil from a big bore. Goes through the velocity, so the character controller still stops it at walls. */
  shove(k: number) { this.vel.x += Math.sin(this.yaw) * k; this.vel.z += Math.cos(this.yaw) * k; }
  /** Somebody else's doing: a claw, a blast, a boss who wants to stand here. Same rules as recoil. */
  nudge(x: number, z: number) { this.vel.x += x; this.vel.z += z; }
  /** Where he is pointing it, climb included: that he can pull down. Shake is not his doing, and with a big gun it is most of what the camera does. */
  aimed(out: THREE.Vector3) { const p = clamp(this.pitch + this.recoilPitch.value, -1.55, 1.55), c = Math.cos(p); return out.set(-Math.sin(this.yaw) * c, Math.sin(p), -Math.cos(this.yaw) * c); }
  look(dx: number, dy: number) { if (!Number.isFinite(dx + dy)) return; this.yaw -= dx; this.pitch = clamp(this.pitch - dy, -1.5, 1.5); }
}
