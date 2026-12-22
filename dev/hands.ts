import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Arm } from '../src/hands/arm';
import { POSES } from '../src/hands/poses';
import { ViewModel } from '../src/hands/viewmodel';
import { GunInfo } from '../src/hands/gunInfo';
import { Act } from '../src/hands/reloads/act';
import { Timeline } from '../src/hands/timeline';
import { debugStyle, stylesFor, twinStylesFor } from '../src/hands/reloads';
import { FLOURISHES, flourishDebug } from '../src/hands/moves';
import { AKIMBO, STANCE_NAMES } from '../src/hands/stances';
import { buildGun } from '../src/guns';
import type { AudioApi, BuiltGun, GunNode, StanceId, ViewFrame } from '../src/core/types';

/** Contact-sheet harness. window.H: poses(), and once the viewmodel exists stances() / film(). */
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true });
r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0x6b7f8c); r.setScissorTest(true);
const scene = new THREE.Scene(); scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.75;
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-1, 2, 1.2); scene.add(sun, new THREE.HemisphereLight(0xcfe4ff, 0x5a4a3a, 0.9));
const T = document.getElementById('t')!, W = innerWidth, HH = innerHeight;
export function grid(n: number, cols: number, draw: (i: number, aspect: number) => string, cam: THREE.PerspectiveCamera) {
  const rows = Math.ceil(n / cols), w = Math.floor(W / cols), h = Math.floor(HH / rows); T.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const x = (i % cols) * w, y = Math.floor(i / cols) * h; cam.aspect = w / h; cam.updateProjectionMatrix(); const label = draw(i, w / h);
    r.setViewport(x, HH - y - h, w - 2, h - 2); r.setScissor(x, HH - y - h, w - 2, h - 2); r.render(scene, cam);
    const c = document.createElement('div'); c.style.left = x + w / 2 - 4 + 'px'; c.style.top = y + h / 2 - 8 + 'px'; c.textContent = '+'; T.append(c);
    const d = document.createElement('div'); d.style.left = x + 4 + 'px'; d.style.top = y + 2 + 'px'; d.textContent = label; T.append(d);
  }
}
const audio = new Proxy({}, { get: () => () => ({ set() {}, stop() {} }) }) as AudioApi;
let vm: ViewModel | null = null, R: BuiltGun, L: BuiltGun | null = null, time = 0; const cam = new THREE.PerspectiveCamera(55, 1, 0.01, 20);
const treeOf = (g: string | GunNode): GunNode => (typeof g === 'string' ? { part: g as never } : g);
const build = (g: string | GunNode) => buildGun({ id: 'x', name: 'x', tree: treeOf(g), finish: 'stock', stance: 'auto' });
const frame = (o: Partial<ViewFrame> = {}): ViewFrame => ({ dt: 1 / 60, time, aim: false, sprint: false, grounded: true, firing: false, speed01: 0, lookDX: 0, lookDY: 0, velY: 0, aspect: cam.aspect, ...o });
const step = (secs: number, o: Partial<ViewFrame> = {}) => { const n = Math.max(1, Math.round(secs * 60)); for (let i = 0; i < n; i++) { time += 1 / 60; vm!.update(frame(o)); R.update(1 / 60, time); L?.update(1 / 60, time); } vm!.object.updateMatrixWorld(true); };
function setup(g: string | GunNode, stance: StanceId | '', aspect: number, empty = false) {
  if (!vm) { vm = new ViewModel(audio); scene.add(vm.object); } const o = [R, L]; cam.aspect = aspect; cam.fov = aspect < 1 ? 64 : 55; R = build(g); const st = stance || vm.stancesFor(R, false)[0]!; L = AKIMBO.has(st) ? build(g) : null; (vm as unknown as { aspect: number }).aspect = aspect; vm.equip(R, L, st); for (const x of o) x?.dispose(); step(1.2); if (empty) for (const x of [R, L]) x?.weapons.forEach((_, i) => x.setAmmo(i, 0)); step(0.3); return st;
}
const aspectFor = (n: number, cols: number) => Math.floor(W / cols) / Math.floor(HH / Math.ceil(n / cols));
const H = {
  /** Every stance for one gun. o.aim / o.fire / o.sprint / o.cols */
  stances(g: string | GunNode, o: { aim?: boolean; fire?: boolean; sprint?: boolean; cols?: number; only?: StanceId[] } = {}) {
    const list = o.only ?? (vm ??= (() => { const v = new ViewModel(audio); scene.add(v.object); return v; })()).stancesFor(build(g), true), cols = o.cols ?? Math.ceil(Math.sqrt(list.length)), a = aspectFor(list.length, cols);
    grid(list.length, cols, (i) => { setup(g, list[i]!, a); if (o.aim) step(0.7, { aim: true }); if (o.sprint) step(0.6, { sprint: true, speed01: 1 }); if (o.fire) { vm!.kick('right', R.weapons[0]!.stats.recoil); if (L) vm!.kick('left', R.weapons[0]!.stats.recoil); step(0.05, { firing: true }); } return `${list[i]} ${STANCE_NAMES[list[i]!]}`; }, cam); return list;
  },
  /** Different guns, default stance unless given. */
  guns(ids: (string | GunNode)[], stance: StanceId | '' = '', o: { cols?: number; aim?: boolean } = {}) { const cols = o.cols ?? Math.ceil(Math.sqrt(ids.length)), a = aspectFor(ids.length, cols); grid(ids.length, cols, (i) => { const s = setup(ids[i]!, stance, a); if (o.aim) step(0.7, { aim: true }); return `${treeOf(ids[i]!).part} ${s}`; }, cam); },
  /** Reload filmstrip. */
  film(g: string | GunNode, style: string, o: { stance?: StanceId; n?: number; cols?: number; weapons?: number[]; from?: number; to?: number; loaded?: boolean } = {}) {
    const n = o.n ?? 10, cols = o.cols ?? 5, a = aspectFor(n, cols); setup(g, o.stance ?? '', a, !o.loaded); debugStyle.force = style; const log: string[] = []; let name = ''; const w = o.weapons ?? [0]; name = vm!.reload(w, 1, (i) => log.push('loaded' + i), () => log.push('done')); const tl = (vm as unknown as { tl: Timeline }).tl, real = tl.dur / tl.rate, t0 = o.from ?? 0.05, t1 = o.to ?? 1; let at = 0;
    grid(n, cols, (i) => { const want = real * (t0 + ((t1 - t0) * i) / Math.max(1, n - 1)); step(Math.max(1 / 60, want - at)); at = want; return `${name} ${(at * tl.rate).toFixed(2)}`; }, cam); step(1); return [name, real.toFixed(2), ...log, 'busy=' + vm!.busy];
  },
  /** Several filmstrips, one per row: [gun, style, opts]. */
  films(rows: [string | GunNode, string, { stance?: StanceId; weapons?: number[]; loaded?: boolean; fl?: boolean }?][], n = 8) {
    const a = aspectFor(n * rows.length, n), out: unknown[] = []; let tl: Timeline, at = 0, name = '', done = false;
    grid(n * rows.length, n, (i) => { const [g, st, o = {}] = rows[Math.floor(i / n)]!, k = i % n; if (!k) { setup(g, o.stance ?? '', a, !o.loaded); debugStyle.force = flourishDebug.force = st; done = false; name = o.fl ? vm!.flourish() : vm!.reload(o.weapons ?? [0], 1, () => {}, () => { done = true; }); tl = (vm as unknown as { tl: Timeline }).tl; at = 0; } const real = tl.dur / tl.rate, want = real * (0.06 + 0.93 * k / (n - 1)); step(Math.max(1 / 60, want - at)); at = want; if (k === n - 1) { step(0.4); out.push([name, +real.toFixed(2), done, vm!.busy]); } return `${name.slice(0, 16)} ${(at * tl.rate).toFixed(2)}`; }, cam); return out;
  },
  flourish(g: string | GunNode, name: string, o: { stance?: StanceId; n?: number; cols?: number } = {}) { const n = o.n ?? 10, cols = o.cols ?? 5, a = aspectFor(n, cols); setup(g, o.stance ?? '', a); flourishDebug.force = name; const nm = vm!.flourish(), tl = (vm as unknown as { tl: Timeline }).tl; grid(n, cols, (i) => { step(tl.dur / n); return `${nm} ${((i + 1) * tl.dur / n).toFixed(2)}`; }, cam); return nm; },
  rack(g: string, kind: 'pump' | 'bolt' | 'lever', o: { stance?: StanceId; d?: number; n?: number; cols?: number } = {}) { const n = o.n ?? 8, cols = o.cols ?? 4, a = aspectFor(n, cols), d = o.d ?? 0.6; setup(g, o.stance ?? '', a); vm!.kick('right', 2); vm!.rack(kind, d); grid(n, cols, (i) => { step(d / n); return `${kind} ${((i + 1) * d / n).toFixed(2)}`; }, cam); },
  draw(g: string, o: { stance?: StanceId; n?: number } = {}) { const n = o.n ?? 8, a = aspectFor(n, 4); setup(g, o.stance ?? '', a); vm!.equip(R, L, vm!.stance); grid(n, 4, (i) => { step(0.6 / n); return `draw ${((i + 1) * 0.6 / n).toFixed(2)}`; }, cam); },
  styles(g: string, akimbo = false) { const b = build(g), i = new GunInfo(b), a = new Act(new Timeline('reload', () => {}), null as never, i, 'right', () => {}); return (akimbo ? twinStylesFor(a) : stylesFor(a)).map((s) => s.name); }, FLOURISHES,
  /** Every gun, stance and style: callbacks fire exactly once, and rig + visibility come back after finishing or cancelling. */
  stress(ids: string[], cancelToo = true) {
    const bad: string[] = [], names = new Set<string>(); let runs = 0, worst = 0; vm ??= (() => { const v = new ViewModel(audio); scene.add(v.object); return v; })();
    const snap = (b: BuiltGun) => { const o: Record<string, number[]> = {}; b.weapons.forEach((w, i) => { for (const [n, node] of Object.entries(w.built.rig ?? {})) if (node) { const e = node as THREE.Object3D; o[i + n] = [...e.position.toArray(), ...e.quaternion.toArray(), e.visible ? 1 : 0]; e.traverse((c) => { if (!c.visible) o[i + n]!.push(-7); }); } }); return o; };
    const diff = (a: Record<string, number[]>, b: Record<string, number[]>) => Object.keys(a).filter((k) => !/trigger|barrels|cylinder/.test(k) && (a[k]!.length !== b[k]!.length || a[k]!.some((v, i) => Math.abs(v - b[k]![i]!) > 2e-3)));
    const nan = () => { let n = 0; vm!.object.traverse((o) => { if (!Number.isFinite(o.matrixWorld.elements[12]!)) n++; }); return n; };
    for (const id of ids) for (const st of vm.stancesFor(build(id), true)) for (const style of H.styles(id, AKIMBO.has(st))) for (const c of cancelToo ? [0, 1] : [0]) {
      setup(id, st, 1.78); step(1); const before = snap(R), tag = `${id}/${st}/${style}${c ? ' cancel' : ''}`; debugStyle.force = style; let done = 0, n = 0; names.add(vm.reload([0], 1, () => n++, () => done++)); runs++;
      if (c) { step(0.15 + (runs % 9) * 0.19); vm.cancel(); if (nan()) bad.push(tag + ' NaN'); } else { let t = 0; while (vm.busy && t < 8) { step(1 / 20); t += 1 / 20; if (nan()) { bad.push(tag + ' NaN'); break; } } worst = Math.max(worst, t); if (done !== 1 || n !== 1) bad.push(`${tag} loaded=${n} done=${done}`); }
      if (vm.busy) bad.push(tag + ' busy'); step(1); const d = diff(before, snap(R)); if (d.length) bad.push(tag + ' ' + d.join()); if (R.weapons.some((w) => w.busy)) bad.push(tag + ' mw.busy');
    }
    return { runs, worst: worst.toFixed(2), styles: names.size, bad: bad.slice(0, 25), n: bad.length };
  },
  get vm() { return vm; }, setup, step,
  poses(names = Object.keys(POSES), ang = 0.6, el = 0.3, left = false, dist = 0.5) {
    const arm = new Arm(left ? 'left' : 'right'); arm.shoulder.set(0.05, -0.2, 0.5); scene.add(arm.mesh); const cam = new THREE.PerspectiveCamera(32, 1, 0.01, 10);
    cam.position.set(Math.sin(ang) * Math.cos(el), Math.sin(el), Math.cos(ang) * Math.cos(el)).multiplyScalar(dist); cam.lookAt(0.01, 0, -0.01);
    grid(names.length, Math.ceil(Math.sqrt(names.length * 1.6)), (i) => { arm.pose.set(POSES[names[i] as keyof typeof POSES]); arm.applyPose(); arm.place(new THREE.Vector3(), new THREE.Quaternion()); arm.mesh.updateMatrixWorld(true); return names[i]!; }, cam); scene.remove(arm.mesh);
    return { tris: arm.mesh.geometry.attributes.position!.count / 3 };
  },
};
Object.assign(window, { H, THREE });
