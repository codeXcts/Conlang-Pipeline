/* Voice recordings for words and phrases.
 * Kept on the phone (IndexedDB). Share them with a voice pack: save it, upload to the repo as
 * audio.json, and every phone that opens the site gets the recordings.
 *
 * Anywhere a page renders <span class="voice" data-vk="KEY" data-rec="1"></span>, this file fills in
 * a 🔊 button (if there's a recording) and, with data-rec, 🎙 record / ✕ delete buttons.
 * Keys: "w:<word id>" for words, "p:<phrase text>" for phrases and sentences.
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
  const ready = (async () => {
    try {
      const d = await db();
      await new Promise(res => {
        const r = d.transaction('clips').objectStore('clips').openCursor();
        r.onsuccess = () => { const c = r.result; if (c) { clips[c.key] = c.value; c.continue(); } else res(); };
        r.onerror = () => res();
      });
    } catch {}
    await loadPack();
    paint();
  })();
  async function put(key, url) {
    const d = await db();
    await new Promise((res, rej) => { const t = d.transaction('clips', 'readwrite'); t.objectStore('clips').put(url, key); t.oncomplete = res; t.onerror = () => rej(t.error); });
    clips[key] = url; changed(key);
  }
  async function del(key) {
    const d = await db();
    await new Promise(res => { const t = d.transaction('clips', 'readwrite'); t.objectStore('clips').delete(key); t.oncomplete = res; t.onerror = res; });
    delete clips[key]; changed(key);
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
  async function toggleRecord(key) {
    if (rec) { const same = rec.key === key; stop(); if (same) return; }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { WL.toast('This browser can’t record. Try Chrome or Safari.'); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { WL.toast('Microphone blocked. Allow it in the browser settings.'); return; }
    const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
    const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks = [];
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    mr.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(chunks, { type: mr.mimeType || type || 'audio/webm' });
      if (blob.size < 500) { WL.toast('Too short. Hold on a moment longer.'); paint(); return; }
      const fr = new FileReader();
      fr.onload = async () => { await put(key, fr.result); WL.toast('Saved 🎙'); play(key); };
      fr.readAsDataURL(blob);
    };
    rec = { key, mr, started: Date.now() };
    rec.timer = setInterval(() => { const s = Math.floor((Date.now() - rec.started) / 1000); if (s >= MAX_SEC) stop(); else paint(key); }, 250);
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
      (recMode ? `<button data-vrec class="${isRec ? 'recording' : ''}" title="${on ? 'Record again' : 'Record'}">${isRec ? `⏹ ${MAX_SEC - secs}s` : '🎙'}</button>` : '') +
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
      for (const [k, url] of Object.entries(pack)) if (!clips[k] && /^data:audio\//.test(url)) { await put(k, url); n++; }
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
        for (const [k, url] of Object.entries(pack)) if (/^data:audio\//.test(url)) { await put(k, url); n++; }
        WL.toast(`Added ${n} recordings`); } });
  }
  const count = () => Object.keys(clips).filter(k => !k.startsWith('s:')).length;
  const get = key => clips[key] || null;
  // play a clip that isn't saved on this phone (e.g. a recording inside a lesson sheet)
  function playURL(url) { try { current && current.pause(); } catch {} current = new Audio(url); return current.play().then(() => true, () => false); }

  window.AUDIO = { ready, has, play, playWait, stopPlaying, keys, toggleRecord, del, html, wordKey, phraseKey, exportPack, importPackDialog, count, paint, get, playURL };
})();
