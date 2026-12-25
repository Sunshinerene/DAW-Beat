/* ===== Sunshine@R · Songtext an der Stimme ausrichten (1.97) =====
   Findet ohne Spracherkennung heraus, wo jede Zeile beginnt: Die Vocal-Spur liefert Silben (Hüllkurven-Gipfel im Sprachbereich) und Einsätze (Pausen und Einbrüche davor), der Text liefert Silben je Zeile.
   Dynamische Programmierung legt alle Zeilen des Songs in Reihenfolge auf Einsätze: Silbenzahl und Dauer dazwischen sollen passen, Pausen sind gute Zeilenanfänge, Absätze beginnen gern an Songteilen der gleichen Art.
   Rechnet nur mit Zahlen und kennt weder DOM noch Projekt (Test: ausrichten_test.cjs). */
(function () {
  'use strict';
  const HOP = 0.01;
  /* Silben einer Zeile: Vokalgruppen; Ziffern zählen als gesprochene Zahl, einzelne Großbuchstaben als Buchstaben */
  function syl(x) { const t = String(x).toLowerCase().replace(/[^\p{L}\p{N}\s'’-]/gu, ' '); let n = 0; t.split(/[\s-]+/).filter(Boolean).forEach(w => { if (/^\d+$/.test(w)) { n += w.length === 1 ? 1 : w.length === 2 ? 3 : w.length === 4 ? 6 : 4; return; } const m = w.replace(/qu/g, 'q').match(/(?:aeu|äu|eu|ei|ai|ey|ay|au|ou|oo|ie|ee|aa|ea|oa|ue|[aeiouyäöüàâéèêëîïôûœæ])/g); n += Math.max(1, m ? m.length : 1); }); return Math.max(1, n); }

  /* Hüllkurve im Sprachbereich (300–3400 Hz) in dB, alle 10 ms; d = Abtastwerte oder Liste der Kanäle */
  function envelope(d, sr, a, z) {
    const r2 = Array.isArray(d) && d.length > 1 ? d[1] : null; if (Array.isArray(d)) d = d[0];
    const st = Math.max(1, Math.floor(sr / 12000)), r = sr / st, n = Math.max(1, Math.floor((z - a) / HOP)), out = new Float32Array(n).fill(-120), hp = 1 - Math.exp(-2 * Math.PI * 300 / r), lp = 1 - Math.exp(-2 * Math.PI * 3400 / r); let l1 = 0, l2 = 0, s1 = 0, s2 = 0, i = Math.round(a * sr);
    for (let k = 0; k < n; k++) { const e = Math.min(d.length, Math.round((a + (k + 1) * HOP) * sr)); let q = 0, c = 0; for (; i < e; i += st) { if (i < 0) continue; const x = r2 ? (d[i] + r2[i]) * 0.5 : d[i]; l1 += (x - l1) * hp; const h = x - l1; l2 += (h - l2) * hp; const g = h - l2; s1 += (g - s1) * lp; s2 += (s1 - s2) * lp; q += s2 * s2; c++; } if (c) out[k] = 10 * Math.log10(q / c + 1e-12); } return out;
  }
  const smooth = (a, s) => { const r = Math.ceil(s * 3), w = []; let t = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / (2 * s * s)); w.push(v); t += v; } const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) { let q = 0; for (let j = -r; j <= r; j++) q += a[Math.min(a.length - 1, Math.max(0, i + j))] * w[j + r]; o[i] = q / t; } return o; };
  const pct = (a, p) => { const b = Array.from(a).sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.max(0, Math.floor(p * b.length)))] : -120; };

  /* Stimme → { act: singt gerade, nuc: Silben (Bilder), cand: mögliche Zeilenanfänge [{ i, gap (s), dip (dB) }] } */
  function voice(env) {
    const n = env.length, loud = env.filter(v => v > -75), top = pct(loud, 0.95), E = smooth(env, 2.2), low = pct(E, 0.12), thr = Math.max(top - 24, Math.min(top - 11, low + 5)), act = new Uint8Array(n); if (!(top > -70)) return null;   /* low: Übersprechen anderer Instrumente */
    /* laut genug und nicht nur Nachhall: gegen das Maximum der letzten 400 ms darf es nicht mehr als 17 dB gefallen sein */
    let on = false; for (let i = 0; i < n; i++) { let m = -120; for (let j = Math.max(0, i - 40); j <= i; j++) if (E[j] > m) m = E[j]; on = E[i] > thr + (on ? -3 : 2) && E[i] > m - 17; act[i] = on ? 1 : 0; }
    const runs = v => { const R = []; let a = 0; for (let i = 1; i <= n; i++) if (i === n || act[i] !== act[a]) { if (act[a] === v) R.push([a, i]); a = i; } return R; };
    runs(0).forEach(([a, z]) => { if (a > 0 && z < n && z - a < 7) act.fill(1, a, z); }); runs(1).forEach(([a, z]) => { if (z - a < 7) act.fill(0, a, z); });
    const nuc = [], S = smooth(env, 3.2); let lo = 1e9, hi = -1e9, at = -1; for (let i = 1; i < n - 1; i++) { if (S[i] < lo) { lo = S[i]; } if (at < 0) { if (S[i] > lo + 1.8) { hi = S[i]; at = i; } } else if (S[i] > hi) { hi = S[i]; at = i; } else if (S[i] < hi - 1.8) { if (act[at] && (!nuc.length || at - nuc[nuc.length - 1] >= 8)) nuc.push(at); at = -1; lo = S[i]; } }
    const cand = []; let prev = -1e9; runs(1).forEach(([a, z]) => {
      cand.push({ i: a, gap: Math.min(4, (a - prev) * HOP), dip: 30 }); prev = z;
      /* kräftige Einbrüche innerhalb einer durchgehenden Stelle: dort kann auch eine Zeile beginnen */
      for (let i = a + 12; i < z - 12; i++) { let l = true; for (let j = -6; j <= 6 && l; j++) if (E[i + j] < E[i]) l = false; if (!l) continue; let p = -120, q = -120; for (let j = 1; j <= 22; j++) { if (i - j >= a) p = Math.max(p, E[i - j]); if (i + j < z) q = Math.max(q, E[i + j]); } const d = Math.min(p, q) - E[i]; if (d >= 4) { let k = i; while (k < z && E[k] < E[i] + 0.35 * (q - E[i])) k++; cand.push({ i: k, gap: 0, dip: d }); } }
    }); cand.sort((x, y) => x.i - y.i); return { act, nuc, cand, top };
  }

  /* L = [{ x, k: Art des Absatzes ('' = keine), n: erste Zeile des Absatzes }], o = { t0: Zeit von Bild 0, secs: [{ a, z, k }], beat, breathe: async () => {} }
     → [{ a, z, q, m }] in Sekunden; q = 0…1 wie gut die Zeile passt, 0 = in der Stimme nicht gefunden (dann nur dazwischen gelegt); m = Vorsprung vor der besten anderen Lösung (unter 0,7 = unsicher). null = keine Stimme gefunden */
  async function align(env, L, o) {
    o = o || {}; const V = voice(env), n = L.length; if (!V || !n || V.cand.length < Math.max(1, n * 0.4)) return null; const T0 = o.t0 || 0, fx = L.map(l => (l.fix == null ? -1 : Math.round((l.fix - T0) / HOP)));
    fx.forEach(i => { if (i < 0) return; if (!V.cand.some(c => c.i === i)) V.cand.push({ i, gap: 0.3, dip: 30 }); }); V.cand.sort((x, y) => x.i - y.i); const C = V.cand, m = C.length, sy = L.map(l => syl(l.x)), cs = new Float64Array(m + 1), ca = new Float64Array(m + 1);
    { let q = 0, a = 0, t = 0; for (let j = 0; j <= m; j++) { const e = j < m ? C[j].i : env.length; while (q < V.nuc.length && V.nuc[q] < e - 2) q++; for (; t < e; t++) a += V.act[t]; cs[j] = q; ca[j] = a * HOP; } }
    const totS = sy.reduce((a, b) => a + b, 0), secs = o.secs || [], bar = (o.beat || 0.6) * 4;
    /* wie gut taugt Einsatz j als Anfang von Zeile i? */
    const near = C.map(c => { const t = T0 + c.i * HOP; let best = null; secs.forEach(s => { const d = t - s.a; if (d > -bar && d < bar * 1.5 && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, k: s.k }; }); const inn = secs.find(s => t >= s.a - bar * 0.5 && t < s.z - bar * 0.5); return { b: best, k: inn ? inn.k : '' }; });
    const start = (i, j) => { const c = C[j]; if (fx[i] >= 0) return c.i === fx[i] ? 6 : -1e6; let v = c.gap > 0 ? 0.5 + 1.2 * Math.min(1, c.gap / 0.35) + 1.4 * Math.min(1, c.gap / 1.5) : 0.5 * Math.min(1, (c.dip - 4) / 12); if (L[i].n) { v += 0.9 * Math.min(1, c.gap / 1.2); const b = near[j].b; if (b) v += (L[i].k && b.k === L[i].k ? 1.6 : 0.5) * (1 - Math.min(1, Math.abs(b.d) / (bar * 1.5))); } if (L[i].k && near[j].k) v += near[j].k === L[i].k ? 0.35 : -0.35; return v; };
    /* erlaubte Vorgänger von Zeile i: die Zeile davor, eine Zeile übersprungen, ein ganzer Absatz übersprungen (steht im Text, wird aber nicht gesungen) */
    const before = L.map((l, i) => { const P = [], free = (a, z) => { for (let k = a; k <= z; k++) if (fx[k] >= 0) return false; return true; }; if (i) P.push([i - 1, 0]); if (i > 1 && free(i - 1, i - 1)) P.push([i - 2, 3.4]); if (l.n && i > 1) { let b = i - 1; while (b > 0 && !L[b].n) b--; if (b > 0 && b < i - 1 && free(b, i - 1)) P.push([b - 1, 4.2]); } return P; });
    const run = (rs, ra, deep) => {   /* rs: gefundene Silben je Textsilbe, ra: Sekunden je Textsilbe */
      const cost = (i, ds, da) => { const x = Math.log((ds + 1) / (sy[i] * rs + 1)), y = Math.log((da + 0.15) / (sy[i] * ra + 0.15)); return 3.2 * x * x + 2.6 * y * y; };
      /* Gesang ohne Text (Refrain nicht ausgeschrieben, Zwischenrufe): am Absatzende billiger als mitten im Absatz */
      const span = (i, j, q, nx) => { const ds = cs[q] - cs[j], c = cost(i, ds, ca[q] - ca[j]); return -(ds > sy[i] * rs ? Math.min(c, nx >= n ? 1.8 : L[nx].n ? 2.6 + 0.12 * Math.min(30, (ca[q] - ca[j]) - sy[i] * ra) : 7) : Math.min(c, 9)); };
      const f = [], fr = [], sk = []; for (let i = 0; i < n; i++) { const F = new Float64Array(m).fill(-1e9), P = new Int32Array(m).fill(-1), K = new Int32Array(m).fill(-1); if (i < 3) { let pre = 0; for (let k = 0; k < i; k++) pre += 3.4; for (let j = 0; j < m; j++) F[j] = start(i, j) - pre - Math.min(2.4, 0.25 * cs[j]) - 0.05 * Math.min(60, ca[j]); }
        before[i].forEach(([h, pen]) => { const far = sy[h] * ra * 5 / HOP + 400, G = f[h]; for (let q = 1; q < m; q++) { let b = -1e9, p = -1; const lim = C[q].i - far, blk = L[i].n; for (let j = q - 1; j >= 0; j--) { if (C[j].i < lim && !blk) break; if (G[j] < -1e8) continue; if (blk && G[j] - 2.4 <= b && C[j].i < lim) continue; const v = G[j] + span(h, j, q, i); if (v > b) { b = v; p = j; } } if (p >= 0) { const v = b - pen + start(i, q); if (v > F[q]) { F[q] = v; P[q] = p; K[q] = h; } } } }); f.push(F); fr.push(P); sk.push(K); }
      let e = -1, eb = -1e9, el = n - 1; for (let i = Math.max(0, n - 3); i < n; i++) for (let j = 0; j < m; j++) { const v = f[i][j] + span(i, j, m, n) - (n - 1 - i) * 3.4; if (v > eb) { eb = v; e = j; el = i; } } if (e < 0) return null;
      let sure = null; if (deep) {   /* Rückwärtslauf: Wie viel schlechter wäre die beste Lösung, in der diese Zeile woanders beginnt? */
        const g = Array.from({ length: n }, () => new Float64Array(m).fill(-1e9)); for (let i = Math.max(0, n - 3); i < n; i++) for (let j = 0; j < m; j++) g[i][j] = span(i, j, m, n) - (n - 1 - i) * 3.4;
        for (let i = n - 1; i > 0; i--) { const N = new Float64Array(m); for (let q = 0; q < m; q++) N[q] = g[i][q] + start(i, q); before[i].forEach(([h, pen]) => { const far = sy[h] * ra * 5 / HOP + 400, G = g[h], blk = L[i].n; for (let j = 0; j < m - 1; j++) { let b = -1e9; const lim = C[j].i + far; for (let q = j + 1; q < m; q++) { if (C[q].i > lim && (!blk || N[q] - 2.4 <= b)) { if (!blk) break; continue; } const v = N[q] + span(h, j, q, i); if (v > b) b = v; } if (b - pen > G[j]) G[j] = b - pen; } }); }
        sure = (i, e) => { let b = -1e9; for (let j = 0; j < m; j++) if (Math.abs(C[j].i - C[e].i) * HOP > 0.3) { const v = f[i][j] + g[i][j]; if (v > b) b = v; } return eb - b; };
      }
      const at = new Array(n).fill(-1); let i = el; while (i >= 0 && e >= 0) { at[i] = e; const p = fr[i][e], h = sk[i][e]; e = p; i = h; } const qs = at.map(() => 0); let pv = -1; for (let k = n - 1, nx = m; k >= 0; k--) if (at[k] >= 0) { qs[k] = Math.exp(-cost(k, Math.min(cs[nx] - cs[at[k]], (k === n - 1 || L[k + 1].n) ? Math.max(sy[k] * rs, 1) : 1e9), sy[k] * ra ? Math.min(ca[nx] - ca[at[k]], (k === n - 1 || L[k + 1].n) ? sy[k] * ra : 1e9) : 0) / 3); nx = at[k]; } return { at, v: eb, qs, m: sure ? at.map((e, i) => (e < 0 ? 0 : sure(i, e))) : null };
    };
    /* Sprechtempo ist unbekannt (und der Text vielleicht unvollständig): mehrere Annahmen durchrechnen, je einmal nachstellen, die beste gewinnt */
    let best = null; const g = ca[m] / totS, rn = V.nuc.length / Math.max(0.1, ca[m]), tries = [g, 0.14, 0.18, 0.23, 0.3, 0.4].filter((r, i, a) => r <= Math.max(g, 0.09) * 1.25 && r >= 0.07 && a.findIndex(x => Math.abs(x / r - 1) < 0.08) === i);
    for (const t of tries.length ? tries : [g]) { let ra = t, rs = Math.min(1.25, Math.max(0.5, rn * ra)); for (let k = 0; k < 2; k++) { if (o.breathe) await o.breathe(); const r = run(rs, ra); if (!r) break; if (!best || r.v > best.v) best = { ...r, ra, rs }; const A = [], B = []; for (let i = 0; i + 1 < n; i++) if (r.at[i] >= 0 && r.at[i + 1] >= 0 && !L[i + 1].n) { A.push((cs[r.at[i + 1]] - cs[r.at[i]]) / sy[i]); B.push((ca[r.at[i + 1]] - ca[r.at[i]]) / sy[i]); } if (A.length < 4) break; const na = Math.min(1.3, Math.max(0.4, pct(A, 0.5))), nb = Math.min(0.7, Math.max(0.06, pct(B, 0.5))); if (Math.abs(nb / ra - 1) < 0.03 && Math.abs(na / rs - 1) < 0.03) break; rs = na; ra = nb; } }
    if (!best) return null; if (o.breathe) await o.breathe(); best = { ...run(best.rs, best.ra, true), ra: best.ra }; const at = best.at, R = at.map((j, i) => { if (j < 0) return null; const s = C[j].i; let nx = i + 1; while (nx < n && at[nx] < 0) nx++; const e = nx < n ? C[at[nx]].i : env.length, lim = Math.min(e, s + Math.max(150, sy[i] * best.ra * 2.2 / HOP)); let z = s; for (let t = s; t < lim; t++) if (V.act[t]) z = t + 1; return { a: T0 + s * HOP, z: T0 + z * HOP, q: best.qs[i], m: best.m[i] }; });
    for (let i = 0; i < n; i++) if (!R[i]) { let j = i; while (j < n && !R[j]) j++; const a = i ? R[i - 1].a : T0, z = j < n ? R[j].a : a + bar * (j - i + 1), k = j - i + 1; for (let x = i; x < j; x++) { const p = a + (z - a) * (x - i + 1) / k; R[x] = { a: p, z: p, q: 0, m: 0 }; } i = j; } R.v = best.v; return R;
  }
  window.SunAlign = { syl, envelope, voice, align, HOP };
})();
