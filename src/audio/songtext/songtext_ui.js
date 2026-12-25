/* ===== Sunshine@R · Songtext: Fenster (1.96, 1.97) ===== Mitlesen · Einsätze (an der Stimme ausrichten, mittippen, einzeln verschieben) · Bearbeiten je Songteil, ganzen Text verteilen. Daten: songtext.js, Stimme: stimme.js */
(function () {
  'use strict';
  const { esc, say, clamp } = window.SunUtil, X = window.SunText, V = window.SunVoice, S = () => dawState.sections, beat = () => 60 / dawState.bpm, undo = () => { if (window.__dawPushUndo) window.__dawPushUndo(); };
  const SV = p => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>', I_PLAY = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>', I_STOP = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>';
  let root = null, tab = 'lesen', roll = null, raf = 0, last = 0, Z = null, after = null, busy = 0, src = null; const q = s => root && root.querySelector(s);
  const col = c => (/^#[0-9a-f]{3,8}$/i.test(c || '') ? c : '#94a3b8'), mmss = t => { t = Math.max(0, t); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); };
  const info = s => { const n = (s.txt || []).length; return s.bars + (s.bars === 1 ? ' Takt' : ' Takte') + (n ? ' · ' + n + (n === 1 ? ' Zeile' : ' Zeilen') + (s.txt.some(l => l.b != null) ? ' · Einsätze gesetzt' : ' · gleichmäßig verteilt') : ''); };
  const playing = () => dawState.isPlaying, stop = () => { if (playing()) audioEngine.stop(false); }, playAt = t => { t = Math.max(0, t); if (playing()) audioEngine.seek(t); else { dawState.playheadSec = t; audioEngine.play(); } };

  function paint() {
    if (!root) return; root.querySelectorAll('.ly-tabs button').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.ly === tab || (tab === 'ganz' && b.dataset.ly === 'teile'))); b.disabled = !!busy; }); const M = q('.ly-main'), F = q('.ly-ft'); roll = null;
    if ((tab === 'lesen' || tab === 'zeit') && !X.has()) { M.innerHTML = '<div class="ly-none"><b>Noch kein Text</b><span>Füge deinen ganzen Songtext ein. Überschriften wie [Verse 1] oder [Chorus] aus Suno ordnet die App den Songteilen zu. Gibt es eine Gesangsspur, findet sie auch die Einsätze selbst.</span><button type="button" class="ly-b pri" data-ly="ganz">Text einfügen</button></div>'; F.innerHTML = ''; return; }
    if (tab === 'zeit') paintZeit();
    else if (tab === 'lesen') { M.innerHTML = '<div class="ly-view"></div>'; roll = X.Roll(M.firstChild, { pick: l => playAt(l.a) }); roll.set(); F.innerHTML = '<button type="button" class="ly-b pri" data-ly="play"><i>▶</i> Abspielen</button><button type="button" class="ly-b" data-ly="rec">● Aufnehmen</button>'; }
    else if (tab === 'ganz') {
      M.innerHTML = '<label class="ly-big"><span>Kopiere deinen Text aus Suno hierher, mit den Überschriften in eckigen Klammern, z. B. [Verse 1] oder [Chorus]. Regieanweisungen wie [sad voice] lässt die App weg. Ohne Überschriften trennt eine Leerzeile die Teile.</span><textarea id="ly-all" spellcheck="false" autocapitalize="sentences" placeholder="[Verse 1]&#10;Erste Zeile …&#10;Zweite Zeile …&#10;&#10;[Chorus]&#10;…">' + esc(X.plain()) + '</textarea></label>' + (!V.guess() && SunParts.needsFit && SunParts.needsFit() ? '<div class="ly-tip">Der Songaufbau ist noch nicht erkannt. Mach das zuerst, dann landet jede Zeile im richtigen Teil. <button type="button" class="ly-b" data-ly="bau">Songaufbau öffnen</button></div>' : '');
      F.innerHTML = '<button type="button" class="ly-b" data-ly="teile">Abbrechen</button><button type="button" class="ly-b pri" data-ly="spread">' + (V.guess() ? 'Übernehmen und ausrichten' : 'Auf die Teile verteilen') + '</button>';
    } else {
      M.innerHTML = '<div class="ly-list"><div class="ly-line"><button type="button" class="ly-b" data-ly="ganz">Ganzen Text ' + (X.has() ? 'bearbeiten' : 'einfügen') + '</button>' + (X.has() ? '<button type="button" class="ly-b" data-ly="copy">Kopieren</button>' : '') + '</div>' + S().map(s => '<div class="ly-c" data-id="' + esc(s.id) + '" style="--c:' + col(s.color) + '"><div class="ly-ch"><i></i><b>' + esc(s.name) + '</b><small>' + info(s) + '</small></div><textarea rows="' + Math.max(2, (s.txt || []).length + 1) + '" spellcheck="false" aria-label="Text für ' + esc(s.name) + '" placeholder="Text für diesen Teil">' + esc((s.txt || []).map(l => l.x).join('\n')) + '</textarea>' +
        ((s.txt || []).length ? '<div class="ly-line"><button type="button" class="ly-b" data-ly="tap">Einsätze ändern</button>' + (s.txt.some(l => l.b != null) ? '<button type="button" class="ly-b" data-ly="even">Gleichmäßig verteilen</button>' : '') + '</div>' : '') + '</div>').join('') + '</div>'; F.innerHTML = '';
    }
    tick();
  }

  /* ---------------------------------------------------------------- Einsätze: Liste aller Zeilen; nx = Zeile, die als Nächstes getippt wird */
  const fresh = () => ({ L: X.lines(), nx: 0, sel: -1, cur: -2, hold: new Set(), log: [], free: 0, dirty: false });
  function paintZeit() {
    if (!Z) Z = fresh(); const T = V.tracks(), g = src && T.some(t => String(t.id) === src) ? src : (src = V.guess() != null ? String(V.guess()) : null);
    q('.ly-main').innerHTML = (T.length ? '<div class="ly-auto"><select aria-label="Gesangsspur"' + (busy ? ' disabled' : '') + '>' + (g ? '' : '<option value="">Gesangsspur wählen</option>') + T.map(t => '<option value="' + esc(String(t.id)) + '"' + (String(t.id) === g ? ' selected' : '') + '>' + esc(t.name || 'Spur') + '</option>').join('') + '</select><button type="button" class="ly-b' + (Z.L.some(l => l.set) ? '' : ' pri') + '" data-ly="auto"' + (busy || !g ? ' disabled' : '') + '>' + (busy ? 'Hört zu …' : 'An der Stimme ausrichten') + '</button></div>' : '') + '<div class="ly-zl"></div>';
    q('.ly-ft').innerHTML = '<button type="button" class="ly-b ly-sq" data-ly="zb" aria-label="Letzten Einsatz zurücknehmen">' + SV('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>') + '</button><button type="button" class="ly-hit" data-hit><small></small><b></b></button><button type="button" class="ly-b ly-sq" data-ly="zp" aria-label="Abspielen"></button>';
    const zl = q('.ly-zl'); ['pointerdown', 'wheel'].forEach(n => zl.addEventListener(n, () => { if (Z) Z.free = Date.now(); }, { passive: true })); rows(); scrollTo(Z.sel >= 0 ? Z.sel : Z.nx, true); foot(); if (g && !busy) setTimeout(() => { if (root && tab === 'zeit' && !busy) V.warm(g); }, 400);
  }
  function rows() {
    const zl = q('.ly-zl'); if (!zl) return; let s = ''; const nm = id => (S().find(x => x.id === id) || {}).name || '';
    zl.innerHTML = Z.L.map((l, i) => { const h = l.sec !== s ? '<div class="ly-h">' + esc(nm(l.sec)) + '</div>' : ''; s = l.sec; return h + '<div class="ly-z' + (l.set ? '' : ' est') + (l.u ? ' uns' : '') + (i === Z.sel ? ' sel' : '') + '" data-i="' + i + '"><button type="button" class="ly-zt" data-ly="zs"><small>' + (l.set ? '' : '~') + mmss(l.a) + '</small><span>' + esc(l.x) + '</span>' + (l.u ? '<i title="In der Stimme nicht sicher gefunden">?</i>' : '') + '</button>' + (i === Z.sel ? '<div class="ly-line"><button type="button" class="ly-b" data-ly="zv">Früher</button><button type="button" class="ly-b" data-ly="zn">Später</button><button type="button" class="ly-b" data-ly="zh">Anhören</button>' + (l.u || Z.L.some(o => o.u) ? '<button type="button" class="ly-b pri" data-ly="zo">' + (l.u ? 'Passt' : 'Weiter') + '</button>' : '') + '</div>' : '') + '</div>'; }).join(''); Z.cur = -2;
  }
  function scrollTo(i, now) { const zl = q('.ly-zl'), e = zl && zl.querySelector('.ly-z[data-i="' + Math.min(i, Z.L.length - 1) + '"]'); if (e) zl.scrollTo({ top: e.offsetTop - zl.clientHeight * 0.32, behavior: now ? 'auto' : 'smooth' }); }
  function foot() {
    const b = q('[data-hit]'); if (!b || !Z) return; const l = Z.L[Z.nx], p = playing(), a = busy ? 'Einen Moment' : !l ? 'Alle Zeilen durch' : p ? 'Tippen, wenn diese Zeile beginnt' : 'Ab hier abspielen und mittippen', x = busy ? 'Die App hört sich die Stimme an' : l ? l.x : 'Fertig, mitlesen'; if (b.firstChild.textContent !== a) b.firstChild.textContent = a; if (b.lastChild.textContent !== x) b.lastChild.textContent = x; b.classList.toggle('go', p && !!l && !busy); b.disabled = !!busy;
    const k = q('[data-ly=zp]'); if (k.dataset.p !== String(p)) { k.dataset.p = String(p); k.innerHTML = p ? I_STOP : I_PLAY; k.setAttribute('aria-label', p ? 'Stopp' : 'Abspielen'); } q('[data-ly=zb]').disabled = !Z.log.length || !!busy; const zl = q('.ly-zl'); zl.querySelectorAll('.ly-z.nx').forEach(e => { if (+e.dataset.i !== Z.nx) e.classList.remove('nx'); }); const n = zl.querySelector('.ly-z[data-i="' + Z.nx + '"]'); if (n) n.classList.add('nx');
  }
  const snapTxt = () => S().map(s => (s.txt ? JSON.stringify(s.txt) : null)), loadTxt = t => S().forEach((s, i) => { if (t[i]) s.txt = JSON.parse(t[i]); else delete s.txt; });
  function log(nx, back) { Z.log.push({ t: snapTxt(), n: S().length, nx, back }); if (Z.log.length > 200) Z.log.shift(); }
  /* Zeile i beginnt bei t. Nachbarn weichen nur aus, wenn sie sonst überholt würden. */
  function setTime(i, t, back) {
    log(i, back); if (!Z.dirty) { undo(); Z.dirty = true; } const g = 0.5 * beat(), T = Z.L.map(l => ({ x: l.x, n: l.n, u: l.u, sec: l.sec, t: l.set ? l.a : null, d: l.d ? l.d * beat() : 0 })), o = T[i], was = o.t; o.t = Math.max(0, t); o.u = 0; if (was == null || Math.abs(was - o.t) > beat()) o.d = 0; else if (o.d) o.d = Math.max(0, o.d + was - o.t);
    let p = o.t; for (let j = i + 1; j < T.length; j++) { if (T[j].t == null) continue; if (T[j].t >= p + g - 1e-6) break; p = T[j].t = p + g; T[j].d = 0; Z.hold.add(j); } p = o.t; for (let j = i - 1; j >= 0; j--) { if (T[j].t == null) continue; if (T[j].t <= p - g + 1e-6) break; p = T[j].t = Math.max(0, p - g); T[j].d = 0; }
    Z.hold.delete(i); X.place(T); Z.L = X.lines(); rows();
  }
  function hit(e) {
    if (!Z || busy) return; const l = Z.L[Z.nx]; if (!l) { stop(); tab = 'lesen'; paint(); return; }
    if (!playing()) { const p = Z.L[Z.nx - 1]; Z.hold.add(Z.nx); Z.sel = -1; rows(); Z.free = 0; playAt(!l.set && p && p.set ? p.a : l.a - 4 * beat()); foot(); return; }
    const late = clamp((performance.now() - e.timeStamp) / 1000 || 0, 0, 0.1), h = X.heard() - late; let t = V.snap(h);
    if (t == null) { const a = SunArr.at(0), b = (h - a) / beat(), r = Math.round(b * 2) / 2; t = a + (Math.abs(b - r) <= 0.2 ? r : Math.round(b * 4) / 4) * beat(); }   /* ohne Stimme: aufs Raster */
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (_) {} const i = Z.nx; Z.sel = -1; setTime(i, t, h); Z.nx = i + 1; Z.free = 0; scrollTo(Z.nx); foot();
  }
  /* „Passt“: Zeile ist geprüft, weiter zur nächsten unsicheren und gleich anhören */
  function okay(i) {
    if (Z.L[i].u) { log(i, null); if (!Z.dirty) { undo(); Z.dirty = true; } const l = Z.L[i], s = S().find(x => x.id === l.sec); if (s && s.txt[l.i]) delete s.txt[l.i].u; Z.L = X.lines(); } let n = Z.L.findIndex((l, k) => l.u && k > i); if (n < 0) n = Z.L.findIndex(l => l.u);
    if (n < 0) { Z.sel = -1; rows(); foot(); stop(); say('Alle unsicheren Zeilen geprüft.', 'success'); return; } Z.sel = Z.nx = n; Z.hold.add(n); Z.free = 0; rows(); scrollTo(n); playAt(Z.L[n].a - 2 * beat()); foot();
  }
  function back() { const g = Z.log.pop(); if (!g) return; if (g.n !== S().length) { Z.log = []; say('Der Songaufbau hat sich geändert, das lässt sich hier nicht mehr zurücknehmen.', 'warn'); return foot(); } loadTxt(g.t); Z.L = X.lines(); Z.nx = Math.min(g.nx, Z.L.length); Z.hold.add(Z.nx); rows(); Z.free = 0; scrollTo(Z.nx); if (playing() && g.back != null) audioEngine.seek(Math.max(0, g.back - 4 * beat())); foot(); }
  async function auto(fresh1) {   /* fresh1: Text wurde gerade eingefügt, der Zurück-Schritt liegt schon an */
    if (busy || !src) return; const tok = busy = Date.now(), t = V.tracks().find(x => String(x.id) === src), before = { t: snapTxt(), n: S().length, nx: 0, back: null }; stop(); if (!fresh1) undo(); if (!S().some(s => (s.txt || []).some(l => l.n))) X.spread(X.plain(), true);   /* Text aus 1.96: Regieanweisungen und Umbrüche aufräumen */
    Z = fresh(); if (!fresh1) Z.dirty = true; paint(); let r = null, err = null; try { r = await V.fit(src, () => root && busy === tok); } catch (e) { err = e; console.warn('[Songtext]', e); } if (busy !== tok) return; busy = 0; if (!root) return;
    if (!r) { paint(); say(err ? 'Das Ausrichten hat nicht geklappt: ' + (err.message || err) : 'In „' + ((t && t.name) || 'der Spur') + '“ ist keine Stimme zu finden. Wähle oben eine andere Spur oder tippe die Einsätze mit.', 'warn'); return; }
    Z = fresh(); Z.log = [before]; Z.dirty = true; if (tab !== 'zeit') tab = 'zeit'; paint(); const f = Z.L.findIndex(l => l.u); if (f >= 0) { Z.sel = Z.nx = f; rows(); scrollTo(f, true); foot(); }
    say(r.n + (r.n === 1 ? ' Zeile' : ' Zeilen') + ' an der Stimme ausgerichtet.' + (r.bad ? ' ' + r.bad + (r.bad === 1 ? ' ist' : ' sind') + ' unsicher („?“): anhören, dann „Passt“ oder verschieben.' : ' Hör kurz rein, ob es passt.'), r.bad ? 'info' : 'success');
  }
  function tickZeit() {
    if (!Z || !q('.ly-zl')) return; const p = X.heard(), L = Z.L; let c = -1; while (c + 1 < L.length && L[c + 1].a <= p + 0.02) c++; if (c >= 0 && p >= Math.max(L[c].e, L[c].a + 0.3)) c = -1; if (!playing()) c = -1;
    if (c !== Z.cur) { Z.cur = c; q('.ly-zl').querySelectorAll('.ly-z').forEach(e => e.classList.toggle('on', +e.dataset.i === c)); }
    /* schon gesetzte Zeilen, die nicht getippt werden, laufen einfach durch */
    if (playing()) { const o = Z.nx; while (Z.nx < L.length && L[Z.nx].set && p > L[Z.nx].a + (Z.hold.has(Z.nx) ? 8 * beat() : Math.min(1.5 * beat(), 0.5 * Math.max(0.2, L[Z.nx].z - L[Z.nx].a)))) { Z.hold.delete(Z.nx); Z.nx++; } if (o !== Z.nx && Date.now() - Z.free > 4000) scrollTo(Z.nx); } foot();
  }

  function tick() { if (!root) return; if (tab === 'zeit') { tickZeit(); return; } if (roll) roll.tick(); const b = q('[data-ly=play] i'), t = playing() ? '■' : '▶'; if (b && b.textContent !== t) { b.textContent = t; b.nextSibling.textContent = playing() ? ' Stopp' : ' Abspielen'; } }
  function loop(t) { raf = 0; if (!root) return; if (t - last > 33) { last = t; try { tick(); } catch (e) { console.warn(e); } } raf = requestAnimationFrame(loop); }
  function commit() { if (!root) return; root.querySelectorAll('.ly-c').forEach(c => X.setLines(c.dataset.id, c.querySelector('textarea').value)); }
  function click(e) {
    const b = e.target.closest('[data-ly]'); if (!b || busy && b.dataset.ly !== 'close') return; const k = b.dataset.ly, c = b.closest('.ly-c'), id = c && c.dataset.id, zi = b.closest('.ly-z') ? +b.closest('.ly-z').dataset.i : -1; if (tab === 'teile') commit();
    if (k === 'close') close(); else if (k === 'lesen' || k === 'zeit' || k === 'teile' || k === 'ganz') { if (k === 'teile' || k === 'ganz') stop(); tab = k; Z = null; if (k === 'zeit' && X.has()) { Z = fresh(); if (dawState.playheadSec > 0.5) Z.nx = Math.max(0, Z.L.findIndex(l => l.a >= dawState.playheadSec - 0.1)); } paint(); }
    else if (k === 'play') { if (playing()) stop(); else audioEngine.play(); } else if (k === 'rec') { close(); if (window.TakesUI) TakesUI.open(); }
    else if (k === 'spread') { const r = X.spread(q('#ly-all').value); if (!r) { say('Da steht noch kein Text.', 'info'); return; } Z = null; if (V.guess()) { src = String(V.guess()); tab = 'zeit'; auto(true); return; } tab = 'teile'; paint(); say(r.lines + ' Zeilen auf ' + r.parts + (r.parts === 1 ? ' Teil' : ' Teile') + ' verteilt. Stimmt ein Teil nicht, verschiebe den Text einfach.', 'success'); }
    else if (k === 'copy') { const t = X.plain(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => say('Songtext kopiert.', 'success'), () => say('Kopieren geht hier nicht.', 'warn')); }
    else if (k === 'tap') { tab = 'zeit'; Z = fresh(); Z.nx = Math.max(0, Z.L.findIndex(l => l.sec === id)); paint(); } else if (k === 'even') { X.even(id); paint(); } else if (k === 'bau') { close(); SunParts.open(); }
    else if (k === 'auto') auto(); else if (k === 'zo') okay(zi); else if (k === 'zb') back();
    else if (k === 'zp') { if (playing()) stop(); else { const p = dawState.playheadSec; Z.nx = Z.L.findIndex(l => l.a >= p - 0.1); if (Z.nx < 0) Z.nx = Z.L.length; audioEngine.play(); } foot(); }
    else if (k === 'zs') { Z.sel = Z.sel === zi ? -1 : zi; Z.nx = zi; Z.hold.add(zi); rows(); if (playing() && Z.sel >= 0) audioEngine.seek(Math.max(0, Z.L[zi].a - 2 * beat())); foot(); }
    else if (k === 'zv' || k === 'zn') { const l = Z.L[zi]; setTime(zi, l.a + (k === 'zv' ? -0.25 : 0.25) * beat(), null); foot(); } else if (k === 'zh') { Z.hold.add(zi); Z.nx = zi; Z.free = 0; playAt(Z.L[zi].a - 2 * beat()); }
  }
  const onKey = e => { if (e.key !== 'Escape' || !root) return; e.stopPropagation(); if (tab === 'ganz' && X.has()) { tab = 'teile'; paint(); } else close(); };
  async function open(o) {
    o = o || {}; const m = document.getElementById('file-menu'); if (m) m.hidden = true; if (root) close(); try { await audioEngine.ensureCtx(); } catch (_) {} after = o.after || null; tab = o.tab || (X.has() ? 'lesen' : 'ganz'); Z = null; busy = 0; root = document.createElement('div'); root.id = 'ly-root'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Songtext');
    root.innerHTML = '<div class="ly-hd"><button type="button" class="ly-x" data-ly="close" aria-label="Schließen">' + SV('<path d="M15 5l-7 7 7 7"/>') + '</button><b class="ly-ti">Songtext</b><div class="ly-tabs" role="group"><button type="button" data-ly="lesen">Mitlesen</button><button type="button" data-ly="zeit">Einsätze</button><button type="button" data-ly="teile">Text</button></div></div><div class="ly-main"></div><div class="ly-ft"></div>';
    document.body.appendChild(root); root.addEventListener('click', click); root.addEventListener('pointerdown', e => { if (e.target.closest('[data-hit]')) { e.preventDefault(); hit(e); } }); root.addEventListener('focusout', e => { const c = e.target.closest && e.target.closest('.ly-c'); if (c && X.setLines(c.dataset.id, e.target.value)) { const s = S().find(x => x.id === c.dataset.id); if (s) c.querySelector('small').textContent = info(s); } }); root.addEventListener('input', e => { if (e.target.tagName === 'TEXTAREA' && e.target.id !== 'ly-all') e.target.rows = Math.max(2, e.target.value.split('\n').length + 1); });
    root.addEventListener('change', e => { if (e.target.closest('.ly-auto')) { src = e.target.value || null; paint(); } }); document.addEventListener('keydown', onKey, true); paint(); raf = requestAnimationFrame(loop);
  }
  function close() { if (!root) return; if (tab === 'teile') commit(); if (tab === 'zeit') stop(); Z = null; busy = 0; cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey, true); root.remove(); root = null; roll = null; if (after) { const f = after; after = null; f(); } }
  window.TextUI = { open, close, isOpen: () => !!root, state: () => ({ tab, busy: !!busy, nx: Z ? Z.nx : -1, sel: Z ? Z.sel : -1 }), roll: () => roll };
  (function menu(t) { const m = document.getElementById('file-menu'), ref = document.getElementById('btn-parts'); if (!m || !ref) { if (t > 0) setTimeout(() => menu(t - 1), 250); return; } if (document.getElementById('btn-songtext')) return; const b = document.createElement('button'); b.type = 'button'; b.id = 'btn-songtext'; b.className = 'fm-item'; b.setAttribute('role', 'menuitem'); b.innerHTML = '📝 Songtext'; m.insertBefore(b, ref.nextSibling); b.addEventListener('click', () => open()); })(40);
})();
