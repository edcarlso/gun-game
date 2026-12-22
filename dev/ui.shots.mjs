// node dev/ui.shots.mjs [filter] : contact sheets of every screen at every size, plus overflow / tap target checks.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const only = process.argv[2] ?? '', URL = 'http://localhost:5189/dev/ui.html'; mkdirSync('.shots', { recursive: true });
const five = `[...Array(22)].map((_,i)=>({name:'Gun '+i,cur:(i*7)%30,max:30,alt:i===3}))`;
const S = {
  first: `u.career(0);u.set('menu')`, home: `u.career(4900);u.save.equipped='stock:shotgun_pump';u.set('menu')`, levels: `u.career(4900);u.save.levels={backyard:{stars:3,best:21400,bestPct:.95},china_shop:{stars:1,best:9000,bestPct:.4}};u.set('menu');c('LEVELS')`,
  guns: `u.career(12500);u.save.equipped='stock:uzi';u.set('menu');c('GUNS')`, settings: `u.set('menu');c('SETTINGS')`, how: `u.set('menu');c('HOW TO')`,
  hud: `u.career(700);u.play();u.ui.pop(innerWidth*.6,innerHeight*.4,'$45',1);u.ui.pop(innerWidth*.4,innerHeight*.45,'$1,800',3);u.ui.hit('kill')`,
  hudbig: `u.career(9000);u.play({combo:53,comboT:.6,score:184220,timeLeft:7.4,destruction:.72,ammo:[{name:'Bazooka',cur:0,max:1},{name:'Sniper Rifle',cur:3,max:5},{name:'Sniper Rifle',cur:5,max:5},{name:'Machine Gun',cur:61,max:100},{name:'M203',cur:1,max:1,alt:true}],gunName:'Sunday Best',stanceName:'Commando',onTarget:true});u.ui.announce('HEAT RELOAD',undefined,'style');u.ui.unlock({id:'smg_mp5',type:'weapon',at:6500})`,
  hudmob: `u.play({ammo:${five},reloading:true,gunName:'The Committee',mode:'free',timeLeft:null});u.ui.announce('The Backyard','Wreck everything. 90 seconds.','star')`,
  hint: `u.save.seen=[];u.set('playing');u.ui.hud({...u.play(),score:0});u.save.seen=[];u.ui.hud(u.mock&&{gunName:'9mm',stanceName:'Textbook',mode:'rampage',levelName:'x',ammo:[{name:'9mm',cur:15,max:15,alt:false}],reloading:false,fireGroup:'all',score:0,combo:0,comboT:0,timeLeft:90,destruction:0,career:0,aim01:0,overlay:'none',spread:6,onTarget:false,fps:60})`,
  scope: `u.play({overlay:'scope',aim01:1})`, tele: `u.play({overlay:'telescope',aim01:1})`,
  pause: `u.play();u.mock.pause()`, res3: `u.results(3)`, res0: `u.results(0,[])`,
};
const V = [['d', 1280, 720, 0], ['l', 844, 390, 1], ['p', 390, 844, 1], ['s', 360, 640, 1], ['x', 640, 360, 1]];
const b = await pw.chromium.launch();
for (const [vn, w, h, m] of V) {
  const names = Object.keys(S).filter((k) => !only || only.split(',').some((f) => (f.includes('-') ? f === `${k}-${vn}` : f === k || f === `@${vn}`))); if (!names.length) continue;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!m, isMobile: !!m }), p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 500))); p.on('console', (x) => /error|warning/.test(x.type()) && console.log(x.text().slice(0, 300)));
  await p.goto(URL); await p.waitForFunction('window.__ui', null, { timeout: 60000 }); await p.waitForTimeout(600);
  for (const k of names) {
    await p.evaluate(`(()=>{const u=__ui;const c=(t)=>[...document.querySelectorAll('.screen:not([hidden]) button')].find(x=>x.textContent.startsWith(t)).click();${S[k]}})()`);
    await p.waitForTimeout(/^res/.test(k) ? 3600 : /guns|home|first/.test(k) ? 2600 : 330); await p.screenshot({ path: `.shots/ui-${k}-${vn}.png` });
    const bad = await p.evaluate(`(()=>{const o=[],W=innerWidth,H=innerHeight;for(const e of document.querySelectorAll('.gg button,.gg .tb,.gg input')){if(!e.offsetParent)continue;const r=e.getBoundingClientRect(),n=(e.textContent||e.className).slice(0,24);if(Math.min(r.width,r.height)<43.5)o.push('small '+n+' '+(r.width|0)+'x'+(r.height|0));if(r.left<-1||r.right>W+1||(!e.closest('.scroll,.gd,.quick')&&(r.top<-1||r.bottom>H+1)))o.push('off '+n+' '+[r.left|0,r.top|0,r.right|0,r.bottom|0]);if(e.scrollWidth>e.clientWidth+2&&!e.matches('input,.guns-b'))o.push('clip '+n)}
      const t=[...document.querySelectorAll('.tb')].filter(e=>e.offsetParent).map(e=>[e.dataset.b,e.getBoundingClientRect()]);for(let i=0;i<t.length;i++)for(let j=i+1;j<t.length;j++){const a=t[i][1],b=t[j][1],d=Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2);if(d<(a.width+b.width)/2)o.push('overlap '+t[i][0]+'/'+t[j][0])}
      const hud=[...document.querySelectorAll('.h-tl,.h-tc,.h-am,.h-cb:not(.off),.tb,.banner,.am-id')].filter(e=>e.offsetParent&&e.getBoundingClientRect().width);for(let i=0;i<hud.length;i++)for(let j=i+1;j<hud.length;j++){if(hud[i].contains(hud[j])||hud[j].contains(hud[i])||hud[i].matches('.tb')&&hud[j].matches('.tb'))continue;const a=hud[i].getBoundingClientRect(),b=hud[j].getBoundingClientRect();if(a.left<b.right-2&&b.left<a.right-2&&a.top<b.bottom-2&&b.top<a.bottom-2)o.push('hud '+hud[i].className+' x '+hud[j].className)}
      const s=document.querySelector('.screen:not([hidden])');if(s&&s.scrollWidth>W+1)o.push('hscroll');return o})()`);
    if (bad.length) console.log(`${k}-${vn}:`, bad.join(' | '));
  } await ctx.close();
} await b.close();
