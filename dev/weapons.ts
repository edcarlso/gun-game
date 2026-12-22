// Contact sheets: call __sheet({ ids, view, cols, fit, finish, ammo }) or __tree([...GunNode], opts).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildGun, getPart } from '../src/guns';
import { WEAPONS } from '../src/guns/weapons';
import type { BuiltGun, FinishId, GunNode } from '../src/core/types';

const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight);
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture;
interface Opts { view?: 'left' | 'right' | 'q' | 'qr' | 'top' | 'front' | 'fps' | 'rear'; cols?: number; scale?: number; finish?: FinishId; finishes?: FinishId[]; markers?: boolean; sockets?: boolean; pose?: (g: BuiltGun, i: number) => void; ads?: boolean }
const guns: BuiltGun[] = [];
const DIR: Record<string, [number, number, number]> = { left: [-1, 0.04, 0], right: [1, 0.04, 0], q: [-1, 0.55, 0.75], qr: [1, 0.45, -0.8], top: [-0.001, 1, 0], front: [-0.5, 0.25, -1], rear: [-0.45, 0.4, 1] };
function tree(nodes: GunNode[], o: Opts = {}) {
  for (const g of guns.splice(0)) g.dispose();
  const s = new THREE.Scene(); s.background = new THREE.Color('#9aa4b2'); s.environment = env; s.environmentIntensity = 0.75;
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-1, 2, 1.2); if (o.view === 'right' || o.view === 'qr') sun.position.x = 1; s.add(sun, new THREE.HemisphereLight(0xcfe4ff, 0x5a4a3a, 0.9));
  const n = nodes.length, cols = o.cols ?? Math.ceil(Math.sqrt(n * 1.7)), rows = Math.ceil(n / cols), W = innerWidth / cols, H = innerHeight / rows, info: unknown[] = [];
  const dir = new THREE.Vector3(...(DIR[o.view ?? 'left'] ?? DIR.left!)).normalize(), cam = new THREE.OrthographicCamera(-innerWidth / 2, innerWidth / 2, innerHeight / 2, -innerHeight / 2, -4000, 4000);
  const look = new THREE.Matrix4().lookAt(dir, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)), q = new THREE.Quaternion().setFromRotationMatrix(look).invert();
  nodes.forEach((t, i) => {
    const t0 = performance.now(), g = buildGun({ id: 'x', name: 'x', tree: t, finish: o.finishes?.[i] ?? o.finish ?? 'stock', stance: 'auto' }), ms = performance.now() - t0; guns.push(g);
    o.pose?.(g, i);
    const h = new THREE.Group(), k = new THREE.Group(); k.quaternion.copy(q); k.add(g.root); h.add(k); h.updateMatrixWorld(true);
    if (o.markers) for (const w of g.weapons) { const put = (x: THREE.Object3D | undefined, c: number) => x && x.add(new THREE.AxesHelper(0.04), new THREE.Mesh(new THREE.SphereGeometry(0.004), new THREE.MeshBasicMaterial({ color: c, depthTest: false }))); Object.values(w.built.anchors ?? {}).forEach((a) => put(a, 0x00ff00)); w.built.muzzles?.forEach((a) => put(a, 0xff0000)); put(w.built.ejector, 0xffff00); }
    if (o.sockets) for (const x of g.sockets) x.object.add(new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), undefined, 0.05, 0xff00ff));
    const b = new THREE.Box3().setFromObject(k, true), z = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), sc = o.scale ?? Math.min((W * 0.92) / z.x, (H * 0.86) / z.y);
    h.scale.setScalar(sc); h.position.set((i % cols + 0.5) * W - innerWidth / 2 - c.x * sc, innerHeight / 2 - (Math.floor(i / cols) + 0.5) * H - c.y * sc, 0); s.add(h);
    let tris = 0, draws = 0; g.root.traverseVisible((m) => { const me = m as THREE.Mesh; if (me.isMesh) { if (!me.layers.mask) return; draws++; tris += (me.geometry.attributes.position!.count / 3) * ((me as THREE.InstancedMesh).count ?? 1); } });
    info.push(`${t.part} ${Math.round(tris)}t ${draws}d ${ms.toFixed(0)}ms len${(g.bounds.max.z - g.bounds.min.z).toFixed(2)} w${g.weapons.length}`);
  });
  r.render(s, cam); return info;
}
/** First-person look: gun at the hip or down the sights. */
function fps(t: GunNode, o: Opts = {}) {
  for (const g of guns.splice(0)) g.dispose();
  const s = new THREE.Scene(); s.background = new THREE.Color('#9db7cf'); s.environment = env; s.environmentIntensity = 0.75; const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-1, 2, 1.2); s.add(sun, new THREE.HemisphereLight(0xcfe4ff, 0x5a4a3a, 0.9));
  const g = buildGun({ id: 'x', name: 'x', tree: t, finish: o.finish ?? 'stock', stance: 'auto' }); guns.push(g); o.pose?.(g, 0); s.add(g.root); g.root.updateMatrixWorld(true);
  if (o.ads) g.root.position.copy(g.optics[0]!.eye.getWorldPosition(new THREE.Vector3())).negate(); else g.root.position.set(0.13, -0.2, g.size === 'handgun' ? -0.45 : -0.32);
  r.render(s, new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.01, 20)); return g.optics.map((x) => [x.path, x.zoom]);
}
/** Grid of first-person views, at the hip or down the sights. */
function fpsSheet(nodes: GunNode[], cols: number, o: Opts = {}) {
  for (const g of guns.splice(0)) g.dispose();
  const W = innerWidth / cols, H = innerHeight / Math.ceil(nodes.length / cols); r.setScissorTest(true);
  nodes.forEach((t, i) => {
    const s = new THREE.Scene(); s.background = new THREE.Color(i % 2 ? '#9db7cf' : '#a9c3d9'); s.environment = env; s.environmentIntensity = 0.75; const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-1, 2, 1.2); s.add(sun, new THREE.HemisphereLight(0xcfe4ff, 0x5a4a3a, 0.9));
    const g = buildGun({ id: 'x', name: 'x', tree: t, finish: o.finish ?? 'stock', stance: 'auto' }); guns.push(g); o.pose?.(g, i); s.add(g.root); g.root.updateMatrixWorld(true);
    if (o.ads) g.root.position.copy(g.optics[0]!.eye.getWorldPosition(new THREE.Vector3())).negate(); else g.root.position.set(0.16, -0.2, g.size === 'handgun' ? -0.45 : -0.36);
    const x = (i % cols) * W, y = innerHeight - (Math.floor(i / cols) + 1) * H; r.setViewport(x, y, W, H); r.setScissor(x, y, W, H); r.render(s, new THREE.PerspectiveCamera(o.ads ? 40 : 60, W / H, 0.01, 20));
  });
  r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight);
}
Object.assign(window, { __fpsSheet: fpsSheet, __tree: tree, __fps: fps, __sheet: (o: Opts & { ids?: string[] } = {}) => tree((o.ids ?? WEAPONS.map((w) => w.id)).map((id) => ({ part: id as never })), o), __guns: guns, __getPart: getPart, THREE });
