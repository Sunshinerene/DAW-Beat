/* ===== Sunshine@R · Tonhöhenkorrektur im Projekt (2.0) =====
   track.tune = { on, amt: 0…1, root, mode, ref, m: { [Original-Puffer]: { id: korrigierter Puffer, k: Kennung } } }.
   Clips und Aufnahmen bleiben unverändert: ClipModel.bufOf() nimmt die korrigierte Fassung, solange tune.on gilt und sie berechnet ist – sonst spielt das Original. Dadurch stimmen Zurück, Songumbau, Schnitt und Export von selbst. */
(function () {
  'use strict';
  const P = window.SunPitch, buf = id => dawState.buffers[id], nap = () => new Promise(r => setTimeout(r, 0)); let uid = 0;
  const NAMES = () => (window.Creative && Creative.NAMES) || ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], role = t => (window.StudioAI ? StudioAI.dsp.roleOf(t.name, t.type) : 'other');
  /* Spuren, bei denen es sinnvoll ist: Aufnahmen und Gesang zuerst, Schlagzeug nie */
  function tracks() { const L = dawState.tracks.filter(t => ClipModel.isAud(t) && ClipModel.list(t).length && (t.type === 'mic' || role(t) !== 'drums')), w = t => (t.type === 'mic' ? 0 : role(t) === 'vocal' ? 1 : 2); return L.sort((a, b) => w(a) - w(b)); }
  const srcs = t => Array.from(new Set(ClipModel.list(t).map(c => String(c.src || t.id))));
  const sig = (t, b) => [Math.round(t.tune.amt * 100), t.tune.root, t.tune.mode, t.tune.ref || 0, b.length].join('|');

  /* ---------------------------------------------------------------- Messung je Puffer (bleibt im Speicher, sie ist klein) */
  const memo = new Map();
  async function measure(id, step) {
    const b0 = buf(id); if (!b0) return null; const h = memo.get(id); if (h && h.len === b0.length && (b0.__parked || h.rev === rev(b0))) return h.T; if (b0.__parked && window.Saver) await Saver.ensure([id]); const b = buf(id); if (!b || b.__parked) return null;
    const T = await P.track(chans(b), b.sampleRate, async p => { if (step) step(p); await nap(); }); memo.set(id, { len: b.length, rev: rev(b), T }); return T;
  }
  const chans = b => { const o = []; for (let c = 0; c < Math.min(2, b.numberOfChannels); c++) o.push(b.getChannelData(c)); return o; };
  /* Fingerabdruck: erkennt, wenn ein Puffer durch Transponieren oder Tempo ersetzt wurde */
  const marks = new WeakMap(), rev = b => { if (marks.has(b)) return marks.get(b); const d = b.getChannelData(0); let s = 0; for (let i = 0; i < 97; i++) s = (s * 31 + Math.round((d[Math.floor(i * (d.length - 1) / 96)] || 0) * 8388607)) | 0; marks.set(b, s); return s; };

  /* ---------------------------------------------------------------- Tonart: aus dem Song ohne Schlagzeug und ohne die Stimme selbst, sonst aus der Stimme */
  async function findKey(t) {
    const C = window.Creative, L = dawState.tracks.filter(x => x !== t && x.type !== 'mic' && x.type !== 'midi' && buf(x.id) && role(x) !== 'drums' && role(x) !== 'vocal'); L.sort((a, b) => (buf(a.id).__parked ? 1 : 0) - (buf(b.id).__parked ? 1 : 0)); const use = L.slice(0, 4);
    if (C && use.length) { if (use.some(x => buf(x.id).__parked) && window.Saver) await Saver.ensure(use.map(x => x.id)); await nap(); try { const k = C.detectKey(use.map(x => buf(x.id)).filter(b => b && !b.__parked), { maxSec: 60, startSec: (dawState.startOffsetMs || 0) / 1000 + Math.max(0, Math.min(40, (audioEngine.getContentDurationSec() - 60) / 2)) }); if (k && !k.error) return { root: k.root, mode: k.mode, ref: Math.abs(k.tuneCents || 0) >= 8 ? k.tuneCents / 100 : 0, from: 'song' }; } catch (e) { console.warn('[Tonhöhe] Tonart', e); } }
    const ch = new Float64Array(12); for (const id of srcs(t)) { const T = await measure(id); if (T) T.m.forEach((v, i) => { if (v) ch[((Math.round(v) % 12) + 12) % 12] += T.en[i]; }); } if (!C || !ch.some(v => v)) return { root: 0, mode: 'chrom', ref: 0, from: 'leer' }; const k = C.keyFromChroma(ch); return { root: k.root, mode: k.mode, ref: 0, from: 'stimme' };
  }

  /* ---------------------------------------------------------------- Berechnen */
  const jobs = new Map(); let count = 0;
  /* WAV mit 24 Bit in Stücken, damit die Anzeige bei ganzen Songs nicht stockt */
  async function wav(b) {
    const nc = b.numberOfChannels, n = b.length, sr = b.sampleRate, D = chans(b), by = n * nc * 3, h = new DataView(new ArrayBuffer(44)), w = (o, s) => { for (let i = 0; i < 4; i++) h.setUint8(o + i, s.charCodeAt(i)); }; w(0, 'RIFF'); h.setUint32(4, 36 + by, true); w(8, 'WAVE'); w(12, 'fmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, nc, true); h.setUint32(24, sr, true); h.setUint32(28, sr * nc * 3, true); h.setUint16(32, nc * 3, true); h.setUint16(34, 24, true); w(36, 'data'); h.setUint32(40, by, true);
    const parts = [h.buffer], N = 1 << 18; for (let a = 0; a < n; a += N) { const z = Math.min(n, a + N), o = new Uint8Array((z - a) * nc * 3); let p = 0; for (let i = a; i < z; i++) for (let c = 0; c < nc; c++) { const v = D[c][i], x = v >= 1 ? 8388607 : v <= -1 ? -8388608 : Math.round(v * 8388607); o[p++] = x & 255; o[p++] = (x >> 8) & 255; o[p++] = (x >> 16) & 255; } parts.push(o); await nap(); } return new Blob(parts, { type: 'audio/wav' });
  }
  /* alle Quellen der Spur auf den Stand von t.tune bringen → true, wenn sich etwas geändert hat (false: überholt oder nichts zu tun) */
  async function update(t, step) {
    const tok = ++uid; jobs.set(t.id, tok); const live = () => jobs.get(t.id) === tok && dawState.tracks.indexOf(t) >= 0 && t.tune; let n = 0; if (!t.tune || !t.tune.on) { jobs.delete(t.id); return false; } if (!t.tune.m) t.tune.m = {};
    if (!ClipModel.has(t)) ClipModel.materialize(t); const L = srcs(t); count++;
    try {
      for (let i = 0; i < L.length; i++) {
        const id = L[i], st = p => { if (step) step((i + p) / L.length); }, b0 = buf(id), h = t.tune.m[id]; if (!b0) continue; if (h && h.k === sig(t, b0) && buf(h.id)) continue;
        const T = await measure(id, p => st(p * 0.7)); if (!live()) return false; if (!T) continue; if (buf(id).__parked && window.Saver) await Saver.ensure([id]); const b = buf(id); if (!live() || !b || b.__parked) return false; const k = sig(t, b), o = { amt: t.tune.amt, root: t.tune.root, mode: t.tune.mode, ref: t.tune.ref };
        const out = await P.render(chans(b), b.sampleRate, T, P.plan(T, o), async p => { st(0.7 + p * 0.3); await nap(); }); if (!live()) return false;
        const nb = audioEngine.ctx.createBuffer(out.length, b.length, b.sampleRate); out.forEach((d, c) => nb.copyToChannel(d, c)); const nid = 'tp' + Date.now().toString(36) + (uid++).toString(36); try { __projectIO.keep(nb, await wav(nb), 'Tonhöhe ' + (t.name || '') + '.wav'); } catch (e) { console.warn(e); }
        dawState.buffers[nid] = nb; t.tune.m[id] = { id: nid, k }; n++; await nap(); if (!live()) return n > 0;
      }
      Object.keys(t.tune.m).forEach(id => { if (L.indexOf(id) < 0) delete t.tune.m[id]; }); SunTakes.sweep(); return n > 0;
    } finally { count--; if (jobs.get(t.id) === tok) jobs.delete(t.id); }
  }
  /* hörbar machen: Anzeige neu, laufende Wiedergabe übernimmt die neue Fassung an derselben Stelle */
  function refresh() { try { renderMultiTrackLanes(); } catch (_) {} if (dawState.isPlaying && !(window.SunRec && SunRec.active())) audioEngine.seek(dawState.playheadSec); }
  const wait = new Map(); function later(t) { clearTimeout(wait.get(t.id)); wait.set(t.id, setTimeout(() => { wait.delete(t.id); update(t).then(ch => { if (ch) refresh(); }).catch(e => console.warn('[Tonhöhe]', e)); }, 80)); }
  /* Einstellungen setzen (Zurück-Schritt legt der Aufrufer an) */
  function set(t, o) { t.tune = Object.assign({ on: false, amt: 0.3, root: 0, mode: 'chrom', ref: 0, m: {} }, t.tune || {}, o); }
  /* Puffer der Spur wurden ersetzt (Transponieren, Tempo): Tonart mitnehmen, neu berechnen */
  function changed(t, semis) { if (!t || !t.tune) return; if (semis) t.tune.root = (((t.tune.root + semis) % 12) + 12) % 12; t.tune.m = {}; srcs(t).forEach(id => memo.delete(id)); if (t.tune.on) later(t); }
  /* fürs Bild: gemessene und geplante Kurve je Clip */
  const plans = new Map(); function view(t) { return ClipModel.list(t).map(c => { const id = String(c.src || t.id), h = memo.get(id); if (!h) return null; const o = t.tune, k = id + '|' + h.rev + '|' + [o.amt, o.root, o.mode, o.ref].join(); let p = plans.get(k); if (!p) { if (plans.size > 24) plans.clear(); p = P.plan(h.T, o); plans.set(k, p); } return { at: c.start, off: c.offset, dur: c.dur, T: h.T, P: p }; }).filter(Boolean); }
  /* vor dem Export: laufende Berechnungen abwarten */
  async function ready() { for (const [id] of Array.from(wait)) { const t = dawState.tracks.find(x => x.id === id); clearTimeout(wait.get(id)); wait.delete(id); if (t) await update(t); } while (count) await new Promise(r => setTimeout(r, 60)); }
  window.SunTune = { tracks, srcs, measure, findKey, update, refresh, later, set, changed, view, ready, NAMES, busy: () => count > 0 || wait.size > 0 };
})();
