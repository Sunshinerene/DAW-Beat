/* ===== Sunshine@R · Drum-Muster (1.93) =====
   Vier Muster A–D je Projekt, jedes mit Kick, Bass (+ Ton), Clap, Hi-Hat und FX zu je 16 Schritten. Ein Schritt ist 0 (aus) oder seine Anschlagstärke (LV).
   Das Muster, das gerade bearbeitet wird, liegt wie seit jeher in dawState.seqKick … seqFx; die anderen in dawState.drums.pat.
   dawState.drums = { cur: 0–3, pat: [Muster|null ×4], swing: 0–100, fill: D im letzten Takt jedes Teils } oder null (nur Muster A, kein Swing).
   Welcher Songteil welches Muster spielt, steht am Teil selbst: section.drum = 0–3 (fehlt = A) – so wandert es beim Umbauen, Zurück und Speichern mit.
   Wiedergabe, WAV- und MIDI-Export fragen alle hier nach: at(Takt), delay(Schritt), out(…) für die Stärke. */
(function () {
  'use strict';
  const { clamp, esc, say } = window.SunUtil, $ = id => document.getElementById(id);
  const ROW = { kick: 'seqKick', bass: 'seqBass', pitch: 'seqBassPitch', clap: 'seqClap', hat: 'seqHat', fx: 'seqFx' }, KEYS = Object.keys(ROW), ABC = ['A', 'B', 'C', 'D'], N16 = () => new Array(16).fill(0);
  const LV = [{ k: 'a', v: 1.4, n: 'Betont' }, { k: 'n', v: 1, n: 'Normal' }, { k: 'l', v: 0.5, n: 'Leise' }, { k: 'g', v: 0.22, n: 'Ganz leise' }];
  const NONE = Object.freeze({ cur: 0, pat: Object.freeze([null, null, null, null]), swing: 0, fill: false }), EMPTY = Object.freeze(Object.fromEntries(KEYS.map(k => [k, Object.freeze(N16())])));
  const D = () => dawState.drums || NONE, own = () => dawState.drums || (dawState.drums = { cur: 0, pat: [null, null, null, null], swing: 0, fill: false });
  const live = () => Object.fromEntries(KEYS.map(k => [k, dawState[ROW[k]]])), copy = p => Object.fromEntries(KEYS.map(k => [k, Array.from(p[k] || EMPTY[k])]));
  const get = i => (i === D().cur ? live() : D().pat[i] || EMPTY);
  const empty = i => { const p = get(i); return !KEYS.some(k => k !== 'pitch' && p[k].some(Boolean)); };
  const used = row => ABC.some((_, i) => get(i)[row].some(Boolean));
  const put = p => { KEYS.forEach(k => { dawState[ROW[k]] = Array.from(p[k] || EMPTY[k]); }); };
  let pen = 1, clip = null, aud = false, started = false, running = -1, burst = 0;

  /* ---------------------------------------------------------------- Wiedergabe und Export */
  const seq = t => t.type === 'kick' || t.type === 'bass' || t.type === 'fx' || t.id === 'ownKick' || t.id === 'ownBass' || t.id === 'fxTrack';
  const shown = () => { const p = $('tab-panel-drums'); return !!p && p.offsetParent !== null; };
  const audition = () => aud && shown();   /* „Vorhören“: überall das gewählte Muster, solange die Drums offen sind */
  function index(bar, song) {
    if (!song && audition()) return D().cur; const { section, barInSection } = audioEngine.getSectionAtBar(bar);
    if (D().fill && section.bars > 1 && barInSection === section.bars - 1 && !empty(3)) return 3; return clamp(section.drum | 0, 0, 3);
  }
  const at = (bar, song) => get(index(bar, song));
  const plays = (t, section) => t.sectionClips[section.id] !== false || (seq(t) && audition());
  /* Swing: jedes zweite Sechzehntel kommt später – 66 % ist der Triolen-Swing, 100 % ein punktierter */
  const delay = (step, sec16) => (step % 2 ? D().swing / 200 * sec16 : 0);
  /* Anschlagstärke als kleiner Regler vor dem Kanal; normale Schläge gehen unverändert durch */
  const out = (ctx, dest, v) => { if (v === 1) return dest; const g = ctx.createGain(); g.gain.value = v; g.connect(dest); return g; };
  const hatStep = s => (s % 4 ? s : 0);   /* synthHatClap macht aus den Schritten 5 und 13 einen Clap – der hat jetzt seine eigene Reihe */

  /* ---------------------------------------------------------------- Bearbeiten (jede Aktion: ein Rückgängig-Schritt) */
  const undo = () => { burst = 0; if (window.__dawPushUndo) window.__dawPushUndo(); };
  const undoStep = () => { const n = Date.now(); if (n - burst > 4000 && window.__dawPushUndo) window.__dawPushUndo(); burst = n; };   /* zusammenhängendes Tippen zählt als ein Schritt */
  const redraw = () => { renderDrumSequencerGrids(); renderAllTrackCanvases(); };
  function select(i) { const d = own(); if (i === d.cur) return; d.pat[d.cur] = copy(live()); const p = d.pat[i]; d.cur = i; d.pat[i] = null; put(p || EMPTY); burst = 0; redraw(); }
  function assign(id) { const s = dawState.sections.find(x => x.id === id); if (!s) return; undo(); const c = D().cur; if (!c || s.drum === c) delete s.drum; else s.drum = c; redraw(); }
  function everywhere() { undo(); const c = D().cur; dawState.sections.forEach(s => { if (c) s.drum = c; else delete s.drum; }); redraw(); }
  function tap(row, i) { undoStep(); const a = dawState[ROW[row]]; a[i] = a[i] === pen ? 0 : pen; redraw(); }
  function level(row, i, v) { undoStep(); dawState[ROW[row]][i] = v; redraw(); }
  const lvOf = v => (LV.find(l => Math.abs(l.v - v) < 0.12) || LV[1]);

  const S = s => s.split('').map(c => ({ '.': 0, x: 1, X: 1.4, o: 0.5, g: 0.22 }[c] || 0));
  const PRESET = {
    techno44: { n: 'Techno 4/4', c: '#67e8f9', m: 'rolling', kick: 'x...x...x...x...', bass: '..x...x...x...x.', clap: '....x.......x...', hat: '..x...x...x...x.' },
    hardtrance: { n: 'Hard Trance', c: '#d8b4fe', m: 'rolling', kick: 'x...x...x...x.x.', bass: '.xxx.xxx.xxx.xxx', clap: '....x.......x...', hat: '..x...x...x...xx' },
    house: { n: 'House', c: '#7dd3fc', m: 'rolling', kick: 'x...x...x...x...', bass: '..x..x....x..xo.', clap: '....x.......x...', hat: 'g.xgg.xgg.xgg.xo' },
    boombap: { n: 'Boom-Bap', c: '#6ee7b7', m: '808', kick: 'x......x..x.....', bass: 'x......x..x.....', clap: '....x.......x...', hat: 'x.x...x.x.x...x.' },
    trap808: { n: 'Trap 808', c: '#fcd34d', m: '808', kick: 'x..x..x...x..x..', bass: 'x..x..x...x..x.x', clap: '....x.......x...', hat: 'xxxx.xxxxxxx.xxx' },
    dnb: { n: 'Drum & Bass', c: '#fda4af', m: '808', kick: 'X.........x.....', bass: 'x.....o...x..o..', clap: '....X..g.g..X..g', hat: 'x.o.x.o.x.o.x.oo' },
    dembow: { n: 'Dembow', c: '#fdba74', m: '808', kick: 'x...x...x...x...', bass: 'x..o..x.x..o..x.', clap: '...x..x....x..x.', hat: 'x.o.x.o.x.o.x.o.' },
    fill: { n: 'Übergang (Fill)', c: '#f0abfc', kick: 'x...x...x.x.....', bass: '................', clap: '....x..googoxxXX', hat: 'x.o.x.o.........', fx: '........x.......' }
  };
  function preset(k) {
    undo(); const p = PRESET[k]; if (!p) { put(EMPTY); redraw(); return; }
    put({ kick: S(p.kick), bass: S(p.bass), pitch: dawState.seqBassPitch, clap: S(p.clap), hat: S(p.hat), fx: p.fx ? S(p.fx) : dawState.seqFx }); if (p.m) dawState.bassMode = p.m; redraw();
  }

  /* Beat von außen (Beatbox): Kick, Clap und Hi-Hat in Muster i legen, Bass, FX und alles andere bleiben. Fehlt die Kick-Spur, wird sie angelegt. */
  function take(i, P, swing) {
    undo(); if (i !== D().cur) select(i); burst = 0; put({ ...live(), kick: P.kick, clap: P.clap, hat: P.hat }); if (swing != null) own().swing = swing; let neu = false; if (!dawState.tracks.some(t => t.type === 'kick' || t.id === 'ownKick')) { createTrack('kick', ''); neu = true; renderMultiTrackLanes(); renderVerticalMixer(); audioEngine.syncAudioParams(); } redraw(); return neu;
  }
  /* ein Takt nur mit Schlagzeug als nahtlose Schleife (Probehören ohne Song) */
  async function loop(P, swing) {
    const sr = audioEngine.ctx.sampleRate, s16 = 60 / dawState.bpm / 4, n = Math.round(16 * s16 * sr), o = new OfflineAudioContext(2, n * 2, sr), g = o.createGain(); g.gain.value = 0.7; g.connect(o.destination);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const t = r * n / sr + (i + (i % 2 ? (swing || 0) / 200 : 0)) * s16; if (P.kick[i]) synthKick(o, out(o, g, P.kick[i]), t, { tuneHz: dawState.kickTuneHz, punch: dawState.kickPunch, decayMs: dawState.kickDecayMs }); if (P.clap[i]) synthHatClap(o, out(o, g, P.clap[i]), audioEngine.noiseBuffer, t, 4); if (P.hat[i]) synthHatClap(o, out(o, g, P.hat[i]), audioEngine.noiseBuffer, t, hatStep(i)); }
    const b = await o.startRendering(), l = audioEngine.ctx.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) l.copyToChannel(b.getChannelData(c).subarray(n), c); return l;   /* zweiter Durchlauf: Nachklang des ersten ist schon drin */
  }

  /* ---------------------------------------------------------------- ältere Projekte: Clap lag auf den Hi-Hat-Schritten 5 und 13 */
  function upgrade(st) { if (!('drums' in st)) dawState.drums = null; if ('seqClap' in st) return; const h = Array.from(dawState.seqHat || EMPTY.hat), c = N16(); [4, 12].forEach(i => { c[i] = h[i]; h[i] = 0; }); dawState.seqHat = h; dawState.seqClap = c; }
  function reset() { dawState.drums = null; dawState.sections.forEach(s => { delete s.drum; }); aud = started = false; }
  const sig = () => { const d = D(); return KEYS.map(k => dawState[ROW[k]].join()).join('/') + '|' + d.cur + '|' + (d.fill ? 1 : 0) + JSON.stringify(d.pat) + dawState.sections.map(s => s.bars + ':' + (s.drum | 0)).join(); };

  /* ---------------------------------------------------------------- Anzeige */
  function hear(on) {
    if (on === aud) return; aud = on;
    if (on) { if (!dawState.isPlaying) { started = true; audioEngine.play(); } } else { if (started && dawState.isPlaying) audioEngine.stop(false); started = false; }
    paint();
  }
  /* gerade klingendes Muster markieren; Schritte leuchten nur, wenn es auch das angezeigte ist */
  function run(step, i) { const on = step < 0 ? -1 : i == null ? D().cur : i; if (on !== running) { running = on; document.querySelectorAll('#dm-head .dm-p').forEach((b, k) => b.classList.toggle('run', k === on)); } if (step < 0 && !dawState.isPlaying && aud) { aud = started = false; paint(); } return on === D().cur ? step : -1; }
  const swingName = v => (v === 0 ? 'gerade' : v < 30 ? 'leicht' : v < 58 ? 'locker' : v < 75 ? 'Triole' : 'stark');
  function build() {
    const head = $('dm-head'); if (!head || head.dataset.ok) return head; head.dataset.ok = '1';
    head.innerHTML = '<div class="dm-row"><div class="dm-tabs" role="group" aria-label="Muster">' + ABC.map((a, i) => '<button type="button" class="dm-p" data-dm="sel" data-i="' + i + '" aria-label="Muster ' + a + '">' + a + '</button>').join('') + '</div>' +
      '<button type="button" class="dm-b dm-h" data-dm="hear" aria-pressed="false"><i>▶</i> Vorhören</button><button type="button" class="dm-b" data-dm="copy">Kopieren</button><button type="button" class="dm-b" data-dm="paste">Einfügen</button></div>' +
      '<div class="dm-hint" id="dm-hint" hidden></div>' +
      '<div class="dm-pre"><button type="button" class="drum-preset-btn dm-bb" data-dm="beat">🎤 Beatbox</button>' + Object.keys(PRESET).map(k => '<button type="button" data-drumpreset="' + k + '" class="drum-preset-btn" style="color:' + PRESET[k].c + '">' + esc(PRESET[k].n) + '</button>').join('') + '<button type="button" data-drumpreset="clear" class="drum-preset-btn">Leeren</button></div>';
    $('dm-tool').innerHTML = '<div class="dm-pen" role="group" aria-label="Anschlagstärke"><span class="dm-l">Anschlag</span>' + LV.map(l => '<button type="button" class="dm-lv" data-dm="pen" data-v="' + l.v + '"><i class="lv-' + l.k + '"></i>' + l.n + '</button>').join('') + '</div>' +
      '<label class="dm-sw"><span class="dm-l">Swing</span><input type="range" min="0" max="100" step="2" class="daw-slider amber-thumb" id="dm-swing" aria-label="Swing"><b id="dm-swl"></b></label>';
    $('dm-song').innerHTML = '<div class="dm-row"><b class="dm-t" id="dm-st"></b><button type="button" class="dm-b" data-dm="all">Überall</button></div><div class="dm-parts" id="dm-parts"></div>' +
      '<button type="button" class="dm-fill" data-dm="fill" role="switch"><span class="dm-sws"></span><span><b>Muster D als Übergang</b><small>Im letzten Takt jedes Teils spielt D statt des normalen Musters.</small></span></button>';
    $('tab-panel-drums').addEventListener('click', e => {
      const q = e.target.closest('[data-drumpreset]'); if (q) { preset(q.dataset.drumpreset); return; }
      const b = e.target.closest('[data-dm]'); if (!b) return; const k = b.dataset.dm;
      if (k === 'sel') select(+b.dataset.i); else if (k === 'beat') { if (aud) hear(false); BeatUI.open(); } else if (k === 'hear') hear(!aud); else if (k === 'copy') { clip = { p: copy(live()), n: ABC[D().cur] }; paint(); say(`Muster ${clip.n} kopiert. Wähle ein anderes Muster und tippe auf „Einfügen“.`); }
      else if (k === 'paste') { if (clip) { undo(); put(copy(clip.p)); redraw(); } } else if (k === 'froma') { undo(); put(copy(get(0))); redraw(); }
      else if (k === 'pen') { pen = +b.dataset.v; paint(); } else if (k === 'part') assign(b.dataset.id); else if (k === 'all') everywhere();
      else if (k === 'fill') { undo(); const d = own(); d.fill = !d.fill; if (d.fill && empty(3)) say('Muster D ist noch leer. Wähle D und tippe z. B. auf „Übergang (Fill)“.', 'warn'); redraw(); }
    });
    let drag = false; const sw = $('dm-swing'); sw.addEventListener('input', () => { if (!drag) { undo(); drag = true; } own().swing = +sw.value; paint(); }); sw.addEventListener('change', () => { drag = false; });
    return head;
  }
  function paint() {
    const head = build(); if (!head) return; const d = D(), c = d.cur;
    head.querySelectorAll('.dm-p').forEach((b, i) => { b.setAttribute('aria-pressed', String(i === c)); b.classList.toggle('leer', empty(i)); });
    const h = head.querySelector('[data-dm=hear]'); h.setAttribute('aria-pressed', String(aud)); h.firstChild.textContent = aud ? '■' : '▶'; head.querySelector('[data-dm=paste]').disabled = !clip;
    const hint = $('dm-hint'), leer = c > 0 && empty(c) && !empty(0); hint.hidden = !leer; hint.innerHTML = leer ? '<span>Muster ' + ABC[c] + ' ist leer.</span><button type="button" class="dm-b" data-dm="froma">Aus A übernehmen</button>' : '';
    $('dm-tool').querySelectorAll('.dm-lv').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === pen)));
    const sw = $('dm-swing'); if (+sw.value !== d.swing) sw.value = d.swing; $('dm-swl').textContent = d.swing + ' % · ' + swingName(d.swing);
    $('dm-st').textContent = 'Wo spielt Muster ' + ABC[c] + '?';
    $('dm-parts').innerHTML = dawState.sections.map(s => { const i = clamp(s.drum | 0, 0, 3); return '<button type="button" class="dm-part" data-dm="part" data-id="' + esc(s.id) + '" aria-pressed="' + (i === c) + '" aria-label="' + esc(s.name) + ': spielt Muster ' + ABC[i] + '"><i style="background:' + (/^#[0-9a-f]{3,8}$/i.test(s.color || '') ? s.color : '#94a3b8') + '"></i><span>' + esc(s.name) + '</span><b>' + ABC[i] + '</b></button>'; }).join('');
    const f = $('dm-song').querySelector('[data-dm=fill]'); f.setAttribute('aria-checked', String(!!d.fill));
  }

  window.SunDrums = { at, index, get, empty, used, delay, out, hatStep, plays, select, assign, everywhere, tap, level, lvOf, LV, preset, upgrade, reset, sig, paint, run, hear, audition, take, loop, setPen: v => { pen = v; paint(); }, state: () => ({ cur: D().cur, swing: D().swing, fill: !!D().fill, pen, aud, running }) };
})();
