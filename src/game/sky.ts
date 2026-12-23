import * as THREE from 'three';
import type { SkyDef } from '../core/types';
import { clamp, smooth } from '../core/math';

const mix = (a: number, b: number, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
/** Any sky, after the aliens have been at it: bruised purple overhead, sickly green at the edges. Indoors keeps enough light to shop by. */
export function wrongSky(d: SkyDef, indoor: boolean): Partial<SkyDef> {
  const horizon = mix(d.horizon, 0x86d957, 0.55); return { top: mix(d.top, 0x2a1450, 0.75), horizon, sunColor: mix(d.sunColor, 0xc6ff9a, 0.45), sunIntensity: d.sunIntensity * (indoor ? 0.9 : 0.75), ambient: mix(d.ambient, 0xb09cff, 0.4), ambientIntensity: d.ambientIntensity * (indoor ? 1 : 1.05), ...(d.fog ? { fog: { ...d.fog, color: mix(d.fog.color, horizon, 0.7) } } : {}) };
}
/** Any sky with something growing under it: late, warm and thick, violet overhead, ochre and moss at the edges. The colours change; how light it is stays close to what the place was tuned to. */
export function overgrownSky(d: SkyDef, indoor: boolean): Partial<SkyDef> {
  const horizon = mix(d.horizon, 0xd8b45a, 0.7), amb = d.ambientIntensity * 1.06; return {
    top: mix(d.top, 0x5a3f78, 0.72), horizon, ground: mix(d.ground, 0x6d6a3a, 0.5), sunColor: mix(d.sunColor, 0xffc56a, 0.6), sunIntensity: indoor ? d.sunIntensity * 0.95 : clamp(d.sunIntensity * 0.9, 1.6, 3.8), ambient: mix(d.ambient, 0xd9cfa8, 0.5), ambientIntensity: amb, ...(d.fog ? { fog: { ...d.fog, color: mix(d.fog.color, 0xc2a85c, 0.6) } } : {}) };
}
/** Changes the weather of a running level. Nothing here needs a new shader, so it never stalls; a level without fog cannot gain any. */
export class SkyShift {
  private from: SkyDef; private to: SkyDef; private t = 1; private len = 1; private u?: Record<string, THREE.IUniform>; private sun?: THREE.DirectionalLight; private hemi?: THREE.HemisphereLight; private a = new THREE.Color(); private b = new THREE.Color();
  constructor(private scene: THREE.Scene, public now: SkyDef) {
    this.from = this.to = now; for (const o of scene.children) { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (m?.uniforms?.top && m.uniforms.hor) this.u = m.uniforms; else if ((o as THREE.DirectionalLight).isDirectionalLight) this.sun ??= o as THREE.DirectionalLight; else if ((o as THREE.HemisphereLight).isHemisphereLight) this.hemi ??= o as THREE.HemisphereLight; }
  }
  shift(d: Partial<SkyDef>, seconds: number) { this.from = this.now; this.to = { ...this.now, ...d }; this.t = 0; this.len = Math.max(0.01, seconds); }
  update(dt: number) {
    if (this.t >= 1) return; this.t = Math.min(1, this.t + dt / this.len); const k = smooth(this.t), { from: f, to: g } = this, c = (x: number, y: number) => this.a.set(x).lerp(this.b.set(y), k), n = (x: number, y: number) => x + (y - x) * k;
    this.now = { ...g, top: c(f.top, g.top).getHex(), horizon: c(f.horizon, g.horizon).getHex(), ground: c(f.ground, g.ground).getHex(), sunColor: c(f.sunColor, g.sunColor).getHex(), ambient: c(f.ambient, g.ambient).getHex(), sunIntensity: n(f.sunIntensity, g.sunIntensity), ambientIntensity: n(f.ambientIntensity, g.ambientIntensity), fog: g.fog && { color: c(f.fog?.color ?? g.fog.color, g.fog.color).getHex(), near: n(f.fog?.near ?? g.fog.near, g.fog.near), far: n(f.fog?.far ?? g.fog.far, g.fog.far) } };
    const d = this.now; this.u?.top!.value.set(d.top); this.u?.hor!.value.set(d.horizon); this.u?.gnd!.value.set(d.ground); this.u?.sunC!.value.set(d.sunColor); if (this.sun) { this.sun.color.set(d.sunColor); this.sun.intensity = d.sunIntensity; } if (this.hemi) { this.hemi.color.set(d.ambient); this.hemi.groundColor.set(d.ground); this.hemi.intensity = d.ambientIntensity; }
    const fog = this.scene.fog as THREE.Fog | null; if (fog && d.fog) { fog.color.set(d.fog.color); fog.near = d.fog.near; fog.far = d.fog.far; }
  }
}
