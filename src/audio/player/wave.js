/* ===== Sunshine@R · Wellenform-Seekbar & Marker (Labor-Idee „wave-seek“) =====
   Die Positionsleiste im Player zeigt die Wellenform des laufenden Titels (Balken, der gespielte Teil in Akzentfarbe) und lässt sich wie
   gewohnt ziehen. Der Flaggen-Knopf setzt an der aktuellen Stelle einen Marker (nochmal tippen = wieder entfernen); ein Tipp auf die Flagge
   springt dorthin, langes Drücken löscht sie. Marker werden je Titel gemerkt (Browser-Speicher). Die Wellenform wird nur für Dateien bis
   48 MB / 25 Minuten berechnet – bei größeren zeigt die Leiste ruhige Balken, Marker gehen trotzdem.
   Aus = genau wie ohne Labor (einfache Leiste). */
(function () {
  'use strict';
  const KEY = 'sunshine.wave.marks', MAXMK = 16, BINS = 360, MAXMB = 48, MAXSEC = 1500, MINGAP = 1.5;
  const st = { on: false, wrap: null, cv: null, lay: null, btn: null, tick: null, key: null, sig: '', peaks: new Map(), marks: SunStore.json(KEY, {}), lp: false };
  const root = () => document.getElementById('pl-root');
  const cur = () => { try { return window.Player ? Player.current() : null; } catch (_) { return null; } };
  const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const saveMarks = () => SunStore.save(KEY, st.marks);
  const FLAG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/></svg>';

  /* ---------- Aufbau / Abbau ---------- */
  function hook() {
    const sk = document.getElementById('pl-seek'); if (!sk) return false;
    if (st.wrap && st.wrap.contains(sk)) return true;
    const w = document.createElement('span'); w.className = 'wv-wrap'; w.id = 'wv-wrap';
    const cv = document.createElement('canvas'); cv.className = 'wv-c'; cv.setAttribute('aria-hidden', 'true');
    const lay = document.createElement('span'); lay.className = 'wv-lay';
    sk.parentNode.insertBefore(w, sk); w.appendChild(cv); w.appendChild(sk); w.appendChild(lay);   /* Reihenfolge = Ebenen: Wellenform, Leiste (unsichtbar, bedienbar), Flaggen */
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'wv-flag'; btn.setAttribute('aria-label', 'Marker setzen oder entfernen'); btn.title = 'Marker setzen'; btn.innerHTML = FLAG;
    const dur = document.getElementById('pl-dur'); if (dur && dur.parentNode) dur.parentNode.insertBefore(btn, dur.nextSibling);
    st.wrap = w; st.cv = cv; st.lay = lay; st.btn = btn; st.sig = '';
    sk.addEventListener('input', onInput); btn.addEventListener('click', toggleMark);
    lay.addEventListener('click', e => { const m = e.target.closest && e.target.closest('.wv-m'); if (!m) return; if (st.lp) { st.lp = false; return; } jump(+m.dataset.t); });
    let tm = 0;
    lay.addEventListener('pointerdown', e => { const m = e.target.closest && e.target.closest('.wv-m'); if (!m) return; st.lp = false; tm = setTimeout(() => { st.lp = true; delMark(+m.dataset.t); }, 550); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => lay.addEventListener(n, () => clearTimeout(tm)));
    root().classList.add('wv-on'); return true;
  }
  function unhook() {
    const r = root(); if (r) r.classList.remove('wv-on');
    const sk = document.getElementById('pl-seek');
    if (st.wrap && st.wrap.parentNode) { if (sk) { sk.removeEventListener('input', onInput); st.wrap.parentNode.insertBefore(sk, st.wrap); } st.wrap.remove(); }
    if (st.btn) st.btn.remove(); st.wrap = st.cv = st.lay = st.btn = null; st.sig = ''; st.key = null;
  }

  /* ---------- Marker ---------- */
  const list = () => (st.marks[st.key] || []);
  function toggleMark() {
    const c = cur(); if (!c || !st.key || !c.dur) return; const t = Player.state().time; if (!isFinite(t)) return;
    const a = list().slice(), near = a.findIndex(x => Math.abs(x - t) < MINGAP);
    if (near >= 0) { a.splice(near, 1); SunUtil.say('Marker entfernt.', 'info'); }
    else { if (a.length >= MAXMK) { SunUtil.say('Mehr als ' + MAXMK + ' Marker pro Titel gehen nicht.', 'warn'); return; } a.push(Math.round(t * 10) / 10); a.sort((x, y) => x - y); SunUtil.say('Marker bei ' + fmt(t) + ' gesetzt.', 'info'); }
    if (a.length) st.marks[st.key] = a; else delete st.marks[st.key];
    saveMarks(); st.sig = ''; paint();
  }
  function delMark(t) { const a = list().filter(x => Math.abs(x - t) > 0.05); if (a.length) st.marks[st.key] = a; else delete st.marks[st.key]; saveMarks(); SunUtil.say('Marker entfernt.', 'info'); st.sig = ''; paint(); }
  function jump(t) { try { Player.seek(t); } catch (_) {} st.sig = ''; paint(); }
  function buildFlags(dur) {
    if (!st.lay) return; const a = dur > 0 ? list() : [];
    st.lay.innerHTML = a.map(t => '<button type="button" class="wv-m" data-t="' + t + '" style="left:' + (Math.min(1, t / dur) * 100).toFixed(2) + '%" aria-label="Marker bei ' + fmt(t) + '" title="Marker ' + fmt(t) + ' – Tippen springt, lang drücken löscht"></button>').join('');
  }

  /* ---------- Wellenform berechnen (nur kleine/mittlere Dateien) ---------- */
  async function decodePeaks(b) {   /* Datei → 360 Spitzenwerte (0–1) oder null */
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OC || !b || b.size > MAXMB * 1048576) return null;
    try {
      const ab = await new OC(1, 1, 11025).decodeAudioData(await b.arrayBuffer());
      const n = ab.length, out = new Float32Array(BINS), per = n / BINS; let mx = 0;
      for (let ch = 0; ch < ab.numberOfChannels; ch++) {
        const d = ab.getChannelData(ch);
        for (let i = 0; i < BINS; i++) { const a = Math.floor(i * per), z = Math.min(n, Math.floor((i + 1) * per)), step = Math.max(1, Math.floor((z - a) / 160)); let m = out[i]; for (let j = a; j < z; j += step) { const v = Math.abs(d[j]); if (v > m) m = v; } out[i] = m; if (m > mx) mx = m; }
      }
      if (mx <= 0) return null;
      for (let i = 0; i < BINS; i++) out[i] = Math.pow(out[i] / mx, 0.75);
      return out;
    } catch (_) { return null; }
  }
  async function compute(c) {
    const k = c.key; if (st.peaks.has(k)) return;
    if (st.peaks.size > 40) st.peaks.delete(st.peaks.keys().next().value);
    const none = () => { st.peaks.set(k, { p: null }); st.sig = ''; };
    st.peaks.set(k, { p: null, work: true });
    if (c.off || !c.size || c.size > MAXMB * 1048576 || (c.dur && c.dur > MAXSEC)) { none(); return; }
    try {
      const b = await Player.trackBlob(); const p = b ? await decodePeaks(b) : null;
      if (!p) { none(); return; } st.peaks.set(k, { p }); st.sig = '';
    } catch (_) { none(); }
  }

  /* ---------- Zeichnen ---------- */
  function accent() { try { const v = getComputedStyle(root()).getPropertyValue('--daw-accent').trim(); return v ? 'rgb(' + v.replace(/\s+/g, ',').replace(/,+/g, ',') + ')' : '#ff8a1a'; } catch (_) { return '#ff8a1a'; } }
  function paint() {
    if (!st.on || !st.wrap) return; const sk = document.getElementById('pl-seek'), w = st.wrap.clientWidth, h = st.wrap.clientHeight; if (!sk || w < 20 || h < 8) return;
    const c = cur(), dur = c ? c.dur : 0, prog = +sk.value / 1000, pk = st.peaks.get(st.key), P = pk && pk.p;
    const sig = [st.key, Math.round(prog * 1000), w, h, P ? 1 : pk && pk.work ? 2 : 0, list().join(','), dur | 0].join('|'); if (sig === st.sig) return; st.sig = sig;
    const dpr = Math.min(2, window.devicePixelRatio || 1), cv = st.cv; if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const bw = 3, gap = 2, n = Math.max(8, Math.floor((w + gap) / (bw + gap))), ac = accent();
    for (let i = 0; i < n; i++) {
      let v;
      if (P) { const a = Math.floor(i / n * BINS), z = Math.max(a + 1, Math.floor((i + 1) / n * BINS)); v = 0; for (let j = a; j < z && j < BINS; j++) if (P[j] > v) v = P[j]; v = 0.1 + v * 0.9; }
      else v = 0.14;   /* noch keine / keine Wellenform: ruhige Balken */
      const bh = Math.max(2, v * (h - 6)), x = i * (bw + gap), y = (h - bh) / 2;
      g.fillStyle = (i + 0.5) / n <= prog ? ac : 'rgba(255,255,255,.3)'; g.fillRect(x, y, bw, bh);
    }
    g.fillStyle = '#fff'; g.fillRect(Math.max(0, Math.min(w - 2, prog * w - 1)), 0, 2, h);   /* Abspielposition */
    if (st.lay.dataset.k !== st.key + '|' + list().join(',') + '|' + (dur | 0)) { st.lay.dataset.k = st.key + '|' + list().join(',') + '|' + (dur | 0); buildFlags(dur); }
  }
  const onInput = () => { st.sig = ''; paint(); };

  /* ---------- Takt ---------- */
  function step() {
    if (!st.on) return;
    if (!document.getElementById('pl-seek')) return;
    if (!hook()) return;
    const c = cur(); if (!c) { st.key = null; return; }
    if (c.key !== st.key) { st.key = c.key; st.sig = ''; if (st.lay) st.lay.dataset.k = ''; if (c.dur || c.size) compute(c); }
    else if (!st.peaks.has(c.key) && (c.dur || c.size)) compute(c);
    paint();
  }
  function setOn(on) {
    on = !!on; if (on === st.on) return; st.on = on;
    if (on) { step(); if (!st.tick) st.tick = SunTick.every(250, step, { hidden: true }); }
    else { if (st.tick) { SunTick.stop(st.tick); st.tick = null; } unhook(); }
  }
  Labor.register({ id: 'wave-seek', title: 'Wellenform-Leiste & Marker', status: 'beta',
    desc: 'Die Positionsleiste im Player zeigt die Wellenform des Titels (bei Dateien bis 48 MB). Mit der Flagge setzt du Marker an der aktuellen Stelle – Tippen springt hin, langes Drücken löscht. Marker werden je Titel gemerkt.',
    onChange: setOn });
  window.WaveSeek = { peaksOf: decodePeaks, state: () => ({ on: st.on, key: st.key, marks: list().slice(), peaks: !!(st.peaks.get(st.key) && st.peaks.get(st.key).p), hooked: !!st.wrap }), _step: step, _peaks: () => { const k = st.peaks.get(st.key); return k && k.p ? Array.from(k.p) : null; } };
})();
