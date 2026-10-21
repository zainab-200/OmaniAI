// English strings. This file defines the shape every other locale must match.
const en = {
    meta: {
        homeTitle: 'Unified AI platform',
    },
    nav: {
        services: 'Services',
        howItWorks: 'How it works',
        security: 'Security',
        developers: 'Developers',
        login: 'Log in',
        register: 'Get started',
        dashboard: 'Dashboard',
        openMenu: 'Open menu',
        menu: 'Menu',
    },
    language: {
        switchLabel: 'Change language',
        // Shown on the switcher: the name of the *other* language.
        other: 'العربية',
    },
    appearance: {
        toggle: 'Toggle theme',
        light: 'Light',
        dark: 'Dark',
        system: 'System',
    },
    status: {
        inDevelopment: 'In development',
        soon: 'Coming soon',
        planned: 'Planned',
    },
    hero: {
        badge: 'Early access — under active development',
        titleStart: 'One platform for',
        titleHighlight: 'every AI service',
        subtitle:
            'OmaniAI brings writing, answers, document analysis and developer APIs together in one secure place — for individuals, businesses and developers, in Arabic and English.',
        ctaPrimary: 'Create a free account',
        ctaSecondary: 'For developers',
        note: 'AI tools are being built now. Each service shows its real status below.',
    },
    services: {
        title: 'Services for everyone',
        subtitle: 'Organized by who they serve. Every card shows its current status honestly.',
        groups: {
            individuals: {
                title: 'For individuals',
                description: 'Everyday AI tools for writing, learning and getting things done.',
                items: {
                    textAssistant: { title: 'Text assistant', description: 'Ask questions, summarize long text and draft content.' },
                    documents: { title: 'Document analysis', description: 'Upload a file and get key points, answers and summaries.' },
                    images: { title: 'Image generation', description: 'Turn a written description into an image.' },
                    video: { title: 'Video generation', description: 'Create short videos from text.' },
                },
            },
            businesses: {
                title: 'For businesses',
                description: 'Put AI to work on your data and your existing systems.',
                items: {
                    dataAnalysis: { title: 'Data analysis', description: 'Explore spreadsheets and reports and get clear insights.' },
                    integration: { title: 'System integration', description: 'Connect AI to your existing apps through a secure API.' },
                    automation: { title: 'Task automation', description: 'Automate approved, repetitive tasks with human oversight.' },
                },
            },
            developers: {
                title: 'For developers',
                description: 'Build AI features into your own products.',
                items: {
                    restApi: { title: 'Versioned REST API', description: 'A stable /api/v1 interface with clear JSON errors.' },
                    apiKeys: { title: 'API key management', description: 'Create, name and revoke keys from your dashboard.' },
                    usage: { title: 'Usage logs & limits', description: 'See every request and stay within fair rate limits.' },
                },
            },
        },
    },
    how: {
        title: 'How it works',
        steps: [
            { title: 'Create your account', description: 'Sign up in under a minute with your email.' },
            { title: 'Pick a tool', description: 'Choose the AI service you need from your dashboard.' },
            { title: 'Get results or integrate', description: 'Use it directly, or call it from your own app with an API key.' },
        ],
    },
    security: {
        title: 'Security principles',
        subtitle: 'The rules OmaniAI is built on.',
        items: [
            { title: 'Keys stay on the server', description: 'AI provider keys never reach your browser or the frontend code.' },
            { title: 'Protected accounts', description: 'Passwords are stored hashed, and repeated login attempts are throttled.' },
            { title: 'Controlled API access', description: 'Each request is validated, rate-limited and logged.' },
        ],
    },
    developers: {
        title: 'Built for developers',
        subtitle: 'Call OmaniAI from any language with a simple HTTPS request.',
        notice: 'Preview: this endpoint is not available yet.',
        points: ['Versioned endpoints under /api/v1', 'Bearer API keys you control', 'Predictable JSON responses and errors'],
    },
    cta: {
        title: 'Be among the first to use OmaniAI',
        subtitle: 'Create your account today and get each tool as soon as it launches.',
        button: 'Create a free account',
    },
    footer: {
        tagline: 'A unified AI platform for individuals, businesses and developers.',
        rights: 'All rights reserved.',
    },
};

export type Messages = typeof en;

export default en;
