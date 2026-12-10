/* DevCore — core client (classic script, loaded before every other patch script).
   One place for the API origin, the session keys and the JSON call wrapper, so
   no other file hard-codes a URL or a storage key again. Exposes window.DC. */
(function () {
  var meta = document.querySelector('meta[name="devcore:api"]');
  var API = (meta && meta.content ? meta.content : 'https://dev-core-api.devcore228.workers.dev').replace(/\/+$/, '');
  var SESSION = '__core_session';
  var USER = '__core_user';

  function safe(fn, fallback) { try { return fn(); } catch (e) { return fallback; } }

  function token() {
    return safe(function () {
      return sessionStorage.getItem(SESSION) || localStorage.getItem(SESSION) || '';
    }, '');
  }

  function user() {
    return safe(function () { return JSON.parse(sessionStorage.getItem(USER) || 'null'); }, null);
  }

  function setSession(value) {
    safe(function () { sessionStorage.setItem(SESSION, value); });
    safe(function () { localStorage.setItem(SESSION, value); });
  }

  function setUser(value) {
    safe(function () { sessionStorage.setItem(USER, JSON.stringify(value)); });
  }

  function clearSession() {
    safe(function () { sessionStorage.removeItem(SESSION); });
    safe(function () { localStorage.removeItem(SESSION); });
    safe(function () { sessionStorage.removeItem(USER); });
  }

  /* One JSON call shape for the whole worker:
     success -> { ok: true, ... }   failure -> Error with .code and .status */
  function api(path, options) {
    var opts = options || {};
    var headers = { 'content-type': 'application/json' };
    var bearer = opts.token === undefined ? token() : opts.token;
    if (bearer) headers.authorization = 'Bearer ' + bearer;
    if (opts.headers) Object.keys(opts.headers).forEach(function (k) { headers[k] = opts.headers[k]; });

    return fetch(API + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: 'omit'
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
        if (!res.ok || (data && data.ok === false)) {
          var err = new Error((data && (data.message || data.error)) || 'HTTP ' + res.status);
          err.code = (data && data.error) || 'http_' + res.status;
          err.status = res.status;
          throw err;
        }
        return data || {};
      });
    });
  }

  window.DC = {
    API: API,
    SESSION: SESSION,
    USER: USER,
    token: token,
    user: user,
    setSession: setSession,
    setUser: setUser,
    clearSession: clearSession,
    api: api,
    url: function (path) { return API + path; }
  };
})();
