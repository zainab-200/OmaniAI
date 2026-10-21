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
    auth: {
        fields: {
            name: 'Name',
            namePlaceholder: 'Full name',
            email: 'Email address',
            emailPlaceholder: 'email@example.com',
            password: 'Password',
            passwordPlaceholder: 'Password',
            confirmPassword: 'Confirm password',
            passwordHint: 'At least 8 characters, including letters and numbers.',
        },
        login: {
            pageTitle: 'Log in',
            title: 'Log in to your account',
            description: 'Enter your email and password to continue',
            forgot: 'Forgot password?',
            remember: 'Remember me',
            submit: 'Log in',
            noAccount: "Don't have an account?",
            signUp: 'Sign up',
        },
        register: {
            pageTitle: 'Create account',
            title: 'Create your OmaniAI account',
            description: 'Enter your details below to get started',
            submit: 'Create account',
            haveAccount: 'Already have an account?',
            logIn: 'Log in',
        },
        forgot: {
            pageTitle: 'Forgot password',
            title: 'Forgot your password?',
            description: "Enter your email and we'll send you a reset link",
            submit: 'Email password reset link',
            orReturn: 'Or, return to',
            logIn: 'log in',
        },
        reset: {
            pageTitle: 'Reset password',
            title: 'Reset your password',
            description: 'Choose a new password for your account',
            submit: 'Reset password',
        },
        verify: {
            pageTitle: 'Verify email',
            title: 'Verify your email',
            description: 'We sent a verification link to your email address. Click it to activate your account.',
            linkSent: 'A new verification link has been sent to your email address.',
            resend: 'Resend verification email',
            logout: 'Log out',
        },
        confirm: {
            pageTitle: 'Confirm password',
            title: 'Confirm your password',
            description: 'This is a secure area. Please confirm your password before continuing.',
            submit: 'Confirm password',
        },
    },
    settings: {
        title: 'Settings',
        description: 'Manage your profile and account settings',
        saved: 'Saved',
        nav: {
            profile: 'Profile',
            password: 'Password',
            appearance: 'Appearance',
        },
        profile: {
            pageTitle: 'Profile settings',
            title: 'Profile information',
            description: 'Update your name and email address',
            unverified: 'Your email address is not verified.',
            resend: 'Resend the verification email.',
            linkSent: 'A new verification link has been sent to your email address.',
            save: 'Save',
        },
        password: {
            pageTitle: 'Password settings',
            title: 'Update password',
            description: 'Use a long, unique password to keep your account secure',
            current: 'Current password',
            new: 'New password',
            confirm: 'Confirm new password',
            save: 'Save password',
        },
        appearance: {
            pageTitle: 'Appearance settings',
            title: 'Appearance',
            description: 'Choose how OmaniAI looks for you',
        },
        delete: {
            title: 'Delete account',
            description: 'Delete your account and all of its data',
            warning: 'Warning',
            warningText: 'Please proceed with caution. This cannot be undone.',
            button: 'Delete account',
            confirmTitle: 'Are you sure you want to delete your account?',
            confirmDescription:
                'Once your account is deleted, all of its data will be permanently deleted. Enter your password to confirm you want to permanently delete your account.',
            cancel: 'Cancel',
        },
    },
};

export type Messages = typeof en;

export default en;
