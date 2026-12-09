// Core Stream — سطح المكتب: مجلدات حقيقية لكل نوع ملف، ومجلد لكل مشروع.
(function () {
  const CATS = [
    ['video', 'فيديوهات', '▶', 'كل الفيديوهات'],
    ['image', 'صور', '🖼', 'صور بمعاينة'],
    ['pdf', 'PDF', '📄', 'مستندات PDF'],
    ['text', 'نصوص', '📝', 'ملفات نصية'],
    ['html', 'HTML', '🌐', 'صفحات HTML'],
    ['archive', 'أرشيف', '🗜', 'ملفات مضغوطة'],
    ['audio', 'صوت', '🎵', 'ملفات صوتية'],
    ['doc', 'مستندات', '📃', 'Word وملفات مكتبية'],
    ['sheet', 'جداول', '📊', 'Excel وCSV'],
    ['slide', 'عروض', '📽', 'عروض تقديمية'],
    ['code', 'كود', '⌨', 'ملفات برمجية'],
    ['font', 'خطوط', '🔤', 'ملفات خطوط'],
    ['design', 'تصاميم', '🎨', 'ملفات تصميم'],
    ['data', 'بيانات', '🗃', 'JSON وXML'],
    ['other', 'أخرى', '📦', 'أي ملف تاني'],
  ];
  const LABEL = Object.fromEntries(CATS.map((c) => [c[0], c[1]]));

  let items = [];
  let projects = [];
  let state = { view: 'root', cat: null, proj: null };
  let query = '';
  let expanded = false;
  let layout = localStorage.getItem('cs.dk.layout') || 'grid';

  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cat = (it) => {
    const c = it.category || it.kind || 'other';
    return LABEL[c] ? c : 'other';
  };
  const projOf = (it) => it.appId || it.app_id || it.projectId || it.meta?.appId || 'personal';
  const icon = (k) => (CATS.find((c) => c[0] === k) || ['', '', '📦'])[2];

  function fmtSize(b) {
    const n = Number(b || 0);
    if (!n) return '—';
    const u = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let v = n;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return `${v.toFixed(v >= 10 || i === 0 ? 0 : 1)} ${u[i]}`;
  }
  function fmtDate(t) {
    if (!t) return '';
    const d = new Date(Number(t) < 1e12 ? Number(t) * 1000 : Number(t));
    return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
  }

  function inScope(list) {
    let out = list;
    if (state.proj) out = out.filter((i) => projOf(i) === state.proj);
    if (state.cat) out = out.filter((i) => cat(i) === state.cat);
    return out;
  }

  const BADGE = {
    video: '<path d="M44 38l22 12-22 12z" fill="#fff"/>',
    image: '<circle cx="44" cy="40" r="5" fill="#fff"/><path d="M34 66l12-14 8 9 6-7 10 12z" fill="#fff"/>',
    pdf: '<text x="55" y="58" font-size="17" font-weight="800" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif">PDF</text>',
    text: '<rect x="38" y="36" width="34" height="4" rx="2" fill="#fff"/><rect x="38" y="46" width="34" height="4" rx="2" fill="#fff"/><rect x="38" y="56" width="24" height="4" rx="2" fill="#fff"/>',
    html: '<text x="55" y="57" font-size="19" font-weight="800" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif">&lt;/&gt;</text>',
    archive: '<rect x="46" y="34" width="18" height="34" rx="3" fill="#fff"/><rect x="51" y="38" width="8" height="4" fill="#9aa0a6"/><rect x="51" y="46" width="8" height="4" fill="#9aa0a6"/>',
    audio: '<path d="M60 36v24a7 7 0 1 1-4-6V42l-14 4v18a7 7 0 1 1-4-6V42z" fill="#fff"/>',
    doc: '<text x="55" y="59" font-size="22" font-weight="800" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif">W</text>',
    sheet: '<text x="55" y="59" font-size="22" font-weight="800" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif">X</text>',
    slide: '<text x="55" y="59" font-size="22" font-weight="800" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif">P</text>',
    code: '<text x="55" y="58" font-size="17" font-weight="800" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif">{ }</text>',
    font: '<text x="55" y="60" font-size="24" font-weight="800" text-anchor="middle" fill="#fff" font-family="Georgia,serif">Aa</text>',
    design: '<path d="M44 66c-6 0-8-4-6-8 3-5 4-8 10-12 6-4 14-4 18 0s2 10-4 12c-4 1-5 4-5 6s-5 4-13 2z" fill="#fff"/>',
    data: '<ellipse cx="55" cy="40" rx="14" ry="5" fill="#fff"/><path d="M41 40v22c0 3 6 6 14 6s14-3 14-6V40c0 3-6 6-14 6s-14-3-14-6z" fill="#fff"/>',
    other: '<path d="M42 36h20l8 8v24H42z" fill="#fff"/>',
  };
  const BADGE_COLOR = {
    video: '#e5484d', image: '#2e9bf0', pdf: '#e5484d', text: '#6b7280', html: '#f08c2e', archive: '#8b5cf6',
    audio: '#14b8a6', doc: '#2b6cd9', sheet: '#1f9d55', slide: '#e0662c', code: '#475569', font: '#7c3aed',
    design: '#ec4899', data: '#0ea5a4', other: '#94a3b8',
  };

  function folderSvg(key, project) {
    const color = project ? '#4f9cf5' : (BADGE_COLOR[key] || '#94a3b8');
    const badge = project ? '' : (BADGE[key] || BADGE.other);
    // الورقة طالعة فوق الغطاء الأمامي بحيث الأيقونة تبان زي صورة Windows
    return `<svg class="fsvg" viewBox="0 0 110 92" aria-hidden="true">
      <path d="M6 14a8 8 0 0 1 8-8h26c3 0 5 1 7 3l5 6h44a8 8 0 0 1 8 8v54a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8z" fill="#f2b01e"/>
      <rect x="20" y="10" width="70" height="56" rx="5" fill="${project ? '#ffffff' : color}"/>
      ${project ? '<rect x="30" y="22" width="50" height="5" rx="2.5" fill="#cbd5e1"/><rect x="30" y="33" width="50" height="5" rx="2.5" fill="#cbd5e1"/><rect x="30" y="44" width="32" height="5" rx="2.5" fill="#cbd5e1"/>' : `<g transform="translate(0,-4)">${badge}</g>`}
      <path d="M6 44a8 8 0 0 1 8-8h82a8 8 0 0 1 8 8v36a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8z" fill="#ffd34d"/>
      <path d="M6 44a8 8 0 0 1 8-8h82a8 8 0 0 1 8 8v3H6z" fill="#fff" opacity=".3"/>
    </svg>`;
  }

  function folderCard(key, count, label) {
    return `<button class="dk-folder" data-cat="${key}" title="${esc(label)}">
      ${folderSvg(key, false)}
      <span class="nm">${esc(label)}</span>
      ${count ? `<span class="count">${count}</span>` : ''}
    </button>`;
  }

  function projectFolder(p) {
    const n = items.filter((i) => projOf(i) === p.id).length;
    return `<button class="dk-folder proj" data-proj="${esc(p.id)}" title="${esc(p.name)}">
      ${folderSvg('', true)}
      <span class="nm">${esc(p.name)}</span>
      ${n ? `<span class="count">${n}</span>` : ''}
    </button>`;
  }

  function fileRow(it) {
    const k = cat(it);
    const urls = it.urls || {};
    const tok = urls.view ? String(urls.view).split('/v/')[1] || '' : '';
    const thumb = it.meta?.thumbnail
      ? `<img src="${esc(it.meta.thumbnail)}" alt="" loading="lazy">`
      : (k === 'image' && urls.view ? `<img src="${esc(urls.view)}" alt="" loading="lazy">` : icon(k));
    const openHref = (window.CoreFile ? CoreFile.url(it) : (tok ? `/view?t=${encodeURIComponent(tok)}` : '')) || urls.download || '';
    const dl = urls.download || '';
    return `<article class="dk-file ${layout}" data-id="${esc(it.id)}">
      <a class="thumb" href="${esc(openHref)}" target="_blank" rel="noopener">${thumb}</a>
      <div class="meta">
        <b title="${esc(it.name || it.title)}">${esc(it.name || it.title || 'ملف')}</b>
        <span>${fmtSize(it.size)} · ${fmtDate(it.createdAt)}</span>
      </div>
      <button class="dots" data-menu="${esc(it.id)}" aria-label="خيارات">⋯</button>
      <div class="menu" data-menu-for="${esc(it.id)}" hidden>
        <a href="${esc(openHref)}" target="_blank" rel="noopener">${esc(window.CoreFile ? CoreFile.label(it) : 'فتح')}</a>
        ${dl ? `<a href="${esc(dl)}" target="_blank" rel="noopener">تحميل</a>` : ''}
        <button data-copy="${esc(openHref)}">نسخ الرابط</button>
      </div>
    </article>`;
  }

  function renderBar() {
    const layBtn = document.getElementById('dk-layout');
    if (layBtn) layBtn.textContent = layout === 'grid' ? 'عرض قائمة' : 'عرض شبكي';
    const upBtn = document.getElementById('dk-upload');
    if (upBtn) upBtn.hidden = !state.proj;
    const back = $('#dk-back');
    if (back) back.hidden = state.view === 'root';
    const title = $('#dk-title');
    const sub = $('#dk-sub');
    const crumbs = $('#dk-crumbs');
    let t = 'المكتب';
    let s = `${items.length} ملف في ${CATS.length} مجلد`;
    let trail = '<span>المكتب</span>';
    if (state.view === 'system') {
      t = 'مجلد النظام';
      s = 'كل المجلدات ومجلدات المشاريع';
      trail = '<span>المكتب</span><i>/</i><b>النظام</b>';
    }
    if (state.proj) {
      const p = projects.find((x) => x.id === state.proj);
      const pn = p ? p.name : 'مشروع';
      t = state.cat ? `${LABEL[state.cat]} — ${pn}` : pn;
      trail = `<span>المكتب</span><i>/</i><b>${esc(pn)}</b>${state.cat ? `<i>/</i><b>${esc(LABEL[state.cat])}</b>` : ''}`;
      s = `${inScope(items).length} ملف`;
    } else if (state.cat) {
      t = LABEL[state.cat];
      trail = `<span>المكتب</span><i>/</i><b>${esc(LABEL[state.cat])}</b>`;
      s = `${inScope(items).length} ملف`;
    }
    if (title) title.textContent = t;
    if (sub) sub.textContent = s;
    if (crumbs) crumbs.innerHTML = trail;
  }

  function render() {
    renderBar();
    const grid = $('#dk-grid');
    const sys = $('#dk-system');
    const q = query.trim().toLowerCase();

    if (q) {
      const list = items.filter((i) => String(i.name || i.title || '').toLowerCase().includes(q));
      grid.className = 'dk-grid files ' + layout;
      grid.innerHTML = list.length ? list.map(fileRow).join('') : '<p class="dk-empty">مفيش نتائج بالاسم ده.</p>';
      if (sys) sys.hidden = true;
      bindFiles();
      return;
    }

    // جذر المكتب: مجلدات الأنواع + مجلدات المشاريع + أحدث المرفوعات
    if (state.view === 'root') {
      const counts = {};
      items.forEach((i) => { counts[cat(i)] = (counts[cat(i)] || 0) + 1; });
      const shown = expanded ? CATS : CATS.slice(0, 5);
      const rest = CATS.slice(5);
      const restCount = rest.reduce((a, c) => a + (counts[c[0]] || 0), 0);
      grid.className = 'dk-grid';
      grid.innerHTML =
        shown.map((c) => folderCard(c[0], counts[c[0]] || 0, c[1], c[3])).join('') +
        (expanded ? '' : `<button class="dk-folder stack" id="dk-more" title="باقي المجلدات">${folderSvg('other', false)}<span class="nm">باقي المجلدات</span><span class="count">${rest.length}</span></button>`) +
        projects.map(projectFolder).join('') +
        `<div class="dk-latest"><h3>أحدث المرفوعات</h3><div class="dk-latest-row ${layout}">${items.slice(0, 6).map(fileRow).join('') || '<p class="dk-empty">لسه مفيش ملفات.</p>'}</div></div>`;
      if (sys) sys.hidden = false;
      bindFiles();
      const more = document.getElementById('dk-more');
      if (more) more.onclick = () => { expanded = true; render(); };
      return;
    }

    // مجلد النظام: كل مجلدات الأنواع + كل مجلدات المشاريع
    if (state.view === 'system') {
      const counts = {};
      items.forEach((i) => { counts[cat(i)] = (counts[cat(i)] || 0) + 1; });
      grid.className = 'dk-grid';
      grid.innerHTML = CATS.map((c) => folderCard(c[0], counts[c[0]] || 0, c[1], c[3])).join('') + projects.map(projectFolder).join('');
      if (sys) sys.hidden = true;
      return;
    }

    // جوّه مجلد نوع: مجلدات المشاريع اللي فيها ملفات من النوع ده + ملفات مش مرتبطة بمشروع
    if (state.view === 'cat') {
      const list = inScope(items);
      const groups = {};
      list.forEach((i) => { const p = projOf(i); groups[p] = (groups[p] || 0) + 1; });
      const projFolders = Object.keys(groups).filter((p) => p !== 'personal').map((p) => {
        const meta = projects.find((x) => x.id === p);
        return `<button class="dk-folder proj" data-proj="${esc(p)}" data-in-cat="1"><span class="tab"></span><span class="ico">📁</span><span class="nm">${esc(meta ? meta.name : 'مشروع')}<span class="count">${groups[p]}</span></span><span class="sub">${esc(LABEL[state.cat])} المشروع</span></button>`;
      }).join('');
      const loose = list.filter((i) => projOf(i) === 'personal');
      grid.className = 'dk-grid';
      grid.innerHTML = projFolders + `<div class="dk-latest"><h3>ملفات ${esc(LABEL[state.cat])}</h3><div class="dk-latest-row ${layout}">${loose.length ? loose.map(fileRow).join('') : '<p class="dk-empty">مفيش ملفات هنا.</p>'}</div></div>`;
      if (sys) sys.hidden = true;
      bindFiles();
      return;
    }

    // جوّه مشروع: مجلدات الأنواع بتاعته
    if (state.view === 'proj') {
      const counts = {};
      items.filter((i) => projOf(i) === state.proj).forEach((i) => { counts[cat(i)] = (counts[cat(i)] || 0) + 1; });
      grid.className = 'dk-grid';
      grid.innerHTML = CATS.map((c) => folderCard(c[0], counts[c[0]] || 0, c[1], c[3])).join('');
      if (sys) sys.hidden = true;
      return;
    }

    // جوّه نوع داخل مشروع: الملفات
    const list = inScope(items);
    grid.className = 'dk-grid files ' + layout;
    grid.innerHTML = list.length ? list.map(fileRow).join('') : '<p class="dk-empty">المجلد فاضي.</p>';
    if (sys) sys.hidden = true;
    bindFiles();
  }

  function bindFiles() {
    document.querySelectorAll('[data-menu]').forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        const id = b.dataset.menu;
        document.querySelectorAll('[data-menu-for]').forEach((m) => { if (m.dataset.menuFor !== id) m.hidden = true; });
        const m = document.querySelector(`[data-menu-for="${id}"]`);
        if (m) m.hidden = !m.hidden;
      };
    });
    document.querySelectorAll('[data-copy]').forEach((b) => {
      b.onclick = async () => {
        try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'تم النسخ'; } catch { b.textContent = 'تعذر النسخ'; }
      };
    });
  }

  async function load() {
    try {
      const [a, b] = await Promise.all([
        window.csApi('/v1/items?limit=300').catch(() => ({ items: [] })),
        window.csApi('/v1/apps').catch(() => ({ apps: [] })),
      ]);
      items = (a.items || []).sort((x, y) => Number(y.createdAt || 0) - Number(x.createdAt || 0));
      projects = b.apps || [];
    } catch { items = []; projects = []; }
  }

  function wire() {
    const back = $('#dk-back');
    if (back) back.onclick = () => {
      if (state.cat && state.proj) { state = { view: 'proj', cat: null, proj: state.proj }; }
      else if (state.cat) { state = { view: 'root', cat: null, proj: null }; }
      else if (state.proj) { state = { view: 'root', cat: null, proj: null }; }
      else { state = { view: 'root', cat: null, proj: null }; }
      render();
    };
    const sys = $('#dk-system');
    if (sys) sys.onclick = () => { state = { view: 'system', cat: null, proj: null }; render(); };
    const q = $('#dk-search');
    if (q) q.oninput = () => { query = q.value; render(); };
    const grid = $('#dk-grid');
    if (grid) grid.addEventListener('click', (e) => {
      const f = e.target.closest('[data-cat]');
      if (f) {
        const c = f.dataset.cat;
        if (state.view === 'proj') state = { view: 'projcat', cat: c, proj: state.proj };
        else state = { view: 'cat', cat: c, proj: null };
        render();
        return;
      }
      const p = e.target.closest('[data-proj]');
      if (p) {
        const id = p.dataset.proj;
        if (p.dataset.inCat && state.cat) state = { view: 'projcat', cat: state.cat, proj: id };
        else state = { view: 'proj', cat: null, proj: id };
        render();
      }
    });
    const upBtn = document.getElementById('dk-upload');
    const upFile = document.getElementById('dk-upload-file');
    if (upBtn && upFile) {
      upBtn.onclick = () => upFile.click();
      upFile.onchange = async () => {
        const files = Array.from(upFile.files || []);
        if (!files.length) return;
        for (const f of files) {
          const body = new FormData();
          body.append('file', f);
          body.append('title', f.name);
          if (state.proj) body.append('app', state.proj);
          try {
            await window.csApi('/v1/upload', { method: 'POST', body });
          } catch (e) {
            console.error('upload failed', e);
          }
        }
        upFile.value = '';
        await load();
        render();
      };
    }
    const lay = document.getElementById('dk-layout');
    if (lay) lay.onclick = () => {
      layout = layout === 'grid' ? 'list' : 'grid';
      localStorage.setItem('cs.dk.layout', layout);
      lay.textContent = layout === 'grid' ? 'عرض قائمة' : 'عرض شبكي';
      render();
    };
    document.addEventListener('click', () => {
      document.querySelectorAll('[data-menu-for]').forEach((m) => { m.hidden = true; });
    });
  }

  window.desktop = {
    async enter(projectId) {
      await load();
      state = projectId
        ? { view: 'proj', cat: null, proj: projectId }
        : { view: 'root', cat: null, proj: null };
      query = '';
      const q = $('#dk-search');
      if (q) q.value = '';
      render();
    },
    refresh: async () => { await load(); render(); },
    openProject(id) { state = { view: 'proj', cat: null, proj: id }; render(); },
  };

  if (document.readyState !== 'loading') wire();
  else document.addEventListener('DOMContentLoaded', wire);
})();
