/* ===== Sunshine@R · Aufnahmen: Oberfläche (1.94) =====
   Songteil wählen, aufnehmen (auf Wunsch in Runden), die besten Stellen mit dem Finger zusammensetzen. Daten und Recorder: aufnahme.js */
(function () {
  'use strict';
  const { esc, clamp, say } = window.SunUtil, T = window.SunTakes, COL = ['#f472b6', '#38bdf8', '#fbbf24', '#34d399', '#a78bfa', '#fb923c', '#22d3ee', '#f87171'];
  const SV = p => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  let root = null, raf = 0, sig = '', roll = null, rkey = ''; const V = { id: '', part: '', fa: 0, grid: 1, sel: '', set: false, msg: '', loop: false, meas: false };
  const q = s => root.querySelector(s), tr = () => dawState.tracks.find(t => t.id === V.id), beat = () => 60 / dawState.bpm, colOf = x => COL[(x.n - 1) % COL.length], mics = () => dawState.tracks.filter(t => t.type === 'mic');
  const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'), ms = s => Math.round(s * 1000) + ' ms';
  function parts() { let b = 0; return dawState.sections.map(s => { const a = SunArr.at(b); b += s.bars; return { id: s.id, name: s.name, color: s.color, bars: s.bars, a: Math.max(0, a), z: SunArr.at(b) }; }); }
  /* a, z: Songteil bzw. Aufnahmestelle · va, vz: sichtbarer Bereich (ein Schlag davor und danach) */
  function range() {
    const p = V.part && parts().find(x => x.id === V.part); if (p) return { a: p.a, z: p.z, va: Math.max(0, p.a - beat()), vz: p.z + beat(), free: false };
    const bar = 4 * beat(), a = V.fa; let z = a + 8 * bar; T.list(tr()).forEach(x => { if (x.a < z && x.z > a) z = Math.max(z, x.z); }); if (SunRec.active()) z = Math.max(z, SunRec.pos() + bar); z = a + Math.ceil((z - a) / bar / 4 - 0.01) * 4 * bar; return { a, z, va: Math.max(0, a - beat()), vz: z, free: true };
  }
  function cells(r) { const g = SunArr.grid(), u = g.bar / V.grid, L = []; let k = Math.ceil((r.a - g.c) / u - 0.01); const px = (q('.tk-lane') ? q('.tk-lane').clientWidth || 320 : 320) / (r.vz - r.va); let m = 1; while (u * m * px < 15) m *= 2; for (let t = g.c + k * u; t < r.z - u * 0.05; t += u * m) L.push(Math.max(t, 0)); if (!L.length) L.push(r.a); L[0] = r.va; L.push(r.vz); return L; }
  /* gehört die Aufnahme zu diesem Teil? Auftakt und Nachklang aus dem Nachbarteil zählen nicht */
  const inPart = (x, a, z) => { const m = Math.min(1.2 * beat(), (x.z - x.a) / 3); return x.a < z - m && x.z > a + m; };
  const near = () => { const r = range(); return T.list(tr()).filter(x => inPart(x, r.a, r.z)).sort((x, y) => y.n - x.n); };

  /* ---------------------------------------------------------------- Zeichnen */
  function canvas(el) { const c = el.querySelector('canvas'), w = el.clientWidth, h = el.clientHeight, d = Math.min(3, window.devicePixelRatio || 1); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return { g, w, h }; }
  function wave(g, x, r, w, h, a, z) { const b = dawState.buffers[x.src]; if (!b) return; const pps = w / (r.vz - r.va), s = Math.max(a, x.at, r.va), e = Math.min(z, x.at + b.duration, r.vz); if (e <= s) return; ClipModel.drawWave(g, b, { offset: s - x.at, g: Math.min(6, 0.8 / Math.max(0.05, x.pk || 0.5)) }, (s - r.va) * pps, pps, 0, h, Math.round((s - r.va) * pps), Math.round((e - r.va) * pps)); }
  function raster(g, r, w, h) { if (!(w > 0 && r.vz > r.va)) return; /* ausgeblendete Zeile: nichts zu zeichnen (sonst liefe die Schleife endlos) */ const G = SunArr.grid(), pps = w / (r.vz - r.va); for (let k = Math.ceil((r.va - G.c) / G.bar); ; k++) { const x = (G.c + k * G.bar - r.va) * pps; if (x > w) break; g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(Math.round(x), 0, 1, h); } if (!r.free) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, (r.a - r.va) * pps, h); g.fillRect((r.z - r.va) * pps, 0, w, h); } }
  function draw(prev) {
    if (!root || root.hidden) return; const t = tr(), r = range(), comp = (t && t.comp) || [];
    root.querySelectorAll('.tk-lane[data-k]').forEach(el => {
      const x = T.take(t, el.dataset.k); if (!x || !el.clientWidth) return; const { g, w, h } = canvas(el), pps = w / (r.vz - r.va), c = colOf(x); raster(g, r, w, h); g.globalAlpha = 0.38; g.fillStyle = '#cbd5e1'; wave(g, x, r, w, h, x.a, x.z); g.globalAlpha = 1;
      const sel = comp.filter(s => s.k === x.id && s.z > r.va && s.a < r.vz).map(s => [s.a, s.z]); if (prev && prev.k === x.id) sel.push([prev.a, prev.z]);
      sel.forEach(([a, z]) => { const xa = (Math.max(a, r.va) - r.va) * pps, xz = (Math.min(z, r.vz) - r.va) * pps; g.clearRect(xa, 0, xz - xa, h); g.globalAlpha = 0.3; g.fillStyle = c; g.beginPath(); g.roundRect(xa + 0.5, 1, Math.max(2, xz - xa - 1), h - 2, 7); g.fill(); g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#fff'; wave(g, x, r, w, h, a, z); });
    });
    const el = q('.tk-res .tk-lane'); if (el && el.clientWidth) {
      const { g, w, h } = canvas(el), pps = w / (r.vz - r.va); raster(g, r, w, h); const L = comp.filter(s => s.z > r.va && s.a < r.vz);
      L.forEach(s => { const x = T.take(t, s.k); if (!x) return; const xa = (Math.max(s.a, r.va) - r.va) * pps, xz = (Math.min(s.z, r.vz) - r.va) * pps, c = colOf(x); g.globalAlpha = 0.26; g.fillStyle = c; g.fillRect(xa, 0, xz - xa, h); g.globalAlpha = 1; g.fillStyle = c; wave(g, x, r, w, h, s.a, s.z); if (xz - xa > 16) { g.font = '800 11px system-ui,sans-serif'; g.fillStyle = '#fff'; g.fillText(String(x.n), xa + 5, 13); } });
      const H = comp.map((s, i) => ({ i, t: s.z, on: comp[i + 1] && comp[i + 1].a - s.z < 1e-3 })).filter(o => o.on && o.t > r.va + 0.05 && o.t < r.vz - 0.05), key = H.map(o => o.i).join(); if (el.dataset.h !== key) { el.dataset.h = key; el.querySelectorAll('.tk-h').forEach(e => e.remove()); H.forEach(o => { const i = document.createElement('i'); i.className = 'tk-h'; i.dataset.i = o.i; i.setAttribute('role', 'slider'); i.setAttribute('aria-label', 'Schnitt verschieben'); el.appendChild(i); }); }
      H.forEach(o => { const e = el.querySelector('.tk-h[data-i="' + o.i + '"]'); if (e) e.style.left = (o.t - r.va) * pps + 'px'; });
    }
  }
  function live() { const R = SunRec.active(), el = q('.tk-live .tk-lane'); if (!R || !el || !R.peaks) return; const r = range(), { g, w, h } = canvas(el), pps = w / (r.vz - r.va); raster(g, r, w, h); g.fillStyle = '#fb7185'; const bw = Math.max(1, 2048 / 48000 * pps); R.peaks.forEach(([t, p]) => { const x = (t - r.va) * pps; if (x < 0 || x > w) return; const k = Math.max(1.5, Math.min(1, p * 1.6) * h * 0.92); g.fillRect(x, (h - k) / 2, bw, k); }); }

  /* ---------------------------------------------------------------- Aufbau */
  const seg = (k, v, L) => '<div class="tk-seg" role="group">' + L.map(([x, n]) => '<button type="button" data-tk="' + k + '" data-v="' + x + '" aria-pressed="' + (String(x) === String(v)) + '">' + n + '</button>').join('') + '</div>';
  function takeHtml(x) {
    const s = V.sel === x.id, so = T.solo(); return '<div class="tk-row' + (s ? ' on' : '') + '"><button type="button" class="tk-n" style="--c:' + colOf(x) + '" data-tk="sel" data-k="' + x.id + '" aria-expanded="' + s + '" aria-label="Aufnahme ' + x.n + ': Optionen"><b>' + x.n + '</b><i>⋯</i></button><div class="tk-lane" data-k="' + x.id + '" role="group" aria-label="Aufnahme ' + x.n + ': Stelle antippen oder wischen"><canvas></canvas></div></div>' +
      (s ? '<div class="tk-act"><button type="button" class="tk-b" data-tk="solo" aria-pressed="' + !!(so && so.k === x.id) + '">Nur diese hören</button><button type="button" class="tk-b" data-tk="full">Ganz nehmen</button><button type="button" class="tk-b" data-tk="nud" data-v="-0.01" aria-label="10 Millisekunden früher">◀ früher</button><button type="button" class="tk-b" data-tk="nud" data-v="0.01" aria-label="10 Millisekunden später">später ▶</button><button type="button" class="tk-b tk-del" data-tk="del">Löschen</button></div>' : '');
  }
  function setHtml() {
    if (!V.set) return ''; const c = SunRec.cfg, L = SunRec.lat(), M = mics();
    return '<div class="tk-sheet" role="group" aria-label="Einstellungen"><div class="tk-sh"><b>Einstellungen</b><button type="button" class="tk-x" data-tk="set" aria-label="Einstellungen schließen">' + SV('<path d="M6 6l12 12M18 6 6 18"/>') + '</button></div>' +
      '<div class="tk-s"><b>Vorlauf</b>' + seg('pre', c.pre, [['klick', '4 Klicks'], ['song', '1 Takt Song'], ['aus', 'Aus']]) + '</div>' +
      '<div class="tk-s"><b>Verzögerung ausgleichen</b><small>Kopfhörer und Mikrofon brauchen einen Moment, bei Bluetooth deutlich länger. „Messen“ spielt ein paar Klicks: Kopfhörer abziehen oder die Hörmuschel ans Mikrofon halten.</small><div class="tk-line"><input type="range" class="daw-slider rose-thumb" id="tk-lat" min="0" max="450" step="1" value="' + Math.round(L * 1000) + '" aria-label="Verzögerung in Millisekunden"><b id="tk-latv">' + ms(L) + '</b></div><div class="tk-line"><button type="button" class="tk-b" data-tk="meas"' + (V.meas ? ' disabled' : '') + '>' + (V.meas ? 'Messe …' : 'Messen') + '</button><button type="button" class="tk-b" data-tk="auto" aria-pressed="' + (c.lat == null) + '">Automatisch</button></div></div>' +
      '<button type="button" class="tk-sw" data-tk="aec" role="switch" aria-checked="' + !!c.aec + '"><span></span><span><b>Ohne Kopfhörer aufnehmen</b><small>Rechnet den Song aus dem Mikrofon heraus. Die Stimme klingt dabei etwas schlechter.</small></span></button>' +
      '<div class="tk-s"><b>Spur</b><div class="tk-line tk-wrap">' + M.map(t => '<button type="button" class="tk-b" data-tk="track" data-v="' + esc(t.id) + '" aria-pressed="' + (t.id === V.id) + '">' + esc(t.name) + '</button>').join('') + '<button type="button" class="tk-b" data-tk="new">+ Neue Mikrofon-Spur</button></div></div>' +
      '<div class="tk-s"><b>Fertig?</b><small>Legt das Ergebnis als normale Audio-Spur an, z. B. für Jam oder den Clip-Editor. Die Aufnahmen bleiben erhalten.</small><button type="button" class="tk-b" data-tk="bounce"' + (tr() && (tr().clips || []).length ? '' : ' disabled') + '>Als Audio-Spur ablegen</button></div></div>';
  }
  function paint() {
    if (!root) return; const t = tr(); if (!t) { close(); return; } const R = SunRec.active(), L = near(), P = parts(), r = range(), c = SunRec.cfg; sig = '';
    q('.tk-tn').textContent = t.name; q('[data-tk=tune]').setAttribute('aria-pressed', String(!!(t.tune && t.tune.on))); q('.tk-parts').innerHTML = '<button type="button" class="tk-p" data-tk="part" data-v="" aria-pressed="' + !V.part + '">Ab ' + fmt(V.part ? dawState.playheadSec : V.fa) + '</button>' + P.map(p => '<button type="button" class="tk-p" data-tk="part" data-v="' + esc(p.id) + '" aria-pressed="' + (p.id === V.part) + '" style="--c:' + (/^#[0-9a-f]{3,8}$/i.test(p.color || '') ? p.color : '#94a3b8') + '"><i></i>' + esc(p.name) + (T.list(t).some(x => inPart(x, p.a, p.z)) ? '<em></em>' : '') + '</button>').join('');
    text(R); q('.tk-list').innerHTML = (L.length ? '<div class="tk-row tk-res"><span class="tk-n tk-nr"><b>Ergebnis</b></span><div class="tk-lane"><canvas></canvas></div></div>' : '') + (R ? '<div class="tk-row tk-live"><span class="tk-n tk-nr"><b>●</b></span><div class="tk-lane"><canvas></canvas></div></div>' : '') + L.map(takeHtml).join('') +
      (L.length || R ? '' : '<div class="tk-empty"><b>Noch keine Aufnahme' + (V.part ? ' in diesem Teil' : ' ab dieser Stelle') + '</b><span>' + (V.part ? 'Tippe auf „Aufnehmen“. Die App zählt vor, spielt „' + esc((P.find(p => p.id === V.part) || {}).name || '') + '“ und nimmt dich dabei auf.' : 'Tippe auf „Aufnehmen“ oder wähle oben einen Songteil.') + ' Mit Kopfhörern wird es am saubersten.</span></div>');
    q('.tk-tools').hidden = !(L.length > 1); q('.tk-tools').innerHTML = seg('grid', V.grid, [[1, 'Takt'], [2, '½ Takt'], [4, 'Schlag']]) + '<span>Antippen oder wischen: diese Stelle nehmen</span>';
    q('.tk-set').innerHTML = setHtml(); const rec = q('[data-tk=rec]'); rec.classList.toggle('on', !!R); rec.innerHTML = R ? '<i>■</i>' + (R.state === 'auf' ? 'Fertig' : 'Abbrechen') : '<i>●</i>Aufnehmen';
    const rep = q('[data-tk=rep]'); rep.setAttribute('aria-pressed', String(!!(c.rep && V.part))); rep.disabled = !V.part || !!R; q('[data-tk=play]').disabled = !!R || !L.length; ui(); draw();
  }
  /* Songtext mitlaufen lassen; während der Aufnahme bekommt er den Platz der Aufnahmen */
  function text(R) {
    const X = window.SunText, box = q('.tk-ly'), on = X && SunRec.cfg.txt !== false, L = on ? X.lines(V.part || null) : [], key = V.part + '|' + L.map(l => l.x + l.a.toFixed(2)).join('|'); box.hidden = !L.length; root.classList.toggle('rec', !!R); root.classList.toggle('mt', !!L.length);
    q('[data-tk=text]').setAttribute('aria-pressed', String(!!L.length)); if (!L.length) { roll = null; rkey = ''; box.innerHTML = ''; return; } if (!roll || key !== rkey) { rkey = key; roll = X.Roll(box, { pick: l => { if (SunRec.active()) return; if (dawState.isPlaying) audioEngine.seek(l.a); else { dawState.playheadSec = l.a; V.loop = !!V.part; audioEngine.play(); } } }); roll.set(V.part || null); }
  }
  function ui() {   /* alles, was sich beim Abspielen bewegt */
    if (!root || root.hidden) return; if (roll) roll.tick(); const R = SunRec.active(), r = range(), p = R ? SunRec.pos() : dawState.playheadSec, el = q(R ? '.tk-live .tk-lane' : '.tk-lane'), ph = q('.tk-ph'), x = el ? (p - r.va) / (r.vz - r.va) : -1; if (R && r.free) { const s = r.vz.toFixed(2); if (s !== sig) { sig = s; draw(); } }
    ph.hidden = !el || x < 0 || x > 1; if (!ph.hidden) { ph.style.height = q('.tk-list').offsetHeight + 'px'; ph.style.transform = 'translateX(' + (el.offsetLeft + x * el.clientWidth).toFixed(1) + 'px)'; }
    const l = SunRec.level(), m = q('.tk-vu i'), v = R ? clamp(1 + 20 * Math.log10(Math.max(1e-4, l.peak)) / 54, 0, 1) : 0; m.style.transform = 'scaleX(' + v.toFixed(3) + ')'; m.classList.toggle('hot', l.peak > 0.97);
    let s = V.msg; if (R) { if (R.state === 'auf') { const b = p < R.a ? 0 : Math.floor((p - R.a) / (4 * beat()) + 1e-6) + 1; s = (R.rep || R.round > 1 ? 'Runde ' + R.round + ' · ' : '') + (p < R.a ? 'Gleich geht es los …' : 'Takt ' + b + (R.end < 1e9 && !r.free ? ' von ' + Math.round((R.z - R.a) / (4 * beat())) : '') + ' · ' + fmt(Math.max(0, p - R.a))); if (l.peak > 0.97) s = 'Zu laut: etwas weiter weg vom Mikrofon.'; } else if (R.state === 'vor') { const d = Math.ceil((R.t0 - audioEngine.ctx.currentTime) / beat() - 0.05); s = R.from < R.a ? 'Vorlauf …' : d > 0 && d < 5 ? 'Los in ' + d + ' …' : 'Bereit …'; } else s = R.state === 'pause' ? 'Nächste Runde …' : 'Mikrofon wird geöffnet …'; }
    const e = q('.tk-msg'); if (e.textContent !== s) e.textContent = s; const b = q('[data-tk=play]'), on = dawState.isPlaying && !R, tx = on ? '■' : '▶'; if (b.firstChild.textContent !== tx) { b.firstChild.textContent = tx; b.setAttribute('aria-pressed', String(on)); }
    if (R) live(); else if (V.loop && dawState.isPlaying && p >= r.vz) audioEngine.seek(r.va); if (V.loop && !dawState.isPlaying && !R) V.loop = false;
  }
  let last = 0; function loop(t) { raf = 0; if (!root || root.hidden) return; if (t - last > 30) { last = t; try { ui(); } catch (e) { console.warn(e); } } raf = requestAnimationFrame(loop); }

  /* ---------------------------------------------------------------- Bedienung */
  const hear = () => { draw(); if (dawState.isPlaying) audioEngine.seek(dawState.playheadSec); };
  function play(on) { if (!on) { V.loop = false; audioEngine.stop(false); return; } const r = range(); V.loop = true; if (dawState.isPlaying) audioEngine.seek(r.va); else { dawState.playheadSec = r.va; audioEngine.play(); } }
  async function record() {
    if (SunRec.active()) { SunRec.stop(); return; } const r = range(); V.msg = ''; V.set = false; V.loop = false; if (r.free && !dawState.isPlaying) V.fa = r.a;
    if (r.free && dawState.isPlaying) V.fa = Math.max(0, Math.floor(dawState.playheadSec / (4 * beat()))) * 4 * beat();
    const p = SunRec.start({ id: V.id, a: r.a, z: r.free ? null : r.z, rep: SunRec.cfg.rep, on: (k, d) => {
      if (!root) return; if (k === 'fehler') { V.msg = d; paint(); } else if (k === 'pos') return; else if (k === 'take') { V.sel = ''; V.msg = d ? 'Aufnahme ' + d.n + ' gespeichert.' + (d.pk < 0.01 ? ' Es ist fast nichts zu hören: Ist das richtige Mikrofon aktiv?' : d.pk > 0.985 ? ' Sie ist übersteuert, geh etwas weiter weg.' : '') : 'Zu kurz, nichts gespeichert.'; paint(); } else paint();
    } }); paint(); await p;
  }
  function click(e) {
    const b = e.target.closest('[data-tk]'); if (!b) return; const k = b.dataset.tk, t = tr(), c = SunRec.cfg, R = SunRec.active(); if (R && !/^(rec|close)$/.test(k)) return;
    if (k === 'text') { if (!SunText.has()) { TextUI.open({ tab: 'ganz', after: () => { SunRec.cfg.txt = true; SunRec.store(); paint(); } }); return; } SunRec.cfg.txt = SunRec.cfg.txt === false; SunRec.store(); if (SunRec.cfg.txt && V.part && !SunText.lines(V.part).length) V.msg = 'Für diesen Teil steht noch kein Text da (☰ → Songtext).'; paint(); }
    else if (k === 'tune') { if (!T.list(t).length) { V.msg = 'Nimm zuerst etwas auf, dann kannst du die Tonhöhe korrigieren.'; paint(); return; } if (dawState.isPlaying) play(false); TuneUI.open(V.id, () => { if (root) paint(); }); }
    else if (k === 'close') { if (R) SunRec.stop(); else close(); } else if (k === 'rec') record(); else if (k === 'play') { if (T.solo() && !V.sel) T.setSolo(null); play(!dawState.isPlaying); }
    else if (k === 'part') { if (dawState.isPlaying) audioEngine.stop(false); V.part = b.dataset.v; if (!V.part) V.fa = Math.max(0, Math.round(dawState.playheadSec / (4 * beat()) - 0.3) * 4 * beat()); V.sel = ''; V.msg = ''; T.setSolo(null); paint(); }
    else if (k === 'rep') { c.rep = !c.rep; SunRec.store(); V.msg = c.rep ? 'Runden an: Der Teil wiederholt sich, jede Runde wird eine eigene Aufnahme.' : 'Runden aus: eine Aufnahme, dann ist Schluss.'; paint(); }
    else if (k === 'grid') { V.grid = +b.dataset.v; paint(); } else if (k === 'set') { V.set = !V.set; paint(); } else if (k === 'pre') { c.pre = b.dataset.v; SunRec.store(); paint(); }
    else if (k === 'sel') { V.sel = V.sel === b.dataset.k ? '' : b.dataset.k; if (T.solo()) { T.setSolo(null); hear(); } paint(); }
    else if (k === 'solo') { const s = T.solo(); T.setSolo(s && s.k === V.sel ? null : { id: V.id, k: V.sel }); if (T.solo() && !dawState.isPlaying) play(true); else hear(); paint(); }
    else if (k === 'full') { const r = range(); T.whole(t, V.sel, r.a, r.z); hear(); paint(); }
    else if (k === 'nud') { const x = T.take(t, V.sel); window.__dawPushUndo && __dawPushUndo(); T.nudge(t, x.id, +b.dataset.v); x.nu = Math.round(((x.nu || 0) + +b.dataset.v) * 1000) / 1000; V.msg = 'Aufnahme ' + x.n + ': ' + (x.nu ? ms(Math.abs(x.nu)) + (x.nu < 0 ? ' früher' : ' später') : 'an ihrer ursprünglichen Stelle'); hear(); paint(); }
    else if (k === 'del') { const x = T.take(t, V.sel); T.remove(t, x.id); V.sel = ''; V.msg = 'Aufnahme ' + x.n + ' gelöscht. „Zurück“ holt sie wieder.'; hear(); paint(); }
    else if (k === 'undo') { if (dawState.isPlaying) play(false); window.__dawUndo && __dawUndo(true); if (!tr()) { close(); return; } V.sel = ''; paint(); }
    else if (k === 'aec') { c.aec = !c.aec; SunRec.store(); SunRec.closeMic(); paint(); } else if (k === 'auto') { c.lat = null; SunRec.store(); paint(); }
    else if (k === 'meas') { V.meas = true; paint(); SunRec.measure().then(v => { V.msg = v == null ? 'Messung nicht eindeutig. Lautstärke hoch, ruhiger Raum, Lautsprecher oder Hörmuschel nah ans Mikrofon.' : 'Gemessen: ' + ms(v) + '. Neue Aufnahmen werden damit ausgerichtet.'; }).catch(e2 => { V.msg = 'Messen geht nicht: ' + (e2 && e2.message); }).finally(() => { V.meas = false; if (root) paint(); }); }
    else if (k === 'track') { V.id = b.dataset.v; V.sel = ''; T.adopt(tr()); paint(); } else if (k === 'new') { window.__dawPushUndo && __dawPushUndo(); V.id = mk().id; V.sel = ''; paint(); }
    else if (k === 'bounce') { V.set = false; if (dawState.isPlaying) play(false); T.bounce(t).then(n => { V.msg = n ? 'Spur „' + n.name + '“ angelegt, die Mikrofon-Spur ist jetzt stumm.' : 'Noch nichts zum Ablegen.'; paint(); }); }
  }
  /* Wischen auf einer Aufnahme: Zellen des Rasters wählen · Griffe im Ergebnis: Schnitt frei verschieben */
  function bind() {
    let d = null; const list = q('.tk-list'), tAt = (el, x) => { const b = el.getBoundingClientRect(), r = range(); return clamp((x - b.left) / b.width, 0, 0.9999) * (r.vz - r.va) + r.va; };
    list.addEventListener('pointerdown', e => {
      if (SunRec.active() || d) return; const h = e.target.closest('.tk-h'), l = e.target.closest('.tk-lane');
      if (h) { e.preventDefault(); window.__dawPushUndo && __dawPushUndo(); d = { h: +h.dataset.i, el: h.parentNode, id: e.pointerId }; h.classList.add('on'); } else if (l && l.dataset.k) { const C = cells(range()), t = tAt(l, e.clientX), i = Math.max(0, C.findIndex((c, k) => t >= c && t < C[k + 1])); d = { k: l.dataset.k, el: l, C, i, j: i, id: e.pointerId, x: e.clientX }; show(); } else if (l) { const t = tAt(l, e.clientX); d = { seek: t, id: e.pointerId, x: e.clientX, y: e.clientY }; }
      if (d && !d.seek) try { list.setPointerCapture(e.pointerId); } catch (_) {}
    });
    const show = () => draw({ k: d.k, a: d.C[Math.min(d.i, d.j)], z: d.C[Math.max(d.i, d.j) + 1] });
    list.addEventListener('pointermove', e => { if (!d || d.id !== e.pointerId) return; if (d.h != null) { T.moveCut(tr(), d.h, tAt(d.el, e.clientX)); draw(); } else if (d.k) { const t = tAt(d.el, e.clientX), j = d.C.findIndex((c, k) => t >= c && t < d.C[k + 1]); if (j >= 0 && j !== d.j) { d.j = j; show(); } } });
    const end = (e, ok) => { if (!d || d.id !== e.pointerId) return; const o = d; d = null; if (o.h != null) { T.build(tr()); paint(); hear(); } else if (o.k) { if (ok) T.pick(tr(), o.k, o.C[Math.min(o.i, o.j)], o.C[Math.max(o.i, o.j) + 1], beat(), range().a, range().z); paint(); hear(); } else if (ok && Math.hypot(e.clientX - o.x, e.clientY - o.y) < 10) audioEngine.seek(o.seek); };
    list.addEventListener('pointerup', e => end(e, true)); list.addEventListener('pointercancel', e => end(e, false));
    root.addEventListener('click', click); root.addEventListener('input', e => { if (e.target.id === 'tk-lat') { SunRec.cfg.lat = +e.target.value / 1000; SunRec.store(); q('#tk-latv').textContent = ms(SunRec.cfg.lat); q('[data-tk=auto]').setAttribute('aria-pressed', 'false'); } });
  }
  const onKey = e => { if (e.key !== 'Escape' || !root || document.querySelector('#ly-root,#th-root')) return;   /* ein Fenster darüber schließt zuerst */ e.stopPropagation(); if (SunRec.active()) SunRec.stop(); else if (V.set) { V.set = false; paint(); } else if (V.sel) { V.sel = ''; if (T.solo()) { T.setSolo(null); hear(); } paint(); } else close(); };
  const onSize = () => { if (root) draw(); };
  function mk() { const t = createTrack('mic', ''); audioEngine.ensureTrackNode && audioEngine.ctx && audioEngine.ensureTrackNode(t); renderMultiTrackLanes(); renderVerticalMixer(); return t; }
  async function open(id) {
    if (root) close(); await audioEngine.ensureCtx(); let t = dawState.tracks.find(x => x.id === id && x.type === 'mic') || mics()[0]; if (!t) { window.__dawPushUndo && __dawPushUndo(); t = mk(); }
    V.id = t.id; T.adopt(t); V.sel = ''; V.set = false; V.msg = ''; const P = parts(), ph = dawState.playheadSec; V.part = audioEngine.getContentDurationSec() > 0 && P.length > 1 ? (P.find(p => ph >= p.a - 0.01 && ph < p.z - 0.01) || P[0]).id : ''; V.fa = Math.max(0, Math.round(ph / (4 * beat()) - 0.3) * 4 * beat());
    root = document.createElement('div'); root.id = 'tk-root'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Aufnahmen');
    root.innerHTML = '<div class="tk-hd"><button type="button" class="tk-x" data-tk="close" aria-label="Schließen">' + SV('<path d="M15 5l-7 7 7 7"/>') + '</button><div class="tk-ti"><b>Aufnahmen</b><small class="tk-tn"></small></div><button type="button" class="tk-x tk-tx" data-tk="text" aria-label="Songtext ein- oder ausblenden">' + SV('<path d="M4 6h16M4 11h16M4 16h9"/>') + '</button><button type="button" class="tk-x tk-tx" data-tk="tune" aria-label="Tonhöhe korrigieren">' + SV('<path d="M3 15c2 0 2.5-7 5-7s2.5 8 5 8 3-6 5-6 1.5 2 3 2"/><path d="M3 20h18"/>') + '</button><button type="button" class="tk-x" data-tk="undo" aria-label="Zurück">' + SV('<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>') + '</button><button type="button" class="tk-x" data-tk="set" aria-label="Einstellungen">' + SV('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>') + '</button></div>' +
      '<div class="tk-parts" role="group" aria-label="Songteil"></div><div class="tk-ly" hidden></div><div class="tk-main"><div class="tk-list"></div><i class="tk-ph" hidden></i></div><div class="tk-tools" hidden></div><div class="tk-msg" role="status"></div><div class="tk-vu" aria-hidden="true"><i></i></div>' +
      '<div class="tk-ft"><button type="button" class="tk-b tk-pl" data-tk="play"><i>▶</i> Anhören</button><button type="button" class="tk-rec" data-tk="rec"></button><button type="button" class="tk-b tk-rp" data-tk="rep" aria-label="Runden: Teil wiederholen, jede Runde eine Aufnahme">' + SV('<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>') + ' Runden</button></div><div class="tk-set"></div>';
    roll = null; rkey = ''; document.body.appendChild(root); bind(); document.addEventListener('keydown', onKey, true); window.addEventListener('resize', onSize); paint(); const on = q('.tk-p[aria-pressed=true]'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' }); raf = requestAnimationFrame(loop);
  }
  function close() { if (!root) return; if (SunRec.active()) SunRec.stop(); if (V.loop && dawState.isPlaying) audioEngine.stop(false); V.loop = false; T.setSolo(null); SunRec.closeMic(); cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', onSize); root.remove(); root = null; try { renderArrangementHeaderBar(); renderMultiTrackLanes(); } catch (_) {} }
  window.TakesUI = { open, close, isOpen: () => !!root, paint, state: () => Object.assign({}, V, root ? range() : {}) };
})();
