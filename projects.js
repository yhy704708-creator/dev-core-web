// Core Stream — projects and their keys.
//
// المشروع حاجة، والمفتاح حاجة تانية. المشروع فيه اسم وحالة ومجلد وملفات،
// وممكن يبقى فيه عشرين مفتاح أو ولا مفتاح. المفتاح هو بس باب الدخول للمشروع.
// كل الصفحات هنا صفحات كاملة، ومفيش أي واجهة قديمة بتكتب في نفس المكان.

const P_SCOPES = [
  ['read', 'قراءة المكتبة', 'يشوف الملفات والروابط'],
  ['upload', 'رفع', 'يرفع فيديو وملفات'],
  ['delete', 'حذف', 'يحذف اللي رفعه'],
  ['html', 'استقبال HTML', 'يرفع صفحات HTML ويعرضها'],
  ['js', 'استقبال JavaScript', 'يرفع ملفات JS ويشغّلها'],
  ['browser', 'استخدام من المتصفح', 'يسمح باستخدام المفتاح من HTML أو JavaScript بدون سيرفر'],
];

const pState = { apps: [], project: null, keys: [], busy: false };

function pEl(id) { return document.getElementById(id); }

function pEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function pDate(ts) {
  if (!ts) return '';
  const raw = Number(ts);
  const d = new Date(raw < 1e12 ? raw * 1000 : raw);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
}

function pEnvName(env) {
  return env === 'trial' ? 'تجريبي' : env === 'executive' ? 'تنفيذي' : 'منشور';
}

function maskKey(key) {
  if (!key) return '—';
  return key.slice(0, 10) + '••••••••••••••••';
}

async function pLoad() {
  const box = pEl('apps-list');
  if (!box) return;
  if (!pState.apps.length) box.innerHTML = '<p class="empty">بنجهز…</p>';
  try {
    const { apps } = await window.csApi('/v1/apps');
    pState.apps = apps || [];
  } catch {
    pState.apps = [];
  }
  pRenderList();
  const nc = pEl('nav-count');
  if (nc) nc.textContent = pState.apps.length;
}

function pRenderList() {
  const box = pEl('apps-list');
  if (!box) return;
  if (!pState.apps.length) {
    box.innerHTML = '<div class="pj-empty"><b>مفيش مشاريع لسه</b><span>اضغط «مشروع جديد» وتعمل أول مشروع، وبعدها تضيف له المفاتيح اللي تحبها.</span></div>';
    return;
  }
  box.innerHTML = pState.apps.map((a) => `
    <button class="pj-card" data-open="${a.id}">
      <span class="pj-ic"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg></span>
      <span class="pj-name">${pEsc(a.name)}</span>
      <span class="pj-meta">${pDate(a.createdAt)} · ${a.keysCount || 0} مفتاح</span>
      <span class="pj-badge env-${a.env || 'production'}">${pEnvName(a.env)}</span>
    </button>`).join('');
  box.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => openProject(b.dataset.open)));
}

// ---------- إنشاء مشروع: صفحة كاملة ----------
function openNewProject() {
  pState.project = null;
  const view = pEl('view-project');
  if (!view) return;
  view.innerHTML = `
    <div class="pj-head">
      <button class="pj-back" data-back="apps">→ رجوع</button>
      <h1>مشروع جديد</h1>
    </div>
    <div class="pj-form">
      <label class="pj-field">
        <span>اسم المشروع</span>
        <input id="np-name" placeholder="مثال: موقع الشركة" autocomplete="off">
      </label>

      <div class="pj-field">
        <span>حالة المشروع</span>
        <div class="pj-envs" id="np-env">
          <button type="button" data-env="production" class="on">منشور</button>
          <button type="button" data-env="trial">تجريبي</button>
          <button type="button" data-env="executive">تنفيذي</button>
        </div>
      </div>

      <div class="pj-field">
        <span>مفتاح أول مع المشروع</span>
        <label class="pj-all"><input type="checkbox" id="np-withkey" checked> اعمل مفتاح مع المشروع</label>
        <p class="pj-fine">لو شيلت العلامة، المشروع بيتعمل من غير أي مفتاح، وتضيف مفاتيح وقت ما تحب من صفحته.</p>
      </div>

      <div class="pj-field" id="np-scopes-wrap">
        <span>المفتاح ده يعمل إيه؟</span>
        <label class="pj-all"><input type="checkbox" id="np-all" checked> اختيار الكل</label>
        <div class="pj-scopes" id="np-scopes">
          ${P_SCOPES.map(([v, t, d]) => `<label class="pj-scope"><input type="checkbox" value="${v}" checked><span><b>${t}</b><i>${d}</i></span></label>`).join('')}
        </div>
      </div>

      <button class="btn primary pj-create" id="np-create">إنشاء المشروع</button>
    </div>`;
  show('project');

  const envBox = pEl('np-env');
  envBox.querySelectorAll('[data-env]').forEach((b) => (b.onclick = () => {
    envBox.querySelectorAll('[data-env]').forEach((x) => x.classList.toggle('on', x === b));
  }));

  const all = pEl('np-all');
  const boxes = Array.from(pEl('np-scopes').querySelectorAll('input'));
  all.onchange = () => boxes.forEach((b) => (b.checked = all.checked));
  boxes.forEach((b) => (b.onchange = () => { all.checked = boxes.every((x) => x.checked); }));

  const withKey = pEl('np-withkey');
  withKey.onchange = () => { pEl('np-scopes-wrap').style.display = withKey.checked ? '' : 'none'; };

  view.querySelector('[data-back]').onclick = () => { show('apps'); pLoad(); };
  pEl('np-create').onclick = createProject;
}

async function createProject() {
  const name = (pEl('np-name').value || '').trim();
  if (!name) return toast('اكتب اسم المشروع');
  const withKey = pEl('np-withkey').checked;
  const scopes = withKey ? Array.from(pEl('np-scopes').querySelectorAll('input:checked')).map((i) => i.value) : [];
  if (withKey && !scopes.length) return toast('اختار صلاحية واحدة على الأقل');
  const env = (pEl('np-env').querySelector('.on') || {}).dataset?.env || 'production';
  const btn = pEl('np-create');
  btn.disabled = true;
  btn.textContent = 'بنعمل المشروع…';
  try {
    const { app } = await window.csApi('/v1/apps', { method: 'POST', json: { name, scopes, env, withKey } });
    await pLoad();
    toast(withKey ? 'المشروع اتعمل ومعه مفتاحه' : 'المشروع اتعمل من غير مفتاح');
    openProject(app.id);
  } catch (e) {
    toast(e.message || 'مش عارف أعمل المشروع');
    btn.disabled = false;
    btn.textContent = 'إنشاء المشروع';
  }
}

// ---------- صفحة مشروع ----------
async function openProject(id) {
  const view = pEl('view-project');
  if (!view) return;
  view.innerHTML = '<p class="empty">بنجهز المشروع…</p>';
  show('project');
  let data;
  try {
    data = await window.csApi(`/v1/apps/${id}`);
  } catch {
    toast('المشروع ده مش موجود');
    show('apps');
    await pLoad();
    return;
  }
  const app = data.app;
  pState.project = app;
  pState.keys = data.keys || [];

  view.innerHTML = `
    <div class="pj-head">
      <button class="pj-back" data-back="apps">→ رجوع</button>
      <h1>${pEsc(app.name)}</h1>
      <span class="pj-badge env-${app.env || 'production'}">${pEnvName(app.env)}</span>
    </div>

    <button class="pj-folder" id="prj-folder">
      <span class="pj-fic"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg></span>
      <span class="pj-ftxt"><b>مجلد المشروع</b><i>ملفات المشروع على سطح المكتب</i></span>
      <span class="pj-fgo">←</span>
    </button>

    <div class="pj-sect">
      <div class="pj-sect-head">
        <h2>مفاتيح المشروع <span class="pj-count" id="prj-kcount">${pState.keys.filter((k) => k.active).length}</span></h2>
        <button class="pj-ghost" id="prj-newkey">＋ مفتاح جديد</button>
      </div>
      <div class="pj-addkey" id="prj-addkey" hidden></div>
      <div class="pj-keys" id="prj-keys"></div>
    </div>

    <div class="pj-sect">
      <h2>إعدادات المشروع</h2>
      <label class="pj-field"><span>اسم المشروع</span><input id="prj-name" value="${pEsc(app.name)}"></label>
      <div class="pj-danger">
        <button class="pj-ghost" id="prj-save">حفظ الاسم</button>
        <button class="pj-del" id="prj-del">حذف المشروع</button>
      </div>
    </div>`;

  view.querySelector('[data-back]').onclick = () => { show('apps'); pLoad(); };
  pEl('prj-folder').onclick = () => { show('desktop'); if (window.desktop) window.desktop.enter(id); };

  pEl('prj-save').onclick = async () => {
    const name = (pEl('prj-name').value || '').trim();
    if (!name) return toast('اكتب اسم المشروع');
    try {
      await window.csApi(`/v1/apps/${id}`, { method: 'PATCH', json: { name } });
      toast('اتحفظ');
      await pLoad();
      openProject(id);
    } catch { toast('مش عارف أحفظ الاسم'); }
  };

  pEl('prj-del').onclick = async () => {
    if (!confirm('حذف المشروع «' + app.name + '» وكل مفاتيحه؟')) return;
    try {
      await window.csApi(`/v1/apps/${id}`, { method: 'DELETE' });
      toast('المشروع اتحذف');
      pState.apps = pState.apps.filter((a) => a.id !== id);
      show('apps');
      await pLoad();
      if (window.desktop) window.desktop.refresh();
    } catch (e) { toast(e.message || 'مش عارف أحذف المشروع'); }
  };

  pEl('prj-newkey').onclick = () => pShowAddKey(id);
  pRenderKeys(id);
}

function pRenderKeys(id) {
  const box = pEl('prj-keys');
  if (!box) return;
  if (!pState.keys.length) {
    box.innerHTML = '<div class="pj-empty"><b>المشروع ده من غير مفتاح</b><span>المشروع موجود وشغال، وأول ما تضيف مفتاح تقدر تدخل بيه بالكود.</span></div>';
    return;
  }
  box.innerHTML = pState.keys.map((k) => `
    <div class="pj-krow ${k.active ? '' : 'is-revoked'}" data-k="${k.id}">
      <div class="pj-krow-main">
        <code data-val="${k.id}" data-full="${pEsc(k.key || '')}">${pEsc(maskKey(k.key))}</code>
        <i>${k.name ? pEsc(k.name) + ' · ' : ''}${pDate(k.createdAt)}${k.active ? '' : ' · منتهي'}</i>
      </div>
      <div class="pj-krow-acts">
        <button data-eye="${k.id}" title="إظهار المفتاح" aria-label="إظهار المفتاح">${pEye()}</button>
        <button data-kcopy="${k.id}">نسخ</button>
        <button data-krot="${k.id}">تجديد</button>
        <button data-kdel="${k.id}" class="danger">حذف</button>
      </div>
    </div>`).join('');

  box.querySelectorAll('[data-eye]').forEach((b) => (b.onclick = () => {
    const cell = box.querySelector(`[data-val="${b.dataset.eye}"]`);
    if (!cell) return;
    const shown = cell.dataset.shown === '1';
    cell.textContent = shown ? maskKey(cell.dataset.full) : cell.dataset.full || '—';
    cell.dataset.shown = shown ? '0' : '1';
  }));

  box.querySelectorAll('[data-kcopy]').forEach((b) => (b.onclick = async () => {
    const cell = box.querySelector(`[data-val="${b.dataset.kcopy}"]`);
    const full = cell?.dataset.full;
    if (!full) return toast('المفتاح ده قديم ومش متخزن');
    try { await navigator.clipboard.writeText(full); toast('المفتاح اتنسخ'); } catch { toast(full); }
  }));

  box.querySelectorAll('[data-krot]').forEach((b) => (b.onclick = async () => {
    if (!confirm('تجديد المفتاح؟ المفتاح القديم بيقف عن الشغل والمفتاح الجديد بيشتغل في نفس المشروع.')) return;
    try {
      await window.csApi(`/v1/apps/${id}/keys/${b.dataset.krot}/rotate`, { method: 'POST' });
      toast('اتجدد، والمفتاح القديم وقف');
      await pReloadProject(id);
    } catch { toast('التجديد فشل'); }
  }));

  box.querySelectorAll('[data-kdel]').forEach((b) => (b.onclick = async () => {
    if (!confirm('حذف المفتاح؟')) return;
    try {
      await window.csApi(`/v1/apps/${id}/keys/${b.dataset.kdel}`, { method: 'DELETE' });
      toast('المفتاح اتحذف');
      await pReloadProject(id);
    } catch { toast('الحذف فشل'); }
  }));
}

function pEye() {
  return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';
}

function pShowAddKey(id) {
  const box = pEl('prj-addkey');
  if (!box) return;
  box.hidden = false;
  box.innerHTML = `
    <div class="pj-keyform">
      <label class="pj-field"><span>اسم المفتاح (اختياري)</span><input id="nk-name" placeholder="مثال: مفتاح الموقع"></label>
      <div class="pj-scopes" id="nk-scopes">
        ${P_SCOPES.map(([v, t]) => `<label class="pj-scope"><input type="checkbox" value="${v}" ${v === 'browser' ? '' : 'checked'}><span><b>${t}</b></span></label>`).join('')}
      </div>
      <div class="pj-keyform-acts">
        <button class="btn primary" id="nk-create">إضافة المفتاح</button>
        <button class="pj-ghost" id="nk-cancel">إلغاء</button>
      </div>
    </div>`;
  pEl('nk-cancel').onclick = () => { box.hidden = true; box.innerHTML = ''; };
  pEl('nk-create').onclick = async () => {
    const scopes = Array.from(pEl('nk-scopes').querySelectorAll('input:checked')).map((i) => i.value);
    if (!scopes.length) return toast('اختار صلاحية واحدة على الأقل');
    try {
      await window.csApi(`/v1/apps/${id}/keys`, { method: 'POST', json: { scopes, name: (pEl('nk-name').value || '').trim() } });
      toast('المفتاح اتضاف');
      await pReloadProject(id);
      pShowAddKey(id);
    } catch { toast('مش عارف أضيف المفتاح'); }
  };
}

async function pReloadProject(id) {
  const view = pEl('view-project');
  const scroll = window.scrollY;
  await openProject(id);
  window.scrollTo({ top: scroll });
  await pLoad();
}

// ---------- صفحة كل المفاتيح ----------
async function openKeysPage() {
  const view = pEl('view-keys');
  if (!view) return;
  view.innerHTML = `
    <div class="pj-head"><h1>كل المفاتيح</h1><span class="pj-sub">كل مفتاح عملته، لكل مشروع، في مكان واحد.</span></div>
    <div class="pj-keys" id="keys-list"><p class="empty">بنجهز…</p></div>`;
  show('keys');
  try {
    const { apps } = await window.csApi('/v1/apps');
    pState.apps = apps || [];
  } catch { pState.apps = []; }
  pRenderAllKeys();
}

function pRenderAllKeys() {
  const box = pEl('keys-list');
  if (!box) return;
  const withKeys = pState.apps.filter((a) => (a.keys || []).length);
  if (!withKeys.length) {
    box.innerHTML = '<div class="pj-empty"><b>مفيش مفاتيح لسه</b><span>افتح أي مشروع وضيف مفتاح، وهتلاقيه هنا.</span></div>';
    return;
  }
  box.innerHTML = withKeys.map((a) => `
    <div class="pj-kgroup">
      <button class="pj-kgroup-head" data-gopen="${a.id}">
        <b>${pEsc(a.name)}</b>
        <span>${(a.keys || []).filter((k) => k.active).length} مفتاح شغال</span>
      </button>
      ${(a.keys || []).map((k) => `
        <div class="pj-krow ${k.active ? '' : 'is-revoked'}" data-k="${k.id}">
          <div class="pj-krow-main">
            <code data-val="${k.id}" data-full="${pEsc(k.key || '')}">${pEsc(maskKey(k.key))}</code>
            <i>${k.name ? pEsc(k.name) + ' · ' : ''}${pDate(k.createdAt)}${k.active ? '' : ' · منتهي'}</i>
          </div>
          <div class="pj-krow-acts">
            <button data-eye="${k.id}" title="إظهار المفتاح" aria-label="إظهار المفتاح">${pEye()}</button>
            <button data-kcopy="${k.id}">نسخ</button>
            <button data-openprj="${a.id}">المشروع ←</button>
          </div>
        </div>`).join('')}
    </div>`).join('');

  box.querySelectorAll('[data-eye]').forEach((b) => (b.onclick = () => {
    const cell = box.querySelector(`[data-val="${b.dataset.eye}"]`);
    if (!cell) return;
    const shown = cell.dataset.shown === '1';
    cell.textContent = shown ? maskKey(cell.dataset.full) : cell.dataset.full || '—';
    cell.dataset.shown = shown ? '0' : '1';
  }));
  box.querySelectorAll('[data-kcopy]').forEach((b) => (b.onclick = async () => {
    const cell = box.querySelector(`[data-val="${b.dataset.kcopy}"]`);
    const full = cell?.dataset.full;
    if (!full) return toast('المفتاح ده قديم ومش متخزن');
    try { await navigator.clipboard.writeText(full); toast('المفتاح اتنسخ'); } catch { toast(full); }
  }));
  box.querySelectorAll('[data-openprj]').forEach((b) => (b.onclick = () => openProject(b.dataset.openprj)));
  box.querySelectorAll('[data-gopen]').forEach((b) => (b.onclick = () => openProject(b.dataset.gopen)));
}

window.projects = { load: pLoad, openNew: openNewProject, openKeys: openKeysPage, open: openProject };
