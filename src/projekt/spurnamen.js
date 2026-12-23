/* ===== Sunshine@R · Spurnamen =====
   Suno nennt Stems „Songtitel (Drums).wav“. Früher schnitt der Import nach 28 Zeichen ab – übrig blieb überall der Songtitel, das Instrument fehlte.
   Jetzt steht das Instrument im Namen. Alte Projekte werden beim Öffnen genauso bereinigt (der alte Name bleibt in tr.nameFull erhalten). */
(function () {
  'use strict';
  const MAX = 48;
  /* Reihenfolge = Vorrang beim Ergänzen abgeschnittener Namen („Backing V“ → „Backing Vocals“) */
  const STEMS = ['Backing Vocals', 'Lead Vocals', 'Background Vocals', 'Vocals', 'Vocal', 'Drums', 'Drum Kit', 'Percussion', 'Bass', 'Electric Guitar', 'Acoustic Guitar', 'Guitar', 'Keyboard', 'Keys', 'Piano', 'Organ', 'Strings', 'Synthesizer', 'Synth', 'Pads', 'Pad', 'Lead', 'Brass', 'Woodwinds', 'Winds', 'Saxophone', 'Choir', 'FX', 'SFX', 'Sound Effects', 'Effects', 'Other', 'Instrumental', 'Kick', 'Snare', 'Hi-Hat', 'Cymbals', 'Violin', 'Cello', 'Flute', 'Trumpet', 'Harp', 'Accordion', 'Bells', 'Beat', 'Music', 'Melody', 'Samples', 'Gesang', 'Stimme', 'Chor', 'Schlagzeug', 'Gitarre', 'Klavier', 'Streicher', 'Bläser', 'Effekte', 'Melodie'];
  const LOW = STEMS.map(s => s.toLowerCase());
  const base = n => String(n || '').replace(/\.(wav|mp3|ogg|opus|flac|m4a|aac|mid|midi)$/i, '').trim();
  const bare = p => String(p || '').toLowerCase().replace(/[\s_-]*\d{1,2}$/, '').replace(/_/g, ' ').trim();
  const isStem = p => LOW.indexOf(bare(p)) >= 0;
  const nice = p => { p = String(p || '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim(); return p === p.toLowerCase() ? p.charAt(0).toUpperCase() + p.slice(1) : p; };
  const complete = p => { const q = String(p || '').toLowerCase().trim(); if (q.length < 2) return ''; const i = LOW.findIndex(s => s.indexOf(q) === 0); return i >= 0 ? STEMS[i] : ''; };
  /* „Titel (Teil)“ → { song, part }; „Titel (Tei“ (abgeschnitten) → ergänzt, sonst null */
  function split(n) {
    n = base(n); let m = /^(.*?)\s*[([]([^()[\]]{1,40})[)\]][\s_-]*(\d{0,2})$/.exec(n);
    if (m && m[1]) return { song: m[1].trim(), part: m[2].trim() + (m[3] ? ' ' + m[3] : ''), cut: false };
    m = /^(.*?\S)\s*[([]([^()[\]]{0,40})$/.exec(n); if (m) { const c = complete(m[2]); if (c) return { song: m[1].trim(), part: c, cut: true }; }
    return null;
  }
  const SEP = /[\s_\-–·.]/;
  /* gemeinsamer Anfang (bis zur letzten Trennstelle) */
  function common(list) {
    let k = 0; const a = list[0]; while (k < a.length && list.every(x => x[k] === a[k])) k++;
    while (k > 0 && !SEP.test(a[k - 1])) k--; return k;
  }
  /* mehrere Dateien auf einmal → kurze Namen (gleiche Reihenfolge) */
  function fromFiles(names) {
    const b = names.map(base), sp = b.map(split), songs = {};
    sp.forEach(s => { if (s) { const k = s.song.toLowerCase(); (songs[k] = songs[k] || new Set()).add(s.part.toLowerCase()); } });
    const out = b.map((n, i) => { const s = sp[i]; return s && (isStem(s.part) || songs[s.song.toLowerCase()].size > 1) ? nice(s.part) : ''; });
    const rest = b.map((n, i) => i).filter(i => !out[i]), uniq = [...new Set(rest.map(i => b[i]))];
    if (uniq.length > 1) {   /* „Song - Drums“, „Song_Bass“ … */
      const k = common(uniq), tail = n => n.slice(k).replace(/^[\s_\-–·.]+/, '');
      if (k >= 3 && uniq.filter(n => isStem(tail(n))).length * 2 >= uniq.length && uniq.every(n => /[a-zäöü]{2}/i.test(tail(n)))) rest.forEach(i => { out[i] = nice(tail(b[i])); });
    }
    return b.map((n, i) => { let r = out[i]; if (!r) { const m = /^\d{1,2}[\s._-]+(.+)$/.exec(n); r = m && isStem(m[1]) ? nice(m[1]) : isStem(n) ? nice(n) : n; } return (r || 'Spur').slice(0, MAX); });
  }
  const one = n => fromFiles([n])[0];
  /* alte Projekte: abgeschnittene Namen bereinigen; wenn die Original-Datei noch bekannt ist, zählt deren Name */
  function repair(tracks, srcName) {
    const list = (tracks || []).filter(t => t && t.name && !t.nameFull && !t.named); if (list.length < 2) return 0;
    const full = list.map(t => { let f = ''; try { f = base(srcName ? srcName(t) : ''); } catch (_) {} return f && f.indexOf(t.name) === 0 && f.length > t.name.length ? f : t.name; });
    const sp = full.map(split), key = s => s.song.toLowerCase().slice(0, 14), cnt = {}; sp.forEach(s => { if (s) cnt[key(s)] = (cnt[key(s)] || 0) + 1; });
    let n = 0; list.forEach((t, i) => { const s = sp[i]; if (!s || !isStem(s.part) || cnt[key(s)] < 2) return; t.nameFull = t.name; t.name = nice(s.part).slice(0, MAX); n++; });
    return n;
  }
  function rename(tr, name) { name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, MAX); if (!tr || !name || name === tr.name) return false; tr.name = name; tr.named = true; return true; }
  window.SunNames = { base, split, isStem, complete, fromFiles, one, repair, rename, MAX };
})();
