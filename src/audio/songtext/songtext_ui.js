/* ===== Sunshine@R · Songtext: Fenster (1.96 bis 1.99) ===== Mitlesen · Einsätze (an der Stimme ausrichten, mittippen, Zeit eintippen, Zeitleiste zum Spulen) · Bearbeiten je Songteil, ganzen Text verteilen. Daten: songtext.js, Stimme: stimme.js */
(function () {
  'use strict';
  const { esc, say, clamp } = window.SunUtil, X = window.SunText, V = window.SunVoice, S = () => dawState.sections, beat = () => 60 / dawState.bpm, undo = () => { if (window.__dawPushUndo) window.__dawPushUndo(); };
  const SV = p => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>', I_PLAY = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>', I_STOP = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>';
  let root = null, tab = 'lesen', roll = null, raf = 0, last = 0, Z = null, after = null, busy = 0, src = null, par = false; const q = s => root && root.querySelector(s);
  const col = c => (/^#[0-9a-f]{3,8}$/i.test(c || '') ? c : '#94a3b8'), mmss = t => { t = Math.max(0, t); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); };
  const info = s => { const n = (s.txt || []).length; return s.bars + (s.bars === 1 ? ' Takt' : ' Takte') + (n ? ' · ' + n + (n === 1 ? ' Zeile' : ' Zeilen') + (s.txt.some(l => l.b != null && !l.g) ? ' · Einsätze gesetzt' : s.txt.some(l => l.g) ? ' · geschätzt' : ' · gleichmäßig verteilt') : ''); };
  const playing = () => dawState.isPlaying, stop = () => { if (playing()) audioEngine.stop(false); }, playAt = t => { t = Math.max(0, t); if (playing()) audioEngine.seek(t); else { dawState.playheadSec = t; audioEngine.play(); } };

  function paint() {
    if (!root) return; root.querySelectorAll('.ly-tabs button').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.ly === tab || (tab === 'ganz' && b.dataset.ly === 'teile'))); b.disabled = !!busy; }); const M = q('.ly-main'), F = q('.ly-ft'); roll = null;
    if ((tab === 'lesen' || tab === 'zeit') && !X.has()) { M.innerHTML = '<div class="ly-none"><b>Noch kein Text</b><span>Füge deinen ganzen Songtext ein. Überschriften wie [Verse 1] oder [Chorus] aus Suno ordnet die App den Songteilen zu. Danach hört sie in den Song hinein und findet die Einsätze selbst.</span><button type="button" class="ly-b pri" data-ly="ganz">Text einfügen</button></div>'; F.innerHTML = ''; return; }
    if (tab === 'zeit') paintZeit();
    else if (tab === 'lesen') { M.innerHTML = '<div class="ly-view"></div>'; roll = X.Roll(M.firstChild, { pick: l => playAt(l.a) }); roll.set(); F.innerHTML = '<button type="button" class="ly-b pri" data-ly="play"><i>▶</i> Abspielen</button><button type="button" class="ly-b" data-ly="rec">● Aufnehmen</button>'; }
    else if (tab === 'ganz') {
      M.innerHTML = '<label class="ly-big"><span>Kopiere deinen Text aus Suno hierher, mit den Überschriften in eckigen Klammern, z. B. [Verse 1] oder [Chorus]. Regieanweisungen wie [sad voice] lässt die App weg. Ohne Überschriften trennt eine Leerzeile die Teile.</span><textarea id="ly-all" spellcheck="false" autocapitalize="sentences" placeholder="[Verse 1]&#10;Erste Zeile …&#10;Zweite Zeile …&#10;&#10;[Chorus]&#10;…">' + esc(X.plain()) + '</textarea></label>' + (V.pick() == null && SunParts.needsFit && SunParts.needsFit() ? '<div class="ly-tip">Der Songaufbau ist noch nicht erkannt. Mach das zuerst, dann landet jede Zeile im richtigen Teil. <button type="button" class="ly-b" data-ly="bau">Songaufbau öffnen</button></div>' : '');
      F.innerHTML = '<button type="button" class="ly-b" data-ly="teile">Abbrechen</button><button type="button" class="ly-b pri" data-ly="spread">' + (V.pick() != null ? 'Übernehmen und ausrichten' : 'Auf die Teile verteilen') + '</button>';
    } else {
      M.innerHTML = '<div class="ly-list"><div class="ly-line"><button type="button" class="ly-b" data-ly="ganz">Ganzen Text ' + (X.has() ? 'bearbeiten' : 'einfügen') + '</button>' + (X.has() ? '<button type="button" class="ly-b" data-ly="copy">Kopieren</button>' : '') + '</div>' + S().map(s => '<div class="ly-c" data-id="' + esc(s.id) + '" style="--c:' + col(s.color) + '"><div class="ly-ch"><i></i><b>' + esc(s.name) + '</b><small>' + info(s) + '</small></div><textarea rows="' + Math.max(2, (s.txt || []).length + 1) + '" spellcheck="false" aria-label="Text für ' + esc(s.name) + '" placeholder="Text für diesen Teil">' + esc((s.txt || []).map(l => l.x).join('\n')) + '</textarea>' +
        ((s.txt || []).length ? '<div class="ly-line"><button type="button" class="ly-b" data-ly="tap">Einsätze ändern</button>' + (s.txt.some(l => l.b != null) ? '<button type="button" class="ly-b" data-ly="even">Gleichmäßig verteilen</button>' : '') + '</div>' : '') + '</div>').join('') + '</div>'; F.innerHTML = '';
    }
    tick();
  }

  /* ---------------------------------------------------------------- Einsätze: Liste aller Zeilen; nx = Zeile, die als Nächstes getippt wird */
  /* nächste Zeile, die getippt werden soll: jede oder nur die erste jedes Absatzes */
  const head = i => { const L = Z.L, l = L[i]; return !!l && (!!l.n || !i || (!l.i && !L.some(o => o.n))); }, from = i => { if (par) while (i < Z.L.length && !head(i)) i++; return i; };
  const fresh = () => ({ L: X.lines(), nx: 0, sel: -1, cur: -2, hold: new Set(), log: [], free: 0, dirty: false, scrub: false, drag: null, down: null, flash: -1, ver: 0 });
  const dur = () => Math.max(1, audioEngine.getContentDurationSec()), at = t => { const i = Z.L.findIndex(l => l.a >= t - 0.1); return from(i < 0 ? Z.L.length : i); };
  /* Start der großen Taste: die selbst gewählte Stelle, sonst ein Takt vor der Zeile */
  const startAt = () => { const l = Z.L[Z.nx], p = Z.L[Z.nx - 1]; return Z.scrub || !l ? dawState.playheadSec : Math.max(0, !l.set && p && p.set ? p.a : l.a - 4 * beat()); };
  function paintZeit() {
    if (!Z) Z = fresh(); const T = V.tracks(), g = src && T.some(t => String(t.id) === src) ? src : (src = V.pick() != null ? String(V.pick()) : null);
    q('.ly-main').innerHTML = '<div class="ly-top">' + (T.length ? '<div class="ly-auto"><select aria-label="Gesangsspur"' + (busy ? ' disabled' : '') + '>' + (g ? '' : '<option value="">Spur mit Gesang wählen</option>') + T.map(t => '<option value="' + esc(String(t.id)) + '"' + (String(t.id) === g ? ' selected' : '') + '>' + esc(t.name || 'Spur') + '</option>').join('') + '</select><button type="button" class="ly-b' + (Z.L.some(l => l.set) ? '' : ' pri') + '" data-ly="auto"' + (busy ? ' disabled' : '') + '>' + (busy ? 'Hört zu …' : 'An der Stimme ausrichten') + '</button></div>' : '') + (busy ? '' : '<div class="ly-fix"></div>') + '</div>' + (busy ? '' : '<div class="ly-hint"></div>') + '<div class="ly-zl"></div>' + (busy ? '' : '<div class="ly-pos"><button type="button" class="ly-b" data-ly="zr" aria-label="3 Sekunden zurück">−3 s</button><div class="ly-wave" role="slider" tabindex="0" aria-label="Stelle im Song" aria-valuemin="0"><canvas></canvas><b></b></div><button type="button" class="ly-b" data-ly="zq" aria-label="3 Sekunden vor">+3 s</button></div>');
    q('.ly-ft').innerHTML = '<button type="button" class="ly-b ly-sq" data-ly="zb" aria-label="Letzten Einsatz zurücknehmen">' + SV('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>') + '</button><button type="button" class="ly-hit" data-hit><small></small><b></b></button><button type="button" class="ly-b ly-sq" data-ly="zp" aria-label="Abspielen"></button>';
    const zl = q('.ly-zl'); ['pointerdown', 'wheel'].forEach(n => zl.addEventListener(n, () => { if (Z) Z.free = Date.now(); }, { passive: true })); wave(); rows(); scrollTo(Z.sel >= 0 ? Z.sel : Z.nx, true); foot(); if (g && !busy) setTimeout(() => { if (root && tab === 'zeit' && !busy) V.warm(g); }, 400);
  }
  function fixRow() { const f = q('.ly-fix'); if (!f) return; const n = Z.L.filter(l => l.f).length, h = '<button type="button" class="ly-b" data-ly="za" aria-pressed="' + par + '">Nur Absatzanfänge tippen</button><span>' + (n ? n + ' gesetzt' : '') + '</span>' + (n ? '<button type="button" class="ly-b" data-ly="zl">Lösen</button>' : ''); if (f._h !== h) { f._h = h; f.innerHTML = h; } }
  /* Zeit einer Zeile zum Eintippen: Minuten und Sekunden getrennt, weil Zahlentastaturen keinen Doppelpunkt haben */
  const timeBox = l => { const c = Math.round(l.a * 100); return '<div class="ly-line ly-tm"><span>Beginnt bei</span><input type="text" inputmode="numeric" data-tm="m" maxlength="5" autocomplete="off" aria-label="Minuten" value="' + Math.floor(c / 6000) + '"><b>:</b><input type="text" inputmode="decimal" data-tm="s" maxlength="8" autocomplete="off" aria-label="Sekunden" value="' + (c % 6000 / 100).toFixed(2).padStart(5, '0').replace('.', ',') + '"></div>'; };
  function rows() {
    const zl = q('.ly-zl'); if (!zl) return; Z.ver++; fixRow(); let s = ''; const nm = id => (S().find(x => x.id === id) || {}).name || '';
    zl.innerHTML = Z.L.map((l, i) => { const h = l.sec !== s ? '<div class="ly-h">' + esc(nm(l.sec)) + '</div>' : ''; s = l.sec; return h + '<div class="ly-z' + (l.set ? '' : ' est') + (l.u ? ' uns' : '') + (l.f ? ' fix' : '') + (i === Z.sel ? ' sel' : '') + (i === Z.flash ? ' fl' : '') + '" data-i="' + i + '"><button type="button" class="ly-zt" data-ly="zs"><small>' + (l.set ? '' : '~') + mmss(l.a) + '</small><span>' + esc(l.x) + '</span>' + (l.u ? '<i title="In der Stimme nicht sicher gefunden">?</i>' : '') + '</button>' + (i === Z.sel ? timeBox(l) + '<div class="ly-line"><button type="button" class="ly-b" data-ly="zv">Früher</button><button type="button" class="ly-b" data-ly="zn">Später</button><button type="button" class="ly-b" data-ly="zh">Anhören</button>' + (l.u || Z.L.some(o => o.u) ? '<button type="button" class="ly-b pri" data-ly="zo">' + (l.u ? 'Passt' : 'Weiter') + '</button>' : '') + '</div>' : '') + '</div>'; }).join(''); Z.cur = -2; Z.flash = -1;
  }
  function scrollTo(i, now) { const zl = q('.ly-zl'), e = zl && zl.querySelector('.ly-z[data-i="' + Math.min(i, Z.L.length - 1) + '"]'); if (e) zl.scrollTo({ top: e.offsetTop - zl.clientHeight * 0.32, behavior: now ? 'auto' : 'smooth' }); }
  /* nur rollen, wenn die Zeile sonst nicht zu sehen wäre: beim Antippen darf die Liste nicht wegspringen */
  function ensure(i) { const zl = q('.ly-zl'), e = zl && zl.querySelector('.ly-z[data-i="' + i + '"]'); if (e && (e.offsetTop < zl.scrollTop + 4 || e.offsetTop + e.offsetHeight > zl.scrollTop + zl.clientHeight * 0.9)) scrollTo(i); }
  function foot() {
    const b = q('[data-hit]'); if (!b || !Z) return; const l = Z.L[Z.nx], p = playing(), a = busy ? 'Einen Moment' : !l ? 'Alle Zeilen durch' : p ? 'Tippen, wenn diese Zeile beginnt' : 'Ab ' + mmss(startAt()) + ' abspielen und mittippen', x = busy ? 'Die App hört sich die Stimme an' : l ? l.x : 'Fertig, mitlesen'; if (b.firstChild.textContent !== a) b.firstChild.textContent = a; if (b.lastChild.textContent !== x) b.lastChild.textContent = x; b.classList.toggle('go', p && !!l && !busy); b.disabled = !!busy;
    const k = q('[data-ly=zp]'); if (k.dataset.p !== String(p)) { k.dataset.p = String(p); k.innerHTML = p ? I_STOP : I_PLAY; k.setAttribute('aria-label', p ? 'Stopp' : 'Abspielen'); } q('[data-ly=zb]').disabled = !Z.log.length || !!busy; const zl = q('.ly-zl'); zl.querySelectorAll('.ly-z.nx').forEach(e => { if (+e.dataset.i !== Z.nx) e.classList.remove('nx'); }); const n = zl.querySelector('.ly-z[data-i="' + Z.nx + '"]'); if (n) n.classList.add('nx');
    const h = q('.ly-hint'), t = p ? 'Song läuft: Tippe auf eine Zeile, sobald sie beginnt.' : 'Zeile antippen, um ihre Zeit zu ändern.'; if (h && h.textContent !== t) { h.textContent = t; h.classList.toggle('go', p); }
  }
  const snapTxt = () => S().map(s => (s.txt ? JSON.stringify(s.txt) : null)), loadTxt = t => S().forEach((s, i) => { if (t[i]) s.txt = JSON.parse(t[i]); else delete s.txt; });
  function log(nx, back) { Z.log.push({ t: snapTxt(), n: S().length, nx, back }); if (Z.log.length > 200) Z.log.shift(); }
  /* Zeile i beginnt bei t und ist damit von Hand gesetzt. Zeilen ohne eigenen Einsatz legt die Schätzung neu dahinter, statt sie zusammenzuschieben. */
  function setTime(i, t, back) {
    log(i, back); if (!Z.dirty) { undo(); Z.dirty = true; } const T = X.timed(Z.L), o = T[i], was = o.t, g0 = o.g; o.t = Math.max(0, t); o.f = 1; delete o.u; delete o.g; if (was == null || g0 || Math.abs(was - o.t) > beat()) o.d = 0; else if (o.d) o.d = Math.max(0, o.d + was - o.t);
    SunFlow.around(T, i, X.flowCtx()); Z.hold.delete(i); const n = Z.L.filter(l => l.set).length; X.place(T); Z.L = X.lines(); Z.flash = i; rows(); return n - Z.L.filter(l => l.set).length + (was != null && !g0 ? 0 : 1);   /* so viele Nachbarn sind jetzt nur noch geschätzt */
  }
  function hit(e) {
    if (!Z || busy) return; const l = Z.L[Z.nx]; if (!l) { stop(); tab = 'lesen'; paint(); return; }
    if (!playing()) { const t = startAt(); Z.hold.add(Z.nx); Z.sel = -1; rows(); Z.free = 0; Z.scrub = false; playAt(t); foot(); return; }
    const h = now(e); mark(Z.nx, h, h); Z.free = 0; scrollTo(Z.nx); foot();
  }
  const now = e => X.heard() - clamp((performance.now() - e.timeStamp) / 1000 || 0, 0, 0.1);
  /* Zeile i beginnt in diesem Moment (h = gehörte Stelle), danach ist die nächste dran */
  function mark(i, h, back) {
    let t = V.snap(h);
    if (t == null) { const a = SunArr.at(0), b = (h - a) / beat(), r = Math.round(b * 2) / 2; t = a + (Math.abs(b - r) <= 0.2 ? r : Math.round(b * 4) / 4) * beat(); }   /* ohne Stimme: aufs Raster */
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (_) {} Z.sel = -1; const n = setTime(i, t, back); Z.nx = from(i + 1); return n;
  }
  const moved = n => say((n === 1 ? 'Eine Zeile daneben lag im Weg und ist' : n + ' Zeilen daneben lagen im Weg und sind') + ' jetzt nur noch geschätzt („~“). Der Pfeil unten links nimmt es zurück.', 'info');
  /* Song läuft, irgendeine Zeile angetippt */
  function tapRow(i) { const d = Z.down, h = d && d.i === i && performance.now() - d.at < 1500 ? d.t : X.heard(), n = mark(i, h, null); if (n > 2) moved(n); Z.hold.add(Z.nx); ensure(Z.nx < Z.L.length ? Z.nx : i); foot(); }
  /* Zeit von Hand eingetippt: „0“ : „36,4“, auch „1:36,4“ in einem Feld */
  function typed(row) {
    const i = +row.dataset.i, l = Z.L[i], g = k => row.querySelector('[data-tm=' + k + ']').value.trim().replace(',', '.'), P = g('s').split(':'), num = v => (/^\d+(\.\d*)?$|^\.\d+$/.test(v) ? +v : v === '' ? 0 : NaN), t = (P.length > 1 ? num(P[0]) : num(g('m'))) * 60 + num(P[P.length - 1]);
    if (!isFinite(t)) { rows(); say('Das ist keine Zeit. Beispiel: 1 und 36,4 für 1:36,4.', 'warn'); return; } if (t > dur()) { rows(); say('Der Song ist nur ' + mmss(dur()) + ' lang.', 'warn'); return; } if (Math.abs(t - Math.round(l.a * 100) / 100) < 0.005) return;
    const n = setTime(i, t, null); Z.nx = i; Z.hold.add(i); Z.scrub = false; ensure(i); foot(); if (n > 0) moved(n);
  }

  /* ---------------------------------------------------------------- Zeitleiste: ganzer Song mit Gesang, Einsätzen und Abspielstelle; ziehen = spulen */
  let base = null, sig = '', drawn = '';
  function wave() {
    const w = q('.ly-wave'); sig = drawn = ''; if (!w) return; const pos = e => { const r = w.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * dur(); };
    w.addEventListener('pointerdown', e => { if (!Z) return; e.preventDefault(); try { w.setPointerCapture(e.pointerId); } catch (_) {} Z.drag = pos(e); goto(Z.drag, false); });
    w.addEventListener('pointermove', e => { if (Z && Z.drag != null) { Z.drag = pos(e); goto(Z.drag, false); } }); const up = e => { if (Z && Z.drag != null) { const t = e.type === 'pointerup' ? pos(e) : Z.drag; Z.drag = null; goto(t, true); } }; w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
    w.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); goto(X.heard() + d, true); } });
  }
  function goto(t, done) { t = clamp(t, 0, dur()); if (done) audioEngine.seek(t); else if (!playing()) dawState.playheadSec = t; Z.scrub = !playing(); Z.nx = at(t); if (done) Z.hold.add(Z.nx); Z.free = 0; scrollTo(Z.nx, true); drawPos(); foot(); }
  function drawPos() {
    const w = q('.ly-wave'); if (!w || !Z) return; const c = w.firstChild, W = w.clientWidth, H = w.clientHeight, r = Math.min(3, window.devicePixelRatio || 1), D = dur(), p = Z.drag != null ? Z.drag : clamp(X.heard(), 0, D); if (!W || !H) return; const v = V.wave(src, W >> 1, D), k = [W, H, r, D, Z.ver, Z.nx, v.k].join('|');
    if (k !== sig) {
      sig = k; drawn = ''; base = base || document.createElement('canvas'); c.width = base.width = Math.round(W * r); c.height = base.height = Math.round(H * r); const g = base.getContext('2d'); g.scale(r, r); const ac = getComputedStyle(root).getPropertyValue('--daw-accent').trim() || '34 211 238', a = o => 'rgb(' + ac + ' / ' + o + ')'; g.fillStyle = 'rgba(195,203,243,.42)'; for (let i = 0; i < v.w.length; i++) { const h = Math.max(1, v.w[i] * (H - 16)); g.fillRect(i * 2, 4 + (H - 16 - h) / 2, 1.3, h); }
      Z.L.forEach((l, i) => { const x = l.a / D * W, n = i === Z.nx; g.fillStyle = l.f ? a(1) : l.u ? '#f59e0b' : l.set ? 'rgba(238,241,255,.75)' : 'rgba(238,241,255,.3)'; g.fillRect(x - 0.75, n ? 2 : H - 10, 1.5, n ? H - 4 : 8); });
    }
    const x = Math.round(p / D * W * r); if (drawn !== x) { drawn = x; const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(base, 0, 0); g.fillStyle = '#fff'; g.fillRect(clamp(x - r, 0, c.width - 2 * r), 0, 2 * r, c.height); }
    const t = mmss(p) + ' / ' + mmss(D); if (w.lastChild.textContent !== t) { w.lastChild.textContent = t; w.setAttribute('aria-valuenow', String(Math.round(p))); w.setAttribute('aria-valuemax', String(Math.round(D))); w.setAttribute('aria-valuetext', mmss(p)); }
  }
  /* „Passt“: Zeile ist geprüft, weiter zur nächsten unsicheren und gleich anhören */
  function okay(i) {
    if (Z.L[i].u) { log(i, null); if (!Z.dirty) { undo(); Z.dirty = true; } const l = Z.L[i], s = S().find(x => x.id === l.sec); if (s && s.txt[l.i]) { delete s.txt[l.i].u; s.txt[l.i].f = 1; } Z.L = X.lines(); } let n = Z.L.findIndex((l, k) => l.u && k > i); if (n < 0) n = Z.L.findIndex(l => l.u);
    if (n < 0) { Z.sel = -1; rows(); foot(); stop(); say('Alle unsicheren Zeilen geprüft.', 'success'); return; } Z.sel = Z.nx = n; Z.hold.add(n); Z.free = 0; rows(); scrollTo(n); playAt(Z.L[n].a - 2 * beat()); foot();
  }
  function back() { const g = Z.log.pop(); if (!g) return; if (g.n !== S().length) { Z.log = []; say('Der Songaufbau hat sich geändert, das lässt sich hier nicht mehr zurücknehmen.', 'warn'); return foot(); } loadTxt(g.t); Z.L = X.lines(); Z.nx = Math.min(g.nx, Z.L.length); Z.hold.add(Z.nx); rows(); if (g.back != null) { Z.free = 0; scrollTo(Z.nx); } else ensure(Z.nx); if (playing() && g.back != null) audioEngine.seek(Math.max(0, g.back - 4 * beat())); foot(); }
  async function auto(fresh1) {   /* fresh1: Text wurde gerade eingefügt, der Zurück-Schritt liegt schon an */
    if (busy) return; if (!src) { const e = q('.ly-auto select'); if (e) e.focus(); say('Wähle links die Spur, auf der gesungen wird. Gibt es keine, nimm den ganzen Song.', 'info'); return; } const tok = busy = Date.now(), t = V.tracks().find(x => String(x.id) === src), before = { t: snapTxt(), n: S().length, nx: 0, back: null }; stop(); if (!fresh1) undo(); X.tidy();   /* ältere Texte: Regieanweisungen und Umbrüche aufräumen */
    Z = fresh(); if (!fresh1) Z.dirty = true; paint(); let r = null, err = null; try { r = await V.fit(src, () => root && busy === tok, p => { const b = q('[data-ly=auto]'); if (b && busy === tok) b.textContent = 'Hört zu … ' + Math.round(p * 100) + ' %'; }); } catch (e) { err = e; console.warn('[Songtext]', e); } if (busy !== tok) return; busy = 0; if (!root) return;
    if (!r) { if (fresh1) X.relax(); Z = null; paint(); say(err ? 'Das Ausrichten hat nicht geklappt: ' + (err.message || err) : 'In „' + ((t && t.name) || 'der Spur') + '“ ist keine Stimme zu finden. Wähle oben eine andere Spur oder tippe die Einsätze mit.', 'warn'); return; }
    Z = fresh(); Z.log = [before]; Z.dirty = true; if (tab !== 'zeit') tab = 'zeit'; paint(); const weak = r.mix && r.bad > r.n * 0.35, f = weak ? -1 : Z.L.findIndex(l => l.u); if (!r.fix && par !== !!weak) { par = !!weak; Z.nx = from(0); paintZeit(); } if (f >= 0) { Z.sel = Z.nx = f; rows(); scrollTo(f, true); foot(); }
    const nn = r.n + (r.n === 1 ? ' Zeile' : ' Zeilen') + ' ausgerichtet', bb = r.bad ? r.bad + (r.bad === 1 ? ' ist' : ' sind') + ' unsicher („?“)' : '';
    say(r.mix ? nn + (bb ? ', ' + bb : '') + '. Der Song liegt nur als fertige Mischung vor, da ist die Stimme schwerer zu hören. ' + (weak && !r.fix ? 'Tippe einmal die Absatzanfänge mit und richte dann noch einmal aus.' : 'Mit der Vocals-Spur aus Suno wird es genauer.') : nn + '. ' + (bb ? bb + ': anhören, dann „Passt“ oder verschieben.' : 'Hör kurz rein, ob es passt.'), r.bad ? 'info' : 'success');
  }
  function tickZeit() {
    if (!Z || !q('.ly-zl')) return; const p = X.heard(), L = Z.L; let c = -1; while (c + 1 < L.length && L[c + 1].a <= p + 0.02) c++; if (c >= 0 && p >= Math.max(L[c].e, L[c].a + 0.3)) c = -1; if (!playing()) c = -1;
    if (c !== Z.cur) { Z.cur = c; q('.ly-zl').querySelectorAll('.ly-z').forEach(e => e.classList.toggle('on', +e.dataset.i === c)); }
    /* schon gesetzte Zeilen, die nicht getippt werden, laufen einfach durch */
    if (playing()) { const o = Z.nx; while (Z.nx < L.length && L[Z.nx].set && p > L[Z.nx].a + (Z.hold.has(Z.nx) ? 8 * beat() : Math.min(1.5 * beat(), 0.5 * Math.max(0.2, L[Z.nx].z - L[Z.nx].a)))) { Z.hold.delete(Z.nx); Z.nx = from(Z.nx + 1); } if (o !== Z.nx && Date.now() - Z.free > 4000) scrollTo(Z.nx); } foot(); drawPos();
  }

  function tick() { if (!root) return; if (tab === 'zeit') { tickZeit(); return; } if (roll) roll.tick(); const b = q('[data-ly=play] i'), t = playing() ? '■' : '▶'; if (b && b.textContent !== t) { b.textContent = t; b.nextSibling.textContent = playing() ? ' Stopp' : ' Abspielen'; } }
  function loop(t) { raf = 0; if (!root) return; if (t - last > 33) { last = t; try { tick(); } catch (e) { console.warn(e); } } raf = requestAnimationFrame(loop); }
  function commit() { if (!root) return; root.querySelectorAll('.ly-c').forEach(c => X.setLines(c.dataset.id, c.querySelector('textarea').value)); }
  function click(e) {
    const b = e.target.closest('[data-ly]'); if (!b || busy && b.dataset.ly !== 'close') return; const k = b.dataset.ly, c = b.closest('.ly-c'), id = c && c.dataset.id, zi = b.closest('.ly-z') ? +b.closest('.ly-z').dataset.i : -1; if (tab === 'teile') commit();
    if (k === 'close') close(); else if (k === 'lesen' || k === 'zeit' || k === 'teile' || k === 'ganz') { if (k === 'teile' || k === 'ganz') stop(); tab = k; Z = null; if (k === 'zeit' && X.has()) { Z = fresh(); if (dawState.playheadSec > 0.5) Z.nx = Math.max(0, Z.L.findIndex(l => l.a >= dawState.playheadSec - 0.1)); } paint(); }
    else if (k === 'play') { if (playing()) stop(); else audioEngine.play(); } else if (k === 'rec') { close(); if (window.TakesUI) TakesUI.open(); }
    else if (k === 'spread') { const r = X.spread(q('#ly-all').value); if (!r) { say('Da steht noch kein Text.', 'info'); return; } Z = null; if (V.pick() != null) { src = String(V.pick()); tab = 'zeit'; auto(true); return; } if (X.relax()) { tab = 'zeit'; paint(); say(r.lines + ' Zeilen grob über den Song verteilt. Tippe jetzt die Einsätze mit, dann passt sich der Rest an.', 'success'); return; } tab = 'teile'; paint(); say(r.lines + ' Zeilen auf ' + r.parts + (r.parts === 1 ? ' Teil' : ' Teile') + ' verteilt. Stimmt ein Teil nicht, verschiebe den Text einfach.', 'success'); }
    else if (k === 'copy') { const t = X.plain(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => say('Songtext kopiert.', 'success'), () => say('Kopieren geht hier nicht.', 'warn')); }
    else if (k === 'tap') { tab = 'zeit'; Z = fresh(); Z.nx = Math.max(0, Z.L.findIndex(l => l.sec === id)); paint(); } else if (k === 'even') { X.even(id); paint(); } else if (k === 'bau') { close(); SunParts.open(); }
    else if (k === 'auto') auto(); else if (k === 'za') { par = !par; Z.nx = from(Z.nx); Z.sel = -1; paintZeit(); } else if (k === 'zl') { log(Z.nx, null); if (!Z.dirty) { undo(); Z.dirty = true; } S().forEach(s => (s.txt || []).forEach(l => { delete l.f; })); Z.L = X.lines(); paintZeit(); } else if (k === 'zo') okay(zi); else if (k === 'zb') back();
    else if (k === 'zp') { if (playing()) stop(); else { Z.nx = at(dawState.playheadSec); Z.scrub = false; audioEngine.play(); } foot(); }
    else if (k === 'zs') { if (playing()) { tapRow(zi); return; } Z.sel = Z.sel === zi ? -1 : zi; Z.nx = zi; Z.scrub = false; Z.hold.add(zi); rows(); ensure(zi); foot(); }
    else if (k === 'zr' || k === 'zq') goto(X.heard() + (k === 'zr' ? -3 : 3), true);
    else if (k === 'zv' || k === 'zn') { const l = Z.L[zi]; setTime(zi, l.a + (k === 'zv' ? -0.25 : 0.25) * beat(), null); foot(); } else if (k === 'zh') { Z.hold.add(zi); Z.nx = zi; Z.free = 0; Z.scrub = false; playAt(Z.L[zi].a - 2 * beat()); }
  }
  const onKey = e => { if (e.key !== 'Escape' || !root) return; e.stopPropagation(); if (tab === 'ganz' && X.has()) { tab = 'teile'; paint(); } else close(); };
  async function open(o) {
    o = o || {}; const m = document.getElementById('file-menu'); if (m) m.hidden = true; if (root) close(); try { await audioEngine.ensureCtx(); } catch (_) {} after = o.after || null; tab = o.tab || (X.has() ? 'lesen' : 'ganz'); Z = null; busy = 0; root = document.createElement('div'); root.id = 'ly-root'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Songtext');
    root.innerHTML = '<div class="ly-hd"><button type="button" class="ly-x" data-ly="close" aria-label="Schließen">' + SV('<path d="M15 5l-7 7 7 7"/>') + '</button><b class="ly-ti">Songtext</b><div class="ly-tabs" role="group"><button type="button" data-ly="lesen">Mitlesen</button><button type="button" data-ly="zeit">Einsätze</button><button type="button" data-ly="teile">Text</button></div></div><div class="ly-main"></div><div class="ly-ft"></div>';
    document.body.appendChild(root); root.addEventListener('click', click); root.addEventListener('pointerdown', e => { const f = document.activeElement; if (f && f.dataset.tm && !e.target.dataset.tm) f.blur();   /* erst die Zeit übernehmen, sonst geht der Tipp auf „Anhören“ verloren */
      if (e.target.closest('[data-hit]')) { e.preventDefault(); hit(e); return; } const z = Z && e.target.closest('.ly-zt'); if (z) Z.down = { i: +z.parentNode.dataset.i, t: now(e), at: performance.now() }; }); root.addEventListener('focusout', e => { const c = e.target.closest && e.target.closest('.ly-c'); if (c && X.setLines(c.dataset.id, e.target.value)) { const s = S().find(x => x.id === c.dataset.id); if (s) c.querySelector('small').textContent = info(s); } }); root.addEventListener('input', e => { if (e.target.tagName === 'TEXTAREA' && e.target.id !== 'ly-all') e.target.rows = Math.max(2, e.target.value.split('\n').length + 1); });
    root.addEventListener('change', e => { if (e.target.closest('.ly-auto')) { src = e.target.value || null; paint(); } else if (e.target.dataset.tm && Z) typed(e.target.closest('.ly-z')); });
    root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.tm) { e.preventDefault(); e.target.blur(); } }); root.addEventListener('focusin', e => { if (e.target.dataset && e.target.dataset.tm) e.target.select(); }); document.addEventListener('keydown', onKey, true); paint(); raf = requestAnimationFrame(loop);
  }
  function close() { if (!root) return; if (tab === 'teile') commit(); if (tab === 'zeit') stop(); Z = null; busy = 0; cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey, true); root.remove(); root = null; roll = null; if (after) { const f = after; after = null; f(); } }
  window.TextUI = { open, close, isOpen: () => !!root, state: () => ({ tab, busy: !!busy, nx: Z ? Z.nx : -1, sel: Z ? Z.sel : -1 }), roll: () => roll };
  (function menu(t) { const m = document.getElementById('file-menu'), ref = document.getElementById('btn-parts'); if (!m || !ref) { if (t > 0) setTimeout(() => menu(t - 1), 250); return; } if (document.getElementById('btn-songtext')) return; const b = document.createElement('button'); b.type = 'button'; b.id = 'btn-songtext'; b.className = 'fm-item'; b.setAttribute('role', 'menuitem'); b.innerHTML = '📝 Songtext'; m.insertBefore(b, ref.nextSibling); b.addEventListener('click', () => open()); })(40);
})();
