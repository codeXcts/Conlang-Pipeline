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
  ];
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
    ['fazomka pųwan vuno pa sa', 'Mom gave me bread.', '§2', 'who', 'vuno'], ['plëzošta ūfo pa baši', 'Pour Dad some water.', '§2', 'who'],
    ['bëčinka cānë o baši', '(I) cooked stew for Dad.', '§2', 'who'], ['miroka baši vuno, i hluka ža', 'Mom saw Dad, and she (Mom) laughed.', '§6', 'who'],
    ['hifo ce', '(I) wash myself.', '§2', 'who'], ['miroka ce ža', 'He saw himself.', '§2', 'who', 'ža'], ['kofe ce hi', 'We hug each other.', '§2', 'who', 'hi'],
    ['maği pųwan kulom?', 'Who eats bread?', '§7', 'who', 'kulom'], ['miroka kulom baši?', 'Who did Dad see?', '§11', 'who', 'baši'],
    ['maği pųwan bašito', 'Your dad eats bread.', '§11', 'who', 'bašito'], ['maği hem pųwan hëg bašisa', 'My dad eats good warm bread.', '§11', 'who', 'bašisa'],
    ['miroka bašisa', '(I) saw my dad.', '§11', 'who'], ['durka kųwu ro', 'We all slept.', '§2', 'who', 'ro'], ['dol pųwan fo baši', 'Dad likes bread too.', '§2', 'who', 'baši'],
    ['maği fegu orko baši', 'Even Dad eats meat.', '§2', 'who', 'baši'], ['zan bru baši ği sa', 'Dad is bigger than me.', '§2', 'who', 'baši'],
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
    ['tsuben da mun sa tse ža', 'the person I talk with', '§8', 'da'], ['vil da dzor sa nājol', 'the city where I live', '§8', 'da'],
    ['ane da cohinka to an tsa', 'the year you were born', '§8', 'da'], ['žurne da venka ža an tsa', 'the day he came', '§8', 'da'],
    ['anze da ven baši', '(I) think (that) Dad is coming', '§8', 'da'], ['dëmka da hël', '(I) said (that) (I) was tired', '§8', 'da'],
    ['dëmka vuno da dzūši baši', 'Mom said Dad\'s late', '§2', 'da', 'vuno'], ['anze baši da ven to', 'Dad thinks you\'re coming', '§2', 'da', 'baši'],
    ['dëmšta pa šef da dzūši sa', 'tell the boss (that) I\'m late', '§2', 'da'], ['dëmka dzūli da tsilo hëg pųwan', 'Grandma said the bread was still warm', '§8', 'da', 'dzūli'],
    ['maği pųwan da mōka tsa ža zūti', '(I) eat the bread he made yesterday', '§8', 'da'], ['zūti, mağika pųwan da mōka tsa ža', 'yesterday (I) ate the bread he made', '§8', 'da'],
    ['maği pųwan da mōka tsa baši', '(I) eat the bread (that) Dad made', '§11', 'da'], ['dzom da baši', 'Dad\'s house', '§4', 'da'], ['pųwan da sa', 'my bread', '§4', 'da'],
    ['gātsu da fazomka tsa pa sa, e d\'ōzul da vunoto ža', 'the man who gave it to me was your mom\'s grandfather', '§2', 'da'],
  ].map(([jo, en, sec, pt, s]) => ({ jo, en, src: 'grammar ' + sec, pt, s }));

  // ---------- the rapid tests (canon/stories, 2026-12-01): the Family Language side, one paragraph per turn ----------
  const RAPID = [
    { title: 'Rapid test 1', paras: [
      'Ho, Chilly! Tërče to dzūši. Kluhemka žurne da to?', 'Wi, žaču, cri cenka tadilofra. Hemka žurne da sa; tēne to, o rëşka. Kluhem to?',
      'Hem, tēne to. Me sanble cotso tsa. Dze kela an tadilel?',
      'Ona travaj an antrëpo. Nenturç tsol ze materjo da ze varjete šlode pa Gras, pa da šar mos ze parfen luks dzu. Vamkaši fara ği nuge fi drūfan, i vo miro zan an Frans i n\'an mond.',
      'Moču sanble hem tadil, ze šëmmi o ze parfen. Miroka kela frītil da Frans golų edo? Ğa mun an fransa?',
      'Gučo, zla pa Frans! Dzor sa nājol. Fi drūfan an Rivjera. Nie tsur ği Nisa. Mun lang da monfumo ro, me pafi fo cëgu fransa. Surtu mun nano lang ze dzëne tsuben. Nie moču pafika cëgu fransa ze nihil.',
      'Gučo, dzor to nājol. Rišen! Dze kela ze tsuben an monfumo o žagli? Ğa nājol merkado?',
      'Surtu umtël monfumo ği ze drūfan vël. Rjas tsūųšuç. Dëmkaši fe tsuben da zan cjēlaron tsa tsūųšuç. Omdzë jōva, wir ce ro, u travaj o ze pasjon, o nājol jōva ile unval i n\'unvol. Dze zam fes žagli unbis ro afa tadil an ofra, i dzeda maği zam bru mağila omdzë jōva, i maği mağila zan plun an ofra. Blo abu žāįju tse ze dedza da dzu; kože ğur i baču ze dedza orko fe fube. Šo lurda nuge drūfan, i šo šlem tsa.',
      'Sanble lomtsunon. Gus kela pasjon to omdzë jōva? Ğa bëčin bru mağila šlažeç?',
      'Dur omdzë jōva, o travaj an nųwi edo. Pafi adapte, o l\'a tadil da sa žāįju ği monfumo. Sosjete da travaj sa o tsa, marše tsa rjas ği ze sosjete an monfumo. Zan hirdzo jōva da sa ği travaj an monfumo. Hem. O tudzaši oha afer sa nuge staž an monfumo.',
      'Wa, afer! Hem tsa! Vam oha kela afer to? Hem ratsëm o nuge staž!',
      'Fi fabrik da trete i nenturç. Tudzas tsoltsu aržan i kemtsu zan ze pulcu da monfumo, tse šar nie dza trete ze materjo žëfëş da dzu, me fo nenturç tsa an monfumo, pa da nie pafi tsol tsa tsur froo dzu, i šar šer tsa.',
      'Sanble hem anhimal, o kųwu tsuben da monfumo. Ğa r\'uce gus fašu o tsa?', 'Hūtsu, me ner da trëneši fe tadil i fe gōžëmal pa monfumo.'] },
    { title: 'Rapid test 2', paras: [
      'Ho, Emiley! Plum, o miro to! Gletseka to pa monfumo ije kusaluliva! Anzeka da voši to froo o tadil!',
      'Ho! Ūwin ulvenkaši kusaluliva, pafi sa jōsinsa! Īdul, metsuka vųwajaž da tadil; donk, gletseka sa pa dzom. Ğa r\'uce omto ze jugan? Kuši hi kamas mūju?',
      'Moču nōtsuka boguto sidzer dze zam fes tadil šlažeç. Ner da wīhuši ža an miro to! Mudz omto ze jugan; gūka fe vlamo bītsor ro an nuge ane. Sodorka kusaluliva tsa serdzëço tus sëmen. Mudz komsi ētokaši to tsa, Emiley. Zla miro Sābnākę i sa si pafika tudzasal nihil Lię an nuge ane.',
      'Wa, tēne to, o dōka pa sa! Voši žos bogusa jeço; woži hël bogusa. Mūju, trëneši pųwan hëg i tsufekabra o jōva. Ğa pafikaši trëne fo ze banāta?',
      'Miroka boguto žaču an merkado an plasa. Dōšta pa boguto da tsilo nonme jëmo ëro pa sa o ze nōmar šëmmi da fazomka tsa pa ža o l\'amuli da ža! Nie šar ēto, o vam maği fe pųwan da to! Mos cam pųwan to an kųwu Frans!',
      'Dōši pa bogusa; tōtsol ğirpe bogusa! Te tenle to! Tudzaska dodor vlizir sa ğazasa jēha unval. Ğa ven to pa jōva an dzom da sa mūju?',
      'Abon, a puwofa da to fi Silvia! A kela ane ža edo? Fujom tsa komsi zūti: e dza tru ane ža, i cenka ğur i mun.',
      'A sëžo ane ža edo! Uce edo cenka ekol ža, i amu tsa. Tsëdam ža, me onurç tsūųšuç an dzom! Vam kus uliva ža tse ro mūju. Ğa hem tsa o to?',
      'Gučo! Gus nu fube sa, me amu da vël abu, pa da tudzas dzu. Tudzas mos nultsë ze cjēlar i kultur da monfumo tsa.',
      'Šo hem to tse Silvia! Dëm ōzulsa da venši fēta da kusaluliva afa nano sëmen. Ğa pavo ūtuši o ro an nuge ane? Gus cam hocam to an monfumo!',
      'Edo, šrešta te tenle kulom! Sanble minu da l\'ona mefëm hocam da sa, an ona eğor kųwu tsuben da monfumo. Anze da vo žordu tsa an nuge ane. Tsilo umğulç Martha sidzer trakka ği sen sa tus ane çūlën.',
      'Moču? Trakka to ği sen! Zadza: dzįjusoka hilom kųwu tsuben an plasa! Renunši tsa Martha. Me tsilo šar ūtu to tse l\'abu; nie nōbam dzu. Ğa omųwen ven pa fēta? Nājolši fes mağila.',
      'Anze abu da l\'a Stromae sa an ūtu. Donk, wi, fërši fëral o dzu. Nie ulvenkaši fēta o kųwu unbis, me enųwu, plumka o munka tse to. Pafi gletse pa tadil; mudz metsu jōva. Ğa ven to pa dzom da vunosa o šrëlu?',
      'Wi, šo vamkaši! Miroši to ogo. Momuršta vunoto o sa.'] },
    { title: 'Rapid test 3', paras: [
      'Ho, Paul! Ğa šar mun hi? Rišen sidzer zūti. Dëmka sa tudzaši ğib ze banāta to pa molo, i ūwin venka. Ner da ğutseçka sa to.',
      'Bon, wi. Ētoka to, i ūwin venka to. Gučo nie dëvreka ğib ze nōmar banāta tus tsuben! Gūka ratsëm sa: tsifika Emil i tudzaska sa.',
      'Ner. Fujom zrël sa. Ğirpeka tan sa an debul, i te dzūšika tsa pa wëdi to. Me nie a ēkuz tsa. Dëvreka tsol mesaž sa. Dōšta pa sa: pafi dze kela pa to sa? I tēneši fo Emil.',
      'Hemkaši fe mesaž vëm, me hem to, Nico. Ner to da potsum jōsin an kultur da ro i an monfumo. Šo potsum dzēvosal da to pa sa.',
      'Tēne to, Paul. An udzomį pon, tsolši mesaž; dzirho. Ven jōsin boču, i nie vam da žlenço fujom umtël to tse ğibal vlol. Trëneši ze udzomį banāta pa molo šlažeç, i ogo, bëčinši mağila o to i Emil. Dol maği kela jōsinto an metsu kusaluliva?',
      'Si ğibkaši ze nōmar banāta to šlažeç, vruvukaši bozu da to, bogu. Zan olkle to. Ona anhim fe unbis žënri lubasa i abusa o sa ogo. Donk, ğa vo hi lëdel mūju? Pagareši nano turne to boču.',
      'Nie šo olkle sa! Hem bozu da sa, tēne to. Me wi, mūju, pagareši nano turne sa; kemtsuka tsa to. Žlušta jōsinto ogo. Sanble unbis žënri da anhim dzu tsa. Ğa tsuwes to, u dza pagjer to da nie ner tsa?',
      'Uce ner. Uce dōka Regina pa sa da nie šar ēto ža. Tōtsol pjade puwofa prensesbe da bašibe; šar ğutseç tsa sa. Si miro vunosa u bašisa to jēha, dōšta pa dzu da uce eprun ze gël da vamka dzu tsa ği Lyon. Ona tsos ze gël losan tobas maro wulto, an untan dzu, si nie a ro an dzom.',
      'Gučo! Nie šar slis puwofa nōmar dzumibe! Dōši pa dzu, si miro dzu jēha: ze gël ği Lyon losan tobas maro wulto. Edo, vošta pa dzom i pagjeršta hilom ogo, Paul. Fazomta kofe pa Regina ği vova da Regina, i mūju miroši to pa lëdel.'] },
    { title: 'Rapid test 4', paras: [
      'Rišen! Pųjes to sa. Wëdi merkado i gačin pa komprare pųwan i fe ūfo. Gus fo sak vlol sa, i sanble da dzučonaši tju. Ğa šar fër ğabar fro to pa sa?',
      'Nu šrumbo! Ğuršta nąju nuge ğabar i pasaltso. Ğuršta pablatsa an dzëgun, i miroši untanel. Dzučonaši tju. An gačin da to, untankaši fe rētoran an ğabar i maği tsūųšuç. Nie firo dzučo an nuge gačin; donk hemši to afa maği.',
      'Tēne to, šo tenle to! Hem gëdu sidzer dzučo! Sjamikaši kela rētoran to? Pelda sa, me nie maği fegu. I tsuwes tsūųšuç sa sidzer demande, o nie mun Talo šo ğal tsilo. Ğa tsųwë fe unbis tsëju pa demande?',
      'Moču? Mun Talo to šušo ğal, me nie ner to zogulę. Mun fo fransa zam fes ze dzëne tsuben nëtsu; donk nie murbëšta. Sjami Dzaža Horvo sa, voği ije dzëgun da ğurši to pablatsa nājol. Çašem kųwu engredjan posesër da tsa an monfumo. Donk nie dza mağiši hem mağila, me fo guši okazjon pa hųwagu kusal frūtsu da ro. Žaču metsuka kusaluliva ro; donk šo jas kųwu unbis an nuge cerçowam!',
      'Šo tenle to! Cenka cëgu dza çufër sëmen çūlën. Dzaža Horvo, voği ije dzëgun: urti! Sanble kusal jas hëskoç. Šo vlico sa pa hųwagu tsa. Ğa ner to comį kela mağila nājol serdzëço? Ğa šar tsos sa ğūįwo golų šom dzučo, u pafi demande sa boču? A Lucas fašu da sa. A kela fašu da to?',
      'Plum, o wir to! A Halak fašu da sa. Wa, çufër sëmen! Vam cëgu Talo to kalra? A fi drūfan monfumo, i cotso pa eprun nājol. Donk nie orko lučo ven zam fes ze tsuben an Frans pa monfumo. I cëgu i mun fransa zam fes ze tsuben da monfumo; donk surtu nie pafi cëgu Talo ze abumç tsuben. Ğuršta! Trëneši to nājol. Lučo mos zam šlode kųwu unbis ro, o mos ebi pretso unbis ği žāįju moču. Nie dzeda comį zan jëmo ëro fe kanbe pa to, i gus fo tasa tsa.',
      'Plum fo, Halak! Tēne to sidzer ğur ğōko tse sa. Šo gansom to! Ğiderka dzūlisa an gačin vël nëtsu, i dzeda ūtuka klōča an Talo pa sa an fika sa. Dza zadza çufër lilše sa, donk vamka cëgu ze abumç, i kože rišoço ğiderka dzūlisa ği kamas. Jëmo ëro, šo hem pretso! Ğa tsųwë biblijotek u fe tsuben an monfumo da šar rëş sa ža sidzer ze olkle fašu da jōsin? Ğa cen dzučo? Anze da fe zunzu traka losan lase da sa.',
      'Wi, anze da fo traka fe zunzu losan lase da sa. Ğuršta vëm! A biblijotek vël, an abumç pjorku da merkado. Šo bru batiman: cotso nie miro tsa. Nie ner sa šar rëş to kamas. A kela fašu da jōsin da dzūlito? Šar rëş ze tsuben sa o to, si nuzoši to an monfumo nano žurne.',
      'E Marchetti fašu da jōsin da dzūlisa. E Livia fašu da dzūlisa. Farka dzūlisa ği nuge gačin, kože dzago kem ane çūlën. Nuzo sa an otel maro are tru nųwi. Donk klubi, polšta mesaž nājol, si lir fe unbis to. Šrešta! Uce eprun hi nëtsu! Šo tēne to sidzer kųwu unbis, Halak! Ğa šar komprare fe kafe u fe čacela sa o to?',
      'Ë, nie zadza tsa. A dza tru kem sëžo ane sa, donk cohinka sa šo dzūši. Rëşši ze tsuben; si žos fe unbis, venši wëdi to. Hem sa; tēne to. E pagaman dzanča konversasjon da to. Žlušta mağila, i nuzošta cro!',
      'Tēne to, Halak; šo potsum pa sa. Žlušta žurne! Fosum da pavo wir hi ije vo froo sa. Adzer!'] },
  ];

  // ---------- reading a sentence ----------
  const LIAISON = { a: 'd', e: 'd', 'ğa': 'r', i: 'n', u: 'm', da: 'l', ze: 'l', o: 'l', pa: 'l', 'ği': 's', tse: 'l' };
  const SOUNDS = ['d', 'r', 'n', 'm', 'l', 's'];
  const PRON = ['sa', 'to', 'ža', 'tsa', 'hi', 'ro', 'tros', 'dzu'];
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
      for (const p of ['liai', 'help', 'da', 'who']) if (it.f[p] && !it.pts.includes(p)) it.pts.push(p);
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
    const n = toks(it.jo).length;
    if (it.en && n >= 2 && n <= 7) out.push('order');
    if (it.en && n >= 2 && n <= 6 && !/—/.test(it.jo)) out.push('write');
    return out;
  }
  const WHO = { i: 'I', you: 'you', we: 'we', he: 'he / she', she: 'he / she', it: 'it', they: 'they' };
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
  function plan(p = WL.me(), only) {
    const s = state(p), pts = only ? [only] : POINTS.map(x => x.id);
    const due = pts.filter(id => pointItems(id).length && isDue(s.pts[id]));
    const weakest = [...due].sort((a, b) => strength(s.pts[a]) - strength(s.pts[b]))[0];
    return due.map(id => ({ id, n: only ? 6 : id === weakest ? 4 : 3 }));
  }
  const dueCount = (p = WL.me()) => plan(p).reduce((a, x) => a + x.n, 0);
  // pick sentences: missed before first, then never seen, then the oldest; vary the exercise type
  function session(p = WL.me(), only, extra) {
    const s = state(p); let pl = plan(p, only);
    if (!pl.length && extra) pl = (only ? [only] : POINTS.map(x => x.id)).map(id => ({ id, n: only ? 6 : 2 }));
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

  window.GRAMMAR = { POINTS, byId, corpus, pointItems, features, types, build, state, plan, dueCount, session, record, fix, finish, strength, report, daysUntil, isDue, gloss, toks, low, RAPID };
})();
