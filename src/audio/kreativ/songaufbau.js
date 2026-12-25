/* ===== Sunshine@R · Songaufbau =====
   Die Arrangement-Abschnitte (Intro, Strophe …) waren fest auf 24 Takte eingestellt; bei einem ganzen Song galt der Rest als „Outro“.
   Hier werden sie an den echten Song angepasst: erkennen (Stems je Takt vergleichen), von Hand verschieben, umbenennen, teilen, zusammenlegen
   und je Teil festlegen, welche Spuren spielen. Abschnitt = { id, name, bars, color, at } – „at“ = Startzeit in Sekunden (nur bei angepasstem Aufbau);
   ändert sich das Tempo, werden die Taktzahlen daraus neu berechnet (Teil 1 trägt das Tempo in „bpm“). */
(function () {
  'use strict';
  const { clamp, esc, say } = window.SunUtil;
  const COL = { intro: '#64748b', strophe: '#f59e0b', refrain: '#10b981', break: '#a855f7', inst: '#22d3ee', drop: '#10b981', teil: '#fb7185', outro: '#38bdf8' };
  const STD = [['intro', 'Intro', 4, '#64748b'], ['verse', 'Verse / Build-Up', 4, '#f59e0b'], ['drop', 'Drop / Hook', 8, '#10b981'], ['break', 'Break', 4, '#a855f7'], ['outro', 'Outro', 4, '#38bdf8']];
  const S = () => dawState.sections, barS = bpm => 240 / (bpm || dawState.bpm || 120);
  const sum = () => S().reduce((a, s) => a + s.bars, 0);
  const contentBars = () => Math.max(0, Math.ceil(audioEngine.getContentDurationSec() / barS() - 0.001));
  const fitted = () => !!(S()[0] && S()[0].bpm);
  const needsFit = () => !fitted() && !(S()[0] && S()[0].keep) && contentBars() >= sum() + 8;

  /* ---------------------------------------------------------------- Erkennung */
  const pct = (a, p) => { const b = Array.from(a).sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(p * b.length))] : 0; };
  /* Pegel je Takt; bei wenigen Spuren zusätzlich in drei Frequenzbändern */
  function levels(buf, trim, bs, n, bands) {
    const sr = buf.sampleRate, d = buf.getChannelData(0), st = bands ? 2 : 6, out = bands ? [new Float32Array(n), new Float32Array(n), new Float32Array(n)] : [new Float32Array(n)];
    const aL = 1 - Math.exp(-2 * Math.PI * 180 / (sr / st)), aH = 1 - Math.exp(-2 * Math.PI * 3500 / (sr / st)); let lo = 0, hi = 0;
    for (let b = 0; b < n; b++) {
      const i0 = Math.max(0, Math.round((trim + b * bs) * sr)), i1 = Math.min(d.length, Math.round((trim + (b + 1) * bs) * sr)); let e0 = 0, e1 = 0, e2 = 0, c = 0;
      if (bands) for (let i = i0; i < i1; i += st) { const x = d[i]; lo += (x - lo) * aL; hi += (x - hi) * aH; const h = x - hi, m = hi - lo; e0 += lo * lo; e1 += m * m; e2 += h * h; c++; }
      else for (let i = i0; i < i1; i += st) { e0 += d[i] * d[i]; c++; }
      c = Math.max(1, c); out[0][b] = e0 / c; if (bands) { out[1][b] = e1 / c; out[2][b] = e2 / c; }
    }
    return out;
  }
  const toAct = (pw, range) => { const db = Float32Array.from(pw, v => 10 * Math.log10(v + 1e-10)), top = pct(db, 0.92); return { top, a: Float32Array.from(db, v => clamp(1 + (v - top) / range, 0, 1.15)) }; };
  /* items = [{ role, name, buf }] → Vorschlag [{ kind, name, bars, color }] */
  function detect(items, o) {
    const bs = barS(o.bpm), trim = o.trim || 0, n = o.bars; items = items.filter(x => x.buf && !x.buf.__parked && x.buf.duration > 2); if (!items.length || n < 8) return [];
    const bands = items.length < 3, F = [], mix = new Float32Array(n), voc = [], back = [], dru = [];
    items.forEach(x => {
      const lv = levels(x.buf, trim, bs, n, bands), tot = new Float32Array(n); lv.forEach(l => l.forEach((v, i) => { tot[i] += v; })); tot.forEach((v, i) => { mix[i] += v; });
      const T = toAct(tot, 26); if (T.top < -62) return;
      if (bands) lv.forEach(l => { const q = toAct(l, 22); if (q.top > -75) F.push(q.a); }); else F.push(T.a);
      const bv = /back|harmon|choir|chor\b/i.test(x.name || ''); if (x.role === 'vocal') (bv ? back : voc).push(T.a); else if (x.role === 'drums') dru.push(T.a);
    });
    if (!F.length) return [];
    const E = toAct(mix, 18).a; F.push(E);
    const mean = (a, i, j) => { let s = 0; i = Math.max(0, i); j = Math.min(n, j); for (let k = i; k < j; k++) s += a[k]; return j > i ? s / (j - i) : 0; };
    const nov = new Float32Array(n + 1);
    for (let b = 1; b < n; b++) { let d4 = 0, d8 = 0; F.forEach(a => { const x = mean(a, b - 4, b) - mean(a, b, b + 4), y = mean(a, b - 8, b) - mean(a, b, b + 8); d4 += x * x; d8 += y * y; }); nov[b] = 0.62 * Math.sqrt(d4 / F.length) + 0.38 * Math.sqrt(d8 / F.length); }
    /* bester Schnitt: große Wechsel, bevorzugt Längen von 8 und 16 Takten */
    const prior = (len, first, last) => { let p = last ? 0 : len % 8 === 0 ? 0 : len % 4 === 0 ? -0.05 : len % 2 === 0 ? -0.13 : -0.2; if (len < 4) p -= first || last ? 0.12 : 0.5; else if (len < 8 && !first && !last) p -= 0.05; if (len > 16) p -= (len - 16) * 0.006; return p; };
    const best = new Float32Array(n + 1).fill(-1e9), from = new Int32Array(n + 1); best[0] = 0;
    for (let b = 1; b <= n; b++) for (let len = 2; len <= Math.min(48, b); len++) { const a = b - len; if (best[a] < -1e8) continue; const v = best[a] + (b < n ? nov[b] * 1.25 : 0) - 0.17 + prior(len, a === 0, b === n); if (v > best[b]) { best[b] = v; from[b] = a; } }
    let cut = []; for (let b = n; b > 0; b = from[b]) cut.unshift(from[b]); cut.push(n);
    let seg = cut.slice(0, -1).map((a, i) => { const z = cut[i + 1], m = l => l.length ? Math.max(...l.map(x => mean(x, a, z))) : 0; return { a, z, e: mean(E, a, z), v: m(voc.length ? voc : back), bv: m(back), d: m(dru) }; });
    /* benennen */
    const hasV = voc.length + back.length > 0, hasD = dru.length > 0, sing = seg.filter(s => s.v > 0.42), sc = s => s.e + (back.length ? s.bv * 0.45 : 0), v = sing.map(sc), lo = Math.min(...v), hi = Math.max(...v), mid = (lo + hi) / 2, medE = pct(seg.map(s => s.e), 0.5);
    const quiet = s => hasD ? s.d < 0.4 : s.e < medE - 0.25, inner = seg.filter((s, i) => i && i < seg.length - 1 && !quiet(s)).map(s => s.e), hiE = Math.max(...inner), loE = Math.min(...inner);
    seg.forEach((s, i) => {
      const first = i === 0, last = i === seg.length - 1 && seg.length > 2;
      if (hasV) { if (s.v > 0.42) s.kind = last && s.e < medE - 0.25 ? 'outro' : sing.length > 2 && hi - lo > 0.09 && sc(s) > mid ? 'refrain' : 'strophe'; else s.kind = first ? 'intro' : last ? 'outro' : (hasD ? s.d < 0.4 : s.e < medE - 0.2) || s.e < medE - 0.3 ? 'break' : 'inst'; }
      else s.kind = first && s.e < 0.93 ? 'intro' : last && s.e < medE - 0.05 ? 'outro' : quiet(s) ? 'break' : hiE - loE > 0.05 && s.e > (hiE + loE) / 2 ? 'drop' : 'teil';
    });
    /* gleiche Nachbarn zusammenlegen, wenn zusammen höchstens 16 Takte */
    seg = seg.reduce((r, s) => { const p = r[r.length - 1]; if (p && p.kind === s.kind && s.z - p.a <= 16) { p.z = s.z; } else r.push(s); return r; }, []);
    const cnt = {}, tot = {}; seg.forEach(s => { tot[s.kind] = (tot[s.kind] || 0) + 1; });
    const NM = { intro: 'Intro', strophe: 'Strophe', refrain: 'Refrain', break: 'Break', inst: 'Instrumental', drop: 'Drop', teil: 'Teil', outro: 'Outro' };
    return seg.map(s => { cnt[s.kind] = (cnt[s.kind] || 0) + 1; const num = tot[s.kind] > 1 && s.kind !== 'intro' && s.kind !== 'outro'; return { kind: s.kind, name: NM[s.kind] + (num ? ' ' + cnt[s.kind] : ''), bars: s.z - s.a, color: COL[s.kind] }; });
  }
  function items() {
    const D = window.StudioAI && StudioAI.dsp;
    return dawState.tracks.filter(t => t.type !== 'midi' && dawState.buffers[t.id] && !t.clips).map(t => ({ name: t.name, role: D ? D.roleOf(t.name, t.type) : '', buf: dawState.buffers[t.id] }));
  }

  /* ---------------------------------------------------------------- Anwenden, Tempo, Zurücksetzen */
  const paint = () => { try { renderArrangementHeaderBar(); renderMultiTrackLanes(); } catch (e) { console.warn(e); } };
  const undo = () => { try { window.__dawPushUndo && window.__dawPushUndo(); } catch (_) {} };
  let uid = 0; const newId = () => 'p' + Date.now().toString(36) + (uid++).toString(36);
  function stamp() { let b = 0; const s = S(); s.forEach((x, i) => { x.at = +(b * barS()).toFixed(4); if (i) delete x.bpm; b += x.bars; }); if (s[0]) { s[0].bpm = dawState.bpm; delete s[0].keep; } }
  const keepText = f => (window.SunText ? SunText.carry(f) : f());   /* der Songtext bleibt an seiner Stelle im Song, auch wenn die Teile neu geschnitten werden */
  function apply(list) {
    if (!list || !list.length) return false; keepText(() => { dawState.sections = list.map(x => ({ id: newId(), name: x.name, bars: Math.max(1, x.bars), color: x.color || COL.teil })); });
    dawState.tracks.forEach(t => { t.sectionClips = {}; }); stamp(); return true;
  }
  function recognize() { const l = detect(items(), { bpm: dawState.bpm, trim: dawState.startOffsetMs / 1000, bars: contentBars() }); return l.length ? l : null; }
  /* Tempo geändert → Taktzahlen aus den Startzeiten neu berechnen (wird vor jeder Längen-Abfrage geprüft) */
  function sync() {
    const s = S(); if (!s || !s[0] || !s[0].bpm || s[0].bpm === dawState.bpm) return; const bs = barS(), old = barS(s[0].bpm), end = (s[s.length - 1].at || 0) + s[s.length - 1].bars * old; let b = 0; s.forEach(x => (x.txt || []).forEach(l => { if (l.b != null) l.b = Math.round(l.b * old / bs * 100) / 100; if (l.d) l.d = Math.round(l.d * old / bs * 100) / 100; }));
    s.forEach((x, i) => { const e = i < s.length - 1 ? s[i + 1].at : end, z = Math.max(b + 1, Math.round(e / bs)); x.bars = z - b; b = z; }); s[0].bpm = dawState.bpm;
    setTimeout(() => { try { renderArrangementHeaderBar(); } catch (_) {} }, 0);
  }
  function reset() { dawState.arr = null; dawState.sections = STD.map(s => ({ id: s[0], name: s[1], bars: s[2], color: s[3] })); dawState.tracks.forEach(t => { t.sectionClips = {}; }); }
  /* neue Länge für Teil i: Liegt ein Song darunter, wandert nur die Grenze zum nächsten Teil; sonst wird das Arrangement länger oder kürzer */
  function resize(i, d) {
    const s = S(), x = s[i], y = s[i + 1]; if (!x) return false; const song = contentBars() >= sum() - 1 && contentBars() > 0;
    if (y && song) { d = clamp(d, 1 - x.bars, y.bars - 1); if (!d) return false; x.bars += d; y.bars -= d; } else { d = Math.max(d, 1 - x.bars); if (song) d = Math.max(d, contentBars() - sum()); if (!d) return false; x.bars += d; }
    if (fitted()) stamp(); return true;
  }
  function splitAt(i) { const s = S(), x = s[i]; if (!x || x.bars < 2) return false; const a = x.bars >= 8 ? Math.round(x.bars / 8) * 4 : Math.floor(x.bars / 2), y = { id: newId(), name: x.name, bars: x.bars - a, color: x.color, ...(x.drum ? { drum: x.drum } : {}) }; keepText(() => { x.bars = a; s.splice(i + 1, 0, y); }); dawState.tracks.forEach(t => { if (t.sectionClips && t.sectionClips[x.id] === false) t.sectionClips[y.id] = false; }); if (fitted()) stamp(); return true; }
  function remove(i) { const s = S(); if (s.length < 2 || !s[i]) return false; const n = contentBars(), k = Math.max(0, i - 1), x = s[i], go = () => { s.splice(i, 1); if (n > 0) s[k].bars += x.bars; }; if (n > 0) keepText(go); else go(); if (x.bpm) s[0].bpm = x.bpm; if (fitted()) stamp(); return true; }
  /* sehr schmale Felder: Kürzel statt abgeschnittener Namen */
  const abbr = n => { const m = /^(\S)\S*(?:\s+(\d+))?/.exec(String(n || '?')); return m ? (/^instrumental/i.test(n) ? 'In' : m[1].toUpperCase()) + (m[2] || '') : '?'; };

  /* ---------------------------------------------------------------- Fenster */
  let openIx = -1;
  const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  function render() {
    const r = document.getElementById('sa-root'); if (!r) return; const body = r.querySelector('.cr-body'), s = S(), tot = audioEngine.getTotalArrangementBars(), ext = tot - sum(), y = r.querySelector('.cr-card').scrollTop; let b = 0;
    if (tab === 'umbau') { renderBuild(r, body, s, tot, ext); r.querySelector('.cr-card').scrollTop = y; return; }
    const seg = s.map((x, i) => { const w = x.bars + (i === s.length - 1 ? ext : 0); return `<i style="flex:${w} 1 0;background:${esc(x.color)}" title="${esc(x.name)}"></i>`; }).join('');
    const tr = (window.SunPairs ? SunPairs.visible() : dawState.tracks);
    body.innerHTML = `${tabs()}<div class="sa-map" aria-hidden="true">${seg}</div>
      <div class="cr-row"><button type="button" class="cr-btn pri" data-sa="detect" ${items().length ? '' : 'disabled'}>🔍 Aufbau erkennen</button><button type="button" class="cr-btn" data-sa="add">＋ Teil</button></div>
      <div class="cr-hint" style="margin:8px 0">${contentBars() ? `Dein Song hat ${contentBars()} Takte.` : 'Noch kein Audio geladen.'} Der Vorschlag vergleicht die Spuren Takt für Takt. Hier änderst du nur Namen und Grenzen – am Klang ändert sich nichts.</div>
      <div id="sa-list">${s.map((x, i) => {
        const at = b * barS(), w = x.bars + (i === s.length - 1 ? ext : 0), off = tr.filter(t => t.sectionClips && t.sectionClips[x.id] === false).length; const h = `<div class="sa-row" data-i="${i}">
          <div class="sa-top"><button type="button" class="sa-go" data-sa="go" style="--c:${esc(x.color)}" aria-label="Zu „${esc(x.name)}“ springen">▶</button><input type="text" value="${esc(x.name)}" maxlength="24" data-sa-name aria-label="Name"><span class="sa-t">${fmt(at)}<br>Takt ${b + 1}</span></div>
          <div class="sa-len"><button type="button" data-sa="-4" aria-label="4 Takte kürzer">−4</button><button type="button" data-sa="-1" aria-label="1 Takt kürzer">−1</button><b>${w} T</b><button type="button" data-sa="1" aria-label="1 Takt länger">＋1</button><button type="button" data-sa="4" aria-label="4 Takte länger">＋4</button><button type="button" class="sa-more${openIx === i ? ' on' : ''}" data-sa="more" aria-expanded="${openIx === i}">Spuren${off ? ` <small>${off} aus</small>` : ''}</button></div>
          ${openIx === i ? `<div class="sa-ex">${tr.length ? tr.map(t => `<button type="button" class="sa-tr" data-sa-tr="${esc(t.id)}" aria-pressed="${!(t.sectionClips && t.sectionClips[x.id] === false)}" style="--c:${esc(t.color)}">${esc(t.name)}</button>`).join('') : '<span class="cr-hint">Noch keine Spuren.</span>'}<div class="cr-row"><button type="button" class="cr-btn sm" data-sa="split" ${x.bars < 2 ? 'disabled' : ''}>✂ Teilen</button><button type="button" class="cr-btn sm" data-sa="del" ${s.length < 2 ? 'disabled' : ''}>Mit ${i ? 'vorherigem' : 'nächstem'} Teil zusammenlegen</button></div></div>` : ''}</div>`; b += x.bars; return h;
      }).join('')}</div>`;
    r.querySelector('.cr-card').scrollTop = y;
  }
  /* ---- Reiter „Song umbauen“: Teile verschieben, verdoppeln, kürzen, entfernen (songumbau.js) */
  let tab = 'umbau', wait = '', note = '', noteT = 0;
  /* Meldung im Fenster statt als Einblendung – die läge über den Teilen und finge den Finger ab */
  const tell = m => { note = m; clearTimeout(noteT); noteT = setTimeout(() => { note = ''; const e = document.querySelector('#sa-root .sa-wait'); if (e && !wait) e.textContent = ''; }, 5000); };
  const tabs = () => `<div class="sa-tabs" role="group" aria-label="Was möchtest du tun?"><button type="button" data-sa="tab" data-t="umbau" aria-pressed="${tab === 'umbau'}">Song umbauen</button><button type="button" data-sa="tab" data-t="grenzen" aria-pressed="${tab === 'grenzen'}">Grenzen &amp; Namen</button></div>`;
  const nowIx = () => { if (!dawState.isPlaying) return -1; const s = S(); let b = 0; for (let i = 0; i < s.length; i++) { b += s[i].bars; if (dawState.playheadSec < SunArr.at(b) - 0.01 || i === s.length - 1) return i; } return -1; };
  function renderBuild(r, body, s, tot, ext) {
    const tr = window.SunPairs ? SunPairs.visible() : dawState.tracks, nofit = needsFit(), dis = wait ? 'disabled' : '', on = nowIx(); let b = 0;
    const seg = s.map((x, i) => `<i style="flex:${x.bars} 1 0;background:${esc(x.color)}"${i === openIx ? ' class="on"' : ''}></i>`).join('');
    const rows = s.map((x, i) => {
      const at = Math.max(0, SunArr.at(b)), off = tr.filter(t => t.sectionClips && t.sectionClips[x.id] === false).length, op = openIx === i; b += x.bars;
      return `<div class="sa-row sa-u${op ? ' on' : ''}" data-i="${i}"><div class="sa-top">
          <button type="button" class="sa-go" data-sa="play" style="--c:${esc(x.color)}" aria-label="„${esc(x.name)}“ ${on === i ? 'anhalten' : 'anhören'}">${on === i ? '■' : '▶'}</button>
          <button type="button" class="sa-nm" data-sa="more" aria-expanded="${op}"><b>${esc(x.name)}</b><small>${fmt(at)} · ${x.bars} ${x.bars === 1 ? 'Takt' : 'Takte'}${off ? ` · ${off} ${off === 1 ? 'Spur' : 'Spuren'} aus` : ''}</small></button>
          <button type="button" class="sa-mv" data-sa="up" ${i && !wait ? '' : 'disabled'} aria-label="„${esc(x.name)}“ nach vorn">▲</button><button type="button" class="sa-mv" data-sa="down" ${i < s.length - 1 && !wait ? '' : 'disabled'} aria-label="„${esc(x.name)}“ nach hinten">▼</button>
          <span class="sa-grip" aria-hidden="true" title="Ziehen zum Verschieben">≡</span></div>
        ${op ? `<div class="sa-ex"><div class="cr-row"><button type="button" class="cr-btn sm pri" data-sa="dup" ${dis}>Verdoppeln</button><button type="button" class="cr-btn sm" data-sa="seam" ${i ? '' : 'disabled'}>Übergang anhören</button><button type="button" class="cr-btn sm sa-del" data-sa="drop" ${s.length > 1 ? dis : 'disabled'}>Entfernen</button></div>
          <div class="sa-lb">Am Ende kürzen</div><div class="sa-cuts">${[1, 2, 4, 8].map(n => `<button type="button" data-sa="cut" data-n="${n}" ${x.bars > n ? dis : 'disabled'}>−${n} ${n === 1 ? 'Takt' : 'Takte'}</button>`).join('')}</div>
          <div class="sa-lb">Welche Spuren spielen in diesem Teil?</div>${tr.length ? tr.map(t => `<button type="button" class="sa-tr" data-sa-tr="${esc(t.id)}" aria-pressed="${!(t.sectionClips && t.sectionClips[x.id] === false)}" style="--c:${esc(t.color)}">${esc(t.name)}</button>`).join('') : '<span class="cr-hint">Noch keine Spuren.</span>'}</div>` : ''}</div>`;
    }).join('');
    body.innerHTML = tabs() + (nofit ? `<div class="cr-hint" style="margin:10px 0">Dein Song hat ${contentBars()} Takte, der Songaufbau nur ${sum()}. Lass zuerst den Aufbau erkennen, dann kannst du die Teile umbauen.</div><button type="button" class="cr-btn pri" data-sa="detect" ${items().length ? '' : 'disabled'}>🔍 Aufbau erkennen</button>`
      : `<div class="sa-map" aria-hidden="true">${seg}</div><div class="cr-row"><button type="button" class="cr-btn sm" data-sa="undo" ${dis}>↩ Zurück</button>${SunArr.hasOriginal() ? `<button type="button" class="cr-btn sm" data-sa="orig" ${dis}>Original wiederherstellen</button>` : ''}<span class="sa-wait" role="status">${esc(wait || note)}</span></div>
      <div class="cr-hint" style="margin:8px 0">Mit ≡ ziehen oder mit ▲▼ verschieben. Name antippen: verdoppeln, kürzen, Spuren wählen. Alle Spuren wandern gemeinsam, deine Dateien bleiben unverändert.</div><div id="sa-list">${rows}</div>`);
  }
  const DONE = { move: 'Teil verschoben.', dup: 'Teil verdoppelt.', drop: 'Teil entfernt.', cut: 'Teil gekürzt.' };
  async function build(op, i, x, next) {
    if (wait || SunArr.busy()) return; seamStop(); wait = dawState.arr && dawState.arr.bar ? 'Einen Moment …' : 'Takt wird gemessen …'; render(); await nextFrame(); let ok = false;
    try { ok = await SunArr.run(op, i, x); } catch (e) { console.warn('[Umbau]', e); say('Der Umbau ist fehlgeschlagen: ' + (e && e.message), 'error'); } wait = '';
    if (ok) { openIx = next; tell(DONE[op]); } render();
    const el = ok && document.querySelector(`#sa-root .sa-row[data-i="${next}"]`); if (el) el.scrollIntoView({ block: 'nearest' });
  }
  /* Übergang: zwei Takte vor der Grenze bis zwei Takte danach */
  let seamT = 0; const seamStop = () => { clearTimeout(seamT); seamT = 0; };
  async function seam(i) {
    const b = S().slice(0, i).reduce((a, x) => a + x.bars, 0), bar = SunArr.grid().bar, from = Math.max(0, SunArr.at(b) - 2 * bar), len = SunArr.at(b) + 2 * bar - from; seamStop();
    audioEngine.seek(from); if (!dawState.isPlaying) await audioEngine.play(); seamT = setTimeout(() => { seamT = 0; if (dawState.isPlaying) audioEngine.stop(false); render(); }, len * 1000 + 80); render();
  }
  /* Ziehen am Griff */
  function drag(r, e) {
    const row = e.target.closest('.sa-row'), from = +row.dataset.i, card = r.querySelector('.cr-card'), rows = () => [...r.querySelectorAll('.sa-u')]; let to = from, y = e.clientY, raf = 0;
    e.preventDefault(); row.classList.add('sa-drag'); if (navigator.vibrate) try { navigator.vibrate(12); } catch (_) {}
    const mark = () => { const l = rows(); let t = l.length; for (let k = 0; k < l.length; k++) { const q = l[k].getBoundingClientRect(); if (y < q.top + q.height / 2) { t = k; break; } } l.forEach((x, k) => { x.classList.toggle('sa-in', k === t); x.classList.toggle('sa-in2', t === l.length && k === l.length - 1); }); to = t > from ? t - 1 : t; };
    const roll = () => { const q = card.getBoundingClientRect(), d = y < q.top + 70 ? -9 : y > q.bottom - 70 ? 9 : 0; if (d) { card.scrollTop += d; mark(); } raf = requestAnimationFrame(roll); }; raf = requestAnimationFrame(roll);
    const mv = ev => { y = ev.clientY; mark(); }, end = ev => { cancelAnimationFrame(raf); document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', end); document.removeEventListener('pointercancel', end); rows().forEach(x => x.classList.remove('sa-in', 'sa-in2', 'sa-drag')); if (ev.type === 'pointerup' && to !== from) build('move', from, to, to); };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  }
  const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
  async function runDetect(quiet) {
    if (!items().length) { say('Keine Audio-Spur geladen.', 'warn'); return false; } await nextFrame(); let l = null; try { l = recognize(); } catch (e) { console.warn(e); }
    if (!l) { say('Der Aufbau ließ sich nicht erkennen.', 'warn'); return false; } if (!quiet) undo(); apply(l); paint(); if (!quiet) say(`Songaufbau: ${l.length} Teile vorgeschlagen.`, 'success'); return true;
  }
  function open(ix) {
    const m = document.getElementById('file-menu'); if (m) m.hidden = true; if (!window.CreativeUI || !CreativeUI.sheet) return; const fresh = !document.getElementById('sa-root'), r = CreativeUI.sheet('sa-root', '🧱 Songaufbau'); openIx = typeof ix === 'number' ? ix : -1; if (typeof ix === 'number') tab = 'umbau';
    if (fresh) {
      r.addEventListener('click', async e => {
        const t = e.target.closest('[data-sa-tr]'), row = e.target.closest('.sa-row'), i = row ? +row.dataset.i : -1, x = S()[i];
        if (t && x) { const tr = dawState.tracks.find(q => q.id === t.dataset.saTr); if (!tr) return; undo(); if (!tr.sectionClips) tr.sectionClips = {}; const on = tr.sectionClips[x.id] !== false; [tr, window.SunPairs && SunPairs.partner(tr)].forEach(q => { if (q) { if (!q.sectionClips) q.sectionClips = {}; if (on) q.sectionClips[x.id] = false; else delete q.sectionClips[x.id]; } }); paint(); render(); return; }
        const b = e.target.closest('[data-sa]'); if (!b) return; const k = b.dataset.sa;
        if (k === 'tab') { tab = b.dataset.t; render(); return; }
        if (k === 'play') { seamStop(); if (nowIx() === i) { audioEngine.stop(false); } else { audioEngine.seek(Math.max(0, SunArr.at(S().slice(0, i).reduce((a, q) => a + q.bars, 0)))); if (!dawState.isPlaying) await audioEngine.play(); } render(); return; }
        if (k === 'seam') { seam(i); return; }
        if (k === 'up') { build('move', i, i - 1, openIx === i ? i - 1 : -1); return; } if (k === 'down') { build('move', i, i + 1, openIx === i ? i + 1 : -1); return; }
        if (k === 'dup') { build('dup', i, null, i + 1); return; } if (k === 'drop') { build('drop', i, null, -1); return; } if (k === 'cut') { build('cut', i, +b.dataset.n, i); return; }
        if (k === 'undo') { seamStop(); note = ''; __dawUndo(true); render(); return; } if (k === 'orig') { seamStop(); if (SunArr.restore()) { openIx = -1; tell('Original ist zurück.'); } render(); return; }
        if (k === 'detect') { b.disabled = true; b.textContent = 'Vergleiche die Spuren …'; openIx = -1; await runDetect(); render(); }
        else if (k === 'add') { undo(); S().push({ id: newId(), name: 'Teil ' + (S().length + 1), bars: 8, color: COL.teil }); if (contentBars() >= sum() - 8) { const p = S()[S().length - 2]; if (p.bars > 8) p.bars -= 8; } if (fitted()) stamp(); paint(); render(); }
        else if (k === 'go') { let c = 0; for (let q = 0; q < i; q++) c += S()[q].bars; audioEngine.seek(c * barS()); }
        else if (k === 'more') { openIx = openIx === i ? -1 : i; render(); }
        else if (k === 'split') { undo(); if (splitAt(i)) { paint(); render(); } }
        else if (k === 'del') { undo(); if (remove(i)) { openIx = -1; paint(); render(); } }
        else { undo(); if (resize(i, +k)) { paint(); render(); } else say('Weiter geht es hier nicht.', 'info'); }
      });
      r.addEventListener('pointerdown', e => { if (e.target.closest('.sa-grip') && !wait) drag(r, e); });
      if (window.SunTick) { let was = -2; SunTick.every(400, () => { if (r.hidden || tab !== 'umbau' || wait) return; const n = nowIx(); if (n === was) return; was = n; r.querySelectorAll('.sa-u .sa-go').forEach((x, q) => { x.textContent = q === n ? '■' : '▶'; }); }); }
      r.addEventListener('change', e => { if (!e.target.matches('[data-sa-name]')) return; const x = S()[+e.target.closest('.sa-row').dataset.i], v = e.target.value.trim().slice(0, 24); if (x && v && v !== x.name) { undo(); x.name = v; paint(); } });
    }
    render(); r.hidden = false; const el = openIx >= 0 && r.querySelector(`.sa-row[data-i="${openIx}"]`); if (el) el.scrollIntoView({ block: 'center' });
  }

  /* ---------------------------------------------------------------- Hinweis-Leiste über den Spuren (doppelte Instrumente · Aufbau passt nicht) */
  let sig = '', askFile = false;
  async function midiFull(b, files) {
    b.disabled = true; b.textContent = 'Lade …'; undo(); const r = files ? { n: await SunMidi.reload(Object.assign(files, { manual: true })), want: 1 } : await SunMidi.upgrade(), left = SunMidi.foldedTracks().length; askFile = left > 0; SunMidi.kill(); if (window.SunPairs) SunPairs.refresh();
    say(r.n ? `${r.n} MIDI-${r.n === 1 ? 'Spur' : 'Spuren'} in voller Länge geladen.` + (left ? ` Für ${left} fehlt die Datei.` : '') : 'Die MIDI-Dateien sind nicht mehr gespeichert. Wähle bitte die ZIP von Suno.', r.n ? 'success' : 'warn');
  }
  function pickMidi(b) { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = '.zip,.mid,.midi,application/zip,audio/midi'; i.onchange = async () => { try { const l = (await window.__importTools.collect([...i.files])).filter(x => x.kind === 'midi').map(x => ({ name: x.name, get: async () => { const q = await x.get(); return q.arrayBuffer ? q.arrayBuffer() : q; } })); await midiFull(b, l); } catch (e) { say('Datei nicht lesbar: ' + (e && e.message), 'warn'); } sig = '?'; hint(); }; i.click(); }
  function hint() {
    const lanes = document.getElementById('multitrack-lanes'); if (!lanes || typeof dawState === 'undefined') return; let el = document.getElementById('sp-hint');
    const pairs = window.SunPairs ? SunPairs.candidates().length : 0, old = !pairs && window.SunMidi ? SunMidi.foldedTracks().length : 0, fit = !pairs && !old && needsFit(), k = pairs ? 'p' + pairs : old ? 'm' + old + askFile : fit ? 'f' + contentBars() + '/' + sum() : ''; if (k === sig && (el || !k)) return; sig = k;
    if (!el) { el = document.createElement('div'); el.id = 'sp-hint'; el.setAttribute('role', 'status'); lanes.parentNode.insertBefore(el, lanes);
      el.addEventListener('click', async e => { const b = e.target.closest('[data-sp]'); if (!b) return; const a = b.dataset.sp;
        if (a === 'pair') { undo(); const n = SunPairs.linkAll(); SunPairs.refresh(); say(n === 1 ? '1 Instrument zusammengefasst – es spielt das Audio.' : `${n} Instrumente zusammengefasst – es spielt jeweils das Audio.`, 'success'); }
        else if (a === 'midi') await midiFull(b); else if (a === 'midifile') { pickMidi(b); return; } else if (a === 'nomidi') SunMidi.foldedTracks().forEach(t => { t.foldOk = true; }); else if (a === 'nopair') SunPairs.keepAll(); else if (a === 'fit') { b.disabled = true; b.textContent = 'Vergleiche …'; await runDetect(); } else if (a === 'nofit' && S()[0]) S()[0].keep = true;
        sig = '?'; hint(); }); }
    el.hidden = !k; if (!k) { el.innerHTML = ''; return; }
    el.innerHTML = pairs ? `<span>${pairs === 1 ? '1 Instrument liegt' : pairs + ' Instrumente liegen'} doppelt vor: als Audio und als MIDI. Beides spielt gleichzeitig.</span><button type="button" class="pri" data-sp="pair">Zusammenfassen</button><button type="button" data-sp="nopair">So lassen</button>`
      : old ? `<span>${old === 1 ? '1 MIDI-Spur ist' : old + ' MIDI-Spuren sind'} noch auf 2 Takte zusammengestaucht (alte Version). Das überlastet das Handy.</span><button type="button" class="pri" data-sp="${askFile ? 'midifile' : 'midi'}">${askFile ? 'ZIP wählen' : 'In voller Länge laden'}</button><button type="button" data-sp="nomidi">So lassen</button>`
      : `<span>Dein Song hat ${contentBars()} Takte, der Songaufbau nur ${sum()}.</span><button type="button" class="pri" data-sp="fit">Aufbau erkennen</button><button type="button" data-sp="nofit">So lassen</button>`;
  }
  /* Drehen des Handys: Feldbreiten (Name oder Kürzel) neu bestimmen – nur bei neuer Breite, damit die Tastatur beim Umbenennen nichts neu zeichnet */
  let lastW = innerWidth, rt = 0;
  window.addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(rt); rt = setTimeout(paint, 180); });
  if (window.SunTick) SunTick.every(700, () => { try { hint(); } catch (_) {} });
  window.SunParts = { stamp, detect, recognize, runDetect, apply, sync, reset, resize, splitAt, remove, fitted, needsFit, contentBars, abbr, open, render, hint, COL };
})();
