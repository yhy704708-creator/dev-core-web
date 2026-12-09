# dev-core-web

واجهة ديف كور على Cloudflare Pages → https://dev.core.kz.ci

## التشغيل والنشر

```bash
wrangler pages deploy . --project-name=devcore --branch=main
```

مفيش خطوة build: الملفات اللي في الريبو هي اللي بتتنشر زي ما هي.

## خريطة الملفات

```
index.html              التطبيق الرئيسي (React bundle: assets/app.js + app.css)
auth/index.html         شاشة «مصادقة كور» (إدارة عملاء OAuth)
auth/callback/index.html صفحة عبور للـ OAuth — بتبعت الكود للوركر
404.html                صفحة 404 حقيقية
_headers                ترويسات الأمان والكاش
_redirects              التوجيه (مفيش fallback شامل، عشان مفيش soft 404)

assets/js/core.js       عميل الـ API المشترك + مفاتيح الجلسة (window.DC)
assets/auth.js          تسجيل الدخول/الخروج وتبديل الحساب
assets/auth-console.js  شاشة المصادقة
assets/onboarding.js    أسئلة ما بعد التسجيل
assets/auth-shell.js    غلاف شاشة المصادقة
assets/footer.js        تذييل الموقع
```

## قواعد ثابتة

1. **كل نداء API يمر من `window.DC.api(path, options)`** — مفيش `fetch` خام ولا URL مكتوب بالإيد في أي ملف تاني. عنوان الـ API مصدره `<meta name="devcore:api">`.
2. **الجلسة من `window.DC`** — `token()`, `user()`, `setSession()`, `clearSession()`. مفتاح التخزين `__core_session` ما يتكتبش في ملف تاني.
3. **الأصول بتتحمل بـ `?v=<رقم>`** مع `must-revalidate`. ارفع الرقم في كل الملفات مع كل نشر.
4. **التصميم مقدّس** — `assets/app.js` و`assets/app.css` مش بيتلمسوا في تعديلات الكود.
5. **الـ SEO في الهيد** — title، description، canonical، OG/Twitter، وJSON-LD في `index.html`. ومحتوى `#seo-shell` جوّه `#root` بيتشال تلقائيًا لما التطبيق يشتغل، ووظيفته إن الصفحة ما تبقاش فاضية للبوتات.

## إضافة صفحة جديدة

1. اعمل مجلد بالمسار المطلوب فيه `index.html`، وابدأ من هيد `index.html` (title + description + canonical + OG + JSON-LD مناسب).
2. ضيف روابطها في `assets/footer.js` وفي التنقل.
3. ضيفها في `sitemap.xml` وحدّث `lastmod`.
4. لو الصفحة خاصة، خلي `<meta name="robots" content="noindex, follow">`.
5. ارفع `?v=` في الأصول اللي اتغيّرت، وبعدين انشر.

## حالة الخدمة

`GET https://dev-core-api.devcore228.workers.dev/health` — بيرجّع حالة D1 وKV وإعداد مصادقة كور.
