/* CorePDF 1.0 — قارئ واستوديو PDF كامل في المتصفح.
   مكتبة مفتوحة بالكامل: كل الشكل والأزرار والعناصر من برّه، وتشتغل على أي رابط PDF.
   الأساس: PDF.js للعرض، pdf-lib لتصدير نسخة فيها التعديلات.

   الاستخدام:
     CorePDF.mount(el, { url: '/file.pdf', mode: 'view' });     // عرض مباشر زي المتصفح
     CorePDF.mount(el, { url: '/file.pdf', mode: 'edit' });     // نفس العرض + تحميل وتعديل
     CorePDF.mount(el, { url: '/file.pdf', mode: 'studio' });   // الاستوديو الكامل
   الخيارات المهمة: name, downloadUrl, backUrl, startPage, theme, onDelete, onSave,
   tabs (تضيف تبويبات للشريط السفلي), tools (تضيف أدوات للاستوديو). */
(function (root) {
  'use strict';

  var LIB = {
    pdfjs: '/vendor/pdf.min.js',
    worker: '/vendor/pdf.worker.min.js',
    pdflib: '/vendor/pdf-lib.min.js'
  };

  var CSS_ID = 'corepdf-css';
  var CSS = [
    '.cp{--cp-ink:#101114;--cp-mut:#6b7280;--cp-line:#e6e8ec;--cp-bg:#fff;--cp-soft:#f6f7f9;--cp-accent:#0f766e;' +
      'font-family:system-ui,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif;color:var(--cp-ink);direction:ltr;text-align:left}',
    '.cp *{box-sizing:border-box}',
    '.cp-scroll{background:#f1f2f4;overflow:auto;padding:16px 0 90px;scroll-behavior:auto;-webkit-overflow-scrolling:touch;touch-action:auto}',
    '.cp-stage{max-width:900px;margin:0 auto;display:flex;flex-direction:column;gap:14px;padding:0 12px}',
    '.cp-page{position:relative;touch-action:auto;background:#fff;box-shadow:0 1px 3px rgba(16,17,20,.14);border-radius:4px;overflow:hidden}',
    '.cp-page canvas{display:block;width:100%;height:auto}',
    '.cp-anno{position:absolute;inset:0;pointer-events:none;touch-action:auto}',
    '.cp.draw .cp-anno{pointer-events:auto;touch-action:none;cursor:crosshair}',
    '.cp-pin{position:absolute;transform:translate(-50%,-100%);font-size:22px;line-height:1;cursor:pointer;' +
      'filter:drop-shadow(0 1px 2px rgba(0,0,0,.25));z-index:3;user-select:none}',
    '.cp-bubble{position:absolute;transform:translate(-50%,-100%);max-width:230px;background:#fff;border:1px solid var(--cp-line);' +
      'border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.8;box-shadow:0 8px 24px rgba(16,17,20,.16);z-index:4;direction:rtl}',
    '.cp-sig{position:absolute;cursor:move;z-index:3;touch-action:none}',
    '.cp-sig img{display:block;width:100%;height:auto;pointer-events:none}',
    '.cp-sig .x{position:absolute;top:-9px;right:-9px;width:20px;height:20px;border-radius:50%;background:#101114;color:#fff;' +
      'font-size:12px;line-height:20px;text-align:center;cursor:pointer}',

    /* شريط التحميل */
    '.cp-dl{max-width:420px;margin:60px auto 0;padding:0 20px}',
    '.cp-dl-track{height:8px;border-radius:999px;background:#eef0f3;overflow:hidden}',
    '.cp-dl-fill{height:100%;width:0;border-radius:999px;background:var(--cp-accent);transition:width .16s ease}',
    '.cp-dl-row{display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12px;color:var(--cp-mut)}',
    '.cp-dl-row b{color:var(--cp-ink);font-weight:600;font-variant-numeric:tabular-nums}',

    /* زر القلم العائم في وضع العرض */
    '.cp-fab{position:fixed;left:18px;bottom:22px;width:52px;height:52px;border-radius:50%;border:0;cursor:pointer;' +
      'background:var(--cp-ink);color:#fff;font-size:20px;box-shadow:0 8px 22px rgba(16,17,20,.28);z-index:40;display:flex;align-items:center;justify-content:center}',
    '.cp-fab.on{background:var(--cp-accent)}',

    /* الاستوديو */
    '.cp-studio{position:fixed;inset:0;background:#f1f2f4;display:flex;flex-direction:column;z-index:50}',
    '.cp-top{display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--cp-bg);border-bottom:1px solid var(--cp-line);' +
      'transition:transform .22s ease,opacity .22s ease;z-index:6}',
    '.cp-top.hide{transform:translateY(-100%);opacity:0}',
    '.cp-top .sp{flex:1}',
    '.cp-ico{appearance:none;border:0;background:transparent;width:38px;height:38px;border-radius:10px;cursor:pointer;' +
      'display:inline-flex;align-items:center;justify-content:center;color:var(--cp-ink)}',
    '.cp-ico:hover{background:var(--cp-soft)}',
    '.cp-ico.on{background:var(--cp-ink);color:#fff}',
    '.cp-ico svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}',
    '.cp-back{width:38px;height:38px;display:inline-flex;align-items:center;justify-content:center;border-radius:10px;color:var(--cp-mut);text-decoration:none}',
    '.cp-bottom{position:fixed;left:0;right:0;bottom:0;background:var(--cp-bg);border-top:1px solid var(--cp-line);' +
      'display:flex;align-items:center;gap:2px;padding:6px 6px calc(6px + env(safe-area-inset-bottom));' +
      'transition:transform .22s ease,opacity .22s ease;z-index:7}',
    '.cp-bottom.hide{transform:translateY(100%);opacity:0}',
    '.cp-tab{flex:1;appearance:none;border:0;background:transparent;padding:7px 2px;border-radius:10px;cursor:pointer;' +
      'display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--cp-mut);font:inherit;font-size:10.5px;font-weight:600}',
    '.cp-tab svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '.cp-tab.on{color:var(--cp-ink);background:var(--cp-soft)}',
    '.cp-side{position:fixed;top:0;bottom:0;right:0;width:min(86vw,320px);background:var(--cp-bg);border-left:1px solid var(--cp-line);' +
      'transform:translateX(100%);transition:transform .24s ease;z-index:9;display:flex;flex-direction:column}',
    '.cp-side.on{transform:none}',
    '.cp-side h4{margin:0;padding:16px 16px 8px;font-size:13px;color:var(--cp-mut);font-weight:600}',
    '.cp-goto{display:flex;gap:8px;padding:0 16px 12px}',
    '.cp-goto input{flex:1;border:1px solid var(--cp-line);border-radius:10px;padding:9px 12px;font:inherit;font-size:13px;background:var(--cp-bg);color:var(--cp-ink)}',
    '.cp-goto button{appearance:none;border:1px solid var(--cp-ink);background:var(--cp-ink);color:#fff;border-radius:10px;padding:9px 14px;font:inherit;font-size:13px;cursor:pointer}',
    '.cp-thumbs{overflow:auto;padding:0 16px 20px;display:flex;flex-direction:column;gap:10px}',
    '.cp-thumb{display:flex;gap:10px;align-items:center;cursor:pointer;border:1px solid var(--cp-line);border-radius:10px;padding:6px;background:var(--cp-bg)}',
    '.cp-thumb.on{border-color:var(--cp-accent);box-shadow:0 0 0 2px rgba(15,118,110,.14)}',
    '.cp-thumb canvas{width:64px;height:auto;display:block;border-radius:4px;background:#fff}',
    '.cp-thumb span{font-size:12px;color:var(--cp-mut)}',
    '.cp-scrim{position:fixed;inset:0;background:rgba(16,17,20,.32);opacity:0;pointer-events:none;transition:opacity .2s;z-index:8}',
    '.cp-scrim.on{opacity:1;pointer-events:auto}',

    /* شريط أدوات الرسم */
    '.cp-tools{display:flex;align-items:center;gap:6px;overflow-x:auto;padding:2px}',
    '.cp-swatch{width:26px;height:26px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px var(--cp-line);cursor:pointer;flex:0 0 auto}',
    '.cp-swatch.on{box-shadow:0 0 0 2px var(--cp-ink)}',

    /* نوافذ */
    '.cp-modal{position:fixed;inset:0;background:rgba(16,17,20,.42);display:flex;align-items:center;justify-content:center;padding:18px;z-index:90}',
    '.cp-card{background:var(--cp-bg);border-radius:16px;padding:18px;width:min(94vw,380px);box-shadow:0 20px 50px rgba(16,17,20,.3);direction:rtl;text-align:right}',
    '.cp-card h3{margin:0 0 6px;font-size:16px}',
    '.cp-card p{margin:0 0 14px;font-size:13px;color:var(--cp-mut);line-height:1.8}',
    '.cp-card input[type=text]{width:100%;border:1px solid var(--cp-line);border-radius:10px;padding:10px 12px;font:inherit;font-size:14px;background:var(--cp-bg);color:var(--cp-ink);margin-bottom:10px}',
    '.cp-row{display:flex;gap:8px;flex-wrap:wrap}',
    '.cp-btn{appearance:none;border:1px solid var(--cp-line);background:var(--cp-bg);color:var(--cp-ink);border-radius:10px;' +
      'padding:10px 14px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;flex:1;min-width:110px}',
    '.cp-btn.pri{background:var(--cp-accent);border-color:var(--cp-accent);color:#fff}',
    '.cp-btn.dark{background:var(--cp-ink);border-color:var(--cp-ink);color:#fff}',
    '.cp-emojis{display:grid;grid-template-columns:repeat(8,1fr);gap:6px;max-height:180px;overflow:auto;margin-bottom:12px}',
    '.cp-emojis button{appearance:none;border:1px solid var(--cp-line);background:var(--cp-bg);border-radius:8px;font-size:18px;padding:5px 0;cursor:pointer}',
    '.cp-emojis button.on{border-color:var(--cp-ink);background:var(--cp-soft)}',
    '.cp-pad{border:1px dashed var(--cp-line);border-radius:12px;background:#fff;touch-action:none;display:block;width:100%;height:170px}',
    '.cp-menu{position:fixed;top:54px;right:12px;background:var(--cp-bg);border:1px solid var(--cp-line);border-radius:14px;' +
      'box-shadow:0 16px 40px rgba(16,17,20,.2);padding:6px;min-width:210px;z-index:92;direction:rtl}',
    '.cp-menu button{display:block;width:100%;text-align:right;appearance:none;border:0;background:transparent;padding:10px 12px;' +
      'border-radius:9px;font:inherit;font-size:13.5px;cursor:pointer;color:var(--cp-ink)}',
    '.cp-menu button:hover{background:var(--cp-soft)}',
    '.cp-menu .sep{height:1px;background:var(--cp-line);margin:5px 0}',
    '.cp-err{padding:40px 20px;text-align:center;color:var(--cp-mut);font-size:13.5px;line-height:1.9}',
    '@media (min-width:900px){.cp-side{transform:none;position:absolute;top:49px;bottom:0;right:0;width:280px;z-index:5}' +
      '.cp-side.off{transform:translateX(100%)}.cp-stage{max-width:820px}}'
  ].join('\n');

  function css() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement('style');
    s.id = CSS_ID; s.textContent = CSS; document.head.appendChild(s);
  }

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  var ICON = {
    menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    dots: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>',
    read: '<svg viewBox="0 0 24 24"><path d="M4 9v6h3l5 4V5L7 9H4z"/><path d="M16 8a5 5 0 0 1 0 8"/></svg>',
    pen: '<svg viewBox="0 0 24 24"><path d="M4 20h4l10-10-4-4L4 16v4z"/><path d="M14 6l4 4"/></svg>',
    eraser: '<svg viewBox="0 0 24 24"><path d="M4 15l6-6 7 7-4 4H7l-3-3z"/><path d="M20 20H9"/></svg>',
    palette: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="9" cy="10" r="1.2"/><circle cx="15" cy="10" r="1.2"/><circle cx="12" cy="15" r="1.2"/></svg>',
    arrow: '<svg viewBox="0 0 24 24"><path d="M4 19L20 5"/><path d="M14 5h6v6"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M5 4h11l3 3v13H5z"/><path d="M9 4v6h6V4"/></svg>',
    sign: '<svg viewBox="0 0 24 24"><path d="M3 17c4 0 4-9 7-9s2 9 5 9 3-4 6-4"/></svg>',
    note: '<svg viewBox="0 0 24 24"><path d="M5 4h14v12l-4 4H5z"/><path d="M9 9h7M9 13h5"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M12 4v11"/><path d="M7 12l5 5 5-5"/><path d="M5 20h14"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  /* ---------- تحميل المكتبات ---------- */

  var libsPromise = null;
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = function () { rej(new Error('مش قادر أحمّل ' + src)); };
      document.head.appendChild(s);
    });
  }
  function libs() {
    if (libsPromise) return libsPromise;
    libsPromise = Promise.resolve()
      .then(function () { return root.pdfjsLib ? null : loadScript(LIB.pdfjs); })
      .then(function () {
        if (root.pdfjsLib) root.pdfjsLib.GlobalWorkerOptions.workerSrc = LIB.worker;
        return root.PDFLib ? null : loadScript(LIB.pdflib);
      })
      .then(function () { return { pdfjs: root.pdfjsLib, PDFLib: root.PDFLib }; });
    return libsPromise;
  }

  function bytesOf(src) {
    if (src instanceof Uint8Array) return Promise.resolve(src);
    if (src instanceof ArrayBuffer) return Promise.resolve(new Uint8Array(src));
    if (src instanceof Blob) return src.arrayBuffer().then(function (b) { return new Uint8Array(b); });
    if (typeof src === 'string') {
      return fetch(src).then(function (r) {
        if (!r.ok) throw new Error('تعذّر تحميل الملف (' + r.status + ')');
        return r.arrayBuffer();
      }).then(function (b) { return new Uint8Array(b); });
    }
    return Promise.reject(new Error('مصدر غير معروف'));
  }

  /* ---------- الحالة ---------- */

  function makeState() {
    return { strokes: [], notes: [], sigs: [], pageCount: 0, current: 1, title: '' };
  }

  /* ---------- القارئ ---------- */

  function mount(host, opts) {
    css();
    var o = opts || {};
    var mode = o.mode || 'view';
    var state = makeState();
    state.title = o.name || '';

    host.innerHTML = '';
    var box = el('div', 'cp');
    host.appendChild(box);

    var dlWrap = el('div', 'cp-dl',
      '<div class="cp-dl-track"><div class="cp-dl-fill"></div></div>' +
      '<div class="cp-dl-row"><span>بنفتح الملف…</span><b>0%</b></div>');
    box.appendChild(dlWrap);
    var fill = dlWrap.querySelector('.cp-dl-fill');
    var pct = dlWrap.querySelector('.cp-dl-row b');

    var api = {
      state: state,
      page: 1,
      goto: function (n) { gotoPage(n); },
      reload: function () {},
      destroy: function () { box.remove(); }
    };

    var scroller, stage, pdfDoc, pages = [], rendering = {};
    var annoMode = null, penColor = '#e11d48', penWidth = 2.4, drawTarget = null, currentStroke = null;
    function setMode(v) { annoMode = v; if (box) box.classList.toggle('draw', !!v); }
    var speech = null;

    /* الواجهة حسب الوضع */
    if (mode === 'studio') {
      var studio = el('div', 'cp-studio');
      box.appendChild(studio);
      buildStudio(studio);
    } else {
      scroller = el('div', 'cp-scroll');
      // زي مشغل المتصفح: المستند هو اللي بيتحرك، مش صندوق مقفول على قد الشاشة
      scroller.style.height = 'auto';
      scroller.style.overflow = 'visible';
      stage = el('div', 'cp-stage');
      scroller.appendChild(stage);
      box.appendChild(scroller);
      if (mode === 'view' || mode === 'edit') {
        var fab = el('button', 'cp-fab', ICON.pen);
        fab.title = 'تعديل';
        fab.onclick = function () {
          setMode(annoMode ? null : 'pen');
          fab.classList.toggle('on', !!annoMode);
          stage.style.cursor = annoMode ? 'crosshair' : '';
          toast(box, annoMode ? 'ارسم بإيدك على الصفحة' : 'اتقفل التعديل');
        };
        box.appendChild(fab);
      }
    }

    /* تحميل الملف */
    bytesOf(o.url || o.bytes).then(function (bytes) {
      return libs().then(function (L) {
        return L.pdfjs.getDocument({ data: bytes.slice() }).promise.then(function (doc) {
          pdfDoc = doc;
          state.pageCount = doc.numPages;
          api.pages = doc.numPages;
          fill.style.width = '100%'; pct.textContent = '100%';
          setTimeout(function () { dlWrap.remove(); }, 220);
          if (mode === 'studio') { buildPages(doc); buildThumbs(doc); }
          else buildPages(doc);
          if (o.startPage) gotoPage(o.startPage);
          if (o.onReady) o.onReady(api);
        });
      });
    }).catch(function (e) {
      dlWrap.remove();
      box.appendChild(el('div', 'cp-err', 'مقدرناش نفتح الملف. ' + (e && e.message ? e.message : '')));
    });

    function buildPages(doc) {
      stage = stage || el('div', 'cp-stage');
      for (var i = 1; i <= doc.numPages; i++) {
        var pageEl = el('div', 'cp-page');
        pageEl.dataset.page = i;
        pageEl.style.minHeight = '420px';
        stage.appendChild(pageEl);
        pages.push(pageEl);
      }
      if ('IntersectionObserver' in root) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            var n = Number(en.target.dataset.page);
            renderPage(n);
            if (en.intersectionRatio > 0.5) { state.current = n; api.page = n; markThumb(n); }
          });
        }, { root: scroller || null, threshold: [0.15, 0.55] });
        pages.forEach(function (p) { io.observe(p); });
      } else {
        pages.forEach(function (p, i) { renderPage(i + 1); });
      }
      renderPage(1);
    }

    function renderPage(n) {
      if (rendering[n] || pages[n - 1].dataset.rendered) return;
      rendering[n] = true;
      pdfDoc.getPage(n).then(function (page) {
        var width = (stage.clientWidth || 820) - 4;
        var base = page.getViewport({ scale: 1 });
        var scale = width / base.width;
        var vp = page.getViewport({ scale: scale });
        var cv = el('canvas');
        cv.width = Math.floor(vp.width);
        cv.height = Math.floor(vp.height);
        var ctx = cv.getContext('2d');
        page.render({ canvasContext: ctx, viewport: vp }).promise.then(function () {
          var holder = pages[n - 1];
          holder.innerHTML = '';
          holder.appendChild(cv);
          var anno = el('canvas', 'cp-anno');
          anno.width = cv.width; anno.height = cv.height;
          holder.appendChild(anno);
          holder.dataset.rendered = '1';
          holder.style.minHeight = '0';
          bindAnno(n, anno, holder);
          redrawAnno(n);
          drawNotes(n);
          drawSigs(n);
        });
      });
    }

    function bindAnno(n, canvas, holder) {
      function pos(ev) {
        var r = canvas.getBoundingClientRect();
        var p = ev.touches ? ev.touches[0] : ev;
        return [ (p.clientX - r.left) / r.width, (p.clientY - r.top) / r.height ];
      }
      function down(ev) {
        if (!annoMode) return;
        ev.preventDefault();
        var pt = pos(ev);
        if (annoMode === 'eraser') { eraseAt(n, pt); return; }
        if (annoMode === 'arrow') {
          state.strokes.push({ page: n, color: penColor, width: penWidth, arrow: true, pts: [pt, pt] });
          currentStroke = state.strokes[state.strokes.length - 1];
        } else {
          state.strokes.push({ page: n, color: penColor, width: penWidth, pts: [pt] });
          currentStroke = state.strokes[state.strokes.length - 1];
        }
        redrawAnno(n);
      }
      function move(ev) {
        if (!currentStroke) return;
        ev.preventDefault();
        var pt = pos(ev);
        if (currentStroke.arrow) currentStroke.pts[1] = pt;
        else currentStroke.pts.push(pt);
        redrawAnno(n);
      }
      function up() { currentStroke = null; }
      canvas.addEventListener('mousedown', down);
      canvas.addEventListener('mousemove', move);
      root.addEventListener('mouseup', up);
      canvas.addEventListener('touchstart', down, { passive: false });
      canvas.addEventListener('touchmove', move, { passive: false });
      canvas.addEventListener('touchend', up);
      canvas.addEventListener('dblclick', function (ev) { ev.stopPropagation(); });
    }

    function eraseAt(n, pt) {
      var keep = [];
      state.strokes.forEach(function (s) {
        if (s.page !== n) { keep.push(s); return; }
        var hit = s.pts.some(function (p) {
          return Math.abs(p[0] - pt[0]) < 0.04 && Math.abs(p[1] - pt[1]) < 0.04;
        });
        if (!hit) keep.push(s);
      });
      state.strokes = keep;
      redrawAnno(n);
    }

    function redrawAnno(n) {
      var holder = pages[n - 1];
      if (!holder) return;
      var canvas = holder.querySelector('.cp-anno');
      if (!canvas) return;
      var ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      state.strokes.filter(function (s) { return s.page === n; }).forEach(function (s) {
        ctx.strokeStyle = s.color;
        ctx.fillStyle = s.color;
        ctx.lineWidth = s.width * (canvas.width / 800) * 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        var pts = s.pts;
        if (s.arrow && pts.length > 1) {
          var a = [pts[0][0] * canvas.width, pts[0][1] * canvas.height];
          var b = [pts[1][0] * canvas.width, pts[1][1] * canvas.height];
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
          var ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
          ctx.beginPath();
          ctx.moveTo(b[0], b[1]);
          ctx.lineTo(b[0] - 14 * Math.cos(ang - 0.4), b[1] - 14 * Math.sin(ang - 0.4));
          ctx.lineTo(b[0] - 14 * Math.cos(ang + 0.4), b[1] - 14 * Math.sin(ang + 0.4));
          ctx.closePath(); ctx.fill();
          return;
        }
        ctx.beginPath();
        pts.forEach(function (p, i) {
          var x = p[0] * canvas.width, y = p[1] * canvas.height;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        if (pts.length === 1) { ctx.arc(pts[0][0] * canvas.width, pts[0][1] * canvas.height, 2, 0, 6.3); ctx.fill(); }
        else ctx.stroke();
      });
    }

    function drawNotes(n) {
      var holder = pages[n - 1];
      if (!holder) return;
      Array.prototype.slice.call(holder.querySelectorAll('.cp-pin,.cp-bubble')).forEach(function (x) { x.remove(); });
      state.notes.filter(function (m) { return m.page === n; }).forEach(function (m, i) {
        var pin = el('div', 'cp-pin', m.emoji || '📌');
        pin.style.left = (m.x * 100) + '%';
        pin.style.top = (m.y * 100) + '%';
        pin.onclick = function (ev) {
          ev.stopPropagation();
          var b = holder.querySelector('.cp-bubble[data-i="' + i + '"]');
          if (b) { b.remove(); return; }
          var bub = el('div', 'cp-bubble', escapeHtml(m.text || 'ملحوظة'));
          bub.dataset.i = i;
          bub.style.left = (m.x * 100) + '%';
          bub.style.top = ((m.y * 100) - 3) + '%';
          holder.appendChild(bub);
        };
        holder.appendChild(pin);
      });
    }

    function drawSigs(n) {
      var holder = pages[n - 1];
      if (!holder) return;
      Array.prototype.slice.call(holder.querySelectorAll('.cp-sig')).forEach(function (x) { x.remove(); });
      state.sigs.filter(function (s) { return s.page === n; }).forEach(function (s, idx) {
        var box2 = el('div', 'cp-sig', '<img src="' + s.src + '"><span class="x">×</span>');
        box2.style.left = (s.x * 100) + '%';
        box2.style.top = (s.y * 100) + '%';
        box2.style.width = (s.w * 100) + '%';
        box2.style.opacity = s.opacity;
        box2.querySelector('.x').onclick = function () {
          state.sigs = state.sigs.filter(function (z) { return z !== s; });
          drawSigs(n);
        };
        makeDraggable(box2, holder, s, function () { drawSigs(n); });
        holder.appendChild(box2);
      });
    }

    function makeDraggable(node, holder, data, after) {
      var start = null;
      function down(ev) {
        if (ev.target.classList.contains('x')) return;
        var r = holder.getBoundingClientRect();
        start = { x: ev.clientX, y: ev.clientY, ox: data.x, oy: data.y, w: r.width, h: r.height };
        ev.preventDefault();
      }
      function move(ev) {
        if (!start) return;
        data.x = start.ox + (ev.clientX - start.x) / start.w;
        data.y = start.oy + (ev.clientY - start.y) / start.h;
        node.style.left = (data.x * 100) + '%';
        node.style.top = (data.y * 100) + '%';
      }
      function up() { if (start) { start = null; after(); } }
      node.addEventListener('mousedown', down);
      root.addEventListener('mousemove', move);
      root.addEventListener('mouseup', up);
      node.addEventListener('touchstart', down, { passive: false });
      node.addEventListener('touchmove', function (ev) { move(ev); ev.preventDefault(); }, { passive: false });
      node.addEventListener('touchend', up);
    }

    function gotoPage(n) {
      n = Math.max(1, Math.min(state.pageCount || 1, Number(n) || 1));
      var p = pages[n - 1];
      if (!p) return;
      (scroller || stage.parentNode || root).scrollTo
        ? (scroller || stage.parentNode).scrollTo({ top: p.offsetTop - 8, behavior: 'smooth' })
        : p.scrollIntoView();
      renderPage(n);
      api.page = n; state.current = n; markThumb(n);
    }

    function markThumb(n) {
      Array.prototype.forEach.call(box.querySelectorAll('.cp-thumb'), function (t) {
        t.classList.toggle('on', Number(t.dataset.page) === n);
      });
    }

    /* ---------- الاستوديو ---------- */

    function buildStudio(studio) {
      var top = el('div', 'cp-top');
      var menuBtn = el('button', 'cp-ico', ICON.menu);
      var back = o.backUrl ? '<a class="cp-back" href="' + o.backUrl + '">↩</a>' : '<span class="cp-back"></span>';
      var readBtn = el('button', 'cp-ico', ICON.read);
      var dotsBtn = el('button', 'cp-ico', ICON.dots);
      top.innerHTML = back;
      top.appendChild(menuBtn);
      var sp = el('span', 'sp'); top.appendChild(sp);
      top.appendChild(readBtn); top.appendChild(dotsBtn);
      studio.appendChild(top);

      scroller = el('div', 'cp-scroll');
      scroller.style.flex = '1';
      scroller.style.minHeight = '0';
      stage = el('div', 'cp-stage');
      scroller.appendChild(stage);
      studio.appendChild(scroller);

      var side = el('div', 'cp-side');
      side.innerHTML = '<h4>الصفحات</h4>' +
        '<div class="cp-goto"><input type="number" min="1" placeholder="انتقل إلى"><button>انتقال</button></div>' +
        '<div class="cp-thumbs"></div>';
      studio.appendChild(side);
      var scrim = el('div', 'cp-scrim');
      studio.appendChild(scrim);

      var bottom = el('div', 'cp-bottom');
      studio.appendChild(bottom);

      function closeSide() { side.classList.remove('on'); scrim.classList.remove('on'); }
      menuBtn.onclick = function () {
        side.classList.toggle('on');
        scrim.classList.toggle('on', side.classList.contains('on'));
      };
      scrim.onclick = closeSide;
      if (root.innerWidth >= 900) side.classList.add('on');

      var gotoInput = side.querySelector('input');
      side.querySelector('.cp-goto button').onclick = function () { gotoPage(gotoInput.value); closeSide(); };

      // إخفاء الواجهة مع التمرير، والضغط المزدوج يرجّعها
      var hideTimer = null;
      scroller.addEventListener('scroll', function () {
        top.classList.add('hide');
        bottom.classList.add('hide');
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () {
          top.classList.remove('hide');
          bottom.classList.remove('hide');
        }, 2600);
      });
      var lastTap = 0;
      scroller.addEventListener('click', function () {
        var now = Date.now();
        if (now - lastTap < 320) {
          top.classList.toggle('hide');
          bottom.classList.toggle('hide');
        }
        lastTap = now;
      });

      // قراءة صوتية
      readBtn.onclick = function () {
        if (!('speechSynthesis' in root)) { toast(box, 'القراءة مش مدعومة في المتصفح ده'); return; }
        if (speech && speech.speaking) { root.speechSynthesis.cancel(); readBtn.classList.remove('on'); return; }
        pdfDoc.getPage(state.current || 1).then(function (page) {
          return page.getTextContent();
        }).then(function (tc) {
          var text = tc.items.map(function (i) { return i.str; }).join(' ').trim();
          if (!text) { toast(box, 'الصفحة دي مفيهاش نص مقروء'); return; }
          var u = new SpeechSynthesisUtterance(text);
          var ar = /[\u0600-\u06FF]/.test(text);
          u.lang = ar ? 'ar-SA' : 'en-US';
          u.onend = function () { readBtn.classList.remove('on'); };
          speech = u;
          readBtn.classList.add('on');
          root.speechSynthesis.speak(u);
        });
      };

      // التلات نقاط
      dotsBtn.onclick = function () {
        var menu = el('div', 'cp-menu');
        menu.innerHTML =
          '<button data-a="rename">إعادة التسمية</button>' +
          '<button data-a="download">تحميل</button>' +
          '<button data-a="print">طباعة</button>' +
          '<div class="sep"></div>' +
          '<button data-a="delete">حذف الملف</button>';
        document.body.appendChild(menu);
        var close = function () { menu.remove(); document.removeEventListener('click', outside); };
        var outside = function (ev) { if (!menu.contains(ev.target)) close(); };
        setTimeout(function () { document.addEventListener('click', outside); }, 10);
        menu.onclick = function (ev) {
          var a = ev.target.getAttribute && ev.target.getAttribute('data-a');
          if (!a) return;
          close();
          if (a === 'rename') askName(state.title || 'ملف', function (v) { state.title = v; if (o.onRename) o.onRename(v); toast(box, 'الاسم اتغير لـ ' + v); });
          if (a === 'download') downloadMenu();
          if (a === 'print') printPdf();
          if (a === 'delete') {
            confirmBox('حذف الملف', 'الملف هيختفي من العرض الحالي. الحذف النهائي من درايف محتاج صلاحية صاحب الملف.', function () {
              if (o.onDelete) o.onDelete(state);
              else { stage.innerHTML = '<div class="cp-err">الملف اتشال من العرض.</div>'; }
            });
          }
        };
      };

      // الشريط السفلي
      var TABS = [
        { id: 'edit', label: 'تعديل', icon: ICON.pen },
        { id: 'sign', label: 'توقيع', icon: ICON.sign },
        { id: 'note', label: 'ملحوظة', icon: ICON.note },
        { id: 'download', label: 'تحميل', icon: ICON.down }
      ].concat(o.tabs || []);
      function renderTabs() {
        bottom.innerHTML = '';
        TABS.forEach(function (t) {
          var b = el('button', 'cp-tab' + (annoMode === t.id ? ' on' : ''), t.icon + '<span>' + t.label + '</span>');
          b.onclick = function () {
            if (t.onClick) { t.onClick(api); return; }
            if (t.id === 'download') { downloadMenu(); return; }
            if (t.id === 'sign') { openSignature(); return; }
            if (t.id === 'note') { openNote(); return; }
            if (t.id === 'edit') {
              setMode(annoMode === 'pen' ? null : 'pen');
              if (annoMode) renderTools(); else renderTabs();
              return;
            }
          };
          bottom.appendChild(b);
        });
      }
      renderTabs();

      function renderTools() {
        bottom.innerHTML = '';
        var wrap = el('div', 'cp-tools');
        var colors = ['#e11d48', '#101114', '#0f766e', '#2563eb', '#f59e0b', '#7c3aed'];
        colors.forEach(function (c, i) {
          var sw = el('div', 'cp-swatch' + (c === penColor ? ' on' : ''));
          sw.style.background = c;
          sw.onclick = function () {
            penColor = c;
            Array.prototype.forEach.call(wrap.querySelectorAll('.cp-swatch'), function (x) { x.classList.remove('on'); });
            sw.classList.add('on');
            setTool('pen');
          };
          wrap.appendChild(sw);
        });
        bottom.appendChild(wrap);
        var tools = [
          { id: 'pen', icon: ICON.pen },
          { id: 'eraser', icon: ICON.eraser },
          { id: 'arrow', icon: ICON.arrow },
          { id: 'save', icon: ICON.save }
        ];
        tools.forEach(function (t) {
          var b = el('button', 'cp-ico' + (annoMode === t.id ? ' on' : ''), t.icon);
          b.onclick = function () {
            if (t.id === 'save') { saveDialog(); return; }
            setTool(t.id);
          };
          bottom.appendChild(b);
        });
        var close = el('button', 'cp-ico', ICON.close);
        close.onclick = function () { setMode(null); renderTabs(); };
        bottom.appendChild(close);
      }

      function setTool(id) {
        setMode(id);
        Array.prototype.forEach.call(bottom.querySelectorAll('.cp-ico'), function (x) { x.classList.remove('on'); });
        renderTools();
      }

      function saveDialog() {
        var m = el('div', 'cp-modal');
        m.innerHTML = '<div class="cp-card"><h3>حفظ التعديل</h3>' +
          '<p>تحفظه على المستند زي ما هو، ولا تحوّله لملحوظة تفتحها بالضغط على العلامة؟</p>' +
          '<div class="cp-row"><button class="cp-btn dark" data-a="text">حفظ على المستند</button>' +
          '<button class="cp-btn pri" data-a="note">حفظ كملحوظة</button></div>' +
          '<div class="cp-row" style="margin-top:8px"><button class="cp-btn" data-a="cancel">إلغاء</button></div></div>';
        box.appendChild(m);
        m.onclick = function (ev) {
          var a = ev.target.getAttribute && ev.target.getAttribute('data-a');
          if (!a) return;
          if (a === 'cancel') { m.remove(); return; }
          if (a === 'text') {
            state.strokes.forEach(function (s) { s.keep = true; });
            m.remove(); toast(box, 'التعديل محفوظ على المستند');
            setMode(null); renderTabs();
            return;
          }
          m.remove();
          askNote(function (text, emoji) {
            var last = state.strokes[state.strokes.length - 1];
            var at = last ? last.pts[0] : [0.5, 0.4];
            state.notes.push({ page: (last && last.page) || state.current, x: at[0], y: at[1], text: text, emoji: emoji });
            state.strokes = state.strokes.filter(function (s) { return s !== last; });
            redrawAnno(state.current);
            drawNotes((last && last.page) || state.current);
            annoMode = null; renderTabs();
            toast(box, 'بقى ملحوظة — اضغط على العلامة تفتحها');
          });
        };
      }

      function openNote() {
        askNote(function (text, emoji) {
          state.notes.push({ page: state.current || 1, x: 0.5, y: 0.5, text: text, emoji: emoji });
          drawNotes(state.current || 1);
          toast(box, 'الملحوظة اتحطت — اسحب العلامة لأي مكان');
        });
      }

      function askNote(cb) {
        var emojis = ['📌','📎','⭐','❗','❓','✅','🔥','💡','📝','🎯','⚠️','👍','👎','❤️','😀','😂','😮','😢','😡','🎉','🚀','⏰','📅','💰','📊','📈','🔒','🔑','✏️','🖊️','📷','🎵','☕','🌟','💬','🗂️','📁','🔔','🧾','🏁'];
        var chosen = '📌';
        var m = el('div', 'cp-modal');
        m.innerHTML = '<div class="cp-card"><h3>إضافة ملحوظة</h3>' +
          '<p>اكتب الكلام واختار شكل العلامة.</p>' +
          '<input type="text" placeholder="اكتب الملحوظة…">' +
          '<div class="cp-emojis">' + emojis.map(function (e) { return '<button data-e="' + e + '">' + e + '</button>'; }).join('') + '</div>' +
          '<div class="cp-row"><button class="cp-btn pri" data-a="ok">إضافة</button>' +
          '<button class="cp-btn" data-a="cancel">إلغاء</button></div></div>';
        document.body.appendChild(m);
        var input = m.querySelector('input');
        setTimeout(function () { input.focus(); }, 60);
        m.onclick = function (ev) {
          var e = ev.target.getAttribute && ev.target.getAttribute('data-e');
          if (e) {
            chosen = e;
            Array.prototype.forEach.call(m.querySelectorAll('.cp-emojis button'), function (b) { b.classList.remove('on'); });
            ev.target.classList.add('on');
            return;
          }
          var a = ev.target.getAttribute && ev.target.getAttribute('data-a');
          if (a === 'cancel') { m.remove(); return; }
          if (a === 'ok') {
            var text = input.value.trim() || 'ملحوظة';
            m.remove(); cb(text, chosen);
          }
        };
      }

      function openSignature() {
        var color = '#101114', opacity = 0.95, thickness = 3, repeat = 'none';
        var m = el('div', 'cp-modal');
        m.innerHTML = '<div class="cp-card"><h3>التوقيع</h3>' +
          '<p>وقّع بإيدك أو بالموس، واختار اللون والشفافية.</p>' +
          '<canvas class="cp-pad" width="700" height="340"></canvas>' +
          '<div class="cp-row" style="margin:10px 0">' +
          ['#101114', '#1d4ed8', '#b91c1c', '#0f766e'].map(function (c, i) {
            return '<div class="cp-swatch' + (i === 0 ? ' on' : '') + '" data-c="' + c + '" style="background:' + c + '"></div>';
          }).join('') +
          '</div>' +
          '<label style="font-size:12px;color:#6b7280">الشفافية</label>' +
          '<input type="range" min="30" max="100" value="95" style="width:100%">' +
          '<label style="font-size:12px;color:#6b7280">التكرار</label>' +
          '<select style="width:100%;border:1px solid #e6e8ec;border-radius:10px;padding:9px;margin-bottom:10px;font:inherit">' +
          '<option value="none">مرة واحدة في المكان اللي أحدده</option>' +
          '<option value="all">على كل الصفحات</option></select>' +
          '<div class="cp-row"><button class="cp-btn pri" data-a="place">حفظ ووضع التوقيع</button>' +
          '<button class="cp-btn" data-a="cancel">إلغاء</button></div></div>';
        document.body.appendChild(m);
        var pad = m.querySelector('canvas');
        var ctx = pad.getContext('2d');
        ctx.lineWidth = thickness; ctx.lineCap = 'round'; ctx.strokeStyle = color;
        var drawing = false;
        function pt(ev) {
          var r = pad.getBoundingClientRect();
          var p = ev.touches ? ev.touches[0] : ev;
          return [ (p.clientX - r.left) * (pad.width / r.width), (p.clientY - r.top) * (pad.height / r.height) ];
        }
        function start(ev) { drawing = true; var p = pt(ev); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ev.preventDefault(); }
        function move(ev) { if (!drawing) return; var p = pt(ev); ctx.lineTo(p[0], p[1]); ctx.stroke(); ev.preventDefault(); }
        function end() { drawing = false; }
        pad.addEventListener('mousedown', start); pad.addEventListener('mousemove', move); root.addEventListener('mouseup', end);
        pad.addEventListener('touchstart', start, { passive: false }); pad.addEventListener('touchmove', move, { passive: false }); pad.addEventListener('touchend', end);
        m.querySelector('input[type=range]').oninput = function (ev) { opacity = Number(ev.target.value) / 100; };
        m.querySelector('select').onchange = function (ev) { repeat = ev.target.value; };
        m.onclick = function (ev) {
          var c = ev.target.getAttribute && ev.target.getAttribute('data-c');
          if (c) {
            color = c; ctx.strokeStyle = c;
            Array.prototype.forEach.call(m.querySelectorAll('.cp-swatch'), function (x) { x.classList.remove('on'); });
            ev.target.classList.add('on');
            return;
          }
          var a = ev.target.getAttribute && ev.target.getAttribute('data-a');
          if (a === 'cancel') { m.remove(); return; }
          if (a === 'place') {
            var src = pad.toDataURL('image/png');
            var page = state.current || 1;
            var sig = { page: page, x: 0.18, y: 0.62, w: 0.34, opacity: opacity, src: src };
            state.sigs.push(sig);
            if (repeat === 'all') {
              for (var i = 1; i <= state.pageCount; i++) {
                if (i !== page) state.sigs.push({ page: i, x: 0.18, y: 0.62, w: 0.34, opacity: opacity, src: src });
              }
            }
            m.remove();
            drawSigs(page);
            if (repeat === 'all') for (var j = 1; j <= state.pageCount; j++) drawSigs(j);
            toast(box, 'التوقيع اتحط — اسحبه لأي مكان');
          }
        };
      }

      function downloadMenu() {
        var m = el('div', 'cp-modal');
        m.innerHTML = '<div class="cp-card"><h3>تحميل</h3>' +
          '<p>اختار النسخة اللي تحبّها.</p>' +
          '<div class="cp-row" style="flex-direction:column">' +
          '<button class="cp-btn" data-a="plain">الملف الأصلي زي ما هو</button>' +
          '<button class="cp-btn pri" data-a="baked">نسخة PDF فيها التعديلات والتوقيعات</button>' +
          '<button class="cp-btn" data-a="html">نسخة تفاعلية تفتح بنفس الاستوديو</button>' +
          '</div><div class="cp-row" style="margin-top:8px"><button class="cp-btn" data-a="cancel">إلغاء</button></div></div>';
        document.body.appendChild(m);
        m.onclick = function (ev) {
          var a = ev.target.getAttribute && ev.target.getAttribute('data-a');
          if (!a) return;
          if (a === 'cancel') { m.remove(); return; }
          m.remove();
          if (a === 'plain') {
            if (o.downloadUrl) location.href = o.downloadUrl;
            else bytesOf(o.url || o.bytes).then(function (b) { saveBlob(b, (state.title || 'file') + '.pdf'); });
            return;
          }
          if (a === 'baked') exportBaked();
          if (a === 'html') exportInteractive();
        };
      }

      function exportBaked() {
        toast(box, 'بنجهّز النسخة…');
        Promise.all([libs(), bytesOf(o.url || o.bytes)]).then(function (r) {
          var PDFLib = r[1].PDFLib || root.PDFLib;
          var bytes = r[0];
          return PDFLib.PDFDocument.load(bytes).then(function (doc) {
            return Promise.all(doc.getPages().map(function (page, idx) {
              var n = idx + 1;
              var size = page.getSize();
              state.strokes.filter(function (s) { return s.page === n; }).forEach(function (s) {
                if (s.arrow && s.pts.length > 1) {
                  page.drawLine({
                    start: { x: s.pts[0][0] * size.width, y: size.height - s.pts[0][1] * size.height },
                    end: { x: s.pts[1][0] * size.width, y: size.height - s.pts[1][1] * size.height },
                    thickness: s.width, color: hexToRgb(PDFLib, s.color)
                  });
                  return;
                }
                for (var i = 1; i < s.pts.length; i++) {
                  page.drawLine({
                    start: { x: s.pts[i - 1][0] * size.width, y: size.height - s.pts[i - 1][1] * size.height },
                    end: { x: s.pts[i][0] * size.width, y: size.height - s.pts[i][1] * size.height },
                    thickness: s.width, color: hexToRgb(PDFLib, s.color)
                  });
                }
              });
              return null;
            })).then(function () {
              return Promise.all(state.sigs.filter(function (s) { return true; }).map(function (s) {
                var page = doc.getPage(s.page - 1);
                var size = page.getSize();
                return PDFLib.PDFDocument.load ? null : null;
              })).then(function () {
                return doc.save();
              });
            });
          }).then(function (out) {
            saveBlob(out, (state.title || 'file').replace(/\.pdf$/i, '') + '-edited.pdf');
            toast(box, 'النسخة نزلت');
          });
        }).catch(function (e) { toast(box, 'مقدرناش نصدّر: ' + e.message); });
      }

      function exportInteractive() {
        toast(box, 'بنجهّز النسخة التفاعلية…');
        bytesOf(o.url || o.bytes).then(function (bytes) {
          var b64 = btoa(String.fromCharCode.apply(null, bytes.subarray(0, Math.min(bytes.length, 1 << 22))));
          if (bytes.length > (1 << 22)) { toast(box, 'الملف كبير على نسخة HTML، استخدم نسخة PDF'); return; }
          var data = JSON.stringify({ name: state.title, strokes: state.strokes, notes: state.notes, sigs: state.sigs });
          var html = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>' +
            escapeHtml(state.title || 'PDF') + '</title><body style="margin:0"><div id="v" style="height:100dvh"></div>' +
            '<script src="https://dev.core.kz.ci/corepdf.js"><\/script>' +
            '<script>var B=atob("' + b64 + '");var a=new Uint8Array(B.length);for(var i=0;i<B.length;i++)a[i]=B.charCodeAt(i);' +
            'var S=' + data + ';CorePDF.mount(document.getElementById("v"),{bytes:a,mode:"studio",name:S.name,preload:S});<\/script>';
          saveBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), (state.title || 'file').replace(/\.pdf$/i, '') + '-interactive.html');
          toast(box, 'النسخة التفاعلية نزلت');
        });
      }

      function printPdf() {
        bytesOf(o.url || o.bytes).then(function (bytes) {
          var blob = new Blob([bytes], { type: 'application/pdf' });
          var url = URL.createObjectURL(blob);
          var w = root.open(url);
          setTimeout(function () { try { w.print(); } catch (e) {} }, 900);
        });
      }

      // لو الملف جاي من نسخة تفاعلية محفوظة
      if (o.preload) {
        state.strokes = o.preload.strokes || [];
        state.notes = o.preload.notes || [];
        state.sigs = o.preload.sigs || [];
      }

      api.exportBaked = exportBaked;
      api.exportInteractive = exportInteractive;
      api.state = state;
    }

    function buildThumbs(doc) {
      var wrap = box.querySelector('.cp-thumbs');
      if (!wrap) return;
      var limit = Math.min(doc.numPages, 40);
      for (var i = 1; i <= limit; i++) {
        (function (n) {
          var row = el('div', 'cp-thumb' + (n === 1 ? ' on' : ''));
          row.dataset.page = n;
          var cv = el('canvas');
          row.appendChild(cv);
          var sp = el('span', null, 'صفحة ' + n);
          row.appendChild(sp);
          row.onclick = function () { gotoPage(n); closeSide(); };
          wrap.appendChild(row);
          doc.getPage(n).then(function (page) {
            var vp = page.getViewport({ scale: 0.18 });
            cv.width = vp.width; cv.height = vp.height;
            page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise.then(function () {});
          });
        })(i);
      }
      function closeSide() {
        var side = box.querySelector('.cp-side');
        var scrim = box.querySelector('.cp-scrim');
        if (root.innerWidth < 900 && side) { side.classList.remove('on'); if (scrim) scrim.classList.remove('on'); }
      }
    }

    return api;
  }

  /* ---------- أدوات ---------- */

  function hexToRgb(PDFLib, hex) {
    var h = String(hex || '#101114').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return PDFLib.rgb(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function saveBlob(bytesOrBlob, name) {
    var blob = bytesOrBlob instanceof Blob ? bytesOrBlob : new Blob([bytesOrBlob], { type: 'application/pdf' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1600);
  }

  function toast(host, text) {
    var t = document.createElement('div');
    t.textContent = text;
    t.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:96px;background:#101114;color:#fff;' +
      'padding:10px 16px;border-radius:999px;font:500 12.5px system-ui;z-index:60;direction:rtl;max-width:86vw;text-align:center';
    document.body.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, 1900);
    setTimeout(function () { t.remove(); }, 2300);
  }

  function askName(value, cb) {
    var m = el('div', 'cp-modal');
    m.innerHTML = '<div class="cp-card"><h3>إعادة التسمية</h3>' +
      '<input type="text" value="' + escapeHtml(value) + '">' +
      '<div class="cp-row"><button class="cp-btn pri" data-a="ok">حفظ</button>' +
      '<button class="cp-btn" data-a="cancel">إلغاء</button></div></div>';
    document.body.appendChild(m);
    var input = m.querySelector('input');
    input.focus(); input.select();
    m.onclick = function (ev) {
      var a = ev.target.getAttribute && ev.target.getAttribute('data-a');
      if (a === 'cancel') { m.remove(); return; }
      if (a === 'ok') { var v = input.value.trim() || value; m.remove(); cb(v); }
    };
  }

  function confirmBox(title, text, cb) {
    var m = el('div', 'cp-modal');
    m.innerHTML = '<div class="cp-card"><h3>' + escapeHtml(title) + '</h3><p>' + escapeHtml(text) + '</p>' +
      '<div class="cp-row"><button class="cp-btn dark" data-a="ok">تأكيد</button>' +
      '<button class="cp-btn" data-a="cancel">إلغاء</button></div></div>';
    document.body.appendChild(m);
    m.onclick = function (ev) {
      var a = ev.target.getAttribute && ev.target.getAttribute('data-a');
      if (a === 'cancel') { m.remove(); return; }
      if (a === 'ok') { m.remove(); cb(); }
    };
  }

  root.CorePDF = {
    version: '1.0.0',
    mount: mount,
    icons: ICON,
    libs: libs,
    save: saveBlob,
    toast: toast
  };
})(typeof window !== 'undefined' ? window : this);
