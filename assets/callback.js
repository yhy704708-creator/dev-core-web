/* DevCore — OAuth callback bridge.
   كور بيرجّع الكود هنا، والتبادل بيحصل على الوركر عشان السر ما يوصلش للمتصفح. */
(function () {
  var params = new URLSearchParams(location.search);
  var code = params.get('code');
  var state = params.get('state') || '';
  var error = params.get('error');
  var note = document.getElementById('cbNote');

  if (error) {
    if (note) note.textContent = 'تم إلغاء تسجيل الدخول، جارٍ الرجوع…';
    setTimeout(function () { location.replace('/#auth=' + encodeURIComponent(error)); }, 800);
    return;
  }
  if (!code) {
    if (note) note.textContent = 'لم يصل رمز الدخول، جارٍ الرجوع…';
    setTimeout(function () { location.replace('/#auth=no_code'); }, 800);
    return;
  }
  if (note) note.textContent = 'جارٍ إكمال تسجيل الدخول…';
  location.replace(window.DC.url('/auth/callback') + '?code=' + encodeURIComponent(code) + '&state=' + encodeURIComponent(state));
})();
