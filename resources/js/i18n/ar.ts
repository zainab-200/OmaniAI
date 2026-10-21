import type { Messages } from './en';

// Arabic strings. Must match the shape of en.ts (TypeScript enforces this).
const ar: Messages = {
    meta: {
        homeTitle: 'منصّة الذكاء الاصطناعي الموحّدة',
    },
    nav: {
        services: 'الخدمات',
        howItWorks: 'كيف تعمل',
        security: 'الأمان',
        developers: 'المطوّرون',
        login: 'تسجيل الدخول',
        register: 'ابدأ الآن',
        dashboard: 'لوحة التحكم',
        openMenu: 'فتح القائمة',
        menu: 'القائمة',
    },
    language: {
        switchLabel: 'تغيير اللغة',
        other: 'English',
    },
    appearance: {
        toggle: 'تبديل المظهر',
        light: 'فاتح',
        dark: 'داكن',
        system: 'حسب النظام',
    },
    status: {
        inDevelopment: 'قيد التطوير',
        soon: 'قريباً',
        planned: 'مخطّط له',
    },
    hero: {
        badge: 'وصول مبكر — قيد التطوير النشط',
        titleStart: 'منصّة واحدة',
        titleHighlight: 'لكل خدمات الذكاء الاصطناعي',
        subtitle:
            'تجمع OmaniAI الكتابة والإجابة على الأسئلة وتحليل المستندات وواجهات المطوّرين في مكان واحد آمن — للأفراد والشركات والمطوّرين، بالعربية والإنجليزية.',
        ctaPrimary: 'أنشئ حساباً مجانياً',
        ctaSecondary: 'للمطوّرين',
        note: 'أدوات الذكاء الاصطناعي قيد البناء الآن، وكل خدمة تعرض حالتها الحقيقية في الأسفل.',
    },
    services: {
        title: 'خدمات للجميع',
        subtitle: 'مرتّبة حسب الفئة المستفيدة، وكل بطاقة تعرض حالتها الحالية بصدق.',
        groups: {
            individuals: {
                title: 'للأفراد',
                description: 'أدوات يومية للكتابة والتعلّم وإنجاز المهام.',
                items: {
                    textAssistant: { title: 'المساعد النصي', description: 'اطرح الأسئلة، ولخّص النصوص الطويلة، واكتب المحتوى.' },
                    documents: { title: 'تحليل المستندات', description: 'ارفع ملفاً واحصل على النقاط الرئيسية والإجابات والملخّصات.' },
                    images: { title: 'توليد الصور', description: 'حوّل وصفاً مكتوباً إلى صورة.' },
                    video: { title: 'توليد الفيديو', description: 'أنشئ مقاطع فيديو قصيرة من النص.' },
                },
            },
            businesses: {
                title: 'للشركات',
                description: 'وظّف الذكاء الاصطناعي في بياناتك وأنظمتك الحالية.',
                items: {
                    dataAnalysis: { title: 'تحليل البيانات', description: 'استكشف الجداول والتقارير واحصل على رؤى واضحة.' },
                    integration: { title: 'الربط مع الأنظمة', description: 'اربط الذكاء الاصطناعي بتطبيقاتك الحالية عبر واجهة API آمنة.' },
                    automation: { title: 'أتمتة المهام', description: 'أتمت المهام المتكرّرة المعتمدة مع إشراف بشري.' },
                },
            },
            developers: {
                title: 'للمطوّرين',
                description: 'أضف مزايا الذكاء الاصطناعي إلى منتجاتك.',
                items: {
                    restApi: { title: 'واجهة REST بإصدارات', description: 'واجهة ثابتة تحت ‎/api/v1 مع أخطاء JSON واضحة.' },
                    apiKeys: { title: 'إدارة مفاتيح API', description: 'أنشئ المفاتيح وسمِّها وألغِها من لوحة التحكم.' },
                    usage: { title: 'سجلّ الاستخدام والحدود', description: 'اطّلع على كل طلب والتزم بحدود استخدام عادلة.' },
                },
            },
        },
    },
    how: {
        title: 'كيف تعمل',
        steps: [
            { title: 'أنشئ حسابك', description: 'سجّل خلال أقل من دقيقة باستخدام بريدك الإلكتروني.' },
            { title: 'اختر الأداة', description: 'اختر خدمة الذكاء الاصطناعي التي تحتاجها من لوحة التحكم.' },
            { title: 'احصل على النتيجة أو اربطها', description: 'استخدمها مباشرة، أو استدعِها من تطبيقك بمفتاح API.' },
        ],
    },
    security: {
        title: 'مبادئ الأمان',
        subtitle: 'القواعد التي بُنيت عليها OmaniAI.',
        items: [
            { title: 'المفاتيح تبقى على الخادم', description: 'مفاتيح مزوّدي الذكاء الاصطناعي لا تصل أبداً إلى المتصفح أو كود الواجهة.' },
            { title: 'حسابات محمية', description: 'كلمات المرور تُخزَّن مشفّرة، ومحاولات الدخول المتكرّرة تُقيَّد.' },
            { title: 'وصول مضبوط للـ API', description: 'كل طلب يُتحقَّق منه، ويخضع لحدّ استخدام، ويُسجَّل.' },
        ],
    },
    developers: {
        title: 'مصمّمة للمطوّرين',
        subtitle: 'استدعِ OmaniAI من أي لغة برمجة بطلب HTTPS بسيط.',
        notice: 'معاينة: هذه الواجهة غير متاحة بعد.',
        points: ['نقاط وصول بإصدارات تحت ‎/api/v1', 'مفاتيح API من نوع Bearer تتحكّم بها', 'استجابات وأخطاء JSON متوقّعة'],
    },
    cta: {
        title: 'كن من أوائل مستخدمي OmaniAI',
        subtitle: 'أنشئ حسابك اليوم واحصل على كل أداة فور إطلاقها.',
        button: 'أنشئ حساباً مجانياً',
    },
    footer: {
        tagline: 'منصّة ذكاء اصطناعي موحّدة للأفراد والشركات والمطوّرين.',
        rights: 'جميع الحقوق محفوظة.',
    },
    auth: {
        fields: {
            name: 'الاسم',
            namePlaceholder: 'الاسم الكامل',
            email: 'البريد الإلكتروني',
            emailPlaceholder: 'email@example.com',
            password: 'كلمة المرور',
            passwordPlaceholder: 'كلمة المرور',
            confirmPassword: 'تأكيد كلمة المرور',
            passwordHint: '8 أحرف على الأقل، وتحتوي على حروف وأرقام.',
        },
        login: {
            pageTitle: 'تسجيل الدخول',
            title: 'سجّل الدخول إلى حسابك',
            description: 'أدخل بريدك الإلكتروني وكلمة المرور للمتابعة',
            forgot: 'نسيت كلمة المرور؟',
            remember: 'تذكّرني',
            submit: 'تسجيل الدخول',
            noAccount: 'ليس لديك حساب؟',
            signUp: 'أنشئ حساباً',
        },
        register: {
            pageTitle: 'إنشاء حساب',
            title: 'أنشئ حسابك في OmaniAI',
            description: 'أدخل بياناتك للبدء',
            submit: 'إنشاء الحساب',
            haveAccount: 'لديك حساب بالفعل؟',
            logIn: 'سجّل الدخول',
        },
        forgot: {
            pageTitle: 'نسيت كلمة المرور',
            title: 'نسيت كلمة المرور؟',
            description: 'أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيينها',
            submit: 'أرسل رابط إعادة التعيين',
            orReturn: 'أو ارجع إلى',
            logIn: 'تسجيل الدخول',
        },
        reset: {
            pageTitle: 'إعادة تعيين كلمة المرور',
            title: 'أعد تعيين كلمة المرور',
            description: 'اختر كلمة مرور جديدة لحسابك',
            submit: 'إعادة تعيين كلمة المرور',
        },
        verify: {
            pageTitle: 'تأكيد البريد',
            title: 'أكّد بريدك الإلكتروني',
            description: 'أرسلنا رابط تأكيد إلى بريدك الإلكتروني. اضغط عليه لتفعيل حسابك.',
            linkSent: 'أرسلنا رابط تأكيد جديداً إلى بريدك الإلكتروني.',
            resend: 'أعد إرسال رسالة التأكيد',
            logout: 'تسجيل الخروج',
        },
        confirm: {
            pageTitle: 'تأكيد كلمة المرور',
            title: 'أكّد كلمة المرور',
            description: 'هذه منطقة محمية. يرجى تأكيد كلمة المرور قبل المتابعة.',
            submit: 'تأكيد كلمة المرور',
        },
    },
    settings: {
        title: 'الإعدادات',
        description: 'أدِر ملفك الشخصي وإعدادات حسابك',
        saved: 'تم الحفظ',
        nav: {
            profile: 'الملف الشخصي',
            password: 'كلمة المرور',
            appearance: 'المظهر',
        },
        profile: {
            pageTitle: 'إعدادات الملف الشخصي',
            title: 'معلومات الملف الشخصي',
            description: 'حدّث اسمك وبريدك الإلكتروني',
            unverified: 'بريدك الإلكتروني غير مؤكَّد.',
            resend: 'أعد إرسال رسالة التأكيد.',
            linkSent: 'أرسلنا رابط تأكيد جديداً إلى بريدك الإلكتروني.',
            save: 'حفظ',
        },
        password: {
            pageTitle: 'إعدادات كلمة المرور',
            title: 'تحديث كلمة المرور',
            description: 'استخدم كلمة مرور طويلة وفريدة لحماية حسابك',
            current: 'كلمة المرور الحالية',
            new: 'كلمة المرور الجديدة',
            confirm: 'تأكيد كلمة المرور الجديدة',
            save: 'حفظ كلمة المرور',
        },
        appearance: {
            pageTitle: 'إعدادات المظهر',
            title: 'المظهر',
            description: 'اختر شكل OmaniAI المناسب لك',
        },
        delete: {
            title: 'حذف الحساب',
            description: 'احذف حسابك وجميع بياناته',
            warning: 'تحذير',
            warningText: 'يرجى الحذر، فهذا الإجراء لا يمكن التراجع عنه.',
            button: 'حذف الحساب',
            confirmTitle: 'هل أنت متأكد من حذف حسابك؟',
            confirmDescription: 'عند حذف حسابك ستُحذف جميع بياناته نهائياً. أدخل كلمة المرور لتأكيد رغبتك في حذف الحساب نهائياً.',
            cancel: 'إلغاء',
        },
    },
};

export default ar;
