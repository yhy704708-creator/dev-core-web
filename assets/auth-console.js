/* Core Auth — the console where a developer registers projects with Core.
   One interface: sidebar + projects, a stepped wizard, and per-project pages.
   Everything talks to the worker through window.DC. */

(function () {
  var DC = window.DC || {};
  var API = DC.API;
  var SESSION = DC.SESSION;
  var USER = DC.USER;
  var LOCKED = 'openid';

  var ICON = {
    home: 'M3 10.5 12 3l9 7.5V21H3z',
    lib: 'M4 5h4v14H4zM10 5h4v14h-4zM16 6l3.4 1.2L16 20l-3.4-1.2z',
    grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    key: 'M14 7a4 4 0 1 0-3.5 4L12 12l1 1 2-2 1 1 2-2 1 1 1-3z',
    back: 'M15 6l-6 6 6 6',
    plus: 'M12 5v14M5 12h14',
    globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3.5 3 14.5 0 18',
    phone: 'M7 3h10v18H7zM10 18h4',
    chrome: 'M12 3a9 9 0 0 1 8 5H12a4 4 0 0 0-3.5 6L5 8a9 9 0 0 1 7-5zM12 21a9 9 0 0 1-7.5-4H12a4 4 0 0 0 3.6-2.4',
    tv: 'M3 6h18v10H3zM8 20h8',
    desk: 'M3 5h18v10H3zM9 19h6',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.3 1a7 7 0 0 0-1.7-1L14.5 3h-4l-.4 2.6a7 7 0 0 0-1.7 1l-2.3-1-2 3.4L6 11a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7 7 0 0 0 1.7-1l2.3 1 2-3.4-2-1.5c.1-.3.1-.7.1-1z'
  };

  var TYPES = [
    { id: 'web', name: 'تطبيق ويب', icon: 'globe' },
    { id: 'android', name: 'أندرويد', icon: 'phone' },
    { id: 'chrome', name: 'إضافة كروم', icon: 'chrome' },
    { id: 'ios', name: 'iOS', icon: 'phone' },
    { id: 'tv', name: 'أجهزة التلفاز', icon: 'tv' },
    { id: 'desktop', name: 'سطح المكتب', icon: 'desk' }
  ];

  var LIBRARY = [
    { id: 'openid', name: 'تسجيل الدخول مع Core', desc: 'الهوية الأساسية: معرّف ثابت لكل حساب. مثبتة دائمًا ولا يمكن إزالتها.', locked: true, icon: 'key' },
    { id: 'profile', name: 'الملف الشخصي', desc: 'الاسم واسم المستخدم وصورة الحساب.', icon: 'user' },
    { id: 'email', name: 'البريد الإلكتروني', desc: 'البريد المرتبط بحساب Core.', icon: 'user' },
    { id: 'stream', name: 'Core Stream', desc: 'إدارة حساب البث والمحتوى.', soon: true, icon: 'tv' },
    { id: 'search', name: 'Core Search', desc: 'سجل البحث والاهتمامات.', soon: true, icon: 'grid' },
    { id: 'weather', name: 'Core Weather', desc: 'بيانات الطقس للمستخدم.', soon: true, icon: 'globe' }
  ];

  var STEPS = [
    { id: 'name', title: 'اسم المشروع', hint: 'الاسم اللي هيظهر لك في الكونسول. من 2 لـ 60 حرف.' },
    { id: 'type', title: 'نوع التطبيق', hint: 'اختار نوع التطبيق اللي هيتصل بكور.' },
    { id: 'redirects', title: 'عناوين إعادة التوجيه', hint: 'كور بيرجّع الزائر على واحد من العناوين دي بعد تسجيل الدخول. لازم https.' },
    { id: 'appname', title: 'اسم التطبيق', hint: 'الاسم اللي هيظهر للزائر في شاشة الموافقة.' },
    { id: 'support', title: 'بريد الدعم', hint: 'العنوان اللي الزائر يكتب عليه لو حصلت مشكلة.' },
    { id: 'logo', title: 'الشعار', hint: 'رابط صورة شعار التطبيق (مربع، 512×512 على الأقل).' },
    { id: 'homepage', title: 'الصفحة الرئيسية', hint: 'رابط الصفحة الرئيسية للتطبيق.' },
    { id: 'privacy', title: 'سياسة الخصوصية', hint: 'رابط سياسة الخصوصية. مطلوب للنشر في وضع الإنتاج.' },
    { id: 'terms', title: 'شروط الخدمة', hint: 'رابط شروط الخدمة.' },
    { id: 'domains', title: 'النطاقات المصرح بها', hint: 'النطاقات اللي مسموح للتطبيق يشتغل عليها. واحد في كل سطر.' },
    { id: 'scopes', title: 'الصلاحيات', hint: 'اللي التطبيق هيوصله من حساب المستخدم. تسجيل الدخول مثبتة دائمًا.' }
  ];

  var state = {
    projects: [],
    project: null,
    loading: true,
    error: '',
    secret: '',
    wizard: null,
    busy: false
  };

  var root = null;

  /* Coming back from Core the session arrives in the hash; keep it and clean the URL. */
  (function takeSession() {
    var h = new URLSearchParams(location.hash.replace(/^#/, ''));
    var t = h.get('session');
    if (!t) return;
    try { if (DC.setSession) DC.setSession(t); else sessionStorage.setItem(SESSION, t); } catch (e) {}
    try { history.replaceState({}, '', location.pathname + '#/home'); } catch (e) {}
  })();

  /* ---------------- helpers ---------------- */
  function token() {
    try { return sessionStorage.getItem(SESSION) || localStorage.getItem(SESSION) || ''; } catch (e) { return ''; }
  }
  function me() {
    try { return JSON.parse(sessionStorage.getItem(USER) || 'null'); } catch (e) { return null; }
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ico(name, cls) {
    return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
      (ICON[name] || ICON.grid) + '"/></svg>';
  }
  function api(path, opts) {
    var o = opts || {};
    o.headers = Object.assign({ 'content-type': 'application/json', authorization: 'Bearer ' + token() }, o.headers || {});
    return fetch(API + path, o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error(d.message || d.error || ('HTTP ' + r.status));
        return d;
      });
    });
  }
  function route() {
    var h = location.hash.replace(/^#/, '');
    return h || '/home';
  }
  function go(h) { location.hash = h; }
  function fmtDate(ms) {
    if (!ms) return '—';
    try { return new Date(ms).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return '—'; }
  }
  function typeName(id) {
    var t = TYPES.filter(function (x) { return x.id === id; })[0];
    return t ? t.name : 'تطبيق ويب';
  }
  function copy(text, btn) {
    var done = function () {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = 'تم النسخ';
      setTimeout(function () { btn.textContent = old; }, 1400);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(done);
    } else {
      var ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove(); done();
    }
  }

  /* ---------------- data ---------------- */
  function loadProjects() {
    return api('/v1/projects').then(function (d) {
      state.projects = d.projects || [];
      state.loading = false;
      return state.projects;
    }).catch(function (e) {
      state.loading = false;
      state.error = e.message;
      state.projects = [];
    });
  }
  function loadProject(id) {
    return api('/v1/projects/' + id).then(function (d) {
      state.project = d.project;
      return d.project;
    }).catch(function (e) { state.error = e.message; return null; });
  }
  function saveProject(id, patch) {
    state.busy = true;
    return api('/v1/projects/' + id, { method: 'PATCH', body: JSON.stringify(patch) })
      .then(function (d) {
        state.project = d.project;
        var i = state.projects.findIndex(function (p) { return p.id === d.project.id; });
        if (i > -1) state.projects[i] = d.project;
        state.busy = false;
        return d.project;
      })
      .catch(function (e) { state.busy = false; state.error = e.message; throw e; });
  }

  /* ---------------- shell ---------------- */
  function sidebar(active, project) {
    var prod = state.projects.filter(function (p) { return p.status === 'production'; }).length;
    var u = me();
    var initial = ((u && (u.name || u.username)) || 'ك').trim().charAt(0).toUpperCase();
    var pic = u && u.picture;

    var nav = [
      { id: 'home', href: '#/home', label: 'الرئيسية', icon: 'home' },
      { id: 'library', href: '#/library', label: 'المكتبة', icon: 'lib' },
      { id: 'projects', href: '#/projects', label: 'المشاريع', icon: 'grid', count: state.projects.length }
    ];

    var html = '<aside class="ac-side">' +
      '<div class="ac-brand"><div class="ac-mark">&lt;/&gt;</div>' +
      '<div><b>مصادقة كور</b><span>Core Auth</span></div></div>' +
      '<nav class="ac-nav"><div class="ac-nav-label">الكونسول</div>' +
      nav.map(function (n) {
        return '<a class="ac-link' + (active === n.id ? ' on' : '') + '" href="' + n.href + '">' +
          ico(n.icon) + '<span>' + n.label + '</span>' +
          (n.count ? '<span class="count">' + n.count + '</span>' : '') + '</a>';
      }).join('') +
      '</nav>';

    if (project) {
      html += '<nav class="ac-nav"><div class="ac-nav-label">' + esc(project.name) + '</div>' +
        [['overview', 'نظرة عامة', 'chart'], ['branding', 'العلامة التجارية', 'key'], ['audience', 'الجمهور', 'user'],
         ['data', 'الوصول إلى البيانات', 'lib'], ['settings', 'الإعدادات', 'settings']].map(function (x) {
          var on = active === 'p:' + x[0];
          return '<a class="ac-link' + (on ? ' on' : '') + '" href="#/p/' + project.id + '/' + x[0] + '">' +
            ico(x[2]) + '<span>' + x[1] + '</span></a>';
        }).join('') + '</nav>';
    }

    html += '<div class="ac-side-foot">' +
      '<a class="ac-link" href="/">' + ico('back') + '<span>رجوع للموقع</span></a>' +
      '<div class="ac-who"><div class="av">' + (pic ? '<img src="' + esc(pic) + '" alt="">' : esc(initial)) + '</div>' +
      '<div><b>' + esc((u && (u.name || u.username)) || 'حساب كور') + '</b>' +
      '<span>' + esc(u && u.username ? '@' + u.username : '') + '</span></div></div>' +
      '</div></aside>';
    return html;
  }

  function top(title, sub, actions) {
    return '<div class="ac-top"><div><h1>' + esc(title) + '</h1>' +
      (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>' +
      (actions ? '<div class="ac-actions" style="margin:0">' + actions + '</div>' : '') + '</div>';
  }

  /* ---------------- views ---------------- */
  function viewHome() {
    var total = state.projects.length;
    var prod = state.projects.filter(function (p) { return p.status === 'production'; }).length;
    var test = total - prod;

    var body = top('الرئيسية', 'إحصائيات مشاريعك وكل عميل أنشأته.',
      '<a class="ac-btn primary" href="#/new">' + ico('plus') + 'إنشاء مشروع</a>') +
      '<div class="ac-stats">' +
      stat('المشاريع', total, 'إجمالي العملاء') +
      stat('في الإنتاج', prod, 'موثّق وجاهز') +
      stat('تجريبي', test, 'قيد الاختبار') +
      '</div>';

    if (state.loading) body += '<div class="ac-skel"></div>';
    else if (!total) {
      body += '<div class="ac-empty"><b>مفيش مشاريع لسه</b>' +
        'أول مشروع بيفتح لك صلاحية تسجيل الدخول مع كور في تطبيقك.<br><br>' +
        '<a class="ac-btn primary" href="#/new">' + ico('plus') + 'إنشاء مشروع</a></div>';
    } else {
      body += '<div class="ac-grid">' + state.projects.map(card).join('') + '</div>';
    }
    return body;
  }

  function stat(k, v, sub) {
    return '<div class="ac-stat"><div class="k">' + esc(k) + '</div>' +
      '<div class="v">' + v + '</div><div class="sub">' + esc(sub || '') + '</div></div>';
  }

  function card(p) {
    var mark = p.logo_url
      ? '<div class="mark"><img src="' + esc(p.logo_url) + '" alt=""></div>'
      : '<div class="mark">' + esc((p.name || '?').trim().charAt(0)) + '</div>';
    return '<a class="ac-card" href="#/p/' + p.id + '/overview">' +
      '<div class="head">' + mark + '<div><h3>' + esc(p.name) + '</h3>' +
      '<div class="meta">' + esc(typeName(p.app_type)) + ' · ' + fmtDate(p.created_at) + '</div></div></div>' +
      '<p class="desc">' + esc((p.redirect_uris || []).length) + ' عنوان إعادة توجيه · ' +
      esc((p.scopes || []).length) + ' صلاحية</p>' +
      '<div class="foot">' + (p.status === 'production'
        ? '<span class="ac-pill ok">إنتاج</span>'
        : '<span class="ac-pill warn">تجريبي</span>') +
      '<span class="ac-pill">فتح ' + ico('back') + '</span></div></a>';
  }

  function viewLibrary() {
    var items = LIBRARY.map(function (l) {
      var on = l.locked || (state.project ? (state.project.scopes || []).indexOf(l.id) > -1 : l.id === 'profile');
      return '<div class="ac-lib-item' + (l.soon ? ' off' : '') + '">' +
        '<div class="ico">' + ico(l.icon) + '</div>' +
        '<div class="body"><b>' + esc(l.name) + '</b><span>' + esc(l.desc) + '</span></div>' +
        (l.locked ? '<span class="ac-pill ok">مثبتة دائمًا</span>'
          : l.soon ? '<span class="ac-pill">قريبًا</span>'
            : '<span class="ac-pill' + (on ? ' accent' : '') + '">' + (on ? 'متاحة' : 'اختيارية') + '</span>') +
        '</div>';
    }).join('');

    return top('المكتبة', 'الحاجات اللي تقدر توصّلها من حساب كور عبر تسجيل الدخول.') +
      '<div class="ac-notice" style="margin-bottom:16px">' + ico('key') +
      '<div>صلاحية تسجيل الدخول (openid) مثبتة تلقائيًا في كل مشروع، لأنها أساس الدخول نفسه.</div></div>' +
      '<div class="ac-lib">' + items + '</div>';
  }

  function viewProjects() {
    var body = top('المشاريع', 'كل عملاء OAuth اللي أنشأتها.',
      '<a class="ac-btn primary" href="#/new">' + ico('plus') + 'إنشاء مشروع</a>');
    if (!state.projects.length) {
      return body + '<div class="ac-empty"><b>مفيش مشاريع</b>ابدأ بمشروع جديد وسيب الباقي علينا.</div>';
    }
    body += '<div class="ac-field" style="max-width:340px"><input class="ac-input" id="acSearch" ' +
      'placeholder="ابحث باسم المشروع..." autocomplete="off"></div>' +
      '<div class="ac-grid" id="acList">' + state.projects.map(card).join('') + '</div>';
    return body;
  }

  /* ---------------- wizard ---------------- */
  function startWizard() {
    state.wizard = {
      step: 0,
      data: {
        name: '', app_type: 'web', redirect_uris: [], homepage: '',
        support_email: '', logo_url: '', privacy_url: '', terms_url: '',
        authorized_domains: [], scopes: ['openid', 'profile']
      }
    };
    go('#/new');
  }

  function viewWizard() {
    var w = state.wizard || (startWizard(), state.wizard);
    var step = STEPS[w.step];
    var d = w.data;

    var bar = '<div class="ac-steps">' + STEPS.map(function (s, i) {
      var cls = i === w.step ? ' on' : (i < w.step ? ' done' : '');
      return '<span class="ac-step' + cls + '"><i>' + (i < w.step ? '✓' : (i + 1)) + '</i>' + s.title + '</span>' +
        (i < STEPS.length - 1 ? '<span class="ac-step-sep"></span>' : '');
    }).join('') + '</div>';

    var body = '';
    if (step.id === 'name') {
      body = field('اسم المشروع', 'wName', d.name, 'مثال: تطبيق دفتر');
    } else if (step.id === 'type') {
      body = '<div class="ac-types">' + TYPES.map(function (t) {
        return '<button type="button" class="ac-type' + (d.app_type === t.id ? ' on' : '') + '" data-type="' + t.id + '">' +
          ico(t.icon) + '<span>' + t.name + '</span></button>';
      }).join('') + '</div>';
    } else if (step.id === 'redirects') {
      body = field('عناوين إعادة التوجيه (واحد في كل سطر)', 'wRedirects', (d.redirect_uris || []).join('\n'), 'https://example.com/auth/callback', true) +
        field('رابط الموقع', 'wHomepage', d.homepage, 'https://example.com');
    } else if (step.id === 'appname') {
      body = field('اسم التطبيق', 'wAppName', d.app_name || d.name, 'الاسم اللي هيظهر في شاشة الموافقة');
    } else if (step.id === 'support') {
      body = field('بريد الدعم', 'wSupport', d.support_email, 'support@example.com');
    } else if (step.id === 'logo') {
      body = field('رابط الشعار', 'wLogo', d.logo_url, 'https://example.com/logo.png');
    } else if (step.id === 'homepage') {
      body = field('الصفحة الرئيسية', 'wHomepage', d.homepage, 'https://example.com');
    } else if (step.id === 'privacy') {
      body = field('رابط سياسة الخصوصية', 'wPrivacy', d.privacy_url, 'https://example.com/privacy');
    } else if (step.id === 'terms') {
      body = field('رابط شروط الخدمة', 'wTerms', d.terms_url, 'https://example.com/terms');
    } else if (step.id === 'domains') {
      body = field('النطاقات المصرح بها (واحد في كل سطر)', 'wDomains', (d.authorized_domains || []).join('\n'), 'https://example.com', true);
    } else if (step.id === 'scopes') {
      body = '<div class="ac-lib">' + LIBRARY.filter(function (l) { return !l.soon; }).map(function (l) {
        var on = l.locked || (d.scopes || []).indexOf(l.id) > -1;
        return '<button type="button" class="ac-lib-item" data-scope="' + l.id + '"' + (l.locked ? ' disabled' : '') + '>' +
          '<div class="ico">' + ico(l.icon) + '</div>' +
          '<div class="body" style="text-align:right"><b>' + esc(l.name) + '</b><span>' + esc(l.desc) + '</span></div>' +
          '<span class="ac-pill' + (on ? ' ok' : '') + '">' + (on ? '✓ مثبتة' : 'تثبيت') + '</span></button>';
      }).join('') + '</div>';
    }

    var last = w.step === STEPS.length - 1;
    var actions = '<div class="ac-actions">' +
      (w.step > 0 ? '<button class="ac-btn" data-wback>السابق</button>' : '<a class="ac-btn" href="#/home">إلغاء</a>') +
      '<div class="spacer"></div>' +
      '<button class="ac-btn primary" data-wnext' + (state.busy ? ' disabled' : '') + '>' +
      (last ? 'إنشاء مشروع' : 'التالي') + '</button></div>';

    return top('إنشاء مشروع', 'خطوة ' + (w.step + 1) + ' من ' + STEPS.length,
      '<a class="ac-btn" href="#/home">رجوع</a>') +
      '<div class="ac-panel">' + bar +
      '<h2>' + esc(step.title) + '</h2><p class="lead">' + esc(step.hint) + '</p>' +
      '<div id="acStepBody">' + body + '</div>' + actions + '</div>';
  }

  function field(label, id, value, ph, multiline) {
    return '<div class="ac-field"><label for="' + id + '">' + esc(label) + '</label>' +
      (multiline
        ? '<textarea class="ac-input" id="' + id + '" dir="ltr" placeholder="' + esc(ph || '') + '">' + esc(value || '') + '</textarea>'
        : '<input class="ac-input" id="' + id + '" dir="ltr" value="' + esc(value || '') + '" placeholder="' + esc(ph || '') + '">') +
      '</div>';
  }

  function readStep() {
    var w = state.wizard, d = w.data, step = STEPS[w.step];
    var val = function (id) { var n = document.getElementById(id); return n ? n.value.trim() : ''; };
    var lines = function (id) {
      return val(id).split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    };

    if (step.id === 'name') {
      d.name = val('wName');
      if (d.name.length < 2) return 'اسم المشروع لازم يكون حرفين على الأقل.';
    } else if (step.id === 'redirects') {
      d.redirect_uris = lines('wRedirects');
      d.homepage = val('wHomepage') || d.homepage;
      if (!d.redirect_uris.length) return 'ضيف عنوان إعادة توجيه واحد على الأقل.';
      if (!d.redirect_uris.every(function (u) { return /^https?:\/\/[^\s]+$/.test(u); })) return 'العناوين لازم تبدأ بـ https://';
    } else if (step.id === 'appname') {
      d.app_name = val('wAppName');
    } else if (step.id === 'support') {
      d.support_email = val('wSupport');
    } else if (step.id === 'logo') {
      d.logo_url = val('wLogo');
    } else if (step.id === 'homepage') {
      d.homepage = val('wHomepage');
    } else if (step.id === 'privacy') {
      d.privacy_url = val('wPrivacy');
    } else if (step.id === 'terms') {
      d.terms_url = val('wTerms');
    } else if (step.id === 'domains') {
      d.authorized_domains = lines('wDomains');
    }
    return '';
  }

  function createProject() {
    var d = state.wizard.data;
    state.busy = true;
    render();
    api('/v1/projects', {
      method: 'POST',
      body: JSON.stringify({
        name: d.name,
        app_type: d.app_type,
        redirect_uris: d.redirect_uris,
        homepage: d.homepage,
        support_email: d.support_email,
        logo_url: d.logo_url,
        privacy_url: d.privacy_url,
        terms_url: d.terms_url,
        authorized_domains: d.authorized_domains,
        scopes: d.scopes
      })
    }).then(function (r) {
      state.busy = false;
      state.project = r.project;
      state.secret = r.project.client_secret || '';
      state.wizard = null;
      loadProjects().then(function () { go('#/p/' + r.project.id + '/credentials'); });
    }).catch(function (e) {
      state.busy = false;
      alert('تعذر إنشاء المشروع: ' + e.message);
      render();
    });
  }

  /* ---------------- project pages ---------------- */
  function projectTabs(p, active) {
    var tabs = [['overview', 'نظرة عامة'], ['branding', 'العلامة التجارية'], ['audience', 'الجمهور'],
      ['data', 'الوصول إلى البيانات'], ['settings', 'الإعدادات']];
    return '<div class="ac-steps" style="gap:8px">' + tabs.map(function (t) {
      return '<a class="ac-step' + (active === t[0] ? ' on' : '') + '" href="#/p/' + p.id + '/' + t[0] + '">' + t[1] + '</a>';
    }).join('') + '</div>';
  }

  function viewProject(p, tab) {
    var head = '<div class="ac-crumb"><a href="#/projects">المشاريع</a> / ' + esc(p.name) + '</div>' +
      top(p.name, typeName(p.app_type) + ' · أنشئ في ' + fmtDate(p.created_at),
        '<a class="ac-btn" href="#/projects">كل المشاريع</a>') + projectTabs(p, tab);
    if (tab === 'credentials') return head + viewCredentials(p);
    if (tab === 'branding') return head + viewBranding(p);
    if (tab === 'audience') return head + viewAudience(p);
    if (tab === 'data') return head + viewData(p);
    if (tab === 'settings') return head + viewSettings(p);
    return head + viewOverview(p);
  }

  function viewOverview(p) {
    return '<div class="ac-stats">' +
      stat('الحالة', p.status === 'production' ? 'إنتاج' : 'تجريبي', p.status === 'production' ? 'موثّق' : 'قيد الاختبار') +
      stat('عناوين الإعادة', (p.redirect_uris || []).length, 'مسجلة') +
      stat('الصلاحيات', (p.scopes || []).length, 'متاحة للتطبيق') +
      '</div>' +
      '<div class="ac-panel"><h2>بيانات الاتصال</h2>' +
      '<p class="lead">معرّف العميل اللي بيعرّف تطبيقك لكور.</p>' +
      '<div class="ac-secret"><code>' + esc(p.client_id) + '</code>' +
      '<button class="ac-btn sm" data-copy="' + esc(p.client_id) + '">نسخ</button></div>' +
      '<div class="ac-actions"><a class="ac-btn" href="#/p/' + p.id + '/data">طريقة الاتصال</a>' +
      '<a class="ac-btn" href="#/p/' + p.id + '/branding">تعديل العلامة التجارية</a></div></div>' +
      '<div class="ac-panel"><h2>حركة المرور والأخطاء</h2>' +
      '<p class="lead">الإحصائيات بتتجمع من الوركر. التجميع هيتفتح مع ربط التحليلات، ومش هنعرض أرقام مش حقيقية قبل كده.</p>' +
      '<div class="ac-notice">' + ico('chart') + '<div>عدد المستخدمين، الطلبات، والأخطاء هيظهروا هنا أول ما التحليلات تتوصل.</div></div></div>';
  }

  function viewCredentials(p) {
    var secret = state.secret || '';
    return '<div class="ac-panel"><h2>تم إنشاء المشروع</h2>' +
      '<p class="lead">القيمة السرية بتظهر مرة واحدة بس. خزّنها في مكان آمن دلوقتي.</p>' +
      '<div class="ac-field"><label>معرّف العميل · Client ID</label>' +
      '<div class="ac-secret"><code>' + esc(p.client_id) + '</code>' +
      '<button class="ac-btn sm" data-copy="' + esc(p.client_id) + '">نسخ</button></div></div>' +
      (secret
        ? '<div class="ac-field"><label>القيمة السرية · Client Secret</label>' +
          '<div class="ac-secret"><code>' + esc(secret) + '</code>' +
          '<button class="ac-btn sm" data-copy="' + esc(secret) + '">نسخ</button></div>' +
          '<div class="hint">لو ضاعت، اعمل مشروع جديد أو تواصل معانا لإعادة التوليد.</div></div>'
        : '<div class="ac-notice warn">' + ico('key') +
          '<div>القيمة السرية مش بتتخزن في الكونسول بعد الإنشاء. لو محتاجها تاني، تواصل معانا.</div></div>') +
      '<div class="ac-actions"><a class="ac-btn primary" href="#/p/' + p.id + '/overview">فتح المشروع</a></div></div>' +
      '<div class="ac-panel"><h2>طريقة الاتصال</h2>' +
      '<p class="lead">وجّه الزائر لرابط التفويض، وبعد الموافقة كور يرجّعه على عنوان الإعادة بالكود.</p>' +
      '<div class="ac-code">' + esc('GET ' + API + '/auth/start?intent=1&next=/') + '\n' +
      esc('client_id=' + p.client_id) + '\n' +
      esc('redirect_uri=' + ((p.redirect_uris || [])[0] || 'https://example.com/auth/callback')) + '\n' +
      esc('scope=' + (p.scopes || []).join(' ')) + '</div>' +
      '<div class="ac-actions"><button class="ac-btn" data-copy="' + esc(API + '/auth/start?intent=1&next=/') + '">نسخ رابط البدء</button></div></div>';
  }

  function viewBranding(p) {
    return '<div class="ac-panel"><h2>العلامة التجارية</h2>' +
      '<p class="lead">البيانات اللي الزائر يشوفها في شاشة الموافقة.</p>' +
      '<div class="ac-row">' +
      '<div class="ac-field"><label>اسم التطبيق</label><input class="ac-input" id="bName" value="' + esc(p.name) + '"></div>' +
      '<div class="ac-field"><label>بريد الدعم</label><input class="ac-input" id="bSupport" dir="ltr" value="' + esc(p.support_email || '') + '"></div>' +
      '</div>' +
      '<div class="ac-field"><label>رابط الشعار</label><input class="ac-input" id="bLogo" dir="ltr" value="' + esc(p.logo_url || '') + '"></div>' +
      '<div class="ac-row">' +
      '<div class="ac-field"><label>الصفحة الرئيسية</label><input class="ac-input" id="bHome" dir="ltr" value="' + esc(p.homepage || '') + '"></div>' +
      '<div class="ac-field"><label>سياسة الخصوصية</label><input class="ac-input" id="bPrivacy" dir="ltr" value="' + esc(p.privacy_url || '') + '"></div>' +
      '</div>' +
      '<div class="ac-row">' +
      '<div class="ac-field"><label>شروط الخدمة</label><input class="ac-input" id="bTerms" dir="ltr" value="' + esc(p.terms_url || '') + '"></div>' +
      '<div class="ac-field"><label>النطاقات المصرح بها (سطر لكل نطاق)</label>' +
      '<textarea class="ac-input" id="bDomains" dir="ltr">' + esc((p.authorized_domains || []).join('\n')) + '</textarea></div>' +
      '</div>' +
      '<div class="ac-actions"><button class="ac-btn primary" data-save-branding' + (state.busy ? ' disabled' : '') + '>حفظ التغييرات</button></div>' +
      '</div>';
  }

  function viewAudience(p) {
    var req = [
      ['اسم التطبيق', !!p.name],
      ['بريد الدعم', !!p.support_email],
      ['الشعار', !!p.logo_url],
      ['الصفحة الرئيسية', !!p.homepage],
      ['سياسة الخصوصية', !!p.privacy_url],
      ['شروط الخدمة', !!p.terms_url]
    ];
    var missing = req.filter(function (r) { return !r[1]; });

    return '<div class="ac-panel"><h2>وضع التطبيق</h2>' +
      '<p class="lead">التطبيق بيفضل تجريبي لحد ما العلامة التجارية تكتمل والتوثيق يتم.</p>' +
      '<div class="ac-actions" style="margin-top:0">' +
      '<button class="ac-btn' + (p.status === 'testing' ? ' primary' : '') + '" data-status="testing">تجريبي</button>' +
      '<button class="ac-btn' + (p.status === 'production' ? ' primary' : '') + '" data-status="production"' +
      (missing.length ? ' disabled' : '') + '>إنتاج</button>' +
      (missing.length ? '<span class="ac-pill warn">' + missing.length + ' عنصر ناقص</span>' : '<span class="ac-pill ok">مكتمل</span>') +
      '</div>' +
      (missing.length
        ? '<div class="ac-notice warn" style="margin-top:14px">' + ico('key') + '<div>ناقص: ' +
          esc(missing.map(function (m) { return m[0]; }).join('، ')) +
          '. كمّل العلامة التجارية وبعدها فعّل الإنتاج.</div></div>'
        : '<div class="ac-notice ok" style="margin-top:14px">' + ico('key') +
          '<div>العلامة التجارية مكتملة. التوثيق النهائي بيتم بمراجعة آلية من فريق كور.</div></div>') +
      '</div>' +
      '<div class="ac-panel"><h2>مستخدمون تجريبيون</h2>' +
      '<p class="lead">مسموح لحد 200 مستخدم تجريبي يستخدموا التطبيق قبل الإنتاج.</p>' +
      '<div id="acTesters">' + testersList(p) + '</div></div>';
  }

  function testersList(p) {
    var list = p.test_users || [];
    return '<div class="ac-actions" style="margin-top:0">' +
      '<input class="ac-input" id="tEmail" dir="ltr" placeholder="user@example.com" style="max-width:260px">' +
      '<button class="ac-btn" data-add-tester>إضافة</button>' +
      '<span class="ac-pill">' + list.length + ' / 200</span></div>' +
      (list.length
        ? '<div class="ac-lib" style="margin-top:12px">' + list.map(function (t) {
            return '<div class="ac-lib-item"><div class="ico">' + ico('user') + '</div>' +
              '<div class="body"><b dir="ltr" style="text-align:left">' + esc(t) + '</b></div>' +
              '<button class="ac-btn sm" data-del-tester="' + esc(t) + '">إزالة</button></div>';
          }).join('') + '</div>'
        : '<div class="ac-empty" style="margin-top:12px">مفيش مستخدمين تجريبيين لسه.</div>');
  }

  function viewData(p) {
    var scopes = p.scopes || [];
    return '<div class="ac-panel"><h2>الوصول إلى البيانات</h2>' +
      '<p class="lead">الصلاحيات اللي التطبيق بيوصله منها، ومستوى حساسية كل واحدة.</p>' +
      '<div class="ac-lib">' + LIBRARY.filter(function (l) { return !l.soon; }).map(function (l) {
        var on = scopes.indexOf(l.id) > -1;
        return '<div class="ac-lib-item"><div class="ico">' + ico(l.icon) + '</div>' +
          '<div class="body"><b>' + esc(l.name) + '</b><span>' + esc(l.desc) + '</span></div>' +
          '<span class="ac-pill' + (on ? ' ok' : '') + '">' + (on ? 'ممنوحة' : 'غير ممنوحة') + '</span></div>';
      }).join('') + '</div>' +
      '<div class="ac-actions"><a class="ac-btn" href="#/p/' + p.id + '/settings">تعديل الصلاحيات</a></div></div>' +
      '<div class="ac-panel"><h2>مركز التحقق</h2>' +
      '<p class="lead">الصلاحيات الحساسة بتتراجع قبل الإنتاج.</p>' +
      '<div class="ac-notice">' + ico('key') + '<div>مفيش صلاحيات حساسة مختارة حاليًا.</div></div></div>';
  }

  function viewSettings(p) {
    return '<div class="ac-panel"><h2>الإعدادات</h2>' +
      '<p class="lead">اسم المشروع والصلاحيات وإدارة المشروع نفسه.</p>' +
      '<div class="ac-field"><label>اسم المشروع</label><input class="ac-input" id="sName" value="' + esc(p.name) + '"></div>' +
      '<div class="ac-field"><label>عناوين إعادة التوجيه (سطر لكل عنوان)</label>' +
      '<textarea class="ac-input" id="sRedirects" dir="ltr">' + esc((p.redirect_uris || []).join('\n')) + '</textarea></div>' +
      '<div class="ac-field"><label>الصلاحيات</label><div class="ac-lib">' +
      LIBRARY.filter(function (l) { return !l.soon; }).map(function (l) {
        var on = l.locked || (p.scopes || []).indexOf(l.id) > -1;
        return '<button type="button" class="ac-lib-item" data-pscope="' + l.id + '"' + (l.locked ? ' disabled' : '') + '>' +
          '<div class="ico">' + ico(l.icon) + '</div>' +
          '<div class="body" style="text-align:right"><b>' + esc(l.name) + '</b><span>' + esc(l.desc) + '</span></div>' +
          '<span class="ac-pill' + (on ? ' ok' : '') + '">' + (on ? '✓' : '') + '</span></button>';
      }).join('') + '</div></div>' +
      '<div class="ac-actions"><button class="ac-btn primary" data-save-settings' + (state.busy ? ' disabled' : '') + '>حفظ</button>' +
      '<div class="spacer"></div><button class="ac-btn danger" data-delete>حذف المشروع</button></div></div>';
  }

  /* ---------------- render ---------------- */
  function view() {
    var r = route();

    if (!token()) {
      return '<div class="ac-app" style="grid-template-columns:1fr"><main class="ac-main" ' +
        'style="display:grid;place-items:center;min-height:100vh;grid-column:1">' +
        '<div style="text-align:center;max-width:380px"><div class="ac-mark" style="margin:0 auto 14px">&lt;/&gt;</div>' +
        '<h1 style="font-size:20px;margin:0 0 8px">مصادقة كور</h1>' +
        '<p style="color:var(--mute);font-size:13.5px;line-height:1.8;margin:0 0 18px">' +
        'كونسول المطورين بيفتح بحساب كور. سجّل دخولك وهترجع هنا تلقائيًا.</p>' +
        '<button class="ac-btn primary" data-dc-signin>تسجيل الدخول باستخدام كور</button></div></main></div>';
    }

    var rp = r.match(/^\/p\/([A-Za-z0-9-]+)\/([a-z]+)$/);
    var active = 'home';
    var project = null;
    var body;

    if (rp) {
      project = state.project && state.project.id === rp[1] ? state.project : null;
      active = 'p:' + rp[2];
      body = project ? viewProject(project, rp[2])
        : '<div class="ac-skel" style="height:220px"></div>';
    } else if (r === '/library') { active = 'library'; body = viewLibrary(); }
    else if (r === '/projects') { active = 'projects'; body = viewProjects(); }
    else if (r === '/new') { active = 'new'; body = viewWizard(); }
    else body = viewHome();

    return '<div class="ac-app">' + sidebar(active, project) +
      '<main class="ac-main">' + body + '</main></div>';
  }

  function render() {
    if (!root) return;
    try { root.innerHTML = view(); }
    catch (err) {
      root.innerHTML = '<pre dir="ltr" style="margin:20px;padding:16px;background:#fff5f5;color:#b91c1c;' +
        'border:1px solid #fecaca;border-radius:12px;font:12px/1.6 monospace;white-space:pre-wrap">' +
        esc((err && err.message) || err) + '\n\n' + esc((err && err.stack) || '') + '</pre>';
      return;
    }
    var s = document.getElementById('acSearch');
    if (s) {
      s.addEventListener('input', function () {
        var q = s.value.trim().toLowerCase();
        var list = document.getElementById('acList');
        if (!list) return;
        var hit = state.projects.filter(function (p) { return p.name.toLowerCase().indexOf(q) > -1; });
        list.innerHTML = hit.length ? hit.map(card).join('') : '<div class="ac-empty">مفيش نتائج.</div>';
      });
    }
  }

  /* ---------------- events ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el;

    if (t.closest('[data-dc-signin]')) {
      e.preventDefault();
      location.href = API + '/auth/start?intent=1&next=' + encodeURIComponent('/auth/');
      return;
    }

    if ((el = t.closest('[data-copy]'))) {
      e.preventDefault();
      copy(el.getAttribute('data-copy'), el);
      return;
    }

    if ((el = t.closest('[data-type]'))) {
      state.wizard.data.app_type = el.getAttribute('data-type');
      render(); return;
    }

    if ((el = t.closest('[data-scope]'))) {
      e.preventDefault();
      var id = el.getAttribute('data-scope');
      var arr = state.wizard.data.scopes;
      var i = arr.indexOf(id);
      if (i > -1) arr.splice(i, 1); else arr.push(id);
      if (arr.indexOf('openid') === -1) arr.unshift('openid');
      render(); return;
    }

    if (t.closest('[data-wnext]')) {
      var err = readStep();
      if (err) { alert(err); return; }
      if (state.wizard.step === STEPS.length - 1) { createProject(); return; }
      state.wizard.step++;
      render(); return;
    }

    if (t.closest('[data-wback]')) {
      readStep();
      if (state.wizard.step > 0) state.wizard.step--;
      render(); return;
    }

    if ((el = t.closest('[data-status]'))) {
      var st = el.getAttribute('data-status');
      saveProject(state.project.id, { status: st }).then(function () { render(); })
        .catch(function (e2) { alert('تعذر التغيير: ' + e2.message); });
      return;
    }

    if (t.closest('[data-save-branding]')) {
      saveProject(state.project.id, {
        name: document.getElementById('bName').value.trim(),
        support_email: document.getElementById('bSupport').value.trim(),
        logo_url: document.getElementById('bLogo').value.trim(),
        homepage: document.getElementById('bHome').value.trim(),
        privacy_url: document.getElementById('bPrivacy').value.trim(),
        terms_url: document.getElementById('bTerms').value.trim(),
        authorized_domains: document.getElementById('bDomains').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean)
      }).then(function () { render(); }).catch(function (e2) { alert('تعذر الحفظ: ' + e2.message); });
      return;
    }

    if (t.closest('[data-save-settings]')) {
      var scopes = (state.project.scopes || []).filter(function (s) { return s !== 'openid'; });
      document.querySelectorAll('[data-pscope]').forEach(function (b) {
        if (b.querySelector('.ac-pill.ok')) scopes.push(b.getAttribute('data-pscope'));
      });
      if (scopes.indexOf('openid') === -1) scopes.unshift('openid');
      saveProject(state.project.id, {
        name: document.getElementById('sName').value.trim(),
        redirect_uris: document.getElementById('sRedirects').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean),
        scopes: scopes
      }).then(function () { render(); }).catch(function (e2) { alert('تعذر الحفظ: ' + e2.message); });
      return;
    }

    if (t.closest('[data-delete]')) {
      if (!confirm('حذف المشروع؟ كل تسجيلات الدخول اللي بتستخدمه هتتوقف.')) return;
      api('/v1/projects/' + state.project.id, { method: 'DELETE' }).then(function () {
        state.project = null;
        return loadProjects();
      }).then(function () { go('#/projects'); render(); })
        .catch(function (e2) { alert('تعذر الحذف: ' + e2.message); });
      return;
    }

    if (t.closest('[data-add-tester]')) {
      var em = (document.getElementById('tEmail').value || '').trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { alert('اكتب بريد صحيح.'); return; }
      var list = (state.project.test_users || []).slice();
      if (list.indexOf(em) > -1) { alert('المستخدم موجود بالفعل.'); return; }
      if (list.length >= 200) { alert('الحد الأقصى 200 مستخدم تجريبي.'); return; }
      list.push(em);
      saveProject(state.project.id, { test_users: list }).then(function () { render(); })
        .catch(function (e2) { alert('تعذر الإضافة: ' + e2.message); });
      return;
    }

    if ((el = t.closest('[data-del-tester]'))) {
      var who = el.getAttribute('data-del-tester');
      var rest = (state.project.test_users || []).filter(function (x) { return x !== who; });
      saveProject(state.project.id, { test_users: rest }).then(function () { render(); })
        .catch(function (e2) { alert('تعذر الإزالة: ' + e2.message); });
      return;
    }
  });

  /* ---------------- boot ---------------- */
  function boot() {
    root = document.getElementById('acApp');
    if (!root) return;
    render();
    if (!token()) return;
    if (!me()) {
      fetch(API + '/v1/me', { headers: { authorization: 'Bearer ' + token() } })
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.ok && d.user && DC.setUser) DC.setUser(d.user); render(); })
        .catch(function () {});
    }
    loadProjects().then(function () {
      var rp = route().match(/^\/p\/([A-Za-z0-9-]+)\/([a-z]+)$/);
      if (rp) return loadProject(rp[1]).then(render);
      render();
    });
  }

  window.addEventListener('hashchange', function () {
    if (!root) return;
    var rp = route().match(/^\/p\/([A-Za-z0-9-]+)\/([a-z]+)$/);
    if (rp && (!state.project || state.project.id !== rp[1])) {
      loadProject(rp[1]).then(render);
    } else {
      render();
    }
  });

  window.__dcConsoleBoot = boot;
  if (location.pathname.indexOf('/auth') === 0) boot();
})();
