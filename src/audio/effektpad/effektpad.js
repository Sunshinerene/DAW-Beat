/* ===== Sunshine@R · Effekt-Pad: Klang und Aufnahmen (1.91, 1.92: acht Effekte) =====
   Effekte zum Spielen mit einem Punkt (x, y je 0…1): Filter · Echo · Stottern · Hall · Flanger · Lo-Fi · Bremse · Pumpen. Wirkt auf den ganzen Song oder auf eine Spur.
   Der Effektweg („Rack“) wird nur eingeschleift, solange das Pad offen ist oder das Projekt aufgenommene Bewegungen enthält – sonst kostet er nichts.
   Aufnahmen: dawState.pad = [{ id, fx, tgt: '' (ganzer Song) | Spur-ID, a, b: Anfang/Ende (s, Zeitleiste), p: [[t, x, y], …] }].
   Live, Wiedergabe und Export benutzen dieselben Formeln (apply/release), deshalb klingt alles gleich. */
(function () {
  'use strict';
  const { clamp } = window.SunUtil, RAMP = 0.012;
  const FX = {
    filter: { name: 'Filter', color: '#38bdf8', x: ['dumpf', 'dünn'], y: ['weich', 'scharf'], start: [0.5, 0.35] },
    echo: { name: 'Echo', color: '#a78bfa', x: ['kurz', 'lang'], y: ['wenig', 'viel'], start: [0.5, 0.6] },
    stut: { name: 'Stottern', color: '#fb923c', x: ['langsam', 'schnell'], y: ['voll', 'zerhackt'], start: [0.5, 0.2] },
    hall: { name: 'Hall', color: '#34d399', x: ['dunkel', 'hell'], y: ['wenig', 'viel'], start: [0.6, 0.6] },
    flang: { name: 'Flanger', color: '#f472b6', x: ['tief', 'hoch'], y: ['wenig', 'viel'], start: [0.5, 0.6] },
    lofi: { name: 'Lo-Fi', color: '#facc15', x: ['sauber', 'kaputt'], y: ['glatt', 'rau'], start: [0.5, 0.4] },
    brake: { name: 'Bremse', color: '#f87171', x: ['langsam', 'schnell'], y: ['wenig', 'Stopp'], start: [0.5, 1] },
    pump: { name: 'Pumpen', color: '#2dd4bf', x: ['langsam', 'schnell'], y: ['wenig', 'viel'], start: [0.45, 0.7] }
  };
  const ECHO = [[0.25, '1/16'], [0.5, '1/8'], [0.75, '1/8 punktiert'], [1, '1/4'], [1.5, '1/4 punktiert'], [2, '1/2']], STUT = [[2, '1/2'], [1, '1/4'], [0.5, '1/8'], [0.25, '1/16'], [0.125, '1/32']], PUMP = [[2, '1/2'], [1, '1/4'], [0.5, '1/8'], [0.25, '1/16']];
  const srOf = x => 22050 * Math.pow(1400 / 22050, x), bitOf = y => Math.round(14 - 11 * y), brakeS = x => beat() * (4 - 3.5 * x), brakeTo = y => 0.92 * (1 - Math.min(1, y / 0.9)), flangS = x => 0.009 * Math.pow(0.0004 / 0.009, x);
  const zone = (l, x) => l[Math.min(l.length - 1, Math.floor(clamp(x, 0, 0.9999) * l.length))], beat = () => 60 / dawState.bpm;
  const lpHz = x => x < 0.46 ? 20000 * Math.pow(140 / 20000, (0.46 - x) / 0.46) : 0, hpHz = x => x > 0.54 ? 25 * Math.pow(6500 / 25, (x - 0.54) / 0.46) : 0;
  const hz = f => f >= 1000 ? (f / 1000).toFixed(1).replace('.', ',') + ' kHz' : Math.round(f) + ' Hz', pc = v => Math.round(v * 100) + ' %';
  function text(fx, x, y) {
    if (fx === 'filter') { const l = lpHz(x), h = hpHz(x); return l ? 'Tiefpass ' + hz(l) : h ? 'Hochpass ' + hz(h) : 'neutral'; }
    if (fx === 'echo') return zone(ECHO, x)[1] + ' · ' + pc(y); if (fx === 'stut') return zone(STUT, x)[1] + (y > 0.08 ? ' · ' + pc(y) + ' zerhackt' : ''); if (fx === 'flang') return (flangS(x) * 1000).toFixed(1).replace('.', ',') + ' ms · ' + pc(y); if (fx === 'lofi') return hz(srOf(x)) + ' · ' + bitOf(y) + ' Bit';
    if (fx === 'brake') { const z = brakeTo(y); return (z < 0.01 ? 'bis zum Stopp' : 'auf ' + pc(z)) + ' in ' + brakeS(x).toFixed(1).replace('.', ',') + ' s'; } if (fx === 'pump') return zone(PUMP, x)[1] + ' · ' + pc(y); return (x < 0.35 ? 'dunkel' : x > 0.7 ? 'hell' : 'warm') + ' · ' + pc(y);
  }

  /* ---------------------------------------------------------------- Stottern: hält den letzten Abschnitt fest und wiederholt ihn (AudioWorklet) */
  const WORK = `class SunStutter extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'len', defaultValue: 0, minValue: 0, maxValue: 4, automationRate: 'a-rate' }, { name: 'gate', defaultValue: 1, minValue: 0.05, maxValue: 1, automationRate: 'k-rate' }]; }
  constructor() { super(); this.M = Math.ceil(sampleRate * 4.1); this.b = null; this.n = -1; this.N = 0; this.last = [0, 0]; this.d = [0, 0]; this.f = 0; }
  process(inp, out, par) {
    const I = inp[0], O = out[0], L = par.len, g = par.gate[0], C = O.length, F = 96, S = O[0].length;
    for (let s = 0; s < S; s++) {
      const len = L.length > 1 ? L[s] : L[0]; let jump = false, k = 0, on = len > 0, open = true;
      if (on) {
        const N = Math.max(48, Math.round(len * sampleRate)); if (this.n < 0) { this.n = 0; this.N = N; if (!this.b) this.b = [new Float32Array(this.M), new Float32Array(this.M)]; } else this.n++;
        if (N !== this.N) { this.N = N; jump = true; } k = this.n % N; if (k === 0 && this.n) jump = true; const G = Math.round(N * g); open = k < G; if (k === G) jump = true;
        if (this.n < this.M) for (let c = 0; c < 2; c++) { const q = I[c] || I[0]; this.b[c][this.n] = q ? q[s] : 0; }
      } else if (this.n >= 0) { this.n = -1; jump = true; }
      for (let c = 0; c < C; c++) {
        const q = I[c] || I[0]; let v = on ? (open ? this.b[c & 1][k] : 0) : q ? q[s] : 0; if (jump) this.d[c & 1] = this.last[c & 1] - v;
        if (jump || this.f > 0) { const f = jump ? F : this.f; v += this.d[c & 1] * f / F; } O[c][s] = v; this.last[c & 1] = v;
      }
      if (jump) this.f = F; if (this.f > 0) this.f--;
    }
    return true;
  }
}
registerProcessor('sun-stutter', SunStutter);
/* Lo-Fi: Abtastrate und Bits verringern */
class SunLofi extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'hold', defaultValue: 0, minValue: 0, maxValue: 200, automationRate: 'k-rate' }, { name: 'bits', defaultValue: 16, minValue: 1, maxValue: 16, automationRate: 'k-rate' }]; }
  constructor() { super(); this.p = 0; this.v = [0, 0]; this.mix = 0; }
  process(inp, out, par) {
    const I = inp[0], O = out[0], h = par.hold[0], q = Math.pow(2, par.bits[0] - 1), S = O[0].length, on = h > 0;
    for (let s = 0; s < S; s++) {
      if (on) { this.p += 1; if (this.p >= h) { this.p -= h; if (this.p >= h) this.p = 0; for (let c = 0; c < 2; c++) { const a = I[c] || I[0]; this.v[c] = a ? Math.round(a[s] * q) / q : 0; } } }
      this.mix += ((on ? 1 : 0) - this.mix) * 0.01; if (!on && this.mix < 1e-4) this.mix = 0; if (on && this.mix > 0.9999) this.mix = 1;
      for (let c = 0; c < O.length; c++) { const a = I[c] || I[0], d = a ? a[s] : 0; O[c][s] = this.mix ? d + (this.v[c & 1] - d) * this.mix : d; }
    }
    return true;
  }
}
registerProcessor('sun-lofi', SunLofi);
/* Bremse: Band wird langsamer (bis zum Stillstand); Loslassen springt zurück an die laufende Stelle */
class SunBrake extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'time', defaultValue: 0, minValue: 0, maxValue: 12, automationRate: 'a-rate' }, { name: 'to', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' }]; }
  constructor() { super(); this.M = Math.ceil(sampleRate * 14); this.b = null; this.w = -1; this.r = 0; this.v = 1; this.last = [0, 0]; this.d = [0, 0]; this.f = 0; }
  process(inp, out, par) {
    const I = inp[0], O = out[0], T = par.time, to = par.to[0], M = this.M, F = 240, S = O[0].length;
    for (let s = 0; s < S; s++) {
      const t = T.length > 1 ? T[s] : T[0]; let jump = false;
      if (t > 0) {
        if (this.w < 0) { if (!this.b) this.b = [new Float32Array(M), new Float32Array(M)]; this.w = 0; this.r = 0; this.v = 1; }
        for (let c = 0; c < 2; c++) { const a = I[c] || I[0]; this.b[c][this.w % M] = a ? a[s] : 0; }
        const i = Math.floor(this.r), k = this.r - i, g = Math.min(1, this.v * 9);
        for (let c = 0; c < O.length; c++) { const B = this.b[c & 1], x = B[i % M], y = i + 1 <= this.w ? B[(i + 1) % M] : x; O[c][s] = (x + (y - x) * k) * g; }
        this.w++; const step = 1 / (t * sampleRate); if (this.v > to) this.v = Math.max(to, this.v - step); else if (this.v < to) this.v = Math.min(to, this.v + step); this.r = Math.min(this.w, this.r + this.v); if (this.w - this.r > M - 4) this.r = this.w - M + 4;
      } else { if (this.w >= 0) { this.w = -1; jump = true; } for (let c = 0; c < O.length; c++) { const a = I[c] || I[0]; O[c][s] = a ? a[s] : 0; } }
      for (let c = 0; c < O.length; c++) { if (jump) this.d[c & 1] = this.last[c & 1] - O[c][s]; if (jump || this.f > 0) O[c][s] += this.d[c & 1] * (jump ? F : this.f) / F; this.last[c & 1] = O[c][s]; }
      if (jump) this.f = F; if (this.f > 0) this.f--;
    }
    return true;
  }
}
registerProcessor('sun-brake', SunBrake);
/* Pumpen: Lautstärke duckt sich auf jedem Schlag weg und kommt wieder hoch; off = Zeitleiste minus Kontextzeit, damit es auf dem Takt sitzt */
class SunPump extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'len', defaultValue: 0, minValue: 0, maxValue: 8, automationRate: 'k-rate' }, { name: 'depth', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' }, { name: 'off', defaultValue: 0, minValue: -64, maxValue: 64, automationRate: 'k-rate' }]; }
  constructor() { super(); this.g = 1; }
  process(inp, out, par) {
    const I = inp[0], O = out[0], L = par.len[0], D = par.depth[0], off = par.off[0], S = O[0].length;
    for (let s = 0; s < S; s++) {
      let z = 1; if (L > 0) { let p = ((currentTime + s / sampleRate + off) / L) % 1; if (p < 0) p += 1; const e = Math.min(1, p / 0.72); z = 1 - D * Math.pow(1 - e, 1.6); }
      if (L > 0 || this.g < 0.99999) { this.g += (z - this.g) * 0.006; } else this.g = 1;
      for (let c = 0; c < O.length; c++) { const a = I[c] || I[0]; O[c][s] = a ? a[s] * this.g : 0; }
    }
    return true;
  }
}
registerProcessor('sun-pump', SunPump);`;
  let url = ''; const loaded = new WeakMap(); let bad = '';
  function prepare(ctx) {
    if (loaded.has(ctx)) return loaded.get(ctx);
    const p = (async () => { if (!ctx.audioWorklet || typeof AudioWorkletNode === 'undefined') throw new Error('AudioWorklet fehlt'); if (!url) url = URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' })); try { await ctx.audioWorklet.addModule(url); } catch (_) { await ctx.audioWorklet.addModule('data:text/javascript;base64,' + btoa(WORK)); } ctx.__fxw = true; return true; })().catch(e => { bad = (e && e.message) || String(e); console.warn('[Effekt-Pad] Baustein', e); return false; });
    loaded.set(ctx, p); return p;
  }

  /* ---------------------------------------------------------------- Rack: Eingang → Filter → Flanger → Lo-Fi → Bremse → Stottern → Pumpen → Ausgang, dazu Echo und Hall als Abzweig.
     Jeder Baustein kommt erst in die Kette, wenn er zum ersten Mal gebraucht wird. */
  const ORDER = ['flang', 'lofi', 'brake', 'stut', 'pump'], WNAME = { lofi: 'sun-lofi', brake: 'sun-brake', stut: 'sun-stutter', pump: 'sun-pump' }, needsW = fx => !!WNAME[fx];
  function rack(ctx) {
    const inp = ctx.createGain(), mid = ctx.createGain(), out = ctx.createGain(), lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), top = ctx.sampleRate / 2, R = { ctx, inp, out };
    lp.type = 'lowpass'; lp.frequency.value = top; lp.Q.value = 0; hp.type = 'highpass'; hp.frequency.value = 0; hp.Q.value = 0;   /* so eingestellt lassen beide das Signal unverändert durch */
    inp.connect(lp); lp.connect(hp); hp.connect(mid); mid.connect(out); let echo = null, hall = null; const slot = {};
    const add = (k, x) => { const l = ORDER.filter(q => slot[q]).map(q => slot[q]); hp.disconnect(); l.forEach(q => { try { q.o.disconnect(q.next); } catch (_) {} }); slot[k] = x; let p = hp, was = null; ORDER.filter(q => slot[q]).forEach(q => { p.connect(slot[q].i); if (was) was.next = slot[q].i; was = slot[q]; p = was.o; }); p.connect(mid); was.next = mid; return x; };
    const W = k => { if (slot[k]) return slot[k]; if (!ctx.__fxw) return null; const n = new AudioWorkletNode(ctx, WNAME[k], { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit' }); return add(k, { i: n, o: n, p: q => n.parameters.get(q) }); };
    const FL = () => { if (slot.flang) return slot.flang; const i = ctx.createGain(), o = ctx.createGain(), d = ctx.createDelay(0.05), fb = ctx.createGain(), wet = ctx.createGain(); d.delayTime.value = 0.003; fb.gain.value = 0; wet.gain.value = 0; i.connect(o); i.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(o); return add('flang', { i, o, d, fb, wet }); };
    const E = () => { if (!echo) { const send = ctx.createGain(), dl = ctx.createDelay(4), lo = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter(), fb = ctx.createGain(); send.gain.value = 0; fb.gain.value = 0.4; lo.type = 'highpass'; lo.frequency.value = 180; hi.type = 'lowpass'; hi.frequency.value = 5200; mid.connect(send); send.connect(dl); dl.connect(lo); lo.connect(hi); hi.connect(fb); fb.connect(dl); hi.connect(out); echo = { send, dl, fb }; } return echo; };
    const H = () => { if (!hall) { const send = ctx.createGain(), tone = ctx.createBiquadFilter(), cv = ctx.createConvolver(); send.gain.value = 0; tone.type = 'lowpass'; tone.frequency.value = 5000; cv.buffer = createStereoImpulse(ctx, 2.8, 2.2); mid.connect(send); send.connect(tone); tone.connect(cv); cv.connect(out); hall = { send, tone }; } return hall; };
    const params = fx => fx === 'filter' ? [lp.frequency, lp.Q, hp.frequency, hp.Q] : fx === 'echo' ? (echo ? [echo.send.gain, echo.fb.gain, echo.dl.delayTime] : []) : fx === 'flang' ? (slot.flang ? [slot.flang.d.delayTime, slot.flang.fb.gain, slot.flang.wet.gain] : []) : needsW(fx) ? (slot[fx] ? { stut: ['len', 'gate'], lofi: ['hold', 'bits'], brake: ['time', 'to'], pump: ['len', 'depth', 'off'] }[fx].map(slot[fx].p) : []) : hall ? [hall.send.gain, hall.tone.frequency] : [];
    /* Punkt (x, y) ab Zeit t; first = Berührung beginnt; off = Zeitleiste minus Kontextzeit (nur Pumpen) */
    R.apply = (fx, x, y, t, first, off) => {
      const to = (p, v, c) => p.setTargetAtTime(v, t, c || RAMP);
      if (fx === 'filter') { const l = lpHz(x), h = hpHz(x), q = 1 + y * 17; if (first) { lp.frequency.setValueAtTime(top, t); hp.frequency.setValueAtTime(10, t); } to(lp.frequency, l || top); to(hp.frequency, h || 10); to(lp.Q, l ? q : 0); to(hp.Q, h ? q : 0); }
      else if (fx === 'echo') { const e = E(), d = zone(ECHO, x)[0] * beat(); if (first) e.dl.delayTime.setValueAtTime(d, t); else to(e.dl.delayTime, d, 0.05); to(e.send.gain, 0.25 + 0.75 * y); to(e.fb.gain, 0.2 + 0.62 * y); }
      else if (fx === 'stut') { const s = W('stut'); if (!s) return; s.p('len').setValueAtTime(zone(STUT, x)[0] * beat(), t); s.p('gate').setValueAtTime(y > 0.08 ? 1 - 0.7 * (y - 0.08) / 0.92 : 1, t); }
      else if (fx === 'flang') { const s = FL(); if (first) s.d.delayTime.setValueAtTime(flangS(x), t); else to(s.d.delayTime, flangS(x), 0.03); to(s.wet.gain, 0.45 + 0.45 * y); to(s.fb.gain, 0.1 + 0.68 * y); }
      else if (fx === 'lofi') { const s = W('lofi'); if (!s) return; s.p('hold').setValueAtTime(ctx.sampleRate / srOf(x), t); s.p('bits').setValueAtTime(bitOf(y), t); }
      else if (fx === 'brake') { const s = W('brake'); if (!s) return; s.p('time').setValueAtTime(brakeS(x), t); s.p('to').setValueAtTime(brakeTo(y), t); }
      else if (fx === 'pump') { const s = W('pump'); if (!s) return; const L = 4 * beat(); s.p('off').setValueAtTime(((off || 0) - (window.SunArr ? SunArr.grid().c : 0)) % L, t); s.p('len').setValueAtTime(zone(PUMP, x)[0] * beat(), t); s.p('depth').setValueAtTime(0.25 + 0.75 * y, t); }
      else { const h = H(); to(h.send.gain, 0.15 + 1.15 * y); to(h.tone.frequency, 700 * Math.pow(14000 / 700, x), 0.03); }
    };
    R.release = (fx, t) => {
      if (fx === 'filter') { lp.frequency.setTargetAtTime(top, t, 0.02); hp.frequency.setTargetAtTime(0, t, 0.02); lp.Q.setTargetAtTime(0, t, 0.02); hp.Q.setTargetAtTime(0, t, 0.02); lp.frequency.setValueAtTime(top, t + 0.25); hp.frequency.setValueAtTime(0, t + 0.25); }
      else if (fx === 'echo') { if (echo) echo.send.gain.setTargetAtTime(0, t, RAMP); } else if (fx === 'flang') { if (slot.flang) { slot.flang.wet.gain.setTargetAtTime(0, t, RAMP); slot.flang.fb.gain.setTargetAtTime(0, t, RAMP); slot.flang.wet.gain.setValueAtTime(0, t + 0.2); } }
      else if (needsW(fx)) { if (slot[fx]) slot[fx].p({ stut: 'len', lofi: 'hold', brake: 'time', pump: 'len' }[fx]).setValueAtTime(0, t); } else if (hall) hall.send.gain.setTargetAtTime(0, t, RAMP);
    };
    R.cancel = (fx, t) => params(fx).forEach(p => { try { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t); } catch (_) {} });
    return R;
  }
  /* Aufnahme ab Zeitleisten-Stelle off zur Kontextzeit when (bis stopAt) auf das Rack legen */
  function play(R, k, when, off, stopAt) {
    if (k.b <= off + 0.01) return; const s = Math.max(k.a, off), at = t => when + (t - off); if (stopAt != null && at(s) >= stopAt - 0.005) return; let i = 0; while (i + 1 < k.p.length && k.p[i + 1][0] <= s) i++;
    const o = off - when; R.apply(k.fx, k.p[i][1], k.p[i][2], at(s), true, o); for (i++; i < k.p.length; i++) { const t = at(k.p[i][0]); if (k.p[i][0] >= k.b || (stopAt != null && t >= stopAt)) break; R.apply(k.fx, k.p[i][1], k.p[i][2], t, false, o); }
    R.release(k.fx, stopAt != null ? Math.min(at(k.b), stopAt) : at(k.b));
  }

  /* ---------------------------------------------------------------- Einschleifen (live) */
  const racks = new Map(); let openTgt = null, live = null;
  const takes = () => (Array.isArray(dawState.pad) ? dawState.pad : []), track = id => dawState.tracks.find(t => t.id === id);
  const valid = tgt => !tgt || !!track(tgt), nodesOf = tgt => { const t = track(tgt), m = t && window.SunPairs && SunPairs.partner(t); return [t, m].map(x => x && audioEngine.channelNodes[x.id]).filter(Boolean); };
  const fresh = r => r.R.ctx === audioEngine.ctx && (r.tgt ? r.n.length > 0 && r.n.every(x => Object.values(audioEngine.channelNodes).indexOf(x) >= 0) && nodesOf(r.tgt).every(x => r.n.indexOf(x) >= 0) : true);
  function wire(tgt) {
    const e = audioEngine; if (!e.ctx || !valid(tgt)) return null; let r = racks.get(tgt); if (r && fresh(r)) return r.R; if (r) unwire(tgt);
    r = { tgt, R: rack(e.ctx), n: tgt ? nodesOf(tgt) : [] };
    if (tgt) { if (!r.n.length) return null; r.R.out.connect(e.masterGain); r.n.forEach(x => { x.analyser.connect(r.R.inp); try { x.analyser.disconnect(e.masterGain); } catch (_) {} }); }
    else { r.R.out.connect(e.masterLimiter); e.masterGain.connect(r.R.inp); try { e.masterGain.disconnect(e.masterLimiter); } catch (_) {} }
    racks.set(tgt, r); return r.R;
  }
  function unwire(tgt) {
    const r = racks.get(tgt), e = audioEngine; if (!r) return; racks.delete(tgt); if (r.R.ctx !== e.ctx) return;
    if (tgt) r.n.forEach(x => { try { x.analyser.disconnect(r.R.inp); } catch (_) {} if (Object.values(e.channelNodes).indexOf(x) >= 0) x.analyser.connect(e.masterGain); }); else { try { e.masterGain.disconnect(r.R.inp); } catch (_) {} e.masterGain.connect(e.masterLimiter); }
    setTimeout(() => { try { r.R.out.disconnect(); } catch (_) {} }, 4000);   /* Nachhall ausklingen lassen */
  }
  function tidy() { if (!audioEngine.ctx) return; const need = new Set(takes().filter(k => valid(k.tgt)).map(k => k.tgt)); if (openTgt != null) need.add(openTgt); [...racks.keys()].forEach(t => { if (!need.has(t)) unwire(t); }); need.forEach(wire); }
  const wantsW = () => takes().some(k => needsW(k.fx));
  /* vor dem Abspielen: Bausteine laden, falls gebraucht */
  async function ready() { if (audioEngine.ctx && (wantsW() || openTgt != null)) await prepare(audioEngine.ctx); }
  const held = k => live && live.fx === k.fx && live.tgt === k.tgt;
  function schedule(eng, when, off, stopAt) { if (!takes().length) return; tidy(); takes().forEach(k => { if (held(k)) return; const r = racks.get(k.tgt); if (r) try { play(r.R, k, when, off, stopAt); } catch (e) { console.warn('[Effekt-Pad]', e); } }); }
  function reset(eng) { const t = eng.ctx ? eng.ctx.currentTime : 0; racks.forEach(r => Object.keys(FX).forEach(fx => { if (live && live.fx === fx && live.tgt === r.tgt) return; try { r.R.cancel(fx, t); r.R.release(fx, t); } catch (_) {} })); }

  /* ---------------------------------------------------------------- Spielen */
  const loopLen = () => audioEngine.getTotalArrangementBars() * 240 / dawState.bpm;
  function posAt(ct) { const e = audioEngine; let p = e.playStartOffsetSec + (ct - e.playStartCtxTime); if (dawState.isLooping) { const L = loopLen(); p = ((p % L) + L) % L; } return Math.max(0, p); }
  const offAt = ct => (dawState.isPlaying ? posAt(ct) - ct : 0);
  /* nächstes 16tel (nur Stottern – sonst sofort) */
  function snapT(ct) { if (!dawState.isPlaying) return ct; const s = 15 / dawState.bpm, c = window.SunArr ? SunArr.grid().c : 0, p = posAt(ct) - c, w = Math.ceil(p / s - 0.12) * s - p; return ct + Math.max(0, w); }
  async function down(fx, tgt, x, y, rec) {
    const e = audioEngine; if (live) up(); live = { fx, tgt, x, y, rec: !!rec, p: [], a: 0, on: false, id: Math.random() }; const me = live;
    await e.ensureCtx(); if (needsW(fx) && !(await prepare(e.ctx))) { if (live === me) live = null; return bad || 'nicht verfügbar'; } if (live !== me) return ''; const R = wire(tgt); if (!R) { live = null; return 'Spur nicht gefunden'; }
    const now = e.ctx.currentTime + 0.004, t = fx === 'stut' ? snapT(now) : now; R.cancel(fx, now); R.release(fx, now); if (fx !== 'stut') R.cancel(fx, now); R.apply(fx, me.x, me.y, t, true, offAt(t)); me.on = true; me.R = R; me.t = t; if (dawState.isPlaying) note(t); return '';
  }
  function note(ct) {
    const p = posAt(ct), l = live.p, z = l[l.length - 1]; if (z && p < z[0] - 0.05) { save(z[0] + 0.02); live.p = []; } else if (z && p - z[0] < 0.024) { z[1] = live.x; z[2] = live.y; return; } live.p.push([+p.toFixed(4), +live.x.toFixed(3), +live.y.toFixed(3)]);
  }
  function move(x, y) { if (!live) return; live.x = clamp(x, 0, 1); live.y = clamp(y, 0, 1); if (!live.on) return; const t = Math.max(live.t, audioEngine.ctx.currentTime + 0.004); live.R.apply(live.fx, live.x, live.y, t, false, offAt(t)); live.t = t; if (dawState.isPlaying) note(t); }
  function up() {
    const l = live; if (!l) return false; if (!l.on) { live = null; return false; } const e = audioEngine, now = e.ctx.currentTime + 0.004; let t = l.fx === 'stut' ? snapT(Math.max(now, l.t)) : Math.max(now, l.t); if (l.fx === 'stut' && t - l.t < 0.02) t = l.t + 15 / dawState.bpm;
    l.R.release(l.fx, t); let made = false; if (dawState.isPlaying && l.p.length) { const b = posAt(t); made = save(b > l.p[0][0] ? b : l.p[l.p.length - 1][0] + 0.05); }
    live = null; if (dawState.isPlaying) { const w = Math.max(t, e.ctx.currentTime) + 0.03, off = posAt(w), end = dawState.isLooping ? w + (loopLen() - off) : null; takes().forEach(k => { if (k.fx === l.fx && k.tgt === l.tgt && k.b > off) play(l.R, k, w, off, end); }); }
    return made;
  }
  /* gerade Strecken auf ihre Endpunkte kürzen */
  function thin(p) { const o = [p[0]]; for (let i = 1; i < p.length - 1; i++) { const a = o[o.length - 1], b = p[i], c = p[i + 1], f = (b[0] - a[0]) / Math.max(1e-6, c[0] - a[0]); if (Math.abs(a[1] + (c[1] - a[1]) * f - b[1]) > 0.006 || Math.abs(a[2] + (c[2] - a[2]) * f - b[2]) > 0.006 || b[0] - a[0] > 0.25) o.push(b); } if (p.length > 1) o.push(p[p.length - 1]); return o; }
  const nid = () => 'fp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const cutTake = (k, a, b) => { if (b - a < 0.04) return null; const p = k.p.filter(q => q[0] > a + 1e-4 && q[0] < b); let i = 0; while (i + 1 < k.p.length && k.p[i + 1][0] <= a) i++; p.unshift([a, k.p[i][1], k.p[i][2]]); return { id: nid(), fx: k.fx, tgt: k.tgt, a, b, p }; };
  /* neue Aufnahme ersetzt, was derselbe Effekt auf demselben Ziel an dieser Stelle hatte */
  function save(b) {
    const l = live; if (!l || !l.rec || !l.p.length) return false; const a = l.p[0][0]; if (b - a < 0.03) return false; if (!l.pushed && window.__dawPushUndo) { __dawPushUndo(); l.pushed = true; }
    const rest = []; takes().forEach(k => { if (k.fx !== l.fx || k.tgt !== l.tgt || k.b <= a || k.a >= b) { rest.push(k); return; } [cutTake(k, k.a, a), cutTake(k, b, k.b)].forEach(q => { if (q) rest.push(q); }); });
    dawState.pad = rest.concat([{ id: nid(), fx: l.fx, tgt: l.tgt, a, b, p: thin(l.p) }]).sort((x, y) => x.a - y.a); changed(); return true;
  }
  const subs = new Set(), changed = () => subs.forEach(f => { try { f(); } catch (_) {} });
  function resched() { if (dawState.isPlaying && audioEngine.ctx) audioEngine.seek(dawState.playheadSec); else tidy(); changed(); }
  function remove(ids) { if (window.__dawPushUndo) __dawPushUndo(); dawState.pad = ids ? takes().filter(k => ids.indexOf(k.id) < 0) : []; resched(); }

  /* ---------------------------------------------------------------- Export, Song umbauen, Tempo */
  async function offline(ctx, o) {   /* o = { master, out, nodes: { Spur-ID: autoGain }, dry } → Zeitleiste ab 0 */
    const L = takes().filter(k => valid(k.tgt) && (k.tgt ? true : !o.dry)); if (!L.length) return; if (L.some(k => needsW(k.fx))) await prepare(ctx);
    [...new Set(L.map(k => k.tgt))].forEach(tgt => {
      const R = rack(ctx); if (tgt) { const t = track(tgt), m = window.SunPairs && SunPairs.partner(t), n = [t, m].map(x => x && o.nodes[x.id]).filter(Boolean); if (!n.length) return; n.forEach(x => { x.disconnect(o.master); x.connect(R.inp); }); R.out.connect(o.master); }
      else { o.master.disconnect(o.out); o.master.connect(R.inp); R.out.connect(o.out); }
      L.filter(k => k.tgt === tgt).forEach(k => play(R, k, 0, 0, null));
    });
  }
  /* P = Stücke [{ a, z, d }] aus songumbau.js */
  function remap(P) { const o = []; takes().forEach(k => P.forEach(p => { const q = cutTake(k, Math.max(k.a, p.a), Math.min(k.b, p.z)); if (!q) return; q.a += p.d; q.b += p.d; q.p = q.p.map(x => [x[0] + p.d, x[1], x[2]]); const v = o.find(z => z.fx === q.fx && z.tgt === q.tgt && Math.abs(z.b - q.a) < 1e-3); if (v) { v.b = q.b; v.p = v.p.concat(q.p); } else o.push(q); })); dawState.pad = o.sort((x, y) => x.a - y.a); }
  function stretch(r) { dawState.pad = takes().map(k => Object.assign({}, k, { a: k.a * r, b: k.b * r, p: k.p.map(x => [x[0] * r, x[1], x[2]]) })); }
  function setOpen(tgt) { openTgt = tgt; if (audioEngine.ctx) { if (tgt != null) prepare(audioEngine.ctx); tidy(); } }

  window.SunPad = { FX, text, takes, down, move, up, live: () => live, remove, schedule, reset, ready, offline, remap, stretch, setOpen, tidy, resched, changed, on: f => { subs.add(f); return () => subs.delete(f); }, racks: () => racks.size, prepare, bad: () => bad, _rack: rack, _play: play, _thin: thin, cutTake };
})();
