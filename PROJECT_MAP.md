# خريطة مشروع OmaniAI

## 1) نبذة
OmaniAI منصّة ذكاء اصطناعي متعددة الخدمات للأفراد والشركات والمطوّرين.

- **الخادم (Backend):** Laravel 12 (PHP 8.2)
- **الواجهة (Frontend):** React 19 + TypeScript + Tailwind CSS 4، مربوطة بـ Laravel عن طريق Inertia.js 2
- **أداة البناء:** Vite 6
- **قاعدة البيانات:** MySQL (MariaDB 10.4 من XAMPP)، واسمها `omaniai`
- **الأساس:** Laravel React Starter Kit v1.0.1

### طريقة التشغيل محلياً
1. شغّل MySQL من XAMPP Control Panel.
2. في مجلد المشروع، شغّل `php artisan serve` في نافذة طرفية.
3. وفي نافذة ثانية شغّل `npm run dev`.
4. افتح `http://127.0.0.1:8000`.

الاختبارات: `php artisan test` (تستخدم قاعدة SQLite مؤقتة في الذاكرة، فما تلمس بياناتك).

## 2) الأجزاء الرئيسية
| المسار | وش يسوي |
|---|---|
| `app/Http/Controllers/Auth/` | التسجيل، الدخول، الخروج، استعادة كلمة المرور، تأكيد البريد |
| `app/Http/Controllers/Settings/` | تعديل الملف الشخصي وكلمة المرور وحذف الحساب |
| `app/Http/Middleware/HandleInertiaRequests.php` | يرسل بيانات مشتركة (المستخدم الحالي واللغة `locale`) لكل صفحة React |
| `app/Http/Middleware/SetLocale.php` | يقرأ اللغة من الجلسة (الافتراضية عربي) ويطبّقها على كل طلب |
| `app/Http/Controllers/LocaleController.php` | يحفظ اللغة اللي يختارها المستخدم (`POST /locale/{ar\|en}`) |
| `config/app.php` → `supported_locales` | اللغات المدعومة واتجاه كل وحدة (ar → rtl، en → ltr) |
| `app/Models/User.php` | نموذج المستخدم |
| `routes/web.php` | صفحات الموقع (`/` و `/dashboard`) |
| `routes/auth.php` | مسارات الحسابات |
| `routes/settings.php` | مسارات الإعدادات |
| `resources/js/pages/` | صفحات React (welcome = الصفحة الرئيسية، dashboard، auth، settings) |
| `resources/js/i18n/en.ts` و `ar.ts` | نصوص الواجهة. `en.ts` يحدد الشكل، و`ar.ts` لازم يطابقه (TypeScript يتأكد) |
| `resources/js/hooks/use-locale.tsx` | `useLocale()` يعطي `t` (النصوص) و`dir` و`setLocale()` |
| `resources/js/components/site-header.tsx` و `site-footer.tsx` و `language-switcher.tsx` | رأس وتذييل الصفحة الرئيسية وزر تبديل اللغة |
| `resources/js/components/app-logo*.tsx` | شعار OmaniAI |
| `resources/js/components/` | مكونات الواجهة، و`ui/` فيه مكونات أساسية بأسلوب shadcn/ui |
| `resources/css/app.css` | ألوان الهوية (`primary`، `gold`، `sand`) للوضع الفاتح والداكن، والخطوط |
| `resources/js/layouts/` | قوالب الصفحات (التطبيق، الدخول، الإعدادات) |
| `database/migrations/` | جداول: users، password_reset_tokens، sessions، cache، jobs |
| `tests/Feature/` | اختبارات الحسابات والإعدادات ولوحة التحكم |
| `.env` | الإعدادات والمفاتيح السرية، **ما ينرفع على Git** |
| `.env.example` | نموذج الإعدادات بدون أسرار (ينرفع على Git) |

## 3) الربط
```mermaid
flowchart LR
    B[المتصفح] -->|طلب صفحة| L[SetLocale<br/>اللغة من الجلسة]
    L --> R[routes/web.php + auth.php]
    R --> C[Controllers]
    C -->|Inertia::render| P[صفحات React<br/>resources/js/pages]
    C --> M[Models]
    M --> DB[(MySQL: omaniai)]
    P -->|نماذج وطلبات| R
```

*لاحقاً (المرحلة 5 و6):* `routes/api.php` ← `/api/v1/ai/chat` ← `app/Services/AI` ← Kimi API.

## 4) المناطق الحساسة ⚠️
- `app/Http/Controllers/Auth/` و `app/Http/Requests/Auth/LoginRequest.php`: الدخول وكلمات المرور وحدّ المحاولات.
- `routes/auth.php`: حدود الطلبات `throttle` على تأكيد البريد.
- `.env`: مفتاح التطبيق `APP_KEY` وبيانات قاعدة البيانات، وبعدين مفتاح Kimi.
- `database/migrations/`: أي تعديل على الجداول.

## 5) ملاحظات
- **حالة الخدمات** في الصفحة الرئيسية محددة في `serviceGroups` داخل `welcome.tsx`. غيّر الحالة لـ «متاح» بس لما الخدمة تشتغل فعلاً.
- صفحات الدخول ولوحة التحكم والإعدادات نصوصها لين الحين إنجليزي (تتترجم في المرحلة 3 و4). رأس لوحة التحكم والقائمة الجانبية لين الحين فيهم كلاسات `left/right` تحتاج تحويل لـ RTL في المرحلة 4.
- في 3 أخطاء TypeScript جاية مع Starter Kit في `login.tsx` و `register.tsx` و `reset-password.tsx` (أنواع `useForm`). ما توقف البناء، وتنصلح في المرحلة 3.
- `dashboard.tsx` لين الحين صفحة Starter Kit الافتراضية، وتتبدّل في المرحلة 4.
- `.github/workflows/` فيه إعدادات CI جاية مع Starter Kit، وما تشتغل إلا لو رفعنا المشروع على GitHub.
- ما في `routes/api.php` لين الحين. ينضاف في المرحلة 6.

## 6) آخر تحديث
2026-10-21: المرحلة 2 (الهوية واللغتين والصفحة الرئيسية).
