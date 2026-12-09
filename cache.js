/* Core Stream · كاش العرض
   الصفحة اللي اتفتحت مرة بتتحفظ على الجهاز، وبعد كده بتتفتح من غير أي طلب
   للسيرفر، فمفيش استعلام بيتحسب على صاحب الملف ولا على اللي بيفتح.
   التخزين مفتاحه التوكن، وصلاحيته 12 ساعة، وأي وقت تقدر تجبره يقرأ من
   السيرفر بـ ?fresh=1. */
(function () {
  var TTL = 12 * 60 * 60 * 1000;
  var key = function (tok) { return 'cs.view.' + tok; };

  function read(tok) {
    try {
      var raw = localStorage.getItem(key(tok));
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || o.v !== 1 || !o.info) return null;
      if (Date.now() - (o.at || 0) > TTL) { localStorage.removeItem(key(tok)); return null; }
      return o;
    } catch (e) { return null; }
  }

  function write(tok, patch) {
    try {
      var old = read(tok) || { v: 1, at: Date.now(), info: null, text: null };
      var next = {};
      for (var k in old) next[k] = old[k];
      for (var j in patch) next[j] = patch[j];
      next.v = 1;
      next.at = Date.now();
      localStorage.setItem(key(tok), JSON.stringify(next));
    } catch (e) { /* التخزين ممتلئ أو ممنوع: الصفحة تكمل عادي من السيرفر */ }
  }

  function drop(tok) { try { localStorage.removeItem(key(tok)); } catch (e) {} }

  window.csCache = { read: read, write: write, drop: drop, TTL: TTL };
})();
