/* 🛤 The road on Learn → Lessons for people who learn at their own pace (v2.7.0). The stops come from ROAD (lessons.js); this file draws them.
 * One stretch per week of the course, stacked upward: 10 places from the harbour to the town on the ridge, and the same climb in another farming season
 * for Weeks 11–20 (olive time) and 21–30 (lemon time). Past a gate you haven't reached, the land is grey; the colour comes in when you get there.
 * Only the stretches near the screen are drawn, the rest keep their place.
 */
(function () {
  'use strict';
  const { $, esc, toast, store } = WL, A = window.ART, S = window.SHELL, R = window.ROAD, GAP = 94, TOP = 176, BOT = 138;
  const n1 = x => Math.round(x * 10) / 10, mix = A.mix;
  const COL = [3, 4, 6, 1, 3, 2, 3, 4, 6, 1];
  const colOf = w => w > 45 && w < 61 ? 2 : w > 30 ? 3 : COL[(w - 1) % 10], placeOf = w => (w - 1) % 10, seasonOf = w => Math.floor((w - 1) / 10) % 3;
  const SEASON = [['flower time', 'žinšëmmi'], ['olive time', 'žinuliva'], ['lemon time', 'žinčavi'], ['reading and writing, Weeks 31 to 45', 'cenil'], ['reading and writing, Weeks 46 to 60', 'dįjumar']];
  const partOf = w => w > 45 ? 4 : w > 30 ? 3 : Math.floor((w - 1) / 10);
  // 📖 Weeks taught only in Hadzia climb the stairs of the town instead: a door on alternating sides for each stop, a table with an empty chair on each landing
  const isSt = w => !!R.stretch(w)?.talo, SGAP = 124, STOP = 236, gapOf = s => s.talo ? SGAP : GAP;
  const xAt = (i, n, w) => i >= n - 1 ? 195 : isSt(w) ? (i % 2 ? 292 : 98) : 195 + (w % 2 ? 1 : -1) * [0, 62, 88, 62, 0, -62, -88, -62][i % 8];
  const height = s => BOT + (s.stops.length - 1) * gapOf(s) + (s.talo ? STOP : TOP);
  const yAt = (i, H, s) => H - BOT - i * gapOf(s);

  // ---------- small drawings ----------
  const g = (x, y, s, inner) => `<g transform="translate(${n1(x)} ${n1(y)}) scale(${s})">${inner}</g>`;
  const D = {
    lemon: (x, y, s, p, ripe = 1) => A.tree(x, y, s, p) + g(x, y, s, [[-11, -17], [-3, -14], [6, -16], [12, -22], [-6, -26], [3, -24]].slice(0, ripe ? 6 : 2).map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="2.6" ry="2.1" fill="#ffd23f"/>`).join('')),
    pine: (x, y, s, p) => g(x, y, s, `<path d="M-2 0h4v-12h-4Z" fill="#7a5a3c"/><path d="M0 -48 L13 -27 H-13Z M0 -37 L16 -15 H-16Z M0 -25 L19 -5 H-19Z" fill="${p.tree}"/><path d="M0 -48 L5 -40 L-4 -33Z" fill="${p.tree2}"/>`),
    lav: (x, y, n, p) => Array.from({ length: n }, (_, k) => { const a = x + k * 24, b = y + (k * 7 % 5); return `<ellipse cx="${a}" cy="${b}" rx="12" ry="8" fill="${p.lav}"/><path d="M${a - 5} ${b - 4}v-9M${a} ${b - 5}v-10M${a + 5} ${b - 4}v-9" stroke="${p.lav}" stroke-width="3.4" stroke-linecap="round"/>`; }).join(''),
    flowers: (x, y, c, p) => [[0, 0], [16, 6], [32, -2], [8, 14], [26, 16], [42, 10]].map(([a, b], k) => `<circle cx="${x + a}" cy="${y + b}" r="5" fill="${c[k % c.length]}"/><circle cx="${x + a}" cy="${y + b}" r="1.9" fill="#ffe08a"/>`).join(''),
    boat: (x, y, s, p, c) => `<g class="rbt">${g(x, y, s, `<path d="M-18 0 q18 13 36 0 l-5 -2 h-26Z" fill="${p.wall}"/><path d="M0 -3 V-34 L20 -6Z" fill="${c || p.roof}"/><path d="M-2 -4 V-26 L-14 -6Z" fill="${p.wall2}"/>`)}</g>`,
    crates: (x, y, p, c) => `<rect x="${x}" y="${y - 16}" width="24" height="16" rx="3" fill="#b98350"/><path d="M${x} ${y - 8}h24" stroke="#8a5c33" stroke-width="2"/>${[5, 12, 19].map(a => `<circle cx="${x + a}" cy="${y - 18}" r="4.6" fill="${c}"/>`).join('')}`,
    umbrella: (x, y, c) => `<path d="M${x} ${y} V${y - 30}" stroke="#8a6a4a" stroke-width="3"/><path d="M${x - 24} ${y - 26} Q${x} ${y - 54} ${x + 24} ${y - 26}Z" fill="${c}"/><path d="M${x - 9} ${y - 26} Q${x} ${y - 50} ${x + 9} ${y - 26}Z" fill="#fff"/><path d="M${x - 16} ${y + 2} h34" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
    palm: (x, y, s, p) => g(x, y, s, `<path d="M-2 0 Q4 -20 1 -40 L5 -40 Q9 -20 4 0Z" fill="#8a6a4a"/><g fill="none" stroke="${p.tree2}" stroke-width="6" stroke-linecap="round"><path d="M3 -41 q-14 -10 -24 0M3 -41 q14 -10 24 0M3 -41 q-9 -16 -20 -16M3 -41 q9 -16 20 -16"/></g>`),
    vines: (x, y, n, p, ss) => Array.from({ length: n }, (_, r) => `<path d="M${x} ${y + r * 20} h104" stroke="#8a6a4a" stroke-width="2"/>${[8, 30, 52, 74, 96].map((a, k) => `<path d="M${x + a} ${y + r * 20 + 8} v-14" stroke="#7a5a3c" stroke-width="3"/>${ss === 2 ? '' : `<ellipse cx="${x + a}" cy="${y + r * 20 - 4}" rx="11" ry="8" fill="${ss === 1 ? ['#c9622e', '#d98a2c'][k % 2] : [p.tree2, p.tree][k % 2]}"/><circle cx="${x + a - 3}" cy="${y + r * 20 + 1}" r="2.6" fill="#7b4fa0"/><circle cx="${x + a + 3}" cy="${y + r * 20 + 1}" r="2.6" fill="#7b4fa0"/><circle cx="${x + a}" cy="${y + r * 20 + 5}" r="2.6" fill="#7b4fa0"/>`}`).join('')}`).join(''),
    rock: (x, y, s, p) => g(x, y, s, `<path d="M-16 0 q-2 -14 10 -17 q14 -4 20 8 q4 7 -1 9Z" fill="${mix(p.stone, '#7d7a88', .55)}"/><path d="M-9 -4 q0 -9 8 -10" stroke="#ffffff66" stroke-width="3" fill="none" stroke-linecap="round"/>`),
    reeds: (x, y, p) => `<path d="M${x} ${y}v-22M${x + 7} ${y}v-28M${x + 14} ${y}v-19" stroke="${p.tree}" stroke-width="3" stroke-linecap="round"/><path d="M${x + 7} ${y - 28}v-9M${x} ${y - 22}v-7" stroke="#8a5c33" stroke-width="5" stroke-linecap="round"/>`,
    net: (x, y, p) => `<ellipse cx="${x}" cy="${y}" rx="30" ry="9" fill="#e6e0cf" opacity=".85"/>${[-18, -8, 3, 14, 22].map((a, k) => `<circle cx="${x + a}" cy="${y + (k % 2 ? 3 : -2)}" r="2.6" fill="#4b5320"/>`).join('')}`,
    stall: (x, y, p, c, f) => `<rect x="${x}" y="${y - 24}" width="54" height="24" fill="#a87345"/><path d="M${x} ${y - 24} h54" stroke="#8a5c33" stroke-width="3"/>${[8, 18, 28, 38, 47].map((a, k) => `<circle cx="${x + a}" cy="${y - 28}" r="5" fill="${f[k % f.length]}"/>`).join('')}<path d="M${x + 2} ${y - 24} v-30M${x + 52} ${y - 24} v-30" stroke="#8a6a4a" stroke-width="3"/>${[0, 1, 2, 3].map(k => `<path d="M${x - 4 + k * 15.5} ${y - 56} h15.5 l0 10 a7.7 7.7 0 0 1 -15.5 0Z" fill="${k % 2 ? '#fff' : c}"/>`).join('')}`,
    house: (x, y, w, h, p, alt) => A.house ? A.house(x, y, w, h, p, alt) : '',
    stump: (x, y) => `<rect x="${x - 9}" y="${y - 12}" width="18" height="12" rx="3" fill="#7a5a3c"/><ellipse cx="${x}" cy="${y - 12}" rx="9" ry="4" fill="#d8b98a"/>`,
    lamp: (x, y) => `<path d="M${x} ${y}v-38" stroke="#4a4a5a" stroke-width="3.5"/><circle cx="${x}" cy="${y - 42}" r="7" fill="#ffe08a"/><path d="M${x - 8} ${y - 48} h16" stroke="#4a4a5a" stroke-width="4" stroke-linecap="round"/>`,
    bunting: (y, c) => `<path d="M0 ${y} Q195 ${y + 44} 390 ${y}" stroke="#8a6a4a" stroke-width="2" fill="none"/>${Array.from({ length: 13 }, (_, k) => { const t = (k + .5) / 13, x = t * 390, yy = y + 88 * t * (1 - t); return `<path d="M${n1(x - 9)} ${n1(yy)} h18 l-9 16Z" fill="${c[k % c.length]}"/>`; }).join('')}`,
  };

  // ---------- the ten places ----------
  // land: two colours for the terraces · edge: 'wall' dry-stone, 'soft' none · deco(side, x, y, i): what stands on the side the road leaves free
  function place(w, p) {
    const k = placeOf(w), ss = seasonOf(w), night = A.dark() || A.look() === 'jasmine', dk = c => night ? mix(c, '#101334', .58) : A.look() === 'mono' ? mix(c, '#8b8b88', .72) : c;
    const sea = [p.h1, p.h2, mix(p.h1, dk('#e2d27a'), .25)].map(c => ss === 1 ? mix(c, dk('#c98a3a'), .32) : ss === 2 ? mix(c, dk('#bfd2cf'), .34) : c);
    const tint = c => dk(ss === 1 ? mix(c, '#c98a3a', .22) : ss === 2 ? mix(c, '#c6d6dc', .34) : c), F = [['#ff8fab', '#fff', '#ffc23d'], ['#e07b39', '#f2c14e'], ['#fff', '#ffe08a']][ss];
    const hs = (x, y, big) => A.house(x, y, big ? 44 : 34, big ? 36 : 28, p) + A.house(x + (big ? 40 : 30), y + 4, 28, 22, p, 1);
    return [
      { land: [tint('#dcd8cf'), tint('#cfcabf'), tint('#e5e1d8')], edge: 'quay', road: dk('#f3e3bd'), deco: (l, x, y, i) => [() => D.crates(22, y, p, '#8cc8ff') + D.crates(52, y + 8, p, '#ff8a73') + D.lamp(x > 170 ? 104 : 14, y - 20), () => hs(8, y, 1) + A.house(80, y + 10, 30, 24, p, 1), () => D.boat(48, y + 4, 1.15, p, '#1a6fa8') + `<path d="M20 ${y + 12}h58" stroke="#8a6a4a" stroke-width="5" stroke-linecap="round"/>`, () => D.palm(40, y + 10, 1.25, p) + D.crates(64, y + 12, p, '#ffc23d')][i % 4]() },
      { land: [tint('#f6e3b4'), tint('#efd6a0'), tint('#f9ebc8')], edge: 'shore', road: dk('#d9b27c'), deco: (l, x, y, i) => [() => D.umbrella(l ? 50 : 338, y, dk('#e8513f')), () => D.palm(l ? 40 : 346, y + 8, 1.3, p), () => D.umbrella(l ? 56 : 332, y, dk('#1a6fa8')), () => D.rock(l ? 44 : 340, y, 1.2, p) + D.flowers(l ? 66 : 290, y - 6, ['#fff', '#ffe08a'], p)][i % 4]() },
      { land: sea, edge: 'wall', deco: (l, x, y, i) => [() => D.lemon(l ? 44 : 344, y, 1.4, p, ss !== 1) + D.lemon(l ? 92 : 300, y + 14, 1.15, p, ss !== 1), () => D.crates(l ? 36 : 320, y, p, '#ffd23f') + D.lemon(l ? 80 : 366, y - 14, 1.1, p, 1), () => D.lemon(l ? 50 : 340, y + 4, 1.5, p, ss !== 1), () => hs(l ? 14 : 300, y, 1)][i % 4]() },
      { land: [sea[2], sea[0], mix(sea[0], dk('#b48a5a'), .25)], edge: 'soft', deco: (l, x, y, i) => [() => D.vines(l ? 8 : 280, y - 26, 3, p, ss), () => A.cyp(l ? 36 : 350, y + 8, 1.4, p) + A.cyp(l ? 58 : 330, y + 12, 1, p), () => D.vines(l ? 8 : 280, y - 26, 2, p, ss), () => hs(l ? 16 : 302, y, 1) + A.cyp(l ? 96 : 292, y + 8, 1.1, p)][i % 4]() },
      { land: [sea[0], sea[1], sea[0]], edge: 'soft', river: 1, deco: (l, x, y, i) => [() => D.reeds(l ? 34 : 336, y + 6, p) + D.rock(l ? 76 : 314, y + 4, .8, p), () => A.tree(l ? 44 : 344, y, 1.3, p), () => D.reeds(l ? 60 : 320, y + 6, p) + D.flowers(l ? 16 : 340, y - 4, F, p), () => D.rock(l ? 48 : 340, y, 1.2, p)][i % 4]() },
      { land: sea, edge: 'wall', deco: (l, x, y, i) => [() => A.tree(l ? 40 : 350, y - 4, 1.25, p) + A.tree(l ? 84 : 306, y + 16, 1.45, p) + A.tree(l ? 122 : 268, y - 10, 1, p), () => hs(l ? 14 : 300, y + 4, 1), () => (ss === 1 ? D.net(l ? 56 : 334, y + 4, p) : '') + A.tree(l ? 52 : 338, y, 1.6, p), () => A.cyp(l ? 40 : 350, y + 8, 1.3, p) + A.cyp(l ? 60 : 330, y + 12, .95, p)][i % 4]() },
      { land: ss === 2 ? [sea[0], sea[1], sea[0]] : [tint('#b9a3dc'), tint('#a78fd2'), tint('#c3b0e2')], edge: 'rows', deco: (l, x, y, i) => [() => D.lav(l ? 18 : 286, y, 4, p), () => A.cyp(l ? 42 : 348, y + 8, 1.35, p) + A.cyp(l ? 62 : 328, y + 12, 1, p), () => D.flowers(l ? 24 : 320, y - 8, F, p) + D.flowers(l ? 62 : 284, y + 12, F, p), () => hs(l ? 14 : 300, y + 2, 1)][i % 4]() },
      { land: [mix(sea[1], dk('#3f6148'), .3), mix(sea[1], dk('#2f5540'), .5), mix(sea[0], dk('#3f6148'), .35)], edge: 'soft', deco: (l, x, y, i) => [() => D.pine(l ? 38 : 352, y, 1.25, p) + D.pine(l ? 78 : 314, y + 14, 1.45, p), () => D.stump(l ? 50 : 342, y + 4) + D.pine(l ? 90 : 372, y - 8, 1, p), () => D.pine(l ? 52 : 340, y + 4, 1.65, p), () => D.rock(l ? 42 : 346, y + 2, 1.15, p) + D.pine(l ? 88 : 300, y - 6, 1.1, p)][i % 4]() },
      { land: [tint('#ead9bb'), tint('#e0cba6'), tint('#f0e2c8')], edge: 'paved', road: dk('#cfc3b4'), deco: (l, x, y, i) => [() => D.stall(l ? 16 : 318, y + 4, p, dk('#e8513f'), ['#ffd23f', '#ff8a5c', '#9fc24a']), () => hs(l ? 8 : 296, y + 2, 1) + D.lamp(l ? 104 : 286, y + 10), () => D.stall(l ? 22 : 312, y + 4, p, dk('#1a6fa8'), ['#b38be0', '#ff8fab', '#fff']), () => hs(l ? 14 : 302, y + 2, 1)][i % 4]() },
      { land: [tint('#f0e3cd'), tint('#e6d3b3'), tint('#f5ead8')], edge: 'paved', road: dk('#d3c7b8'), top: 1, deco: (l, x, y, i) => [() => hs(l ? 8 : 300, y + 2, 1) + A.house(l ? 10 : 336, y + 42, 36, 24, p, 1), () => A.town(l ? 58 : 330, y + 10, .72, p), () => D.lamp(l ? 40 : 350, y + 6) + D.flowers(l ? 56 : 296, y, F, p), () => A.cyp(l ? 30 : 360, y + 8, 1.3, p) + hs(l ? 46 : 290, y + 2, 0)][i % 4]() },
    ][k];
  }

  // ---------- the stairs (Weeks 31–60) ----------
  const eve = w => w > 45 && w < 61, sPal = w => eve(w) ? A.palette('evening') : pal(), stone = w => { const d = A.dark() || A.look() === 'jasmine'; return eve(w) ? ['#a08d86', '#93817c', '#85746f', '#6f605d'] : d ? ['#7d7468', '#70685e', '#8a8074', '#5d564e'] : ['#ead9b6', '#e2cea6', '#f1e0bd', '#bfa06b']; };
  const stX = (y, H) => 195 + 22 * Math.sin((H - y) / 96);
  function table(x, y, s, p, night) {   // the long table of the pause, with the chair that is always empty
    const wood = night ? '#5b4150' : '#a87345', dk = night ? '#3a2a3f' : '#8a5c33', ch = a => `<path d="M${a - 10} -28 h20 v50 M${a - 10} -28 v50 M${a - 10} -2 h20" stroke="${dk}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    return g(x, y, s, `${[-78, -44, 44, 78].map(ch).join('')}<path d="M-13 -40 h26 v62 M-13 -40 v62 M-13 -6 h26 M-13 -26 h26" stroke="#ffc23d" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="-104" y="2" width="208" height="14" rx="5" fill="${wood}"/><path d="M-92 16 v26 M92 16 v26" stroke="${dk}" stroke-width="7" stroke-linecap="round"/>${[-76, -42, 42, 76].map(a => `<ellipse cx="${a}" cy="1" rx="11" ry="4" fill="#fff"/>`).join('')}<path d="M-8 0 q8 -14 16 0Z" fill="#d89a4e"/>`);
  }
  function doorHouse(i, s, st, H, p) {
    const x0 = s.stops[i], right = i % 2, y = yAt(i, H, s) + 36, w = 146, h = 98, x = right ? 252 : -8, night = eve(s.w), m = st.of(x0), lit = night || m === 'done', dx = right ? x + 18 : x + w - 62, wx = right ? x + 84 : x + 20;
    const C = ['#1a6fa8', '#cf3f2c', '#4b3fc7', '#5a752b', '#8a4fb5'], dc = C[(i + s.w) % 5], W3 = night ? ['#c99a8f', '#b98590', '#c7a08a'] : ['#fff1d8', '#f9d7b0', '#ffe6e0'], wall = A.dark() && !night ? mix(W3[(i + s.w) % 3], '#101334', .35) : W3[(i + s.w) % 3];
    return `<rect x="${x}" y="${y - h}" width="${w}" height="${h + 4}" fill="${wall}"/><path d="M${x - 8} ${y - h} l12 -26 h${w - 8} l12 26Z" fill="${i % 2 ? p.roof2 : p.roof}"/>${Array.from({ length: 9 }, (_, q) => `<path d="M${x + 10 + q * 15} ${y - h - 22} v20" stroke="#00000022" stroke-width="3"/>`).join('')}
      <rect x="${wx}" y="${y - 78}" width="34" height="42" rx="17" fill="${lit ? '#ffd45e' : '#4a4a7a'}"/><rect x="${wx - 9}" y="${y - 78}" width="9" height="44" rx="3" fill="${dc}"/><rect x="${wx + 34}" y="${y - 78}" width="9" height="44" rx="3" fill="${dc}"/><rect x="${wx - 6}" y="${y - 34}" width="46" height="9" rx="4" fill="#a8533a"/>${[0, 1, 2, 3].map(q => `<circle cx="${wx + 2 + q * 10}" cy="${y - 37}" r="5" fill="${['#ff8a73', '#ffd66b', '#fff', '#d9a8ff'][q]}"/>`).join('')}
      <path d="M${dx - 5} ${y + 2} V${y - 52} a27 27 0 0 1 54 0 V${y + 2}Z" fill="#b3a084"/><path d="M${dx} ${y + 2} V${y - 50} a22 22 0 0 1 44 0 V${y + 2}Z" fill="${m === 'now' ? '#ffc23d' : dc}"/><path d="M${dx + 22} ${y + 2} V${y - 70}" stroke="#00000026" stroke-width="3"/><path d="M${right ? x - 34 : x + w} ${y} h34 v9 h-34Z" fill="${stone(s.w)[3]}" opacity=".55"/>`;
  }
  function stairs(s, st) {
    const p = sPal(s.w), H = height(s), n = s.stops.length, gy = yAt(n - 1, H, s), C = stone(s.w), night = eve(s.w);
    let o = `<rect x="-900" width="2190" height="${H}" fill="${C[0]}"/>`;
    for (let y = 70, i = 0; y < H; y += 124, i++) o += `<path d="M-900 ${y} H0 Q195 ${y - 26} 390 ${y} H1290 V${y + 62} H390 Q195 ${y + 36} 0 ${y + 62} H-900Z" fill="${C[1]}" opacity=".5"/>`;
    const at = s.stops.findIndex(x => x === st.now), top = at >= 0 ? yAt(at, H, s) : s.stops.every(x => st.of(x) === 'done') ? -20 : H + 20;   // the steps already climbed
    for (let y = Math.ceil(H / 17) * 17, k = 0; y > -18; y -= 17, k++) { const x = stX(y, H), w = 84, walked = y > top; o += `<rect x="${n1(x - w / 2)}" y="${y}" width="${w}" height="18" fill="${walked ? (k % 2 ? '#ffd98a' : '#ffcf6b') : k % 2 ? C[2] : C[1]}"/><rect x="${n1(x - w / 2)}" y="${y + 12}" width="${w}" height="5" fill="${walked ? '#d99a1c' : C[3]}" opacity=".8"/>`; }
    for (let i = n - 2; i >= 0; i--) { const left = i % 2, y = yAt(i, H, s) + 34, b = k => left ? k : 390 - k;   // something green, or a lamp, across from each door
      if (s.stops[i] === st.now) continue; const j = (i + s.w) % 3;
      o += j === 0 ? A.cyp(b(26), y, 1.5, p) + A.tree(b(70), y + 4, 1.35, p) : j === 1 ? D.lamp(b(36), y) + D.flowers(left ? 58 : 290, y - 8, ['#ff8a73', '#ffd66b', '#d9a8ff'], p) : A.tree(b(48), y, 1.6, p) + D.flowers(left ? 64 : 284, y - 6, ['#fff', '#ffd66b'], p); }
    for (let i = n - 2; i >= 0; i--) o += doorHouse(i, s, st, H, p);
    // the landing
    const big = s.w === 45 || s.w === 60, ty = gy - 112;
    o += `<path d="M20 ${gy + 34} Q195 ${gy + 62} 370 ${gy + 34} V${ty - 40} Q195 ${ty - 76} 20 ${ty - 40}Z" fill="${C[2]}"/><path d="M20 ${gy + 34} Q195 ${gy + 62} 370 ${gy + 34} v9 Q195 ${gy + 71} 20 ${gy + 43}Z" fill="${C[3]}"/>` + A.cyp(48, ty + 30, 1.5, p) + A.cyp(344, ty + 30, 1.6, p) + D.lamp(66, gy + 22) + D.lamp(324, gy + 22) + table(195, ty + 12, big ? 1.12 : .92, p, night);
    if (big) o += D.bunting(ty - 34, ['#e8513f', '#ffc23d', '#1a6fa8', '#5a752b', '#b38be0']);
    return `<svg aria-hidden="true" viewBox="0 0 390 ${H}" preserveAspectRatio="none" class="rland">${o}</svg>`;
  }

  // ---------- one stretch ----------
  function land(s, p, st) {
    if (s.talo) return stairs(s, st);
    const H = height(s), n = s.stops.length, P = place(s.w, p), gy = yAt(n - 1, H, s), uid = 'r' + s.w;
    let o = `<rect x="-900" width="2190" height="${H}" fill="${P.land[1]}"/>`;
    const water = P.edge === 'quay' || P.edge === 'shore';
    for (let y = -30, i = 0; y < H; y += 150, i++) {
      const l = i % 2, a = y + (l ? 26 : -8), b = y + (l ? -8 : 26), up = d => `M-900 ${b + d} Q-600 ${y - 36 + d} -390 ${b + d} T0 ${a + d} Q195 ${y - 36 + d} 390 ${b + d} Q585 ${y + 62 + d} 780 ${a + d} T1290 ${b + d}`, cv = up(0);
      o += `<path d="${cv} V${H} H-900Z" fill="${P.land[i % 3]}"/>`;
      if (P.edge === 'wall') o += `<path d="${up(3)}" stroke="${p.stone}" stroke-width="8" fill="none"/><path d="${up(3)}" stroke="#00000022" stroke-width="8" stroke-dasharray="2 16" fill="none"/>`;
      if (P.edge === 'rows') for (const d of [28, 62, 96]) o += `<path d="${up(d)}" stroke="${seasonOf(s.w) === 2 ? mix(p.lav, '#8a8a7a', .6) : p.lav}" stroke-width="11" stroke-dasharray="1 15" stroke-linecap="round" fill="none" opacity=".75"/>`;
      if (P.edge === 'paved' || P.edge === 'quay') for (const d of [22, 60, 98]) o += `<path d="${up(d)}" stroke="#ffffff" stroke-width="3" stroke-dasharray="22 12" fill="none" opacity=".28"/>`;
    }
    const wob = (side, x, amp) => { side = 1290; let d = `M${side} 0`; for (let y = 0; y <= H + 60; y += 60) d += ` L${n1(x + Math.sin(y / 95 + s.w) * amp)} ${y}`; return d + ` L${side} ${H + 60}Z`; };
    if (water) {   // the sea runs along one side
      const side = 390, x = 338;
      o += `<path d="${wob(side, x - 12, 10)}" fill="${P.edge === 'shore' ? '#ffffffaa' : p.stone}"/><path d="${wob(side, x, 10)}" fill="${p.sea}"/>`;
      for (let y = 40; y < H; y += 74) o += `<path d="M${352 + (y % 3) * 5} ${y} h22" stroke="${p.sea2}" stroke-width="3" stroke-linecap="round"/>`;
      for (let y = 210, c = 0; y < H; y += 300, c++) o += D.boat(366, y, .95, p, ['#e8513f', '#ffc23d', '#8cc8ff'][c % 3]);
    }
    const X = i => xAt(i, n, s.w), pts = [[195, H + 30], ...s.stops.map((_, i) => [X(i), yAt(i, H, s)]), [195, -20]];
    const line = q => q.reduce((d, [x, y], i) => i ? d + `C${q[i - 1][0]} ${n1((q[i - 1][1] + y) / 2)} ${x} ${n1((q[i - 1][1] + y) / 2)} ${x} ${y} ` : `M${x} ${y} `, '');
    if (P.river) {   // the river crosses twice; the road goes over on bridges
      for (const at of [2.5, 8.5]) { if (at > n - 2) continue; const y = yAt(at, H, s), bx = (X(Math.floor(at)) + X(Math.ceil(at))) / 2;
        o += `<path d="M-900 ${y + 24} H-10 Q110 ${y - 26} 200 ${y} T400 ${y - 20} H1290" stroke="${p.sea}" stroke-width="40" fill="none"/><path d="M-900 ${y + 24} H-10 Q110 ${y - 26} 200 ${y} T400 ${y - 20} H1290" stroke="${p.sea2}" stroke-width="5" stroke-dasharray="26 40" stroke-linecap="round" fill="none"/>`;
        o += `<rect x="${n1(bx - 36)}" y="${n1(y - 34)}" width="72" height="66" rx="10" fill="${mix(p.stone, '#8a6a4a', .35)}"/>`; }
    }
    const road = P.road || (A.dark() ? mix('#f7e6bf', '#1a1d40', .34) : '#f7e6bf');
    o += `<path d="${line(pts)}" stroke="#0000002b" stroke-width="40" fill="none" stroke-linecap="round"/><path d="${line(pts)}" stroke="${road}" stroke-width="32" fill="none" stroke-linecap="round"/>`;
    if (P.edge === 'paved') o += `<path d="${line(pts)}" stroke="#ffffff" stroke-width="28" stroke-dasharray="3 13" fill="none" opacity=".35"/>`;
    if (placeOf(s.w) === 1) o += `<path d="${line(pts)}" stroke="#00000026" stroke-width="32" stroke-dasharray="2.5 11" fill="none"/>`;   // a boardwalk
    let wk = 0; s.stops.forEach((x, i) => { if (st.of(x) === 'done' || st.of(x) === 'now') wk = i + 1; }); if (st.of(s.stops[0]) === 'next' || st.of(s.stops[0]) === 'far') wk = 0;
    if (wk) o += `<path d="${line(pts.slice(0, wk + 1))}" stroke="var(--c5)" stroke-width="12" fill="none" stroke-linecap="round"/>`;
    if (document.documentElement.classList.contains('tab')) s.stops.forEach((x, i) => { const y = yAt(i, H, s); for (const [tx, dy, z] of [[-80, 40, 1.4], [-210, 0, 1.2], [-350, 60, 1.35], ...(water ? [] : [[470, 26, 1.3], [590, 62, 1.45], [715, 10, 1.2]])]) if ((i * 7 + tx + 900) % 3) o += (i + tx) % 4 ? A.tree(tx, y + dy, z, p) : A.cyp(tx, y + dy, z * 1.1, p); });
    // scenery on the free side, never on the water
    s.stops.forEach((x, i) => { if (i >= n - 1) return; const px = X(i), left = px > 195 || (px === 195 && i % 8 === 0) || water, free = left ? px : 390 - px;
      if (x.extra || free < 170 && !(px === 195) || x === st.now) return; o += P.deco(left, px, yAt(i, H, s) + 26, (i + s.w) % 4); });
    if (P.top) o += D.bunting(gy + 78, ['#e8513f', '#ffc23d', '#1a6fa8', '#5a752b', '#b38be0']);
    // the gate: a town arch over the road
    const gx = 195, w2 = p.wall;
    o += A.house(gx - 130, gy + 26, 42, 38, p, 1) + A.house(gx + 88, gy + 26, 44, 40, p, 1) + `<rect x="${gx - 62}" y="${gy - 68}" width="124" height="34" fill="${w2}"/><path d="M${gx - 62} ${gy - 34} h124" stroke="${p.stone}" stroke-width="5"/>${[0, 1, 2, 3, 4, 5].map(k => `<rect x="${gx - 62 + k * 22.2}" y="${gy - 80}" width="13" height="14" fill="${w2}"/>`).join('')}`;
    for (const x of [gx - 90, gx + 52]) o += `<rect x="${x}" y="${gy - 46}" width="38" height="74" fill="${w2}"/><path d="M${x - 3} ${gy - 46} L${x + 19} ${gy - 62} L${x + 41} ${gy - 46}Z" fill="${p.roof}"/><path d="M${x + 13} ${gy - 10} v-10 a6 6 0 0 1 12 0 v10Z" fill="${p.win}"/>`;
    if (P.top || s.w % 10 === 0) o += `<rect x="${gx - 14}" y="${gy - 128}" width="28" height="62" fill="${p.wall2}"/><path d="M${gx - 18} ${gy - 128} L${gx} ${gy - 154} L${gx + 18} ${gy - 128}Z" fill="${p.roof}"/><path d="M${gx - 6} ${gy - 96} v-12 a6 6 0 0 1 12 0 v12Z" fill="${p.win}"/>`;
    return `<svg aria-hidden="true" viewBox="0 0 390 ${H}" preserveAspectRatio="none" class="rland">${o}</svg>`;
  }
  // the next place starts with a soft edge, not a straight line
  function lip(nx, p) { if (nx.talo) { const C = stone(nx.w); return `<svg aria-hidden="true" class="rlip" viewBox="0 0 390 46" preserveAspectRatio="none"><path d="M-900 0 H1290 V22 H390 Q195 46 0 22 H-900Z" fill="${C[0]}"/>${[-4, 13].map((y, k) => `<rect x="153" y="${y}" width="84" height="18" fill="${k ? '#ffd98a' : '#ffcf6b'}"/><rect x="153" y="${y + 12}" width="84" height="5" fill="#d99a1c" opacity=".8"/>`).join('')}</svg>`; }
    const P = place(nx.w, p), H = height(nx), i = Math.floor((H + 30 - .01) / 150), road = P.road || (A.dark() ? mix('#f7e6bf', '#1a1d40', .34) : '#f7e6bf');
    return `<svg aria-hidden="true" class="rlip" viewBox="0 0 390 46" preserveAspectRatio="none"><path d="M-900 0 H1290 V20 H390 Q300 48 195 34 Q90 18 0 40 H-900Z" fill="${P.land[i % 3]}"/><path d="M195 -10 V35" stroke="#0000002b" stroke-width="40"/><path d="M195 -10 V35" stroke="${road}" stroke-width="32"/></svg>`; }
  const ICON = { i: 'sun', t: 'talk', g: 'bell', r: 'book', l: 'ear', w: 'pen' };
  function stones(s, st) {
    const H = height(s), n = s.stops.length, pct = v => n1(v / 3.9) + '%', c = colOf(s.w);
    return s.stops.map((x, i) => {
      const X = xAt(i, n, s.w), Y = yAt(i, H, s), m = st.of(x), nowIs = m === 'now', tx = esc(x.title), say = { done: 'done', now: 'start here', open: 'open', next: 'coming up', far: 'past the gate', wait: 'waiting for a recording' }[m];
      const ic = m === 'done' ? A.ic('check', 38, '#fff') : nowIs ? A.ic(x.kind === 'g' ? 'bell' : x.talo ? ICON[x.kind] : 'play', 42, '#fff', '#ffd66b') : A.ic(ICON[x.kind], 34, x.kind === 'i' ? 'var(--c5d)' : `var(--stk, var(--c${c}))`, 'var(--c5d)');
      let o = `<button class="rstone ${m === 'wait' ? 'next wait' : m} ${x.kind} ${x.talo ? 'door' : ''}" data-stop="${x.key}" style="left:${pct(X)}; top:${Y}px; --bc:var(--c${c}); --bd:var(--c${c}d)" aria-label="${tx}, ${say}"><span class="face ${nowIs ? 'apu' : ''}">${ic}</span></button>`;
      if (x.extra) { const left = X > 195, ex = X + (left ? -96 : 96), op = st.extraOpen(x), dn = !!SHEETS.get(st.p, x.w, x.extra + 100).done;
        o += `<span class="rdots" aria-hidden="true" style="left:${pct(Math.min(X, ex) + 24)}; top:${Y}px"></span><button class="rstone side ${op ? 'done' : 'next'}" data-extra="${x.w}-${x.extra}" style="left:${pct(ex)}; top:${Y}px; --bc:var(--c4); --bd:var(--c4d)" aria-label="Extra practice, ${dn ? 'done' : op ? 'if you like' : 'coming up'}"><span class="face">${A.ic(dn ? 'check' : 'leaf', 28, op ? '#fff' : 'var(--c4)', '#ffd66b')}</span></button>`; }
      if (nowIs) { const right = X < 190;
        o += `<button class="rlab ahp" data-stop="${x.key}" style="top:${Y}px; ${right ? `left:calc(${pct(X)} + 62px); right:10px` : `right:calc(${n1(100 - X / 3.9)}% + 62px); left:10px`}; ${right ? '' : 'justify-content:flex-end'}" tabindex="-1" aria-hidden="true"><span><b>${tx}</b><small>${x.talo ? { i: T().idea, r: T().read, l: T().listen, w: T().write, g: T().start }[x.kind] || T().q : x.kind === 'g' ? 'you made it to the gate' : `about ${x.min} min`}</small></span></button>
          <span class="rme" role="img" aria-label="You are here" style="left:calc(${pct(X)} + ${right ? -86 : 38}px); top:${Y - 50}px">${WL.avatarHTML(st.p, 40)}</span>`; }
      return o; }).join('');
  }

  // ---------- the page ----------
  let io = null, sig = '', first = true, view = null;
  const pal = () => A.palette('morning');
  function fill(el, st) { if (el.dataset.on === '1') return; const s = R.stretch(+el.dataset.w); el.dataset.on = '1'; el.querySelector('.rin').innerHTML = land(s, pal(), st) + `<div class="rst">${stones(s, st)}</div>`; }
  function header(s, st) {
    const c = st.count(s), far = st.of(s.stops[0]) === 'far';
    return `<b>${esc(s.title)}</b><span class="rbar"><i><u style="width:${Math.round(c.d / c.n * 100)}%"></u></i><em>${s.talo ? `${far ? 0 : c.d} / ${c.n}` : far ? `${c.n} stops` : `${c.d} of ${c.n}`}</em></span>`;
  }
  function road(draw, go) {
    const me = WL.me(), st = R.state(me), L = R.stretches(), at = st.cur ? st.i : L.length - 1, reach = st.atGate ? at + 1 : at;
    const sg = [me, st.now?.key, st.atGate, A.look(), A.dark(), L.length, L.map(x => st.count(x).d).join(), WL.avatarHTML(me, 20).length].join('|');
    if (sg === sig && $('.road')) return; const keep = $('.road') ? document.documentElement.scrollHeight - scrollY : null, fresh = first; sig = sg; first = false;
    document.body.classList.add('roadpage');
    const met = st.atGate && L[at + 1] && !(R.get(me).met || {})[L[at + 1].w];   // just arrived: the colour comes in now
    const sec = L.map((s, n) => { const far = n > reach, bloom = met && n === at + 1;
      return `<section class="rsec ${far || bloom ? 'grey' : ''}" data-w="${s.w}" style="height:${height(s)}px" aria-label="${esc(s.title)}${far ? ', past the gate' : ''}"><div class="rin"></div>${L[n + 1] ? `<div class="rlipw ${n + 1 > reach || met && n === at ? 'grey' : ''}">${lip(L[n + 1], pal())}</div>` : ''}
        <div class="rsign k${colOf(s.w)}" style="top:${height(s) - 58}px"><span>${esc(s.title)}</span></div></section>`; }).reverse().join('');
    const P0 = pal(), wet = reach < L.length - 1 || st.cur && !st.atGate, gnd = L[L.length - 1].talo ? stone(L[L.length - 1].w)[0] : place(L[L.length - 1].w, P0).land[0], top0 = wet ? '#c9c8ce' : mix(P0.sky2, '#ffffff', A.dark() ? 0 : .25);
    const more = `<section class="rmore ${wet ? 'grey' : ''}" style="background:linear-gradient(${top0}, ${wet ? '#dddcdf' : gnd}); color:${!wet && A.dark() ? '#fff' : '#1e1b3a'}"><button data-more><span class="face">${A.ic('sign', 40, 'var(--c1)', '#fff')}</span><b>More road coming</b><small>${st.end ? 'New stops show up here when the next week is ready. Tap for things to do now.' : 'The next weeks are still being written'}</small></button></section>`;
    draw({ h: 236, hz: .54, townx: .78, t: 'morning' }, `<div class="rban k${colOf((st.cur || L[at]).w)}"><div class="g" data-head></div><button data-all aria-label="See the whole road">${A.ic('sign', 30, '#ffd66b', '#fff')}</button></div>
      <div class="road">${more}${sec}</div><button class="rback" data-back hidden>${A.ic('pin', 24, 'var(--on5)', '#fff')}<span>Back to you</span></button>`);
    const app = $('#app'), secs = [...app.querySelectorAll('.rsec')], ban = $('.rban'), bk = $('[data-back]');
    io?.disconnect();
    io = new IntersectionObserver(es => { for (const e of es) { const el = e.target; if (e.isIntersecting) fill(el, st); else if (el.dataset.on === '1' && Math.abs(el.getBoundingClientRect().top) > innerHeight * 4 + el.offsetHeight) { el.dataset.on = ''; el.querySelector('.rin').innerHTML = ''; } } }, { rootMargin: '700px 0px' });
    secs.forEach(x => io.observe(x));
    const home = secs.find(x => +x.dataset.w === L[at].w); fill(home, st); const up = secs.find(x => +x.dataset.w === L[at + 1]?.w); if (up) fill(up, st);
    const target = () => { if (st.end) return Math.max(0, $('.rmore').getBoundingClientRect().top + scrollY - innerHeight * .34); const b = home.querySelector('.rstone.now') || home; return Math.max(0, b.getBoundingClientRect().top + scrollY - innerHeight * .56); };
    const jump = y => scrollTo({ top: y, behavior: 'auto' });
    if (keep != null && !fresh) jump(document.documentElement.scrollHeight - keep);   // new weeks are added at the top, so measure from the bottom
     else if (view) { const v = secs.find(x => +x.dataset.w === view); if (v) jump(v.getBoundingClientRect().bottom + scrollY - innerHeight * .8); view = null; } else jump(target());
    let seen = ''; const look = () => { if (!app.contains(ban)) return removeEventListener('scroll', look);
      const mid = innerHeight * .55, v = secs.find(x => { const r = x.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }) || (scrollY < 400 ? secs[0] : home), w = +v.dataset.w;
      if (seen !== w) { seen = w; const s = R.stretch(w); ban.className = `rban k${colOf(w)} ${v.classList.contains('grey') ? 'far' : ''}`; ban.querySelector('[data-head]').innerHTML = header(s, st); }
      const t = target(), off = Math.abs(scrollY - t) > innerHeight * .7; bk.hidden = !off; bk.classList.toggle('dn', scrollY < t); };
    addEventListener('scroll', look, { passive: true }); look();
    bk.onclick = () => scrollTo({ top: target(), behavior: Math.abs(scrollY - target()) < 2600 && WL.motion?.() !== 'off' ? 'smooth' : 'auto' });
    if (met) { const el = secs.find(x => +x.dataset.w === L[at + 1].w); setTimeout(() => { el.classList.add('bloom'); el.classList.remove('grey'); home.querySelector('.rlipw')?.classList.remove('grey'); R.met(me, L[at + 1].w); sig = ''; sig = sg; toast('You reached the gate. Look what’s past it!'); }, 900); }
    app.onclick = e => { const b = e.target.closest('[data-stop]'), x = e.target.closest('[data-extra]'); if (b) return sheet(b.dataset.stop); if (x) return extra(x.dataset.extra); if (e.target.closest('[data-all]')) return go('road'); if (e.target.closest('[data-more]')) return more2(st); };
  }
  // ---------- a stop's sheet ----------
  const lo = t => `<span class="rlo">${esc(t)}</span>`, rich = t => esc(t).replace(/\*([^*]+)\*/g, '<span class="rlo in">$1</span>');
  function sheet(key) {
    const st = R.state(), x = R.stopOf(key); if (!x) return; const m = st.of(x), c = colOf(x.w), done = m === 'done';
    if (m === 'far') return toast('Reach the town gate first. Or use Jump on the whole road.');
    const face = (ic, k = c) => `<span class="rface" style="background:var(--c${k}); box-shadow:0 6px 0 var(--c${k}d)">${A.ic(ic, 36, '#fff', '#ffd66b')}</span>`;
    if (x.talo) return taloStop(x, st, m);
    const top = (t, s, ic, k) => `<div class="row" style="flex-wrap:nowrap; gap:14px">${face(ic, k)}<div class="grow"><h2 style="font-size:24px">${t}</h2><div class="muted" style="font-weight:600">${s}</div></div>${S.closeB}</div>`;
    let h;
    if (x.kind === 'g') { const last = x.w === st.last;
      h = top('Town check', done ? 'You passed this one' : 'The end of this stretch', 'bell') + `<div class="rnote">${done ? 'You can take it again whenever you like.' : m === 'next' ? `Walk the stops before it first, or take it now if you know this part already.` : `Type phrases from “${esc(R.stretch(x.w).title)}”. Get 7 out of 10 right and ${last ? 'you finish this road' : 'the gate opens'}.`}</div><a class="bigbtn" href="quiz.html#lesson-${x.w}" style="margin-top:16px; justify-content:center"><b>${done ? 'Take it again' : 'Take the town check'}</b></a>`;
    } else {
      const ex = x.steps.find(s => s.t === 'see')?.items.find(p => p.en && p.jo.split(' ').length > 1) || x.steps.find(s => s.t === 'see')?.items[0];
      const sub = x.kind === 'i' ? `One new idea, about ${x.min} min` : `Everything from this lesson, about ${x.min} min`;
      const card = x.kind === 'i' ? `<div class="ridea"><div>${rich(x.idea.text)}</div>${ex ? `<div class="rex">${lo(ex.jo)}<small>${esc(ex.en)}</small></div>` : ''}</div>` : `<div class="ridea"><div>Mixed practice from “${esc(x.title)}”. You build a sentence, say a few aloud and write one of your own.</div></div>`;
      const older = !done && R.older(st.p, x, 1).length ? `<div class="rnote">${A.ic('leaf', 30, 'var(--c4)', 'var(--c5d)')}<span>Starts with a few you learned before, so nothing slips away</span></div>` : '';
      const prev = m === 'next' ? st.now : null;
      h = top(x.kind === 'i' ? esc(x.title) : 'Put it together', sub, ICON[x.kind], m === 'now' ? 1 : c) + card + (prev ? `<div class="rnote">Comes after “${esc(prev.title)}”</div>` : older)
        + (prev ? '' : `<a class="bigbtn" href="lesson.html#road-${x.key}" style="margin-top:16px; justify-content:center"><b>${done ? 'Walk it again' : 'Start'}</b></a>`)
        + (m === 'now' || m === 'open' ? (x.steps.filter(s => s.t === 'q' && s.q.kind !== 'free').length ? `<a class="rlink" href="lesson.html#road-${x.key}/know">I know this one already</a>` : '') : '');
    }
    S.up(h);
  }
  // 📖 a stop in a Hadzia-only week: in Hadzia, like the rest of it
  const T = () => window.COURSE?.T || {};
  function taloStop(x, st, m) {
    const t = T(), c = colOf(x.w), K = { i: t.idea, r: t.read, l: t.listen, w: t.write, t: t.q, g: t.test }[x.kind], k = m === 'now' ? 1 : c, prev = m === 'next' ? st.now : null, w0 = x.kind === 'w' ? x.steps.find(s => s.q)?.q : null;
    const top = `<div class="row" style="flex-wrap:nowrap; gap:14px"><span class="rface" style="background:var(--c${k}); box-shadow:0 6px 0 var(--c${k}d)">${A.ic(ICON[x.kind], 36, '#fff', '#ffd66b')}</span><div class="grow"><h2 style="font-size:24px">${esc(x.title)}</h2><div class="muted" style="font-weight:600">${K}</div></div>${S.closeB}</div>`;
    const line = x.kind === 'r' ? x.text.lines[0] : x.kind === 'i' ? x.idea.text : w0 ? w0.q : '', mine = w0 && (store.get('talo.write.p.' + st.p, null)?.items || {})[`${x.w}-${x.l}-${x.steps.find(s => s.q).ex}.${w0.n}`], rp = mine && window.COURSE?.replies(st.p).find(r => r.text === mine.text);
    const card = line ? `<div class="ridea">${x.kind === 'i' ? rich(line) : lo(line)}</div>` : '', ans = rp ? `<div class="rnote">${A.ic('talk', 30, 'var(--c4)', 'var(--c5d)')}<span><b>${esc(rp.r.by)}</b><br>${esc(rp.r.note || t.right)}</span></div>` : '';
    if (m === 'wait') return S.up(top + `<div class="rnote">${A.ic('mic', 30, 'var(--c1)', 'var(--c5d)')}<span>${t.wait} · Dada</span></div>`);
    const href = x.kind === 'g' ? `lesson.html#check-${x.w}` : `lesson.html#road-${x.key}`;
    S.up(top + card + ans + (prev && x.kind !== 'g' ? `<div class="rnote"><span>${t.wait} · ${esc(prev.title)}</span></div>` : `<a class="bigbtn" href="${href}" style="margin-top:16px; justify-content:center"><b>${m === 'done' ? t.again : t.start}</b></a>`));
  }
  function extra(id) { const [w, l] = id.split('-').map(Number), s = R.stretch(w), x = s.stops.find(y => y.extra === l), st = R.state();
    if (!st.extraOpen(x)) return toast('Opens when you get to the stop beside it');
    location.href = `lesson.html#w${w}-l${l + 100}`; }
  function more2(st) {
    if (!st.end) return toast('The next weeks are still being written');
    const b = (k, href, t, s, ic) => `<a class="hrow k${k}" href="${href}" style="margin-top:10px">${A.ic(ic, 40, `var(--c${k})`, 'var(--c5)')}<span class="g"><b>${t}</b><small>${s}</small></span></a>`;
    S.up(`<div class="row" style="flex-wrap:nowrap"><h2 class="grow">You’ve walked the whole road</h2>${S.closeB}</div><p class="muted" style="margin:6px 0 4px">New stops show up here when the next week is ready. Until then, this still counts for your day:</p>
      ${b(2, 'lesson.html#road-walk', 'A review walk', 'ten questions, the ones you missed first', 'leaf')}${b(1, 'flashcards.html', 'Cards', 'words that are due', 'cards')}${b(3, 'reader.html', 'A story', 'read one to the end', 'book')}`);
  }
  // ---------- the whole road ----------
  function whole(draw, go) {
    const st = R.state(), L = R.stretches(), C = [0, 1, 2, 3, 4], maxC = partOf(Math.min(60, L[L.length - 1].w));
    document.body.classList.remove('roadpage'); sig = ''; first = true;
    const row = (s, n) => { const c = st.count(s), k = colOf(s.w), m = n === st.i ? 'cur' : n < st.i ? 'was' : 'far', full = c.d === c.n;
      if (m === 'cur') return `<button class="rrow cur k${k}" data-go="${s.w}"><span style="flex:none">${WL.avatarHTML(st.p, 46)}</span><span class="g">${header(s, st)}</span></button>`;
      return `<div class="rrow ${m} k${k}"><button data-go="${s.w}" aria-label="${esc(s.title)}"><span class="num">${full ? A.ic('check', 24, '#fff') : s.w}</span><span class="g"><b>${esc(s.title)}</b><small>${full ? `all ${c.n} stops` : m === 'was' ? `${c.d} of ${c.n} stops` : `${c.n} stops`}</small></span>${m === 'was' && st.done(s.stops[c.n - 1]) ? A.ic('bell', 26, `var(--c${k})`, 'var(--c5d)') : ''}</button>${m === 'far' ? `<a class="pillb" href="quiz.html#lesson-${L[n - 1].w}" aria-label="Jump to ${esc(s.title)}">Jump</a>` : ''}</div>`; };
    const part = c => { const rows = L.map((s, n) => [s, n]).filter(([s]) => partOf(s.w) === c).reverse(), [en, jo] = SEASON[c], soon = !rows.length;
      return `<div class="rpart"><h2>${c > 2 ? 'The stairs' : `Grammar ${c + 1}`}</h2><span class="muted"><span class="rlo in">${jo}</span> · ${en}${soon ? ' · still being written' : ''}</span></div>${rows.map(([s, n]) => row(s, n)).join('')}`; };
    draw({ h: 236, hz: .54, townx: .76, t: 'morning' }, `<div class="hubsheet rall" style="margin-top:64px"><div class="row" style="flex-wrap:nowrap"><h2 class="grow" style="font-size:26px">The whole road</h2><button class="rnd" data-shut aria-label="Back to the road">${A.ic('x', 20, 'var(--ink)')}</button></div>
      <p class="muted" style="margin:0">Jump: take the town check just before a stretch. Pass it and you start there.</p>${[...C].reverse().filter(c => c <= Math.max(maxC + 1, 2)).map(part).join('')}<a class="rlink" href="settings.html#learn">Change how you learn</a></div>`);
    const app = $('#app'); app.onclick = e => { if (e.target.closest('[data-shut]')) return go(''); const b = e.target.closest('[data-go]'); if (b) { view = +b.dataset.go === st.cur?.w ? null : +b.dataset.go; go(''); } };
    const cur = app.querySelector('.rrow.cur'); if (cur) { const y = cur.getBoundingClientRect().top; if (y > innerHeight - 200) scrollTo(0, y + scrollY - innerHeight * .5); else scrollTo(0, 0); }
  }
  function leave() { if (!document.body.classList.contains('roadpage') && !io) return; io?.disconnect(); io = null; document.body.classList.remove('roadpage'); sig = ''; first = true; const a = $('#app'); if (a) a.onclick = null; }
  window.ROADMAP = { road, whole, leave, colOf, SEASON, land, height, place };
})();
