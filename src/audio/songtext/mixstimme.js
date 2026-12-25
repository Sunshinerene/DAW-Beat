/* ===== Sunshine@R · Stimme aus einem fertigen Mix heraushören (1.98) =====
   Für Songs, die nur als eine Datei vorliegen. Keine echte Trennung, nur eine Hüllkurve der Stimme für ausrichten.js: Begleitung wiederholt sich im Takt, Gesang nicht. Für je zwei Takte liefern die ähnlichsten anderen Stellen des Songs den Hintergrund, der abgezogen wird; was genau in der Stereo-Mitte liegt, zählt stärker.
   Rechnet nur mit Zahlen und kennt weder DOM noch Projekt (Test: ausrichten_test.cjs). */
(function () {
  'use strict';
  const HOP = 0.01, W = 1024, K = 7, PICK = 5, G = 1.9, QF = 16, QB = 24;
  /* G2 = [{ l, r, sr, at: Zeitleiste, off: Stelle in der Datei, dur }], n = Bilder à 10 ms, o = { bar (s), t0: Beginn von Takt 1, fft: (N) => (re, im), step: async (0…1) } → Hüllkurve in dB */
  async function mixEnvelope(G2, n, o) {
    const out = new Float32Array(n).fill(-120); if (!G2.length || !n) return out; const sr = G2[0].sr, st = Math.max(1, Math.round(sr / 24000)), r = sr / st, kb = Math.round(50 * W / r), k0 = Math.round(250 * W / r) - kb, nb = Math.round(4000 * W / r) - kb, M = new Float32Array(n * nb), C = new Uint8Array(n * nb), F = o.fft(W), re = new Float64Array(W), im = new Float64Array(W), win = new Float32Array(W); for (let i = 0; i < W; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / W);
    const step = o.step || (async () => {});
    for (let t = 0; t < n; t++) {
      if (t % 400 === 0) await step(0.8 * t / n); const x = (t + 0.5) * HOP, g = G2.find(g => x >= g.at && x < g.at + g.dur); if (!g) continue; const c = Math.round((x - g.at + g.off) * sr) - W * st / 2, l = g.l, q = g.r || g.l, m = l.length - st;
      for (let i = 0; i < W; i++) { const j = c + i * st; let a = 0, b = 0; if (j >= 0 && j < m) { for (let k = 0; k < st; k++) { a += l[j + k]; b += q[j + k]; } } re[i] = a * win[i] / st; im[i] = b * win[i] / st; } F(re, im);
      /* beide Kanäle aus einer Transformation: links = gerader, rechts = ungerader Anteil */
      for (let k = 0; k < nb; k++) { const a = k + kb, z = W - a, lr = (re[a] + re[z]) / 2, li = (im[a] - im[z]) / 2, rr = (im[a] + im[z]) / 2, ri = (re[z] - re[a]) / 2, p = lr * lr + li * li + rr * rr + ri * ri, x2 = p > 1e-14 ? 2 * (lr * rr + li * ri) / p : 0, u = (lr + rr) / 2, w = (li + ri) / 2; M[t * nb + k] = Math.sqrt(u * u + w * w); C[t * nb + k] = x2 > 0 ? Math.min(255, x2 * 255) : 0; }
    }
    /* Einheit: zwei Takte (Akkordfolgen), bei kurzen Songs einer */
    const t0 = (o.t0 || 0) / HOP; let bar = o.bar / HOP * 2; if ((n - t0) / bar < 9) bar /= 2; const N = Math.floor((n - t0) / bar) + 1, S = [], cen = new Float32Array(256); for (let i = 0; i < 256; i++) cen[i] = Math.pow(i / 255, 3);
    for (let b = 0; b < N; b++) { const f = new Float32Array(QF * QB), s = t0 + b * bar; for (let q = 0; q < QF; q++) { const z = Math.min(n, Math.round(s + (q + 1) * bar / QF)); for (let t = Math.max(0, Math.round(s + q * bar / QF)); t < z; t++) for (let k = 0; k < nb; k++) f[q * QB + Math.min(QB - 1, Math.floor(QB * Math.log2(1 + k) / Math.log2(1 + nb)))] += M[t * nb + k]; } let m = 0, e = 0; for (let i = 0; i < f.length; i++) { f[i] = Math.log(1e-6 + f[i]); m += f[i]; } m /= f.length; for (let i = 0; i < f.length; i++) { f[i] -= m; e += f[i] * f[i]; } e = Math.sqrt(e) || 1; for (let i = 0; i < f.length; i++) f[i] /= e; S.push(f); }
    const tmp = new Float32Array(K); for (let b = -1; b < N; b++) {
      await step(0.8 + 0.2 * (b + 1) / (N + 1)); const a = Math.max(0, Math.round(t0 + b * bar)), z = Math.min(n, Math.round(t0 + (b + 1) * bar)), me = S[Math.max(0, b)], R = []; for (let c = 0; c < N; c++) if (c !== b) { let s = 0; for (let i = 0; i < me.length; i++) s += me[i] * S[c][i]; R.push([s, c]); } R.sort((x, y) => y[0] - x[0]); const T = R.slice(0, K).map(x => Math.round(t0 + x[1] * bar)), s0 = Math.round(t0 + b * bar);
      for (let t = a; t < z; t++) { let e = 0; for (let k = k0; k < nb; k++) { let c = 0; for (let j = 0; j < T.length; j++) { const u = T[j] + t - s0; if (u < 0 || u >= n) continue; const v = M[u * nb + k]; let i = c++; while (i > 0 && tmp[i - 1] > v) { tmp[i] = tmp[i - 1]; i--; } tmp[i] = v; } const i = t * nb + k, v = M[i] - (c ? G * tmp[Math.min(c - 1, PICK)] : 0); if (v > 0) e += v * v * cen[C[i]]; } out[t] = 10 * Math.log10(e / W + 1e-12); }
    } return out;
  }
  /* Hüllkurve einer Einzelspur: Eine Gesangsspur hat viele stille Stellen, ein fertiger Song kaum */
  const isMix = env => { const v = Array.from(env).filter(x => x > -110).sort((a, b) => a - b); if (v.length < 200) return false; const top = v[Math.floor(v.length * 0.95)]; let q = env.length - v.length; for (const x of v) { if (x > top - 30) break; q++; } return q < env.length * 0.12; };
  window.SunAlign.mixEnvelope = mixEnvelope; window.SunAlign.isMix = isMix;
})();
