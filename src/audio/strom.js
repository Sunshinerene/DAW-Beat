/* ===== Sunshine@R · Strom-Wiedergabe =====
   Eine Audiospur von 4:30 Stereo belegt entpackt rund 100 MB. Bei 18 Spuren sind das fast 2 GB – das Handy lagert dann ständig aus, Ton und Anzeige haken.
   Lange Spuren liegen deshalb nur noch als Datei vor (Platzhalter des Speicher-Sparers) und werden beim Abspielen in 4-Sekunden-Stücken gelesen,
   auf die Abtastung genau aneinandergesetzt. Suno-WAVs werden direkt aus der Originaldatei gelesen, anderes aus einer 16-Bit-Zwischendatei.
   Analyse, Jam und Export brauchen weiterhin ganze Puffer: Der Speicher-Sparer lädt sie dafür und gibt sie danach wieder frei. */
(function () {
  'use strict';
  const LS = 'sunshine.strom', SEC = 4, AHEAD = 9, MIN_SEC = 45, JOBS = 3;
  const mode = () => { try { return localStorage.getItem(LS) || 'auto'; } catch (_) { return 'auto'; } };
  const isAud = t => !!t && (t.type === 'audio' || t.type === 'stem');
  const track = id => dawState.tracks.find(t => String(t.id) === String(id) || (t.tune && t.tune.m && Object.values(t.tune.m).some(m => m.id === id)));   /* auch die tonhöhenkorrigierte Fassung gehört zur Spur */
  const mbOf = b => b.length * b.numberOfChannels * 4 / 1048576;
  const limitMB = () => (navigator.deviceMemory || 8) <= 4 ? 200 : 350;
  const totalMB = () => Object.values(dawState.buffers || {}).reduce((m, b) => m + (b && b.length ? mbOf(b) : 0), 0);
  /* Automatik: erst ab einer Menge, die den Speicher belastet – kleine Projekte bleiben komplett geladen */
  const active = () => { const m = mode(); return m === 'on' || (m === 'auto' && totalMB() >= limitMB()); };
  const fits = (t, b) => isAud(t) && !!b && b.duration >= MIN_SEC && !(Array.isArray(t.clips) && t.clips.length > 300);
  const audible = t => !!t && !t.pairOff && (dawState.tracks.some(x => x.solo) ? !!t.solo : !t.mute);
  const streamable = (id, b) => active() && fits(track(id), b);

  /* ---------------------------------------------------------------- Quelle: Originaldatei (WAV mit passender Rate) oder 16-Bit-Zwischendatei */
  async function wavInfo(blob) {
    const h = new DataView(await blob.slice(0, 65536).arrayBuffer()); if (h.byteLength < 44 || h.getUint32(0) !== 0x52494646 || h.getUint32(8) !== 0x57415645) return null;
    let p = 12, f = null; while (p + 8 <= h.byteLength) {
      const id = h.getUint32(p), n = h.getUint32(p + 4, true);
      if (id === 0x666D7420) { let tag = h.getUint16(p + 8, true); if (tag === 0xFFFE && n >= 40) tag = h.getUint16(p + 32, true); f = { tag, ch: h.getUint16(p + 10, true), rate: h.getUint32(p + 12, true), bits: h.getUint16(p + 22, true) }; }
      else if (id === 0x64617461) { if (!f) return null; const fb = f.ch * f.bits / 8; return Object.assign(f, { off: p + 8, fb, frames: Math.floor(Math.min(n, blob.size - p - 8) / fb) }); }
      p += 8 + n + (n & 1);
    } return null;
  }
  const prepared = new WeakMap(), byBlob = new WeakMap();
  async function prepare(buf, blob) {
    if (prepared.has(buf)) return prepared.get(buf); let s = blob && byBlob.get(blob) || null; if (s && (s.rate !== buf.sampleRate || Math.abs(s.frames - buf.length) > 1)) s = null; if (s) { prepared.set(buf, s); return s; }
    try { const w = blob && await wavInfo(blob); if (w && w.rate === buf.sampleRate && w.ch === buf.numberOfChannels && w.ch <= 2 && Math.abs(w.frames - buf.length) <= 1 && ((w.tag === 1 && (w.bits === 16 || w.bits === 24)) || (w.tag === 3 && w.bits === 32))) s = { blob, off: w.off, ch: w.ch, bits: w.bits, fb: w.fb, frames: w.frames, rate: w.rate, direct: true }; } catch (_) {}
    if (!s) {
      const ch = Math.min(2, buf.numberOfChannels), n = buf.length, parts = [], PART = 1 << 19, d = []; for (let c = 0; c < ch; c++) d.push(buf.getChannelData(c));
      for (let a = 0; a < n; a += PART) { const z = Math.min(n, a + PART), o = new Int16Array((z - a) * ch); for (let c = 0; c < ch; c++) { const x = d[c]; for (let i = a, j = c; i < z; i++, j += ch) { const v = x[i]; o[j] = v >= 1 ? 32767 : v <= -1 ? -32768 : Math.round(v * 32767); } } parts.push(new Blob([o])); await new Promise(r => setTimeout(r, 0)); }
      s = { blob: new Blob(parts), off: 0, ch, bits: 16, fb: ch * 2, frames: n, rate: buf.sampleRate, direct: false };
    }
    prepared.set(buf, s); if (blob) byBlob.set(blob, s); return s;
  }

  /* ---------------------------------------------------------------- Stücke lesen (gebrauchte Puffer werden wiederverwendet) */
  const pool = [], stat = { read: 0, late: 0 };
  async function read(s, i) {
    const N = s.rate * SEC, a = i * N, z = Math.min(s.frames, a + N), n = z - a; if (n <= 0) return null;
    const ab = await s.blob.slice(s.off + a * s.fb, s.off + z * s.fb).arrayBuffer(), ctx = audioEngine.ctx; let k = -1; if (n === N) k = pool.findIndex(b => b.length === N && b.numberOfChannels === s.ch && b.sampleRate === s.rate);
    const out = k >= 0 ? pool.splice(k, 1)[0] : ctx.createBuffer(s.ch, n, s.rate);
    for (let c = 0; c < s.ch; c++) {
      const d = out.getChannelData(c);
      if (s.bits === 16) { const v = new Int16Array(ab); for (let q = 0, j = c; q < n; q++, j += s.ch) d[q] = v[j] / 32768; }
      else if (s.bits === 32) { const v = new Float32Array(ab); for (let q = 0, j = c; q < n; q++, j += s.ch) d[q] = v[j]; }
      else { const v = new Uint8Array(ab); for (let q = 0, j = c * 3, st = s.ch * 3; q < n; q++, j += st) d[q] = ((v[j] | v[j + 1] << 8 | v[j + 2] << 16) << 8 >> 8) / 8388608; }
    }
    stat.read++; return out;
  }
  const giveBack = b => { if (b && pool.length < 24) pool.push(b); };
  /* vorgehaltene Stücke: Songanfang (für nahtloses Wiederholen) und Startstelle */
  const kept = new Map(), key = (id, i) => id + ':' + i; let pins = new Set();
  const chunk = (id, st, i) => { const k = key(id, i), h = kept.get(k); if (h && h.s === st.stream) return h.p; const p = read(st.stream, i); if (pins.has(k)) kept.set(k, { p, s: st.stream }); return p; };
  const list = () => Object.keys(dawState.buffers || {}).filter(id => { const b = dawState.buffers[id]; return b && b.__parked && b.stream && fits(track(id), b); });
  async function prime(ids, posSec) {
    const trim = dawState.startOffsetMs / 1000, want = new Set(), jobs = [];
    const add = (id, t) => { const st = dawState.buffers[id], i = Math.floor(Math.max(0, t) * st.stream.rate / (SEC * st.stream.rate)); if (want.has(key(id, i))) return; want.add(key(id, i)); jobs.push([id, st, i]); };
    ids.forEach(id => { const t = track(id); if (!t || !Array.isArray(t.clips)) { add(id, trim); add(id, trim + posSec); } });
    dawState.tracks.forEach(t => { if (Array.isArray(t.clips) && audible(t)) t.clips.forEach(c => { const id = ClipModel.srcId(t, c); if (ids.indexOf(id) < 0) return; [0, posSec].forEach(p => { if (c.start < p + 0.4 && c.start + c.dur > p) add(id, c.offset + Math.max(0, p - c.start)); }); }); });
    pins = want; [...kept.keys()].forEach(k => { if (!want.has(k)) kept.delete(k); }); await Promise.all(jobs.map(([id, st, i]) => chunk(id, st, i).catch(() => null)));
  }

  /* ---------------------------------------------------------------- Abspielen: jede Spur ist ein Strom aus aneinandergesetzten Stücken */
  let streams = [], jobs = 0;
  /* when = Startzeit, pos = Stelle in der Datei (s), end = Stopp-Zeit oder null, from = Wiederholen ab dieser Stelle (kurze Spuren) oder null */
  function start(eng, tr, node, st, when, pos, end, from) {
    const s = st.stream, R = s.rate, q = { eng, id: tr.id, src: String(tr.id), dest: node.input, st, t: Math.round(when * R), pos: Math.round(pos * R), end: end == null ? Infinity : Math.round(end * R), from: from == null ? -1 : Math.round(from * R), busy: false, dead: false };
    streams.push(q); pump(true);
  }
  /* ein Clip: Ausschnitt mit eigener Hüllkurve; seine Stücke laufen durch einen gemeinsamen Regler */
  function startClip(eng, tr, node, st, src, when, pos, dur, env) {
    const R = st.stream.rate, g = ClipModel.envGain(eng.ctx, node.input, when, dur, env), t = Math.round(when * R);
    streams.push({ eng, id: tr.id, src, dest: g, g, n: 0, st, t, pos: Math.round(pos * R), end: t + Math.round(dur * R), from: -1, busy: false, dead: false }); pump(true);
  }
  const done = q => { if (q.g && q.dead && !q.n) { try { q.g.disconnect(); } catch (_) {} } };
  function place(q, i, buf, own) {
    const R = q.st.stream.rate, N = SEC * R, off = q.pos - i * N; let n = Math.min(buf.length - off, q.st.stream.frames - q.pos); if (q.t + n > q.end) n = q.end - q.t; const ctx = q.eng.ctx;
    if (n > 0) {
      let t = q.t / R, o = off / R, d = n / R; const late = Math.ceil((ctx.currentTime + 0.03 - t) * R) / R; if (t < ctx.currentTime + 0.008) { stat.late++; t += late; o += late; d -= late; }
      if (d > 0) { const src = ctx.createBufferSource(); src.buffer = buf; src.connect(q.dest); if (q.g) { q.n++; src._g = q.g; } src.onended = () => { q.eng.activeStemSources = q.eng.activeStemSources.filter(x => x !== src); try { src.disconnect(); src.buffer = null; } catch (_) {} if (own) giveBack(buf); if (q.g) { q.n--; done(q); } }; src.start(t, o, d); src.__strom = q.id; q.eng.activeStemSources.push(src); }
      q.t += n; q.pos += n;
    } else q.dead = true;
    if (q.t >= q.end) q.dead = true; else if (q.pos >= q.st.stream.frames) { if (q.from >= 0) q.pos = q.from; else q.dead = true; }
  }
  function pump(first) {
    if (!streams.length) return; streams = streams.filter(q => !q.dead); const now = audioEngine.ctx ? audioEngine.ctx.currentTime : 0, open = streams.filter(q => !q.busy && q.t / q.st.stream.rate < now + AHEAD).sort((a, b) => a.t / a.st.stream.rate - b.t / b.st.stream.rate);
    for (const q of open) {
      const urgent = q.t / q.st.stream.rate < now + 1.2; if (!urgent && (jobs >= JOBS || first)) break;
      const i = Math.floor(q.pos / (SEC * q.st.stream.rate)), k = key(q.src, i), pinned = pins.has(k); q.busy = true; jobs++;
      chunk(q.src, q.st, i).then(b => { if (q.dead) { if (!pinned) giveBack(b); return; } if (!b) { q.dead = true; return; } place(q, i, b, !pinned); }).catch(e => { q.dead = true; try { Health.log('Lesen fehlgeschlagen (' + q.src + '): ' + (e && e.message), 'strom'); } catch (_) {} fail(q.src); }).finally(() => { q.busy = false; jobs--; });
    }
  }
  function stop() { streams.forEach(q => { q.dead = true; if (q.g) try { q.g.disconnect(); } catch (_) {} }); streams = []; }
  /* Datei nicht lesbar → Spur ganz normal laden */
  const failed = new Set(); function fail(id) { if (failed.has(id)) return; failed.add(id); const b = dawState.buffers[id]; if (b && b.__parked) { b.stream = null; if (window.Saver) Saver.reconcile().catch(() => {}); } }
  /* während der Wiedergabe hörbar gewordene Spuren einklinken */
  function join() {
    const e = audioEngine; if (!dawState.isPlaying || !e.ctx) return; const run = new Set(streams.filter(q => !q.dead).map(q => q.id)); e.activeStemSources.forEach(s => { if (s.__strom) run.add(s.__strom); });
    const L = new Set(list()), miss = dawState.tracks.filter(t => isAud(t) && audible(t) && !run.has(t.id) && (Array.isArray(t.clips) ? t.clips.some(c => L.has(ClipModel.srcId(t, c))) : L.has(String(t.id)))); if (!miss.length) return;
    const total = e.getTotalArrangementBars() * 240 / dawState.bpm, when = e.ctx.currentTime + 0.12; let pos = e.playStartOffsetSec + (when - e.playStartCtxTime); if (dawState.isLooping) pos %= total; const end = dawState.isLooping ? when + (total - pos) : null;
    miss.forEach(t => { if (Array.isArray(t.clips)) { const n = e.channelNodes[t.id]; if (n) ClipModel.schedule(e, t, n, when, pos, end, true); } else e.scheduleOne(t, when, pos, end); });
  }
  const running = id => streams.some(q => !q.dead && q.id === id) || audioEngine.activeStemSources.some(s => s.__strom === id);
  window.SunStrom = { audible, startClip, running, mode, setMode: m => { try { localStorage.setItem(LS, m); } catch (_) {} }, active, streamable, fits, prepare, wavInfo, prepared: b => prepared.get(b) || null, list, prime, start, pump, stop, join, totalMB, limitMB, stat, _read: read, _count: () => streams.filter(q => !q.dead).length, SEC };
})();
