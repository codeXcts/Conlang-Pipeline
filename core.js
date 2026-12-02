/* Shared engine for the Family Language offline tools.
 * Every page loads this. The word list lives in localStorage under the same key the
 * Lookup page (index.html) uses, so importing once anywhere feeds every tool.
 * Grammar rules (endings, irregulars) are in RULES below. Edit them there when the grammar changes.
 */
(function () {
  'use strict';
  const KEY = 'wordlookup.v1';
  const STAR_KEY = 'wordlookup.stars.v1';

  // ---------- storage ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); const x = v ? JSON.parse(v) : null; return x ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
  };

  // ---------- kids-only device mode ----------
  // on a kid's device the app stays in 🎈 Kids; a grown-up unlocks everything for 15 minutes with the times-table question
  const KM = 'wl.kidsmode', KM_UNTIL = 'wl.kidsmode.until', GROWN_MIN = 15;
  const kidsMode = () => !!store.get(KM, false);
  const kidsLocked = () => kidsMode() && Date.now() > (+sessionStorage.getItem(KM_UNTIL) || 0);
  const KIDS_PAGE = /\/games\.html$/;
  if (kidsLocked() && !KIDS_PAGE.test(location.pathname)) location.replace('games.html');
  if (kidsMode() && !KIDS_PAGE.test(location.pathname)) setInterval(() => { if (kidsLocked()) location.replace('games.html'); }, 20000);

  // ---------- text helpers ----------
  const VOWELS = 'aeiouëāēīōūąęįų';
  const SILENT = /[ąęįųçş]/g;           // phonology §4b silent letters
  const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const soundKey = s => fold(s.toLowerCase().replace(SILENT, ''));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
  const isVowel = ch => VOWELS.includes(ch);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // ---------- parsing (same formats as the Lookup page) ----------
  function splitWordIpa(s) {
    const m = s.match(/^(.*?)\s*\/([^/]*)\/\s*$/);
    return m ? { word: m[1].trim(), ipa: m[2].trim() } : { word: s.trim(), ipa: '' };
  }
  function parseCSVLine(line, sep) {
    const out = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) { if (c === '"' && line[i+1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
      else if (c === '"') q = true;
      else if (c === sep) { out.push(cur); cur = ''; }
      else cur += c;
    }
    out.push(cur);
    return out.map(s => s.trim());
  }
  const HEAD = {
    id: ['word id', 'id', 'wid'], word: ['word', 'conlang', 'lemma', 'headword', 'spelling'],
    ipa: ['ipa', 'pronunciation', 'pron'], pos: ['part of speech', 'pos', 'class', 'type'],
    meaning: ['meaning', 'gloss', 'definition', 'english', 'translation']
  };
  function mapHeader(cells) {
    const low = cells.map(c => c.toLowerCase().trim()); const idx = {};
    for (const [k, names] of Object.entries(HEAD)) { const i = low.findIndex(c => names.includes(c)); if (i >= 0) idx[k] = i; }
    return idx.word !== undefined ? idx : null;
  }
  function rowsToWords(rows) {
    if (!rows.length) return [];
    let idx = mapHeader(rows[0]), body = rows;
    if (idx) body = rows.slice(1);
    else if (rows[0].length >= 4) idx = { id: 0, word: 1, pos: 2, meaning: 3 };
    else if (rows[0].length === 3) idx = { word: 0, pos: 1, meaning: 2 };
    else idx = { word: 0, meaning: 1 };
    const words = [];
    body.forEach((r, n) => {
      const get = k => idx[k] !== undefined ? (r[idx[k]] || '').trim() : '';
      let { word, ipa } = splitWordIpa(get('word'));
      if (!ipa) ipa = get('ipa').replace(/^\/|\/$/g, '');
      if (!word || /^-+$/.test(word)) return;
      words.push({ id: get('id') || ('r' + (n + 1)), word, ipa, pos: get('pos'), meaning: get('meaning') });
    });
    return words;
  }
  function parseWordList(text) {
    text = text.replace(/^﻿/, '').trim();
    if (!text) return [];
    if (/^[\[{]/.test(text)) {
      const data = JSON.parse(text);
      const arr = Array.isArray(data) ? data : (data.words || data.entries || []);
      return arr.map((o, n) => {
        const g = (...ks) => { for (const k of ks) if (o[k] != null) return String(o[k]); return ''; };
        let { word, ipa } = splitWordIpa(g('word', 'conlang', 'lemma', 'headword'));
        ipa = ipa || g('ipa', 'pronunciation').replace(/^\/|\/$/g, '');
        return { id: g('id', 'wordId', 'word_id') || ('r' + (n + 1)), word, ipa,
          pos: g('pos', 'partOfSpeech', 'part_of_speech', 'class'), meaning: g('meaning', 'gloss', 'definition', 'english') };
      }).filter(w => w.word);
    }
    // markdown tables (lexicon files) -> strip leading/trailing pipes
    const lines = text.split(/\r?\n/).map(l => l.trim())
      .filter(l => l && !l.startsWith('#') && !/^\|?\s*-{2,}/.test(l))
      .map(l => l.replace(/^\|\s*/, '').replace(/\s*\|$/, ''));
    const sample = lines.slice(0, 5).join('\n');
    let sep = '|';
    if (!sample.includes('|')) sep = sample.includes('\t') ? '\t' : ',';
    const rows = lines.filter(l => sep !== '|' || l.includes('|'))
      .map(l => sep === '|' ? l.split('|').map(s => s.trim()) : parseCSVLine(l, sep));
    return rowsToWords(rows);
  }

  // ---------- library ----------
  let lib = store.get(KEY, { name: '', words: [], importedAt: null });
  const byKey = new Map();   // folded spelling -> [entries]
  const bySound = new Map(); // spelling without silent letters -> [entries]
  function push(map, k, w) { if (!k) return; const a = map.get(k); a ? a.push(w) : map.set(k, [w]); }
  function reindex() {
    byKey.clear(); bySound.clear();
    for (const w of lib.words) { push(byKey, fold(w.word), w); push(bySound, soundKey(w.word), w); }
  }
  reindex();
  // ---------- what changed in the word list (for the "New words" badge) ----------
  // wl.changes = { since, added: {id: entry}, changed: {id: {from, to}}, removed: {id: entry} }, kept until marked seen.
  const CHG = 'wl.changes';
  const slim = w => ({ word: w.word, meaning: w.meaning || '', pos: w.pos || '' });
  function recordChanges(before, after) {
    if (!before || !before.length) return;                    // first import: nothing is "new"
    const c = store.get(CHG, null) || { since: new Date().toISOString(), added: {}, changed: {}, removed: {} };
    const old = new Map(before.map(w => [w.id, w])), now = new Map(after.map(w => [w.id, w]));
    for (const [id, w] of now) {
      const o = old.get(id);
      if (!o) { if (w.meaning) { c.added[id] = slim(w); delete c.removed[id]; } continue; }
      if (!o.meaning && w.meaning) { c.added[id] = slim(w); delete c.changed[id]; continue; }   // got a meaning = new to learn
      if (o.word !== w.word || (o.meaning || '') !== (w.meaning || '')) {
        if (c.added[id]) { c.added[id] = slim(w); continue; }
        const from = c.changed[id]?.from || slim(o);
        if (from.word === w.word && from.meaning === (w.meaning || '')) delete c.changed[id];
        else c.changed[id] = { from, to: slim(w) };
      }
    }
    for (const [id, o] of old) if (!now.has(id) && o.meaning) {
      if (c.added[id]) delete c.added[id]; else c.removed[id] = slim(o);
      delete c.changed[id];
    }
    const n = Object.keys(c.added).length + Object.keys(c.changed).length + Object.keys(c.removed).length;
    store.set(CHG, n ? c : null);
  }
  const changes = () => store.get(CHG, null);
  const markChangesSeen = () => { store.set(CHG, null); document.querySelectorAll('.newdot').forEach(d => d.remove()); };

  function setWords(words, mode, name) {
    const before = lib.words;
    if (mode === 'merge' && lib.words.length) {
      const map = new Map(lib.words.map(w => [w.id, w]));
      for (const w of words) {
        const old = map.get(w.id);
        map.set(w.id, old ? { ...old, ...Object.fromEntries(Object.entries(w).filter(([, v]) => v)) } : w);
      }
      lib.words = [...map.values()];
    } else lib.words = words;
    if (name) lib.name = name;
    lib.importedAt = new Date().toISOString();
    recordChanges(before, lib.words);
    const clean = { ...lib, words: lib.words.map(({ id, word, ipa, pos, meaning }) => ({ id, word, ipa, pos, meaning })) };
    if (!store.set(KEY, clean)) toast('Could not save. The list will reset on reload.');
    reindex();
    document.dispatchEvent(new CustomEvent('wl:words'));
  }
  const words = () => lib.words;
  const defined = () => lib.words.filter(w => w.meaning);
  function find(form) {
    const f = fold(form);
    return byKey.get(f) || bySound.get(soundKey(form)) || [];
  }

  // ---------- stars (shared with Lookup) ----------
  const stars = new Set(store.get(STAR_KEY, []));
  function toggleStar(id) { stars.has(id) ? stars.delete(id) : stars.add(id); store.set(STAR_KEY, [...stars]); return stars.has(id); }

  // ---------- grammar rules (canon/grammar.md, as of 2026-11-17) ----------
  const RULES = {
    // ending: { forms: [after-consonant, after-vowel] or single, tag, label, kind }
    suffixes: [
      { id: 'past', forms: ['ka'], tag: 'PST', label: 'past (-ka)', kind: 'tense' },
      { id: 'fut', forms: ['ši'], tag: 'FUT', label: 'future (-ši)', kind: 'tense', sDrop: true },
      { id: 'would', forms: ['kaši'], tag: 'WOULD', label: 'would (-kaši)', kind: 'tense' },
      { id: 'cmd', forms: ['šta'], tag: 'CMD', label: 'command (-šta)', kind: 'tense', sDrop: true },
      { id: 'noun', forms: ['al', 'la'], tag: 'NOUN', label: 'noun / quality (-al/-la)', kind: 'derive' },
      { id: 'desc', forms: ['on', 'na'], tag: 'DESC', label: 'describer (-on/-na)', kind: 'derive' },
      { id: 'dim', forms: ['be'], tag: 'DIM', label: 'small / dear (-be)', kind: 'derive' },
      { id: 'doer', forms: ['il', 'li'], tag: 'DOER', label: 'doer (-il/-li)', kind: 'derive' },
      { id: 'place', forms: ['el', 'so'], tag: 'PLACE', label: 'place (-el/-so)', kind: 'derive', frozen: true },
      { id: 'tool', forms: ['es', 'se'], tag: 'TOOL', label: 'tool (-es/-se)', kind: 'derive', frozen: true },
      // family possession: the pronoun joins onto a family word (grammar §4)
      { id: 'my', forms: ['sa'], tag: 'my', label: 'my (family)', kind: 'family' },
      { id: 'your', forms: ['to'], tag: 'your', label: 'your (family)', kind: 'family' },
      { id: 'his', forms: ['ža'], tag: 'his/her', label: 'his/her (family)', kind: 'family' },
      { id: 'ourI', forms: ['hi'], tag: 'our.incl', label: 'our, incl. you (family)', kind: 'family' },
      { id: 'ourX', forms: ['ro'], tag: 'our.excl', label: 'our, not you (family)', kind: 'family' },
      { id: 'yall', forms: ['tros'], tag: "y'all's", label: "you all's (family)", kind: 'family' },
      { id: 'their', forms: ['dzu'], tag: 'their', label: 'their (family)', kind: 'family' },
    ],
    prefixes: [
      { id: 'opp', forms: ['ul'], tag: 'OPP', label: 'opposite (ul-)' },
      { id: 'again', forms: ['mo', 'om'], tag: 'AGAIN', label: 'again (mo-/om-)' }, // mo- before consonant or ç, om- before vowel
    ],
    // whole-word irregulars (grammar §5)
    irregular: {
      e: { root: 'a', tags: ['PST'], gloss: 'was' },
      zla: { root: 'vo', tags: ['PST'], gloss: 'went' },
      zlaši: { root: 'vo', tags: ['WOULD'], gloss: 'would go' },
      eši: { root: 'a', tags: ['WOULD'], gloss: 'would be' },
      can: { root: 'hem', tags: [], gloss: 'better' },
      cam: { root: 'hem', tags: [], gloss: 'best' },
      abu: { root: 'fube', tags: ['PL'], gloss: 'children' },
    },
    // build-side irregular joins: root + suffix id -> form
    irregularJoin: { 'vo+past': 'zla', 'a+past': 'e', 'vo+would': 'zlaši', 'a+would': 'eši', 'fube+pl': 'abu' },
    // s-verbs: lose s and lengthen the vowel before any ending (mōka, dōši, gūka, clūšta)
    sVerbs: { mos: 'mō', dos: 'dō', gus: 'gū', clus: 'clū' },
  };
  // map lengthened stems back
  const sVerbStem = Object.fromEntries(Object.entries(RULES.sVerbs).map(([k, v]) => [v, k]));

  // ---------- word analysis (reading direction) ----------
  const famWord = w => /family/i.test(w.pos);
  function lexHits(form) {
    if (sVerbStem[form]) return find(sVerbStem[form]).map(e => ({ entry: e, note: 's-verb' }));
    return find(form).map(e => ({ entry: e }));
  }
  function analyzeCore(form, depth) {
    const out = [];
    const irr = RULES.irregular[fold(form)] || RULES.irregular[form];
    if (irr) {
      const e = find(irr.root)[0];
      out.push({ parts: [{ form, type: 'root', entry: e, gloss: irr.gloss }], tags: irr.tags, irregular: true, cost: 0 });
    }
    for (const h of lexHits(form)) out.push({ parts: [{ form, type: 'root', entry: h.entry }], tags: [], cost: 0 });
    if (depth >= 3 || form.length < 3) return out;
    // suffixes, longest first
    const sufs = RULES.suffixes.flatMap(s => s.forms.map(f => ({ s, f }))).sort((a, b) => b.f.length - a.f.length);
    for (const { s, f } of sufs) {
      if (!form.endsWith(f) || form.length - f.length < 1) continue;
      const stem = form.slice(0, -f.length);
      const stems = [stem];
      if (s.sDrop) stems.push(stem + 's', stem + 'š', stem + 'ş');
      for (const st of stems) {
        for (const sub of analyzeCore(st, depth + 1)) {
          const root = sub.parts[0].entry;
          if (s.kind === 'family' && !(root && famWord(root) && sub.parts.length === 1)) continue;
          const parts = sub.parts.map((p, i) => i === sub.parts.length - 1 && st !== stem ? { ...p, form: stem, restored: st } : p);
          out.push({ parts: [...parts, { form: f, type: 'suffix', rule: s }], tags: [...sub.tags, s.tag],
            cost: sub.cost + (s.kind === 'family' ? 1 : 2) + (st !== stem ? 0.5 : 0) + (s.frozen ? 1 : 0), irregular: sub.irregular });
        }
      }
    }
    for (const p of RULES.prefixes) for (const f of p.forms) {
      if (!form.startsWith(f) || form.length - f.length < 2) continue;
      for (const sub of analyzeCore(form.slice(f.length), depth + 1)) {
        out.push({ parts: [{ form: f, type: 'prefix', rule: p }, ...sub.parts], tags: [p.tag, ...sub.tags], cost: sub.cost + 2.5 });
      }
    }
    return out;
  }
  // Main entry: returns { token, clean, liaison, best, all }
  function analyze(token) {
    let t = token.toLowerCase().replace(/[’`]/g, "'");
    let liaison = '';
    const lm = t.match(/^([a-zš])'(.+)$/);       // d'an, l'uliva, r'e
    if (lm) { liaison = lm[1]; t = lm[2]; }
    t = t.replace(/^'+|'+$/g, '');
    const all = analyzeCore(t, 0);
    all.sort((a, b) => a.cost - b.cost || (b.parts.find(p => p.type === 'root')?.entry?.meaning ? 1 : 0) - (a.parts.find(p => p.type === 'root')?.entry?.meaning ? 1 : 0));
    // dedupe by breakdown
    const seen = new Set(), uniq = [];
    for (const a of all) { const k = a.parts.map(p => p.form + ':' + (p.entry?.id || p.rule?.id || '')).join('|'); if (!seen.has(k)) { seen.add(k); uniq.push(a); } }
    // last resort: a two-root compound (blerčavi = bler + čavi, luculogrol = lucu + l + ogrol)
    if (!uniq.length && t.length >= 5) {
      for (let i = 2; i <= t.length - 2; i++) {
        const a = t.slice(0, i); let b = t.slice(i), link = '';
        const A = find(a)[0];
        if (!A) continue;
        let B = find(b)[0];
        if (!B && b[0] === 'l' && b.length > 2) { B = find(b.slice(1))[0]; if (B) { link = 'l'; b = b.slice(1); } }
        if (B) uniq.push({ parts: [{ form: a, type: 'root', entry: A }, ...(link ? [{ form: 'l', type: 'suffix', rule: { tag: 'LINK', label: 'linking l between two vowels' } }] : []),
          { form: b, type: 'root', entry: B }], tags: [], cost: 6, compound: true });
      }
    }
    return { token, clean: t, liaison, best: uniq[0] || null, all: uniq.slice(0, 5) };
  }
  // Short English gloss for an analysis: "go-PST", "dad-my"
  function shortMeaning(m) {
    if (!m) return '';
    let s = m.split(/[;,(]/)[0].trim().replace(/^to /, '');
    return s.length > 18 ? s.slice(0, 17) + '…' : s;
  }
  function glossOf(a) {
    if (!a) return '?';
    const rg = p => (p.gloss || (p.entry ? shortMeaning(p.entry.meaning) || '(no meaning)' : '?')).replace(/\s+/g, '.');
    return a.parts.filter(p => p.rule?.tag !== 'LINK').map(p => p.type === 'root' ? rg(p) : p.rule.tag).join('-');
  }
  function rootEntry(a) { return a?.parts.find(p => p.type === 'root')?.entry || null; }

  // ---------- word building (writing direction) ----------
  function variantFor(rule, stem) {
    if (rule.forms.length === 1) return rule.forms[0];
    const last = stem[stem.length - 1];
    if (rule.id === 'again') return (isVowel(stem[0]) && stem[0] !== 'ç') ? rule.forms[1] : rule.forms[0];
    return isVowel(last) ? rule.forms[1] : rule.forms[0];
  }
  // steps: [{type:'prefix'|'suffix', id}] applied in order; returns { form, notes[] }
  function build(rootWord, steps) {
    let form = rootWord, notes = [];
    let bare = true;
    for (const st of steps) {
      const rule = (st.type === 'prefix' ? RULES.prefixes : RULES.suffixes).find(r => r.id === st.id);
      if (!rule) continue;
      if (st.type === 'prefix') {
        const v = variantFor(rule, form);
        form = v + form;
        if (rule.id === 'again') notes.push(v === 'om' ? 'om- before a vowel' : 'mo- before a consonant or silent ç');
        continue;
      }
      const ij = bare && RULES.irregularJoin[form + '+' + rule.id];
      if (ij) { form = ij; notes.push('irregular: ' + ij); bare = false; continue; }
      let stem = form;
      if (bare && RULES.sVerbs[stem]) { stem = RULES.sVerbs[stem]; notes.push('s-verb: drops s, long vowel'); }
      else if (rule.sDrop && /[sšş]$/.test(stem)) { stem = stem.slice(0, -1); notes.push('final s/š drops before -' + rule.forms[0]); }
      const v = variantFor(rule, stem);
      if (rule.forms.length > 1) notes.push(`-${v} after a ${isVowel(stem[stem.length - 1]) ? 'vowel' : 'consonant'}`);
      if (/[ąęįų]$/.test(stem)) notes.push('silent letter is said again before an ending');
      if (rule.frozen) notes.push(rule.label.split(' (')[0] + ' ending is frozen: listed words only');
      form = stem + v;
      bare = false;
    }
    return { form, notes };
  }

  // ---------- text size (per device) ----------
  const TS = 'wl.textsize';
  const textSize = () => store.get(TS, 1) || 1;
  function applyTextSize() { const z = textSize(); document.documentElement.style.zoom = z === 1 ? '' : z; }
  function setTextSize(z) { store.set(TS, z); applyTextSize(); }
  applyTextSize();

  // ---------- light / dark (per device): auto follows the phone; light or dark overrides every page's dark-mode rules ----------
  const THEME = 'wl.theme';
  const theme = () => store.get(THEME, 'auto') || 'auto';
  const darkRules = [], scanned = new Set();
  function applyTheme() {
    const t = theme();
    for (const sh of document.styleSheets) {
      if (scanned.has(sh)) continue;
      let rules; try { rules = sh.cssRules; } catch { continue; }   // not loaded yet: try again on load
      scanned.add(sh);
      for (const r of rules || []) if (r instanceof CSSMediaRule && /prefers-color-scheme:\s*dark/.test(r.media.mediaText)) darkRules.push([r, r.media.mediaText]);
    }
    for (const [r, orig] of darkRules) r.media.mediaText = t === 'light' ? 'not all' : t === 'dark' ? 'all' : orig;
    document.documentElement.style.colorScheme = t === 'auto' ? '' : t;
  }
  function setTheme(t) { store.set(THEME, t); applyTheme(); }
  applyTheme();
  document.addEventListener('DOMContentLoaded', applyTheme);
  window.addEventListener('load', applyTheme);

  // ---------- word forms (paradigm), built only from the grammar rules ----------
  // tenses and "whose" forms are made by build(); words built from it are shown only if they're already in the list
  const isVerb = e => /verb/i.test(e?.pos || '') && !/adverb/i.test(e?.pos || '');
  const isFamily = e => /family/i.test(e?.pos || '');
  function inList(form) { const f = form.normalize('NFC').toLowerCase(); return words().find(w => w.word.normalize('NFC').toLowerCase() === f && w.meaning) || null; }
  function paradigm(e) {
    if (!e) return [];
    const g = shortMeaning(e.meaning || '') || e.word, groups = [];
    const row = (steps, label) => { const { form, notes } = build(e.word, steps); return { form, label, gloss: `${g} (${label})`, notes, entry: inList(form) }; };
    if (isVerb(e)) groups.push({ title: 'Tenses', rows: [{ form: e.word, label: 'now', gloss: g, notes: [], entry: e },
      row([{ type: 'suffix', id: 'past' }], 'past'), row([{ type: 'suffix', id: 'fut' }], 'future'),
      row([{ type: 'suffix', id: 'would' }], 'would'), row([{ type: 'suffix', id: 'cmd' }], 'command')] });
    if (isFamily(e)) groups.push({ title: 'Whose', rows: RULES.suffixes.filter(r => r.kind === 'family').map(r => row([{ type: 'suffix', id: r.id }], r.label.replace(' (family)', ''))) });
    const built = [...RULES.suffixes.filter(r => r.kind === 'derive').map(r => [{ type: 'suffix', id: r.id }, r]), ...RULES.prefixes.map(r => [{ type: 'prefix', id: r.id }, r])]
      .map(([st, r]) => ({ ...row([st], r.label.split(' (')[0]), affix: st.type === 'prefix' ? r.forms.join('/') + '-' : '-' + r.forms.join('/') })).filter(x => x.entry && x.entry.id !== e.id);
    if (built.length) groups.push({ title: 'Words built from it', rows: built });
    return groups;
  }
  function formsHTML(e, opts = {}) {
    const gs = paradigm(e);
    if (!gs.length) return `<p class="muted" style="margin:6px 0">No endings to show for this kind of word. Try it in <a href="builder.html?root=${encodeURIComponent(e?.word || '')}">Build</a>.</p>`;
    return `<div class="forms">${gs.map(gp => `<div class="fg">${esc(gp.title)}</div>${gp.rows.map(r => `<div class="fr">
        <span class="fl">${esc(r.affix || r.label)}</span>
        <b class="ff">${esc(r.form)}</b>
        <span class="fm">${esc(r.entry && r.entry.id !== e.id ? shortMeaning(r.entry.meaning) : r.gloss)}${r.notes.some(n => /irregular|s-verb|drops/.test(n)) ? ` <span class="fn" title="${esc(r.notes.join('; '))}">★</span>` : ''}</span>
        ${opts.cards === false || r.entry?.id === e.id ? '<span></span>' : r.entry ? cardBtn(r.entry.id) : formCardBtn(r.form, r.gloss, e.word + ' ' + (r.affix || '-' + r.label), '🃏')}</div>`).join('')}`).join('')}
      ${gs.some(gp => gp.rows.some(r => r.notes.some(n => /irregular|s-verb|drops/.test(n)))) ? '<p class="muted" style="font-size:12px; margin:4px 0 0">★ changes shape (irregular, s-verb or dropped s)</p>' : ''}</div>`;
  }

  // ---------- UI helpers ----------
  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; }
    const host = document.querySelector('dialog[open]') || document.body;   // a modal dialog covers everything else
    if (t.parentNode !== host) host.appendChild(t);
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400);
  }
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  // ---------- bottom tab bar + ☰ More ----------
  const TABS = [['home.html', '🏠', 'Home'], ['lessons.html', '📘', 'Lessons'], ['flashcards.html', '🃏', 'Cards'], ['quiz.html', '🔤', 'Quiz']];
  const MORE = [
    ['Learn', [['index.html', '🔎', 'Lookup'], ['reader.html', '📖', 'Read'], ['phrasebook.html', '💬', 'Phrases']]],
    ['Tools', [['forms.html', '📐', 'Forms'], ['builder.html', '🔧', 'Build'], ['glosser.html', '🧩', 'Gloss']]],
    ['Family', [['progress.html', '👪', 'Family'], ['games.html', '🎈', 'Kids']]],
    ['Grown-ups', [['grading.html', '📝', 'Grading'], ['record.html', '🎙', 'Record words'], ['insights.html', '🔒', 'Insights'], ['settings.html', '⚙️', 'Settings']]],
  ];
  const here = () => location.pathname.split('/').pop() || 'index.html';
  function nav() {
    const h = here();
    if (kidsLocked()) {
      const fam = location.hash === '#family';
      return `<nav class="tabbar"><a href="games.html" class="${fam ? '' : 'on'}"><span class="ic">🎈</span>Games</a><a href="games.html#family" class="${fam ? 'on' : ''}"><span class="ic">🏆</span>Family</a><a href="#" data-grownup><span class="ic">🔒</span>Grown-ups</a></nav>`;
    }
    const inMore = MORE.flatMap(([, xs]) => xs).find(([f]) => f === h);
    const badge = f => { if (f !== 'lessons.html') return ''; const b = store.get('wl.sheets.badge', null), n = (b?.grade || 0) + (b?.graded || 0);
      return n ? `<span class="tabdot">${n > 9 ? '9+' : n}</span>` : ''; };
    return `<nav class="tabbar">${TABS.map(([f, ic, l]) => `<a href="${f}" class="${f === h ? 'on' : ''}"><span class="ic">${ic}</span>${badge(f)}${l}</a>`).join('')}
      <button data-more class="${inMore ? 'on' : ''}"><span class="ic">${inMore ? inMore[1] : '☰'}</span>${inMore ? inMore[2] : 'More'}</button></nav>`;
  }
  function moreSheet() {
    let m = $('#moreSheet');
    if (!m) { m = document.createElement('div'); m.id = 'moreSheet'; m.className = 'more'; document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.classList.remove('open'); }); }
    const h = here();
    m.innerHTML = `<div class="panel"><div class="row"><b class="grow" style="font-size:17px">☰ More</b><button class="chip" data-close>✕</button></div>
      ${MORE.map(([g, xs]) => `<div class="mg">${g}</div><div class="mt">${xs.map(([f, ic, l]) => `<a href="${f}" class="${f === h ? 'on' : ''}"><span class="ic">${ic}</span>${l}</a>`).join('')}</div>`).join('')}
      ${kidsMode() || gateOpen() ? `<div class="mg">Lock</div><div class="mt"><a href="#" data-relock><span class="ic">🔒</span>${kidsMode() ? 'Back to kids mode' : 'Lock grown-up pages'}</a></div>` : ''}
      <div class="muted" style="text-align:center; margin-top:10px">Family Words · ${esc(VERSION)} · <a href="settings.html#whatsnew">📝 What's new</a></div></div>`;
    m.classList.add('open');
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-more]')) { e.preventDefault(); moreSheet(); } });
  // kids-only devices: 🔒 Grown-ups unlocks everything for 15 minutes; 🔒 Back to kids mode / Lock ends it (and the secret answer's unlock)
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-grownup]')) { e.preventDefault();
      if (await grownUp('Grown-ups')) { if (!gateOpen()) sessionStorage.setItem(KM_UNTIL, Date.now() + GROWN_MIN * 60000); location.href = 'home.html'; } }
    else if (e.target.closest('[data-relock]')) { e.preventDefault();
      for (const k of [GATE_OPEN, KM_UNTIL, 'wl.grownup.unlocked']) sessionStorage.removeItem(k); toast('🔒 Locked');
      location.href = kidsMode() ? 'games.html' : location.href; }
  });
  // hide the bar while typing so it doesn't sit on top of the keyboard
  document.addEventListener('focusin', e => { if (e.target.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea')) document.body.classList.add('kb'); });
  // (wait a moment before showing it again: a tap that closes the keyboard must land where it was aimed, not on the bar)
  let kbT = null;
  document.addEventListener('focusin', () => clearTimeout(kbT));
  document.addEventListener('focusout', () => { clearTimeout(kbT); kbT = setTimeout(() => { if (!document.activeElement?.matches?.('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea')) document.body.classList.remove('kb'); }, 350); });
  // update the Lessons badge when sync or a page changes it
  document.addEventListener('wl:badge', () => { if (document.querySelector('nav.tabbar')) { const kb = document.body.classList.contains('kb'); mountNav(); if (kb) document.body.classList.add('kb'); } });
  function mountNav() {
    document.querySelectorAll('nav.tools, nav.tabbar').forEach(n => n.remove());
    document.body.insertAdjacentHTML('beforeend', nav());
    newDot();
  }
  function newDot() {
    const a = document.querySelector('nav.tabbar a[href="index.html"]');
    if (a && changes() && !a.querySelector('.newdot')) a.insertAdjacentHTML('afterbegin', '<span class="newdot" title="New words">🆕</span>');
  }

  // Generic file/paste import dialog. opts: { title, help, accept, onText(text, name, mode), modes }
  function importDialog(opts) {
    const d = document.createElement('dialog');
    d.innerHTML = `<h3 style="margin-top:0">${esc(opts.title || 'Import')}</h3>
      <p class="muted">${opts.help || ''}</p>
      <div class="drop"><input type="file" accept="${opts.accept || '.txt,.csv,.tsv,.json,.md,text/*'}"><div class="muted">or drop a file here</div></div>
      <textarea placeholder="…or paste it here"></textarea>
      ${opts.modes === false ? '' : `<div class="row" style="margin-top:10px">
        <label class="chk"><input type="radio" name="m" value="replace" checked> Replace</label>
        <label class="chk"><input type="radio" name="m" value="merge"> Merge</label></div>`}
      <div class="row" style="margin-top:12px; justify-content:flex-end">
        <button data-x>Close</button><button class="primary" data-go>Import</button></div>`;
    document.body.appendChild(d);
    let name = '';
    const ta = $('textarea', d), file = $('input[type=file]', d), drop = $('.drop', d);
    const read = async f => { name = f.name.replace(/\.[^.]+$/, ''); ta.value = await f.text(); toast(`Loaded ${f.name}. Tap Import.`); };
    file.onchange = e => e.target.files[0] && read(e.target.files[0]);
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); e.dataTransfer.files[0] && read(e.dataTransfer.files[0]); };
    const done = () => { const t = $('#toast', d); if (t) document.body.appendChild(t); d.close(); d.remove(); };
    $('[data-x]', d).onclick = done;
    $('[data-go]', d).onclick = () => {
      try {
        const mode = $('input[name=m]:checked', d)?.value || 'replace';
        if (opts.onText(ta.value, name, mode) !== false) done();
      } catch (err) { toast('Import failed: ' + err.message); }
    };
    d.showModal();
  }
  // ---------- people, activity, streaks, practice pile ----------
  // People are the grown-up/learner profiles (shared by Cards, Quiz and phrase typing).
  // Kids' game players are separate (games.html) but log activity under their names too.
  const PEOPLE = 'wl.cards.people', ME = 'wl.me', ACT = 'wl.activity';
  const people = () => store.get(PEOPLE, ['Me']);
  function addPerson(n) { const p = people(); if (!p.includes(n)) { p.push(n); store.set(PEOPLE, p); } unGone(n); }
  // deletes and re-adds carry a time, so the latest one wins on every synced device
  const GONE = 'wl.sync.gone', ADDED = 'wl.sync.added';
  function markGone(n) { const g = store.get(GONE, {}); g[n] = Date.now(); store.set(GONE, g); }
  function unGone(n) { const g = store.get(GONE, {}); if (!g[n]) return; const a = store.get(ADDED, {}); a[n] = Date.now(); store.set(ADDED, a); }
  const isGone = n => { const g = store.get(GONE, {})[n]; return !!g && g > (store.get(ADDED, {})[n] || 0); };
  function me() { const p = people(), m = store.get(ME, null); return p.includes(m) ? m : p[0]; }
  const setMe = n => store.set(ME, n);
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function log(person, kind, n = 1) {
    if (!person) return;
    const a = store.get(ACT, {}), P = a[person] || (a[person] = {}), d = P[day()] || (P[day()] = {});
    const before = todayCount(person, true), wBefore = weekCount(person, true);
    d[kind] = (d[kind] || 0) + n;
    if (d[kind] <= 0) { delete d[kind]; if (!Object.keys(d).length) delete P[day()]; }   // an undo can take a count back to nothing
    store.set(ACT, a);
    if (!NOT_PRACTICE.includes(kind) && !RING_ONLY.includes(kind)) setTimeout(famCheck, 0);
    if (!NOT_PRACTICE.includes(kind)) {
      const g = goal(person), wg = weekGoal(person);
      const dayDone = before < g && before + n >= g, weekDone = wBefore < wg && wBefore + n >= wg;
      if (dayDone || weekDone) { toast(weekDone ? `🏆 ${person}'s weekly goal done! (${wg})` : `🎯 ${person}'s daily goal done! (${g})`);
        document.dispatchEvent(new CustomEvent('wl:goal', { detail: person })); celebrate(); }
    }
  }
  // ---------- daily + weekly goals ----------
  // grown-ups set their own; kids (a Kids name that isn't a grown-up profile) have fixed goals
  const GOALS = 'wl.goals';   // { name: { n: daily, w: weekly, t } }, synced
  const KID_DAY = 15, KID_WEEK = 75;
  const isKid = p => !people().includes(p) && (store.get('wl.kids.players', []) || []).some(k => k.name === p);
  const goal = p => isKid(p) ? KID_DAY : (store.get(GOALS, {})[p]?.n) || 20;
  const weekGoal = p => isKid(p) ? KID_WEEK : (store.get(GOALS, {})[p]?.w) || goal(p) * 5;
  function setGoal(p, n, w) { const g = store.get(GOALS, {}), o = g[p] || {}; g[p] = { n: n ?? o.n ?? 20, w: w ?? o.w ?? null, t: Date.now() }; if (g[p].w == null) delete g[p].w; store.set(GOALS, g); }
  // ring = true: what fills the rings (practice + 🎙 recordings); without it: practice only (streaks, race, family totals)
  const todayCount = (p, ring) => Object.values(activity(p, ring)[day()] || {}).reduce((x, y) => x + y, 0);
  function weekDays(t = new Date()) { const dow = (t.getDay() + 6) % 7, out = []; for (let i = 0; i <= dow; i++) { const d = new Date(t); d.setDate(t.getDate() - dow + i); out.push(day(d)); } return out; }
  const weekCount = (p, ring) => { const a = activity(p, ring); return weekDays().reduce((s, k) => s + Object.values(a[k] || {}).reduce((x, y) => x + y, 0), 0); };
  function ringHTML(p, size = 54) {
    const g = goal(p), n = todayCount(p, true), wg = weekGoal(p), wn = weekCount(p, true), c = size / 2;
    const arc = (r, f, col, w) => { const C = 2 * Math.PI * r; return `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${w}"/>
      <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${C * Math.min(1, f)} ${C}" transform="rotate(-90 ${c} ${c})"/>`; };
    const ow = Math.max(4, size / 12), iw = Math.max(4, size / 11);
    const ro = c - ow / 2 - 1, ri = ro - ow / 2 - iw / 2 - 2;
    return `<button class="ring" data-ring="${esc(p)}" title="Today ${n}/${g} · this week ${wn}/${wg}" style="width:${size}px; height:${size}px">
      <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${arc(ro, wn / wg, wn >= wg ? '#e0a400' : '#8ecae6', ow)}${arc(ri, n / g, n >= g ? '#e0a400' : 'var(--accent)', iw)}</svg>
      <span>${n >= g ? '🎯' : `${n}<small>/${g}</small>`}</span></button>`;
  }
  // ---------- ▶ daily mix: Cards → this week's phrases → a word quiz, one after the other ----------
  // State per device and day: wl.mix = { day, who, done: [step ids] }. A page in the mix has #mix… in its address.
  const MIX = 'wl.mix';
  const MIX_STEPS = [
    { id: 'cards', href: 'flashcards.html#mix', ic: '🃏', label: 'Cards', what: 'due cards and missed words' },
    { id: 'phrases', href: 'quiz.html#mix-phrases', ic: '✍️', label: 'Phrases', what: "5 of this week's phrases" },
    { id: 'words', href: 'quiz.html#mix-words', ic: '🔤', label: 'Word quiz', what: "10 of this week's words" },
  ];
  function mixState() { const s = store.get(MIX, null); return s && s.day === day() && s.who === me() ? s : { day: day(), who: me(), done: [] }; }
  const mix = {
    steps: MIX_STEPS,
    state: mixState,
    next() { const s = mixState(); return MIX_STEPS.find(x => !s.done.includes(x.id)) || null; },
    done(id) { const s = mixState(); if (!s.done.includes(id)) s.done.push(id); store.set(MIX, s); if (!mix.next()) { toast('🎉 Daily mix done!'); celebrate(); } },
    active: () => /^#mix/.test(location.hash),
    // what a step's last screen shows: the next step, or "all done"
    nextHTML(id) {
      mix.done(id); const n = mix.next();
      return `<div class="mixnext">${n ? `<a href="${n.href}"><button class="primary" style="width:100%; padding:14px; font-size:17px">Next in your mix: ${n.ic} ${esc(n.label)} ›</button></a>`
        : `<p style="font-size:18px; margin:6px 0">🎉 <b>Daily mix done!</b></p><a href="home.html"><button class="primary" style="width:100%; padding:14px">🏠 Back home</button></a>`}</div>`;
    },
  };
  // a slim bar at the top of a page that is a step of the mix
  function mixBar() {
    if (!mix.active() || document.getElementById('mixbar')) return;
    const i = MIX_STEPS.findIndex(x => location.href.endsWith(x.href.split('/').pop())); if (i < 0) return;
    const b = document.createElement('div'); b.id = 'mixbar'; b.className = 'mixbar';
    b.innerHTML = `<span class="grow">▶ Daily mix · ${i + 1} of ${MIX_STEPS.length}: ${MIX_STEPS[i].ic} ${esc(MIX_STEPS[i].label)}</span><a href="home.html" class="glink">Stop</a>`;
    document.body.prepend(b);
  }

  // ---------- 👪 family goal of the week: one shared ring everyone fills together ----------
  // wl.famgoal = { n, t } (synced). Counts practice only (like the family totals), kids included.
  const FAMGOAL = 'wl.famgoal';
  function familyNames() { return [...new Set([...people(), ...(store.get('wl.kids.players', []) || []).map(k => k.name)])].filter(n => !isGone(n)); }
  function famGoal() { const g = store.get(FAMGOAL, null); if (g?.n) return g.n; return Math.max(50, Math.round(familyNames().reduce((s, p) => s + goal(p), 0) * 4 / 10) * 10); }
  const famCount = () => familyNames().reduce((s, p) => s + weekCount(p), 0);
  function setFamGoal(n) { store.set(FAMGOAL, { n, t: Date.now() }); }
  function famRingHTML(size = 64) {
    const g = famGoal(), n = famCount(), c = size / 2, w = Math.max(6, size / 9), r = c - w / 2 - 1, C = 2 * Math.PI * r, f = Math.min(1, n / g);
    return `<span class="famring" style="width:${size}px; height:${size}px" title="Family this week: ${n} of ${g}">
      <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${w}"/>
      <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${n >= g ? '#e0a400' : '#2a9d8f'}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${C * f} ${C}" transform="rotate(-90 ${c} ${c})"/></svg>
      <span>${n >= g ? '🏆' : Math.round(f * 100) + '%'}</span></span>`;
  }
  // celebrate once per week on each phone when the family gets there
  function famCheck() {
    const wk = weekDays()[0], k = 'wl.famgoal.done';
    if (famCount() >= famGoal() && store.get(k, null) !== wk) { store.set(k, wk); toast('🏆 The family goal for this week is done! Together!'); celebrate(); }
  }

  function goalDialog(p) {
    const d = document.createElement('dialog'), kid = isKid(p), cur = goal(p), wcur = weekGoal(p);
    const pick = (vals, now, attr) => `<div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px">${vals.map(n => `<button ${attr}="${n}" class="${n === now ? 'primary' : ''}" style="padding:10px; font-size:17px">${n}</button>`).join('')}</div>`;
    d.innerHTML = `<h3 style="margin-top:0">🎯 ${esc(p)}'s goals</h3>
      <p style="margin-top:0">Today <b>${todayCount(p, true)}</b> of ${cur} · this week <b>${weekCount(p, true)}</b> of ${wcur}</p>
      <p class="muted" style="margin-top:0; font-size:14px">Inner ring = today, outer ring = this week (Monday to Sunday). Every card, quiz answer, typed phrase and kids' game answer counts 1. Any practice keeps the streak; the rings are just targets. 🎙 Each recording also counts 1, for the rings only: not for streaks or the family race.</p>
      ${kid ? `<p>🎈 Kids' goals are set: <b>${KID_DAY} a day</b> (about 2 games) and <b>${KID_WEEK} a week</b>. Just have fun!</p>`
        : `<b>Each day</b>${pick([10, 20, 30, 50, 75, 100], cur, 'data-g')}<div style="margin-top:12px"><b>Each week</b></div>${pick([50, 100, 150, 250, 400, 600], wcur, 'data-w')}`}
      <div class="row" style="justify-content:flex-end; margin-top:12px"><button data-x>Close</button></div>`;
    document.body.appendChild(d);
    const end = () => { d.close(); d.remove(); };
    const changed = () => { document.dispatchEvent(new CustomEvent('wl:goal', { detail: p })); };
    d.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { setGoal(p, +b.dataset.g, null); d.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('primary', x === b)); toast(`Daily goal: ${b.dataset.g}`); changed(); });
    d.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { setGoal(p, null, +b.dataset.w); d.querySelectorAll('[data-w]').forEach(x => x.classList.toggle('primary', x === b)); toast(`Weekly goal: ${b.dataset.w}`); changed(); });
    $('[data-x]', d).onclick = end; d.addEventListener('cancel', end); d.showModal();
  }
  document.addEventListener('click', e => { const r = e.target.closest('[data-ring]'); if (r) goalDialog(r.dataset.ring); });
  function celebrate() {
    for (let i = 0; i < 24; i++) { const s = document.createElement('span'); s.textContent = ['🎉', '⭐', '🎯', '✨'][i % 4];
      s.style.cssText = `position:fixed; z-index:80; pointer-events:none; left:${Math.random() * 100}vw; top:-30px; font-size:${18 + Math.random() * 16}px; transition:transform ${1.4 + Math.random()}s linear, opacity 2.4s`;
      document.body.appendChild(s); requestAnimationFrame(() => { s.style.transform = `translateY(${innerHeight + 60}px) rotate(${Math.random() * 360}deg)`; s.style.opacity = '.3'; }); setTimeout(() => s.remove(), 2600); }
  }
  // reading stories is not tracked as practice (there's no way to know it was read), so it never counts
  const NOT_PRACTICE = ['read'];
  // 🎙 recordings fill the rings but don't keep a streak or count in the family race / totals
  const RING_ONLY = ['record'];
  function activity(person, ring) {
    const out = activityRaw(person);
    for (const [d, kinds] of Object.entries(out)) { for (const k of NOT_PRACTICE) delete kinds[k]; if (!ring) for (const k of RING_ONLY) delete kinds[k]; if (!Object.keys(kinds).length) delete out[d]; }
    return out;
  }
  function activityRaw(person) {
    const own = store.get(ACT, {})[person] || {};
    const rem = store.get('wl.sync.remote', null);
    if (!rem || !rem.devices) return JSON.parse(JSON.stringify(own));
    const out = JSON.parse(JSON.stringify(own));
    for (const dev of Object.values(rem.devices)) {
      const a = dev.people?.[person]?.activity; if (!a) continue;
      for (const [d, kinds] of Object.entries(a)) { const t = (out[d] ||= {}); for (const [k, n] of Object.entries(kinds)) t[k] = (t[k] || 0) + n; }
    }
    return out;
  }
  // streak with freezes: every 7 days practised in a streak earns a 🧊 (hold up to 2); a missed day uses one instead of ending the streak
  const FREEZE_EVERY = 7, FREEZE_MAX = 2;
  function streak(person) {
    const P = activity(person), keys = Object.keys(P).sort(), todayKey = day();
    const today = !!P[todayKey];
    if (!keys.length) return { days: 0, today, freezes: 0, frozen: [] };
    let days = 0, freezes = 0, frozen = [];
    const t = new Date(keys[0] + 'T12:00:00');
    for (let k = day(t); k <= todayKey; t.setDate(t.getDate() + 1), k = day(t)) {
      if (P[k]) { days++; if (days % FREEZE_EVERY === 0) freezes = Math.min(FREEZE_MAX, freezes + 1); }
      else if (k === todayKey) break;
      else if (days && freezes) { freezes--; frozen.push(k); }
      else { days = 0; freezes = 0; frozen = []; }
    }
    return { days, today, freezes, frozen };
  }
  // per-word results from the games, quiz and listening: { id: { r, w, last, lastOk, src: {kids, quiz, listen} } }
  // kept per device and added up across synced devices (like activity), so nothing is counted twice
  const WS = p => 'wl.wstats.' + p;
  function wordResult(p, id, ok, src) {
    if (!p || !id) return;
    const s = store.get(WS(p), {}), e = s[id] || (s[id] = { r: 0, w: 0, src: {} });
    ok ? e.r++ : e.w++; e.last = Date.now(); e.lastOk = !!ok; e.src[src] = (e.src[src] || 0) + 1;
    store.set(WS(p), s);
  }
  function wordStats(p) {
    const out = JSON.parse(JSON.stringify(store.get(WS(p), {})));
    const rem = store.get('wl.sync.remote', null);
    for (const dev of Object.values(rem?.devices || {})) {
      const ws = dev.people?.[p]?.wstats; if (!ws) continue;
      for (const [id, e] of Object.entries(ws)) {
        const o = out[id] || (out[id] = { r: 0, w: 0, src: {} });
        o.r += e.r || 0; o.w += e.w || 0;
        for (const [k, n] of Object.entries(e.src || {})) o.src[k] = (o.src[k] || 0) + n;
        if ((e.last || 0) > (o.last || 0)) { o.last = e.last; o.lastOk = e.lastOk; }
      }
    }
    return out;
  }

  // per-ending drill results: { ruleId: { r, w, last } }, per device and summed across synced devices
  const DS = p => 'wl.drill.stats.' + p;
  function drillResult(p, rule, ok) {
    if (!p || !rule) return;
    const s = store.get(DS(p), {}), e = s[rule] || (s[rule] = { r: 0, w: 0 });
    ok ? e.r++ : e.w++; e.last = Date.now(); store.set(DS(p), s);
  }
  function drillStats(p) {
    const out = JSON.parse(JSON.stringify(store.get(DS(p), {})));
    for (const dev of Object.values(store.get('wl.sync.remote', null)?.devices || {})) {
      for (const [k, e] of Object.entries(dev.people?.[p]?.drills || {})) { const o = out[k] || (out[k] = { r: 0, w: 0 }); o.r += e.r || 0; o.w += e.w || 0; }
    }
    return out;
  }

  // practice pile: things someone missed, practised first next time
  const PILE = p => 'wl.pile.' + p;
  const pile = p => store.get(PILE(p), { words: {}, phrases: {} });
  function pileAdd(p, type, key) { if (!p) return; const x = pile(p); x[type][key] = Date.now(); x._t = Date.now(); store.set(PILE(p), x); }
  function pileRemove(p, type, key) { if (!p) return; const x = pile(p); if (x[type][key]) { delete x[type][key]; x._t = Date.now(); store.set(PILE(p), x); } }
  // ---------- my cards: cards a person makes from Lookup, Build or any word sheet ----------
  // { id: { word, meaning, note, t, del } } per person; deletes are kept (del) so sync can't bring them back
  const MYC = p => 'wl.mycards.' + p;
  const normCard = s => String(s || '').normalize('NFC').trim().toLowerCase();
  function myCards(p) {
    return Object.entries(store.get(MYC(p), {}) || {}).filter(([, c]) => !c.del)
      .map(([id, c]) => ({ id, word: c.word, meaning: c.meaning, note: c.note || '', pos: 'my card', ipa: '', mine: true, t: c.t }))
      .sort((a, b) => b.t - a.t);
  }
  function addMyCard(p, word, meaning, note) {
    if (!p || !word) return null;
    const all = store.get(MYC(p), {}) || {}, id = 'c:' + normCard(word);
    all[id] = { word, meaning, note: note || '', t: Date.now() }; store.set(MYC(p), all);
    pileAdd(p, 'words', id); return id;
  }
  function delMyCard(p, id) {
    const all = store.get(MYC(p), {}) || {}; if (!all[id]) return;
    all[id] = { ...all[id], del: true, t: Date.now() }; store.set(MYC(p), all); pileRemove(p, 'words', id);
  }
  // a 🃏 button anywhere: data-card="<word id>" queues a word from the list; data-card-word/-mean makes a card of a built form
  const cardBtn = (id, label = '🃏') => `<button class="cardbtn ${pile(me()).words[id] ? 'on' : ''}" data-card="${esc(id)}" title="Add to my Cards">${label}</button>`;
  const formCardBtn = (form, meaning, note, label) => `<button class="cardbtn" data-card-word="${esc(form)}" data-card-mean="${esc(meaning)}" data-card-note="${esc(note || '')}" title="Make a card for ${esc(form)}">${label || '🃏 ' + esc(form)}</button>`;
  document.addEventListener('click', e => {
    const b = e.target.closest('.cardbtn[data-card], .cardbtn[data-card-word]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const who = me();
    if (b.dataset.card) {
      const id = b.dataset.card, w = words().find(x => x.id === id) || myCards(who).find(x => x.id === id);
      if (pile(who).words[id]) { pileRemove(who, 'words', id); b.classList.remove('on'); toast(`Took ${w ? w.word : 'it'} off ${who}'s next Cards`); }
      else { pileAdd(who, 'words', id); b.classList.add('on'); toast(`🃏 ${w ? w.word : 'Added'}: first in ${who}'s next Cards`); }
    } else if (b.dataset.cardWord) {
      addMyCard(who, b.dataset.cardWord, b.dataset.cardMean, b.dataset.cardNote); b.classList.add('on');
      toast(`🃏 Card made for ${who}: ${b.dataset.cardWord}`);
    }
  }, true);

  // move or drop everything stored under a person's name
  const PERSON_KEYS = ['wl.cards.state.', 'wl.pile.', 'wl.quiz.phr.stats.', 'wl.wstats.', 'wl.drill.stats.', 'wl.mycards.'];
  function renamePersonData(old, n) {
    for (const k of PERSON_KEYS) { const v = store.get(k + old, null); if (v != null) { store.set(k + n, v); store.set(k + old, null); } }
    const a = store.get(ACT, {}); if (a[old]) { a[n] = a[old]; delete a[old]; store.set(ACT, a); }
    { const g = store.get(GOALS, {}); if (g[old]) { g[n] = g[old]; delete g[old]; store.set(GOALS, g); } }
    { const v = store.get(AVS, {}); if (v[old]) { v[n] = v[old]; delete v[old]; store.set(AVS, v); } }
    if (store.get(ME, null) === old) setMe(n);
    markGone(old); unGone(n);
  }
  // 🗑️ recently deleted: a copy of everything a person had, kept 30 days (synced), so a delete can be undone
  const TRASH = 'wl.trash', KEEP_DAYS = 30;
  function trashPerson(n) {
    const data = { keys: {}, learner: people().includes(n), kid: (store.get('wl.kids.players', []) || []).find(k => k.name === n) || null,
      activity: store.get(ACT, {})[n] || null, goal: store.get(GOALS, {})[n] || null, avatar: store.get(AVS, {})[n] || null };
    for (const k of [...PERSON_KEYS, 'wl.sheets.']) { const v = store.get(k + n, null); if (v != null) data.keys[k] = v; }
    const t = store.get(TRASH, {}) || {}; t[n] = { t: Date.now(), data }; store.set(TRASH, t);
  }
  function trashList() {
    const t = store.get(TRASH, {}) || {}, cut = Date.now() - KEEP_DAYS * 864e5; let changed = false;
    for (const [n, e] of Object.entries(t)) if (e.t < cut || (e.restored && e.restored < cut)) { delete t[n]; changed = true; }
    if (changed) store.set(TRASH, t);
    return Object.entries(t).filter(([, e]) => !e.restored && e.data).map(([name, e]) => ({ name, t: e.t, kid: !!e.data.kid, learner: !!e.data.learner })).sort((a, b) => b.t - a.t);
  }
  function restorePerson(n) {
    const t = store.get(TRASH, {}) || {}, e = t[n]; if (!e?.data) return false;
    const d = e.data;
    for (const [k, v] of Object.entries(d.keys || {})) if (store.get(k + n, null) == null) store.set(k + n, v);
    if (d.activity) { const a = store.get(ACT, {}); const P = a[n] || (a[n] = {});
      for (const [day, kinds] of Object.entries(d.activity)) { const x = P[day] || (P[day] = {}); for (const [k, c] of Object.entries(kinds)) x[k] = Math.max(x[k] || 0, c); }
      store.set(ACT, a); }
    if (d.goal) { const g = store.get(GOALS, {}); if (!g[n]) { g[n] = { ...d.goal, t: Date.now() }; store.set(GOALS, g); } }
    if (d.avatar) { const v = store.get(AVS, {}); if (!v[n]) { v[n] = { ...d.avatar, t: Date.now() }; store.set(AVS, v); } }
    if (d.learner) addPerson(n);
    if (d.kid) { const ks = store.get('wl.kids.players', []) || []; if (!ks.some(k => k.name === n)) { ks.push({ ...d.kid, t: Date.now() }); store.set('wl.kids.players', ks); } }
    unGone(n);
    { const a = store.get(ADDED, {}); a[n] = Date.now(); store.set(ADDED, a); }
    t[n] = { t: e.t, restored: Date.now() }; store.set(TRASH, t);
    return true;
  }
  // a person's name as a file name (lesson sheets in the sync repo)
  const slug = p => String(p).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    || 'p' + [...String(p)].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7).toString(36);
  function deletePersonData(p) {
    for (const k of PERSON_KEYS) store.set(k + p, null);
    const a = store.get(ACT, {}); if (a[p]) { delete a[p]; store.set(ACT, a); }
    markGone(p);
  }
  // word of the day: the same word for everyone on a given day
  function wordOfDay() {
    const pool = defined().filter(w => !/^(ending|prefix|particle|preposition|pronoun|conjunction)$/i.test(w.pos));
    if (!pool.length) return null;
    let h = 0; for (const c of day()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return pool[h % pool.length];
  }
  // ---------- everyone's emoji: a Kids player's animal, or a grown-up's own pick (synced) ----------
  const AVS = 'wl.avatars';   // { name: { e, t } } for grown-ups without a Kids player
  const ADULT_EMOJI = ['🧑', '👩', '👨', '🧔', '👱‍♀️', '👱', '🧕', '👩‍🦱', '👨‍🦱', '👩‍🦰', '👨‍🦰', '👵', '👴', '🦸', '🦸‍♀️', '🧙', '🧑‍🍳', '🧑‍🔧', '🧑‍🏫', '🧑‍💻',
    '🦊', '🐻', '🐺', '🦁', '🐯', '🐼', '🦉', '🐢', '🐙', '🦈', '🦅', '🐉', '🌻', '🌵', '🍄', '⭐', '🌙', '🔥', '⚡', '🎸', '🚂', '🏎️', '⚽', '☕'];
  function personAvatar(n) {
    const k = (store.get('wl.kids.players', []) || []).find(x => x.name === n);
    return k?.avatar || store.get(AVS, {})[n]?.e || '🧑';
  }
  function setPersonAvatar(n, e) {
    const kids = store.get('wl.kids.players', []) || [], k = kids.find(x => x.name === n);
    if (k) { k.avatar = e; k.t = Date.now(); store.set('wl.kids.players', kids); }   // same person on both sides: one emoji
    const a = store.get(AVS, {}); a[n] = { e, t: Date.now() }; store.set(AVS, a);
    document.dispatchEvent(new CustomEvent('wl:avatar', { detail: n }));
  }
  function avatarDialog(n) {
    const d = document.createElement('dialog'), cur = personAvatar(n);
    d.innerHTML = `<h3 style="margin-top:0">Pick ${esc(n)}'s emoji</h3>
      <div style="display:grid; grid-template-columns:repeat(6,1fr); gap:6px">${ADULT_EMOJI.map(e => `<button data-e="${e}" style="font-size:26px; padding:6px 0; ${e === cur ? 'border-color:var(--accent); background:var(--accent-soft)' : ''}">${e}</button>`).join('')}</div>
      <div class="row" style="justify-content:flex-end; margin-top:12px"><button data-x>Close</button></div>`;
    document.body.appendChild(d);
    const end = () => { d.close(); d.remove(); };
    d.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { setPersonAvatar(n, b.dataset.e); end(); toast(`${b.dataset.e} ${n}`); });
    $('[data-x]', d).onclick = end; d.addEventListener('cancel', end); d.showModal();
  }
  document.addEventListener('click', e => { const a = e.target.closest('[data-avatar]'); if (a) { e.preventDefault(); avatarDialog(a.dataset.avatar); } });

  // phrase of the day: this week's lesson phrases and the phrasebook (same for everyone each day)
  function phraseOfDay() {
    const cur = window.LESSONS && LESSONS.current();
    const lesson = cur ? LESSONS.phrases(cur) : [];
    const book = window.PHRASES ? PHRASES.load().filter(p => p.cat !== 'Pet names' && p.phrase && p.meaning) : [];
    const pool = [...lesson, ...book]; if (!pool.length) return null;
    let h = 7; for (const c of day() + 'phrase') h = (h * 33 + c.charCodeAt(0)) >>> 0;
    return pool[h % pool.length];
  }

  // ---------- one backup file: save / restore / combine two phones ----------
  const IDBS = [{ db: 'wl-pictures', store: 'pics', key: 'pictures' }, { db: 'wl-audio', store: 'clips', key: 'voices' }];
  function idb(name, st) {
    return new Promise((res, rej) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore(st); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  }
  async function idbAll(name, st) {
    const out = {};
    try { const d = await idb(name, st); await new Promise(res => { const r = d.transaction(st).objectStore(st).openCursor();
      r.onsuccess = () => { const c = r.result; if (c) { out[c.key] = c.value; c.continue(); } else res(); }; r.onerror = () => res(); }); d.close(); } catch {}
    return out;
  }
  async function idbWrite(name, st, entries, clear) {
    const d = await idb(name, st);
    await new Promise((res, rej) => { const t = d.transaction(st, 'readwrite'), s = t.objectStore(st);
      if (clear) s.clear(); for (const [k, v] of Object.entries(entries)) s.put(v, k);
      t.oncomplete = res; t.onerror = () => rej(t.error); });
    d.close();
  }
  const ownKey = k => (k.startsWith('wl.') || k.startsWith('wordlookup.')) && !k.startsWith('wl.sync.') && k !== 'wl.kidsmode';
  async function backupExport({ pictures = true, voices = true } = {}) {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (ownKey(k)) data[k] = localStorage.getItem(k); }
    const out = { app: 'family-language', version: 1, made: new Date().toISOString(), local: data };
    store.set('wl.backup.last', Date.now());
    if (pictures) out.pictures = await idbAll('wl-pictures', 'pics');
    if (voices) out.voices = await idbAll('wl-audio', 'clips');
    return out;
  }
  // combine one stored value with an incoming one, per kind of data
  function combineValue(k, mine, theirs) {
    if (mine == null) return theirs;
    if (theirs == null) return mine;
    const uniq = a => [...new Set(a)];
    if (k === 'wl.activity') {
      const out = JSON.parse(JSON.stringify(mine));
      for (const [p, days] of Object.entries(theirs)) for (const [d, kinds] of Object.entries(days)) {
        const t = ((out[p] ||= {})[d] ||= {});
        for (const [kind, n] of Object.entries(kinds)) t[kind] = Math.max(t[kind] || 0, n);
      }
      return out;
    }
    if (k.startsWith('wl.cards.state.')) {
      const out = { ...mine, cards: { ...mine.cards } };
      for (const [id, c] of Object.entries(theirs.cards || {})) if (!out.cards[id] || (c.seen || 0) > (out.cards[id].seen || 0)) out.cards[id] = c;
      return out;
    }
    if (k.startsWith('wl.quiz.phr.stats.')) {
      const out = { ...mine };
      for (const [ph, s] of Object.entries(theirs)) if (!out[ph] || (s.last || 0) > (out[ph].last || 0)) out[ph] = s;
      return out;
    }
    if (k.startsWith('wl.pile.')) return { words: { ...theirs.words, ...mine.words }, phrases: { ...theirs.phrases, ...mine.phrases } };
    if (k === 'wl.kids.players') {
      const out = mine.map(p => ({ ...p }));
      for (const p of theirs) { const m = out.find(x => x.name === p.name); if (!m) out.push(p); else if (p.stickers.length > m.stickers.length) m.stickers = p.stickers; }
      return out;
    }
    if (k.startsWith('wl.wstats.') || k.startsWith('wl.drill.stats.')) {   // combining backups: keep the larger counts (safe to repeat)
      const out = JSON.parse(JSON.stringify(mine));
      for (const [id, e] of Object.entries(theirs)) { const o = out[id];
        if (!o) out[id] = e; else { o.r = Math.max(o.r, e.r); o.w = Math.max(o.w, e.w); if ((e.last || 0) > (o.last || 0)) { o.last = e.last; o.lastOk = e.lastOk; } } }
      return out;
    }
    if (k.startsWith('wl.mycards.')) { const out = { ...mine }; for (const [id, x] of Object.entries(theirs)) if (!out[id] || (x.t || 0) > (out[id].t || 0)) out[id] = x; return out; }
    if (k === 'wl.quiz.best') { const out = { ...mine }; for (const [x, v] of Object.entries(theirs)) out[x] = Math.max(out[x] ?? 0, v); return out; }
    if (k === 'wl.reader.texts') return [...mine, ...theirs.filter(t => !mine.some(m => m.title === t.title))];
    if (Array.isArray(mine) && Array.isArray(theirs) && mine.every(x => typeof x === 'string')) return uniq([...mine, ...theirs]);
    return mine;                                              // settings, word list, etc.: keep this phone's
  }
  async function backupRestore(b, mode) {
    if (!b || b.app !== 'family-language' || !b.local) throw new Error('Not a Family Language backup');
    if (mode === 'replace') {
      const drop = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (ownKey(k)) drop.push(k); }
      drop.forEach(k => localStorage.removeItem(k));
      for (const [k, v] of Object.entries(b.local)) localStorage.setItem(k, v);
    } else {
      for (const [k, v] of Object.entries(b.local)) {
        let mine = null, theirs = null;
        try { mine = JSON.parse(localStorage.getItem(k)); } catch {}
        try { theirs = JSON.parse(v); } catch {}
        const merged = combineValue(k, mine, theirs);
        if (merged != null) localStorage.setItem(k, JSON.stringify(merged));
      }
    }
    const counts = {};
    for (const { db, store: st, key } of IDBS) if (b[key]) {
      let entries = b[key];
      if (mode !== 'replace') { const have = await idbAll(db, st); entries = Object.fromEntries(Object.entries(entries).filter(([k]) => !(k in have))); }
      await idbWrite(db, st, entries, mode === 'replace');
      counts[key] = Object.keys(entries).length;
    }
    return counts;
  }

  // Grown-up check: a quick sum kids can't easily do. Resolves true/false.
  // 🔑 secret answer: typed into the times-table box, it unlocks every grown-up page until the app is closed.
  // Only a hash is kept (synced to the family, so one answer works on every phone). sessionStorage ends when the app is closed.
  const SECRET = 'wl.gate.secret', GATE_OPEN = 'wl.gate.open';
  const gateOpen = () => sessionStorage.getItem(GATE_OPEN) === '1';
  async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('family-words|' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  const hasSecret = () => !!store.get(SECRET, null)?.h;
  async function setSecret(code) { store.set(SECRET, code ? { h: await sha(String(code).trim()), t: Date.now() } : { h: null, t: Date.now() }); }
  async function isSecret(v) { const s = store.get(SECRET, null); return !!(s?.h && v && await sha(String(v).trim()) === s.h); }
  // deleting someone's progress needs the secret answer itself (falls back to the times table if none is set)
  function master(why = 'Delete') {
    if (!hasSecret()) return grownUp(why);
    return new Promise(res => {
      const d = document.createElement('dialog');
      d.innerHTML = `<h3 style="margin-top:0">🔑 ${esc(why)}</h3>
        <p>This deletes progress, so it needs the <b>secret answer</b>.</p>
        <input type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" style="width:100%; font-size:20px">
        <div class="row" style="margin-top:12px; justify-content:flex-end"><button data-x>Cancel</button><button class="primary" data-go>OK</button></div>`;
      document.body.appendChild(d);
      const inp = $('input', d);
      const end = ok => { d.close(); d.remove(); res(ok); };
      $('[data-x]', d).onclick = () => end(false);
      $('[data-go]', d).onclick = async () => { if (await isSecret(inp.value)) end(true); else { inp.value = ''; inp.placeholder = 'That isn’t the secret answer'; inp.focus(); } };
      inp.onkeydown = e => { if (e.key === 'Enter') $('[data-go]', d).click(); };
      d.addEventListener('cancel', () => res(false));
      d.showModal(); inp.focus();
    });
  }
  function grownUp(why = 'Grown-ups only') {
    if (gateOpen()) return Promise.resolve(true);
    return new Promise(res => {
      const a = 4 + Math.floor(Math.random() * 6), b = 3 + Math.floor(Math.random() * 7);
      const d = document.createElement('dialog');
      d.innerHTML = `<h3 style="margin-top:0">🔒 ${esc(why)}</h3>
        <p>What is <b>${a} × ${b}</b>?</p>
        <input type="number" inputmode="numeric" style="width:100%; font-size:20px">
        <div class="row" style="margin-top:12px; justify-content:flex-end"><button data-x>Cancel</button><button class="primary" data-go>OK</button></div>`;
      document.body.appendChild(d);
      const inp = $('input', d);
      const end = ok => { d.close(); d.remove(); res(ok); };
      $('[data-x]', d).onclick = () => end(false);
      $('[data-go]', d).onclick = async () => {
        if (+inp.value === a * b) return end(true);
        if (await isSecret(inp.value)) { sessionStorage.setItem(GATE_OPEN, '1'); if (kidsMode()) sessionStorage.setItem(KM_UNTIL, 9e15); toast('🔓 Unlocked until you close the app'); return end(true); }
        inp.value = ''; inp.placeholder = 'Not quite, try again'; inp.focus(); };
      inp.onkeydown = e => { if (e.key === 'Enter') $('[data-go]', d).click(); };
      d.addEventListener('cancel', () => res(false));
      d.showModal(); inp.focus();
    });
  }

  // ---------- "Who's using this device?" (asked once per device on the grown-up pages) ----------
  const ME_OK = 'wl.me.ok';
  function familyNames() {
    const rem = store.get('wl.sync.remote', null), names = new Set(people());
    for (const k of store.get('wl.kids.players', []) || []) names.add(k.name);
    for (const dev of Object.values(rem?.devices || {})) for (const n of Object.keys(dev.people || {})) names.add(n);
    return [...names].filter(n => n && n !== 'Me' && !isGone(n)).sort((a, b) => a.localeCompare(b));
  }
  // move everything this device saved under the placeholder "Me" onto a real name (combining, never overwriting)
  function claimName(n) {
    const from = 'Me';
    if (n !== from) {
      for (const k of PERSON_KEYS) {
        const src = store.get(k + from, null); if (src == null) continue;
        const dst = store.get(k + n, null);
        let out;
        if (k === 'wl.wstats.' || k === 'wl.drill.stats.') {
          out = JSON.parse(JSON.stringify(dst || {}));
          for (const [id, e] of Object.entries(src)) { const o = out[id] || (out[id] = { r: 0, w: 0, src: {} }); o.r += e.r || 0; o.w += e.w || 0;
            if (e.src) { o.src ||= {}; for (const [s, x] of Object.entries(e.src)) o.src[s] = (o.src[s] || 0) + x; }
            if ((e.last || 0) > (o.last || 0)) { o.last = e.last; o.lastOk = e.lastOk; } }
        } else out = combineValue(k, dst, src);
        if (k === 'wl.pile.' && out) out._t = Date.now();
        store.set(k + n, out); store.set(k + from, null);
      }
      const a = store.get(ACT, {});
      if (a[from]) { const t = a[n] || (a[n] = {}); for (const [d, kinds] of Object.entries(a[from])) { const x = t[d] || (t[d] = {}); for (const [kd, v] of Object.entries(kinds)) x[kd] = (x[kd] || 0) + v; } delete a[from]; store.set(ACT, a); }
      store.set(PEOPLE, [...new Set([...people().filter(p => p !== from), n])]);
    } else addPerson(n);
    unGone(n); setMe(n); store.set(ME_OK, n);
    document.dispatchEvent(new CustomEvent('wl:me', { detail: n }));
  }
  function askWho(force = false) {
    return new Promise(res => {
      const names = familyNames(), cur = store.get(ME_OK, null);
      const d = document.createElement('dialog');
      d.innerHTML = `<h3 style="margin-top:0">👋 Who's using this ${/iPad|Tablet/i.test(navigator.userAgent) ? 'iPad' : 'device'}?</h3>
        <p class="muted" style="margin-top:0">Your Cards, Quiz, streak and Insights are saved under this name${window.SYNC && SYNC.on() ? ' on every synced device' : ''}. If you also play in 🎈 Kids, pick the same name.</p>
        <div style="display:flex; flex-wrap:wrap; gap:8px">${names.map(n => `<button data-n="${esc(n)}" class="${n === cur ? 'primary' : ''}" style="font-size:17px; padding:10px 14px">${esc(n)}</button>`).join('')}</div>
        <div class="row" style="margin-top:12px"><input placeholder="${names.length ? 'Or a new name' : 'Your name'}" style="flex:1; font-size:17px"><button class="primary" data-new>OK</button></div>
        <div class="row" style="margin-top:12px; justify-content:space-between"><span class="muted" style="font-size:13px">Change it any time in ⚙️ Settings.</span><button data-x>${force ? 'Cancel' : 'Later'}</button></div>`;
      document.body.appendChild(d);
      const end = n => { d.close(); d.remove(); if (n) { claimName(n); toast(`Hi ${n}! 👋`); } else if (!force) sessionStorage.setItem('wl.who.later', 1); res(n || null); };
      d.querySelectorAll('[data-n]').forEach(b => b.onclick = () => end(b.dataset.n));
      const inp = $('input', d);
      $('[data-new]', d).onclick = () => { const n = inp.value.trim(); if (n && n !== 'Me') end(n); else inp.focus(); };
      inp.onkeydown = e => { if (e.key === 'Enter') $('[data-new]', d).click(); };
      $('[data-x]', d).onclick = () => end(null);
      d.addEventListener('cancel', () => end(null));
      d.showModal();
    });
  }
  const ADULT = /\/(index\.html)?$|\/(home|lessons|flashcards|quiz|phrasebook|reader|glosser|builder|forms)\.html$/;
  document.addEventListener('DOMContentLoaded', () => {
    if (ADULT.test(location.pathname) && !store.get(ME_OK, null) && !sessionStorage.getItem('wl.who.later'))
      setTimeout(() => { if (!document.querySelector('dialog[open]')) askWho().then(n => { if (n) location.reload(); }); }, 900);
  });

  function importWords() {
    importDialog({
      title: 'Import word list',
      help: "Your app's meaning sheet (<code>id | word /ipa/ | part of speech | meaning</code>), a lexicon .md table, CSV, TSV or JSON. Every tool shares this list.",
      onText(text, name, mode) {
        const w = parseWordList(text);
        if (!w.length) { toast('No words found in that text'); return false; }
        setWords(w, mode, name); toast(`Imported ${w.length} words`);
      }
    });
  }
  function noWordsHTML() {
    return `<div class="empty-state"><p style="font-size:40px">📖</p><p><b>No words loaded yet.</b></p>
      <p>Import your word list once and every tool can use it.</p>
      <p><button class="primary" onclick="WL.importWords()">Import word list</button></p></div>`;
  }

  // Bottom sheet showing a word analysis
  function wordSheet(token) {
    let sh = $('#wlSheet');
    if (!sh) {
      sh = document.createElement('div'); sh.id = 'wlSheet'; sh.className = 'sheet';
      document.body.appendChild(sh);
      document.addEventListener('keydown', e => e.key === 'Escape' && sh.classList.remove('open'));
    }
    sh.innerHTML = '<button class="close" aria-label="Close">×</button>' + analysisHTML(analyze(token), true);
    $('.close', sh).onclick = () => sh.classList.remove('open');
    sh.classList.add('open');
  }
  function morphHTML(a) {
    return a.parts.map(p => p.type === 'root' ? esc(p.form) : `<span class="aff">${esc(p.form)}</span>`).join('<span class="sep">·</span>');
  }
  function analysisHTML(r, full) {
    if (!r.best) return `<div class="morph">${esc(r.clean || r.token)}</div>
      <p class="bad">Not found in the word list${/^[A-ZÀ-Ž]/.test(r.token) ? ' (maybe a name)' : ''}.</p>`;
    const a = r.best, e = rootEntry(a);
    const ends = a.parts.filter(p => p.type !== 'root').map(p => `<li><b>${p.type === 'prefix' ? esc(p.form) + '-' : '-' + esc(p.form)}</b> ${esc(p.rule.label)}</li>`).join('');
    const alts = full && r.all.length > 1 ? `<p class="muted">Other readings: ${r.all.slice(1).map(x => `${morphHTML(x)} (${esc(glossOf(x))})`).join(' · ')}</p>` : '';
    return `<div class="morph">${r.liaison ? `<span class="muted">${esc(r.liaison)}'</span>` : ''}${morphHTML(a)}</div>
      <div class="tag" style="margin:4px 0">${esc(glossOf(a))}</div>
      ${e ? `<div><b>${esc(e.word)}</b> ${window.AUDIO ? AUDIO.html('w:' + e.id) : ''} ${full ? cardBtn(e.id) : ''} ${e.ipa ? `<span class="ipa">/${esc(e.ipa)}/</span>` : ''} ${e.pos ? `<span class="pos">${esc(e.pos)}</span>` : ''}</div>
        <div>${e.meaning ? esc(e.meaning) : '<i class="muted">no meaning yet</i>'}</div>` : ''}
      ${a.compound ? `<p class="muted">Guessed as a compound: ${a.parts.filter(p => p.type === 'root').map(p => `<b>${esc(p.entry.word)}</b> (${esc(p.entry.meaning || '?')})`).join(' + ')}. Not in the list as one word.</p>` : ''}
      ${a.irregular ? `<p class="muted">Irregular form.</p>` : ''}
      ${full && e && paradigm(e).length ? `<details style="margin-top:8px"><summary style="cursor:pointer; font-weight:700">📐 All forms of ${esc(e.word)}</summary>${formsHTML(e)}</details>` : ''}
      ${full && e && normCard(r.clean || r.token) !== normCard(e.word) ? `<p style="margin:8px 0 0">${formCardBtn(r.clean || r.token, glossOf(a), a.parts.map(p => p.type === 'root' ? p.form : p.type === 'prefix' ? p.form + '-' : '-' + p.form).join(' '))} <span class="muted" style="font-size:13px">make a card for this exact form</span></p>` : ''}
      ${r.liaison ? `<p class="muted">${esc(r.liaison)}' is a liaison from the word before.</p>` : ''}
      ${ends ? `<ul style="margin:6px 0; padding-left:18px">${ends}</ul>` : ''}${alts}`;
  }
  const tokenRe = /[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)?/gu;
  // Wrap words in a text with tappable spans
  function tappable(text) {
    let out = '', last = 0;
    for (const m of text.matchAll(tokenRe)) {
      out += esc(text.slice(last, m.index)) + `<span class="tw" data-w="${esc(m[0])}">${esc(m[0])}</span>`;
      last = m.index + m[0].length;
    }
    return out + esc(text.slice(last));
  }

  // ---------- auto-load a word list file sitting next to the pages ----------
  // When the tools are served (GitHub Pages etc.), every page checks for wordlist.txt / words.json.
  // If the file changed since last time, it replaces the stored list. Opened as file://, browsers block this.
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + ':' + s.length; }
  async function autoload() {
    if (location.protocol === 'file:') return;
    for (const f of ['wordlist.txt', 'words.json']) {
      try {
        const r = await fetch(f, { cache: 'no-store' });
        if (!r.ok) continue;
        const text = await r.text();
        const h = hash(text);
        if (lib.srcHash === h && lib.words.length) return;
        const w = parseWordList(text);
        if (!w.length) continue;
        setWords(w, 'replace', '');
        lib.srcHash = h; store.set(KEY, { ...lib, words: lib.words.map(({ id, word, ipa, pos, meaning }) => ({ id, word, ipa, pos, meaning })) });
        toast(`Word list updated (${w.length} words)`);
        return;
      } catch {}
    }
  }
  setTimeout(autoload, 0);

  // ---------- installable app + offline (service worker) ----------
  // When a new version is uploaded, the service worker downloads it in the background;
  // once it's ready, a banner offers a refresh.
  let swReg = null;
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(reg => {
      swReg = reg;
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing; if (!nw) return;
        nw.addEventListener('statechange', () => { if (nw.state === 'activated' && hadController) showUpdateBanner(); });
      });
      const check = () => navigator.onLine && reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
      setInterval(check, 30 * 60e3);
    }).catch(() => {});
  }
  async function checkForUpdate() { if (!swReg) return false; try { await swReg.update(); return true; } catch { return false; } }
  function showUpdateBanner() {
    if (document.getElementById('updBanner')) return;
    const b = document.createElement('div'); b.id = 'updBanner';
    b.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(74px + env(safe-area-inset-bottom));z-index:70;background:var(--accent);color:#fff;border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center;box-shadow:0 6px 20px rgba(0,0,0,.25);font-size:15px';
    b.innerHTML = '<span style="flex:1">✨ A new version of the app is ready.</span><button style="background:#fff;color:var(--accent);border:0;font-weight:700">Refresh</button><button aria-label="Later" style="background:none;border:0;color:#fff;font-size:18px">×</button>';
    b.children[1].onclick = () => location.reload();
    b.children[2].onclick = () => b.remove();
    document.body.appendChild(b);
  }
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; showInstall(); });
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
  function showInstall() {
    if (standalone() || document.getElementById('installBtn')) return;
    const navEl = document.querySelector('nav.tools'); if (!navEl) return;
    const a = document.createElement('a'); a.href = '#'; a.id = 'installBtn'; a.textContent = '📲 Install';
    a.onclick = async e => {
      e.preventDefault();
      if (installEvt) { installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; a.remove(); }
      else toast('In Safari: tap the Share button, then “Add to Home Screen”.');
    };
    navEl.prepend(a);
  }
  document.addEventListener('DOMContentLoaded', () => { if (isIOS() && !standalone() && /^https:$/.test(location.protocol)) showInstall(); });

  const VERSION = 'v29 · 2026-12-01';
  window.WL = {
    VERSION, checkForUpdate,
    store, fold, soundKey, esc, $, $$, isVowel,
    parseWordList, setWords, words, defined, find, get lib() { return lib; },
    stars, toggleStar, RULES, analyze, glossOf, rootEntry, shortMeaning, build, variantFor,
    toast, download, mountNav, importDialog, importWords, noWordsHTML, grownUp, master, slug, mix, mixBar, famGoal, famCount, setFamGoal, famRingHTML, famCheck, familyNames, hasSecret, setSecret, gateOpen, trashPerson, trashList, restorePerson, askWho, claimName, familyNames,
    recordChanges, changes, markChangesSeen, newDot, backupExport, backupRestore, combineValue, unGone, isGone,
    wordResult, wordStats, drillResult, drillStats,
    people, addPerson, me, setMe, day, log, activity, activityRaw, streak, kidsMode, kidsLocked, setKidsMode: on => { store.set(KM, !!on); if (!on) sessionStorage.removeItem(KM_UNTIL); }, theme, setTheme, textSize, setTextSize, goal, weekGoal, isKid, setGoal, todayCount, weekCount, ringHTML, goalDialog, celebrate, myCards, addMyCard, delMyCard, cardBtn, formCardBtn, paradigm, formsHTML, isVerb, isFamily, pile, pileAdd, pileRemove, renamePersonData, deletePersonData, wordOfDay, phraseOfDay, personAvatar, setPersonAvatar, avatarDialog,
    wordSheet, analysisHTML, morphHTML, tappable, tokenRe,
  };
  document.addEventListener('DOMContentLoaded', mountNav);
  document.addEventListener('DOMContentLoaded', () => mixBar());
  window.addEventListener('hashchange', () => { if (!mix.active()) document.getElementById('mixbar')?.remove(); else mixBar(); });
  window.addEventListener('hashchange', () => { const n = document.querySelector('nav.tabbar'); if (n && kidsLocked()) n.outerHTML = nav(); });
})();
