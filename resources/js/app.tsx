import '../css/app.css';

import { createInertiaApp, router } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { route as routeFn } from 'ziggy-js';
import { initializeTheme } from './hooks/use-appearance';
import { syncDocumentLocale } from './hooks/use-locale';
import { startReveal } from './lib/reveal';

declare global {
    const route: typeof routeFn;
}

const appName = import.meta.env.VITE_APP_NAME || 'OmaniAI';

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: (name) => resolvePageComponent(`./pages/${name}.tsx`, import.meta.glob('./pages/**/*.tsx')),
    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(<App {...props} />);
    },
    progress: {
        color: '#ec4899',
    },
});

// Update <html lang/dir> whenever the shared locale changes: 'success' covers same-URL
// reloads (switching language), 'navigate' covers page changes and back/forward.
router.on('success', (event) => syncDocumentLocale(event.detail.page.props.locale));
router.on('navigate', (event) => syncDocumentLocale(event.detail.page.props.locale));

// This will set light / dark mode on load...
initializeTheme();

// Boxes marked data-reveal animate in when they scroll into view.
startReveal();
