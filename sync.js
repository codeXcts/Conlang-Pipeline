/* Family sync through a private GitHub repo.
 *
 * Each device writes one file, devices/<device-id>.json, holding the people on it:
 * their activity (streaks), flashcard progress, phrase progress, practice pile and kids' stickers.
 * Each device reads every other device's file:
 *   - flashcards, phrases, piles, players and people are merged into this device (newest wins),
 *     so a person can switch between phone and laptop;
 *   - activity (and the answer log) is kept per device and added up for streaks, so nothing is counted twice.
 * Pictures and voices are not synced (use picture / voice packs).
 *
 * Settings (GitHub username, repo, token, device name) live only on this device under wl.sync.*,
 * and are never put in backup files.
 */
(function () {
  'use strict';
  const { store } = WL;
  const CFG = 'wl.sync.cfg', REM = 'wl.sync.remote', ST = 'wl.sync.status', DEV = 'wl.sync.device', GONE = 'wl.sync.gone';
  const API = store.get('wl.sync.api', null) || 'https://api.github.com';   // (override only used for testing)
  const EVERY = 120e3;          // sync every 2 minutes while the app is open
  const AFTER_PRACTICE = 15e3;  // and 15 seconds after any practice

  const cfg = () => store.get(CFG, null);
  const on = () => { const c = cfg(); return !!(c && c.on && c.token && c.owner && c.repo); };
  function device() {
    let d = store.get(DEV, null);
    if (!d) {
      const ua = navigator.userAgent;
      const kind = /ipad/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad' : /iphone/i.test(ua) ? 'iPhone'
        : /android/i.test(ua) ? 'Android' : /mac/i.test(ua) ? 'Mac' : /windows/i.test(ua) ? 'PC' : 'Device';
      d = { id: (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).slice(0, 12), label: kind };
      store.set(DEV, d);
    }
    return d;
  }
  const status = () => store.get(ST, { state: 'off' });
  const setStatus = s => { store.set(ST, { ...status(), ...s }); document.dispatchEvent(new CustomEvent('wl:sync', { detail: status() })); };

  // ---------- GitHub contents API ----------
  const b64 = s => { const b = new TextEncoder().encode(s); let out = ''; for (let i = 0; i < b.length; i += 0x8000) out += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(out); };
  async function gh(path, opts = {}, c = cfg()) {
    const r = await fetch(`${API}/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}${path}`, {
      cache: 'no-store', ...opts,
      headers: { Authorization: `Bearer ${c.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opts.headers || {}) },
    });
    return r;
  }
  function explain(r) {
    if (r.status === 401) return 'The token was refused (typo, or it expired).';
    if (r.status === 403) return 'The token can’t write to that repo. Check Contents: Read and write.';
    if (r.status === 404) return 'Repo not found. Check the username and repo name, and that the token includes this repo.';
    return `GitHub said ${r.status}.`;
  }
  // check settings before saving them
  async function test(c) {
    try {
      const r = await gh('', {}, c);
      if (!r.ok) return { ok: false, msg: explain(r) };
      const j = await r.json();
      if (!j.private) return { ok: true, warn: 'This repo is public: anyone could read the progress. Make it private on GitHub.' };
      return { ok: true };
    } catch { return { ok: false, msg: 'Could not reach GitHub. Are you online?' }; }
  }

  // ---------- what this device shares ----------
  function localPeople() {
    const kids = store.get('wl.kids.players', []) || [];
    return [...new Set([...WL.people(), ...kids.map(k => k.name)])].filter(n => !WL.isGone(n));
  }
  function snapshot() {
    const act = store.get('wl.activity', {}) || {}, kids = store.get('wl.kids.players', []) || [];
    const learners = new Set(WL.people());
    const people = {};
    for (const n of localPeople()) {
      if (n === 'Me' && !act[n] && !store.get('wl.cards.state.' + n, null)) continue;
      people[n] = {
        learner: learners.has(n),
        activity: act[n] || {},
        cards: store.get('wl.cards.state.' + n, null),
        phrases: store.get('wl.quiz.phr.stats.' + n, null),
        pile: store.get('wl.pile.' + n, null),
        wstats: store.get('wl.wstats.' + n, null),
        drills: store.get('wl.drill.stats.' + n, null),
        mycards: store.get('wl.mycards.' + n, null),
        goal: (store.get('wl.goals', {}) || {})[n] || null,
        avatar: (store.get('wl.avatars', {}) || {})[n] || null,
        pace: (store.get('wl.pace', {}) || {})[n] || null,
        look: (store.get('wl.look', {}) || {})[n] || null,
        talomode: (store.get('wl.talomode', {}) || {})[n] || null,
        known: store.get('wl.known.' + n, null),
        alog: store.get('wl.alog.' + n, null),
        grammar: store.get('wl.grammar.' + n, null),
        usage: store.get('wl.usage.' + n, null),
        kid: kids.find(k => k.name === n) || null,
      };
    }
    return { app: 'family-language-sync', v: 1, device: { ...device(), label: cfg()?.label || device().label, app: appV() }, updated: new Date().toISOString(), gone: store.get(GONE, {}), added: store.get('wl.sync.added', {}), shared: { lessons: store.get('wl.lessons.current', null), secret: store.get('wl.gate.secret', null), trash: store.get('wl.trash', null), famgoal: store.get('wl.famgoal', null), perm: store.get('wl.perm', null), side: sideData(), stories: { added: (store.get('wl.reader.texts', []) || []).filter(t => !t.builtin), removed: store.get('wl.reader.removed', {}) || {} }, tonight: { pick: store.get('wl.tonight.pick', null), ticks: store.get('wl.tonight.ticks', null) } }, people };
  }
  // side data (v2.3.4): other 'talo.*' records that every phone should share; each has its own t and the newest wins
  const SIDE_RE = /^talo\.(pals\.(p\..+|cfg|optin)|conquest\.(game|p\..+)|board\.p\..+|ring\.p\..+|road\.p\..+|write\.[pr]\..+)$/;   // v2.5.0: + the family board (one list per person) and whose ring was celebrated today
  // v2.3.6: one save per player (talo.pals.p.<name>), settings, who opted in · v2.3.8: ⚔️ Conquest · v2.3.9: one Conquest move list per person (talo.conquest.p.<name>)
  function sideData() { const out = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (SIDE_RE.test(k)) out[k] = store.get(k, null); } } catch {} return out; }
  function mergeSide(side) { for (const [k, v] of Object.entries(side || {})) { if (!SIDE_RE.test(k) || !v || typeof v !== 'object') continue; const mine = store.get(k, null);
    if (mine && /^talo\.board\./.test(k)) {   // one person writing from two phones: keep both phones' messages
      const id = e => e.id + '|' + e.k + '|' + e.at + '|' + (e.r || ''), have = new Set((mine.ev || []).map(id)), add = (v.ev || []).filter(e => !have.has(id(e)));
      if (add.length) store.set(k, { t: Math.max(mine.t || 0, v.t || 0), ev: [...(mine.ev || []), ...add].sort((a, b) => a.at - b.at) }); continue; }
    if (mine && /^talo\.road\./.test(k)) {   // 🛤 stops done on either phone stay done; the way of learning and the starting point: the latest choice
      const big = (a, b) => { const o = { ...a }; for (const [q, n] of Object.entries(b || {})) if (o[q] == null || Math.abs(n) > Math.abs(o[q])) o[q] = n; return o; }, early = (a, b) => { const o = { ...a }; for (const [q, n] of Object.entries(b || {})) o[q] = o[q] ? Math.min(o[q], n) : n; return o; };
      const x = { ...mine, done: early(mine.done, v.done), miss: big(mine.miss, v.miss), met: { ...v.met, ...mine.met } };
      if ((v.mt || 0) > (mine.mt || 0)) { x.mode = v.mode; x.mt = v.mt; } if ((v.st || 0) > (mine.st || 0)) { x.start = v.start; x.st = v.st; }
      if (JSON.stringify(x) !== JSON.stringify(mine)) { x.t = Math.max(mine.t || 0, v.t || 0); store.set(k, x); } continue; }
    if (mine && /^talo\.conquest\.p\./.test(k)) {   // ⚔️ v2.9.6: one person's moves from two devices: every move counts
      const have = new Set((mine.ev || []).map(e => e.id)), add = (v.ev || []).filter(e => !have.has(e.id) && (!mine.cut || e.at > mine.cut));
      if (add.length) { const ev = [...(mine.ev || []), ...add].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)); store.set(k, { ...mine, t: Math.max(mine.t || 0, v.t || 0), ev: ev.slice(-800), ...(ev.length > 800 ? { cut: ev[ev.length - 801].at } : {}) }); } continue; }
    if (mine && /^talo\.write\./.test(k)) {   // 📖 writing from the course and the answers to it: the newest of each, from either phone
      const items = { ...mine.items }, when = x => x.t || x.at || 0; let ch = 0; for (const [q, x] of Object.entries(v.items || {})) if (!items[q] || when(x) > when(items[q])) { items[q] = x; ch = 1; }
      if (ch) store.set(k, { t: Math.max(mine.t || 0, v.t || 0), items }); continue; }
    if (mine && WL.palMerge && /^talo\.pals\.p\./.test(k)) { const x = WL.palMerge(mine, v); if (JSON.stringify(x) !== JSON.stringify(mine)) store.set(k, x); continue; }   // 🐾 v2.9.4: pals, clothes, coins and rolls from both devices
    if (!mine || (v.t || 0) > (mine.t || 0)) store.set(k, v); } }
  const fingerprint = s => JSON.stringify({ ...s, updated: 0 });

  // ---------- merge another device into this one ----------
  function mergeDevice(d) {
    // deletions travel too: a name deleted anywhere stays deleted (unless re-added later)
    for (const [key, theirs] of [[GONE, d.gone], ['wl.sync.added', d.added]]) {
      const mine = store.get(key, {});
      for (const [n, t] of Object.entries(theirs || {})) if (!mine[n] || t > mine[n]) mine[n] = t;
      store.set(key, mine);
    }
    // remove people deleted on another device (the latest delete / re-add wins)
    for (const n of Object.keys(store.get(GONE, {}))) if (WL.isGone(n)) {
      const p = WL.people(); if (p.includes(n) && p.length > 1) store.set('wl.cards.people', p.filter(x => x !== n));
      const kids = store.get('wl.kids.players', []) || []; if (kids.some(k => k.name === n)) store.set('wl.kids.players', kids.filter(k => k.name !== n));
    }
    // shared settings: the latest choice of "this week's lesson" wins
    const theirL = d.shared?.lessons, myL = store.get('wl.lessons.current', null);
    if (theirL && (!myL || (theirL.t || 0) > (myL.t || 0))) store.set('wl.lessons.current', theirL);
    const theirS = d.shared?.secret, myS = store.get('wl.gate.secret', null);
    if (theirS && (!myS || (theirS.t || 0) > (myS.t || 0))) store.set('wl.gate.secret', theirS);
    const theirP = d.shared?.perm, myP = store.get('wl.perm', null);   // 👑 profiles & permissions: newest wins
    if (theirP && (!myP || (theirP.t || 0) > (myP.t || 0))) store.set('wl.perm', theirP);
    mergeSide(d.shared?.side);
    const theirF = d.shared?.famgoal, myF = store.get('wl.famgoal', null);
    // a grown-up's hand-set goal beats the automatic one for the same week; otherwise the newest wins
    const famBetter = (a, b) => !b || (a.wk && a.wk === b.wk && !!a.manual !== !!b.manual ? !!a.manual : (a.wk || '') !== (b.wk || '') ? (a.wk || '') > (b.wk || '') : (a.t || 0) > (b.t || 0));
    if (theirF && famBetter(theirF, myF)) store.set('wl.famgoal', theirF);
    // 📖 stories added from a file (v2.0.6): everyone gets them; a removal wins over an older add, a newer add brings it back
    if (d.shared?.stories) {
      const sid = t => t.id || t.title, rem = { ...(store.get('wl.reader.removed', {}) || {}) };
      for (const [id, t] of Object.entries(d.shared.stories.removed || {})) rem[id] = Math.max(rem[id] || 0, t);
      const mine = store.get('wl.reader.texts', []) || [], before = JSON.stringify(mine.map(sid));
      for (const t of d.shared.stories.added || []) if (t && t.lines?.length && !mine.some(m => sid(m) === sid(t) || m.title === t.title)) mine.push(t);
      const keep = mine.filter(t => t.builtin || !(rem[sid(t)] >= (t.t || 0)));
      store.set('wl.reader.removed', rem);
      if (JSON.stringify(keep.map(sid)) !== before) store.set('wl.reader.texts', keep);
    }
    // 🌙 Tonight's phrase: a grown-up's swap (newest time) wins for that day; ticks: the newest change for each name wins
    if (d.shared?.tonight?.pick) { const mine = store.get('wl.tonight.pick', {}) || {}; let ch = false;
      for (const [day, p] of Object.entries(d.shared.tonight.pick)) if (p && (!mine[day] || (p.t || 0) > (mine[day].t || 0))) { mine[day] = p; ch = true; }
      if (ch) store.set('wl.tonight.pick', mine); }
    if (d.shared?.tonight?.ticks) { const mine = store.get('wl.tonight.ticks', {}) || {}; let ch = false;
      for (const [day, x] of Object.entries(d.shared.tonight.ticks)) { const m = mine[day] || (mine[day] = { jo: x.jo, by: {} });
        for (const [n, v] of Object.entries(x.by || {})) if (!m.by[n] || (v.t || 0) > (m.by[n].t || 0)) { m.by[n] = v; ch = true; } }
      if (ch) store.set('wl.tonight.ticks', mine); }
    // 🗑️ recently deleted: the newest delete or bring-back of each name wins
    if (d.shared?.trash) { const mine = store.get('wl.trash', {}) || {}, last = e => Math.max(e?.t || 0, e?.restored || 0); let ch = false;
      for (const [n, e] of Object.entries(d.shared.trash)) if (last(e) > last(mine[n])) { mine[n] = e; ch = true; }
      if (ch) store.set('wl.trash', mine); }
    const kids = store.get('wl.kids.players', []) || [];
    let kidsChanged = false;
    for (const [n, p] of Object.entries(d.people || {})) {
      if (WL.isGone(n)) continue;
      if (p.learner) WL.addPerson(n);
      if (p.cards) store.set('wl.cards.state.' + n, WL.combineValue('wl.cards.state.x', store.get('wl.cards.state.' + n, null), p.cards));
      if (p.avatar) { const v = store.get('wl.avatars', {}) || {}; if (!v[n] || (p.avatar.t || 0) > (v[n].t || 0)) { v[n] = p.avatar; store.set('wl.avatars', v); } }
      if (p.pace) { const g = store.get('wl.pace', {}) || {}; if (!g[n] || (p.pace.t || 0) > (g[n].t || 0)) { g[n] = p.pace; store.set('wl.pace', g); } }
      if (p.look) { const g = store.get('wl.look', {}) || {}; if (!g[n] || (p.look.t || 0) > (g[n].t || 0)) { g[n] = p.look; store.set('wl.look', g); } }
      if (p.talomode) { const g = store.get('wl.talomode', {}) || {}; if (!g[n] || (p.talomode.t || 0) > (g[n].t || 0)) { g[n] = p.talomode; store.set('wl.talomode', g); } }
      if (p.known) store.set('wl.known.' + n, WL.combineValue('wl.known.x', store.get('wl.known.' + n, null), p.known));
      if (p.grammar) store.set('wl.grammar.' + n, WL.combineValue('wl.grammar.x', store.get('wl.grammar.' + n, null), p.grammar));
      if (p.goal) { const g = store.get('wl.goals', {}) || {}; if (!g[n] || (p.goal.t || 0) > (g[n].t || 0)) { g[n] = p.goal; store.set('wl.goals', g); } }
      if (p.mycards) store.set('wl.mycards.' + n, WL.combineValue('wl.mycards.x', store.get('wl.mycards.' + n, null), p.mycards));
      if (p.phrases) store.set('wl.quiz.phr.stats.' + n, WL.combineValue('wl.quiz.phr.stats.x', store.get('wl.quiz.phr.stats.' + n, null), p.phrases));
      if (p.pile) { const mine = store.get('wl.pile.' + n, null), x = mine ? WL.pileMerge(mine, p.pile) : p.pile; if (JSON.stringify(x) !== JSON.stringify(mine)) store.set('wl.pile.' + n, x); }
      if (p.kid) {
        const i = kids.findIndex(k => k.name === n);
        if (i < 0) { kids.push(p.kid); kidsChanged = true; }
        else { const x = WL.kidMerge(kids[i], p.kid); if (JSON.stringify(x) !== JSON.stringify(kids[i])) { kids[i] = x; kidsChanged = true; } }   // v2.9.6: both devices' stickers, badges and counts
      }
    }
    if (kidsChanged) store.set('wl.kids.players', kids);
    // a fresh device starts with a placeholder "Me": drop it once real people arrive
    const ppl = WL.people(), act = store.get('wl.activity', {}) || {};
    if (ppl.includes('Me') && ppl.length > 1 && !act.Me && !store.get('wl.cards.state.Me', null)) {
      store.set('wl.cards.people', ppl.filter(x => x !== 'Me'));
      if (store.get('wl.me', null) === 'Me') WL.setMe(ppl.find(x => x !== 'Me'));
    }
  }

  // ---------- one sync round ----------
  let running = null, lastPushed = null;
  async function syncNow() {
    if (!on()) return status();
    if (running) return running;
    running = (async () => {
      setStatus({ state: 'syncing' });
      try {
        const me = device();
        // 1. list device files
        let list = [];
        const lr = await gh('/contents/devices');
        if (lr.ok) list = await lr.json(); else if (lr.status !== 404) throw new Error(explain(lr));
        const rem = store.get(REM, null) || { devices: {}, shas: {} };
        let mineSha = null;
        for (const f of list) {
          if (!f.name.endsWith('.json')) continue;
          const id = f.name.replace(/\.json$/, '');
          if (id === me.id) { mineSha = f.sha; continue; }
          if (rem.shas[id] === f.sha && rem.devices[id] && rem.devices[id].app != null) continue;          // unchanged since last time
          const fr = await gh('/contents/' + f.path, { headers: { Accept: 'application/vnd.github.raw+json' } });
          if (!fr.ok) continue;
          let d; try { d = await fr.json(); } catch { continue; }
          if (d.app !== 'family-language-sync') continue;
          mergeDevice(d);
          // keep only what's needed for streaks and the device list
          rem.devices[id] = { label: d.device?.label || id, updated: d.updated, app: d.device?.app || '',
            people: Object.fromEntries(Object.entries(d.people || {}).map(([n, p]) => [n, { activity: p.activity || {}, wstats: p.wstats || null, drills: p.drills || null, alog: p.alog || null, usage: p.usage || null }])) };
          rem.shas[id] = f.sha;
        }
        // forget devices whose files were deleted on GitHub
        const ids = new Set(list.map(f => f.name.replace(/\.json$/, '')));
        for (const id of Object.keys(rem.devices)) if (!ids.has(id)) { delete rem.devices[id]; delete rem.shas[id]; }
        store.set(REM, rem);
        // 2. upload this device's file if anything changed
        const snap = snapshot(), fp = fingerprint(snap);
        if (fp !== lastPushed || !mineSha) {
          const put = async sha => gh('/contents/devices/' + me.id + '.json', { method: 'PUT',
            body: JSON.stringify({ message: `sync ${me.label}`, content: b64(JSON.stringify(snap)), ...(sha ? { sha } : {}) }) });
          let pr = await put(mineSha);
          if (pr.status === 409 || pr.status === 422) {          // file changed under us: get its sha and retry once
            const cur = await gh('/contents/devices/' + me.id + '.json');
            pr = await put(cur.ok ? (await cur.json()).sha : undefined);
          }
          if (!pr.ok) throw new Error(explain(pr));
          lastPushed = fp;
        }
        setStatus({ state: 'ok', at: Date.now(), devices: Object.keys(rem.devices).length + 1, error: '' });
        await flushOutbox(); await flushReports(); badge(); voices().then(() => autoBackup());
        document.dispatchEvent(new CustomEvent('wl:synced'));
      } catch (e) {
        setStatus({ state: 'error', error: e.message || 'Sync failed', errAt: Date.now() });
      } finally { running = null; }
      return status();
    })();
    return running;
  }

  // ---------- when to sync ----------
  let timer = null, soon = null;
  function schedule() {
    clearInterval(timer);
    if (!on()) return;
    timer = setInterval(() => document.visibilityState === 'visible' && navigator.onLine && syncNow(), EVERY);
  }
  // after any practice, sync shortly after
  const log0 = WL.log;
  WL.log = function (...a) { log0.apply(this, a); if (on()) { clearTimeout(soon); soon = setTimeout(syncNow, AFTER_PRACTICE); } };
  document.addEventListener('visibilitychange', () => { if (on() && navigator.onLine) syncNow(); });
  window.addEventListener('online', () => on() && syncNow());
  window.addEventListener('online', () => on() && flushReports());
  if (on()) setTimeout(() => navigator.onLine && syncNow(), 1200);
  schedule();

  function setCfg(c) {
    store.set(CFG, c);
    if (c && c.label) { const d = device(); d.label = c.label; store.set(DEV, d); }
    if (!c || !c.on) setStatus({ state: 'off' });
    lastPushed = null; schedule();
  }
  const appV = () => String(WL.VERSION || '').split(' ')[0];   // v2.9.5: which app version a device runs, for the pals check
  function devices() {
    const rem = store.get(REM, null) || { devices: {} };
    return [{ id: device().id, label: (cfg()?.label || device().label) + ' (this one)', updated: status().at ? new Date(status().at).toISOString() : null, me: true, app: appV() },
      ...Object.entries(rem.devices).map(([id, d]) => ({ id, label: d.label, updated: d.updated, app: d.app || '', people: Object.keys(d.people || {}) }))];
  }
  function forget() { store.set(REM, null); setCfg(null); }

  // ---------- other shared files (📝 lesson sheets live in sheets/) ----------
  const enc = path => path.split('/').map(encodeURIComponent).join('/');
  async function listDir(dir) {
    const r = await gh('/contents/' + enc(dir));
    if (r.status === 404) return [];
    if (!r.ok) throw new Error(explain(r));
    const j = await r.json(); return Array.isArray(j) ? j.map(f => ({ name: f.name, path: f.path, sha: f.sha })) : [];
  }
  async function readJSON(path) {
    const r = await gh('/contents/' + enc(path), { headers: { Accept: 'application/vnd.github.raw+json' } });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(explain(r));
    return r.json();
  }
  async function writeJSON(path, obj, msg = 'update') {
    const dir = path.split('/').slice(0, -1).join('/'), name = path.split('/').pop();
    const shaOf = async () => (await listDir(dir)).find(f => f.name === name)?.sha;
    const put = sha => gh('/contents/' + enc(path), { method: 'PUT', body: JSON.stringify({ message: msg, content: b64(JSON.stringify(obj)), ...(sha ? { sha } : {}) }) });
    let r = await put(await shaOf());
    if (r.status === 409 || r.status === 422) r = await put(await shaOf());
    if (!r.ok) throw new Error(explain(r));
    try { return (await r.json())?.content?.sha || true; } catch { return true; }
  }

  // ---------- 📝 lesson sheets: send, the outbox (no signal), and the Lessons badge ----------
  const OUT = 'wl.sheets.outbox';
  async function sendItem(it) {
    if (it.audio) await writeJSON(it.audioPath, it.audio, it.msg + ' (voices)');
    const sha = await writeJSON(it.path, it.file, it.msg);
    const ss = store.get('wl.sheets.sentsha', {}) || {}; ss[it.path] = typeof sha === 'string' ? sha : null; store.set('wl.sheets.sentsha', ss);
  }
  function queue(it) { const q = (store.get(OUT, []) || []).filter(x => x.path !== it.path); q.push(it); store.set(OUT, q); }
  async function flushOutbox() {
    let q = store.get(OUT, []) || []; if (!q.length || !on() || !navigator.onLine) return 0;
    let n = 0;
    for (const it of [...q]) {
      try { await sendItem(it); n++; q = q.filter(x => x !== it); store.set(OUT, q);
        const all = store.get(it.key, {}) || {}; if (all[it.id]) { all[it.id].queued = false; store.set(it.key, all); }
      } catch { break; }
    }
    if (n) { WL.toast(`📬 ${n === 1 ? 'Your lesson sheet was' : n + ' lesson sheets were'} sent`); document.dispatchEvent(new CustomEvent('wl:sheets')); }
    return n;
  }
  // ---------- 🐞 reports (shake to report): reports/<device>-<time>.json, queued like sheets ----------
  const ROUT = 'wl.reports.outbox', RCACHE = 'wl.reports.cache';
  function sendReport(r) {
    const path = `reports/${device().id}-${r.at}.json`;
    const q = store.get(ROUT, []) || []; q.push({ path, r });
    if (!store.set(ROUT, q)) { r.shot = null; q[q.length - 1] = { path, r }; store.set(ROUT, q); }
    flushReports();
  }
  async function flushReports() {
    let q = store.get(ROUT, []) || []; if (!q.length || !on() || !navigator.onLine) return 0;
    let n = 0;
    for (const it of [...q]) { try { await writeJSON(it.path, it.r, `report: ${it.r.kind}`); n++; q = q.filter(x => x !== it); store.set(ROUT, q); } catch { break; } }
    return n;
  }
  // every report in the repo (and ones still waiting to send), newest first: [{ path, sha, r }]
  async function reports() {
    const cache = store.get(RCACHE, {}) || {}, out = [];
    if (on() && navigator.onLine) {
      const files = (await listDir('reports')).filter(f => f.name.endsWith('.json'));
      const keep = {};
      for (const f of files) {
        let c = cache[f.path];
        if (!c || c.sha !== f.sha) { const d = await readJSON(f.path); if (!d || d.app !== 'family-language-report') continue; c = { sha: f.sha, r: d }; }
        keep[f.path] = c; out.push({ path: f.path, sha: c.sha, r: c.r });
      }
      // screenshots stay out of the saved copy (they're fetched again when needed)
      const slim = {}; for (const [k, v] of Object.entries(keep)) slim[k] = { sha: v.sha, r: { ...v.r, shot: v.r.shot ? 1 : null } };
      if (!store.set(RCACHE, slim)) store.set(RCACHE, {});
    } else for (const [path, c] of Object.entries(cache)) out.push({ path, sha: c.sha, r: c.r });
    for (const it of store.get(ROUT, []) || []) if (!out.some(x => x.path === it.path)) out.push({ path: it.path, r: it.r, queued: true });
    return out.sort((a, b) => (b.r.at || 0) - (a.r.at || 0));
  }
  async function reportDone(item, done = true) {
    const d = await readJSON(item.path); if (!d) return false;
    d.done = done ? { by: WL.me(), at: Date.now() } : null;
    await writeJSON(item.path, d, done ? 'report done' : 'report reopened');
    return true;
  }
  function setReportBadge(remoteNew) {
    const local = (store.get('wl.reports.local', []) || []).filter(x => !x.done).length, n = (remoteNew || 0) + local;
    if (store.get('wl.reports.badge', 0) !== n) { store.set('wl.reports.badge', n); document.dispatchEvent(new CustomEvent('wl:badge')); }
  }
  // badge on the Learn tab: sheets waiting for this person to grade + this person's newly graded sheets
  async function badge() {
    if (!on() || !navigator.onLine) return;
    try {
      const files = (await listDir('sheets')).filter(f => f.name.endsWith('.json')), mine = WL.slug(WL.me()) + '-';
      const st = store.get('wl.sheets.status', {}) || {}, ss = store.get('wl.sheets.sentsha', {}) || {};
      const grade = files.filter(f => !f.name.startsWith(mine) && !(st[f.path]?.sha === f.sha && st[f.path].graded)).length;
      const graded = files.filter(f => f.name.startsWith(mine) && ss[f.path] && ss[f.path] !== f.sha).length;
      const old = store.get('wl.sheets.badge', null);
      if (!old || old.grade !== grade || old.graded !== graded) { store.set('wl.sheets.badge', { grade, graded, t: Date.now() }); document.dispatchEvent(new CustomEvent('wl:badge')); }
    } catch {}
    try { setReportBadge((await reports()).filter(x => !x.r.done).length); } catch {}
  }

  // ---------- remove an old device (e.g. a deleted Home Screen app) ----------
  // Its practice history (activity, word and ending stats) is moved onto this device first,
  // so streaks and totals stay the same; then its file is deleted from GitHub.
  async function removeDevice(id) {
    if (id === device().id) throw new Error('That’s this device');
    if (copies().some(c => c.id === id)) return takeOver(id);   // this phone already has its practice (restored backup): don't add it twice
    const rem = store.get(REM, null) || { devices: {}, shas: {} }, dev = rem.devices[id];
    if (dev) {
      const act = store.get('wl.activity', {}) || {};
      for (const [n, p] of Object.entries(dev.people || {})) {
        const A = act[n] || (act[n] = {});
        for (const [d, kinds] of Object.entries(p.activity || {})) { const t = A[d] || (A[d] = {}); for (const [k, c] of Object.entries(kinds)) t[k] = (t[k] || 0) + c; }
        if (p.wstats) { const ws = store.get('wl.wstats.' + n, {}) || {};
          for (const [w, e] of Object.entries(p.wstats)) { const o = ws[w] || (ws[w] = { r: 0, w: 0, src: {} }); o.r = (o.r || 0) + (e.r || 0); o.w = (o.w || 0) + (e.w || 0); o.src ||= {};
            for (const [k, c] of Object.entries(e.src || {})) o.src[k] = (o.src[k] || 0) + c;
            if ((e.last || 0) > (o.last || 0)) { o.last = e.last; o.lastOk = e.lastOk; } }
          store.set('wl.wstats.' + n, ws); }
        if (p.drills) { const ds = store.get('wl.drill.stats.' + n, {}) || {};
          for (const [k, e] of Object.entries(p.drills)) { const o = ds[k] || (ds[k] = { r: 0, w: 0 }); o.r += e.r || 0; o.w += e.w || 0; if ((e.last || 0) > (o.last || 0)) o.last = e.last; }
          store.set('wl.drill.stats.' + n, ds); }
      }
      store.set('wl.activity', act);
    }
    // delete its file, then forget it here (other devices forget it on their next sync)
    const f = (await listDir('devices')).find(x => x.name === id + '.json');
    if (f) {
      const r = await gh('/contents/' + enc(f.path), { method: 'DELETE', body: JSON.stringify({ message: 'remove device ' + (dev?.label || id), sha: f.sha }) });
      if (!r.ok && r.status !== 404) throw new Error(explain(r));
    }
    delete rem.devices[id]; delete rem.shas[id]; store.set(REM, rem);
    lastPushed = null;
    await syncNow();
    return true;
  }

  // ---------- 🪞 a phone restored from another phone's backup ----------
  // The backup copies that phone's practice onto this one, but its file is still on GitHub, so both get added up
  // and points count twice. copies() finds devices whose past days match this phone's own days exactly;
  // takeOver() keeps the larger of each count (not the sum), then deletes the old phone's file.
  function copies() {
    const rem = store.get(REM, null) || { devices: {} }, own = store.get('wl.activity', {}) || {}, today = WL.day(), out = [];
    for (const [id, dev] of Object.entries(rem.devices)) {
      let same = 0;
      for (const [n, p] of Object.entries(dev.people || {})) for (const [d, kinds] of Object.entries(p.activity || {})) {
        if (d >= today || !own[n]?.[d] || !Object.keys(kinds).length) continue;
        const a = own[n][d], ks = Object.keys(kinds);
        if (ks.length === Object.keys(a).length && ks.every(k => a[k] === kinds[k])) same++;
      }
      if (same >= 3) out.push({ id, label: dev.label || id, days: same });
    }
    return out;
  }
  async function takeOver(id) {
    if (id === device().id) throw new Error('That’s this device');
    const rem = store.get(REM, null) || { devices: {}, shas: {} }, dev = rem.devices[id];
    if (dev) {
      const act = store.get('wl.activity', {}) || {};
      for (const [n, p] of Object.entries(dev.people || {})) {
        const A = act[n] || (act[n] = {});
        for (const [d, kinds] of Object.entries(p.activity || {})) { const t = A[d] || (A[d] = {}); for (const [k, c] of Object.entries(kinds)) t[k] = Math.max(t[k] || 0, c); }
        if (p.wstats) { const ws = store.get('wl.wstats.' + n, {}) || {};
          for (const [w, e] of Object.entries(p.wstats)) { const o = ws[w] || (ws[w] = { r: 0, w: 0, src: {} }); o.r = Math.max(o.r || 0, e.r || 0); o.w = Math.max(o.w || 0, e.w || 0); o.src ||= {};
            for (const [k, c] of Object.entries(e.src || {})) o.src[k] = Math.max(o.src[k] || 0, c);
            if ((e.last || 0) > (o.last || 0)) { o.last = e.last; o.lastOk = e.lastOk; } }
          store.set('wl.wstats.' + n, ws); }
        if (p.drills) { const ds = store.get('wl.drill.stats.' + n, {}) || {};
          for (const [k, e] of Object.entries(p.drills)) { const o = ds[k] || (ds[k] = { r: 0, w: 0 }); o.r = Math.max(o.r, e.r || 0); o.w = Math.max(o.w, e.w || 0); if ((e.last || 0) > (o.last || 0)) o.last = e.last; }
          store.set('wl.drill.stats.' + n, ds); }
        if (p.alog) store.set('wl.alog.' + n, WL.combineValue('wl.alog.x', store.get('wl.alog.' + n, null), p.alog));
      }
      store.set('wl.activity', act);
    }
    const f = (await listDir('devices')).find(x => x.name === id + '.json');
    if (f) {
      const r = await gh('/contents/' + enc(f.path), { method: 'DELETE', body: JSON.stringify({ message: 'replaced device ' + (dev?.label || id), sha: f.sha }) });
      if (!r.ok && r.status !== 404) throw new Error(explain(r));
    }
    delete rem.devices[id]; delete rem.shas[id]; store.set(REM, rem);
    lastPushed = null;
    await syncNow();
    return true;
  }

  // ---------- 🩹 points counted twice after removing two copies of one phone ----------
  // Before v2.2.3, 🗑️ added a removed phone's practice onto this one. Removing two phones that held the same history
  // (e.g. the Safari page and the old Home Screen app) added it twice. scanDouble() reads the removed files from the
  // repo's history and finds, per person, day and kind, what was added more than once (sum minus the largest).
  // It only counts it if this phone actually holds that sum, so other phones see nothing to fix.
  const FIXED = 'wl.sync.fixed';
  async function scanDouble(days = 30) {
    const since = new Date(Date.now() - days * 864e5).toISOString();
    const r = await gh(`/commits?path=devices&since=${encodeURIComponent(since)}&per_page=100`);
    if (!r.ok) throw new Error(explain(r));
    const fixed = store.get(FIXED, {}) || {}, gone = [];
    for (const c of await r.json()) {
      if (!/^remove device/.test(c.commit?.message || '') || fixed[c.sha]) continue;
      const dr = await gh('/commits/' + c.sha); if (!dr.ok) continue;
      const d = await dr.json(), parent = d.parents?.[0]?.sha; if (!parent) continue;
      for (const f of d.files || []) {
        if (f.status !== 'removed' || !/^devices\/[^/]+\.json$/.test(f.filename)) continue;
        const fr = await gh('/contents/' + enc(f.filename) + '?ref=' + parent, { headers: { Accept: 'application/vnd.github.raw+json' } });
        if (!fr.ok) continue;
        let j; try { j = await fr.json(); } catch { continue; }
        if (j?.app === 'family-language-sync') gone.push({ commit: c.sha, label: j.device?.label || 'a phone', people: j.people || {} });
      }
    }
    const act = store.get('wl.activity', {}) || {}, found = {};
    for (const n of new Set(gone.flatMap(g => Object.keys(g.people)))) {
      const per = {};   // day -> kind -> [counts]
      for (const g of gone) for (const [d, kinds] of Object.entries(g.people[n]?.activity || {})) for (const [k, v] of Object.entries(kinds)) ((per[d] ||= {})[k] ||= []).push(v);
      const cut = {}; let pts = 0;
      for (const [d, kinds] of Object.entries(per)) for (const [k, vs] of Object.entries(kinds)) {
        if (vs.length < 2) continue;
        const sum = vs.reduce((a, b) => a + b, 0), extra = sum - Math.max(...vs);
        if (extra > 0 && (act[n]?.[d]?.[k] || 0) >= sum) { (cut[d] ||= {})[k] = extra; pts += extra; }
      }
      if (pts) found[n] = { pts, days: Object.keys(cut).length, cut };
    }
    return { found, commits: [...new Set(gone.map(g => g.commit))], labels: gone.map(g => g.label) };
  }
  async function fixDouble(scan) {
    const act = store.get('wl.activity', {}) || {};
    for (const [n, x] of Object.entries(scan.found)) for (const [d, kinds] of Object.entries(x.cut)) for (const [k, extra] of Object.entries(kinds)) {
      const t = act[n]?.[d]; if (!t) continue;
      t[k] = Math.max(0, (t[k] || 0) - extra); if (!t[k]) delete t[k]; if (!Object.keys(t).length) delete act[n][d];
    }
    store.set('wl.activity', act);
    const fixed = store.get(FIXED, {}) || {}; for (const c of scan.commits) fixed[c] = Date.now(); store.set(FIXED, fixed);
    lastPushed = null; await syncNow();
  }

  // ---------- 🔊 voice recordings, shared in batches ----------
  // Each phone uploads its new recordings (and deletions) as voices/<device id>-<number>.json, about 1.5 MB
  // at most each. Other phones download only the batch files they haven't seen. The newest recording of a word wins.
  const VSEEN = 'wl.voices.seen', VSEQ = 'wl.voices.seq', VMAX = 1500000;
  let voicing = null, vSoon = null;
  const vstate = { up: 0, down: 0, left: 0 };   // for the recording page's status line
  function voices() {
    if (voicing) return voicing;
    if (!window.AUDIO || !on() || !navigator.onLine) return Promise.resolve();
    voicing = (async () => {
      try {
        await AUDIO.ready;
        const me = device().id, seen = store.get(VSEEN, {}) || {};
        // download what the family recorded
        const files = (await listDir('voices')).filter(f => f.name.endsWith('.json') && !f.name.startsWith(me + '-') && seen[f.path] !== f.sha);
        let got = 0;
        for (const f of files) {
          const d = await readJSON(f.path);
          if (d?.clips) got += await AUDIO.apply(d.clips);
          seen[f.path] = f.sha; store.set(VSEEN, seen);
        }
        if (got) { vstate.down += got; WL.toast(`🔊 ${got} new recording${got === 1 ? '' : 's'} from the family`); }
        // upload this phone's new recordings
        let pend = AUDIO.pending();
        vstate.left = pend.length; document.dispatchEvent(new CustomEvent('wl:voices'));
        while (pend.length) {
          const batch = {}, items = []; let size = 0;
          for (const it of pend) { const s = (it.url || '').length + 80; if (items.length && size + s > VMAX) break; size += s; items.push(it); batch[it.key] = it.del ? { t: it.t, del: 1 } : { t: it.t, url: it.url, ...(it.by ? { by: it.by } : {}) }; }
          const n = (store.get(VSEQ, 0) || 0) + 1;
          await writeJSON(`voices/${me}-${String(n).padStart(4, '0')}.json`, { app: 'family-language-voices', v: 1, device: me, label: cfg()?.label || device().label, at: Date.now(), clips: batch }, `voices ${n} (${items.length})`);
          store.set(VSEQ, n); AUDIO.markUp(items);
          vstate.up += items.length;
          pend = AUDIO.pending(); vstate.left = pend.length; document.dispatchEvent(new CustomEvent('wl:voices'));
        }
      } catch (e) { vstate.error = e.message; }
      finally { voicing = null; document.dispatchEvent(new CustomEvent('wl:voices')); }
    })();
    return voicing;
  }
  // after recording, share them a little later (batched, so a session of 50 words is one upload)
  document.addEventListener('wl:audio', e => { if (!on() || String(e.detail || '').startsWith('s:')) return; clearTimeout(vSoon); vSoon = setTimeout(voices, 30000); });
  window.addEventListener('pagehide', () => { if (on() && window.AUDIO?.pending().length) voices(); });
  const voiceState = () => ({ ...vstate, busy: !!voicing });

  // ---------- 💾 automatic weekly backup into the private sync repo ----------
  // backups/<device id>-<date>.json: everything on this phone (pictures too; voices are shared separately).
  // The newest 4 of each phone are kept. Restore from ⚙️ Settings → Backup.
  const AUTO = 'wl.backup.auto', KEEP = 4, WEEK = 7 * 864e5;
  async function deleteFile(path, sha) {
    const r = await gh('/contents/' + enc(path), { method: 'DELETE', body: JSON.stringify({ message: 'remove ' + path, sha }) });
    if (!r.ok && r.status !== 404) throw new Error(explain(r));
  }
  async function backupNow() {
    const me = device().id, b = await WL.backupExport({ pictures: true, voices: false });
    b.device = me; b.label = cfg()?.label || device().label;
    await writeJSON(`backups/${me}-${WL.day()}.json`, b, `backup ${b.label}`);
    store.set(AUTO, Date.now());
    try { const mine = (await listDir('backups')).filter(f => f.name.startsWith(me + '-')).sort((a, b) => b.name.localeCompare(a.name));
      for (const f of mine.slice(KEEP)) await deleteFile(f.path, f.sha); } catch {}
    return true;
  }
  let backing = false;
  async function autoBackup() {
    if (backing || !on() || !navigator.onLine || Date.now() - (store.get(AUTO, 0) || 0) < WEEK) return;
    backing = true; try { await backupNow(); } catch {} finally { backing = false; }
  }
  // every phone's backups, newest first: [{ path, name, device, date }]
  async function backups() {
    const devs = Object.fromEntries((devices() || []).map(d => [d.id, d.label]));
    return (await listDir('backups')).filter(f => f.name.endsWith('.json')).map(f => { const m = f.name.match(/^(.+)-(\d{4}-\d{2}-\d{2})\.json$/);
      return { path: f.path, name: f.name, device: m?.[1], label: devs[m?.[1]] || (m?.[1] === device().id ? 'this phone' : 'a removed phone'), date: m?.[2] || '' }; })
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  window.SYNC = { sideData, mergeSide, cfg, setCfg, on, test, syncNow, backupNow, backups, status, devices, device, forget, listDir, readJSON, writeJSON, removeDevice, copies, takeOver, scanDouble, fixDouble, sendItem, queue, flushOutbox, badge, voices, voiceState, sendReport, flushReports, reports, reportDone, setReportBadge };
})();
