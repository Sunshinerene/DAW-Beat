/* ===== Sunshine@R · MIDI in voller Songlänge =====
   Früher faltete der Import alle Noten eines Songs auf ein 2-Takt-Muster (32 Schritte). Bei Suno-MIDI starteten dadurch Dutzende Töne gleichzeitig –
   Ton weg, App hing. Jetzt gibt es zwei Arten MIDI-Spuren:
   · Muster (wie bisher): 32 Schritte, läuft in Schleife. tr.midiLen fehlt.
   · Volle Länge: tr.midiLen = Länge in Schritten (16tel); note.start zählt ab Songanfang, darf Nachkommastellen haben. tr.midiRef = { bpm, trim }:
     Tempo und Versatz, für die die Startwerte gelten. Ändert sich eines davon, rechnet sync() um – die Noten bleiben so beim Audio.
   Dazu Tonverwaltung fürs Abspielen: Höchstzahl gleichzeitiger Töne, sofortiges Beenden bei Pause/Umschalten. */
(function () {
  'use strict';
  const T = () => (typeof dawState !== 'undefined' && dawState.tracks) || [];
  const isFull = t => !!t && t.type === 'midi' && t.midiLen > 32;
  const notesOf = t => (t.id === dawState.activeMidiTrackId ? dawState.midiNotes : t.midiNotes) || [];
  const active = () => T().find(t => t.id === dawState.activeMidiTrackId && t.type === 'midi') || null;
  const stepSec = () => 15 / dawState.bpm;

  /* ---------------------------------------------------------------- Datei lesen: Noten in Sekunden, Tempo-Wechsel berücksichtigt */
  function parse(ab) {
    const v = new DataView(ab), n = v.byteLength; if (n < 14 || v.getUint32(0) !== 0x4D546864) throw new Error('Ungültige MIDI-Datei');
    const div = v.getUint16(12), smpte = div & 0x8000, tpb = smpte ? 0 : div || 480, tickSec = smpte ? 1 / ((256 - (div >> 8)) * (div & 255 || 1)) : 0;
    let pos = 8 + v.getUint32(4); const raw = [], tempo = [];
    while (pos + 8 <= n) {
      const id = v.getUint32(pos), len = v.getUint32(pos + 4); pos += 8; const end = Math.min(n, pos + len); if (id !== 0x4D54726B) { pos = end; continue; }
      let tick = 0, run = 0; const on = {}; const vlq = () => { let x = 0; while (pos < end) { const b = v.getUint8(pos++); x = x * 128 + (b & 127); if (!(b & 128)) break; } return x; };
      const off = (k, t) => { const q = on[k]; if (q && q.length) { const o = q.shift(); raw.push({ a: o.t, b: Math.max(o.t + 1, t), p: k & 127, c: k >> 7, v: o.v }); } };
      while (pos < end) {
        tick += vlq(); if (pos >= end) break; let st = v.getUint8(pos); if (st < 0x80) st = run; else { pos++; if (st < 0xF0) run = st; }
        const cmd = st & 0xF0, ch = st & 15;
        if (cmd === 0x90 || cmd === 0x80) { const p = v.getUint8(pos++) & 127, vel = pos < end ? v.getUint8(pos++) & 127 : 0, k = ch << 7 | p; if (cmd === 0x90 && vel) (on[k] = on[k] || []).push({ t: tick, v: vel }); else off(k, tick); }
        else if (cmd === 0xA0 || cmd === 0xB0 || cmd === 0xE0) pos += 2; else if (cmd === 0xC0 || cmd === 0xD0) pos++;
        else if (st === 0xFF) { const ty = v.getUint8(pos++), l = vlq(); if (ty === 0x51 && l === 3 && pos + 3 <= end) { const us = v.getUint8(pos) << 16 | v.getUint8(pos + 1) << 8 | v.getUint8(pos + 2); if (us > 0) tempo.push({ t: tick, us }); } pos += l; }
        else if (st === 0xF0 || st === 0xF7) pos += vlq(); else if (!st) break;
      }
      Object.keys(on).forEach(k => { while (on[k].length) off(+k, tick); }); pos = end;
    }
    tempo.sort((a, b) => a.t - b.t); const map = [{ t: 0, s: 0, us: tempo.length && tempo[0].t === 0 ? tempo[0].us : 500000 }];
    tempo.forEach(e => { const l = map[map.length - 1]; if (e.t === l.t) { l.us = e.us; return; } map.push({ t: e.t, s: l.s + (e.t - l.t) / (tpb || 1) * l.us / 1e6, us: e.us }); });
    const sec = t => { if (smpte) return t * tickSec; let i = map.length - 1; while (i > 0 && map[i].t > t) i--; return map[i].s + (t - map[i].t) / tpb * map[i].us / 1e6; };
    const notes = raw.map(r => ({ t0: sec(r.a), t1: sec(r.b), pitch: r.p, vel: r.v, ch: r.c })).sort((a, b) => a.t0 - b.t0 || a.pitch - b.pitch);
    return { notes, bpm: tempo.length ? 6e7 / tempo[0].us : null, end: notes.reduce((m, x) => Math.max(m, x.t1), 0), drums: notes.length > 0 && notes.every(x => x.ch === 9) };
  }

  /* ---------------------------------------------------------------- Umrechnen, Übernehmen */
  const snap = x => { const r = Math.round(x); return Math.abs(x - r) < 0.13 ? r : Math.round(x * 100) / 100; };
  const barsUp = s => Math.max(48, Math.ceil(s / 16 - 0.02) * 16);
  let idc = 0; const nid = () => 'n' + Date.now().toString(36) + (idc++).toString(36);
  function sync() {
    T().forEach(t => {
      if (!isFull(t) || !t.midiRef) return; const r = t.midiRef, bpm = dawState.bpm, tr = dawState.startOffsetMs / 1000; if (r.bpm === bpm && r.trim === tr) return;
      const k = bpm / r.bpm, d = (r.trim - tr) * bpm / 15, lists = [t.midiNotes]; if (t.id === dawState.activeMidiTrackId && dawState.midiNotes !== t.midiNotes) lists.push(dawState.midiNotes);
      lists.forEach(l => (l || []).forEach(n => { n.start = Math.round((n.start * k + d) * 1000) / 1000; n.dur = Math.max(0.1, Math.round(n.dur * k * 1000) / 1000); }));
      t.midiLen = barsUp(t.midiLen * k); t.midiRef = { bpm, trim: tr };
    });
  }
  /* gelesene Datei in eine Spur legen; kurze Dateien (bis 2 Takte) bleiben ein Muster in Schleife */
  function fill(t, p) {
    const f = 1 / stepSec(), len = Math.ceil(p.end * f - 0.1); let list;
    if (len <= 32) { list = p.notes.map(n => { let q = n.pitch; while (q < 36) q += 12; while (q > 71) q -= 12; return { id: nid(), pitch: q, start: Math.min(31, Math.round(n.t0 * f)), dur: Math.max(1, Math.min(16, Math.round((n.t1 - n.t0) * f))), vel: n.vel }; }); delete t.midiLen; delete t.midiRef; }
    else { list = p.notes.map(n => ({ id: nid(), pitch: n.pitch, start: snap(n.t0 * f), dur: Math.max(0.25, Math.round((n.t1 - n.t0) * f * 100) / 100), vel: n.vel })); t.midiLen = barsUp(len); t.midiRef = { bpm: dawState.bpm, trim: 0 }; }
    t.midiNotes = list; if (t.id === dawState.activeMidiTrackId) dawState.midiNotes = JSON.parse(JSON.stringify(list));
    if (!t.instrument || t.instrument === 'global') { const i = instrumentFor(t.name, p.drums); if (i && len > 32) t.instrument = i; }
    sync(); return list.length;
  }
  /* passender Klang zum Instrument der Spur (nur, wenn noch keiner gewählt ist) */
  const VOICE = [[/drum|percuss|beat|kick|snare|hat|cymbal|schlag/i, 'drumkit'], [/bass|808/i, 'subBass'], [/string|violin|cello|streich|geige/i, 'strings'], [/organ|orgel/i, 'organ'], [/pad|choir|chor\b|fläche/i, 'pad'], [/guitar|gitarre|harp|banjo|pluck/i, 'pluck'], [/bell|marimba|glock/i, 'rapBell'], [/brass|trumpet|sax|wind|bläser|lead|synth/i, 'sawLead'], [/./, 'epiano']];
  const instrumentFor = (name, drums) => drums ? 'drumkit' : (VOICE.find(x => x[0].test(/vocal|gesang|stimme/i.test(name || '') ? 'x' : name || 'x')) || [])[1];

  /* ---------------------------------------------------------------- Tonverwaltung */
  let live = [];
  const CAP_TRACK = 12, CAP_ALL = 44, CAP_STEP = 18;   /* gleichzeitig je Spur · insgesamt · neu je 16tel-Schritt */
  let stepT = -1, stepN = 0; const heard = new Map();
  const release = (x, t) => { try { x.h.stop(t); } catch (_) {} };
  function kill(id) { let t = 0; try { t = audioEngine.ctx.currentTime; } catch (_) {} live = live.filter(x => { if (id && x.id !== id) return true; release(x, t); return false; }); }
  function room(id, time) {   /* Platz schaffen: der älteste Ton weicht */
    live = live.filter(x => x.end > time); const own = live.filter(x => x.id === id); if (own.length >= CAP_TRACK) { release(own[0], time); live.splice(live.indexOf(own[0]), 1); }
    if (live.length >= CAP_ALL) release(live.shift(), time);
  }
  const audible = t => !t.pairOff && (T().some(x => x.solo) ? t.solo : !t.mute);
  const lite = () => T().filter(t => t.type === 'midi' && audible(t) && t.instrument !== 'sf' && t.instrument !== 'drumkit').length > 2;
  /* gleiche Tonhöhe auf demselben Schritt nur einmal (alte, gefaltete Spuren enthalten Dutzende Doppel) */
  function uniq(list) { if (list.length < 2) return list; const m = new Map(); list.forEach(n => { const o = m.get(n.pitch); if (!o || n.dur > o.dur) m.set(n.pitch, n); }); return m.size === list.length ? list : [...m.values()]; }
  /* Noten, die in Schritt abs (ab Songanfang) beginnen: [{ note, at: Versatz in Schritten, vel }] */
  function at(t, abs) {
    const N = notesOf(t); if (isFull(t)) { const r = []; for (let i = 0; i < N.length; i++) { const s = N[i].start; if (s >= abs && s < abs + 1) r.push(N[i]); } return uniq(r).map(n => ({ note: n, at: n.start - abs, vel: (n.vel || 100) / 127 })); }
    const s32 = abs % 32, V = t.id === dawState.activeMidiTrackId ? dawState.stepVelocities : (t.stepVelocities || dawState.stepVelocities); return uniq(N.filter(n => n.start === s32)).slice(0, CAP_TRACK).map(n => ({ note: n, at: 0, vel: (V[s32] || n.vel || 105) / 127 }));
  }
  const durOf = (n, sp) => Math.max(0.06, n.dur * sp * 0.95);
  function playStep(eng, t, dest, abs, time, sp) {
    const on = audible(t), was = heard.get(t.id); heard.set(t.id, on); if (!on) return;   /* stumm: gar nicht erst berechnen */
    if (was === false) chaseOne(eng, t, time, abs);   /* „Stumm“ aufgehoben: lange Noten klingen gleich weiter */
    if (time !== stepT) { stepT = time; stepN = 0; }
    let l = at(t, abs); if (l.length > 4 && folded(t)) l = l.sort((a, b) => b.vel - a.vel).slice(0, 3);
    l.forEach(x => { if (stepN++ < CAP_STEP) voice(eng, t, dest, time + x.at * sp, x.note.pitch, durOf(x.note, sp), x.vel); });
  }
  function voice(eng, t, dest, time, pitch, dur, vel) {
    room(t.id, time); const h = synthMidiVoice(eng.ctx, dest, time, midiVoiceOpts(t, { midiNote: pitch, durationSec: dur, velocity: vel, lite: lite() })); if (h) live.push({ id: t.id, end: h.end, h });
  }
  /* Start mitten im Song: bereits klingende lange Noten mit der Restlänge anspielen */
  function chaseOne(eng, t, now, pos) {
    const node = eng.channelNodes[t.id], sp = stepSec(); if (!isFull(t) || !node || !audible(t) || t.instrument === 'drumkit') return;
    uniq(notesOf(t).filter(n => n.start < Math.floor(pos) && n.start + n.dur > pos + 1)).slice(0, 6).forEach(n => voice(eng, t, node.input, now + 0.01, n.pitch, (n.start + n.dur - pos) * sp * 0.95, (n.vel || 100) / 127));
  }
  function chase(eng, now, pos) { sync(); heard.clear(); T().forEach(t => chaseOne(eng, t, now, pos)); }

  /* ---------------------------------------------------------------- Ausschnitt im Piano Roll */
  const V = { start: 0, follow: true, id: null };
  const view = () => { const t = active(); if (!isFull(t)) return 0; if (V.id !== t.id) { V.id = t.id; V.start = 0; if (!dawState.isPlaying) { const f = notesOf(t).find(n => n.start >= 0); if (f && f.start >= 32) V.start = Math.floor(f.start / 32) * 32; } } return Math.min(V.start, Math.max(0, t.midiLen - 32)); };
  function go(step) { const t = active(); if (!isFull(t)) return; V.start = Math.max(0, Math.min(Math.ceil(t.midiLen / 32) * 32 - 32, Math.floor(step / 32) * 32)); nav(true); drawPianoRoll(); drawVelocityLane(); }
  function range() {
    const t = active(); let lo = 36, hi = 71; if (isFull(t)) notesOf(t).forEach(n => { if (n.pitch < lo) lo = n.pitch; if (n.pitch > hi) hi = n.pitch; }); lo = Math.max(0, Math.floor(lo / 12) * 12); hi = Math.min(127, Math.ceil((hi + 1) / 12) * 12 - 1); return { lo, hi, n: hi - lo + 1 };
  }
  /* Noten des gezeigten Ausschnitts (0–31) bzw. ersetzen – Generatoren arbeiten immer auf zwei Takten */
  const windowNotes = () => { const s = view(); return isFull(active()) ? dawState.midiNotes.filter(n => n.start >= s && n.start < s + 32).map(n => Object.assign({}, n, { start: Math.floor(n.start - s), dur: Math.max(1, Math.round(n.dur)) })) : dawState.midiNotes; };
  function put(list) {
    if (!isFull(active())) { dawState.midiNotes = list; return false; } const s = view();
    dawState.midiNotes = dawState.midiNotes.filter(n => n.start < s || n.start >= s + 32).concat(list.map(n => Object.assign({}, n, { start: n.start + s }))).sort((a, b) => a.start - b.start); return true;
  }
  let navSig = '';
  function nav(force) {
    const box = document.getElementById('piano-roll-container'); if (!box) return; const t = active(), full = isFull(t); let el = document.getElementById('pr-nav');
    if (!full) { if (el) el.hidden = true; navSig = ''; return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'pr-nav'; el.innerHTML = '<button type="button" data-pr="-1" aria-label="Zwei Takte zurück">◀</button><div class="pr-mid"><b></b><input type="range" min="0" step="1" aria-label="Stelle im Song"></div><button type="button" data-pr="1" aria-label="Zwei Takte vor">▶</button><button type="button" data-pr="f" aria-pressed="true">Folgen</button>';
      box.parentNode.insertBefore(el, box);
      el.addEventListener('click', e => { const b = e.target.closest('[data-pr]'); if (!b) return; if (b.dataset.pr === 'f') { V.follow = !V.follow; nav(true); return; } if (dawState.isPlaying) V.follow = false; go(view() + 32 * +b.dataset.pr); });
      el.querySelector('input').addEventListener('input', e => { if (dawState.isPlaying) V.follow = false; go(+e.target.value * 32); });
    }
    const s = view(), k = [t.id, s, t.midiLen, V.follow].join(); if (!force && k === navSig && !el.hidden) return; navSig = k; el.hidden = false; const pages = Math.ceil(t.midiLen / 32), bar = s / 16 + 1;
    el.querySelector('b').textContent = `Takt ${bar}–${bar + 1} von ${Math.round(t.midiLen / 16)}`; const i = el.querySelector('input'); i.max = pages - 1; i.value = s / 32; el.querySelector('[data-pr=f]').setAttribute('aria-pressed', String(V.follow));
  }
  function follow() { if (!V.follow || !dawState.isPlaying || !isFull(active())) return; const s = Math.floor(dawState.playheadSec / stepSec() / 32) * 32; if (s !== V.start) { V.start = s; drawVelocityLane(); } }

  /* ---------------------------------------------------------------- Alte Projekte: gefaltete Spuren erkennen und aus dem App-Speicher neu laden */
  function folded(t) { if (!t || t.type !== 'midi' || t.midiLen || t.foldOk) return false; const N = notesOf(t); if (N.length < 60) return false; return N.length - new Set(N.map(n => n.start + '|' + n.pitch)).size > N.length * 0.25; }
  const foldedTracks = () => T().filter(folded);
  /* auch dünn besetzte Spuren aus einem Suno-Import (Paar oder bereinigter Name) wurden gefaltet – sie überlasten nichts, sollen aber mitgeladen werden */
  const suspect = t => !!t && t.type === 'midi' && !t.midiLen && !t.foldOk && !!(t.pair || t.nameFull) && notesOf(t).length > 0;
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  /* files = [{ name, get() → ArrayBuffer }], neueste zuerst */
  async function reload(files, list) {
    const base = window.SunNames ? SunNames.base : s => s; let n = 0;
    for (const t of list || T().filter(t => folded(t) || suspect(t))) {
      const full = norm(t.nameFull), short = norm(t.name), hit = files.filter(f => /\.midi?$/i.test(f.name)), pick = (full && hit.find(f => norm(base(f.name)).indexOf(full) === 0)) || (!full || files.manual ? hit.find(f => norm(window.SunNames ? SunNames.one(f.name) : f.name) === short) : null); if (!pick) continue;
      try { const p = parse(await pick.get()); if (p.end / stepSec() <= 32.1) continue; if (fill(t, p)) { delete t.foldOk; n++; } } catch (e) { console.warn('[MIDI]', pick.name, e); }
    }
    return n;
  }
  async function upgrade(list) { const want = (list || T().filter(t => folded(t) || suspect(t))).length; if (!want) return { n: 0, want }; let files = []; try { files = await window.__importTools.cachedFiles(/\.midi?$/i); } catch (e) { console.warn(e); } return { n: await reload(files, list), want }; }
  const endSec = () => { sync(); return T().reduce((m, t) => isFull(t) ? Math.max(m, notesOf(t).reduce((a, n) => Math.max(a, n.start + n.dur), 0) * stepSec()) : m, 0); };

  window.SunMidi = { isFull, notesOf, active, parse, fill, sync, at, durOf, playStep, voice, chase, kill, live: () => live.length, lite, view, go, range, windowNotes, put, nav, follow, V, folded, suspect, foldedTracks, reload, upgrade, endSec, instrumentFor, stepSec, CAP_ALL, CAP_TRACK };
})();
