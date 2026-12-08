/* Dev Core — page footer. Links go to the real Core site. */
(function () {
  var CORE = 'https://core.kz.ci/';
  var LINKS = [
    ['عن Core', '#/about'], ['About Core', '#/about'],
    ['التطبيقات', '#/apps'], ['المطورين', '#/developers'],
    ['الخصوصية', '#/privacy'], ['خيارات الخصوصية', '#/choices']
  ];
  var SOON = ['Core Stream', 'Core Storage', 'Core Search'];

  function build() {
    if (document.getElementById('dcFooter')) return;
    var l = '';
    try { l = localStorage.getItem('lang') || ''; } catch (e) {}
    if (!l) l = document.documentElement.lang || 'en';
    var ar = String(l).toLowerCase().indexOf('ar') === 0;
    var f = document.createElement('footer');
    f.id = 'dcFooter';
    f.innerHTML =
      '<div class="in">' +
        '<div class="brand"><span class="dot"></span><span>Dev Core</span></div>' +
        '<nav>' +
          (ar
            ? '<a href="' + CORE + '#/about">عن Core</a><a href="' + CORE + '#/apps">التطبيقات</a>' +
              '<a href="' + CORE + '#/developers">المطورين</a><a href="' + CORE + '#/privacy">الخصوصية</a>' +
              '<a href="' + CORE + '#/choices">خيارات الخصوصية</a>'
            : '<a href="' + CORE + '#/about">About Core</a><a href="' + CORE + '#/apps">Apps</a>' +
              '<a href="' + CORE + '#/developers">Developers</a><a href="' + CORE + '#/privacy">Privacy</a>' +
              '<a href="' + CORE + '#/choices">Privacy choices</a>') +
        '</nav>' +
        '<div class="soon">' + SOON.map(function (s) {
          return '<span>' + s + '<i>' + (ar ? 'قريبًا' : 'Soon') + '</i></span>';
        }).join('') + '</div>' +
        '<div class="legal">© ' + new Date().getFullYear() + ' Dev Core · ' +
          (ar ? 'جزء من منظومة Core' : 'Part of the Core ecosystem') + '</div>' +
      '</div>';
    document.body.appendChild(f);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
