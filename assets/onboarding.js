/* Dev Core — first run.
   Full screen takeover, bilingual, skipped once answered, and never shown
   again for a signed-in user who already finished it. */
(function () {
  var API = 'https://dev-core-api.devcore228.workers.dev';
  var SESSION = '__core_session';
  var DONE = '__core_onboarded';

  var T = {
    ar: {
      skip: 'تخطي',
      q1: 'ماذا تكون؟',
      l1: 'اختر كل ما يناسبك. ده يساعدنا نعرض لك اللي يهمك.',
      roles: [
        ['developer', 'مطور', '⌘'],
        ['student', 'طالب', '✎'],
        ['explorer', 'أستكشف المنصة', '◎']
      ],
      other: 'شيء آخر', otherPh: 'اكتب وصفك في سطر',
      q2: 'كيف سمعت عنا؟',
      l2: 'اختيار واحد يكفي.',
      sources: [
        ['ai', 'الذكاء الاصطناعي', 'GPT وأدوات مشابهة', '✦'],
        ['facebook', 'إعلانات فيسبوك', 'منشور أو إعلان', 'f'],
        ['youtube', 'إعلانات يوتيوب', 'فيديو أو إعلان', '▶']
      ],
      next: 'التالي',
      done: 'أكمل',
      start: 'ابدأ',
      wTitle: 'أهلاً بك في عالم المطورين',
      wBody: 'كل خدمات Core في مكان واحد: حسابك، تطبيقاتك، توثيقك، وأدواتك. ابدأ من هنا.',
      neon: 'كل حاجة في مكان واحد'
    },
    en: {
      skip: 'Skip',
      q1: 'What are you?',
      l1: 'Pick everything that fits. It helps us show what matters to you.',
      roles: [
        ['developer', 'Developer', '⌘'],
        ['student', 'Student', '✎'],
        ['explorer', 'Just exploring', '◎']
      ],
      other: 'Something else', otherPh: 'Tell us in a line',
      q2: 'How did you hear about us?',
      l2: 'One choice is enough.',
      sources: [
        ['ai', 'AI assistants', 'GPT and similar', '✦'],
        ['facebook', 'Facebook ads', 'Post or ad', 'f'],
        ['youtube', 'YouTube ads', 'Video or ad', '▶']
      ],
      next: 'Next',
      done: 'Continue',
      start: 'Start',
      wTitle: 'Welcome to the developer world',
      wBody: 'Every Core service in one place: your account, apps, docs and tools. Start here.',
      neon: 'Everything in one place'
    }
  };

  function lang() {
    var l = '';
    try { l = localStorage.getItem('lang') || ''; } catch (e) {}
    if (!l) l = document.documentElement.lang || 'en';
    return String(l).toLowerCase().indexOf('ar') === 0 ? 'ar' : 'en';
  }

  var picked = { roles: [], other: '', source: null };

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  }

  function open() {
    var t = T[lang()];
    var dir = lang() === 'ar' ? 'rtl' : 'ltr';
    document.body.classList.add('dc-onboarding');

    var root = el('div');
    root.id = 'dcOnb';
    root.setAttribute('dir', dir);
    root.innerHTML =
      '<div class="aura"><b></b><b></b><b></b></div><div class="grid-bg"></div>';
    document.body.appendChild(root);

    var shell = el('div', 'shell');
    var bar = el('div', 'bar');
    bar.innerHTML = '<div class="mark"><span class="sq"></span><span>Dev Core</span></div>';
    var skip = el('button', 'skip', t.skip);
    skip.type = 'button';
    skip.onclick = function () { close(); };
    bar.appendChild(skip);
    shell.appendChild(bar);

    var stage = el('div', 'stage');
    shell.appendChild(stage);
    root.appendChild(shell);

    stepRoles(stage, t);
  }

  function stepRoles(stage, t) {
    stage.innerHTML = '';
    stage.appendChild(el('h1', '', t.q1));
    stage.appendChild(el('p', 'lede', t.l1));

    var cards = el('div', 'cards');
    t.roles.forEach(function (r) {
      var b = el('button', 'card' + (picked.roles.indexOf(r[0]) > -1 ? ' on' : ''));
      b.type = 'button';
      b.innerHTML = '<span class="ic">' + r[2] + '</span><span>' + r[1] + '</span><span class="chk">✓</span>';
      b.onclick = function () {
        var i = picked.roles.indexOf(r[0]);
        if (i > -1) picked.roles.splice(i, 1); else picked.roles.push(r[0]);
        b.classList.toggle('on');
        sync();
      };
      cards.appendChild(b);
    });

    var otherCard = el('button', 'card' + (picked.other ? ' on' : ''));
    otherCard.type = 'button';
    otherCard.innerHTML = '<span class="ic">+</span><span>' + t.other + '</span><span class="chk">✓</span>';
    var input = el('input', 'other-in');
    input.placeholder = t.otherPh;
    input.value = picked.other;
    input.style.display = picked.other ? 'block' : 'none';
    input.oninput = function () { picked.other = input.value.trim(); otherCard.classList.toggle('on', !!picked.other); sync(); };
    otherCard.onclick = function () {
      var show = input.style.display === 'none';
      input.style.display = show ? 'block' : 'none';
      if (show) input.focus();
      else { picked.other = ''; otherCard.classList.remove('on'); sync(); }
    };
    cards.appendChild(otherCard);
    cards.appendChild(input);
    stage.appendChild(cards);

    var next = el('button', 'cta', t.next);
    next.type = 'button';
    next.onclick = function () { stepSource(stage, t); };
    stage.appendChild(next);

    function sync() {
      next.disabled = !(picked.roles.length || picked.other);
    }
    sync();
  }

  function stepSource(stage, t) {
    stage.innerHTML = '';
    stage.appendChild(el('h1', '', t.q2));
    stage.appendChild(el('p', 'lede', t.l2));

    var cards = el('div', 'cards');
    var buttons = [];
    t.sources.forEach(function (s) {
      var b = el('button', 'card' + (picked.source === s[0] ? ' on' : ''));
      b.type = 'button';
      b.innerHTML = '<span class="ic">' + s[3] + '</span><span>' + s[1] +
        '<br><span style="font-weight:500;font-size:13px;opacity:.55">' + s[2] + '</span></span>' +
        '<span class="chk">✓</span>';
      b.onclick = function () {
        picked.source = s[0];
        buttons.forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        next.disabled = false;
      };
      buttons.push(b);
      cards.appendChild(b);
    });
    stage.appendChild(cards);

    var next = el('button', 'cta', t.next);
    next.type = 'button';
    next.disabled = !picked.source;
    next.onclick = function () { save(stage, t); };
    stage.appendChild(next);
  }

  function save(stage, t) {
    var token = sessionStorage.getItem(SESSION);
    var go = function () { welcome(stage, t); };
    if (!token) return go();
    fetch(API + '/v1/onboarding', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
      body: JSON.stringify({ roles: picked.roles, source: picked.source, other: picked.other })
    }).then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.ok) sessionStorage.setItem(DONE, '1'); go(); })
      .catch(go);
  }

  function welcome(stage, t) {
    stage.innerHTML = '';
    var hero = el('div', 'hero');
    hero.appendChild(el('h2', '', t.wTitle));
    hero.appendChild(el('p', '', t.wBody));
    var go = el('button', 'cta', t.done);
    go.type = 'button';
    go.onclick = function () { neon(t); };
    hero.appendChild(go);
    stage.appendChild(hero);
  }

  function neon(t) {
    var layer = el('div');
    layer.id = 'dcNeon';
    var colors = ['#7c5cff', '#00d4ff', '#ff2fa0'];
    colors.forEach(function (c, i) {
      var b = el('b');
      var size = 40 + Math.random() * 30;
      b.style.width = size + 'vw';
      b.style.height = size + 'vw';
      b.style.left = (10 + i * 25) + '%';
      b.style.top = (15 + Math.random() * 40) + '%';
      b.style.background = c;
      b.style.animationDelay = (-i * 3) + 's';
      layer.appendChild(b);
    });
    layer.appendChild(el('div', 'word', t.neon));
    var start = el('button', 'cta', t.start);
    start.type = 'button';
    start.style.position = 'relative';
    start.style.zIndex = '2';
    var leaving = false;
    function leave() {
      if (leaving) return;
      leaving = true;
      layer.style.transition = 'opacity .55s ease';
      layer.style.opacity = '0';
      setTimeout(function () { layer.remove(); close(); }, 600);
    }
    start.onclick = leave;
    layer.appendChild(start);
    document.body.appendChild(layer);
    setTimeout(leave, 6000);
  }

  function close() {
    // Skipping still counts as done, so it never asks again.
    var token = sessionStorage.getItem(SESSION);
    if (token) {
      fetch(API + '/v1/onboarding', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
        body: JSON.stringify({ skipped: true })
      }).catch(function () {});
    }
    var root = document.getElementById('dcOnb');
    if (root) root.remove();
    document.body.classList.remove('dc-onboarding');
    sessionStorage.setItem(DONE, '1');
    if (window.dcEnterApp) setTimeout(window.dcEnterApp, 60);
  }

  function shouldShow() {
    if (sessionStorage.getItem(DONE) === '1') return Promise.resolve(false);
    var token = sessionStorage.getItem(SESSION);
    if (!token) return Promise.resolve(false);
    return fetch(API + '/v1/me', { headers: { authorization: 'Bearer ' + token } })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ok && d.onboarding && d.onboarding.completed) {
          sessionStorage.setItem(DONE, '1');
          return false;
        }
        return true;
      })
      .catch(function () { return true; });
  }

  function boot() {
    shouldShow().then(function (show) {
      if (show) { open(); return; }
      if (window.dcEnterApp) setTimeout(window.dcEnterApp, 60);
    });
  }

  window.__dcOnboarding = boot;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
