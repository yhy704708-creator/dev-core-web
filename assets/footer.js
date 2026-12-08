/* Dev Core — glass footer. Collapsed by default; the strip opens the rest.
   Every link points at the real Core site. */
(function () {
  var CORE = 'https://core.kz.ci/';

  var LINKS = [
    { ar: 'عن Core', href: CORE + '#/about' },
    { ar: 'التطبيقات', href: CORE + '#/apps' },
    { ar: 'المطورين', href: CORE + '#/developers' },
    { ar: 'استكشف', href: CORE + '#/search' },
    { ar: 'الخصوصية', href: CORE + '#/privacy' },
    { ar: 'خيارات الخصوصية', href: CORE + '#/choices' }
  ];
  var SOON = ['Core Stream', 'Core Storage', 'Core Search'];

  function build() {
    if (document.getElementById('dcFooter')) return;

    var root = document.createElement('div');
    root.id = 'dcFooter';

    var bar = document.createElement('div');
    bar.className = 'bar';

    var top = document.createElement('div');
    top.className = 'top';
    top.setAttribute('role', 'button');
    top.setAttribute('tabindex', '0');
    top.setAttribute('aria-expanded', 'false');
    top.innerHTML = '<span class="dot"></span><span>عن Core</span>' +
      '<span class="chev">⌃</span>';

    var body = document.createElement('div');
    body.className = 'body';

    var grid = document.createElement('div');
    grid.className = 'grid';

    LINKS.forEach(function (l) {
      var a = document.createElement('a');
      a.href = l.href;
      a.textContent = l.ar;
      a.rel = 'noopener';
      grid.appendChild(a);
    });

    var sep = document.createElement('div');
    sep.className = 'sep';
    grid.appendChild(sep);

    SOON.forEach(function (name) {
      var s = document.createElement('span');
      s.className = 'soon';
      s.innerHTML = '<span>' + name + '</span><span class="tag">قريبًا</span>';
      grid.appendChild(s);
    });

    body.appendChild(grid);
    bar.appendChild(top);
    bar.appendChild(body);
    root.appendChild(bar);
    document.body.appendChild(root);

    function toggle(open) {
      var next = open === undefined ? !root.classList.contains('open') : open;
      root.classList.toggle('open', next);
      top.setAttribute('aria-expanded', String(next));
    }

    top.addEventListener('click', function () { toggle(); });
    top.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
