/* 📖 The Hadzia-only course, Weeks 31–60 (v2.8.0): the pieces the lesson page, the road and Manage share.
 *   COURSE.T            the Hadzia labels (canon/lexicon/batch-33.md and batch-34.md)
 *   COURSE.word(w)      tap a word: picture, a story sentence with it, English behind a button
 *   COURSE.review(text) the sentence checker on a whole text: { fixed, html, left }
 *   COURSE.submit(…)    a finished piece goes to the grown-ups; COURSE.replies(me) = their answers
 *   COURSE.manage()     Manage → From the course (writing to read, lines to record)
 * Saved and synced (sync.js, side data), each person writing only their own list:
 *   talo.write.p.<name> = { t, items: { '<w>-<l>-<ex.n>': { w, l, q, text, at } } }
 *   talo.write.r.<name> = { t, items: { '<writer>|<id>': { at (of the text), ok, note, t } } }   the answers <name> gave
 */
(function () {
  'use strict';
  const { $, esc, store } = WL, A = window.ART, D = document;
  const T = { next: 'Udzomį', back: 'Zįjanç', hint: 'Selnun', check: 'Ajelę', right: 'Fro', wrong: 'Ril', rule: 'Regl', read: 'Sër', listen: 'Eğor', write: 'Clu', q: 'Kētjon', tf: 'Šras · Ulšras',
    compare: 'Bročeç', edit: 'Ebi', send: 'Tsol', done: 'Metsuna', start: 'Cen', ex: 'Egzanpl', you: 'To', again: 'Lučo pavo', toq: 'Zįjanç pa kētjon', pts: 'ëmbual', order: 'Činįtso', fix: 'Ebi', say: 'Dëm', see: 'Sër', idea: 'Lëson', test: 'Zerįvaç', wait: 'Ēto', sents: 'fraz', more: 'Zan' };
  const PRE = 'talo.write.p.', REP = 'talo.write.r.';
  const DEMO = 99;   // the try-out week from the Testing page: nothing in it counts
  const lo = (t, s = 22, x = '') => `<span class="lo" style="font:700 ${s}px/1.4 Lora, Georgia, serif; ${x}">${t}</span>`;
  // the checker's words hold <i>/<b> around what someone typed: keep those two, show everything else as plain text
  const safe = t => esc(String(t || '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')).replace(/&lt;(\/?[ib])&gt;/g, '<$1>');
  const cut = w => String(w || '').replace(/[.,!?;:"“”()…]/g, '');

  // ---------- story sentences by word ----------
  let IX = null, ixN = 0;
  function lines() {
    const out = [], add = t => { t = String(t || '').trim(); if (t) out.push(t); };
    try { for (const s of window.STORIES ? STORIES.builtins() : []) for (const l of s.lines || []) add(l.jo); } catch {}
    for (const s of store.get('wl.reader.texts', []) || []) if (!s.builtin) for (const l of s.lines || []) add(l.jo);
    for (const wk of window.LESSONS ? LESSONS.load() : []) for (const ls of wk.lessons) for (const st of ls.steps || []) { if (st.t === 'see') st.items.forEach(p => add(p.jo)); if (st.t === 'text') st.lines.forEach(add); }
    return out;
  }
  function index() {
    if (IX && ixN === WL.words().length) return IX;
    IX = new Map(); ixN = WL.words().length; const seen = new Map();
    for (const t of lines()) { const K = WL.tokensOf(t); if (K.length < 2 || K.length > 11) continue;
      for (const k of new Set(K)) { if (!seen.has(k)) seen.set(k, WL.rootOf(k)?.id || ''); const id = seen.get(k); if (!id) continue; const L = IX.get(id) || []; if (L.length < 12 && !L.includes(t)) { L.push(t); IX.set(id, L); } } }
    return IX;
  }
  // a short sentence with this word, not the one she is reading
  function example(id, not) { const L = (index().get(id) || []).filter(t => t !== not), n = t => Math.abs(WL.tokensOf(t).length - 5); return [...L].sort((a, b) => n(a) - n(b))[0] || (index().get(id) || [])[0] || ''; }
  const markWord = (t, id) => esc(t).split(/(\s+)/).map(x => /\S/.test(x) && WL.rootOf(cut(x.replace(/&quot;|&amp;|&#39;/g, "'")))?.id === id ? `<b class="cthit">${x}</b>` : x).join('');

  // ---------- a sheet from the bottom ----------
  function up(html, cls = '') {
    D.querySelectorAll('.ctdim').forEach(x => x.remove());
    const d = D.createElement('div'); d.className = 'ctdim'; d.innerHTML = `<div class="ctsh ${cls}" role="dialog" aria-modal="true"><span class="ctgrab"></span>${html}</div>`; D.body.appendChild(d);
    const was = D.activeElement, key = e => { if (e.key === 'Escape') close(); }, close = () => { d.remove(); D.removeEventListener('keydown', key); try { was?.focus?.({ preventScroll: true }); } catch {} };
    D.addEventListener('keydown', key); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-shut]')) close(); });
    d.querySelector('button')?.focus({ preventScroll: true });
    return { d, close };
  }
  function word(w, not) {
    w = cut(w); if (!w) return; const b = WL.analyze(w).best, e = b?.parts.find(p => p.type === 'root')?.entry || WL.rootOf(w); if (!e) return WL.wordSheet(w);
    const em = window.PICS ? PICS.emojiFor(e) : '', exs = example(e.id, not), k = 'w:' + e.id, snd = window.AUDIO?.has(k), same = WL.fold(e.word) === WL.fold(w);
    const { d } = up(`<div class="row" style="flex-wrap:nowrap; justify-content:space-between"><div>${lo(esc(w), 38, 'line-height:1.15')}${same ? '' : `<div>${lo(esc(e.word), 20, 'color:var(--muted)')}</div>`}</div>${snd ? `<button class="ctrnd" data-snd aria-label="${T.listen}">${A.ic('sound', 30, 'var(--c3)', 'var(--c5d)')}</button>` : ''}</div>
      <div class="ctpic" ${em ? '' : 'hidden'}>${em}</div>${exs ? `<div class="ctex">${lo(markWord(exs, e.id), 23)}</div>` : ''}<div class="cten" hidden></div>
      <div class="row" style="flex-wrap:nowrap; gap:10px"><button class="ctgh" data-en>English</button><button class="ctbig" data-shut style="--go:var(--c3); --god:var(--c3d); --gof:#fff">${T.done}</button></div>`);
    if (snd) d.querySelector('[data-snd]').onclick = () => AUDIO.play(k);
    const en = d.querySelector('[data-en]'); en.onclick = () => { const box = d.querySelector('.cten'); if (!box.hidden) { d.remove(); return WL.wordSheet(w); } box.hidden = false; box.textContent = e.meaning || ''; en.textContent = T.more; };
    if (window.PICS) Promise.resolve(PICS.picFor(e)).then(p => { const el = d.querySelector('.ctpic'); if (p && p !== em && el) { el.innerHTML = PICS.picHTML(p); el.hidden = false; } }).catch(() => {});
  }

  // ---------- the passage ----------
  const tw = t => esc(t).split(/(\s+)/).map(x => /\S/.test(x) ? `<span class="tw" data-w="${cut(x.replace(/&quot;|&amp;/g, ''))}">${x}</span>` : x).join('');
  const recd = t => window.ROAD ? ROAD.rec(t) : false;
  const passage = (tx, hi) => `<div class="ctlines">${tx.lines.map((t, i) => `<div class="ctl ${hi === i + 1 ? 'hi' : ''}" data-line="${i + 1}"><i>${i + 1}</i><span>${tw(t)}</span></div>`).join('')}</div>`;
  const playB = tx => tx.lines.some(recd) ? `<button class="ctrnd" data-readout aria-label="${T.listen}">${A.ic('sound', 30, 'var(--c3)', 'var(--c5d)')}</button>` : '';
  function bindPassage(root, tx) {
    root.querySelectorAll('.ctlines .tw').forEach(el => el.onclick = e => { e.stopPropagation(); word(el.dataset.w, tx.lines[+el.closest('[data-line]').dataset.line - 1]); });
    const b = root.querySelector('[data-readout]'); let on = 0;
    if (b) b.onclick = async () => { if (on) { on = 0; AUDIO.stopPlaying(); return; } const run = on = Date.now();
      for (let i = 0; i < tx.lines.length && on === run && root.isConnected; i++) { const k = AUDIO.phraseKey(tx.lines[i]); if (!AUDIO.has(k)) continue; const el = root.querySelector(`[data-line="${i + 1}"]`); el?.classList.add('hi'); await AUDIO.playWait(k); el?.classList.remove('hi'); }
      if (on === run) on = 0; };
  }
  const strip = tx => `<button class="ctstrip" data-text>${A.ic('book', 38, 'var(--c3)', 'var(--c5)')}<span class="grow">${lo(esc(tx.title), 21, 'line-height:1.2')}</span><em>${T.read}</em></button>`;
  function openText(tx, hi) { const { d } = up(`<div class="row" style="flex-wrap:nowrap; justify-content:space-between"><h2>${esc(tx.title)}</h2>${playB(tx)}</div>${passage(tx, hi)}<button class="ctbig" data-shut style="--go:var(--c2); --god:var(--c2d); --gof:#fff">${T.toq}</button>`, 'tx'); bindPassage(d, tx); }

  // ---------- checking a text ----------
  const sentences = t => (String(t).match(/[^.!?…]+[.!?…]+["”]?|[^.!?…]+$/g) || []).map(x => x.trim()).filter(x => /[a-zāēīōūëčğšžąęįųçş]/i.test(x));
  function diff(a, b) {   // words taken out and put in
    const X = a.split(/\s+/).filter(Boolean), Y = b.split(/\s+/).filter(Boolean), n = X.length, m = Y.length, M = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) M[i][j] = X[i] === Y[j] ? M[i + 1][j + 1] + 1 : Math.max(M[i + 1][j], M[i][j + 1]);
    const out = []; let i = 0, j = 0; while (i < n || j < m) { if (i < n && j < m && X[i] === Y[j]) { out.push(esc(X[i])); i++; j++; } else if (i < n && (j >= m || M[i + 1][j] >= M[i][j + 1])) out.push(`<s>${esc(X[i++])}</s>`); else out.push(`<mark>${esc(Y[j++])}</mark>`); }
    return out.join(' ');
  }
  function review(text) {
    const fixed = [], why = [], left = [];
    for (const s0 of sentences(text)) { let s = s0;
      for (let k = 0; k < 6; k++) { let is = []; try { is = window.TG ? TG.check(s) : []; } catch {} const f = is.find(x => x.fix), nx = f ? TG.applyFix(s, f) : s; if (!f || nx === s) { if (k === 0 || !f) for (const x of is) if (!x.fix) left.push(x); break; } why.push(f); s = nx; }
      fixed.push(s); }
    const b = fixed.join(' '), a = sentences(text).join(' ');
    return { n: fixed.length, fixed: b, html: why.length ? diff(a, b) : esc(a), why, left, changed: why.length > 0 };
  }

  // ---------- writing goes to the grown-ups, their answers come back ----------
  const each = (pre, f) => { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(pre)) f(k.slice(pre.length), store.get(k, null) || {}); } } catch {} };
  function submit(me, w, l, id, q, text) { const k = PRE + me, d = store.get(k, null) || {}, at = Date.now(); (d.items ||= {})[`${w}-${l}-${id}`] = { w, l, q, text, at }; d.t = at; store.set(k, d); window.SYNC?.on?.() && navigator.onLine && SYNC.syncNow?.(); return at; }
  const sent = (me, w, l, id) => (store.get(PRE + me, null)?.items || {})[`${w}-${l}-${id}`] || null;
  function answers() { const o = {}; each(REP, (by, d) => { for (const [k, r] of Object.entries(d.items || {})) if (!o[k] || r.t > o[k].t) o[k] = { ...r, by }; }); return o; }
  function pending(me = WL.me()) { const R = answers(), L = []; each(PRE, (who, d) => { if (WL.isGone?.(who)) return; for (const [id, x] of Object.entries(d.items || {})) if ((who !== me || x.w === DEMO) && R[who + '|' + id]?.at !== x.at) L.push({ who, id, ...x }); }); return L.sort((a, b) => a.at - b.at); }
  function reply(who, id, at, note) { const k = REP + WL.me(), d = store.get(k, null) || {}, t = Date.now(); (d.items ||= {})[who + '|' + id] = { at, ok: 1, note: String(note || '').trim().slice(0, 600), t }; d.t = t; store.set(k, d); window.SYNC?.on?.() && navigator.onLine && SYNC.syncNow?.(); }
  const SEEN = 'talo.write.seen';
  function replies(me = WL.me()) { const mine = store.get(PRE + me, null)?.items || {}, R = answers(), seen = (store.get(SEEN, null) || {})[me] || 0; return Object.entries(mine).map(([id, x]) => ({ id, ...x, r: R[me + '|' + id] })).filter(x => x.r && x.r.at === x.at).map(x => ({ ...x, isNew: x.r.t > seen })).sort((a, b) => b.r.t - a.r.t); }
  function openReplies(me = WL.me()) { const L = replies(me), N = L.some(x => x.isNew) ? L.filter(x => x.isNew) : L.slice(0, 5), s = store.get(SEEN, null) || {}; s[me] = Date.now(); store.set(SEEN, s);
    up(N.map(x => `<div class="ctcard"><b>${esc(x.r.by)}</b>${x.r.note ? `<div style="font:600 18px/1.45 var(--hfont)">${esc(x.r.note)}</div>` : `<div class="row" style="gap:8px">${A.ic('check', 30, 'var(--c4)')}${lo(T.right, 22)}</div>`}<div class="ctex">${lo(esc(x.text), 19)}</div></div>`).join('') + `<button class="ctbig" data-shut style="--go:var(--c4); --god:var(--c4d); --gof:#fff">${T.done}</button>`); }
  function replyRow() { const n = replies().filter(x => x.isNew); return n.length ? `<button class="hrow k4" data-replies>${A.ic('pen', 44, 'var(--c4)', 'var(--c5)')}<span class="g"><b>${esc(n[0].r.by)} read what you wrote</b><small>${n[0].r.note ? 'There’s a note for you' : 'Tap to see'}</small></span></button>` : ''; }

  // ---------- what still needs a recording ----------
  function toRecord() { const need = [], opt = []; for (const wk of LESSONS.load()) if (wk.talo) for (const ls of wk.lessons) for (const st of ls.steps || []) {
    if (st.t === 'q' && st.q.aud && !recd(st.q.aud) && !need.some(x => x.t === st.q.aud)) need.push({ w: wk.n, t: st.q.aud });
    if (st.t === 'text' && st.lines.some(x => !recd(x))) opt.push({ w: wk.n, tx: st }); } return { need, opt }; }

  // ---------- Manage → From the course ----------
  let openTx = '';
  function manage() {
    const P = pending(), R = toRecord(), back = `<a class="pillb" href="manage.html#">Manage</a>`;
    const mic = t => { const k = AUDIO.phraseKey(t), on = AUDIO.recording() === k, has = AUDIO.has(k); return `<div class="ctrec">${lo(esc(t), 19)}${has ? `<button class="ctrnd sm" data-hear="${esc(k)}" aria-label="Hear it">${A.ic('sound', 24, 'var(--c3)', 'var(--c5d)')}</button>` : ''}<button class="ctmic ${on ? 'on' : ''}" data-mic="${esc(k)}" aria-label="${on ? 'Stop' : has ? 'Record again' : 'Record'}">${on ? '<i></i>' : A.ic('mic', 30, '#fff', '#ffd66b')}</button></div>`; };
    window.SHELL.scene(250, { hz: .62 });
    $('#app').innerHTML = `<div class="row" style="flex-wrap:nowrap; padding:18px 22px 0"><h1 class="grow" style="font:800 25px/1.2 var(--hfont); white-space:nowrap; color:${A.onSky()}">From the course</h1>${back}</div><div class="hubsheet" style="margin-top:64px">
      ${P.map(x => { const r = review(x.text); return `<div class="ctcard" data-item="${esc(x.who + '|' + x.id)}"><div><b>${esc(x.who)} wrote ${r.n} sentence${r.n === 1 ? '' : 's'}</b><small>Week ${x.w}, lesson ${x.l}</small></div>${lo(esc(x.q), 18, 'color:var(--muted)')}<div class="ctdiff">${r.html}</div>${r.changed ? `<small>Marked by the checker, and shown to ${esc(x.who)} too</small>` : ''}${r.left.length ? `<small>Also flagged: ${r.left.slice(0, 3).map(y => safe(y.msg)).join(' · ')}</small>` : ''}
        <textarea rows="2" placeholder="A note, if you like" aria-label="A note for ${esc(x.who)}"></textarea><button class="ctbig" data-ok style="--go:var(--c4); --god:var(--c4d); --gof:#fff">Looks good</button></div>`; }).join('') || `<div class="hrow k4">${A.ic('check', 40, 'var(--c4)')}<span class="g"><b>No writing is waiting</b><small>Pieces written in Weeks 31 to 60 show up here.</small></span></div>`}
      ${R.need.length || heard.length ? `<div class="ctcard"><div><b>${R.need.length ? `${R.need.length} line${R.need.length === 1 ? '' : 's'} to record` : 'Every line is recorded'}</b><small>${R.need.length ? 'A listening question opens when its line is done' : 'Tap to hear one, or record it again'}</small></div>${heard.map(mic).join('')}${R.need.filter(x => !heard.includes(x.t)).slice(0, 12).map(x => mic(x.t)).join('')}${R.need.length > 12 ? `<small>${R.need.length - 12} more after these</small>` : ''}</div>` : ''}
      ${R.opt.slice(0, 8).map(x => { const id = x.w + x.tx.title, on = openTx === id; return `<div class="ctcard"><button class="ctopen" data-tx="${esc(id)}" aria-expanded="${on}"><span class="grow"><b>${esc(x.tx.title)}</b><small>Week ${x.w}, ${x.tx.lines.length} lines to read aloud, optional</small></span>${A.ic('mic', 30, 'var(--c1)', 'var(--c5)')}</button>${on ? x.tx.lines.map(mic).join('') : ''}</div>`; }).join('')}</div>`;
    const app = $('#app'); app.onclick = e => {
      const ok = e.target.closest('[data-ok]'), m = e.target.closest('[data-mic]'), h = e.target.closest('[data-hear]'), tx = e.target.closest('[data-tx]');
      if (ok) { const c = ok.closest('[data-item]'), [who, id] = [c.dataset.item.slice(0, c.dataset.item.lastIndexOf('|')), c.dataset.item.slice(c.dataset.item.lastIndexOf('|') + 1)], it = P.find(x => x.who === who && x.id === id); reply(who, id, it.at, c.querySelector('textarea').value); WL.toast(`${who} will see it on Learn`); return manage(); }
      if (h) return AUDIO.play(h.dataset.hear);
      if (tx) { openTx = openTx === tx.dataset.tx ? '' : tx.dataset.tx; return keep(manage); }
      if (m) { const k = m.dataset.mic, ln = R.need.find(x => AUDIO.phraseKey(x.t) === k); if (ln && !heard.includes(ln.t)) heard.push(ln.t);
        AUDIO.toggleRecord(k, { max: 25, quiet: true, onSaved: () => { AUDIO.play(k); keep(manage); }, onShort: () => keep(manage) }).then?.(() => keep(manage)); setTimeout(() => keep(manage), 60); } };
  }
  const heard = [];   // lines recorded on this visit stay in the list, to hear or redo
  // redraw without losing a note that's being written
  function keep(f) { if (!/^#course/.test(location.hash)) return; const v = [...D.querySelectorAll('[data-item]')].map(x => [x.dataset.item, x.querySelector('textarea').value]), y = scrollY, foc = D.activeElement?.closest?.('[data-item]')?.dataset.item; f(); for (const [k, t] of v) { const c = [...D.querySelectorAll('[data-item]')].find(x => x.dataset.item === k); if (c) { c.querySelector('textarea').value = t; if (foc === k) c.querySelector('textarea').focus({ preventScroll: true }); } } scrollTo(0, y); }

  D.addEventListener('wl:words', () => { IX = null; }); D.addEventListener('wl:lessons', () => { IX = null; });
  addEventListener('hashchange', () => D.querySelectorAll('.ctdim').forEach(x => x.remove()));
  D.addEventListener('click', e => { if (e.target.closest('[data-replies]')) openReplies(); });
  window.COURSE = { T, DEMO, safe, lo, up, word, example, passage, bindPassage, playB, strip, openText, sentences, review, submit, sent, pending, reply, replies, openReplies, replyRow, toRecord, manage, keep };
})();
