/* ===== Sunshine@R · Beatbox erkennen (2.1) =====
   hits(): einzelne Schläge in einer Mikrofonaufnahme finden (Zeit, Stärke, Klangmerkmale). sort(): Kick, Clap/Snare oder Hi-Hat – nach angelernten Lauten, sonst nach Tiefen und Höhen, wobei die Grenzen in die Lücken der Aufnahme rutschen.
   grid(): Schläge auf 16 Schritte je Takt legen; gleicht eine gleichmäßige Verspätung (Mikrofon, Bluetooth) aus und erkennt Swing. merge(): mehrere Takte zu einem Muster.
   Rechnet nur mit Zahlen und kennt weder DOM noch Projekt (Test: beatbox_test.cjs). */
(function () {
  'use strict';
  const W = 512, EDGE = [40, 180, 450, 1200, 2800, 5500, 9000, 16000], NB = EDGE.length - 1, ROWS = ['kick', 'clap', 'hat'];
  const pct = (a, p) => { const b = Array.from(a).sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(p * b.length))] : 0; };

  /* x = Mono, o = { fft: N → (re, im), step: Sechzehntel in s } → [{ t (s), e: Spitze 0…1, f: Merkmale }] */
  function hits(x, sr, o) {
    const H = Math.round(sr * 0.004), n = Math.max(0, Math.floor((x.length - W) / H)), P = new Float32Array(n * NB), F = o.fft(W), re = new Float64Array(W), im = new Float64Array(W), win = new Float32Array(W), kb = EDGE.map(f => Math.max(1, Math.round(f * W / sr))); for (let i = 0; i < W; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / W); if (n < 20) return [];
    for (let t = 0; t < n; t++) { for (let i = 0; i < W; i++) { re[i] = x[t * H + i] * win[i]; im[i] = 0; } F(re, im); for (let b = 0; b < NB; b++) { let s = 0; for (let k = kb[b]; k < Math.min(W / 2, Math.max(kb[b] + 1, kb[b + 1])); k++) s += re[k] * re[k] + im[k] * im[k]; P[t * NB + b] = s; } }
    const col = b => { const a = new Float32Array(n); for (let t = 0; t < n; t++) a[t] = P[t * NB + b]; return a; }, noise = []; let mx = 0; for (let t = 0; t < n; t++) { let s = 0; for (let b = 0; b < NB; b++) s += P[t * NB + b]; if (s > mx) mx = s; } for (let b = 0; b < NB; b++) noise.push(Math.max(pct(col(b), 0.2) * 5, mx * 2e-5));
    /* Anstieg je Band in Zehnerlogarithmen über dem Raumgeräusch, 8 ms Abstand */
    const L = P.map((v, i) => Math.log10(v + noise[i % NB])), fl = new Float32Array(n); for (let t = 2; t < n; t++) { let s = 0; for (let b = 0; b < NB; b++) { const d = L[t * NB + b] - L[(t - 2) * NB + b]; if (d > 0) s += d; } fl[t] = s; }
    const gap = Math.max(12, Math.round(0.6 * (o.step || 0.12) / 0.004)), C = []; for (let t = 2; t < n - 2; t++) { if (fl[t] < 1.1) continue; let top = true; for (let k = -5; k <= 5 && top; k++) if (k && t + k >= 0 && t + k < n && (fl[t + k] > fl[t] || (fl[t + k] === fl[t] && k < 0))) top = false; if (top) C.push(t); }
    const amp = new Float32Array(x.length); { let l = 0, y = 0; const a = 1 - Math.exp(-2 * Math.PI * 30 / sr), g = Math.exp(-1 / (0.0012 * sr)); for (let i = 0; i < x.length; i++) { l += (x[i] - l) * a; const v = Math.abs(x[i] - l); y = v > y ? v : y * g; amp[i] = y; } }
    let R = C.map(t => {
      const c = t * H + W / 2, a = Math.max(0, c - Math.round(0.022 * sr)), z = Math.min(x.length, c + Math.round(0.045 * sr)); let e = 0; for (let i = a; i < z; i++) if (amp[i] > e) e = amp[i]; let lo = a, m = 1e9; for (let i = a; i < Math.min(z, c + Math.round(0.004 * sr)); i++) if (amp[i] < m) { m = amp[i]; lo = i; } let i = lo; const th = m + (e - m) * 0.18; while (i < z && amp[i] < th) i++;
      const f0 = Math.max(0, Math.round((i - W * 0.35) / H)), S = new Float64Array(NB); let tot = 0; for (let k = f0; k < Math.min(n, f0 + 13); k++) for (let b = 0; b < NB; b++) { const v = Math.max(0, P[k * NB + b] - noise[b] * 0.25); S[b] += v; tot += v; }
      let pk = 0, dk = 0; for (let k = f0; k < Math.min(n, f0 + 45); k++) { let s = 0; for (let b = 0; b < NB; b++) s += P[k * NB + b]; if (s > pk) pk = s; if (s > pk * 0.04) dk = k - f0; } return { t: i / sr, e, fl: fl[t], p: tot, f: Array.from(S, v => Math.log10(v / (tot || 1) + 1e-3)).concat([Math.min(1, dk / 40)]) };
    });
    /* Doppelte (ein Laut, zwei Anstiege) zusammenlegen, Kleinkram gegen die lauten Schläge weglassen */
    R.sort((a, b) => a.t - b.t); const out = []; R.forEach(h => { const l = out[out.length - 1]; if (l && h.t - l.t < gap * 0.004) { if (h.e > l.e * 2.2 && h.t - l.t > 0.03) out[out.length - 1] = h; else { l.e = Math.max(l.e, h.e); l.p = Math.max(l.p, h.p); } } else out.push(h); }); const big = pct(out.map(h => h.p), 0.8), top = pct(out.map(h => h.fl), 0.7), quiet = pct(amp.filter((_, i) => i % 61 === 0), 0.2) * 6; return out.filter(h => h.e > quiet && h.p > big * 0.004 && h.fl > Math.max(1.1, top * 0.2));
  }

  /* ---------------------------------------------------------------- Zuordnung */
  /* zwei Kennzahlen: Anteil der Tiefen (unter 450 Hz) und der Höhen (über 5,5 kHz), je gegen den Rest */
  const lg = v => Math.log10(v + 2e-3), two = f => { const p = f.slice(0, NB).map(v => Math.pow(10, v)), l = p[0] + p[1], m = p[2] + p[3] + p[4], h = p[5] + p[6]; return [lg(l) - lg(m + h), lg(h) - lg(l + m)]; };
  /* Grenze zwischen zwei Gruppen: größte Lücke in der Nähe des üblichen Werts; ohne klare Lücke der übliche Wert */
  function cut(V, std) { const s = V.slice().sort((a, b) => a - b); let best = 0.12, at = std; for (let i = 1; i < s.length; i++) { const m = (s[i] + s[i - 1]) / 2, v = Math.min(1, s[i] - s[i - 1]) - 0.4 * Math.abs(m - std); if (s[i] - s[i - 1] > 0.2 && Math.abs(m - std) < 1.1 && v > best) { best = v; at = m; } } return at; }
  /* „Bumm“ gesprochen hat zwei Anstiege: gleicher Laut kurz danach und viel leiser (Ausklang) oder kurz davor und leiser (Anlaut) zählt nicht extra */
  const tidy = H => H.filter((h, i) => { const a = H[i - 1], b = H[i + 1]; return !(a && a.k === h.k && h.t - a.t < 0.14 && h.p < a.p * 0.32) && !(b && b.k === h.k && b.t - h.t < 0.11 && h.p < b.p * 0.5); });
  const dist = (a, b, s) => { let d = 0; for (let i = 0; i < a.length; i++) { const v = (a[i] - b[i]) / (s ? s[i] : 1); d += v * v; } return d; };
  /* own = { kick: [Merkmale …], clap: …, hat: … } aus dem Anlernen (nur wenn alle drei da sind), sonst null → dieselben Schläge mit k */
  function sort(H, own) {
    if (own && ROWS.every(k => own[k] && own[k].length)) {
      const all = ROWS.flatMap(k => own[k]), D = all[0].length, mean = L => { const m = new Array(D).fill(0); L.forEach(f => f.forEach((v, i) => { m[i] += v / L.length; })); return m; }, M = Object.fromEntries(ROWS.map(k => [k, mean(own[k])])), sd = new Array(D).fill(0); ROWS.forEach(k => own[k].forEach(f => f.forEach((v, i) => { sd[i] += (v - M[k][i]) ** 2 / all.length; }))); const S = sd.map((v, i) => Math.sqrt(v + 0.03) * (i === D - 1 ? 1.5 : 1));
      H.forEach(h => { const d = ROWS.map(k => dist(h.f, M[k], S)); h.k = ROWS[d.indexOf(Math.min(...d))]; }); return tidy(H);
    }
    const X = H.map(h => two(h.f)), k0 = cut(X.map(v => v[0]), -0.45), O = X.filter(v => v[0] <= k0), h0 = cut(O.map(v => v[1]), -0.4); H.forEach((h, i) => { h.k = X[i][0] > k0 ? 'kick' : X[i][1] > h0 ? 'hat' : 'clap'; }); return tidy(H);
  }

  /* ---------------------------------------------------------------- Raster. H mit t und k, o = { t0: Beginn von Takt 1, step (s), bars, lo, hi: Suchbereich der Verspätung (s) } */
  const LV = r => (r > 1.5 ? 1.4 : r > 0.55 ? 1 : r > 0.27 ? 0.5 : 0.22);
  function grid(H, o) {
    const N = o.bars * 16, S = o.step, med = Object.fromEntries(ROWS.map(k => [k, pct(H.filter(h => h.k === k).map(h => h.e), 0.5) || 1])); let best = null; const lo = o.lo == null ? -0.05 : o.lo, hi = o.hi == null ? 0.2 : o.hi;
    for (let d = lo; d <= hi + 1e-9; d += 0.002) { let v = -0.6 * Math.abs(d - (o.exp || 0)) / 0.1; H.forEach(h => { const p = (h.t - d - o.t0) / S, r = p - Math.round(p), q = ((Math.round(p) % 16) + 16) % 16, w = Math.min(1.5, 0.4 + 0.6 * h.e / med[h.k]); v += w * (1 - Math.min(1, (r / 0.4) ** 2)) + w * (q % 2 ? 0 : 0.22) + (q % 4 ? 0 : 0.2 * w) + (h.k === 'kick' && !q ? 0.7 : 0) + (h.k === 'clap' && (q === 4 || q === 12) ? 0.3 : 0); }); if (!best || v > best.v) best = { v, d }; }
    const bars = Array.from({ length: o.bars }, () => Object.fromEntries(ROWS.map(k => [k, new Array(16).fill(0)]))), odd = []; let used = 0;
    H.forEach(h => { const p = (h.t - best.d - o.t0) / S, i = Math.round(p); if (i < 0 || i >= N) return; const row = bars[Math.floor(i / 16)][h.k], v = LV(h.e / med[h.k]); if (v > row[i % 16]) row[i % 16] = v; used++; if (i % 2) odd.push(p - i); });
    const ev = H.map(h => { const p = (h.t - best.d - o.t0) / S, i = Math.round(p); return i % 2 ? null : p - i; }).filter(v => v != null), sw = odd.length >= 4 && ev.length >= 4 ? pct(odd, 0.5) - pct(ev, 0.5) : 0; return { bars, off: best.d, used, swing: sw > 0.12 ? Math.min(100, Math.round(sw * 200 / 2) * 2) : 0 };
  }
  /* Takte zusammenlegen: Ein Schlag zählt, wenn er in mindestens der Hälfte der Takte vorkommt, die nicht leer sind (bei zweien: in beiden oder deutlich gespielt) */
  function merge(B) {
    const A = B.filter(b => ROWS.some(k => b[k].some(Boolean))); if (!A.length) return Object.fromEntries(ROWS.map(k => [k, new Array(16).fill(0)])); return Object.fromEntries(ROWS.map(k => [k, Array.from({ length: 16 }, (_, i) => { const v = A.map(b => b[k][i]).filter(Boolean); if (!v.length || v.length < A.length / 2 || (A.length === 2 && v.length === 1 && v[0] < 1)) return 0; v.sort((a, b) => a - b); return v[v.length >> 1]; })]));
  }
  window.SunBeat = { hits, sort, grid, merge, ROWS, two };
})();
