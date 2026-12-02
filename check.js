/* 📏 Level check (v2.0.3): words, grammar and reading -> a level from A1 to C2 (our own scale, named after CEFR).
 * Results live in wl.known.<person> (synced): placed {wordId: time} (words added from a check), checks [..] (history),
 * every (days between reminders, 0 = no reminder). A check in progress is kept on this phone: wl.check.run.<person>.
 */
(function () {
  'use strict';
  const { store } = WL;
  // Chilly's scale (2026-12-02). Words are the estimate; grammar = points passed of 4; reading = sentences.txt level passed.
  // The level is the LOWEST of the three parts.
  const LEVELS = [
    { k: 'A1', w: 650, g: 1, r: 1 },
    { k: 'A2', w: 1200, g: 2, r: 2 },
    { k: 'B1', w: 2000, g: 3, r: 3 },
    { k: 'B2', w: 2525, g: 4, r: 4 },
    { k: 'C1', w: 3035, g: 4, r: 4 },
    { k: 'C2', w: 3600, g: 4, r: 4 },
  ];
  const EVERY = 14;   // days, for people who turn on the reminder
  const PTS = ['who', 'help', 'liai', 'da'];
  const KNOWN = p => 'wl.known.' + p, RUN = p => 'wl.check.run.' + p, SKIP = p => 'wl.check.skip.' + p;

  const log = p => store.get(KNOWN(p), null) || { stories: {} };
  const saveLog = (p, x) => { x._t = Date.now(); store.set(KNOWN(p), x); };
  const checks = p => (log(p).checks || []).slice().sort((a, b) => a.at - b.at);
  const last = p => checks(p).slice(-1)[0] || null;
  const every = p => log(p).every || 0;
  const everyTxt = p => every(p) === 14 ? '2 weeks' : every(p) + ' days';
  function setEvery(p, days) { const x = log(p); x.every = days; x.everyT = Date.now(); saveLog(p, x); }

  // index of the highest level met for each part (-1 = not yet A1)
  const lvlIdx = (key, v) => { let i = -1; LEVELS.forEach((L, j) => { if (v >= L[key]) i = j; }); return i; };
  const name = i => i < 0 ? 'Pre-A1' : LEVELS[i].k;
  function levelOf(words, gram, read) {
    const a = lvlIdx('w', words), b = lvlIdx('g', gram), c = lvlIdx('r', read), i = Math.min(a, b, c);
    const parts = [['words', a], ['grammar', b], ['reading', c]], low = parts.filter(x => x[1] === i).map(x => x[0]);
    return { i, k: name(i), parts: { words: a, grammar: b, reading: c }, low };
  }

  // when the next check is due (people with the reminder on), or null
  function nextDue(p) {
    const e = every(p); if (!e) return null;
    const l = last(p); if (!l) return Date.now();
    const d = new Date(l.at); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + e); return +d;
  }
  const isDue = p => { const n = nextDue(p); return n != null && n <= Date.now(); };
  const running = p => store.get(RUN(p), null);
  const skipped = p => !!store.get(SKIP(p), false);
  const skip = p => store.set(SKIP(p), true);

  // ---------- word groups: lesson words → phrases & stories → the rest by kind ----------
  const GROUPS = [
    { id: 'lesson', name: 'Lesson words', ic: '📘' },
    { id: 'phr', name: 'Phrases and stories', ic: '💬' },
    { id: 'noun', name: 'Things', ic: '🧺' },
    { id: 'verb', name: 'Doing words', ic: '🏃' },
    { id: 'desc', name: 'Describing words', ic: '🎨' },
    { id: 'small', name: 'Small words', ic: '🔗' },
  ];
  function groups() {
    const words = WL.words().filter(w => w.meaning), byId = new Map(words.map(w => [w.id, w])), taken = new Set(), g = {};
    for (const G of GROUPS) g[G.id] = [];
    const put = (gid, e) => { if (e && e.meaning && byId.has(e.id) && !taken.has(e.id)) { taken.add(e.id); g[gid].push(e); } };
    const roots = t => WL.tokensOf(t).map(x => WL.rootOf(x)).filter(Boolean);
    for (const w of window.LESSONS?.load() || []) {
      for (const x of LESSONS.words(w)) put('lesson', x.e);
      for (const ph of [...w.lessons.flatMap(ls => ls.phrases), ...w.kids]) for (const e of roots(ph.jo)) put('lesson', e);
    }
    for (const ph of window.PHRASES?.load() || []) for (const e of roots(ph.phrase)) put('phr', e);
    for (const st of window.STORIES?.builtins() || []) for (const l of st.lines) for (const e of roots(l.jo)) put('phr', e);
    for (const s of window.SENTENCES?.load() || []) for (const e of roots(s.phrase)) put('phr', e);
    for (const e of words) {
      const pos = String(e.pos || '').toLowerCase();
      put(/^noun/.test(pos) ? 'noun' : /^verb/.test(pos) ? 'verb' : /^(adjective|adverb|number)/.test(pos) ? 'desc' : 'small', e);
    }
    return g;
  }

  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const MIN = 8, MAX = 20, LOWMAX = 8;

  // ---------- a run (one check in progress) ----------
  function start(p) {
    const g = groups(), run = { p, at: Date.now(), ms: 0, part: 'words', gi: 0, order: {}, g: {}, gram: {}, read: {}, total: 0 };
    for (const G of GROUPS) { run.order[G.id] = shuffle(g[G.id].map(e => e.id)).slice(0, MAX); run.g[G.id] = { n: g[G.id].length, asked: [], spot: [] }; }
    run.total = Object.values(g).reduce((s, a) => s + a.length, 0);
    store.set(RUN(p), run); return run;
  }
  const save = run => store.set(RUN(run.p), run);
  const drop = p => store.set(RUN(p), null);
  // global honesty: how often "know it" held up when checked (with a gentle prior)
  function spotAcc(run) {
    let r = 0, n = 0; for (const x of Object.values(run.g)) for (const s of x.spot) { n++; if (s.ok) r++; }
    return (r + 2) / (n + 2);
  }
  // score of one answer: know 1 (× honesty if not checked), checked & wrong 0, not sure ½, don't know 0
  function groupRate(run, gid) {
    const x = run.g[gid]; if (!x.asked.length) return null;
    const acc = spotAcc(run), sp = new Map(x.spot.map(s => [s.id, s.ok]));
    const sum = x.asked.reduce((s, a) => s + (a.a === 'k' ? (sp.has(a.id) ? (sp.get(a.id) ? 1 : 0) : acc) : a.a === 'u' ? .5 : 0), 0);
    return sum / x.asked.length;
  }
  function groupDone(run, gid) {
    const x = run.g[gid], n = x.asked.length, cap = Math.min(run.order[gid].length, lowStart(run) && gid !== 'lesson' && gid !== 'phr' ? LOWMAX : MAX);
    if (n >= cap) return true;
    const r = groupRate(run, gid);
    if (n >= MIN && (r >= .9 || r <= .1)) return true;
    if (n >= 14 && (r >= .8 || r <= .2)) return true;
    return false;
  }
  // knew under a quarter of the first two groups: the rest are short (it's sure they're mostly new)
  const lowStart = run => { const a = groupRate(run, 'lesson'), b = groupRate(run, 'phr'); return a != null && b != null && run.g.phr.asked.length >= MIN && (a + b) / 2 < .25; };
  const curGroup = run => { while (run.gi < GROUPS.length && (groupDone(run, GROUPS[run.gi].id) || !run.order[GROUPS[run.gi].id].length)) run.gi++; return GROUPS[run.gi] || null; };
  function nextWord(run) {
    const G = curGroup(run); if (!G) return null;
    const x = run.g[G.id], id = run.order[G.id][x.asked.length], e = WL.words().find(w => w.id === id);
    if (!e) { run.order[G.id] = run.order[G.id].filter(y => y !== id); return nextWord(run); }   // word gone from the list since the start
    return { G, e, i: x.asked.length };
  }
  // every 3rd "know it" in a group gets a check
  function answerWord(run, gid, id, a, ms) {
    const x = run.g[gid]; x.asked.push({ id, a }); run.ms += Math.min(ms || 0, 60000);
    const knows = x.asked.filter(y => y.a === 'k').length;
    save(run);
    return a === 'k' && knows % 3 === 0;
  }
  function spotQ(run, gid, id) {
    const e = WL.words().find(w => w.id === id), pool = shuffle(groups()[gid].filter(w => w.id !== id && WL.shortMeaning(w.meaning) !== WL.shortMeaning(e.meaning)));
    const opts = shuffle([e, ...pool.slice(0, 3)]);
    return { e, opts: opts.map(w => ({ id: w.id, t: w.meaning.length <= 48 ? w.meaning : WL.shortMeaning(w.meaning) || w.meaning })) };
  }
  function answerSpot(run, gid, id, ok, ms) { run.g[gid].spot.push({ id, ok }); run.ms += Math.min(ms || 0, 60000); save(run); }

  // ---------- grammar: 3 per point, why / gap (choices), canon sentences only ----------
  // (no English under "who is doing it?": it would give the answer away)
  function gramQs() {
    const G = window.GRAMMAR; if (!G) return [];
    const out = [];
    for (const pt of PTS) {
      const items = shuffle(G.pointItems(pt)); let n = 0;
      for (const it of items) {
        if (n >= 3) break;
        const ts = G.types(it, pt).filter(t => t === 'why' || t === 'gap'); if (!ts.length) continue;
        const q = G.build(it, pt, shuffle(ts)[0]); if (!q.opts || !q.opts.length || q.right == null) continue;
        out.push({ pt, type: q.type, jo: it.jo, en: pt === 'who' && q.type === 'why' ? '' : it.en, T: q.T, gap: q.gap, show: q.show, mark: q.mark, ask: q.ask || (q.type === 'gap' ? 'What goes in the gap?' : ''), opts: q.opts, right: q.right });
        n++;
      }
    }
    return out;
  }
  function answerGram(run, i, ok, ms) { run.gram.ans = run.gram.ans || []; run.gram.ans[i] = ok; run.ms += Math.min(ms || 0, 60000); save(run); }
  function gramScore(run) {
    const by = {}; (run.gram.qs || []).forEach((q, i) => { const a = run.gram.ans?.[i]; (by[q.pt] ||= { r: 0, n: 0 }).n++; if (a) by[q.pt].r++; });
    const passed = PTS.filter(pt => by[pt] && by[pt].r >= Math.min(2, by[pt].n));
    return { by, passed };
  }

  // ---------- reading: sentences.txt levels 1–4, 3 each; stop at the first level missed ----------
  function readQs(level) {
    const all = (window.SENTENCES?.load() || []).filter(s => s.level === level && s.meaning && s.phrase);
    return shuffle(all).slice(0, 3).map(s => {
      const others = shuffle(all.filter(o => o.meaning !== s.meaning)).slice(0, 3).map(o => o.meaning);
      return { jo: s.phrase, right: s.meaning, opts: shuffle([s.meaning, ...others]) };
    });
  }
  function answerRead(run, ok, ms) {
    const R = run.read; R.ans = R.ans || []; R.ans.push(ok); run.ms += Math.min(ms || 0, 60000);
    if (R.ans.length >= R.qs.length) {
      const r = R.ans.filter(Boolean).length; (R.res ||= {})[R.level] = r;
      if (r >= 2 && R.level < 4) { R.level++; R.qs = readQs(R.level); R.ans = []; if (!R.qs.length) R.done = true; }
      else R.done = true;
    }
    save(run);
  }
  const readLevel = run => { let l = 0; for (let k = 1; k <= 4; k++) if ((run.read.res?.[k] ?? -1) >= 2) l = k; else break; return l; };

  // ---------- result ----------
  function result(run) {
    const g = groups(), per = {};
    let est = 0;
    for (const G of GROUPS) {
      const r = groupRate(run, G.id), n = g[G.id].length;
      const knew = run.g[G.id].asked.filter(a => a.a === 'k' && !run.g[G.id].spot.some(s => s.id === a.id && !s.ok)).map(a => a.id);
      const missed = run.g[G.id].asked.filter(a => a.a === 'n' || run.g[G.id].spot.some(s => s.id === a.id && !s.ok)).map(a => a.id);
      per[G.id] = { n, asked: run.g[G.id].asked.length, rate: r ?? 0, knew, missed };
      est += Math.round((r ?? 0) * n);
    }
    const gs = gramScore(run), rl = readLevel(run), L = levelOf(est, gs.passed.length, rl);
    const weakPt = PTS.find(pt => !gs.passed.includes(pt));
    return { at: run.at, est, total: run.total, per, gram: gs.passed.length, gramBy: gs.by, weakPt, read: rl, level: L.k, li: L.i, parts: L.parts, low: L.low, mins: Math.max(1, Math.round(run.ms / 60000)) };
  }
  // store the summary in the person's synced history; add the words they picked to known
  function finish(p, res, add) {
    const x = log(p);
    x.checks = (x.checks || []).filter(c => c.at !== res.at);
    x.checks.push({ at: res.at, level: res.level, est: res.est, total: res.total, gram: res.gram, read: res.read, mins: res.mins,
      groups: Object.fromEntries(Object.entries(res.per).map(([k, v]) => [k, { n: v.n, asked: v.asked, rate: Math.round(v.rate * 100) / 100 }])) });
    x.placed = x.placed || {};
    const t = Date.now(); let n = 0;
    for (const id of add) if (!x.placed[id]) { x.placed[id] = t; n++; }
    saveLog(p, x); drop(p); store.set(SKIP(p), false);
    return n;
  }

  // ---------- small views shared by Home, Learn and the Family person page ----------
  const fmt = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const badge = (k, sm) => `<span class="lvlb${sm ? ' sm' : ''}">${k}</span>`;
  function chartSVG(p) {
    const cs = checks(p); if (!cs.length) return '';
    const W = 340, H = 150, x0 = 34, x1 = 326, rows = LEVELS.length + 1;   // Pre-A1 … C2
    const y = i => 128 - (i + 1) * (108 / (rows - 1));
    const nd = nextDue(p), t0 = cs[0].at, t1 = Math.max(nd || 0, cs[cs.length - 1].at, t0 + 864e5);
    const x = t => cs.length === 1 && !nd ? (x0 + x1) / 2 : x0 + (t - t0) / (t1 - t0) * (x1 - x0);
    const li = c => LEVELS.findIndex(L => L.k === c.level);
    const grid = [-1, ...LEVELS.map((_, i) => i)].map(i => `<line x1="${x0}" y1="${y(i)}" x2="${x1}" y2="${y(i)}" stroke="var(--line)"/><text x="2" y="${y(i) + 4}" font-size="11" fill="var(--muted)">${name(i)}</text>`).join('');
    const pts = cs.map(c => `${x(c.at).toFixed(1)},${y(li(c)).toFixed(1)}`).join(' ');
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Level over time">${grid}
      ${cs.length > 1 ? `<polyline fill="none" stroke="var(--accent)" stroke-width="3" points="${pts}"/>` : ''}
      ${cs.map(c => `<circle cx="${x(c.at).toFixed(1)}" cy="${y(li(c)).toFixed(1)}" r="5" fill="var(--accent)"/>`).join('')}
      ${nd && nd > cs[cs.length - 1].at ? `<circle cx="${x(nd).toFixed(1)}" cy="${y(li(cs[cs.length - 1])).toFixed(1)}" r="5" fill="none" stroke="var(--muted)" stroke-dasharray="3 3"/>` : ''}
      <text x="${x0}" y="146" font-size="11" fill="var(--muted)">${fmt(t0)}</text>${nd ? `<text x="${x1}" y="146" font-size="11" fill="var(--muted)" text-anchor="end">${fmt(nd)}</text>` : ''}</svg>`;
  }
  function historyHTML(p, max = 4) {
    const cs = checks(p).reverse(); if (!cs.length) return '';
    const nd = nextDue(p);
    return `${chartSVG(p)}${cs.slice(0, max).map((c, i) => `<div class="wrow"><span class="grow">${fmt(c.at)}</span><span class="pill${i ? ' mute' : ''}">${c.level}</span><span class="muted">~${c.est.toLocaleString()} · ${c.gram}/4 · L${c.read}</span></div>`).join('')}
      ${nd ? `<div class="muted" style="font-size:13px; margin-top:6px">Next check: ${new Date(nd).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })} · every ${everyTxt(p)}</div>` : ''}`;
  }
  // Home card: due (reminder on), in progress, or never taken (once, until "Not now")
  function homeCard(p) {
    if (WL.isKid(p)) return '';
    const run = running(p), l = last(p), due = isDue(p);
    if (run) return `<a class="card todo" href="check.html#go" style="text-decoration:none"><span class="ic">📏</span><span class="grow"><b>Finish your level check</b><small>Paused · pick up where you left off</small></span><span>›</span></a>`;
    if (due) return `<div class="card" style="border:2px solid var(--accent)"><div class="kick">📏 Level check · due today</div>
      ${l ? `<div class="row" style="gap:12px; margin-top:8px">${badge(l.level, 1)}<div class="grow"><b>Last check: ${l.level} · ~${l.est.toLocaleString()} words</b><small class="muted" style="display:block">${fmt(l.at)} · every ${everyTxt(p)} for you</small></div></div>` : ''}
      <a href="check.html#go"><button class="primary" style="width:100%; padding:14px; font-size:17px; margin-top:10px">▶ Start · about 20 min</button></a>
      <div class="muted" style="font-size:13px; margin-top:6px">You can pause and finish later.</div></div>`;
    if (!l && !skipped(p)) return `<div class="card"><div class="kick">📏 Find your level</div>
      <div class="muted" style="font-size:14px; margin-top:4px">About 20 minutes: words, grammar and reading. Cards, Review and stories then fit what you really know.</div>
      <div class="row" style="margin-top:8px"><a href="check.html"><button class="primary">Take the check</button></a><button id="chkSkip">Not now</button></div></div>`;
    return '';
  }

  window.CHECK = { LEVELS, GROUPS, PTS, EVERY, levelOf, name, checks, last, every, setEvery, nextDue, isDue, running, skip, skipped,
    groups, start, save, drop, nextWord, answerWord, spotQ, answerSpot, groupRate, curGroup, gramQs, answerGram, gramScore,
    readQs, answerRead, readLevel, result, finish, chartSVG, historyHTML, homeCard, badge, fmt };
})();
