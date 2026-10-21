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
| `app/Http/Middleware/HandleInertiaRequests.php` | يرسل بيانات مشتركة (مثل المستخدم الحالي) لكل صفحة React |
| `app/Models/User.php` | نموذج المستخدم |
| `routes/web.php` | صفحات الموقع (`/` و `/dashboard`) |
| `routes/auth.php` | مسارات الحسابات |
| `routes/settings.php` | مسارات الإعدادات |
| `resources/js/pages/` | صفحات React (welcome، dashboard، auth، settings) |
| `resources/js/components/` | مكونات الواجهة، و`ui/` فيه مكونات أساسية بأسلوب shadcn/ui |
| `resources/js/layouts/` | قوالب الصفحات (التطبيق، الدخول، الإعدادات) |
| `database/migrations/` | جداول: users، password_reset_tokens، sessions، cache، jobs |
| `tests/Feature/` | اختبارات الحسابات والإعدادات ولوحة التحكم |
| `.env` | الإعدادات والمفاتيح السرية، **ما ينرفع على Git** |
| `.env.example` | نموذج الإعدادات بدون أسرار (ينرفع على Git) |

## 3) الربط
```mermaid
flowchart LR
    B[المتصفح] -->|طلب صفحة| R[routes/web.php + auth.php]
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
- الصفحات `welcome.tsx` و `dashboard.tsx` هي صفحات Starter Kit الافتراضية لين الحين. تتبدّل في المرحلة 2 و4.
- `.github/workflows/` فيه إعدادات CI جاية مع Starter Kit، وما تشتغل إلا لو رفعنا المشروع على GitHub.
- ما في `routes/api.php` لين الحين. ينضاف في المرحلة 6.

## 6) آخر تحديث
2026-10-21: المرحلة 1 (الأساس).
