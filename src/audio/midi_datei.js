    /**
     * ============================================================================
     * BINARY STANDARD MIDI FILE (.MID) EXPORTER & IMPORTER
     * ============================================================================
     */
    function blobToBase64(blob) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const res = reader.result || '';
          const commaIdx = res.indexOf(',');
          resolve(commaIdx !== -1 ? res.slice(commaIdx + 1) : res);
        };
        reader.onerror = () => reject(reader.error || new Error('Base64-Konvertierung fehlgeschlagen'));
        reader.readAsDataURL(blob);
      });
    }

    async function saveOrShareBlob(blob, filename) {
      const cap = window.Capacitor;
      const isNative = Boolean(cap && ((typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) || cap.Plugins?.Filesystem));

      // Android-App: über die App-Hülle nach Download/SunshineDAW (ein Browser-Download würde dort stumm verworfen)
      if (window.SunSave && SunSave.can()) { await SunSave.blob(blob, filename); return 'saved-downloads'; }

      if (isNative && cap.Plugins?.Filesystem) {
        const base64Data = await blobToBase64(blob);
        const Filesystem = cap.Plugins.Filesystem;
        const Share = cap.Plugins.Share;

        if (Share && typeof Share.share === 'function') {
          const written = await Filesystem.writeFile({
            path: filename,
            data: base64Data,
            directory: 'CACHE'
          });
          try {
            await Share.share({
              title: filename,
              url: written.uri,
              dialogTitle: 'DAW-Export speichern oder teilen'
            });
            return 'shared';
          } catch (shareErr) {
            const msg = String(shareErr?.message || shareErr || '').toLowerCase();
            if (msg.includes('cancel') || msg.includes('abort')) return 'cancelled';
          }
        }

        await Filesystem.writeFile({
          path: `SunshineDAW/${filename}`,
          data: base64Data,
          directory: 'DOCUMENTS',
          recursive: true
        });
        return 'saved-documents';
      }
      if (window.SunSave && SunSave.native()) throw new Error('Diese App-Version kann noch keine Dateien speichern. Bitte die neue App-Version (APK) installieren: Optionen → Updates & Datensicherung.');

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      return 'downloaded';
    }

    async function exportMidiFile() {
      try {
        const ticksPerBeat = 480;
        const ticksPer16th = ticksPerBeat / 4;
        const events = [];
        const microSecPerBeat = Math.round(60000000 / dawState.bpm);
        events.push({
          tick: 0,
          bytes: [0xFF, 0x51, 0x03, (microSecPerBeat >> 16) & 0xFF, (microSecPerBeat >> 8) & 0xFF, microSecPerBeat & 0xFF]
        });

        const full = SunMidi.isFull(SunMidi.active()); if (full) SunMidi.sync();
        dawState.midiNotes.forEach(n => {
          if (n.start < 0) return;
          const startTick = Math.round(n.start * ticksPer16th);
          const endTick = Math.round((n.start + n.dur) * ticksPer16th);
          const vel = Math.max(1, Math.min(127, (!full && dawState.stepVelocities[n.start]) || n.vel || 105));
          events.push({ tick: startTick, bytes: [0x90, n.pitch & 0x7F, vel] });
          events.push({ tick: endTick,   bytes: [0x80, n.pitch & 0x7F, 0x00] });
        });

        events.sort((a, b) => a.tick - b.tick);

        function writeVarLen(val) {
          let buffer = val & 0x7F;
          const out = [];
          while ((val >>= 7)) {
            buffer <<= 8;
            buffer |= ((val & 0x7F) | 0x80);
          }
          while (true) {
            out.push(buffer & 0xFF);
            if (buffer & 0x80) buffer >>= 8;
            else break;
          }
          return out;
        }

        const trackBytes = [];
        let lastTick = 0;
        events.forEach(ev => {
          const delta = Math.max(0, ev.tick - lastTick);
          lastTick = ev.tick;
          trackBytes.push(...writeVarLen(delta), ...ev.bytes);
        });
        trackBytes.push(0x00, 0xFF, 0x2F, 0x00);

        const header = [
          0x4D, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01,
          (ticksPerBeat >> 8) & 0xFF, ticksPerBeat & 0xFF
        ];
        const trkLen = trackBytes.length;
        const trkHeader = [
          0x4D, 0x54, 0x72, 0x6B,
          (trkLen >> 24) & 0xFF, (trkLen >> 16) & 0xFF, (trkLen >> 8) & 0xFF, trkLen & 0xFF
        ];

        const fullFile = new Uint8Array([...header, ...trkHeader, ...trackBytes]);
        const blob = new Blob([fullFile], { type: 'audio/midi' });
        const filename = `Sunshine-R_Stem_DAW_MIDI_${dawState.bpm}BPM.mid`;
        const status = await saveOrShareBlob(blob, filename);

        if (SunSave.where(status, filename)) {
          toast(SunSave.where(status, filename), 'success');
        } else if (status !== 'cancelled') {
          toast('Standard MIDI Datei (.mid) exportiert!', 'success');
        }
      } catch (err) {
        console.error(err);
        toast('Fehler beim MIDI-Export' + (err && err.message ? ': ' + err.message : '.'), 'error');
      }
    }

    /* Liest eine MIDI-Datei in die aktive MIDI-Spur: ganze Songs in voller Länge, bis zwei Takte als Muster in Schleife */
    function importMidiArrayBuffer(arrayBuffer) {
      const p = SunMidi.parse(arrayBuffer);
      if (!p.notes.length) { toast('Keine Noten in der MIDI-Datei gefunden.', 'warn'); return; }
      if (p.bpm) { dawState.bpm = Math.max(60, Math.min(180, Math.round(p.bpm))); document.getElementById('input-bpm').value = dawState.bpm; }
      const tr = getActiveMidiTrack() || createTrack('midi', 'MIDI'); dawState.activeMidiTrackId = tr.id;
      const n = SunMidi.fill(tr, p);
      switchBottomTab('midi');
      drawPianoRoll();
      drawVelocityLane();
      renderMultiTrackLanes();
      toast(SunMidi.isFull(tr) ? `${n} MIDI-Noten über ${Math.round(tr.midiLen / 16)} Takte importiert.` : `${n} MIDI-Noten aus .mid importiert!`, 'success');
    }
