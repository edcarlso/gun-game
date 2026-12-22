import * as THREE from 'three';
import { Sculpt, type Surf } from '../core/sculpt';
import { mats, type MatId } from '../core/mats';
import type { FinishId, PartBuildCtx } from '../core/types';

export const FINISHES: Record<FinishId, { name: string; swatch: string; body: Surf; accent: Surf; furniture: Surf; dark: Surf }> = {
  stock: { name: 'Factory', swatch: '#33363b', body: ['gunmetal', '#5a6069'], accent: ['steel', '#a4abb3'], furniture: ['polymer', '#33363c'], dark: ['gunmetal', '#2b2e34'] },
  gold: { name: 'Dictator Gold', swatch: '#ffc83d', body: ['gold', '#ffc040'], accent: ['gold', '#fff0b0'], furniture: ['ceramic', '#f7f0de'], dark: ['gold', '#b8801c'] },
  chrome: { name: 'Mirror Chrome', swatch: '#dfe6ee', body: ['chrome', '#e8eef5'], accent: ['chrome', '#ffffff'], furniture: ['polymer', '#17181d'], dark: ['chrome', '#7d8694'] },
  pink: { name: 'Hot Pink', swatch: '#ff3d9a', body: ['paint', '#ff2f92'], accent: ['chrome', '#ffd6ea'], furniture: ['polymer', '#fff0f7'], dark: ['paint', '#a31460'] },
  camo: { name: 'Woodland', swatch: '#5b6a3a', body: ['matte', '#5f6e3b'], accent: ['gunmetal', '#6d6a5a'], furniture: ['matte', '#4a4030'], dark: ['matte', '#2b2f20'] },
  arctic: { name: 'Arctic', swatch: '#e9f0f5', body: ['paint', '#eaf1f6'], accent: ['steel', '#9fb2c2'], furniture: ['polymer', '#b9c8d3'], dark: ['gunmetal', '#55616c'] },
  hazard: { name: 'Hazard', swatch: '#ffc400', body: ['paint', '#ffc400'], accent: ['steel', '#c9ced4'], furniture: ['polymer', '#1b1c1f'], dark: ['paint', '#26272b'] },
  cherry: { name: 'Cherry Bomb', swatch: '#d3122a', body: ['paint', '#d3122a'], accent: ['chrome', '#ffffff'], furniture: ['wood', '#4a1712'], dark: ['paint', '#5e0612'] },
  toxic: { name: 'Toxic', swatch: '#7dff2a', body: ['paint', '#62dc1a'], accent: ['chrome', '#c9a4ff'], furniture: ['polymer', '#3a1758'], dark: ['paint', '#23102f'] },
  purple_haze: { name: 'Purple Haze', swatch: '#7a2cf0', body: ['paint', '#6d28d9'], accent: ['gold', '#ffd76a'], furniture: ['polymer', '#251043'], dark: ['paint', '#35106e'] },
  tiger: { name: 'Tiger', swatch: '#ff7a1a', body: ['paint', '#ff7a1a'], accent: ['gold', '#ffd28a'], furniture: ['polymer', '#1f1610'], dark: ['paint', '#2a1a10'] },
  bubblegum: { name: 'Bubblegum', swatch: '#7fe3ff', body: ['paint', '#74ddff'], accent: ['chrome', '#fff2b8'], furniture: ['polymer', '#ff8fd0'], dark: ['paint', '#d95aa6'] },
  midnight: { name: 'Midnight', swatch: '#141a33', body: ['chrome', '#2b3670'], accent: ['chrome', '#7fdcff'], furniture: ['polymer', '#0f1328'], dark: ['gunmetal', '#151a30'] },
};

/** Object-space GLSL patterns. `p` is metres in the part's own space; `c` is the base colour to repaint. */
const PATTERNS: Partial<Record<FinishId, string>> = {
  camo: 'float a=pn(p*vec3(60.,46.,24.)), b=pn(p*vec3(52.,60.,28.)+7.3); if(a>.56) c=vec3(.035,.045,.02); else if(b>.57) c=vec3(.17,.10,.045); else if(b<.36) c=vec3(.27,.25,.11);',
  arctic: 'vec3 g=floor(p*vec3(110.,110.,75.))/vec3(110.,110.,75.); float a=pn(g*vec3(48.,48.,22.)); if(a>.62) c=vec3(.20,.27,.34); else if(a>.53) c=vec3(.47,.56,.63);',
  tiger: 'float w=pn(p*vec3(30.,26.,13.))*2.2; float s=sin(p.z*92.+w*4.+abs(p.y-.05)*42.); float t=smoothstep(.36,.5,s+pn(p*40.)*.55-.22); c=mix(mix(c,vec3(1.,.62,.2),smoothstep(.02,-.06,p.y)),vec3(.012,.007,.004),t);',
  hazard: 'float s=fract((p.z+p.y)*13.); float band=step(.5,fract(p.z*2.6+.2)); if(band>.5&&s<.5) c=vec3(.014,.014,.016);',
  toxic: 'float d=pn(vec3(p.z*48.,p.x*30.,3.))*.07; float e=p.y-(.055-d); c=mix(vec3(.62,1.,.05),c,smoothstep(-.004,.0,e)); if(e>0.&&e<.004) c=vec3(.01,.02,.0);',
  purple_haze: 'float a=pn(p*vec3(24.,24.,12.)+pn(p*30.)*2.); c=mix(c,vec3(.95,.09,.55),smoothstep(.38,.72,a)); c=mix(c,vec3(.04,.02,.24),smoothstep(.48,.2,a));',
  bubblegum: 'float s=sin((p.z*1.+p.y*.8)*105.+pn(p*30.)*3.4); c=mix(c,vec3(1.,.26,.62),smoothstep(-.1,.1,s)); if(abs(s)<.22) c=vec3(1.,.93,.96);',
  cherry: 'float f=pn(vec3(p.z*16.,p.y*52.,2.)); float e=p.z*2.2+.42+(f-.5)*1.1; if(e<0.) c=mix(vec3(1.,.72,.03),vec3(1.,.2,.01),smoothstep(-.35,-.02,e)); if(e<0.&&e>-.035) c=vec3(1.,.85,.5);',
};

const painted = new Map<string, THREE.Material>();
/** Shared material that repaints only fragments whose vertex colour is the finish's body colour. */
function patternMat(f: FinishId, id: MatId): THREE.Material {
  const key = f + id, hit = painted.get(key); if (hit) return hit;
  const m = (mats[id] as THREE.MeshStandardMaterial).clone(), body = new THREE.Color(FINISHES[f].body[1]), glsl = PATTERNS[f]!;
  m.name = id; m.userData.shared = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.uBody = { value: body };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPat=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vPat; uniform vec3 uBody;
      float ph(vec3 q){ q=fract(q*.3183099+.1); q*=17.; return fract(q.x*q.y*q.z*(q.x+q.y+q.z)); }
      float pn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(ph(i),ph(i+vec3(1,0,0)),f.x),mix(ph(i+vec3(0,1,0)),ph(i+vec3(1,1,0)),f.x),f.y),mix(mix(ph(i+vec3(0,0,1)),ph(i+vec3(1,0,1)),f.x),mix(ph(i+vec3(0,1,1)),ph(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 dc=abs(vColor.rgb-uBody); if(max(dc.r,max(dc.g,dc.b))<.012){ vec3 p=vPat,c=diffuseColor.rgb; ${glsl} diffuseColor.rgb=c; } }`);
  };
  m.customProgramCacheKey = () => 'finish:' + f;
  painted.set(key, m); return m;
}
class FinishSculpt extends Sculpt {
  constructor(name: string | undefined, private finish: FinishId) { super(name); }
  override build() {
    const g = super.build(), id = FINISHES[this.finish].body[0];
    for (const o of g.children) if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material === mats[id]) (o as THREE.Mesh).material = patternMat(this.finish, id);
    return g;
  }
}
export const partCtx = (finish: FinishId): PartBuildCtx => {
  const id = FINISHES[finish] ? finish : 'stock', f = FINISHES[id];
  return { finish: id, body: f.body, accent: f.accent, furniture: f.furniture, dark: f.dark, sculpt: (n) => (PATTERNS[id] ? new FinishSculpt(n, id) : new Sculpt(n)) };
};
