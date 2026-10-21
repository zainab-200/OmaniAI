import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useLocale } from '@/hooks/use-locale';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
    const { t } = useLocale();

    const sidebarNavItems = [
        { title: t.settings.nav.profile, url: '/settings/profile' },
        { title: t.settings.nav.password, url: '/settings/password' },
        { title: t.settings.nav.appearance, url: '/settings/appearance' },
        { title: t.settings.nav.apiKeys, url: '/settings/api-keys' },
    ];

    const currentPath = window.location.pathname;

    return (
        <div className="px-4 py-6">
            <Heading title={t.settings.title} description={t.settings.description} />

            <div className="flex flex-col space-y-8 lg:flex-row lg:gap-12 lg:space-y-0">
                <aside className="w-full max-w-xl lg:w-48">
                    <nav className="flex flex-col space-y-1">
                        {sidebarNavItems.map((item) => (
                            <Button
                                key={item.url}
                                size="sm"
                                variant="ghost"
                                asChild
                                className={cn('w-full justify-start', {
                                    'bg-muted': currentPath === item.url,
                                })}
                            >
                                <Link href={item.url} prefetch>
                                    {item.title}
                                </Link>
                            </Button>
                        ))}
                    </nav>
                </aside>

                <Separator className="my-6 md:hidden" />

                <div className="flex-1 md:max-w-2xl">
                    <section className="max-w-xl space-y-12">{children}</section>
                </div>
            </div>
        </div>
    );
}
