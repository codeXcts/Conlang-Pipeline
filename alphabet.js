/* 🔠 The Hadzia alphabet, shared by the grown-ups' page (alphabet.html) and the kids' Letters (games.html#abc).
 * Letters, order and names: canon/lexicon/batch-28.md (Chilly, 2026-12-15) and phonology.md §4a: 28 letters,
 * ts and dz are two letters each (said "tē, sē"). Sounds: phonology.md §4. Silent letters: §4b.
 * Example words are rows of the word list; the app reads their meaning and sound from it.
 */
(function () {
  'use strict';
  // letter · name · sound (IPA) · kids' hint · example for kids (has a picture) · example for grown-ups
  const L = [
    ['a', 'ā', 'a', 'ah', 'amu', 'amu'],
    ['b', 'bē', 'b', 'b, like in English', 'baši', 'baši'],
    ['c', 'cē', 'θ', 'th, like in thin', 'comi', 'comi'],
    ['č', 'čē', 'tʃ', 'ch, like in chin', 'čavi', 'čavi'],
    ['d', 'dē', 'd', 'd, like in English', 'dur', 'dur'],
    ['e', 'ē', 'e', 'eh', 'ēgu', 'elev'],
    ['ë', 'ētrema', 'ə', 'uh', 'ëbja', 'ëbja'],
    ['f', 'fē', 'f', 'f, like in English', 'fube', 'fube'],
    ['g', 'gē', 'ɡ', 'g, like in go', 'goco', 'goco'],
    ['ğ', 'ğē', 'dʒ', 'j, like in jam', 'ğuhu', 'ğuhu'],
    ['h', 'hē', 'ç', 'a soft hhh, like German ich', 'hlil', 'hol'],
    ['i', 'ī', 'i', 'ee', 'iberbe', 'irpas'],
    ['j', 'jē', 'j', 'y, like in yes', 'jōsin', 'jōsin'],
    ['k', 'kē', 'k', 'k, like in English', 'kabo', 'kabo'],
    ['l', 'lē', 'l', 'l, like in English', 'lun', 'lun'],
    ['m', 'mē', 'm', 'm, like in English', 'minu', 'minu'],
    ['n', 'nē', 'n', 'n, like in English', 'nocu', 'nocu'],
    ['o', 'ō', 'o', 'oh', 'ōzul', 'oha'],
    ['p', 'pē', 'p', 'p, like in English', 'pųwan', 'pųwan'],
    ['r', 'rē', 'ʁ', 'the French r, in the throat', 'roği', 'roği'],
    ['s', 'sē', 's', 's, like in sun', 'sëbu', 'sëbu'],
    ['š', 'šē', 'ʃ', 'sh, like in shoe', 'šloe', 'šloe'],
    ['t', 'tē', 't', 't, like in English', 'tjowa', 'tjowa'],
    ['u', 'ū', 'u', 'oo', 'ūfo', 'uliva'],
    ['v', 'vē', 'v', 'v, like in English', 'vuno', 'vuno'],
    ['w', 'wē', 'w', 'w, like in English', 'wadzu', 'wadzu'],
    ['z', 'zē', 'z', 'z, like in zoo', 'zuza', 'zuza'],
    ['ž', 'žē', 'ʒ', 'zh, like the middle of measure', 'žafa', 'žafa'],
  ].map(([l, name, ipa, hint, kid, ex]) => ({ l, name, ipa, hint, kid, ex }));
  // silent letters (phonology §4b): the ghost of an old sound, said again before an ending
  const SILENT = [
    { l: 'ą', name: 'ābja', ghost: 'a', ex: 'wosą' },
    { l: 'į', name: 'ībja', ghost: 'i', ex: 'comį' },
    { l: 'ę', name: 'ēbja', ghost: 'e', ex: 'rasę' },
    { l: 'ų', name: 'ūbja', ghost: 'u', ex: 'pųwan', ending: ['pųwanal', 'puwanal'] },
    { l: 'ç', name: 'cēbja', ghost: 'k', ex: 'çafo', ending: ['kabiçka', 'kabikka'] },
    { l: 'ş', name: 'sēbja', ghost: 's', ex: 'rëş', ending: ['rëşka', 'ʁəska'] },
  ];
  // long letters: the plain letter with the length mark (firose), held longer
  const MARK = 'firose';
  const LONG = [['ā', 'a', 'ādzu'], ['ē', 'e', 'ēgu'], ['ī', 'i', 'īdul'], ['ō', 'o', 'ōzul'], ['ū', 'u', 'ūfo']].map(([l, base, ex]) => ({ l, base, ex }));
  const UP = { 'ğ': 'Ğ' };
  const upper = s => UP[s] || s.toUpperCase();
  const LONGOF = { a: 'ā', e: 'ē', i: 'ī', o: 'ō', u: 'ū' };
  const byL = Object.fromEntries(L.map(x => [x.l, x]));
  const nfc = s => String(s || '').normalize('NFC').toLowerCase();
  // the word-list row for a spelling (exact spelling first)
  function word(sp) {
    if (!window.WL || !WL.words().length) return null;
    const s = nfc(sp), hits = WL.find(sp) || [];
    return hits.find(w => nfc(w.word) === s) || null;
  }
  // the row for a letter's name (batch 28 rows say "(letter name)")
  function nameWord(name) { const s = nfc(name); return (WL.words() || []).find(w => nfc(w.word) === s && /letter name/i.test(w.meaning || '')) || null; }
  // a recording key for a letter's name: the word-list row if the list has it, else the name as a phrase
  const nameKey = name => { const w = nameWord(name); return w ? 'w:' + w.id : (window.AUDIO ? AUDIO.phraseKey(name) : 'p:' + name); };
  const gloss = w => w ? String(w.meaning || '').split(/[;,(]/)[0].trim() : '';
  // does a word start with this letter? (a long vowel is the same letter; ts/dz count for t/d)
  const startsWith = (w, l) => { const f = nfc(w.word)[0]; return f === l || f === LONGOF[l]; };
  // up to n other words starting with the letter, shortest first, kids' ones need a picture
  function more(l, n = 3, needPic = false, skip = []) {
    const out = [], seen = new Set(skip.map(nfc));
    const ws = (WL.words() || []).filter(w => startsWith(w, l) && w.meaning && !/letter name/i.test(w.meaning) && !/[ąįęųçş]/.test(w.word) && !/\s/.test(w.word) && !seen.has(nfc(w.word)))
      .filter(w => !needPic || (window.PICS && PICS.emojiFor(w)))
      .sort((a, b) => a.word.length - b.word.length || a.meaning.length - b.meaning.length);
    for (const w of ws) { if (out.length >= n) break; if (!out.some(x => nfc(x.word) === nfc(w.word))) out.push(w); }
    return out;
  }
  window.ABC = { LETTERS: L, SILENT, LONG, MARK, byL, upper, word, nameWord, nameKey, gloss, more, startsWith,
    all: () => [...L.map(x => x.l), ...SILENT.map(x => x.l)] };
})();
