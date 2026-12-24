/* ===== Sunshine@R · Effekt-Pad: Bedienung (1.91) =====
   Fingerfläche oder Neigen des Handys (Lagesensor). Neigen: Pad gedrückt halten – die Haltung in diesem Moment ist die Mitte, der Punkt rollt wie eine Murmel. */
(function () {
  'use strict';
  const { esc, say, clamp } = window.SunUtil, P = window.SunPad, LS = 'sunshine.pad', RANGE = 28;
  const cfg = Object.assign({ fx: 'filter', mode: 'finger', keep: false }, (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (_) { return {}; } })()), store = () => { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (_) {} };
  if (!P.FX[cfg.fx]) cfg.fx = 'filter';
  let root = null, tgt = '', rec = false, raf = 0, dot = null, trail = [], sel = '', note = '', ptr = null;
  const S = { x: 0.5, y: 0.5 }, q = s => root.querySelector(s), fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const total = () => audioEngine.getTotalArrangementBars() * 240 / dawState.bpm, rows = () => (window.SunPairs ? SunPairs.visible() : dawState.tracks), nameOf = id => { const t = dawState.tracks.find(x => x.id === id); return id ? (t ? t.name : 'gelöschte Spur') : 'Ganzer Song'; };

  /* ---------------------------------------------------------------- Lagesensor */
  const tilt = { on: false, seen: 0, r: 0, p: 0, r0: 0, p0: 0, t: 0 };
  function pose(e) {
    if (e.beta == null || e.gamma == null) return; const k = Math.PI / 180, b = e.beta * k, g = e.gamma * k, u = [-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)];   /* „oben“ aus Sicht des Geräts */
    const a = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * k, rx = u[0] * Math.cos(a) - u[1] * Math.sin(a), uy = u[0] * Math.sin(a) + u[1] * Math.cos(a);
    const r = Math.asin(clamp(-rx, -1, 1)) / k, p = Math.atan2(uy, u[2]) / k; if (!tilt.seen) { tilt.r = r; tilt.p = p; } let d = p - tilt.p; if (d > 180) d -= 360; if (d < -180) d += 360;
    tilt.r += (r - tilt.r) * 0.35; tilt.p += d * 0.35; tilt.seen = performance.now(); if (cfg.mode === 'tilt' && ptr && ptr.tilt) { const v = mapTilt(); put(v.x, v.y); }
  }
  const mapTilt = () => { let d = tilt.p - tilt.p0; if (d > 180) d -= 360; if (d < -180) d += 360; const s = P.FX[cfg.fx].start; const f = (c, v) => clamp(v < 0 ? c + v / RANGE * c : c + v / RANGE * (1 - c), 0, 1); return { x: f(s[0], tilt.r - tilt.r0), y: f(s[1], -d) }; };
  async function tiltOn() {
    if (tilt.on) return; const D = window.DeviceOrientationEvent; if (!D) { noTilt(); return; }
    /* Manche Browser wollen eine Freigabe. Ob wirklich Daten kommen, entscheidet erst der Zeitwächter unten – die Antwort allein sagt das nicht verlässlich. */
    if (D.requestPermission) try { await Promise.race([D.requestPermission(), new Promise(r => setTimeout(r, 20000))]); } catch (_) {} if (tilt.on || cfg.mode !== 'tilt' || !root || root.hidden) return;
    tilt.on = true; tilt.seen = 0; window.addEventListener('deviceorientation', pose); clearTimeout(tilt.t); tilt.t = setTimeout(() => { if (tilt.on && !tilt.seen) noTilt(); }, 1500);
  }
  function tiltOff() { if (!tilt.on) return; tilt.on = false; clearTimeout(tilt.t); window.removeEventListener('deviceorientation', pose); }
  function noTilt() { tiltOff(); if (cfg.mode !== 'tilt') return; cfg.mode = 'finger'; store(); tell('Dieses Gerät liefert keine Lagedaten – weiter mit dem Finger.'); paint(); }

  /* ---------------------------------------------------------------- Spielen */
  let nt = 0; const tell = m => { note = m; clearTimeout(nt); nt = setTimeout(() => { note = ''; const e = root && q('.fp-note'); if (e) e.textContent = hint(); }, 4500); const e = root && q('.fp-note'); if (e) e.textContent = m; };
  const hint = () => note || (cfg.mode === 'tilt' ? 'Pad gedrückt halten und das Handy neigen. Deine Haltung beim Antippen ist die Mitte.' : 'Finger auf das Pad legen und bewegen. Loslassen beendet den Effekt.') + (rec ? '' : ' Mit „Aufnehmen“ wird die Bewegung im Song gespeichert.');
  function put(x, y) { S.x = x; S.y = y; P.move(x, y); }
  async function start(x, y) { S.x = x; S.y = y; dot = { on: true }; if (navigator.vibrate) try { navigator.vibrate(10); } catch (_) {} const m = await P.down(cfg.fx, tgt, x, y, rec); if (m) { dot = null; tell('„' + P.FX[cfg.fx].name + '“ geht hier nicht: ' + m); } }
  function end() { ptr = null; dot = null; const made = P.up(); if (made) { tell('Bewegung gespeichert. „Zurück“ nimmt sie wieder weg.'); } paintTakes(); if (root) q('.fp-pad').classList.remove('on'); }
  function padXY(e) { const r = q('.fp-pad').getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp(1 - (e.clientY - r.top) / r.height, 0, 1)]; }
  function bind() {
    const pad = q('.fp-pad');
    pad.addEventListener('pointerdown', e => {
      e.preventDefault(); if (ptr && !ptr.latched) return; if (ptr && ptr.latched) { end(); return; }   /* „Halten“: erneutes Antippen beendet */
      try { pad.setPointerCapture(e.pointerId); } catch (_) {} pad.classList.add('on'); trail = [];
      if (cfg.mode === 'tilt') { tilt.r0 = tilt.r; tilt.p0 = tilt.p; ptr = { id: e.pointerId, tilt: true }; const s = P.FX[cfg.fx].start; start(s[0], s[1]); } else { ptr = { id: e.pointerId }; start(...padXY(e)); }
    });
    pad.addEventListener('pointermove', e => { if (!ptr || ptr.tilt || ptr.id !== e.pointerId) return; put(...padXY(e)); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => pad.addEventListener(n, e => { if (!ptr || ptr.latched || ptr.id !== e.pointerId) return; if (cfg.keep && n !== 'pointercancel') { ptr.latched = true; tell('Effekt bleibt an. Pad antippen beendet ihn.'); return; } end(); }));
    pad.addEventListener('contextmenu', e => e.preventDefault());
    const bar = q('.fp-song'); const go = e => { const r = bar.getBoundingClientRect(); audioEngine.seek(clamp((e.clientX - r.left) / r.width, 0, 0.999) * total()); }; bar.addEventListener('click', go);
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-fp]'); if (!b) return; const k = b.dataset.fp;
      if (k === 'close') close();
      else if (k === 'fx') { if (P.live()) end(); cfg.fx = b.dataset.v; store(); paint(); }
      else if (k === 'mode') { if (P.live()) end(); cfg.mode = b.dataset.v; store(); if (cfg.mode === 'tilt') tiltOn(); else tiltOff(); paint(); }
      else if (k === 'keep') { cfg.keep = !cfg.keep; store(); if (!cfg.keep && ptr && ptr.latched) end(); paint(); }
      else if (k === 'play') { if (dawState.isPlaying) audioEngine.stop(false); else audioEngine.play(); setTimeout(paintBar, 60); }
      else if (k === 'back') audioEngine.seek(Math.max(0, dawState.playheadSec - 4 * 240 / dawState.bpm));
      else if (k === 'rec') { rec = !rec; note = ''; if (rec && !dawState.isPlaying) audioEngine.play(); tell(rec ? 'Aufnahme läuft: Jede Bewegung wird gespeichert.' : 'Aufnahme beendet.'); paint(); }
      else if (k === 'undo') { if (P.live()) end(); window.__dawUndo && __dawUndo(true); P.resched(); }
      else if (k === 'take') { sel = sel === b.dataset.id ? '' : b.dataset.id; const t = P.takes().find(x => x.id === sel); if (t) audioEngine.seek(Math.max(0, t.a - 240 / dawState.bpm)); paintTakes(); }
      else if (k === 'del') { P.remove([b.dataset.id]); sel = ''; }
      else if (k === 'clear') { P.remove(null); sel = ''; tell('Alle Bewegungen gelöscht. „Zurück“ holt sie wieder.'); }
    });
    q('[data-fp-tgt]').addEventListener('change', e => { if (P.live()) end(); tgt = e.target.value; P.setOpen(tgt); });
  }

  /* ---------------------------------------------------------------- Anzeige */
  const PLAY = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>', STOP = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/></svg>';
  function build() {
    root = document.createElement('div'); root.id = 'fp-root'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Effekt-Pad');
    root.innerHTML = `<div class="fp-h"><button type="button" class="fp-x" data-fp="close" aria-label="Schließen"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><b>Effekt-Pad</b><select data-fp-tgt aria-label="Wirkt auf"></select></div>
      <div class="fp-fx" role="group" aria-label="Effekt">${Object.keys(P.FX).map(k => `<button type="button" data-fp="fx" data-v="${k}" style="--c:${P.FX[k].color}">${P.FX[k].name}</button>`).join('')}</div>
      <div class="fp-pad" role="application" aria-label="Effekt-Fläche"><canvas></canvas><span class="fp-l fp-xl"></span><span class="fp-l fp-xr"></span><span class="fp-l fp-yt"></span><span class="fp-l fp-yb"></span><span class="fp-v" role="status"></span></div>
      <div class="fp-c"><div class="fp-r"><div class="fp-seg" role="group" aria-label="Steuern mit"><button type="button" data-fp="mode" data-v="finger">Finger</button><button type="button" data-fp="mode" data-v="tilt">Neigen</button></div><button type="button" class="fp-b" data-fp="keep">Halten</button></div>
        <div class="fp-song" role="button" aria-label="Stelle im Song wählen"><div class="fp-secs" aria-hidden="true"></div><div class="fp-tk" aria-hidden="true"></div><i class="fp-ph"></i></div>
        <div class="fp-r"><button type="button" class="fp-b" data-fp="back" aria-label="Vier Takte zurück">−4 T</button><button type="button" class="fp-b fp-play" data-fp="play"></button><button type="button" class="fp-b fp-rec" data-fp="rec"></button><button type="button" class="fp-b" data-fp="undo">Zurück</button><span class="fp-t"><span>0:00</span><span></span></span></div>
        <div class="fp-note" role="status"></div><div class="fp-list"></div></div>`;
    document.body.appendChild(root); bind(); P.on(() => { if (!root.hidden) paintTakes(); strip(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !root.hidden) { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
    window.addEventListener('resize', () => { if (!root.hidden) size(); });
  }
  function paint() {
    if (!root || root.hidden) return; const F = P.FX[cfg.fx]; root.style.setProperty('--fc', F.color);
    root.querySelectorAll('[data-fp=fx]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cfg.fx))); root.querySelectorAll('[data-fp=mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cfg.mode))); q('[data-fp=keep]').setAttribute('aria-pressed', String(cfg.keep));
    q('.fp-xl').textContent = '◀ ' + F.x[0]; q('.fp-xr').textContent = F.x[1] + ' ▶'; q('.fp-yt').textContent = '▲ ' + F.y[1]; q('.fp-yb').textContent = '▼ ' + F.y[0];
    const r = q('[data-fp=rec]'); r.setAttribute('aria-pressed', String(rec)); r.textContent = rec ? '● Läuft' : '● Aufnehmen'; q('.fp-note').textContent = hint();
    const s = q('[data-fp-tgt]'), l = rows(); if (tgt && !l.some(t => t.id === tgt)) tgt = ''; s.innerHTML = `<option value="">Ganzer Song</option>` + l.map(t => `<option value="${esc(t.id)}">Nur ${esc(t.name)}</option>`).join(''); s.value = tgt; paintBar(); paintTakes();
  }
  function blocks() { const L = total() || 1; return P.takes().map(k => `<i data-id="${esc(k.id)}" style="left:${(k.a / L * 100).toFixed(3)}%;width:${Math.max(0.5, (k.b - k.a) / L * 100).toFixed(3)}%;--c:${P.FX[k.fx].color};--r:${Object.keys(P.FX).indexOf(k.fx)}"${k.id === sel ? ' class="on"' : ''}></i>`).join(''); }
  function paintBar() { if (!root || root.hidden) return; q('.fp-play').innerHTML = dawState.isPlaying ? STOP : PLAY; q('.fp-play').setAttribute('aria-label', dawState.isPlaying ? 'Anhalten' : 'Abspielen'); const n = audioEngine.getTotalArrangementBars(), sum = dawState.sections.reduce((a, x) => a + x.bars, 0); q('.fp-secs').innerHTML = dawState.sections.map((x, i, a) => `<i style="flex:${x.bars + (i === a.length - 1 ? Math.max(0, n - sum) : 0)} 1 0;background:${esc(x.color)}"></i>`).join(''); }
  function paintTakes() {
    if (!root || root.hidden) return; q('.fp-tk').innerHTML = blocks(); const l = P.takes(), k = l.find(x => x.id === sel);
    q('.fp-list').innerHTML = l.length ? `<div class="fp-lh"><b>${l.length} ${l.length === 1 ? 'Bewegung' : 'Bewegungen'} im Song</b><button type="button" class="fp-s" data-fp="clear">Alle löschen</button></div><div class="fp-ch">${l.map(x => `<button type="button" class="fp-k" data-fp="take" data-id="${esc(x.id)}" aria-pressed="${x.id === sel}" style="--c:${P.FX[x.fx].color}">${P.FX[x.fx].name} · ${fmt(x.a)}${x.tgt ? ' · ' + esc(nameOf(x.tgt)) : ''}</button>`).join('')}</div>${k ? `<button type="button" class="fp-s fp-del" data-fp="del" data-id="${esc(k.id)}">„${P.FX[k.fx].name} · ${fmt(k.a)}–${fmt(k.b)}“ löschen</button>` : ''}` : '';
  }
  /* schmale Leiste über den Spuren: wo im Song Bewegungen liegen */
  function strip() { const bar = document.getElementById('arrangement-header-bar'); if (!bar) return; let el = document.getElementById('fp-strip'); const has = P.takes().length > 0; if (!has) { if (el) el.hidden = true; return; } if (!el) { el = document.createElement('div'); el.id = 'fp-strip'; el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', 'Effekt-Bewegungen – Effekt-Pad öffnen'); el.addEventListener('click', open); bar.parentNode.insertBefore(el, bar.nextSibling); } el.hidden = false; el.innerHTML = blocks(); }

  let cv = null, g = null, W = 0, H = 0;
  function size() { cv = q('canvas'); const r = q('.fp-pad').getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); }
  function ghost() { if (!dawState.isPlaying) return []; const t = dawState.playheadSec, o = []; P.takes().forEach(k => { if (t < k.a || t > k.b) return; const L = P.live(); if (L && L.fx === k.fx && L.tgt === k.tgt) return; let i = 0; while (i + 1 < k.p.length && k.p[i + 1][0] <= t) i++; o.push({ x: k.p[i][1], y: k.p[i][2], c: P.FX[k.fx].color }); }); return o; }
  function loop() {
    if (!root || root.hidden) return; raf = requestAnimationFrame(loop); if (!g) return; const c = P.FX[cfg.fx].color, on = !!dot; g.clearRect(0, 0, W, H);
    g.strokeStyle = 'rgba(148,163,184,.16)'; g.lineWidth = 1; const n = cfg.fx === 'echo' ? 6 : cfg.fx === 'stut' ? 5 : 4; g.beginPath(); for (let i = 1; i < n; i++) { const x = Math.round(W * i / n) + 0.5; g.moveTo(x, 0); g.lineTo(x, H); } for (let i = 1; i < 4; i++) { const y = Math.round(H * i / 4) + 0.5; g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
    const aim = !on && cfg.mode === 'tilt' && tilt.seen; if (aim) { const s = P.FX[cfg.fx].start; ring(s[0], s[1], 26, 'rgba(226,232,240,.35)'); }
    if (on) { trail.push([S.x, S.y]); if (trail.length > 26) trail.shift(); trail.forEach((p, i) => { g.globalAlpha = i / trail.length * 0.35; g.fillStyle = c; g.beginPath(); g.arc(p[0] * W, (1 - p[1]) * H, 6 + i / 3, 0, 7); g.fill(); }); g.globalAlpha = 1;
      const x = S.x * W, y = (1 - S.y) * H; g.strokeStyle = c; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.globalAlpha = 0.25; g.fillStyle = c; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); }
    ghost().forEach(p => { g.globalAlpha = 0.9; ring(p.x, p.y, 13, p.c); g.globalAlpha = 1; });
    const v = q('.fp-v'), t = on ? P.text(cfg.fx, S.x, S.y) : ''; if (v.textContent !== t) v.textContent = t; const L = total(); q('.fp-ph').style.left = clamp(dawState.playheadSec / (L || 1) * 100, 0, 100) + '%'; const tt = fmt(dawState.playheadSec), te = q('.fp-t'); if (te.firstChild.textContent !== tt) te.firstChild.textContent = tt; const t2 = ' / ' + fmt(L); if (te.lastChild.textContent !== t2) te.lastChild.textContent = t2;
    if (loop.was !== dawState.isPlaying) { loop.was = dawState.isPlaying; paintBar(); if (!dawState.isPlaying && rec) { rec = false; paint(); } }
  }
  function ring(x, y, r, c) { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(x * W, (1 - y) * H, r, 0, 7); g.stroke(); g.lineWidth = 1; }

  async function open() {
    const m = document.getElementById('file-menu'); if (m) m.hidden = true; if (!root) build(); if (!root.hidden) return; root.hidden = false; rec = false; note = ''; sel = ''; dot = null; ptr = null; loop.was = undefined; size(); paint(); if (cfg.mode === 'tilt') tiltOn(); cancelAnimationFrame(raf); loop();
    try { await audioEngine.ensureCtx(); } catch (_) {} P.setOpen(tgt);
  }
  function close() { if (!root || root.hidden) return; if (P.live()) end(); rec = false; tiltOff(); root.hidden = true; cancelAnimationFrame(raf); P.setOpen(null); strip(); }

  function addMenu(n) { const menu = document.getElementById('file-menu'), ref = document.getElementById('btn-parts'); if (!menu || !ref) { if (n > 0) setTimeout(() => addMenu(n - 1), 250); return; } if (document.getElementById('btn-fxpad')) return; const b = document.createElement('button'); b.type = 'button'; b.id = 'btn-fxpad'; b.className = 'fm-item'; b.setAttribute('role', 'menuitem'); b.textContent = '✨ Effekt-Pad'; menu.insertBefore(b, ref.nextSibling); b.addEventListener('click', open); }
  addMenu(60); window.FxPad = { open, close, strip, state: () => ({ open: !!root && !root.hidden, fx: cfg.fx, mode: cfg.mode, keep: cfg.keep, rec, tgt, tilt: tilt.on, x: S.x, y: S.y }), _pose: pose };
})();
