/* ⚔️ Conquest (v2.3.8): grown-up head-to-head map game. Page: conquest.html (Family → Conquest).
 * The 🧪 Testing page opens a separate test copy with test controls: CONQUEST.open(host, { test: true }).
 * Concept: project file claude/conquest-plan.md. Two players share a map of Madzeria; claim a spot by writing a Hadzia
 * sentence about it, take the other player's spot (once the map is full) by answering their sentence. Each retake
 * raises that spot's price. Most land when the timer runs out wins the round.
 * Data (v2.3.9): one move list per person 'talo.conquest.p.<name>', synced by sync.js; the game is rebuilt from all of them (see 'state'). Test copy: 'talo.conquest.t.<name>' (this phone only).
 * Phone-only test settings: 'talo.conquest.as' (play as A/B), 'talo.conquest.skew' (time travel).
 */
window.CONQUEST = (() => {
  let TEST = false, EXIT = null;
  const ASK = 'talo.conquest.as', SKEWK = 'talo.conquest.skew';
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const H = 3600e3, D = 24 * H;

  /* ---------- the map ---------- */
  const T = [
    ['duwesro',55,55,'M','forest','🌲'],['ogrol',148,38,'S','cave','🪨'],['eklesia',228,80,'B','church','⛪'],['vleji',338,52,'M','vineyard','🍇'],
    ['glëndzu',62,140,'S','spring','💧'],['cirpa',152,128,'S','well','🪣'],['ljatso',292,152,'B','olive grove','🫒'],['kabraso',378,128,'S','goat pen','🐐'],
    ['rētanka',26,212,'S','farm terrace','🌾'],['bleruliva',114,200,'S','olive tree','🌳'],['molo',202,196,'M','olive mill','⚙️'],['blerfiga',382,214,'S','fig tree','🌿'],
    ['čaviso',58,284,'M','lemon grove','🍋'],['ekol',150,262,'M','school','🏫'],['komune',246,258,'M','town hall','🏛️'],['šëmmiso',346,272,'S','flower field','🌼'],
    ['ort',24,352,'S','garden','🥕'],['bulanžri',114,334,'M','bakery','🥖'],['glohe',198,320,'M','fountain','⛲'],['merkado',292,346,'B','market','🧺'],['bušri',380,330,'S','butcher shop','🥩'],
    ['karjera',52,412,'S','lane','🪜'],['pōt',140,400,'S','post office','✉️'],['kafeso',214,406,'M','café','☕'],['patisri',318,416,'S','pastry shop','🧁'],['farmasi',386,398,'S','pharmacy','💊'],
    ['blerčavi',32,472,'S','lemon tree','🍋'],['jantso',118,462,'M','bridge','🌉'],['magazen',200,470,'S','shop','🛍️'],['slom',286,472,'S','alley','🏮'],['ğudan',372,476,'S','shore','🐚'],
    ['njuğos',62,536,'M','beach','🏖️'],['porto',236,534,'B','harbor','⚓'],
  ];
  const SZ = { B: { name: 'big', w: 2100, r: 16, f: 18, lab: 10.5 }, M: { name: 'medium', w: 800, r: 11.5, f: 12.5, lab: 9 }, S: { name: 'small', w: 0, r: 7.5, f: 8.5, lab: 7.5 } };
  const tiles = T.map(t => ({ id: t[0], x: t[1], y: t[2], s: t[3], en: t[4], ic: t[5] }));
  const byId = Object.fromEntries(tiles.map(t => [t.id, t]));
  function clip(poly, n, c) { const out = []; for (let i = 0; i < poly.length; i++) { const P = poly[i], Q = poly[(i + 1) % poly.length];
    const dp = n[0] * P[0] + n[1] * P[1] - c, dq = n[0] * Q[0] + n[1] * Q[1] - c;
    if (dp <= 0) out.push(P); if ((dp < 0) !== (dq < 0) && dp !== dq) { const k = dp / (dp - dq); out.push([P[0] + k * (Q[0] - P[0]), P[1] + k * (Q[1] - P[1])]); } } return out; }
  tiles.forEach(a => { let poly = [[-40, -500], [440, -500], [440, 800], [-40, 800]]; const wa = SZ[a.s].w;
    tiles.forEach(b => { if (a === b) return; const wb = SZ[b.s].w; poly = clip(poly, [2 * (b.x - a.x), 2 * (b.y - a.y)], (b.x * b.x + b.y * b.y) - (a.x * a.x + a.y * a.y) + wa - wb); }); a.poly = poly; a.nb = new Set(); });
  for (let i = 0; i < tiles.length; i++) for (let j = i + 1; j < tiles.length; j++) { let k = 0;
    for (const p of tiles[i].poly) for (const q of tiles[j].poly) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < .6) k++;
    if (k >= 2) { tiles[i].nb.add(tiles[j].id); tiles[j].nb.add(tiles[i].id); } }
  const pstr = p => p.map(v => v[0].toFixed(1) + ',' + v[1].toFixed(1)).join(' ');

  /* ---------- terrain (drawn once) ---------- */
  function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const COAST = 'M -40,592 C 20,588 60,586 100,580 C 140,574 170,566 196,556 C 212,549 222,546 238,546 C 256,546 270,552 286,556 C 310,560 330,540 350,520 C 368,505 390,500 440,496';
  const LAND = COAST + ' L 440,-500 L -40,-500 Z';
  const RIVER = 'M 168,-500 L 168,-140 C 160,-40 176,30 150,92 C 130,140 96,200 92,250 C 88,300 150,330 140,380 C 132,420 112,440 118,462 C 124,500 96,540 104,600';
  const ROADS = ['M 228,-500 L 228,62 C 232,130 192,160 202,196 C 210,226 246,236 246,258 C 246,286 206,296 198,320 C 214,334 262,330 292,346 C 286,380 232,388 214,406 C 210,440 238,470 236,530',
    'M 198,320 C 168,326 140,326 114,334 C 120,370 150,380 140,400 C 128,430 120,446 118,462 C 100,500 78,520 62,536',
    'M 292,346 C 330,340 360,334 380,330 M 246,258 C 290,240 300,200 292,152 M 214,406 C 260,420 300,416 318,416'];
  let TERR = '', SEA = '';
  function terrain() {
    const r = rng(7); let s = '';
    for (let i = 0; i < 14; i++) { const y = -260 + i * 30; let d = 'M -40,' + y; for (let x = -40; x <= 440; x += 40) d += ' Q ' + (x + 20) + ',' + (y + Math.sin(x / 37 + i) * 9 + i * 2) + ' ' + (x + 40) + ',' + (y + Math.cos(x / 53 + i * 1.7) * 7);
      s += `<path d="${d}" fill="none" stroke="#9c8a62" stroke-opacity="${Math.max(.05, .24 - i * .014)}" stroke-width="1"/>`; }
    for (let i = 0; i < 120; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 62, x = 55 + Math.cos(a) * d * 1.25, y = 40 + Math.sin(a) * d * .9; s += `<circle cx="${x}" cy="${y}" r="${5 + r() * 4}" fill="${r() < .5 ? '#86a466' : '#749556'}" fill-opacity=".8"/>`; }
    for (let i = 0; i < 11; i++) { const y = 22 + i * 7; s += `<path d="M ${296 + i * 1.5},${y} L ${380 + i * 1.5},${y - 8}" stroke="#7a5b8c" stroke-width="2" stroke-dasharray="2.5 2" stroke-linecap="round" opacity=".7"/>`; }
    const terr = (cx, cy, w, h, rows, col) => { for (let j = 0; j < rows; j++) { const y = cy - h / 2 + j * (h / rows);
      s += `<path d="M ${cx - w / 2},${y + 5} Q ${cx},${y + 11} ${cx + w / 2},${y + 5}" fill="none" stroke="#b49a68" stroke-opacity=".55" stroke-width="1"/>`;
      for (let x = cx - w / 2 + 6; x < cx + w / 2 - 4; x += 9 + r() * 3) s += `<circle cx="${x}" cy="${y + Math.sin((x - cx) / w * 3) * 1.5 + 2}" r="${2.4 + r() * .9}" fill="${col}" stroke="#4d5a2c" stroke-opacity=".5" stroke-width=".6"/>`; } };
    terr(292, 150, 110, 92, 8, '#7f8c4b'); terr(114, 198, 58, 44, 4, '#7f8c4b'); terr(30, 214, 50, 60, 5, '#8e9a52');
    for (let i = 0; i < 46; i++) { const x = 58 + (r() - .5) * 84, y = 284 + (r() - .5) * 62; s += `<circle cx="${x}" cy="${y}" r="3.3" fill="#9fb24a"/><circle cx="${x + 1}" cy="${y - 1}" r="1.1" fill="#f1d93c"/>`; }
    for (let i = 0; i < 70; i++) { const x = 346 + (r() - .5) * 58, y = 272 + (r() - .5) * 44; s += `<circle cx="${x}" cy="${y}" r="1.4" fill="${['#f2c230', '#e86f8c', '#fff', '#b38be0'][i % 4]}"/>`; }
    for (let i = 0; i < 5; i++) s += `<rect x="${10 + i * 7}" y="338" width="4.5" height="26" rx="2" fill="#a9874f" opacity=".55"/>`;
    s += `<path d="${RIVER}" fill="none" stroke="#6aaed0" stroke-width="7" stroke-linecap="round"/><path d="${RIVER}" fill="none" stroke="#a9d8ec" stroke-width="3" stroke-linecap="round"/>`;
    ROADS.forEach(d => { s += `<path d="${d}" fill="none" stroke="#c7b088" stroke-width="6.5" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fbf5e6" stroke-width="4" stroke-linecap="round"/>`; });
    for (let i = 0; i < 150; i++) { const a = r() * 6.28, d = Math.sqrt(r()); const x = 228 + Math.cos(a) * d * 165, y = 382 + Math.sin(a) * d * 118;
      if (y > 520 || y < 230 || (x < 80 && y < 400)) continue; const w = 6 + r() * 5, h = 5 + r() * 3.5, rot = (r() - .5) * 40;
      s += `<g transform="translate(${x},${y}) rotate(${rot})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx=".8" fill="${r() < .25 ? '#efe2c7' : '#e09a6f'}" stroke="#a85a36" stroke-width=".5"/></g>`; }
    s += `<rect x="214" y="64" width="28" height="18" rx="2" fill="#efe2c7" stroke="#a85a36" stroke-width=".7"/>`;
    s += `<path d="M -40,592 C 20,588 60,586 100,580 C 140,574 170,566 196,556 L 192,546 C 160,560 120,566 80,570 C 40,574 0,576 -40,578 Z" fill="#f3dfa6" opacity=".9"/>`;
    TERR = s;
    const r2 = rng(3); let w = '';
    for (let i = 0; i < 90; i++) { const x = -30 + r2() * 460, y = 560 + r2() * 360; w += `<path d="M ${x},${y} q 4,-3 8,0 q 4,3 8,0" fill="none" stroke="#fff" stroke-opacity="${.25 + r2() * .25}" stroke-width="1.1"/>`; }
    w += `<path d="M 238,546 L 238,584 L 262,584" fill="none" stroke="#8a6a46" stroke-width="4"/>`;
    [[214, 578, -10], [270, 598, 8], [200, 606, 4], [320, 620, -6]].forEach(([x, y, a]) => { w += `<g transform="translate(${x},${y}) rotate(${a})"><path d="M -9,0 Q 0,6 9,0 Z" fill="#fff" stroke="#6b5a40" stroke-width=".7"/><path d="M 0,-1 L 0,-12 L 7,-2 Z" fill="#fffaf0" stroke="#6b5a40" stroke-width=".5"/></g>`; });
    SEA = w;
  }

  /* ---------- state (v2.3.9): each player keeps their own list of moves; the game is rebuilt from both lists ----------
   * Why: one shared save let two phones overwrite each other (a takeover vanished). Now each person only ever writes
   * their own key 'talo.conquest.p.<name>' = { t, ev: [{ id, gid, at, by, k, … }] }; sync.js copies every key, newest t
   * wins per key, so no move is lost. Two moves on the same spot at once: the earlier one counts, the later one shows as
   * "didn't count" and costs no move. The test copy uses 'talo.conquest.t.<name>' (this phone only). */
  const DEF = { claim: { S: 3, M: 5, B: 8 }, land: { S: 1, M: 3, B: 5 }, step: 2, hours: 36, attackAnytime: false, start: 4, cap: 8, regenH: 2, slip: 2, mercy: 80 };
  // v2.3.9: each round picks one pair of homes at opposite ends (same size, so it's fair), sides at random
  const HOMES = [['eklesia', 'porto'], ['vleji', 'njuğos'], ['kabraso', 'blerčavi'], ['rētanka', 'farmasi'], ['ogrol', 'ğudan']];
  const pickHomes = () => { const h = HOMES[Math.floor(Math.random() * HOMES.length)], f = Math.random() < .5; return { A: h[f ? 1 : 0], B: h[f ? 0 : 1] }; };
  const EARN = new Set(['lesson', 'extra', 'quiz', 'cards', 'story', 'grammar']);   // finishing one of these earns a move
  const now = () => Date.now() + (TEST ? ls.get(SKEWK, 0) || 0 : 0);
  const rid = () => Math.random().toString(36).slice(2, 10);
  const clone = o => JSON.parse(JSON.stringify(o));
  function names() { const p = WL.people(), me = WL.me(); const a = me || p[0] || 'Player 1'; return { A: a, B: p.find(n => n !== a) || 'Player 2' }; }
  let S = null, showCodes = false, PFX = 'talo.conquest.p.';
  const SEENK = 'talo.conquest.seen';
  const me = () => { const f = TEST && ls.get(ASK, null); if (f === 'A' || f === 'B') return f; return WL.me() === S.players.B ? 'B' : 'A'; };
  const watching = () => !TEST && ![S.players.A, S.players.B].includes(WL.me());   // someone else in the family: can look, can't play
  const other = p => p === 'A' ? 'B' : 'A';
  const nm = p => S.players[p];
  const youOr = p => p === me() && !watching() ? 'You' : nm(p);
  const slotOf = n => n === S.players.A ? 'A' : n === S.players.B ? 'B' : null;
  const held = id => !!S.hold?.[id];
  const isHome = id => S.plant[id]?.home;
  const landOf = p => tiles.filter(t => S.own[t.id] === p && !held(t.id)).reduce((a, t) => a + S.cfg.land[t.s], 0);
  const totalLand = () => tiles.reduce((a, t) => a + S.cfg.land[t.s], 0);
  const full = () => tiles.every(t => S.own[t.id]);
  const price = id => S.cfg.claim[byId[id].s] + S.cfg.step * (S.flips[id] || 0);
  const canAttack = () => full() || S.cfg.attackAnytime;
  const borders = (id, p) => [...byId[id].nb].some(n => S.own[n] === p);
  const takeable = p => tiles.filter(t => S.own[t.id] === other(p) && borders(t.id, p) && !held(t.id) && !isHome(t.id)).map(t => t.id);
  const claimable = p => tiles.filter(t => !S.own[t.id] && borders(t.id, p)).map(t => t.id);
  const holds = () => Object.keys(S.hold || {});
  const invited = () => !!S?.invite;   // a challenge waiting for the other player to accept (the clock hasn't started)
  const over = () => !invited() && (!!S.done || now() >= S.end);
  function left() { if (invited()) return 'waiting'; if (S.done?.mercy) return 'over'; const ms = Math.max(0, S.end - now()), d = Math.floor(ms / D), h = Math.floor(ms % D / H), m = Math.floor(ms % H / 60e3);
    return ms <= 0 ? 'over' : d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`; }
  const ago = t => { const m = Math.round((now() - t) / 60e3); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago'; };

  // ----- moves: start with 4; 1 comes back every 2 hours (up to 8); learning and losing a spot add extra moves on top -----
  const earned = p => { if (!S.start) return 0; try { return (WL.usage(nm(p))?.done || []).filter(d => d.t >= S.start && d.t <= (S.done?.at || Infinity) && (EARN.has(d.k) || d.k === 'stop')).reduce((s, d) => s + (d.k === 'stop' ? .5 : 1), 0) | 0; } catch { return 0; } };
  function moveState(p, T) {
    const c = S.cfg, R = Math.max(1, c.regenH) * H; let bank = c.start, t0 = S.start, extraUsed = 0;
    const adv = t => { if (bank >= c.cap) { t0 = t; return; } const k = Math.floor((t - t0) / R); if (k > 0) { bank = Math.min(c.cap, bank + k); t0 = bank >= c.cap ? t : t0 + k * R; } };
    for (const t of S.spent[p]) { adv(t); if (bank > 0) bank--; else extraUsed++; }
    adv(T);
    const extra = Math.max(0, (S.bonus[p] || 0) + earned(p) - extraUsed);
    return { n: bank + extra, bank, extra, next: bank >= c.cap ? 0 : t0 + R };
  }
  const movesLeft = p => !S.start || invited() || over() ? 0 : moveState(p, now()).n;
  const mvNext = p => { if (!S.start || over()) return ''; const st = moveState(p, now()); if (!st.next) return ''; const m = Math.max(1, Math.ceil((st.next - now()) / 60e3)); return ` · next in ${m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + 'm'}`; };

  // ----- the event lists -----
  function allEv() {
    const out = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(PFX)) (ls.get(k, null)?.ev || []).forEach(e => out.push(e)); } } catch {}
    return out.sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  }
  function emit(k, data = {}, by) {
    const n = by || (S ? nm(me()) : WL.me()); if (!n) return;
    const key = PFX + n, L = ls.get(key, null) || { ev: [] };
    L.ev.push({ id: rid(), gid: S?.gid, at: now(), by: n, k, ...data });
    if (L.ev.length > 800) L.ev = L.ev.slice(-800);
    L.t = Date.now(); ls.set(key, L);
    rebuild(); if (!TEST) trySync();
  }
  // which game is on: the newest challenge that wasn't cancelled (one I'm in, if there is one)
  function pickGame(ev) {
    const gone = new Set(ev.filter(e => e.k === 'cancel').map(e => e.gid)), meN = WL.me();
    const games = ev.filter(e => e.k === 'new' && !gone.has(e.gid));
    return (TEST ? null : [...games].reverse().find(g => g.A === meN || g.B === meN)) || games[games.length - 1] || null;
  }
  function startAt(t) { S.invite = null; S.start = t; S.end = t + S.cfg.hours * H; for (const p of ['A', 'B']) if (S.plant[S.homes[p]]) S.plant[S.homes[p]].at = t; }
  function rebuild() {
    const ev = allEv(), g = pickGame(ev);
    if (!g) { S = null; return; }
    const cfg = Object.assign(clone(DEF), g.cfg || {});
    S = { gid: g.gid, round: g.round || 1, players: { A: g.A, B: g.B }, cfg, series: g.series || { A: 0, B: 0 }, start: null, end: null,
      invite: { at: g.at, by: g.A === g.by ? 'A' : 'B' }, own: {}, flips: {}, plant: {}, log: [], used: { A: [], B: [] }, done: null, hold: {},
      bonus: { A: 0, B: 0 }, spent: { A: [], B: [] } };
    S.homes = g.homes || { A: 'eklesia', B: 'porto' };
    for (const p of ['A', 'B']) { S.own[S.homes[p]] = p; S.plant[S.homes[p]] = { by: p, text: '', at: g.at, pts: 0, home: true, hist: [] }; }
    if (g.go) startAt(g.at);
    for (const e of ev) if (e.gid === g.gid && e.k !== 'new') applyEv(e);
    // time's up (and nothing on hold): the round is over
    if (!S.done && !S.invite && now() >= S.end && !holds().length) { const a = landOf('A'), b = landOf('B'); S.done = { w: a === b ? null : a > b ? 'A' : 'B', a, b, at: S.end }; }
  }
  const mercyCheck = (p, t) => { if (!S.done && landOf(p) * 100 > S.cfg.mercy * totalLand()) S.done = { w: p, a: landOf('A'), b: landOf('B'), at: t, mercy: true }; };
  function applyEv(e) {
    const p = slotOf(e.by), t = e.at, id = e.tile;
    const live = () => p && !S.invite && S.start && !S.done && t < S.end;
    const miss = why => S.log.push({ at: t, by: p, kind: 'miss', id, text: e.text || '', why });
    switch (e.k) {
      case 'accept': if (S.invite && p && p !== S.invite.by) startAt(t); break;
      case 'decline': if (S.invite && p && p !== S.invite.by) S.invite.no = t; break;
      case 'reinvite': if (S.invite && p === S.invite.by) S.invite = { at: t, by: p }; break;
      case 'claim': case 'take': {
        if (!live()) { if (p && S.start) miss('the round was over'); break; }
        const ok = e.k === 'claim' ? !S.own[id] && borders(id, p) && e.pts >= price(id)
          : S.own[id] === other(p) && borders(id, p) && !held(id) && !isHome(id) && canAttack() && e.pts >= price(id);
        if (!ok) { miss(S.own[id] === p ? 'it was already yours' : S.own[id] ? `${nm(S.own[id])} got there first` : 'the map changed first'); break; }
        S.spent[p].push(t);
        const prev = S.plant[id], need = price(id), victim = S.own[id];
        if (e.k === 'take') { S.flips[id] = (S.flips[id] || 0) + 1; S.bonus[victim] = (S.bonus[victim] || 0) + 1; }   // losing a spot gives you a move back
        const keep = prev ? { by: prev.by, text: prev.text, at: prev.at, pts: prev.pts, need: prev.need, hist: prev.hist } : null;
        S.own[id] = p; S.plant[id] = { by: p, text: e.text, at: t, pts: e.pts, need, hist: [...(prev?.hist || []), { by: p, pts: e.pts, at: t }].slice(-12), prev: keep, take: e.k === 'take' };
        S.used[p] = [...new Set([...S.used[p], ...(e.ids || [])])];
        S.log.push({ at: t, by: p, kind: e.k, id, text: e.text, pts: e.pts });
        mercyCheck(p, t); break;
      }
      case 'flag': {
        if (!live()) break;
        const w = S.own[id];
        if (!w || w === p || held(id) || isHome(id) || !S.plant[id]?.text) break;
        S.spent[p].push(t);
        S.hold[id] = { by: p, writer: w, code: e.code, at: t };
        S.log.push({ at: t, by: p, kind: 'flag', id, text: S.plant[id].text }); break;
      }
      case 'settle': {
        const Hd = S.hold[id]; if (!Hd || Hd.writer !== p) break;
        const pl = S.plant[id];
        if (e.how === 'void') { if (pl?.take && S.flips[id]) S.flips[id]--;
          if (pl?.prev?.by) { S.own[id] = pl.prev.by; S.plant[id] = { ...pl.prev, prev: null }; } else { delete S.own[id]; delete S.plant[id]; } }
        else if (e.how === 'fix') { S.plant[id] = { ...pl, text: e.text, pts: e.pts, at: t }; S.used[p] = [...new Set([...S.used[p], ...(e.ids || [])])]; }
        delete S.hold[id];
        S.log.push({ at: t, by: p, kind: 'settle', id, text: e.how === 'void' ? "❌ Doesn't count" : e.how === 'fix' ? '✏️ Fixed: ' + e.text : '✅ It stands', pts: e.how === 'fix' ? e.pts : undefined });
        if (S.own[id]) mercyCheck(S.own[id], t); break;
      }
      case 'tst': {   // 🧪 test copy only
        if (e.op === 'fill') for (const [i, q] of Object.entries(e.assign || {})) { if (S.own[i]) continue; S.own[i] = q; S.plant[i] = { by: q, text: `(test) ${i}`, at: t, pts: price(i), need: price(i), hist: [{ by: q, pts: price(i), at: t }] }; }
        else if (e.op === 'flip') ['merkado', 'porto', 'eklesia', 'ljatso'].forEach(i => S.flips[i] = (S.flips[i] || 0) + 1);
        else if (e.op === 'end') S.end = t - 1;
        else if (e.op === 'cfg') { S.cfg = Object.assign(S.cfg, e.cfg); if (S.start) S.end = S.start + S.cfg.hours * H; }
        else if (e.op === 'refill' && e.p) S.bonus[e.p] = (S.bonus[e.p] || 0) + S.cfg.cap;
        else if (e.op === 'name' && e.p) S.players[e.p] = e.n;
        break;
      }
    }
  }
  const seriesNow = () => { const s = { ...S.series }; if (S.done?.w) s[S.done.w]++; return s; };
  const seen = () => (ls.get(SEENK, {}) || {})[S.gid + ':' + me()] || 0;
  const markSeen = () => { const o = ls.get(SEENK, {}) || {}; o[S.gid + ':' + me()] = now(); ls.set(SEENK, o); };
  const settle = () => {};
  const trySync = () => { try { window.SYNC?.syncNow?.(); } catch {} };


  /* ---------- the reader (rule-based, from the app's word list + grammar rules in core.js) ---------- */
  const SMALL = /pronoun|particle|preposition|ending|prefix|demonstrative|conjunction|interjection|question/i;
  const KW = new Set(['kela', 'kulom', 'kamas', 'kohra', 'kalra', 'kluhem', 'kula', 'kani']);
  const MOVES = {
    PST: ['past', '-ka', 'mağika pųwan', '(I) ate bread'], FUT: ['future', '-ši', 'mağiši pųwan', "(I)'ll eat bread"], WOULD: ['would', '-kaši', 'vamkaši fe ūfo', "(I)'d like some water"],
    CMD: ['command', '-šta', 'mağišta pųwan!', 'eat the bread!'], LETS: ["let's", 'šta … hi', 'šta maği hi', "let's eat"], ASP: ['already / in the middle of', 'uce / ona', 'uce maği pųwan', "(I)'ve eaten bread"],
    CMP: ['comparison', 'zan … ği', 'zan bru baši ği mwa', 'Dad is bigger than me'], Q: ['question', 'ğa / k-word', 'ğa mağika pųwan?', 'did (you) eat bread?'],
    NOT: ['not', 'nie', 'nie maği fegu', "(I) don't eat meat"], IF: ['if', 'si', 'si pelda to, mağišta pųwan!', "if you're hungry, eat bread!"],
    CL: ['joined clause', 'da / o + verb', 'anze da ven baši', '(I) think Dad is coming'],
  };
  const fold = s => (WL.fold ? WL.fold(s) : s.toLowerCase());
  function read(text) {
    const src = String(text || ''), ms = [...src.matchAll(WL.tokenRe)], toks = ms.map(m => m[0]);
    const rows = ms.map((m, i) => { const t = m[0], r = WL.analyze(t); const e = r.best ? WL.rootEntry(r.best) : null;
      const gap = i ? src.slice(ms[i - 1].index + ms[i - 1][0].length, m.index) : '';
      return { t, r, e, tags: r.best?.tags || [], f: fold(r.clean), brk: i === 0 || /[,.!?;:"“”]/.test(gap), ap: /'/.test(t) }; });
    const map = { PST: '(past)', FUT: '(will)', CMD: '(!)', WOULD: '(would)', NOUN: '-ness', DESC: '-y', DIM: '(little)', DOER: '-er', PLACE: '-place', TOOL: '-tool', OPP: 'un-', AGAIN: 're-' };
    const lit = rows.map(x => x.r.best ? WL.glossOf(x.r.best).replace(/-?\b(PST|FUT|CMD|WOULD|NOUN|DESC|DIM|DOER|PLACE|TOOL|OPP|AGAIN)\b/g, m => ' ' + map[m.replace('-', '')]).replace(/-/g, ' ').replace(/\./g, ' ') : '[' + x.t + '?]').join(' ').replace(/\s+/g, ' ').trim();
    const known = rows.filter(x => x.e), unknown = rows.filter(x => !x.r.best).map(x => x.t);
    const ids = [...new Set(known.map(x => x.e.id))];
    const content = new Set(known.filter(x => !SMALL.test(x.e.pos || '') && x.e.word.length > 2).map(x => x.e.id));
    const isV = x => x && (WL.isVerb(x.e) || x.tags.some(g => /PST|FUT|WOULD|CMD/.test(g)));
    const moves = new Set();
    rows.forEach((x, i) => {
      x.tags.forEach(g => { if (MOVES[g]) moves.add(g); });
      const is = (...ws) => ws.some(w => x.f === fold(w));
      if (is('šta')) moves.add('LETS');
      if (is('uce', 'ona')) moves.add('ASP');
      if (is('zan', 'zam', 'can', 'cam', 'ğuwis')) moves.add('CMP');
      if (is('ğa', ...KW)) moves.add('Q');
      if (is('nie', 'ūwin', 'nu')) moves.add('NOT');
      if (is('si', 'komsi')) moves.add('IF');
      if (is('da', 'o') && isV(rows[i + 1])) moves.add('CL');
    });
    return { toks, rows, lit, ids, content, unknown, moves: [...moves] };
  }
  // ---------- grammar checks: only rules the reader can check reliably (grammar.md §2, §4, §5, §7, §0 liaisons) ----------
  const LIA = { a: 'd', e: 'd', 'ğa': 'r', i: 'n', u: 'm', da: 'l', ze: 'l', o: 'l', pa: 'l', 'ği': 's', tse: 'l' };
  const JOIN = ['da', 'si', 'komsi', 'me', 'donk', 'i', 'u', 'o', 'pa', 'ije', 'afa', 'an', 'cri', 'tse'];
  const BEFORE = /before-noun/i;
  function slips(R) {
    const rows = R.rows, out = [], F = w => fold(w);
    const pos = x => (x?.e?.pos || '').toLowerCase();
    const tensed = x => x && x.tags.some(g => /PST|FUT|WOULD|CMD/.test(g));
    const verb = x => x && (tensed(x) || (WL.isVerb(x.e) && !/adverb/.test(pos(x))));
    const noun = x => x && /^noun|family/.test(pos(x)) && !tensed(x);
    const adjAfter = x => x && /adjective/.test(pos(x)) && !BEFORE.test(pos(x)) && !tensed(x);
    // clauses: split at punctuation and joiners
    const cl = []; let cur = [];
    rows.forEach((x, i) => { if ((x.brk || JOIN.some(j => x.f === F(j))) && cur.length) { cl.push(cur); cur = []; } if (!JOIN.some(j => x.f === F(j))) cur.push(i); });
    if (cur.length) cl.push(cur);
    for (const c of cl) {
      const X = c.map(i => rows[i]);
      // verb first: a noun opening the clause straight before its verb
      if (X.length > 1 && noun(X[0]) && verb(X[1])) out.push([`Verb first: <i>${esc(X[1].t)} … ${esc(X[0].t)}</i>`, 'Hadzia puts the verb first (verb, object, subject).']);
      // tense only on the first verb
      const fv = X.findIndex(verb);
      X.forEach((x, k) => { if (k > fv && fv >= 0 && tensed(x)) out.push([`Ending on <i>${esc(x.t)}</i>`, 'Tense and commands go on the first verb only; the second verb stays bare.']); });
      // nie before the verb
      X.forEach((x, k) => { if (k > 0 && x.f === F('nie') && verb(X[k - 1]) && X[k + 1]) out.push([`<i>nie</i> after <i>${esc(X[k - 1].t)}</i>`, `<i>nie</i> goes right before the verb: <i>nie ${esc(X[k - 1].t)}</i>.`]); });
      // ze before the noun
      X.forEach((x, k) => { if (x.f === F('ze') && (!X[k + 1] || verb(X[k + 1]) || /pronoun/.test(pos(X[k + 1])))) out.push(['<i>ze</i> with no noun after it', '<i>ze</i> goes right before the noun: <i>ze pųwan</i>.']); });
      // describers after the noun (except the before-noun group); a describer opening the clause is the verb ("is …")
      X.forEach((x, k) => { if (k > 0 && adjAfter(x) && noun(X[k + 1]) && (verb(X[k - 1]) || /preposition|number/.test(pos(X[k - 1])) || ['ze', 'nuge', 'nōmar'].some(w => X[k - 1].f === F(w))))
        out.push([`<i>${esc(x.t)} ${esc(X[k + 1].t)}</i>`, `Describers go after the noun: <i>${esc(X[k + 1].t)} ${esc(x.t)}</i>.`]); });
    }
    // v2.4.4: after a preposition or da, I / you / he-she take the stressed forms mwa / twa / luwi (grammar.md §6)
    const STR = { sa: 'mwa', to: 'twa', 'ža': 'luwi' };
    rows.forEach((x, k) => { const n = rows[k + 1], w = n && n.t.normalize('NFC').toLowerCase();
      if (n && !n.brk && STR[w] && (/preposition/.test(pos(x)) || x.f === F('da')) && !tensed(x)) out.push([`<i>${esc(x.t)} ${esc(n.t)}</i>`, `After a small word, the stressed form: <i>${esc(x.t)} ${STR[w]}</i>.`]); });
    // liaisons: small words before a vowel bring back their hidden sound (no liaison before a silent ç)
    rows.forEach((x, k) => { const h = LIA[Object.keys(LIA).find(w => F(w) === x.f && x.t.toLowerCase() === w) ?? ''], n = rows[k + 1];
      if (h && n && !n.ap && !n.brk && /^[aeiouëāēīōū]/i.test(n.t)) out.push([`<i>${esc(x.t)} ${esc(n.t)}</i>`, `Liaison: <i>${esc(x.t)} ${h}'${esc(n.t)}</i>.`]); });
    return out;
  }
  // score for player p; target tile id; mode 'claim'|'take'
  function score(text, p, id, mode) {
    const R = read(text), used = new Set(S.used[p] || []);
    const tile = WL.find(id)[0];
    const fresh = R.ids.filter(i => !used.has(i));
    const parts = [[`${R.ids.length} different word${R.ids.length === 1 ? '' : 's'}`, R.ids.length]];
    if (fresh.length) parts.push([`New for you this round: ${fresh.slice(0, 4).map(i => WL.words().find(w => w.id === i)?.word).filter(Boolean).map(esc).map(w => '<i>' + w + '</i>').join(', ')}${fresh.length > 4 ? '…' : ''}`, fresh.length]);
    R.moves.forEach(m => parts.push([`Harder move: ${MOVES[m][0]} (<i>${esc(MOVES[m][1])}</i>)`, 2]));
    // v2.5.0: slips are shown with a Fix it and the rule; they never cost points
    const sl = window.TG ? TG.check(text).filter(x => !/isn't in the word list/.test(x.msg)) : slips(R).map(([msg, why]) => ({ msg, why }));
    const pts = Math.max(0, parts.reduce((a, x) => a + x[1], 0));
    const checks = [];
    const hasTile = tile && R.rows.some(x => x.e?.id === tile.id || x.f === fold(id));
    if (mode !== 'take') checks.push([hasTile, `Uses the spot's word <i>${esc(id)}</i>`]);
    if (mode === 'take') { const prev = read(S.plant[id]?.text || ''); const shared = [...R.content].filter(i => prev.content.has(i));
      const w = shared.map(i => WL.words().find(x => x.id === i)?.word).filter(Boolean);
      checks.push([shared.length > 0, shared.length ? `Answers ${esc(nm(S.own[id]))}: <i>${esc(w.join(', '))}</i>` : `Pick up a word from ${esc(nm(S.own[id]))}'s sentence`]); }
    if (R.unknown.length) checks.push([null, `The reader can't follow: <i>${esc(R.unknown.join(', '))}</i> (no points)`]);
    const need = mode === 'fix' ? (S.plant[id]?.need || price(id)) : price(id);
    return { R, pts, parts, checks, need, ok: pts >= need && checks.every(c => c[0] !== false), fresh, sl };
  }

  /* ---------- map svg ---------- */
  const COL = { A: '#4b3fc7', B: '#e0703f' };
  let uid = 0;
  function mapSVG(o) {
    if (!TERR) terrain();
    const id = 'q' + (++uid), own = S.own;
    let s = `<svg class="cqmap" viewBox="${o.vb || '-5 -150 410 888'}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>
      <linearGradient id="sea${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stop-color="#8fd0e4"/><stop offset="1" stop-color="#3f93bb"/></linearGradient>
      <linearGradient id="land${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd3a6"/><stop offset=".35" stop-color="#e6dfbf"/><stop offset="1" stop-color="#f3e8cc"/></linearGradient>
      <clipPath id="lc${id}"><path d="${LAND}"/></clipPath>
      ${['A', 'B'].map(p => `<filter id="ring${p}${id}" x="-5%" y="-5%" width="110%" height="110%"><feComponentTransfer in="SourceAlpha" result="a"><feFuncA type="linear" slope="30"/></feComponentTransfer><feMorphology in="a" operator="dilate" radius="2" result="d"/><feComposite in="d" in2="a" operator="out" result="ring"/><feFlood flood-color="${COL[p]}"/><feComposite in2="ring" operator="in" result="rc"/><feMerge><feMergeNode in="rc"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`).join('')}
      <filter id="sh${id}" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.4" flood-color="#3a2a10" flood-opacity=".35"/></filter>
      <filter id="gl${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
      <pattern id="hx${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#fff" stroke-width="1.4" stroke-opacity=".45"/></pattern>
    </defs><rect x="-300" y="-600" width="1000" height="1800" fill="url(#sea${id})"/>${SEA}
    <path d="${LAND}" fill="url(#land${id})" stroke="#e9d9ae" stroke-width="5"/><g clip-path="url(#lc${id})">${TERR}`;
    ['A', 'B'].forEach(p => { s += `<g filter="url(#ring${p}${id})">` + tiles.filter(t => own[t.id] === p).map(t => `<polygon points="${pstr(t.poly)}" fill="${COL[p]}" fill-opacity=".24"/>`).join('') + '</g>'; });
    (o.attack || []).forEach(i => { s += `<polygon points="${pstr(byId[i].poly)}" fill="url(#hx${id})"/>`; });
    tiles.forEach(t => { s += own[t.id] ? `<polygon points="${pstr(t.poly)}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width=".9"/>`
      : `<polygon points="${pstr(t.poly)}" fill="#fffaf0" fill-opacity=".14" stroke="#7d6640" stroke-opacity=".5" stroke-width=".9" stroke-dasharray="3 2.5"/>`; });
    if (o.sel) { const t = byId[o.sel]; s += `<polygon points="${pstr(t.poly)}" fill="none" stroke="#fff" stroke-width="9" stroke-opacity=".6" filter="url(#gl${id})"/><polygon points="${pstr(t.poly)}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>`; }
    if (o.burst) { const t = byId[o.burst]; [22, 36, 52].forEach((r, i) => s += `<circle class="cqburst" cx="${t.x}" cy="${t.y}" r="${r}" fill="none" stroke="${COL[own[o.burst]] || '#fff'}" stroke-width="${3 - i * .8}" stroke-opacity="${.7 - i * .2}"/>`); }
    s += '</g>';
    tiles.forEach(t => { const z = SZ[t.s], p = own[t.id], r = z.r;
      s += `<circle cx="${t.x}" cy="${t.y + 1.3}" r="${r + .8}" fill="#3a2a10" fill-opacity=".22"/><g><circle cx="${t.x}" cy="${t.y}" r="${r}" fill="#fff" stroke="${p ? COL[p] : '#b7a47f'}" stroke-width="${p ? (t.s === 'S' ? 1.8 : 2.6) : 1.4}" ${p ? '' : 'stroke-dasharray="2.5 2"'}/></g>`;
      s += `<text x="${t.x}" y="${t.y + z.f * .36}" font-size="${z.f}" text-anchor="middle">${t.ic}</text>`;
      if (t.s !== 'S') s += `<text x="${t.x}" y="${t.y + r + z.lab + 1}" font-size="${z.lab}" font-weight="800" text-anchor="middle" fill="#2b2620" stroke="#fffaf0" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${esc(t.id)}</text>`;
      if (t.s === 'B') s += `<g transform="translate(${t.x + r * .78},${t.y - r * .78})"><circle r="6.2" fill="#2b2620" stroke="#fff" stroke-width="1.2"/><text y="2.6" font-size="7.5" font-weight="800" fill="#fff" text-anchor="middle">${S.cfg.land.B}</text></g>`;
      if (S.hold?.[t.id]) s += `<g transform="translate(${t.x + r + 2},${t.y + r - 3})"><circle r="7.5" fill="#2b2620" stroke="#fff" stroke-width="1.3"/><text y="3" font-size="8.5" text-anchor="middle">🔒</text></g>`;
      if (S.plant[t.id]?.home) s += `<g transform="translate(${t.x - r - 1},${t.y + r - 3})"><circle r="7" fill="#fff" stroke="${COL[own[t.id]]}" stroke-width="1.6"/><text y="3" font-size="8" text-anchor="middle">🏠</text></g>`;
      const f = S.flips[t.id] || 0; if (f) s += `<g transform="translate(${t.x - r - 4},${t.y - r + 1})"><rect x="-11" y="-7" width="22" height="13" rx="6.5" fill="#2b2620"/><text x="-4" y="3" font-size="8" text-anchor="middle">🔥</text><text x="5" y="3" font-size="7.5" font-weight="800" fill="#ffb37a" text-anchor="middle">${f}</text></g>`;
    });
    s += tiles.map(t => `<polygon data-id="${esc(t.id)}" points="${pstr(t.poly)}" fill="transparent" clip-path="url(#lc${id})" style="cursor:pointer"/>`).join('');
    return s + '</svg>';
  }

  /* ---------- UI ---------- */
  const CSS = `
  #cq{position:fixed;inset:0;z-index:50;overflow:hidden;background:#7fbfd6;color:#2b2620;font-family:inherit;-webkit-user-select:none;user-select:none}
  #cq *{box-sizing:border-box}
  #cq button{font:inherit;min-height:0;min-width:0;margin:0;line-height:1.2;cursor:pointer;-webkit-tap-highlight-color:transparent}
  #cq .bk{padding:0;flex:none}
  #cq .cqmap{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
  #cq .zm{position:absolute;right:12px;z-index:4;display:flex;flex-direction:column;gap:6px}
  #cq .zm button{width:40px;height:40px;border-radius:13px;border:0;font-size:19px;font-weight:800;color:#2b2620}
  #cq .gl{background:rgba(255,251,243,.9);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 8px 28px rgba(45,30,10,.2),0 0 0 1px rgba(255,255,255,.6) inset}
  #cq .top{position:absolute;top:calc(env(safe-area-inset-top) + 8px);left:10px;right:10px;border-radius:22px;padding:10px 12px 12px;z-index:5}
  #cq .row{display:flex;align-items:center;gap:8px;flex-wrap:nowrap}
  #cq .sp{flex:1}
  #cq .bk{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-size:20px;color:#7a6f60;background:rgba(0,0,0,.05);border:0}
  #cq .ttl{font-weight:800;font-size:17px;white-space:nowrap}
  #cq .top .ch:not(.k){min-width:0;overflow:hidden;text-overflow:ellipsis}
  #cq .ch{font-size:11.5px;font-weight:700;padding:5px 9px;border-radius:99px;background:#efe6d4;color:#6b5a40;white-space:nowrap;border:0}
  #cq .ch.k{background:#2b2620;color:#fff}
  #cq .av{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:800;font-size:12px;box-shadow:0 0 0 2px #fff;flex:none}
  #cq .A{background:#4b3fc7} #cq .B{background:#e0703f} #cq .cA{color:#4b3fc7} #cq .cB{color:#e0703f}
  #cq .big{font-size:20px;font-weight:800}
  #cq .lnd{font-size:10.5px;color:#7a6f60;font-weight:700;text-transform:uppercase;letter-spacing:.5px}
  #cq .bar{position:relative;height:9px;border-radius:9px;overflow:hidden;background:#e8dcc5;margin-top:8px;display:flex}
  #cq .bar i{display:block;height:100%} #cq .bar .mid{position:absolute;left:50%;top:-2px;bottom:-2px;width:2px;background:#fff}
  #cq .bot{position:absolute;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom) + 14px);border-radius:24px;padding:12px;z-index:5}
  #cq .btn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;border-radius:15px;background:#4b3fc7;color:#fff;font-weight:800;font-size:16px;border:0;width:100%;box-shadow:0 6px 16px rgba(75,63,199,.3);padding:0 12px}
  #cq .btn.gh{background:#fff;color:#2b2620;box-shadow:0 0 0 1.5px #e2d6bf inset}
  #cq .btn:disabled{opacity:.45;box-shadow:none}
  #cq .hint{font-size:12.5px;color:#7a6f60;text-align:center;margin-bottom:9px;font-weight:600}
  #cq .lg{display:flex;justify-content:center;gap:11px;font-size:11.5px;font-weight:700;color:#5c5246;margin-bottom:9px;flex-wrap:wrap}
  #cq .sw{width:12px;height:12px;border-radius:4px;display:inline-block;vertical-align:-2px;margin-right:4px}
  #cq .feed{position:absolute;left:14px;border-radius:99px;padding:6px 12px 6px 6px;font-size:12px;font-weight:600;display:flex;align-items:center;gap:7px;z-index:4;white-space:nowrap;max-width:calc(100% - 118px);overflow:hidden;border:0}
  #cq .feed .av{width:20px;height:20px;font-size:10px}
  #cq .test{position:absolute;right:14px;z-index:4;border-radius:99px;padding:7px 11px;font-size:12px;font-weight:800;border:0}
  #cq .dim{position:absolute;inset:0;background:rgba(30,22,12,.3);z-index:6}
  #cq .sh{position:absolute;left:0;right:0;bottom:0;z-index:7;background:#fffaf1;border-radius:26px 26px 0 0;padding:10px 16px calc(env(safe-area-inset-bottom) + 18px);box-shadow:0 -10px 40px rgba(0,0,0,.25);max-height:88%;overflow:auto;-webkit-user-select:text;user-select:text}
  #cq .grab{width:40px;height:5px;border-radius:5px;background:#dcd0b9;margin:0 auto 10px}
  #cq .ico{width:52px;height:52px;border-radius:16px;display:grid;place-items:center;font-size:28px;background:#fff;flex:none}
  #cq .tw{font-weight:800;font-size:21px}
  #cq .en{font-size:12.5px;color:#7a6f60;font-weight:600}
  #cq .stats{display:flex;gap:6px;margin:10px 0}
  #cq .st{flex:1;background:#f3ead8;border-radius:11px;padding:6px 4px;text-align:center}
  #cq .st b{display:block;font-size:16px} #cq .st span{font-size:9.5px;color:#7a6f60;font-weight:700;text-transform:uppercase}
  #cq .card{background:#fff;border-radius:16px;padding:12px;box-shadow:0 0 0 1px #eee2cc inset;margin-top:10px}
  #cq .lbl{font-size:10.5px;font-weight:800;color:#7a6f60;text-transform:uppercase;letter-spacing:.7px}
  #cq .snt{font-size:17px;font-weight:700;line-height:1.35;margin-top:5px}
  #cq .rd{font-size:12.5px;color:#5c5246;margin-top:6px;line-height:1.35}
  #cq .own{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:700;padding:4px 9px 4px 4px;border-radius:99px;background:#f3ead8}
  #cq .own .av{width:18px;height:18px;font-size:9px;box-shadow:none}
  #cq .price{display:flex;align-items:center;justify-content:space-between;background:#2b2620;color:#fff;border-radius:15px;padding:10px 14px;margin-top:10px}
  #cq .price b{font-size:21px}
  #cq .cmp{position:absolute;inset:0;z-index:8;background:#fffaf1;overflow:auto;padding:calc(env(safe-area-inset-top) + 10px) 14px calc(env(safe-area-inset-bottom) + 90px);-webkit-user-select:text;user-select:text}
  #cq textarea{width:100%;min-height:86px;font:inherit;font-size:18px;font-weight:600;border:0;outline:0;resize:none;background:transparent;color:#2b2620;padding:0}
  #cq .box{background:#fff;border-radius:17px;padding:12px;box-shadow:0 0 0 2px #4b3fc7,0 6px 20px rgba(75,63,199,.15);margin-top:10px}
  #cq .quote{background:#fbe9de;border-radius:14px;padding:9px 11px;font-size:14px;line-height:1.35;margin-top:8px}
  #cq .mr{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;padding:2px 0;color:#4b4238}
  #cq .trk{height:11px;border-radius:11px;background:#eee4d2;margin-top:8px;position:relative;overflow:hidden}
  #cq .fill{position:absolute;left:0;top:0;bottom:0;border-radius:11px;background:linear-gradient(90deg,#6a5ee0,#4b3fc7);transition:width .25s}
  #cq .goal{position:absolute;top:-3px;bottom:-3px;width:3px;background:#2b2620}
  #cq .srch{display:flex;align-items:center;gap:8px;background:#fff;border-radius:13px;padding:9px 11px;box-shadow:0 0 0 1px #eee2cc inset;margin-top:10px}
  #cq .srch input{flex:1;border:0;outline:0;font:inherit;font-size:15px;background:transparent;color:#2b2620}
  #cq .res{background:#fff;border-radius:13px;box-shadow:0 0 0 1px #eee2cc inset;overflow:hidden;margin-top:6px}
  #cq .res button{display:flex;width:100%;align-items:center;gap:8px;padding:8px 11px;border:0;border-top:1px solid #f2e9d8;background:none;font:inherit;font-size:14px;text-align:left;color:#2b2620}
  #cq .res button:first-child{border-top:0}
  #cq .add{margin-left:auto;width:26px;height:26px;border-radius:8px;background:#ece9fb;color:#4b3fc7;display:grid;place-items:center;font-weight:800;flex:none}
  #cq .chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:9px}
  #cq .wc{font-size:13px;font-weight:700;padding:7px 10px;border-radius:10px;background:#fff;box-shadow:0 0 0 1px #e8dcc5 inset;border:0;color:#2b2620}
  #cq .wc.n{background:#ece9fb;box-shadow:none;color:#3b30a8}
  #cq .send{width:auto;position:fixed;left:14px;right:14px;bottom:calc(env(safe-area-inset-bottom) + 14px);z-index:9}
  #cq .toast{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);z-index:9;width:min(310px,88%);border-radius:24px;padding:18px;text-align:center}
  #cq .item{background:#fff;border-radius:16px;padding:11px;margin-top:9px;box-shadow:0 0 0 1px #eee2cc inset}
  #cq .pill{font-size:12px;font-weight:800;padding:8px 11px;border-radius:10px;background:#ece9fb;color:#4b3fc7;border:0}
  #cq .pill.g{background:#f3ead8;color:#6b5a40}
  #cq .end{position:absolute;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 14px);z-index:8;border-radius:26px;padding:18px;text-align:center;background:rgba(255,251,243,.97)}
  #cq .tbl{display:grid;grid-template-columns:1fr auto auto;gap:5px 14px;text-align:left;font-size:12.5px;background:#f6eedf;border-radius:15px;padding:11px 13px;margin:6px 0 12px}
  #cq .tbl b{text-align:right}
  #cq .tc{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:8px}
  #cq .tc button,#cq .tcb{font:inherit;font-size:13px;font-weight:700;padding:10px 8px;border-radius:12px;border:0;background:#f3ead8;color:#2b2620}
  #cq .tc button.on{background:#4b3fc7;color:#fff}
  #cq .num{display:flex;align-items:center;justify-content:space-between;padding:6px 0;font-size:13.5px;border-top:1px solid #f0e6d4}
  #cq .num span button{width:30px;height:30px;border-radius:9px;border:0;background:#f3ead8;font-weight:800;font-size:16px;margin-left:4px}
  #cq .num b{display:inline-block;min-width:26px;text-align:center}
  #cq .note{font-size:10.5px;color:#9b8f7c;text-align:center;margin-top:9px}
  #cq .cqburst{animation:cqb 1.1s ease-out infinite}
  @keyframes cqb{from{opacity:1}to{opacity:.15}}
  `;
  let root, view = { sel: null, sheet: null, burst: null };
  const $ = s => root.querySelector(s);

  function header() {
    const a = landOf('A'), b = landOf('B'), tot = totalLand(), m = me(), o = other(m);
    const sub = invited() ? 'Challenge' : over() && holds().length ? `🔒 ${holds().length} to settle` : over() ? 'Round over' : holds().length ? `R${S.round} · 🔒 ${holds().length}` : full() ? 'Map full' : 'Open grab';
    const side = p => `<div><div class="big c${p}">${landOf(p)}</div><div class="lnd">${esc(youOr(p))} · land</div></div>`;
    return `<div class="top gl"><div class="row"><button class="bk" data-a="exit" aria-label="Back">‹</button><div class="ttl">⚔️ Conquest</div><div class="sp"></div><span class="ch">R${S.round} · ${sub}</span><span class="ch k">⏳ ${left()}</span></div>
      <div class="row" style="margin-top:9px"><div class="av ${m}">${esc(nm(m)[0] || '?')}</div>${side(m)}<div class="sp"></div><div style="text-align:right">${side(o).replace('<div>', '<div style="text-align:right">')}</div><div class="av ${o}">${esc(nm(o)[0] || '?')}</div></div>
      <div class="bar"><i class="A" style="width:${a / tot * 100}%"></i><i style="flex:1"></i><i class="B" style="width:${b / tot * 100}%"></i><span class="mid"></span></div></div>`;
  }
  const unseen = () => { const m = me(), s0 = seen(); return S.log.filter(e => e.by !== m && e.at > s0); };

  function render() {
    if (!root) return;
    if (!S) return setup();
    settle();
    const m = me(), live = !S.done && !over(), att = canAttack() && live ? takeable(m) : [], cl = live && !full() ? claimable(m) : [];
    let h = mapSVG({ vb: vbStr(), sel: view.sel, attack: watching() || invited() ? [] : [...att, ...cl], burst: view.burst }) + header();
    h += `<div class="zm" style="top:calc(env(safe-area-inset-top) + 196px)"><button class="gl" data-a="zin" aria-label="Zoom in">＋</button><button class="gl" data-a="zout" aria-label="Zoom out">−</button><button class="gl" data-a="fit" aria-label="Whole map" style="font-size:16px">⤢</button></div>`;
    const u = unseen(), last = S.log[S.log.length - 1];
    const did = e => ({ claim: 'claimed', take: 'took', flag: '⚑ flagged', settle: 'settled', miss: 'missed' }[e.kind] || e.kind);
    if (u.length) h += `<button class="feed gl" data-a="feed" style="top:calc(env(safe-area-inset-top) + 146px)"><div class="av ${other(m)}">${esc(nm(other(m))[0])}</div>${esc(nm(other(m)))} made ${u.length} move${u.length > 1 ? 's' : ''} · tap to see</button>`;
    else if (last) h += `<button class="feed gl" data-a="feed" style="top:calc(env(safe-area-inset-top) + 146px)"><div class="av ${last.by}">${esc(nm(last.by)[0])}</div>${esc(youOr(last.by))} ${did(last)} <b>${esc(last.id)}</b> · ${ago(last.at)}</button>`;
    if (TEST) h += `<button class="test gl" data-a="test" style="top:calc(env(safe-area-inset-top) + 146px)">🧪 Test</button>`;
    const mv = movesLeft(m), mvLine = `<div class="hint">🎯 <b>${mv}</b> move${mv === 1 ? '' : 's'} left${mvNext(m)} · learning earns more</div>`;
    const hn = holds().length;
    if (invited()) h += inviteCard();
    else if (watching() && !S.done) h += `<div class="bot gl"><div class="hint" style="margin:0">👀 You're watching ${esc(nm('A'))} vs ${esc(nm('B'))}. Drag and pinch the map to look around.</div></div>`;
    else if (S.done) h += endCard();
    else if (over()) h += `<div class="bot gl"><div class="hint">⏳ Time's up. The result waits for ${hn} spot${hn > 1 ? 's' : ''} on hold 🔒: settle ${hn > 1 ? 'them' : 'it'} together.</div><button class="btn" data-a="holds">🔒 See what's on hold</button></div>`;
    else if (!full() && !S.cfg.attackAnytime) h += `<div class="bot gl">${mvLine}<div class="hint" style="margin-top:-4px">Claim free spots that touch your land (striped). Takeovers start when the map is full.</div><button class="btn" data-a="pickfree" ${mv && cl.length ? '' : 'disabled'}>✍️ Claim a spot</button></div>`;
    else h += `<div class="bot gl">${mvLine}<div class="lg"><span><i class="sw A"></i>${m === 'A' ? 'Yours' : esc(nm('A'))}</span><span><i class="sw B"></i>${m === 'B' ? 'Yours' : esc(nm('B'))}</span><span><i class="sw" style="background:repeating-linear-gradient(45deg,${COL[other(m)]} 0 2px,#fff 2px 4px)"></i>Can take</span><span>🔒 Hold</span><span>🔥 Fights</span></div>
      <div class="row"><button class="btn gh" data-a="feed" style="flex:1">📜 Moves</button><button class="btn" data-a="pickatt" style="flex:1.3" ${att.length && mv ? '' : 'disabled'}>⚔️ Pick a target</button></div></div>`;
    if (view.sheet) h += view.sheet();
    root.innerHTML = h;
  }

  function tileSheet(id) {
    return () => {
      const t = byId[id], p = S.own[id], m = me(), pl = S.plant[id], f = S.flips[id] || 0, pr = price(id), H = S.hold?.[id], mv = movesLeft(m);
      const msg = x => `<p class="en" style="text-align:center;margin-top:12px">${x}</p>`;
      const noMv = msg(`No moves left${mvNext(m)}. Finish a lesson, quiz, cards or a story to earn one now.`);
      let act = '';
      if (watching() || invited()) act = invited() ? msg('The game starts when the challenge is accepted.') : '';
      else if (H) {
        act = `<div class="card" style="box-shadow:0 0 0 2px #2b2620 inset"><div class="lbl">🔒 On hold</div><div class="rd" style="font-size:13.5px">${esc(youOr(H.by))} flagged this sentence ${ago(H.at)}. The spot counts for nobody until you settle it <b>together, in person</b>.</div>`;
        if (H.by === m) act += `<div style="text-align:center;margin-top:10px"><div class="lbl">Your code</div><div style="font-size:38px;font-weight:900;letter-spacing:8px">${esc(H.code)}</div><div class="en">Show it to ${esc(nm(H.writer))} once you've worked the sentence out. ${esc(nm(H.writer))} types it on their phone.</div></div>`;
        else if (H.writer === m) act += `<div class="lbl" style="margin-top:12px">What did you decide together?</div>
          <div class="tc" style="grid-template-columns:1fr"><button data-o="stand" class="on">✅ It stands · you keep it</button><button data-o="fix">✏️ Fix it · you correct it and keep it (needs ${pl?.need || pr} pts)</button><button data-o="void">❌ Doesn't count · goes back to ${pl?.prev?.by ? esc(youOr(pl.prev.by)) : 'free'}</button></div>
          <div class="srch" style="margin-top:10px">🔑<input id="cqCode" inputmode="numeric" maxlength="4" placeholder="Code from ${esc(nm(H.by))}'s phone" autocomplete="off"></div>
          <button class="btn" data-a="settle" data-id="${esc(id)}" style="margin-top:10px">Settle it</button>`;
        act += '</div>';
      }
      else if (S.done || over()) act = '';
      else if (pl?.home) act = msg(`🏠 ${esc(youOr(p))}${p === m ? 'r' : "'s"} home. It can't be taken or flagged.`);
      else if (!p) act = !borders(id, m) ? msg("Doesn't touch your land yet. Claim a spot next to it first.") : !mv ? noMv : `<button class="btn" data-a="write" data-id="${esc(id)}" style="margin-top:12px">✍️ Claim it · ${pr} pts</button>`;
      else if (p === m) act = msg(`Your spot. ${esc(nm(other(m)))} needs <b>${pr} pts</b> to take it${canAttack() ? '' : ' (once the map is full)'}.`);
      else {
        act = !canAttack() ? msg('Takeovers start when the map is full.') : !borders(id, m) ? msg("Doesn't touch your land yet. Take a spot next to it first.") : !mv ? noMv
          : `<div class="price"><div><div class="lbl" style="color:#cfc4b2">To take it</div><div style="font-size:12px;opacity:.85">Answer ${esc(nm(p))} · use a word from the sentence</div></div><b>${pr} pts</b></div><button class="btn" data-a="write" data-id="${esc(id)}" style="margin-top:10px">⚔️ Answer to take it</button>`;
        if (pl?.text && mv) act += `<button class="btn gh" data-a="flag" data-id="${esc(id)}" style="margin-top:8px;min-height:42px;font-size:14px">⚑ Flag this sentence as wrong (uses a move)</button>`;
      }
      return `<div class="dim" data-a="close"></div><div class="sh"><div class="grab"></div>
        <div class="row" style="gap:12px"><div class="ico" style="box-shadow:0 0 0 3px ${p ? COL[p] : '#d8c9a8'}">${t.ic}</div><div><div class="tw">${esc(id)}${pl?.home ? ' 🏠' : ''}${H ? ' 🔒' : ''}</div><div class="en">${esc(t.en)} · ${SZ[t.s].name} spot · ${S.cfg.land[t.s]} land</div></div><div class="sp"></div>
        ${p ? `<span class="own"><span class="av ${p}">${esc(nm(p)[0])}</span>${esc(p === m ? 'Yours' : nm(p))}</span>` : '<span class="ch" style="background:#e9f6e6;color:#2f7a3a">Free</span>'}</div>
        <div class="stats"><div class="st"><b>${S.cfg.land[t.s]}</b><span>land</span></div><div class="st"><b>${pl?.home ? '—' : pr}</b><span>${p ? 'to take' : 'to claim'}</span></div><div class="st"><b>${f}</b><span>fights</span></div></div>
        ${pl?.text ? `<div class="card"><div class="lbl">${esc(youOr(pl.by))}${pl.by === m ? "r" : "'s"} sentence · ${ago(pl.at)}</div><div class="snt">${esc(pl.text)}</div><div class="rd">📖 <b>Reader:</b> ${esc(read(pl.text).lit)}</div></div>` : ''}
        ${(pl?.hist || []).length ? `<div class="row" style="margin-top:9px;flex-wrap:wrap;gap:4px"><span class="lbl" style="margin-right:4px">History</span>${pl.hist.map(x => `<span class="av ${x.by}" style="width:22px;height:22px;font-size:10px">${esc(nm(x.by)[0])}</span><span class="en">${x.pts}</span>`).join('<span class="en">→</span>')}</div>` : ''}
        ${act}</div>`;
    };
  }

  /* ---------- writing a sentence ---------- */
  function compose(id, fixMode) {
    const m = me(), mode = fixMode ? 'fix' : S.own[id] ? 'take' : 'claim', t = byId[id], pl = S.plant[id];
    const need0 = mode === 'fix' ? (pl?.need || price(id)) : price(id);
    const box = document.createElement('div'); box.className = 'cmp';
    box.innerHTML = `<div class="row"><button class="bk" data-c="x">✕</button><div><div style="font-weight:800;font-size:17px">${({ take: 'Take', claim: 'Claim', fix: 'Fix' })[mode]} ${t.ic} ${esc(id)}</div><div class="en">${esc(t.en)} · need ${need0} pts · ${S.cfg.land[t.s]} land</div></div></div>
      ${mode === 'take' ? `<div class="quote"><div class="lbl" style="color:#a24a22">${esc(nm(S.own[id]))} said</div>${esc(pl?.text || '')}<div class="rd" style="margin-top:4px">📖 ${esc(read(pl?.text || '').lit)}</div></div>` : ''}
      <div class="box"><textarea id="cqT" placeholder="${mode === 'take' ? 'Answer in Hadzia… pick up one of their words' : 'Write in Hadzia… use the word ' + esc(id)}" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false"></textarea><div class="rd" id="cqR" style="border-top:1px dashed #e6dac4;padding-top:7px">📖 The reader shows what it understands as you type.</div></div>
      <div id="cqF"></div>
      <div class="card" id="cqM"></div>
      <div class="srch">🔍<input id="cqQ" placeholder="Find a word (English or Hadzia)" autocomplete="off"></div><div class="res" id="cqS" hidden></div>
      <div class="chips" id="cqC"></div>
      <details style="margin-top:12px"><summary class="lbl" style="cursor:pointer">📚 Show me how (harder moves, +2 each)</summary>
        ${Object.values(MOVES).map(v => `<div class="mr" style="border-top:1px solid #f0e6d4;padding:6px 0"><span><b>${esc(v[0])}</b> <span class="en">${esc(v[1])}</span><br><i>${esc(v[2])}</i> <span class="en">= ${esc(v[3])}</span></span></div>`).join('')}
        <p class="note">Examples from grammar.md.</p></details>
      <p class="note">The reader is word by word and can miss valid sentences.</p>
      <button class="btn send" id="cqGo" disabled>⚔️ Send</button>`;
    root.appendChild(box);
    const ta = box.querySelector('#cqT'); if (mode === 'fix') ta.value = pl?.text || '';
    const words = WL.words().filter(w => w.meaning);
    const chipsFor = () => { const prev = mode === 'take' ? read(pl?.text || '').rows.filter(x => x.e && !SMALL.test(x.e.pos || '')).map(x => x.e.word) : [];
      const recent = (S.used[m] || []).slice(-6).map(i => words.find(w => w.id === i)?.word).filter(Boolean);
      return [...new Set([id, ...prev, ...recent])].slice(0, 9); };
    box.querySelector('#cqC').innerHTML = chipsFor().map((w, i) => `<button class="wc ${i === 0 ? 'n' : ''}" data-w="${esc(w)}">${i === 0 ? '📍 ' : ''}${esc(w)}</button>`).join('');
    const insert = w => { const a = ta.selectionStart ?? ta.value.length, b = ta.selectionEnd ?? a, pre = ta.value.slice(0, a), post = ta.value.slice(b);
      const add = (pre && !/\s$/.test(pre) ? ' ' : '') + w + ' '; ta.value = pre + add + post; const c = (pre + add).length; ta.focus(); ta.setSelectionRange(c, c); upd(); };
    function upd() {
      const v = ta.value.trim(), sc = v ? score(v, m, id, mode) : null;
      box.querySelector('#cqR').innerHTML = v ? `📖 <b>Reader:</b> ${esc(sc.R.lit)}` : '📖 The reader shows what it understands as you type.';
      const need = need0, pts = sc?.pts || 0;
      box.querySelector('#cqM').innerHTML = (sc ? sc.parts.map(([l, n]) => `<div class="mr"><span>${l}</span><b style="${n < 0 ? 'color:#b3261e' : ''}">${n < 0 ? '−' + -n : '+' + n}</b></div>`).join('') + sc.checks.map(([ok, l]) => `<div class="mr"><span>${ok === null ? '⚠️' : ok ? '✅' : '⭕'} ${l}</span></div>`).join('') : '<div class="mr"><span>Points show up as you write.</span></div>') +
        `<div class="trk"><div class="fill" style="width:${Math.min(100, pts / Math.max(need, pts, 1) * 100)}%"></div><div class="goal" style="left:${Math.min(99, need / Math.max(need, pts, 1) * 100)}%"></div></div>
        <div class="mr" style="margin-top:5px"><b>${pts} / ${need} pts</b><b class="${sc?.ok ? 'cA' : ''}">${sc?.ok ? 'Enough ✓' : pts >= need ? 'Check the list above' : `${need - pts} more`}</b></div>`;
      const is = sc?.sl[0], fx = box.querySelector('#cqF');
      fx.innerHTML = is ? `<div class="box" style="margin-top:8px;border:2px solid #e8b04a;background:#fff8e6"><b style="font-size:15px">${is.msg}</b><div class="rd" style="margin-top:3px">${is.why}</div><div style="display:flex;gap:10px;align-items:center;margin-top:8px">${is.fix ? '<button class="wc n" data-c="fix" style="min-height:40px;padding:0 16px">Fix it</button>' : ''}<span class="rd" style="flex:1">No points lost: you can send it as it is.${sc.sl.length > 1 ? ` ${sc.sl.length - 1} more after this one.` : ''}</span></div></div>` : '';
      const go = box.querySelector('#cqGo'); go.disabled = !sc?.ok; go.textContent = mode === 'take' ? `⚔️ Send · take ${id}` : mode === 'fix' ? `✏️ Save the fix · unlock ${id}` : `✍️ Send · claim ${id}`;
      go.onclick = () => { if (sc?.ok) { box.remove(); mode === 'fix' ? applyFix(id, v, sc) : apply(id, v, sc, mode); } };
    }
    ta.oninput = upd;
    box.querySelector('#cqQ').oninput = e => { const q = e.target.value.trim().toLowerCase(), out = box.querySelector('#cqS');
      if (!q) { out.hidden = true; return; }
      const f = fold(q), hits = [...words.filter(w => fold(w.word).startsWith(f)), ...words.filter(w => new RegExp('(^|[^a-z])' + q.replace(/[^a-z ]/g, '')).test(w.meaning.toLowerCase()))];
      const uniq = [...new Map(hits.map(w => [w.id, w])).values()].sort((a, b) => a.word.length - b.word.length).slice(0, 7);
      out.hidden = false; out.innerHTML = uniq.length ? uniq.map(w => `<button data-w="${esc(w.word)}"><b>${esc(w.word)}</b><span class="en">${esc(w.meaning)}</span><span class="add">+</span></button>`).join('') : '<button disabled class="en">No word yet</button>'; };
    box.addEventListener('click', e => { const w = e.target.closest('[data-w]'); if (w) insert(w.dataset.w); if (e.target.closest('[data-c="fix"]')) { const is = score(ta.value.trim(), m, id, mode).sl[0]; if (is?.fix) { ta.value = TG.applyFix(ta.value.trim(), is); upd(); } return; } if (e.target.closest('[data-c="x"]')) { box.remove(); if (mode === 'fix') WL.toast('Not fixed yet: the spot stays on hold'); } });
    upd(); ta.focus();
  }

  // ----- my moves: write an event, rebuild, then show what happened -----
  function apply(id, text, sc, mode) {
    const m = me(); emit(mode, { tile: id, text, pts: sc.pts, ids: sc.R.ids });
    const okd = S.own[id] === m && S.plant[id]?.text === text;
    view = { sel: id, burst: okd ? id : null, sheet: () => okd ? `<div class="toast gl"><div style="font-size:42px">${byId[id].ic}</div><div class="tw" style="margin-top:4px">${esc(id)} is yours!</div><div class="en">${mode === 'take' ? `You took it from ${esc(nm(other(m)))}` : 'Claimed'}${S.done?.mercy ? ' · 🏳️ mercy rule: the round is over!' : ''}</div>
      <div class="stats"><div class="st"><b class="cA">+${S.cfg.land[byId[id].s]}</b><span>land</span></div><div class="st"><b>${sc.pts}</b><span>scored</span></div><div class="st"><b>${price(id)}</b><span>next price</span></div></div>
      <button class="btn" data-a="close">Back to the map</button></div>`
      : done('⚠️', `${esc(id)} didn't change hands`, `${esc(S.log[S.log.length - 1]?.why || 'the map changed first')}. It didn't cost you a move.`) };
    render();
  }
  const done = (ic, title, sub) => `<div class="toast gl"><div style="font-size:40px">${ic}</div><div class="tw" style="margin-top:4px">${title}</div><div class="en" style="margin:4px 0 12px">${sub}</div><button class="btn" data-a="close">Back to the map</button></div>`;
  function flag(id) {
    const m = me(), w = S.own[id];
    if (!w || w === m || S.hold?.[id] || S.plant[id]?.home || !movesLeft(m)) return;
    if (!confirm(`Flag ${nm(w)}'s sentence on ${id} as wrong? The spot goes on hold until you settle it together in person. Uses a move.`)) return;
    emit('flag', { tile: id, code: String(Math.floor(1000 + Math.random() * 9000)) });
    view = { sel: id, burst: null, sheet: () => S.hold[id] ? done('🔒', `${esc(id)} is on hold`, `Work the sentence out with ${esc(nm(w))} in person. Your code is <b>${esc(S.hold[id].code)}</b> (also on the spot).`) : done('⚠️', 'Not flagged', 'The spot changed first.') }; render();
  }
  function settleHold(id, how, code) {
    const H0 = S.hold?.[id], m = me(); if (!H0 || H0.writer !== m) return;
    if (String(code || '').trim() !== H0.code) { WL.toast(`That isn't the code on ${nm(H0.by)}'s phone`); return; }
    if (how === 'fix') { view = { sel: id, sheet: null, burst: null }; render(); return compose(id, true); }
    emit('settle', { tile: id, how });
    view = { sel: id, burst: null, sheet: () => done(how === 'void' ? '❌' : '✅', how === 'void' ? `${esc(id)} doesn't count` : `${esc(id)} stands`, how === 'void' ? (S.own[id] ? `It went back to ${esc(youOr(S.own[id]))}.` : 'The spot is free again.') : 'You keep the spot.') }; render();
  }
  function applyFix(id, text, sc) {
    emit('settle', { tile: id, how: 'fix', text, pts: sc.pts, ids: sc.R.ids });
    view = { sel: id, burst: id, sheet: () => done('✏️', `${esc(id)} is fixed`, 'You keep the spot.') }; render();
  }

  function feedSheet(onlyHolds) {
    const m = me(), list = onlyHolds ? S.log.filter(e => e.kind === 'flag' && S.hold?.[e.id]).reverse() : [...S.log].reverse().slice(0, 40), u = new Set(unseen());
    markSeen();
    return () => `<div class="dim" data-a="close"></div><div class="sh" style="max-height:82%"><div class="grab"></div><div class="lbl">${onlyHolds ? '🔒 On hold · tap Show on map, then settle it' : 'All moves this round'}</div>
      ${list.length ? list.map(e => { const canT = !S.done && !over() && (e.kind === 'claim' || e.kind === 'take') && canAttack() && S.own[e.id] === other(m) && S.plant[e.id]?.at === e.at && borders(e.id, m) && !S.hold?.[e.id];
        const what = { claim: 'claimed it', take: 'took it', flag: '⚑ flagged it', settle: 'settled it', miss: `⚠️ tried it, didn't count (${e.why || ''})` }[e.kind] || '';
        return `<div class="item" ${u.has(e) ? 'style="box-shadow:0 0 0 2px #e0703f inset"' : ''}><div class="row" style="font-size:13px;font-weight:700"><span style="font-size:19px">${byId[e.id].ic}</span><span>${esc(e.id)}</span><span class="en">· ${esc(youOr(e.by))} ${what}${e.pts != null ? ` · ${e.pts} pts` : ''}</span><span class="sp"></span><span class="en">${ago(e.at)}</span></div>
        <div class="snt" style="font-size:15px">${esc(e.text)}</div>${e.kind === 'settle' ? '' : `<div class="rd">📖 ${esc(read(e.text).lit)}</div>`}
        <div class="row" style="margin-top:8px">${canT ? `<button class="pill" data-a="write" data-id="${esc(e.id)}">⚔️ Answer to take it</button>` : ''}<button class="pill g" data-a="show" data-id="${esc(e.id)}">📍 Show on map</button></div></div>`; }).join('')
        : `<p class="en" style="text-align:center;padding:20px">${onlyHolds ? 'Nothing on hold.' : 'No moves yet. Claim a spot next to your home to start.'}</p>`}</div>`;
  }

  function endCard() {
    const d = S.done, m = me(), o = other(m);
    const sent = p => S.log.filter(e => e.by === p && (e.kind === 'claim' || e.kind === 'take')).length, words = p => (S.used[p] || []).length;
    const fights = Object.entries(S.flips).sort((a, b) => b[1] - a[1])[0];
    const title = !d.w ? "It's a tie!" : d.w === m ? 'You win Madzeria!' : `${esc(nm(d.w))} wins Madzeria!`;
    return `<div class="dim" style="background:linear-gradient(180deg,rgba(30,22,12,0) 30%,rgba(30,22,12,.35) 55%)"></div><div class="end gl"><div style="font-size:42px">${d.w ? '👑' : '🤝'}</div><div class="lbl">Round ${S.round} is over${d.mercy ? ` · 🏳️ mercy rule (${S.cfg.mercy}% of the land)` : ''}</div><div class="tw" style="font-size:24px">${title}</div>
      <div class="row" style="justify-content:center;gap:18px;margin:8px 0"><div><div class="big c${m}" style="font-size:32px">${landOf(m)}</div><div class="lnd">You</div></div><b class="en">vs</b><div><div class="big c${o}" style="font-size:32px">${landOf(o)}</div><div class="lnd">${esc(nm(o))}</div></div></div>
      <div class="tbl"><span></span><b class="c${m}">You</b><b class="c${o}">${esc(nm(o))}</b><span>Sentences written</span><b>${sent(m)}</b><b>${sent(o)}</b><span>Different words used</span><b>${words(m)}</b><b>${words(o)}</b>
      ${fights ? `<span>Most fought: ${byId[fights[0]].ic} ${esc(fights[0])}</span><b colspan="2" style="grid-column:span 2">${fights[1]} fights</b>` : ''}</div>
      <div class="row" style="justify-content:center;margin-bottom:12px"><span class="ch">Series</span><b class="c${m}">You ${seriesNow()[m]}</b><span class="en">–</span><b class="c${o}">${seriesNow()[o]} ${esc(nm(o))}</b></div>
      <div class="row"><button class="btn gh" data-a="feed" style="flex:1">📜 All sentences</button><button class="btn" data-a="rematch" style="flex:1">🔁 Rematch</button></div></div>`;
  }

  /* ---------- 🧪 test controls ---------- */
  function testSheet() {
    return () => { const m = me(), f = ls.get(ASK, null), c = S.cfg;
      const num = (lbl, k, sub) => { const v = sub ? c[k][sub] : c[k]; return `<div class="num"><span>${lbl}</span><span><button data-t="dec" data-k="${k}" data-s="${sub || ''}">−</button><b>${v}</b><button data-t="inc" data-k="${k}" data-s="${sub || ''}">+</button></span></div>`; };
      return `<div class="dim" data-a="close"></div><div class="sh"><div class="grab"></div><div class="tw" style="font-size:19px">🧪 Test controls</div>
      <p class="en">Only on the 🧪 Testing page. The game save syncs between phones; these switches stay on this phone.</p>
      <div class="lbl" style="margin-top:12px">Playing as (this phone)</div>
      <div class="tc"><button data-t="as" data-v="A" class="${m === 'A' ? 'on' : ''}">🟣 ${esc(nm('A'))}</button><button data-t="as" data-v="B" class="${m === 'B' ? 'on' : ''}">🟠 ${esc(nm('B'))}</button></div>
      <p class="en" style="margin-top:4px">${f ? 'Picked by hand. ' : 'Follows who this phone is. '}Switch to play both sides on one phone.</p>
      <div class="lbl" style="margin-top:12px">Players</div>
      <div class="tc"><button data-t="name" data-v="A">✏️ Rename 🟣</button><button data-t="name" data-v="B">✏️ Rename 🟠</button></div>
      <div class="lbl" style="margin-top:12px">Time</div>
      <div class="tc"><button data-t="skew" data-v="${6 * H}">⏩ +6 hours</button><button data-t="skew" data-v="${D}">⏩ +1 day</button><button data-t="end">🏁 End the round now</button><button data-t="skew0">↩️ Back to real time</button></div>
      <div class="lbl" style="margin-top:12px">Map</div>
      <div class="tc"><button data-t="fill">🎲 Fill the free spots randomly</button><button data-t="flip">🔥 Add a fight to the hotspots</button><button data-t="any" class="${c.attackAnytime ? 'on' : ''}">⚔️ Takeovers before full: ${c.attackAnytime ? 'on' : 'off'}</button><button data-t="new">🆕 New round (keep series)</button><button data-t="wipe" style="grid-column:span 2;color:#b3261e">🗑 Reset everything (series too)</button></div>
      <div class="lbl" style="margin-top:12px">Moves and holds</div>
      <div class="tc"><button data-t="refill">🎯 Refill ${esc(nm(m))}'s moves</button><button data-t="codes">🔑 Show hold codes</button><button data-t="invite" style="grid-column:span 2">📨 Restart as a challenge (test accepting)</button></div>
      ${(showCodes ? holds().map(i => `<p class="en">🔒 ${esc(i)}: code <b>${esc(S.hold[i].code)}</b> · writer ${esc(nm(S.hold[i].writer))}</p>`).join('') || '<p class="en">Nothing on hold.</p>' : '')}
      <div class="lbl" style="margin-top:12px">Numbers</div>
      ${num('Round length (hours, ±6)', 'hours')}${num('Mercy rule (% of land, ±5)', 'mercy')}${num('Claim small spot (pts)', 'claim', 'S')}${num('Claim medium spot (pts)', 'claim', 'M')}${num('Claim big spot (pts)', 'claim', 'B')}${num('Price rise per takeover', 'step')}
      ${num('Moves to start', 'start')}${num('Hours per move back', 'regenH')}${num('Most moves saved', 'cap')}${num('Land: small', 'land', 'S')}${num('Land: medium', 'land', 'M')}${num('Land: big', 'land', 'B')}
      <p class="note">Round ends ${new Date(S.end).toLocaleString()} · time travel ${Math.round((ls.get(SKEWK, 0) || 0) / H)}h</p></div>`; };
  }
  function testAct(t, v, k, sub) {
    const c = clone(S.cfg);
    if (t === 'as') ls.set(ASK, v);
    else if (t === 'name') { const n = prompt(`Name for ${v === 'A' ? '🟣' : '🟠'}`, nm(v)); if (n && n.trim()) emit('tst', { op: 'name', p: v, n: n.trim().slice(0, 20) }); }
    else if (t === 'skew') ls.set(SKEWK, (ls.get(SKEWK, 0) || 0) + +v);
    else if (t === 'skew0') ls.set(SKEWK, 0);
    else if (t === 'end') emit('tst', { op: 'end' });
    else if (t === 'fill') { const assign = {}; tiles.filter(x => !S.own[x.id]).forEach(x => assign[x.id] = x.y + Math.random() * 160 < 330 ? 'A' : 'B'); emit('tst', { op: 'fill', assign }); }
    else if (t === 'flip') emit('tst', { op: 'flip' });
    else if (t === 'any') emit('tst', { op: 'cfg', cfg: { attackAnytime: !c.attackAnytime } });
    else if (t === 'refill') emit('tst', { op: 'refill', p: me() });
    else if (t === 'codes') showCodes = !showCodes;
    else if (t === 'invite') emit('new', { gid: rid(), homes: pickHomes(), A: S.players.A, B: S.players.B, cfg: S.cfg, round: S.round + 1, series: seriesNow() }, S.players.A);
    else if (t === 'new') { if (!confirm('Start a new round? The map is cleared; the series score stays.')) return; emit('new', { gid: rid(), homes: pickHomes(), A: S.players.A, B: S.players.B, cfg: S.cfg, round: S.round + 1, series: seriesNow(), go: true }, S.players.A); }
    else if (t === 'wipe') { if (!confirm('Reset the test copy completely, series too?')) return; wipeTest(); }
    else if (t === 'inc' || t === 'dec') { const d = t === 'inc' ? 1 : -1; if (sub) c[k][sub] = Math.max(1, c[k][sub] + d); else c[k] = Math.max(k === 'step' || k === 'slip' ? 0 : 1, c[k] + d * (k === 'hours' ? 6 : k === 'mercy' ? 5 : 1)); emit('tst', { op: 'cfg', cfg: { [k]: c[k] } }); }
    else rebuild();
    if (t === 'as' || t === 'skew' || t === 'skew0' || t === 'codes') rebuild();
    view.sheet = t === 'end' || t === 'new' || t === 'wipe' || t === 'invite' ? null : testSheet(); render();
  }
  function wipeTest() {
    try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith('talo.conquest.t.')) localStorage.removeItem(k); } } catch {}
    ls.set(SKEWK, 0); const n = names(); S = null; emit('new', { gid: rid(), homes: pickHomes(), A: n.A, B: n.B, cfg: DEF, round: 1, series: { A: 0, B: 0 }, go: true }, n.A);
  }

  /* ---------- looking around: drag to pan, pinch or ＋/− to zoom (v2.3.8) ---------- */
  const FULL = { x: -5, y: -150, w: 410, h: 888 }, AR = FULL.h / FULL.w, MINW = 120, MAXW = 470;
  let VB = { ...FULL };
  const vbStr = () => `${VB.x.toFixed(1)} ${VB.y.toFixed(1)} ${VB.w.toFixed(1)} ${VB.h.toFixed(1)}`;
  const svgEl = () => root?.querySelector('svg.cqmap');
  function clampVB() {
    VB.w = Math.min(MAXW, Math.max(MINW, VB.w)); VB.h = VB.w * AR;
    const fit = (v, size, lo, hi) => size >= hi - lo ? lo - (size - (hi - lo)) / 2 : Math.min(hi - size, Math.max(lo, v));
    VB.x = fit(VB.x, VB.w, -40, 440); VB.y = fit(VB.y, VB.h, -260, 760);
  }
  // screen point → map point, with the svg's "slice" scaling. v2.4.1: while a finger is down the map moves with a GPU
  // transform (smooth); the real viewBox is set once when the fingers lift (redrawing the whole map every frame stuttered).
  let gs = null, raf = 0;
  function geo(vb = VB) { const el = svgEl(), r = gs?.r || el.getBoundingClientRect(), k = Math.max(r.width / vb.w, r.height / vb.h);
    return { r, k, ox: (r.width - vb.w * k) / 2, oy: (r.height - vb.h * k) / 2 }; }
  function live() {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; const el = svgEl(); if (!el || !gs) return;
      const a = geo(gs.vb0), b = geo(VB), sc = b.k / a.k;
      el.style.transform = `translate(${b.ox - a.ox * sc + (gs.vb0.x - VB.x) * b.k}px,${b.oy - a.oy * sc + (gs.vb0.y - VB.y) * b.k}px) scale(${sc})`; });
  }
  function commit() { const el = svgEl(); if (raf) { cancelAnimationFrame(raf); raf = 0; } gs = null; if (!el) return; el.style.transform = ''; el.style.willChange = ''; el.setAttribute('viewBox', vbStr()); }
  function zoomAt(cx, cy, f) {
    const el = svgEl(); if (!el) return;
    let g = geo(); const px = VB.x + (cx - g.r.left - g.ox) / g.k, py = VB.y + (cy - g.r.top - g.oy) / g.k;
    VB.w *= f; VB.h = VB.w * AR; clampVB();
    g = geo(); VB.x = px - (cx - g.r.left - g.ox) / g.k; VB.y = py - (cy - g.r.top - g.oy) / g.k; clampVB();
    gs ? live() : el.setAttribute('viewBox', vbStr());
  }
  function centerOn(id, w) { const t = byId[id]; VB.w = w || 230; VB.h = VB.w * AR; VB.x = t.x - VB.w / 2; VB.y = t.y - VB.h * .45; clampVB(); }
  const pts = new Map(); let moved = 0, noClick = 0, pinch = null;
  function pDown(e) { if (!e.target.closest('svg.cqmap')) return; const el = svgEl();
    if (!gs) { gs = { vb0: { ...VB }, r: el.getBoundingClientRect() }; el.style.transformOrigin = '0 0'; el.style.willChange = 'transform'; }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) moved = 0; pinch = null; }
  function pMove(e) {
    const p = pts.get(e.pointerId); if (!p || !gs) return;
    if (pts.size === 1) { const g = geo(), dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy);
      VB.x -= dx / g.k; VB.y -= dy / g.k; clampVB(); live(); }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (pinch) zoomAt(mx, my, pinch / d); pinch = d; moved += 20; }
  }
  function pUp(e) { if (!pts.delete(e.pointerId)) return; pinch = null; if (moved > 8) noClick = Date.now() + 350; if (!pts.size) commit(); }
  function wheel(e) { if (!e.target.closest('svg.cqmap')) return; e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY > 0 ? 1.15 : 1 / 1.15); }
  function zoomBtn(f) { const el = svgEl(); if (!el) return; const r = el.getBoundingClientRect(); zoomAt(r.left + r.width / 2, r.top + r.height * .48, f); }

  /* ---------- starting a game: pick who you play ---------- */
  function setup() {
    const meN = WL.me(), others = WL.people().filter(n => n !== meN && !WL.isKid?.(n));
    root.innerHTML = `<div class="cmp" style="padding-bottom:30px"><div class="row"><button class="bk" data-a="exit">‹</button><div class="ttl">⚔️ Conquest</div></div>
      <div style="text-align:center;margin-top:22px"><div style="font-size:54px">⚔️</div><div class="tw" style="font-size:24px">Conquer Madzeria</div>
      <p class="en" style="margin:8px 6px 0;font-size:14px;line-height:1.45">A head-to-head game for two grown-ups. Claim spots of the town with your own Hadzia sentences. Once the map is full, take the other player's spots by answering their sentences. Most land when the timer runs out wins.</p></div>
      <div class="card" style="margin-top:18px"><div class="lbl">How it works</div><div class="rd" style="font-size:13.5px;line-height:1.5">🏠 You each start from a home (a different pair each round) and spread to spots that touch your land.<br>🎯 ${DEF.start} moves to start, 1 more every ${DEF.regenH} hours (up to ${DEF.cap}); learning and losing a spot earn extra.<br>📖 The reader scores your sentence: more words, new words and harder grammar score more. A grammar slip is shown with the rule and a fix, and never costs points.<br>⚑ Think a sentence is wrong? Flag it. The spot waits until you settle it together.<br>⏳ A round lasts ${DEF.hours} hours, or ends early if someone holds ${DEF.mercy}% of the land.</div></div>
      ${!meN ? '<p class="en" style="text-align:center;margin-top:16px">Pick who you are on the Home page first.</p>'
        : others.length ? `<div class="lbl" style="margin-top:16px">${esc(meN)}, who do you want to play?</div><div class="tc" style="grid-template-columns:1fr">${others.map(n => `<button data-a="vs" data-n="${esc(n)}" style="padding:14px">⚔️ ${esc(n)}</button>`).join('')}</div>`
        : '<p class="en" style="text-align:center;margin-top:16px">Conquest needs a second grown-up in the family list.</p>'}
      ${meN && others.length ? '<p class="en" style="text-align:center;margin-top:14px">Someone may have challenged you already: <button class="wc" data-a="sync">🔄 Check</button></p>' : ''}</div>`;
  }

  /* ---------- challenges: the clock starts when the other player accepts (v2.3.8) ---------- */
  function inviteCard() {
    const m = me(), iv = S.invite, A = nm(iv.by), B = nm(other(iv.by));
    if (watching()) return `<div class="bot gl"><div class="hint" style="margin:0">⏳ ${esc(A)} challenged ${esc(B)}. Waiting for ${esc(B)} to accept.</div></div>`;
    if (m === iv.by) return iv.no
      ? `<div class="bot gl"><div class="hint">${esc(B)} said not now.</div><div class="row"><button class="btn gh" data-a="reinvite" style="flex:1">⚔️ Ask again</button><button class="btn gh" data-a="newfoe" style="flex:1">👥 Someone else</button></div></div>`
      : `<div class="bot gl"><div class="hint">📨 Challenge sent to <b>${esc(B)}</b>. The ${S.cfg.hours}-hour clock starts when ${esc(B)} accepts on their phone.</div><div class="row"><button class="btn gh" data-a="sync" style="flex:1">🔄 Sync now</button><button class="btn gh" data-a="cancel" style="flex:1">✕ Cancel</button></div></div>`;
    return `<div class="dim"></div><div class="end gl"><div style="font-size:44px">⚔️</div><div class="tw" style="font-size:23px">${esc(A)} challenged you!</div>
      <p class="en" style="margin:8px 4px 12px;font-size:13.5px;line-height:1.45">Conquer Madzeria with your own Hadzia sentences. You start from 🏠 ${esc(S.homes[m])} (${esc(byId[S.homes[m]].en)}), ${esc(A)} from ${esc(S.homes[other(m)])} (${esc(byId[S.homes[other(m)]].en)}). ${S.cfg.start} moves to start; 1 more every ${S.cfg.regenH} hours, and learning or losing a spot earns extra. The ${S.cfg.hours}-hour clock starts when you accept. Take over ${S.cfg.mercy}% of the land and it ends early.</p>
      <div class="row"><button class="btn gh" data-a="decline" style="flex:1">Not now</button><button class="btn" data-a="accept" style="flex:1.4">⚔️ Accept</button></div></div>`;
  }

  /* ---------- events ---------- */
  function onClick(e) {
    if (Date.now() < noClick) { noClick = 0; return; }
    const a0 = e.target.closest('[data-a]')?.dataset.a;
    if (a0 === 'vs') { const n = e.target.closest('[data-a]').dataset.n, meN = WL.me(); S = null; emit('new', { gid: rid(), homes: pickHomes(), A: meN, B: n, cfg: DEF, round: 1, series: { A: 0, B: 0 } }, meN); view = { sel: null, sheet: null, burst: null }; VB = { ...FULL }; root.innerHTML = ''; return render(); }
    if (a0 === 'exit' && !S) return close();
    if (a0 === 'sync') { trySync(); WL.toast('🔄 Checking…'); return; }
    if (e.target.closest('.cmp')) return;
    if (a0 === 'zin' || a0 === 'zout') return zoomBtn(a0 === 'zin' ? 1 / 1.35 : 1.35);
    if (a0 === 'fit') { VB = { ...FULL }; svgEl()?.setAttribute('viewBox', vbStr()); return; }
    const tb = e.target.closest('[data-t]'); if (tb) return testAct(tb.dataset.t, tb.dataset.v, tb.dataset.k, tb.dataset.s);
    const ob = e.target.closest('[data-o]'); if (ob) { ob.parentNode.querySelectorAll('[data-o]').forEach(b => b.classList.toggle('on', b === ob)); return; }
    const a = e.target.closest('[data-a]'), act = a?.dataset.a, id = a?.dataset.id;
    if (act === 'exit') return close();
    if (act === 'close') { view = { sel: null, sheet: null, burst: null }; return render(); }
    if (act === 'test') { view.sheet = testSheet(); return render(); }
    if (act === 'feed') { view = { sel: null, burst: null, sheet: feedSheet() }; return render(); }
    if (act === 'pickfree') { WL.toast('Tap a striped free spot next to your land'); return; }
    if (act === 'flag') return flag(id);
    if (act === 'settle') return settleHold(id, root.querySelector('[data-o].on')?.dataset.o || 'stand', root.querySelector('#cqCode')?.value);
    if (act === 'holds') { view = { sel: null, burst: null, sheet: feedSheet(true) }; return render(); }
    if (act === 'pickatt') { WL.toast('Tap a striped spot to take it'); return; }
    if (act === 'rematch' && !watching()) { emit('new', { gid: rid(), homes: pickHomes(), A: S.players.A, B: S.players.B, cfg: S.cfg, round: S.round + 1, series: seriesNow() }); view = { sel: null, sheet: null, burst: null }; VB = { ...FULL }; return render(); }
    if (act === 'show') { centerOn(id); view = { sel: id, sheet: null, burst: null }; return render(); }
    if (watching() && ['write', 'flag', 'settle', 'pickfree', 'pickatt', 'rematch', 'accept', 'decline', 'cancel', 'reinvite', 'newfoe'].includes(act)) return;
    const chal = S?.invite?.by;
    if (act === 'accept' && chal && me() !== chal) { emit('accept'); WL.toast('⚔️ Game on! The clock is running'); return render(); }
    if (act === 'decline' && chal && me() !== chal) { emit('decline'); return close(); }
    if (act === 'reinvite' && me() === chal) { emit('reinvite'); return render(); }
    if ((act === 'cancel' || act === 'newfoe') && me() === chal) { if (act === 'cancel' && !confirm(`Cancel the challenge to ${nm(other(chal))}?`)) return; emit('cancel'); return S ? render() : setup(); }
    if (act === 'sync') { trySync(); WL.toast('🔄 Syncing…'); return; }
    if (invited() && ['write', 'flag', 'pickfree', 'pickatt'].includes(act)) return;
    if (act === 'write') { view = { sel: id, sheet: null, burst: null }; render(); return compose(id); }
    const poly = e.target.closest('polygon[data-id]');
    if (poly && !view.sheet) { view = { sel: poly.dataset.id, burst: null, sheet: tileSheet(poly.dataset.id) }; render(); }
  }
  let timer;
  function open(host, o = {}) {
    TEST = !!o.test; PFX = TEST ? 'talo.conquest.t.' : 'talo.conquest.p.'; EXIT = o.onExit || null;
    if (!WL.words().length) { WL.toast('Loading the word list…'); document.addEventListener('wl:words', () => { if (!root && WL.words().length) open(host, o); }, { once: true }); return; }
    rebuild(); if (!S && TEST) wipeTest();
    if (!document.getElementById('cqcss')) { const st = document.createElement('style'); st.id = 'cqcss'; st.textContent = CSS; document.head.appendChild(st); }
    root = document.createElement('div'); root.id = 'cq'; (host || document.body).appendChild(root);
    root.addEventListener('click', onClick);
    root.addEventListener('pointerdown', pDown); root.addEventListener('pointermove', pMove); root.addEventListener('pointerup', pUp); root.addEventListener('pointercancel', pUp);
    root.addEventListener('wheel', wheel, { passive: false });
    view = { sel: null, sheet: null, burst: null }; VB = { ...FULL };
    opened();
    timer = setInterval(tick, 20e3);   // v2.3.9: while the game is open, sync every 20 seconds so moves show up fast
    document.addEventListener('wl:synced', synced);
    document.addEventListener('visibilitychange', onVis);
    if (!S) return setup();
    render();
  }
  const busy = () => root.querySelector('.cmp') || pts.size || (view.sheet && root.querySelector('.sh input:focus, .sh [data-o].on'));
  let lastSig = '';
  const opened = () => { if (!TEST) try { localStorage.setItem('talo.conquest.opened', String(Date.now())); localStorage.setItem('talo.conquest.toasted', String(Date.now())); document.documentElement.classList.remove('cqnew'); } catch {} };
  function synced() { if (!root) return; const was = S, n0 = S?.log.length || 0, sig = allEv().length + ':' + (allEv().slice(-1)[0]?.id || ''); if (sig === lastSig && S) return; lastSig = sig;
    rebuild(); if (S && was && S.gid === was.gid) { const fresh = S.log.slice(n0).filter(e => e.by !== me() && e.kind !== 'miss'); if (fresh.length && !watching()) { const e = fresh[fresh.length - 1]; WL.toast(`⚔️ ${nm(e.by)} ${({ claim: 'claimed', take: 'took', flag: 'flagged', settle: 'settled' })[e.kind] || 'moved on'} ${e.id}${fresh.length > 1 ? ` (+${fresh.length - 1} more)` : ''}`); } opened(); }
    if (!S) return was ? setup() : null; if (!was) { root.innerHTML = ''; view = { sel: null, sheet: null, burst: null }; return render(); } if (!busy()) render(); }
  function tick() { if (!root || document.visibilityState !== 'visible') return; if (!TEST) trySync(); rebuild(); if (S && !busy() && !view.sheet) render(); }
  const onVis = () => { if (document.visibilityState === 'visible' && root) { if (!TEST) trySync(); tick(); } };
  function close() { clearInterval(timer); document.removeEventListener('wl:synced', synced); document.removeEventListener('visibilitychange', onVis); root?.remove(); root = null; S = null; pts.clear(); if (EXIT) EXIT(); }
  return { open, close, read, slips: t => slips(read(t)), state: () => S };
})();
