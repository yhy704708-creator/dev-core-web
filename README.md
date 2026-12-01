# Dev Core — الواجهة

واجهة منصة المطورين، مفصولة من ملف HTML واحد إلى حزمة ثابتة (HTML + CSS + JS) بلا أي اعتماد خارجي.
مبنية من `DevCore3.html` والمحتوى المرسوم مطابق له بالكامل.

## البنية

```
index.html              هيكل الصفحة فقط (#root + تحميل الأصول)
assets/css/styles.css   كل الأنماط (91KB)
assets/js/01.js         فحص التخزين المحلي (بديل آمن لو localStorage محجوب)
assets/js/02.js         تنقية أخطاء console
assets/js/03.js         حزمة التطبيق (type=module)
_headers                رؤوس أمان وكاش لـ Cloudflare Pages
_redirects              fallback للـ SPA
```

## النشر على Cloudflare Pages

1. Pages → Create project → Connect to Git → اختر ريبو `dev-core-web`.
2. Framework preset: `None`. Build command: فاضي. Build output directory: `/`.
3. كل push على `main` ينشر تلقائيًا.
4. الدومين: Custom domain → `dev.core.kz.ci` (CNAME لـ `<project>.pages.dev`).

## ملاحظات

- الملفات لازم تُخدم عبر HTTP، لأن حزمة التطبيق `type="module"`، فتحها من القرص مباشرة لا يعمل.
- الـ API على نطاق منفصل (worker)، والـ CORS مضبوط من جهة الباك إند على `https://dev.core.kz.ci`.
- لسه ناقص: دعم RTL كامل (`dir="rtl"` وتحويل `left/right/ml/mr/pl/pr` إلى `ms/me/ps/pe/start/end`).
