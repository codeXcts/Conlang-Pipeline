/* v2.9.0: the kids' app look (window.KL). Drawing and layout only: the games, points and saved data live in games.html and pals.js.
 * A watcher on #app decides which frame a screen gets (body.kf-home / -page / -play / -win / -board / -pals / -les / -deco / -grown);
 * kids.css does the rest. Approved mockups: claude/kids-look-plan.md. */
window.KL = (() => {
  const A = window.ART, $ = q => document.querySelector(q), esc = s => WL.esc(s), P = A.palette('morning');
  const C = { red: ['#cf3f2c', '#a12c1c'], blue: ['#1a6fa8', '#11507c'], yel: ['#ffc23d', '#d9940f'], grn: ['#4f7d28', '#3b5e1c'], pur: ['#4b3fc7', '#352b96'], pnk: ['#b8447c', '#8d2f5d'] };
  const mix = A.mix;
  function bld(x, y, w, h, o) {
    const d = Math.min(w * .5, 120), dx = x + w / 2, dh = d * 1.35, m = c => mix(c, '#ffffff', 0);
    let g = `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${o.wall}"/><rect x="${x}" y="${y - 14}" width="${w}" height="14" fill="#00000014"/>`;
    g += `<path d="M${x - 16} ${y - h + 4} L${x + 14} ${y - h - 44} H${x + w - 14} L${x + w + 16} ${y - h + 4}Z" fill="${o.roof}"/>`;
    for (let i = 0; i < Math.floor(w / 22); i++) g += `<path d="M${x + 14 + i * 22} ${y - h - 38} l-3 38" stroke="#00000020" stroke-width="5" stroke-linecap="round"/>`;
    if (o.two) for (const k of [-1, 1]) { const wx = dx + k * w * .27; g += `<rect x="${wx - 21}" y="${y - h + 28}" width="42" height="54" rx="21" fill="${o.lit ? '#ffd45e' : '#4a4a7a'}"/><rect x="${wx - 34}" y="${y - h + 28}" width="12" height="56" rx="4" fill="${o.trim}"/><rect x="${wx + 22}" y="${y - h + 28}" width="12" height="56" rx="4" fill="${o.trim}"/><rect x="${wx - 28}" y="${y - h + 80}" width="56" height="11" rx="5" fill="#a8533a"/>${[0, 1, 2, 3].map(q => `<circle cx="${wx - 19 + q * 13}" cy="${y - h + 77}" r="7" fill="${['#ff8a73', '#ffd66b', '#fff', '#d9a8ff'][q]}"/>`).join('')}`; }
    g += `<path d="M${dx - d / 2 - 9} ${y} V${y - dh + d / 2} a${d / 2 + 9} ${d / 2 + 9} 0 0 1 ${d + 18} 0 V${y}Z" fill="${o.frame || '#d9c39b'}"/><path d="M${dx - d / 2} ${y} V${y - dh + d / 2} a${d / 2} ${d / 2} 0 0 1 ${d} 0 V${y}Z" fill="${o.door}"/>`;
    if (o.shut) g += `<path d="M${dx} ${y} V${y - dh}" stroke="#00000030" stroke-width="4"/>`;
    return g;
  }
  const square = (w, h, y) => `<path d="M0 ${y} Q${w / 2} ${y - 34} ${w} ${y} V${h} H0Z" fill="#ead9b6"/>${Array.from({ length: 5 }, (_, i) => `<path d="M0 ${y + 34 + i * 46} Q${w / 2} ${y - 6 + i * 50} ${w} ${y + 34 + i * 46}" stroke="#dbc598" stroke-width="5" fill="none"/>`).join('')}`;
  const pot = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 -30 h44 l-6 30 h-32Z" fill="#c4603f"/><rect x="-26" y="-36" width="52" height="11" rx="4" fill="#a94d30"/>${[[-14, -44, '#ff8a73'], [0, -52, '#ffd66b'], [14, -44, '#d9a8ff'], [-6, -40, '#fff'], [8, -39, '#ff8a73']].map(([a, b, c]) => `<circle cx="${a}" cy="${b}" r="9" fill="${c}"/>`).join('')}</g>`;
  const coin = s => `<svg aria-hidden="true" viewBox="0 0 48 48" width="${s}" height="${s}"><circle cx="24" cy="26" r="20" fill="#b87908"/><circle cx="24" cy="22" r="20" fill="#ffe08a"/><circle cx="24" cy="22" r="15" fill="#ffc23d"/><path d="M18 17h12M24 17v13" stroke="#a86c00" stroke-width="4.500" stroke-linecap="round"/></svg>`;
  const die = s => `<svg aria-hidden="true" viewBox="0 0 48 48" width="${s}" height="${s}"><rect x="5" y="7" width="38" height="38" rx="10" fill="#cfc6e4"/><rect x="5" y="3" width="38" height="38" rx="10" fill="#fff"/>${[[16, 13], [32, 13], [16, 22], [32, 22], [16, 31], [32, 31]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.600" fill="#4b3fc7"/>`).join('')}</svg>`;
  const pal = (me, s) => { try { return window.TALPALS && me ? TALPALS.palHTML(me, s) : ''; } catch { return ''; } };
  const wide = () => innerWidth >= 900 && innerWidth > innerHeight;

  // ---------- 🏠 Home: the town square. A drawing 1180 wide (sideways) or 390 wide (upright), scaled to the screen ----------
  function home(o) {
    const w = wide(), bw = w ? 1180 : 390, bh = w ? 760 : 740, k = Math.min(innerWidth / bw, innerHeight / bh), W = Math.round(innerWidth / k), H = Math.round(innerHeight / k), ox = Math.round((W - bw) / 2);
    const at = (x, y, s, h) => `<span class="ks" style="left:${x}px;top:${y}px;width:${s}px">${h}</span>`;
    const door = (go, x, y, bwid, h, sx, sy, sw, col, t, sub) => `<button class="kdoor${o.next === go.split('-')[0] ? ' next' : ''}" data-go="${go}" aria-label="${t}${sub ? ', ' + sub : ''}" style="left:${x}px;top:${y - h - 44}px;width:${bwid}px;height:${h + 44}px"><span class="ksign" style="left:${sx - x}px;top:${sy - (y - h - 44)}px;width:${sw}px;background:${C[col][0]};box-shadow:0 6px 0 ${C[col][1]}">${t}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
    let art, doors, y;
    if (w) {
      const b = 612 + Math.round((H - 820) * .6); y = b;   // the ground line
      art = square(W, H, y - 46) + `<g transform="translate(${ox} ${y - 612})">` + A.cyp(26, 580, 3, P) + A.cyp(1158, 580, 3.2, P) + A.tree(236, 584, 2.6, P) + A.tree(944, 584, 2.6, P)
        + bld(62, 600, 164, 196, { wall: '#ffe6e0', roof: P.roof2, door: C.pnk[0], trim: C.pnk[0] }) + bld(266, 606, 158, 178, { wall: '#fff1d8', roof: P.roof, door: C.blue[0], trim: C.blue[0] })
        + bld(476, 612, 268, 306, { wall: '#fff4df', roof: P.roof, door: '#ffc23d', frame: '#fff', trim: C.red[0], two: 1, lit: 1 })
        + bld(782, 606, 172, 190, { wall: '#f9d7b0', roof: P.roof2, door: o.locked ? '#8f93b3' : C.grn[0], trim: C.red[0], shut: o.locked }) + bld(990, 600, 150, 196, { wall: '#e9e3ff', roof: P.roof, door: C.pur[0], trim: C.pur[0] })
        + `<path d="M560 612 L500 1200 H736 L666 612Z" fill="#fff" opacity=".4"/>` + pot(458, 628) + pot(764, 628) + `<path d="M448 262 Q612 312 772 262" stroke="#fff" stroke-width="4" fill="none"/>` + ['#e8513f', '#ffc23d', '#1a6fa8', '#5a8a2f', '#b38be0', '#e8513f', '#ffc23d'].map((c, i) => `<path class="kflag" style="animation-delay:${i * .2}s" d="M${470 + i * 43} ${270 + 17 * Math.sin((i + .5) / 7 * Math.PI)} l15 30 l15 -30Z" fill="${c}"/>`).join('') + '</g>';
      const X = x => x + ox, Y = v => v + y - 612, ico = (x, v, s, n, a, c) => at(X(x) - s / 2, Y(v) - s / 2, s, A.ic(n, s, a, c));
      doors = ico(144, 556, 58, 'abc', '#fff', '#ffc23d') + ico(345, 562, 58, 'talk', '#fff', '#8cc8ff') + ico(610, 548, 84, 'book', '#cf3f2c', '#fff') + ico(868, 562, 54, o.locked ? 'lock' : 'star', '#fff') + ico(1065, 556, 58, 'paw', '#fff', '#ffc23d')
        + door('abc', X(62), Y(600), 164, 196, X(62), Y(424), 164, 'pnk', 'Letters') + door('family', X(266), Y(606), 158, 178, X(262), Y(446), 166, 'blue', 'Family') + door(o.dada, X(476), Y(612), 268, 306, X(486), Y(396), 248, 'red', 'Lesson with Dada') + door('games', X(782), Y(606), 172, 190, X(778), Y(o.locked ? 436 : 446), 180, 'grn', 'Games', o.locked ? 'after the lesson' : '') + door('pals', X(990), Y(600), 150, 196, X(984), Y(424), 162, 'pur', 'My pals');
    } else {
      y = Math.round(H * .54);
      art = square(W, H, y - 40) + `<g transform="translate(${ox} ${y - 460})">` + bld(18, 446, 92, 128, { wall: '#ffe6e0', roof: P.roof2, door: C.pnk[0], trim: C.pnk[0] }) + bld(282, 446, 92, 128, { wall: '#e9e3ff', roof: P.roof, door: C.pur[0], trim: C.pur[0] }) + bld(122, 460, 148, 196, { wall: '#fff4df', roof: P.roof, door: '#ffc23d', frame: '#fff', trim: C.red[0] }) + '</g>';
      const X = x => x + ox, Y = v => v + y - 460, ico = (x, v, s, n, a, c) => at(X(x) - s / 2, Y(v) - s / 2, s, A.ic(n, s, a, c));
      doors = ico(64, 422, 32, 'abc', '#fff', '#ffc23d') + ico(328, 422, 32, 'paw', '#fff', '#ffc23d') + ico(196, 422, 48, 'book', '#cf3f2c', '#fff')
        + door('abc', X(18), Y(446), 92, 128, X(10), Y(334), 108, 'pnk', 'Letters') + door(o.dada, X(122), Y(460), 148, 196, X(116), Y(288), 160, 'red', 'Lesson with Dada') + door('pals', X(282), Y(446), 92, 128, X(274), Y(334), 108, 'pur', 'My pals');
    }
    const stars = o.goals ? o.goals.map(g => A.ic('star', w ? 40 : 26, g.done ? '#ffc23d' : '#d9d5ea')).join('') : '';
    const sc = A.scene(W, H, { t: 'morning', hz: w ? .46 : .32, sun: w ? [190, 170, 40] : [70, 170, 24], townx: .86 }).replace('class="ascene"', `width="${W}" height="${H}"`);
    return `<div class="khomeS${w ? ' w' : ''}" style="width:${W}px;height:${H}px;transform:scale(${k})">${sc}<svg aria-hidden="true" class="ksq" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${art}</svg>${doors}
      <button class="kbub" data-go="${o.go}"><b>${o.say}</b>${o.sub ? `<small>${o.sub}</small>` : ''}</button><button class="kpalb" data-go="${o.go}" aria-label="${esc(o.say)}">${pal(o.me, w ? 210 : 158)}</button>
      <div class="ktools"><button class="ktoday" data-go="today"><b>Today</b><span>${stars || A.ic('sun', w ? 40 : 26, '#fff', '#ffc23d')}</span></button><button class="kmsg" data-go="board" aria-label="Family board">${A.ic('talk', w ? 46 : 32, '#fff', '#8cc8ff')}<b>${w ? 'Family board' : 'Board'}</b></button></div></div>`;
  }

  // ---------- 🎮 a market stall ----------
  const stall = (id, t, ic, c, tag) => `<button class="kstall" data-g="${id}" style="--c:${C[c][0]};--d:${C[c][1]};--t:${c === 'yel' ? '#3a2600' : '#fff'}"><svg aria-hidden="true" viewBox="0 0 204 200" preserveAspectRatio="none"><rect x="14" y="40" width="10" height="150" rx="4" fill="#8a5c33"/><rect x="180" y="40" width="10" height="150" rx="4" fill="#8a5c33"/><rect x="14" y="44" width="176" height="112" fill="#fff4df"/>${Array.from({ length: 6 }, (_, k) => `<path d="M${2 + k * 33.3} 8 h33.300 v36 a16.600 16.600 0 0 1 -33.300 0Z" fill="${k % 2 ? '#fff' : C[c][0]}"/>`).join('')}<rect x="0" y="2" width="204" height="12" rx="6" fill="${C[c][1]}"/></svg>${tag || ''}<span class="e">${ic}</span><b>${t}</b></button>`;

  // ---------- 🏁 the family race: everyone on the road home ----------
  function road(race, me, face) {
    const w = wide(), W = w ? 1100 : 390, H = w ? 440 : 390, top = w ? 176 : 134, pt = v => { const t = Math.min(100, Math.max(0, v)) / 100; return [w ? 70 + t * 850 : 46 + t * 262, H - 74 - Math.pow(t, 1.15) * (H - 74 - top)]; };
    const line = Array.from({ length: 41 }, (_, i) => pt(i * 2.5).map(n => n.toFixed(0)).join(' ')).join(' L'), [ex, ey] = pt(100), hw = w ? 130 : 66;
    const list = [...race].sort((a, b) => a.pct - b.pct), put = [];
    // spread faces that would sit on top of each other
    for (const x of list) { let p = Math.min(94, Math.max(3, x.pct)); const gap = w ? 14 : 21; if (put.length && p - put[put.length - 1].p < gap) p = put[put.length - 1].p + gap; put.push({ x, p }); }
    for (let i = put.length - 1, max = 94; i >= 0; i--) { if (put[i].p > max) put[i].p = max; max = put[i].p - (w ? 14 : 21); }
    return `<div class="kroad" style="--w:${W};--h:${H}"><svg aria-hidden="true" viewBox="0 0 ${W} ${H}">${A.scene(W, H, { t: 'after', hz: .3, sun: [W * .16, H * .2, w ? 34 : 20], townx: .24, uid: 'kr' }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}<path d="M0 ${H} V${H * .84} Q${W * .4} ${H * .74} ${W * .6} ${H * .46} T${W * .86} ${top - 6} H${W} V${H}Z" fill="${P.h2}"/><path d="M${line}" stroke="${P.stone}" stroke-width="${w ? 52 : 34}" fill="none" stroke-linecap="round"/><path d="M${line}" stroke="#fff" stroke-width="4" stroke-dasharray="3 20" fill="none" stroke-linecap="round"/>${A.tree(W * .42, H * .95, w ? 2.3 : 1.3, P)}${A.tree(W * .76, H * .84, w ? 2.4 : 1.3, P)}${bld(ex - hw * .2, ey + 12, hw, hw * .85, { wall: '#fff4df', roof: P.roof, door: '#ffc23d', trim: C.red[0] })}</svg>
      ${put.map(({ x, p }) => { const [a, b] = pt(p), mine = x.n === me; return `<span class="krun${mine ? ' me' : ''}" style="left:${a / W * 100}%;top:${b / H * 100}%"><i>${face(x)}</i><b>${esc(x.n)}<br>${x.pct}%</b></span>`; }).join('')}</div>`;
  }

  // ---------- the frame: background, side pal, tabs ----------
  let fr = '', who = () => null, streakOf = () => 0;
  const petals = () => { const cs = ['#ffc23d', '#ff8a73', '#b8dcff', '#fff', '#d9a8ff', '#b9e08a']; return Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37 + 5) % 100}%;background:${cs[i % 6]};animation-delay:${(i * 13 % 10) / 14}s;--r:${i * 47}deg"></i>`).join(''); };
  function backdrop(f) {
    const b = $('#kbg'); if (!b || b.dataset.f === f + wide()) return; b.dataset.f = f + wide();
    const w = Math.max(innerWidth, 390), h = Math.max(innerHeight, 700), sc = o => A.scene(w, h, o);
    const field = y => `<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 ${y} Q50 ${y - 7} 100 ${y} V100 H0Z" fill="${P.h2}"/><path d="M0 68 Q45 60 100 71 V100 H0Z" fill="${P.h3}" opacity=".55"/></svg>`;
    const ground = y => `<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 ${y} Q50 ${y - 5} 100 ${y} V100 H0Z" fill="#ead9b6"/></svg>`;
    b.innerHTML = f === 'page' ? sc({ t: 'morning', hz: .2, townx: .8 }) + field(29) : f === 'games' ? sc({ t: 'morning', hz: .2, townx: .5 }) + ground(33) : f === 'pals' ? sc({ t: 'morning', hz: .2, townx: .7 }) + field(28) : /play|win|les/.test(f) ? '<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 78 Q25 68 52 78 T100 76 V100 H0Z" fill="#0002"/></svg><span class="kblob"></span>' : '';
  }
  function frame() {
    const a = $('#app'); if (!a) return;
    const f = a.querySelector('.khomeS') ? 'home' : a.querySelector('.hud') ? 'play' : a.querySelector('.reward, .stpick') ? 'win' : a.querySelector('.tp .nb') ? 'board' : a.querySelector('.tp [data-les]') ? 'les' : a.querySelector('.tp') ? 'pals' : a.querySelector('#cv') ? 'deco' : a.querySelector('#flt') ? 'grown' : 'page';
    const sub = f === 'page' && a.querySelector('.kmarket') ? 'games' : f;
    const cl = document.body.classList; if (f !== fr) { cl.remove('kf-' + fr); cl.add('kf-' + f); fr = f; }
    cl.toggle('kwide', wide()); cl.toggle('kn', f !== 'grown');
    if (f !== 'play') cl.remove('kgood', 'kbad');
    backdrop(sub);
    const side = $('#kside'), want = f === 'play' || f === 'win' || a.querySelector('[data-side]');
    side.hidden = !want; if (want) { const key = who() + (want.dataset ? 'p' : 'g'); if (side.dataset.k !== key) { side.dataset.k = key; side.innerHTML = pal(who(), 300); } }
    const say = $('#say'); if (f === 'play' && say && !say.textContent.trim()) cl.remove('kgood', 'kbad');
  }
  function mood(m) {   // right or wrong, told by the games' own sounds
    if (fr !== 'play') return; const cl = document.body.classList; cl.remove('kgood', 'kbad'); void document.body.offsetWidth; cl.add(m ? 'kgood' : 'kbad');
    if (!m) return; $('#kpet').innerHTML = petals();
    setTimeout(() => { const n = streakOf(), say = $('#say'); if (n > 1 && say && say.textContent.trim() && !say.querySelector('.kstreak')) say.insertAdjacentHTML('beforeend', `<div class="kstreak"><b>${n} in a row!</b></div>`); }, 30);
  }
  function tabs() {   // the drawn icons in the bottom bar
    document.querySelectorAll('.tabbar.kids a[data-ktab]').forEach(t => { const [n, c] = { games: ['star', C.red[0]], home: ['learn', C.grn[0]], pals: ['paw', C.pur[0]] }[t.dataset.ktab] || []; if (!n || t.querySelector('svg')) return; t.style.setProperty('--c', c); t.querySelector('.ic').innerHTML = A.ic(n, 38, c, '#ffc23d') + A.ic(n, 38, '#fff', '#ffc23d'); });
  }
  function start(o) {
    who = o.who; streakOf = o.streak || streakOf;
    document.body.insertAdjacentHTML('afterbegin', '<div id="kbg"></div>'); document.body.insertAdjacentHTML('beforeend', '<div id="kside" hidden></div><div id="kpet"></div>');
    new MutationObserver(frame).observe($('#app'), { childList: true, subtree: true });
    new MutationObserver(tabs).observe(document.body, { childList: true }); tabs(); frame();
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (fr === 'home' || fr === 'board' || fr === 'page' && $('.kroad')) o.redraw(); else frame(); }, 150); });
  }
  return { home, stall, road, coin, die, pal, mood, start, wide, frame, C };
})();
