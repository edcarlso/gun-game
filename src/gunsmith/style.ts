/** All gunsmith CSS, scoped under .gs. */
export const CSS = `
.gs{--ink:#140c08;--hot:#ff5a1f;--cream:#ffe9cf;--acid:#ffd21f;--bad:#e5172f;--t:env(safe-area-inset-top,0px);--r:env(safe-area-inset-right,0px);--b:env(safe-area-inset-bottom,0px);--l:env(safe-area-inset-left,0px);--pw:392px;
position:absolute;inset:0;display:none;color:var(--cream);font:500 14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;overflow:hidden;-webkit-user-select:none;user-select:none;touch-action:none;pointer-events:none}
.gs.on{display:block;pointer-events:auto}
.gs *{box-sizing:border-box;margin:0}
.gs button,.gs input{font:inherit;color:inherit;border:0;background:none;padding:0;border-radius:0;outline-offset:2px}
.gs button{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.gs button:focus-visible,.gs input:focus-visible{outline:3px solid var(--acid)}
.gs .hd{font-family:Impact,Haettenschweiler,"Arial Narrow Bold",sans-serif-condensed,sans-serif;font-weight:800;font-synthesis:none;text-transform:uppercase;letter-spacing:.02em;line-height:1}
.gs-stage{position:absolute;inset:0;cursor:grab;touch-action:none}.gs-stage:active{cursor:grabbing}
.gs-vig{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,#140c08c0,#140c0800 290px),linear-gradient(#140c08cc,#140c0800 110px),linear-gradient(#140c0800 calc(100% - 170px),#140c08d9)}
/* top */
.gs-top{position:absolute;left:calc(14px + var(--l));right:calc(14px + var(--r));top:calc(12px + var(--t));display:flex;gap:10px;align-items:flex-start;pointer-events:none;z-index:4}
.gs-top>*{pointer-events:auto}
.gs-id{min-width:0;flex:0 1 auto;display:flex;flex-direction:column;gap:5px;align-items:flex-start}
.gs-name{display:flex;align-items:center;gap:10px;max-width:100%;text-align:left}
.gs-name .hd{font-size:clamp(25px,3.6vw,46px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:2px 6px 3px 0;color:#fff3e2;text-shadow:0 3px 0 #140c08}
.gs-name svg{flex:none;opacity:.6;width:18px;height:18px}
.gs-name input{font-size:clamp(23px,3.2vw,40px);background:var(--ink);color:var(--acid);border-bottom:3px solid var(--acid);width:min(56vw,440px);padding:2px 8px;user-select:text;-webkit-user-select:text}
.gs-crumb{display:flex;gap:2px 6px;white-space:nowrap;max-width:100%;overflow-x:clip;font-size:13px;color:#ffe9cfb8;align-items:center}
.gs-crumb button{position:relative;padding:5px 2px;text-decoration:underline;text-underline-offset:3px;text-decoration-color:#ff5a1f}
.gs-crumb button::after{content:'';position:absolute;inset:-4px -6px -10px}
.gs-crumb b{color:var(--acid);font-weight:600}
.gs-sp{flex:1 0 0}
.gs-ib{width:46px;height:46px;background:#140c08e0;display:grid;place-items:center;clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%)}
.gs-ib svg{width:22px;height:22px}.gs-ib:disabled{opacity:.35;cursor:default}.gs-ib:not(:disabled):hover{background:#3a2114}
.gs button.gs-done{height:46px;padding:0 26px;background:var(--cream);color:var(--ink);font-size:23px;clip-path:polygon(12px 0,100% 0,calc(100% - 12px) 100%,0 100%)}.gs-done:hover{background:#fff}
/* stats */
.gs-stats{position:absolute;left:calc(14px + var(--l));top:calc(112px + var(--t));width:204px;pointer-events:none;display:grid;gap:12px;transition:opacity .2s;z-index:2}
.gs-nums{display:grid;gap:7px}
.gs-num{display:grid;grid-template-columns:auto 1fr;gap:0 9px;align-items:baseline}
.gs-num b{font-size:33px;color:#fff3e2;font-variant-numeric:tabular-nums;text-shadow:0 2px 0 #140c08}
.gs-num:first-child b{font-size:58px;color:var(--acid)}
.gs-num span{font-size:13px;color:#ffe9cfc4;line-height:1.15}
.gs-num.up b{animation:gsup .45s}
@keyframes gsup{0%{color:var(--hot);transform:scale(1.35) translateX(6px)}100%{transform:none}}
.gs-met{display:grid;gap:3px;font-size:13px}.gs-met i{font-style:normal;color:#ffe9cfb0}.gs-met b{font-weight:600;color:#fff3e2;line-height:1.2}
.gs-bar{height:7px;background:#00000080;clip-path:polygon(3px 0,100% 0,calc(100% - 3px) 100%,0 100%)}.gs-bar u{display:block;height:100%;width:100%;transform-origin:0 0;background:linear-gradient(90deg,#8bd450,#ffd21f 45%,#ff5a1f 75%,#e5172f);background-size:204px 100%;transition:clip-path .4s}
/* show-off pay: this pink is on nothing else */
.gs{--pose:#ff7ac0}.gs .p{color:var(--pose);font-weight:700;white-space:nowrap}
.gs .gs-fl{display:grid;gap:7px;width:100%;min-height:44px;padding:8px 9px;text-align:left;background:#140c08b8;pointer-events:auto;align-content:center}.gs .gs-fl:hover{background:#3a2114}
.gs-fx{display:flex;align-items:center;gap:9px}.gs-fx b{font-size:34px;color:var(--pose);font-variant-numeric:tabular-nums}.gs-fx b.up{animation:gsup .45s}.gs-fx>span{font-size:13px;line-height:1.15;color:#ffe9cfc4}.gs-fx em{display:block;font-style:normal;font-weight:600;color:#fff3e2}
.gs-fb{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.gs-fb i{font-style:normal;font-size:12px;line-height:1.2;color:#ffe9cf}.gs-fb s{display:block;height:7px;margin-top:3px;box-shadow:inset 0 0 0 1px var(--pose);text-decoration:none}.gs-fb u{display:block;height:100%;background:var(--pose);transform-origin:0 50%;transition:transform .3s}.gs-fb .no{color:#ffe9cf99}.gs-fb .no s{box-shadow:inset 0 0 0 1px #ffe9cf66}
.gs-tip{font-size:13px;color:#ffe9cfa6}.gs-odd{display:flex;gap:10px;align-items:baseline;justify-content:space-between;padding:9px 12px;background:#26180f}.gs-odd b{font-size:18px;color:#fff3e2}.gs-odd span{font-size:13px;white-space:nowrap}.gs .gs-row .p{color:var(--pose)}
/* dock */
.gs-dock{position:absolute;left:calc(14px + var(--l));right:calc(14px + var(--r));bottom:calc(14px + var(--b));display:flex;gap:9px;align-items:stretch;justify-content:center;pointer-events:none;transition:right .25s;z-index:3}
.gs-dock>*{pointer-events:auto}
.gs.open .gs-dock{right:calc(var(--pw) + 26px + var(--r))}
.gs .gs-b{min-height:52px;padding:0 17px;background:#2b1a10f2;font-size:19px;display:flex;align-items:center;justify-content:center;gap:9px;clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%);white-space:nowrap}
.gs-b:hover{background:#3a2114}.gs-b:active{transform:translateY(2px)}
.gs-b svg{width:20px;height:20px;flex:none}
.gs .gs-b.pri{background:var(--hot);color:var(--ink);font-size:27px;padding:0 28px;min-height:62px}.gs .gs-b.pri:hover{background:#ff7a3a}
.gs .gs-b.pri small{display:block;font:600 12px/1.1 system-ui,sans-serif;text-transform:none;letter-spacing:0;margin-top:3px}
.gs .gs-b.pri.lock{background:#4a2a1a;color:#ffd9b0}
.gs .gs-b.dumb{background:var(--acid);color:var(--ink)}.gs .gs-b.dumb:hover{background:#ffe468}
.gs .gs-b.sel{background:var(--cream);color:var(--ink)}
.gs .gs-b.fire{background:var(--bad);color:#fff3e2;touch-action:none}.gs .gs-b.fire:hover{background:#ff2f45}
.gs-dock .gs-b{align-self:flex-end}
/* pins */
.gs-pins{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:1}
.gs .gs-pin{position:absolute;left:0;top:0;width:46px;height:46px;margin:-23px 0 0 -23px;display:grid;place-items:center;pointer-events:auto;will-change:transform}
.gs-pin i{position:absolute;left:50%;top:50%;height:2px;width:1px;transform-origin:0 50%;background:#ffe9cf99;pointer-events:none}
.gs-pin s{position:relative;text-decoration:none;width:30px;height:30px;display:grid;place-items:center;transition:scale .12s,background .12s;background:var(--hot);color:var(--ink);transform:rotate(45deg);box-shadow:0 0 0 3px #140c08d0}
.gs-pin s svg{width:18px;height:18px;transform:rotate(-45deg)}
.gs-pin.full s{width:19px;height:19px;background:var(--cream)}.gs-pin.full s svg{display:none}
.gs-pin.minor s{width:21px;height:21px;background:#140c08;color:var(--cream);box-shadow:0 0 0 2px #ffe9cfb0}.gs-pin.minor s svg{width:13px;height:13px}
.gs-pin.full.minor s{width:14px;height:14px;background:var(--cream);box-shadow:0 0 0 2px #140c08}
.gs-pin.sel s{background:var(--acid);scale:1.35;color:var(--ink);box-shadow:0 0 0 3px #140c08}
.gs-pin.ghost s{background:#5cf07a;color:var(--ink)}
.gs-pin em{position:absolute;bottom:41px;left:50%;transform:translateX(-50%);font-style:normal;font-size:12px;font-weight:600;background:#140c08;padding:3px 8px;white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .12s}
.gs-pin:hover em,.gs-pin:focus-visible em,.gs-pin.sel em{opacity:1}.gs-pin:hover s{scale:1.25}.gs-pin.sel:hover s{scale:1.35}.gs-pin:hover{z-index:9}
/* panel */
.gs-panel{position:absolute;right:0;top:0;bottom:0;width:calc(var(--pw) + var(--r));padding:calc(70px + var(--t)) calc(14px + var(--r)) 0 16px;background:#140c08f2;clip-path:polygon(0 0,100% 0,100% 100%,0 100%);display:flex;flex-direction:column;gap:10px;transform:translateX(102%);visibility:hidden;transition:transform .26s cubic-bezier(.2,.9,.25,1),visibility 0s .26s;z-index:3}
.gs.open .gs-panel{transform:none;visibility:visible;transition:transform .26s cubic-bezier(.2,.9,.25,1)}
.gs-ph{display:flex;gap:10px;align-items:flex-start;flex:none}.gs-ph>div{flex:1;min-width:0}
.gs-ph h2{font-size:29px;color:#fff3e2}.gs-ph p{color:#ffe9cfc4;font-size:14px;margin-top:4px}
.gs-ph .gs-ib{background:#33201599;flex:none;margin-top:-6px}
.gs-tabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;flex:none;margin:0 -14px 0 -16px;padding:0 16px;touch-action:pan-x}.gs-tabs::-webkit-scrollbar{display:none}
.gs .gs-tab{height:40px;padding:0 13px;font-size:17px;background:#2c1b12;color:#ffe9cfcc;flex:none;clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%)}.gs .gs-tab.big{padding:0 19px;font-size:20px}
.gs .gs-tab.sel{background:var(--hot);color:var(--ink)}
.gs-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:grid;grid-auto-rows:max-content;gap:8px;align-content:start;padding:0 2px calc(20px + var(--b)) 0;scrollbar-width:thin;scrollbar-color:#6b3c22 transparent}
.gs .gs-card{display:grid;grid-template-columns:118px 1fr;gap:3px 12px;text-align:left;background:#26180f;min-height:84px;padding:7px 12px 8px 7px;align-items:center;position:relative;clip-path:polygon(0 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%)}
.gs-card:not(.lock):hover{background:#3b2415}.gs-card:active:not(.lock){background:#ff5a1f55}
.gs-card img,.gs-hero img{width:118px;height:69px;object-fit:contain;display:block;background:radial-gradient(closest-side,#6b3c2280,transparent)}
.gs-card img.wait,.gs-hero img.wait{opacity:0}.gs-card img{transition:opacity .2s}
.gs-card h3{font-size:19px;color:#fff3e2;padding-right:4px}.gs-card p{font-size:12.5px;line-height:1.25;color:#ffe9cfb8;margin-top:3px}
.gs-chips{display:flex;flex-wrap:wrap;gap:1px 9px;margin-top:5px;font-size:12px;font-weight:600;color:#ffe9cf}.gs-chips .g{color:#9be36a}.gs-chips .r{color:#ff8a78}.gs-chips .w{color:var(--acid)}
.gs-card.lock{cursor:default}.gs-card.lock img{filter:brightness(0) invert(.92) sepia(.4) opacity(.3)}.gs-card.lock h3{color:#ffe9cf99}.gs-card.lock p{color:#ffe9cf80}
.gs-card .lk{color:var(--acid);font-size:13px;font-weight:600;display:flex;gap:6px;align-items:center;margin-top:5px}.gs-card .lk svg{width:13px;height:13px;flex:none}
.gs .gs-card .lk.own{color:#9be36a}.gs-card .lk.poor{color:#ffb199}.gs-card .lk.go,.gs-row .lk.go{background:var(--acid);color:var(--ink);padding:4px 8px;font-size:14px;font-weight:700;width:fit-content}.gs-row .lk{font-size:14px;font-weight:600;color:var(--acid)}
.gs-cash{align-self:center;color:var(--acid);font-size:24px;padding:0 6px;text-shadow:0 2px 0 #140c08}
.gs-card.on{box-shadow:inset 4px 0 0 var(--acid)}
.gs-card.wide{grid-template-columns:140px 1fr}.gs-card.wide img{width:140px;height:82px}
.gs-hero{display:grid;place-items:center;background:#26180f;padding:8px}.gs-hero img{width:220px;height:124px}
.gs-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}.gs .gs-acts .gs-b{background:#33201a;min-height:48px;font-size:18px;padding:0 10px}.gs .gs-acts .gs-b:hover{background:#51301f}
.gs .gs-acts .gs-b.span{grid-column:1/-1;min-height:58px;font-size:23px}.gs .gs-acts .gs-b.hot{background:var(--hot);color:var(--ink)}.gs .gs-acts .gs-b.hot:hover{background:#ff7a3a}.gs .gs-acts .gs-b.acid{background:var(--acid);color:var(--ink)}.gs .gs-acts .gs-b.bad{color:#ff9a8c}.gs .gs-acts .gs-b:disabled{opacity:.4;cursor:default}
.gs-sub{font-size:18px;color:#ffe9cf;margin-top:8px}
.gs .gs-row{display:flex;align-items:center;gap:10px;min-height:46px;padding:4px 12px;background:#26180f;text-align:left;width:100%}.gs-row:hover{background:#3b2415}.gs-row b{font-weight:600;flex:1}.gs-row span{color:#ffe9cfa6}.gs-row.empty span{color:var(--hot);font-weight:600}
.gs-note{background:#33201a;padding:10px 12px;font-size:14px;display:grid;gap:7px}.gs-note .gs-bar u{background:var(--hot)}
.gs-sw{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}.gs .gs-sw button{height:74px;background:#26180f;display:grid;grid-template-rows:1fr auto;font-size:13px;font-weight:600;gap:5px;padding:6px}.gs-sw i{display:block;background:var(--c);background-image:linear-gradient(160deg,#ffffff80,#fff0 38%,#0004)}.gs-sw .sel{box-shadow:inset 0 0 0 3px var(--acid)}
.gs-sw .f-hazard{background-image:repeating-linear-gradient(115deg,#0000 0 12px,#17181a 12px 24px)}.gs-sw .f-tiger{background-image:repeating-linear-gradient(98deg,#0000 0 7px,#1a0d06 9px 12px,#0000 14px 17px)}.gs-sw .f-camo{background-image:radial-gradient(ellipse 22px 12px at 25% 30%,#23281a 98%,#0000),radial-gradient(ellipse 26px 14px at 78% 64%,#5a4023 98%,#0000),radial-gradient(ellipse 18px 10px at 45% 90%,#8b8a55 98%,#0000)}.gs-sw .f-bubblegum{background-image:repeating-linear-gradient(125deg,#0000 0 11px,#ff6fc0 11px 22px)}.gs-sw .f-arctic{background-image:conic-gradient(#b9c8d3 25%,#0000 0 50%,#9fb2c2 0 75%,#0000 0);background-size:26px 20px}
.gs-toast{position:absolute;left:50%;top:calc(82px + var(--t));transform:translate(-50%,-14px);background:var(--acid);color:var(--ink);padding:9px 20px;font-size:21px;opacity:0;pointer-events:none;transition:.18s;clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%);z-index:8;text-align:center;max-width:86vw}.gs-toast.on{opacity:1;transform:translate(-50%,0)}
.gs-top.over .gs-id{max-width:calc(100% - 210px)}
@media (max-width:1560px){.gs.open .gs-dock .opt{display:none}}
/* smaller desktop */
@media (max-width:1180px){.gs{--pw:344px}.gs .gs-b{padding:0 12px;font-size:17px}.gs .gs-b.pri{padding:0 20px;font-size:23px}}
/* phones, landscape */
@media (max-height:520px) and (min-aspect-ratio:1/1){.gs{--pw:min(330px,43vw)}
.gs-top{top:calc(7px + var(--t))}.gs-name .hd{font-size:24px}.gs-crumb{font-size:12px}.gs-ib,.gs button.gs-done{height:44px}.gs button.gs-done{font-size:19px;padding:0 18px}.gs-ib{width:44px}
.gs-stats{top:calc(70px + var(--t));width:126px;gap:6px}.gs-nums{gap:1px}.gs-num b{font-size:19px}.gs-num:first-child b{font-size:30px}.gs-num span{font-size:11.5px}.gs-met{font-size:11.5px;gap:2px}.gs-met i{display:none}.gs-bar{height:5px}
.gs-dock{gap:5px;bottom:calc(7px + var(--b))}.gs .gs-b{min-height:44px;font-size:15px;padding:0 10px;gap:5px}.gs .gs-b.pri{min-height:48px;font-size:18px;padding:0 13px}.gs .gs-b.pri small{font-size:11px;margin-top:1px}.gs-b svg{width:16px;height:16px}
.gs-panel{padding-top:calc(56px + var(--t));gap:7px}.gs-ph h2{font-size:22px}.gs-ph p{font-size:12.5px;margin-top:2px}.gs .gs-card{grid-template-columns:92px 1fr;min-height:68px}.gs-card img{width:92px;height:54px}.gs-card h3{font-size:17px}.gs .gs-card.wide{grid-template-columns:92px 1fr}.gs-card.wide img{width:92px;height:54px}.gs-hero{display:none}
.gs.open .gs-nums,.gs.open .gs-mets{visibility:hidden}.gs-fl{gap:4px!important;padding:5px 7px!important}.gs-fx b{font-size:24px}.gs-fx>span{font-size:11.5px}.gs-fx em{display:none}.gs-fb{gap:4px}.gs-fb i{font-size:11px}.gs-fb s{height:5px;margin-top:2px}.gs .gs-acts .gs-b.span{min-height:46px;font-size:18px}.gs .gs-acts .gs-b{min-height:44px;font-size:16px}.gs-pin s{width:23px;height:23px}.gs-pin s svg{width:14px;height:14px}.gs-pin.full s{width:16px;height:16px}.gs-pin.minor s{width:17px;height:17px}.gs-vig{background:linear-gradient(90deg,#140c08c0,#140c0800 200px),linear-gradient(#140c08cc,#140c0800 70px),linear-gradient(#140c0800 calc(100% - 90px),#140c08d9)}}
@media (max-height:520px) and (min-aspect-ratio:1/1) and (max-width:780px){.gs-dock{gap:2px}.gs .gs-b{font-size:13px;padding:0 6px;gap:3px}.gs .gs-b.pri{font-size:14px;padding:0 9px}.gs-dock .gs-b svg{width:13px;height:13px}}
/* Not all of the column fits above the buttons: jokes go before money. */
@media (max-height:385px) and (min-aspect-ratio:1/1){.gs-met:nth-child(3){display:none}}@media (max-height:365px) and (min-aspect-ratio:1/1){.gs-met:nth-child(2){display:none}}@media (max-height:345px) and (min-aspect-ratio:1/1){.gs .gs-mets{display:none!important}}
/* phones, portrait */
@media (max-width:820px) and (max-aspect-ratio:1/1){
.gs-top{gap:6px;left:calc(12px + var(--l));right:calc(12px + var(--r));flex-wrap:wrap}.gs-id{flex:1 0 100%;order:9;margin-top:-2px;gap:1px}.gs-name .hd{font-size:30px}.gs-sp{order:1}.gs-done{order:2}.gs-pin s{width:24px;height:24px}.gs-pin s svg{width:15px;height:15px}.gs-pin.full s{width:17px;height:17px}.gs-pin.minor s{width:18px;height:18px}.gs-vig{background:linear-gradient(#140c08f0,#140c08b0 190px,#140c0800 290px),linear-gradient(#140c0800 calc(100% - 230px),#140c08d9)}.gs button.gs-done{padding:0 18px;font-size:20px}.gs-ib{width:44px}
.gs-stats{top:calc(126px + var(--t));right:calc(14px + var(--r));width:auto;gap:8px}.gs-nums{grid-template-columns:repeat(4,auto);justify-content:space-between}.gs-num{grid-template-columns:1fr;gap:1px}.gs-num b,.gs-num:first-child b{font-size:29px}.gs-num span{font-size:12px}.gs .gs-mets{grid-template-columns:1fr 1fr 1fr!important;gap:12px!important;align-items:end}.gs-met{font-size:12px}.gs-met i{display:none}
.gs-dock{display:grid;grid-template-columns:repeat(6,1fr);gap:7px}.gs .gs-b{padding:0 6px;font-size:17px;gap:7px;min-height:48px}.gs-dock .gs-b{align-self:stretch;grid-column:span 2}.gs .gs-dock .gs-b.pri{grid-column:span 4;order:-2;font-size:20px;padding:0 10px}.gs .gs-b.fire{order:-1}.gs-dock .gs-b.half{grid-column:span 3}
.gs.open .gs-dock{opacity:0;visibility:hidden}.gs.open .gs-mets,.gs.open .gs-nums{visibility:hidden}.gs .gs-fl{grid-template-columns:auto 1fr;align-items:center;gap:12px;padding:6px 10px}.gs-fx{gap:7px}.gs-fx b{font-size:28px}.gs-fx>span{font-size:12px;width:56px}.gs-fx em{display:none}
.gs-panel{left:0;right:0;top:auto;width:auto;height:52%;padding:14px calc(12px + var(--r)) 0 calc(12px + var(--l));transform:translateY(102%);clip-path:polygon(0 14px,42% 14px,calc(42% + 10px) 0,100% 0,100% 100%,0 100%);padding-top:24px}
.gs-tabs{margin:0 -12px;padding:0 12px}.gs-hero{display:none}}
@media (max-width:350px){.gs-top{gap:3px!important}.gs-ib{width:36px!important}.gs button.gs-done{padding:0 14px!important}}
/* A finger can push a row that runs off the edge, a mouse cannot: all of them in sight at once. */
@media (hover:hover) and (pointer:fine){.gs-tabs{flex-wrap:wrap;overflow:visible;margin:0!important;padding:0!important}.gs .gs-tab,.gs .gs-tab.big{height:36px;padding:0 11px;font-size:17px;flex:1 0 auto}}
@media (prefers-reduced-motion:reduce){.gs *{transition:none!important;animation:none!important}}
`;
