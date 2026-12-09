/* Core Stream — one file, no framework. */

const API = (window.CORE_STREAM?.API || window.CORE_STREAM_API || 'https://dev-core-api.devcore228.workers.dev').replace(/\/+$/, '');
const TOKEN_KEY = 'cs.token';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

let token = localStorage.getItem(TOKEN_KEY) || '';
let user = null;
let view = 'welcome';
let pickedRole = '';
let pickedScope = '';
let libraryFilter = 'all';
let items = [];
let PLAYERS = [];
let playerChoice = 'native';

/* ---------------- plumbing ---------------- */

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(el._t);
  el._t = setTimeout(() => (el.hidden = true), 2600);
}

window.csApi = async function csApi(path, opts = {}) { return api(path, opts); };

async function api(path, opts = {}) {
  const headers = new Headers(opts.headers || {});
  if (token) headers.set('Authorization', 'Bearer ' + token);
  let body = opts.body;
  if (opts.json) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(opts.json);
  }
  const res = await fetch(API + path, { method: opts.method || 'GET', headers, body });
  const text = await res.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { error: text }; }
  if (!res.ok) {
    const msg = (data.error && data.error.message) || data.message || data.detail || 'حصل خطأ، جرّب تاني.';
    const err = new Error(msg);
    err.status = res.status;
    err.code = data.error && data.error.code;
    throw err;
  }
  return data;
}

function setToken(next) {
  token = next || '';
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

function show(name) {
  view = name;
  document.body.className = document.body.className.split(' ').filter((c) => !c.startsWith('page-')).join(' ');
  document.body.classList.add('page-' + name);
  const inApp = ['home', 'recent', 'search', 'desktop', 'upload', 'library', 'apps', 'project', 'keys', 'search', 'account', 'auth'].includes(name);
  document.body.classList.toggle('in-app', inApp);
  $('#topbar').hidden = !inApp;
  $('#sidebar').hidden = !inApp;
  document.body.classList.remove('side-open');
  $('#scrim').hidden = true;

  const map = {
    welcome: '#view-welcome',
    home: '#view-home',
    recent: '#view-recent',
    search: '#view-search',
    desktop: '#view-desktop',
    login: '#view-login',
    onboard: '#view-onboard',
    upload: '#view-upload',
    library: '#view-library',
    apps: '#view-apps',
    project: '#view-project',
    keys: '#view-keys',
    account: '#view-account',
    auth: '#view-auth',
  };
  Object.entries(map).forEach(([key, sel]) => { $(sel).hidden = key !== name; });
  $$('.side-item,.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === name));
  if (inApp) { try { rememberPage(name); } catch (e) { console.error(e); } }
  window.scrollTo({ top: 0 });
}

function initials(name) {
  const n = String(name || '؟').trim();
  return n.slice(0, 1).toUpperCase();
}

function fmtSize(bytes) {
  const n = Number(bytes || 0);
  if (!n) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(v >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

function fmtDate(ts) {
  try {
    return new Date(Number(ts) * 1000).toLocaleDateString('ar', { day: 'numeric', month: 'short' });
  } catch { return ''; }
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('اتنسخ ✓');
  } catch {
    toast('مش قادر أنسخ، اختار النص يدويًا.');
  }
}

/* ---------------- boot ---------------- */

async function loadPlayers() {
  if (PLAYERS.length) return PLAYERS;
  try {
    const r = await fetch(API + '/v1/players');
    const d = await r.json();
    PLAYERS = d.players || [];
  } catch { PLAYERS = []; }
  return PLAYERS;
}

async function boot() {
  // Core and Google send the browser back with the session in the fragment.
  const hash = location.hash.startsWith('#') ? location.hash.slice(1) : '';
  if (hash.includes('token=')) {
    const params = new URLSearchParams(hash);
    const t = params.get('token');
    if (t) setToken(t);
    history.replaceState(null, '', location.pathname);
  }
  // The consent pages land on /google/done; treat it as home.
  if (/\/google\/done/.test(location.pathname)) {
    history.replaceState(null, '', '/');
  }

  if (!token) return show('welcome');

  let me;
  try {
    me = (await api('/v1/auth/me')).user;
  } catch (e) {
    // Only a real auth failure clears the session; a network blip keeps it.
    if (e && e.status === 401) setToken('');
    show('welcome');
    return;
  }
  user = me;
  try {
    renderUser();
    route(me);
  } catch (e) {
    // A rendering error must never sign the user out.
    console.error('app render error', e);
    try { enterApp(); } catch (_) {}
  }
}

function renderUser() {
  if (!user) return;
  const label = user.name || user.username || user.email || '؟';
  if ($('#avatar')) { $('#avatar').textContent = initials(label); $('#avatar').title = label; }
  if ($('#side-user')) $('#side-user').textContent = user.email || 'الحساب والإعدادات';
  if ($('#acct-av')) $('#acct-av').textContent = initials(label);
  if ($('#acct-name')) $('#acct-name').textContent = label;
  window.__csUser = user;
  if ($('#home-name')) $('#home-name').textContent = (user.name || '').split(' ')[0] || '';
}

function route(me) {
  const next = me.next || 'ready';
  if (next === 'role') return onboardRole();
  if (next === 'scope') return onboardScope();
  if (next === 'auth-drive') return onboardConsent('drive');
  if (next === 'auth-youtube') return onboardConsent('youtube');
  return enterApp();
}

/* ---------------- onboarding ---------------- */

function stepBar(current) {
  $$('#steps .step').forEach((el) => {
    const n = Number(el.dataset.step);
    el.classList.toggle('done', n < current);
    el.classList.toggle('on', n === current);
  });
  $('#view-onboard').hidden = false;
  ['#view-welcome', '#view-login', '#view-upload', '#view-library', '#view-apps', '#view-account'].forEach((s) => {
    $(s).hidden = true;
  });
  document.body.classList.remove('in-app');
  $('#topbar').hidden = true;
  $('#sidebar').hidden = true;
}

function onboardRole() {
  stepBar(2);
  $('#onboard-body').innerHTML = `
    <h2>إنت مين؟</h2>
    <p class="lead">سؤال واحد، وبيتسأل أول مرة بس.</p>
    <div class="choices" id="role-choices">
      <button class="choice" data-role="developer"><span class="em">⌘</span><span><b>مبرمج</b><span>بابني وبربط واجهات و APIs</span></span></button>
      <button class="choice" data-role="student"><span class="em">✎</span><span><b>طالب</b><span>بذاكر وبشتغل على مشاريعي</span></span></button>
      <button class="choice" data-role="teacher"><span class="em">◫</span><span><b>مدرس</b><span>بشرح وبجهز محتوى</span></span></button>
    </div>
    <button class="btn primary lg" id="role-next" disabled>التالي</button>`;

  pickedRole = '';
  $$('#role-choices .choice').forEach((b) => {
    b.onclick = () => {
      pickedRole = b.dataset.role;
      $$('#role-choices .choice').forEach((x) => x.classList.toggle('sel', x === b));
      $('#role-next').disabled = false;
    };
  });
  $('#role-next').onclick = async () => {
    if (!pickedRole) return;
    try {
      const { user: fresh } = await api('/v1/auth/role', { method: 'POST', json: { role: pickedRole } });
      user = fresh;
      renderUser();
      onboardScope();
    } catch (e) { toast(e.message); }
  };
}

function onboardScope() {
  stepBar(3);
  $('#onboard-body').innerHTML = `
    <h2>هترفع إيه؟</h2>
    <p class="lead">ده بيحدد الصلاحيات اللي هنطلبها من Google.</p>
    <div class="choices" id="scope-choices">
      <button class="choice" data-scope="videos"><span class="em">▶</span><span><b>فيديوهات بس</b><span>ترفع فيديو على YouTube وترجعلك روابط جاهزة</span></span></button>
      <button class="choice" data-scope="all"><span class="em">▤</span><span><b>فيديوهات + صور + PDF + أي ملف</b><span>الفيديو على YouTube، وباقي الملفات على Drive</span></span></button>
    </div>
    <button class="btn primary lg" id="scope-next" disabled>التالي</button>`;

  pickedScope = '';
  $$('#scope-choices .choice').forEach((b) => {
    b.onclick = () => {
      pickedScope = b.dataset.scope;
      $$('#scope-choices .choice').forEach((x) => x.classList.toggle('sel', x === b));
      $('#scope-next').disabled = false;
    };
  });
  $('#scope-next').onclick = async () => {
    if (!pickedScope) return;
    try {
      const { user: fresh } = await api('/v1/auth/scope', { method: 'POST', json: { mode: pickedScope } });
      user = fresh;
      renderUser();
      route(fresh);
    } catch (e) { toast(e.message); }
  };
}

const CONSENT = {
  drive: {
    title: 'تفويض Drive و Sheets',
    lead: 'عشان نحفظ ملفاتك وصورك في مجلد خاص بالتطبيق، ونكتب في الجداول اللي تطلبها.',
    items: [['Drive', 'الملفات اللي التطبيق عملها بس'], ['Sheets', 'قراءة وكتابة الجداول'], ['حسابك', 'الاسم والبريد']],
    button: 'افتح شاشة الموافقة',
    step: 'drive',
  },
  youtube: {
    title: 'تفويض YouTube',
    lead: 'عشان نرفع الفيديو على قناتك بحالة غير مدرج، ونقرأ حالته بس.',
    items: [['رفع الفيديو', 'يترفع غير مدرج ومش في البحث'], ['حالة الفيديو', 'العنوان والمدة والخصوصية']],
    button: 'افتح شاشة الموافقة',
    step: 'youtube',
  },
};

function onboardConsent(kind) {
  stepBar(4);
  const cfg = CONSENT[kind] || CONSENT.youtube;
  $('#onboard-body').innerHTML = `
    <h2>${cfg.title}</h2>
    <p class="lead">${cfg.lead}</p>
    <div class="choices">
      ${cfg.items.map(([b, s]) => `<div class="choice" style="cursor:default"><span class="em">✓</span><span><b>${b}</b><span>${s}</span></span></div>`).join('')}
    </div>
    <button class="btn primary lg" id="consent-go">${cfg.button}</button>
    <p class="fine">بياناتك بتتخزن مشفّرة، ومفيش بيع ولا إعلانات. <a href="/privacy" target="_blank" rel="noopener">سياسة الخصوصية</a></p>`;

  $('#consent-go').onclick = async () => {
    try {
      const { ticket } = await api('/v1/google/ticket', { method: 'POST' });
      const q = kind === 'youtube' ? '&step=youtube' : '&step=drive';
      location.href = `${API}/v1/google/connect?t=${encodeURIComponent(ticket)}${q}`;
    } catch (e) { toast(e.message); }
  };
}

function enterApp() {
  document.body.classList.add('in-app');
  show('home');
  if ($('#topbar')) $('#topbar').hidden = false;
  if ($('#sidebar')) $('#sidebar').hidden = false;
  try { renderUser(); } catch (e) { console.error(e); }
  try { buildModes(); } catch (e) { console.error(e); }
  try { renderHome(); } catch (e) { console.error(e); }
}

/* ---------------- upload ---------------- */

const MODES_BY_CATEGORY = {
  video: [['embed', 'كود التضمين'], ['player', 'رابط المشغل']],
  image: [['view', 'رابط مباشر'], ['download', 'رابط تحميل']],
  pdf: [['view', 'رابط فتح'], ['download', 'رابط تحميل']],
  other: [['download', 'رابط تحميل']],
};

function categoryOfFile(file) {
  if (!file) return 'video';
  const type = String(file.type || '').toLowerCase();
  const name = String(file.name || '');
  if (type.startsWith('video/') || /\.(mp4|mov|m4v|webm|mkv|avi)$/i.test(name)) return 'video';
  if (type.startsWith('image/')) return 'image';
  if (type === 'application/pdf' || /\.pdf$/i.test(name)) return 'pdf';
  return 'other';
}

let pickedFile = null;

function buildModes() {
  const cat = categoryOfFile(pickedFile);
  const list = MODES_BY_CATEGORY[cat] || MODES_BY_CATEGORY.other;
  $('#modes').innerHTML = list
    .map(([v, label]) => `<label><input type="checkbox" name="mode" value="${v}" checked> ${label}</label>`)
    .join('');
}

function setupUpload() {
  const drop = $('#drop');
  const input = $('#file');

  const take = (file) => {
    if (!file) return;
    pickedFile = file;
    $('#drop-title').textContent = file.name;
    $('#drop-sub').textContent = `${fmtSize(file.size)} · ${file.type || 'ملف'}`;
    if (!$('#title').value) $('#title').value = file.name.replace(/\.[^.]+$/, '');
    buildModes();
    $('#upload-btn').disabled = false;
    $('#result-card').hidden = true;
  };

  input.onchange = () => take(input.files?.[0]);
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    take(e.dataTransfer?.files?.[0]);
  };

  $('#upload-btn').onclick = () => upload();
}

const UPLOAD_ERRORS = {
  youtube_channel_missing: 'حساب جوجل ده مفيهوش قناة يوتيوب. افتح youtube.com واضغط «أنشئ قناة» مرة واحدة، وبعدها ارفع تاني.',
  youtube_quota_exceeded: 'حد يوتيوب اليومي للرفع خلص. الرفع يرجع شغال بعد نص الليل بتوقيت المحيط الهادي.',
  youtube_not_connected: 'اربط يوتيوب الأول من صفحة الحساب.',
  drive_not_connected: 'اربط جوجل درايف الأول من صفحة الحساب.',
};

function upload() {
  if (!pickedFile) return;
  const modes = $$('#modes input:checked').map((i) => i.value);
  const form = new FormData();
  form.append('file', pickedFile);
  form.append('title', $('#title').value.trim() || pickedFile.name);
  form.append('modes', modes.join(','));

  const btn = $('#upload-btn');
  const bar = $('#progress');
  const fill = $('#progress-bar');
  const err = $('#upload-err');
  btn.disabled = true;
  err.hidden = true;
  bar.hidden = false;
  fill.style.width = '4%';

  const xhr = new XMLHttpRequest();
  xhr.open('POST', API + '/v1/upload');
  xhr.setRequestHeader('Authorization', 'Bearer ' + token);
  xhr.upload.onprogress = (e) => {
    if (!e.lengthComputable) return;
    fill.style.width = Math.max(4, Math.round((e.loaded / e.total) * 92)) + '%';
  };
  xhr.onload = () => {
    bar.hidden = true;
    btn.disabled = false;
    fill.style.width = '0';
    let data = {};
    try { data = JSON.parse(xhr.responseText || '{}'); } catch { /* ignore */ }
    if (xhr.status >= 200 && xhr.status < 300) {
      renderResult(data);
      pickedFile = null;
      $('#file').value = '';
      $('#drop-title').textContent = 'اختار ملف أو اسحبه هنا';
      $('#drop-sub').textContent = 'فيديو، صورة، PDF، نص، HTML، أو أي ملف تاني';
      $('#title').value = '';
      $('#upload-btn').disabled = true;
      items = [];
    } else {
      const e = data.error || {};
      const reason = UPLOAD_ERRORS[e.code] || e.message || data.message || 'الرفع فشل.';
      if (e.code === 'youtube_channel_missing') {
        showChannelHelp(err, reason);
      } else {
        err.textContent = reason;
        err.hidden = false;
      }
    }
  };
  xhr.onerror = () => {
    bar.hidden = true;
    btn.disabled = false;
    err.textContent = 'مش قادر أوصل للسيرفر.';
    err.hidden = false;
  };
  xhr.send(form);
}

const LINK_LABELS = {
  embedUrl: 'كود تضمين',
  playerUrl: 'رابط المشغل',
  libraryUrl: 'رابط المكتبة',
  downloadUrl: 'تحميل',
  viewUrl: 'فتح',
};

function renderResult(data) {
  const card = $('#result-card');
  const box = $('#result-links');
  const rows = [];

  if (data.embed) {
    rows.push(`<div class="link-row"><span class="lbl">كود تضمين</span><input readonly value="${data.embed.replace(/"/g, '&quot;')}"><button data-copy="${data.embed.replace(/"/g, '&quot;')}">نسخ</button></div>`);
  }
  for (const key of ['playerUrl', 'libraryUrl', 'viewUrl', 'downloadUrl']) {
    if (!data[key]) continue;
    rows.push(`<div class="link-row"><span class="lbl">${LINK_LABELS[key]}</span><input readonly value="${data[key]}"><button data-copy="${data[key]}">نسخ</button></div>`);
  }
  if (!rows.length) rows.push('<p class="fine">تم الرفع.</p>');

  box.innerHTML = rows.join('');
  box.querySelectorAll('[data-copy]').forEach((b) => (b.onclick = () => copy(b.dataset.copy)));
  card.hidden = false;
  card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* ---------------- library ---------------- */

const FOLDERS = [
  ['all', 'الكل'],
  ['video', 'فيديوهات'],
  ['image', 'صور'],
  ['pdf', 'PDF'],
  ['text', 'نصوص'],
  ['html', 'HTML'],
  ['archive', 'أرشيف'],
  ['other', 'أخرى'],
];

async function loadLibrary() {
  loadStorage();
  const box = $('#library-grid');
  const empty = $('#library-empty');
  box.innerHTML = '<p class="empty">بنجهز…</p>';
  try {
    const data = await api('/v1/items?limit=60');
    items = data.items || [];
  } catch (e) {
    box.innerHTML = `<p class="empty">${e.message}</p>`;
    return;
  }
  await loadPlayers();
  renderFolders();
  renderItems();
}

function renderFolders() {
  const counts = {};
  items.forEach((it) => {
    const c = it.category || it.kind;
    counts[c] = (counts[c] || 0) + 1;
  });
  counts.all = items.length;
  $('#folders').innerHTML = FOLDERS.filter(([key]) => key === 'all' || counts[key])
    .map(([key, label]) => `<button class="folder ${libraryFilter === key ? 'on' : ''}" data-folder="${key}">${label} <em>${counts[key] || 0}</em></button>`)
    .join('');
  $$('#folders .folder').forEach((b) => {
    b.onclick = () => { libraryFilter = b.dataset.folder; renderFolders(); renderItems(); };
  });
}

function renderItems() {
  const box = $('#library-grid');
  const empty = $('#library-empty');
  const list = libraryFilter === 'all' ? items : items.filter((i) => (i.category || i.kind) === libraryFilter);
  if (!list.length) {
    box.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  box.innerHTML = list.map((it) => {
    const cat = it.category || it.kind;
    const urls = it.urls || {};
    const thumb = it.meta?.thumbnail
      ? `<img src="${it.meta.thumbnail}" alt="" loading="lazy">`
      : cat === 'image' && urls.view
        ? `<img src="${urls.view}" alt="" loading="lazy">`
        : { video: '▶', image: '🖼', pdf: '📄', text: '📝', html: '🌐', archive: '🗜', other: '📦' }[cat] || '📦';

    const acts = [];
    if (cat === 'video') {
      if (urls.player) {
        const tok = String(urls.player).split('/p/')[1] || '';
        const opts = (PLAYERS.length ? PLAYERS : [{ code: 'native', name: 'المشغل الافتراضي' }])
          .map((pl) => `<option value="${pl.code}"${pl.code === playerChoice ? ' selected' : ''}>${pl.name}</option>`)
          .join('');
        acts.push(`<select class="psel" data-tok="${tok}">${opts}</select>`);
        acts.push(`<a href="/watch?t=${tok}&p=${playerChoice}" target="_blank" rel="noopener">تشغيل</a>`);
      }
      if (urls.download) acts.push(`<a href="${urls.download}">تحميل</a>`);
      if (urls.embed) acts.push(`<button data-embed="${urls.embed}">تضمين</button>`);
    } else {
      const openUrl = window.CoreFile ? CoreFile.url(it) : (urls.view ? `/view?t=${String(urls.view).split('/v/')[1] || ''}` : '');
      if (openUrl) {
        acts.push(`<a href="${openUrl}" target="_blank" rel="noopener">${window.CoreFile ? CoreFile.label(it) : 'فتح'}</a>`);
      }
      if (urls.download) acts.push(`<a href="${urls.download}">تحميل</a>`);
    }
    acts.push(`<button data-del="${it.id}">حذف</button>`);

    return `<article class="item">
      <div class="item-thumb">${thumb}</div>
      <div class="item-body">
        <div class="item-title" title="${(it.title || '').replace(/"/g, '&quot;')}">${it.title || 'بدون عنوان'}</div>
        <div class="item-meta"><span>${fmtDate(it.createdAt)}</span><span>${fmtSize(it.size)}</span></div>
        <div class="item-acts">${acts.join('')}</div>
      </div>
    </article>`;
  }).join('');

  box.querySelectorAll('.psel').forEach((sel) => {
    sel.onchange = () => {
      playerChoice = sel.value;
      const tok = sel.dataset.tok;
      const a = box.querySelector(`[data-play="${tok}"]`);
      if (a) a.href = a.href.split('?')[0] + '?p=' + encodeURIComponent(playerChoice);
      box.querySelectorAll('.psel').forEach((o) => { if (o !== sel) o.value = playerChoice; });
    };
  });
  box.querySelectorAll('[data-embed]').forEach((b) => (b.onclick = () => copy(b.dataset.embed)));
  box.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => removeItem(b.dataset.del)));
}

async function removeItem(id) {
  if (!confirm('تحذف العنصر ده من المكتبة ومن Google كمان؟')) return;
  try {
    await api('/v1/items/' + encodeURIComponent(id), { method: 'DELETE' });
    items = items.filter((i) => i.id !== id);
    renderFolders();
    renderItems();
    toast('اتحذف');
  } catch (e) { toast(e.message); }
}

/* ---------------- account ---------------- */

function loadAccount() {
  if (!user) return;
  if (window.account) return window.account.menu();
  const rows = [
    ['الاسم', user.name || '—'],
    ['اسم المستخدم', user.username ? '@' + user.username : '—'],
    ['البريد', user.email || '—'],
    ['نوعك', { developer: 'مبرمج', student: 'طالب', teacher: 'مدرس' }[user.role] || '—'],
    ['الاستخدام', user.scopeMode === 'videos' ? 'فيديوهات بس' : user.scopeMode === 'all' ? 'فيديوهات وملفات' : '—'],
  ];
  $('#account-card').innerHTML = `<h2>بياناتك</h2><div class="list">${rows
    .map(([k, v]) => `<div class="list-row"><span class="s">${k}</span><span class="k">${v}</span></div>`)
    .join('')}</div>`;

  const conns = [];
  if (user.scopeMode !== 'videos') {
    conns.push({
      name: 'Google Drive و Sheets',
      on: user.googleDriveConnected,
      action: 'drive',
    });
  }
  conns.push({ name: 'YouTube', on: user.googleYoutubeConnected, action: 'youtube' });

  $('#connections').innerHTML = conns.map((c) => `<div class="list-row">
    <div><div class="k">${c.name}</div><div class="s">${c.on ? user.googleEmail || 'متصل' : 'مش متصل'}</div></div>
    <div class="acts">
      ${c.on ? '<span class="badge ok">متصل</span>' : `<button data-connect="${c.action}">ربط</button>`}
    </div>
  </div>`).join('');

  $$('#connections [data-connect]').forEach((b) => {
    b.onclick = async () => {
      try {
        const { ticket } = await api('/v1/google/ticket', { method: 'POST' });
        const step = b.dataset.connect === 'youtube' ? '&step=youtube' : '&step=drive';
        location.href = `${API}/v1/google/connect?t=${encodeURIComponent(ticket)}${step}`;
      } catch (e) { toast(e.message); }
    };
  });
}

/* ---------------- wiring ---------------- */


/* ---------------- home, recent pages and search ---------------- */

const PAGE_TITLES = {
  home: 'الرئيسية', library: 'المكتب', recent: 'آخر الصفحات',
  apps: 'كل المشاريع', upload: 'رفع جديد', account: 'الحساب',
};
const PAGE_ICONS = { home: '⌂', library: '▤', recent: '◷', apps: '◈', upload: '↑', account: '◍' };
const RECENT_KEY = 'cs.recent.v1';

function readRecent() {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; }
}

function rememberPage(name) {
  if (!PAGE_TITLES[name]) return;
  const list = readRecent().filter((r) => !(r.kind === 'page' && r.id === name));
  list.unshift({ kind: 'page', id: name, title: PAGE_TITLES[name], at: Date.now() });
  localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 30)));
}

function rememberFile(item) {
  if (!item?.id) return;
  const list = readRecent().filter((r) => !(r.kind === 'file' && r.id === item.id));
  list.unshift({
    kind: 'file', id: item.id, title: item.name || item.title || 'ملف',
    url: item.url || item.playerUrl || item.viewUrl || '', at: Date.now(),
  });
  localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 30)));
}

function timeAgo(ts) {
  const diff = Math.max(0, Date.now() - Number(ts || 0));
  const m = Math.round(diff / 60000);
  if (m < 1) return 'الآن';
  if (m < 60) return `قبل ${m} دقيقة`;
  const h = Math.round(m / 60);
  if (h < 24) return `قبل ${h} ساعة`;
  const d = Math.round(h / 24);
  return d === 1 ? 'امبارح' : `قبل ${d} يوم`;
}

function renderRecentFold() {
  const box = document.getElementById('recent-fold');
  if (!box) return;
  const list = readRecent().slice(0, 5);
  if (!list.length) { box.innerHTML = '<div class="fold-empty">لسه مفيش زيارات</div>'; return; }
  const ico = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/></svg>';
  box.innerHTML = list.map((r) => `<div class="fold-row"><button data-fr-kind="${r.kind}" data-fr-id="${r.id}" data-fr-url="${r.url || ''}">${ico}<span>${r.title}</span></button></div>`).join('');
  box.querySelectorAll('[data-fr-kind]').forEach((b) => {
    b.onclick = () => {
      if (b.dataset.frKind === 'page') { const v = b.dataset.frId; show(v); if (v === 'desktop' && window.desktop) window.desktop.enter(); if (v === 'library') loadLibrary(); if (v === 'apps') { loadUsage(); if (window.projects) window.projects.load(); } if (v === 'account') loadAccount(); if (v === 'home') renderHome(); }
      else if (b.dataset.frUrl) window.open(b.dataset.frUrl, '_blank', 'noopener');
    };
  });
}

function wireShell() {
  const fold = document.getElementById('fold-recent');
  const body = document.getElementById('fold-recent-body');
  if (fold && body) fold.onclick = () => { fold.classList.toggle('open'); body.classList.toggle('open'); renderRecentFold(); };
  const gear = document.getElementById('gear-btn');
  const pop = document.getElementById('gear-pop');
  if (gear && pop) {
    gear.onclick = (e) => { e.stopPropagation(); pop.classList.toggle('open'); };
    document.addEventListener('click', (e) => { if (!pop.contains(e.target) && e.target !== gear) pop.classList.remove('open'); });
    pop.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => pop.classList.remove('open')));
  }
  const focusSearch = () => {
    goView('search');
    const q = document.getElementById('search-page-q');
    if (q) { q.value = ''; q.focus(); }
  };
  ['side-search', 'side-search2'].forEach((id) => { const el = document.getElementById(id); if (el) el.onclick = focusSearch; });
  const spq = document.getElementById('search-page-q');
  if (spq) {
    let t = null;
    spq.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => runSearch(spq.value), 200); });
  }
  const sclose = document.getElementById('search-close');
  if (sclose) sclose.onclick = () => goView('home');
  const col = document.getElementById('side-collapse');
  if (col) col.onclick = () => document.body.classList.toggle('side-open');
  const send = document.getElementById('home-send');
  if (send) send.onclick = () => { const q = document.getElementById('home-q'); if (q) searchHome(q.value); };
  const pill = document.getElementById('home-pill');
  if (pill) pill.onclick = () => { show('desktop'); if (window.desktop) window.desktop.enter(); };
  const lang = document.getElementById('lang-btn');
  if (lang) lang.onclick = () => toast('العربية هي اللغة الحالية، والإنجليزية قريبًا');
}


function goView(v) {
  if (!v) return;
  show(v);
  if (v === 'home') renderHome();
  if (v === 'library') loadLibrary();
  if (v === 'desktop' && window.desktop) window.desktop.enter();
  if (v === 'recent') renderRecent();
  if (v === 'apps') { loadUsage(); if (window.projects) window.projects.load(); }
  if (v === 'keys' && window.projects) window.projects.openKeys();
  if (v === 'account') loadAccount();
  if (v === 'auth' && window.coreAuth) window.coreAuth.enter();
  renderRecentFold();
}

window.goView = goView;

async function runSearch(query) {
  const box = document.getElementById('search-page-results');
  if (!box) return;
  const q = String(query || '').trim().toLowerCase();
  if (q.length < 2) { box.innerHTML = '<p class="empty">اكتب حرفين على الأقل.</p>'; return; }
  box.innerHTML = '<p class="empty">ببحث…</p>';
  let items = [], apps = [];
  try { items = (await api('/v1/items?limit=200')).items || []; } catch {}
  try { apps = (await api('/v1/apps')).apps || []; } catch {}
  const hitItems = items.filter((i) => String(i.name || i.title || '').toLowerCase().includes(q));
  const hitApps = apps.filter((a) => String(a.name || '').toLowerCase().includes(q));
  if (!hitItems.length && !hitApps.length) { box.innerHTML = '<p class="empty">مفيش نتائج.</p>'; return; }
  const catIcon = { video: '▶', image: '🖼', pdf: '📄', text: '📝', html: '🌐', archive: '🗜', other: '📦' };
  box.innerHTML =
    (hitApps.length ? `<div class="sr-group"><h3>المشاريع</h3>${hitApps.map((a) => `
      <button class="sr-row" data-sr-app="${a.id}"><span class="t">${a.name}</span><span class="m">مشروع</span></button>`).join('')}</div>` : '') +
    (hitItems.length ? `<div class="sr-group"><h3>الملفات</h3>${hitItems.slice(0, 60).map((i) => `
      <button class="sr-row" data-sr-item="${i.id}" data-sr-url="${(i.urls || {}).view || ''}">
        <span>${catIcon[i.category || i.kind] || '📦'}</span><span class="t">${i.name || i.title || 'ملف'}</span>
        <span class="m">${fmtSize(i.size || 0)}</span></button>`).join('')}</div>` : '');
  box.querySelectorAll('[data-sr-app]').forEach((b) => (b.onclick = () => { goView('apps'); loadUsage(); if (window.projects) window.projects.load(); }));
  box.querySelectorAll('[data-sr-item]').forEach((b) => (b.onclick = () => { if (b.dataset.srUrl) window.open(b.dataset.srUrl, '_blank'); }));
}

function renderRecent() {
  const box = $('#recent-list');
  if (!box) return;
  const list = readRecent();
  if (!list.length) {
    box.innerHTML = '<p class="empty">لسه مفيش صفحات. أول ما تتنقل في التطبيق هتظهر هنا.</p>';
    return;
  }
  box.innerHTML = list.map((r) => `
    <button class="recent-row" data-recent-kind="${r.kind}" data-recent-id="${r.id}" data-recent-url="${r.url || ''}">
      <span class="rr-ic">${r.kind === 'page' ? PAGE_ICONS[r.id] || '▤' : '▢'}</span>
      <span class="rr-txt"><b>${r.title}</b><span>${r.kind === 'page' ? 'صفحة' : 'ملف'}</span></span>
      <span class="rr-time">${timeAgo(r.at)}</span>
    </button>`).join('');
  box.querySelectorAll('[data-recent-kind]').forEach((b) => {
    b.onclick = () => {
      if (b.dataset.recentKind === 'page') {
        const v = b.dataset.recentId;
        show(v);
        if (v === 'library') loadLibrary();
      if (v === 'desktop' && window.desktop) window.desktop.enter();
        if (v === 'apps') { loadUsage(); if (window.projects) window.projects.load(); }
        if (v === 'account') loadAccount();
      } else if (b.dataset.recentUrl) {
        window.open(b.dataset.recentUrl, '_blank', 'noopener');
      }
    };
  });
}

async function renderHome() {
  try {
    if (!user) return;
    renderUser();
  
    const track = document.getElementById('car-track');
    if (track) {
      let apps = [];
      try { apps = (await api('/v1/apps')).apps || []; } catch { apps = []; }
      const list = apps.slice(0, 9);
      track.innerHTML = list.map((a) => `
        <div class="pcard" data-open-project="${a.id}">
          <div class="pm">${(a.scopes || ['read']).length} صلاحية</div>
          <div class="pn">${a.name}</div>
          <div class="pd">${fmtDate(a.createdAt)}</div>
        </div>`).join('') + `
        <div class="pcard new" data-new="1"><b style="font-size:24px;line-height:1">＋</b><span class="pm">مشروع جديد</span></div>`;
      const cards = Array.from(track.children);
      let idx = 0;
      const paint = () => {
        const n = cards.length;
        cards.forEach((c, k) => {
          let d = k - idx;
          if (d > n / 2) d -= n;
          if (d < -n / 2) d += n;
          c.className = 'pcard' + (c.dataset.new ? ' new' : '') + (Math.abs(d) <= 1 ? ' pos' + d : ' pos2');
        });
        const dots = document.getElementById('car-dots');
        if (dots) dots.innerHTML = cards.map((_, k) => `<i class="${k === idx ? 'on' : ''}"></i>`).join('');
      };
      if (!document.getElementById('car-dots')) {
        const d = document.createElement('div'); d.className = 'car-dots'; d.id = 'car-dots';
        track.parentElement.after(d);
      }
      paint();
      const step = (dir) => { idx = (idx + dir + cards.length) % cards.length; paint(); };
      let sx = 0, drag = false;
      track.parentElement.onpointerdown = (e) => { drag = true; sx = e.clientX; };
      track.parentElement.onpointerup = (e) => {
        if (!drag) return; drag = false;
        const dx = e.clientX - sx;
        if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
      };
      cards.forEach((c, k) => {
        c.onclick = () => {
          if (k !== idx) { idx = k; paint(); return; }
          if (c.dataset.new) { goView('apps'); if (window.projects) window.projects.openNew(); return; }
          if (window.projects) window.projects.open(c.dataset.openProject);
        };
      });
      const nc = document.getElementById('nav-count'); if (nc) nc.textContent = apps.length;
    }
  
    const chart = document.getElementById('home-chart');
    if (chart) {
      try {
        const d = await api('/v1/usage');
        const rows = [
          ['رفع / تعديل', d.totals.uploads || 0],
          ['قراءة', d.totals.views || 0],
          ['استعلام', d.totals.queries || 0]
        ];
        const max = Math.max(1, ...rows.map((r) => r[1]));
        const bars = rows.map(([label, val]) => `
          <div class="col"><span class="cval">${val}</span>
            <div class="cbar" style="height:${Math.max(6, Math.round((val / max) * 120))}px"></div>
            <span class="clab">${label}</span></div>`).join('');
        const st = await api('/v1/storage').catch(() => null);
        const used = (st?.library || []).reduce((n, r) => n + Number(r.bytes || 0), 0);
        const limit = st?.drive?.limit || 0;
        const pct = limit ? Math.min(100, Math.round(((st.drive.usage || used) / limit) * 100)) : 0;
        chart.innerHTML = `<div class="stat-tiles">
            <div class="stat-tile"><span>الرفع والتعديل</span><b>${rows[0][1]}</b></div>
            <div class="stat-tile"><span>القراءة</span><b>${rows[1][1]}</b></div>
            <div class="stat-tile"><span>الاستعلام</span><b>${rows[2][1]}</b></div>
          </div>
          <div class="chart">${bars}</div>
          <div class="store"><div class="srow"><span>المساحة على درايف</span><span>${fmtSize(used)}${limit ? ' من ' + fmtSize(limit) : ''}</span></div>
          <div class="strack"><i style="width:${pct}%"></i></div></div>`;
      } catch {
        chart.innerHTML = '<p class="empty">مش قادر أجيب الإحصائيات دلوقتي.</p>';
      }
    }
  } catch (e) { console.error("home", e); }
}

function searchHome(query) {
  const box = $('#home-results');
  if (!box) return;
  const q = String(query || '').trim();
  if (q.length < 1) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = '<div class="sr">بيدور…</div>';
  const pages = Object.entries(PAGE_TITLES).filter(([k, t]) => t.includes(q)).slice(0, 4);
  api('/v1/items?limit=60').then((data) => {
    const found = (data.items || []).filter((it) => String(it.name || '').toLowerCase().includes(q.toLowerCase())).slice(0, 8);
    const pageRows = pages.map(([k, t]) => `<button class="sr" data-view="${k}"><span class="rr-ic">${PAGE_ICONS[k]}</span><b>${t}</b><span class="sr-kind">صفحة</span></button>`).join('');
    const fileRows = found.map((it) => `<button class="sr" data-open-file="${it.id}"><span class="rr-ic">▢</span><b>${it.name || 'ملف'}</b><span class="sr-kind">${it.category || it.kind || 'ملف'}</span></button>`).join('');
    box.innerHTML = (pageRows + fileRows) || '<div class="sr">مفيش نتائج</div>';
    box.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => { show(b.dataset.view); if (b.dataset.view === 'library') loadLibrary(); if (b.dataset.view === 'apps') { loadUsage(); if (window.projects) window.projects.load(); } }));
    box.querySelectorAll('[data-open-file]').forEach((b) => (b.onclick = () => { show('library'); loadLibrary(); }));
  }).catch(() => { box.innerHTML = '<div class="sr">مش قادر أبحث دلوقتي</div>'; });
}

function setTheme(t) {
  document.documentElement.dataset.theme = t;
  localStorage.setItem('cs.theme', t);
  const moon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/></svg>';
  const sun = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const tt = document.getElementById('theme-toggle');
  if (tt) tt.innerHTML = t === 'dark' ? sun : moon;
}

function initTheme() {
  const saved = localStorage.getItem('cs.theme') || 'light';
  setTheme(saved);
  const toggle = () => setTheme((document.documentElement.dataset.theme || 'light') === 'dark' ? 'light' : 'dark');
  ['theme-toggle','theme-toggle-2'].forEach((id) => { const el = document.getElementById(id); if (el) el.onclick = toggle; });
  const pt = document.getElementById('pop-theme'); if (pt) pt.onclick = toggle;
  const mark = () => $$('[data-theme-set]').forEach((b) => b.classList.toggle('on', (document.documentElement.dataset.theme || 'light') === b.dataset.themeSet));
  $$('[data-theme-set]').forEach((b) => (b.onclick = () => {
    document.documentElement.dataset.theme = b.dataset.themeSet;
    localStorage.setItem('cs.theme', b.dataset.themeSet);
    mark();
  }));
  mark();
}

function wire() {
  wireShell();
  $('#start-btn').onclick = () => show('login');
  $('#nav-login').onclick = () => show('login');
  const slides = [
    { image: '/img-33778e1c5149.jpg', title: 'مساحتك الرقمية<br>بلا حدود', tag: 'CORE STREAM · 01' },
    { image: '/img-3e7fd8e72623.jpg', title: 'لحظاتك تستحق<br>أن تُشارك', tag: 'شارك بطريقتك · 02' },
    { image: '/img-84702a5d7cf5.jpg', title: 'كل ملفاتك<br>في مكان واحد', tag: 'مكتبتك · 03' }
  ];
  let slideIndex = 0;
  const setSlide = (step) => {
    slideIndex = (slideIndex + step + slides.length) % slides.length;
    const slide = slides[slideIndex];
    $('#hero-image').src = slide.image; $('#slide-title').innerHTML = slide.title; $('#slide-tag').textContent = slide.tag;
    $$('#slide-dots i').forEach((dot, i) => dot.classList.toggle('on', i === slideIndex));
    const back = slides[(slideIndex + slides.length - 1) % slides.length];
    const front = slides[(slideIndex + 1) % slides.length];
    $('.slide-back img').src = back.image; $('.slide-front img').src = front.image;
  };
  $$('[data-slide]').forEach((button) => button.onclick = () => setSlide(button.dataset.slide === 'next' ? 1 : -1));
  $('#login-btn').onclick = () => {
    location.href = `${API}/v1/auth/login?next=${encodeURIComponent('/')}`;
  };

  $$('.side-item,.nav-item,[data-view]').forEach((b) => (b.onclick = () => goView(b.dataset.view)));
  const prjNew = document.getElementById('prj-new');
  const acBack = document.getElementById('ac-back');
  if (acBack) acBack.onclick = () => window.account && window.account.menu();
  const acQ = document.getElementById('ac-q');
  if (acQ) acQ.oninput = () => {
    const q = acQ.value.trim();
    document.querySelectorAll('#ac-body .ac-card').forEach((c) => { c.hidden = !!q && !c.textContent.includes(q); });
  };
  if (prjNew) prjNew.onclick = () => { if (window.projects) window.projects.openNew(); };
  document.addEventListener('click', (e) => {
    const open = e.target.closest && e.target.closest('[data-open-project]');
    if (open && window.projects) window.projects.open(open.dataset.openProject);
  });
  if ($('#top-brand')) $('#top-brand').onclick = (e) => { e.preventDefault(); goView('home'); };
  if ($('#menu-btn')) $('#menu-btn').onclick = () => {
    document.body.classList.toggle('side-open');
    const open = document.body.classList.contains('side-open');
    if ($('#scrim')) $('#scrim').hidden = !open;
  };
  const homeFile = document.getElementById('home-file');
  const openPick = () => homeFile && homeFile.click();
  ['home-pick', 'home-attach', 'home-send'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.onclick = (e) => { e.preventDefault(); openPick(); };
  });
  if (homeFile) {
    homeFile.onchange = () => {
      const f = homeFile.files?.[0];
      if (!f) return;
      goView('upload');
      const input = document.getElementById('file');
      if (input) {
        try {
          const dt = new DataTransfer(); dt.items.add(f); input.files = dt.files;
          input.dispatchEvent(new Event('change', { bubbles: true }));
        } catch { /* ignore */ }
      }
    };
  }
  const dropZone = document.getElementById('home-drop');
  if (dropZone) {
    ['dragenter', 'dragover'].forEach((ev) => dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.add('in-drop'); }));
    ['dragleave', 'drop'].forEach((ev) => dropZone.addEventListener(ev, () => dropZone.classList.remove('in-drop')));
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      const f = e.dataTransfer?.files?.[0];
      if (!f) return;
      goView('upload');
      const input = document.getElementById('file');
      if (input) { try { const dt = new DataTransfer(); dt.items.add(f); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); } catch {} }
    });
  }
  const homeQ = $('#home-q');
  if (homeQ) {
    let timer = null;
    homeQ.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => searchHome(homeQ.value), 180); });
  }
  const topQ = $('#top-search');
  if (topQ) {
    topQ.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      goView('home');
      const q = $('#home-q');
      if (q) { q.value = topQ.value; searchHome(topQ.value); q.focus(); }
    });
  }
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const q = document.body.classList.contains('in-app') ? $('#home-q') : null;
      if (q) { goView('home'); q.focus(); }
    }
  });
  initTheme();

  if ($('#menu-btn')) $('#menu-btn').onclick = () => {
    document.body.classList.add('side-open');
    $('#scrim').hidden = false;
  };
  document.addEventListener('click', (e) => {
    if (!document.body.classList.contains('side-open')) return;
    const sb = document.getElementById('sidebar');
    const mb = document.getElementById('menu-btn');
    if (sb && sb.contains(e.target)) return;
    if (mb && mb.contains(e.target)) return;
    document.body.classList.remove('side-open');
    const sc = document.getElementById('scrim');
    if (sc) sc.hidden = true;
  });
  if ($('#scrim')) $('#scrim').onclick = () => {
    document.body.classList.remove('side-open');
    $('#scrim').hidden = true;
  };

  if ($('#app-create')) $('#app-create').onclick = createApp;

  if ($('#logout-btn')) $('#logout-btn').onclick = async () => {
    try { await api('/v1/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    setToken('');
    user = null;
    show('welcome');
  };

  // PWA install
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    $('#install-btn').hidden = false;
  });
  if ($('#install-btn')) $('#install-btn').onclick = async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    $('#install-btn').hidden = true;
  };

  setupUpload();
}

// The shell is cached by a tiny service worker so the app can be installed.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

try { wire(); } catch (e) { console.error('wire', e); }
boot();


async function loadUsage() {
  const box = $('#usage-box');
  if (!box) return;
  try {
    const d = await api('/v1/usage');
    const rows = [['uploads', 'رفع'], ['views', 'عرض'], ['queries', 'استعلام']];
    const bar = (k, label) => {
      const used = d.totals[k] || 0;
      const max = d.limits[k] || 500;
      const pct = Math.min(100, Math.round((used / max) * 100));
      return `<div class="use-row"><span>${label}</span><b>${used} / ${max}</b>
        <div class="store-bar"><i style="width:${pct}%"></i></div></div>`;
    };
    const perApp = (d.apps || []).filter((a) => a.appId).map((a) =>
      `<div class="use-app"><span>${a.name}</span><span class="s">${a.uploads} رفع · ${a.views} عرض · ${a.queries} استعلام</span></div>`).join('');
    box.innerHTML = `<div class="store"><div class="store-top"><span>استهلاك ${d.month}</span>
        <span>${d.over.length ? 'تعديت الحد، الحساب شغال عادي' : 'داخل الحدود'}</span></div>
      ${rows.map(([k, l]) => bar(k, l)).join('')}
      ${perApp ? `<div class="use-list">${perApp}</div>` : ''}
    </div>`;
  } catch (e) { box.innerHTML = ''; }
}

async function loadStorage() {
  try {
    const d = await api('/v1/storage');
    const used = (d.library || []).reduce((n, r) => n + Number(r.bytes || 0), 0);
    const limit = d.drive?.limit || 0;
    $('#store-used').textContent = `المستخدم في Core Stream: ${fmtSize(used)}`;
    $('#store-left').textContent = limit
      ? `من ${fmtSize(limit)} على درايف · باقي ${fmtSize(Math.max(0, limit - (d.drive.usage || 0)))}`
      : 'مساحة درايف الكاملة غير متاحة من الصلاحية الحالية';
    const pct = limit ? Math.min(100, Math.round(((d.drive.usage || used) / limit) * 100)) : 0;
    $('#store-fill').style.width = pct + '%';
  } catch (e) { /* quiet */ }
}

// A dead end that explains itself: the account has no channel yet, so here is
// exactly where the channel gets made.
function showChannelHelp(box, reason) {
  box.hidden = false;
  box.innerHTML = `
    <div style="border:1px solid #3a2a2a;background:#1a1013;border-radius:14px;padding:16px">
      <b style="display:block;font-size:15px;margin-bottom:6px">فشل رفع الفيديو: مفيش قناة يوتيوب على الحساب</b>
      <p style="margin:0 0 12px;color:#c9c9d6;font-size:13.5px;line-height:1.8">${reason}</p>
      <ol style="margin:0 0 14px;padding-inline-start:20px;color:#dcdce8;font-size:13.5px;line-height:2">
        <li>افتح يوتيوب من نفس حساب جوجل اللي ربطته.</li>
        <li>اضغط على صورة حسابك فوق، واختار «إنشاء قناة».</li>
        <li>اكتب اسم القناة ووافق على الشروط.</li>
        <li>ارجع هنا واضغط «حاول تاني».</li>
      </ol>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn primary" href="https://www.youtube.com/create_channel" target="_blank" rel="noopener">إنشاء قناة يوتيوب</a>
        <a class="btn ghost" href="/youtube-channel">الخطوات بالتفصيل</a>
        <button class="btn ghost" id="retry-upload">حاول تاني</button>
      </div>
    </div>`;
  const retry = box.querySelector('#retry-upload');
  if (retry) retry.onclick = () => { box.hidden = true; box.innerHTML = ''; };
}
