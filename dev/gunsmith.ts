/**
 * Gunsmith without the game. ?cash=20000 for money, ?own=uzi:2,shotgun_pump for guns, ?all for everything, ?run for a live loop.
 * window.gs is the Smith; window.step(n) advances n frames and draws the last one; window.drain() renders all queued thumbnails.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { WEAPON_IDS, type PartId } from '../src/core/catalog';
import { costOf, ownedOf, shortfall, type Need } from '../src/core/shop';
import { freshSave } from '../src/core/save';
import type { AudioApi, GameApi, GunBuild } from '../src/core/types';
import { getPart } from '../src/guns';
import { createGunsmith, type Smith } from '../src/gunsmith';

const q = new URLSearchParams(location.search), save = freshSave(); save.cash = +(q.get('cash') ?? 0); for (const x of (q.get('own') ?? '').split(',').filter(Boolean)) { const [id, n] = x.split(':'); save.owned[id as PartId] = +(n ?? 1); } if (q.has('all')) save.settings.unlockAll = true;
const buy = (need: Need) => { if (costOf(need) > save.cash) return false; save.cash -= costOf(need); for (const [id, n] of need) save.owned[id] = (save.owned[id] ?? 0) + n; return true; };
save.builds = WEAPON_IDS.filter((id) => ownedOf(save, id)).map((id): GunBuild => ({ id: `stock:${id}`, name: getPart(id).name, tree: { part: id }, finish: 'stock', stance: 'auto' }));
const sounds: string[] = [], loop = { set() {}, stop() {} }, audio = new Proxy({}, { get: (_t, k) => (...a: unknown[]) => { if (k === 'play' || k === 'gun') sounds.push(String(a[0])); return k === 'loop' ? loop : undefined; } }) as AudioApi;
const game = { save, audio, buy, pairNeed: () => { const n = shortfall(save, smith.cur.tree, 2); return n.size ? n : null; }, state: 'gunsmith', commit() {}, equip(id: string) { save.equipped = id; }, closeGunsmith() { smith.close(); sounds.push('CLOSED'); }, displayName: (id: string) => getPart(id as never).name, stancesForEquipped: () => [{ id: 'classic', name: 'By The Book' }, { id: 'gangsta', name: 'Sideways' }, { id: 'commando', name: 'From The Hip' }], setStance() {} } as unknown as GameApi;
const canvas = document.getElementById('game') as HTMLCanvasElement, r = new THREE.WebGLRenderer({ canvas, antialias: true }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const smith = createGunsmith(document.getElementById('ui')!, game) as Smith; smith.scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture;
const size = () => { r.setSize(innerWidth, innerHeight, false); smith.resize(innerWidth, innerHeight); }; addEventListener('resize', size); size(); smith.open(save.builds[0]!);
let time = 0; const step = (n = 1, dt = 1 / 30) => { for (let i = 0; i < n; i++) { time += dt; smith.update(dt, time); } r.render(smith.scene, smith.camera); return { calls: r.info.render.calls, tris: r.info.render.triangles }; };
Object.assign(window, { THREE, r, gs: smith, step, sounds, game, drain: () => { let n = 0; while (smith.thumbs.work()) n++; return n; } });
if (q.has('run')) { let l = performance.now(); r.setAnimationLoop((t) => { step(1, Math.min(0.05, (t - l) / 1000)); l = t; }); } else step(60);
