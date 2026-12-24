/* ===== Sunshine@R · Jam (Labor-Idee „jam“) – Stufe 1: spielbare Pads aus den Slices deiner Spuren =====
   Menü (☰) → „🎹 Jam“ öffnet einen Vollbild-Bildschirm. Jede Audio-Spur des Projekts ist eine Pad-Reihe (4 Spuren je Seite),
   jede Reihe hat vier Slices: bevorzugt an den Anschlägen (Beat-Slicer-Erkennung) aus den ersten vier Takten, sonst im Beat-Raster.
   Tippen spielt den Slice über den Master der DAW (kurze Ein-/Ausblendung gegen Knacken); mehrere Finger gleichzeitig gehen.
   Modus „Einzelschuss“: der Slice klingt zu Ende. Modus „Halten“: er klingt, solange der Finger auf dem Pad liegt.
   Der Jam ändert das Projekt nicht (keine neuen Spuren, kein Undo-Schritt). Aus = kein Menüpunkt, alles wie ohne Labor.
   Stufe 2 (1.71): Ansicht „Fläche“ – eine große Spielfläche für eine gewählte Spur: links/rechts wählt den Slice (vier Spalten),
   hoch/runter die Tonhöhe (±12 Halbtöne, auf Halbtöne eingerastet oder frei). Wischen ändert die Tonhöhe weich, in eine andere Spalte
   wischen spielt deren Slice. „Halten“ wiederholt den Slice, solange der Finger liegt; „Einzelschuss“ spielt ihn einmal.
   Stufe 3 (1.72): Option „Tonart“ – die Tonhöhe rastet auf die Töne der Tonart ein (erkannt aus den Spuren ohne Schlagzeug, Skala wählbar:
   Auto/Dur/Moll/Pentatonik). Mitte = Grundton; die Fläche zeigt die erlaubten Töne als Zeilen mit Notennamen.
   Stufe 4 (1.73): „Rückblick“ – solange der Jam offen ist, hört ein Ringpuffer (40 s) mit, was du spielst (nur die Jam-Töne, nicht das Projekt).
   „Rückblick“ holt das zuletzt Gespielte nachträglich: 1/2/4/8 Takte wählbar, Anhören als Schleife, „In DAW-Spur“ legt es als neue Audio-Spur an
   (der einzige Weg, auf dem der Jam das Projekt ändert – mit Rückgängig-Schritt). Außerdem: Grundton der Tonart von Hand wählbar („Original: A“).
   Stufe 6 (1.76): Betriebsart „Dauer“ – ein Tipp startet den Slice als Schleife, die ohne Festhalten weiterläuft, bis du sie wieder antippst
   (je Spur ein Slice; ein anderer Pad derselben Spur löst ihn ab, auf dem Raster wenn „Quant.“ an ist). Die Schleifen laufen über Seiten- und Ansichtswechsel
   weiter, „■ Stopp“ beendet alle. Auf der Fläche bleibt der Ton nach dem Loslassen stehen. So entsteht eine Live-Session; der Rückblick hält sie fest.
   Stufe 5 (1.74): Jam-Takt – eine Uhr (ab dem Öffnen, Tempo aus dem Projekt) mit Schlaganzeige 1-2-3-4 und optionalem Klick; „Quant.“ lässt Pads und Fläche
   erst auf dem nächsten Schlag/Achtel/Sechzehntel starten (Aus/1/4/1/8/1/16). Der Rückblick-Loop beginnt auf Wunsch auf dem ersten Ton („Auf ersten Ton“).
   Überarbeitung (1.78): Pads sind ganze Takte (1/2/4, Einstellung „Pads“; „Treffer“ = die kurzen Slices wie bisher). Das Takt-Raster kommt aus den Spuren selbst
   (measure: Tempo auf Bruchteile genau, über den ganzen Song nachgeführt), alle Schleifen haben exakt dieselbe Taktlänge und hängen an einer Uhr: Der erste Pad startet
   sofort und setzt die Eins, jeder weitere steigt auf dem nächsten Takt an der richtigen Stelle ein. Pads zeigen Wellenform und Fortschritt; Seltenes liegt im Fenster „Einstellungen“.
   Eigene Pads und Lautstärke (1.80): Der Spurname ist zugleich Regler (hoch/runter ziehen) und Stumm-Taste (antippen). Lange drücken öffnet den Pad-Editor: Stelle im Song auf der
   Wellenform wählen, Länge ½–8 Takte, vorhören, für alle Spuren übernehmen. Beides wird je Spur gemerkt (sunshine.jam.spuren), das Projekt bleibt unverändert.
   Szenen (1.92): Die Knöpfe über den Spalten starten eine ganze Spalte auf allen Spuren (auch der anderen Seiten) auf der nächsten Eins. „Songteile“ an: Jede Spalte ist ein Teil
   aus dem Songaufbau, alle Spuren spielen dieselbe Stelle (Zeit der Audiodatei, auch nach einem Umbau); lange drücken wählt den Teil. Aufnahme (●): merkt sich jeden Start und Stopp;
   „In den Song übernehmen“ macht daraus Clips, MIDI und Songteile (SunArr.fromJam). */
(function () {
  'use strict';
  const { esc, say, safe } = window.SunUtil;
  const N = 4;   /* Spuren je Seite = Reihen; Slices je Spur = Spalten */
  const st = { on: false, root: null, page: 0, mode: 'dauer', rows: [], voices: {}, ptr: {}, view: 'pads', len: 2, shift: 0, tempo: null, tkey: '', tail: {}, setOpen: false, busy: false, ed: null, edit: false, pv: null, tg: {}, mix: {}, fsel: null, snap: true, fcache: {}, fv: {}, fp: {}, tonart: false, scale: 'auto', key: null, keyRoot: null, rootPick: false, bus: null, rec: null, cap: null, revOpen: false, revBars: 4, revVoice: null, revRot: true, lv: {}, fl: null, lastEnd: null, capLoop: null, lastHit: 0, q: 'auto', click: false, clock: null, nextBeat: 0, tick: null, teile: false, scEd: -1, tk: null, tkOpen: false };
  const QBEATS = { off: 0, bar: 4, '4': 1, '8': 0.5, '16': 0.25 }, QLBL = { auto: 'Automatisch', bar: 'Takt', '4': 'Schlag', '8': '1/8', '16': '1/16', off: 'Sofort' };   /* Startraster in Schlägen; „auto“: Dauer auf der Eins, sonst sofort */
  const MODES = { shot: 'Einmal', hold: 'Halten', dauer: 'Dauer' }, LENS = { hit: 'Treffer', 1: '1 Takt', 2: '2 Takte', 4: '4 Takte' }, LENB = [0.5, 1, 2, 4, 8], lenTxt = n => (n === 0.5 ? '½ Takt' : n + (n === 1 ? ' Takt' : ' Takte'));
  const PKEY = 'sunshine.jam';   /* gemerkt: Betriebsart, Pad-Länge, Startraster, Ansicht */
  (function () { const p = {}; try { SunStore.merge(p, PKEY); } catch (_) {} if (MODES[p.mode]) st.mode = p.mode; if (LENS[p.len]) st.len = p.len === 'hit' ? 'hit' : +p.len; if (p.q in QLBL) st.q = p.q; if (p.view === 'flaeche') st.view = 'flaeche'; st.teile = !!p.teile; })();
  /* je Spur: Lautstärke, Stumm, eigene Pads {Spalte: {b: Schläge ab der ersten Eins, n: Takte}} – höchstens 120 Spuren, älteste fallen heraus */
  const TKEY = 'sunshine.jam.spuren'; try { SunStore.merge(st.mix, TKEY); } catch (_) {}
  const mixOf = id => { const m = st.mix[id]; return m && typeof m === 'object' ? m : {}; };
  let mixT = 0;
  function setMix(id, o) {
    const m = st.mix[id] = Object.assign({}, mixOf(id), o, { ts: Date.now() }); ['p', 'pt'].forEach(k => { if (m[k] && !Object.keys(m[k]).length) delete m[k]; });
    if ((m.v == null || m.v === 1) && !m.m && !m.p && !m.pt) delete st.mix[id];
    clearTimeout(mixT); mixT = setTimeout(() => { const k = Object.keys(st.mix).sort((a, b) => (st.mix[b].ts || 0) - (st.mix[a].ts || 0)); k.slice(120).forEach(x => delete st.mix[x]); try { SunStore.save(TKEY, st.mix); } catch (_) {} }, 150);
  }
  const PK = () => (teileOn() ? 'pt' : 'p');   /* eigene Pads getrennt für „Songteile“ und „je Spur“ */
  const volOf = id => { const v = mixOf(id).v; return v == null ? 1 : Math.max(0, Math.min(VMAX, +v || 0)); }, VMAX = 1.5;
  const savePrefs = () => { try { SunStore.save(PKEY, { mode: st.mode, len: st.len, q: st.q, view: st.view, teile: st.teile }); } catch (_) {} };
  const REC_SEC = 40;   /* Länge des Rückblick-Ringpuffers */
  const SEMI = 12;   /* Tonhöhen-Umfang der Fläche: ±12 Halbtöne */
  const rateOf = n => Math.pow(2, n / 12);
  const fmtSemi = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + String(Math.abs(n)).replace('.', ',') + ' HT';   /* HT = Halbtöne */
  const $ = id => document.getElementById(id);
  const hasDaw = () => typeof dawState !== 'undefined' && !!dawState;   /* dawState ist eine globale Konstante, keine window-Eigenschaft */
  const audioTracks = () => (hasDaw() ? dawState.tracks.filter(t => t.type !== 'midi' && dawState.buffers[t.id]) : []);
  const trim = () => ((hasDaw() && dawState.startOffsetMs) || 0) / 1000;
  const projBpm = () => (hasDaw() && +dawState.bpm) || 120;
  const bpm = () => (st.tempo ? 60 / st.tempo.per : projBpm());   /* gemessenes Tempo der Spuren, sonst das des Projekts */
  const barSec = () => 4 * 60 / bpm();
  /* Spieluhr: Takt auf ganze Abtastwerte gerundet – Schleifen (n × Takt) und Uhr bleiben damit für immer exakt beieinander */
  const barSmp = sr => Math.round(barSec() * sr / 8) * 8, beatSec = () => { const sr = (audioEngine.ctx && audioEngine.ctx.sampleRate) || 48000; return barSmp(sr) / sr / 4; };
  const missing = () => audioTracks().filter(t => dawState.buffers[t.id].__parked).map(t => t.id);   /* vom Speicher-Sparer entladen */
  const pages = () => Math.max(1, Math.ceil(audioTracks().length / N));
  /* Spurnamen kürzen: Haben alle Spuren eine Klammer am Ende („Titel (Drums)“), zeigt die App nur den Klammerinhalt */
  function nameMap() {
    const list = audioTracks(), rx = /\(([^)]+)\)\s*$/, all = list.map(t => t.name || 'Spur'), m = {};
    const ok = all.length > 1 && all.every(n => rx.test(n)) && new Set(all.map(n => rx.exec(n)[1])).size === all.length;
    list.forEach((t, i) => { m[t.id] = ok ? rx.exec(all[i])[1] : all[i]; }); return m;
  }
  const fmtS = s => (s < 10 ? s.toFixed(2) : s.toFixed(1)).replace('.', ',') + ' s';

  /* ---------- Slices bestimmen ---------- */
  /* Schlagzeug-artig? (kurze Spitzen über einem leisen Grundpegel) – nur dann an den Anschlägen schneiden, sonst im Beat-Raster */
  function percussive(buf, t0, end) {
    const sr = buf.sampleRate, d = buf.getChannelData(0), w = Math.max(1, Math.round(sr * 0.01)), a = Math.round(t0 * sr), z = Math.min(d.length, Math.round(end * sr)), env = [];
    for (let i = a; i + w <= z; i += w) { let q = 0; for (let k = 0; k < w; k++) { const v = d[i + k]; q += v * v; } env.push(Math.sqrt(q / w)); }
    if (env.length < 20) return false;
    const so = env.slice().sort((x, y) => x - y), med = so[Math.floor(so.length * 0.5)], p95 = so[Math.floor(so.length * 0.95)];
    return p95 / (med + 1e-5) > 2.2;
  }
  function slicesOf(buf) {
    const c = window.Creative; if (!c || !c.makeSlices || !buf) return [];
    const t0 = Math.min(trim(), Math.max(0, buf.duration - 0.05)), end = Math.min(buf.duration, t0 + 4 * barSec());
    const tr = () => { try { return c.makeSlices(buf, { mode: 'transient', max: N, startSec: t0, endSec: end }); } catch (_) { return []; } };
    const gr = () => { try { return c.makeSlices(buf, { mode: 'grid', bpm: bpm(), grid: 1 / 4, startSec: t0, endSec: Math.min(end, t0 + N * 60 / bpm()), max: N }); } catch (_) { return []; } };
    let s = percussive(buf, t0, end) ? tr() : gr();
    if (s.length < N) { const o = percussive(buf, t0, end) ? gr() : tr(); if (o.length > s.length) s = o; }
    return s.slice(0, N).filter(x => x.end - x.start > 0.02);
  }
  /* ---------- Takt-Raster aus den Spuren ---------- */
  /* Das Projekt-Tempo ist eine ganze Zahl; schon 0,3 % Abweichung sind nach zwei Minuten ein halber Schlag. Darum: Tempo und erste Eins aus dem Schlagzeug (sonst allen Spuren)
     bestimmen und die Schlaglänge über den ganzen Song nachführen (Raster erst über 48, dann 96, 192 … Schläge an die Anschläge legen). Unklar → Projekt-Tempo. */
  function refs() { const l = audioTracks(), d = l.filter(t => /drum|schlag|perc|beat|kick/i.test(t.name || '')); return (d.length ? d.slice(0, 2) : l.slice(0, 4)).map(t => dawState.buffers[t.id]); }
  const tempoKey = () => audioTracks().map(t => t.id + ':' + dawState.buffers[t.id].length).join() + '|' + projBpm() + '|' + trim();
  function onsetsOf(bufs) {   /* Anschlagstärke in Schritten von 5 ms über den ganzen Song */
    const sr = bufs[0].sampleRate, H = Math.max(16, Math.round(sr * 0.005)), n = Math.floor(Math.max(...bufs.map(b => b.length)) / H), e = new Float32Array(n), o = new Float32Array(n);
    bufs.forEach(b => { const d = b.getChannelData(0), m = Math.min(n, Math.floor(d.length / H)); let y = 0; for (let i = 0; i < m; i++) { let q = 0, l = 0; const a = i * H; for (let k = 0; k < H; k += 2) { const v = d[a + k]; y += 0.045 * (v - y); q += v * v; l += y * y; } e[i] += q + 6 * l; } });
    let mean = 0; for (let i = 2; i < n; i++) { o[i] = Math.max(0, Math.log(1e-4 + e[i]) - Math.log(1e-4 + (e[i - 1] + e[i - 2]) / 2)); mean += o[i]; } return { o, hop: H / sr, mean: mean / Math.max(1, n) };
  }
  function comb(E, per, ph, a, b) { let q = 0, c = 0; const n = E.o.length - 2; for (let i = a; i < b; i++) { const x = (ph + i * per) / E.hop - 0.5; if (x < 0) continue; if (x >= n) break; const k = Math.floor(x), f = x - k; q += E.o[k] * (1 - f) + E.o[k + 1] * f; c++; } return c ? q / c : 0; }
  function measure(list) {
    const D = window.StudioAI && StudioAI.dsp, bufs = list || refs(); if (!D || !D.detectTempo || !bufs.length) return null;
    const dur = Math.max(...bufs.map(b => b.duration)); if (dur < 6) return null; let r = null, from = 0;
    for (const s0 of dur > 90 ? [0, dur * 0.35] : [0]) {
      let x = null, sr = 0; bufs.forEach(b => { if (b.duration < s0 + 5) return; const m = D.toMono(b, 60, s0); if (!x) { x = Float32Array.from(m.x); sr = m.sr; } else for (let i = Math.min(x.length, m.x.length) - 1; i >= 0; i--) x[i] += m.x[i]; });
      const t = x ? D.detectTempo(x, sr, { prior: projBpm() }) : null; if (t && !t.error && t.bpm && (!r || t.confidence > r.confidence)) { r = t; from = s0; } if (r && r.confidence >= 0.35) break;
    }
    if (!r || r.confidence < 0.2) return null; const B = projBpm(); let per = r.beatPeriodSec;
    while (60 / per > B * 1.45) per *= 2; while (60 / per < B / 1.45) per /= 2;
    if (Math.abs(60 / per / B - 1) > 0.06 && r.confidence < 0.45) return null;   /* weit weg vom Projekt-Tempo und unsicher → Projekt-Tempo gilt */
    const E = onsetsOf(bufs); let ph = from + r.firstBarSec, NB = Math.floor((dur - ph) / per); const p0 = per, ph0 = ph;
    let dp = 0.0025 / 48, best = comb(E, per, ph, 0, Math.min(NB, 48));
    for (let m = Math.min(NB, 48), first = true; m >= 8; m = Math.min(NB, m * 2)) {
      let bp = per, bh = ph, bs = -1; const R = first ? 10 : 3, F = first ? 12 : 4;
      for (let i = -R; i <= R; i++) for (let k = -F; k <= F; k++) { const p = per + i * dp, h = ph + k * 0.0025, v = comb(E, p, h, 0, m); if (v > bs) { bs = v; bp = p; bh = h; } }
      per = bp; ph = bh; best = bs; first = false; dp /= 2; if (m >= NB) break;
    }
    const steady = comb(E, per, ph, 0, NB) > 1.6 * E.mean; if (!steady) { if (r.confidence < 0.6) return null; per = p0; ph = ph0; }   /* schwankendes Tempo: nur den Anfang nehmen (bars) */
    ph -= 0.006;   /* knapp vor dem Anschlag schneiden, damit er nicht angeschnitten wird */
    const near = t => ph + Math.round((t - ph) / per) * per; let b0 = ph;
    if (trim() > 0) b0 = near(trim()); else if (!(r.downbeatConfidence >= 0.25)) b0 = near(0);   /* Eins: vom Nutzer gesetzter Anfang, sonst erkannt, sonst der erste Schlag */
    return { per, b0, conf: r.confidence, steady, bars: steady ? 0 : 24 };
  }
  function ensureTempo() { const k = tempoKey(); if (k !== st.tkey) { st.tkey = k; st.tempo = null; try { st.tempo = measure(); } catch (_) {} st.fcache = {}; } }
  const gridStart = () => { const bar = barSec(), b = (st.tempo ? st.tempo.b0 : trim()) + st.shift * bar / 4; const x = ((b % bar) + bar) % bar; return x > bar - 0.03 ? x - bar : x; };   /* erste Eins im Song (liegt sie genau am Anfang, darf das Raster ein paar ms davor beginnen) */
  /* Vier Ausschnitte aus ganzen Takten: an Phrasen (je 4 Takte) ausgerichtet, stille Stellen übersprungen, über den Song verteilt */
  function barsOf(buf, len) {
    const bar = barSec(), b0 = gridStart(); let K = Math.floor((buf.duration - b0 + 0.004) / bar), L = len; if (st.tempo && st.tempo.bars) K = Math.min(K, st.tempo.bars); if (K < 1) return slicesOf(buf); while (L > K) L /= 2;
    const d = buf.getChannelData(0), sr = buf.sampleRate, E = []; for (let k = 0; k < K; k++) { let q = 0, c = 0; const z = Math.min(d.length, Math.floor((b0 + (k + 1) * bar) * sr)); for (let i = Math.max(0, Math.floor((b0 + k * bar) * sr)); i < z; i += 11) { q += d[i] * d[i]; c++; } E.push(c ? q / c : 0); }
    const top = Math.max(...E); if (!(top > 1e-8)) return [];
    const wins = P => { const a = []; for (let w = 0; w + L <= K; w += P) { let q = 0; for (let k = 0; k < L; k++) q += E[w + k] / L; if (q >= top * 0.05) a.push({ w, q }); } return a; };
    let a = []; for (const P of [Math.max(4, L), L, 1]) { a = wins(P); if (a.length >= N) break; }
    const pick = a.length <= N ? a : [0, 1, 2, 3].map(g => a.slice(Math.floor(g * a.length / N), Math.floor((g + 1) * a.length / N)).reduce((x, y) => (y.q > x.q * 1.02 ? y : x)));
    return pick.map(x => ({ start: Math.max(0, b0 + x.w * bar), lead: Math.max(0, -(b0 + x.w * bar)), end: b0 + (x.w + L) * bar, bar: x.w + 1, bars: L }));
  }
  const beatOf = sl => Math.round((sl.start - (sl.lead || 0) - gridStart()) / (barSec() / 4));   /* Lage in Schlägen ab der ersten Eins */
  function ownCut(buf, p) {   /* eigener Ausschnitt; außerhalb der Aufnahme auf die letzte passende Stelle geschoben */
    const beat = barSec() / 4, b0 = gridStart(), n = LENB.includes(+p.n) ? +p.n : 2, max = Math.floor((buf.duration - b0 + 0.004) / beat) - n * 4; if (max < 0) return null;
    const b = Math.max(0, Math.min(max, Math.round(+p.b || 0))), t = b0 + b * beat; return { start: Math.max(0, t), lead: Math.max(0, -t), end: t + n * 4 * beat, bar: Math.floor(b / 4) + 1, bars: n, own: true };
  }
  /* ---------- Songteile als Spalten (Szenen) ---------- */
  let partMemo = { k: null, l: null };
  function parts() {   /* Teile des ursprünglichen Songs: [{ id, name, color, bars, bar: Takt im Jam-Raster }] */
    if (!hasDaw()) return []; const a = dawState.arr, k = a && a.orig || null; if (k && partMemo.k !== k) partMemo = { k, l: JSON.parse(k).sections }; const s = k ? partMemo.l : dawState.sections; if (!s || !s[0] || !s[0].bpm) return [];
    const old = 240 / s[0].bpm, bar = Math.abs(old / barSec() - 1) < 0.02 ? barSec() : old, c = a ? (a.c0 != null ? a.c0 : a.c || 0) : 0; let b = 0;
    return s.map(x => { const t = trim() + c + b * bar, r = { id: x.id, name: x.name, color: x.color, bars: x.bars, bar: Math.max(0, Math.round((t - gridStart()) / barSec())) }; b += x.bars; return r; });
  }
  const teileOn = () => st.teile && parts().length > 1;
  function scenes() {   /* vier Teile: gewählte oder die ersten verschiedenen (Strophe, Refrain … vor Intro und Outro) */
    const P = parts(), own = (dawState.jam && dawState.jam.s) || []; const base = n => String(n).replace(/\s*\d+$/, '').toLowerCase(), L = []; P.forEach(p => { if (p.bars >= 2 && !L.some(q => base(q.name) === base(p.name))) L.push(p); });
    while (L.length > N) { const i = L.findIndex(p => /^(outro|intro)/i.test(p.name)); L.splice(L.findIndex(p => /^outro/i.test(p.name)) >= 0 ? L.findIndex(p => /^outro/i.test(p.name)) : i >= 0 ? i : L.length - 1, 1); }
    P.forEach(p => { if (L.length < N && L.indexOf(p) < 0) L.push(p); }); L.sort((x, y) => x.bar - y.bar);
    return [0, 1, 2, 3].map(i => P.find(p => p.id === own[i]) || L[i] || null);
  }
  const topMemo = new WeakMap();
  function loudest(buf) { let v = topMemo.get(buf); if (v != null) return v; const d = buf.getChannelData(0), W = Math.round(buf.sampleRate); v = 0; for (let a = 0; a < d.length; a += W) { let q = 0, c = 0; for (let i = a; i < Math.min(d.length, a + W); i += 23) { q += d[i] * d[i]; c++; } v = Math.max(v, q / Math.max(1, c)); } topMemo.set(buf, v); return v; }
  function partCuts(buf) {
    const bar = barSec(), b0 = gridStart(), want = st.len === 'hit' ? 2 : st.len, d = buf.getChannelData(0), sr = buf.sampleRate, top = loudest(buf);
    return scenes().map(p => {
      if (!p) return null; let n = want; while (n > 1 && n > p.bars) n /= 2; const t = b0 + p.bar * bar; if (t + n * bar > buf.duration + 0.02) return null;
      let q = 0, c = 0; for (let i = Math.max(0, Math.round(t * sr)), z = Math.min(d.length, Math.round((t + n * bar) * sr)); i < z; i += 11) { q += d[i] * d[i]; c++; } if (!(c && q / c > Math.max(1e-8, top * 0.0025))) return null;   /* Spur schweigt in diesem Teil → freier Pad */
      return { start: Math.max(0, t), lead: Math.max(0, -t), end: t + n * bar, bar: p.bar + 1, bars: n };
    });
  }
  function cutsOf(t) {   /* Ausschnitte einer Spur – je Spur und Einstellung nur einmal berechnet; eigene Pads ersetzen die automatischen */
    const buf = dawState.buffers[t.id]; let c = st.fcache[t.id];
    if (!c || c.buf !== buf) { const auto = teileOn() ? partCuts(buf) : st.len === 'hit' ? slicesOf(buf) : barsOf(buf, st.len), own = mixOf(t.id)[PK()] || {}, a = [0, 1, 2, 3].map(i => (own[i] && ownCut(buf, own[i])) || auto[i] || null); while (a.length && !a[a.length - 1]) a.pop(); c = st.fcache[t.id] = { buf, slices: a, auto }; }
    return c.slices;
  }
  function build() {
    const list = audioTracks(); if (st.page >= pages()) st.page = pages() - 1; ensureTempo();
    st.rows = list.slice(st.page * N, st.page * N + N).map(t => ({ id: t.id, name: t.name || 'Spur', color: t.color || '', buf: dawState.buffers[t.id], slices: cutsOf(t) }));
  }
  function wavePath(buf, sl) {   /* kleine Wellenform als Fläche (64 Säulen) */
    if (sl.pk) return sl.pk; const d = buf.getChannelData(0), sr = buf.sampleRate, a = Math.max(0, Math.floor(sl.start * sr)), z = Math.min(d.length, Math.floor(sl.end * sr)), W = 64, h = []; let mx = 0.02;
    for (let x = 0; x < W; x++) { const i0 = a + Math.floor((z - a) * x / W), i1 = a + Math.floor((z - a) * (x + 1) / W), stp = Math.max(1, Math.floor((i1 - i0) / 60)); let m = 0; for (let i = i0; i < i1; i += stp) { const v = Math.abs(d[i]); if (v > m) m = v; } h.push(m); if (m > mx) mx = m; }
    return (sl.pk = h.map((v, x) => { const q = Math.max(0.5, v / mx * 11); return 'M' + x + ' ' + (12 - q).toFixed(1) + 'h.72v' + (2 * q).toFixed(1) + 'h-.72z'; }).join(''));
  }

  /* ---------- Klang ---------- */
  function stopVoice(key, fade) {
    const v = st.voices[key]; if (!v) return; delete st.voices[key]; if (v.e) v.e.z = Math.min(v.e.z, Math.max(audNow(), v.t0 + 0.05));
    try { const ctx = audioEngine.ctx, now = ctx.currentTime, t = v.t0 && v.t0 + 0.1 > now ? v.t0 + 0.1 : now;   /* noch nicht gestartet (Quant.): mindestens kurz klingen lassen */
      v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(t > now ? 1 : v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + fade); v.src.stop(t + fade + 0.01); } catch (_) {}
    lit(key, false);
  }
  function lit(key, on) { const b = st.root && st.root.querySelector('.jm-pad[data-k="' + key + '"]'); if (b) b.classList.toggle('jm-lit', !!on); }
  async function hit(r, c) {
    const row = st.rows[r], sl = row && row.slices[c]; if (!sl) return null; const key = r + ':' + c;
    try { if (!audioEngine.ctx || audioEngine.ctx.state !== 'running') await audioEngine.ensureCtx(); } catch (_) { return null; }
    const ctx = audioEngine.ctx, len = sl.end - sl.start, bus = trackOut(row.id), t = startTime(ctx, qOf(false));
    stopVoice(key, 0.008);
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = row.buf;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.004);
    g.gain.setValueAtTime(1, t + Math.max(0.005, len - 0.012)); g.gain.linearRampToValueAtTime(0, t + len);
    src.connect(g); g.connect(bus);
    const v = { src, g, t0: t, len, e: tkAdd({ id: row.id, sl, t, z: t + len, shot: true }) }; st.voices[key] = v; st.lastHit = t; src.onended = () => { if (st.voices[key] === v) { delete st.voices[key]; lit(key, false); } };
    try { src.start(t, sl.start, len); } catch (_) { delete st.voices[key]; return null; }
    lit(key, true); return key;
  }
  const stopAll = () => Object.keys(st.voices).forEach(k => stopVoice(k, 0.02));

  /* ---------- Jam-Bus und Rückblick-Ringpuffer ---------- */
  function jamBus() {   /* alle Jam-Töne laufen über diesen Bus zum Master – und in den Ringpuffer */
    const ctx = audioEngine.ctx;
    if (!st.bus || st.bus.ctx !== ctx) { const g = ctx.createGain(); g.connect(audioEngine.masterGain || ctx.destination); st.bus = { ctx, g }; st.rec = null; st.tg = {}; }
    if (!st.clock || st.clock.ctx !== ctx) { st.clock = { ctx, t0: ctx.currentTime }; st.nextBeat = 0; }
    recStart(); return st.bus.g;
  }
  function trackOut(id) {   /* Lautstärke/Stumm der Spur, vor dem Jam-Bus (der Rückblick hört also dasselbe wie du) */
    const bus = jamBus(); let g = st.tg[id]; if (!g) { g = st.tg[id] = audioEngine.ctx.createGain(); g.gain.value = mixOf(id).m ? 0 : volOf(id); g.connect(bus); } return g;
  }
  function applyMix(id) { const g = st.tg[id]; if (g) safe(() => g.gain.setTargetAtTime(mixOf(id).m ? 0 : volOf(id), audioEngine.ctx.currentTime, 0.015)); }
  /* ---------- Dauer: Schleifen laufen weiter, bis sie wieder angetippt werden ---------- */
  const LFADE = 0.012;
  function latchFade(v, at) { try { v.g.gain.cancelScheduledValues(at); v.g.gain.setValueAtTime(at > v.t0 + 0.004 ? 1 : v.g.gain.value, at); v.g.gain.linearRampToValueAtTime(0, at + LFADE); v.src.stop(at + LFADE + 0.01); } catch (_) {} }
  const audNow = () => (audioEngine.ctx ? audioEngine.ctx.currentTime : 0);
  /* bis wann liefen Schleifen? (null = läuft noch) */
  function loopsEnd() { if (Object.keys(st.lv).length) return null; const u = Object.keys(st.tail).map(k => st.tail[k].until); return u.length ? Math.max(...u) : st.lastEnd; }
  function paintLatch() {   /* Zustand und Fortschritt der Pads: wartet auf die Eins · läuft · endet */
    if (!st.root) return; const now = audNow();
    Object.keys(st.tail).forEach(k => { if (st.tail[k].until <= now) delete st.tail[k]; });
    st.root.querySelectorAll('.jm-pad[data-r]').forEach(b => {
      const row = st.rows[+b.dataset.r], c = +b.dataset.c, l = row && st.lv[row.id], tl = row && st.tail[row.id], sv = st.voices[b.dataset.k];
      const run = l && l.c === c ? l : tl && tl.v.c === c ? tl.v : null, s = !run ? '' : run === l ? (l.t0 > now + 0.02 ? 'w' : 'on') : 'e';
      if (b.dataset.s !== s) { b.dataset.s = s; b.classList.toggle('jm-on', s === 'on' || s === 'e'); b.classList.toggle('jm-wait', s === 'w'); b.classList.toggle('jm-end', s === 'e'); }
      const p = run && s !== 'w' ? (((now - run.t0 + run.off) % run.len) + run.len) % run.len / run.len : sv && now >= sv.t0 ? Math.min(1, (now - sv.t0) / sv.len) : 0;
      const pr = b.querySelector('.jm-pr'); if (pr) pr.style.transform = 'scaleX(' + p.toFixed(3) + ')';
    });
    if (st.ed) { const w = st.root.querySelector('.jm-ov-m'); if (w) w.style.setProperty('--pp', st.pv ? ((((now - st.pv.t0 + st.pv.off) % st.pv.len) + st.pv.len) % st.pv.len / st.pv.len * 100).toFixed(1) + '%' : '-10%'); }
    st.root.querySelectorAll('.jm-sc').forEach(b => { const c = +b.dataset.c, on = sceneOn(c), w = on && Object.values(st.lv).every(v => v.t0 > now + 0.02), s = on ? (w ? 'w' : 'on') : ''; if (b.dataset.s !== s) { b.dataset.s = s; b.firstChild.textContent = on ? '■' : '▶'; } });
    const rt = st.root.querySelector('.jm-rct'); if (rt) { const k = st.tk, x = k && !k.done ? (k.from == null ? 'bereit' : Math.floor(tkBars()) + 1 + '. Takt') : 'Aufnehmen'; if (rt.textContent !== x) rt.textContent = x; }
    const sb = st.root.querySelector('[data-jm="stopall"]'); if (sb) sb.disabled = !(Object.keys(st.lv).length || st.fv.L);
  }
  /* Stück einer Spur ab Zeit t (s) in der Abtastrate des Ausgangs; außerhalb der Aufnahme Stille */
  function segOf(d, sr, t, n, osr) {
    const o = new Float32Array(n);
    if (sr === osr) { const a = Math.round(t * sr), x = Math.max(0, -a), z = Math.min(n, d.length - a); if (z > x) o.set(d.subarray(a + x, a + z), x); return o; }
    const k = sr / osr, p0 = t * sr, L = d.length, g = i => (i >= 0 && i < L ? d[i] : 0);
    for (let i = 0; i < n; i++) { const p = p0 + i * k, q = Math.floor(p), f = p - q, a = g(q - 1), b = g(q), c = g(q + 1), e = g(q + 2); o[i] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a))); }
    return o;
  }
  /* Schleife als eigener Puffer: exakt ganze Takte (Treffer: auf halbe Schläge gerundet, mit dem Original weitergeführt).
     Naht (1.79): Nach dem letzten Ton spielt zuerst das Original weiter (was im Song nach dem Ausschnitt kommt) und blendet in 40 ms in den Schleifenanfang über – kein Loch,
     kein abgeschnittener Nachklang. Ist die Fortsetzung deutlich leiser als der Anfang (dort fehlt der Schlag), setzt der Anfang sofort voll ein und die Fortsetzung klingt darunter aus. */
  const SEAM = 0.04;
  function loopBuf(ctx, buf, sl) {
    const sr = buf.sampleRate, osr = ctx.sampleRate, half = 30 / bpm(), n = sl.bars ? sl.bars * barSmp(osr) : Math.max(64, Math.max(1, Math.round((sl.end - sl.start) / half)) * barSmp(osr) / 8), t = sl.start - (sl.lead || 0), X = Math.min(Math.round(SEAM * osr), n >> 2), nc = Math.min(2, buf.numberOfChannels), out = ctx.createBuffer(nc, n, osr);
    const M = Math.min(Math.round(0.12 * osr), n >> 2), seg = []; for (let c = 0; c < nc; c++) seg.push(segOf(buf.getChannelData(c), sr, t, n + M + X, osr));
    /* Beginnt der Ausschnitt mit Stille (Songanfang), trägt die Fortsetzung bis zum ersten Ton (höchstens 120 ms – mehr ist eine gewollte Pause) */
    const D = seg[0], B = Math.max(8, Math.round(0.002 * osr)), rms = a => { let q = 0; for (let i = 0; i < B; i++) q += D[a + i] * D[a + i]; return Math.sqrt(q / B); };
    let top = 0; for (let a = 0; a + B <= Math.min(n, M * 3); a += B) top = Math.max(top, rms(a));
    let S = 0; while (S + B <= M && rms(S) < top * 0.08) S += B; if (S < 2 * B || S + B > M) S = 0;
    let a = 0, b = 0, ab = 0; for (let i = S; i < S + X; i++) { const x = D[i], y = D[n + i]; a += x * x; b += y * y; ab += x * y; }
    const quiet = !S && b < a * 0.5, rho = Math.max(-0.85, ab / (Math.sqrt(a * b) + 1e-9)), fast = Math.max(1, Math.round(0.003 * osr)), Y = rho < -0.3 ? Math.min(X, Math.round(0.012 * osr)) : X;   /* gegenphasige Töne: kürzer überblenden, sonst löschen sie sich hörbar aus */
    for (let c = 0; c < nc; c++) {
      const o = out.getChannelData(c), d = seg[c]; o.set(d.subarray(0, n)); if (S) o.set(d.subarray(n, n + S));
      for (let k = 0; k < Y; k++) { const i = S + k, f = k / Y, w = 1 - f; if (quiet) { const q = Math.min(1, k / fast); o[i] = d[i] * q + d[n + i] * w; } else { const m = 1 / Math.sqrt(f * f + w * w + 2 * rho * f * w); o[i] = (d[i] * f + d[n + i] * w) * m; } }
    }
    return out;
  }
  const idle = () => !st.click && !Object.keys(st.lv).length && !Object.keys(st.tail).some(k => st.tail[k].until > audNow()) && !st.fv.L;
  /* eine Schleife ab t starten bzw. zu t beenden (für Pads und Szenen) */
  function loopOn(ctx, row, ci, buf, t) {
    const sr = ctx.sampleRate, len = buf.length / sr, src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; src.loop = true;
    const off = (((Math.round((t - st.clock.t0) * sr)) % buf.length) + buf.length) % buf.length / sr;   /* an der Stelle einsteigen, an der die Schleife stünde, wenn sie seit der Eins liefe */
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.004); src.connect(g); g.connect(trackOut(row.id));
    const v = { src, g, c: ci, t0: t, off, len, sl: row.slices[ci] }; st.lv[row.id] = v; src.onended = () => { if (st.lv[row.id] === v) { delete st.lv[row.id]; paintLatch(); } };
    try { src.start(t, off); } catch (_) { delete st.lv[row.id]; return null; } v.e = tkAdd({ id: row.id, sl: v.sl, t, z: Infinity, off, len }); return v;
  }
  function loopOff(id, t) { const v = st.lv[id]; if (!v) return; delete st.lv[id]; if (v.t0 > audNow() + 0.02) { tkDrop(v.e); safe(() => { v.g.gain.cancelScheduledValues(0); v.g.gain.value = 0; v.src.stop(); }); return; } if (v.e) v.e.z = t; latchFade(v, t); st.tail[id] = { v, until: t }; st.lastEnd = t; }
  /* Szene: Spalte c auf allen Spuren starten; läuft sie schon, auf der nächsten Eins beenden */
  const sceneOn = c => { const l = Object.values(st.lv); return l.length > 0 && l.every(v => v.c === c) && st.scene === c; };
  async function launchScene(c) {
    try { if (!audioEngine.ctx || audioEngine.ctx.state !== 'running') await audioEngine.ensureCtx(); } catch (_) { return null; } const ctx = audioEngine.ctx, sr = ctx.sampleRate; jamBus();
    if (sceneOn(c)) { const t = startTime(ctx, qOf(true)); Object.keys(st.lv).forEach(id => loopOff(id, t)); st.scene = -1; paintLatch(); return 'stop'; }
    const rows = audioTracks().map(t => ({ id: t.id, slices: cutsOf(t), buf: dawState.buffers[t.id] })), ready = rows.map(r => { const v = st.lv[r.id], sl = r.slices[c]; return sl && !(v && v.sl === sl) ? loopBuf(ctx, r.buf, sl) : null; });   /* erst rechnen, dann den Startpunkt bestimmen */
    if (!rows.some(r => r.slices[c])) { say('In dieser Szene spielt keine Spur.'); return null; }
    const first = idle(), t = Math.round((first ? ctx.currentTime + 0.03 : startTime(ctx, qOf(true))) * sr) / sr; if (first) { st.clock = { ctx, t0: t }; st.nextBeat = 0; } if (!st.clock.loop) st.clock.from = t; st.clock.loop = true;
    rows.forEach((r, i) => { const v = st.lv[r.id]; if (v && r.slices[c] && v.sl === r.slices[c]) return; if (v) loopOff(r.id, t); if (ready[i]) loopOn(ctx, r, c, ready[i], t); }); st.scene = c; tkScene(c, t); paintLatch(); return 'start';
  }
  async function latchToggle(ri, ci) {
    const row = st.rows[ri], sl = row && row.slices[ci]; if (!sl) return null;
    try { if (!audioEngine.ctx || audioEngine.ctx.state !== 'running') await audioEngine.ensureCtx(); } catch (_) { return null; }
    const ctx = audioEngine.ctx; trackOut(row.id); const now = ctx.currentTime, old = st.lv[row.id], waits = old && old.t0 > now + 0.02;
    const drop = v => { delete st.lv[row.id]; tkDrop(v.e); safe(() => { v.g.gain.cancelScheduledValues(0); v.g.gain.value = 0; v.src.stop(); }); };
    if (old && old.c === ci && waits) { drop(old); paintLatch(); return 'stop'; }   /* noch nicht gestartet → einfach zurücknehmen */
    if (old && waits) drop(old);
    const first = idle(), sr = ctx.sampleRate, t = Math.round((first ? now + 0.012 : startTime(ctx, qOf(true))) * sr) / sr;
    if (first) { st.clock = { ctx, t0: t }; st.nextBeat = 0; } if (!st.clock.loop) st.clock.from = t; st.clock.loop = true;   /* der erste Pad setzt die Eins */
    if (old && !waits) { delete st.lv[row.id]; if (old.e) old.e.z = t; latchFade(old, t); st.tail[row.id] = { v: old, until: t }; if (old.c === ci) { st.lastEnd = t; paintLatch(); return 'stop'; } }
    if (!loopOn(ctx, row, ci, loopBuf(ctx, row.buf, sl), t)) return null;
    paintLatch(); return 'start';
  }
  function latchStopAll(at) {   /* alle Dauer-Schleifen (Pads und Fläche) sofort beenden */
    const ctx = audioEngine.ctx; if (!ctx) return; const t = at == null ? ctx.currentTime + 0.005 : at; if (Object.keys(st.lv).length || Object.keys(st.tail).length) st.lastEnd = t;
    Object.keys(st.tail).forEach(k => { latchFade(st.tail[k].v, t); delete st.tail[k]; });
    Object.keys(st.lv).forEach(k => { const v = st.lv[k]; delete st.lv[k]; if (v.t0 > t) tkDrop(v.e); else if (v.e) v.e.z = t; if (v.t0 > t) safe(() => { v.g.gain.cancelScheduledValues(0); v.g.gain.value = 0; v.src.stop(); }); else latchFade(v, t); });
    if (st.fv.L) { const v = st.fv.L; delete st.fv.L; latchFade(v, t); } st.fl = null;
    if (st.root) { st.root.querySelectorAll('.jm-dot[data-p="L"]').forEach(d => d.remove()); paintLatch(); }
  }

  /* ---------- Aufnahme als Song ---------- */
  /* st.tk = { from: Audio-Zeit der ersten Eins (null = wartet auf den ersten Ton), ev: [{ id, sl, t, z, off, len, shot }], sc: [{ t, c, name, color }], vol: { id: [[t, v]] } } */
  function tkAdd(e) { const k = st.tk; if (!k || k.done) return null; if (k.from == null) k.from = e.t; k.ev.push(e); return e; }
  function tkDrop(e) { const k = st.tk; if (k && e) k.ev = k.ev.filter(x => x !== e); }
  function tkScene(c, t) { const k = st.tk; if (!k || k.done) return; if (k.from == null) k.from = t; const p = teileOn() ? scenes()[c] : null; k.sc.push({ t, name: p ? p.name : 'Szene ' + (c + 1), color: p ? p.color : '' }); }
  function tkVol(id) { const k = st.tk; if (k && !k.done) (k.vol[id] = k.vol[id] || []).push([audNow(), mixOf(id).m ? 0 : volOf(id)]); }
  const barLen = () => 4 * beatSec();
  function tkStart() {
    st.tk = { from: null, ev: [], sc: [], vol: {} }; audioTracks().forEach(t => tkVol(t.id)); const L = Object.keys(st.lv); if (!L.length) return;
    /* es läuft schon etwas: ab der nächsten Eins, laufende Schleifen in ihrer Phase übernehmen */
    const t = startTime(audioEngine.ctx, 'bar'); st.tk.from = t; L.forEach(id => { const v = st.lv[id]; v.e = tkAdd({ id, sl: v.sl, t: Math.max(t, v.t0), z: Infinity, off: v.t0 >= t ? v.off : (((t - v.t0 + v.off) % v.len) + v.len) % v.len, len: v.len }); }); if (st.scene >= 0) tkScene(st.scene, t);
  }
  const tkBars = () => { const k = st.tk; return !k || k.from == null ? 0 : Math.max(0, ((k.done || audNow()) - k.from) / barLen()); };
  function tkStop() { const k = st.tk; if (!k) return; if (k.from == null || !k.ev.length) { st.tk = null; say('Nichts aufgenommen – starte erst einen Pad oder eine Szene.'); return; } k.done = audNow(); k.bars = Math.max(1, Math.ceil(tkBars() - 0.12)); st.tkOpen = true; }
  async function tkUse() {
    const k = st.tk; if (!k || !window.SunArr) return; const bar = barLen(), end = k.from + k.bars * bar, clean = [];
    k.ev.forEach(e => { const s = Math.max(e.t, k.from), z = Math.min(e.z, end); if (z - s < 0.03) return; clean.push({ id: e.id, start: e.sl.start - (e.sl.lead || 0), s: s - k.from, z: z - k.from, off: e.shot ? s - e.t : (((s - e.t + e.off) % e.len) + e.len) % e.len, len: e.shot ? Infinity : e.len }); });
    const vol = {}; Object.keys(k.vol).forEach(id => { vol[id] = k.vol[id].map(x => [x[0] - k.from, x[1]]); });
    const sc = k.sc.map(x => ({ bar: Math.round((x.t - k.from) / bar), name: x.name, color: x.color })).filter(x => x.bar < k.bars); st.busy = 'song'; paint();
    try { const ok = await SunArr.fromJam({ bars: k.bars, bar, ev: clean, sc, vol }); st.busy = false; if (!ok) { paint(); return; } st.tk = null; st.tkOpen = false; close(); say('Dein Jam ist jetzt der Song: ' + k.bars + (k.bars === 1 ? ' Takt' : ' Takte') + '. „Zurück“ holt den alten Song wieder.', 'success'); } catch (e) { console.warn('[Jam]', e); st.busy = false; paint(); say('Übernehmen fehlgeschlagen: ' + (e && e.message), 'error'); }
  }

  /* Jam-Takt: Uhr ab dem Öffnen; Startzeit der Töne optional auf dem Raster */
  const qOf = loop => (st.q === 'auto' ? (loop ? 'bar' : 'off') : st.q);
  function startTime(ctx, q) {
    const now = ctx.currentTime + 0.005, n = QBEATS[q];
    if (!n || !st.clock || st.clock.ctx !== ctx) return now;
    const step = beatSec() * n; return st.clock.t0 + Math.ceil((now - st.clock.t0) / step - 1e-6) * step;
  }
  function beatNow() { const c = st.clock, ctx = audioEngine.ctx; if (!c || !ctx || c.ctx !== ctx) return -1; const b = (ctx.currentTime - c.t0) / beatSec(); return b < 0 ? 0 : Math.floor(b) % 4; }
  function blip(ctx, t, acc) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = acc ? 1500 : 1000;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(acc ? 0.3 : 0.2, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(audioEngine.masterGain || ctx.destination); o.start(t); o.stop(t + 0.06);   /* Klick geht nicht über den Jam-Bus: er landet nie im Rückblick */
  }
  function tick() {
    const ctx = audioEngine.ctx; if (!st.root || !ctx) return;
    const bt = beatNow(); st.root.querySelectorAll('.jm-bt i').forEach((e, i) => { e.classList.toggle('jm-on', i === bt); }); paintLatch();
    if (st.click && st.clock && st.clock.ctx === ctx) {
      const per = beatSec();
      for (let g = 0; g < 8; g++) { const t = st.clock.t0 + st.nextBeat * per; if (t > ctx.currentTime + 0.12) break; if (t >= ctx.currentTime - 0.01) blip(ctx, t, st.nextBeat % 4 === 0); st.nextBeat++; }
    }
  }
  /* Mitschnitt mit eingebauter Uhr: Ein dritter Kanal trägt eine Rampe (1 s je Durchlauf, Start auf bekannter Audio-Zeit). Daran ist für jeden Block abzulesen, wann er erklang –
     unabhängig davon, wie spät die Seite ihn bekommt. Verpasst sie Blöcke (Gerät ausgelastet), wird die Lücke mit Stille gefüllt, damit die Zeitachse stimmt. */
  function recStart() {
    if (st.rec || !st.bus || !st.root) return; const ctx = st.bus.ctx; if (!ctx.createScriptProcessor || !ctx.createChannelMerger) return;
    const sr = ctx.sampleRate, len = Math.round(sr * REC_SEC), sp = ctx.createScriptProcessor(4096, 3, 2), mute = ctx.createGain(); mute.gain.value = 0;
    const up = ctx.createGain(); up.channelCount = 2; up.channelCountMode = 'explicit'; const split = ctx.createChannelSplitter(2), mix = ctx.createChannelMerger(3), rb = ctx.createBuffer(1, sr, sr), rd = rb.getChannelData(0); for (let i = 0; i < sr; i++) rd[i] = i / sr;
    const ramp = ctx.createBufferSource(); ramp.buffer = rb; ramp.loop = true; const T0 = Math.ceil((ctx.currentTime + 0.25) * sr) / sr;   /* mit Reserve, damit die Rampe pünktlich startet */
    const r = { sp, mute, up, ramp, nodes: [up, split, mix, ramp], L: new Float32Array(len), R: new Float32Array(len), pos: 0, filled: 0, len, sr, endT: null };
    const adv = n => { r.pos = (r.pos + n) % r.len; r.filled = Math.min(r.len, r.filled + n); };
    sp.onaudioprocess = e => {
      const a = e.inputBuffer.getChannelData(0), b = e.inputBuffer.getChannelData(1), n = a.length, z = e.inputBuffer.getChannelData(2);
      if (ctx.currentTime < T0 + 2 * n / sr) return;   /* die Rampe läuft noch nicht sicher */
      const ph = Math.round(z[0] * sr) / sr, rough = ctx.currentTime - n / sr - T0, t = T0 + Math.round(rough - ph) + ph;   /* genaue Startzeit dieses Blocks */
      const gap = r.endT == null ? 0 : Math.round((t - r.endT) * sr); if (gap > 0) { const g = Math.min(gap, r.len); for (let k = 0; k < g; k++) { const p = (r.pos + k) % r.len; r.L[p] = 0; r.R[p] = 0; } adv(g); }
      const put = (dst, src) => { const first = Math.min(n, r.len - r.pos); dst.set(src.subarray(0, first), r.pos); if (first < n) dst.set(src.subarray(first), 0); };
      put(r.L, a); put(r.R, b); adv(n); r.endT = t + n / sr;
    };
    try { st.bus.g.connect(up); up.connect(split); split.connect(mix, 0, 0); split.connect(mix, 1, 1); ramp.connect(mix, 0, 2); mix.connect(sp); sp.connect(mute); mute.connect(ctx.destination); ramp.start(T0); st.rec = r; } catch (_) { st.rec = null; }
  }
  function recStop() { const r = st.rec; st.rec = null; if (!r) return; safe(() => { r.sp.onaudioprocess = null; st.bus.g.disconnect(r.up); r.ramp.stop(); r.nodes.forEach(x => x.disconnect()); r.sp.disconnect(); r.mute.disconnect(); }); }
  function capture() {   /* das zuletzt Gespielte aus dem Ringpuffer holen (bis zu 40 s) */
    const r = st.rec; if (!r || !r.filled) { st.cap = null; return null; }
    const ctx = st.bus.ctx, n = r.filled, buf = ctx.createBuffer(2, n, r.sr), a = buf.getChannelData(0), b = buf.getChannelData(1), from = (r.pos - n + r.len) % r.len, first = Math.min(n, r.len - from);
    a.set(r.L.subarray(from, from + first), 0); b.set(r.R.subarray(from, from + first), 0);
    if (first < n) { a.set(r.L.subarray(0, n - first), first); b.set(r.R.subarray(0, n - first), first); }
    st.cap = buf; st.capEnd = r.endT; st.capLoop = loopsEnd(); return buf;
  }
  /* Letzte ganze Takte, in denen Schleifen liefen – ohne Stille vor dem ersten Pad und nach „Stopp“ (null: zuletzt wurde frei gespielt) */
  function loopSpan() {
    const k = st.clock; if (!st.cap || !k || !k.loop || !st.capEnd || (st.capLoop != null && st.lastHit > st.capLoop)) return null;
    const bar = 4 * beatSec(), last = Math.floor((Math.min(st.capEnd, st.capLoop == null ? Infinity : st.capLoop) - k.t0 + 0.02) / bar), first = Math.max(0, Math.ceil((Math.max(k.from, st.capEnd - st.cap.duration) - k.t0) / bar - 0.01));
    return last > first ? { bar, end: k.t0 + last * bar, bars: last - first } : null;
  }
  const revBarOptions = () => { const L = st.revRot ? loopSpan() : null; return [1, 2, 4, 8].map(b => ({ b, ok: L ? b <= L.bars : !!st.cap && st.cap.duration >= b * barSec() * 0.5 })); };   /* frei gespielt: ab halber Länge wählbar (kürzer = vorn kürzer) */
  function revSel() {   /* gewählter Ausschnitt: die letzten N Takte des Erfassten */
    const c = st.cap; if (!c) return null; const sr = c.sampleRate, want = Math.round(st.revBars * barSec() * sr); let n = Math.min(c.length, want), from = c.length - n, eins = false;
    const L = st.revRot ? loopSpan() : null;
    if (L) {   /* liefen Schleifen, besteht der Ausschnitt aus den letzten ganzen Takten davon → er beginnt auf der Eins */
      const bar = L.bar, k = Math.min(st.revBars, L.bars), end = Math.min(c.length, c.length - Math.round((st.capEnd - L.end) * sr));
      if (k >= 1) { n = Math.round(k * bar * sr); from = Math.max(0, end - n); if (from + n > c.length) n = c.length - from; eins = k; }
    }
    const out = st.bus.ctx.createBuffer(2, n, sr), t = new Float32Array(n); let peak = 0;
    for (let ch = 0; ch < 2; ch++) { c.copyFromChannel(t, ch, from); out.copyToChannel(t, ch); if (ch === 0) for (let i = 0; i < n; i += 16) { const v = Math.abs(t[i]); if (v > peak) peak = v; } }
    if (eins && from > 0) { const xf = Math.min(from, Math.round(0.006 * sr)); for (let ch = 0; ch < 2; ch++) { const d = out.getChannelData(ch), p = new Float32Array(xf); c.copyFromChannel(p, ch, from - xf); for (let k = 0; k < xf; k++) { const f = k / xf; d[n - xf + k] = d[n - xf + k] * (1 - f) + p[k] * f; } } }
    let rot = 0;
    if (st.revRot && !eins && peak > 0.0005) {   /* Schleife beginnt am ersten Ton: das Stück davor (Stille) wandert ans Ende, mit kurzer Überblendung an der Naht */
      const thr = Math.max(0.003, peak * 0.12), a0 = out.getChannelData(0); let i0 = 0; while (i0 < n && Math.abs(a0[i0]) < thr) i0++;
      i0 = Math.max(0, i0 - Math.round(0.004 * sr));
      if (i0 > 0 && i0 < n) {
        rot = i0; const xf = Math.min(Math.round(0.006 * sr), i0, n - i0);
        for (let ch = 0; ch < 2; ch++) { const d = out.getChannelData(ch), c2 = Float32Array.from(d); d.set(c2.subarray(i0), 0); d.set(c2.subarray(0, i0), n - i0); const j = n - i0;
          for (let k = 0; k < xf; k++) { const f = k / xf; d[j - xf + k] *= 1 - f; d[j + k] *= f; } }
      }
    }
    return { buf: out, n, sr, peak, dur: n / sr, rot, eins: !!eins, bars: eins || st.revBars };
  }
  function revStopPlay() { const v = st.revVoice; st.revVoice = null; if (v) safe(() => { v.g.gain.setTargetAtTime(0, audioEngine.ctx.currentTime, 0.02); v.src.stop(audioEngine.ctx.currentTime + 0.12); }); }
  async function revPlay() {
    if (st.revVoice) { revStopPlay(); paint(); return; } const sel = revSel(); if (!sel || sel.peak < 0.0005) return;
    try { if (!audioEngine.ctx || audioEngine.ctx.state !== 'running') await audioEngine.ensureCtx(); } catch (_) { return; }
    const ctx = audioEngine.ctx, src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = sel.buf; src.loop = true; g.gain.value = 1; src.connect(g); g.connect(audioEngine.masterGain || ctx.destination);
    const v = { src, g }; st.revVoice = v; src.onended = () => { if (st.revVoice === v) { st.revVoice = null; paint(); } }; src.start(); paint();
  }
  function revToTrack() {   /* der einzige Weg, auf dem der Jam das Projekt ändert: neue Audio-Spur mit Rückgängig-Schritt */
    const sel = revSel(); if (!sel || sel.peak < 0.0005) { say('Nichts zu übernehmen – spiele erst etwas im Jam.'); return; }
    safe(() => window.__dawPushUndo && window.__dawPushUndo());
    const ctx = st.bus.ctx, pre = Math.round(trim() * sel.sr), out = ctx.createBuffer(2, sel.n + pre, sel.sr);
    for (let ch = 0; ch < 2; ch++) out.getChannelData(ch).set(sel.buf.getChannelData(ch), pre);
    const tr = createTrack('audio', ('Jam-Loop ' + sel.bars + ' Takt' + (sel.bars === 1 ? '' : 'e')).slice(0, 28)); dawState.buffers[tr.id] = out;
    safe(() => typeof renumberTracks === 'function' && renumberTracks());
    dawState.tracks.forEach(t => safe(() => audioEngine.ensureTrackNode(t)));
    safe(() => renderMultiTrackLanes()); safe(() => renderVerticalMixer()); safe(() => audioEngine.syncAudioParams && audioEngine.syncAudioParams());
    say('Neue Spur „' + tr.name + '“ angelegt.'); revStopPlay(); st.revOpen = false; build(); paint();
    return tr.id;
  }
  function drawWave() {
    const cv = st.root && st.root.querySelector('.jm-rev-c'), sel = revSel(); if (!cv || !sel) return; const g = cv.getContext('2d'), W = cv.width, H = cv.height, d = sel.buf.getChannelData(0), step = Math.max(1, Math.floor(d.length / W));
    g.clearRect(0, 0, W, H); g.fillStyle = getComputedStyle(cv).color || '#fff';
    for (let x = 0; x < W; x++) { let mx = 0; const a = x * step, z = Math.min(d.length, a + step); for (let i = a; i < z; i += 4) { const v = Math.abs(d[i]); if (v > mx) mx = v; } const h = Math.max(1, mx * H * 0.95); g.fillRect(x, (H - h) / 2, 1, h); }
    /* Taktstriche */
    g.fillStyle = 'rgba(255,255,255,.28)'; const bars = sel.dur / barSec(); for (let k = 0; k <= Math.floor(bars + 0.001); k++) g.fillRect(Math.min(W - 1, Math.round(W * k * barSec() / sel.dur)), 0, 1, H);
  }

  /* ---------- Fläche (Stufe 2) ---------- */
  function frow() {   /* die gewählte Spur der Fläche samt Slices (je Spur einmal berechnet) */
    const list = audioTracks(); if (!list.length) return null;
    const t = list.find(x => x.id === st.fsel) || list[0]; st.fsel = t.id;
    return { id: t.id, name: t.name || 'Spur', color: t.color || '', buf: dawState.buffers[t.id], slices: cutsOf(t) };
  }
  /* Tonart-Einrasten: erlaubte Tonhöhen relativ zum Original (0 = Grundton der Tonart) */
  const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], pmaj: [0, 2, 4, 7, 9], pmin: [0, 3, 5, 7, 10] };
  const SCALE_LBL = { auto: 'Auto', dur: 'Dur', moll: 'Moll', penta: 'Penta' };
  const rootOf = () => (st.keyRoot != null ? st.keyRoot : (st.key ? st.key.root : null));
  const modeOf = () => (st.key && st.key.mode) || 'major';
  function scaleKind() { const m = modeOf(); return st.scale === 'dur' ? 'major' : st.scale === 'moll' ? 'minor' : st.scale === 'penta' ? (m === 'minor' ? 'pmin' : 'pmaj') : m; }
  function allowed() { const out = []; [-12, 0, 12].forEach(o => SCALES[scaleKind()].forEach(b => { const v = b + o; if (v >= -SEMI && v <= SEMI && out.indexOf(v) < 0) out.push(v); })); return out.sort((a, b) => a - b); }
  const NOTES = () => (window.Creative && window.Creative.NAMES) || ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  function noteName(n) { const r = rootOf(); return r == null ? '' : NOTES()[(((r + n) % 12) + 12) % 12]; }
  const keyShort = () => { const r = rootOf(); return r == null ? '…' : NOTES()[r] + (modeOf() === 'minor' ? 'm' : ''); };
  function detectKeyNow() {   /* Tonart aus den Spuren ohne Schlagzeug (wie im Kreativ-Bereich) */
    const C = window.Creative; if (!C || !C.detectKey) return null;
    const list = audioTracks(), nd = list.filter(t => !/drum|schlag|perc|beat/i.test(t.name || '')), use = (nd.length ? nd : list).slice(0, 6).map(t => dawState.buffers[t.id]);
    try { const k = C.detectKey(use, { maxSec: 60, startSec: trim() }); return k && !k.error ? k : null; } catch (_) { return null; }
  }
  const semisAt = yf => {
    const v = (0.5 - Math.min(1, Math.max(0, yf))) * 2 * SEMI;
    if (st.tonart) { const a = allowed(); return a.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), a[0]); }
    return st.snap ? Math.round(v) : Math.round(v * 10) / 10;
  };
  function fStop(id, fade) {
    const v = st.fv[id]; if (!v) return; delete st.fv[id];
    try { const now = audioEngine.ctx.currentTime, t = v.t0 && v.t0 + 0.1 > now ? v.t0 + 0.1 : now; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(t > now ? 1 : v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + fade); v.src.stop(t + fade + 0.01); } catch (_) {}
  }
  async function fStart(id, c, semis) {
    const row = frow(), sl = row && row.slices[c]; if (!sl) return null;
    try { if (!audioEngine.ctx || audioEngine.ctx.state !== 'running') await audioEngine.ensureCtx(); } catch (_) { return null; }
    const ctx = audioEngine.ctx, len = sl.end - sl.start, bus = trackOut(row.id), t = startTime(ctx, qOf(false)), rate = rateOf(semis), loop = st.mode !== 'shot';
    fStop(id, 0.012);
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = loop ? loopBuf(ctx, row.buf, sl) : row.buf; src.playbackRate.value = rate;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.004);
    src.connect(g); g.connect(bus);
    const v = { src, g, c, semis, t0: t }; st.fv[id] = v; st.lastHit = t; src.onended = () => { if (st.fv[id] === v) { delete st.fv[id]; paintLatch(); } };
    try {
      if (loop) { src.loop = true; src.start(t, 0); }
      else { const dur = len / rate; g.gain.setValueAtTime(1, t + Math.max(0.005, dur - 0.012)); g.gain.linearRampToValueAtTime(0, t + dur); src.start(t, sl.start, len); }
    } catch (_) { delete st.fv[id]; return null; }
    if (id === 'L') paintLatch();
    return id;
  }
  function fBend(id, semis) {   /* Tonhöhe weich nachführen, während der Finger wischt */
    const v = st.fv[id]; if (!v) return; v.semis = semis;
    try { v.src.playbackRate.setTargetAtTime(rateOf(semis), audioEngine.ctx.currentTime, 0.02); } catch (_) {}
  }
  const fStopAll = () => { Object.keys(st.fv).forEach(k => fStop(k, 0.02)); st.fp = {}; st.fl = null; if (st.root) { st.root.querySelectorAll('.jm-dot[data-p="L"]').forEach(d => d.remove()); paintLatch(); } };

  /* ---------- Bildschirm ---------- */
  const SV = b => '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + b + '</svg>';
  function colorOf(c) { return /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : ''; }
  const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const lblOf = s => (s.bars ? 'ab ' + mmss(s.start) : fmtS(s.end - s.start));   /* Stelle im Song */
  const pct = id => (mixOf(id).m ? 'stumm' : Math.round(volOf(id) * 100) + ' %');
  function faderHtml(id, name) {
    const m = !!mixOf(id).m, v = volOf(id); return '<div class="jm-name' + (m ? ' jm-mute' : '') + '" data-tr="' + esc(id) + '" role="slider" tabindex="0" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="150" aria-valuenow="' + Math.round(v * 100) + '" aria-valuetext="' + pct(id) + '" aria-label="' + esc(name) + ': Lautstärke (ziehen), antippen für Stumm" title="Hoch/runter ziehen: Lautstärke · Antippen: Stumm"><i class="jm-vf" style="transform:scaleY(' + (v / VMAX).toFixed(3) + ')"></i><span>' + esc(name) + '</span><small>' + pct(id) + '</small></div>';
  }
  function paintFader(id) { const e = st.root && [...st.root.querySelectorAll('.jm-name')].find(x => x.dataset.tr === id); if (!e) return; const v = volOf(id); e.classList.toggle('jm-mute', !!mixOf(id).m); e.querySelector('.jm-vf').style.transform = 'scaleY(' + (v / VMAX).toFixed(3) + ')'; e.querySelector('small').textContent = pct(id); e.setAttribute('aria-valuenow', Math.round(v * 100)); e.setAttribute('aria-valuetext', pct(id)); }
  function setVol(id, v) { v = Math.max(0, Math.min(VMAX, v)); if (Math.abs(v - 1) < 0.03) v = 1; setMix(id, { v: Math.round(v * 100) / 100, m: false }); applyMix(id); paintFader(id); tkVol(id); }   /* 100 % rastet ein */
  function setMute(id, m) { setMix(id, { m: !!m }); applyMix(id); paintFader(id); tkVol(id); }

  /* ---------- Pad-Editor ---------- */
  const edRow = () => st.ed && st.rows.findIndex(r => r.id === st.ed.id);
  function edOpen(id, c) { revStopPlay(); st.revOpen = st.setOpen = st.edit = false; pvStop(); st.ed = { id, c }; paint(); }
  function edClose() { pvStop(); st.ed = null; paint(); }
  function edCur() {   /* aktueller Ausschnitt des Pads als {b, n} */
    const r = st.rows[edRow()], sl = r && r.slices[st.ed.c]; if (!sl) return { b: 0, n: typeof st.len === 'number' ? st.len : 1, leer: true };
    return { b: Math.max(0, beatOf(sl)), n: sl.bars || 1, own: !!sl.own, treffer: !sl.bars };
  }
  function relatch(ri, c) { const r = st.rows[ri], l = r && st.lv[r.id]; if (l && l.c === c) { latchToggle(ri, c).then(() => latchToggle(ri, c)); } }   /* läuft der Pad gerade, löst die neue Stelle die alte auf der Eins ab */
  function setPad(id, c, p) {
    const own = Object.assign({}, mixOf(id)[PK()] || {}); if (p) own[c] = { b: Math.round(p.b), n: p.n }; else delete own[c]; setMix(id, { [PK()]: own }); delete st.fcache[id];
    const ri = st.rows.findIndex(r => r.id === id), t = audioTracks().find(x => x.id === id); if (ri >= 0 && t) st.rows[ri].slices = cutsOf(t);
  }
  function edSet(p, live) {   /* p: {b, n}; live = während des Ziehens (Bildschirm nicht neu aufbauen) */
    const ri = edRow(), row = st.rows[ri]; if (!row) return; const beat = barSec() / 4, cur = edCur(), all = Math.floor((row.buf.duration - gridStart() + 0.004) / beat); let n = p.n || cur.n; while (!p.n && n > 0.5 && all < n * 4) n /= 2;   /* kurze Spur: größte passende Länge */
    const max = all - n * 4;
    if (max < 0) { say('Dafür ist die Spur zu kurz.'); return; } const b = Math.max(0, Math.min(max, p.b == null ? cur.b : p.b)); setPad(row.id, st.ed.c, { b, n });
    if (live) edPaint(); else { relatch(ri, st.ed.c); if (st.pv) pvPlay(); paint(); }
  }
  function edPaint() {   /* nur Markierung, Text und den einen Pad auffrischen */
    const ri = edRow(), row = st.rows[ri], sl = row && row.slices[st.ed.c], w = st.root && st.root.querySelector('.jm-ov'); if (!sl || !w) return; const D = row.buf.duration, m = w.querySelector('.jm-ov-m');
    m.style.left = (sl.start / D * 100) + '%'; m.style.width = ((sl.end - sl.start) / D * 100) + '%'; const t = st.root.querySelector('.jm-ed-t'); if (t) t.textContent = edTxt(sl);
    const pad = st.root.querySelector('.jm-pad[data-k="' + ri + ':' + st.ed.c + '"]'); if (pad) { pad.querySelector('path').setAttribute('d', wavePath(row.buf, sl)); pad.querySelector('small').textContent = lblOf(sl); }
  }
  const edTxt = sl => { if (!sl) return 'noch leer'; if (!sl.bars) return 'Treffer ab ' + mmss(sl.start); const b = beatOf(sl) % 4, z = sl.bar + Math.ceil(sl.bars) - 1; return 'Takt ' + sl.bar + (z > sl.bar ? '–' + z : '') + (b ? ' (Schlag ' + (b + 1) + ')' : '') + ' · ab ' + mmss(sl.start); };
  function ovPath(buf) {   /* Übersicht der ganzen Spur, 400 Säulen, je Puffer einmal */
    if (st.ovBuf === buf && st.ovP) return st.ovP; const d = buf.getChannelData(0), W = 400, h = []; let mx = 0.02;
    for (let x = 0; x < W; x++) { const a = Math.floor(d.length * x / W), z = Math.floor(d.length * (x + 1) / W), p = Math.max(1, Math.floor((z - a) / 160)); let m = 0; for (let i = a; i < z; i += p) { const v = Math.abs(d[i]); if (v > m) m = v; } h.push(m); if (m > mx) mx = m; }
    st.ovBuf = buf; return (st.ovP = h.map((v, x) => { const q = Math.max(0.5, v / mx * 23); return 'M' + x + ' ' + (24 - q).toFixed(1) + 'h.8v' + (2 * q).toFixed(1) + 'h-.8z'; }).join(''));
  }
  function edHtml() {
    if (!st.ed) return ''; const ri = edRow(), row = st.rows[ri]; if (!row) return ''; const sl = row.slices[st.ed.c], cur = edCur(), D = row.buf.duration, col = colorOf(row.color), nm = nameMap()[row.id] || row.name;
    const mv = (d, t, l) => '<button type="button" class="jm-chip" data-jm="edmv" data-d="' + d + '" aria-label="' + l + '">' + t + '</button>';
    return '<div class="jm-rev jm-ed" role="group" aria-label="Pad bearbeiten"' + (col ? ' style="--pc:' + esc(col) + '"' : '') + '><div class="jm-rev-h"><b>' + esc(nm) + ' · Pad ' + (st.ed.c + 1) + '</b><span class="jm-st jm-ed-t">' + edTxt(sl) + '</span><i class="jm-sp"></i><button type="button" class="jm-x jm-x-s" data-jm="edx" aria-label="Pad-Editor schließen">' + SV('<path d="M6 6l12 12M18 6L6 18"/>') + '</button></div>' +
      '<div class="jm-ov" aria-label="Stelle im Song: antippen oder ziehen"><svg viewBox="0 0 400 48" preserveAspectRatio="none" aria-hidden="true"><path d="' + ovPath(row.buf) + '" fill="currentColor"/></svg><i class="jm-ov-m" style="left:' + (sl ? sl.start / D * 100 : 0) + '%;width:' + (sl ? (sl.end - sl.start) / D * 100 : 0) + '%"></i></div>' +
      '<div class="jm-ed-r"><div class="jm-set-c">' + mv(-16, '−4 Takte', 'Vier Takte zurück') + mv(-4, '−1 Takt', 'Einen Takt zurück') + mv(-1, '−1 Schlag', 'Einen Schlag zurück') + mv(1, '+1 Schlag', 'Einen Schlag vor') + mv(4, '+1 Takt', 'Einen Takt vor') + mv(16, '+4 Takte', 'Vier Takte vor') + '</div>' +
      '<div class="jm-set-c">' + LENB.map(n => chip('edlen', lenTxt(n), !cur.leer && !cur.treffer && cur.n === n, ' data-n="' + n + '"')).join('') + '</div></div>' +
      '<div class="jm-ed-b"><button type="button" class="jm-chip jm-big" data-jm="edplay" aria-pressed="' + !!st.pv + '"' + (sl ? '' : ' disabled') + '>' + (st.pv ? '■ Stopp' : '▶ Vorhören') + '</button><button type="button" class="jm-chip" data-jm="edall"' + (sl && sl.bars ? '' : ' disabled') + ' title="Pad ' + (st.ed.c + 1) + ' aller Spuren auf dieselbe Stelle im Song legen">Für alle Spuren</button><button type="button" class="jm-chip" data-jm="edauto"' + (cur.own ? '' : ' disabled') + '>Automatisch</button><button type="button" class="jm-chip jm-ok" data-jm="edx">Fertig</button></div></div>';
  }
  /* Vorhören: läuft als Schleife; spielen schon Schleifen, steigt es in Phase dazu ein */
  function pvStop() { const v = st.pv; st.pv = null; if (v) latchFade(v, audNow() + 0.005); }
  async function pvPlay() {
    try { if (!audioEngine.ctx || audioEngine.ctx.state !== 'running') await audioEngine.ensureCtx(); } catch (_) { return; }
    const row = st.ed && st.rows[edRow()], sl = row && row.slices[st.ed.c]; if (!sl) return; const ctx = audioEngine.ctx, sr = ctx.sampleRate, out = trackOut(row.id); pvStop();
    const buf = loopBuf(ctx, row.buf, sl), run = Object.keys(st.lv).length > 0, t = Math.round((ctx.currentTime + 0.012) * sr) / sr, off = run ? (((Math.round((t - st.clock.t0) * sr)) % buf.length) + buf.length) % buf.length / sr : 0, src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf; src.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.004); src.connect(g); g.connect(out); const v = { src, g, t0: t, off, len: buf.length / sr, sl }; st.pv = v; st.lastHit = t; safe(() => src.start(t, off));
  }
  function sceneHtml() {
    const on = teileOn(), sc = on ? scenes() : [], can = parts().length > 1;
    return '<div class="jm-row jm-scn"><button type="button" class="jm-tl" data-jm="teile" aria-pressed="' + on + '"' + (can ? '' : ' data-no="1"') + ' title="Jede Spalte ist ein Teil aus dem Songaufbau, alle Spuren spielen dieselbe Stelle">Song&shy;teile</button>' +
      [0, 1, 2, 3].map(c => { const p = sc[c], col = p ? colorOf(p.color) : ''; return '<button type="button" class="jm-sc" data-jm="scene" data-c="' + c + '"' + (col ? ' style="--pc:' + esc(col) + '"' : '') + (on && !p ? ' disabled' : '') + ' aria-label="Szene ' + (c + 1) + (p ? ': ' + esc(p.name) : '') + ' auf allen Spuren starten"><i>▶</i><span>' + (p ? esc(p.name) : 'Szene ' + (c + 1)) + '</span></button>'; }).join('') + '</div>';
  }
  function scEdHtml() {   /* Szene mit einem anderen Songteil belegen */
    if (st.scEd < 0 || !teileOn()) return ''; const cur = scenes()[st.scEd];
    return '<div class="jm-rev" role="group" aria-label="Szene belegen"><div class="jm-rev-h"><b>Szene ' + (st.scEd + 1) + '</b><span class="jm-st">Welcher Songteil?</span><i class="jm-sp"></i><button type="button" class="jm-x jm-x-s" data-jm="scx" aria-label="Schließen">' + SV('<path d="M6 6l12 12M18 6L6 18"/>') + '</button></div><div class="jm-set-c jm-pts">' +
      parts().map(p => '<button type="button" class="jm-chip" data-jm="scset" data-id="' + esc(p.id) + '" aria-pressed="' + !!(cur && cur.id === p.id) + '"' + (colorOf(p.color) ? ' style="border-color:' + esc(p.color) + '"' : '') + '>' + esc(p.name) + '</button>').join('') + '</div></div>';
  }
  function tkHtml() {   /* fertige Aufnahme */
    const k = st.tk; if (!st.tkOpen || !k || !k.done) return ''; const n = new Set(k.ev.map(e => e.id)).size;
    return '<div class="jm-rev" role="group" aria-label="Aufnahme"><div class="jm-rev-h"><b>● Aufnahme</b><span class="jm-st">' + k.bars + (k.bars === 1 ? ' Takt' : ' Takte') + ' · ' + n + (n === 1 ? ' Spur' : ' Spuren') + (k.sc.length ? ' · ' + k.sc.length + (k.sc.length === 1 ? ' Szene' : ' Szenen') : '') + '</span></div>' +
      '<div class="jm-set-c"><small>„In den Song übernehmen“ baut deinen Song so um, wie du ihn gerade gespielt hast: Audio und MIDI als Clips, die Szenen als Songteile. Deine Dateien bleiben unverändert, das Original lässt sich im Songaufbau jederzeit wiederherstellen.</small></div>' +
      '<div class="jm-rev-b"><button type="button" class="jm-chip jm-big" data-jm="tkno">Verwerfen</button><button type="button" class="jm-chip jm-big jm-ok" data-jm="tkuse">In den Song übernehmen</button></div></div>';
  }
  function padsHtml(n, rows) {
    const nm = nameMap();
    return !n
      ? '<div class="jm-empty"><b>Noch keine Audio-Spur im Projekt.</b><span>Lade Stems oder Audio-Dateien (Menü ☰ → Import) – danach erscheinen hier ihre Takte als Pads.</span></div>'
      : sceneHtml() + '<div class="jm-pads">' + rows.map((r, ri) => {
        const col = colorOf(r.color), sty = col ? ' style="--pc:' + esc(col) + '"' : '';
        return '<div class="jm-row"' + sty + '>' + faderHtml(r.id, nm[r.id] || r.name) +
          [0, 1, 2, 3].map(ci => { const s = r.slices[ci]; return s
            ? '<button type="button" class="jm-pad" data-k="' + ri + ':' + ci + '" data-r="' + ri + '" data-c="' + ci + '" aria-label="' + esc(r.name) + ' Pad ' + (ci + 1) + (s.bars ? ', Takt ' + s.bar + (s.bars > 1 ? ' bis ' + (s.bar + s.bars - 1) : '') : '') + '"><svg class="jm-w" viewBox="0 0 64 24" preserveAspectRatio="none" aria-hidden="true"><path d="' + wavePath(r.buf, s) + '" fill="currentColor"/></svg><i class="jm-pr"></i><b>' + (ci + 1) + (s.own ? '<u aria-label="eigener Pad">●</u>' : '') + '</b><small>' + lblOf(s) + '</small></button>'
            : '<button type="button" class="jm-pad jm-none" data-none="' + ri + ':' + ci + '" aria-label="Freier Pad ' + (ci + 1) + ': Stelle im Song wählen">＋</button>'; }).join('') + '</div>';
      }).join('') + '</div>';
  }
  function flaecheHtml(n) {
    if (!n) return padsHtml(0, []);
    const row = frow(), col = colorOf(row.color), sty = col ? ' style="--pc:' + esc(col) + '"' : '';
    const nm = nameMap();
    const chips = audioTracks().map(t => { const c = colorOf(t.color); return '<button type="button" class="jm-chip jm-trk-c" data-jm="trk" data-id="' + esc(t.id) + '" title="' + esc(t.name || 'Spur') + '" aria-pressed="' + (t.id === row.id) + '"' + (c ? ' style="--pc:' + esc(c) + '"' : '') + '>' + esc(nm[t.id] || t.name || 'Spur') + '</button>'; }).join('');
    const nts = st.tonart ? allowed().map(v => '<i class="jm-nt' + (v % 12 === 0 ? ' jm-nt-r' : '') + '" style="top:' + ((0.5 - v / (2 * SEMI)) * 100).toFixed(3) + '%" data-n="' + esc(noteName(v) || fmtSemi(v)) + '"></i>').join('') : '';
    const cols = [0, 1, 2, 3].map(ci => { const s = row.slices[ci]; return '<div class="jm-col' + (s ? '' : ' jm-none') + '" data-c="' + ci + '">' + (s ? '<b>' + (ci + 1) + '</b><small>' + lblOf(s) + '</small>' : '') + '</div>'; }).join('');
    return '<div class="jm-trk">' + chips + '</div><div class="jm-fl' + (st.tonart ? ' jm-key' : '') + '"' + sty + ' aria-label="Spielfläche ' + esc(row.name) + '">' + cols + nts +
      (st.fv.L && st.fl ? '<div class="jm-dot jm-held" data-p="L" style="left:' + (st.fl.x * 100) + '%;top:' + (st.fl.y * 100) + '%">' + esc((st.tonart && noteName(st.fl.s) ? noteName(st.fl.s) + ' · ' : '') + fmtSemi(st.fl.s)) + '</div>' : '') + '<i class="jm-ax jm-ax-t">+12</i><i class="jm-ax jm-ax-m">0</i><i class="jm-ax jm-ax-b">−12</i></div>';
  }
  const chip = (k, txt, on, attr) => '<button type="button" class="jm-chip" data-jm="' + k + '"' + (attr || '') + ' aria-pressed="' + !!on + '">' + txt + '</button>';
  const HINT = () => (st.edit ? 'Tippe den Pad an, den du bearbeiten willst.' : st.view === 'flaeche'
    ? (st.tonart ? 'Links/rechts: Ausschnitt · hoch/runter: Ton der Tonart (Mitte = Originaltonhöhe). Die Linien zeigen die erlaubten Töne.' : 'Links/rechts: Ausschnitt · hoch/runter: Tonhöhe (±12 Halbtöne).')
    : { dauer: 'Antippen startet eine Schleife, nochmal antippen beendet sie. Weitere Pads steigen auf der nächsten Eins ein. Oben startet die ganze Spalte.', hold: 'Klingt, solange du den Pad drückst.', shot: 'Klingt einmal bis zum Ende.' }[st.mode]);
  const ownCount = () => audioTracks().reduce((n, t) => n + Object.keys(mixOf(t.id)[PK()] || {}).length, 0);
  function setHtml() {   /* Fenster „Einstellungen“: alles, was man nicht ständig braucht */
    if (!st.setOpen) return ''; const fl = st.view === 'flaeche', T = st.tempo, f1 = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
    const line = (t, h) => '<div class="jm-set-l"><span class="jm-set-t">' + t + '</span><div class="jm-set-c">' + h + '</div></div>';
    return '<div class="jm-rev jm-set" role="group" aria-label="Einstellungen"><div class="jm-rev-h"><b>Einstellungen</b><i class="jm-sp"></i><button type="button" class="jm-x jm-x-s" data-jm="set" aria-label="Einstellungen schließen">' + SV('<path d="M6 6l12 12M18 6L6 18"/>') + '</button></div><div class="jm-set-b">' +
      line('Ansicht', chip('view', 'Pads', !fl, ' data-v="pads"') + chip('view', 'Fläche', fl, ' data-v="flaeche"')) +
      line('Pad-Inhalt', ['1', '2', '4', 'hit'].map(k => chip('len', LENS[k], String(st.len) === k, ' data-l="' + k + '"')).join('')) +
      line('Start', ['auto', 'bar', '4', '8', '16', 'off'].map(k => chip('q', QLBL[k], st.q === k, ' data-q="' + k + '"')).join('') + '<small>Automatisch: „Dauer“ auf der Eins, sonst sofort.</small>') +
      (fl ? '' : line('Eigene Pads', chip('edit', 'Pad bearbeiten', st.edit) + (ownCount() ? '<button type="button" class="jm-chip" data-jm="ownx">Alle ' + ownCount() + ' zurücksetzen</button>' : '') + '<small>Oder einen Pad lange drücken (nicht bei „Halten“). Eigene Pads tragen einen Punkt.</small>')) +
      (fl ? line('Tonhöhe', chip('tonart', 'Tonart' + (st.tonart ? ' · ' + esc(keyShort()) : ''), st.tonart) + (st.tonart
        ? chip('root', 'Original: ' + esc(rootOf() == null ? '?' : NOTES()[rootOf()]) + (st.keyRoot == null ? ' (Auto)' : ''), st.rootPick) + '<button type="button" class="jm-chip" data-jm="skala">Skala: ' + SCALE_LBL[st.scale] + (st.scale === 'auto' ? ' (' + (modeOf() === 'minor' ? 'Moll' : 'Dur') + ')' : '') + '</button>'
        : chip('snap', 'Raster', st.snap)) + (st.tonart && st.rootPick ? '<div class="jm-roots">' + NOTES().map((nm, i) => chip('setroot', esc(nm), st.keyRoot === i, ' data-r="' + i + '"')).join('') + chip('setroot', 'Auto', st.keyRoot == null, ' data-r="auto"') + '</div>' : '')) : '') +
      (st.len === 'hit' ? '' : line('Eins verschieben', [0, 1, 2, 3].map(k => chip('shift', k ? '+' + k + (k === 1 ? ' Schlag' : ' Schläge') : 'Erkannt', st.shift === k, ' data-n="' + k + '"')).join('') + '<small>Falls die Schleifen nicht auf der Eins beginnen.</small>')) +
      line('Takt', chip('click', 'Klick', st.click) + '<button type="button" class="jm-chip" data-jm="reload">Neu einlesen</button><small>' + (T ? 'Aus den Spuren gemessen: ' + f1(60 / T.per) + ' BPM (Projekt: ' + Math.round(projBpm()) + ').' + (T.steady ? '' : ' Das Tempo schwankt, darum kommen die Pads vom Anfang des Songs.') : 'Kein klarer Schlag erkannt – es gilt das Projekt-Tempo (' + Math.round(projBpm()) + ' BPM).') + '</small>') + '</div></div>';
  }
  function paint() {
    const el = st.root; if (!el) return;
    const n = audioTracks().length, rows = st.rows, fl = st.view === 'flaeche', sc = el.querySelector('.jm-set-b'), top = sc ? sc.scrollTop : 0;
    const body = st.busy ? '<div class="jm-empty"><b>' + (st.busy === 'song' ? 'Der Song wird gebaut …</b><span>Gleich geht es zurück zu den Spuren.' : st.busy === 'load' ? 'Spuren werden geladen …</b><span>Gleich geht es weiter.' : 'Takte werden gesucht …</b><span>Tempo und Eins kommen aus deinen Spuren.') + '</span></div>' : fl ? flaecheHtml(n) : padsHtml(n, rows);
    el.innerHTML = '<div class="jm-h"><button type="button" class="jm-x" data-jm="close" aria-label="Jam schließen">' + SV('<path d="M15 5l-7 7 7 7"/>') + '</button><b>JAM</b>' +
      '<span class="jm-tp"><span class="jm-st">' + (Math.round(bpm() * 10) / 10).toString().replace('.', ',') + ' BPM</span><span class="jm-bt" aria-hidden="true"><i></i><i></i><i></i><i></i></span></span><i class="jm-sp"></i>' +
      '<div class="jm-seg" role="group" aria-label="Betriebsart">' + Object.keys(MODES).map(k => '<button type="button" data-jm="mode" data-m="' + k + '" aria-pressed="' + (st.mode === k) + '">' + MODES[k] + '</button>').join('') + '</div>' +
      '<button type="button" class="jm-chip jm-stop" data-jm="stopall" aria-label="Alle Schleifen beenden">■<span>Stopp</span></button>' +
      '<button type="button" class="jm-chip jm-rc" data-jm="tk" aria-pressed="' + !!(st.tk && !st.tk.done) + '" aria-label="Jam als Song aufnehmen">●<span class="jm-rct">Aufnehmen</span></button>' +
      '<button type="button" class="jm-chip jm-rv" data-jm="rev" aria-pressed="' + st.revOpen + '" aria-label="Rückblick: das zuletzt Gespielte festhalten"' + (st.rec ? '' : ' disabled') + '>⏪<span>Rückblick</span></button>' +
      '<button type="button" class="jm-x jm-more" data-jm="set" aria-label="Einstellungen" aria-expanded="' + st.setOpen + '">' + SV('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>') + '</button></div>' + body +
      (!fl && !st.busy && n > N ? '<div class="jm-f"><button type="button" class="jm-chip" data-jm="prev"' + (st.page ? '' : ' disabled') + '>‹ Zurück</button><span class="jm-st">Seite ' + (st.page + 1) + ' von ' + pages() + '</span><button type="button" class="jm-chip" data-jm="next"' + (st.page < pages() - 1 ? '' : ' disabled') + '>Weiter ›</button></div>' : '') +
      '<div class="jm-note' + (st.edit ? ' jm-edit' : '') + '">' + HINT() + '</div>' + revHtml() + setHtml() + edHtml() + scEdHtml() + tkHtml();
    if (top) { const b = el.querySelector('.jm-set-b'); if (b) b.scrollTop = top; }
    if (st.revOpen) drawWave();
    paintLatch();
  }
  function revHtml() {
    if (!st.revOpen) return ''; const sel = revSel(), opts = revBarOptions();
    const quiet = !sel || sel.peak < 0.0005;
    return '<div class="jm-rev" role="group" aria-label="Rückblick"><div class="jm-rev-h"><b>⏪ Rückblick</b><span class="jm-st">' + (sel ? sel.dur.toFixed(1).replace('.', ',') + ' s' : '–') + '</span><i class="jm-sp"></i><button type="button" class="jm-chip" data-jm="revagain" title="Jetzt neu erfassen">Neu erfassen</button><button type="button" class="jm-x jm-x-s" data-jm="revx" aria-label="Rückblick schließen">' + SV('<path d="M6 6l12 12M18 6L6 18"/>') + '</button></div>' +
      (quiet ? '<div class="jm-rev-q">Im Ausschnitt ist nichts zu hören. Spiele etwas im Jam und tippe dann „Neu erfassen“.</div>' : '<canvas class="jm-rev-c" width="640" height="88"></canvas>') +
      '<div class="jm-rev-l"><span class="jm-st">Länge</span>' + opts.map(o => '<button type="button" class="jm-chip" data-jm="revbars" data-b="' + o.b + '" aria-pressed="' + (st.revBars === o.b) + '"' + (o.ok ? '' : ' disabled') + '>' + o.b + (o.b === 1 ? ' Takt' : ' Takte') + '</button>').join('') + '</div>' +
      '<div class="jm-rev-l"><button type="button" class="jm-chip" data-jm="revrot" aria-pressed="' + st.revRot + '" title="Der Ausschnitt beginnt auf der Eins (bei Schleifen) bzw. am ersten Ton">' + (sel && (sel.eins || (st.clock && st.clock.loop)) ? 'Auf der Eins' : 'Auf ersten Ton') + '</button></div>' +
      '<div class="jm-rev-b"><button type="button" class="jm-chip jm-big" data-jm="revplay"' + (quiet ? ' disabled' : '') + ' aria-pressed="' + !!st.revVoice + '">' + (st.revVoice ? '■ Stopp' : '▶ Anhören (Schleife)') + '</button><button type="button" class="jm-chip jm-big" data-jm="revnew"' + (quiet ? ' disabled' : '') + '>＋ In DAW-Spur</button></div></div>';
  }
  /* entladene Spuren holen, solange „wird geladen“ zeigen, danach weiter (höchstens ein Versuch) */
  let waits = 0;
  async function withTracks(then) {
    const r = st.root, ids = missing(); if (!r || waits > 1) { waits = 0; if (r) { st.busy = false; paint(); say('Die Spuren ließen sich nicht laden.'); } return; } waits++;
    st.busy = 'load'; paint(); let ok = true; if (ids.length && window.Saver && Saver.ensure) try { ok = await Saver.ensure(ids); } catch (_) { ok = false; }
    if (st.root !== r) { waits = 0; return; } st.busy = false; if (ok) { then(); waits = 0; } else { waits = 0; paint(); }
  }
  function open() {
    if (!st.on || st.root) return; safe(() => { const m = $('file-menu'); if (m) m.hidden = true; });
    st.page = 0; st.key = null; st.setOpen = false; st.rows = []; st.busy = audioTracks().length > 0 && (tempoKey() !== st.tkey || missing().length > 0);
    const r = document.createElement('div'); r.id = 'jm-root'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Jam'); document.body.appendChild(r); st.root = r;
    r.addEventListener('click', e => {
      const b = e.target.closest('[data-jm]'); if (b) act(b);
    });
    /* Szene lange drücken: Songteil wählen */
    let hold = 0, held = false; const hEnd = () => clearTimeout(hold);
    r.addEventListener('pointerdown', e => { const b = e.target.closest('.jm-sc'); held = false; hEnd(); if (!b || !teileOn()) return; hold = setTimeout(() => { held = true; if (navigator.vibrate) safe(() => navigator.vibrate(15)); st.setOpen = false; st.revOpen = false; st.ed = null; st.scEd = +b.dataset.c; paint(); }, 480); });
    ['pointerup', 'pointercancel'].forEach(n => r.addEventListener(n, hEnd));
    /* Alles, was Spuren neu liest, wartet auf entladene Spuren und macht dann genau dort weiter */
    const READS = /^(prev|next|scene|teile|scset|tkuse|ownx|edall|edmv|edlen|edauto|len|shift|reload|view|tonart|trk|revnew)$/;
    const act = b => {
      const k = b.dataset.jm; if (st.busy && READS.test(k)) return;
      if (READS.test(k) && missing().length) { withTracks(() => act(b)); return; }
      if (k === 'close') leave(); else if (k === 'mode') { if (MODES[b.dataset.m] && st.mode !== b.dataset.m) { fStopAll(); st.mode = b.dataset.m; savePrefs(); paint(); } }
      else if (k === 'set') { st.setOpen = !st.setOpen; st.edit = false; if (st.setOpen) { pvStop(); st.ed = null; if (st.revOpen) { revStopPlay(); st.revOpen = false; } } paint(); }
      else if (k === 'edit') { st.edit = !st.edit; st.setOpen = false; paint(); }
      else if (k === 'ownx') { audioTracks().forEach(t => { if (mixOf(t.id)[PK()]) setMix(t.id, { [PK()]: {} }); }); st.fcache = {}; build(); paint(); say('Alle Pads stehen wieder auf Automatik.'); }
      else if (k === 'scene') { if (held) { held = false; return; } launchScene(+b.dataset.c); }
      else if (k === 'teile') { if (b.dataset.no) { say('Lass erst im Songaufbau (☰) den Aufbau erkennen, dann werden die Teile zu Szenen.'); return; } st.teile = !st.teile; st.fcache = {}; st.scEd = -1; savePrefs(); build(); paint(); if (teileOn()) say('Jede Spalte ist jetzt ein Songteil. Szene lange drücken: anderen Teil wählen.'); }
      else if (k === 'scx') { st.scEd = -1; paint(); }
      else if (k === 'scset') { const s = scenes().map(p => (p ? p.id : null)); s[st.scEd] = b.dataset.id; dawState.jam = { s }; st.scEd = -1; st.fcache = {}; build(); paint(); }
      else if (k === 'tk') { if (st.tk && !st.tk.done) { tkStop(); paint(); } else { st.tkOpen = false; tkStart(); paint(); } }
      else if (k === 'tkno') { st.tk = null; st.tkOpen = false; paint(); }
      else if (k === 'tkuse') tkUse();
      else if (k === 'edx') edClose();
      else if (k === 'edmv') { const c = edCur(); edSet({ b: c.b + (+b.dataset.d), n: c.n }); }
      else if (k === 'edlen') edSet({ n: +b.dataset.n });
      else if (k === 'edplay') { if (st.pv) { pvStop(); paint(); } else pvPlay().then(paint); }
      else if (k === 'edauto') { const ri = edRow(); setPad(st.ed.id, st.ed.c, null); if (st.rows[ri].slices[st.ed.c]) { relatch(ri, st.ed.c); if (st.pv) pvPlay(); } else pvStop(); paint(); }
      else if (k === 'edall') { const c = edCur(), col = st.ed.c; let n = 0; audioTracks().forEach(t => { const buf = dawState.buffers[t.id]; if (Math.floor((buf.duration - gridStart() + 0.004) / (barSec() / 4)) - c.n * 4 >= c.b) { setPad(t.id, col, c); n++; } }); st.rows.forEach((r, ri) => relatch(ri, col)); paint(); say('Pad ' + (col + 1) + ' liegt jetzt bei ' + n + ' Spuren auf derselben Stelle.'); }
      else if (k === 'len') { const v = b.dataset.l === 'hit' ? 'hit' : +b.dataset.l; if (v !== st.len) { stopAll(); fStopAll(); st.len = v; st.fcache = {}; savePrefs(); build(); paint(); } }
      else if (k === 'shift') { const v = +b.dataset.n || 0; if (v !== st.shift) { stopAll(); latchStopAll(); fStopAll(); st.shift = v; st.fcache = {}; build(); paint(); } }
      else if (k === 'stopall') { latchStopAll(); }
      else if (k === 'reload') { stopAll(); latchStopAll(); fStopAll(); st.fcache = {}; st.key = null; st.tkey = ''; st.rows = []; st.busy = true; paint(); setTimeout(() => { if (st.root !== r) return; safe(build); st.busy = false; paint(); say('Spuren neu eingelesen.'); }, 60);
        if (st.tonart && st.view === 'flaeche') setTimeout(() => { if (!st.root || !st.tonart) return; st.key = detectKeyNow(); paint(); }, 40); }
      else if (k === 'view') { const v = b.dataset.v === 'flaeche' ? 'flaeche' : 'pads'; if (v !== st.view) { stopAll(); fStopAll(); st.edit = false; st.view = v; st.setOpen = v === 'flaeche' && st.setOpen; savePrefs(); paint(); } }
      else if (k === 'snap') { st.snap = !st.snap; paint(); }
      else if (k === 'tonart') {
        fStopAll(); st.tonart = !st.tonart; paint();
        if (st.tonart && !st.key) setTimeout(() => { if (!st.root || !st.tonart) return; st.key = detectKeyNow(); if (!st.key) say('Tonart nicht erkannt – es gilt Dur ab dem Grundton.'); paint(); }, 40);
      }
      else if (k === 'root') { st.rootPick = !st.rootPick; paint(); }
      else if (k === 'setroot') { st.keyRoot = b.dataset.r === 'auto' ? null : +b.dataset.r; st.rootPick = false; fStopAll(); paint(); }
      else if (k === 'rev') {
        st.setOpen = st.edit = false; pvStop(); st.ed = null; if (st.revOpen) { revStopPlay(); st.revOpen = false; } else {
          capture(); st.revOpen = true; const ok = revBarOptions().filter(o => o.ok && o.b <= st.revBars).pop(); st.revBars = ok ? ok.b : 1;
        } paint();
      }
      else if (k === 'revx') { revStopPlay(); st.revOpen = false; paint(); }
      else if (k === 'revagain') { revStopPlay(); capture(); paint(); }
      else if (k === 'revbars') { revStopPlay(); st.revBars = +b.dataset.b || 4; paint(); }
      else if (k === 'revrot') { revStopPlay(); st.revRot = !st.revRot; paint(); }
      else if (k === 'q') { if (b.dataset.q in QLBL) { st.q = b.dataset.q; savePrefs(); paint(); } }
      else if (k === 'click') { st.click = !st.click; if (st.click && st.clock && audioEngine.ctx) st.nextBeat = Math.ceil((audioEngine.ctx.currentTime - st.clock.t0) / beatSec()); paint(); }
      else if (k === 'revplay') revPlay();
      else if (k === 'revnew') revToTrack();
      else if (k === 'skala') { fStopAll(); st.scale = { auto: 'dur', dur: 'moll', moll: 'penta', penta: 'auto' }[st.scale] || 'auto'; paint(); }
      else if (k === 'trk') { fStopAll(); st.fsel = b.dataset.id; paint(); }
      else if ((k === 'prev' && st.page > 0) || (k === 'next' && st.page < pages() - 1)) { stopAll(); pvStop(); st.ed = null; const p0 = st.page; st.page += k === 'next' ? 1 : -1; try { build(); } catch (_) { st.page = p0; withTracks(() => act(b)); return; } paint(); }
    };
    const fpos = (e, fl) => { const q = fl.getBoundingClientRect(), xf = (e.clientX - q.left) / Math.max(1, q.width), yf = (e.clientY - q.top) / Math.max(1, q.height); return { c: Math.min(3, Math.max(0, Math.floor(xf * 4))), s: semisAt(yf), x: Math.min(1, Math.max(0, xf)), y: Math.min(1, Math.max(0, yf)) }; };
    const fMark = (id, p, on) => {   /* Marke unter dem Finger und leuchtende Spalte */
      const fl = r.querySelector('.jm-fl'); if (!fl) return; let d = fl.querySelector('.jm-dot[data-p="' + id + '"]');
      if (on === 'keep') { /* Dauer: Marke bleibt, solange die Schleife läuft */ } else if (!on) { if (d) d.remove(); } else {
        if (!d) { d = document.createElement('div'); d.className = 'jm-dot'; d.dataset.p = id; fl.appendChild(d); }
        d.style.left = (p.x * 100) + '%'; d.style.top = (p.y * 100) + '%'; d.textContent = (st.tonart && noteName(p.s) ? noteName(p.s) + ' · ' : '') + fmtSemi(p.s);
      }
      fl.querySelectorAll('.jm-col').forEach(c => c.classList.toggle('jm-lit', Object.keys(st.fp).some(k => st.fp[k].c === +c.dataset.c) || (!!st.fv.L && st.fv.L.c === +c.dataset.c)));
    };
    const fd = {}; let ov = null, lp = null;   /* Regler je Finger · Ziehen in der Übersicht · langes Drücken */
    const lpEnd = () => { if (lp) { clearTimeout(lp.t); lp = null; } };
    const ovSet = (e, live) => { const w = r.querySelector('.jm-ov'), row = st.rows[edRow()]; if (!w || !row) return; const q = w.getBoundingClientRect(), t = Math.min(1, Math.max(0, (e.clientX - q.left) / Math.max(1, q.width))) * row.buf.duration, c = edCur(), bar = barSec(); edSet({ b: Math.max(0, Math.round((t - gridStart()) / bar - c.n / 2)) * 4, n: c.n }, live); };
    async function undoTap(ri, c0) {   /* langes Drücken: Wirkung des Antippens zurücknehmen – es soll nur der Editor aufgehen */
      const id = st.rows[ri].id, l = st.lv[id], cur = l ? l.c : null; if (cur === c0) return;
      if (c0 == null) { delete st.lv[id]; if (l.t0 > audNow() + 0.02) safe(() => { l.g.gain.cancelScheduledValues(0); l.g.gain.value = 0; l.src.stop(); }); else latchFade(l, audNow() + 0.005); paintLatch(); } else await latchToggle(ri, c0);
    }
    r.addEventListener('pointerdown', e => {
      const nm = e.target.closest('.jm-name'); if (nm) { e.preventDefault(); try { nm.setPointerCapture(e.pointerId); } catch (_) {} fd[e.pointerId] = { id: nm.dataset.tr, y: e.clientY, x: e.clientX, v: volOf(nm.dataset.tr), h: Math.max(90, nm.getBoundingClientRect().height), drag: false }; return; }
      const w = e.target.closest('.jm-ov'); if (w) { e.preventDefault(); try { w.setPointerCapture(e.pointerId); } catch (_) {} ov = e.pointerId; ovSet(e, true); return; }
      const free = e.target.closest('.jm-pad[data-none]'); if (free) { e.preventDefault(); const p = free.dataset.none.split(':'), row = st.rows[+p[0]]; edOpen(row.id, +p[1]); edSet({ b: 0 }); return; }
      const fl = e.target.closest('.jm-fl');
      if (fl) {
        e.preventDefault(); try { fl.setPointerCapture(e.pointerId); } catch (_) {}
        const id = 'p' + e.pointerId, p = fpos(e, fl), dauer = st.mode === 'dauer'; if (!st.fv[id] && Object.keys(st.fp).length >= 3) return;   /* höchstens drei Finger */
        if (dauer && Object.keys(st.fp).length) return;   /* Dauer: ein Finger steuert die eine Schleife */
        const vid = dauer ? 'L' : id; st.fp[id] = { c: p.c, s: p.s, vid }; fMark(vid, p, true); fStart(vid, p.c, p.s).then(() => paintLatch()); if (dauer) st.fl = { x: p.x, y: p.y, s: p.s }; return;
      }
      const b = e.target.closest('.jm-pad[data-k]'); if (!b) return; e.preventDefault(); const ri = +b.dataset.r, ci = +b.dataset.c, rid = st.rows[ri].id;
      if (st.edit) { edOpen(rid, ci); return; }
      try { b.setPointerCapture(e.pointerId); } catch (_) {}
      lpEnd(); if (st.mode !== 'hold') { const l0 = st.lv[rid], c0 = l0 ? l0.c : null, mode = st.mode; lp = { id: e.pointerId, x: e.clientX, y: e.clientY, t: setTimeout(async () => { lp = null; delete st.ptr[e.pointerId]; if (!st.root || st.rows[ri] == null || st.rows[ri].id !== rid) return; if (mode === 'dauer') await undoTap(ri, c0); else stopVoice(b.dataset.k, 0.03); safe(() => navigator.vibrate && navigator.vibrate(15)); edOpen(rid, ci); }, 550) }; }
      st.ptr[e.pointerId] = b.dataset.k; b.classList.add('jm-down'); if (st.mode === 'dauer') latchToggle(+b.dataset.r, +b.dataset.c); else hit(+b.dataset.r, +b.dataset.c);
    });
    r.addEventListener('pointermove', e => {
      const q = fd[e.pointerId]; if (q) { const d = q.y - e.clientY; if (!q.drag && Math.hypot(d, e.clientX - q.x) > 7) { q.drag = true; q.y = e.clientY; return; } if (q.drag) setVol(q.id, q.v + (q.y - e.clientY) / q.h * VMAX); return; }
      if (ov === e.pointerId) { ovSet(e, true); return; }
      if (lp && lp.id === e.pointerId && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 12) lpEnd();
      const id = 'p' + e.pointerId, f = st.fp[id]; if (!f) return; const fl = r.querySelector('.jm-fl'); if (!fl) return; const p = fpos(e, fl);
      if (p.c !== f.c) { f.c = p.c; f.s = p.s; fStart(f.vid, p.c, p.s); } else if (p.s !== f.s) { f.s = p.s; fBend(f.vid, p.s); }
      fMark(f.vid, p, true); if (f.vid === 'L') st.fl = { x: p.x, y: p.y, s: p.s };
    });
    const fUp = e => { const id = 'p' + e.pointerId, f = st.fp[id]; if (!f) return; delete st.fp[id]; if (f.vid === 'L') { fMark('L', null, 'keep'); return; } fMark(f.vid, null, false); if (st.mode === 'hold') fStop(f.vid, 0.05); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => r.addEventListener(n, fUp));
    const ctlUp = e => {
      const q = fd[e.pointerId]; if (q) { delete fd[e.pointerId]; if (!q.drag && e.type === 'pointerup') setMute(q.id, !mixOf(q.id).m); }
      if (ov === e.pointerId) { ov = null; if (st.ed) edSet({}); }
      if (lp && lp.id === e.pointerId) lpEnd();
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => r.addEventListener(n, ctlUp));
    r.addEventListener('keydown', e => { const nm = e.target.closest && e.target.closest('.jm-name'); if (!nm) return; const id = nm.dataset.tr, d = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05 }[e.key]; if (d) { e.preventDefault(); let v = volOf(id) + d; if (Math.abs(v - 1) < 0.03) v = 1; setMix(id, { v: Math.max(0, Math.min(VMAX, Math.round(v * 100) / 100)), m: false }); applyMix(id); paintFader(id); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMute(id, !mixOf(id).m); } });
    const up = e => { const k = st.ptr[e.pointerId]; if (k == null) return; delete st.ptr[e.pointerId]; const b = r.querySelector('.jm-pad[data-k="' + k + '"]'); if (b) b.classList.remove('jm-down'); if (st.mode === 'hold') stopVoice(k, 0.04); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => r.addEventListener(n, up));
    r.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('keydown', onKey, true); if (!st.busy) build(); paint();
    if (st.busy) setTimeout(async () => { const m = missing(); if (m.length && window.Saver && Saver.ensure) await Saver.ensure(m); if (st.root !== r) return; safe(build); st.busy = false; paint(); }, 60);   /* erst den Bildschirm zeigen, dann rechnen */
    st.tick = setInterval(tick, 40);
    Promise.resolve().then(() => audioEngine.ensureCtx && audioEngine.ensureCtx()).then(() => { if (st.root) { jamBus(); paint(); } }).catch(() => {});   /* ab jetzt hört der Rückblick-Ringpuffer mit */
  }
  const onKey = e => { if (e.key === 'Escape' && st.root) { e.stopPropagation(); if (st.setOpen || st.revOpen || st.ed || st.edit || st.scEd >= 0) { st.scEd = -1; revStopPlay(); pvStop(); st.setOpen = st.revOpen = st.edit = false; st.ed = null; paint(); } else leave(); } };   /* erst das Fenster, dann den Jam schließen */
  /* laufende Aufnahme nicht stillschweigend verwerfen: erst fragen, was damit passieren soll */
  function leave() { if (st.tk && !st.tk.done && st.tk.ev.length) { latchStopAll(); stopAll(); tkStop(); paint(); } else close(); }
  function close() { if (!st.root) return; clearInterval(st.tick); st.tick = null; pvStop(); st.ed = null; st.edit = false; stopAll(); latchStopAll(); fStopAll(); revStopPlay(); st.revOpen = st.setOpen = false; st.scEd = -1; st.scene = -1; st.tk = null; st.tkOpen = false; recStop(); st.cap = null; st.clock = null; st.tail = {}; st.tg = {}; st.bus = null; st.ovBuf = st.ovP = null; st.lastEnd = null; st.lastHit = 0; st.ptr = {}; document.removeEventListener('keydown', onKey, true); try { st.root.remove(); } catch (_) {} st.root = null; }

  /* ---------- Menüpunkt (nur wenn das Labor „jam“ an ist) ---------- */
  function addMenu(tries) {
    if (!st.on || $('btn-jam')) return; const menu = $('file-menu');
    if (!menu) { if (tries > 0) setTimeout(() => addMenu(tries - 1), 250); return; }
    const b = document.createElement('button'); b.type = 'button'; b.id = 'btn-jam'; b.className = 'fm-item'; b.setAttribute('role', 'menuitem'); b.textContent = '🎹 Jam';
    const ref = $('btn-settings'); if (ref && ref.parentNode === menu) menu.insertBefore(b, ref); else menu.appendChild(b); b.addEventListener('click', open);
  }
  function setOn(on) {
    on = !!on; if (on === st.on) return; st.on = on;
    if (on) addMenu(40); else { close(); const b = $('btn-jam'); if (b) b.remove(); }
  }
  Labor.register({ id: 'jam', title: 'Jam: Pads aus deinen Spuren', status: 'beta',
    desc: 'Im Menü (☰) erscheint „🎹 Jam“. Jede Audio-Spur deines Songs wird zu einer Reihe mit vier Pads, jeder Pad ist ein Ausschnitt aus ganzen Takten (1, 2 oder 4). „Dauer“: Antippen startet eine Schleife, weitere Pads steigen auf der nächsten Eins ein und bleiben im Takt; nochmal antippen beendet sie. „Halten“ spielt nur, solange du drückst, „Einmal“ bis zum Ende. Wellenform und Balken zeigen, was gerade läuft. Der Spurname ist zugleich Lautstärke-Regler (ziehen) und Stumm-Taste (antippen). Lange auf einen Pad drücken, um die Stelle im Song selbst zu wählen. Unter „Einstellungen“ (Regler oben rechts): Pad-Inhalt (auch kurze „Treffer“ zum Trommeln), Startraster, Klick, Eins verschieben und die Ansicht „Fläche“ – links/rechts der Ausschnitt, hoch/runter die Tonhöhe, auf Wunsch in der Tonart des Songs. „⏪ Rückblick“ hält das zuletzt Gespielte nachträglich fest (1–8 Takte): anhören oder als neue Spur in die DAW legen. Die Knöpfe über den Pads starten eine ganze Spalte auf allen Spuren; mit „Songteile“ sind das Strophe, Refrain und Co. „●“ nimmt den Jam auf und baut daraus auf Wunsch deinen Song neu. Nur Rückblick und Aufnahme ändern dein Projekt.',
    onChange: setOn });
  window.Jam = { scenes: () => ({ on: teileOn(), list: scenes(), parts: parts() }), launchScene, take: () => st.tk, measure: l => measure(l), open, close, state: () => ({ on: st.on, open: !!st.root, mode: st.mode, view: st.view, fsel: st.fsel, snap: st.snap, tonart: st.tonart, scale: st.scale, keyRoot: st.keyRoot, rec: st.rec ? { on: true, sec: st.rec.filled / st.rec.sr } : null, len: st.len, shift: st.shift, setOpen: st.setOpen, busy: st.busy, tempo: st.tempo, clockLoop: !!(st.clock && st.clock.loop), tails: Object.keys(st.tail), latched: Object.keys(st.lv).map(k => ({ id: k, c: st.lv[k].c, t0: st.lv[k].t0, off: st.lv[k].off, len: st.lv[k].len })), fl: st.fl, q: st.q, click: st.click, clockT0: st.clock ? st.clock.t0 : null, beat: beatSec(), revRot: st.revRot, vt0: Object.keys(st.voices).map(k => st.voices[k].t0), revOpen: st.revOpen, revBars: st.revBars, revPlaying: !!st.revVoice, cap: st.cap ? st.cap.duration : 0, key: st.key ? { root: st.key.root, mode: st.key.mode, short: st.key.short } : null, allowed: allowed(), fvoices: Object.keys(st.fv).map(k => ({ id: k, t0: st.fv[k].t0, c: st.fv[k].c, semis: st.fv[k].semis, rate: st.fv[k].src.playbackRate.value, loop: !!st.fv[k].src.loop })), page: st.page, pages: pages(), voices: Object.keys(st.voices), rows: st.rows.map(r => ({ id: r.id, name: r.name, slices: r.slices.map(s => s && ({ start: s.start, end: s.end, bar: s.bar, bars: s.bars, own: !!s.own })) })), ed: st.ed && Object.assign({}, st.ed), edit: st.edit, pv: st.pv ? { t0: st.pv.t0, off: st.pv.off, len: st.pv.len } : null, mix: JSON.parse(JSON.stringify(st.mix)), gains: Object.keys(st.tg).map(k => ({ id: k, g: st.tg[k].gain.value })) }), _capture: capture, _revSel: raw => { const x = revSel(); if (!x) return null; const d = x.buf.getChannelData(0), m = Math.round(0.05 * x.sr); let h = 0; for (let i = 0; i < m && i < x.n; i++) h = Math.max(h, Math.abs(d[i])); return { n: x.n, peak: x.peak, dur: x.dur, rot: x.rot, eins: x.eins, bars: x.bars, head: h, data: raw ? Array.from(d) : null }; }, _loop: (r, c) => { const b = loopBuf(audioEngine.ctx, st.rows[r].buf, st.rows[r].slices[c]); return Array.from(b.getChannelData(0)); }, _latch: latchToggle, _stopall: latchStopAll, _setKey: k => { st.key = k; if (st.root) paint(); }, _hit: hit, _fstart: fStart, _fbend: fBend, _fstop: fStop };
})();
