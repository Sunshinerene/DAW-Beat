/* ===== Sunshine@R · Aufnahmen: Mikrofon und mehrere Durchgänge je Spur (1.94) =====
   Jeder Durchgang ist eine Aufnahme in track.takes = [{ id, src: Puffer-Kennung, n: Nummer, at: Zeitleisten-Stelle ihres ersten Tons (s), a, z: gesungener Bereich }].
   track.comp = [{ a, z, k: Aufnahme }] sagt, welche Aufnahme wo zu hören ist (lückenlos geprüft, nie überlappend). build() macht daraus Clips (Kennzeichen clip.k);
   andere Clips der Spur bleiben stehen und weichen nur dort, wo eine Aufnahme gewählt ist.
   Recorder (SunRec): AudioWorklet mit Kontextzeit je Block (Ersatz: ScriptProcessor) – die Aufnahme liegt dadurch auf dem Abspielplan, unabhängig davon, wann die App dazu kommt.
   Abgezogen wird die Verzögerung von Kopfhörer und Mikrofon: automatisch geschätzt oder mit „Messen“ bestimmt (Klicks über den Lautsprecher, wieder aufgenommen). */
(function () {
  'use strict';
  const { clamp, say } = window.SunUtil, XF = 0.02, EDGE = 0.012, LS = 'sunshine.rec', PRE = 0.3;
  const cfg = Object.assign({ pre: 'klick', rep: true, lat: null, aec: false }, (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (_) { return {}; } })()), store = () => { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (_) {} };
  let uid = 0; const nid = p => p + Date.now().toString(36) + (uid++).toString(36);
  const track = id => dawState.tracks.find(t => t.id === id), takes = t => (t && t.takes) || [], take = (t, k) => takes(t).find(x => x.id === k), bufOf = x => dawState.buffers[x.src];
  const undo = () => { if (window.__dawPushUndo) window.__dawPushUndo(); };

  /* ---------------------------------------------------------------- Aufnahmen und Auswahl */
  /* eine Aufnahme aus älteren Versionen (Puffer direkt an der Spur) wird zu Aufnahme 1 */
  function adopt(t) {
    if (!t || t.type !== 'mic' || takes(t).length || !dawState.buffers[t.id]) return false; const own = dawState.buffers[t.id], c = Array.isArray(t.clips) ? null : ClipModel.implicit(t)[0]; if (!c) return false;
    const z = own.duration - c.offset, x = { id: nid('k'), src: t.id, n: 1, at: -c.offset, a: 0, z }; t.takes = [x]; t.comp = [{ a: 0, z, k: x.id }]; build(t); return true;
  }
  /* Bereich [a, z) der Aufnahme k geben (k = null: dort Stille) */
  function assign(t, k, a, z) {
    const out = []; (t.comp || []).forEach(s => { if (s.z <= a + 1e-6 || s.a >= z - 1e-6) { out.push(s); return; } if (s.a < a - 0.02) out.push({ a: s.a, z: a, k: s.k }); if (s.z > z + 0.02) out.push({ a: z, z: s.z, k: s.k }); });
    if (k) { const x = take(t, k), b = x && bufOf(x); if (b) { const s = Math.max(a, x.at), e = Math.min(z, x.at + b.duration); if (e - s > 0.03) out.push({ a: s, z: e, k }); } }
    out.sort((p, q) => p.a - q.a); t.comp = out.reduce((l, s) => { const p = l[l.length - 1]; if (p && p.k === s.k && Math.abs(p.z - s.a) < 1e-3) p.z = s.z; else l.push(Object.assign({}, s)); return l; }, []);
    for (let i = t.comp.length - 1; i >= 0 && t.comp.length > 1; i--) { const s = t.comp[i], p = t.comp[i - 1], n = t.comp[i + 1]; if (s.z - s.a >= 0.12) continue; if (p && s.a - p.z < 1e-3) { p.z = s.z; t.comp.splice(i, 1); if (n && n.k === p.k && n.a - p.z < 1e-3) { p.z = n.z; t.comp.splice(i, 1); } } else if (n && n.a - s.z < 1e-3) { n.a = s.a; t.comp.splice(i, 1); } }   /* Krümel unter 120 ms gehen an den Nachbarn */
    build(t);
  }
  function build(t) {
    const L = t.comp || [], keep = [];
    (t.clips || []).filter(c => !c.k).forEach(c => {   /* fremde Clips nur dort wegnehmen, wo jetzt eine Aufnahme liegt */
      let parts = [[c.start, c.start + c.dur]]; L.forEach(s => { parts = parts.flatMap(([a, z]) => (s.z <= a || s.a >= z ? [[a, z]] : [[a, s.a], [s.z, z]].filter(p => p[1] - p[0] > 0.03))); });
      parts.forEach(([a, z], i) => { const n = Object.assign({}, c, { id: i ? nid('c') : c.id, start: a, offset: c.offset + a - c.start, dur: z - a }); if (a > c.start) delete n.fi; if (z < c.start + c.dur - 1e-6) delete n.fo; keep.push(n); });
    });
    const made = []; L.forEach((s, i) => {
      const x = take(t, s.k), b = x && bufOf(x); if (!b) return; const nx = L[i + 1], pv = L[i - 1], end = Math.min(s.z + (nx && nx.a - s.z < 1e-3 ? XF : 0), x.at + b.duration), a = Math.max(s.a, x.at, 0); if (end - a < 0.03) return;
      const c = { id: nid('c'), src: x.src, offset: a - x.at, start: a, dur: end - a, k: x.id }; if (!(pv && s.a - pv.z < 1e-3)) c.fi = EDGE; if (!(nx && nx.a - s.z < 1e-3)) c.fo = EDGE; made.push(c);   /* aneinanderstoßende Stücke überlappen 20 ms und blenden ineinander */
    });
    t.clips = keep.concat(made); ClipModel.sort(t); if (t.tune && t.tune.on && window.SunTune) SunTune.later(t);   /* neue Aufnahme: Tonhöhe gleich mit korrigieren */
  }
  /* Puffer, die in keiner Spur mehr vorkommen, freigeben („Zurück“ hält seine eigenen Verweise) */
  function sweep() { const used = new Set(); dawState.tracks.forEach(t => { takes(t).forEach(x => used.add(x.src)); (t.clips || []).forEach(c => used.add(c.src)); if (t.tune && t.tune.m) Object.values(t.tune.m).forEach(m => used.add(m.id)); }); Object.keys(dawState.buffers).forEach(id => { if (/^t[kp]/.test(id) && !used.has(id)) delete dawState.buffers[id]; }); }
  function remove(t, k) {
    undo(); const x = take(t, k); if (!x) return; t.takes = takes(t).filter(q => q !== x); const gone = (t.comp || []).filter(s => s.k === k); t.comp = (t.comp || []).filter(s => s.k !== k);
    gone.forEach(s => { const o = takes(t).slice().reverse().find(q => q.a <= s.a + 0.1 && q.z >= s.z - 0.1) || takes(t).slice().reverse().find(q => q.a < s.z && q.z > s.a); if (o) assign(t, o.id, Math.max(s.a, o.a), Math.min(s.z, o.z)); });   /* Lücke füllt die jüngste andere Aufnahme */
    if (x.src === t.id && !takes(t).some(q => q.src === t.id)) delete dawState.buffers[t.id]; if (solo && solo.k === k) solo = null; build(t); sweep();
  }
  /* liegt zwischen p und q schon etwas, das nicht zum Songteil [A, Z) gehört? Dann dürfen Auftakt und Nachklang dort nicht hinein */
  const taken = (t, A, Z, p, q) => (t.comp || []).some(c => { const o = take(t, c.k); return c.a < q - 1e-3 && c.z > p + 1e-3 && !(o && o.a < Z - 0.3 && o.z > A + 0.3); }) || (t.clips || []).some(c => !c.k && c.start < q - 1e-3 && c.start + c.dur > p + 1e-3);
  function nudge(t, k, d) { const x = take(t, k); if (!x) return; x.at += d; build(t); }
  /* leiseste Stelle nahe t – dort fällt der Schnitt am wenigsten auf */
  function quiet(t, list, r) {
    const W = 0.02, step = 0.005; let best = t, bv = Infinity;
    for (let d = -r; d <= r + 1e-9; d += step) { let e = 0; list.forEach(x => { const b = bufOf(x); if (!b || b.__parked) return; const s = b.getChannelData(0), sr = b.sampleRate, i0 = Math.round((t + d - W / 2 - x.at) * sr), i1 = i0 + Math.round(W * sr); let q = 0; for (let i = Math.max(0, i0); i < Math.min(s.length, i1); i += 3) q += s[i] * s[i]; e += q; }); e = e * (1 + 0.6 * Math.abs(d) / r) + 1e-7 * Math.abs(d); if (e < bv) { bv = e; best = t + d; } }
    return best;
  }
  /* mit dem Finger gewählt: Grenzen auf dem Raster, Schnitte zu einer anderen Aufnahme rücken an die leiseste Stelle */
  function pick(t, k, a, z, beat, A, Z) {
    undo(); if (a < A && taken(t, A, Z, a, A)) a = A; if (z > Z && taken(t, A, Z, Z, z)) z = Z; const x = take(t, k), at = p => (t.comp || []).find(s => s.a < p - 1e-3 && s.z > p + 1e-3 && s.k !== k), go = p => { const s = at(p), o = s && take(t, s.k); return o ? quiet(p, [x, o], Math.min(0.25, beat / 2)) : p; }; assign(t, k, go(a), go(z));
  }
  /* ganze Aufnahme für den Songteil nehmen: was andere Durchgänge desselben Teils beitragen, weicht */
  function whole(t, k, A, Z) { undo(); const x = take(t, k); t.comp = (t.comp || []).filter(c => { const o = take(t, c.k); return !(o && o.a < Z - 0.3 && o.z > A + 0.3 && c.a < Math.max(Z, x.z) && c.z > Math.min(A, x.a)); }); assign(t, k, x.a < A && taken(t, A, Z, x.a, A) ? A : x.a, x.z > Z && taken(t, A, Z, Z, x.z) ? Z : x.z); }
  function moveCut(t, i, p) { const L = t.comp, s = L[i], n = L[i + 1]; if (!s) return; if (n && n.a - s.z < 1e-3) { const x = take(t, s.k), y = take(t, n.k); p = clamp(p, Math.max(s.a + 0.05, y ? y.at : 0), Math.min(n.z - 0.05, x ? x.at + bufOf(x).duration : 1e9)); s.z = p; n.a = p; } }

  /* Umbau, Tempo und Original: Aufnahmen wandern mit ihrem Songteil */
  const moved = (P, m) => { const p = P.find(q => m >= q.a - 0.01 && m < q.z - 0.01); return p ? p.d : null; };
  function remap(P) { dawState.tracks.forEach(t => { if (!takes(t).length) return; t.takes = takes(t).map(x => { const d = moved(P, (x.a + x.z) / 2); return d == null ? x : Object.assign({}, x, { at: x.at + d, a: x.a + d, z: x.z + d }); }); t.comp = (t.comp || []).map(s => { const d = moved(P, (s.a + s.z) / 2); return d == null ? null : { a: s.a + d, z: s.z + d, k: s.k }; }).filter(Boolean).sort((a, b) => a.a - b.a).filter((s, i, l) => !i || s.a >= l[i - 1].z - 1e-3); }); }
  function stretched(r) { dawState.tracks.forEach(t => { takes(t).forEach(x => { x.at *= r; x.a *= r; x.z *= r; }); (t.comp || []).forEach(s => { s.a *= r; s.z *= r; }); if (!takes(t).length) return; if (!dawState.buffers[t.id]) (t.clips || []).forEach(c => { if (!c.k) { c.start *= r; c.dur *= r; c.offset *= r; } }); build(t); }); }
  const all = () => dawState.tracks.flatMap(t => takes(t).filter(x => x.src !== t.id && bufOf(x)).map(x => ({ track: t, take: x })));

  /* nur eine Aufnahme hören bzw. die Spur während ihrer eigenen Aufnahme stumm lassen (ClipModel.plan fragt hier) */
  let solo = null; const clipsFor = t => {
    if (R && R.id === t.id) return []; if (!solo || solo.id !== t.id) return null; const x = take(t, solo.k), b = x && bufOf(x); if (!b) return null; const a = Math.max(0, x.a, x.at); return [{ id: 'solo', src: x.src, offset: a - x.at, start: a, dur: Math.min(x.z, x.at + b.duration) - a, fi: EDGE, fo: EDGE }];
  };

  /* ---------------------------------------------------------------- Recorder */
  const WORK = `registerProcessor('sun-rec', class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(2048); this.n = 0; this.f = 0; this.on = true; this.port.onmessage = () => { this.on = false; }; }
    process(inp) { const c = inp[0], q = c && c.length ? c : null, m = this.b; if (!this.n) this.f = currentFrame; const N = 128, a = q && q[0], z = q && q[1]; for (let i = 0; i < N; i++) m[this.n + i] = a ? (z ? (a[i] + z[i]) / 2 : a[i]) : 0; this.n += N; if (this.n >= m.length) { this.port.postMessage({ f: this.f, d: m.slice(0) }); this.n = 0; } return this.on; } });`;
  let mic = null, R = null, lvl = { peak: 0, rms: 0 };   /* mic: offener Eingang · R: laufende Aufnahme */
  async function openMic() {
    await audioEngine.ensureCtx(); const ctx = audioEngine.ctx; if (mic && mic.ctx === ctx && mic.stream.active !== false) return mic; closeMic();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Dieses Gerät gibt kein Mikrofon frei.');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: !!cfg.aec, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    const src = ctx.createMediaStreamSource(stream), mute = ctx.createGain(); mute.gain.value = 0; mute.connect(ctx.destination); const m = mic = { ctx, stream, src, mute, blocks: [], keep: false, node: null };
    const got = (f, d) => { let p = 0, q = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > p) p = v; q += v * v; } lvl = { peak: Math.max(p, lvl.peak * 0.8), rms: Math.sqrt(q / d.length) }; m.blocks.push({ f, d }); if (!m.keep) while (m.blocks.length > 1 && m.blocks[m.blocks.length - 1].f - m.blocks[0].f > ctx.sampleRate * 2) m.blocks.shift(); if (R && R.live) R.live(f, d, p); };
    let ok = false; if (ctx.audioWorklet) try { if (!ctx.__recw) { const u = URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' })); await ctx.audioWorklet.addModule(u); URL.revokeObjectURL(u); ctx.__recw = true; } const n = new AudioWorkletNode(ctx, 'sun-rec', { numberOfInputs: 1, numberOfOutputs: 1 }); n.port.onmessage = e => got(e.data.f, e.data.d); src.connect(n); n.connect(mute); m.node = n; ok = true; } catch (e) { console.warn('[Aufnahme] Worklet', e); }
    if (!ok) { const n = ctx.createScriptProcessor(2048, 1, 1); n.onaudioprocess = e => got(Math.round((e.playbackTime || ctx.currentTime) * ctx.sampleRate) - 2 * 2048, new Float32Array(e.inputBuffer.getChannelData(0))); src.connect(n); n.connect(mute); m.node = n; }
    m.wl = ok; return m;
  }
  const micErr = e => { const n = e && e.name; return n === 'NotAllowedError' || n === 'SecurityError' ? 'Das Mikrofon ist nicht freigegeben. Android: Einstellungen → Apps → diese App → Berechtigungen → Mikrofon erlauben.' : n === 'NotFoundError' ? 'Kein Mikrofon gefunden.' : 'Mikrofon lässt sich nicht öffnen: ' + (e && e.message); };
  function closeMic() { if (!mic) return; const m = mic; mic = null; lvl = { peak: 0, rms: 0 }; try { if (m.node.port) { m.node.port.onmessage = null; m.node.port.postMessage(0); } m.src.disconnect(); m.node.disconnect(); m.mute.disconnect(); } catch (_) {} try { m.stream.getTracks().forEach(t => t.stop()); } catch (_) {} }
  /* geschätzte Verzögerung: Ausgabe (vom Browser gemeldet) + Eingang */
  function latAuto() { const c = audioEngine.ctx; let i = 0.02; try { const s = mic && mic.stream.getAudioTracks()[0].getSettings(); if (s && s.latency > 0 && s.latency < 0.3) i = s.latency; } catch (_) {} return c ? clamp((c.outputLatency || c.baseLatency || 0.03) + i, 0, 0.5) : 0.05; }
  const lat = () => (cfg.lat == null ? latAuto() : cfg.lat);
  /* dazu kommt der Weg durch die App: Kompressor-Vorlauf in der Spur und im Master-Limiter, je 6 ms auf ganze Abtastungen (engine_spessa.js) */
  const total = () => { const sr = audioEngine.ctx.sampleRate; return lat() + 2 * Math.floor(0.006 * sr) / sr; };
  /* n Töne ab Kontextbild f0 aus den mitgeschnittenen Blöcken */
  function cut(f0, n) { const o = new Float32Array(Math.max(0, n)); mic && mic.blocks.forEach(b => { const s = b.f - f0; if (s >= n || s + b.d.length <= 0) return; if (s >= 0) o.set(s + b.d.length <= n ? b.d : b.d.subarray(0, n - s), s); else o.set(b.d.subarray(-s, Math.min(b.d.length, n - s)), 0); }); return o; }

  const beat = () => 60 / dawState.bpm, songEnd = () => audioEngine.getTotalArrangementBars() * 4 * beat();
  /* o = { id: Spur, a: Anfang, z: Ende oder null (frei), rep: Runden, on(Ereignis) } */
  async function start(o) {
    if (R) return false; const t = track(o.id); if (!t) return false; const r = R = { id: o.id, a: o.a, z: o.z, rep: !!o.rep && o.z != null, on: o.on || (() => {}), round: 0, state: 'warte', loop: dawState.isLooping, made: [], live: null };
    try { await openMic(); } catch (e) { R = null; o.on && o.on('fehler', micErr(e)); return false; }
    if (R !== r) { closeMic(); return false; } solo = null; adopt(t); dawState.isRecordingMic = true; dawState.recordingMicTrackId = o.id; if (o.z == null && !audioEngine.getContentDurationSec()) dawState.isLooping = false;   /* leeres Projekt: nicht nach 40 Sekunden von vorn anfangen */
    await round(r); return true;
  }
  async function round(r) {
    const e = audioEngine, ctx = e.ctx, free = r.z == null; r.state = 'vor'; r.blockFrom = 0; mic.keep = true; mic.blocks.splice(0, Math.max(0, mic.blocks.length - 12)); let from = r.a, lead = 0;
    if (free && dawState.isPlaying && !r.round) { r.pst = e.playStartCtxTime; r.pso = e.playStartOffsetSec; r.a = Math.max(0, r.pso + ctx.currentTime - r.pst); r.pre = 0; go(); return; }   /* mitten im Song einsteigen */
    if (dawState.isPlaying) e.stop(false); const bar = 4 * beat(); if (cfg.pre === 'song' && r.a >= bar * 0.98) from = Math.max(0, r.a - bar); else if (cfg.pre !== 'aus') lead = bar;
    r.pre = cfg.pre === 'aus' ? 0 : beat(); r.soft = from < r.a; const T0 = ctx.currentTime + 0.12 + lead; if (lead) { const g = r.click = ctx.createGain(); g.connect(e.masterGain); for (let i = 0; i < 4; i++) synthMetronome(ctx, g, T0 - lead + i * beat(), i === 0); }
    r.t0 = T0; r.from = from; r.on('vor', { lead, from }); const wait = (T0 - 0.5 - ctx.currentTime) * 1000; if (wait > 5) await new Promise(q => { r.wake = q; setTimeout(q, wait); }); if (R !== r || r.dead) return;
    dawState.playheadSec = from; e.startAt = T0; await e.play(); e.startAt = 0; if (R !== r || r.dead) return; r.pst = e.playStartCtxTime; r.pso = e.playStartOffsetSec; go();
    function go() { r.state = 'auf'; r.round++; r.end = free ? (dawState.isLooping ? songEnd() : Infinity) : r.z; r.tail = Math.max(0, Math.min(beat(), songEnd() - r.end)); if (!isFinite(r.end)) r.tail = 0; r.peaks = []; r.live = (f, d, p) => { r.peaks.push([f / ctx.sampleRate - r.pst + r.pso - total(), p]); }; r.on('auf', r); clearInterval(r.tm); r.tm = setInterval(tick, 40); }
    function tick() { if (R !== r) { clearInterval(r.tm); return; } const p = pos(); r.on('pos', p); if (p >= r.end + r.tail + total() + 0.05) finish(r, true); }
  }
  /* Stelle in der Zeitleiste, die gerade zu hören ist – läuft auch über das Songende hinaus weiter */
  const pos = () => (R && R.pst != null && R.state === 'auf' ? R.pso + audioEngine.ctx.currentTime - R.pst : R && R.t0 ? R.from + audioEngine.ctx.currentTime - R.t0 : dawState.playheadSec);
  /* Durchgang beenden: aus den Blöcken schneiden, als Aufnahme ablegen, über den ganzen Bereich wählen */
  function finish(r, full) {
    clearInterval(r.tm); const ctx = audioEngine.ctx, sr = ctx.sampleRate, L = total(), now = pos(), t = track(r.id), z = Math.min(now - L, r.end + r.tail); r.live = null; r.state = 'fertig';
    const s = Math.max(0, r.a - Math.max(r.pre, PRE)), n = Math.round((z - s) * sr), f0 = Math.round((r.pst + s - r.pso + L) * sr); let k = null;
    if (t && z - r.a > (r.made.length ? 1.5 : 0.25)) {
      const d = cut(f0, n), buf = ctx.createBuffer(1, n, sr); buf.copyToChannel(d, 0); let peak = 0; const i0 = Math.round((r.a - s) * sr); for (let i = i0; i < n; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; }
      undo(); if (!t.takes) t.takes = []; const x = k = { id: nid('k'), src: nid('tk'), n: takes(t).reduce((m, q) => Math.max(m, q.n), 0) + 1, at: s, a: r.a, z, pk: Math.round(peak * 1000) / 1000 }; dawState.buffers[x.src] = buf;
      try { __projectIO.keep(buf, ExportUI.wav24(buf), 'Aufnahme ' + x.n + '.wav'); } catch (e) { console.warn(e); }   /* kompakt speichern (24 Bit) statt als Rohdaten */
      t.takes = takes(t).concat([x]); const busy = (p, q) => taken(t, r.a, r.end, p, q); let a = r.a, e = Math.min(z, r.end); if (r.soft && !busy(r.a - r.pre, r.a)) a = Math.max(s, r.a - r.pre); if (z > r.end && !busy(r.end, z)) e = z;   /* Auftakt und Nachklang mitnehmen, wo Platz ist */
      x.a = a; x.z = e; assign(t, x.id, a, e); r.made.push(x.id);
    }
    if (dawState.isPlaying) audioEngine.stop(false); dawState.playheadSec = r.a; mic.keep = false; r.on('take', k && take(t, k.id));
    if (full && r.rep && k) { r.state = 'pause'; r.gap = setTimeout(() => { if (R === r && !r.dead) round(r); }, 350); return; } done(r);
  }
  function done(r) { r.dead = true; clearInterval(r.tm); clearTimeout(r.gap); if (r.click) try { r.click.disconnect(); } catch (_) {} dawState.isLooping = r.loop; dawState.isRecordingMic = false; dawState.recordingMicTrackId = null; R = null; closeMic(); r.on('ende', r); try { renderArrangementHeaderBar(); renderMultiTrackLanes(); } catch (_) {} }
  function stop() { const r = R; if (!r) return; if (r.state === 'auf') { r.rep = false; finish(r, false); } else { r.dead = true; if (r.wake) r.wake(); if (dawState.isPlaying) audioEngine.stop(false); dawState.playheadSec = r.a; done(r); } }

  /* ---------------------------------------------------------------- Verzögerung messen: Klicks über den Lautsprecher, wieder aufnehmen, Abstand bestimmen */
  async function measure() {
    if (R) return null; const had = !!mic, aec = cfg.aec; cfg.aec = false; if (had) closeMic(); try { await openMic(); } finally { cfg.aec = aec; } const ctx = audioEngine.ctx, sr = ctx.sampleRate, N = 7, gap = 0.45, t0 = ctx.currentTime + 0.4, L = Math.round(0.004 * sr);
    if (dawState.isPlaying) audioEngine.stop(false); mic.keep = true; const b = ctx.createBuffer(1, L, sr), d = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.sin(2 * Math.PI * 2200 * i / sr) * Math.sin(Math.PI * i / L); const g = ctx.createGain(); g.gain.value = 0.9; g.connect(ctx.destination); for (let i = 0; i < N; i++) { const s = ctx.createBufferSource(); s.buffer = b; s.connect(g); s.start(t0 + i * gap); }
    await new Promise(q => setTimeout(q, (0.4 + N * gap + 0.35) * 1000)); const W = Math.round(0.42 * sr), res = [];
    for (let i = 1; i < N; i++) {   /* Klick im Mitschnitt suchen: stärkste Übereinstimmung mit dem gesendeten Klick, der erste deutliche Treffer zählt (nicht der Raumhall) */
      const x = cut(Math.round((t0 + i * gap) * sr), W + L), c = new Float32Array(W); let mx = 0, sum = 0; for (let k = 0; k < W; k++) { let v = 0, u = 0; for (let j = 0; j < L; j += 2) { const w = Math.sin(Math.PI * j / L); v += x[k + j] * d[j]; u += x[k + j] * Math.cos(2 * Math.PI * 2200 * j / sr) * w; } c[k] = Math.hypot(v, u); sum += c[k]; if (c[k] > mx) mx = c[k]; }
      if (mx < 8 * sum / W || mx < 1e-3) continue; let k = 0; while (c[k] < 0.6 * mx) k++; for (let j = k; j < Math.min(W, k + L); j++) if (c[j] > c[k]) k = j; res.push(k / sr);
    }
    mic.keep = false; g.disconnect(); if (!had) closeMic(); res.sort((p, q) => p - q); const med = res[res.length >> 1], near = res.filter(v => Math.abs(v - med) < 0.008); if (near.length < 4) return null; cfg.lat = Math.round(near.reduce((s, v) => s + v, 0) / near.length * 1000) / 1000; store(); return cfg.lat;
  }

  /* fertige Auswahl als normale Audio-Spur (für Jam, Zerlegen, Weitergeben) */
  async function bounce(t) {
    const end = ClipModel.end(t), off = (dawState.startOffsetMs || 0) / 1000; if (!(end > 0)) return null; await audioEngine.ensureCtx(); const sr = audioEngine.ctx.sampleRate, o = new OfflineAudioContext(1, Math.ceil((end + off) * sr), sr);
    t.clips.forEach(c => { const b = ClipModel.bufOf(t, c); if (!b || b.__parked) return; const f = ClipModel.fades(t, c); ClipModel.connect(o, b, o.destination, off + c.start, c.offset, Math.min(c.dur, b.duration - c.offset), true, { g: c.g == null ? 1 : c.g, fi: f.fi, fo: f.fo, r: 0, D: c.dur }); });
    const buf = await o.startRendering(), r = await addAudioBlobAsTrack(ExportUI.wav24(buf), t.name + ' (fertig).wav', t.name + ' (fertig)'), n = track(r.id); n.vocalCleanup = true; n.lowCut = t.lowCut; n.vol = t.vol; n.pan = t.pan; if (t.fx) n.fx = JSON.parse(JSON.stringify(t.fx)); t.mute = true; try { audioEngine.ensureTrackNode(n); audioEngine.syncAudioParams(); renderMultiTrackLanes(); renderVerticalMixer(); } catch (_) {} return n;
  }

  window.SunTakes = { list: takes, take, adopt, assign, build, pick, whole, moveCut, remove, nudge, sweep, remap, stretched, all, clipsFor, bounce, quiet, setSolo: s => { solo = s; }, solo: () => solo };
  window.SunRec = { cfg, store, start, stop, measure, lat, latAuto, active: () => R, pos, level: () => lvl, mic: () => mic, closeMic, openMic, micErr, cut, total };
})();
