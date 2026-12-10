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
  /* Marker setzen/entfernen – auch vom DJ-Bildschirm aus genutzt (gleicher Speicher). Liefert 'added' | 'removed' | 'full' */
  function markAt(key, t) {
    if (!key || !isFinite(t)) return null; const a = (st.marks[key] || []).slice(), near = a.findIndex(x => Math.abs(x - t) < MINGAP); let r;
    if (near >= 0) { a.splice(near, 1); r = 'removed'; }
    else { if (a.length >= MAXMK) return 'full'; a.push(Math.round(t * 10) / 10); a.sort((x, y) => x - y); r = 'added'; }
    if (a.length) st.marks[key] = a; else delete st.marks[key];
    saveMarks(); st.sig = ''; if (st.on && st.wrap) paint(); return r;
  }
  function toggleMark() {
    const c = cur(); if (!c || !st.key || !c.dur) return; const t = Player.state().time; if (!isFinite(t)) return;
    const r = markAt(st.key, t);
    if (r === 'removed') SunUtil.say('Marker entfernt.', 'info'); else if (r === 'added') SunUtil.say('Marker bei ' + fmt(t) + ' gesetzt.', 'info'); else if (r === 'full') SunUtil.say('Mehr als ' + MAXMK + ' Marker pro Titel gehen nicht.', 'warn');
  }
  function delMark(t) { const a = list().filter(x => Math.abs(x - t) > 0.05); if (a.length) st.marks[st.key] = a; else delete st.marks[st.key]; saveMarks(); SunUtil.say('Marker entfernt.', 'info'); st.sig = ''; paint(); }
  function jump(t) { try { Player.seek(t); } catch (_) {} st.sig = ''; paint(); }
  function buildFlags(dur) {
    if (!st.lay) return; const a = dur > 0 ? list() : [];
    st.lay.innerHTML = a.map(t => '<button type="button" class="wv-m" data-t="' + t + '" style="left:' + (Math.min(1, t / dur) * 100).toFixed(2) + '%" aria-label="Marker bei ' + fmt(t) + '" title="Marker ' + fmt(t) + ' – Tippen springt, lang drücken löscht"></button>').join('');
  }

  /* ---------- Wellenform berechnen (nur kleine/mittlere Dateien) ---------- */
  /* Tempo-Erkennung (Labor „DJ-light“): aus einem Ausschnitt (Mono, beliebige Rate) die Schläge pro Minute schätzen – Bass tiefpassen, Energie-Zuwachs bilden,
     Autokorrelation mit Kamm (Vielfache des Taktes stützen sich), Bereich 70–180, leichte Vorliebe für 90–150. Gibt {bpm, conf} oder null (kein klarer Takt). */
  function detectBpm(x, sr) {
    const HOP = Math.max(16, Math.round(sr / 172)), fs = sr / HOP, n = Math.floor(x.length / HOP); if (n < fs * 12) return null;
    const a = 1 - Math.exp(-2 * Math.PI * 150 / sr), WN = Math.max(HOP * 2, Math.round(sr * 0.046)), C = new Float64Array(n * HOP + 1), env = new Float32Array(n); let y = 0;   /* Tiefpass, Energie über ~46 ms gleitend gemittelt (glättet das Flimmern tiefer Töne weg) */
    for (let i = 0; i < n * HOP; i++) { y += a * (x[i] - y); C[i + 1] = C[i] + y * y; }
    for (let i = 0; i < n; i++) { const e = (i + 1) * HOP, b = Math.max(0, e - WN); env[i] = Math.log(1 + 1000 * (C[e] - C[b]) / (e - b)); }
    const o = new Float32Array(n); let mean = 0; for (let i = 1; i < n; i++) { o[i] = Math.max(0, env[i] - env[i - 1]); mean += o[i]; } mean /= n; for (let i = 0; i < n; i++) o[i] -= mean;
    const r0 = o.reduce((q, v) => q + v * v, 0) / n; if (!(r0 > 1e-3)) return null;   /* kaum Schwankung im Bass (Dauerton, Stille) */
    const lmin = Math.floor(fs * 60 / 180) - 1, lmax = Math.ceil(fs * 60 / 70) + 1, R = new Float32Array(lmax * 4 + 3);
    for (let L = 1; L < R.length && L < n / 2; L++) { let sum = 0; for (let i = 0; i + L < n; i++) sum += o[i] * o[i + L]; R[L] = sum / (n - L); }
    const S = L => R[L] + 0.5 * R[2 * L] + 0.25 * R[4 * L], W = L => { const b = 60 * fs / L; return 0.7 + 0.3 * Math.exp(-Math.pow((b - 125) / 45, 2)); };
    let bl = 0, bs = -1e9; for (let L = lmin; L <= lmax; L++) { const v = S(L) * W(L); if (v > bs) { bs = v; bl = L; } }
    if (!bl) return null; const conf = S(bl) / (r0 * 1.75); if (conf < 0.06) return null;
    let L = bl; const y0 = S(bl - 1), y1 = S(bl), y2 = S(bl + 1), den = y0 - 2 * y1 + y2; if (den < 0) L = bl + 0.5 * (y0 - y2) / den;
    /* Feinabstimmung (1.75, Beat-Sync): Schlagraster mit Periode (±0,75 % um L, Schritte 0,015 %) und Lage (halbe Bilder) an den Anschlägen ausrichten – gibt die genauere Periode
       und die Lage des ersten Schlags im Ausschnitt. Die Anschläge sind die positiven Zuwächse o[i] (leicht geglättet); ein Schlag liegt in der Mitte des Bildes (i + 0,5). */
    const sm = new Float32Array(n); for (let i = 1; i < n - 1; i++) sm[i] = 0.25 * Math.max(0, o[i - 1]) + 0.5 * Math.max(0, o[i]) + 0.25 * Math.max(0, o[i + 1]);
    const at = x => { const i = Math.floor(x); if (i < 0 || i >= n - 1) return 0; const f = x - i; return sm[i] * (1 - f) + sm[i + 1] * f; };
    let best = -1, bp = L, bph = 0;
    for (let k = -50; k <= 50; k++) {
      const p = L * (1 + k * 0.00015), steps = Math.ceil(p * 2);
      for (let q = 0; q < steps; q++) { const ph = q * p / steps; let sum = 0, cnt = 0; for (let x = ph; x < n - 1; x += p) { sum += at(x); cnt++; } if (cnt < 8) continue; sum /= cnt; if (sum > best) { best = sum; bp = p; bph = ph; } }
    }
    return { bpm: Math.round(600 * fs / bp) / 10, conf: Math.round(conf * 100) / 100, per: bp / fs, ph: (bph + 0.5) / fs };   /* per: Sekunden je Schlag, ph: Sekunden vom Anfang des Ausschnitts bis zum ersten Schlag */
  }
  const SEC_WIN = 45;   /* so viele Sekunden aus dem Stück (ab ca. 40 %, hinter der Einleitung) für die Tempo-Erkennung */
  function bpmOfBuffer(ab) {
    const n = ab.length, sr = ab.sampleRate, len = Math.min(n, SEC_WIN * sr), a = Math.max(0, Math.min(n - len, Math.floor(n * 0.4))), x = new Float32Array(len), cn = ab.numberOfChannels;
    for (let c = 0; c < cn; c++) { const d = ab.getChannelData(c); for (let i = 0; i < len; i++) x[i] += d[a + i] / cn; }
    return withGrid(detectBpm(x, sr), a / sr);
  }
  /* Schlagraster im Stück: g = Zeit (s) eines Schlags im ganzen Titel (t0 + Lage im Ausschnitt), nur wenn der Beginn des Ausschnitts genau bekannt ist (t0 ≠ null); sonst g = null */
  function withGrid(r, t0) { if (!r) return r; r.g = t0 != null && r.ph != null ? t0 + r.ph : null; return r; }
  async function bpmOfSlice(b, dur, wav) {   /* großes Stück: nur einen Ausschnitt aus der Mitte lesen und dekodieren */
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OC) return null;
    try {
      if (wav) { const sr = wav.sr, fr = 2 * wav.ch, len = Math.min(Math.floor(wav.dlen / fr), SEC_WIN * sr), a = wav.dpos + Math.floor(Math.max(0, Math.min(wav.dlen / fr - len, wav.dlen / fr * 0.4)) ) * fr, dv = new DataView(await b.slice(a, a + len * fr).arrayBuffer()), x = new Float32Array(len);
        for (let i = 0; i < len; i++) { let v = 0; for (let c = 0; c < wav.ch; c++) v += dv.getInt16(i * fr + c * 2, true); x[i] = v / wav.ch / 32768; } return withGrid(detectBpm(x, sr), (a - wav.dpos) / fr / sr); }
      const bps = dur > 0 && isFinite(dur) ? b.size / dur : 16000, len = Math.min(b.size, Math.round(bps * SEC_WIN * 1.1)), a = Math.max(0, Math.min(b.size - len, Math.floor(b.size * 0.4)));
      const r = bpmOfBuffer(await new OC(1, 1, 11025).decodeAudioData(await b.slice(a, a + len).arrayBuffer())); if (r) r.g = null; return r;   /* Beginn des Byte-Ausschnitts nur geschätzt → kein Raster */
    } catch (_) { return null; }
  }
  /* Sehr große Dateien (DJ-Sets von über einer Stunde): nicht komplett dekodieren, sondern aus 360 kleinen Stichproben (je ~64 KB) über die ganze Länge
     eine Übersicht bauen. WAV (PCM 16 Bit) wird direkt gelesen, MP3/OGG & Co. stückweise dekodiert; schlägt die Hälfte der Stücke fehl (z. B. M4A), gibt es keine Spur. */
  async function sparsePeaks(b, onPart, o) {
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OC || !b || !b.size) return null;
    const out = new Float32Array(BINS), got = new Uint8Array(BINS); let mx = 0, ok = 0, wavI = null;
    const part = i => { if (onPart && i % 24 === 23) { try { const c = new Float32Array(BINS); for (let j = 0; j < BINS; j++) c[j] = mx > 0 ? Math.pow(out[j] / mx, 0.75) : 0; onPart(c, (i + 1) / BINS); } catch (_) {} } };
    try {
      const head = new DataView(await b.slice(0, 4096).arrayBuffer()), tag = o => String.fromCharCode(head.getUint8(o), head.getUint8(o + 1), head.getUint8(o + 2), head.getUint8(o + 3));
      if (head.byteLength > 44 && tag(0) === 'RIFF' && tag(8) === 'WAVE') {
        let o = 12, ch = 0, bits = 0, fmt = 0, dpos = 0, dlen = 0, sr = 0;
        while (o + 8 <= head.byteLength) { const id = tag(o), n = head.getUint32(o + 4, true); if (id === 'fmt ') { fmt = head.getUint16(o + 8, true); ch = head.getUint16(o + 10, true); sr = head.getUint32(o + 12, true); bits = head.getUint16(o + 22, true); } else if (id === 'data') { dpos = o + 8; dlen = Math.min(n, b.size - dpos); break; } o += 8 + n + (n & 1); }
        if ((fmt !== 1 && fmt !== 0xFFFE) || bits !== 16 || !ch || !dpos || dlen < 4096) return null;
        wavI = { sr, ch, dpos, dlen }; const frame = 2 * ch, SL = 8192;   /* je Stichprobe 8192 Bytes ≙ wenige Millisekunden */
        for (let i = 0; i < BINS; i++) {
          const a = dpos + Math.floor((dlen - SL) * (i + 0.5) / BINS / frame) * frame, dv = new DataView(await b.slice(a, a + SL).arrayBuffer()); let m = 0;
          for (let j = 0; j + 1 < dv.byteLength; j += 2) { const v = Math.abs(dv.getInt16(j, true)); if (v > m) m = v; }
          out[i] = m / 32768; if (out[i] > mx) mx = out[i]; got[i] = 1; ok++; part(i);
        }
      } else {
        const ctx = new OC(1, 1, 11025), SL = 65536, span = Math.max(0, b.size - SL);
        for (let i0 = 0; i0 < BINS; i0 += 6) {
          await Promise.all(Array.from({ length: Math.min(6, BINS - i0) }, async (_, k) => {
            const i = i0 + k;
            try {
              const a = Math.floor(span * (i + 0.5) / BINS), ab = await ctx.decodeAudioData(await b.slice(a, a + SL).arrayBuffer()); let m = 0;
              for (let c = 0; c < ab.numberOfChannels; c++) { const d = ab.getChannelData(c), step = Math.max(1, Math.floor(d.length / 600)); for (let j = 0; j < d.length; j += step) { const v = Math.abs(d[j]); if (v > m) m = v; } }
              out[i] = m; got[i] = 1; ok++; if (m > mx) mx = m;
            } catch (_) {}
          }));
          part(i0 + 5);
        }
      }
    } catch (_) { return null; }
    if (o && o.bpmOut) o.bpmOut.r = await bpmOfSlice(b, o.dur, wavI);
    if (ok < BINS / 2 || mx <= 0) return null;
    for (let i = 0; i < BINS; i++) if (!got[i]) {   /* Lücken aus den Nachbarn füllen */
      let l = i - 1, r = i + 1; while (l >= 0 && !got[l]) l--; while (r < BINS && !got[r]) r++;
      out[i] = l >= 0 && r < BINS ? (out[l] + out[r]) / 2 : l >= 0 ? out[l] : out[r];
    }
    for (let i = 0; i < BINS; i++) out[i] = Math.pow(out[i] / mx, 0.75);
    return out;
  }
  async function decodePeaks(b, o) {   /* Datei → 360 Spitzenwerte (0–1) oder null; o.big: auch sehr große Dateien (Stichproben), o.force: immer so, o.onPart: Zwischenstände, o.bpmOut: Objekt, das .r = {bpm,conf} bekommt (o.dur: Länge in s) */
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OC || !b) return null;
    if (o && o.force || b.size > MAXMB * 1048576) return o && (o.big || o.force) ? sparsePeaks(b, o.onPart, o) : null;
    try {
      const ab = await new OC(1, 1, 11025).decodeAudioData(await b.arrayBuffer());
      if (o && o.bpmOut) { try { o.bpmOut.r = bpmOfBuffer(ab); } catch (_) {} }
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
  window.WaveSeek = { peaksOf: decodePeaks, detectBpm, marksOf: k => (st.marks[k] || []).slice(), markAt, MAXMK, state: () => ({ on: st.on, key: st.key, marks: list().slice(), peaks: !!(st.peaks.get(st.key) && st.peaks.get(st.key).p), hooked: !!st.wrap }), _step: step, _peaks: () => { const k = st.peaks.get(st.key); return k && k.p ? Array.from(k.p) : null; } };
})();
