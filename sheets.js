/* 📝 Lesson sheets: the exercises from each week's PDF, filled in on the phone.
 * The exercises and their answer key come from lessons.txt ("ex:" and "q:" lines), copied from the PDF.
 *
 * On this device: wl.sheets.<person> = { "<week>-<lesson>": { ans, marks, done, sent, review, t } }
 * Voice answers are kept with the other recordings (audio.js) under "s:<person>|<week>-<lesson>|<A.1>".
 * Sent sheets go to the family sync repo:
 *   sheets/<person>-w<week>-l<lesson>.json        answers, the app's marks, and the grown-up's check
 *   sheets/audio/<person>-w<week>-l<lesson>.json  the voice answers (fetched only when someone listens)
 */
(function () {
  'use strict';
  const { store } = WL;
  const KEY = p => 'wl.sheets.' + p, SEEN = 'wl.sheets.seen';
  const all = p => store.get(KEY(p), {}) || {};
  const get = (p, w, l) => all(p)[`${w}-${l}`] || { ans: {} };
  function put(p, w, l, s) { const a = all(p); s.t = Date.now(); a[`${w}-${l}`] = s; store.set(KEY(p), a); }
  const qid = (ex, q) => `${ex.id}.${q.n}`;
  const voiceKey = (p, w, l, id) => `s:${p}|${w}-${l}|${id}`;
  const slug = p => WL.slug(p);
  const base = (p, w, l) => `${slug(p)}-w${w}-l${l}.json`;
  const path = (p, w, l) => 'sheets/' + base(p, w, l);
  const audioPath = (p, w, l) => 'sheets/audio/' + base(p, w, l);

  // v2.2: lesson numbers 101, 102… are the optional extra practice of lessons 1, 2… (their own sheet file)
  function lesson(w, l) {
    const wk = LESSONS.load().find(x => x.n === +w);
    if (+l > 100) { const b = wk?.lessons.find(x => x.n === +l - 100), x = b?.extra;
      return wk && x ? { wk, ls: { ...x, n: +l, title: `Extra practice · ${b.title}`, base: b }, extra: true } : null; }
    const ls = wk?.lessons.find(x => x.n === +l);
    return wk && ls ? { wk, ls } : null;
  }
  const count = ls => (ls?.ex || []).reduce((n, e) => n + e.qs.length, 0);

  // ---------- checking against the answer key ----------
  const PUNCT = /[.,!?;:"“”«»¿¡…]/g;
  const norm = (s, cs) => { s = String(s).normalize('NFC').replace(/[’‘`]/g, "'").replace(PUNCT, ' ').replace(/\s+/g, ' ').trim(); return cs ? s : s.toLowerCase(); };
  const loose = s => WL.fold(norm(s).replace(/[ąęįųçş]/g, '')).replace(/'/g, '').replace(/\s+/g, ' ').trim();
  // an English answer (read:): contractions written out, and no a / an / the, since Hadzia has no articles
  const EN = [[/\bwon't\b/g, 'will not'], [/\bcan't\b|\bcannot\b/g, 'can not'], [/\bshan't\b/g, 'shall not'], [/\bain't\b/g, 'is not'], [/\b(\w+)n't\b/g, '$1 not'], [/\bi'm\b/g, 'i am'], [/\b(you|we|they|who|what)'re\b/g, '$1 are'], [/\b(\w+)'ll\b/g, '$1 will'], [/\b(i|you|we|they|who)'ve\b/g, '$1 have'], [/\b(i|you|we|they|he|she|it|who|that|there)'d\b/g, '$1 would'], [/\b(he|she|it|that|there|what|who|where|here|how|when|why|let)'s\b/g, (m, w) => w === 'let' ? 'let us' : w + ' is']];
  const en = s => { s = norm(s).replace(/^\(?i\)?\s+/, ''); for (const [r, t] of EN) s = s.replace(r, t); return s.replace(/\b(a|an|the)\b/g, ' ').replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim(); };
  // every form of the key that counts: "A — or: B", "A (or B)", with or without the (bracketed) words
  function variants(a, q) {
    let alts = a.split(/\s+—\s+or:\s+/);
    alts = alts.flatMap(x => { const m = x.match(/^(.*?)\s*\(or\s+(.+?)\)\s*$/); return m ? [m[1], m[2]] : [x]; });
    const out = new Set();
    for (const x of alts) { out.add(x); out.add(x.replace(/[()]/g, '')); out.add(x.replace(/\([^)]*\)/g, ' ')); }
    if (alts.some(x => /^no change\.?$/i.test(x.trim()))) out.add(q);
    return [...out].filter(x => x.trim());
  }
  // 'ok' right · 'almost' only the special letters / capitals differ · 'check' a grown-up decides · 'blank'
  function grade(typed, q, ex) {
    if (!String(typed || '').trim()) return 'blank';
    if (!q.a) return 'check';
    const cs = !!ex.flags.case, vs = variants(q.a, q.q);
    if (vs.some(v => norm(v, cs) === norm(typed, cs))) return 'ok';
    if (q.kind === 'read' && vs.some(v => en(v) === en(typed))) return 'ok';
    if (vs.some(v => loose(v) === loose(typed))) return 'almost';
    return 'check';
  }
  // the mark that counts: the grown-up's check if there is one, else the app's
  function finalMark(s, id) {
    const r = s.review?.marks?.[id];
    if (r) return r;
    const m = s.marks?.[id]; return m === 'ok' ? 'ok' : m === 'blank' ? 'no' : null;
  }

  // ---------- sending (needs sync) ----------
  function sheetFile(p, w, l, s) {
    const L = lesson(w, l);
    return { app: 'family-language-sheet', v: 1, person: p, week: +w, lesson: +l,
      title: L ? `Week ${w} · Lesson ${l} · ${L.ls.title}` : `Week ${w} · Lesson ${l}`,
      exs: (L?.ls.ex || []).map(ex => ({ id: ex.id, title: ex.title, flags: ex.flags,
        qs: ex.qs.map(q => { const id = qid(ex, q); return { id, n: q.n, q: q.q + (q.what ? ` → ${q.what}` : ''), a: q.a, kind: q.kind || '', ans: s.ans[id] || '', auto: s.marks?.[id] || null,
          voice: !!(window.AUDIO && AUDIO.has(voiceKey(p, w, l, id))) }; }) })),
      sent: s.sent, from: (window.SYNC && SYNC.cfg()?.label) || '', review: null, history: s.history || [] };
  }
  // the files to upload for one sheet (built now, so they can wait in the outbox if there's no signal)
  function outItem(p, w, l, s) {
    const file = sheetFile(p, w, l, s), voices = {};
    for (const ex of file.exs) for (const q of ex.qs) if (q.voice) voices[q.id] = AUDIO.get(voiceKey(p, w, l, q.id));
    return { key: KEY(p), id: `${w}-${l}`, path: path(p, w, l), file, msg: `sheet ${p} w${w} l${l}`,
      audioPath: Object.keys(voices).length ? audioPath(p, w, l) : null, audio: Object.keys(voices).length ? { app: 'family-language-sheet-audio', v: 1, voices } : null };
  }
  // send now; with no signal it waits in the outbox and sync sends it when the phone is back online
  async function send(p, w, l) {
    const s = get(p, w, l); s.sent = Date.now(); s.review = null; s.reviewSha = null;
    const item = outItem(p, w, l, s);
    if (navigator.onLine) {
      try { await SYNC.sendItem(item); s.queued = false; put(p, w, l, s); return { sent: true }; }
      catch (e) { if (!/fetch|network|load failed|offline/i.test(e.message || '')) throw e; }
    }
    s.queued = true; put(p, w, l, s); SYNC.queue(item);
    return { queued: true };
  }
  // without sync: the same file to send by message / email
  function saveFile(p, w, l) {
    const s = get(p, w, l); s.sent = s.sent || Date.now(); put(p, w, l, s);
    const file = sheetFile(p, w, l, s); file.voices = {};
    for (const ex of file.exs) for (const q of ex.qs) if (q.voice) file.voices[q.id] = AUDIO.get(voiceKey(p, w, l, q.id));
    WL.download(`sheet-${base(p, w, l)}`, JSON.stringify(file), 'application/json');
  }
  // pull grown-ups' checks for this person's sent sheets; returns the ones that are newly checked
  async function pullReviews(p) {
    if (!window.SYNC || !SYNC.on() || !navigator.onLine) return [];
    const a = all(p), fresh = [];
    let shas = {}; try { for (const f of await SYNC.listDir('sheets')) shas[f.path] = f.sha; } catch { return []; }
    for (const [k, s] of Object.entries(a)) {
      if (!s.sent || s.queued) continue;
      const [w, l] = k.split('-'), pth = path(p, w, l);
      if (!shas[pth] || (s.review && s.reviewSha === shas[pth])) continue;
      try {
        const f = await SYNC.readJSON(pth);
        if (f?.review && f.sent === s.sent && (!s.review || f.review.at > s.review.at)) {
          s.review = f.review; s.reviewSha = shas[pth];
          // keep every graded try for 📈 score history
          const L = lesson(w, l), sc = score(s, L?.ls); (s.history ||= []).push({ at: f.review.at, ok: sc.ok, n: sc.n, by: f.review.by });
          fresh.push({ w: +w, l: +l, review: f.review, piled: toPile(p, L, f.review) });
        }
      } catch {}
    }
    if (fresh.length) store.set(KEY(p), a);
    return fresh;
  }
  // 📲 a new phone (or a re-added Home Screen app) starts with no sheets: bring back this person's sent ones from the sync repo
  // so Learn shows them as done / waiting / graded instead of "open". Only fills sheets this phone doesn't have yet.
  async function restoreMine(p) {
    if (!p || !window.SYNC || !SYNC.on() || !navigator.onLine) return 0;
    let files; try { files = await SYNC.listDir('sheets'); } catch { return 0; }
    const re = new RegExp('^' + slug(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '-w(\\d+)-l(\\d+)\\.json$');
    const a = all(p), paid = store.get('wl.lesson.paid', {}) || {}; let n = 0;
    for (const f of files) {
      const m = f.name.match(re); if (!m) continue;
      const k = `${+m[1]}-${+m[2]}`, mine = a[k];
      if (mine && (mine.sent || mine.done || Object.keys(mine.ans || {}).length)) continue;
      let x; try { x = await SYNC.readJSON(f.path); } catch { continue; }
      if (!x || x.app !== 'family-language-sheet' || x.person !== p || !x.sent) continue;
      const ans = {}, marks = {}; let v2 = false;
      for (const ex of x.exs || []) for (const q of ex.qs || []) { if (q.ans) ans[q.id] = q.ans; if (q.auto) marks[q.id] = q.auto; if ('kind' in q) v2 = true; }
      const s = { ans, marks, done: x.sent, sent: x.sent, review: x.review || null, reviewSha: x.review ? f.sha : null, history: x.history || [], restored: Date.now(), t: x.sent };
      if (v2 && LESSONS.isApp(lesson(+m[1], +m[2])?.ls)) s.v = 2;
      a[k] = s; n++;
      if (s.v === 2 && +m[2] < 100) paid[`${p}|${k}`] ||= x.sent;   // its points were paid on the old phone
    }
    if (n) { store.set(KEY(p), a); store.set('wl.lesson.paid', paid); document.dispatchEvent(new CustomEvent('wl:lessons')); }
    return n;
  }
  // once per app start (and again if the person on this phone changes)
  document.addEventListener('wl:synced', () => { const k = 'wl.sheets.restored', who = WL.me();
    if (sessionStorage.getItem(k) === who) return; sessionStorage.setItem(k, who); restoreMine(who).catch(() => {}); });

  // ❌ answers feed the practise pile: their content words come first in Cards, a matching lesson phrase in Phrases
  const CONTENT = /^(noun|verb|adjective|adverb|number)\b/i;   // not pronouns, particles, prepositions…
  function pileText(p, text) {
    const phrases = window.LESSONS ? LESSONS.allPhrases() : [], nrm = s => norm(s); let n = 0;
    const ph = phrases.find(x => nrm(x.phrase) === nrm(text)); if (ph) WL.pileAdd(p, 'phrases', ph.phrase);
    for (const tok of String(text || '').replace(/\([^)]*\)/g, ' ').split(/[\s.,!?;:"“”·|—]+/)) {
      if (!tok || tok.length < 2) continue;
      const e = WL.find ? WL.find(tok)[0] : null;
      if (e && e.meaning && CONTENT.test(e.pos || '') && !WL.pile(p).words[e.id]) { WL.pileAdd(p, 'words', e.id); n++; }
    }
    return n;
  }
  function toPile(p, L, review) {
    if (!L) return 0;
    let n = 0;
    for (const ex of L.ls.ex) for (const q of ex.qs) {
      if (review.marks?.[qid(ex, q)] !== 'no') continue;
      for (const text of [q.q, q.a.split(/\s+—\s+or:\s+/)[0]]) n += pileText(p, text);
    }
    return n;
  }
  // the learner opened a graded sheet: its Lessons badge goes away
  function gradeSeen(p, w, l) {
    const s = get(p, w, l); if (!s.review || !s.reviewSha) return;
    const ss = store.get('wl.sheets.sentsha', {}) || {}; if (ss[path(p, w, l)] === s.reviewSha) return;
    ss[path(p, w, l)] = s.reviewSha; store.set('wl.sheets.sentsha', ss); SYNC.badge?.();
  }
  // 🔁 redo only the ones marked wrong: the right ones stay right, the rest start empty
  function startRedo(p, w, l) {
    const s = get(p, w, l), L = lesson(w, l); if (!L) return;
    const ids = [], marks = {};
    for (const ex of L.ls.ex) for (const q of ex.qs) { const id = qid(ex, q); if (finalMark(s, id) === 'ok') marks[id] = 'ok'; else { ids.push(id); delete s.ans[id]; } }
    put(p, w, l, { ans: s.ans, marks, redo: ids, history: s.history || [] });
  }
  // sheets in the sync repo that changed since this device last looked (for "📬 to check")
  async function inbox() {
    if (!window.SYNC || !SYNC.on() || !navigator.onLine) return null;
    const files = (await SYNC.listDir('sheets')).filter(f => f.name.endsWith('.json'));
    const seen = store.get(SEEN, {}) || {};
    return files.map(f => ({ ...f, isNew: seen[f.path] !== f.sha }));
  }
  function markSeen(pathStr, sha, graded) { const s = store.get(SEEN, {}) || {}; s[pathStr] = sha; store.set(SEEN, s);
    if (graded != null) { const st = store.get('wl.sheets.status', {}) || {}; st[pathStr] = { sha, graded: !!graded }; store.set('wl.sheets.status', st); } }
  function score(s, ls) {
    let ok = 0, n = 0;
    for (const ex of ls?.ex || []) for (const q of ex.qs) { n++; if (finalMark(s, qid(ex, q)) === 'ok') ok++; }
    return { ok, n };
  }

  // ---------- 🔒 when a sheet opens ----------
  // A lesson's sheet opens on its day (Mon / Wed / Fri, weeks start Monday) in "this week",
  // or earlier once the sheet before it is sent. Earlier weeks are always open. A sheet already started stays open.
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dayIdx = (ls, k) => { const i = DAYS.findIndex(d => d.toLowerCase() === String(ls.day || '').slice(0, 3).toLowerCase()); return i >= 0 ? i : [0, 2, 4][k] ?? 0; };
  function unlock(p, w, l) {
    if (window.ROAD?.on(p)) return { open: true };   // 🛤 at their own pace: nothing waits for a day
    if (+l > 100) return unlock(p, w, +l - 100);   // extra practice opens with its lesson
    const weeks = LESSONS.load(), cur = LESSONS.currentN(), wk = weeks.find(x => x.n === +w);
    if (!wk) return { open: true };
    const k = wk.lessons.findIndex(x => x.n === +l), ls = wk.lessons[k], s = get(p, w, l);
    if (s.sent || s.done || Object.values(s.ans || {}).some(v => String(v).trim())) return { open: true };
    if (cur == null || +w < cur) return { open: true };
    const today = (new Date().getDay() + 6) % 7, di = dayIdx(ls, k);
    if (+w === cur && today >= di) return { open: true };
    // the sheet before it (the previous lesson, or the last one of the week before)
    let prev = null;
    if (k > 0) prev = { w: +w, l: wk.lessons[k - 1].n, t: `Lesson ${wk.lessons[k - 1].n}` };
    else { const pw = [...weeks].reverse().find(x => x.n < +w && x.lessons.some(y => y.ex?.length)); const pl = pw && [...pw.lessons].reverse().find(y => y.ex?.length);
      if (pl) prev = { w: pw.n, l: pl.n, t: `Week ${pw.n} · Lesson ${pl.n}` }; }
    if (!prev || get(p, prev.w, prev.l).sent || window.ROAD?.lessonDone(p, prev.w, prev.l)) return { open: true };
    return { open: false, why: +w === cur ? `Opens ${({ Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' })[DAYS[di]]}, or when ${prev.t} is sent` : `Opens when ${prev.t} is sent` };
  }

  window.SHEETS = { restoreMine, pileText, norm, unlock, gradeSeen, startRedo, outItem, all, get, put, qid, voiceKey, slug, path, audioPath, lesson, count, grade, variants, finalMark, send, saveFile, pullReviews, inbox, markSeen, score };
})();
