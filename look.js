// 🎨 Sets the page's look before anything draws (no flash). Loaded in <head> on every grown-up page, right after themes.css.
// wl.motion = 'on'|'off' (this phone, default on).
// wl.look = { name: { k: 'bright'|'terrace'|'olive', t } }, synced per person. core.js WL.setLook() changes it.
(function () {
  var k = 'bright';
  try {
    var g = function (key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
    var ppl = g('wl.cards.people') || ['Me'], me = g('wl.me');
    if (ppl.indexOf(me) < 0) me = ppl[0];
    var l = (g('wl.look') || {})[me];
    if (l && (l.k === 'terrace' || l.k === 'olive')) k = l.k;
  } catch (e) {}
  document.documentElement.setAttribute('data-look', k);
  var m = 'on'; try { if (JSON.parse(localStorage.getItem('wl.motion')) === 'off') m = 'off'; } catch (e) {}
  document.documentElement.setAttribute('data-motion', m);   // ✨ animations (this phone)
  document.documentElement.classList.add('enter');           // arrival animations; core.js removes it after a second
})();
