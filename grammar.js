/* 🧠 Grammar track (Workshop): spaced practice of grammar points with canon sentences only.
 *
 * Sentences come from: lessons (phrases, kids lines, sheet answer keys), stories, the rapid tests
 * (canon/stories/rapid-test-1…4, 2026-12-01) and the examples in canon/grammar.md. Nothing is generated:
 * every exercise shows a real canon sentence (hidden, shuffled or asked about).
 *
 * wl.grammar.<person> = { pts: { <point>: { ivl, ease, due, last, r, w, hist: [{ d, r, n }] } },
 *                         items: { <point>|<sentence>: { r, w, last, miss } }, _t }   (synced; the newest wins)
 * Answers count as practice (streak, rings, family race) under the activity kind "grammar".
 */
(function () {
  'use strict';
  const { store } = WL;

  // ---------- the four points (rules summarised from canon/grammar.md) ----------
  const POINTS = [
    { id: 'who', ic: '🔀', name: 'Who does what', sub: 'verb – object – subject', sec: '§2',
      rule: 'Word order is <b>verb – object – subject</b> (VOS). The subject comes <b>last</b>, and is dropped when it\'s clear: <i>mağika pųwan</i> = (I) ate bread. Say it when it\'s new, when it changes, or for contrast. With no subject, a single noun after the verb is the <b>object</b>: <i>miroka baši</i> = (I) saw Dad. Extras (with, at, to, here…) come after the subject.' },
    { id: 'help', ic: '🪜', name: 'Helper verbs', sub: 'vam, šar, pafi, vo, dolka, flë, mos', sec: '§5',
      rule: 'Verbs in a row: the <b>helper comes first</b>, then the second verb <b>bare</b>, then its object and the subject. Tense, commands and <i>nie</i> go on the <b>first verb only</b>: <i>šarka dze tsa to</i> = you could do it.<br><b>pafi</b> + verb = have to · <b>pafikaši</b> = should · <b>vo</b> + verb = about to · <b>dolka</b> + verb = used to · <b>nuzo</b> + verb = keep doing · <b>mos</b> / <b>flë</b> + verb + who = make / let someone do · <b>tudzas</b> works like <i>mos</i>.' },
    { id: 'liai', ic: '🔗', name: 'Liaisons', sub: "i n'… · pa l'… · ğa r'…", sec: '§0',
      rule: 'Before a word starting with a <b>vowel</b>, ten small words bring back a hidden sound, written with an apostrophe on the next word:<br><b>a, e</b> → d\' · <b>ğa</b> → r\' · <b>i</b> → n\' · <b>u</b> → m\' · <b>ği</b> → s\' · <b>da, ze, o, pa, tse</b> → l\'<br><span class="muted">Not before a consonant, and not before a silent ç (<i>ğa çafo?</i>). Pronouns, <i>wi</i> and <i>šta</i> never take one.</span>' },
    { id: 'da', ic: '🧩', name: 'Da clauses', sub: 'the man who… · (I) think that…', sec: '§8',
      rule: '<b>da</b> + a verb starts a clause. After a noun it says which one: <i>gātsu da miroka baši</i> = the man who saw Dad (the gap is the subject). An object gap gets a pronoun: <i>gātsu da miroka ža baši</i> = the man (that) Dad saw. After think / say it means <b>that</b>: <i>anze da ven baši</i> = (I) think Dad is coming. A clause as the object goes <b>last</b>, after the subject: <i>dëmka vuno da dzūši baši</i>. <b>da</b> + a noun is just "of".' },
    // v2.2.9: ten more points, rules worded from canon/grammar.md (examples copied as written)
    { id: 'tense', ic: '⏳', name: 'Past, future, would', sub: '-ka · -ši · -kaši · zla, e', sec: '§5',
      rule: 'Tense is one short <b>ending on the verb</b>, the same for every person: bare = now, <b>-ka</b> = past, <b>-ši</b> = future, <b>-kaši</b> = would. <i>miroka sa to</i> = you saw me · <i>miroši sa to</i> = you will see me · <i>vamkaši fe ūfo</i> = (I)\'d like some water. Two odd pasts: <i>vo</i> → <b>zla</b> (went), <i>a</i> → <b>e</b> (was). With verbs in a row, the ending goes on the <b>first</b> verb only.' },
    { id: 'cmd', ic: '📣', name: "Commands and let's", sub: "-šta · šta … hi · nie …-šta", sec: '§5',
      rule: 'Tell someone to do it with the ending <b>-šta</b> and no subject: <i>mağišta pųwan!</i> = eat the bread! For <b>let\'s</b>, <b>šta</b> moves to the front and the verb stays bare: <i>šta maği pųwan hi</i> = let\'s eat bread. Don\'t = <b>nie</b> + -šta: <i>nie mağišta pųwan!</i> = don\'t eat the bread! Let\'s not: <i>šta nie maği hi</i>.' },
    { id: 'asp', ic: '🔄', name: 'Right now and already', sub: 'ona · uce · uce edo', sec: '§5',
      rule: 'Two optional words right before the verb: <b>ona</b> = in the middle of doing (<i>ona maği pųwan sa</i> = I\'m eating bread) and <b>uce</b> = already done (<i>uce maği pųwan sa</i> = I\'ve eaten bread). They work with any tense: <i>ona mağika pųwan sa</i> = I was eating bread. Just did = <b>uce edo</b> + verb: <i>uce edo mağika</i> = (I) just ate.' },
    { id: 'neg', ic: '🚫', name: 'Not, never, none', sub: 'nie · ūwin · nu', sec: '§7',
      rule: '<b>nie</b> goes right before the verb: <i>nie miro sa to</i> = you don\'t see me. <b>ūwin</b> (never) and <b>nu</b> (none, no) already mean "not", so they take no <i>nie</i>: <i>ūwin maği fegu</i> = (I) never eat meat · <i>mağika nu pųwan</i> = (I) ate no bread. Before <i>šo</i>, <i>te</i>, <i>zan</i>, <i>nie</i> comes first: <i>nie te hël baši</i> = Dad isn\'t too tired.' },
    { id: 'ques', ic: '❓', name: 'Yes/no questions', sub: 'ğa · ne? · wi / nie', sec: '§7',
      rule: '<b>ğa</b> at the start makes a yes/no question: <i>ğa miro sa to?</i> = do you see me? (Casual: just a rising voice.) Expecting yes: <b>ne?</b> at the end: <i>dzūši baši, ne?</i> = Dad\'s late, right? Answer <b>wi</b> (yes) or <b>nie</b> (no), or repeat the verb: <i>ğa mağika pųwan? — mağika.</i>' },
    { id: 'kw', ic: '🔎', name: 'Question words', sub: 'kela · kulom · kamas · kohra · kalra · kluhem · kula · kani', sec: '§7',
      rule: 'The k-words sit <b>where the answer goes</b>: nothing moves, and no <i>ğa</i>. <i>maği kela to?</i> = what do you eat? · <i>maği pųwan kulom?</i> = who eats bread? · <i>maği pųwan to kamas?</i> = where do you eat bread? <b>kela</b> what · <b>kulom</b> who · <b>kamas</b> where · <b>kohra</b> when · <b>kalra</b> why · <b>kluhem</b> how · <b>kula</b> whose. <b>kani</b> which goes in the this/that spot, before the noun: <i>kani dzom?</i> = which house? · alone: <i>vam kani to?</i> = which one do you want? In exclamations the k-word goes first: <i>kluhem bru!</i> = how big!' },
    { id: 'pron', ic: '👥', name: 'Pronouns and the two "we"', sub: 'sa to ža tsa · hi / ro · tros dzu · pa mwa', sec: '§6',
      rule: 'Eight pronouns, the same as subject or object: <b>sa</b> I · <b>to</b> you · <b>ža</b> he/she · <b>tsa</b> it (one thing or many) · <b>hi</b> we, <i>including</i> you · <b>ro</b> we, <i>not</i> you · <b>tros</b> you all · <b>dzu</b> they (people, animals). <i>mağika ze pųwan hëg hi</i> = we (you and I) ate warm breads · <i>mağiši pųwan da baši ro</i> = we (not you) will eat Dad\'s bread.<br><b>After a small word</b> (a preposition like <i>pa, tse, ği, o, losan</i>, and <i>da</i>) I / you / he-she take the <b>stressed</b> forms: <b>mwa</b> me · <b>twa</b> you · <b>luwi</b> him/her. <i>fazomka pųwan vuno pa mwa</i> = Mom gave me bread · <i>zan hël ği twa</i> = more tired than you · <i>pųwan da mwa</i> = my bread. Not <i>pa sa</i> or <i>da to</i>. Also alone and with <i>fo</i>: <i>mwa!</i> = me! · <i>fo mwa</i> = me too. <i>tsa, hi, ro, tros, dzu</i> have no stressed form and stay (<i>tse ro</i>). As subject or object the plain forms stay: <i>miro sa to</i> = you see me.' },
    { id: 'own', ic: '🏠', name: 'Whose: da and family', sub: 'dzom da baši · bašisa', sec: '§4',
      rule: 'Things and non-family people: <b>da</b> + owner, after the thing: <i>dzom da baši</i> = Dad\'s house · <i>pųwan da mwa</i> = my bread (after <i>da</i>: <b>mwa, twa, luwi</b>). <b>Family</b> takes no <i>da</i>: the pronoun <b>joins on</b>: <i>bašisa</i> = my dad · <i>bašito</i> = your dad · <i>bašihi</i> = our dad (yours and mine) · <i>baširo</i> = our dad (not yours) · <i>jōsinsa</i> = my family. Compare <i>miro bašisa</i> = (someone) sees my dad · <i>miro baši sa</i> = I see Dad.' },
    { id: 'plur', ic: '🧺', name: 'More than one', sub: 'ze · numbers · abu', sec: '§4',
      rule: '<b>ze</b> right before the noun makes it more than one: <i>ze pųwan</i> = breads (a bare noun means one). A <b>number</b>, or <i>fes</i>, <i>kųwu</i>, <i>fe</i>, <i>nu</i>, takes the same spot <b>with no ze</b>: <i>tru pųwan</i> = three breads · <i>fes pųwan</i> = lots of bread. One odd plural: <i>fube</i> → <b>abu</b> (children), but <i>tru fube</i> with a number.' },
    { id: 'cmp', ic: '⚖️', name: 'Comparing', sub: 'zan · zam · ği · ğuwis … tse · can / cam', sec: '§2',
      rule: '<b>zan</b> (more) right before the describer, and <b>ği</b> (from) for "than": <i>zan bru baši ği mwa</i> = Dad is bigger than me. Most = <b>zam</b>: <i>zam bru baši</i> = Dad is the biggest. As … as = <b>ğuwis</b> … <b>tse</b>: <i>ğuwis bru to tse baši</i> = you\'re as big as Dad. Better / best are odd: <b>can</b> / <b>cam</b>: <i>cam pųwan</i> = the best bread.' },
    // v2.5.0: joining two sentences, rules worded from canon/grammar.md §8 and §10
    { id: 'join', ic: '⛓️', name: 'Two sentences in one', sub: 'si · o · me · donk · an · an ona · orko si', sec: '§8',
      rule: 'A small word joins two sentences, and each half keeps its own <b>verb-first</b> order. <b>si</b> if · <b>o</b> because · <b>an</b> when · <b>an ona</b> while · <b>ije</b> before · <b>afa</b> after · <b>pa</b> until · <b>orko si</b> although · unless = <b>si … nie</b>. That part goes <b>after</b> the main sentence, or <b>first with a comma</b>: <i>an ven baši, mağiši hi</i> = when Dad comes, we\'ll eat · <i>dur o hël</i> = (I\'m) sleeping because (I\'m) tired. <b>me</b> (but) and <b>donk</b> (so) stand between the two: <i>nie maği pųwan sa, me maği tsa to</i> = I don\'t eat bread, but you do.' },
    { id: 'desc', ic: '🎨', name: 'Describers are verbs', sub: 'žom ūfo · a = where, is a…, age', sec: '§5',
      rule: 'No "is" with describers: the describer <b>is the verb</b> and takes the endings: <i>žom ūfo</i> = the water is hot · <i>žomka ūfo</i> = the water was hot · <i>nie omto pųwan</i> = the bread isn\'t ready. The be-word <b>a</b> (past <b>e</b>) has only three jobs: where (<i>a baši an dzom</i>), "is a…", and age (<i>a tru ane ža</i> = he\'s three).' },
  ];
  // the lesson that teaches each point (Week, Lesson in lessons.txt); a point opens for a learner when that lesson is done
  const TAUGHT = { who: [1, 2], pron: [1, 2], liai: [1, 3], tense: [2, 1], cmd: [2, 2], asp: [2, 3], help: [3, 1], neg: [4, 1], ques: [4, 2], kw: [4, 3], join: [8, 2] };
  POINTS.forEach(P => { P.taught = TAUGHT[P.id] || null; });
  const byId = Object.fromEntries(POINTS.map(p => [p.id, p]));

  // ---------- examples from canon/grammar.md (2026-12-01), copied as written ----------
  // s = the said subject (for "Who does what"), pt = the point it's an example of
  const GM = [
    // §0 liaisons
    ['a d\'an dzom', '(I\'m) at the house', '§0', 'liai'], ['e d\'an dzom', '(I) was at the house', '§0', 'liai'],
    ['ğa r\'ēğe?', 'are (you) gentle?', '§0', 'liai'], ['unval i n\'unvol', 'morning and afternoon work', '§0', 'liai'],
    ['unval u m\'unvol', 'morning or afternoon work', '§0', 'liai'], ['pųwan da l\'ofra', 'evening bread', '§0', 'liai'],
    ['ze l\'unval', 'morning jobs', '§0', 'liai'], ['o l\'amula', 'for love', '§0', 'liai'], ['vo pa l\'unval', 'go to morning work', '§0', 'liai'],
    ['ği s\'unval', 'from morning work', '§0', 'liai'], ['tse l\'amula', 'with love', '§0', 'liai'], ['ğa r\'e baši nājol?', 'was Dad there?', '§5', 'liai'],
    ['ğa r\'uce mağika?', 'had (you) already eaten?', '§11', 'liai'], ['dōka mečos pa l\'abu', '(I) told the kids a story', '§2', 'liai'],
    ['ēto pa l\'ofra', 'wait until evening', '§8', 'liai'], ['ğa mağiši hi nëtsu u m\'an dzom?', 'Shall we eat here or at the house?', '§8', 'liai'],
    ['ğa r\'omto mağila? — hūtsu!', 'is dinner ready? — not yet!', '§7', 'liai'], ['lun da l\'a losan tësnu', 'the moon (that is) on the wall', '§8', 'liai'],
    ['ğa çafo?', '', '§0', 'liai'], ['ze çule', '', '§0', 'liai'], ['pa çazar', '', '§0', 'liai'],
    // §2 who does what
    ['miro sa to', 'You see me.', '§11', 'who', 'to'], ['miroka sa to', 'You saw me.', '§11', 'who', 'to'], ['nie miroši sa to', 'You won\'t see me.', '§11', 'who', 'to'],
    ['ğa miro sa to?', 'Do you see me?', '§11', 'who', 'to'], ['maği tsa ža', 'He/she eats it.', '§11', 'who', 'ža'],
    ['mağika ze pųwan hëg hi', 'We (you and I) ate warm breads.', '§11', 'who', 'hi'], ['mağiši pųwan da baši ro', 'We (not you) will eat Dad\'s bread.', '§11', 'who', 'ro'],
    ['ğa nie miroka dzom da baši tros?', 'Didn\'t you all see Dad\'s house?', '§11', 'who', 'tros'], ['mağika pųwan sa an dzom', 'I ate bread at the house.', '§2', 'who', 'sa'],
    ['mağika pųwan an dzom', '(I) ate bread at the house.', '§2', 'who'], ['miroka baši', '(I) saw Dad.', '§2', 'who'],
    ['ona mağika pųwan, i miroka sa to', '(I) was eating bread, and you saw me.', '§2', 'who', 'to'],
    ['nie maği pųwan sa, me maği tsa to', 'I don\'t eat bread, but you do.', '§11', 'who'],
    ['fazomka pųwan vuno pa mwa', 'Mom gave me bread.', '§2', 'who', 'vuno'], ['plëzošta ūfo pa baši', 'Pour Dad some water.', '§2', 'who'],
    ['bëčinka cānë o baši', '(I) cooked stew for Dad.', '§2', 'who'], ['miroka baši vuno, i hluka ža', 'Mom saw Dad, and she (Mom) laughed.', '§6', 'who'],
    ['hifo ce', '(I) wash myself.', '§2', 'who'], ['miroka ce ža', 'He saw himself.', '§2', 'who', 'ža'], ['kofe ce hi', 'We hug each other.', '§2', 'who', 'hi'],
    ['maği pųwan kulom?', 'Who eats bread?', '§7', 'who', 'kulom'], ['miroka kulom baši?', 'Who did Dad see?', '§11', 'who', 'baši'],
    ['maği pųwan bašito', 'Your dad eats bread.', '§11', 'who', 'bašito'], ['maği hem pųwan hëg bašisa', 'My dad eats good warm bread.', '§11', 'who', 'bašisa'],
    ['miroka bašisa', '(I) saw my dad.', '§11', 'who'], ['durka kųwu ro', 'We all slept.', '§2', 'who', 'ro'], ['dol pųwan fo baši', 'Dad likes bread too.', '§2', 'who', 'baši'],
    ['maği fegu orko baši', 'Even Dad eats meat.', '§2', 'who', 'baši'], ['zan bru baši ği mwa', 'Dad is bigger than me.', '§2', 'who', 'baši'],
    ['ona maği pųwan baši', 'Dad is eating bread.', '§11', 'who', 'baši'], ['uce maği pųwan ro', 'We (not you) have eaten bread.', '§11', 'who', 'ro'],
    ['nie maği pųwan baši nājol', 'Dad doesn\'t eat bread there.', '§11', 'who', 'baši'], ['maği pųwan sa nëtsu', 'I eat bread here.', '§6', 'who', 'sa'],
    ['maği nuge pųwan to', 'You eat this bread.', '§11', 'who', 'to'], ['tsilo travaj baši', 'Dad\'s still working.', '§2', 'who', 'baši'],
    ['onlë ven dzūli', 'Grandma comes often.', '§2', 'who', 'dzūli'], ['woži venši baši', 'Dad will probably come.', '§2', 'who', 'baši'],
    ['a baši an dzom', 'Dad is at the house.', '§5', 'who', 'baši'], ['šta maği pųwan hi', 'Let\'s eat bread.', '§5', 'who', 'hi'],
    // §5 helper verbs
    ['šar dze tsa to', 'you can do it', '§5', 'help', 'to'], ['šarka dze tsa to', 'you could do it', '§5', 'help', 'to'], ['nie šar dze tsa sa', 'I can\'t do it', '§5', 'help', 'sa'],
    ['pafi vo', '(I) have to go', '§5', 'help'], ['pafišta maği!', 'you need to eat!', '§5', 'help'], ['vo maği hi', 'we\'re about to eat', '§5', 'help', 'hi'],
    ['nuzo mun', '(I) keep talking', '§5', 'help'], ['dolka maği fegu', '(I) used to eat meat', '§5', 'help'], ['pafikaši vo', '(you) should go', '§5', 'help'],
    ['nie pafikaši maği tsa', '(you) shouldn\'t eat it', '§5', 'help'], ['mos dur fube', '(I) make the child sleep', '§2', 'help'], ['flëšta dur fube!', 'let the child sleep!', '§2', 'help'],
    ['tudzaska dodor vlizir sa ğazasa', 'my daughter helped me knead the dough', '§2', 'help', 'ğazasa'], ['tudzaši oha sosjete sa', '(it)\'ll help me open a business', '§2', 'help'],
    ['zla komprare pųwan', '(I) went (out) to buy bread', '§8', 'help'], ['ğa šar clu fašu to?', 'could you write your name?', '§5', 'help', 'to'],
    ['ğa šar tudzas sa to?', 'could you help me?', '§5', 'help', 'to'], ['fujom zrël sa', 'I feel terrible', '§5', 'help', 'sa'],
    // §8 da clauses
    ['gātsu da ven', 'the man who\'s coming', '§8', 'da'], ['gātsu da miroka baši', 'the man who saw Dad', '§8', 'da'], ['gātsu da miroka ža baši', 'the man (that) Dad saw', '§8', 'da'],
    ['pųwan da mōka tsa baši', 'the bread (that) Dad made', '§8', 'da'], ['sosjete da travaj sa o tsa', 'the company I work for', '§8', 'da'],
    ['tsuben da mun sa tse luwi', 'the person I talk with', '§8', 'da'], ['vil da dzor sa nājol', 'the city where I live', '§8', 'da'],
    ['ane da cohinka to an tsa', 'the year you were born', '§8', 'da'], ['žurne da venka ža an tsa', 'the day he came', '§8', 'da'],
    ['anze da ven baši', '(I) think (that) Dad is coming', '§8', 'da'], ['dëmka da hël', '(I) said (that) (I) was tired', '§8', 'da'],
    ['dëmka vuno da dzūši baši', 'Mom said Dad\'s late', '§2', 'da', 'vuno'], ['anze baši da ven to', 'Dad thinks you\'re coming', '§2', 'da', 'baši'],
    ['dëmšta pa šef da dzūši sa', 'tell the boss (that) I\'m late', '§2', 'da'], ['dëmka dzūli da tsilo hëg pųwan', 'Grandma said the bread was still warm', '§8', 'da', 'dzūli'],
    ['maği pųwan da mōka tsa ža zūti', '(I) eat the bread he made yesterday', '§8', 'da'], ['zūti, mağika pųwan da mōka tsa ža', 'yesterday (I) ate the bread he made', '§8', 'da'],
    ['maği pųwan da mōka tsa baši', '(I) eat the bread (that) Dad made', '§11', 'da'], ['dzom da baši', 'Dad\'s house', '§4', 'da'], ['pųwan da mwa', 'my bread', '§4', 'da'],
    // §8 two sentences in one, §7 question words (v2.5.0)
    ['an ven baši, mağiši hi', 'when Dad comes, we\'ll eat', '§8', 'join'], ['nie munšta an ona maği!', 'don\'t talk while (you\'re) eating!', '§8', 'join'],
    ['hifošta cimu ije maği', 'wash (your) hands before eating', '§8', 'join'], ['mağiši hi afa metsu to', 'we\'ll eat after you finish', '§8', 'join'],
    ['ēto pa ven baši', '(I\'ll) wait until Dad comes', '§8', 'join'], ['dur o hël', '(I\'m) sleeping because (I\'m) tired', '§8', 'join'],
    ['si pelda to, mağišta pųwan!', 'if you\'re hungry, eat bread!', '§8', 'join'], ['si nie venši ža, mağiši hi', 'unless he comes, we\'ll eat', '§8', 'join'],
    ['orko si dzučoka, zla pa merkado ro', 'even though it rained, we went to the market', '§8', 'join'], ['afa metsu to, mağiši hi', 'after you finish, we\'ll eat', '§8', 'join'],
    ['maği kela to?', 'What do you eat?', '§7', 'kw'], ['maği pųwan to kamas?', 'Where do you eat bread?', '§7', 'kw'], ['mağiši pųwan to kohra?', 'When will you eat bread?', '§7', 'kw'],
    ['mağika pųwan to kalra?', 'Why did you eat bread?', '§7', 'kw'], ['maği pųwan to kluhem?', 'How do you eat bread?', '§7', 'kw'], ['a baši kamas?', 'Where is Dad?', '§7', 'kw'],
    ['dol kani pųwan to?', 'Which bread do you like?', '§7', 'kw'], ['mağiši hi kamas?', 'Where shall we eat?', '§11', 'kw'],
    ['gātsu da fazomka tsa pa mwa, e d\'ōzul da vunoto ža', 'the man who gave it to me was your mom\'s grandfather', '§2', 'da'],
  ].map(([jo, en, sec, pt, s]) => ({ jo, en, src: 'grammar ' + sec, pt, s }));

  // ---------- the rapid tests (canon/stories, 2026-12-01): the Family Language side, one paragraph per turn ----------
  const RAPID = [
    { title: 'Rapid test 1', paras: [
      'Ho, Chilly! Tërče to dzūši. Kluhemka žurne da twa?', 'Wi, žaču, cri cenka tadilofra. Hemka žurne da mwa; tēne to, o rëşka. Kluhem to?',
      'Hem, tēne to. Me sanble cotso tsa. Dze kela an tadilel?',
      'Ona travaj an antrëpo. Nenturç tsol ze materjo da ze varjete šlode pa Gras, pa da šar mos ze parfen luks dzu. Vamkaši fara ği nuge fi drūfan, i vo miro zan an Frans i n\'an mond.',
      'Moču sanble hem tadil, ze šëmmi o ze parfen. Miroka kela frītil da Frans golų edo? Ğa mun an fransa?',
      'Gučo, zla pa Frans! Dzor sa nājol. Fi drūfan an Rivjera. Nie tsur ği Nisa. Mun lang da Madzeria ro, me pafi fo cëgu fransa. Surtu mun nano lang ze dzëne tsuben. Nie moču pafika cëgu fransa ze nihil.',
      'Gučo, dzor to nājol. Rišen! Dze kela ze tsuben an Madzeria o žagli? Ğa nājol merkado?',
      'Surtu umtël Madzeria ği ze drūfan vël. Rjas tsūųšuç. Dëmkaši fe tsuben da zan cjēlaron tsa tsūųšuç. Omdzë jōva, wir ce ro, u travaj o ze pasjon, o nājol jōva ile unval i n\'unvol. Dze zam fes žagli unbis ro afa tadil an ofra, i dzeda maği zam bru mağila omdzë jōva, i maği mağila zan plun an ofra. Blo abu žāįju tse ze dedza da dzu; kože ğur i baču ze dedza orko fe fube. Šo lurda nuge drūfan, i šo šlem tsa.',
      'Sanble lomtsunon. Gus kela pasjon to omdzë jōva? Ğa bëčin bru mağila šlažeç?',
      'Dur omdzë jōva, o travaj an nųwi edo. Pafi adapte, o l\'a tadil da mwa žāįju ği Madzeria. Sosjete da travaj sa o tsa, marše tsa rjas ği ze sosjete an Madzeria. Zan hirdzo jōva da mwa ği travaj an Madzeria. Hem. O tudzaši oha afer sa nuge staž an Madzeria.',
      'Wa, afer! Hem tsa! Vam oha kela afer to? Hem ratsëm o nuge staž!',
      'Fi fabrik da trete i nenturç. Tudzas tsoltsu aržan i kemtsu zan ze pulcu da Madzeria, tse šar nie dza trete ze materjo žëfëş da dzu, me fo nenturç tsa an Madzeria, pa da nie pafi tsol tsa tsur froo dzu, i šar šer tsa.',
      'Sanble hem anhimal, o kųwu tsuben da Madzeria. Ğa r\'uce gus fašu o tsa?', 'Hūtsu, me ner da trëneši fe tadil i fe gōžëmal pa Madzeria.'] },
    { title: 'Rapid test 2', paras: [
      'Ho, Emiley! Plum, o miro to! Gletseka to pa Madzeria ije kusaluliva! Anzeka da voši to froo o tadil!',
      'Ho! Ūwin ulvenkaši kusaluliva, pafi sa jōsinsa! Īdul, metsuka vųwajaž da tadil; donk, gletseka sa pa dzom. Ğa r\'uce omto ze jugan? Kuši hi kamas mūju?',
      'Moču nōtsuka boguto sidzer dze zam fes tadil šlažeç. Ner da wīhuši ža an miro to! Mudz omto ze jugan; gūka fe vlamo bītsor ro an nuge ane. Sodorka kusaluliva tsa serdzëço tus sëmen. Mudz komsi ētokaši to tsa, Emiley. Zla miro Sābnākę i sa si pafika tudzasal nihil Lię an nuge ane.',
      'Wa, tēne to, o dōka pa mwa! Voši žos bogusa jeço; woži hël bogusa. Mūju, trëneši pųwan hëg i tsufekabra o jōva. Ğa pafikaši trëne fo ze banāta?',
      'Miroka boguto žaču an merkado an plasa. Dōšta pa boguto da tsilo nonme jëmo ëro pa mwa o ze nōmar šëmmi da fazomka tsa pa luwi o l\'amuli da luwi! Nie šar ēto, o vam maği fe pųwan da twa! Mos cam pųwan to an kųwu Frans!',
      'Dōši pa bogusa; tōtsol ğirpe bogusa! Te tenle to! Tudzaska dodor vlizir sa ğazasa jēha unval. Ğa ven to pa jōva an dzom da mwa mūju?',
      'Abon, a puwofa da twa fi Silvia! A kela ane ža edo? Fujom tsa komsi zūti: e dza tru ane ža, i cenka ğur i mun.',
      'A sëžo ane ža edo! Uce edo cenka ekol ža, i amu tsa. Tsëdam ža, me onurç tsūųšuç an dzom! Vam kus uliva ža tse ro mūju. Ğa hem tsa o twa?',
      'Gučo! Gus nu fube sa, me amu da vël abu, pa da tudzas dzu. Tudzas mos nultsë ze cjēlar i kultur da Madzeria tsa.',
      'Šo hem to tse Silvia! Dëm ōzulsa da venši fēta da kusaluliva afa nano sëmen. Ğa pavo ūtuši o ro an nuge ane? Gus cam hocam to an Madzeria!',
      'Edo, šrešta te tenle kulom! Sanble minu da l\'ona mefëm hocam da mwa, an ona eğor kųwu tsuben da Madzeria. Anze da vo žordu tsa an nuge ane. Tsilo umğulç Martha sidzer trakka ği sen sa tus ane çūlën.',
      'Moču? Trakka to ği sen! Zadza: dzįjusoka hilom kųwu tsuben an plasa! Renunši tsa Martha. Me tsilo šar ūtu to tse l\'abu; nie nōbam dzu. Ğa omųwen ven pa fēta? Nājolši fes mağila.',
      'Anze abu da l\'a Stromae sa an ūtu. Donk, wi, fërši fëral o dzu. Nie ulvenkaši fēta o kųwu unbis, me enųwu, plumka o munka tse twa. Pafi gletse pa tadil; mudz metsu jōva. Ğa ven to pa dzom da vunosa o šrëlu?',
      'Wi, šo vamkaši! Miroši to ogo. Momuršta vunoto o mwa.'] },
    { title: 'Rapid test 3', paras: [
      'Ho, Paul! Ğa šar mun hi? Rišen sidzer zūti. Dëmka sa tudzaši ğib ze banāta to pa molo, i ūwin venka. Ner da ğutseçka sa to.',
      'Bon, wi. Ētoka to, i ūwin venka to. Gučo nie dëvreka ğib ze nōmar banāta tus tsuben! Gūka ratsëm sa: tsifika Emil i tudzaska sa.',
      'Ner. Fujom zrël sa. Ğirpeka tan sa an debul, i te dzūšika tsa pa wëdi to. Me nie a ēkuz tsa. Dëvreka tsol mesaž sa. Dōšta pa mwa: pafi dze kela pa twa sa? I tēneši fo Emil.',
      'Hemkaši fe mesaž vëm, me hem to, Nico. Ner to da potsum jōsin an kultur da ro i an Madzeria. Šo potsum dzēvosal da twa pa mwa.',
      'Tēne to, Paul. An udzomį pon, tsolši mesaž; dzirho. Ven jōsin boču, i nie vam da žlenço fujom umtël to tse ğibal vlol. Trëneši ze udzomį banāta pa molo šlažeç, i ogo, bëčinši mağila o twa i Emil. Dol maği kela jōsinto an metsu kusaluliva?',
      'Si ğibkaši ze nōmar banāta to šlažeç, vruvukaši bozu da twa, bogu. Zan olkle to. Ona anhim fe unbis žënri lubasa i abusa o mwa ogo. Donk, ğa vo hi lëdel mūju? Pagareši nano turne to boču.',
      'Nie šo olkle sa! Hem bozu da mwa, tēne to. Me wi, mūju, pagareši nano turne sa; kemtsuka tsa to. Žlušta jōsinto ogo. Sanble unbis žënri da anhim dzu tsa. Ğa tsuwes to, u dza pagjer to da nie ner tsa?',
      'Uce ner. Uce dōka Regina pa mwa da nie šar ēto ža. Tōtsol pjade puwofa prensesbe da bašibe; šar ğutseç tsa sa. Si miro vunosa u bašisa to jēha, dōšta pa dzu da uce eprun ze gël da vamka dzu tsa ği Lyon. Ona tsos ze gël losan tobas maro wulto, an untan dzu, si nie a ro an dzom.',
      'Gučo! Nie šar slis puwofa nōmar dzumibe! Dōši pa dzu, si miro dzu jēha: ze gël ği Lyon losan tobas maro wulto. Edo, vošta pa dzom i pagjeršta hilom ogo, Paul. Fazomta kofe pa Regina ği vova da Regina, i mūju miroši to pa lëdel.'] },
    { title: 'Rapid test 4', paras: [
      'Rišen! Pųjes to sa. Wëdi merkado i gačin pa komprare pųwan i fe ūfo. Gus fo sak vlol sa, i sanble da dzučonaši tju. Ğa šar fër ğabar fro to pa mwa?',
      'Nu šrumbo! Ğuršta nąju nuge ğabar i pasaltso. Ğuršta pablatsa an dzëgun, i miroši untanel. Dzučonaši tju. An gačin da twa, untankaši fe rētoran an ğabar i maği tsūųšuç. Nie firo dzučo an nuge gačin; donk hemši to afa maği.',
      'Tēne to, šo tenle to! Hem gëdu sidzer dzučo! Sjamikaši kela rētoran to? Pelda sa, me nie maği fegu. I tsuwes tsūųšuç sa sidzer demande, o nie mun Hadzia šo ğal tsilo. Ğa tsųwë fe unbis tsëju pa demande?',
      'Moču? Mun Hadzia to šušo ğal, me nie ner to zogulę. Mun fo fransa zam fes ze dzëne tsuben nëtsu; donk nie murbëšta. Sjami Dzaža Horvo sa, voği ije dzëgun da ğurši to pablatsa nājol. Çašem kųwu engredjan posesër da tsa an Madzeria. Donk nie dza mağiši hem mağila, me fo guši okazjon pa hųwagu kusal frūtsu da ro. Žaču metsuka kusaluliva ro; donk šo jas kųwu unbis an nuge cerçowam!',
      'Šo tenle to! Cenka cëgu dza çufër sëmen çūlën. Dzaža Horvo, voği ije dzëgun: urti! Sanble kusal jas hëskoç. Šo vlico sa pa hųwagu tsa. Ğa ner to comį kela mağila nājol serdzëço? Ğa šar tsos sa ğūįwo golų šom dzučo, u pafi demande sa boču? A Lucas fašu da mwa. A kela fašu da twa?',
      'Plum, o wir to! A Halak fašu da mwa. Wa, çufër sëmen! Vam cëgu Hadzia to kalra? A fi drūfan Madzeria, i cotso pa eprun nājol. Donk nie orko lučo ven zam fes ze tsuben an Frans pa Madzeria. I cëgu i mun fransa zam fes ze tsuben da Madzeria; donk surtu nie pafi cëgu Hadzia ze abumç tsuben. Ğuršta! Trëneši to nājol. Lučo mos zam šlode kųwu unbis ro, o mos ebi pretso unbis ği žāįju moču. Nie dzeda comį zan jëmo ëro fe kanbe pa twa, i gus fo tasa tsa.',
      'Plum fo, Halak! Tēne to sidzer ğur ğōko tse mwa. Šo gansom to! Ğiderka dzūlisa an gačin vël nëtsu, i dzeda ūtuka klōča an Hadzia pa mwa an fika sa. Dza zadza çufër lilše sa, donk vamka cëgu ze abumç, i kože rišoço ğiderka dzūlisa ği kamas. Jëmo ëro, šo hem pretso! Ğa tsųwë biblijotek u fe tsuben an Madzeria da šar rëş sa ža sidzer ze olkle fašu da jōsin? Ğa cen dzučo? Anze da fe zunzu traka losan lase da mwa.',
      'Wi, anze da fo traka fe zunzu losan lase da mwa. Ğuršta vëm! A biblijotek vël, an abumç pjorku da merkado. Šo bru batiman: cotso nie miro tsa. Nie ner sa šar rëş to kamas. A kela fašu da jōsin da dzūlito? Šar rëş ze tsuben sa o twa, si nuzoši to an Madzeria nano žurne.',
      'E Marchetti fašu da jōsin da dzūlisa. E Livia fašu da dzūlisa. Farka dzūlisa ği nuge gačin, kože dzago kem ane çūlën. Nuzo sa an otel maro are tru nųwi. Donk klubi, polšta mesaž nājol, si lir fe unbis to. Šrešta! Uce eprun hi nëtsu! Šo tēne to sidzer kųwu unbis, Halak! Ğa šar komprare fe kafe u fe čacela sa o twa?',
      'Ë, nie zadza tsa. A dza tru kem sëžo ane sa, donk cohinka sa šo dzūši. Rëşši ze tsuben; si žos fe unbis, venši wëdi to. Hem sa; tēne to. E pagaman dzanča konversasjon da twa. Žlušta mağila, i nuzošta cro!',
      'Tēne to, Halak; šo potsum pa mwa. Žlušta žurne! Fosum da pavo wir hi ije vo froo sa. Adzer!'] },
  ];

  // ---------- reading a sentence ----------
  const LIAISON = { a: 'd', e: 'd', 'ğa': 'r', i: 'n', u: 'm', da: 'l', ze: 'l', o: 'l', pa: 'l', 'ği': 's', tse: 'l' };
  const SOUNDS = ['d', 'r', 'n', 'm', 'l', 's'];
  const PRON = ['sa', 'to', 'ža', 'tsa', 'hi', 'ro', 'tros', 'dzu'];
  const STRESS = { mwa: 'sa', twa: 'to', luwi: 'ža' };   // v2.4.4: stressed forms after a preposition or da (grammar.md §6)
  const PREP = new Set(['tse', 'an', 'pa', 'ği', 'o', 'ije', 'afa', 'losan', 'lusin', 'da', 'cri', 'sidzer', 'ile', 'išo', 'juro', 'clodo', 'otrë', 'maro', 'nąju', 'golų', 'wëş']);
  // helper verbs (§5): root → what it does; some forms mean something of their own
  const HELP = { 'šar': 'can', vam: 'want to', pafi: 'have to / need to', vo: 'go and / be about to', dol: 'used to', 'flë': 'let (someone)', mos: 'make (someone)', nuzo: 'keep / stay', tudzas: 'help (someone)' };
  const HELP_FORM = { 'šarka': 'could', pafikaši: 'should', dolka: 'used to', zla: 'went (out) to', vamkaši: 'would like to' };
  const SAYTHINK = new Set(['anze', 'dëm', 'ner', 'dos', 'sanble', 'vam']);
  const toks = jo => WL.tokensOf(jo);
  const low = t => t.normalize('NFC').toLowerCase().replace(/’/g, "'");
  const root = t => WL.rootOf(low(t));
  const isVerb = t => { const e = root(t); return !!e && /^(verb|adjective)$/i.test(e.pos.trim()); };
  const strictVerb = t => ['a', 'e', "l'a", "d'a"].includes(t) || !!tenseOf(t) || /^verb$/i.test(root(t)?.pos?.trim() || '');
  const tenseOf = t => (WL.analyze(low(t)).best?.tags || []).find(x => ['PST', 'FUT', 'WOULD', 'CMD'].includes(x)) || '';
  const startsVowel = t => /^[aeiouāēīōūëąįęų]/i.test(low(t));
  const startsC = t => /^ç/i.test(low(t));
  const clean = s => String(s || '').trim();

  function features(jo, en, s) {
    const T = toks(jo), L = T.map(low), f = {};
    // 🔗 liaisons: a hidden sound on the word after a small grammar word
    const li = [], none = [];
    L.forEach((t, i) => {
      const m = t.match(/^([dlnmrs])'(.+)$/); if (m && i > 0 && LIAISON[L[i - 1]] === m[1]) li.push(i);
      else if (i > 0 && LIAISON[L[i - 1]] && !m && (startsC(t) || (!startsVowel(t) && L[i - 1] !== 'a' && L[i - 1] !== 'e' && L[i - 1] !== 'i' && L[i - 1] !== 'u'))) none.push(i);
    });
    if (li.length || none.some(i => startsC(L[i]))) f.liai = { li, none };
    else if (none.length && T.length <= 8) f.liaiNone = { none };
    // 🪜 helper verbs: a helper followed straight away by a second verb
    for (let i = 0; i < L.length - 1; i++) {
      const r = root(L[i]), w = r && r.word.normalize('NFC');
      if (!w || !(w in HELP) && !HELP_FORM[L[i]]) continue;
      if (w === 'dol' && L[i] !== 'dolka') continue;
      const nx = L[i + 1]; if (!isVerb(nx) || PRON.includes(nx) || PREP.has(nx) || tenseOf(nx)) continue;
      f.help = { i, form: L[i], root: w, does: HELP_FORM[L[i]] || HELP[w] }; break;
    }
    // 🧩 da clauses (da + verb) and "of" (da + noun)
    L.forEach((t, i) => {
      if (t !== 'da' || i === 0 || i === L.length - 1 || f.da) return;
      let j = i + 1; while (j < L.length && ['nie', 'tsilo', 'uce', 'ona', 'žlenço', 'tōtsol'].includes(L[j])) j++;
      const v = L[j]; if (!v) return;
      const nw = e => e?.word?.normalize('NFC');
      const r0 = nw(root(L[0])), prev = L[i - 1], pr = root(prev);
      const said = SAYTHINK.has(nw(pr)) || /^verb$/i.test(pr?.pos?.trim() || '') && i === 1 || (SAYTHINK.has(r0) && i <= 3 && (PRON.includes(prev) || /noun/i.test(pr?.pos || '')));
      const verbish = (strictVerb(v) || (said && isVerb(v))) && !PRON.includes(v);
      let kind = null;
      if (verbish) kind = said ? 'that' : pr && /noun|pronoun/i.test(pr.pos) ? 'who' : null;
      else if (root(v) && /noun|pronoun/i.test(root(v).pos) && en && L.length <= 7) kind = 'of';
      if (kind && !en && !(kind === 'that' && (SAYTHINK.has(nw(pr)) || SAYTHINK.has(r0)))) kind = null;   // without English, only the clear "think / say that…"
      if (kind) f.da = { i, v: j, kind };
    });
    // ---- v2.2.9 points ----
    const KW = ['kela', 'kulom', 'kamas', 'kohra', 'kalra', 'kluhem', 'kula', 'kani'], NUM = ['tus', 'nano', 'tru', 'fel', 'jëmo', 'dzago', 'sëžo', 'ğen', 'nam', 'kem', 'olër', 'adzo', 'fes', 'kųwu', 'fe', 'nu'];
    const PRE = ['nie', 'ğa', 'šo', 'te', 'zan', 'zam', 'tōtsol', 'tsilo', 'ona', 'uce', 'mudz', 'moču', 'dza', 'onlë', 'dzeda', 'kože', 'woži', 'boču'];
    const answerNie = L[0] === 'nie' && /^\s*nie\s*[,—–.!]/i.test(jo);
    { const i = L.findIndex(t => ['PST', 'FUT', 'WOULD'].includes(tenseOf(t)) || (t === 'zla')); if (i >= 0 && !PRON.includes(L[i])) f.tense = { i, tag: L[i] === 'zla' ? 'PST' : tenseOf(L[i]) }; }
    { const i = L.findIndex(t => tenseOf(t) === 'CMD'); if (L[0] === 'šta') f.cmd = { i: 0, kind: 'lets' }; else if (i >= 0) f.cmd = { i, kind: L[i - 1] === 'nie' ? 'dont' : 'do' }; }
    { const i = L.findIndex((t, j) => (t === 'ona' || t === 'uce') && j < L.length - 1 && L[j + 1] !== 'tsa'); if (i >= 0) { let v = i + 1; if (L[v] === 'edo') v++; if (L[v] && (isVerb(L[v]) || tenseOf(L[v]))) f.asp = { i, w: L[i], v, edo: L[i + 1] === 'edo' }; } }
    { let i = L.findIndex((t, j) => t === 'nie' && !(j === 0 && answerNie) && j < L.length - 1); if (i < 0) i = L.findIndex(t => t === 'ūwin' || t === 'nōdzi'); if (i < 0) i = L.findIndex((t, j) => t === 'nu' && j < L.length - 1 && !PRON.includes(L[j + 1]));
      if (i >= 0) f.neg = { i, w: L[i], v: L[i] === 'nie' ? i + 1 : -1 }; }
    if (L[0] === 'ğa' && /\?/.test(jo)) f.ques = { i: 0, kind: 'ğa' }; else if (L[L.length - 1] === 'ne' && /\?\s*$/.test(jo)) f.ques = { i: L.length - 1, kind: 'ne' };
    { const i = L.findIndex(t => KW.includes(t)); if (i >= 0 && /[?!]/.test(jo)) f.kw = { i, w: L[i], excl: i === 0 && /!/.test(jo) && !/\?/.test(jo) }; }
    { const i = L.findIndex((t, j) => ['hi', 'ro', 'tros', 'dzu'].includes(t) && j > 0); if (i >= 0 && en) f.pron = { i, w: L[i] };
      else { const k = L.findIndex((t, j) => t in STRESS && j > 0 && (PREP.has(L[j - 1]) || L[j - 1] === 'fo')); if (k >= 0) f.pron = { i: k, w: L[k], str: true, p: L[k - 1] }; } }
    { const i = L.findIndex(t => { const a = WL.analyze(t).best; return a && (a.tags || []).some(x => ['my', 'your', 'his/her', 'our.incl', 'our.excl', "y'all's", 'their'].includes(x)); });
      if (i >= 0) { const tag = WL.analyze(L[i]).best.tags.find(x => ['my', 'your', 'his/her', 'our.incl', 'our.excl', "y'all's", 'their'].includes(x)); f.own = { i, kind: 'fam', tag, root: root(L[i])?.word?.normalize('NFC') || '' }; }
      else { const j = L.findIndex((t, k) => t === 'da' && k > 0 && (PRON.includes(L[k + 1] || '') || (L[k + 1] || '') in STRESS) && !isVerb(L[k + 1])); if (j >= 0 && en) f.own = { i: j + 1, kind: 'da', w: L[j + 1] }; } }
    { const i = L.findIndex((t, j) => t === 'ze' && j < L.length - 1 && !PRON.includes(L[j + 1])); const a = L.indexOf('abu'); const n = L.findIndex((t, j) => NUM.slice(0, 12).includes(t) && j < L.length - 1 && root(L[j + 1]) && /noun/i.test(root(L[j + 1]).pos) && !['ër', 'pon', 'ane', 'ëro'].includes(L[j + 1]));
      if (i >= 0) f.plur = { i, kind: 'ze' }; else if (a >= 0) f.plur = { i: a, kind: 'abu' }; else if (n >= 0 && en) f.plur = { i: n, kind: 'num' }; }
    { const J = { si: 'if', me: 'but', donk: 'so', o: 'because', an: 'when', ije: 'before', afa: 'after', pa: 'until' };   // a joiner: si/me/donk anywhere, a preposition only straight before a verb
      const i = L.findIndex((t, j) => J[t] && j < L.length - 1 && (t === 'me' || t === 'donk' ? j > 0 : t === 'si' ? !(j > 0 && ['ner', 'nerka'].includes(L[j - 1])) : /^verb$/i.test(root(L[j + 1])?.pos?.trim() || '') || tenseOf(L[j + 1]) || (['nie', 'ona', 'uce'].includes(L[j + 1]) && L.length - j > 2) || (t === 'o' && isVerb(L[j + 1]))));
      if (i >= 0 && L.length > 2 && (en || ['si', 'me', 'donk'].includes(L[i]))) { const w = L[i], neg = w === 'si' && L[i + 1] === 'nie' && /unless/i.test(en); f.join = { i, w, m: w === 'an' && L[i + 1] === 'ona' ? 'while' : w === 'si' && L[i - 1] === 'orko' ? 'although' : neg ? 'unless (with nie)' : J[w] }; } }
    { const i = L.findIndex(t => ['zan', 'zam', 'can', 'cam', 'ğuwis'].includes(t)); if (i >= 0) f.cmp = { i, w: L[i] }; }
    { let i = 0; while (i < L.length && PRE.includes(L[i])) i++; const t = L[i];
      if (t === 'a' || t === 'e' || t === 'aši') { const rest = L.slice(i + 1); f.desc = { i, kind: 'a', job: rest.includes('ane') ? 'age' : rest.some(x => ['an', 'nëtsu', 'nājol', 'losan', 'lusin', 'afa', 'ije', 'rëlo', 'ğūįwo', 'žāįju', 'kamas'].includes(x) || /^[dlnmrs]'an$/.test(x)) ? 'where' : 'isa' }; }
      else if (t && en && /^adjective$/i.test(root(t)?.pos?.trim() || '') && !tenseOf(t) || (t && en && /^adjective$/i.test(root(t)?.pos?.trim() || '') && ['PST', 'FUT'].includes(tenseOf(t)))) { if (/\b(is|was|are|were|'s|'re|isn't|wasn't|will be|be|feel)\b/i.test(en)) f.desc = { i, kind: 'verb' }; } }
    // 🔀 who does what: the subject said at the end, or dropped (English shows it in brackets)
    if (en) {
      const sub = s ? L.lastIndexOf(low(s)) : -1;
      const last = L.length - 1, lt = L[last];
      if (sub > 0) f.who = { s: sub };
      const plain = L.length >= 3 && L.length <= 7 && !/[,:;"“«]/.test(jo) && !T.some(t => tenseOf(t) === 'CMD');
      if (sub < 0 && plain && PRON.includes(lt) && lt !== 'tsa' && !PREP.has(L[last - 1]) && !/^\(/.test(en) && !s) f.who = { s: last };
      const m = en.match(/^\((I|you|we|he|she|it|they)\)\s/i);
      if (m && !L.some(t => PRON.includes(t) && t !== 'tsa')) f.who = { ...(f.who || {}), drop: m[1].toLowerCase() };
    }
    return f;
  }

  // ---------- the canon corpus ----------
  let memo = null;
  function corpus() {
    const sig = WL.words().length + '|' + (window.LESSONS?.load()?.length || 0);
    if (memo && memo.sig === sig) return memo.items;
    const seen = new Map(), items = [];
    const add = (jo, en, src, pt, s) => {
      jo = clean(jo).replace(/^[«"“]|[»"”]$/g, ''); en = clean(en);
      const T = toks(jo); if (T.length < 2 || T.length > 14) return;
      const k = T.map(low).join(' ');
      if (seen.has(k)) { const it = seen.get(k); if (!it.en && en) it.en = en; if (!it.srcs.includes(src)) it.srcs.push(src); if (pt && !it.pts.includes(pt)) it.pts.push(pt); if (s && !it.s) it.s = s; return; }
      const it = { key: k, jo, en, src, srcs: [src], pts: pt ? [pt] : [], s }; seen.set(k, it); items.push(it);
    };
    const splitS = t => clean(t).split(/(?<=[.!?])\s+(?=\S)/).map(clean).filter(Boolean);
    const pair = (jo, en, src) => { const a = splitS(jo), b = en ? splitS(en) : []; if (a.length > 1 && a.length === b.length) a.forEach((x, i) => add(x, b[i], src)); else if (a.length === 1) add(jo, en, src); else a.forEach(x => add(x, '', src)); };
    for (const g of GM) add(g.jo, g.en, g.src, g.pt, g.s);
    const isJo = t => { const T = toks(t); if (!T.length || /\b(the|is|are|was|were|will|with|they|he|she|we|you|my|your|of|at|my)\b/.test(t)) return false;
      return T.filter(x => WL.analyze(low(x)).best || /^\p{Lu}/u.test(x)).length / T.length >= .75; };
    for (const w of window.LESSONS?.load() || []) {
      for (const ls of w.lessons) {
        for (const p of ls.phrases) pair(p.jo, p.en, `Week ${w.n}${ls.n ? ' Lesson ' + ls.n : ''}`);
        for (const ex of ls.ex || []) for (const q of ex.qs) {
          let a = q.a.split(/\s+—\s+or:\s+/)[0], qq = q.q, src = `Week ${w.n} sheet`;
          if (/^no change$/i.test(a)) { if (isJo(qq)) add(qq, '', src); continue; }
          const ci = qq.indexOf(': '); if (ci > 0 && /·/.test(qq)) qq = qq.slice(0, ci);   // "Mom eats bread: vuno · maği · pųwan"
          const qa = isJo(qq), aa = isJo(a);
          if (aa && !qa) add(a, qq, src); else if (qa && !aa) add(qq, a, src); else if (qa && aa) add(a, '', src);
        }
      }
      for (const p of w.kids) pair(p.jo, p.en, `Week ${w.n} kids`);
    }
    for (const st of window.STORIES ? STORIES.builtins() : []) for (const l of st.lines) pair(l.jo, l.en, st.title);
    for (const r of RAPID) for (const para of r.paras) for (const x of splitS(para)) add(x, '', r.title);
    for (const it of items) {
      it.f = features(it.jo, it.en, it.s);
      for (const p of POINTS.map(x => x.id)) if (it.f[p] && !it.pts.includes(p)) it.pts.push(p);
      if (it.pts.includes('liai') && !it.f.liai && !it.f.liaiNone) it.pts = it.pts.filter(p => p !== 'liai');
    }
    memo = { sig, items };
    return items;
  }
  const pointItems = id => corpus().filter(it => it.pts.includes(id) && it.f[id === 'liai' ? 'liai' : id]);

  // ---------- exercises: every one is built from one canon sentence ----------
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const uniq = a => [...new Set(a)];
  function types(it, pt) {
    const f = it.f, out = [];
    if (pt === 'who') { if (f.who?.s != null) out.push('spot', 'gap'); if (f.who?.drop) out.push('why'); }
    if (pt === 'help' && f.help) { out.push('spot', 'why'); if (it.en) out.push('gap'); }
    if (pt === 'liai' && f.liai) { if (f.liai.li.length) out.push('spot', 'why'); out.push('gap'); }
    if (pt === 'da' && f.da) { if (f.da.kind !== 'of') out.push('spot'); out.push('why'); if (it.en) out.push('gap'); }
    if (pt === 'tense' && f.tense) { out.push('spot', 'why'); if (it.en) out.push('gap'); }
    if (pt === 'cmd' && f.cmd) { out.push('spot', 'why'); }
    if (pt === 'asp' && f.asp) { out.push('why'); if (it.en) out.push('gap'); }
    if (pt === 'neg' && f.neg) { out.push('spot', 'why'); if (it.en) out.push('gap'); }
    if (pt === 'ques' && f.ques) { out.push('spot'); if (f.ques.kind === 'ne') out.push('why'); if (it.en && f.ques.kind === 'ğa') out.push('gap'); }
    if (pt === 'kw' && f.kw) { out.push('spot', 'why'); if (it.en) out.push('gap'); }
    if (pt === 'join' && f.join) { out.push('spot', 'why'); if (it.en) out.push('gap'); }
    if (pt === 'pron' && f.pron) { out.push('why'); out.push('gap'); }
    if (pt === 'own' && f.own) { if (f.own.kind === 'fam') out.push('spot'); out.push('why'); }
    if (pt === 'plur' && f.plur) { out.push('spot', 'why'); }
    if (pt === 'cmp' && f.cmp) { out.push('why'); if (it.en) out.push('gap'); }
    if (pt === 'desc' && f.desc) { out.push(f.desc.kind === 'a' ? 'why' : 'spot'); }
    if (mistake(it, pt)) out.push('oops');
    const n = toks(it.jo).length;
    if (it.en && n >= 2 && n <= 7) out.push('order');
    if (it.en && n >= 2 && n <= 6 && !/—/.test(it.jo)) out.push('write');
    return out;
  }
  const WHO = { i: 'I', you: 'you', we: 'we', he: 'he / she', she: 'he / she', it: 'it', they: 'they' };
  const TENSE = { PST: 'past (it happened)', FUT: 'future (it will happen)', WOULD: 'would (unreal or polite)', '': 'now (no ending)' };
  const KWM = { kela: 'what', kulom: 'who', kamas: 'where', kohra: 'when', kalra: 'why', kluhem: 'how', kula: 'whose', kani: 'which' };
  const PRM = { mwa: 'me (stressed)', twa: 'you (stressed)', luwi: 'him / her (stressed)', sa: 'I / me', to: 'you', 'ža': 'he / she', tsa: 'it / them (things)', hi: 'we, including you', ro: 'we, not you', tros: 'you all', dzu: 'they (people)' };
  const OWNM = { my: 'my', your: 'your', 'his/her': 'his / her', 'our.incl': 'our (yours and mine)', 'our.excl': 'our (not yours)', "y'all's": "you all's", their: 'their' };
  const CMPM = { zan: 'more / -er', zam: 'most / -est', can: 'better', cam: 'best', 'ğuwis': 'as … as' };
  const NEGM = { nie: 'not', 'ūwin': 'never', nu: 'none / no', 'nōdzi': 'nowhere' };
  // 🔍 find the mistake: one known slip made on purpose in a canon sentence (or none, half the time)
  function mistake(it, pt) {
    const f = it.f, T = toks(it.jo), L = T.map(low), sw = (a, b) => { const x = T.slice(); [x[a], x[b]] = [x[b], x[a]]; return x; };
    if (pt === 'neg' && f.neg?.w === 'nie' && f.neg.v < T.length && isVerb(L[f.neg.v])) return { T: sw(f.neg.i, f.neg.v), bad: f.neg.v, why: '<b>nie</b> goes right <b>before</b> the verb.' };
    if (pt === 'asp' && f.asp && f.asp.v === f.asp.i + 1) return { T: sw(f.asp.i, f.asp.v), bad: f.asp.v, why: `<b>${L[f.asp.i]}</b> goes right <b>before</b> the verb.` };
    if (pt === 'liai' && f.liai?.li.length) { const i = f.liai.li[0], x = T.slice(); x[i] = T[i].slice(2); return { T: x, bad: i, why: `<b>${L[i - 1]}</b> brings back <b>${L[i][0]}'</b> before a vowel.` }; }
    if (pt === 'who' && f.who?.s != null && f.who.s === T.length - 1 && T.length >= 3 && !/[,:;"“«]/.test(it.jo)) { const x = [T[T.length - 1], ...T.slice(0, -1)]; return { T: x, bad: 0, why: 'The subject goes <b>last</b>.' }; }
    if (pt === 'kw' && f.kw && f.kw.i > 0 && !f.kw.excl && f.kw.w !== 'kani') { const x = T.slice(); x.splice(f.kw.i, 1); x.unshift(T[f.kw.i]); return { T: x, bad: 0, why: 'A k-word stays <b>where the answer goes</b>; nothing moves to the front.' }; }
    if (pt === 'plur' && f.plur?.kind === 'num') { const x = T.slice(); x.splice(f.plur.i, 0, 'ze'); return { T: x, bad: f.plur.i, why: 'A number already says "more than one": <b>no ze</b>.' }; }
    if (pt === 'pron' && f.pron?.str) { const x = T.slice(); x[f.pron.i] = STRESS[f.pron.w]; return { T: x, bad: f.pron.i, why: `After <b>${L[f.pron.i - 1]}</b> the stressed form: <b>${L[f.pron.i - 1]} ${f.pron.w}</b>, not ${L[f.pron.i - 1]} ${STRESS[f.pron.w]}.` }; }
    if (pt === 'own' && f.own?.kind === 'fam' && f.own.root) { const PR = { my: 'mwa', your: 'twa', 'his/her': 'luwi', 'our.incl': 'hi', 'our.excl': 'ro', "y'all's": 'tros', their: 'dzu' }[f.own.tag]; if (!PR) return null;
      const x = T.slice(); x.splice(f.own.i, 1, f.own.root, 'da', PR); return { T: x, bad: f.own.i + 1, why: `Family takes no <i>da</i>: the owner joins on: <b>${T[f.own.i]}</b>.` }; }
    if (pt === 'help' && f.help && tenseOf(L[f.help.i]) && L[f.help.i + 1]) { const tag = tenseOf(L[f.help.i]), id = { PST: 'past', FUT: 'fut', WOULD: 'would', CMD: 'cmd' }[tag];
      const r1 = root(L[f.help.i])?.word?.normalize('NFC'), r2 = root(L[f.help.i + 1])?.word?.normalize('NFC'); if (!r1 || !r2 || !id) return null;
      const x = T.slice(); x[f.help.i] = r1; x[f.help.i + 1] = WL.build(r2, [{ type: 'suffix', id }]).form; return { T: x, bad: f.help.i + 1, why: 'The ending goes on the <b>first</b> verb only; the second stays bare.' }; }
    return null;
  }
  function build(it, pt, type) {
    const T = toks(it.jo), L = T.map(low), f = it.f;
    const q = { it, pt, type, T };
    if (type === 'spot') {
      if (pt === 'who') { q.ask = 'Tap the one <b>doing</b> it.'; q.ans = f.who.s; q.why = `The subject comes last: <b>${T[f.who.s]}</b>.`; }
      if (pt === 'help') { q.ask = 'Tap the <b>helper verb</b>.'; q.ans = f.help.i; q.why = `<b>${T[f.help.i]}</b> comes first and carries the tense; <b>${T[f.help.i + 1]}</b> stays bare.`; }
      if (pt === 'liai') { const i = f.liai.li[0]; q.ask = 'Tap the word with a <b>liaison</b>.'; q.ans = i; q.why = `<b>${L[i - 1]}</b> brings back ${L[i][0]}' before a vowel.`; }
      if (pt === 'da') { q.ask = 'Tap the <b>verb inside the da clause</b>.'; q.ans = f.da.v; q.why = `<b>da ${T[f.da.v]}</b>… starts the clause.`; }
    }
    if (type === 'why') {
      if (pt === 'help') { const right = f.help.does; q.ask = `What does <b>${T[f.help.i]}</b> do here?`; q.mark = f.help.i;
        q.opts = shuffle([right, ...shuffle(uniq(Object.values({ ...HELP, ...HELP_FORM })).filter(x => x !== right)).slice(0, 3)]); q.right = right; }
      if (pt === 'liai') { const i = f.liai.li[0]; q.ask = `Which word brings back the <b>${L[i][0]}'</b>?`; q.mark = i;
        const others = shuffle(uniq(L.filter((t, j) => j !== i - 1 && j !== i && !/'/.test(t)))).slice(0, 3);
        q.opts = shuffle([L[i - 1], ...others]); q.right = L[i - 1]; }
      if (pt === 'da') { const K = { who: 'says which one (who / that…)', that: 'that… (what was said or thought)', of: 'of (whose it is)' };
        q.ask = 'What does <b>da</b> do here?'; q.mark = f.da.i; q.opts = Object.values(K); q.right = K[f.da.kind]; }
      if (pt === 'who') { const right = WHO[f.who.drop]; q.ask = 'Nobody is named. <b>Who</b> is doing it?';
        q.opts = shuffle([right, ...shuffle(uniq(Object.values(WHO)).filter(x => x !== right)).slice(0, 3)]); q.right = right; }
    }
    if (type === 'gap') {
      if (pt === 'liai') {
        const li = f.liai.li.length ? f.liai.li[0] : f.liai.none.find(i => startsC(L[i])) ?? f.liai.none[0];
        const m = L[li].match(/^([dlnmrs])'(.+)$/);
        q.gap = li; q.right = m ? m[1] + "'" : 'no change'; q.show = m ? T[li].slice(2) : T[li];
        q.opts = shuffle([q.right, ...(m ? ['no change'] : []), ...shuffle(SOUNDS.map(x => x + "'").filter(x => x !== q.right))].slice(0, 4));
        if (!q.opts.includes(q.right)) q.opts[0] = q.right; q.opts = shuffle(uniq(q.opts));
        q.why = m ? `<b>${L[li - 1]}</b> → ${m[1]}' before a vowel.` : startsC(L[li]) ? 'No liaison before a silent ç.' : 'No liaison before a consonant.';
      }
      if (pt === 'who') { q.gap = f.who.s; q.right = L[f.who.s]; q.show = '';
        const pool = PRON.includes(q.right) ? PRON.filter(x => x !== 'tsa') : uniq(['baši', 'vuno', 'dzūli', 'sa', 'to', 'ža', 'hi', 'ro', 'dzu']);
        q.opts = shuffle([q.right, ...shuffle(pool.filter(x => x !== q.right)).slice(0, 3)]); q.why = 'The subject goes last.'; }
      if (pt === 'help') { q.gap = f.help.i; q.right = L[f.help.i]; q.show = '';
        const forms = uniq(pointItems('help').map(x => x.f.help.form).filter(x => root(x)?.word !== f.help.root));
        q.opts = shuffle([q.right, ...shuffle(forms).slice(0, 3)]); q.why = `<b>${q.right}</b> = ${f.help.does}.`; }
      if (pt === 'da') { q.gap = f.da.i; q.right = 'da'; q.show = ''; q.opts = shuffle(['da', 'si', 'o', 'an']); q.why = '<b>da</b> + verb = who / that; <i>si</i> = if, <i>o</i> = because, <i>an</i> = when.'; }
    }
    // ---- v2.2.9 points
    const ask3 = (ask, opts, right, mark) => { q.ask = ask; q.opts = shuffle(uniq([right, ...shuffle(uniq(opts).filter(x => x !== right)).slice(0, 3)])); q.right = right; if (mark != null) q.mark = mark; };
    if (pt === 'tense') { const i = f.tense.i, tg = f.tense.tag;
      if (type === 'spot') { q.ask = 'Tap the word that shows <b>when</b>.'; q.ans = i; q.why = `<b>${T[i]}</b>: ${TENSE[tg]}.`; }
      if (type === 'why') ask3(`What does <b>${T[i]}</b> tell you?`, Object.values(TENSE), TENSE[tg], i);
      if (type === 'gap') { const r = root(L[i])?.word?.normalize('NFC') || L[i], forms = uniq([r, ...['past', 'fut', 'would'].map(id => WL.build(r, [{ type: 'suffix', id }]).form)]);
        q.gap = i; q.right = L[i]; q.show = ''; q.opts = shuffle(uniq([L[i], ...forms.filter(x => x !== L[i])]).slice(0, 4)); q.why = `<b>${L[i]}</b>: ${TENSE[tg]}.`; } }
    if (pt === 'cmd') { const K = { do: 'tells you to do it', lets: "let's … / let …", dont: "don't do it" };
      if (type === 'spot') { q.ask = f.cmd.kind === 'lets' ? "Tap the word that makes it <b>let's</b>." : 'Tap the <b>command</b>.'; q.ans = f.cmd.i; q.why = f.cmd.kind === 'lets' ? '<b>šta</b> at the front = let\'s, with a bare verb.' : `<b>-šta</b> on the verb = do it!${f.cmd.kind === 'dont' ? ' <b>nie</b> before it = don\'t.' : ''}`; }
      if (type === 'why') { q.ask = 'What kind of sentence is it?'; q.opts = shuffle(Object.values(K)); q.right = K[f.cmd.kind]; q.mark = f.cmd.i; } }
    if (pt === 'asp') { const K = { ona: 'in the middle of doing it', uce: f.asp.edo ? 'just did it' : 'already done' };
      if (type === 'why') ask3(`What does <b>${T[f.asp.i]}</b> add?`, ['in the middle of doing it', 'already done', 'not', 'again'], K[f.asp.w], f.asp.i);
      if (type === 'gap') { q.gap = f.asp.i; q.right = f.asp.w; q.show = ''; q.opts = shuffle(['ona', 'uce', 'nie', 'ğa']); q.why = `<b>${f.asp.w}</b> = ${K[f.asp.w]}.`; } }
    if (pt === 'neg') { const w = f.neg.w;
      if (type === 'spot') { q.ask = 'Tap the word that makes it <b>not</b>.'; q.ans = f.neg.i; q.why = w === 'nie' ? '<b>nie</b> right before the verb.' : `<b>${w}</b> already means not (${NEGM[w]}): no <i>nie</i>.`; }
      if (type === 'why') ask3(`What does <b>${T[f.neg.i]}</b> mean here?`, Object.values(NEGM), NEGM[w], f.neg.i);
      if (type === 'gap') { q.gap = f.neg.i; q.right = w; q.show = ''; q.opts = shuffle(uniq([w, 'nie', 'ūwin', 'nu', 'wi'])).slice(0, 4); if (!q.opts.includes(w)) q.opts[0] = w; q.opts = shuffle(q.opts); q.why = `<b>${w}</b> = ${NEGM[w]}.`; } }
    if (pt === 'ques') {
      if (type === 'spot') { q.ask = f.ques.kind === 'ğa' ? 'Tap the word that makes it a <b>question</b>.' : 'Tap the word that asks <b>right?</b>'; q.ans = f.ques.i; q.why = f.ques.kind === 'ğa' ? '<b>ğa</b> at the start = a yes/no question.' : '<b>ne?</b> at the end expects a yes.'; }
      if (type === 'why') ask3('What does <b>ne?</b> add?', ['right? (expecting yes)', 'not', 'and', 'what?'], 'right? (expecting yes)', f.ques.i);
      if (type === 'gap') { q.gap = 0; q.right = 'ğa'; q.show = ''; q.opts = shuffle(['ğa', 'ği', 'da', 'šta']); q.why = '<b>ğa</b> starts a yes/no question; <i>ği</i> = from.'; } }
    if (pt === 'kw') { const w = f.kw.w;
      if (type === 'spot') { q.ask = 'Tap the <b>question word</b>.'; q.ans = f.kw.i; q.why = `<b>${w}</b> = ${KWM[w]}${f.kw.excl ? ' (first in an exclamation)' : f.kw.w === 'kani' ? ', before the noun (this/that spot)' : ', in the answer\'s spot'}.`; }
      if (type === 'why') ask3(`What does <b>${T[f.kw.i]}</b> ask?`, Object.values(KWM), KWM[w], f.kw.i);
      if (type === 'gap') { q.gap = f.kw.i; q.right = w; q.show = ''; q.opts = shuffle(uniq([w, ...shuffle(Object.keys(KWM).filter(x => x !== w)).slice(0, 3)])); q.why = `<b>${w}</b> = ${KWM[w]}.`; } }
    if (pt === 'join') { const w = f.join.w, MEAN = ['if', 'because', 'but', 'so', 'when', 'while', 'before', 'after', 'until', 'although'];
      if (type === 'spot') { q.ask = 'Tap the word that <b>joins the two parts</b>.'; q.ans = f.join.i; q.why = `<b>${w}</b> = ${f.join.m} here.`; }
      if (type === 'why') ask3(`What does <b>${T[f.join.i]}</b> mean here?`, MEAN, f.join.m, f.join.i);
      if (type === 'gap') { q.gap = f.join.i; q.right = w; q.show = ''; q.opts = shuffle(uniq([w, ...shuffle(['si', 'o', 'me', 'donk', 'an', 'da', 'afa'].filter(x => x !== w)).slice(0, 3)])); q.why = `<b>${w}</b> = ${f.join.m}.`; } }
    if (pt === 'pron' && f.pron.str) { const w = f.pron.w, p = f.pron.p, why = `After <b>${p}</b> (a small word) I / you / he-she take the stressed form: <b>${w}</b> = ${PRM[w]}.`;
      if (type === 'why') { ask3(`Why <b>${w}</b> and not <b>${STRESS[w]}</b>?`, [`it comes after ${p}`, 'it is the subject', 'it is the object', 'it starts the sentence'], `it comes after ${p}`, f.pron.i); q.why = why; }
      if (type === 'gap') { q.gap = f.pron.i; q.right = w; q.show = ''; q.opts = shuffle(uniq([w, STRESS[w], ...shuffle(Object.keys(STRESS).filter(x => x !== w)).slice(0, 1), ...shuffle(['sa', 'to', 'ža'].filter(x => x !== STRESS[w])).slice(0, 1)])); q.why = why; } }
    else if (pt === 'pron') { const w = f.pron.w;
      if (type === 'why') ask3(`Who is <b>${T[f.pron.i]}</b> here?`, Object.values(PRM), PRM[w], f.pron.i);
      if (type === 'gap') { q.gap = f.pron.i; q.right = w; q.show = ''; q.opts = shuffle(uniq([w, ...shuffle(['hi', 'ro', 'tros', 'dzu', 'sa', 'to'].filter(x => x !== w)).slice(0, 3)])); q.why = `<b>${w}</b> = ${PRM[w]}.`; } }
    if (pt === 'own') {
      if (type === 'spot') { q.ask = 'Tap the word that says <b>whose</b>.'; q.ans = f.own.i; q.why = `<b>${T[f.own.i]}</b>: a family word with the owner joined on (${OWNM[f.own.tag]}).`; }
      if (type === 'why') { if (f.own.kind === 'fam') ask3(`<b>${T[f.own.i]}</b>: whose?`, Object.values(OWNM), OWNM[f.own.tag], f.own.i);
        else ask3(`<b>da ${T[f.own.i]}</b>: whose?`, ['my', 'your', 'his / her', 'its', 'our (yours and mine)', 'our (not yours)', "you all's", 'their'], { mwa: 'my', twa: 'your', luwi: 'his / her', sa: 'my', to: 'your', 'ža': 'his / her', tsa: 'its', hi: 'our (yours and mine)', ro: 'our (not yours)', tros: "you all's", dzu: 'their' }[f.own.w], f.own.i); } }
    if (pt === 'plur') { const K = { ze: 'ze: more than one', num: 'a number (so no ze)', abu: 'abu: children (odd plural)' };
      if (type === 'spot') { q.ask = 'Tap the word that makes it <b>more than one</b>.'; q.ans = f.plur.i; q.why = `<b>${T[f.plur.i]}</b>: ${K[f.plur.kind]}.`; }
      if (type === 'why') { q.ask = `Why is <b>${T[f.plur.i]}</b> there?`; q.opts = shuffle(Object.values(K)); q.right = K[f.plur.kind]; q.mark = f.plur.i; } }
    if (pt === 'cmp') { const w = f.cmp.w;
      if (type === 'why') ask3(`What does <b>${T[f.cmp.i]}</b> mean?`, Object.values(CMPM), CMPM[w], f.cmp.i);
      if (type === 'gap') { q.gap = f.cmp.i; q.right = w; q.show = ''; q.opts = shuffle(uniq([w, ...['zan', 'zam', 'can', 'cam'].filter(x => x !== w)]).slice(0, 4)); q.why = `<b>${w}</b> = ${CMPM[w]}.`; } }
    if (pt === 'desc') {
      if (type === 'spot') { q.ask = 'No "is" here. Tap the <b>describer doing the job of the verb</b>.'; q.ans = f.desc.i; q.why = `<b>${T[f.desc.i]}</b> is the verb: describers need no be-word.`; }
      if (type === 'why') { const K = { where: 'where someone or something is', isa: '"is a…" (what it is)', age: 'how old' }; q.ask = `What is <b>${T[f.desc.i]}</b> doing here?`; q.opts = shuffle(Object.values(K)); q.right = K[f.desc.job]; q.mark = f.desc.i; } }
    if (type === 'oops') { const m = Math.random() < .5 ? mistake(it, pt) : null;
      q.ask = 'Is something wrong? Tap the wrong word, or <b>No mistake</b>.'; q.T = m ? m.T : T; q.bad = m ? m.bad : null; q.right = m ? m.T[m.bad] : 'no mistake';
      q.why = m ? m.why : 'This one is right as it is (canon).'; }
    if (type === 'order') { const LT = T.map(t => WL.analyze(low(t)).best ? low(t) : t); let sh = shuffle(LT); for (let k = 0; k < 6 && sh.join(' ') === LT.join(' '); k++) sh = shuffle(LT); q.tiles = sh; }
    if (type === 'write') q.ask = it.en;
    return q;
  }

  // ---------- spaced practice per point ----------
  const KEY = p => 'wl.grammar.' + p;
  const state = (p = WL.me()) => store.get(KEY(p), null) || { pts: {}, items: {} };
  const save = (p, s) => { s._t = Date.now(); store.set(KEY(p), s); };
  const today = () => WL.day();
  const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return WL.day(d); };
  const daysUntil = d => Math.round((new Date(d + 'T12:00:00') - new Date(today() + 'T12:00:00')) / 864e5);
  const isDue = (x) => !x || !x.due || x.due <= today();
  // how well a point is held: from its interval, recent sessions and time since the last one (0–1)
  function strength(x) {
    if (!x || !x.last) return 0;
    const h = (x.hist || []).slice(-3), acc = h.length ? h.reduce((a, s) => a + s.r, 0) / Math.max(1, h.reduce((a, s) => a + s.n, 0)) : .5;
    const days = (Date.now() - x.last) / 864e5, R = Math.pow(2, -days / Math.max(1, x.ivl || 1));
    return Math.min(1, Math.log2(1 + (x.ivl || 0)) / Math.log2(31)) * .5 + acc * .3 + R * .2;
  }
  // a point opens for a learner once the lesson that teaches it is done; admins (and everyone, before profiles are set up) have them all
  function lessonDone(p, w, l) { const x = (store.get('wl.sheets.' + p, {}) || {})[`${w}-${l}`]; return !!(x && (x.done || x.sent || x.review)) || !!window.ROAD?.lessonDone(p, w, l); }
  function isOpen(id, p = WL.me()) {
    const P = byId[id]; if (!P) return false;
    if (!WL.perm?.active?.() || WL.perm.roleOf(p) === 'admin' || (WL.perm.isAdminDevice() && !WL.perm.previewing())) return true;
    return !!P.taught && lessonDone(p, P.taught[0], P.taught[1]);
  }
  const lockWhy = id => { const t = byId[id]?.taught; return t ? `Opens after Week ${t[0]} · Lesson ${t[1]}` : 'Not in the lessons yet'; };
  function plan(p = WL.me(), only) {
    const s = state(p), pts = (only ? [only] : POINTS.map(x => x.id)).filter(id => isOpen(id, p));
    const due = pts.filter(id => pointItems(id).length && isDue(s.pts[id]));
    const weakest = [...due].sort((a, b) => strength(s.pts[a]) - strength(s.pts[b]))[0];
    return due.map(id => ({ id, n: only ? 6 : id === weakest ? 4 : 3 }));
  }
  const dueCount = (p = WL.me()) => plan(p).reduce((a, x) => a + x.n, 0);
  // pick sentences: missed before first, then never seen, then the oldest; vary the exercise type
  function session(p = WL.me(), only, extra) {
    const s = state(p); let pl = plan(p, only);
    if (!pl.length && extra) pl = (only ? [only] : POINTS.map(x => x.id)).filter(id => isOpen(id, p)).map(id => ({ id, n: only ? 6 : 2 }));
    const out = [];
    for (const { id, n } of pl) {
      const items = pointItems(id), ik = it => id + '|' + it.key;
      const score = it => { const x = s.items[ik(it)]; return !x ? 1 + Math.random() : x.w > x.r ? Math.random() : 2 + (Date.now() - (x.last || 0)) / -1e12 + Math.random() * .5; };
      const pick = items.map(it => ({ it, sc: score(it) })).sort((a, b) => a.sc - b.sc).slice(0, n).map(x => x.it);
      let lastType = '';
      for (const it of pick) {
        const ts = types(it, id); if (!ts.length) continue;
        const own = ts.filter(t => t !== 'order' && t !== 'write'), choice = shuffle(Math.random() < .65 && own.length ? own : ts);
        const t = choice.find(x => x !== lastType) || choice[0]; lastType = t;
        out.push(build(it, id, t));
      }
    }
    // interleave the points so the same rule doesn't come four times in a row
    const groups = POINTS.map(P => out.filter(q => q.pt === P.id)), mixed = [];
    while (groups.some(g => g.length)) for (const g of groups) if (g.length) mixed.push(g.shift());
    return mixed;
  }
  function record(p, q, ok, picked) {
    const s = state(p), k = q.pt + '|' + q.it.key, x = s.items[k] || { r: 0, w: 0 };
    ok ? x.r++ : x.w++; x.last = Date.now(); if (!ok) x.miss = String(picked ?? '').slice(0, 40); s.items[k] = x; save(p, s);
    WL.log(p, 'grammar');
    WL.answer(p, { k: 'g:' + q.pt, m: 'grammar', d: q.type, h: q.type === 'write' ? 'type' : 'pick', ok, a: picked, x: q.type === 'write' || q.type === 'order' ? q.it.jo : q.right ?? q.T[q.ans] });
  }
  // "Count it, I was right" on a typed answer: turn the last miss into a right answer
  function fix(p, q, typed) {
    const s = state(p), x = s.items[q.pt + '|' + q.it.key];
    if (x) { x.w = Math.max(0, x.w - 1); x.r++; delete x.miss; save(p, s); }
    WL.unanswer(p); WL.answer(p, { k: 'g:' + q.pt, m: 'grammar', d: q.type, h: 'type', ok: true, x: q.it.jo, ms: null });
  }
  // end of a session: each point's interval grows when it went well, and comes back tomorrow when it didn't
  function finish(p, results) {
    const s = state(p), out = [];
    for (const P of POINTS) {
      const rs = results.filter(r => r.q.pt === P.id); if (!rs.length) continue;
      const r = rs.filter(x => x.ok).length, n = rs.length, acc = r / n;
      const x = s.pts[P.id] || { ivl: 0, ease: 2.3, r: 0, w: 0, hist: [] };
      if (acc >= .8) x.ivl = x.ivl ? Math.round(Math.max(x.ivl + 1, x.ivl * x.ease)) : 2;
      else if (acc >= .5) x.ivl = Math.max(1, Math.round((x.ivl || 1) * .6));
      else x.ivl = 1;
      x.ease = Math.min(2.8, Math.max(1.3, x.ease + (acc === 1 ? .1 : acc < .5 ? -.2 : 0)));
      x.due = addDays(x.ivl); x.last = Date.now(); x.r += r; x.w += n - r;
      x.hist = [...(x.hist || []), { d: today(), r, n }].slice(-20);
      s.pts[P.id] = x; out.push({ P, r, n, ivl: x.ivl, s: strength(x) });
    }
    save(p, s);
    return out;
  }
  // grammar results for Insights: each point's share right over every session, and the sentences missed most
  function report(p) {
    const s = state(p);
    return POINTS.map(P => { const x = s.pts[P.id]; const n = x ? x.r + x.w : 0;
      return { P, n, acc: n ? x.r / n : null, s: strength(x), due: x?.due || null,
        missed: Object.entries(s.items).filter(([k, v]) => k.startsWith(P.id + '|') && v.w).sort((a, b) => b[1].w - a[1].w).slice(0, 5).map(([k, v]) => ({ jo: k.split('|')[1], ...v })) }; });
  }
  const gloss = t => { const a = WL.analyze(low(t)).best; return a ? WL.glossOf(a) : '?'; };

  window.GRAMMAR = { isOpen, lockWhy, TAUGHT, mistake, POINTS, byId, corpus, pointItems, features, types, build, state, plan, dueCount, session, record, fix, finish, strength, report, daysUntil, isDue, gloss, toks, low, RAPID };
})();
