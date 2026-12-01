/* ===== Sunshine@R · DJ-light (Labor-Idee „dj-light“) – zwei Decks, Überblendregler, Tempo (±8 %), BPM und Sync =====
   Im Player erscheint neben „Anzeige“ der Knopf „DJ“. Er öffnet einen Vollbild-Bildschirm mit Deck A und Deck B: je einen Titel aus der Player-Liste laden,
   starten, pausieren, zum Anfang springen, in der Wellenform spulen. Der Überblendregler wechselt gleichleistig von A nach B.
   Beide Decks laufen über den Klang-Graph des Players (Equalizer + Schutz-Limiter wirken auf den ganzen Mix).
   Tempo-Schieber ±8 % (Tonhöhe bleibt), BPM-Anzeige je Deck (aus einem Ausschnitt geschätzt) und Sync (gleicht nur das Tempo an, nicht den Takt-Anfang).
   Schließen pausiert beide Decks (die geladenen Titel bleiben). Aus = genau wie ohne Labor (kein Knopf). */
(function () {
  'use strict';
  const st = { on: false, root: null, d: [null, null], fade: 0, tick: null, pick: null };
  const esc = SunUtil.esc, say = SunUtil.say;
  const P = () => window.Player || null, S = () => window.PlSound || null;
  const fmt = s => isFinite(s) && s >= 0 ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '–:––';
  const mkDeck = () => ({ el: new Audio(), url: null, id: null, title: '', sub: '', dur: NaN, peaks: null, pv: 1, bpm: 0, bpmBusy: false, tempo: 0, loading: false, sig: '', drag: false, att: false });
  const gains = x => [Math.cos(x * Math.PI / 2), Math.sin(x * Math.PI / 2)];   /* gleichleistig: in der Mitte je ≈ 0,71 (−3 dB) */

  const rateOf = d => 1 + d.tempo / 1000;
  function applyTempo(d) { const r = rateOf(d); try { d.el.defaultPlaybackRate = r; d.el.playbackRate = r; d.el.preservesPitch = true; d.el.webkitPreservesPitch = true; } catch (_) {} }
  const pct = t => (t > 0 ? '+' : t < 0 ? '−' : '±') + (Math.abs(t) / 10).toFixed(1).replace('.', ',') + ' %';
  function setTempo(i, t) { const d = st.d[i]; if (!d) return; d.tempo = Math.max(-80, Math.min(80, Math.round(t))); applyTempo(d); paint(); }
  function sync(i) {   /* Tempo dieses Decks an das andere angleichen (Oktavfehler der Erkennung werden abgefangen); der Takt-Anfang wird nicht verschoben */
    const d = st.d[i], o = st.d[1 - i]; if (!d || !o) return;
    if (!d.id || !o.id) { say('Sync: erst auf beiden Decks einen Titel laden.', 'warn'); return; }
    if (!d.bpm || !o.bpm) { say(d.bpmBusy || o.bpmBusy ? 'Sync: die BPM werden noch erkannt …' : 'Sync: bei einem der Titel wurde kein klarer Takt erkannt.', 'warn'); return; }
    const target = o.bpm * rateOf(o), c = [d.bpm, d.bpm * 2, d.bpm / 2].reduce((a, v) => Math.abs(Math.log(target / v)) < Math.abs(Math.log(target / a)) ? v : a), r = target / c;
    if (Math.abs(r - 1) > 0.0801) { say('Sync nicht möglich: der Unterschied ist größer als ±8 %.', 'warn'); return; }
    setTempo(i, (r - 1) * 1000); say('Deck ' + 'AB'[i] + ' läuft jetzt mit ' + (d.bpm * rateOf(d)).toFixed(1) + ' BPM.');
  }

  /* ---------- Graph ---------- */
  function attach(d) {
    if (d.att) return true; const s = S(); if (!s) return false;
    try { s.ensure(); } catch (_) {}
    if (!s.active || !s.active() || !s.attach2(d.el)) return false;
    d.att = true; return true;
  }
  function applyFader(now) {
    const s = S(); if (!s) return; const g = gains(st.fade / 1000);
    st.d.forEach((d, i) => { if (d && d.att) { if (now) s.level(d.el, g[i]); else s.ramp(d.el, g[i], 0.03); } });
  }

  /* ---------- Decks ---------- */
  async function loadDeck(i, id) {
    const d = st.d[i], pl = P(); if (!d || !pl) return; const t = pl.list().find(x => x.id === id); if (!t) return;
    if (!attach(d)) { say('DJ braucht die Klang-Funktion (Web Audio) – auf diesem Gerät nicht möglich.', 'warn'); return; }
    d.loading = true; d.title = t.title; d.sub = t.sub || t.artist || ''; d.dur = NaN; d.peaks = null; d.pv = 1; d.bpm = 0; d.bpmBusy = false; d.sig = ''; try { d.el.pause(); } catch (_) {} paint();
    const b = await pl.trackBlob(id);
    if (!b) { d.loading = false; d.title = ''; say('„' + t.title + '“ lässt sich nicht öffnen.', 'warn'); paint(); return; }
    if (d.url) { try { URL.revokeObjectURL(d.url); } catch (_) {} }
    d.url = URL.createObjectURL(b); d.id = id; d.el.src = d.url; try { d.el.load(); } catch (_) {}
    await new Promise(r => { d.el.addEventListener('loadedmetadata', r, { once: true }); setTimeout(r, 5000); });
    d.loading = false; d.dur = d.el.duration; applyTempo(d); applyFader(true); paint();
    if (window.WaveSeek) {
      const bo = {}; d.bpmBusy = true;
      WaveSeek.peaksOf(b, { big: true, dur: d.dur, bpmOut: bo, onPart: (p, f) => { if (d.id === id) { d.peaks = p; d.pv = f; d.sig = ''; } } })
        .then(p => { if (d.id === id) { d.peaks = p; d.pv = 1; d.bpm = bo.r ? bo.r.bpm : 0; d.bpmBusy = false; d.sig = ''; paint(); } }, () => { if (d.id === id) { d.bpmBusy = false; paint(); } });
    }
  }
  function stopOthers() {
    try { const pl = P(); if (pl && pl.state().playing) pl.pause(); } catch (_) {}
    try { if (typeof dawState !== 'undefined' && dawState.isPlaying) audioEngine.stop(false); } catch (_) {}
  }
  async function toggle(i) {
    const d = st.d[i]; if (!d) return; if (!d.id) { showPick(i); return; }
    if (d.el.paused) { stopOthers(); try { S().resume(); } catch (_) {} applyFader(true); try { await d.el.play(); } catch (_) { say('Abspielen nicht möglich.', 'warn'); } }
    else d.el.pause();
    paint();
  }
  const cue = i => { const d = st.d[i]; if (d && d.id) { try { d.el.currentTime = 0; } catch (_) {} paint(); } };
  const pauseAll = () => st.d.forEach(d => { if (d) { try { d.el.pause(); } catch (_) {} } });
  function freeDeck(d) { if (!d) return; try { d.el.pause(); d.el.removeAttribute('src'); d.el.load(); } catch (_) {} if (d.url) { try { URL.revokeObjectURL(d.url); } catch (_) {} d.url = null; } }

  /* ---------- Titelwahl ---------- */
  function showPick(i) {
    const box = st.root && st.root.querySelector('.dj-pick'), pl = P(); if (!box || !pl) return; const L = pl.list();
    box.innerHTML = '<div role="dialog" aria-label="Titel für Deck ' + 'AB'[i] + '"><h3>Titel für Deck ' + 'AB'[i] + '</h3>' + (L.length ? '' : '<p>Die Liste im Player ist leer – füge dort erst Musik hinzu.</p>') +
      L.map(t => '<button type="button" class="dj-row" data-dj-pick="' + t.id + '"><b>' + esc(t.title) + '</b><small>' + esc(t.sub || t.artist || '') + '</small></button>').join('') +
      '<div class="dj-pbtn"><button type="button" class="dj-btn" data-dj="pickx">Abbrechen</button></div></div>';
    box.hidden = false; st.pick = i;
  }
  const closePick = () => { const box = st.root && st.root.querySelector('.dj-pick'); if (box) box.hidden = true; st.pick = null; };

  /* ---------- Anzeige ---------- */
  function accent() { try { const v = getComputedStyle(st.root).getPropertyValue('--daw-accent').trim(); return v ? 'rgb(' + v.replace(/\s+/g, ',').replace(/,+/g, ',') + ')' : '#ff8a1a'; } catch (_) { return '#ff8a1a'; } }
  const COL = ['', '#6ad4ff'];   /* Deck B in Eisblau, Deck A im Akzent des Themes */
  function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }
  function drawWave(i) {
    const d = st.d[i], sec = st.root.querySelector('.dj-deck[data-d="' + i + '"]'), w = sec.querySelector('.dj-wave'), cv = w.querySelector('canvas'), W = w.clientWidth, H = w.clientHeight; if (W < 20 || H < 8) return;
    const prog = d.dur > 0 ? Math.min(1, d.el.currentTime / d.dur) : 0, sig = [Math.round(prog * 2000), W, H, d.peaks ? 1 : 0, Math.round((d.pv || 1) * 100), d.id, d.loading ? 1 : 0].join('|'); if (sig === d.sig) return; d.sig = sig;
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
      const tr = sec.querySelector('.dj-tr'); if (!d.tdrag) tr.value = d.tempo; sec.querySelector('.dj-tv').textContent = pct(d.tempo);
      sec.querySelector('.dj-sy').disabled = !d.id;
      sec.classList.toggle('dj-live', playing); drawWave(i);
    });
    const g = gains(st.fade / 1000), mx = st.root.querySelector('.dj-mix');
    if (mx) { mx.querySelectorAll('[data-dj-lab]').forEach((e, i) => { e.style.opacity = String(0.35 + 0.65 * g[i]); }); const r = mx.querySelector('.dj-pct'); if (r) r.textContent = Math.round(g[0] * 100) + ' % · ' + Math.round(g[1] * 100) + ' %'; }
  }
  function step() {
    if (!st.on) return;
    const sh = document.querySelector('#pl-root .pl-sh');
    if (sh && !sh.querySelector('[data-pl-dj]')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pl-chip pl-vzb'; b.dataset.plDj = '1'; b.textContent = 'DJ'; b.setAttribute('aria-label', 'DJ-Bildschirm öffnen'); b.addEventListener('click', e => { e.stopPropagation(); open(); }); sh.appendChild(b); }
    if (!st.root) return;
    try { const pl = P(); if (pl && pl.state().playing && st.d.some(d => d && !d.el.paused)) pauseAll(); } catch (_) {}   /* der Player hat gestartet: die Decks machen Platz */
    paint();
  }

  /* ---------- Bildschirm ---------- */
  function open() {
    if (st.root || !st.on) return; const pl = P(); if (!pl) return;
    try { S().ensure(); } catch (_) {}
    if (!S() || !S().active || !S().active()) { say('DJ braucht die Klang-Funktion (Web Audio) – auf diesem Gerät nicht möglich.', 'warn'); return; }
    if (!st.d[0]) { st.d = [mkDeck(), mkDeck()]; st.d.forEach(d => { d.el.preload = 'auto'; d.el.addEventListener('ended', paint); d.el.addEventListener('pause', paint); d.el.addEventListener('play', paint); d.el.addEventListener('loadedmetadata', () => { d.dur = d.el.duration; paint(); }); }); }
    const deck = i => '<section class="dj-deck" data-d="' + i + '" aria-label="Deck ' + 'AB'[i] + '"><div class="dj-top"><span class="dj-tag">' + 'AB'[i] + '</span><div class="dj-info"><b class="dj-t"></b><small class="dj-s"></small></div><span class="dj-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div>' +
      '<div class="dj-wave"><canvas aria-hidden="true"></canvas><input type="range" class="dj-seek" min="0" max="1000" value="0" aria-label="Position Deck ' + 'AB'[i] + '"></div>' +
      '<div class="dj-times"><span class="dj-c">0:00</span><span class="dj-bpm" title="Schläge pro Minute (geschätzt, mit Tempo-Schieber)"><b class="dj-bv">–</b> BPM</span><span class="dj-dd">–:––</span></div>' +
      '<div class="dj-row2"><div class="dj-btns"><button type="button" class="dj-btn dj-ld" data-dj="load" data-d="' + i + '">Titel wählen</button><button type="button" class="dj-btn dj-ic" data-dj="cue" data-d="' + i + '" aria-label="Zum Anfang">' + pl.svg('prev', 22) + '</button><button type="button" class="dj-btn dj-pp" data-dj="pp" data-d="' + i + '"></button></div></div>' +
      '<div class="dj-tp"><input type="range" class="dj-tr" min="-80" max="80" step="1" value="0" aria-label="Tempo Deck ' + 'AB'[i] + ': links langsamer, rechts schneller, Tonhöhe bleibt"><button type="button" class="dj-btn dj-tv" data-dj="t0" data-d="' + i + '" aria-label="Tempo auf null zurück">±0,0 %</button><button type="button" class="dj-btn dj-sy" data-dj="sync" data-d="' + i + '" aria-label="Tempo an das andere Deck angleichen">Sync</button></div></section>';
    const el = document.createElement('div'); el.id = 'dj-root'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'DJ');
    el.innerHTML = '<div class="dj-h"><div class="dj-hh"><b>DJ</b><span class="dj-hint">Beide Decks laufen über deinen Klang.</span></div><button type="button" class="dj-x" data-dj="close" aria-label="DJ schließen">' + pl.svg('xx', 22) + '</button></div>' +
      '<div class="dj-decks">' + deck(0) + deck(1) + '</div>' +
      '<div class="dj-mix"><div class="dj-mh"><b data-dj-lab>A</b><span class="dj-pct"></span><b data-dj-lab>B</b></div><div class="dj-fw"><input type="range" id="dj-fader" min="0" max="1000" value="' + st.fade + '" aria-label="Überblendregler: links Deck A, rechts Deck B"></div></div><div class="dj-pick" hidden></div>';
    document.body.appendChild(el); st.root = el;
    el.addEventListener('click', e => {
      const pk = e.target.closest('[data-dj-pick]'); if (pk) { const i = st.pick; closePick(); if (i != null) loadDeck(i, +pk.dataset.djPick); return; }
      const b = e.target.closest('[data-dj]'); if (!b) { if (e.target.classList.contains('dj-pick')) closePick(); return; }
      const k = b.dataset.dj, i = +b.dataset.d;
      if (k === 'close') close(); else if (k === 'load') showPick(i); else if (k === 'pp') toggle(i); else if (k === 'cue') cue(i); else if (k === 'sync') sync(i); else if (k === 't0') setTempo(i, 0); else if (k === 'pickx') closePick();
    });
    el.addEventListener('input', e => {
      if (e.target.id === 'dj-fader') { st.fade = +e.target.value; applyFader(false); paint(); return; }
      const tr = e.target.closest && e.target.closest('.dj-tr'); if (tr) { const i = +tr.closest('.dj-deck').dataset.d, d = st.d[i]; d.tdrag = true; let v = +tr.value; if (Math.abs(v) < 4) { v = 0; tr.value = 0; } setTempo(i, v); return; }
      const sk = e.target.closest && e.target.closest('.dj-seek'); if (sk) { const d = st.d[+sk.closest('.dj-deck').dataset.d]; d.drag = true; }
    });
    el.addEventListener('change', e => { const tr = e.target.closest && e.target.closest('.dj-tr'); if (tr) { st.d[+tr.closest('.dj-deck').dataset.d].tdrag = false; paint(); return; } const sk = e.target.closest && e.target.closest('.dj-seek'); if (sk) { const d = st.d[+sk.closest('.dj-deck').dataset.d]; d.drag = false; if (d.dur > 0) { try { d.el.currentTime = d.dur * sk.value / 1000; } catch (_) {} } paint(); } });
    document.addEventListener('keydown', onKey, true);
    st.d.forEach(d => { if (d.id) attach(d); }); applyFader(true); paint();
  }
  const onKey = e => { if (e.key === 'Escape' && st.root) { e.stopPropagation(); if (st.pick != null) closePick(); else close(); } };
  function close() {
    if (!st.root) return; pauseAll(); document.removeEventListener('keydown', onKey, true);
    try { st.root.remove(); } catch (_) {} st.root = null; st.pick = null;
  }
  function setOn(on) {
    on = !!on; if (on === st.on && (!on || st.tick)) return; st.on = on;
    if (on) { if (!st.tick) st.tick = SunTick.every(250, step, { hidden: true }); step(); }
    else {
      close(); if (st.tick) { SunTick.stop(st.tick); st.tick = null; }
      st.d.forEach(freeDeck); st.d = [null, null]; const b = document.querySelector('[data-pl-dj]'); if (b) b.remove();
    }
  }
  Labor.register({ id: 'dj-light', title: 'DJ-light: zwei Decks', status: 'beta',
    desc: 'Im Player erscheint neben „Anzeige“ der Knopf „DJ“: ein Bildschirm mit zwei Decks. Du lädst je einen Titel aus deiner Liste, startest sie und blendest mit dem Regler gleichleistig von A nach B über. Beide Decks laufen über deinen Klang (Equalizer, Limiter). Jedes Deck hat einen Tempo-Schieber (±8 %, die Tonhöhe bleibt), eine BPM-Anzeige (geschätzt) und „Sync“ (gleicht nur das Tempo an, nicht den Takt-Anfang). Braucht die Klang-Funktion. Schließen pausiert beide Decks.',
    onChange: setOn });
  window.DjLight = { open, close, state: () => ({ on: st.on, open: !!st.root, fade: st.fade, decks: st.d.map(d => d ? { id: d.id, title: d.title, dur: d.dur, playing: !d.el.paused, t: d.el.currentTime, peaks: !!d.peaks, bpm: d.bpm, tempo: d.tempo, rate: d.el.playbackRate, pitch: d.el.preservesPitch, gain: S() && d.att ? S().gainOf(d.el) : null } : null) }) };
})();
