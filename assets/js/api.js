// Minimal client for the Dev Core API. It adds no UI of its own: pages call
// window.DevCoreAPI when they need data, and the connection state is exposed
// as <html data-api="up|down"> so any screen can read it.
(function () {
  var cfg = window.DEV_CORE_CONFIG || {};
  var base = String(cfg.API_BASE || '').replace(/\/+$/, '');
  var timeout = cfg.REQUEST_TIMEOUT_MS || 12000;

  function withTimeout(promise) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error('timeout')); }, timeout);
      promise.then(function (v) { clearTimeout(t); resolve(v); },
                   function (e) { clearTimeout(t); reject(e); });
    });
  }

  function request(path, options) {
    options = options || {};
    var headers = Object.assign({ accept: 'application/json' }, options.headers || {});
    if (options.body !== undefined && !headers['content-type']) {
      headers['content-type'] = 'application/json';
    }
    return withTimeout(fetch(base + path, {
      method: options.method || 'GET',
      headers: headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: 'omit',
      mode: 'cors'
    })).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          var err = new Error((data && data.message) || ('HTTP ' + res.status));
          err.status = res.status;
          err.code = data && data.error;
          throw err;
        }
        return data;
      });
    });
  }

  var api = {
    base: base,
    get: function (path) { return request(path); },
    post: function (path, body) { return request(path, { method: 'POST', body: body }); },
    del: function (path) { return request(path, { method: 'DELETE' }); },
    health: function () { return request('/health'); }
  };

  window.DevCoreAPI = api;

  // One connection probe on load. No visual output, no layout change.
  api.health().then(function (r) {
    document.documentElement.setAttribute('data-api', r && r.ok ? 'up' : 'down');
  }).catch(function () {
    document.documentElement.setAttribute('data-api', 'down');
  });
})();
