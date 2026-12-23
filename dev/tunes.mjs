// The composer's bench. Every song in src/audio/songs.ts, at any heat, without ears.
//   node dev/tunes.mjs lint [song...]          reads the scores and plays them silently at several heats: bars that do not add up, wrong notes, clashes. Instant, no browser.
//   node dev/tunes.mjs <song...|all> [options]  renders through the game's real mixer in Chromium and measures: loudness, spectrum, clipping, onsets, wrong notes, clashes.
//     --heat 0.2,0.9 (or ramp)   --mode play|rampage|both   --sec 30   --seed 1   --lite (as on a phone)   --png dir (piano rolls)   --wav dir   --brief (one line each)
import { registerHooks } from 'node:module';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const args = process.argv.slice(2), flags = new Set(['lite', 'brief']), names = [], opt = {}; for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { const k = args[i].slice(2); opt[k] = flags.has(k) ? true : args[++i]; } else names.push(args[i]);
const lint = names[0] === 'lint' && names.shift(), root = fileURLToPath(new URL('..', import.meta.url)), modes = opt.mode === 'both' ? [false, true] : [opt.mode === 'rampage'];
registerHooks({ resolve(s, c, next) { return next(/\/(src|dev)\//.test(c.parentURL ?? '') && !c.parentURL.includes('node_modules') && s.startsWith('.') && !/\.(ts|mjs|js)$/.test(s) ? s + '.ts' : s, c); } });
const { SONGS, tune } = await import('../src/audio/songs.ts'), all = Object.keys(SONGS), want = !names.length || names[0] === 'all' ? all : names[0] === 'rotten' /* act three's */ ? all.filter((n) => !/^(menu|play|rampage)$/.test(n)).map((n) => n + '~') : names; for (const n of want) if (!SONGS[n.replace('~', '')]) { console.log(`no song "${n}". There are: ${all.join(' ')}`); process.exit(1); }
const list = (t, a, n = 8) => { if (a.length) console.log(`    ${t}: ${a.slice(0, n).join(' | ')}${a.length > n ? ` | and ${a.length - n} more` : ''}`); };

if (lint) {
  const { check, line, silent } = await import('./tunes.kit.ts'), { RECIPES, render } = await import('../src/audio/bank.ts'), sz = {}; let bad = 0;
  const size = (l) => l.reduce((s, i) => s + (sz[i] ??= render(`mus:${i}`, 0).data.byteLength * RECIPES[`mus:${i}`].variants), 0) / 1048576;
  for (const song of want) {
    const T = tune(song), mb = size(T.uses), both = size([...new Set([...T.uses, ...tune('menu').uses])]); console.log(`\n${song}: ${T.uses.length} instruments, ${mb.toFixed(1)} MB, ${both.toFixed(1)} beside the menu's${both > 5.5 ? ' (MORE THAN 5.5: use fewer voices)' : ''}: ${T.uses.join(' ')}`); if (T.errors.length) { bad++; console.log('  BROKEN\n    ' + T.errors.join('\n    ')); }
    for (const hot of T.score.run ? [false, true] : [false]) for (const heat of (opt.heat ?? '0,0.5,1').split(',')) { const r = check(silent({ song, hot, heat: +heat, sec: +(opt.sec ?? 90) })); console.log(`  ${hot ? 'rampage' : 'play'} ${heat} ` + line('', r).slice(2)); if (heat === '1' || opt.heat) { list('out of scale', r.odd); list('rubbing', r.clashes); list('mud below d#3', r.mud, 4); } }
  }
  console.log(bad ? `\n${bad} BROKEN` : '\nALL SCORES ADD UP'); process.exit(bad ? 1 : 0);
}

/** Phone loudness to aim for, in LUFS at the bench's volume: what the old songs give. The old play song sits at -18 whatever happens, which leaves no room to grow. [calm, mad] */
const AIM = { play: [-22, -18], rampage: [-20.5, -17.5] };
const { createServer } = await import('vite'), { browser } = await import('../tests/lib.mjs'), cache = mkdtempSync(`${tmpdir()}/tunes-`);
const srv = await createServer({ root, configFile: false, cacheDir: cache, logLevel: 'error', define: { __VERSION__: '"dev"' }, optimizeDeps: { noDiscovery: true }, server: { port: 5300 + Math.floor(Math.random() * 600), hmr: false, watch: null } }); await srv.listen(); const url = srv.resolvedUrls.local[0], b = await browser(); let code = 0;
try {
  const p = await b.newPage(); p.on('pageerror', (e) => { code = 1; console.log('PAGE ERROR', e.message); }); await p.goto(url + 'dev/tunes.html'); await p.waitForFunction('window.tune', null, { timeout: 30000 }); for (const d of [opt.png, opt.wav]) if (d) mkdirSync(d, { recursive: true });
  for (const song of want) for (const hot of modes) for (const h of (opt.heat ?? '0.1,0.9').split(',')) {
    const heat = h === 'ramp' ? h : +h, { stats: s, roll, wav } = await p.evaluate((a) => window.tune(a), { song, hot, heat, sec: +(opt.sec ?? 30), seed: +(opt.seed ?? 1), lite: !!opt.lite, roll: !!opt.png, wav: !!opt.wav }), name = `${song}-${hot ? 'rampage' : 'play'}-${h}`;
    const aim = heat === 'ramp' || song === 'menu' ? null : (([lo, hi]) => lo + (hi - lo) * heat)(AIM[hot || song === 'rampage' ? 'rampage' : 'play']), miss = aim === null ? 0 : s.phone - aim, note = aim === null ? '' : ` (aim ${aim.toFixed(1)}${Math.abs(miss) > 1.5 ? `: ${miss > 0 ? 'TOO LOUD' : 'TOO QUIET'}, level x${(10 ** (-miss / 20)).toFixed(2)}` : ', good'})`;
    if (opt.brief) console.log(`${name.padEnd(34)} phone ${s.phone}${note} full ${s.loud} peak ${s.peak} clip ${s.clip}% <200 ${s.bands.split('  ')[0].split(' ')[1]} onsets ${s.onsets}/s voices ${s.voices} odd ${s.odd.length} rub ${s.clashes.length}${s.errors.length ? ' BROKEN' : ''}`);
    else {
      console.log(`\n${name}  sections: ${s.sections}\n    loudness: phone ${s.phone} LUFS${note}, full range ${s.loud}, a phone loses ${(s.loud - s.phone).toFixed(1)}; over time ${s.quietest} to ${s.loudest}\n    peak ${s.peak}, near clipping ${s.clip}% of samples, ${s.onsets} audible onsets/s, rendered at ${s.rtf}x real time\n    energy: ${s.bands}\n    band: ${s.kit.instruments} instruments, ${s.kit.takes} takes, ${s.kit.MB} MB, ${s.kit.ms} ms to render; notes: ${s.players}\n    ${s.summary}`);
      list('BROKEN', s.errors, 20); list('out of scale', s.odd); list('rubbing', s.clashes); list('mud below d#3', s.mud, 4);
    }
    if (roll) { const f = `${opt.png}/${name}.png`; writeFileSync(f, Buffer.from(roll.split(',')[1], 'base64')); if (!opt.brief) console.log(`    ${f}`); } if (wav) writeFileSync(`${opt.wav}/${name}.wav`, Buffer.from(wav, 'base64')); if (s.errors.length || s.clip > 0.5) code = 1;
  }
} catch (e) { code = 1; console.log('FAILED', e.message); }
await b.close(); await srv.close(); rmSync(cache, { recursive: true, force: true }); process.exit(code);
