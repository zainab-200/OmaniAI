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
};

export default ar;
