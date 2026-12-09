/* CoreDocs 1.0 — قراءة وتعديل المستندات في المتصفح.
   تشتغل لوحدها على أي رابط أو بايتات أو نص، ومش محتاجة أي رابط من المنصة.
   الاستخدام:
     CoreDocs.mount(el, { url: '/book.docx' });                 // قراءة
     CoreDocs.mount(el, { bytes: buf, name: 'cv.docx', editable: true });
     CoreDocs.mount(el, { text: 'سطر أول\nسطر تاني' });
   كل الشكل متغيرات CSS: --cd-width و--cd-font و--cd-size و--cd-ink. */
(function (root) {
  'use strict';

  var CSS_ID = 'coredocs-css';
  var CSS = [
    '.cd{--cd-width:720px;--cd-ink:#1b1e23;--cd-mut:#6b7280;--cd-line:#e9ebef;--cd-accent:#0f766e;' +
      '--cd-font:"Calibri","Carlito",system-ui,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif;--cd-size:16.5px;' +
      'font-family:var(--cd-font);color:var(--cd-ink);direction:ltr;text-align:left}',
    '.cd-doc{max-width:var(--cd-width);margin:0 auto;font-size:var(--cd-size);line-height:1.9;word-wrap:break-word}',
    '.cd-doc[dir="rtl"],.cd-doc .rtl{direction:rtl;text-align:right}',
    '.cd-doc p{margin:0 0 .85em}',
    '.cd-doc h1,.cd-doc h2,.cd-doc h3,.cd-doc h4{line-height:1.45;margin:1.4em 0 .55em;font-weight:650}',
    '.cd-doc h1{font-size:1.85em}.cd-doc h2{font-size:1.5em}.cd-doc h3{font-size:1.25em}.cd-doc h4{font-size:1.1em}',
    '.cd-doc ul,.cd-doc ol{margin:0 0 .9em;padding-inline-start:1.6em}',
    '.cd-doc li{margin:.25em 0}',
    '.cd-doc table{border-collapse:collapse;width:100%;margin:1em 0;font-size:.95em}',
    '.cd-doc th,.cd-doc td{border:1px solid var(--cd-line);padding:8px 12px;text-align:start;vertical-align:top}',
    '.cd-doc th{background:#f8fafc;font-weight:650}',
    '.cd-doc blockquote{margin:1em 0;padding:.2em 1em;border-inline-start:3px solid var(--cd-line);color:var(--cd-mut)}',
    '.cd-doc pre{background:#f8fafc;border:1px solid var(--cd-line);border-radius:10px;padding:14px;overflow:auto;font-size:.9em}',
    '.cd-doc code{background:#f4f5f7;border-radius:5px;padding:1px 5px;font-size:.92em}',
    '.cd-doc hr{border:0;border-top:1px solid var(--cd-line);margin:1.6em 0}',
    '.cd-doc b,.cd-doc strong{font-weight:650}',
    '.cd-doc[contenteditable="true"]{outline:0}',
    '.cd-doc[contenteditable="true"]:focus{box-shadow:0 0 0 2px rgba(15,118,110,.12);border-radius:8px}',
    '.cd-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 22px}',
    '.cd-btn{appearance:none;border:1px solid var(--cd-line);background:#fff;color:var(--cd-ink);border-radius:10px;' +
      'padding:9px 16px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:7px}',
    '.cd-btn:hover{background:#fafbfc;border-color:#cfd4dc}',
    '.cd-btn.pri{background:var(--cd-accent);border-color:var(--cd-accent);color:#fff}',
    '.cd-btn.pri:hover{filter:brightness(1.06)}',
    '.cd-btn.on{background:#101114;border-color:#101114;color:#fff}',
    '.cd-note{color:var(--cd-mut);font-size:13.5px;line-height:1.9;border:1px dashed var(--cd-line);' +
      'border-radius:12px;padding:22px;text-align:center;max-width:var(--cd-width);margin:0 auto}',
    '.cd-load{color:var(--cd-mut);font-size:13px;text-align:center;padding:38px 0}'
  ].join('\n');

  function css() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement('style');
    s.id = CSS_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function kindOf(name, mime) {
    var n = String(name || '').toLowerCase(), m = String(mime || '').toLowerCase();
    if (/\.docx$/.test(n) || /wordprocessingml/.test(m)) return 'docx';
    if (/\.doc$/.test(n) || /msword/.test(m)) return 'doc';
    if (/\.rtf$/.test(n) || /rtf/.test(m)) return 'rtf';
    if (/\.(md|markdown)$/.test(n)) return 'md';
    if (/\.odt$/.test(n) || /opendocument\.text/.test(m)) return 'odt';
    if (/\.(txt|log|srt|vtt)$/.test(n) || /^text\//.test(m)) return 'txt';
    if (/\.xps$/.test(n)) return 'xps';
    return 'unknown';
  }

  async function bytesOf(src) {
    if (src instanceof Uint8Array) return src;
    if (src instanceof ArrayBuffer) return new Uint8Array(src);
    if (src instanceof Blob) return new Uint8Array(await src.arrayBuffer());
    if (typeof src === 'string') {
      var r = await fetch(src);
      if (!r.ok) throw new Error('تعذّر تحميل الملف (' + r.status + ')');
      return new Uint8Array(await r.arrayBuffer());
    }
    throw new Error('مصدر غير معروف');
  }

  function decode(bytes) {
    try { return new TextDecoder('utf-8').decode(bytes); }
    catch (e) { return new TextDecoder('windows-1256').decode(bytes); }
  }

  /* ---------- وورد ---------- */

  function runOf(node) {
    var text = '', b = false, i = false, u = false, strike = false;
    Array.prototype.forEach.call(node.childNodes, function (n) {
      if (n.nodeType !== 1) return;
      var ln = n.localName;
      if (ln === 'rPr') {
        Array.prototype.forEach.call(n.childNodes, function (p) {
          if (p.nodeType !== 1) return;
          var v = p.getAttribute('w:val') || p.getAttribute('val');
          var off = v === '0' || v === 'false';
          if (p.localName === 'b') b = !off;
          if (p.localName === 'i') i = !off;
          if (p.localName === 'u') u = !off;
          if (p.localName === 'strike') strike = !off;
        });
        return;
      }
      if (ln === 't') text += n.textContent;
      else if (ln === 'br') text += '\n';
      else if (ln === 'tab') text += '\t';
      else if (ln === 'r') {
        var inner = runOf(n);
        text += inner.text; b = b || inner.b; i = i || inner.i; u = u || inner.u; strike = strike || inner.strike;
      }
    });
    return { text: text, b: b, i: i, u: u, strike: strike };
  }

  function paraBlock(p) {
    var style = '', align = '', isList = false, level = 0;
    Array.prototype.forEach.call(p.childNodes, function (n) {
      if (n.nodeType !== 1 || n.localName !== 'pPr') return;
      Array.prototype.forEach.call(n.childNodes, function (c) {
        if (c.nodeType !== 1) return;
        if (c.localName === 'pStyle') style = String(c.getAttribute('w:val') || '');
        if (c.localName === 'jc') align = String(c.getAttribute('w:val') || '');
        if (c.localName === 'numPr') {
          isList = true;
          Array.prototype.forEach.call(c.childNodes, function (x) {
            if (x.localName === 'ilvl') level = Number(x.getAttribute('w:val') || 0);
          });
        }
      });
    });
    var runs = [];
    Array.prototype.forEach.call(p.childNodes, function (n) {
      if (n.nodeType !== 1) return;
      if (n.localName === 'r') runs.push(runOf(n));
      if (n.localName === 'hyperlink') {
        Array.prototype.forEach.call(n.childNodes, function (h) {
          if (h.nodeType === 1 && h.localName === 'r') runs.push(runOf(h));
        });
      }
    });
    var text = runs.map(function (r) { return r.text; }).join('');
    if (!text.trim() && !runs.length) return null;
    var m = /^Heading(\d)$/i.exec(style) || /^heading\s?(\d)$/i.exec(style);
    if (m) return { type: 'h', level: Math.min(4, Number(m[1])), runs: runs };
    if (/^Title$/i.test(style)) return { type: 'h', level: 1, runs: runs };
    if (isList) return { type: 'li', level: level, ordered: false, runs: runs };
    return { type: 'p', align: align, runs: runs };
  }

  function cellText(tc) {
    var parts = [];
    Array.prototype.forEach.call(tc.childNodes, function (n) {
      if (n.nodeType === 1 && n.localName === 'p') {
        var blk = paraBlock(n);
        if (blk) parts.push(blk.runs.map(function (r) { return r.text; }).join(''));
      }
    });
    return parts.join(' ').trim();
  }

  function tableBlock(tbl) {
    var rows = [];
    Array.prototype.forEach.call(tbl.childNodes, function (tr) {
      if (tr.nodeType !== 1 || tr.localName !== 'tr') return;
      var cells = [];
      Array.prototype.forEach.call(tr.childNodes, function (tc) {
        if (tc.nodeType === 1 && tc.localName === 'tc') cells.push(cellText(tc));
      });
      if (cells.length) rows.push(cells);
    });
    return rows.length ? { type: 'table', rows: rows } : null;
  }

  function docxBlocks(bytes) {
    if (!root.CoreArchive) throw new Error('محتاج /archive.js لقراءة ملفات وورد');
    return root.CoreArchive.readBytes(bytes, 'word/document.xml').then(function (xmlBytes) {
      var doc = new DOMParser().parseFromString(decode(xmlBytes), 'application/xml');
      var all = doc.getElementsByTagName('*'), body = null;
      for (var i = 0; i < all.length; i++) if (all[i].localName === 'body') { body = all[i]; break; }
      if (!body) return [];
      var blocks = [];
      Array.prototype.forEach.call(body.childNodes, function (n) {
        if (n.nodeType !== 1) return;
        var blk = null;
        if (n.localName === 'p') blk = paraBlock(n);
        else if (n.localName === 'tbl') blk = tableBlock(n);
        if (blk) blocks.push(blk);
      });
      return blocks;
    });
  }

  /* ---------- RTF ---------- */

  function rtfBlocks(text) {
    var out = [], runs = [], cur = '', b = false, i = false, u = false;
    var skip = 0, depth = 0, skipNames = { fonttbl: 1, colortbl: 1, stylesheet: 1, info: 1, pict: 1, header: 1, footer: 1, footnote: 1, object: 1 };
    function flushRun() {
      if (cur) runs.push({ text: cur, b: b, i: i, u: u });
      cur = '';
    }
    function flushPara() {
      flushRun();
      if (runs.length) out.push({ type: 'p', runs: runs });
      runs = [];
    }
    for (var k = 0; k < text.length; k++) {
      var ch = text[k];
      // جوّه مجموعة بنتخطاها (جدول الخطوط والألوان والأنماط) مانقراش ولا حرف.
      if (skip) {
        if (ch === '{') depth++;
        else if (ch === '}') { depth--; if (depth < skip) skip = 0; }
        continue;
      }
      if (ch === '{') { depth++; continue; }
      if (ch === '}') { depth--; if (skip && depth < skip) skip = 0; continue; }
      if (ch === '\\') {
        var rest = text.slice(k + 1);
        var m = /^([a-zA-Z]+)(-?\d+)? ?/.exec(rest);
        if (m) {
          var word = m[1], num = m[2];
          k += m[0].length;
          if (skipNames[word]) { skip = depth; continue; }
          if (word === 'par' || word === 'line') flushPara();
          else if (word === 'tab') cur += '\t';
          else if (word === 'b') { flushRun(); b = num !== '0'; }
          else if (word === 'i') { flushRun(); i = num !== '0'; }
          else if (word === 'ul') { flushRun(); u = num !== '0'; }
          else if (word === 'u') {
            var code = parseInt(num, 10);
            if (code < 0) code += 65536;
            cur += String.fromCharCode(code);
            if (rest[m[0].length] === '?') k += 1;
          } else if (word === 'plain') { flushRun(); b = i = u = false; }
          continue;
        }
        var nxt = rest[0];
        if (nxt === '\\' || nxt === '{' || nxt === '}') { cur += nxt; k += 1; continue; }
        if (nxt === "'") {
          var hex = rest.slice(1, 3);
          k += 3;
          try { cur += decode(new Uint8Array([parseInt(hex, 16)])); } catch (e) {}
          continue;
        }
        k += 1;
        continue;
      }
      if (ch === '\n' || ch === '\r') continue;
      cur += ch;
    }
    flushPara();
    return out;
  }

  /* ---------- نص ومارك داون ---------- */

  function textBlocks(text) {
    return text.split(/\r\n|\r|\n/).map(function (line) {
      if (!line.trim()) return null;
      return { type: 'p', runs: [{ text: line }] };
    }).filter(Boolean);
  }

  function mdInline(text) {
    var runs = [], re = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|`[^`]+`)/g, last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) runs.push({ text: text.slice(last, m.index) });
      var t = m[0];
      if (t.slice(0, 2) === '**' || t.slice(0, 2) === '__') runs.push({ text: t.slice(2, -2), b: true });
      else if (t[0] === '`') runs.push({ text: t.slice(1, -1) });
      else runs.push({ text: t.slice(1, -1), i: true });
      last = m.index + t.length;
    }
    if (last < text.length) runs.push({ text: text.slice(last) });
    return runs;
  }

  function mdBlocks(text) {
    var lines = text.split(/\r\n|\r|\n/), out = [], i = 0;
    while (i < lines.length) {
      var line = lines[i];
      if (/^```/.test(line)) {
        var buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
        i++;
        out.push({ type: 'code', text: buf.join('\n') });
        continue;
      }
      var h = /^(#{1,4})\s+(.*)$/.exec(line);
      if (h) { out.push({ type: 'h', level: h[1].length, runs: mdInline(h[2]) }); i++; continue; }
      if (/^\s*[-*+]\s+/.test(line)) { out.push({ type: 'li', runs: mdInline(line.replace(/^\s*[-*+]\s+/, '')) }); i++; continue; }
      if (/^\s*\d+[.)]\s+/.test(line)) { out.push({ type: 'li', ordered: true, runs: mdInline(line.replace(/^\s*\d+[.)]\s+/, '')) }); i++; continue; }
      if (/^\s*(---|___|\*\*\*)\s*$/.test(line)) { out.push({ type: 'hr' }); i++; continue; }
      if (!line.trim()) { i++; continue; }
      out.push({ type: 'p', runs: mdInline(line) });
      i++;
    }
    return out;
  }

  /* ---------- الرسم ---------- */

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function runsHtml(runs) {
    return (runs || []).map(function (r) {
      var t = esc(r.text).replace(/\n/g, '<br>').replace(/\t/g, '&nbsp;&nbsp;&nbsp;&nbsp;');
      if (r.b) t = '<strong>' + t + '</strong>';
      if (r.i) t = '<em>' + t + '</em>';
      if (r.u) t = '<u>' + t + '</u>';
      if (r.strike) t = '<s>' + t + '</s>';
      return t;
    }).join('');
  }

  function blocksHtml(blocks) {
    var html = '', listOpen = null;
    blocks.forEach(function (b) {
      if (b.type !== 'li' && listOpen) { html += '</' + listOpen + '>'; listOpen = null; }
      if (b.type === 'h') html += '<h' + b.level + '>' + runsHtml(b.runs) + '</h' + b.level + '>';
      else if (b.type === 'p') html += '<p' + (b.align === 'center' ? ' style="text-align:center"' : b.align === 'right' ? ' style="text-align:right"' : '') + '>' + runsHtml(b.runs) + '</p>';
      else if (b.type === 'li') {
        var tag = b.ordered ? 'ol' : 'ul';
        if (listOpen !== tag) { if (listOpen) html += '</' + listOpen + '>'; html += '<' + tag + '>'; listOpen = tag; }
        html += '<li>' + runsHtml(b.runs) + '</li>';
      } else if (b.type === 'table') {
        html += '<table>';
        b.rows.forEach(function (row, ri) {
          html += '<tr>';
          row.forEach(function (cell) {
            html += (ri === 0 ? '<th>' : '<td>') + esc(cell) + (ri === 0 ? '</th>' : '</td>');
          });
          html += '</tr>';
        });
        html += '</table>';
      } else if (b.type === 'code') html += '<pre><code>' + esc(b.text) + '</code></pre>';
      else if (b.type === 'hr') html += '<hr>';
    });
    if (listOpen) html += '</' + listOpen + '>';
    return html;
  }

  /* ---------- التركيب ---------- */

  async function read(host, opts) {
    var o = opts || {};
    css();
    var kind = o.kind || kindOf(o.name, o.mime);
    var blocks = [];
    if (o.text != null) {
      blocks = (kind === 'md' || /\.md$/i.test(o.name || '')) ? mdBlocks(String(o.text)) : textBlocks(String(o.text));
      return { kind: 'txt', blocks: blocks };
    }
    var bytes = await bytesOf(o.bytes != null ? o.bytes : o.url);
    if (kind === 'docx') blocks = await docxBlocks(bytes);
    else if (kind === 'rtf') blocks = rtfBlocks(decode(bytes));
    else if (kind === 'md') blocks = mdBlocks(decode(bytes));
    else if (kind === 'txt') blocks = textBlocks(decode(bytes));
    else if (kind === 'doc' || kind === 'odt' || kind === 'xps') {
      return { kind: kind, blocks: [], note: noteFor(kind) };
    } else {
      var guess = decode(bytes);
      blocks = /^[\x09\x0a\x0d\x20-\x7e\u0600-\u06FF]*$/.test(guess.slice(0, 400)) ? textBlocks(guess) : [];
      if (!blocks.length) return { kind: kind, blocks: [], note: noteFor(kind) };
    }
    if (!blocks.length) return { kind: kind, blocks: [], note: 'المستند فاضي أو مفيهوش نص.' };
    return { kind: kind, blocks: blocks };
  }

  function noteFor(kind) {
    if (kind === 'doc') return 'ملفات Word القديمة (doc) صيغتها مقفولة. حوّلها لـ docx أو نزّلها من الزر فوق.';
    if (kind === 'odt') return 'ملفات OpenDocument محتاجة تحويل لـ docx. نزّلها من الزر فوق.';
    if (kind === 'xps') return 'ملفات XPS مقفولة. نزّلها من الزر فوق.';
    return 'الملف مش نص قابل للعرض هنا. نزّله من الزر فوق.';
  }

  async function mount(host, opts) {
    var o = opts || {};
    css();
    host.innerHTML = '<div class="cd"><div class="cd-load">بنفتح المستند…</div></div>';
    var wrap = host.firstChild;

    if (o.toolbar) {
      var bar = document.createElement('div');
      bar.className = 'cd-bar';
      if (o.downloadUrl) {
        var dl = document.createElement('a');
        dl.className = 'cd-btn pri';
        dl.href = o.downloadUrl;
        dl.textContent = 'تحميل';
        bar.appendChild(dl);
      }
      if (o.editUrl && !o.editable) {
        var ed = document.createElement('a');
        ed.className = 'cd-btn';
        ed.href = o.editUrl;
        ed.textContent = 'تعديل';
        bar.appendChild(ed);
      }
      if (o.editable) {
        var tg = document.createElement('button');
        tg.className = 'cd-btn on';
        tg.textContent = 'تعديل مفعّل';
        tg.onclick = function () {
          var doc = wrap.querySelector('.cd-doc');
          if (!doc) return;
          var on = doc.getAttribute('contenteditable') === 'true';
          doc.setAttribute('contenteditable', on ? 'false' : 'true');
          tg.classList.toggle('on', !on);
          tg.textContent = on ? 'تعديل' : 'تعديل مفعّل';
          if (!on) doc.focus();
        };
        bar.appendChild(tg);

        var save = document.createElement('button');
        save.className = 'cd-btn';
        save.textContent = 'تنزيل النسخة المعدلة';
        save.onclick = function () {
          var doc = wrap.querySelector('.cd-doc');
          var text = doc ? doc.innerText : '';
          var name = (o.name || 'document').replace(/\.[^.]+$/, '') + '-edited.txt';
          var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = name;
          document.body.appendChild(a);
          a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
          if (o.onSave) o.onSave(text);
        };
        bar.appendChild(save);
      }
      wrap.appendChild(bar);
    }

    try {
      var res = await read(host, o);
      var ld = wrap.querySelector('.cd-load');
      if (ld) ld.remove();
      var doc = document.createElement('div');
      doc.className = 'cd-doc';
      if (o.dir) doc.setAttribute('dir', o.dir);
      if (res.note) {
        var n = document.createElement('div');
        n.className = 'cd-note';
        n.textContent = res.note;
        wrap.appendChild(n);
      } else {
        doc.innerHTML = blocksHtml(res.blocks);
        if (o.editable) doc.setAttribute('contenteditable', 'true');
        if (o.dir === 'rtl' || hasArabic(doc.textContent)) doc.setAttribute('dir', 'rtl');
        wrap.appendChild(doc);
      }
      if (o.onReady) o.onReady(res);
      return res;
    } catch (e) {
      var l2 = wrap.querySelector('.cd-load');
      if (l2) l2.remove();
      var err = document.createElement('div');
      err.className = 'cd-note';
      err.textContent = 'مقدرناش نفتح المستند: ' + (e && e.message ? e.message : e);
      wrap.appendChild(err);
      return { error: String(e && e.message || e) };
    }
  }

  function hasArabic(text) {
    return /[\u0600-\u06FF]/.test(String(text || '').slice(0, 600));
  }

  root.CoreDocs = {
    version: '1.0.0',
    kind: kindOf,
    mount: mount,
    read: read,
    docx: async function (src) { return docxBlocks(await bytesOf(src)); },
    rtf: function (text) { return rtfBlocks(String(text)); },
    text: function (text) { return textBlocks(String(text)); },
    markdown: function (text) { return mdBlocks(String(text)); },
    html: function (blocks) { return blocksHtml(blocks); }
  };
})(typeof window !== 'undefined' ? window : this);
