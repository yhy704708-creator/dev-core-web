/* Dev Core — «مصادقة Core» lives inside the site, not on a page of its own.
   It borrows the app's own header so it feels like any other screen. */
(function () {
  var HASH = '#/auth';

  function shell() {
    var host = document.getElementById('dcAuthScreen');
    if (host) return host;

    host = document.createElement('section');
    host.id = 'dcAuthScreen';
    host.className = 'dc-auth-screen';
    host.setAttribute('dir', 'rtl');

    var body = document.createElement('div');
    body.className = 'dc-auth-body';
    body.id = 'acApp';

    host.appendChild(body);
    document.body.appendChild(host);
    return host;
  }

  function open() {
    var host = shell();
    try { sessionStorage.setItem('dcAuthOpen', '1'); } catch (e) {}
    // the console script binds to #acApp, so it is created before it loads
    if (window.__dcConsoleBoot && !host.dataset.ready) {
      host.dataset.ready = '1';
    }
    host.classList.add('open');
    document.body.classList.add('dc-auth-open');
    if (window.__dcConsoleBoot) window.__dcConsoleBoot();
    if (location.hash !== HASH) history.replaceState({}, '', HASH);
    if (window.dispatchEvent) window.dispatchEvent(new Event('hashchange'));
  }

  function close() {
    try { sessionStorage.removeItem('dcAuthOpen'); } catch (e) {}
    var host = document.getElementById('dcAuthScreen');
    if (host) host.classList.remove('open');
    document.body.classList.remove('dc-auth-open');
    if (location.hash.indexOf('#/auth') === 0) history.replaceState({}, '', '#/home');
  }

  window.dcOpenAuth = open;

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-dc-auth-close]')) { e.preventDefault(); close(); return; }
  });

  function sync() {
    // only an explicit #/auth link opens the screen, never a flag left from a past visit
    if (location.hash.indexOf('#/auth') === 0) {
      open();
    }
    else {
      var host = document.getElementById('dcAuthScreen');
      if (host) host.classList.remove('open');
      document.body.classList.remove('dc-auth-open');
    }
  }

  // build the host now so the console binds to it when its script loads
  shell();

  window.addEventListener('hashchange', sync);
  sync();
  // the app rewrites the hash on mount, so make sure the screen survives it
  [120, 400, 900].forEach(function (ms) { setTimeout(sync, ms); });
})();
