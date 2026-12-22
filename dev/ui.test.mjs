// node dev/ui.test.mjs : multi-touch, keyboard and flow checks against the mock game.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
const b = await pw.chromium.launch(), wait = (p, ms = 60) => p.waitForTimeout(ms);
{
  const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', (e) => ok('page error', false, e.message)); await p.goto('http://localhost:5189/dev/ui.html'); await p.waitForFunction('window.__ui'); await wait(p, 400);
  // Real browser touches through CDP, so capture and compatibility mouse events behave as on a phone.
  const cdp = await c.newCDPSession(p), pts = new Map(), send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...pts].map(([id, [x, y]]) => ({ id, x, y })) });
  const down = (id, x, y) => { pts.set(id, [x, y]); return send('touchStart'); }, move = (id, x, y) => { pts.set(id, [x, y]); return send('touchMove'); }, up = (id) => { pts.delete(id); return send(pts.size ? 'touchMove' : 'touchEnd'); };
  const I = () => p.evaluate(() => { const i = { ...__ui.input, queue: [...__ui.input.queue] }; __ui.input.lookX = __ui.input.lookY = 0; __ui.input.queue.length = 0; return i; }), at = (s) => p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s);
  const pc = await at('.play-b'); await p.touchscreen.tap(...pc); await wait(p); ok('first PLAY goes straight in', await p.evaluate(() => __ui.log.includes('play:backyard:rampage'))); await p.evaluate(() => __ui.play()); await I();
  await down(1, 200, 250); await move(1, 200, 215); let i = await I(); ok('stick walks forward', i.moveY > 0.5 && !i.sprint && i.touch, i);
  await move(1, 200, 180); i = await I(); ok('stick edge sprints', i.moveY > 0.95 && i.sprint, i);
  const [fx, fy] = await at('.tb-fire'); await down(2, fx, fy); i = await I(); ok('fire while walking', i.fire && i.moveY > 0.9, i);
  await move(2, fx - 40, fy - 10); i = await I(); ok('drag fire aims', i.fire && i.lookX < -0.1 && i.lookY < 0, i);
  await down(3, 500, 150); await move(3, 540, 150); i = await I(); ok('third finger looks', i.lookX > 0.1 && i.fire && i.moveY > 0.9, i);
  pts.clear(); await send('touchEnd'); i = await I(); ok('all released', !i.fire && i.moveY === 0 && !i.sprint, i);
  // CDP can only lift every finger at once, so single lifts use synthetic pointer events.
  const ptr = (type, id, x, y) => p.evaluate(([t, d, a, b]) => { const l = document.querySelector('.touch'); (document.elementFromPoint(a, b) ?? l).dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: d, pointerType: 'touch', clientX: a, clientY: b })); }, [type, id, x, y]), f2 = await at('.tb-fire2');
  await ptr('pointerdown', 11, 200, 250); await ptr('pointermove', 11, 200, 190); await ptr('pointerdown', 12, fx, fy); await ptr('pointerdown', 13, ...f2); await ptr('pointerup', 12, fx, fy); i = await I(); ok('second trigger keeps firing', i.fire && i.moveY > 0.9, i);
  await ptr('pointerup', 13, ...f2); i = await I(); ok('fire releases, still walking', !i.fire && i.moveY > 0.9, i); await ptr('pointercancel', 11, 200, 190); i = await I(); ok('cancel stops walking', i.moveY === 0 && !i.sprint, i);
  const tap = async (s) => { await down(9, ...(await at(s))); await up(9); await wait(p); }; await tap('.tb-aim'); i = await I(); ok('aim on', i.aim); await tap('.tb-aim'); i = await I(); ok('aim off', !i.aim);
  for (const [s, q] of [['reload', 'reload'], ['stance', 'stance'], ['flourish', 'flourish'], ['swap', 'next'], ['pause', 'pause']]) { await tap(`.tb-${s}`); i = await I(); ok(`${s} queues once`, i.queue.length === 1 && i.queue[0] === q, i.queue); }
  await p.evaluate(() => { __ui.career(1000); __ui.play({ ammo: [{ name: 'a', cur: 1, max: 9, alt: false }, { name: 'b', cur: 1, max: 1, alt: true }] }); }); ok('alt button shows, group hidden', await p.evaluate(() => !document.querySelector('.tb-alt').hidden && document.querySelector('.tb-group').hidden));
  await down(5, ...(await at('.tb-alt'))); i = await I(); ok('alt holds', i.alt); await up(5); i = await I(); ok('alt releases', !i.alt);
  await down(6, ...(await at('.tb-swap'))); await wait(p, 480); await p.screenshot({ path: '.shots/ui-quick.png' }); await up(6); ok('long press lists guns', await p.evaluate(() => document.querySelectorAll('.qk').length === 4)); await wait(p); i = await I(); ok('long press does not also swap', !i.queue.length, i.queue);
  await p.touchscreen.tap(...(await at('.qk:nth-child(2)'))); await wait(p); i = await I(); ok('list picks slot', i.queue[0]?.slot === 1 && await p.evaluate(() => document.querySelector('.quick').hidden), i.queue);
  await down(7, 200, 250); await move(7, 200, 190); await p.evaluate(() => __ui.mock.pause()); i = await I(); ok('pausing drops held input', i.moveY === 0, i); await up(7);
  await p.evaluate(() => { __ui.save.settings.leftHanded = true; __ui.mock.resume(); __ui.play(); }); await down(8, 700, 200); await move(8, 700, 150); i = await I(); ok('left-handed: walk on the right', i.moveY > 0.5, i); await p.screenshot({ path: '.shots/ui-lefty.png' }); await up(8); await c.close();
}
{
  const c = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await c.newPage(); p.on('pageerror', (e) => ok('page error', false, e.message)); await p.goto('http://localhost:5189/dev/ui.html'); await p.waitForFunction('window.__ui'); await wait(p, 300);
  const foc = () => p.evaluate(() => document.activeElement.textContent), on = () => p.evaluate(() => document.querySelector('.menus').dataset.on); await p.evaluate(() => { __ui.career(5000); __ui.set('menu'); });
  await p.keyboard.press('ArrowDown'); ok('arrow focuses PLAY', (await foc()).startsWith('PLAY'), await foc()); await p.screenshot({ path: '.shots/ui-focus.png' }); await p.keyboard.press('Enter'); await wait(p); ok('PLAY opens levels', (await on()) === 'levels'); await p.keyboard.press('ArrowRight'); ok('arrow moves across cards', (await foc()).includes('China'), await foc()); await p.keyboard.press('Escape'); ok('Esc goes back', (await on()) === 'home');
  await p.evaluate(() => { __ui.play(); __ui.mock.pause(); }); await p.keyboard.press('Escape'); ok('Esc resumes', await p.evaluate(() => __ui.mock.state === 'playing')); await p.evaluate(() => __ui.mock.pause()); await p.click('text=SETTINGS >> visible=true'); await p.click('text=RESET PROGRESS >> visible=true'); await p.keyboard.press('Escape'); ok('Esc cancels reset first', (await on()) === 'settings'); await p.keyboard.press('Escape'); ok('then back to pause', (await on()) === 'pause');
  await p.click('text=GUNSMITH >> visible=true'); ok('gunsmith hides ui', await p.evaluate(() => document.querySelector('.gg').hidden)); await p.evaluate(() => __ui.mock.closeGunsmith()); await p.evaluate(() => __ui.results(2)); await wait(p, 2600); await p.click('text=LEVELS >> visible=true'); ok('results to levels', (await on()) === 'levels');
  await p.evaluate(() => __ui.mock.play('backyard', 'free')); console.log('hud ms/frame', await p.evaluate(() => __ui.bench()));
}
await b.close(); console.log(bad ? `${bad} FAILED` : 'ALL OK');
