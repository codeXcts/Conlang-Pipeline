/* Voice recordings for words and phrases.
 * Kept on the phone (IndexedDB). Share them with a voice pack: save it, upload to the repo as
 * audio.json, and every phone that opens the site gets the recordings.
 *
 * Anywhere a page renders <span class="voice" data-vk="KEY" data-rec="1"></span>, this file fills in
 * a 🔊 button (if there's a recording) and, with data-rec, 🎙 record / ✕ delete buttons.
 * Keys: "w:<word id>" for words, "p:<phrase text>" for phrases and sentences ("s:…" = lesson-sheet answers).
 * Family sync (sync.js) shares recordings in batches: wl.audio.meta keeps, per key, when it was last
 * recorded or deleted and whether this phone has uploaded that change yet. The newest change wins.
 */
(function () {
  'use strict';
  const MAX_SEC = 8;
  const wordKey = w => 'w:' + (w.id || w);
  const phraseKey = t => 'p:' + String(t).toLowerCase().replace(/['’`]/g, '').replace(/[!?.,;:"“”«»()¿¡…—–]/g, ' ').replace(/\s+/g, ' ').trim();

  // ---------- storage ----------
  let dbp;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('wl-audio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('clips');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const clips = {};
  // ---------- change tracking (for family sync) ----------
  const META = 'wl.audio.meta';
  const tracked = key => !String(key).startsWith('s:');
  let meta = WL.store.get(META, {}) || {};
  const saveMeta = () => WL.store.set(META, meta);
  const ready = (async () => {
    try {
      const d = await db();
      await new Promise(res => {
        const r = d.transaction('clips').objectStore('clips').openCursor();
        r.onsuccess = () => { const c = r.result; if (c) { clips[c.key] = c.value; c.continue(); } else res(); };
        r.onerror = () => res();
      });
    } catch {}
    // recordings made before sync knew about them: upload once (oldest possible time, so any newer one wins)
    let m = false; for (const k of Object.keys(clips)) if (tracked(k) && !meta[k]) { meta[k] = { t: 1, up: 0 }; m = true; }
    if (m) saveMeta();
    await loadPack();
    paint();
  })();
  // remote = it came from another phone (already uploaded, keep its time)
  async function put(key, url, remote, noLog) {
    const d = await db();
    await new Promise((res, rej) => { const t = d.transaction('clips', 'readwrite'); t.objectStore('clips').put(url, key); t.oncomplete = res; t.onerror = () => rej(t.error); });
    clips[key] = url;
    if (tracked(key)) { meta[key] = remote ? { t: remote.t || 1, up: 1, ...(remote.by ? { by: remote.by } : {}) } : { t: Date.now(), up: 0, ...(noLog || !WL.me() ? {} : { by: WL.me() }) }; saveMeta(); }
    // a new recording counts 1 toward the recorder's rings (not their streak)
    if (!remote && !noLog && tracked(key) && WL.me()) WL.log(WL.me(), 'record');
    changed(key);
  }
  async function del(key, remote) {
    const d = await db();
    await new Promise(res => { const t = d.transaction('clips', 'readwrite'); t.objectStore('clips').delete(key); t.oncomplete = res; t.onerror = res; });
    delete clips[key];
    if (tracked(key)) { meta[key] = remote ? { t: remote.t, up: 1, del: 1 } : { t: Date.now(), up: 0, del: 1 }; saveMeta(); }
    changed(key);
  }
  // changes this phone hasn't uploaded yet: [{ key, t, url } or { key, t, del: 1 }]
  function pending() {
    return Object.entries(meta).filter(([k, m]) => !m.up && tracked(k) && (m.del || clips[k])).map(([key, m]) => m.del ? { key, t: m.t, del: 1 } : { key, t: m.t, url: clips[key], by: m.by || '' });
  }
  function markUp(items) { for (const it of items) if (meta[it.key] && meta[it.key].t === it.t) meta[it.key].up = 1; saveMeta(); }
  // recordings from another phone: { key: { t, url } | { t, del: 1 } }; the newest change wins
  async function apply(batch) {
    let n = 0;
    for (const [key, c] of Object.entries(batch || {})) {
      if (!tracked(key) || !c || (meta[key] && meta[key].t >= c.t)) continue;
      if (c.del) { if (clips[key]) await del(key, c); else { meta[key] = { t: c.t, up: 1, del: 1 }; saveMeta(); } }
      else if (/^data:audio\//.test(c.url || '')) { await put(key, c.url, c); n++; }
    }
    return n;
  }
  const has = key => !!clips[key];

  // ---------- play ----------
  let current = null;
  function play(key, rate = 1) {
    const url = clips[key];
    if (!url) return Promise.resolve(false);
    try { current && current.pause(); } catch {}
    current = new Audio(url);
    current.playbackRate = rate;
    return current.play().then(() => true, () => false);
  }
  // play and resolve when the clip finishes (for "Play all")
  function playWait(key, rate = 1) {
    return new Promise(res => {
      if (!clips[key]) return res(false);
      play(key, rate).then(ok => { if (!ok) return res(false); const a = current; a.onended = () => res(true); a.onerror = () => res(false); a.onpause = () => res(true); });
    });
  }
  function stopPlaying() { try { current && current.pause(); } catch {} }
  const keys = () => Object.keys(clips);

  // ---------- record ----------
  let rec = null;   // { key, mr, chunks, timer, started }
  // The mic stays open for a short while after a recording, so the next one starts at once
  // (and the phone doesn't ask for the microphone again) during a recording session.
  let live = null, liveT = null;
  const KEEP_MIC = 45000;
  async function mic() {
    clearTimeout(liveT);
    if (live && live.getTracks().every(t => t.readyState === 'live')) return live;
    live = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    return live;
  }
  function releaseMic(now) { clearTimeout(liveT); const go = () => { live?.getTracks().forEach(t => t.stop()); live = null; }; if (now) go(); else liveT = setTimeout(go, KEEP_MIC); }
  // opts: { onSaved(key), quiet (no toast / no playback) }
  async function toggleRecord(key, opts = {}) {
    if (rec) { const same = rec.key === key; stop(); if (same) return; }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { WL.toast('This browser can’t record. Try Chrome or Safari.'); return; }
    let stream;
    try { stream = await mic(); }
    catch { WL.toast('Microphone blocked. Allow it in the browser settings.'); return; }
    const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
    // speech only needs a low bit rate: about a quarter of the default size
    let mr;
    try { mr = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 24000 }); }
    catch { mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined); }
    const chunks = [];
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    mr.onstop = () => {
      releaseMic();
      const blob = new Blob(chunks, { type: mr.mimeType || type || 'audio/webm' });
      if (blob.size < 300) { WL.toast('Too short. Hold on a moment longer.'); paint(); opts.onShort?.(key); return; }
      const fr = new FileReader();
      fr.onload = async () => { await put(key, fr.result); if (!opts.quiet) { WL.toast('Saved 🎙'); play(key); } opts.onSaved?.(key); };
      fr.readAsDataURL(blob);
    };
    rec = { key, mr, started: Date.now(), max: opts.max || MAX_SEC };
    rec.timer = setInterval(() => { const s = Math.floor((Date.now() - rec.started) / 1000); if (s >= rec.max) stop(); else paint(key); }, 250);
    mr.start();
    paint(key);
  }
  function stop() {
    if (!rec) return;
    clearInterval(rec.timer);
    const r = rec; rec = null;
    try { r.mr.state !== 'inactive' && r.mr.stop(); } catch {}
    paint(r.key);
  }

  // ---------- buttons ----------
  const css = document.createElement('style');
  css.textContent = `.voice { display: inline-flex; gap: 4px; vertical-align: middle; }
    .voice button { font-size: 16px; padding: 3px 8px; border-radius: 999px; line-height: 1.2; }
    .voice button.recording { background: #c0392b; color: #fff; border-color: #c0392b; animation: vpulse 1s infinite; }
    @keyframes vpulse { 50% { opacity: .6 } }`;
  document.head.appendChild(css);
  function fill(el) {
    const key = el.dataset.vk, recMode = el.dataset.rec === '1', on = has(key);
    const isRec = rec && rec.key === key;
    const secs = isRec ? Math.floor((Date.now() - rec.started) / 1000) : 0;
    const html = (on && !isRec ? `<button data-vplay title="Play">🔊</button>` : '') +
      (recMode ? `<button data-vrec class="${isRec ? 'recording' : ''}" title="${on ? 'Record again' : 'Record'}">${isRec ? `⏹ ${rec.max - secs}s` : '🎙'}</button>` : '') +
      (recMode && on && !isRec ? `<button data-vdel title="Delete recording">✕</button>` : '');
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  function paint(key) {
    document.querySelectorAll(key ? `.voice[data-vk="${CSS.escape(key)}"]` : '.voice[data-vk]').forEach(fill);
  }
  function changed(key) { paint(key); document.dispatchEvent(new CustomEvent('wl:audio', { detail: key })); }
  // fill new .voice spans as pages render
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) {
    if (n.matches?.('.voice[data-vk]')) fill(n);
    n.querySelectorAll?.('.voice[data-vk]').forEach(fill);
  } }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('click', async e => {
    const v = e.target.closest('.voice[data-vk]'); if (!v) return;
    const b = e.target.closest('button'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const key = v.dataset.vk;
    if (b.hasAttribute('data-vplay')) play(key);
    else if (b.hasAttribute('data-vrec')) toggleRecord(key);
    else if (b.hasAttribute('data-vdel') && confirm('Delete this recording?')) del(key);
  }, true);
  const html = (key, recMode) => `<span class="voice" data-vk="${WL.esc(key)}"${recMode ? ' data-rec="1"' : ''}></span>`;

  // ---------- packs ----------
  async function loadPack() {
    if (!/^https?:$/.test(location.protocol)) return 0;
    try {
      const r = await fetch('audio.json', { cache: 'no-store' });
      if (!r.ok) return 0;
      const pack = await r.json(); let n = 0;
      for (const [k, url] of Object.entries(pack)) if (!clips[k] && !meta[k]?.del && /^data:audio\//.test(url)) { await put(k, url, { t: 1 }); n++; }
      return n;
    } catch { return 0; }
  }
  function exportPack() {
    // "s:" keys are 📝 lesson-sheet answers: they travel with the sheet, not in voice packs
    const pack = Object.fromEntries(Object.entries(clips).filter(([k]) => !k.startsWith('s:')));
    if (!Object.keys(pack).length) { WL.toast('No recordings yet'); return; }
    WL.download('audio.json', JSON.stringify(pack), 'application/json');
  }
  function importPackDialog() {
    WL.importDialog({ title: 'Load voice pack', modes: false, accept: '.json',
      help: 'Pick an <code>audio.json</code> saved from another phone.',
      async onText(t) { const pack = JSON.parse(t); let n = 0;
        for (const [k, url] of Object.entries(pack)) if (/^data:audio\//.test(url)) { await put(k, url, null, true); n++; }
        WL.toast(`Added ${n} recordings`); } });
  }
  const count = () => Object.keys(clips).filter(k => !k.startsWith('s:')).length;
  const get = key => clips[key] || null;
  // play a clip that isn't saved on this phone (e.g. a recording inside a lesson sheet)
  function playURL(url) { try { current && current.pause(); } catch {} current = new Audio(url); return current.play().then(() => true, () => false); }

  const recording = () => rec?.key || null;
  // who recorded a clip (known for recordings made since v2.0)
  const by = key => (clips[key] && meta[key]?.by) || '';
  window.AUDIO = { ready, has, play, playWait, stopPlaying, keys, toggleRecord, stop, recording, releaseMic, del, html, wordKey, phraseKey, exportPack, importPackDialog, count, paint, get, playURL, pending, markUp, apply, by };
})();
