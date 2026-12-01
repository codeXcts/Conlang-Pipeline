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
  const slug = p => p.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    || 'p' + [...p].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7).toString(36);
  const base = (p, w, l) => `${slug(p)}-w${w}-l${l}.json`;
  const path = (p, w, l) => 'sheets/' + base(p, w, l);
  const audioPath = (p, w, l) => 'sheets/audio/' + base(p, w, l);

  function lesson(w, l) {
    const wk = LESSONS.load().find(x => x.n === +w), ls = wk?.lessons.find(x => x.n === +l);
    return wk && ls ? { wk, ls } : null;
  }
  const count = ls => (ls?.ex || []).reduce((n, e) => n + e.qs.length, 0);

  // ---------- checking against the answer key ----------
  const PUNCT = /[.,!?;:"“”«»¿¡…]/g;
  const norm = (s, cs) => { s = String(s).normalize('NFC').replace(/[’‘`]/g, "'").replace(PUNCT, ' ').replace(/\s+/g, ' ').trim(); return cs ? s : s.toLowerCase(); };
  const loose = s => WL.fold(norm(s).replace(/[ąęįųçş]/g, '')).replace(/'/g, '').replace(/\s+/g, ' ').trim();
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
        qs: ex.qs.map(q => { const id = qid(ex, q); return { id, n: q.n, q: q.q, a: q.a, ans: s.ans[id] || '', auto: s.marks?.[id] || null,
          voice: !!(window.AUDIO && AUDIO.has(voiceKey(p, w, l, id))) }; }) })),
      sent: s.sent, from: (window.SYNC && SYNC.cfg()?.label) || '', review: null };
  }
  async function send(p, w, l) {
    const s = get(p, w, l); s.sent = Date.now(); s.review = null;
    const file = sheetFile(p, w, l, s), voices = {};
    for (const ex of file.exs) for (const q of ex.qs) if (q.voice) voices[q.id] = AUDIO.get(voiceKey(p, w, l, q.id));
    if (Object.keys(voices).length) await SYNC.writeJSON(audioPath(p, w, l), { app: 'family-language-sheet-audio', v: 1, voices }, `sheet voices ${p} w${w} l${l}`);
    await SYNC.writeJSON(path(p, w, l), file, `sheet ${p} w${w} l${l}`);
    put(p, w, l, s);
    return s;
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
    for (const [k, s] of Object.entries(a)) {
      if (!s.sent) continue;
      const [w, l] = k.split('-');
      try {
        const f = await SYNC.readJSON(path(p, w, l));
        if (f?.review && f.sent === s.sent && (!s.review || f.review.at > s.review.at)) { s.review = f.review; fresh.push({ w: +w, l: +l, review: f.review }); }
      } catch {}
    }
    if (fresh.length) store.set(KEY(p), a);
    return fresh;
  }
  // sheets in the sync repo that changed since this device last looked (for "📬 to check")
  async function inbox() {
    if (!window.SYNC || !SYNC.on() || !navigator.onLine) return null;
    const files = (await SYNC.listDir('sheets')).filter(f => f.name.endsWith('.json'));
    const seen = store.get(SEEN, {}) || {};
    return files.map(f => ({ ...f, isNew: seen[f.path] !== f.sha }));
  }
  function markSeen(pathStr, sha) { const s = store.get(SEEN, {}) || {}; s[pathStr] = sha; store.set(SEEN, s); }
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
    if (!prev || get(p, prev.w, prev.l).sent) return { open: true };
    return { open: false, why: +w === cur ? `Opens ${({ Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' })[DAYS[di]]}, or when ${prev.t} is sent` : `Opens when ${prev.t} is sent` };
  }

  window.SHEETS = { unlock, all, get, put, qid, voiceKey, slug, path, audioPath, lesson, count, grade, variants, finalMark, send, saveFile, pullReviews, inbox, markSeen, score };
})();
