/* DevCore — public site behaviour: sticky header state, mobile menu, reveal on
   scroll. Small on purpose: every page must work with JavaScript off. */
(function () {
  var head = document.querySelector('.site-head');
  var btn = document.querySelector('.menu-btn');

  if (head) {
    var onScroll = function () {
      head.setAttribute('data-scrolled', window.scrollY > 8 ? 'true' : 'false');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  if (btn && head) {
    btn.addEventListener('click', function () {
      var open = head.getAttribute('data-open') === 'true';
      head.setAttribute('data-open', open ? 'false' : 'true');
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && head.getAttribute('data-open') === 'true') {
        head.setAttribute('data-open', 'false');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  var items = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window)) {
    for (var i = 0; i < items.length; i++) items[i].classList.add('in');
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) {
        en.target.classList.add('in');
        io.unobserve(en.target);
      }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
  for (var j = 0; j < items.length; j++) io.observe(items[j]);
})();
