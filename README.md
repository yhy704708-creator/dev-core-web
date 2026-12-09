# Core Stream — Frontend

واجهة منصة **Core Stream**: موقع ثابت (بدون build) بيتنشر على Cloudflare Pages، وبيتكلم مع `core-stream-backend` على `/v1`.

## الشاشات

1. *الدخول* — بحساب Core Account بس، مفيش حساب محلي.
2. *صلاحيات Google* — تظهر مرة واحدة بعد أول دخول (YouTube + Drive + Sheets).
3. *الرفع* — اختيار ملف، اختيار شكل الرد (تضمين / مشغل / مباشر / تحميل / عرض)، وشريط تقدّم حقيقي.
4. *مكتبتي* — كل العناصر المرفوعة بروابطها، وحذف من المصدر كمان.
5. *التطبيقات* — إضافة تطبيق، عرض مفتاح الـ API مرة واحدة، تدوير المفتاح، إلغاؤه.
6. *الحساب* — بيانات الحساب، إعادة ربط Google، خروج.

## التشغيل

الموقع ملفات ثابتة. عدّل `public/config.js` لو غيّرت الدومين:

```js
window.CORE_STREAM = { API: 'https://dev-core-api.devcore228.workers.dev' };
```

## النشر على Cloudflare Pages

```bash
npx wrangler pages deploy public --project-name core-stream
```

أو ارفع حزمة `core-stream-frontend.zip` من لوحة Cloudflare → Workers & Pages → Create → Pages → Upload assets.

## ملاحظات

- مفيش أسرار في الواجهة: كل المفاتيح على السيرفر.
- التوكن بيتحفظ في `localStorage` وبيتبعت كـ `Authorization: Bearer`.
- RTL عربي أولًا، وبدون أي مكتبات خارجية.
