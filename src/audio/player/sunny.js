/* ===== Sunshine@R · DJ Sunny statt Equalizer (Labor-Idee „sunny-dj“) =====
   Zwei kurze Videos von DJ Sunny laufen abwechselnd als stumme Schleife dort, wo sonst der Equalizer zu sehen ist
   (Player-Kopf und Startseiten-Bühne). Sie laufen nur, solange Musik spielt, und pulsieren leicht mit dem Bass.
   Aus = genau wie ohne Labor (Equalizer). Videos: assets/sunny-a.mp4 (10 s), assets/sunny-b.mp4 (20 s) – ohne Ton. */
(function () {
  'use strict';
  const FILES = ['assets/sunny-a.mp4', 'assets/sunny-b.mp4'], XF = 0.6;   /* Überblendung in Sekunden */
  const st = { on: false, host: null, v: [null, null], cur: 0, nxt: 1, failed: 0, bass: 0, tick: null, loaded: false };
  const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  const mk = i => {
    const v = document.createElement('video'); v.className = 'sunny-vid'; v.muted = true; v.defaultMuted = true; v.loop = false; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.setAttribute('aria-hidden', 'true'); v.disablePictureInPicture = true; v.src = FILES[i]; v.dataset.i = i;
    v.addEventListener('error', () => { st.failed |= (1 << i); if (st.failed === 3) giveUp(); }, { once: true });
    v.addEventListener('ended', () => { v.currentTime = 0; });
    return v;
  };
  function giveUp() { /* Videos fehlen (z. B. Live-Oberfläche auf älterer APK) → zurück zum Equalizer */
    if (st.host) { st.host.classList.remove('sunny-on'); } st.v.forEach(v => { if (v) v.remove(); }); st.v = [null, null]; st.on = false; st.loaded = false;
    try { PlSound.onFrame(null); } catch (_) {}
    if (st.tick) { try { SunTick.stop(st.tick); } catch (_) {} st.tick = null; }
  }
  const place = host => { [st.v[1], st.v[0]].forEach(v => { if (v) host.insertBefore(v, host.firstChild); }); };   /* Reihenfolge: Clip 1, Clip 2, dann Leinwand */
  function ensure(host) {
    if (st.host !== host) {
      if (st.host) st.host.classList.remove('sunny-on', 'sunny-host');
      st.host = host; host.classList.add('sunny-host');
      place(host);
    }
    if (!st.loaded) { st.v = [mk(0), mk(1)]; place(host); st.loaded = true; st.cur = 0; st.nxt = 1; }
  }
  const play = v => { try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (_) {} };
  function pauseAll() { st.v.forEach(v => { if (v) { try { v.pause(); } catch (_) {} } }); }
  function frame(f) {
    if (!st.on || !f.c) return; const host = f.c.parentElement; if (!host) return; ensure(host);
    const A = st.v[st.cur], B = st.v[st.nxt]; if (!A || !B) return; if (st.failed & (1 << st.cur)) { st.cur = st.nxt; st.nxt = 1 - st.cur; return; }
    const run = f.live && !reduced() && !document.hidden;
    host.classList.add('sunny-on');
    if (run) {
      if (A.paused) { A.classList.add('on'); play(A); }
      /* gegen Ende des Clips den anderen einblenden, dann tauschen */
      const d = A.duration; if (isFinite(d) && d > 0 && A.currentTime > d - XF && !(st.failed & (1 << st.nxt))) {
        if (B.paused) { try { B.currentTime = 0; } catch (_) {} B.classList.add('on'); play(B); }
        A.classList.remove('on');
        if (A.currentTime >= d - 0.05 || A.ended) { try { A.pause(); A.currentTime = 0; } catch (_) {} const t = st.cur; st.cur = st.nxt; st.nxt = t; }
      }
      /* Bass-Puls: kleine Größen- und Helligkeitsbewegung */
      st.bass += (f.bass - st.bass) * 0.5; const b = Math.min(1, st.bass * 1.4);
      host.style.setProperty('--sunny-s', (1 + b * 0.045).toFixed(4)); host.style.setProperty('--sunny-b', (1 + b * 0.28).toFixed(3));
    } else if (!f.hot) {
      pauseAll(); st.bass = 0; host.style.setProperty('--sunny-s', '1'); host.style.setProperty('--sunny-b', '1');
      if (reduced()) { const a = st.v[st.cur]; if (a) a.classList.add('on'); }
    }
  }
  function watch() {   /* Sicherung: versteckt, getrennt oder App im Hintergrund → Video anhalten */
    if (!st.on || !st.host) return;
    const h = st.host; if (document.hidden || !h.isConnected || !h.offsetParent) pauseAll();
  }
  function enable(on) {
    on = !!on; if (on === st.on) return; st.on = on;
    if (on) {
      try { PlSound.onFrame(frame); } catch (_) {}
      if (!st.tick) st.tick = SunTick.every(1000, watch, { hidden: true });
    } else {
      try { PlSound.onFrame(null); } catch (_) {}
      pauseAll(); if (st.host) { st.host.classList.remove('sunny-on'); st.host.style.removeProperty('--sunny-s'); st.host.style.removeProperty('--sunny-b'); }
      st.v.forEach(v => { if (v) v.classList.remove('on'); });
      if (st.tick) { SunTick.stop(st.tick); st.tick = null; }
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseAll(); });
  Labor.register({ id: 'sunny-dj', title: 'DJ Sunny statt Equalizer', status: 'beta', needs: 'apk',
    desc: 'Wo sonst der Equalizer läuft (Player und Startseite), tanzt DJ Sunny als Video-Schleife – nur während Musik spielt, mit leichtem Puls zum Bass. Braucht die neue App-Version (die Videos stecken in der App).',
    onChange: enable });
  window.SunnyDJ = { state: () => ({ on: st.on, host: st.host && (st.host.id || st.host.className), cur: st.cur, failed: st.failed, playing: st.v.map(v => !!v && !v.paused), shown: st.v.map(v => !!v && v.classList.contains('on')) }), _frame: frame };
})();
