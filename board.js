/* 💬 The family board and 🌤 Hadzia moments (v2.5.0). Used by Talk, by Learn → Today, and by the kids' app.
 *
 * Board: each person writes only their own list, talo.board.p.<name> = { t, ev: [event…] }, synced as side data (sync.js):
 *   { k:'msg', id, at, text, en?, lang:'talo'|'en', st? }   a message (st = a sticker's name, no text)
 *   { k:'edit', id, at, text, lang } · { k:'del', id, at }  their own message (an admin can delete anyone's)
 *   { k:'rx', id, at, r, on }                               a reaction; r = 'star' only counts from an admin and keeps the message
 * Messages are kept 30 days; starred ones stay. Kids send only quick phrases and stickers.
 * Moments: one phrasebook line for each part of the day (lore §5). Every phrase and meaning comes from the phrasebook (phrases.js).
 */
(function () {
  'use strict';
  const { store, esc, toast } = WL, A = window.ART, KEY = 'talo.board.p.', KEEP = 30 * 864e5;
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const isAdmin = n => !WL.perm?.active?.() ? !WL.isKid(n) : WL.perm.roleOf(n) === 'admin';
  const V = (n, d) => `var(--${n}, ${d})`;   // the kids' app has no look, so every colour has a fallback
  const INK = V('ink', '#1e1b3a'), MUTED = V('muted', '#5d5877'), PANEL = V('panel', '#fff'), LINE = V('line', '#eadff0');
  const TINT = [V('s6', '#f0e1fa'), V('s1', '#ffe2da'), V('s4', '#e6efd2'), V('s3', '#d8ecfa'), V('s2', '#e6e3ff')];

  // ---------- stickers (drawn): [icon, main, second, label] ----------
  const STICK = { heart: ['heart', '#cf3f2c', '#fff', 'heart'], sun: ['sun', '#fff', '#f0a818', 'sun'], flower: ['flower', '#d66ba0', '#ffd66b', 'flower'], lemon: ['lemon', '#f2c200', '#5a752b', 'lemon'], flame: ['flame', '#e2552b', '#ffd23f', 'flame'],
    bee: ['bee', '#ffc23d', '#3a2600', 'bee'], fish: ['fish', '#1a6fa8', '#62abd6', 'fish'], boat: ['boat', '#8a5a3c', '#e2552b', 'boat'], moon: ['moon', '#f0a818', '#f0c34a', 'moon'], crown: ['crown', '#e0a400', '#fff3c4', 'crown'], cup: ['cup', '#8a4fb5', '#c48be8', 'cup'], paw: ['paw', '#5a752b', '#86a65a', 'paw'] };
  const REACT = ['heart', 'sun', 'flower', 'flame', 'bee'];
  const sticker = (k, s) => { const x = STICK[k] || STICK.heart; return A.ic(x[0], s, x[1], x[2]); };
  const starIc = s => A.ic('star', s, '#d48c00');

  // ---------- quick phrases: phrasebook only ----------
  const book = () => window.PHRASES ? PHRASES.load() : [];
  const clean = s => String(s).split(' / ')[0].trim();
  const low = s => WL.fold(String(s)).replace(/[.!?]/g, '').trim();
  const find = t => book().find(p => low(clean(p.phrase)) === low(t) || p.phrase.split(' / ').some(x => low(x) === low(t)));
  const line = t => { const p = find(t); return p ? { jo: p.phrase.split(' / ').find(x => low(x) === low(t)) || clean(p.phrase), en: p.meaning.split(' / ')[p.phrase.split(' / ').findIndex(x => low(x) === low(t))] || p.meaning } : null; };
  const tidy = en => String(en).replace(/^\((I|I'm|You|Are you|It's|I'll)\)\s*/i, (_, a) => a + ' ').replace(/^\((.+?)\)/, '$1').replace(/\s*\(.*$/, '').trim();
  const QUICK = ['tēne to', 'bo!', 'ğa pelda?', 'amu to', 'miroto', 'kluhem to?', 'dzeka tsa!', 'miroši to tju', 'venšta maği tse ro!', 'frūtsu!', 'ētošta!', 'anmūči'];
  const KQUICK = ['amu to', 'tēne to', 'miroto', 'frūtsu!', 'kofešta sa!', 'venšta nëtsu!', 'bo!', 'dzeka tsa!', 'anmūči', 'ğa pelda?'];
  const quick = kid => (kid ? KQUICK : QUICK).map(line).filter(Boolean).map(x => ({ jo: cap(x.jo), en: tidy(x.en) }));
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  // ---------- reading every list into messages ----------
  const readAll = () => { const out = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(KEY)) for (const e of store.get(k, null)?.ev || []) out.push({ ...e, by: k.slice(KEY.length) }); } return out.sort((a, b) => a.at - b.at); };
  function messages() {
    const ev = readAll(), M = new Map();
    for (const e of ev) if (e.k === 'msg') M.set(e.id, { ...e, rx: {}, star: '' });
    for (const e of ev) { const m = M.get(e.id); if (!m || e.k === 'msg') continue;
      if (e.k === 'del' && (e.by === m.by || isAdmin(e.by))) m.gone = true;
      if (e.k === 'edit' && e.by === m.by) { m.text = e.text; m.lang = e.lang; m.en = e.en || ''; m.edited = 1; }
      if (e.k === 'rx') { if (e.r === 'star') { if (isAdmin(e.by)) m.star = e.on ? e.by : m.star === e.by ? '' : m.star; } else { const s = (m.rx[e.r] ||= new Set()); e.on ? s.add(e.by) : s.delete(e.by); } } }
    const cut = Date.now() - KEEP;
    return [...M.values()].filter(m => !m.gone && (m.at > cut || m.star));
  }
  function write(me, e) {
    const x = store.get(KEY + me, null) || { t: 0, ev: [] }, keep = new Set(messages().map(m => m.id)), cut = Date.now() - KEEP;
    x.ev = x.ev.filter(v => v.at > cut || keep.has(v.id)); x.ev.push({ at: Date.now(), ...e }); x.t = Date.now();
    store.set(KEY + me, x); document.dispatchEvent(new CustomEvent('wl:board'));
    if (window.SYNC?.on?.()) setTimeout(() => Promise.resolve(SYNC.syncNow()).catch(() => {}), 200);
  }
  const post = (me, text, o = {}) => write(me, { k: 'msg', id: uid(), text, lang: o.lang || 'talo', ...(o.en ? { en: o.en } : {}), ...(o.st ? { st: o.st } : {}) });

  // English or Hadzia? Hadzia if at least half the words are found (names left out)
  function lang(text) { const t = WL.tokensOf(text); let n = 0, ok = 0; for (const w of t) { const a = WL.analyze(w).best; if (!a && /^\p{Lu}/u.test(w) && t.length > 1) continue; n++; if (a && !a.compound && a.cost <= 4.5) ok++; } return n && ok / n < .5 ? 'en' : 'talo'; }
  const gloss = text => WL.tokensOf(text).map(w => ({ w, g: WL.glossOf(WL.analyze(w).best) }));

  // ---------- drawing ----------
  if (!document.getElementById('bdcss')) { const s = document.createElement('style'); s.id = 'bdcss'; s.textContent = `
    .bd { display:flex; flex-direction:column; gap:22px; } .bd .m { display:flex; gap:8px; align-items:flex-end; } .bd .m.me { flex-direction:row-reverse; }
    .bd .b { position:relative; max-width:min(76%, 340px); min-width:130px; padding:11px 16px 13px; border-radius:24px 24px 24px 6px; color:${INK}; cursor:pointer; } .bd .m.me .b { border-radius:24px 24px 6px 24px; background:${V('c5', '#ffc23d')} !important; color:${V('on5', '#3a2600')}; }
    .bd .b.r { padding-bottom:19px; } .bd .w { display:block; font-size:12.5px; font-weight:700; opacity:.75; } .bd .t { display:block; font:700 21px/1.3 Lora, Georgia, serif; overflow-wrap:anywhere; } .bd .e { display:block; font-size:13.5px; opacity:.8; }
    .bd .m .b.en { background:${V('bg', '#f3efe8')} !important; border:2px dashed ${LINE}; color:${MUTED}; } .bd .b.en .t { font:500 15.5px/1.4 ${V('hfont', 'system-ui')}; }
    .bd .rx { position:absolute; right:12px; bottom:-13px; display:flex; gap:7px; align-items:center; padding:3px 9px; border-radius:14px; background:${PANEL}; border:2px solid ${LINE}; color:${INK}; font-size:12.5px; font-weight:700; } .bd .rx span { display:flex; align-items:center; gap:3px; }
    .bd .hb { align-self:center; flex:none; width:44px; height:44px; min-width:0; min-height:0; padding:0; border:0; border-radius:50%; background:transparent; box-shadow:none; display:flex; align-items:center; justify-content:center; filter:grayscale(1); opacity:.45; } .bd .hb.on { filter:none; opacity:1; } .bd .hb.pop svg { animation:bdpop .35s; } @keyframes bdpop { 50% { transform:scale(1.35); } } @media (prefers-reduced-motion: reduce) { .bd .hb.pop svg { animation:none; } }
    .bd .day { text-align:center; font-size:13px; font-weight:700; color:${MUTED}; margin-bottom:-8px; } .bd .tw { cursor:pointer; } .bd .try { margin-top:8px; min-height:44px; border:0; border-radius:22px; padding:0 16px; background:${V('c3', '#1a6fa8')}; color:#fff; font-weight:700; font-size:13.5px; }`;
    document.head.appendChild(s); }
  const names = () => WL.familyNames();
  const tint = n => TINT[Math.max(0, names().indexOf(n)) % TINT.length];
  const avatar = (n, s = 40) => WL.avatarHTML(n, s);
  const dayName = t => { const k = WL.day(new Date(t)), y = new Date(); y.setDate(y.getDate() - 1); return k === WL.day() ? 'Today' : k === WL.day(y) ? 'Yesterday' : new Date(t).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }); };
  function html(me, o = {}) {
    const all = messages(), list = o.limit ? all.slice(-o.limit) : all; let last = '';
    if (!all.length) return `<div class="bd"><p style="text-align:center; color:${MUTED}; margin:14px 0">Nothing here yet. Send the first one!</p></div>`;
    return `<div class="bd">${all.length > list.length ? `<button class="pillb" data-older style="align-self:center">Earlier messages</button>` : ''}${list.map(m => {
      const d = dayName(m.at), sep = d !== last ? `<div class="day">${esc(d)}</div>` : ''; last = d;
      const mine = m.by === me, rx = Object.entries(m.rx).filter(([, s]) => s.size), star = m.star, tm = new Date(m.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      const body = m.st ? `<span role="img" aria-label="${esc(STICK[m.st]?.[3] || 'sticker')} sticker" style="display:block; padding:4px 0">${sticker(m.st, 84)}</span>` : m.lang === 'en' ? `<span class="t">${esc(m.text)}</span>${o.kid ? '' : `<button class="try" data-try="${esc(m.id)}">Try it in Hadzia</button>`}` : `<span class="t">${WL.tappable(m.text)}</span>${m.en ? `<span class="e">${esc(m.en)}</span>` : ''}`;
      return `${sep}<div class="m ${mine ? 'me' : ''}">${avatar(m.by)}<div class="b ${rx.length || star ? 'r' : ''} ${m.lang === 'en' && !m.st ? 'en' : ''}" data-msg="${esc(m.id)}" style="background:${tint(m.by)}"><span class="w">${esc(m.by)} · ${tm}${m.edited ? ' · edited' : ''}</span>${body}${rx.length || star ? `<span class="rx">${star ? `<span>${starIc(16)}from ${esc(star)}</span>` : ''}${rx.map(([r, s]) => `<span title="${esc([...s].join(', '))}">${sticker(r, 16)}${s.size > 1 ? s.size : ''}</span>`).join('')}</span>` : ''}</div>${mine ? '' : `<button class="hb ${m.rx.heart?.has(me) ? 'on' : ''}" data-heart="${esc(m.id)}" aria-label="Heart" aria-pressed="${!!m.rx.heart?.has(me)}">${sticker('heart', 26)}</button>`}</div>`; }).join('')}</div>`;
  }

  // tap a message: react, see it word by word, edit or delete
  function menu(id, me, o = {}) {
    const m = messages().find(x => x.id === id); if (!m) return; document.getElementById('bdmenu')?.remove();
    const mine = m.by === me, adm = isAdmin(me) && !o.kid, d = document.createElement('div'); d.id = 'bdmenu'; d.setAttribute('role', 'dialog');
    d.style.cssText = 'position:fixed; inset:0; z-index:65; background:#1e1b3a99; display:flex; align-items:flex-end; justify-content:center';
    const on = r => m.rx[r]?.has(me), B = (a, t, st = '') => `<button ${a} style="min-height:48px; padding:0 18px; border:0; border-radius:24px; font-weight:700; font-size:15px; background:${V('s2', '#e6e3ff')}; color:${INK}; box-shadow:none; ${st}">${t}</button>`;
    const gl = m.st || m.lang === 'en' ? '' : `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:14px">${gloss(m.text).map(x => `<span style="display:flex; flex-direction:column; align-items:center; border-radius:12px; padding:6px 11px; background:${V('bg', '#fff7ec')}"><b style="font-size:16px">${esc(x.w)}</b><small style="color:${MUTED}; font-size:12.5px">${esc(x.g)}</small></span>`).join('')}</div>`;
    d.innerHTML = `<div style="width:100%; max-width:560px; max-height:86vh; overflow:auto; background:${PANEL}; color:${INK}; border-radius:32px 32px 0 0; padding:20px 18px calc(22px + env(safe-area-inset-bottom)); box-sizing:border-box">
      <div style="display:flex; justify-content:space-between; gap:6px">${REACT.map(r => `<button data-r="${r}" aria-label="${STICK[r][3]}" aria-pressed="${!!on(r)}" style="flex:1; max-width:60px; height:56px; border-radius:20px; padding:0; min-width:0; display:flex; align-items:center; justify-content:center; box-shadow:none; border:3px solid ${on(r) ? V('accent', '#4b3fc7') : 'transparent'}; background:${V('bg', '#fff7ec')}">${sticker(r, 34)}</button>`).join('')}
      ${adm ? `<button data-r="star" aria-label="Star: keeps the message" aria-pressed="${!!m.star}" style="flex:1; max-width:60px; height:56px; border-radius:20px; padding:0; min-width:0; display:flex; align-items:center; justify-content:center; box-shadow:none; border:3px solid ${m.star ? '#d48c00' : 'transparent'}; background:${V('s5', '#fff0c2')}">${starIc(34)}</button>` : ''}</div>${gl}
      <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:16px">${mine && !m.st && !o.kid ? B('data-e', 'Edit') : ''}${mine || adm ? B('data-d', 'Delete', `color:${V('bad', '#c0392b')}`) : ''}<span style="flex:1"></span>${B('data-x', 'Close')}</div></div>`;
    document.body.appendChild(d);
    d.onclick = e => { if (e.target === d || e.target.closest('[data-x]')) return d.remove();
      const r = e.target.closest('[data-r]'); if (r) { const k = r.dataset.r; write(me, { k: 'rx', id, r: k, on: k === 'star' ? !m.star : !on(k) }); return d.remove(); }
      if (e.target.closest('[data-e]')) { d.remove(); return o.onEdit?.(m); }
      if (e.target.closest('[data-d]')) { if (confirm('Delete this message for everyone?')) write(me, { k: 'del', id }); d.remove(); } };
  }
  // clicks inside a board: a word shows its meaning, the rest of the bubble opens the menu
  let lastTap = {};
  function bind(el, me, o = {}) { el.addEventListener('click', e => {
    const w = e.target.closest('.bd .tw'); if (w) { e.stopPropagation(); return WL.wordSheet(w.dataset.w); }
    const t = e.target.closest('[data-try]'); if (t) { const m = messages().find(x => x.id === t.dataset.try); sessionStorage.setItem('wl.write.en', m?.text || ''); location.href = 'grammar.html#write'; return; }
    if (e.target.closest('[data-older]')) return o.onOlder?.();
    const who = typeof me === 'function' ? me() : me, heart = id => { const m = messages().find(x => x.id === id); if (!m || m.by === who) return; write(who, { k: 'rx', id, r: 'heart', on: !m.rx.heart?.has(who) }); setTimeout(() => el.querySelector(`[data-heart="${CSS.escape(id)}"]`)?.classList.add('pop'), 60); };
    const h = e.target.closest('[data-heart]'); if (h) return heart(h.dataset.heart);
    const b = e.target.closest('.bd [data-msg]');
    if (b) { const now = Date.now(); if (b.dataset.msg === lastTap.id && now - lastTap.t < 330) { clearTimeout(lastTap.tm); lastTap = {}; return heart(b.dataset.msg); }   // double-tap = heart
      const id = b.dataset.msg; clearTimeout(lastTap.tm); lastTap = { id, t: now, tm: setTimeout(() => { lastTap = {}; menu(id, who, o); }, 300) }; return; } }); }
  const opened = () => { const t = String(Date.now()); localStorage.setItem('talo.board.opened', t); localStorage.setItem('talo.board.told', t); if (store.get('wl.board.new', 0)) { store.set('wl.board.new', 0); document.dispatchEvent(new CustomEvent('wl:badge')); } };

  // ---------- 🌤 moments ----------
  const SLOTS = [['early', 'early', 'Mūči · early morning', 5, ['miroto', 'kluhem to?', 'madzašta!']], ['morning', 'morning', 'Unval · morning work', 8, ['vežešta ze pjas!', 'šta vo hi', 'ādzušta!', 'miroši to an jōva']],
    ['pause', 'pause', 'Jōva · the pause', 12, ['šta maği hi', 'venšta maği tse ro!', 'ğa pelda?', 'frūtsu!', 'hifošta ze cimu!']], ['after', 'after', 'Unvol · afternoon work', 14, ['a to nëtsu!', 'kluhemka žurne da twa?', 'miroši to an ofra']],
    ['evening', 'evening', 'Ofra · evening', 18, ['kluhemka žurne da twa?', 'sozunšta!', 'šta maği hi', 'klusašta!']], ['bed', 'evening', 'Ofra · bedtime', 20, ['anmūči', 'duršta ğal!', 'nōvinši ğal', 'dzirušta ze dagu!', 'vošta pa roği!']]];
  const slotNow = (d = new Date()) => { let h = d.getHours(); if (h < 5) h = 23; return [...SLOTS].reverse().find(s => h >= s[3]) || SLOTS[0]; };
  // the same phrase for the whole family in that part of that day
  function moment(d = new Date(), s = slotNow(d)) { const pool = s[4].map(line).filter(Boolean); if (!pool.length) return null; const n = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime() / 864e5), p = pool[n % pool.length]; return { slot: s, jo: cap(p.jo), en: tidy(p.en), part: s[1] }; }
  function momentHTML(m = moment()) {
    if (!m) return ''; const sun = m.slot[0] === 'bed' ? [70, 42, 15] : [70, 46, 19];
    return `<div class="moment">${A.scene(358, 190, { t: m.part, hz: .56, townx: .8, sun })}<div class="in"><span class="grow"><small class="k">${esc(m.slot[2])}</small><span class="t">${esc(m.jo)}</span><small>${esc(m.en)}</small></span>${playBtn(m.jo)}<button class="rnd f" data-mosend="${esc(m.jo)}" data-en="${esc(m.en)}" aria-label="Send to the family">${A.ic('send', 24, '#fff', '#8cc8ff')}</button></div></div>`;
  }
  const playBtn = jo => { const k = window.AUDIO ? AUDIO.phraseKey(jo) : ''; return k && AUDIO.has(k) ? `<button class="rnd" data-moplay="${esc(k)}" aria-label="Play">${A.ic('sound', 26, 'var(--c3)', 'var(--c5)')}</button>` : ''; };
  document.addEventListener('click', e => {
    const p = e.target.closest('[data-moplay]'); if (p) return AUDIO.play(p.dataset.moplay);
    const s = e.target.closest('[data-mosend]'); if (s) { if (WL.can && !WL.can('board')) return toast('🔒 The family board isn’t open for you yet'); post(WL.me(), s.dataset.mosend, { en: s.dataset.en }); toast('Sent to the family board', 'talk.html'); }
  });

  window.BOARD = { messages, post, write, html, menu, bind, quick, lang, gloss, opened, sticker, STICK, isAdmin, moment, momentHTML, playBtn, SLOTS, slotNow, KEY };
})();
