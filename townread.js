/* 🏘 The living town, part 1: the sentence reader (v2.9.2, plan: the project's claude/v3-town-plan.md).
 * Sorts a Hadzia sentence into who does what to what. It only reads words from the word list and follows grammar.md:
 * verb - object - subject - extras (§2); one noun after the verb is the object, unless the verb takes none (§2); "I" is
 * dropped in statements and "you" in questions (§2); any noun or describer can stand in the verb slot (§3).
 *   TOWNREAD.read(text) -> [clause]    one per sentence, or per part joined with i
 *   clause = { text, verb:{word, entry, sense, kind:'verb'|'desc'|'be'|'noun'}, helper, tense, neg, q, ask, lets, voc, obj, subj, dropped,
 *              ex:[{prep, np}|{adv}], said:[words with no verb], bad:[{t, why}] }
 *   np = { w, entry, pron, name, pl, num, quant, det, adj:[], owner, ce, ask, toks:[] }
 */
(function () {
  'use strict';
  const low = s => String(s || '').normalize('NFC').toLowerCase();
  const PRON = ['sa', 'to', 'ža', 'tsa', 'hi', 'ro', 'tros', 'dzu'], STR = { mwa: 'sa', twa: 'to', luwi: 'ža' };
  const FAM = { my: 'sa', your: 'to', 'his/her': 'ža', 'our.incl': 'hi', 'our.excl': 'ro', "y'all's": 'tros', their: 'dzu' };
  const NUM = ['tus', 'nano', 'tru', 'fel', 'jëmo', 'dzago', 'sëžo', 'ğen', 'nam', 'kem', 'olër', 'adzo'], QUANT = ['fe', 'fes', 'kųwu', 'nu', 'čufër', 'dzanča', 'hlul'], DET = ['nuge', 'nōmar'];
  const KW = ['kela', 'kulom', 'kamas', 'kohra', 'kalra', 'kluhem', 'kula', 'kani'];
  const PRE = ['tōtsol', 'pavo', 'zjeno', 'tsilo', 'ūwin', 'onlë', 'āpul', 'boču', 'žlenço', 'šo', 'te', 'zan', 'zam', 'mudz', 'moču', 'dolka', 'fo', 'orko', 'žūt', 'losa'];
  const HELP = ['vam', 'šar', 'pafi', 'dzeda', 'cen', 'dol', 'nuzo', 'šom', 'amu', 'flë', 'ner', 'mos', 'prëf', 'vo', 'ven', 'tudzas', 'zuja', 'cotso', 'rjas'];
  const SUBJ = ['si', 'an', 'afa', 'ije', 'pa', 'o', 'cri', 'komsi', 'orko'];
  let things = new Set();   // words for people and things in the town: never a verb by themselves
  const JOIN = ['i', 'me', 'donk'];
  // verbs that take no object: their one noun is the one doing it
  const INTR = /^(go|come|sleep|run|walk|cry|sit|stand|laugh|jump|fall|dance|wave|clap|yawn|sneeze|smile|rest|lie down|fly|swim|bow|get up|go out|shout|wait|whistle|sing|speak|talk|play|work|live|arrive|return|travel|be born|die|grow|shine|rain|snow|stay|cost|exist|happen|disappear|move|spin|enter|fall asleep|whisper|sweat|shiver|cough|bark|float|sink|burn|boil|melt|freeze|bloom|ripen|agree|argue|fight|hurry|kneel|limp|slip|crawl|dream|think|be |get (dressed|along)|go )/;
  const pos = e => low(e?.pos), sense = e => String(e?.meaning || '').split(/[;,(]/)[0].trim().replace(/^to /, '');
  const cat = e => { const p = pos(e); return /preposition/.test(p) ? 'P' : /adverb/.test(p) ? 'D' : /verb/.test(p) ? 'V' : /before-noun/.test(p) ? 'B' : /adjective/.test(p) ? 'A' : /noun|family/.test(p) && !/pronoun/.test(p) ? 'N' : /demonstrative/.test(p) ? 'D' : /interjection/.test(p) ? 'I' : 'X'; };
  let names = {};   // extra names the town knows: { lowercase: 'Name' }
  const isIntr = e => INTR.test(sense(e)) || INTR.test(sense(e) + ' ');

  function token(t) {
    const m = t.match(/^([a-zš])['’](.+)$/i), b = m ? m[2] : t, f = low(b), r = { t, b, f, lia: m ? m[1] : '', c: {}, name: '' };
    if (names[f]) { r.name = names[f]; r.c.N = { entry: null, tense: 'now' }; return r; }
    const A = WL.analyze(b), top = A.best ? A.best.cost : 0;
    // the exact spelling wins over a look-alike without its marks (šar can, sar board); marks may still be left out when typing
    const strict = a => { const p = a.parts.find(x => x.type === 'root'); return p?.gloss || p?.entry && (low(p.entry.word) === low(p.restored || p.form)); }, some = A.all.some(a => a.cost <= top + .1 && strict(a));
    for (const a of A.all) {
      if (some && !strict(a)) continue;
      if (a.cost > top + 2.6) continue;
      const root = a.parts.find(p => p.type === 'root'), e = root?.entry; if (!e?.meaning && !root?.gloss) continue;
      const ten = a.tags.includes('PST') ? 'past' : a.tags.includes('FUT') ? 'fut' : a.tags.includes('WOULD') ? 'would' : a.tags.includes('CMD') ? 'cmd' : 'now';
      let c = cat(e); if (ten !== 'now' && ['A', 'B', 'N'].includes(c)) c = c === 'N' ? 'NV' : 'AV'; if (a.tags.includes('DESC')) c = 'A'; if (a.tags.includes('NOUN') || a.tags.includes('DOER')) c = 'N';
      const own = a.tags.map(g => FAM[g]).find(Boolean), dim = a.tags.includes('DIM');
      if (!r.c[c]) r.c[c] = { entry: e, tense: ten, own, dim, exact: a.cost === 0 };
    }
    r.known = Object.keys(r.c).length > 0 || PRON.includes(f) || !!STR[f] || /^\d+$/.test(f);
    if (!r.known && /^\p{Lu}/u.test(b)) { r.name = b; r.c.N = { entry: null, tense: 'now' }; r.stranger = true; }
    return r;
  }
  const verbAlt = r => r && (r.c.V || r.c.AV || r.c.NV);
  const isBe = r => ['a', 'e', 'aši', 'eši'].includes(r.f);

  // one noun phrase starting at i -> { np, i } or null
  function np(R, i) {
    const s = i, n = { adj: [], toks: [] }; let r = R[i]; if (!r) return null;
    const done = () => { n.toks = R.slice(s, i).map(x => x.t); return { np: n, i }; };
    if (PRON.includes(r.f) || STR[r.f]) { n.pron = STR[r.f] || r.f; i++; return done(); }
    if (r.f === 'ce') { n.ce = true; i++; return done(); }
    if (['kela', 'kulom'].includes(r.f)) { n.ask = r.f; i++; return done(); }
    if (r.f === 'ze') { n.pl = true; r = R[++i]; }
    if (r && (DET.includes(r.f) || r.f === 'kani')) { if (r.f === 'kani') n.ask = 'kani'; else n.det = r.f; r = R[++i]; }
    if (r && NUM.includes(r.f)) { n.num = NUM.indexOf(r.f) + 1; r = R[++i]; } else if (r && /^\d+$/.test(r.f)) { n.num = +r.f; r = R[++i]; }
    else if (r && QUANT.includes(r.f)) { n.quant = r.f; r = R[++i]; }
    while (r && r.c.B && R[i + 1] && (R[i + 1].c.N || R[i + 1].c.B)) { n.adj.push(r.f); r = R[++i]; }
    if (!r || !(r.c.N || r.name)) { if (i > s && (n.det || n.quant || n.num)) { n.w = ''; return done(); } return null; }
    n.w = low(r.c.N?.entry?.word || r.name); n.entry = r.c.N?.entry || null; n.name = r.name; n.stranger = r.stranger; if (r.c.N?.own) n.owner = { pron: r.c.N.own }; n.dim = r.c.N?.dim; if (r.f === 'abu') n.pl = true; i++;
    while (R[i] && R[i].c.A && !R[i].c.N && !(R[i].comma0) && !n.name) { n.adj.push(low(R[i].c.A.entry?.word || R[i].f)); i++; if (R[i]?.f === 'i' && R[i + 1]?.c.A) i++; else break; }
    if (R[i]?.f === 'da' && !verbAlt(R[i + 1])) { const o = np(R, i + 1); if (o) { n.owner = o.np; i = o.i; } }
    if (R[i]?.f === 'i' && R[i + 1] && !verbAlt(R[i + 1]) && !(R[i + 1].c.A && !R[i + 1].c.N)) { const o = np(R, i + 1); if (o && !o.np.pron && o.np.w) { n.and = [o.np, ...(o.np.and || [])]; i = o.i; } }
    return done();
  }

  function clause(R, text) {
    const c = { text, tense: 'now', ex: [], bad: R.filter(r => !r.known && !r.name).map(r => ({ t: r.t, why: 'word' })), toks: R.map(r => r.t), said: [] }; let i = 0, hadPre = [];
    // calling someone: a name or noun set off with a comma, first or last (§2)
    const voc = (a, b) => { const x = np(R, a); return x && x.i === b && !x.np.pron ? x.np : null; };
    const k = R.findIndex(r => r.comma); if (k >= 0 && k < R.length - 1) { const v = voc(0, k + 1); if (v) { c.voc = v; i = k + 1; } }
    if (!c.voc) { let k2 = -1; R.forEach((r, j) => { if (r.comma && j < R.length - 1) k2 = j; }); if (k2 >= 0) { const v = voc(k2 + 1, R.length); if (v) { c.voc = v; R = R.slice(0, k2 + 1); } } }
    while (R[i] && R[i].c.I && !verbAlt(R[i])) { c.said.push(R[i].f); i++; }
    if (i >= R.length) return c;
    // a side part first (when / if / after …), then a comma, then the main one (§8)
    if (SUBJ.includes(R[i].f) && R[i + 1] && !(R[i].f === 'orko' && R[i + 1].f !== 'si')) { const q = R.findIndex((r, j) => j > i && r.comma); if (q > 0 && q < R.length - 1) { c.sub = R.slice(i, q + 1).map(x => x.t).join(' '); i = q + 1; } }
    const start = i;
    for (; R[i]; i++) {
      const f = R[i].f;
      if (f === 'ğa') c.q = true; else if (f === 'šta') c.lets = true; else if (f === 'kože' || f === 'woži') hadPre.push(f);
      else if (f === 'nie') c.neg = true; else if (f === 'ona' || f === 'uce') c.asp = f;
      else if (PRE.includes(f) && R[i + 1] && !(R[i].c.V && i === R.length - 1)) hadPre.push(f);
      else if (i === start && f !== 'nājol' && R[i].c.D && !R[i].c.V && R[i + 1]) c.ex.push({ adv: f, entry: R[i].c.D.entry });
      else break;
    }
    if (hadPre.includes('ūwin')) c.neg = true; c.pre = hadPre;
    const v = R[i]; if (!v) { c.noverb = true; return c; }
    if (KW.includes(v.f) && !['kela', 'kulom'].includes(v.f)) { c.ask = v.f; }
    if (v.f === 'nājol' && np(R, i + 1)) { const x = np(R, i + 1); c.verb = { word: 'nājol', kind: 'there', sense: 'there is', t: v.t }; c.subj = x.np; i = x.i; for (; R[i]; ) { const p = R[i].c.P && np(R, i + 1); if (p) { c.ex.push({ prep: R[i].f, np: p.np }); i = p.i; } else i++; } return c; }
    if (isBe(v)) { c.verb = { word: 'a', kind: 'be', sense: 'be' }; c.tense = { a: 'now', e: 'past', aši: 'fut', eši: 'would' }[v.f]; }
    else {
      const later = R.findIndex((r, j) => j > i && r.c.V && (r.c.V.exact || r.c.V.tense !== 'now') && !r.c.N && !r.c.P && !(R[j - 1] && HELP.includes(low(verbAlt(R[j - 1])?.entry?.word)))), nounish = !verbAlt(v) && !v.c.A && !v.c.B, thing = !verbAlt(v) && v.c.N && (v.name || things.has(low(v.c.N.entry?.word)));
      if (nounish && (PRON.includes(v.f) || later > 0 && R.slice(i, later).every(r => !r.comma) || thing && R.length > i + 1)) { const nv = R.findIndex((r, j) => j > i && r.c.N && ['kofe', 'bizu'].includes(r.f)); if (later < 0 && nv > 0) { c.late = nv; c.noverb = true; c.vw = R[nv].t; return c; } c.late = later > 0 ? later : -1; c.noverb = true; c.vw = later > 0 ? R[later].t : ''; if (later < 0 && v.c.N) c.lone = np(R, i)?.np; return c; }
      const a = v.c.V || v.c.AV || v.c.A || v.c.B || v.c.NV || (v.c.N && !v.name && !things.has(low(v.c.N.entry?.word)) && R.length > 1 ? v.c.N : null);
      if (!a || !a.entry) { c.noverb = true; if (v.c.N) c.lone = np(R, i)?.np; return c; }
      c.verb = { word: low(a.entry.word), entry: a.entry, sense: sense(a.entry), kind: a === v.c.V ? 'verb' : a === v.c.AV || a === v.c.A || a === v.c.B ? 'desc' : 'noun', t: v.t }; c.tense = a.tense;
      // one describer before a noun at the start usually means "is …" (§2)
    }
    i++;
    // helper + verb (§5): the time is on the first, the second stays bare
    if (c.verb.kind === 'verb' && HELP.includes(c.verb.word)) { const n = R[i], a = n && (n.f === 'nie' ? null : n.c.V || (['kofe', 'bizu'].includes(n.f) && R[i + 1] ? n.c.N : null)); if (a && a.exact && !(n.c.N && n.c.N.exact && !a.exact)) { c.helper = c.verb; c.verb = { word: low(a.entry.word), entry: a.entry, sense: sense(a.entry), kind: 'verb', t: n.t }; i++; } }
    const bare = [];
    while (i < R.length) {
      const r = R[i], f = r.f;
      if (KW.includes(f) && !['kela', 'kulom', 'kani'].includes(f)) { c.ask = f; i++; continue; }
      if (SUBJ.includes(f) && f !== 'orko' && R[i + 1] && (verbAlt(R[i + 1]) && !R[i + 1].c.N || ['nie', 'ona'].includes(R[i + 1].f)) || f === 'da' || f === 'si') { c.sub = R.slice(i).map(y => y.t).join(' '); break; }
      if (QUANT.includes(f) && R[i + 1]?.c.N && bare.length < 2) { const x = np(R, i); if (x?.np.w) { bare.push(x.np); i = x.i; continue; } }
      if (PRE.includes(f) || f === 'fo') { c.ex.push({ adv: f }); i++; continue; }
      const prepish = r.c.P || ['pa', 'an', 'o', 'ği', 'tse'].includes(f);
      if (prepish && R[i + 1]) { const x = np(R, i + 1); if (x) { c.ex.push({ prep: f, np: x.np }); i = x.i; continue; } if (R[i + 1].f === 'kamas') { c.ask = 'kamas'; i += 2; continue; } }
      if (r.c.D && !(r.c.N && bare.length < 1 && !['hru', 'his', 'nëtsu', 'nājol'].includes(f))) { c.ex.push({ adv: f, entry: r.c.D.entry }); i++; continue; }
      const x = bare.length < 2 ? np(R, i) : null;
      if (x) { if (x.np.ask && x.np.ask !== 'kani') c.ask = x.np.ask; if (x.np.ask === 'kani') c.ask = 'kani'; bare.push(x.np); i = x.i; continue; }
      if (['da', 'si', 'ğa'].includes(f)) { c.sub = R.slice(i).map(y => y.t).join(' '); break; }
      if (r.c.A || r.c.B) { c.ex.push({ adv: f, how: true, entry: (r.c.A || r.c.B).entry }); i++; continue; }
      if (r.c.I || f === 'ne') { c.said.push(f); i++; continue; }
      if (r.known) c.bad.push({ t: r.t, why: 'place' }); i++;
    }
    // who is who (§2)
    const intr = c.verb.kind === 'desc' || (c.verb.entry && c.verb.kind === 'verb' && isIntr(c.verb.entry)); c.intr = !!intr;
    if (c.verb.kind === 'be') { if (bare.length === 2) { c.is = bare[0]; c.subj = bare[1]; } else if (bare.length) { if (c.ex.length || c.ask) c.subj = bare[0]; else c.is = bare[0]; } }
    else if (bare.length === 2) { c.obj = bare[0]; c.subj = bare[1]; }
    else if (bare.length === 1) {
      const n = bare[0];
      if (n.ask === 'kulom') c.subj = n; else if (c.lets) c[n.pron ? 'subj' : 'obj'] = n;
      else if (intr && !(c.tense === 'cmd')) c.subj = n; else if (n.pron === 'sa' && c.tense !== 'cmd' && !c.q) c.subj = n; else if (['hi', 'ro'].includes(n.pron) && c.tense !== 'cmd') c.subj = n; else if (n.pron && n.pron !== 'tsa' && /^(eat|drink|cook|read|write)$/.test(c.verb.sense)) c.subj = n; else if (n.pron === 'to' && c.q) c.subj = n; else c.obj = n;
    }
    if (!c.subj && !(c.verb.kind === 'be' && !c.is && !c.ex.length)) { c.subj = c.lets ? { pron: 'hi' } : c.tense === 'cmd' ? (c.voc || { pron: 'to' }) : c.q || (c.ask && c.ask !== 'kulom') ? { pron: 'to' } : { pron: 'sa' }; c.dropped = true; }
    if (c.lets) c.tense = 'lets';
    return c;
  }

  // split a text into sentences, and a sentence into parts at i / me / donk / , + a new verb
  function read(text) {
    const out = [];
    for (const s of String(text).normalize('NFC').match(/[^.!?…]+[.!?…]*/g) || []) {
      const end = (s.match(/[?]/) || [''])[0], words = s.replace(/[.!?…"“”«»]+/g, ' ').trim().split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)); if (!words.length) continue;
      const R = words.map(w => { const r = token(w.replace(/^[(*,]+|[),;:*]+$/g, '')); r.comma = /[,;:]$/.test(w); return r; });
      let from = 0; const cut = [];
      R.forEach((r, i) => { const n = R[i + 1]; if (i > from && JOIN.includes(r.f) && n && (verbAlt(n) || isBe(n) || ['nie', 'ğa', 'ona', 'uce'].includes(n.f) || (n.c.A && r.f !== 'i') || (n.c.N && !n.name && R[i + 2] && (R[i + 2].c.N || PRON.includes(R[i + 2].f)) && r.f !== 'i'))) { cut.push([from, i]); from = i + 1; } });
      cut.push([from, R.length]);
      for (const [a, b] of cut) { const part = R.slice(a, b), c = clause(part, part.map(r => r.t).join(' ')); if (end && !c.q && !c.ask) c.q = true, c.rise = true; out.push(c); }
    }
    // a dropped subject after "i" carries on from the part before (§2)
    out.forEach((c, i) => { const p = out[i - 1]; if (p && c.dropped && c.tense !== 'cmd' && !c.q && p.subj && !p.dropped) c.subj = p.subj; });
    return out;
  }
  window.TOWNREAD = { read, sense, isIntr, setNames: n => { names = {}; for (const x of n) names[low(x)] = x; }, INTR, setThings: a => { things = new Set(a.map(low)); } };
})();
