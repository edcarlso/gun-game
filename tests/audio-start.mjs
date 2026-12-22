// Breaks audio the way phones break it, and checks that the real game still makes noise. Usage: npm run build && node tests/audio-start.mjs [name filter]
import { createServer } from 'node:http';
import { browser, finish, ok, serve } from './lib.mjs';
const only = process.argv[2] ?? '', srv = await serve(), b = await browser('--autoplay-policy=user-gesture-required');

/** Runs before the game: lists every context, and listens to what reaches the speakers. */
const spy = () => {
  const made = (window.__ctx = []), ears = (window.__ears = []), C = window.AudioContext, connect = AudioNode.prototype.connect;
  window.AudioContext = class extends C { constructor(...a) { super(...a); made.push(this); } };
  AudioNode.prototype.connect = function (to, ...r) { if (to instanceof AudioDestinationNode && this instanceof GainNode) { const an = this.context.createAnalyser(); an.fftSize = 2048; connect.call(this, an); ears.push(an); } return connect.call(this, to, ...r); };
  window.__peak = () => { const an = ears.at(-1); if (!an) return 0; const d = new Float32Array(2048); an.getFloatTimeDomainData(d); return Math.max(...d.map(Math.abs)); };
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(f, ms) { const t0 = Date.now(); for (;;) { if (await f()) return true; if (Date.now() - t0 > ms) return false; await wait(100); } }

async function scene(name, { fault, ua, frame, slow = 4000 } = {}, check) {
  if (!name.includes(only)) return; const c = await b.newContext({ viewport: { width: 420, height: 240 }, hasTouch: true, isMobile: true, userAgent: ua }), p = await c.newPage(), errors = [];
  try {
    p.on('pageerror', (e) => errors.push(e.message)); await p.addInitScript(spy); if (fault) await p.addInitScript(fault); await p.goto(frame ?? srv.url);
    const f = frame ? await (await p.waitForSelector('iframe')).contentFrame() : p; await f.waitForFunction('window.__gg', null, { timeout: 20000 });
    // The picture does not matter here and software GL is slow.
    await f.evaluate(() => { __gg.engine.renderer.setAnimationLoop(null); setInterval(() => __gg.step(1 / 60, false), 50); });
    const t = {
      p, f, tap: () => p.touchscreen.tap(210, 6), running: () => f.evaluate(() => __gg.audio.running), chip: () => f.evaluate(() => !document.querySelector('.no-snd').hidden),
      noise: (ms = slow) => until(() => f.evaluate(() => { __gg.audio.gun('pistol'); return new Promise((r) => setTimeout(() => r(__peak() > 0.02), 40)); }), ms), until,
    };
    ok(`${name}: silent before the first touch`, (await t.running()) === false && !(await t.chip())); await t.tap(); await check(t); ok(`${name}: no page errors`, !errors.length, errors.join('\n'));
  } catch (e) { ok(name, false, e.message); } finally { await c.close(); }
}
const loud = async (t, name) => { ok(`${name}: noise after one tap`, await t.noise()); ok(`${name}: reports running, no chip`, (await t.running()) === true && await t.until(async () => !(await t.chip()), 1000)); };

await scene('plain', {}, async (t) => {
  await loud(t, 'plain'); ok('plain: one context', await t.f.evaluate(() => __ctx.length === 1));
  await t.f.evaluate(() => __ctx[0].suspend()); ok('interruption ends: comes back by itself', await t.until(t.running, 3000)); ok('interruption ends: noise', await t.noise());
  await t.f.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__hid }); window.__hid = true; document.dispatchEvent(new Event('visibilitychange')); }); await wait(300);
  ok('hidden tab: hardware asleep', await t.f.evaluate(() => __ctx[0].state === 'suspended')); await t.f.evaluate(() => { window.__hid = false; document.dispatchEvent(new Event('visibilitychange')); }); ok('back to the tab: noise', await t.until(t.running, 2000) && await t.noise());
});
await scene('worker refused', { fault: () => { window.Worker = class { constructor() { throw new DOMException('no', 'SecurityError'); } }; } }, (t) => loud(t, 'worker refused'));
await scene('worker fails later', { fault: () => { window.Worker = class { constructor() { setTimeout(() => this.onerror?.({ preventDefault() {} }), 300); } postMessage() {} terminate() {} }; } }, (t) => loud(t, 'worker fails later'));
await scene('worker never answers', { slow: 8000, fault: () => { window.Worker = class { postMessage() {} terminate() {} }; } }, (t) => loud(t, 'worker never answers'));
await scene('fussy old Safari', { fault: () => {
  const mk = BaseAudioContext.prototype.createBuffer; BaseAudioContext.prototype.createBuffer = function (c, n, r) { if (r < 44100) throw new DOMException('rate', 'NotSupportedError'); return mk.call(this, c, n, r); };
  BaseAudioContext.prototype.createConvolver = () => { throw new Error('no convolver'); }; BaseAudioContext.prototype.createStereoPanner = undefined; Object.defineProperty(navigator, 'userActivation', { value: undefined });
} }, (t) => loud(t, 'fussy old Safari'));
await scene('context never wakes', { fault: () => {
  // The first context is stuck in the state iOS calls "interrupted"; the next one works.
  let n = 0; const C = window.AudioContext; window.AudioContext = class extends C { constructor(...a) { super(...a); if (n++ === 0) { this.suspend(); this.resume = () => new Promise(() => {}); Object.defineProperty(this, 'state', { get: () => 'interrupted' }); } } };
} }, async (t) => {
  ok('context never wakes: chip appears', await t.until(t.chip, 4000)); const box = await t.p.locator('.no-snd').boundingBox(); ok('context never wakes: chip is thumb-sized and on screen', box.height >= 40 && box.y + box.height <= 240 && box.x >= 0, JSON.stringify(box));
  await t.p.locator('.no-snd').tap(); await loud(t, 'chip tapped');
});
await scene('running but frozen', {}, async (t) => {
  ok('running but frozen: starts', await t.noise()); await t.f.evaluate(() => { const v = __ctx[0].currentTime; Object.defineProperty(__ctx[0], 'currentTime', { get: () => v }); });
  ok('running but frozen: noticed', await t.until(async () => (await t.running()) === false, 3000)); ok('running but frozen: chip appears', await t.until(t.chip, 3000)); await wait(300); await t.tap(); await loud(t, 'running but frozen'); ok('running but frozen: old context closed', await t.f.evaluate(() => __ctx.length === 2 && __ctx[0].state === 'closed'));
});
await scene('iPhone', { ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1', fault: () => {
  Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } }); const mk = document.createElement; document.createElement = function (t, ...r) { const e = mk.call(this, t, ...r); if (t === 'audio') window.__el = e; return e; };
  const src = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src'); Object.defineProperty(HTMLMediaElement.prototype, 'src', { get: src.get, set(v) { src.set.call(this, v.startsWith('data:') ? 'data:audio/wav;base64,AAAA' : v); } }); // data: refused, as a strict policy would
} }, async (t) => { await loud(t, 'iPhone'); await t.tap(); ok('iPhone: media channel claimed, silent element playing from its second source', await t.until(() => t.f.evaluate(() => navigator.audioSession.type === 'playback' && !__el.paused && __el.src.startsWith('blob:') && __el.currentTime > 0), 3000)); });

// The sandboxed frame has no origin of its own, so the game's files need an open CORS header, as an artifact host sends.
const host = createServer(async (q, r) => {
  if (q.url === '/host') { r.setHeader('content-type', 'text/html'); r.end('<body style="margin:0"><iframe sandbox="allow-scripts" src="/" style="border:0;width:420px;height:240px"></iframe>'); return; }
  const a = await fetch(new URL(q.url, srv.url)); r.writeHead(a.status, { 'content-type': a.headers.get('content-type') ?? '', 'access-control-allow-origin': '*' }); r.end(Buffer.from(await a.arrayBuffer()));
}); await new Promise((r) => host.listen(0, '127.0.0.1', r));
await scene('sandboxed iframe', { frame: `http://127.0.0.1:${host.address().port}/host` }, (t) => loud(t, 'sandboxed iframe'));
host.close(); await b.close(); await srv.stop(); finish();
