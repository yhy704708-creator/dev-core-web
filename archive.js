/*!
 * CoreArchive 1.0 — فك الحزم المضغوطة وعرض محتواها في المتصفح أو على السيرفر.
 *
 * مكتبة عامة مستقلة: مفيش أي اعتماد على منصة أو خدمة. تحطها في موقعك بالسطر:
 *   <script src="https://dev.core.kz.ci/archive.js"></script>
 * وتستخدمها:
 *   CoreArchive.mount(document.querySelector('#box'), { url: 'https://…/file.zip' });
 *   const { entries } = await CoreArchive.list(file);      // شجرة الملفات
 *   const bytes = await CoreArchive.read(file, 'src/app.js'); // بايتات ملف واحد
 *
 * بتشتغل في المتصفح وفي Node 18+ (DecompressionStream موجود في الاتنين).
 * مدعوم: ZIP (store و deflate)، TAR، GZ، TAR.GZ / TGZ.
 * غير مدعوم: RAR (ضغطه مش مفتوح المصدر، مفيش متصفح بيفكّه) — بنقولها صريحة.
 */
(function (root) {
  'use strict';

  const MAX_ENTRIES = 20000; // حماية من الحزم الغريبة
  const MAX_READ = 512 * 1024 * 1024; // أقصى حجم نفكّه في المرة

  // ---------- أدوات صغيرة ----------
  const dec = new TextDecoder('utf-8');
  const enc = new TextEncoder();

  function bytesOf(source) {
    if (source instanceof Uint8Array) return Promise.resolve(source);
    if (source instanceof ArrayBuffer) return Promise.resolve(new Uint8Array(source));
    if (typeof Blob !== 'undefined' && source instanceof Blob) {
      return source.arrayBuffer().then((b) => new Uint8Array(b));
    }
    if (typeof source === 'string') return fetchBytes(source);
    return Promise.reject(new Error('مصدر غير معروف'));
  }

  async function fetchBytes(url, onProgress) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('تعذّر تحميل الحزمة (' + res.status + ')');
    const total = Number(res.headers.get('content-length') || 0);
    if (!res.body || !res.body.getReader) {
      const buf = new Uint8Array(await res.arrayBuffer());
      if (onProgress) onProgress(1, buf.length, buf.length);
      return buf;
    }
    const reader = res.body.getReader();
    const chunks = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      if (onProgress) onProgress(total ? Math.min(1, got / total) : 0, got, total);
    }
    const out = new Uint8Array(got);
    let at = 0;
    for (const c of chunks) {
      out.set(c, at);
      at += c.length;
    }
    if (onProgress) onProgress(1, got, total || got);
    return out;
  }

  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  function str(b, o, len) { return dec.decode(b.subarray(o, o + len)).replace(/\0+$/, ''); }
  function clean(name) {
    return String(name || '').replace(/\\/g, '/').replace(/^\.?\//, '').replace(/\/{2,}/g, '/');
  }

  // ---------- ضغط ----------
  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') throw new Error('المتصفح ده مش بيفك الضغط');
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    const buf = await new Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  }

  async function gunzip(bytes) {
    if (typeof DecompressionStream === 'undefined') throw new Error('المتصفح ده مش بيفك الضغط');
    const ds = new DecompressionStream('gzip');
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    const buf = await new Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  }

  // ---------- ZIP ----------
  function zipEOCD(b) {
    const stop = Math.max(0, b.length - 66000);
    for (let i = b.length - 22; i >= stop; i--) {
      if (b[i] === 0x50 && b[i + 1] === 0x4b && b[i + 2] === 0x05 && b[i + 3] === 0x06) return i;
    }
    return -1;
  }

  function zipEntries(b) {
    const eocd = zipEOCD(b);
    if (eocd < 0) throw new Error('ملف ZIP غير مكتمل');
    const count = u16(b, eocd + 10);
    let at = u32(b, eocd + 16);
    const out = [];
    for (let i = 0; i < count && at + 46 <= b.length; i++) {
      if (u32(b, at) !== 0x02014b50) break;
      const flags = u16(b, at + 8);
      const method = u16(b, at + 10);
      const csize = u32(b, at + 20);
      const usize = u32(b, at + 24);
      const nameLen = u16(b, at + 28);
      const extraLen = u16(b, at + 30);
      const commentLen = u16(b, at + 32);
      const localOff = u32(b, at + 42);
      const path = clean(str(b, at + 46, nameLen));
      const dir = /\/$/.test(path) || usize === 0 && /\/$/.test(str(b, at + 46, nameLen));
      if (path) {
        out.push({
          path: dir ? path.replace(/\/$/, '') : path,
          name: path.replace(/\/$/, '').split('/').pop(),
          size: usize,
          dir,
          encrypted: Boolean(flags & 1),
          method,
          localOff,
          csize,
        });
      }
      at += 46 + nameLen + extraLen + commentLen;
      if (out.length >= MAX_ENTRIES) break;
    }
    return out;
  }

  function zipDataStart(b, entry) {
    const off = entry.localOff;
    if (u32(b, off) !== 0x04034b50) throw new Error('رأس الملف تالف');
    const nameLen = u16(b, off + 26);
    const extraLen = u16(b, off + 28);
    return off + 30 + nameLen + extraLen;
  }

  // ---------- TAR ----------
  function tarEntries(b) {
    const out = [];
    let off = 0;
    let longName = null;
    while (off + 512 <= b.length) {
      const block = b.subarray(off, off + 512);
      let zero = true;
      for (let i = 0; i < 512; i++) if (block[i] !== 0) { zero = false; break; }
      if (zero) break;
      let name = str(block, 0, 100);
      const prefix = str(block, 345, 155);
      if (prefix) name = prefix + '/' + name;
      const size = parseInt(str(block, 124, 12).trim() || '0', 8) || 0;
      const type = String.fromCharCode(block[156] || 48);
      const dataOff = off + 512;
      const next = dataOff + Math.ceil(size / 512) * 512;
      if (type === 'L') {
        longName = str(b, dataOff, size).replace(/\0+$/, '');
      } else if (type === 'x' || type === 'g' || type === 'K') {
        // pax headers: بنتجاهلها، الاسم العادي كفاية
      } else {
        const path = clean(longName || name).replace(/\/+$/, '');
        longName = null;
        if (path) {
          out.push({
            path,
            name: path.split('/').pop(),
            size,
            dir: type === '5',
            method: 0,
            dataOff,
            tar: true,
          });
        }
      }
      off = next;
      if (out.length >= MAX_ENTRIES) break;
    }
    return out;
  }

  // ---------- تعريف النوع ----------
  function kindOf(b, name) {
    const n = String(name || '').toLowerCase();
    if (b.length > 4 && b[0] === 0x50 && b[1] === 0x4b && (b[2] === 3 || b[2] === 5)) return 'zip';
    if (b.length > 7 && b[0] === 0x52 && b[1] === 0x61 && b[2] === 0x72 && b[3] === 0x21) return 'rar';
    if (b.length > 3 && b[0] === 0x1f && b[1] === 0x8b) return 'gzip';
    if (b.length > 265 && b[257] === 0x75 && b[258] === 0x73 && b[259] === 0x74 && b[260] === 0x61 && b[261] === 0x72) return 'tar';
    if (/\.(zip|docx|xlsx|pptx|apk|jar|epub)$/.test(n)) return 'zip';
    if (/\.(rar)$/.test(n)) return 'rar';
    if (/\.(gz|tgz)$/.test(n)) return 'gzip';
    if (/\.(tar)$/.test(n)) return 'tar';
    return 'unknown';
  }

  // ---------- الواجهة العامة ----------
  const CoreArchive = {
    version: '1.0.0',
    supported: ['zip', 'tar', 'gz', 'tgz'],
    unsupported: ['rar', '7z'],

    /** نوع الحزمة من الاسم أو من البايتات */
    kind(name) {
      const n = String(name || '').toLowerCase();
      if (/\.(zip|docx|xlsx|pptx|apk|jar|epub)$/.test(n)) return 'zip';
      if (/\.rar$/.test(n)) return 'rar';
      if (/\.(gz|tgz)$/.test(n)) return 'gzip';
      if (/\.tar$/.test(n)) return 'tar';
      return 'unknown';
    },

    /**
     * يفتح الحزمة ويرجّع شجرة الملفات.
     * @param {File|Blob|ArrayBuffer|Uint8Array|string} source ملف أو رابط
     * @param {{name?:string, onProgress?:function}} [opts]
     * @returns {Promise<{kind:string, entries:Array, unsupported:boolean, note?:string}>}
     */
    async list(source, opts) {
      const o = opts || {};
      const bytes = await bytesOf(source);
      return CoreArchive.listBytes(bytes, o.name);
    },

    /** نفس الفكرة على بايتات جاهزة */
    listBytes(bytes, name) {
      const kind = kindOf(bytes, name);
      if (kind === 'rar') {
        return Promise.resolve({
          kind,
          entries: [],
          unsupported: true,
          note: 'صيغة RAR ضغطها مش مفتوح، مفيش متصفح بيفكّها. الحزمة بتتحمّل زي ما هي وتتفك ببرنامج على الجهاز.',
        });
      }
      if (kind === 'zip') return Promise.resolve({ kind, entries: zipEntries(bytes), unsupported: false });
      if (kind === 'tar') return Promise.resolve({ kind, entries: tarEntries(bytes), unsupported: false });
      if (kind === 'gzip') {
        return gunzip(bytes).then((inner) => {
          const innerName = String(name || '').split('/').pop().replace(/\.(gz|tgz)$/i, '');
          if (/\.tar$/i.test(innerName) || kindOf(inner, innerName) === 'tar') {
            return { kind: 'tgz', entries: tarEntries(inner), unsupported: false, inner, name: innerName };
          }
          return {
            kind: 'gz',
            entries: [{ path: innerName || 'file', name: (innerName || 'file').split('/').pop(), size: inner.length, dir: false, method: 0, gz: true }],
            unsupported: false,
            inner,
            name: innerName,
          };
        });
      }
      return Promise.resolve({
        kind: 'unknown',
        entries: [],
        unsupported: true,
        note: 'النوع ده مش معروف للمكتبة. الحزمة بتتحمّل زي ما هي.',
      });
    },

    /**
     * بايتات ملف واحد جوه الحزمة.
     * @param {File|Blob|ArrayBuffer|Uint8Array|string} source
     * @param {string} path مسار الملف زي ما ظهر في list
     */
    async read(source, path) {
      const bytes = await bytesOf(source);
      return CoreArchive.readBytes(bytes, path, source && source.name);
    },

    async readBytes(bytes, path, name) {
      const listed = await CoreArchive.listBytes(bytes, name);
      if (listed.inner && !listed.entries.some((e) => e.method !== undefined && e.dataOff !== undefined)) {
        // gz مفكوك: الملف الوحيد هو البايتات نفسها
      }
      const entry = listed.entries.find((e) => e.path === path || e.path === clean(path));
      if (!entry) throw new Error('الملف مش موجود في الحزمة');
      if (entry.encrypted) throw new Error('الملف مشفّر بكلمة سر');

      if (entry.gz) {
        const inner = listed.inner || (await gunzip(bytes));
        return inner;
      }
      if (entry.tar) {
        const base = listed.inner || bytes;
        return base.subarray(entry.dataOff, entry.dataOff + entry.size);
      }
      const start = zipDataStart(bytes, entry);
      const slice = bytes.subarray(start, start + entry.csize);
      if (entry.method === 0) return slice.slice ? slice.slice() : slice;
      if (entry.method === 8) return inflateRaw(slice);
      throw new Error('طريقة ضغط غير مدعومة (' + entry.method + ')');
    },

    /** يحمّل ملف واحد من الحزمة على جهاز المستخدم */
    async save(source, path) {
      const bytes = await CoreArchive.read(source, path);
      return download(bytes, path.split('/').pop() || 'file', guessType(path));
    },

    /** يحمّل الحزمة نفسها زي ما هي */
    async saveAll(source, name) {
      const bytes = await bytesOf(source);
      return download(bytes, name || 'archive', 'application/octet-stream');
    },

    /**
     * يرسم الواجهة كاملة جوه أي عنصر.
     * @param {HTMLElement} el
     * @param {{url?:string, file?:File|Blob, name?:string, size?:number, autoStart?:boolean,
     *          title?:string, saveLabel?:string, onReady?:function, onError?:function}} opts
     */
    mount(el, opts) {
      return mountUI(el, opts || {});
    },
  };

  function guessType(path) {
    const ext = String(path).toLowerCase().split('.').pop();
    const map = {
      png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
      svg: 'image/svg+xml', pdf: 'application/pdf', txt: 'text/plain', md: 'text/plain',
      html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json',
      mp3: 'audio/mpeg', mp4: 'video/mp4', zip: 'application/zip', csv: 'text/csv',
    };
    return map[ext] || 'application/octet-stream';
  }

  function download(bytes, filename, type) {
    if (typeof document === 'undefined') {
      return Promise.resolve({ name: filename, bytes }); // على السيرفر: هات البايتات واكتبها بنفسك
    }
    const blob = new Blob([bytes], { type: type || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return Promise.resolve({ name: filename, bytes });
  }

  function human(bytes) {
    const n = Number(bytes || 0);
    if (!n) return '0 ب';
    const units = ['ب', 'ك.ب', 'م.ب', 'ج.ب'];
    let i = 0;
    let v = n;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    return (i === 0 ? v : v.toFixed(v < 10 ? 1 : 0)) + ' ' + units[i];
  }


  // ---------- ستايل الواجهة ----------
  // مكتبة عامة: الستايل بيتحط مرة واحدة، وأي حد يقدر يعدله من متغيّرات --ca-*
  const STYLE_ID = 'core-archive-style';
  const CSS = `
  .ca-root{--ca-ink:#101114;--ca-muted:#6b7280;--ca-line:#e6e7eb;--ca-soft:#f7f8fa;--ca-accent:#111827;
    font-family:system-ui,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif;color:var(--ca-ink);
    background:#fff;direction:rtl;text-align:right;max-width:760px;margin:0 auto;padding:4px 0 0}
  .ca-head{margin:0 0 14px}
  .ca-title{font-size:19px;font-weight:700;line-height:1.5;word-break:break-word}
  .ca-meta{font-size:13px;color:var(--ca-muted);font-weight:400;margin-top:2px}
  .ca-save{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--ca-line);background:#fff;
    color:var(--ca-ink);border-radius:10px;padding:9px 14px;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
  .ca-save:hover{background:var(--ca-soft)}
  .ca-bar{height:3px;background:var(--ca-line);border-radius:99px;margin:14px 0 8px;overflow:hidden;opacity:0;transition:opacity .2s}
  .ca-bar.on{opacity:1}
  .ca-bar i{display:block;height:100%;width:0;background:var(--ca-accent);border-radius:99px;transition:width .25s ease}
  .ca-status{font-size:12.5px;color:var(--ca-muted);margin:0 0 16px;min-height:18px}
  .ca-list{border:1px solid var(--ca-line);border-radius:14px;overflow:hidden;background:#fff}
  .ca-count{font-size:12px;color:var(--ca-muted);padding:11px 16px;border-bottom:1px solid var(--ca-line);background:var(--ca-soft)}
  .ca-branch{display:block}
  .ca-row{display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid var(--ca-line);font-size:13.5px}
  .ca-row:last-child{border-bottom:0}
  .ca-row.dir{cursor:pointer;font-weight:600;background:#fcfcfd}
  .ca-row.dir:hover{background:var(--ca-soft)}
  .ca-row.dir:before{content:"";width:14px;height:14px;flex:0 0 14px;border-radius:3px;
    background:linear-gradient(#e9b949,#d99a1f);box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}
  .ca-row.dir.closed:before{background:linear-gradient(#f2d17a,#e0b03a)}
  .ca-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:ltr;text-align:right}
  .ca-row.dir .ca-name{font-weight:600}
  .ca-size{font-size:12px;color:var(--ca-muted);flex:0 0 auto;font-variant-numeric:tabular-nums}
  .ca-tag{font-size:11.5px;color:var(--ca-muted);background:var(--ca-soft);border:1px solid var(--ca-line);
    border-radius:99px;padding:2px 8px}
  .ca-dl{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;flex:0 0 30px;
    border:1px solid var(--ca-line);border-radius:8px;background:#fff;color:var(--ca-ink);cursor:pointer;padding:0}
  .ca-dl:hover{background:var(--ca-soft)}
  .ca-dl:disabled{opacity:.45;cursor:default}
  .ca-note{font-size:13px;color:var(--ca-muted);padding:16px;line-height:1.9}
  @media (max-width:520px){.ca-title{font-size:17px}.ca-row{padding:10px 12px}}
  `;

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;
    const tag = document.createElement('style');
    tag.id = STYLE_ID;
    tag.textContent = CSS;
    document.head.appendChild(tag);
  }

  // ---------- واجهة الاستخراج ----------
  function mountUI(el, opts) {
    if (!el) throw new Error('محتاج عنصر تحط فيه الواجهة');
    injectStyles();
    el.innerHTML = '';
    el.classList.add('ca-root');

    const state = { bytes: null, listed: null, busy: false, open: {} };

    const head = document.createElement('div');
    head.className = 'ca-head';
    const title = document.createElement('div');
    title.className = 'ca-title';
    title.textContent = opts.title || opts.name || 'حزمة مضغوطة';
    const meta = document.createElement('div');
    meta.className = 'ca-meta';
    meta.textContent = opts.size ? human(opts.size) : '';
    title.appendChild(meta);
    head.appendChild(title);

    const bar = document.createElement('div');
    bar.className = 'ca-bar';
    const fill = document.createElement('i');
    bar.appendChild(fill);

    const status = document.createElement('div');
    status.className = 'ca-status';

    const saveAllBtn = document.createElement('button');
    saveAllBtn.className = 'ca-save';
    saveAllBtn.type = 'button';
    saveAllBtn.textContent = opts.saveLabel || 'حفظ الحزمة على هذا الجهاز';
    saveAllBtn.onclick = async () => {
      const bytes = state.bytes || (await load());
      await download(bytes, opts.name || 'archive', 'application/octet-stream');
      status.textContent = 'تم تنزيل الحزمة.';
    };

    const list = document.createElement('div');
    list.className = 'ca-list';

    el.appendChild(head);
    el.appendChild(saveAllBtn);
    el.appendChild(bar);
    el.appendChild(status);
    el.appendChild(list);

    async function load() {
      if (state.bytes) return state.bytes;
      state.busy = true;
      bar.classList.add('on');
      status.textContent = 'بننزّل الحزمة…';
      try {
        const bytes = opts.file
          ? await bytesOf(opts.file)
          : await fetchBytes(opts.url, (p, got, total) => {
              fill.style.width = Math.round(p * 100) + '%';
              status.textContent = 'بننزّل الحزمة… ' + Math.round(p * 100) + '%' + (total ? ' من ' + human(total) : '');
            });
        state.bytes = bytes;
        fill.style.width = '100%';
        status.textContent = 'تم تنزيل الحزمة · ' + human(bytes.length);
        if (!opts.size) meta.textContent = human(bytes.length);
        return bytes;
      } catch (error) {
        bar.classList.remove('on');
        status.textContent = 'التنزيل فشل: ' + (error.message || 'خطأ');
        if (opts.onError) opts.onError(error);
        throw error;
      } finally {
        state.busy = false;
      }
    }

    async function unpack() {
      const bytes = await load();
      status.textContent = 'بنفك الحزمة…';
      const listed = await CoreArchive.listBytes(bytes, opts.name);
      state.listed = listed;
      bar.classList.remove('on');
      render(listed);
      if (opts.onReady) opts.onReady(listed);
      return listed;
    }

    function render(listed) {
      list.innerHTML = '';
      if (listed.unsupported) {
        const note = document.createElement('div');
        note.className = 'ca-note';
        note.textContent = listed.note || 'الحزمة دي مش بتتفك في المتصفح.';
        list.appendChild(note);
        status.textContent = 'تم تنزيل الحزمة.';
        return;
      }
      const files = listed.entries.filter((e) => !e.dir);
      const dirs = listed.entries.filter((e) => e.dir);
      const summary = document.createElement('div');
      summary.className = 'ca-count';
      summary.textContent = files.length + ' ملف' + (dirs.length ? ' · ' + dirs.length + ' مجلد' : '');
      list.appendChild(summary);

      // شجرة: بنجمع المسارات ونرسمهم بمستويات
      const tree = buildTree(listed.entries);
      list.appendChild(renderNodes(tree, 0));

      status.textContent = 'تم تنزيل الحزمة · ' + human(state.bytes.length);
    }

    function buildTree(entries) {
      const rootNode = { name: '', dir: true, children: new Map() };
      for (const e of entries) {
        const parts = e.path.split('/').filter(Boolean);
        let node = rootNode;
        parts.forEach((part, i) => {
          const isLeaf = i === parts.length - 1;
          if (!node.children.has(part)) {
            node.children.set(part, { name: part, dir: isLeaf ? e.dir : true, entry: isLeaf ? e : null, children: new Map() });
          }
          node = node.children.get(part);
        });
      }
      return rootNode;
    }

    function renderNodes(node, depth) {
      const wrap = document.createElement('div');
      wrap.className = 'ca-branch';
      const items = Array.from(node.children.values()).sort((a, b) => {
        if (a.dir !== b.dir) return a.dir ? -1 : 1;
        return a.name.localeCompare(b.name, 'ar');
      });
      for (const item of items) {
        const row = document.createElement('div');
        row.className = 'ca-row' + (item.dir ? ' dir' : '');
        row.style.paddingInlineStart = depth * 18 + 'px';

        const label = document.createElement('span');
        label.className = 'ca-name';
        label.textContent = item.name;
        row.appendChild(label);

        if (item.dir) {
          const count = countFiles(item);
          const tag = document.createElement('span');
          tag.className = 'ca-tag';
          tag.textContent = count + ' ملف';
          row.appendChild(tag);
          const kids = renderNodes(item, depth + 1);
          kids.style.display = depth === 0 ? 'block' : 'none';
          row.onclick = () => {
            const open = kids.style.display !== 'none';
            kids.style.display = open ? 'none' : 'block';
            row.classList.toggle('closed', open);
          };
          wrap.appendChild(row);
          wrap.appendChild(kids);
          continue;
        }

        const size = document.createElement('span');
        size.className = 'ca-size';
        size.textContent = human(item.entry.size);
        row.appendChild(size);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ca-dl';
        btn.title = 'تنزيل ' + item.name;
        btn.setAttribute('aria-label', 'تنزيل ' + item.name);
        btn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="m7 12 5 5 5-5"/><path d="M5 20h14"/></svg>';
        btn.onclick = async (ev) => {
          ev.stopPropagation();
          btn.disabled = true;
          try {
            await CoreArchive.save(state.bytes, item.entry.path);
          } catch (error) {
            status.textContent = 'مش قادر أنزّل ' + item.name + ': ' + (error.message || 'خطأ');
          } finally {
            btn.disabled = false;
          }
        };
        row.appendChild(btn);
        wrap.appendChild(row);
      }
      return wrap;
    }

    function countFiles(node) {
      let n = 0;
      node.children.forEach((child) => {
        if (child.dir) n += countFiles(child);
        else n++;
      });
      return n;
    }

    const started = unpack().catch(() => {});
    if (opts.autoStart === false) {
      // مستخدم عايز يبدأ بنفسه: بنستنى الضغط
      bar.classList.remove('on');
      status.textContent = 'اضغط حفظ الحزمة على هذا الجهاز للبدء.';
    }
    return { started, element: el, reload: unpack };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = CoreArchive;
  root.CoreArchive = CoreArchive;
})(typeof globalThis !== 'undefined' ? globalThis : this);
