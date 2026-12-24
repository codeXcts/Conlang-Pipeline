/* 🧭 The new layout (v2.5.0), on every grown-up page (after core.js; art.js draws the pictures):
 *   top bar      Hadzia flag (level, words, what's new) · 🔥 streak · 🏁 race place · ⚙️ settings · 👑 Manage (admins)
 *   🔎 Lookup    an overlay over the page you're on; never on lessons, quizzes, cards, checks or Conquest
 *   the ring     SHELL.ring(): today's checklist (or tonight's three steps), one coloured part per step
 *   🎉           the full-screen moment when the ring closes: once a day, only when nothing is running
 *   🌗 Hadzia mode app labels in Hadzia (Lexicon batch 33 list), English small underneath, per person
 */
(function () {
  'use strict';
  const { store, esc } = WL, A = window.ART, $ = (s, el = document) => el.querySelector(s);
  const pg = WL.here(), hash = () => location.hash;
  const HUB = ['learn.html', 'talk.html', 'progress.html', 'manage.html'];
  const FOCUS = ['lesson.html', 'sheet.html', 'quiz.html', 'flashcards.html', 'check.html', 'conquest.html', 'testing.html'];   // nothing over a run: no top bar, no Lookup
  const kind = HUB.includes(pg) ? 'hub' : FOCUS.includes(pg) ? 'focus' : 'sub';
  const moving = () => WL.motion() === 'on' && !matchMedia('(prefers-reduced-motion: reduce)').matches;

  // load more scripts only when something needs them (Lookup, the level sheet…)
  const GLOBAL = { 'phrases.js': 'PHRASES', 'stories.js': 'STORIES', 'lessons.js': 'LESSONS', 'family.js': 'FAM', 'grammar.js': 'GRAMMAR', 'audio.js': 'AUDIO', 'check.js': 'CHECK', 'sheets.js': 'SHEETS', 'talogram.js': 'TG', 'pals.js': 'TALPALS', 'board.js': 'BOARD' };
  const loading = {};
  async function need(...files) {
    for (const f of files) { if (window[GLOBAL[f]]) continue;
      await (loading[f] ||= new Promise(res => { const s = document.createElement('script'); s.src = f; s.onload = s.onerror = res; document.head.appendChild(s); })); }
  }

  // ---------- who sees the crown ----------
  // admins; and until an Admin PIN is set (nothing is restricted yet) any grown-up, so the tools can still be reached
  const isAdmin = () => { const P = WL.perm; if (!P || P.previewing?.() || WL.kidsLocked()) return false; return !P.active() ? !WL.isKid(WL.me()) : P.roleOf(WL.me()) === 'admin'; };
  const palsWaiting = () => { try { return window.TALPALS ? TALPALS.pending() : +(store.get('wl.pals.pending', 0) || 0); } catch { return 0; } };
  function waiting() { const b = store.get('wl.sheets.badge', null) || {}; const w = { grade: b.grade || 0, reports: +(store.get('wl.reports.badge', 0) || 0), pals: palsWaiting(), write: writeWaiting() }; w.n = w.grade + w.reports + w.pals + w.write; return w; }
  // 📖 pieces from the Hadzia-only course nobody has answered yet (course.js has the rest)
  function writeWaiting() { let n = 0; try { const me = WL.me(), K = Object.keys(localStorage), got = {}; for (const k of K) if (k.startsWith('talo.write.r.')) for (const [q, r] of Object.entries(store.get(k, null)?.items || {})) if (!got[q] || r.t > got[q].t) got[q] = r;
    for (const k of K) if (k.startsWith('talo.write.p.') && !WL.isGone?.(k.slice(13))) for (const [id, x] of Object.entries(store.get(k, null)?.items || {})) if ((k.slice(13) !== me || x.w === 99) && got[k.slice(13) + '|' + id]?.at !== x.at) n++; } catch {} return n; }

  // ---------- 🌗 Hadzia mode: labels from canon/lexicon/batch-33.md; anything not here stays English ----------
  const TALO = { Home: 'dzom', Learn: 'cëgu', 'Read & Listen': 'sër i eğor', Family: 'jōsin', More: 'zan', Study: 'cebom', Settings: 'dersala', Manage: 'golfu', 'Back to learning': 'zįjanç pa cëguso',
    Lookup: 'wëdi', Phrases: 'frazbe', 'My pile': 'grorso da mwa', Grammar: 'gramer', Record: 'šarbaço', Recording: 'šarbaço', Grading: 'not', Kids: 'abu', Pals: 'kamarad', Lessons: 'lëson', Flashcards: 'jalhos', Cards: 'jalhos', Quiz: 'zerįvaç',
    Alphabet: 'alfabe', Stories: 'mečos', Workshop: 'atelje', Insights: 'aseral', Reports: 'rapor', Rewards: 'sënsola', 'The family board': 'tablo da jōsin', 'Family board': 'tablo da jōsin',
    Start: 'cen', Next: 'udzomį', Back: 'zįjanç', Done: 'metsuna', Check: 'ajelę', 'Try again': 'lučo pavo', Send: 'tsol', 'Send anyway': 'tsol enųwu', 'Fix it': 'tsën', Save: 'tsoltsu', Delete: 'limjeną', Edit: 'ebi', Cancel: 'rulma',
    Play: 'eğor', Hint: 'selnun', Skip: 'sraze', Correct: 'fro', Right: 'fro', Wrong: 'ril', Today: 'jēha', Practice: 'rūvas', Practise: 'rūvas', Words: 'lilše', Sentence: 'fraz', Question: 'kētjon', Rule: 'regl', Report: 'rapor',
    Waiting: 'ēto', Points: 'ëmbual', Score: 'ëmbual', Coins: 'soldo', Stars: 'ēgu', Level: 'tatsu', Look: 'mirola', 'Dark mode': 'egun', Sound: 'tsum', Name: 'fašu', Password: 'modpas',
    Talk: 'mun', Library: 'biblijotek', 'Say it': 'dëm', Write: 'clu', Moments: 'formam', Race: 'kurs' };
  const TM = 'wl.talomode';   // { name: { on, t } }, synced per person (newest wins)
  const talo = (p = WL.me()) => !!(store.get(TM, {}) || {})[p]?.on;
  function setTalo(on, p = WL.me()) { const a = store.get(TM, {}) || {}; a[p] = { on: !!on, t: Date.now() }; store.set(TM, a); location.reload(); }
  const tlHTML = en => `<span class="tl" data-en="${esc(en)}"><span>${esc(TALO[en])}</span><small>${esc(en)}</small></span>`;
  // swap labels in place: only buttons, links, titles and bold tile names whose whole text is a label; never inside exercises
  const LABELS = 'button, a, a b, button b, h1, h2, .tl0, .sn, .kick';
  function taloPass(root) {
    const els = [...(root.matches?.(LABELS) ? [root] : []), ...(root.querySelectorAll?.(LABELS) || [])];
    for (const el of els) {
      if (el.closest('[data-notalo], .q, .opts, .choices, .rd, dialog.tip')) continue;
      for (const n of el.childNodes) { if (n.nodeType !== 3) continue;
        const m = n.textContent.match(/^(\s*(?:\p{Extended_Pictographic}\uFE0F?\s*)?)(.*?)(\s*[›→▸]?\s*)$/u), k = m && m[2].trim(); if (!k || !TALO[k] || n.parentElement.closest('.tl')) continue;
        const t = document.createElement('template'); t.innerHTML = esc(m[1]) + tlHTML(k) + esc(m[3]); n.replaceWith(t.content); break; }
    }
  }
  if (talo() && !WL.kidsLocked()) {
    const go = () => { taloPass(document.body); new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) taloPass(n); }).observe(document.body, { childList: true, subtree: true }); };
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
  }

  // ---------- the ring: today's checklist, or tonight's three steps ----------
  const ICON = { lesson: 'book', story: 'leaf', cards: 'cards', quiz: 'quiz', phrases: 'gap', listen: 'ear', drills: 'swap', grammar: 'blocks', sheet: 'sheet', kids: 'star', dada: 'heart', tonight: 'sun', record: 'mic', points: 'star', review: 'cards', phrase: 'sun' };
  const SHORT = { lesson: 'Lesson', story: 'Story', cards: 'Cards', quiz: 'Word quiz', phrases: 'Phrase quiz', listen: 'Listening', drills: 'Endings', grammar: 'Grammar', sheet: 'Worksheet', kids: 'Kids app', dada: 'With Dada', tonight: 'Say it', record: 'Record', points: 'Practice' };
  const HREF = { lesson: 'learn.html#lessons', story: 'reader.html', cards: 'flashcards.html', quiz: 'quiz.html', phrases: 'quiz.html#phrases', listen: 'quiz.html#listen', drills: 'quiz.html#drills', grammar: 'grammar.html', sheet: 'learn.html#lessons', record: 'record.html', kids: 'games.html', points: 'learn.html#practise' };
  const COL = [1, 3, 2, 4, 6, 5];
  function ring(me = WL.me()) {
    const list = WL.goals?.today(me); let it;
    const rd = (store.get('talo.road.p.' + me, null) || {}).mode === 'road', st2 = x => rd && x.key === 'lesson';   // on the road a lesson is two stops
    if (list) it = list.map(x => st2(x) ? { k: 'lesson', t: 'Stops', long: `Walk ${x.target * 2} stops`, ic: 'book', done: x.done, have: Math.round(x.have * 2), target: x.target * 2, href: HREF.lesson, act: '' } : ({ k: x.key, t: SHORT[x.key] || x.label, long: x.key === 'tonight' ? "Tonight's phrase" : x.label, ic: ICON[x.key] || 'star', done: x.done, have: x.have, target: x.target, href: HREF[x.key] || '', act: x.key === 'tonight' ? 'phrase' : '' }));
    else {
      const mx = WL.mix, nx = mx.next(), ts = WL.tonightState(me), ph = WL.tonightPhrase?.();
      it = [{ k: 'review', t: 'Review', long: 'Review', ic: 'cards', done: mx.isDone(), have: mx.state().done.length, target: 3, href: nx ? nx.href : 'flashcards.html' },
        { k: 'story', t: 'Story', long: 'Story time', ic: 'leaf', done: ts.story === 'done' || ts.story === 'skip', have: 0, target: 1, href: 'reader.html' }];
      if (ph || !window.LESSONS) it.push({ k: 'phrase', t: 'Phrase', long: "Tonight's phrase", ic: 'sun', done: WL.saidToday(me), have: 0, target: 1, act: 'phrase' });
    }
    it.forEach((x, i) => { x.c = COL[i % 6]; x.frac = x.done ? 1 : Math.min(.9, (x.have || 0) / Math.max(1, x.target)); });
    const done = it.filter(x => x.done).length;
    return { items: it, done, n: it.length, full: it.length > 0 && done === it.length, list: !!list };
  }
  const arc = (cx, cy, r, a0, a1) => { const f = a => [cx + r * Math.sin(a * Math.PI / 180), cy - r * Math.cos(a * Math.PI / 180)], [x0, y0] = f(a0), [x1, y1] = f(a1); return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
  // coloured parts round a circle of 210 × 210
  function ringSVG(R, o = {}) {
    const c = 105, r = o.r || 78, n = R.n, gap = n > 1 ? Math.min(6, 26 / n + 2) + (n > 8 ? 0 : 1.5) : 0, w = o.w || 15, full = R.full;
    let g = o.bare ? '' : `<circle cx="${c}" cy="${c}" r="${r + 26}" fill="${A.palette().sun}" opacity=".35"/><circle cx="${c}" cy="${c}" r="${r + 11}" fill="var(--panel)"/><circle cx="${c}" cy="${c}" r="${r - 13}" fill="${full ? 'var(--c5)' : '#fff0c2'}"/>`;
    R.items.forEach((x, i) => { const a0 = i * 360 / n + gap, a1 = (i + 1) * 360 / n - gap - (n === 1 ? .1 : 0);
      g += `<path d="${arc(c, c, r, a0, a1)}" stroke="${o.track || 'var(--line)'}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
      if (x.frac > 0) g += `<path class="${o.seg && i === n - 1 ? 'seg' : ''}" pathLength="100" d="${arc(c, c, r, a0, a0 + (a1 - a0) * x.frac)}" stroke="var(--c${x.c})" stroke-width="${w}" fill="none" stroke-linecap="round"/>`; });
    return `<svg class="rg" role="img" aria-label="${R.done} of ${n} steps done" viewBox="0 0 210 210">${g}${o.extra || ''}</svg>`;
  }

  // a small ring for lists of people (Family, Quiz): their checklist today, or whether they practised
  WL.ringHTML = (p, size = 54) => { const list = WL.goals?.today(p), mine = p === WL.me(); let R;
    if (list || (mine && !WL.isKid(p))) R = ring(p); else { const on = WL.todayCount(p) > 0; R = { n: 1, done: +on, full: on, items: [{ c: 5, frac: on ? 1 : 0 }] }; }
    return `<span class="mring" style="width:${size}px; height:${size}px" title="${R.done} of ${R.n} today">${ringSVG(R, { bare: true, r: 90, w: 24 })}<b>${R.full ? A.ic('check', Math.round(size * .5), 'var(--good)') : R.n > 1 ? `${R.done}/${R.n}` : ''}</b></span>`; };

  // ---------- top bar ----------
  const ord = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');
  function topHTML() {
    const me = WL.me(), st = WL.streak(me), race = WL.race(), i = race.findIndex(x => x.n === me), mine = race[i], admin = isAdmin(), w = waiting(), mg = WL.MANAGE_PAGES.includes(pg);
    const pos = i >= 0 && (mine.pts || mine.pct) && race.length > 1 ? ord(i + 1) : '–';
    return `<header class="topbar" data-permfree>
      <button data-top="flag" aria-label="Your level, your words and what's new"><span class="fl">${A.flag(36)}</span></button>
      <button data-top="streak" aria-label="${st.days} day streak" class="${st.today ? '' : 'off0'}">${A.ic('flame', 25, st.today ? 'var(--fire)' : 'var(--muted)', st.today ? '#ffd23f' : 'var(--line)')}<span class="flame" data-days="${st.days}">${st.days}</span></button>
      <a href="progress.html#race" aria-label="${pos === '–' ? 'The family race' : pos + ' in the family race'}">${A.ic('race', 24, 'var(--flagc)', '#fff')}${pos}</a>
      <button type="button" data-report aria-label="Report a problem">${A.ic('bug', 25, '#e5352b', '#e5352b', 'var(--panel)')}</button>
      <a href="settings.html" aria-label="${pg === 'settings.html' ? 'Settings, tap to go back' : 'Settings'}" class="${pg === 'settings.html' ? 'mgon' : ''}">${A.ic('gear', 24, 'var(--gear)', 'var(--panel)')}</a>
      ${admin ? `<a href="${mg ? 'learn.html' : 'manage.html'}" data-crown aria-label="${mg ? 'Back to learning' : 'Manage'}" class="${mg ? 'mgon' : ''}">${A.ic('crown', 26, 'var(--crown)', '#fff3c4')}${w.n && !mg ? `<span class="tbadge">${w.n > 9 ? '9+' : w.n}</span>` : ''}</a>` : `<a href="talpals.html" aria-label="TalPals" class="${pg === 'talpals.html' ? 'mgon' : ''}">${A.ic('paw', 26, '#9b5fd0', '#b984e6')}</a>`}</header>`;
  }
  function mountTop() {
    if (kind === 'focus' || WL.kidsLocked()) return;
    const old = $('.topbar'); if (old) { old.outerHTML = topHTML(); return; }
    const pv = document.getElementById('permPrev'); pv ? pv.insertAdjacentHTML('afterend', topHTML()) : document.body.insertAdjacentHTML('afterbegin', topHTML());
  }
  let skyArg = null;
  function sky(h = 128, o = {}) { let s = $('.skyhead'); if (!s) { s = document.createElement('div'); s.className = 'skyhead'; document.body.prepend(s); } s.style.height = h + 'px'; skyArg = [h, o];
    const tab = document.documentElement.classList.contains('tab'); let w = 390, sh = o.h || Math.max(h, 170);
    if (tab) { const W = s.offsetWidth || 700, H = s.offsetHeight || h, k = Math.max(1.2, Math.min(W / 390, H / 235)); w = Math.round(W / k); sh = Math.round(H / k); }
    s.innerHTML = A.scene(w, sh, tab ? { ...o, townx: Math.max(o.townx ?? .74, .74) } : o); return s; }
  // turning the iPad: draw the scenery (and pages that measure) again
  let lay = ''; const layout = () => ['tab', 'wide'].filter(c => document.documentElement.classList.contains(c)).join(), relay = () => { const l = layout() + '|' + innerWidth; if (l === lay) return; const first = !lay; lay = l; if (!first && layout()) { if (skyArg && $('.skyhead')) sky(...skyArg); document.dispatchEvent(new CustomEvent('wl:layout')); } };
  addEventListener('resize', () => { clearTimeout(relay.t); relay.t = setTimeout(relay, 120); }); setTimeout(relay, 0);
  function frame() {
    document.body.classList.add(kind + 'page');
    if (kind !== 'sub' || WL.kidsLocked()) return;
    const keep = [...document.body.children].filter(n => !/^(SCRIPT|STYLE|DIALOG|NAV|TEMPLATE)$/.test(n.tagName) && !n.matches('.topbar, .skyhead, #toast, .more, .sheet, #permPrev, #mixbar, #updBanner'));
    const w = document.createElement('div'); w.className = 'pgsheet'; keep[0]?.before(w); w.append(...keep);
    sky(128, { hz: .7, townx: .8, h: 150 });
  }

  // ---------- sheets behind the flag and the flame ----------
  // 🔎 Break it down, on top of the page (v2.7.0): the quiz or lesson underneath keeps its place
  function breakDown(text) {
    const toks = WL.tokensOf(text), rows = toks.map(t => { const r = WL.analyze(t); return { t, r, e: r.best?.parts?.find(q => q.type === 'root')?.entry, g: r.best ? WL.glossOf(r.best) : '' }; });
    const d = up(`<div class="row" style="flex-wrap:nowrap"><h2 class="grow">Break it down</h2>${closeB}</div><div class="rlo" style="margin:8px 0 12px">${esc(text)}</div>
      ${rows.map(x => `<button class="lkrow" data-bw="${esc(x.t)}" style="background:var(--s2); margin-top:6px"><span class="grow"><span class="t">${esc(x.t)}</span><span class="e">${x.r.best ? `${WL.morphHTML(x.r.best)}${x.e?.meaning ? ' · ' + esc(x.e.meaning.split(/;(?![^(]*\))/)[0]) : ''}` : 'a name, or not in the word list'}</span></span>${A.ic('lens', 22, 'var(--muted)', 'var(--panel)')}</button>`).join('')}
      <p class="muted" style="margin:12px 0 0">Tap a word for its card and how to say it.</p>`);
    d.querySelectorAll('[data-bw]').forEach(b => b.onclick = () => WL.wordSheet(b.dataset.bw));
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-breakdown]'); if (b) { e.preventDefault(); e.stopPropagation(); breakDown(b.dataset.breakdown); } }, true);
  // ⚙️ the gear is a way in and back out: in Settings it returns to the page (and the spot) you came from
  const FROM = 'talo.settings.from', SPOT = 'talo.settings.spot';
  document.addEventListener('click', e => { const g = e.target.closest('.topbar a[aria-label^="Settings"], .topbar a[data-gearback]'); if (!g) return;
    if (pg !== 'settings.html') { try { sessionStorage.setItem(FROM, JSON.stringify({ u: (pg || 'learn.html') + location.search + location.hash, y: Math.round(scrollY) })); } catch {} return; }
    e.preventDefault(); let f = null; try { f = JSON.parse(sessionStorage.getItem(FROM)); sessionStorage.setItem(SPOT, JSON.stringify(f)); } catch {} location.href = f?.u || 'learn.html'; });
  if (pg !== 'settings.html') { let f = null; try { f = JSON.parse(sessionStorage.getItem(SPOT)); sessionStorage.removeItem(SPOT); } catch {}
    if (f?.y > 40 && f.u.split(/[?#]/)[0] === pg) { let n = 0, stop = false; for (const ev of ['touchstart', 'wheel', 'keydown']) addEventListener(ev, () => { stop = true; }, { once: true, passive: true });
      const go = () => { if (stop || document.body.classList.contains('roadpage')) return; scrollTo(0, f.y); if (Math.abs(scrollY - f.y) > 4 && n++ < 12) setTimeout(go, 150); }; addEventListener('load', () => setTimeout(go, 60)); } }
  function up(html) { $('.upsheet')?.remove(); const d = document.createElement('div'); d.className = 'upsheet'; d.setAttribute('role', 'dialog'); d.innerHTML = `<div class="p">${html}</div>`; document.body.appendChild(d);
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.remove(); }); return d; }
  const closeB = `<button class="rnd" data-x aria-label="Close">${A.ic('x', 20, 'var(--ink)')}</button>`;
  async function levelSheet() {
    await need('lessons.js', 'stories.js', 'check.js');
    const me = WL.me(), l = window.CHECK?.last?.(me), n = WL.known(me).size, tot = WL.defined().length, nw = WL.newWords(30).length, on = talo();
    up(`<div class="row" style="flex-wrap:nowrap; gap:14px"><span style="filter:drop-shadow(0 5px 8px #0003)">${A.flag(96, 10)}</span><div class="grow"><h2>${esc(me)}</h2><div class="muted">${l ? `${window.CHECK.fmt(l.at)} · about ${l.est.toLocaleString()} words` : 'No level check yet'}</div></div>${closeB}</div>
      <div class="softs" style="margin-top:16px"><a class="soft k2" href="check.html"><b>${l ? esc(String(l.level)) : 'Find it'}</b><small>your level</small>${A.ic('bell', 44, 'var(--c2)', 'var(--c5)')}</a>
        <a class="soft k1" href="learn.html#library"><b>${n.toLocaleString()}</b><small>words you know, of ${tot.toLocaleString()}</small>${A.ic('cards', 44, 'var(--c1)', 'var(--c5)')}</a></div>
      <a class="hrow k4" href="new.html" style="margin-top:12px">${A.ic('leaf', 34, 'var(--c4)', 'var(--c5)')}<span class="g"><b>New words</b><small>${nw ? nw + ' in the last 30 days' : 'none lately'}</small></span></a>
      <a class="hrow k3" href="settings.html#whatsnew" style="margin-top:12px">${A.ic('star', 34, 'var(--c3)')}<span class="g"><b>What's new in the app</b><small>${esc(WL.VERSION)}</small></span></a>
      <button class="hrow k6" data-tm style="margin-top:12px">${A.ic('moon', 34, 'var(--c6)', 'var(--c6)')}<span class="g"><b>Hadzia mode: ${on ? 'on' : 'off'}</b><small>${on ? 'The app’s buttons are in Hadzia, with the English underneath.' : 'Put the app’s buttons in Hadzia, with the English underneath.'}</small></span></button>`)
      .querySelector('[data-tm]').onclick = () => setTalo(!on);
  }
  let calM = 0;
  function streakSheet() {
    const me = WL.me(), st = WL.streak(me), act = WL.activity(me), now = new Date(), m = new Date(now.getFullYear(), now.getMonth() + calM, 1), n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), off = (m.getDay() + 6) % 7;
    const cells = Array.from({ length: off + n }, (_, i) => { if (i < off) return '<span></span>'; const d = i - off + 1, k = WL.day(new Date(m.getFullYear(), m.getMonth(), d)), on = !!act[k], fr = st.frozen.includes(k), today = k === WL.day();
      return `<span style="aspect-ratio:1; border-radius:50%; display:flex; align-items:center; justify-content:center; font:700 15px/1 var(--hfont); ${on ? 'background:var(--c5); color:var(--on5)' : fr ? 'background:var(--s3)' : 'color:var(--muted)'}; ${today ? 'box-shadow:0 0 0 3px var(--c1)' : ''}">${fr ? '🧊' : d}</span>`; }).join('');
    const d = up(`<div class="row" style="flex-wrap:nowrap; gap:12px">${A.ic('flame', 58, st.today ? 'var(--fire)' : 'var(--muted)', '#ffd23f')}<div class="grow"><h2>${st.days} day${st.days === 1 ? '' : 's'} in a row</h2><div class="muted">${st.today ? 'Practiced today. Any practice counts.' : st.days ? 'Practice anything today to keep it.' : 'Practice anything today to start one.'}</div></div>${closeB}</div>
      <div class="row" style="margin:16px 0 8px"><button class="rnd" data-m="-1" aria-label="Month before">‹</button><b class="grow" style="text-align:center; font:800 17px/1 var(--hfont)">${m.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b><button class="rnd" data-m="1" aria-label="Next month" ${calM >= 0 ? 'disabled' : ''}>›</button></div>
      <div style="display:grid; grid-template-columns:repeat(7,1fr); gap:6px; text-align:center">${'MTWTFSS'.split('').map(x => `<small class="muted">${x}</small>`).join('')}${cells}</div>
      <p class="muted" style="margin:14px 0 0">🧊 ${st.freezes} of 2 saved. Seven days in a row earns one; a missed day uses it and the streak goes on.</p>`);
    d.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { calM += +b.dataset.m; streakSheet(); });
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-top]'); if (t) { e.preventDefault(); calM = 0; t.dataset.top === 'flag' ? levelSheet() : streakSheet(); }
    if (e.target.closest('[data-lookup]')) { e.preventDefault(); openLookup(); }
    const tl = e.target.closest('a[href^="progress.html#race"]'); if (tl && pg === 'progress.html') { e.preventDefault(); history.replaceState(null, '', '#race'); window.dispatchEvent(new HashChangeEvent('hashchange')); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });

  // ---------- 🔎 Lookup over any page ----------
  const lookOK = () => kind !== 'focus' && (!WL.can || WL.can('lookup')) && !(pg === 'grammar.html' && /^#(go|change|ask|join|done)/.test(hash())) && !(pg === 'alphabet.html' && /^#practice/.test(hash())) && pg !== 'index.html';
  let LQ = '', LTAB = 'words', LOPEN = '';
  async function openLookup(q) {
    if (!lookOK()) return; if (q != null) LQ = q;
    if ($('#lookup')) return;
    const d = document.createElement('div'); d.id = 'lookup'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Look up'); d.setAttribute('data-notalo', '');
    d.innerHTML = `<div class="p"><div class="row" style="flex-wrap:nowrap"><label class="q">${A.ic('lens', 24, '#3a2600')}<input type="search" aria-label="Look up a word, in Hadzia or English" placeholder="Hadzia or English" enterkeyhint="search" value="${esc(LQ)}"></label><button class="cx" data-lx aria-label="Close">${A.ic('x', 24, 'var(--ink)')}</button></div><div class="tabs"></div><div class="res"></div></div>`;
    document.body.appendChild(d); document.documentElement.style.overflow = 'hidden';
    const inp = $('input', d); inp.focus(); inp.select();
    inp.oninput = () => { LQ = inp.value; LOPEN = ''; drawLookup(); };
    d.addEventListener('click', e => {
      if (e.target === d || e.target.closest('[data-lx]')) return closeLookup();
      const t = e.target.closest('[data-lt]'); if (t) { LTAB = t.dataset.lt; drawLookup(); return; }
      const pl = e.target.closest('[data-lplay]'); if (pl) { e.stopPropagation(); window.AUDIO?.play(pl.dataset.lplay); return; }
      const r = e.target.closest('[data-lw]'); if (r) { LOPEN = LOPEN === r.dataset.lw ? '' : r.dataset.lw; inp.blur(); drawLookup(); }
    });
    drawLookup();
    await need('phrases.js', 'lessons.js', 'stories.js', 'family.js', 'grammar.js', 'audio.js');
    if (!store.get('wl.grammar.md', '')) fetch('grammar.md').then(r => r.ok ? r.text() : '').then(t => { if (t) { store.set('wl.grammar.md', t); drawLookup(); } }).catch(() => {});
    drawLookup();
  }
  function closeLookup() { $('#lookup')?.remove(); document.documentElement.style.overflow = ''; document.body.classList.remove('kb'); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLookup(); });
  function findWords(raw) {
    const q = WL.fold(raw.toLowerCase().trim()); if (!q) return [];
    const re = new RegExp('(^|[^a-z])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z]|$)');
    const out = [];
    for (const w of WL.defined()) {
      const f = WL.fold(w.word), m = WL.fold(w.meaning), first = m.split(/[;,(]/)[0].trim().replace(/^(to|a|the) /, ''); let s = 0;
      if (f === q) s = 100; else if (first === q) s = 95; else if (m.split(/[;,]/).some(x => x.trim().replace(/^(to|a|the) /, '') === q)) s = 88; else if (f.startsWith(q)) s = 70 - Math.min(20, f.length - q.length); else if (re.test(m)) s = 60 - Math.min(15, m.length / 8); else if (q.length > 2 && f.includes(q)) s = 30; else if (q.length > 2 && m.includes(q)) s = 22;
      if (s) out.push([s, w]);
    }
    out.sort((a, b) => b[0] - a[0] || a[1].word.length - b[1].word.length);
    const r = out.map(x => x[1]);
    // a word with an ending (mağika) finds its root too
    if (!out.length || out[0][0] < 100) { const a = WL.analyze(raw.trim()), e = WL.rootEntry(a.best); if (e?.meaning && a.best.parts.length > 1) { const i = r.indexOf(e); if (i >= 0) r.splice(i, 1); r.unshift({ ...e, form: raw.trim(), gl: WL.glossOf(a.best) }); } }
    return r;
  }
  function others(raw) {
    const q = WL.fold(raw.toLowerCase().trim()), has = t => t && WL.fold(String(t).toLowerCase()).includes(q), P = [], S = [], G = []; if (q.length < 2) return { P, S, G };
    const seen = new Set(), add = (jo, en, h, m) => { if (!seen.has(jo)) { seen.add(jo); P.push({ t: jo, s: en, h, m }); } };
    for (const p of window.PHRASES ? PHRASES.load() : []) if (has(p.phrase) || has(p.meaning)) add(p.phrase, p.meaning, 'phrasebook.html', p.cat);
    for (const w of window.LESSONS ? LESSONS.load() : []) for (const ls of w.lessons) for (const p of ls.phrases) if (has(p.jo) || has(p.en)) add(p.jo, p.en, `lesson.html#w${w.n}-l${ls.n}`, `Week ${w.n} · Lesson ${ls.n}`);
    for (const st of window.FAM ? FAM.stories() : []) for (const l of st.lines || []) if (has(l.jo) || has(l.en)) S.push({ t: l.jo, s: l.en, h: `reader.html#${encodeURIComponent(FAM.storyId(st))}`, m: st.title });
    for (const x of window.GRAMMAR ? GRAMMAR.POINTS : []) { const txt = x.rule.replace(/<[^>]+>/g, ''); if (has(x.name) || has(x.sub) || has(txt)) G.push({ t: x.name, s: x.sub, h: `grammar.html#rule-${x.id}`, m: x.sec }); }
    let sec = null, title = '';
    for (const l of (store.get('wl.grammar.md', '') || '').split(/\r?\n/)) { const m = l.match(/^##\s+(\d+)\.\s+(.*)$/); if (m) { sec = m[1]; title = m[2]; continue; } if (/^##\s/.test(l)) { sec = null; continue; }
      if (sec != null && has(l) && !/^\s*-?\s*Not chosen/.test(l)) G.push({ t: `§${sec} ${title}`, s: l.replace(/\*\*|\*|\[Locked\]|\[Draft\]|^\s*[-|]\s*/g, '').replace(/\|/g, ' · ').trim().slice(0, 150), h: `grammar.html#book/${sec}`, m: 'Rule book' }); }
    return { P, S, G };
  }
  function drawLookup() {
    const d = $('#lookup'); if (!d) return; const raw = LQ.trim(), W = raw ? findWords(raw) : [], O = raw ? others(raw) : { P: [], S: [], G: [] };
    const T = [['words', 'Words', W.length], ['phr', 'Phrases', O.P.length], ['sto', 'Stories', O.S.length], ['rul', 'Rules', O.G.length]];
    if (raw && LTAB !== 'words' && !T.find(t => t[0] === LTAB)[2]) LTAB = 'words';
    $('.tabs', d).innerHTML = raw ? T.map(([k, l, n]) => `<button data-lt="${k}" aria-pressed="${k === LTAB}" ${n || k === 'words' ? '' : 'disabled'}>${l}${n ? ` <span style="opacity:.75">${n > 99 ? '99+' : n}</span>` : ''}</button>`).join('') : '';
    const R = $('.res', d);
    if (!raw) { R.innerHTML = `<p class="muted" style="margin:6px 14px 14px; font-size:15px">Type a word in Hadzia or English. Endings are fine: <i>mağika</i> finds <i>maği</i>.</p>`; return; }
    const row = (w, i) => { const id = w.id + (w.form ? '*' : ''), on = LOPEN === id, k = 'w:' + w.id, snd = window.AUDIO?.has?.(k);
      return `<div class="lkrow ${on ? 'on' : ''}" data-lw="${esc(id)}" role="button" tabindex="0" aria-expanded="${on}"><span class="grow"><span class="t">${esc(w.form || w.word)}</span><span class="e">${w.form ? esc(w.gl) + ' · from <b>' + esc(w.word) + '</b>' : w.ipa ? `/${esc(w.ipa)}/` : ''} · ${esc(w.meaning)}</span></span>${snd ? `<button class="rnd" data-lplay="${esc(k)}" aria-label="Play" style="background:none">${A.ic('sound', 26, 'var(--c3)', 'var(--c5)')}</button>` : ''}</div>${on ? `<div class="lkdet">${WL.analysisHTML(WL.analyze(w.form || w.word), true)}${example(w)}</div>` : ''}`; };
    const link = x => `<a class="lkrow" href="${x.h}"><span class="grow"><span class="t" style="font-size:18px">${esc(x.t)}</span><span class="e">${esc(x.s || '')}${x.m ? ` · ${esc(x.m)}` : ''}</span></span></a>`;
    R.innerHTML = LTAB === 'words' ? (W.slice(0, 40).map(row).join('') || `<p class="muted" style="margin:6px 14px">No word for “${esc(raw)}”${O.P.length + O.S.length ? ', but it is in the other tabs' : ''}.</p>`) + (W.length > 40 ? `<a class="lkrow" href="index.html?q=${encodeURIComponent(raw)}"><b>All ${W.length} ›</b></a>` : '')
      : (LTAB === 'phr' ? O.P : LTAB === 'sto' ? O.S : O.G).slice(0, 60).map(link).join('');
  }
  function example(w) { const f = WL.fold(w.word), hit = t => WL.tokensOf(t).some(x => WL.fold(x) === f || WL.rootOf(x)?.id === w.id);
    for (const p of window.PHRASES ? PHRASES.load() : []) if (p.phrase.includes(' ') && hit(p.phrase)) return ex(p.phrase, p.meaning);
    for (const wk of window.LESSONS ? LESSONS.load() : []) for (const ls of wk.lessons) for (const p of ls.phrases) if (hit(p.jo)) return ex(p.jo, p.en);
    return ''; }
  const ex = (a, b) => `<div style="margin-top:10px; padding:12px 16px; border-radius:18px; background:#fff0c2; color:#3a2600"><span style="font:700 18px/1.25 Lora,Georgia,serif">${esc(a)}</span><br><span style="font-size:13.5px">${esc(b)}</span></div>`;

  // ---------- 🎉 the ring closes ----------
  const RK = n => 'talo.ring.p.' + n;   // { t, d: day celebrated }, synced so a second phone doesn't repeat it
  const seenToday = me => store.get(RK(me), null)?.d === WL.day();
  let celebT = null;
  function maybeCelebrate(wait = 700) { clearTimeout(celebT); celebT = setTimeout(() => {
    const me = WL.me(); if (!me || WL.isKid(me) || WL.kidsLocked() || WL.perm?.previewing?.() || seenToday(me)) return;
    const busy = document.body.classList.contains('study') && !document.body.classList.contains('k-done');   // never in the middle of a lesson, cards or a quiz
    if (busy || document.visibilityState !== 'visible' || $('dialog[open], #celeb, #tour, .more.open, #lookup, .upsheet, #bdmenu, .ctdim') || tourDue()) { if (document.visibilityState === 'visible') maybeCelebrate(1500); return; }
    const R = ring(me); if (!R.full) return;
    store.set(RK(me), { t: Date.now(), d: WL.day() }); celebrateRing(R);
  }, wait); }
  function celebrateRing(R, demo) {
    const me = WL.me(), st = WL.streak(me), mv = moving(), race = WL.race(), P = race[0]?.mode === 'pts', i = race.findIndex(x => x.n === me), mine = race[i];
    const today = mine ? (P ? WL.todayCount(me) : Math.round((mine.list ? WL.goals.dayPct(me, WL.day()) / 7 : WL.todayCount(me) / Math.max(1, WL.weekGoal(me)) * 100))) : 0;
    const val = x => P ? x.pts : x.pct, u = P ? '' : '%', before = race.map(x => ({ n: x.n, v: val(x) - (x.n === me ? today : 0) })), old = [...before].sort((a, b) => b.v - a.v), top = Math.max(1, ...race.map(val));
    const ahead = race[i - 1], behind = race[i + 1];
    const note = !mine || race.length < 2 ? '' : `+${today}${u} today · ` + (i === 0 ? (behind ? `${val(mine) - val(behind)}${u} ahead of ${behind.n}` : 'in front') : `${val(ahead) - val(mine)}${u} behind ${ahead.n}`);
    const cols = ['#ffc23d', '#ff8a73', '#8cc8ff', '#b6d46a', '#d9a8ff', '#fff']; let pet = '', seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 34; k++) { const a = rnd() * Math.PI * 2, r = 112 + rnd() * 70, x = 105 + r * Math.cos(a), y = 105 + r * Math.sin(a); pet += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${(rnd() * 360).toFixed(0)}) scale(${(.5 + rnd() * .6).toFixed(2)})"><path class="pt" style="animation-delay:${(1.3 + rnd() * .5).toFixed(2)}s" d="M0 -9 C8 -8 8 6 0 10 C-8 6 -8 -8 0 -9Z" fill="${cols[k % 6]}"/></g>`; }
    const d = document.createElement('div'); d.id = 'celeb'; d.className = mv ? 'mv' : ''; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Your ring is full'); d.setAttribute('data-notalo', '');
    const from = Math.max(0, st.days - (st.today ? 1 : 0));
    d.innerHTML = `<div class="bg">${A.scene(390, 260, { t: 'evening', hz: .5 })}</div><div class="fade"></div><div class="w">
      <div class="ringw">${ringSVG({ ...R, items: R.items.map(x => ({ ...x, frac: 1 })), full: true }, { r: 80, w: 17, bare: true, track: '#e6dff0', seg: true, extra: '' }).replace('viewBox="0 0 210 210">', `viewBox="-30 -30 270 270" style="overflow:visible; width:100%; height:100%"><circle class="gl" cx="105" cy="105" r="132" fill="#ffc23d" opacity=".22"/><circle cx="105" cy="105" r="94" fill="#fff"/>`).replace('</svg>', `<g class="po"><circle cx="105" cy="105" r="64" fill="#ffc23d"/><path d="M78 107 l19 22 L133 84" fill="none" stroke="#3a2600" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></g>${pet}</svg>`)}</div>
      <div><h1>Dzeka tsa!</h1><div class="sub">You did it. ${R.n === 1 ? 'Your step is done.' : `All ${R.n} steps done.`}</div></div>
      <div class="fire s2">${A.ic('flame', 58, '#ff8a3d', '#ffd23f')}<b id="cdays">${mv ? from : st.days}</b><span>day${st.days === 1 ? '' : 's'}<br>in a row</span></div>
      ${race.length > 1 ? `<div class="s3" style="display:flex; flex-direction:column; gap:9px"><div class="row" style="flex-wrap:nowrap; align-items:baseline"><b class="grow" style="font-size:17px">Family race</b><span style="font-size:14px; font-weight:600; color:#ffd66b">${esc(note)}</span></div>
        ${race.map((x, k) => { const b = before.find(y => y.n === x.n).v, w = v => Math.max(0, Math.round(v / top * 100)); return `<div class="rc ${x.n === me ? 'me' : ''}" data-dy="${(old.findIndex(y => y.n === x.n) - k) * 49}">${WL.avatarHTML(x.n, 40)}<div class="bar"><div data-w="${w(val(x))}" style="width:${mv ? w(b) : w(val(x))}%"><span>${esc(x.n)}</span><span>${val(x)}${u}</span></div></div></div>`; }).join('')}</div>` : ''}
      <button data-go>Continue</button></div>`;
    document.body.appendChild(d); document.documentElement.style.overflow = 'hidden'; $('[data-go]', d).focus({ preventScroll: true });
    if (mv) { d.querySelectorAll('.rc').forEach(r => { if (+r.dataset.dy) r.style.transform = `translateY(${r.dataset.dy}px)`; });
      setTimeout(() => { const b = $('#cdays', d); if (b) { b.textContent = st.days; b.animate?.([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 350 }); } }, 2700);
      setTimeout(() => d.querySelectorAll('.rc').forEach(r => { r.style.transform = ''; const w = r.querySelector('[data-w]'); w.style.width = w.dataset.w + '%'; }), 3800); }
    $('[data-go]', d).onclick = () => { d.remove(); document.documentElement.style.overflow = ''; document.dispatchEvent(new CustomEvent('wl:ringdone')); if (demo) return; };
  }
  // a run has just ended: if that filled the ring, show it once the result has had a moment on screen
  const end0 = WL.flow?.end; if (end0) WL.flow.end = (...a) => { const r = end0(...a); maybeCelebrate(2600); return r; };
  addEventListener('pageshow', e => { if (e.persisted) maybeCelebrate(900); }); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') maybeCelebrate(900); });
  if (kind === 'hub') { window.addEventListener('load', () => maybeCelebrate(900)); document.addEventListener('wl:tonight', () => maybeCelebrate(900)); }

  // ---------- the tour (v2.5.0): the first time each person opens Learn on a phone, or from Settings → Take the tour ----------
  // wl.tour = { name: date }. It lights up the real screen, one thing at a time. Kids don't get it.
  const TK = 'wl.tour';
  const tourDue = () => { const me = WL.me(); return pg === 'learn.html' && me && !WL.isKid(me) && !WL.kidsLocked() && !WL.perm?.previewing?.() && !(store.get(TK, null) || {})[me]; };
  const STOPS = () => [
    ['.ringbox', 'Your ring', 'One part for each step on your daily checklist. Close the ring and you’re done for today.'],
    ['.bigbtn', 'Start here', 'This button always opens your next step. Not sure what to do? Press it.'],
    ['.subtabs', 'Everything for learning', '<b>Lessons</b> is your path up to the town. <b>Practice</b> has cards, quizzes and drills. <b>Library</b> has the words, your pile, phrases and stories.'],
    ['.topbar', 'You, at a glance', 'Tap the <b>flag</b> for your level, the <b>flame</b> for your streak, the <b>race flag</b> for the family race, the <b>bug</b> to report a problem or an idea, and the <b>gear</b> for Settings and looks.'],
    ['nav.tabbar', 'Three tabs', 'There is no Home or More any more. <b>Talk</b> has the family board and the tools for making sentences. <b>Family</b> has the race, Conquest and the kids.'],
    ['.lookbtn', 'Lookup', 'Find any word from any page. It opens on top, so you don’t lose your place.'],
    ['.topbar [href="talpals.html"]', 'TalPals', 'The paw opens your pals. Your own learning earns rolls and coins.'],
    ['.topbar [href^="manage.html"]', 'Manage', 'Grading, reports, people, recording and the Workshop live behind the crown. A number means something is waiting for you.']];
  function tour() {
    if ($('#tour')) return; const me = WL.me(), list = STOPS().filter(s => $(s[0])); if (!list.length) return;
    const d = document.createElement('div'); d.id = 'tour'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Tour of the app'); d.setAttribute('data-notalo', '');
    d.innerHTML = '<div class="hole"></div><div class="tip"></div>'; document.body.appendChild(d); document.documentElement.style.overflow = 'hidden';
    const hole = $('.hole', d), tip = $('.tip', d), back = document.activeElement; let i = -1;
    const done = () => { const x = store.get(TK, null) || {}; x[me] = WL.day(); store.set(TK, x); d.remove(); document.documentElement.style.overflow = ''; removeEventListener('resize', show); removeEventListener('keydown', key); if (location.hash === '#tour') history.replaceState(null, '', location.pathname); window.scrollTo(0, 0); back?.focus?.({ preventScroll: true }); maybeCelebrate(1200); };
    const key = e => { if (e.key === 'Escape') done(); };
    function show() {
      const last = i === list.length, s = list[i], el = s && $(s[0]);
      if (s && !el) { i++; return show(); }
      d.classList.toggle('mid', !el);
      tip.innerHTML = i < 0 ? `<div style="display:flex; justify-content:center">${A.flag(74, 14)}</div><h2>Hadzia has a new home</h2><p>A lot has moved. Here’s where to find things, in about 30 seconds.</p><div class="row"><button data-x>Skip</button><button class="tnx" data-n>Show me</button></div>`
        : last ? `<h2>That’s everything</h2><p>You can take the tour again from Settings.</p><div class="row"><button data-news>What’s new</button><button class="tnx" data-n>Start learning</button></div>`
        : `<h2>${s[1]}</h2><p>${s[2]}</p><div class="row"><span class="dots" role="img" aria-label="${i + 1} of ${list.length}">${list.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</span><button data-x>Skip</button><button class="tnx" data-n>Next</button></div>`;
      if (el) {
        if (!el.closest('.topbar, nav')) el.scrollIntoView({ block: 'center' }); else if (el.closest('.topbar')) window.scrollTo(0, 0);
        // in a zoomed page (iPad, or bigger text) some browsers give zoomed numbers here: measure 100px to find out
        const pb = document.createElement('i'); pb.style.cssText = 'position:absolute; left:0; top:0; width:100px; height:0'; d.appendChild(pb); const f = pb.getBoundingClientRect().width / 100 || 1; pb.remove();
        const q = el.getBoundingClientRect(), r = { left: q.left / f, top: q.top / f, bottom: q.bottom / f, width: q.width / f, height: q.height / f }, p = 6, rad = parseFloat(getComputedStyle(el).borderRadius) || 20, H = parseFloat(document.documentElement.style.getPropertyValue('--th')) || innerHeight;
        Object.assign(hole.style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + p * 2 + 'px', height: r.height + p * 2 + 'px', borderRadius: Math.min(rad + p, (r.height + p * 2) / 2) + 'px' });
        const h = tip.offsetHeight, below = r.bottom + 18 + h < H - 10; tip.style.top = (below ? r.bottom + 18 : Math.max(10, r.top - 18 - h)) + 'px';
      } else tip.style.top = '';
      $('.tnx', tip).focus({ preventScroll: true });
    }
    tip.onclick = e => { if (e.target.closest('[data-x]')) return done(); if (e.target.closest('[data-news]')) { done(); location.href = 'settings.html#whatsnew'; return; }
      if (e.target.closest('[data-n]')) { if (i === list.length) return done(); i++; show(); } };
    addEventListener('resize', show); addEventListener('keydown', key); show();
  }
  let tourT = null;
  function maybeTour(wait = 900) { clearTimeout(tourT); if (pg !== 'learn.html' || !tourDue()) return; tourT = setTimeout(() => { if (!tourDue()) return;
    if ($('dialog[open], #celeb, .more.open, #lookup, .upsheet') || !$('.ringbox')) { if (!location.hash) maybeTour(1500); return; } tour(); }, wait); }
  if (pg === 'learn.html') { const go = () => location.hash === '#tour' ? setTimeout(tour, 500) : maybeTour(); window.addEventListener('load', go); document.addEventListener('wl:me', () => maybeTour()); window.addEventListener('hashchange', go); }

  // ---------- 💬 new messages on the family board: a dot on Talk, and one toast ----------
  function boardNews() {
    try {
      const me = WL.me(), opened = +(localStorage.getItem('talo.board.opened') || 0), told = +(localStorage.getItem('talo.board.told') || 0), gone = new Set(), msgs = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k?.startsWith('talo.board.p.')) continue; const by = k.slice(13);
        for (const e of store.get(k, null)?.ev || []) { if (e.k === 'del') gone.add(e.id); else if (e.k === 'msg' && by !== me) msgs.push({ ...e, by }); } }
      const fresh = msgs.filter(m => !gone.has(m.id) && m.at > opened), n = pg === 'talk.html' ? 0 : fresh.length;
      if (store.get('wl.board.new', 0) !== n) { store.set('wl.board.new', n); document.dispatchEvent(new CustomEvent('wl:badge')); }
      const tell = fresh.filter(m => m.at > told).sort((a, b) => a.at - b.at).pop();
      if (tell && kind !== 'focus' && pg !== 'talk.html') { WL.toast(`💬 ${tell.by}: ${tell.text}`, 'talk.html'); localStorage.setItem('talo.board.told', String(Date.now())); }
    } catch {}
  }
  document.addEventListener('wl:synced', boardNews); setTimeout(boardNews, 1200);

  // ---------- start ----------
  const skyCol = () => kind === 'focus' ? getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#fff' : A.palette().sky1;
  window.SHELL = { kind, need, isAdmin, waiting, talo, setTalo, TALO, tlHTML, ring, ringSVG, arc, sky: skyCol, scene: sky, up, closeB, openLookup, closeLookup, lookOK, celebrateRing, maybeCelebrate, tour, tourDue, mountTop, breakDown, ord, levelSheet, streakSheet };
  const start = () => { frame(); mountTop(); WL.applyLook(); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
  for (const ev of ['wl:synced', 'wl:badge', 'wl:me', 'wl:perm', 'wl:goal']) document.addEventListener(ev, mountTop);
  document.addEventListener('wl:look', () => { if (kind === 'sub') sky(128, { hz: .7, townx: .8, h: 150 }); mountTop(); WL.mountNav(); });
  window.addEventListener('hashchange', () => { if (pg === 'grammar.html' || pg === 'alphabet.html') WL.mountNav(); });
})();
