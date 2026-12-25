/* ===== Sunshine@R · Songtext im Takt (1.96 bis 1.98) =====
   Der Text steht an den Songteilen: section.txt = [{ x: Zeile, b?: Einsatz in Schlägen ab Teilanfang (negativ = Auftakt), d?: gesungene Länge in Schlägen, n?: erste Zeile eines Absatzes, Wert = Art, u?: 1 = unsicher, f?: 1 = von Hand gesetzt, g?: 1 = nur geschätzt (schaetzen.js) }].
   Ohne b verteilt lines() die Zeilen gleichmäßig auf den Teil. So wandert der Text beim Umbauen, Zurück, Tempo und Speichern von selbst mit; ändert sich die Einteilung (erkennen, teilen, zusammenlegen), legt carry() ihn nach Zeit neu ab.
   spread() verteilt einen ganzen Text: Überschriften wie [Verse 1] oder [Chorus] (Suno) werden den passenden Songteilen zugeordnet, ohne Überschriften zählen die Absätze. place() legt Zeilen mit bekannter Zeit in die Teile (Einsätze getippt oder aus der Stimme, siehe stimme.js).
   Roll = mitlaufende Anzeige (Songtext-Fenster und Aufnahmen): aktuelle Zeile groß, Wort für Wort eingefärbt, Punkte zählen bis zum Einsatz. */
(function () {
  'use strict';
  const { esc, say, clamp } = window.SunUtil, S = () => dawState.sections, beat = () => 60 / dawState.bpm, undo = () => { if (window.__dawPushUndo) window.__dawPushUndo(); };
  const has = () => S().some(s => (s.txt || []).length);

  /* ---------------------------------------------------------------- Zeiten */
  /* Einsätze eines Teils in Schlägen: gleichmäßig in ganzen Takten, Halb- oder Vierteltakten; getippte bleiben, dazwischen wird aufgeteilt */
  function beats(s) {
    const L = s.txt || [], n = L.length, tot = s.bars * 4; if (!n) return []; let st = 16; while (st > 1 && st * n > tot) st /= 2; if (st * n > tot) st = tot / n; const o = L.map((l, i) => (l.b != null ? l.b : null)); if (o.every(v => v == null)) return o.map((_, i) => i * st);
    for (let i = 0; i < n; i++) { if (o[i] != null) continue; let j = i; while (j < n && o[j] == null) j++; const a = i ? o[i - 1] : 0, z = j < n ? o[j] : tot, k = j - i; for (let m = 0; m < k; m++) o[i + m] = i ? a + (z - a) * (m + 1) / (k + 1) : z * m / k; i = j - 1; } return o;
  }
  const r2 = v => Math.round(v * 100) / 100, meta = l => { const o = {}; if (l.d) o.d = l.d; if (l.n) o.n = l.n; if (l.u) o.u = 1; if (l.f) o.f = 1; if (l.g) o.g = 1; return o; };
  /* alle Zeilen mit Zeitleisten-Stelle: [{ x, a: Beginn, z: nächste Zeile oder Teilende, e: Ende des Gesungenen, set: Einsatz gesetzt (nicht nur geschätzt), sec, i, n, u, f, g }] */
  function lines(id) {
    let bar = 0; const out = []; S().forEach(s => { const a = SunArr.at(bar), z = SunArr.at(bar + s.bars); bar += s.bars; const B = beats(s); (s.txt || []).forEach((l, i) => out.push({ x: l.x, a: Math.max(0, a + B[i] * beat()), z, sec: s.id, i, set: l.b != null && !l.g, d: l.d, n: l.n, u: l.u, f: l.f, g: l.g })); });
    out.forEach((l, i) => { const n = out[i + 1]; if (n && (n.sec === l.sec || n.a < l.z)) l.z = Math.max(l.a, n.a); l.e = l.d ? Math.min(l.z, l.a + l.d * beat()) : l.z; }); return id ? out.filter(l => l.sec === id) : out;
  }
  function carry(fn) {   /* Einteilung ändert sich, der Song nicht: Zeilen nach ihrer Zeit neu zuordnen */
    if (!has()) return fn(); const L = []; let bar = 0; S().forEach(s => { const B = beats(s), auto = (s.txt || []).every(l => l.b == null); (s.txt || []).forEach((l, i) => L.push({ x: l.x, p: bar * 4 + B[i], auto, up: B[i] < 0 ? 4 : 0.01, m: meta(l) })); bar += s.bars; });
    const r = fn(), P = S(), A = []; let b = 0; P.forEach(s => { A.push(b * 4); b += s.bars; }); let k0 = 0; L.forEach(l => { let k = P.length - 1; while (k > 0 && l.p < A[k] - l.up) k--; l.k = k0 = Math.max(k0, k); });
    P.forEach((s, k) => { const M = L.filter(l => l.k === k); if (!M.length) { delete s.txt; return; } const T = M.map(l => ({ x: l.x, b: r2(l.p - A[k]), ...l.m })); s.txt = T; if (M.every(l => l.auto)) { const q = M.map(l => ({ x: l.x, ...l.m })), B = beats({ bars: s.bars, txt: q }); if (B.every((v, i) => Math.abs(v - T[i].b) < 0.02)) s.txt = q; } }); return r;
  }
  /* Zeilen [{ x, t: Zeit in s oder null = noch offen, d (s), n, u, f, g, sec: bisheriger Teil }] in Song-Reihenfolge auf die Teile legen. Auftakte (bis 1 Schlag, am Absatzanfang bis 3) gehören zum folgenden Teil. */
  function place(L) {
    const P = S(), A = []; let b = 0; P.forEach(s => { A.push(SunArr.at(b)); b += s.bars; }); const bt = beat(), old = id => Math.max(0, P.findIndex(s => s.id === id));
    const K = L.map(l => { if (l.t == null) return -1; let k = P.length - 1; const up = (l.n ? 3 : 1) * bt + 0.01; while (k > 0 && l.t < A[k] - up) k--; return k; }); for (let i = 1; i < K.length; i++) if (K[i] >= 0 && K[i - 1] >= 0) K[i] = Math.max(K[i], K[i - 1]);
    for (let i = 0; i < K.length; i++) if (K[i] < 0) { let j = i; while (j < K.length && L[j].t == null) j++; const lo = i ? K[i - 1] : 0, hi = j < K.length ? K[j] : P.length - 1; let c = lo; for (; i < j; i++) K[i] = c = clamp(old(L[i].sec), c, Math.max(c, hi)); i--; }
    P.forEach((s, k) => { const T = []; L.forEach((l, i) => { if (K[i] !== k) return; const o = { x: l.x }; if (l.t != null) { o.b = r2((l.t - A[k]) / bt); if (l.d > 0) o.d = r2(l.d / bt); } if (l.n) o.n = l.n; if (l.u) o.u = 1; if (l.f) o.f = 1; if (l.g) o.g = 1; T.push(o); }); if (T.length) s.txt = T; else delete s.txt; });
  }
  function setLines(id, text) {   /* Text eines Teils ändern; Einsätze bleiben an den Zeilen, die es noch gibt */
    const s = S().find(x => x.id === id); if (!s) return false; const N = String(text || '').split(/\r?\n/).map(t => t.trim()).filter(t => t && !/^(?:[[{][^\]}]*[\]}]\s*)+$/.test(t)), old = s.txt || []; if (N.join('\n') === old.map(l => l.x).join('\n')) return false; undo(); if (!N.length) { delete s.txt; return true; }
    const to = new Array(N.length).fill(-1); let j = 0; N.forEach((x, i) => { const k = old.findIndex((l, q) => q >= j && l.x === x); if (k >= 0 && k - j <= Math.max(2, old.length - N.length + 2)) { to[i] = k; j = k + 1; } });
    for (let i = 0, p = -1; i < N.length; i++) { if (to[i] >= 0) { p = to[i]; continue; } let e = i; while (e < N.length && to[e] < 0) e++; const q = e < N.length ? to[e] : old.length; if (q - p - 1 === e - i) for (let k = i; k < e; k++) to[k] = p + 1 + k - i; i = e - 1; }
    s.txt = N.map((x, i) => (to[i] >= 0 ? { ...old[to[i]], x } : { x })); if (old[0] && old[0].n && !s.txt[0].n) s.txt[0].n = old[0].n; return true;
  }
  function even(id) { const s = S().find(x => x.id === id); if (!s || !s.txt) return; undo(); s.txt = s.txt.map(l => ({ x: l.x, ...(l.n ? { n: l.n } : {}) })); }

  /* ---------------------------------------------------------------- ganzen Text verteilen */
  const kind = n => { n = String(n).toLowerCase(); return /pre.?(chorus|hook|refrain)|\bbuild/.test(n) && !/verse/.test(n) ? 'pre' : /chorus|refrain|\bhook|\bdrop/.test(n) ? 'refrain' : /\bverse|\bvers\b|strophe|^(part|teil)\b|\b(part|teil) ?\d/.test(n) ? 'strophe' : /\bbridge|brücke|c-teil/.test(n) ? 'bridge' : /\bintro/.test(n) ? 'intro' : /\boutro|\bend(e|ing)?\b/.test(n) ? 'outro' : /\binstr|\bbreak|\bsolo\b|interlude|zwischen/.test(n) ? 'inst' : ''; };
  const KNAME = { pre: 'Pre-Chorus', refrain: 'Refrain', strophe: 'Strophe', bridge: 'Bridge', intro: 'Intro', outro: 'Outro', inst: 'Instrumental' }, ABK = { i: 'intro', v: 'strophe', s: 'strophe', c: 'refrain', ch: 'refrain', r: 'refrain', h: 'refrain', b: 'bridge', o: 'outro', pc: 'pre', pr: 'pre' };
  /* Art eines Klammer-Inhalts: „Verse 1“, „Chorus: laut, zweistimmig“, Kürzel wie „I“ oder „V2“. Leer = Regieanweisung wie „Own voice, sad speech“ */
  const tagKind = t => { const h = t.split(/[:,;|–]/)[0], m = /^([a-zäöü]{1,2})\s*-?\s*\d*$/i.exec(h.trim()); return m ? ABK[m[1].toLowerCase()] || '' : kind(h) || (/\b(verse|chorus|refrain|strophe|bridge|hook|intro|outro)\b/i.test(t) ? kind(t) : ''); };
  const HEAD = /^(?:(?:pre|post)[- ]?)?(?:chorus|refrain|hook|verse|vers|strophe|part|teil|bridge|intro|outro)\s*\d*\s*:?$/i;
  /* Beim Kopieren umgebrochene Zeilen wieder zusammensetzen: Fortsetzung beginnt klein, davor steht kein Satzzeichen, und entweder rutschten nur ein paar Wörter herunter oder die Zeile davor war so lang wie die längsten im Text */
  function joins(X) { const up = X.filter(t => /^[^\p{L}]*\p{Lu}/u.test(t)).length; if (X.length < 4 || up < X.length * 0.5) return () => false; const N = X.map(t => t.length).sort((a, b) => a - b), med = N[N.length >> 1], W = N[Math.floor(N.length * 0.93)]; return (p, t) => /^\p{Ll}/u.test(t) && !/[.!?…:;,]["“”')]*$/.test(p) && ((t.split(/\s+/).length <= 3 && p.length >= Math.max(18, med * 0.8)) || (W >= 40 && p.length >= W * 0.78)); }
  function unwrap(T) { const J = joins(T.filter(t => t.x).map(t => t.x)), out = []; let last = ''; T.forEach(t => { const p = out[out.length - 1]; if (t.x && p && p.x && !t.h && J(last, t.x)) p.x += ' ' + t.x; else out.push({ ...t }); last = t.x || ''; }); return out; }
  /* vorhandenen Text aufräumen (ältere Projekte): Regieanweisungen weg, Umbrüche zusammensetzen → true, wenn sich etwas geändert hat */
  function tidy() {
    const L = S().flatMap(s => (s.txt || []).map(l => ({ s, l }))); if (!L.length) return false; if (!L.some(q => q.l.n)) { const v = L.map(q => q.l.x).join('\n'); spread(plain(), true); return lines().map(l => l.x).join('\n') !== v; }
    const J = joins(L.map(q => q.l.x)); let last = '', p = null, n = 0; L.forEach(q => { const x = q.l.x; if (p && !q.l.n && !q.l.f && J(last, x)) { p.x += ' ' + x; delete p.d; q.l.x = null; n++; } else p = q.l; last = x; }); S().forEach(s => { if (!s.txt) return; s.txt = s.txt.filter(l => l.x != null); if (!s.txt.length) delete s.txt; }); return n > 0;
  }
  function blocks(text) {
    const T = []; String(text || '').split(/\r?\n/).forEach(raw => {
      let t = raw.replace(/\*\*|__|^\s*#+\s/g, '').trim(); if (!t) { T.push({ x: '' }); return; } const G = []; t = t.replace(/[[{]([^\]}]{1,160})[\]}]/g, (_, g) => { G.push(g); return ' '; }).replace(/\s+/g, ' ').trim(); const par = /^\(([^()]{2,40})\)$/.exec(t);
      if (HEAD.test(t) || (par && HEAD.test(par[1].trim()))) { G.push((par ? par[1] : t).replace(/:$/, '')); t = ''; } const g = G.find(tagKind); if (g) T.push({ x: '', h: g.trim(), k: tagKind(g) }); if (/[\p{L}\p{N}]/u.test(t)) T.push({ x: t });
    });
    const B = []; let cur = null, tags = false; unwrap(T).forEach(t => { if (t.h) { tags = true; cur = { tag: t.h, k: t.k, l: [] }; B.push(cur); } else if (!t.x) { if (!tags) cur = null; } else { if (!cur) { cur = { tag: '', k: '', l: [] }; B.push(cur); } cur.l.push(t.x); } });
    B.forEach((b, i) => { if (!b.l.length && b.k === 'refrain') { const o = B.slice(0, i).reverse().find(q => q.k === 'refrain' && q.l.length); if (o) b.l = o.l.slice(); } }); return B.filter(b => b.l.length);   /* „[Chorus]“ ohne Zeilen = der Refrain von vorhin */
  }
  function spread(text, quiet) {
    const num = t => (/\d+/.exec(t) || [''])[0], B = blocks(text), P = S(), n = B.length, m = P.length; if (!n) return null; const K = P.map(s => kind(s.name)), fit = (b, k) => (!b.k ? (k === 'strophe' || k === 'refrain' || k === '' || k === 'bridge' ? 1 : 0.15) : b.k === k ? 3 : (b.k === 'bridge' && (k === 'inst' || k === 'strophe')) || (b.k === 'pre' && k === 'strophe') || !k ? 0.8 : k === 'inst' ? -0.6 : 0.1);
    /* beste Zuordnung in der Reihenfolge des Songs; ein Absatz ohne eigenen Teil hängt sich an den vorigen */
    const f = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(-1e9)), w = Array.from({ length: n + 1 }, () => new Int8Array(m + 1)); for (let j = 0; j <= m; j++) f[0][j] = 0;
    for (let i = 1; i <= n; i++) for (let j = 0; j <= m; j++) { let v = f[i - 1][j] - 1, k = 2; if (j) { const a = f[i - 1][j - 1] + fit(B[i - 1], K[j - 1]) + (B[i - 1].k && B[i - 1].k === K[j - 1] && num(B[i - 1].tag) && num(B[i - 1].tag) === num(P[j - 1].name) ? 0.5 : 0), b = f[i][j - 1]; if (a > v) { v = a; k = 1; } if (b >= v) { v = b; k = 3; } } f[i][j] = v; w[i][j] = k; }
    const to = new Array(n).fill(-1); let i = n, j = m; while (i > 0) { const k = w[i][j]; if (k === 1) { to[i - 1] = j - 1; i--; j--; } else if (k === 3) j--; else i--; } let last = to.find(x => x >= 0); if (last == null) last = 0; for (let q = 0; q < n; q++) { if (to[q] < 0) to[q] = last; last = to[q]; }
    if (!quiet) undo(); P.forEach(s => { delete s.txt; }); B.forEach((b, q) => { const s = P[to[q]]; s.txt = (s.txt || []).concat(b.l.map((x, i) => (i ? { x } : { x, n: b.k || 'x' }))); }); return { blocks: n, parts: new Set(to).size, lines: B.reduce((a, b) => a + b.l.length, 0) };
  }
  /* Songteile mit Zeit und Art („Teil 1“ sagt nichts über die Art) */
  const secs = () => { let bar = 0; return S().map(s => { const a = SunArr.at(bar); bar += s.bars; return { id: s.id, a, z: SunArr.at(bar), k: /^(teil|part)\b/i.test(s.name) ? '' : kind(s.name) }; }); };
  const flowCtx = () => { const Q = secs(); return { beat: beat(), end: Q.length ? Q[Q.length - 1].z : 0, secs: Q.filter(s => s.k) }; };
  const timed = L => L.map(l => ({ x: l.x, n: l.n, u: l.u, f: l.f, g: l.g, sec: l.sec, t: l.set || l.g ? l.a : null, p: l.a, d: l.d ? l.d * beat() : 0 }));
  /* Landen beim Verteilen zu viele Zeilen in einem kurzen Teil (schneller als man rappen kann), den Text stattdessen nach Silben über den Song legen */
  function relax() { const Q = secs(), L = lines(); if (!L.length || L.some(l => l.set) || !Q.some(s => { const n = L.filter(l => l.sec === s.id).reduce((a, l) => a + SunAlign.syl(l.x), 0); return n > 8 && (s.z - s.a) / n < 0.13; })) return false; place(SunFlow.all(timed(L), flowCtx())); return true; }
  /* ganzer Text mit Überschriften: nach den eingefügten Absätzen, sonst nach den Songteilen */
  function plain() { const mk = S().some(s => (s.txt || []).some(l => l.n)), cnt = {}, tot = {}, out = []; if (mk) S().forEach(s => (s.txt || []).forEach(l => { if (l.n) tot[l.n] = (tot[l.n] || 0) + 1; })); S().forEach(s => (s.txt || []).forEach((l, i) => { if (mk ? l.n || !out.length : !i) { const k = l.n; if (k) cnt[k] = (cnt[k] || 0) + 1; out.push((out.length ? '\n' : '') + '[' + (mk && KNAME[k] ? KNAME[k] + (tot[k] > 1 ? ' ' + cnt[k] : '') : s.name) + ']'); } out.push(l.x); })); return out.join('\n'); }

  /* ---------------------------------------------------------------- mitlaufende Anzeige */
  /* Stelle, die gerade zu HÖREN ist */
  const heard = () => { const R = window.SunRec && SunRec.active(), c = audioEngine.ctx; return (R ? SunRec.pos() : dawState.playheadSec) - (dawState.isPlaying || R ? (c && c.outputLatency) || 0 : 0); };
  function Roll(host, o) {
    o = o || {}; let L = [], cur = -2, free = 0, words = -1; host.classList.add('ly-roll'); host.innerHTML = '<div class="ly-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="ly-sc"></div>'; const sc = host.lastChild, dots = host.firstChild; ['pointerdown', 'wheel'].forEach(n => sc.addEventListener(n, () => { free = Date.now(); }, { passive: true }));
    const api = {
      set(id) { L = lines(id || null); let s = ''; sc.innerHTML = '<div class="ly-pad"></div>' + L.map((l, i) => { const h = !id && l.sec !== s ? '<div class="ly-h">' + esc((S().find(x => x.id === l.sec) || {}).name || '') + '</div>' : ''; s = l.sec; return h + '<button type="button" class="ly-l" data-i="' + i + '">' + l.x.split(/\s+/).map(w => '<span>' + esc(w) + '</span>').join(' ') + '</button>'; }).join('') + '<div class="ly-pad"></div>'; cur = -2; api.tick(); return L.length; },
      tick() {
        const p = heard(); let i = -1; while (i + 1 < L.length && L[i + 1].a <= p + 0.02) i++; if (i >= 0 && p >= L[i].z) i = -1 - i - 1;   /* negativ: Zeile ist vorbei */ const on = i >= 0 ? i : -1, next = i >= 0 ? i + 1 : i === -1 ? 0 : -i - 1;
        if (i !== cur) { cur = i; words = -1; sc.querySelectorAll('.ly-l').forEach((e, k) => { e.classList.toggle('on', k === on); e.classList.toggle('done', k < (on >= 0 ? on : next)); }); const t = sc.querySelector('.ly-l[data-i="' + (on >= 0 ? on : Math.min(next, L.length - 1)) + '"]'); if (t && Date.now() - free > 4000) sc.scrollTo({ top: t.offsetTop - sc.clientHeight * 0.3, behavior: o.instant ? 'auto' : 'smooth' }); }
        if (on >= 0) { const l = L[on], e = sc.querySelector('.ly-l.on'), W = e ? e.children : [], d = l.d ? Math.max(0.2, l.e - l.a) : Math.min(l.z - l.a, 16 * beat()) * 0.9, q = clamp((p - l.a) / d, 0, 1); let len = 0; const cs = Array.from(W, w => (len += w.textContent.length + 1)), k = cs.filter((c, j) => q > 0 && (j ? cs[j - 1] : 0) / len <= q).length; if (k !== words) { words = k; for (let j = 0; j < W.length; j++) W[j].classList.toggle('w', j < k); } }
        const n = L[next], left = n ? (n.a - p) / beat() : 99, show = left <= 4.02 && left > 0 && (on < 0 || L[on].z - L[on].a > 8.5 * beat() || (L[on].d && p >= L[on].e && n.a - L[on].e > 3.5 * beat())); dots.classList.toggle('on', show); if (show) Array.from(dots.children).forEach((x, k) => x.classList.toggle('a', 4 - k <= Math.ceil(left - 0.001)));
      }, lines: () => L, cur: () => cur
    };
    sc.addEventListener('click', e => { const b = e.target.closest('.ly-l'); if (b && o.pick) { free = 0; o.pick(L[+b.dataset.i]); } }); return api;
  }

  window.SunText = { has, lines, timed, secs, flowCtx, relax, tidy, beats, carry, place, setLines, even, spread, blocks, plain, Roll, heard, kind };
})();
