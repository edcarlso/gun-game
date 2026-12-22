import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mats } from '../../core/mats';
import { art, atlasTexture, whiteUv } from './atlas';

/**
 * One material for every opaque surface class: roughness, metalness and "is this lit up" are baked per vertex, so a toilet made
 * of china, chrome and rubber is one draw call instead of four. Glass, signs and decals keep their own meshes.
 */
function uber(name: string, power: number) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }), k = { value: power };
  m.name = name; m.userData.shared = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.uPower = k;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 surf; varying vec3 vSurf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf=surf.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSurf; uniform float uPower;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vSurf.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vSurf.y;')
      .replace('#include <tonemapping_fragment>', 'if(vSurf.z>.5) gl_FragColor.rgb=diffuseColor.rgb*uPower;\n#ifdef TONE_MAPPING\nelse gl_FragColor.rgb=toneMapping(gl_FragColor.rgb);\n#endif');
  };
  m.customProgramCacheKey = () => 'fused'; return m;
}
export const FUSED = uber('fused', 1);
/** Same thing with the plug pulled: screens and lamps go dark. */
export const FUSED_DEAD = uber('fused_dead', 0.05);

const kinds = new Map<THREE.Material, [number, number, number]>();
for (const m of [...Object.values(mats), ...Object.values(art)]) {
  if (m.transparent || m === art.decal) continue;
  const s = m as THREE.MeshStandardMaterial; kinds.set(m, s.isMeshStandardMaterial ? [s.roughness, s.metalness, 0] : [1, 0, 1]);
}
export const fusible = (m: THREE.Material) => kinds.has(m);

/** Merge geometries of any fusible materials, already in a common frame. Consumes them. */
export function fuse(list: readonly { mat: THREE.Material; geo: THREE.BufferGeometry }[]): THREE.BufferGeometry {
  FUSED.map ??= FUSED_DEAD.map ??= atlasTexture();
  const white = whiteUv(), out = list.map(({ mat, geo }) => {
    const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position!.count, k = kinds.get(mat)!, s = new Uint8Array(n * 4);
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(a)) g.deleteAttribute(a);
    for (let i = 0; i < n; i++) { s[i * 4] = k[0] * 255; s[i * 4 + 1] = k[1] * 255; s[i * 4 + 2] = k[2] * 255; }
    g.setAttribute('surf', new THREE.BufferAttribute(s, 4, true));
    if (Object.values(mats).includes(mat) || !g.attributes.uv) { const uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = white[0]; uv[i * 2 + 1] = white[1]; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
    return g;
  });
  return out.length > 1 ? mergeGeometries(out)! : out[0]!;
}

/** Collapse a prop model to one opaque mesh per movable part. Named groups are parts that behaviours animate or tear off, so they stay separate. */
export function fuseModel(root: THREE.Object3D): THREE.Object3D {
  root.updateMatrixWorld(true);
  const anchor = (a: THREE.Object3D) => {
    const inv = a.matrixWorld.clone().invert(), found: THREE.Mesh[] = [];
    const walk = (o: THREE.Object3D) => {
      for (const c of [...o.children]) {
        const m = c as THREE.Mesh;
        if (m.isMesh ? c.children.length || !fusible(m.material as THREE.Material) : c.name || !c.visible) { anchor(c); continue; }
        if (m.isMesh) { if (m.visible) found.push(m); } else walk(c);
      }
    };
    walk(a); if (!found.length) return;
    const geo = fuse(found.map((m) => ({ mat: m.material as THREE.Material, geo: m.geometry.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld)) })));
    const f = new THREE.Mesh(geo, FUSED); f.name = 'fused'; f.castShadow = found.some((m) => m.castShadow); f.receiveShadow = true;
    for (const m of found) m.removeFromParent();
    a.add(f);
  };
  anchor(root); return root;
}
