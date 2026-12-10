/* ===== Sunshine@R · DJ-light (Labor-Idee „dj-light“) – zwei Decks, Überblendregler, Tempo (±8 %), BPM, Sync, Nudge, Marker und Automix =====
   Im Player erscheint neben „Anzeige“ der Knopf „DJ“. Er öffnet einen Vollbild-Bildschirm mit Deck A und Deck B: je einen Titel aus der Player-Liste laden,
   starten, pausieren, zum Anfang springen, in der Wellenform spulen. Der Überblendregler wechselt gleichleistig von A nach B.
   Beide Decks laufen über den Klang-Graph des Players (Equalizer + Schutz-Limiter wirken auf den ganzen Mix).
   Tempo-Schieber ±8 % (Tonhöhe bleibt), BPM-Anzeige je Deck (aus einem Ausschnitt geschätzt) und Sync (gleicht das Tempo an und legt, wenn das andere Deck läuft, auch den Takt-Anfang auf dessen Schlag; ×1/×2/÷2 korrigiert eine um die Hälfte oder das Doppelte danebenliegende BPM).
   Nudge: die Tasten „−/+“ halten = kurz etwas langsamer/schneller (zum Anlegen auf den Schlag). Marker: dieselben Flaggen wie in der Wellenform-Leiste des Players (gleicher Speicher),
   hier als Sprungpunkte (setzen, vorige/nächste Marke). Pult-Optik (eigene Labor-Idee „dj-pult“): im Querformat zwei runde Platten links/rechts mit dem Mischpult in der Mitte (Pegelanzeigen, Überblendregler); Platte antippen = Start/Pause, seitlich ziehen = Nudge; senkrechter Tempo-Schieber, Kanal-Lautstärke, Klang-Knöpfe (Höhen/Mitte/Bass, je Deck eigene Filter in sound.js), Gain, Loop (2/4/6/8/16 Schläge) und Cue je Deck – Lautstärke, Klang und Gain nur in dieser Ansicht wirksam.
   Automix: ist es an, blendet ein Deck kurz vor dem Ende selbst zum anderen über (Tempo wird – wenn möglich – angeglichen) und lädt den nächsten Titel der Player-Liste.
   Schließen pausiert beide Decks (die geladenen Titel bleiben). Aus = genau wie ohne Labor (kein Knopf). */
(function () {
  'use strict';
  const AXS = 8, ND = 0.04, st = { on: false, root: null, d: [null, null], fade: 0, tick: null, pick: null, auto: false, ax: null, axT: null, axSec: AXS, lt: null, big: false, sl: 0 };
  const esc = SunUtil.esc, say = SunUtil.say;
  const P = () => window.Player || null, S = () => window.PlSound || null;
  const fmt = s => isFinite(s) && s >= 0 ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '–:––';
  const mkDeck = () => ({ el: new Audio(), url: null, id: null, title: '', sub: '', dur: NaN, peaks: null, pv: 1, bpm: 0, bpm0: 0, oct: 1, per: 0, g: null, lock: false, bpmBusy: false, tempo: 0, vol: 1000, eq: [0, 0, 0, 0], loop: false, lb: 4, ls: 0, le: 0, cue: null, nudge: 0, key: null, mk: '', loading: false, sig: '', drag: false, att: false });
  const SV = (b, w) => '<svg viewBox="0 0 24 24" width="' + (w || 18) + '" height="' + (w || 18) + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + b + '</svg>';
  const CH = dir => SV(dir < 0 ? '<path d="M12 6l-6 6 6 6"/><path d="M19 6l-6 6 6 6"/>' : '<path d="M12 6l6 6-6 6"/><path d="M5 6l6 6-6 6"/>');
  const FLG = dir => dir ? SV(dir < 0 ? '<path d="M15 6l-6 6 6 6"/>' : '<path d="M9 6l6 6-6 6"/>', 16) : SV('<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>', 16);
  const gains = x => [Math.cos(x * Math.PI / 2), Math.sin(x * Math.PI / 2)];   /* gleichleistig: in der Mitte je ≈ 0,71 (−3 dB) */

  const rateOf = d => 1 + d.tempo / 1000;
  function applyTempo(d) { const r = rateOf(d) * (1 + ND * (d.nudge || 0)); try { d.el.defaultPlaybackRate = r; d.el.playbackRate = r; d.el.preservesPitch = true; d.el.webkitPreservesPitch = true; } catch (_) {} }
  const pct = t => (t > 0 ? '+' : t < 0 ? '−' : '±') + (Math.abs(t) / 10).toFixed(1).replace('.', ',') + ' %';
  function setTempo(i, t) { const d = st.d[i]; if (!d) return; d.tempo = Math.max(-80, Math.min(80, Math.round(t))); applyTempo(d); paint(); }
  /* Schlagraster: Periode (Sekunden je Schlag im Titel) und ein Bezugsschlag g; bei „×2“ gilt das dichtere Raster (jeder halbe Schlag), bei „÷2“ bleibt das erkannte */
  const gridPer = d => d.per / (d.oct === 2 ? 2 : 1);
  const hasGrid = d => d.per > 0 && d.g != null && isFinite(d.g);
  const mod = (a, m) => ((a % m) + m) % m;
  function phaseDelta(i) {   /* um wie viele Titel-Sekunden Deck i verschoben werden muss, damit seine Schläge auf denen des anderen liegen (kleinster Weg, höchstens ein halber Schlag) */
    const d = st.d[i], o = st.d[1 - i]; if (!d || !o || !hasGrid(d) || !hasGrid(o)) return null;
    const Pd = gridPer(d), Po = gridPer(o), rd = d.el.playbackRate || 1, ro = o.el.playbackRate || 1;
    const ageO = mod(o.el.currentTime - o.g, Po) / ro, ageT = mod(ageO, Pd / rd) * rd;   /* Sekunden seit dem letzten Schlag von A (echte Zeit) → beim Deck B in Titel-Sekunden */
    let dl = ageT - mod((d.el.currentTime || 0) - d.g, Pd); if (dl > Pd / 2) dl -= Pd; if (dl < -Pd / 2) dl += Pd; return { dl, Pd, rd };
  }
  function phase(i, quiet) {   /* Takt-Anfang: dieses Deck um höchstens einen halben Schlag verschieben, sodass seine Schläge auf denen des anderen (laufenden) Decks liegen */
    const d = st.d[i], o = st.d[1 - i], say = quiet ? () => {} : SunUtil.say; if (!d || !o || !d.id || !o.id) return false;
    if (o.el.paused || o.el.ended) return false;
    if (!hasGrid(d) || !hasGrid(o)) { say('Deck ' + 'AB'[i] + ': Takt-Anfang nicht erkannt (Tempo gleich) – mit Nudge auf den Schlag legen.', 'warn'); return false; }
    const r = phaseDelta(i), t = d.el.currentTime || 0;
    const to = Math.max(0, Math.min(isFinite(d.dur) && d.dur > 0 ? d.dur - 0.05 : 1e9, t + r.dl + st.sl * r.rd)); try { d.el.currentTime = to; } catch (_) {} d.sig = '';   /* st.sl: gelernte Haltezeit eines Sprungs (das Deck steht kurz, während es springt) */
    clearTimeout(d.fixT); d.fixT = setTimeout(() => phaseFix(i), 380);
    if (!quiet) say('Deck ' + 'AB'[i] + ' liegt auf dem Schlag von ' + 'AB'[1 - i] + ' (' + (Math.abs(r.dl) * 1000).toFixed(0) + ' ms verschoben).'); return true;
  }
  function phaseFix(i) {   /* Nachmessen nach dem Sprung: Rest-Versatz lernen (Haltezeit) und einmal nachkorrigieren */
    const d = st.d[i], o = st.d[1 - i]; if (!d || !o || d.el.paused || o.el.paused || d.fixN > 0) return; const r = phaseDelta(i); if (!r || Math.abs(r.dl) > r.Pd / 4) return;
    if (Math.abs(r.dl) > 0.03) { st.sl = Math.max(0, Math.min(0.15, st.sl + 0.7 * r.dl / r.rd)); d.fixN = 1; phase(i, true); setTimeout(() => { d.fixN = 0; }, 600); }   /* unter 30 ms liegt im Messrauschen der Abspielposition: dann nichts anfassen */
  }
  function sync(i, quiet) {   /* Tempo dieses Decks an das andere angleichen (Oktavfehler der Erkennung werden abgefangen); läuft das andere Deck, wird auch der Takt-Anfang auf dessen Schlag gelegt */
    const d = st.d[i], o = st.d[1 - i], say = quiet ? () => {} : SunUtil.say; if (!d || !o) return false;
    if (!d.id || !o.id) { say('Sync: erst auf beiden Decks einen Titel laden.', 'warn'); return false; }
    if (!d.bpm || !o.bpm) { say(d.bpmBusy || o.bpmBusy ? 'Sync: die BPM werden noch erkannt …' : 'Sync: bei einem der Titel wurde kein klarer Takt erkannt.', 'warn'); return false; }
    const target = o.bpm * rateOf(o), c = [d.bpm, d.bpm * 2, d.bpm / 2].reduce((a, v) => Math.abs(Math.log(target / v)) < Math.abs(Math.log(target / a)) ? v : a), r = target / c;
    if (Math.abs(r - 1) > 0.0801) { say('Sync nicht möglich: der Unterschied ist größer als ±8 %.', 'warn'); return false; }
    setTempo(i, (r - 1) * 1000); d.lock = true;
    if (!o.el.paused && !o.el.ended) { if (phase(i, true)) { say('Deck ' + 'AB'[i] + ' läuft mit ' + (d.bpm * rateOf(d)).toFixed(1) + ' BPM und liegt auf dem Schlag von ' + 'AB'[1 - i] + '.'); return true; } say('Deck ' + 'AB'[i] + ' läuft jetzt mit ' + (d.bpm * rateOf(d)).toFixed(1) + ' BPM – Takt-Anfang nicht erkannt, mit Nudge anlegen.'); return true; }
    say('Deck ' + 'AB'[i] + ' läuft jetzt mit ' + (d.bpm * rateOf(d)).toFixed(1) + ' BPM. Beim Start (während das andere läuft) setzt es auf den Schlag ein.'); return true;
  }
  function octave(i) {   /* erkannte BPM um die Hälfte/das Doppelte daneben: ×1 → ×2 → ÷2 → ×1 */
    const d = st.d[i]; if (!d || !(d.bpm0 > 0)) return; d.oct = d.oct === 1 ? 2 : d.oct === 2 ? 0.5 : 1; d.bpm = d.bpm0 * d.oct; if (d.loop) loopSet(d); d.sig = ''; paint();
    SunUtil.say('Deck ' + 'AB'[i] + ': ' + d.bpm.toFixed(1) + ' BPM (' + (d.oct === 1 ? 'wie erkannt' : d.oct === 2 ? 'doppelt' : 'halb') + ').');
  }

  /* ---------- Marker (Flaggen der Wellenform-Leiste) ---------- */
  const marks = d => (d && d.key != null && window.WaveSeek ? WaveSeek.marksOf(d.key) : []);
  function markSet(i) {
    const d = st.d[i]; if (!d || !d.id || !(d.dur > 0) || !window.WaveSeek) return; const t = d.el.currentTime, r = WaveSeek.markAt(d.key, t);
    if (r === 'added') say('Marker bei ' + fmt(t) + ' gesetzt (Deck ' + 'AB'[i] + ').'); else if (r === 'removed') say('Marker entfernt.'); else if (r === 'full') say('Mehr als ' + WaveSeek.MAXMK + ' Marker pro Titel gehen nicht.', 'warn');
    d.sig = ''; paint();
  }
  function markJump(i, dir) {
    const d = st.d[i]; if (!d || !d.id) return; const a = marks(d), t = d.el.currentTime; let to = null;
    if (dir > 0) to = a.find(x => x > t + 0.4); else { for (let k = a.length - 1; k >= 0; k--) if (a[k] < t - 1.5) { to = a[k]; break; } if (to == null) to = 0; }
    if (to == null) { say('Keine weitere Marke.'); return; }
    try { d.el.currentTime = to; } catch (_) {} d.sig = ''; paint();
  }

  /* ---------- Automix ---------- */
  function nextId(afterId) {
    const pl = P(); if (!pl) return null; const L = pl.list().filter(t => !t.off && !t.bad), i = L.findIndex(t => t.id === afterId);
    if (i < 0) return null; const used = st.d.map(d => d && d.id); const n = L.slice(i + 1).find(t => !used.includes(t.id)); return n ? n.id : null;
  }
  function axStop() { if (st.axT) { clearInterval(st.axT); st.axT = null; } st.ax = null; }
  function axStart(i) {
    const d = st.d[i], o = st.d[1 - i]; sync(1 - i, true); stopOthers(); try { S().resume(); } catch (_) {} applyFader(true);
    o.el.play().catch(() => {}); st.ax = { from: i, to: 1 - i, t0: performance.now(), f0: st.fade }; if (st.axT) clearInterval(st.axT); st.axT = setInterval(axTick, 60); paint();
  }
  function axTick() {
    const a = st.ax; if (!a) { axStop(); return; }
    const p = Math.min(1, (performance.now() - a.t0) / (st.axSec * 1000)), tg = a.to === 1 ? 1000 : 0; st.fade = Math.round(a.f0 + (tg - a.f0) * p);
    const f = st.root && st.root.querySelector('#dj-fader'); if (f) f.value = st.fade; applyFader(false); paint();
    if (p >= 1) {
      const from = st.d[a.from], to = st.d[a.to]; axStop();
      try { from.el.pause(); from.el.currentTime = 0; } catch (_) {}
      const nid = to && to.id != null ? nextId(to.id) : null; if (nid != null) loadDeck(a.from, nid);
      paint();
    }
  }
  function axCheck() {   /* alle 250 ms: nähert sich das laufende Deck dem Ende, das andere vorbereiten und überblenden */
    if (!st.auto || st.ax || !st.root) return;
    for (let i = 0; i < 2; i++) {
      const d = st.d[i], o = st.d[1 - i]; if (!d || !o || !d.id || d.loading || d.el.paused || !(d.dur > 0)) continue;
      if (i === 0 ? st.fade > 500 : st.fade < 500) continue;   /* der Regler steht beim anderen Deck: der Nutzer mischt selbst */
      const left = (d.dur - d.el.currentTime) / Math.max(0.5, d.el.playbackRate);
      if (!o.id && !o.loading && left <= 30 + st.axSec) { const nid = nextId(d.id); if (nid != null) loadDeck(1 - i, nid); }
      if (o.id && !o.loading && o.el.paused && left <= st.axSec + 0.3 && left > 0.2) { axStart(i); return; }
    }
  }

  /* ---------- Graph ---------- */
  function attach(d) {
    if (d.att) return true; const s = S(); if (!s) return false;
    try { s.ensure(); } catch (_) {}
    if (!s.active || !s.active() || !s.attach2(d.el)) return false;
    d.att = true; return true;
  }
  const eqDb = v => v < 0 ? v * 0.26 : v * 0.09;   /* −100 … +100 % → −26 … +9 dB (unten fast „weg“, oben mäßige Anhebung) */
  function applyEq() { const s = S(); if (!s || !s.eq) return; const pu = pultActive(); st.d.forEach(d => { if (d && d.att) { s.eq(d.el, pu ? d.eq.slice(0, 3).map(eqDb) : [0, 0, 0]); if (s.trim) s.trim(d.el, pu ? d.eq[3] * 0.12 : 0); } }); }   /* d.eq[3] = Gain −100…+100 % → ±12 dB */
  function applyFader(now) {
    const s = S(); if (!s) return; const g = gains(st.fade / 1000), pu = pultActive();
    st.d.forEach((d, i) => { if (d && d.att) { const v = g[i] * (pu ? Math.pow(d.vol / 1000, 2) : 1); if (now) s.level(d.el, v); else s.ramp(d.el, v, 0.03); } });
    applyEq();
  }

  /* ---------- Decks ---------- */
  async function loadDeck(i, id) {
    const d = st.d[i], pl = P(); if (!d || !pl) return; const t = pl.list().find(x => x.id === id); if (!t) return;
    if (!attach(d)) { say('DJ braucht die Klang-Funktion (Web Audio) – auf diesem Gerät nicht möglich.', 'warn'); return; }
    d.loading = true; d.title = t.title; d.sub = t.sub || t.artist || ''; d.key = t.key; d.nudge = 0; d.dur = NaN; d.peaks = null; d.pv = 1; d.bpm = 0; d.bpm0 = 0; d.oct = 1; d.per = 0; d.g = null; d.lock = false; d.bpmBusy = false; d.sig = ''; d.loop = false; d.cue = null; loopsChk(); try { d.el.pause(); } catch (_) {} paint();
    const b = await pl.trackBlob(id);
    if (!b) { d.loading = false; d.title = ''; say('„' + t.title + '“ lässt sich nicht öffnen.', 'warn'); paint(); return; }
    if (d.url) { try { URL.revokeObjectURL(d.url); } catch (_) {} }
    d.url = URL.createObjectURL(b); d.id = id; d.el.src = d.url; try { d.el.load(); } catch (_) {}
    await new Promise(r => { d.el.addEventListener('loadedmetadata', r, { once: true }); setTimeout(r, 5000); });
    d.loading = false; d.dur = d.el.duration; applyTempo(d); applyFader(true); paint();
    if (window.WaveSeek) {
      const bo = {}; d.bpmBusy = true;
      WaveSeek.peaksOf(b, { big: true, dur: d.dur, bpmOut: bo, onPart: (p, f) => { if (d.id === id) { d.peaks = p; d.pv = f; d.sig = ''; } } })
        .then(p => { if (d.id === id) { d.peaks = p; d.pv = 1; d.bpm0 = d.bpm = bo.r ? bo.r.bpm : 0; d.per = bo.r && bo.r.per || 0; d.g = bo.r && bo.r.g != null ? bo.r.g : null; d.bpmBusy = false; d.sig = ''; paint(); } }, () => { if (d.id === id) { d.bpmBusy = false; paint(); } });
    }
  }
  function stopOthers() {
    try { const pl = P(); if (pl && pl.state().playing) pl.pause(); } catch (_) {}
    try { if (typeof dawState !== 'undefined' && dawState.isPlaying) audioEngine.stop(false); } catch (_) {}
  }
  async function toggle(i) {
    const d = st.d[i]; if (!d) return; if (!d.id) { showPick(i); return; }
    if (d.el.paused) { stopOthers(); try { S().resume(); } catch (_) {} applyFader(true); if (d.lock) phase(i, true); try { await d.el.play(); } catch (_) { say('Abspielen nicht möglich.', 'warn'); } }
    else d.el.pause();
    paint();
  }
  /* Loop (nur Pult-Ansicht): wiederholt 2/4/6/8/16 Schläge ab dem Punkt, an dem man sie einschaltet (Länge aus der geschätzten BPM, nicht sample-genau – Seek-Sprung per Takt alle 15 ms) */
  const LB = [2, 4, 6, 8, 16];
  function loopsChk() { const any = st.d.some(d => d && d.loop); if (any && !st.lt) st.lt = setInterval(loopTick, 15); else if (!any && st.lt) { clearInterval(st.lt); st.lt = null; } }
  function loopTick() { st.d.forEach(d => { if (!d || !d.loop || d.el.paused) return; const t = d.el.currentTime; if (t >= d.le - 0.015) { if (t > d.le + 0.35) { d.loop = false; d.sig = ''; loopsChk(); return; } try { d.el.currentTime = d.ls + Math.max(0, t - d.le); } catch (_) {} } }); }
  function loopSet(d) { d.le = d.ls + d.lb * 60 / d.bpm; }
  function loopToggle(i) {
    const d = st.d[i]; if (!d || !d.id) return;
    if (d.loop) { d.loop = false; loopsChk(); d.sig = ''; paint(); return; }
    if (!(d.bpm > 0)) { say(d.bpmBusy ? 'Loop: die BPM wird noch erkannt …' : 'Loop braucht einen erkannten Takt – bei diesem Titel wurde keiner gefunden.', 'warn'); return; }
    d.ls = d.el.currentTime || 0; loopSet(d); if (d.dur > 0 && d.le > d.dur) { d.ls = Math.max(0, d.dur - d.lb * 60 / d.bpm); loopSet(d); }
    d.loop = true; loopsChk(); d.sig = ''; paint();
  }
  function loopLen(i) { const d = st.d[i]; if (!d) return; d.lb = LB[(LB.indexOf(d.lb) + 1) % LB.length]; if (d.loop) loopSet(d); d.sig = ''; paint(); say('Deck ' + 'AB'[i] + ': Loop ' + d.lb + ' Schläge' + (d.bpm > 0 ? ' (' + (d.lb * 60 / d.bpm / rateOf(d)).toFixed(1) + ' s)' : '') + '.'); }
  function cuePoint(i) { const d = st.d[i]; if (!d || !d.id) return; if (d.cue == null) { d.cue = d.el.currentTime || 0; say('Cue gesetzt bei ' + fmt(d.cue) + '.'); } else { try { d.el.currentTime = d.cue; } catch (_) {} } d.sig = ''; paint(); }
  const cue = i => { const d = st.d[i]; if (d && d.id) { try { d.el.currentTime = 0; } catch (_) {} paint(); } };
  const pauseAll = () => { axStop(); st.d.forEach(d => { if (d) { try { d.el.pause(); } catch (_) {} } }); };
  function freeDeck(d) { if (!d) return; try { d.el.pause(); d.el.removeAttribute('src'); d.el.load(); } catch (_) {} if (d.url) { try { URL.revokeObjectURL(d.url); } catch (_) {} d.url = null; } }

  /* ---------- Titelwahl ---------- */
  function showPick(i) {
    const box = st.root && st.root.querySelector('.dj-pick'), pl = P(); if (!box || !pl) return; const L = pl.list();
    box.innerHTML = '<div role="dialog" aria-label="Titel für Deck ' + 'AB'[i] + '"><h3>Titel für Deck ' + 'AB'[i] + '</h3>' + (L.length ? '' : '<p>Die Liste im Player ist leer – füge dort erst Musik hinzu.</p>') +
      L.map(t => '<button type="button" class="dj-row" data-dj-pick="' + t.id + '"><b>' + esc(t.title) + '</b><small>' + esc(t.sub || t.artist || '') + '</small></button>').join('') +
      '<div class="dj-pbtn"><button type="button" class="dj-btn" data-dj="pickx">Abbrechen</button></div></div>';
    box.hidden = false; st.pick = i;
  }
  function openBig() { const b = st.root && st.root.querySelector('.dj-big'); if (!b || !pultActive()) return; closePick(); b.hidden = false; st.big = true; paint(); }
  function closeBig() { const b = st.root && st.root.querySelector('.dj-big'); if (b) b.hidden = true; st.big = false; }
  const closePick = () => { const box = st.root && st.root.querySelector('.dj-pick'); if (box) box.hidden = true; st.pick = null; };

  /* ---------- Anzeige ---------- */
  function accent() { try { const v = getComputedStyle(st.root).getPropertyValue('--daw-accent').trim(); return v ? 'rgb(' + v.replace(/\s+/g, ',').replace(/,+/g, ',') + ')' : '#ff8a1a'; } catch (_) { return '#ff8a1a'; } }
  const COL = ['', '#6ad4ff'];   /* Deck B in Eisblau, Deck A im Akzent des Themes */
  function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }
  function drawWave(i) {
    const d = st.d[i], sec = st.root.querySelector('.dj-deck[data-d="' + i + '"]'), w = sec.querySelector('.dj-wave'), cv = w.querySelector('canvas'), W = w.clientWidth, H = w.clientHeight; if (W < 20 || H < 8) return;
    const prog = d.dur > 0 ? Math.min(1, d.el.currentTime / d.dur) : 0, mk = d.dur > 0 ? marks(d) : [], sig = [Math.round(prog * 2000), W, H, d.peaks ? 1 : 0, Math.round((d.pv || 1) * 100), d.id, d.loading ? 1 : 0, mk.join(',')].join('|'); if (sig === d.sig) return; d.sig = sig;
    const dpr = Math.min(3, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const bw = 3, step = 5, n = Math.max(8, Math.floor((W + 2) / step)), ac = i === 1 ? COL[1] : accent(), p = d.peaks, mid = H / 2;
    g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, mid - 0.5, W, 1);   /* Mittellinie */
    for (let k = 0; k < n; k++) {
      let v = 0.12; if (p) { const a = Math.floor(k / n * p.length), z = Math.max(a + 1, Math.floor((k + 1) / n * p.length)); v = 0; for (let j = a; j < z && j < p.length; j++) if (p[j] > v) v = p[j]; v = 0.08 + v * 0.92; }
      const bh = Math.max(3, v * (H - 8)), x = k * step, played = (k + 0.5) / n <= prog;
      if (played) { g.globalAlpha = 1; g.fillStyle = ac; } else { g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,.26)'; }
      rr(g, x, mid - bh / 2, bw, bh, 1.5);
    }
    g.globalAlpha = 1;
    mk.forEach(t => { const x = Math.max(1, Math.min(W - 1, t / d.dur * W)); g.fillStyle = '#ffd24a'; g.fillRect(x - 0.75, 0, 1.5, H); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 9, 4.5); g.lineTo(x, 9); g.closePath(); g.fill(); });   /* Marker: gelbe Flaggen */
    if (d.id) { const x = Math.max(4, Math.min(W - 4, prog * W)); g.fillStyle = '#fff'; g.fillRect(x - 1, 0, 2, H); g.beginPath(); g.arc(x, 4, 4, 0, 7); g.fill(); g.beginPath(); g.arc(x, H - 4, 4, 0, 7); g.fill(); }
  }
  function paint() {
    if (!st.root) return; const pl = P();
    st.d.forEach((d, i) => {
      const sec = st.root.querySelector('.dj-deck[data-d="' + i + '"]'); if (!sec) return;
      const playing = !d.el.paused && !d.el.ended, t = d.el.currentTime || 0;
      sec.querySelector('.dj-t').textContent = d.loading ? 'Lädt …' : d.id ? d.title : 'Kein Titel geladen';
      sec.querySelector('.dj-s').textContent = d.id ? d.sub : 'Tippe auf „Titel wählen“';
      sec.querySelector('.dj-c').textContent = fmt(t); sec.querySelector('.dj-dd').textContent = fmt(d.dur);
      const sk = sec.querySelector('.dj-seek'); sk.disabled = !d.id; if (!d.drag) sk.value = d.dur > 0 ? Math.round(t / d.dur * 1000) : 0;
      const pp = sec.querySelector('[data-dj="pp"]'); pp.innerHTML = pl ? pl.svg(playing ? 'pause' : 'play', 26) : ''; pp.setAttribute('aria-label', playing ? 'Pause' : 'Abspielen'); pp.disabled = d.loading;
      sec.querySelector('.dj-bv').textContent = d.bpmBusy ? '…' : d.bpm ? (d.bpm * rateOf(d)).toFixed(1) : '–';
      const oc = sec.querySelector('.dj-oc'); if (oc) { const tx = d.oct === 2 ? '×2' : d.oct === 0.5 ? '÷2' : '×1'; if (oc.textContent !== tx) oc.textContent = tx; oc.disabled = !(d.bpm0 > 0); oc.classList.toggle('dj-on', d.oct !== 1); }
      const tr = sec.querySelector('.dj-tr'), trv = sec.querySelector('.dj-trv'); if (!d.tdrag) { tr.value = d.tempo; trv.value = d.tempo; } sec.querySelector('.dj-tv').textContent = pct(d.tempo);
      sec.querySelector('.dj-sy').disabled = !d.id;
      sec.style.setProperty('--p', (d.dur > 0 ? Math.min(100, d.el.currentTime / d.dur * 100) : 0).toFixed(2)); sec.style.setProperty('--spin', (1.8 / Math.max(0.5, d.el.playbackRate)).toFixed(3) + 's');
      sec.classList.toggle('dj-live', playing); drawWave(i);
    });
    st.d.forEach((d, i) => { const sec = st.root.querySelector('.dj-deck[data-d="' + i + '"]'); if (!sec) return; const lt = sec.querySelector('.dj-lpt'), ln = sec.querySelector('.dj-lpn'), cb = sec.querySelector('.dj-cuek'); if (!lt) return; lt.classList.toggle('dj-on', !!d.loop); lt.setAttribute('aria-pressed', d.loop ? 'true' : 'false'); ln.textContent = d.lb; ln.setAttribute('aria-label', 'Loop-Länge: ' + d.lb + ' Schläge (tippen = nächste Länge)'); cb.classList.toggle('dj-on', d.cue != null); cb.title = d.cue != null ? 'Cue bei ' + fmt(d.cue) : 'Cue-Punkt setzen'; });
    if (st.big) { st.root.querySelectorAll('.dj-bk').forEach(c => { const d = st.d[+c.dataset.d]; if (!d) return; const v = d.eq[+c.dataset.b]; if (!c.matches(':active') && +c.value !== v) c.value = v; }); st.root.querySelectorAll('.dj-bgv').forEach(b => { const d = st.d[+b.dataset.d]; if (!d) return; const v = d.eq[+b.dataset.b], db = +b.dataset.b === 3 ? v * 0.12 : eqDb(v), tx = (db > 0 ? '+' : db < 0 ? '−' : '') + Math.abs(db).toFixed(0) + ' dB'; if (b.textContent !== tx) b.textContent = tx; b.classList.toggle('dj-nz', v !== 0); }); }
    st.root.querySelectorAll('.dj-kn').forEach(c => { const d = st.d[+c.dataset.d]; if (!d) return; const v = d.eq[+c.dataset.b]; if (!c.matches(':active') && +c.value !== v) c.value = v; c.parentNode.style.setProperty('--r', (v * 1.35).toFixed(0) + 'deg'); c.parentNode.classList.toggle('dj-knz', v === 0); });
    st.root.querySelectorAll('.dj-cv').forEach(c => { const d = st.d[+c.dataset.d]; if (d && !c.matches(':active') && +c.value !== d.vol) c.value = d.vol; });
    const ch = st.root.querySelector('.dj-chip'); if (ch) { ch.setAttribute('aria-pressed', st.auto ? 'true' : 'false'); ch.classList.toggle('dj-on', st.auto); }
    const ht = st.root.querySelector('.dj-hint'); if (ht) ht.textContent = st.ax ? 'Automix blendet über …' : st.auto ? 'Automix an – Übergang ' + st.axSec + ' s vor dem Ende.' : 'Beide Decks laufen über deinen Klang.';
    const g = gains(st.fade / 1000), mx = st.root.querySelector('.dj-mix');
    if (mx) { mx.querySelectorAll('[data-dj-lab]').forEach((e, i) => { e.style.opacity = String(0.35 + 0.65 * g[i]); }); const r = mx.querySelector('.dj-pct'); if (r) r.textContent = Math.round(g[0] * 100) + ' % · ' + Math.round(g[1] * 100) + ' %'; }
  }
  function step() {
    if (!st.on) return;
    const sh = document.querySelector('#pl-root .pl-sh');
    if (sh && !sh.querySelector('[data-pl-dj]')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pl-chip pl-vzb'; b.dataset.plDj = '1'; b.textContent = 'DJ'; b.setAttribute('aria-label', 'DJ-Bildschirm öffnen'); b.addEventListener('click', e => { e.stopPropagation(); open(); }); sh.appendChild(b); }
    if (!st.root) return;
    try { const pl = P(); if (pl && pl.state().playing && st.d.some(d => d && !d.el.paused)) pauseAll(); } catch (_) {}   /* der Player hat gestartet: die Decks machen Platz */
    axCheck(); paint();
  }

  /* ---------- Pult-Optik (Labor „dj-pult“) ---------- */
  /* Looks der Pult-Ansicht: reine Farb-/Oberflächen-Varianten (CSS-Variablen je data-skin); weitere Vorlagen = ein Eintrag hier + ein Block in dj.css */
  const SKINS = ['Metall', 'Stahl', 'Vintage', 'Glanz'], SKEY = 'sunshine.djlook';
  const skinGet = () => { try { const v = SunStore.json(SKEY, 0); return v >= 0 && v < SKINS.length ? v | 0 : 0; } catch (_) { return 0; } };
  const skinApply = () => { if (!st.root) return; const k = skinGet(); if (k) st.root.setAttribute('data-skin', k); else st.root.removeAttribute('data-skin'); const b = st.root.querySelector('.dj-look'); if (b) b.textContent = 'Look: ' + SKINS[k]; };
  const PULTMQ = '(orientation:landscape) and (min-width:640px) and (min-height:330px)';
  const pultActive = () => { try { return !!(st.root && st.root.classList.contains('dj-pult') && window.matchMedia(PULTMQ).matches); } catch (_) { return false; } };
  const pultOn = () => { try { return !!(window.Labor && Labor.isOn('dj-pult')); } catch (_) { return false; } };
  const onRs = () => { try { applyFader(false); if (st.big && !pultActive()) closeBig(); } catch (_) {} };
  function vuStop() { if (st.vuT) { clearInterval(st.vuT); st.vuT = null; } }
  function vuStart() {
    vuStop(); if (!st.root || !pultOn()) return;
    st.vuT = setInterval(() => {
      if (!st.root) { vuStop(); return; }
      const bars = st.root.querySelectorAll('.dj-vb i'); if (!bars.length || !bars[0].offsetParent) return;
      st.d.forEach((d, i) => { let v = 0; if (d && d.id && !d.el.paused) { try { v = S().meter(d.el) || 0; } catch (_) {} } d.vu = Math.max(v, (d.vu || 0) * 0.82); const lv = d.vu > 0.008 ? Math.max(0, Math.min(1, (20 * Math.log10(d.vu) + 42) / 42)) : 0; d.pk = Math.max(lv, (d.pk || 0) - 0.012); if (bars[i]) { bars[i].style.transform = 'scaleY(' + lv.toFixed(3) + ')'; const pk = bars[i].nextElementSibling; if (pk) pk.style.bottom = (d.pk * 96).toFixed(1) + '%'; }   /* −42 … 0 dB, Spitzenmarke fällt langsam */ });
    }, 60);
  }
  function setPult(on) { if (st.root) { st.root.classList.toggle('dj-pult', !!on); if (on) vuStart(); else vuStop(); st.d.forEach(d => { if (d) d.sig = ''; }); applyFader(false); paint(); } }

  /* ---------- Bildschirm ---------- */
  function open() {
    if (st.root || !st.on) return; const pl = P(); if (!pl) return;
    try { S().ensure(); } catch (_) {}
    if (!S() || !S().active || !S().active()) { say('DJ braucht die Klang-Funktion (Web Audio) – auf diesem Gerät nicht möglich.', 'warn'); return; }
    if (!st.d[0]) { st.d = [mkDeck(), mkDeck()]; st.d.forEach(d => { d.el.preload = 'auto'; d.el.addEventListener('ended', paint); d.el.addEventListener('pause', paint); d.el.addEventListener('play', paint); d.el.addEventListener('loadedmetadata', () => { d.dur = d.el.duration; paint(); }); }); }
    const deck = i => '<section class="dj-deck" data-d="' + i + '" aria-label="Deck ' + 'AB'[i] + '"><div class="dj-top"><span class="dj-tag">' + 'AB'[i] + '</span><div class="dj-info"><b class="dj-t"></b><small class="dj-s"></small></div><span class="dj-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div>' +
      '<div class="dj-plat" data-d="' + i + '" aria-hidden="true"><i class="dj-ring"></i><i class="dj-disc"></i></div>' +
      '<div class="dj-vt"><input type="range" class="dj-trv" min="-80" max="80" step="1" value="0" aria-label="Tempo Deck ' + 'AB'[i] + ': oben schneller, unten langsamer, Tonhöhe bleibt"></div>' +
      '<div class="dj-lc">' + knob(i, 'G', 'Gain', 3, 'nach links leiser, nach rechts lauter (±12 dB)') + '<div class="dj-lp"><button type="button" class="dj-lpt" data-dj="loop" data-d="' + i + '" aria-pressed="false" aria-label="Loop an/aus">Loop</button><button type="button" class="dj-lpn" data-dj="lpn" data-d="' + i + '" aria-label="Loop-Länge in Schlägen wechseln">4</button></div><button type="button" class="dj-cuek" data-dj="cuep" data-d="' + i + '" aria-label="Cue-Punkt setzen; danach dorthin springen; lang drücken löscht ihn">Cue</button></div>' +
      '<div class="dj-wave"><canvas aria-hidden="true"></canvas><input type="range" class="dj-seek" min="0" max="1000" value="0" aria-label="Position Deck ' + 'AB'[i] + '"></div>' +
      '<div class="dj-times"><span class="dj-c">0:00</span><span class="dj-bpm" title="Schläge pro Minute (geschätzt, mit Tempo-Schieber)"><b class="dj-bv">–</b> BPM <button type="button" class="dj-oc" data-dj="oct" data-d="' + i + '" aria-label="Erkannte BPM umschalten: ×1, doppelt (×2) oder halb (÷2)" title="BPM um die Hälfte oder das Doppelte daneben? Hier umschalten">×1</button></span><span class="dj-dd">–:––</span></div>' +
      '<div class="dj-row2"><div class="dj-btns"><button type="button" class="dj-btn dj-ld" data-dj="load" data-d="' + i + '">Titel wählen</button><button type="button" class="dj-btn dj-ic" data-dj="cue" data-d="' + i + '" aria-label="Zum Anfang">' + pl.svg('prev', 22) + '</button><button type="button" class="dj-btn dj-pp" data-dj="pp" data-d="' + i + '"></button></div></div>' +
      '<div class="dj-tp"><button type="button" class="dj-btn dj-nd" data-dj="nd" data-n="-1" data-d="' + i + '" aria-label="Nudge: halten = kurz langsamer">' + CH(-1) + '</button><input type="range" class="dj-tr" min="-80" max="80" step="1" value="0" aria-label="Tempo Deck ' + 'AB'[i] + ': links langsamer, rechts schneller, Tonhöhe bleibt"><button type="button" class="dj-btn dj-nd" data-dj="nd" data-n="1" data-d="' + i + '" aria-label="Nudge: halten = kurz schneller">' + CH(1) + '</button><button type="button" class="dj-btn dj-tv" data-dj="t0" data-d="' + i + '" aria-label="Tempo auf null zurück">±0,0 %</button><button type="button" class="dj-btn dj-sy" data-dj="sync" data-d="' + i + '" aria-label="Tempo an das andere Deck angleichen">Sync</button></div>' +
      '<div class="dj-mk"><button type="button" class="dj-btn dj-mb" data-dj="mprev" data-d="' + i + '" aria-label="Zur vorigen Marke">' + FLG(-1) + '</button><button type="button" class="dj-btn dj-ms" data-dj="mset" data-d="' + i + '" aria-label="Marker an dieser Stelle setzen oder entfernen">' + FLG(0) + 'Marker</button><button type="button" class="dj-btn dj-mb" data-dj="mnext" data-d="' + i + '" aria-label="Zur nächsten Marke">' + FLG(1) + '</button></div></section>';
    const KN = [['H', 'Höhen', 2], ['M', 'Mitte', 1], ['B', 'Bass', 0]];   /* oben → unten; d.eq = [Bass, Mitte, Höhen] wie die Filter in sound.js */
    const knob = (i, l, name, b, how) => '<span class="dj-knw" data-l="' + l + '"><i class="dj-kni"></i><input type="range" class="dj-kn" data-d="' + i + '" data-b="' + b + '" min="-100" max="100" step="1" value="0" aria-label="' + name + ' Deck ' + 'AB'[i] + ': ' + how + ', Doppeltipp = Mitte"></span>';
    const kns = i => '<div class="dj-kns">' + KN.map(k => knob(i, k[0], k[1], k[2], 'nach links absenken, nach rechts anheben')).join('') + '</div>';
    const BG = [[3, 'Gain'], [2, 'Höhen'], [1, 'Mitte'], [0, 'Bass']];
    const bgrp = i => '<section class="dj-bg" data-d="' + i + '"><h4>Deck ' + 'AB'[i] + '</h4><div class="dj-bgr">' + BG.map(k => '<div class="dj-bgc"><div class="dj-bgw"><input type="range" class="dj-bk" data-d="' + i + '" data-b="' + k[0] + '" min="-100" max="100" step="1" value="0" aria-label="' + k[1] + ' Deck ' + 'AB'[i] + (k[0] === 3 ? ': unten leiser, oben lauter' : ': unten absenken, oben anheben') + ', Doppeltipp = Mitte"></div><button type="button" class="dj-bgv" data-dj="bkr" data-d="' + i + '" data-b="' + k[0] + '" aria-label="' + k[1] + ' Deck ' + 'AB'[i] + ' zurücksetzen">0 dB</button><span class="dj-bgl">' + k[1] + '</span></div>').join('') + '</div></section>';
    const el = document.createElement('div'); el.id = 'dj-root'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'DJ');
    el.innerHTML = '<div class="dj-h"><div class="dj-hh"><b>DJ</b><span class="dj-hint">Beide Decks laufen über deinen Klang.</span></div><button type="button" class="dj-chip dj-bigb" data-dj="big" title="Gain und Klang groß einstellen">Regler</button><button type="button" class="dj-chip dj-look" data-dj="look" title="Look der Pult-Ansicht wechseln">Look</button><button type="button" class="dj-chip" data-dj="auto" aria-pressed="false" title="Automix: blendet kurz vor dem Ende selbst zum anderen Deck über und lädt den nächsten Titel">Automix</button><button type="button" class="dj-x" data-dj="close" aria-label="DJ schließen">' + pl.svg('xx', 22) + '</button></div>' +
      '<div class="dj-decks">' + deck(0) + deck(1) + '</div>' +
      '<div class="dj-mix"><div class="dj-mh"><b data-dj-lab>A</b><span class="dj-pct"></span><b data-dj-lab>B</b></div><div class="dj-vu"><div class="dj-vc">' + kns(0) + '<div class="dj-cvw"><input type="range" class="dj-cv" data-d="0" min="0" max="1000" value="1000" aria-label="Lautstärke Deck A"></div></div><span class="dj-vb" aria-hidden="true"><i></i><b></b></span><span class="dj-vb" aria-hidden="true"><i></i><b></b></span><div class="dj-vc">' + kns(1) + '<div class="dj-cvw"><input type="range" class="dj-cv" data-d="1" min="0" max="1000" value="1000" aria-label="Lautstärke Deck B"></div></div></div><small class="dj-wm">Sunshine@R</small><div class="dj-fw"><input type="range" id="dj-fader" min="0" max="1000" value="' + st.fade + '" aria-label="Überblendregler: links Deck A, rechts Deck B"></div></div><div class="dj-pick" hidden></div><div class="dj-big" hidden><div class="dj-bgh"><b>Gain &amp; Klang</b><button type="button" class="dj-chip" data-dj="bigx">Fertig</button></div><div class="dj-bgs">' + bgrp(0) + bgrp(1) + '</div></div>';
    el.classList.toggle('dj-pult', pultOn()); window.addEventListener('resize', onRs);
    document.body.appendChild(el); st.root = el; skinApply(); vuStart();
    el.addEventListener('click', e => {
      const pk = e.target.closest('[data-dj-pick]'); if (pk) { const i = st.pick; closePick(); if (i != null) loadDeck(i, +pk.dataset.djPick); return; }
      const b = e.target.closest('[data-dj]'); if (!b) { if (e.target.classList.contains('dj-pick')) closePick(); return; }
      const k = b.dataset.dj, i = +b.dataset.d;
      if (k === 'close') close(); else if (k === 'load') showPick(i); else if (k === 'pp') toggle(i); else if (k === 'cue') cue(i); else if (k === 'sync') sync(i); else if (k === 'oct') octave(i); else if (k === 'mset') markSet(i); else if (k === 'mprev') markJump(i, -1); else if (k === 'mnext') markJump(i, 1); else if (k === 'auto') { st.auto = !st.auto; if (!st.auto) axStop(); paint(); say(st.auto ? 'Automix an: ' + st.axSec + ' s vor dem Ende wird zum anderen Deck übergeblendet.' : 'Automix aus.'); } else if (k === 'big') openBig(); else if (k === 'bigx') closeBig(); else if (k === 'bkr') { const d = st.d[i]; if (d) { d.eq[+b.dataset.b] = 0; applyEq(); paint(); } } else if (k === 'loop') loopToggle(i); else if (k === 'lpn') loopLen(i); else if (k === 'cuep') { if (cueLong) cueLong = false; else cuePoint(i); } else if (k === 'look') { try { SunStore.save(SKEY, (skinGet() + 1) % SKINS.length); } catch (_) {} skinApply(); } else if (k === 't0') setTempo(i, 0); else if (k === 'pickx') closePick();
    });
    el.addEventListener('input', e => {
      if (e.target.id === 'dj-fader') { if (st.ax) axStop(); st.fade = +e.target.value; applyFader(false); paint(); return; }
      const kn = e.target.closest && e.target.closest('.dj-kn,.dj-bk'); if (kn) { const d = st.d[+kn.dataset.d]; if (d) { let v = +kn.value; if (Math.abs(v) < 6) { v = 0; kn.value = 0; } d.eq[+kn.dataset.b] = v; if (kn.classList.contains('dj-kn')) { kn.parentNode.style.setProperty('--r', (v * 1.35).toFixed(0) + 'deg'); kn.parentNode.classList.toggle('dj-knz', v === 0); } applyEq(); if (st.big) paint(); } return; }
      const cv = e.target.closest && e.target.closest('.dj-cv'); if (cv) { const d = st.d[+cv.dataset.d]; if (d) { d.vol = +cv.value; applyFader(false); } return; }
      const tr = e.target.closest && e.target.closest('.dj-tr,.dj-trv'); if (tr) { const i = +tr.closest('.dj-deck').dataset.d, d = st.d[i]; d.tdrag = true; let v = +tr.value; if (Math.abs(v) < 4) { v = 0; tr.value = 0; } setTempo(i, v); return; }
      const sk = e.target.closest && e.target.closest('.dj-seek'); if (sk) { const d = st.d[+sk.closest('.dj-deck').dataset.d]; d.drag = true; }
    });
    el.addEventListener('change', e => { const tr = e.target.closest && e.target.closest('.dj-tr,.dj-trv'); if (tr) { st.d[+tr.closest('.dj-deck').dataset.d].tdrag = false; paint(); return; } const sk = e.target.closest && e.target.closest('.dj-seek'); if (sk) { const d = st.d[+sk.closest('.dj-deck').dataset.d]; d.drag = false; if (d.dur > 0) { try { d.el.currentTime = d.dur * sk.value / 1000; } catch (_) {} } paint(); } });
    let cueLong = false, cueT = null;   /* Cue: lang drücken (0,6 s) löscht den Cue-Punkt */
    el.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-dj="cuep"]'); if (!b) return; cueLong = false; clearTimeout(cueT); cueT = setTimeout(() => { const d = st.d[+b.dataset.d]; if (d && d.cue != null) { d.cue = null; cueLong = true; d.sig = ''; paint(); say('Cue gelöscht.'); } }, 600); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => el.addEventListener(n, () => clearTimeout(cueT)));
    let kt = 0, kk = null;   /* Klang-Knopf: Doppeltipp = zurück auf Mitte */
    el.addEventListener('pointerdown', e => { const k = e.target.closest && e.target.closest('.dj-kn,.dj-bk'); if (!k) return; const n = Date.now(); if (kk === k && n - kt < 350) { const d = st.d[+k.dataset.d]; if (d) { d.eq[+k.dataset.b] = 0; k.value = 0; if (k.classList.contains('dj-kn')) { k.parentNode.style.setProperty('--r', '0deg'); k.parentNode.classList.add('dj-knz'); } applyEq(); if (st.big) paint(); } kt = 0; kk = null; return; } kt = n; kk = k; });
    let pj = null;   /* Platte: Tipp = Start/Pause, seitlich ziehen = Nudge (kurz schneller/langsamer, je weiter gezogen desto stärker) */
    el.addEventListener('pointerdown', e => { const p = e.target.closest && e.target.closest('.dj-plat'); if (!p) return; e.preventDefault(); try { p.setPointerCapture(e.pointerId); } catch (_) {} pj = { i: +p.dataset.d, x: e.clientX, t: Date.now(), moved: false }; });
    el.addEventListener('pointermove', e => { if (!pj) return; const dx = e.clientX - pj.x; if (Math.abs(dx) > 8) pj.moved = true; if (pj.moved) { const d = st.d[pj.i]; if (d) { d.nudge = Math.max(-1, Math.min(1, dx / 80)); applyTempo(d); } } });
    const pend = e => { if (!pj) return; const j = pj, d = st.d[j.i]; pj = null; if (d) { d.nudge = 0; applyTempo(d); } if (e.type === 'pointerup' && !j.moved && Date.now() - j.t < 500 && d && d.id) toggle(j.i); };
    ['pointerup', 'pointercancel'].forEach(n => el.addEventListener(n, pend));
    const nd = (i, n) => { const d = st.d[i]; if (d && (d.nudge || 0) !== n) { d.nudge = n; applyTempo(d); } };
    el.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-dj="nd"]'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} nd(+b.dataset.d, +b.dataset.n); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => el.addEventListener(n, e => { const b = e.target.closest && e.target.closest('[data-dj="nd"]'); if (b) nd(+b.dataset.d, 0); }));
    el.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.dj-nd')) e.preventDefault(); });
    document.addEventListener('keydown', onKey, true);
    st.d.forEach(d => { if (d.id) attach(d); }); applyFader(true); paint();
  }
  const onKey = e => { if (e.key === 'Escape' && st.root) { e.stopPropagation(); if (st.big) closeBig(); else if (st.pick != null) closePick(); else close(); } };
  function close() {
    if (!st.root) return; pauseAll(); st.d.forEach(d => { if (d) { d.nudge = 0; applyTempo(d); } }); document.removeEventListener('keydown', onKey, true);
    vuStop(); st.d.forEach(d => { if (d) d.loop = false; }); loopsChk(); window.removeEventListener('resize', onRs); try { st.root.remove(); } catch (_) {} st.root = null; st.pick = null;
  }
  function setOn(on) {
    on = !!on; if (on === st.on && (!on || st.tick)) return; st.on = on;
    if (on) { if (!st.tick) st.tick = SunTick.every(250, step, { hidden: true }); step(); }
    else {
      close(); axStop(); st.auto = false; if (st.tick) { SunTick.stop(st.tick); st.tick = null; }
      st.d.forEach(d => { if (d) d.loop = false; }); loopsChk(); st.d.forEach(freeDeck); st.d = [null, null]; const b = document.querySelector('[data-pl-dj]'); if (b) b.remove();
    }
  }
  Labor.register({ id: 'dj-light', title: 'DJ-light: zwei Decks', status: 'beta',
    desc: 'Im Player erscheint neben „Anzeige“ der Knopf „DJ“: ein Bildschirm mit zwei Decks. Du lädst je einen Titel aus deiner Liste, startest sie und blendest mit dem Regler gleichleistig von A nach B über. Beide Decks laufen über deinen Klang (Equalizer, Limiter). Jedes Deck hat einen Tempo-Schieber (±8 %, die Tonhöhe bleibt), eine BPM-Anzeige (geschätzt) und „Sync“ (gleicht das Tempo an und legt – wenn das andere Deck läuft – den Takt-Anfang auf dessen Schlag; „×1/×2/÷2“ neben der BPM korrigiert eine um die Hälfte oder das Doppelte danebenliegende Erkennung). Dazu „Nudge“ (Taste halten = kurz schneller/langsamer, zum Anlegen auf den Schlag), Marker als Sprungpunkte (dieselben Flaggen wie in der Wellenform-Leiste) und „Automix“ (blendet kurz vor dem Ende selbst zum anderen Deck über und lädt den nächsten Titel der Liste). Braucht die Klang-Funktion. Schließen pausiert beide Decks.',
    onChange: setOn });
  Labor.register({ id: 'dj-pult', title: 'DJ-Pult-Optik (Querformat)', status: 'beta',
    desc: 'Gehört zu „DJ-light“. Im Querformat sieht der DJ-Bildschirm aus wie ein Pult: links und rechts je eine runde Platte (dreht sich beim Spielen, der Ring zeigt die Position; antippen = Start/Pause, seitlich ziehen = Nudge), in der Mitte das Mischpult mit je drei Klang-Knöpfen (Höhen, Mitte, Bass) und einem Kanal-Schieber (Lautstärke) je Deck, Pegelanzeigen mit Spitzenmarke und dem Überblendregler; neben jeder Platte ein senkrechter Tempo-Schieber. Links neben der Platte Gain (±12 dB), Loop (2/4/6/8/16 Schläge) und Cue; der Knopf „Regler“ öffnet Gain und Klang beider Decks als große Schieber. Oben wechselt „Look“ zwischen vier Oberflächen (Metall, Stahl, Vintage, Glanz). Im Hochformat bleibt alles wie bisher. Aus = der bisherige DJ-Bildschirm.',
    onChange: setPult });
  window.DjLight = { open, close, big: () => st.big, _sl: () => st.sl, _ax: s => { st.axSec = Math.max(1, +s || AXS); }, state: () => ({ big: st.big, pult: pultOn(), skin: skinGet(), skins: SKINS.length, on: st.on, open: !!st.root, fade: st.fade, auto: st.auto, mixing: !!st.ax, decks: st.d.map(d => d ? { id: d.id, title: d.title, dur: d.dur, playing: !d.el.paused, t: d.el.currentTime, peaks: !!d.peaks, bpm: d.bpm, bpm0: d.bpm0, oct: d.oct, per: d.per, g: d.g, lock: d.lock, tempo: d.tempo, nudge: d.nudge, vol: d.vol, eq: d.eq.slice(), loop: d.loop, lb: d.lb, ls: d.ls, le: d.le, cue: d.cue, trimdb: S() && d.att && S().trimOf ? S().trimOf(d.el) : null, eqdb: S() && d.att && S().eqOf ? S().eqOf(d.el) : null, marks: marks(d), rate: d.el.playbackRate, pitch: d.el.preservesPitch, gain: S() && d.att ? S().gainOf(d.el) : null } : null) }) };
})();
