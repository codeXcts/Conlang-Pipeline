/* 🗣 voice.js: a voice for Hadzia, made in the browser (no files, no internet, no service).
 * window.VOICE.say(text, {rate, voice}) → plays; VOICE.make(text, o) → { pcm, sr, segs }; VOICE.phones(text) → what it will say.
 * 1. text → sounds: the word list's pronunciation (WL.ipa) + canon/phonology.md §3 (stress) and §3b (n before p b k g, voicing, same vowels merge, rhythm, melody)
 * 2. sounds → targets: throat resonances (formants), noise and loudness for each sound, and how they slide into each other
 * 3. targets → sound: a voice source + resonators (the classic Klatt way). */
(() => {
  const SR = 24000, VOW = { i: [285, 2250, 2950], e: [395, 2050, 2650], a: [730, 1380, 2520], 'ə': [430, 1420, 2350], u: [305, 760, 2200], o: [410, 860, 2420] };
  const LONG = { ā: 'a', ē: 'e', ī: 'i', ō: 'o', ū: 'u' };
  // c: place [F1, F2, F3], k: how much of the neighbour vowel's F2 stays at the edge, n: noise bands [[Hz, width, level]], ms
  const CON = {
    p: { m: 'stop', at: [300, 900, 2250], k: .55, n: [[900, 900, .5], [2400, 2500, .25]], ms: 78 }, b: { m: 'stop', v: 1, at: [250, 900, 2250], k: .55, n: [[900, 900, .35]], ms: 62 },
    t: { m: 'stop', at: [300, 1750, 2700], k: .4, n: [[4300, 2200, .8], [6500, 2600, .5]], ms: 74 }, d: { m: 'stop', v: 1, at: [250, 1750, 2700], k: .4, n: [[4000, 2200, .45]], ms: 56 },
    k: { m: 'stop', velar: 1, at: [300, 1500, 2300], k: .85, n: [[1800, 700, 1], [3600, 2000, .2]], ms: 76 }, 'ɡ': { m: 'stop', velar: 1, v: 1, at: [250, 1500, 2300], k: .85, n: [[1700, 700, .55]], ms: 56 },
    f: { m: 'fric', at: [320, 1050, 2250], k: .5, n: [[1900, 2200, .10], [5200, 5000, .17], [8500, 4000, .17]], a: .62, ms: 105 }, v: { m: 'fric', v: 1, at: [290, 1050, 2250], k: .5, n: [[2200, 2600, .05], [6500, 5000, .09]], a: .5, ms: 68 },
    'θ': { m: 'fric', at: [330, 1400, 2650], k: .45, n: [[1700, 1200, .05], [5900, 3200, .24], [8200, 3000, .26]], a: .72, ms: 108 },
    s: { m: 'fric', at: [330, 1700, 2650], k: .4, n: [[5200, 1100, .55], [7000, 1800, .95], [9300, 2200, .5]], a: 1, ms: 108 }, z: { m: 'fric', v: 1, at: [280, 1700, 2650], k: .4, n: [[5200, 1100, .3], [7000, 1800, .5]], a: .75, ms: 74 },
    'ʃ': { m: 'fric', at: [330, 1850, 2500], k: .4, n: [[2550, 420, .85], [3800, 1100, .8], [5600, 2200, .35]], a: .95, ms: 110 }, 'ʒ': { m: 'fric', v: 1, at: [280, 1850, 2500], k: .4, n: [[2500, 450, .42], [3800, 1200, .36]], a: .75, ms: 76 },
    'ç': { m: 'fric', at: [300, 2150, 2950], k: .35, n: [[3150, 480, .75], [4700, 1300, .42], [6800, 2500, .14]], a: .8, ms: 104 },
    'ʁ': { m: 'rho', v: 1, at: [480, 1180, 2350], k: .45, n: [[1250, 420, .22], [2450, 900, .08]], a: .8, ms: 66 },
    m: { m: 'nas', v: 1, at: [280, 950, 2200], k: .5, z: 1050, ms: 70 }, n: { m: 'nas', v: 1, at: [280, 1650, 2650], k: .4, z: 1750, ms: 66 }, 'ŋ': { m: 'nas', velar: 1, v: 1, at: [280, 1600, 2300], k: .8, z: 2900, ms: 66 },
    l: { m: 'app', v: 1, at: [335, 1480, 2750], k: .3, g: .5, ms: 60 }, w: { m: 'app', v: 1, at: [300, 640, 2200], k: .08, g: .55, ms: 58, slow: 1 }, j: { m: 'app', v: 1, at: [275, 2280, 3050], k: .08, g: .55, ms: 56, slow: 1 },
    'ts': { m: 'aff', of: 's' }, 'dz': { m: 'aff', of: 'z', v: 1 }, 'tʃ': { m: 'aff', of: 'ʃ' }, 'dʒ': { m: 'aff', of: 'ʒ', v: 1 },
  };
  const isV = p => !!VOW[p.s], OBS = { p: 'b', t: 'd', k: 'ɡ', f: 'v', 'θ': 'ð', s: 'z', 'ʃ': 'ʒ', 'ts': 'dz', 'tʃ': 'dʒ' }, DEV = Object.fromEntries(Object.entries(OBS).map(([a, b]) => [b, a]));
  const voiceless = s => !!OBS[s] || s === 'ç', voiced = s => !!DEV[s];

  // ---------- 1. text → sounds ----------
  function split(ipa) {   // one word's pronunciation → [{ s, long }]
    const out = [], t = String(ipa).replace(/g/g, 'ɡ').replace(/[ˈˌ.]/g, '').replace(/d͡ʒ/g, 'dʒ');
    for (let i = 0; i < t.length; i++) { const two = t.slice(i, i + 2); if (['ts', 'dz', 'tʃ', 'dʒ'].includes(two)) { out.push({ s: two }); i++; continue; }
      const c = t[i]; if (LONG[c]) out.push({ s: LONG[c], long: 1 }); else if (c === 'ː' && out.length) out[out.length - 1].long = 1; else if (VOW[c] || CON[c]) out.push({ s: c }); }
    return out;
  }
  function stress(ph) {   // phonology §3: last syllable if it ends in a consonant or a long vowel, else the one before
    const v = ph.map((p, i) => isV(p) ? i : -1).filter(i => i >= 0); if (!v.length) return;
    const last = ph[ph.length - 1], i = v.length === 1 || !isV(last) || last.long ? v[v.length - 1] : v[v.length - 2]; ph[i].st = 1;
  }
  function inside(ph) {   // phonology §3b items 1 and 2, inside a word
    for (let i = 0; i < ph.length - 1; i++) if (ph[i].s === 'n') { const n = ph[i + 1].s; if (n === 'p' || n === 'b') ph[i].s = 'm'; else if (n === 'k' || n === 'ɡ') ph[i].s = 'ŋ'; }
    for (let i = ph.length - 2; i >= 0; i--) { const a = ph[i].s, b = ph[i + 1].s; if (voiced(a) && voiceless(b)) ph[i].s = DEV[a]; else if (OBS[a] && voiced(b) && OBS[a] !== 'ð') ph[i].s = OBS[a]; }
  }
  const WEAK = new Set('ğa ze da a e i u o nie ona uce'.split(' ')), PRON = new Set('sa to ža'.split(' ')), FULL = new Set(['mwa', 'twa', 'luwi']);
  function phrases(text) {
    const out = [];
    for (const m of String(text).matchAll(/([^.,;:!?…—–\n]+)([.,;:!?…—–\n]*)/g)) {
      const toks = [...m[1].matchAll(WL.tokenRe)], words = [];
      toks.forEach((t, i) => { const tok = t[0].normalize('NFC').toLowerCase().replace(/’/g, "'"), ph = split(WL.ipa(t[0])); if (!ph.length) return; inside(ph); stress(ph);
        let pos = ''; try { pos = WL.analyze(t[0]).best?.parts?.[0]?.entry?.pos || ''; } catch {}
        const bare = tok.replace(/^.'/, ''), weak = !FULL.has(bare) && toks.length > 1 && (WEAK.has(bare) || /^preposition/i.test(pos) || PRON.has(bare) && i === toks.length - 1);
        words.push({ tok, ph, weak, h: /^ç/.test(tok), tiny: /^[aeiou]$/.test(tok) }); });
      if (words.length) out.push({ words, end: m[2][0] || '.', ask: /^ğa$/.test(words[0].tok) || words.some(w => w.tok === 'ğa') });
    }
    return out;
  }
  function phones(text) {   // the whole thing as one line of sounds, with pauses
    const line = [];
    phrases(text).forEach((P, pi) => { const seq = [];
      P.words.forEach((w, wi) => { const a = seq[seq.length - 1], b = w.ph[0];
        w.ph.forEach((p, i) => { p.w = wi; p.weak = w.weak; if (w.weak) p.st = 0; if (!i) p.first = 1; });
        if (a && isV(a) && isV(b)) { if (a.s === b.s && !w.h && !w.tiny) { a.long = a.long || b.long ? 1 : 0; a.st = a.st || b.st; a.merged = 1; w.ph.shift(); } else b.gap = 1; }
        seq.push(...w.ph); });
      seq.forEach((p, i) => p.pi = pi); if (seq.length) { seq[seq.length - 1].last = 1; line.push({ seq, end: P.end, ask: P.ask }); } });
    return line;
  }
  const show = text => phones(text).map(P => P.seq.map((p, i) => (i && p.first ? ' ' : '') + (p.st ? 'ˈ' : '') + p.s + (p.long ? 'ː' : '')).join('')).join(' | ');

  // ---------- 2. sounds → pieces in time ----------
  const VOICES = { a: { f0: 118, size: 1, oq: .6, breath: .035, tilt: .55 }, b: { f0: 205, size: 1.155, oq: .68, breath: .06, tilt: .62 } };
  function pieces(text, o) {
    const V = VOICES[o.voice] || VOICES.b, R = 1 / (o.rate || 1), segs = [{ p: ' ', k: 'sil', t0: 0, t1: .05, F: VOW['ə'] }], f0 = []; let t = .05;
    const near = (seq, i) => { for (const j of [i + 1, i - 1]) if (seq[j] && isV(seq[j])) return VOW[seq[j].s]; return VOW['ə']; };
    for (const P of phones(text)) { const seq = P.seq, t0 = t, stV = [];
      const lastV = seq.reduce((m, p, i) => isV(p) ? i : m, -1), lastSt = seq.reduce((m, p, i) => p.st ? i : m, lastV);
      seq.forEach((p, i) => { const nx = seq[i + 1], pv = seq[i - 1], add = (ms, x) => { const s = { p: p.s, t0: t, t1: t + ms * R / 1000, ...x }; segs.push(s); t = s.t1; return s; };
        if (isV(p)) { let ms = p.s === 'ə' ? 64 : 82; if (p.st) ms *= 1.32; if (p.weak) ms *= .86; if (p.long) ms *= 1.65; if (i === lastV) ms *= 1.32; if (nx && !isV(nx) && (voiceless(nx.s))) ms *= .9; if (p.s === 'a') ms *= 1.08;
          if (p.gap) { const g = segs[segs.length - 1]; g.t1 -= .012; t -= .012; add(26, { k: 'gap', F: VOW[p.s] }); }
          const s = add(ms, { k: 'v', F: VOW[p.s], g: (p.st ? 1 : .82) * (i === seq.length - 1 ? .9 : 1) }); if (!nx) s.fade = 1; if (p.st) stV.push([s.t0 + (s.t1 - s.t0) * .45, i === lastSt]); return; }
        const C = CON[p.s], clus = (pv && !isV(pv)) || (nx && !isV(nx)) ? .84 : 1, end = !nx ? 1.2 : 1, nv = near(seq, i);
        const at = c => c.velar ? [c.at[0], Math.min(2250, Math.max(1000, nv[1] * 1.04 + 60)), Math.min(2900, Math.max(2050, nv[1] * .55 + 1550))] : c.at;
        if (C.m === 'stop') { const a = at(C), n = C.velar ? [[a[1] * 1.02 + 60, 620, C.v ? .6 : 1], [a[1] + 2000, 2000, .18]] : C.n;
          add(C.ms * clus * (i ? 1 : .8), { k: 'hold', v: C.v, F: a, c: C }); add(C.v ? 9 : 13, { k: 'burst', v: C.v, F: a, c: C, n }); if (!C.v) add(!nx ? 34 : isV(nx) ? (C.velar ? 24 : 15) : 9, { k: 'asp', F: nx && isV(nx) ? a : a, c: C, n, last: !nx }); else if (!nx) add(26, { k: 'asp', v: .25, F: VOW['ə'], c: C, n, last: 1 }); return; }
        if (C.m === 'aff') { const f = CON[C.of]; add(44 * clus, { k: 'hold', v: C.v, F: f.at, c: f }); add((C.v ? 50 : 74) * clus * end, { k: 'fric', v: C.v, F: f.at, c: f, n: f.n, g: f.a * 1.05, snap: 1 }); return; }
        if (C.m === 'fric') return add(C.ms * clus * end, { k: 'fric', v: C.v, F: C.at, c: C, n: C.n, g: C.a });
        if (C.m === 'rho') { const un = pv && voiceless(pv.s) || nx && voiceless(nx.s); return add(C.ms * (clus < 1 ? .95 : 1) * end, { k: 'rho', v: un ? .18 : 1, F: C.at, c: C, n: un ? [[1250, 420, .55], [2450, 900, .2]] : C.n, g: 1 }); }
        if (C.m === 'nas') return add(C.ms * clus * end * (!nx ? 1.15 : 1), { k: 'nas', v: 1, F: at(C), c: C, z: C.z });
        add(C.ms * clus * end, { k: 'app', v: 1, F: C.at, c: C, g: C.g }); });
      // melody (§3b item 7)
      const B = V.f0 * (o.pitch || 1), T = t - t0, at = x => B * (1.06 - .16 * x), up = P.end === '?' && !P.ask, hard = P.end === '!';
      f0.push([t0 - .02, B * 1.02]); stV.forEach(([x, fin]) => { const r = (x - t0) / T, h = fin ? (up ? 1.0 : hard ? 1.26 : 1.1) : 1.15; f0.push([x - .09, at(r) * .99]); f0.push([x, at(r) * h]); });
      const q = [...f0].pop()[0]; f0.push([Math.max(q + .03, t - .01), up ? B * 1.5 : P.end === ',' ? B * 1.12 : P.end === '?' ? B * .8 : B * .74]);
      const ms = P.end === ',' ? 230 : 380; segs.push({ p: ' ', k: 'sil', t0: t, t1: t + ms * R / 1000, F: VOW['ə'] }); t += ms * R / 1000; }
    return { segs, f0, V, len: t + .05 };
  }

  // ---------- 3. pieces → sound ----------
  const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  function make(text, o = {}) {
    const { segs, f0, V, len } = pieces(text, o), N = Math.ceil(len * SR), out = new Float32Array(N); if (!segs.length) return { pcm: out, sr: SR, segs };
    const HOP = 48, nf = Math.ceil(N / HOP) + 2, K = ['F1', 'F2', 'F3', 'AV', 'AH', 'AF', 'NZ', 'F0', 'LP'], T = {}; for (const k of K) T[k] = new Float32Array(nf);
    const edge = (c, v) => [c.c?.m === 'nas' || c.k === 'app' ? c.F[0] : c.F[0] + (v.F[0] - c.F[0]) * .25, c.F[1] + (v.F[1] - c.F[1]) * (c.c?.k ?? .5), c.F[2] + (v.F[2] - c.F[2]) * .5];
    let si = 0;
    for (let f = 0; f < nf; f++) { const t = f * HOP / SR; while (si < segs.length - 1 && t >= segs[si].t1) si++;
      const s = segs[si], a = segs[si - 1], b = segs[si + 1], d = s.t1 - s.t0, F = [...s.F], x = t - s.t0, y = s.t1 - t;
      if (s.k === 'v') { const w = n => Math.min(d * .5, n && n.c?.slow ? .075 : .05);
        if (a && a.k !== 'sil') { const E = a.k === 'v' || a.k === 'gap' ? a.F.map((q, i) => (q + s.F[i]) / 2) : edge(a, s), m = smooth(x / w(a)); for (let i = 0; i < 3; i++) F[i] = E[i] + (F[i] - E[i]) * m; }
        if (b && b.k !== 'sil') { const E = b.k === 'v' || b.k === 'gap' ? b.F.map((q, i) => (q + s.F[i]) / 2) : edge(b, s), m = smooth(y / w(b)); for (let i = 0; i < 3; i++) F[i] = E[i] + (F[i] - E[i]) * m; }
      } else if (s.k === 'app' || s.k === 'nas' || s.k === 'rho' || s.k === 'fric') { const w = Math.min(.03, d * .4);   // the sound itself leans toward its neighbours
        for (const [n, z] of [[a, x], [b, y]]) if (n && n.k === 'v') { const E = edge(s, n), m = smooth(z / w); for (let i = 0; i < 3; i++) F[i] = E[i] + (F[i] - E[i]) * m; } }
      else if (s.k === 'asp' && b && b.k === 'v') { const E = edge(s, b), m = smooth(x / d); for (let i = 0; i < 3; i++) F[i] += (E[i] - F[i]) * m; }
      for (let i = 0; i < 3; i++) T['F' + (i + 1)][f] = F[i] * V.size;
      let av = 0, ah = 0, af = 0, lp = 0;
      if (s.k === 'v') av = s.g * (s.fade ? .12 + .88 * smooth(y / Math.min(.11, d * .6)) : 1); else if (s.k === 'gap') av = .32; else if (s.k === 'hold') { av = s.v ? .34 * (1 - .45 * x / d) : 0; lp = s.v ? 1 : 0; } else if (s.k === 'burst') { af = s.v ? .5 : .85; av = s.v ? .3 : 0; lp = s.v ? .5 : 0; }
      else if (s.k === 'asp') { const e = 1 - smooth(x / d); ah = s.last ? .2 * e : .26; af = .16 * e; av = (s.v || 0) * e; } else if (s.k === 'fric') { const r = s.snap ? .008 : .028; af = s.g * smooth(x / r + .15) * smooth(y / .025 + .15); av = s.v ? .42 : 0; lp = s.v ? .55 : 0; }
      else if (s.k === 'rho') { af = s.v < 1 ? .55 : .38; av = .55 * s.v; } else if (s.k === 'nas') av = .5; else if (s.k === 'app') av = s.g;
      T.AV[f] = av; T.AH[f] = ah; T.AF[f] = af; T.LP[f] = lp; T.NZ[f] = s.k === 'nas' ? s.z * V.size : 0; }
    { let i = 0; for (let f = 0; f < nf; f++) { const t = f * HOP / SR; while (i < f0.length - 2 && t > f0[i + 1][0]) i++; const [x0, y0] = f0[i], [x1, y1] = f0[i + 1] || f0[i]; T.F0[f] = y0 + (y1 - y0) * smooth((t - x0) / Math.max(.001, x1 - x0)); } }
    const ease = (A, up, dn) => { let v = A[0]; for (let f = 1; f < nf; f++) { const d = A[f] - v; v += d * (d > 0 ? up : dn); A[f] = v; } }; ease(T.AV, .28, .24); ease(T.LP, .4, .4); ease(T.AH, .5, .35);
    { const g = new Float32Array(nf); for (let f = 0; f < nf; f++) { let n = 0, a = 0; for (let j = -3; j <= 3; j++) if (T.F0[f + j]) { a += T.F0[f + j]; n++; } g[f] = a / n; } T.F0 = g; }
    // nasal colour spreads a little into the vowels next to it
    const nz = new Float32Array(nf); { let v = 0; for (let f = 0; f < nf; f++) { v += ((T.NZ[f] ? 1 : 0) - v) * .22; nz[f] = v; } let w = 0; for (let f = nf - 1; f >= 0; f--) { w += ((T.NZ[f] ? 1 : 0) - w) * .22; nz[f] = Math.max(nz[f], w); } let z = 1400; for (let f = 0; f < nf; f++) { if (T.NZ[f]) z = T.NZ[f]; T.NZ[f] = z; } }
    let sd = 12345; const rnd = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x3fffffff - 1; };
    const Res = () => ({ a: 0, b: 0, c: 0, y1: 0, y2: 0 }), set = (r, f, bw) => { f = Math.min(f, SR * .47); const q = Math.exp(-Math.PI * bw / SR); r.c = -q * q; r.b = 2 * q * Math.cos(2 * Math.PI * f / SR); r.a = 1 - r.b - r.c; }, run = (r, x) => { const y = r.a * x + r.b * r.y1 + r.c * r.y2; r.y2 = r.y1; r.y1 = y; return y; };
    const C = [Res(), Res(), Res(), Res(), Res()], NP = Res(), Z = { a: 1, b: 0, c: 0, x1: 0, x2: 0 }; set(C[3], 3550 * V.size, 260); set(C[4], 4500 * V.size, 380); set(NP, 265, 90);
    let phase = 0, per = SR / 120, tl = 0, lpY = 0, amp = 1, hp = 0, hx = 0, px = 0, pe = 0, seg = 0, bands = [], fl = 0;
    // noise shaped by band-pass filters, each run twice so the hiss has a real peak and no rumble
    const band = ([f, bw, g]) => { f = Math.min(f * (1 + (V.size - 1) * .5), SR * .46); const w = 2 * Math.PI * f / SR, al = Math.sin(w) * bw * 1.35 / (2 * f), a0 = 1 + al; return { b0: al / a0, a1: -2 * Math.cos(w) / a0, a2: (1 - al) / a0, g: g * Math.sqrt(1500 / bw), s: [0, 0, 0, 0, 0, 0, 0, 0] }; };
    const bp = (q, x) => { const z = q.s; for (let h = 0; h < 8; h += 4) { const y = q.b0 * (x - z[h + 1]) - q.a1 * z[h + 2] - q.a2 * z[h + 3]; z[h + 1] = z[h]; z[h] = x; z[h + 3] = z[h + 2]; z[h + 2] = y; x = y; } return x; };
    let avg = T.AV[0], ahg = 0, afg = 0;
    for (let n = 0; n < N; n++) { const f = n / HOP | 0, u = n / HOP - f, at = A => A[f] + (A[f + 1] - A[f]) * u;
      if (n % 12 === 0) { const nn = at(nz); set(C[0], at(T.F1), 62 + 70 * nn); set(C[1], at(T.F2), 85 + 60 * nn); set(C[2], at(T.F3), 140 + 60 * nn);
        // the zero slides away from the nasal pole as the nasal sound starts; on vowels the two cancel
        const zf = 265 + (at(T.NZ) - 265) * nn, q = Math.exp(-Math.PI * (90 + 60 * nn) / SR), c = -q * q, b = 2 * q * Math.cos(2 * Math.PI * zf / SR), a = 1 - b - c; Z.a = 1 / a; Z.b = -b / a; Z.c = -c / a; }
      const t = n / SR; while (seg < segs.length - 1 && t >= segs[seg].t1) seg++; const s = segs[seg]; if (s !== bands.of) { bands = s.n ? s.n.map(band) : bands.map(x => x); bands.of = s; }
      // voice source: one puff of air per cycle, a touch uneven like a real throat
      phase += 1; if (phase >= per) { phase -= per; fl += .05; const wob = 1 + .009 * (Math.sin(t * 2 * Math.PI * 12.7) + Math.sin(t * 2 * Math.PI * 7.1) + Math.sin(t * 2 * Math.PI * 4.7)) / 3 + .006 * rnd(); per = SR / (at(T.F0) * wob); amp = 1 + .05 * rnd(); }
      const op = per * V.oq, z = phase / op; let g = z < 1 ? (2 * z - 3 * z * z) * amp * 1.4 : 0; tl += (g - tl) * V.tilt; g = tl;
      const L = at(T.LP); if (L > .01) { lpY += (g - lpY) * .09; g = g * (1 - L) + lpY * 1.5 * L; } else lpY = g;
      const no = rnd(); avg = at(T.AV); ahg = at(T.AH); afg = at(T.AF);
      let x = g * avg + no * (ahg * .34 + avg * V.breath * (z < 1 ? 1 : .35));
      { const y = Z.a * x + Z.b * Z.x1 + Z.c * Z.x2; Z.x2 = Z.x1; Z.x1 = x; x = run(NP, y); }
      for (let i = 4; i >= 0; i--) x = run(C[i], x);
      let fr = 0; if (afg > .002) { const m = no * (s.v ? (z < 1 ? 1 : .45) : 1); for (const r of bands) fr += bp(r, m) * r.g; fr *= afg; }
      pe = x - .42 * px; px = x; const y = pe * .78 + fr * .62; hp = .985 * (hp + y - hx); hx = y; out[n] = hp; }
    let pk = 0; for (const v of out) pk = Math.max(pk, Math.abs(v)); if (pk) for (let n = 0; n < N; n++) out[n] = Math.tanh(out[n] / pk * 1.25) * .86;
    return { pcm: out, sr: SR, segs };
  }
  function wav({ pcm, sr }) {
    const b = new DataView(new ArrayBuffer(44 + pcm.length * 2)), w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); b.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, sr, true); b.setUint32(28, sr * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, pcm.length * 2, true);
    for (let i = 0; i < pcm.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true); return new Blob([b], { type: 'audio/wav' });
  }
  let cur = null; const cache = new Map();
  function say(text, o = {}) { const k = JSON.stringify([text, o]); let u = cache.get(k); if (!u) { u = URL.createObjectURL(wav(make(text, o))); cache.set(k, u); if (cache.size > 60) { const [q, v] = cache.entries().next().value; URL.revokeObjectURL(v); cache.delete(q); } }
    try { cur && cur.pause(); } catch {} cur = new Audio(u); return cur.play().then(() => true, () => false); }

  // the phone's own French voice, for comparing: Hadzia sounds written the French way. It has no c (θ) and no h (ç).
  function french(text) {
    const M = { i: 'i', e: 'é', a: 'a', 'ə': 'eu', u: 'ou', o: 'ô', p: 'p', b: 'b', t: 't', d: 'd', k: 'k', 'ɡ': 'gu', f: 'f', v: 'v', 'θ': 'ss', s: 'ss', z: 'z', 'ʃ': 'ch', 'ʒ': 'j', 'ç': 'ch', 'ʁ': 'r', m: 'm', n: 'n', 'ŋ': 'n', l: 'l', w: 'w', j: 'y', ts: 'ts', dz: 'dz', 'tʃ': 'tch', 'dʒ': 'dj' };
    return phones(text).map(P => { let s = ''; P.seq.forEach((p, i) => { const nx = P.seq[i + 1]; if (i && p.first) s += ' ';
      let c = M[p.s]; if (p.s === 'ɡ' && nx && !['i', 'e'].includes(nx.s)) c = 'g'; if (p.long) c += p.s === 'a' ? 'â' : ''; if ('mnŋ'.includes(p.s) && !(nx && isV(nx))) c = (p.s === 'm' ? 'mm' : 'nn') + 'e'; else if (!isV(p) && (!nx || nx.first && !isV(nx))) c += 'e'; s += c; }); return s + (P.end === '.' ? '.' : P.end); }).join(' ');
  }
  window.VOICE = { say, make, wav, phones: show, french, stop: () => { try { cur && cur.pause(); } catch {} } };
})();
