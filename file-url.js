/* CoreFile — بيحدد كل ملف بيتفتح فين حسب نوعه.
   نفس الملف بيتفتح من المكتب ومن سطح المكتب ومن صفحة المشروع بنفس الطريقة. */
(function () {
  var PAGES = {
    code: '/code/?t=',
    audio: '/open/?t=',
    archive: '/open/?t=',
    video: '/watch?t=',
    design: '/open/?t=',
    font: '/open/?t=',
    presentation: '/open/?t=',
    sheet: '/open/?t=',
    doc: '/doc/?t=',
    pdf: '/pdf/?t=',
    image: '/view?t=',
    text: '/view?t=',
    html: '/view?t=',
    slide: '/view?t=',
    other: '/view?t='
  };

  function tokenOf(item) {
    var u = (item && item.urls) || {};
    var raw = u.view || u.player || u.openPage || u.textView || u.editPage || '';
    if (!raw) return '';
    var m = String(raw).match(/(?:\/v\/|\/p\/|\/d\/|\/r\/|[?&]t=)([A-Za-z0-9_-]+)/);
    return m ? m[1] : '';
  }

  function catOf(item) {
    return String((item && (item.category || item.kind)) || 'other').toLowerCase();
  }

  function pageOf(item) {
    return PAGES[catOf(item)] || PAGES.other;
  }

  function url(item, opts) {
    var t = tokenOf(item);
    if (!t) return (item && item.urls && (item.urls.view || item.urls.download)) || '';
    var p = pageOf(item);
    var out = p + encodeURIComponent(t);
    if (p === '/watch?t=' && opts && opts.player) out += '&p=' + encodeURIComponent(opts.player);
    return out;
  }

  /* التبويب اللي المفروض يتفتح: الكود والتعديل لملفات البرمجة، الباقي عرض عادي */
  function labelOf(item) {
    var c = catOf(item);
    if (c === 'code') return 'فتح الكود';
    if (c === 'audio') return 'تشغيل الصوت';
    if (c === 'archive') return 'فتح الحزمة';
    if (c === 'design') return 'عرض التصميم';
    if (c === 'font') return 'عرض الخط';
    if (c === 'presentation') return 'عرض الشرائح';
    if (c === 'sheet') return 'عرض الجدول';
    if (c === 'doc') return 'قراءة المستند';
    if (c === 'pdf') return 'فتح PDF';
    if (c === 'video') return 'تشغيل';
    if (c === 'image') return 'فتح الصورة';
    return 'فتح';
  }

  window.CoreFile = { url: url, page: pageOf, token: tokenOf, category: catOf, label: labelOf };
})();
