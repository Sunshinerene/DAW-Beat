/* ===== Sunshine@R · Dateien speichern =====
   SunSave  schreibt Dateien auf das Gerät. In der Android-App gibt es keinen Browser-Download (die Web-Ansicht verwirft ihn stumm) – deshalb geht dort
            alles stückweise über die App-Hülle nach „Download/SunshineDAW“ (SunshineMedia.saveOpen/saveWrite/saveClose, siehe patch-android.cjs).
              SunSave.can()                       – kann die installierte App-Hülle speichern?
              SunSave.native()                    – läuft die Seite in der Android-App?
              SunSave.blob(blob, name, sub)       – ganze Datei speichern → { path, name, bytes }
              SunSave.sink(name, sub, max)        – Ziel für Daten, die Stück für Stück entstehen: await write(Uint8Array) … await close() | abort()
              SunSave.prune(sub, prefix, keep)    – nur die neuesten „keep“ Dateien behalten
              SunSave.where(status, name)         – Text für die Meldung („Gespeichert: Download/SunshineDAW/…“) oder ''
   SunZip   ZIP ohne Kompression, geschrieben und gelesen in Stücken: der Arbeitsspeicher bleibt klein, auch wenn die Sicherung mehrere GB groß ist (ZIP64).
              SunZip.writer(sink)  → await file(name, daten) … await end() → Bytes
              SunZip.blobSink()    → Ziel für den Browser; close() liefert den Blob
              SunZip.reader(file)  → { file(name) → { async('string'|'arraybuffer') } | null, names() } */
(function () {
  'use strict';
  const CHUNK = 1536 * 1024;
  const cap = () => window.Capacitor;
  const native = () => { try { return !!(cap() && cap().isNativePlatform && cap().isNativePlatform()); } catch (_) { return false; } };
  const plug = () => { try { return (cap() && cap().Plugins && cap().Plugins.SunshineMedia) || null; } catch (_) { return null; } };
  /* Die Plugin-Liste der Hülle entscheidet: Eine ältere APK kennt saveOpen nicht (Aufruf würde scheitern). */
  const can = () => {
    const p = plug(); if (!p) return false;
    try { const h = (cap().PluginHeaders || []).find(x => x.name === 'SunshineMedia'); if (h && Array.isArray(h.methods)) return h.methods.some(m => m.name === 'saveOpen'); } catch (_) {}
    return typeof p.saveOpen === 'function';
  };
  const b64 = u8 => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(String(f.result).split(',')[1] || ''); f.onerror = () => rej(f.error || new Error('Lesefehler')); f.readAsDataURL(new Blob([u8])); });
  const tooBig = () => Object.assign(new Error('zu groß für die stille Sicherung'), { tooBig: true });

  async function sink(name, sub, max) {
    const p = plug(), o = await p.saveOpen({ name, sub: sub || '' }), id = o.id;
    let buf = new Uint8Array(CHUNK), n = 0, total = 0, dead = false;
    const flush = async () => { if (!n) return; const d = await b64(buf.subarray(0, n)); n = 0; await p.saveWrite({ id, b64: d }); };
    const abort = async () => { if (dead) return; dead = true; try { await p.saveClose({ id, keep: false }); } catch (_) {} };
    return {
      async write(u8) {
        if (dead) throw new Error('Datei ist schon geschlossen');
        try {
          if (max && total + u8.length > max) throw tooBig();
          total += u8.length;
          for (let i = 0; i < u8.length;) { const k = Math.min(CHUNK - n, u8.length - i); buf.set(u8.subarray(i, i + k), n); n += k; i += k; if (n === CHUNK) await flush(); }
        } catch (e) { await abort(); throw e; }
      },
      async close() {
        if (dead) throw new Error('Datei ist schon geschlossen');
        try { await flush(); } catch (e) { await abort(); throw e; }
        dead = true; const r = await p.saveClose({ id, keep: true });
        if (r && r.bytes != null && Number(r.bytes) !== total) throw new Error('Datei unvollständig geschrieben');
        return { path: (r && r.path) || o.path || name, name: (r && r.name) || name, bytes: total };
      },
      abort
    };
  }
  async function blob(b, name, sub) {
    const s = await sink(name, sub);
    try { for (let i = 0; i < b.size; i += CHUNK) await s.write(new Uint8Array(await b.slice(i, i + CHUNK).arrayBuffer())); } catch (e) { await s.abort(); throw e; }
    const r = await s.close(); SunSave.last = r; return r;
  }
  const prune = async (sub, prefix, keep) => { try { const p = plug(); if (p && p.savePrune) return await p.savePrune({ sub, prefix, keep }); } catch (_) {} return null; };
  const SunSave = window.SunSave = { can, native, blob, sink, prune, last: null, where: (status, name) => status === 'saved-downloads' ? 'Gespeichert: ' + ((SunSave.last && SunSave.last.path) || 'Download/SunshineDAW/' + name) : status === 'saved-documents' ? 'Gespeichert unter Dokumente/SunshineDAW/' + name : '' };

  /* ---------------------------------------------------------------- ZIP */
  const T = (() => { const t = []; for (let k = 0; k < 8; k++) t.push(new Uint32Array(256)); for (let i = 0; i < 256; i++) { let c = i; for (let j = 0; j < 8; j++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[0][i] = c >>> 0; } for (let i = 0; i < 256; i++) for (let k = 1; k < 8; k++) t[k][i] = (t[k - 1][i] >>> 8) ^ t[0][t[k - 1][i] & 255]; return t; })();
  function crc32(u) {
    const [a, b, c, d, e, f, g, h] = T; let r = 0xFFFFFFFF, i = 0; const n = u.length - 7;
    for (; i < n; i += 8) { r ^= u[i] | u[i + 1] << 8 | u[i + 2] << 16 | u[i + 3] << 24; r = h[r & 255] ^ g[r >>> 8 & 255] ^ f[r >>> 16 & 255] ^ e[r >>> 24] ^ d[u[i + 4]] ^ c[u[i + 5]] ^ b[u[i + 6]] ^ a[u[i + 7]]; }
    for (; i < u.length; i++) r = (r >>> 8) ^ a[(r ^ u[i]) & 255];
    return (r ^ 0xFFFFFFFF) >>> 0;
  }
  const te = new TextEncoder(), td = new TextDecoder(), M32 = 0xFFFFFFFF;
  const bytes = d => typeof d === 'string' ? te.encode(d) : d instanceof ArrayBuffer ? new Uint8Array(d) : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : null;
  const u64 = (v, o, x) => { v.setUint32(o, x % 4294967296, true); v.setUint32(o + 4, Math.floor(x / 4294967296), true); };
  const r64 = (v, o) => v.getUint32(o, true) + v.getUint32(o + 4, true) * 4294967296;
  function writer(out) {
    const cd = [], now = new Date(), time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, date = (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate(); let pos = 0;
    const put = async u => { await out.write(u); pos += u.length; };
    return {
      async file(name, data) {
        const d = bytes(data); if (!d) throw new Error('Unbekannte Daten für ' + name);
        const nm = te.encode(name), crc = crc32(d), h = new Uint8Array(30 + nm.length), v = new DataView(h.buffer);
        v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(10, time, true); v.setUint16(12, date, true); v.setUint32(14, crc, true); v.setUint32(18, d.length, true); v.setUint32(22, d.length, true); v.setUint16(26, nm.length, true); h.set(nm, 30);
        cd.push({ nm, crc, len: d.length, at: pos }); await put(h); if (d.length) await put(d);
      },
      async end() {
        const start = pos;
        for (const e of cd) {
          const big = e.at >= M32, x = big ? 12 : 0, h = new Uint8Array(46 + e.nm.length + x), v = new DataView(h.buffer);
          v.setUint32(0, 0x02014b50, true); v.setUint16(4, 45, true); v.setUint16(6, big ? 45 : 20, true); v.setUint16(8, 0x0800, true); v.setUint16(12, time, true); v.setUint16(14, date, true); v.setUint32(16, e.crc, true); v.setUint32(20, e.len, true); v.setUint32(24, e.len, true); v.setUint16(28, e.nm.length, true); v.setUint16(30, x, true); v.setUint32(42, big ? M32 : e.at, true); h.set(e.nm, 46);
          if (big) { const o = 46 + e.nm.length; v.setUint16(o, 1, true); v.setUint16(o + 2, 8, true); u64(v, o + 4, e.at); }
          await put(h);
        }
        const size = pos - start, n = cd.length, z = n > 65534 || start >= M32 || size >= M32;
        if (z) {
          const at = pos, h = new Uint8Array(76), v = new DataView(h.buffer);
          v.setUint32(0, 0x06064b50, true); u64(v, 4, 44); v.setUint16(12, 45, true); v.setUint16(14, 45, true); u64(v, 24, n); u64(v, 32, n); u64(v, 40, size); u64(v, 48, start);
          v.setUint32(56, 0x07064b50, true); u64(v, 64, at); v.setUint32(72, 1, true); await put(h);
        }
        const h = new Uint8Array(22), v = new DataView(h.buffer), c = z ? 65535 : n; v.setUint32(0, 0x06054b50, true); v.setUint16(8, c, true); v.setUint16(10, c, true); v.setUint32(12, z ? M32 : size, true); v.setUint32(16, z ? M32 : start, true); await put(h);
        return pos;
      }
    };
  }
  function blobSink() {   // Blob-Teile liegt der Browser bei Bedarf auf die Platte – nicht in den Arbeitsspeicher der Seite
    let parts = [], small = [], n = 0; const pack = () => { if (n) { parts.push(new Blob(small)); small = []; n = 0; } };
    return { async write(u) { small.push(u.slice()); n += u.length; if (n > 4194304) pack(); }, async close() { pack(); return new Blob(parts, { type: 'application/zip' }); }, async abort() { parts = []; small = []; } };
  }
  async function reader(file) {
    const rd = async (a, b) => new DataView(await file.slice(a, b).arrayBuffer()), bad = () => new Error('Das ist keine gültige ZIP-Datei.');
    const from = Math.max(0, file.size - 65557), tail = await rd(from, file.size); let e = -1;
    for (let i = tail.byteLength - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw bad();
    let n = tail.getUint16(e + 10, true), size = tail.getUint32(e + 12, true), at = tail.getUint32(e + 16, true);
    if (n === 65535 || size === M32 || at === M32) { if (e < 20 || tail.getUint32(e - 20, true) !== 0x07064b50) throw bad(); const z = r64(tail, e - 12), q = await rd(z, z + 56); if (q.byteLength < 56 || q.getUint32(0, true) !== 0x06064b50) throw bad(); n = r64(q, 32); size = r64(q, 40); at = r64(q, 48); }
    const c = await rd(at, at + size), map = new Map();
    for (let i = 0, o = 0; i < n; i++) {
      if (o + 46 > c.byteLength || c.getUint32(o, true) !== 0x02014b50) throw bad();
      const nl = c.getUint16(o + 28, true), xl = c.getUint16(o + 30, true), x = { m: c.getUint16(o + 10, true), crc: c.getUint32(o + 16, true), cs: c.getUint32(o + 20, true), us: c.getUint32(o + 24, true), at: c.getUint32(o + 42, true) };
      for (let p = o + 46 + nl, end = p + xl; p + 4 <= end;) { const id = c.getUint16(p, true), l = c.getUint16(p + 2, true); if (id === 1) { let q = p + 4; if (x.us === M32) { x.us = r64(c, q); q += 8; } if (x.cs === M32) { x.cs = r64(c, q); q += 8; } if (x.at === M32) x.at = r64(c, q); } p += 4 + l; }
      map.set(td.decode(new Uint8Array(c.buffer, c.byteOffset + o + 46, nl)), x); o += 46 + nl + xl + c.getUint16(o + 32, true);
    }
    async function data(name, x) {
      const h = await rd(x.at, x.at + 30); if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw bad();
      const s = x.at + 30 + h.getUint16(26, true) + h.getUint16(28, true); let ab;
      if (x.m === 0) ab = await file.slice(s, s + x.cs).arrayBuffer();
      else if (x.m === 8 && typeof DecompressionStream !== 'undefined') ab = await new Response(file.slice(s, s + x.cs).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
      else throw Object.assign(new Error('Komprimierung nicht unterstützt'), { method: x.m });
      if (ab.byteLength !== x.us || crc32(new Uint8Array(ab)) !== x.crc) throw new Error('Die Sicherung ist beschädigt: ' + name);
      return ab;
    }
    return { names: () => Array.from(map.keys()), methods: () => new Set(Array.from(map.values()).map(x => x.m)), file: name => { const x = map.get(name); return x ? { async: async t => { const ab = await data(name, x); return t === 'string' ? td.decode(ab) : t === 'uint8array' ? new Uint8Array(ab) : ab; } } : null; } };
  }
  window.SunZip = { writer, reader, blobSink, crc32 };
})();
