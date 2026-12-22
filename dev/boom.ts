// Harness. ?ids=a,b&cols=4&yaw=0.6[&all=1 for every variant][&col=1 colliders]  -> contact sheet with a 1.7 m striped post
//          ?live=1 -> window.kill(ids, opts) runs a real World and freezes at the requested time.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BOOM } from '../src/props/boom';
import { BOOM_PROP_IDS, type PropId } from '../src/core/catalog';
import type { AudioApi, ColliderSpec, FxApi, Prop } from '../src/core/types';

const q = new URLSearchParams(location.search), W = innerWidth, H = innerHeight;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H); document.body.append(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture;
const missing = BOOM_PROP_IDS.filter((i) => !BOOM.some((b) => b.id === i));
if (missing.length) console.error('missing ' + missing);

function lit(s: THREE.Scene, c = new THREE.Vector3(), e = 8) {
  s.environment = env; s.environmentIntensity = 0.6; s.background = new THREE.Color('#9ec4d8');
  const d = new THREE.DirectionalLight(0xfff0d8, 2.6); d.position.set(5, 9, 6).multiplyScalar(Math.max(1, e / 8)).add(c); d.target.position.copy(c); d.castShadow = true;
  Object.assign(d.shadow.camera, { left: -e, right: e, top: e, bottom: -e, far: 90 }); d.shadow.mapSize.set(1024, 1024); d.shadow.normalBias = 0.03;
  s.add(d, d.target, new THREE.HemisphereLight(0xcfe8ff, 0x6a5a48, 0.8));
}
function wire(k: ColliderSpec) {
  const g = k.k === 'box' ? new THREE.BoxGeometry(k.half[0] * 2, k.half[1] * 2, k.half[2] * 2) : k.k === 'cyl' ? new THREE.CylinderGeometry(k.r, k.r, k.h, 14) : new THREE.SphereGeometry(k.r, 12, 8);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#f0f', wireframe: true }));
  if (k.k === 'box') m.rotation.set(k.rx ?? 0, k.ry ?? 0, k.rz ?? 0);
  if (k.k === 'cyl' && k.axis === 'x') m.rotation.z = Math.PI / 2;
  if (k.k === 'cyl' && k.axis === 'z') m.rotation.x = Math.PI / 2;
  if (k.p) m.position.set(k.p[0], k.p[1], k.p[2]);
  return m;
}

function sheet() {
  const ids = (q.get('ids')?.split(',') ?? BOOM_PROP_IDS) as PropId[], items: [PropId, number][] = [];
  for (const id of ids) { const n = q.get('all') ? BOOM.find((b) => b.id === id)!.variants ?? 1 : 1; for (let v = 0; v < n; v++) items.push([id, v]); }
  const cols = +(q.get('cols') ?? Math.ceil(Math.sqrt(items.length * 1.6))), rows = Math.ceil(items.length / cols), cw = W / cols, ch = H / rows, yaw = +(q.get('yaw') ?? 0.65), stats: string[] = [];
  r.setScissorTest(true);
  items.forEach(([id, v], i) => {
    const d = BOOM.find((b) => b.id === id)!, s = new THREE.Scene(), o = d.model(v), b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), size = b.getSize(new THREE.Vector3()), R = size.length() / 2;
    lit(s, c, R * 1.4); s.add(o);
    let tris = 0, draws = 0;
    o.traverse((m) => { const g = (m as THREE.Mesh).geometry; if (g) { draws++; tris += (g.index?.count ?? g.attributes.position!.count) / 3; } });
    stats.push(`${id}:${Math.round(tris)}t/${draws}d/${size.toArray().map((x) => x.toFixed(1)).join('x')}`);
    const f = new THREE.Mesh(new THREE.CircleGeometry(Math.max(2, R * 2.5), 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b9a888', roughness: 1 })); f.receiveShadow = true; s.add(f);
    if (R > 0.7) for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), new THREE.MeshStandardMaterial({ color: k % 2 ? '#fff' : '#e33' })); p.position.set(b.min.x - 0.35, 0.17 + k * 0.34, b.max.z * 0.5); s.add(p); }
    if (q.get('col')) for (const k of (typeof d.colliders === 'function' ? d.colliders(v) : d.colliders) ?? []) s.add(wire(k));
    const cam = new THREE.PerspectiveCamera(30, cw / ch, 0.05, 300), dist = (R / Math.sin(0.262)) * +(q.get('zoom') ?? 0.95);
    cam.position.set(Math.sin(yaw), +(q.get('pitch') ?? 0.36), Math.cos(yaw)).normalize().multiplyScalar(dist).add(c); cam.lookAt(c);
    const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
    r.setViewport(x, H - y - ch, cw, ch); r.setScissor(x, H - y - ch, cw, ch); r.render(s, cam);
    const l = document.createElement('div'); l.className = 'l'; l.style.cssText = `left:${x + 5}px;top:${y + 3}px`; l.textContent = `${id}${v ? '#' + v : ''} "${d.name}" $${d.value}`; document.body.append(l);
  });
  Object.assign(window, { stats });
}

interface KillOpts { how?: 'shot' | 'big' | 'blast' | 'fire' | 'script'; at?: number; n?: number; dist?: number; h?: number; draw?: boolean; asleep?: boolean; gap?: number; v?: number; dmg?: number; yaw?: number }
async function live() {
  await RAPIER.init();
  const { World } = await import('../src/game/world'), { Projectiles } = await import('../src/game/projectiles');
  // Silent stand-ins: audio always, effects only when the real module will not load.
  const nop = () => {}, mute = new Proxy({}, { get: (_t, k) => (k === 'loop' || k === 'fire' || k === 'jet' ? () => ({ set: nop, stop: nop, move: nop }) : nop) });
  const createFx = await import('../src/fx').then((m) => m.createFx, (e) => { console.warn('fx stubbed: ' + e); return null; });
  /** Runs until `at` seconds after the first prop dies (negative: seconds into its countdown), then draws that instant. */
  const kill = (ids: string, o: KillOpts = {}) => {
    const host = new THREE.Scene(), fx = createFx ? createFx(host, new THREE.Scene()) : (new Proxy({ explosion: nop } as object, { get: (o, k) => Reflect.get(o, k) ?? Reflect.get(mute, k) }) as FxApi), au = mute as AudioApi;
    let kills = 0, bonus = '', launches = 0, booms = 0;
    const ex = fx.explosion.bind(fx); fx.explosion = (a, b, c) => { booms++; ex(a, b, c); };
    const w = new World(fx, au, { kill: () => { kills++; }, armor: () => {}, shake: () => {}, slowmo: () => {}, bonus: (_p, l) => { bonus += l + ' '; }, launch: (k, p, v, s) => { launches++; proj.add(k, p, v, s); } });
    const proj = new Projectiles(w, () => {});
    w.scene.add(host); lit(w.scene, new THREE.Vector3(), 16); w.ground(80, ['matte', '#b9a888']); w.playerPos.set(0, 0, 12);
    const list = ids.split(','), ps: Prop[] = [], n = o.n ?? 1;
    const big = Math.max(...list.map((i) => { const b = new THREE.Box3().setFromObject(BOOM.find((d) => d.id === i)!.model(0)).getSize(new THREE.Vector3()); return Math.max(b.x, b.z); })), gap = o.gap ?? big + 0.4;
    list.forEach((id, k) => { for (let i = 0; i < n; i++) ps.push(w.spawn(id as PropId, [((i % 5) - (Math.min(5, n) - 1) / 2) * gap, 0, -k * gap - Math.floor(i / 5) * gap], { asleep: o.asleep, variant: o.v, ry: o.yaw ?? 0.5 })); });
    w.ready = true; w.phys.step();
    const cam = new THREE.PerspectiveCamera(60, W / H, 0.1, 300), D = o.dist ?? 5 + big * 1.8; cam.position.set(D * 0.35, o.h ?? D * 0.32, D); cam.lookAt(0, D * 0.14, 0); cam.updateMatrixWorld();
    const how = o.how ?? 'shot', t0 = performance.now(), T = o.at ?? 1, p = ps[0]!, dt = 1 / 60;
    let shots = 0, dead = -1, t = 0, cd = 0, doomT = 0;
    const hit = () => {
      const from = cam.position.clone().setY(1.6), d = p.center.clone().sub(from).normalize(), h = w.raycast(from, d, 100);
      if (h?.surf.kind !== 'prop') return;
      fx.impact(h.point, h.normal, 'metal', 1); w.push(h.surf.prop, d.clone().multiplyScalar(1.5), h.point);
      w.damage(h.surf.prop, { damage: o.dmg ?? (how === 'big' ? 450 : 20), point: h.point, normal: h.normal, dir: d, source: 'bullet', impulse: 1.5 }); shots++;
    };
    if (how === 'blast') w.explode(p.center.clone().add(new THREE.Vector3(0.8, -0.2, 0.8)), { style: 'he', radius: 7, damage: 3500, force: 14 });
    if (how === 'script') w.destroy(p);
    if (how === 'fire') w.ignite(p);
    for (let guard = 0; guard < 3600; guard++) {
      if ((how === 'shot' || how === 'big') && p.alive && p.state.doom === undefined && (cd -= dt) <= 0) { cd = 0.12; hit(); }
      if (dead < 0 && !p.alive) dead = t;
      if (dead >= 0 && t - dead >= T) break;
      if (p.state.doom !== undefined && T < 0 && (doomT += dt) > -T) break;
      w.update(dt); proj.update(dt); fx.update(dt, cam); t += dt;
    }
    if (o.draw !== false) { r.setScissorTest(false); r.setViewport(0, 0, W, H); r.render(w.scene, cam); }
    const internals = w as unknown as { debrisList: unknown[] }, flying = proj as unknown as { list: unknown[] };
    const res = { ids, how, shots, dead: +dead.toFixed(2), kills, of: ps.length, launches, booms, bonus, debris: internals.debrisList.length, live: flying.list.length, ms: Math.round(performance.now() - t0) };
    proj.clear(); fx.clear(); w.dispose(); return res;
  };
  Object.assign(window, { kill });
}
if (q.get('live')) void live(); else sheet();
