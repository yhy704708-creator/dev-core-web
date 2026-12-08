
/* Dev Core — first-run onboarding. Full screens, no cards, no dots, no skip.
   Answers go to the API and stay in the database. */
(function () {
  var API = 'https://dev-core-api.devcore228.workers.dev';
  var SESSION = '__core_session';
  var DONE = '__core_onboarded';

  var ROLES = [
    { id: 'developer', ar: 'مطور', en: 'Developer', icon: '⌘' },
    { id: 'student', ar: 'طالب', en: 'Student', icon: '✎' },
    { id: 'explorer', ar: 'حابب أستكشف المنصة', en: 'Just exploring', icon: '◎' }
  ];
  var SOURCES = [
    { id: 'ai', ar: 'ذكاء اصطناعي', en: 'AI' },
    { id: 'google', ar: 'بحث جوجل', en: 'Google search' },
    { id: 'media', ar: 'إعلام', en: 'Media' },
    { id: 'facebook', ar: 'فيسبوك', en: 'Facebook' }
  ];

  var picked = { roles: [], source: null };

  var css = [
    '#dcOnb{position:fixed;inset:0;z-index:999999;display:none;direction:rtl;',
    'font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;overflow:auto;',
    'background:linear-gradient(135deg,#1b1035,#2a1259,#0e2a5c,#12103a);background-size:400% 400%;',
    'animation:dcShift 18s ease infinite}',
    '@keyframes dcShift{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}',
    '#dcOnb .dc-wrap{min-height:100%;display:flex;flex-direction:column;justify-content:center;',
    'padding:32px 22px 40px;max-width:560px;margin:0 auto;box-sizing:border-box}',
    '#dcOnb h1{font-size:30px;line-height:1.35;margin:0 0 10px;font-weight:800;letter-spacing:-.5px}',
    '#dcOnb p.sub{font-size:15px;opacity:.75;margin:0 0 28px}',
    '#dcOnb .dc-opt{display:flex;align-items:center;gap:14px;width:100%;text-align:right;',
    'padding:18px 18px;margin-bottom:12px;border-radius:18px;cursor:pointer;',
    'background:rgba(255,255,255,.06);border:1.5px solid rgba(255,255,255,.12);',
    'color:#fff;font-size:17px;font-weight:600;transition:all .18s ease;box-sizing:border-box}',
    '#dcOnb .dc-opt:active{transform:scale(.985)}',
    '#dcOnb .dc-opt.on{background:rgba(124,92,255,.28);border-color:#8b7bff;',
    'box-shadow:0 0 0 1px #8b7bff inset,0 8px 30px rgba(124,92,255,.35)}',
    '#dcOnb .dc-opt .ic{width:34px;height:34px;flex:0 0 34px;border-radius:11px;display:flex;',
    'align-items:center;justify-content:center;background:rgba(255,255,255,.1);font-size:17px}',
    '#dcOnb .dc-opt .tick{margin-right:auto;opacity:0;transition:opacity .18s}',
    '#dcOnb .dc-opt.on .tick{opacity:1}',
    '#dcOnb .dc-next{width:100%;padding:17px;border-radius:16px;border:0;margin-top:22px;',
    'font-size:17px;font-weight:800;color:#120b2b;cursor:pointer;',
    'background:linear-gradient(135deg,#b9a8ff,#7de3ff);transition:opacity .2s}',
    '#dcOnb .dc-next[disabled]{opacity:.35;cursor:not-allowed}',
    '#dcOnb .dc-hero{min-height:100vh;display:flex;flex-direction:column;align-items:center;',
    'justify-content:center;text-align:center;padding:40px 24px;box-sizing:border-box;',
    'background:radial-gradient(circle at 50% 30%,#3a1d7a,#150a2e 60%,#0a0618)}',
    '#dcOnb .dc-hero h2{font-size:36px;line-height:1.3;margin:0 0 16px;font-weight:900;',
    'background:linear-gradient(120deg,#c9b6ff,#7de3ff,#ff9ae0);-webkit-background-clip:text;',
    'background-clip:text;color:transparent}',
    '#dcOnb .dc-hero p{font-size:17px;opacity:.8;max-width:420px;line-height:1.8;margin:0 0 34px}',
    '#dcNeon{position:fixed;inset:0;z-index:999998;display:none;overflow:hidden;background:#05030f}',
    '#dcNeon .blob{position:absolute;border-radius:50%;filter:blur(70px);opacity:.75;animation:dcFloat 12s ease-in-out infinite}',
    '@keyframes dcFloat{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(40px,-50px) scale(1.25)}}',
    '#dcNeon .msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;',
    'flex-direction:column;text-align:center;color:#fff;padding:30px;direction:rtl}',
    '#dcNeon h2{font-size:34px;font-weight:900;margin:0 0 14px;letter-spacing:-.5px}',
    '#dcNeon p{opacity:.8;font-size:16px;margin:0}'
  ].join('');

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  }

  function shell() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    var root = el('div');
    root.id = 'dcOnb';
    document.body.appendChild(root);
    return root;
  }

  function greeting() {
    var p = {};
    try { p = JSON.parse(sessionStorage.getItem('__core_user') || '{}'); } catch (e) {}
    return p.name || p.username || '';
  }

  /* ---------- screen 1: what are you ---------- */
  function stepRoles(root) {
    root.style.display = 'block';
    root.innerHTML = '';
    var wrap = el('div', 'dc-wrap');
    var name = greeting();
    wrap.appendChild(el('h1', '', name ? 'أهلاً بك يا ' + name : 'أهلاً بك'));
    wrap.appendChild(el('p', 'sub', 'ماذا تكون؟ يمكنك اختيار أكثر من إجابة.'));

    ROLES.forEach(function (r) {
      var b = el('button', 'dc-opt' + (picked.roles.indexOf(r.id) > -1 ? ' on' : ''));
      b.type = 'button';
      b.appendChild(el('span', 'ic', r.icon));
      b.appendChild(el('span', '', r.ar));
      b.appendChild(el('span', 'tick', '✓'));
      b.onclick = function () {
        var i = picked.roles.indexOf(r.id);
        if (i > -1) picked.roles.splice(i, 1); else picked.roles.push(r.id);
        b.classList.toggle('on');
        next.disabled = picked.roles.length === 0;
      };
      wrap.appendChild(b);
    });

    var next = el('button', 'dc-next', 'التالي');
    next.disabled = picked.roles.length === 0;
    next.onclick = function () { stepSource(root); };
    wrap.appendChild(next);
    root.appendChild(wrap);
  }

  /* ---------- screen 2: where from ---------- */
  function stepSource(root) {
    root.innerHTML = '';
    var wrap = el('div', 'dc-wrap');
    wrap.appendChild(el('h1', '', 'كيف سمعت عنا؟'));
    wrap.appendChild(el('p', 'sub', 'اختيار واحد.'));

    var buttons = [];
    SOURCES.forEach(function (s) {
      var b = el('button', 'dc-opt' + (picked.source === s.id ? ' on' : ''));
      b.type = 'button';
      b.appendChild(el('span', '', s.ar));
      b.appendChild(el('span', 'tick', '✓'));
      b.onclick = function () {
        picked.source = s.id;
        buttons.forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        next.disabled = false;
      };
      buttons.push(b);
      wrap.appendChild(b);
    });

    var next = el('button', 'dc-next', 'التالي');
    next.disabled = !picked.source;
    next.onclick = function () { submit(root); };
    wrap.appendChild(next);
    root.appendChild(wrap);
  }

  function submit(root) {
    var token = sessionStorage.getItem(SESSION);
    var finish = function () { welcome(root); };
    if (!token) return finish();
    fetch(API + '/v1/onboarding', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
      body: JSON.stringify({ roles: picked.roles, source: picked.source })
    }).then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ok) sessionStorage.setItem(DONE, '1');
        finish();
      })
      .catch(finish);
  }

  /* ---------- screen 3: welcome ---------- */
  function welcome(root) {
    root.innerHTML = '';
    var hero = el('div', 'dc-hero');
    var name = greeting();
    hero.appendChild(el('h2', '', 'حاببك في ديف كور'));
    hero.appendChild(el('p', '',
      (name ? name + '، ' : '') + 'دي مش مجرد منصة. دي عالم المطورين: كل خدمة في كور، ' +
      'وتوثيقها، وأدواتها، وحسابك اللي بيربط كل حاجة في مكان واحد.'));
    var go = el('button', 'dc-next', 'أكمل');
    go.style.maxWidth = '320px';
    go.onclick = function () { neon(root); };
    hero.appendChild(go);
    root.appendChild(hero);
  }

  /* ---------- screen 4: neon transition ---------- */
  function neon(root) {
    root.style.display = 'none';
    var layer = el('div');
    layer.id = 'dcNeon';
    document.body.appendChild(layer);

    var colors = ['#7c5cff', '#00e0ff', '#ff4fd8', '#4dffa8'];
    for (var i = 0; i < 6; i++) {
      var b = el('div', 'blob');
      var size = 180 + Math.random() * 240;
      b.style.width = size + 'px';
      b.style.height = size + 'px';
      b.style.left = (Math.random() * 80) + '%';
      b.style.top = (Math.random() * 80) + '%';
      b.style.background = colors[i % colors.length];
      b.style.animationDelay = (i * 0.7) + 's';
      layer.appendChild(b);
    }
    var msg = el('div', 'msg');
    msg.appendChild(el('h2', '', 'كل حاجة في مكان واحد'));
    msg.appendChild(el('p', '', 'حسابك، خدماتك، وتطبيقاتك.'));
    layer.appendChild(msg);

    setTimeout(function () {
      layer.style.transition = 'opacity .6s ease';
      layer.style.opacity = '0';
      setTimeout(function () { layer.remove(); }, 650);
    }, 2600);
  }

  /* ---------- entry ---------- */
  function start() {
    if (sessionStorage.getItem(DONE) === '1') return;
    if (!sessionStorage.getItem(SESSION)) return;
    var root = shell();
    stepRoles(root);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  // The auth script finishes the session after load; run once it does.
  window.__dcStartOnboarding = start;
})();

