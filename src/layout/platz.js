/* ===== Sunshine@R · Mehr Platz am Handy (1.88) =====
   Spurzeilen im Hochformat: eine Zeile (Nummer, Name, M, S, Lautstärke, ▾) plus Wellenform; alle übrigen Knöpfe klappen auf.
   Reine Anzeige: die Knöpfe bleiben dieselben (platz.css ordnet sie um). Es ist höchstens eine Zeile offen. */
(function () {
  'use strict';
  const LS = 'sunshine.rows', html = document.documentElement; let openId = '';
  const mode = () => html.getAttribute('data-rows') === 'full' ? 'full' : 'compact';
  const apply = m => { if (m === 'full') html.setAttribute('data-rows', 'full'); else html.removeAttribute('data-rows'); };
  let v = ''; try { v = localStorage.getItem(LS) || ''; } catch (_) {} apply(v);
  const lanes = () => document.getElementById('multitrack-lanes');
  function mark() {
    const l = lanes(); if (!l) return;
    if (openId && window.SunPairs) { const t = dawState.tracks.find(x => x.id === openId), p = t && t.pairOff && SunPairs.partner(t); if (p) openId = p.id; }   // Audio ⇄ MIDI umgeschaltet: Zeile bleibt offen
    l.querySelectorAll('.tr-row').forEach(r => { const on = r.dataset.row === openId; r.classList.toggle('tr-open', on); r.querySelectorAll('.tr-more-btn,.tr-db-btn').forEach(b => b.setAttribute('aria-expanded', String(on))); });
  }
  function toggle(id) {
    openId = openId === id ? '' : id; mark();
    const l = lanes(), r = openId && l && [...l.querySelectorAll('.tr-row')].find(x => x.dataset.row === openId); if (!r) return;
    const a = l.getBoundingClientRect(), b = r.getBoundingClientRect(); if (b.bottom > a.bottom) l.scrollTop += Math.min(b.bottom - a.bottom, b.top - a.top);
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.tr-more-btn,.tr-db-btn'); if (b) toggle(b.dataset.more); });
  document.addEventListener('change', e => { const t = e.target; if (t.dataset && 'rowsmode' in t.dataset) setMode(t.value); });
  function setMode(m) { apply(m); try { localStorage.setItem(LS, m === 'full' ? 'full' : 'compact'); } catch (_) {} if (typeof renderAllTrackCanvases === 'function') renderAllTrackCanvases(); }
  window.SunRows = { mode, setMode, toggle, mark, isOpen: id => openId === id, open: () => openId };
})();
