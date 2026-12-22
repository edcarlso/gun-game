/**
 * Gunsmith without the game. ?career=20000 or ?all for unlocks, ?run for a live loop.
 * window.gs is the Smith; window.step(n) advances n frames and draws the last one; window.drain() renders all queued thumbnails.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { UNLOCKS, WEAPON_IDS } from '../src/core/catalog';
import { freshSave } from '../src/core/save';
import type { AudioApi, GameApi, GunBuild } from '../src/core/types';
import { getPart } from '../src/guns';
import { createGunsmith, type Smith } from '../src/gunsmith';

const q = new URLSearchParams(location.search), save = freshSave(); save.career = +(q.get('career') ?? 0); if (q.has('all')) save.settings.unlockAll = true;
const unlocked = (id: string) => save.settings.unlockAll || UNLOCKS.some((u) => u.id === id && save.career >= u.at);
save.builds = WEAPON_IDS.filter(unlocked).map((id): GunBuild => ({ id: `stock:${id}`, name: getPart(id).name, tree: { part: id }, finish: 'stock', stance: 'auto' }));
const sounds: string[] = [], loop = { set() {}, stop() {} }, audio = new Proxy({}, { get: (_t, k) => (...a: unknown[]) => { if (k === 'play' || k === 'gun') sounds.push(String(a[0])); return k === 'loop' ? loop : undefined; } }) as AudioApi;
const game = { save, audio, unlocked, state: 'gunsmith', commit() {}, equip(id: string) { save.equipped = id; }, closeGunsmith() { smith.close(); sounds.push('CLOSED'); }, displayName: (id: string) => (id === 'perk_mount' ? 'Guns-On-Guns Permit' : getPart(id as never).name), stancesForEquipped: () => [{ id: 'classic', name: 'By The Book' }, { id: 'gangsta', name: 'Sideways' }, { id: 'commando', name: 'From The Hip' }], setStance() {} } as unknown as GameApi;
const canvas = document.getElementById('game') as HTMLCanvasElement, r = new THREE.WebGLRenderer({ canvas, antialias: true }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const smith = createGunsmith(document.getElementById('ui')!, game) as Smith; smith.scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture;
const size = () => { r.setSize(innerWidth, innerHeight, false); smith.resize(innerWidth, innerHeight); }; addEventListener('resize', size); size(); smith.open(save.builds[0]!);
let time = 0; const step = (n = 1, dt = 1 / 30) => { for (let i = 0; i < n; i++) { time += dt; smith.update(dt, time); } r.render(smith.scene, smith.camera); return { calls: r.info.render.calls, tris: r.info.render.triangles }; };
Object.assign(window, { THREE, r, gs: smith, step, sounds, game, drain: () => { let n = 0; while (smith.thumbs.work()) n++; return n; } });
if (q.has('run')) { let l = performance.now(); r.setAnimationLoop((t) => { step(1, Math.min(0.05, (t - l) / 1000)); l = t; }); } else step(60);
