/* ===== Sunshine@R · Referenzsong (1.95) =====
   Einen fertigen Song danebenlegen und mit einem Tipp umschalten: gleich laut, jeweils an der gewählten Stelle, dazu der Vergleich von Lautheit und Klangbalance.
   Die Referenz läuft als <audio> am Master vorbei (engine: masterOut = Umschalter hinter dem Limiter) – sie landet nie im Export. Sie wird nur in der App gespeichert (IndexedDB „ref“), nicht im Projekt.
   Analyse einmal je Datei: K-bewertete Leistung (BS.1770) und neun Frequenzbänder je halbe Sekunde. Der eigene Mix wird beim Abspielen genauso gemessen, vor dem Umschalter. */
(function () {
  'use strict';
  const { esc, say, clamp } = window.SunUtil, LEN = 16, HOP = 0.5, N = 4096, KEEP = 5, MAXMIN = 15;
  const EDGE = [20, 60, 120, 250, 500, 1000, 2000, 4000, 8000, 16000], NAME = ['Tiefbass', 'Bass', 'Oberbass', 'Untere Mitten', 'Mitten', 'Obere Mitten', 'Präsenz', 'Höhen', 'Luft'], B = NAME.length, hz = f => (f >= 1000 ? f / 1000 + ' kHz' : f + ' Hz');
  const tx = (mode, fn) => SunIDB.tx('ref', 'ref', mode, fn), db = p => (p > 0 ? 10 * Math.log10(p) : -120), num = v => (Math.round(Math.abs(v) * 10) / 10).toLocaleString('de-DE');
  let fft = null; const win = new Float32Array(N), re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
  /* Leistung je Band eines Abschnitts von 4096 Werten (get(i) = Mono-Wert) */
  function bands(get, sr, out) { fft = fft || StudioAI.dsp.makeFFT(N); for (let i = 0; i < N; i++) { re[i] = get(i) * win[i]; im[i] = 0; } fft(re, im); for (let b = 0; b < B; b++) { let s = 0; for (let k = Math.max(1, Math.ceil(EDGE[b] * N / sr)); k < Math.min(N / 2, EDGE[b + 1] * N / sr); k++) s += re[k] * re[k] + im[k] * im[k]; out[b] += s; } return out; }
  /* Lautheit mit Schwelle wie im Standard: Stellen, die 10 LU leiser sind als der Rest, zählen nicht */
  function gated(L) { const a = L.filter(m => Loudness.lufs(m) > -70); if (!a.length) return -Infinity; const lim = Loudness.lufs(a.reduce((p, q) => p + q, 0) / a.length) - 10, g = a.filter(m => Loudness.lufs(m) > lim); return Loudness.lufs(g.reduce((p, q) => p + q, 0) / g.length); }

  async function analyse(blob, tell) {
    const dur = await new Promise((ok, no) => { const a = new Audio(), u = URL.createObjectURL(blob); a.preload = 'metadata'; a.onloadedmetadata = () => { URL.revokeObjectURL(u); ok(a.duration); }; a.onerror = () => { URL.revokeObjectURL(u); no(new Error('Diese Datei lässt sich nicht abspielen.')); }; a.src = u; });
    if (!(dur > 3)) throw new Error('Die Datei ist zu kurz.'); if (dur > MAXMIN * 60) throw new Error('Die Datei ist länger als ' + MAXMIN + ' Minuten.');
    const sr = 44100, ab = await blob.arrayBuffer(), buf = await new OfflineAudioContext(2, 1, sr).decodeAudioData(ab), ch = []; for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) ch.push(buf.getChannelData(c));
    /* in einem Durchgang ohne Zwischenpuffer, damit ein ganzer Song auf dem Handy nicht dreimal im Speicher liegt */
    const n = buf.length, H = Math.round(HOP * sr), cnt = Math.max(1, Math.floor(n / H)), ms = new Float32Array(cnt), bd = new Float32Array(cnt * B), P = 600, pk = new Float32Array(P), [c1, c2] = Loudness.kCoeffs(sr), z = ch.map(() => [0, 0, 0, 0, 0, 0]);
    for (let s = 0; s < cnt; s++) {
      const a = s * H; ch.forEach((d, c) => { let [x1, x2, y1, y2, w1, w2] = z[c], q = 0; for (let i = a; i < a + H; i++) { const x = d[i], y = c1.b[0] * x + c1.b[1] * x1 + c1.b[2] * x2 - c1.a[1] * y1 - c1.a[2] * y2, w = c2.b[0] * y + c2.b[1] * y1 + c2.b[2] * y2 - c2.a[1] * w1 - c2.a[2] * w2; x2 = x1; x1 = x; y2 = y1; y1 = y; w2 = w1; w1 = w; q += w * w; } z[c] = [x1, x2, y1, y2, w1, w2]; ms[s] += q / H; });
      const o = new Array(B).fill(0); [0, H >> 1].forEach(k => { if (a + k + N <= n) bands(i => (ch.length > 1 ? (ch[0][a + k + i] + ch[1][a + k + i]) / 2 : ch[0][a + k + i]), sr, o); }); for (let b = 0; b < B; b++) bd[s * B + b] = o[b] / 2;
      for (let i = a; i < a + H; i += 8) { const p = Math.min(P - 1, Math.floor(i / n * P)), v = Math.abs(ch[0][i]); if (v > pk[p]) pk[p] = v; } if (s % 12 === 11) { tell && tell(s / cnt); await new Promise(r => setTimeout(r, 0)); }
    }
    let at = 0, best = -1; const W = Math.round(LEN / HOP); for (let s = 0; s + W <= cnt; s++) { let q = 0; for (let i = 0; i < W; i++) q += ms[s + i]; if (q > best * 1.001) { best = q; at = s * HOP; } } return { dur: buf.duration, ms, bd, pk, at };   /* Vorschlag: die lauteste Stelle, meist der Refrain */
  }
  const refPart = r => { const a = Math.floor(r.at / HOP), z = Math.min(r.an.ms.length, a + Math.round(LEN / HOP)), b = new Array(B).fill(0); for (let s = a; s < z; s++) for (let k = 0; k < B; k++) b[k] += r.an.bd[s * B + k] / Math.max(1, z - a); return { lufs: gated(Array.from(r.an.ms.slice(a, z))), b }; };

  /* ---------------------------------------------------------------- Zustand und Klang */
  let R = null, own = '', side = 'mix', gain = 1, eq = true, el = null, url = '', nodes = null, tap = null, tm = 0, raf = 0, busy = '', part = '', mine = { ms: [], b: new Array(B).fill(0), n: 0 };
  function wire() {
    const e = audioEngine, c = e.ctx; if (!nodes) { el = new Audio(); el.preload = 'auto'; const s = c.createMediaElementSource(el), g = c.createGain(); g.gain.value = 0; s.connect(g); g.connect(c.destination); nodes = { s, g }; }
    if (!tap) { const [c1, c2] = Loudness.kCoeffs(c.sampleRate), f1 = c.createIIRFilter(c1.b, c1.a), f2 = c.createIIRFilter(c2.b, c2.a), an = c.createAnalyser(), sp = c.createChannelSplitter(2), aL = c.createAnalyser(), aR = c.createAnalyser(), mute = c.createGain(); mute.gain.value = 0; mute.connect(c.destination); [an, aL, aR].forEach(a => { a.fftSize = N; a.connect(mute); }); e.masterLimiter.connect(an); e.masterLimiter.connect(f1); f1.connect(f2); f2.connect(sp); sp.connect(aL, 0); sp.connect(aR, 1); tap = { f1, an, aL, aR, mute, t: new Float32Array(N) }; }
  }
  function unwire() { if (tap) { const e = audioEngine; try { e.masterLimiter.disconnect(tap.an); e.masterLimiter.disconnect(tap.f1); tap.mute.disconnect(); } catch (_) {} tap = null; } }
  const ramp = (p, v) => { const t = audioEngine.ctx.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + 0.025); };
  function level() { if (!R) return; const m = mixLufs(), r = refPart(R).lufs; gain = eq && isFinite(m) && isFinite(r) ? clamp(Math.pow(10, (m - r) / 20), 0.05, 4) : 1; if (side === 'ref' && nodes) ramp(nodes.g.gain, gain); }
  const mixLufs = () => (mine.ms.length >= 20 ? gated(mine.ms) : -Infinity), resetMix = () => { mine = { ms: [], b: new Array(B).fill(0), n: 0 }; };
  async function flip(s) {
    if (!R || !nodes) return; const c = audioEngine; side = s; if (s === 'ref') { level(); if (el.paused) { if (Math.abs(el.currentTime - R.at) > LEN || el.currentTime < R.at) el.currentTime = R.at; try { await el.play(); } catch (e) { say('Die Referenz lässt sich nicht abspielen.', 'error'); side = 'mix'; } } } if (side !== s) s = side;
    ramp(c.masterOut.gain, s === 'ref' ? 0 : 1); ramp(nodes.g.gain, s === 'ref' ? gain : 0); if (s === 'mix') { setTimeout(() => { if (side === 'mix' && el) el.pause(); }, 60); if (!c.ctx || !dawState.isPlaying) await playMix(); } paint();
  }
  const P = () => { let b = 0; return dawState.sections.map(s => { const a = SunArr.at(b); b += s.bars; return { id: s.id, name: s.name, a: Math.max(0, a), z: SunArr.at(b) }; }); };
  async function playMix() { const p = P().find(x => x.id === part); if (p && (dawState.playheadSec < p.a || dawState.playheadSec >= p.z - 0.05)) dawState.playheadSec = p.a; await audioEngine.play(); }
  const running = () => (side === 'ref' ? !!el && !el.paused : dawState.isPlaying);
  function halt() { if (el) el.pause(); if (dawState.isPlaying) audioEngine.stop(false); if (nodes) ramp(nodes.g.gain, 0); if (audioEngine.masterOut) ramp(audioEngine.masterOut.gain, 1); side = 'mix'; }
  /* alle 100 ms: Schleifen halten, eigenen Mix messen (auch während die Referenz zu hören ist) */
  let lastP = -1, mute = 0;
  function tick() {
    const ph = dawState.playheadSec, tn = performance.now(); if (!dawState.isPlaying || ph <= lastP || ph - lastP > 0.4) mute = tn + 300; lastP = dawState.isPlaying ? ph : -1;   /* nach Start und Sprung kurz nicht messen: der Einsatz selbst würde als Klang zählen */
    if (el && !el.paused && R && (el.currentTime >= Math.min(R.at + LEN, R.an.dur - 0.05) || el.ended)) { el.currentTime = R.at; if (el.ended) el.play().catch(() => {}); }
    if (!dawState.isPlaying || !tap) return; const p = P().find(x => x.id === part); if (p && dawState.playheadSec >= p.z - 0.03) { audioEngine.seek(p.a); return; } if (tn < mute) return;
    let q = 0; [tap.aL, tap.aR].forEach(a => { a.getFloatTimeDomainData(tap.t); let s = 0; for (let i = 0; i < N; i++) s += tap.t[i] * tap.t[i]; q += s / N; }); if (Loudness.lufs(q) < -70) return;
    mine.ms.push(q); if (mine.ms.length > 600) mine.ms.shift(); tap.an.getFloatTimeDomainData(tap.t); bands(i => tap.t[i], audioEngine.ctx.sampleRate, mine.b); mine.n++; if (mine.ms.length === 20 || (mine.ms.length > 20 && mine.ms.length % 20 === 0)) { level(); result(); }
  }
  /* Unterschiede der Bänder, um den Lautheits-Unterschied bereinigt: so bleibt nur der Klang übrig */
  function compare() { if (!R) return null; const m = mixLufs(), r = refPart(R); if (!isFinite(m) || !isFinite(r.lufs)) return null; const mb = mine.b.map(v => db(v / mine.n) - m), rb = r.b.map(v => db(v) - r.lufs), F = Math.max(...mb, ...rb) - 42, lin = v => Math.pow(10, v / 10) + Math.pow(10, F / 10);   /* was 42 dB unter dem stärksten Band liegt, hört man nicht: Unterschiede dort zählen nicht */
    return { mix: m, ref: r.lufs, d: mb.map((v, k) => 10 * Math.log10(lin(v) / lin(rb[k]))), mb, rb }; }

  /* ---------------------------------------------------------------- Laden */
  async function put(blob, name) {
    busy = 'Song wird angehört …'; await paint(); try { const an = await analyse(blob, p => { const e = document.querySelector('#rf-root .rf-busy'); if (e) e.textContent = 'Song wird angehört … ' + Math.round(p * 100) + ' %'; }), r = { id: 'r' + Date.now().toString(36), name: String(name || 'Referenz').replace(/\.[a-z0-9]{2,4}$/i, ''), blob, an, at: an.at, ts: Date.now() };
      const L = ((await tx('readonly', s => s.getAll())) || []).sort((a, b) => b.ts - a.ts); for (const x of L.filter(x => x.name === r.name).concat(L.filter(x => x.name !== r.name).slice(KEEP - 1))) await tx('readwrite', s => s.delete(x.id)); try { await tx('readwrite', s => s.put(r)); } catch (e) { say('Kein Platz, um die Referenz zu merken. Sie bleibt bis zum Schließen geladen.', 'warn'); } busy = ''; use(r);
    } catch (e) { busy = ''; console.warn('[Referenz]', e); say(e && /Datei/.test(e.message) ? e.message : 'Der Song konnte nicht gelesen werden.', 'error'); paint(); }
  }
  /* welche Referenz zu welchem Projekt gehört (nur auf diesem Gerät) */
  const LS = 'sunshine.ref', pid = () => (dawState.project && dawState.project.id) || '-', memo = id => { const m = SunStore.json(LS, {}); if (id === undefined) return m[pid()]; if (id) m[pid()] = id; else delete m[pid()]; const K = Object.keys(m); if (K.length > 60) delete m[K[0]]; SunStore.save(LS, m); };
  function use(r) { halt(); memo(r.id); R = r; own = pid(); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(r.blob); el.src = url; el.load(); level(); r.ts = Date.now(); tx('readwrite', s => s.put(r)).catch(() => {}); paint(); }
  function setAt(t) { if (!R) return; R.at = clamp(t, 0, Math.max(0, R.an.dur - LEN)); if (el) el.currentTime = R.at; level(); tx('readwrite', s => s.put(R)).catch(() => {}); draw(); result(); }

  /* ---------------------------------------------------------------- Oberfläche */
  const box = () => document.getElementById('rf-root'), q = s => { const r = box(); return r && r.querySelector(s); };
  async function paint() {
    const r = box(); if (!r) return; const body = r.querySelector('.cr-body');
    if (busy) { body.innerHTML = '<div class="rf-busy" role="status">' + esc(busy) + '</div>'; return; }
    if (!R) {
      const L = ((await tx('readonly', s => s.getAll()).catch(() => [])) || []).sort((a, b) => b.ts - a.ts), cur = window.Player && Player.current && Player.current();
      body.innerHTML = '<div class="cr-hint">Lade einen fertigen Song, der so klingt, wie deiner klingen soll. Danach schaltest du mit einem Tipp zwischen beiden um, gleich laut und an den Stellen, die du wählst.</div><button type="button" class="cr-btn pri rf-w" data-rf="file">Song wählen</button>' + (cur && !cur.off ? '<button type="button" class="cr-btn rf-w" data-rf="player">Aus dem Player: ' + esc(cur.title) + '</button>' : '') +
        (L.length ? '<div class="cr-sec"><b>Zuletzt benutzt</b>' + L.map(x => '<div class="rf-rec"><button type="button" class="cr-btn" data-rf="use" data-id="' + x.id + '">' + esc(x.name) + '</button><button type="button" class="cr-btn" data-rf="del" data-id="' + x.id + '" aria-label="„' + esc(x.name) + '“ entfernen">✕</button></div>').join('') + '</div>' : '') + '<div class="cr-hint rf-foot">Der Song bleibt auf deinem Handy und kommt weder ins Projekt noch in den Export.</div>'; return;
    }
    const on = running(); body.innerHTML = '<div class="rf-top"><b>' + esc(R.name) + '</b><button type="button" class="cr-btn sm" data-rf="other">Anderer Song</button></div><canvas class="rf-wave" aria-label="Stelle der Referenz: antippen zum Wählen"></canvas><label class="rf-sel"><span>Mein Abschnitt</span><select data-rf-part><option value="">Ganzer Song</option>' + P().map(p => '<option value="' + esc(p.id) + '"' + (p.id === part ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select></label>' +
      '<div class="rf-ab" role="group" aria-label="Umschalten"><button type="button" data-rf="mix" aria-pressed="' + (side === 'mix') + '"><small>A</small>Mein Mix</button><button type="button" data-rf="ref" aria-pressed="' + (side === 'ref') + '"><small>B</small>Referenz</button></div><div class="rf-line"><button type="button" class="cr-btn" data-rf="play">' + (on ? '■ Stopp' : '▶ Abspielen') + '</button><button type="button" class="cr-btn' + (eq ? ' on' : '') + '" data-rf="eq" aria-pressed="' + eq + '">Gleich laut</button></div>' +
      '<div class="rf-out" role="status"></div><canvas class="rf-spec" aria-label="Klangbalance im Vergleich"></canvas><div class="rf-leg"><span class="a">Mein Mix</span><span class="b">Referenz</span></div>';
    draw(); result();
  }
  function cv(c) { const d = Math.min(3, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; c.width = Math.round(w * d); c.height = Math.round(h * d); const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return { g, w, h }; }
  function draw() { const c = q('.rf-wave'); if (!c || !R) return; const { g, w, h } = cv(c), n = R.an.pk.length, xa = R.at / R.an.dur * w, xz = Math.min(w, (R.at + LEN) / R.an.dur * w); g.fillStyle = 'rgba(251,191,36,.22)'; g.beginPath(); g.roundRect(xa, 0, Math.max(6, xz - xa), h, 6); g.fill(); for (let i = 0; i < n; i++) { const x = i / n * w, k = Math.max(1, R.an.pk[i] * (h - 6)); g.fillStyle = x >= xa && x <= xz ? '#fbbf24' : '#64748b'; g.fillRect(x, (h - k) / 2, Math.max(1, w / n - 0.4), k); } if (el && !el.paused) { g.fillStyle = '#fff'; g.fillRect(el.currentTime / R.an.dur * w, 0, 2, h); } }
  function result() {
    const o = q('.rf-out'), c = q('.rf-spec'); if (!o || !c) return; const k = compare(), L = [];
    if (!k) L.push(['', 'Spiel deinen Mix ein paar Sekunden ab, dann erscheint hier der Vergleich.']); else {
      const d = k.mix - k.ref; L.push([Math.abs(d) < 1 ? 'ok' : '', Math.abs(d) < 1 ? 'Beide sind etwa gleich laut.' : 'Dein Mix ist ' + num(d) + ' LU ' + (d < 0 ? 'leiser' : 'lauter') + ' als die Referenz' + (eq ? '. Beim Umschalten gleicht die App das aus.' : '.')]);
      const T = k.d.map((v, i) => ({ v, i })).filter(x => Math.abs(x.v) >= 2.5).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 3); if (!T.length) L.push(['ok', 'Die Klangbalance ist sehr ähnlich.']); const mp = P().find(x => x.id === part); if (mp && /intro|outro|break|bridge|instrumental/i.test(mp.name)) L.push(['tip', 'Dein Abschnitt ist gerade „' + esc(mp.name) + '“, die Referenz spielt ihre lauteste Stelle. Aussagekräftiger ist Refrain gegen Refrain: Wähle oben einen vollen Teil.']); T.forEach(x => L.push(['', '<b>' + NAME[x.i] + '</b> (' + hz(EDGE[x.i]) + ' bis ' + hz(EDGE[x.i + 1]) + '): ' + num(x.v) + ' dB ' + (x.v > 0 ? 'mehr' : 'weniger') + ' als in der Referenz']));
    }
    o.innerHTML = L.map(([a, t]) => '<div class="' + a + '">' + t + '</div>').join('');
    const { g, w, h } = cv(c), rb = R ? (r => r.b.map(v => db(v) - r.lufs))(refPart(R)) : [], S = [k ? k.mb : null, rb], all = S.filter(Boolean).flat().filter(v => v > -110), hi = Math.max(...all) + 3, lo = Math.max(hi - 60, Math.min(...all) - 4), bw = w / B, y = v => 4 + (h - 24) * (1 - clamp((v - lo) / (hi - lo), 0, 1));
    S.forEach((v, j) => { if (!v) return; g.fillStyle = j ? 'rgba(251,191,36,.85)' : '#38bdf8'; v.forEach((q1, i) => { const x = i * bw + bw * (j ? 0.52 : 0.12), t = y(q1); g.beginPath(); g.roundRect(x, t, bw * 0.36, Math.max(2, h - 20 - t), 3); g.fill(); }); }); g.fillStyle = '#94a3b8'; g.font = '10px system-ui,sans-serif'; g.textAlign = 'center'; EDGE.slice(0, B).forEach((f, i) => g.fillText(f >= 1000 ? f / 1000 + 'k' : String(f), i * bw + bw / 2, h - 6));
  }
  let was = ''; function loop() { raf = 0; const r = box(); if (!r || r.hidden) { shut(); return; } if (R && !busy) { const s = side + running(); if (s !== was) { was = s; const b = q('[data-rf=play]'); if (b) b.textContent = running() ? '■ Stopp' : '▶ Abspielen'; r.querySelectorAll('.rf-ab button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.rf === side))); draw(); } else if (el && !el.paused) draw(); } raf = requestAnimationFrame(() => setTimeout(loop, 60)); }
  function shut() { clearInterval(tm); tm = 0; if (!nodes) return; const song = side === 'mix' && dawState.isPlaying; if (el) el.pause(); ramp(nodes.g.gain, 0); ramp(audioEngine.masterOut.gain, 1); if (!song && dawState.isPlaying) audioEngine.stop(false); side = 'mix'; unwire(); }
  function choose() { const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*,.wav,.mp3,.m4a,.flac,.ogg,.opus'; i.onchange = () => { if (i.files[0]) put(i.files[0], i.files[0].name); }; i.click(); }
  async function open() {
    const m = document.getElementById('file-menu'); if (m) m.hidden = true; await audioEngine.ensureCtx(); const fresh = !box(), r = CreativeUI.sheet('rf-root', '🎧 Referenzsong'); wire();
    if (fresh) {
      r.addEventListener('click', async e => {
        const b = e.target.closest('[data-rf]'); if (!b || busy) return; const k = b.dataset.rf;
        if (k === 'file') choose(); else if (k === 'player') { busy = 'Song wird geholt …'; await paint(); const c = Player.current(), f = await Player.trackBlob(); busy = ''; if (f) put(f, c && c.title); else { say('Der Titel ist gerade nicht lesbar.', 'warn'); paint(); } }
        else if (k === 'use') { const x = await tx('readonly', s => s.get(b.dataset.id)); if (x) use(x); } else if (k === 'del') { await tx('readwrite', s => s.delete(b.dataset.id)); paint(); } else if (k === 'other') { halt(); memo(null); R = null; paint(); }
        else if (k === 'mix' || k === 'ref') flip(k); else if (k === 'play') { if (running()) { const s = side; halt(); side = s; } else await flip(side); paint(); } else if (k === 'eq') { eq = !eq; level(); paint(); }
      });
      r.addEventListener('change', e => { if (e.target.matches('[data-rf-part]')) { part = e.target.value; resetMix(); const p = P().find(x => x.id === part); if (p) { if (dawState.isPlaying) audioEngine.seek(p.a); else dawState.playheadSec = p.a; } result(); } });
      r.addEventListener('pointerdown', e => { const c = e.target.closest('.rf-wave'); if (!c || !R) return; const go = x => { const b = c.getBoundingClientRect(); setAt((x - b.left) / b.width * R.an.dur - LEN / 2); }; go(e.clientX); const mv = v => go(v.clientX), up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); }; document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); });
    }
    const p = P(), here = p.find(x => dawState.playheadSec >= x.a && dawState.playheadSec < x.z), full = p.find(x => /refrain|chorus|hook|drop/i.test(x.name)); part = p.length > 1 && audioEngine.getContentDurationSec() > 0 ? (dawState.playheadSec > 0.5 && here && !/intro|outro/i.test(here.name) ? here : full || here || p[0]).id : '';   /* Refrain gegen Refrain, außer man steht gerade woanders */
    if (!R || own !== pid()) { R = null; const id = memo(), x = id && await tx('readonly', s => s.get(id)).catch(() => null); if (x) use(x); } resetMix(); r.hidden = false; await paint(); clearInterval(tm); tm = setInterval(() => { try { tick(); } catch (e) { console.warn(e); } }, 100); was = ''; if (!raf) loop();
  }
  window.SunRef = { open, put, use, flip, setAt, analyse, compare, state: () => ({ ref: R && { name: R.name, at: R.at, dur: R.an.dur }, side, gain, eq, part, mix: mixLufs(), n: mine.ms.length }), list: () => tx('readonly', s => s.getAll()), _el: () => el };
  /* Menü ☰: Referenzsong und Projektstände */
  (function menu(t) { const m = document.getElementById('file-menu'), ref = document.getElementById('btn-loudness'); if (!m || !ref) { if (t > 0) setTimeout(() => menu(t - 1), 250); return; } [['btn-referenz', '🎧 Referenzsong', open], ['btn-staende', '🕘 Projektstände', () => SunStand.open()]].forEach(([id, n, f]) => { if (document.getElementById(id)) return; const b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'fm-item'; b.setAttribute('role', 'menuitem'); b.innerHTML = n; m.insertBefore(b, ref); b.addEventListener('click', () => f()); }); })(40);
})();
