/* ===== Sunshine@R · Projektstände (1.95) =====
   Beliebig viele benannte Stände je Projekt, einen laden = alles steht wieder wie damals. Vor jedem Wechsel sichert die App den jetzigen Stand selbst.
   Gespeichert wird je Stand nur der Projektzustand (Noten, Clips, Mixer …) und für jede Audio-Datei ihr Fingerabdruck. Das Audio liegt weiter einmal im Projekt.
   Erst wenn ein Projekt eine Datei nicht mehr braucht, ein Stand aber schon, wandert sie in den Speicher „audio“ (keepAudio, gerufen von Home.saveCurrent vor dem Überschreiben). */
(function () {
  'use strict';
  const { esc, say } = window.SunUtil, AUTO = 5, DAY = 12 * 3600e3;
  const tx = (st, mode, fn) => SunIDB.tx('versions', st, mode, fn), all = async pid => ((await tx('meta', 'readonly', s => s.getAll())) || []).filter(v => !pid || v.pid === pid).sort((a, b) => b.at - a.at);
  const uid = () => 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), pid = () => dawState.project && dawState.project.id;

  /* Fingerabdruck einer Audio-Datei: Länge + 64 Stichproben zu 4 KB (nicht die ganze Datei lesen – 12 Suno-Stems sind 600 MB) */
  const memo = new WeakMap();
  function hash(u8) { let a = 0x811c9dc5, b = 0x9e3779b9; for (let i = 0; i < u8.length; i++) { a = Math.imul(a ^ u8[i], 16777619); b = Math.imul(b ^ u8[i], 2654435761) ^ (b >>> 15); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
  async function print(it) {
    if (!it) return ''; const key = it.src || (it.channels && it.channels[0]); if (key && memo.has(key)) return memo.get(key); const N = 64, P = 4096; let u;
    if (it.src) { const z = it.src.size, L = []; if (z <= N * P) L.push(it.src); else for (let i = 0; i < N; i++) { const a = Math.floor((z - P) * i / (N - 1)); L.push(it.src.slice(a, a + P)); } u = new Uint8Array(await new Blob(L).arrayBuffer()); }
    else { const c = it.channels || [], out = new Uint8Array(N * P * Math.max(1, c.length)); let o = 0; c.forEach(f => { const b = new Uint8Array(f.buffer, f.byteOffset, f.byteLength); for (let i = 0; i < N; i++) { const a = Math.max(0, Math.floor((b.length - P) * i / (N - 1))), s = b.subarray(a, a + P); out.set(s, o); o += s.length; } }); u = out.subarray(0, o); }
    const r = (it.src ? it.src.size : 'r') + '_' + (it.length || 0) + '_' + hash(u); if (key) memo.set(key, r); return r;
  }
  async function prints(bufs) { const o = {}; for (const id of Object.keys(bufs || {})) o[id] = await print(bufs[id]); return o; }

  const info = st => ({ bpm: st.bpm, tracks: (st.tracks || []).length, parts: (st.sections || []).length, bars: (st.sections || []).reduce((a, s) => a + (s.bars || 0), 0) });
  const lean = st => { const s = JSON.parse(JSON.stringify(st)); s.project = { id: s.project && s.project.id, name: s.project && s.project.name }; return s; };
  const core = st => { const s = Object.assign({}, st); delete s.project; delete s.playheadSec; delete s.isPlaying; return JSON.stringify(s); };

  /* Stand anlegen. saved: das Projekt ist gerade gespeichert (nach dem Öffnen) */
  async function create(name, o) {
    o = o || {}; if (!dawState.tracks.length) return null; if (!o.saved) await Home.saveCurrent({ silent: true }); const p = window.__projectIO.makePayload(), st = lean(p.state), old = await all(pid());
    if (o.auto && old[0] && core(old[0].state) === core(st)) return null;
    const v = { id: uid(), pid: pid(), name: String(name || '').trim().slice(0, 48) || 'Stand ' + (old.filter(x => !x.auto).length + 1), at: Date.now(), auto: !!o.auto, state: st, bufs: await prints(p.buffers), info: info(st) };
    await tx('meta', 'readwrite', s => s.put(v)); if (o.auto) for (const x of (await all(v.pid)).filter(x => x.auto).slice(AUTO)) await tx('meta', 'readwrite', s => s.delete(x.id));
    if (o.auto) await sweep(); return v;
  }
  /* vor dem Überschreiben des Projekts: Audio retten, das nur noch ein Stand braucht */
  async function keepAudio(id, payload) {
    const V = await all(id); if (!V.length) return 0; const need = new Set(V.flatMap(v => Object.values(v.bufs))), now = new Set(Object.values(await prints(payload.buffers))), miss = [...need].filter(f => !now.has(f)); if (!miss.length) return 0;
    const have = new Set((await tx('audio', 'readonly', s => s.getAllKeys())) || []), want = new Set(miss.filter(f => !have.has(f))); if (!want.size) return 0;
    const rec = await SunIDB.tx('projects', 'projects', 'readonly', s => s.get(id)); let n = 0; for (const it of Object.values((rec && rec.payload && rec.payload.buffers) || {})) { const f = await print(it); if (want.has(f)) { want.delete(f); await tx('audio', 'readwrite', s => s.put(it, f)); n++; } } return n;
  }
  async function sweep() { const used = new Set((await all()).flatMap(v => Object.values(v.bufs))); for (const k of (await tx('audio', 'readonly', s => s.getAllKeys())) || []) if (!used.has(k)) await tx('audio', 'readwrite', s => s.delete(k)); }
  async function load(id) {
    const v = await tx('meta', 'readonly', s => s.get(id)); if (!v || v.pid !== pid()) return false; await audioEngine.ensureCtx(); if (dawState.isPlaying) audioEngine.stop(true);
    await create('Vor „' + v.name + '“', { auto: true }); const pj = dawState.project, rec = await SunIDB.tx('projects', 'projects', 'readonly', s => s.get(v.pid)), pool = {}; for (const it of Object.values((rec && rec.payload && rec.payload.buffers) || {})) pool[await print(it)] = it;
    const bufs = {}; let miss = 0; for (const [b, f] of Object.entries(v.bufs)) { const it = pool[f] || await tx('audio', 'readonly', s => s.get(f)); if (it) bufs[b] = it; else miss++; }
    const st = JSON.parse(JSON.stringify(v.state)); st.project = pj; await window.__projectIO.restorePayload({ state: st, buffers: bufs }); dawState.project = pj; try { window.__dawClearHistory && window.__dawClearHistory(); } catch (_) {} Home.syncControls(); await Home.saveCurrent({ silent: true });
    say('Stand „' + v.name + '“ geladen.' + (miss ? ' ' + miss + (miss === 1 ? ' Audio-Datei fehlt.' : ' Audio-Dateien fehlen.') : ' Der vorige liegt ganz oben in der Liste.'), miss ? 'warn' : 'success'); return true;
  }
  async function remove(id) { await tx('meta', 'readwrite', s => s.delete(id)); await sweep(); }
  async function rename(id, name) { const v = await tx('meta', 'readonly', s => s.get(id)); if (!v || !name) return; v.name = name.slice(0, 48); v.auto = false; await tx('meta', 'readwrite', s => s.put(v)); }
  async function forget(id) { for (const v of await all(id)) await tx('meta', 'readwrite', s => s.delete(v.id)); await sweep(); }
  /* einmal am Tag beim Öffnen: automatischer Stand, falls sich seit dem letzten etwas geändert hat */
  let dt = 0; function daily() { clearTimeout(dt); dt = setTimeout(async () => { try { if (!pid() || dawState.isPlaying || Home.isDirty()) return; const l = await all(pid()); if (l[0] && Date.now() - l[0].at < DAY) return; await create('Beim Öffnen', { auto: true, saved: true }); } catch (e) { console.warn('[Stände]', e); } }, 5000); }

  /* ---------------------------------------------------------------- Oberfläche */
  let busy = '', open1 = ''; const when = t => { const d = new Date(t), h = new Date(), g = new Date(Date.now() - 864e5), z = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); return (d.toDateString() === h.toDateString() ? 'Heute' : d.toDateString() === g.toDateString() ? 'Gestern' : d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' })) + ', ' + z; };
  async function render() {
    const r = document.getElementById('st-root'); if (!r) return; const body = r.querySelector('.cr-body'), L = pid() ? await all(pid()) : [], dis = busy ? ' disabled' : '';
    body.innerHTML = '<div class="cr-hint">Halte fest, wie dein Song gerade ist, und probiere danach frei weiter. Beim Laden sichert die App den jetzigen Stand automatisch mit.</div><div class="st-new"><input type="text" id="st-name" maxlength="48" placeholder="Name, z. B. „Refrain härter“" autocomplete="off" aria-label="Name des Stands"' + dis + '><button type="button" class="cr-btn pri" data-st="new"' + dis + '>Stand sichern</button></div><div class="st-msg" role="status">' + esc(busy) + '</div>' +
      (L.length ? L.map(v => '<div class="st-row' + (v.auto ? ' auto' : '') + '" data-id="' + v.id + '"><div class="st-i"><b>' + esc(v.name) + '</b><small>' + when(v.at) + ' · ' + Math.round(v.info.bpm) + ' BPM · ' + v.info.tracks + (v.info.tracks === 1 ? ' Spur' : ' Spuren') + ' · ' + v.info.bars + ' Takte' + (v.auto ? ' · automatisch' : '') + '</small></div><button type="button" class="cr-btn" data-st="load"' + dis + '>Laden</button><button type="button" class="cr-btn st-m" data-st="more" aria-label="Mehr zu „' + esc(v.name) + '“" aria-expanded="' + (open1 === v.id) + '"' + dis + '>⋯</button>' +
        (open1 === v.id ? '<div class="st-more"><input type="text" value="' + esc(v.name) + '" maxlength="48" aria-label="Neuer Name"><button type="button" class="cr-btn" data-st="ren">Umbenennen</button><button type="button" class="cr-btn st-del" data-st="del">Löschen</button></div>' : '') + '</div>').join('') : '<div class="st-none">Noch keine Stände' + (dawState.project ? '' : '. Dein Projekt wird beim ersten Sichern gespeichert') + '.</div>');
  }
  async function run(msg, fn) { if (busy) return; busy = msg; await render(); try { await fn(); } catch (e) { console.warn('[Stände]', e); say('Das hat nicht geklappt: ' + (e && e.message || e), 'error'); } busy = ''; await render(); }
  function open() {
    const m = document.getElementById('file-menu'); if (m) m.hidden = true; const fresh = !document.getElementById('st-root'), r = CreativeUI.sheet('st-root', '🕘 Projektstände'); open1 = '';
    if (fresh) r.addEventListener('click', async e => {
      const b = e.target.closest('[data-st]'); if (!b) return; const k = b.dataset.st, row = b.closest('.st-row'), id = row && row.dataset.id;
      if (k === 'new') { const n = document.getElementById('st-name').value; await run('Wird gesichert …', async () => { const v = await create(n); if (!v) say('Lade erst einen Song oder lege eine Spur an.', 'info'); }); }
      else if (k === 'load') await run('Wird geladen …', () => load(id)); else if (k === 'more') { open1 = open1 === id ? '' : id; render(); }
      else if (k === 'ren') { const n = row.querySelector('.st-more input').value.trim(); open1 = ''; await run('', () => rename(id, n)); } else if (k === 'del') { open1 = ''; await run('', () => remove(id)); }
    });
    r.hidden = false; return render();
  }
  window.SunStand = { create, load, remove, rename, list: () => all(pid()), keepAudio, forget, sweep, daily, open, print };
})();
