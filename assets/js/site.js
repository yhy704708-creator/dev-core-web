/* Core Stream — the corporate pages' small runtime: reveal, parallax, drawer,
   scroll-spy, theme. Same behaviour the design expects, no framework. */
(function () {
  var doc = document.documentElement;

  // theme
  var saved = localStorage.getItem('cs-mode');
  if (saved) document.body.dataset.mode = saved;
  function applyMode(m) {
    document.body.dataset.mode = m;
    localStorage.setItem('cs-mode', m);
    document.querySelectorAll('[data-modebtn]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.modebtn === m ? 'true' : 'false');
    });
  }
  document.querySelectorAll('[data-modebtn]').forEach(function (b) {
    b.addEventListener('click', function () { applyMode(b.dataset.modebtn); });
  });
  if (saved) applyMode(saved);

  // reveal
  var items = document.querySelectorAll('.ca-reveal, .cp-reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add(e.target.classList.contains('ca-reveal') ? 'ca-in' : 'cp-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('ca-in', 'cp-in'); });
  }

  // parallax
  var px = document.querySelectorAll('.ca-parallax');
  if (px.length) {
    var onScroll = function () {
      px.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var d = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
        el.style.transform = 'translate3d(0,' + (-d * 26).toFixed(1) + 'px,0) scale(1.06)';
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // drawer
  var burger = document.querySelector('.ch-burger');
  var drawer = document.querySelector('.ch-drawer');
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle('is-open', open);
    document.body.classList.toggle('ch-lock', open);
    if (burger) burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (burger) burger.addEventListener('click', function () { setDrawer(!drawer.classList.contains('is-open')); });
  document.querySelectorAll('[data-drawer-close]').forEach(function (b) {
    b.addEventListener('click', function () { setDrawer(false); });
  });

  // scroll-spy + progress
  var links = Array.prototype.slice.call(document.querySelectorAll('.ch-links a[href^="#"]'));
  var bar = document.querySelector('.ch-progress i');
  var now = document.querySelector('.ch-page-now');
  function spy() {
    var y = window.scrollY + 140;
    var best = null;
    links.forEach(function (a) {
      var t = document.querySelector(a.getAttribute('href'));
      if (t && t.offsetTop <= y) best = a;
    });
    links.forEach(function (a) { a.classList.toggle('active', a === best); });
    if (now && best) now.textContent = best.textContent.trim();
    if (bar) {
      var h = document.body.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0) + '%';
    }
  }
  window.addEventListener('scroll', spy, { passive: true });
  spy();

  // language (AR / EN) for the header + the visible UI strings
  var DICT = {
    en: {
      skip: 'Skip to content', page: 'About Core Stream', n1: 'Start', n2: 'What is Core Stream?',
      n3: 'Services', n4: 'File types', n5: 'How it works', n6: 'Our vision',
      cta: 'Get started', menu: 'Menu'
    }
  };
  var original = {};
  var langBtn = document.querySelector('[data-cs-lang]');
  function setLang(l) {
    var en = l === 'en';
    doc.lang = en ? 'en' : 'ar';
    doc.dir = en ? 'ltr' : 'rtl';
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (!(k in original)) original[k] = el.textContent;
      el.textContent = en && DICT.en[k] ? DICT.en[k] : original[k];
    });
    if (langBtn) langBtn.textContent = en ? 'ع' : 'EN';
    localStorage.setItem('cs-lang', l);
  }
  if (langBtn) langBtn.addEventListener('click', function () {
    setLang(doc.lang === 'en' ? 'ar' : 'en');
  });
  if (localStorage.getItem('cs-lang') === 'en') setLang('en');

  // smooth anchors
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var t = document.querySelector(a.getAttribute('href'));
      if (!t) return;
      e.preventDefault();
      setDrawer(false);
      window.scrollTo({ top: t.offsetTop - 66, behavior: 'smooth' });
    });
  });
})();
