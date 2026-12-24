/* The study screens (v2.6.0): one frame for lessons, cards, quizzes, Listen and grammar practice.
 *   STUDY.on(kind, {label, prog, title, icon, exit, hero, petals}) → puts the walk up the hill on top and colours the page; returns the little heading for #app
 *     kind: idea (yellow) · see (blue) · quiz (purple) · say (red) · build (green) · card · cover · done
 *     prog 0–1 = how far up the hill; exit = a link or a function for ✕; hero = 'scene' | 'me' (cover and end screens)
 *   STUDY.sheet('ok' | 'near' | 'bad' | 'info', {title, html, fresh}) → the answer, sliding up from the bottom. Put id="next" on its button.
 *   STUDY.off() → back to an ordinary page. STUDY.roles(jo, en) → action / what / who for simple sentences, else null.
 * It only draws: marking, points and saving stay in each page.
 */
(function () {
  'use strict';
  const { $, esc } = WL, A = window.ART, D = document;
  const app = () => D.getElementById('app');
  const moving = () => WL.motion?.() !== 'off' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const n1 = x => Math.round(x * 10) / 10;

  // ---------- the path, as one smooth line from the shore to the town ----------
  const P = [[-6, 150], [70, 150], [120, 128], [170, 104], [230, 104], [262, 84], [300, 62]];
  const LINE = (() => { let d = `M${P[0]}`; for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], e = P[i + 2] || c;
    d += ` C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${c[0]} ${c[1]}`; } return d; })();
  function hill() {
    const p = A.palette(), H = 212;
    return `<svg aria-hidden="true" viewBox="0 0 390 ${H}" style="position:absolute; inset:0; width:100%; height:100%; display:block; overflow:visible"><defs><linearGradient id="stsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky1}"/><stop offset="1" stop-color="${p.sky2}"/></linearGradient></defs>
      <rect x="-900" width="2190" height="${H}" fill="url(#stsky)"/><circle cx="246" cy="34" r="25" fill="${p.sun}" opacity=".35"/><circle cx="246" cy="34" r="16" fill="${p.sun}"/>
      <rect x="-900" y="84" width="2190" height="${H}" fill="${p.sea}"/>${[0, 1, 2, 3].map(i => `<path d="M${6 + i * 22} ${92 + i * 5} h20" stroke="${p.sea2}" stroke-width="2.4" stroke-linecap="round"/>`).join('')}
      <path d="M86 85 Q150 52 214 64 Q290 34 390 52 H1290 V85Z" fill="${p.far}"/><path d="M-900 ${H} V146 Q-300 150 0 140 Q60 118 120 104 Q190 92 236 76 Q290 50 390 58 Q600 74 1290 60 V${H}Z" fill="${p.h1}"/><path d="M-900 ${H} V176 Q-300 160 0 168 Q90 170 160 138 Q250 124 300 96 Q340 80 390 86 Q620 112 1290 92 V${H}Z" fill="${p.h2}"/>
      ${A.town(322, 62, .62, p)}${A.cyp(372, 72, .6, p)}${A.tree(214, 92, .42, p)}${A.tree(58, 128, .5, p)}${A.tree(330, 118, .6, p)}${A.tree(240, 146, .62, p)}
      <path d="${LINE}" stroke="#0000001c" stroke-width="17" fill="none" stroke-linecap="round"/><path d="${LINE}" stroke="${p.stone}" stroke-width="13" fill="none" stroke-linecap="round"/>
      <path id="stdone" d="${LINE}" pathLength="1" stroke="var(--c5)" stroke-width="7" fill="none" stroke-dasharray="0 2"/></svg>`;
  }
  function petals(seed, n, cx, cy, r0, r1, up) {
    let s = seed, g = ''; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, C = ['#ffc23d', '#ff8a73', '#8cc8ff', '#b6d46a', '#d9a8ff', '#fff'];
    for (let i = 0; i < n; i++) { const a = up ? Math.PI * (1.02 + R() * .96) : R() * 6.283, r = r0 + R() * (r1 - r0);
      g += `<g transform="translate(${n1(cx + r * Math.cos(a))} ${n1(cy + r * .8 * Math.sin(a))}) rotate(${Math.round(R() * 360)}) scale(${n1(.5 + R() * .5)})"><path class="stpt" d="M0 -9 C8 -8 8 6 0 10 C-8 6 -8 -8 0 -9Z" fill="${C[i % 6]}"/></g>`; }
    return g;
  }

  const TAB = () => D.documentElement.classList.contains('tab'), WIDE = () => D.documentElement.classList.contains('wide'), w1 = () => parseFloat(D.documentElement.style.getPropertyValue('--tw')) || innerWidth;
  // ---------- the header ----------
  let cur = 0, raf = 0, exitTo = null;
  function place(t) {
    const l = $('#stdone'), me = $('#stme'); if (!l || !me) return; t = Math.max(.1, Math.min(1, t));
    l.setAttribute('stroke-dasharray', `${t} 2`);
    let pt; try { pt = l.getPointAtLength(l.getTotalLength() * t); } catch { return; }
    if (document.documentElement.classList.contains('tab')) { const s = l.ownerSVGElement.getBoundingClientRect(), q = me.parentNode.getBoundingClientRect(); if (q.height) { const dw = s.height * 390 / 212; me.style.left = (s.left - q.left + (s.width - dw) / 2 + pt.x / 390 * dw) / q.width * 100 + '%'; me.style.top = (s.top - q.top + (pt.y - 13) / 212 * s.height) / q.height * 100 + '%'; return; } }
    me.style.left = pt.x / 3.9 + '%'; me.style.top = D.body.classList.contains('talo') ? (pt.y - 49) / 1.32 + '%' : (pt.y - 15) / 2.12 + '%';
  }
  function walkTo(t) {
    cancelAnimationFrame(raf); t = Math.max(0, Math.min(1, t || 0)); const from = cur; cur = t;
    if (!moving() || Math.abs(from - t) < .002 || from > t) return place(t);
    const t0 = performance.now(), tick = now => { const k = Math.min(1, (now - t0) / 700), e = 1 - (1 - k) ** 3; place(from + (t - from) * e); if (k < 1) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick);
  }
  const X = () => A.ic('x', 22, 'currentColor');
  function on(kind, o = {}) {
    const B = D.body, hero = o.hero || '', mode = hero ? 'hero-' + hero : 'walk', key = `${mode}|${TAB() ? innerWidth : ''}|${B.classList.contains('talo')}|${A.part()}|${A.look()}|${A.dark()}`;
    closeSheet();
    for (const c of [...B.classList]) if (/^k-/.test(c)) B.classList.remove(c);
    B.classList.add('study', 'k-' + kind); B.classList.toggle('sthero', !!hero);
    let w = $('#stwalk');
    if (!w || w.dataset.frame !== key || hero) {
      w?.remove(); w = D.createElement('div'); w.id = 'stwalk'; w.dataset.frame = key; w.className = hero;
      w.style.setProperty('--sky', A.palette().sky1);
      w.innerHTML = `<div class="in">${hero ? A.scene(...(TAB() ? [Math.round(w1() / 1.2), WIDE() ? 217 : 317] : [390, hero === 'me' ? 330 : 300]), { hz: .52, townx: hero === 'me' ? .8 : .7, sun: hero === 'me' ? null : TAB() ? [150, 84, 26] : [110, 92, 28] }) : hill()}
        ${hero === 'me' ? `<svg aria-hidden="true" viewBox="0 0 390 330" style="position:absolute; inset:0; width:100%; height:100%; overflow:visible">${petals(9, 30, 195, 110, 70, 190)}</svg><div class="stpop" style="position:absolute; left:50%; top:${o.small ? 28 : 34}%; margin:-54px 0 0 -54px; border:6px solid #fff; border-radius:50%; display:flex">${WL.avatarHTML(WL.me(), 96)}</div>` : ''}
        ${hero ? '' : `<div id="stme">${WL.avatarHTML(WL.me(), 36)}</div>`}</div>
        <div class="sttop"><button class="stx" aria-label="Stop and go back">${X()}</button><span class="stlab" hidden></span></div>`;
      app().before(w); if (!hero) { const c = cur; cur = o.prog != null && c > o.prog ? o.prog : c; place(cur); }
    }
    exitTo = o.exit; w.querySelector('.stx').onclick = () => typeof exitTo === 'function' ? exitTo() : (location.href = exitTo || 'learn.html');
    const lab = w.querySelector('.stlab'); lab.hidden = !o.label; lab.innerHTML = o.label || '';
    if (!hero) walkTo(o.prog); else cur = 0;
    if (!hero) { const me = $('#stme'); me.setAttribute('role', 'img'); me.setAttribute('aria-label', `${Math.round((o.prog || 0) * 100)}% of the way up`); }
    return o.title ? `<div class="stkind"><span>${A.ic(o.icon || 'quiz', 28, 'currentColor', kind === 'idea' ? '#fff' : '#ffd66b', 'var(--pb)')}</span><b>${o.title}</b></div>` : '';
  }
  addEventListener('resize', () => setTimeout(() => { if ($('#stme')) place(cur); }, 160));
  function off() { closeSheet(); cancelAnimationFrame(raf); cur = 0; $('#stwalk')?.remove(); const B = D.body; for (const c of [...B.classList]) if (/^(k-|study$|sthero$|talo$)/.test(c)) B.classList.remove(c); }

  // ---------- the answer sheet ----------
  function closeSheet() { $('#stfb')?.remove(); const a = app(); if (a) a.style.paddingBottom = ''; }
  function sheet(level, o = {}) {
    closeSheet(); const ok = level === 'ok' || level === 'near', d = D.createElement('div'); d.id = 'stfb'; d.className = `${ok ? 'ok' : 'bad'} ${o.fresh === false ? '' : 'fresh'}`; d.setAttribute('role', 'status');
    d.innerHTML = `${ok ? `<svg aria-hidden="true" viewBox="0 0 390 130" class="stpe">${petals(5 + Math.floor(Math.random() * 900), 22, 195, 128, 70, 165, 1)}</svg><span class="badge ${o.fresh === false ? '' : 'stpop'}">${A.ic('check', 62, 'var(--on5)')}</span>` : ''}<div class="tt">${o.title || ''}</div><div class="bd">${o.html || ''}</div>`;
    D.body.appendChild(d);
    const h = d.offsetHeight, a = app(); a.style.paddingBottom = h + 24 + 'px';
    const el = o.keep && typeof o.keep === 'string' ? $(o.keep) : o.keep;   // what they picked stays in sight above the sheet
    if (el) { const over = el.getBoundingClientRect().bottom - (innerHeight - h - (ok ? 54 : 12)); if (over > 0) window.scrollBy({ top: over, behavior: moving() ? 'smooth' : 'auto' }); }
    d.querySelector('#next, [data-next]')?.focus({ preventScroll: true });
    return d;
  }

  // ---------- action · what · who ----------
  // only when it's certain: verb first, then one or two plain nouns / people. Anything longer stays in one colour.
  const CAP = { v: 'action', o: 'what', s: 'who' };
  function roles(jo, en) {
    const t = String(jo || '').replace(/[.]$/, '').trim(); if (!t || /[!?,;:—"“/()]/.test(t)) return null;
    const T = t.split(/\s+/); if (T.length < 2 || T.length > 3) return null;
    const E = T.map(x => { const b = WL.analyze(x).best; return b ? { b, e: b.parts.find(q => q.type === 'root')?.entry } : null; }); if (E.some(x => !x?.e)) return null;
    const pos = i => (E[i].e.pos || '').toLowerCase().trim();
    if (!/^verb/.test(pos(0)) || !E.slice(1).every((_, i) => /^(noun|pronoun)/.test(pos(i + 1)))) return null;
    if (T.length === 3) return T.map((w, i) => ({ w, r: 'vos'[i] }));
    const e = String(en || '').trim(); if (/^\(/.test(e)) return [{ w: T[0], r: 'v' }, { w: T[1], r: 'o' }];
    return null;
  }
  const chips = R => `<div class="strole">${R.map(x => `<span><b class="r${x.r}">${esc(x.w)}</b><small>${CAP[x.r]}</small></span>`).join('')}</div>`;

  // ---------- an example sentence for a word, from the lessons up to this week (short ones first) ----------
  let EX = null;
  function example(w) {
    if (!w?.id || !window.LESSONS || !WL.words().length) return null;
    if (!EX) { EX = new Map(); const cw = window.ROAD?.week?.() ?? 99;
      for (const wk of LESSONS.load()) if (wk.n <= cw) for (const ls of wk.lessons) for (const st of ls.steps || []) if (st.t === 'see') for (const it of st.items) {
        const T = WL.tokensOf(it.jo); if (T.length < 2 || T.length > 6 || !it.en) continue;
        for (const t of T) { const r = WL.rootOf(t); if (!r) continue; const x = EX.get(r.id); if (!x || T.length < x.n && T.length > 2 || x.n < 3 && T.length > x.n) EX.set(r.id, { jo: it.jo, en: it.en, n: T.length }); } } }
    return EX.get(w.id) || null;
  }
  D.addEventListener('wl:words', () => { EX = null; }); D.addEventListener('wl:lessons', () => { EX = null; });

  // ---------- pieces ----------
  const stats = L => `<div class="ststats">${L.filter(Boolean).map(([n, t, k]) => `<div style="background:var(--c${k})${k === 5 ? '; color:var(--on5)' : ''}"><b>${n}</b><span>${t}</span></div>`).join('')}</div>`;
  const rows = (head, L) => L.length ? `<div class="strows"><b>${head}</b>${L.map(([a, b]) => `<div><span class="lo">${a}</span><span>${b}</span></div>`).join('')}</div>` : '';
  const note = (icon, t, s, extra = '') => `<div class="stnote">${A.ic(icon, 34, 'var(--c3)', 'var(--c5d)')}<span class="grow"><b>${t}</b><small>${s}</small></span>${extra}</div>`;
  const head = (h, s) => `<div class="sthead"><h1>${h}</h1>${s ? `<p>${s}</p>` : ''}</div>`;
  window.STUDY = { on, off, sheet, closeSheet, roles, chips, example, stats, rows, note, head, moving, active: () => D.body.classList.contains('study') };
})();
