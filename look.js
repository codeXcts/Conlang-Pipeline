// 🎨 Sets the page's look before anything draws (no flash). Loaded in <head> on every grown-up page, right after themes.css.
// wl.motion = 'on'|'off' (this phone, default on).
// wl.look = { name: { k: 'bright'|'terrace'|'olive'|'sea'|'blossom'|'mono'|'lavender'|'citrus'|'apricot'|'jasmine', t } }, synced per person. core.js WL.setLook() changes it.
(function () {
  var k = 'bright';
  try {
    var g = function (key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
    var ppl = g('wl.cards.people') || ['Me'], me = g('wl.me');
    if (ppl.indexOf(me) < 0) me = ppl[0];
    var l = (g('wl.look') || {})[me];
    if (l && ['terrace', 'olive', 'sea', 'blossom', 'mono', 'lavender', 'citrus', 'apricot', 'jasmine'].indexOf(l.k) >= 0) k = l.k;
  } catch (e) {}
  document.documentElement.setAttribute('data-look', k);
  // 📱→🖥 tablets (v2.9.3): html.tab = an iPad-size window, html.wide = held sideways (side menu). Everything there is drawn 15% larger;
  // core.js multiplies that into the text size. Phones, split view and the pages that draw to the screen edge keep the phone layout.
  var D = document.documentElement, pg = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
  D.setAttribute('data-pg', pg);
  function size() {
    var w = window.innerWidth, t = w >= 700 && Math.min(screen.width, screen.height) >= 700 && !/^(games|town|conquest)$/.test(pg), l = t && w >= 1000 && screen.width / screen.height !== 0 && w > window.innerHeight * 1.05;
    D.classList.toggle('tab', t); D.classList.toggle('wide', l); window.TABZ = t ? 1.15 : 1;
    var z = 1; try { z = JSON.parse(localStorage.getItem('wl.textsize')) || 1; } catch (e) {}
    z *= window.TABZ; D.style.zoom = z === 1 ? '' : z; D.style.setProperty('--tz', z); D.style.setProperty('--tw', w / z + 'px'); D.style.setProperty('--th', window.innerHeight / z + 'px');
  }
  size(); window.addEventListener('resize', size); window.TABSIZE = size;
  var m = 'on'; try { if (JSON.parse(localStorage.getItem('wl.motion')) === 'off') m = 'off'; } catch (e) {}
  document.documentElement.setAttribute('data-motion', m);   // ✨ animations (this phone)
  if (m === 'on') {
    document.documentElement.classList.add('enter');         // page held hidden until it has drawn itself; core.js then plays the arrival once
    setTimeout(function () { document.documentElement.classList.remove('enter'); }, 1500);   // safety: never stay hidden
  }
})();
