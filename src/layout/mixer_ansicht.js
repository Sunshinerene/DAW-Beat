    /**
     * ============================================================================
     * TAB 4: VERTICAL CHANNEL MIXER RENDERER
     * ============================================================================
     */
    function renderVerticalMixer() {
      const container = document.getElementById('vertical-mixer-strips');
      container.innerHTML = '';

      const dbOf = v => v <= 0.001 ? '-∞' : (20 * Math.log10(v)).toFixed(1);
      const panOf = p => Math.abs(p) < 0.025 ? 'C' : (p < 0 ? 'L' : 'R') + Math.abs(Math.round(p * 100));
      dawState.tracks.forEach(tr => {
        if (tr.pairOff) return;
        const strip = document.createElement('div'), pm = window.SunPairs ? SunPairs.mode(tr) : '';
        strip.className = 'vmix-strip w-20 bg-daw-surface rounded-xl border border-daw-border p-2 flex flex-col items-center justify-between gap-1.5';
        strip.style.setProperty('--c', tr.color);
        strip.innerHTML = `
          <div class="w-full text-center">
            <div class="text-[10px] font-mono font-extrabold px-1 rounded text-slate-950 mb-0.5" style="background:${tr.color}">${tr.num}${pm ? (tr.type === 'midi' ? ' MIDI' : ' Audio') : ''}</div>
            <div class="vmix-name" title="${escapeText(tr.name)}">${escapeText(tr.name)}</div>
          </div>

          <!-- Pegel + Fader (Regler liegt gedreht in einer festen Fläche; Strich = 0 dB) -->
          <div class="flex items-center justify-center gap-2 my-1">
            <div class="vmix-m"><div id="vmix-meter-${tr.id}" class="w-full h-0 transition-all duration-75" style="background:${tr.color}"></div></div>
            <div class="vmix-f"><input data-vmixvol="${tr.id}" type="range" min="0" max="1.25" step="0.01" value="${tr.vol}" class="vmix-fader" aria-label="Lautstärke ${escapeText(tr.name)}" aria-orientation="vertical" style="--v:${(tr.vol / 1.25 * 100).toFixed(1)}%" /></div>
          </div>

          <div id="vmix-db-${tr.id}" class="font-mono text-[10px] text-slate-300">${dbOf(tr.vol)} dB</div>
          <div class="vmix-p"><input data-vmixpan="${tr.id}" type="range" min="-1" max="1" step="0.05" value="${tr.pan || 0}" class="vmix-pan" aria-label="Panorama ${escapeText(tr.name)}" title="Links/Rechts – doppelt tippen: Mitte" /><span id="vmix-pan-${tr.id}">${panOf(tr.pan || 0)}</span></div>

          <div class="flex items-center gap-1 w-full">
            <button data-vmixmute="${tr.id}" aria-pressed="${!!tr.mute}" class="vmix-mute flex-1 py-0.5 rounded text-[9px] font-bold border ${tr.mute ? 'bg-rose-500 text-white border-rose-400' : 'bg-daw-bg text-slate-400 border-daw-border'}">M</button>
            <button data-vmixsolo="${tr.id}" aria-pressed="${!!tr.solo}" class="vmix-solo flex-1 py-0.5 rounded text-[9px] font-bold border ${tr.solo ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-daw-bg text-slate-400 border-daw-border'}">S</button>
          </div>
        `;
        container.appendChild(strip);
      });

      /* Lautstärke und Panorama: nur die Anzeigen nachführen statt alle Spuren neu zu zeichnen */
      const twice = (el, fn) => { let last = 0, lx = 0, ly = 0; el.addEventListener('pointerdown', e => { const n = performance.now(); if (n - last < 340 && Math.hypot(e.clientX - lx, e.clientY - ly) < 26) { setTimeout(fn, 0); n0(); } else { last = n; lx = e.clientX; ly = e.clientY; } }); const n0 = () => { last = 0; }; };
      const lane = (sel, id, v, lbl, txt) => { const q = document.querySelector(`[data-${sel}="${id}"]`); if (q) q.value = v; const l = document.getElementById(lbl + id); if (l) l.textContent = txt; };
      container.querySelectorAll('.vmix-fader').forEach(f => {
        const set = () => {
          const tr = dawState.tracks.find(t => t.id === f.dataset.vmixvol); if (!tr) return;
          tr.vol = parseFloat(f.value); f.style.setProperty('--v', (tr.vol / 1.25 * 100).toFixed(1) + '%');
          document.getElementById(`vmix-db-${tr.id}`).textContent = `${dbOf(tr.vol)} dB`;
          lane('vol', tr.id, tr.vol, 'tr-db-', dbOf(tr.vol) + 'dB'); audioEngine.syncAudioParams();
        };
        f.addEventListener('input', set); twice(f, () => { f.value = 1; set(); });
      });
      container.querySelectorAll('.vmix-pan').forEach(p => {
        const set = () => {
          const tr = dawState.tracks.find(t => t.id === p.dataset.vmixpan); if (!tr) return;
          tr.pan = parseFloat(p.value); if (Math.abs(tr.pan) < 0.025) tr.pan = 0;
          document.getElementById(`vmix-pan-${tr.id}`).textContent = panOf(tr.pan); lane('pan', tr.id, tr.pan, 'tr-pan-', panOf(tr.pan)); audioEngine.syncAudioParams();
        };
        p.addEventListener('input', set); twice(p, () => { p.value = 0; set(); });
      });

      document.querySelectorAll('.vmix-mute').forEach(b => {
        b.addEventListener('click', () => {
          const tr = dawState.tracks.find(t => t.id === b.dataset.vmixmute);
          if (tr) {
            tr.mute = !tr.mute;
            audioEngine.syncAudioParams();
            renderVerticalMixer();
            renderMultiTrackLanes();
          }
        });
      });

      document.querySelectorAll('.vmix-solo').forEach(b => {
        b.addEventListener('click', () => {
          const tr = dawState.tracks.find(t => t.id === b.dataset.vmixsolo);
          if (tr) {
            tr.solo = !tr.solo;
            audioEngine.syncAudioParams();
            renderVerticalMixer();
            renderMultiTrackLanes();
          }
        });
      });
    }

    function updateAudioToMidiDropdown() {
      const sel = document.getElementById('select-a2m-source');
      if (!sel) return;
      sel.innerHTML = '';
      const audioTracks = dawState.tracks.filter(t => t.type === 'audio' || t.type === 'stem' || t.type === 'mic');
      if (audioTracks.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = 'Keine Audio-Spur vorhanden';
        sel.appendChild(opt);
        return;
      }
      audioTracks.forEach(tr => {
        const opt = document.createElement('option');
        opt.value = tr.id;
        opt.textContent = `${tr.num} | ${tr.name}`;
        sel.appendChild(opt);
      });
    }
