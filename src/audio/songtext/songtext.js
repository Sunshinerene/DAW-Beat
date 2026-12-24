/* ===== Sunshine@R · Songtext im Takt (1.96) =====
   Der Text steht an den Songteilen: section.txt = [{ x: Zeile, b?: Einsatz in Schlägen ab Teilanfang }]. Ohne b verteilt lines() die Zeilen gleichmäßig auf den Teil.
   So wandert er beim Umbauen, Zurück, Tempo und Speichern von selbst mit; ändert sich die Einteilung (erkennen, teilen, zusammenlegen), legt carry() ihn nach Zeit neu ab.
   spread() verteilt einen ganzen Text: Überschriften wie [Verse 1] oder [Chorus] (Suno) werden den passenden Songteilen zugeordnet, ohne Überschriften zählen die Absätze.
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
  /* alle Zeilen mit Zeitleisten-Stelle: [{ x, a, z, sec, i }] */
  function lines(id) {
    let bar = 0; const out = []; S().forEach(s => { const a = SunArr.at(bar), z = SunArr.at(bar + s.bars); bar += s.bars; if (id && s.id !== id) return; const B = beats(s); (s.txt || []).forEach((l, i) => out.push({ x: l.x, a: Math.max(0, a + B[i] * beat()), z, sec: s.id, i })); });
    out.forEach((l, i) => { const n = out[i + 1]; if (n && n.sec === l.sec) l.z = n.a; }); return out;
  }
  function carry(fn) {   /* Einteilung ändert sich, der Song nicht: Zeilen nach ihrer Zeit neu zuordnen */
    if (!has()) return fn(); const L = []; let bar = 0; S().forEach(s => { const B = beats(s), auto = (s.txt || []).every(l => l.b == null); (s.txt || []).forEach((l, i) => L.push({ x: l.x, p: bar * 4 + B[i], auto, one: s.id })); bar += s.bars; });
    const r = fn(); let b = 0; S().forEach((s, k) => { const a = b * 4, z = (b + s.bars) * 4, last = k === S().length - 1, M = L.filter(l => (l.p >= a - 0.01 || !k) && (l.p < z - 0.01 || last)); b += s.bars; if (!M.length) { delete s.txt; return; } const T = M.map(l => ({ x: l.x, b: Math.round((l.p - a) * 100) / 100 })); s.txt = T; if (M.every(l => l.auto)) { const q = T.map(t => ({ x: t.x })), B = beats({ bars: s.bars, txt: q }); if (B.every((v, i) => Math.abs(v - T[i].b) < 0.02)) s.txt = q; } }); return r;
  }
  function setLines(id, text) { const s = S().find(x => x.id === id); if (!s) return false; const N = String(text || '').split(/\r?\n/).map(t => t.trim()).filter(Boolean), old = s.txt || []; if (N.join('\n') === old.map(l => l.x).join('\n')) return false; undo(); const keep = N.length === old.length; if (!N.length) delete s.txt; else s.txt = N.map((x, i) => (keep && old[i].b != null ? { x, b: old[i].b } : { x })); return true; }
  function even(id) { const s = S().find(x => x.id === id); if (!s || !s.txt) return; undo(); s.txt = s.txt.map(l => ({ x: l.x })); }

  /* ---------------------------------------------------------------- ganzen Text verteilen */
  const kind = n => { n = String(n).toLowerCase(); return /pre.?(chorus|hook|refrain)|build/.test(n) && !/verse/.test(n) ? 'pre' : /chorus|refrain|hook|drop/.test(n) ? 'refrain' : /verse|vers\b|strophe|part|teil/.test(n) ? 'strophe' : /bridge|brücke|c-teil/.test(n) ? 'bridge' : /intro/.test(n) ? 'intro' : /outro|end/.test(n) ? 'outro' : /instr|break|solo|interlude|zwischen/.test(n) ? 'inst' : ''; };
  function blocks(text) {
    const B = []; let cur = null, tags = false; String(text || '').split(/\r?\n/).forEach(raw => { const t = raw.trim(), m = t.match(/^[[({]\s*([^\])}]{2,40}?)\s*[\])}]:?$/) || t.match(/^((?:pre-?)?(?:chorus|refrain|hook|verse|strophe|part|bridge|intro|outro)\s*\d*)\s*:$/i); if (m) { if (!kind(m[1]) && cur) return; tags = true; cur = { tag: m[1], k: kind(m[1]), l: [] }; B.push(cur); } else if (!t) { if (!tags) cur = null; } else { if (!cur) { cur = { tag: '', k: '', l: [] }; B.push(cur); } cur.l.push(t); } });
    B.forEach((b, i) => { if (!b.l.length && b.k === 'refrain') { const o = B.slice(0, i).reverse().find(q => q.k === 'refrain' && q.l.length); if (o) b.l = o.l.slice(); } }); return B.filter(b => b.l.length);   /* „[Chorus]“ ohne Zeilen = der Refrain von vorhin */
  }
  function spread(text) {
    const num = t => (/\d+/.exec(t) || [''])[0], B = blocks(text), P = S(), n = B.length, m = P.length; if (!n) return null; const K = P.map(s => kind(s.name)), fit = (b, k) => (!b.k ? (k === 'strophe' || k === 'refrain' || k === '' || k === 'bridge' ? 1 : 0.15) : b.k === k ? 3 : (b.k === 'bridge' && (k === 'inst' || k === 'strophe')) || (b.k === 'pre' && k === 'strophe') || !k ? 0.8 : k === 'inst' ? -0.6 : 0.1);
    /* beste Zuordnung in der Reihenfolge des Songs; ein Absatz ohne eigenen Teil hängt sich an den vorigen */
    const f = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(-1e9)), w = Array.from({ length: n + 1 }, () => new Int8Array(m + 1)); for (let j = 0; j <= m; j++) f[0][j] = 0;
    for (let i = 1; i <= n; i++) for (let j = 0; j <= m; j++) { let v = f[i - 1][j] - 1, k = 2; if (j) { const a = f[i - 1][j - 1] + fit(B[i - 1], K[j - 1]) + (B[i - 1].k && B[i - 1].k === K[j - 1] && num(B[i - 1].tag) && num(B[i - 1].tag) === num(P[j - 1].name) ? 0.5 : 0), b = f[i][j - 1]; if (a > v) { v = a; k = 1; } if (b >= v) { v = b; k = 3; } } f[i][j] = v; w[i][j] = k; }
    const to = new Array(n).fill(-1); let i = n, j = m; while (i > 0) { const k = w[i][j]; if (k === 1) { to[i - 1] = j - 1; i--; j--; } else if (k === 3) j--; else i--; } let last = to.find(x => x >= 0); if (last == null) last = 0; for (let q = 0; q < n; q++) { if (to[q] < 0) to[q] = last; last = to[q]; }
    undo(); P.forEach(s => { delete s.txt; }); B.forEach((b, q) => { const s = P[to[q]]; s.txt = (s.txt || []).concat(b.l.map(x => ({ x }))); }); return { blocks: n, parts: new Set(to).size, lines: B.reduce((a, b) => a + b.l.length, 0) };
  }
  const plain = () => S().filter(s => (s.txt || []).length).map(s => '[' + s.name + ']\n' + s.txt.map(l => l.x).join('\n')).join('\n\n');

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
        if (on >= 0) { const l = L[on], e = sc.querySelector('.ly-l.on'), W = e ? e.children : [], d = Math.min(l.z - l.a, 16 * beat()) * 0.9, q = clamp((p - l.a) / d, 0, 1); let len = 0; const cs = Array.from(W, w => (len += w.textContent.length + 1)), k = cs.filter((c, j) => q > 0 && (j ? cs[j - 1] : 0) / len <= q).length; if (k !== words) { words = k; for (let j = 0; j < W.length; j++) W[j].classList.toggle('w', j < k); } }
        const n = L[next], left = n ? (n.a - p) / beat() : 99, show = left <= 4.02 && left > 0 && (on < 0 || L[on].z - L[on].a > 8.5 * beat()); dots.classList.toggle('on', show); if (show) Array.from(dots.children).forEach((x, k) => x.classList.toggle('a', 4 - k <= Math.ceil(left - 0.001)));
      }, lines: () => L, cur: () => cur
    };
    sc.addEventListener('click', e => { const b = e.target.closest('.ly-l'); if (b && o.pick) { free = 0; o.pick(L[+b.dataset.i]); } }); return api;
  }

  window.SunText = { has, lines, beats, carry, setLines, even, spread, blocks, plain, Roll, heard, kind };
})();
