/* Stories for the Reader (and the Listen quiz).
 * BUILTIN holds copies of canon/stories/*.md (Yosami: canon 2026-12-01, Family Language and English halves). parseStory() reads any story file:
 * "## section" headings, tables with Jotsom / English (and optional Who) columns,
 * and bullet lines like "- *jotsom* = english". Plain text works too: one line each,
 * English optional after " = " or a tab.
 */
(function () {
  'use strict';
  const BUILTIN = [
    { id: 'cami', md: "# Čāmi (The odd one out)\n\n| | Jotsom | English |\n|---|---|---|\n| 1 | *An žinuliva, zla kųwu tsuben da Madzeria pacolo an unval.* | At olive time, everyone in Madzeria went up the slope in the morning. |\n| 2 | *Kuska ze jugan i ze žloro, i ğibka ze banāta pa guwunes.* | (They) picked green olives and black olives, and carried the baskets to the press. |\n| 3 | *An jōva, zla kųwu jōsin pa jōvaso.* | At the pause, every family went to its pause place. |\n| 4 | *Me nuzoka tus olkle gātsu šlažeç maro tësnurētanka.* | But one old man stayed by himself beside the terrace wall. |\n| 5 | *E hrōmu ža. Nerka ža nu tsuben.* | He was a stranger. Nobody knew him. |\n| 6 | *Ohaka banāta da luwi, i cenka maği pųwan.* | (He) opened his basket and started to eat bread. |\n| 7 | *Miroka ža fi dzumibe, Mira.* | A little girl, Mira, saw him. |\n| 8 | *Ğolka pa luwi, i dëmka: \"Nie jōžešta! Venšta, wonšešta jōva tse ro!\"* | (She) ran to him and said: \"Don't eat alone! Come, share the pause with us!\" |\n| 9 | *Zemčika gātsu. \"Hël, i tsur jōvaso da tros,\" dëmka ža.* | The man smiled. \"(I'm) tired, and your pause place is far,\" he said. |\n| 10 | *\"Nie tsur! A d'an romocolo. Šta vo hi,\" dëmka Mira, i fazomka ğures pa luwi.* | \"(It's) not far! (It's) at the foot of the hill. Let's go,\" said Mira, and (she) handed him a walking stick. |\n| 11 | *Ğurka nano dzu pawadzu, pa jōvaso.* | The two of them walked down the slope, to the pause place. |\n| 12 | *Nājolka cānë, pųwan hëg i hol losan tobas.* | There was stew, warm bread and oil on the table. |\n| 13 | *Dëmka dzūli: \"Unur! Tsošta, mağišta!\"* | Grandma said: \"Welcome! Sit, eat!\" |\n| 14 | *Mağika kųwu dzu ğōko, i hluka. Šo jōvanaka ronği.* | They all ate together, and laughed. The pause meal was full of that warm, everyone's-here feeling. |\n| 15 | *Afa ronği, dëmka gātsu: \"Zūti, e čāmi sa. Jēha, wonše jōva tse tros.\"* | After the meal, the man said: \"Yesterday, I was the odd one out. Today, (I) share the pause with you.\" |\n| 16 | *\"Venšta fo mūju,\" dëmka dzūli. \"Tsilo nājol fes uliva!\"* | \"Come tomorrow too,\" said Grandma. \"There are still lots of olives!\" |\n| 17 | *I an rēnu da l'udzomį žurne, dëmka kųwu dzu pa luwi: \"Miroto!\"* | And at the first meeting of the next day, they all said to him: \"Miroto!\" |\n" },
    { id: 'four-scenes', md: "# Four scenes\n\n## 1. At the pause (home speech)\n\n| Who | Jotsom | English |\n|---|---|---|\n| Vuno | *Abu, venšta maği! Omto mağila.* | Kids, come eat! The meal's ready. |\n| Ğadi | *Hūtsu! Ona blo.* | Not yet! (I'm) playing. |\n| Vuno | *Edo, klubi. Duwisoši cānë.* | Now, please. The stew will get cold. |\n| Baši | *Ğa hifoka ze cimu?* | Washed (your) hands? |\n| Ğadi | *Wi, hifoka tsa.* | Yes, (I) washed them. |\n| Baši | *Ale, tsošta!* | Come on, sit down! |\n| Vuno | *Fazomšta pųwan pa mwa, klubi.* | Pass me the bread, please. |\n| Ğaza | *Nie dol miva sa. Vamkaši fegu.* | I don't like beans. (I)'d like meat. |\n| Baši | *Pafikaši lučo tsa. Mōka tsa dzūli o twa.* | (You) should try it. Grandma made it for you. |\n| Ğaza | *…Wa, frūtsu!* | …Wow, (it's) delicious! |\n| Vuno | *Dëmka tsa sa, ne?* | I said so, didn't I? |\n| Ğadi | *Zan, klubi!* | More, please! |\n| Baši | *Uce mağika te fes to!* | You've already eaten too much! |\n| Baši | *Si metsu ze horvo to, nājolši gato.* | If you finish (your) vegetables, there'll be cake. |\n| Vuno | *Dëm dzūli da venši ža mūju.* | Grandma says she's coming tomorrow. |\n\n## 2. Phone call to the clinic (outside speech)\n\n| Who | Jotsom | English |\n|---|---|---|\n| A | *Aloę? Klinik da Madzeria.* | Hello? Madzeria clinic. |\n| B | *Bonžur. Vamkaši randevu tse medsen, silvuple.* | Hello. (I)'d like an appointment with the doctor, please. |\n| A | *Vam ven to kohra?* | When do you want to come? |\n| B | *Lendi, si posibl.* | Monday, if possible. |\n| A | *Nie posibl lendi. Nājol gačin mardi an nam ër i du.* | Monday's not possible. There's a slot Tuesday at half past nine. |\n| B | *Hem.* | OK. |\n| A | *Kla ce kela to?* | What's your name? |\n| B | *Kla ce Mira.* | My name is Mira. |\n| A | *Ğa šar çafi tsa to?* | Could you repeat that? |\n| B | *Mira.* | Mira. |\n| A | *Mersi. Pa mardi!* | Thank you. See you Tuesday! |\n| B | *Orëvųwar!* | Goodbye! |\n\n## 3. Grandpa's story\n\n- *An dzëneka sa, dzorka jōsinro an fi dzom maro ze rētanka.* = When I was young, our family lived in a small house beside the terraces.\n- *Kųwu unval, zla kus ze l'uliva bašisa, orko si dzučoka.* = Every morning my dad went to pick olives, even when it rained.\n- *Pon, nājolka nu pųwan an dzom.* = Once, there was no bread in the house.\n- *Dëmka vunosa: \"Si gūka fe grazra hi, mōkaši pųwan sa.\"* = My mom said: \"If we had some flour, I'd make bread.\"\n- *Donk zla sa pa dzom da vezin, i rëşka fe grazra.* = So I went to the neighbor's house and asked for some flour.\n- *Gātsu da fazomka tsa pa mwa, e d'ōzul da vunoto ža.* = The man who gave it to me was your mom's grandfather.\n- *Mağika pųwan hëg kųwu ro an nōmar ofra, i ūwin ğirpeka tsa sa.* = We all ate warm bread that evening, and I never forgot it.\n\n## 4. Kids' argument\n\n| Who | Jotsom | English |\n|---|---|---|\n| A | *A nuge žųwe da mwa!* | This toy is mine! |\n| B | *Nie! Fazomka tsa vuno pa mwa.* | No! Mom gave it to me. |\n| A | *Ril! Kabiçka tsa to!* | Wrong! You stole it! |\n| B | *Nie kabiçka! Šta tur hi.* | (I) didn't! Let's take turns. |\n| A | *Boču sa!* | Me first! |\n| B | *Tōtsol boču to. Nie onsur tsa!* | You're always first. It's not fair! |\n| Vuno | *Šomšta, nano tros! Si nie šar wonše tsa tros, ğëforši tsa sa.* | Stop, you two! If you can't share it, I'll take it. |\n| A | *Me cenka ža!* | But he started it! |\n| Vuno | *Nie nōbam cenka kulom. Dëmšta rišen pa boguto.* | (I) don't care who started. Say sorry to your brother. |\n| B | *Rišen…* | Sorry… |\n| A | *Fo mwa.* | Me too. |\n| Vuno | *Hem. Edo çafošta, vo fara hi.* | Good. Now get dressed, we're about to go out. |\n" },
    { id: 'yosami', md: "# Yosami\n\nDoca pųwan vuno an magazen an nųwi. Fara ği dzom an dzimjos, i gletse an lorono.\n\nAn dur gātsube, nie a vuno nājol. An tërče gātsube, dur vuno. Wënmu vuno gātsube.\n\nAn tus ofra, ğëforka papje gātsube, i cluka letr tse stilo.\n\n\"Vuno, wënmu to. Vam tërče an nųwi, me nie šar. Pëbas. An gletse to, kofešta sa.\"\n\nPolka letr losan tanwë da vuno, i durka.\n\nGletseka vuno an lorono. Hëlka, me žoska letr i sërka tsa. Dzënka tsūųšuç.\n\nZla pa durel da gātsube. Ona durka gātsube. Kofeka ža vuno ëbja. Nie tërče gātsube, me zemčika.\n\nĞëforka papje vuno, i cluka.\n\n\"Gātsube, kofeka to. Orko an dur to, amu to (tërče tse twa). Orko an nie a sa nājol, amu to (tërče tse twa). Tōtsol.\"\n\nPolka letr losan roği da gātsube.\n\nEdo, žos ze letr gātsube kųwu unval, i žos tsa vuno kųwu lorono, dza edo.\n\nAn tus unval, onumka lun losan papje gātsube, i polka tsa losan tanwë da vuno. An lorono, žoska papje vuno. Sunçoka tsa losan tësnu da magazen.\n\nEdo, an nųwi, tōtsol šre lun da l'a losan tësnu vuno, i n'anze sidzer gātsube.\n\nFiro tadil da luwi, me nie mursa nųwi.\n\n---\n\nMother bakes bread at the shop at night. At dusk she goes out from the house, and at dawn she comes back.\n\nWhen the boy is sleeping, mother isn't there. When the boy is awake, mother is sleeping. The boy misses mother.\n\nOne evening the boy took paper and wrote a letter with a pen.\n\n\"Mother, I miss you. At night I want to be awake, but I can't. I'm sleepy. When you come back, hug me.\"\n\nHe put the letter on mother's pillow and slept.\n\nAt dawn mother came back. She was tired, but she found the letter and read it. She cried a little.\n\nShe went to the boy's room. The boy was sleeping. Mother hugged him quietly. The boy wasn't awake, but he smiled.\n\nMother took paper and wrote.\n\n\"Little boy, I hugged you. Even when you sleep, I love you (I'm awake with you). Even when I'm not there, I love you (I'm awake with you). Always.\"\n\nShe put the letter on the boy's bed.\n\nNow the boy finds letters every morning, and mother finds them every dawn, for now.\n\nOne morning the boy drew the moon on paper and put it on mother's pillow. At dawn mother found the paper. She hung it on the wall at the shop.\n\nNow at night mother always looks at the moon on the wall and thinks about the boy.\n\nHer work is long, but the night isn't lonely.\n" },
  ];
  const unstar = s => s.replace(/\*\*?/g, '').trim();
  const META = /^(owner|last updated|status|saved on|shows|upstream|written by|note)s?\b/i;

  function parseStory(text, name) {
    const title = unstar((text.match(/^#\s+(.+)$/m) || [])[1] || name || 'Untitled');
    const lines = []; let section = '', cols = null, structured = false;
    for (const raw of text.split(/\r?\n/)) {
      const l = raw.trim();
      if (!l) continue;
      let m;
      if ((m = l.match(/^##\s+(.+)$/))) {
        if (/^(notes?|changelog)\b/i.test(m[1])) break;      // stop at notes / changelog
        section = unstar(m[1]).replace(/^\d+\.\s*/, ''); cols = null; continue;
      }
      if (l.startsWith('#')) continue;
      if (l.startsWith('|')) {
        const cells = l.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
        if (cells.every(c => /^:?-*:?$/.test(c))) continue;  // |---|---|
        const low = cells.map(c => c.toLowerCase());
        const jo = low.findIndex(c => /jotsom|conlang|family language/.test(c));
        if (jo >= 0 || (!cols && low.some(c => /english/.test(c)))) {
          cols = { jo: jo >= 0 ? jo : 1, en: low.findIndex(c => /english|meaning|translation/.test(c)), who: low.findIndex(c => c === 'who' || c === 'speaker') };
          continue;
        }
        const c = cols || (cells.length >= 3 ? { jo: 1, en: 2, who: -1 } : { jo: 0, en: 1, who: -1 });
        const j = unstar(cells[c.jo] || '');
        if (!j) continue;
        lines.push({ jo: j, en: c.en >= 0 ? unstar(cells[c.en] || '') : '', who: c.who >= 0 ? unstar(cells[c.who] || '') : '', section });
        structured = true; continue;
      }
      if ((m = l.match(/^[-*•]\s+(.+?)\s+=\s+(.+)$/))) { lines.push({ jo: unstar(m[1]), en: unstar(m[2]), who: '', section }); structured = true; continue; }
    }
    // plain text in two halves: the story, a line of dashes, then the English, paragraph by paragraph
    if (!structured) {
      const all = text.split(/\r?\n/), cut = all.findIndex(l => /^\s*[-=_*—]{3,}\s*$/.test(l));
      if (cut > 0) {
        const paras = ls => ls.map(l => l.trim()).filter(l => l && !l.startsWith('#') && !META.test(l));
        let jo = paras(all.slice(0, cut)), en = paras(all.slice(cut + 1)), ttl = null;
        // a short first line with no English to match is the title
        if (jo.length === en.length + 1 && jo[0].split(/\s+/).length <= 6 && !/[.!?]$/.test(jo[0])) ttl = jo.shift();
        if (en.length && jo.length === en.length)
          return { title: (text.match(/^#\s+(.+)$/m) ? title : ttl ? unstar(ttl) : title.replace(/\.(txt|md)$/i, '')), lines: jo.map((j, i) => ({ jo: unstar(j), en: unstar(en[i]), who: '', section: '' })) };
        // the halves don't line up: keep the story, leave the English out
        if (en.length) return { title: ttl ? unstar(ttl) : title.replace(/\.(txt|md)$/i, ''), lines: jo.map(j => ({ jo: unstar(j), en: '', who: '', section: '' })) };
      }
    }
    if (!structured) {
      section = '';
      for (const raw of text.split(/\r?\n/)) {
        const l = raw.trim();
        if (!l || l.startsWith('#') || META.test(l)) continue;
        const [jo, en] = l.split(/\s+=\s+|\t/);
        lines.push({ jo: unstar(jo), en: unstar(en || ''), who: '', section });
      }
    }
    return { title, lines };
  }
  const builtins = () => BUILTIN.map(b => ({ ...parseStory(b.md), id: b.id, builtin: true }));
  window.STORIES = { parseStory, builtins };
})();
