/* ===== Sunshine@R · Songtext: die Stimme im Projekt (1.97) =====
   Verbindet ausrichten.js mit dem Projekt: welche Spur singt, ihre Hüllkurve auf der Zeitachse (auch bei geschnittenen und umgebauten Spuren), alle Zeilen an der Stimme ausrichten, einen Fingertipp auf den nächsten Einsatz ziehen. */
(function () {
  'use strict';
  const A = window.SunAlign, S = () => dawState.sections, beat = () => 60 / dawState.bpm, HOP = A.HOP, LEAD = 0.04;   /* die Zeile leuchtet einen Hauch vor dem ersten Ton */
  let memo = null; const nap = () => new Promise(r => setTimeout(r, 0));
  const tracks = () => dawState.tracks.filter(t => t.type !== 'midi' && (dawState.buffers[t.id] || (t.clips || []).length));
  /* Hauptstimme nach Namen; Chor und Doppelungen nur, wenn es nichts anderes gibt */
  function guess() { const D = window.StudioAI && StudioAI.dsp, V = tracks().filter(t => t.type !== 'mic' && D && D.roleOf(t.name, t.type) === 'vocal'), m = V.filter(t => !/back|harmon|choir|chor\b|adlib|ad-lib|double/i.test(t.name || '')), M = tracks().filter(t => t.type === 'mic'); return (m[0] || V[0] || M[0] || {}).id || null; }
  const key = t => JSON.stringify([t.id, dawState.startOffsetMs || 0, (t.clips || []).map(c => [c.src, c.start, c.offset, c.dur]), dawState.buffers[t.id] ? dawState.buffers[t.id].duration : 0]);
  async function env(id) {
    const t = tracks().find(x => String(x.id) === String(id)); if (!t) return null; const k = key(t); if (memo && memo.k === k) return memo; const ids = Array.from(new Set(ClipModel.list(t).map(c => String(c.src || t.id)))); if (window.Saver && Saver.ensure && ids.some(i => dawState.buffers[i] && dawState.buffers[i].__parked)) await Saver.ensure(ids);
    const C = ClipModel.list(t), end = C.reduce((m, c) => Math.max(m, c.start + c.dur), 0), out = new Float32Array(Math.max(1, Math.ceil(end / HOP))).fill(-120);
    for (const c of C) { const b = ClipModel.bufOf(t, c); if (!b || b.__parked) continue; const ch = [b.getChannelData(0)].concat(b.numberOfChannels > 1 ? [b.getChannelData(1)] : []); for (let x = 0; x < c.dur; x += 20) { const p = Math.min(0.05, c.offset + x), e = A.envelope(ch, b.sampleRate, c.offset + x - p, Math.min(b.duration, c.offset + Math.min(c.dur, x + 20))), o = Math.round((c.start + x - p) / HOP), s = Math.round(p / HOP); for (let i = s; i < e.length; i++) if (o + i >= 0 && o + i < out.length && e[i] > out[o + i]) out[o + i] = e[i]; await nap(); } }
    const v = A.voice(out); return (memo = { k, id: t.id, env: out, v });
  }
  /* alle Zeilen an der Stimme ausrichten (Zurück-Schritt legt der Aufrufer an) → { n: Zeilen, bad: unsichere } oder null (keine Stimme gefunden) */
  async function fit(id, alive) {
    const m = await env(id), X = window.SunText, L = X.lines(); if (!m || !m.v || !L.length) return null; const P = S(), byId = i => P.find(s => s.id === i), mk = L.some(l => l.n); let bar = 0; const secs = window.SunParts && SunParts.needsFit && SunParts.needsFit() ? [] : P.map(s => { const a = SunArr.at(bar); bar += s.bars; return { a, z: SunArr.at(bar), k: X.kind(s.name) }; });
    let k = ''; const I = L.map((l, i) => { const n = l.n ? 1 : !mk && !l.i ? 1 : !i ? 1 : 0; if (n) k = l.n ? (l.n === 'x' ? '' : l.n) : X.kind(byId(l.sec).name); return { x: l.x, k, n }; });
    const R = await A.align(m.env, I, { secs, beat: beat(), breathe: nap }); if (!R || (alive && !alive())) return null; let bad = 0; const T = R.map((r, i) => { const u = r.q < 0.4 || r.m < 0.7; if (u) bad++; return { x: L[i].x, n: L[i].n, sec: L[i].sec, t: Math.max(0, r.a - LEAD), d: r.z > r.a ? r.z - r.a + LEAD : 0, u }; });
    X.place(T); return { n: L.length, bad };
  }
  /* getippte Zeit → Einsatz der Stimme in der Nähe (Finger kommen eher zu spät), sonst null */
  function snap(t) { if (!memo || !memo.v || !tracks().some(x => key(x) === memo.k)) return null; let best = null; memo.v.cand.forEach(c => { const a = c.i * HOP; if (a < t - 0.4 || a > t + 0.18 || !(c.gap > 0.08 || c.dip >= 9)) return; const v = Math.abs(a - (t - 0.08)) - (c.gap > 0.25 ? 0.12 : 0); if (!best || v < best.v) best = { v, t: a - LEAD }; }); return best ? Math.max(0, best.t) : null; }
  /* im Hintergrund zuhören, damit Tipps auf die Stimme springen (nur wenn die Spur schon im Speicher liegt) */
  function warm(id) { const t = tracks().find(x => String(x.id) === String(id)); if (t && ClipModel.list(t).every(c => { const b = ClipModel.bufOf(t, c); return b && !b.__parked; })) env(id).catch(e => console.warn('[Songtext] Stimme', e)); }
  window.SunVoice = { tracks, guess, env, fit, snap, warm };
})();
