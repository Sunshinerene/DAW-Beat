    /**
     * ============================================================================
     * TAB 2: DRUM-, 808- & FX-SEQUENCER GRID RENDERER
     * ============================================================================
     */
    /* Zeilen des Sequencers. Jede braucht eine Spur ihres Typs, sonst bleibt sie stumm – deshalb zeigt die Beschriftung die echte Spur oder „+ Spur anlegen“. */
    const SEQ_ROWS = [
      { k: 'kick', type: 'kick', title: 'Kick', hint: 'Löst auch das Sidechain-Ducken aus' },
      { k: 'bass', type: 'bass', title: 'Bass / 808', hint: 'Schritt lange halten: Ton und Stärke' },
      { k: 'clap', type: 'kick', on: 'kick', title: 'Clap / Snare', hint: 'Läuft über die Kick-Spur' },
      { k: 'hat', type: 'kick', on: 'kick', title: 'Hi-Hat', hint: 'Läuft über die Kick-Spur' },
      { k: 'fx', type: 'fx', title: 'FX', hint: 'Impact, Riser, Rückwärts-Crash' }
    ];
    const SEQ_TONES = [[0, 'Grundton'], [3, '+3'], [5, '+5'], [7, '+7'], [12, 'Oktave']];
    const seqTrack = r => dawState.tracks.find(t => t.type === r.type || t.id === (r.type === 'kick' ? 'ownKick' : r.type === 'bass' ? 'ownBass' : ''));

    function renderSeqLabels() {
      SEQ_ROWS.forEach(r => {
        const el = document.getElementById('sq-lb-' + r.k); if (!el) return;
        const t = seqTrack(r), sig = t ? t.num + t.name + t.color : '-'; if (el.dataset.sig === sig) return; el.dataset.sig = sig;
        el.innerHTML = t
          ? `<div class="sq-t"><i>${escapeText(t.num)}</i><span>${escapeText(r.on ? r.title : t.name)}</span></div><div class="sq-h">${r.hint}</div>`
          : `<div class="sq-t"><span>${r.title}</span></div>` + (r.on ? '<div class="sq-h">Braucht die Kick-Spur</div>' : `<div class="sq-h">Noch ohne Spur</div><button type="button" class="sq-new" data-seqnew="${r.type}">+ Spur anlegen</button>`);
      });
    }
    document.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-seqnew]'); if (!b) return;
      if (typeof window.__dawPushUndo === 'function') window.__dawPushUndo();
      const tr = createTrack(b.dataset.seqnew, '');
      renderMultiTrackLanes(); renderVerticalMixer(); renderDrumSequencerGrids(); audioEngine.syncAudioParams();
      toast(`Spur ${tr.num} „${tr.name}“ angelegt – die Schritte sind jetzt zu hören.`, 'success');
    });

    /* Schritt lange halten (Finger) oder Rechtsklick (Maus): Anschlagstärke, beim Bass auch der Ton */
    function openSeqTone(pad, i, row) {
      closeSeqTone(); row = row || 'bass'; const now = SunDrums.get(SunDrums.state().cur)[row][i];
      const box = document.createElement('div'); box.id = 'sq-tone'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', `Schritt ${i + 1}`);
      box.innerHTML = '<div>' + SunDrums.LV.map(l => `<button type="button" data-lv="${l.v}" aria-pressed="${!!now && SunDrums.lvOf(now) === l}">${l.n}</button>`).join('') + '</div>' +
        (row === 'bass' ? '<div>' + SEQ_TONES.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${!!now && (dawState.seqBassPitch[i] || 0) === v}">${l}</button>`).join('') + '</div>' : '');
      document.body.appendChild(box);
      const r = pad.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
      box.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
      box.style.top = (r.top - h - 8 > 6 ? r.top - h - 8 : r.bottom + 8) + 'px';
      box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return; closeSeqTone();
        if (b.dataset.lv) SunDrums.level(row, i, +b.dataset.lv); else { SunDrums.level('bass', i, now || 1); dawState.seqBassPitch[i] = +b.dataset.v; renderDrumSequencerGrids(); renderAllTrackCanvases(); }
      });
      setTimeout(() => { document.addEventListener('pointerdown', seqToneOut, true); document.addEventListener('scroll', closeSeqTone, true); }, 0);
    }
    const seqToneOut = e => { if (!(e.target.closest && e.target.closest('#sq-tone'))) closeSeqTone(); };
    function closeSeqTone() { const b = document.getElementById('sq-tone'); if (!b) return false; b.remove(); document.removeEventListener('pointerdown', seqToneOut, true); document.removeEventListener('scroll', closeSeqTone, true); return true; }
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && closeSeqTone()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

    function renderDrumSequencerGrids() {
      renderSeqLabels(); SunDrums.paint();
      const data = SunDrums.get(SunDrums.state().cur);
      SEQ_ROWS.forEach(r => {
        const grid = document.getElementById('grid-seq-' + r.k), seq = data[r.k]; grid.innerHTML = '';
        for (let i = 0; i < 16; i++) {
          const pad = document.createElement('button'), pOff = r.k === 'bass' ? data.pitch[i] || 0 : 0, lv = seq[i] ? SunDrums.lvOf(seq[i]) : null;
          pad.type = 'button'; pad.dataset.step = i;
          pad.className = `seq-pad ${r.k === 'kick' || r.k === 'bass' ? 'h-8' : 'h-7'} rounded border text-[10px] font-mono font-bold ${
            lv ? 'on-' + r.k + ' lv-' + lv.k : (i % 4 === 0 ? 'bg-daw-surface border-slate-600 text-slate-300' : 'bg-daw-bg border-daw-border text-slate-600')
          }`;
          pad.textContent = r.k === 'bass' && lv ? (pOff > 0 ? `+${pOff}` : '●') : r.k === 'fx' && i === 0 ? 'IMP' : r.k === 'fx' && i === 8 ? 'RIS' : (i + 1);
          pad.setAttribute('aria-pressed', String(!!lv)); pad.setAttribute('aria-label', `${r.title}, Schritt ${i + 1}${lv ? ', ' + lv.n.toLowerCase() : ''}`);
          let held = false, tm = 0, x = 0, y = 0; const stop = () => clearTimeout(tm);
          pad.addEventListener('click', () => { if (held) { held = false; return; } SunDrums.tap(r.k, i); });
          pad.addEventListener('pointerdown', e => { held = false; x = e.clientX; y = e.clientY; if (e.pointerType === 'mouse') return; stop(); tm = setTimeout(() => { held = true; if (navigator.vibrate) try { navigator.vibrate(15); } catch (_) {} openSeqTone(pad, i, r.k); }, 420); });
          pad.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 10) stop(); });
          ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => pad.addEventListener(n, stop));
          pad.addEventListener('contextmenu', e => { e.preventDefault(); stop(); if (!document.getElementById('sq-tone')) { held = e.pointerType !== 'mouse' && e.pointerType !== undefined && e.pointerType !== ''; openSeqTone(pad, i, r.k); } });
          grid.appendChild(pad);
        }
      });
    }

    function updateStepHighlightUI(step16, pattern) {
      step16 = SunDrums.run(step16, pattern);
      document.querySelectorAll('.seq-pad').forEach(pad => {
        const s = parseInt(pad.dataset.step, 10);
        if (s === step16) pad.classList.add('current-play-step');
        else pad.classList.remove('current-play-step');
      });
    }
