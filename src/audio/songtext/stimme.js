/* ===== Sunshine@R · Songtext: die Stimme im Projekt (1.97 bis 1.99) =====
   Verbindet ausrichten.js mit dem Projekt: welche Spur singt, ihre Hüllkurve auf der Zeitachse (auch bei geschnittenen und umgebauten Spuren; bei fertigen Songs über mixstimme.js), alle Zeilen an der Stimme ausrichten, einen Fingertipp auf den nächsten Einsatz ziehen. */
(function () {
  'use strict';
  const A = window.SunAlign, S = () => dawState.sections, beat = () => 60 / dawState.bpm, HOP = A.HOP, LEAD = 0.04;   /* die Zeile leuchtet einen Hauch vor dem ersten Ton */
  let memo = null; const nap = () => new Promise(r => setTimeout(r, 0));
  const tracks = () => dawState.tracks.filter(t => t.type !== 'midi' && (dawState.buffers[t.id] || (t.clips || []).length));
  /* Hauptstimme nach Namen; Chor und Doppelungen nur, wenn es nichts anderes gibt */
  function guess() { const D = window.StudioAI && StudioAI.dsp, V = tracks().filter(t => t.type !== 'mic' && D && D.roleOf(t.name, t.type) === 'vocal'), m = V.filter(t => !/back|harmon|choir|chor\b|adlib|ad-lib|double/i.test(t.name || '')), M = tracks().filter(t => t.type === 'mic'); return (m[0] || V[0] || M[0] || {}).id || null; }
  /* sonst: liegt der Song als eine einzige Datei vor, ist es diese */
  function pick() { const v = guess(); if (v != null) return v; const D = window.StudioAI && StudioAI.dsp, M = tracks().filter(t => D && D.roleOf(t.name, t.type) === 'other' && !SunNames.isStem(t.name)), N = M.filter(t => /\b(full|mix|master|original|song)\b/i.test(t.name)); return M.length === 1 ? M[0].id : N.length === 1 ? N[0].id : null; }
  const key = t => JSON.stringify([t.id, dawState.startOffsetMs || 0, (t.clips || []).map(c => [c.src, c.start, c.offset, c.dur]), dawState.buffers[t.id] ? dawState.buffers[t.id].duration : 0]);
  async function env(id, step) {
    const t = tracks().find(x => String(x.id) === String(id)); if (!t) return null; const k = key(t); if (memo && memo.k === k) return memo; const ids = Array.from(new Set(ClipModel.list(t).map(c => String(c.src || t.id)))); if (window.Saver && Saver.ensure && ids.some(i => dawState.buffers[i] && dawState.buffers[i].__parked)) await Saver.ensure(ids);
    const C = ClipModel.list(t), end = C.reduce((m, c) => Math.max(m, c.start + c.dur), 0), out = new Float32Array(Math.max(1, Math.ceil(end / HOP))).fill(-120);
    for (const c of C) { const b = ClipModel.bufOf(t, c); if (!b || b.__parked) continue; const ch = [b.getChannelData(0)].concat(b.numberOfChannels > 1 ? [b.getChannelData(1)] : []); for (let x = 0; x < c.dur; x += 20) { const p = Math.min(0.05, c.offset + x), e = A.envelope(ch, b.sampleRate, c.offset + x - p, Math.min(b.duration, c.offset + Math.min(c.dur, x + 20))), o = Math.round((c.start + x - p) / HOP), s = Math.round(p / HOP); for (let i = s; i < e.length; i++) if (o + i >= 0 && o + i < out.length && e[i] > out[o + i]) out[o + i] = e[i]; await nap(); } }
    let e = out, mix = false; const D = window.StudioAI && StudioAI.dsp; if (t.type !== 'mic' && !(D && D.roleOf(t.name, t.type) === 'vocal') && A.isMix(out)) {
      mix = true; const G = C.map(c => { const b = ClipModel.bufOf(t, c); return b && !b.__parked ? { l: b.getChannelData(0), r: b.numberOfChannels > 1 ? b.getChannelData(1) : null, sr: b.sampleRate, at: c.start, off: c.offset, dur: c.dur } : null; }).filter(Boolean); e = await A.mixEnvelope(G.filter(g => g.sr === G[0].sr), out.length, { bar: 4 * beat(), t0: SunArr.at(0), fft: D.makeFFT, step: async p => { if (step) step(p); await nap(); } });
    } const v = A.voice(e); return (memo = { k, id: t.id, env: e, v, mix });
  }
  /* alle Zeilen an der Stimme ausrichten (Zurück-Schritt legt der Aufrufer an) → { n: Zeilen, bad: unsichere, mix: aus fertigem Mix, fix: Fixpunkte } oder null (keine Stimme gefunden) */
  async function fit(id, alive, step) {
    const m = await env(id, step), X = window.SunText, L = X.lines(); if (!m || !m.v || !L.length) return null; const P = S(), byId = i => P.find(s => s.id === i), mk = L.some(l => l.n); const secs = window.SunParts && SunParts.needsFit && SunParts.needsFit() ? [] : X.secs();
    let k = ''; const I = L.map((l, i) => { const n = l.n ? 1 : !mk && !l.i ? 1 : !i ? 1 : 0; if (n) k = l.n ? (l.n === 'x' ? '' : l.n) : X.kind(byId(l.sec).name); return { x: l.x, k, n, fix: l.f ? l.a + LEAD : null }; });   /* von Hand gesetzte Zeilen sind Fixpunkte */
    const R = await A.align(m.env, I, { secs, beat: beat(), breathe: nap }); if (!R || (alive && !alive())) return null; let bad = 0; const T = R.map((r, i) => { const f = L[i].f, u = !f && (r.q < 0.4 || r.m < 0.7); if (u) bad++; return { x: L[i].x, n: L[i].n, sec: L[i].sec, f, t: f ? L[i].a : Math.max(0, r.a - LEAD), d: r.z > r.a ? r.z - r.a + LEAD : 0, u }; });
    X.place(T); return { n: L.length, bad, mix: m.mix, fix: L.filter(l => l.f).length };
  }
  /* getippte Zeit → Einsatz der Stimme in der Nähe (Finger kommen eher zu spät), sonst null */
  function snap(t) { if (!memo || !memo.v || !tracks().some(x => key(x) === memo.k)) return null; let best = null; memo.v.cand.forEach(c => { const a = c.i * HOP, x = memo.mix; if (a < t - (x ? 0.28 : 0.4) || a > t + (x ? 0.1 : 0.18) || !(c.gap > (x ? 0.2 : 0.08) || (!x && c.dip >= 9))) return;   /* im Mix nur deutliche Einsätze */ const v = Math.abs(a - (t - 0.08)) - (c.gap > 0.25 ? 0.12 : 0); if (!best || v < best.v) best = { v, t: a - LEAD }; }); return best ? Math.max(0, best.t) : null; }
  /* im Hintergrund zuhören, damit Tipps auf die Stimme springen (nur wenn die Spur schon im Speicher liegt) */
  function warm(id) { const t = tracks().find(x => String(x.id) === String(id)); if (t && t.type !== 'midi' && (t.type === 'mic' || (window.StudioAI && StudioAI.dsp.roleOf(t.name, t.type) === 'vocal')) && ClipModel.list(t).every(c => { const b = ClipModel.bufOf(t, c); return b && !b.__parked; })) env(id).catch(e => console.warn('[Songtext] Stimme', e)); }
  /* n Balken (0…1) für die Zeitleiste: die gehörte Stimme, solange sie nicht bekannt ist die Lautstärke der Spur → { k: Kennung, w } */
  let bars = null;
  function wave(id, n, end) {
    const t = tracks().find(x => String(x.id) === String(id)), m = t && memo && memo.v && memo.k === key(t) ? memo : null, k = t ? key(t) + '|' + n + '|' + end + (m ? '|v' : '|' + ClipModel.list(t).map(c => { const b = ClipModel.bufOf(t, c); return b && !b.__parked ? 1 : 0; }).join('')) : 'leer|' + n; if (bars && bars.k === k) return bars; const w = new Float32Array(n);
    if (m) { const top = m.v.top; for (let i = 0; i < n; i++) { const z = Math.min(m.env.length, Math.ceil((i + 1) * end / n / HOP)); const a = Math.floor(i * end / n / HOP); let v = 0; for (let j = a; j < z; j++) v += Math.min(1, Math.max(0, (m.env[j] - top + 27) / 30)); w[i] = Math.min(1, 1.25 * v / Math.max(1, z - a)); }   /* Mittel statt Spitze: auch bei langen Songs bleiben Pausen sichtbar */ }
    else if (t) { let mx = 0; ClipModel.list(t).forEach(c => { const b = ClipModel.bufOf(t, c); if (!b || b.__parked) return; const d = b.getChannelData(0), sr = b.sampleRate; for (let i = Math.max(0, Math.floor(c.start / end * n)); i < n; i++) { const a = i * end / n; if (a >= c.start + c.dur) break; const s = Math.max(0, a - c.start + c.offset) * sr, st = end / n * sr / 160; let v = 0; for (let j = 0; j < 160; j++) { const x = Math.abs(d[Math.floor(s + j * st)] || 0); if (x > v) v = x; } if (v > w[i]) w[i] = v; if (v > mx) mx = v; } }); if (mx) for (let i = 0; i < n; i++) w[i] /= mx; }
    return (bars = { k, w });
  }
  window.SunVoice = { tracks, guess, pick, env, fit, snap, warm, wave };
})();
