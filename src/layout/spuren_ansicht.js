    /**
     * ============================================================================
     * MULTI-TRACK VIEW RENDERING (INDIVIDUAL TRACK HEADERS & TIMELINE LANES)
     * ============================================================================
     */
    function renderArrangementHeaderBar() {
      const bar = document.getElementById('arrangement-header-bar');
      bar.innerHTML = ''; if (window.SunDrums) SunDrums.paint();
      const totalBars = audioEngine.getTotalArrangementBars();
      const extraBars = totalBars - audioEngine.getSectionBarsSum();
      let cursorBar = 0;

      dawState.sections.forEach((sec, idx) => {
        const startBar = cursorBar;
        cursorBar += sec.bars;
        const pct = ((sec.bars + (idx === dawState.sections.length - 1 ? extraBars : 0)) / totalBars) * 100;

        /* Breite genau wie in den Spuren darunter, damit beides übereinander liegt; schmale Felder zeigen ein Kürzel */
        const cell = document.createElement('div'), px = pct / 100 * (bar.clientWidth || 360), bars = sec.bars + (idx === dawState.sections.length - 1 ? extraBars : 0);
        cell.style.width = `${pct}%`; cell.style.setProperty('--c', sec.color);
        cell.className = 'sa-cell' + (px < 62 ? ' sa-s' + (px < 17 ? ' sa-x' : '') : px < 104 ? ' sa-m' : '');
        cell.title = `${sec.name} · ${bars} Takte`; cell.setAttribute('role', 'button');
        cell.innerHTML = `<span class="sa-n">${escapeText(px < 62 && window.SunParts ? SunParts.abbr(sec.name) : sec.name)}</span><button type="button" data-secidx="${idx}" title="Songaufbau bearbeiten" class="sec-bars-btn">${bars}T</button>`;

        /* lange halten (Maus: Rechtsklick) = Song umbauen, dieser Teil aufgeklappt */
        let hold = 0, held = false, hx = 0, hy = 0; const edit = () => { held = true; if (navigator.vibrate) try { navigator.vibrate(15); } catch (_) {} if (window.SunParts) SunParts.open(idx); };
        cell.addEventListener('pointerdown', e => { held = false; hx = e.clientX; hy = e.clientY; clearTimeout(hold); if (e.pointerType !== 'mouse') hold = setTimeout(edit, 450); });
        cell.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - hx, e.clientY - hy) > 10) clearTimeout(hold); });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => cell.addEventListener(n, () => clearTimeout(hold)));
        cell.addEventListener('contextmenu', e => { e.preventDefault(); clearTimeout(hold); if (!held) edit(); });
        cell.addEventListener('click', (e) => {
          if (held) { held = false; return; }
          if (e.target.closest('.sec-bars-btn')) { if (window.SunParts) SunParts.open(idx); return; }
          const jumpSec = startBar * 4 * (60 / dawState.bpm);
          audioEngine.seek(jumpSec);
          toast(`Sprung zu „${sec.name}“ (Takt ${startBar + 1}). Lange halten: Song umbauen.`, 'info');
        });

        bar.appendChild(cell);
      });
      if (window.FxPad) FxPad.strip();
    }

    function openNewTrackDialog() {
      const ov = document.createElement('div');
      ov.className = 'fixed inset-0 z-[var(--z-dialog)] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3';
      ov.innerHTML = `<div class="bg-daw-surface border border-daw-border rounded-2xl w-full max-w-md shadow-2xl text-slate-200 overflow-hidden">
        <div class="p-3.5 border-b border-daw-border font-bold text-sm flex items-center justify-between">
          <span>➕ Neue Spur erstellen</span>
          <button id="nt-close" class="text-slate-400 hover:text-white text-base px-1">✕</button>
        </div>
        <div class="p-3.5 flex flex-col gap-3 text-xs">
          <div>
            <label class="block text-[11px] font-semibold text-slate-400 mb-1">Spur-Typ auswählen</label>
            <div id="nt-types" class="grid grid-cols-2 gap-1.5">
              <button type="button" data-kind="audio" class="nt-type-btn text-left p-2 rounded-xl border border-cyan-400 bg-cyan-500/20 text-white font-semibold">🎵 Leere Audio-Spur<div class="text-[10px] font-normal text-slate-300">WAV / MP3 / Stems</div></button>
              <button type="button" data-kind="midi"  class="nt-type-btn text-left p-2 rounded-xl border border-daw-border bg-daw-bg text-slate-300 font-semibold">🎹 Leere MIDI-Spur<div class="text-[10px] font-normal text-slate-400">Piano Roll &amp; Synth</div></button>
              <button type="button" data-kind="mic"   class="nt-type-btn text-left p-2 rounded-xl border border-daw-border bg-daw-bg text-slate-300 font-semibold">🎙️ Mikrofon-Spur<div class="text-[10px] font-normal text-slate-400">Vocal Aufnahme</div></button>
              <button type="button" data-kind="kick"  class="nt-type-btn text-left p-2 rounded-xl border border-daw-border bg-daw-bg text-slate-300 font-semibold">🥁 Own Kick / Perc<div class="text-[10px] font-normal text-slate-400">Drum Sequencer</div></button>
              <button type="button" data-kind="bass"  class="nt-type-btn text-left p-2 rounded-xl border border-daw-border bg-daw-bg text-slate-300 font-semibold">🔊 Own Bass / 808<div class="text-[10px] font-normal text-slate-400">Bassline &amp; Sub</div></button>
              <button type="button" data-kind="fx"    class="nt-type-btn text-left p-2 rounded-xl border border-daw-border bg-daw-bg text-slate-300 font-semibold">✨ FX &amp; Transitions<div class="text-[10px] font-normal text-slate-400">Riser &amp; Impacts</div></button>
            </div>
          </div>
          <div>
            <label for="nt-name" class="block text-[11px] font-semibold text-slate-400 mb-1">Spurname (optional)</label>
            <input id="nt-name" type="text" placeholder="z. B. Suno Vocals, Lead Synth, Beat..." class="w-full px-2.5 py-2 rounded-lg bg-daw-bg border border-daw-border text-white text-xs focus:outline-none focus:border-cyan-400" />
          </div>
          <label id="nt-vc-wrap" class="flex items-center gap-2 text-slate-300">
            <input id="nt-vc" type="checkbox" />
            <span>🎙️ Vocal-Cleanup &amp; Hall für diese Audio-Spur aktivieren</span>
          </label>
        </div>
        <div class="p-3.5 border-t border-daw-border flex justify-end gap-2">
          <button id="nt-cancel" class="px-3 py-1.5 rounded-lg bg-daw-bg border border-daw-border text-xs">Abbrechen</button>
          <button id="nt-create" class="px-3.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs">Spur erstellen</button>
        </div>
      </div>`;

      let selectedKind = 'audio';
      const vcWrap = ov.querySelector('#nt-vc-wrap');
      ov.querySelectorAll('.nt-type-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedKind = btn.dataset.kind;
          ov.querySelectorAll('.nt-type-btn').forEach(b => {
            const active = b.dataset.kind === selectedKind;
            b.className = active
              ? 'nt-type-btn text-left p-2 rounded-xl border border-cyan-400 bg-cyan-500/20 text-white font-semibold'
              : 'nt-type-btn text-left p-2 rounded-xl border border-daw-border bg-daw-bg text-slate-300 font-semibold';
          });
          vcWrap.style.display = selectedKind === 'audio' ? 'flex' : 'none';
        });
      });

      const close = () => ov.remove();
      ov.querySelector('#nt-close').onclick = close;
      ov.querySelector('#nt-cancel').onclick = close;
      ov.querySelector('#nt-create').onclick = () => {
        const customName = ov.querySelector('#nt-name').value;
        const vc = ov.querySelector('#nt-vc').checked;
        if (typeof window.__dawPushUndo === 'function') window.__dawPushUndo();
        const tr = createTrack(selectedKind, customName, { vocalCleanup: vc, lowCut: vc });
        close();
        renderMultiTrackLanes();
        renderVerticalMixer();
        updateAudioToMidiDropdown();
        drawPianoRoll();
        drawVelocityLane();
        document.getElementById('status-subtitle').textContent = spurenText();
        toast(`Spur ${tr.num} „${tr.name}“ erstellt!`, 'success');
      };

      document.body.appendChild(ov);
    }

    function renderMultiTrackLanes() {
      const container = document.getElementById('multitrack-lanes'), keepScroll = container.scrollTop;   // Liste springt beim Neuzeichnen nicht nach oben
      container.innerHTML = '';
      const countLabel = spurenZahl() === 1 ? '1 Spur' : `${spurenZahl()} Spuren`;
      document.getElementById('track-count-pill').textContent = countLabel;
      { const st = document.getElementById('status-subtitle'); if (st && (/^\d+ Spur\(en\) aktiv$/.test(st.textContent) || (dawState.tracks.length && /^Bereit – ZIP/.test(st.textContent)))) st.textContent = spurenText(); }

      if (dawState.tracks.length === 0) {
        const emptyBox = document.createElement('div');
        emptyBox.className = 'p-6 text-center flex flex-col items-center justify-center gap-3 bg-daw-bg/60';
        emptyBox.innerHTML = `
          <img src="assets/sunshine-r-daw-studio-logo.png" alt="Sunshine@R DAW Studio" class="hidden max-h-28 max-w-[85%] object-contain rounded-xl" onload="this.classList.remove('hidden')" onerror="this.remove()">
          <div class="text-xs sm:text-sm font-bold text-slate-200">Noch keine Spuren im Projekt</div>
          <div class="text-[11px] text-slate-400 max-w-md">Lege eine leere Audio- oder MIDI-Spur an oder lade direkt deine WAV-, MP3-, MIDI- oder ZIP-Dateien.</div>
          <div class="flex flex-wrap items-center justify-center gap-2 mt-1">
            <button id="empty-new-track-btn" class="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition">➕ Neue Spur erstellen</button>
            <button id="empty-import-btn" class="px-3.5 py-2 rounded-xl bg-daw-surface hover:bg-daw-elevated text-cyan-300 border border-cyan-500/40 font-semibold text-xs transition">📂 Audio / MIDI / ZIP laden</button>
          </div>
        `;
        container.appendChild(emptyBox);
        emptyBox.querySelector('#empty-new-track-btn').addEventListener('click', openNewTrackDialog);
        emptyBox.querySelector('#empty-import-btn').addEventListener('click', () => document.getElementById('universal-file-input').click());
        return;
      }

      const totalBars = audioEngine.getTotalArrangementBars();

      dawState.tracks.forEach((tr) => {
        if (tr.pairOff) return;   // andere Hälfte eines Paars (Audio/MIDI) – gerade nicht gewählt
        const pairHtml = window.SunPairs ? SunPairs.html(tr) : '';
        const row = document.createElement('div');
        row.className = 'tr-row grid grid-cols-12 items-stretch hover:bg-daw-surface/30 transition' + (window.SunRows && SunRows.isOpen(tr.id) ? ' tr-open' : ''); row.dataset.row = tr.id; row.dataset.type = tr.type;

        const dbVal = tr.vol <= 0.001 ? '-∞' : (20 * Math.log10(tr.vol)).toFixed(1);
        const panStr = tr.pan === 0 ? 'C' : (tr.pan < 0 ? `L${Math.abs(Math.round(tr.pan * 100))}` : `R${Math.round(tr.pan * 100)}`);

        let quickActionHtml = '';
        if (tr.type === 'audio' || tr.type === 'stem') {
          quickActionHtml = `
            <button data-loadaudio="${tr.id}" title="Audiodatei in diese Spur laden" class="tr-load-btn px-1.5 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200 border border-cyan-500/40 text-[9px] font-mono font-bold">${pairHtml ? '📂 Laden' : '📂 Audio'}</button>
            <button data-vc="${tr.id}" title="Vocal-Cleanup &amp; Hall umschalten" class="tr-vc-btn px-1.5 py-0.5 rounded ${tr.vocalCleanup ? 'bg-amber-500/25 text-amber-200 border-amber-500/40' : 'bg-daw-surface text-slate-500 border-daw-border'} border text-[9px] font-mono font-bold">VC</button>
            ${pairHtml ? '' : `<button data-a2m="${tr.id}" title="Melodie aus dieser Spur in Piano Roll extrahieren" class="tr-a2m-btn px-1.5 py-0.5 rounded bg-purple-500/20 hover:bg-purple-500/35 text-purple-200 border border-purple-500/40 text-[9px] font-mono font-bold">→ MIDI</button>`}
          `;
        } else if (tr.type === 'mic') {
          const isThisRec = dawState.isRecordingMic && dawState.recordingMicTrackId === tr.id;
          quickActionHtml = `<button data-micrec="${tr.id}" class="tr-keep tr-mic-arm-btn px-1.5 py-0.5 rounded ${isThisRec ? 'bg-rose-500 text-white animate-pulse' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'} text-[9px] font-mono font-bold">● Rec${(tr.takes || []).length ? ' · ' + tr.takes.length : ''}</button>`;
        } else if (tr.type === 'midi') {
          const isActiveMidi = tr.id === dawState.activeMidiTrackId;
          quickActionHtml = `<select data-inst="${tr.id}" title="Instrument dieser Spur" aria-label="Instrument" style="touch-action:manipulation" class="tr-inst-select max-w-[88px] px-1 py-0.5 rounded bg-daw-surface text-purple-200 border border-daw-border text-[9px] font-mono font-bold">${instrumentOptionsHtml(tr)}</select><button data-selmidi="${tr.id}" class="tr-selmidi-btn px-1.5 py-0.5 rounded ${isActiveMidi ? 'bg-purple-500 text-white border-purple-300' : 'bg-purple-500/20 text-purple-200 border-purple-500/40'} border text-[9px] font-mono font-bold">${isActiveMidi ? 'Aktiv' : 'Piano Roll'}</button>`;
        }

        const headerDiv = document.createElement('div');
        headerDiv.className = tr.collapsed ? 'tr-head col-span-12 px-2.5 py-1.5 border-b border-daw-border bg-daw-panel/80 flex flex-col justify-between gap-1' : 'tr-head col-span-12 lg:col-span-4 xl:col-span-3 px-2.5 py-1.5 border-b lg:border-b-0 lg:border-r border-daw-border bg-daw-panel/80 flex flex-col justify-between gap-1';
        const fxOn = Array.isArray(tr.fx) ? tr.fx.filter(x => x.enabled).length : 0, durStr = ((tr.type === 'audio' || tr.type === 'stem' || tr.type === 'mic') && (dawState.buffers[tr.id] || (tr.clips || []).length)) ? formatTimeStr(Math.max(0, Array.isArray(tr.clips) ? ClipModel.end(tr) : dawState.buffers[tr.id].duration - dawState.startOffsetMs / 1000)) : '';
        const pm = window.SunPairs ? SunPairs.mode(tr) : '', meta = [durStr, pm === 'both' ? 'Audio + MIDI' : (pm === 'midi' || tr.type === 'midi') ? 'MIDI' : '', fxOn ? 'FX ' + fxOn : '', tr.collapsed ? 'eingeklappt' : ''].filter(Boolean).join(' · ');   // zweite Zeile der kompakten Ansicht
        headerDiv.innerHTML = `
          <div class="tr-l1 flex items-center justify-between gap-1.5">
            <div class="tr-id flex items-center gap-1.5 min-w-0">
              <span class="tr-num px-1.5 py-0.5 rounded font-mono text-[10px] font-extrabold text-slate-950 shrink-0" style="background:${tr.color}">${tr.num}</span>
              <span data-rename="${tr.id}" role="button" tabindex="0" class="tr-nm text-xs font-bold text-white truncate ${tr.mute ? 'line-through opacity-50' : ''}" title="${escapeText(tr.name)} – antippen zum Umbenennen">${escapeText(tr.name)}</span>
              ${durStr ? `<span class="tr-dur text-[9px] font-mono text-sky-300 shrink-0" title="Länge dieser Spur">${durStr}</span>` : ''}${meta ? `<small class="tr-meta">${meta}</small>` : ''}
            </div>
            <div class="tr-tools flex items-center gap-1 shrink-0">
              <span class="tr-badge text-[9px] font-mono px-1.5 py-0.2 rounded bg-daw-bg text-slate-400 border border-daw-border hidden sm:inline">${tr.badge}</span>
              <button data-collapse="${tr.id}" data-lbl="Kurve" title="Spur ein-/ausklappen" aria-expanded="${tr.collapsed ? 'false' : 'true'}" class="track-collapse-btn tr-collapse-btn px-1.5 py-0.5 rounded bg-daw-surface hover:bg-daw-elevated text-[10px] font-bold text-slate-300 border border-daw-border">${tr.collapsed ? '＋' : '－'}</button>
              <button type="button" data-fx="${escapeText(tr.id)}" title="FX-Rack öffnen" aria-label="FX-Rack öffnen" style="touch-action:manipulation" class="tr-fx-btn px-1.5 py-0.5 rounded bg-fuchsia-500/15 hover:bg-fuchsia-500/30 text-[9px] font-bold text-fuchsia-300 border border-fuchsia-500/40">FX ${fxOn}</button>
              <button type="button" data-clipedit="${tr.id}" data-lbl="Schneiden" title="Spur groß ansehen &amp; bearbeiten (Teilen, Zuschneiden, Verschieben …)" aria-label="Spur groß ansehen" style="touch-action:manipulation" class="tr-edit-btn px-1.5 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/30 text-[9px] font-bold text-amber-200 border border-amber-500/40">⤢</button>
              <button data-edit="${tr.editTab}" data-trackid="${tr.id}" class="tr-edit-btn px-1.5 py-0.5 rounded bg-daw-surface hover:bg-daw-elevated text-[9px] font-bold text-cyan-300 border border-daw-border">Edit</button>
              <button data-del="${tr.id}" data-lbl="Löschen" title="Spur löschen" class="tr-del-btn px-1.5 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500/30 text-[9px] font-bold text-rose-300 border border-rose-500/35">✕</button>
            </div>
          </div>

          <div class="tr-l2 flex items-center gap-1.5">
            <button data-mute="${tr.id}" class="tr-keep tr-mute-btn w-6 h-5 rounded text-[10px] font-bold border transition ${tr.mute ? 'bg-rose-500 text-white border-rose-400' : 'bg-daw-surface text-slate-400 border-daw-border hover:text-white'}">M</button>
            <button data-solo="${tr.id}" class="tr-keep tr-solo-btn w-6 h-5 rounded text-[10px] font-bold border transition ${tr.solo ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-daw-surface text-slate-400 border-daw-border hover:text-white'}">S</button>
            <button type="button" data-more="${tr.id}" id="tr-dbc-${tr.id}" aria-expanded="false" aria-label="Lautstärke und weitere Knöpfe" class="tr-keep tr-cbtn tr-db-btn">${dbVal}</button>
            <button type="button" data-more="${tr.id}" aria-expanded="false" aria-label="Alle Knöpfe dieser Spur" class="tr-keep tr-cbtn tr-more-btn"><span>▼</span></button>

            <div class="tr-volw flex-1 flex items-center gap-1" data-lbl="Lautstärke">
              <input data-vol="${tr.id}" type="range" min="0" max="1.25" step="0.01" value="${tr.vol}" class="tr-vol-slider flex-1 daw-slider" />
              <span id="tr-db-${tr.id}" class="font-mono text-[9px] text-slate-400 w-9 text-right">${dbVal}dB</span>
            </div>

            <div class="tr-panw hidden sm:flex items-center gap-1 w-16" data-lbl="Panorama">
              <input data-pan="${tr.id}" type="range" min="-1" max="1" step="0.05" value="${tr.pan}" class="tr-pan-slider w-10 daw-slider" title="Pan L/R" />
              <span id="tr-pan-${tr.id}" class="font-mono text-[9px] text-slate-400 w-5">${panStr}</span>
            </div>

            ${pairHtml}
            ${quickActionHtml}
          </div>
        `;

        const laneDiv = document.createElement('div');
        laneDiv.className = `tr-lane col-span-12 lg:col-span-8 xl:col-span-9 relative h-14 bg-daw-bg/90 overflow-hidden flex items-stretch ${tr.collapsed ? 'track-is-collapsed' : ''}`;

        const clipsOverlay = document.createElement('div');
        clipsOverlay.className = 'absolute inset-0 flex items-stretch z-10 pointer-events-none';
        dawState.sections.forEach((sec, sIdx) => {
          const pct = ((sec.bars + (sIdx === dawState.sections.length - 1 ? (totalBars - audioEngine.getSectionBarsSum()) : 0)) / totalBars) * 100;
          const isClipOn = tr.sectionClips[sec.id] !== false;
          const clipBox = document.createElement('div');
          clipBox.style.width = `${pct}%`;
          clipBox.className = `border-r border-daw-border/60 relative transition ${isClipOn ? 'bg-transparent' : 'bg-black/65'}`;

          /* Schalter je Songteil: nur wo Platz ist (sonst im Fenster „Songaufbau“); aus = abgedunkelt mit „AUS“ */
          if (pct / 100 * (container.clientWidth || 360) >= 30) {
            const togglePill = document.createElement('button');
            togglePill.type = 'button'; togglePill.title = `Spur in „${sec.name}“ an/ausschalten`; togglePill.setAttribute('aria-pressed', String(isClipOn));
            togglePill.className = 'sa-pill' + (isClipOn ? '' : ' off'); togglePill.textContent = isClipOn ? '' : 'AUS'; togglePill.setAttribute('aria-label', `${tr.name} in ${sec.name}: ${isClipOn ? 'an' : 'aus'}`);
            togglePill.addEventListener('click', (e) => {
              e.stopPropagation();
              if (window.__dawPushUndo) window.__dawPushUndo();
              tr.sectionClips[sec.id] = !isClipOn; const mate = window.SunPairs && SunPairs.partner(tr); if (mate && mate.sectionClips) mate.sectionClips[sec.id] = !isClipOn;
              renderMultiTrackLanes();
            });
            clipBox.appendChild(togglePill);
          }
          clipsOverlay.appendChild(clipBox);
        });

        const canvas = document.createElement('canvas');
        canvas.dataset.trackId = tr.id;
        canvas.className = 'track-lane-canvas w-full h-full block cursor-crosshair';
        canvas.addEventListener('click', (e) => {
          const rect = canvas.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          const totalSec = totalBars * 4 * (60 / dawState.bpm);
          audioEngine.seek(ratio * totalSec);
        });

        laneDiv.appendChild(canvas);
        laneDiv.appendChild(clipsOverlay);

        row.appendChild(headerDiv);
        row.appendChild(laneDiv);
        container.appendChild(row);
      });
      if (window.SunRows) SunRows.mark(); if (keepScroll) container.scrollTop = keepScroll;

      /* Name antippen → umbenennen */
      container.querySelectorAll('[data-rename]').forEach(el => {
        const start = () => {
          const tr = dawState.tracks.find(t => t.id === el.dataset.rename); if (!tr) return;
          const inp = document.createElement('input'); inp.type = 'text'; inp.value = tr.name; inp.maxLength = 48; inp.className = 'tr-name-in'; inp.setAttribute('aria-label', 'Spurname');
          let done = false; const end = ok => { if (done) return; done = true; const v = inp.value.trim(); if (ok && v && v !== tr.name) { if (window.__dawPushUndo) window.__dawPushUndo(); SunNames.rename(tr, v); const m = window.SunPairs && SunPairs.partner(tr); if (m) { m.name = tr.name; m.named = true; } renderVerticalMixer(); updateAudioToMidiDropdown(); } renderMultiTrackLanes(); };
          inp.addEventListener('blur', () => end(true)); inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); end(true); } else if (e.key === 'Escape') { e.preventDefault(); end(false); } });
          el.replaceWith(inp); inp.focus(); inp.select();
        };
        el.addEventListener('click', start); el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); start(); } });
      });

      document.querySelectorAll('.tr-collapse-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const tr = dawState.tracks.find(t => t.id === btn.dataset.collapse);
          if (!tr) return;
          tr.collapsed = !tr.collapsed;
          renderMultiTrackLanes();
        });
      });

      document.querySelectorAll('.tr-mute-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const tr = dawState.tracks.find(t => t.id === btn.dataset.mute);
          if (tr) {
            tr.mute = !tr.mute;
            audioEngine.syncAudioParams();
            renderMultiTrackLanes();
            renderVerticalMixer();
          }
        });
      });

      document.querySelectorAll('.tr-solo-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const tr = dawState.tracks.find(t => t.id === btn.dataset.solo);
          if (tr) {
            tr.solo = !tr.solo;
            audioEngine.syncAudioParams();
            renderMultiTrackLanes();
            renderVerticalMixer();
          }
        });
      });

      document.querySelectorAll('.tr-vol-slider').forEach(sl => {
        sl.addEventListener('input', () => {
          const tr = dawState.tracks.find(t => t.id === sl.dataset.vol);
          if (tr) {
            tr.vol = parseFloat(sl.value);
            const db = tr.vol <= 0.001 ? '-∞' : (20 * Math.log10(tr.vol)).toFixed(1);
            const lbl = document.getElementById(`tr-db-${tr.id}`);
            if (lbl) lbl.textContent = `${db}dB`; const chip = document.getElementById(`tr-dbc-${tr.id}`); if (chip) chip.textContent = db;
            audioEngine.syncAudioParams();
          }
        });
      });

      document.querySelectorAll('.tr-pan-slider').forEach(sl => {
        sl.addEventListener('input', () => {
          const tr = dawState.tracks.find(t => t.id === sl.dataset.pan);
          if (tr) {
            tr.pan = parseFloat(sl.value);
            const pStr = tr.pan === 0 ? 'C' : (tr.pan < 0 ? `L${Math.abs(Math.round(tr.pan * 100))}` : `R${Math.round(tr.pan * 100)}`);
            const lbl = document.getElementById(`tr-pan-${tr.id}`);
            if (lbl) lbl.textContent = pStr;
            audioEngine.syncAudioParams();
          }
        });
      });

      document.querySelectorAll('.tr-vc-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const tr = dawState.tracks.find(t => t.id === btn.dataset.vc);
          if (tr) {
            tr.vocalCleanup = !tr.vocalCleanup;
            tr.lowCut = tr.vocalCleanup;
            audioEngine.syncAudioParams();
            renderMultiTrackLanes();
            toast(`Vocal-Cleanup für „${tr.name}“: ${tr.vocalCleanup ? 'AN' : 'AUS'}`, 'info');
          }
        });
      });

      document.querySelectorAll('.tr-load-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          dawState.pendingAudioTargetTrackId = btn.dataset.loadaudio;
          document.getElementById('single-track-audio-input').click();
        });
      });

      document.querySelectorAll('.tr-a2m-btn').forEach(btn => {
        btn.addEventListener('click', () => extractMidiFromStem(btn.dataset.a2m));
      });

      document.querySelectorAll('.tr-selmidi-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          selectMidiTrackForEditor(btn.dataset.selmidi);
          switchBottomTab('midi');
        });
      });

      // FX-Buttons: zentral über installFxButtonDelegation() behandelt (kein Einzel-Listener mehr nötig).

      document.querySelectorAll('.tr-edit-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const tr = dawState.tracks.find(t => t.id === btn.dataset.trackid);
          if (tr && tr.type === 'midi') selectMidiTrackForEditor(tr.id);
          switchBottomTab(btn.dataset.edit);
        });
      });

      document.querySelectorAll('.tr-del-btn').forEach(btn => {
        let armDel = null;
        btn.addEventListener('click', () => {
          if (armDel) {
            clearTimeout(armDel);
            armDel = null;
            deleteTrack(btn.dataset.del);
            return;
          }
          btn.textContent = 'Löschen?';
          btn.removeAttribute('data-lbl');
          armDel = setTimeout(() => {
            armDel = null;
            btn.textContent = '✕'; btn.dataset.lbl = 'Löschen';
          }, 2800);
        });
      });

      document.querySelectorAll('.tr-mic-arm-btn').forEach(btn => {
        btn.addEventListener('click', () => audioEngine.toggleMicRecording(btn.dataset.micrec));
      });

      renderAllTrackCanvases();
      updateClockLCD();
    }

    /* ---- Zwischenspeicher der Spurbilder ---- */
    const laneCache = new WeakMap(), bufIds = new WeakMap(); let bufNo = 0;
    const bufId = b => { if (!b) return 0; if (!bufIds.has(b)) bufIds.set(b, ++bufNo); return bufIds.get(b) + ':' + b.length; };
    function laneSig(tr) {
      if (tr.type === 'midi') { const N = SunMidi.notesOf(tr); let q = 0; for (let i = 0; i < N.length; i++) q = (q * 31 + N[i].pitch * 7 + Math.round(N[i].start * 100) * 13 + Math.round(N[i].dur * 100)) | 0; return N.length + ',' + q + ',' + (tr.midiLen || 0); }
      if (tr.type === 'kick' || tr.type === 'bass' || tr.type === 'fx') return SunDrums.sig();
      return bufId(dawState.buffers[tr.id]) + (Array.isArray(tr.clips) ? JSON.stringify(tr.clips) + tr.clips.map(c => bufId(dawState.buffers[c.src || tr.id])).join() : '') + (dawState.isRecordingMic ? Math.floor(performance.now() / 300) : '');
    }
    function drawLaneStatic(ctx, tr, w, h, totalBars, totalSec, trimSec) {

      const barPx = w / totalBars;
      const gridStride = barPx >= 6 ? 1 : (barPx * 4 >= 6 ? 4 : 16);
      for (let b = gridStride; b < totalBars; b += gridStride) {
        const x = (b / totalBars) * w;
        ctx.strokeStyle = b % 4 === 0 ? 'rgba(148,163,184,0.22)' : 'rgba(148,163,184,0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      ctx.globalAlpha = tr.mute ? 0.25 : 0.9;
      ctx.fillStyle = tr.color;

      if (Array.isArray(tr.clips) && (tr.type === 'audio' || tr.type === 'stem' || tr.type === 'mic')) {
        ClipModel.drawLane(ctx, tr, w, h, totalSec);
      } else if (tr.type === 'audio' || tr.type === 'stem' || tr.type === 'mic') {
        const buf = dawState.buffers[tr.id];
        if (buf && buf.__parked) {
          const pk = ClipModel.peaks(buf), spb = buf.sampleRate / 256, st0 = trimSec * spb, vb = totalSec * spb, mid = h / 2;
          for (let x = 0; x < w; x++) { const b0 = Math.floor(st0 + x * vb / w), b1 = Math.max(b0 + 1, Math.floor(st0 + (x + 1) * vb / w)); let m = 0; for (let b = Math.max(0, b0); b < b1 && b < pk.length; b++) if (pk[b] > m) m = pk[b]; const bh = Math.max(1.5, m * h * 0.85); ctx.fillRect(x, mid - bh / 2, 1.5, bh); }
        } else if (buf) {
          const data = buf.getChannelData(0);
          const startSamp = Math.floor(trimSec * buf.sampleRate);
          const viewSamps = Math.floor(totalSec * buf.sampleRate);
          const spp = Math.max(1, Math.floor(viewSamps / w));
          const midY = h / 2;

          for (let x = 0; x < w; x++) {
            const idx = startSamp + x * spp;
            if (idx >= data.length) break;
            let pk = 0;
            const step = Math.max(1, Math.floor(spp / 6));
            for (let j = 0; j < spp && idx + j < data.length; j += step) {
              const v = Math.abs(data[idx + j]);
              if (v > pk) pk = v;
            }
            const bh = Math.max(1.5, pk * h * 0.85);
            ctx.fillRect(x, midY - bh / 2, 1.5, bh);
          }
        } else {
          ctx.fillStyle = 'rgba(148,163,184,0.45)';
          ctx.font = '10px JetBrains Mono, monospace';
          ctx.fillText(tr.type === 'mic' ? 'Bereit für Mikrofon-Aufnahme (● Rec)...' : 'Leere Audio-Spur – tippe „📂 Audio“ zum Laden', 10, h / 2 + 3);
        }
      } else if (tr.type === 'midi') {
        const notes = SunMidi.notesOf(tr), full = SunMidi.isFull(tr);
        const totalSteps = totalBars * 16;
        const stepW = w / totalSteps;
        let lo = 36, hi = 72; if (full && notes.length) { lo = 127; hi = 0; notes.forEach(n => { if (n.pitch < lo) lo = n.pitch; if (n.pitch > hi) hi = n.pitch; }); if (hi - lo < 12) hi = lo + 12; }
        const seen = new Set();   // gleiche Rechtecke nur einmal zeichnen (alte, gefaltete Spuren)
        const list = full ? notes : notes.filter(n => { const q = n.start + '|' + n.pitch + '|' + n.dur; if (seen.has(q)) return false; seen.add(q); return true; });
        for (let s = 0; s < totalSteps; s += full ? totalSteps : 32) {
          list.forEach(n => {
            const x = (s + n.start) * stepW;
            const nw = Math.max(full ? 1.2 : 2, n.dur * stepW - (full ? 0 : 1));
            ctx.fillRect(x, h - 6 - (n.pitch - lo) / (hi - lo) * (h - 12), nw, 3.5);
          });
        }
      } else if (tr.type === 'kick' || tr.type === 'bass' || tr.type === 'fx') {
        const totalSteps = totalBars * 16;
        const stepW = w / totalSteps;
        for (let b = 0; b < totalBars; b++) {
          const P = SunDrums.at(b, true), pattern = P[tr.type], full = tr.type === 'kick' ? h * 0.65 : h * 0.5;
          for (let i = 0; i < 16; i++) {
            const x = (b * 16 + i) * stepW, bw = Math.max(2, stepW - 1);
            if (pattern[i]) { const bh = full * Math.min(1.2, 0.35 + 0.65 * pattern[i]); ctx.fillRect(x, h - bh - 4, bw, bh); }
            if (tr.type === 'kick') { if (P.clap[i]) ctx.fillRect(x, 3, bw, 5); else if (P.hat[i]) ctx.fillRect(x, 3, bw, 2); }   /* Clap und Hi-Hat als Marken am oberen Rand */
          }
        }
      }

    }

    function renderAllTrackCanvases() {
      const totalBars = audioEngine.getTotalArrangementBars();
      const totalSec = totalBars * 4 * (60 / dawState.bpm);
      const trimSec = dawState.startOffsetMs / 1000;
      const playRatio = totalSec > 0 ? ((dawState.playheadSec % totalSec) / totalSec) : 0;

      const lanesEl = document.getElementById('multitrack-lanes'), box = dawState.isPlaying && lanesEl ? lanesEl.getBoundingClientRect() : null;
      document.querySelectorAll('.track-lane-canvas').forEach(canvas => {
        const trId = canvas.dataset.trackId;
        const tr = dawState.tracks.find(t => t.id === trId);
        if (!tr) return;

        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const w = Math.max(100, Math.floor(rect.width));
        const h = Math.max(40, Math.floor(rect.height));

        if (box && (rect.bottom < box.top - 60 || rect.top > box.bottom + 60)) return;   // aus dem Bild gescrollt
        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
          canvas.width = w * dpr;
          canvas.height = h * dpr; canvas.__bg = '';
        }

        /* Raster und Wellenform/Noten ändern sich beim Abspielen nicht: einmal zeichnen, danach nur das fertige Bild und den Strich */
        const sig = [w, h, dpr, totalBars, dawState.bpm, trimSec, tr.color, !!tr.mute, laneSig(tr)].join('|');
        let bg = laneCache.get(canvas);
        if (!bg || bg.sig !== sig) {
          bg = { sig, c: (bg && bg.c) || document.createElement('canvas') }; bg.c.width = w * dpr; bg.c.height = h * dpr;
          const g = bg.c.getContext('2d'); g.scale(dpr, dpr); drawLaneStatic(g, tr, w, h, totalBars, totalSec, trimSec); laneCache.set(canvas, bg);
        }
        if (canvas.__bg !== bg.sig) { canvas.__bg = bg.sig; const ctx = canvas.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(bg.c, 0, 0); }
        /* Der Positionsstrich ist ein eigenes Element: beim Abspielen wird nur er verschoben, das Spurbild muss nicht neu übertragen werden */
        let ph = canvas.__ph; if (!ph || !ph.isConnected) { ph = canvas.__ph = document.createElement('i'); ph.className = 'lane-ph'; canvas.parentElement.appendChild(ph); }
        const px = (playRatio * w).toFixed(1); if (ph.__x !== px) { ph.__x = px; ph.style.transform = `translateX(${px}px)`; }
      });
    }
