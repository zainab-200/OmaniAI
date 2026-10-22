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
| `app/Models/User.php` | نموذج المستخدم: يشترط تأكيد البريد (`MustVerifyEmail`)، و`role` **ما يتعدّل من النماذج** |
| `app/Enums/UserRole.php` | الأدوار: `user` و `admin` |
| `app/Http/Controllers/Admin/UserController.php` | ⚠️ إدارة المستخدمين للمدير: قائمة وبحث، تعليق وتفعيل، تغيير الدور. يمنع المدير من تعديل حسابه، ويسجّل كل إجراء في السجل (`admin.user.*`) |
| `app/Http/Middleware/EnsureUserIsAdmin.php` | الاسم المختصر `admin`. غير المدير يطلع له 403 |
| `app/Http/Middleware/EnsureUserIsActive.php` | يطلّع الحساب المعلّق فوراً، حتى لو كان داخل من قبل |
| `config/ai.php` | ⚠️ إعدادات الذكاء الاصطناعي، وكلها من `.env`: المزوّد، `KIMI_API_KEY`، `KIMI_MODEL` (الافتراضي `kimi-k2.6`)، `KIMI_MAX_COMPLETION_TOKENS` (الافتراضي 1024، وأقصى حد 8192)، حد الدقيقة وحد اليوم |
| `app/Services/AI/` | طبقة AI قابلة للتبديل: `Contracts/ChatProvider` (الواجهة)، `Providers/KimiProvider`، `AiManager` (يختار المزوّد)، `AssistantTask` (الأوضاع الثلاثة وتعليمات النظام)، `AiException` (أخطاء آمنة ومترجمة) |
| `app/Services/AI/Providers/OllamaProvider.php` | مزوّد اختياري لنموذج مفتوح تشغّله بنفسك عن طريق Ollama (`/api/chat`). **ما يُستخدم إلا مع `AI_PROVIDER=ollama`**، وما يحتاج مفتاح. الشرح الكامل والأمان في `docs/SELF_HOSTED_AI.md` |
| `app/Services/AI/ChatService.php` | **مكان واحد** يشغّل طلب المساعد للموقع والـ API: الحد اليومي، بعدها المزوّد، بعدها سجل الاستخدام |
| `app/Http/Controllers/AssistantController.php` | صفحة `/assistant` و `POST /assistant/chat` (الموقع)، ويستخدم `ChatService` |
| `app/Models/AiRequest.php` + جدول `ai_requests` | سجل استخدام **بدون نص الطلب أو الرد**: المستخدم، `api_key_id`، القناة (web/api)، الوقت، tokens، الحالة، المدة |
| `routes/api.php` | ⚠️ الـ API العام: `POST /api/v1/ai/chat` و `GET /api/v1/usage`. يشترط `auth:sanctum` (مفتاح Bearer بس) + `api.active` + صلاحية `ai:chat` + `throttle:api-key` (60 في الدقيقة لكل مفتاح) |
| `app/Http/Controllers/Api/V1/` | `ChatController` و `UsageController` |
| `app/Support/ApiError.php` + `bootstrap/app.php` → `withExceptions` | شكل خطأ موحّد لكل `/api/*`: `{"error":{"code","message","details"?}}`، وتفاصيل الخادم ما توصل للعميل |
| `app/Http/Middleware/EnsureApiUserIsActive.php` و `SetApiLocale.php` | المفتاح يوقف لو الحساب معلّق أو بريده مو مؤكَّد. واللغة إنجليزي افتراضياً، وعربي مع `Accept-Language: ar` |
| `app/Http/Controllers/Settings/ApiKeyController.php` + `pages/settings/api-keys.tsx` | ⚠️ إنشاء وإلغاء المفاتيح (5 كحد أقصى). المفتاح **يطلع مرة وحدة**، وما ينحفظ في الجلسة |
| `config/sanctum.php` | `guard => []` يعني Bearer بس بدون جلسة المتصفح، و `token_prefix => omni_` |
| `config/cors.php` | **مقفول** افتراضياً (`CORS_ALLOWED_ORIGINS` فاضي)، لأن المفاتيح للخوادم بس |
| `app/Http/Controllers/DeveloperController.php` + `pages/developers.tsx` | دليل المطوّر `/developers`. **كل الأرقام من config** (الحدود والعنوان)، وتنبيه «محلي فقط» لما يكون العنوان localhost |
| `resources/js/lib/api-examples.ts` + `components/code-block.tsx` | أمثلة cURL و Node و PHP و Python، **بـ `YOUR_API_KEY` بس** (في اختبار يتأكد ما فيها مفتاح حقيقي) |
| `API.md` (جذر المشروع) | توثيق **كل** نقاط الوصول من الكود، بالعربي والإنجليزي، ومعه ملاحظات المراجعة ⚠️ |
| `app/Http/Controllers/UsageLogController.php` + `pages/usage.tsx` + `pages/admin/usage.tsx` | سجل الاستخدام: `/usage` (طلبات المستخدم بس، مع تصفية وملخص) و `/admin/usage` (للمدير، مجموع لكل مستخدم). **ما فيها أي نص** |
| `resources/views/errors/*.blade.php` | صفحات الأخطاء (401/403/404/419/429/500/503)، بهوية المنصّة وباللغتين |
| `tests/TestCase.php` | `Http::preventStrayRequests()`، يعني أي اختبار يحاول يتصل بالإنترنت يفشل، وعنوان Kimi ثابت في الاختبارات |
| `QA_TEST_REPORT.md` | تقرير الاختبار النهائي (العناوين بالعربي والإنجليزي) وخطوات التجربة |
| `lang/*/ai.php` | رسائل أخطاء المساعد بالعربي والإنجليزي |
| `app/Console/Commands/MakeAdmin.php` | `php artisan omaniai:make-admin email` يعطي صلاحية مدير، ومع `--revoke` يشيلها |
| `app/Providers/AppServiceProvider.php` | قواعد كلمة المرور: 8 أحرف + حروف + أرقام، وفي الإنتاج زيادة: ما تكون مسرّبة |
| `lang/ar/` و `lang/en/` و `lang/ar.json` | رسائل الخادم (التحقق، الدخول، كلمة المرور) ونصوص الإيميلات. الناقص بالعربي يرجع للإنجليزي |
| `routes/web.php` | صفحات الموقع (`/` و `/dashboard`). لوحة التحكم تحت `auth` + `verified`، و`/admin/users*` تحت `auth` + `verified` + `admin` |
| `routes/auth.php` | مسارات الحسابات |
| `routes/settings.php` | مسارات الإعدادات |
| `resources/js/pages/` | صفحات React (welcome = الصفحة الرئيسية، dashboard، assistant، admin/users، auth، settings) |
| `resources/js/lib/services.ts` | **مصدر واحد** لكل الخدمات وحالتها الحقيقية. تستخدمه الصفحة الرئيسية ولوحة التحكم |
| `resources/js/components/status-badge.tsx` | شارة الحالة: قيد التطوير، قريباً، مخطّط له |
| `resources/js/components/app-sidebar.tsx` و `ui/sidebar.tsx` | إطار لوحة التحكم. القائمة تكون يمين في العربي ويسار في الإنجليزي، وقسم «الإدارة» يطلع للمدير بس |
| `resources/js/i18n/en.ts` و `ar.ts` | نصوص الواجهة. `en.ts` يحدد الشكل، و`ar.ts` لازم يطابقه (TypeScript يتأكد) |
| `resources/js/hooks/use-locale.tsx` | `useLocale()` يعطي `t` (النصوص) و`dir` و`setLocale()` |
| `resources/js/components/site-header.tsx` و `site-footer.tsx` و `language-switcher.tsx` | رأس وتذييل الصفحة الرئيسية وزر تبديل اللغة |
| `resources/js/components/app-logo*.tsx` | شعار OmaniAI |
| `resources/js/components/` | مكونات الواجهة، و`ui/` فيه مكونات أساسية بأسلوب shadcn/ui |
| `resources/css/app.css` | ألوان الهوية (`primary`، `gold`، `sand`) للوضع الفاتح والداكن، والخطوط |
| `resources/js/layouts/` | قوالب الصفحات (التطبيق، الدخول، الإعدادات) |
| `database/migrations/` | جداول: users (فيها `role` و `suspended_at`)، password_reset_tokens، sessions، cache، jobs |
| `tests/Feature/` | اختبارات الحسابات والإعدادات ولوحة التحكم واللغة، و`Auth/AccountSecurityTest.php` لأمان الحسابات |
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

```mermaid
flowchart LR
    P[pages/assistant.tsx] -->|POST /assistant/chat| C[AssistantController]
    C -->|حد اليوم| DB[(ai_requests)]
    C --> M[AiManager]
    M --> K[KimiProvider]
    K -->|HTTPS + KIMI_API_KEY| API[api.moonshot.ai/v1]
```

```mermaid
flowchart LR
    EXT[تطبيق خارجي / خادم] -->|Bearer omni_...| API[routes/api.php /api/v1]
    API --> CC[Api/V1/ChatController]
    WEB[pages/assistant.tsx] --> AC[AssistantController]
    CC --> CS[ChatService]
    AC --> CS
    CS --> DB[(ai_requests)]
    CS --> M[AiManager → KimiProvider]
```

## 4) المناطق الحساسة ⚠️
- `app/Http/Controllers/Auth/` و `app/Http/Requests/Auth/LoginRequest.php`: الدخول وكلمات المرور وحدّ المحاولات (5 محاولات بعدها قفل مؤقت).
- `app/Models/User.php` → `role` و `suspended_at` و `$fillable`: لا تضيفهم لـ `$fillable` أبداً.
- `app/Http/Controllers/Admin/` و middleware `admin`: الصلاحيات. أي مسار إداري جديد لازم يكون داخل مجموعة `admin`.
- `app/Http/Requests/Auth/LoginRequest.php`: فحص التعليق يصير **بعد** التحقق من كلمة المرور.
- `personal_access_tokens` (مفاتيح المستخدمين): ينحفظ فيه SHA-256 بس. لا تعرض `token` أبداً، ولا تحط المفتاح العادي في الجلسة أو السجل.
- `ai_requests.api_key_id` **بدون foreign key** عن قصد، عشان يبقى الرقم في السجل حتى بعد إلغاء المفتاح.
- `.env` → `KIMI_API_KEY`: مفتاح سري **فيه تكلفة مالية**. لا يدخل Git، ولا يوصل للمتصفح، ولا ينكتب في السجل.
- `app/Services/AI/Providers/KimiProvider.php`: لا ترسل `temperature` أو `top_p` (Kimi يرفضهم)، واستخدم `max_completion_tokens` مو `max_tokens`.
- `app/Providers/AppServiceProvider.php`: قواعد كلمة المرور.
- `routes/auth.php`: حدود الطلبات `throttle` على تأكيد البريد.
- `.env`: مفتاح التطبيق `APP_KEY` وبيانات قاعدة البيانات، وبعدين مفتاح Kimi.
- `database/migrations/`: أي تعديل على الجداول.

## 5) ملاحظات
- **حالة الخدمات** في الصفحة الرئيسية محددة في `serviceGroups` داخل `welcome.tsx`. غيّر الحالة لـ «متاح» بس لما الخدمة تشتغل فعلاً.
- كل الصفحات صارت بالعربي والإنجليزي. `app-header.tsx` و `app-header-layout.tsx` (قالب بديل بشريط علوي) **مو مستخدمين**، وما تُرجموا.
- اختبارات PHPUnit تكتب في نفس `storage/logs/laravel.log` (بيئة `testing`).
- الإيميلات محلياً (`MAIL_MAILER=log`) تنكتب في `storage/logs/laravel.log` بدل ما تنرسل.
- قالب الإيميل نفسه اتجاهه LTR حتى لو النص عربي (قالب Laravel الافتراضي).
- `vendor/bin/pint --test` يطلع ملاحظات تنسيق في ملفات Starter Kit الأصلية، وهي مو أخطاء.
- الحالات في `lib/services.ts`: الأشياء اللي «قيد التجربة» (المساعد، الـ API، المفاتيح، الربط) **هي بس اللي تنضغط** في لوحة التحكم. وأي وحدة تتحوّل لـ «متاح» بعد ما نجرّبها بمفتاح Kimi حقيقي وننشر المشروع.
- `POST /register` عليه حد `throttle:register` لكل IP: 5 في الدقيقة و 20 في الساعة (`AppServiceProvider`). (صفحة «نسيت كلمة المرور» **ما تكشف** إذا البريد مسجّل.)
- `bootstrap/app.php`: `SetLocale` و `SetApiLocale` **قبل** `ThrottleRequests` في ترتيب الأولوية، عشان رسائل «طلبات كثيرة» تطلع بلغة المستخدم. لا تشيلها.
- صفحات الأخطاء (`resources/views/errors/*.blade.php`) مستقلة بدون Vite، وتعرض العربي والإنجليزي مع بعض.
- **لو عدّلت أي مسار، حدّث `API.md`.**
- `.github/workflows/` فيه إعدادات CI جاية مع Starter Kit، وما تشتغل إلا لو رفعنا المشروع على GitHub.
- ما في `routes/api.php` لين الحين. ينضاف في المرحلة 6.

## 6) آخر تحديث
2026-10-21: المرحلة 8 (سجل الاستخدام، صفحات الأخطاء، الاختبار النهائي، `QA_TEST_REPORT.md`). قبلها المرحلة 7 (دليل المطوّر و API.md) والمرحلة 6 (API للمطوّرين) والمرحلة 5 (المساعد مع Kimi). ملاحظة: الخدمات العاملة حالتها «قيد التجربة» في `lib/services.ts` لين ما نجرّبها بمفتاح Kimi حقيقي.
