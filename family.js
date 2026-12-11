/* v2.0 shared pieces for the family screens: Tonight's phrase sheet, the family race, the phrase week grid,
 * and story helpers (which story to read tonight, how much of it someone knows).
 * Needs core.js; uses lessons.js, stories.js and audio.js when the page loads them.
 */
(function () {
  'use strict';
  const { $, esc, store, toast } = WL;
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayName = (d = new Date()) => DAYS[d.getDay()];
  function weekDates() { const t = new Date(), dow = (t.getDay() + 6) % 7, out = []; for (let i = 0; i < 7; i++) { const d = new Date(t); d.setDate(t.getDate() - dow + i); out.push(d); } return out; }
  const names = () => WL.familyNames();
  const kidNames = () => (store.get('wl.kids.players', []) || []).map(k => k.name).filter(n => !WL.people().includes(n));
  const label = n => (kidNames().includes(n) ? WL.personAvatar(n) + ' ' : '') + n;

  // ---------- stories ----------
  function stories() {
    const hidden = store.get('wl.reader.hidden', []) || [];
    const builtin = window.STORIES ? STORIES.builtins().filter(b => !hidden.includes(b.id)) : [];
    const mine = (store.get('wl.reader.texts', []) || []).filter(t => !t.builtin).map(t => ({ ...t, id: t.id || t.title }));
    return [...builtin, ...mine];
  }
  const storyId = s => s.id || s.title;
  const lineKey = l => window.AUDIO ? AUDIO.phraseKey(l.jo) : '';
  const recorded = s => window.AUDIO ? s.lines.filter(l => AUDIO.has(lineKey(l))).length : 0;
  // who read a story aloud (the person who recorded most of its lines)
  function readBy(s) {
    if (!window.AUDIO) return '';
    const c = {}; for (const l of s.lines) { const b = AUDIO.by(lineKey(l)); if (b) c[b] = (c[b] || 0) + 1; }
    return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  }
  // the stories sorted easiest first for one person, with their known share
  function ranked(p = WL.me()) {
    const set = WL.known(p);
    return stories().map(s => ({ s, k: WL.storyKnown(s, p, set) })).sort((a, b) => b.k.pct - a.k.pct);
  }
  // Tonight's story: the easiest one this person hasn't finished (or the easiest one)
  function tonightStory(p = WL.me()) {
    const r = ranked(p), done = WL.readLog(p).stories || {};
    return r.find(x => !done[storyId(x.s)]) || r[0] || null;
  }

  // ---------- 🌙 Tonight's phrase sheet ----------
  function phraseSheet(opts = {}) {
    const ph = WL.tonightPhrase(); if (!ph) { toast('No lesson phrases for this week yet'); return; }
    let sh = document.getElementById('phraseSheet');
    if (!sh) { sh = document.createElement('div'); sh.id = 'phraseSheet'; sh.className = 'more'; document.body.appendChild(sh); }
    const key = window.AUDIO ? AUDIO.phraseKey(ph.jo) : '', voice = window.AUDIO && AUDIO.has(key);
    const ticks = WL.ticksFor(), all = names();
    const week = weekDates().map(d => { const k = WL.day(d), t = WL.ticksFor(k), fam = all.length && all.every(n => t.some(x => x.name === n));
      return `<span class="pill ${t.length ? 'good' : 'mute'}" style="${k === WL.day() ? 'outline:2px solid var(--accent); outline-offset:1px' : ''}">${DAYS[d.getDay()]}${t.length ? ' ✓' : ''}${fam ? '👪' : ''}</span>`; }).join('');
    sh.innerHTML = `<div class="panel">
      <div class="row"><div class="kick grow">Tonight's phrase · ${dayName()}</div><button class="chip" data-x aria-label="Close">✕</button></div>
      <div class="ph" style="font-size:32px; margin-top:6px">${esc(ph.jo)}</div>
      <div style="font-size:16px">${WL.ipaHTML(ph.jo)}</div>
      <div class="muted" style="font-size:16px">${esc(ph.en)}</div>
      <div class="row" style="margin-top:10px">${voice ? `<button data-play>▶ ${esc(AUDIO.by(key) || 'Play')}</button>` : ''}<button data-card>🃏 Card</button><a href="glosser.html?t=${encodeURIComponent(ph.jo)}"><button>🔎 Break it down</button></a></div>
      <div class="kick" style="margin-top:16px">Who said it at home? ${WL.info('Tap your name when you used tonight\'s phrase for real: at dinner, at bedtime, anywhere at home. When everyone has, the family gets a 👪 tick. Ticks don\'t count toward goals or streaks.')}</div>
      <div class="saidby">${all.map(n => { const on = ticks.find(x => x.name === n);
        return `<button data-tick="${esc(n)}" class="${on ? 'y' : ''}" aria-pressed="${!!on}">${on ? '✓ ' : ''}${esc(label(n))}${on ? ` · ${new Date(on.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}</button>`; }).join('') || '<span class="muted">Add people in ⚙️ Settings</span>'}</div>
      <div class="kick" style="margin-top:16px">This week</div>
      <div class="row" style="gap:6px; margin-top:4px">${week}</div>
      ${opts.kids ? '' : `<div style="border-top:1px solid var(--line); margin-top:14px; padding-top:4px">
        <button class="morebtn" data-swap style="width:100%">🔒 Swap tonight's phrase ›</button>
        <div class="muted" style="font-size:13px">Picked from this week's lesson and kids lines, everyday phrases first (meals, bedtime, greetings), ones the family hasn't used yet before repeats. ${WL.info('A grown-up can swap the phrase for the whole family. The app suggests one each day; a swap wins on every synced phone.')}</div></div>`}
    </div>`;
    sh.classList.add('open');
    const close = () => { sh.classList.remove('open'); opts.onClose?.(); };
    sh.onclick = async e => {
      if (e.target === sh || e.target.closest('[data-x]')) return close();
      if (e.target.closest('[data-play]')) AUDIO.play(key);
      if (e.target.closest('[data-card]')) { WL.addMyCard(WL.me(), ph.jo, ph.en, "Tonight's phrase"); toast(`🃏 Card made for ${WL.me()}`); }
      const t = e.target.closest('[data-tick]');
      if (t) { WL.tick(t.dataset.tick, !WL.saidToday(t.dataset.tick)); phraseSheet(opts); }
      if (e.target.closest('[data-swap]')) { if (await WL.grownUp("Swap tonight's phrase")) swapSheet(opts); }
    };
  }
  function swapSheet(opts) {
    const sh = document.getElementById('phraseSheet'), cur = WL.tonightPhrase(), c = WL.tonightCandidates();
    sh.innerHTML = `<div class="panel"><div class="row"><b class="grow" style="font-size:18px">Swap tonight's phrase</b><button class="chip" data-back>← Back</button></div>
      <div class="muted" style="margin:4px 0 8px">From this week's lesson and kids lines, best picks first.</div>
      ${c.map((p, i) => `<button class="lrow" data-i="${i}" style="width:100%; text-align:left; border:0; border-top:1px solid var(--line); border-radius:0; background:${p.jo === cur?.jo ? 'var(--accent-soft)' : 'none'}">
        <div class="grow"><b style="font-size:17px">${esc(p.jo)}</b> ${p.kids ? '<span class="pill">kids</span>' : ''}<small>${esc(p.en)}</small></div>${p.jo === cur?.jo ? '✓' : ''}</button>`).join('')}</div>`;
    sh.onclick = e => {
      if (e.target === sh) { sh.classList.remove('open'); return; }
      if (e.target.closest('[data-back]')) return phraseSheet(opts);
      const b = e.target.closest('[data-i]'); if (!b) return;
      WL.swapTonight(c[+b.dataset.i]); toast(`🌙 Tonight: ${c[+b.dataset.i].jo}`); phraseSheet(opts);
    };
  }

  // ---------- 🏁 family race (this week, practice only) ----------
  // v2.3.3: ranked by % of each person's own week (daily checklist, or the points goal if they have no checklist)
  // v2.4.2: admins can switch the race to plain week points (⭐) for everyone: raceMode() 'pts'
  const raceMode = () => (WL.perm?.opt?.('race') === 'pts' ? 'pts' : 'pct');
  function race() {
    const mode = raceMode();
    const r = names().map(n => { const w = WL.goals ? WL.goals.week(n) : { pct: WL.weekCount(n), days: [], list: false };
      return { n, av: WL.personAvatar(n), week: w.pct, pct: w.pct, goalPct: w.pct, days: w.days, list: w.list, pts: WL.weekCount(n), mode }; });
    if (mode === 'pts') { const top = Math.max(1, ...r.map(x => x.pts)); r.forEach(x => { x.pct = Math.round(x.pts / top * 100); x.week = x.pts; }); return r.sort((a, b) => b.pts - a.pts || b.goalPct - a.goalPct); }
    return r.sort((a, b) => b.pct - a.pct || b.pts - a.pts);
  }
  function raceHTML(big) {
    const r = race(), medals = ['🥇', '🥈', '🥉'], fs = big ? 20 : 16;
    const strip = x => `<div style="display:flex; gap:3px; margin:6px 0 0 ${big ? 0 : 66}px">${'MTWTFSS'.split('').map((d, i) => { const v = x.days[i];
      return `<div style="flex:1; text-align:center; font-size:10px; color:var(--muted)"><i style="display:block; height:16px; border-radius:4px; background:var(--line); position:relative; overflow:hidden; margin-bottom:1px">${v ? `<b style="position:absolute; left:0; right:0; bottom:0; height:${Math.min(100, v)}%; background:${v >= 100 ? '#e0a400' : '#2a9d8f'}"></b>` : ''}</i>${d}</div>`; }).join('')}</div>`;
    const P = r[0]?.mode === 'pts', sub = x => P ? `⭐ ${x.pts} point${x.pts === 1 ? '' : 's'} this week · ${x.goalPct}% of own goal` : x.list ? esc(WL.goals.summary(x.n)) + ` · ⭐ ${x.pts} pts` : `points goal · ${x.pts} of ${WL.weekGoal(x.n)}`;
    return r.map((x, i) => `<div style="margin:8px 0"><div class="racerow" style="margin:0"><span class="md">${x.week ? medals[i] || '' : ''}</span><span class="av" style="font-size:${fs + 10}px">${x.av}</span>
      <div class="grow"><b style="font-size:${fs}px">${esc(x.n)}</b><div class="meter" style="height:${big ? 12 : 8}px"><i style="width:${Math.min(100, x.pct)}%; background:${i === 0 && x.pct ? '#e0a400' : 'var(--accent)'}"></i></div></div>
      <b style="font-size:${fs}px; white-space:nowrap">${P ? '⭐ ' + x.pts : x.pct >= 100 ? '🏆' : x.pct + '%'}</b></div>${!big ? (!P && x.list ? strip(x) : '') + `<div class="muted" style="font-size:12px; margin:3px 0 0 66px">${sub(x)}</div>` : ''}</div>`).join('') || '<p class="muted">No one yet.</p>';
  }
  // ---------- Tonight's phrase: who said it, Mon–Sun ----------
  function weekGridHTML() {
    const ds = weekDates(), all = names(), today = WL.day();
    const row = n => ds.map(d => { const k = WL.day(d); if (k > today) return '<td></td>';
      return WL.ticksFor(k).some(x => x.name === n) ? '<td style="color:var(--good); font-weight:800">✓</td>' : '<td style="color:var(--muted)">·</td>'; }).join('');
    const fam = ds.map(d => { const k = WL.day(d); if (k > today) return '<td></td>'; const t = WL.ticksFor(k);
      return all.length && all.every(n => t.some(x => x.name === n)) ? '<td>👪</td>' : '<td style="color:var(--muted)">·</td>'; }).join('');
    return `<table class="wkgrid"><tr class="hd"><td></td>${ds.map(d => `<td class="${WL.day(d) === today ? 'today' : ''}">${'MTWTFSS'[(d.getDay() + 6) % 7]}</td>`).join('')}</tr>
      ${all.map(n => `<tr><td>${esc(label(n))}</td>${row(n)}</tr>`).join('')}
      <tr class="fam"><td style="font-weight:700">👪</td>${fam}</tr></table>`;
  }

  // ---------- 🌟 the kids' 75 word stickers (5 sets of 15): [emoji, word id, spelling] ----------
  const SETS = [
    { id: 'pets', name: 'Pets and farm', ic: '🐶', items: [['🐶', 'w3135', 'kabo'], ['🐱', 'w3136', 'minu'], ['🐰', 'w1400', 'pumfe'], ['🐮', 'w1134', 'goco'], ['🐷', 'w1231', 'sëbu'], ['🐴', 'w1488', 'rawu'], ['🐑', 'w3050', 'feda'], ['🐐', 'w3049', 'kabra'], ['🐔', 'w1316', 'iber'], ['🐤', 'w4786', 'iberbe'], ['🦆', 'w1546', 'mëltsa'], ['🐭', 'w1437', 'muwaga'], ['🐝', 'w1291', 'zuza'], ['🦋', 'w0073', 'šųwadzer'], ['🐞', 'w2834', 'ğësąturço']] },
    { id: 'wild', name: 'Wild animals', ic: '🦁', items: [['🦁', 'w0828', 'vamčas'], ['🐯', 'w3393', 'tigr'], ['🐻', 'w0924', 'žinguwa'], ['🦒', 'w3392', 'žiraf'], ['🦓', 'w3391', 'zebr'], ['🐘', 'w0815', 'šarvac'], ['🐵', 'w0849', 'luržël'], ['🦊', 'w1325', 'nocu'], ['🐺', 'w0021', 'tulčer'], ['🦔', 'w0677', 'togužu'], ['🐿️', 'w0775', 'foilnu'], ['🦉', 'w1664', 'tjowa'], ['🦘', 'w3397', 'kanguru'], ['🐧', 'w3396', 'pengųwen'], ['🦕', 'w4480', 'dinozor']] },
    { id: 'sea', name: 'Sea and water', ic: '🐳', items: [['🐳', 'w1903', 'clunci'], ['🐬', 'w0792', 'glafjë'], ['🐙', 'w3398', 'pjëvr'], ['🦀', 'w1097', 'krurko'], ['🐟', 'w0296', 'slil'], ['🦈', 'w1866', 'blužum'], ['🐢', 'w1383', 'wulkam'], ['🐸', 'w0948', 'brunza'], ['🦭', 'w4483', 'fok'], ['🦦', 'w0823', 'këlël'], ['🐚', 'w1868', 'šācuwor'], ['🪼', 'w4482', 'meduz'], ['🐊', 'w4481', 'krokodil'], ['🦐', 'w3720', 'pjijulço'], ['🌊', 'w0539', 'wadzu']] },
    { id: 'food', name: 'Food and treats', ic: '🍎', items: [['🍎', 'w0829', 'šenmo'], ['🍌', 'w3380', 'banan'], ['🍓', 'w2346', 'glūlimųwe'], ['🍋', 'w0459', 'čavi'], ['🍇', 'w3054', 'razin'], ['🍒', 'w0689', 'žolko'], ['🍞', 'w0179', 'pųwan'], ['🧀', 'w0562', 'tsufe'], ['🥚', 'w0451', 'ğëco'], ['🍕', 'w3296', 'pidza'], ['🍦', 'w3119', 'glas'], ['🍰', 'w3011', 'gato'], ['🍪', 'w2215', 'ğënği'], ['🍫', 'w3005', 'šokola'], ['🎂', 'w4669', 'gatolenpur']] },
    { id: 'sky', name: 'Sky, nature and fun', ic: '🌈', items: [['🌈', 'w1582', 'clūlu'], ['☀️', 'w3133', 'solej'], ['🌙', 'w3134', 'lun'], ['⭐', 'w0523', 'ēgu'], ['❄️', 'w0001', 'wišul'], ['🌸', 'w0310', 'šëmmi'], ['🌷', 'w3404', 'tulip'], ['🌳', 'w0332', 'bler'], ['🍄', 'w1574', 'hindan'], ['⚡', 'w1911', 'ğuwačur'], ['🧸', 'w3314', 'žųwe'], ['⚽', 'w3117', 'balon'], ['🎁', 'w3118', 'kado'], ['👑', 'w2931', 'rēzirço'], ['🏰', 'w3407', 'šato']] },
  ];
  const STICKER_EMOJI = new Set(SETS.flatMap(s => s.items.map(x => x[0])));
  // how many of the 75 a kid has (every sticker ever won is kept in p.stickers)
  const stickerCount = k => new Set((k?.stickers || []).filter(e => STICKER_EMOJI.has(e))).size;

  window.FAM = { raceMode, SETS, stickerCount, stories, storyId, ranked, tonightStory, recorded, readBy, phraseSheet, race, raceHTML, weekGridHTML, weekDates, dayName, label, kidNames, lineKey };
})();
