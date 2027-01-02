/* Offline support. Pages and scripts: shown from the phone's copy right away, refreshed in the
 * background (so an update you upload shows up on the next open). Word list, sentences, picture and
 * voice packs: fetched fresh when online, the saved copy is used when offline.
 * Bump VERSION if you ever want to force every phone to drop its old copy.
 */
const VERSION = 'family-language-v2.9.6';
const SHELL = [
  './', 'home.html', 'index.html', 'lessons.html', 'forms.html', 'flashcards.html', 'quiz.html', 'glosser.html', 'builder.html', 'phrasebook.html', 'reader.html', 'games.html', 'kids.css', 'kidlook.js',
  'core.js', 'core.css', 'phrases.js', 'sentences.js', 'stories.js', 'lessons.js', 'changelog.js', 'pictures.js', 'audio.js', 'sync.js',
  'progress.html', 'talpals.html', 'conquest.html', 'conquest.js', 'alphabet.html', 'alphabet.js', 'insights.html', 'settings.html', 'sheet.html', 'sheets.js', 'sheets.css', 'grading.html', 'record.html', 'learn.html', 'talk.html', 'manage.html', 'shell.css', 'shell.js', 'art.js', 'board.js', 'roadmap.js', 'course.js', 'study.js', 'study.css', 'pile.html', 'workshop.html', 'storywords.html', 'reports.html', 'family.js', 'v2.css', 'grammar.js', 'grammar.html', 'talogram.js', 'grammar.md', 'check.js', 'check.html', 'themes.css', 'look.js', 'new.html', 'lesson.html', 'poppins-500.woff', 'poppins-700.woff', 'lora.ttf', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png',
  'wordlist.txt', 'sentences.txt', 'lessons.txt', 'pictures.json', 'audio.json',
];
const SIDE = 'talo-side';   // side files with their own cache, fetched fresh when online, so uploading them never asks for an app update
const SIDEF = /\/(pals\.js|pals\.html|testing\.html|kids\.txt|town\.html|town\.js|townart\.js|townread\.js|voice\.js|voicelab\.html)$/;   // v2.9.2: + the living town (test build)
//   // v2.3.6: pals.js = the pals (new packs upload alone) · v2.3.7: testing.html = the 🧪 Testing page (pals.html forwards to it)
const DATA = /\/(wordlist\.txt|words\.json|sentences\.txt|lessons\.txt|pictures\.json|audio\.json)$/;

self.addEventListener('install', e => {
  // add one by one so a file you haven't uploaded doesn't stop the rest from caching
  e.waitUntil(Promise.all([caches.open(VERSION).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))),
    caches.open(SIDE).then(c => Promise.all(['pals.js', 'kids.txt', 'testing.html', 'town.html', 'town.js', 'townart.js', 'townread.js'].map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))]));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== SIDE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const key = url.origin + url.pathname;                 // ignore ?t=… on glosser links
  if (SIDEF.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: 'no-store' }).then(r => { if (r.ok) caches.open(SIDE).then(c => c.put(key, r.clone())); return r; })
      .catch(() => caches.open(SIDE).then(c => c.match(key)).then(r => r || new Response('Offline and not saved yet', { status: 503 }))));
    return;
  }
  if (DATA.test(url.pathname)) {
    e.respondWith(fetch(req).then(r => { if (r.ok) caches.open(VERSION).then(c => c.put(key, r.clone())); return r; })
      .catch(() => caches.match(key).then(r => r || new Response('', { status: 404 }))));
    return;
  }
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(key) || (req.mode === 'navigate' && url.pathname.endsWith('/') ? await c.match(url.origin + url.pathname + 'index.html') : null);
    const net = fetch(req).then(r => { if (r.ok) c.put(key, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || new Response('Offline and not saved yet', { status: 503 });
  }));
});
