/* ===== Sunshine@R · Jam (Labor-Idee „jam“) – Stufe 1: spielbare Pads aus den Slices deiner Spuren =====
   Menü (☰) → „🎹 Jam“ öffnet einen Vollbild-Bildschirm. Jede Audio-Spur des Projekts ist eine Pad-Reihe (4 Spuren je Seite),
   jede Reihe hat vier Slices: bevorzugt an den Anschlägen (Beat-Slicer-Erkennung) aus den ersten vier Takten, sonst im Beat-Raster.
   Tippen spielt den Slice über den Master der DAW (kurze Ein-/Ausblendung gegen Knacken); mehrere Finger gleichzeitig gehen.
   Modus „Einzelschuss“: der Slice klingt zu Ende. Modus „Halten“: er klingt, solange der Finger auf dem Pad liegt.
   Der Jam ändert das Projekt nicht (keine neuen Spuren, kein Undo-Schritt). Aus = kein Menüpunkt, alles wie ohne Labor.
   Später (laut Konzept): Tonart-Einrasten, Spielfläche, Rückblick-Puffer, Loop übernehmen. */
(function () {
  'use strict';
  const { esc, say, safe } = window.SunUtil;
  const N = 4;   /* Spuren je Seite = Reihen; Slices je Spur = Spalten */
  const st = { on: false, root: null, page: 0, mode: 'shot', rows: [], voices: {}, ptr: {} };
  const $ = id => document.getElementById(id);
  const hasDaw = () => typeof dawState !== 'undefined' && !!dawState;   /* dawState ist eine globale Konstante, keine window-Eigenschaft */
  const audioTracks = () => (hasDaw() ? dawState.tracks.filter(t => t.type !== 'midi' && dawState.buffers[t.id]) : []);
  const trim = () => ((hasDaw() && dawState.startOffsetMs) || 0) / 1000;
  const bpm = () => (hasDaw() && +dawState.bpm) || 120;
  const barSec = () => 4 * 60 / bpm();
  const pages = () => Math.max(1, Math.ceil(audioTracks().length / N));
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

  /* ---------- Bildschirm ---------- */
  const SV = b => '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + b + '</svg>';
  function colorOf(c) { return /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : ''; }
  function paint() {
    const el = st.root; if (!el) return;
    const n = audioTracks().length, rows = st.rows;
    const body = !n
      ? '<div class="jm-empty"><b>Noch keine Audio-Spur im Projekt.</b><span>Lade Stems oder Audio-Dateien (Menü ☰ → Import) – danach erscheinen hier ihre Slices als Pads.</span></div>'
      : '<div class="jm-pads">' + rows.map((r, ri) => {
        const col = colorOf(r.color), sty = col ? ' style="--pc:' + esc(col) + '"' : '';
        return '<div class="jm-row"' + sty + '><div class="jm-name" title="' + esc(r.name) + '">' + esc(r.name) + '</div>' +
          [0, 1, 2, 3].map(ci => { const s = r.slices[ci]; return s
            ? '<button type="button" class="jm-pad" data-k="' + ri + ':' + ci + '" data-r="' + ri + '" data-c="' + ci + '" aria-label="' + esc(r.name) + ' Slice ' + (ci + 1) + '"><b>' + (ci + 1) + '</b><small>' + fmtS(s.end - s.start) + '</small></button>'
            : '<div class="jm-pad jm-none" aria-hidden="true"></div>'; }).join('') + '</div>';
      }).join('') + '</div>';
    el.innerHTML = '<div class="jm-h"><button type="button" class="jm-x" data-jm="close" aria-label="Jam schließen">' + SV('<path d="M15 5l-7 7 7 7"/>') + '</button><b>JAM</b>' +
      '<span class="jm-chip jm-st">' + Math.round(bpm()) + ' BPM</span><span class="jm-chip jm-st">' + n + (n === 1 ? ' Spur' : ' Spuren') + '</span><i class="jm-sp"></i>' +
      '<button type="button" class="jm-chip" data-jm="mode" aria-pressed="' + (st.mode === 'hold') + '">' + (st.mode === 'hold' ? 'Halten' : 'Einzelschuss') + '</button>' +
      '<button type="button" class="jm-chip" data-jm="reload">Neu einlesen</button></div>' + body +
      (n > N ? '<div class="jm-f"><button type="button" class="jm-chip" data-jm="prev"' + (st.page ? '' : ' disabled') + '>‹ Zurück</button><span class="jm-st">Seite ' + (st.page + 1) + ' von ' + pages() + '</span><button type="button" class="jm-chip" data-jm="next"' + (st.page < pages() - 1 ? '' : ' disabled') + '>Weiter ›</button></div>' : '') +
      '<div class="jm-note">Stufe 1 · Labor: Pads aus Slices. Tonart-Einrasten, Spielfläche und Rückblick folgen.</div>';
  }
  function open() {
    if (!st.on || st.root) return; safe(() => { const m = $('file-menu'); if (m) m.hidden = true; });
    st.page = 0; build();
    const r = document.createElement('div'); r.id = 'jm-root'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Jam'); document.body.appendChild(r); st.root = r;
    r.addEventListener('click', e => {
      const b = e.target.closest('[data-jm]'); if (!b) return; const k = b.dataset.jm;
      if (k === 'close') close(); else if (k === 'mode') { st.mode = st.mode === 'hold' ? 'shot' : 'hold'; paint(); }
      else if (k === 'reload') { stopAll(); build(); paint(); say('Slices neu eingelesen.'); }
      else if (k === 'prev' && st.page > 0) { stopAll(); st.page--; build(); paint(); } else if (k === 'next' && st.page < pages() - 1) { stopAll(); st.page++; build(); paint(); }
    });
    r.addEventListener('pointerdown', e => {
      const b = e.target.closest('.jm-pad[data-k]'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {}
      st.ptr[e.pointerId] = b.dataset.k; b.classList.add('jm-down'); hit(+b.dataset.r, +b.dataset.c);
    });
    const up = e => { const k = st.ptr[e.pointerId]; if (k == null) return; delete st.ptr[e.pointerId]; const b = r.querySelector('.jm-pad[data-k="' + k + '"]'); if (b) b.classList.remove('jm-down'); if (st.mode === 'hold') stopVoice(k, 0.04); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => r.addEventListener(n, up));
    r.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('keydown', onKey, true); paint();
  }
  const onKey = e => { if (e.key === 'Escape' && st.root) { e.stopPropagation(); close(); } };
  function close() { if (!st.root) return; stopAll(); st.ptr = {}; document.removeEventListener('keydown', onKey, true); try { st.root.remove(); } catch (_) {} st.root = null; }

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
    desc: 'Im Menü (☰) erscheint „🎹 Jam“. Der Bildschirm zeigt deine Audio-Spuren als Pad-Reihen mit je vier Slices (an den Anschlägen geschnitten, sonst im Beat-Raster). Antippen spielt den Slice, mehrere Finger gehen gleichzeitig; „Einzelschuss“ lässt ihn ausklingen, „Halten“ spielt nur solange du drückst. Der Jam verändert dein Projekt nicht. Das ist Stufe 1 – Tonart-Einrasten, Spielfläche und Rückblick-Aufnahme kommen in weiteren Stufen.',
    onChange: setOn });
  window.Jam = { open, close, state: () => ({ on: st.on, open: !!st.root, mode: st.mode, page: st.page, pages: pages(), voices: Object.keys(st.voices), rows: st.rows.map(r => ({ id: r.id, name: r.name, slices: r.slices.map(s => ({ start: s.start, end: s.end })) })) }), _hit: hit };
})();
