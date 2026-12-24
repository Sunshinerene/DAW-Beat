/* ===== Sunshine@R · Songtext: Fenster (1.96) ===== Mitlesen, Bearbeiten je Songteil, ganzen Text verteilen, Einsätze tippen. Daten: songtext.js */
(function () {
  'use strict';
  const { esc, say, clamp } = window.SunUtil, X = window.SunText, S = () => dawState.sections, beat = () => 60 / dawState.bpm, undo = () => { if (window.__dawPushUndo) window.__dawPushUndo(); };
  const SV = p => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  let root = null, tab = 'lesen', roll = null, raf = 0, last = 0, tapp = null, after = null; const q = s => root && root.querySelector(s);
  const startOf = id => { let b = 0; for (const s of S()) { if (s.id === id) return { a: SunArr.at(b), z: SunArr.at(b + s.bars) }; b += s.bars; } return null; }, col = c => (/^#[0-9a-f]{3,8}$/i.test(c || '') ? c : '#94a3b8');
  const info = s => { const n = (s.txt || []).length; return s.bars + (s.bars === 1 ? ' Takt' : ' Takte') + (n ? ' · ' + n + (n === 1 ? ' Zeile' : ' Zeilen') + (s.txt.some(l => l.b != null) ? ' · Einsätze getippt' : ' · gleichmäßig verteilt') : ''); };
  const playing = () => dawState.isPlaying, stop = () => { if (playing()) audioEngine.stop(false); };

  function paint() {
    if (!root) return; root.querySelectorAll('.ly-tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ly === tab))); const M = q('.ly-main'), F = q('.ly-ft'); roll = null;
    if (tapp) { paintTap(); return; }
    if (tab === 'lesen') {
      if (!X.has()) { M.innerHTML = '<div class="ly-none"><b>Noch kein Text</b><span>Füge deinen ganzen Songtext ein. Überschriften wie [Verse 1] oder [Chorus] aus Suno ordnet die App den Songteilen zu.</span><button type="button" class="ly-b pri" data-ly="ganz">Text einfügen</button></div>'; F.innerHTML = ''; return; }
      M.innerHTML = '<div class="ly-view"></div>'; roll = X.Roll(M.firstChild, { pick: l => { if (playing()) audioEngine.seek(l.a); else { dawState.playheadSec = l.a; audioEngine.play(); } } }); roll.set(); F.innerHTML = '<button type="button" class="ly-b pri" data-ly="play"><i>▶</i> Abspielen</button><button type="button" class="ly-b" data-ly="rec">● Aufnehmen</button>';
    } else if (tab === 'ganz') {
      M.innerHTML = '<label class="ly-big"><span>Eine Zeile je Zeile. Vor jeden Teil gehört eine Überschrift in eckigen Klammern, z. B. [Verse 1], [Chorus] oder [Bridge]. Ohne Überschriften trennt eine Leerzeile die Teile.</span><textarea id="ly-all" spellcheck="false" autocapitalize="sentences" placeholder="[Verse 1]&#10;Erste Zeile …&#10;Zweite Zeile …&#10;&#10;[Chorus]&#10;…">' + esc(X.plain()) + '</textarea></label>' + (SunParts.needsFit && SunParts.needsFit() ? '<div class="ly-tip">Der Songaufbau ist noch nicht erkannt. Mach das zuerst, dann landet jede Zeile im richtigen Teil. <button type="button" class="ly-b" data-ly="bau">Songaufbau öffnen</button></div>' : '');
      F.innerHTML = '<button type="button" class="ly-b" data-ly="teile">Abbrechen</button><button type="button" class="ly-b pri" data-ly="spread">Auf die Teile verteilen</button>';
    } else {
      M.innerHTML = '<div class="ly-list"><div class="ly-line"><button type="button" class="ly-b" data-ly="ganz">Ganzen Text ' + (X.has() ? 'bearbeiten' : 'einfügen') + '</button>' + (X.has() ? '<button type="button" class="ly-b" data-ly="copy">Kopieren</button>' : '') + '</div>' + S().map(s => '<div class="ly-c" data-id="' + esc(s.id) + '" style="--c:' + col(s.color) + '"><div class="ly-ch"><i></i><b>' + esc(s.name) + '</b><small>' + info(s) + '</small></div><textarea rows="' + Math.max(2, (s.txt || []).length + 1) + '" spellcheck="false" aria-label="Text für ' + esc(s.name) + '" placeholder="Text für diesen Teil">' + esc((s.txt || []).map(l => l.x).join('\n')) + '</textarea>' +
        ((s.txt || []).length ? '<div class="ly-line"><button type="button" class="ly-b" data-ly="tap">Einsätze tippen</button>' + (s.txt.some(l => l.b != null) ? '<button type="button" class="ly-b" data-ly="even">Gleichmäßig verteilen</button>' : '') + '</div>' : '') + '</div>').join('') + '</div>'; F.innerHTML = '';
    }
    tick();
  }
  /* Einsätze tippen: der Teil läuft mit einem Takt Vorlauf, jeder Tipp setzt den Beginn der nächsten Zeile */
  function tapStart(id) { const s = S().find(x => x.id === id), w = startOf(id); if (!s || !w) return; stop(); tapp = { id, a: w.a, z: w.z, L: s.txt.map(l => l.x), b: [], name: s.name }; dawState.playheadSec = Math.max(0, w.a - 4 * beat()); paint(); audioEngine.play(); }
  function paintTap() { const t = tapp, k = t.b.length; q('.ly-main').innerHTML = '<div class="ly-tap"><small>' + esc(t.name) + ' · Zeile ' + Math.min(k + 1, t.L.length) + ' von ' + t.L.length + '</small><span class="v">' + esc(k ? t.L[k - 1] : '') + '</span><b>' + esc(t.L[k] || '') + '</b><span class="n">' + esc(t.L[k + 1] || '') + '</span><button type="button" class="ly-hit" data-hit>Tippen, wenn diese Zeile beginnt</button></div>'; q('.ly-ft').innerHTML = '<button type="button" class="ly-b" data-ly="tapx">Abbrechen</button><button type="button" class="ly-b" data-ly="tapn">Von vorn</button>'; }
  function hit(e) {
    const t = tapp; if (!t || !playing()) return; const late = Math.max(0, Math.min(0.1, (performance.now() - e.timeStamp) / 1000 || 0)); let b = (X.heard() - late - t.a) / beat(); const r = Math.round(b * 2) / 2; b = Math.abs(b - r) <= 0.2 ? r : Math.round(b * 4) / 4;
    const p = t.b.length ? t.b[t.b.length - 1] + 0.25 : -4; t.b.push(Math.max(p, b)); if (navigator.vibrate) try { navigator.vibrate(12); } catch (_) {} if (t.b.length >= t.L.length) tapDone(); else paintTap();
  }
  function tapDone() { const t = tapp; tapp = null; const s = S().find(x => x.id === t.id); if (s && t.b.length) { undo(); s.txt = t.L.map((x, i) => (t.b[i] != null ? { x, b: t.b[i] } : { x })); say(t.b.length === t.L.length ? 'Alle Einsätze für „' + t.name + '“ sitzen.' : t.b.length + ' von ' + t.L.length + ' Einsätzen gesetzt.', 'success'); } stop(); tab = 'teile'; paint(); }

  function tick() { if (!root) return; if (tapp) { if (playing() && dawState.playheadSec > tapp.z + beat()) tapDone(); return; } if (roll) roll.tick(); const b = q('[data-ly=play] i'), t = playing() ? '■' : '▶'; if (b && b.textContent !== t) { b.textContent = t; b.nextSibling.textContent = playing() ? ' Stopp' : ' Abspielen'; } }
  function loop(t) { raf = 0; if (!root) return; if (t - last > 33) { last = t; try { tick(); } catch (e) { console.warn(e); } } raf = requestAnimationFrame(loop); }
  function commit() { if (!root) return; root.querySelectorAll('.ly-c').forEach(c => X.setLines(c.dataset.id, c.querySelector('textarea').value)); }
  function click(e) {
    const b = e.target.closest('[data-ly]'); if (!b) return; const k = b.dataset.ly, c = b.closest('.ly-c'), id = c && c.dataset.id; if (tab === 'teile') commit();
    if (k === 'close') close(); else if (k === 'lesen' || k === 'teile' || k === 'ganz') { if (k === 'teile' && tapp) return; tab = k; paint(); }
    else if (k === 'play') { if (playing()) stop(); else audioEngine.play(); } else if (k === 'rec') { close(); if (window.TakesUI) TakesUI.open(); }
    else if (k === 'spread') { const r = X.spread(q('#ly-all').value); if (!r) { say('Da steht noch kein Text.', 'info'); return; } tab = 'teile'; paint(); say(r.lines + ' Zeilen auf ' + r.parts + (r.parts === 1 ? ' Teil' : ' Teile') + ' verteilt. Stimmt ein Teil nicht, verschiebe den Text einfach.', 'success'); }
    else if (k === 'copy') { const t = X.plain(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => say('Songtext kopiert.', 'success'), () => say('Kopieren geht hier nicht.', 'warn')); }
    else if (k === 'tap') tapStart(id); else if (k === 'even') { X.even(id); paint(); } else if (k === 'tapx') { tapp = null; stop(); paint(); } else if (k === 'tapn') { const i = tapp.id; tapp = null; tapStart(i); } else if (k === 'bau') { close(); SunParts.open(); }
  }
  const onKey = e => { if (e.key !== 'Escape' || !root) return; e.stopPropagation(); if (tapp) { tapp = null; stop(); paint(); } else if (tab === 'ganz') { tab = X.has() ? 'teile' : 'lesen'; paint(); } else close(); };
  async function open(o) {
    o = o || {}; const m = document.getElementById('file-menu'); if (m) m.hidden = true; if (root) close(); try { await audioEngine.ensureCtx(); } catch (_) {} after = o.after || null; tab = o.tab || (X.has() ? 'lesen' : 'ganz'); tapp = null; root = document.createElement('div'); root.id = 'ly-root'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Songtext');
    root.innerHTML = '<div class="ly-hd"><button type="button" class="ly-x" data-ly="close" aria-label="Schließen">' + SV('<path d="M15 5l-7 7 7 7"/>') + '</button><b class="ly-ti">Songtext</b><div class="ly-tabs" role="group"><button type="button" data-ly="lesen">Mitlesen</button><button type="button" data-ly="teile">Bearbeiten</button></div></div><div class="ly-main"></div><div class="ly-ft"></div>';
    document.body.appendChild(root); root.addEventListener('click', click); root.addEventListener('pointerdown', e => { if (e.target.closest('[data-hit]')) { e.preventDefault(); hit(e); } }); root.addEventListener('focusout', e => { const c = e.target.closest && e.target.closest('.ly-c'); if (c && X.setLines(c.dataset.id, e.target.value)) { const s = S().find(x => x.id === c.dataset.id); if (s) c.querySelector('small').textContent = info(s); } }); root.addEventListener('input', e => { if (e.target.tagName === 'TEXTAREA' && e.target.id !== 'ly-all') e.target.rows = Math.max(2, e.target.value.split('\n').length + 1); });
    document.addEventListener('keydown', onKey, true); paint(); raf = requestAnimationFrame(loop);
  }
  function close() { if (!root) return; if (tab === 'teile' && !tapp) commit(); if (tapp) stop(); tapp = null; cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey, true); root.remove(); root = null; roll = null; if (after) { const f = after; after = null; f(); } }
  window.TextUI = { open, close, isOpen: () => !!root, state: () => ({ tab, tapp }), roll: () => roll };
  (function menu(t) { const m = document.getElementById('file-menu'), ref = document.getElementById('btn-parts'); if (!m || !ref) { if (t > 0) setTimeout(() => menu(t - 1), 250); return; } if (document.getElementById('btn-songtext')) return; const b = document.createElement('button'); b.type = 'button'; b.id = 'btn-songtext'; b.className = 'fm-item'; b.setAttribute('role', 'menuitem'); b.innerHTML = '📝 Songtext'; m.insertBefore(b, ref.nextSibling); b.addEventListener('click', () => open()); })(40);
})();
