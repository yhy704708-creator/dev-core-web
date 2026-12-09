/* CoreOffice 1.0 — عارض التصميمات الهندسية والخطوط والعروض والجداول.
   مكتبة واحدة تشتغل لوحدها: بتاخد رابط أي ملف (أو بايتاته) وتعرضه، مش محتاجة روابط المنصة.
   الاستخدام:
     CoreOffice.mount(el, { url: '/file.xlsx', name: 'students.xlsx' });
     CoreOffice.mount(el, { bytes: arrayBuffer, name: 'plan.dxf' });
   كل حاجة تقدر تتعدل: الألوان من متغيرات CSS (--co-accent)، والأعمدة والأسطر من الخيارات. */
(function (root) {
  'use strict';

  var CSS_ID = 'coreoffice-css';
  var CSS = [
    '.co{--co-accent:#0f766e;--co-ink:#101114;--co-mut:#6b7280;--co-line:#e8eaee;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif;color:var(--co-ink);direction:ltr;text-align:left}',
    '.co-bar{display:flex;align-items:center;gap:10px;justify-content:space-between;margin-bottom:14px;flex-wrap:wrap}',
    '.co-bar .t{font-size:12.5px;color:var(--co-mut)}',
    '.co-btn{appearance:none;border:1px solid var(--co-line);background:#fff;color:var(--co-ink);border-radius:10px;padding:9px 16px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:7px}',
    '.co-btn:hover{border-color:#c9ced7;background:#fafbfc}',
    '.co-btn.pri{background:var(--co-accent);border-color:var(--co-accent);color:#fff}',
    '.co-btn.pri:hover{filter:brightness(1.06)}',
    '.co-wrap{border:1px solid var(--co-line);border-radius:14px;overflow:auto;max-height:70vh;background:#fff}',
    'table.co-t{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}',
    'table.co-t th,table.co-t td{border-bottom:1px solid var(--co-line);border-right:1px solid var(--co-line);padding:8px 12px;white-space:nowrap;text-align:left}',
    'table.co-t th{position:sticky;top:0;background:#f8fafc;font-weight:650;z-index:1}',
    'table.co-t tr:nth-child(even) td{background:#fcfdfd}',
    'table.co-t td.num{text-align:right;font-variant-numeric:tabular-nums}',
    'table.co-t .rh{background:#f8fafc;color:var(--co-mut);font-size:11.5px;text-align:center;position:sticky;left:0}',
    '.co-tabs{display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap}',
    '.co-tab{appearance:none;border:1px solid var(--co-line);background:#fff;border-radius:999px;padding:7px 14px;font:inherit;font-size:12.5px;cursor:pointer}',
    '.co-tab.on{background:var(--co-ink);border-color:var(--co-ink);color:#fff}',
    '.co-slide{border:1px solid var(--co-line);border-radius:14px;padding:22px 24px;margin-bottom:14px;background:#fff;box-shadow:0 1px 2px rgba(16,17,20,.04)}',
    '.co-slide .n{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--co-mut);margin-bottom:10px}',
    '.co-slide h3{margin:0 0 12px;font-size:19px;line-height:1.5}',
    '.co-slide p{margin:0 0 7px;font-size:14px;line-height:1.85;color:#33373d}',
    '.co-canvas{width:100%;height:auto;min-height:240px;display:block;background:#fff;border-radius:14px;border:1px solid var(--co-line)}',
    '.co-spec{border:1px solid var(--co-line);border-radius:14px;padding:26px;background:#fff}',
    '.co-spec .big{font-size:44px;line-height:1.5;margin-bottom:10px}',
    '.co-spec .row{display:flex;flex-wrap:wrap;gap:26px;align-items:baseline;margin-top:18px}',
    '.co-spec .row div{color:var(--co-mut);font-size:12px;text-align:center}',
    '.co-note{border:1px dashed var(--co-line);border-radius:14px;padding:22px;text-align:center;color:var(--co-mut);font-size:13.5px;line-height:1.9}',
    '.co-load{padding:34px;text-align:center;color:var(--co-mut);font-size:13px}',
    '.co-err{border:1px solid #f3d9d9;background:#fdf6f6;border-radius:14px;padding:18px;color:#8a2b2b;font-size:13px;line-height:1.8}'
  ].join('\n');

  function css() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement('style');
    s.id = CSS_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function kindOf(name, mime) {
    var n = String(name || '').toLowerCase();
    var m = String(mime || '').toLowerCase();
    if (/\.csv$/.test(n) || /csv/.test(m)) return 'csv';
    if (/\.tsv$/.test(n)) return 'tsv';
    if (/\.xlsx$/.test(n) || /spreadsheetml/.test(m)) return 'xlsx';
    if (/\.xls$/.test(n) || /ms-excel/.test(m)) return 'xls';
    if (/\.pptx$/.test(n) || /presentationml/.test(m)) return 'pptx';
    if (/\.ppt$/.test(n) || /ms-powerpoint/.test(m)) return 'ppt';
    if (/\.key$/.test(n)) return 'key';
    if (/\.numbers$/.test(n)) return 'numbers';
    if (/\.dxf$/.test(n)) return 'dxf';
    if (/\.dwg$/.test(n)) return 'dwg';
    if (/\.(ttf|otf|woff2?|eot|ttc)$/.test(n) || /font/.test(m)) return 'font';
    if (/\.psd$/.test(n)) return 'psd';
    if (/\.(ai|eps)$/.test(n)) return 'ai';
    if (/\.(ods|odp)$/.test(n)) return 'odf';
    return 'unknown';
  }

  async function bytesOf(src) {
    if (src instanceof Uint8Array) return src;
    if (src instanceof ArrayBuffer) return new Uint8Array(src);
    if (src && (src instanceof Blob)) return new Uint8Array(await src.arrayBuffer());
    if (typeof src === 'string') {
      var r = await fetch(src);
      if (!r.ok) throw new Error('تعذّر تحميل الملف (' + r.status + ')');
      return new Uint8Array(await r.arrayBuffer());
    }
    throw new Error('مصدر غير معروف');
  }

  function textOf(bytes) {
    try { return new TextDecoder('utf-8').decode(bytes); }
    catch (e) { return new TextDecoder('windows-1256').decode(bytes); }
  }

  function xmlDoc(bytes) {
    return new DOMParser().parseFromString(textOf(bytes), 'application/xml');
  }

  /* ---------------- الجداول ---------------- */

  function parseDelimited(text, sep) {
    var rows = [], row = [], cell = '', q = false, i = 0;
    while (i < text.length) {
      var ch = text[i];
      if (q) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i += 2; continue; }
        if (ch === '"') { q = false; i++; continue; }
        cell += ch; i++; continue;
      }
      if (ch === '"') { q = true; i++; continue; }
      if (ch === sep) { row.push(cell); cell = ''; i++; continue; }
      if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; i++; continue; }
      if (ch === '\r') { i++; continue; }
      cell += ch; i++;
    }
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  }

  function colIndex(ref) {
    var m = String(ref || '').match(/^([A-Z]+)/i);
    if (!m) return 0;
    var s = m[1].toUpperCase(), n = 0;
    for (var i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64);
    return n - 1;
  }

  async function xlsxSheets(bytes) {
    if (!root.CoreArchive) throw new Error('محتاج /archive.js لقراءة ملفات Excel');
    var wb, rels;
    try { wb = xmlDoc(await root.CoreArchive.readBytes(bytes, 'xl/workbook.xml')); } catch (e) { wb = null; }
    try { rels = xmlDoc(await root.CoreArchive.readBytes(bytes, 'xl/_rels/workbook.xml.rels')); } catch (e) { rels = null; }
    var shared = [];
    try {
      var ss = xmlDoc(await root.CoreArchive.readBytes(bytes, 'xl/sharedStrings.xml'));
      shared = Array.from(ss.getElementsByTagName('si')).map(function (si) {
        return Array.from(si.getElementsByTagName('t')).map(function (t) { return t.textContent; }).join('');
      });
    } catch (e) { shared = []; }

    var targets = {};
    if (rels) {
      Array.from(rels.getElementsByTagName('Relationship')).forEach(function (r) {
        targets[r.getAttribute('Id')] = String(r.getAttribute('Target') || '').replace(/^\/?xl\//, '');
      });
    }
    var sheets = [];
    var names = [];
    if (wb) {
      names = Array.from(wb.getElementsByTagName('sheet')).map(function (s) {
        return { name: s.getAttribute('name') || 'Sheet', rid: (s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || '') };
      });
    }
    if (!names.length) names = [{ name: 'Sheet1', rid: '' }];

    for (var i = 0; i < names.length; i++) {
      var path = targets[names[i].rid] || ('worksheets/sheet' + (i + 1) + '.xml');
      if (path.indexOf('xl/') !== 0) path = 'xl/' + path;
      var doc;
      try { doc = xmlDoc(await root.CoreArchive.readBytes(bytes, path)); } catch (e) { continue; }
      var rows = [];
      Array.from(doc.getElementsByTagName('row')).forEach(function (r) {
        var out = [];
        Array.from(r.getElementsByTagName('c')).forEach(function (c) {
          var idx = colIndex(c.getAttribute('r'));
          var t = c.getAttribute('t');
          var vNode = c.getElementsByTagName('v')[0];
          var val = '';
          if (t === 's' && vNode) val = shared[Number(vNode.textContent)] || '';
          else if (t === 'inlineStr') {
            val = Array.from(c.getElementsByTagName('t')).map(function (n) { return n.textContent; }).join('');
          } else if (vNode) val = vNode.textContent;
          while (out.length < idx) out.push('');
          out[idx] = val;
        });
        rows.push(out);
      });
      sheets.push({ name: names[i].name, rows: rows });
    }
    return sheets;
  }

  function renderTable(host, rows, opts) {
    var o = opts || {};
    var maxRows = o.maxRows || 500, maxCols = o.maxCols || 40;
    var body = rows.slice(0, maxRows);
    var width = Math.min(maxCols, body.reduce(function (m, r) { return Math.max(m, r.length); }, 0));
    var table = el('table', 'co-t');
    var thead = el('thead'), hr = el('tr');
    hr.appendChild(el('th', 'rh', '#'));
    for (var c = 0; c < width; c++) hr.appendChild(el('th', null, colName(c)));
    thead.appendChild(hr);
    table.appendChild(thead);
    var tb = el('tbody');
    body.forEach(function (r, ri) {
      var tr = el('tr');
      tr.appendChild(el('td', 'rh', String(ri + 1)));
      for (var ci = 0; ci < width; ci++) {
        var v = r[ci] == null ? '' : String(r[ci]);
        var td = el('td', /^-?\d+(\.\d+)?$/.test(v.trim()) ? 'num' : null, v);
        tr.appendChild(td);
      }
      tb.appendChild(tr);
    });
    table.appendChild(tb);
    var wrap = el('div', 'co-wrap');
    wrap.appendChild(table);
    host.appendChild(wrap);
    if (rows.length > maxRows) {
      host.appendChild(el('div', 'co-bar', 'بيتم عرض أول ' + maxRows + ' سطر من ' + rows.length + '.'));
    }
  }

  function colName(i) {
    var s = '';
    i = i + 1;
    while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }

  /* ---------------- العروض ---------------- */

  async function pptxSlides(bytes) {
    if (!root.CoreArchive) throw new Error('محتاج /archive.js لقراءة ملفات العرض');
    var listed = await root.CoreArchive.listBytes(bytes, 'slides.pptx');
    var slides = (listed.entries || [])
      .map(function (e) { return e.path; })
      .filter(function (p) { return /^ppt\/slides\/slide\d+\.xml$/.test(p); })
      .sort(function (a, b) {
        return Number(a.match(/(\d+)/)[1]) - Number(b.match(/(\d+)/)[1]);
      });
    var out = [];
    for (var i = 0; i < slides.length; i++) {
      var doc = xmlDoc(await root.CoreArchive.readBytes(bytes, slides[i]));
      var lines = Array.from(doc.getElementsByTagName('a:t')).map(function (t) { return t.textContent.trim(); }).filter(Boolean);
      out.push({ index: i + 1, title: lines[0] || ('شريحة ' + (i + 1)), lines: lines.slice(1) });
    }
    return out;
  }

  function renderSlides(host, slides) {
    slides.forEach(function (s) {
      var card = el('div', 'co-slide');
      card.appendChild(el('div', 'n', 'شريحة ' + s.index));
      card.appendChild(el('h3', null, s.title));
      s.lines.forEach(function (line) { card.appendChild(el('p', null, line)); });
      host.appendChild(card);
    });
  }

  /* ---------------- التصميمات الهندسية (DXF) ---------------- */

  function parseDxf(text) {
    var lines = text.split(/\r\n|\r|\n/);
    var pairs = [];
    for (var i = 0; i + 1 < lines.length; i += 2) {
      pairs.push([lines[i].trim(), lines[i + 1]]);
    }
    var ents = [], cur = null, inEntities = false, poly = null;
    pairs.forEach(function (p) {
      var code = p[0], val = p[1];
      if (code === '0') {
        var type = String(val).trim();
        if (type === 'SECTION') { cur = null; return; }
        if (type === 'ENDSEC') { inEntities = false; cur = null; return; }
        if (!inEntities) return;
        if (type === 'VERTEX') { if (poly) { cur = { type: 'VERTEX', pts: [] }; ents.push(cur); } return; }
        if (type === 'SEQEND') { poly = null; cur = null; return; }
        cur = { type: type, pts: [], a: {}, closed: false };
        ents.push(cur);
        if (type === 'POLYLINE') poly = cur;
        return;
      }
      if (code === '2' && String(val).trim() === 'ENTITIES') { inEntities = true; return; }
      if (!cur) return;
      var num = parseFloat(val);
      if (cur.type === 'LINE') {
        if (code === '10') cur.a.x1 = num;
        if (code === '20') cur.a.y1 = num;
        if (code === '11') cur.a.x2 = num;
        if (code === '21') cur.a.y2 = num;
      } else if (cur.type === 'LWPOLYLINE' || cur.type === 'POLYLINE') {
        if (code === '10') cur.pts.push([num, 0]);
        if (code === '20' && cur.pts.length) cur.pts[cur.pts.length - 1][1] = num;
        if (code === '70') cur.closed = (Number(val) & 1) === 1;
      } else if (cur.type === 'VERTEX') {
        if (code === '10') cur.pts.push([num, 0]);
        if (code === '20' && cur.pts.length) cur.pts[cur.pts.length - 1][1] = num;
      } else if (cur.type === 'CIRCLE' || cur.type === 'ARC') {
        if (code === '10') cur.a.cx = num;
        if (code === '20') cur.a.cy = num;
        if (code === '40') cur.a.r = num;
        if (code === '50') cur.a.s = num;
        if (code === '51') cur.a.e = num;
      } else if (cur.type === 'TEXT' || cur.type === 'MTEXT') {
        if (code === '10') cur.a.x = num;
        if (code === '20') cur.a.y = num;
        if (code === '1') cur.a.text = val;
        if (code === '40') cur.a.h = num;
      }
    });
    return ents;
  }

  function boundsOf(ents) {
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    function add(x, y) {
      if (!isFinite(x) || !isFinite(y)) return;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    ents.forEach(function (e) {
      if (e.type === 'LINE') { add(e.a.x1, e.a.y1); add(e.a.x2, e.a.y2); }
      else if (e.pts && e.pts.length) e.pts.forEach(function (p) { add(p[0], p[1]); });
      else if (e.type === 'CIRCLE' || e.type === 'ARC') {
        add(e.a.cx - e.a.r, e.a.cy - e.a.r); add(e.a.cx + e.a.r, e.a.cy + e.a.r);
      } else if (e.type === 'TEXT' || e.type === 'MTEXT') add(e.a.x, e.a.y);
    });
    if (!isFinite(minX)) { minX = 0; minY = 0; maxX = 100; maxY = 100; }
    return { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
  }

  function renderDxf(host, text, accent) {
    var ents = parseDxf(text);
    if (!ents.length) {
      host.appendChild(el('div', 'co-note', 'الملف مفيهوش رسم قابل للعرض. التحميل شغال من الزر فوق.'));
      return;
    }
    var b = boundsOf(ents);
    var W = 1200, H = 760, pad = 36;
    var sx = (W - pad * 2) / Math.max(1e-6, b.maxX - b.minX);
    var sy = (H - pad * 2) / Math.max(1e-6, b.maxY - b.minY);
    var s = Math.min(sx, sy);
    var ox = pad + ((W - pad * 2) - (b.maxX - b.minX) * s) / 2;
    var oy = pad + ((H - pad * 2) - (b.maxY - b.minY) * s) / 2;
    function X(x) { return ox + (x - b.minX) * s; }
    function Y(y) { return H - (oy + (y - b.minY) * s); }

    var cv = el('canvas', 'co-canvas');
    cv.width = W; cv.height = H;
    cv.style.width = '100%';
    cv.style.height = 'auto';
    cv.style.display = 'block';
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = accent || '#101114';
    ctx.lineWidth = 1.6;
    ents.forEach(function (e) {
      ctx.beginPath();
      if (e.type === 'LINE') { ctx.moveTo(X(e.a.x1), Y(e.a.y1)); ctx.lineTo(X(e.a.x2), Y(e.a.y2)); ctx.stroke(); }
      else if (e.pts && e.pts.length > 1) {
        ctx.moveTo(X(e.pts[0][0]), Y(e.pts[0][1]));
        for (var i = 1; i < e.pts.length; i++) ctx.lineTo(X(e.pts[i][0]), Y(e.pts[i][1]));
        if (e.closed) ctx.closePath();
        ctx.stroke();
      } else if (e.type === 'CIRCLE') { ctx.arc(X(e.a.cx), Y(e.a.cy), Math.max(0.5, e.a.r * s), 0, Math.PI * 2); ctx.stroke(); }
      else if (e.type === 'ARC') {
        var a1 = (e.a.s || 0) * Math.PI / 180, a2 = (e.a.e || 360) * Math.PI / 180;
        ctx.arc(X(e.a.cx), Y(e.a.cy), Math.max(0.5, e.a.r * s), -a2, -a1);
        ctx.stroke();
      } else if (e.type === 'TEXT' || e.type === 'MTEXT') {
        ctx.font = Math.min(26, Math.max(10, (e.a.h || 2.5) * s)) + 'px system-ui, sans-serif';
        ctx.fillStyle = accent || '#101114';
        ctx.fillText(String(e.a.text || ''), X(e.a.x), Y(e.a.y));
      }
    });
    host.appendChild(cv);
    host.appendChild(el('div', 'co-bar', ents.length + ' عنصر رسم'));
  }

  /* ---------------- الخطوط ---------------- */

  function renderFont(host, url, name) {
    var family = 'cofont' + Math.random().toString(36).slice(2, 8);
    var st = document.createElement('style');
    st.textContent = '@font-face{font-family:"' + family + '";src:url("' + url + '");font-display:swap}';
    document.head.appendChild(st);
    var box = el('div', 'co-spec');
    var big = el('div', 'big', 'أبجد هوز حطي كلمن سعفص قرشت');
    big.style.fontFamily = '"' + family + '", system-ui';
    box.appendChild(big);
    var latin = el('div', 'big', 'The quick brown fox jumps over the lazy dog');
    latin.style.fontFamily = '"' + family + '", system-ui';
    latin.style.fontSize = '26px';
    box.appendChild(latin);
    var sizes = el('div', 'row');
    [64, 40, 28, 20, 15].forEach(function (n) {
      var d = el('div');
      var s = el('div', null, 'Aa ١٢٣');
      s.style.fontFamily = '"' + family + '", system-ui';
      s.style.fontSize = n + 'px';
      s.style.color = '#101114';
      s.style.lineHeight = '1.2';
      d.appendChild(s);
      d.appendChild(el('div', null, n + 'px'));
      sizes.appendChild(d);
    });
    box.appendChild(sizes);
    host.appendChild(box);
    host.appendChild(el('div', 'co-bar', name ? name : ''));
  }

  /* ---------------- التركيب ---------------- */

  async function mount(host, opts) {
    css();
    var o = opts || {};
    host.innerHTML = '';
    var name = o.name || '';
    var kind = o.kind || kindOf(name, o.mime);
    var source = o.bytes != null ? o.bytes : o.url;
    var loading = el('div', 'co-load', 'بنفتح الملف…');
    host.appendChild(loading);

    try {
      var bytes = null;
      if (kind === 'font') {
        host.innerHTML = '';
        renderFont(host, o.url || '', name);
        return { kind: kind };
      }
      bytes = await bytesOf(source);
      host.innerHTML = '';

      if (kind === 'csv' || kind === 'tsv') {
        var rows = parseDelimited(textOf(bytes), kind === 'tsv' ? '\t' : ',');
        renderTable(host, rows, o);
        return { kind: kind, rows: rows };
      }
      if (kind === 'xlsx') {
        var sheets = await xlsxSheets(bytes);
        if (!sheets.length) throw new Error('مفيش صفحات في الملف');
        if (sheets.length === 1) {
          renderTable(host, sheets[0].rows, o);
        } else {
          var tabs = el('div', 'co-tabs');
          var body = el('div');
          sheets.forEach(function (sh, i) {
            var b = el('button', 'co-tab' + (i === 0 ? ' on' : ''), sh.name);
            b.onclick = function () {
              Array.from(tabs.children).forEach(function (x) { x.classList.remove('on'); });
              b.classList.add('on');
              body.innerHTML = '';
              renderTable(body, sh.rows, o);
            };
            tabs.appendChild(b);
          });
          host.appendChild(tabs);
          host.appendChild(body);
          renderTable(body, sheets[0].rows, o);
        }
        return { kind: kind, sheets: sheets };
      }
      if (kind === 'pptx') {
        var slides = await pptxSlides(bytes);
        if (!slides.length) throw new Error('مفيش شرائح في الملف');
        renderSlides(host, slides);
        return { kind: kind, slides: slides };
      }
      if (kind === 'dxf') {
        renderDxf(host, textOf(bytes), o.accent);
        return { kind: kind };
      }
      if (kind === 'unknown') {
        host.appendChild(el('div', 'co-note', 'الملف ده مش من نوع بيتعرض في المتصفح، بس التحميل شغال.'));
        return { kind: kind };
      }
      host.appendChild(el('div', 'co-note', fallbackNote(kind)));
      return { kind: kind };
    } catch (e) {
      host.innerHTML = '';
      var box = el('div', 'co-err');
      box.textContent = 'مقدرناش نعرض الملف ده: ' + (e && e.message ? e.message : e) + '. التحميل شغال من الزر فوق.';
      host.appendChild(box);
      return { kind: kind, error: String(e && e.message || e) };
    }
  }

  function fallbackNote(kind) {
    if (kind === 'xls') return 'ملفات Excel القديمة (xls) مش بتتقرأ في المتصفح. حوّلها لـ xlsx أو حمّلها من الزر فوق.';
    if (kind === 'ppt') return 'ملفات PowerPoint القديمة (ppt) مش بتتقرأ في المتصفح. حوّلها لـ pptx أو حمّلها من الزر فوق.';
    if (kind === 'key' || kind === 'numbers') return 'ملفات أبل (Keynote/Numbers) صيغتها مقفولة. حمّلها من الزر فوق وافتحها على جهاز أبل.';
    if (kind === 'psd') return 'ملف Photoshop طبقاته مش بتتعرض في المتصفح. حمّله من الزر فوق.';
    if (kind === 'ai') return 'ملف Illustrator/EPS محتاج برنامج تصميم. حمّله من الزر فوق.';
    if (kind === 'dwg') return 'ملف AutoCAD (dwg) مقفول. حوّله لـ dxf أو حمّله من الزر فوق.';
    if (kind === 'odf') return 'ملفات OpenDocument محتاجة تحويل لصيغة حديثة. حمّلها من الزر فوق.';
    return 'الملف اتحمّل، بس مش من نوع بيتعرض هنا.';
  }

  root.CoreOffice = {
    version: '1.0.0',
    kind: kindOf,
    mount: mount,
    csv: function (text) { return parseDelimited(text, ','); },
    tsv: function (text) { return parseDelimited(text, '\t'); },
    xlsx: async function (src) { return xlsxSheets(await bytesOf(src)); },
    pptx: async function (src) { return pptxSlides(await bytesOf(src)); },
    dxf: function (text) { return parseDxf(text); }
  };
})(typeof window !== 'undefined' ? window : this);
