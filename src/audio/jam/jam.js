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
   Stufe 4 (1.73): „Rückblick“ – solange der Jam offen ist, hört ein Ringpuffer (40 s) mit, was du spielst (nur die Jam-Töne, nicht das Projekt).
   „Rückblick“ holt das zuletzt Gespielte nachträglich: 1/2/4/8 Takte wählbar, Anhören als Schleife, „In DAW-Spur“ legt es als neue Audio-Spur an
   (der einzige Weg, auf dem der Jam das Projekt ändert – mit Rückgängig-Schritt). Außerdem: Grundton der Tonart von Hand wählbar („Original: A“).
   Stufe 6 (1.76): Betriebsart „Dauer“ – ein Tipp startet den Slice als Schleife, die ohne Festhalten weiterläuft, bis du sie wieder antippst
   (je Spur ein Slice; ein anderer Pad derselben Spur löst ihn ab, auf dem Raster wenn „Quant.“ an ist). Die Schleifen laufen über Seiten- und Ansichtswechsel
   weiter, „■ Stopp“ beendet alle. Auf der Fläche bleibt der Ton nach dem Loslassen stehen. So entsteht eine Live-Session; der Rückblick hält sie fest.
   Stufe 5 (1.74): Jam-Takt – eine Uhr (ab dem Öffnen, Tempo aus dem Projekt) mit Schlaganzeige 1-2-3-4 und optionalem Klick; „Quant.“ lässt Pads und Fläche
   erst auf dem nächsten Schlag/Achtel/Sechzehntel starten (Aus/1/4/1/8/1/16). Der Rückblick-Loop beginnt auf Wunsch auf dem ersten Ton („Auf ersten Ton“). */
(function () {
  'use strict';
  const { esc, say, safe } = window.SunUtil;
  const N = 4;   /* Spuren je Seite = Reihen; Slices je Spur = Spalten */
  const st = { on: false, root: null, page: 0, mode: 'shot', rows: [], voices: {}, ptr: {}, view: 'pads', fsel: null, snap: true, fcache: {}, fv: {}, fp: {}, tonart: false, scale: 'auto', key: null, keyRoot: null, rootPick: false, bus: null, rec: null, cap: null, revOpen: false, revBars: 4, revVoice: null, revRot: true, lv: {}, fl: null, q: 'off', click: false, clock: null, nextBeat: 0, tick: null };
  const QPER = { off: 0, '4': 1, '8': 2, '16': 4 }, QLBL = { off: 'Aus', '4': '1/4', '8': '1/8', '16': '1/16' };   /* Schritte je Schlag */
  const REC_SEC = 40;   /* Länge des Rückblick-Ringpuffers */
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
    try { const ctx = audioEngine.ctx, now = ctx.currentTime, t = v.t0 && v.t0 + 0.1 > now ? v.t0 + 0.1 : now;   /* noch nicht gestartet (Quant.): mindestens kurz klingen lassen */
      v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(t > now ? 1 : v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + fade); v.src.stop(t + fade + 0.01); } catch (_) {}
    lit(key, false);
  }
  function lit(key, on) { const b = st.root && st.root.querySelector('.jm-pad[data-k="' + key + '"]'); if (b) b.classList.toggle('jm-lit', !!on); }
  async function hit(r, c) {
    const row = st.rows[r], sl = row && row.slices[c]; if (!sl) return null; const key = r + ':' + c;
    try { if (!audioEngine.ctx || audioEngine.ctx.state !== 'running') await audioEngine.ensureCtx(); } catch (_) { return null; }
    const ctx = audioEngine.ctx, len = sl.end - sl.start, bus = jamBus(), t = startTime(ctx);
    stopVoice(key, 0.008);
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = row.buf;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.004);
    g.gain.setValueAtTime(1, t + Math.max(0.005, len - 0.012)); g.gain.linearRampToValueAtTime(0, t + len);
    src.connect(g); g.connect(bus);
    const v = { src, g, t0: t }; st.voices[key] = v; src.onended = () => { if (st.voices[key] === v) { delete st.voices[key]; lit(key, false); } };
    try { src.start(t, sl.start, len); } catch (_) { delete st.voices[key]; return null; }
    lit(key, true); return key;
  }
  const stopAll = () => Object.keys(st.voices).forEach(k => stopVoice(k, 0.02));

  /* ---------- Jam-Bus und Rückblick-Ringpuffer ---------- */
  function jamBus() {   /* alle Jam-Töne laufen über diesen Bus zum Master – und in den Ringpuffer */
    const ctx = audioEngine.ctx;
    if (!st.bus || st.bus.ctx !== ctx) { const g = ctx.createGain(); g.connect(audioEngine.masterGain || ctx.destination); st.bus = { ctx, g }; st.rec = null; }
    if (!st.clock || st.clock.ctx !== ctx) st.clock = { ctx, t0: ctx.currentTime };
    recStart(); return st.bus.g;
  }
  /* ---------- Dauer: Schleifen laufen weiter, bis sie wieder angetippt werden ---------- */
  const LFADE = 0.012;
  function latchFade(v, at) { try { v.g.gain.cancelScheduledValues(at); v.g.gain.setValueAtTime(at > v.t0 + 0.004 ? 1 : v.g.gain.value, at); v.g.gain.linearRampToValueAtTime(0, at + LFADE); v.src.stop(at + LFADE + 0.01); } catch (_) {} }
  function paintLatch() {
    if (!st.root) return;
    st.root.querySelectorAll('.jm-pad[data-r]').forEach(b => { const row = st.rows[+b.dataset.r], l = row && st.lv[row.id]; b.classList.toggle('jm-on', !!l && l.c === +b.dataset.c); });
    const any = Object.keys(st.lv).length || st.fv.L, sb = st.root.querySelector('[data-jm="stopall"]'); if (sb) sb.hidden = !any;
  }
  async function latchToggle(ri, ci) {
    const row = st.rows[ri], sl = row && row.slices[ci]; if (!sl) return null;
    try { if (!audioEngine.ctx || audioEngine.ctx.state !== 'running') await audioEngine.ensureCtx(); } catch (_) { return null; }
    const ctx = audioEngine.ctx, bus = jamBus(), t = startTime(ctx), old = st.lv[row.id];
    if (old && old.c === ci) { delete st.lv[row.id]; latchFade(old, t); paintLatch(); return 'stop'; }
    if (old) latchFade(old, t);
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = row.buf; src.loop = true; src.loopStart = sl.start; src.loopEnd = sl.end;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.004); src.connect(g); g.connect(bus);
    const v = { src, g, c: ci, t0: t }; st.lv[row.id] = v; src.onended = () => { if (st.lv[row.id] === v) { delete st.lv[row.id]; paintLatch(); } };
    try { src.start(t, sl.start); } catch (_) { delete st.lv[row.id]; return null; }
    paintLatch(); return 'start';
  }
  function latchStopAll(at) {   /* alle Dauer-Schleifen (Pads und Fläche) beenden, auf Wunsch zum nächsten Raster-Punkt */
    const ctx = audioEngine.ctx; if (!ctx) return; const t = at == null ? startTime(ctx) : at;
    Object.keys(st.lv).forEach(k => { latchFade(st.lv[k], t); delete st.lv[k]; });
    if (st.fv.L) { const v = st.fv.L; delete st.fv.L; latchFade(v, t); } st.fl = null;
    if (st.root) { st.root.querySelectorAll('.jm-dot[data-p="L"]').forEach(d => d.remove()); paintLatch(); }
  }

  /* Jam-Takt: Uhr ab dem Öffnen; Startzeit der Töne optional auf dem Raster */
  function startTime(ctx) {
    const now = ctx.currentTime + 0.005, per = QPER[st.q];
    if (!per || !st.clock || st.clock.ctx !== ctx) return now;
    const step = 60 / bpm() / per; return st.clock.t0 + Math.ceil((now - st.clock.t0) / step - 1e-6) * step;
  }
  function beatNow() { const c = st.clock, ctx = audioEngine.ctx; if (!c || !ctx || c.ctx !== ctx) return -1; const b = (ctx.currentTime - c.t0) / (60 / bpm()); return b < 0 ? 0 : Math.floor(b) % 4; }
  function blip(ctx, t, acc) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = acc ? 1500 : 1000;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(acc ? 0.3 : 0.2, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(audioEngine.masterGain || ctx.destination); o.start(t); o.stop(t + 0.06);   /* Klick geht nicht über den Jam-Bus: er landet nie im Rückblick */
  }
  function tick() {
    const ctx = audioEngine.ctx; if (!st.root || !ctx) return;
    const bt = beatNow(); st.root.querySelectorAll('.jm-bt i').forEach((e, i) => { e.classList.toggle('jm-on', i === bt); });
    if (st.click && st.clock && st.clock.ctx === ctx) {
      const per = 60 / bpm();
      for (let g = 0; g < 8; g++) { const t = st.clock.t0 + st.nextBeat * per; if (t > ctx.currentTime + 0.12) break; if (t >= ctx.currentTime - 0.01) blip(ctx, t, st.nextBeat % 4 === 0); st.nextBeat++; }
    }
  }
  function recStart() {
    if (st.rec || !st.bus || !st.root) return; const ctx = st.bus.ctx; if (!ctx.createScriptProcessor) return;
    const sr = ctx.sampleRate, len = Math.round(sr * REC_SEC), sp = ctx.createScriptProcessor(4096, 2, 2), mute = ctx.createGain(); mute.gain.value = 0;
    const r = { sp, mute, L: new Float32Array(len), R: new Float32Array(len), pos: 0, filled: 0, len, sr };
    sp.onaudioprocess = e => {
      const a = e.inputBuffer.getChannelData(0), b = e.inputBuffer.numberOfChannels > 1 ? e.inputBuffer.getChannelData(1) : a, n = a.length;
      const put = (dst, src) => { const first = Math.min(n, r.len - r.pos); dst.set(src.subarray(0, first), r.pos); if (first < n) dst.set(src.subarray(first), 0); };
      put(r.L, a); put(r.R, b); r.pos = (r.pos + n) % r.len; r.filled = Math.min(r.len, r.filled + n);
    };
    try { st.bus.g.connect(sp); sp.connect(mute); mute.connect(ctx.destination); st.rec = r; } catch (_) { st.rec = null; }
  }
  function recStop() { const r = st.rec; st.rec = null; if (!r) return; safe(() => { r.sp.onaudioprocess = null; st.bus.g.disconnect(r.sp); r.sp.disconnect(); r.mute.disconnect(); }); }
  function capture() {   /* das zuletzt Gespielte aus dem Ringpuffer holen (bis zu 40 s) */
    const r = st.rec; if (!r || !r.filled) { st.cap = null; return null; }
    const ctx = st.bus.ctx, n = r.filled, buf = ctx.createBuffer(2, n, r.sr), a = buf.getChannelData(0), b = buf.getChannelData(1), from = (r.pos - n + r.len) % r.len, first = Math.min(n, r.len - from);
    a.set(r.L.subarray(from, from + first), 0); b.set(r.R.subarray(from, from + first), 0);
    if (first < n) { a.set(r.L.subarray(0, n - first), first); b.set(r.R.subarray(0, n - first), first); }
    st.cap = buf; return buf;
  }
  const revBarOptions = () => [1, 2, 4, 8].map(b => ({ b, ok: !!st.cap && st.cap.duration >= b * barSec() * 0.5 }));   /* ab halber Länge wählbar (kürzer = vorn kürzer) */
  function revSel() {   /* gewählter Ausschnitt: die letzten N Takte des Erfassten */
    const c = st.cap; if (!c) return null; const sr = c.sampleRate, want = Math.round(st.revBars * barSec() * sr), n = Math.min(c.length, want), from = c.length - n;
    const out = st.bus.ctx.createBuffer(2, n, sr), t = new Float32Array(n); let peak = 0;
    for (let ch = 0; ch < 2; ch++) { c.copyFromChannel(t, ch, from); out.copyToChannel(t, ch); if (ch === 0) for (let i = 0; i < n; i += 16) { const v = Math.abs(t[i]); if (v > peak) peak = v; } }
    let rot = 0;
    if (st.revRot && peak > 0.0005) {   /* Schleife beginnt am ersten Ton: das Stück davor (Stille) wandert ans Ende, mit kurzer Überblendung an der Naht */
      const thr = Math.max(0.003, peak * 0.12), a0 = out.getChannelData(0); let i0 = 0; while (i0 < n && Math.abs(a0[i0]) < thr) i0++;
      i0 = Math.max(0, i0 - Math.round(0.004 * sr));
      if (i0 > 0 && i0 < n) {
        rot = i0; const xf = Math.min(Math.round(0.006 * sr), i0, n - i0);
        for (let ch = 0; ch < 2; ch++) { const d = out.getChannelData(ch), c2 = Float32Array.from(d); d.set(c2.subarray(i0), 0); d.set(c2.subarray(0, i0), n - i0); const j = n - i0;
          for (let k = 0; k < xf; k++) { const f = k / xf; d[j - xf + k] *= 1 - f; d[j + k] *= f; } }
      }
    }
    return { buf: out, n, sr, peak, dur: n / sr, rot };
  }
  function revStopPlay() { const v = st.revVoice; st.revVoice = null; if (v) safe(() => { v.g.gain.setTargetAtTime(0, audioEngine.ctx.currentTime, 0.02); v.src.stop(audioEngine.ctx.currentTime + 0.12); }); }
  async function revPlay() {
    if (st.revVoice) { revStopPlay(); paint(); return; } const sel = revSel(); if (!sel || sel.peak < 0.0005) return;
    try { if (!audioEngine.ctx || audioEngine.ctx.state !== 'running') await audioEngine.ensureCtx(); } catch (_) { return; }
    const ctx = audioEngine.ctx, src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = sel.buf; src.loop = true; g.gain.value = 1; src.connect(g); g.connect(audioEngine.masterGain || ctx.destination);
    const v = { src, g }; st.revVoice = v; src.onended = () => { if (st.revVoice === v) { st.revVoice = null; paint(); } }; src.start(); paint();
  }
  function revToTrack() {   /* der einzige Weg, auf dem der Jam das Projekt ändert: neue Audio-Spur mit Rückgängig-Schritt */
    const sel = revSel(); if (!sel || sel.peak < 0.0005) { say('Nichts zu übernehmen – spiele erst etwas im Jam.'); return; }
    safe(() => window.__dawPushUndo && window.__dawPushUndo());
    const ctx = st.bus.ctx, pre = Math.round(trim() * sel.sr), out = ctx.createBuffer(2, sel.n + pre, sel.sr);
    for (let ch = 0; ch < 2; ch++) out.getChannelData(ch).set(sel.buf.getChannelData(ch), pre);
    const tr = createTrack('audio', ('Jam-Loop ' + st.revBars + ' Takt' + (st.revBars === 1 ? '' : 'e')).slice(0, 28)); dawState.buffers[tr.id] = out;
    safe(() => typeof renumberTracks === 'function' && renumberTracks());
    dawState.tracks.forEach(t => safe(() => audioEngine.ensureTrackNode(t)));
    safe(() => renderMultiTrackLanes()); safe(() => renderVerticalMixer()); safe(() => audioEngine.syncAudioParams && audioEngine.syncAudioParams());
    say('Neue Spur „' + tr.name + '“ angelegt.'); revStopPlay(); st.revOpen = false; build(); paint();
    return tr.id;
  }
  function drawWave() {
    const cv = st.root && st.root.querySelector('.jm-rev-c'), sel = revSel(); if (!cv || !sel) return; const g = cv.getContext('2d'), W = cv.width, H = cv.height, d = sel.buf.getChannelData(0), step = Math.max(1, Math.floor(d.length / W));
    g.clearRect(0, 0, W, H); g.fillStyle = getComputedStyle(cv).color || '#fff';
    for (let x = 0; x < W; x++) { let mx = 0; const a = x * step, z = Math.min(d.length, a + step); for (let i = a; i < z; i += 4) { const v = Math.abs(d[i]); if (v > mx) mx = v; } const h = Math.max(1, mx * H * 0.95); g.fillRect(x, (H - h) / 2, 1, h); }
    /* Taktstriche */
    g.fillStyle = 'rgba(255,255,255,.28)'; const bars = sel.dur / barSec(); for (let k = 0; k <= Math.floor(bars + 0.001); k++) g.fillRect(Math.min(W - 1, Math.round(W * k * barSec() / sel.dur)), 0, 1, H);
  }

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
  const rootOf = () => (st.keyRoot != null ? st.keyRoot : (st.key ? st.key.root : null));
  const modeOf = () => (st.key && st.key.mode) || 'major';
  function scaleKind() { const m = modeOf(); return st.scale === 'dur' ? 'major' : st.scale === 'moll' ? 'minor' : st.scale === 'penta' ? (m === 'minor' ? 'pmin' : 'pmaj') : m; }
  function allowed() { const out = []; [-12, 0, 12].forEach(o => SCALES[scaleKind()].forEach(b => { const v = b + o; if (v >= -SEMI && v <= SEMI && out.indexOf(v) < 0) out.push(v); })); return out.sort((a, b) => a - b); }
  const NOTES = () => (window.Creative && window.Creative.NAMES) || ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  function noteName(n) { const r = rootOf(); return r == null ? '' : NOTES()[(((r + n) % 12) + 12) % 12]; }
  const keyShort = () => { const r = rootOf(); return r == null ? '…' : NOTES()[r] + (modeOf() === 'minor' ? 'm' : ''); };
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
    try { const now = audioEngine.ctx.currentTime, t = v.t0 && v.t0 + 0.1 > now ? v.t0 + 0.1 : now; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(t > now ? 1 : v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + fade); v.src.stop(t + fade + 0.01); } catch (_) {}
  }
  async function fStart(id, c, semis) {
    const row = frow(), sl = row && row.slices[c]; if (!sl) return null;
    try { if (!audioEngine.ctx || audioEngine.ctx.state !== 'running') await audioEngine.ensureCtx(); } catch (_) { return null; }
    const ctx = audioEngine.ctx, len = sl.end - sl.start, bus = jamBus(), t = startTime(ctx), rate = rateOf(semis), loop = st.mode !== 'shot';
    fStop(id, 0.012);
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = row.buf; src.playbackRate.value = rate;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.004);
    src.connect(g); g.connect(bus);
    const v = { src, g, c, semis, t0: t }; st.fv[id] = v; src.onended = () => { if (st.fv[id] === v) { delete st.fv[id]; paintLatch(); } };
    try {
      if (loop) { src.loop = true; src.loopStart = sl.start; src.loopEnd = sl.end; src.start(t, sl.start); }
      else { const dur = len / rate; g.gain.setValueAtTime(1, t + Math.max(0.005, dur - 0.012)); g.gain.linearRampToValueAtTime(0, t + dur); src.start(t, sl.start, len); }
    } catch (_) { delete st.fv[id]; return null; }
    if (id === 'L') paintLatch();
    return id;
  }
  function fBend(id, semis) {   /* Tonhöhe weich nachführen, während der Finger wischt */
    const v = st.fv[id]; if (!v) return; v.semis = semis;
    try { v.src.playbackRate.setTargetAtTime(rateOf(semis), audioEngine.ctx.currentTime, 0.02); } catch (_) {}
  }
  const fStopAll = () => { Object.keys(st.fv).forEach(k => fStop(k, 0.02)); st.fp = {}; st.fl = null; if (st.root) { st.root.querySelectorAll('.jm-dot[data-p="L"]').forEach(d => d.remove()); paintLatch(); } };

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
      (st.fv.L && st.fl ? '<div class="jm-dot jm-held" data-p="L" style="left:' + (st.fl.x * 100) + '%;top:' + (st.fl.y * 100) + '%">' + esc((st.tonart && noteName(st.fl.s) ? noteName(st.fl.s) + ' · ' : '') + fmtSemi(st.fl.s)) + '</div>' : '') + '<i class="jm-ax jm-ax-t">+12</i><i class="jm-ax jm-ax-m">0</i><i class="jm-ax jm-ax-b">−12</i></div>';
  }
  function paint() {
    const el = st.root; if (!el) return;
    const n = audioTracks().length, rows = st.rows, fl = st.view === 'flaeche';
    const body = fl ? flaecheHtml(n) : padsHtml(n, rows);
    el.innerHTML = '<div class="jm-h"><button type="button" class="jm-x" data-jm="close" aria-label="Jam schließen">' + SV('<path d="M15 5l-7 7 7 7"/>') + '</button><b>JAM</b>' +
      '<span class="jm-chip jm-st">' + Math.round(bpm()) + ' BPM</span><span class="jm-chip jm-st">' + n + (n === 1 ? ' Spur' : ' Spuren') + '</span><i class="jm-sp"></i>' +
      '<button type="button" class="jm-chip" data-jm="mode" aria-pressed="' + (st.mode !== 'shot') + '" title="Einzelschuss: einmal · Halten: solange du drückst · Dauer: Schleife läuft, bis du wieder tippst">' + ({ shot: 'Einzelschuss', hold: 'Halten', dauer: 'Dauer' }[st.mode] || 'Einzelschuss') + '</button>' +
      '<button type="button" class="jm-chip" data-jm="reload">Neu einlesen</button>' + (st.rec ? '<button type="button" class="jm-chip" data-jm="rev" aria-pressed="' + st.revOpen + '" title="Das zuletzt Gespielte nachträglich festhalten">⏪ Rückblick</button>' : '') + '</div>' +
      '<div class="jm-tabs"><button type="button" class="jm-chip" data-jm="view" data-v="pads" aria-pressed="' + !fl + '">Pads</button><button type="button" class="jm-chip" data-jm="view" data-v="flaeche" aria-pressed="' + fl + '">Fläche</button><i class="jm-sp"></i>' +
      (fl ? '<button type="button" class="jm-chip" data-jm="tonart" aria-pressed="' + st.tonart + '" title="Tonhöhe auf die Töne der Tonart einrasten">Tonart' + (st.tonart ? ' · ' + esc(keyShort()) : '') + '</button>' +
        (st.tonart ? '<button type="button" class="jm-chip" data-jm="root" aria-pressed="' + st.rootPick + '" title="Welcher Ton ist die Originaltonhöhe (Mitte)?">Original: ' + esc(rootOf() == null ? '?' : NOTES()[rootOf()]) + (st.keyRoot == null ? ' (Auto)' : '') + '</button><button type="button" class="jm-chip" data-jm="skala" title="Tonleiter wechseln">Skala: ' + SCALE_LBL[st.scale] + (st.scale === 'auto' ? ' (' + (modeOf() === 'minor' ? 'Moll' : 'Dur') + ')' : '') + '</button>'
          : '<button type="button" class="jm-chip" data-jm="snap" aria-pressed="' + st.snap + '" title="Tonhöhe auf ganze Halbtöne einrasten">Raster</button>') : '') + '<button type="button" class="jm-chip" data-jm="q" aria-pressed="' + (st.q !== 'off') + '" title="Töne starten erst auf dem nächsten Schlag, Achtel oder Sechzehntel">Quant.: ' + QLBL[st.q] + '</button><button type="button" class="jm-chip jm-stop" data-jm="stopall' + (Object.keys(st.lv).length || st.fv.L ? '' : '" hidden="') + '" title="Alle Dauer-Schleifen beenden (auf dem Raster, wenn Quant. an ist)">■ Stopp</button><button type="button" class="jm-chip" data-jm="click" aria-pressed="' + st.click + '" title="Klick auf jedem Schlag (nicht im Rückblick)">Klick</button><span class="jm-bt" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div>' + (fl && st.tonart && st.rootPick ? '<div class="jm-roots">' + NOTES().map((nm, i) => '<button type="button" class="jm-chip" data-jm="setroot" data-r="' + i + '" aria-pressed="' + (st.keyRoot === i) + '">' + esc(nm) + '</button>').join('') + '<button type="button" class="jm-chip" data-jm="setroot" data-r="auto" aria-pressed="' + (st.keyRoot == null) + '">Auto</button></div>' : '') + body +
      (!fl && n > N ? '<div class="jm-f"><button type="button" class="jm-chip" data-jm="prev"' + (st.page ? '' : ' disabled') + '>‹ Zurück</button><span class="jm-st">Seite ' + (st.page + 1) + ' von ' + pages() + '</span><button type="button" class="jm-chip" data-jm="next"' + (st.page < pages() - 1 ? '' : ' disabled') + '>Weiter ›</button></div>' : '') +
      '<div class="jm-note">' + (fl ? (st.tonart ? 'Links/rechts: Slice · hoch/runter: Ton der Tonart (Mitte = Originaltonhöhe, ±12 Halbtöne). Die Linien zeigen die erlaubten Töne.' : 'Links/rechts: Slice · hoch/runter: Tonhöhe (±12 Halbtöne). „Tonart“ rastet auf die Töne des Songs ein.') : 'Pads aus Slices. Auf „Fläche“ spielst du eine Spur mit Slice und Tonhöhe.') + '</div>' + revHtml();
    if (st.revOpen) drawWave();
    paintLatch();
  }
  function revHtml() {
    if (!st.revOpen) return ''; const sel = revSel(), opts = revBarOptions();
    const quiet = !sel || sel.peak < 0.0005;
    return '<div class="jm-rev" role="group" aria-label="Rückblick"><div class="jm-rev-h"><b>⏪ Rückblick</b><span class="jm-st">' + (sel ? sel.dur.toFixed(1).replace('.', ',') + ' s' : '–') + '</span><i class="jm-sp"></i><button type="button" class="jm-chip" data-jm="revagain" title="Jetzt neu erfassen">Neu erfassen</button><button type="button" class="jm-x jm-x-s" data-jm="revx" aria-label="Rückblick schließen">' + SV('<path d="M6 6l12 12M18 6L6 18"/>') + '</button></div>' +
      (quiet ? '<div class="jm-rev-q">Im Ausschnitt ist nichts zu hören. Spiele etwas im Jam und tippe dann „Neu erfassen“.</div>' : '<canvas class="jm-rev-c" width="640" height="88"></canvas>') +
      '<div class="jm-rev-l"><span class="jm-st">Länge</span>' + opts.map(o => '<button type="button" class="jm-chip" data-jm="revbars" data-b="' + o.b + '" aria-pressed="' + (st.revBars === o.b) + '"' + (o.ok ? '' : ' disabled') + '>' + o.b + (o.b === 1 ? ' Takt' : ' Takte') + '</button>').join('') + '</div>' +
      '<div class="jm-rev-l"><button type="button" class="jm-chip" data-jm="revrot" aria-pressed="' + st.revRot + '" title="Die Schleife beginnt am ersten Ton, die Stille davor wandert ans Ende">Auf ersten Ton</button></div>' +
      '<div class="jm-rev-b"><button type="button" class="jm-chip jm-big" data-jm="revplay"' + (quiet ? ' disabled' : '') + ' aria-pressed="' + !!st.revVoice + '">' + (st.revVoice ? '■ Stopp' : '▶ Anhören (Schleife)') + '</button><button type="button" class="jm-chip jm-big" data-jm="revnew"' + (quiet ? ' disabled' : '') + '>＋ In DAW-Spur</button></div></div>';
  }
  function open() {
    if (!st.on || st.root) return; safe(() => { const m = $('file-menu'); if (m) m.hidden = true; });
    st.page = 0; st.fcache = {}; st.key = null; build();
    const r = document.createElement('div'); r.id = 'jm-root'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Jam'); document.body.appendChild(r); st.root = r;
    r.addEventListener('click', e => {
      const b = e.target.closest('[data-jm]'); if (!b) return; const k = b.dataset.jm;
      if (k === 'close') close(); else if (k === 'mode') { fStopAll(); st.mode = { shot: 'hold', hold: 'dauer', dauer: 'shot' }[st.mode] || 'shot'; paint(); }
      else if (k === 'stopall') { latchStopAll(); }
      else if (k === 'reload') { stopAll(); latchStopAll(0); fStopAll(); st.fcache = {}; st.key = null; build(); paint(); say('Slices neu eingelesen.');
        if (st.tonart && st.view === 'flaeche') setTimeout(() => { if (!st.root || !st.tonart) return; st.key = detectKeyNow(); paint(); }, 40); }
      else if (k === 'view') { const v = b.dataset.v === 'flaeche' ? 'flaeche' : 'pads'; if (v !== st.view) { stopAll(); fStopAll(); st.view = v; paint(); } }
      else if (k === 'snap') { st.snap = !st.snap; paint(); }
      else if (k === 'tonart') {
        fStopAll(); st.tonart = !st.tonart; paint();
        if (st.tonart && !st.key) setTimeout(() => { if (!st.root || !st.tonart) return; st.key = detectKeyNow(); if (!st.key) say('Tonart nicht erkannt – es gilt Dur ab dem Grundton.'); paint(); }, 40);
      }
      else if (k === 'root') { st.rootPick = !st.rootPick; paint(); }
      else if (k === 'setroot') { st.keyRoot = b.dataset.r === 'auto' ? null : +b.dataset.r; st.rootPick = false; fStopAll(); paint(); }
      else if (k === 'rev') {
        if (st.revOpen) { revStopPlay(); st.revOpen = false; } else {
          capture(); st.revOpen = true; const ok = revBarOptions().filter(o => o.ok && o.b <= st.revBars).pop(); st.revBars = ok ? ok.b : 1;
        } paint();
      }
      else if (k === 'revx') { revStopPlay(); st.revOpen = false; paint(); }
      else if (k === 'revagain') { revStopPlay(); capture(); paint(); }
      else if (k === 'revbars') { revStopPlay(); st.revBars = +b.dataset.b || 4; paint(); }
      else if (k === 'revrot') { revStopPlay(); st.revRot = !st.revRot; paint(); }
      else if (k === 'q') { st.q = { off: '4', '4': '8', '8': '16', '16': 'off' }[st.q] || 'off'; paint(); }
      else if (k === 'click') { st.click = !st.click; if (st.click && st.clock && audioEngine.ctx) st.nextBeat = Math.ceil((audioEngine.ctx.currentTime - st.clock.t0) / (60 / bpm())); paint(); }
      else if (k === 'revplay') revPlay();
      else if (k === 'revnew') revToTrack();
      else if (k === 'skala') { fStopAll(); st.scale = { auto: 'dur', dur: 'moll', moll: 'penta', penta: 'auto' }[st.scale] || 'auto'; paint(); }
      else if (k === 'trk') { fStopAll(); st.fsel = b.dataset.id; paint(); }
      else if (k === 'prev' && st.page > 0) { stopAll(); st.page--; build(); paint(); } else if (k === 'next' && st.page < pages() - 1) { stopAll(); st.page++; build(); paint(); }
    });
    const fpos = (e, fl) => { const q = fl.getBoundingClientRect(), xf = (e.clientX - q.left) / Math.max(1, q.width), yf = (e.clientY - q.top) / Math.max(1, q.height); return { c: Math.min(3, Math.max(0, Math.floor(xf * 4))), s: semisAt(yf), x: Math.min(1, Math.max(0, xf)), y: Math.min(1, Math.max(0, yf)) }; };
    const fMark = (id, p, on) => {   /* Marke unter dem Finger und leuchtende Spalte */
      const fl = r.querySelector('.jm-fl'); if (!fl) return; let d = fl.querySelector('.jm-dot[data-p="' + id + '"]');
      if (on === 'keep') { /* Dauer: Marke bleibt, solange die Schleife läuft */ } else if (!on) { if (d) d.remove(); } else {
        if (!d) { d = document.createElement('div'); d.className = 'jm-dot'; d.dataset.p = id; fl.appendChild(d); }
        d.style.left = (p.x * 100) + '%'; d.style.top = (p.y * 100) + '%'; d.textContent = (st.tonart && noteName(p.s) ? noteName(p.s) + ' · ' : '') + fmtSemi(p.s);
      }
      fl.querySelectorAll('.jm-col').forEach(c => c.classList.toggle('jm-lit', Object.keys(st.fp).some(k => st.fp[k].c === +c.dataset.c) || (!!st.fv.L && st.fv.L.c === +c.dataset.c)));
    };
    r.addEventListener('pointerdown', e => {
      const fl = e.target.closest('.jm-fl');
      if (fl) {
        e.preventDefault(); try { fl.setPointerCapture(e.pointerId); } catch (_) {}
        const id = 'p' + e.pointerId, p = fpos(e, fl), dauer = st.mode === 'dauer'; if (!st.fv[id] && Object.keys(st.fp).length >= 3) return;   /* höchstens drei Finger */
        if (dauer && Object.keys(st.fp).length) return;   /* Dauer: ein Finger steuert die eine Schleife */
        const vid = dauer ? 'L' : id; st.fp[id] = { c: p.c, s: p.s, vid }; fMark(vid, p, true); fStart(vid, p.c, p.s).then(() => paintLatch()); if (dauer) st.fl = { x: p.x, y: p.y, s: p.s }; return;
      }
      const b = e.target.closest('.jm-pad[data-k]'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {}
      st.ptr[e.pointerId] = b.dataset.k; b.classList.add('jm-down'); if (st.mode === 'dauer') latchToggle(+b.dataset.r, +b.dataset.c); else hit(+b.dataset.r, +b.dataset.c);
    });
    r.addEventListener('pointermove', e => {
      const id = 'p' + e.pointerId, f = st.fp[id]; if (!f) return; const fl = r.querySelector('.jm-fl'); if (!fl) return; const p = fpos(e, fl);
      if (p.c !== f.c) { f.c = p.c; f.s = p.s; fStart(f.vid, p.c, p.s); } else if (p.s !== f.s) { f.s = p.s; fBend(f.vid, p.s); }
      fMark(f.vid, p, true); if (f.vid === 'L') st.fl = { x: p.x, y: p.y, s: p.s };
    });
    const fUp = e => { const id = 'p' + e.pointerId, f = st.fp[id]; if (!f) return; delete st.fp[id]; if (f.vid === 'L') { fMark('L', null, 'keep'); return; } fMark(f.vid, null, false); if (st.mode === 'hold') fStop(f.vid, 0.05); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => r.addEventListener(n, fUp));
    const up = e => { const k = st.ptr[e.pointerId]; if (k == null) return; delete st.ptr[e.pointerId]; const b = r.querySelector('.jm-pad[data-k="' + k + '"]'); if (b) b.classList.remove('jm-down'); if (st.mode === 'hold') stopVoice(k, 0.04); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => r.addEventListener(n, up));
    r.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('keydown', onKey, true); paint();
    st.tick = setInterval(tick, 40);
    Promise.resolve().then(() => audioEngine.ensureCtx && audioEngine.ensureCtx()).then(() => { if (st.root) { jamBus(); paint(); } }).catch(() => {});   /* ab jetzt hört der Rückblick-Ringpuffer mit */
  }
  const onKey = e => { if (e.key === 'Escape' && st.root) { e.stopPropagation(); close(); } };
  function close() { if (!st.root) return; clearInterval(st.tick); st.tick = null; stopAll(); latchStopAll(0); fStopAll(); revStopPlay(); st.revOpen = false; recStop(); st.cap = null; st.ptr = {}; document.removeEventListener('keydown', onKey, true); try { st.root.remove(); } catch (_) {} st.root = null; }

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
  Labor.register({ id: 'jam', title: 'Jam: Pads aus deinen Spuren', status: 'beta', nurBeta: true,   // Funktionen und Handling werden überarbeitet; erst danach in die Haupt-App
   
    desc: 'Im Menü (☰) erscheint „🎹 Jam“. Der Bildschirm zeigt deine Audio-Spuren als Pad-Reihen mit je vier Slices (an den Anschlägen geschnitten, sonst im Beat-Raster). Antippen spielt den Slice, mehrere Finger gehen gleichzeitig; „Einzelschuss“ lässt ihn ausklingen, „Halten“ spielt nur solange du drückst. Der Jam verändert dein Projekt nicht. Zusätzlich gibt es die Ansicht „Fläche“: eine große Spielfläche für eine Spur – links/rechts wählt den Slice, hoch/runter die Tonhöhe (±12 Halbtöne, eingerastet oder frei); „Halten“ wiederholt den Slice, solange du drückst. „Quant.“ lässt die Töne erst auf dem nächsten Schlag starten, ein Klick und eine Schlaganzeige geben den Takt vor. „Dauer“ lässt eine Schleife ohne Festhalten laufen, bis du wieder tippst (Live-Session). Mit „Tonart“ rastet die Tonhöhe auf die Töne der Tonart des Songs ein (Skala und Originalton wählbar). „⏪ Rückblick“ hält das zuletzt Gespielte nachträglich fest (1–8 Takte): anhören als Schleife oder „In DAW-Spur“ als neue Audio-Spur anlegen – nur dabei ändert der Jam dein Projekt.',
    onChange: setOn });
  window.Jam = { open, close, state: () => ({ on: st.on, open: !!st.root, mode: st.mode, view: st.view, fsel: st.fsel, snap: st.snap, tonart: st.tonart, scale: st.scale, keyRoot: st.keyRoot, rec: st.rec ? { on: true, sec: st.rec.filled / st.rec.sr } : null, latched: Object.keys(st.lv).map(k => ({ id: k, c: st.lv[k].c, t0: st.lv[k].t0 })), fl: st.fl, q: st.q, click: st.click, clockT0: st.clock ? st.clock.t0 : null, beat: 60 / bpm(), revRot: st.revRot, vt0: Object.keys(st.voices).map(k => st.voices[k].t0), revOpen: st.revOpen, revBars: st.revBars, revPlaying: !!st.revVoice, cap: st.cap ? st.cap.duration : 0, key: st.key ? { root: st.key.root, mode: st.key.mode, short: st.key.short } : null, allowed: allowed(), fvoices: Object.keys(st.fv).map(k => ({ id: k, t0: st.fv[k].t0, c: st.fv[k].c, semis: st.fv[k].semis, rate: st.fv[k].src.playbackRate.value, loop: !!st.fv[k].src.loop })), page: st.page, pages: pages(), voices: Object.keys(st.voices), rows: st.rows.map(r => ({ id: r.id, name: r.name, slices: r.slices.map(s => ({ start: s.start, end: s.end })) })) }), _capture: capture, _revSel: () => { const x = revSel(); if (!x) return null; const d = x.buf.getChannelData(0), m = Math.round(0.05 * x.sr); let h = 0; for (let i = 0; i < m && i < x.n; i++) h = Math.max(h, Math.abs(d[i])); return { n: x.n, peak: x.peak, dur: x.dur, rot: x.rot, head: h }; }, _latch: latchToggle, _stopall: latchStopAll, _setKey: k => { st.key = k; if (st.root) paint(); }, _hit: hit, _fstart: fStart, _fbend: fBend, _fstop: fStop };
})();
