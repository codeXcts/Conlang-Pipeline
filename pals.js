/* 🐾 TalPals (v2.3.6 release). A side file: sw.js fetches it fresh when online (own cache, no update banner), so new pal packs ship silently.
 * Used by: games.html (Kids → 🐾 Pals tab, Lessons with Dada), talpals.html (grown-ups who opted in), workshop.html#pals (Pals control panel).
 * Data: localStorage 'talo.pals.p.<name>' per player, 'talo.pals.cfg' {c,t} settings, 'talo.pals.optin' {on:{name:date},t}; all synced by sync.js (newest t wins).
 * Plan + rules: claude/kids-update-plan.md. */
(() => {
  'use strict';
  if (window.TALPALS) return;
  const { esc } = WL;
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const CFGK = 'talo.pals.cfg', OPTK = 'talo.pals.optin', PKEY = n => 'talo.pals.p.' + n;
  // the old 🧪 test data is gone for good (the Testing page is empty again)
  try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (/^talo\.pals\.test/.test(k)) localStorage.removeItem(k); } } catch {}
  const $ = s => document.querySelector(s);
  const toast = m => WL.toast(m);

  // ---------- scoped look (every Pals screen sits inside .tp) ----------
  const CSS = `@font-face { font-family: 'Poppins'; src: url(poppins-500.woff) format('woff'), url(fonts/poppins-500.woff) format('woff'); font-weight: 400 600; }
@font-face { font-family: 'Poppins'; src: url(poppins-700.woff) format('woff'), url(fonts/poppins-700.woff) format('woff'); font-weight: 700 900; }
@font-face { font-family: 'Lora'; src: url(lora.ttf) format('truetype'), url(fonts/lora.ttf) format('truetype'); font-weight: 400 700; }
@keyframes pin { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes gl { to { box-shadow: 0 0 0 3px #fff8, 0 0 26px 10px #f2c14e; } }
@keyframes hop { 50% { transform: translateY(-14px); } }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes wob { 25% { transform: rotate(-10deg); } 75% { transform: rotate(10deg); } }
@keyframes pp { from { transform: scale(.3); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes up { from { transform: translateY(40px); opacity: 0; } }
.tp { --bg:#fbf4e8; --panel:#fffdf8; --ink:#2a2418; --muted:#7a6f5c; --line:#efe3cf; --accent:#c4502f; --soft:#fbe6dc; --sun:#f2c14e; --olive:#6b7a2e; --good:#16a36b; --bad:#c0392b; }
.tp button { font-family: inherit; cursor: pointer; }
.tp .ptop { display: flex; align-items: center; gap: 8px; padding: 12px 16px 8px; }
.tp .ptop h1 { font-size: 22px; font-weight: 800; margin: 0; flex: 1; line-height: 1.15; }
.tp .pback { width: 40px; height: 40px; border-radius: 14px; border: 2px solid var(--line); background: var(--panel); display: grid; place-items: center; font-size: 20px; box-shadow: 0 3px 0 var(--line); color: var(--ink); text-decoration: none; padding: 0; }
.tp .stat { display: inline-flex; align-items: center; gap: 5px; background: var(--panel); border: 2px solid var(--line); border-radius: 999px; padding: 3px 10px 3px 4px; font-weight: 800; font-size: 15px; box-shadow: 0 3px 0 var(--line); }
.tp .pcard { background: var(--panel); border: 2px solid var(--line); box-shadow: 0 4px 0 var(--line); border-radius: 22px; padding: 14px; margin: 0 16px 12px; display: block; color: inherit; text-decoration: none; }
.tp .kick { font-size: 12px; font-weight: 700; letter-spacing: .6px; color: var(--olive); text-transform: uppercase; }
.tp .pbig { display: block; width: calc(100% - 32px); margin: 0 16px 12px; padding: 15px; border: 0; border-radius: 20px; background: var(--accent); color: #fff; font: 800 19px Poppins, system-ui; box-shadow: 0 5px 0 #8f3418; text-align: center; text-decoration: none; }
.tp .pbig:active { transform: translateY(3px); box-shadow: 0 2px 0 #8f3418; }
.tp .pbig.sun { background: var(--sun); color: var(--ink); box-shadow: 0 5px 0 #b8892a; }
.tp .pbig.ol { background: var(--olive); box-shadow: 0 5px 0 #4a5520; }
.tp .pbig.pghost { background: #fff; color: var(--ink); border: 2px solid var(--line); box-shadow: 0 5px 0 var(--line); }
.tp .pbig[disabled] { opacity: .45; }
.tp .row { display: flex; gap: 10px; align-items: center; }
.tp .grow { flex: 1; min-width: 0; }
.tp .muted { color: var(--muted); font-size: 13px; }
.tp .ptiles { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 0 16px 12px; }
.tp .ptile { border: 2px solid var(--line); box-shadow: 0 4px 0 var(--line); border-radius: 20px; padding: 12px; font-weight: 700; font-size: 16px; display: flex; flex-direction: column; gap: 2px; color: inherit; text-decoration: none; background: var(--panel); text-align: left; }
.tp .ptile small { font-weight: 500; color: var(--muted); font-size: 12px; }
.tp .ptile .e { font-size: 30px; }
.tp .pmeter { height: 12px; border-radius: 8px; background: var(--line); overflow: hidden; }
.tp .pmeter i { display: block; height: 100%; background: var(--sun); border-radius: 8px; transition: width .4s; }
.tp .pchip { display: inline-flex; align-items: center; gap: 5px; padding: 5px 12px; border-radius: 999px; border: 2px solid var(--line); font-weight: 700; font-size: 13px; background: var(--panel); color: var(--ink); }
.tp .pchip.on { background: var(--accent); border-color: var(--accent); color: #fff; }
.tp .pchip.off { opacity: .55; background: #f3efe8; }
.tp .pchip i { width: 13px; height: 13px; border-radius: 50%; display: inline-block; }
.tp .ptabs { display: flex; gap: 8px; padding: 0 16px 12px; flex-wrap: wrap; }
.tp .ptabbar { position: fixed; left: 10px; right: 10px; bottom: calc(10px + env(safe-area-inset-bottom)); z-index: 25; display: flex; background: var(--panel); border: 2px solid var(--line); border-radius: 24px; box-shadow: 0 6px 24px rgba(90,50,20,.14); max-width: 500px; margin: 0 auto; }
.tp .ptabbar a { flex: 1; text-align: center; padding: 8px 0 7px; font-weight: 700; font-size: 12px; color: var(--muted); text-decoration: none; }
.tp .ptabbar a .ic { display: block; font-size: 24px; line-height: 1.2; }
.tp .ptabbar a.on { color: var(--accent); }
.tp .glow { box-shadow: 0 0 0 3px #fff6, 0 0 18px 6px #f2c14e !important; animation: gl 1.2s ease-in-out infinite alternate; }
.tp .board { position: relative; height: 380px; margin: 0 auto; width: 370px; }
.tp .sq { position: absolute; width: 82px; height: 82px; border-radius: 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; font-weight: 800; font-size: 12px; border: 3px solid; }
.tp .token { position: absolute; z-index: 3; transition: left .2s ease, top .2s ease; filter: drop-shadow(0 4px 2px #0003); pointer-events: none; }
.tp .token.hop { animation: hop .2s ease; }
.tp .dice { display: inline-block; }
.tp .dice.spin { animation: spin .5s linear infinite; }
.tp .egg { display: inline-block; cursor: pointer; }
.tp .egg.wob { animation: wob .4s ease; }
.tp .ppop { animation: pp .5s cubic-bezier(.2,1.6,.4,1); }
.tp.psh { position: fixed; left: 0; right: 0; bottom: 0; z-index: 60; max-height: 88vh; overflow: auto; background: var(--panel); border-radius: 24px 24px 0 0; box-shadow: 0 -10px 40px rgba(0,0,0,.25); padding: 12px 16px calc(22px + env(safe-area-inset-bottom)); animation: up .25s ease-out; }
.tp.pdm { position: fixed; inset: 0; background: rgba(30,20,10,.4); z-index: 59; }
.tp .pfull { position: fixed; inset: 0; z-index: 70; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 20px; overflow: hidden; }
.tp .grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 0 16px 12px; }
.tp .item { border: 2px solid var(--line); background: var(--panel); border-radius: 16px; padding: 4px 4px 8px; text-align: center; box-shadow: 0 3px 0 var(--line); position: relative; color: var(--ink); font-size: 12px; }
.tp .item.own { border-color: var(--good); }
.tp .item.wear { border-color: var(--accent); background: var(--soft); }
.tp .item.lock { background: #f2ece1; }
.tp .item b { display: block; font-size: 12px; line-height: 1.2; }
.tp .lword { font-family: Lora, Georgia, serif; font-weight: 700; }
.tp .phl { background: var(--soft); color: var(--accent); padding: 0 4px; border-radius: 6px; }
.tp .bigpic { font-size: 110px; line-height: 1.15; }
.tp .bigpic img { width: 200px; height: 200px; object-fit: cover; border-radius: 24px; }
.tp .steps { display: flex; gap: 6px; margin: 0 16px 12px; }
.tp .steps div { flex: 1; text-align: center; font-size: 11px; font-weight: 700; color: var(--muted); }
.tp .steps i { display: block; height: 8px; border-radius: 5px; background: var(--line); margin-bottom: 3px; }
.tp .steps .on { color: var(--accent); }
.tp .steps .on i { background: #e89a7f; }
.tp .steps .dn i { background: var(--accent); }
.tp .pshelf { flex-wrap: wrap; row-gap: 6px; display: flex; justify-content: space-around; align-items: flex-end; border-bottom: 9px solid #b07a3f; border-radius: 3px; padding-top: 6px; margin-bottom: 12px; min-height: 96px; }
.tp .pshelf button { background: none; border: 0; padding: 0; }
.tp .note { background: #fff3cf; border-color: #f2d98a; }
.tp .cin { font: 600 15px Poppins, system-ui; padding: 6px 8px; border: 2px solid var(--line); border-radius: 10px; background: #fff; color: var(--ink); box-sizing: border-box; }
.tp .gch { border-radius: 24px; border: 3px solid var(--line); background: var(--panel); box-shadow: 0 5px 0 var(--line); display: grid; place-items: center; position: relative; padding: 6px; }
.tp .gch:active { transform: translateY(3px); box-shadow: 0 2px 0 var(--line); }
.tp .gpic { font-size: 76px; line-height: 1; }
.tp .gpic img { width: 120px; height: 120px; object-fit: cover; border-radius: 18px; }
.tp { color: var(--ink); font-family: Poppins, system-ui, sans-serif; background: var(--bg); min-height: 60vh; border-radius: 18px; padding-top: 4px; }
.tp.in { animation: pin .28s ease-out; }
.tp .psub { padding-top: 4px; } .tp .psub a { text-decoration: none; }
.tp a.pcard:active, .tp button.pchip:active { transform: translateY(2px); }
.tp details summary { cursor: pointer; }
.tp.psh, .tp.pdm { min-height: 0; border-radius: 24px 24px 0 0; } .tp.pdm { border-radius: 0; background: rgba(30,20,10,.4); }
/* v2.9.0 the board */
.tp .nb { position: relative; border-radius: 26px; overflow: hidden; padding: 10px 6px 14px; display: flex; flex-direction: column-reverse; align-items: center; gap: 10px; }
.tp .nbg, .tp .nbg > svg, .tp .ngt, .tp .ngt > svg { position: absolute; inset: 0; width: 100%; height: 100%; } .tp .nbg { z-index: 0; } .tp .nb.kd .nbg { position: fixed; }
.tp .ngt { opacity: 0; transition: opacity 1.2s; } .tp .nb.night .ngt { opacity: 1; } .tp .nb.still * { transition: none !important; }
.tp .nbox, .tp .nleft, .tp .nst { flex: none; position: relative; z-index: 1; } .tp .nin { display: flow-root; width: 640px; height: 650px; transform-origin: 0 0; position: relative; } .tp .nin > * { margin: 24px 0 0 29px; }
.tp .nin span { display: block; } .tp .nin svg { display: block; overflow: visible; } .tp .nslab { position: absolute; left: -29px; top: -24px; }
.tp .nt { position: absolute; width: 138px; height: 138px; transition: transform .14s; } .tp .nt.dn { transform: translateY(7px); }
.tp .nf { position: absolute; inset: 0; border-radius: 34px; display: flex !important; flex-direction: column; align-items: center; justify-content: center; gap: 4px; color: #fff; }
.tp .nf b { font-weight: 800; font-size: 21px; line-height: 1; }
.tp .n-pal { background: #d84a35; box-shadow: inset 0 5px 0 #fff5, 0 12px 0 #a12c1c; } .tp .n-coin { background: #ffd05e; box-shadow: inset 0 5px 0 #fff8, 0 12px 0 #d08d10; color: #4a3000; } .tp .n-sur { background: #6a5be0; box-shadow: inset 0 5px 0 #fff5, 0 12px 0 #3d329f; } .tp .n-again { background: #4f7d28; box-shadow: inset 0 5px 0 #fff5, 0 12px 0 #3b5e1c; } .tp .n-none { background: #f3e4c3; box-shadow: inset 0 5px 0 #fff8, 0 12px 0 #c7a871; }
.tp .ngl { opacity: 0; transform: scale(.4); transition: opacity .7s, transform .8s cubic-bezier(.3,1.5,.5,1); box-shadow: inset 0 5px 0 #fff5, 0 12px 0 #a12c1c, 0 0 0 6px #ffe9a8, 0 0 34px 12px #ffc23d; } .tp .nb.night .ngl { opacity: 1; transform: none; animation: nglow 1.1s .8s ease-in-out infinite alternate; }
.tp .nl { position: absolute; width: 32px; transform-origin: 16px 0; animation: nsway 2.8s var(--dl) ease-in-out infinite alternate; } .tp .nl .on { opacity: 0; transition: opacity .5s; } .tp .nl.lit .on { opacity: 1; }
.tp .nd { position: absolute; left: 232px; top: 258px; } .tp .nd.go { animation: ntum .7s ease-out; }
.tp .ntk { position: absolute; width: 112px; height: 120px; transition: left .27s linear, top .27s linear; z-index: 3; } .tp .ntk > span { transform-origin: 56px 112px; } .tp .ntk i { font-size: 84px; font-style: normal; } .tp .ntk .hop1 { animation: nhop .33s ease-in-out; }
.tp .wob1 .egb { transform-origin: 30px 48px; animation: nwob 3.6s var(--dl, 0s) ease-in-out infinite; } .tp .trn { animation: ntrn 4.5s var(--dl) ease-in-out infinite; } .tp .lid1 .lid { animation: nlid 4s var(--dl) ease-in-out infinite; }
.tp #nfx2 { position: absolute; left: 0; top: 0; z-index: 4; pointer-events: none; } .tp .nat, .tp .nat > span { position: absolute; }
.tp .nfly { left: -25px; top: -25px; animation: nfly .95s cubic-bezier(.3,.1,.6,1) both; } .tp .ngift { left: -70px; top: -84px; animation: pp .5s cubic-bezier(.2,1.6,.4,1); } .tp .opn .lid { transform-origin: 52px 28px; animation: nopn .5s .35s ease-out forwards; }
.tp .nris { left: -40px; top: -60px; font-size: 76px; line-height: 1; animation: nris .8s .55s cubic-bezier(.2,1.4,.4,1) both; } .tp .nris i { font-style: normal; } .tp .ntoss { left: -48px; top: -48px; animation: ntoss 1s ease-out both; }
.tp .nray { position: absolute; left: 41px; top: 36px; width: 500px; height: 500px; border-radius: 50%; background: repeating-conic-gradient(#ffe39a 0 15deg, #fff3cd 15deg 30deg); animation: pp .45s cubic-bezier(.2,1.5,.4,1); } .tp .ncrk { position: absolute; left: 171px; top: 150px; } .tp .ncrk .egb { transform-origin: 30px 48px; animation: nwob2 1.5s ease-in-out both; }
.tp .nsay { background: #fff; color: #1e1b3a; border-radius: 26px; padding: 12px 18px; font-size: 21px; line-height: 1.2; position: relative; min-height: 60px; box-sizing: border-box; } .tp .nsay b { display: block; font-weight: 800; } .tp .nsay small { display: block; font-size: 15px; font-weight: 600; color: #55506e; margin-top: 3px; }
.tp .nsay::after { content: ''; position: absolute; left: -12px; bottom: 16px; border: 8px solid transparent; border-right-color: #fff; border-left: 0; border-right-width: 14px; }
.tp .nleft { display: grid; grid-template-columns: auto 1fr; align-items: end; gap: 6px 12px; width: 100%; max-width: 460px; } .tp .npal { grid-row: 1 / 3; animation: nbre 3s ease-in-out infinite; transform-origin: 50% 100%; } .tp .npal svg { display: block; overflow: visible; } .tp .nsay { grid-column: 2; }
.tp .nroll { grid-column: 2; border: 0; border-radius: 40px; min-height: 64px; background: #ffc23d; color: #3a2600; box-shadow: 0 8px 0 #d9940f; font: 800 25px Poppins, system-ui; display: flex; align-items: center; justify-content: center; gap: 12px; margin: 0 4px 10px 0; padding: 0 16px; } .tp .nroll:active { transform: translateY(5px); box-shadow: 0 3px 0 #d9940f; } .tp .nroll[disabled] { opacity: 1; background: #f3dfae; box-shadow: 0 8px 0 #d3bb85; color: #5f4a1c; }
.tp .nst { align-self: flex-end; display: flex; gap: 8px; margin-right: 6px; } .tp .nst span { display: flex; align-items: center; gap: 6px; background: #fff; color: #1e1b3a; border-radius: 20px; padding: 5px 12px 5px 7px; font-weight: 800; font-size: 16px; }
.tp .nb.w { flex-direction: row; justify-content: space-between; align-items: center; padding: 0 26px; border-radius: 0; overflow: visible; } .tp .nb.w .nleft { display: flex; flex-direction: column; align-items: center; width: 34vw; max-width: none; margin: 0 auto; gap: 26px; }
.tp .nb.w .nsay { width: 100%; font-size: 30px; padding: 18px 28px; border-radius: 34px; } .tp .nb.w .nsay small { font-size: 20px; } .tp .nb.w .nsay::after { left: 60px; bottom: -22px; border: 12px solid transparent; border-top-color: #fff; border-bottom: 0; border-top-width: 24px; } .tp .nb.w .nroll { width: 100%; min-height: 80px; font-size: 33px; margin: 0; }
@keyframes nhop { 15% { transform: scale(1.12,.86); } 50% { transform: translateY(-46px) scale(.94,1.08); } 85% { transform: none; } 93% { transform: scale(1.14,.84); } }
@keyframes ntum { 25% { transform: translateY(-70px) rotate(130deg) scale(1.15); } 55% { transform: rotate(250deg); } 75% { transform: translateY(-26px) rotate(320deg); } 100% { transform: rotate(360deg); } }
@keyframes nwob { 0%, 82%, 100% { transform: none; } 86%, 94% { transform: rotate(-9deg); } 90%, 98% { transform: rotate(9deg); } }
@keyframes nwob2 { 0% { transform: scale(.4); } 20% { transform: none; } 35%, 55%, 75% { transform: rotate(-12deg); } 45%, 65%, 85% { transform: rotate(12deg); } 100% { transform: scale(1.12); } }
@keyframes ntrn { 0%, 80%, 100% { transform: none; } 90% { transform: scaleX(.15); } } @keyframes nlid { 0%, 86%, 100% { transform: none; } 93% { transform: translateY(-5px); } }
@keyframes nsway { from { transform: rotate(-7deg); } to { transform: rotate(7deg); } } @keyframes nbre { 50% { transform: scale(1.02,.98); } } @keyframes nglow { to { filter: brightness(1.14); } }
@keyframes nopn { to { transform: rotate(68deg) translateY(-8px); } } @keyframes nris { from { transform: translateY(40px) scale(.2); opacity: 0; } to { transform: translateY(-74px); } } @keyframes ntoss { 0% { transform: scale(.4); } 45% { transform: translateY(-90px) rotate(220deg) scale(1.2); } 100% { transform: rotate(360deg); } }
@keyframes nfly { 0% { transform: scale(.3); opacity: 0; } 30% { transform: translate(var(--x), var(--y)); opacity: 1; } 100% { transform: translate(var(--z), -190px) scale(.5); opacity: 0; } }
.tp .lmeet { display: block; text-align: center; } .tp .lwd { margin: 0 16px 14px; } .tp .lwd .lword { font-size: 46px; line-height: 1.2; } .tp .lmean { font-size: 18px; font-weight: 600; margin-bottom: 8px; }
@media (prefers-reduced-motion: reduce) { .tp .nb *, .tp .nb { animation: none !important; transition: none !important; } }
.tp .pfull { z-index: 200; }`;
  if (!document.getElementById('tp-css')) { const st = document.createElement('style'); st.id = 'tp-css'; st.textContent = CSS; document.head.appendChild(st); }
  if (!document.getElementById('tp-defs')) { const d = document.createElement('div'); d.id = 'tp-defs'; d.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><filter id="fuzz" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2"/></filter>
 <filter id="velvet"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .10 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
 <linearGradient id="scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fc8e8"/><stop offset="1" stop-color="#c6b6ee"/></linearGradient><clipPath id="BODYCLIP"><path d="M60 10 C92 10 110 40 112 74 C114 104 96 122 60 122 C24 122 6 104 8 74 C10 40 28 10 60 10Z"/></clipPath><filter id="soft"><feGaussianBlur stdDeviation="1.2"/></filter>


 <filter id="gray" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope=".55" intercept=".4"/><feFuncG type="linear" slope=".55" intercept=".4"/><feFuncB type="linear" slope=".55" intercept=".38"/></feComponentTransfer></filter>
 <filter id="glow"><feGaussianBlur stdDeviation="8"/></filter>
 <filter id="glow2"><feGaussianBlur stdDeviation="3"/></filter>
 <filter id="mist"><feGaussianBlur stdDeviation="12"/></filter>
 <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .08 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs></svg>`; document.body ? document.body.prepend(d) : document.addEventListener('DOMContentLoaded', () => document.body.prepend(d)); }

  // ---------- content: pals and packs (new packs go here; upload pals.js alone) ----------
  const PALS = {
    cappy: { art: 'cappy', name: 'Cappy', word: 'ūfo', meaning: 'water', shop: ['sunhat', 'leaf', 'basket'], special: [['flowers', 'first3'], ['duck', 'lesson']], skins: [] },
    feyra: { art: 'bat', name: 'Feyra', word: 'mağila', meaning: 'food', shop: ['phone', 'kindle', 'shades'], special: [['crown', 'first3'], ['coffee', 'lesson']], skins: [] },
    // pack 2 (look A; B looks are skins in the shop)
    moci: { art: 'mochiA', name: 'Moči', word: 'bogu', meaning: 'brother', shop: ['cap', 'phones', 'banana'], special: [['explorer', 'first3'], ['plane', 'lesson']], skins: [['golden', 'Golden', 'mochiB']] },
    elie: { art: 'eliaA', name: 'Elię', word: 'žaso', meaning: 'sister', shop: ['beret', 'paint', 'beads'], special: [['bubbles', 'first3'], ['butterfly', 'lesson']], skins: [['hearts', 'Hearts', 'eliaB']] },
    // pack 3 (2026-12-16): snow owl + snow leopard, look A; B looks are skins in the shop
    sabnak: { art: 'owlA', name: 'Sabnāk', word: 'wišul', meaning: 'snow', shop: ['muffs', 'cocoa', 'cowl'], special: [['tiara', 'first3'], ['snowman', 'lesson']], skins: [['frost', 'Frost', 'owlB']] },
    flynn: { art: 'leoA', name: 'Flynn', word: 'vlanda', meaning: 'mountain', shop: ['goggles', 'beanie', 'snowball'], special: [['medal', 'first3'], ['sled', 'lesson']], skins: [['cream', 'Cream', 'leoB']] },
    // pack 4 (2026-12-22): red panda + axolotl
    mei: { art: 'meiA', name: 'Mei', word: 'bler', meaning: 'tree', shop: ['rglasses', 'boba', 'backpack'], special: [['leafcrown', 'first3'], ['birdie', 'lesson']], skins: [['honey', 'Honey', 'meiB'], ['cherry', 'Cherry blossom', 'meiC']] },
    axel: { art: 'axelA', name: 'Axel', word: 'wadzu', meaning: 'sea', shop: ['snorkel', 'swimring', 'icepop'], special: [['pearls', 'first3'], ['crab', 'lesson']], skins: [['lagoon', 'Lagoon', 'axelB'], ['midnight', 'Midnight', 'axelC']] },
    // pack 5 (2026-12-22): smoke dragon + koala
    shadow: { art: 'shadowA', name: 'Shadow', word: 'dzin', meaning: 'fire', shop: ['helmet', 'smores', 'bandana'], special: [['medallion', 'first3'], ['goldie', 'lesson']], skins: [['violet', 'Violet dusk', 'shadowB']] },
    lily: { art: 'lilyA', name: 'Lily', word: 'šëmmi', meaning: 'flower', shop: ['bowband', 'letter', 'heartglasses'], special: [['roses', 'first3'], ['ladybug', 'lesson']], skins: [['lilac', 'Lilac', 'lilyB'], ['rosy', 'Rosy hearts', 'lilyC']] },
  };
  // one pack per two-week cycle; each pal's own picture is the pack picture at the same place (pals[i] ↔ pics[i])
  const PACKS = [{ id: 1, name: 'Pack 1', pals: ['cappy', 'feyra'], pics: [1, 2] }, { id: 2, name: 'Pack 2', pals: ['moci', 'elie'], pics: [3, 4] }, { id: 3, name: 'Pack 3', pals: ['sabnak', 'flynn'], pics: [5, 6] }, { id: 4, name: 'Pack 4', pals: ['mei', 'axel'], pics: [7, 8] }, { id: 5, name: 'Pack 5', pals: ['shadow', 'lily'], pics: [9, 10] }];
  const PIC_OF = {}; for (const pk of PACKS) pk.pals.forEach((p, i) => PIC_OF[p] = pk.pics[i]);
  const BASICS = { bow: ['🎀', 'Bow', 'head'], scarf: ['🧣', 'Scarf', 'neck'] };
  // ⚙️ control panel settings (shared by all players; defaults = the plan's starting numbers)
  const DEF = { cap: 4, rDay: 2, cDay: 10, rLesson: 2, rKnown: 1, rStreak: 1, streakLen: 5, board: { pal: 2, coin: 5, again: 2, sur: 3 }, soft: 6, hard: 12, coin: 5, surMin: 3, surMax: 10,
    picBonus: 50, raceBonus: 10, price: 20, prices: {}, basics: { bow: 5, scarf: 10 }, skin: 30, reruns: true, monthly: true, lessonDays: [2, 4, 6],
    gLesson: 2, gGoal: 1, gKnown: 1, gStory: 1, gcLesson: 5, gcGoal: 5, gcWeek: 15, gTreats: false, gCap: 2, gBoard: { pal: 1, coin: 3, again: 0, sur: 2 },   // grown-ups' own board and daily roll cap (v2.8.2); spaces that don't add up to 12 are empty (v2.9.4)
    treats: [['sweet', '🍪', 'Sweet before dinner', 40], ['movie', '🎬', 'Pick the movie', 60], ['ipad', '📱', 'iPad hour (school night)', 80]] };
  let CFG = ls.get(CFGK, null);
  const oldG = b => b && b.pal === 1 && b.coin === 8 && !b.again && b.sur === 3;   // the grown-ups' board before v2.9.4, saved along with other settings
  const cfg = () => { const c = { ...(ls.get(CFGK, null)?.c || {}) }; if (oldG(c.gBoard)) delete c.gBoard; return { ...DEF, ...c, board: { ...DEF.board, ...c.board }, gBoard: { ...DEF.gBoard, ...c.gBoard }, prices: { ...DEF.prices, ...c.prices }, basics: { ...DEF.basics, ...c.basics } }; };
  const saveCfg = c => { CFG = { c, t: Date.now() }; ls.set(CFGK, CFG); };
  const TREATS = { find: f => cfg().treats.find(f), map: f => cfg().treats.map(f) };
  const priceOf = a => BASICS[a] ? cfg().basics[a] ?? 5 : cfg().prices[a] ?? cfg().price;
  const STICKERS = ['⭐', '🌈', '🦋', '🌸', '🍋', '🫒', '🌙', '🐚', '🎈', '🍓'];
  const SLOTK = { Head: 'head', Face: 'face', Neck: 'neck', Hold: 'hold' };
  const slotOf = a => BASICS[a] ? BASICS[a][2] : SLOTK[ART.SLOT[a]] || 'hold';
  const nameOf = a => BASICS[a] ? BASICS[a][1] : ART.NAMES[a] || a;
  const DEF_BOARD = ['pal', 'coin', 'sur', 'coin', 'again', 'coin', 'pal', 'sur', 'coin', 'again', 'sur', 'coin'];
  const capOf = () => GROWN ? cfg().gCap : cfg().cap;
  function BOARDF() {   // the 12 spaces, spread evenly from the control panel counts
    const b = { ...(GROWN ? cfg().gBoard : cfg().board) }, ks = ['pal', 'coin', 'sur', 'again']; let n = ks.reduce((s, k) => s + (+b[k] || 0), 0);
    if (GROWN && n < 12) { b.none = 12 - n; n = 12; ks.push('none'); }   // grown-ups: the rest are empty spaces
    if (n !== 12 || !GROWN && (b.pal === 2 && b.coin === 5 && b.again === 2 && b.sur === 3)) return DEF_BOARD;
    const out = [], placed = { pal: 0, coin: 0, sur: 0, again: 0, none: 0 };
    for (let i = 0; i < 12; i++) { let best = null, bv = -9; for (const k of ks) { const v = b[k] * (i + 1) / 12 - placed[k]; if (b[k] > placed[k] && v > bv) { bv = v; best = k; } } out.push(best); placed[best]++; }
    return out;
  }

  // ---------- players ----------
  const today = () => WL.day();
  const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return WL.day(x); };
  const mondayOf = d => { const x = new Date(d + 'T12:00:00'); return addDays(d, -((x.getDay() + 6) % 7)); };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const newCycle = (n, kind, pals, pack, start) => ({ n, kind, pals, pics: pals.map(p => PIC_OF[p]).filter(Boolean), pack: pack || null, start: start || mondayOf(today()), ticket: false, made: Date.now() });
  const fresh = () => ({ v: 2, coins: 0, rolls: 0, pos: 0, pity: 0, week: 1, owned: {}, unlocked: {}, pics: {}, lessons: {}, lessonLog: [], firstOk: {},
    earned: { d: '', n: 0 }, stickers: [], treats: [], showoff: null, rollsUsed: 0, landings: 0, days: {}, gamesOpen: '', streak: 0,
    cyc: null, history: [], tickets: 0, queued: false, lastRerun: [], lastMonthly: '' });
  let NAME = null, GROWN = false, S = fresh();
  // v2.9.4: coins and rolls are a RECORD (S.log): every change is a line with its own id, and two devices join their lines (WL.palMerge, core.js).
  // Before, the newest save replaced the other one whole: a device that was behind could undo a pal, its clothes and what was already paid.
  // S.coins / S.rolls are only the totals of S.base + S.log. Never change them directly: use tx().
  const join = WL.palMerge || ((a, b) => (b.t || 0) > (a.t || 0) ? { ...a, ...b } : { ...b, ...a });
  const total = () => { if (WL.palSum) Object.assign(S, WL.palSum(S)); };
  let RAW = null;   // the save as this page last read or wrote it
  const rawOf = n => { try { return localStorage.getItem(PKEY(n)); } catch { return null; } };
  const bare = s => JSON.stringify({ ...s, t: 0, at: 0 });
  function pull() {   // another page or a sync wrote this save meanwhile: join it in
    const raw = rawOf(NAME); if (!raw || raw === RAW) return false;
    let o = null; try { o = JSON.parse(raw); } catch {} if (!o) return false;
    Object.assign(S, join(S, o)); RAW = raw; return true;
  }
  const save = mine => {   // mine === false: not the player's own move (the calendar, Dada, a pop-up), so their board and outfits stay as they left them
    if (!NAME) return; if (mine !== false) S.at = Date.now(); pull();
    const was = RAW; if (was) { try { if (bare(JSON.parse(was)) === bare(S)) return; } catch {} }
    S.t = Date.now(); ls.set(PKEY(NAME), S); RAW = rawOf(NAME);
  };
  function tx(k, o = {}) {   // one line in the record; an id that is already there is never paid twice
    const i = o.id || k + '|' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); if (S.log.some(x => x.i === i)) return false;
    const e = { i, t: Date.now(), d: o.d || today(), k }; if (o.c) e.c = o.c; if (o.r) e.r = o.r; if (o.n) e.n = o.n; if (o.m != null) e.m = o.m; const dv = ls.get('wl.sync.device', null)?.id; if (dv) e.v = dv;   // v = the device that wrote it
    S.log.push(e); if (WL.palSum) total(); else { S.coins += o.c || 0; S.rolls += o.r || 0; } return true;
  }
  const capUsed = d => (S.log || []).reduce((a, x) => a + (x.m != null && x.d === d ? x.r || 0 : 0), 0) + (GROWN ? S.led?.[d]?.r || 0 : S.earned?.d === d ? S.earned.n : 0);   // led / earned: what was paid before the record
  // A grown-up who turned TalPals on is a grown-up everywhere, also when they play in the Kids app: one board, one daily cap, rolls only
  // from their own learning (Mom's report, 2026-12-28: the Kids door gave her the kids' board and a second cap on the same save).
  const isGrown = n => !!(ls.get(OPTK, {}).on || {})[n] && WL.people().includes(n);
  function use(name, grown) {   // load a player (kids: their name; grown-ups who opted in: theirs)
    NAME = name; GROWN = !!grown || isGrown(name);
    S = Object.assign(fresh(), ls.get(PKEY(name), {})); RAW = rawOf(name);
    if (!S.base) { S.base = { c: S.coins || 0, r: S.rolls || 0, t: S.t || 0, d: today() }; S.log = []; S.at = S.t || 0; }   // the record starts with what they have
    S.log ||= [];
    if (S.log.length > 2500 && WL.palSum) {   // a long record: everything older than three months becomes the new starting numbers
      const f = addDays(today(), -92).slice(0, 8) + '01', old = WL.palSum({ base: S.base, log: S.log.filter(x => x.d < f) });
      if (f > (S.base.f || '')) { S.base = { c: old.coins, r: old.rolls, t: S.base.t, d: f, f }; S.log = S.log.filter(x => x.d >= f); }
    }
    total();
    if (!S.cyc) { S.cyc = newCycle(1, 'new', PACKS[0].pals, 1); S.lastMonthly ||= today(); }
    if (GROWN) S.start ||= today();
    for (const p of Object.values(PIC_OF)) S.pics[p] ??= 0;
    tick();
  }
  const peek = name => Object.assign(fresh(), ls.get(PKEY(name), {}));
  const curPic = () => S.cyc.pics[S.week - 1] ?? S.cyc.pics[0];
  const released = () => [...new Set([...S.history.flatMap(c => c.pals), ...S.cyc.pals])];
  const missingPals = () => released().filter(p => !S.owned[p]);
  // per-day numbers for the Pals insights
  const day = (d = today()) => S.days[d] ||= { cE: 0, cS: 0, sp: { acc: 0, treat: 0 }, rE: { lesson: 0, known: 0, streak: 0, again: 0 }, rU: 0, capHit: 0, g: { r: 0, f: 0, m: 0, ns: 0 }, lessons: 0 };
  const addCoins = (n, k, o) => { if (tx(k, { ...o, c: n })) { day().cE += n; return true; } return false; };
  const spend = (n, kind, o) => { if (tx(kind === 'treat' ? 'treat' : 'buy', { ...o, c: -n })) { day().cS += n; day().sp[kind] += n; } };
  function earn(n, why, src = 'lesson', quiet) {   // rolls from learning, capped per day (kids only: grown-ups' rolls come from grownSync)
    if (GROWN) return 0;
    const CAP = capOf(), k = Math.max(0, Math.min(n, CAP - capUsed(today()))); if (k) tx('learn', { r: k, n: why, m: CAP }); day().rE[src] += k; if (k < n) day().capHit = 1; save();
    if (!quiet) { if (k) toast(`🎲 +${k} roll${k > 1 ? 's' : ''} for your pals · ${why}`); else if (n) toast(`🎲 That's all the rolls for today (${CAP}). More tomorrow!`); }
    return k;
  }
  function addPts(n) { if (NAME) for (let i = 0; i < n; i++) WL.log(NAME, 'kids'); }   // race points: effort, logged like the kids' games
  // the calendar moves the cycle on: week 2 after 7 days, a new cycle after 14 (cycles start on Mondays)
  function tick() {
    let moved = false;
    for (let guard = 0; guard < 30; guard++) {
      const st = S.cyc.start, d = today();
      if (d >= addDays(st, 14)) { nextCycle(addDays(st, 14)); moved = true; continue; }
      const w = d >= addDays(st, 7) && S.cyc.pals.length ? 2 : 1; if (w !== S.week) { S.week = w; moved = true; }
      break;
    }
    if (moved) save(false);
  }

  // ---------- art: plush pals + weekly pictures (locked look) ----------
/* ART: TalPals (locked look 2026-12-07) + weekly pictures. From claude/mocks-plush-pals.html and claude/mocks-banners.html. */
const ART=(()=>{
const PAW=(x,y,c)=>`<ellipse cx="${x}" cy="${y}" rx="6.5" ry="5.5" fill="${c}"/><path d="M${x-3} ${y-1} v3 M${x} ${y-1.5} v3.4 M${x+3} ${y-1} v3" stroke="#0003" stroke-width="1" stroke-linecap="round"/>`;
const ACC={
 shades:p=>`<g transform="translate(0 0)"><path d="M25 56 L14 51 M95 56 L106 51" stroke="#2a1f45" stroke-width="2.4" stroke-linecap="round"/>${[36,84].map(x=>`<path transform="translate(${x} 59)" d="M0 -11 L3.2 -3.6 L11 -3.4 L5 1.8 L7 9.6 L0 5.2 L-7 9.6 L-5 1.8 L-11 -3.4 L-3.2 -3.6Z" fill="#ff7fb0" stroke="#2a1f45" stroke-width="2" stroke-linejoin="round"/><path transform="translate(${x} 59)" d="M-4 -3 L1 -6" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>`).join('')}<path d="M47 56 Q60 50 73 56" stroke="#2a1f45" stroke-width="2.4" fill="none"/></g>`,
 crown:p=>`<g transform="translate(60 6) rotate(-6)"><path d="M-17 8 L-19 -10 L-9 -1 L0 -14 L9 -1 L19 -10 L17 8Z" fill="#f2c14e"/><path d="M-17 8 L17 8 L17 4 L-17 4Z" fill="#d9a531"/>${[[-19,-10],[0,-14],[19,-10]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.6" fill="#f7a1b5"/>`).join('')}<circle cx="0" cy="2" r="2.6" fill="#7fc8e8"/><path d="M-12 -2 L-8 3" stroke="#fff8" stroke-width="1.6" stroke-linecap="round"/></g>`,
 phone:p=>`<g transform="translate(92 92) rotate(12)"><rect x="-8" y="-14" width="16" height="27" rx="4" fill="#f28fb0"/><rect x="-6" y="-11.5" width="12" height="20" rx="2" fill="#2b2b45"/><rect x="-6" y="-11.5" width="12" height="20" rx="2" fill="url(#scr)" opacity=".9"/><circle cx="-2" cy="-5" r="2" fill="#f2c14e"/><rect x="-4" y="0" width="8" height="1.6" rx=".8" fill="#fff9"/><rect x="-4" y="3" width="5" height="1.6" rx=".8" fill="#fff9"/><circle cx="4" cy="-9.5" r="1" fill="#fff6"/></g>${PAW(86,104,p.edge)}`,
 kindle:p=>`<g transform="translate(60 98) rotate(-4)"><rect x="-17" y="-14" width="34" height="27" rx="4" fill="#3b3a44"/><rect x="-14" y="-11.5" width="28" height="20" rx="1.5" fill="#f3efe3"/>${[-8,-5,-2,1,4].map(y=>`<rect x="-11" y="${y}" width="${y==4?12:22}" height="1.4" rx=".7" fill="#9a958a"/>`).join('')}</g>${PAW(41,104,p.edge)}${PAW(79,104,p.edge)}`,
 coffee:p=>`<g transform="translate(90 96)"><path d="M-9 -10 L9 -10 L7.5 9 Q7 12 4 12 L-4 12 Q-7 12 -7.5 9Z" fill="#fff7ec"/><path d="M9 -5 q7 0 6 6 q-1 5 -7 4" stroke="#fff7ec" stroke-width="3" fill="none"/><rect x="-9" y="-3" width="18" height="6" fill="#c4502f"/><ellipse cx="0" cy="-10" rx="9" ry="2.6" fill="#6b4027"/><path d="M-3 -15 q-3 -4 0 -8 M3 -15 q-3 -4 0 -8" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/></g>${PAW(83,107,p.edge)}`,
 blanket:p=>`<g clip-path="url(#BODYCLIP)"><path d="M-2 64 Q30 72 40 76 Q36 100 40 130 L-2 130Z" fill="#7fae9a"/><path d="M122 64 Q90 72 80 76 Q84 100 80 130 L122 130Z" fill="#7fae9a"/><g stroke="#f6e7c8" stroke-width="2" opacity=".9"><path d="M6 70 L34 130 M18 72 L40 116 M86 116 L102 72 M80 130 L114 70"/><path d="M0 92 L38 92 M82 92 L120 92 M0 108 L40 108 M80 108 L120 108"/></g></g><path d="M40 76 Q36 100 40 126 M80 76 Q84 100 80 126" stroke="#5d8c78" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M40 76 Q30 72 8 66 M80 76 Q90 72 112 66" stroke="#5d8c78" stroke-width="2" fill="none" stroke-dasharray="2 2"/>`,
 sunhat:p=>`<g transform="translate(60 12) rotate(-5)"><ellipse cx="0" cy="2" rx="34" ry="8" fill="#e9c97c"/><path d="M-17 2 Q-17 -15 0 -15 Q17 -15 17 2Z" fill="#f1d68e"/><path d="M-17 -2 Q0 2 17 -2 L17 2 Q0 6 -17 2Z" fill="#c4502f"/><path d="M-30 2 q30 6 60 0 M-26 -1 q26 4 52 0" stroke="#d4b161" stroke-width="1" fill="none"/></g>`,
 leaf:p=>`<path d="M100 104 L104 34" stroke="#6b5a2e" stroke-width="2.6" stroke-linecap="round"/><g transform="translate(104 32) rotate(-14)"><path d="M-30 4 Q-28 -22 0 -24 Q28 -22 30 4 Q22 0 15 5 Q8 0 0 5 Q-8 0 -15 5 Q-22 0 -30 4Z" fill="#7d9a3a"/><path d="M0 -24 L0 5 M0 -12 L-18 -2 M0 -12 L18 -2 M0 -18 L-12 -10 M0 -18 L12 -10" stroke="#5f7a28" stroke-width="1.4" fill="none"/></g>${PAW(99,104,p.edge)}`,
 basket:p=>`<g transform="translate(36 100)"><path d="M-15 -14 Q0 -30 15 -14" stroke="#9a6a3a" stroke-width="3" fill="none"/><path d="M-16 -8 L16 -8 L13 12 Q12 15 9 15 L-9 15 Q-12 15 -13 12Z" fill="#c9965c"/><path d="M-15 -2 L15 -2 M-14 5 L14 5 M-8 -8 L-7 15 M0 -8 L0 15 M8 -8 L7 15" stroke="#9a6a3a" stroke-width="1.2"/><path d="M-17 -10 Q-8 -14 0 -10 Q8 -14 17 -10 L16 -6 L-16 -6Z" fill="#e86a5a"/><path d="M-12 -9 l3 0 M-3 -10 l3 0 M6 -9 l3 0" stroke="#fff" stroke-width="1.6"/><circle cx="6" cy="-15" r="4" fill="#e04b3c"/><path d="M6 -19 l1 -3" stroke="#6b7a2e" stroke-width="1.4"/></g>${PAW(48,106,p.edge)}`,
 flowers:p=>`<g>${[[-26,14],[-16,8],[-5,5],[6,5],[17,8],[27,14]].map(([x,y],i)=>`<g transform="translate(${60+x} ${y})">${[0,72,144,216,288].map(r=>`<ellipse cx="0" cy="-3.6" rx="2.8" ry="3.8" fill="${['#f7a1b5','#fff7ec','#f5d547','#c6b6ee','#f7a1b5','#fff7ec'][i]}" transform="rotate(${r})"/>`).join('')}<circle r="2" fill="#f2c14e"/></g>`).join('')}<path d="M32 15 Q60 0 88 15" stroke="#7d9a3a" stroke-width="2" fill="none" opacity=".7"/></g>`,
 duck:p=>`<g transform="translate(76 6)"><ellipse cx="0" cy="4" rx="11" ry="8" fill="#f8d65a"/><circle cx="-4" cy="-5" r="7" fill="#f8d65a"/><path d="M-11 -5 l-6 1.5 6 2Z" fill="#f0913a"/><circle cx="-5.5" cy="-6.5" r="1.4" fill="#1d1410"/><path d="M4 2 q5 -2 7 3" stroke="#e9bf3c" stroke-width="2" fill="none"/><ellipse cx="-8" cy="-2" rx="2" ry="1.2" fill="#ff9a8a" opacity=".5"/></g>`
};
const SLOT={shades:'Face',crown:'Head',phone:'Hold',kindle:'Hold',coffee:'Hold',blanket:'Neck',sunhat:'Head',leaf:'Hold',basket:'Hold',flowers:'Head',duck:'Head'};
const NAMES={shades:'Star sunglasses',crown:'Crown',phone:'Cell phone',kindle:'Kindle',coffee:'Coffee',blanket:'Cozy blanket',sunhat:'Straw sun hat',leaf:'Leaf umbrella',basket:'Picnic basket',flowers:'Flower crown',duck:'Duckling buddy'};

const BODY='M60 10 C92 10 110 40 112 74 C114 104 96 122 60 122 C24 122 6 104 8 74 C10 40 28 10 60 10Z';
let gid=0;
function plush(p,ex='happy',sz=200,o={}){const id='q'+(gid++);let g='';
 g+=`<defs><clipPath id="${id}"><path d="${BODY}"/></clipPath><radialGradient id="${id}g" cx=".42" cy=".32" r=".78"><stop offset="0" stop-color="${p.light}"/><stop offset=".7" stop-color="${p.body}"/><stop offset="1" stop-color="${p.edge}"/></radialGradient></defs>`;
 g+=`<ellipse cx="60" cy="122" rx="46" ry="6" fill="#0002" filter="url(#soft)"/>`;
 g+=p.back||'';
 g+=`<path d="${BODY}" fill="url(#${id}g)"/>`;
 g+=`<g clip-path="url(#${id})">${p.print||''}<rect x="0" y="0" width="120" height="130" filter="url(#velvet)" fill="#000"/></g>`;
 g+=`<g clip-path="url(#${id})">${p.belly||''}</g>`;
 g+=p.front||'';
 // face: stitched dot eyes, simple
 const ey=p.ey||64,x1=p.ex||36;
 const eye=x=>p.eyeArt?p.eyeArt(x,ey,ex):ex=='sleepy'?`<path d="M${x-5} ${ey} Q${x} ${ey+4} ${x+5} ${ey}" stroke="#1d1410" stroke-width="2.4" fill="none" stroke-linecap="round"/>`:`<circle cx="${x}" cy="${ey}" r="${ex=='wow'?6:5.2}" fill="#1d1410"/><circle cx="${x}" cy="${ey}" r="${ex=='wow'?6:5.2}" fill="none" stroke="#000" stroke-width=".6" stroke-dasharray="1 1" opacity=".5"/><ellipse cx="${x+1.6}" cy="${ey-1.8}" rx="1.4" ry="1" fill="#fff" opacity=".55"/>`;
 g+=eye(x1)+eye(120-x1);
 if(p.cheeks!==0)g+=`<ellipse cx="${x1-4}" cy="${ey+11}" rx="6" ry="3.4" fill="#ff9a8a" opacity=".35" filter="url(#soft)"/><ellipse cx="${124-x1}" cy="${ey+11}" rx="6" ry="3.4" fill="#ff9a8a" opacity=".35" filter="url(#soft)"/>`;
 g+=p.face(ex);
 if(ex=='sleepy')g+=`<text x="98" y="30" font-family="Poppins" font-weight="800" font-size="13" fill="#6a8fb0">z</text><text x="107" y="20" font-family="Poppins" font-weight="800" font-size="9" fill="#6a8fb0">z</text>`;
 if(o.bow)g+=`<g transform="translate(84 24)"><path d="M0 0 Q-12 -10 -13 0 Q-12 10 0 0Z M0 0 Q12 -10 13 0 Q12 10 0 0Z" fill="${o.bow}"/><circle r="3.6" fill="${o.bow}" stroke="#0002"/></g>`;
 if(o.scarf)g+=`<g clip-path="url(#${id})"><path d="M0 90 Q60 101 120 90 L120 100 Q60 111 0 100Z" fill="${o.scarf}"/><path d="M0 92 Q60 103 120 92" stroke="#fff6" stroke-width="1" stroke-dasharray="2 2" fill="none"/></g>`;
 (o.acc||[]).forEach(a=>{g+=ACC[a](p)});
 return `<svg width="${sz}" height="${sz}" viewBox="-14 -6 148 138" style="overflow:visible">${g}</svg>`}
// fuzzy belly patch (faux fur), mound shape at the bottom
const fur=(c,shade,shape)=>`<g filter="url(#fuzz)"><path d="${shape||'M22 126 Q20 90 60 88 Q100 90 98 126Z'}" fill="${c}"/></g><g opacity=".45" stroke="${shade}" stroke-width=".9" stroke-linecap="round">${Array.from({length:26},(_,i)=>{const x=32+(i*7.3)%56,y=96+(i*11.7)%22;return `<path d="M${x} ${y} l${(i%3)-1} 3.5"/>`}).join('')}</g>`;
const ear=(x,y,r,c,inner,rot)=>`<g transform="rotate(${rot} ${x} ${y})"><path d="M${x-r} ${y+4} Q${x-r} ${y-r*1.4} ${x} ${y-r*1.4} Q${x+r} ${y-r*1.4} ${x+r} ${y+4}Z" fill="${c}"/><path d="M${x-r*.5} ${y+3} Q${x-r*.5} ${y-r*.8} ${x} ${y-r*.8} Q${x+r*.5} ${y-r*.8} ${x+r*.5} ${y+3}Z" fill="${inner}"/></g>`;
const P={
 cappy:{n:'Cappy',w:'ūfo',m:'water',body:'#b98a5c',light:'#c99c6e',edge:'#9a6f45',ey:62,ex:35,
  back:ear(28,26,8,'#9a6c42','#7a5232',-28)+ear(92,26,8,'#9a6c42','#7a5232',28),
  belly:fur('#e6cba6','#b48a60','M22 126 Q20 90 60 88 Q100 90 98 126Z'),
  face:ex=>`<path d="M48 61 Q48 51 60 51 Q72 51 72 61 L71 73 Q70 81 60 81 Q50 81 49 73Z" fill="#a4764b"/><path d="M48 61 Q48 51 60 51 Q72 51 72 61 L71 73 Q70 81 60 81 Q50 81 49 73Z" fill="none" stroke="#7d5634" stroke-width="1" stroke-dasharray="1.6 1.4"/><ellipse cx="55.5" cy="62" rx="2" ry="1.3" fill="#3a2416"/><ellipse cx="64.5" cy="62" rx="2" ry="1.3" fill="#3a2416"/>`+({happy:`<path d="M56 71 Q60 75 64 71" stroke="#1d1410" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,sleepy:`<path d="M57 72 L63 72" stroke="#1d1410" stroke-width="1.8" stroke-linecap="round"/>`,wow:`<ellipse cx="60" cy="73" rx="2.6" ry="3.2" fill="#1d1410"/>`}[ex])},
 cappyB:{n:'Cappy',w:'ūfo',m:'water',body:'#b98a5c',light:'#c99c6e',edge:'#9a6f45',ey:62,ex:35,
  back:ear(28,26,8,'#9a6c42','#7a5232',-28)+ear(92,26,8,'#9a6c42','#7a5232',28),
  belly:fur('#e9cfae','#b48a60','M22 126 Q20 90 60 88 Q100 90 98 126Z')+`<g transform="translate(60 106)"><path d="M0 -10 q-7 9 -7 13 a7 7 0 0 0 14 0 q0 -4 -7 -13z" fill="#5bbbe6"/><path d="M0 -10 q-7 9 -7 13 a7 7 0 0 0 14 0 q0 -4 -7 -13z" fill="none" stroke="#2f8fbf" stroke-width="1" stroke-dasharray="1.6 1.4"/><ellipse cx="-2.5" cy="2" rx="1.6" ry="2.4" fill="#fff" opacity=".8"/></g>`,
  face:null},
 bat:{n:'Feyra',w:'mağila',m:'food',body:'#7e68b8',light:'#9b86d2',edge:'#5f4c94',ey:58,ex:36,
  back:`<g><path d="M14 66 Q-4 52 -14 60 Q-8 64 -10 70 Q-2 68 2 76 Q6 70 12 76Z" fill="#c6b6ee"/><path d="M14 66 L-6 62 M12 70 L0 70" stroke="#a593d8" stroke-width="1.4"/><path d="M106 66 Q124 52 134 60 Q128 64 130 70 Q122 68 118 76 Q114 70 108 76Z" fill="#c6b6ee"/><path d="M106 66 L126 62 M108 70 L120 70" stroke="#a593d8" stroke-width="1.4"/></g>`+ear(30,22,10,'#7e68b8','#c6b6ee',-22)+ear(90,22,10,'#7e68b8','#c6b6ee',22),
  belly:`<g filter="url(#fuzz)"><path d="M22 126 Q20 90 60 88 Q100 90 98 126Z" fill="#2f2a5c"/></g>${[[44,104,2.4],[60,111,2.8],[80,112,1.8],[38,115,1.5]].map(([x,y,r])=>`<path d="M${x} ${y-r*2} Q${x+r*.4} ${y-r*.4} ${x+r*2} ${y} Q${x+r*.4} ${y+r*.4} ${x} ${y+r*2} Q${x-r*.4} ${y+r*.4} ${x-r*2} ${y} Q${x-r*.4} ${y-r*.4} ${x} ${y-r*2}Z" fill="#f5d547"/>`).join('')}<path d="M70 96 a5.5 5.5 0 1 0 6 8.5 a4.6 4.6 0 1 1 -6 -8.5z" fill="#fbe9a6"/>`,
  face:ex=>({happy:`<path d="M55 72 Q60 76 65 72" stroke="#1d1410" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M57 73.5 l1 2.6 1 -2.2 M63 73.5 l-1 2.6 -1 -2.2" fill="#fff"/>`,sleepy:`<path d="M57 73 L63 73" stroke="#1d1410" stroke-width="1.8" stroke-linecap="round"/>`,wow:`<ellipse cx="60" cy="74" rx="2.6" ry="3.2" fill="#1d1410"/>`}[ex])},
 tiger:{n:'Tiger pal',w:'[word]',m:'placeholder',body:'#f29a45',light:'#f8b465',edge:'#d97a2a',ey:60,ex:36,
  back:ear(28,24,9,'#f29a45','#fff4e4',-25)+ear(92,24,9,'#f29a45','#fff4e4',25),
  print:`<g fill="#6b3a1c" opacity=".85">${[[60,10,0,3,12],[48,13,-20,2.6,9],[72,13,20,2.6,9],[8,56,80,3,13],[6,74,90,3,12],[112,56,-80,3,13],[114,74,-90,3,12],[14,92,100,2.6,10],[106,92,-100,2.6,10],[22,40,60,2.4,9],[98,40,-60,2.4,9]].map(([x,y,r,w,h])=>`<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0 Q${w} ${h*.5} 0 ${h} Q${-w} ${h*.5} 0 0Z"/>`).join('')}</g>`,
  belly:fur('#fff7ec','#e0c9a8'),
  front:`<g filter="url(#fuzz)"><path d="M14 52 Q4 70 12 88 Q18 80 24 82 Q20 70 22 56Z" fill="#fff7ec"/><path d="M106 52 Q116 70 108 88 Q102 80 96 82 Q100 70 98 56Z" fill="#fff7ec"/></g>`,
  face:ex=>`<path d="M46 72 Q46 62 54 62 Q57 62 60 65 Q63 62 66 62 Q74 62 74 72 Q74 82 60 82 Q46 82 46 72Z" fill="#fff7ec"/><path d="M55 64 Q60 61 65 64 Q63 69 60 69 Q57 69 55 64Z" fill="#3a2016"/>`+({happy:`<path d="M54 72 Q57 76 60 72 Q63 76 66 72" stroke="#1d1410" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,sleepy:`<path d="M57 73 L63 73" stroke="#1d1410" stroke-width="1.8" stroke-linecap="round"/>`,wow:`<ellipse cx="60" cy="74" rx="2.6" ry="3.2" fill="#1d1410"/>`}[ex])}
};
P.cappyB.face=P.cappy.face;
// pack 2 (2026-12-08): Moči + Elię, look A; B looks are shop skins
const mouth = (ex, y = 76) => ({ happy: `<path d="M55 ${y} Q60 ${y + 5} 65 ${y}" stroke="#1d1410" stroke-width="1.8" fill="none" stroke-linecap="round"/>`, sleepy: `<path d="M57 ${y + 1} L63 ${y + 1}" stroke="#1d1410" stroke-width="1.8" stroke-linecap="round"/>`, wow: `<ellipse cx="60" cy="${y + 2}" rx="2.6" ry="3.2" fill="#1d1410"/>` }[ex]);
const sideEar = (x, y, r, c, inner) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * .58}" fill="${inner}"/>`;
const ossicone = (x, knob) => `<path d="M${x - 2.6} 20 L${x - 2} 2 Q${x} 0 ${x + 2} 2 L${x + 2.6} 20Z" fill="#d9a33a"/><circle cx="${x}" cy="1" r="5.2" fill="${knob}"/>`;
function spots(cols, seed, big) { let s = '', sd = seed; const R = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
  const P = big ? [[24, 40], [92, 38], [18, 78], [102, 74], [40, 22], [80, 22], [30, 104], [90, 102]] : [[26, 38], [94, 40], [16, 64], [104, 62], [22, 90], [98, 88], [44, 20], [76, 20], [60, 14], [34, 108], [86, 108], [12, 46], [108, 48]];
  for (const [x, y] of P) { const r = (big ? 9 : 6) + R() * 3, n = 6, pts = [...Array(n).keys()].map(i => { const a = i / n * 6.283 + R() * .5, rr = r * (.8 + R() * .35); return `${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`; });
    s += big ? `<path transform="translate(${x} ${y}) scale(${r / 9})" d="M0 4 C-8 -2 -6 -9 0 -5 C6 -9 8 -2 0 4Z" fill="${cols[0]}"/>` : `<polygon points="${pts.join(' ')}" fill="${cols[0]}" stroke-linejoin="round" stroke="${cols[0]}" stroke-width="3"/>`; }
  return s; }
Object.assign(P, {
  mochiA: { n: 'Moči', w: 'bogu', m: 'brother', body: '#8a5a3c', light: '#a37252', edge: '#6b432a', ey: 64, ex: 44,
    back: sideEar(8, 62, 13, '#8a5a3c', '#f2c9a0') + sideEar(112, 62, 13, '#8a5a3c', '#f2c9a0'),
    print: `<path d="M60 56 C52 42 28 44 29 63 C30 81 45 91 60 91 C75 91 90 81 91 63 C92 44 68 42 60 56Z" fill="#f2c9a0"/>`,
    front: `<path d="M54 12 q2 -10 8 -4 q4 -8 8 2" fill="none" stroke="#6b432a" stroke-width="3" stroke-linecap="round"/>`,
    belly: fur('#f0cfa8', '#c79a6e', 'M22 126 Q20 90 60 88 Q100 90 98 126Z'),
    face: ex => `<ellipse cx="57" cy="71" rx="1.6" ry="1.1" fill="#3a2416"/><ellipse cx="63" cy="71" rx="1.6" ry="1.1" fill="#3a2416"/>` + mouth(ex, 77) },
  mochiB: { n: 'Moči', w: 'bogu', m: 'brother', body: '#c98a3e', light: '#dca15a', edge: '#a96e2a', ey: 62, ex: 42,
    back: sideEar(10, 60, 11, '#c98a3e', '#fbe3c0') + sideEar(110, 60, 11, '#c98a3e', '#fbe3c0'),
    print: `<ellipse cx="60" cy="68" rx="29" ry="24" fill="#fbe3c0"/>`,
    front: `<path d="M60 12 q-9 -6 -4 -12 q5 6 4 12 q8 -8 12 -3" fill="none" stroke="#a96e2a" stroke-width="3" stroke-linecap="round"/>`,
    belly: fur('#fbe3c0', '#d9ae78', 'M22 126 Q20 90 60 88 Q100 90 98 126Z'),
    face: ex => `<ellipse cx="57" cy="70" rx="1.6" ry="1.1" fill="#3a2416"/><ellipse cx="63" cy="70" rx="1.6" ry="1.1" fill="#3a2416"/>` + mouth(ex, 76) },
  eliaA: { n: 'Elię', w: 'žaso', m: 'sister', body: '#f0bd52', light: '#f6d27c', edge: '#d49c36', ey: 60, ex: 38,
    back: ossicone(46, '#a8652a') + ossicone(74, '#a8652a') + `<g transform="rotate(-62 20 30)"><ellipse cx="20" cy="30" rx="6" ry="12" fill="#f0bd52"/><ellipse cx="20" cy="31" rx="3" ry="7" fill="#f6dca0"/></g><g transform="rotate(62 100 30)"><ellipse cx="100" cy="30" rx="6" ry="12" fill="#f0bd52"/><ellipse cx="100" cy="31" rx="3" ry="7" fill="#f6dca0"/></g>`,
    print: spots(['#b8742e'], 7, false),
    belly: fur('#fbe6bf', '#d9b37a', 'M22 126 Q20 90 60 88 Q100 90 98 126Z'),
    face: ex => `<ellipse cx="60" cy="76" rx="18" ry="12" fill="#fbe6bf"/><ellipse cx="54" cy="73" rx="2.2" ry="1.4" fill="#8a5a2a"/><ellipse cx="66" cy="73" rx="2.2" ry="1.4" fill="#8a5a2a"/>` + mouth(ex, 79) },
  eliaB: { n: 'Elię', w: 'žaso', m: 'sister', body: '#f6d58c', light: '#fae4ad', edge: '#e0b764', ey: 61, ex: 38,
    back: ossicone(46, '#e98aa6') + ossicone(74, '#e98aa6') + `<g transform="rotate(-62 20 30)"><ellipse cx="20" cy="30" rx="6" ry="12" fill="#f6d58c"/><ellipse cx="20" cy="31" rx="3" ry="7" fill="#fbe9c4"/></g><g transform="rotate(62 100 30)"><ellipse cx="100" cy="30" rx="6" ry="12" fill="#f6d58c"/><ellipse cx="100" cy="31" rx="3" ry="7" fill="#fbe9c4"/></g>`,
    print: spots(['#e3a066'], 11, true),
    belly: fur('#fff3dc', '#e3c38c', 'M22 126 Q20 90 60 88 Q100 90 98 126Z'),
    face: ex => `<path d="M30 55 l-4 -3 M31 51 l-3 -4 M90 55 l4 -3 M89 51 l3 -4" stroke="#1d1410" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="54" cy="74" rx="2" ry="1.3" fill="#b07a4a"/><ellipse cx="66" cy="74" rx="2" ry="1.3" fill="#b07a4a"/>` + mouth(ex, 79) },
});
// pack 2 accessories (2026-12-08): Moči shop cap/headphones/banana, special explorer hat/paper plane; Elię shop beret/paint set/beads, special butterfly/bubble wand
Object.assign(ACC,{
 cap:p=>`<g transform="translate(60 14) rotate(-4)"><path d="M-20 4 Q-20 -16 0 -16 Q20 -16 20 4Z" fill="#d9493a"/><path d="M-20 4 Q0 8 20 4 L20 7 Q0 11 -20 7Z" fill="#b83a2d"/><path d="M8 5 Q30 3 38 9 Q26 12 8 9Z" fill="#b83a2d"/><path d="M0 -16 L0 4 M-11 -13 Q-8 -4 -9 5 M11 -13 Q8 -4 9 5" stroke="#0002" stroke-width="1" fill="none"/><circle cx="0" cy="-16" r="2.4" fill="#f2c14e"/><path d="M-6 -6 h12" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>`,
 phones:p=>`<path d="M30 94 Q60 112 90 94" stroke="#4a4f6a" stroke-width="3.4" fill="none" stroke-linecap="round"/>${[30,90].map(x=>`<g transform="translate(${x} 93)"><ellipse rx="9" ry="10.5" fill="#5ec2b8"/><ellipse rx="5.6" ry="7" fill="#2f4a5a"/><ellipse cx="-2" cy="-3" rx="2" ry="2.6" fill="#fff" opacity=".35"/></g>`).join('')}`,
 banana:p=>`<g transform="translate(92 92) rotate(-20)"><path d="M-4 -16 Q-10 0 -2 14 Q10 22 18 12 Q6 10 2 -2 Q0 -10 2 -16Z" fill="#f5d547"/><path d="M-4 -16 Q-10 0 -2 14" stroke="#d9b131" stroke-width="1.6" fill="none"/><path d="M-3 -16 L2 -16 L1 -20 L-2 -20Z" fill="#7a5a2a"/><path d="M0 -6 Q2 6 10 12" stroke="#fff6b8" stroke-width="1.6" fill="none" opacity=".8"/></g>${PAW(86,104,p.edge)}`,
 explorer:p=>`<g transform="translate(60 12) rotate(-6)"><ellipse cx="0" cy="3" rx="31" ry="7.5" fill="#c9a66b"/><path d="M-18 3 Q-19 -17 0 -18 Q19 -17 18 3Z" fill="#d8b97e"/><path d="M-18 -2 Q0 2 18 -2 L18 3 Q0 7 -18 3Z" fill="#6b4a2a"/><circle cx="9" cy="0.5" r="2.4" fill="#f2c14e"/><path d="M-27 3 q27 5 54 0" stroke="#a9874f" stroke-width="1" fill="none"/></g>`,
 plane:p=>`<g transform="translate(108 82) rotate(-24) scale(1.45)"><path d="M-16 4 L18 -6 L-6 12Z" fill="#cfe9f7" stroke="#7fb6d6" stroke-width="1" stroke-linejoin="round"/><path d="M-16 4 L18 -6 L-4 4Z" fill="#a9d4ee" stroke="#7fb6d6" stroke-width="1" stroke-linejoin="round"/><path d="M-6 12 L-4 4 L18 -6" stroke="#cfc6b2" stroke-width="1" fill="none"/></g>${PAW(100,100,p.edge)}`,
 beret:p=>`<g transform="translate(62 10) rotate(-10)"><ellipse cx="0" cy="0" rx="24" ry="10" fill="#c4502f"/><path d="M-22 2 Q0 10 22 2 L21 5 Q0 13 -21 5Z" fill="#9f3d22"/><path d="M0 -10 q1 -5 4 -6" stroke="#9f3d22" stroke-width="2.4" stroke-linecap="round" fill="none"/><ellipse cx="-8" cy="-4" rx="8" ry="2.6" fill="#fff" opacity=".18"/></g>`,
 paint:p=>`<g transform="translate(34 100) rotate(10)"><path d="M-16 -2 Q-18 -14 -2 -15 Q14 -16 16 -4 Q17 6 6 6 Q2 6 2 10 Q1 14 -6 12 Q-15 9 -16 -2Z" fill="#f1dcb0"/><circle cx="7" cy="-8" r="3.4" fill="#fff9"/>${[['#e63946',-9,-8],['#3a86ff',-1,-10],['#38b000',-10,0],['#ffd60a',9,-1]].map(([c,x,y])=>`<circle cx="${x}" cy="${y}" r="3" fill="${c}"/>`).join('')}</g><g transform="translate(90 96) rotate(28)"><rect x="-1.6" y="-16" width="3.2" height="22" rx="1.4" fill="#8a5a2b"/><rect x="-2" y="-19" width="4" height="4" fill="#c9c9c9"/><path d="M-2 -19 Q0 -27 2 -19Z" fill="#3a86ff"/></g>${PAW(41,104,p.edge)}${PAW(87,104,p.edge)}`,
 beads:p=>`<g clip-path="url(#BODYCLIP)">${Array.from({length:13},(_,i)=>{const t=i/12,x=30+t*60,y=90+Math.sin(t*Math.PI)*12;return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i===6?5:3.6}" fill="${['#f7a1b5','#7fc8e8','#f5d547','#c6b6ee'][i%4]}"/><circle cx="${(x-1).toFixed(1)}" cy="${(y-1.2).toFixed(1)}" r="1.1" fill="#fff" opacity=".7"/>`}).join('')}</g>`,
 butterfly:p=>`<g transform="translate(80 8) rotate(14)"><path d="M0 0 Q-14 -14 -16 -2 Q-15 6 0 2Z" fill="#9b7fe0"/><path d="M0 0 Q14 -14 16 -2 Q15 6 0 2Z" fill="#9b7fe0"/><path d="M0 2 Q-10 6 -9 12 Q-3 12 0 4Z M0 2 Q10 6 9 12 Q3 12 0 4Z" fill="#f7a1b5"/><circle cx="-8" cy="-4" r="2.2" fill="#fff7ec"/><circle cx="8" cy="-4" r="2.2" fill="#fff7ec"/><ellipse cx="0" cy="3" rx="1.8" ry="6" fill="#3a2a4a"/><path d="M-1 -3 q-3 -5 -6 -6 M1 -3 q3 -5 6 -6" stroke="#3a2a4a" stroke-width="1" fill="none" stroke-linecap="round"/></g>`,
 bubbles:p=>`<path d="M94 104 L104 70" stroke="#f28fb0" stroke-width="2.6" stroke-linecap="round"/><circle cx="105" cy="64" r="7" fill="none" stroke="#f28fb0" stroke-width="2.4"/>${[[116,44,8],[100,32,5.5],[124,24,4],[112,60,3]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#bfe6f5" opacity=".35" stroke="#9fd3ea" stroke-width="1"/><path d="M${x-r*.5} ${y-r*.3} q${r*.3} ${-r*.4} ${r*.6} ${-r*.3}" stroke="#fff" stroke-width="1.2" fill="none"/>`).join('')}${PAW(95,104,p.edge)}`,
});
Object.assign(SLOT,{cap:'Head',phones:'Neck',banana:'Hold',explorer:'Head',plane:'Hold',beret:'Head',paint:'Hold',beads:'Neck',butterfly:'Head',bubbles:'Hold'});
Object.assign(NAMES,{cap:'Baseball cap',phones:'Headphones',banana:'Banana',explorer:'Explorer hat',plane:'Paper plane',beret:'Painter beret',paint:'Paint set',beads:'Bead necklace',butterfly:'Butterfly buddy',bubbles:'Bubble wand'});
// ---------- pack 3 art (2026-12-16) ----------
(() => {

const beak = (ex, c, y = 70) => `<path d="M55 ${y} Q60 ${y - 2} 65 ${y} L60 ${y + 8}Z" fill="${c}"/><path d="M55 ${y} Q60 ${y - 2} 65 ${y} L60 ${y + 8}Z" fill="none" stroke="#0003" stroke-width=".8" stroke-dasharray="1.4 1.2"/>` + (ex === 'wow' ? `<ellipse cx="60" cy="${y + 11}" rx="2" ry="2.4" fill="#1d1410"/>` : '');
const tuft = (x, rot, c) => `<g transform="rotate(${rot} ${x} 20)"><path d="M${x - 7} 22 Q${x - 3} 4 ${x + 2} 0 Q${x + 2} 12 ${x + 7} 22Z" fill="${c}"/></g>`;
const speck = (c, n, seed, flake) => { let s = '', sd = seed; const R = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
  for (let i = 0; i < n; i++) { const x = 14 + R() * 92, y = 18 + R() * 90; if (y > 46 && y < 86 && x > 30 && x < 90) continue;
    s += flake ? `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" stroke="${c}" stroke-width="1.2" stroke-linecap="round"><path d="M-3 0h6M0 -3v6M-2 -2l4 4M2 -2l-4 4"/></g>` : `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q3 2.4 6 0" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round"/>`; }
  return s; };
const disc = (ring, fill) => [42, 78].map(x => `<circle cx="${x}" cy="60" r="13" fill="${fill}"/><circle cx="${x}" cy="60" r="8" fill="${ring}"/>`).join('');
const owlWing = (c, d) => `<path d="M12 60 Q-4 78 6 100 Q14 92 20 96 Z" fill="${c}"/><path d="M108 60 Q124 78 114 100 Q106 92 100 96 Z" fill="${c}"/><path d="M8 78 l6 2 M6 88 l7 1 M112 78 l-6 2 M114 88 l-7 1" stroke="${d}" stroke-width="1.4" stroke-linecap="round"/>`;
Object.assign(P, {
  owlA: { n: 'Sabnāk', w: 'wišul', m: 'snow', body: '#f1f3f8', light: '#ffffff', edge: '#cfd6e2', ey: 60, ex: 42, cheeks: 0,
    back: owlWing('#e6eaf2', '#8f99ad') + tuft(32, -18, '#e6eaf2') + tuft(88, 18, '#e6eaf2'),
    print: speck('#5d6679', 26, 5, false),
    front: disc('#f4c84a', '#ffffff'),
    belly: `<g filter="url(#fuzz)"><path d="M22 126 Q20 90 60 88 Q100 90 98 126Z" fill="#ffffff"/></g>` + speck('#9aa3b6', 6, 9, false),
    face: ex => beak(ex, '#4b4f5c', 69) },
  owlB: { n: 'Sabnāk', w: 'wišul', m: 'snow', body: '#d8e3f5', light: '#eef3fc', edge: '#a9badb', ey: 60, ex: 42, cheeks: 1,
    back: owlWing('#c7d5ee', '#7d8fb8') + tuft(32, -18, '#c7d5ee') + tuft(88, 18, '#c7d5ee'),
    print: speck('#ffffff', 16, 3, true),
    front: disc('#b9e1f6', '#ffffff'),
    belly: `<g filter="url(#fuzz)"><path d="M22 126 Q20 90 60 88 Q100 90 98 126Z" fill="#f5f8fe"/></g><g transform="translate(60 108)" stroke="#8fb3e0" stroke-width="1.6" stroke-linecap="round"><path d="M-6 0h12M0 -6v12M-4 -4l8 8M4 -4l-8 8"/></g>`,
    face: ex => beak(ex, '#f0a64a', 69) },
});
function fur(c, shade) { return `<g filter="url(#fuzz)"><path d="M22 126 Q20 90 60 88 Q100 90 98 126Z" fill="${c}"/></g><g opacity=".45" stroke="${shade}" stroke-width=".9" stroke-linecap="round">${Array.from({ length: 26 }, (_, i) => { const x = 32 + (i * 7.3) % 56, y = 96 + (i * 11.7) % 22; return `<path d="M${x} ${y} l${(i % 3) - 1} 3.5"/>`; }).join('')}</g>`; }
})();
(() => {

const mouth = (ex, y = 77) => ({ happy: `<path d="M55 ${y} Q57.5 ${y + 4} 60 ${y} Q62.5 ${y + 4} 65 ${y}" stroke="#1d1410" stroke-width="1.8" fill="none" stroke-linecap="round"/>`, sleepy: `<path d="M57 ${y + 1} L63 ${y + 1}" stroke="#1d1410" stroke-width="1.8" stroke-linecap="round"/>`, wow: `<ellipse cx="60" cy="${y + 2}" rx="2.6" ry="3.2" fill="#1d1410"/>` }[ex]);
const ear = (x, y, c, inner) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}"/><circle cx="${x}" cy="${y + 1}" r="5" fill="${inner}"/>`;
// snow-leopard rosettes: a ring of 4-5 soft blobs with gaps (open rosette), small solid spots on the head
const ros = (c, seed, inner) => { let s = '', sd = seed; const R = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
  const big = [[22,40,6.5],[98,40,6.5],[14,66,6],[106,66,6],[24,92,6.5],[96,92,6.5],[60,104,5],[40,112,5],[80,112,5],[12,88,4.5],[108,88,4.5]];
  for (const [x, y, r] of big) { const n = 4 + Math.floor(R() * 2), a0 = R() * 6.28;
    if (inner) s += `<circle cx="${x}" cy="${y}" r="${(r * .8).toFixed(1)}" fill="${inner}"/>`;
    for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + (R() - .5) * .4, bx = x + Math.cos(a) * r, by = y + Math.sin(a) * r, rx = 2 + R() * 1.4, ry = 1.4 + R() * .8;
      s += `<ellipse cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" transform="rotate(${(a * 57.3 + 90).toFixed(0)} ${bx.toFixed(1)} ${by.toFixed(1)})" fill="${c}"/>`; } }
  for (const [x, y, r] of [[44,22,1.8],[54,16,1.6],[66,16,1.6],[76,22,1.8],[60,24,1.4],[36,30,1.5],[84,30,1.5],[50,28,1.2],[70,28,1.2]]) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  return s; };
// long, thick, rounded tail: from the back of the body, sweeping round the side and up, with dark rings and a dark tip
const tail = (c, ring) => `<path d="M88 112 C112 122 134 112 136 88 C138 66 128 48 116 44 C108 42 104 50 110 56 C118 64 122 76 120 90 C118 104 104 108 92 102Z" fill="${c}"/>
  <g stroke="${ring}" stroke-width="3" fill="none" stroke-linecap="round"><path d="M127 100 q-6 -1 -8 -5"/><path d="M132 82 q-6 1 -10 -2"/><path d="M128 64 q-5 3 -10 1"/></g>
  <circle cx="113" cy="49" r="7.2" fill="${ring}"/>`;
Object.assign(P, {
  leoA: { n: 'Flynn', w: 'vlanda', m: 'mountain', body: '#d9dade', light: '#eeeef1', edge: '#b0b2ba', ey: 60, ex: 38,
    back: tail('#cfd0d6', '#4a4b55') + ear(26, 17, '#d9dade', '#f3d3cf') + ear(94, 17, '#d9dade', '#f3d3cf'),
    print: ros('#4a4b55', 4, '#c4c5cc'),
    belly: `<g filter="url(#fuzz)"><path d="M22 126 Q20 90 60 88 Q100 90 98 126Z" fill="#f8f8fa"/></g>`,
    face: ex => `<ellipse cx="60" cy="75" rx="15" ry="10" fill="#f8f8fa"/><path d="M56 68 Q60 66 64 68 Q62 72 60 72 Q58 72 56 68Z" fill="#d98b8b"/>` + mouth(ex, 75) },
  leoB: { n: 'Flynn', w: 'vlanda', m: 'mountain', body: '#efe6d6', light: '#faf4ea', edge: '#cfc1a8', ey: 60, ex: 38,
    back: tail('#e6dcc8', '#9a8c7a') + ear(26, 17, '#efe6d6', '#f6cfd4') + ear(94, 17, '#efe6d6', '#f6cfd4'),
    print: ros('#a99a86', 8, '#e3d6bf'),
    belly: `<g filter="url(#fuzz)"><path d="M22 126 Q20 90 60 88 Q100 90 98 126Z" fill="#fffaf1"/></g>`,
    face: ex => `<ellipse cx="60" cy="75" rx="15" ry="10" fill="#fffaf1"/><path d="M56 68 Q60 66 64 68 Q62 72 60 72 Q58 72 56 68Z" fill="#e59aa6"/>` + mouth(ex, 75) },
});
})();
(() => {
const A = ACC, PAW3 = (x, y, c) => `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="5.5" fill="${c}"/><path d="M${x-3} ${y-1} v3 M${x} ${y-1.5} v3.4 M${x+3} ${y-1} v3" stroke="#0003" stroke-width="1" stroke-linecap="round"/>`;
const flake = (x, y, r, c, w = 1.6) => `<g transform="translate(${x} ${y})" stroke="${c}" stroke-width="${w}" stroke-linecap="round">${[0, 60, 120].map(a => `<g transform="rotate(${a})"><path d="M0 ${-r} V${r}"/><path d="M-${r * .3} ${-r * .7} L0 ${-r * .45} L${r * .3} ${-r * .7} M-${r * .3} ${r * .7} L0 ${r * .45} L${r * .3} ${r * .7}"/></g>`).join('')}</g>`;
Object.assign(A, {
  // Sabnāk: shop earmuffs / cocoa / knit cowl · specials snowflake tiara (first3), snowman buddy (lesson)
  muffs: p => `<path d="M14 52 Q14 6 60 6 Q106 6 106 52" stroke="#c94f6d" stroke-width="5" fill="none" stroke-linecap="round"/>${[14, 106].map(x => `<g filter="url(#fuzz)"><circle cx="${x}" cy="54" r="13" fill="#f6c3d0"/></g><circle cx="${x}" cy="54" r="7" fill="#fbe0e7" opacity=".7"/>`).join('')}`,
  cocoa: p => `<g transform="translate(96 86)"><path d="M-10 -8 h20 l-2 20 q0 4 -4 4 h-8 q-4 0 -4 -4z" fill="#e85d75"/><path d="M10 -4 q8 0 7 7 q-1 6 -8 5" stroke="#e85d75" stroke-width="3" fill="none"/><ellipse cx="0" cy="-8" rx="10" ry="2.6" fill="#7a4a2a"/><circle cx="-4" cy="-10" r="2.6" fill="#fff"/><circle cx="1" cy="-11" r="2.4" fill="#fff"/><circle cx="4" cy="-9" r="2.2" fill="#fff"/><path d="M-3 -16 q-3 -4 0 -8 M3 -16 q-3 -4 0 -8" stroke="#bbb" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".7"/><path d="M-6 4 h12" stroke="#fff6" stroke-width="2"/></g>${PAW(86, 104, p.edge)}`,
  cowl: p => `<g clip-path="url(#BODYCLIP)"><path d="M0 86 Q60 100 120 86 L120 104 Q60 118 0 104Z" fill="#7fb6d6"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${6 + i * 10} ${90 + Math.sin(i / 11 * Math.PI) * 6} q3 5 0 10 M${10 + i * 10} ${90 + Math.sin(i / 11 * Math.PI) * 6} q-3 5 0 10" stroke="#5e97ba" stroke-width="1.6" fill="none"/>`).join('')}</g>`,
  tiara: p => `<g transform="translate(60 12)"><path d="M-22 6 Q0 -2 22 6" stroke="#bfe3f7" stroke-width="3" fill="none"/>${flake(0, -6, 9, '#7fc8e8', 2.2)}${flake(-15, 0, 5, '#a9dcf2')}${flake(15, 0, 5, '#a9dcf2')}<circle cx="0" cy="-6" r="2" fill="#fff"/></g>`,
  snowman: p => `<g transform="translate(104 84) scale(1.3)"><circle cx="0" cy="10" r="11" fill="#fff" stroke="#d6dde8"/><circle cx="0" cy="-6" r="8" fill="#fff" stroke="#d6dde8"/><circle cx="-2.6" cy="-8" r="1.2" fill="#333"/><circle cx="2.6" cy="-8" r="1.2" fill="#333"/><path d="M0 -6 l6 1.5 -6 1z" fill="#f08a3c"/><path d="M-8 -1 q8 5 16 0" stroke="#e85d75" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-6 -13 h12 v-7 h-12z M-9 -13 h18" stroke="#333" stroke-width="1.4" fill="#444"/><circle cx="0" cy="8" r="1.3" fill="#333"/><circle cx="0" cy="13" r="1.3" fill="#333"/></g>${PAW(92, 106, p.edge)}`,
  // Flynn: shop ski goggles / pompom beanie / snowball · specials mountain medal (first3), sled (lesson)
  goggles: p => `<path d="M14 58 Q60 50 106 58" stroke="#3a3f55" stroke-width="4" fill="none"/><rect x="26" y="49" width="68" height="22" rx="11" fill="#3a3f55"/><rect x="29" y="52" width="62" height="16" rx="8" fill="url(#scr)"/><path d="M36 56 q6 -2 10 0" stroke="#fff" stroke-width="2" opacity=".8" stroke-linecap="round"/><path d="M58 52 v16" stroke="#3a3f55" stroke-width="2.4"/>`,
  beanie: p => `<g transform="translate(60 12)"><path d="M-28 10 Q-28 -20 0 -20 Q28 -20 28 10Z" fill="#f2a43a"/><path d="M-30 6 h60 v8 q-30 4 -60 0z" fill="#d9822a"/>${[-20, -10, 0, 10, 20].map(x => `<path d="M${x} -14 v18" stroke="#d9822a" stroke-width="1.6"/>`).join('')}<g filter="url(#fuzz)"><circle cx="0" cy="-22" r="8" fill="#fff4e0"/></g></g>`,
  snowball: p => `<g transform="translate(100 86) scale(1.35)"><g filter="url(#fuzz)"><circle r="11" fill="#fff"/></g><circle cx="-3" cy="-3" r="4" fill="#fff" opacity=".9"/><path d="M-6 4 q5 4 11 0" stroke="#d6e3f0" stroke-width="2" fill="none"/></g>${PAW(90, 102, p.edge)}`,
  medal: p => `<path d="M44 86 L56 104 M76 86 L64 104" stroke="#3f7fc4" stroke-width="5" stroke-linecap="round"/><g transform="translate(60 108)"><circle r="9" fill="#f2c14e" stroke="#c99a2a" stroke-width="1.4"/><path d="M-6 3 L-2 -4 L1 0 L3 -3 L7 3Z" fill="#fff"/><path d="M-2 -4 l1.4 2 M3 -3 l1 1.6" stroke="#e7eef7" stroke-width="1"/></g>`,
  sled: p => `<g transform="translate(96 102) rotate(-8) scale(1.45)"><rect x="-16" y="-8" width="32" height="8" rx="3" fill="#c9483a"/><path d="M-18 4 h30 q8 0 8 -8" stroke="#6b4a2a" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-10 0 v4 M8 0 v4" stroke="#6b4a2a" stroke-width="2"/><path d="M-12 -8 q-4 -10 6 -14" stroke="#e9c46a" stroke-width="1.6" fill="none"/></g>${PAW(84, 100, p.edge)}`,
});
})();
Object.assign(SLOT,{muffs:'Head',cocoa:'Hold',cowl:'Neck',tiara:'Head',snowman:'Hold',goggles:'Face',beanie:'Head',snowball:'Hold',medal:'Neck',sled:'Hold'});
Object.assign(NAMES,{muffs:'Earmuffs',cocoa:'Hot cocoa',cowl:'Knit cowl',tiara:'Snowflake tiara',snowman:'Snowman buddy',goggles:'Ski goggles',beanie:'Pompom beanie',snowball:'Snowball',medal:'Mountain medal',sled:'Little sled'});
// ---------- packs 4 + 5 art (2026-12-22) ----------
// packs 4 + 5 (2026-12-22): Mei, Axel, Lily; look A is the base, B and C are shop skins
(() => {
const BEL = 'M22 126 Q20 90 60 88 Q100 90 98 126Z';
const furP = (c, shade) => `<g filter="url(#fuzz)"><path d="${BEL}" fill="${c}"/></g><g opacity=".45" stroke="${shade}" stroke-width=".9" stroke-linecap="round">${Array.from({ length: 26 }, (_, i) => { const x = 32 + (i * 7.3) % 56, y = 96 + (i * 11.7) % 22; return `<path d="M${x} ${y} l${(i % 3) - 1} 3.5"/>`; }).join('')}</g>`;
const smile = (ex, y, c = '#1d1410', w = 5) => ({ happy: `<path d="M${60 - w} ${y} Q60 ${y + w} ${60 + w} ${y}" stroke="${c}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`, sleepy: `<path d="M57 ${y + 1} L63 ${y + 1}" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`, wow: `<ellipse cx="60" cy="${y + 2}" rx="2.6" ry="3.2" fill="${c}"/>` }[ex]);
const catMouth = (ex, y) => ex === 'happy' ? `<path d="M55 ${y} Q57.5 ${y + 4} 60 ${y} Q62.5 ${y + 4} 65 ${y}" stroke="#1d1410" stroke-width="1.8" fill="none" stroke-linecap="round"/>` : smile(ex, y);
const both = s => s + `<g transform="translate(120 0) scale(-1 1)">${s}</g>`;

// ---- red panda: ringed tail, white-rimmed ears, white brows + cheeks, "tear" stripes
const panda = (n, c) => ({ n: 'Mei', w: 'bler', m: 'tree', look: n, body: c.body, light: c.light, edge: c.edge, ey: 61, ex: 38,
  back: `<path d="M86 114 C112 126 138 114 138 88 C138 66 126 50 113 52 C103 54 104 64 110 70 C117 78 118 92 108 98 C102 102 94 100 88 98Z" fill="${c.body}"/>
    <g stroke="${c.ring}" stroke-width="7" fill="none"><path d="M112 118 Q110 108 107 100"/><path d="M134 101 Q124 98 115 91"/><path d="M137 79 Q126 80 115 77"/></g><path d="M127 58 C122 52 117 51 113 52 C103 54 104 64 110 70 Q120 68 127 58Z" fill="${c.dark}"/>`
    + both(`<path d="M12 34 Q8 6 20 4 Q36 6 44 20 Q30 24 20 42Z" fill="${c.white}" stroke="${c.rim}" stroke-width="1.3"/><path d="M18 32 Q15 13 22 11 Q32 13 38 21 Q28 25 22 36Z" fill="${c.dark}"/>`),
  print: `<path d="M46 8 Q60 26 74 8Z" fill="${c.light}" opacity=".55"/>`,
  belly: furP(c.belly, c.bshade),
  front: both(`<g filter="url(#fuzz)"><path d="M29 49 Q36 41 45 47 Q42 53 36 52 Q32 52 29 49Z" fill="${c.white}"/><path d="M11 62 Q18 66 27 68 Q31 78 38 86 Q22 90 12 80 Q9 70 11 62Z" fill="${c.white}"/></g><path d="M31 67 Q33 79 41 88 Q47 86 47 82 Q41 76 40 67Z" fill="${c.stripe}"/>`),
  cheeks: 0,
  face: ex => `<path d="M43 76 Q44 65 60 64 Q76 65 77 76 Q74 87 60 87 Q46 87 43 76Z" fill="${c.white}"/><path d="M54 68 Q60 65 66 68 Q64 74 60 74 Q56 74 54 68Z" fill="#3a2016"/><ellipse cx="58" cy="69" rx="1.6" ry=".8" fill="#fff" opacity=".5"/>` + catMouth(ex, 77) });

// ---- axolotl: three feathery gills a side, wide smile, freckles, back fin
const gill = (x, y, r, len, c, tip) => `<g transform="translate(${x} ${y}) rotate(${r})">${[...Array(6).keys()].map(i => { const t = -6 - i * (len - 8) / 5.4, w = 7.5 - i * .75; return `<path d="M0 ${t} Q${-w} ${t + 1} ${-w - 1} ${t - 5} M0 ${t} Q${w} ${t + 1} ${w + 1} ${t - 5}" stroke="${tip}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`; }).join('')}<path d="M-4 4 Q-3.4 ${-len * .6} 0 ${-len} Q3.4 ${-len * .6} 4 4Z" fill="${c}"/></g>`;
const axo = (n, c) => ({ n: 'Axel', w: 'wadzu', m: 'sea', look: n, body: c.body, light: c.light, edge: c.edge, ey: 62, ex: 32,
  back: `<path d="M88 100 C108 104 118 96 122 80 Q124 70 132 68 Q144 88 134 108 Q122 126 88 121Z" fill="${c.fin}"/><path d="M88 106 C112 110 124 100 130 78 Q136 96 126 108 Q114 121 88 119Z" fill="${c.body}"/><path d="M128 84 l5 -4 M130 92 l6 -2 M128 101 l6 2" stroke="${c.edge}" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>`
    + both(gill(23, 34, -34, 27, c.gill, c.tip) + gill(14, 50, -66, 26, c.gill, c.tip) + gill(11, 66, -98, 22, c.gill, c.tip)),
  print: c.print || '',
  belly: c.bellyArt || furP(c.belly, c.bshade),
  front: `<path d="M50 13 Q55 1 61 3 Q69 5 71 13 Q60 9 50 13Z" fill="${c.fin}"/>` + both([[24, 46], [30, 41], [21, 53]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${[1.7, 1.3, 1.2][i]}" fill="${c.freck}"/>`).join('')),
  face: ex => ex === 'happy' ? `<path d="M46 70 Q60 81 74 70" stroke="#1d1410" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M44.5 69 q1 -1.6 2.6 -.8 M75.5 69 q-1 -1.6 -2.6 -.8" stroke="#1d1410" stroke-width="1.6" fill="none" stroke-linecap="round"/>` : ex === 'sleepy' ? `<path d="M52 73 Q60 77 68 73" stroke="#1d1410" stroke-width="1.8" fill="none" stroke-linecap="round"/>` : `<ellipse cx="60" cy="75" rx="4.6" ry="4.2" fill="#1d1410"/><ellipse cx="60" cy="77" rx="2.6" ry="1.6" fill="#f08a9a"/>` });

// ---- koala: big round fluffy ears, tall soft nose
const koala = (n, c) => ({ n: 'Lily', w: 'šëmmi', m: 'flower', look: n, body: c.body, light: c.light, edge: c.edge, ey: 62, ex: 36,
  back: both(`<g filter="url(#fuzz)"><circle cx="14" cy="28" r="20" fill="${c.ear}"/><circle cx="14" cy="30" r="12.5" fill="${c.inner}"/></g><g stroke="${c.tuft}" stroke-width="2.6" stroke-linecap="round"><path d="M22 40 L8 37 M21 35 L7 30 M23 30 L12 22"/></g>`),
  print: c.print || '',
  belly: furP(c.belly, c.bshade),
  front: '',
  face: ex => `<ellipse cx="60" cy="83" rx="13" ry="7" fill="${c.belly}" opacity=".9"/><path d="M52 62 Q52 52 60 52 Q68 52 68 62 L68.5 70 Q68 78 60 78 Q52 78 51.5 70Z" fill="${c.nose}"/><ellipse cx="57" cy="58" rx="2.6" ry="3.8" fill="#fff" opacity=".28"/><path d="M52 62 Q52 52 60 52 Q68 52 68 62 L68.5 70 Q68 78 60 78 Q52 78 51.5 70Z" fill="none" stroke="#0005" stroke-width=".9" stroke-dasharray="1.6 1.4"/>` + smile(ex, 81.5, '#1d1410', 4) });

const hearts = c => [[24, 36], [96, 36], [16, 88], [104, 88], [44, 22], [76, 22]].map(([x, y], i) => `<path transform="translate(${x} ${y}) rotate(${[-15, 15, 10, -10, -8, 8][i]}) scale(.62)" d="M0 6 C-10 -1 -7 -9 0 -4 C7 -9 10 -1 0 6Z" fill="${c}"/>`).join('');
Object.assign(P, {
  meiA: panda('Classic', { body: '#c65a2e', light: '#de7c4a', edge: '#9d4220', white: '#fff6ea', dark: '#4a271b', rim: '#dcc3a4', ring: '#8a3a1e', stripe: '#a8481f', belly: '#4a2b22', bshade: '#7a5040' }),
  meiB: panda('Honey', { body: '#e2a05a', light: '#f0ba7c', edge: '#c07f3c', white: '#fffaf0', dark: '#8a5630', rim: '#e6cfa6', ring: '#b87436', stripe: '#c98544', belly: '#fff0d8', bshade: '#dcb27e' }),
  meiC: panda('Cherry blossom', { body: '#e58e9e', light: '#f4b0bb', edge: '#c66e80', white: '#fff8f6', dark: '#8a4458', rim: '#eec3cb', ring: '#c4637a', stripe: '#d27488', belly: '#fff0f0', bshade: '#e2aab2' }),
  axelA: axo('Classic pink', { body: '#f7b9c4', light: '#fdd5dc', edge: '#e0909f', fin: '#fad0d8', gill: '#e8788c', tip: '#d9536e', freck: '#dd7f92', belly: '#fff1f0', bshade: '#eab4bb' }),
  axelB: axo('Lagoon', { body: '#7cc7cf', light: '#a3dde2', edge: '#549fab', fin: '#a9e2e4', gill: '#f59a7c', tip: '#ee7858', freck: '#3f8996', belly: '#eefaf6', bshade: '#a5d3d2' }),
  axelC: axo('Midnight', { body: '#5a6196', light: '#7a82b8', edge: '#3f4572', fin: '#8b93cc', gill: '#b48be0', tip: '#d3b2f4', freck: '#c9cff5', belly: '#d9dcf6', bshade: '#a2a8d6' }),
  lilyA: koala('Classic gray', { body: '#a9adb8', light: '#c5c8d1', edge: '#858a98', ear: '#a9adb8', inner: '#f3dfe1', tuft: '#ffffff', belly: '#fafafa', bshade: '#c3c6ce', nose: '#35323b' }),
  lilyB: koala('Lilac', { body: '#c3b1e2', light: '#d9ccf0', edge: '#9f8ac6', ear: '#c3b1e2', inner: '#fbdde8', tuft: '#fffaff', belly: '#fbf6ff', bshade: '#cdbbe6', nose: '#5a4778' }),
  lilyC: koala('Rosy hearts', { body: '#e9c3c0', light: '#f6dcd8', edge: '#cf9b98', ear: '#e9c3c0', inner: '#fff2ee', tuft: '#ffffff', belly: '#fff8f4', bshade: '#e3bdb7', nose: '#7a4650', print: hearts('#dc8791') }),
});
})();
// pack 5: Shadow, our own smoke dragon (black + dark gray blend, no horns)
(() => {
const BEL = 'M22 126 Q20 90 60 88 Q100 90 98 126Z';
const both = s => s + `<g transform="translate(120 0) scale(-1 1)">${s}</g>`;
const swirl = (x, y, s, r, c, w = 3) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M-14 6 C-10 -8 6 -10 8 0 C9 7 -1 8 -1 2 C-1 -1 3 -1 3 1" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
const mouth = (ex, y, c) => ({ happy: `<path d="M53.5 ${y} Q56.8 ${y + 4.5} 60 ${y} Q63.2 ${y + 4.5} 66.5 ${y}" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round"/>`, sleepy: `<path d="M57 ${y + 1} L63 ${y + 1}" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`, wow: `<ellipse cx="60" cy="${y + 2}" rx="2.6" ry="3" fill="${c}"/>` }[ex]);
const eye = (c, d) => (x, y, ex) => ex === 'sleepy' ? `<path d="M${x - 6} ${y} Q${x} ${y + 5} ${x + 6} ${y}" stroke="${c}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` : `<circle cx="${x}" cy="${y}" r="${ex === 'wow' ? 9.4 : 8.6}" fill="${c}"/><circle cx="${x}" cy="${y - .9}" r="${ex === 'wow' ? 7.6 : 7}" fill="${d}"/><circle cx="${x}" cy="${y - 1.5}" r="${ex === 'wow' ? 6 : 5.6}" fill="#121116"/><circle cx="${x + 2.3}" cy="${y - 4}" r="2.3" fill="#fff"/><circle cx="${x - 2.2}" cy="${y + 1.5}" r="1.1" fill="#fff" opacity=".85"/>`;
const smoke = (n, c) => ({ n: 'Shadow', w: 'dzin', m: 'fire', look: n, body: c.b?.[0] || '#302f36', light: c.b?.[1] || '#66646f', edge: c.b?.[2] || '#121115', ey: 62, ex: 36, paw: c.paw || '#55535e',
  back: `<path d="M86 112 C108 121 123 112 121 98" stroke="${c.limb || '#1d1c21'}" stroke-width="12" fill="none" stroke-linecap="round"/>
    <g fill="${c.puff}"><circle cx="117" cy="92" r="8"/><circle cx="128" cy="90" r="7.5"/><circle cx="121" cy="82" r="8.5"/><circle cx="129" cy="80" r="5"/></g>${swirl(122, 87, .62, 0, c.puffd, 3.2)}`
    + both(`<path d="M20 78 Q12 70 5 75 Q3 66 -6 67 Q-6 57 -16 54 Q-15 36 -9 26 Q8 36 20 58Z" fill="${c.wing}" stroke="${c.wing}" stroke-width="2" stroke-linejoin="round"/><path d="M16 66 Q6 60 -5 66 M17 62 Q4 49 -15 54" stroke="${c.wingd}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M20 62 Q10 38 -9 26" stroke="${c.limb || '#1d1c21'}" stroke-width="5.5" fill="none" stroke-linecap="round"/>`),
  print: `<g filter="url(#soft)"><path d="M0 44 C22 34 30 52 14 66 C4 76 16 88 30 84 L20 130 L0 130Z" fill="${c.deep || '#17161a'}" opacity=".75"/><path d="M120 34 C98 34 90 50 104 62 C116 74 102 90 90 86 L98 130 L122 130Z" fill="${c.deep || '#17161a'}" opacity=".75"/><path d="M34 22 C48 34 72 12 88 26 C76 8 46 4 34 22Z" fill="${c.top || '#7b7985'}" opacity=".6"/></g>` + swirl(23, 90, .8, -8, c.sw || '#6c6a76', 3) + swirl(98, 88, .8, 168, c.sw || '#6c6a76', 3) + swirl(26, 46, .62, 20, c.sw || '#55535d', 3) + swirl(93, 42, .68, 200, c.sw || '#55535d', 3),
  belly: `<g filter="url(#fuzz)"><path d="${BEL}" fill="${c.belly}"/></g><g stroke="${c.bellyd}" stroke-width="1.300" stroke-dasharray="2.600 2" fill="none" opacity=".9"><path d="M30 126 L66 88 M48 126 L82 92 M66 126 L94 102 M90 126 L54 88 M72 126 L38 92 M54 126 L26 102"/></g>`,
  front: `<g fill="${c.tuft}" stroke="${c.hornd}" stroke-width=".9"><path d="M53 13 Q52 5 60 -4 Q68 5 67 13 Q60 18 53 13Z"/><path d="M54.5 26 Q54 20 60 14 Q66 20 65.5 26 Q60 30 54.5 26Z"/><path d="M56 37 Q56 32 60 27.500 Q64 32 64 37 Q60 40 56 37Z"/></g><ellipse cx="60" cy="75" rx="18" ry="10.500" fill="${c.sn || '#5b5964'}"/><ellipse cx="60" cy="72" rx="14" ry="5.500" fill="${c.sn2 || '#74727e'}" opacity=".65"/>`,
  eyeArt: eye(c.eye, c.eyed),
  face: ex => `<ellipse cx="55.500" cy="70" rx="1.800" ry="1.300" fill="#17161a"/><ellipse cx="64.500" cy="70" rx="1.800" ry="1.300" fill="#17161a"/>` + mouth(ex, 75.500, c.mo || '#f0eef4') });
Object.assign(P, {
  shadowA: smoke('Moonlit', { puff: '#b9b7c2', puffd: '#83818d', wing: '#777581', wingd: '#4d4b55', horn: '#a4a2ad', hornd: '#66646f', tuft: '#8b8995', belly: '#a9a7b2', bellyd: '#74727e', eye: '#c9e2f2', eyed: '#6d94b4' }),
  shadowB: smoke('Violet dusk', { puff: '#b7aed0', puffd: '#8073a6', wing: '#6e6296', wingd: '#4a4069', horn: '#a4a2ad', hornd: '#66646f', tuft: '#8b8995', belly: '#a9a7b2', bellyd: '#74727e', eye: '#cdbbf6', eyed: '#7a62b8' }),
  shadowGold: smoke('Gold', { b: ['#eeb93f', '#ffe08a', '#c48a1e'], limb: '#cf9626', deep: '#cf9626', top: '#fff0b8', sw: '#fbe3a0', sn: '#f8d36f', sn2: '#fde7a6', mo: '#7a4d10', puff: '#fff0bd', puffd: '#dcaa3a', wing: '#ffd564', wingd: '#cf9626', horn: '#fff', hornd: '#cf9626', tuft: '#ffe08a', belly: '#fff0c4', bellyd: '#dcaa3a', eye: '#fff4cf', eyed: '#b9771a' }),
});
})();
// packs 4 + 5 accessories (2026-12-22)
(() => {
const PW = (x, y, c) => `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="5.5" fill="${c}"/><path d="M${x - 3} ${y - 1} v3 M${x} ${y - 1.5} v3.4 M${x + 3} ${y - 1} v3" stroke="#0003" stroke-width="1" stroke-linecap="round"/>`;
const eyes = p => [p.ex || 36, 120 - (p.ex || 36)], EY = p => p.ey || 64;
const petal = (x, y, r, c, m) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="${-r * .62}" rx="${r * .48}" ry="${r * .62}" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="${r * .36}" fill="${m}"/></g>`;
const maple = (x, y, s, r, c, d) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 9 L-1.500 4 L-7 5.500 L-5.500 2 L-10 -2 L-6 -3 L-6.500 -7 L-2.500 -5 L0 -11 L2.500 -5 L6.500 -7 L6 -3 L10 -2 L5.500 2 L7 5.500 L1.500 4Z" fill="${c}" stroke="${c}" stroke-width="1.600" stroke-linejoin="round"/><path d="M0 8 V-6 M0 1 L-6 -2 M0 1 L6 -2" stroke="${d}" stroke-width=".9" fill="none" stroke-linecap="round"/></g>`;
const rose = (x, y, r, c, d) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r * .55} ${y} a${r * .55} ${r * .55} 0 1 1 ${r * .8} ${r * .45} a${r * .35} ${r * .35} 0 1 1 ${-r * .3} ${-r * .55}" stroke="${d}" stroke-width="1.200" fill="none" stroke-linecap="round"/>`;
const heart = 'M0 9 C-14 0 -10 -11 0 -5 C10 -11 14 0 0 9Z';
Object.assign(ACC, {
  // Mei: shop round glasses / bubble tea / backpack · specials leaf crown (first3), baby bird (lesson)
  rglasses: p => `<path d="M${eyes(p)[0] + 11} ${EY(p) - 1} Q60 ${EY(p) - 6} ${eyes(p)[1] - 11} ${EY(p) - 1} M${eyes(p)[0] - 11} ${EY(p) - 2} L11 ${EY(p) - 6} M${eyes(p)[1] + 11} ${EY(p) - 2} L109 ${EY(p) - 6}" stroke="#3a5a6b" stroke-width="2.400" fill="none" stroke-linecap="round"/>${eyes(p).map(x => `<circle cx="${x}" cy="${EY(p)}" r="11.500" fill="#d8f0fa" opacity=".28"/><circle cx="${x}" cy="${EY(p)}" r="11.500" fill="none" stroke="#3a5a6b" stroke-width="2.600"/><path d="M${x - 7} ${EY(p) - 4} q2 -4 6 -4.500" stroke="#fff" stroke-width="1.800" fill="none" stroke-linecap="round" opacity=".85"/>`).join('')}`,
  boba: p => `<g transform="translate(94 90) rotate(6)"><path d="M3 -14 L7 -31" stroke="#ef6f8e" stroke-width="3.600" stroke-linecap="round"/><path d="M-11 -13 L11 -13 L8.500 13 Q8 16 5 16 L-5 16 Q-8 16 -8.500 13Z" fill="#fff" opacity=".92"/><path d="M-10.300 -7 L10.300 -7 L8.500 13 Q8 16 5 16 L-5 16 Q-8 16 -8.500 13Z" fill="#d9a877"/><path d="M-10.300 -7 Q-3 -3 1 -7 T10.300 -7 L10 -3 Q2 1 -10 -3Z" fill="#f2d9ba"/>${[[-5, 12], [0, 13], [5, 12], [-3, 8], [3, 8], [6, 7], [-6, 7]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.100" fill="#4a2a1c"/>`).join('')}<path d="M-13 -13 Q0 -22 13 -13Z" fill="#f7b7c6"/><rect x="-13" y="-14.500" width="26" height="3.400" rx="1.700" fill="#ef8ea6"/><path d="M-7 -3 L-6 9" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".6"/></g>${PW(85, 102, p.paw || p.edge)}`,
  backpack: p => `<g clip-path="url(#BODYCLIP)"><path d="M12 66 Q30 80 27 126 M108 66 Q90 80 93 126" stroke="#3f8f86" stroke-width="10" fill="none"/><path d="M12 66 Q30 80 27 126 M108 66 Q90 80 93 126" stroke="#8fd0c5" stroke-width="1.400" stroke-dasharray="3 2.400" fill="none"/></g><path d="M29 98 H91" stroke="#2f746c" stroke-width="5" stroke-linecap="round"/><rect x="53" y="93" width="14" height="10" rx="3" fill="#f2c14e" stroke="#c99a2a" stroke-width="1"/><path d="M60 95.500 v5" stroke="#c99a2a" stroke-width="1.600"/><rect x="22" y="80" width="12" height="7" rx="2" fill="#f2c14e"/><rect x="86" y="80" width="12" height="7" rx="2" fill="#f2c14e"/><path transform="translate(92 110) scale(.62)" d="${heart}" fill="#ef6f8e"/>`,
  leafcrown: p => `<path d="M27 23 Q60 -4 93 23" stroke="#7a5a34" stroke-width="3" fill="none" stroke-linecap="round"/>${[[28, 20, .8, -52, '#d9842b', '#9c5716'], [38, 11, .9, -34, '#c9432f', '#8a2a1c'], [49, 4.500, .95, -14, '#efb23c', '#b27a1a'], [71, 4.500, .95, 14, '#d9842b', '#9c5716'], [82, 11, .9, 34, '#efb23c', '#b27a1a'], [92, 20, .8, 52, '#c9432f', '#8a2a1c'], [60, 1, 1.200, 0, '#c9432f', '#8a2a1c']].map(a => maple(...a)).join('')}${[[43, 9], [77, 9], [54, 8], [66, 8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.200" fill="#b3263a"/>`).join('')}`,
  birdie: p => `<g transform="translate(66 2)"><path d="M-19 9 Q0 3 19 9 Q15 19 0 19 Q-15 19 -19 9Z" fill="#9a6a3a"/><path d="M-17 11 L-4 17 M-8 8 L8 17 M4 8 L15 14 M16 9 L2 18 M-2 8 L-13 15" stroke="#6f4722" stroke-width="1.400" stroke-linecap="round"/><ellipse cx="0" cy="1" rx="11.500" ry="10.500" fill="#7fc4e8"/><ellipse cx="0" cy="5" rx="7" ry="6" fill="#fff3dc"/><path d="M-2 -9 q-1 -6 3 -7 q-1 4 2 6" fill="#5aa7d2"/><circle cx="-4.500" cy="-1" r="1.700" fill="#1d1410"/><circle cx="4.500" cy="-1" r="1.700" fill="#1d1410"/><path d="M-2.400 1.500 L2.400 1.500 L0 5Z" fill="#f0a13a"/><path d="M-11 2 q-5 3 -3 8 q5 -1 6 -5 M11 2 q5 3 3 8 q-5 -1 -6 -5" fill="#5aa7d2"/></g>`,
  // Axel: shop snorkel mask / swim ring / ice pop · specials pearl necklace (first3), crab buddy (lesson)
  snorkel: p => `<path d="M8 ${EY(p) - 5} L18 ${EY(p) - 4} M112 ${EY(p) - 5} L102 ${EY(p) - 4}" stroke="#2b4f8f" stroke-width="5.500" fill="none"/><path d="M102 ${EY(p) + 14} Q110 ${EY(p) + 8} 109 ${EY(p) - 14} L109 2" stroke="#f2a93b" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M109 14 V2" stroke="#e85d4a" stroke-width="6.400" stroke-linecap="round"/><path d="M31 ${EY(p) - 14} H89 Q104 ${EY(p) - 14} 103 ${EY(p) - 1} Q102 ${EY(p) + 12} 87 ${EY(p) + 11} Q72 ${EY(p) + 10} 68 ${EY(p) + 4} Q60 ${EY(p) - 3} 52 ${EY(p) + 4} Q48 ${EY(p) + 10} 33 ${EY(p) + 11} Q18 ${EY(p) + 12} 17 ${EY(p) - 1} Q16 ${EY(p) - 14} 31 ${EY(p) - 14}Z" fill="#bfeaf7" fill-opacity=".38" stroke="#2f6fc4" stroke-width="4.200" stroke-linejoin="round"/><path d="M25 ${EY(p) - 7} q6 -3.500 13 -3" stroke="#fff" stroke-width="2.200" fill="none" stroke-linecap="round" opacity=".9"/><path d="M84 ${EY(p) - 9.500} q5 .500 8 3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>`,
  swimring: p => { const D = 'M3 86 Q60 108 117 86 Q129 91 125 101 Q118 112 98 118 Q60 128 22 118 Q2 112 -5 101 Q-9 91 3 86Z'; return `<clipPath id="swimc"><path d="${D}"/></clipPath><path d="${D}" fill="#fffaf0"/><g clip-path="url(#swimc)" fill="#ef6a5a"><path d="M-12 80 L10 84 L4 116 L-12 112Z"/><path d="M26 88 L43 92 L38 128 L16 122Z"/><path d="M77 92 L94 88 L104 122 L82 128Z"/><path d="M110 84 L132 80 L132 112 L116 116Z"/><path d="M-6 100 Q10 117 60 119 Q110 117 126 100 L126 130 L-6 130Z" fill="#7a2a20" opacity=".16"/></g><path d="${D}" fill="none" stroke="#c94438" stroke-width="1.500"/><path d="M6 92 Q60 113 114 92" stroke="#fff" stroke-width="2.600" fill="none" stroke-linecap="round" opacity=".8"/>`; },
  icepop: p => `<g transform="translate(103 87) rotate(16) scale(.86)"><rect x="-2.300" y="12" width="4.600" height="16" rx="2.200" fill="#e3bf8a"/><path d="M-10 13 V-8 Q-10 -19 0 -19 Q10 -19 10 -8 V13 Q10 16 7 16 H-7 Q-10 16 -10 13Z" fill="#ff8fa8"/><path d="M-10 -5 V-8 Q-10 -19 0 -19 Q10 -19 10 -8 V-5 Q5 -1 0 -5 Q-5 -9 -10 -5Z" fill="#ffd75e"/><path d="M-10 6 Q-5 2 0 6 Q5 10 10 6 V13 Q10 16 7 16 H-7 Q-10 16 -10 13Z" fill="#7fd0e8"/><path d="M-5 -11 V9" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".55"/></g>${PW(96, 107, p.paw || p.edge)}`,
  pearls: p => `${Array.from({ length: 13 }, (_, i) => { const t = i / 12, x = 24 + t * 72, y = 88 + Math.sin(t * Math.PI) * 13; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.900" fill="#f7f1ec" stroke="#d3c4c6" stroke-width=".8"/><circle cx="${(x - 1.200).toFixed(1)}" cy="${(y - 1.300).toFixed(1)}" r="1.200" fill="#fff"/>`; }).join('')}<g transform="translate(60 109)"><path d="M0 7 Q-11 5 -11 -3 Q-9 -8 -5.500 -6 Q-3 -10 0 -7.500 Q3 -10 5.500 -6 Q9 -8 11 -3 Q11 5 0 7Z" fill="#f59a86" stroke="#d6705c" stroke-width="1"/><path d="M0 6 V-6 M0 6 L-5.500 -5 M0 6 L5.500 -5 M0 6 L-9.500 -2 M0 6 L9.500 -2" stroke="#d6705c" stroke-width=".9"/></g>`,
  crab: p => `<g transform="translate(76 5)"><path d="M-10 5 l-6 5 M-8 8 l-4 5 M10 5 l6 5 M8 8 l4 5" stroke="#c9432f" stroke-width="2.200" stroke-linecap="round"/><path d="M-11 0 q-7 -2 -6 -9 M11 0 q7 -2 6 -9" stroke="#e2593f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-17 -7 q-7 -4 -3 -11 q1 4 4 4 q0 -4 4 -4 q3 7 -5 11Z M17 -7 q7 -4 3 -11 q-1 4 -4 4 q0 -4 -4 -4 q-3 7 5 11Z" fill="#ef6a4c"/><ellipse cx="0" cy="3" rx="13" ry="9.500" fill="#ef6a4c"/><path d="M-4 -5 V-10 M4 -5 V-10" stroke="#e2593f" stroke-width="2"/><circle cx="-4" cy="-11" r="3.200" fill="#fff"/><circle cx="4" cy="-11" r="3.200" fill="#fff"/><circle cx="-3.700" cy="-10.700" r="1.600" fill="#1d1410"/><circle cx="4.300" cy="-10.700" r="1.600" fill="#1d1410"/><path d="M-4 4 Q0 8 4 4" stroke="#7a2417" stroke-width="1.500" fill="none" stroke-linecap="round"/><circle cx="-8" cy="4" r="1.800" fill="#ffb3a0"/><circle cx="8" cy="4" r="1.800" fill="#ffb3a0"/></g>`,
  // Shadow: shop knight helmet / marshmallow stick / bandana · specials gold medallion (first3), tiny golden dragon (lesson)
  helmet: p => `<path d="M58 -8 C52 -24 66 -36 80 -30 C96 -27 106 -14 103 4 C98 -2 95 -3 92 1 C89 -6 85 -7 81 -3 C76 -11 68 -12 62 -7Z" fill="#d8485f"/><path d="M64 -13 C68 -24 80 -26 90 -18 M66 -11 C74 -18 88 -14 97 -4" stroke="#a82f45" stroke-width="1.600" fill="none" stroke-linecap="round"/><path d="M15 49 C14 12 34 -10 60 -10 C86 -10 106 12 105 49 Q98 53 93 48 C88 38 76 42 60 42 C44 42 32 38 27 48 Q22 53 15 49Z" fill="#b9c2d0"/><path d="M30 14 C38 0 48 -5 58 -6" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".65"/><path d="M15 49 C15 44 15 40 16 36 C30 27 90 27 104 36 C105 40 105 44 105 49 Q98 53 93 48 C88 38 76 42 60 42 C44 42 32 38 27 48 Q22 53 15 49Z" fill="#8b95a8"/><path d="M56.500 -10 H63.500 V42 H56.500Z" fill="#e6b94a"/>${[24, 36, 48, 72, 84, 96].map((x, i) => `<circle cx="${x}" cy="${[40, 35.500, 34.500, 34.500, 35.500, 40][i]}" r="1.700" fill="#eef2f7"/>`).join('')}`,
  smores: p => `<path d="M88 108 L112 48" stroke="#7a5230" stroke-width="3.400" stroke-linecap="round"/><g transform="translate(108 58) rotate(22)"><rect x="-8" y="-4" width="16" height="13" rx="4.500" fill="#fff8ee" stroke="#e3cfae" stroke-width="1"/><path d="M-8 5 Q-4 2 0 5 T8 5 V5 Q8 9 3.500 9 H-3.500 Q-8 9 -8 5Z" fill="#d9a05c"/><rect x="-8" y="-20" width="16" height="13" rx="4.500" fill="#fff8ee" stroke="#e3cfae" stroke-width="1"/><path d="M-8 -16 Q-8 -20 -3.500 -20 H3.500 Q8 -20 8 -16 Q4 -13 0 -16 T-8 -16Z" fill="#c98a45"/><path d="M-4.500 -14 v3 M-4.500 0 v3" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g><path d="M108 28 q-4 -5 0 -9 M116 30 q-4 -5 0 -9" stroke="#b9b3a8" stroke-width="1.800" fill="none" stroke-linecap="round" opacity=".7"/>${PW(91, 102, p.paw || p.edge)}`,
  bandana: p => `<g clip-path="url(#BODYCLIP)"><path d="M0 82 Q60 98 120 82 L120 92 Q96 98 84 99 L62 121 Q60 123 58 121 L36 99 Q24 98 0 92Z" fill="#c93d4b"/><path d="M0 90 Q60 106 120 90" stroke="#8f2431" stroke-width="1.400" fill="none"/>${[[42, 98], [60, 102], [78, 98], [51, 106], [69, 106], [60, 113], [22, 91], [98, 91]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#fff4e4"/>`).join('')}</g>`,
  medallion: p => `<path d="M26 87 Q42 104 60 106 Q78 104 94 87" stroke="#b98a24" stroke-width="3.600" fill="none"/><path d="M26 87 Q42 104 60 106 Q78 104 94 87" stroke="#f7dc86" stroke-width="1.800" stroke-dasharray="3 2" fill="none"/><g transform="translate(60 109)"><circle r="11.500" fill="#e6b03a" stroke="#b98a24" stroke-width="1.400"/><circle r="8.600" fill="#f7d36e"/><path d="M0 7 C-6 6 -6.500 0 -2.500 -3 C-2.500 0 -.500 0 -.500 -2 C-.500 -4 -1.500 -5.500 .500 -8 C1.500 -4 6 -2 5.500 2.500 C5 6 2.500 7 0 7Z" fill="#d9702c"/><path d="M0 6 C-2.500 5 -2 2.500 0 1 C2 2.500 2.500 5 0 6Z" fill="#ffe9a8"/><path d="M-7.500 -4.500 A8.600 8.600 0 0 1 -2 -8" stroke="#fff" stroke-width="1.800" fill="none" stroke-linecap="round" opacity=".8"/></g>`,
  goldie: p => plush(P.shadowGold, 'happy', 70).replace('<svg ', '<svg x="70" y="58" ') + PW(77, 106, p.paw || p.edge),
  // Lily: shop big bow headband / love letter / heart glasses · specials rose bouquet (first3), ladybug (lesson)
  bowband: p => `<path d="M14 42 Q24 9 60 8 Q96 9 106 42" stroke="#d94f78" stroke-width="5" fill="none" stroke-linecap="round"/><g transform="translate(60 3)"><path d="M0 0 C-10 -17 -31 -17 -30 -1 C-31 15 -10 14 0 0Z M0 0 C10 -17 31 -17 30 -1 C31 15 10 14 0 0Z" fill="#f27a9d"/><path d="M-5 -1 Q-15 -8 -24 -6 M-5 2 Q-14 5 -22 6 M5 -1 Q15 -8 24 -6 M5 2 Q14 5 22 6" stroke="#cf4f77" stroke-width="1.600" fill="none" stroke-linecap="round"/>${[[-22, 0], [-14, -5], [-14, 4], [22, 0], [14, -5], [14, 4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.700" fill="#fff" opacity=".85"/>`).join('')}<rect x="-6.500" y="-7" width="13" height="14" rx="5.500" fill="#d94f78"/></g>`,
  letter: p => `<g transform="translate(60 103) rotate(-5)"><rect x="-21" y="-14" width="42" height="28" rx="3.500" fill="#fff6ee" stroke="#e4c8bb" stroke-width="1.200"/><path d="M-20 13 L-4 0 M20 13 L4 0" stroke="#e4c8bb" stroke-width="1.300"/><path d="M-20.500 -12 L0 4 L20.500 -12 Q20 -14 17.500 -14 H-17.500 Q-20 -14 -20.500 -12Z" fill="#fbdcd8" stroke="#e4c8bb" stroke-width="1.200" stroke-linejoin="round"/><path transform="translate(0 2) scale(.72)" d="${heart}" fill="#e04b66"/><path d="M-4 -1 q1 -2 2.500 -1.800" stroke="#fff" stroke-width="1.300" fill="none" stroke-linecap="round"/></g>${PW(38, 107, p.paw || p.edge)}${PW(82, 104, p.paw || p.edge)}`,
  heartglasses: p => `<path d="M${eyes(p)[0] + 10} ${EY(p) - 5} Q60 ${EY(p) - 11} ${eyes(p)[1] - 10} ${EY(p) - 5} M${eyes(p)[0] - 11} ${EY(p) - 5} L11 ${EY(p) - 9} M${eyes(p)[1] + 11} ${EY(p) - 5} L109 ${EY(p) - 9}" stroke="#c92f55" stroke-width="2.600" fill="none" stroke-linecap="round"/>${eyes(p).map(x => `<g transform="translate(${x} ${EY(p) + .500}) scale(1.320)"><path d="${heart}" fill="#ff6f91" stroke="#c92f55" stroke-width="2" stroke-linejoin="round"/><path d="M-5.500 -3 q1 -2.500 3 -2.300" stroke="#fff" stroke-width="1.600" fill="none" stroke-linecap="round" opacity=".9"/></g>`).join('')}`,
  roses: p => `<g transform="translate(94 95) rotate(12) scale(.88)"><path d="M-14 -8 L14 -8 L3 22 H-3Z" fill="#fff1e2" stroke="#e5cdb2" stroke-width="1.200" stroke-linejoin="round"/><path d="M-14 -8 L3 22 M0 -8 L-3 22" stroke="#e5cdb2" stroke-width="1"/><path d="M-15 -9 q-7 -3 -8 -10 q8 0 11 6 M15 -9 q7 -3 8 -10 q-8 0 -11 6" fill="#6d9a4a"/>${rose(-9, -13, 7, '#f27a9d', '#b83d66')}${rose(9, -13, 7, '#f7a8bd', '#c95f80')}${rose(0, -20, 7.500, '#e04b66', '#96243c')}${rose(0, -9, 7, '#e8637f', '#a5304c')}<path d="M-7 9 Q0 13 7 9" stroke="#d94f78" stroke-width="3.400" fill="none" stroke-linecap="round"/></g>${PW(86, 108, p.paw || p.edge)}`,
  ladybug: p => `<g transform="translate(78 5) rotate(12)"><path d="M-10 6 l-4 4 M0 8 v4 M10 6 l4 4" stroke="#2a2228" stroke-width="2" stroke-linecap="round"/><circle cx="-11" cy="-1" r="6.500" fill="#2f262d"/><path d="M-13 -7 q-2 -5 -6 -5 M-9 -7 q1 -5 -2 -7" stroke="#2f262d" stroke-width="1.500" fill="none" stroke-linecap="round"/><path d="M-10 6 Q-10 -12 3 -12 Q16 -12 15 6 Q3 9 -10 6Z" fill="#e2453f"/><path d="M4 -12 Q2 -2 4 7.500" stroke="#2f262d" stroke-width="1.500" fill="none"/>${[[-3, -5, 2.300], [-4, 2, 1.900], [9, -5, 2.300], [10, 2, 1.900]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2f262d"/>`).join('')}<circle cx="-13" cy="-2" r="1.700" fill="#fff"/><circle cx="-13.300" cy="-2" r=".8" fill="#111"/><path d="M-15 1.500 q2 1.600 4 .5" stroke="#fff" stroke-width="1.100" fill="none" stroke-linecap="round"/><path d="M-5 -8.500 q3 -2 5 -2" stroke="#fff" stroke-width="1.700" stroke-linecap="round" fill="none" opacity=".6"/></g>`,
});
Object.assign(SLOT, { rglasses: 'Face', boba: 'Hold', backpack: 'Neck', leafcrown: 'Head', birdie: 'Head', snorkel: 'Face', swimring: 'Neck', icepop: 'Hold', pearls: 'Neck', crab: 'Head', helmet: 'Head', smores: 'Hold', bandana: 'Neck', medallion: 'Neck', goldie: 'Hold', bowband: 'Head', letter: 'Hold', heartglasses: 'Face', roses: 'Hold', ladybug: 'Head' });
Object.assign(NAMES, { rglasses: 'Round glasses', boba: 'Bubble tea', backpack: 'Backpack', leafcrown: 'Leaf crown', birdie: 'Baby bird buddy', snorkel: 'Snorkel mask', swimring: 'Swim ring', icepop: 'Ice pop', pearls: 'Pearl necklace', crab: 'Little crab buddy', helmet: 'Knight helmet', smores: 'Marshmallow stick', bandana: 'Bandana', medallion: 'Gold medallion', goldie: 'Tiny golden dragon', bowband: 'Big bow headband', letter: 'Love letter', heartglasses: 'Heart glasses', roses: 'Rose bouquet', ladybug: 'Ladybug buddy' });
})();
return {plush,P,ACC,SLOT,NAMES};
})();
const PIX=(()=>{
const W=600,H=372;let sd=7;const R=()=>{sd=(sd*9301+49297)%233280;return sd/233280};const pick=a=>a[Math.floor(R()*a.length)];
// ---------- shared detailed pieces ----------
function foliage(cx,cy,rx,ry,greens,n,leafR=5,silver='#c8d4a8'){let s='';for(let i=0;i<n;i++){const a=R()*6.283,r=Math.sqrt(R());const x=cx+Math.cos(a)*rx*r,y=cy+Math.sin(a)*ry*r;const rot=R()*180;s+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${leafR*(0.7+R()*.6)}" ry="${leafR*.42}" fill="${pick(greens)}" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;if(R()<.25)s+=`<ellipse cx="${(x+1).toFixed(1)}" cy="${(y-1).toFixed(1)}" rx="${leafR*.6}" ry="${leafR*.22}" fill="${silver}" opacity=".8" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`}return s}
function oliveTree(x,y,s){const t=`M${x-3*s} ${y} C${x-5*s} ${y-10*s} ${x+4*s} ${y-14*s} ${x-1*s} ${y-22*s} C${x-4*s} ${y-27*s} ${x+3*s} ${y-30*s} ${x+2*s} ${y-34*s} L${x+5*s} ${y-33*s} C${x+6*s} ${y-27*s} ${x+1*s} ${y-25*s} ${x+5*s} ${y-19*s} C${x+9*s} ${y-12*s} ${x+3*s} ${y-6*s} ${x+5*s} ${y}Z`;
 return `<ellipse cx="${x}" cy="${y+1}" rx="${16*s}" ry="${3*s}" fill="#0004"/><path d="${t}" fill="#6a5238"/><path d="M${x+1*s} ${y-4*s} q-2 -8 1 -16" stroke="#8a7050" stroke-width="${1*s}" fill="none"/><path d="M${x} ${y-24*s} q-8 -4 -12 -10 M${x+3*s} ${y-26*s} q8 -4 11 -12" stroke="#6a5238" stroke-width="${2*s}" fill="none" stroke-linecap="round"/>`+foliage(x-6*s,y-40*s,14*s,9*s,['#4f5f28','#5f7030','#6f8038'],Math.round(26*s),4*s)+foliage(x+9*s,y-38*s,12*s,8*s,['#556530','#687a36','#7a8c44'],Math.round(22*s),4*s)+foliage(x+1*s,y-49*s,11*s,7*s,['#617332','#74863e','#8a9a52'],Math.round(18*s),3.6*s)}
function lemonTree(x,y,s){let t=`<ellipse cx="${x}" cy="${y+2}" rx="${30*s}" ry="${5*s}" fill="#0003"/><path d="M${x-4*s} ${y} C${x-6*s} ${y-20*s} ${x+2*s} ${y-30*s} ${x-2*s} ${y-46*s} L${x+4*s} ${y-46*s} C${x+6*s} ${y-30*s} ${x+3*s} ${y-18*s} ${x+5*s} ${y}Z" fill="#6a5238"/>`;
 t+=foliage(x-14*s,y-62*s,24*s,18*s,['#2f5a24','#3d6c2c','#4a7d34'],Math.round(60*s),6*s,'#7aa05a')+foliage(x+16*s,y-56*s,22*s,17*s,['#36622a','#457532','#55883c'],Math.round(55*s),6*s,'#8ab06a')+foliage(x,y-78*s,20*s,14*s,['#4a7d34','#5a8f3e','#6aa048'],Math.round(40*s),5.6*s,'#9cc07a');
 for(let i=0;i<14;i++){const a=R()*6.283,r=Math.sqrt(R());const lx=x+Math.cos(a)*30*s*r,ly=y-64*s+Math.sin(a)*22*s*r;t+=`<g transform="rotate(${(R()*60-30).toFixed(0)} ${lx.toFixed(1)} ${ly.toFixed(1)})"><ellipse cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="${5.4*s}" ry="${4*s}" fill="#f2c430"/><ellipse cx="${(lx+2.6*s).toFixed(1)}" cy="${ly.toFixed(1)}" rx="${1.6*s}" ry="${1.2*s}" fill="#e0ac1c"/><ellipse cx="${(lx-1.6*s).toFixed(1)}" cy="${(ly-1.4*s).toFixed(1)}" rx="${1.8*s}" ry="${1*s}" fill="#fff6b8" opacity=".8"/></g>`}return t}
function house(x,y,w,h,o){const roof=o.roof||'#b5563a',wall=o.wall||'#f4ecdd',shade=o.shade||'#d9ccb4';let s=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${wall}"/><rect x="${x+w*.62}" y="${y}" width="${w*.38}" height="${h}" fill="${shade}"/>`;
 s+=`<path d="M${x-3} ${y+1} L${x+w*.45} ${y-h*.4} L${x+w+3} ${y+1}Z" fill="${roof}"/><path d="M${x+w*.45} ${y-h*.4} L${x+w+3} ${y+1} L${x+w*.45} ${y+1}Z" fill="#0002"/>`;
 for(let k=1;k<4;k++)s+=`<path d="M${x-3+k*w*.11} ${y+1-k*h*.1} L${x+w+3-k*w*.11} ${y+1-k*h*.1}" stroke="#0002" stroke-width=".8"/>`;
 const win=o.lit?'#ffd66b':'#4f6d8f';s+=`<rect x="${x+w*.18}" y="${y+h*.28}" width="${w*.2}" height="${h*.28}" rx="1" fill="${win}"/><rect x="${x+w*.13}" y="${y+h*.28}" width="${w*.05}" height="${h*.28}" fill="${o.shut||'#5c7f6a'}"/><rect x="${x+w*.38}" y="${y+h*.28}" width="${w*.05}" height="${h*.28}" fill="${o.shut||'#5c7f6a'}"/>`;
 if(o.lit)s+=`<rect x="${x+w*.15}" y="${y+h*.22}" width="${w*.28}" height="${h*.4}" fill="#ffcf5a" filter="url(#glow2)" opacity=".7"/>`;
 if(o.door)s+=`<path d="M${x+w*.68} ${y+h} v${-h*.42} q${w*.1} ${-h*.12} ${w*.2} 0 v${h*.42}Z" fill="#7a4a2a"/>`;
 if(o.pot)s+=`<rect x="${x+w*.16}" y="${y+h*.58}" width="${w*.26}" height="${h*.07}" fill="#b5563a"/>${[0,1,2].map(i=>`<circle cx="${x+w*(.2+i*.09)}" cy="${y+h*.56}" r="${w*.04}" fill="${['#e86a8a','#f2c14e','#e86a8a'][i]}"/>`).join('')}`;
 return s}
function cypress(x,y,h,c='#2f3d1f',c2='#3f5228'){return `<path d="M${x} ${y} Q${x-h*.14} ${y-h*.5} ${x} ${y-h} Q${x+h*.14} ${y-h*.5} ${x} ${y}Z" fill="${c}"/><path d="M${x} ${y-h*.95} Q${x+h*.1} ${y-h*.5} ${x+1} ${y-2}" stroke="${c2}" stroke-width="${h*.06}" fill="none"/>`}
function stones(y0,amp,ph,shift,cols){let s='';for(let x=-10;x<W+10;){const w=10+R()*9;const y=y0+Math.sin((x+ph)/95)*amp-(x/W)*shift;s+=`<rect x="${x.toFixed(1)}" y="${(y-3+R()*1.5).toFixed(1)}" width="${w.toFixed(1)}" height="${(6+R()*2).toFixed(1)}" rx="2.4" fill="${pick(cols)}"/>`;if(R()<.6)s+=`<rect x="${(x+w*.2).toFixed(1)}" y="${(y+4).toFixed(1)}" width="${(w*.7).toFixed(1)}" height="5" rx="2" fill="${pick(cols)}"/>`;x+=w+1.2}return s}
// ---------- Scene 1: Night over the olive terraces (6 color layers) ----------
function scene1(){sd=11;const L={};
 let s=`<defs><linearGradient id="a1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121038"/><stop offset=".5" stop-color="#2d2766"/><stop offset="1" stop-color="#6c4f8e"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#a1)"/>`;
 s+=`<path d="M-20 150 Q120 40 300 70 T640 30" stroke="#c9b8ff" stroke-width="60" fill="none" opacity=".12" filter="url(#mist)"/>`;
 for(let i=0;i<160;i++){const x=R()*W,y=R()*H*.6,r=R()<.08?1.8:R()*1.1+.3;s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="${pick(['#fff','#fff','#dfe4ff','#fff3d0'])}" opacity="${(.35+R()*.65).toFixed(2)}"/>`}
 [[70,48,9],[150,96,6],[300,36,7],[560,150,6]].forEach(([x,y,r])=>s+=`<path d="M${x} ${y-r} Q${x+r*.15} ${y-r*.15} ${x+r} ${y} Q${x+r*.15} ${y+r*.15} ${x} ${y+r} Q${x-r*.15} ${y+r*.15} ${x-r} ${y} Q${x-r*.15} ${y-r*.15} ${x} ${y-r}Z" fill="#fff6d0"/>`);
 [[90,128,80],[250,112,110]].forEach(([x,y,w])=>s+=`<g fill="#8e7cc2" opacity=".35"><ellipse cx="${x}" cy="${y}" rx="${w}" ry="9"/><ellipse cx="${x+w*.3}" cy="${y-7}" rx="${w*.45}" ry="8"/></g>`);
 L.sky=s;
 s=`<circle cx="470" cy="84" r="95" fill="#fff4c8" opacity=".16" filter="url(#mist)"/><circle cx="470" cy="84" r="58" fill="#fff4c8" opacity=".25" filter="url(#glow)"/><circle cx="470" cy="84" r="40" fill="#fff8e2"/><circle cx="470" cy="84" r="40" fill="url(#mg)"/><defs><radialGradient id="mg" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#fffdf2"/><stop offset="1" stop-color="#efdfae"/></radialGradient></defs>`;
 [[456,72,8],[484,96,6],[478,66,3.5],[462,98,4],[490,80,2.6]].forEach(([x,y,r])=>s+=`<circle cx="${x}" cy="${y}" r="${r}" fill="#e6d49c" opacity=".7"/><circle cx="${x-.8}" cy="${y-.8}" r="${r*.8}" fill="#efe0b0" opacity=".6"/>`);
 s+=`<path d="M380 150 Q470 120 560 150" stroke="#fff0c0" stroke-width="2" fill="none" opacity=".25"/>`;
 L.moon=s;
 s=`<path d="M0 196 Q60 150 140 166 Q200 120 280 150 Q340 128 400 150 Q470 112 540 140 Q580 128 600 136 V${H} H0Z" fill="#3a3470"/><path d="M0 212 Q90 172 180 192 Q260 168 330 184 Q420 160 500 178 Q560 166 600 176 V${H} H0Z" fill="#2f3a5a"/>`;
 s+=`<ellipse cx="200" cy="200" rx="260" ry="18" fill="#a99cd6" opacity=".22" filter="url(#mist)"/><ellipse cx="480" cy="190" rx="200" ry="14" fill="#a99cd6" opacity=".2" filter="url(#mist)"/>`;
 L.hills=s;
 s='';const T=[[230,14,0,10,'#33461f','#3f5626'],[264,12,40,12,'#3b5024','#48622c'],[300,10,90,14,'#455d2a','#557034'],[338,9,150,10,'#4f6830','#61803a']];
 T.forEach(([y,a,ph,sh,c,c2])=>{s+=`<path d="M0 ${y} ${Array.from({length:31},(_,i)=>{const x=i*20;return `L${x} ${(y+Math.sin((x+ph)/95)*a-(x/W)*sh).toFixed(1)}`}).join(' ')} V${H} H0Z" fill="${c}"/>`;
  for(let i=0;i<90;i++){const x=R()*W,yy=y+Math.sin((x+ph)/95)*a-(x/W)*sh+8+R()*24;s+=`<path d="M${x.toFixed(1)} ${yy.toFixed(1)} l${(R()*2-1).toFixed(1)} -4" stroke="${c2}" stroke-width="1.2"/>`}
  s+=stones(y,a,ph,sh,['#9d927a','#8a8068','#b0a68c','#7c735e'])});
 s+=`<path d="M300 372 Q330 330 300 300 Q280 280 330 262 Q370 248 360 232" stroke="#b9a77e" stroke-width="10" fill="none" opacity=".55" stroke-linecap="round"/>`;
 L.terraces=s;
 s='';[[226,0,.7],[258,40,.8],[294,90,.95],[332,150,1.1]].forEach(([y,ph,sc],k)=>{for(let i=0;i<8;i++){const x=30+i*76+(k%2)*36+R()*14;if(k==0&&x>350&&x<540)continue;const yy=y+Math.sin((x+ph)/95)*(14-k*1.5)-(x/W)*10+6;s+=oliveTree(x,yy,sc)}});
 L.trees=s;
 s=cypress(356,218,52)+cypress(366,220,40)+cypress(532,206,50);
 s+=`<path d="M400 214 Q440 196 520 206" stroke="#b9a77e" stroke-width="5" fill="none"/>`;
 [[378,188,24,22,{lit:1,pot:1}],[402,176,30,30,{lit:1,door:1}],[436,186,24,22,{lit:0}],[462,172,28,28,{lit:1,pot:1}],[494,184,26,22,{lit:1,door:1}]].forEach(([x,y,w,h,o])=>s+=house(x,y,w,h,o));
 s+=`<rect x="422" y="140" width="14" height="40" fill="#f4ecdd"/><rect x="431" y="140" width="5" height="40" fill="#d9ccb4"/><path d="M419 141 L429 124 L439 141Z" fill="#a94e34"/><path d="M425 150 q4 -6 8 0 v7 h-8z" fill="#ffd66b"/><circle cx="429" cy="153" r="2" fill="#a8741a"/>`;
 [[392,214],[470,206],[520,212]].forEach(([x,y])=>s+=`<line x1="${x}" y1="${y}" x2="${x}" y2="${y-14}" stroke="#3a2a1c" stroke-width="1.6"/><circle cx="${x}" cy="${y-16}" r="3" fill="#ffd66b"/><circle cx="${x}" cy="${y-16}" r="8" fill="#ffd66b" opacity=".4" filter="url(#glow2)"/>`);
 for(let i=0;i<28;i++){const x=R()*W,y=225+R()*140;s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#f7e27a" opacity=".4" filter="url(#glow2)"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.7" fill="#fffbd0"/>`}
 L.village=s;
 return {L,order:[['sky','Night sky','#2d2766'],['moon','Moon','#f0dfa8'],['hills','Far hills','#3a3470'],['terraces','Terraces','#4f6830'],['trees','Olive trees','#6f8038'],['village','Village lights','#ffd66b']]}}
// ---------- Scene 2: Lemon harbor at sunset ----------
function scene2(){sd=5;const L={};
 let s=`<defs><linearGradient id="a2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a7fc0"/><stop offset=".3" stop-color="#e98aa0"/><stop offset=".55" stop-color="#ffb070"/><stop offset=".62" stop-color="#ffd08a"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#a2)"/>`;
 [[80,70,110,'#ffc9b0'],[310,46,140,'#ffd2c0'],[500,96,90,'#ffc0a8'],[200,120,70,'#ffdcb8']].forEach(([x,y,w,c])=>{s+=`<g fill="${c}" opacity=".9"><ellipse cx="${x}" cy="${y}" rx="${w*.5}" ry="${w*.09}"/><ellipse cx="${x+w*.18}" cy="${y-w*.08}" rx="${w*.28}" ry="${w*.1}"/><ellipse cx="${x-w*.18}" cy="${y-w*.04}" rx="${w*.22}" ry="${w*.08}"/></g><ellipse cx="${x}" cy="${y+3}" rx="${w*.48}" ry="${w*.04}" fill="#c96a8a" opacity=".35"/>`});
 [[300,120],[318,108],[334,124],[100,150],[112,142]].forEach(([x,y])=>s+=`<path d="M${x-7} ${y} q4 -5 7 0 q3 -5 7 0" stroke="#6a3a4a" stroke-width="1.8" fill="none" stroke-linecap="round"/>`);
 L.sky=s;
 s=`<circle cx="220" cy="214" r="120" fill="#fff0b0" opacity=".3" filter="url(#mist)"/><circle cx="220" cy="214" r="60" fill="#ffe39a" opacity=".5" filter="url(#glow)"/><circle cx="220" cy="214" r="44" fill="#ffd56a"/><circle cx="220" cy="214" r="36" fill="#ffe28a"/>`;
 L.sun=s;
 s=`<defs><linearGradient id="sea2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a7db8"/><stop offset="1" stop-color="#2c4f86"/></linearGradient></defs><rect x="0" y="214" width="${W}" height="${H-214}" fill="url(#sea2)"/>`;
 for(let i=0;i<14;i++)s+=`<rect x="${(185+R()*50-i*2).toFixed(1)}" y="${222+i*8}" width="${(40+R()*30-i*1.5).toFixed(1)}" height="2.6" rx="1.3" fill="#ffe28a" opacity="${(.85-i*.05).toFixed(2)}"/>`;
 for(let i=0;i<40;i++){const x=R()*W,y=222+R()*140;s+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)} q5 -2.5 10 0" stroke="${pick(['#9fb6e0','#bccbeb','#8aa2d4'])}" stroke-width="1.6" fill="none" opacity=".7"/>`}
 const boat=(x,y,sc,sail)=>`<g transform="translate(${x} ${y}) scale(${sc})"><path d="M-24 0 L24 0 L17 10 L-17 10Z" fill="#7a4a2a"/><path d="M-24 0 L24 0 L22 3 L-22 3Z" fill="#c4502f"/><path d="M0 0 L0 -44" stroke="#5a3a20" stroke-width="2"/><path d="M2 -42 Q20 -22 26 -4 L2 -4Z" fill="#fff7ec"/><path d="M-2 -36 Q-14 -18 -20 -4 L-2 -4Z" fill="${sail}"/><path d="M-17 12 q17 4 34 0" stroke="#bccbeb" stroke-width="1.5" fill="none"/></g>`;
 s+=boat(110,240,1,'#f2c14e')+boat(320,256,.6,'#e86a8a');
 L.sea=s;
 s=`<path d="M340 ${H} L340 236 Q362 196 410 180 Q470 150 520 130 Q570 118 600 122 V${H}Z" fill="#c98a5a"/><path d="M340 236 Q362 196 410 180 Q470 150 520 130 Q570 118 600 122" stroke="#a96c42" stroke-width="5" fill="none"/>`;
 for(let i=0;i<40;i++){const x=345+R()*255,y=200+R()*170;if(y>236-((x-340)*.45))s+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)} q6 -3 12 0" stroke="#a96c42" stroke-width="1.5" fill="none" opacity=".6"/>`}
 s+=`<path d="M340 330 L600 300 L600 ${H} L340 ${H}Z" fill="#b07a4a"/><path d="M350 330 L600 302" stroke="#e8d8b8" stroke-width="3" stroke-dasharray="6 4"/>`;
 for(let i=0;i<10;i++)s+=`<rect x="${(352+i*25).toFixed(1)}" y="${(334-i*3).toFixed(1)}" width="3" height="18" fill="#6a4a2a"/>`;
 L.cliff=s;
 s='';const roofs=['#c4502f','#b5563a','#d0663f'],walls=[['#f4ecdd','#d9ccb4'],['#f2dfc0','#d8c09a'],['#e9eef2','#c8d0d8'],['#f6d8c8','#dab8a4']],sh=['#5c7f6a','#4f7da8','#a94e34'];
 [[380,214],[414,198],[448,182],[482,168],[516,154],[552,146],[396,244],[432,226],[468,210],[504,196],[540,182],[574,172],[420,272],[458,256],[494,240],[530,226],[566,212],[482,284],[518,270],[556,256]].forEach(([x,y],i)=>{const[w,sd2]=walls[i%4];s+=house(x,y,30,24,{roof:pick(roofs),wall:w,shade:sd2,shut:pick(sh),door:i%3==0,pot:i%4==1})});
 s+=cypress(596,146,52)+cypress(372,212,40);
 L.town=s;
 s=`<path d="M0 ${H} L0 320 Q80 300 170 316 Q250 330 340 318 L340 ${H}Z" fill="#7d8f3a"/>`;
 for(let i=0;i<80;i++){const x=R()*340,y=322+R()*50;s+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${(R()*2-1).toFixed(1)} -5" stroke="#5f7028" stroke-width="1.3"/>`}
 for(let i=0;i<22;i++){const x=R()*330,y=330+R()*40;s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="${pick(['#fff7ec','#f7a1b5','#f2c14e'])}"/>`}
 s+=lemonTree(56,340,1.15)+lemonTree(268,346,.95);
 s+=`<g transform="translate(150 352)"><ellipse cx="0" cy="10" rx="22" ry="3" fill="#0003"/><path d="M-18 -10 L18 -10 L15 9 Q14 11 11 11 L-11 11 Q-14 11 -15 9Z" fill="#c9965c"/>${[-3,3].map(y=>`<path d="M-17 ${y} L17 ${y}" stroke="#9a6a3a" stroke-width="1.2"/>`).join('')}${[-11,-4,3,10].map(x=>`<path d="M${x} -10 L${x-.5} 11" stroke="#9a6a3a" stroke-width="1"/>`).join('')}${[[-10,-13],[-1,-15],[8,-13],[-5,-19],[4,-19]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="5.5" ry="4.2" fill="#f2c430"/><ellipse cx="${x-1.5}" cy="${y-1.4}" rx="1.8" ry="1" fill="#fff6b8"/>`).join('')}</g>`;
 L.lemons=s;
 return {L,order:[['sky','Sunset sky','#e98aa0'],['sun','Sun','#ffd56a'],['sea','Sea & boats','#2c4f86'],['cliff','Cliff & harbor','#c98a5a'],['town','Village','#f2dfc0'],['lemons','Lemon trees','#f2c430']]}}
// ---------- Scene 3: Morning in the village square (pack 2, week 1) ----------
function scene3(){sd=23;const L={};
 let s=`<defs><linearGradient id="a3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc7ea"/><stop offset=".6" stop-color="#cfe6f0"/><stop offset="1" stop-color="#ffe3c2"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#a3)"/>`;
 [[110,60,70],[330,40,90],[520,78,60]].forEach(([x,y,w])=>s+=`<g fill="#fff" opacity=".85"><ellipse cx="${x}" cy="${y}" rx="${w}" ry="13"/><ellipse cx="${x-w*.3}" cy="${y-9}" rx="${w*.4}" ry="13"/><ellipse cx="${x+w*.25}" cy="${y-12}" rx="${w*.35}" ry="15"/></g>`);
 for(let i=0;i<6;i++){const x=180+R()*260,y=70+R()*50;s+=`<path d="M${x.toFixed(0)} ${y.toFixed(0)} q5 -5 10 0 q5 -5 10 0" stroke="#4a5a6a" stroke-width="1.6" fill="none"/>`}
 L.sky=s;
 s=`<circle cx="300" cy="132" r="110" fill="#ffd27a" opacity=".22" filter="url(#mist)"/><circle cx="300" cy="132" r="46" fill="#ffd56a" filter="url(#glow)" opacity=".5"/><circle cx="300" cy="132" r="34" fill="#ffcf4a"/><circle cx="292" cy="124" r="20" fill="#ffe48a" opacity=".7"/>`;
 for(let i=0;i<14;i++){const a=i/14*6.283;s+=`<path d="M${(300+Math.cos(a)*42).toFixed(1)} ${(132+Math.sin(a)*42).toFixed(1)} L${(300+Math.cos(a)*60).toFixed(1)} ${(132+Math.sin(a)*60).toFixed(1)}" stroke="#ffcf4a" stroke-width="3" stroke-linecap="round" opacity=".7"/>`}
 L.sun=s;
 s=`<path d="M0 176 Q80 140 170 158 Q260 128 350 152 Q440 132 520 150 Q570 140 600 146 V230 H0Z" fill="#8fae7a"/><path d="M0 196 Q100 170 200 184 Q300 166 400 182 Q500 168 600 178 V240 H0Z" fill="#7a9a62"/>`;
 [[40,196,46],[62,198,38],[560,186,50],[584,190,40],[236,180,34]].forEach(([x,y,h])=>s+=cypress(x,y,h,'#3f5a2c','#557a3a'));
 L.hills=s;
 s='';const HS=[[0,150,70,80,'#c96a4a','#f6e6cc'],[66,170,58,62,'#b5563a','#f2d8b6'],[120,140,64,92,'#d0804c','#fff1dc'],[410,146,70,86,'#b5563a','#f6e6cc'],[476,168,60,64,'#c96a4a','#f9e0c0'],[532,140,72,94,'#a84d34','#fff1dc']];
 HS.forEach(([x,y,w,h,roof,wall],i)=>s+=house(x,y,w,h,{roof,wall,shade:'#e4cfae',door:i%2==0,pot:i%3==1,shut:['#5c7f6a','#4f6d8f','#a8653a'][i%3]}));
 s+=`<path d="M0 232 H600" stroke="#0001" stroke-width="2"/>`;
 L.houses=s;
 s=`<rect x="0" y="232" width="${W}" height="${H-232}" fill="#d9c7a6"/>`;
 for(let r=0;r<6;r++)for(let c=0;c<26;c++){const x=c*24+(r%2)*12-6,y=238+r*22;s+=`<rect x="${x}" y="${y}" width="22" height="20" rx="4" fill="${pick(['#cdb894','#d6c3a0','#c4ad86','#dccaa8'])}"/>`}
 s+=`<ellipse cx="300" cy="300" rx="92" ry="20" fill="#0002"/><path d="M212 290 Q212 270 300 268 Q388 270 388 290 L384 304 Q300 322 216 304Z" fill="#bfb2a0"/><path d="M216 286 Q300 302 384 286" stroke="#a89a86" stroke-width="3" fill="none"/><ellipse cx="300" cy="280" rx="80" ry="12" fill="#6fb6d8"/><ellipse cx="300" cy="280" rx="80" ry="12" fill="url(#wv)" opacity=".5"/><defs><linearGradient id="wv"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#6fb6d8"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>`;
 s+=`<rect x="292" y="226" width="16" height="54" rx="4" fill="#b8aa96"/><ellipse cx="300" cy="226" rx="26" ry="7" fill="#a89a86"/><ellipse cx="300" cy="224" rx="22" ry="5" fill="#7cc2e2"/>`;
 for(let i=0;i<6;i++){const d=i<3?-1:1,k=i%3;s+=`<path d="M${300+d*6} 222 Q${300+d*(20+k*9)} ${196-k*6} ${300+d*(32+k*12)} 278" stroke="#9fd8f0" stroke-width="2.4" fill="none" opacity=".85"/>`}
 s+=`<path d="M296 214 Q300 196 304 214" stroke="#9fd8f0" stroke-width="3" fill="none"/>`;
 L.fountain=s;
 s='';[[20,260,'#e86a5a',['#f2c430','#e63946','#f2c430']],[110,270,'#5c9fd0',['#7d9a3a','#f0913a','#7d9a3a']],[430,270,'#f2a03c',['#e86a8a','#c6b6ee','#f7a1b5']],[516,262,'#7d9a3a',['#f2c430','#e86a5a','#fb8500']]].forEach(([x,y,aw,fr])=>{
  s+=`<rect x="${x+4}" y="${y-36}" width="4" height="64" fill="#7a5a3a"/><rect x="${x+68}" y="${y-36}" width="4" height="64" fill="#7a5a3a"/><rect x="${x}" y="${y}" width="76" height="30" rx="3" fill="#a5784c"/><path d="M${x} ${y+10} H${x+76} M${x} ${y+20} H${x+76}" stroke="#8a6038" stroke-width="1.4"/>`;
  s+=`<path d="M${x-6} ${y-36} H${x+82} L${x+78} ${y-22} ${Array.from({length:6},(_,k)=>`Q${x+78-k*14-7} ${y-14} ${x+78-(k+1)*14} ${y-22}`).join(' ')}Z" fill="${aw}"/>`;
  for(let k=0;k<6;k++)if(k%2==0)s+=`<path d="M${x-6+k*14.7} ${y-36} h14.7 L${x-6+k*14.7+14} ${y-22} h-14Z" fill="#fff7ec" opacity=".85"/>`;
  for(let k=0;k<9;k++)s+=`<circle cx="${x+8+k*7.5}" cy="${y-3-(k%2)*3}" r="4.4" fill="${fr[k%3]}"/>`});
 s+=`<path d="M0 60 Q150 96 300 70 Q450 96 600 60" stroke="#7a5a3a" stroke-width="1.2" fill="none"/>`;for(let i=0;i<20;i++){const x=10+i*30,y=60+Math.abs(Math.sin(i/3.2*Math.PI/2))*24;s+=`<path d="M${x} ${(y+(i%10<5?i%5:5-i%5)*4).toFixed(0)} l6 12 l6 -12Z" fill="${['#e63946','#f2c430','#3a86ff','#38b000'][i%4]}"/>`}
 [[200,330],[396,334]].forEach(([x,y])=>{s+=`<path d="M${x-14} ${y} L${x+14} ${y} L${x+10} ${y+26} L${x-10} ${y+26}Z" fill="#c4502f"/>`+foliage(x,y-6,16,9,['#4a7d34','#5a8f3e'],18,4.4)+[0,1,2,3,4].map(k=>`<circle cx="${x-12+k*6}" cy="${y-10-(k%2)*5}" r="3.6" fill="${['#f7a1b5','#fff7ec','#e86a8a'][k%3]}"/>`).join('')});
 L.market=s;
 return {L,order:[['sky','Morning sky','#8fc7ea'],['sun','Sun','#ffcf4a'],['hills','Hills & cypresses','#7a9a62'],['houses','Houses','#c96a4a'],['fountain','Fountain','#6fb6d8'],['market','Market stalls','#f2a03c']]}}
// ---------- Scene 4: Sunflower farm at noon (pack 2, week 2) ----------
function scene4(){sd=31;const L={};
 let s=`<defs><linearGradient id="a4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8fd8"/><stop offset=".7" stop-color="#9fd0f2"/><stop offset="1" stop-color="#e4f2fa"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#a4)"/>`;
 [[90,70,80],[260,40,60],[380,96,90]].forEach(([x,y,w])=>s+=`<g fill="#fff"><ellipse cx="${x}" cy="${y}" rx="${w}" ry="14"/><ellipse cx="${x-w*.35}" cy="${y-10}" rx="${w*.38}" ry="14"/><ellipse cx="${x+w*.2}" cy="${y-16}" rx="${w*.42}" ry="18"/></g><ellipse cx="${x}" cy="${y+6}" rx="${w*.9}" ry="6" fill="#d6e6f2"/>`);
 L.sky=s;
 s=`<circle cx="510" cy="64" r="80" fill="#fff4b0" opacity=".3" filter="url(#mist)"/><circle cx="510" cy="64" r="36" fill="#ffe066"/><circle cx="510" cy="64" r="36" fill="#fff" opacity=".2"/>`;
 for(let i=0;i<12;i++){const a=i/12*6.283+.2;s+=`<path d="M${(510+Math.cos(a)*44).toFixed(1)} ${(64+Math.sin(a)*44).toFixed(1)} L${(510+Math.cos(a)*62).toFixed(1)} ${(64+Math.sin(a)*62).toFixed(1)}" stroke="#ffd84a" stroke-width="4" stroke-linecap="round"/>`}
 L.sun=s;
 s=`<path d="M0 160 Q100 120 220 144 Q330 112 440 140 Q530 122 600 134 V240 H0Z" fill="#9cbf6a"/><path d="M0 182 Q120 156 250 172 Q380 150 600 168 V240 H0Z" fill="#86ad54"/>`;
 for(let k=0;k<8;k++)s+=`<path d="M${k*80-20} 184 Q${k*80+20} ${170+k%3*3} ${k*80+60} 180" stroke="#6f9440" stroke-width="2" fill="none" opacity=".6"/>`;
 [[60,170,40],[80,172,32],[520,160,44]].forEach(([x,y,h])=>s+=cypress(x,y,h,'#3e5a26','#4f7030'));
 L.hills=s;
 s=`<rect x="300" y="128" width="86" height="58" fill="#b84a34"/><path d="M294 130 L343 96 L392 130Z" fill="#8a3424"/><rect x="330" y="150" width="26" height="36" fill="#7a2c1e"/><path d="M330 150 L356 186 M356 150 L330 186" stroke="#f4e6cc" stroke-width="2"/><rect x="304" y="140" width="14" height="10" fill="#f4e6cc"/><rect x="368" y="140" width="14" height="10" fill="#f4e6cc"/>`;
 s+=house(210,138,62,48,{roof:'#a84d34',wall:'#f6ead2',shade:'#e2cfae',door:true,pot:true});
 s+=`<rect x="404" y="112" width="18" height="74" rx="8" fill="#c9c9c9"/><ellipse cx="413" cy="112" rx="11" ry="6" fill="#9e9e9e"/>`;
 s+=`<path d="M150 186 H430" stroke="#8a6a3a" stroke-width="2"/>${Array.from({length:15},(_,i)=>`<rect x="${150+i*20}" y="174" width="3" height="14" fill="#8a6a3a"/>`).join('')}`+`<rect x="173" y="146" width="6" height="40" fill="#6a5238"/>`+foliage(176,132,26,22,['#3d6c2c','#4a7d34','#5a8f3e'],60,6,'#8ab06a');
 L.farm=s;
 s=`<rect x="0" y="186" width="${W}" height="${H-186}" fill="#5f8a36"/>`;
 for(let r=0;r<7;r++){const y=196+r*r*3.4+r*6;s+=`<path d="M0 ${y} Q300 ${y-6} 600 ${y}" stroke="${r%2?'#9a7ac8':'#b494dc'}" stroke-width="${3+r*1.4}" fill="none" stroke-dasharray="${2+r} ${3+r}" stroke-linecap="round"/>`}
 L.field=s;
 s='';const F=[[40,300,1.2],[110,330,1.4],[190,296,1],[260,340,1.5],[340,306,1.05],[420,334,1.35],[500,300,1.15],[570,338,1.45],[150,250,.7],[230,244,.65],[310,252,.7],[470,248,.68],[540,256,.72],[80,256,.66]].sort((a,b)=>a[1]-b[1]);
 F.forEach(([x,y,k])=>{s+=`<path d="M${x} ${y} Q${x-4*k} ${y+30*k} ${x+2*k} ${y+70*k}" stroke="#3f6a26" stroke-width="${3.4*k}" fill="none"/><path d="M${x-1} ${y+30*k} q-18 -4 -24 8 q14 4 24 -8Z M${x+1} ${y+44*k} q18 -6 24 6 q-14 6 -24 -6Z" fill="#4f7d30" transform="scale(1)"/>`;
  for(let i=0;i<16;i++){const a=i/16*6.283;s+=`<ellipse cx="${(x+Math.cos(a)*15*k).toFixed(1)}" cy="${(y+Math.sin(a)*15*k).toFixed(1)}" rx="${9*k}" ry="${3.6*k}" fill="${i%2?'#f5c518':'#f2b400'}" transform="rotate(${(a*57.3).toFixed(0)} ${(x+Math.cos(a)*15*k).toFixed(1)} ${(y+Math.sin(a)*15*k).toFixed(1)})"/>`}
  s+=`<circle cx="${x}" cy="${y}" r="${10*k}" fill="#6a4020"/><circle cx="${x}" cy="${y}" r="${6.4*k}" fill="#4a2a14"/>`;for(let i=0;i<8;i++)s+=`<circle cx="${(x+(R()-.5)*12*k).toFixed(1)}" cy="${(y+(R()-.5)*12*k).toFixed(1)}" r="${.9*k}" fill="#8a5a2a"/>`});
 L.flowers=s;
 return {L,order:[['sky','Blue sky','#3f8fd8'],['sun','Sun','#ffe066'],['hills','Green hills','#86ad54'],['farm','Farm & barn','#b84a34'],['field','Lavender rows','#9a7ac8'],['flowers','Sunflowers','#f5c518']]}}
// ---------- Scene 5: Snowy night in Madzeria (pack 3, 2026-12-16) ----------
function snowCap(y0,amp,ph,shift){let d=`M-10 ${y0}`;for(let x=-10;x<=W+10;x+=10){const y=y0+Math.sin((x+ph)/95)*amp-(x/W)*shift;d+=` L${x} ${(y-2-R()*2).toFixed(1)}`}for(let x=W+10;x>=-10;x-=10){const y=y0+Math.sin((x+ph)/95)*amp-(x/W)*shift;d+=` L${x} ${(y+3).toFixed(1)}`}return `<path d="${d}Z" fill="#f4f8ff"/>`}
function snowTree(x,y,s){return oliveTree(x,y,s)+`<g fill="#f4f8ff" opacity=".95">${[[-10,-30,9,3],[8,-34,8,2.6],[0,-42,7,2.4],[-16,-22,6,2],[14,-24,6,2]].map(([dx,dy,rx,ry])=>`<ellipse cx="${(x+dx*s).toFixed(1)}" cy="${(y+dy*s).toFixed(1)}" rx="${(rx*s).toFixed(1)}" ry="${(ry*s).toFixed(1)}"/>`).join('')}</g>`}
function scene5(){sd=41;const L={};
 let s=`<defs><linearGradient id="a5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1a3a"/><stop offset=".55" stop-color="#25407a"/><stop offset="1" stop-color="#6a86b8"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#a5)"/>`;
 for(let i=0;i<120;i++){const x=R()*W,y=R()*H*.5,r=R()*1.1+.3;s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" opacity="${(.3+R()*.6).toFixed(2)}"/>`}
 [[110,110,90],[380,90,120]].forEach(([x,y,w])=>s+=`<g fill="#9fb4dc" opacity=".3"><ellipse cx="${x}" cy="${y}" rx="${w}" ry="10"/><ellipse cx="${x+w*.3}" cy="${y-8}" rx="${w*.45}" ry="9"/></g>`);
 L.sky=s;
 s=`<circle cx="130" cy="70" r="80" fill="#e8f0ff" opacity=".16" filter="url(#mist)"/><circle cx="130" cy="70" r="34" fill="#f4f8ff"/><circle cx="142" cy="62" r="30" fill="#25407a" opacity=".0"/>`;
 [[120,60,6],[142,80,4.5],[136,56,3]].forEach(([x,y,r])=>s+=`<circle cx="${x}" cy="${y}" r="${r}" fill="#d6e0f2" opacity=".8"/>`);
 for(let i=0;i<150;i++){const x=R()*W,y=R()*H,r=R()*1.8+.6;s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" opacity="${(.5+R()*.5).toFixed(2)}"/>`}
 L.snow=s;
 s=`<path d="M0 190 Q80 140 170 160 Q240 116 320 146 Q400 120 470 146 Q540 118 600 130 V${H} H0Z" fill="#c9d6ee"/><path d="M0 206 Q100 170 200 188 Q280 166 360 182 Q440 160 520 176 Q570 166 600 172 V${H} H0Z" fill="#aebfe0"/>`;
 s+=`<ellipse cx="300" cy="196" rx="300" ry="16" fill="#e6eeff" opacity=".35" filter="url(#mist)"/>`;
 L.hills=s;
 s='';[[230,14,0,10,'#5c6f8f'],[264,12,40,12,'#667a9a'],[300,10,90,14,'#7186a6'],[338,9,150,10,'#7c91b0']].forEach(([y,a,ph,sh,c])=>{s+=`<path d="M0 ${y} ${Array.from({length:31},(_,i)=>{const x=i*20;return `L${x} ${(y+Math.sin((x+ph)/95)*a-(x/W)*sh).toFixed(1)}`}).join(' ')} V${H} H0Z" fill="#e9effa"/>`;
  s+=stones(y,a,ph,sh,['#8b93a6','#7b8396','#9aa2b4','#6f7789'])+snowCap(y,a,ph,sh)});
 s+=`<path d="M300 372 Q330 330 300 300 Q280 280 330 262 Q370 248 360 232" stroke="#ffffff" stroke-width="10" fill="none" opacity=".7" stroke-linecap="round"/>`;
 L.terraces=s;
 s='';[[226,0,.7],[258,40,.8],[294,90,.95],[332,150,1.1]].forEach(([y,ph,sc],k)=>{for(let i=0;i<8;i++){const x=30+i*76+(k%2)*36+R()*14;if(k==0&&x>350&&x<540)continue;const yy=y+Math.sin((x+ph)/95)*(14-k*1.5)-(x/W)*10+6;s+=snowTree(x,yy,sc)}});
 L.trees=s;
 s=cypress(356,218,52,'#22303a','#2f4050')+cypress(532,206,50,'#22303a','#2f4050');
 [[378,188,24,22,{lit:1,pot:0,roof:'#e9effa'}],[402,176,30,30,{lit:1,door:1,roof:'#f4f8ff'}],[436,186,24,22,{lit:1,roof:'#e9effa'}],[462,172,28,28,{lit:1,roof:'#f4f8ff'}],[494,184,26,22,{lit:1,door:1,roof:'#e9effa'}]].forEach(([x,y,w,h,o])=>s+=house(x,y,w,h,o));
 s+=`<rect x="422" y="140" width="14" height="40" fill="#f4ecdd"/><path d="M419 141 L429 124 L439 141Z" fill="#f4f8ff"/><path d="M425 150 q4 -6 8 0 v7 h-8z" fill="#ffd66b"/>`;
 [[414,168],[472,164]].forEach(([x,y])=>s+=`<path d="M${x} ${y} q-6 -10 2 -18 q8 -8 0 -18" stroke="#dfe6f4" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>`);
 L.village=s;
 return {L,order:[['sky','Night sky','#25407a'],['snow','Moon and snow','#f4f8ff'],['hills','Snowy hills','#aebfe0'],['terraces','Terraces','#7186a6'],['trees','Olive trees','#6f8038'],['village','Warm windows','#ffd66b']]}}
// ---------- Scene 6: Mountain pass at sunrise (pack 3, 2026-12-16) ----------
function pine(x,y,h,c='#2f5a4a',snow=1){const w=h*.36;let s=`<rect x="${x-1.5}" y="${y-h*.12}" width="3" height="${h*.12}" fill="#5a4030"/>`;for(let k=0;k<3;k++){const yy=y-h*.1-k*h*.28,ww=w*(1-k*.25);s+=`<path d="M${x-ww} ${yy} L${x} ${yy-h*.42} L${x+ww} ${yy}Z" fill="${c}"/>`;if(snow)s+=`<path d="M${x-ww*.55} ${yy-h*.18} L${x} ${yy-h*.42} L${x+ww*.55} ${yy-h*.18} Q${x} ${yy-h*.12} ${x-ww*.55} ${yy-h*.18}Z" fill="#f4f8ff"/>`}return s}
function scene6(){sd=53;const L={};
 let s=`<defs><linearGradient id="a6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a7fc8"/><stop offset=".45" stop-color="#f3a6b8"/><stop offset=".8" stop-color="#ffd59a"/><stop offset="1" stop-color="#fff0cf"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#a6)"/>`;
 [[120,70,90],[470,54,110],[300,110,70]].forEach(([x,y,w])=>s+=`<g fill="#fff3ec" opacity=".55"><ellipse cx="${x}" cy="${y}" rx="${w}" ry="9"/><ellipse cx="${x-w*.25}" cy="${y-7}" rx="${w*.4}" ry="8"/></g>`);
 L.sky=s;
 s=`<circle cx="262" cy="140" r="110" fill="#ffe6a8" opacity=".35" filter="url(#mist)"/><circle cx="262" cy="140" r="46" fill="#ffd36b" opacity=".5" filter="url(#glow)"/><circle cx="262" cy="140" r="34" fill="#ffd36b"/><circle cx="262" cy="140" r="26" fill="#ffe7a3"/>`;
 for(let i=0;i<12;i++){const a=i/12*6.283;s+=`<path d="M${(262+Math.cos(a)*44).toFixed(1)} ${(140+Math.sin(a)*44).toFixed(1)} L${(262+Math.cos(a)*62).toFixed(1)} ${(140+Math.sin(a)*62).toFixed(1)}" stroke="#ffd36b" stroke-width="3" stroke-linecap="round" opacity=".6"/>`}
 L.sun=s;
 s=`<path d="M-10 230 L70 130 L120 170 L190 92 L260 176 L330 120 L400 186 L470 100 L540 160 L610 120 V${H} H-10Z" fill="#8d8fc0"/>`;
 [[70,130],[190,92],[330,120],[470,100]].forEach(([x,y])=>s+=`<path d="M${x-20} ${y+26} L${x} ${y} L${x+22} ${y+28} Q${x+12} ${y+22} ${x+4} ${y+30} Q${x-6} ${y+20} ${x-20} ${y+26}Z" fill="#f4f0ff"/>`);
 L.peaks=s;
 s=`<path d="M-10 280 Q80 220 180 236 Q260 196 340 232 Q440 206 520 236 Q570 224 610 232 V${H} H-10Z" fill="#eef3ff"/><path d="M-10 300 Q120 268 240 282 Q360 262 480 286 Q560 276 610 282 V${H} H-10Z" fill="#dfe8fb"/>`;
 for(let i=0;i<40;i++){const x=R()*W,y=250+R()*110;s+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)} q8 -3 16 0" stroke="#c9d6f0" stroke-width="1.4" fill="none"/>`}
 L.snowfield=s;
 s='';[[40,268,46],[78,276,38],[110,262,52],[520,270,48],[556,262,56],[590,276,40],[150,300,62],[470,306,58],[30,330,70],[570,330,74]].forEach(([x,y,h])=>s+=pine(x,y,h,pick(['#2f5a4a','#2a5044','#36654f'])));
 L.pines=s;
 s=`<path d="M300 372 Q290 340 320 320 Q350 300 330 280 Q312 262 340 246" stroke="#c9b089" stroke-width="12" fill="none" stroke-linecap="round" opacity=".8"/><path d="M300 372 Q290 340 320 320 Q350 300 330 280 Q312 262 340 246" stroke="#f4f8ff" stroke-width="4" fill="none" stroke-dasharray="2 8" stroke-linecap="round"/>`;
 s+=`<g transform="translate(392 238)"><rect x="0" y="0" width="44" height="28" fill="#8a5a3c"/>${[6,12,18,24].map(y=>`<path d="M0 ${y} h44" stroke="#6b432a" stroke-width="1.2"/>`).join('')}<path d="M-6 2 L22 -18 L50 2Z" fill="#f4f8ff"/><path d="M-6 2 L22 -18 L50 2 L46 5 L22 -13 L-2 5Z" fill="#6b432a"/><rect x="8" y="9" width="10" height="9" fill="#ffd66b"/><rect x="27" y="11" width="9" height="17" fill="#5a3a26"/><rect x="32" y="-16" width="6" height="12" fill="#6b5a4a"/></g>`;
 s+=`<path d="M427 220 q-8 -12 2 -20 q10 -8 0 -20 q-8 -10 4 -18" stroke="#ffffff" stroke-width="4" fill="none" opacity=".7" stroke-linecap="round"/>`;
 [[352,240],[262,262]].forEach(([x,y])=>s+=`<path d="M${x} ${y} v-26" stroke="#6b432a" stroke-width="2"/><path d="M${x} ${y-26} l16 5 -16 5z" fill="${x>300?'#e85d75':'#3f7fc4'}"/>`);
 L.cabin=s;
 return {L,order:[['sky','Dawn sky','#f3a6b8'],['sun','Sunrise','#ffd36b'],['peaks','Far peaks','#8d8fc0'],['snowfield','Snowfield','#dfe8fb'],['pines','Pine trees','#2f5a4a'],['cabin','Cabin and path','#8a5a3c']]}}
// ---------- Scenes 7-10 (packs 4 + 5, 2026-12-22) ----------
const gradD=(id,stops)=>`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o,c])=>`<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;
const halo=(id,x,y,r,c,o,ry)=>`<defs><radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset=".45" stop-color="${c}" stop-opacity="${o*.5}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry||r}" fill="url(#${id})"/>`;
const leafTree=(x,y,s,cols,trunk='#6b4630',n=1)=>`<ellipse cx="${x}" cy="${y+2}" rx="${26*s}" ry="${4*s}" fill="#0002"/><path d="M${x-5*s} ${y} C${x-3*s} ${y-22*s} ${x-3*s} ${y-34*s} ${x-3*s} ${y-52*s} L${x+4*s} ${y-52*s} C${x+3*s} ${y-34*s} ${x+4*s} ${y-20*s} ${x+7*s} ${y}Z" fill="${trunk}"/><path d="M${x} ${y-32*s} q${-10*s} ${-6*s} ${-14*s} ${-16*s} M${x+1*s} ${y-38*s} q${9*s} ${-5*s} ${13*s} ${-15*s}" stroke="${trunk}" stroke-width="${2.6*s}" fill="none" stroke-linecap="round"/><ellipse cx="${x}" cy="${y-68*s}" rx="${27*s}" ry="${23*s}" fill="${cols[0]}"/>`+foliage(x-12*s,y-62*s,20*s,16*s,cols,Math.round(46*s*n),5.4*s,'#ffe3a0')+foliage(x+13*s,y-64*s,19*s,16*s,cols,Math.round(44*s*n),5.4*s,'#ffe3a0')+foliage(x,y-80*s,18*s,13*s,cols,Math.round(36*s*n),5*s,'#ffe9b8');
// 7: treehouse in the autumn woods (Mei)
function scene7(){sd=67;const L={};
 let s=gradD('a7',[[0,'#8fc3dd'],[.5,'#f6dcae'],[1,'#fbc98a']])+`<rect width="${W}" height="${H}" fill="url(#a7)"/>${halo('h7',96,78,120,'#fff4cc',.9)}<circle cx="96" cy="78" r="26" fill="#fff0b8"/>`;
 [[220,58,80],[440,44,95],[560,98,60]].forEach(([x,y,w])=>s+=`<g fill="#fffaf0" opacity=".75"><ellipse cx="${x}" cy="${y}" rx="${w*.6}" ry="9"/><ellipse cx="${x-w*.18}" cy="${y-8}" rx="${w*.28}" ry="10"/><ellipse cx="${x+w*.16}" cy="${y-6}" rx="${w*.24}" ry="8"/></g>`);
 [[250,96],[268,88],[284,98]].forEach(([x,y])=>s+=`<path d="M${x-7} ${y-3} q4 -4 7 2 q3 -6 7 -2" stroke="#7a6a58" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
 L.sky=s;
 s=`<path d="M0 212 Q90 158 180 186 Q290 140 390 182 Q490 148 600 182 V${H} H0Z" fill="#c99a6a"/>`;
 for(let i=0;i<150;i++){const x=R()*W,y=194+Math.sin(x/70)*8+R()*50;s+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(9+R()*8).toFixed(1)}" ry="${(8+R()*6).toFixed(1)}" fill="${pick(['#d98a45','#c96f3a','#e0a850','#b9803f','#cf7f4a'])}" opacity=".9"/>`}
 s+=`<ellipse cx="300" cy="238" rx="330" ry="20" fill="#ffe6bd" opacity=".55" filter="url(#mist)"/>`;L.hills=s;
 s='';[[34,268,.95],[96,258,.8],[152,272,1],[468,264,.92],[528,256,.82],[582,270,1.05]].forEach(([x,y,k],i)=>s+=leafTree(x,y,k,[['#c9432f','#d95a38','#b33a2a'],['#e0a030','#eebb48','#cf8c24'],['#d9702c','#e88a3e','#c45c20']][i%3]));L.trees=s;
 s=`<path d="M0 266 Q150 246 300 262 Q450 250 600 264 V${H} H0Z" fill="#a8703c"/><path d="M0 300 Q180 278 340 296 Q480 282 600 298 V${H} H0Z" fill="#b87e44"/>`;
 for(let i=0;i<210;i++){const x=R()*W,y=268+R()*102,q=.6+(y-268)/110;s+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(5*q).toFixed(1)}" ry="${(2.6*q).toFixed(1)}" transform="rotate(${(R()*180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${pick(['#d9432f','#efb23c','#e07f34','#f2c65a','#b8502c'])}"/>`}
 [[66,338,1],[88,346,.7],[520,340,.95],[548,350,.7]].forEach(([x,y,k])=>s+=`<path d="M${x-4*k} ${y} q-1 ${-12*k} 1 ${-16*k} h${6*k} q2 ${6*k} 1 ${16*k}z" fill="#fff4e0"/><path d="M${x-14*k} ${y-14*k} Q${x-12*k} ${y-30*k} ${x} ${y-30*k} Q${x+13*k} ${y-30*k} ${x+14*k} ${y-14*k} Q${x} ${y-9*k} ${x-14*k} ${y-14*k}Z" fill="#d9483a"/><circle cx="${x-5*k}" cy="${y-20*k}" r="${2.4*k}" fill="#fff4e0"/><circle cx="${x+5*k}" cy="${y-23*k}" r="${2*k}" fill="#fff4e0"/><circle cx="${x+3*k}" cy="${y-15*k}" r="${1.6*k}" fill="#fff4e0"/>`);
 L.leaves=s;
 // the big tree
 s=`<ellipse cx="306" cy="334" rx="92" ry="12" fill="#0003"/><path d="M250 336 C272 322 280 290 280 240 C280 200 276 170 268 130 L344 130 C334 170 334 206 336 240 C338 292 346 322 372 336 C350 332 340 334 330 340 C318 332 306 334 296 341 C284 333 268 332 250 336Z" fill="#7a4e34"/><path d="M296 330 C300 290 296 240 298 180 M318 330 C316 290 322 250 318 190 M284 322 C290 290 288 260 288 236" stroke="#5c3825" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/><path d="M280 200 C250 180 226 170 196 168 M334 196 C364 178 390 170 420 170" stroke="#7a4e34" stroke-width="15" fill="none" stroke-linecap="round"/>`;
 const big=['#d9702c','#e88a3e','#c9552c','#efa94a'];
 [[306,72,150,58],[196,112,72,42],[420,112,74,42]].forEach(([x,y,a,b],i)=>{s+=`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${['#d9702c','#c9602c','#cf6830'][i]}"/>`+foliage(x,y,a*1.04,b*1.08,big,i?120:260,8.5,'#ffd98a')});
 L.big=s;
 // the house
 s=`<path d="M214 236 H398" stroke="#6b4328" stroke-width="9" stroke-linecap="round"/><path d="M236 238 L284 280 M376 238 L330 280" stroke="#6b4328" stroke-width="6" stroke-linecap="round"/><rect x="250" y="166" width="112" height="68" fill="#e2b67c"/><rect x="330" y="166" width="32" height="68" fill="#c99a62"/>${[177,188,199,210,221].map(y=>`<path d="M250 ${y} h112" stroke="#b5854e" stroke-width="1.3"/>`).join('')}<path d="M236 170 L306 118 L376 170Z" fill="#a8432f"/><path d="M306 118 L376 170 H306Z" fill="#0002"/>${[1,2,3,4].map(k=>`<path d="M${236+k*13} ${170-k*10} H${376-k*13}" stroke="#7c2d1f" stroke-width="1.4" opacity=".7"/>`).join('')}<path d="M291 234 v-34 q15 -14 30 0 v34Z" fill="#7a4a2a"/><circle cx="315" cy="217" r="2" fill="#f2c14e"/><rect x="262" y="184" width="20" height="22" rx="3" fill="#ffdc7a"/><path d="M272 184 v22 M262 195 h20" stroke="#8a5a30" stroke-width="2"/><rect x="332" y="184" width="20" height="22" rx="3" fill="#ffdc7a"/><path d="M342 184 v22 M332 195 h20" stroke="#8a5a30" stroke-width="2"/><rect x="258" y="180" width="28" height="30" fill="#ffcf5a" opacity=".5" filter="url(#glow2)"/><rect x="328" y="180" width="28" height="30" fill="#ffcf5a" opacity=".5" filter="url(#glow2)"/>`;
 s+=`${[218,232,246,366,380,394].map(x=>`<path d="M${x} 234 v-18" stroke="#8a5a34" stroke-width="3"/>`).join('')}<path d="M214 216 H250 M362 216 H398" stroke="#8a5a34" stroke-width="3.4" stroke-linecap="round"/><path d="M226 240 V334 M246 240 V334" stroke="#c9a06a" stroke-width="3"/>${[252,266,280,294,308,322].map(y=>`<path d="M226 ${y} h20" stroke="#a87a44" stroke-width="3.4" stroke-linecap="round"/>`).join('')}<path d="M386 240 V292 M404 240 V292" stroke="#c9a06a" stroke-width="1.8"/><path d="M381 293 h28" stroke="#a8432f" stroke-width="5" stroke-linecap="round"/>`;
 s+=`<path d="M196 174 Q222 206 250 174" stroke="#6b4328" stroke-width="1.6" fill="none"/>${[[208,185,'#ef6f8e'],[223,190,'#7fc8e8'],[238,185,'#f2c14e']].map(([x,y,c])=>`<path d="M${x-5} ${y} h10 l-5 10z" fill="${c}"/>`).join('')}<path d="M362 174 Q392 206 420 174" stroke="#6b4328" stroke-width="1.6" fill="none"/>${[[376,185,'#8fbf6a'],[391,190,'#ef6f8e'],[406,185,'#7fc8e8']].map(([x,y,c])=>`<path d="M${x-5} ${y} h10 l-5 10z" fill="${c}"/>`).join('')}`;
 L.house=s;
 return {L,order:[['sky','Autumn sky','#f6dcae'],['hills','Far woods','#d98a45'],['trees','Red and gold trees','#c9432f'],['leaves','Fallen leaves','#efb23c'],['big','The big tree','#7a4e34'],['house','Treehouse','#e2b67c']]}}
// 8: coral reef under the sea (Axel)
function fishy(x,y,s,c,d,flip){return `<g transform="translate(${x} ${y}) scale(${flip?-s:s} ${s})"><path d="M-14 0 L-25 -9 Q-22 0 -25 9Z" fill="${d}"/><path d="M-3 -9 Q4 -18 10 -7Z M-2 9 Q3 15 8 7Z" fill="${d}"/><ellipse rx="17" ry="10.5" fill="${c}"/><path d="M-4 -10 Q2 0 -4 10 M-10 -8 Q-5 0 -10 8" stroke="#fff" stroke-width="3" fill="none" opacity=".85"/><circle cx="9" cy="-2.500" r="2.700" fill="#fff"/><circle cx="9.700" cy="-2.500" r="1.500" fill="#1d1410"/><path d="M12 4 q2 0 3 -1.500" stroke="#1d1410" stroke-width="1" fill="none" stroke-linecap="round"/></g>`}
function coral(x,y,h,c,d,seed){let s='';const br=(x,y,a,l,w)=>{const x2=x+Math.sin(a)*l,y2=y-Math.cos(a)*l;s+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)} Q${((x+x2)/2+(R()-.5)*5).toFixed(1)} ${((y+y2)/2).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${c}" stroke-width="${w.toFixed(1)}" fill="none" stroke-linecap="round"/>`;if(l>h*.14){br(x2,y2,a-.42-R()*.2,l*.7,w*.76);br(x2,y2,a+.42+R()*.2,l*.7,w*.76)}else s+=`<circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="${(w*.62).toFixed(1)}" fill="${d}"/>`};br(x,y,0,h*.36,h*.12);return s}
function scene8(){sd=71;const L={};
 let s=gradD('a8',[[0,'#7fdcec'],[.4,'#36a8d0'],[1,'#1c5c9c']])+`<rect width="${W}" height="${H}" fill="url(#a8)"/>`;
 [[60,30],[170,46],[300,36],[420,50],[530,30]].forEach(([x,w],i)=>s+=`<path d="M${x} -10 L${x+w} -10 L${x+w*2.200-40} 320 L${x-70} 320Z" fill="#eafcff" opacity="${[.13,.1,.15,.09,.12][i]}" filter="url(#mist)"/>`);
 for(let i=0;i<16;i++){const x=R()*W;s+=`<path d="M${x.toFixed(0)} ${(5+R()*22).toFixed(0)} q14 -7 28 0 t28 0" stroke="#fff" stroke-width="2" fill="none" opacity=".45" stroke-linecap="round"/>`}
 L.water=s;
 s=`<path d="M0 230 Q40 170 90 196 Q130 140 190 190 Q240 214 300 208 Q360 214 410 184 Q460 130 520 180 Q560 160 600 200 V${H} H0Z" fill="#2f6fa8"/><path d="M0 268 Q60 220 120 244 Q200 262 290 250 Q400 262 470 232 Q540 214 600 246 V${H} H0Z" fill="#3f7fb0"/>`;
 for(let i=0;i<60;i++){const x=R()*W,y=220+R()*60;s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(2+R()*5).toFixed(1)}" fill="${pick(['#5a94c0','#2a6498','#6aa4cc'])}" opacity=".6"/>`}L.rocks=s;
 s=`<path d="M0 300 Q120 276 250 296 Q400 312 600 284 V${H} H0Z" fill="#f2dba6"/><path d="M0 332 Q180 314 340 334 Q470 346 600 324 V${H} H0Z" fill="#e8ca8a"/>`;
 for(let i=0;i<90;i++){const x=R()*W,y=304+R()*66;s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.8+R()*1.600).toFixed(1)}" fill="${pick(['#cfa860','#fff3cf','#d9b670'])}"/>`}
 s+=`<g transform="translate(248 340) rotate(-12)"><path d="M0 -15 L4.500 -4.500 L15 -4 L7 3 L10 14 L0 8 L-10 14 L-7 3 L-15 -4 L-4.500 -4.500Z" fill="#f08a4a" stroke="#f08a4a" stroke-width="5" stroke-linejoin="round"/>${[[0,-10],[8,-2],[6,8],[-6,8],[-8,-2],[0,0]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.500" fill="#ffd0a0"/>`).join('')}</g><g transform="translate(372 350)"><path d="M0 9 Q-17 7 -17 -4 Q-14 -13 -8 -9 Q-4 -16 0 -12 Q4 -16 8 -9 Q14 -13 17 -4 Q17 7 0 9Z" fill="#f7b9c8"/><path d="M0 8 V-10 M0 8 L-8 -8 M0 8 L8 -8 M0 8 L-14 -3 M0 8 L14 -3" stroke="#d98aa0" stroke-width="1.300"/></g>`;
 L.sand=s;
 s='';[[60,322,92,'#f06a86','#ffb0c0'],[118,340,66,'#f59a4a','#ffd09a'],[186,322,54,'#b07fe0','#dcc0fa'],[446,330,70,'#f5c04a','#ffe7a0'],[506,322,98,'#ef6a5a','#ffb5a6'],[566,338,68,'#c77fdc','#ecc6f8']].forEach(a=>s+=coral(...a));
 [[24,346,20,'#f7a04a'],[150,356,17,'#ef7f9c'],[416,356,18,'#8f7fe0'],[584,360,20,'#f7c04a']].forEach(([x,y,r,c])=>{s+=`<path d="M${x-r} ${y} a${r} ${r*.9} 0 0 1 ${2*r} 0Z" fill="${c}"/>`;for(let i=0;i<3;i++)s+=`<path d="M${x-r*.7+i*r*.5} ${y-2} q${r*.15} ${-r*.5} ${r*.4} ${-r*.35}" stroke="#fff" stroke-width="1.500" fill="none" opacity=".6" stroke-linecap="round"/>`});
 L.coral=s;
 s='';[[12,330,130],[34,334,96],[214,318,88],[230,322,64],[330,314,58],[346,318,84],[540,316,120],[590,320,140]].forEach(([x,y,h],i)=>{const c=['#3fa06a','#5abf7a','#2f8a5e'][i%3];s+=`<path d="M${x-5} ${y} C${x-20} ${y-h*.3} ${x+14} ${y-h*.5} ${x-3} ${y-h*.75} Q${x-9} ${y-h*.9} ${x+4} ${y-h} Q${x+12} ${y-h*.84} ${x+7} ${y-h*.7} C${x+24} ${y-h*.45} ${x-8} ${y-h*.3} ${x+6} ${y}Z" fill="${c}"/><path d="M${x} ${y-4} C${x-12} ${y-h*.3} ${x+18} ${y-h*.5} ${x+2} ${y-h*.85}" stroke="#a8e6b0" stroke-width="1.500" fill="none" opacity=".6"/>`});L.weed=s;
 s=fishy(150,120,1.150,'#f58a3c','#e06a20')+fishy(208,152,.8,'#f58a3c','#e06a20')+fishy(430,92,1.250,'#f5d04a','#e0a82a',1)+fishy(372,140,.9,'#f07fa0','#d95a80',1)+fishy(520,164,.75,'#8f7fe8','#6a5ac8',1);
 s+=`<g transform="translate(296 214)"><path d="M-30 10 q-16 6 -20 18 q14 2 24 -8 M28 12 q14 6 16 18 q-12 2 -22 -8 M-22 -8 q-18 -8 -28 0 q6 10 24 12" fill="#8fc47a"/><path d="M34 0 Q42 -14 54 -10 Q62 -4 56 6 Q48 12 34 8Z" fill="#8fc47a"/><circle cx="51" cy="-3" r="2.400" fill="#1d1410"/><path d="M52 4 q3 0 4 -2" stroke="#1d1410" stroke-width="1.200" fill="none"/><path d="M-32 8 Q-30 -24 4 -24 Q36 -22 38 8 Q4 20 -32 8Z" fill="#4f8f5a"/><path d="M-10 -14 l12 -4 11 6 -2 12 -14 3 -10 -7z M-24 -4 l11 3 M13 -12 l12 -2 M11 0 l14 5 M-3 3 l-3 9" stroke="#2f6a3e" stroke-width="2.400" fill="#69a86a" stroke-linejoin="round"/></g>`;
 [[92,90],[104,66],[96,46],[470,60],[482,36],[330,176],[340,152],[333,130],[556,120],[565,98]].forEach(([x,y],i)=>s+=`<circle cx="${x}" cy="${y}" r="${[6,4,3,5,3.500,5,3.500,2.500,4.500,3][i]}" fill="#eafcff" opacity=".5" stroke="#fff" stroke-width="1.200"/>`);
 L.fish=s;
 return {L,order:[['water','Blue water','#36a8d0'],['rocks','Deep rocks','#2f6fa8'],['sand','Sea floor','#f2dba6'],['weed','Seaweed','#3fa06a'],['coral','Coral garden','#f06a86'],['fish','Fish and turtle','#f58a3c']]}}
// 9: campfire under the stars (Shadow)
function scene9(){sd=83;const L={};
 let s=gradD('a9',[[0,'#0e1030'],[.5,'#2a2a62'],[.8,'#5c4580'],[1,'#8a5a86']])+`<rect width="${W}" height="${H}" fill="url(#a9)"/>`;L.sky=s;
 s=`<path d="M-20 170 Q150 60 330 90 T640 10" stroke="#cfc0ff" stroke-width="58" fill="none" opacity=".2" filter="url(#mist)"/>`;
 for(let i=0;i<210;i++){const x=R()*W,y=R()*H*.56,r=R()*1.300+.3;s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="${pick(['#fff','#fff','#ffe9b0','#cfe0ff'])}" opacity="${(.45+R()*.55).toFixed(2)}"/>`}
 for(const [x,y,r] of [[80,60,7],[206,96,5],[330,38,7],[520,120,6],[410,86,4.500]])s+=`<path d="M${x} ${y-r} Q${x+r*.150} ${y-r*.150} ${x+r} ${y} Q${x+r*.150} ${y+r*.150} ${x} ${y+r} Q${x-r*.150} ${y+r*.150} ${x-r} ${y} Q${x-r*.150} ${y-r*.150} ${x} ${y-r}Z" fill="#fff6cf"/>`;
 s+=`<path d="M176 34 L128 62" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".7"/><circle cx="127" cy="63" r="3" fill="#fff"/>${halo('h9',490,62,100,'#fff2c8',.45)}<path d="M496 34 a30 30 0 1 0 20 44 a25 25 0 1 1 -20 -44z" fill="#fff0c0"/>`;L.stars=s;
 s=`<path d="M0 226 L70 158 L120 196 L196 126 L262 198 L330 160 L396 204 L470 136 L540 196 L600 160 V${H} H0Z" fill="#403a70"/><path d="M0 244 Q120 206 240 230 Q380 206 480 228 Q550 214 600 226 V${H} H0Z" fill="#332f5e"/>`;
 [[196,126],[470,136],[70,158]].forEach(([x,y])=>s+=`<path d="M${x-15} ${y+15} L${x} ${y} L${x+15} ${y+15} q-7 -2 -10 4 q-6 -6 -10 0 q-3 -4 5 -4z" fill="#8a84b8"/>`);
 L.hills=s;
 s='';[[18,286,104],[56,276,78],[92,290,96],[128,276,62],[472,276,66],[508,288,98],[548,276,80],[584,290,112]].forEach(([x,y,h])=>s+=pine(x,y,h,pick(['#1f3a3a','#264844','#1b3234']),0));L.pines=s;
 s=`<path d="M0 276 Q160 256 300 268 Q450 256 600 274 V${H} H0Z" fill="#2f4a3a"/><path d="M0 312 Q200 290 340 304 Q480 294 600 310 V${H} H0Z" fill="#3a5a44"/>`;
 for(let i=0;i<90;i++){const x=R()*W,y=282+R()*86;s+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)} l-2 -7 M${x.toFixed(1)} ${y.toFixed(1)} l1 -8 M${x.toFixed(1)} ${y.toFixed(1)} l4 -6" stroke="${pick(['#5a8060','#4a6e52','#6a9068'])}" stroke-width="1.300" stroke-linecap="round"/>`}
 s+=`<path d="M112 326 L178 218 L252 326Z" fill="#e07a4a"/><path d="M178 218 L252 326 L276 306 L200 212Z" fill="#b8552f"/><path d="M178 226 L156 326 H200Z" fill="#5a2a20"/><path d="M178 226 L156 326 L142 326Z M178 226 L200 326 L214 326Z" fill="#f5a878"/><path d="M178 268 L166 326 H190Z" fill="#ffc86a" opacity=".55" filter="url(#glow2)"/><path d="M178 220 v-12 M112 326 l-14 8 M276 306 l14 8" stroke="#e8d6b0" stroke-width="2.400" stroke-linecap="round"/><path d="M178 207 l18 5 -18 6z" fill="#f2c14e"/>`;
 L.camp=s;
 s=`${halo('h9b',390,324,210,'#ffb04a',.6,58)}${halo('h9c',390,280,120,'#ffae4a',.6)}`;
 s+=`<g><rect x="284" y="312" width="58" height="17" rx="8" fill="#8a5a38" transform="rotate(-7 313 320)"/><ellipse cx="341" cy="317" rx="5.500" ry="8.500" fill="#e0b884"/><path d="M341 312 a3 5 0 1 0 .1 0" stroke="#a87a48" fill="none"/><rect x="442" y="310" width="62" height="17" rx="8" fill="#8a5a38" transform="rotate(8 473 318)"/><ellipse cx="444" cy="315" rx="5.500" ry="8.500" fill="#e0b884"/></g>`;
 for(let i=0;i<11;i++){const a=i/11*6.283;s+=`<ellipse cx="${(390+Math.cos(a)*38).toFixed(1)}" cy="${(330+Math.sin(a)*11).toFixed(1)}" rx="8" ry="6" fill="${pick(['#8f8a94','#a39ea8','#78737e'])}"/>`}
 s+=`<path d="M364 330 L414 316 M416 330 L366 316" stroke="#6b4028" stroke-width="9" stroke-linecap="round"/><path d="M390 326 C360 326 356 300 370 284 C372 294 378 294 379 288 C376 268 388 258 392 242 C400 258 412 266 410 284 C413 288 417 284 417 278 C430 300 420 326 390 326Z" fill="#f0662f"/><path d="M390 326 C370 326 368 306 379 296 C381 303 386 301 386 294 C386 282 392 276 393 268 C399 280 407 288 405 298 C413 312 406 326 390 326Z" fill="#ffab3d"/><path d="M390 326 C379 325 379 313 387 305 C390 311 394 304 393 298 C402 308 402 325 390 326Z" fill="#ffe99a"/>`;
 [[372,232],[404,222],[388,206],[420,240],[360,212],[398,186]].forEach(([x,y],i)=>s+=`<circle cx="${x}" cy="${y}" r="${[2,1.700,1.500,1.800,1.300,1.200][i]}" fill="#ffc45a"/>`);
 s+=`<path d="M456 306 L418 282" stroke="#a87a4a" stroke-width="2.600" stroke-linecap="round"/><rect x="408" y="272" width="13" height="11" rx="4" fill="#fff6e8" transform="rotate(32 414 278)"/>`;
 L.fire=s;
 return {L,order:[['sky','Night sky','#2a2a62'],['stars','Moon and stars','#fff0c0'],['hills','Quiet mountains','#403a70'],['pines','Dark pines','#264844'],['camp','Meadow and tent','#e07a4a'],['fire','Campfire','#f0662f']]}}
// 10: spring flower meadow (Lily)
function scene10(){sd=97;const L={};
 let s=gradD('a10',[[0,'#7cc4ee'],[.6,'#c8ebf6'],[1,'#fdf3da']])+`<rect width="${W}" height="${H}" fill="url(#a10)"/>${halo('h10',500,70,130,'#fff8d0',.95)}<circle cx="500" cy="70" r="30" fill="#ffe27a"/><circle cx="500" cy="70" r="22" fill="#fff0ae"/>`;
 [[110,60,100],[300,44,84],[390,104,64],[210,112,58]].forEach(([x,y,w])=>s+=`<g fill="#fff" opacity=".92"><ellipse cx="${x}" cy="${y}" rx="${w*.6}" ry="11"/><ellipse cx="${x-w*.2}" cy="${y-10}" rx="${w*.24}" ry="14"/><ellipse cx="${x+w*.12}" cy="${y-13}" rx="${w*.26}" ry="17"/></g>`);L.sky=s;
 s=`<path d="M0 204 Q90 150 190 184 Q300 136 400 180 Q500 146 600 176 V${H} H0Z" fill="#9fd08c"/><path d="M0 232 Q140 190 280 214 Q430 184 600 214 V${H} H0Z" fill="#84c070"/>`;
 [[60,192],[84,186],[330,170],[356,170],[540,170]].forEach(([x,y])=>s+=`<ellipse cx="${x}" cy="${y-9}" rx="13" ry="12" fill="#5f9f5a"/><path d="M${x} ${y} v8" stroke="#7a5a3a" stroke-width="3"/>`);
 s+=`<g transform="translate(236 168)"><path d="M-15 38 L-9 -8 H9 L15 38Z" fill="#fffaf0"/><path d="M3 -8 H9 L15 38 H6Z" fill="#e6dccb"/><path d="M-12 -7 Q0 -26 12 -7Z" fill="#d9604a"/><path d="M-4 38 v-12 q4 -5 8 0 v12z" fill="#8a5a38"/><g stroke="#8a6a4a" stroke-width="2">${[20,110,200,290].map(a=>`<g transform="translate(0 -9) rotate(${a})"><path d="M0 0 H36"/><path d="M8 1 H35 V10 H8Z" fill="#fff" stroke-width="1.200"/></g>`).join('')}</g><circle cy="-9" r="3" fill="#8a6a4a"/></g>`;L.hills=s;
 s=`<path d="M0 262 Q150 232 300 250 Q460 232 600 254 V${H} H0Z" fill="#74b65e"/><path d="M250 ${H} C262 336 330 326 316 296 C304 274 350 264 344 246 L352 246 C362 266 324 276 338 296 C360 328 330 340 340 ${H}Z" fill="#8ed0ee"/><path d="M272 ${H} C282 342 336 326 324 298 M300 ${H} C306 346 346 330 332 302" stroke="#fff" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>`;
 for(let i=0;i<140;i++){const x=R()*W,y=262+R()*106;if(Math.abs(x-318)<40)continue;s+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)} l-2.500 -8 M${x.toFixed(1)} ${y.toFixed(1)} l.500 -10 M${x.toFixed(1)} ${y.toFixed(1)} l4 -7" stroke="${pick(['#5a9a48','#8fd078','#4f8c40'])}" stroke-width="1.500" stroke-linecap="round"/>`}
 s+=`<path d="M286 322 Q316 300 352 318" stroke="#a87848" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M286 308 Q316 286 352 304 M290 320 v-13 M306 311 v-12 M324 308 v-13 M342 313 v-12" stroke="#c4935e" stroke-width="3" fill="none" stroke-linecap="round"/>`;L.meadow=s;
 const bl=['#f7a8c0','#fbc4d4','#f08aaa','#ffe0ea'];s=leafTree(92,298,1.700,bl,'#7a5240',1.150)+leafTree(548,286,1.250,bl,'#7a5240',1.150);
 for(let i=0;i<46;i++){const x=R()<.6?R()*220:440+R()*160,y=190+R()*160;s+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="3.200" ry="1.900" fill="${pick(bl)}" transform="rotate(${(R()*180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`}L.trees=s;
 s='';const tulip=(x,y,k,c,d)=>`<path d="M${x} ${y} q${2*k} ${-14*k} 0 ${-26*k}" stroke="#4f8c40" stroke-width="${2.600*k}" fill="none"/><path d="M${x} ${y-2*k} q${-11*k} ${-5*k} ${-10*k} ${-17*k} q${8*k} ${4*k} ${10*k} ${13*k} q${3*k} ${-9*k} ${11*k} ${-11*k} q0 ${11*k} ${-11*k} ${15*k}z" fill="#5a9a48"/><path d="M${x-8*k} ${y-38*k} q${4*k} ${2*k} ${4*k} ${5*k} l${4*k} ${-8*k} l${4*k} ${8*k} q0 ${-3*k} ${4*k} ${-5*k} q${3*k} ${15*k} ${-8*k} ${16*k} q${-11*k} ${-1*k} ${-8*k} ${-16*k}z" fill="${c}"/><path d="M${x} ${y-41*k} q${-4*k} ${10*k} 0 ${18*k}" stroke="${d}" stroke-width="${1.200*k}" fill="none"/>`;
 const daisy=(x,y,k,c='#fff')=>`<path d="M${x} ${y} v${-17*k}" stroke="#4f8c40" stroke-width="${2*k}"/>${[0,45,90,135,180,225,270,315].map(a=>`<ellipse cx="${x}" cy="${y-24*k}" rx="${2.500*k}" ry="${5*k}" fill="${c}" transform="rotate(${a} ${x} ${y-18.500*k})"/>`).join('')}<circle cx="${x}" cy="${y-18.500*k}" r="${3.300*k}" fill="#f7c43c"/>`;
 const fl=[];for(let i=0;i<74;i++){const x=R()*W,y=286+R()*84;if(Math.abs(x-312)<46)continue;fl.push([x,y])}fl.sort((a,b)=>a[1]-b[1]);
 for(const [x,y] of fl){const k=.5+(y-286)/110;s+=R()<.55?tulip(+x.toFixed(1),+y.toFixed(1),k,...pick([['#ef5a78','#b8324e'],['#f7a43c','#cf7a18'],['#b88ae8','#8a5ac0'],['#ff8fb0','#d95a84'],['#fbd84a','#d9a820']])):daisy(+x.toFixed(1),+y.toFixed(1),k,pick(['#fff','#fff','#ffe3ee','#dff0ff']))}L.flowers=s;
 const bf=(x,y,k,r,c,d)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M0 0 Q-15 -18 -19 -5 Q-18 6 0 3Z M0 0 Q15 -18 19 -5 Q18 6 0 3Z" fill="${c}"/><path d="M0 3 Q-12 7 -10 14 Q-3 15 0 5Z M0 3 Q12 7 10 14 Q3 15 0 5Z" fill="${d}"/><circle cx="-10" cy="-4" r="2.500" fill="#fff" opacity=".8"/><circle cx="10" cy="-4" r="2.500" fill="#fff" opacity=".8"/><ellipse cy="3" rx="1.700" ry="7" fill="#3a2a3a"/><path d="M-1 -3 q-2 -6 -6 -7 M1 -3 q2 -6 6 -7" stroke="#3a2a3a" stroke-width="1.100" fill="none" stroke-linecap="round"/></g>`;
 const bee=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="-3" cy="-9" rx="5" ry="8" fill="#eaf6ff" stroke="#b8d4e6" transform="rotate(-24 -3 -9)"/><ellipse cx="5" cy="-9" rx="5" ry="8" fill="#eaf6ff" stroke="#b8d4e6" transform="rotate(18 5 -9)"/><ellipse rx="12" ry="8" fill="#f7c93c"/><path d="M-3 -7.500 v15 M4 -7 v14" stroke="#3a2a20" stroke-width="3.400"/><circle cx="-8" cy="-1.500" r="1.400" fill="#1d1410"/></g>`;
 s=bf(196,226,1.050,-14,'#8a7ae8','#c4b8fa')+bf(420,208,.9,16,'#f58a4a','#ffd08a')+bf(270,128,.7,8,'#ef6a90','#ffc0d2')+bf(468,262,.75,-20,'#5ab4e0','#bfe6f8')+bee(380,262,.9)+bee(160,322,.8);
 s+=`<path d="M392 258 q18 -14 30 0 t26 -6" stroke="#8a7a5a" stroke-width="1.500" stroke-dasharray="2 5" fill="none" stroke-linecap="round" opacity=".8"/>`;L.fly=s;
 return {L,order:[['sky','Spring sky','#7cc4ee'],['hills','Green hills','#84c070'],['meadow','Meadow and stream','#74b65e'],['trees','Pink blossom trees','#f7a8c0'],['flowers','Flowers','#ef5a78'],['fly','Butterflies and bees','#8a7ae8']]}}
const SC={1:{t:'Night over the olive terraces',f:scene1},2:{t:'Lemon harbor at sunset',f:scene2},3:{t:'Morning in the village square',f:scene3},4:{t:'Sunflower farm at noon',f:scene4},5:{t:'Snowy night in Madzeria',f:scene5},6:{t:'Mountain pass at sunrise',f:scene6},7:{t:'Treehouse in the autumn woods',f:scene7},8:{t:'Coral reef under the sea',f:scene8},9:{t:'Campfire under the stars',f:scene9},10:{t:'Spring flower meadow',f:scene10}};
function art(n,done,w=334){const {L,order}=SC[n].f();let g='';order.forEach(([k],i)=>{g+=done.includes(i)?`<g>${L[k]}</g>`:`<g filter="url(#gray)">${L[k]}</g>`});
 return `<svg width="${w}" height="${(w*H/W).toFixed(1)}" viewBox="0 0 ${W} ${H}" style="display:block;border-radius:14px;max-width:100%;height:auto">${g}<rect width="${W}" height="${H}" fill="#fff" filter="url(#grain)"/></svg>`}
return {SC,art,W,H};
})();

  // ---------- small art helpers ----------
  const coin = (n = 22) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#e0a92e"/><circle cx="12" cy="12" r="8.6" fill="#f2c14e"/><text x="12" y="16.3" text-anchor="middle" font-family="Lora,serif" font-weight="700" font-size="12" fill="#8f6512">t</text></svg>`;
  const PIPS = { 1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[7, 7], [12, 12], [17, 17]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]], 5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]], 6: [[7, 6], [17, 6], [7, 12], [17, 12], [7, 18], [17, 18]] };
  const die = (n, sz = 26) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24"><rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="#fff" stroke="#e3d6c0" stroke-width="1.6"/>${PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.1" fill="${n === 1 ? '#c4502f' : '#2a2418'}"/>`).join('')}</svg>`;
  const egg = (sz = 170, crack = 0) => `<svg width="${sz}" height="${sz * 1.2}" viewBox="0 0 100 120"><ellipse cx="50" cy="114" rx="30" ry="5" fill="#0002"/><path d="M50 6 C78 6 90 52 90 74 C90 98 72 112 50 112 C28 112 10 98 10 74 C10 52 22 6 50 6Z" fill="#fff8ee" stroke="#ead9bd" stroke-width="3"/><circle cx="34" cy="50" r="7" fill="#f7c6cf"/><circle cx="64" cy="38" r="5" fill="#bfdcef"/><circle cx="66" cy="78" r="8" fill="#cfe3a8"/><circle cx="32" cy="88" r="5" fill="#f2c14e"/><path d="M14 64 Q30 56 50 64 T86 62" stroke="#f2c14e" stroke-width="4" fill="none"/>${crack > 0 ? '<path d="M38 30 L46 42 L40 50 L50 58 L46 66" stroke="#8a7b62" stroke-width="2.4" fill="none" stroke-linejoin="round"/>' : ''}${crack > 1 ? '<path d="M62 52 L56 60 L64 66 L58 74" stroke="#8a7b62" stroke-width="2.4" fill="none"/>' : ''}</svg>`;
  const spark = (x, y, c = '#f2c14e', r = 10) => `<svg style="position:absolute;left:${x}px;top:${y}px" width="${r * 2}" height="${r * 2}" viewBox="-10 -10 20 20"><path d="M0-10 Q1.5-1.5 10 0 Q1.5 1.5 0 10 Q-1.5 1.5-10 0 Q-1.5-1.5 0-10Z" fill="${c}"/></svg>`;
  function palSVG(id, face = 'happy', sz = 120, extra) {
    const o = S.owned[id] || {}, wear = extra || o.wear || {}, acc = [], opt = {};
    for (const a of Object.values(wear)) { if (!a) continue; if (a === 'bow') opt.bow = '#c4502f'; else if (a === 'scarf') opt.scarf = '#7d8f3a'; else acc.push(a); }
    opt.acc = acc; return ART.plush(ART.P[artOf(id)], face, sz, opt);
  }
  const silhouette = (sz = 90) => `<svg width="${sz}" height="${sz}" viewBox="-14 -6 148 138"><path d="M60 10 C92 10 110 40 112 74 C114 104 96 122 60 122 C24 122 6 104 8 74 C10 40 28 10 60 10Z" fill="#ddd2bf"/><text x="60" y="84" text-anchor="middle" font-family="Poppins" font-weight="800" font-size="40" fill="#b9ab94">?</text></svg>`;
  const picCache = {};
  const picture = (n, k, w = 334) => picCache[n + '|' + k + '|' + w] ||= PIX.art(n, [...Array(k).keys()], w);
  const picOrder = n => PIX.SC[n].f().order;
  const showoff = () => S.showoff && S.owned[S.showoff] ? S.showoff : Object.keys(S.owned)[0] || null;

  // ---------- kids.txt (Learning's Lessons with Dada) ----------
  let LESSONS = [];
  let lessonsReady = null;
  const loadLessons = () => lessonsReady ||= (async () => { try { const r = await fetch('kids.txt', { cache: 'no-cache' }); if (r.ok) LESSONS = parse(await r.text()); } catch {} return LESSONS; })();
  function parse(txt) {
    const out = []; let L = null;
    for (const raw of txt.split(/\r?\n/)) {
      const line = raw.trim(); if (!line || line.startsWith('# ')) continue;
      const h = line.match(/^##\s*Kids\s*·\s*Lesson\s*(\d+)\s*·\s*(.+)$/i);
      if (h) { L = { n: +h[1], title: h[2].trim(), words: [], story: [], act: [], notes: [] }; out.push(L); continue; }
      if (!L) continue;
      const m = line.match(/^(word|story|act|note):\s*(.*)$/i); if (!m) continue;
      const parts = m[2].split('|').map(s => s.trim());
      if (m[1] === 'word') L.words.push({ form: parts[0], meaning: parts[1] || '', pic: (parts[2] || '').replace(/^pic:\s*/i, '') });
      else if (m[1] === 'story') L.story.push({ t: parts[0], en: parts[1] || '' });
      else if (m[1] === 'act') L.act.push({ kind: (parts[0] || 'do').toLowerCase(), word: parts[1] || '', say: parts[2] || '' });
      else L.notes.push(m[2]);
    }
    return out;
  }
  const wordObj = form => (WL.find(form) || [])[0] || null;
  const hasVoice = form => { const w = wordObj(form); return !!(w && window.AUDIO && AUDIO.has && AUDIO.has('w:' + w.id)); };
  const hear = form => { const w = wordObj(form); if (w && window.AUDIO) AUDIO.play('w:' + w.id); else toast('No recording yet for ' + form); };
  async function picFill(el, form, meaning) {
    let p = null; const w = wordObj(form);
    try { if (w && window.PICS) p = await PICS.picFor(w); } catch {}
    if (!p && window.PICS) { const e = PICS.emojiFor({ meaning }); if (e) p = { kind: 'emoji', src: e }; }
    const MORE = { mom: '👩', dad: '👨', child: '👧', drink: '🥤', eat: '😋', food: '🍽️', eye: '👁️', nose: '👃', mouth: '👄', wash: '🧼', bed: '🛏️', sleep: '😴', bird: '🐦' };
    if (!p) p = { kind: 'emoji', src: MORE[meaning.toLowerCase()] || '🖼️' };
    if (el) el.innerHTML = p.kind === 'img' ? `<img src="${p.src}" alt="">` : p.src;
  }


  // ---------- words: the app's own word levels (Known = the Hadzia strength level, same as everywhere else) ----------
  const lvl = f => { const id = wordObj(f)?.id; try { return id ? WL.wordLevel(NAME, id) : null; } catch { return null; } };
  const known = f => ['known', 'solid'].includes(lvl(f));
  const lessonDone = n => !!S.lessons[n]?.done;
  const nextLesson = () => LESSONS.find(L => !lessonDone(L.n)) || null;
  const artOf = id => { const o = S.owned[id]; const sk = o?.skin && PALS[id].skins.find(x => x[0] === o.skin); return sk ? sk[2] : PALS[id].art; };
  const skinPrice = (pid, k) => cfg().prices['skin.' + pid + '.' + k] ?? cfg().skin;

  // ---------- 🔒 games open until the next Lesson with Dada is due (lesson days in the control panel; default Tue · Thu · Sat) ----------
  const dow = d => new Date(d + 'T12:00:00').getDay();
  function lastLessonDay(d = today()) { const ds = cfg().lessonDays || []; for (let i = 0; i < 7; i++) { const x = addDays(d, -i); if (ds.includes(dow(x))) return x; } return null; }
  function nextLessonDay(d = today()) { const ds = cfg().lessonDays || []; for (let i = 1; i <= 7; i++) { const x = addDays(d, i); if (ds.includes(dow(x))) return x; } return null; }
  const lessonDates = s => [...(s.lessonLog || []).map(x => x.d), ...Object.values(s.lessons || {}).map(x => x.d || (x.done ? WL.day(new Date(x.done)) : ''))];
  function status(name) {   // for the Learn home and Workshop: is a lesson due, are games open?
    const s = name === NAME ? S : peek(name), d = today(), ld = lastLessonDay(d);
    const next = LESSONS.find(L => !s.lessons[L.n]?.done) || null;
    const doneSince = ld && lessonDates(s).some(x => x && x >= ld);
    const due = !!(LESSONS.length && next && ld && !doneSince);
    return { next, due, open: !due || s.gamesOpen === d, opened: s.gamesOpen === d, nextDay: nextLessonDay(d), doneToday: lessonDates(s).includes(d), all: LESSONS.length, done: LESSONS.filter(L => s.lessons[L.n]?.done).length };
  }
  const DOWN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayName = d => d === today() ? 'today' : d === addDays(today(), 1) ? 'tomorrow' : DOWN[dow(d)];

  const dayList = (from, to) => { const out = []; for (let d = from; d <= to && out.length < 62; d = addDays(d, 1)) out.push(d); return out; };
  function learned(name) {   // what a grown-up did on a day, from every synced device (grownSync pays from it, the audit checks against it)
    const act = WL.activity(name, true), raw = WL.activityRaw(name); let done = []; try { done = WL.usage(name).done || []; } catch {}
    return { dayPts: d => Object.values(act[d] || {}).reduce((s, v) => s + v, 0), storiesOn: d => raw[d]?.read || 0,
      lessonsOn: d => done.filter(x => WL.day(new Date(x.t)) === d).reduce((s, x) => s + (x.k === 'lesson' || x.k === 'extra' ? 1 : x.k === 'stop' ? .5 : 0), 0) | 0 };
  }
  function grownSync() {
    if (!GROWN) return [];
    // every lesson, story, goal and word has its own line id, so it pays once, on whichever device sees it first
    const c = cfg(), got = [], { lessonsOn, storiesOn, dayPts } = learned(NAME);
    const pay = (id, d, label, r, co) => { const rr = Math.max(0, Math.min(r, c.gCap - capUsed(d)));
      if (!tx('learn', { id, d, c: co, r: rr, n: label, m: c.gCap })) return; if (rr) day(d).rE.lesson += rr; if (rr < r) day(d).capHit = 1; if (co) day(d).cE += co; if (rr || co) got.push(label); };
    const knownNow = []; try { for (const [id, s] of WL.strength(NAME)) if (s.level === 'known' || s.level === 'solid') knownNow.push(id); } catch {}
    if (!S.gKnownInit) { S.gKnown = {}; for (const id of knownNow) S.gKnown[id] = S.start; S.gKnownInit = 1; }   // words already known at opt-in don't pay
    const from = addDays(today(), -30), paid = (d, k) => S.led?.[d]?.[k] || 0;
    for (const d of dayList(S.start > from ? S.start : from, today())) {
      const g = WL.goal(NAME);
      for (let n = paid(d, 'lesson') + 1, N = lessonsOn(d); n <= N; n++) pay(`g|${d}|lesson|${n}`, d, 'Finished a lesson', c.gLesson, c.gcLesson);
      for (let n = paid(d, 'story') + 1, N = storiesOn(d); n <= N; n++) pay(`g|${d}|story|${n}`, d, 'Read a story', c.gStory, 0);
      if (!paid(d, 'goal') && dayPts(d) >= g) pay(`g|${d}|goal`, d, 'Hit the daily goal', c.gGoal, c.gcGoal);
    }
    for (const id of knownNow) if (!S.gKnown[id]) { S.gKnown[id] = today(); pay('g|known|' + id, today(), `${WL.words().find(x => x.id === id)?.word || 'A word'} became Known`, c.gKnown, 0); }
    const wk = WL.weekDays()[0];
    if (!S.wkPaid?.[wk] && WL.weekCount(NAME) >= WL.weekGoal(NAME)) pay('g|week|' + wk, today(), 'Hit the weekly goal', 0, c.gcWeek);
    save(false); return got;
  }

  // ---------- 🧑‍🍼 Lesson with Dada ----------
  let run = null;   // { L, step, i, marks }
  const STEPS = ['Meet', 'Story', 'Act it', 'Check'];
  const stepBar = n => `<div class="steps">${STEPS.map((t, i) => `<div class="${i < n ? 'dn' : i === n ? 'on' : ''}"><i></i>${t}</div>`).join('')}</div>`;
  const dadbar = `<div style="background:#3a3122;color:#fff;font:600 12px Poppins,system-ui;padding:6px 16px">🧑‍🍼 Do this together · Dada reads, she answers</div>`;
  function lesson(n) {
    const L = LESSONS.find(x => x.n === +n); if (!L) return LESSONS.length ? go('#lessons') : loadLessons().then(() => LESSONS.find(x => x.n === +n) ? lesson(n) : paint(`${head('Lesson with Dada', '#home')}<div class="pcard muted">Lessons are loading. Check the internet and try again.</div>`, false));
    if (!run || run.L !== L) run = { L, step: 'start', i: 0, marks: {} };
    const r = run, words = L.words, hi = t => { let s = esc(t); for (const w of words) s = s.replace(new RegExp(`(^|[^\\p{L}])(${esc(w.form).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?=$|[^\\p{L}])`, 'giu'), '$1<b class="phl">$2</b>'); return s; };
    const nav = (back, next, label = 'Next →') => `<div class="row" style="margin:0 16px;gap:10px">${back ? `<button class="pbig pghost" style="margin:0;flex:1" id="bk">← Back</button>` : ''}<button class="pbig" style="margin:0;flex:2" id="nx">${label}</button></div>`;
    let html = '';
    if (r.step === 'start') {
      html = `${dadbar}${head('Lesson with Dada', '#home')}
        <div class="pcard" style="text-align:center;background:linear-gradient(#fbe6dc,#fffdf8)"><div class="kick">Lesson ${L.n}</div><div style="font-size:24px;font-weight:800;margin:4px 0">${esc(L.title)}</div>
          <div class="row" style="justify-content:center;gap:14px;font-size:50px;margin:8px 0">${words.map((w, i) => `<span data-pic="${i}"></span>`).join('')}</div><div class="muted">${words.length} new words · about 10 minutes · sit together${lessonDone(L.n) ? ' · done before, fine to do again' : ''}</div></div>
        <div class="pcard"><b>How it goes</b>${[['👀', 'Meet the words', 'picture + word, say it together'], ['📖', 'Little story', 'the words in a short story'], ['🤸', 'Act it out', 'find it, point at it, or act it'], ['✅', 'Check', 'one try each, you tap ✅ or Not yet']].map(([e, a, b]) => `<div class="row" style="margin-top:8px"><span style="font-size:24px">${e}</span><div><b style="font-size:14px">${a}</b><div class="muted">${b}</div></div></div>`).join('')}</div>
        ${L.notes.length ? `<div class="pcard note"><div class="kick" style="color:#a8741a">For Dada</div><div style="margin-top:4px">${L.notes.map(esc).join('<br>')}</div></div>` : ''}
        <div class="pcard note"><div class="row">${die(5, 26)}<div class="grow"><b>Finishing gives ${cfg().rLesson} rolls</b><div class="muted">and its words come back in her games</div></div></div></div>
        <button class="pbig" id="nx">Start</button>`;
    } else if (r.step === 'meet') {
      const w = words[r.i];
      html = `${dadbar}${head('Meet the words', '#home')}${stepBar(0)}
        <div class="lmeet"><div class="pcard lpic"><div class="bigpic" data-pic="${r.i}"></div></div>
          <div class="lwd"><div class="muted">Word ${r.i + 1} of ${words.length}</div><div class="lword">${esc(w.form)}</div><div class="lmean">${esc(w.meaning)}</div>
          <button class="pchip ${hasVoice(w.form) ? 'on' : ''}" id="say">🔊 Hear it</button></div></div>
        <div class="pcard note"><div class="kick" style="color:#a8741a">Dada says</div><div style="margin-top:4px">Point at the picture. Say <b class="lword">${esc(w.form)}</b>, then she says it back. Twice is enough!</div></div>
        <div class="row" style="margin:0 16px 14px;gap:8px">${words.map((_, i) => `<div style="flex:1;height:8px;border-radius:5px;background:${i <= r.i ? 'var(--accent)' : 'var(--line)'}"></div>`).join('')}</div>
        ${nav(true, true, r.i < words.length - 1 ? 'Next word →' : 'Story time →')}`;
    } else if (r.step === 'story') {
      const s = L.story[r.i];
      html = `${dadbar}${head('Little story', '#home')}${stepBar(1)}
        <div class="pcard" style="padding:0;overflow:hidden"><div style="height:200px;background:linear-gradient(#cde9f2,#e8f4dc);display:flex;align-items:center;justify-content:center;gap:10px;position:relative">
          ${showoff() ? palSVG(showoff(), 'happy', 120) : ''}<span style="font-size:70px" data-pic="${Math.max(0, words.findIndex(w => s.t.toLowerCase().includes(w.form.toLowerCase())))}"></span><div style="position:absolute;left:0;right:0;bottom:0;height:34px;background:#a9c97a"></div></div>
          <div style="padding:16px"><div class="lword" style="font-size:26px;line-height:1.5">${hi(s.t)}</div><div class="muted" style="font-size:15px;margin-top:6px">${esc(s.en)}</div></div></div>
        <div class="muted" style="margin:0 16px 12px;text-align:center">Line ${r.i + 1} of ${L.story.length} · read it slowly, point at the pictures</div>
        ${nav(true, true, r.i < L.story.length - 1 ? 'Next line →' : 'Act it out →')}`;
    } else if (r.step === 'act') {
      const a = L.act[r.i], IC = { find: '🔎', point: '👉', do: '🤸' }, wi = words.findIndex(w => w.form === a.word);
      html = `${dadbar}${head('Act it out!', '#home')}${stepBar(2)}
        <div class="pcard" style="text-align:center;background:linear-gradient(#e7ecd2,#fffdf8);padding:20px 14px"><div style="font-size:70px">${IC[a.kind] || '🤸'}</div>
          <div class="lword" style="font-size:36px;color:var(--accent)">${esc(a.word)}</div><div style="font-size:22px;font-weight:800;margin-top:6px">${esc(a.say)}</div>
          ${wi >= 0 ? `<div style="font-size:54px;margin-top:6px" data-pic="${wi}"></div>` : ''}</div>
        <div class="muted" style="margin:0 16px 12px;text-align:center">Moving and saying the word helps it stick. Silly is good. (${r.i + 1} of ${L.act.length})</div>
        ${nav(true, true, r.i < L.act.length - 1 ? 'Next →' : 'Time to check →')}`;
    } else if (r.step === 'check') {
      const w = words[r.i];
      html = `${dadbar}${head('Check', '#home')}${stepBar(3)}
        <div class="pcard" style="text-align:center"><div class="muted">Point to the picture and ask: what's this?</div><div class="bigpic" data-pic="${r.i}"></div>
          <details style="background:var(--bg);border-radius:14px;padding:8px;margin-top:6px"><summary class="muted">Answer (for Dada)</summary><div class="lword" style="font-size:28px">${esc(w.form)}</div><div class="muted">${esc(w.meaning)}</div></details></div>
        <div class="muted" style="margin:0 16px 10px;text-align:center">One try. Did she say it?</div>
        <div class="row" style="margin:0 16px;gap:10px"><button class="pbig ol" style="margin:0;flex:1" id="yes">✅ Yes!</button><button class="pbig pghost" style="margin:0;flex:1" id="no">Not yet</button></div>
        <div class="pcard" style="margin-top:14px">${words.map((x, i) => `<div class="row" style="margin-top:${i ? 6 : 0}px"><span style="font-size:20px">${r.marks[x.form] === true ? '✅' : r.marks[x.form] === false ? '🔁' : '⏳'}</span><b class="grow lword">${esc(x.form)}</b><span class="muted">${r.marks[x.form] === true ? 'yes' : r.marks[x.form] === false ? 'not yet' : i === r.i ? 'now' : 'next'}</span></div>`).join('')}</div>
        <div class="muted" style="margin:0 16px">"Not yet" is fine. The word comes back in her games.</div>`;
    } else if (r.step === 'done') {
      html = `<div style="min-height:calc(100vh - 140px);background:radial-gradient(circle at 50% 30%,#fff,#fbe6dc 55%,#f6c3ac);text-align:center;position:relative;padding-top:50px">${spark(50, 90)}${spark(310, 130, '#fff', 12)}${spark(320, 360, '#c4502f', 8)}
        <div style="font-weight:800;font-size:28px">Lesson done!</div><div class="muted">You and Dada learned ${words.length} words</div>
        <div class="row" style="justify-content:center;gap:10px;margin:24px 0;flex-wrap:wrap">${words.map((w, i) => `<div style="background:#fff;border-radius:18px;padding:8px 10px;border:2px solid var(--line);box-shadow:0 4px 0 var(--line)"><div style="font-size:42px" data-pic="${i}"></div><div style="font-size:12px;font-weight:700">${r.marks[w.form] ? '✅' : '🔁'} ${esc(w.form)}</div></div>`).join('')}</div>
        <div class="row" style="justify-content:center"><div class="stat" style="font-size:20px;padding:8px 16px 8px 8px">${die(5, 30)} +${r.got ?? 0} roll${r.got === 1 ? '' : 's'}</div></div>
        ${r.knownNew?.length ? `<div class="muted" style="margin-top:10px">⭐ Now known: ${r.knownNew.map(esc).join(', ')}</div>` : ''}
        <div style="padding:30px 0 10px"><a class="pbig sun" href="#board">${die(4, 24)} Go roll!</a><a class="pbig pghost" href="#home">Home</a></div></div>`;
    }
    paint(`<div data-les="${r.step}">${html}</div>`, false);
    document.querySelectorAll('[data-pic]').forEach(el => { const w = words[+el.dataset.pic]; if (w) picFill(el, w.form, w.meaning); });
    const say = $('#say'); if (say) say.onclick = () => hear(words[r.i].form);
    const next = { start: () => { r.step = 'meet'; r.i = 0; }, meet: () => r.i < words.length - 1 ? r.i++ : (r.step = L.story.length ? 'story' : 'act', r.i = 0),
      story: () => r.i < L.story.length - 1 ? r.i++ : (r.step = 'act', r.i = 0), act: () => r.i < L.act.length - 1 ? r.i++ : (r.step = 'check', r.i = 0) };
    const prev = { meet: () => r.i ? r.i-- : (r.step = 'start'), story: () => r.i ? r.i-- : (r.step = 'meet', r.i = words.length - 1), act: () => r.i ? r.i-- : (r.step = 'story', r.i = Math.max(0, L.story.length - 1)) };
    if ($('#nx')) $('#nx').onclick = () => { next[r.step](); lesson(n); };
    if ($('#bk')) $('#bk').onclick = () => { prev[r.step](); lesson(n); };
    const mark = ok => { const w = words[r.i]; r.marks[w.form] = ok; if (r.i < words.length - 1) { r.i++; lesson(n); } else finish(L); };
    if ($('#yes')) $('#yes').onclick = () => mark(true);
    if ($('#no')) $('#no').onclick = () => mark(false);
    if (r.step === 'meet' && hasVoice(words[r.i].form)) setTimeout(() => hear(words[r.i].form), 350);
  }


  // ---------- screen: everything paints inside the mounted root; links are mapped to the page's own hashes ----------
  let ROOT = null, OPTS = {}, CONTENT = null;
  const TABS = [['board', '🎲', 'Board'], ['room', '🏆', 'My pals'], ['shop', '🛍️', 'Shop'], ['picture', '🖼️', 'Picture']];
  const mapHref = h => {
    if (!h || h[0] !== '#') return h;
    const p = h.slice(1);
    if (OPTS.map) { const m = OPTS.map(p); if (m != null) return m; }
    return (OPTS.base || '#') + p;
  };
  const go = h => { const t = mapHref(h); if (location.hash === t) route(PATH); else location.hash = t; };
  const bal = () => `<span class="stat">${coin()} ${S.coins}</span><span class="stat">${die(5, 22)} ${S.rolls}</span>`;
  const head = (t, back, right = '') => `<div class="ptop">${back ? `<a class="pback" href="${back}">←</a>` : ''}<h1>${t}</h1>${right}</div>`;
  function paint(html, tab) {
    if (!ROOT) return;
    document.querySelectorAll('.tp-sheet').forEach(e => e.remove());
    const sub = tab && TABS.some(t => t[0] === tab) ? `<div class="ptabs psub">${TABS.map(([k, ic, l]) => `<a class="pchip ${k === tab ? 'on' : ''}" href="#${k}">${ic} ${l}</a>`).join('')}</div>` : '';
    ROOT.innerHTML = `<div class="tp in${OPTS.kids ? ' kidsp' : ''}">${sub}${html}</div>`;
    ROOT.querySelectorAll('a[href^="#"]').forEach(a => a.setAttribute('href', mapHref(a.getAttribute('href'))));
    if (OPTS.after) OPTS.after(tab);
    scrollTo(0, 0);
  }
  function sheet(html) {
    const dim = document.createElement('div'), sh = document.createElement('div'); dim.className = 'tp pdm tp-sheet'; sh.className = 'tp psh tp-sheet';
    sh.innerHTML = `<div style="width:40px;height:5px;border-radius:3px;background:var(--line);margin:0 auto 10px"></div>` + html;
    document.body.append(dim, sh); const close = () => { dim.remove(); sh.remove(); }; dim.onclick = close; return { sh, close };
  }

  // ---------- specials: earned by learning that pal's word ----------
  function goalOf(pid, kind) {
    const w = PALS[pid].word;
    if (GROWN) { const lv = lvl(w), need = kind === 'first3' ? ['known', 'solid'] : ['solid'];
      return { done: need.includes(lv), text: `Get <b>${esc(w)}</b> to ${kind === 'first3' ? 'Known' : 'Solid'} in your words`, prog: lv ? WL.LEVEL_LABEL[lv] : 'not met' }; }
    if (kind === 'first3') { const id = wordObj(w)?.id, r = id ? (WL.wordStats(NAME)[id]?.r || 0) : 0, n = Math.min(3, r); return { done: n >= 3, text: `Say <b>${esc(w)}</b> right on the first try 3 times`, prog: `${n}/3` }; }
    const ok = LESSONS.some(L => lessonDone(L.n) && L.words.some(x => x.form === w));
    return { done: ok, text: `Finish a Lesson with Dada that uses <b>${esc(w)}</b>`, prog: ok ? '✓' : '' };
  }
  function checkSpecials(quiet) {
    for (const pid of Object.keys(S.owned)) for (const [a, kind] of PALS[pid]?.special || []) {   // only pals they have: next week's pal keeps its surprise
      if (S.unlocked[a] || !goalOf(pid, kind).done) continue;
      S.unlocked[a] = Date.now(); tx('star', { id: 'star|' + a, n: `${nameOf(a)} for ${PALS[pid].name}` }); save();
      if (!quiet) setTimeout(() => { toast(`⭐ Special unlocked: ${nameOf(a)} for ${PALS[pid].name}!`); WL.celebrate(); }, 900);
    }
  }

  // ---------- Lesson with Dada: finishing ----------
  let QUIET = false;
  function finish(L) {
    const r = run, d = today(), before = new Set(L.words.filter(w => known(w.form)).map(w => w.form));
    QUIET = true;
    try { for (const w of L.words) { const id = wordObj(w.form)?.id; if (id) WL.wordResult(NAME, id, !!r.marks[w.form], 'dada'); } } finally { QUIET = false; }
    const knownNew = L.words.filter(w => !before.has(w.form) && known(w.form)).map(w => w.form);
    const prev = S.lessons[L.n]; S.lessons[L.n] = { done: Date.now(), d, marks: r.marks, times: (prev?.times || 0) + 1 };
    S.lessonLog = [...(S.lessonLog || []), { n: L.n, d }].slice(-200); day().lessons++; save();
    r.got = earn(cfg().rLesson, 'Lesson with Dada'); addPts(L.words.length + Object.values(r.marks).filter(Boolean).length + 3);
    if (knownNew.length) r.got += earn(knownNew.length * cfg().rKnown, `${knownNew.length} word${knownNew.length > 1 ? 's' : ''} known`, 'known');
    r.knownNew = knownNew; r.step = 'done'; WL.celebrate(); checkSpecials(); lesson(L.n);
    document.dispatchEvent(new CustomEvent('talpals:lesson', { detail: { name: NAME, n: L.n } }));
  }
  function lessonsList() {
    const st = status(NAME);
    paint(`${head('Lessons with Dada', '#home')}
      <div class="pcard note"><b>${st.due ? '🧑‍🍼 A lesson is due today' : st.next ? `Next lesson ${dayName(st.nextDay || today())}` : 'All lessons done 🎉'}</b><div class="muted">Lesson days: ${(cfg().lessonDays || []).map(x => DOWN[x]).join(' · ') || 'none'}. Games stay open until the next one is due.</div></div>
      ${LESSONS.map(L => `<a class="pcard" href="#lesson/${L.n}"><div class="row"><div style="font-size:28px">${lessonDone(L.n) ? '✅' : '🧑‍🍼'}</div><div class="grow"><b>Lesson ${L.n} · ${esc(L.title)}</b><div class="muted">${L.words.map(w => `<span class="lword">${esc(w.form)}</span>${known(w.form) ? ' ⭐' : ''}`).join(' · ')}</div></div><span>›</span></div></a>`).join('') || '<div class="pcard muted">No lessons yet.</div>'}
      <div class="muted" style="margin:0 16px 16px">⭐ = known</div>`, false);
  }

  // ---------- 🏆 my pals + 👗 dress up + 🎨 looks ----------
  function room() {
    const rel = released(), own = rel.filter(p => S.owned[p]), miss = rel.filter(p => !S.owned[p]);
    const sz = rel.length > 3 ? (rel.length > 4 ? 64 : 74) : 96;   // more pals: smaller, and the shelf wraps
    const pals = [...own.map(p => `<a href="#pal/${p}" style="text-decoration:none;color:inherit;text-align:center">${palSVG(p, 'happy', sz)}<div style="font-size:12px;font-weight:700">${PALS[p].name}${showoff() === p ? ' ⭐' : ''}</div></a>`), ...miss.map(() => `<div style="text-align:center">${silhouette(sz - 10)}<div class="muted" style="font-size:11px">?</div></div>`)];
    const done = Object.keys(S.pics).filter(n => S.pics[n] === 6);
    const kw = [...new Set(LESSONS.flatMap(L => L.words.map(w => w.form)).concat(released().map(p => PALS[p].word)))].filter(known);
    paint(`${head('My pals', '', `<span class="stat">${coin()} ${S.coins}</span>`)}
      <div class="ptabs" style="margin-top:-4px"><span class="pchip ${S.cyc.kind === 'rerun' ? 'on' : ''}">${cycLabel()}</span>${S.queued ? '<span class="pchip">🎟️ Rerun next cycle</span>' : S.tickets ? `<a class="pchip on" href="#ticket" style="text-decoration:none">🎟️ ${S.tickets} rerun ticket${S.tickets > 1 ? 's' : ''}</a>` : ''}</div>
      <div style="margin:0 16px 12px;border-radius:24px;background:linear-gradient(#f9e9d2 0 72%,#e4c58f 72%);border:2px solid var(--line);padding:10px 8px 14px">
        <div class="pshelf">${pals.join('') || `<div style="text-align:center;padding:6px">${egg(70)}<div class="muted">Roll on the board to find your first pal!</div></div>`}</div>
        <div class="row" style="justify-content:center;gap:10px;flex-wrap:wrap">${done.map(n => `<div style="padding:5px;background:#8a5a2b;border-radius:6px;box-shadow:inset 0 0 0 3px #b07a3f">${picture(n, 6, 130)}</div>`).join('') || '<div class="muted" style="padding:14px">Finished pictures hang here.</div>'}</div></div>
      ${miss.length ? `<div class="pcard"><div class="row"><b class="grow">❓ ${miss.length} pal${miss.length > 1 ? 's' : ''} still to find</b><span class="muted">${miss.some(p => S.cyc.pals.includes(p)) ? (S.week === 2 ? 'next pal space: guaranteed' : own.some(p => S.cyc.pals.includes(p)) ? 'comes next week' : 'one hatches this week') : 'come back in a rerun'}</span></div></div>` : ''}
      ${OPTS.roomExtra ? OPTS.roomExtra() : ''}
      <a class="pcard" href="#record" style="color:inherit;text-decoration:none"><div class="row"><span style="font-size:30px">📒</span><div class="grow"><b>Record</b><div class="muted">every coin, roll and pal, day by day</div></div><span>›</span></div></a>
      <div class="pcard"><div class="kick">Board stickers</div><div style="font-size:28px;margin-top:6px;letter-spacing:4px">${S.stickers.join('') || '<span class="muted" style="font-size:13px;letter-spacing:0">Surprise spaces give stickers.</span>'}</div></div>
      <div class="pcard"><div class="kick">Words I know ⭐</div><div style="margin-top:6px">${kw.map(w => `<span class="pchip lword" style="margin:0 4px 4px 0">${esc(w)}</span>`).join('') || '<span class="muted">Keep playing: words become known.</span>'}</div></div>
      ${GROWN && !cfg().gTreats ? '' : `<div class="pcard"><div class="kick">🧾 Treats I got</div><div class="muted" style="margin-top:4px">${S.treats.filter(t => t.st === 'yes').map(t => `${esc(TREATS.find(x => x[0] === t.id)?.[2] || t.id)} · ${new Date(t.t).toLocaleDateString()}`).join('<br>') || 'None yet.'}</div></div>`}`, 'room');
  }
  let slotTab = 'head';
  function itemsFor(pid) {   // [id, kind: shop|special|basic]
    return [...PALS[pid].shop.map(a => [a, 'shop']), ...PALS[pid].special.map(([a]) => [a, 'special']), ...Object.keys(BASICS).map(a => [a, 'basic'])];
  }
  const ownsItem = (pid, a) => (S.owned[pid]?.items || []).includes(a) || (PALS[pid].special.some(([x]) => x === a) && S.unlocked[a]);
  function palPage(pid) {
    const o = S.owned[pid]; if (!o) return go('#room');
    const p = PALS[pid], wear = o.wear ||= {}, slots = ['head', 'face', 'neck', 'hold', ...(p.skins.length ? ['looks'] : [])];
    if (!slots.includes(slotTab)) slotTab = 'head';
    const iconFor = a => BASICS[a] ? `<div style="font-size:30px;line-height:1.5">${BASICS[a][0]}</div>` : ART.plush(ART.P[artOf(pid)], 'happy', 64, { acc: [a] });
    let grid;
    if (slotTab === 'looks') {
      const looks = [['', 'Normal', p.art], ...p.skins];
      grid = looks.map(([k, n, art]) => { const own = !k || (o.skins || []).includes(k), on = (o.skin || '') === k, price = skinPrice(pid, k);
        return `<button class="item ${on ? 'wear' : own ? 'own' : ''}" data-skin="${k}">${ART.plush(ART.P[art], 'happy', 64)}<b>${esc(n)}</b>
          <div style="margin-top:3px">${on ? '<b style="color:var(--accent)">On</b>' : own ? '<b style="color:var(--good)">✓ Mine</b>' : `<span style="display:inline-flex;align-items:center;gap:2px;font-weight:800">${coin(14)}${price}</span>`}</div></button>`; }).join('');
    } else {
      const list = itemsFor(pid).filter(([a]) => slotOf(a) === slotTab);
      grid = list.map(([a, kind]) => { const own = ownsItem(pid, a), on = wear[slotOf(a)] === a, sp = kind === 'special', g = sp ? goalOf(pid, PALS[pid].special.find(([x]) => x === a)[1]) : null, price = priceOf(a);
        return `<button class="item ${on ? 'wear' : own ? 'own' : sp ? 'lock' : ''}" data-it="${a}" data-k="${kind}">${iconFor(a)}<b>${esc(nameOf(a))}</b>
          <div style="margin-top:3px">${on ? '<b style="color:var(--accent)">Wearing</b>' : own ? '<b style="color:var(--good)">✓ Mine</b>' : sp ? `<span class="muted" style="font-size:10px">🔒 ${g.text} ${g.prog ? `(${g.prog})` : ''}</span>` : `<span style="display:inline-flex;align-items:center;gap:2px;font-weight:800">${coin(14)}${price}</span>`}</div></button>`; }).join('') || '<div class="muted" style="grid-column:1/-1;padding:10px">Nothing for this spot yet.</div>';
    }
    paint(`${head(`Dress up ${p.name}`, '#room', `<span class="stat">${coin()} ${S.coins}</span>`)}
      <div class="pcard" style="text-align:center;background:linear-gradient(#e6f3e0,#fffdf8);padding:4px">${palSVG(pid, 'happy', 210)}
        <div class="row" style="justify-content:center;gap:8px;margin:-4px 0 8px;flex-wrap:wrap"><span class="lword" style="font-size:20px">${esc(p.word)}</span><span class="muted">${esc(p.meaning)}</span><button class="pchip" id="say">🔊</button><button class="pchip ${showoff() === pid ? 'on' : ''}" id="star">⭐ ${showoff() === pid ? 'Show-off pal' : 'Show off'}</button>${GROWN && WL.setDrawn ? `<button class="pchip ${WL.palKey(NAME) === pid ? 'on' : ''}" id="mypic">🖼️ ${WL.palKey(NAME) === pid ? 'My picture' : 'Use as my picture'}</button>` : ''}</div></div>
      <div class="ptabs">${slots.map(s => `<button class="pchip ${s === slotTab ? 'on' : ''}" data-slot="${s}">${s === 'looks' ? '🎨 Looks' : s[0].toUpperCase() + s.slice(1)}</button>`).join('')}</div>
      <div class="grid3">${grid}</div>
      <div class="muted" style="margin:0 16px 16px">${slotTab === 'looks' ? 'Looks change the colors. They are not accessories.' : `🔒 = special, only for ${p.name}. Earned by learning <span class="lword">${esc(p.word)}</span>.`}</div>`, 'room');
    ROOT.querySelector('#say').onclick = () => hear(p.word);
    if ($('#mypic')) $('#mypic').onclick = () => { WL.setDrawn(NAME, 'pal:' + pid); toast(`${p.name} is your picture now`); palPage(pid); };
    ROOT.querySelector('#star').onclick = () => { S.showoff = pid; save(); toast(`⭐ ${p.name} is your show-off pal`); palPage(pid); };
    ROOT.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => { slotTab = b.dataset.slot; palPage(pid); });
    ROOT.querySelectorAll('[data-skin]').forEach(b => b.onclick = () => {
      const k = b.dataset.skin;
      if (!k || (o.skins || []).includes(k)) { o.skin = k || null; save(); return palPage(pid); }
      const price = skinPrice(pid, k), n = p.skins.find(x => x[0] === k)[1];
      if (S.coins < price) return toast(`Need ${price - S.coins} more coins`);
      if (!confirm(`Buy the ${n} look for ${price} coins?`)) return;
      spend(price, 'acc', { id: `buy|${pid}|look.${k}`, n: `${n} look for ${p.name}` }); (o.skins ||= []).push(k); o.skin = k; save(); WL.celebrate(); palPage(pid);
    });
    ROOT.querySelectorAll('[data-it]').forEach(b => b.onclick = () => {
      const a = b.dataset.it, kind = b.dataset.k, s = slotOf(a);
      if (ownsItem(pid, a)) { wear[s] = wear[s] === a ? null : a; save(); return palPage(pid); }
      if (kind === 'special') return toast('🔒 Keep learning ' + p.word + ' to unlock it');
      const price = priceOf(a);
      if (S.coins < price) return toast(`Need ${price - S.coins} more coins`);
      if (!confirm(`Buy ${nameOf(a)} for ${price} coins?`)) return;
      spend(price, 'acc', { id: `buy|${pid}|${a}`, n: `${nameOf(a)} for ${p.name}` }); (o.items ||= []).push(a); wear[s] = a; save(); WL.celebrate(); palPage(pid);
    });
  }

  // ---------- 📒 the record: what came in, what went out, and when ----------
  const REC = { learn: '📚', roll: '🎲', buy: '🛍️', treat: '🍪', pal: '🐣', star: '⭐', gift: '🎁', pic: '🖼️' };
  const dLong = d => new Date(d + 'T12:00:00').toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  const RFIL = { all: ['All', () => true], inn: ['Coins in', x => x.c > 0], out: ['Spent', x => x.c < 0], rolls: ['Rolls', x => x.k === 'roll' || x.r], pals: ['Pals', x => ['pal', 'star', 'pic', 'buy'].includes(x.k)] };
  const what = x => x.k === 'pal' ? `${x.n} hatched!` : x.k === 'star' ? `Special unlocked: ${x.n}` : x.k === 'pic' ? `Finished the picture “${x.n}”` : x.k === 'buy' ? `Bought ${x.n}` : x.n || x.k;
  const plus = (n, u) => n ? `${n > 0 ? '+' : '−'}${Math.abs(n)}${u}` : '';
  const devName = id => (window.SYNC?.devices?.() || []).find(d => d.id === id)?.label.replace(' (this one)', '') || '';
  const itemsOf = (p, o) => [...(o.items || []).map(a => [`buy|${p}|${a}`, nameOf(a)]), ...(o.skins || []).map(k => [`buy|${p}|look.${k}`, (PALS[p].skins.find(x => x[0] === k)?.[1] || k) + ' look'])];
  // does everything fit together? [[ok | info | bad, words]]
  function audit(name) {
    const s = peek(name), out = [], bad = t => out.push(['bad', t]), info = t => out.push(['info', t]), pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const ver = v => String(v || '').replace(/^v/, '').split('.').reduce((a, x) => a * 1000 + (+x || 0), 0), cur = String(WL.VERSION).split(' ')[0];
    if (window.SYNC?.on?.()) {
      for (const d of SYNC.devices()) { if (d.me || !(d.people || []).includes(name) || Date.now() - new Date(d.updated || 0) > 30 * 864e5) continue;
        if (ver(d.app) < ver(cur)) bad(`<b>${esc(d.label)}</b> has ${d.app ? 'version ' + esc(d.app) : 'an older version of the app'}. Close and reopen the app there.`); }
      const at = SYNC.status()?.at; if (!at || Date.now() - at > 864e5) info('This device has not synced today, so newer moves may be missing here.');
    } else info('Sync is off here, so this only knows what happened on this device.');
    if (!s.base) { info('The record starts when they next open their pals.'); return out; }
    const log = s.log || [], ids = new Set(log.map(x => x.i)), sum = WL.palSum(s), raw = s.base.c + log.reduce((a, x) => a + (x.c || 0), 0), rawR = s.base.r + log.reduce((a, x) => a + (x.r || 0), 0);
    if (sum.coins !== s.coins || sum.rolls !== s.rolls) bad(`The balance says ${s.coins} coins and ${pl(s.rolls, 'roll')}, but the lines add up to ${sum.coins} and ${sum.rolls}. An older version changed it; it corrects itself when they open their pals.`);
    if (raw < 0) bad(`Two devices spent the same coins: ${-raw} more than there were.`);
    if (rawR < 0) bad(`Two devices used the same rolls: ${-rawR} more than there were.`);
    for (const x of log) { if (x.k === 'pal' && !s.owned[x.i.slice(4)]) bad(`${esc(x.n)} hatched on ${dLong(x.d)} but is not in the room.`);
      if (x.k === 'buy') { const [, p, a] = x.i.split('|'), o = s.owned[p]; if (!o || !itemsOf(p, o).some(([i]) => i === x.i)) bad(`${esc(x.n)} was paid for on ${dLong(x.d)} but is missing.`); } }
    for (const [p, o] of Object.entries(s.owned || {})) { if (!PALS[p] || s.base.f || o.got < s.base.t && !ids.has('pal|' + p)) continue;
      if (!ids.has('pal|' + p)) { if (o.got > (log[0]?.t || Infinity)) bad(`${PALS[p].name} is in the room, but no line says when it hatched.`); continue; }
      for (const [i, n] of itemsOf(p, o)) if (!ids.has(i)) bad(`${PALS[p].name} has ${esc(n)}, but no line says it was bought.`); }
    const cap = {}; for (const x of log) if (x.m != null) { const q = cap[x.d] ||= { r: 0, m: 0 }; q.r += x.r || 0; q.m = Math.max(q.m, x.m); }
    for (const [d, q] of Object.entries(cap)) if (q.r > q.m) info(`${dLong(d)}: two devices gave ${q.r} rolls. Only ${q.m} count.`);
    if (isGrown(name)) { const L = learned(name); let n = 0, miss = 0;
      for (const d of dayList(s.base.d > addDays(today(), -30) ? s.base.d : addDays(today(), -30), today())) for (const [k, w, real] of [['lesson', 'lesson', L.lessonsOn(d)], ['story', 'story', L.storiesOn(d)]]) {
        const got = (s.led?.[d]?.[k] || 0) + log.filter(x => x.i.startsWith(`g|${d}|${k}|`)).length; n += got;
        if (got > real) bad(`${dLong(d)}: paid for ${got} × ${w}, but ${real} found in their learning.`); else miss += real - got; }
      if (miss) info(`Lessons and stories finished but not collected yet: ${miss}. They are paid when the board opens.`);
      else if (n && !out.some(x => x[0] === 'bad')) out.push(['ok', `Each of the ${n} lessons and stories paid for matches their learning.`]); }
    return out;
  }
  function auditCard(name) {
    const a = audit(name), b = a.filter(x => x[0] === 'bad').length, s = peek(name);
    return `<div class="pcard" style="border-color:${b ? 'var(--accent)' : 'var(--good)'}"><b style="font-size:16px">${b ? `⚠️ ${b} thing${b > 1 ? 's' : ''} to look at` : s.base ? '✅ Everything adds up' : '⏳ Nothing to check yet'}</b>
      ${a.sort((x, y) => (y[0] === 'bad') - (x[0] === 'bad')).map(([k, t]) => `<div class="row" style="margin-top:8px;flex-wrap:nowrap;align-items:flex-start"><span>${{ bad: '⚠️', info: 'ℹ️', ok: '✅' }[k]}</span><div class="grow" style="font-size:14px">${t}</div></div>`).join('')}</div>`;
  }
  const SRC = [['Learning', x => x.k === 'learn'], ['Board', x => x.k === 'roll'], ['Pictures', x => x.k === 'pic'], ['From Dada', x => x.k === 'gift'], ['Shop', x => x.k === 'buy'], ['Real treats', x => x.k === 'treat']];
  function weeks(s) {   // where the coins and rolls came from: this week and last week
    const m0 = mondayOf(today()), m1 = addDays(m0, -7), log = s.log || [], w0 = log.filter(x => x.d >= m0), w1 = log.filter(x => x.d >= m1 && x.d < m0), c = (l, f) => l.filter(f).reduce((a, x) => a + (x.c || 0), 0);
    const td = (v, b) => `<td style="text-align:right;padding:5px 0;${b ? 'font-weight:800' : ''}">${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}</td>`, n = (l, f) => l.reduce((a, x) => a + f(x), 0);
    const tr = (t, a, b, k) => `<tr style="border-top:1px solid var(--line)"><td style="padding:5px 0;${k ? 'font-weight:800' : ''}">${t}</td>${td(a, k)}${td(b, k)}</tr>`;
    return `<div class="pcard"><div class="kick">Where it comes from</div><table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:6px"><tr class="muted"><td></td><td style="text-align:right">This week</td><td style="text-align:right">Last week</td></tr>
      ${SRC.map(([t, f]) => [t, c(w0, f), c(w1, f)]).filter(x => x[1] || x[2]).map(x => tr(...x)).join('')}${tr('🪙 Change in coins', c(w0, () => true), c(w1, () => true), 1)}
      ${tr('🎲 Rolls earned', n(w0, x => x.k === 'roll' ? 0 : x.r || 0), n(w1, x => x.k === 'roll' ? 0 : x.r || 0))}<tr style="border-top:1px solid var(--line)"><td style="padding:5px 0">🎲 Rolled</td><td style="text-align:right">${w0.filter(x => x.k === 'roll').length}</td><td style="text-align:right">${w1.filter(x => x.k === 'roll').length}</td></tr></table></div>`;
  }
  let rFil = 'all';
  function recordHTML(s, dada) {
    const all = s.log || [], after = new Map(), by = {}, older = s.base ? Object.keys(s.days || {}).filter(d => d < s.base.d).sort().reverse().slice(0, 60) : [];
    { let c = s.base?.c || 0; for (const x of [...all].sort((a, b) => a.t - b.t)) after.set(x, c += x.c || 0); }
    for (const x of all.filter(RFIL[rFil][1])) (by[x.d] ||= []).push(x);
    const pm = (n, u) => n ? `<b style="color:${n > 0 ? 'var(--good)' : 'var(--accent)'};white-space:nowrap">${plus(n, u)}</b>` : '', days = Object.keys(by).sort().reverse();
    const when = x => WL.day(new Date(x.t)) === x.d ? new Date(x.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'counted ' + dLong(WL.day(new Date(x.t)));
    const row = x => { const dv = dada && x.v ? devName(x.v) : ''; return `<div class="row" style="margin-top:8px;flex-wrap:nowrap;align-items:flex-start"><span>${REC[x.k] || '•'}</span><div class="grow"><span style="font-size:14px">${esc(what(x))}</span><div class="muted" style="font-size:11px">${when(x)}${dv ? ' · ' + esc(dv) : ''}${x.m != null && !x.r && !x.c ? ' · daily rolls were full' : ''}</div></div><div style="text-align:right;white-space:nowrap">${pm(x.c, '🪙')} ${pm(x.r, '🎲')}${x.c ? `<div class="muted" style="font-size:11px">${Math.max(0, after.get(x))} coins</div>` : ''}</div></div>`; };
    const sum = (l, f) => l.reduce((a, x) => a + f(x), 0), card = d => { const l = by[d].sort((a, b) => b.t - a.t);
      return `<details class="pcard" ${d === days[0] ? 'open' : ''}><summary><b>${d === today() ? 'Today' : dLong(d)}</b> <span class="muted">· +${sum(l, x => Math.max(0, x.c || 0))} coins${l.some(x => x.c < 0) ? ` · −${-sum(l, x => Math.min(0, x.c || 0))} spent` : ''}${l.some(x => x.k === 'roll') ? ` · ${l.filter(x => x.k === 'roll').length} rolled` : ''}</span></summary>${l.map(row).join('')}</details>`; };
    const ids = new Set(all.map(x => x.i)), pals = Object.entries(s.owned || {}).filter(([p]) => PALS[p]).sort((a, b) => a[1].got - b[1].got), short = t => t ? new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '';
    const cyc = [...(s.history || []), s.cyc].filter(c => c && c.pals?.length).slice(-6).reverse();
    return `<div class="pcard"><div class="row"><b class="grow">Right now</b><span class="stat">${coin()} ${s.coins}</span><span class="stat">${die(5, 22)} ${s.rolls}</span></div></div>
      ${dada ? auditCard(dada) + weeks(s) : ''}
      <details class="pcard" ${dada ? '' : 'open'}><summary><b>🐾 Pals and their things</b></summary>${pals.map(([p, o]) => `<div style="margin-top:8px"><b>${PALS[p].name}</b> <span class="muted">· ${short(o.got)}</span><div class="muted">${[...itemsOf(p, o).map(([i, n]) => { const x = all.find(y => y.i === i); return esc(n) + (x ? ` (${short(x.t)}, ${-x.c} coins)` : ''); }), ...PALS[p].special.filter(([a]) => s.unlocked?.[a]).map(([a]) => `⭐ ${esc(nameOf(a))} (${short(s.unlocked[a])})`)].join(', ') || 'nothing yet'}</div></div>`).join('') || '<div class="muted" style="margin-top:6px">No pals yet.</div>'}
        ${dada && cyc.length ? `<div class="kick" style="margin-top:14px">Two-week packs</div>${cyc.map(c => `<div class="muted" style="margin-top:4px">${dLong(c.start)}: ${c.pals.map(p => (PALS[p]?.name || p) + (s.owned?.[p] ? ' ✅' : ' · not found yet')).join(', ')}${c.kind === 'rerun' ? ' (rerun)' : ''}</div>`).join('')}` : ''}</details>
      <div class="ptabs">${Object.entries(RFIL).map(([k, [t]]) => `<button class="pchip ${k === rFil ? 'on' : ''}" data-rf="${k}">${t}</button>`).join('')}</div>
      ${days.slice(0, 90).map(card).join('') || '<div class="pcard muted">Nothing here yet.</div>'}
      ${older.length ? `<details class="pcard"><summary><b>Before the record</b> <span class="muted">· daily totals only</span></summary>${older.map(d => { const x = s.days[d]; return `<div class="row" style="margin-top:6px;font-size:14px"><span class="grow">${dLong(d)}</span><span class="muted">+${x.cE || 0} coins · −${x.cS || 0} spent · ${x.rU || 0} rolled</span></div>`; }).join('')}<div class="muted" style="margin-top:8px">These come from the old way of saving, so a day may be missing something.</div></details>` : ''}
      <div class="pcard muted">${s.base ? `The record starts ${dLong(s.base.d || today())} with ${s.base.c} coins and ${s.base.r} roll${s.base.r === 1 ? '' : 's'}.` : 'The record starts the next time this player opens their pals.'}</div>
      ${dada ? '<button class="pbig pghost" id="recCopy">📋 Copy this report</button>' : ''}`;
  }
  function reportText(name) {
    const s = peek(name), strip = t => t.replace(/<[^>]+>/g, ''); let c = s.base?.c || 0;
    return [`TalPals report · ${name} · ${new Date().toLocaleString()} · ${WL.VERSION}`, `Now: ${s.coins} coins, ${s.rolls} rolls`, '', 'Check:', ...(audit(name).map(([k, t]) => `${{ bad: '[!]', info: '[i]', ok: '[ok]' }[k]} ${strip(t)}`)), '',
      'Devices:', ...(window.SYNC?.devices?.() || []).map(d => `${d.label}: ${d.app || 'old version'}, synced ${d.updated ? new Date(d.updated).toLocaleString() : 'never'}`), '',
      'Pals:', ...Object.entries(s.owned || {}).filter(([p]) => PALS[p]).map(([p, o]) => `${PALS[p].name} (${o.got ? new Date(o.got).toLocaleString() : '?'}): ${itemsOf(p, o).map(x => x[1]).join(', ') || '-'}`), '',
      `Record from ${s.base?.d || '-'} (${s.base?.c ?? '-'} coins, ${s.base?.r ?? '-'} rolls):`, ...[...(s.log || [])].sort((a, b) => a.t - b.t).map(x => { c += x.c || 0; return [new Date(x.t).toLocaleString(), x.d, what(x), plus(x.c, ' coins'), plus(x.r, ' rolls'), x.c ? '= ' + c : '', x.v ? devName(x.v) : ''].filter(Boolean).join(' · '); }).slice(-400)].join('\n');
  }
  async function copyReport(name) {
    const t = reportText(name); try { await navigator.clipboard.writeText(t); toast('📋 Copied. Paste it anywhere'); }
    catch { const { sh } = sheet('<b>Copy this report</b><textarea class="cin" readonly style="width:100%;height:50vh;margin-top:8px;box-sizing:border-box;font-size:12px"></textarea>'); const a = sh.querySelector('textarea'); a.value = t; a.focus(); a.select(); }
  }
  function record() { paint(`${head('Record', '#room')}${recordHTML(S)}`, 'room'); ROOT.querySelectorAll('[data-rf]').forEach(b => b.onclick = () => { rFil = b.dataset.rf; const y = scrollY; record(); scrollTo(0, y); }); }

  // ---------- 🛍️ shop ----------
  let shopTab = 'pals';
  function shop() {
    const treatsOn = !GROWN || cfg().gTreats; if (!treatsOn) shopTab = 'pals';
    let body = '';
    if (shopTab === 'pals') {
      const own = Object.keys(S.owned);
      body = own.length ? own.map(pid => { const p = PALS[pid]; return `<div class="pcard"><div class="row">${palSVG(pid, 'happy', 64)}<div class="grow"><b>${p.name}'s things</b><div class="muted">${p.shop.filter(a => ownsItem(pid, a)).length} of ${p.shop.length} bought · ${p.special.filter(([a]) => S.unlocked[a]).length} of ${p.special.length} special${p.skins.length ? ` · ${(S.owned[pid].skins || []).length} of ${p.skins.length} looks` : ''}</div></div><a class="pchip on" href="#pal/${pid}">Open</a></div></div>`; }).join('')
        : `<div class="pcard muted">Find a pal on the board first. Their outfits show up here.</div>`;
    } else {
      body = cfg().treats.map(([id, e, n, price]) => { const pend = S.treats.find(t => t.id === id && t.st === 'ask');
        return `<div class="pcard"><div class="row"><div style="font-size:38px">${e}</div><div class="grow"><b style="font-size:16px">${esc(n)}</b><div style="display:flex;align-items:center;gap:3px;font-weight:800">${coin(16)} ${price}</div></div>
          ${pend ? '<span class="pchip" style="background:#fff3cf;border-color:var(--sun)">⏳ Asked</span>' : `<button class="pchip on" data-ask="${esc(id)}">Ask Dada</button>`}</div>${pend ? '<div class="muted" style="margin-top:8px">Dada says yes in Workshop → 🐾 Pals. Coins come off when he says yes.</div>' : ''}</div>`; }).join('')
        + (S.treats.some(t => t.st === 'no' && !t.seen) ? `<div class="pcard note">Dada says maybe later. Your coins are still yours.</div>` : '');
      if (S.treats.some(t => t.st === 'no' && !t.seen)) { S.treats.forEach(t => { if (t.st === 'no') t.seen = 1; }); save(); }
    }
    paint(`${head('Shop', '', `<span class="stat">${coin()} ${S.coins}</span>`)}
      <div class="ptabs"><button class="pchip ${shopTab === 'pals' ? 'on' : ''}" data-t="pals">🎀 For pals</button>${treatsOn ? `<button class="pchip ${shopTab === 'treats' ? 'on' : ''}" data-t="treats">🍪 Real treats</button>` : ''}</div>${body}`, 'shop');
    ROOT.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { shopTab = b.dataset.t; shop(); });
    ROOT.querySelectorAll('[data-ask]').forEach(b => b.onclick = () => { const tr = cfg().treats.find(t => t[0] === b.dataset.ask);
      if (S.coins < tr[3]) return toast(`Need ${tr[3] - S.coins} more coins`);
      S.treats.push({ id: tr[0], st: 'ask', t: Date.now() }); save(); toast('⏳ Asked Dada'); shop(); });
  }

  // ---------- 👩 grown-ups: how you earn (on the board) ----------
  function earnCard() {
    const got = grownSync(); if (got.length) setTimeout(() => toast('🐾 Earned from your learning: ' + got.join(', ')), 400);
    const c = cfg(), led = { r: capUsed(today()) };
    return `<details class="pcard" style="border-color:var(--accent);background:var(--soft)"><summary><b>🐾 How you earn</b> <span class="muted">· rolls today ${led.r} of ${capOf()}</span></summary>
      ${[['📚', 'Finish a lesson', `+${c.gLesson} rolls · +${c.gcLesson} coins`, 'learn.html'], ['🎯', 'Hit your daily goal', `+${c.gGoal} roll · +${c.gcGoal} coins`, 'learn.html'], ['⭐', 'A word becomes Known', `+${c.gKnown} roll`, 'flashcards.html'], ['📖', 'Read a story to the end', `+${c.gStory} roll`, 'reader.html'], ['🏆', 'Hit your weekly goal', `+${c.gcWeek} coins`, 'progress.html']]
        .map(([e, a, b, h]) => `<a class="row" href="${h}" style="margin-top:8px;color:inherit;text-decoration:none"><span style="font-size:22px">${e}</span><div class="grow"><b style="font-size:14px">${a}</b><div class="muted">${b}</div></div><span>›</span></a>`).join('')}
      <div class="muted" style="margin-top:8px">Kids' games and Lessons with Dada don't count for grown-ups.</div></details>`;
  }

  // ---------- 🔁 cycles: two weeks each, a new pack, a ticket rerun, a monthly rerun, or a catch-up rerun ----------
  function nextCycle(start) {
    const c = cfg(); S.history.push(S.cyc);
    const miss = missingPals(), nextNew = PACKS.find(pk => !S.history.some(h => h.pack === pk.id));
    const pick = () => { let pool = miss.filter(p => !S.lastRerun.includes(p)); if (!pool.length) pool = miss; return shuffle([...pool]).slice(0, 2); };
    let kind, pals = [], pack = null;
    if (c.reruns && miss.length && S.queued) { kind = 'ticket'; pals = pick(); S.queued = false; S.qt = Date.now(); }
    else if (c.reruns && c.monthly && miss.length && addDays(S.lastMonthly || start, 28) <= start) { kind = 'monthly'; pals = pick(); S.lastMonthly = start; }
    else if (nextNew) { kind = 'new'; pals = [...nextNew.pals]; pack = nextNew.id; }
    else if (c.reruns && miss.length) { kind = 'catchup'; pals = pick(); }
    else kind = 'wait';
    if (kind !== 'new' && kind !== 'wait' && pals.length === 1 && nextNew) { pals.push(nextNew.pals[0]); pack = nextNew.id; }   // missing only 1: pair it with a new pal
    S.cyc = newCycle(S.history.length + 1, kind === 'new' ? 'new' : kind === 'wait' ? 'wait' : 'rerun', pals, pack, start); S.cyc.why = kind;
    if (S.cyc.kind === 'rerun') S.lastRerun = pals.filter(p => miss.includes(p));
    S.week = 1; S.history = S.history.slice(-60);
  }
  const cycLabel = () => S.cyc.kind === 'wait' ? 'New pals coming soon' : `${S.cyc.kind === 'rerun' ? '🔁 Rerun' : '🆕 New pals'} · week ${S.week}`;

  // ---------- 🎲 board ----------
  const lit = () => S.pity >= cfg().soft;
  const kindAt = i => lit() && i % 2 === 0 ? 'pal' : BOARDF()[i];
  const POS = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1]], GR = 148;
  let busy = false;
  // v2.9.0: the redrawn board. Same 12 spaces, odds and rewards. It is drawn once and then moves in place: the pal hops, tiles press down,
  // a lantern lights on every roll without a pal (the lucky meter), and at 6 it turns to lantern night (= the glowing board).
  const HID = 'aria-hidden="true"';
  const N_EGG = (s, c = '') => `<svg ${HID} class="${c}" viewBox="0 0 60 60" width="${s}" height="${s}"><path d="M6 44 Q30 64 54 44 Q50 60 30 60 Q10 60 6 44Z" fill="#8a5c33"/><g class="egb"><path d="M30 4 C43 4 51 24 51 34 A21 19 0 0 1 9 34 C9 24 17 4 30 4Z" fill="#fff7e6"/><path d="M30 4 C43 4 51 24 51 34 A21 19 0 0 1 30 53 Q46 44 42 26 Q40 12 30 4Z" fill="#e9d6b4" opacity=".7"/><circle cx="21" cy="27" r="5" fill="#ff8a73"/><circle cx="37" cy="21" r="4" fill="#ffc23d"/><circle cx="33" cy="38" r="5.500" fill="#8cc8ff"/><circle cx="19" cy="41" r="3" fill="#b38be0"/></g><path d="M4 45 Q30 58 56 45 Q50 60 30 60 Q10 60 4 45Z" fill="#b07a3f"/><path d="M10 50 l8 4 M24 54 l8 0 M40 53 l8 -4" stroke="#7d5328" stroke-width="2.500" stroke-linecap="round"/></svg>`;
  const N_COIN = (s, c = '') => `<svg ${HID} class="${c}" viewBox="0 0 60 60" width="${s}" height="${s}"><circle cx="30" cy="33" r="25" fill="#b87908"/><circle cx="30" cy="28" r="25" fill="#ffe08a"/><circle cx="30" cy="28" r="19" fill="#ffc23d"/><path d="M22 21h16M30 21v17" stroke="#a86c00" stroke-width="5.500" stroke-linecap="round"/><path d="M13 20 a19 19 0 0 1 10 -10" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`;
  const N_GIFT = (s, c = '') => `<svg ${HID} class="${c}" viewBox="0 0 60 60" width="${s}" height="${s}"><rect x="9" y="27" width="42" height="29" rx="5" fill="#ff8fb0"/><rect x="25" y="27" width="10" height="29" fill="#fff"/><g class="lid"><rect x="5" y="18" width="50" height="13" rx="5" fill="#e86a92"/><rect x="25" y="18" width="10" height="13" fill="#fff"/><path d="M30 18 C18 2 8 10 18 18Z M30 18 C42 2 52 10 42 18Z" fill="#ffc23d"/></g></svg>`;
  const N_DIE = (s, c = '') => `<svg ${HID} class="${c}" viewBox="0 0 60 60" width="${s}" height="${s}"><rect x="7" y="9" width="46" height="47" rx="12" fill="#cfc6e4"/><rect x="7" y="4" width="46" height="46" rx="12" fill="#fff"/>${[[20, 16], [40, 16], [20, 27], [40, 27], [20, 38], [40, 38]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.500" fill="#4b3fc7"/>`).join('')}</svg>`;
  const N_PAW = s => `<svg ${HID} viewBox="0 0 60 60" width="${s}" height="${s}" fill="#d9bf8c"><ellipse cx="30" cy="40" rx="14" ry="12"/><ellipse cx="12" cy="27" rx="5.5" ry="7.5"/><ellipse cx="24" cy="17" rx="5.5" ry="8"/><ellipse cx="37" cy="17" rx="5.5" ry="8"/><ellipse cx="48" cy="27" rx="5.5" ry="7.5"/></svg>`;
  const PIPXY = [[26, 24], [26, 46], [26, 68], [48, 46], [70, 24], [70, 46], [70, 68]], PIPN = { 1: [3], 2: [0, 6], 3: [0, 3, 6], 4: [0, 2, 4, 6], 5: [0, 2, 3, 4, 6], 6: [0, 1, 2, 4, 5, 6] };
  const LANC = ['#ff7a5c', '#ffb82e', '#7fc36a', '#5aa9e6', '#a98be8', '#ff8fb0'];
  const lanN = () => Math.min(6, Math.max(0, Math.floor(S.pity / Math.max(1, cfg().soft) * 6)));   // 6 lanterns, whatever number the control panel uses
  const lanSay = () => { const n = cfg().soft - S.pity; return lit() ? 'Lantern night! Glowing eggs are pals' : n === 1 ? '1 more roll to lantern night!' : `${n} more rolls to lantern night`; };
  const tileFace = (t, i, glow) => `<span class="nf n-${t}${glow ? ' ngl' : ''}" style="--dl:${i * .3}s">${{ pal: N_EGG(70, 'wob1'), coin: N_COIN(64, 'trn'), sur: N_GIFT(66, 'lid1'), again: N_DIE(62), none: N_PAW(58) }[t]}${t === 'none' ? '' : `<b>${{ pal: 'Pal!', coin: '+' + cfg().coin, sur: 'Surprise', again: 'Again' }[t]}</b>`}</span>`;
  function boardArt() {
    const so = showoff(), B = BOARDF();
    return `<svg ${HID} class="nslab" viewBox="0 0 640 650" width="640" height="650"><rect y="20" width="640" height="630" rx="62" fill="#a98352"/><rect width="640" height="630" rx="62" fill="#e9d3a6"/><rect x="14" y="14" width="612" height="602" rx="50" fill="none" stroke="#d3b57c" stroke-width="5" stroke-dasharray="26 14"/><rect x="177" y="172" width="286" height="286" rx="40" fill="#d9bf8c"/><circle cx="320" cy="345" r="92" fill="#f3e4c3"/><circle cx="320" cy="345" r="92" fill="none" stroke="#c9a868" stroke-width="6" stroke-dasharray="16 9"/><path d="M185 192 Q320 262 455 192" stroke="#7d5328" stroke-width="4" fill="none"/></svg>
      ${B.map((t, i) => `<span class="nt" data-i="${i}" style="left:${POS[i][0] * GR}px;top:${POS[i][1] * GR}px">${tileFace(t, i)}${i % 2 === 0 ? tileFace('pal', i, 1) : ''}</span>`).join('')}
      ${LANC.map((c, i) => `<span class="nl" data-l="${i}" style="left:${174 + i * 42.5}px;top:${182 + 26 * Math.sin((i + .5) / 6 * Math.PI)}px;--dl:${i * .25}s"><svg ${HID} viewBox="0 0 32 52" width="32" height="52"><path d="M16 0v8" stroke="#7d5328" stroke-width="3"/><rect x="9" y="7" width="14" height="6" rx="2" fill="#7d5328"/><ellipse cx="16" cy="27" rx="15" ry="16" fill="#fff" stroke="#d9c39b" stroke-width="2"/><rect x="10" y="41" width="12" height="5" rx="2" fill="#7d5328"/><g class="on"><ellipse cx="16" cy="27" rx="25" ry="26" fill="#ffc23d" opacity=".35"/><ellipse cx="16" cy="27" rx="15" ry="16" fill="${c}"/><ellipse cx="16" cy="27" rx="7" ry="10" fill="#fff6c9"/></g></svg></span>`).join('')}
      <span class="nd" id="nd"><svg ${HID} viewBox="0 0 96 100" width="118" height="123"><rect x="6" y="14" width="84" height="82" rx="22" fill="#c9bfe0"/><rect x="6" y="4" width="84" height="84" rx="22" fill="#fff"/>${PIPXY.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8.500" fill="#cf3f2c"/>`).join('')}</svg></span>
      <span id="nfx"></span><span class="ntk" id="tk"><span>${so ? palSVG(so, 'happy', 112) : '<i>⭐</i>'}</span></span><span id="nfx2"></span>`;
  }
  const setDie = n => { const d = $('#nd'); if (d) d.querySelectorAll('circle').forEach((c, i) => c.setAttribute('opacity', PIPN[n].includes(i) ? 1 : 0)); };
  const setTok = () => { const tk = $('#tk'); if (!tk) return; tk.style.left = POS[S.pos][0] * GR + 13 + 'px'; tk.style.top = POS[S.pos][1] * GR - 26 + 'px'; ROOT.querySelectorAll('.nt').forEach((t, i) => t.classList.toggle('dn', i === S.pos)); };
  const nsay = (a, b = '') => { const e = $('#nsay'); if (e) e.innerHTML = `<b>${a}</b>${b ? `<small>${b}</small>` : ''}`; };
  function upd() {   // lanterns, day or night, and the numbers
    const nb = ROOT?.querySelector('.nb'); if (!nb) return;
    nb.classList.toggle('night', lit()); const n = lit() ? 6 : lanN(); nb.querySelectorAll('.nl').forEach((l, i) => l.classList.toggle('lit', i < n));
    const b = $('#roll'); b.disabled = busy || !S.rolls; b.innerHTML = `${N_DIE(46)}<span>${S.rolls ? 'Roll!' : 'No rolls yet'}</span>`;
    nb.querySelectorAll('[data-nc]').forEach(e => e.textContent = S.coins); nb.querySelectorAll('[data-nr]').forEach(e => e.textContent = S.rolls);
    document.dispatchEvent(new Event('talpals:stats'));
  }
  const nbWide = () => !!OPTS.kids && innerWidth >= 900 && innerWidth > innerHeight;
  function board() {
    const w = nbWide(), so = showoff(), box = ROOT.clientWidth || innerWidth, k = w ? Math.min((innerHeight - 214) / 650, innerWidth * .52 / 640) : Math.min((box - 12) / 640, OPTS.kids ? Math.max(.45, (innerHeight - 392) / 650) : .9);
    const sc = o => window.ART.scene(OPTS.kids ? innerWidth : box, OPTS.kids ? innerHeight : 640, { hz: .22, townx: w ? .3 : .75, ...o }), P1 = window.ART.palette('morning'), P2 = window.ART.palette('evening');
    const hill = p => `<svg ${HID} viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 34 Q42 24 100 34 V100 H0Z" fill="${p.h2}"/><path d="M0 70 Q42 62 100 72 V100 H0Z" fill="${p.h3}"/></svg>`;
    const ec = GROWN ? earnCard() : '';   // pays what they earned; the card itself only shows on their own side (the Kids app board fills the screen)
    paint(`${OPTS.kids ? '' : ec}<div class="nb${w ? ' w' : ''}${OPTS.kids ? ' kd' : ''}"><div class="nbg">${sc({ t: 'morning' })}${hill(P1)}<div class="ngt">${sc({ t: 'evening', stars: 1 })}${hill(P2)}</div></div>
      <div class="nleft"><div class="nsay" id="nsay" role="status"></div><div class="npal">${so ? palSVG(so, 'happy', w ? 240 : 130) : N_EGG(w ? 200 : 110, 'wob1')}</div><button class="nroll" id="roll"></button></div>
      <div class="nbox" style="width:${640 * k}px;height:${650 * k}px"><div class="nin" style="transform:scale(${k})">${boardArt()}</div></div>
      ${OPTS.kids ? '' : `<div class="nst"><span>${N_COIN(26)}<b data-nc></b></span><span>${N_DIE(26)}<b data-nr></b></span></div>`}</div>`, 'board');
    const nb = ROOT.querySelector('.nb'); nb.classList.add('still'); setDie(S.lastDie || 5); setTok(); busy = false; upd(); void nb.offsetWidth; requestAnimationFrame(() => nb.classList.remove('still'));
    nsay(S.rolls ? (lit() ? 'Lantern night!' : 'Your turn!') : 'No rolls yet', S.rolls ? lanSay() : OPTS.kids && !GROWN ? 'Do a lesson or play a game!' : 'Learning earns rolls');
    $('#roll').onclick = roll;
  }
  const onBoard = () => ROOT && !!ROOT.querySelector('.nb');
  async function roll() {
    if (busy || !S.rolls) return; busy = true; const who = NAME; S.rollsUsed++; day().rU++;
    let d = 1 + Math.floor(Math.random() * 6);
    if (S.pity >= cfg().hard - 1) { for (let k = 1; k <= 6; k++) if (kindAt((S.pos + k) % 12) === 'pal') { d = k; break; } }   // hard pity: roll N lands on a pal
    // the landing is worked out and saved first, so leaving in the middle never loses it
    const from = S.pos, wasLit = lit(); S.pos = (S.pos + d) % 12; const t = kindAt(S.pos), show = land(t, d); S.lastDie = d; save();
    const nb = ROOT.querySelector('.nb'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; $('#roll').disabled = true; $('#nfx').innerHTML = $('#nfx2').innerHTML = '';
    nb.querySelectorAll('[data-nr]').forEach(e => e.textContent = S.rolls - (t === 'again' ? 1 : 0)); document.querySelectorAll('[data-rolls]').forEach(e => e.textContent = S.rolls - (t === 'again' ? 1 : 0));
    nsay('Rolling…'); const nd = $('#nd'); nd.classList.remove('go'); void nd.offsetWidth; nd.classList.add('go');
    for (let i = 0; i < (calm ? 1 : 7); i++) { setDie(1 + Math.floor(Math.random() * 6)); await wait(100); if (!onBoard()) return busy = false; }
    setDie(d); nsay(`You rolled ${d}!`); await wait(400);
    const to = S.pos;
    for (let k = 1; k <= d; k++) { if (!onBoard() || NAME !== who) return busy = false; S.pos = (from + k) % 12; setTok(); S.pos = to; const tk = $('#tk').firstElementChild; tk.classList.remove('hop1'); void tk.offsetWidth; tk.classList.add('hop1'); await wait(330); }
    await wait(120); if (!onBoard() || NAME !== who) return busy = false;
    const [cx, cy] = POS[S.pos], X = cx * GR + 69, Y = cy * GR + 60, fx = (h, over) => { $(over ? '#nfx2' : '#nfx').innerHTML = `<span class="nat" style="left:${X}px;top:${Y}px">${h}</span>`; };
    if (t === 'coin') fx([0, 1, 2, 3, 4].map(i => `<span class="nfly" style="--x:${(i - 2) * 42}px;--y:${-60 - (i % 2) * 26}px;--z:${(i - 2) * 20}px;animation-delay:${i * .07}s">${N_COIN(50)}</span>`).join(''), 1);
    if (t === 'sur') fx(`<span class="ngift">${N_GIFT(140, 'opn')}</span><span class="nris">${show.st || N_COIN(80)}</span>`, 1);
    if (t === 'again') fx(`<span class="ntoss">${N_DIE(96)}</span>`, 1);
    if (t === 'pal') { $('#nfx2').innerHTML = `<span class="nray"></span><span class="ncrk">${N_EGG(240)}</span>`; nsay('An egg!', show.hatch ? 'Who is inside?' : ''); await wait(calm ? 500 : 1500); if (!onBoard()) return busy = false; $('#nfx2').innerHTML = ''; busy = false; return show.then(); }
    nsay(show.a, S.pity === cfg().soft && !wasLit ? '' : lanSay()); await wait(calm ? 200 : t === 'coin' ? 750 : 1000); if (!onBoard()) return busy = false;
    if (t === 'coin' || t === 'sur') upd(); $('#roll').disabled = true; await wait(calm ? 100 : 450); if (!onBoard()) return busy = false;
    $('#nfx2').innerHTML = ''; busy = false; upd(); if (lit() && !wasLit) { nsay('Lantern night!', 'Glowing eggs are pals!'); WL.celebrate?.(); }
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function land(t, die1) {   // gives the reward and saves it; returns what to show: { a: words } or { then: next screen }
    const line = (n, c = 0, r = 0) => { tx('roll', { c, r: r - 1, n: `Rolled ${die1}: ${n}` }); if (c) day().cE += c; };   // one line per roll
    if (t !== 'pal') S.pity++;
    if (t === 'none') { line('empty space'); return { a: 'A quiet spot. Nothing here.' }; }
    if (t === 'coin') { const c = cfg().coin; line('coins', c); return { a: `+${c} coins!` }; }
    if (t === 'again') { line('free roll', 0, 1); day().rE.again++; return { a: 'A free roll!' }; }
    if (t === 'sur') { if (Math.random() < .5) { const st = STICKERS[Math.floor(Math.random() * STICKERS.length)]; S.stickers.push(st); line('sticker ' + st); return { a: 'A sticker for your room!', st: `<i>${st}</i>` }; }
      const lo = cfg().surMin, hi = Math.max(lo, cfg().surMax), c = lo + Math.floor(Math.random() * (hi - lo + 1)); line('surprise', c); return { a: `Surprise! +${c} coins` }; }
    // a pal space: lucky meter resets, a picture color comes in, maybe a pal hatches
    S.pity = 0; S.landings++; const P0 = curPic(), k = S.pics[P0] || 0, full = !S.cyc.pals.length || k >= 6;
    if (!full) S.pics[P0] = k + 1;
    const pid = toHatch(), wait0 = !pid && !S.cyc.pals.length; line(pid ? 'an egg!' : full ? 'pal space' : 'pal space, +1 picture color', wait0 ? cfg().coin : 0);
    if (pid) return { hatch: 1, then: () => { pendingColor = !full; go('#hatch/' + pid); } };
    if (!full && S.pics[P0] === 6) return { then: finale };
    if (!S.cyc.pals.length) { return { then: () => result(egg(60), 'A pal space!', `New pals are on the way. +${cfg().coin} coins for now.`) }; }
    return { then: () => result(egg(60), full ? 'A pal space!' : '+1 color for your picture!', full ? 'Your picture is already done this week.' : `${S.pics[P0]} of 6 colors`, !full) };
  }
  let pendingColor = false;
  function toHatch() {   // week 1: first pal landing hatches one of the two (egg); week 2: the other is guaranteed
    const pals = S.cyc.pals, missing = pals.filter(p => !S.owned[p]);
    if (!missing.length) return null;
    if (S.week === 1) return missing.length === pals.length ? missing[Math.floor(Math.random() * missing.length)] : null;
    return missing[Math.floor(Math.random() * missing.length)];
  }
  function result(art, title, sub, toPic) {
    const { sh, close } = sheet(`<div style="text-align:center"><div class="ppop" style="margin:4px 0 6px">${art}</div><div style="font-size:22px;font-weight:800">${title}</div>${sub ? `<div class="muted">${sub}</div>` : ''}
      ${toPic ? `<div style="margin:10px auto 0;width:220px">${picture(curPic(), S.pics[curPic()], 220)}</div>` : ''}
      <div class="row" style="margin-top:14px;gap:10px"><button class="pbig pghost" style="margin:0;flex:1" data-c>OK</button>${S.rolls ? `<button class="pbig sun" style="margin:0;flex:1" data-r>${die(3, 20)} Roll again</button>` : ''}</div></div>`);
    sh.querySelector('[data-c]').onclick = () => { close(); board(); };
    const rr = sh.querySelector('[data-r]'); if (rr) rr.onclick = () => { close(); board(); roll(); };
  }

  // ---------- 🥚 hatch ----------
  function hatch(pid) {
    if (!PALS[pid]) return go('#home');
    if (S.owned[pid]) return reveal(pid);
    let taps = 0;
    const draw = () => paint(`<div class="pfull" style="position:relative;min-height:calc(100vh - 40px);background:radial-gradient(circle at 50% 42%,#fff6dd,#f6d9a8 60%,#e8b97a)">
      <div style="font-weight:800;font-size:28px">An egg!</div><div class="muted" style="font-size:15px">Who's inside? Tap it 3 times!</div>
      <div class="egg" id="eg" style="margin-top:36px;transform:rotate(-7deg)">${egg(190, taps)}</div>
      ${spark(60, 260)}${spark(300, 230, '#fff', 8)}${spark(290, 520, '#f7a1b5', 9)}
      <div class="row" style="justify-content:center;margin-top:26px">${[0, 1, 2].map(i => `<div style="width:22px;height:22px;border-radius:50%;background:${i < taps ? 'var(--accent)' : '#fff8'};border:3px solid var(--accent)"></div>`).join('')}</div>
      <div class="pcard" style="margin-top:30px;width:calc(100% - 32px);text-align:left"><div class="kick">This week's pals</div><div class="row" style="margin-top:6px">${S.cyc.pals.map(p => ART.plush(ART.P[PALS[p].art], 'happy', 56)).join('')}<div class="muted grow">One of these is in the egg!</div></div></div></div>`, false);
    draw();
    const bind = () => { $('#eg').onclick = () => { taps++; if (taps >= 3) return open(); draw(); bind(); const e = $('#eg'); e.classList.add('wob'); }; };
    const open = () => { S.owned[pid] = { got: Date.now(), wear: {}, how: 'egg' }; if (!S.showoff) S.showoff = pid; tx('pal', { id: 'pal|' + pid, n: PALS[pid].name }); save(); reveal(pid, true); checkSpecials(); };
    bind();
  }
  function reveal(pid, fresh) {
    const p = PALS[pid];
    paint(`<div class="pfull" style="position:relative;min-height:calc(100vh - 40px);background:radial-gradient(circle at 50% 38%,#fff,#fde6ee 45%,#f6c7d3)">
      ${Array.from({ length: 14 }, (_, i) => `<div style="position:absolute;left:50%;top:44%;width:3px;height:520px;background:linear-gradient(#fff0,#fff9);transform-origin:top;transform:rotate(${i * 25.7}deg)"></div>`).join('')}
      <div style="position:relative;font-weight:800;font-size:30px">It's ${p.name}!</div><div class="muted" style="position:relative">New pal for your room 🎉</div>
      <div class="ppop" style="position:relative;margin-top:10px">${palSVG(pid, 'happy', 240)}</div>
      <div class="pcard" style="position:relative;width:calc(100% - 32px)"><div class="muted">${p.name}'s word</div><div class="lword" style="font-size:34px">${esc(p.word)}</div><div class="muted">${esc(p.meaning)}</div>
        <div class="row" style="justify-content:center;margin-top:8px"><button class="pchip on" id="say">🔊 Hear it</button>${pendingColor ? '<span class="pchip">🖼️ +1 color</span>' : ''}</div></div>
      <a class="pbig" style="position:relative;width:calc(100% - 32px)" href="#room" id="put">Put ${p.name} in my room</a></div>`, false);
    $('#say').onclick = () => hear(p.word);
    if (fresh) { WL.celebrate(); setTimeout(() => hear(p.word), 600); }
    $('#put').onclick = e => { e.preventDefault(); const done = pendingColor && S.pics[curPic()] === 6; pendingColor = false; done ? finale() : go('#room'); };
  }

  // ---------- 🖼️ pictures ----------
  function finale() {
    const P0 = curPic(); if (addCoins(cfg().picBonus, 'pic', { id: `pic|${P0}`, n: PIX.SC[P0]?.t || 'Picture' })) addPts(cfg().raceBonus); save(); WL.celebrate();
    const both = S.cyc.pals.length > 1 && S.cyc.pics.every(x => S.pics[x] === 6) && !S.cyc.ticket; if (both) { S.cyc.ticket = true; S.tickets++; save(); }
    paint(`<div class="pfull" style="position:relative;min-height:calc(100vh - 40px);background:linear-gradient(#3b2f6b,#c4502f 70%,#f2c14e);color:#fff">
      ${Array.from({ length: 22 }, (_, i) => spark((i * 67) % 370, (i * 113) % 700, i % 3 ? '#fff' : '#f2c14e', 4 + i % 6)).join('')}
      <div style="position:relative;font-weight:800;font-size:30px">Picture done!</div><div style="position:relative;opacity:.85">You painted the whole thing 🎉</div>
      <div class="ppop" style="position:relative;margin-top:30px;padding:10px;background:#8a5a2b;border-radius:12px;box-shadow:0 10px 30px #0006,inset 0 0 0 5px #b07a3f">${picture(P0, 6, 310)}</div>
      <div class="row" style="position:relative;justify-content:center;margin-top:30px"><div class="stat" style="font-size:20px;padding:8px 16px 8px 8px;color:var(--ink)">${coin(30)} +${cfg().picBonus}</div><div class="stat" style="font-size:15px;padding:8px 14px;color:var(--ink)">🏁 +${cfg().raceBonus} race points</div></div>
      <a class="pbig sun" style="position:relative;margin-top:30px;width:calc(100% - 32px)" href="${both ? '#ticket/new' : '#room'}">${both ? 'Next →' : 'Hang it in my room'}</a></div>`, false);
  }
  function pictureView() {
    const n = curPic(); if (!n) return paint(`${head("This week's picture", '')}<div class="pcard muted">No picture this week. New pals and pictures are on the way!</div>`, 'picture');
    const k = S.pics[n] || 0, ord = picOrder(n), prev = S.week === 2 ? S.cyc.pics[0] : null;
    paint(`${head("This week's picture", '')}
      <div class="pcard" style="padding:10px"><div class="kick" style="margin-bottom:6px">${esc(PIX.SC[n].t)}</div>${picture(n, k)}
        <div class="row" style="flex-wrap:wrap;gap:5px;margin-top:8px">${ord.map(([, lab, c], i) => `<span class="pchip ${i < k ? '' : 'off'}" style="font-size:11px;padding:3px 9px 3px 4px"><i style="background:${i < k ? c : '#cfc8bb'}"></i>${i + 1} ${esc(lab)}</span>`).join('')}</div></div>
      <div class="pcard"><div class="row"><b class="grow">${k} of 6 colors</b><span class="muted">${6 - k} to go</span></div><div class="pmeter" style="margin-top:8px"><i style="width:${k / 6 * 100}%"></i></div>
        <div class="muted" style="margin-top:8px">Every pal space you land on paints one color back in. Finish it for <b>+${cfg().picBonus}</b> ${coin(14)}!</div></div>
      ${prev && prev !== n ? `<div class="pcard"><div class="kick">Last week</div><div class="row" style="margin-top:8px"><div style="width:120px">${picture(prev, S.pics[prev], 120)}</div><div><b>${S.pics[prev] === 6 ? 'Finished! ✅' : `${S.pics[prev]} of 6 colors`}</b><div class="muted">${S.pics[prev] === 6 ? 'Hangs in your room' : 'Saved. It comes back in a rerun.'}</div></div></div></div>` : ''}`, 'picture');
  }


  function ticket(isNew) {
    const miss = missingPals();
    paint(`<div class="pfull" style="position:relative;min-height:calc(100vh - 40px);background:radial-gradient(circle at 50% 40%,#fffbe8,#fbefc9 50%,#f2c14e)">
      <div style="font-weight:800;font-size:28px">${isNew ? 'Rerun ticket!' : 'My rerun ticket'}</div><div class="muted" style="font-size:15px">${isNew ? 'You finished both pictures 🖼️🖼️' : `You have ${S.tickets}`}</div>
      <div class="ppop" style="margin:34px auto 0;width:290px;height:146px;border-radius:20px;background:repeating-linear-gradient(90deg,#c4502f 0 14px,#d4603f 14px 28px);position:relative;box-shadow:0 10px 0 #8f3418;transform:rotate(-4deg);color:#fff">
        <div style="position:absolute;left:-13px;top:60px;width:26px;height:26px;border-radius:50%;background:#fbefc9"></div><div style="position:absolute;right:-13px;top:60px;width:26px;height:26px;border-radius:50%;background:#fbefc9"></div>
        <div style="padding-top:28px;font-weight:800;font-size:26px">🎟️ RERUN</div><div style="font-size:14px;opacity:.9">2 pals you missed come back</div></div>
      <div class="pcard" style="margin-top:44px;width:calc(100% - 32px)"><div class="kick">${miss.length ? 'Could come back' : 'You have every pal!'}</div><div class="row" style="justify-content:center;gap:20px;margin-top:6px">${miss.slice(0, 4).map(() => silhouette(74)).join('') || palSVG(showoff(), 'happy', 74)}</div>
        <div class="muted">${miss.length ? "It's a surprise who! Egg first, then the other one next week." : 'Keep it. It works when a pal is missing.'}</div></div>
      ${S.queued ? '<div class="pcard note" style="width:calc(100% - 32px)">🎟️ A rerun is already coming next cycle.</div>' : `<button class="pbig sun" style="width:calc(100% - 32px)" id="use" ${S.tickets && miss.length ? '' : 'disabled'}>Use it next cycle</button>`}
      <a class="pbig pghost" style="width:calc(100% - 32px)" href="#room">Save it for later</a></div>`, false);
    const u = $('#use'); if (u) u.onclick = () => { S.tickets--; S.queued = true; S.qt = Date.now(); save(); toast('🎟️ Your rerun starts next cycle'); go('#home'); };
  }


  // ---------- 🧒 kids' games feed the pals: right in a row, words becoming Known, specials ----------
  function onKidWord(p, id, ok, more, wasKnown) {
    if (NAME !== p || GROWN !== isGrown(p)) use(p, false);
    const d = day(), ns = !!more?.ns;
    d.g.r++; ok ? d.g.f++ : ns ? d.g.ns++ : d.g.m++;
    if (ns) { (S.ns ||= {})[id] = (S.ns[id] || 0) + 1; }
    const c = cfg();
    if (ok) { S.streak = (S.streak || 0) + 1; if (S.streak >= c.streakLen) { S.streak = 0; earn(c.rStreak, `${c.streakLen} right in a row`, 'streak'); } } else S.streak = 0;
    let lv = null; try { lv = WL.wordLevel(p, id); } catch {}
    if (!wasKnown && (lv === 'known' || lv === 'solid')) { const w = WL.words().find(x => x.id === id); earn(c.rKnown, `${w ? w.word : 'a word'} is known ⭐`, 'known'); }
    save(); checkSpecials();
  }
  if (!WL.__palsWrapped) {
    WL.__palsWrapped = true;
    const orig = WL.wordResult;
    WL.wordResult = function (p, id, ok, src, more) {
      if (QUIET || src !== 'kids' || !p || !id) return orig.apply(this, arguments);
      let was = null; try { was = WL.wordLevel(p, id); } catch {}
      const out = orig.apply(this, arguments);
      try { onKidWord(p, id, ok, more, was === 'known' || was === 'solid'); } catch (e) { console.warn('pals', e); }
      return out;
    };
  }

  // ---------- 🧔 Workshop → 🐾 Pals: requests, kids insights, players, control panel ----------
  const kidNames = () => { try { return (WL.store.get('wl.kids.players', []) || []).map(p => p.name).filter(Boolean); } catch { return []; } };
  const optedIn = () => Object.keys(ls.get(OPTK, {}).on || {});
  const allPlayers = () => [...kidNames().map(n => [n, isGrown(n)]), ...optedIn().filter(n => !kidNames().includes(n)).map(n => [n, true])];
  function pending() {   // treat requests waiting for Dada (Workshop badge)
    let n = 0; for (const [name] of allPlayers()) n += (peek(name).treats || []).filter(t => t.st === 'ask').length; return n;
  }
  let aTab = 'req', aKid = null, AROOT = null, gWho = null, rWho = null, gC = 0, gR = 0;
  const pct = (a, b) => b ? Math.round(a / b * 100) : null;
  function lastDays(n) { const out = [], d = today(); for (let i = n - 1; i >= 0; i--) out.push(addDays(d, -i)); return out; }
  function admin(root) {
    AROOT = root || AROOT; if (!AROOT) return;
    const kids = kidNames(); if (!kids.includes(aKid)) aKid = kids[0] || null;
    const asks = allPlayers().flatMap(([n, g]) => (peek(n).treats || []).filter(t => t.st === 'ask').map(t => ({ ...t, who: n, g })));
    const tabs = [['req', `🔔 Requests${asks.length ? ` (${asks.length})` : ''}`], ['rec', '📒 Record'], ['eco', '💰 Coins & rolls'], ['words', '📚 Words'], ['les', '🧑‍🍼 Lessons'], ['ppl', '👥 Players'], ['cp', '⚙️ Control panel']];
    const kidPick = ['eco', 'words', 'les'].includes(aTab) && kids.length > 1 ? `<div class="ptabs">${kids.map(n => `<button class="pchip ${n === aKid ? 'on' : ''}" data-kid="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : '';
    if (aKid && ['eco', 'words', 'les'].includes(aTab)) use(aKid, false);
    let body = '';
    if (aTab === 'req') {
      const who = allPlayers(); if (!who.some(([n]) => n === gWho)) gWho = who[0]?.[0] || null;
      body = (who.length ? `<div class="pcard" style="border-color:var(--sun)"><div class="kick">🎁 Reward</div><div class="muted" style="margin:2px 0 6px">For Hadzia spoken outside the app, or anything you want to cheer. Rolls from you don't count toward the daily cap.</div>
        <div class="ptabs" style="margin:0 0 4px;padding:0">${who.map(([n]) => `<button class="pchip ${n === gWho ? 'on' : ''}" data-gw="${esc(n)}">${esc(n)}</button>`).join('')}</div>
        <div class="row" style="margin-top:6px;flex-wrap:nowrap"><b style="width:84px;white-space:nowrap">🪙 Coins</b>${[5, 10, 20].map(n => `<button class="pchip" data-gc="${n}">+${n}</button>`).join('')}<input class="cin" type="number" id="gC" value="${gC}" style="width:62px"></div>
        <div class="row" style="margin-top:6px;flex-wrap:nowrap"><b style="width:84px;white-space:nowrap">🎲 Rolls</b>${[1, 2, 3].map(n => `<button class="pchip" data-gr="${n}">+${n}</button>`).join('')}<input class="cin" type="number" id="gR" value="${gR}" style="width:62px"></div>
        <input class="cin" id="gN" maxlength="80" placeholder="Note she sees (optional), e.g. You said ūfo at dinner!" style="width:100%;margin-top:8px;box-sizing:border-box">
        <button class="pbig sun" id="gGive" style="margin:10px 0 0;width:100%">🎁 Give it</button></div>` : '') + `<div class="pcard"><div class="kick">🔔 Treat requests</div>${asks.map(t => { const tr = cfg().treats.find(x => x[0] === t.id); if (!tr) return '';
          return `<div class="row" style="margin-top:10px;flex-wrap:nowrap"><div style="font-size:34px">${tr[1]}</div><div class="grow"><b>${esc(tr[2])}</b><div class="muted">${esc(t.who)} · ${tr[3]} coins · has ${peek(t.who).coins}</div></div><button class="pchip on" data-yes="${t.t}" data-who="${esc(t.who)}">✅ Yes</button><button class="pchip" data-no="${t.t}" data-who="${esc(t.who)}">Not now</button></div>`; }).join('') || '<div class="muted" style="margin-top:6px">Nothing to approve.</div>'}
        <div class="muted" style="margin-top:8px">"Not now" keeps their coins. They see "Dada says maybe later."</div></div>
        ${kids.map(n => { const st = status(n); return `<div class="pcard"><div class="kick">🎮 ${esc(n)}'s games today</div><div class="row" style="margin-top:6px"><div class="grow muted">${st.open ? (st.opened && st.due ? 'Open (you opened them today)' : 'Open') : 'Locked: a Lesson with Dada is due'}${st.next ? ` · next: Lesson ${st.next.n}` : ' · all lessons done'}</div>${st.open ? '' : `<button class="pchip on" data-open="${esc(n)}">Open without a lesson</button>`}</div></div>`; }).join('')}`;
    } else if (aTab === 'rec') {
      const who = allPlayers(); if (!who.some(([n]) => n === rWho)) rWho = who[0]?.[0] || null;
      body = `<div class="ptabs">${who.map(([n]) => `<button class="pchip ${n === rWho ? 'on' : ''}" data-rw="${esc(n)}">${esc(n)}</button>`).join('')}</div>${rWho ? recordHTML(peek(rWho), rWho) : '<div class="pcard muted">No players yet.</div>'}`;
    } else if (!aKid && !['ppl', 'cp'].includes(aTab)) {
      body = '<div class="pcard muted">No kids players yet. Add one in the Kids app.</div>';
    } else if (aTab === 'eco') {
      const ds = lastDays(7), rec = ds.map(d => S.days[d] || null), sum = k => rec.reduce((a, r) => a + (r ? k(r) : 0), 0);
      const cE = sum(r => r.cE), cS = sum(r => r.cS), acc = sum(r => r.sp.acc), tre = sum(r => r.sp.treat);
      const rE = { lesson: sum(r => r.rE.lesson), known: sum(r => r.rE.known), streak: sum(r => r.rE.streak), again: sum(r => r.rE.again) }, rU = sum(r => r.rU), caps = rec.filter(r => r?.capHit).length;
      const mx = Math.max(10, ...rec.map(r => Math.max(r?.cE || 0, r?.cS || 0)));
      body = `<div class="pcard"><div class="row"><b class="grow">Last 7 days</b><span class="muted">${ds[0].slice(5)} – ${ds[6].slice(5)}</span></div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px;text-align:center">${[['Earned', cE], ['Spent', cS], ['Balance', S.coins]].map(([a, b]) => `<div style="background:var(--bg);border-radius:14px;padding:8px"><div class="muted">${a}</div><b style="font-size:20px">${b}</b></div>`).join('')}</div>
          <svg width="100%" height="130" viewBox="0 0 330 130" style="margin-top:10px">${ds.map((d, i) => { const r = rec[i] || { cE: 0, cS: 0 }, he = r.cE / mx * 95, hs = r.cS / mx * 95;
            return `<rect x="${i * 47 + 6}" y="${105 - he}" width="16" height="${he}" rx="4" fill="#f2c14e"/><rect x="${i * 47 + 24}" y="${105 - hs}" width="16" height="${hs}" rx="4" fill="#c4502f"/><text x="${i * 47 + 23}" y="122" text-anchor="middle" font-size="10" fill="#7a6f5c" font-family="Poppins">${['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][dow(d)]}</text>`; }).join('')}</svg>
          <div class="muted"><span style="color:#d9a53a">■</span> earned · <span style="color:var(--accent)">■</span> spent</div></div>
        <div class="pcard"><b>🎁 From you</b><div class="muted" style="margin-top:4px">Coins ${sum(r => r.gC || 0)} · rolls ${sum(r => r.gR || 0)} this week${(S.gifts || []).length ? '<br>' + S.gifts.slice(-5).reverse().map(g => `${new Date(g.t).toLocaleDateString([], { month: 'short', day: 'numeric' })}: ${[g.c && g.c + ' coins', g.r && g.r + ' rolls'].filter(Boolean).join(' + ')}${g.note ? ' · ' + esc(g.note) : ''}${g.seen ? '' : ' (not seen yet)'}`).join('<br>') : ''}</div></div>
        <div class="pcard"><b>Spent on</b><div class="muted" style="margin-top:4px">Pal stuff and looks ${acc} · Real treats ${tre}</div></div>
        <div class="pcard"><b>Rolls</b><div style="display:flex;height:16px;border-radius:8px;overflow:hidden;margin:8px 0;background:var(--line)">${rE.lesson ? `<i style="flex:${rE.lesson};background:#c4502f"></i>` : ''}${rE.known ? `<i style="flex:${rE.known};background:#6b7a2e"></i>` : ''}${rE.streak ? `<i style="flex:${rE.streak};background:#f2c14e"></i>` : ''}</div>
          <div class="muted" style="line-height:1.6">Earned ${rE.lesson + rE.known + rE.streak}: <span style="color:#c4502f">■</span> lessons ${rE.lesson} · <span style="color:#6b7a2e">■</span> words known ${rE.known} · <span style="color:#d9a53a">■</span> ${cfg().streakLen} in a row ${rE.streak}<br>Board "roll again" ${rE.again} · used ${rU} · saved now ${S.rolls} · daily cap hit ${caps} day${caps === 1 ? '' : 's'}</div></div>
        <div class="pcard"><b>Pals</b><div class="muted" style="margin-top:4px;line-height:1.7">${Object.keys(S.owned).map(p => PALS[p].name).join(', ') || 'none yet'} · pal landings ${S.landings} · lucky meter ${S.pity}/${cfg().soft} · cycle ${S.cyc.n}, ${cycLabel()}</div></div>`;
    } else if (aTab === 'words') {
      let map = new Map(); try { map = WL.strength(aKid); } catch {}
      const ws = [...map.values()].filter(x => x.src && (x.src.kids || x.src.dada)).map(x => ({ x, ns: (S.ns || {})[x.id] || 0, rate: pct(x.r, x.n) }));
      const ds = lastDays(14).filter(d => S.days[d]?.g.r), pts = ds.map(d => pct(S.days[d].g.f, S.days[d].g.r));
      const help = ws.filter(w => w.x.n >= 2 && (w.x.shaky || w.ns >= 2)).sort((a, b) => a.rate - b.rate).slice(0, 8);
      const great = ws.filter(w => ['known', 'solid'].includes(w.x.level) && !w.x.shaky).sort((a, b) => b.x.s - a.x.s);
      const all = ws.reduce((a, w) => [a[0] + w.x.r, a[1] + w.x.n], [0, 0]);
      const X = i => pts.length === 1 ? 165 : 12 + i * (306 / (pts.length - 1));
      body = `<div class="pcard"><div class="row"><b class="grow">Right on the first try</b><b style="color:var(--good)">${pct(all[0], all[1]) ?? '–'}%</b></div>
          ${pts.length ? `<svg width="100%" height="120" viewBox="0 0 330 120" style="margin-top:6px"><polyline fill="none" stroke="#16a36b" stroke-width="3" stroke-linejoin="round" points="${pts.map((p, i) => `${X(i)},${100 - p * .9}`).join(' ')}"/>${pts.map((p, i) => `<circle cx="${X(i)}" cy="${100 - p * .9}" r="4" fill="#16a36b"/>`).join('')}</svg><div class="muted">by game day, last 14 days</div>` : '<div class="muted" style="margin-top:6px">Play some games to see the line.</div>'}</div>
        <div class="pcard"><div class="kick" style="color:var(--accent)">Needs help</div>${help.map(w => wrow(w, true)).join('') || '<div class="muted" style="margin-top:6px">Nothing yet.</div>'}</div>
        <div class="pcard"><div class="kick">Doing great</div>${great.map(w => wrow(w)).join('') || '<div class="muted" style="margin-top:6px">No known words yet.</div>'}</div>
        <div class="pcard"><div class="row"><b class="grow">${ws.filter(w => ['known', 'solid'].includes(w.x.level)).length} known · ${ws.filter(w => !['known', 'solid'].includes(w.x.level)).length} learning</b><span class="muted">Hadzia word levels</span></div>${ws.sort((a, b) => a.x.e.word.localeCompare(b.x.e.word)).map(w => wrow(w)).join('')}</div>`;
    } else if (aTab === 'les') {
      const st = status(aKid);
      body = `<div class="pcard note"><b>${st.due ? '🧑‍🍼 A lesson is due' : st.next ? `Next lesson day: ${dayName(st.nextDay || today())}` : 'All lessons done 🎉'}</b><div class="muted">${st.done} of ${st.all} done · games ${st.open ? 'open' : 'locked until the lesson'}</div></div>
        <div class="pcard"><div class="kick">Lessons with Dada</div>${LESSONS.map(L => { const r = S.lessons[L.n]; return `<div style="margin-top:10px"><div class="row"><span>${r ? '✅' : '⬜'}</span><b class="grow">Lesson ${L.n} · ${esc(L.title)}</b><span class="muted">${r ? (r.times > 1 ? r.times + '× · ' : '') + new Date(r.done).toLocaleDateString([], { month: 'short', day: 'numeric' }) : ''}</span></div>
          ${r ? `<div class="muted" style="margin-left:28px">${L.words.map(w => `${r.marks[w.form] ? '✅' : '🔁'} <span class="lword">${esc(w.form)}</span>`).join(' · ')}</div>` : ''}</div>`; }).join('') || '<div class="muted">Lessons are loading…</div>'}</div>`;
    } else if (aTab === 'ppl') {
      const on = ls.get(OPTK, {}).on || {};
      body = `<div class="pcard"><div class="kick">👩 Grown-ups</div><div class="muted" style="margin:2px 0 6px">TalPals is off until they turn it on (🐾 TalPals on the Family tab asks them). They earn from their own learning, never from kids' games.</div>
          ${WL.people().map(n => `<div class="row" style="margin-top:8px;flex-wrap:nowrap"><span style="font-size:24px">${WL.personAvatar(n)}</span><div class="grow"><b>${esc(n)}</b><div class="muted">${on[n] ? `on since ${on[n]}` : 'off'}</div></div><button class="pchip ${on[n] ? '' : 'on'}" data-opt="${esc(n)}">${on[n] ? 'Turn off' : 'Turn on'}</button></div>`).join('')}</div>
        <div class="pcard"><div class="kick">🐾 Everyone's pals</div>${allPlayers().map(([n, g]) => { const s = peek(n); const rel = [...new Set([...(s.history || []).flatMap(c => c.pals), ...(s.cyc?.pals || [])])];
          return `<div style="margin-top:8px"><b>${esc(n)}</b>${g ? ' <span class="muted">grown-up</span>' : ''}<div class="muted">${s.cyc ? `${Object.keys(s.owned).map(p => PALS[p]?.name).filter(Boolean).join(', ') || 'no pals yet'} · missing: ${rel.filter(p => !s.owned?.[p]).map(p => PALS[p]?.name).join(', ') || 'none'} · ${s.coins} coins · ${s.rolls} rolls` : 'not started'}</div></div>`; }).join('') || '<div class="muted">Nobody yet.</div>'}</div>`;
    } else body = control();
    AROOT.innerHTML = `<div class="tp" style="padding:4px 0 10px"><div class="ptabs">${tabs.map(([k, l]) => `<button class="pchip ${k === aTab ? 'on' : ''}" data-dt="${k}">${l}</button>`).join('')}</div>${kidPick}${body}</div>`;
    const A = s => AROOT.querySelectorAll(s);
    A('[data-dt]').forEach(b => b.onclick = () => { aTab = b.dataset.dt; admin(); });
    A('[data-kid]').forEach(b => b.onclick = () => { aKid = b.dataset.kid; admin(); });
    if (aTab === 'cp' && AROOT.querySelector('#cpSave')) bindControl();
    A('[data-w]').forEach(b => b.onclick = () => wordSheet(b.dataset.w));
    A('[data-yes]').forEach(b => b.onclick = () => { use(b.dataset.who, isGrown(b.dataset.who) || !kidNames().includes(b.dataset.who)); const t = S.treats.find(x => x.t === +b.dataset.yes), tr = cfg().treats.find(x => x[0] === t?.id);
      if (!t || !tr) return admin(); if (S.coins < tr[3]) return toast('Not enough coins anymore'); spend(tr[3], 'treat', { id: 'treat|' + t.t, n: tr[2] }); t.st = 'yes'; save(false); toast('✅ Approved'); admin(); });
    A('[data-no]').forEach(b => b.onclick = () => { use(b.dataset.who, isGrown(b.dataset.who) || !kidNames().includes(b.dataset.who)); const t = S.treats.find(x => x.t === +b.dataset.no); if (t) { t.st = 'no'; save(false); } admin(); });
    A('[data-rf]').forEach(b => b.onclick = () => { rFil = b.dataset.rf; const y = scrollY; admin(); scrollTo(0, y); });
    if (AROOT.querySelector('#recCopy')) AROOT.querySelector('#recCopy').onclick = () => copyReport(rWho);
    A('[data-rw]').forEach(b => b.onclick = () => { rWho = b.dataset.rw; admin(); });
    A('[data-gw]').forEach(b => b.onclick = () => { gWho = b.dataset.gw; keepG(); admin(); });
    A('[data-gc]').forEach(b => b.onclick = () => { AROOT.querySelector('#gC').value = (+AROOT.querySelector('#gC').value || 0) + +b.dataset.gc; });
    A('[data-gr]').forEach(b => b.onclick = () => { AROOT.querySelector('#gR').value = (+AROOT.querySelector('#gR').value || 0) + +b.dataset.gr; });
    const keepG = () => { gC = Math.max(0, Math.round(+AROOT.querySelector('#gC')?.value || 0)); gR = Math.max(0, Math.round(+AROOT.querySelector('#gR')?.value || 0)); };
    if (AROOT.querySelector('#gGive')) AROOT.querySelector('#gGive').onclick = () => {
      keepG(); const note = AROOT.querySelector('#gN').value.trim().slice(0, 80);
      if (!gC && !gR) return toast('Pick some coins or rolls first');
      if (!confirm(`Give ${gWho} ${[gC && gC + ' coins', gR && gR + ' roll' + (gR > 1 ? 's' : '')].filter(Boolean).join(' and ')}?`)) return;
      give(gWho, gC, gR, note); toast(`🎁 Sent to ${gWho}`); gC = gR = 0; admin(); };
    A('[data-open]').forEach(b => b.onclick = () => { use(b.dataset.open, false); S.gamesOpen = today(); save(false); toast('🎮 Games open today'); admin(); });
    A('[data-opt]').forEach(b => b.onclick = () => setOptIn(b.dataset.opt, !(ls.get(OPTK, {}).on || {})[b.dataset.opt]) && admin());
  }
  // 🎁 rewards from Dada (outside the app learning): coins + rolls, not capped; the player sees a pop-up next time
  function give(name, c, r, note) {
    use(name, !kidNames().includes(name));
    const at = Date.now(); tx('gift', { id: 'gift|' + at, c, r, n: note || 'From Dada' }); const d = day(); d.cE += c; d.gC = (d.gC || 0) + c; d.gR = (d.gR || 0) + r;
    S.gifts = [...(S.gifts || []), { c, r, note, t: at, seen: false }].slice(-50); save(false);
  }
  // v2.9.0: a kid finished everything on today's list: rolls inside the daily cap; what doesn't fit is paid in coins (Chilly, 2026-12-21)
  function dayGift(name) {
    const c = cfg(); if (!c.rDay || !kidNames().includes(name) || isGrown(name) || peek(name).dayGift === today()) return null;
    const keep = [NAME, GROWN]; use(name, false);
    S.dayGift = today(); const k = earn(c.rDay, 'everything done today', 'lesson', true), co = Math.round(c.cDay * (c.rDay - k) / c.rDay); if (co) addCoins(co, 'learn', { id: 'day|' + today(), n: 'Everything done today' }); save();
    if (keep[0] && (keep[0] !== name || keep[1])) use(keep[0], keep[1]);
    return { rolls: k, coins: co };
  }
  function showGifts(name) {
    if (!name || document.querySelector('.tp-sheet')) return;
    const s = peek(name), un = (s.gifts || []).filter(g => !g.seen); if (!un.length) return;
    const c = un.reduce((a, g) => a + g.c, 0), r = un.reduce((a, g) => a + g.r, 0), notes = un.map(g => g.note).filter(Boolean);
    const keep = [NAME, GROWN]; use(name, GROWN && name === NAME);
    S.gifts.forEach(g => g.seen = true); save(false);
    if (keep[0] && keep[0] !== name) use(keep[0], keep[1]);
    const { sh, close } = sheet(`<div style="text-align:center"><div style="font-size:64px" class="hop">🎁</div><div class="kick">From Dada</div>
      <h2 style="margin:4px 0 8px">${notes.length ? notes.map(esc).join('<br>') : 'Great job speaking Hadzia!'}</h2>
      <div class="row" style="justify-content:center;gap:16px;font-size:22px;font-weight:800">${c ? `<span>${coin(26)} +${c}</span>` : ''}${r ? `<span>${die(5, 26)} +${r}</span>` : ''}</div>
      <button class="pbig sun" id="gOk" style="margin:14px 0 4px;width:100%">Yay! 🎉</button></div>`);
    WL.celebrate(); sh.querySelector('#gOk').onclick = () => { close(); if (ROOT && location.hash.includes('pals') || OPTS.grown) route(PATH); };
  }
  // the Kids app: check for a reward when it opens and when the kid or tab changes
  if (/games\.html$/.test(location.pathname) || /games\.html/.test(location.pathname)) {
    const kidNow = () => { try { return WL.store.get('wl.kids.me', null) || kidNames()[0]; } catch { return null; } };
    const chk = () => setTimeout(() => showGifts(kidNow()), 700);
    if (document.readyState === 'complete') chk(); else addEventListener('load', chk);
    addEventListener('hashchange', chk); document.addEventListener('wl:synced', chk);
  }
  function setOptIn(n, on) {
    const o = ls.get(OPTK, {}); o.on ||= {};
    if (!on) { if (!confirm(`Turn TalPals off for ${n}? Their pals are kept.`)) return false; delete o.on[n]; } else o.on[n] = today();
    o.t = Date.now(); ls.set(OPTK, o); return true;
  }
  function wrow(w, why) {
    const x = w.x, tags = [];
    if (why) { if (x.shaky) tags.push('<span style="color:var(--accent)">shaky</span>'); if (w.ns >= 2) tags.push(`${w.ns} Not sure`); }
    return `<button class="row" data-w="${esc(x.id)}" style="margin-top:8px;width:100%;background:none;border:0;padding:0;text-align:left;color:inherit;flex-wrap:nowrap"><b class="grow lword">${esc(x.e.word)}${['known', 'solid'].includes(x.level) ? ' ⭐' : ''}</b><span class="muted" style="text-align:right">${WL.LEVEL_LABEL[x.level] || ''} · ${x.r} of ${x.n} right${tags.length ? ' · ' + tags.join(' · ') : ''}</span><span class="muted">›</span></button>`;
  }
  function wordSheet(id) {
    let x = null; try { x = WL.strength(aKid).get(id); } catch {} if (!x) return;
    const L = LESSONS.find(L => L.words.some(w => w.form === x.e.word));
    const { sh } = sheet(`<div class="row"><span data-gp3 style="font-size:44px"></span><div class="grow"><div class="lword" style="font-size:28px">${esc(x.e.word)}</div><div class="muted">${esc(PICS?.firstGloss ? PICS.firstGloss(x.e.meaning) : x.e.meaning)}${L ? ` · Lesson ${L.n}` : ''}</div></div></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px;text-align:center">${[['✅ Right', x.r], ['🔁 Missed', x.w], ['🤔 Not sure', (S.ns || {})[id] || 0]].map(([a, b]) => `<div style="background:var(--bg);border-radius:14px;padding:8px"><div class="muted">${a}</div><b style="font-size:20px">${b}</b></div>`).join('')}</div>
      <div class="muted" style="margin-top:12px;line-height:1.8">Level: <b>${WL.LEVEL_LABEL[x.level] || '–'}</b>${x.shaky ? ' · shaky' : ''}<br>Last seen ${x.last ? new Date(x.last).toLocaleDateString() : '–'} · memory ${Math.round((x.R || 0) * 100)}%</div>`);
    picFill(sh.querySelector('[data-gp3]'), x.e.word, x.e.meaning || '');
  }
  function control() {
    const c = cfg(), num = (k, v, w = 64) => `<input class="cin" type="number" data-k="${k}" value="${v}" style="width:${w}px">`;
    const line = (label, inp, sub) => `<div class="row" style="margin-top:8px;flex-wrap:nowrap"><div class="grow">${label}${sub ? `<div class="muted" style="font-size:11px">${sub}</div>` : ''}</div>${inp}</div>`;
    const bsum = ['pal', 'coin', 'again', 'sur'].reduce((s, k) => s + (+c.board[k] || 0), 0);
    const allItems = Object.entries(PALS).flatMap(([pid, p]) => p.shop.map(a => [pid, a]));
    const allSkins = Object.entries(PALS).flatMap(([pid, p]) => p.skins.map(([k, n]) => [pid, k, n]));
    return `<div class="pcard"><div class="kick">📦 Pal packs</div>
        ${PACKS.map(pk => `<div class="row" style="margin-top:8px"><b class="grow">${pk.name} · ${pk.pals.map(p => PALS[p].name).join(' + ')}</b><span class="muted">${allPlayers().filter(([n]) => peek(n).cyc?.pack === pk.id).map(([n]) => esc(n)).join(', ') || ''}</span></div>`).join('')}
        <div class="muted" style="margin-top:8px">Each player gets the next pack every two weeks (cycles start on Mondays). Names = who has that pack right now.</div></div>
      <div class="pcard"><div class="kick">🧑‍🍼 Lesson days</div><div class="muted" style="margin:2px 0 6px">Games stay open until the next lesson day comes, then lock until that Lesson with Dada is done.</div>
        <div class="row" style="flex-wrap:wrap;gap:6px">${DOWN.map((n, i) => `<label class="pchip ${c.lessonDays.includes(i) ? 'on' : ''}"><input type="checkbox" data-ld="${i}" ${c.lessonDays.includes(i) ? 'checked' : ''} style="display:none">${n}</label>`).join('')}</div></div>
      <div class="pcard"><div class="kick">🔁 Reruns</div>
        ${line('Reruns on', `<input type="checkbox" data-b="reruns" ${c.reruns ? 'checked' : ''} style="width:22px;height:22px">`)}
        ${line('Monthly rerun', `<input type="checkbox" data-b="monthly" ${c.monthly ? 'checked' : ''} style="width:22px;height:22px">`, 'every 28 days, for anyone missing a pal')}
        <div style="margin-top:10px"><b style="font-size:14px">Rerun next cycle for:</b><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${allPlayers().map(([n, g]) => { const s = peek(n); return `<button class="pchip ${s.queued ? 'on' : ''}" data-rr="${esc(n)}" data-g="${g ? 1 : ''}">${s.queued ? '🔁 ' : ''}${esc(n)}</button>`; }).join('') || '<span class="muted">nobody yet</span>'}</div></div></div>
      <div class="pcard"><div class="kick">🛍️ Shop prices</div>
        ${line('Pal items (default)', num('price', c.price))}
        ${allItems.map(([pid, a]) => line(`${esc(nameOf(a))} <span class="muted">· ${PALS[pid].name}</span>`, num('prices.' + a, c.prices[a] ?? ''), 'empty = default')).join('')}
        ${Object.keys(BASICS).map(a => line(`${BASICS[a][0]} ${BASICS[a][1]} <span class="muted">· every pal</span>`, num('basics.' + a, c.basics[a]))).join('')}
        ${line('🎨 Looks (default)', num('skin', c.skin), 'color looks, not accessories')}
        ${allSkins.map(([pid, k, n]) => line(`${esc(n)} <span class="muted">· ${PALS[pid].name}</span>`, num(`prices.skin.${pid}.${k}`, c.prices['skin.' + pid + '.' + k] ?? ''), 'empty = default')).join('')}
        <div style="margin-top:12px"><b style="font-size:14px">Real treats</b>${c.treats.map((tr, i) => `<div class="row" style="margin-top:6px;flex-wrap:nowrap"><input class="cin" data-t="${i}.1" value="${esc(tr[1])}" style="width:44px;text-align:center"><input class="cin" data-t="${i}.2" value="${esc(tr[2])}" style="flex:1;min-width:0"><input class="cin" type="number" data-t="${i}.3" value="${tr[3]}" style="width:60px"><button class="pchip" data-del="${i}">✕</button></div>`).join('')}
          <button class="pchip" id="cpAdd" style="margin-top:8px">＋ Add a treat</button></div></div>
      <div class="pcard"><div class="kick">🎛️ Tuning</div>
        ${line('Rolls per day (cap)', num('cap', c.cap))}${line('Rolls: Lesson with Dada', num('rLesson', c.rLesson))}${line('Rolls: word becomes known', num('rKnown', c.rKnown))}
        ${line('Rolls: everything on today’s list', num('rDay', c.rDay), 'counts toward the daily cap; 0 = off')}${line('…coins instead when at the cap', num('cDay', c.cDay))}
        ${line('Rolls: right in a row', num('rStreak', c.rStreak), 'how many in a row →')}${line('…in a row needed', num('streakLen', c.streakLen))}
        ${line(`Board spaces <span class="muted">(must add up to 12: now ${bsum})</span>`, '')}
        ${['pal', 'coin', 'again', 'sur'].map(k => line(`&nbsp;&nbsp;${{ pal: '🥚 Pal', coin: '🪙 Coins', again: '🎲 Roll again', sur: '🎁 Surprise' }[k]}`, num('board.' + k, c.board[k]))).join('')}
        ${line('Lucky meter fills at (soft)', num('soft', c.soft), 'misses before the board glows')}${line('Guaranteed pal on roll (hard)', num('hard', c.hard))}
        ${line('Coins on a coin space', num('coin', c.coin))}${line('Surprise coins (min)', num('surMin', c.surMin))}${line('Surprise coins (max)', num('surMax', c.surMax))}
        ${line('Finished picture coins', num('picBonus', c.picBonus))}${line('Finished picture race points', num('raceBonus', c.raceBonus))}</div>
      <div class="pcard"><div class="kick">👩 Grown-ups who opt in</div><div class="muted" style="margin:2px 0 4px">From their own learning only, with their own board and daily roll cap.</div>
        ${line('Rolls per day (cap)', num('gCap', c.gCap))}${line(`Board spaces <span class="muted">(up to 12; the rest are empty: ${12 - ['pal', 'coin', 'again', 'sur'].reduce((s, k) => s + (+c.gBoard[k] || 0), 0)} now)</span>`, '')}
        ${['pal', 'coin', 'again', 'sur'].map(k => line(`&nbsp;&nbsp;${{ pal: '🥚 Pal', coin: '🪙 Coins', again: '🎲 Roll again', sur: '🎁 Surprise' }[k]}`, num('gBoard.' + k, c.gBoard[k]))).join('')}
        ${line('Rolls: finish a lesson', num('gLesson', c.gLesson))}${line('Rolls: hit the daily goal', num('gGoal', c.gGoal))}${line('Rolls: a word becomes Known', num('gKnown', c.gKnown))}${line('Rolls: read a story to the end', num('gStory', c.gStory))}
        ${line('Coins: finish a lesson', num('gcLesson', c.gcLesson))}${line('Coins: hit the daily goal', num('gcGoal', c.gcGoal))}${line('Coins: hit the weekly goal', num('gcWeek', c.gcWeek))}
        ${line('Real treats for grown-ups', `<input type="checkbox" data-b="gTreats" ${c.gTreats ? 'checked' : ''} style="width:22px;height:22px">`)}</div>
      <div class="row" style="margin:0 16px 12px;gap:10px"><button class="pbig" style="margin:0;flex:2" id="cpSave">Save settings</button><button class="pbig pghost" style="margin:0;flex:1;font-size:15px" id="cpDef">Starting numbers</button></div>`;
  }
  function bindControl() {
    const A = s => AROOT.querySelectorAll(s), Q = s => AROOT.querySelector(s);
    const read = () => { const c = JSON.parse(JSON.stringify(cfg()));
      A('[data-k]').forEach(i => { const ks = i.dataset.k.split('.'), a = ks[0], b = ks.slice(1).join('.'), v = i.value === '' ? null : Math.max(0, Math.round(+i.value));
        if (b) { if (v == null) delete c[a][b]; else c[a][b] = v; } else if (v != null) c[a] = v; });
      A('[data-b]').forEach(i => c[i.dataset.b] = i.checked);
      c.lessonDays = [...A('[data-ld]')].filter(i => i.checked).map(i => +i.dataset.ld);
      A('[data-t]').forEach(i => { const [r, k] = i.dataset.t.split('.').map(Number); c.treats[r][k] = k === 3 ? Math.max(0, +i.value || 0) : i.value; });
      return c; };
    A('[data-ld]').forEach(i => i.onchange = () => i.parentElement.classList.toggle('on', i.checked));
    Q('#cpSave').onclick = () => { const c = read(), s = ['pal', 'coin', 'again', 'sur'].reduce((x, k) => x + c.board[k], 0);
      if (s !== 12) return toast(`Board spaces add up to ${s}, not 12`); const gs = ['pal', 'coin', 'again', 'sur'].reduce((x, k) => x + c.gBoard[k], 0); if (gs > 12) return toast(`Grown-ups' board spaces add up to ${gs}, more than 12`); if (!c.gBoard.pal) return toast('The grown-ups\' board needs a pal space'); if (c.hard <= c.soft) return toast('Hard pity must be bigger than soft');
      saveCfg(c); toast('⚙️ Settings saved'); admin(); };
    Q('#cpDef').onclick = () => { if (!confirm('Go back to the starting numbers?')) return; saveCfg({}); admin(); };
    Q('#cpAdd').onclick = () => { const c = read(); c.treats.push(['t' + Date.now(), '🎁', 'New treat', 50]); saveCfg(c); admin(); };
    A('[data-del]').forEach(b => b.onclick = () => { const c = read(); c.treats.splice(+b.dataset.del, 1); saveCfg(c); admin(); });
    A('[data-rr]').forEach(b => b.onclick = () => { use(b.dataset.rr, !!b.dataset.g); if (!missingPals().length && !S.queued) return toast('No missing pals to rerun'); S.queued = !S.queued; S.qt = Date.now(); save(false); toast(S.queued ? `🔁 Rerun next cycle for ${b.dataset.rr}` : 'Rerun cancelled'); admin(); });
  }

  // ---------- router + public API ----------
  let PATH = 'board';
  function route(path) {
    PATH = path || 'board'; if (!NAME) return;
    if (pull()) total(); tick();
    const [h, arg] = PATH.split('/');
    if (h === 'lesson') return lesson(arg);
    if (h === 'lessons') return lessonsList();
    if (h === 'hatch') return hatch(arg);
    if (h === 'pal') return palPage(arg);
    if (h === 'ticket') return ticket(arg === 'new');
    ({ room, shop, picture: pictureView, record }[h] || board)();
  }
  async function mount(root, o = {}) {
    ROOT = root; OPTS = o; use(o.name, o.grown);
    if (!LESSONS.length) await loadLessons();
    if (ROOT !== root) return;
    checkSpecials(true); route(o.path); if (o.grown) setTimeout(() => showGifts(o.name), 500);
  }
  loadLessons();
  window.TALPALS = {
    mount, route, admin, audit, pending, status, use, ready: loadLessons, PALS, PACKS, ART, PIX,
    optedIn: n => !!(ls.get(OPTK, {}).on || {})[n], setOptIn: (n, on) => { const o = ls.get(OPTK, {}); o.on ||= {}; if (on) o.on[n] = today(); else delete o.on[n]; o.t = Date.now(); ls.set(OPTK, o); },
    lessons: () => LESSONS,
    // words from Lessons with Dada done in the last 7 days (they come first in the games)
    recentWords(name) { const s = peek(name), from = addDays(today(), -7), ns = new Set(lessonDates({ lessonLog: s.lessonLog }).length ? (s.lessonLog || []).filter(x => x.d >= from).map(x => x.n) : []);
      return LESSONS.filter(L => ns.has(L.n)).flatMap(L => L.words.map(w => wordObj(w.form)?.id).filter(Boolean)); },
    dayGift,
    summary(name) { const s = peek(name); return { streak: s.streak || 0, coins: s.coins, rolls: s.rolls, pals: Object.keys(s.owned).length, showoff: s.showoff && s.owned[s.showoff] ? s.showoff : Object.keys(s.owned)[0] || null }; },
    // v2.4.1: a kid's pals as stickers on the 🎨 Decorate page (drawn in the outfit they wear now)
    palsOf(name) { return Object.keys(peek(name).owned || {}); },
    palArt(name, id, sz = 64) { const keep = [NAME, GROWN]; use(name, false); const out = S.owned[id] && PALS[id] ? palSVG(id, 'happy', sz) : ''; if (keep[0]) use(keep[0], keep[1]); return out; },
    // v2.9.1: a pal as someone's picture; only reads their save, so it is safe anywhere, even in the middle of a roll
    avatar(name, id, sz = 40) { const keep = S; S = peek(name); try { return S.owned[id] && PALS[id] ? palSVG(id, 'happy', sz) : ''; } finally { S = keep; } },
    palHTML(name, sz = 80) { const keep = [NAME, GROWN]; use(name, GROWN); const so = showoff(), out = so ? palSVG(so, 'happy', sz) : egg(sz * .7); if (keep[0]) use(keep[0], keep[1]); return out; },
  };
})();
