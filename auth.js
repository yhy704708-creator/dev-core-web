/* ===== مصادقة كور — لوحة المطور داخل كور ستريم =====
   قسم كامل: الرئيسية، المكتبة، المشاريع، ومعالج إنشاء مشروع خطوة بخطوة،
   وجوّه كل مشروع: نظرة عامة، العلامة التجارية، الجمهور، الوصول إلى البيانات، الإعدادات. */

(function () {
  const API = (window.CORE_STREAM?.API || window.CORE_STREAM_API || 'https://dev-core-api.devcore228.workers.dev').replace(/\/+$/, '');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const TYPES = [
    { id: 'web', name: 'تطبيق ويب', hint: 'متصفح أو سيرفر', icon: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15 15 0 0 1 0 20a15 15 0 0 1 0-20"/>' },
    { id: 'android', name: 'أندرويد', hint: 'متجر Play', icon: '<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M12 18h.01"/>' },
    { id: 'ios', name: 'iOS', hint: 'App Store', icon: '<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M9 6h6"/>' },
    { id: 'chrome', name: 'إضافة كروم', hint: 'إضافة للمتصفح', icon: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/>' },
    { id: 'tv', name: 'أجهزة التلفاز', hint: 'Smart TV', icon: '<rect x="2" y="5" width="20" height="13" rx="2"/><path d="M8 21h8"/>' },
    { id: 'desktop', name: 'سطح المكتب', hint: 'ويندوز وماك ولينكس', icon: '<rect x="2" y="4" width="20" height="12" rx="2"/><path d="M8 20h8"/>' },
  ];
  const TYPE_NAME = Object.fromEntries(TYPES.map((t) => [t.id, t.name]));
  const TAB_NAME = { overview: 'نظرة عامة', branding: 'العلامة التجارية', audience: 'الجمهور', data: 'الوصول إلى البيانات', settings: 'الإعدادات' };

  const st = {
    loaded: false,
    user: null,
    projects: [],
    summary: null,
    library: [],
    scopes: [],
    project: null,
    draft: null,
  };

  async function api(path, opts) {
    const token = localStorage.getItem('cs.token') || '';
    const headers = new Headers(opts?.headers || {});
    if (token) headers.set('Authorization', 'Bearer ' + token);
    let b = opts?.body;
    if (opts?.json) { headers.set('Content-Type', 'application/json'); b = JSON.stringify(opts.json); }
    const res = await fetch(API + path, { method: opts?.method || 'GET', headers, body: b });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    if (!res.ok || (data && data.ok === false)) {
      const err = new Error(data?.error?.message || 'حصل خطأ، جرب تاني.');
      err.code = data?.error?.code || 'error';
      err.status = res.status;
      throw err;
    }
    return data || {};
  }

  function toast(msg) { if (window.toast) window.toast(msg); }
  function go(hash) { location.hash = hash; }

  /* ---------------- التوجيه ---------------- */

  function parse() {
    const raw = String(location.hash || '').replace(/^#/, '');
    if (!raw.startsWith('auth')) return null;
    const parts = raw.split('/').filter(Boolean); // ['auth', ...]
    return { parts: parts.slice(1) };
  }

  async function enter() {
    const r = parse();
    if (!r) return go('#auth/home');
    await boot();
    // التطبيق بيحط التوكن بعد ما الصفحة تحمّل، فبنستنى لحظة ونحاول تاني
    for (let i = 0; i < 6 && !st.user; i++) {
      await new Promise((r2) => setTimeout(r2, 250));
      await boot();
    }
    if (!st.user) return renderSignedOut();
    const [p0, p1, p2] = r.parts;
    if (!p0 || p0 === 'home') return home();
    if (p0 === 'library') return libraryPage();
    if (p0 === 'projects') return projectsPage();
    if (p0 === 'new') return wizard(Number(p1) || 1);
    if (p0 === 'p' && p1) return projectPage(p1, p2 || 'overview');
    return home();
  }

  async function boot() {
    const token = localStorage.getItem('cs.token') || '';
    if (!token) { st.user = null; return; }
    try {
      const me = await api('/v1/auth/me');
      st.user = me.user || me;
    } catch {
      st.user = null;
      return;
    }
    if (st.loaded) return;
    await Promise.all([loadLibrary(), loadProjects(), loadSummary()]);
    st.loaded = true;
  }

  async function loadLibrary() {
    try { const d = await api('/v1/console/library'); st.library = d.library || []; st.scopes = d.scopes || []; } catch {}
  }
  async function loadProjects() {
    try { const d = await api('/v1/console/projects'); st.projects = d.projects || []; } catch (e) { st.projects = []; }
  }
  async function loadSummary() {
    try { st.summary = await api('/v1/console/summary'); } catch {}
  }

  /* ---------------- الهيكل ---------------- */

  function shell(active, inner, opts = {}) {
    const view = $('#view-auth');
    const rail = railHtml(active, opts.project);
    view.innerHTML = `<div class="ca">${rail}<main class="ca-main">${inner}</main></div>`;
  }

  function railHtml(active, project) {
    const p = project;
    if (p) {
      const tabs = ['overview', 'branding', 'audience', 'data', 'settings'];
      return `<aside class="ca-rail">
        <div class="rail-title"><span class="dot">C</span> ${esc(p.name)}</div>
        <button class="ca-nav" data-go="#auth/projects"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg> رجوع للمشاريع</button>
        <div class="rail-sep"></div>
        <nav>${tabs.map((t) => `<button class="ca-nav ${active === t ? 'on' : ''}" data-go="#auth/p/${p.id}/${t}">${tabIcon(t)} ${TAB_NAME[t]}</button>`).join('')}</nav>
        <div class="rail-sep"></div>
        <div class="rail-cap">الحالة</div>
        <div style="padding:0 10px">${audienceBadge(p)}</div>
      </aside>`;
    }
    const items = [
      ['home', 'الرئيسية', '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>'],
      ['library', 'المكتبة', '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'],
      ['projects', 'المشاريع', '<path d="m12.8 2.2 8.6 3.9a1 1 0 0 1 0 1.8l-8.6 3.9a2 2 0 0 1-1.6 0L2.6 7.9a1 1 0 0 1 0-1.8l8.6-3.9a2 2 0 0 1 1.6 0z"/><path d="m22 17.7-9.2 4.1a2 2 0 0 1-1.6 0L2 17.7"/>'],
    ];
    return `<aside class="ca-rail">
      <div class="rail-title"><span class="dot">C</span> مصادقة كور</div>
      <nav>${items.map(([id, name, icon]) => `<button class="ca-nav ${active === id ? 'on' : ''}" data-go="#auth/${id}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</svg> ${name}</button>`).join('')}</nav>
      ${st.projects.length ? `<div class="rail-sep"></div><div class="rail-cap">آخر المشاريع</div><div class="rail-proj">${st.projects.slice(0, 6).map((p) => `<button data-go="#auth/p/${p.id}/overview"><i></i>${esc(p.name)}</button>`).join('')}</div>` : ''}
    </aside>`;
  }

  function tabIcon(t) {
    const icons = {
      overview: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
      branding: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M3 12h18"/>',
      audience: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/>',
      data: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/><path d="M3 12c0 1.7 4 3 9 3s9-1.3 9-3"/>',
      settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.5-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.6a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4z"/>',
    };
    return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[t] || ''}</svg>`;
  }

  function audienceBadge(p) {
    if (!p) return '';
    return p.audience === 'production'
      ? '<span class="ca-badge ok">في وضع الإنتاج</span>'
      : '<span class="ca-badge warn">تجريبي</span>';
  }

  function avatar(name) {
    const n = String(name || 'C').trim();
    return esc(n.slice(0, 1).toUpperCase());
  }

  /* ---------------- الرئيسية ---------------- */

  function home() {
    const s = st.summary || { projects: 0, clients: 0, users: 0, requests: 0, library: 0 };
    const cards = st.projects.length
      ? `<div class="ca-cards">${st.projects.map(projectCard).join('')}</div>`
      : `<div class="ca-empty"><b>لسه مفيش مشاريع</b><p>أول مشروع بيفتح لك عميل OAuth بمعرّف وسر، وتقدر توصله بمكتبة كور.</p><button class="ca-btn pri" data-go="#auth/new/1">إنشاء مشروع</button></div>`;
    shell('home', `
      <div class="ca-head">
        <div><h1>مصادقة كور</h1><p>سجّل تطبيقاتك، اختار صلاحياتها، وسيب المستخدمين يدخلوا بحساب كور.</p></div>
        <div class="acts"><button class="ca-btn pri" data-go="#auth/new/1">+ إنشاء مشروع</button></div>
      </div>
      <div class="ca-stats">
        ${stat('المشاريع', s.projects, '<path d="m12.8 2.2 8.6 3.9a1 1 0 0 1 0 1.8l-8.6 3.9a2 2 0 0 1-1.6 0L2.6 7.9a1 1 0 0 1 0-1.8l8.6-3.9a2 2 0 0 1 1.6 0z"/>')}
        ${stat('عملاء OAuth', s.clients, '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/>')}
        ${stat('مستخدمون تجريبيون', s.users, '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>')}
        ${stat('طلبات هذا الشهر', s.requests, '<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/>')}
      </div>
      <div class="ca-head" style="margin:6px 0 12px"><div><h1 style="font-size:17px">مشاريعك</h1></div><div class="acts"><button class="ca-btn ghost" data-go="#auth/projects">عرض الكل</button></div></div>
      ${cards}`);
  }

  function stat(label, value, icon) {
    return `<div class="ca-stat"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</svg></span><b>${Number(value || 0).toLocaleString('ar-EG')}</b><span>${label}</span></div>`;
  }

  function projectCard(p) {
    return `<button class="ca-card" data-go="#auth/p/${p.id}/overview">
      <div class="row1"><span class="av">${avatar(p.name)}</span>
        <div style="min-width:0;flex:1"><h3>${esc(p.name)}</h3><small>${esc(TYPE_NAME[p.appType] || 'تطبيق ويب')}</small></div></div>
      <div class="meta">
        ${p.audience === 'production' ? '<span class="ca-badge ok">إنتاج</span>' : '<span class="ca-badge warn">تجريبي</span>'}
        <span class="ca-badge info">${p.clients || 0} عميل</span>
        ${p.missing ? `<span class="ca-badge err">${p.missing} ناقص</span>` : '<span class="ca-badge ok">مكتمل</span>'}
      </div>
    </button>`;
  }

  /* ---------------- المكتبة ---------------- */

  function libraryPage() {
    const installed = JSON.parse(localStorage.getItem('ca.installed') || '["core-account"]');
    const cards = st.library.map((app) => {
      const on = installed.includes(app.id);
      return `<div class="ca-libcard">
        <div class="top"><span class="lg">${esc(app.name.slice(0, 1))}</span><div><h3>${esc(app.name)}</h3><small style="color:var(--ca-mut);font-size:12px">${app.scopes.length} صلاحية</small></div></div>
        <p>${esc(app.desc)}</p>
        <div class="ca-chips">${app.scopes.slice(0, 4).map((s) => `<span class="ca-badge">${esc(scopeLabel(s))}</span>`).join('')}${app.scopes.length > 4 ? `<span class="ca-badge">+${app.scopes.length - 4}</span>` : ''}</div>
        <div class="foot">
          ${app.live ? '<span class="ca-badge ok">جاهز</span>' : '<span class="ca-badge">قريبًا</span>'}
          <button class="ca-btn ${on ? 'ghost' : 'pri'}" data-install="${app.id}" ${app.live ? '' : 'disabled'}>${on ? 'مثبتة ✓' : 'تثبيت'}</button>
        </div>
      </div>`;
    }).join('');
    shell('library', `
      <div class="ca-head"><div><h1>المكتبة</h1><p>الحاجات اللي مشروعك يقدر يوصلها بحساب المستخدم. تثبيت أي حاجة بيفتح صلاحياتها في المعالج.</p></div></div>
      <div class="ca-sec">
        <div class="row"><div class="l"><b>تسجيل الدخول الأساسي</b><span>مثبتة تلقائيًا ومش بتتشال، لأن كل تسجيل دخول بيمر منها.</span></div><span class="ca-badge ok">مثبتة ✓</span></div>
      </div>
      <div class="ca-lib">${cards || '<div class="ca-empty"><b>مفيش تطبيقات</b><p>المكتبة لسه فاضية.</p></div>'}</div>`);
  }

  function scopeLabel(id) {
    const s = st.scopes.find((x) => x.id === id);
    return s ? s.label : id;
  }

  /* ---------------- المشاريع ---------------- */

  let projectQuery = '';
  function projectsPage() {
    const q = projectQuery.trim().toLowerCase();
    const list = st.projects.filter((p) => !q || String(p.name).toLowerCase().includes(q) || String(p.appName).toLowerCase().includes(q));
    shell('projects', `
      <div class="ca-head"><div><h1>المشاريع</h1><p>كل مشروع = تطبيق واحد بعلامته التجارية وصلاحياته وعملائه.</p></div>
        <div class="acts"><button class="ca-btn pri" data-go="#auth/new/1">+ إنشاء مشروع</button></div></div>
      <div class="ca-field" style="max-width:420px"><input class="ca-in" id="ca-q" placeholder="ابحث باسم المشروع أو التطبيق" value="${esc(projectQuery)}"></div>
      ${list.length ? `<div class="ca-cards">${list.map(projectCard).join('')}</div>` : `<div class="ca-empty"><b>مفيش نتايج</b><p>جرّب اسم تاني أو أنشئ مشروع جديد.</p><button class="ca-btn pri" data-go="#auth/new/1">إنشاء مشروع</button></div>`}`);
    const input = $('#ca-q');
    if (input) input.oninput = () => { projectQuery = input.value; const at = input.selectionStart; projectsPage(); const n = $('#ca-q'); if (n) { n.focus(); n.setSelectionRange(at, at); } };
  }

  /* ---------------- معالج الإنشاء ---------------- */

  function draft() {
    if (!st.draft) {
      const installed = JSON.parse(localStorage.getItem('ca.installed') || '["core-account"]');
      const scopes = new Set(['openid']);
      st.library.forEach((app) => { if (installed.includes(app.id)) app.scopes.forEach((s) => scopes.add(s)); });
      st.draft = { name: '', appType: 'web', appName: '', jsOrigins: '', redirectUris: '', siteUrl: '', supportEmail: '', logoUrl: '', homepageUrl: '', privacyUrl: '', termsUrl: '', authorizedDomains: '', devName: '', devEmail: '', scopes: Array.from(scopes), step: 1 };
    }
    return st.draft;
  }

  function stepsBar(now) {
    const names = ['الاسم', 'النوع', 'بيانات التطبيق', 'العلامة التجارية', 'الصلاحيات', 'العميل'];
    return `<div class="ca-steps">${names.map((n, i) => {
      const num = i + 1;
      const cls = num < now ? 'done' : num === now ? 'now' : '';
      return `<div class="ca-step ${cls}"><i>${num < now ? '✓' : num}</i>${n}</div>${i < names.length - 1 ? '<span class="bar"></span>' : ''}`;
    }).join('')}</div>`;
  }

  function wizard(step) {
    const d = draft();
    if (step < 1 || step > 6) step = 1;
    d.step = step;
    const body = [step1, step2, step3, step4, step5, step6][step - 1](d);
    shell('new', `<div class="ca-wizard">${stepsBar(step)}${body}</div>`, {});
    bindWizard(step, d);
  }

  function navRow(step, nextLabel = 'التالي') {
    return `<div class="ca-actions">
      <button class="ca-btn ghost" data-go="${step > 1 ? '#auth/new/' + (step - 1) : '#auth/home'}">${step > 1 ? 'رجوع' : 'إلغاء'}</button>
      <button class="ca-btn pri" id="ca-next">${nextLabel}</button></div>`;
  }

  function step1(d) {
    return `<h1>اسم المشروع</h1><p class="lead">ده الاسم اللي هيظهر لك في اللوحة بس. مش بيظهر للمستخدمين، وتقدر تغيره بعدين.</p>
      <div class="ca-field"><label for="f-name">اسم المشروع</label>
      <input class="ca-in" id="f-name" maxlength="80" placeholder="مثال: متجر النور" value="${esc(d.name)}">
      <div class="hint">بين 3 و80 حرف.</div></div>${navRow(1)}`;
  }

  function step2(d) {
    return `<h1>نوع التطبيق</h1><p class="lead">النوع بيحدد إزاي كور بيتحقق من هوية تطبيقك وقت تسجيل الدخول.</p>
      <div class="ca-types">${TYPES.map((t) => `<button class="ca-type ${d.appType === t.id ? 'on' : ''}" data-type="${t.id}">
        <span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${t.icon}</svg></span>
        <span><b>${t.name}</b><span>${t.hint}</span></span></button>`).join('')}</div>${navRow(2)}`;
  }

  function step3(d) {
    return `<h1>بيانات التطبيق</h1><p class="lead">اسم التطبيق اللي هيظهر للمستخدم، والروابط اللي الكور بيرجّع لها بعد تسجيل الدخول.</p>
      <div class="ca-field"><label for="f-appname">اسم التطبيق</label>
        <input class="ca-in" id="f-appname" maxlength="80" placeholder="الاسم اللي هيشوفه المستخدم" value="${esc(d.appName)}">
        <div class="hint">لو سيبته فاضي هنستخدم اسم المشروع.</div></div>
      <div class="ca-grid2">
        <div class="ca-field"><label for="f-site">رابط الموقع</label><input class="ca-in" id="f-site" placeholder="https://example.com" value="${esc(d.siteUrl)}" dir="ltr"></div>
        <div class="ca-field"><label for="f-js">مصادر JavaScript</label><input class="ca-in" id="f-js" placeholder="https://example.com" value="${esc(d.jsOrigins)}" dir="ltr"><div class="hint">النطاقات اللي المتصفح بيسمح لها تكلم الكور.</div></div>
      </div>
      <div class="ca-field"><label for="f-redirect">عناوين إعادة التوجيه</label>
        <textarea class="ca-ta" id="f-redirect" dir="ltr" placeholder="https://example.com/auth/callback">${esc(d.redirectUris)}</textarea>
        <div class="hint">رابط في كل سطر. لازم تكون HTTPS، ماعدا localhost للتجربة.</div></div>
      ${navRow(3)}`;
  }

  function step4(d) {
    return `<h1>العلامة التجارية</h1><p class="lead">دي الشاشة اللي المستخدم بيشوفها وقت الموافقة. لو أي حاجة ناقصة، التطبيق يفضل في وضع تجريبي.</p>
      <div class="ca-grid2">
        <div class="ca-field"><label for="f-support">بريد الدعم</label><input class="ca-in" id="f-support" dir="ltr" placeholder="support@example.com" value="${esc(d.supportEmail)}"></div>
        <div class="ca-field"><label for="f-logo">رابط الشعار</label><input class="ca-in" id="f-logo" dir="ltr" placeholder="https://example.com/logo.png" value="${esc(d.logoUrl)}"></div>
      </div>
      <div class="ca-field"><label for="f-home">الصفحة الرئيسية</label><input class="ca-in" id="f-home" dir="ltr" placeholder="https://example.com" value="${esc(d.homepageUrl)}"></div>
      <div class="ca-grid2">
        <div class="ca-field"><label for="f-privacy">رابط سياسة الخصوصية</label><input class="ca-in" id="f-privacy" dir="ltr" placeholder="https://example.com/privacy" value="${esc(d.privacyUrl)}"></div>
        <div class="ca-field"><label for="f-terms">رابط شروط الخدمة</label><input class="ca-in" id="f-terms" dir="ltr" placeholder="https://example.com/terms" value="${esc(d.termsUrl)}"></div>
      </div>
      <div class="ca-field"><label for="f-domains">النطاقات المصرح بها</label>
        <textarea class="ca-ta" id="f-domains" dir="ltr" placeholder="example.com">${esc(d.authorizedDomains)}</textarea>
        <div class="hint">نطاق في كل سطر. أي رابط خارجها مش هيعدي.</div></div>
      <div class="ca-grid2">
        <div class="ca-field"><label for="f-dev">اسم المطور</label><input class="ca-in" id="f-dev" placeholder="اسمك أو اسم الشركة" value="${esc(d.devName)}"></div>
        <div class="ca-field"><label for="f-devmail">بريد المطور</label><input class="ca-in" id="f-devmail" dir="ltr" placeholder="dev@example.com" value="${esc(d.devEmail)}"></div>
      </div>
      ${navRow(4)}`;
  }

  function step5(d) {
    const groups = [
      ['login', 'تسجيل الدخول'],
      ['stream', 'كور ستريم'],
      ['account', 'حساب كور'],
    ];
    return `<h1>الصلاحيات</h1><p class="lead">كل حاجة مثبتها في المكتبة متعلمة هنا. تقدر تلغي أي صلاحية ماعدا تسجيل الدخول.</p>
      ${groups.map(([g, title]) => {
        const rows = st.scopes.filter((s) => s.group === g);
        if (!rows.length) return '';
        return `<div class="ca-sec"><h2>${title}</h2><div style="margin-top:8px">${rows.map((s) => {
          const on = s.required || d.scopes.includes(s.id);
          return `<div class="ca-scope"><span class="box ${s.required ? 'lock' : on ? 'on' : ''}" data-scope="${s.id}" ${s.required ? 'title="صلاحية أساسية"' : ''}></span>
            <div class="txt"><b>${esc(s.label)} <code>${esc(s.id)}</code>${s.sensitive ? ' <span class="ca-badge warn">حساسة</span>' : ''}</b><span>${esc(s.text)}</span></div></div>`;
        }).join('')}</div></div>`;
      }).join('')}
      ${navRow(5)}`;
  }

  function step6(d) {
    return `<h1>راجع وأنشئ</h1><p class="lead">آخر خطوة: ننشئ المشروع وعميل OAuth بتاعه، وبعدها نعرض لك المعرف والسر وطريقة الاتصال.</p>
      <div class="ca-sec">
        <div class="row"><div class="l"><b>المشروع</b><span>${esc(d.name || 'بدون اسم')}</span></div><button class="ca-btn ghost" data-go="#auth/new/1">تعديل</button></div>
        <div class="row"><div class="l"><b>النوع</b><span>${esc(TYPE_NAME[d.appType] || 'تطبيق ويب')}</span></div><button class="ca-btn ghost" data-go="#auth/new/2">تعديل</button></div>
        <div class="row"><div class="l"><b>اسم التطبيق</b><span>${esc(d.appName || d.name || '—')}</span></div><button class="ca-btn ghost" data-go="#auth/new/3">تعديل</button></div>
        <div class="row"><div class="l"><b>إعادة التوجيه</b><span dir="ltr" style="text-align:start">${esc(d.redirectUris || '—')}</span></div><button class="ca-btn ghost" data-go="#auth/new/3">تعديل</button></div>
        <div class="row"><div class="l"><b>الصلاحيات</b><span>${d.scopes.length} صلاحية</span></div><button class="ca-btn ghost" data-go="#auth/new/5">تعديل</button></div>
      </div>
      <div class="ca-actions"><button class="ca-btn ghost" data-go="#auth/new/5">رجوع</button><button class="ca-btn pri" id="ca-create">إنشاء المشروع</button></div>`;
  }

  function bindWizard(step, d) {
    const grab = (id, key) => { const el = $('#' + id); if (el) el.oninput = () => { d[key] = el.value; }; };
    if (step === 1) {
      grab('f-name', 'name');
      $('#ca-next').onclick = () => {
        d.name = ($('#f-name').value || '').trim();
        if (d.name.length < 3) return toast('اكتب اسم 3 حروف على الأقل.');
        go('#auth/new/2');
      };
      const f = $('#f-name'); if (f) { f.focus(); f.onkeydown = (e) => { if (e.key === 'Enter') $('#ca-next').click(); }; }
    }
    if (step === 2) {
      $$('.ca-type').forEach((b) => (b.onclick = () => { d.appType = b.dataset.type; wizard(2); }));
      $('#ca-next').onclick = () => go('#auth/new/3');
    }
    if (step === 3) {
      grab('f-appname', 'appName'); grab('f-site', 'siteUrl'); grab('f-js', 'jsOrigins'); grab('f-redirect', 'redirectUris');
      $('#ca-next').onclick = () => go('#auth/new/4');
    }
    if (step === 4) {
      grab('f-support', 'supportEmail'); grab('f-logo', 'logoUrl'); grab('f-home', 'homepageUrl');
      grab('f-privacy', 'privacyUrl'); grab('f-terms', 'termsUrl'); grab('f-domains', 'authorizedDomains');
      grab('f-dev', 'devName'); grab('f-devmail', 'devEmail');
      $('#ca-next').onclick = () => go('#auth/new/5');
    }
    if (step === 5) {
      $$('.box[data-scope]').forEach((b) => (b.onclick = () => {
        const id = b.dataset.scope;
        const s = st.scopes.find((x) => x.id === id);
        if (!s || s.required) return toast('تسجيل الدخول صلاحية أساسية، مش بتتشال.');
        d.scopes = d.scopes.includes(id) ? d.scopes.filter((x) => x !== id) : d.scopes.concat(id);
        wizard(5);
      }));
      $('#ca-next').onclick = () => go('#auth/new/6');
    }
    if (step === 6) {
      $('#ca-create').onclick = async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true; btn.textContent = 'بننشئ…';
        try {
          const payload = {
            name: d.name, appType: d.appType, appName: d.appName || d.name,
            jsOrigins: d.jsOrigins, redirectUris: d.redirectUris, siteUrl: d.siteUrl,
            supportEmail: d.supportEmail, logoUrl: d.logoUrl, homepageUrl: d.homepageUrl,
            privacyUrl: d.privacyUrl, termsUrl: d.termsUrl, authorizedDomains: d.authorizedDomains,
            devName: d.devName, devEmail: d.devEmail, scopes: d.scopes,
          };
          const created = await api('/v1/console/projects', { method: 'POST', json: payload });
          const pid = created.project.id;
          const client = await api(`/v1/console/projects/${pid}/clients`, { method: 'POST', json: { label: 'العميل الأساسي' } });
          st.draft = null;
          st.loaded = false;
          await loadProjects(); await loadSummary(); st.loaded = true;
          done(pid, created.project, client.client, d.scopes);
        } catch (err) {
          btn.disabled = false; btn.textContent = 'إنشاء المشروع';
          toast(err.message);
        }
      };
    }
  }

  function done(pid, project, client, grantedScopes) {
    const redirect = (project.redirectUris && project.redirectUris[0]) || 'https://example.com/auth/callback';
    const snippet = `const auth = new URL('https://core-account.yhy704708.workers.dev/authorize');
auth.searchParams.set('client_id', '${client.clientId}');
auth.searchParams.set('redirect_uri', '${redirect}');
auth.searchParams.set('response_type', 'code');
auth.searchParams.set('scope', '${(['openid'].concat(grantedScopes || []).filter((v, i, a) => a.indexOf(v) === i)).join(' ')}');
auth.searchParams.set('state', crypto.randomUUID());
location.href = auth.toString();`;
    const tokenSnippet = `const res = await fetch('https://core-account.yhy704708.workers.dev/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    grant_type: 'authorization_code',
    client_id: '${client.clientId}',
    client_secret: '${client.secret}',
    code, redirect_uri: '${redirect}'
  })
});
const { access_token } = await res.json();`;
    shell('new', `<div class="ca-wizard">
      <div class="ca-note ok">تم إنشاء المشروع والعميل. السر بيظهر مرة واحدة هنا، احفظه في مكان آمن.</div>
      <h1>${esc(project.name)} جاهز</h1><p class="lead">دي مفاتيح الاتصال. استخدمها من السيرفر بس، عمرها ما تتحط في كود المتصفح.</p>
      <div class="ca-sec">
        <div class="row"><div class="l"><b>معرف العميل</b><span dir="ltr" style="text-align:start">${esc(client.clientId)}</span></div><button class="ca-btn ghost" data-copy="${esc(client.clientId)}">نسخ</button></div>
        <div class="row"><div class="l" style="flex:1"><b>السر</b><div class="ca-secret"><code>${esc(client.secret)}</code><button class="ca-btn ghost" data-copy="${esc(client.secret)}">نسخ</button></div></div></div>
        <div class="row"><div class="l"><b>عنوان إعادة التوجيه</b><span dir="ltr" style="text-align:start">${esc(redirect)}</span></div></div>
      </div>
      <div class="ca-sec"><h2>طريقة الاتصال</h2><p class="sub">حوّل المستخدم لصفحة الموافقة، وبعد الرجوع بدّل الكود بتوكن من السيرفر.</p>
        <div class="ca-code"><button class="ca-copy" data-copy="${esc(snippet)}">نسخ</button><pre style="margin:0">${esc(snippet)}</pre></div>
        <div style="height:10px"></div>
        <div class="ca-code"><button class="ca-copy" data-copy="${esc(tokenSnippet)}">نسخ</button><pre style="margin:0">${esc(tokenSnippet)}</pre></div>
      </div>
      <div class="ca-actions"><button class="ca-btn ghost" data-go="#auth/home">الرئيسية</button><button class="ca-btn pri" data-go="#auth/p/${pid}/overview">افتح المشروع</button></div>
    </div>`);
    bindCopy();
  }

  /* ---------------- صفحة المشروع ---------------- */

  async function projectPage(pid, tab) {
    try {
      const d = await api('/v1/console/projects/' + pid);
      st.project = d;
      if (!TAB_NAME[tab]) tab = 'overview';
      const p = d.project;
      const content = tab === 'overview' ? overview(p, d)
        : tab === 'branding' ? branding(p, d)
        : tab === 'audience' ? audience(p, d)
        : tab === 'data' ? dataAccess(p, d)
        : settings(p, d);
      shell(tab, content, { project: p });
      bindProject(pid, tab, d);
    } catch (e) {
      shell('projects', `<div class="ca-empty"><b>${esc(e.message)}</b><p>ارجع للمشاريع واختار مشروع تاني.</p><button class="ca-btn pri" data-go="#auth/projects">المشاريع</button></div>`);
    }
  }

  function overview(p, d) {
    const missing = d.missing || [];
    const testers = (d.testers || []).length;
    return `<div class="ca-head"><div><h1>${esc(p.name)}</h1><p>${esc(p.appName)} · ${esc(TYPE_NAME[p.appType] || '')}</p></div>
      <div class="acts"><a class="ca-btn" href="${esc(p.siteUrl || '#')}" target="_blank" rel="noopener">فتح التطبيق</a></div></div>
      <div class="ca-stats">
        ${stat('أخطاء اليوم', 0, '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>')}
        ${stat('طلبات الدخول', 0, '<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/>')}
        ${stat('المستخدمون', testers, '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>')}
        ${stat('العملاء', (d.clients || []).length, '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/>')}
      </div>
      ${missing.length ? `<div class="ca-note">العلامة التجارية ناقصة: ${missing.map(esc).join('، ')}. عشان كده التطبيق في وضع تجريبي. <button class="ca-btn ghost" data-go="#auth/p/${p.id}/branding">كمّل البيانات</button></div>` : ''}
      <div class="ca-sec"><h2>الحالة</h2><p class="sub">الحالة بتتحدد من اكتمال العلامة التجارية ومن الجمهور.</p>
        <div class="row"><div class="l"><b>الجمهور</b><span>${p.audience === 'production' ? 'التطبيق متاح لأي مستخدم.' : 'تجريبي: المستخدمين اللي تضيفهم بس.'}</span></div>${audienceBadge(p)}</div>
        <div class="row"><div class="l"><b>العلامة التجارية</b><span>${missing.length ? missing.length + ' حقل ناقص' : 'مكتملة'}</span></div>${missing.length ? '<span class="ca-badge err">ناقصة</span>' : '<span class="ca-badge ok">مكتملة</span>'}</div>
        <div class="row"><div class="l"><b>التحقق</b><span>${p.verification === 'verified' ? 'تطبيق موثق.' : 'محتاج مراجعة وتدقيق من فريق كور.'}</span></div>${p.verification === 'verified' ? '<span class="ca-badge ok">موثق</span>' : '<span class="ca-badge warn">غير موثق</span>'}</div>
      </div>
      <div class="ca-sec"><h2>آخر الأحداث</h2><p class="sub">أول 20 حدث على المشروع.</p>
        ${(d.events || []).length ? `<div class="ca-list">${d.events.map((e) => `<div class="ca-user"><span dir="ltr">${esc(e.kind)}</span><span style="color:var(--ca-mut);font-size:12px">${new Date(e.at * 1000).toLocaleString('ar-EG')}</span></div>`).join('')}</div>` : '<div class="ca-empty" style="padding:26px"><b>مفيش أحداث بعد</b><p>هتظهر هنا أول ما تطبيقك يبدأ يستخدم العميل.</p></div>'}
      </div>`;
  }

  function branding(p, d) {
    return `<div class="ca-head"><div><h1>العلامة التجارية</h1><p>دي اللي المستخدم بيشوفها على شاشة الموافقة.</p></div></div>
      <div class="ca-sec">
        <div class="ca-grid2">
          <div class="ca-field"><label>اسم التطبيق</label><input class="ca-in" id="b-appName" value="${esc(p.appName)}" maxlength="80"></div>
          <div class="ca-field"><label>بريد الدعم</label><input class="ca-in" id="b-supportEmail" dir="ltr" value="${esc(p.supportEmail)}"></div>
        </div>
        <div class="ca-field"><label>رابط الشعار</label><input class="ca-in" id="b-logoUrl" dir="ltr" value="${esc(p.logoUrl)}"></div>
        <div class="ca-field"><label>الصفحة الرئيسية</label><input class="ca-in" id="b-homepageUrl" dir="ltr" value="${esc(p.homepageUrl)}"></div>
        <div class="ca-grid2">
          <div class="ca-field"><label>سياسة الخصوصية</label><input class="ca-in" id="b-privacyUrl" dir="ltr" value="${esc(p.privacyUrl)}"></div>
          <div class="ca-field"><label>شروط الخدمة</label><input class="ca-in" id="b-termsUrl" dir="ltr" value="${esc(p.termsUrl)}"></div>
        </div>
        <div class="ca-field"><label>النطاقات المصرح بها</label><textarea class="ca-ta" id="b-authorizedDomains" dir="ltr">${esc((p.authorizedDomains || []).join('\n'))}</textarea></div>
        <div class="ca-grid2">
          <div class="ca-field"><label>اسم المطور</label><input class="ca-in" id="b-devName" value="${esc(p.devName)}"></div>
          <div class="ca-field"><label>بريد المطور</label><input class="ca-in" id="b-devEmail" dir="ltr" value="${esc(p.devEmail)}"></div>
        </div>
        <div class="ca-actions"><span style="font-size:12.5px;color:var(--ca-mut)">${(d.missing || []).length ? 'ناقص: ' + (d.missing || []).map(esc).join('، ') : 'كل البيانات مكتملة.'}</span>
          <button class="ca-btn pri" id="b-save">حفظ</button></div>
      </div>`;
  }

  function audience(p, d) {
    const testers = d.testers || [];
    return `<div class="ca-head"><div><h1>الجمهور</h1><p>مين يقدر يستخدم تطبيقك دلوقتي.</p></div>${audienceBadge(p)}</div>
      <div class="ca-sec">
        <div class="row"><div class="l"><b>وضع الإنتاج</b><span>${p.audience === 'production' ? 'التطبيق متاح لأي مستخدم بحساب كور.' : 'مقفول على المستخدمين التجريبيين بس.'}</span></div>
          ${p.audience === 'production'
            ? `<button class="ca-btn danger" id="a-testing">رجّعه تجريبي</button>`
            : `<button class="ca-btn pri" id="a-production">اطلب الإنتاج</button>`}</div>
        ${(d.missing || []).length ? `<div class="ca-note">مش هينفع الإنتاج قبل ما تكمّل العلامة التجارية: ${(d.missing || []).map(esc).join('، ')}.</div>` : ''}
      </div>
      <div class="ca-sec"><h2>المستخدمون التجريبيون <span class="ca-badge">${testers.length} / 200</span></h2>
        <p class="sub">أي بريد تضيفه هنا يقدر يدخل تطبيقك وهو في الوضع التجريبي.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
          <input class="ca-in" id="a-email" placeholder="user@example.com" dir="ltr" style="flex:1;min-width:200px">
          <button class="ca-btn pri" id="a-add">إضافة</button>
        </div>
        ${testers.length ? `<div class="ca-list">${testers.map((t) => `<div class="ca-user"><span class="av">${avatar(t.email)}</span><span dir="ltr" style="flex:1;text-align:start">${esc(t.email)}</span><button class="ca-btn ghost" data-del-tester="${esc(t.email)}">إزالة</button></div>`).join('')}</div>` : '<div class="ca-empty" style="padding:26px"><b>مفيش مستخدمين</b><p>ضيف بريد أول مستخدم تجريبي.</p></div>'}
      </div>
      <div class="ca-sec"><h2>التوثيق</h2><p class="sub">التوثيق بيراجع العلامة والصلاحيات الحساسة، وبيتم مع فريق كور على واتساب.</p>
        <a class="ca-btn pri" href="https://wa.me/201114711585?text=${encodeURIComponent('عايز أوثّق تطبيق في مصادقة كور: ' + p.name)}" target="_blank" rel="noopener">تواصل للتوثيق</a></div>`;
  }

  function dataAccess(p, d) {
    const granted = d.scopes || {};
    const rows = (group) => st.scopes.filter((s) => s.group === group).map((s) => {
      const on = s.required || granted[s.id];
      return `<div class="ca-scope"><span class="box ${s.required ? 'lock' : on ? 'on' : ''}" data-toggle-scope="${s.id}"></span>
        <div class="txt"><b>${esc(s.label)} <code>${esc(s.id)}</code>${s.sensitive ? ' <span class="ca-badge warn">حساسة</span>' : ''}</b><span>${esc(s.text)}</span></div></div>`;
    }).join('');
    return `<div class="ca-head"><div><h1>الوصول إلى البيانات</h1><p>الصلاحيات اللي تطبيقك بيطلبها من المستخدم.</p></div></div>
      <div class="ca-sec"><h2>نطاقات غير حساسة</h2><p class="sub">بتوافق عادي من المستخدم.</p>${rows('login')}${rows('stream')}</div>
      <div class="ca-sec"><h2>نطاقات حساسة</h2><p class="sub">بتيحتاج مراجعة من فريق كور قبل الإنتاج.</p>${rows('account')}</div>
      <div class="ca-sec"><h2>مركز التحكم</h2><p class="sub">سجل كل موافقة وكل توكن اتصدر، ومكان إلغاء الوصول.</p>
        <div class="row"><div class="l"><b>سجل الموافقات</b><span>بيتسجل تلقائيًا مع كل تسجيل دخول.</span></div><span class="ca-badge">${(d.events || []).length} حدث</span></div>
        <div class="row"><div class="l"><b>إلغاء الوصول</b><span>المستخدم يقدر يشيل تطبيقك من حساب كور في أي وقت.</span></div><span class="ca-badge">مفعّل</span></div></div>
      <div class="ca-actions"><span></span><button class="ca-btn pri" id="d-save">حفظ الصلاحيات</button></div>`;
  }

  function settings(p, d) {
    return `<div class="ca-head"><div><h1>الإعدادات</h1><p>بيانات المشروع وعملاء OAuth.</p></div></div>
      <div class="ca-sec"><h2>البيانات الأساسية</h2>
        <div class="ca-field"><label>اسم المشروع</label><input class="ca-in" id="s-name" value="${esc(p.name)}" maxlength="80"></div>
        <div class="ca-field"><label>عناوين إعادة التوجيه</label><textarea class="ca-ta" id="s-redirect" dir="ltr">${esc((p.redirectUris || []).join('\n'))}</textarea></div>
        <div class="ca-field"><label>رابط الموقع</label><input class="ca-in" id="s-site" dir="ltr" value="${esc(p.siteUrl)}"></div>
        <div class="ca-actions"><span></span><button class="ca-btn pri" id="s-save">حفظ</button></div>
      </div>
      <div class="ca-sec"><h2>عملاء OAuth</h2><p class="sub">كل عميل = معرف وسر. السر بيتعرض هنا كامل لأنه مخزّن لمشروعك.</p>
        ${(d.clients || []).map((c) => `<div class="ca-user" style="flex-wrap:wrap;gap:8px">
          <div style="flex:1;min-width:220px"><b style="display:block;font-size:13px">${esc(c.label || 'عميل')}</b><span dir="ltr" style="font-size:12px;color:var(--ca-mut)">${esc(c.clientId)}</span></div>
          <div class="ca-secret" style="flex:1;min-width:240px"><code>${esc(c.secret || '—')}</code><button class="ca-btn ghost" data-copy="${esc(c.secret || '')}">نسخ</button></div>
          <div style="display:flex;gap:6px"><button class="ca-btn ghost" data-rotate="${c.id}">تجديد السر</button><button class="ca-btn danger" data-del-client="${c.id}">حذف</button></div>
        </div>`).join('') || '<div class="ca-empty" style="padding:26px"><b>مفيش عملاء</b><p>اعمل عميل جديد عشان تطبيقك يبدأ يدخل.</p></div>'}
        <div style="margin-top:12px"><button class="ca-btn" id="s-newclient">+ عميل جديد</button></div>
      </div>
      <div class="ca-sec"><h2>منطقة الخطر</h2><p class="sub">حذف المشروع بيشيل العملاء والصلاحيات والمستخدمين نهائيًا.</p>
        <button class="ca-btn danger" id="s-delete">حذف المشروع</button></div>`;
  }

  function bindProject(pid, tab, d) {
    const p = d.project;
    if (tab === 'branding') {
      const f = $('#b-save');
      if (f) f.onclick = async () => {
        const payload = {
          appName: $('#b-appName').value, supportEmail: $('#b-supportEmail').value, logoUrl: $('#b-logoUrl').value,
          homepageUrl: $('#b-homepageUrl').value, privacyUrl: $('#b-privacyUrl').value, termsUrl: $('#b-termsUrl').value,
          authorizedDomains: $('#b-authorizedDomains').value, devName: $('#b-devName').value, devEmail: $('#b-devEmail').value,
        };
        f.disabled = true; f.textContent = 'بنحفظ…';
        try { await api('/v1/console/projects/' + pid, { method: 'PATCH', json: payload }); toast('تم الحفظ'); st.loaded = false; await loadProjects(); st.loaded = true; projectPage(pid, 'branding'); }
        catch (e) { toast(e.message); f.disabled = false; f.textContent = 'حفظ'; }
      };
    }
    if (tab === 'audience') {
      const prod = $('#a-production');
      if (prod) prod.onclick = async () => {
        if ((d.missing || []).length) return toast('كمّل العلامة التجارية الأول.');
        prod.disabled = true;
        try { await api('/v1/console/projects/' + pid, { method: 'PATCH', json: { audience: 'production' } }); toast('التطبيق بقى في وضع الإنتاج'); st.loaded = false; await loadProjects(); st.loaded = true; projectPage(pid, 'audience'); }
        catch (e) { toast(e.message); prod.disabled = false; }
      };
      const test = $('#a-testing');
      if (test) test.onclick = async () => {
        test.disabled = true;
        try { await api('/v1/console/projects/' + pid, { method: 'PATCH', json: { audience: 'testing' } }); toast('رجع تجريبي'); st.loaded = false; await loadProjects(); st.loaded = true; projectPage(pid, 'audience'); }
        catch (e) { toast(e.message); test.disabled = false; }
      };
      const add = $('#a-add');
      if (add) add.onclick = async () => {
        const email = ($('#a-email').value || '').trim();
        if (!email) return toast('اكتب بريد.');
        add.disabled = true;
        try { await api(`/v1/console/projects/${pid}/testers`, { method: 'POST', json: { email } }); projectPage(pid, 'audience'); }
        catch (e) { toast(e.message); add.disabled = false; }
      };
      $$('[data-del-tester]').forEach((b) => (b.onclick = async () => {
        try { await api(`/v1/console/projects/${pid}/testers/${encodeURIComponent(b.dataset.delTester)}`, { method: 'DELETE' }); projectPage(pid, 'audience'); }
        catch (e) { toast(e.message); }
      }));
    }
    if (tab === 'data') {
      const picked = new Set(Object.keys(d.scopes || {}).filter((k) => d.scopes[k]));
      $$('[data-toggle-scope]').forEach((b) => (b.onclick = () => {
        const id = b.dataset.toggleScope;
        const s = st.scopes.find((x) => x.id === id);
        if (!s || s.required) return toast('تسجيل الدخول أساسية.');
        if (picked.has(id)) picked.delete(id); else picked.add(id);
        b.classList.toggle('on');
      }));
      const save = $('#d-save');
      if (save) save.onclick = async () => {
        save.disabled = true; save.textContent = 'بنحفظ…';
        try { await api('/v1/console/projects/' + pid, { method: 'PATCH', json: { scopes: Array.from(picked) } }); toast('تم حفظ الصلاحيات'); projectPage(pid, 'data'); }
        catch (e) { toast(e.message); save.disabled = false; save.textContent = 'حفظ الصلاحيات'; }
      };
    }
    if (tab === 'settings') {
      const save = $('#s-save');
      if (save) save.onclick = async () => {
        save.disabled = true; save.textContent = 'بنحفظ…';
        try {
          await api('/v1/console/projects/' + pid, { method: 'PATCH', json: { name: $('#s-name').value, redirectUris: $('#s-redirect').value, siteUrl: $('#s-site').value } });
          toast('تم الحفظ'); st.loaded = false; await loadProjects(); st.loaded = true; projectPage(pid, 'settings');
        } catch (e) { toast(e.message); save.disabled = false; save.textContent = 'حفظ'; }
      };
      const nc = $('#s-newclient');
      if (nc) nc.onclick = async () => {
        nc.disabled = true;
        try { const r = await api(`/v1/console/projects/${pid}/clients`, { method: 'POST', json: {} }); toast('عميل جديد: ' + r.client.clientId); projectPage(pid, 'settings'); }
        catch (e) { toast(e.message); nc.disabled = false; }
      };
      $$('[data-rotate]').forEach((b) => (b.onclick = async () => {
        try { const r = await api(`/v1/console/projects/${pid}/clients/${b.dataset.rotate}/rotate`, { method: 'POST', json: {} }); toast('السر الجديد: ' + r.secret); projectPage(pid, 'settings'); }
        catch (e) { toast(e.message); }
      }));
      $$('[data-del-client]').forEach((b) => (b.onclick = async () => {
        if (!confirm('تحذف العميل ده؟')) return;
        try { await api(`/v1/console/projects/${pid}/clients/${b.dataset.delClient}`, { method: 'DELETE' }); projectPage(pid, 'settings'); }
        catch (e) { toast(e.message); }
      }));
      const del = $('#s-delete');
      if (del) del.onclick = async () => {
        if (!confirm('حذف المشروع نهائيًا؟')) return;
        try { await api('/v1/console/projects/' + pid, { method: 'DELETE' }); st.loaded = false; await loadProjects(); st.loaded = true; go('#auth/projects'); }
        catch (e) { toast(e.message); }
      };
    }
  }

  /* ---------------- مساعدات ---------------- */

  function bindCopy() {
    $$('[data-copy]').forEach((b) => (b.onclick = async (e) => {
      e.stopPropagation();
      const v = b.dataset.copy;
      try { await navigator.clipboard.writeText(v); toast('اتنسخ'); }
      catch { toast('مش قادر أنسخ، حدد النص وانسخه.'); }
    }));
  }

  function renderSignedOut() {
    shell('home', `<div class="ca-empty" style="margin-top:40px"><b>محتاج تسجيل دخول</b><p>مصادقة كور بتشتغل على حسابك في كور ستريم.</p><button class="ca-btn pri" id="ca-login">تسجيل الدخول</button></div>`);
    const b = $('#ca-login');
    if (b) b.onclick = () => { location.href = API + '/v1/auth/login'; };
  }

  /* ---------------- التشغيل ---------------- */

  document.addEventListener('click', (e) => {
    // فتح/قفل فرع «مصادقة كور» في القائمة الجانبية
    const fold = e.target.closest('#fold-auth');
    if (fold) {
      const body = document.getElementById('fold-auth-body');
      const open = body && body.classList.toggle('open');
      fold.classList.toggle('open', !!open);
      if (open && !parse()) go('#auth/home');
      else if (open && window.goView) window.goView('auth');
      return;
    }
    const goEl = e.target.closest('[data-go]');
    if (goEl) { e.preventDefault(); go(goEl.dataset.go); return; }
    const inst = e.target.closest('[data-install]');
    if (inst && inst.closest('#view-auth')) {
      const list = JSON.parse(localStorage.getItem('ca.installed') || '["core-account"]');
      const id = inst.dataset.install;
      const next = list.includes(id) ? list.filter((x) => x !== id) : list.concat(id);
      localStorage.setItem('ca.installed', JSON.stringify(next));
      st.draft = null;
      libraryPage();
    }
  });

  window.addEventListener('hashchange', () => {
    if (parse()) {
      if (window.goView) window.goView('auth'); else enter();
    }
  });

  if (parse()) {
    const body = document.getElementById('fold-auth-body');
    const fold = document.getElementById('fold-auth');
    if (body) body.classList.add('open');
    if (fold) fold.classList.add('open');
    setTimeout(() => { if (window.goView) window.goView('auth'); }, 0);
  }

  window.coreAuth = {
    enter,
    refresh: async () => { st.loaded = false; await boot(); },
    reset: () => { st.loaded = false; },
  };
})();
