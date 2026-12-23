/** Songbook: play any song live at any heat, or render it offline and measure it (window.tune, which dev/tunes.mjs drives). */
import { createAudio } from '../src/audio';
import { render } from '../src/audio/bank';
import { Mixer } from '../src/audio/mixer';
import { Band } from '../src/audio/music';
import { named } from '../src/audio/score';
import { SONGS, tune as songOf } from '../src/audio/songs';
import { type Ask, check, line, seeded, type Take, tapInto, warmTo } from './tunes.kit';

const SR = 48000, dB = (x: number) => 10 * Math.log10(x + 1e-12);
type Bq = [number, number, number, number, number];
const biquad = (d: Float32Array, [b0, b1, b2, a1, a2]: Bq) => { let z1 = 0, z2 = 0; const o = new Float32Array(d.length); for (let i = 0; i < d.length; i++) { const x = d[i]!, y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; o[i] = y; } return o; };
const hp = (f: number, q: number): Bq => { const w = (2 * Math.PI * f) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a = 1 + al; return [(1 + c) / 2 / a, -(1 + c) / a, (1 + c) / 2 / a, (-2 * c) / a, (1 - al) / a]; };
/** ITU-R BS.1770 weighting at 48 kHz. */
const K = (d: Float32Array) => biquad(biquad(d, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621]);
/** A phone's speaker, roughly: nothing much below 250 Hz. */
const phone = (d: Float32Array) => biquad(biquad(d, hp(250, 0.54)), hp(250, 1.31));
const power = (a: Float32Array, b: Float32Array, i0 = 0, i1 = a.length) => { let s = 0; for (let i = i0; i < i1; i++) s += a[i]! ** 2 + b[i]! ** 2; return s / (i1 - i0); };
function fft(re: Float32Array, im: Float32Array) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const a = re[i]!; re[i] = re[j]!; re[j] = a; } } for (let l = 2; l <= n; l <<= 1) for (let k = 0; k < l / 2; k++) { const c = Math.cos((-6.283185 * k) / l), s = Math.sin((-6.283185 * k) / l); for (let i = k; i < n; i += l) { const q = i + l / 2, x = re[q]! * c - im[q]! * s, y = re[q]! * s + im[q]! * c; re[q] = re[i]! - x; im[q] = im[i]! - y; re[i]! += x; im[i]! += y; } } }
const EDGES = [0, 200, 500, 1000, 2000, 4000, 8000, 24000];

async function tune(a: Ask & { lite?: boolean; wav?: boolean; roll?: boolean }) {
  const { song, hot = false, heat = 0.5, sec = 30, seed = 1, lite = false } = a; if (!SONGS[song.replace('~', '')]) throw new Error(`no song "${song}"; there are ${Object.keys(SONGS).join(' ')}`);
  const T = songOf(song), off = new OfflineAudioContext(2, SR * sec, SR), bufs = new Map<string, AudioBuffer[]>(), t0 = performance.now(); let bytes = 0, takes = 0;
  for (const i of T.uses) { const v = Math.min(lite ? 3 : 9, ({ g_open_e: 2, g_open_a: 2, g_mute_e: 3, g_mute_a: 3 } as Record<string, number>)[i] ?? 1); bufs.set(i, Array.from({ length: v }, (_, k) => { const t = render(`mus:${i}`, k), b = off.createBuffer(1, t.data.length, t.rate); b.getChannelData(0).set(t.data); bytes += t.data.byteLength; takes++; return b; })); }
  const renderMs = performance.now() - t0, mx = new Mixer(off, lite), band = new Band(mx, (i, v) => { const b = bufs.get(i); if (!b) throw new Error(`${song} plays ${i} without declaring it`); return b[v % b.length]!; }, lite), take: Take = tapInto(band); take.sec = sec; mx.setVolume(1, 0.6);
  // The seed has to hold while the offline clock runs, so Math.random stays replaced until the end.
  const tick = (t: number) => { if (heat === 'ramp') warmTo(band, t / sec); band.pump(Math.min(sec, t + 0.3)); }; const real = Math.random; let rng = real; seeded(seed, () => { rng = Math.random; band.play(song, hot, true); warmTo(band, heat === 'ramp' ? 0 : heat); tick(0); }); Math.random = rng;
  for (let t = 0.1; t < sec - 0.05; t += 0.1) void off.suspend(t).then(() => { tick(t); void off.resume(); });
  const t1 = performance.now(), out = await off.startRendering(), ms = performance.now() - t1; Math.random = real; band.stop(); const L = out.getChannelData(0), R = out.getChannelData(1), kL = K(L), kR = K(R), pL = phone(kL), pR = phone(kR);
  let peak = 0, flat = 0; for (let i = 0; i < L.length; i++) { const x = Math.max(Math.abs(L[i]!), Math.abs(R[i]!)); peak = Math.max(peak, x); if (x > 0.9) flat++; }
  const short: number[] = [], sPhone: number[] = []; for (let t = 0; t + 3 <= sec; t++) { short.push(-0.691 + dB(power(kL, kR, t * SR, (t + 3) * SR))); sPhone.push(-0.691 + dB(power(pL, pR, t * SR, (t + 3) * SR))); }
  const N = 1024, hop = 512, re = new Float32Array(N), im = new Float32Array(N), bands = EDGES.slice(1).map(() => 0); let prev = new Float32Array(N / 2); const flux: number[] = [];
  for (let o = 0; o + N < L.length; o += hop) { for (let i = 0; i < N; i++) { re[i] = ((L[o + i]! + R[o + i]!) / 2) * (0.5 - 0.5 * Math.cos((6.28318 * i) / N)); im[i] = 0; } fft(re, im); const cur = new Float32Array(N / 2); let f = 0; for (let i = 1; i < N / 2; i++) { const m = re[i]! ** 2 + im[i]! ** 2, hz = (i * SR) / N; bands[EDGES.findIndex((e, k) => hz >= e && hz < EDGES[k + 1]!)]! += m; cur[i] = Math.log1p(20 * Math.sqrt(m)); if (hz > 200) f += Math.max(0, cur[i]! - prev[i]!); } prev = cur; flux.push(f); }
  const mean = flux.reduce((x, y) => x + y, 0) / flux.length; let onsets = 0; for (let i = 3; i < flux.length - 3; i++) if (flux[i]! > mean * 1.5 && flux[i] === Math.max(...flux.slice(i - 3, i + 4))) onsets++;
  const total = bands.reduce((x, y) => x + y, 0), rep = check(take), avg = -0.691 + dB(power(kL, kR)), avgP = -0.691 + dB(power(pL, pR));
  const stats = { song, hot, heat, sec, loud: +avg.toFixed(1), phone: +avgP.toFixed(1), quietest: +Math.min(...sPhone).toFixed(1), loudest: +Math.max(...sPhone).toFixed(1), peak: +peak.toFixed(3), clip: +((flat / L.length) * 100).toFixed(3), bands: EDGES.slice(0, -1).map((e, i) => `${e}+ ${((bands[i]! / total) * 100).toFixed(0)}%`).join('  '), onsets: +(onsets / sec).toFixed(1), rtf: +(sec / (ms / 1000)).toFixed(0), kit: { instruments: T.uses.length, takes, MB: +(bytes / 1048576).toFixed(2), ms: Math.round(renderMs) }, errors: T.errors, summary: line(song, rep), odd: rep.odd, clashes: rep.clashes, mud: rep.mud, sections: rep.sections, players: rep.voices, voices: rep.voices };
  return { stats, roll: a.roll === false ? '' : roll(take, rep.marked, `${song}${hot ? ' RAMPAGE' : ''} heat ${heat}  ${avg.toFixed(1)} LUFS, phone ${avgP.toFixed(1)}`, sPhone), wav: a.wav ? wav(L, R) : '' };
}

const HUES = ['#ffb648', '#5ac8ff', '#8be36b', '#ff7ab8', '#b79bff', '#ffe45c', '#4fe0c0', '#ff9166', '#c8d2e0', '#7f9cff', '#d9a066', '#ff5d5d'];
/** Piano roll: pitch against time by voice, bars with their chords, drum lanes, and the loudness a phone would give. White outline = the checker's complaints. */
function roll({ notes, bars, sec }: Take, marked: Set<unknown>, title: string, loud: number[]) {
  const tuned = notes.filter((p) => p.voice), lanes = [...new Set(notes.filter((p) => !p.voice).map((p) => p.inst))], voices = [...new Set(tuned.map((p) => p.voice!))], ns = tuned.flatMap((p) => [p.n, ...(p.bend ?? []).map((b) => b[1])]), lo = Math.min(48, ...ns) - 2, hi = Math.max(72, ...ns) + 2;
  const W = Math.min(3600, Math.max(1500, sec * 60)), X0 = 64, NH = 9, H0 = 58, PH = (hi - lo + 1) * NH, LH = 13, H = H0 + PH + 8 + lanes.length * LH + 60, cv = document.createElement('canvas'), g = cv.getContext('2d')!, x = (t: number) => X0 + (t / sec) * (W - X0), y = (n: number) => H0 + (hi - n) * NH; cv.width = W; cv.height = H;
  g.fillStyle = '#101217'; g.fillRect(0, 0, W, H); g.font = '11px monospace'; for (let n = lo; n <= hi; n++) { g.fillStyle = [1, 3, 6, 8, 10].includes(((n % 12) + 12) % 12) ? '#14171d' : '#1b1f27'; g.fillRect(X0, y(n), W - X0, NH - 1); if (n % 12 === 0) { g.fillStyle = '#8a92a0'; g.fillText(named(n), 34, y(n) + 9); } }
  for (const b of bars) { g.fillStyle = b.bar ? '#39404d' : '#ffb648'; g.fillRect(x(b.t), H0 - (b.bar ? 14 : 30), 1, H - H0 - 20); const n = Math.round(b.sc.chords.length / b.sc.bars); if (!b.bar) g.fillText(b.section, x(b.t) + 3, H0 - 20); g.fillStyle = '#aeb6c4'; let was: unknown = null; for (let i = 0; i < n; i++) { const c = b.sc.chords[b.bar * n + i]; if (c && c !== was) g.fillText(c.name, x(b.t + i * b.len) + 3, H0 - 5); was = c; } }
  for (const p of tuned) { const c = HUES[voices.indexOf(p.voice!) % HUES.length]!; g.globalAlpha = 0.45 + Math.min(0.55, p.gain); g.fillStyle = c; const st: [number, number][] = [[p.t, p.n], ...(p.bend ?? [])]; st.forEach(([a, n], i) => { const b = st[i + 1]?.[0] ?? p.t + p.dur, w = Math.max(2, x(Math.min(sec, b)) - x(a) - 1); g.fillRect(x(a), y(n) + 1, w, NH - 3); if (marked.has(p)) { g.strokeStyle = '#fff'; g.strokeRect(x(a) - 0.5, y(n) + 0.5, w + 1, NH - 2); } if (i) { const m = st[i - 1]![1]; g.fillRect(x(a) - 1, Math.min(y(n), y(m)) + 3, 2, Math.abs(y(n) - y(m))); } }); g.globalAlpha = 1; }
  lanes.forEach((d, i) => { const Y = H0 + PH + 8 + i * LH; g.fillStyle = '#8a92a0'; g.fillText(d, 2, Y + 10); g.fillStyle = '#c8d2e0'; for (const p of notes) if (p.inst === d && !p.voice) { const h = 2 + Math.min(1, p.gain * 1.4) * 9; g.fillRect(x(p.t), Y + 11 - h, 2, h); } });
  const Y = H - 6; g.fillStyle = '#2f6f52'; loud.forEach((v, i) => { const h = Math.max(1, Math.min(44, (v + 45) * 1.4)); g.fillRect(x(i + 1), Y - h, (W - X0) / sec - 1, h); }); g.fillStyle = '#8a92a0'; g.fillText('phone LU', 2, Y - 4);
  g.font = '14px monospace'; g.fillStyle = '#ffd278'; g.fillText(title, 4, 16); let lx = 20 + g.measureText(title).width; voices.forEach((v, i) => { g.fillStyle = HUES[i % HUES.length]!; g.fillText(v, lx, 16); lx += g.measureText(v).width + 14; }); return cv.toDataURL('image/png');
}
function wav(L: Float32Array, R: Float32Array) { const n = L.length, b = new Uint8Array(44 + n * 4), v = new DataView(b.buffer), str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); }; str(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 4, true); for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, L[i]! * 32767, true); v.setInt16(46 + i * 4, R[i]! * 32767, true); } let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); }

// ── by hand ──
const ui = document.getElementById('ui')!, audio = createAudio(), el = <T extends keyof HTMLElementTagNameMap>(t: T, text = '') => { const x = document.createElement(t); x.textContent = text; ui.append(x); return x; }; let id = 'menu', hot = false, boss = false, heat = 0.2; audio.setVolume(0.9, 0.7);
const go = () => { audio.unlock(); if (id === 'menu') audio.music('menu'); else audio.music(hot ? 'rampage' : 'play', id); audio.setBoss(boss); for (const b of ui.querySelectorAll('button')) b.classList.toggle('on', b.textContent === id || (b.textContent === 'rampage mode' && hot) || (b.textContent === 'boss!' && boss)); };
el('p', 'Tap a song. Everything is synthesised on the spot, so a new one takes a moment.'); for (const s of Object.keys(SONGS)) if (s !== 'boss' && s !== 'rampage') el('button', s).onclick = () => { id = s; boss = false; go(); };
el('br'); el('button', 'rampage mode').onclick = () => { hot = !hot; go(); }; el('button', 'boss!').onclick = () => { boss = !boss; go(); }; el('button', 'stop').onclick = () => audio.music('off'); const lab = el('label', ' heat '), sl = document.createElement('input'); sl.type = 'range'; sl.min = '0'; sl.max = '1'; sl.step = '0.05'; sl.value = String(heat); sl.oninput = () => { heat = +sl.value; }; lab.append(sl); setInterval(() => audio.setIntensity(heat), 16);
el('button', 'measure this').onclick = async () => { const r = await tune({ song: id, hot, heat, sec: 30 }), im = document.createElement('img'); im.src = r.roll; im.style.maxWidth = '100%'; el('pre', JSON.stringify(r.stats, null, 1)); ui.append(im); };
Object.assign(window, { tune, audio });
