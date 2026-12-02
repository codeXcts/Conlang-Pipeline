/* What's new: patch notes grouped by day (newest first). Shown in ⚙️ Settings → What's new.
 * Each update adds its lines to today's entry (or starts a new day at the top). */
window.CHANGELOG = [
  {
    day: '2026-12-01', version: 'v29',
    groups: [
      ['▶ Daily mix', [
        '🏠 Home has a Daily mix: Cards (due cards and missed words, up to 20), then 5 of this week\'s phrases, then a 10-word quiz. One tap starts it; each step ends with “Next in your mix”.',
      ]],
      ['👪 Family goal', [
        'A shared ring for the whole family each week, kids included: on Home, 👪 Family and 🎈 Kids. Grown-ups can change the goal on the Family page. Practice counts; recordings don\'t.',
      ]],
      ['📝 Lesson sheets', [
        'When a sheet comes back graded, the words in the ❌ questions go into your 📌 practise pile, so they come first in Cards (and a matching lesson phrase comes first in Phrases).',
      ]],
      ['💾 Backups', [
        'With sync on, each phone backs itself up once a week to your private sync repo (the newest 4 are kept). Back up now or restore from ⚙️ Settings → Backup. The backup reminder on Home only shows when sync is off.',
      ]],
      ['✨ Easier to use', [
        '🏠 Home is the first tab: Home · Lessons · Cards · Quiz · More. 🔎 Lookup is in ☰ More and on Home.',
        'Every button, chip, menu and checkbox is now at least 44 px tall, so they\'re easier to tap.',
        'No text smaller than 12 px: bigger tab labels, ring numbers and small notes.',
        'Lookup has a one-line title; importing a word list is in ⚙️ Settings → Word list.',
        '👪 Family: the long explanation is folded under ⓘ How this works.',
      ]],
      ['🎙 Recording', [
        'Each new recording (a word or a story line) counts 1 toward your 🎯 rings. It doesn\'t keep a streak or count in the family race or family totals.',
        'New 🎙 Record words (☰ More → Grown-ups): one word at a time with its meaning and pronunciation. Tap, say it, tap again, and it moves on. This week\'s lesson words first, then all lessons, then every word; it only shows the ones not recorded yet, so you can stop any time.',
        'Recordings are about a quarter of the size now (clear for speech), and the mic stays ready between words.',
        'With sync on, recordings are shared with the family automatically, in batches, through the private sync repo. No voice pack to upload. Re-recording a word replaces it everywhere.',
        '📖 Read: while recording a story, the next line comes up by itself after each one.',
      ]],
      ['✏️ Spelling', [
        'Early morning is now mūči (was mūci): goodnight is anmūči and quiet-time is mūčina, in the phrases and the built-in lessons. The word list update brings it everywhere else.',
      ]],
    ],
  },
  {
    day: '2026-11-30', version: 'v24',
    groups: [
      ['📖 Read', [
        'Fixed: a plain-text story with the English after a line of dashes (----------) now pairs each paragraph with its English, and a short first line becomes the title. Before, the English was read as story lines, so its words showed as "not in the word list".',
      ]],
      ['🛡️ Safer deleting', [
        'Deleting a person or kids player, clearing stickers, removing a synced device or replacing a phone from a backup now asks for the 🔑 secret answer (the times table if none is set). Changing or removing the secret answer needs the old one.',
        '🗑️ Recently deleted (Settings → People): bring a deleted person or player back, with their progress, for 30 days. Works from any synced phone.',
      ]],
      ['📝 Lesson sheets', [
        '🔁 Redo the wrong ones: after grading, redo only the ❌ questions; the right ones stay right. Every graded try is kept.',
        'No signal? Tap Send anyway: it waits (⏳) and sends by itself when the phone is back online.',
        'A red number on the Lessons tab: sheets waiting for you to grade, and your sheets that just got graded.',
        '👪 Family shows each person\'s sheet scores, week by week, with their tries.',
      ]],
      ['✨ Smaller things', [
        'Fixed: tapping a button right after typing could miss (the tab bar popped up under your finger).',
        '🏠 Home reminds you once a week to save a backup.',
      ]],
      ['🔑 Grown-up lock', [
        'Settings → 🔑 Secret answer: type your secret number in the times-table box to unlock every grown-up page until the app is closed. It syncs to every family phone.',
        '☰ More → 🔒 Lock grown-up pages locks it again early.',
        'Fixed: on kids-only devices the 🔒 Grown-ups tab and "Back to kids mode" now work.',
      ]],
      ['🔄 Sync', [
        'Settings → Sync: a 🗑️ button removes an old device (like a deleted Home Screen app). Its practice history moves onto this device first, so streaks stay the same.',
      ]],
      ['🏠 Home', [
        'New 🏠 Home start page: your ring and streak, the next lesson sheet to do, sheets waiting for you to grade, the word of the day and quick links. Also in ☰ More.',
        'The Home Screen app now always opens on 🏠 Home (kids-only devices still open on 🎈 Kids). Delete the old Home Screen icon and add it again once.',
      ]],
      ['📝 Grading', [
        'This week\'s lesson sheets open on their day (Lesson 1 Monday, 2 Wednesday, 3 Friday), or earlier once the sheet before is sent. Earlier weeks are always open.',
        'New 📝 Grading in ☰ More → Grown-ups: everyone\'s sent lesson sheets, grouped by person, waiting ones first.',
        'Anyone can grade anyone else\'s sheet from their own profile; your own sheets wait for someone else.',
      ]],
      ['📝 Lesson sheets', [
        'Each lesson has a "Do the exercises" sheet: the PDF\'s exercises to fill in on the phone, with a row of special letters under the box you\'re typing in.',
        'Put-in-order exercises use word tiles; "ona or uce?" style ones are a tap; read-aloud ones let you record yourself.',
        '✅ Check my answers marks each one against the PDF\'s answer key: ✅ right, 🟡 almost (only special letters or capitals), ❔ for a grown-up to check.',
        '📬 Send it to be graded (with sync on): someone else opens it in 📝 Grading, listen to the recordings, tick ✅/❌, add notes and send it back.',
        'Without sync: save the sheet as a file and send it; a grown-up opens it from the same 📬 page.',
        'Sheet answers count as practice for streaks and rings.',
      ]],
      ['🎈 Kids', [
        '3 new games: 🍽️ Feed me! (your animal shows the food it wants and you feed it), 🎨 Paint it! (paint the picture the color the word says) and 🤔 Wi or nie? (does the word match the picture?).',
      ]],
      ['🧭 Layout', [
        'New bottom bar: Lookup, Lessons, Cards, Quiz and ☰ More (Read, Phrases, Forms, Build, Gloss, Family, Kids, Insights, Settings).',
        'The bar hides while you type.',
        '☀️/🌙 Light or dark switch and 4 text sizes in Settings (per device).',
        'Settings shows the app version, whether this device has it offline, and when the word list last loaded.',
        'This What\'s new list.',
      ]],
      ['📘 Lessons', [
        'New Lessons tab: this week\'s goal, "by Sunday you can…" checklist, the three lessons and the kids box, from lessons.txt.',
        'Study the week\'s words in Cards or type its phrases in the Quiz; this week\'s words come first in Cards.',
        'Grown-ups pick "this week" in Settings; it syncs to every device. Insights shows progress on this week\'s words.',
      ]],
      ['🔎 Lookup, Forms & Cards', [
        '📐 Forms tab and a 📐 button in Lookup: every form of a word (past, future, would, command, my/your/their…) built from the grammar rules.',
        '🃏 on any word (Lookup, word panel, Build, Forms) puts it first in your next Cards; built forms become your own cards.',
        '🃏 My cards list in Cards, ↩ Undo for the last rating.',
        'Phrase of the day and your last 10 searches on Lookup.',
      ]],
      ['🔤 Quiz', [
        '🔧 Endings drills: tenses, family endings and word-building, weighted to the tricky ones.',
        'Lesson phrases join the phrase typing.',
        'Every round ends with "🃏 Add all to my Cards" for what you missed.',
      ]],
      ['🎯 Goals & streaks', [
        'Daily + weekly goal rings for everyone; grown-ups set their own, kids have fixed goals (15 a day, 75 a week).',
        '🧊 Streak freezes: every 7 days practised earns one (up to 2); a missed day uses it.',
        'Reading stories no longer counts toward streaks.',
        '📅 Weekly family recap on the Family page with a copy button, plus monthly totals.',
      ]],
      ['🎈 Kids', [
        'New games: ✏️ Spell it, 🎈 Balloon pop and 🔠 First letter.',
        '🏆 15 badges with a trophy shelf, and a 🏆 Family race to see who practised most this week.',
        '🎨 My page: kids pick their own animal, color and pattern for their Kids home.',
        'Kids-only mode for a kid\'s device; 🔒 Grown-ups unlocks for 15 minutes.',
        'Memory now records words, and Insights shows each kid\'s games, stickers and badges.',
      ]],
      ['👪 People & sync', [
        '"Who\'s using this device?" asked once per device, so nobody is stuck as "Me"; old "Me" progress moves to the chosen name.',
        'Grown-ups can pick their own emoji.',
        '"Update ready" banner when a new version is uploaded.',
        '⚙️ Settings hub: people, kids, sync, backup, pictures, word list and app in one place.',
      ]],
    ],
  },
  {
    day: 'Earlier', version: '',
    groups: [
      ['🧱 The first versions', [
        'Offline word Lookup with import, search and stars.',
        'Cards (spaced repetition), Quiz with word and ✍️ phrase typing, 👂 Listen, Gloss, Build, Phrases and Read.',
        '🎈 Kids word games with pictures, sounds and stickers.',
        'Family sync through the private GitHub repo, the 👪 Family page and streaks.',
        '🔒 Insights for planning lessons, practice pile, voice recordings and your own pictures.',
      ]],
    ],
  },
];
