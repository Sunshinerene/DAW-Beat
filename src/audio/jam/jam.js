/* ===== Sunshine@R · Jam (Labor-Idee „jam“) – Stufe 1: spielbare Pads aus den Slices deiner Spuren =====
   Menü (☰) → „🎹 Jam“ öffnet einen Vollbild-Bildschirm. Jede Audio-Spur des Projekts ist eine Pad-Reihe (4 Spuren je Seite),
   jede Reihe hat vier Slices: bevorzugt an den Anschlägen (Beat-Slicer-Erkennung) aus den ersten vier Takten, sonst im Beat-Raster.
   Tippen spielt den Slice über den Master der DAW (kurze Ein-/Ausblendung gegen Knacken); mehrere Finger gleichzeitig gehen.
   Modus „Einzelschuss“: der Slice klingt zu Ende. Modus „Halten“: er klingt, solange der Finger auf dem Pad liegt.
   Der Jam ändert das Projekt nicht (keine neuen Spuren, kein Undo-Schritt). Aus = kein Menüpunkt, alles wie ohne Labor.
   Stufe 2 (1.71): Ansicht „Fläche“ – eine große Spielfläche für eine gewählte Spur: links/rechts wählt den Slice (vier Spalten),
   hoch/runter die Tonhöhe (±12 Halbtöne, auf Halbtöne eingerastet oder frei). Wischen ändert die Tonhöhe weich, in eine andere Spalte
   wischen spielt deren Slice. „Halten“ wiederholt den Slice, solange der Finger liegt; „Einzelschuss“ spielt ihn einmal.
   Stufe 3 (1.72): Option „Tonart“ – die Tonhöhe rastet auf die Töne der Tonart ein (erkannt aus den Spuren ohne Schlagzeug, Skala wählbar:
   Auto/Dur/Moll/Pentatonik). Mitte = Grundton; die Fläche zeigt die erlaubten Töne als Zeilen mit Notennamen.
   Später (laut Konzept): Rückblick-Puffer, Loop übernehmen. */
(function () {
  'use strict';
  const { esc, say, safe } = window.SunUtil;
  const N = 4;   /* Spuren je Seite = Reihen; Slices je Spur = Spalten */
  const st = { on: false, root: null, page: 0, mode: 'shot', rows: [], voices: {}, ptr: {}, view: 'pads', fsel: null, snap: true, fcache: {}, fv: {}, fp: {}, tonart: false, scale: 'auto', key: null };
  const SEMI = 12;   /* Tonhöhen-Umfang der Fläche: ±12 Halbtöne */
  const rateOf = n => Math.pow(2, n / 12);
  const fmtSemi = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + String(Math.abs(n)).replace('.', ',') + ' HT';   /* HT = Halbtöne */
  const $ = id => document.getElementById(id);
  const hasDaw = () => typeof dawState !== 'undefined' && !!dawState;   /* dawState ist eine globale Konstante, keine window-Eigenschaft */
  const audioTracks = () => (hasDaw() ? dawState.tracks.filter(t => t.type !== 'midi' && dawState.buffers[t.id]) : []);
  const trim = () => ((hasDaw() && dawState.startOffsetMs) || 0) / 1000;
  const bpm = () => (hasDaw() && +dawState.bpm) || 120;
  const barSec = () => 4 * 60 / bpm();
  const pages = () => Math.max(1, Math.ceil(audioTracks().length / N));
  /* Spurnamen kürzen: Haben alle Spuren eine Klammer am Ende („Titel (Drums)“), zeigt die App nur den Klammerinhalt */
  function nameMap() {
    const list = audioTracks(), rx = /\(([^)]+)\)\s*$/, all = list.map(t => t.name || 'Spur'), m = {};
    const ok = all.length > 1 && all.every(n => rx.test(n)) && new Set(all.map(n => rx.exec(n)[1])).size === all.length;
    list.forEach((t, i) => { m[t.id] = ok ? rx.exec(all[i])[1] : all[i]; }); return m;
  }
  const fmtS = s => (s < 10 ? s.toFixed(2) : s.toFixed(1)).replace('.', ',') + ' s';

  /* ---------- Slices bestimmen ---------- */
  /* Schlagzeug-artig? (kurze Spitzen über einem leisen Grundpegel) – nur dann an den Anschlägen schneiden, sonst im Beat-Raster */
  function percussive(buf, t0, end) {
    const sr = buf.sampleRate, d = buf.getChannelData(0), w = Math.max(1, Math.round(sr * 0.01)), a = Math.round(t0 * sr), z = Math.min(d.length, Math.round(end * sr)), env = [];
    for (let i = a; i + w <= z; i += w) { let q = 0; for (let k = 0; k < w; k++) { const v = d[i + k]; q += v * v; } env.push(Math.sqrt(q / w)); }
    if (env.length < 20) return false;
    const so = env.slice().sort((x, y) => x - y), med = so[Math.floor(so.length * 0.5)], p95 = so[Math.floor(so.length * 0.95)];
    return p95 / (med + 1e-5) > 2.2;
  }
  function slicesOf(buf) {
    const c = window.Creative; if (!c || !c.makeSlices || !buf) return [];
    const t0 = Math.min(trim(), Math.max(0, buf.duration - 0.05)), end = Math.min(buf.duration, t0 + 4 * barSec());
    const tr = () => { try { return c.makeSlices(buf, { mode: 'transient', max: N, startSec: t0, endSec: end }); } catch (_) { return []; } };
    const gr = () => { try { return c.makeSlices(buf, { mode: 'grid', bpm: bpm(), grid: 1 / 4, startSec: t0, endSec: Math.min(end, t0 + N * 60 / bpm()), max: N }); } catch (_) { return []; } };
    let s = percussive(buf, t0, end) ? tr() : gr();
    if (s.length < N) { const o = percussive(buf, t0, end) ? gr() : tr(); if (o.length > s.length) s = o; }
    return s.slice(0, N).filter(x => x.end - x.start > 0.02);
  }
  function build() {
    const list = audioTracks(); if (st.page >= pages()) st.page = pages() - 1;
    st.rows = list.slice(st.page * N, st.page * N + N).map(t => { const buf = dawState.buffers[t.id]; return { id: t.id, name: t.name || 'Spur', color: t.color || '', buf, slices: slicesOf(buf) }; });
  }

  /* ---------- Klang ---------- */
  function stopVoice(key, fade) {
    const v = st.voices[key]; if (!v) return; delete st.voices[key];
    try { const ctx = audioEngine.ctx, t = ctx.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + fade); v.src.stop(t + fade + 0.01); } catch (_) {}
    lit(key, false);
  }
  function lit(key, on) { const b = st.root && st.root.querySelector('.jm-pad[data-k="' + key + '"]'); if (b) b.classList.toggle('jm-lit', !!on); }
  async function hit(r, c) {
    const row = st.rows[r], sl = row && row.slices[c]; if (!sl) return null; const key = r + ':' + c;
    try { if (!audioEngine.ctx || audioEngine.ctx.state !== 'running') await audioEngine.ensureCtx(); } catch (_) { return null; }
    const ctx = audioEngine.ctx, len = sl.end - sl.start, t = ctx.currentTime + 0.005;
    stopVoice(key, 0.008);
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = row.buf;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.004);
    g.gain.setValueAtTime(1, t + Math.max(0.005, len - 0.012)); g.gain.linearRampToValueAtTime(0, t + len);
    src.connect(g); g.connect(audioEngine.masterGain || ctx.destination);
    const v = { src, g }; st.voices[key] = v; src.onended = () => { if (st.voices[key] === v) { delete st.voices[key]; lit(key, false); } };
    try { src.start(t, sl.start, len); } catch (_) { delete st.voices[key]; return null; }
    lit(key, true); return key;
  }
  const stopAll = () => Object.keys(st.voices).forEach(k => stopVoice(k, 0.02));

  /* ---------- Fläche (Stufe 2) ---------- */
  function frow() {   /* die gewählte Spur der Fläche samt Slices (je Spur einmal berechnet) */
    const list = audioTracks(); if (!list.length) return null;
    const t = list.find(x => x.id === st.fsel) || list[0]; st.fsel = t.id;
    const buf = dawState.buffers[t.id]; let c = st.fcache[t.id];
    if (!c || c.buf !== buf) c = st.fcache[t.id] = { buf, slices: slicesOf(buf) };
    return { id: t.id, name: t.name || 'Spur', color: t.color || '', buf, slices: c.slices };
  }
  /* Tonart-Einrasten: erlaubte Tonhöhen relativ zum Original (0 = Grundton der Tonart) */
  const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], pmaj: [0, 2, 4, 7, 9], pmin: [0, 3, 5, 7, 10] };
  const SCALE_LBL = { auto: 'Auto', dur: 'Dur', moll: 'Moll', penta: 'Penta' };
  const modeOf = () => (st.key && st.key.mode) || 'major';
  function scaleKind() { const m = modeOf(); return st.scale === 'dur' ? 'major' : st.scale === 'moll' ? 'minor' : st.scale === 'penta' ? (m === 'minor' ? 'pmin' : 'pmaj') : m; }
  function allowed() { const out = []; [-12, 0, 12].forEach(o => SCALES[scaleKind()].forEach(b => { const v = b + o; if (v >= -SEMI && v <= SEMI && out.indexOf(v) < 0) out.push(v); })); return out.sort((a, b) => a - b); }
  function noteName(n) { const N = (window.Creative && window.Creative.NAMES) || ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']; return st.key ? N[(((st.key.root + n) % 12) + 12) % 12] : ''; }
  function detectKeyNow() {   /* Tonart aus den Spuren ohne Schlagzeug (wie im Kreativ-Bereich) */
    const C = window.Creative; if (!C || !C.detectKey) return null;
    const list = audioTracks(), nd = list.filter(t => !/drum|schlag|perc|beat/i.test(t.name || '')), use = (nd.length ? nd : list).slice(0, 6).map(t => dawState.buffers[t.id]);
    try { const k = C.detectKey(use, { maxSec: 60, startSec: trim() }); return k && !k.error ? k : null; } catch (_) { return null; }
  }
  const semisAt = yf => {
    const v = (0.5 - Math.min(1, Math.max(0, yf))) * 2 * SEMI;
    if (st.tonart) { const a = allowed(); return a.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), a[0]); }
    return st.snap ? Math.round(v) : Math.round(v * 10) / 10;
  };
  function fStop(id, fade) {
    const v = st.fv[id]; if (!v) return; delete st.fv[id];
    try { const t = audioEngine.ctx.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + fade); v.src.stop(t + fade + 0.01); } catch (_) {}
  }
  async function fStart(id, c, semis) {
    const row = frow(), sl = row && row.slices[c]; if (!sl) return null;
    try { if (!audioEngine.ctx || audioEngine.ctx.state !== 'running') await audioEngine.ensureCtx(); } catch (_) { return null; }
    const ctx = audioEngine.ctx, len = sl.end - sl.start, t = ctx.currentTime + 0.005, rate = rateOf(semis), loop = st.mode === 'hold';
    fStop(id, 0.012);
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = row.buf; src.playbackRate.value = rate;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.004);
    src.connect(g); g.connect(audioEngine.masterGain || ctx.destination);
    const v = { src, g, c, semis }; st.fv[id] = v; src.onended = () => { if (st.fv[id] === v) delete st.fv[id]; };
    try {
      if (loop) { src.loop = true; src.loopStart = sl.start; src.loopEnd = sl.end; src.start(t, sl.start); }
      else { const dur = len / rate; g.gain.setValueAtTime(1, t + Math.max(0.005, dur - 0.012)); g.gain.linearRampToValueAtTime(0, t + dur); src.start(t, sl.start, len); }
    } catch (_) { delete st.fv[id]; return null; }
    return id;
  }
  function fBend(id, semis) {   /* Tonhöhe weich nachführen, während der Finger wischt */
    const v = st.fv[id]; if (!v) return; v.semis = semis;
    try { v.src.playbackRate.setTargetAtTime(rateOf(semis), audioEngine.ctx.currentTime, 0.02); } catch (_) {}
  }
  const fStopAll = () => { Object.keys(st.fv).forEach(k => fStop(k, 0.02)); st.fp = {}; };

  /* ---------- Bildschirm ---------- */
  const SV = b => '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + b + '</svg>';
  function colorOf(c) { return /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : ''; }
  function padsHtml(n, rows) {
    const nm = nameMap();
    return !n
      ? '<div class="jm-empty"><b>Noch keine Audio-Spur im Projekt.</b><span>Lade Stems oder Audio-Dateien (Menü ☰ → Import) – danach erscheinen hier ihre Slices als Pads.</span></div>'
      : '<div class="jm-pads">' + rows.map((r, ri) => {
        const col = colorOf(r.color), sty = col ? ' style="--pc:' + esc(col) + '"' : '';
        return '<div class="jm-row"' + sty + '><div class="jm-name" title="' + esc(r.name) + '">' + esc(nm[r.id] || r.name) + '</div>' +
          [0, 1, 2, 3].map(ci => { const s = r.slices[ci]; return s
            ? '<button type="button" class="jm-pad" data-k="' + ri + ':' + ci + '" data-r="' + ri + '" data-c="' + ci + '" aria-label="' + esc(r.name) + ' Slice ' + (ci + 1) + '"><b>' + (ci + 1) + '</b><small>' + fmtS(s.end - s.start) + '</small></button>'
            : '<div class="jm-pad jm-none" aria-hidden="true"></div>'; }).join('') + '</div>';
      }).join('') + '</div>';
  }
  function flaecheHtml(n) {
    if (!n) return padsHtml(0, []);
    const row = frow(), col = colorOf(row.color), sty = col ? ' style="--pc:' + esc(col) + '"' : '';
    const nm = nameMap();
    const chips = audioTracks().map(t => { const c = colorOf(t.color); return '<button type="button" class="jm-chip jm-trk-c" data-jm="trk" data-id="' + esc(t.id) + '" title="' + esc(t.name || 'Spur') + '" aria-pressed="' + (t.id === row.id) + '"' + (c ? ' style="--pc:' + esc(c) + '"' : '') + '>' + esc(nm[t.id] || t.name || 'Spur') + '</button>'; }).join('');
    const nts = st.tonart ? allowed().map(v => '<i class="jm-nt' + (v % 12 === 0 ? ' jm-nt-r' : '') + '" style="top:' + ((0.5 - v / (2 * SEMI)) * 100).toFixed(3) + '%" data-n="' + esc(noteName(v) || fmtSemi(v)) + '"></i>').join('') : '';
    const cols = [0, 1, 2, 3].map(ci => { const s = row.slices[ci]; return '<div class="jm-col' + (s ? '' : ' jm-none') + '" data-c="' + ci + '">' + (s ? '<b>' + (ci + 1) + '</b><small>' + fmtS(s.end - s.start) + '</small>' : '') + '</div>'; }).join('');
    return '<div class="jm-trk">' + chips + '</div><div class="jm-fl' + (st.tonart ? ' jm-key' : '') + '"' + sty + ' aria-label="Spielfläche ' + esc(row.name) + '">' + cols + nts +
      '<i class="jm-ax jm-ax-t">+12</i><i class="jm-ax jm-ax-m">0</i><i class="jm-ax jm-ax-b">−12</i></div>';
  }
  function paint() {
    const el = st.root; if (!el) return;
    const n = audioTracks().length, rows = st.rows, fl = st.view === 'flaeche';
    const body = fl ? flaecheHtml(n) : padsHtml(n, rows);
    el.innerHTML = '<div class="jm-h"><button type="button" class="jm-x" data-jm="close" aria-label="Jam schließen">' + SV('<path d="M15 5l-7 7 7 7"/>') + '</button><b>JAM</b>' +
      '<span class="jm-chip jm-st">' + Math.round(bpm()) + ' BPM</span><span class="jm-chip jm-st">' + n + (n === 1 ? ' Spur' : ' Spuren') + '</span><i class="jm-sp"></i>' +
      '<button type="button" class="jm-chip" data-jm="mode" aria-pressed="' + (st.mode === 'hold') + '">' + (st.mode === 'hold' ? 'Halten' : 'Einzelschuss') + '</button>' +
      '<button type="button" class="jm-chip" data-jm="reload">Neu einlesen</button></div>' +
      '<div class="jm-tabs"><button type="button" class="jm-chip" data-jm="view" data-v="pads" aria-pressed="' + !fl + '">Pads</button><button type="button" class="jm-chip" data-jm="view" data-v="flaeche" aria-pressed="' + fl + '">Fläche</button><i class="jm-sp"></i>' +
      (fl ? '<button type="button" class="jm-chip" data-jm="tonart" aria-pressed="' + st.tonart + '" title="Tonhöhe auf die Töne der Tonart einrasten">Tonart' + (st.tonart ? ' · ' + (st.key ? esc(st.key.short) : '…') : '') + '</button>' +
        (st.tonart ? '<button type="button" class="jm-chip" data-jm="skala" title="Tonleiter wechseln">Skala: ' + SCALE_LBL[st.scale] + (st.scale === 'auto' ? ' (' + (modeOf() === 'minor' ? 'Moll' : 'Dur') + ')' : '') + '</button>'
          : '<button type="button" class="jm-chip" data-jm="snap" aria-pressed="' + st.snap + '" title="Tonhöhe auf ganze Halbtöne einrasten">Raster</button>') : '') + '</div>' + body +
      (!fl && n > N ? '<div class="jm-f"><button type="button" class="jm-chip" data-jm="prev"' + (st.page ? '' : ' disabled') + '>‹ Zurück</button><span class="jm-st">Seite ' + (st.page + 1) + ' von ' + pages() + '</span><button type="button" class="jm-chip" data-jm="next"' + (st.page < pages() - 1 ? '' : ' disabled') + '>Weiter ›</button></div>' : '') +
      '<div class="jm-note">' + (fl ? (st.tonart ? 'Links/rechts: Slice · hoch/runter: Ton der Tonart (Mitte = Grundton, ±12 Halbtöne). Die Linien zeigen die erlaubten Töne.' : 'Links/rechts: Slice · hoch/runter: Tonhöhe (±12 Halbtöne). „Tonart“ rastet auf die Töne des Songs ein.') : 'Pads aus Slices. Auf „Fläche“ spielst du eine Spur mit Slice und Tonhöhe.') + '</div>';
  }
  function open() {
    if (!st.on || st.root) return; safe(() => { const m = $('file-menu'); if (m) m.hidden = true; });
    st.page = 0; st.fcache = {}; st.key = null; build();
    const r = document.createElement('div'); r.id = 'jm-root'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Jam'); document.body.appendChild(r); st.root = r;
    r.addEventListener('click', e => {
      const b = e.target.closest('[data-jm]'); if (!b) return; const k = b.dataset.jm;
      if (k === 'close') close(); else if (k === 'mode') { fStopAll(); st.mode = st.mode === 'hold' ? 'shot' : 'hold'; paint(); }
      else if (k === 'reload') { stopAll(); fStopAll(); st.fcache = {}; st.key = null; build(); paint(); say('Slices neu eingelesen.');
        if (st.tonart && st.view === 'flaeche') setTimeout(() => { if (!st.root || !st.tonart) return; st.key = detectKeyNow(); paint(); }, 40); }
      else if (k === 'view') { const v = b.dataset.v === 'flaeche' ? 'flaeche' : 'pads'; if (v !== st.view) { stopAll(); fStopAll(); st.view = v; paint(); } }
      else if (k === 'snap') { st.snap = !st.snap; paint(); }
      else if (k === 'tonart') {
        fStopAll(); st.tonart = !st.tonart; paint();
        if (st.tonart && !st.key) setTimeout(() => { if (!st.root || !st.tonart) return; st.key = detectKeyNow(); if (!st.key) say('Tonart nicht erkannt – es gilt Dur ab dem Grundton.'); paint(); }, 40);
      }
      else if (k === 'skala') { fStopAll(); st.scale = { auto: 'dur', dur: 'moll', moll: 'penta', penta: 'auto' }[st.scale] || 'auto'; paint(); }
      else if (k === 'trk') { fStopAll(); st.fsel = b.dataset.id; paint(); }
      else if (k === 'prev' && st.page > 0) { stopAll(); st.page--; build(); paint(); } else if (k === 'next' && st.page < pages() - 1) { stopAll(); st.page++; build(); paint(); }
    });
    const fpos = (e, fl) => { const q = fl.getBoundingClientRect(), xf = (e.clientX - q.left) / Math.max(1, q.width), yf = (e.clientY - q.top) / Math.max(1, q.height); return { c: Math.min(3, Math.max(0, Math.floor(xf * 4))), s: semisAt(yf), x: Math.min(1, Math.max(0, xf)), y: Math.min(1, Math.max(0, yf)) }; };
    const fMark = (id, p, on) => {   /* Marke unter dem Finger und leuchtende Spalte */
      const fl = r.querySelector('.jm-fl'); if (!fl) return; let d = fl.querySelector('.jm-dot[data-p="' + id + '"]');
      if (!on) { if (d) d.remove(); } else {
        if (!d) { d = document.createElement('div'); d.className = 'jm-dot'; d.dataset.p = id; fl.appendChild(d); }
        d.style.left = (p.x * 100) + '%'; d.style.top = (p.y * 100) + '%'; d.textContent = (st.tonart && noteName(p.s) ? noteName(p.s) + ' · ' : '') + fmtSemi(p.s);
      }
      fl.querySelectorAll('.jm-col').forEach(c => c.classList.toggle('jm-lit', Object.keys(st.fp).some(k => st.fp[k].c === +c.dataset.c)));
    };
    r.addEventListener('pointerdown', e => {
      const fl = e.target.closest('.jm-fl');
      if (fl) {
        e.preventDefault(); try { fl.setPointerCapture(e.pointerId); } catch (_) {}
        const id = 'p' + e.pointerId, p = fpos(e, fl); if (!st.fv[id] && Object.keys(st.fp).length >= 3) return;   /* höchstens drei Finger */
        st.fp[id] = { c: p.c, s: p.s }; fMark(id, p, true); fStart(id, p.c, p.s); return;
      }
      const b = e.target.closest('.jm-pad[data-k]'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {}
      st.ptr[e.pointerId] = b.dataset.k; b.classList.add('jm-down'); hit(+b.dataset.r, +b.dataset.c);
    });
    r.addEventListener('pointermove', e => {
      const id = 'p' + e.pointerId, f = st.fp[id]; if (!f) return; const fl = r.querySelector('.jm-fl'); if (!fl) return; const p = fpos(e, fl);
      if (p.c !== f.c) { f.c = p.c; f.s = p.s; fStart(id, p.c, p.s); } else if (p.s !== f.s) { f.s = p.s; fBend(id, p.s); }
      fMark(id, p, true);
    });
    const fUp = e => { const id = 'p' + e.pointerId; if (!st.fp[id]) return; delete st.fp[id]; fMark(id, null, false); if (st.mode === 'hold') fStop(id, 0.05); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => r.addEventListener(n, fUp));
    const up = e => { const k = st.ptr[e.pointerId]; if (k == null) return; delete st.ptr[e.pointerId]; const b = r.querySelector('.jm-pad[data-k="' + k + '"]'); if (b) b.classList.remove('jm-down'); if (st.mode === 'hold') stopVoice(k, 0.04); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => r.addEventListener(n, up));
    r.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('keydown', onKey, true); paint();
  }
  const onKey = e => { if (e.key === 'Escape' && st.root) { e.stopPropagation(); close(); } };
  function close() { if (!st.root) return; stopAll(); fStopAll(); st.ptr = {}; document.removeEventListener('keydown', onKey, true); try { st.root.remove(); } catch (_) {} st.root = null; }

  /* ---------- Menüpunkt (nur wenn das Labor „jam“ an ist) ---------- */
  function addMenu(tries) {
    if (!st.on || $('btn-jam')) return; const menu = $('file-menu');
    if (!menu) { if (tries > 0) setTimeout(() => addMenu(tries - 1), 250); return; }
    const b = document.createElement('button'); b.type = 'button'; b.id = 'btn-jam'; b.className = 'fm-item'; b.setAttribute('role', 'menuitem'); b.textContent = '🎹 Jam';
    const ref = $('btn-settings'); if (ref && ref.parentNode === menu) menu.insertBefore(b, ref); else menu.appendChild(b); b.addEventListener('click', open);
  }
  function setOn(on) {
    on = !!on; if (on === st.on) return; st.on = on;
    if (on) addMenu(40); else { close(); const b = $('btn-jam'); if (b) b.remove(); }
  }
  Labor.register({ id: 'jam', title: 'Jam: Pads aus deinen Spuren', status: 'beta',
    desc: 'Im Menü (☰) erscheint „🎹 Jam“. Der Bildschirm zeigt deine Audio-Spuren als Pad-Reihen mit je vier Slices (an den Anschlägen geschnitten, sonst im Beat-Raster). Antippen spielt den Slice, mehrere Finger gehen gleichzeitig; „Einzelschuss“ lässt ihn ausklingen, „Halten“ spielt nur solange du drückst. Der Jam verändert dein Projekt nicht. Zusätzlich gibt es die Ansicht „Fläche“: eine große Spielfläche für eine Spur – links/rechts wählt den Slice, hoch/runter die Tonhöhe (±12 Halbtöne, eingerastet oder frei); „Halten“ wiederholt den Slice, solange du drückst. Mit „Tonart“ rastet die Tonhöhe auf die Töne der Tonart des Songs ein (Skala wählbar). Die Rückblick-Aufnahme kommt in einer weiteren Stufe.',
    onChange: setOn });
  window.Jam = { open, close, state: () => ({ on: st.on, open: !!st.root, mode: st.mode, view: st.view, fsel: st.fsel, snap: st.snap, tonart: st.tonart, scale: st.scale, key: st.key ? { root: st.key.root, mode: st.key.mode, short: st.key.short } : null, allowed: allowed(), fvoices: Object.keys(st.fv).map(k => ({ id: k, c: st.fv[k].c, semis: st.fv[k].semis, rate: st.fv[k].src.playbackRate.value, loop: !!st.fv[k].src.loop })), page: st.page, pages: pages(), voices: Object.keys(st.voices), rows: st.rows.map(r => ({ id: r.id, name: r.name, slices: r.slices.map(s => ({ start: s.start, end: s.end })) })) }), _setKey: k => { st.key = k; if (st.root) paint(); }, _hit: hit, _fstart: fStart, _fbend: fBend, _fstop: fStop };
})();
