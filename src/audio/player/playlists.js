/* ===== Sunshine@R · Playlists speichern & teilen (Labor-Idee „playlists“) =====
   Unter „Playlists“ (Listenkopf des Players) speicherst du die aktuelle Titelfolge unter einem Namen, lädst sie wieder und teilst sie als kurzen Code.
   Gespeichert werden nur die Dateinamen (ohne Endung) – die Musik selbst bleibt auf dem jeweiligen Gerät. Beim Laden werden die Titel in deiner
   Liste gesucht und in die gespeicherte Reihenfolge gebracht; fehlende Titel werden gemeldet. Aus = genau wie ohne Labor (kein Knopf; Playlists bleiben liegen). */
(function () {
  'use strict';
  const KEY = 'sunshine.player.playlists', MAXL = 20, MAXT = 300;
  const st = { on: false, tick: null, list: SunStore.json(KEY, []), keep: false };
  if (!Array.isArray(st.list)) st.list = [];
  const esc = SunUtil.esc, say = SunUtil.say;
  const rc = () => document.getElementById('pl-rc');
  const save = () => SunStore.save(KEY, st.list);
  const clean = n => String(n == null ? '' : n).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 28);
  const norm = k => String(k || '').split(/[\\/]/).pop().replace(/\.[a-z0-9]{2,5}$/i, '').trim().toLowerCase().slice(0, 120);
  const uid = () => 'l' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
  const plural = n => n + (n === 1 ? ' Titel' : ' Titel');

  /* ---------- Code (deflate-raw, wo möglich) ---------- */
  const b64u = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = t => { let b = t.replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  const pipe = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
  async function encode(p, opt) {
    const raw = new TextEncoder().encode(JSON.stringify({ n: clean(p.n) || 'Playlist', k: (p.k || []).slice(0, MAXT) }));
    if (!(opt && opt.raw) && window.CompressionStream) { try { return 'SDP2.' + b64u(await pipe(raw, CompressionStream)); } catch (_) {} }
    return 'SDP1.' + b64u(raw);
  }
  async function decode(text) {
    const m = /SDP([12])\.([A-Za-z0-9_-]+)/.exec(String(text || '')); if (!m) return null;
    try {
      let u = unb64u(m[2]); if (m[1] === '2') { if (!window.DecompressionStream) return null; u = await pipe(u, DecompressionStream); }
      const o = JSON.parse(new TextDecoder().decode(u));
      if (!o || !Array.isArray(o.k) || !o.k.length || o.k.length > 1000 || !o.k.every(x => typeof x === 'string' && x.length <= 160)) return null;
      return { n: clean(o.n) || 'Playlist', k: o.k.slice(0, MAXT).map(norm).filter(Boolean) };
    } catch (_) { return null; }
  }
  async function share(p) {
    let code; try { code = await encode(p); } catch (_) { return 'err'; }
    const text = 'Playlist „' + (clean(p.n) || 'Playlist') + '“ (' + plural(p.k.length) + ') für Sunshine@R DAW Studio – im Player unter „Playlists“ → „Code übernehmen“ einfügen. Die Titel müssen auf deinem Gerät in der Liste sein:\n' + code;
    try { if (navigator.share) { await navigator.share({ title: 'Playlist', text }); return 'share'; } } catch (e) { if (e && e.name === 'AbortError') return 'abort'; }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); say('Code kopiert – jetzt in einer Nachricht einfügen.', 'info'); return 'copy'; } } catch (_) {}
    const ta = document.getElementById('pq-code'); if (ta) { ta.value = code; ta.focus(); ta.select(); say('Code unten markiert – bitte kopieren.', 'info'); }
    return 'manual';
  }

  /* ---------- Abgleich mit der Liste im Player ---------- */
  function apply(p, keep) {
    const items = Player.list(), by = new Map(); items.forEach(t => { const k = norm(t.key); if (k && !by.has(k)) by.set(k, t.id); const k2 = norm(t.title); if (k2 && !by.has('t:' + k2)) by.set('t:' + k2, t.id); });
    const ids = []; let miss = 0;
    p.k.forEach(k => { const id = by.get(k) || by.get('t:' + k); if (id != null) ids.push(id); else miss++; });
    if (!ids.length) return { found: 0, total: p.k.length };
    const n = Player.applyOrder(ids, !!keep); return { found: n, total: p.k.length, miss };
  }
  const report = (n, r) => r.found === 0 ? say('Keine Titel von „' + n + '“ in deiner Liste gefunden – öffne zuerst die Musik (Ordner oder Dateien).', 'warn')
    : say('„' + n + '“: ' + r.found + ' von ' + r.total + ' Titeln gefunden' + (r.found < r.total ? ' – die übrigen fehlen in deiner Liste.' : '.'), r.found < r.total ? 'warn' : 'info');
  const current = () => Player.list().map(t => norm(t.key || t.title)).filter(Boolean).slice(0, MAXT);

  /* ---------- Dialog ---------- */
  function open() {
    const el = rc(); if (!el) return;
    const rows = st.list.map(p => '<div class="pl-rrow"><button type="button" class="pl-rg" data-pq-use="' + p.id + '"><b>' + esc(p.n) + '</b><small>' + plural(p.k.length) + ' · Antippen lädt</small></button>' +
      '<button type="button" class="pl-rx pf-x" data-pq-share="' + p.id + '" aria-label="Playlist teilen" title="Teilen">⤴</button><button type="button" class="pl-rx pf-x" data-pq-del="' + p.id + '" aria-label="Playlist löschen" title="Löschen">✕</button></div>').join('');
    el.innerHTML = '<div role="dialog" aria-label="Playlists"><h3>Playlists</h3><p>' + (st.list.length ? 'Antippen bringt die Titel deiner Liste in diese Reihenfolge.' : 'Noch keine – speichere unten die aktuelle Liste.') + '</p>' + rows +
      '<label class="pq-keep"><input type="checkbox" id="pq-keep"' + (st.keep ? ' checked' : '') + '> Übrige Titel der Liste dahinter behalten</label>' +
      '<div class="pf-save"><input type="text" id="pq-name" class="pf-in" maxlength="28" placeholder="Name, z. B. Sport-Mix" autocomplete="off"><button type="button" class="pl-btn" data-pq="save">Liste speichern</button></div>' +
      '<div class="pl-ebtns"><button type="button" class="pl-btn" data-pq="share">Aktuelle Liste teilen</button></div>' +
      '<textarea id="pq-code" class="pf-ta" rows="3" placeholder="Erhaltenen Code hier einfügen (beginnt mit SDP)" spellcheck="false"></textarea>' +
      '<div class="pl-ebtns"><button type="button" class="pl-btn" data-pq="import">Code übernehmen</button><button type="button" class="pl-btn" data-rcclose>Schließen</button></div></div>';
    el.hidden = false;
  }
  async function onClick(e) {
    const t = e.target.closest && e.target.closest('[data-pq],[data-pq-use],[data-pq-del],[data-pq-share],#pq-keep'); if (!t) return;
    if (t.id === 'pq-keep') { st.keep = t.checked; return; }
    e.stopPropagation();
    const byId = id => st.list.find(p => p.id === id), close = () => { const el = rc(); if (el) el.hidden = true; };
    if (t.dataset.pqUse) { const p = byId(t.dataset.pqUse); if (p) { const r = apply(p, st.keep); report(p.n, r); if (r.found) close(); } return; }
    if (t.dataset.pqDel) { st.list = st.list.filter(p => p.id !== t.dataset.pqDel); save(); open(); return; }
    if (t.dataset.pqShare) { const p = byId(t.dataset.pqShare); if (p) share(p); return; }
    const a = t.dataset.pq;
    if (a === 'save') {
      const inp = document.getElementById('pq-name'), n = clean(inp && inp.value), k = current();
      if (!k.length) { say('Die Liste ist leer – es gibt nichts zu speichern.', 'warn'); return; }
      if (!n) { say('Bitte einen Namen eingeben.', 'warn'); if (inp) inp.focus(); return; }
      const ex = st.list.find(p => p.n.toLowerCase() === n.toLowerCase());
      if (!ex && st.list.length >= MAXL) { say('Mehr als ' + MAXL + ' Playlists gehen nicht – bitte eine löschen.', 'warn'); return; }
      if (ex) ex.k = k; else st.list.push({ id: uid(), n, k });
      save(); say('Playlist „' + n + '“ gespeichert (' + plural(k.length) + (Player.list().length > MAXT ? ', die ersten ' + MAXT : '') + ').', 'info'); open();
    } else if (a === 'share') {
      const k = current(); if (!k.length) { say('Die Liste ist leer – es gibt nichts zu teilen.', 'warn'); return; }
      share({ n: (document.getElementById('pq-name') || {}).value || 'Playlist', k });
    } else if (a === 'import') {
      const ta = document.getElementById('pq-code'), p = await decode(ta && ta.value);
      if (!p || !p.k.length) { say('Das ist kein gültiger Playlist-Code.', 'warn'); return; }
      if (!st.list.some(x => x.n.toLowerCase() === p.n.toLowerCase()) && st.list.length < MAXL) { st.list.push({ id: uid(), n: p.n, k: p.k }); save(); }
      const r = apply(p, st.keep); report(p.n, r); if (r.found) close(); else open();
    }
  }

  /* ---------- Knopf im Listenkopf ---------- */
  function step() {
    const box = document.querySelector('#pl-root .pl-lhb'); if (!box) return;
    let b = box.querySelector('[data-pl-pls]');
    if (st.on && !b) { b = document.createElement('button'); b.type = 'button'; b.className = 'pl-link'; b.dataset.plPls = '1'; b.textContent = 'Playlists'; b.addEventListener('click', e => { e.stopPropagation(); open(); }); box.insertBefore(b, box.firstChild); }
    if (!st.on && b) b.remove();
    const el = rc(); if (el && !el._pq) { el._pq = true; el.addEventListener('click', onClick, true); }
  }
  function setOn(on) {
    on = !!on; if (on === st.on && st.tick) return; st.on = on; step();
    if (on && !st.tick) st.tick = SunTick.every(500, step, { hidden: true });
    if (!on && st.tick) { SunTick.stop(st.tick); st.tick = null; }
  }
  Labor.register({ id: 'playlists', title: 'Playlists speichern & teilen', status: 'beta',
    desc: 'Im Listenkopf des Players erscheint „Playlists“: die aktuelle Titelfolge unter einem Namen speichern, später wieder laden (die Titel werden in deiner Liste gesucht und in die Reihenfolge gebracht) und als kurzen Code teilen. Gespeichert werden nur Dateinamen – die Musik muss auf dem Gerät des Empfängers vorhanden sein.',
    onChange: setOn });
  window.PlaylistShare = { encode, decode, norm, list: () => st.list.map(p => Object.assign({}, p)), state: () => ({ on: st.on, count: st.list.length }) };
})();
