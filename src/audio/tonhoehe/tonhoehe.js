/* ===== Sunshine@R · Tonhöhe messen und korrigieren (2.0) =====
   track(): Grundton alle 10 ms (YIN mit mehreren Kandidaten, Viterbi gegen Oktavsprünge). plan(): Zielton je Note in der Tonart und die Verschiebung über die Zeit.
   render(): PSOLA – jede Stimmbandschwingung wird einzeln neu gesetzt. Klangfarbe, Länge und alles Stimmlose (s, t, Atem) bleiben, nur der Ton wandert.
   Rechnet nur mit Zahlen und kennt weder DOM noch Projekt (Test: tonhoehe_test.cjs). */
(function () {
  'use strict';
  const HOP = 0.01, FMIN = 65, FMAX = 900, m2f = m => 440 * Math.pow(2, (m - 69) / 12), f2m = f => 69 + 12 * Math.log2(f / 440);
  const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], penta: [0, 3, 5, 7, 10], chrom: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], ton: [0] };

  /* ch = Kanäle (Float32Array), sr → { m: Float32Array Tonhöhe in Halbtönen (0 = stimmlos), n } */
  async function track(ch, sr, step) {
    const D = Math.max(1, Math.round(sr / 12000)), r = sr / D, L = Math.floor(ch[0].length / D), x = new Float32Array(L), nc = ch.length; for (let i = 0; i < L; i++) { let s = 0; for (let c = 0; c < nc; c++) { const d = ch[c]; for (let k = 0; k < D; k++) s += d[i * D + k]; } x[i] = s / (D * nc); }
    const tMin = Math.floor(r / FMAX), tMax = Math.ceil(r / FMIN), W = Math.round(r * 0.025), N = Math.max(1, Math.floor(ch[0].length / sr / HOP)), K = 4, cf = new Float32Array(N * K), cc = new Float32Array(N * K).fill(9), en = new Float32Array(N), d = new Float32Array(tMax + 2);
    let peak = 0; for (let t = 0; t < N; t++) { const a = Math.max(0, Math.round((t + 0.5) * HOP * r - W)), z = Math.min(L, a + 2 * W); let e = 0; for (let i = a; i < z; i++) e += x[i] * x[i]; en[t] = Math.sqrt(e / Math.max(1, z - a)); if (en[t] > peak) peak = en[t]; }
    const thr = Math.max(1e-4, peak * 0.012);
    for (let t = 0; t < N; t++) {
      if (step && t % 200 === 0) await step(t / N); if (en[t] < thr) continue; const mid = Math.round((t + 0.5) * HOP * r), a = mid - ((W + tMax) >> 1); if (a < 0 || a + W + tMax + 1 >= L) continue;
      let run = 0, any = false; for (let tau = 1; tau <= tMax + 1; tau++) { let s = 0; for (let j = 0; j < W; j++) { const q = x[a + j] - x[a + j + tau]; s += q * q; } run += s; d[tau] = run > 1e-12 ? s * tau / run : 1; }
      const C = []; for (let tau = Math.max(2, tMin); tau <= tMax; tau++) if (d[tau] < 0.45 && d[tau] <= d[tau - 1] && d[tau] < d[tau + 1]) { const u = d[tau - 1], v = d[tau], w = d[tau + 1], q = u - 2 * v + w; const f = r / (tau + (q > 1e-9 ? 0.5 * (u - w) / q : 0)); C.push([f, v + 0.055 * Math.log2(FMAX / f)]); }   /* doppelte Periode passt immer auch: die höhere gewinnt */
      C.sort((p, q) => p[1] - q[1]); C.slice(0, K).forEach((c, i) => { cf[t * K + i] = f2m(c[0]); cc[t * K + i] = c[1]; });
    }
    /* Viterbi: K Kandidaten + stimmlos; tiefe Vielfache kosten etwas mehr, große Sprünge und Wechsel auch */
    const S = K + 1, from = new Int8Array(N * S); let p = new Float32Array(S), q = new Float32Array(S); for (let t = 0; t < N; t++) { for (let j = 0; j < S; j++) { const o = j === K ? 0.5 : cc[t * K + j] > 1 ? 50 : cc[t * K + j]; let b = 1e9, f = 0; if (t) for (let i = 0; i < S; i++) { const c = i === K && j === K ? 0 : i === K || j === K ? 0.22 : cc[(t - 1) * K + i] > 1 || cc[t * K + j] > 1 ? 50 : Math.min(1.1, 0.16 * Math.abs(cf[(t - 1) * K + i] - cf[t * K + j])); if (p[i] + c < b) { b = p[i] + c; f = i; } } else b = 0; q[j] = b + o; from[t * S + j] = f; } const u = p; p = q; q = u; }
    const m = new Float32Array(N); let j = 0; for (let i = 1; i < S; i++) if (p[i] < p[j]) j = i; for (let t = N - 1; t >= 0; t--) { if (j < K) m[t] = cf[t * K + j]; j = from[t * S + j]; }
    /* Aussetzer bis 30 ms überbrücken, Krümel unter 40 ms weglassen */
    for (let t = 1; t < N; t++) if (!m[t] && m[t - 1]) { let e = t; while (e < N && !m[e]) e++; if (e < N && e - t <= 3 && Math.abs(m[e] - m[t - 1]) < 2) for (let i = t; i < e; i++) m[i] = m[t - 1] + (m[e] - m[t - 1]) * (i - t + 1) / (e - t + 1); t = e; }
    for (let t = 0; t < N; t++) if (m[t]) { let e = t; while (e < N && m[e]) e++; if (e - t < 4) m.fill(0, t, e); t = e; }
    /* kurze Stücke weit weg von der übrigen Stimme sind Zischlaute oder Geräusche, kein Gesang */
    for (let t = 0; t < N; t++) if (m[t]) { let e = t; while (e < N && m[e]) e++; if (e - t < 14) { const R = []; for (let i = Math.max(0, t - 200); i < Math.min(N, e + 200); i++) if (m[i] && (i < t || i >= e)) R.push(m[i]); if (R.length > 20) { R.sort((p, q) => p - q); const c = Array.from(m.subarray(t, e)).sort((p, q) => p - q)[(e - t) >> 1]; if (c > R[Math.floor(R.length * 0.95)] + 4 || c < R[Math.floor(R.length * 0.05)] - 4) m.fill(0, t, e); } } t = e; } return { m, n: N, en };
  }

  /* T = track(), o = { root, mode, amt: 0…1, ref: Stimmung des Songs in Halbtönen neben 440 Hz (alle Töne im Ergebnis zählen ab dort) } → { sh: Verschiebung in Halbtönen je Bild, to: Zielton je Bild (0 = keiner), notes: [{ a, z, c: gesungen, t: Ziel }] }
     amt steuert alles zusammen: unten wird nur die Mitte jeder Note sanft zurechtgerückt (Vibrato und Schleifer bleiben), oben sitzt jeder Augenblick sofort auf dem Zielton */
  function plan(T, o) {
    const R = o.ref || 0, m = R ? T.m.map(v => (v ? v - R : 0)) : T.m, N = T.n, S = SCALES[o.mode] || SCALES.chrom, A = Math.min(1, Math.max(0, o.amt)), set = new Set(S.map(s => (s + o.root) % 12)), sh = new Float32Array(N), to = new Float32Array(N), notes = []; const med = L => { const a = Array.from(L).sort((p, q) => p - q); return a[a.length >> 1] || 0; };
    let one = 0; if (o.mode === 'ton') { const c = med(m.filter(v => v)); one = o.root + 12 * Math.round((c - o.root) / 12); }
    const near = v => { if (one) return one; let b = 0, d = 99; for (let k = Math.floor(v) - 3; k <= v + 4; k++) if (set.has(((k % 12) + 12) % 12) && Math.abs(k - v) < d) { d = Math.abs(k - v); b = k; } return b; };
    for (let a = 0; a < N; a++) {
      if (!m[a]) continue; let z = a; while (z < N && m[z]) z++; const n = z - a, s = new Float32Array(n), t = new Float32Array(n);
      for (let i = 0; i < n; i++) s[i] = med(m.subarray(a + Math.max(0, i - 5), a + Math.min(n, i + 6)));   /* Vibrato über 110 ms geglättet */
      let c = near(s[0]); for (let i = 0; i < n; i++) { const v = near(s[i]); if (v !== c && Math.abs(s[i] - c) - Math.abs(s[i] - v) > 0.24) c = v; t[i] = c; }   /* erst wechseln, wenn der neue Ton klar näher liegt */
      /* Durchgangstöne unter 70 ms gehören zum Nachbarn, der näher liegt */
      for (let i = 0; i < n;) { let e = i; while (e < n && t[e] === t[i]) e++; if (e - i < 7 && (i || e < n)) { const L = i ? t[i - 1] : 0, R = e < n ? t[e] : 0, q = med(s.subarray(i, e)), v = !L ? R : !R ? L : Math.abs(L - q) <= Math.abs(R - q) ? L : R; for (let k = i; k < e; k++) t[k] = v; } i = e; }
      const flat = Math.max(0, (A - 0.35) / 0.65), pull = Math.min(1, A / 0.35), tau = A >= 0.99 ? 0 : 0.09 * Math.pow(1 - A, 1.5), k = tau ? 1 - Math.exp(-HOP / tau) : 1; let g = null;
      for (let i = 0; i < n;) { let e = i; while (e < n && t[e] === t[i]) e++; const w = e - i > 12 ? s.subarray(i + 3, e - 3) : s.subarray(i, e), cen = med(w); notes.push({ a: a + i, z: a + e, c: cen, t: t[i] }); for (let j = i; j < e; j++) { const want = pull * ((1 - flat) * (t[j] - cen) + flat * (t[j] - m[a + j])); g = g == null ? want : g + (want - g) * k; sh[a + j] = Math.max(-12, Math.min(12, g)); to[a + j] = t[j]; } i = e; }
      a = z;
    } return { sh, to, notes };
  }

  /* Schwingungsmarken eines stimmhaften Stücks [a, z) in Abtastwerten: ab der lautesten Stelle nach beiden Seiten, jede Marke dort, wo das Signal der vorigen am ähnlichsten ist */
  function marks(x, a, z, per) {
    let c = a, v = 0; const mid0 = a + (z - a) * 0.25, mid1 = a + (z - a) * 0.75; for (let i = Math.floor(mid0); i < mid1; i++) if (Math.abs(x[i]) > v) { v = Math.abs(x[i]); c = i; } const M = [c];
    const go = dir => { let p = c, out = []; for (;;) { const P = per(p), r = Math.max(2, Math.round(P * 0.18)), h = Math.round(P * 0.55), st = Math.max(1, Math.floor(P / 90)); let b = -1e9, at = Math.round(p + dir * P); if (dir > 0 ? at + r >= z : at - r < a) break; const s0 = at; for (let d = -r; d <= r; d += 1) { const q = s0 + d; if (q - h < 0 || p - h < 0 || q + h >= x.length || p + h >= x.length) continue; let s = 0, e = 1e-9; for (let i = -h; i <= h; i += st) { s += x[p + i] * x[q + i]; e += x[q + i] * x[q + i]; } const w = s / Math.sqrt(e) * (1 - 0.25 * Math.abs(d) / r); if (w > b) { b = w; at = q; } } if (dir > 0 ? at <= p : at >= p) break; out.push(at); p = at; } return out; };
    return go(-1).reverse().concat(M, go(1));
  }

  /* ch → neue Kanäle gleicher Länge */
  async function render(ch, sr, T, P, step) {
    const n = ch[0].length, nc = ch.length, x = nc > 1 ? new Float32Array(n) : ch[0]; if (nc > 1) for (let i = 0; i < n; i++) x[i] = (ch[0][i] + ch[1][i]) * 0.5; const out = ch.map(c => c.slice(0)), H = HOP * sr, N = T.n, at = (F, i) => { const u = Math.max(0, Math.min(N - 1.001, i / H - 0.5)), k = Math.floor(u), f = u - k; return F[k] * (1 - f) + F[k + 1] * f; };
    let seg = 0; for (let a = 0; a < N; a++) {
      if (!T.m[a]) continue; let z = a; while (z < N && T.m[z]) z++; const f0 = a, f1 = z; a = z; let mx = 0; for (let i = f0; i < f1; i++) mx = Math.max(mx, Math.abs(P.sh[i])); if (step && ++seg % 12 === 0) await step(f0 / N); if (mx < 0.02 || f1 - f0 < 3) continue;
      const s0 = Math.round(f0 * H), s1 = Math.min(n, Math.round(f1 * H)), pit = i => { const k = Math.max(f0, Math.min(f1 - 1, Math.floor(i / H))), u = Math.max(f0, Math.min(f1 - 1.001, i / H - 0.5)), j = Math.floor(u), f = u - j; return T.m[j] && T.m[j + 1] && Math.abs(T.m[j] - T.m[j + 1]) < 3 ? T.m[j] * (1 - f) + T.m[j + 1] * f : T.m[k]; }, per = i => sr / m2f(pit(i)), M = marks(x, s0, s1, per); if (M.length < 4) continue;
      const b0 = M[0], b1 = M[M.length - 1], len = b1 - b0 + 1, pad = Math.ceil(sr / FMIN) + 2, acc = ch.map(() => new Float32Array(len + 2 * pad)), W = new Float32Array(len + 2 * pad); let k = 0;
      for (let s = b0; s <= b1 + 1;) {
        while (k + 1 < M.length && Math.abs(M[k + 1] - s) < Math.abs(M[k] - s)) k++; const c = M[k], l = k ? c - M[k - 1] : M[1] - M[0], r = k + 1 < M.length ? M[k + 1] - c : l, o = Math.round(s) - b0 + pad, rat = Math.pow(2, at(P.sh, s) / 12);
        for (let i = -l + 1; i < r; i++) { const j = c + i, d = o + i; if (j < 0 || j >= n || d < 0 || d >= W.length) continue; const w = 0.5 + 0.5 * Math.cos(Math.PI * i / (i < 0 ? l : r)); W[d] += w; for (let q = 0; q < nc; q++) acc[q][d] += ch[q][j] * w; }
        s += Math.max(8, (l + r) / 2 / rat);
      }
      /* an den Rändern über eine Schwingung ins Original blenden */
      const e0 = Math.max(1, M[1] - M[0]), e1 = Math.max(1, b1 - M[M.length - 2]); for (let i = 0; i < len; i++) { const d = i + pad, g = Math.min(1, i / e0, (len - 1 - i) / e1), w = Math.max(0.35, W[d]); for (let q = 0; q < nc; q++) out[q][b0 + i] = out[q][b0 + i] * (1 - g) + acc[q][d] / w * g; }
    } return out;
  }
  window.SunPitch = { track, plan, render, SCALES, HOP, f2m, m2f };
})();
