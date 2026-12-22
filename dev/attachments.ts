/** Contact sheet of every attachment. window.sheet({ ids, cols, yaw, pitch, fired, finish }) */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ATTACHMENTS } from '../src/guns/attachments';
import { partCtx } from '../src/guns/finishes';
import type { FinishId } from '../src/core/types';

const canvas = document.getElementById('c') as HTMLCanvasElement, r = new THREE.WebGLRenderer({ canvas, antialias: true });
r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setScissorTest(true);
const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture;
const w = window as unknown as Record<string, unknown>;
w.sheet = (o: { ids?: string[]; kind?: string; cols?: number; yaw?: number; pitch?: number; fired?: number; finish?: FinishId } = {}) => {
  const list = ATTACHMENTS.filter((a) => (o.ids ? o.ids.includes(a.id) : o.kind ? a.kind === o.kind : true)), cols = o.cols ?? Math.ceil(Math.sqrt(list.length * 1.6)), rows = Math.ceil(list.length / cols), W = innerWidth / cols, H = innerHeight / rows, L = document.getElementById('l')!;
  L.innerHTML = ''; const info: string[] = [];
  list.forEach((d, i) => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x4b5058); scene.environment = env; const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(1, 2, 1.2); scene.add(sun, new THREE.HemisphereLight(0xcfe4ff, 0x5a4a3a, 0.9));
    const b = d.build(partCtx(o.finish ?? 'stock')); scene.add(b.group); scene.updateMatrixWorld(true);
    if (b.tick) for (let k = 0; k < 20; k++) { b.tick(1 / 60, 1 + k / 60, o.fired !== undefined && k > 14 ? (k - 15) / 60 : 99); scene.updateMatrixWorld(true); }
    const box = new THREE.Box3().setFromObject(b.group), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), R = s.length() / 2, cam = new THREE.PerspectiveCamera(28, W / H, 0.01, 20), yaw = o.yaw ?? 0.75, p = o.pitch ?? 0.35, D = (R / Math.sin((14 * Math.PI) / 180)) * Math.max(1, H / W) * 0.92;
    cam.position.set(c.x + Math.cos(p) * Math.cos(yaw) * D, c.y + Math.sin(p) * D, c.z - Math.cos(p) * Math.sin(yaw) * D); cam.lookAt(c);
    const x = (i % cols) * W, y = Math.floor(i / cols) * H; r.setViewport(x, innerHeight - y - H, W, H); r.setScissor(x, innerHeight - y - H, W, H); r.render(scene, cam);
    info.push(`${d.id} ${r.info.render.triangles}t ${r.info.render.calls}dc ${s.toArray().map((v) => v.toFixed(2)).join('x')}`);
    const e = document.createElement('div'); e.style.cssText = `left:${x + 6}px;top:${y + 4}px`; e.textContent = d.id; L.append(e);
  });
  return info;
};
(w.sheet as () => void)();
