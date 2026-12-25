/* ===== Sunshine@R · Songtext: Zeiten schätzen (1.98) =====
   Wo eine Zeile ungefähr beginnt, wenn sie niemand gesetzt hat. Beim Mittippen lernt die Schätzung das Tempo aus den gesetzten Zeilen und legt nur neu, was dem Tipp im Weg ist oder direkt daran hängt. Rechnet nur mit Zahlen.
   T = [{ x, t: Zeit oder null, p: bisherige Stelle, g: 1 = nur geschätzt, f: 1 = von Hand gesetzt, n: Absatzanfang mit Art, d }], o = { beat, end: Songende, secs: [{ a, z, k }] } */
(function () {
  'use strict';
  const STD = 0.26, syl = x => window.SunAlign.syl(x), firm = l => l.t != null && !l.g, pos = l => (l.t != null ? l.t : l.p || 0);
  /* Sekunden je Silbe aus den gesetzten Zeilen, w = wie sehr man dem trauen kann */
  function pace(T) { const V = []; for (let i = 0; i + 1 < T.length; i++) if (firm(T[i]) && firm(T[i + 1]) && !T[i + 1].n && T[i + 1].t > T[i].t) { const v = (T[i + 1].t - T[i].t) / syl(T[i].x); if (v > 0.08 && v < 1.2) V.push(v); }   /* Unsingbares lehrt nichts */
    V.sort((a, b) => a - b); return { p: V.length ? Math.min(0.55, Math.max(0.11, V[V.length >> 1])) : STD, w: Math.min(1, V.length / 3) }; }
  /* geschätzte Dauer jeder Zeile: gelerntes Tempo, sonst der bisherige Abstand, sofern er singbar ist */
  function spans(T, o) { const q = pace(T); return T.map((l, i) => { const s = syl(l.x), n = T[i + 1], old = n && !n.n ? pos(n) - pos(l) : 0, e = old >= s * 0.13 && old <= s * 1.2 ? old : s * STD; return Math.max(0.5 * o.beat, q.w * q.p * s + (1 - q.w) * e); }); }
  /* Zeilen a … z-1 hinter Stelle s0 legen (erste beginnt bei s0 + lead), höchstens bis to; full: bis to strecken, wenn das glaubhaft ist */
  function run(T, D, a, z, s0, lead, to, o, full) {
    if (a >= z) return; const P = []; let t = s0 + lead;
    for (let i = a; i < z; i++) { const l = T[i]; if (l.n && i) { const s = (o.secs || []).find(s => s.k === l.n && s.a >= t - 2 * o.beat && s.a <= t + 128 * o.beat && s.a < to - D[i]); t = s ? s.a : t + 2 * o.beat; } P.push(t); t += D[i]; }
    if (full) { const s = (o.secs || []).find(s => s.k === 'inst' && s.a > s0 + 2 * o.beat && s.a < to); if (s) to = Math.max(s.a, Math.min(to, t)); }   /* vor einem Zwischenspiel endet der Text */
    const f = (to - s0) / Math.max(0.01, t - s0); if (f < 1 || (full && f < 2.4)) for (let i = 0; i < P.length; i++) P[i] = s0 + (P[i] - s0) * f;
    for (let i = a; i < z; i++) { const l = T[i]; l.t = P[i - a]; l.g = 1; l.d = 0; delete l.u; }
  }
  function around(T, i, o) {   /* Zeile i wurde gerade gesetzt */
    const D = spans(T, o), n = T.length, me = T[i].t; let z = i + 1, c = D[i];
    for (; z < n; z++) { const l = T[z], p = pos(l); if (firm(l)) { if (l.f ? p > me + 0.05 : p >= me + 0.5 * c) break; delete l.f; } else if (l.n && p >= me + c - o.beat) break; c += D[z]; }   /* wird eine gesetzte Zeile überholt, gilt der neue Tipp */
    run(T, D, i + 1, z, me, D[i], z < n ? pos(T[z]) : Math.max(o.end, me + 1), o, z < n && firm(T[z]));
    let a = i - 1; while (a >= 0 && !firm(T[a]) && !T[a].n) a--;   /* gesetzte Zeile im selben Absatz → dazwischen gleichmäßig */
    if (a < 0 || !firm(T[a]) || T[a].t >= me - 0.05) { a = i - 1; c = 0; for (; a >= 0; a--) { const l = T[a], p = pos(l); c += D[a]; if (l.f ? p < me - 0.05 : p <= me - 0.5 * c) break; delete l.f; } }
    if (a >= 0) run(T, D, a + 1, i, pos(T[a]), D[a], me, o, true); else { let t = me; for (let j = i - 1; j >= 0; j--) { t -= D[j]; T[j].t = t; T[j].g = 1; T[j].d = 0; delete T[j].u; } if (i && t < 0) { const f = me / Math.max(0.01, me - t); for (let j = 0; j < i; j++) T[j].t = (T[j].t - t) * f; } } return T;
  }
  /* noch gar nichts gesetzt: ganzen Text nach Silben über den Song legen */
  function all(T, o) { if (!T.length) return T; const S = o.secs || [], s = (T[0].n && S.find(s => s.k === T[0].n)) || S.find(s => s.k !== 'intro' && s.k !== 'inst') || { a: 0 }; T.forEach(l => { l.t = null; l.p = 0; }); run(T, spans(T, o), 0, T.length, s.a, 0, o.end, o, false); return T; }
  window.SunFlow = { pace, around, all };
})();
