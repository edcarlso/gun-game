/** Audio bench: every sound on a button, plus offline renders of whole scenes through the real mixer (window.scenes). */
import * as THREE from 'three';
import { createAudio, Sound } from '../src/audio';
import { type BankId, RECIPES, render } from '../src/audio/bank';
import type { GunSound, LoopHandle, LoopName, SfxName } from '../src/core/types';

const audio = createAudio(), ui = document.getElementById('ui')!, ids = Object.keys(RECIPES) as BankId[]; audio.setVolume(0.9, 0.6);
for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => audio.unlock());
const h = (t: string) => { const x = document.createElement('h2'); x.textContent = t; ui.append(x); }, btn = (t: string, down: () => void, up?: () => void) => { const b = document.createElement('button'); b.textContent = t; b.onpointerdown = () => { audio.unlock(); down(); }; if (up) b.onpointerup = b.onpointerleave = up; ui.append(b); };
const RPM: Partial<Record<GunSound, number>> = { smg: 950, tommy: 700, ak: 600, rifle: 750, lmg: 750, hmg: 550, minigun: 3000, mk19: 350, flame: 600 };
let sup = false, loud = 1, timer = 0;
h('Guns (hold for automatics)'); btn('toggle suppressor', () => { sup = !sup; }); btn('toggle megaphone', () => { loud = loud > 1 ? 1 : 2.2; });
for (const id of ids) if (id.startsWith('gun:') && !/sup_|gau8/.test(id)) { const g = id.slice(4) as GunSound, one = () => audio.gun(g, { suppressed: sup, loudness: loud }); btn(g, () => { one(); if (RPM[g]) timer = window.setInterval(one, 60000 / RPM[g]!); }, () => clearInterval(timer)); }
h('Loops (hold)'); for (const id of ids) if (id.startsWith('loop:')) { let l: LoopHandle | null = null; btn(id.slice(5), () => { l = audio.loop(id.slice(5) as LoopName); }, () => { l?.stop(); l = null; }); }
h('Music'); for (const m of ['menu', 'play', 'rampage', 'off'] as const) btn(m, () => audio.music(m)); for (const v of [0, 0.5, 1]) btn('heat ' + v, () => { for (let i = 0; i < 200; i++) audio.setIntensity(v); });
h('Space'); btn('outdoor', () => audio.setSpace('outdoor')); btn('indoor', () => audio.setSpace('indoor'));
h('Effects'); for (const id of ids) if (id.startsWith('sfx:')) btn(id.slice(4), () => audio.play(id.slice(4) as SfxName));

type Step = (s: Sound, t: number) => void;
const every = (hz: number, from: number, to: number, f: (s: Sound) => void): Step => { let next = from; return (s, t) => { while (t >= next && next < to) { f(s); next += 1 / hz; } }; }, at = (when: number, f: (s: Sound) => void): Step => { let d = false; return (s, t) => { if (!d && t >= when) { d = true; f(s); } }; };
const guns: GunSound[] = ['ak', 'lmg', 'hmg', 'rifle', 'smg', 'tommy', 'shotgun', 'magnum'];
const SCENES: Record<string, { sec: number; steps: () => Step[] }> = {
  // A slow player with a 9mm, then a burst of everything the game owns, then the Warthog over music.
  pistol: { sec: 3, steps: () => [every(3, 0.2, 2.5, (s) => s.gun('pistol')), at(1, (s) => s.play('break_glass', { pos: new THREE.Vector3(3, 1, -8) }))] },
  thirty: { sec: 4, steps: () => [every(60, 0.2, 3, (s) => { for (let i = 0; i < 30; i++) if (Math.random() < 0.2) s.gun(guns[i % 8]!, { gain: i ? 0.8 : 1 }); }), at(1.5, (s) => s.play('boom_big', { pos: new THREE.Vector3(6, 0, -20) })), at(1.55, (s) => s.play('boom_big', { pos: new THREE.Vector3(-6, 0, -20) }))] },
  brrrt: { sec: 7, steps: () => { let l: LoopHandle | null = null; return [at(0, (s) => s.band.play('play', false, true)), at(2, (s) => { l = s.loop('gau8', { gain: 1 }); }), every(65, 2, 3.5, (s) => s.gun('gau8')), at(3.5, () => l?.stop())]; } },
  tap: { sec: 4, steps: () => { let l: LoopHandle | null = null; return [at(0.2, (s) => { l = s.loop('gau8'); }), at(0.25, () => l?.stop())]; } },
  nuke: { sec: 9, steps: () => [at(0.2, (s) => s.gun('davy')), at(2, (s) => s.play('boom_nuke', { pos: new THREE.Vector3(0, 0, -50) })), every(8, 2.2, 5, (s) => s.gun('ak'))] },
  minigun: { sec: 2.5, steps: () => [every(50, 0.2, 2, (s) => s.gun('minigun'))] },
  menu: { sec: 45, steps: () => [at(0, (s) => s.band.play('menu', false, true))] },
  play: { sec: 40, steps: () => [at(0, (s) => s.band.play('play', false, true)), every(60, 0, 40, (s) => s.band.setHeat(s.mix.c.currentTime / 40))] },
  rampage: { sec: 40, steps: () => [at(0, (s) => s.band.play('rampage', false, true)), every(60, 0, 40, (s) => s.band.setHeat(s.mix.c.currentTime / 40))] },
};
let takes: Map<BankId, AudioBuffer[]> | null = null;
async function scene(name: string, lite = false) {
  const sr = 48000, sc = SCENES[name]!, off = new OfflineAudioContext(2, sr * sc.sec, sr);
  if (!takes) { takes = new Map(); for (const id of ids) takes.set(id, Array.from({ length: RECIPES[id].variants }, (_, v) => { const t = render(id, v), b = off.createBuffer(1, t.data.length, t.rate); b.getChannelData(0).set(t.data); return b; })); }
  const s = new Sound(off, takes, () => {}, lite), steps = sc.steps(); s.mix.setVolume(1, 0.6); let voices = 0; const tick = (t: number) => { for (const f of steps) f(s, t); s.band.pump(t + 0.28); voices = Math.max(voices, s.mix.count); }; tick(0);
  for (let t = 1 / 60; t < sc.sec - 0.01; t += 1 / 60) void off.suspend(t).then(() => { tick(t); void off.resume(); });
  const t0 = performance.now(), out = await off.startRendering(), ms = performance.now() - t0, L = out.getChannelData(0), R = out.getChannelData(1); let peak = 0, sum = 0, nan = 0, flat = 0; const sec: number[] = [];
  for (let i = 0; i < L.length; i++) { const x = Math.max(Math.abs(L[i]!), Math.abs(R[i]!)); if (!(x < 9)) nan++; peak = Math.max(peak, x); if (x > 0.97) flat++; sum += (L[i]! ** 2 + R[i]! ** 2) / 2; if (i % (sr / 2) === sr / 2 - 1) { sec.push(+(10 * Math.log10(sum / (sr / 2) + 1e-9)).toFixed(1)); sum = 0; } }
  draw(name, L, sr); return { name, peak: +peak.toFixed(3), nan, nearClip: +((flat / L.length) * 100).toFixed(2), voices, rtf: +(sc.sec / (ms / 1000)).toFixed(1), dBperHalfSec: sec };
}
/** Waveform over a log-frequency spectrogram, 40 Hz to 16 kHz. */
function draw(name: string, d: Float32Array, sr: number) {
  const W = 1150, H = 200, cv = document.createElement('canvas'), g = cv.getContext('2d')!; cv.width = W; cv.height = H + 60; ui.prepend(cv); g.fillStyle = '#000'; g.fillRect(0, 0, W, H + 60); g.fillStyle = '#5ac8ff'; const hop = d.length / W, N = 2048, img = g.createImageData(W, H);
  for (let x = 0; x < W; x++) { let lo = 0, hi = 0; for (let i = Math.floor(x * hop); i < (x + 1) * hop; i++) { lo = Math.min(lo, d[i]!); hi = Math.max(hi, d[i]!); } g.fillRect(x, 30 - hi * 28, 1, (hi - lo) * 28 + 1);
    const re = new Float32Array(N), im = new Float32Array(N), o = Math.floor(x * hop); for (let i = 0; i < N; i++) re[i] = (d[o + i] ?? 0) * (0.5 - 0.5 * Math.cos((6.28318 * i) / N)); fft(re, im);
    for (let y = 0; y < H; y++) { const b = (40 * 400 ** (1 - y / H) * N) / sr, i = Math.floor(b), m = Math.hypot(re[i]!, im[i]!) / (N / 4), t = Math.max(0, Math.min(1, (20 * Math.log10(m + 1e-9) + 75) / 70)), k = (y * W + x) * 4; img.data[k] = t * 420; img.data[k + 1] = t * 420 - 150; img.data[k + 2] = t < 0.4 ? t * 300 : 200 - t * 200; img.data[k + 3] = 255; } }
  g.putImageData(img, 0, 60); g.fillStyle = '#ffd278'; g.font = '13px monospace'; g.fillText(name, 4, 12);
}
function fft(re: Float32Array, im: Float32Array) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const a = re[i]!; re[i] = re[j]!; re[j] = a; } } for (let l = 2; l <= n; l <<= 1) for (let k = 0; k < l / 2; k++) { const c = Math.cos((-6.283185 * k) / l), s = Math.sin((-6.283185 * k) / l); for (let i = k; i < n; i += l) { const q = i + l / 2, x = re[q]! * c - im[q]! * s, y = re[q]! * s + im[q]! * c; re[q] = re[i]! - x; im[q] = im[i]! - y; re[i]! += x; im[i]! += y; } } }
Object.assign(window, { audio, scene, SCENES });
