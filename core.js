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

  // ---------- the new names (v2.9.2, Chilly 2026-12-24): Talo -> Hadzia, monfumo -> Madzeria ----------
  // The two word rows are put right here until a newer word list has them, and stories the family added are shown with the
  // new names (their id stays, so read marks and sync still match). Recordings are found by the text of the line.
  const newNames = s => typeof s === 'string' ? s.replace(/\bTalo\b/g, 'Hadzia').replace(/\b[Mm]onfumo\b/g, 'Madzeria') : s;
  const NAMEROW = { w5583: ['talo', { word: 'hadzia', ipa: 'çadzia', meaning: 'Hadzia (the name of our language)' }], w0005: ['monfumo', { word: 'madzeria', ipa: 'madzeʁia', meaning: "Madzeria (the town's name)" }] };
  const nameRows = ws => { for (const w of ws || []) { const n = NAMEROW[w.id]; if (n && String(w.word).toLowerCase() === n[0]) Object.assign(w, n[1]); } return ws; };
  const TEXTS = 'wl.reader.texts', get0 = store.get;
  store.get = (k, d) => { const v = get0(k, d); return k === TEXTS && Array.isArray(v) ? v.map(t => t && !t.builtin ? { ...t, id: t.id || t.title, title: newNames(t.title), lines: (t.lines || []).map(l => l && typeof l === 'object' ? { ...l, jo: newNames(l.jo), en: newNames(l.en) } : l) } : t) : v; };

  // ---------- library ----------
  let lib = store.get(KEY, { name: '', words: [], importedAt: null }); nameRows(lib.words);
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
    nameRows(words); const before = lib.words;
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
    reindex(); rootCache.clear(); ipaCache.clear(); knownMemo.clear(); strengthMemo.clear();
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
  function applyTextSize() { window.TABSIZE?.(); const z = textSize() * (window.TABZ || 1), d = document.documentElement; d.style.zoom = z === 1 ? '' : z; d.style.setProperty('--tz', z);
    d.style.setProperty('--bz', Math.min(1, Math.min(innerWidth, screen.width) / z / 345).toFixed(3)); }   // --bz keeps the six things in the top bar on one line with big text or a narrow phone
  addEventListener('resize', applyTextSize);
  function setTextSize(z) { store.set(TS, z); applyTextSize(); }
  applyTextSize();

  // ---------- light / dark (per device): auto follows the phone; light or dark overrides every page's dark-mode rules ----------
  const THEME = 'wl.theme';
  const theme = () => store.get(THEME, 'auto') || 'auto';
  const darkRules = [], scanned = new Set();
  function applyTheme() {
    const t = document.documentElement.getAttribute('data-look') === 'jasmine' ? 'dark' : theme();   // Jasmine night is always dark
    for (const sh of document.styleSheets) {
      if (scanned.has(sh)) continue;
      let rules; try { rules = sh.cssRules; } catch { continue; }   // not loaded yet: try again on load
      scanned.add(sh);
      for (const r of rules || []) if (r instanceof CSSMediaRule && /prefers-color-scheme:\s*dark/.test(r.media.mediaText)) darkRules.push([r, r.media.mediaText]);
    }
    for (const [r, orig] of darkRules) r.media.mediaText = t === 'light' ? 'not all' : t === 'dark' ? 'all' : orig;
    document.documentElement.style.colorScheme = t === 'auto' ? '' : t;
  }
  function setTheme(t) { store.set(THEME, t); applyTheme(); document.dispatchEvent(new CustomEvent('wl:look')); }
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
  function toast(msg, href) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; }
    t.onclick = href ? () => { location.href = href; } : null; t.style.cursor = href ? 'pointer' : '';
    const host = document.querySelector('dialog[open]') || document.body;   // a modal dialog covers everything else
    if (t.parentNode !== host) host.appendChild(t);
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), href ? 4500 : 2400);
  }
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  // ---------- bottom tab bar (v2.5.0): Learn · Talk · Family, and the 🔎 Lookup button at the right end ----------
  // Each tab also lights up for the pages that belong to it. Admin pages belong to 👑 Manage (the crown in the top bar, shell.js).
  const TABS = [['learn.html', 'learn', 'Learn', ['home.html', 'lessons.html', 'sheet.html', 'flashcards.html', 'quiz.html', 'pile.html', 'check.html', 'new.html', 'lesson.html', 'alphabet.html', 'reader.html', 'index.html', 'grammar.html']],
    ['talk.html', 'talk', 'Talk', ['phrasebook.html']], ['progress.html', 'fam', 'Family', ['conquest.html', 'talpals.html']]];
  const MANAGE_PAGES = ['manage.html', 'workshop.html', 'forms.html', 'builder.html', 'glosser.html', 'insights.html', 'storywords.html', 'reports.html', 'grading.html', 'record.html', 'testing.html'];
  // the kids app (games.html) has its own three tabs
  const KTABS = [['games', '🎮', 'Games'], ['home', '🏠', 'Learn'], ['pals', '🐾', 'Pals']];   // v2.3.6: three tabs (Trophies + Decorate live in Pals, Missions is a card on Learn)
  const here = () => location.pathname.split('/').pop() || 'index.html';
  const dotHTML = n => n ? `<span class="tabdot">${n > 9 ? '9+' : n}</span>` : '';
  const reportsNew = () => +(store.get('wl.reports.badge', 0) || 0);
  function kidsTab() {
    const h = location.hash.replace(/^#/, '').split(/[-/]/)[0];
    return { games: 'games', play: 'games', pals: 'pals', trophies: 'pals', decorate: 'pals' }[h] || 'home';
  }
  function nav() {
    const h = here();
    if (kidsLocked() || h === 'games.html') {
      const on = kidsTab();
      return `<nav class="tabbar kids">${KTABS.map(([k, ic, l]) => `<a href="games.html#${k}" data-ktab="${k}" class="${k === on ? 'on' : ''} ${k === 'home' ? 'khome' : ''}"><span class="ic">${ic}</span>${l}</a>`).join('')}</nav>`;
    }
    // where this page belongs: grammar's Say it / Write and check are Talk's, its drills and Rule book are Learn's
    const talky = h === 'grammar.html' && /^#(say|write)/.test(location.hash);
    const tab = MANAGE_PAGES.includes(h) ? null : talky ? TABS[1] : TABS.find(([f, , , also]) => f === h || also.includes(h));
    const b = store.get('wl.sheets.badge', null), dot = { 'learn.html': b?.graded || 0, 'talk.html': +(store.get('wl.board.new', 0) || 0) };
    const A = window.ART, icon = (n, on) => A ? A.ic(n, 31, on ? 'var(--tab-on)' : 'var(--muted)', on ? 'var(--tab-on2)' : 'var(--line)', 'var(--panel)') : '';
    return `<nav class="tabbar v25">${TABS.map(([f, ic, l]) => { const on = !!tab && tab[0] === f; return `<a href="${f}" data-tab="${ic}" class="${on ? 'on' : ''}"${on ? ' aria-current="page"' : ''}><span class="ic">${icon(ic, on)}</span>${dotHTML(dot[f])}<span class="tl0">${l}</span></a>`; }).join('')}
      ${window.SHELL?.lookOK?.() ? `<button class="lookbtn" data-lookup aria-label="Look up a word">${A ? A.ic('lens', 30, 'var(--on5)', '#fff') : '🔎'}</button>` : ''}</nav>`;
  }
  // v2.4.1: no autocorrect / auto-capitals / spell check when typing (iPhones kept "fixing" Hadzia words). Add data-ac="on" to keep them.
  const noAC = el => { if (el.dataset?.ac === 'on' || el.type === 'password' || el.dataset?.acDone) return; el.setAttribute('autocorrect', 'off'); el.setAttribute('autocapitalize', 'off'); el.setAttribute('spellcheck', 'false'); if (!el.hasAttribute('autocomplete')) el.setAttribute('autocomplete', 'off'); el.dataset.acDone = '1'; };
  const sweepAC = root => { if (root.matches?.('input, textarea')) noAC(root); root.querySelectorAll?.('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]), textarea, [contenteditable]').forEach(noAC); };
  document.addEventListener('focusin', e => { if (e.target.matches?.('input, textarea, [contenteditable]')) noAC(e.target); }, true);
  const startAC = () => { sweepAC(document); new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && sweepAC(n)))).observe(document.body, { childList: true, subtree: true }); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', startAC) : startAC();

  // v2.4.1: ⚔️ Conquest nudge on every page: when the other player moves (or challenges you), a toast once and a red dot on the Family tab until you open the game
  function cqNudge() {
    try {
      const meN = WL.me(); if (!meN || /(conquest|games)\.html$/.test(location.pathname)) return;
      const read = k => { try { return JSON.parse(localStorage.getItem(k))?.ev || []; } catch { return []; } };
      const theirs = [], mine = read('talo.conquest.p.' + meN);
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('talo.conquest.p.') && k !== 'talo.conquest.p.' + meN) theirs.push(...read(k)); }
      const gone = new Set([...theirs, ...mine].filter(e => e.k === 'cancel').map(e => e.gid));
      const games = new Set([...theirs, ...mine].filter(e => e.k === 'new' && !gone.has(e.gid) && (e.A === meN || e.B === meN)).map(e => e.gid));
      const KINDS = ['new', 'accept', 'decline', 'claim', 'take', 'flag', 'settle'];
      const news = t => theirs.filter(e => games.has(e.gid) && e.by !== meN && e.at > t && KINDS.includes(e.k));
      const unseen = news(+localStorage.getItem('talo.conquest.opened') || 0), fresh = news(+localStorage.getItem('talo.conquest.toasted') || 0);
      document.documentElement.classList.toggle('cqnew', unseen.length > 0);
      if (fresh.length) {
        const e = fresh[fresh.length - 1], who = e.by;
        toast(e.k === 'new' ? `⚔️ ${who} challenged you to Conquest! Tap to see` : `⚔️ ${who} made ${fresh.length > 1 ? fresh.length + ' moves' : 'a move'} in Conquest · tap to play`, 'conquest.html');
        localStorage.setItem('talo.conquest.toasted', String(Date.now()));
      }
    } catch {}
  }
  document.addEventListener('wl:synced', cqNudge);
  setTimeout(cqNudge, 1500);

  document.addEventListener('click', e => { if (e.target.closest('[data-report]')) { e.preventDefault(); reportSheet(); } });
  // kids-only devices: 🔒 Grown-ups unlocks everything for 15 minutes; 🔒 Back to kids mode / Lock ends it (and the secret answer's unlock)
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-grownup]')) { e.preventDefault();
      if (await grownUp('Grown-ups')) { if (!gateOpen()) sessionStorage.setItem(KM_UNTIL, Date.now() + GROWN_MIN * 60000); location.href = 'learn.html'; } }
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
  // a dialog closed (or was removed) while its box had focus: no focusout fires, so bring the bar back here (v2.0.4: Settings lost its tabs after the grown-up gate)
  const kbCheck = () => { clearTimeout(kbT); kbT = setTimeout(() => { if (!document.activeElement?.matches?.('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea')) document.body.classList.remove('kb'); }, 350); };
  document.addEventListener('close', kbCheck, true);
  document.addEventListener('cancel', kbCheck, true);
  // iPhone Safari sends no focusout when a focused box is removed with its dialog: watch for removals too
  const kbWatch = () => new MutationObserver(ms => { if (document.body.classList.contains('kb') && ms.some(m => m.removedNodes.length)) kbCheck(); }).observe(document.body, { childList: true });
  document.body ? kbWatch() : document.addEventListener('DOMContentLoaded', kbWatch);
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
      if ((dayDone && !isKid(person)) && !weekDone) document.dispatchEvent(new CustomEvent('wl:goal', { detail: person }));   // v2.5.0: no pop-up for a grown-up's points; closing the ring is the moment (shell.js)
      else if (dayDone || weekDone) { toast(weekDone ? `🏆 ${person}'s weekly goal done! (${wg})` : `🎯 ${person}'s daily goal done! (${g})`);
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
  // ---------- ▶ Review (step 1 of Tonight): Cards → fill the gap → a word quiz, only words you've met ----------
  // State per device and day: wl.mix = { day, who, done: [step ids], n: {step: count} }. A page in Review has #mix… in its address.
  const MIX = 'wl.mix';
  const MIX_STEPS = [
    { id: 'cards', href: 'flashcards.html#mix', ic: '🃏', label: 'Cards', what: 'due cards and missed words', unit: ['card', 'cards'] },
    { id: 'phrases', href: 'quiz.html#mix-phrases', ic: '✍️', label: 'Phrases', what: 'fill the gap in lesson phrases', unit: ['phrase', 'phrases'] },
    { id: 'words', href: 'quiz.html#mix-words', ic: '🔤', label: 'Words', what: 'a quiz on words you know', unit: ['word', 'words'] },
  ];
  function mixState() { const s = store.get(MIX, null); return s && s.day === day() && s.who === me() ? { n: {}, ...s } : { day: day(), who: me(), done: [], n: {} }; }
  const mix = {
    steps: MIX_STEPS,
    state: mixState,
    next() { const s = mixState(); return MIX_STEPS.find(x => !s.done.includes(x.id)) || null; },
    done(id, n) { const s = mixState(); if (!s.done.includes(id)) s.done.push(id); if (n != null) s.n[id] = (s.n[id] || 0) + n; store.set(MIX, s);
      if (!mix.next() && n != null) { toast('🎉 Review done!'); celebrate(); } },
    isDone: () => !mix.next(),
    summary() { const s = mixState(); return MIX_STEPS.filter(x => s.n[x.id]).map(x => `${s.n[x.id]} ${x.unit[s.n[x.id] === 1 ? 0 : 1]}`).join(', '); },
    active: () => /^#mix/.test(location.hash),
    // what a step's last screen shows: the next step, or "Review done"
    nextHTML(id, n) {
      mix.done(id, n || 0); const nx = mix.next();
      return `<div class="mixnext">${nx ? `<a href="${nx.href}"><button class="primary" style="width:100%; padding:14px; font-size:17px">Next in Review: ${nx.ic} ${esc(nx.label)} ›</button></a>`
        : `<p style="font-size:18px; margin:6px 0">🎉 <b>Review done!</b></p><a href="learn.html"><button class="primary" style="width:100%; padding:14px; font-size:17px">▶ Back to Today</button></a>`}</div>`;
    },
  };
  // a slim bar at the top of a page that is a step of Review
  function mixBar() {
    if (!mix.active() || document.getElementById('mixbar')) return;
    const i = MIX_STEPS.findIndex(x => location.href.endsWith(x.href.split('/').pop())); if (i < 0) return;
    const b = document.createElement('div'); b.id = 'mixbar'; b.className = 'mixbar';
    b.innerHTML = `<span class="grow">▶ Review · ${i + 1} of ${MIX_STEPS.length} · ${esc(MIX_STEPS[i].label)}</span><a href="learn.html" class="glink">Stop</a>`;
    document.body.prepend(b);
  }
  // 🐢 my pace: each person picks how long Review is and how many new words a night (synced, newest wins)
  const PACE = 'wl.pace';
  const PACES = { short: { label: 'Short', min: '~10 min', cards: 10, gap: 3, words: 5 }, normal: { label: 'Normal', min: '~15 min', cards: 20, gap: 5, words: 10 }, long: { label: 'Long', min: '~25 min', cards: 35, gap: 8, words: 15 } };
  function pace(p = me()) { const x = (store.get(PACE, {}) || {})[p] || {}; return { len: PACES[x.len] ? x.len : 'normal', nw: [3, 5, 10].includes(x.nw) ? x.nw : 5, ...PACES[PACES[x.len] ? x.len : 'normal'] }; }
  function setPace(p, len, nw) { const all = store.get(PACE, {}) || {}, o = all[p] || {}; all[p] = { len: len ?? o.len ?? 'normal', nw: nw ?? o.nw ?? 5, t: Date.now() }; store.set(PACE, all); }

  // ---------- 🎨 look (v2.0.8): each grown-up picks one; synced per person (newest wins). look.js applies it before the page draws ----------
  const LOOK = 'wl.look';
  const LOOKS = { bright: { label: 'Bright', note: 'Playful', bg: '#fff7ec', dots: ['#4b3fc7', '#ffc23d', '#e8513f'], font: 'Poppins, system-ui', bar: '#4b3fc7' },
    terrace: { label: 'Terrace', note: 'Playful · warm', bg: '#fbf4e8', dots: ['#b9482a', '#f2c14e', '#5f6d27'], font: 'Poppins, system-ui', bar: '#b9482a' },
    olive: { label: 'Olive grove', note: 'Cozy · olive hills', bg: '#f7f1e5', dots: ['#56652a', '#a94e34', '#ebeed8'], font: 'Lora, Georgia, serif', bar: '#56652a' },
    sea: { label: 'Sea', note: 'Playful · blues', bg: '#eef5fb', dots: ['#1f5fae', '#39a0a8', '#ffc94a'], font: 'Poppins, system-ui', bar: '#1f5fae' },
    blossom: { label: 'Blossom', note: 'Soft · flowers', bg: '#fdf3f5', dots: ['#b8406e', '#f2a7c3', '#5f8a4e'], font: 'Lora, Georgia, serif', bar: '#b8406e' },
    mono: { label: 'Mono', note: 'Plain · a dash of color', bg: '#f4f4f2', dots: ['#111111', '#ffd400', '#e0262f'], font: 'Poppins, system-ui', bar: '#111111' },
    lavender: { label: 'Lavender', note: 'Purple hills', bg: '#f8f4ff', dots: ['#6a44b8', '#ffd35c', '#a13a72'], font: 'Poppins, system-ui', bar: '#6a44b8' },
    citrus: { label: 'Citrus', note: 'Lemon and leaf', bg: '#fffdeb', dots: ['#2f7a3a', '#ffd21f', '#b84a08'], font: 'Poppins, system-ui', bar: '#2f7a3a' },
    apricot: { label: 'Apricot', note: 'Warm sunset', bg: '#fff5ee', dots: ['#b83a4b', '#ffbd59', '#2c7078'], font: 'Poppins, system-ui', bar: '#b83a4b' },
    jasmine: { label: 'Jasmine night', note: 'Always dark', bg: '#20264d', dots: ['#ffd66b', '#b3406a', '#8cc8ff'], font: 'Poppins, system-ui', bar: '#131735', dark: true } };
  function look(p = me()) { const x = (store.get(LOOK, {}) || {})[p]; return x && LOOKS[x.k] ? x.k : 'bright'; }
  function applyLook() {
    const k = look(); document.documentElement.setAttribute('data-look', k);
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', window.SHELL?.sky ? SHELL.sky() : LOOKS[k].bar);
    applyTheme();
  }
  function setLook(p, k) { if (!LOOKS[k]) return; const all = store.get(LOOK, {}) || {}; all[p] = { k, t: Date.now() }; store.set(LOOK, all); applyLook(); document.dispatchEvent(new CustomEvent('wl:look')); }
  if (here() !== 'games.html') { applyLook(); document.addEventListener('wl:synced', applyLook); document.addEventListener('wl:me', applyLook); }

  // ---------- ✨ animations (v2.0.10): per phone; phones set to Reduce Motion never animate ----------
  const MOTION = 'wl.motion';
  const motion = () => store.get(MOTION, 'on') === 'off' ? 'off' : 'on';
  const moving = () => motion() === 'on' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function setMotion(v) { store.set(MOTION, v === 'off' ? 'off' : 'on'); document.documentElement.setAttribute('data-motion', motion()); }
  // arrival: wait until the page stops redrawing (quiet 120 ms, at most 700 ms), then play the animations once
  (() => {
    const H = document.documentElement;
    if (!H.classList.contains('enter')) return;
    if (!moving()) { H.classList.remove('enter'); return; }
    const t0 = Date.now(); let quiet, done = false;
    const go = () => { if (done) return; done = true; ob.disconnect(); H.classList.remove('enter'); H.classList.add('arrive');
      // a later redraw (new cards) just shows, no replay
      const ob2 = new MutationObserver(ms => { if (ms.some(x => [...x.addedNodes].some(n => n.nodeType === 1 && (n.matches('.card') || n.querySelector?.('.card'))))) { H.classList.remove('arrive'); ob2.disconnect(); } });
      const m = document.querySelector('main'); if (m) ob2.observe(m, { childList: true, subtree: true });
      setTimeout(() => { H.classList.remove('arrive'); ob2.disconnect(); }, 1300); };
    const poke = () => { clearTimeout(quiet); quiet = setTimeout(go, Date.now() - t0 > 580 ? 0 : 120); };
    const ob = new MutationObserver(poke);
    const watch = () => { const m = document.querySelector('main'); if (m) ob.observe(m, { childList: true, subtree: true }); poke(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
    setTimeout(go, 700);
  })();
  // 🔥 the streak flame pops when the streak went up since this phone last showed it
  window.addEventListener('load', () => setTimeout(() => {
    const f = document.querySelector('.flame[data-days]'); if (!f) return;
    const n = +f.dataset.days, k = 'wl.streak.seen.' + me(), was = +(store.get(k, 0) || 0);
    if (n > was) { store.set(k, n); if (was) f.classList.add('pop'); }
  }, 450));
  // ---------- 🆕 new words (v2.1): wl.words.added = { wordId: time first seen } (this phone) ----------
  const NEWW = 'wl.words.added';
  // the first run seeds batches 17–19 (2026-12-02: 211 words), so they show as new from the start
  if (!store.get(NEWW, null)) { const t0 = Date.parse('2026-12-02T12:00:00'), s = {};
    for (const n of [5304,5457,5446,4870,5046,5787,5751,5310,5641,5074,5296,5832,5397,5730,5799,4910,4971,4912,5447,5273,4908,5250,5302,5242,5330,1435,1421,5443,5784,521,455,31,317,1885,1189,838,574,76,980,2474,1133,5170,5035,636,5696,611,2292,5305,2108,2031,2200,2182,2180,2579,5223,2415,2116]) s['w' + String(n).padStart(4, '0')] = t0;
    store.set(NEWW, s); }
  // batch 17–19 derived words and loans got new ids w5870 and up: add them once the list is loaded
  function seedRange() {
    if (store.get('wl.words.seeded', false) || !lib.words.length) return;
    const t0 = Date.parse('2026-12-02T12:00:00'), add = store.get(NEWW, {}) || {};
    for (const w of lib.words) { const n = +String(w.id).slice(1); if (n >= 5870 && n <= 6023 && w.meaning && !add[w.id]) add[w.id] = t0; }
    store.set(NEWW, add); store.set('wl.words.seeded', true);
  }
  function newWords(days = 0) {
    seedRange();
    const add = store.get(NEWW, {}) || {}, since = days ? Date.now() - days * 864e5 : 0;
    return defined().filter(w => add[w.id] && add[w.id] >= since).map(w => ({ ...w, added: add[w.id] })).sort((a, b) => b.added - a.added || (a.word > b.word ? 1 : -1));
  }

  // ---------- 📝 what's new, once per phone after an update (v2.1) ----------
  setTimeout(() => {   // after core.js has finished (VERSION is declared further down)
    const pg = here(), K = 'wl.version.seen', v = VERSION.split(' ')[0];
    if (pg === 'games.html' || kidsLocked()) return;
    const was = store.get(K, null);
    if (was === v) return;
    store.set(K, v);
    if (store.get(ME, null) && !isKid(store.get(ME, null)) && !(store.get('wl.tour', null) || {})[store.get(ME, null)]) return;   // someone who hasn't had the tour gets that on Learn, not this list too; the list stays in Settings → What's new
    if (!was && !store.get(ME, null)) return;           // a brand-new phone: nothing to compare (phones from before v2.1 have no record but do have a person)
    let tries = 0;
    const show = () => {
      if (document.querySelector('dialog[open]')) { if (++tries < 40) setTimeout(show, 1500); return; }   // wait for any other question first
      const CL = window.CHANGELOG || [], at = CL.findIndex(d => d.version === was);
      const days = CL.slice(0, at > 0 ? Math.min(at, 2) : 1);   // the days since the last version this phone saw (or just the newest)
      if (!days.length) return;
      const d = document.createElement('dialog');
      d.style.cssText = 'width:min(92vw, 440px); max-height:82vh; display:flex; flex-direction:column; padding:18px';
      d.innerHTML = `<h2 style="margin:0 0 4px">📝 What's new · ${esc(v)}</h2><div class="muted" style="font-size:13px; margin-bottom:8px">The app updated on this phone.</div>
        <div style="flex:1; min-height:0; overflow:auto; outline:none">${days.map(dy => dy.groups.map(([t, items]) => `<p style="margin:10px 0 4px"><b>${esc(t)}</b></p><ul style="margin:0; padding-left:20px">${items.map(i => `<li style="margin:3px 0">${esc(i).replace(/&lt;(\/?i)&gt;/g, '<$1>')}</li>`).join('')}</ul>`).join('')).join('')}</div>
        <div class="row" style="margin-top:12px"><button class="primary grow" data-ok autofocus>Got it</button></div>`;
      document.body.appendChild(d); d.querySelector('[data-ok]').onclick = () => { d.close(); d.remove(); };
      try { d.showModal(); } catch { d.setAttribute('open', ''); }
    };
    const go = () => { if (window.CHANGELOG) return setTimeout(show, 900);
      const s = document.createElement('script'); s.src = 'changelog.js'; s.onload = () => setTimeout(show, 900); document.head.appendChild(s); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }, 0);

  // ← back link on pages that don't draw their own: back to the hub you came from (Learn, Talk, Family, Manage, Workshop, Settings),
  // with the sub-tab you were on. v2.5.0: every page has one, since there is no ☰ More tab any more.
  const HUBS = { 'learn.html': 'Learn', 'talk.html': 'Talk', 'progress.html': 'Family', 'manage.html': 'Manage', 'workshop.html': 'Workshop', 'settings.html': 'Settings' };
  const HOMEOF = { 'index.html': 'learn.html#library', 'phrasebook.html': 'learn.html#library', 'pile.html': 'learn.html#library', 'new.html': 'learn.html#library', 'reader.html': 'learn.html#library', 'storywords.html': 'workshop.html',
    'quiz.html': 'learn.html#practise', 'flashcards.html': 'learn.html#practise', 'alphabet.html': 'learn.html#practise', 'check.html': 'learn.html#practise', 'grammar.html': 'learn.html#practise', 'lessons.html': 'learn.html#lessons',
    'lesson.html': 'learn.html#lessons', 'sheet.html': 'learn.html#lessons', 'talpals.html': 'progress.html', 'conquest.html': 'progress.html', 'record.html': 'manage.html', 'grading.html': 'manage.html', 'reports.html': 'manage.html', 'insights.html': 'manage.html',
    'workshop.html': 'manage.html', 'forms.html': 'workshop.html', 'builder.html': 'workshop.html', 'glosser.html': 'workshop.html', 'testing.html': 'manage.html', 'settings.html': 'learn.html' };
  const HUBK = 'wl.hub';   // the last hub (with its sub-tab) this session
  function saveHub() { const h = here(); if (HUBS[h] && h !== 'settings.html' && h !== 'workshop.html') try { sessionStorage.setItem(HUBK, h + location.hash); } catch {} }
  function backHref() {
    const pg = here(), K = 'wl.back.' + pg, last = sessionStorage.getItem(HUBK) || ''; let from = '';
    try { const r = document.referrer && new URL(document.referrer); if (r && r.origin === location.origin) from = r.pathname.split('/').pop() || 'index.html'; } catch {}
    if (HUBS[from]) sessionStorage.setItem(K, last.split('#')[0] === from ? last : from);
    return sessionStorage.getItem(K) || HOMEOF[pg] || 'learn.html';
  }
  (() => {
    const pg = here(); saveHub(); window.addEventListener('hashchange', saveHub);
    if (HUBS[pg] && pg !== 'workshop.html' || pg === 'games.html' || pg === 'conquest.html') return;
    const to = backHref(), name = HUBS[to.split('#')[0]] || 'Learn';
    const put = () => { if (document.querySelector('.back')) return;
      const h = document.querySelector('header:not(.topbar)') || document.querySelector('main');
      const a = document.createElement('a'); a.className = 'back autoback'; a.href = to; a.innerHTML = '<span aria-hidden="true">‹</span> ' + esc(name);
      if (h?.matches('header')) h.prepend(a); else if (h) h.before(a); };
    const late = () => setTimeout(put, 60);   // pages that draw their own ← do it right away
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', late); else late();
  })();

  // page titles: the drawn look drops the emoji in front of a page's big title (the tab icons carry it now)
  function tidyTitles() {
    for (const h of document.querySelectorAll('.hdr h1, header h1, h1#title')) {
      const n = h.firstChild; if (!n || n.nodeType !== 3) continue;
      const t = n.textContent.replace(/^\s*\p{Extended_Pictographic}\uFE0F?\s*/u, ''); if (t !== n.textContent) n.textContent = t;
    }
  }
  if (here() !== 'games.html') {
    let q = 0; const tick = () => { q = 0; tidyTitles(); };
    new MutationObserver(() => { if (!q) q = requestAnimationFrame(tick); }).observe(document.documentElement, { childList: true, subtree: true });
  }

  // ---------- 📚 known words (F1): what each person has met ----------
  // grown-ups: lesson words and phrase words up to this week + every word in a story they finished + cards rated Easy (or learned);
  // kids: words they got right in games and missions (4+ right, mostly right). wl.known.<person> = { stories: { id: time } } (synced).
  const KNOWN = p => 'wl.known.' + p;
  const rootCache = new Map();
  function rootOf(tok) {
    const k = String(tok).toLowerCase();
    if (rootCache.has(k)) return rootCache.get(k);
    const r = rootEntry(analyze(tok).best); rootCache.set(k, r); return r;
  }
  const tokensOf = text => [...String(text || '').matchAll(tokenRe)].map(m => m[0]);
  function readLog(p) { return store.get(KNOWN(p), null) || { stories: {} }; }
  // 📅 weekly recap helpers (v2.1.2): the recap week is this week on Sundays, last week otherwise (Mon–Sun day keys)
  function recapDays(t = new Date()) { const dow = (t.getDay() + 6) % 7, mon = new Date(t); mon.setDate(t.getDate() - dow - (dow === 6 ? 0 : 7));
    return Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return day(d); }); }
  const storiesReadIn = (p, keys) => Object.values(readLog(p).stories || {}).filter(t => keys.includes(day(new Date(t)))).length;
  const phrasesSaidIn = (p, keys) => keys.filter(k => ticksFor(k).some(x => x.name === p)).length;
  function markWeek(p, n) { if (!p || !n) return; const x = readLog(p); (x.weeks ||= {})[n] = Date.now(); x._t = Date.now(); store.set(KNOWN(p), x); }
  function markStoryRead(p, id) { if (!p || !id) return; const x = readLog(p); x.stories ||= {}; x.stories[id] = Date.now(); x._t = Date.now(); store.set(KNOWN(p), x); knownMemo.clear(); }
  const knownMemo = new Map();
  function knownList(p = me()) {
    const L = window.LESSONS, cards = store.get('wl.cards.state.' + p, null)?.cards || {}, log = readLog(p);
    const sig = [lib.words.length, window.ROAD ? ROAD.week(p) : L?.currentN?.(), L?.load?.().length, Object.keys(cards).length, Object.keys(log.stories || {}).length, Object.keys(log.placed || {}).length, JSON.stringify(wordStats(p)).length, isKid(p)].join('|');
    const hit = knownMemo.get(p); if (hit && hit.sig === sig) return hit.list;
    const out = new Map();
    const add = (e, src, week, t) => { if (e && e.meaning && !out.has(e.id)) out.set(e.id, { e, src, week, t: t || 0 }); };
    if (isKid(p)) {
      for (const [id, s] of Object.entries(wordStats(p))) if (s.r >= 4 && s.r / Math.max(1, s.r + s.w) >= .7) add(lib.words.find(w => w.id === id), 'games', null, s.last);
    } else {
      const cur = window.ROAD ? ROAD.week(p) : L?.currentN?.();   // on the road: your own stretch
      const weeks = (L?.load?.() || []).filter(w => cur == null || w.n <= cur).sort((a, b) => b.n - a.n);
      for (const w of weeks) {
        for (const x of L.words(w)) add(x.e, 'lesson', w.n);
        for (const ph of [...w.lessons.flatMap(ls => ls.phrases), ...w.kids]) for (const t of tokensOf(ph.jo)) add(rootOf(t), 'lesson', w.n);
      }
      const stories = window.STORIES ? [...STORIES.builtins(), ...(store.get('wl.reader.texts', []) || [])] : [];
      for (const [id, t] of Object.entries(log.stories || {}).sort((a, b) => b[1] - a[1])) {
        const s = stories.find(x => (x.id || x.title) === id); if (!s) continue;
        for (const l of s.lines) for (const tok of tokensOf(l.jo)) add(rootOf(tok), 'story', null, t);
      }
      for (const [k, c] of Object.entries(cards)) if (c.easy || c.ivl >= 21) { const id = k.split('|')[0]; add(lib.words.find(w => w.id === id), 'cards', null, c.seen); }
      // 📏 words added from a level check (v2.0.3)
      const byId = new Map(lib.words.map(w => [w.id, w]));
      for (const [id, t] of Object.entries(log.placed || {}).sort((a, b) => b[1] - a[1])) add(byId.get(id), 'check', null, t);
    }
    const list = [...out.values()];
    knownMemo.set(p, { sig, list });
    return list;
  }
  const known = (p = me()) => new Set(knownList(p).map(x => x.e.id));
  // how much of a story someone can read: share of running words whose root they know (names left out)
  function storyKnown(story, p = me(), set = known(p)) {
    let total = 0, ok = 0; const unk = new Set();
    for (const l of story.lines || []) for (const tok of tokensOf(l.jo)) {
      const r = rootOf(tok);
      if (!r && /^\p{Lu}/u.test(tok)) continue;
      total++;
      if (r && set.has(r.id)) ok++; else unk.add(r ? r.id : tok.toLowerCase());
    }
    return { total, ok, pct: total ? Math.round(ok / total * 100) : 0, unknown: unk };
  }

  // ---------- 🔊 IPA for any word or phrase (grown-up side) ----------
  // Words come straight from the word list. A form with an ending is spelled out letter by letter with the
  // phonology spelling chart (§4): one letter per sound, and every silent letter is said again before an ending (§4b).
  const SPELL = { 'š': 'ʃ', 'ž': 'ʒ', 'č': 'tʃ', 'ğ': 'dʒ', 'c': 'θ', 'h': 'ç', 'r': 'ʁ', 'ë': 'ə', 'g': 'ɡ' };
  const REVIVE = { 'ą': 'a', 'į': 'i', 'ę': 'e', 'ų': 'u', 'ç': 'k', 'ş': 's' };
  function spellIPA(s, revive) {
    let w = String(s).normalize('NFC').toLowerCase().replace(/['’`]/g, '');
    w = revive ? w.replace(/ço/g, 'ko') : w.replace(/ço/g, '');
    let out = '';
    for (const ch of w) { if (REVIVE[ch]) { if (revive) out += REVIVE[ch]; continue; } out += SPELL[ch] || ch; }
    return out;
  }
  function wordIPA(tok) {
    const r = analyze(tok), a = r.best;
    const pre = r.liaison ? spellIPA(r.liaison) : '';
    if (a && a.parts.length === 1 && a.parts[0].entry && a.parts[0].entry.ipa && fold(a.parts[0].form) === fold(a.parts[0].entry.word)) return pre + a.parts[0].entry.ipa;
    return pre + spellIPA(r.clean, !!a && a.parts.some(p => p.type === 'suffix'));
  }
  const ipaCache = new Map();
  function ipa(text) {
    if (!text) return '';
    if (ipaCache.has(text)) return ipaCache.get(text);
    // phonology §3b item 3 (2026-12-15): the same vowel meeting across two words is said as one vowel (long if either is long).
    // Not across punctuation, not before a silent ç, and the one-vowel small words a e i u o keep their small break.
    const LONG = { a: 'ā', e: 'ē', i: 'ī', o: 'ō', u: 'ū' }, BASE = { ā: 'a', ē: 'e', ī: 'i', ō: 'o', ū: 'u' };
    const vb = c => BASE[c] || c, ms = [...String(text).matchAll(tokenRe)];
    let v = '';
    ms.forEach((m, i) => { const w = wordIPA(m[0]); if (!i) { v = w; return; }
      const p = ms[i - 1], gap = String(text).slice(p.index + p[0].length, m.index), a = v.slice(-1), b = w[0] || '';
      const tok = m[0].normalize('NFC').toLowerCase();
      if (/^\s+$/.test(gap) && 'aeiouāēīōū'.includes(a) && b && vb(a) === vb(b) && !/^[aeiou]$/.test(tok) && !/^ç/.test(tok))
        v = v.slice(0, -1) + (a !== vb(a) || b !== vb(b) ? LONG[vb(a)] : vb(a)) + w.slice(1);
      else v += ' ' + w; });
    ipaCache.set(text, v); return v;
  }
  const ipaHTML = text => { const v = lib.words.length ? ipa(text) : ''; return v ? `<span class="ipa">/${esc(v)}/</span>` : ''; };

  // ---------- 🌙 Tonight's phrase (F6): one phrase a day from this week's lesson and kids lines ----------
  // wl.tonight.pick = { day: { jo, en, t } } (t = 0: picked by the app; a grown-up's swap has a time and wins everywhere)
  // wl.tonight.ticks = { day: { jo, by: { name: { t, on } } } } who said it at home (synced, newest change per name wins)
  const TPICK = 'wl.tonight.pick', TTICK = 'wl.tonight.ticks';
  const EVERYDAY = /\b(eat|ate|drink|bread|water|meat|hungry|thirsty|delicious|more|please|thank|sorry|sit|come|wash|hands|sleep|goodnight|good night|dreams|morning|hello|love|let's|look|wait|pick|home|ok)\b/i;
  function tonightPool() {
    const L = window.LESSONS, w = L?.current?.(); if (!w) return [];
    const seen = new Set(), out = [];
    const push = (p, kids) => { const k = p.jo.trim().toLowerCase(); if (seen.has(k) || tokensOf(p.jo).length > 6) return; seen.add(k); out.push({ jo: p.jo.trim(), en: p.en, kids }); };
    w.kids.forEach(p => push(p, true)); w.lessons.forEach(ls => ls.phrases.forEach(p => push(p, false)));
    return out;
  }
  const hashStr = s => { let h = 7; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h; };
  function usedPhrases() { const t = store.get(TTICK, {}) || {}, out = new Set(); for (const [d, x] of Object.entries(t)) if (d !== day() && Object.values(x.by || {}).some(v => v.on)) out.add(x.jo.toLowerCase()); return out; }
  function tonightCandidates() {
    const used = usedPhrases();
    const score = p => (EVERYDAY.test(p.en) ? 3 : 0) + (p.kids ? 1 : 0) + (tokensOf(p.jo).length <= 3 ? 1 : 0) - (used.has(p.jo.toLowerCase()) ? 4 : 0);
    return tonightPool().map(p => ({ ...p, score: score(p) })).sort((a, b) => b.score - a.score || hashStr(day() + a.jo) - hashStr(day() + b.jo));
  }
  function tonightPhrase() {
    const picks = store.get(TPICK, {}) || {}, d = day();
    const wk = window.LESSONS?.currentN?.() ?? null;
    // a grown-up's swap always stands; the app's own pick is redone if "this week" changed since (e.g. lessons.txt just loaded)
    if (picks[d]?.jo && (picks[d].t || picks[d].wk === wk)) return { ...picks[d], day: d };
    const c = tonightCandidates(); if (!c.length) return null;
    const top = c.filter(x => x.score === c[0].score), p = top[hashStr(d) % top.length];
    picks[d] = { jo: p.jo, en: p.en, t: 0, wk };
    for (const k of Object.keys(picks)) if (k < day(new Date(Date.now() - 60 * 864e5))) delete picks[k];
    store.set(TPICK, picks);
    return { ...picks[d], day: d };
  }
  function swapTonight(p) { const picks = store.get(TPICK, {}) || {}; picks[day()] = { jo: p.jo, en: p.en, t: Date.now() }; store.set(TPICK, picks); document.dispatchEvent(new CustomEvent('wl:tonight')); }
  function ticksFor(d = day()) { const t = (store.get(TTICK, {}) || {})[d]; return t ? Object.entries(t.by || {}).filter(([, v]) => v.on).map(([n, v]) => ({ name: n, t: v.t })) : []; }
  const saidToday = (name, d = day()) => ticksFor(d).some(x => x.name === name);
  function tick(name, on = true) {
    const ph = tonightPhrase(); if (!ph || !name) return;
    const all = store.get(TTICK, {}) || {}, d = day(), x = all[d] || (all[d] = { jo: ph.jo, by: {} });
    x.jo = ph.jo; x.by[name] = { t: Date.now(), on: !!on };
    for (const k of Object.keys(all)) if (k < day(new Date(Date.now() - 90 * 864e5))) delete all[k];
    store.set(TTICK, all);
    if (on && familyNames().every(n => saidToday(n))) { toast('👪 Everyone said it today!'); celebrate(); }
    document.dispatchEvent(new CustomEvent('wl:tonight'));
  }
  // how many days someone ticked a phrase (person page "phrases said at home")
  const saidCount = name => Object.values(store.get(TTICK, {}) || {}).filter(x => x.by?.[name]?.on).length;
  // the Tonight checklist for this person and day: story done or skipped (wl.tonight = { day, who, story })
  const TNT = 'wl.tonight';
  function tonightState(p = me()) { const all = store.get(TNT, {}) || {}, s = all[p]; return s && s.day === day() ? s : { day: day() }; }
  function setTonight(p, k, v) { const all = store.get(TNT, {}) || {}; const s = all[p]?.day === day() ? all[p] : { day: day() }; s[k] = v; all[p] = s; store.set(TNT, all); document.dispatchEvent(new CustomEvent('wl:tonight')); }

  // ---------- ⓘ tips: small text lives behind an ⓘ button ----------
  const info = (text, label = 'More about this') => `<button class="info" data-info="${esc(text)}" aria-label="${esc(label)}">i</button>`;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-info]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const d = document.createElement('dialog'); d.className = 'tip';
    d.innerHTML = `<p style="margin:0 0 12px; line-height:1.5">${esc(b.dataset.info).replace(/\n/g, '<br>')}</p><div class="row" style="justify-content:flex-end"><button class="primary" data-x>OK</button></div>`;
    document.body.appendChild(d);
    const end = () => { d.close(); d.remove(); };
    d.querySelector('[data-x]').onclick = end; d.addEventListener('cancel', end); d.addEventListener('click', ev => { if (ev.target === d) end(); });
    d.showModal();
  }, true);

  // ---------- 👪 family goal of the week: one shared ring everyone fills together ----------
  // wl.famgoal = { n, t } (synced). Counts practice only (like the family totals), kids included.
  const FAMGOAL = 'wl.famgoal';
  function familyNames() { return [...new Set([...people(), ...(store.get('wl.kids.players', []) || []).map(k => k.name)])].filter(n => !isGone(n)); }
  // v2.0.7: the goal sets itself each Monday from last week's total (+10% if the goal was met, −10% if not, rounded to 10, at least 50).
  // A grown-up can still set it by hand; that holds for the rest of that week. { n, t, wk (Monday), manual | auto }
  const famDefault = () => Math.max(50, Math.round(familyNames().reduce((s, p) => s + goal(p), 0) * 4 / 10) * 10);
  const famCountDays = days => familyNames().reduce((s, p) => { const a = activity(p); return s + days.reduce((x, k) => x + Object.values(a[k] || {}).reduce((y, z) => y + z, 0), 0); }, 0);
  function lastWeekDays() { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7 - 1); return weekDays(d); }
  function famGoal() {
    const g = store.get(FAMGOAL, null), wk = weekDays()[0];
    if (g?.n && !g.wk) { const x = { ...g, wk, manual: true }; store.set(FAMGOAL, x); return x.n; }   // set before v2.0.7: keep it this week
    if (g?.n && g.wk === wk) return g.n;
    const prev = g?.n || famDefault(), last = famCountDays(lastWeekDays());
    if (!last) return prev;                                   // nothing last week (or not synced yet): keep the old goal
    const n = Math.max(50, Math.round(last * (last >= prev ? 1.1 : 0.9) / 10) * 10);
    store.set(FAMGOAL, { n, t: Date.now(), wk, auto: true, last, prev });
    return n;
  }
  const famInfo = () => store.get(FAMGOAL, null) || {};
  const famCount = () => familyNames().reduce((s, p) => s + weekCount(p), 0);
  function setFamGoal(n) { store.set(FAMGOAL, { n, t: Date.now(), wk: weekDays()[0], manual: true }); }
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
    if (!moving()) return;   // ✨ Animations off, or the phone is set to Reduce Motion
    for (let i = 0; i < 24; i++) { const s = document.createElement('span'); s.textContent = ['🎉', '⭐', '🎯', '✨'][i % 4];
      s.style.cssText = `position:fixed; z-index:80; pointer-events:none; left:${Math.random() * 100}vw; top:-30px; font-size:${18 + Math.random() * 16}px; transition:transform ${1.4 + Math.random()}s linear, opacity 2.4s`;
      document.body.appendChild(s); requestAnimationFrame(() => { s.style.transform = `translateY(${innerHeight + 60}px) rotate(${Math.random() * 360}deg)`; s.style.opacity = '.3'; }); setTimeout(() => s.remove(), 2600); }
  }
  // ---------- 🐾 one pals save from two devices (v2.9.4; sync.js and pals.js use it) ----------
  // Coins and rolls: s.base (where the record starts) + s.log (one line per change, joined by id). Lines with m count toward that day's roll cap.
  function palSum(s) {
    let c = s.base?.c || 0, r = s.base?.r || 0; const cap = {};
    for (const x of s.log || []) { c += x.c || 0; if (x.m == null) r += x.r || 0; else { const q = cap[x.d] ||= { r: 0, m: 0 }; q.r += x.r || 0; q.m = Math.max(q.m, x.m); } }
    for (const q of Object.values(cap)) r += Math.min(q.r, q.m);
    return { coins: Math.max(0, c), rolls: Math.max(0, r) };
  }
  function palMerge(a, b) {   // a = this device's save (its key order stays, so nothing looks changed when nothing is)
    const isO = x => x && typeof x === 'object' && !Array.isArray(x), when = s => s.at != null ? s.at : s.t || 0;
    const fill = (x, y) => { const o = { ...x }; for (const [k, v] of Object.entries(y || {})) if (o[k] === undefined) o[k] = v; return o; };
    const most = (x, y) => { if (x == null) return y; if (y == null) return x; if (isO(x) && isO(y)) { const o = { ...x }; for (const k of Object.keys(y)) o[k] = most(o[k], y[k]); return o; } return y > x ? y : x; };
    const least = (x, y) => { const o = { ...x }; for (const [k, v] of Object.entries(y || {})) if (o[k] == null || v < o[k]) o[k] = v; return o; };
    const uni = (x, y) => [...(x || []), ...(y || []).filter(v => !(x || []).includes(v))];
    const bNew = when(b) > when(a), o = bNew ? { ...a, ...b } : fill(a, b);   // what can only be one thing (place on the board, lanterns, show-off pal): the player's latest
    // money: the record
    const A = a.base, B = b.base;
    if (A || B) {
      o.base = !B ? A : !A ? B : (B.f || '') !== (A.f || '') ? ((B.f || '') > (A.f || '') ? B : A) : B.t > A.t ? B : A;
      const mine = new Map((a.log || []).map(x => [x.i, x])), add = (b.log || []).filter(x => !mine.has(x.i) || x.t < mine.get(x.i).t);   // the same line from both: the earlier one counts
      for (const x of add) mine.set(x.i, x);
      o.log = (add.length ? [...mine.values()].sort((x, y) => x.t - y.t || (x.i < y.i ? -1 : 1)) : a.log || []).filter(x => !o.base.f || x.d >= o.base.f);
      Object.assign(o, palSum(o));
    } else { const n = (b.t || 0) > (a.t || 0) ? b : a; o.coins = n.coins || 0; o.rolls = n.rolls || 0; }
    // pals and what they own are never lost
    o.owned = { ...a.owned }; for (const [p, y] of Object.entries(b.owned || {})) { const x = o.owned[p]; if (!x) { o.owned[p] = y; continue; }
      const z = bNew ? { ...x, ...y } : fill(x, y); z.got = Math.min(x.got || y.got, y.got || x.got); if (x.items || y.items) z.items = uni(x.items, y.items); if (x.skins || y.skins) z.skins = uni(x.skins, y.skins); o.owned[p] = z; }
    o.unlocked = least(a.unlocked, b.unlocked);
    for (const k of ['pics', 'days', 'led', 'ns', 'wkPaid', 'firstOk']) if (a[k] || b[k]) o[k] = most(a[k] || {}, b[k] || {});
    for (const k of ['rollsUsed', 'landings', 't', 'gamesOpen', 'dayGift', 'gKnownInit', 'lastMonthly']) if (a[k] != null || b[k] != null) o[k] = most(a[k], b[k]);
    if (a.at != null || b.at != null) o.at = Math.max(when(a), when(b));
    if (a.gKnown || b.gKnown) o.gKnown = least(a.gKnown, b.gKnown);
    if (a.start || b.start) o.start = [a.start, b.start].filter(Boolean).sort()[0];
    if (a.earned && b.earned) o.earned = b.earned.d > a.earned.d || b.earned.d === a.earned.d && b.earned.n > a.earned.n ? b.earned : a.earned;
    o.lessons = { ...a.lessons }; for (const [n, y] of Object.entries(b.lessons || {})) { const x = o.lessons[n]; o.lessons[n] = !x ? y : { ...((y.done || 0) > (x.done || 0) ? { ...x, ...y } : x), times: Math.max(x.times || 1, y.times || 1) }; }
    const llk = x => x.n + '|' + x.d, ll = new Set((a.lessonLog || []).map(llk)); o.lessonLog = [...(a.lessonLog || []), ...(b.lessonLog || []).filter(x => !ll.has(llk(x)))];
    o.stickers = (b.stickers || []).length > (a.stickers || []).length ? b.stickers : a.stickers || [];
    const rank = { ask: 0, no: 1, yes: 2 }, byT = (x, y, f) => { const m = new Map((x || []).map(v => [v.t, v])); for (const v of y || []) m.set(v.t, m.has(v.t) ? f(m.get(v.t), v) : v); return [...m.values()].sort((p, q) => p.t - q.t); };
    o.treats = byT(a.treats, b.treats, (x, y) => { const z = (rank[y.st] || 0) > (rank[x.st] || 0) ? y : x; return x.seen || y.seen ? { ...z, seen: x.seen || y.seen } : z; });
    if (a.gifts || b.gifts) o.gifts = byT(a.gifts, b.gifts, (x, y) => y.seen && !x.seen ? { ...x, seen: true } : x).slice(-50);
    // the two-week cycle: the one that is further along; the same one made twice = the one made first
    if (a.cyc && b.cyc) { const w = b.cyc.n !== a.cyc.n ? (b.cyc.n > a.cyc.n ? b : a) : (b.cyc.made || 0) < (a.cyc.made || 0) ? b : a;
      o.cyc = a.cyc.n === b.cyc.n && (a.cyc.ticket || b.cyc.ticket) ? { ...w.cyc, ticket: true } : w.cyc; o.history = w.history || []; o.lastRerun = w.lastRerun || []; o.week = w.week; }
    if ((a.qt || 0) !== (b.qt || 0)) { const q = (b.qt || 0) > (a.qt || 0) ? b : a; o.queued = q.queued; o.qt = q.qt; }
    return o;
  }
  // ---------- one kid's record from two devices (v2.9.6): stickers, badges, letters, missions and counts are never lost ----------
  function kidMerge(a, b) {
    const o = { ...a }, nb = (b.t || 0) > (a.t || 0), up = (x, y) => { if (y == null) return x; if (x == null) return y; if (typeof x === 'object' && typeof y === 'object') { const z = { ...x }; for (const k of Object.keys(y)) z[k] = up(z[k], y[k]); return z; } return y > x ? y : x; };
    for (const k of Object.keys(b)) if (o[k] === undefined) o[k] = b[k];
    // looks, picture and sticker room: whoever changed that thing last (ft = when), not whoever played last
    for (const k of ['avatar', 'look', 'page']) { const ta = a.ft?.[k] || 0, tb = b.ft?.[k] || 0; if (b[k] !== undefined && (tb > ta || tb === ta && nb)) o[k] = b[k]; }
    if (a.ft || b.ft) o.ft = up(a.ft, b.ft);
    const ca = a.cleared || 0, cb = b.cleared || 0, A = ca < cb ? [] : a.stickers || [], B = cb < ca ? [] : b.stickers || [];   // Dada cleared the stickers: older ones stay gone
    const n = l => l.reduce((m, e) => (m[e] = (m[e] || 0) + 1, m), {}), have = n(A); o.stickers = [...A]; for (const [e, c] of Object.entries(n(B))) for (let i = have[e] || 0; i < c; i++) o.stickers.push(e);
    if (ca || cb) o.cleared = Math.max(ca, cb);
    for (const k of ['stats', 'trace', 'missions', 'abc']) if (a[k] || b[k]) o[k] = up(a[k], b[k]);
    if (a.badges || b.badges) { o.badges = { ...b.badges, ...a.badges }; for (const [k, d] of Object.entries(b.badges || {})) if (d < o.badges[k]) o.badges[k] = d; }
    if (a.daily && b.daily) o.daily = a.daily.day === b.daily.day ? up(a.daily, b.daily) : a.daily.day > b.daily.day ? a.daily : b.daily;
    for (const k of Object.keys(b)) if (!['name', 't', 'ft', 'avatar', 'look', 'page', 'stickers', 'cleared', 'stats', 'trace', 'missions', 'abc', 'badges', 'daily'].includes(k) && nb && b[k] !== undefined) o[k] = b[k];
    o.t = Math.max(a.t || 0, b.t || 0) || undefined; if (o.t === undefined) delete o.t; return o;
  }
  // the practice pile: the last thing done with each word (added or taken off) counts
  function pileMerge(a, b) {
    const o = { ...a, words: {}, phrases: {}, _t: Math.max(a._t || 0, b._t || 0) }, off = { ...a.off }; for (const [k, t] of Object.entries(b.off || {})) if (!(off[k] >= t)) off[k] = t;
    for (const k of ['words', 'phrases']) { for (const x of [a, b]) for (const [q, t] of Object.entries(x[k] || {})) if (!(o[k][q] >= t)) o[k][q] = t; for (const q of Object.keys(o[k])) if ((off[k + '|' + q] || 0) >= o[k][q]) delete o[k][q]; }
    if (Object.keys(off).length) o.off = off; return o;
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
  function wordResult(p, id, ok, src, more) {
    if (!p || !id) return;
    answer(p, { k: id, m: src, ok, ...(more || {}) });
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
  function drillResult(p, rule, ok, more) {
    if (!p || !rule) return;
    answer(p, { k: 'e:' + rule, m: 'drills', ok, h: 'type', ...(more || {}) });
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

  // ---------- 📒 answer log (tracking A): every answer, who / what / how / right or wrong / time taken ----------
  // wl.alog.<person> = { recent: [ { t, k, m, d, h, ok, a, x, ms } ], weeks: { <monday>: { <mode>: { r, w, ms, n } } } }
  //   k = word id, 'ph:' + phrase, or 'g:' + grammar point · m = mode (cards, quiz, listen, gap, kids, mission, drills, phrases, grammar)
  //   d = 'w2m' (see the word, give the meaning) / 'm2w' (meaning → word) / 'hear' · h = 'pick' | 'type' | 'rate' | 'tap'
  //   a = what was picked or typed, x = the right answer (both short) · ms = time from question to answer (null if unknown)
  // Kept per device; synced like activity and added up across devices. The newest 500 answers stay in detail; the weekly totals keep everything.
  const ALOG = p => 'wl.alog.' + p, ALOG_KEEP = 500;
  let askedAt = 0;
  const asked = () => { askedAt = Date.now(); };
  const monday = (t = new Date()) => { const d = new Date(t); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return day(d); };
  const cut = s => s == null ? undefined : String(s).slice(0, 40);
  function answer(p, o) {
    if (!p || !o || !o.m) return;
    const now = Date.now(), ms = o.ms ?? (askedAt && now - askedAt < 120e3 ? now - askedAt : null); askedAt = 0;
    const L = store.get(ALOG(p), null) || { recent: [], weeks: {} };
    const e = { t: now, k: o.k || '', m: o.m, ok: !!o.ok };
    for (const f of ['d', 'h']) if (o[f]) e[f] = o[f];
    if (o.a != null && !o.ok) e.a = cut(o.a);
    if (o.x != null) e.x = cut(o.x);
    if (ms != null) e.ms = Math.round(ms);
    L.recent.push(e); if (L.recent.length > ALOG_KEEP) L.recent.splice(0, L.recent.length - ALOG_KEEP);
    const w = L.weeks[monday()] ||= {}, x = w[o.m] ||= { r: 0, w: 0, ms: 0, n: 0 };
    o.ok ? x.r++ : x.w++; if (ms != null && ms < 60e3) { x.ms += Math.round(ms); x.n++; }
    store.set(ALOG(p), L);
  }
  // undo the last answer (Cards ↩)
  function unanswer(p) {
    const L = store.get(ALOG(p), null), e = L?.recent?.pop(); if (!e) return;
    const x = L.weeks[monday(new Date(e.t))]?.[e.m]; if (x) { e.ok ? x.r-- : x.w--; if (e.ms != null && e.ms < 60e3) { x.ms -= e.ms; x.n--; } }
    store.set(ALOG(p), L);
  }
  // every device's log for one person: recent answers merged by time, weekly totals added up
  function answerLog(p) {
    const own = store.get(ALOG(p), null) || { recent: [], weeks: {} };
    const out = { recent: [...own.recent], weeks: JSON.parse(JSON.stringify(own.weeks || {})) };
    for (const dev of Object.values(store.get('wl.sync.remote', null)?.devices || {})) {
      const L = dev.people?.[p]?.alog; if (!L) continue;
      out.recent.push(...(L.recent || []));
      for (const [wk, modes] of Object.entries(L.weeks || {})) { const W = out.weeks[wk] ||= {};
        for (const [m, v] of Object.entries(modes)) { const o = W[m] ||= { r: 0, w: 0, ms: 0, n: 0 }; for (const f of ['r', 'w', 'ms', 'n']) o[f] += v[f] || 0; } }
    }
    out.recent.sort((a, b) => a.t - b.t);
    return out;
  }

  // ---------- 💪 word strength (tracking B): one score per word, from every source, fading over time ----------
  // met = seen in a lesson, story, game or card but not practised yet; then learning → known → solid.
  // How long a word stays (S, in days) comes from Cards (interval) or right answers; lapses cut it; it fades with time since last practice.
  const LEVELS = ['met', 'learning', 'known', 'solid'];
  const LEVEL_LABEL = { met: 'Met', learning: 'Learning', known: 'Known', solid: 'Solid' };
  const strengthMemo = new Map();
  function levelOf(s, practised) { return !practised ? 'met' : s < .35 ? 'learning' : s < .7 ? 'known' : 'solid'; }
  function strength(p = me()) {
    const cardsState = store.get('wl.cards.state.' + p, null)?.cards || {}, ws = wordStats(p), met = knownList(p);
    const sig = [day(), lib.words.length, met.length, JSON.stringify(ws).length, JSON.stringify(cardsState).length].join('|');
    const hit = strengthMemo.get(p); if (hit && hit.sig === sig) return hit.map;
    const byId = new Map(lib.words.map(w => [w.id, w]));
    const ids = new Set([...met.map(x => x.e.id), ...Object.keys(ws), ...Object.keys(cardsState).map(k => k.split('|')[0])]);
    const metT = new Map(met.map(x => [x.e.id, x]));
    const now = Date.now(), map = new Map();
    for (const id of ids) {
      const e = byId.get(id); if (!e) continue;
      const cs = ['w2m', 'm2w'].map(d => cardsState[id + '|' + d]).filter(Boolean);
      const st = ws[id] || { r: 0, w: 0, src: {} };
      const lapses = cs.reduce((a, c) => a + (c.lapses || 0), 0), reps = cs.reduce((a, c) => a + (c.reps || 0), 0);
      const ivl = Math.max(0, ...cs.map(c => c.ivl || 0)), easy = cs.some(c => c.easy);
      const n = st.r + st.w, acc = (st.r + 1) / (n + 2);
      const Sc = Math.max(ivl, easy ? 10 : 0), Sa = st.r ? Math.pow(1.6, Math.min(st.r, 10)) * acc * acc : 0;
      const S = Math.max(Sc, Sa) / (1 + .3 * lapses);
      const last = Math.max(st.last || 0, ...cs.map(c => c.seen || 0), metT.get(id)?.t || 0);
      const days = last ? (now - last) / 864e5 : 0;
      const R = S > 0 ? Math.pow(2, -days / Math.max(S, 1)) : 1;
      const dur = Math.min(1, Math.log2(1 + S) / Math.log2(61));
      const practised = n > 0 || cs.length > 0;
      const s = dur * (.5 + .5 * R), peak = levelOf(dur, practised), level = levelOf(s, practised);
      const shaky = (n >= 2 && st.r / n < .6) || lapses >= 2;
      map.set(id, { id, e, s, S, R, level, peak, shaky, last, days, n, r: st.r, w: st.w, lapses, reps, ivl, src: { ...st.src, ...(cs.length ? { cards: reps + lapses } : {}) }, met: metT.get(id)?.src || null });
    }
    strengthMemo.set(p, { sig, map });
    return map;
  }
  const wordLevel = (p, id) => strength(p).get(id)?.level || null;

  // practice pile: things someone missed, practised first next time
  const PILE = p => 'wl.pile.' + p;
  const pile = p => store.get(PILE(p), { words: {}, phrases: {} });
  function pileAdd(p, type, key) { if (!p) return; const x = pile(p); x[type][key] = Date.now(); if (x.off) delete x.off[type + '|' + key]; x._t = Date.now(); store.set(PILE(p), x); }
  function pileRemove(p, type, key) { if (!p) return; const x = pile(p); if (x[type][key]) { delete x[type][key]; x.off = Object.fromEntries([...Object.entries(x.off || {}).filter(([, t]) => t > Date.now() - 120 * 864e5), [type + '|' + key, Date.now()]]); x._t = Date.now(); store.set(PILE(p), x); } }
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
  const PERSON_KEYS = ['wl.cards.state.', 'wl.pile.', 'wl.quiz.phr.stats.', 'wl.wstats.', 'wl.drill.stats.', 'wl.mycards.', 'wl.known.', 'wl.alog.', 'wl.grammar.', 'talo.road.p.', 'talo.write.p.'];
  function renamePersonData(old, n) {
    for (const k of PERSON_KEYS) { const v = store.get(k + old, null); if (v != null) { store.set(k + n, v); store.set(k + old, null); } }
    const a = store.get(ACT, {}); if (a[old]) { a[n] = a[old]; delete a[old]; store.set(ACT, a); }
    { const g = store.get(GOALS, {}); if (g[old]) { g[n] = g[old]; delete g[old]; store.set(GOALS, g); } }
    { const v = store.get(AVS, {}); if (v[old]) { v[n] = v[old]; delete v[old]; store.set(AVS, v); } }
    for (const K of [PACE, LOOK, 'wl.talomode']) { const v = store.get(K, {}) || {}; if (v[old]) { v[n] = v[old]; delete v[old]; store.set(K, v); } }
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
    const ok = w => w && w.meaning && !/^(ending|prefix|particle|preposition|pronoun|conjunction)$/i.test(w.pos);
    // this week's lesson words first, then words you've met, then the whole list
    const wk = window.LESSONS?.current?.() ? LESSONS.words(LESSONS.current()).map(x => x.e).filter(ok) : [];
    let pool = wk.length ? wk : knownList().map(x => x.e).filter(ok);
    if (!pool.length) pool = defined().filter(ok);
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
    const a = store.get(AVS, {})[n]; return k?.avatar || (palKey(n) ? a.e || '🐾' : a?.d && emojiOf('d:' + a.d)) || a?.e || '🧑';
  }
  // v2.5.0: a drawn avatar ('d:lemon') if they picked one, else their emoji on a soft circle. personAvatar() stays plain text for places that need it.
  const emojiOf = v => { const m = /^d:(.+)$/.exec(v || ''); return m ? (window.ART?.AV?.[m[1]]?.[4] || '🧑') : v; };
  const avatarKey = n => { const v = store.get(AVS, {})[n]?.d; return v && window.ART?.AV?.[v] ? v : ''; };
  // v2.9.1: one of their own TalPals as their picture ('pal:<id>'), in the outfit it wears now. pals.js draws it; pages without it load it the first time.
  const palIds = n => Object.keys((store.get('talo.pals.p.' + n, {}) || {}).owned || {});
  const palKey = n => { const m = /^pal:(.+)$/.exec(store.get(AVS, {})[n]?.d || ''); return m && palIds(n).includes(m[1]) ? m[1] : ''; };
  let palsAsked = false;
  function palArt(n, id, size) {
    const draw = () => { try { return window.TALPALS?.avatar?.(n, id, size) || ''; } catch { return ''; } };
    if (!window.TALPALS && !palsAsked) { palsAsked = true; const s = document.createElement('script'); s.src = 'pals.js';
      s.onload = () => document.querySelectorAll('[data-palav]').forEach(e => { const [who, p, z] = JSON.parse(e.dataset.palav); const art = window.TALPALS?.avatar?.(who, p, z); if (art) { e.innerHTML = art; e.removeAttribute('data-palav'); } });
      s.onerror = () => { palsAsked = false; }; document.head.appendChild(s); }
    const art = draw();
    return `<span class="avd palpic" role="img" aria-label="${esc(n)}" ${art ? '' : `data-palav="${esc(JSON.stringify([n, id, Math.round(size * .92)]))}"`} style="width:${size}px; height:${size}px; font-size:${Math.round(size * .5)}px; background:#ffe9b8">${art ? window.TALPALS.avatar(n, id, Math.round(size * .92)) : '🐾'}</span>`;
  }
  function avatarHTML(n, size = 40) {
    const pk = palKey(n); if (pk) return palArt(n, pk, size);
    const k = avatarKey(n); if (k) return ART.av(k, size);
    return `<span class="avd em" role="img" aria-label="${esc(n)}" style="width:${size}px; height:${size}px; font-size:${Math.round(size * .6)}px">${personAvatar(n)}</span>`;
  }
  function setDrawn(n, d) { const a = store.get(AVS, {}); a[n] = { ...(a[n] || {}), d: d || null, t: Date.now() }; store.set(AVS, a); document.dispatchEvent(new CustomEvent('wl:avatar', { detail: n })); }
  function setPersonAvatar(n, e) {
    const kids = store.get('wl.kids.players', []) || [], k = kids.find(x => x.name === n);
    if (k) { k.avatar = e; k.t = Date.now(); k.ft = { ...k.ft, avatar: k.t }; store.set('wl.kids.players', kids); }   // same person on both sides: one emoji
    const a = store.get(AVS, {}); a[n] = { e, d: null, t: Date.now() }; store.set(AVS, a);
    document.dispatchEvent(new CustomEvent('wl:avatar', { detail: n }));
  }
  function avatarDialog(n) {
    const d = document.createElement('dialog'), cur = personAvatar(n);
    const pk = palKey(n), pals = palIds(n), dk = avatarKey(n) || pk;
    d.innerHTML = `<h3 style="margin-top:0">Pick ${esc(n)}'s picture</h3>
      ${pals.length ? `<div class="muted" style="margin-bottom:6px">${n === store.get('wl.cards.me', '') ? 'Your' : 'Their'} TalPals</div><div style="display:grid; grid-template-columns:repeat(5,1fr); gap:8px; justify-items:center; margin-bottom:14px">${pals.map(k => `<button data-d="pal:${esc(k)}" aria-label="TalPal ${esc(window.TALPALS?.PALS?.[k]?.name || k)}" aria-pressed="${k === pk}" class="avpick">${palArt(n, k, 48)}</button>`).join('')}</div>` : ''}
      ${window.ART ? `<div style="display:grid; grid-template-columns:repeat(5,1fr); gap:8px; justify-items:center; margin-bottom:14px">${Object.keys(ART.AV).map(k => `<button data-d="${k}" aria-label="${ART.AV[k][0]}" aria-pressed="${k === dk}" class="avpick">${ART.av(k, 48)}</button>`).join('')}</div><div class="muted" style="margin-bottom:6px">or an emoji</div>` : ''}
      <div style="display:grid; grid-template-columns:repeat(6,1fr); gap:6px">${ADULT_EMOJI.map(e => `<button data-e="${e}" style="font-size:26px; padding:6px 0; ${e === cur && !dk ? 'border-color:var(--accent); background:var(--accent-soft)' : ''}">${e}</button>`).join('')}</div>
      <div class="row" style="justify-content:flex-end; margin-top:12px"><button data-x>Close</button></div>`;
    document.body.appendChild(d);
    const end = () => { d.close(); d.remove(); };
    d.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { setDrawn(n, b.dataset.d); end(); const m = /^pal:(.+)$/.exec(b.dataset.d); toast(`${n}: ${m ? window.TALPALS?.PALS?.[m[1]]?.name || 'TalPal' : ART.AV[b.dataset.d][0]}`); });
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
  const ownKey = k => (k.startsWith('wl.') || k.startsWith('wordlookup.')) && !k.startsWith('wl.sync.') && k !== 'wl.kidsmode' && k !== 'wl.admin.device' && k !== 'wl.perm.opened' && !k.startsWith('wl.usage.');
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
    if (k.startsWith('wl.alog.')) {   // answers: union by time + key; weekly totals: keep the larger (safe to repeat)
      const seen = new Set(), recent = [];
      for (const e of [...(mine.recent || []), ...(theirs.recent || [])].sort((a, b) => a.t - b.t)) { const id = e.t + '|' + e.k + '|' + e.m; if (!seen.has(id)) { seen.add(id); recent.push(e); } }
      const weeks = JSON.parse(JSON.stringify(mine.weeks || {}));
      for (const [wk, modes] of Object.entries(theirs.weeks || {})) { const W = weeks[wk] ||= {};
        for (const [m, v] of Object.entries(modes)) { const o = W[m]; if (!o) W[m] = { ...v }; else for (const f of ['r', 'w', 'ms', 'n']) o[f] = Math.max(o[f] || 0, v[f] || 0); } }
      return { recent: recent.slice(-ALOG_KEEP), weeks };
    }
    if (k.startsWith('wl.grammar.')) {   // grammar track: the newest practice of each point and item wins
      const out = { pts: { ...(mine.pts || {}) }, items: { ...(mine.items || {}) }, _t: Math.max(mine._t || 0, theirs._t || 0) };
      for (const [id, x] of Object.entries(theirs.pts || {})) if (!out.pts[id] || (x.last || 0) > (out.pts[id].last || 0)) out.pts[id] = x;
      for (const [id, x] of Object.entries(theirs.items || {})) if (!out.items[id] || (x.last || 0) > (out.items[id].last || 0)) out.items[id] = x;
      return out;
    }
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
    if (k.startsWith('wl.pile.')) return pileMerge(mine, theirs);
    if (k === 'wl.kids.players') {
      const out = mine.map(p => ({ ...p }));
      for (const p of theirs) { const m = out.find(x => x.name === p.name); if (!m) out.push(p); else Object.assign(m, kidMerge(m, p)); }
      return out;
    }
    if (k.startsWith('wl.wstats.') || k.startsWith('wl.drill.stats.')) {   // combining backups: keep the larger counts (safe to repeat)
      const out = JSON.parse(JSON.stringify(mine));
      for (const [id, e] of Object.entries(theirs)) { const o = out[id];
        if (!o) out[id] = e; else { o.r = Math.max(o.r, e.r); o.w = Math.max(o.w, e.w); if ((e.last || 0) > (o.last || 0)) { o.last = e.last; o.lastOk = e.lastOk; } } }
      return out;
    }
    if (k.startsWith('wl.known.')) {   // stories read + 📏 level checks (placed words, history, reminder): union, newest wins
      const st = { ...(theirs.stories || {}) }; for (const [id, t] of Object.entries(mine.stories || {})) st[id] = Math.max(st[id] || 0, t);
      const pl = { ...(theirs.placed || {}) }; for (const [id, t] of Object.entries(mine.placed || {})) pl[id] = Math.max(pl[id] || 0, t);
      const ch = [...(theirs.checks || [])]; for (const c of mine.checks || []) if (!ch.some(x => x.at === c.at)) ch.push(c); ch.sort((a, b) => a.at - b.at);
      const ev = (mine.everyT || 0) >= (theirs.everyT || 0) ? mine : theirs;
      const out = { stories: st, _t: Math.max(mine._t || 0, theirs._t || 0) };
      const wk = { ...(theirs.weeks || {}) }; for (const [n, t] of Object.entries(mine.weeks || {})) wk[n] = Math.max(wk[n] || 0, t);   // 🔔 week checks passed (v2.5.0)
      if (Object.keys(wk).length) out.weeks = wk;
      if (Object.keys(pl).length) out.placed = pl; if (ch.length) out.checks = ch; if (ev.everyT) { out.every = ev.every || 0; out.everyT = ev.everyT; }
      return out; }
    if (k.startsWith('wl.mycards.')) { const out = { ...mine }; for (const [id, x] of Object.entries(theirs)) if (!out[id] || (x.t || 0) > (out[id].t || 0)) out[id] = x; return out; }
    if (k === 'wl.quiz.best') { const out = { ...mine }; for (const [x, v] of Object.entries(theirs)) out[x] = Math.max(out[x] ?? 0, v); return out; }
    if (k === 'wl.reader.texts') return [...mine, ...theirs.filter(t => !mine.some(m => m.title === t.title))];
    if (Array.isArray(mine) && Array.isArray(theirs) && mine.every(x => typeof x === 'string')) return uniq([...mine, ...theirs]);
    return mine;                                              // settings, word list, etc.: keep this phone's
  }
  async function backupRestore(b, mode) {
    if (!b || b.app !== 'family-language' || !b.local) throw new Error('Not a Hadzia backup');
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
      const end = ok => { document.activeElement?.blur?.(); d.close(); d.remove(); res(ok); };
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
      const end = ok => { document.activeElement?.blur?.(); d.close(); d.remove(); res(ok); };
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
  const ADULT = /\/(index\.html)?$|\/(learn|talk|progress|lessons|flashcards|quiz|phrasebook|reader|glosser|builder|forms|conquest|grammar)\.html$/;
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
  // ---------- 🔤 how to say it (v2.1.1): letter by letter, hints copied from canon/phrasebook.md §3 (Pronunciation) ----------
  const SAY = { 'š': 'sh', 'ž': 'zh, as in "measure"', 'č': 'ch', 'ğ': 'j, as in "jam"', 'c': 'th, as in "thin"', 'h': 'the German "ich" sound',
    'r': 'French r', 'ë': '"uh"', 'j': 'y, as in "yes"', 'ts': 'ts, as written', 'dz': 'dz, as written' };
  const GHOST = { 'ą': 'a', 'į': 'i', 'ę': 'e', 'ų': 'u', 'ç': 'k', 'ş': 's' };
  function sayHTML(form, plain) {
    const w = String(form).toLowerCase().replace(/[^a-zà-žāēīōūëçşąęįųğ']/g, ''), out = [];
    for (let i = 0; i < w.length; i++) {
      const two = w.slice(i, i + 2), c = w[i];
      if (c === "'") continue;
      if (two === 'ço') { out.push([two, plain ? 'silent here (said "ko" before an ending)' : 'said "ko" here (silent in the plain word)', plain]); i++; continue; }
      if (two === 'ts' || two === 'dz') { out.push([two, SAY[two]]); i++; continue; }
      if (GHOST[c]) { out.push([c, plain ? `silent here (said "${GHOST[c]}" before an ending)` : `said "${GHOST[c]}" here (silent in the plain word)`, plain]); continue; }
      if ('āēīōū'.includes(c)) { out.push([c, `long: hold the ${'aeiou'['āēīōū'.indexOf(c)]} longer`]); continue; }
      if (c === 'u' && w[i + 1] === 'w') { out.push([c, 'said, its own syllable before w']); continue; }
      out.push([c, SAY[c] || '']);
    }
    return `<div class="say"><div class="say-t">${out.map(([l, h, mute]) => `<div class="say-l${h ? ' hint' : ''}${mute ? ' mute' : ''}"><b>${esc(l)}</b>${h ? `<small>${esc(h)}</small>` : ''}</div>`).join('')}</div>
      <p class="say-n">Every other letter sounds as written. Stress: the last syllable if it ends in a consonant or has a long vowel, otherwise the one before.</p></div>`;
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
      ${full ? (() => { const f = (r.clean || r.token || '').replace(/^.*'/, ''), plain = !a.parts.some(p => p.type !== 'root');
        return `<details style="margin-top:8px"><summary style="cursor:pointer; font-weight:700">🔤 How to say ${esc(f)}</summary>${sayHTML(f, plain)}</details>`; })() : ''}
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

  // ---------- 🐞 shake to report ----------
  // The 🐞 in the top bar, Settings → 🐞 Report a problem, or a shake (not on iPhone): a short form, tagged with the page, version, device and person.
  // With family sync on, reports go to reports/<device>-<time>.json in the sync repo (queued when offline); otherwise
  // they stay on this phone. Chilly reads them in 🛠 Workshop → 🐞 Reports.
  const PAGE_NAMES = { 'home.html': 'Learn', 'learn.html': 'Learn', 'talk.html': 'Talk', 'manage.html': 'Manage', 'reader.html': 'Stories', 'progress.html': 'Family', 'index.html': 'Lookup',
    'lessons.html': 'Lessons', 'sheet.html': 'Lesson sheet', 'lesson.html': 'Lesson', 'flashcards.html': 'Cards', 'quiz.html': 'Quiz', 'phrasebook.html': 'Phrases', 'pile.html': 'My pile',
    'games.html': 'Kids', 'record.html': 'Record', 'grading.html': 'Grading', 'settings.html': 'Settings', 'workshop.html': 'Workshop', 'forms.html': 'Forms',
    'builder.html': 'Build', 'glosser.html': 'Gloss', 'insights.html': 'Insights', 'storywords.html': 'Story word list', 'reports.html': 'Reports', 'grammar.html': 'Grammar', 'check.html': 'Level check', 'conquest.html': 'Conquest', 'alphabet.html': 'Alphabet', 'talpals.html': 'TalPals', 'testing.html': 'Testing' };
  const SHAKE = 'wl.shake';
  const shakeNeedsPermission = () => typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function';
  // iPhones forget motion access whenever the app closes and would ask at every opening, so there it's the 🐞 button only (v2.6.2)
  const shakeOn = () => typeof DeviceMotionEvent !== 'undefined' && !shakeNeedsPermission() && store.get(SHAKE, null) !== 'off';
  async function enableShake() { if (shakeNeedsPermission()) return false; store.set(SHAKE, 'on'); listenShake(); return true; }
  function disableShake() { store.set(SHAKE, 'off'); }
  let shakeBound = false, peaks = [], lastShake = 0;
  function onMotion(e) {
    if (store.get(SHAKE, null) === 'off') return;
    const a = e.accelerationIncludingGravity || e.acceleration; if (!a) return;
    const g = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2), now = Date.now();
    if (Math.abs(g - 9.8) > 14) { peaks = peaks.filter(t => now - t < 900); peaks.push(now); }
    if (peaks.length >= 3 && now - lastShake > 4000 && !document.querySelector('dialog[open], #reportSheet.open')) { lastShake = now; peaks = []; reportSheet(); }
  }
  function listenShake() { if (shakeBound || typeof window.DeviceMotionEvent === 'undefined') return; shakeBound = true; window.addEventListener('devicemotion', onMotion); }
  if (shakeOn()) listenShake();
  function shrinkImage(file, max = 900) {
    return new Promise((res, rej) => { const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', .7)); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad image')); }; img.src = url; });
  }
  const REP_LOCAL = 'wl.reports.local';
  function reportSheet() {
    let sh = document.getElementById('reportSheet');
    if (!sh) { sh = document.createElement('div'); sh.id = 'reportSheet'; sh.className = 'more'; document.body.appendChild(sh); }
    const page = PAGE_NAMES[here()] || document.title, detail = (window.WL && WL.pageDetail) || '';
    const kinds = ["Doesn't work", 'Looks wrong', 'Idea'];
    let kind = kinds[0], shot = null;
    sh.innerHTML = `<div class="panel">
      <div class="row"><b class="grow" style="font-size:20px">🐞 Something wrong?</b><button class="chip" data-rx aria-label="Close">✕</button></div>
      <div class="muted" style="margin:2px 0 8px">${esc(page)}${detail ? ' · ' + esc(detail) : ''}</div>
      <div class="row" style="gap:6px; margin-bottom:8px">${kinds.map((k, i) => `<button class="chip" data-kind="${esc(k)}" aria-pressed="${i === 0}">${esc(k)}</button>`).join('')}</div>
      <textarea id="repText" placeholder="What happened?"></textarea>
      <div id="repShot"></div>
      <div class="row" style="margin-top:8px"><label class="chip" style="display:inline-flex; align-items:center; min-height:44px; cursor:pointer">📷 Add a screenshot<input type="file" accept="image/*" hidden id="repFile"></label>
        <span class="grow"></span><button class="primary" data-rsend>Send</button></div></div>`;
    sh.classList.add('open');
    const close = () => sh.classList.remove('open');
    sh.onclick = e => { if (e.target === sh || e.target.closest('[data-rx]')) close(); };
    sh.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => { kind = b.dataset.kind; sh.querySelectorAll('[data-kind]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    $('#repFile', sh).onchange = async e => { const f = e.target.files[0]; if (!f) return;
      try { shot = await shrinkImage(f); $('#repShot', sh).innerHTML = `<img src="${shot}" alt="" style="max-height:120px; border-radius:10px; margin-top:8px; border:1px solid var(--line)">`; } catch { toast('Could not use that picture'); } };
    $('[data-rsend]', sh).onclick = async () => {
      const text = $('#repText', sh).value.trim(); if (!text && !shot) { $('#repText', sh).focus(); return; }
      const dev = window.SYNC ? SYNC.device() : { id: 'phone', label: '' };
      const r = { app: 'family-language-report', v: 1, at: Date.now(), device: dev.id, label: (window.SYNC && SYNC.cfg()?.label) || dev.label || '', person: kidsLocked() ? (store.get('wl.kids.me', null) || me()) : me(),
        page, detail, version: VERSION, ua: navigator.userAgent, kind, text, shot,
        env: { look: LOOKS[look()].label, theme: theme(), text: String(textSize()), motion: motion() === 'on' && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'on' : matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduce' : 'off', kids: kidsMode() ? 'kids-only' : '', w: innerWidth, sync: !!(window.SYNC && SYNC.on()) } };
      close();
      if (window.SYNC && SYNC.on()) { SYNC.sendReport(r); toast('🐞 Sent. Thank you!'); }
      else { const l = store.get(REP_LOCAL, []) || []; l.unshift(r); if (!store.set(REP_LOCAL, l.slice(0, 40))) { r.shot = null; l[0] = r; store.set(REP_LOCAL, l.slice(0, 40)); }
        store.set('wl.reports.badge', l.filter(x => !x.done).length); toast('🐞 Saved on this phone. Thank you!'); }
    };
  }

  // ---------- ⚑ This looks wrong (v2.4.7): a one-tap report on any word, quiz question, sentence or story line ----------
  // A small ⚑ is added to these spots; the report carries the page, the item and the version by itself.
  const FLAG_SPOTS = ['.q .prompt', '.rd .line .jo', '#wlSheet .morph', '.qbig', '.ex .jo', '.pairq b', 'body:not(.study) .sent', '.study .stkind', '#stfb.bad .tt', '[data-flagme]'];   // study screens: one ⚑ beside the heading, one on a wrong answer
  const FLAG_WHY = ['Spelling looks off', 'Wrong meaning', 'Marked me wrong', 'Sounds wrong', 'Broken screen', 'Other'];
  function flagSheet(item) {
    let sh = document.getElementById('flagSheet');
    if (!sh) { sh = document.createElement('div'); sh.id = 'flagSheet'; sh.className = 'more'; document.body.appendChild(sh); }
    const page = PAGE_NAMES[here()] || document.title, detail = (window.WL && WL.pageDetail) || '';
    let why = '';
    sh.innerHTML = `<div class="panel">
      <div class="row"><b class="grow" style="font-size:20px">⚑ This looks wrong</b><button class="chip" data-fx aria-label="Close">✕</button></div>
      <div style="background:var(--bg); border:1px solid var(--line); border-radius:12px; padding:8px 12px; margin:8px 0; font-size:13px; color:var(--muted); line-height:1.5">
        Sent with it: <b style="color:var(--ink)">${esc(page)}${detail ? ' · ' + esc(detail) : ''} · ${esc(item.slice(0, 80))}</b><br>${esc(VERSION.split(' ')[0])} · ${esc(kidsLocked() ? (store.get('wl.kids.me', null) || me()) : me())}</div>
      <div style="font-size:14px; font-weight:600">What's off? <span class="muted" style="font-weight:500">(one tap is enough)</span></div>
      <div class="row" style="gap:6px; flex-wrap:wrap; margin:8px 0">${FLAG_WHY.map(k => `<button class="chip" data-fw="${esc(k)}">${esc(k)}</button>`).join('')}</div>
      <input id="flagNote" placeholder="Note (optional)" style="width:100%; font-size:16px">
      <div id="flagShot"></div>
      <div class="row" style="margin-top:10px; gap:8px"><label class="chip" style="display:inline-flex; align-items:center; min-height:44px; cursor:pointer">📷 Screenshot<input type="file" accept="image/*" hidden id="flagFile"></label>
        <span class="grow"></span><button class="primary" data-fsend disabled style="background:var(--bad); border-color:var(--bad)">Send</button></div></div>`;
    sh.classList.add('open');
    let shot = null;
    const close = () => sh.classList.remove('open');
    sh.onclick = e => { if (e.target === sh || e.target.closest('[data-fx]')) close(); };
    sh.querySelectorAll('[data-fw]').forEach(b => b.onclick = () => { why = b.dataset.fw; sh.querySelectorAll('[data-fw]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('[data-fsend]', sh).disabled = false; });
    $('#flagFile', sh).onchange = async e => { const f = e.target.files[0]; if (!f) return; try { shot = await shrinkImage(f); $('#flagShot', sh).innerHTML = `<img src="${shot}" alt="" style="max-height:100px; border-radius:10px; margin-top:8px">`; } catch { toast('Could not use that picture'); } };
    $('[data-fsend]', sh).onclick = () => {
      const note = $('#flagNote', sh).value.trim();
      const dev = window.SYNC ? SYNC.device() : { id: 'phone', label: '' };
      const r = { app: 'family-language-report', v: 1, at: Date.now(), device: dev.id, label: (window.SYNC && SYNC.cfg()?.label) || dev.label || '', person: kidsLocked() ? (store.get('wl.kids.me', null) || me()) : me(),
        page, detail, version: VERSION, ua: navigator.userAgent, kind: 'Looks wrong', text: `⚑ ${why}: “${item}”${note ? '\n' + note : ''}`, item, why, shot,
        env: { look: LOOKS[look()].label, theme: theme(), kids: kidsMode() ? 'kids-only' : '', w: innerWidth, sync: !!(window.SYNC && SYNC.on()) } };
      close();
      if (window.SYNC && SYNC.on()) { SYNC.sendReport(r); toast('⚑ Sent. Thank you!'); }
      else { const l = store.get(REP_LOCAL, []) || []; l.unshift(r); if (!store.set(REP_LOCAL, l.slice(0, 40))) { r.shot = null; l[0] = r; store.set(REP_LOCAL, l.slice(0, 40)); }
        store.set('wl.reports.badge', l.filter(x => !x.done).length); toast('⚑ Saved on this phone. Thank you!'); }
    };
  }
  function addFlags(root = document) {
    if (here() === 'games.html') return;
    root.querySelectorAll?.(FLAG_SPOTS.join(',')).forEach(el => {
      if (el.querySelector(':scope > .flagb') || el.closest('#flagSheet, #reportSheet, .flagb') || !el.textContent.trim()) return;
      const b = document.createElement('button'); b.className = 'flagb'; b.type = 'button'; b.setAttribute('aria-label', 'This looks wrong'); b.textContent = '⚑';
      el.appendChild(b);
    });
  }
  document.addEventListener('click', e => { const b = e.target.closest('.flagb'); if (!b) return; e.preventDefault(); e.stopPropagation();
    const el = b.parentElement, item = (el.dataset.flagme || (el.matches('.stkind, .tt') ? [...document.querySelectorAll('#app h1, #app .jo, #app .stsoft .lo, #app .sent, #stfb .ans, #stfb .stcard')].slice(0, 4).map(x => x.innerText).join(' · ') : el.textContent).replaceAll('⚑', '')).replace(/\s+/g, ' ').trim(); flagSheet(item); }, true);
  new MutationObserver(ms => { if (ms.some(m => m.addedNodes.length)) addFlags(); }).observe(document.documentElement, { childList: true, subtree: true });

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
        const w = nameRows(parseWordList(text));
        if (!w.length) continue;
        const old = new Map(lib.words.map(x => [x.id, x]));
        setWords(w, 'replace', '');
        lib.srcHash = h; store.set(KEY, { ...lib, words: lib.words.map(({ id, word, ipa, pos, meaning }) => ({ id, word, ipa, pos, meaning })) });
        // 🆕 which words are new (v2.1). Changed spellings/meanings are counted for the toast only.
        if (old.size) {
          const t = Date.now(), add = store.get(NEWW, {}) || {}; let n = 0, ch = 0;
          for (const x of w) { const o = old.get(x.id);
            if (!o || !o.meaning) { if (x.meaning && !add[x.id]) { add[x.id] = t; n++; } }
            else if (o.meaning !== x.meaning || o.word !== x.word) ch++; }
          store.set(NEWW, add);
          if (n) toast(`🆕 Word list updated: ${n} new word${n > 1 ? 's' : ''}${ch ? `, ${ch} changed` : ''} · tap to see`, 'new.html');
          else if (ch) toast(`Word list updated: ${ch} word${ch > 1 ? 's' : ''} changed`);
        }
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

  const VERSION = 'v2.9.6 · 2027-01-01';
  window.WL = {
    VERSION, checkForUpdate,
    store, fold, soundKey, esc, $, $$, isVowel,
    parseWordList, setWords, words, defined, find, get lib() { return lib; },
    stars, toggleStar, RULES, analyze, glossOf, rootEntry, shortMeaning, build, variantFor,
    toast, download, mountNav, importDialog, importWords, noWordsHTML, grownUp, master, slug, mix, mixBar, famGoal, famCount, setFamGoal, famRingHTML, famCheck, familyNames, hasSecret, setSecret, gateOpen, trashPerson, trashList, restorePerson, askWho, claimName, familyNames,
    famInfo, recordChanges, changes, markChangesSeen, newDot, backupExport, backupRestore, combineValue, unGone, isGone,
    wordResult, wordStats, drillResult, drillStats, answer, unanswer, asked, answerLog, monday, strength, wordLevel, LEVELS, LEVEL_LABEL,
    people, addPerson, me, setMe, day, log, activity, activityRaw, streak, palMerge, palSum, kidMerge, pileMerge, kidsMode, kidsLocked, setKidsMode: on => { store.set(KM, !!on); if (!on) sessionStorage.removeItem(KM_UNTIL); }, theme, setTheme, textSize, setTextSize, goal, weekGoal, isKid, setGoal, todayCount, weekCount, ringHTML, goalDialog, celebrate, myCards, addMyCard, delMyCard, cardBtn, formCardBtn, paradigm, formsHTML, isVerb, isFamily, pile, pileAdd, pileRemove, renamePersonData, deletePersonData, wordOfDay, phraseOfDay, personAvatar, setPersonAvatar, avatarDialog,
    wordSheet, analysisHTML, morphHTML, sayHTML, SAYHINT: SAY, GHOST, tappable, tokenRe,
    pace, setPace, PACES, look, setLook, LOOKS, applyLook, motion, setMotion, celebrate, newWords, recapDays, storiesReadIn, phrasesSaidIn, known, knownList, storyKnown, markStoryRead, markWeek, readLog, rootOf, tokensOf, ipa, ipaHTML, spellIPA,
    tonightPhrase, tonightCandidates, swapTonight, tick, weekDays, ticksFor, saidToday, saidCount, tonightState, setTonight, info,
    avatarHTML, avatarKey, palKey, setDrawn, emojiOf, backHref, MANAGE_PAGES, HUBS, avatarDialog,
    reportSheet, enableShake, disableShake, shakeOn, shakeNeedsPermission, isSecret, shrinkImage, PAGE_NAMES, here, pageDetail: '',
  };
  document.addEventListener('DOMContentLoaded', mountNav);
  document.addEventListener('DOMContentLoaded', () => mixBar());
  window.addEventListener('hashchange', () => { if (!mix.active()) document.getElementById('mixbar')?.remove(); else mixBar(); });
  window.addEventListener('hashchange', () => { const n = document.querySelector('nav.tabbar'); if (n && (kidsLocked() || /^(games|grammar|alphabet)\.html$/.test(here()))) n.outerHTML = nav(); });
})();

// ---------- 👑 Profiles & permissions (v2.2.7) ----------
// One synced record (wl.perm): the Admin PIN (hash only), each person's role and what they can see, and the admin phones.
// Nothing is restricted until an Admin PIN is set. An admin phone (PIN entered once in 🛠 Workshop → 👑 Admin) skips every
// password, except in kids-only mode. Admins see everything; everyone else follows their own panel.
(() => {
  const { store, esc } = WL;
  const PERM = 'wl.perm', DEV = 'wl.admin.device', PREV = 'wl.perm.preview', OPENED = 'wl.perm.opened';
  // [key, group, label, note, learner default (1 on / 0 off), pages it covers (file or file#hash)]
  const FEATS = [
    ['tonight', 'home', "🌙 Tonight's review, story and phrase", '', 1, []],
    ['moments', 'home', '🌤 Hadzia moments', 'a phrase for each part of the day', 1, []],
    ['recap', 'home', '📅 Weekly recap card', '', 1, []],
    ['famgoal', 'home', '👪 Family goal card', '', 1, []],
    ['grammar', 'home', '🧠 Grammar', 'Grammar drills, the Rule book, Say it, and Write and check', 1, ['grammar.html']],
    ['check', 'home', '📏 Level check', '', 1, ['check.html']],
    ['lessons', 'learn', '📘 Lessons', '', 1, ['lesson.html', 'sheet.html', 'lessons.html']],
    ['cards', 'learn', '🃏 Cards', '', 1, ['flashcards.html']],
    ['quiz', 'learn', '🔤 Word quiz', '', 1, ['quiz.html']],
    ['phrasesq', 'learn', '✍️ Phrase quiz', '', 1, ['quiz.html#phrases']],
    ['listen', 'learn', '👂 Listening', '', 1, ['quiz.html#listen']],
    ['drills', 'learn', '🔁 Endings drill', '', 1, ['quiz.html#drills']],
    ['newwords', 'learn', '🆕 New words', '', 1, ['new.html']],
    ['pile', 'learn', '📌 My pile', '', 1, ['pile.html']],
    ['stories', 'read', '📖 Stories (Read & Listen)', '', 1, ['reader.html']],
    ['record', 'read', '🎙 Record', '', 1, ['record.html']],
    ['lookup', 'read', '🔎 Lookup', '', 1, ['index.html']],
    ['phrasebook', 'read', '💬 Phrase list', '', 1, ['phrasebook.html']],
    ['conquest', 'read', '⚔️ Conquest', 'the head-to-head map game', 1, ['conquest.html']],
    ['board', 'read', '💬 Family board', 'messages on the Talk tab', 1, []],
    ['family', 'tools', '👪 Family page', '', 1, ['progress.html']],
    ['insights', 'tools', '📊 Insights', '', 1, ['insights.html']],
    ['insightsAll', 'tools', "📊 Everyone's Insights", 'off = only their own', 0, []],
    ['grading', 'tools', '📝 Grading', '', 0, ['grading.html']],
    ['reports', 'tools', '🐞 Reports inbox', 'sending a report always works', 0, ['reports.html']],
    ['workshop', 'tools', '🛠 Workshop', 'words, forms, build, gloss, story words', 0, ['workshop.html', 'forms.html', 'builder.html', 'glosser.html', 'storywords.html']],
    ['kidsgames', 'tools', '🎈 Kids (from Family)', '', 1, []],
    ['act.goal', 'act', 'Change the family goal', '', 0, []],
    ['act.settings', 'act', 'Family & data settings', 'people, kids, lessons, sync, backup, word list', 0, []],
    ['act.delete', 'act', 'Delete people or progress', '', 0, []],
    ['k.games', 'kids', '🎮 Games', '', 1, ['games.html#games']],
    ['k.trophies', 'kids', '🏆 Trophies', '', 1, ['games.html#trophies']],
    ['k.decorate', 'kids', '🎨 Decorate', '', 1, ['games.html#decorate']],
    ['k.missions', 'kids', '🎯 Missions', '', 1, ['games.html#missions']],
    ['k.story', 'kids', '📖 Story time', '', 1, ['games.html#story']],
  ].map(([key, group, label, note, def, pages]) => ({ key, group, label, note, def, pages }));
  const GROUPS = { home: '☀️ Today', learn: '📘 Learn', read: '📖 Read, listen, look up', tools: '🛠 Tools', act: '✋ Allowed to', kids: '🎈 Kids app' };
  const F = Object.fromEntries(FEATS.map(f => [f.key, f]));

  const perm = () => store.get(PERM, null) || { t: 0, pin: null, people: {}, devices: {} };
  function savePerm(p) { p.t = Date.now(); store.set(PERM, p); document.dispatchEvent(new CustomEvent('wl:perm'));
    if (window.SYNC?.on?.()) setTimeout(() => Promise.resolve().then(() => SYNC.syncNow?.()).catch(() => {}), 300); }
  const active = () => !!perm().pin?.h;
  const kids = () => (store.get('wl.kids.players', []) || []).map(k => k.name);
  const isKidName = n => !WL.people().includes(n) && kids().includes(n);
  function roleOf(n) { const r = perm().people?.[n]?.role; return isKidName(n) ? 'kid' : r === 'admin' ? 'admin' : 'grown'; }
  const admins = () => WL.people().filter(n => roleOf(n) === 'admin');
  const previewing = () => sessionStorage.getItem(PREV) || '';
  const page = () => location.pathname.split('/').pop() || 'index.html';
  const who = () => previewing() || (page() === 'games.html' ? store.get('wl.kids.me', '') : WL.me());
  function isAdminDevice() { const d = store.get(DEV, null), p = perm(); return !!(p.pin?.h && d?.h === p.pin.h && p.devices?.[d.id]); }
  const lessonWeek = () => +(window.LESSONS?.currentN?.() || store.get('wl.lessons.current', null)?.week || 0);
  function ruleOf(n, key) { const r = perm().people?.[n]?.items?.[key]; return r != null ? r : F[key]?.def ? 'on' : 'off'; }
  function isOpen(r) {
    if (r === 'on') return true; if (r === 'off' || !r) return false;
    if (r.w) return lessonWeek() >= r.w;
    if (r.d) return WL.day() >= r.d;
    return false;
  }
  function can(key, n = who()) {
    const f = F[key]; if (!f || !active()) return true;
    if (f.group !== 'kids' && isAdminDevice() && !previewing()) return true;
    if (!n) return true;
    const role = roleOf(n);
    if (role === 'admin') return true;
    if ((f.group === 'kids') !== (role === 'kid')) return true;   // kids' switches only apply to kids, and the rest only to grown-ups
    return isOpen(ruleOf(n, key));
  }
  const ruleLabel = r => r === 'on' ? 'On' : r === 'off' || !r ? 'Off' : r.w ? `Week ${r.w}` : r.d ? new Date(r.d + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Off';

  // which switch covers a link or a page
  function keyFor(file, hash = '') {
    hash = hash ? (hash.startsWith('#') ? hash : '#' + hash) : '';
    if (/^#mix/.test(hash)) return null;   // Tonight's review always works
    let best = null;
    for (const f of FEATS) for (const p of f.pages) {
      const [pf, ph] = p.split('#');
      if (pf !== file) continue;
      if (ph) { if (hash.startsWith('#' + ph)) return f.key; }
      else if (!best) best = f.key;
    }
    if (file === 'games.html') return hash ? null : (page() === 'games.html' ? null : 'kidsgames');
    return best;
  }
  function hrefKey(href) {
    if (!href || /^(https?:|mailto:|javascript:)/.test(href) && !href.startsWith(location.origin)) return null;
    let h = href.startsWith(location.origin) ? href.slice(location.origin.length) : href;
    const i = h.indexOf('#'), file = (i < 0 ? h : h.slice(0, i)).split('?')[0].split('/').pop() || (i === 0 ? page() : 'index.html');
    return keyFor(file, i < 0 ? '' : h.slice(i));
  }

  // ---- hide what this person can't use (links, tabs, cards marked data-perm), and keep them off blocked pages
  const hide = el => { if (el.closest('[data-permfree]')) return; el.style.setProperty('display', 'none', 'important'); el.dataset.permhid = '1'; };
  function apply(root = document) {
    if (!active()) return;
    root.querySelectorAll('a[href]').forEach(a => { const k = hrefKey(a.getAttribute('href')); if (k && !can(k)) hide(a); });
    root.querySelectorAll('[data-perm]').forEach(el => { if (el.dataset.perm.split(' ').some(k => !can(k))) hide(el); });
  }
  function guard() {
    if (!active()) return;
    const k = keyFor(page(), location.hash);
    if (!k || can(k)) return;
    const n = who(), msg = `🔒 ${F[k].label.replace(/^\S+\s/, '')} isn't open for ${n || 'this profile'} yet`;
    if (page() === 'games.html') { history.replaceState(null, '', location.pathname + '#home'); setTimeout(() => { WL.toast(msg); window.dispatchEvent(new HashChangeEvent('hashchange')); }, 50); return; }
    sessionStorage.setItem('wl.perm.msg', msg); location.replace(page() === 'learn.html' ? 'settings.html' : 'learn.html');
  }
  // 🎉 tell someone when something opens for them (by lesson week or date)
  function tellOpened() {
    const n = who(); if (!active() || previewing() || !n || roleOf(n) === 'admin' || perm().people?.[n]?.tell === false) return;
    const seen = store.get(OPENED, {}) || {}, mine = seen[n] ||= {}; let news = [];
    for (const f of FEATS) { const r = ruleOf(n, f.key); if (typeof r === 'object' && r && isOpen(r) && !mine[f.key]) { mine[f.key] = Date.now(); news.push(f.label); } }
    if (news.length) { store.set(OPENED, seen); setTimeout(() => { WL.toast(`🎉 Now open for you: ${news.join(', ')}`); WL.celebrate?.(); }, 800); }
  }
  function banner() {
    const n = previewing(); document.getElementById('permPrev')?.remove(); if (!n) return;
    const b = document.createElement('div'); b.id = 'permPrev'; b.setAttribute('data-permfree', '');
    b.style.cssText = 'position:sticky; top:0; z-index:80; background:#2b2618; color:#fff; padding:8px 12px; display:flex; align-items:center; gap:8px; font-size:14px; border-radius:0 0 14px 14px';
    b.innerHTML = `<span style="flex:1">👀 Previewing <b>${esc(n)}</b>'s view</span><button style="font-size:13px; padding:5px 12px">Exit</button>`;
    b.querySelector('button').onclick = () => { sessionStorage.removeItem(PREV); location.href = 'workshop.html#admin'; };
    document.body.prepend(b);
  }

  // admin phones skip every password (not in kids-only mode, so the kids stay in their app)
  if (isAdminDevice() && !WL.kidsMode()) { sessionStorage.setItem('wl.gate.open', '1'); sessionStorage.setItem('wl.grownup.unlocked', '1'); }
  const master0 = WL.master;
  WL.master = async why => {
    if (!can('act.delete')) { WL.toast(`🔒 ${who() || 'This profile'} can't delete. Ask an admin.`); return false; }
    if (isAdminDevice() && !WL.kidsMode()) return true;
    return master0(why);
  };
  const famSet0 = WL.setFamGoal;
  WL.setFamGoal = n => { if (!can('act.goal')) { WL.toast('🔒 Only an admin can change the family goal here'); return; } return famSet0(n); };

  let raf = 0;
  const later = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; apply(); }); };
  function start() {
    guard(); banner(); apply(); tellOpened();
    const m = sessionStorage.getItem('wl.perm.msg'); if (m) { sessionStorage.removeItem('wl.perm.msg'); setTimeout(() => WL.toast(m), 300); }
    new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('hashchange', () => { guard(); later(); });
  document.addEventListener('wl:synced', () => { guard(); later(); });

  // ---- admin helpers (used by 🛠 Workshop → 👑 Admin)
  async function hashPin(pin) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('talo-admin|' + String(pin).trim())); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  const devLabel = () => store.get('wl.sync.cfg', null)?.label || window.SYNC?.device?.()?.label || 'This phone';
  function registerDevice(h, label) {
    const id = store.get(DEV, null)?.id || Math.random().toString(36).slice(2, 10);
    store.set(DEV, { id, h }); const p = perm(); (p.devices ||= {})[id] = { label: label || devLabel(), t: Date.now() }; savePerm(p);
    sessionStorage.setItem('wl.gate.open', '1'); sessionStorage.setItem('wl.grownup.unlocked', '1');
  }
  async function setPin(pin, label) {
    const p = perm(), h = await hashPin(pin), me = WL.me();
    p.pin = { h, t: Date.now() }; p.devices = {}; p.people ||= {};
    if (!WL.people().some(n => p.people[n]?.role === 'admin') && me) (p.people[me] ||= {}).role = 'admin';
    store.set(PERM, p); registerDevice(h, label);
  }
  async function checkPin(pin) { return !!perm().pin?.h && await hashPin(pin) === perm().pin.h; }
  function forgetDevice(id) { const p = perm(); delete p.devices?.[id]; savePerm(p); if (store.get(DEV, null)?.id === id) store.set(DEV, null); }
  function setRole(n, role) { const p = perm(); (p.people[n] ||= {}).role = role; savePerm(p); }
  function setRule(n, key, r) { const p = perm(); const x = (p.people[n] ||= {}); (x.items ||= {})[key] = r; savePerm(p); }
  function setItems(n, items) { const p = perm(); (p.people[n] ||= {}).items = { ...items }; savePerm(p); }
  function setTell(n, on) { const p = perm(); (p.people[n] ||= {}).tell = !!on; savePerm(p); }
  // v2.4.2: family-wide options set by admins (synced in wl.perm): race = 'pct' (each person's own goal) | 'pts' (plain week points)
  const opt = k => perm().opts?.[k];
  function setOpt(k, v) { const p = perm(); (p.opts ||= {})[k] = v; savePerm(p); }
  function setList(n, list) { const p = perm(); const x = (p.people[n] ||= {}); if (list && list.length) x.list = list; else delete x.list; savePerm(p); }
  function preset(kind, from) {
    if (kind === 'copy') return { ...(perm().people?.[from]?.items || {}) };
    return Object.fromEntries(FEATS.map(f => [f.key, kind === 'all' ? 'on' : f.def ? 'on' : 'off']));
  }
  WL.perm = { FEATS, GROUPS, F, get: perm, active, can, roleOf, ruleOf, ruleLabel, isOpen, admins, isAdminDevice, previewing, who, apply,
    setPin, checkPin, registerDevice, forgetDevice, setRole, setRule, setItems, setTell, setList, opt, setOpt, preset, devLabel, deviceId: () => store.get(DEV, null)?.id || '',
    preview: n => { if (n) sessionStorage.setItem(PREV, n); else sessionStorage.removeItem(PREV); } };
  WL.can = can;
})();

// ---------- 🎯 Daily checklist goals + the family race by % (v2.3.3) ----------
// Admins give each person a daily checklist (synced in wl.perm: people[name].list = [[item, target], …]).
// A day's % = the average of each item's share done (capped at 100%). The race adds up Mon–Sun ÷ 7, so 7 full days = 100%.
// Someone without a checklist races by their points goal: week points ÷ week goal.
(() => {
  // [key, icon, label, unit, starting target, step, who: g grown-ups / k kids / gk both]
  const ITEMS = [
    ['lesson', '📚', 'Finish a lesson', 'lessons', 1, 1, 'g'],
    ['story', '📖', 'Read a story', 'to the end', 1, 1, 'gk'],
    ['cards', '🃏', 'Cards', 'points', 10, 5, 'g'],
    ['quiz', '🔤', 'Word quiz', 'points', 10, 5, 'g'],
    ['phrases', '✍️', 'Phrase quiz', 'points', 10, 5, 'g'],
    ['listen', '👂', 'Listening', 'points', 10, 5, 'g'],
    ['drills', '🔁', 'Endings drill', 'points', 10, 5, 'g'],
    ['grammar', '🧠', 'Grammar', 'points', 10, 5, 'g'],
    ['sheet', '📝', 'Worksheet', 'points', 10, 5, 'g'],
    ['kids', '🎈', 'Kids app', 'points', 10, 5, 'k'],
    ['dada', '🧑‍🍼', 'Lesson with Dada', 'lessons', 1, 1, 'k'],
    ['tonight', '🌙', "Say Tonight's phrase", '', 1, 1, 'gk'],
    ['record', '🎙', 'Recordings', 'recordings', 1, 1, 'g'],
    ['points', '⭐', 'Daily points', 'any practice', 20, 5, 'gk'],
  ];
  const I = Object.fromEntries(ITEMS.map(x => [x[0], { key: x[0], ic: x[1], label: x[2], unit: x[3], def: x[4], step: x[5], who: x[6] }]));
  const PRESETS = { light: { name: '🌱 Light day', g: [['tonight', 1], ['points', 10]], k: [['kids', 5], ['tonight', 1]] },
    learner: { name: '📘 Learner', g: [['lesson', 1], ['story', 1], ['cards', 10]], k: [['kids', 10], ['story', 1]] } };
  const list = n => { const l = WL.perm?.get?.()?.people?.[n]?.list; return Array.isArray(l) && l.length ? l.filter(([k]) => I[k]) : null; };
  const dayOf = t => WL.day(new Date(t));
  function have(n, key, d = WL.day()) {
    const raw = WL.activityRaw(n)[d] || {};
    if (key === 'lesson') { try { const D = (WL.usage(n).done || []).filter(x => dayOf(x.t) === d); return D.filter(x => x.k === 'lesson' || x.k === 'extra').length + D.filter(x => x.k === 'stop').length / 2; } catch { return 0; } }   // v2.7.0: two stops on the road = one lesson
    if (key === 'story') return raw.read || 0;
    if (key === 'dada') { try { const s = JSON.parse(localStorage.getItem('talo.pals.p.' + n) || '{}'); return (s.lessonLog || []).filter(x => x.d === d).length; } catch { return 0; } }
    if (key === 'tonight') return WL.ticksFor(d).some(x => x.name === n) ? 1 : 0;
    if (key === 'points') return Object.values(WL.activity(n)[d] || {}).reduce((s, v) => s + v, 0);
    return raw[key] || 0;
  }
  function today(n, d = WL.day()) { const l = list(n); return l ? l.map(([k, g]) => ({ ...I[k], target: g, have: have(n, k, d), done: have(n, k, d) >= g })) : null; }
  function dayPct(n, d) { const t = today(n, d); return t ? Math.round(t.reduce((s, x) => s + Math.min(1, x.have / Math.max(1, x.target)), 0) / t.length * 100) : null; }
  function week(n) {
    const ds = WL.weekDays(), d0 = new Date(ds[0] + 'T12:00'), all = [...Array(7).keys()].map(i => { const x = new Date(d0); x.setDate(d0.getDate() + i); return WL.day(x); });
    const l = list(n);
    if (l) { const days = all.map(d => ds.includes(d) ? dayPct(n, d) : null); return { pct: Math.round(days.reduce((s, v) => s + (v || 0), 0) / 7), days, list: true }; }
    const g = WL.weekGoal(n), pts = WL.weekCount(n); return { pct: g ? Math.round(pts / g * 100) : 0, days: all.map(d => ds.includes(d) ? null : null), list: false, pts, goal: g };
  }
  const summary = n => { const l = list(n); return l ? l.map(([k, g]) => `${I[k].ic} ${I[k].label}${g > 1 ? ' ' + g : ''}`).join(' · ') : ''; };
  const set = (n, l) => WL.perm.setList(n, l);
  WL.goals = { ITEMS, I, PRESETS, list, have, today, dayPct, week, summary, set };
  // 🏁 the family race, in one place since v2.5.0 (the top bar, Family and the ring celebration all need it)
  WL.raceMode = () => (WL.perm?.opt?.('race') === 'pts' ? 'pts' : 'pct');
  WL.race = () => {
    const mode = WL.raceMode();
    const r = WL.familyNames().map(n => { const w = week(n); return { n, av: WL.personAvatar(n), week: w.pct, pct: w.pct, goalPct: w.pct, days: w.days, list: w.list, pts: WL.weekCount(n), mode }; });
    if (mode === 'pts') { const top = Math.max(1, ...r.map(x => x.pts)); r.forEach(x => { x.pct = Math.round(x.pts / top * 100); x.week = x.pts; }); return r.sort((a, b) => b.pts - a.pts || b.goalPct - a.goalPct); }
    return r.sort((a, b) => b.pct - a.pct || b.pts - a.pts);
  };
})();

// ---------- 📈 Usage tracking (v2.2.8): active time, sessions, pages, and runs started / finished / left ----------
// Per person, per phone (wl.usage.<person>); each phone syncs its own copy and WL.usage(p) adds them up.
// Active time = the screen is showing and someone touched, typed or scrolled in the last 2 minutes (audio playing counts too).
(() => {
  const { store } = WL;
  const UK = p => 'wl.usage.' + p, TICK = 5000, IDLE = 120000, GAP = 15 * 60000, KEEP_DAYS = 120, KEEP_SES = 80;
  const page = () => location.pathname.split('/').pop() || 'index.html';
  const QH = { '#phrases': 'Phrases', '#listen': 'Listening', '#drills': 'Endings drill', '#mix-words': 'Tonight review', '#mix-phrases': 'Tonight review', '#pile': 'Phrases' };
  function label() {
    const p = page(), n = WL.PAGE_NAMES?.[p] || p.replace('.html', ''), h = location.hash.split('/')[0];
    if (p === 'quiz.html') return 'Quiz · ' + (QH[h] || (h.startsWith('#lesson') ? 'Lesson phrases' : h.startsWith('#mix') ? 'Tonight review' : 'Words'));
    if (p === 'games.html') { const k = h.slice(1) || 'home'; return 'Kids · ' + (k.startsWith('story') ? 'Story time' : k); }
    if (p === 'workshop.html' && h.startsWith('#admin')) return 'Admin';
    if (p === 'reader.html') return h ? 'Reading a story' : 'Read & Listen';
    if (p === 'lesson.html') return /\/look$/.test(h) ? 'Lesson · review' : /\/(go)$/.test(location.hash) ? 'Lesson' : 'Lesson · start';
    return n;
  }
  const who = () => WL.perm?.previewing?.() ? '' : page() === 'games.html' ? store.get('wl.kids.me', '') : WL.me();
  const get = p => store.get(UK(p), null) || { days: {}, ses: [], fl: {}, open: {} };
  let lastInput = Date.now(), buf = 0, cur = '', dirty = false;
  const mark = () => { lastInput = Date.now(); };
  ['pointerdown', 'keydown', 'scroll', 'touchstart', 'wheel'].forEach(e => addEventListener(e, mark, { passive: true, capture: true }));
  const playing = () => [...document.querySelectorAll('audio, video')].some(a => !a.paused) || !!window.AUDIO?.playing?.();
  function add(ms) {
    const p = who(); if (!p || ms <= 0) return;
    const u = get(p), now = Date.now(), d = WL.day(), L = label();
    // a new session after 15 minutes away: runs still open from the last one count as "left" where they were
    let s = u.ses[u.ses.length - 1];
    if (!s || now - s.t1 > GAP) {
      if (s) for (const [k, o] of Object.entries(u.open || {})) { if (o.t > s.t1 || o.counted === s.t0) continue; const f = (u.fl[o.k] ||= { st: 0, fin: 0, q: {} }); f.q[o.step || 'start'] = (f.q[o.step || 'start'] || 0) + 1; o.left = (o.left || 0) + 1; o.counted = s.t0; }
      s = { t0: now - ms, t1: now, ms: 0, pg: {}, path: [] }; u.ses.push(s); if (u.ses.length > KEEP_SES) u.ses.splice(0, u.ses.length - KEEP_SES);
      const D = u.days[d] ||= { ms: 0, s: 0, pg: {} }; D.s++;
    }
    s.t1 = now; s.ms += ms; s.pg[L] = (s.pg[L] || 0) + ms; if (s.path[s.path.length - 1] !== L) { s.path.push(L); if (s.path.length > 40) s.path.shift(); }
    const D = u.days[d] ||= { ms: 0, s: 0, pg: {} }; D.ms += ms; D.pg[L] = (D.pg[L] || 0) + ms;
    const h = new Date().getHours(); (D.hr ||= {})[h] = (D.hr[h] || 0) + ms;
    const ks = Object.keys(u.days).sort(); if (ks.length > KEEP_DAYS) for (const k of ks.slice(0, ks.length - KEEP_DAYS)) delete u.days[k];
    u.dev = window.SYNC?.device?.()?.label || u.dev || '';
    store.set(UK(p), u);
  }
  function tick() {
    if (document.visibilityState !== 'visible') return;
    if (Date.now() - lastInput < IDLE || playing()) { buf += TICK; dirty = true; }
    if (buf >= 15000) flush();
  }
  function flush() { if (buf) { add(buf); buf = 0; } dirty = false; }
  setInterval(tick, TICK);
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') flush(); else mark(); });
  addEventListener('hashchange', flush);

  // runs: WL.flow.start('lesson', 'w3-l1', 'Idea 1 of 4') · WL.flow.step(…) · WL.flow.end(…)
  const fk = (k, id) => k + '|' + (id || '');
  const flow = {
    start(k, id, step) { const p = who(); if (!p) return; const u = get(p), key = fk(k, id), f = (u.fl[k] ||= { st: 0, fin: 0, q: {} });
      if (!u.open[key]) { f.st++; u.open[key] = { k, id: id || '', t: Date.now(), step: step || 'start' }; } else if (step) u.open[key].step = step;
      store.set(UK(p), u); },
    step(k, id, step) { const p = who(); if (!p) return; const u = get(p), o = u.open[fk(k, id)]; if (!o) return flow.start(k, id, step); if (o.step !== step) { o.step = step; store.set(UK(p), u); } },
    end(k, id) { const p = who(); if (!p) return; const u = get(p), f = (u.fl[k] ||= { st: 0, fin: 0, q: {} });
      let key = fk(k, id); if (!u.open[key]) { const alt = Object.keys(u.open).filter(x => u.open[x].k === k).sort((a, b) => u.open[b].t - u.open[a].t)[0]; if (alt) key = alt; }   // a run renamed on the way (kids games)
      if (!u.open[key]) f.st++; f.fin++; const o = u.open[key]; delete u.open[key];
      (u.done ||= []).push({ k, id: id || '', t: Date.now(), ms: o ? Date.now() - o.t : 0, left: o?.left || 0 }); if (u.done.length > 120) u.done.splice(0, u.done.length - 120);
      store.set(UK(p), u); },
  };
  // everything for one person: this phone + every synced phone
  function usage(p) {
    const parts = [{ ...get(p), dev: get(p).dev || 'This phone' }];
    for (const [id, dev] of Object.entries(store.get('wl.sync.remote', null)?.devices || {})) { const x = dev.people?.[p]?.usage; if (x && id !== store.get('wl.sync.device', null)?.id) parts.push({ ...x, dev: dev.label || id }); }
    const out = { days: {}, ses: [], fl: {}, open: [], done: [], devs: {} };
    for (const u of parts) {
      for (const [d, D] of Object.entries(u.days || {})) { const o = out.days[d] ||= { ms: 0, s: 0, pg: {}, hr: {} }; o.ms += D.ms || 0; o.s += D.s || 0;
        for (const [k, v] of Object.entries(D.pg || {})) o.pg[k] = (o.pg[k] || 0) + v; for (const [k, v] of Object.entries(D.hr || {})) o.hr[k] = (o.hr[k] || 0) + v;
        out.devs[u.dev] = (out.devs[u.dev] || 0) + (D.ms || 0); }
      out.ses.push(...(u.ses || []).map(s => ({ ...s, dev: u.dev })));
      for (const [k, f] of Object.entries(u.fl || {})) { const o = out.fl[k] ||= { st: 0, fin: 0, q: {} }; o.st += f.st || 0; o.fin += f.fin || 0; for (const [q, n] of Object.entries(f.q || {})) o.q[q] = (o.q[q] || 0) + n; }
      out.open.push(...Object.values(u.open || {}).map(o => ({ ...o, dev: u.dev })));
      out.done.push(...(u.done || []).map(o => ({ ...o, dev: u.dev })));
    }
    out.ses.sort((a, b) => a.t0 - b.t0); out.done.sort((a, b) => a.t - b.t);
    return out;
  }
  WL.flow = flow; WL.usage = usage; WL.usageLabel = label;
})();
