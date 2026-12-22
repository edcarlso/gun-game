import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Quality, SkyDef } from './types';
import { clamp, DEG } from './math';

const skyMat = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, gnd: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color() }, disc: { value: 1 } },
  vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
  fragmentShader: `varying vec3 d; uniform vec3 top,hor,gnd,sun,sunC; uniform float disc;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} 
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} 
    void main(){ vec3 v=normalize(d); float y=v.y; vec3 c=mix(hor,top,pow(clamp(y,0.,1.),.55)); c=mix(c,gnd,smoothstep(0.,-.12,y));
      float s=max(dot(v,normalize(sun)),0.); c+=sunC*(pow(s,8.)*.18+pow(s,60.)*.35)+sunC*smoothstep(.9992,.9997,s)*6.*disc;
      if(y>.02){ vec2 q=v.xz/(y+.12)*1.3; float f=n(q)*.5+n(q*2.1)*.25+n(q*4.3)*.125+n(q*9.)*.06; f=smoothstep(.46,.8,f)*smoothstep(.02,.25,y); c=mix(c,mix(hor,vec3(1.),.55)+sunC*.12,f*.55);} 
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

export class Engine {
  renderer: THREE.WebGLRenderer;
  camera = new THREE.PerspectiveCamera(70, 1, 0.08, 600);
  /** Viewmodel scene: camera fixed at origin looking down -Z. */
  vmScene = new THREE.Scene();
  vmCamera = new THREE.PerspectiveCamera(55, 1, 0.01, 20);
  quality: Quality = 'medium';
  roomEnv!: THREE.Texture;
  private pmrem!: THREE.PMREMGenerator;
  private composer: EffectComposer | null = null;
  private worldPass!: RenderPass; private vmPass!: RenderPass; private bloom!: UnrealBloomPass;
  private vmSun: THREE.DirectionalLight; private vmHemi: THREE.HemisphereLight;
  private sky: THREE.Mesh | null = null; private sun: THREE.DirectionalLight | null = null; private sunDir = new THREE.Vector3(0.4, 1, 0.3);
  private envRT: THREE.WebGLRenderTarget | null = null; private room: THREE.WebGLRenderTarget | null = null; private skyFor: [THREE.Scene, SkyDef, boolean] | null = null;
  /** Adaptive resolution: `scale` of the tier's own pixel ratio. A trial cut that does not help is undone, because then pixels are not the problem. */
  private dpr = 1; private scale = 1; private slow = 0; private fast = 0; private struggle = 0; private trial: { fps: number; scale: number; t: number } | null = null; private calm = 0;
  private frameNo = 0; private lastScene: THREE.Scene | null = null; private readonly coarse = matchMedia('(pointer: coarse)').matches;
  /** Frame rate stays bad at the lowest resolution: the game may drop a quality tier. */
  onStruggle: (() => void) | null = null;
  /** GPU context went away (phones do this to background tabs) / came back with everything re-uploaded. */
  onLost: (() => void) | null = null; onRestored: (() => void) | null = null;
  fps = 60; w = 1; h = 1; zoom = 1; onResize: ((w: number, h: number) => void) | null = null;
  /** Skip the viewmodel pass (menus, scope overlay). */
  hideVm = false;

  constructor(public canvas: HTMLCanvasElement) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false }));
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.autoClear = false; r.info.autoReset = false;
    this.bakeRoom(); this.vmScene.environmentIntensity = 0.75;
    this.vmSun = new THREE.DirectionalLight(0xffffff, 2.2); this.vmSun.position.set(-1, 2, 1.2);
    this.vmHemi = new THREE.HemisphereLight(0xcfe4ff, 0x5a4a3a, 0.9);
    this.vmScene.add(this.vmSun, this.vmSun.target, this.vmHemi);
    // iOS reports the new window size late after a rotation; the canvas box itself is always right.
    addEventListener('resize', () => this.resize()); new ResizeObserver(() => this.resize()).observe(canvas);
    // After three's own handlers, which rebuild its state. Rendered textures are gone for good and have to be drawn again.
    canvas.addEventListener('webglcontextlost', () => this.onLost?.());
    canvas.addEventListener('webglcontextrestored', () => { this.composer?.dispose(); this.composer = null; this.bakeRoom(); if (this.skyFor) this.bakeSky(...this.skyFor); this.lastScene = null; this.onRestored?.(); });
    this.resize();
  }
  /**
   * Starting guess only; `onStruggle` steps down if it was too brave. Core counts say little on phones: every iPhone that can run
   * this (Safari 16.4+) reports 4-6 and has a fast GPU, while an 8-core Android can be a budget one, so ask for memory there.
   */
  static detect(): Quality {
    const n = navigator as Navigator & { deviceMemory?: number }, coarse = matchMedia('(pointer: coarse)').matches, cores = n.hardwareConcurrency || 4;
    if (/iP(hone|ad|od)/.test(n.userAgent) || (/Mac/.test(n.userAgent) && n.maxTouchPoints > 1)) return 'medium';
    if (coarse) return cores >= 8 && (n.deviceMemory ?? 8) >= 6 ? 'medium' : 'low';
    return cores >= 6 ? 'high' : 'medium';
  }
  private bakeRoom() {
    this.room?.dispose(); this.pmrem?.dispose(); this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const scene = new RoomEnvironment(); this.room = this.pmrem.fromScene(scene, 0.03); scene.dispose(); this.roomEnv = this.vmScene.environment = this.room.texture;
  }
  setQuality(q: Quality) {
    this.quality = q; this.scale = 1; this.trial = null; this.slow = this.fast = this.struggle = this.calm = 0; this.fps = 60;
    this.composer?.dispose(); this.composer = null;
    if (this.sun) this.setupShadow(this.sun);
    this.resize();
  }
  private sized = '';
  resize() {
    const w = (this.w = Math.max(1, this.canvas.clientWidth || innerWidth)), h = (this.h = Math.max(1, this.canvas.clientHeight || innerHeight)), q = this.quality, phone = this.coarse;
    // A phone at 1x is mush, at 3x a furnace: allow 2x but budget the pixels.
    const cap = q === 'high' ? 2 : q === 'medium' ? (phone ? 2 : 1.5) : phone ? 1.4 : 1, budget = q === 'high' ? 8e6 : q === 'medium' ? (phone ? 1.4e6 : 3.5e6) : phone ? 0.65e6 : 1.5e6;
    const dpr = Math.max(0.6, Math.min(devicePixelRatio || 1, cap, Math.sqrt(budget / (w * h))) * this.scale), key = `${w},${h},${dpr.toFixed(3)}`;
    this.dpr = dpr; if (key !== this.sized) { this.sized = key; this.renderer.setDrawingBufferSize(w, h, dpr); }
    if (this.composer) { this.composer.setPixelRatio(this.dpr); this.composer.setSize(w, h); }
    this.vmCamera.aspect = w / h; this.vmCamera.fov = w < h ? 64 : 55; this.vmCamera.updateProjectionMatrix();
    this.applyFov(); this.onResize?.(w, h);
  }
  applyFov() {
    const a = this.w / this.h, base = clamp((2 * Math.atan(Math.tan(46 * DEG) / a)) / DEG, 56, 80);
    this.camera.fov = (2 * Math.atan(Math.tan((base * DEG) / 2) / this.zoom)) / DEG;
    this.camera.aspect = a; this.camera.updateProjectionMatrix();
  }
  private setupShadow(s: THREE.DirectionalLight) {
    const q = this.quality; s.castShadow = q !== 'low';
    const n = q === 'high' ? 2048 : 1024;
    if (s.shadow.mapSize.x !== n) { s.shadow.mapSize.set(n, n); s.shadow.map?.dispose(); s.shadow.map = null; }
    const c = s.shadow.camera, e = q === 'high' ? 34 : 24;
    c.left = -e; c.right = e; c.top = e; c.bottom = -e; c.near = 1; c.far = 140; c.updateProjectionMatrix();
    s.shadow.bias = -0.0004; s.shadow.normalBias = 0.04;
  }
  /** Sky dome, sun, ambient, fog and reflections for a level scene. */
  applySky(scene: THREE.Scene, d: SkyDef, indoor: boolean) {
    const mat = skyMat(), u = mat.uniforms;
    u.top!.value.set(d.top); u.hor!.value.set(d.horizon); u.gnd!.value.set(d.ground); u.sun!.value.set(...d.sun).normalize(); u.sunC!.value.set(d.sunColor);
    this.sky?.geometry.dispose(); (this.sky?.material as THREE.Material | undefined)?.dispose();
    const sky = (this.sky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), mat)); sky.frustumCulled = false; sky.renderOrder = -10;
    this.bakeSky(scene, d, indoor); this.sun?.dispose(); // frees the last level's shadow map
    const sun = (this.sun = new THREE.DirectionalLight(d.sunColor, d.sunIntensity)); this.sunDir.set(...d.sun).normalize(); this.setupShadow(sun);
    scene.add(sun, sun.target, new THREE.HemisphereLight(d.ambient, d.ground, d.ambientIntensity));
    if (d.fog) scene.fog = new THREE.Fog(d.fog.color, d.fog.near, d.fog.far);
    this.vmSun.color.set(d.sunColor); this.vmSun.intensity = clamp(d.sunIntensity, 1.2, 3); this.vmHemi.color.set(d.ambient);
  }
  /** (Re)draw the reflection map from the sky dome and point the scene at it. */
  private bakeSky(scene: THREE.Scene, d: SkyDef, indoor: boolean) {
    this.skyFor = [scene, d, indoor]; this.envRT?.dispose(); this.envRT = null;
    if (!indoor) { const disc = (this.sky!.material as THREE.ShaderMaterial).uniforms.disc!, env = new THREE.Scene(); disc.value = 0.4; env.add(this.sky!); this.envRT = this.pmrem.fromScene(env, 0.02); disc.value = 1; }
    scene.add(this.sky!); scene.environment = this.envRT?.texture ?? this.roomEnv; scene.environmentIntensity = indoor ? 0.45 : 0.6;
  }
  /** Compile every shader both scenes need without drawing. Resolves when the first frame can be drawn without a stall. */
  async warm(scene: THREE.Scene) {
    const r = this.renderer; if (this.quality === 'high') this.compose(scene, this.camera);
    r.setRenderTarget(this.composer?.renderTarget1 ?? null); // tone mapping is baked into the programs, and differs per target
    const jobs = [r.compileAsync(scene, this.camera), r.compileAsync(this.vmScene, this.vmCamera)]; r.setRenderTarget(null);
    await Promise.race([Promise.all(jobs), new Promise((ok) => setTimeout(ok, 6000))]);
  }
  private compose(scene: THREE.Scene, camera: THREE.Camera) {
    if (this.composer) return; const rt = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, rt); this.composer.setPixelRatio(this.dpr); this.composer.setSize(this.w, this.h);
    this.worldPass = new RenderPass(scene, camera); this.vmPass = new RenderPass(this.vmScene, this.vmCamera); this.vmPass.clear = false; this.vmPass.clearDepth = true;
    this.bloom = new UnrealBloomPass(new THREE.Vector2(this.w / 2, this.h / 2), 0.5, 0.5, 1.3);
    // Glow by how far a pixel is above the threshold, not all or nothing: sunlit porcelain sits at 1.1 and used to fog the whole china shop.
    // The cap keeps a one-pixel glint (they reach 130) from lighting up half the screen.
    this.bloom.materialHighPassFilter.fragmentShader = `uniform sampler2D tDiffuse; uniform float luminosityThreshold; varying vec2 vUv;
      void main(){ vec3 c = min(texture2D(tDiffuse, vUv).rgb, vec3(64.)); float l = dot(c, vec3(.299,.587,.114)); gl_FragColor = vec4(c * clamp(l - luminosityThreshold, 0., 3.) / max(l, 1e-3), 1.); }`;
    for (const p of [this.worldPass, this.vmPass, this.bloom, new OutputPass()]) this.composer.addPass(p);
  }
  /** Keep shadows centred on the player; swing viewmodel light as they turn. */
  follow(p: THREE.Vector3, yaw: number) {
    const s = this.sun; if (!s) return;
    const g = 2, x = Math.round((p.x - Math.sin(yaw) * 10) / g) * g, z = Math.round((p.z - Math.cos(yaw) * 10) / g) * g;
    s.target.position.set(x, 0, z); s.position.copy(this.sunDir).multiplyScalar(70).add(s.target.position);
    this.vmSun.position.copy(this.sunDir).applyAxisAngle(_up, -yaw); this.vmSun.position.y = Math.max(0.5, this.vmSun.position.y); this.vmSun.position.z += 0.5;
    this.vmScene.environmentRotation.y = -yaw;
  }
  /** Viewmodel space -> world space, compensating for the different FOVs so tracers leave the visible muzzle. */
  viewToWorld(v: THREE.Vector3, out = v): THREE.Vector3 {
    const k = Math.tan((this.camera.fov * DEG) / 2) / Math.tan((this.vmCamera.fov * DEG) / 2);
    return out.set(v.x * k, v.y * k, v.z).applyMatrix4(this.camera.matrixWorld);
  }
  viewDirToWorld(v: THREE.Vector3) { return v.transformDirection(this.camera.matrixWorld); }

  render(scene: THREE.Scene, camera: THREE.Camera, withVm: boolean, dt: number) {
    const r = this.renderer; r.info.reset();
    // Phones redraw the shadow map every other frame; the map keeps its own matrix, so shadows trail by 16 ms instead of tearing.
    r.shadowMap.autoUpdate = this.quality === 'high' || !this.coarse; if (scene !== this.lastScene || ++this.frameNo % 2 === 0) r.shadowMap.needsUpdate = true; this.lastScene = scene;
    const vm = withVm && !this.hideVm;
    if (this.quality === 'high') {
      this.compose(scene, camera);
      this.worldPass.scene = scene; this.worldPass.camera = camera as THREE.PerspectiveCamera; this.vmPass.enabled = vm;
      this.composer!.render(dt);
    } else {
      r.setRenderTarget(null); r.clear(); r.render(scene, camera);
      if (vm) { r.clearDepth(); r.render(this.vmScene, this.vmCamera); }
    }
  }
  /** Drop resolution when the frame rate suffers; recover slowly. */
  adapt(dt: number) {
    if (dt <= 0 || dt > 0.5) return;
    this.fps += (1 / dt - this.fps) * 0.05; this.calm = Math.max(0, this.calm - dt);
    if (this.trial && (this.trial.t -= dt) <= 0) {
      const t = this.trial; this.trial = null;
      // No faster with fewer pixels: a 30 Hz low-power mode or a busy CPU. Give the sharpness back and stop fiddling for a while.
      if (this.fps < t.fps * 1.07) { this.scale = t.scale; this.calm = 30; this.resize(); }
    }
    this.struggle = this.fps < 26 ? this.struggle + dt : 0; if (this.struggle > 5) { this.struggle = 0; this.onStruggle?.(); }
    if (this.fps < 45) { this.slow += dt; this.fast = 0; } else if (this.fps > 56) { this.fast += dt; this.slow = 0; } else this.slow = this.fast = 0;
    if (this.slow > 1.5 && !this.trial && !this.calm && this.scale > 0.5) { this.trial = { fps: this.fps, scale: this.scale, t: 1.6 }; this.scale = Math.max(0.5, this.scale * 0.84); this.slow = 0; this.resize(); }
    if (this.fast > 8 && this.scale < 1) { this.scale = Math.min(1, this.scale * 1.1); this.fast = 0; this.resize(); }
  }
}
const _up = new THREE.Vector3(0, 1, 0);
