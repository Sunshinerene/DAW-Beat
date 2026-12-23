/* ===== Sunshine@R · DJ Sunny statt Equalizer (Labor-Idee „sunny-dj“) =====
   Zwei kurze Videos von DJ Sunny laufen abwechselnd als stumme Schleife dort, wo sonst der Equalizer zu sehen ist
   (Player-Kopf und Startseiten-Bühne). Sie laufen nur, solange Musik spielt, und pulsieren leicht mit dem Bass.
   Das Cover rückt dabei klein nach oben rechts; ein Vollbild-Knopf zeigt das Video groß mit Titel und Bedienung.
   Aus = genau wie ohne Labor (Equalizer). Videos: assets/sunny-a.mp4 (10 s), assets/sunny-b.mp4 (20 s) – ohne Ton.
   Fließende Schleife (1.82/1.83): Beide Videos stehen bei 8,75–10 s fast still, und Video 2 beginnt mit denselben 10 s wie Video 1. Deshalb gibt CLIPS an, welcher Teil läuft:
   Video 1 bis kurz vor den Stillstand, Video 2 erst ab 10 s, wo die Bewegung weitergeht. Der nächste Clip läuft unsichtbar warm und wird erst gezeigt, wenn er sich bewegt;
   Video 2 nimmt dabei über die stillen Bilder Anlauf (rest → from). Die Clips liegen ganz im Speicher. */
(function () {
  'use strict';
  const FILES = ['assets/sunny-a.mp4', 'assets/sunny-b.mp4'], WARM = 5, BASE_BPM = 120;   /* Vorlauf in Sekunden; die Videos tanzen etwa wie zu 120 BPM */
  /* rest = Warteposition, from = ab hier sichtbar, to = Ende, xf = Dauer der Überblendung in diesen Clip, lead = Start vor der Überblendung (alles Sekunden im Video) */
  const CLIPS = [{ rest: 0, from: 0.04, to: 8.8, xf: 0.6, lead: 0.4 }, { rest: 8.85, from: 10, to: 19.9, xf: 0.25, lead: 0.08 }];
  const st = { on: false, host: null, v: [null, null], cur: 0, nxt: 1, failed: 0, bass: 0, tick: null, loaded: false, btn: null, fs: null, fsTick: null, xf: false, rate: 1, avg: 0, hi: 0, lo: 0, armed: false, prevB: 0, lastBeat: 0, ivs: [], bpm: 0, rt: 0, lastRate: 1, warm: 0, fill: true, rateT: 0 };
  try { st.fill = localStorage.getItem('sunshine.sunny.fill') !== '0'; } catch (_) {}
  const fire = () => { try { document.dispatchEvent(new CustomEvent('sunshine-sunny', { detail: { on: st.on && st.failed !== 3 } })); } catch (_) {} };
  const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  const mk = i => {
    const v = document.createElement('video'); v.className = 'sunny-vid'; v.muted = true; v.defaultMuted = true; v.loop = false; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.setAttribute('aria-hidden', 'true'); v.disablePictureInPicture = true; if (window.SUNNY_BILD) v.poster = window.SUNNY_BILD; v.dataset.i = i;
    v.addEventListener('error', () => { st.failed |= (1 << i); if (st.failed === 3) giveUp(); }, { once: true });
    if (CLIPS[i].rest) v.addEventListener('loadedmetadata', () => { if (v.currentTime < 0.05) rewind(v); }, { once: true });
    /* ganz in den Speicher laden; geht das nicht (Datei-Ansicht, Fehler), direkt abspielen */
    const direct = () => { if (!v.src) v.src = FILES[i]; };
    try { fetch(FILES[i]).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => { v.src = v._url = URL.createObjectURL(b.type ? b : new Blob([b], { type: 'video/mp4' })); }).catch(direct); } catch (_) { direct(); }
    return v;
  };
  function giveUp() { /* Videos fehlen (z. B. Live-Oberfläche auf älterer APK) → zurück zum Equalizer */
    if (st.host) { st.host.classList.remove('sunny-on'); } st.v.forEach(v => { if (v) { v.remove(); if (v._url) URL.revokeObjectURL(v._url); } }); st.v = [null, null]; st.on = false; st.loaded = false;
    try { PlSound.onFrame(null); } catch (_) {}
    if (st.tick) { try { SunTick.stop(st.tick); } catch (_) {} st.tick = null; }
    closeFS(); if (st.btn) { st.btn.remove(); st.btn = null; } fire();
  }
  const place = host => { [st.v[1], st.v[0]].forEach(v => { if (v) host.insertBefore(v, host.firstChild); }); };   /* Reihenfolge: Clip 1, Clip 2, dann Leinwand */
  function ensure(host) {
    if (st.host !== host) {
      if (st.host) st.host.classList.remove('sunny-on', 'sunny-host');
      st.host = host; host.classList.add('sunny-host'); if (!host.classList.contains('sunny-fshost')) fsBtn(host);
      place(host);
    }
    if (!st.loaded) { st.v = [mk(0), mk(1)]; place(host); st.loaded = true; st.cur = 0; st.nxt = 1; st.warm = 0; st.xf = false; }
  }
  const play = v => { try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (_) {} };
  function pauseAll() { st.v.forEach(v => { if (v) { try { v.pause(); } catch (_) {} } }); }
  const clip = v => CLIPS[+v.dataset.i];
  const rewind = (v, t) => { const z = t === undefined ? clip(v).rest : t; try { if (Math.abs(v.currentTime - z) > 0.05 || v.seeking) v.currentTime = z; } catch (_) {} };
  /* Tempo aus dem Bass: Einsätze (Anstieg über der gleitenden Schwelle) → Abstände → Median, auf 75–170 gefaltet */
  function beat(b, now) {
    /* Schwellenwert-Schalter auf dem normierten Bass: Hoch/Tief wandern langsam mit, ein Einsatz = von „tief“ (< 0,4) nach „hoch“ (> 0,7) */
    st.hi = Math.max(b, st.hi * 0.992); st.lo = Math.min(b, st.lo + (st.hi - st.lo) * 0.006);
    const n = (b - st.lo) / (st.hi - st.lo + 0.03);
    if (st.hi > 0.1) {
      if (n < 0.4) st.armed = true;
      else if (n > 0.7 && st.armed && now - st.lastBeat > 280) {
        st.armed = false; if (st.lastBeat && now - st.lastBeat < 1500) { st.ivs.push(now - st.lastBeat); if (st.ivs.length > 14) st.ivs.shift(); } st.lastBeat = now;
      }
    }
    st.prevB = b;
    if (st.lastBeat && now - st.lastBeat > 3000) { st.ivs.length = 0; st.bpm = 0; }
    if (st.ivs.length >= 6) {
      const q = st.ivs.slice().sort((x, y) => x - y), med = q[q.length >> 1]; let bpm = 60000 / med; while (bpm < 75) bpm *= 2; while (bpm > 170) bpm /= 2; st.bpm = Math.round(bpm);
    }
    const target = st.bpm ? Math.min(1.3, Math.max(0.8, st.bpm / BASE_BPM)) : 1;
    st.rate += (target - st.rate) * 0.03; const q2 = Math.round(st.rate * 50) / 50;   /* höchstens alle 1,5 s und nie während des Wechsels umstellen – jede Änderung kann ein Bild kosten */
    if (Math.abs(q2 - st.lastRate) >= 0.04 && now - st.rateT > 1500 && st.warm < 3) { st.rateT = now; st.lastRate = q2; st.v.forEach(v => { if (v) { try { v.playbackRate = q2; } catch (_) {} } }); }
  }
  /* Schichten: Clip 2 liegt über Clip 1. Der sichtbare Clip bleibt voll stehen, nur die obere Schicht blendet – so scheint nie der Hintergrund durch. */
  function fade(A, B) {
    st.xf = true; const up = st.nxt === 1; (up ? B : A).style.transitionDuration = clip(B).xf + 's'; B.classList.toggle('now', !up); B.classList.add('on'); if (!up) { void B.offsetWidth; A.classList.remove('now', 'on'); }
  }
  function swap(A) {   /* B hat übernommen; A wird später (unsichtbar) zurückgespult */
    try { A.pause(); } catch (_) {} st.cur = st.nxt; st.nxt = 1 - st.cur; st.xf = false; st.warm = 0;
    setTimeout(() => { if (A === st.v[st.cur] || st.xf) return; A.classList.add('now'); A.classList.remove('on'); if (A.paused) rewind(A); }, 750);
  }
  function frame(f) {
    if (!st.on || !f.c) return; const host = st.fs ? st.fs.stage : f.c.parentElement; if (!host) return; ensure(host);
    const A = st.v[st.cur], B = st.v[st.nxt]; if (!A || !B) return; if (st.failed & (1 << st.cur)) { st.cur = st.nxt; st.nxt = 1 - st.cur; if (B.readyState >= 1) rewind(B, clip(B).from); return; }
    const run = f.live && !reduced() && !document.hidden;
    host.classList.add('sunny-on');
    if (run) {
      if (A.paused && !A.ended && A.src) { if (!st.xf) A.classList.add('on'); play(A); }
      const d = A.duration, okB = !(st.failed & (1 << st.nxt)) && B.readyState >= 1;
      if (isFinite(d) && d > 0) {
        const cb = clip(B), rate = Math.max(0.25, A.playbackRate || 1), left = A.ended ? 0 : (Math.min(clip(A).to, d) - A.currentTime) / rate;
        if (okB) {
          if (st.warm === 0 && left < WARM) { st.warm = 1; rewind(B); }
          if (st.warm === 1) { if (B.paused) play(B); else if (B.currentTime > cb.rest + 0.08 && !B.seeking) { try { B.pause(); } catch (_) {} if (cb.from - cb.rest < 0.2) rewind(B); st.warm = 2; } }   /* warmlaufen: Decoder wecken, dann zurück bzw. stehen lassen */
          if (st.warm === 2 && !B.seeking && left <= cb.xf + cb.lead + Math.max(0, cb.from - B.currentTime) / rate) { st.warm = 3; B.playbackRate = st.lastRate; play(B); }
          if (st.warm === 3) { if (B.paused && !B.ended) play(B); if (!st.xf && ((B.currentTime >= cb.from && left <= cb.xf) || left <= -0.6)) fade(A, B); }   /* erst zeigen, wenn B sich bewegt; Video 1 hat dafür nach „to“ noch gut 1 s Reserve */
        }
        if (st.xf && left <= 0.02) swap(A);
        else if (!st.xf && left <= 0 && (A.ended || !okB)) {   /* B war nicht bereit oder fehlt */
          if (okB && B.readyState >= 2) { st.warm = 3; rewind(B, Math.max(cb.from, B.currentTime)); B.playbackRate = st.lastRate; play(B); fade(A, B); swap(A); } else { rewind(A, clip(A).from); play(A); }
        }
      }
      /* Bass-Puls (nur Größe – Filter/Helligkeit wären auf dem Handy zu teuer) und Tempo */
      st.bass += (f.bass - st.bass) * 0.5; const b = Math.min(1, st.bass * 1.4);
      host.style.setProperty('--sunny-s', (1 + b * 0.045).toFixed(4)); beat(f.bass, performance.now());
    } else if (!f.hot) {
      if (!A.classList.contains('on') && !B.classList.contains('on')) A.classList.add('on');   /* Standbild des Videos, solange keine Musik läuft */
      pauseAll(); st.bass = 0; host.style.setProperty('--sunny-s', '1');
      if (reduced()) { const a = st.v[st.cur]; if (a) a.classList.add('on'); }
    }
  }
  function watch() {   /* Sicherung: versteckt, getrennt oder App im Hintergrund → Video anhalten */
    if (!st.on || !st.host) return;
    const h = st.host; if (document.hidden || !h.isConnected || !h.offsetParent) pauseAll();
  }

  /* ---- Vollbild: Video groß, darunter bzw. darüber Titel, Künstler und Bedienung ---- */
  const P = () => window.Player || null;
  function fsBtn(host) {
    if (!st.btn) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sunny-fsb'; b.setAttribute('aria-label', 'DJ Sunny im Vollbild'); b.title = 'Vollbild';
      b.innerHTML = P() ? P().svg('expand', 18) : '⛶'; b.addEventListener('click', e => { e.stopPropagation(); openFS(); }); st.btn = b;
    }
    const at = host.classList.contains('pl-vizbox') && host.parentElement ? host.parentElement : host;   /* der Player-Kopf blendet oben/unten aus – der Knopf gehört daneben */
    at.appendChild(st.btn);
  }
  function fsPaint() {
    const r = st.fs; if (!r) return; const pl = P(); if (!pl) return; let c = null, s = null; try { c = pl.current(); s = pl.state(); } catch (_) {}
    r.title.textContent = c ? c.title : 'Noch nichts ausgewählt'; r.sub.textContent = c ? (c.sub || '') : '';
    if (c && c.cover) { if (r.cv.dataset.u !== c.cover) { r.cv.dataset.u = c.cover; r.cv.src = c.cover; } r.cv.hidden = false; } else { r.cv.hidden = true; r.cv.removeAttribute('src'); r.cv.dataset.u = ''; }
    const pp = !!(s && s.playing); r.pp.innerHTML = pl.svg(pp ? 'pause' : 'play', 26); r.pp.setAttribute('aria-label', pp ? 'Pause' : 'Abspielen');
    const d = s && isFinite(s.dur) ? s.dur : 0, t = s ? s.time || 0 : 0; r.seek.value = d ? Math.round(t / d * 1000) : 0; r.seek.style.setProperty('--sp', (r.seek.value / 10) + '%');
    const f = x => isFinite(x) ? Math.floor(x / 60) + ':' + String(Math.round(x % 60) % 60).padStart(2, '0') : '–:––'; r.t1.textContent = f(t); r.t2.textContent = d ? f(d) : '–:––';
  }
  function fitPaint(el) {   /* Hochformat: bildfüllend auf Sunny (Standard) oder das ganze Bild */
    el.classList.toggle('sfs-fill', st.fill); const b = el.querySelector('.sfs-fit'); if (!b) return; b.setAttribute('aria-pressed', String(st.fill)); b.setAttribute('aria-label', st.fill ? 'Ganzes Bild zeigen' : 'Bildschirm füllen'); b.title = b.getAttribute('aria-label');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (st.fill ? '<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M12 5V2.5M12 21.5V19"/>' : '<rect x="7" y="3" width="10" height="18" rx="1.5"/><path d="M4 12H2M22 12h-2"/>') + '</svg>';
  }
  function openFS() {
    if (st.fs || !st.on) return; const pl = P(); if (!pl) return;
    const el = document.createElement('div'); el.id = 'sunny-fs'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'DJ Sunny – Vollbild');
    el.innerHTML = '<div class="sfs-stage sunny-fshost" id="sfs-stage"></div><button type="button" class="sfs-x" data-sfs="close" aria-label="Vollbild schließen">' + pl.svg('xx', 22) + '</button><button type="button" class="sfs-x sfs-fit" data-sfs="fit"></button>' +
      '<div class="sfs-ui"><div class="sfs-info"><img class="sfs-cv" alt="" hidden><div class="sfs-tx"><div class="sfs-t"></div><div class="sfs-s"></div></div></div>' +
      '<div class="sfs-bar"><span class="sfs-t1">0:00</span><input type="range" class="sfs-seek" min="0" max="1000" value="0" aria-label="Position"><span class="sfs-t2">–:––</span></div>' +
      '<div class="sfs-ctl"><button type="button" data-sfs="prev" aria-label="Vorheriger Titel">' + pl.svg('prev', 24) + '</button><button type="button" class="sfs-pp" data-sfs="pp" aria-label="Abspielen">' + pl.svg('play', 26) + '</button><button type="button" data-sfs="next" aria-label="Nächster Titel">' + pl.svg('next', 24) + '</button></div></div>';
    document.body.appendChild(el); fitPaint(el);
    st.fs = { el, stage: el.querySelector('.sfs-stage'), title: el.querySelector('.sfs-t'), sub: el.querySelector('.sfs-s'), cv: el.querySelector('.sfs-cv'), pp: el.querySelector('.sfs-pp'), seek: el.querySelector('.sfs-seek'), t1: el.querySelector('.sfs-t1'), t2: el.querySelector('.sfs-t2'), drag: false };
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-sfs]'); if (!b) { if (e.target.closest('.sfs-stage')) el.classList.toggle('sfs-hide'); return; }
      const k = b.dataset.sfs; try { if (k === 'close') closeFS(); else if (k === 'fit') { st.fill = !st.fill; try { localStorage.setItem('sunshine.sunny.fill', st.fill ? '1' : '0'); } catch (_) {} fitPaint(el); } else if (k === 'pp') pl.toggle(); else if (k === 'next') pl.next(); else if (k === 'prev') pl.prev(); } catch (_) {} fsPaint();
    });
    const sk = st.fs.seek; sk.addEventListener('input', () => { st.fs.drag = true; }); sk.addEventListener('change', () => { try { const s = pl.state(); if (s && isFinite(s.dur) && s.dur > 0) pl.seek(sk.value / 1000 * s.dur); } catch (_) {} st.fs.drag = false; });
    document.addEventListener('keydown', fsKey, true);
    st.fsTick = SunTick.every(500, () => { if (st.fs && !st.fs.drag) fsPaint(); }, { hidden: true });
    fsPaint(); try { PlSound.paint(); PlSound.wake(); } catch (_) {}
  }
  const fsKey = e => { if (e.key === 'Escape' && st.fs) { e.stopPropagation(); closeFS(); } };
  function closeFS() {
    if (!st.fs) return; const el = st.fs.el; st.fs = null; document.removeEventListener('keydown', fsKey, true);
    if (st.fsTick) { try { SunTick.stop(st.fsTick); } catch (_) {} st.fsTick = null; }
    try { el.remove(); } catch (_) {}   /* die Videos wandern beim nächsten Bild der Anzeige zurück */
    st.host = null; try { PlSound.paint(); PlSound.wake(); } catch (_) {}
  }
  function enable(on) {
    on = !!on; if (on === st.on) return; st.on = on;
    if (on) {
      try { PlSound.onFrame(frame); } catch (_) {}
      if (!st.tick) st.tick = SunTick.every(1000, watch, { hidden: true });
      fire();
    } else {
      closeFS();
      try { PlSound.onFrame(null); } catch (_) {}
      pauseAll(); if (st.host) { st.host.classList.remove('sunny-on'); st.host.style.removeProperty('--sunny-s'); }
      st.v.forEach(v => { if (v) v.classList.remove('on', 'now'); }); st.xf = false; st.warm = 0;
      if (st.tick) { SunTick.stop(st.tick); st.tick = null; }
      if (st.btn) { st.btn.remove(); st.btn = null; } if (st.host) st.host.classList.remove('sunny-host');
      fire();
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseAll(); });
  Labor.register({ id: 'sunny-dj', title: 'DJ Sunny statt Equalizer', status: 'beta', needs: 'apk',
    desc: 'Wo sonst der Equalizer läuft (Player und Startseite), tanzt DJ Sunny als Video-Schleife – nur während Musik spielt, mit leichtem Puls zum Bass. Braucht die neue App-Version (die Videos stecken in der App).',
    onChange: enable });
  window.SunnyDJ = { active: () => st.on && st.failed !== 3, clips: CLIPS, fullscreen: openFS, closeFullscreen: closeFS, state: () => ({ on: st.on, host: st.host && (st.host.id || st.host.className), cur: st.cur, failed: st.failed, playing: st.v.map(v => !!v && !v.paused), shown: st.v.map(v => !!v && v.classList.contains('on')), fs: !!st.fs, bpm: st.bpm, rate: st.lastRate, xf: st.xf, warm: st.warm, fill: st.fill, ivs: st.ivs.slice() }), _frame: frame };
})();
