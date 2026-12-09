
/* Dev Core — Sign in with Core.
   The exchange happens on the worker, never here: the page only forwards the
   code and then reads the session the worker hands back. */
(function () {
  var API = window.DC.API;
  var SESSION = window.DC.SESSION;
  var USER = window.DC.USER;
  var LOGIN = /المتابعة باستخدام كور|تسجيل الدخول/;

  function token() { return sessionStorage.getItem(SESSION) || localStorage.getItem(SESSION) || ''; }
  function profile() {
    try { return JSON.parse(sessionStorage.getItem(USER) || 'null'); } catch (e) { return null; }
  }
  function displayName(p) {
    if (!p) return '';
    return p.name || p.username || '';
  }

  /* ---- 1. arriving from Core: hand the code to the worker ---- */
  var params = new URLSearchParams(location.search);
  if (location.pathname.indexOf('/auth/callback') === 0 && params.get('code')) {
    location.replace(API + '/auth/callback?code=' + encodeURIComponent(params.get('code')) +
      '&state=' + encodeURIComponent(params.get('state') || ''));
    return;
  }

  /* ---- 2. worker sent us back with a session ---- */
  var hash = new URLSearchParams(location.hash.replace(/^#/, ''));
  if (hash.get('session')) {
    sessionStorage.setItem(SESSION, hash.get('session'));
    try { localStorage.setItem(SESSION, hash.get('session')); } catch (e) {}
    history.replaceState({}, '', location.pathname);
  }
  if (hash.get('auth')) {
    sessionStorage.removeItem(SESSION);
    try { localStorage.removeItem(SESSION); } catch (e) {}
    fail(hash.get('auth') + (hash.get('reason') ? ': ' + hash.get('reason') : ''));
    history.replaceState({}, '', '/');
  }

  /* ---- 3. show the real profile instead of the guest placeholder ---- */
  function setText(node, value) { if (node && node.nodeValue !== value) node.nodeValue = value; }

  function applyProfile() {
    var p = profile();
    if (!p) return;
    var name = displayName(p);
    var handle = p.username ? '@' + p.username : '';

    document.querySelectorAll('[data-dc-name]').forEach(function (n) {
      if (n.textContent !== name) n.textContent = name;
    });
    document.querySelectorAll('[data-dc-handle]').forEach(function (n) {
      if (n.textContent !== handle) n.textContent = handle;
    });
    if (p.picture) {
      document.querySelectorAll('[data-dc-avatar-slot]').forEach(function (slot) {
        if (slot.getAttribute('data-filled') === '1') return;
        var img = document.createElement('img');
        img.src = p.picture;
        img.alt = name || 'profile';
        img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:9999px;display:block';
        slot.textContent = '';
        slot.appendChild(img);
        slot.setAttribute('data-filled', '1');
      });
    }
  }

  function watch() {
    applyProfile();
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyProfile(); }, 150);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  /* ---- 4. one real check with the worker: is this session still alive? ---- */
  /* A session left over from an old visit must never push anyone into a sign-in
     screen. Only a session the worker still accepts counts as signed in. */
  var verified = null;
  function verifySession() {
    if (!token()) return Promise.resolve(false);
    if (verified) return verified;
    verified = fetch(API + '/v1/me', { headers: { authorization: 'Bearer ' + token() } })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ok && d.user) { sessionStorage.setItem(USER, JSON.stringify(d.user)); return true; }
        if (d && d.error === 'unauthorized') {
          sessionStorage.removeItem(SESSION);
          try { localStorage.removeItem(SESSION); } catch (e) {}
          sessionStorage.removeItem(USER);
          return false;
        }
        return true;                                   // network hiccup: keep the visitor signed in
      })
      .catch(function () { return true; });
    return verified;
  }
  window.dcVerifySession = verifySession;

  function fail(reason) {
    var bar = document.createElement('div');
    bar.setAttribute('dir', 'rtl');
    bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;padding:10px 14px;' +
      'background:#7f1d1d;color:#fff;font:14px/1.6 system-ui,sans-serif;text-align:center';
    bar.textContent = 'تعذر إكمال تسجيل الدخول (' + reason + ')';
    document.body.appendChild(bar);
  }

  /* ---- 5. buttons ---- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('button,a,[role="button"]') : null;
    if (!el) return;
    var label = (el.textContent || '').trim();

    if (/تبديل الحساب|Switch Account/.test(label)) {
      e.preventDefault();
      // Core keeps the accounts on this device; picking one comes straight back here.
      fetch(API + '/v1/auth/switch')
        .then(function (r) { return r.json(); })
        .then(function (d) {
          location.href = (d && d.ok && d.url) ? d.url : 'https://account.core.kz.ci/#/accounts';
        })
        .catch(function () { location.href = 'https://account.core.kz.ci/#/accounts'; });
      return;
    }
    if (/^(خروج|تسجيل الخروج|Log ?out)$/i.test(label) && token()) {
      e.preventDefault();
      fetch(API + '/v1/auth/logout', { method: 'POST', headers: { authorization: 'Bearer ' + token() } })
        .catch(function () {})
        .then(function () {
          sessionStorage.removeItem(SESSION);
          sessionStorage.removeItem(USER);
          location.href = '/';
        });
      return;
    }
    if (!LOGIN.test(label)) return;
    if (token()) return;
    e.preventDefault();
    e.stopPropagation();
    location.href = API + '/auth/start?next=' + encodeURIComponent('/');
  }, true);

  /* ---- 6. a signed-in visitor goes straight in, never through the landing ---- */
  function byText(re) {
    var all = document.querySelectorAll('button,a,[role="button"]');
    for (var i = 0; i < all.length; i++) {
      var t = (all[i].textContent || '').trim();
      if (re.test(t)) return all[i];
    }
    return null;
  }

  var entering = false;
  function enterApp() {
    if (!token() || entering) return;
    entering = true;
    verifySession().then(function (ok) {
      if (!ok) { entering = false; return; }             // dead session: stay on the site
      runEnter();
    });
  }

  function runEnter() {
    var step = 0;
    var iv = setInterval(function () {
      step++;
      if (step > 40) { clearInterval(iv); entering = false; return; }
      if (document.getElementById('dcOnb')) return;           // onboarding owns the screen
      var body = document.body.innerText || '';

      if (/مرحباً بعودتك|Welcome back/.test(body)) {
        var go = byText(/المتابعة باستخدام كور|Continue with Core/);
        if (go) { go.click(); }
        return;
      }
      var start = byText(/ابدأ الآن|Get started/);
      if (start) { start.click(); return; }
      clearInterval(iv);                                       // already inside
      entering = false;
    }, 250);
  }
  window.dcEnterApp = enterApp;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();
})();

