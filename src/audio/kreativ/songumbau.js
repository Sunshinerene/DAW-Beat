/* ===== Sunshine@R · Song umbauen (1.90) =====
   Verschiebt, verdoppelt, kürzt und entfernt ganze Songteile – über alle Spuren gleichzeitig: Audio (als Clips, die Dateien bleiben unberührt),
   MIDI in voller Länge, Automation, Marker und die Spur-Schalter je Teil.
   Jede Änderung ist eine neue Reihenfolge von Stücken der Zeitleiste [{ i: Teil, from, n: Takte, sec }]; rebuild() rechnet alles darauf um.
   Geschnitten wird auf dem gemessenen Takt des Songs, nicht auf dem gerundeten Projekt-Tempo: 0,1 BPM Abweichung sind am Songende fast ein halber Schlag.
   dawState.arr = { c: Versatz der ersten Eins zur Zeitleiste (s), bar: echte Taktlänge (s), orig: Zustand vor dem ersten Umbau (JSON-Text) } – wird bei jeder Änderung neu erzeugt. */
(function () {
  'use strict';
  const SEAM = 0.03, EARLY = 0.03;   /* Nachklang an echten Schnitten · so viel früher darf eine MIDI-Note zum folgenden Teil gehören */
  const S = () => dawState.sections, T_ = () => dawState.tracks, CM = () => window.ClipModel, barS = () => 240 / dawState.bpm, trim = () => (dawState.startOffsetMs || 0) / 1000;
  const copy = x => JSON.parse(JSON.stringify(x));
  let busy = false, uid = 0; const nid = p => p + Date.now().toString(36) + (uid++).toString(36);
  const grid = () => { const a = dawState.arr; if (a && a.bar) for (const m of [1, 2, 0.5]) if (Math.abs(barS() / (a.bar * m) - 1) < 0.012) return { c: a.c, bar: a.bar * m }; return { c: 0, bar: barS() }; };
  const at = b => { const g = grid(); return g.c + b * g.bar; };
  const contentEnd = () => audioEngine.getContentDurationSec();

  /* ---------------------------------------------------------------- Takt messen (einmal je Projekt) */
  async function align() {
    if (dawState.arr && dawState.arr.bar) return dawState.arr; let g = null;
    const plain = T_().filter(t => CM().isAud(t) && !CM().has(t) && dawState.buffers[t.id] && dawState.buffers[t.id].duration > 20), dr = plain.filter(t => /drum|schlag|perc|beat|kick/i.test(t.name || '')), use = (dr.length ? dr.slice(0, 2) : plain.slice(0, 4)).map(t => t.id);
    if (use.length && window.Jam && Jam.measure) try {
      if (window.Saver && Saver.ensure && use.some(id => dawState.buffers[id].__parked)) await Saver.ensure(use);
      const m = Jam.measure(use.map(id => dawState.buffers[id])); if (m && m.steady && Math.abs(60 / m.per / dawState.bpm - 1) < 0.012) g = m;
    } catch (e) { console.warn('[Umbau] Takt', e); }
    if (!g) return (dawState.arr = Object.assign({}, dawState.arr, { c: 0, bar: barS(), exact: false }));
    const bar = 4 * g.per; let c = g.b0 - trim(); c -= Math.round(c / bar) * bar;
    if (Math.abs(c) <= 0.06 && trim() + c >= 0 && !T_().some(t => CM().has(t))) { const ms = Math.round((trim() + c) * 1000); c = trim() + c - ms / 1000; dawState.startOffsetMs = ms; const l = document.getElementById('lbl-trim-offset'); if (l) l.textContent = ms + ' ms'; }
    dawState.arr = Object.assign({}, dawState.arr, { c, bar, exact: true }); const bpm = Math.round(6000 / g.per) / 100; if (bpm >= 60 && bpm <= 180) { dawState.bpm = bpm; const i = document.getElementById('input-bpm'); if (i) i.value = bpm; }
    if (window.SunParts) SunParts.sync(); if (window.SunMidi) SunMidi.sync(); return dawState.arr;
  }

  /* ---------------------------------------------------------------- Umrechnen */
  /* Clips einer Spur, wie sie jetzt klingen; kurze Samples, die sich im Loop selbst wiederholen, als echte Wiederholungen */
  function current(tr, total) {
    const M = CM(); if (M.has(tr)) {
      const l = tr.clips.map(c => Object.assign({}, c));   /* Nachklang früherer Schnitte wieder abnehmen */
      l.forEach(c => { if (c.seam) { const e = c.start + c.dur - c.seam; if (l.some(o => o !== c && Math.abs(o.start - e) < 0.002)) c.dur -= c.seam; delete c.seam; } }); return l;
    }
    const l = M.implicit(tr).map(c => { delete c.implicit; return c; }), c = l[0]; if (!c) return [];
    if (dawState.isLooping && c.dur < total - barS()) { const u = c.dur; for (let k = 1; k < 400 && k * u < total - 0.03; k++) l.push(Object.assign({}, c, { start: k * u, dur: Math.min(u, total - k * u) })); }
    return l;
  }
  function audio(tr, P, total, end) {
    const src = current(tr, total), c0 = P.pre || 0, out = [];
    if (c0 > 0) src.forEach(c => { if (c.start < 0.001 && c.offset > 0) { const x = Math.min(c.offset, c0); c.start -= x; c.offset -= x; c.dur += x; } });   /* Eins liegt knapp vor dem Anfang der Zeitleiste */
    P.forEach((p, k) => src.forEach(c => {
      const cs = c.start, ce = cs + c.dur, x = Math.max(cs, p.a), y = Math.min(ce, p.z); if (y - x < 0.002) return;
      const n = { id: nid('c'), src: c.src || tr.id, offset: c.offset + (x - cs), start: Math.max(0, x + p.d), dur: y - x, room: ce - y, last: k === P.length - 1 };
      if (c.g != null) n.g = c.g; if (c.fi && x <= cs + 1e-6) n.fi = c.fi; if (c.fo && y >= ce - 1e-6) n.fo = c.fo; out.push(n);
    }));
    out.sort((a, b) => a.start - b.start || a.offset - b.offset); const res = [];
    out.forEach(n => {   /* im Original aufeinander folgende Stücke wieder zu einem Clip verbinden – dort gibt es keine Naht */
      const p = res.find(q => q.src === n.src && q.g === n.g && !q.fo && !n.fi && Math.abs(q.start + q.dur - n.start) < 1e-4 && Math.abs(q.offset + q.dur - n.offset) < 1e-4);
      if (p) { p.dur += n.dur; p.room = n.room; p.last = n.last; if (n.fo) p.fo = n.fo; } else res.push(n);
    });
    res.forEach(n => {
      if (n.last && end != null) { const over = n.start + n.dur - end; if (over > -0.05) { if (over > 0 && over < 0.1) n.dur -= over; if (n.room > 0.01) n.fo = Math.max(n.fo || 0, Math.min(n.dur / 2, barS() / 2)); } }   /* neues, abgeschnittenes Songende: weich ausblenden */
      else if (n.room > 0.002) { n.seam = Math.min(SEAM, n.room); n.dur += n.seam; } delete n.room; delete n.last;
    });
    tr.clips = res;
  }
  function midi(tr, P, bars) {
    const sp = 15 / dawState.bpm, act = tr.id === dawState.activeMidiTrackId, src = (act ? dawState.midiNotes : tr.midiNotes) || [], out = [];
    P.forEach((p, k) => { const nx = P[k + 1], joined = nx && Math.abs(nx.a - p.z) < 1e-4; src.forEach(n => {
      const s = n.start * sp; if (s < p.a - (k && !p.lead ? EARLY : 0.5) || s >= p.z - (joined || p.z === Infinity ? 0 : EARLY)) return; if (joined && nx && s >= p.z) return;
      const e = joined || p.z === Infinity ? s + n.dur * sp : Math.min(s + n.dur * sp, p.z); out.push(Object.assign({}, n, { id: nid('n'), start: Math.max(0, Math.round((s + p.d) / sp * 1000) / 1000), dur: Math.max(0.1, Math.round((e - s) / sp * 1000) / 1000) }));
    }); });
    /* zusammenhängende Teile: Noten knapp vor der Grenze gehören zum vorderen Teil und dürfen nicht doppelt vorkommen */
    const seen = new Set(), list = out.filter(n => { const k = n.pitch + '|' + n.start; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => a.start - b.start || a.pitch - b.pitch);
    tr.midiNotes = list; tr.midiLen = Math.max(48, bars * 16); tr.midiRef = { bpm: dawState.bpm, trim: trim() }; if (act) dawState.midiNotes = copy(list);
  }
  function autom(tr, P) {
    if (!tr.auto) return; Object.keys(tr.auto).forEach(k => {
      const pts = tr.auto[k]; if (!Array.isArray(pts) || !pts.length) return; const def = (AutoModel.P && AutoModel.P[k] || {}).def || 0, val = t => AutoModel.valueAt(pts, t, def), out = [], end = pts[pts.length - 1].t;
      P.forEach(p => { const z = p.z === Infinity ? Math.max(end, p.a) : p.z; out.push({ t: Math.max(0, p.a + p.d), v: val(p.a) }); pts.forEach(q => { if (q.t > p.a + 1e-4 && q.t < z - 1e-4) out.push({ t: q.t + p.d, v: q.v }); }); out.push({ t: Math.max(0, z + p.d - 0.001), v: val(z - 0.001) }); });
      /* überflüssige Punkte (gerade Strecke) weglassen */
      for (let i = out.length - 2; i > 0; i--) { const a = out[i - 1], b = out[i], c = out[i + 1], w = c.t - a.t; if (w < 1e-6 || Math.abs(a.v + (c.v - a.v) * (b.t - a.t) / w - b.v) < 0.002) out.splice(i, 1); }
      tr.auto[k] = out;
    });
  }
  const barsList = () => { const s = S(), ext = Math.max(0, audioEngine.getTotalArrangementBars() - s.reduce((a, x) => a + x.bars, 0)); return s.map((x, i) => ({ i, from: 0, n: x.bars + (i === s.length - 1 ? ext : 0), sec: x })); };
  /* ganze Takte im letzten Teil – sein Ausklang gehört nur ans Songende */
  const lastFull = b0 => { const e = contentEnd(); return e > 0 ? Math.max(1, Math.floor((e - at(b0)) / grid().bar + 0.15)) : 1e9; };
  function rebuild(parts) {
    const base = barsList(), start = []; let b = 0; base.forEach(x => { start.push(b); b += x.n; }); const L = base.length - 1, total = b * barS(), cEnd = contentEnd();
    const full = lastFull(start[L]);
    parts = parts.map((p, k) => { const last = k === parts.length - 1, tail = last && p.i === L && p.from + p.n >= base[L].n, n = tail ? Math.min(p.n, p.sec.bars - p.from) : p.i === L && !last && cEnd > 0 ? Math.min(p.n, Math.max(1, full - p.from)) : p.n; return Object.assign({}, p, { n, tail }); })   /* der Ausklang hinter dem letzten Takt zählt nicht als Takt */
     .filter(p => p.n > 0); if (!parts.length) return false;
    if (!(dawState.arr && dawState.arr.orig)) dawState.arr = Object.assign({}, dawState.arr, { orig: snapshot() });
    let nb = 0; const P = parts.map((p, k) => {
      const b0 = start[p.i] + p.from, q = { a: at(b0), z: at(b0 + p.n), lead: false }; let t = at(nb); nb += p.n;
      if (k === 0) { if (b0 === 0) { q.a = 0; t = 0; q.lead = true; } else if (t < 0) { q.a -= t; t = 0; } }
      q.d = t - q.a; if (p.tail) q.z = Infinity; return q;
    });
    P.pre = Math.max(0, -at(0)); const end = P[P.length - 1].z === Infinity ? null : nb * barS();
    T_().forEach(t => {
      if (CM().isAud(t) && (CM().has(t) || dawState.buffers[t.id])) audio(t, P, total, end); else if (window.SunMidi && SunMidi.isFull(t)) midi(t, P, nb);
      autom(t, P);
      const old = t.sectionClips || {}, g = {}; parts.forEach(p => { if (old[S()[p.i].id] === false) g[p.sec.id] = false; }); t.sectionClips = g;
    });
    const mk = []; (dawState.markers || []).forEach(m => { let first = true; P.forEach(p => { if (m.t >= p.a - 0.01 && m.t < p.z - 0.01) { mk.push(Object.assign({}, m, { id: first ? m.id : nid('mk'), t: Math.max(0, m.t + p.d) })); first = false; } }); }); dawState.markers = mk.sort((a, c) => a.t - c.t); if (window.SunPad) SunPad.remap(P); if (window.SunTakes) SunTakes.remap(P);
    dawState.sections = parts.map(p => ({ id: p.sec.id, name: p.sec.name, bars: p.n, color: p.sec.color, ...(p.sec.drum ? { drum: p.sec.drum } : {}), ...(p.sec.txt ? { txt: copy(p.sec.txt) } : {}) })); SunParts.stamp(); return true;
  }

  /* ---------------------------------------------------------------- Original aufheben und wiederherstellen */
  function snapshot() {
    if (typeof syncActiveMidiTrackFromState === 'function') syncActiveMidiTrackFromState();
    return JSON.stringify({ sections: S(), markers: dawState.markers || [], pad: dawState.pad || [], tracks: T_().map(t => ({ id: t.id, clips: t.clips || null, takes: t.takes, comp: t.comp, auto: t.auto || null, sectionClips: t.sectionClips || {}, midi: window.SunMidi && SunMidi.isFull(t) ? { n: t.midiNotes, len: t.midiLen, ref: t.midiRef } : null })) });
  }
  const hasOriginal = () => !!(dawState.arr && dawState.arr.orig);
  function original() {
    if (!hasOriginal()) return false; const o = JSON.parse(dawState.arr.orig);
    o.tracks.forEach(q => { const t = T_().find(x => x.id === q.id); if (!t) return; if (q.clips) t.clips = q.clips; else delete t.clips; if (t.takes) { t.takes = (q.takes || []).concat(t.takes.filter(x => !(q.takes || []).some(y => y.id === x.id))); t.comp = q.comp || []; if (!q.clips) t.clips = []; } if (q.auto) t.auto = q.auto; else delete t.auto; t.sectionClips = q.sectionClips;
      if (q.midi) { t.midiNotes = q.midi.n; t.midiLen = q.midi.len; t.midiRef = q.midi.ref || { bpm: dawState.bpm, trim: trim() }; if (t.id === dawState.activeMidiTrackId) dawState.midiNotes = copy(t.midiNotes); } });
    dawState.sections = o.sections; dawState.markers = o.markers; dawState.pad = o.pad || []; const a = Object.assign({}, dawState.arr); delete a.orig; if (a.c0 != null) { a.c = a.c0; delete a.c0; } dawState.arr = a; SunParts.sync(); if (window.SunMidi) SunMidi.sync(); return true;
  }

  /* ---------------------------------------------------------------- Aus einem Jam (jam.js) wird der Song
     o = { bars, bar: Taktlänge im Jam (s), ev: [{ id, start: Stelle in der Audiodatei, s, z: Anfang/Ende im Jam, off: Einstieg in der Schleife, len }], sc: [{ bar, name, color }], vol: { id: [[t, Pegel]] } } */
  async function fromJam(o) {
    if (busy || !o.ev.length) return false; busy = true;
    try {
      if (window.__dawPushUndo) __dawPushUndo(); await align(); if (!dawState.arr.orig) dawState.arr = Object.assign({}, dawState.arr, { orig: snapshot() });
      const orig = JSON.parse(dawState.arr.orig), k = dawState.arr.bar / o.bar, end = o.bars * dawState.arr.bar, snapB = t => { const b = t / o.bar * 64; return (Math.abs(b - Math.round(b)) < 0.06 ? Math.round(b) / 64 : b / 64) * dawState.arr.bar; };   /* Jam-Zeit → Zeitleiste, auf dem Raster genau */
      const lvl = (id, t) => { let v = 1; (o.vol[id] || []).forEach(x => { if (x[0] <= t + 0.02) v = x[1]; }); return v; }, beat = o.bar / 4, pieces = {};   /* Pegel je Schlag: Regler-Bewegungen landen als Clip-Lautstärke im Song */
      o.ev.forEach(e => { let c = e.s, off = e.off; while (c < e.z - 0.02) { const nb = (Math.floor(c / beat + 0.01) + 1) * beat, d = Math.min(e.len - off, e.z - c, nb - c > 0.02 ? nb - c : nb + beat - c), g = lvl(e.id, c); if (g > 0.001) (pieces[e.id] = pieces[e.id] || []).push({ f: e.start + off, s: snapB(c), z: Math.min(end, snapB(c + d)), g }); c += d; off += d; if (off > e.len - 1e-6) off = 0; } });
      T_().forEach(t => {
        const L = (pieces[t.id] || []).sort((a, b) => a.s - b.s);
        if (CM().isAud(t) && dawState.buffers[t.id]) {
          const dur = dawState.buffers[t.id].duration, out = []; L.forEach(p => { let f = p.f, s = p.s; if (f < 0) { s -= f; f = 0; } const d = Math.min(p.z - s, dur - f); if (d < 0.03) return; const g = Math.round(p.g * 1000) / 1000, w = out.slice(-6).find(q => q.g === g && Math.abs(q.start + q.dur - s) < 1e-3 && Math.abs(q.offset + q.dur - f) < 2e-3);
            if (w) w.dur = s + d - w.start; else out.push({ id: nid('c'), src: t.id, offset: f, start: s, dur: d, g }); });
          out.forEach(c => { if (c.g === 1) delete c.g; const room = dur - c.offset - c.dur, last = c.start + c.dur > end - 0.05; if (last) c.fo = 0.02; else if (room > 0.002) { c.seam = Math.min(SEAM, room); c.dur += c.seam; } }); t.clips = out;
        } else if (CM().isAud(t)) { if (t.clips) t.clips = []; if (t.comp) t.comp = [];   /* Mikrofon-Aufnahmen laufen im Jam nicht mit; sie bleiben in der Liste */
        } else if (window.SunMidi && SunMidi.isFull(t)) {
          /* MIDI-Hälfte eines Instruments folgt ihrer Audiospur; die Noten kommen aus dem ursprünglichen Song */
          const m = window.SunPairs && SunPairs.partner(t), src = (orig.tracks.find(q => q.id === t.id) || {}).midi, sp = 15 / dawState.bpm, out = []; if (src && m) { const r = src.ref || { bpm: dawState.bpm, trim: trim() }, q = 15 / r.bpm; (pieces[m.id] || []).forEach(p => src.n.forEach(n => { const f = n.start * q + r.trim; if (f < p.f - EARLY || f >= p.f + (p.z - p.s) - EARLY) return; const st = Math.max(0, p.s + f - p.f); out.push(Object.assign({}, n, { id: nid('n'), start: Math.round(st / sp * 1000) / 1000, dur: Math.max(0.1, Math.round(Math.min(n.dur * q, p.z - st) / sp * 1000) / 1000) })); })); }
          t.midiNotes = out.sort((a, b) => a.start - b.start || a.pitch - b.pitch); t.midiLen = Math.max(48, o.bars * 16); t.midiRef = { bpm: dawState.bpm, trim: trim() }; if (t.id === dawState.activeMidiTrackId) dawState.midiNotes = copy(t.midiNotes);
        }
        delete t.auto; t.sectionClips = {};
      });
      const sc = o.sc.slice().sort((a, b) => a.bar - b.bar).filter((x, i, l) => !l[i + 1] || l[i + 1].bar > x.bar); if (!sc.length || sc[0].bar > 0) sc.unshift({ bar: 0, name: 'Jam', color: '' });
      dawState.sections = sc.map((x, i) => ({ id: nid('p'), name: x.name, bars: Math.max(1, (sc[i + 1] ? sc[i + 1].bar : o.bars) - x.bar), color: x.color || SunParts.COL.teil })); dawState.markers = []; dawState.pad = [];
      T_().filter(t => !CM().isAud(t) && !(window.SunMidi && SunMidi.isFull(t))).forEach(t => dawState.sections.forEach(x => { t.sectionClips[x.id] = false; }));   /* Schrittmuster liefen im Jam nicht mit: aus, je Teil einschaltbar */
      const a = dawState.arr; dawState.arr = Object.assign({}, a, { c: 0, c0: a.c0 != null ? a.c0 : a.c }); SunParts.stamp(); dawState.playheadSec = 0; show(); return k > 0;
    } finally { busy = false; }
  }

  /* ---------------------------------------------------------------- Bedienung (jede Aktion: ein Rückgängig-Schritt) */
  const OPS = {
    move: (l, i, to) => { const x = l.splice(i, 1)[0]; l.splice(Math.max(0, Math.min(l.length, to)), 0, x); return l; },
    dup: (l, i) => { const x = l[i]; l.splice(i + 1, 0, Object.assign({}, x, { sec: Object.assign({}, x.sec, { id: nid('p') }) })); return l; },
    drop: (l, i) => (l.length > 1 ? (l.splice(i, 1), l) : null),
    cut: (l, i, n) => { const have = i === l.length - 1 ? Math.min(l[i].n, lastFull(l.reduce((a, x) => a + x.n, 0) - l[i].n)) : l[i].n; if (have - n < 1) return null; l[i] = Object.assign({}, l[i], { n: have - n }); return l; }
  };
  function show() {
    const e = audioEngine; try { if (window.SunMidi) SunMidi.kill(); } catch (_) {} if (window.SunPad) { SunPad.tidy(); SunPad.changed(); }
    [renderArrangementHeaderBar, renderMultiTrackLanes, drawPianoRoll, drawVelocityLane, updateClockLCD].forEach(f => { try { f(); } catch (x) { console.warn(x); } }); e.syncAudioParams();
    const end = e.getTotalArrangementBars() * barS(); if (dawState.playheadSec > end) dawState.playheadSec = 0; if (dawState.isPlaying) e.seek(dawState.playheadSec);
  }
  async function run(op, i, x) {
    if (busy) return false; busy = true;
    try { if (window.__dawPushUndo) __dawPushUndo(); await align(); const l = OPS[op](barsList(), i, x); if (!l || !rebuild(l)) return false; show(); return true; } finally { busy = false; }
  }
  function restore() { if (busy || !hasOriginal()) return false; if (window.__dawPushUndo) __dawPushUndo(); original(); show(); return true; }
  /* Audio wurde gedehnt (Tonart & Tempo): Raster mitziehen; das gemerkte Original passt nicht mehr */
  function stretched(r) { const a = dawState.arr; if (a && a.bar) dawState.arr = { c: a.c * r, bar: a.bar * r, exact: a.exact }; if (window.SunPad) SunPad.stretch(r); }
  window.SunArr = { fromJam, run, restore, original, hasOriginal, align, at, grid, rebuild, stretched, busy: () => busy, list: barsList, SEAM };
})();
