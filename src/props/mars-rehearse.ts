import * as THREE from 'three';
import type { HitInfo, Prop, PropDef, WorldApi } from '../core/types';
import { v3 } from './boom/kit';

let done = false;
/** Wreckage is modelled the first time it is thrown. Do that at load, in a world where nothing happens, instead of in the middle of the biggest bang. The refinery has its own: each runs once per visit. */
export function rehearseMars(defs: readonly PropDef[]) {
  if (done) return; done = true; let deep = false; const nil: unknown = new Proxy(() => {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : nil), apply: () => nil });
  const own: Record<string, unknown> = { time: 0, scene: new THREE.Group(), near: () => [], props: new Map(), debris: () => {}, explode: () => {}, after: (_t: number, fn: () => void) => { if (deep) return; deep = true; fn(); deep = false; } };
  for (const def of defs) for (let v = 0; v < (def.variants ?? 1); v++) {
    const w = new Proxy(own, { get: (t, k) => (k in t ? t[k as string] : nil), set: () => true }) as unknown as WorldApi, p = { def, variant: v, uid: 1, pos: v3(), quat: new THREE.Quaternion(), center: v3(0, 1, 0), size: v3(1, 1, 1), hp: 1, alive: false, burning: false, state: {}, parts: {}, object: null } as unknown as Prop;
    def.onDestroy?.(p, { damage: 1, source: 'script', point: v3(), dir: v3(0, 0, -1), normal: v3(0, 0, 1) } as HitInfo, w);
  }
}
