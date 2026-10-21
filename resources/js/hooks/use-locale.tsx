import ar from '@/i18n/ar';
import en, { type Messages } from '@/i18n/en';
import { type SharedData } from '@/types';
import { router, usePage } from '@inertiajs/react';

export type Locale = 'ar' | 'en';

const messages: Record<Locale, Messages> = { ar, en };

export const localeDirection = (locale: Locale) => (locale === 'ar' ? 'rtl' : 'ltr');

export function useLocale() {
    const locale: Locale = usePage<SharedData>().props.locale === 'en' ? 'en' : 'ar';

    const setLocale = (next: Locale) => {
        router.post(route('locale.update', next), {}, { preserveScroll: true });
    };

    return {
        locale,
        dir: localeDirection(locale),
        t: messages[locale],
        setLocale,
    };
}

/** Replace ":name"-style placeholders, e.g. format(t.dashboard.welcome, { name }). */
export function format(text: string, values: Record<string, string | number>) {
    return text.replace(/:(\w+)/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

/**
 * Keep <html lang/dir> in sync after client-side navigations
 * (the server sets them on the first page load).
 */
export function syncDocumentLocale(locale: unknown) {
    const value: Locale = locale === 'en' ? 'en' : 'ar';
    document.documentElement.lang = value;
    document.documentElement.dir = localeDirection(value);
}
