import { Head } from '@inertiajs/react';

import AppearanceTabs from '@/components/appearance-tabs';
import HeadingSmall from '@/components/heading-small';
import { type BreadcrumbItem } from '@/types';

import { useLocale } from '@/hooks/use-locale';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';

export default function Appearance() {
    const { t } = useLocale();

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: t.settings.appearance.pageTitle,
            href: '/settings/appearance',
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t.settings.appearance.pageTitle} />

            <SettingsLayout>
                <div className="space-y-6">
                    <HeadingSmall title={t.settings.appearance.title} description={t.settings.appearance.description} />
                    <AppearanceTabs />
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}
