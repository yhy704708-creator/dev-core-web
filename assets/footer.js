/* Dev Core — the Core footer, copied from core.kz.ci and used as is.
   Every link opens a Core page. It only appears on the home page. */
(function () {
  var CORE = 'https://core.kz.ci';
  var LOGO = 'https://ik.imagekit.io/1lbs7ykk4/core_asset_28_IJkQQwisM0.webp';
  var DEV = 'https://dev.core.kz.ci/';

  function ar() {
    var l = '';
    try { l = localStorage.getItem('lang') || ''; } catch (e) {}
    if (!l) l = 'ar';                 // the site speaks Arabic unless told otherwise
    return String(l).toLowerCase().indexOf('ar') === 0;
  }

  var T = {
    ar: {
      discover: 'اكتشف كور', devs: 'المطورون', about: 'عن كور', apps: 'التطبيقات',
      updates: 'التحديثات', exploreCore: 'استكشف كور', exploreDev: 'استكشف ديف كور',
      hub: 'مركز المطورين', libs: 'دمج المكتبة', devcore: 'ديف كور',
      locale: 'العربية (مصر)', choices: 'خيارات الخصوصية', contact: 'تواصل مع كور',
      privacy: 'الخصوصية', terms: 'شروط الاستخدام', brand: 'العلامات التجارية',
      ads: 'عن إعلاناتنا', copy: '© كور 2026'
    },
    en: {
      discover: 'Discover Core', devs: 'Developers', about: 'About Core', apps: 'Apps',
      updates: 'Updates', exploreCore: 'Explore Core', exploreDev: 'Explore DevCore',
      hub: 'Developer hub', libs: 'Library integration', devcore: 'DevCore',
      locale: 'English (United States)', choices: 'Privacy choices', contact: 'Contact Core',
      privacy: 'Privacy', terms: 'Terms of use', brand: 'Trademarks',
      ads: 'About our ads', copy: '© Core 2026'
    }
  };

  var chev = '<svg class="csf-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>';
  var globe = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"></circle><path d="M2.5 12h19M12 2.5c3 3 3 16 0 19M12 2.5c-3 3-3 16 0 19"></path></svg>';

  function group(id, heading, links, t) {
    var items = links.map(function (l) {
      return '<a href="' + l[1] + '">' + l[0] + '</a>';
    }).join('');
    return '<section class="csf-group" data-group="' + id + '" data-open="true">' +
      '<h2 class="csf-heading"><button type="button" class="csf-toggle" aria-expanded="true" aria-controls="csf-' + id + '-links">' +
      '<span>' + heading + '</span>' + chev + '</button></h2>' +
      '<div class="csf-rule" aria-hidden="true"></div>' +
      '<nav class="csf-links" id="csf-' + id + '-links" aria-label="' + heading + '">' + items + '</nav></section>';
  }

  function build() {
    var t = ar() ? T.ar : T.en;
    var el = document.createElement('footer');
    el.id = 'core-site-footer';
    el.className = 'core-site-footer';
    el.setAttribute('dir', ar() ? 'rtl' : 'ltr');
    el.setAttribute('aria-label', 'Footer');

    el.innerHTML =
      '<div class="csf-upper">' +
        '<div class="csf-brand"><a href="' + CORE + '" title="Core">' +
        '<img src="' + LOGO + '" alt="Core" width="80" height="28" draggable="false"></a></div>' +
        '<div class="csf-columns">' +
          group('discover', t.discover, [
            [t.about, CORE + '/about/'],
            [t.apps, CORE + '/apps/'],
            [t.updates, CORE + '/updates/'],
            [t.exploreCore, CORE + '/#/search'],
            [t.exploreDev, DEV]
          ], t) +
          group('developers', t.devs, [
            [t.hub, CORE + '/developers/'],
            [t.libs, CORE + '/libraries/'],
            [t.devcore, DEV]
          ], t) +
        '</div>' +
      '</div>' +
      '<div class="csf-lower"><div class="csf-lower-inner">' +
        '<div class="csf-lower-links">' +
          '<a class="csf-locale" href="' + CORE + '/preferences/" aria-label="Language">' + globe + '<span>' + t.locale + '</span></a>' +
          '<a href="' + CORE + '/choices/">' + t.choices + '</a>' +
          '<a href="' + CORE + '/contact/">' + t.contact + '</a>' +
          '<a href="' + CORE + '/privacy/">' + t.privacy + '</a>' +
          '<a href="' + CORE + '/terms/">' + t.terms + '</a>' +
          '<a href="' + CORE + '/brand/">' + t.brand + '</a>' +
          '<a href="' + CORE + '/ads/">' + t.ads + '</a>' +
        '</div>' +
        '<span class="csf-copy">' + t.copy + '</span>' +
      '</div></div>';

    document.body.appendChild(el);

    // the groups fold on small screens, exactly like Core
    el.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.csf-toggle') : null;
      if (!b) return;
      var g = b.closest('.csf-group');
      var open = g.getAttribute('data-open') === 'true';
      g.setAttribute('data-open', open ? 'false' : 'true');
      b.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
  }

  function visible(node) {
    if (!node) return false;
    var r = node.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    var cs = getComputedStyle(node);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
  }

  function exists(re) {
    var all = document.querySelectorAll('button,a,[role="button"]');
    for (var i = 0; i < all.length; i++) {
      if (re.test((all[i].textContent || '').trim())) return all[i];
    }
    return null;
  }

  function byText(re) {
    var all = document.querySelectorAll('button,a,[role="button"]');
    for (var i = 0; i < all.length; i++) {
      var t = (all[i].textContent || '').trim();
      if (re.test(t) && visible(all[i])) return all[i];
    }
    return null;
  }

  /* home page only: not on the sign-in screen, not during onboarding */
  /* whatever is actually on top in the middle of the screen is the page we are on */
  function activeScreen() {
    var el = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
    if (!el || !el.closest) return null;
    if (el.closest('#screen-login')) return 'login';
    if (el.closest('#screen-1')) return 'home';
    return null;
  }

  function sync() {
    var el = document.getElementById('core-site-footer');
    if (!el) return;
    var onboarding = !!document.getElementById('dcOnb');
    var onCallback = location.pathname.indexOf('/auth/callback') === 0;
    var screen = activeScreen();
    var hide = screen !== 'home' || onboarding || onCallback;
    var isHidden = el.hasAttribute('hidden');
    if (hide && !isHidden) el.setAttribute('hidden', '');
    else if (!hide && isHidden) el.removeAttribute('hidden');
  }

  function start() {
    if (document.getElementById('core-site-footer')) { sync(); return; }
    build();
    sync();
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; sync(); }, 200);
    }).observe(document.body, {
      childList: true, subtree: true, characterData: true, attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'aria-hidden']
    });
    document.addEventListener('click', function () { setTimeout(sync, 60); setTimeout(sync, 320); }, true);
    var n = 0;
    var iv = setInterval(function () { sync(); if (++n > 20) clearInterval(iv); }, 300);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
