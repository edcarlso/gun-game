/** Contact sheets: ?ids=a,b,c  [&yaw=0.5] [&pitch=0.25] [&zoom=1] [&one=1 (first variant only)] ; ?atlas=1 ; ?world=1 exposes window.lab() for destruction tests. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SMASH as SMALL } from '../src/props/smash';
import { VENUES } from '../src/props/venues';
import { atlasCanvas } from '../src/props/smash/atlas';
import { World } from '../src/game/world';
import type { AudioApi, FxApi, HitInfo } from '../src/core/types';

const SMASH = [...SMALL, ...VENUES];
const q = new URLSearchParams(location.search), num = (k: string, d: number) => +(q.get(k) ?? d);
const canvas = document.getElementById('c') as HTMLCanvasElement, labels = document.getElementById('l')!;
const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.autoClear = false; r.info.autoReset = false;
const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture;
function stage() {
  const s = new THREE.Scene(); s.environment = env; s.environmentIntensity = 0.6;
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.01; s.add(sun, sun.target, new THREE.HemisphereLight(0xcfe4ff, 0x8a7a6a, 0.8));
  return { s, sun };
}
function sheet() {
  const ids = q.get('ids')?.split(','), items = SMASH.filter((d) => !ids || ids.includes(d.id)).flatMap((d) => Array.from({ length: q.get('one') ? 1 : d.variants ?? 1 }, (_, v) => ({ d, v })));
  const n = items.length, W = innerWidth, H = innerHeight; let cols = 1; while (Math.floor(W / cols) * 0 + Math.ceil(n / cols) * (W / cols) > H * 1.02 && cols < 40) cols++;
  const cw = W / cols, ch = H / Math.ceil(n / cols), out: string[] = [];
  r.setClearColor(0x9fb0bd); r.clear();
  items.forEach(({ d, v }, i) => {
    const { s, sun } = stage(), o = d.model(v), b = new THREE.Box3().setFromObject(o, true), c = b.getCenter(new THREE.Vector3()), rad = b.getSize(new THREE.Vector3()).length() / 2; s.add(o);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(rad * 3, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb9b2a4, roughness: 0.9 })); fl.position.y = b.min.y - 0.0005; fl.receiveShadow = true; s.add(fl);
    sun.position.copy(c).add(new THREE.Vector3(1.1, 1.8, 1.4).multiplyScalar(rad * 2)); sun.target.position.copy(c); const sc = sun.shadow.camera; sc.left = sc.bottom = -rad * 1.3; sc.right = sc.top = rad * 1.3; sc.near = rad * 0.5; sc.far = rad * 10; sc.updateProjectionMatrix();
    const cam = new THREE.PerspectiveCamera(28, cw / ch, rad * 0.05, rad * 40), yaw = num('yaw', 0.5), pit = num('pitch', 0.22), dist = (rad / Math.sin((14 * Math.PI) / 180) / num('zoom', 1)) * Math.max(1, ch / cw);
    cam.position.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)).multiplyScalar(dist).add(c); cam.lookAt(c);
    const x = (i % cols) * cw, y = H - (Math.floor(i / cols) + 1) * ch; r.setViewport(x, y, cw, ch); r.setScissor(x, y, cw, ch); r.setScissorTest(true); r.info.reset(); r.render(s, cam);
    let tri = 0, dc = 0; o.traverse((m) => { const g = (m as THREE.Mesh).geometry; if (g) { dc++; tri += (g.index?.count ?? g.attributes.position!.count) / 3; } });
    const sz = b.getSize(new THREE.Vector3()); out.push(`${d.id}:${v} ${tri}t ${dc}d ${sz.x.toFixed(2)}x${sz.y.toFixed(2)}x${sz.z.toFixed(2)}`);
    const l = document.createElement('div'); l.style.left = x + 4 + 'px'; l.style.top = Math.floor(i / cols) * ch + 3 + 'px'; l.textContent = `${d.id}${v ? ':' + v : ''} ${tri}t ${dc}d`; labels.append(l);
  });
  (window as any).info = out;
}

// ── destruction lab: real World physics, call-counting fx/audio stubs ──
function lab() {
  const calls: Record<string, number> = {}, tick = (k: string) => { calls[k] = (calls[k] ?? 0) + 1; };
  const stub = (pre: string, handles: string[]) => new Proxy({}, { get: (_, k: string) => (...a: unknown[]) => { tick(`${pre}.${k}${typeof a[0] === 'string' ? ':' + a[0] : typeof a[1] === 'string' ? ':' + a[1] : ''}`); return handles.includes(k) ? { stop() {}, move() {}, set() {} } : undefined; } });
  const { s, sun } = stage(); sun.position.set(6, 10, 8); const c = sun.shadow.camera; c.left = c.bottom = -8; c.right = c.top = 8; c.updateProjectionMatrix();
  const kills: string[] = [], bonus: string[] = [];
  const w = new World(stub('fx', ['fire', 'jet']) as unknown as FxApi, stub('au', ['loop']) as unknown as AudioApi, { kill: (p) => kills.push(p.def.id), armor: () => tick('armor'), shake: () => {}, slowmo: () => {}, bonus: (_p, l, v) => bonus.push(`${l}:${v}`), launch: () => tick('launch') });
  w.scene.environment = env; w.scene.environmentIntensity = 0.6; for (const x of [...s.children]) w.scene.add(x); w.ground(40, ['matte', '#a9a294']); w.maxDebris = 60;
  const run = (sec: number) => { for (let i = 0; i < sec * 60; i++) w.update(1 / 60); };
  const bullet = (p: any, dmg = 20, off = [0, 0, 0]): void => { if (!p.alive) return; const pt = p.center.clone(); pt.x += off[0]!; pt.y += off[1]!; pt.z += off[2]! + p.size.z / 2; const dir = new THREE.Vector3(0, 0, -1); w.push(p, dir.clone().multiplyScalar(Math.min(1.5, p.def.mass * 7)), pt); w.damage(p, { damage: dmg, point: pt, normal: dir.clone().negate(), dir, source: 'bullet', impulse: 1.5 } as HitInfo); };
  const draw = (pos: number[], look: number[], fov = 50) => { const cam = new THREE.PerspectiveCamera(fov, innerWidth / innerHeight, 0.05, 100); cam.position.set(pos[0]!, pos[1]!, pos[2]!); cam.lookAt(look[0]!, look[1]!, look[2]!); r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight); r.setClearColor(0x9fc4e0); r.clear(); r.info.reset(); r.render(w.scene, cam); return [r.info.render.calls, r.info.render.triangles]; };
  return { w, run, bullet, draw, kills, bonus, calls, THREE };
}
/** Destroys every prop five ways and reports anything odd. */
function torture(only?: string[]) {
  const res: Record<string, string> = {};
  for (const d of SMASH) {
    if (only && !only.includes(d.id)) continue;
    const out: string[] = [];
    for (const mode of ['rest', 'bullet', 'magnum', 'blast', 'fire', 'script']) {
      const L = lab();
      try {
        const p = L.w.spawn(d.id, [0, d.hang !== undefined ? 6 : 0, 0], { variant: Math.floor(Math.random() * (d.variants ?? 1)) }) as any; L.run(0.5);
        if (mode === 'rest') { const y = p.pos.y; p.body.wakeUp?.(); L.run(1.5); if (!p.alive) out.push('DIES AT REST'); else if (d.hang === undefined && Math.abs(p.pos.y - y) > 0.03) out.push(`settles ${(p.pos.y - y).toFixed(3)}`); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(p.quat).y; if (up < 0.95) out.push(`TIPS ${up.toFixed(2)}`); continue; }
        let n = 0;
        if (mode === 'bullet' || mode === 'magnum') { const dm = mode === 'bullet' ? 20 : 65; while (p.alive && n < 80) { L.bullet(p, dm); n++; L.run(0.12); } if (mode === 'bullet' || p.alive) out.push(`${mode}s ${p.alive ? 'NEVER' : n}`); }
        if (mode === 'blast') { while (p.alive && n < 12) { L.w.explode(new THREE.Vector3(0.6, 0.4 + (d.hang !== undefined ? 4 : 0), 0.8), { style: 'he', radius: 5, damage: 700, force: 9 }); n++; L.run(0.2); } if (n > 1) out.push(`blasts ${p.alive ? 'NEVER' : n}`); }
        if (mode === 'fire') { L.w.damage(p, { damage: 5, source: 'fire', incendiary: true }); let t = 0; while (p.alive && t < 10) { L.run(0.5); t += 0.5; } out.push(d.burns ? `burns ${p.alive ? 'NEVER' : t + 's'}` : ''); }
        if (mode === 'script') L.w.destroy(p);
        L.run(mode === 'script' ? 9 : 1); const nan = [...L.w.props.values()].some((x) => Number.isNaN(x.pos.x)); if (nan) out.push('NaN'); const left = [...L.w.props.values()].length; if (mode === 'script' && left) out.push(`left ${left}`);
        if (mode === 'bullet' && L.bonus.length) out.push(L.bonus.join('|').slice(0, 90));
      } catch (e) { out.push(`${mode} THREW ${(e as Error).stack?.slice(0, 300)}`); }
      L.w.dispose();
    }
    res[d.id] = out.filter(Boolean).join('; ');
  }
  return res;
}
Object.assign(window, { lab, torture, SMASH, THREE });
import('@dimforge/rapier3d-compat').then(async (R) => {
  await R.default.init();
  if (q.get('atlas')) { const c = atlasCanvas(); c.style.cssText = `position:absolute;left:0;top:0;height:${innerHeight}px;background:#444`; document.body.append(c); }
  else if (!q.get('world')) sheet();
  (window as any).ready = true;
});
