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
  roomEnv: THREE.Texture;
  private pmrem: THREE.PMREMGenerator;
  private composer: EffectComposer | null = null;
  private worldPass!: RenderPass; private vmPass!: RenderPass; private bloom!: UnrealBloomPass;
  private vmSun: THREE.DirectionalLight; private vmHemi: THREE.HemisphereLight;
  private sky: THREE.Mesh | null = null; private sun: THREE.DirectionalLight | null = null; private sunDir = new THREE.Vector3(0.4, 1, 0.3);
  private envRT: THREE.WebGLRenderTarget | null = null;
  private dpr = 1; private maxDpr = 1; private slow = 0; private fast = 0;
  fps = 60; w = 1; h = 1; zoom = 1; onResize: ((w: number, h: number) => void) | null = null;
  /** Skip the viewmodel pass (menus, scope overlay). */
  hideVm = false;

  constructor(public canvas: HTMLCanvasElement) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false }));
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.autoClear = false; r.info.autoReset = false;
    this.pmrem = new THREE.PMREMGenerator(r);
    const room = new RoomEnvironment();
    this.roomEnv = this.pmrem.fromScene(room, 0.03).texture;
    this.vmScene.environment = this.roomEnv; this.vmScene.environmentIntensity = 0.75;
    this.vmSun = new THREE.DirectionalLight(0xffffff, 2.2); this.vmSun.position.set(-1, 2, 1.2);
    this.vmHemi = new THREE.HemisphereLight(0xcfe4ff, 0x5a4a3a, 0.9);
    this.vmScene.add(this.vmSun, this.vmSun.target, this.vmHemi);
    addEventListener('resize', () => this.resize()); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    this.resize();
  }
  static detect(): Quality {
    const coarse = matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4;
    if (coarse) return cores >= 6 ? 'medium' : 'low';
    return cores >= 6 ? 'high' : 'medium';
  }
  setQuality(q: Quality) {
    this.quality = q;
    this.maxDpr = Math.min(devicePixelRatio || 1, q === 'high' ? 2 : q === 'medium' ? 1.5 : 1);
    this.dpr = this.maxDpr;
    this.composer?.dispose(); this.composer = null;
    if (this.sun) this.setupShadow(this.sun);
    this.resize();
  }
  resize() {
    const w = (this.w = Math.max(1, innerWidth)), h = (this.h = Math.max(1, innerHeight));
    this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false);
    this.composer?.setPixelRatio(this.dpr); this.composer?.setSize(w, h);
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
    const envScene = new THREE.Scene(); u.disc!.value = 0.4; envScene.add(sky);
    this.envRT?.dispose(); this.envRT = this.pmrem.fromScene(envScene, 0.02); u.disc!.value = 1;
    scene.add(sky);
    scene.environment = indoor ? this.roomEnv : this.envRT.texture; scene.environmentIntensity = indoor ? 0.45 : 0.6;
    const sun = (this.sun = new THREE.DirectionalLight(d.sunColor, d.sunIntensity)); this.sunDir.set(...d.sun).normalize(); this.setupShadow(sun);
    scene.add(sun, sun.target, new THREE.HemisphereLight(d.ambient, d.ground, d.ambientIntensity));
    if (d.fog) scene.fog = new THREE.Fog(d.fog.color, d.fog.near, d.fog.far);
    this.vmSun.color.set(d.sunColor); this.vmSun.intensity = clamp(d.sunIntensity, 1.2, 3); this.vmHemi.color.set(d.ambient);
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
    const vm = withVm && !this.hideVm;
    if (this.quality === 'high') {
      if (!this.composer) {
        const rt = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, samples: 4 });
        this.composer = new EffectComposer(r, rt); this.composer.setPixelRatio(this.dpr); this.composer.setSize(this.w, this.h);
        this.worldPass = new RenderPass(scene, camera); this.vmPass = new RenderPass(this.vmScene, this.vmCamera); this.vmPass.clear = false; this.vmPass.clearDepth = true;
        this.bloom = new UnrealBloomPass(new THREE.Vector2(this.w / 2, this.h / 2), 0.42, 0.5, 1.0);
        for (const p of [this.worldPass, this.vmPass, this.bloom, new OutputPass()]) this.composer.addPass(p);
      }
      this.worldPass.scene = scene; this.worldPass.camera = camera as THREE.PerspectiveCamera; this.vmPass.enabled = vm;
      this.composer.render(dt);
    } else {
      r.setRenderTarget(null); r.clear(); r.render(scene, camera);
      if (vm) { r.clearDepth(); r.render(this.vmScene, this.vmCamera); }
    }
  }
  /** Drop resolution when the frame rate suffers; recover slowly. */
  adapt(dt: number) {
    if (dt <= 0 || dt > 0.5) return;
    this.fps += (1 / dt - this.fps) * 0.05;
    if (this.fps < 40) { this.slow += dt; this.fast = 0; } else if (this.fps > 56) { this.fast += dt; this.slow = 0; } else this.slow = this.fast = 0;
    let n = this.dpr;
    if (this.slow > 1.5) { n = Math.max(0.6, this.dpr * 0.85); this.slow = 0; }
    if (this.fast > 8) { n = Math.min(this.maxDpr, this.dpr * 1.1); this.fast = 0; }
    if (Math.abs(n - this.dpr) > 0.01) { this.dpr = n; this.resize(); }
  }
}
const _up = new THREE.Vector3(0, 1, 0);
