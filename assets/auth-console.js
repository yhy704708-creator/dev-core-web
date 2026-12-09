/* Core Auth — the console where a developer registers projects with Core. */
(function () {
  var API = window.DC.API;
  var SESSION = window.DC.SESSION;
  var USER = window.DC.USER;
  /* The console lives on its own page (/auth) or in an overlay the visitor opens.
     It never builds itself into the main site, and it never sends anyone to
     sign-in on its own. */
  var app = null;
  function ensureApp() {
    if (app && app.isConnected) return app;
    app = document.getElementById('acApp');
    if (!app) {
      app = document.createElement('div');
      app.id = 'acApp';
      app.className = 'ac-app';
      document.body.appendChild(app);
    }
    return app;
  }
  function consolePage() {
    return location.pathname.indexOf('/auth') === 0 || location.hash.indexOf('#/auth') === 0;
  }

  var state = {
    projects: [],
    project: null,
    loading: true,
    error: '',
    wizard: null,
    menu: false
  };

  var TYPES = [
    ['web', 'تطبيق ويب', 'M4 5h16v11H4z'],
    ['android', 'أندرويد', 'M7 9h10v8H7z'],
    ['chrome', 'إضافة كروم', 'M12 3a9 9 0 109 9'],
    ['ios', 'iOS', 'M8 4h8v14H8z'],
    ['tv', 'أجهزة التلفاز', 'M3 6h18v10H3z'],
    ['desktop', 'تطبيق سطح مكتب', 'M3 5h18v10H3z']
  ];

  var LIBRARY = [
    { id: 'openid', name: 'تسجيل الدخول مع Core', desc: 'الهوية الأساسية: sub الثابت لكل حساب. مثبتة تلقائيًا ولا يمكن إزالتها.', locked: true },
    { id: 'profile', name: 'الملف الشخصي', desc: 'الاسم واسم المستخدم وصورة الحساب.', locked: false },
    { id: 'email', name: 'البريد الإلكتروني', desc: 'البريد المرتبط بحساب Core.', locked: false }
  ];

  var SOON = [
    { name: 'Core Stream', desc: 'إدارة حساب البث والمحتوى.' },
    { name: 'Core Search', desc: 'الوصول لسجل البحث والاهتمامات.' },
    { name: 'Core Weather', desc: 'بيانات الطقس للمستخدم.' }
  ];

  /* ---------------- helpers ---------------- */
  (function takeSession() {
    var h = new URLSearchParams(location.hash.replace(/^#/, ''));
    var t = h.get('session');
    if (!t) return;
    try { window.DC.setSession(t); } catch (e) {}
    history.replaceState({}, '', location.pathname + '#/auth/home');
  })();

  function token() { try { return sessionStorage.getItem(SESSION) || ''; } catch (e) { return ''; } }
  function user() { try { return JSON.parse(sessionStorage.getItem(USER) || 'null'); } catch (e) { return null; } }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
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
  function go(hash) { location.hash = '#/auth' + hash; }
  function route() {
    var h = (location.hash || '').replace(/^#/, '');
    if (h.indexOf('/auth') === 0) h = h.slice(5) || '/home';
    if (!h || h.charAt(0) !== '/') h = '/home';
    return h;
  }
  function initials(name) { return (name || 'P').trim().slice(0, 1).toUpperCase(); }
  function when(ts) {
    try { return new Date(ts).toLocaleDateString('ar', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return ''; }
  }
  function ic(p, extra) {
    return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
      'stroke-linecap="round" stroke-linejoin="round" ' + (extra || '') + '><path d="' + p + '"/></svg>';
  }

  /* ---------------- shell ---------------- */
  function navItem(href, label, icon, active, pill) {
    return '<button class="ac-nav-item ' + (active ? 'active' : '') + '" data-go="' + href + '">' +
      ic(icon) + '<span>' + label + '</span>' + (pill ? '<span class="pill">' + pill + '</span>' : '') + '</button>';
  }

  function shell(title, sub, body, opts) {
    var o = opts || {};
    var u = user();
    var name = (u && (u.name || u.username)) || 'حسابك';
    var handle = (u && u.username) ? '<span dir="ltr">@' + u.username + '</span>' : '';
    var avatar = (u && u.picture)
      ? '<img src="' + esc(u.picture) + '" alt="">'
      : '<span class="ph">' + esc(initials(name)) + '</span>';

    return '<aside class="ac-side ' + (state.menu ? 'open' : '') + '">' +
      '<div class="ac-brand"><div class="ac-brand-mark">&lt;/&gt;</div>' +
      '<div><b>مصادقة Core</b><span>DevCore · Core Account</span></div></div>' +
      '<div class="ac-nav-label">مساحة العمل</div>' +
      navItem('/home', 'الرئيسية', 'M4 11l8-7 8 7v8a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1z', o.nav === 'home') +
      navItem('/library', 'المكتبة', 'M4 5h6v14H4zM14 5h6v14h-6z', o.nav === 'library') +
      navItem('/projects', 'المشاريع', 'M3 7h18v12H3zM3 7l4-3h10l4 3', o.nav === 'projects', String(state.projects.length)) +
      '<div class="ac-side-foot">' +
      '<div class="ac-user">' + avatar + '<div><b>' + esc(name) + '</b><span>' + handle + '</span></div></div>' +
      '<button class="ac-nav-item" data-back-app>' + ic('M15 18l-6-6 6-6') + '<span>رجوع إلى DevCore</span></button>' +
      '</div></aside>' +
      '<div class="ac-main"><header class="ac-top">' +
      '<button class="ac-btn ghost" data-menu style="display:none">☰</button>' +
      '<div><h1>' + esc(title) + '</h1><div class="sub">' + esc(sub || '') + '</div></div>' +
      '<div class="spacer"></div>' + (o.actions || '') +
      '</header><div class="ac-body">' + body + '</div></div>';
  }

  /* ---------------- views ---------------- */
  function viewHome() {
    var ps = state.projects;
    var prod = ps.filter(function (p) { return p.status === 'production'; }).length;
    var test = ps.length - prod;
    var clients = ps.length;

    var stats = '<div class="ac-grid ac-stats" style="margin-bottom:22px">' +
      stat('المشاريع', ps.length, 'كل مشروع = عميل واحد على Core') +
      stat('قيد التجربة', test, 'يعمل للمستخدمين التجريبيين') +
      stat('في الإنتاج', prod, 'متاح للجميع') +
      stat('العملاء', clients, 'client_id صادر من حسابك') +
      '</div>';

    var cards = ps.length
      ? '<div class="ac-grid ac-cards">' + ps.map(projectCard).join('') + '</div>'
      : '<div class="ac-empty"><h3>مافيش مشاريع لسه</h3><p>أول مشروع بيديك client_id و client_secret تربط بيهم تسجيل الدخول.</p>' +
        '<button class="ac-btn primary" data-go="/new">إنشاء مشروع</button></div>';

    return shell('الرئيسية', 'نظرة على مشاريع المصادقة بتاعتك',
      stats + '<div style="display:flex;align-items:center;gap:12px;margin:0 0 16px">' +
      '<h2 style="font-size:15px;margin:0">مشاريعك</h2><div style="flex:1"></div>' +
      '<button class="ac-btn primary" data-go="/new">إنشاء مشروع</button></div>' + cards,
      { nav: 'home', actions: '<button class="ac-btn" data-go="/library">المكتبة</button>' });
  }

  function stat(k, v, hint) {
    return '<div class="ac-stat"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) +
      '</div><div class="hint">' + esc(hint) + '</div></div>';
  }

  function projectCard(p) {
    return '<div class="ac-card" data-go="/p/' + esc(p.id) + '"><div class="glow"></div>' +
      '<div class="ac-card-top"><div class="logo">' + esc(initials(p.name)) + '</div>' +
      '<div style="flex:1;min-width:0"><h3>' + esc(p.name) + '</h3>' +
      '<div class="meta">' + esc(p.client_id) + '</div></div>' +
      '<span class="ac-badge ' + (p.status === 'production' ? 'ok' : 'test') + '">' +
      (p.status === 'production' ? 'إنتاج' : 'تجريبي') + '</span></div>' +
      '<p>' + esc((p.redirect_uris[0] || 'بدون عنوان رجوع')) + '</p>' +
      '<div style="display:flex;gap:8px;align-items:center;font-size:11.5px;color:var(--ac-dim)">' +
      '<span>' + esc(when(p.created_at)) + '</span><span>·</span>' +
      '<span>' + p.scopes.length + ' صلاحية</span></div></div>';
  }

  function viewLibrary() {
    var items = LIBRARY.map(function (l) {
      return '<div class="ac-lib-item"><div class="logo">' + esc(l.name.slice(0, 1)) + '</div>' +
        '<div><h4>' + esc(l.name) + '</h4><p>' + esc(l.desc) + '</p>' +
        '<div class="ac-scopes"><span class="ac-scope">' + esc(l.id) + '</span></div></div>' +
        '<div class="spacer"></div>' +
        (l.locked
          ? '<span class="ac-badge ok">مثبتة تلقائيًا</span>'
          : '<button class="ac-btn" disabled>تثبيت</button>') +
        '</div>';
    }).join('');

    var soon = SOON.map(function (s) {
      return '<div class="ac-lib-item" style="opacity:.72"><div class="logo">' + esc(s.name.split(' ')[1].slice(0, 1)) + '</div>' +
        '<div><h4>' + esc(s.name) + '</h4><p>' + esc(s.desc) + '</p></div>' +
        '<div class="spacer"></div><span class="ac-badge">قريبًا</span></div>';
    }).join('');

    return shell('المكتبة', 'اللي مشروعك يقدر يوصله عبر تسجيل الدخول',
      '<div class="ac-hint" style="margin-bottom:18px">صلاحية تسجيل الدخول مثبتة في كل مشروع تلقائيًا. الباقي بتختاره وقت إنشاء المشروع.</div>' +
      '<div class="ac-grid" style="gap:12px">' + items + '</div>' +
      '<h2 style="font-size:15px;margin:26px 0 12px">قادم في المكتبة</h2>' +
      '<div class="ac-grid" style="gap:12px">' + soon + '</div>',
      { nav: 'library' });
  }

  function viewProjects() {
    var list = state.projects.map(projectCard).join('');
    return shell('المشاريع', 'كل المشاريع اللي أنشأتها',
      '<div style="display:flex;gap:10px;margin-bottom:18px">' +
      '<input class="ac-input" id="acSearch" placeholder="ابحث باسم المشروع أو client_id" style="max-width:420px">' +
      '<div style="flex:1"></div><button class="ac-btn primary" data-go="/new">إنشاء مشروع</button></div>' +
      '<div id="acProjectsGrid">' + (state.projects.length ? '<div class="ac-grid ac-cards">' + list + '</div>'
        : '<div class="ac-empty"><h3>مافيش مشاريع</h3><p>ابدأ بمشروع جديد.</p><button class="ac-btn primary" data-go="/new">إنشاء مشروع</button></div>') + '</div>',
      { nav: 'projects' });
  }

  /* ---------------- wizard ---------------- */
  var STEPS = ['الاسم', 'النوع', 'العناوين', 'العلامة التجارية', 'الصلاحيات', 'الإنشاء'];

  function wizardDefaults() {
    return {
      step: 0, name: '', app_type: 'web', js_origins: [], redirect_uris: [''],
      homepage: '', support_email: '', logo_url: '', privacy_url: '', terms_url: '',
      authorized_domains: [], scopes: ['openid', 'profile'], created: null
    };
  }

  function stepsBar(step) {
    return '<div class="ac-steps">' + STEPS.map(function (s, i) {
      var cls = i < step ? 'done' : (i === step ? 'now' : '');
      return '<div class="ac-step ' + cls + '"><span class="dot">' + (i < step ? '✓' : (i + 1)) + '</span>' +
        esc(s) + '</div>' + (i < STEPS.length - 1 ? '<span class="ac-step-sep"></span>' : '');
    }).join('') + '</div>';
  }

  function viewWizard() {
    var w = state.wizard || (state.wizard = wizardDefaults());
    if (w.created) return viewCreated();

    var body = '';
    if (w.step === 0) {
      body = panel('اسم المشروع', 'الاسم اللي هتشوفه في لوحتك. تقدر تغيّره بعدين.',
        field('اسم المشروع', '<input class="ac-input" id="wName" value="' + esc(w.name) + '" placeholder="مثلاً: تطبيق المتجر">',
          'من 2 لـ 60 حرف.') +
        actions('<button class="ac-btn primary" data-next>التالي</button>', w.step > 0));
    } else if (w.step === 1) {
      body = panel('نوع التطبيق', 'ده بيحدد إزاي Core بيرجّع المستخدم بعد تسجيل الدخول.',
        '<div class="ac-grid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">' +
        TYPES.map(function (t) {
          return '<div class="ac-choice ' + (w.app_type === t[0] ? 'sel' : '') + '" data-type="' + t[0] + '">' +
            '<span class="ico">' + ic(t[2]) + '</span><span>' + esc(t[1]) + '</span></div>';
        }).join('') + '</div>' +
        actions('<button class="ac-btn primary" data-next>التالي</button>', w.step > 0));
    } else if (w.step === 2) {
      body = panel('العناوين', 'هنا بتقول لـ Core فين يرجّع المستخدم بعد ما يسجل دخول.',
        field('عناوين إعادة التوجيه', uriList('redirect', w.redirect_uris),
          'لازم https، ومسموح localhost للتجربة. تقدر تضيف أكتر من عنوان.') +
        field('مصادر JavaScript', uriList('origin', w.js_origins), 'اختياري. لو هتستخدم SDK في المتصفح.') +
        field('رابط الموقع', '<input class="ac-input" id="wHome" value="' + esc(w.homepage) + '" placeholder="https://example.com" dir="ltr">') +
        actions('<button class="ac-btn primary" data-next>التالي</button>', w.step > 0));
    } else if (w.step === 3) {
      body = panel('العلامة التجارية', 'بتبان للمستخدم في شاشة الموافقة على تسجيل الدخول.',
        '<div class="ac-hint" style="margin-bottom:18px">اسم التطبيق: <b style="margin-inline-start:6px">' + esc(w.name) + '</b></div>' +
        field('بريد الدعم', '<input class="ac-input" id="wSupport" value="' + esc(w.support_email) + '" placeholder="support@example.com" dir="ltr">') +
        field('رابط الشعار', '<input class="ac-input" id="wLogo" value="' + esc(w.logo_url) + '" placeholder="https://example.com/logo.png" dir="ltr">') +
        '<div class="ac-row">' +
        field('سياسة الخصوصية', '<input class="ac-input" id="wPrivacy" value="' + esc(w.privacy_url) + '" placeholder="https://example.com/privacy" dir="ltr">') +
        field('شروط الخدمة', '<input class="ac-input" id="wTerms" value="' + esc(w.terms_url) + '" placeholder="https://example.com/terms" dir="ltr">') +
        '</div>' +
        field('النطاقات المصرح بها', uriList('domain', w.authorized_domains), 'النطاقات اللي التطبيق بيشتغل عليها.') +
        actions('<button class="ac-btn primary" data-next>التالي</button>', w.step > 0));
    } else if (w.step === 4) {
      body = panel('الصلاحيات', 'اللي مشروعك هيطلبه من المستخدم. مثبتة من المكتبة.',
        '<div class="ac-grid" style="gap:10px">' + LIBRARY.map(function (l) {
          var on = w.scopes.indexOf(l.id) >= 0;
          return '<div class="ac-choice ' + (on ? 'sel' : '') + '" ' + (l.locked ? '' : 'data-scope="' + l.id + '"') + '>' +
            '<span class="ico">' + (on ? '✓' : '') + '</span><span style="flex:1">' + esc(l.name) +
            '<div style="font-size:11.5px;color:var(--ac-dim);margin-top:3px">' + esc(l.desc) + '</div></span>' +
            (l.locked ? '<span class="ac-badge ok">دائمًا</span>' : '') + '</div>';
        }).join('') + '</div>' +
        actions('<button class="ac-btn primary" data-create>إنشاء عميل</button>', true));
    }

    return shell('مشروع جديد', 'خطوة ' + (w.step + 1) + ' من ' + STEPS.length,
      '<div class="ac-wizard">' + stepsBar(w.step) + body + '</div>', { nav: 'home' });
  }

  function viewCreated() {
    var p = state.wizard.created;
    var code = 'POST https://core-account.yhy704708.workers.dev/oauth/token\n' +
      '  client_id=' + p.client_id + '\n' +
      '  client_secret=' + (p.client_secret || '••••••••') + '\n' +
      '  redirect_uri=' + (p.redirect_uris[0] || '') + '\n' +
      '  code=CODE';
    return shell('تم إنشاء المشروع', p.name,
      '<div class="ac-wizard">' +
      '<div class="ac-panel"><h2>بيانات العميل</h2>' +
      '<p class="lead">السر بيظهر مرة واحدة بس. خزنه في السيرفر بتاعك مش في المتصفح.</p>' +
      field('Client ID', '<div class="ac-list-item"><span>' + esc(p.client_id) + '</span>' +
        '<button data-copy="' + esc(p.client_id) + '">⧉</button></div>') +
      field('Client Secret', '<div class="ac-list-item"><span>' + esc(p.client_secret || '') + '</span>' +
        '<button data-copy="' + esc(p.client_secret || '') + '">⧉</button></div>') +
      '<div class="ac-hint warn">لو ضاع السر، اعمل مشروع جديد أو اطلب من Core إعادة إصداره.</div>' +
      '<h2 style="margin-top:26px">طريقة الاتصال</h2>' +
      '<p class="lead">بدّل الكود بتوكن من السيرفر، وبعدها هات بيانات المستخدم.</p>' +
      '<pre class="ac-code">' + esc(code) + '</pre>' +
      '<pre class="ac-code" style="margin-top:12px">' + esc('curl https://core-account.yhy704708.workers.dev/oauth/userinfo \\\n  -H "Authorization: Bearer ACCESS_TOKEN"') + '</pre>' +
      '<div class="ac-actions"><button class="ac-btn primary" data-go="/p/' + esc(p.id) + '">افتح المشروع</button>' +
      '<button class="ac-btn" data-go="/home">الرئيسية</button></div></div></div>',
      { nav: 'home' });
  }

  function panel(title, lead, inner) {
    return '<div class="ac-panel"><h2>' + esc(title) + '</h2><p class="lead">' + esc(lead) + '</p>' + inner + '</div>';
  }
  function field(label, input, help) {
    return '<div class="ac-field"><label>' + esc(label) + '</label>' + input +
      (help ? '<div class="help">' + esc(help) + '</div>' : '') + '</div>';
  }
  function actions(primary, back) {
    return '<div class="ac-actions">' + (back ? '<button class="ac-btn" data-prev>السابق</button>' : '') +
      '<div class="spacer"></div>' + primary + '</div>';
  }
  function uriList(kind, values) {
    var list = (values || []).map(function (v, i) {
      return '<div class="ac-list-item"><span>' + esc(v || '—') + '</span>' +
        '<button data-del="' + kind + ':' + i + '">×</button></div>';
    }).join('');
    return list + '<div class="ac-add"><input class="ac-input" data-add="' + kind + '" placeholder="https://…" dir="ltr">' +
      '<button class="ac-btn" data-addbtn="' + kind + '">إضافة</button></div>';
  }

  /* ---------------- project detail ---------------- */
  function viewProject(rest) {
    var parts = rest.split('/');
    var id = parts[0];
    var tab = parts[1] || 'overview';
    var p = state.project;

    if (!p || p.id !== id) return shell('المشروع', 'جارٍ التحميل…', '<div class="ac-empty"><h3>جارٍ التحميل…</h3></div>', { nav: 'projects' });

    var tabs = [
      ['overview', 'نظرة عامة', 'M4 11l8-7 8 7v8a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1z'],
      ['branding', 'العلامة التجارية', 'M12 3l3 6 6 .9-4.5 4.4 1 6.2L12 17.8 6.5 20.5l1-6.2L3 9.9 9 9z'],
      ['audience', 'الجمهور', 'M16 19a4 4 0 00-8 0M12 11a3 3 0 100-6 3 3 0 000 6'],
      ['data', 'الوصول إلى البيانات', 'M4 7h16v10H4zM8 12h8'],
      ['settings', 'الإعدادات', 'M12 15a3 3 0 100-6 3 3 0 000 6M19 12a7 7 0 00-.1-1l2-1.6-2-3.4-2.4 1a7 7 0 00-1.7-1L14.5 3h-4l-.3 2.5a7 7 0 00-1.7 1l-2.4-1-2 3.4L6 11a7 7 0 000 2l-2 1.6 2 3.4 2.4-1a7 7 0 001.7 1l.3 2.5h4l.3-2.5a7 7 0 001.7-1l2.4 1 2-3.4-2-1.6c.1-.3.1-.7.1-1z']
    ];

    var nav = '<div class="ac-detail-nav">' + tabs.map(function (t) {
      return '<button class="ac-nav-item ' + (tab === t[0] ? 'active' : '') + '" data-go="/p/' + id + '/' + t[0] + '">' +
        ic(t[2]) + '<span>' + t[1] + '</span></button>';
    }).join('') + '</div>';

    var body = '';
    if (tab === 'overview') {
      body = '<div class="ac-grid ac-stats" style="margin-bottom:18px">' +
        stat('المستخدمون', 0, 'لسه محدش دخل') + stat('الأخطاء', 0, 'آخر 24 ساعة') +
        stat('الطلبات', 0, 'آخر 24 ساعة') + stat('الحالة', p.status === 'production' ? 'إنتاج' : 'تجريبي', p.status === 'production' ? 'متاح للجميع' : 'محتاج اكتمال العلامة التجارية') +
        '</div>' +
        '<div class="ac-panel"><h2>بيانات الاتصال</h2>' +
        field('Client ID', '<div class="ac-list-item"><span>' + esc(p.client_id) + '</span><button data-copy="' + esc(p.client_id) + '">⧉</button></div>') +
        field('عناوين إعادة التوجيه', '<div class="ac-grid" style="gap:8px">' + p.redirect_uris.map(function (u) {
          return '<div class="ac-list-item"><span>' + esc(u) + '</span></div>';
        }).join('') + '</div>') +
        field('الصلاحيات', '<div class="ac-scopes">' + p.scopes.map(function (s) {
          return '<span class="ac-scope">' + esc(s) + '</span>';
        }).join('') + '</div>') + '</div>';
    } else if (tab === 'branding') {
      body = '<div class="ac-panel"><h2>العلامة التجارية</h2><p class="lead">دي اللي المستخدم بيشوفها وقت الموافقة على الدخول.</p>' +
        field('اسم التطبيق', '<input class="ac-input" id="bName" value="' + esc(p.name) + '">') +
        field('بريد الدعم', '<input class="ac-input" id="bSupport" value="' + esc(p.support_email) + '" dir="ltr">') +
        field('رابط الشعار', '<input class="ac-input" id="bLogo" value="' + esc(p.logo_url) + '" dir="ltr">') +
        '<div class="ac-row">' +
        field('سياسة الخصوصية', '<input class="ac-input" id="bPrivacy" value="' + esc(p.privacy_url) + '" dir="ltr">') +
        field('شروط الخدمة', '<input class="ac-input" id="bTerms" value="' + esc(p.terms_url) + '" dir="ltr">') +
        '</div>' +
        '<div class="ac-actions"><button class="ac-btn primary" data-save-branding>حفظ</button></div></div>';
    } else if (tab === 'audience') {
      var testers = p.test_users || [];
      var ready = Boolean(p.homepage && p.privacy_url && p.terms_url && p.support_email && p.logo_url);
      body = '<div class="ac-panel"><h2>الجمهور</h2>' +
        '<p class="lead">مين يقدر يسجل دخول بتطبيقك دلوقتي.</p>' +
        '<div class="ac-hint ' + (p.status === 'production' ? 'ok' : 'warn') + '">' +
        (p.status === 'production'
          ? 'التطبيق في وضع الإنتاج: أي مستخدم عنده حساب Core يقدر يدخل.'
          : 'التطبيق في وضع تجريبي: بس المستخدمين اللي في القائمة تحت. الحد الأقصى 200 مستخدم.') + '</div>' +
        '<h3 style="margin:22px 0 10px">مستخدمون تجريبيون <span class="ac-badge">' + testers.length + ' / 200</span></h3>' +
        '<div class="ac-row" style="align-items:end">' +
        '<div class="ac-field" style="margin:0"><label>بريد المستخدم</label>' +
        '<input class="ac-input" id="aTester" placeholder="name@example.com" dir="ltr"></div>' +
        '<button class="ac-btn" data-add-tester>إضافة</button></div>' +
        (testers.length ? '<div class="ac-grid" style="gap:8px;margin-top:14px">' + testers.map(function (t) {
          return '<div class="ac-list-item"><span>' + esc(t) + '</span>' +
            '<button data-del-tester="' + esc(t) + '">✕</button></div>';
        }).join('') + '</div>' : '<div class="ac-empty" style="padding:24px 0"><p>مفيش مستخدمين تجريبيين لسه.</p></div>') +
        '</div>' +
        '<div class="ac-panel"><h2>الانتقال إلى الإنتاج</h2>' +
        '<p class="lead">الإنتاج بيحتاج العلامة التجارية كاملة، وبعدها بنراجع التطبيق.</p>' +
        '<div class="ac-hint ' + (ready ? 'ok' : 'warn') + '">' + (ready
          ? 'العلامة التجارية كاملة. اطلب التوثيق على واتساب وهنراجع التطبيق ونفعّله.'
          : 'العلامة التجارية ناقصة: لازم الشعار والبريد والصفحة الرئيسية وسياسة الخصوصية والشروط.') + '</div>' +
        '<div class="ac-actions">' +
        (p.status === 'production'
          ? '<button class="ac-btn" data-status="testing">إرجاع للتجريبي</button>'
          : '<button class="ac-btn primary" data-status="production" ' + (ready ? '' : 'disabled') + '>تحويل إلى إنتاج</button>') +
        '<a class="ac-btn ghost" href="https://wa.me/201114711585" target="_blank" rel="noopener">طلب التوثيق على واتساب</a>' +
        '</div></div>';
    } else if (tab === 'data') {
      var groups = [
        ['غير حساسة', 'بتدخل بدون مراجعة', LIBRARY.filter(function (l) { return !l.sensitive; })],
        ['حساسة', 'محتاجة مراجعة قبل الإنتاج', LIBRARY.filter(function (l) { return l.sensitive; })]
      ];
      body = '<div class="ac-panel"><h2>الوصول إلى البيانات</h2>' +
        '<p class="lead">الصلاحيات اللي مشروعك بيطلبها من Core، ومين بيراجعها.</p>' +
        groups.map(function (g) {
          return '<h3 style="margin:18px 0 10px">' + g[0] + ' <span class="ac-badge">' + g[1] + '</span></h3>' +
            '<div class="ac-grid" style="gap:10px">' + g[2].map(function (l) {
              var on = p.scopes.indexOf(l.id) >= 0;
              return '<div class="ac-choice ' + (on ? 'sel' : '') + '" ' + (l.locked ? '' : 'data-pscope="' + l.id + '"') + '>' +
                '<span class="ico">' + (on ? '✓' : '') + '</span><span style="flex:1">' + esc(l.name) +
                '<span class="sub">' + esc(l.desc || '') + '</span></span>' +
                (l.locked ? '<span class="ac-badge ok">دائمًا</span>' : '') + '</div>';
            }).join('') + '</div>';
        }).join('') +
        '<div class="ac-actions"><button class="ac-btn primary" data-save-scopes>حفظ الصلاحيات</button></div></div>' +
        '<div class="ac-panel"><h2>مركز التحقق</h2>' +
        '<p class="lead">الصلاحيات الحساسة بتتراجع هنا قبل ما تشتغل في الإنتاج.</p>' +
        '<div class="ac-hint">' + (p.scopes.some(function (x) { var l = LIBRARY.filter(function (y) { return y.id === x; })[0]; return l && l.sensitive; })
          ? 'عندك صلاحيات حساسة مختارة: محتاجة مراجعة قبل الإنتاج.'
          : 'مفيش صلاحيات حساسة مختارة.') + '</div></div>';
    } else if (tab === 'settings') {
      body = '<div class="ac-panel"><h2>الإعدادات</h2><p class="lead">إدارة جلسات المشروع وحذفه.</p>' +
        field('اسم المشروع', '<input class="ac-input" id="sName" value="' + esc(p.name) + '">') +
        '<h3 style="margin:18px 0 10px">إعدادات الجلسة</h3>' +
        field('مدة صلاحية التوكن', '<select class="ac-input" id="sTtl">' +
          ['ساعة', 'يوم', 'أسبوع', 'شهر'].map(function (x, i) {
            return '<option value="' + [3600, 86400, 604800, 2592000][i] + '">' + x + '</option>';
          }).join('') + '</select>') +
        '<div class="ac-hint warn" style="margin:16px 0">حذف المشروع بيوقف كل تسجيلات الدخول اللي بتستخدمه فورًا.</div>' +
        '<div class="ac-actions"><button class="ac-btn primary" data-save-settings>حفظ</button>' +
        '<div class="spacer"></div><button class="ac-btn" data-delete>حذف المشروع</button></div></div>';
    }

    return shell(p.name, 'client_id: ' + p.client_id,
      '<div class="ac-detail">' + nav + '<div class="ac-detail-body">' + body + '</div></div>',
      { nav: 'projects', actions: '<button class="ac-btn" data-go="/projects">كل المشاريع</button>' });
  }

  /* ---------------- render ---------------- */
  /* No session yet: ask Core quietly first (prompt=none). If a Core session
     already exists on this device we never show a sign-in screen at all. */
  function silentAttempt() {
    var h = new URLSearchParams(location.hash.replace(/^#/, ''));
    if (h.get('auth') === 'login_required') return false;
    try {
      if (sessionStorage.getItem('__core_silent') === '1') return false;
      sessionStorage.setItem('__core_silent', '1');
    } catch (e) {}
    location.replace(API + '/auth/start?intent=1&next=/auth/&prompt=none');
    return true;
  }

  function render() {
    ensureApp();
    // No session: the console shows its own card and waits. Sign-in starts only
    // when the visitor presses the button, and Core brings them straight back.
    if (!token()) {
      app.innerHTML = '<div dir="rtl" style="min-height:100vh;display:grid;place-items:center;' +
        'color:#8b94a7;font:15px/1.8 system-ui;text-align:center;padding:24px">' +
        '<div><p style="margin:0 0 14px">كونسول المطورين بيفتح بحساب كور.</p>' +
        '<button class="ac-btn primary" data-dc-signin>تسجيل الدخول باستخدام كور</button></div></div>';
      return;
    }
    var r = route();
    var html;
    if (r.indexOf('/p/') === 0) html = viewProject(r.slice(3));
    else if (r === '/library') html = viewLibrary();
    else if (r === '/projects') html = viewProjects();
    else if (r === '/new') html = viewWizard();
    else html = viewHome();

    app.innerHTML = html;
    if (window.innerWidth <= 1024) {
      var m = app.querySelector('[data-menu]');
      if (m) m.style.display = 'inline-flex';
    }
    var search = document.getElementById('acSearch');
    if (search) {
      search.addEventListener('input', function () {
        var q = search.value.trim().toLowerCase();
        var grid = document.getElementById('acProjectsGrid');
        var hits = state.projects.filter(function (p) {
          return p.name.toLowerCase().indexOf(q) >= 0 || p.client_id.toLowerCase().indexOf(q) >= 0;
        });
        grid.innerHTML = hits.length
          ? '<div class="ac-grid ac-cards">' + hits.map(projectCard).join('') + '</div>'
          : '<div class="ac-empty"><h3>مفيش نتائج</h3></div>';
      });
    }
  }

  /* ---------------- data ---------------- */
  function loadProjects() {
    return api('/v1/projects').then(function (d) {
      state.projects = d.projects || [];
    }).catch(function (e) {
      state.error = e.message;
    });
  }

  function loadProject(id) {
    return api('/v1/projects/' + id).then(function (d) {
      state.project = d.project;
    }).catch(function (e) { state.error = e.message; });
  }

  /* ---------------- events ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var goEl = t.closest('[data-go]');
    if (goEl) {
      e.preventDefault();
      state.menu = false;
      if (goEl.getAttribute('data-go') === '/new') state.wizard = wizardDefaults();
      go(goEl.getAttribute('data-go'));
      return;
    }
    if (t.closest('[data-back-app]')) { location.href = '/'; return; }
    if (t.closest('[data-menu]')) { state.menu = !state.menu; render(); return; }

    // wizard
    if (t.closest('[data-next]')) { nextStep(); return; }
    if (t.closest('[data-prev]')) { state.wizard.step = Math.max(0, state.wizard.step - 1); render(); return; }
    if (t.closest('[data-create]')) { createProject(); return; }

    var typeEl = t.closest('[data-type]');
    if (typeEl) { state.wizard.app_type = typeEl.getAttribute('data-type'); render(); return; }

    var scopeEl = t.closest('[data-scope]');
    if (scopeEl) {
      var sid = scopeEl.getAttribute('data-scope');
      var arr = state.wizard.scopes;
      var i = arr.indexOf(sid);
      if (i >= 0) arr.splice(i, 1); else arr.push(sid);
      render(); return;
    }

    var addBtn = t.closest('[data-addbtn]');
    if (addBtn) { addUri(addBtn.getAttribute('data-addbtn')); return; }
    var delBtn = t.closest('[data-del]');
    if (delBtn) {
      var parts = delBtn.getAttribute('data-del').split(':');
      var key = parts[0] === 'redirect' ? 'redirect_uris' : (parts[0] === 'origin' ? 'js_origins' : 'authorized_domains');
      state.wizard[key].splice(Number(parts[1]), 1);
      render(); return;
    }

    var copy = t.closest('[data-copy]');
    if (copy) {
      navigator.clipboard.writeText(copy.getAttribute('data-copy')).then(function () {
        copy.textContent = '✓';
        setTimeout(function () { copy.textContent = '⧉'; }, 1200);
      });
      return;
    }

    // project actions
    if (t.closest('[data-save-branding]')) { saveProject({ name: val('bName'), support_email: val('bSupport'), logo_url: val('bLogo'), privacy_url: val('bPrivacy'), terms_url: val('bTerms') }); return; }
    if (t.closest('[data-save-settings]')) { saveProject({ name: val('sName') }); return; }
    if (t.closest('[data-save-scopes]')) {
      var picked = Array.prototype.map.call(document.querySelectorAll('[data-pscope].sel'), function (n) { return n.getAttribute('data-pscope'); });
      saveProject({ scopes: ['openid'].concat(picked) }); return;
    }
    if (t.closest('[data-add-tester]')) {
      var input = document.getElementById('aTester');
      var mail = (input && input.value || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { alert('اكتب بريد صحيح'); return; }
      var p0 = state.project;
      var list = (p0.test_users || []).slice();
      if (list.indexOf(mail) >= 0) { alert('البريد ده موجود بالفعل'); return; }
      if (list.length >= 200) { alert('الحد الأقصى 200 مستخدم تجريبي'); return; }
      list.push(mail);
      saveProject({ test_users: list });
      return;
    }
    var del = t.closest('[data-del-tester]');
    if (del) {
      var who = del.getAttribute('data-del-tester');
      var cur = (state.project.test_users || []).filter(function (x) { return x !== who; });
      saveProject({ test_users: cur });
      return;
    }
    var statusEl = t.closest('[data-status]');
    if (statusEl) { saveProject({ status: statusEl.getAttribute('data-status') }); return; }
    if (t.closest('[data-delete]')) {
      if (!confirm('تأكيد حذف المشروع؟')) return;
      api('/v1/projects/' + state.project.id, { method: 'DELETE' }).then(function () {
        state.project = null;
        return loadProjects();
      }).then(function () { go('/projects'); render(); });
      return;
    }

    var pscope = t.closest('[data-pscope]');
    if (pscope) { pscope.classList.toggle('sel'); return; }
  });

  function val(id) { var el = document.getElementById(id); return el ? el.value : ''; }

  function addUri(kind) {
    var input = document.querySelector('[data-add="' + kind + '"]');
    if (!input) return;
    var v = input.value.trim();
    if (!v) return;
    var key = kind === 'redirect' ? 'redirect_uris' : (kind === 'origin' ? 'js_origins' : 'authorized_domains');
    state.wizard[key] = state.wizard[key].filter(Boolean).concat([v]);
    render();
  }

  function collect() {
    var w = state.wizard;
    w.name = val('wName') || w.name;
    w.homepage = val('wHome') || w.homepage;
    w.support_email = val('wSupport') || w.support_email;
    w.logo_url = val('wLogo') || w.logo_url;
    w.privacy_url = val('wPrivacy') || w.privacy_url;
    w.terms_url = val('wTerms') || w.terms_url;
    return w;
  }

  function nextStep() {
    var w = collect();
    if (w.step === 0 && w.name.trim().length < 2) { alert('اكتب اسم المشروع (حرفين على الأقل).'); return; }
    if (w.step === 2) {
      w.redirect_uris = w.redirect_uris.filter(Boolean);
      if (!w.redirect_uris.length) { alert('ضيف عنوان إعادة توجيه واحد على الأقل.'); return; }
    }
    w.step = Math.min(STEPS.length - 1, w.step + 1);
    render();
  }

  function createProject() {
    var w = collect();
    var payload = {
      name: w.name.trim(),
      app_type: w.app_type,
      redirect_uris: w.redirect_uris.filter(Boolean),
      js_origins: w.js_origins.filter(Boolean),
      homepage: w.homepage, support_email: w.support_email, logo_url: w.logo_url,
      privacy_url: w.privacy_url, terms_url: w.terms_url,
      authorized_domains: w.authorized_domains.filter(Boolean),
      scopes: w.scopes
    };
    api('/v1/projects', { method: 'POST', body: JSON.stringify(payload) })
      .then(function (d) {
        state.wizard.created = d.project;
        return loadProjects();
      })
      .then(render)
      .catch(function (e) { alert('تعذر إنشاء المشروع: ' + e.message); });
  }

  function saveProject(patch) {
    api('/v1/projects/' + state.project.id, { method: 'PATCH', body: JSON.stringify(patch) })
      .then(function (d) { state.project = d.project; return loadProjects(); })
      .then(function () { render(); })
      .catch(function (e) { alert('تعذر الحفظ: ' + e.message); });
  }

  /* ---------------- boot ---------------- */
  function boot() {
    if (!consolePage()) return;
    ensureApp();
    if (!token()) { render(); return; }
    render();
    loadProjects().then(function () {
      var r = route();
      if (r.indexOf('/p/') === 0) {
        return loadProject(r.slice(3).split('/')[0]).then(render);
      }
      render();
    });
  }

  window.__dcConsoleBoot = boot;

  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-dc-signin]')) return;
    e.preventDefault();
    location.href = API + '/auth/start?intent=1&next=' + encodeURIComponent('/auth/');
  });

  window.addEventListener('hashchange', function () {
    if (!consolePage()) return;
    var r = route();
    if (r.indexOf('/p/') === 0) loadProject(r.slice(3).split('/')[0]).then(render);
    else render();
  });

  boot();
})();
