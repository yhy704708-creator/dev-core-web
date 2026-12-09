// Core Stream — account pages: menu, your data, connections, sign out.
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ICON = {
    user: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    link: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><path d="M8 12h8"/></svg>',
    out: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
  };

  function me() { return window.__csUser || null; }
  function body() { return $('#ac-body'); }
  function setTitle(t) { const el = $('#ac-title'); if (el) el.textContent = t; }
  function showBack(on) { const b = $('#ac-back'); if (b) b.hidden = !on; }

  function card(kind, icon, title, sub) {
    return `<button class="ac-card" data-ac="${kind}"><span class="ac-ic">${icon}</span><span class="ac-tx"><b>${title}</b><span>${sub}</span></span><span class="ac-go">${ICON.back}</span></button>`;
  }

  function menu() {
    setTitle('الحساب');
    showBack(false);
    const u = me() || {};
    body().innerHTML = `
      <div class="ac-user"><span class="ac-av">${esc((u.name || '؟').slice(0, 1))}</span>
        <span><b>${esc(u.name || '—')}</b><span>${esc(u.email || '')}</span></span></div>
      <div class="ac-list">
        ${card('data', ICON.user, 'بياناتك', 'الاسم والبريد ونوع الحساب')}
        ${card('connect', ICON.link, 'الاتصال', 'Google Drive و YouTube وحالة الربط')}
        ${card('docs', ICON.book || ICON.user, 'التوثيق', 'طريقة الاستخدام والمفاتيح وأمثلة كود')}
        ${card('out', ICON.out, 'تسجيل الخروج', 'الخروج من هذا الجهاز')}
      </div>`;
    body().querySelectorAll('[data-ac]').forEach((b) => (b.onclick = () => {
      if (b.dataset.ac === 'docs') { window.open('/docs/', '_blank', 'noopener'); return; }
      open(b.dataset.ac);
    }));
  }

  function pageData() {
    setTitle('بياناتك');
    showBack(true);
    const u = me() || {};
    const rows = [
      ['الاسم', u.name || '—'],
      ['اسم المستخدم', u.username ? '@' + u.username : '—'],
      ['البريد', u.email || '—'],
      ['نوعك', { developer: 'مبرمج', student: 'طالب', teacher: 'مدرس' }[u.role] || '—'],
      ['الاستخدام', u.scopeMode === 'videos' ? 'فيديوهات بس' : u.scopeMode === 'all' ? 'فيديوهات وملفات' : '—'],
    ];
    body().innerHTML = `<div class="ac-panel">${rows.map(([k, v]) => `<div class="ac-row"><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
  }

  async function pageConnect() {
    setTitle('الاتصال');
    showBack(true);
    body().innerHTML = '<p class="ac-empty">بنجهز…</p>';
    const u = me() || {};
    const items = [
      { name: 'Core Account', on: true, note: 'الحساب اللي بتسجل بيه', act: null },
      { name: 'Google Drive و Sheets', on: !!u.googleDriveConnected, note: 'تخزين الملفات والجداول', act: 'drive' },
      { name: 'YouTube', on: !!u.googleYoutubeConnected, note: 'رفع الفيديوهات كـ unlisted', act: 'youtube' },
    ];
    body().innerHTML = `<div class="ac-panel">${items.map((i) => `
      <div class="ac-row"><span>${i.name}<em>${i.note}</em></span>
        <b class="${i.on ? 'on' : 'off'}">${i.on ? 'متصل' : 'غير متصل'}</b>
        ${i.act && !i.on ? `<button class="btn ghost ac-conn" data-conn="${i.act}">اربط</button>` : ''}
      </div>`).join('')}</div>`;
    body().querySelectorAll('[data-conn]').forEach((b) => (b.onclick = () => {
      location.href = `https://dev-core-api.devcore228.workers.dev/v1/google/start?kind=${b.dataset.conn}`;
    }));
  }

  function pageOut() {
    setTitle('تسجيل الخروج');
    showBack(true);
    body().innerHTML = `<div class="ac-panel ac-out">
      <p>هتخرج من الحساب على هذا الجهاز، وترجع لصفحة البداية.</p>
      <button class="btn primary" id="ac-do-out">تسجيل الخروج</button></div>`;
    const b = $('#ac-do-out');
    if (b) b.onclick = async () => {
      b.disabled = true;
      try { await window.csApi('/v1/auth/logout', { method: 'POST' }); } catch {}
      localStorage.removeItem('cs.token');
      location.href = '/';
    };
  }

  function open(kind) {
    if (kind === 'data') return pageData();
    if (kind === 'connect') return pageConnect();
    if (kind === 'out') return pageOut();
    return menu();
  }

  window.account = { menu, open };
})();
