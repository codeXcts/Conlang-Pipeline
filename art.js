/* 🎨 Drawn art for Hadzia (v2.5.0): Madzeria scenes, icons, the Hadzia flag, drawn avatars, and each look's scene colours.
 * Loaded in the page head right after look.js, before core.js. Everything here only returns SVG strings.
 *   ART.scene(w, h, opts)  the town over the sea · opts { t: part of day (default: now), uid, sun:[x,y,r], townx, hz }
 *   ART.ic(name, size, a, b, k)   a two-tone icon (a main, b second, k line) · ART.flag(w) · ART.av(key, size)
 *   ART.part()             the part of the day now: early · morning · pause · after · evening (lore §5)
 */
(function () {
  'use strict';
  const B = { sky1: '#ffb27a', sky2: '#ffe3a8', sun: '#fff3c9', sea: '#3f8fc4', sea2: '#62abd6', far: '#b79ad0', far2: '#8f86c4', h1: '#8fae55', h2: '#6f9442', h3: '#4f7634', stone: '#e9d2a6',
    wall: '#fff4df', wall2: '#f7d9b4', roof: '#d9583c', roof2: '#b94530', tree: '#48692f', tree2: '#86a65a', lav: '#8f6fd0', cloud: '#fff6e6', win: '#4a4a7a', bell: '#ffc23d', ink: '#1e1b3a' };
  const pal = k => ({ ...B, ...k });
  // each look's own hills, sea and sky (its "afternoon"); the other parts of the day are mixed in
  const LOOKP = {
    bright: pal({}),
    terrace: pal({ sky1: '#f2a56c', sky2: '#fde2b0', sun: '#fff0cf', sea: '#4b93a6', sea2: '#76b0be', far: '#d3a58c', far2: '#b98870', h1: '#b3a558', h2: '#8f8a3e', h3: '#5f6d27', lav: '#c2583a', roof: '#b9482a', roof2: '#8f341c', tree: '#4d5a22', tree2: '#93a04d', bell: '#f2c14e', ink: '#2a2418' }),
    olive: pal({ sky1: '#d3dcae', sky2: '#f8efd2', sun: '#fffbe6', sea: '#6f9c98', sea2: '#93b7b1', far: '#b7bf9c', far2: '#98a37e', h1: '#9fa95c', h2: '#7a8740', h3: '#56652a', lav: '#a94e34', roof: '#a94e34', roof2: '#843a25', tree: '#3f4d1f', tree2: '#8a9750', cloud: '#fffdf4', bell: '#e6c25a', ink: '#2b2618' }),
    sea: pal({ sky1: '#79c3ee', sky2: '#e1f3fb', sun: '#fff0a8', sea: '#1f6fae', sea2: '#4b95cc', far: '#8fb3d8', far2: '#6f97c4', h1: '#8fbf8a', h2: '#5f9f86', h3: '#2f7474', lav: '#7a8fe0', roof: '#e2683c', roof2: '#bb4f2a', tree: '#2c6450', tree2: '#78b08a', cloud: '#ffffff', bell: '#ffc94a', ink: '#10233a' }),
    blossom: pal({ sky1: '#f3a4bf', sky2: '#ffeae6', sun: '#fff6dd', sea: '#7fa6c9', sea2: '#a1c0da', far: '#dba3bd', far2: '#c585a4', h1: '#a9bf85', h2: '#84a266', h3: '#5f8a4e', lav: '#e36a98', roof: '#b8406e', roof2: '#8f2d53', tree: '#b8587e', tree2: '#f2a7c3', cloud: '#fffafb', bell: '#f2c14e', ink: '#3a1f2b' }),
    mono: pal({ sky1: '#cfcfcb', sky2: '#f1f1ee', sun: '#ffd400', sea: '#8d8d8a', sea2: '#b1b1ad', far: '#b6b6b2', far2: '#9d9d99', h1: '#a3a39f', h2: '#7b7b77', h3: '#4a4a47', stone: '#e6e6e2', wall: '#ffffff', wall2: '#e2e2de', roof: '#e0262f', roof2: '#1b1b1b', tree: '#2a2a28', tree2: '#6d6d69', lav: '#ffffff', cloud: '#ffffff', win: '#1b1b1b', bell: '#ffd400', ink: '#111111' }),
    lavender: pal({ sky1: '#b9a2ec', sky2: '#ffe4ee', sun: '#fff6dc', sea: '#6f8fd0', sea2: '#94aee0', far: '#a48fd8', far2: '#8773c4', h1: '#9a86cf', h2: '#7d67b8', h3: '#57448e', lav: '#c9b4f5', tree: '#4d6a4a', tree2: '#8fb07f', stone: '#efe0f5', cloud: '#ffffff', bell: '#ffd35c', ink: '#2a1f4a' }),
    citrus: pal({ sky1: '#ffd24a', sky2: '#fff6cc', sun: '#fffbe6', sea: '#2f9aa0', sea2: '#5bb9bb', far: '#a9cf9a', far2: '#86b983', h1: '#a9c93f', h2: '#7dab35', h3: '#4c7f2e', lav: '#ffb52e', tree: '#2f6b35', tree2: '#6fae4a', roof: '#f07a2b', roof2: '#cf5e16', cloud: '#ffffff', bell: '#ffd21f', ink: '#24331a' }),
    apricot: pal({ sky1: '#ff9e86', sky2: '#ffe0b8', sun: '#fff1d0', sea: '#5aa0a8', sea2: '#82bcc0', far: '#f0a48e', far2: '#dd8676', h1: '#e7b36a', h2: '#cf8f4e', h3: '#9c5f38', lav: '#e8668a', tree: '#6f7a35', tree2: '#a4ac5c', stone: '#ffe9c9', bell: '#ffbd59', ink: '#43211a' }),
    jasmine: pal({ sky1: '#141b45', sky2: '#4a4b94', sun: '#fff3cf', sea: '#26396f', sea2: '#4360a0', far: '#3d3f7d', far2: '#33346c', h1: '#2f5350', h2: '#234340', h3: '#18302f', lav: '#f5f0ff', tree: '#16322d', tree2: '#3d6a5c', stone: '#8d86ad', wall: '#e9d8c4', wall2: '#c9a993', roof: '#a04a44', roof2: '#7c3531', cloud: '#5d5fa6', win: '#ffd45e', bell: '#ffd66b', ink: '#f4f1ff' }),
  };
  const TIMES = {
    early: { sky1: '#8f9fe0', sky2: '#ffd3c4', sun: '#fff0d8', sea: '#5d86c0', sea2: '#87a6d6', far: '#a79fd6', far2: '#7f82bf', h1: '#7d9a6b', h2: '#5d7f57', h3: '#3f6148', cloud: '#ffe9ea' },
    morning: { sky1: '#6fc0ee', sky2: '#d9f1fb', sun: '#fff0a8', sea: '#2f86bf', sea2: '#56a5d6', far: '#9db6dc', far2: '#7f9ccf', cloud: '#ffffff' },
    pause: { sky1: '#4fb0ea', sky2: '#e2f5fa', sun: '#ffd84d', sea: '#1f7dbd', sea2: '#4ca3d8', far: '#a8bfe0', far2: '#86a4d4', h1: '#a3bd52', h2: '#7fa23e', h3: '#587f32', cloud: '#ffffff' },
    after: {},
    evening: { sky1: '#39327e', sky2: '#e88a8f', sun: '#ffd9a0', sea: '#3c4f95', sea2: '#5d6cb0', far: '#6f5aa6', far2: '#54468c', h1: '#4f6650', h2: '#3b5344', h3: '#2a3f38', cloud: '#8d6fb0', wall: '#f4d9b8', wall2: '#dcae90', roof: '#a8412f', roof2: '#83301f', tree: '#24382c', tree2: '#476048', win: '#ffd45e', lav: '#6c55a8' },
  };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = a => '#' + a.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, f) => { const A = rgb(a), C = rgb(b); return hex(A.map((x, i) => x + (C[i] - x) * f)); };
  const grey = h => { const [r, g, b] = rgb(h), y = r * .3 + g * .59 + b * .11; return hex([y, y, y]); };

  // the five parts of the day (lore §5): mūči · unval · jōva · unvol · ofra
  const PARTS = [['early', 'mūči', 'early morning', 5, 8], ['morning', 'unval', 'morning work', 8, 12], ['pause', 'jōva', 'the pause', 12, 14], ['after', 'unvol', 'afternoon work', 14, 18], ['evening', 'ofra', 'evening', 18, 29]];
  function part(d = new Date()) { let h = d.getHours() + d.getMinutes() / 60; if (h < 5) h += 24; return PARTS.find(p => h >= p[3] && h < p[4])[0]; }
  const look = () => { const k = document.documentElement.getAttribute('data-look'); return LOOKP[k] ? k : 'bright'; };
  // is the page dark right now? (the phone's setting, or the choice in Settings, or a look that is always dark)
  function dark() {
    if (look() === 'jasmine') return true;
    let t = 'auto'; try { t = JSON.parse(localStorage.getItem('wl.theme')) || 'auto'; } catch {}
    return t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  }
  function palette(t = part(), k = look()) {
    const own = LOOKP[k], T = TIMES[t] || {}, p = { ...own };
    // Bright takes the sky as painted; the others keep some of their own colours in every light; Jasmine is always night
    const f = k === 'bright' ? 1 : k === 'jasmine' ? (t === 'evening' ? 0 : .12) : t === 'evening' ? .72 : .5;
    for (const [c, v] of Object.entries(T)) p[c] = mix(own[c], k === 'mono' && c !== 'sun' && c !== 'win' ? grey(v) : v, k === 'mono' && c === 'sun' ? 0 : f);
    if (dark() && k !== 'jasmine' && t !== 'evening') for (const c of Object.keys(p)) if (c !== 'ink' && c !== 'bell') p[c] = mix(p[c], '#0c0f2a', .3);
    return p;
  }

  const n1 = x => +x.toFixed(1);
  const tree = (x, y, s, p) => `<g transform="translate(${n1(x)} ${n1(y)}) scale(${s})"><path d="M-2 0 Q-4 -10 0 -16 Q4 -10 3 0Z" fill="#7a5a3c"/><ellipse cx="-7" cy="-20" rx="10" ry="8" fill="${p.tree}"/><ellipse cx="7" cy="-22" rx="11" ry="9" fill="${p.tree}"/><ellipse cx="0" cy="-28" rx="10" ry="8" fill="${p.tree2}"/><circle cx="-9" cy="-18" r="1.5" fill="#1e1b3a" opacity=".5"/><circle cx="8" cy="-17" r="1.5" fill="#1e1b3a" opacity=".5"/></g>`;
  const cyp = (x, y, s, p) => `<path transform="translate(${n1(x)} ${n1(y)}) scale(${s})" d="M0 0 C-7 -4 -6 -26 0 -40 C6 -26 7 -4 0 0Z" fill="${p.tree}"/>`;
  function house(x, y, w, h, p, alt) {
    let g = `<rect x="${x}" y="${y - h}" width="${w}" height="${h + 8}" fill="${alt ? p.wall2 : p.wall}"/><path d="M${x - 3} ${y - h} L${x + w * .5} ${n1(y - h - w * .38)} L${x + w + 3} ${y - h}Z" fill="${alt ? p.roof2 : p.roof}"/>`;
    for (let i = 0; i < Math.max(1, Math.floor(w / 11)); i++) g += `<rect x="${x + 4 + i * 10}" y="${y - h + 6}" width="4.5" height="7" rx="2.2" fill="${p.win}"/>`;
    return g;
  }
  function town(x, y, s, p) {
    const g = house(-62, 4, 20, 16, p, 1) + house(-46, 0, 24, 24, p) + house(-24, -4, 20, 30, p, 1) + house(14, -4, 26, 26, p) + house(38, 0, 20, 20, p, 1) + house(56, 6, 22, 14, p)
      + `<rect x="-5" y="-62" width="17" height="66" fill="${p.wall}"/><path d="M-8 -62 L3.5 -80 L15 -62Z" fill="${p.roof}"/><path d="M-1 -44 v-8 a4.5 4.5 0 0 1 9 0 v8Z" fill="${p.win}"/><circle cx="3.5" cy="-47" r="2.6" fill="${p.bell}"/>`;
    return `<g transform="translate(${n1(x)} ${n1(y)}) scale(${s})">${g}</g>`;
  }
  const cloud = (x, y, s, p, d) => `<g class="acl" style="animation-delay:-${d}s"><path transform="translate(${n1(x)} ${n1(y)}) scale(${s})" d="M-30 8 a10 10 0 0 1 4-19 a16 16 0 0 1 30-3 a12 12 0 0 1 20 8 a8 8 0 0 1 2 14Z" fill="${p.cloud}" opacity=".85"/></g>`;
  let uidN = 0;
  // the scene is drawn 390 wide and stretches to cover its box, keeping the town in view
  function scene(w = 390, h = 236, o = {}) {
    const p = o.p || palette(o.t), uid = 'sc' + (++uidN), y = h * (o.hz ?? .62), k = h - y, tx = w * (o.townx ?? .74), ty = y + k * .16;
    let g = `<defs><linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky1}"/><stop offset="1" stop-color="${p.sky2}"/></linearGradient></defs><rect x="-400" width="${w + 800}" height="${h}" fill="url(#${uid})"/>`;
    if (o.sun) g += `<circle cx="${o.sun[0]}" cy="${o.sun[1]}" r="${o.sun[2] * 1.5}" fill="${p.sun}" opacity=".3"/><circle cx="${o.sun[0]}" cy="${o.sun[1]}" r="${o.sun[2]}" fill="${p.sun}"/>`;
    if (o.stars) for (let i = 0; i < 16; i++) g += `<circle cx="${(i * 97 + 23) % w}" cy="${(i * 53 + 11) % Math.round(y * .7)}" r="${i % 3 ? 1.1 : 1.8}" fill="#fff" opacity=".75"/>`;
    g += cloud(w * .14, h * .30, .9, p, 3) + cloud(w * .88, h * .22, .7, p, 9);
    g += `<rect x="-400" y="${n1(y)}" width="${w + 800}" height="${n1(h - y)}" fill="${p.sea}"/>`;
    for (let i = 0; i < 5; i++) g += `<path d="M${10 + i * 27} ${n1(y + 8 + i * 5)} h${26 - i * 2}" stroke="${p.sea2}" stroke-width="2.4" stroke-linecap="round"/>`;
    g += `<path d="M${n1(w * .3)} ${n1(y + 1)} Q${n1(w * .42)} ${n1(y - k * .28)} ${n1(w * .55)} ${n1(y - k * .2)} Q${n1(w * .75)} ${n1(y - k * .62)} ${w} ${n1(y - k * .4)} H${w + 400} V${n1(y + 1)}Z" fill="${p.far}"/>`;
    g += `<g class="abt"><path d="M${n1(w * .17)} ${n1(y + 14)} q10 7 22 0 l-3 -1 h-16Z" fill="${p.wall}"/><path d="M${n1(w * .17 + 10)} ${n1(y + 12)} v-17 l11 14Z" fill="${p.roof}"/></g>`;
    g += `<path d="M${n1(w * .33)} ${h} Q${n1(w * .42)} ${n1(ty + k * .28)} ${n1(tx - 70)} ${n1(ty + 4)} Q${n1(tx)} ${n1(ty - 8)} ${w} ${n1(ty + 6)} H${w + 400} V${h}Z" fill="${p.h1}"/>`;
    g += town(tx, ty, .8, p) + cyp(tx - 62, ty + 8, .7, p) + cyp(tx + 72, ty + 4, .8, p);
    for (let j = 0; j < 2; j++) { const yy = ty + k * (.24 + .17 * j); g += `<path d="M${n1(w * (.47 - .05 * j))} ${n1(yy + k * .07)} Q${n1(w * .75)} ${n1(yy - 7)} ${w} ${n1(yy)}" stroke="${p.stone}" stroke-width="4" fill="none" stroke-linecap="round"/>`; }
    for (const x of [.58, .68, .8, .93]) g += tree(w * x, ty + k * .25, .52, p);
    g += `<path d="M-400 ${h} V${n1(h - k * .42)} H0 Q${n1(w * .2)} ${n1(h - k * .6)} ${n1(w * .45)} ${n1(h - k * .32)} T${w} ${n1(h - k * .36)} H${w + 400} V${h}Z" fill="${p.h2}"/>`;
    for (let i = 0; i < 7; i++) g += `<ellipse cx="${12 + i * 21}" cy="${n1(h - k * .40 + i * i * .5 - 5)}" rx="9" ry="6" fill="${p.lav}"/>`;
    g += tree(w * .6, h - k * .24, .8, p) + tree(w * .78, h - k * .22, .9, p) + tree(w * .95, h - k * .22, .8, p);
    g += `<path d="M-400 ${h} V${n1(h - k * .16)} H0 Q${n1(w * .3)} ${n1(h - k * .28)} ${n1(w * .6)} ${n1(h - k * .1)} T${w} ${n1(h - k * .12)} H${w + 400} V${h}Z" fill="${p.h3}"/>`;
    return `<svg class="ascene" aria-hidden="true" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice">${g}</svg>`;
  }

  // ---------- chunky two-tone icons on a 48 grid ----------
  function ic(n, s = 48, a = '#fff', b = '#ffd66b', k = '#1e1b3a') {
    const R = (x, y, w, h, r, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
    const I = {
      cards: () => `<rect x="8" y="12" width="22" height="30" rx="5" fill="${b}" transform="rotate(-12 19 27)"/><rect x="18" y="8" width="22" height="30" rx="5" fill="${a}" transform="rotate(8 29 23)"/><path d="M25 18 l9 1.3M24 24 l12 1.7" stroke="${k}" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>`,
      book: () => `<path d="M24 13 C19 8 11 7 5 9 v28 c7-2 14-1 19 3 c5-4 12-5 19-3 V9 c-6-2-14-1-19 4Z" fill="${a}"/><path d="M24 13 v27" stroke="${k}" stroke-width="2.4" opacity=".45"/><path d="M31 8 v14 l4-3 4 3 V8.2Z" fill="${b}"/>`,
      talk: () => `<path d="M6 21 C6 11 14 7 24 7 s18 5 18 14 s-8 14-18 14 c-2 0-4 0-6-1 l-9 6 2-9 C7.5 28.5 6 25 6 21Z" fill="${a}"/><circle cx="16" cy="21" r="2.8" fill="${k}" opacity=".6"/><circle cx="24" cy="21" r="2.8" fill="${k}" opacity=".6"/><circle cx="32" cy="21" r="2.8" fill="${b}"/>`,
      blocks: () => R(5, 25, 18, 16, 4, a) + R(25, 25, 18, 16, 4, b) + R(14, 7, 20, 16, 4, a),
      ear: () => `<path d="M14 20 a11 11 0 0 1 22 0 c0 8-7 9-8 15 c-1 5-9 6-11 0" fill="none" stroke="${a}" stroke-width="5.5" stroke-linecap="round"/><path d="M20 21 a5 5 0 0 1 10 0" fill="none" stroke="${b}" stroke-width="4" stroke-linecap="round"/>`,
      abc: () => `<text x="24" y="35" text-anchor="middle" font-family="Poppins, system-ui" font-weight="800" font-size="30" fill="${a}">Š</text><circle cx="40" cy="12" r="5" fill="${b}"/>`,
      pen: () => `<path d="M9 39 l3-11 L31 9 l8 8 L20 36Z" fill="${a}"/><path d="M31 9 l3-3 a4 4 0 0 1 6 0 l2 2 a4 4 0 0 1 0 6 l-3 3Z" fill="${b}"/>`,
      quiz: () => `<circle cx="24" cy="24" r="18" fill="${a}"/><path d="M18 19 a6 6 0 1 1 8 6 c-2 1-2 2-2 4" fill="none" stroke="${k}" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="35" r="2.6" fill="${k}"/>`,
      sun: () => `<circle cx="24" cy="24" r="9" fill="${b}"/><g stroke="${b}" stroke-width="4" stroke-linecap="round"><path d="M24 5v4M24 39v4M5 24h4M39 24h4M10.5 10.5l3 3M34.5 34.5l3 3M10.5 37.5l3-3M34.5 13.5l3-3"/></g>`,
      moon: () => `<path d="M33 31 A16 16 0 1 1 22 7 a13 13 0 0 0 11 24Z" fill="${b}"/><circle cx="35" cy="13" r="2.4" fill="${a}"/><circle cx="41" cy="21" r="1.7" fill="${a}"/>`,
      check: () => `<path d="M12 25 l8 9 L36 14" fill="none" stroke="${a}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
      lock: () => R(11, 21, 26, 20, 6, a) + `<path d="M16 21 v-4 a8 8 0 0 1 16 0 v4" fill="none" stroke="${a}" stroke-width="4.5"/><circle cx="24" cy="31" r="3" fill="${k}" opacity=".5"/>`,
      play: () => `<path d="M16 10 v28 a2.5 2.5 0 0 0 4 2 l19-14 a2.5 2.5 0 0 0 0-4 L20 8 a2.5 2.5 0 0 0-4 2Z" fill="${a}"/>`,
      flame: () => `<path d="M24 4 c2 9 13 13 13 25 a13 13 0 0 1-26 0 c0-6 3-9 6-13 c1 4 2 5 4 6 c0-7 0-12 3-18Z" fill="${a}"/><path d="M24 25 c1 4 6 6 6 11 a6 6 0 0 1-12 0 c0-4 4-6 6-11Z" fill="${b}"/>`,
      race: () => `<path d="M11 6 v38" stroke="${a}" stroke-width="4" stroke-linecap="round"/><path d="M13 8 h27 l-6 9 6 9 H13Z" fill="${a}"/><path d="M13 8h9v9h-9zM22 17h9v9h-9z" fill="${b}"/>`,
      gear: () => `<g fill="${a}"><circle cx="24" cy="24" r="12"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(r => `<rect x="20.5" y="4" width="7" height="10" rx="3" transform="rotate(${r} 24 24)"/>`).join('')}</g><circle cx="24" cy="24" r="5" fill="${b}"/>`,
      crown: () => `<path d="M6 14 l9 9 9-14 9 14 9-9 -4 24 H10Z" fill="${a}" stroke="${a}" stroke-width="3" stroke-linejoin="round"/><circle cx="24" cy="29" r="3.5" fill="${b}"/>`,
      lens: () => `<circle cx="21" cy="21" r="12" fill="none" stroke="${a}" stroke-width="5.5"/><path d="M30 30 l10 10" stroke="${a}" stroke-width="6.5" stroke-linecap="round"/>`,
      learn: () => `<path d="M3 38 Q14 14 24 27 T45 18 V41 H3Z" fill="${a}"/><circle cx="33" cy="11" r="6" fill="${b}"/>`,
      fam: () => `<circle cx="16" cy="15" r="7" fill="${a}"/><circle cx="34" cy="17" r="6" fill="${a}"/><circle cx="25" cy="27" r="5" fill="${b}"/><path d="M4 41 c0-11 6-16 12-16 c3 0 6 2 7 6 M44 41 c0-9-4-14-10-14 c-3 0-5 1-6 4" fill="${a}"/><path d="M16 42 c0-7 4-10 9-10 s9 3 9 10Z" fill="${b}"/>`,
      swords: () => `<g stroke-linecap="round"><path d="M9 8 L33 34" stroke="${a}" stroke-width="5.5"/><path d="M39 8 L15 34" stroke="${b}" stroke-width="5.5"/><path d="M27 39 l11-11M21 39 l-11-11" stroke="${a}" stroke-width="4"/><path d="M34 36l6 6M14 36l-6 6" stroke="${b}" stroke-width="5"/></g>`,
      pin: () => `<path d="M24 5 a14 14 0 0 1 14 14 c0 11-14 24-14 24 S10 30 10 19 A14 14 0 0 1 24 5Z" fill="${a}"/><circle cx="24" cy="19" r="5.5" fill="${b}"/>`,
      bell: () => `<path d="M24 6 c8 0 11 6 11 14 c0 7 2 10 5 13 H8 c3-3 5-6 5-13 C13 12 16 6 24 6Z" fill="${a}"/><circle cx="24" cy="38" r="5" fill="${b}"/>`,
      leaf: () => `<path d="M8 40 C8 18 20 7 41 7 C41 29 30 40 8 40Z" fill="${a}"/><path d="M8 40 L28 20" stroke="${b}" stroke-width="3.5" stroke-linecap="round"/>`,
      sound: () => `<path d="M6 18 h8 l11-9 v30 l-11-9 H6Z" fill="${a}" stroke="${a}" stroke-width="2" stroke-linejoin="round"/><path d="M32 17 q5 7 0 14M37 12 q9 12 0 24" stroke="${b}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
      heart: () => `<path d="M24 41 C6 28 5 18 9 12 c4-6 12-5 15 1 c3-6 11-7 15-1 c4 6 3 16-15 29Z" fill="${a}"/>`,
      star: () => `<path d="M24 5 l6 12 13 2-9.5 9 2.5 13-12-6.5-12 6.5 2.5-13L5 19l13-2Z" fill="${a}" stroke="${a}" stroke-width="2" stroke-linejoin="round"/>`,
      send: () => `<path d="M6 8 L43 24 L6 40 L11 25Z" fill="${a}" stroke="${a}" stroke-width="2" stroke-linejoin="round"/><path d="M11 24 h15" stroke="${b}" stroke-width="3.5" stroke-linecap="round"/>`,
      x: () => `<path d="M13 13 L35 35M35 13 L13 35" stroke="${a}" stroke-width="6" stroke-linecap="round"/>`,
      sign: () => `<path d="M22 8h5v35h-5z" fill="${b}"/><path d="M8 11 h26 l7 7 -7 7 H8Z" fill="${a}"/>`,
      mic: () => `<rect x="17" y="5" width="14" height="24" rx="7" fill="${a}"/><path d="M11 22 a13 13 0 0 0 26 0M24 35 v7M17 43 h14" stroke="${b}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
      sheet: () => `<path d="M11 5 h18 l9 9 v29 H11Z" fill="${a}" stroke="${a}" stroke-width="2" stroke-linejoin="round"/><path d="M17 20 h14M17 27 h14M17 34 h8" stroke="${b}" stroke-width="3.5" stroke-linecap="round"/>`,
      bug: () => `<ellipse cx="24" cy="27" rx="11" ry="14" fill="${a}"/><circle cx="24" cy="12" r="6" fill="${b}"/><path d="M13 22 l-7-4M12 29 H4M14 35 l-6 5M35 22 l7-4M36 29 h8M34 35 l6 5" stroke="${a}" stroke-width="3.6" stroke-linecap="round"/><path d="M24 15 v25" stroke="${k}" stroke-width="2.4" opacity=".4"/>`,
      gift: () => R(7, 20, 34, 22, 4, a) + R(5, 14, 38, 9, 3, a) + `<path d="M24 14 v28" stroke="${b}" stroke-width="6"/><path d="M24 14 c-12 0-12-10-5-9 c4 1 5 6 5 9 c0-3 1-8 5-9 c7-1 7 9-5 9Z" fill="${b}"/>`,
      chart: () => R(6, 26, 9, 16, 3, a) + R(19, 16, 9, 26, 3, b) + R(32, 7, 9, 35, 3, a),
      tools: () => `<path d="M8 40 L26 22" stroke="${a}" stroke-width="7" stroke-linecap="round"/><path d="M28 6 a11 11 0 0 0-5 14 l5 5 a11 11 0 0 0 14-14 l-7 6 -6-1 -1-6Z" fill="${b}"/>`,
      sync: () => `<path d="M9 20 A16 16 0 0 1 38 16M39 28 A16 16 0 0 1 10 32" stroke="${a}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M40 6 v12 H28Z" fill="${b}"/><path d="M8 42 V30 H20Z" fill="${b}"/>`,
      flask: () => `<path d="M18 6 h12 v12 l10 18 a5 5 0 0 1-4 7 H12 a5 5 0 0 1-4-7 l10-18Z" fill="${a}"/><path d="M14 30 h20 l4 7 a3 3 0 0 1-2 4 H12 a3 3 0 0 1-2-4Z" fill="${b}"/>`,
      paw: () => `<ellipse cx="24" cy="32" rx="11" ry="9" fill="${a}"/><circle cx="11" cy="21" r="5" fill="${a}"/><circle cx="19" cy="12" r="5" fill="${b}"/><circle cx="30" cy="12" r="5" fill="${b}"/><circle cx="38" cy="21" r="5" fill="${a}"/>`,
      people: () => `<circle cx="17" cy="15" r="7" fill="${a}"/><path d="M4 40 c0-11 6-15 13-15 s13 4 13 15Z" fill="${a}"/><circle cx="34" cy="18" r="6" fill="${b}"/><path d="M33 40 c0-6-1-9-4-12 c8-3 15 1 15 12Z" fill="${b}"/>`,
      gap: () => R(5, 8, 38, 13, 5, a) + R(5, 27, 14, 13, 5, a) + `<rect x="24" y="28" width="18" height="11" rx="4" fill="none" stroke="${b}" stroke-width="3.5" stroke-dasharray="5 4"/>`,
      swap: () => `<path d="M8 16 h26M34 16 l-8-8M34 16 l-8 8" stroke="${a}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 33 H14M14 33 l8-8M14 33 l8 8" stroke="${b}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
      lemon: () => `<path d="M7 27 c-2-9 8-18 19-16 c3 0 5-3 9-3 c0 4 4 6 4 10 c2 10-8 20-19 18 c-4 0-6 3-10 2 c1-4-2-6-3-11Z" fill="${a}"/><path d="M24 12 c1-7 8-9 13-8 c-1 6-7 9-13 8Z" fill="${b}"/>`,
      flower: () => [0, 72, 144, 216, 288].map(r => `<ellipse cx="24" cy="12" rx="7" ry="9" fill="${a}" transform="rotate(${r} 24 24)"/>`).join('') + `<circle cx="24" cy="24" r="6.5" fill="${b}"/>`,
      olive: () => `<path d="M9 40 Q22 28 39 9" stroke="${a}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M30 18 C22 14 20 8 22 4 C30 5 33 11 30 18ZM22 27 C13 24 9 18 10 13 C19 14 23 20 22 27ZM33 16 C38 22 43 22 46 20 C43 13 38 12 33 16Z" fill="${a}"/><ellipse cx="32" cy="31" rx="6" ry="7.5" fill="${b}" transform="rotate(-20 32 31)"/>`,
      boat: () => `<path d="M5 32 h38 c-2 8-7 11-12 11 H17 c-5 0-10-3-12-11Z" fill="${a}"/><path d="M22 29 V5 C33 10 39 19 40 29Z" fill="${b}"/><path d="M19 29 V12 C12 17 9 23 8 29Z" fill="${a}"/>`,
      tower: () => `<path d="M14 18 h20 v26 H14Z" fill="${a}"/><path d="M11 19 L24 4 L37 19Z" fill="${b}"/><path d="M20 32 v-5 a4 4 0 0 1 8 0 v5Z" fill="${k}" opacity=".55"/>`,
      wave: () => `<path d="M4 30 C10 14 24 8 32 16 c5 5 2 12-3 11 c2-5-4-8-8-4 c-4 5-1 12 6 14 H4Z" fill="${a}"/><path d="M4 41 q5-5 10 0 t10 0 t10 0 t10 0" stroke="${b}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
      fish: () => `<path d="M5 24 C12 11 27 11 34 24 C27 37 12 37 5 24Z" fill="${a}"/><path d="M32 24 l11-9 v18Z" fill="${b}"/><circle cx="14" cy="22" r="2.6" fill="${k}"/>`,
      bee: () => `<ellipse cx="18" cy="14" rx="8" ry="6" fill="#fff" opacity=".85" transform="rotate(-20 18 14)"/><ellipse cx="30" cy="14" rx="8" ry="6" fill="#fff" opacity=".85" transform="rotate(20 30 14)"/><ellipse cx="24" cy="28" rx="15" ry="11" fill="${a}"/><path d="M20 18 v20M28 18 v20" stroke="${b}" stroke-width="5"/><circle cx="13" cy="26" r="2" fill="${b}"/>`,
      shell: () => `<path d="M24 41 C10 41 4 30 6 20 C9 10 16 7 24 7 s15 3 18 13 c2 10-4 21-18 21Z" fill="${a}"/><path d="M24 40 V10M24 40 L13 13M24 40 L35 13M24 40 L7 24M24 40 L41 24" stroke="${b}" stroke-width="2.8" stroke-linecap="round"/>`,
      cup: () => `<path d="M8 17 h27 v12 c0 9-6 12-13 12 S8 38 8 29Z" fill="${a}"/><path d="M35 20 c9-2 10 12 0 12" stroke="${a}" stroke-width="4" fill="none"/><path d="M16 12 q-3-4 0-7M25 12 q-3-4 0-7" stroke="${b}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
      stone: () => R(5, 30, 15, 11, 3, a) + R(22, 30, 21, 11, 3, b) + R(5, 17, 22, 11, 3, b) + R(29, 17, 14, 11, 3, a) + R(12, 5, 24, 10, 3, a),
    };
    return `<svg class="aic" aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 48 48">${(I[n] || I.star)()}</svg>`;
  }

  // ---------- the Hadzia flag (Chilly's pick B, 2026-12-16): the ridge and the sun, with the French flag in the corner ----------
  function flag(w = 36, rad = 0) {
    return `<svg role="img" aria-label="Hadzia flag" width="${w}" height="${n1(w * 2 / 3)}" viewBox="0 0 360 240" style="display:block; flex:none; border-radius:${rad}px"><rect width="360" height="240" fill="#1f78b4"/><rect width="40" height="80" fill="#1f3f94"/><rect x="40" width="40" height="80" fill="#fff"/><rect x="80" width="40" height="80" fill="#d5303e"/>
      <g transform="translate(196 138) scale(1.18)"><circle cy="-6" r="46" fill="#ffc93c"/><path d="M-74 52 Q-50 20 -8 14 Q36 10 74 52Z" fill="#fff8e8"/><path d="M-7 18 V-30 L2 -44 L11 -30 V18Z" fill="#fff8e8"/><path d="M-34 24 V4 L-22 -7 L-10 4 V24ZM14 22 V2 L26 -9 L38 2 V28Z" fill="#fff8e8"/><path d="M-1 -14 v-7 a3 3 0 0 1 6 0 v7Z" fill="#1f78b4"/></g></svg>`;
  }

  // ---------- drawn avatars to pick from (a person's emoji stays until they pick one) ----------
  // key: [label, background, main, second, emoji used where only text fits]
  const AV = { lemon: ['Lemon', '#5a752b', '#ffd23f', '#eaf2d0', '🍋'], flower: ['Flower', '#8a4fb5', '#f7d6ff', '#ffd66b', '🌸'], sun: ['Sun', '#cf3f2c', '#fff', '#ffd23f', '☀️'], moon: ['Moon', '#2f2a6b', '#fff', '#ffe08a', '🌙'],
    olive: ['Olive branch', '#e8eccb', '#56652a', '#2f3d16', '🫒'], boat: ['Little boat', '#1a6fa8', '#fff4df', '#ff8a5c', '⛵'], tower: ['Bell tower', '#ffc23d', '#fff8e8', '#c24a2e', '🏰'], wave: ['Wave', '#d8ecfa', '#1a6fa8', '#62abd6', '🌊'],
    bee: ['Bee', '#5bb0c8', '#ffd23f', '#3a2600', '🐝'], fish: ['Fish', '#0f4c77', '#ffb27a', '#ffd66b', '🐟'], leaf: ['Leaf', '#12805a', '#c9f0c4', '#ffd66b', '🍃'], star: ['Star', '#4b3fc7', '#ffd66b', '#fff', '⭐'],
    heart: ['Heart', '#ffe2da', '#cf3f2c', '#fff', '❤️'], flame: ['Flame', '#3a2358', '#ff8a3d', '#ffd23f', '🔥'], shell: ['Shell', '#fbd3dd', '#c2517c', '#fff', '🐚'], cup: ['Cup', '#7a5a1f', '#fff4df', '#ffd66b', '☕'],
    paw: ['Paw', '#f0e1fa', '#8a4fb5', '#c48be8', '🐾'], crown: ['Crown', '#1e1b3a', '#ffc23d', '#fff3c4', '👑'], stone: ['Terrace wall', '#a7b95c', '#e9d2a6', '#c9ab74', '🧱'], swords: ['Swords', '#2b2b2b', '#fff', '#ffc23d', '⚔️'] };
  const av = (key, s = 40) => { const a = AV[key]; return a ? `<span class="avd" role="img" aria-label="${a[0]}" style="width:${s}px; height:${s}px; background:${a[1]}">${ic(key, Math.round(s * .66), a[2], a[3])}</span>` : ''; };

  // readable text on the sky right now
  const onSky = () => part() === 'evening' || dark() ? '#fff' : mix(palette().ink, '#000000', .1);

  window.ART = { onSky, scene, ic, flag, av, AV, part, PARTS, palette, dark, look, town, house, tree, cyp, mix, LOOKP };
})();
