/* 🛠 Sentence engine (v2.4.7) for the Grammar tab: builds, changes and checks Hadzia sentences by the rules in grammar.md.
 *
 * Every word comes from the word list; every rule is written out below with its grammar.md section.
 * Sentences it builds are NOT canon: the app labels them "built by the app".
 *
 *   TG.build(spec)        -> { toks:[{t, role, why}], text, en, notes }       (🛠 Say it)
 *   TG.change(jo, kind)   -> { ok, toks, text, why } | { ok:false }          (🔁 Change it: q, neg, past, fut, now, lets)
 *   TG.check(text)        -> [{ at:[i…], msg, why, fix?:{i, to} , sec }]      (✍️ Write and check)
 *   TG.drills(n)          -> n Change-it questions from canon sentences
 */
(function () {
  'use strict';
  const nfc = s => String(s || '').normalize('NFC');
  const low = s => nfc(s).toLowerCase();
  const W = () => (window.WL ? WL.words() : []);
  const findW = w => { const f = low(w); return W().find(x => low(x.word) === f && x.meaning) || null; };
  const pos = e => (e?.pos || '').toLowerCase();
  const isVerbE = e => /verb/.test(pos(e)) && !/adverb/.test(pos(e));
  const isAdjE = e => /adjective/.test(pos(e));
  const isBeforeAdj = e => /before-noun/.test(pos(e));
  const isNounE = e => /^noun|family|proper noun/.test(pos(e));
  const isFam = e => /family/.test(pos(e));
  const sense = e => String(e?.meaning || '').split(/[;,(]/)[0].trim().replace(/^to /, '');

  // ---------- small words (grammar.md §9) ----------
  const PRON = { sa: { en: 'I', obj: 'me', str: 'mwa', p3: false }, to: { en: 'you', obj: 'you', str: 'twa' }, 'ža': { en: 'he/she', obj: 'him/her', str: 'luwi', p3: true },
    tsa: { en: 'it', obj: 'it', p3: true }, hi: { en: 'we', obj: 'us', note: 'incl. you' }, ro: { en: 'we', obj: 'us', note: 'not you' }, tros: { en: 'you all', obj: 'you all' }, dzu: { en: 'they', obj: 'them' } };
  const STRESS = { sa: 'mwa', to: 'twa', 'ža': 'luwi' };
  const LIAISON = { a: 'd', e: 'd', 'ğa': 'r', i: 'n', u: 'm', da: 'l', ze: 'l', o: 'l', pa: 'l', 'ği': 's', tse: 'l' };   // §0
  const FAMJOIN = { sa: 'my', to: 'your', 'ža': 'his', hi: 'ourI', ro: 'ourX', tros: 'yall', dzu: 'their' };
  const OWN_EN = { sa: 'my', to: 'your', 'ža': 'his/her', tsa: 'its', hi: 'our', ro: 'our', tros: "you all's", dzu: 'their' };
  const NUMS = ['tus', 'nano', 'tru', 'fel', 'jëmo', 'dzago', 'sëžo', 'ğen', 'nam', 'kem', 'olër', 'adzo'];
  const NUM_EN = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const QUANT = { fe: 'some', fes: 'lots of', 'kųwu': 'all the', nu: 'no' };
  const PREPS = [['an', 'at, in'], ['pa', 'to'], ['ği', 'from'], ['tse', 'with'], ['o', 'for'], ['losan', 'on'], ['lusin', 'under'], ['ije', 'before'], ['afa', 'after'],
    ['rëlo', 'in front of'], ['išo', 'behind'], ['ile', 'between'], ['otrë', 'around'], ['clodo', 'through'], ['juro', 'without'], ['sidzer', 'about'], ['maro', 'beside'], ['wëş', 'into']];
  const PLACE_ADV = ['nëtsu', 'nājol', 'ğūįwo', 'žāįju', 'dęjo', 'vëdënç', 'danço', 'sumğo', 'jënço', 'palvo'];
  const TIMES = ['jēha', 'mūju', 'zūti', 'edo', 'hūtsu', 'tju', 'ogo', 'rodzo', 'dzovo', 'dafas', 'žaču', 'jeço'];
  const HOW = ['ğōko', 'ğal', 'šigro', 'šlažeç', 'kuse'];
  const TIME_EN = w => sense(findW(w)) || w;
  const PERSON_NOUNS = () => W().filter(e => isFam(e) || /^(man|woman|person|friend|neighbor|boy|girl|baby|teacher|doctor|guest|child)\b/.test(sense(e)));

  // ---------- English helpers (rough English for the builder) ----------
  const IRR = 'eat ate|go went|see saw|be was|have had|do did|make made|give gave|take took|come came|say said|tell told|know knew|think thought|find found|buy bought|bring brought|sit sat|stand stood|sleep slept|run ran|write wrote|read read|speak spoke|drink drank|sing sang|swim swam|begin began|break broke|choose chose|drive drove|fall fell|feel felt|fight fought|fly flew|forget forgot|get got|grow grew|hang hung|hear heard|hide hid|hold held|hurt hurt|keep kept|lead led|leave left|lend lent|let let|lose lost|meet met|pay paid|put put|ride rode|ring rang|rise rose|sell sold|send sent|shake shook|shine shone|shoot shot|shut shut|sink sank|slide slid|spend spent|spin spun|spit spat|split split|spread spread|steal stole|stick stuck|sting stung|sweep swept|swing swung|teach taught|tear tore|throw threw|understand understood|wake woke|wear wore|win won|cut cut|dig dug|catch caught|bite bit|blow blew|bleed bled|build built|cost cost|feed fed|freeze froze|grind ground|kneel knelt|mean meant|quit quit|set set|shrink shrank|weave wove|bend bent|can could|become became|forgive forgave|lie lay|light lit|draw drew|sew sewed|wind wound'
    .split('|').reduce((o, p) => { const [a, b] = p.split(' '); o[a] = b; return o; }, {});
  const CVC = /^[^aeiou]*[aeiou][bdgmnpt]$/;
  function past(v) { const [h, ...r] = v.split(' '), t = r.length ? ' ' + r.join(' ') : '';
    if (IRR[h]) return IRR[h] + t; if (/e$/.test(h)) return h + 'd' + t; if (/[^aeiou]y$/.test(h)) return h.slice(0, -1) + 'ied' + t; if (CVC.test(h)) return h + h.slice(-1) + 'ed' + t; return h + 'ed' + t; }
  function third(v) { const [h, ...r] = v.split(' '), t = r.length ? ' ' + r.join(' ') : '';
    if (h === 'have') return 'has' + t; if (h === 'be') return 'is' + t; if (h === 'can') return 'can' + t; if (/(s|sh|ch|x|o|z)$/.test(h)) return h + 'es' + t; if (/[^aeiou]y$/.test(h)) return h.slice(0, -1) + 'ies' + t; return h + 's' + t; }
  function ing(v) { const [h, ...r] = v.split(' '), t = r.length ? ' ' + r.join(' ') : '';
    if (/ie$/.test(h)) return h.slice(0, -2) + 'ying' + t; if (/[^e]e$/.test(h) && h !== 'be') return h.slice(0, -1) + 'ing' + t; if (CVC.test(h)) return h + h.slice(-1) + 'ing' + t; return h + 'ing' + t; }
  const PL_IRR = { child: 'children', man: 'men', woman: 'women', foot: 'feet', tooth: 'teeth', mouse: 'mice', person: 'people', sheep: 'sheep', fish: 'fish', knife: 'knives', leaf: 'leaves', goose: 'geese', ox: 'oxen' };
  function plural(n) { if (PL_IRR[n]) return PL_IRR[n]; if (/(s|sh|ch|x|z)$/.test(n)) return n + 'es'; if (/[^aeiou]y$/.test(n)) return n.slice(0, -1) + 'ies'; return n + 's'; }

  // ---------- verb forms (grammar.md §5, via WL.build) ----------
  const TENSE_SUF = { past: 'past', fut: 'fut', would: 'would', cmd: 'cmd' };
  function vform(word, tense) { if (!TENSE_SUF[tense]) return word; return WL.build(word, [{ type: 'suffix', id: TENSE_SUF[tense] }]).form; }
  function tenseOf(tok) {
    const a = WL.analyze(tok).best; if (!a) return null;
    const root = a.parts.find(p => p.type === 'root')?.entry;
    const t = a.tags.find(g => /PST|FUT|WOULD|CMD/.test(g));
    return { root, tense: t === 'PST' ? 'past' : t === 'FUT' ? 'fut' : t === 'WOULD' ? 'would' : t === 'CMD' ? 'cmd' : 'now', a };
  }

  // ---------- noun phrases (grammar.md §2 full order, §4) ----------
  // n = { w, pl, num (index 0-11) | quant, det: 'nuge'|'nōmar', adj: [word], owner: pronoun or noun word }
  function np(n, toks, role) {
    if (!n) return '';
    if (n.pron) { toks.push({ t: n.pron, role, why: `Pronouns are the same as subject or object (§6).` }); return PRON[n.pron].obj; }
    const e = findW(n.w); if (!e) return '';
    const adjs = (n.adj || []).map(findW).filter(Boolean), before = adjs.filter(isBeforeAdj), after = adjs.filter(a => !isBeforeAdj(a));
    let noun = e.word, fam = isFam(e), enN = sense(e);
    const hasNum = n.num != null || n.quant;
    const abu = n.pl && !hasNum && low(e.word) === 'fube';
    if (n.pl && !hasNum && !abu) toks.push({ t: 'ze', role, why: 'ze makes it more than one; it goes right before the noun group (§4).' });
    if (n.det) toks.push(n.det === 'kani' ? { t: 'kani', role: 'k', why: 'kani (which) takes the this/that spot, before the noun (§7).' } : { t: n.det, role, why: 'this/that go before the noun (§2).' });
    if (n.num != null) toks.push({ t: NUMS[n.num], role, why: 'A number goes right before the noun, with no ze (§4).' });
    if (n.quant) toks.push({ t: n.quant, role, why: `${n.quant} takes the number slot, with no ze (§2).` });
    before.forEach(a => toks.push({ t: a.word, role, why: `${a.word} (${sense(a)}) is one of the describers that go BEFORE the noun (§2).` }));
    // family owner joins on (§4)
    let ownTxt = '';
    if (n.owner && fam && PRON[n.owner] && FAMJOIN[n.owner]) {
      const steps = []; if (abu) noun = 'abu';
      noun = WL.build(noun, [{ type: 'suffix', id: FAMJOIN[n.owner] }]).form;
      toks.push({ t: noun, role, why: `Family words take the owner joined on, no da: ${noun} (§4).` });
      ownTxt = OWN_EN[n.owner];
    } else {
      toks.push({ t: abu ? 'abu' : noun, role, why: abu ? 'fube has its own plural: abu (§4).' : '' });
    }
    after.forEach((a, i) => { if (i) toks.push({ t: 'i', role, why: 'Two describers after the noun are joined with i (§2).' }); toks.push({ t: a.word, role, why: `Describers go after the noun (§2).` }); });
    if (n.owner && !(fam && PRON[n.owner] && FAMJOIN[n.owner])) {
      toks.push({ t: 'da', role, why: 'da (of) + the owner, after the thing (§4).' });
      if (PRON[n.owner]) { const s = STRESS[n.owner] || n.owner; toks.push({ t: s, role, why: STRESS[n.owner] ? `After da, I/you/he-she take the stressed form: ${s} (§6).` : '' }); ownTxt = OWN_EN[n.owner]; }
      else { const o = findW(n.owner); toks.push({ t: o ? o.word : n.owner, role, why: '' }); ownTxt = (o ? sense(o) : n.owner) + "'s"; }
    }
    // English
    const adjEn = adjs.map(sense).join(' ');
    let head = abu || (n.pl && !(n.num === 0)) ? plural(enN) : enN;
    if (n.num != null && n.num > 0) head = plural(enN);
    const det = n.det === 'kani' ? 'which' : n.det === 'nuge' ? (n.pl || (n.num != null && n.num > 0) ? 'these' : 'this') : n.det === 'nōmar' ? (n.pl || (n.num != null && n.num > 0) ? 'those' : 'that') : '';
    const pre = [det, ownTxt, n.num != null ? NUM_EN[n.num] : '', n.quant ? QUANT[n.quant] : ''].filter(Boolean).join(' ');
    const art = pre || fam || /proper/.test(pos(e)) ? '' : 'the';
    return [art, pre, adjEn, head].filter(Boolean).join(' ').replace(/\s+/g, ' ');
  }
  function enPerson(p, asObj) {
    if (!p) return '';
    if (p.pron) return asObj ? PRON[p.pron].obj : PRON[p.pron].en;
    return np(p, []);
  }

  // ---------- 🛠 build a sentence ----------
  // spec = { v: word, kind: 'verb'|'desc'|'where', tense: 'now'|'past'|'fut'|'would'|'cmd'|'lets', neg, q, asp: ''|'ona'|'uce',
  //          obj, subj, sayS (say the pronoun subject), to (receiver), with, how, where: {prep, n} | {adv}, when }
  // s.ask (v2.5.0) = a question word: kulom, kela, kamas, kohra, kalra, kluhem, kani. It sits where the answer would go, and there is no ğa (§7).
  const ASK = { kulom: 'who', kela: 'what', kamas: 'where', kohra: 'when', kalra: 'why', kluhem: 'how', kani: 'which' };
  function build(s0) {
    const ask = ASK[s0.ask] && !['cmd', 'lets'].includes(s0.tense) ? s0.ask : '', howIs = ask === 'kluhem' && s0.kind === 'desc';
    let s = s0;
    if (ask) { s = { ...s0, q: false };
      if (ask === 'kela' && s.kind === 'verb') s.obj = null;
      if (ask === 'kamas') s.where = null; if (ask === 'kohra') s.when = null; if (ask === 'kluhem') s.how = null;
      if (ask === 'kani') { const k = s.kind === 'verb' && s.obj?.w ? 'obj' : s.subj?.w ? 'subj' : ''; if (k) s[k] = { ...s[k], det: 'kani', owner: undefined }; }
      if (!s.subj || (s.subj.pron === 'sa' && !s.sayS)) s.subj = { pron: 'to' }; }
    const toks = [], notes = [];
    const ve = s.kind === 'where' ? findW('a') : howIs ? { word: 'kluhem', meaning: 'how', pos: 'question' } : findW(s.v);
    if (!ve) return { toks: [], text: '', en: '', notes: ['Pick an action first.'] };
    let tense = s.tense || 'now';
    const cmd = tense === 'cmd', lets = tense === 'lets';
    const subj = s.subj || (cmd ? { pron: 'to' } : lets ? { pron: 'hi' } : { pron: 'sa' });
    // front words: ğa / šta (§7, §5)
    if (s.q && !cmd && !lets) toks.push({ t: 'ğa', role: 'q', why: 'ğa at the start makes a yes/no question; nothing else moves (§7).' });
    if (lets) toks.push({ t: 'šta', role: 'q', why: "Let's / let…: šta goes to the front and the verb stays bare (§5)." });
    if (s.neg) toks.push({ t: 'nie', role: 'v', why: cmd ? "Don't…: nie + the -šta form (§5)." : 'nie goes right before the verb (§7).' });
    if (s.asp && !cmd) toks.push({ t: s.asp, role: 'v', why: s.asp === 'ona' ? 'ona = in the middle of doing; before the verb, after nie (§5).' : 'uce = already done; before the verb, after nie (§5).' });
    const vt = lets ? 'now' : tense, form = vform(ve.word, vt);
    const kwhy = { kulom: 'kulom (who) sits where the one doing it would go: last (§7).', kela: 'kela (what) sits where the thing would go: right after the verb (§7).', kamas: 'kamas (where) sits in the extras, where the place would go (§7).', kohra: 'kohra (when) sits in the extras, where the time would go (§7).', kalra: 'kalra (why) sits in the extras (§7).', kluhem: 'kluhem (how) sits in the extras, where the answer would go (§7).', kani: 'kani (which) on its own = which one (§7).' };
    const vwhy = { now: 'Present: the bare verb (§5).', past: `Past: -ka on the verb${form !== ve.word + 'ka' ? `, and ${ve.word} changes shape: ${form}` : ''} (§5).`,
      fut: `Future: -ši on the verb${form !== ve.word + 'ši' ? ` (${form})` : ''} (§5).`, would: 'Would: -ka and -ši stacked, -kaši (§5).', cmd: 'Command: -šta on the verb and no subject (§5).' }[vt];
    toks.push({ t: form, role: howIs ? 'k' : 'v', why: howIs ? 'How is …?: kluhem takes the verb slot, with the endings, where the answer (hem) would go (§7).' : (s.kind === 'desc' ? 'A describer is the verb ("is …"): no be-word (§5). ' : s.kind === 'where' ? 'a = is (somewhere); it takes the endings like any verb (§5). ' : 'The verb comes first (§2). ') + vwhy });
    // object
    let enObj = '';
    if (ask === 'kela' && s.kind === 'verb') toks.push({ t: 'kela', role: 'k', why: kwhy.kela });
    else if (ask === 'kani' && s.kind === 'verb' && !s.obj?.w && !s.subj?.w) toks.push({ t: 'kani', role: 'k', why: kwhy.kani });
    else if (s.kind === 'verb' && s.obj) enObj = np(s.obj, toks, 'o');
    // subject (§2: dropped when clear)
    const pronS = subj.pron;
    const drop = !cmd && pronS && !s.sayS && !lets && !ask && ((pronS === 'sa' && !s.q) || (pronS === 'to' && s.q));
    let enS = enPerson(subj);
    if (ask === 'kulom') toks.push({ t: 'kulom', role: 'k', why: kwhy.kulom });
    else if (!cmd && !drop) {
      if (pronS) toks.push({ t: pronS, role: 's', why: lets ? `Who: ${pronS} at the end (§5).` : 'Who does it comes after the object (verb – object – subject, §2).' });
      else np(subj, toks, 's'), toks[toks.length - 1].why = toks[toks.length - 1].why || 'Who does it comes after the object (verb – object – subject, §2).';
    }
    // extras: receiver, how, with, where, when (§2)
    const enX = [];
    const prepPh = (prep, p, why) => {
      toks.push({ t: prep, role: 'x', why });
      if (p.pron) { const st = STRESS[p.pron] || p.pron; toks.push({ t: st, role: 'x', why: STRESS[p.pron] ? `After a preposition, I/you/he-she take the stressed form: ${st} (§6).` : '' }); return PRON[p.pron].obj; }
      return np(p, toks, 'x');
    };
    if (s.to) enX.push('to ' + prepPh('pa', s.to, 'The one who receives it: pa + them, after who (§2).'));
    if (s.how) { const h = findW(s.how); if (h) { toks.push({ t: h.word, role: 'x', why: isAdjE(h) ? 'Manner: a describer works bare as an adverb, in the extras (§2).' : 'Manner words go in the extras: how – where – when (§2).' }); enX.push(sense(h) + (isAdjE(h) ? 'ly' : '')); } }
    if (s.with) enX.push('with ' + prepPh('tse', s.with, 'with = tse, in the extras (§2).'));
    if (s.where) {
      if (s.where.adv) { const a = findW(s.where.adv); toks.push({ t: s.where.adv, role: 'x', why: 'Place words go in the extras: how – where – when (§2).' }); enX.push(sense(a)); }
      else if (s.where.n) { const pr = PREPS.find(p => p[0] === s.where.prep) || PREPS[0]; enX.push(pr[1].split(',')[0].replace('at', 'at') + ' ' + prepPh(pr[0], s.where.n, 'Prepositions go before the noun; the phrase sits in the extras: how – where – when (§2).')); }
    }
    if (ask === 'kluhem' && !howIs || ask === 'kamas') toks.push({ t: ask, role: 'k', why: kwhy[ask] });
    if (s.when) { toks.push({ t: s.when, role: 'x', why: 'Time words go last in the extras (how – where – when), or first to set the scene (§2).' }); enX.push(TIME_EN(s.when)); }
    if (ask === 'kohra' || ask === 'kalra') toks.push({ t: ask, role: 'k', why: kwhy[ask] });
    // liaisons (§0): a small word before a vowel brings back its hidden sound; not before a silent ç
    for (let i = 1; i < toks.length; i++) {
      const p = toks[i - 1], h = LIAISON[low(p.t)];
      if (h && ['q', 'v', 'o', 's', 'x'].includes(p.role) && !(p.role === 's' && PRON[low(p.t)]) && /^[aeiouëāēīōūąęįų]/i.test(toks[i].t) && !/^[a-zš]'/.test(toks[i].t)) {
        if (p.role === 'v' && low(p.t) !== 'a' && low(p.t) !== 'e') continue;
        toks[i] = { ...toks[i], t: h + "'" + toks[i].t, why: (toks[i].why ? toks[i].why + ' ' : '') + `Liaison: ${p.t} brings back its hidden ${h} before a vowel (§0).` };
      }
    }
    // English
    const base = howIs ? 'be' : s.kind === 'desc' ? 'be ' + sense(ve) : s.kind === 'where' ? 'be' : sense(ve);
    const p3 = ask === 'kulom' || !pronS ? true : !!PRON[pronS].p3;
    const isI = pronS === 'sa' && ask !== 'kulom';
    let vp;
    const be = (t, neg) => ({ now: isI ? 'am' : p3 ? 'is' : 'are', past: isI || p3 ? 'was' : 'were', fut: 'will be', would: 'would be' }[t] + (neg ? ' not' : ''));
    const rest = base.replace(/^be ?/, '');
    if (cmd) vp = (s.neg ? "don't " : '') + base;
    else if (lets) vp = base;
    else if (s.asp === 'ona') vp = be(vt === 'would' ? 'would' : vt, s.neg) + ' ' + ing(base);
    else if (/^be\b/.test(base)) vp = (be(vt, s.neg) + ' ' + rest).trim();
    else if (s.asp === 'uce') vp = (vt === 'fut' ? 'will have ' : vt === 'past' ? 'had ' : (p3 ? 'has ' : 'have ')) + (s.neg ? 'not ' : 'already ') + past(base).replace(/ate$/, 'eaten').replace(/went$/, 'gone').replace(/saw$/, 'seen');
    else if (s.neg) vp = { now: (p3 ? "doesn't " : "don't ") + base, past: "didn't " + base, fut: "won't " + base, would: "wouldn't " + base }[vt];
    else vp = { now: p3 ? third(base) : base, past: past(base), fut: 'will ' + base, would: 'would ' + base }[vt];
    let en;
    const tail = [enObj, ...enX].filter(Boolean).join(' ');
    if (cmd) en = cap(vp + ' ' + tail).trim() + '!';
    else if (lets) en = (pronS === 'hi' ? "Let's " : `Let ${enPerson(subj, true)} `) + (s.neg ? 'not ' : '') + base + (tail ? ' ' + tail : '') + '.';
    else if (ask === 'kulom') en = cap('who ' + vp + (tail ? ' ' + tail : '')) + '?';
    else if (ask === 'kani' && s.kind !== 'verb') en = cap(enS + ' ' + vp + (tail ? ' ' + tail : '')) + '?';
    else if (ask === 'kani' && s.kind === 'verb' && !s.obj?.w && s.subj?.w) en = cap(enS + ' ' + vp + (tail ? ' ' + tail : '')) + '?';
    else if (s.q || ask) {
      const aux = /^(am|is|are|was|were|will|would|has|have|had)\b/.exec(vp);
      let q;
      if (aux) q = aux[1] + ' ' + enS + ' ' + vp.slice(aux[1].length).trim();
      else if (/^(don't|doesn't|didn't|won't|wouldn't)/.test(vp)) { const [a, ...r] = vp.split(' '); q = a + ' ' + enS + ' ' + r.join(' '); }
      else q = (vt === 'past' ? 'did' : p3 ? 'does' : 'do') + ' ' + enS + ' ' + base;
      if (ask) { const obj = ask === 'kani' && enObj ? enObj : ask === 'kani' ? 'which one' : ASK[ask], rest2 = [ask === 'kani' ? '' : enObj, ...enX].filter(Boolean).join(' '); en = cap(obj + ' ' + q + (rest2 ? ' ' + rest2 : '')) + '?'; }
      else en = cap(q + (tail ? ' ' + tail : '')) + '?';
    } else en = cap((drop ? `(${enS})` : enS) + ' ' + vp + (tail ? ' ' + tail : '')) + '.';
    const end = s.q || ask ? '?' : cmd ? '!' : '', text = toks.map(t => t.t).join(' ') + end;
    return { toks, text, end, en: en.replace(/\s+/g, ' ').replace(/ ([?.!])$/, '$1'), notes };
  }
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  // ---------- two sentences in one (§8, v2.5.0) ----------
  // sub = the joiner starts a side clause (it goes after the main one, or first with a comma); co = it stands between two equal halves
  const JOIN = {
    si: { en: 'if', w: ['si'], sub: 1, first: 1, why: 'si (if) starts the if-part.' }, o: { en: 'because', w: ['o'], sub: 1, why: 'o (for) before a verb = because.' },
    me: { en: 'but', w: ['me'], why: 'me (but) stands between the two halves, after a comma.' }, donk: { en: 'so', w: ['donk'], why: 'donk (so) starts the second half, after a comma.' },
    an: { en: 'when', w: ['an'], sub: 1, first: 1, why: 'an (at) before a verb = when.' }, 'an ona': { en: 'while', w: ['an', 'ona'], sub: 1, why: 'an ona (when + in the middle of) = while.' },
    'orko si': { en: 'although', w: ['orko', 'si'], sub: 1, first: 1, why: 'orko si (even if) = although.' }, 'si nie': { en: 'unless', w: ['si'], sub: 1, first: 1, neg: 1, why: 'Unless = si (if) + nie (not).' } };
  // a = sentence 1 (the side clause for if / because / when…), b = sentence 2 (the main one)
  function join(a, b, j, first) {
    const J = JOIN[j]; if (!J) return build(b); if (first == null) first = !!J.first;
    const plain = s => ({ ...s, q: false, ask: '', tense: ['cmd', 'lets'].includes(s.tense) ? 'now' : s.tense });   // a side clause just tells
    const A = build({ ...(J.sub ? plain(a) : a), ...(J.neg ? { neg: true } : {}), ...(j === 'an ona' ? { asp: '' } : {}) }), B = build(b);
    const mark = J.w.map((w, i) => ({ t: w, role: 'j', why: J.why + (i ? '' : ' Each part keeps its own verb-first order (§8).') }));
    const lia = toks => { const h = LIAISON[low(J.w[J.w.length - 1])], t = toks[0]; return h && t && /^[aeiouëāēīōūąęįų]/i.test(t.t) ? [{ ...t, t: h + "'" + t.t, why: (t.why ? t.why + ' ' : '') + `Liaison: ${J.w[0]} brings back its hidden ${h} (§0).` }, ...toks.slice(1)] : toks; };
    const comma = { t: ',', role: 'p' }, strip = t => t.replace(/[.!?]$/, ''), lo = t => /^(I|I'\w+|Dad|Mom)\b/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);
    let toks, en, end;
    if (!J.sub) { toks = [...A.toks, comma, ...mark, ...B.toks]; end = B.end; en = `${strip(A.en)}, ${J.en} ${lo(strip(B.en))}`; }
    else { const soon = { ...plain(a), tense: a.tense === 'fut' && ['an', 'si', 'si nie', 'orko si'].includes(j) ? 'now' : plain(a).tense }, side = [...mark, ...lia(A.toks)], enA = J.neg ? build({ ...soon, neg: false }).en : j === 'an ona' ? build({ ...plain(a), asp: 'ona' }).en : build(soon).en; end = B.end;
      toks = first ? [...side, comma, ...B.toks] : [...B.toks, ...side]; en = first ? `${cap(J.en)} ${lo(strip(enA))}, ${lo(strip(B.en))}` : `${strip(B.en)} ${J.en} ${lo(strip(enA))}`; }
    return { toks, end, en: en + (end || '.'), text: toks.map(t => t.t).join(' ').replace(/ ,/g, ',') + end, A, B, J };
  }

  // ---------- tokens of a sentence ----------
  function split(jo) {
    const m = nfc(jo).trim().match(/^(.*?)([.!?…]*)$/);
    return { T: m[1].split(/\s+/).filter(Boolean).map(t => t.replace(/[,;:"“”]/g, '')).filter(Boolean), end: m[2] || '' };
  }
  // the same words with their punctuation still on
  const rawT = jo => nfc(jo).trim().replace(/[.!?…]*$/, '').split(/\s+/).filter(t => t.replace(/[,;:"“”]/g, ''));
  const startsVowel = t => /^[aeiouëāēīōūąęįų]/i.test(t);
  const unLia = t => t.replace(/^[a-zš]'/, '');
  const liaFix = (prev, t) => { const h = LIAISON[low(prev)]; const b = unLia(t); return h && startsVowel(b) ? h + "'" + b : b; };

  // ---------- 🔁 change a canon sentence ----------
  const KW = ['kela', 'kulom', 'kamas', 'kohra', 'kalra', 'kluhem', 'kula', 'kani'];
  const FRONT = ['ğa', 'šta', 'kože', 'woži'];
  function canChange(jo) {
    const { T } = split(jo); if (T.length < 2 || T.length > 8) return null;
    if (/,/.test(jo) || T.some(t => KW.includes(low(t)) || FRONT.includes(low(t)) || ['da', 'si', 'an', 'nie', 'ūwin', 'nu', 'ona', 'uce', 'me', 'i', 'u', 'o', 'komsi'].includes(low(t)) && T.indexOf(t) < 1)) return null;
    if (T.slice(1).some(t => ['da', 'si', 'nie', 'ūwin', 'komsi', 'me', 'donk', 'ğa'].includes(low(t)))) return null;
    const v = tenseOf(T[0]); if (!v || !v.root || !isVerbE(v.root) && !isAdjE(v.root) && low(v.root.word) !== 'a') return null;
    if (v.tense === 'cmd' || v.tense === 'would') return null;
    return { T, v };
  }
  const CHANGES = {
    q: { label: 'Turn it into a yes/no question', ok: c => true },
    neg: { label: 'Say it with “not”', ok: c => true },
    past: { label: 'Put it in the past', ok: c => c.v.tense !== 'past' },
    fut: { label: 'Put it in the future', ok: c => c.v.tense !== 'fut' },
    now: { label: 'Put it in the present', ok: c => c.v.tense !== 'now' },
  };
  function change(jo, kind) {
    const c = canChange(jo); if (!c || !CHANGES[kind]?.ok(c)) return { ok: false };
    const T = c.T.slice(); let why = '';
    if (kind === 'q') { T.unshift('ğa'); T[1] = liaFix('ğa', T[1]); why = `<b>ğa</b> goes at the start and nothing else moves (§7).${T[1].startsWith("r'") ? ` Before a vowel it brings back its hidden r: <b>ğa ${T[1]}</b> (§0).` : ''}`; }
    if (kind === 'neg') { T.unshift('nie'); why = '<b>nie</b> goes right before the verb (§7).'; }
    if (['past', 'fut', 'now'].includes(kind)) {
      const root = c.v.root.word, f = vform(root, kind);
      T[0] = f;
      if (T[1]) T[1] = liaFix(T[0], T[1]);
      why = { past: `Past = <b>-ka</b> on the verb: <b>${f}</b>`, fut: `Future = <b>-ši</b> on the verb: <b>${f}</b>`, now: `Present = the bare verb: <b>${f}</b>` }[kind]
        + (kind !== 'now' && f !== root + (kind === 'past' ? 'ka' : 'ši') ? ` (${root} changes shape)` : '') + '. Nothing else changes (§5).';
    }
    return { ok: true, toks: T, text: T.join(' ') + (kind === 'q' ? '?' : split(jo).end.replace('?', '') || ''), why, kind, label: CHANGES[kind].label };
  }
  // wrong tiles to mix in: other forms of the verb, and a stray small word
  function distract(ch, src) {
    const c = canChange(src), root = c.v.root.word, out = new Set();
    ['now', 'past', 'fut', 'cmd'].forEach(t => out.add(vform(root, t)));
    ch.toks.forEach(t => out.delete(t));
    const extra = ch.kind === 'q' ? ['ne'] : ch.kind === 'neg' ? ['nu'] : ['ze'];
    return [...out].slice(0, 2).concat(extra.filter(x => !ch.toks.includes(x)));
  }
  // v2.5.0: real question-word and two-part sentences, put together from tiles (canon sentences only; the tiles add a wrong joiner or a stray ğa)
  const JW = ['si', 'me', 'donk', 'an', 'o'];
  function partOf(jo) {
    const T = split(jo).T, L = T.map(low);
    const k = L.find(t => KW.includes(t)); if (k && /\?/.test(jo)) return { kind: 'ask', w: k };
    const at = L.findIndex((t, i) => ['si', 'me', 'donk'].includes(t) && (i > 0 || t === 'si') || ['an', 'o', 'ije', 'afa'].includes(t) && L[i + 1] && tenseOf(T[i + 1]) && (tenseOf(T[i + 1])?.tense !== 'now' || isVerbE(tenseOf(T[i + 1])?.root)) && !/noun/.test(pos(tenseOf(T[i + 1])?.root)));
    return at >= 0 ? { kind: 'join', w: L[at] } : null;
  }
  function buildDrills(n, kind, rnd = Math.random) {
    const G = window.GRAMMAR; if (!G) return [];
    const pool = G.corpus().filter(it => it.en && !/[—:"“]/.test(it.jo) && /[^.]$|\.$/.test(it.jo)).map(it => ({ it, p: partOf(it.jo), T: split(it.jo.replace(/,/g, ' ')).T })).filter(x => x.p?.kind === kind && x.T.length >= 3 && x.T.length <= 9);
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    return pool.slice(0, n).map(({ it, p, T }) => { const L = T.map(t => WL.analyze(t).best ? low(t) : t);
      const extra = kind === 'ask' ? ['ğa', KW.filter(k => k !== p.w && k !== 'kula')[Math.floor(rnd() * 6)]] : JW.filter(w => w !== p.w && !L.includes(w)).slice(0, 2);
      const tiles = [...L, ...extra]; for (let i = tiles.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; }
      const why = kind === 'ask' ? `<b>${p.w}</b> (${ASK[p.w] || 'whose'}) sits where the answer goes; nothing moves, and there is no <i>ğa</i> (§7).` : `<b>${p.w}</b> joins the two parts; each part keeps its own verb-first order (§8).`;
      return { it, build: 1, ch: { toks: L, text: it.jo, why, kind, label: kind === 'ask' ? 'Ask it in Hadzia' : 'Join it in Hadzia' }, tiles }; });
  }
  function drills(n = 8, rnd = Math.random, only = '') { if (only) { const x = buildDrills(n, only, rnd); if (x.length) return x; } const a = buildDrills(Math.round(n / 4), 'ask', rnd), b = buildDrills(Math.round(n / 4), 'join', rnd), c = changeDrills(n - a.length - b.length, rnd), out = []; while (a.length || b.length || c.length) { for (const q of [c.shift(), a.shift(), c.shift(), b.shift()]) if (q) out.push(q); } return out; }
  function changeDrills(n = 8, rnd = Math.random) {
    const G = window.GRAMMAR; if (!G) return [];
    const pool = G.corpus().filter(it => it.en && canChange(it.jo));
    const qs = [], kinds = Object.keys(CHANGES), used = new Set();
    for (let tries = 0; qs.length < n && tries < 400 && pool.length; tries++) {
      const it = pool[Math.floor(rnd() * pool.length)], k = kinds[Math.floor(rnd() * kinds.length)];
      if (used.has(it.jo)) continue;
      const ch = change(it.jo, k); if (!ch.ok) continue;
      used.add(it.jo);
      const tiles = [...ch.toks, ...distract(ch, it.jo)].map(t => t);
      for (let i = tiles.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; }
      qs.push({ it, ch, tiles });
    }
    return qs;
  }

  // ---------- ✍️ check a sentence the person wrote ----------
  function check(text) {
    const out = [], { T } = split(text), RAW = rawT(text), ends = RAW.map(t => /[,;:.!?—…][”")]*$/.test(t));   // where the punctuation ends a part
    const rows = T.map(t => { const b = unLia(t.replace(/^[*(]+|[.!?…*)]+$/g, '') || t), A = WL.analyze(b), a = A.best, e = a?.parts.find(p => p.type === 'root')?.entry;
      const tg = a?.tags || []; return { t, b, f: low(b), a, e, tense: tg.find(g => /PST|FUT|WOULD|CMD/.test(g)), lia: t !== b ? t[0] : '' }; });
    const verb = r => r && (r.tense || (isVerbE(r.e) && !['ona', 'uce'].includes(r.f)) || r.f === 'a' || r.f === 'e' || r.f === 'zla' || r.f === 'nājol');
    const isPrep = r => r && /preposition/.test(pos(r.e));
    // parts of the sentence (v2.5.0): a joiner or punctuation starts a new one, and each part has its own verb-first order (§8)
    const part = []; { let c = 0; rows.forEach((r, i) => { const n = rows[i + 1], nv = n && (verb(n) || ['nie', 'ona', 'uce'].includes(n.f));
      if (i && (ends[i - 1] || ['si', 'me', 'donk', 'o', 'orko', 'komsi', 'ği'].includes(r.f) || (['an', 'afa', 'ije', 'pa', 'da', 'i', 'u', 'cri'].includes(r.f) && nv))) c++; part[i] = c; }); }
    const same = (i, k) => part[i] === part[k], PRE = ['ğa', 'si', 'me', 'donk', 'o', 'orko', 'komsi', 'an', 'afa', 'ije', 'pa', 'da', 'i', 'u', 'ği', 'cri'];
    const add = (at, msg, why, fix, sec) => out.push({ at, msg, why, fix, sec });
    rows.forEach((r, i) => { if (!r.a && !/^[0-9—–-]+$/.test(r.b) && !(i && /^[A-ZÀ-ÞŠŽČĞĀĒĪŌŪËĄĘĮŲ]/.test(r.b))) add([i], `<i>${r.t}</i> isn't in the word list`, 'Check the spelling, or look it up in 🔎 Lookup.', null, ''); });
    // stressed pronouns after a preposition or da (§6, 2026-12-15)
    // v2.8.2: joiner + pronoun + verb (da to dol tsa) is a clause with the subject in the wrong place, not a stressed pronoun
    const clauseSubj = i => { const p = rows[i - 1], n = rows[i + 1]; return !!(p && n && PRON[rows[i].f] && !ends[i] && ['da', 'pa', 'o', 'an', 'ije', 'afa', 'cri', 'si', 'komsi'].includes(p.f) && verb(n) && !isNounE(n.e)); };
    rows.forEach((r, i) => { if (clauseSubj(i)) add([i, i + 1], 'The verb comes first', `Inside a part with <i>${rows[i - 1].t}</i> too: <b>${rows[i - 1].t} ${rows[i + 1].t}</b> …, and <i>${r.t}</i> goes after the verb and its object (§2, §8).`, null, '§8'); });
    // a describer is a verb as well: hël ža, not ža hël (§5). Only when nothing but small words comes before the pronoun
    rows.forEach((r, i) => { const n = rows[i + 1]; if (!n || !PRON[r.f] || ends[i] || !same(i, i + 1) || !isAdjE(n.e) || isBeforeAdj(n.e) || n.f === 'ce') return;
      const lead = rows.slice(part.indexOf(part[i]), i); if (!lead.every(x => ['ğa', 'nie', 'ona', 'uce', 'kože', 'woži', 'tsilo', 'tōtsol', 'pavo', 'zjeno', 'ūwin', 'onlë', 'dzeda', 'šo', 'te', 'zan', 'mudz', 'moču', 'kluhem', 'orko', 'si', 'o', 'me', 'donk', 'i', 'u'].includes(x.f))) return;
      add([i, i + 1], 'The describer comes first', `A describer works like a verb (“is …”), so it goes before <i>${r.t}</i>: <b>${n.b} ${r.t}</b> (§5).`, { swap: [i, i + 1] }, '§5'); });
    rows.forEach((r, i) => { const p = rows[i - 1]; if (p && STRESS[r.f] && (isPrep(p) || p.f === 'da') && !p.tense && !clauseSubj(i))
      add([i - 1, i], `After <i>${p.t}</i>, “${PRON[r.f].obj.split('/')[0]}” is <i>${STRESS[r.f]}</i>`, `<i>mwa, twa, luwi</i> are required after every preposition and after <i>da</i> (§6, new 15 Dec): <b>${p.t} ${STRESS[r.f]}</b>.`, { i, to: STRESS[r.f] }, '§6'); });
    // family words: no da + pronoun, the pronoun joins on (§4)
    rows.forEach((r, i) => { const d = rows[i + 1], o = rows[i + 2]; if (isFam(r.e) && d?.f === 'da' && o && (PRON[o.f] || ['mwa', 'twa', 'luwi'].includes(o.f))) {
      const pr = { mwa: 'sa', twa: 'to', luwi: 'ža' }[o.f] || o.f; if (!FAMJOIN[pr]) return;
      const j = WL.build(r.b, [{ type: 'suffix', id: FAMJOIN[pr] }]).form;
      add([i, i + 1, i + 2], `Family words don't take <i>da</i>`, `The owner joins onto a family word: <b>${j}</b> (§4).`, { i, to: j, drop: [i + 1, i + 2] }, '§4'); } });
    // nie right before the verb (§7)
    const PRE_V = ['ona', 'uce', 'tōtsol', 'pavo', 'zjeno', 'tsilo', 'onlë', 'āpul', 'dzeda', 'boču', 'žlenço', 'žūt', 'šo', 'te', 'zan', 'dza', 'mudz', 'moču', 'fo'];
    rows.forEach((r, i) => { if (r.f !== 'nie' || !rows[i + 1] && i === 0) return; const n = rows[i + 1];
      if (n && (verb(n) || PRE_V.includes(n.f) || /adverb|quantity|quantifier/.test(pos(n.e)))) return;
      if (!n && rows.length === 1) return;
      const v = rows.findIndex((x, k) => same(k, i) && verb(x)); if (v < 0) return;
      const t = rows.map(x => x.t); t.splice(i, 1); t.splice(v > i ? v - 1 : v, 0, 'nie');
      add([i], `<i>nie</i> goes right before the verb`, `<b>nie ${rows[v].t}</b> (§7).`, { whole: t.join(' ') }, '§7'); });
    // never / none already mean not (§2)
    rows.forEach((r, i) => { if (r.f === 'nie' && rows.some((x, k) => k !== i && ['ūwin', 'nu', 'nōdzi'].includes(x.f))) add([i], `No <i>nie</i> with ${rows.filter(x => ['ūwin', 'nu', 'nōdzi'].includes(x.f)).map(x => '<i>' + x.t + '</i>').join(', ')}`, '<i>ūwin</i> (never), <i>nu</i> (none) and <i>nōdzi</i> (nowhere) already mean “not” (§2).', { i, to: '' }, '§2'); });
    // ğa with a question word (§7)
    if (rows[0]?.f === 'ğa' && rows.some(r => KW.includes(r.f)) && !rows.some(r => /^ner(ka|ši)?$/.test(r.f))) add([0], `No <i>ğa</i> with a question word`, 'The k-word already makes it a question (§7).', { i: 0, to: '' }, '§7');
    // verb first (§2)
    for (const c of new Set(part)) { const from = part.indexOf(c), k = rows.findIndex((x, j) => part[j] === c && verb(x)), skip = ['ğa', 'šta', 'nie', 'ona', 'uce', 'kože', 'woži', 'tōtsol', 'pavo', 'zjeno', 'ūwin', 'tsilo', 'onlë', 'āpul', 'dzeda', 'boču', 'žlenço', 'žūt', 'šo', 'te', 'zan', 'dza', 'mudz', 'moču', 'cotso', ...PRE];
      if (k > from && !(x => x && isAdjE(x.e) && !isBeforeAdj(x.e))(rows.slice(from, k).find(r => !skip.includes(r.f))) && rows.slice(from, k).some(r => (isNounE(r.e) || PRON[r.f]) && !skip.includes(r.f)) && !KW.includes(rows[from].f) && !(/^[A-ZÀ-ÞŠŽČĞĀĒĪŌŪËĄĘĮŲ]/.test(rows[k].b) && k > 0))
        add([k], 'The verb comes first', `Hadzia is verb – object – subject: start with <b>${rows[k].t}</b> (§2).`, null, '§2'); }
    // tense on the first verb only (§5)
    { const vs = rows.map((r, i) => verb(r) ? i : -1).filter(i => i >= 0);
      if (vs.length > 1 && vs[1] === vs[0] + 1 && same(vs[0], vs[1]) && rows[vs[1]].tense && rows[vs[1]].f !== 'nājol') { const r = rows[vs[1]], root = r.a.parts.find(p => p.type === 'root')?.entry?.word;
        add([vs[1]], `Only the first verb takes an ending`, `Verbs in a row: tense, commands and <i>nie</i> go on the first verb; the second stays bare${root ? `: <b>${root}</b>` : ''} (§5).`, root ? { i: vs[1], to: root } : null, '§5'); } }
    // a + describer (§5)
    rows.forEach((r, i) => { const n = rows[i + 1]; if (['a', 'e', 'aši'].includes(r.f) && i === rows.findIndex(verb) && n && isAdjE(n.e) && !isBeforeAdj(n.e) && !n.tense)
      add([i, i + 1], `No <i>${r.t}</i> with a describer`, `A describer is the verb (“is …”): <b>${r.f === 'e' ? vform(n.b, 'past') : r.f === 'aši' ? vform(n.b, 'fut') : n.b}</b> … (§5). <i>a</i> is only for where, “is a…” and age.`, null, '§5'); });
    // ze + number / ze + abu / ze fube (§4)
    rows.forEach((r, i) => { const n = rows[i + 1]; if (r.f !== 'ze' || !n) return;
      if (NUMS.includes(n.f) || ['fes', 'kųwu', 'fe', 'nu', 'du'].includes(n.f)) add([i], `No <i>ze</i> before <i>${n.t}</i>`, 'A number or quantity word already says how many: no <i>ze</i> (§4).', { i, to: '' }, '§4');
      else if (n.f === 'fube') add([i, i + 1], '<i>ze fube</i> → <i>abu</i>', 'fube has its own plural: <b>abu</b> (§4).', { i, to: '', also: { i: i + 1, to: 'abu' } }, '§4');
      else if (n.f === 'abu') add([i], 'No <i>ze</i> with <i>abu</i>', '<i>abu</i> is already plural (§4).', { i, to: '' }, '§4'); });
    // irregular and s-verb pasts (§5)
    rows.forEach((r, i) => { const m = r.f.match(/^(.+)(ka|ši|šta|kaši)$/); if (!m) return; const root = m[1];
      const id = { ka: 'past', 'ši': 'fut', 'šta': 'cmd', kaši: 'would' }[m[2]];
      if (['vo', 'a', 'mos', 'dos', 'gus', 'clus'].includes(root) || (/[sšş]$/.test(root) && ['fut', 'cmd'].includes(id) && findW(root) && isVerbE(findW(root)))) {
        const f = vform(root, id); if (low(f) !== r.f) add([i], `<i>${r.t}</i> → <i>${f}</i>`, root === 'vo' || root === 'a' ? `${root} has an irregular past: <b>${f}</b> (§5).` : ['mos', 'dos', 'gus', 'clus'].includes(root) ? `s-verbs lose s and lengthen the vowel: <b>${f}</b> (§5).` : `A final s/š drops before -ši and -šta: <b>${f}</b> (§5).`, { i, to: f }, '§5'); } });
    // liaisons (§0)
    rows.forEach((r, i) => { const p = rows[i - 1]; if (!p) return; const h = LIAISON[p.f];
      if (ends[i - 1] || /^[0-9]/.test(r.b)) return;
      if (h && !r.lia && startsVowel(r.b) && !verb(p) || h && !r.lia && startsVowel(r.b) && ['a', 'e'].includes(p.f)) { if (PRON[p.f]) return; add([i - 1, i], `Liaison: <i>${p.t} ${h}'${r.b}</i>`, `Before a vowel, <i>${p.t}</i> brings back its hidden ${h} (§0).`, { i, to: h + "'" + r.b }, '§0'); }
      else if (r.lia && /^ç/.test(r.b)) add([i], `No liaison before a silent ç`, `<b>${p.t} ${r.b}</b>: the word once began with k (§0).`, { i, to: r.b }, '§0'); });
    return out;
  }
  function applyFix(text, issue) {
    const { T, end } = split(text); const f = issue.fix; if (!f) return text;
    if (f.whole) return f.whole + end;
    const t = rawT(text);
    if (f.swap) { const [a, b] = f.swap; const P = /[,;:]+$/, ta = (t[a].match(P) || [''])[0], tb = (t[b].match(P) || [''])[0], x = t[a].replace(P, ''); t[a] = t[b].replace(P, '') + ta; t[b] = x + tb; }   // the comma stays where it was
    const put = (i, w) => { const tail = (t[i].match(/[,;:]+$/) || [''])[0]; if (!w && tail && i) t[i - 1] = t[i - 1].replace(/[,;:]+$/, '') + tail; t[i] = w ? w + tail : ''; };   // keep the comma
    if (f.i != null) put(f.i, f.to);
    if (f.also) put(f.also.i, f.also.to);
    (f.drop || []).forEach(k => t[k] = '');
    return t.filter(Boolean).join(' ') + end;
  }

  window.TG = { ASK, JOIN, join, partOf, buildDrills, changeDrills, build, change, drills, check, applyFix, CHANGES, PRON, STRESS, PREPS, PLACE_ADV, TIMES, HOW, NUMS, NUM_EN, findW, sense, isVerbE, isAdjE, isNounE, isFam, isBeforeAdj, split, vform, PERSON_NOUNS };
})();
