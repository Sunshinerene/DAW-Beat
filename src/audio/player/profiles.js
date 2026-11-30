/* ===== Sunshine@R · Klangprofile speichern & teilen (Labor-Idee „sound-share“) =====
   Beim Klang „Eigen“ erscheint unter den Reglern der Knopf „Profile & Teilen“. Dort speicherst du die aktuelle Einstellung (fünf Pegel, bei
   eingeschaltetem „Freien Equalizer“ auch die Frequenzen) unter einem Namen, rufst sie wieder auf und teilst sie als kurzen Code
   (Teilen-Blatt des Handys, sonst Zwischenablage). Einen erhaltenen Code fügst du ein und übernimmst ihn.
   Aus = genau wie ohne Labor (kein Knopf; gespeicherte Profile bleiben liegen). */
(function () {
  'use strict';
  const KEY = 'sunshine.player.profiles', TAG = 'SDK1.', MAXP = 20;
  const st = { on: false, tick: null, list: SunStore.json(KEY, []), bound: false, last: '' };
  if (!Array.isArray(st.list)) st.list = [];
  const esc = SunUtil.esc, say = SunUtil.say;
  const rc = () => document.getElementById('pl-rc');
  const save = () => SunStore.save(KEY, st.list);
  const sign = v => (v > 0 ? '+' : '') + v;
  const fr = hz => hz >= 1000 ? (Math.round(hz / 100) / 10).toString().replace('.', ',') + 'k' : String(hz);
  const sum = p => p.g.map(sign).join(' · ') + ' dB' + (p.f ? ' · ' + p.f.map(fr).join('/') + ' Hz' : '');
  const clean = n => String(n == null ? '' : n).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24);
  const cur = () => { const q = Player.soundProfile(); return { g: q.g, f: q.f }; };

  /* ---------- Code ---------- */
  function encode(p) {
    const o = { n: clean(p.n) || 'Klangprofil', g: p.g, f: p.f || null };
    return TAG + btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(text) {
    const m = new RegExp(TAG.replace('.', '\\.') + '([A-Za-z0-9_-]+)').exec(String(text || '')); if (!m) return null;
    try {
      let b = m[1].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '=';
      const o = JSON.parse(decodeURIComponent(escape(atob(b))));
      if (!o || !Array.isArray(o.g) || o.g.length !== 5 || !o.g.every(v => typeof v === 'number' && isFinite(v))) return null;
      const f = Array.isArray(o.f) && o.f.length === 5 && o.f.every(v => typeof v === 'number' && isFinite(v) && v > 0) ? o.f : null;
      return { n: clean(o.n) || 'Klangprofil', g: o.g.map(v => Math.max(-12, Math.min(12, Math.round(v)))), f };
    } catch (_) { return null; }
  }
  async function share(p) {
    const code = encode(p), text = 'Klangprofil „' + (clean(p.n) || 'Eigen') + '“ für Sunshine@R DAW Studio – im Player unter Klang → Eigen → „Profile & Teilen“ → „Code übernehmen“ einfügen:\n' + code;
    try { if (navigator.share) { await navigator.share({ title: 'Klangprofil', text }); return 'share'; } } catch (e) { if (e && e.name === 'AbortError') return 'abort'; }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); say('Code kopiert – jetzt in einer Nachricht einfügen.', 'info'); return 'copy'; } } catch (_) {}
    const ta = document.getElementById('pf-code'); if (ta) { ta.value = code; ta.focus(); ta.select(); say('Code unten markiert – bitte kopieren.', 'info'); }
    return 'manual';
  }

  /* ---------- Dialog ---------- */
  function open() {
    const el = rc(); if (!el) return;
    const rows = st.list.map(p => '<div class="pl-rrow"><button type="button" class="pl-rg" data-pf-use="' + p.id + '"><b>' + esc(p.n) + '</b><small>' + esc(sum(p)) + '</small></button>' +
      '<button type="button" class="pl-rx pf-x" data-pf-share="' + p.id + '" aria-label="Profil teilen" title="Teilen">⤴</button><button type="button" class="pl-rx pf-x" data-pf-del="' + p.id + '" aria-label="Profil löschen" title="Löschen">✕</button></div>').join('');
    el.innerHTML = '<div role="dialog" aria-label="Klangprofile"><h3>Klangprofile</h3><p>' + (st.list.length ? 'Antippen übernimmt das Profil als „Eigen“.' : 'Noch keine gespeichert – gib unten einen Namen ein.') + '</p>' + rows +
      '<div class="pf-save"><input type="text" id="pf-name" class="pf-in" maxlength="24" placeholder="Name, z. B. Kopfhörer warm" autocomplete="off"><button type="button" class="pl-btn" data-pf="save">Speichern</button></div>' +
      '<div class="pl-ebtns"><button type="button" class="pl-btn" data-pf="share">Aktuelle Einstellung teilen</button></div>' +
      '<textarea id="pf-code" class="pf-ta" rows="3" placeholder="Erhaltenen Code hier einfügen (beginnt mit ' + TAG + ')" spellcheck="false"></textarea>' +
      '<div class="pl-ebtns"><button type="button" class="pl-btn" data-pf="import">Code übernehmen</button><button type="button" class="pl-btn" data-rcclose>Schließen</button></div></div>';
    el.hidden = false;
  }
  function onClick(e) {
    const t = e.target.closest && e.target.closest('[data-pf],[data-pf-use],[data-pf-del],[data-pf-share]'); if (!t) return;
    e.stopPropagation();
    const byId = id => st.list.find(p => p.id === id);
    if (t.dataset.pfUse) { const p = byId(t.dataset.pfUse); if (p && Player.applyProfile(p)) { say('Profil „' + p.n + '“ übernommen.', 'info'); const el = rc(); if (el) el.hidden = true; } else say('Klang ist ausgeschaltet – bitte zuerst einschalten.', 'warn'); return; }
    if (t.dataset.pfDel) { st.list = st.list.filter(p => p.id !== t.dataset.pfDel); save(); open(); return; }
    if (t.dataset.pfShare) { const p = byId(t.dataset.pfShare); if (p) share(p); return; }
    const a = t.dataset.pf;
    if (a === 'save') {
      const inp = document.getElementById('pf-name'), n = clean(inp && inp.value); if (!n) { say('Bitte einen Namen eingeben.', 'warn'); if (inp) inp.focus(); return; }
      if (st.list.length >= MAXP) { say('Mehr als ' + MAXP + ' Profile gehen nicht – bitte eins löschen.', 'warn'); return; }
      const q = cur(), ex = st.list.find(p => p.n.toLowerCase() === n.toLowerCase());
      if (ex) { ex.g = q.g; ex.f = q.f; } else st.list.push({ id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1000), n, g: q.g, f: q.f });
      save(); say('Profil „' + n + '“ gespeichert.', 'info'); open();
    } else if (a === 'share') { share({ n: (document.getElementById('pf-name') || {}).value || 'Eigen', g: cur().g, f: cur().f }); }
    else if (a === 'import') {
      const ta = document.getElementById('pf-code'), p = decode(ta && ta.value);
      if (!p) { say('Das ist kein gültiger Klangprofil-Code.', 'warn'); return; }
      if (!Player.applyProfile(p)) { say('Klang ist ausgeschaltet – bitte zuerst einschalten.', 'warn'); return; }
      if (!st.list.some(x => x.n.toLowerCase() === p.n.toLowerCase()) && st.list.length < MAXP) { st.list.push({ id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1000), n: p.n, g: p.g, f: p.f }); save(); }
      say('Profil „' + p.n + '“ übernommen und gespeichert.', 'info'); const el = rc(); if (el) el.hidden = true;
    }
  }

  /* ---------- Knopf unter den Reglern ---------- */
  function step() {
    const bands = document.getElementById('pl-bands'); if (!bands) return;
    let b = bands.querySelector('[data-pl-prof]');
    if (st.on && !b) { b = document.createElement('button'); b.type = 'button'; b.className = 'pl-link'; b.dataset.plProf = '1'; b.textContent = 'Profile & Teilen'; b.addEventListener('click', e => { e.stopPropagation(); open(); }); bands.appendChild(b); }
    if (!st.on && b) b.remove();
    const el = rc(); if (el && !el._pf) { el._pf = true; el.addEventListener('click', onClick, true); }
  }
  function setOn(on) {
    on = !!on; if (on === st.on && st.tick) return; st.on = on; step();
    if (on && !st.tick) st.tick = SunTick.every(500, step, { hidden: true });
    if (!on && st.tick) { SunTick.stop(st.tick); st.tick = null; }
  }
  Labor.register({ id: 'sound-share', title: 'Klangprofile speichern & teilen', status: 'beta',
    desc: 'Beim Klang „Eigen“ erscheint unter den Reglern „Profile & Teilen“: Einstellungen unter einem Namen speichern, wieder aufrufen und als kurzen Code teilen (Teilen-Blatt oder Zwischenablage). Einen erhaltenen Code fügst du ein und übernimmst ihn. Frequenzen werden mitgeteilt, wirken aber nur mit „Freier Equalizer“.',
    onChange: setOn });
  window.SoundShare = { encode, decode, list: () => st.list.map(p => Object.assign({}, p)), state: () => ({ on: st.on, count: st.list.length }) };
})();
