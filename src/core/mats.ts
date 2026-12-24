import * as THREE from 'three';

/**
 * Every surface in the game uses one of these shared material classes. Colour is baked into vertex
 * colours by Sculpt, so hundreds of differently coloured parts still batch into a few draw calls.
 */
export type MatId =
  | 'steel'     // brushed bare metal
  | 'gunmetal'  // dark semi-gloss metal
  | 'chrome'    // mirror
  | 'gold'      // shiny precious metal
  | 'paint'     // glossy car / tank / sign paint
  | 'polymer'   // satin plastic
  | 'matte'     // dirt, concrete, cardboard, fabric, plaster
  | 'wood'      // satin wood
  | 'ceramic'   // glazed porcelain
  | 'rubber'
  | 'glass'     // transparent, tinted by colour
  | 'glow';     // unlit emissive. Colours may exceed 1.

export const mats: Record<MatId, THREE.Material> = {
  steel: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.95, roughness: 0.34 }),
  gunmetal: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.82, roughness: 0.42 }),
  chrome: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.07 }),
  gold: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.18 }),
  paint: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.12, roughness: 0.32 }),
  polymer: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.03, roughness: 0.56 }),
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.93 }),
  wood: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.6 }),
  ceramic: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.02, roughness: 0.12 }),
  rubber: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.82 }),
  glass: new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide,
  }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
};
for (const [k, m] of Object.entries(mats)) { m.name = k; m.userData.shared = true; }
const lit = new Map<THREE.Material, THREE.Material>();
/** The same surface with an ink line round it that gets heavier further off (a pale one round whatever is dark): in act three what walks has one and what merely grows has not, so nobody has to guess in a balloon factory. */
export function rimmed(m: THREE.Material): THREE.Material {
  if (!(m instanceof THREE.MeshStandardMaterial) || m.transparent) return m; let r = lit.get(m); if (r) return r; r = m.clone(); r.name = `${m.name}-rim`; r.userData.shared = true;
  r.onBeforeCompile = (s, gl) => { m.onBeforeCompile(s, gl); /* the fused material keeps its glow and roughness in there */ s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rimK = 1.0 - saturate(dot(normal, normalize(vViewPosition))); rimK = smoothstep(0.55, 0.82, rimK); vec3 rimC = mix(vec3(0.42, 0.24, 0.75), vec3(0.05, 0.012, 0.075), smoothstep(0.05, 0.2, dot(outgoingLight, vec3(0.3, 0.55, 0.15)))); outgoingLight = mix(outgoingLight, rimC, rimK * mix(0.14, 0.88, smoothstep(4.0, 14.0, vViewPosition.z)));\n#include <opaque_fragment>'); }; r.customProgramCacheKey = () => `${m.customProgramCacheKey()}-rim`; lit.set(m, r); return r;
}

const textCache = new Map<string, THREE.CanvasTexture>();
export interface SignStyle {
  bg?: string; fg?: string; font?: string; border?: string; w?: number; h?: number;
  /** Custom painter, runs after the background and before the text. */
  draw?: (g: CanvasRenderingContext2D, w: number, h: number) => void;
  /** Does not ring: wood, or paper. On its own it breaks all the same, and sooner. */ dull?: boolean | 'paper'; /** Not a sign at all, but painted on something. */ paint?: boolean;
  /** Cache key; required if draw is used with identical text. */
  key?: string;
}
/** Cached canvas texture with auto-fitted (multi-line via \n) text. */
export function signTexture(text: string, s: SignStyle = {}): THREE.CanvasTexture {
  const w = s.w ?? 512, h = s.h ?? 256;
  const key = JSON.stringify([text, s.bg, s.fg, s.font, s.border, w, h, s.key]);
  const hit = textCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  if (s.bg !== 'transparent') { g.fillStyle = s.bg ?? '#d22'; g.fillRect(0, 0, w, h); }
  s.draw?.(g, w, h);
  if (s.border) { g.strokeStyle = s.border; g.lineWidth = Math.min(w, h) * 0.05; g.strokeRect(g.lineWidth, g.lineWidth, w - 2 * g.lineWidth, h - 2 * g.lineWidth); }
  if (text) {
    const lines = text.split('\n'), font = s.font ?? '900 {}px Impact, "Arial Black", sans-serif';
    let px = (h * 0.82) / lines.length;
    g.font = font.replace('{}', String(px));
    const widest = Math.max(...lines.map((l) => g.measureText(l).width));
    px = Math.min(px, (px * w * 0.86) / widest);
    g.font = font.replace('{}', String(px));
    g.fillStyle = s.fg ?? '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * px * 1.02 + px * 0.04));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData = { shared: true, text };
  textCache.set(key, t);
  return t;
}
const signMats = new Map<THREE.Texture, { lit?: THREE.Material; glow?: THREE.Material }>();
export function signMaterial(tex: THREE.Texture, glow = false): THREE.Material {
  let e = signMats.get(tex); if (!e) signMats.set(tex, (e = {}));
  const k = glow ? 'glow' : 'lit';
  if (!e[k]) {
    e[k] = glow
      ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, alphaTest: 0.05 })
      : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0, transparent: true, alphaTest: 0.05, polygonOffset: true, polygonOffsetFactor: -1 });
    e[k]!.userData.shared = e[k]!.userData.sign = true;
  }
  return e[k]!;
}
