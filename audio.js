/*!
 * CoreAudio 1.0 — مشغل صوت جاهز لأي موقع.
 * ملف واحد، من غير أي مكتبة خارجية، ومن غير أي اتصال بمنصتنا.
 *
 *   <script src="https://dev.core.kz.ci/audio.js"></script>
 *   CoreAudio.mount(document.querySelector('#player'), {
 *     src: 'https://…/song.mp3',
 *     title: 'اسم الملف',
 *     size: 4210392,
 *     skin: 'card',        // minimal | card | glass | dark | square | wave
 *     accent: '#0f766e',
 *     download: true,
 *     share: true
 *   });
 *
 * كل حاجة في الشكل بتتغير: السكن، اللون، الأزرار اللي تظهر، الشكل مربع أو شريط،
 * والمقاس بياخده من العنصر اللي بتركبه فيه.
 */
(function (root) {
  'use strict';

  var VERSION = '1.0.0';

  /* ------------------------------------------------------------------ *
   * 1) محرك الأيقونات: كلمات عربية وإنجليزي → نوع الملف الصوتي
   * ------------------------------------------------------------------ */

  var GLYPH = {
    quran:
      '<path d="M12 6.5S9.6 4.9 6.4 4.9c-.9 0-1.6.7-1.6 1.6v10.3c0 .9.7 1.6 1.6 1.6 3.2 0 5.6 1.6 5.6 1.6"/>' +
      '<path d="M12 6.5s2.4-1.6 5.6-1.6c.9 0 1.6.7 1.6 1.6v10.3c0 .9-.7 1.6-1.6 1.6-3.2 0-5.6 1.6-5.6 1.6"/>' +
      '<path d="M12 6.5V20"/><path d="M15.6 8.2h1.9M15.6 11h1.9M6.5 8.2h1.9M6.5 11h1.9"/>',
    music:
      '<path d="M9 17.2V6.4l10-2.1v10.5"/><circle cx="6.4" cy="17.8" r="2.6"/><circle cx="16.4" cy="15.4" r="2.6"/>',
    mic:
      '<rect x="9" y="3" width="6" height="10.5" rx="3"/><path d="M5.5 11.4a6.5 6.5 0 0 0 13 0"/><path d="M12 18v3"/><path d="M8.6 21h6.8"/>',
    lecture:
      '<path d="M12 4 2.8 8.2 12 12.4l9.2-4.2L12 4Z"/><path d="M6.2 10.3v5.1c0 1.6 2.6 2.9 5.8 2.9s5.8-1.3 5.8-2.9v-5.1"/><path d="M21.2 8.2v5.6"/>',
    voice:
      '<path d="M3.4 12h1.8M7.2 8.4v7.2M10.8 5.2v13.6M14.4 8.4v7.2M18 10.2v3.6M21 11.4v1.2"/>',
    nature:
      '<path d="M2.8 9.2c1.9 0 1.9 1.9 3.8 1.9s1.9-1.9 3.8-1.9 1.9 1.9 3.8 1.9 1.9-1.9 3.8-1.9 1.9 1.9 3.2 1.9"/>' +
      '<path d="M2.8 14.6c1.9 0 1.9 1.9 3.8 1.9s1.9-1.9 3.8-1.9 1.9 1.9 3.8 1.9 1.9-1.9 3.8-1.9 1.9 1.9 3.2 1.9"/>',
    headphones:
      '<path d="M4.4 15.4v-3a7.6 7.6 0 0 1 15.2 0v3"/><rect x="2.6" y="14.2" width="3.9" height="6.2" rx="1.9"/><rect x="17.5" y="14.2" width="3.9" height="6.2" rx="1.9"/>'
  };

  var RULES = [
    { key: 'quran', words: ['قرآن', 'قران', 'القرآن', 'تلاوة', 'سورة', 'سوره', 'مصحف', 'آية', 'ايه', 'جزء', 'quran', 'qoran', 'surah', 'sura', 'tilawa', 'tajweed', 'mushaf', 'juz'] },
    { key: 'lecture', words: ['محاضرة', 'محاضره', 'درس', 'دروس', 'خطبة', 'خطبه', 'كورس', 'شرح', 'تعليم', 'ندوة', 'lesson', 'lecture', 'course', 'class', 'sermon', 'talk', 'seminar', 'tutorial'] },
    { key: 'mic', words: ['بودكاست', 'بودكاست', 'حلقة', 'حلقه', 'بودكاست', 'انترفيو', 'مقابلة', 'مقابله', 'حوار', 'podcast', 'episode', 'interview', 'show', 'radio', 'fm'] },
    { key: 'nature', words: ['مطر', 'بحر', 'موج', 'طبيعة', 'طبيعه', 'غابة', 'رياح', 'عصافير', 'استرخاء', 'نوم', 'rain', 'ocean', 'waves', 'nature', 'forest', 'wind', 'birds', 'relax', 'sleep', 'ambient', 'white noise'] },
    { key: 'voice', words: ['تسجيل', 'مذكرة', 'مذكره', 'فويس', 'ملاحظات', 'اجتماع', 'voice', 'memo', 'note', 'recording', 'meeting', 'call', 'whatsapp', 'audio'] },
    { key: 'music', words: ['أغنية', 'اغنية', 'أغاني', 'اغاني', 'موسيقى', 'موسيقي', 'مزيكا', 'لحن', 'بيانو', 'جيتار', 'عود', 'طرب', 'ريمكس', 'song', 'music', 'track', 'album', 'beat', 'piano', 'guitar', 'remix', 'instrumental', 'ost', 'lofi'] }
  ];

  var LABEL = {
    quran: 'قرآن وتلاوة',
    music: 'موسيقى وأغاني',
    mic: 'بودكاست وحوار',
    lecture: 'محاضرة ودرس',
    voice: 'تسجيل صوتي',
    nature: 'صوت طبيعة',
    headphones: 'ملف صوتي'
  };

  // الألوان الافتراضية لكل نوع، وبتتغير من accent برضه.
  var HUE = {
    quran: ['#0e7490', '#0f766e'],
    music: ['#7c3aed', '#db2777'],
    mic: ['#b45309', '#ea580c'],
    lecture: ['#1d4ed8', '#0891b2'],
    voice: ['#334155', '#475569'],
    nature: ['#047857', '#0891b2'],
    headphones: ['#1f2937', '#4b5563']
  };

  function norm(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[._\-]+/g, ' ');
  }

  // بيرجع نوع الملف من اسمه. أول كلمة تطابق قاعدة هي اللي تكسب،
  // ولو مفيش ولا كلمة معروفة بيرجع headphones.
  function iconFor(name) {
    var text = norm(name);
    var best = null;
    var bestAt = -1;
    for (var i = 0; i < RULES.length; i++) {
      var rule = RULES[i];
      for (var j = 0; j < rule.words.length; j++) {
        var at = text.indexOf(norm(rule.words[j]));
        if (at >= 0 && (bestAt < 0 || at < bestAt)) {
          bestAt = at;
          best = rule.key;
        }
      }
    }
    var key = best || 'headphones';
    return { key: key, label: LABEL[key], svg: svgFor(key) };
  }

  function svgFor(key, size) {
    return (
      '<svg viewBox="0 0 24 24" width="' + (size || 24) + '" height="' + (size || 24) + '" fill="none" ' +
      'stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (GLYPH[key] || GLYPH.headphones) +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------ *
   * 2) الغلاف: رسم SVG بيتولد من النوع، فمفيش صورة بتتحمل من النت
   *    ومفيش حاجة بتظهر مكسورة. لو عندك غلاف جاهز مرّره في artwork.
   * ------------------------------------------------------------------ */

  function artworkFor(type, title) {
    var hue = HUE[type] || HUE.headphones;
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="' + hue[0] + '"/><stop offset="1" stop-color="' + hue[1] + '"/>' +
      '</linearGradient>' +
      '<radialGradient id="s" cx="0.28" cy="0.2" r="0.9">' +
      '<stop offset="0" stop-color="#ffffff" stop-opacity="0.30"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>' +
      '</radialGradient></defs>' +
      '<rect width="400" height="400" fill="url(#g)"/><rect width="400" height="400" fill="url(#s)"/>' +
      '<g transform="translate(200 200) scale(6.2) translate(-12 -12)" fill="none" stroke="#ffffff" ' +
      'stroke-opacity="0.92" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">' +
      (GLYPH[type] || GLYPH.headphones) +
      '</g></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /* ------------------------------------------------------------------ *
   * 3) الستايل — بيتحط مرة واحدة، وأي حد يقدر يعدله من برّه بالـ CSS
   * ------------------------------------------------------------------ */

  var CSS = [
    '.ca{--ca-accent:#0f766e;--ca-ink:#101114;--ca-muted:#6b7280;--ca-line:#e6e7eb;--ca-bg:#fff;',
    '--ca-soft:#f6f7f9;position:relative;display:flex;gap:14px;align-items:center;width:100%;',
    'font-family:system-ui,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif;color:var(--ca-ink);',
    'direction:rtl;text-align:right;box-sizing:border-box;-webkit-font-smoothing:antialiased}',
    '.ca *{box-sizing:border-box}',
    '.ca-art{flex:0 0 auto;width:76px;height:76px;border-radius:14px;overflow:hidden;background:var(--ca-soft);',
    'display:flex;align-items:center;justify-content:center;color:var(--ca-accent);position:relative}',
    '.ca-art img{width:100%;height:100%;object-fit:cover;display:block}',
    '.ca-body{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:9px}',
    '.ca-top{display:flex;align-items:center;gap:10px;min-width:0}',
    '.ca-title{font-size:14.5px;font-weight:650;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ca-sub{font-size:11.5px;color:var(--ca-muted);white-space:nowrap}',
    '.ca-track{position:relative;height:6px;border-radius:999px;background:var(--ca-line);cursor:pointer;touch-action:none}',
    '.ca-fill{position:absolute;inset-inline-start:0;top:0;bottom:0;width:0;border-radius:999px;background:var(--ca-accent)}',
    '.ca-knob{position:absolute;top:50%;width:13px;height:13px;border-radius:50%;background:#fff;border:2px solid var(--ca-accent);',
    'transform:translate(50%,-50%);inset-inline-end:auto;left:0;opacity:0;transition:opacity .15s}',
    '.ca-track:hover .ca-knob,.ca.dragging .ca-knob{opacity:1}',
    '.ca-times{display:flex;justify-content:space-between;font-size:11px;color:var(--ca-muted);font-variant-numeric:tabular-nums}',
    '.ca-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
    '.ca-btn{appearance:none;border:1px solid var(--ca-line);background:var(--ca-bg);color:var(--ca-ink);',
    'height:32px;min-width:32px;padding:0 9px;border-radius:9px;display:inline-flex;align-items:center;gap:6px;',
    'font:inherit;font-size:12px;cursor:pointer;transition:background .15s,border-color .15s,color .15s}',
    '.ca-btn:hover{background:var(--ca-soft);border-color:#d7d9e0}',
    '.ca-btn svg{width:16px;height:16px}',
    '.ca-play{background:var(--ca-accent);border-color:var(--ca-accent);color:#fff;width:38px;height:38px;',
    'border-radius:50%;justify-content:center;padding:0;box-shadow:0 4px 14px -6px var(--ca-accent)}',
    '.ca-play:hover{filter:brightness(1.06);background:var(--ca-accent);border-color:var(--ca-accent);color:#fff}',
    '.ca-play svg{width:18px;height:18px}',
    '.ca-vol{position:relative}',
    '.ca-vol input{width:0;opacity:0;transition:width .18s,opacity .18s;accent-color:var(--ca-accent)}',
    '.ca-vol.open input{width:74px;opacity:1;margin-inline-start:6px}',
    '.ca-canvas{position:absolute;inset-inline:0;bottom:0;height:34px;width:100%;opacity:.5;pointer-events:none}',
    '.ca-toast{position:absolute;inset-inline-start:50%;bottom:-34px;transform:translateX(50%);font-size:11px;',
    'background:#101114;color:#fff;padding:5px 10px;border-radius:7px;opacity:0;transition:opacity .2s;pointer-events:none}',
    '.ca-toast.on{opacity:1}',

    /* minimal — زي شريط المتصفح: سطر واحد رفيع */
    '.ca[data-skin="minimal"]{gap:10px;padding:10px 12px;border:1px solid var(--ca-line);border-radius:12px;background:var(--ca-bg)}',
    '.ca[data-skin="minimal"] .ca-art{display:none}',
    '.ca[data-skin="minimal"] .ca-body{gap:6px}',
    '.ca[data-skin="minimal"] .ca-track{height:4px}',
    '.ca[data-skin="minimal"] .ca-actions{gap:2px}',
    '.ca[data-skin="minimal"] .ca-btn{height:28px;min-width:28px;border-color:transparent;background:transparent}',
    '.ca[data-skin="minimal"] .ca-play{background:var(--ca-accent);border-color:var(--ca-accent);width:34px;height:34px}',

    /* card — الكارت الكامل */
    '.ca[data-skin="card"]{padding:16px;border:1px solid var(--ca-line);border-radius:18px;background:var(--ca-bg);',
    'box-shadow:0 18px 44px -32px rgba(16,17,20,.5)}',

    /* dark */
    '.ca[data-skin="dark"]{padding:16px;border-radius:18px;background:#0f1115;color:#f3f4f6;--ca-ink:#f3f4f6;',
    '--ca-muted:#9aa1ad;--ca-line:#252a33;--ca-bg:#171b21;--ca-soft:#171b21}',
    '.ca[data-skin="dark"] .ca-btn:hover{background:#1e232b;border-color:#303743}',

    /* glass */
    '.ca[data-skin="glass"]{padding:18px;border-radius:20px;color:#fff;--ca-ink:#fff;--ca-muted:rgba(255,255,255,.72);',
    '--ca-line:rgba(255,255,255,.28);--ca-bg:rgba(255,255,255,.12);--ca-soft:rgba(255,255,255,.18);',
    'background:linear-gradient(135deg,var(--ca-accent),rgba(16,17,20,.86));backdrop-filter:blur(14px)}',
    '.ca[data-skin="glass"] .ca-btn{color:#fff;border-color:rgba(255,255,255,.32)}',
    '.ca[data-skin="glass"] .ca-play{background:#fff;border-color:#fff;color:var(--ca-accent)}',
    '.ca[data-skin="glass"] .ca-play svg{fill:var(--ca-accent)}',
    '.ca[data-skin="glass"] .ca-knob{background:#fff;border-color:#fff}',

    /* square — مربع بمقاس واحد */
    '.ca[data-skin="square"]{flex-direction:column;align-items:stretch;gap:12px;padding:16px;border-radius:20px;',
    'border:1px solid var(--ca-line);background:var(--ca-bg);aspect-ratio:1/1;justify-content:space-between}',
    '.ca[data-skin="square"] .ca-art{width:100%;height:auto;flex:1 1 auto;border-radius:14px}',
    '.ca[data-skin="square"] .ca-art svg{width:38%;height:38%}',
    '.ca[data-skin="square"] .ca-title{white-space:normal}',

    /* wave — نبض الصوت */
    '.ca[data-skin="wave"]{padding:16px 16px 22px;border:1px solid var(--ca-line);border-radius:18px;background:var(--ca-bg);overflow:hidden}',
    '.ca[data-skin="wave"] .ca-canvas{opacity:.85;height:42px}',
    '.ca[data-skin="wave"] .ca-body{position:relative;z-index:1}',

    '@media (max-width:520px){.ca-art{width:56px;height:56px;border-radius:12px}.ca-title{font-size:13.5px}',
    '.ca[data-skin="square"]{aspect-ratio:auto}}'
  ].join('');

  var injected = false;
  function inject() {
    if (injected || typeof document === 'undefined') return;
    injected = true;
    var style = document.createElement('style');
    style.setAttribute('data-coreaudio', VERSION);
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------ *
   * 4) أدوات صغيرة
   * ------------------------------------------------------------------ */

  var PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2c0-.9 1-1.5 1.8-1l8.1 5.1c.7.5.7 1.5 0 2l-8.1 5.1c-.8.5-1.8-.1-1.8-1V5.2Z"/></svg>';
  var PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.4"/><rect x="13.5" y="5" width="4" height="14" rx="1.4"/></svg>';
  var BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.2 4.4v4.2h4.2"/><text x="12" y="15.6" font-size="6.4" text-anchor="middle" fill="currentColor" stroke="none" font-family="system-ui">10</text></svg>';
  var FWD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M20.8 4.4v4.2h-4.2"/><text x="12" y="15.6" font-size="6.4" text-anchor="middle" fill="currentColor" stroke="none" font-family="system-ui">10</text></svg>';
  var VOL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.2L12 5.4v13.2L7.2 14.5H4Z"/><path d="M15.6 9.2a4 4 0 0 1 0 5.6"/><path d="M18 6.8a7.4 7.4 0 0 1 0 10.4"/></svg>';
  var DL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6v11"/><path d="M7.6 10.4 12 14.8l4.4-4.4"/><path d="M4.5 18.4h15"/></svg>';
  var SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5.6" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.4" r="2.6"/><path d="M8.3 10.7 15.7 6.9M8.3 13.3l7.4 3.8"/></svg>';

  function fmtTime(seconds) {
    if (!isFinite(seconds) || seconds < 0) seconds = 0;
    var total = Math.floor(seconds);
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : m + ':' + pad(s);
  }

  function fmtSize(bytes) {
    var n = Number(bytes) || 0;
    if (!n) return '';
    if (n < 1024) return n + ' بايت';
    if (n < 1048576) return (n / 1024).toFixed(0) + ' ك.ب';
    if (n < 1073741824) return (n / 1048576).toFixed(1) + ' م.ب';
    return (n / 1073741824).toFixed(2) + ' ج.ب';
  }

  function el(tag, cls, html) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html) node.innerHTML = html;
    return node;
  }

  /* ------------------------------------------------------------------ *
   * 5) المشغل
   * ------------------------------------------------------------------ */

  function mount(target, options) {
    if (typeof document === 'undefined') throw new Error('CoreAudio.mount بيشتغل في المتصفح بس.');
    var host = typeof target === 'string' ? document.querySelector(target) : target;
    if (!host) throw new Error('CoreAudio.mount: العنصر مش موجود.');

    inject();
    var opts = options || {};
    var src = opts.src || opts.url;
    if (!src) throw new Error('CoreAudio.mount: لازم src (رابط الملف الصوتي).');

    var name = opts.title || opts.name || 'ملف صوتي';
    var type = opts.type || iconFor(name).key;
    var label = LABEL[type] || LABEL.headphones;
    var sizeText = fmtSize(opts.size);
    var skin = opts.skin || 'card';

    host.innerHTML = '';
    var wrap = el('div', 'ca');
    wrap.setAttribute('data-skin', skin);
    if (opts.accent) wrap.style.setProperty('--ca-accent', opts.accent);
    if (opts.width) wrap.style.width = typeof opts.width === 'number' ? opts.width + 'px' : opts.width;

    var art = el('div', 'ca-art');
    var artSrc = opts.artwork || artworkFor(type, name);
    var img = new Image();
    img.alt = '';
    img.src = artSrc;
    img.onerror = function () {
      art.innerHTML = '<span style="opacity:.85">' + svgFor(type, 30) + '</span>';
    };
    art.appendChild(img);

    var body = el('div', 'ca-body');
    var top = el('div', 'ca-top');
    var titleNode = el('div', 'ca-title');
    titleNode.textContent = name;
    titleNode.title = name;
    top.appendChild(titleNode);
    if (sizeText) {
      var sub = el('div', 'ca-sub');
      sub.textContent = label + ' · ' + sizeText;
      top.appendChild(sub);
    }

    var track = el('div', 'ca-track');
    track.setAttribute('role', 'slider');
    track.setAttribute('aria-label', 'التقدم');
    var fill = el('div', 'ca-fill');
    var knob = el('div', 'ca-knob');
    track.appendChild(fill);
    track.appendChild(knob);

    var times = el('div', 'ca-times');
    var cur = el('span', '', '0:00');
    var dur = el('span', '', '--:--');
    times.appendChild(cur);
    times.appendChild(dur);

    var actions = el('div', 'ca-actions');
    var playBtn = el('button', 'ca-btn ca-play');
    playBtn.type = 'button';
    playBtn.setAttribute('aria-label', 'تشغيل');
    playBtn.innerHTML = PLAY;

    var backBtn = el('button', 'ca-btn');
    backBtn.type = 'button';
    backBtn.setAttribute('aria-label', 'تأخير 10 ثواني');
    backBtn.innerHTML = BACK;

    var fwdBtn = el('button', 'ca-btn');
    fwdBtn.type = 'button';
    fwdBtn.setAttribute('aria-label', 'تقديم 10 ثواني');
    fwdBtn.innerHTML = FWD;

    var volBtn = el('button', 'ca-btn ca-vol');
    volBtn.type = 'button';
    volBtn.setAttribute('aria-label', 'الصوت');
    volBtn.innerHTML = VOL;
    var volRange = el('input');
    volRange.type = 'range';
    volRange.min = '0';
    volRange.max = '1';
    volRange.step = '0.01';
    volRange.value = '1';
    volBtn.appendChild(volRange);

    actions.appendChild(playBtn);
    if (opts.skip !== false) {
      actions.appendChild(backBtn);
      actions.appendChild(fwdBtn);
    }
    if (opts.volume !== false) actions.appendChild(volBtn);

    if (opts.download !== false) {
      var dlUrl = typeof opts.download === 'string' ? opts.download : src;
      var dlBtn = el('a', 'ca-btn');
      dlBtn.href = dlUrl;
      dlBtn.setAttribute('download', name);
      dlBtn.setAttribute('rel', 'noopener');
      dlBtn.innerHTML = DL + '<span>تحميل</span>';
      actions.appendChild(dlBtn);
    }

    if (opts.share !== false) {
      var shareBtn = el('button', 'ca-btn');
      shareBtn.type = 'button';
      shareBtn.innerHTML = SHARE + '<span>مشاركة</span>';
      shareBtn.addEventListener('click', function () {
        var url = opts.shareUrl || (typeof location !== 'undefined' ? location.href : '');
        if (navigator.share) {
          navigator.share({ title: name, url: url }).catch(function () {});
          return;
        }
        if (navigator.clipboard) {
          navigator.clipboard.writeText(url).then(function () {
            toast('اتنسخ الرابط');
          }).catch(function () {
            toast(url);
          });
        } else {
          toast(url);
        }
      });
      actions.appendChild(shareBtn);
    }

    body.appendChild(top);
    body.appendChild(track);
    if (opts.times !== false) body.appendChild(times);
    body.appendChild(actions);

    var canvas = null;
    if (skin === 'wave') {
      canvas = el('canvas', 'ca-canvas');
    }

    wrap.appendChild(art);
    wrap.appendChild(body);
    if (canvas) wrap.appendChild(canvas);

    var toastNode = el('div', 'ca-toast');
    wrap.appendChild(toastNode);
    var toastTimer = 0;
    function toast(text) {
      toastNode.textContent = text;
      toastNode.classList.add('on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toastNode.classList.remove('on'); }, 1600);
    }

    host.appendChild(wrap);

    var audio = new Audio();
    audio.preload = opts.preload || 'metadata';
    audio.src = src;
    if (opts.loop) audio.loop = true;

    function setFill(ratio) {
      var pct = Math.max(0, Math.min(1, ratio || 0)) * 100;
      fill.style.width = pct + '%';
      knob.style.left = pct + '%';
      track.setAttribute('aria-valuenow', String(Math.round(pct)));
    }

    function paint() {
      cur.textContent = fmtTime(audio.currentTime);
      dur.textContent = isFinite(audio.duration) ? fmtTime(audio.duration) : '--:--';
      setFill(audio.duration ? audio.currentTime / audio.duration : 0);
    }

    audio.addEventListener('loadedmetadata', paint);
    audio.addEventListener('timeupdate', paint);
    audio.addEventListener('ended', function () {
      playBtn.innerHTML = PLAY;
      playBtn.setAttribute('aria-label', 'تشغيل');
    });

    // سطر صغير بيظهر بس لو المتصفح رفض التشغيل، وبيختفي أول ما يشتغل.
    var hint = el('div', 'ca-hint');
    hint.style.cssText = 'font-size:11.5px;color:#b45309;margin-top:6px;display:none';
    body.appendChild(hint);
    function showHint(text) {
      hint.textContent = text || '';
      hint.style.display = text ? 'block' : 'none';
    }

    function toggle() {
      if (audio.paused) {
        showHint('');
        audio.play().then(function () {
          playBtn.innerHTML = PAUSE;
          playBtn.setAttribute('aria-label', 'إيقاف مؤقت');
        }).catch(function (error) {
          showHint('المتصفح رفض التشغيل (' + (error && error.name ? error.name : 'خطأ') + ')، دوس تشغيل تاني');
        });
      } else {
        audio.pause();
        playBtn.innerHTML = PLAY;
        playBtn.setAttribute('aria-label', 'تشغيل');
      }
    }

    playBtn.addEventListener('click', toggle);
    backBtn.addEventListener('click', function () { audio.currentTime = Math.max(0, audio.currentTime - 10); });
    fwdBtn.addEventListener('click', function () { audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 10); });

    volBtn.addEventListener('click', function (event) {
      if (event.target === volRange) return;
      volBtn.classList.toggle('open');
    });
    volRange.addEventListener('input', function () {
      audio.volume = Number(volRange.value);
      audio.muted = audio.volume === 0;
    });

    function seekFromEvent(event) {
      var box = track.getBoundingClientRect();
      var x = (event.touches ? event.touches[0].clientX : event.clientX) - box.left;
      var ratio = box.width ? x / box.width : 0;
      // في RTL الشريط بيمشي من اليمين للشمال.
      if (getComputedStyle(track).direction === 'rtl') ratio = 1 - ratio;
      if (audio.duration) {
        audio.currentTime = Math.max(0, Math.min(audio.duration, ratio * audio.duration));
        setFill(ratio);
      }
    }

    var dragging = false;
    track.addEventListener('pointerdown', function (event) {
      dragging = true;
      wrap.classList.add('dragging');
      track.setPointerCapture && track.setPointerCapture(event.pointerId);
      seekFromEvent(event);
    });
    track.addEventListener('pointermove', function (event) { if (dragging) seekFromEvent(event); });
    track.addEventListener('pointerup', function () {
      dragging = false;
      wrap.classList.remove('dragging');
    });
    track.addEventListener('pointercancel', function () {
      dragging = false;
      wrap.classList.remove('dragging');
    });

    /* نبض الصوت الحقيقي — بس في سكن wave، وبيتعمل من الملف نفسه */
    var ctx = null;
    var raf = 0;
    function startWave() {
      if (!canvas || ctx) return;
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      try {
        ctx = new Ctx();
        var source = ctx.createMediaElementSource(audio);
        var analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        analyser.connect(ctx.destination);
        var data = new Uint8Array(analyser.frequencyBinCount);
        var paint2 = function () {
          analyser.getByteFrequencyData(data);
          var w = canvas.width = canvas.offsetWidth * (window.devicePixelRatio || 1);
          var h = canvas.height = canvas.offsetHeight * (window.devicePixelRatio || 1);
          var g = canvas.getContext('2d');
          g.clearRect(0, 0, w, h);
          var bars = 48;
          var step = w / bars;
          var accent = getComputedStyle(wrap).getPropertyValue('--ca-accent') || '#0f766e';
          g.fillStyle = accent.trim();
          for (var i = 0; i < bars; i++) {
            var value = data[Math.floor((i / bars) * data.length)] / 255;
            var barH = Math.max(2, value * h * 0.95);
            g.globalAlpha = 0.35 + value * 0.65;
            g.fillRect(i * step + step * 0.22, h - barH, step * 0.56, barH);
          }
          g.globalAlpha = 1;
          raf = requestAnimationFrame(paint2);
        };
        paint2();
      } catch (error) {
        // لو المتصفح رفض (ملف من أصل تاني من غير CORS) الشكل بيفضل زي ما هو.
      }
    }

    audio.addEventListener('play', function () {
      playBtn.innerHTML = PAUSE;
      playBtn.setAttribute('aria-label', 'إيقاف مؤقت');
      if (ctx && ctx.state === 'suspended') ctx.resume();
      startWave();
    });
    audio.addEventListener('pause', function () {
      playBtn.innerHTML = PLAY;
      playBtn.setAttribute('aria-label', 'تشغيل');
    });

    if (opts.autoplay) {
      audio.play().catch(function () {});
    }

    var controller = {
      version: VERSION,
      el: wrap,
      audio: audio,
      type: type,
      label: label,
      play: function () { return audio.play(); },
      pause: function () { audio.pause(); },
      toggle: toggle,
      seek: function (seconds) { audio.currentTime = Math.max(0, Math.min(audio.duration || 0, seconds)); },
      setSkin: function (next) {
        skin = next;
        wrap.setAttribute('data-skin', next);
      },
      setAccent: function (color) { wrap.style.setProperty('--ca-accent', color); },
      destroy: function () {
        cancelAnimationFrame(raf);
        audio.pause();
        audio.removeAttribute('src');
        if (ctx && ctx.close) ctx.close();
        host.innerHTML = '';
      }
    };
    return controller;
  }

  root.CoreAudio = {
    version: VERSION,
    mount: mount,
    iconFor: iconFor,
    artworkFor: artworkFor,
    svg: svgFor,
    skins: ['minimal', 'card', 'glass', 'dark', 'square', 'wave'],
    types: Object.keys(GLYPH),
    labels: LABEL,
    formatTime: fmtTime,
    formatSize: fmtSize
  };
})(typeof window !== 'undefined' ? window : globalThis);
