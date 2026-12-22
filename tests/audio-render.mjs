// Renders every synthesised sound in Node, checks it numerically and draws waveform + spectrogram contact sheets.
// Usage: node tests/audio-render.mjs [filter regex] [--sheet out-prefix] [--wav dir] [--all (sheet every variant)]
import { registerHooks } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
registerHooks({ resolve(s, c, next) { return next(s.startsWith('.') && !/\.\w+$/.test(s) ? s + '.ts' : s, c); } });
const { RECIPES, render } = await import('../src/audio/bank.ts');
const args = process.argv.slice(2), opt = (n) => { const i = args.indexOf('--' + n); return i < 0 ? null : args[i + 1]; };
const filter = new RegExp(args[0] && !args[0].startsWith('--') ? args[0] : '.');

function fft(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= n; l <<= 1) { const a = (-2 * Math.PI) / l; for (let i = 0; i < n; i += l) for (let k = 0; k < l / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + l / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } }
}
const N = 512;
function spec(d, at) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = (d[at + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)); fft(re, im); return Array.from({ length: N / 2 }, (_, i) => Math.hypot(re[i], im[i]) / (N / 4)); }

const rows = [], bad = [], takes = []; let bytes = 0, total = 0, worst = 0;
for (const [id, r] of Object.entries(RECIPES)) {
  if (!filter.test(id)) continue;
  for (let v = 0; v < r.variants; v++) {
    const t0 = performance.now(), { data: d, rate } = render(id, v), ms = performance.now() - t0; total += ms; worst = Math.max(worst, ms); bytes += d.byteLength;
    let peak = 0, sum = 0, dc = 0, nan = 0; for (const x of d) { if (!Number.isFinite(x)) nan++; peak = Math.max(peak, Math.abs(x)); sum += x * x; dc += x; } dc /= d.length;
    // Loudest 80 ms: closer to how loud a transient feels than whole-file RMS.
    const w = Math.min(d.length, Math.round(rate * 0.08)); let s = 0, m = 0; for (let i = 0; i < d.length; i++) { s += d[i] ** 2; if (i >= w) s -= d[i - w] ** 2; m = Math.max(m, s); }
    let num = 0, den = 0, low = 0; for (let a = 0; a < Math.min(d.length, rate * 0.4); a += N) spec(d, a).forEach((x, i) => { num += x * x * i; den += x * x; if (i * rate / N < 200) low += x * x; });
    const c = (num / den) * (rate / N), loop = id.startsWith('loop:'), row = { id, v, ms, sec: d.length / rate, peak, rms: Math.sqrt(m / w), energy: sum / rate, dc, centroid: c, low: low / den }; rows.push(row); takes.push({ id, v, d, rate });
    const fail = (why) => bad.push(`${id}#${v}: ${why}`);
    if (nan) fail(`${nan} NaN`); if (peak > 1.0001) fail('peak ' + peak); if (Math.abs(dc) > 0.006) fail('dc ' + dc.toFixed(4)); if (peak < 0.2) fail('quiet ' + peak); if (row.sec > (id === 'sfx:boom_nuke' ? 7.2 : 4.6) || row.sec < 0.025) fail('duration ' + row.sec);
    if (r.hold) { const h = Math.round(r.hold * rate); let md = 0; for (let i = h; i < d.length; i++) md = Math.max(md, Math.abs(d[i] - d[i - 1])); if (Math.abs(d[h] - d.at(-1)) > md) fail('hold seam'); if (Math.abs(d[0]) > 0.001) fail('click at start'); }
    else if (!loop) { if (Math.abs(d[0]) > 0.001 || Math.abs(d.at(-1)) > 0.001) fail('click at ends'); }
    else { let md = 0; for (let i = 1; i < d.length; i++) md = Math.max(md, Math.abs(d[i] - d[i - 1])); if (Math.abs(d[0] - d.at(-1)) > md) fail('loop seam'); }
  }
}
const seen = new Set(); for (const r of rows) if (!seen.has(r.id)) { seen.add(r.id); console.log(r.id.padEnd(24), `${r.sec.toFixed(2)}s pk ${r.peak.toFixed(2)} rms80 ${r.rms.toFixed(3)} en ${r.energy.toFixed(4)} cent ${Math.round(r.centroid)}Hz <200:${(r.low * 100).toFixed(0)}% ${r.ms.toFixed(0)}ms`); }
const rip = takes.find((t) => t.id === 'loop:gau8'); if (rip) {
  // The BRRRT must be one sound (no gaps between rounds) with a harmonic stack on 65 Hz.
  const { d, rate } = rip, win = Math.round(rate * 0.008), env = []; for (let i = 0; i + win < d.length; i += win / 2) { let e = 0; for (let j = 0; j < win; j++) e += d[i + j] ** 2; env.push(Math.sqrt(e / win)); }
  env.sort((a, b) => a - b); const floor = env[Math.floor(env.length * 0.02)] / env[Math.floor(env.length * 0.98)];
  const M = 32768, re = new Float64Array(M), im = new Float64Array(M); for (let i = 0; i < M; i++) re[i] = d[i % d.length] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / M)); fft(re, im);
  const band = (f) => { let e = 0; for (let b = Math.round(((f - 6) * M) / rate); b <= ((f + 6) * M) / rate; b++) e += re[b] ** 2 + im[b] ** 2; return e; }, h = [1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => [n * 65, 10 * Math.log10(band(n * 65) / band((n + 0.5) * 65)), 10 * Math.log10(band(n * 65) / band(65))]);
  console.log(`gau8 rip: envelope floor ${(floor * 100).toFixed(0)}% of peak; harmonic [Hz over-valley level]: ${h.map(([f, a, b]) => `${f}:+${a.toFixed(0)}dB/${b.toFixed(0)}`).join('  ')}`);
  if (floor < 0.25) bad.push('gau8: rounds do not fuse'); if (h.filter(([, a]) => a >= 5).length < 6) bad.push('gau8: no 65 Hz harmonic stack');
}
const g = (n) => { const a = rows.filter((r) => r.id === 'gun:' + n); return a.length ? a.reduce((s, r) => s + r.energy, 0) / a.length : NaN; };
const ladder = ['plink22', 'pistol', 'magnum', 'shotgun', 'fifty', 'recoilless'].map((n) => [n, g(n)]); for (let i = 1; i < ladder.length; i++) if (ladder[i][1] <= ladder[i - 1][1]) bad.push(`ladder: ${ladder[i][0]} not louder than ${ladder[i - 1][0]}`);
console.log(`\n${rows.length} takes, ${(bytes / 1048576).toFixed(1)} MB, ${total.toFixed(0)} ms total, slowest ${worst.toFixed(0)} ms`);
console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'ALL CHECKS PASS');

if (opt('wav')) { mkdirSync(opt('wav'), { recursive: true }); for (const { id, v, d, rate } of takes) { const b = Buffer.alloc(44 + d.length * 2); b.write('RIFF'); b.writeUInt32LE(36 + d.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(d.length * 2, 40); d.forEach((x, i) => b.writeInt16LE(Math.round(x * 32767), 44 + i * 2)); writeFileSync(`${opt('wav')}/${id.replace(':', '_')}_${v}.wav`, b); } }

if (opt('sheet')) {
  const F = { a: '25755', b: '65656', c: '34443', d: '65556', e: '74647', f: '74644', g: '34553', h: '55755', i: '72227', j: '11152', k: '55655', l: '44447', m: '57755', n: '65555', o: '25552', p: '65644', q: '25563', r: '65655', s: '34216', t: '72222', u: '55557', v: '55552', w: '55775', x: '55255', y: '55222', z: '71247', 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717', _: '00007', '.': '00002', '#': '57575', ' ': '00000' };
  const list = args.includes('--all') ? takes : takes.filter((t) => t.v === 0), CW = 300, CH = 170, COLS = 5, PER = 30;
  for (let pg = 0; pg * PER < list.length; pg++) {
    const items = list.slice(pg * PER, pg * PER + PER), W = CW * COLS, H = CH * Math.ceil(items.length / COLS), px = Buffer.alloc(W * H * 3, 14), set = (x, y, r, gg, b) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 3; px[o] = r; px[o + 1] = gg; px[o + 2] = b; };
    items.forEach(({ id, v, d, rate }, k) => {
      const X = (k % COLS) * CW, Y = Math.floor(k / COLS) * CH, w = CW - 6;
      const label = `${id.split(':')[1]}#${v} ${(d.length / rate).toFixed(2)}s`; [...label].forEach((ch, i) => [...(F[ch] ?? '00000')].forEach((row, y) => { for (let b = 0; b < 3; b++) if (+row & (4 >> b)) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) set(X + 3 + i * 8 + b * 2 + dx, Y + 3 + y * 2 + dy, 255, 220, 120); }));
      for (let x = 0; x < w; x++) { let lo = 0, hi = 0; for (let i = Math.floor((x / w) * d.length); i < ((x + 1) / w) * d.length; i++) { lo = Math.min(lo, d[i]); hi = Math.max(hi, d[i]); } for (let y = Math.round(40 - hi * 25); y <= Math.round(40 - lo * 25); y++) set(X + x, Y + y, 90, 200, 255); }
      // Log-frequency 40 Hz .. 16 kHz, 72 dB range.
      for (let x = 0; x < w; x++) { const s = spec(d, Math.max(0, Math.floor((x / w) * d.length) - N / 4)); for (let y = 0; y < 98; y++) { const f = 40 * 400 ** (1 - y / 98), b = (f * N) / rate; if (b > N / 2 - 1) continue; const i = Math.floor(b), m = s[i] * (1 - b + i) + s[i + 1] * (b - i), t = Math.max(0, Math.min(1, (20 * Math.log10(m + 1e-9) + 78) / 72)); set(X + x, Y + 68 + y, Math.min(255, t * 420), Math.max(0, t * 420 - 150), Math.max(0, t < 0.4 ? t * 300 : 200 - t * 200)); } }
    });
    const raw = Buffer.alloc((W * 3 + 1) * H); for (let y = 0; y < H; y++) px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
    const chunk = (t, b) => { const o = Buffer.alloc(b.length + 12); o.writeUInt32BE(b.length); o.write(t, 4); b.copy(o, 8); o.writeUInt32BE(crc32(o.subarray(4, b.length + 8)), b.length + 8); return o; }, hd = Buffer.alloc(13); hd.writeUInt32BE(W); hd.writeUInt32BE(H, 4); hd[8] = 8; hd[9] = 2;
    const f = `${opt('sheet')}-${pg}.png`; writeFileSync(f, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])); console.log('sheet', f);
  }
}
process.exitCode = bad.length ? 1 : 0;
