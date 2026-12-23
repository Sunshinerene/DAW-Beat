/* ===== Sunshine@R · Audio und MIDI desselben Instruments =====
   Suno liefert jedes Instrument doppelt: als Audio und als MIDI. Beides gleichzeitig klingt unsauber. Ein Paar erscheint deshalb als EINE Spur
   mit Umschalter Audio · MIDI · Beide. Intern bleiben es zwei Spuren: tr.pair = Kennung des Partners, tr.pairOff = gerade nicht gewählt
   (unhörbar und ausgeblendet, unabhängig von M/S). tr.pair === 0: Nutzer möchte diese Spuren getrennt lassen. */
(function () {
  'use strict';
  const T = () => (typeof dawState !== 'undefined' && dawState.tracks) || [];
  const isMidi = t => !!t && t.type === 'midi', isAudio = t => !!t && (t.type === 'audio' || t.type === 'stem');
  const by = id => T().find(t => t.id === id) || null;
  const partner = t => (t && t.pair && by(t.pair)) || null;
  const visible = () => T().filter(t => !t.pairOff);
  /* zweite Hälfte eines Paars direkt hinter der ersten → teilt sich die Spurnummer */
  const second = (t, i, list) => !!(t.pair && i > 0 && list[i - 1].id === t.pair);
  function check() { T().forEach(t => { if (t.pair && !by(t.pair)) { delete t.pair; delete t.pairOff; } else if (t.pairOff && !t.pair) delete t.pairOff; }); }
  function mode(t) { const p = partner(t); if (!p) return ''; const a = isMidi(t) ? p : t, m = a === t ? p : t; return a.pairOff ? 'midi' : m.pairOff ? 'audio' : 'both'; }
  function setMode(t, md) {
    const p = partner(t); if (!p) return false; const a = isMidi(t) ? p : t, m = a === t ? p : t, old = mode(t); if (old === md) return false;
    if (md !== 'both') {   /* M und S wandern mit, damit die Spur sich wie eine verhält */
      const on = md === 'audio' ? a : m, off = md === 'audio' ? m : a; if (!off.pairOff) { if (old !== 'both') { on.mute = off.mute; on.solo = off.solo; } else on.solo = on.solo || off.solo; }
      off.solo = false; off.pairOff = true; delete on.pairOff;
    } else { delete a.pairOff; delete m.pairOff; m.mute = a.mute = false; }
    return true;
  }
  function link(a, m, md) {
    if (!isAudio(a) || !isMidi(m) || a.pair || m.pair) return false; a.pair = m.id; m.pair = a.id;
    const L = T(), i = L.indexOf(m); L.splice(i, 1); L.splice(L.indexOf(a) + 1, 0, m);   /* MIDI direkt hinter das Audio */
    delete a.pairOff; delete m.pairOff; if (md !== 'both') { if (m.solo) a.solo = true; m.solo = false; m.pairOff = true; }
    return true;
  }
  function unlink(t) { const p = partner(t); [t, p].forEach(x => { if (x) { x.pair = 0; delete x.pairOff; } }); return !!p; }
  const key = t => String(t.nameFull || t.name || '').toLowerCase().replace(/\s+/g, ' ').trim(), short = t => String(t.name || '').toLowerCase().trim();
  /* noch nicht verbundene Doppel: gleicher Name, einmal Audio, einmal MIDI */
  function candidates() {
    const free = T().filter(t => t.pair === undefined), used = new Set(), out = [];
    free.filter(isAudio).forEach(a => { const m = free.find(x => isMidi(x) && !used.has(x.id) && (key(x) === key(a) || short(x) === short(a))); if (m) { used.add(m.id); out.push([a, m]); } });
    return out;
  }
  const linkAll = () => { let n = 0; candidates().forEach(([a, m]) => { if (link(a, m, 'audio')) n++; }); return n; };
  const keepAll = () => candidates().forEach(([a, m]) => { a.pair = 0; m.pair = 0; });
  /* frisch importierte Dateien: gleicher Dateiname (ohne Endung) */
  function linkImported(list) {
    let n = 0; const key = x => window.SunNames ? SunNames.base(x.file).toLowerCase() : x.file.toLowerCase();
    list.filter(x => x.kind === 'audio').forEach(x => { const y = list.find(z => z.kind === 'midi' && !z.done && key(z) === key(x)); if (y && link(by(x.id), by(y.id), 'audio')) { y.done = true; n++; } });
    return n;
  }
  const refresh = () => { try { renumberTracks(); audioEngine.syncAudioParams(); renderMultiTrackLanes(); renderVerticalMixer(); updateAudioToMidiDropdown(); } catch (e) { console.warn(e); } };
  const undo = () => { try { window.__dawPushUndo && window.__dawPushUndo(); } catch (_) {} };
  const html = t => { const m = mode(t); return m ? `<div class="tr-pair" role="group" aria-label="Klangquelle">${[['audio', 'Audio'], ['midi', 'MIDI'], ['both', 'Beide']].map(([k, l]) => `<button type="button" data-pair="${t.id}" data-pmode="${k}" aria-pressed="${m === k}">${l}</button>`).join('')}</div>` : ''; };
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-pair][data-pmode]'); if (!b) return; const t = by(b.dataset.pair); if (!t || mode(t) === b.dataset.pmode || b.disabled) return;
    undo(); const m = isMidi(t) ? t : partner(t), md = b.dataset.pmode;
    if (md !== 'audio' && window.SunMidi && (SunMidi.folded(m) || SunMidi.suspect(m))) { b.textContent = 'Lade …'; const bad = SunMidi.folded(m), r = await SunMidi.upgrade([m]); if (!r.n && bad) { try { toast(`Die MIDI-Datei von „${t.name}“ ist nicht mehr gespeichert. Lade die ZIP von Suno noch einmal, dann spielt sie in voller Länge.`, 'warn'); } catch (_) {} } }
    setMode(t, md); if (window.SunMidi) SunMidi.kill(m.id); refresh(); if (md !== 'audio' && dawState.isPlaying && window.SunMidi) SunMidi.chase(audioEngine, audioEngine.ctx.currentTime, dawState.playheadSec / SunMidi.stepSec());
if (md !== 'audio') { try { toast(md === 'midi' ? `„${t.name}“ spielt jetzt die MIDI-Noten.` : `„${t.name}“: Audio und MIDI zusammen.`, 'info'); } catch (_) {} }
  });
  /* MIDI-Editor: Bearbeitet man eine Spur, die gerade das Audio spielt, hört man seine Noten nicht – darauf hinweisen und umschalten lassen */
  let chipSig = '';
  function editorHint() {
    const box = document.getElementById('piano-roll-container'); if (!box || !box.offsetParent) return; const t = by(dawState.activeMidiTrackId), k = t && t.pairOff ? t.id + t.name : ''; let el = document.getElementById('pr-pair');
    if (k === chipSig && (el || !k)) return; chipSig = k; if (!el) { el = document.createElement('div'); el.id = 'pr-pair'; box.parentNode.insertBefore(el, box); }
    el.hidden = !k; el.innerHTML = k ? `<span>„${SunUtil.esc(t.name)}“ spielt gerade das Audio, diese Noten sind stumm.</span><button type="button" data-pair="${t.id}" data-pmode="midi">MIDI anhören</button>` : '';
  }
  if (window.SunTick) SunTick.every(500, () => { try { editorHint(); } catch (_) {} });
  window.SunPairs = { editorHint, partner, mode, setMode, link, unlink, candidates, linkAll, keepAll, linkImported, visible, second, check, html, refresh, undo };
})();
